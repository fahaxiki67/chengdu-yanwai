// 成都盐外 · 时光影集 v83 校园空间声景系统
// 全原创 Web Audio 程序化合成，0 版权音乐、0 外部大文件；无真实盐外校铃，界面明确标明「模拟校园声景」。
// 默认红线：校园原声默认关闭；支持三轨独立音量（背景音乐 / 环境声 / 互动音效）与全部静音严格锁定防复响。

const PREFS_KEY = 'yanwai_audio_prefs_v83';

export const AUDIO_NOTICE = '模拟校园声景（纯原创程序化合成，无真实盐外校铃）';

// 14 处校园空间声景区域（严格对齐 3D 校园实景坐标）
export const AUDIO_ZONES = Object.freeze([
  { id: 'gate',          name: '老校门',   x: 20.0,  z: 124.0, radius: 34, type: 'gate',     indoor: false },
  { id: 'sycamore',      name: '梧桐大道', x: 17.5,  z: 76.0,  radius: 36, type: 'avenue',   indoor: false },
  { id: 'track',         name: '田径场',   x: 0.0,   z: 0.0,   radius: 42, type: 'track',    indoor: false },
  { id: 'basketball',    name: '篮球场',   x: 0.0,   z: -48.0, radius: 32, type: 'court',    indoor: false, alt: { x: 31.0, z: 96.0 } },
  { id: 'football',      name: '足球场',   x: 0.0,   z: 4.0,   radius: 34, type: 'football', indoor: false },
  { id: 'old_pool',      name: '老游泳池', x: -31.0, z: -24.0, radius: 26, type: 'pool',     indoor: false, era: 'old' },
  { id: 'blue_corridor', name: '蓝色长廊', x: -38.5, z: -24.0, radius: 18, type: 'corridor', indoor: false },
  { id: 'shop',          name: '小卖部',   x: -29.4, z: -50.6, radius: 18, type: 'shop',     indoor: true  },
  { id: 'canteen',       name: '食堂',     x: -17.0, z: -68.0, radius: 24, type: 'canteen',  indoor: true  },
  { id: 'classroom',     name: '教室',     x: -0.5,  z: 48.0,  radius: 24, type: 'class',    indoor: true  },
  { id: 'dorm',          name: '寝室',     x: 28.0,  z: 72.0,  radius: 28, type: 'dorm',     indoor: true, alt: { x: -30.0, z: -72.0 } },
  { id: 'hall',          name: '音乐厅',   x: 2.0,   z: 111.0, radius: 24, type: 'hall',     indoor: true  },
  { id: 'library',       name: '图书馆',   x: -31.0, z: -24.0, radius: 26, type: 'library',  indoor: false, era: 'new', alt: { x: 32.0, z: 42.0 } },
  { id: 'campus_night',  name: '校园夜晚', x: 0.0,   z: 0.0,   radius: 999, type: 'night',   indoor: false },
]);

