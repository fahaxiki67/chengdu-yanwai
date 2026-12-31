// 成都盐外 · 时光影集 v57 时光时刻与泳池旧照对照引擎
// 严格 0 新增 WebGL 纹理：实拍老照片采用按需加载 HTML <img>，箱轮声采用纯 WebAudio 柔和合成并跟随总静音
import * as THREE from 'three';

export const POOL_OLD_PHOTOS = [
  {
    src: 'photos/landmarks/lm_026.webp',
    title: '旧游泳池与周边 · 校友回忆',
    note: '相近视角 · 蓝拱廊垂满白花、池岸球形灌木与不锈钢扶梯',
  },
  {
    src: 'photos/landmarks/lm_025.webp',
    title: '旧游泳池 · 校友回忆',
    note: '相近视角 · 六泳道水面、扶梯、远处红黄旗杆与白色教学楼',
  },
];

// 白名单公开场景定义（仅允许这些 ID 进入公开分享链接）
export const MOMENT_DEFS = {
  break_time: {
    id:'break_time', group:'bells', label:'课间', title:'09:39 · 课间十分钟', subtitle:'中学部北门',
    era:'old', day:3, simMin:579.3, weather:'sunny', simRate:.43,
    camLocal:[-.35,2.33,37.65], tgtLocal:[-.35,1.88,44],
    walkDrop:{x:0,z:42,yaw:0,pitch:-.06},
    toggleId:'back_class', toggleLabel:'快上课了',
    whisper:'「最后一道题，你选的啥？」', whisperDelayMs:2100, whisperHoldMs:2600,
  },
  back_class: {
    id:'back_class', group:'bells', label:'回教室', title:'09:43 · 该回教室了', subtitle:'中学部北门',
    era:'old', day:3, simMin:583.27, weather:'sunny', simRate:.42,
    camLocal:[-.35,2.33,37.65], tgtLocal:[-.35,1.88,44],
    walkDrop:{x:0,z:42,yaw:0,pitch:-.06},
    toggleId:'lunch_dash', toggleLabel:'冲向食堂',
  },
  lunch_dash: {
    id:'lunch_dash', group:'bells', label:'午饭', title:'12:00 · 冲向一食堂', subtitle:'从中学部北门出发',
    era:'old', day:3, simMin:720.52, weather:'sunny', simRate:.42,
    camLocal:[-7.5,2.51,40.12], tgtLocal:[-1.44,1.76,44.58],
    walkDrop:{x:-4,z:43,yaw:-1.57,pitch:-.06},
    toggleId:'break_time', toggleLabel:'再看课间',
    whisper:'「帮我占个位子！」', whisperDelayMs:2200, whisperHoldMs:2400,
  },
  friday_home: {
    id: 'friday_home',
    group: 'commute',
    label: '周五放学',
    title: '周五 17:00 · 梧桐道回家',
    subtitle: '拖箱子迎面走向校门',
    era: 'old',
    day: 5,
    simMin: 1020,
    weather: 'sunny',
    // 离校和返校采用同一机位，给近处的行李箱留出画面。
    camLocal: [18.08, 2.88, 106.9],
    tgtLocal: [17.68, 1.18, 89.0],
    walkDrop: { x: 17.5, z: 98.5, yaw: Math.PI, pitch: -0.06 },
    toggleId: 'sunday_back',
    toggleLabel: '周日下午，再看一眼',
    whisper: '「你星期天几点到？」',
    whisperDelayMs: 3600,
    whisperHoldMs: 5600,
    simRate: 0.38,
    dualSpec: {
      topLabel: '周五 17:00 · 梧桐道拖箱回家',
      bottomLabel: '周日 16:45 · 同一条路返校',
      altDay: 7,
      altSimMin: 1005,
      defaultQuote: '当年盼着周五拖箱子冲向校门，现在好想再走回寝室一次。',
    },
  },
  sunday_back: {
    id: 'sunday_back',
    group: 'commute',
    label: '周日返校',
    title: '周日 16:45 · 同一条梧桐道',
    subtitle: '零星拖箱走向宿舍',
    era: 'old',
    day: 7,
    simMin: 1005,
    weather: 'sunny',
    camLocal: [18.08, 2.88, 106.9],
    tgtLocal: [17.68, 1.18, 89.0],
    walkDrop: { x: 17.5, z: 98.5, yaw: Math.PI, pitch: -0.06 },
    toggleId: 'friday_home',
    toggleLabel: '回到周五',
    whisper: '',
    simRate: 0.38,
    dualSpec: {
      topLabel: '周五 17:00 · 梧桐道拖箱回家',
      bottomLabel: '周日 16:45 · 同一条路返校',
      altDay: 5,
      altSimMin: 1020,
      topIsAlt: true,
      defaultQuote: '周五迎着阳光回家，周日傍晚拖着箱子再走回盐外。',
    },
  },
  old_pool: {
    id: 'old_pool',
    group: 'pool',
    label: '老泳池今昔',
    title: '这里以前是游泳池',
    subtitle: '水面、扶梯与蓝拱廊',
    era: 'old',
    day: 3,
    simMin: 940,
    weather: 'sunny',
    // 老泳池初始相近视角（校园局部坐标：避开东侧大树冠，直视水面、扶梯、跳台与西岸白花蓝拱廊）
    camLocal: [-19.4, 6.8, -8.0],
    tgtLocal: [-33.0, 1.4, -22.2],
    // 两代都看得全的公共安全俯瞰机位（保留前景旗杆作参照但不挡下沉阶梯与泳池正中）
    sharedCamWorld: [-10.4, 19.8, -5.2],
    sharedTgtWorld: [-33.6, 1.4, -20.8],
    walkDropOld: { x: -21.2, z: -10.5, yaw: -Math.PI * 0.80, pitch: -0.10 },
    walkDropNew: { x: -21.2, z: -10.5, yaw: -Math.PI * 0.80, pitch: -0.10 },
    simRate: null,
    dualSpec: {
      topLabel: '昔日盐外 · 六泳道露天老泳池',
      bottomLabel: '今日盐外 · 原址下沉图书馆',
      defaultQuote: '夏天的六条泳道，空气里全是爬山虎和七里香的味儿。',
    },
  },
};

