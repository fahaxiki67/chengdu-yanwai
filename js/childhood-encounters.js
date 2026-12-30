// 成都盐外 · 时光影集 v59「童年奇遇」校园随机偶遇、短同行、合影与隐藏彩蛋「童年的某个暑假」引擎
// 严格 0 新增 WebGL 纹理、按需惰性构建单例复用（冷启 0 实例化开销）、受独立「童年奇遇」开关 100% 控制
import * as T from 'three';
import { DIGIMON_PAIRS, buildDigimonPair } from './digimon-cast.js?v=61';
import { buildPikachuSculpt } from './childhood-mascots.js?v=61';

export const DIGIMON_SEEN_KEY = 'yanwai_digimon_seen_v1';
export const SUMMER_EGG_QUOTE = '那年我们还小，以为暑假很长，以为永远都不会长大。';

// 8 处全校开阔、双年代防碰撞且严避 9 条核心通路与 10 位向导 NPC 的偶遇候选点
export const ENCOUNTER_SPOTS = [
  { id: 'gate_avenue',  place: '梧桐林荫大道南口', x:  14.8, z:  96.5, ry:  0.42 },
  { id: 'middle_plaza', place: '中学部喷水池东侧', x:   5.8, z:  43.2, ry: -0.35 },
  { id: 'track_east',   place: '300米操场东南边',  x:  11.2, z:  24.5, ry: -0.82 },
  { id: 'admin_square', place: '行政楼广场北侧',   x:  20.6, z:  33.5, ry: -1.12 },
  { id: 'intl_lawn',    place: '国际部围栏南侧',   x:  20.4, z:  18.8, ry: -1.18 },
  { id: 'primary_east', place: '小学部圆弧楼东侧', x: -18.2, z:   9.5, ry:  0.96 },
  { id: 'dormf_pond',   place: '女生公寓水池旁',   x:  24.2, z:  58.2, ry: -0.65 },
  { id: 'bball_west',   place: '北区篮球场西侧',   x: -14.8, z: -48.5, ry:  0.52 },
];

// 隐藏彩蛋「童年的某个暑假」：昔日老泳池西岸蓝色爬山虎拱廊正中 5 米无栏杆超大拱门舞台（z=-23.68..-19.32）
// 8 位孩子站后排高阶（x=-39.02）、8 只数码宝贝错落站前排（x=-38.12），皮卡丘俏皮站南侧拱门边；
// 桌面宽屏、手机竖屏与 3:4 毕业明信片均可 100% 完整同框，严格零栏杆、零蓝柱、零灌木遮挡！
const SUMMER_LINEUP = [
  { pairId: 'pair_matt', z: -23.60 },
  { pairId: 'pair_izzy', z: -23.00 },
  { pairId: 'pair_sora', z: -22.40 },
  { pairId: 'pair_tai',  z: -21.80 },
  { pairId: 'pair_mimi', z: -21.20 },
  { pairId: 'pair_joe',  z: -20.60 },
  { pairId: 'pair_tk',   z: -20.00 },
  { pairId: 'pair_kari', z: -19.40 },
];

const SUMMER_CAM_WIDE = {
  cam: { x: -29.2, y: 2.32, z: -21.5 },
  tgt: { x: -38.6, y: 1.38, z: -21.5 },
};
const SUMMER_CAM_CLOSE = {
  cam: { x: -33.2, y: 1.88, z: -21.5 },
  tgt: { x: -38.6, y: 1.32, z: -21.5 },
};