// 13 类人物动作同步音效白名单（停步即停声，绝不卡音循环）
export const ACTION_SOUNDS = Object.freeze([
  'walk',       // 1. 正常走
  'fast_walk',  // 2. 快走
  'run',        // 3. 跑
  'stairs',     // 4. 上下台阶
  'suitcase',   // 5. 拖行李箱
  'cabinet',    // 6. 开柜门
  'luggage',    // 7. 放行李
  'freezer',    // 8. 开冰柜
  'wrapper',    // 9. 撕包装
  'tray',       // 10. 餐盘
  'sit',        // 11. 坐下
  'chair',      // 12. 移椅子
  'flip_book',  // 13. 翻书
]);

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function loadPrefs() {
  const defaults = {
    ambientEnabled: false, // 红线：校园原声默认关闭
    bgmVol: 0.8,
    ambientVol: 0.72,
    sfxVol: 0.82,
    allMuted: false,
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    return {
      ambientEnabled: Boolean(p.ambientEnabled),
      bgmVol: clamp01(p.bgmVol ?? defaults.bgmVol),
      ambientVol: clamp01(p.ambientVol ?? defaults.ambientVol),
      sfxVol: clamp01(p.sfxVol ?? defaults.sfxVol),
      allMuted: Boolean(p.allMuted),
    };
  } catch {
    return defaults;
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

export function createCampusAudioSystem() {
  const prefs = loadPrefs();
  let ctx = null;
  let masterGain = null;
  let ambientBus = null;
  let sfxBus = null;
  let outdoorLPF = null;
  let pannerNode = null;
  let reverbDelay = null;
  let reverbFeedback = null;
  let reverbWet = null;

  let windGain = null;
  let rainGain = null;
  let waterGain = null;
  let murmurGain = null;
  let snowGain = null;
  let suitcaseGain = null;

  let ducked = false;
  let isMoving = false;
  let suitcaseRolling = false;
  let stepAccum = 0;
  let lastMoveTs = 0;

  let lastBirdAt = 0;
  let lastBallAt = 0;
  let lastCricketAt = 0;
  let lastBellMin = -1;

  let currentZone = AUDIO_ZONES[0];
  let secondaryZone = null;
  let currentPan = 0;
  let currentIndoorId = null;
  let currentTimeSlot = 'morning';
  let currentWeather = 'sunny';
  let isQuietPeriod = false;
  let bgmListener = null;

  const recentActions = [];
  const actionCounts = Object.fromEntries(ACTION_SOUNDS.map((k) => [k, 0]));

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);

      // 环境声总线：低通（室内外衰减） + 立体声声像 + 轻量单回声节点（防轰鸣）
      ambientBus = ctx.createGain();
      ambientBus.gain.value = prefs.ambientVol;

      outdoorLPF = ctx.createBiquadFilter();
      outdoorLPF.type = 'lowpass';
      outdoorLPF.frequency.value = 16000;
      outdoorLPF.Q.value = 0.7;

      if (typeof ctx.createStereoPanner === 'function') {
        pannerNode = ctx.createStereoPanner();
        pannerNode.pan.value = 0;
      }

      reverbDelay = ctx.createDelay(0.5);
      reverbDelay.delayTime.value = 0.06;
      reverbFeedback = ctx.createGain();
      reverbFeedback.gain.value = 0.08;
      reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.0;
      reverbDelay.connect(reverbFeedback).connect(reverbDelay);
      reverbDelay.connect(reverbWet).connect(masterGain);

      if (pannerNode) {
        ambientBus.connect(outdoorLPF).connect(pannerNode).connect(masterGain);
        pannerNode.connect(reverbDelay);
      } else {
        ambientBus.connect(outdoorLPF).connect(masterGain);
        outdoorLPF.connect(reverbDelay);
      }

      // 互动音效总线（干声为主，室内微送一点回声）
      sfxBus = ctx.createGain();
      sfxBus.gain.value = prefs.sfxVol;
      sfxBus.connect(masterGain);
      sfxBus.connect(reverbDelay);

      // 共享粉红噪声缓冲
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.015) * 0.65;
      }

      const makeLoopBand = (type, freq, q, initGain) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        src.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = type;
        flt.frequency.value = freq;
        flt.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = initGain;
        src.connect(flt).connect(g).connect(ambientBus);
        src.start();
        return g;
      };

      windGain = makeLoopBand('bandpass', 420, 1.3, 0.018);
      rainGain = makeLoopBand('highpass', 1050, 0.9, 0.0);
      waterGain = makeLoopBand('bandpass', 760, 1.8, 0.0);
      murmurGain = makeLoopBand('bandpass', 540, 2.2, 0.0);
      snowGain = makeLoopBand('lowpass', 320, 0.8, 0.0);

      // 行李箱连续滚轮通道（挂在 sfxBus，停步 0.06s 内彻底归零绝不卡音）
      const suitSrc = ctx.createBufferSource();
      suitSrc.buffer = noiseBuf;
      suitSrc.loop = true;
      const suitBP = ctx.createBiquadFilter();
      suitBP.type = 'bandpass';
      suitBP.frequency.value = 185;
      suitBP.Q.value = 1.6;
      suitcaseGain = ctx.createGain();
      suitcaseGain.gain.value = 0.0;
      suitSrc.connect(suitBP).connect(suitcaseGain).connect(sfxBus);
      suitSrc.start();

      syncMaster();
      return ctx;
    } catch {
      return null;
    }
  }

  function canEmitSound() {
    return Boolean(prefs.ambientEnabled && !prefs.allMuted && !ducked && ctx && ctx.state === 'running');
  }

  function syncMaster() {
    if (bgmListener) {
      try { bgmListener({ bgmVol: prefs.bgmVol, allMuted: prefs.allMuted }); } catch {}
    }
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const target = (!prefs.ambientEnabled || prefs.allMuted) ? 0.0 : (ducked ? 0.14 : 0.78);
    masterGain.gain.setTargetAtTime(target, now, 0.12);
    if (ambientBus) ambientBus.gain.setTargetAtTime(prefs.ambientVol, now, 0.08);
    if (sfxBus) sfxBus.gain.setTargetAtTime(prefs.sfxVol, now, 0.08);
    if ((!prefs.ambientEnabled || prefs.allMuted) && suitcaseGain) {
      suitcaseGain.gain.setTargetAtTime(0.0, now, 0.03);
      suitcaseRolling = false;
    }
  }

  function playTone(freqStart, freqEnd, dur, vol, type = 'sine', targetBus = null) {
    if (!canEmitSound()) return;
    const bus = targetBus || sfxBus || masterGain;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(bus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoiseBurst(dur, freq, q, vol, type = 'bandpass', targetBus = null) {
    if (!canEmitSound()) return;
    const bus = targetBus || sfxBus || masterGain;
    const len = Math.max(256, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(flt).connect(g).connect(bus);
    src.start();
  }

  function playChirp(vol = 0.024) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const baseF = 2350 + Math.random() * 950;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.32, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(baseF * 0.92, now + 0.15);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    osc.connect(g).connect(ambientBus);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  function playCricket(vol = 0.014) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150 + (i % 2) * 180, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(g).connect(ambientBus);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  function playBallBounce(vol = 0.032) {
    playTone(168, 66, 0.12, vol, 'triangle', ambientBus);
  }

  function playSchoolBell(vol = 0.028) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    // 明确为原创模拟校园提示音，非真实盐外校铃录音
    const notes = [659.25, 830.61, 987.77, 783.99];
    notes.forEach((freq, i) => {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.40);
      osc.connect(g).connect(ambientBus);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  // 13 类人物动作同步音效统一入口
  function playAction(kind, opts = {}) {
    if (!ACTION_SOUNDS.includes(kind)) return false;
    actionCounts[kind] = (actionCounts[kind] || 0) + 1;
    recentActions.push({ kind, at: Date.now() });
    if (recentActions.length > 24) recentActions.shift();

    if (!prefs.ambientEnabled || prefs.allMuted || prefs.sfxVol <= 0.001) return true;
    ensureContext();
    if (!canEmitSound()) return true;

    const gainScale = clamp01(opts.intensity ?? 1);
    switch (kind) {
      case 'walk':
        playNoiseBurst(0.055, 360, 1.4, 0.045 * gainScale);
        break;
      case 'fast_walk':
        playNoiseBurst(0.048, 460, 1.5, 0.06 * gainScale);
        break;
      case 'run':
        playNoiseBurst(0.05, 580, 1.2, 0.08 * gainScale);
        playTone(120, 62, 0.06, 0.032 * gainScale, 'triangle');
        break;
      case 'stairs':
        playNoiseBurst(0.052, 720, 2.0, 0.065 * gainScale);
        playTone(230, 115, 0.065, 0.03 * gainScale, 'triangle');
        break;
      case 'suitcase':
        if (suitcaseGain) {
          suitcaseGain.gain.setTargetAtTime(0.042 * gainScale, ctx.currentTime, 0.04);
          suitcaseRolling = true;
        }
        break;
      case 'cabinet':
        playTone(260, 420, 0.16, 0.04 * gainScale, 'sawtooth');
        playNoiseBurst(0.07, 920, 2.4, 0.035 * gainScale);
        break;
      case 'luggage':
        playTone(135, 52, 0.14, 0.075 * gainScale, 'triangle');
        playNoiseBurst(0.08, 260, 1.1, 0.055 * gainScale);
        break;
      case 'freezer':
        playNoiseBurst(0.18, 1650, 2.8, 0.045 * gainScale);
        playTone(620, 740, 0.12, 0.02 * gainScale, 'sine');
        break;
      case 'wrapper':
        playNoiseBurst(0.14, 3400, 1.2, 0.055 * gainScale, 'highpass');
        break;
      case 'tray':
        playTone(1180, 940, 0.12, 0.042 * gainScale, 'sine');
        playTone(1760, 1520, 0.09, 0.025 * gainScale, 'triangle');
        break;
      case 'sit':
        playNoiseBurst(0.09, 320, 1.0, 0.045 * gainScale);
        playTone(160, 95, 0.09, 0.028 * gainScale, 'sine');
        break;
      case 'chair':
        playTone(340, 210, 0.17, 0.036 * gainScale, 'sawtooth');
        playNoiseBurst(0.12, 640, 1.8, 0.032 * gainScale);
        break;
      case 'flip_book':
        playNoiseBurst(0.11, 2400, 1.5, 0.04 * gainScale);
        break;
      default:
        break;
    }
    return true;
  }

  function stopMovement() {
    isMoving = false;
    stepAccum = 0;
    if (suitcaseRolling) {
      suitcaseRolling = false;
      if (ctx && suitcaseGain) {
        suitcaseGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.025);
      }
    }
  }

  function syncMovement({ moving = false, speed = 0, dt = 0.016, onStairs = false, pullingSuitcase = false }) {
    if (!moving || speed < 0.15) {
      stopMovement();
      return;
    }
    isMoving = true;
    lastMoveTs = Date.now();
    const interval = speed >= 8.2 ? 0.25 : (speed >= 5.2 ? 0.34 : 0.48);
    stepAccum += Math.min(0.08, dt);
    if (stepAccum >= interval) {
      stepAccum = 0;
      const kind = onStairs ? 'stairs' : (speed >= 8.2 ? 'run' : (speed >= 5.2 ? 'fast_walk' : 'walk'));
      playAction(kind, { intensity: 0.85 });
    }
    if (pullingSuitcase) {
      if (!suitcaseRolling) playAction('suitcase', { intensity: 0.9 });
    } else if (suitcaseRolling) {
      suitcaseRolling = false;
      if (ctx && suitcaseGain) suitcaseGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.03);
    }
  }

  function resolveZoneAndPan(camX, camZ, camYaw, simMin, isOldEra, activeInteriorId) {
    // 室内优先精确锁定对应室内区域
    if (activeInteriorId) {
      const iz = AUDIO_ZONES.find((z) => z.id === activeInteriorId) || AUDIO_ZONES[9];
      return { primary: iz, secondary: null, atten: 1.0, pan: 0 };
    }
    // 深夜（20:00 后）切为校园夜晚主声景
    if (simMin >= 1200) {
      const nz = AUDIO_ZONES.find((z) => z.id === 'campus_night');
      return { primary: nz, secondary: null, atten: 0.9, pan: 0 };
    }
    const scored = [];
    for (const z of AUDIO_ZONES) {
      if (z.id === 'campus_night') continue;
      if (z.era === 'old' && !isOldEra) continue;
      if (z.era === 'new' && isOldEra) continue;
      let d = Math.hypot(camX - z.x, camZ - z.z);
      let sx = z.x, sz = z.z;
      if (z.alt) {
        const d2 = Math.hypot(camX - z.alt.x, camZ - z.alt.z);
        if (d2 < d) { d = d2; sx = z.alt.x; sz = z.alt.z; }
      }
      const weight = Math.max(0, 1 - d / z.radius);
      scored.push({ z, d, sx, sz, weight });
    }
    scored.sort((a, b) => a.d - b.d);
    const best = scored[0] || { z: AUDIO_ZONES[0], d: 10, sx: 20, sz: 124, weight: 0.5 };
    const second = scored[1] && scored[1].weight > 0.15 ? scored[1].z : null;

    // 计算左右声像（基于相机朝向 camYaw 的右向量点积）
    const dx = best.sx - camX;
    const dz = best.sz - camZ;
    const len = Math.hypot(dx, dz) || 1;
    const rightX = Math.cos(camYaw || 0);
    const rightZ = -Math.sin(camYaw || 0);
    const pan = Math.max(-0.82, Math.min(0.82, ((dx * rightX + dz * rightZ) / len) * Math.min(1, best.d / 18)));
    return { primary: best.z, secondary: second, atten: Math.max(0.22, best.weight), pan };
  }

  function classifyTimeSlot(simDay, simMin) {
    // 严守空校保护：周六全天、周日 14:00 前、周五 18:15 后或深夜绝不循环喧闹人声
    const quiet = (simDay === 6) || (simDay === 7 && simMin < 840) || (simDay === 5 && simMin >= 1095) || simMin >= 1290;
    let slot = 'class';
    if (simMin < 490) slot = 'morning';
    else if (simDay === 5 && simMin >= 990 && simMin < 1095) slot = 'friday_leave';
    else if (simDay === 7 && simMin >= 930 && simMin < 1120) slot = 'sunday_return';
    else if (simMin >= 715 && simMin <= 785 && !quiet) slot = 'lunch';
    else if (((simMin >= 575 && simMin <= 595) || (simMin >= 635 && simMin <= 655) || (simMin >= 935 && simMin <= 955)) && !quiet) slot = 'break';
    else if (simMin >= 1120 && simMin < 1290) slot = 'night_study';
    else if (simMin >= 1290) slot = 'night_quiet';
    return { slot, quiet };
  }

  const api = {
    notice: AUDIO_NOTICE,
    zones: AUDIO_ZONES,
    actions: ACTION_SOUNDS,
    unlock() {
      // 严守红线：unlock 仅唤醒已获用户开启的 AudioContext，绝不擅自把默认关闭的校园原声强行打开！
      if (!prefs.ambientEnabled || prefs.allMuted) return;
      const c = ensureContext();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
      syncMaster();
    },
    setAmbientEnabled(on) {
      prefs.ambientEnabled = Boolean(on);
      if (prefs.ambientEnabled && prefs.allMuted) {
        // 全部静音锁定期间保持静音，不擅自解除全部静音
      }
      savePrefs(prefs);
      if (prefs.ambientEnabled && !prefs.allMuted) {
        const c = ensureContext();
        if (c && c.state === 'suspended') c.resume().catch(() => {});
      } else {
        stopMovement();
      }
      syncMaster();
      return prefs.ambientEnabled;
    },
    setBgmVolume(v) {
      prefs.bgmVol = clamp01(v);
      savePrefs(prefs);
      syncMaster();
    },
    setAmbientVolume(v) {
      prefs.ambientVol = clamp01(v);
      savePrefs(prefs);
      syncMaster();
    },
    setSfxVolume(v) {
      prefs.sfxVol = clamp01(v);
      savePrefs(prefs);
      syncMaster();
    },
    setAllMuted(m) {
      prefs.allMuted = Boolean(m);
      savePrefs(prefs);
      if (prefs.allMuted) stopMovement();
      syncMaster();
    },
    // 兼容旧版调用 setMuted
    setMuted(m) {
      api.setAllMuted(m);
    },
    setDucked(d) {
      ducked = Boolean(d);
      if (ducked) stopMovement();
      syncMaster();
    },
    onBgmPrefChange(fn) {
      bgmListener = fn;
      if (fn) fn({ bgmVol: prefs.bgmVol, allMuted: prefs.allMuted });
    },
    playAction,
    syncMovement,
    stopMovement,
    update({ nowMs = Date.now(), weatherMode = 'sunny', simMin = 600, simDay = 3, isOldEra = true, camX = 0, camZ = 0, camYaw = 0, isCampusActive = true, interiorId = null }) {
      currentWeather = weatherMode;
      currentIndoorId = interiorId || (window.__yanwaiInteriors?.isActive?.() ? window.__yanwaiInteriors.getState?.()?.id : null);
      const { slot, quiet } = classifyTimeSlot(simDay, simMin);
      currentTimeSlot = slot;
      isQuietPeriod = quiet;

      const resolved = resolveZoneAndPan(camX, camZ, camYaw, simMin, isOldEra, currentIndoorId);
      currentZone = resolved.primary;
      secondaryZone = resolved.secondary;
      currentPan = Number(resolved.pan.toFixed(3));

      const wantDuck = !isCampusActive || document.hidden;
      if (wantDuck !== ducked) {
        ducked = wantDuck;
        if (ducked) stopMovement();
        syncMaster();
      }

      // 超时无移动信号自动停步保底（防切页/失焦卡音）
      if (isMoving && nowMs - lastMoveTs > 450) {
        stopMovement();
      }

      if (!canEmitSound()) return;
      const now = ctx.currentTime;
      const inInterior = Boolean(currentIndoorId);
      const isRain = weatherMode === 'rain';
      const isSnow = weatherMode === 'snow';
      const isDay = simMin >= 420 && simMin <= 1140;

      // 室内外低通衰减与空间回声联动（严防多区叠加轰鸣）
      const targetLPF = inInterior ? 620 : (isSnow ? 2400 : 16000);
      outdoorLPF.frequency.setTargetAtTime(targetLPF, now, 0.28);
      if (pannerNode) pannerNode.pan.setTargetAtTime(currentPan, now, 0.2);

      let wet = 0.0, dTime = 0.06, fb = 0.08;
      if (currentIndoorId === 'hall') { wet = 0.26; dTime = 0.135; fb = 0.24; }
      else if (currentIndoorId === 'canteen') { wet = 0.14; dTime = 0.085; fb = 0.14; }
      else if (currentIndoorId === 'classroom' || currentIndoorId === 'dorm' || currentIndoorId === 'shop') { wet = 0.08; dTime = 0.055; fb = 0.09; }
      else if (currentZone.id === 'blue_corridor') { wet = 0.12; dTime = 0.085; fb = 0.14; }
      reverbDelay.delayTime.setTargetAtTime(dTime, now, 0.25);
      reverbFeedback.gain.setTargetAtTime(fb, now, 0.25);
      reverbWet.gain.setTargetAtTime(wet, now, 0.25);

      const indoorMul = inInterior ? 0.24 : 1.0;
      windGain.gain.setTargetAtTime((isRain ? 0.044 : isSnow ? 0.028 : 0.016) * indoorMul, now, 0.35);
      rainGain.gain.setTargetAtTime((isRain ? 0.056 : 0.0) * indoorMul, now, 0.35);
      snowGain.gain.setTargetAtTime((isSnow ? 0.024 : 0.0) * indoorMul, now, 0.35);

      const wantWater = !inInterior && currentZone.id === 'old_pool' && isOldEra && !isSnow && !isRain;
      waterGain.gain.setTargetAtTime(wantWater ? 0.026 * resolved.atten : 0.0, now, 0.4);

      const wantMurmur = !quiet && !isRain && (
        (slot === 'lunch' && (currentZone.id === 'canteen' || currentIndoorId === 'canteen')) ||
        (slot === 'break' && ['classroom', 'shop', 'sycamore'].includes(currentZone.id)) ||
        (slot === 'friday_leave' && ['gate', 'sycamore'].includes(currentZone.id))
      );
      murmurGain.gain.setTargetAtTime(wantMurmur ? 0.016 * (inInterior ? 0.65 : resolved.atten) : 0.0, now, 0.45);

      // 鸟鸣（白天晴朗室外或清晨）
      if (!inInterior && !isRain && !isSnow && isDay && nowMs - lastBirdAt > 5200 + (nowMs % 3200)) {
        lastBirdAt = nowMs;
        if (Math.random() < (slot === 'morning' ? 0.72 : 0.45)) playChirp(0.02 * resolved.atten);
      }
      // 夜晚虫鸣（晚自习/夜晚室外）
      if (!inInterior && !isRain && !isSnow && !isDay && nowMs - lastCricketAt > 4400) {
        lastCricketAt = nowMs;
        if (Math.random() < 0.6) playCricket(0.014);
      }
      // 球场拍球声（仅非空校白天且靠近篮球场/足球场）
      if (!inInterior && !quiet && !isRain && !isSnow && isDay && (currentZone.id === 'basketball' || currentZone.id === 'football') && nowMs - lastBallAt > 1500) {
        lastBallAt = nowMs;
        if (Math.random() < 0.6) playBallBounce(0.032 * resolved.atten);
      }
      // 模拟校园提示铃（严格避开周末空校）
      const mInt = Math.floor(simMin);
      if (!quiet && (mInt === 480 || mInt === 720 || mInt === 1020) && lastBellMin !== mInt) {
        lastBellMin = mInt;
        playSchoolBell(0.026);
      }
    },
    getState() {
      return {
        notice: AUDIO_NOTICE,
        ambientEnabled: prefs.ambientEnabled,
        bgmVol: prefs.bgmVol,
        ambientVol: prefs.ambientVol,
        sfxVol: prefs.sfxVol,
        allMuted: prefs.allMuted,
        ducked,
        zoneCount: AUDIO_ZONES.length,
        actionCount: ACTION_SOUNDS.length,
        currentZone: currentZone?.id || null,
        currentZoneName: currentZone?.name || '',
        secondaryZone: secondaryZone?.id || null,
        pan: currentPan,
        indoorId: currentIndoorId,
        indoorAttenuated: Boolean(currentIndoorId),
        timeSlot: currentTimeSlot,
        weather: currentWeather,
        quietPeriod: isQuietPeriod,
        isMoving,
        suitcaseRolling,
        actionCounts: { ...actionCounts },
        recentActions: recentActions.slice(-8),
      };
    },
  };

  window.__yanwaiAudio = api;
  return api;
}