export const VALID_MOMENT_IDS = Object.freeze(Object.keys(MOMENT_DEFS));

const _vFrom = new THREE.Vector3();
const _vTo = new THREE.Vector3();
const _vTgtFrom = new THREE.Vector3();
const _vTgtTo = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vCurTgt = new THREE.Vector3();
const _vTmp = new THREE.Vector3();

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// 轻量柔和行李箱滚轮声（仅近处轻响、跟随总静音与暂停、离开立刻停声）
class SuitcaseRollAudio {
  constructor(isMutedFn) {
    this.isMuted = isMutedFn || (() => false);
    this.ctx = null;
    this.master = null;
    this.src = null;
    this.lfo = null;
    this.running = false;
  }

  _ensure() {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 1.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 2.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 195;
      bp.Q.value = 1.6;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 460;

      const pulseGain = ctx.createGain();
      pulseGain.gain.value = 0.72;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 4.2;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.24;
      lfo.connect(lfoDepth);
      lfoDepth.connect(pulseGain.gain);

      const master = ctx.createGain();
      master.gain.value = 0.0001;

      src.connect(bp);
      bp.connect(lp);
      lp.connect(pulseGain);
      pulseGain.connect(master);
      master.connect(ctx.destination);

      src.start();
      lfo.start();
      this.ctx = ctx;
      this.src = src;
      this.lfo = lfo;
      this.master = master;
      return ctx;
    } catch (_) {
      return null;
    }
  }

  setLevel(level) {
    const target = Math.max(0, Math.min(0.055, Number(level) || 0));
    if (target <= 0.0006 || this.isMuted()) {
      this.stop();
      return;
    }
    const ctx = this._ensure();
    if (!ctx || !this.master) return;
    if (ctx.state === 'suspended') {
      // 不强行触发未解锁自动播放报错，静默尝试恢复
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return;
    this.running = true;
    try {
      this.master.gain.setTargetAtTime(target, ctx.currentTime, 0.14);
    } catch (_) {}
  }

  stop() {
    if (!this.ctx || !this.master) {
      this.running = false;
      return;
    }
    this.running = false;
    try {
      this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    } catch (_) {}
  }
}