export class YanwaiChildhoodEncounters {
  constructor(ctx) {
    this.campus = ctx.campus;
    this.isOldEraFn = ctx.isOldEra || (() => true);
    this.getWeatherFn = ctx.getWeather || (() => 'sunny');
    this.getSimDayFn = ctx.getSimDay || (() => 1);
    this.getSimMinFn = ctx.getSimMin || (() => 435);
    this.isWalkOnFn = ctx.isWalkOn || (() => false);
    this.getWalkPosFn = ctx.getWalkPos || (() => new T.Vector3());
    this.getWalkYawFn = ctx.getWalkYaw || (() => 0);
    this.isBlockedFn = ctx.isBlocked || (() => false);
    this.isBlockedAnyEraFn = ctx.isBlockedAnyEra || (() => false);
    this.groundYAtFn = ctx.groundYAt || (() => 0.62);

    this.setEra = ctx.setEra || (() => {});
    this.setWeather = ctx.setWeather || (() => {});
    this.setSimDayMin = ctx.setSimDayMin || (() => {});
    this.setWalk = ctx.setWalk || (() => {});
    this.setWalkPose = ctx.setWalkPose || (() => {});
    this.captureClean3dFrame = ctx.captureClean3dFrame || (() => null);
    this.openPostcard = ctx.openPostcard || (() => {});
    this.showToast = ctx.showToast || (() => {});
    this.onStateChange = ctx.onStateChange || (() => {});

    this.enabled = ctx.initialEnabled !== undefined ? Boolean(ctx.initialEnabled) : true;

    this.rootGroup = new T.Group();
    this.rootGroup.name = 'childhood_encounters_root';
    if (this.campus) this.campus.add(this.rootGroup);

    // 惰性单例池（冷启为空，0 实例开销！）
    this.pairPool = new Map(); // pairId -> built pair
    this.summerPikachu = null;

    // 校园随机偶遇状态（1–3 组）
    this.activeEncounters = []; // [{ pairId, spot, built, lineIdx, met }]
    this.seenPairs = this._loadSeen();

    // 当前短同行状态
    this.following = null; // { pairId, built, kidPos: Vector3, monPos: Vector3, kidYaw, monYaw, kidMoving, monMoving, originSpot }
    // 当前单组合影状态
    this.pairPhoto = null; // { pairId, cam, tgt, prevPlayerPos, prevPlayerYaw }

    // 隐藏彩蛋「童年的某个暑假」状态
    this.summerGatherBuilt = false;
    this.summerGatherActive = false; // 满足时空条件全员在老泳池蓝廊列队
    this.summerModalActive = false;  // 进入专属毕业照合影机位态
    this.summerViewMode = 'wide';    // 'wide' | 'close'
    this.summerPrevState = null;     // 一键体验前快照，退出无损还原
    this.summerAnnounced = false;
  }

