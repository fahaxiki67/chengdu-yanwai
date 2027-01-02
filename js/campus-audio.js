// 成都盐外 · 时光影集 v98 电影级校园空间声景与音乐厅钢琴合成系统
// 全原创 Web Audio 程序化合成，0 版权音乐、0 外部大文件；无真实盐外校铃，界面明确标明「模拟校园声景」。
// 默认红线：校园原声默认关闭；支持三轨独立音量（背景音乐 / 环境声 / 互动音效）与全部静音严格锁定防复响。
// v98 新增：双流低空航班多普勒掠过、盛夏蝉鸣、LFO 阵风与季节风质、隔窗听雨/室外微滴、三层立体声远雷、
//           十字喷水池/弯月池/行政广场乒乓球/早读共振、材质感应脚步声、纯 JS 算法音乐厅卷积混响与可弹三角钢琴引擎。

import { safeGet, safeSet } from './safe-storage.js?v=93';

const PREFS_KEY = 'yanwai_audio_prefs_v83';

export const AUDIO_NOTICE = '模拟校园声景（纯原创程序化合成，无真实盐外校铃）';

// 14 处校园空间声景区域（严格对齐 3D 校园实景坐标，保持 v83 14 区契约）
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

// 13 类人物动作同步音效白名单（停步即停声，绝不卡音循环，严格保持 v83 13 类契约）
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