export class YanwaiMemoryMoments {
  constructor(ctx) {
    this.ctx = ctx;
    this.activeId = null;
    this.snapshot = null;
    this.cameraHandedBack = false;
    this.camLerp = null; // { t, dur }
    this.poolUsingSharedCam = false;

    // 老照片对照浮层状态（同时支持时刻模式与漫步走近泳池共用入口）
    this.photoOpen = false;
    this.photoHolding = false;
    this.photoPinned = false;
    this.photoIdx = 0;
    this.photoHoldKeyActive = false;

    this._whisperTimers = [];
    this.rollAudio = new SuitcaseRollAudio(ctx.isMuted);

    this._bindDom();
  }

  _el(id) {
    return document.getElementById(id);
  }

  _clearTimers() {
    while (this._whisperTimers.length) {
      clearTimeout(this._whisperTimers.pop());
    }
  }

  _localToWorld(arr, out) {
    this.ctx.campus.updateMatrixWorld(true);
    return out.set(arr[0], arr[1], arr[2]).applyMatrix4(this.ctx.campus.matrixWorld);
  }

  _bindDom() {
    const bar = this._el('momentBar');
    const toggleBtn = this._el('momentToggleBtn');
    const photoHoldBtn = this._el('momentPhotoHoldBtn');
    const photoToggleBtn = this._el('momentPhotoToggleBtn');
    const compareBtn = this._el('momentCompareBtn');
    const walkBtn = this._el('momentWalkBtn');
    const cardBtn = this._el('momentCardBtn');
    const shareBtn = this._el('momentShareBtn');
    const backBtn = this._el('momentBackBtn');

    const overlay = this._el('poolPhotoOverlay');
    const overlayClose = this._el('poolPhotoClose');
    const overlayPrev = this._el('poolPhotoPrev');
    const overlayNext = this._el('poolPhotoNext');
    const overlayEraBtn = this._el('poolPhotoEraBtn');

    if (bar) {
      bar.addEventListener('pointerdown', (e) => e.stopPropagation());
      bar.addEventListener('click', (e) => e.stopPropagation());
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.activeId) return;
        const def = MOMENT_DEFS[this.activeId];
        if (def.toggleId) {
          this.open(def.toggleId, { keepSnapshot: true, instant: true });
        } else if (def.group === 'pool') {
          this.togglePoolEra();
        }
      });
    }

    // 按住看旧照、松开看 3D（桌面鼠标 + 手机触屏 + 防触摸取消残留）
    if (photoHoldBtn) {
      const startHold = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.photoHolding = true;
        this.photoPinned = false;
        this._showPhotoOverlay(true);
      };
      const endHold = (e) => {
        if (!this.photoHolding) return;
        if (e) e.stopPropagation();
        this.photoHolding = false;
        if (!this.photoPinned) this._showPhotoOverlay(false);
      };
      photoHoldBtn.addEventListener('pointerdown', startHold);
      photoHoldBtn.addEventListener('pointerup', endHold);
      photoHoldBtn.addEventListener('pointercancel', endHold);
      photoHoldBtn.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse' && this.photoHolding) endHold(e);
      });
      photoHoldBtn.addEventListener('lostpointercapture', endHold);
      window.addEventListener('pointerup', endHold);
      window.addEventListener('pointercancel', endHold);
      window.addEventListener('blur', endHold);
      // 键盘聚焦时回车/空格也可切换
      photoHoldBtn.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.togglePhotoPinned();
        }
      });
    }

    if (photoToggleBtn) {
      photoToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePhotoPinned();
      });
    }

    if (compareBtn) {
      compareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof window.__yanwaiOpenCompare === 'function') {
          window.__yanwaiOpenCompare({ id: 'pool-library', left: 'old3d', right: 'new3d', split: 50 });
        }
      });
    }

    if (walkBtn) {
      walkBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.takeOverWalk();
      });
    }

    if (cardBtn) {
      cardBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openMomentPostcard();
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.copyShareLink();
      });
    }

    if (backBtn) {
      backBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.exit(true);
      });
    }

    // 老照片浮层屏蔽底层画布误转镜头，支持点击空白收起、切换第 1/2 张与原地切换今昔
    if (overlay) {
      ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove'].forEach((ev) => {
        overlay.addEventListener(ev, (e) => {
          if (this.photoOpen) e.stopPropagation();
        }, { passive: false });
      });
      overlay.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === overlay && this.photoPinned) {
          this.closePhotoOverlay();
        }
      });
    }
    if (overlayClose) {
      overlayClose.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closePhotoOverlay();
      });
    }
    if (overlayPrev) {
      overlayPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        this.setPhotoIndex((this.photoIdx - 1 + POOL_OLD_PHOTOS.length) % POOL_OLD_PHOTOS.length);
      });
    }
    if (overlayNext) {
      overlayNext.addEventListener('click', (e) => {
        e.stopPropagation();
        this.setPhotoIndex((this.photoIdx + 1) % POOL_OLD_PHOTOS.length);
      });
    }
    if (overlayEraBtn) {
      overlayEraBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closePhotoOverlay();
        if (this.activeId === 'old_pool') {
          this.togglePoolEra();
        } else {
          const nextOld = !this.ctx.isOldEra();
          this.ctx.setEra(nextOld);
          this.ctx.ensureWalkSafePos();
          this.ctx.showToast(nextOld ? '回到昔日盐外 · 露天老泳池' : '切换到今日盐外 · 下沉图书馆', 2600);
        }
      });
    }

    // 键盘支持：在泳池时刻中按住 O 看旧照、松开回 3D，按 Escape 关闭照片或退出时刻
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Escape') {
        if (this.photoOpen) {
          e.preventDefault();
          this.closePhotoOverlay();
          return;
        }
        if (this.activeId) {
          e.preventDefault();
          this.exit(true);
        }
        return;
      }
      if (this.activeId === 'old_pool' && e.code === 'KeyO' && !e.repeat) {
        this.photoHoldKeyActive = true;
        this.photoHolding = true;
        this.photoPinned = false;
        this._showPhotoOverlay(true);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyO' && this.photoHoldKeyActive) {
        this.photoHoldKeyActive = false;
        this.photoHolding = false;
        if (!this.photoPinned) this._showPhotoOverlay(false);
      }
    });
  }

  isActive() {
    return Boolean(this.activeId);
  }

  getActiveId() {
    return this.activeId;
  }

  getActiveTitle() {
    if (!this.activeId) return '';
    const def = MOMENT_DEFS[this.activeId];
    if (!def) return '';
    if (this.activeId === 'old_pool') {
      return this.ctx.isOldEra() ? '老泳池' : '下沉馆';
    }
    return def.label;
  }

  getSimRateOverride() {
    if (!this.activeId) return null;
    const def = MOMENT_DEFS[this.activeId];
    return def && typeof def.simRate === 'number' ? def.simRate : null;
  }

  handBackCamera() {
    if (!this.activeId) return;
    this.cameraHandedBack = true;
    this.camLerp = null;
  }

  _captureSnapshot() {
    return {
      mode: this.ctx.getMode(),
      camPos: this.ctx.camera.position.clone(),
      camTgt: this.ctx.controls.target.clone(),
      walkPose: this.ctx.getWalkPose(),
      era: this.ctx.isOldEra(),
      day: this.ctx.getDay(),
      simMin: this.ctx.getSimMin(),
      paused: this.ctx.getPaused(),
      speed: this.ctx.getSpeed(),
      weather: this.ctx.getWeather(),
      weatherManual: this.ctx.getWeatherManual(),
      pins: this.ctx.getPinsVisible(),
      danmu: this.ctx.getDanmuEnabled(),
    };
  }

  _hideWhisper() {
    const el = this._el('momentWhisper');
    if (el) {
      el.classList.remove('show');
      el.hidden = true;
      el.textContent = '';
    }
  }

  _scheduleWhisper(def) {
    this._clearTimers();
    this._hideWhisper();
    if (!def || !def.whisper) return;
    const el = this._el('momentWhisper');
    if (!el) return;
    const t1 = setTimeout(() => {
      if (this.activeId !== def.id) return;
      el.textContent = def.whisper;
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('show'));
      const t2 = setTimeout(() => {
        if (this.activeId !== def.id) return;
        el.classList.remove('show');
        const t3 = setTimeout(() => {
          if (this.activeId === def.id) el.hidden = true;
        }, 420);
        this._whisperTimers.push(t3);
      }, def.whisperHoldMs || 5200);
      this._whisperTimers.push(t2);
    }, def.whisperDelayMs || 3500);
    this._whisperTimers.push(t1);
  }

  _computeTargetPose(def, useSharedPoolCam = false) {
    const pos = new THREE.Vector3();
    const tgt = new THREE.Vector3();
    if (def.id === 'old_pool' && useSharedPoolCam) {
      pos.set(def.sharedCamWorld[0], def.sharedCamWorld[1], def.sharedCamWorld[2]);
      tgt.set(def.sharedTgtWorld[0], def.sharedTgtWorld[1], def.sharedTgtWorld[2]);
    } else if (def.camWorld) {
      pos.set(def.camWorld[0], def.camWorld[1], def.camWorld[2]);
      tgt.set(def.tgtWorld[0], def.tgtWorld[1], def.tgtWorld[2]);
    } else if (def.camLocal) {
      this._localToWorld(def.camLocal, pos);
      this._localToWorld(def.tgtLocal, tgt);
    }
    // 保持近景机位。轨道控制器的最短半径为 14 米，只沿视线延伸目标点。
    if (def.group==='bells') tgt.sub(pos).setLength(15).add(pos);
    return { pos, tgt };
  }

  _moveCameraTo(pos, tgt, instant = false) {
    this.cameraHandedBack = false;
    if (instant) {
      this.camLerp = null;
      this.ctx.camera.position.copy(pos);
      this.ctx.controls.target.copy(tgt);
      this.ctx.controls.update();
    } else {
      _vFrom.copy(this.ctx.camera.position);
      _vTgtFrom.copy(this.ctx.controls.target);
      _vTo.copy(pos);
      _vTgtTo.copy(tgt);
      this.camLerp = { t: 0, dur: 0.72 };
    }
  }

  open(id, opts = {}) {
    const def = MOMENT_DEFS[id];
    if (!def) return false;

    this._clearTimers();
    this._hideWhisper();
    this.closePhotoOverlay();
    this.rollAudio.stop();

    if (!this.snapshot && !opts.keepSnapshot) {
      this.snapshot = this._captureSnapshot();
    }

    this.activeId = def.id;
    const targetEraOld = opts.era === 'new' ? false : (opts.era === 'old' ? true : def.era !== 'new');
    this.poolUsingSharedCam = (def.id === 'old_pool' && !targetEraOld);

    // 切回 3D 校园视图，退出漫步和自动导览以便自由环视与静止定格
    this.ctx.ensureCampusView();
    if (this.ctx.isWalkOn()) this.ctx.setWalk(false, null, { silentCam: true });
    if (this.ctx.isTourOn()) this.ctx.setTour(false, true);

    // 配置场景时刻（不永久改写用户偏好，退出时完整还原）
    this.ctx.setEra(targetEraOld);
    this.ctx.setWeatherTemp(def.weather || 'sunny');
    this.ctx.setDayTemp(def.day);
    this.ctx.setSimMin(def.simMin);
    this.ctx.setPinsTemp(false);
    this.ctx.setDanmuTemp(false);
    // 确保模型与时间按选定时刻就绪；若不是 URL 明确要求暂停，则自动让画面动起来
    if (!opts.respectPause) {
      this.ctx.setPaused(false);
    }

    const { pos, tgt } = this._computeTargetPose(def, this.poolUsingSharedCam);
    this._moveCameraTo(pos, tgt, Boolean(opts.instant));

    this._syncBarUI();
    this._scheduleWhisper(def);
    this.ctx.onMomentChanged(this.activeId);
    return true;
  }

  togglePoolEra() {
    if (this.activeId !== 'old_pool') return;
    const def = MOMENT_DEFS.old_pool;
    const nextOld = !this.ctx.isOldEra();
    // 切换年代前先保证过渡到两代都看得全的公共安全机位，防止旧泳池低机位切下沉馆只看到墙
    if (!this.poolUsingSharedCam) {
      this.poolUsingSharedCam = true;
      const { pos, tgt } = this._computeTargetPose(def, true);
      this._moveCameraTo(pos, tgt, false);
    }
    this.ctx.setEra(nextOld);
    this._syncBarUI();
    this.ctx.onMomentChanged(this.activeId);
  }

  _syncBarUI() {
    const bar = this._el('momentBar');
    if (!bar) return;
    if (!this.activeId) {
      bar.hidden = true;
      return;
    }
    const def = MOMENT_DEFS[this.activeId];
    const isPool = def.group === 'pool';
    const isOld = this.ctx.isOldEra();

    const titleEl = this._el('momentTitle');
    const subEl = this._el('momentSub');
    const toggleBtn = this._el('momentToggleBtn');
    const photoHoldBtn = this._el('momentPhotoHoldBtn');
    const photoToggleBtn = this._el('momentPhotoToggleBtn');
    const compareBtn = this._el('momentCompareBtn');
    if (compareBtn) compareBtn.hidden = !isPool;

    if (titleEl) {
      titleEl.textContent = isPool
        ? (isOld ? '这里以前是游泳池' : '这里如今是下沉图书馆')
        : def.title;
    }
    if (subEl) {
      subEl.textContent = isPool
        ? (isOld ? '昔日六泳道 · 按住看当年的老照片' : '2021 年原址改建 · 同机位今昔对照')
        : def.subtitle;
    }
    if (toggleBtn) {
      toggleBtn.textContent = isPool
        ? (isOld ? '看看今天' : '回到老泳池')
        : def.toggleLabel;
    }
    if (photoHoldBtn) photoHoldBtn.hidden = !isPool;
    if (photoToggleBtn) {
      photoToggleBtn.hidden = !isPool;
      photoToggleBtn.textContent = this.photoPinned ? '收起照片' : '看当年的照片';
    }
    bar.hidden = false;
  }

  // 打开独立老照片对照（支持漫步走近泳池/下沉馆时共用同一现场入口）
  openPoolPhotoFromWalk() {
    this.photoHolding = false;
    this.photoPinned = true;
    this._showPhotoOverlay(true);
  }

  togglePhotoPinned() {
    if (this.photoPinned && this.photoOpen) {
      this.closePhotoOverlay();
    } else {
      this.photoHolding = false;
      this.photoPinned = true;
      this._showPhotoOverlay(true);
    }
  }

  closePhotoOverlay() {
    this.photoHolding = false;
    this.photoPinned = false;
    this.photoHoldKeyActive = false;
    this._showPhotoOverlay(false);
  }

  setPhotoIndex(idx) {
    this.photoIdx = ((idx % POOL_OLD_PHOTOS.length) + POOL_OLD_PHOTOS.length) % POOL_OLD_PHOTOS.length;
    this._renderPhotoOverlay();
  }

  _renderPhotoOverlay() {
    const item = POOL_OLD_PHOTOS[this.photoIdx] || POOL_OLD_PHOTOS[0];
    const img = this._el('poolPhotoImg');
    const cap = this._el('poolPhotoCaption');
    const note = this._el('poolPhotoNote');
    const cnt = this._el('poolPhotoCounter');
    const eraBtn = this._el('poolPhotoEraBtn');
    const controlsRow = this._el('poolPhotoControls');
    if (img && img.getAttribute('src') !== item.src) {
      img.setAttribute('src', item.src);
      img.setAttribute('alt', item.title);
    }
    if (cap) cap.textContent = item.title;
    if (note) note.textContent = this.photoHolding ? '松开回到 3D 校园 · ' + item.note : item.note;
    if (cnt) cnt.textContent = `${this.photoIdx + 1} / ${POOL_OLD_PHOTOS.length}`;
    if (eraBtn) eraBtn.textContent = this.ctx.isOldEra() ? '看看今天（下沉馆）' : '回到昔日老泳池';
    if (controlsRow) controlsRow.hidden = this.photoHolding && !this.photoPinned;
  }

  _showPhotoOverlay(open) {
    const overlay = this._el('poolPhotoOverlay');
    if (!overlay) return;
    this.photoOpen = Boolean(open);
    if (this.photoOpen) {
      this._renderPhotoOverlay();
      overlay.hidden = false;
      overlay.classList.toggle('is-holding', this.photoHolding && !this.photoPinned);
      overlay.setAttribute('aria-hidden', 'false');
    } else {
      overlay.hidden = true;
      overlay.classList.remove('is-holding');
      overlay.setAttribute('aria-hidden', 'true');
    }
    this._syncBarUI();
  }

  takeOverWalk() {
    if (!this.activeId) return;
    const def = MOMENT_DEFS[this.activeId];
    const curOld = this.ctx.isOldEra();
    const drop = def.group === 'pool'
      ? (curOld ? def.walkDropOld : def.walkDropNew)
      : def.walkDrop;
    // 退出时刻模式但不还原时间和年代，让校友顺着当前这一刻直接走进去
    this._clearTimers();
    this._hideWhisper();
    this.closePhotoOverlay();
    this.rollAudio.stop();
    this.activeId = null;
    this.camLerp = null;
    this._syncBarUI();
    this.snapshot = null;
    this.ctx.onMomentChanged(null);
    this.ctx.enterWalkAt(drop);
  }

  buildShareUrl() {
    if (!this.activeId || !MOMENT_DEFS[this.activeId]) return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    const p = new URLSearchParams();
    p.set('moment', this.activeId);
    if (this.activeId === 'old_pool') {
      p.set('era', this.ctx.isOldEra() ? 'old' : 'new');
    }
    return `${base}?${p.toString()}`;
  }

  async copyShareLink() {
    const url = this.buildShareUrl();
    if (!url) return '';
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {}
    }
    this.ctx.showToast(copied ? '已复制分享链接，可直接发给老同学' : '已生成链接：' + url, 3200);
    return url;
  }

  openMomentPostcard() {
    if (!this.activeId) return;
    const def = MOMENT_DEFS[this.activeId];
    if (!def || !def.dualSpec) {
      this.ctx.openPostcard({ mode: '3d' });
      return;
    }
    // 清除按钮与浮层后，静默同机位拍下两张（昔日/今日 或 周五/周日）供上下双图 900×1200 明信片使用
    const prevEra = this.ctx.isOldEra();
    const prevDay = this.ctx.getDay();
    const prevMin = this.ctx.getSimMin();
    const prevCam = this.ctx.camera.position.clone();
    const prevTgt = this.ctx.controls.target.clone();

    let topUrl = null;
    let bottomUrl = null;

    if (def.group === 'pool') {
      // 保证两代在同一公共安全机位拍对照
      const { pos, tgt } = this._computeTargetPose(def, true);
      this.ctx.camera.position.copy(pos);
      this.ctx.controls.target.copy(tgt);
      this.ctx.controls.update();

      this.ctx.setEra(true);
      topUrl = this.ctx.captureClean3dFrame();

      this.ctx.setEra(false);
      bottomUrl = this.ctx.captureClean3dFrame();

      this.ctx.setEra(prevEra);
      this.ctx.camera.position.copy(prevCam);
      this.ctx.controls.target.copy(prevTgt);
      this.ctx.controls.update();
    } else {
      // 周五 17:00 与 周日 16:45 同机位对照
      const { pos, tgt } = this._computeTargetPose(def, false);
      this.ctx.camera.position.copy(pos);
      this.ctx.controls.target.copy(tgt);
      this.ctx.controls.update();

      this.ctx.setDayTemp(5);
      this.ctx.setSimMin(1020);
      this.ctx.syncBoardersOnce(5, 1020);
      topUrl = this.ctx.captureClean3dFrame();

      this.ctx.setDayTemp(7);
      this.ctx.setSimMin(1005);
      this.ctx.syncBoardersOnce(7, 1005);
      bottomUrl = this.ctx.captureClean3dFrame();

      this.ctx.setDayTemp(prevDay);
      this.ctx.setSimMin(prevMin);
      this.ctx.syncBoardersOnce(prevDay, prevMin);
      this.ctx.camera.position.copy(prevCam);
      this.ctx.controls.target.copy(prevTgt);
      this.ctx.controls.update();
    }

    this.ctx.openPostcard({
      mode: 'dual',
      topUrl,
      bottomUrl,
      topLabel: def.dualSpec.topLabel,
      bottomLabel: def.dualSpec.bottomLabel,
      defaultQuote: def.dualSpec.defaultQuote,
    });
  }

  exit(restore = true) {
    this._clearTimers();
    this._hideWhisper();
    this.closePhotoOverlay();
    this.rollAudio.stop();

    const snap = this.snapshot;
    this.activeId = null;
    this.camLerp = null;
    this.cameraHandedBack = false;
    this.poolUsingSharedCam = false;
    this.snapshot = null;
    this._syncBarUI();

    if (restore && snap) {
      this.ctx.setEra(snap.era);
      this.ctx.setDayTemp(snap.day);
      this.ctx.setSimMin(snap.simMin);
      this.ctx.setPaused(snap.paused);
      this.ctx.setSpeed(snap.speed);
      this.ctx.restoreWeather(snap.weather, snap.weatherManual);
      this.ctx.setPinsTemp(snap.pins);
      this.ctx.setDanmuTemp(snap.danmu);

      if (snap.mode === 'walk') {
        this.ctx.enterWalkAt(snap.walkPose);
      } else if (snap.mode === 'tour') {
        this.ctx.setTour(true, false);
      } else {
        this.ctx.camera.position.copy(snap.camPos);
        this.ctx.controls.target.copy(snap.camTgt);
        this.ctx.controls.update();
      }
    }
    this.ctx.onMomentChanged(null);
  }

  update(dt) {
    if (!this.activeId) return;

    // 1. 仅在尚未交还镜头时执行平滑过渡
    if (this.camLerp && !this.cameraHandedBack) {
      this.camLerp.t += dt;
      const k = smoothstep(this.camLerp.t / Math.max(0.001, this.camLerp.dur));
      _vCur.lerpVectors(_vFrom, _vTo, k);
      _vCurTgt.lerpVectors(_vTgtFrom, _vTgtTo, k);
      this.ctx.camera.position.copy(_vCur);
      this.ctx.controls.target.copy(_vCurTgt);
      this.ctx.controls.update();
      if (this.camLerp.t >= this.camLerp.dur) {
        this.camLerp = null;
      }
    }

    // 2. 周五/周日片段近处箱轮滚动声（距离 < 26m 轻响，暂停/静音/无近处拖箱人时停声）
    const def = MOMENT_DEFS[this.activeId];
    if (def?.group==='bells' && !this.ctx.getPaused() && !this.cameraHandedBack) {
      const minute=this.ctx.getSimMin();
      if(def.id==='break_time' && minute>=583.27) {
        this.activeId='back_class';
        this._syncBarUI();
        this.ctx.onMomentChanged(this.activeId);
      } else if ((def.id==='back_class' && minute>=587.4) || (def.id==='lunch_dash' && minute>=728.9)) {
        this.open(def.toggleId,{keepSnapshot:true,instant:false});
      }
    }
    if (def && def.group === 'commute' && !this.ctx.getPaused() && !this.ctx.isMuted()) {
      const boarders = this.ctx.getBoarders();
      let minDist = Infinity;
      for (let i = 0; i < boarders.length; i++) {
        const g = boarders[i].g;
        if (!g || !g.visible) continue;
        g.getWorldPosition(_vTmp);
        const d = _vTmp.distanceTo(this.ctx.camera.position);
        if (d < minDist) minDist = d;
      }
      if (minDist < 26) {
        const factor = Math.max(0, 1 - minDist / 26);
        this.rollAudio.setLevel(0.008 + factor * factor * 0.038);
      } else {
        this.rollAudio.stop();
      }
    } else {
      this.rollAudio.stop();
    }
  }

  getDebugState() {
    return {
      activeId: this.activeId,
      hasSnapshot: Boolean(this.snapshot),
      cameraHandedBack: this.cameraHandedBack,
      poolUsingSharedCam: this.poolUsingSharedCam,
      photoOpen: this.photoOpen,
      photoHolding: this.photoHolding,
      photoPinned: this.photoPinned,
      photoIdx: this.photoIdx,
      rollAudioRunning: this.rollAudio.running,
      shareUrl: this.buildShareUrl(),
    };
  }
}