  _loadSeen() {
    try {
      const arr = JSON.parse(localStorage.getItem(DIGIMON_SEEN_KEY) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  _saveSeen() {
    try {
      localStorage.setItem(DIGIMON_SEEN_KEY, JSON.stringify([...this.seenPairs]));
    } catch (_) {}
  }

  _ensurePair(pairId) {
    let built = this.pairPool.get(pairId);
    if (!built) {
      built = buildDigimonPair(pairId);
      built.group.visible = false;
      this.rootGroup.add(built.group);
      this.pairPool.set(pairId, built);
    }
    return built;
  }

  _ensureSummerPikachu() {
    if (!this.summerPikachu) {
      this.summerPikachu = buildPikachuSculpt();
      this.summerPikachu.root.visible = false;
      this.rootGroup.add(this.summerPikachu.root);
    }
    return this.summerPikachu;
  }

  _resetPairLocalOffsets(built) {
    built.kid.root.position.set(-0.42, 0, 0);
    built.kid.root.rotation.set(0, 0, 0);
    built.mon.root.position.set(0.46, 0, 0.08);
    built.mon.root.rotation.set(0, 0, 0);
  }

  _findSafeSpot(spot) {
    // 校验原位与轻微偏移，确保孩子与数码宝贝左右两侧均不撞墙、不堵路
    const offsets = [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0.5], [-0.9, -0.5]];
    for (const [ox, oz] of offsets) {
      const x = spot.x + ox;
      const z = spot.z + oz;
      const c = Math.cos(spot.ry), s = Math.sin(spot.ry);
      const kx = x - 0.42 * c, kz = z + 0.42 * s;
      const mx = x + 0.46 * c + 0.08 * s, mz = z - 0.46 * s + 0.08 * c;
      if (!this.isBlockedAnyEraFn(x, z, 0.55) &&
          !this.isBlockedAnyEraFn(kx, kz, 0.42) &&
          !this.isBlockedAnyEraFn(mx, mz, 0.42)) {
        return { ...spot, x, z };
      }
    }
    return spot;
  }

  // 检查是否满足隐藏彩蛋「童年的某个暑假」触发条件：
  // 昔日盐外 + 盛夏（sunny）+ 周五放学（simDay===5 && 17:00–19:30）+ 童年奇遇开
  isSummerEggConditionMet() {
    if (!this.enabled) return false;
    if (!this.isOldEraFn()) return false;
    if (this.getWeatherFn() !== 'sunny') return false;
    if (this.getSimDayFn() !== 5) return false;
    const m = this.getSimMinFn();
    return m >= 1020 && m <= 1170;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled) {
      this.stopFollowing(true);
      this.exitPairPhoto(true);
      this.exitSummerEgg(true);
      this._hideAll();
    } else {
      if (this.isWalkOnFn() && this.activeEncounters.length === 0) {
        this.rollEncounters();
      } else {
        this._syncScenePlacement();
      }
    }
    this.onStateChange();
    return this.enabled;
  }

  _hideAll() {
    this.pairPool.forEach((b) => { b.group.visible = false; });
    if (this.summerPikachu) this.summerPikachu.root.visible = false;
    this.summerGatherActive = false;
  }

  // 每次进入校园漫步时按需随机刷新 1–3 组搭档（默认偏 2–3 组，克制有惊喜）
  rollEncounters(forceCount = null) {
    if (!this.enabled) return [];
    this.stopFollowing(true);
    this.exitPairPhoto(true);

    const count = forceCount !== null
      ? Math.max(1, Math.min(8, forceCount))
      : (Math.random() < 0.25 ? 1 : (Math.random() < 0.55 ? 2 : 3));

    const shuffledPairs = DIGIMON_PAIRS.slice().sort(() => Math.random() - 0.5);
    const shuffledSpots = ENCOUNTER_SPOTS.slice().sort(() => Math.random() - 0.5);

    this.activeEncounters = [];
    for (let i = 0; i < count; i++) {
      const meta = shuffledPairs[i];
      const safeSpot = this._findSafeSpot(shuffledSpots[i]);
      const built = this._ensurePair(meta.id);
      this.activeEncounters.push({
        pairId: meta.id,
        meta,
        spot: safeSpot,
        built,
        lineIdx: 0,
      });
    }
    this._syncScenePlacement();
    this.onStateChange();
    return this.activeEncounters.map((e) => ({ pairId: e.pairId, spotId: e.spot.id, place: e.spot.place }));
  }

  // 供验收/图鉴调试：一次性将 8 组全部按 8 处开阔点位展开
  revealAllEncountersForDebug() {
    if (!this.enabled) this.enabled = true;
    this.stopFollowing(true);
    this.exitPairPhoto(true);
    this.exitSummerEgg(true);
    this.activeEncounters = DIGIMON_PAIRS.map((meta, idx) => {
      const safeSpot = this._findSafeSpot(ENCOUNTER_SPOTS[idx]);
      const built = this._ensurePair(meta.id);
      return { pairId: meta.id, meta, spot: safeSpot, built, lineIdx: 0 };
    });
    this._syncScenePlacement();
    this.onStateChange();
    return this.activeEncounters.map((e) => ({
      pairId: e.pairId,
      kidName: e.meta.kidName,
      monName: e.meta.monName,
      spotId: e.spot.id,
      x: Number(e.spot.x.toFixed(2)),
      z: Number(e.spot.z.toFixed(2)),
      blocked: this.isBlockedAnyEraFn(e.spot.x, e.spot.z, 0.42),
    }));
  }

  onEnterWalk() {
    if (!this.enabled) return;
    if (this.activeEncounters.length === 0) {
      this.rollEncounters();
    } else {
      this._syncScenePlacement();
    }
  }

  onExitWalk() {
    this.stopFollowing(true);
    this.exitPairPhoto(true);
    if (this.summerModalActive) this.exitSummerEgg(true);
  }

  _syncScenePlacement() {
    if (!this.enabled) {
      this._hideAll();
      return;
    }
    // 先全部隐藏，再根据当前模式（全员暑假彩蛋 vs 校园偶遇）精准排布
    this.pairPool.forEach((b) => { b.group.visible = false; });
    if (this.summerPikachu) this.summerPikachu.root.visible = false;

    const shouldSummer = this.summerModalActive || this.isSummerEggConditionMet();
    this.summerGatherActive = shouldSummer;

    if (shouldSummer) {
      // 全员 16 位 + 皮卡丘客串在昔日老泳池蓝拱廊正中 5 米超大无栏杆拱门前错落列队（零栏杆/零柱/零灌木遮挡！）
      const y = 0.62;
      for (let i = 0; i < SUMMER_LINEUP.length; i++) {
        const item = SUMMER_LINEUP[i];
        const built = this._ensurePair(item.pairId);
        built.group.visible = true;
        built.group.position.set(0, 0, 0);
        built.group.rotation.set(0, 0, 0);
        const arcOff = Math.pow((i - 3.5) / 3.5, 2) * 0.24;
        // 后排 8 位孩子站拱门内平整阶面（微微前弧），前排 8 只数码宝贝错落站安全门宽台面朝六泳道碧水
        built.kid.root.position.set(-39.12 + arcOff, y, item.z);
        built.kid.root.rotation.set(0, Math.PI * 0.5, 0);
        built.mon.root.position.set(-38.20 + arcOff * 0.7, y, item.z + (i % 2 === 0 ? -0.06 : 0.06));
        built.mon.root.rotation.set(0, Math.PI * 0.5, 0);
      }
      const pk = this._ensureSummerPikachu();
      pk.root.position.set(-38.06, y, -18.88);
      pk.root.rotation.set(0, Math.PI * 0.5 - 0.16, 0);
      pk.root.visible = true;
      this.summerGatherBuilt = true;
      return;
    }

    // 常规校园随机偶遇 1–3 组（若某组正在短同行，则由同行系统控制坐标）
    for (const enc of this.activeEncounters) {
      const built = enc.built;
      built.group.visible = true;
      if (this.following && this.following.pairId === enc.pairId) {
        built.group.position.set(0, 0, 0);
        built.group.rotation.set(0, 0, 0);
      } else {
        this._resetPairLocalOffsets(built);
        const y = this.groundYAtFn(enc.spot.x, enc.spot.z);
        built.group.position.set(enc.spot.x, y, enc.spot.z);
        built.group.rotation.set(0, enc.spot.ry, 0);
      }
    }
  }

  // 查询主角附近可互动的偶遇搭档或老泳池暑假彩蛋
  getNearbyContext(walkPos) {
    if (!this.enabled || !walkPos) {
      return { nearEncounter: null, nearSummerEgg: false };
    }
    const nearPoolCorridor = walkPos.x >= -43.5 && walkPos.x <= -17.0 && walkPos.z >= -40.0 && walkPos.z <= -8.0;
    const nearSummerEgg = this.summerGatherActive && nearPoolCorridor && !this.summerModalActive;

    if (this.summerGatherActive || this.pairPhoto) {
      return { nearEncounter: null, nearSummerEgg };
    }

    let best = null;
    let bestD = 6.6;
    for (const enc of this.activeEncounters) {
      const px = this.following && this.following.pairId === enc.pairId
        ? this.following.kidPos.x
        : enc.spot.x;
      const pz = this.following && this.following.pairId === enc.pairId
        ? this.following.kidPos.z
        : enc.spot.z;
      const d = Math.hypot(px - walkPos.x, pz - walkPos.z);
      if (d < bestD) {
        bestD = d;
        best = enc;
      }
    }
    if (best && !this.seenPairs.has(best.pairId)) {
      this.seenPairs.add(best.pairId);
      this._saveSeen();
    }
    return { nearEncounter: best, dist: bestD, nearSummerEgg };
  }

  nextDialogLine(pairId) {
    const enc = this.activeEncounters.find((e) => e.pairId === pairId);
    if (!enc) return '';
    enc.lineIdx = (enc.lineIdx + 1) % enc.meta.lines.length;
    return enc.meta.lines[enc.lineIdx];
  }

  markSeen(pairId) {
    if (!this.seenPairs.has(pairId)) {
      this.seenPairs.add(pairId);
      this._saveSeen();
    }
  }

  // --- 简短同行：邀请一组孩子与搭档跟随主角逛一截盐外校园 ---
  startFollowing(pairId) {
    if (!this.enabled || this.summerGatherActive) return false;
    const enc = this.activeEncounters.find((e) => e.pairId === pairId);
    if (!enc) return false;
    this.exitPairPhoto(true);
    this.markSeen(pairId);

    const y = this.groundYAtFn(enc.spot.x, enc.spot.z);
    const c = Math.cos(enc.spot.ry), s = Math.sin(enc.spot.ry);
    const kidPos = new T.Vector3(enc.spot.x - 0.42 * c, y, enc.spot.z + 0.42 * s);
    const monPos = new T.Vector3(enc.spot.x + 0.46 * c + 0.08 * s, y, enc.spot.z - 0.46 * s + 0.08 * c);

    enc.built.group.position.set(0, 0, 0);
    enc.built.group.rotation.set(0, 0, 0);
    enc.built.kid.root.position.copy(kidPos);
    enc.built.kid.root.rotation.set(0, enc.spot.ry, 0);
    enc.built.mon.root.position.copy(monPos);
    enc.built.mon.root.rotation.set(0, enc.spot.ry, 0);

    this.following = {
      pairId,
      enc,
      built: enc.built,
      kidPos,
      monPos,
      kidYaw: enc.spot.ry,
      monYaw: enc.spot.ry,
      kidMoving: false,
      monMoving: false,
    };
    this.showToast(`✨ ${enc.meta.followLine}`, 3600);
    this.onStateChange();
    return true;
  }

  stopFollowing(silent = false) {
    if (!this.following) return false;
    const f = this.following;
    // 挥手道别后安全定格在当前不碰撞的邻近位置，或回到原位
    const midX = (f.kidPos.x + f.monPos.x) * 0.5;
    const midZ = (f.kidPos.z + f.monPos.z) * 0.5;
    if (!this.isBlockedAnyEraFn(midX, midZ, 0.52)) {
      f.enc.spot = { ...f.enc.spot, x: midX, z: midZ, ry: f.kidYaw };
    }
    this.following = null;
    this._syncScenePlacement();
    if (!silent) {
      this.showToast(`👋 和 ${f.enc.meta.kidName}、${f.enc.meta.monName}挥手道别啦，待会儿逛到附近还能再见！`, 3000);
    }
    this.onStateChange();
    return true;
  }

  // --- 与单组搭档并肩拍 3:4 合影明信片 ---
  startPairPhoto(pairId) {
    if (!this.enabled || this.summerGatherActive) return false;
    const enc = this.activeEncounters.find((e) => e.pairId === pairId);
    if (!enc) return false;
    this.markSeen(pairId);

    const wp = this.getWalkPosFn();
    const prevPlayerPos = { x: wp.x, z: wp.z };
    const prevPlayerYaw = this.getWalkYawFn();

    // 以搭档当前位置为基准，朝向面向镜头（ry），主角并肩站到孩子左侧
    const base = (this.following && this.following.pairId === pairId)
      ? { x: this.following.kidPos.x, z: this.following.kidPos.z, ry: this.following.kidYaw }
      : enc.spot;

    if (this.following && this.following.pairId === pairId) {
      this.stopFollowing(true);
      enc.spot = { ...enc.spot, x: base.x, z: base.z, ry: base.ry };
      this._syncScenePlacement();
    }

    const fwdX = Math.sin(base.ry);
    const fwdZ = Math.cos(base.ry);
    const rightX = Math.cos(base.ry);
    const rightZ = -Math.sin(base.ry);

    // 主角并肩站在左侧约 1.15m 处（若左侧受阻则换右侧）
    let px = base.x - rightX * 1.18;
    let pz = base.z - rightZ * 1.18;
    if (this.isBlockedFn(px, pz, 0.34)) {
      px = base.x + rightX * 1.25;
      pz = base.z + rightZ * 1.25;
    }
    this.setWalkPose(px, pz, base.ry, -0.04);

    // 温暖中近景合影机位（正前方 3.45m，若阻挡则稍微缩短）
    let dist = 3.55;
    while (dist > 2.2 && this.isBlockedFn(base.x + fwdX * dist, base.z + fwdZ * dist, 0.32)) {
      dist -= 0.35;
    }
    const centerX = (px + base.x) * 0.5;
    const centerZ = (pz + base.z) * 0.5;
    const y = this.groundYAtFn(base.x, base.z);
    this.pairPhoto = {
      pairId,
      enc,
      cam: { x: centerX + fwdX * dist, y: y + 1.48, z: centerZ + fwdZ * dist },
      tgt: { x: centerX, y: y + 0.96, z: centerZ },
      prevPlayerPos,
      prevPlayerYaw,
    };
    this.onStateChange();
    return true;
  }

  capturePairPostcard() {
    if (!this.pairPhoto) return false;
    const meta = this.pairPhoto.enc.meta;
    const imgData = this.captureClean3dFrame();
    this.openPostcard({
      shotDataUrl: imgData,
      defaultQuote: meta.photoQuote,
      customSeal: { title: `${meta.crest}奇遇`, sub: `${meta.kidName} & ${meta.monName}` },
    });
    return true;
  }

  exitPairPhoto(silent = false) {
    if (!this.pairPhoto) return false;
    const prev = this.pairPhoto;
    this.pairPhoto = null;
    if (!silent && prev.prevPlayerPos) {
      this.setWalkPose(prev.prevPlayerPos.x, prev.prevPlayerPos.z, prev.prevPlayerYaw, -0.10);
    }
    this.onStateChange();
    return true;
  }

  // --- 隐藏彩蛋：「童年的某个暑假」昔日盛夏周五放学老泳池蓝廊全员集合毕业照 ---
  enterSummerEgg(autoSwitchTime = true) {
    if (!this.enabled) {
      this.showToast('✨ 请先在「更多」中开启「童年奇遇」开关哦～', 2800);
      return false;
    }
    if (!this.summerModalActive) {
      const wp = this.getWalkPosFn();
      this.summerPrevState = {
        eraOld: this.isOldEraFn(),
        weather: this.getWeatherFn(),
        simDay: this.getSimDayFn(),
        simMin: this.getSimMinFn(),
        walkOn: this.isWalkOnFn(),
        walkPos: { x: wp.x, z: wp.z },
        walkYaw: this.getWalkYawFn(),
      };
    }
    this.stopFollowing(true);
    this.exitPairPhoto(true);

    if (autoSwitchTime) {
      if (!this.isOldEraFn()) this.setEra(true);
      if (this.getWeatherFn() !== 'sunny') this.setWeather('sunny', true);
      // 周五 17:15（盛夏放学暖金阳光洒满老泳池蓝拱廊！）
      if (this.getSimDayFn() !== 5 || this.getSimMinFn() < 1020 || this.getSimMinFn() > 1170) {
        this.setSimDayMin(5, 1035);
      }
    }

    // 确保处于漫步态，主角安静立于老泳池蓝廊南端观赏位置（不挡全员合影中轴）
    if (!this.isWalkOnFn()) {
      this.setWalk(true, null, { pose: { x: -39.4, z: -14.2, yaw: Math.PI, pitch: -0.06 } });
    } else {
      this.setWalkPose(-39.4, -14.2, Math.PI, -0.06);
    }

    this.summerModalActive = true;
    this.summerViewMode = 'wide';
    // 全员 8 组全部记入已遇见图鉴
    DIGIMON_PAIRS.forEach((p) => this.seenPairs.add(p.id));
    this._saveSeen();
    this._syncScenePlacement();
    this.showToast('🌅 隐藏彩蛋「童年的某个暑假」：昔日盛夏周五放学，老泳池蓝廊全员集合啦！', 4400);
    this.onStateChange();
    return true;
  }

  setSummerViewMode(mode) {
    if (!this.summerModalActive) return false;
    this.summerViewMode = mode === 'close' ? 'close' : 'wide';
    this.onStateChange();
    return true;
  }

  captureSummerPostcard() {
    if (!this.summerModalActive) return false;
    const imgData = this.captureClean3dFrame();
    this.openPostcard({
      shotDataUrl: imgData,
      defaultQuote: SUMMER_EGG_QUOTE,
      customSeal: { title: '童年暑假', sub: '老泳池蓝廊全员毕业照' },
    });
    return true;
  }

  exitSummerEgg(restore = true) {
    if (!this.summerModalActive) return false;
    this.summerModalActive = false;
    const prev = this.summerPrevState;
    this.summerPrevState = null;

    if (restore && prev) {
      if (prev.eraOld !== this.isOldEraFn()) this.setEra(prev.eraOld);
      if (prev.weather !== this.getWeatherFn()) this.setWeather(prev.weather, true);
      this.setSimDayMin(prev.simDay, prev.simMin);
      if (prev.walkOn && this.isWalkOnFn()) {
        this.setWalkPose(prev.walkPos.x, prev.walkPos.z, prev.walkYaw, -0.12);
      }
    }
    this._syncScenePlacement();
    this.onStateChange();
    return true;
  }

  // 若正处于单组合影或全员暑假毕业照模式，返回覆盖漫步相机的机位
  getActiveCameraPose() {
    if (!this.enabled) return null;
    if (this.summerModalActive) {
      return this.summerViewMode === 'close' ? SUMMER_CAM_CLOSE : SUMMER_CAM_WIDE;
    }
    if (this.pairPhoto) {
      return { cam: this.pairPhoto.cam, tgt: this.pairPhoto.tgt };
    }
    return null;
  }

  // 逐帧更新（动画、短同行平滑跟随与避障、自动侦测隐藏彩蛋时空条件）
  update(dt, animSec) {
    if (!this.enabled) return;

    // 侦测是否自然切入了「昔日 + 盛夏 + 周五放学」彩蛋时空
    const condNow = this.isSummerEggConditionMet();
    if (!this.summerModalActive && condNow !== this.summerGatherActive) {
      this._syncScenePlacement();
      if (condNow && !this.summerAnnounced && this.isWalkOnFn()) {
        this.summerAnnounced = true;
        this.showToast('✨ 听说昔日盛夏的周五放学后，老泳池蓝色爬山虎长廊下有老朋友在集合…', 4600);
      }
      this.onStateChange();
    }

    // 1. 全员暑假彩蛋态动画
    if (this.summerGatherActive) {
      for (let i = 0; i < SUMMER_LINEUP.length; i++) {
        const b = this.pairPool.get(SUMMER_LINEUP[i].pairId);
        if (b && b.group.visible) {
          b.update(animSec + i * 0.45, 'photo');
        }
      }
      if (this.summerPikachu && this.summerPikachu.root.visible) {
        this.summerPikachu.update(animSec + 0.3);
      }
      return;
    }

    // 2. 校园随机偶遇与短同行平滑跟随更新
    if (this.following && this.isWalkOnFn()) {
      const f = this.following;
      const wp = this.getWalkPosFn();
      const wy = this.getWalkYawFn();
      const backX = -Math.sin(wy), backZ = -Math.cos(wy);
      const rightX = Math.cos(wy), rightZ = -Math.sin(wy);

      // 孩子目标点：主角后左 1.95m；数码宝贝目标点：主角后右 2.05m
      const tkx = wp.x + backX * 1.95 - rightX * 0.58;
      const tkz = wp.z + backZ * 1.95 - rightZ * 0.58;
      const tmx = wp.x + backX * 2.05 + rightX * 0.62;
      const tmz = wp.z + backZ * 2.05 + rightZ * 0.62;

      const stepFollower = (pos, curYaw, tx, tz, speed) => {
        const dx = tx - pos.x, dz = tz - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.38) {
          const step = Math.min(dist, speed * dt);
          const nx = pos.x + (dx / dist) * step;
          const nz = pos.z + (dz / dist) * step;
          if (!this.isBlockedFn(nx, nz, 0.32)) {
            pos.x = nx; pos.z = nz;
          } else if (!this.isBlockedFn(nx, pos.z, 0.32)) {
            pos.x = nx;
          } else if (!this.isBlockedFn(pos.x, nz, 0.32)) {
            pos.z = nz;
          }
          pos.y = this.groundYAtFn(pos.x, pos.z);
          const goalYaw = Math.atan2(dx, dz);
          const diff = Math.atan2(Math.sin(goalYaw - curYaw), Math.cos(goalYaw - curYaw));
          return { yaw: curYaw + diff * Math.min(1, dt * 7), moving: true };
        }
        // 停下后柔和转向主角
        const lx = wp.x - pos.x, lz = wp.z - pos.z;
        const goalYaw = Math.atan2(lx, lz);
        const diff = Math.atan2(Math.sin(goalYaw - curYaw), Math.cos(goalYaw - curYaw));
        return { yaw: curYaw + diff * Math.min(1, dt * 4), moving: false };
      };

      const rk = stepFollower(f.kidPos, f.kidYaw, tkx, tkz, 5.2);
      const rm = stepFollower(f.monPos, f.monYaw, tmx, tmz, 5.0);
      f.kidYaw = rk.yaw; f.kidMoving = rk.moving;
      f.monYaw = rm.yaw; f.monMoving = rm.moving;

      f.built.kid.root.position.copy(f.kidPos);
      f.built.kid.root.rotation.y = f.kidYaw;
      f.built.mon.root.position.copy(f.monPos);
      f.built.mon.root.rotation.y = f.monYaw;
    }

    for (let i = 0; i < this.activeEncounters.length; i++) {
      const enc = this.activeEncounters[i];
      if (!enc.built.group.visible) continue;
      let mode = 'idle';
      if (this.pairPhoto && this.pairPhoto.pairId === enc.pairId) mode = 'photo';
      else if (this.following && this.following.pairId === enc.pairId && this.following.kidMoving) mode = 'walk';
      enc.built.update(animSec + i * 0.7, mode);
    }
  }