// 音乐厅钢琴自动演奏公版/原创校园轻曲谱（MIDI 音高 + 拍长秒数）
export const HALL_PIANO_SONGS = Object.freeze({
  twinkle: {
    id: 'twinkle',
    title: '星光琴房小调',
    tempo: 0.38,
    notes: [
      [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
      [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
      [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
      [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
      [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
      [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2.6],
    ],
  },
  farewell: {
    id: 'farewell',
    title: '送别 · 毕业季',
    tempo: 0.44,
    notes: [
      [67, 1.5], [64, 0.5], [67, 1], [72, 2.5],
      [69, 1], [72, 1], [67, 3.0],
      [67, 1], [60, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [62, 3.0],
      [67, 1.5], [64, 0.5], [67, 1], [72, 2.5],
      [69, 1], [72, 1], [67, 3.0],
      [67, 1], [62, 0.5], [64, 0.5], [65, 1.5], [59, 0.5], [60, 3.4],
    ],
  },
  afterschool: {
    id: 'afterschool',
    title: '梧桐道放学小品',
    tempo: 0.36,
    notes: [
      [64, 1], [67, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5],
      [64, 0.5], [65, 1], [69, 1], [67, 2],
      [62, 1], [64, 1], [65, 1.5], [67, 0.5], [64, 1], [62, 2],
      [64, 1], [67, 1], [72, 1.5], [74, 0.5], [72, 1], [69, 1.5],
      [67, 0.5], [65, 1], [64, 1], [62, 1], [60, 3.2],
    ],
  },
});

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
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
    const raw = safeGet(PREFS_KEY, null);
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
    safeSet(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

// 纯 JS 生成柔和音乐厅立体声脉冲响应（0 外部文件、轻内存、自然温暖衰减）
function buildHallImpulseBuffer(ctx, durationSec = 1.65, decay = 2.6) {
  const sr = ctx.sampleRate || 44100;
  const len = Math.floor(sr * durationSec);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (sr * 0.015)));
      const w = (Math.random() * 2 - 1);
      lp = lp * 0.72 + w * 0.28; // 高频柔化，避免刺耳金属尾音
      data[i] = lp * env * 0.42;
    }
  }
  return buf;
}

export function createCampusAudioSystem() {
  const prefs = loadPrefs();
  let ctx = null;
  let masterGain = null;
  let ambientBus = null;
  let sfxBus = null;
  let pianoBus = null;
  let thunderBus = null;
  let outdoorLPF = null;
  let pannerNode = null;
  let reverbDelay = null;
  let reverbFeedback = null;
  let reverbWet = null;
  let convolverNode = null;
  let hallConvolverWet = null;
  let sharedNoiseBuf = null;

  let windGain = null;
  let windFilter = null;
  let windLfoGain = null;
  let rainGain = null;
  let rainBodyGain = null;
  let waterGain = null;
  let murmurGain = null;
  let snowGain = null;
  let cicadaGain = null;
  let cicadaLfoGain = null;
  let planeGain = null;
  let planeFilter = null;
  let planePanner = null;
  let suitcaseGain = null;

  let ducked = false;
  let isMoving = false;
  let suitcaseRolling = false;
  let stepAccum = 0;
  let lastMoveTs = 0;
  let currentSurface = 'asphalt';

  let lastBirdAt = 0;
  let lastBallAt = 0;
  let lastPingPongAt = 0;
  let lastPoolSplashAt = 0;
  let lastRainDropAt = 0;
  let lastCricketAt = 0;
  let lastBellMin = -1;

  let currentZone = AUDIO_ZONES[0];
  let secondaryZone = null;
  let currentPan = 0;
  let currentIndoorId = null;
  let currentTimeSlot = 'morning';
  let currentWeather = 'sunny';
  let isQuietPeriod = false;
  let planeActiveNow = false;
  let cicadaActiveNow = false;
  let atmosphereLabel = '待进入校园';

  let bgmListener = null;
  let bgmDuckListener = null;
  let pianoDuckTimer = null;
  let pianoPlayingSong = null;
  let pianoTimers = [];
  let pianoNoteCount = 0;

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

      // 独立音乐厅钢琴与雷声母线（严格服从 allMuted，不强行开启校园原声开关）
      pianoBus = ctx.createGain();
      pianoBus.gain.value = prefs.allMuted ? 0.0 : 0.72;
      pianoBus.connect(ctx.destination);

      thunderBus = ctx.createGain();
      thunderBus.gain.value = prefs.allMuted ? 0.0 : 0.85;
      thunderBus.connect(ctx.destination);

      // 环境声总线：低通（室内外衰减） + 立体声声像 + 算法立体声卷积混响 + 轻量回声节点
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

      // 真实算法立体声音乐厅卷积混响（供音乐厅环境/钢琴/室内微空间使用）
      try {
        if (typeof ctx.createConvolver === 'function') {
          convolverNode = ctx.createConvolver();
          convolverNode.buffer = buildHallImpulseBuffer(ctx, 1.65, 2.55);
          hallConvolverWet = ctx.createGain();
          hallConvolverWet.gain.value = 0.34;
          convolverNode.connect(hallConvolverWet).connect(pianoBus);
        }
      } catch {
        convolverNode = null;
      }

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

      // 共享粉红噪声缓冲（2.5 秒无缝自然纹理）
      const bufSize = Math.floor(ctx.sampleRate * 2.5);
      sharedNoiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = sharedNoiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let i = 0; i < bufSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.96300 * b1 + w * 0.2965164;
        b2 = 0.57000 * b2 + w * 1.0526913;
        b3 = 0.1848 * w;
        data[i] = (b0 + b1 + b2 + b3) * 0.11;
      }

      const makeLoopBand = (type, freq, q, initGain, dest = ambientBus) => {
        const src = ctx.createBufferSource();
        src.buffer = sharedNoiseBuf;
        src.loop = true;
        const flt = ctx.createBiquadFilter();
        flt.type = type;
        flt.frequency.value = freq;
        flt.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = initGain;
        src.connect(flt).connect(g).connect(dest);
        src.start();
        return { g, flt, src };
      };

      // 1. 有机阵风（带 0.11Hz 缓慢呼吸 LFO 调制滤波频率）
      const windCh = makeLoopBand('bandpass', 420, 1.35, 0.018);
      windGain = windCh.g;
      windFilter = windCh.flt;
      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.11;
      windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 130;
      windLfo.connect(windLfoGain).connect(windFilter.frequency);
      windLfo.start();

      // 2. 分层雨声（细雨高频丝 + 树冠/屋檐雨体中频）
      rainGain = makeLoopBand('highpass', 1150, 0.85, 0.0).g;
      rainBodyGain = makeLoopBand('bandpass', 640, 0.9, 0.0).g;

      // 3. 水声（老泳池 / 十字喷水池 / 弯月池）与人声/雪声
      waterGain = makeLoopBand('bandpass', 780, 1.7, 0.0).g;
      murmurGain = makeLoopBand('bandpass', 520, 2.1, 0.0).g;
      snowGain = makeLoopBand('lowpass', 320, 0.8, 0.0).g;

      // 4. 盛夏成都蝉鸣合唱（双高频柔和带通 + 16Hz 振翅抖动 + 0.21Hz 呼吸起伏）
      const cicadaSrc = ctx.createBufferSource();
      cicadaSrc.buffer = sharedNoiseBuf;
      cicadaSrc.loop = true;
      const cicadaBP = ctx.createBiquadFilter();
      cicadaBP.type = 'bandpass';
      cicadaBP.frequency.value = 4550;
      cicadaBP.Q.value = 7.5;
      const cicadaModGain = ctx.createGain();
      cicadaModGain.gain.value = 0.65;
      const cicadaTrem = ctx.createOscillator();
      cicadaTrem.type = 'sine';
      cicadaTrem.frequency.value = 15.5;
      const cicadaTremDepth = ctx.createGain();
      cicadaTremDepth.gain.value = 0.28;
      cicadaTrem.connect(cicadaTremDepth).connect(cicadaModGain.gain);
      cicadaTrem.start();

      cicadaGain = ctx.createGain();
      cicadaGain.gain.value = 0.0;
      cicadaLfoGain = cicadaModGain;
      cicadaSrc.connect(cicadaBP).connect(cicadaModGain).connect(cicadaGain).connect(ambientBus);
      cicadaSrc.start();

      // 5. 双流机场低空客机掠过声道（独立立体声声像 + 低通多普勒滤波）
      const planeSrc = ctx.createBufferSource();
      planeSrc.buffer = sharedNoiseBuf;
      planeSrc.loop = true;
      planeFilter = ctx.createBiquadFilter();
      planeFilter.type = 'lowpass';
      planeFilter.frequency.value = 180;
      planeFilter.Q.value = 1.2;
      planeGain = ctx.createGain();
      planeGain.gain.value = 0.0;
      if (typeof ctx.createStereoPanner === 'function') {
        planePanner = ctx.createStereoPanner();
        planePanner.pan.value = 0;
        planeSrc.connect(planeFilter).connect(planeGain).connect(planePanner).connect(ambientBus);
      } else {
        planeSrc.connect(planeFilter).connect(planeGain).connect(ambientBus);
      }
      planeSrc.start();

      // 6. 行李箱连续滚轮通道（挂在 sfxBus，停步 0.06s 内彻底归零绝不卡音）
      const suitSrc = ctx.createBufferSource();
      suitSrc.buffer = sharedNoiseBuf;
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
    const target = (!prefs.ambientEnabled || prefs.allMuted) ? 0.0 : (ducked ? 0.14 : 0.80);
    masterGain.gain.setTargetAtTime(target, now, 0.12);
    if (ambientBus) ambientBus.gain.setTargetAtTime(prefs.ambientVol, now, 0.08);
    if (sfxBus) sfxBus.gain.setTargetAtTime(prefs.sfxVol, now, 0.08);
    if (pianoBus) {
      const pTarget = prefs.allMuted ? 0.0 : (0.55 + prefs.sfxVol * 0.35);
      pianoBus.gain.setTargetAtTime(pTarget, now, 0.05);
    }
    if (thunderBus) {
      const tTarget = prefs.allMuted ? 0.0 : (0.50 + prefs.ambientVol * 0.45);
      thunderBus.gain.setTargetAtTime(tTarget, now, 0.08);
    }
    if ((!prefs.ambientEnabled || prefs.allMuted) && suitcaseGain) {
      suitcaseGain.gain.setTargetAtTime(0.0, now, 0.03);
      suitcaseRolling = false;
    }
    if ((!prefs.ambientEnabled || prefs.allMuted) && planeGain) {
      planeGain.gain.setTargetAtTime(0.0, now, 0.05);
      planeActiveNow = false;
    }
  }

  function setBgmDuckedForPiano(isDuck) {
    if (bgmDuckListener) {
      try { bgmDuckListener(Boolean(isDuck)); } catch {}
    }
  }

  function playTone(freqStart, freqEnd, dur, vol, type = 'sine', targetBus = null, delaySec = 0) {
    if (!canEmitSound()) return;
    const bus = targetBus || sfxBus || masterGain;
    const now = ctx.currentTime + delaySec;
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
    osc.stop(now + dur + 0.03);
  }

  function playNoiseBurst(dur, freq, q, vol, type = 'bandpass', targetBus = null, delaySec = 0) {
    if (!canEmitSound()) return;
    const bus = targetBus || sfxBus || masterGain;
    const now = ctx.currentTime + delaySec;
    const len = Math.max(256, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.44));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(flt).connect(g).connect(bus);
    src.start(now);
  }

  // 多音节成都校园鸟鸣（白头鹎/麻雀清晨啁啾，带随机微声像变化）
  function playChirp(vol = 0.024) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    const variant = Math.floor(Math.random() * 3);
    const notes = variant === 0
      ? [[2450, 3250, 0.075, 0], [3100, 2650, 0.085, 0.10]]
      : variant === 1
      ? [[2700, 3450, 0.06, 0], [3300, 3750, 0.055, 0.08], [3600, 2850, 0.10, 0.16]]
      : [[2150, 2900, 0.065, 0], [2600, 2400, 0.05, 0.08], [2850, 3550, 0.07, 0.15], [3400, 2500, 0.11, 0.23]];

    let dest = ambientBus;
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = (Math.random() - 0.5) * 1.1;
      p.connect(ambientBus);
      dest = p;
    }

    for (const [f0, f1, d, off] of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + off;
      osc.frequency.setValueAtTime(f0 * (0.94 + Math.random() * 0.12), t);
      osc.frequency.exponentialRampToValueAtTime(f1 * (0.94 + Math.random() * 0.12), t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(t + d + 0.02);
    }
  }

  function playCricket(vol = 0.014) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.072;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4120 + (i % 2) * 190, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.056);
      osc.connect(g).connect(ambientBus);
      osc.start(t);
      osc.stop(t + 0.065);
    }
  }

  // 真实衰减双弹篮球拍球声
  function playBallBounce(vol = 0.032) {
    playTone(172, 64, 0.12, vol, 'triangle', ambientBus, 0);
    playNoiseBurst(0.03, 420, 1.5, vol * 0.45, 'bandpass', ambientBus, 0);
    if (Math.random() < 0.7) {
      playTone(164, 62, 0.10, vol * 0.62, 'triangle', ambientBus, 0.34);
    }
  }

  // 行政楼蓝白格广场清脆乒乓球对打声（3–5 回合）
  function playPingPongRally(vol = 0.022) {
    if (!canEmitSound()) return;
    const hits = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < hits; i++) {
      const t = i * (0.26 + Math.random() * 0.05);
      const isTable = i % 2 === 1;
      playTone(isTable ? 1480 : 1080, isTable ? 1180 : 880, 0.032, vol * (isTable ? 0.85 : 1.0), 'triangle', ambientBus, t);
    }
  }

  // 盛夏老泳池柔和划水声
  function playPoolSplash(vol = 0.02) {
    playNoiseBurst(0.24, 980, 0.9, vol, 'bandpass', ambientBus, 0);
    playNoiseBurst(0.14, 2100, 1.4, vol * 0.45, 'bandpass', ambientBus, 0.08);
  }

  // 三层电影级立体声远雷（统一入口：兼容仅开 BGM 的雨天远雷，严守全部静音锁）
  function playThunder({ indoor = false, distance = 0.5, allowWithBgm = true } = {}) {
    if (prefs.allMuted) return false;
    const bgmSilent = typeof window.__yanwaiBgmMuted === 'function' ? window.__yanwaiBgmMuted() : true;
    if (!prefs.ambientEnabled && (!allowWithBgm || bgmSilent)) return false;
    const c = ensureContext();
    if (!c || c.state !== 'running') return false;

    const now = c.currentTime;
    const dur = 3.1;
    const sr = c.sampleRate;
    const buf = c.createBuffer(2, Math.floor(sr * dur), sr);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      for (let i = 0; i < out.length; i++) {
        const t = i / sr;
        // 主隆隆 + 二次回声滚雷包络
        const e1 = Math.exp(-t / 0.85) * Math.min(1, t / 0.09);
        const e2 = 0.55 * Math.exp(-Math.pow((t - 0.92) / 0.45, 2));
        const e3 = 0.34 * Math.exp(-Math.pow((t - 1.72) / 0.58, 2));
        out[i] = (Math.random() * 2 - 1) * (e1 + e2 + e3);
      }
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    const baseCut = indoor ? 82 : (155 - distance * 45);
    lp.frequency.setValueAtTime(baseCut, now);
    lp.frequency.exponentialRampToValueAtTime(38, now + dur);

    const g = c.createGain();
    const peak = (indoor ? 0.062 : 0.098) * (1 - distance * 0.25);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(lp).connect(g).connect(thunderBus || c.destination);
    src.start(now);

    // 室外近雷加极短高频微裂声
    if (!indoor && distance < 0.55) {
      const crackLen = Math.floor(sr * 0.16);
      const cBuf = c.createBuffer(1, crackLen, sr);
      const cd = cBuf.getChannelData(0);
      for (let i = 0; i < crackLen; i++) cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.045));
      const cSrc = c.createBufferSource();
      cSrc.buffer = cBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 720;
      bp.Q.value = 0.9;
      const cg = c.createGain();
      cg.gain.value = 0.032;
      cSrc.connect(bp).connect(cg).connect(thunderBus || c.destination);
      cSrc.start(now);
    }
    return true;
  }

  function playSchoolBell(vol = 0.028) {
    if (!canEmitSound()) return;
    const now = ctx.currentTime;
    // 明确为原创模拟校园提示音，非真实盐外校铃录音
    const notes = [659.25, 830.61, 987.77, 783.99];
    notes.forEach((freq, i) => {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      const g2 = ctx.createGain();
      g2.gain.value = 0.18;
      osc.connect(g);
      osc2.connect(g2).connect(g);
      g.connect(ambientBus);
      osc.start(t); osc2.start(t);
      osc.stop(t + 0.50); osc2.stop(t + 0.50);
    });
  }

  // 音乐厅温暖暖毡三角钢琴音色合成器（多泛音 + 槌击微噪 + 立体声音乐厅卷积混响，严格服从全部静音锁）
  function playPianoNote(midi = 60, durSec = 1.45, vel = 0.72) {
    if (prefs.allMuted) return false;
    const c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') c.resume().catch(() => {});
    pianoNoteCount += 1;

    // 弹琴时平滑闪避背景轻音乐，停弹 2.4 秒后自动回升
    setBgmDuckedForPiano(true);
    if (pianoDuckTimer) clearTimeout(pianoDuckTimer);
    pianoDuckTimer = setTimeout(() => {
      if (!pianoPlayingSong) setBgmDuckedForPiano(false);
    }, 2400);

    const freq = midiToFreq(midi);
    const now = c.currentTime;
    const v = clamp01(vel);
    const noteGain = c.createGain();
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.16 * v, now + 0.009);
    noteGain.gain.exponentialRampToValueAtTime(0.055 * v, now + 0.22);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, durSec));

    const lpf = c.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(Math.min(5800, freq * 7.2), now);
    lpf.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.9), now + Math.min(1.2, durSec));

    // 基频 + 2/3 泛音微失谐（赋予真实钢琴琴弦共振温度）
    const partials = [
      { mul: 1.0, detune: 0, amp: 1.0, type: 'triangle' },
      { mul: 2.0, detune: 1.6, amp: 0.34, type: 'sine' },
      { mul: 3.002, detune: -2.0, amp: 0.14, type: 'sine' },
      { mul: 0.5, detune: 0, amp: 0.12, type: 'sine' },
    ];
    for (const pt of partials) {
      const osc = c.createOscillator();
      const pg = c.createGain();
      osc.type = pt.type;
      osc.frequency.setValueAtTime(freq * pt.mul, now);
      osc.detune.value = pt.detune;
      pg.gain.value = pt.amp;
      osc.connect(pg).connect(lpf);
      osc.start(now);
      osc.stop(now + Math.max(0.5, durSec) + 0.04);
    }

    // 极轻柔琴槌击弦瞬态
    if (sharedNoiseBuf) {
      const hSrc = c.createBufferSource();
      hSrc.buffer = sharedNoiseBuf;
      const hBP = c.createBiquadFilter();
      hBP.type = 'bandpass';
      hBP.frequency.value = Math.min(3400, freq * 3.5);
      hBP.Q.value = 1.8;
      const hG = c.createGain();
      hG.gain.setValueAtTime(0.055 * v, now);
      hG.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      hSrc.connect(hBP).connect(hG).connect(lpf);
      hSrc.start(now, Math.random() * 0.5, 0.035);
    }

    lpf.connect(noteGain);
    noteGain.connect(pianoBus || c.destination);
    if (convolverNode) noteGain.connect(convolverNode);
    return true;
  }

  function stopPianoSong() {
    for (const id of pianoTimers) clearTimeout(id);
    pianoTimers = [];
    const wasPlaying = Boolean(pianoPlayingSong);
    pianoPlayingSong = null;
    if (wasPlaying) {
      if (pianoDuckTimer) clearTimeout(pianoDuckTimer);
      pianoDuckTimer = setTimeout(() => setBgmDuckedForPiano(false), 650);
    }
  }

  function playPianoSong(songId, onNoteCb = null, onEndCb = null) {
    stopPianoSong();
    const song = HALL_PIANO_SONGS[songId];
    if (!song) return false;
    if (prefs.allMuted) return false;
    ensureContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    pianoPlayingSong = song.id;
    setBgmDuckedForPiano(true);

    let cursorMs = 60;
    for (const [midi, beats] of song.notes) {
      const dur = Math.max(0.42, beats * song.tempo * 1.45);
      const tId = setTimeout(() => {
        if (pianoPlayingSong !== song.id) return;
        playPianoNote(midi, dur, 0.70);
        if (typeof onNoteCb === 'function') {
          try { onNoteCb(midi); } catch {}
        }
      }, cursorMs);
      pianoTimers.push(tId);
      cursorMs += Math.round(beats * song.tempo * 1000);
    }
    const endId = setTimeout(() => {
      if (pianoPlayingSong !== song.id) return;
      pianoPlayingSong = null;
      setBgmDuckedForPiano(false);
      if (typeof onEndCb === 'function') {
        try { onEndCb(song.id); } catch {}
      }
    }, cursorMs + 500);
    pianoTimers.push(endId);
    return true;
  }

  // 材质感应脚步声分流（保持 13 类白名单不变，按地表精准调谐音色）
  function emitFootstep(kind, gainScale, surface) {
    const sf = surface || currentSurface || 'asphalt';
    const isRun = kind === 'run';
    const isFast = kind === 'fast_walk';
    const boost = isRun ? 1.35 : (isFast ? 1.15 : 1.0);

    if (kind === 'stairs') {
      playNoiseBurst(0.052, 740, 2.0, 0.065 * gainScale);
      playTone(235, 112, 0.065, 0.032 * gainScale, 'triangle');
      return;
    }
    if (sf === 'snow') {
      // 冬雪清脆咯吱
      playNoiseBurst(0.075, 1750, 1.3, 0.048 * gainScale * boost);
      playNoiseBurst(0.045, 3400, 1.8, 0.026 * gainScale * boost, 'highpass', null, 0.015);
      return;
    }
    if (sf === 'rain_puddle') {
      // 雷雨湿路轻水花
      playNoiseBurst(0.05, 420, 1.4, 0.042 * gainScale * boost);
      playNoiseBurst(0.068, 2600, 1.1, 0.036 * gainScale * boost, 'highpass', null, 0.012);
      return;
    }
    if (sf === 'grass') {
      // 草坪柔和沙沙
      playNoiseBurst(0.068, 920, 0.85, 0.034 * gainScale * boost);
      return;
    }
    if (sf === 'track') {
      // 塑胶跑道沉稳弹性微弹
      playNoiseBurst(0.052, 290, 1.3, 0.046 * gainScale * boost);
      playTone(112, 58, 0.055, 0.024 * gainScale * boost, 'triangle');
      return;
    }
    if (sf === 'brick') {
      // 红砖内院清脆陶砖声
      playNoiseBurst(0.044, 620, 2.1, 0.046 * gainScale * boost);
      playTone(260, 145, 0.035, 0.016 * gainScale * boost, 'sine');
      return;
    }
    if (sf === 'indoor') {
      // 室内地板清脆轻踏
      playNoiseBurst(0.046, 560, 1.8, 0.044 * gainScale * boost);
      playTone(210, 110, 0.04, 0.018 * gainScale * boost, 'triangle');
      return;
    }
    // 默认柏油/水泥校道
    playNoiseBurst(isRun ? 0.05 : 0.054, isRun ? 560 : (isFast ? 460 : 370), 1.4, 0.048 * gainScale * boost);
    if (isRun) playTone(120, 62, 0.06, 0.032 * gainScale, 'triangle');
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
      case 'fast_walk':
      case 'run':
      case 'stairs':
        emitFootstep(kind, gainScale, opts.surface);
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

  function syncMovement({ moving = false, speed = 0, dt = 0.016, onStairs = false, pullingSuitcase = false, surface = null }) {
    if (surface) currentSurface = surface;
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
      playAction(kind, { intensity: 0.85, surface: currentSurface });
    }
    if (pullingSuitcase) {
      if (!suitcaseRolling) playAction('suitcase', { intensity: 0.9 });
    } else if (suitcaseRolling) {
      suitcaseRolling = false;
      if (ctx && suitcaseGain) suitcaseGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.03);
    }
  }

  // 双流机场航班低空掠过声实时同步（多普勒频移 + 左右声像划过）
  function syncPlane({ active = false, progress = 0, x = 0, z = 0, camX = 0, camZ = 0, camYaw = 0, indoor = false }) {
    const isAudible = Boolean(active && progress > 0.03 && progress < 0.97);
    planeActiveNow = isAudible;
    if (!ctx || !planeGain || !planeFilter) return;
    const now = ctx.currentTime;
    if (!isAudible || !canEmitSound()) {
      planeGain.gain.setTargetAtTime(0.0, now, 0.25);
      return;
    }
    // 钟形接近包络（中段 progress≈0.48 掠过头顶音量最明显）+ 多普勒截止频率从高到低滑落
    const bell = Math.sin(clamp01(progress) * Math.PI);
    const bellPow = bell * bell;
    const targetVol = (indoor ? 0.011 : 0.036) * bellPow;
    const dopplerFreq = (indoor ? 135 : 410) * (1.12 - progress * 0.62);
    planeGain.gain.setTargetAtTime(targetVol, now, 0.18);
    planeFilter.frequency.setTargetAtTime(Math.max(95, dopplerFreq), now, 0.18);
    if (planePanner) {
      const dx = x - camX, dz = z - camZ;
      const len = Math.hypot(dx, dz) || 1;
      const rx = Math.cos(camYaw || 0), rz = -Math.sin(camYaw || 0);
      const p = Math.max(-0.88, Math.min(0.88, (dx * rx + dz * rz) / len));
      planePanner.pan.setTargetAtTime(p, now, 0.16);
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
    pianoSongs: HALL_PIANO_SONGS,
    unlock() {
      // 严守红线：unlock 仅唤醒已获用户开启的 AudioContext，绝不擅自把默认关闭的校园原声强行打开！
      if (prefs.allMuted) return;
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!prefs.ambientEnabled) return;
      const c = ensureContext();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
      syncMaster();
    },
    setAmbientEnabled(on) {
      prefs.ambientEnabled = Boolean(on);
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
      if (prefs.allMuted) {
        stopMovement();
        stopPianoSong();
      }
      syncMaster();
    },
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
    onBgmDuckChange(fn) {
      bgmDuckListener = fn;
    },
    playAction,
    playThunder,
    playPianoNote,
    playPianoSong,
    stopPianoSong,
    syncMovement,
    stopMovement,
    syncPlane,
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

      if (isMoving && nowMs - lastMoveTs > 450) {
        stopMovement();
      }

      const inInterior = Boolean(currentIndoorId);
      const isRain = weatherMode === 'rain';
      const isSnow = weatherMode === 'snow';
      const isAutumn = weatherMode === 'autumn';
      const isSunny = weatherMode === 'sunny';
      const isDay = simMin >= 420 && simMin <= 1140;

      // 周边特色声源距离探测（十字喷水池、女生公寓弯月水池、行政楼乒乓球台）
      const distFountain = Math.hypot(camX - (-0.5), camZ - 21.0);
      const distPond = Math.hypot(camX - 34.5, camZ - 67.5);
      const distPingPong = Math.hypot(camX - 28.5, camZ - 42.0);
      const nearWaterFeature = !inInterior && !isSnow && !isRain && (
        (currentZone.id === 'old_pool' && isOldEra) || distFountain < 22 || distPond < 20
      );

      // 盛夏蝉鸣条件：盛夏晴朗白天室外（梧桐道/老泳池/花园/操场周边）
      cicadaActiveNow = !inInterior && isSunny && simMin >= 540 && simMin <= 1085;

      // 实时氛围语义标签（用于声音设置浮层展示）
      if (inInterior) {
        atmosphereLabel = isRain
          ? `${currentZone.name} · 隔窗听雨`
          : (currentIndoorId === 'hall' ? '音乐厅 · 柔和立体混响' : `${currentZone.name} · 室内轻声场`);
      } else if (planeActiveNow) {
        atmosphereLabel = `${currentZone.name} · 双流航班掠过`;
      } else if (isRain) {
        atmosphereLabel = `${currentZone.name} · 成都烟雨微风`;
      } else if (isSnow) {
        atmosphereLabel = `${currentZone.name} · 静谧落雪`;
      } else if (!isDay) {
        atmosphereLabel = '校园夜晚 · 虫鸣微风';
      } else if (cicadaActiveNow && ['sycamore', 'old_pool', 'gate', 'dorm'].includes(currentZone.id)) {
        atmosphereLabel = `${currentZone.name} · 盛夏蝉鸣`;
      } else if (distFountain < 18) {
        atmosphereLabel = '十字广场 · 喷水池潺潺';
      } else if (distPingPong < 20 && !quiet) {
        atmosphereLabel = '行政楼广场 · 课间乒乓';
      } else if (slot === 'morning' && !quiet) {
        atmosphereLabel = `${currentZone.name} · 清晨鸟鸣早读`;
      } else {
        atmosphereLabel = `${currentZone.name} · 自然校园声场`;
      }

      if (!canEmitSound()) return;
      const now = ctx.currentTime;

      // 室内外低通衰减与空间回声联动（严防多区叠加轰鸣）
      const targetLPF = inInterior ? (isRain ? 540 : 680) : (isSnow ? 2400 : 16000);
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

      const indoorMul = inInterior ? 0.26 : 1.0;
      const baseWindFreq = isRain ? 540 : (isAutumn ? 660 : (isSnow ? 290 : 410));
      if (windFilter) windFilter.frequency.setTargetAtTime(baseWindFreq, now, 0.45);
      windGain.gain.setTargetAtTime((isRain ? 0.044 : isSnow ? 0.028 : isAutumn ? 0.024 : 0.017) * indoorMul, now, 0.35);

      // 分层雨声（室外明亮细雨 + 室内隔窗听雨温暖雨体）
      rainGain.gain.setTargetAtTime((isRain ? (inInterior ? 0.014 : 0.054) : 0.0), now, 0.35);
      if (rainBodyGain) {
        rainBodyGain.gain.setTargetAtTime((isRain ? (inInterior ? 0.032 : 0.028) : 0.0), now, 0.35);
      }
      snowGain.gain.setTargetAtTime((isSnow ? 0.024 : 0.0) * indoorMul, now, 0.35);

      // 水景（老泳池 + 十字喷水池 + 弯月水池）
      let waterLevel = 0;
      if (nearWaterFeature) {
        if (currentZone.id === 'old_pool' && isOldEra) waterLevel = Math.max(waterLevel, 0.026 * resolved.atten);
        if (distFountain < 22) waterLevel = Math.max(waterLevel, 0.025 * (1 - distFountain / 22));
        if (distPond < 20) waterLevel = Math.max(waterLevel, 0.016 * (1 - distPond / 20));
      }
      waterGain.gain.setTargetAtTime(waterLevel, now, 0.4);

      // 盛夏成都蝉鸣（轻柔自然起伏，绝不喧宾夺主）
      if (cicadaGain) {
        const treeBoost = ['sycamore', 'old_pool', 'gate', 'dorm', 'library'].includes(currentZone.id) ? 1.0 : 0.55;
        const targetCicada = cicadaActiveNow ? (0.0095 * treeBoost) : 0.0;
        cicadaGain.gain.setTargetAtTime(targetCicada, now, 0.65);
      }

      // 校园生活背景微语（午饭食堂 / 课间 / 周五放学 / 清晨早读微弱书声）
      const wantMorningRead = !quiet && !isRain && slot === 'morning' && simMin >= 435 && simMin <= 480
        && (currentZone.id === 'classroom' || currentZone.id === 'sycamore' || currentIndoorId === 'classroom');
      const wantMurmur = !quiet && !isRain && (
        wantMorningRead ||
        (slot === 'lunch' && (currentZone.id === 'canteen' || currentIndoorId === 'canteen')) ||
        (slot === 'break' && ['classroom', 'shop', 'sycamore'].includes(currentZone.id)) ||
        (slot === 'friday_leave' && ['gate', 'sycamore'].includes(currentZone.id))
      );
      murmurGain.gain.setTargetAtTime(wantMurmur ? (wantMorningRead ? 0.011 : 0.016) * (inInterior ? 0.62 : resolved.atten) : 0.0, now, 0.45);

      // 雷雨天室外/檐下间歇雨滴轻点
      if (isRain && !inInterior && nowMs - lastRainDropAt > 1800 + (nowMs % 1600)) {
        lastRainDropAt = nowMs;
        if (Math.random() < 0.65) playTone(1650 + Math.random() * 850, 920, 0.04, 0.011, 'sine', ambientBus);
      }

      // 鸟鸣（白天晴朗室外或清晨多音节鸟鸣）
      if (!inInterior && !isRain && !isSnow && isDay && nowMs - lastBirdAt > 4800 + (nowMs % 3200)) {
        lastBirdAt = nowMs;
        if (Math.random() < (slot === 'morning' ? 0.78 : 0.48)) playChirp(0.02 * resolved.atten);
      }
      // 夜晚虫鸣（晚自习/夜晚室外）
      if (!inInterior && !isRain && !isSnow && !isDay && nowMs - lastCricketAt > 4200) {
        lastCricketAt = nowMs;
        if (Math.random() < 0.62) playCricket(0.014);
      }
      // 球场拍球声（仅非空校白天且靠近篮球场/足球场）
      if (!inInterior && !quiet && !isRain && !isSnow && isDay && (currentZone.id === 'basketball' || currentZone.id === 'football') && nowMs - lastBallAt > 1650) {
        lastBallAt = nowMs;
        if (Math.random() < 0.62) playBallBounce(0.032 * resolved.atten);
      }
      // 行政楼广场乒乓球清脆对打声
      if (!inInterior && !quiet && !isRain && !isSnow && isDay && distPingPong < 22 && nowMs - lastPingPongAt > 3100) {
        lastPingPongAt = nowMs;
        if (Math.random() < 0.68) playPingPongRally(0.02 * (1 - distPingPong / 24));
      }
      // 盛夏昔日老泳池划水微声
      if (!inInterior && isOldEra && isSunny && isDay && currentZone.id === 'old_pool' && nowMs - lastPoolSplashAt > 2800) {
        lastPoolSplashAt = nowMs;
        if (Math.random() < 0.65) playPoolSplash(0.018 * resolved.atten);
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
        atmosphereLabel,
        surface: currentSurface,
        planeActive: planeActiveNow,
        cicadaActive: cicadaActiveNow,
        pianoPlaying: pianoPlayingSong,
        pianoNoteCount,
        hasConvolver: Boolean(convolverNode),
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