  getSnapshot() {
    return {
      enabled: this.enabled,
      builtCount: this.pairPool.size,
      activeEncounters: this.activeEncounters.map((e) => ({
        pairId: e.pairId,
        kidName: e.meta.kidName,
        monName: e.meta.monName,
        crest: e.meta.crest,
        place: e.spot.place,
        x: Number(e.spot.x.toFixed(2)),
        z: Number(e.spot.z.toFixed(2)),
        line: e.meta.lines[e.lineIdx],
        photoQuote: e.meta.photoQuote,
      })),
      seenIds: [...this.seenPairs],
      seenCount: this.seenPairs.size,
      totalPairs: DIGIMON_PAIRS.length,
      following: this.following ? {
        pairId: this.following.pairId,
        kidName: this.following.enc.meta.kidName,
        monName: this.following.enc.meta.monName,
        kidPos: [Number(this.following.kidPos.x.toFixed(2)), Number(this.following.kidPos.z.toFixed(2))],
        monPos: [Number(this.following.monPos.x.toFixed(2)), Number(this.following.monPos.z.toFixed(2))],
      } : null,
      pairPhoto: this.pairPhoto ? {
        pairId: this.pairPhoto.pairId,
        kidName: this.pairPhoto.enc.meta.kidName,
        monName: this.pairPhoto.enc.meta.monName,
      } : null,
      summerGatherActive: this.summerGatherActive,
      summerModalActive: this.summerModalActive,
      summerViewMode: this.summerViewMode,
      summerQuote: SUMMER_EGG_QUOTE,
    };
  }
}
