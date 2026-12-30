// 成都盐外 · 时光影集 v58 美乐幼儿园后院「童年想象 · 班级小菜园」（我们班那一盆）
// 仅在昔日盐外（eraOld）呈现，切回今日盐外附小 100% 隐藏零残留；严格 0 新增 WebGL 纹理、不拆既有游乐设施不堵通道。
import * as T from 'three';

export const KINDER_GARDEN_STORAGE_KEY = 'yanwai_kinder_garden_v1';

// 选址在原美乐幼儿园后院中北留白软胶空地（x ∈ [2.65, 5.05], z ∈ [-85.5, -81.1]）
// 严格避让西侧滑滑梯(x≤1.6)、东侧迷你小操场(x≥5.7)、南侧跷跷板(z=-77.6)与北侧长凳(z=-87.8)
export const KINDER_GARDEN_ANCHOR = {
  centerX: 3.85,
  centerZ: -83.3,
  standX: 3.85,
  standZ: -79.8,
  standYaw: Math.PI, // 面向北侧小菜园
  interactRadius: 5.8,
  collider: [2.55, 5.15, -85.75, -80.85, 'old'],
};

export const GARDEN_CROPS = [
  { id: 'bokchoy',   name: '小青菜', icon: '🥬', leafCol: 0x4EA852, accentCol: 0xA8E070, note: '老师说浇水晒太阳，下周就能长出嫩嫩绿叶！' },
  { id: 'tomato',    name: '小番茄', icon: '🍅', leafCol: 0x3D8C40, accentCol: 0xE5483B, note: '挂着圆滚滚小红果，课间总忍不住凑近数几颗。' },
  { id: 'sunflower', name: '向日葵', icon: '🌻', leafCol: 0x4B9444, accentCol: 0xF5C232, note: '歪着脑袋跟着太阳转，比小朋友的个头还想往上窜。' },
  { id: 'scallion',  name: '小葱蒜苗', icon: '🌿', leafCol: 0x54B45A, accentCol: 0x8CE274, note: '一茬一茬冒得最快，全班轮流拿着小水壶来看它。' },
  { id: 'strawberry', name: '小草莓', icon: '🍓', leafCol: 0x3E8A48, accentCol: 0xE84E5C, note: '白花谢了悄悄结出红点点，谁都不舍得先摘。' },
  { id: 'carrot',    name: '胡萝卜', icon: '🥕', leafCol: 0x4A9C48, accentCol: 0xEB7A34, note: '泥土顶上露出一小截橘红脑袋，像藏着的小秘密。' },
];

const CROP_MAP = new Map(GARDEN_CROPS.map((c) => [c.id, c]));

const STAGE_NAMES = ['刚松好土', '冒出小嫩芽', '抽出绿叶啦', '开花结果啦'];

function mkMat(hex, roughness = 0.78) {
  return new T.MeshStandardMaterial({ color: hex, roughness, metalness: 0.02 });
}

export class YanwaiKinderGarden {
  constructor(ctx) {
    // ctx: { eraOld, addSnowBox, isOldEra, isMuted, onStateChange, onToast }
    this.eraOld = ctx.eraOld;
    this.addSnowBox = ctx.addSnowBox || null;
    this.isOldEraFn = ctx.isOldEra || (() => true);
    this.isMuted = ctx.isMuted || (() => false);
    this.onStateChange = ctx.onStateChange || (() => {});
    this.onToast = ctx.onToast || (() => {});

    this.state = this._loadState();
    this.audioCtx = null;
    this.group = new T.Group();
    this.group.name = 'kinder_class_garden';
    this.group.position.set(KINDER_GARDEN_ANCHOR.centerX, 0.63, KINDER_GARDEN_ANCHOR.centerZ);

    this.potPlantGroups = [];
    this.waterDrops = [];
    this.waterBurst = null;
    this.waterCan = null;
    this.waterCanAnim = 0;
    this.snowGroup = new T.Group();
    this.snowGroup.visible = false;
    this.group.add(this.snowGroup);

    this._buildScene();
    this._rebuildAllPlants();
    if (this.eraOld) this.eraOld.add(this.group);
  }

  _defaultState() {
    return {
      className: '大一班',
      pots: [
        { crop: 'sunflower', stage: 2, waterCount: 2, isOurs: true },
        { crop: 'tomato',    stage: 3, waterCount: 3, isOurs: false },
        { crop: 'bokchoy',   stage: 2, waterCount: 2, isOurs: false },
        { crop: 'strawberry', stage: 3, waterCount: 3, isOurs: false },
        { crop: 'scallion',  stage: 2, waterCount: 1, isOurs: false },
        { crop: 'carrot',    stage: 1, waterCount: 1, isOurs: false },
      ],
      totalWaters: 0,
    };
  }

  _loadState() {
    const def = this._defaultState();
    try {
      const raw = localStorage.getItem(KINDER_GARDEN_STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object' || !Array.isArray(p.pots) || p.pots.length !== 6) return def;
      const pots = p.pots.map((item, idx) => ({
        crop: CROP_MAP.has(item?.crop) ? item.crop : def.pots[idx].crop,
        stage: Math.max(0, Math.min(3, Math.floor(Number(item?.stage ?? def.pots[idx].stage)))),
        waterCount: Math.max(0, Math.floor(Number(item?.waterCount || 0))),
        isOurs: idx === 0,
      }));
      const cleanName = String(p.className || '大一班').trim().slice(0, 10) || '大一班';
      return {
        className: cleanName,
        pots,
        totalWaters: Math.max(0, Math.floor(Number(p.totalWaters || 0))),
      };
    } catch (_) {
      return def;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(KINDER_GARDEN_STORAGE_KEY, JSON.stringify(this.state));
    } catch (_) {}
  }

  _playWaterSound() {
    if (this.isMuted()) return;
    try {
      if (!this.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      const ctx = this.audioCtx;
      [620, 780, 960].forEach((f, idx) => {
        const t0 = ctx.currentTime + idx * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 1.18, t0 + 0.09);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.055, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0003, t0 + 0.13);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.15);
        osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      });
    } catch (_) {}
  }

  _buildScene() {
    const woodMat = mkMat(0xB8824E, 0.80);
    const woodDarkMat = mkMat(0x8A5D36, 0.84);
    const soilMat = mkMat(0x5E402B, 0.94);
    const stoneMat = mkMat(0xD8CFC0, 0.85);
    const flagRedMat = mkMat(0xD9584A, 0.62);
    const whiteWoodMat = mkMat(0xF6EFE2, 0.72);
    const canMat = mkMat(0x4FA3C4, 0.46);
    const brassMat = mkMat(0xE8B948, 0.42);

    const addBox = (parent, x, y, z, w, h, d, mat, rx = 0, ry = 0, rz = 0) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (ry) m.rotation.y = ry;
      if (rz) m.rotation.z = rz;
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // 底部防滑鹅卵石碎石小园边垫（2.4m × 4.6m，微抬 0.04m 贴合软胶地）
    addBox(this.group, 0, 0.02, 0, 2.46, 0.04, 4.66, stoneMat);

    // 2 列 × 3 行共 6 盆木框小菜盆（前排左盆为「我们班那一盆」，插着醒目小木标牌！）
    const xs = [-0.58, 0.58];
    const zs = [1.45, 0.0, -1.45];
    let idx = 0;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const px = xs[c];
        const pz = zs[r];
        const potG = new T.Group();
        potG.position.set(px, 0.04, pz);

        // 原木花箱四边围板 + 四角立桩 + 肥沃园土
        addBox(potG, 0, 0.16, 0, 0.94, 0.28, 1.12, soilMat);
        addBox(potG, 0, 0.18, 0.58, 1.04, 0.36, 0.08, woodMat);
        addBox(potG, 0, 0.18, -0.58, 1.04, 0.36, 0.08, woodMat);
        addBox(potG, -0.50, 0.18, 0, 0.08, 0.36, 1.12, woodMat);
        addBox(potG, 0.50, 0.18, 0, 0.08, 0.36, 1.12, woodMat);
        for (const [cx, cz] of [[-0.50, -0.58], [0.50, -0.58], [-0.50, 0.58], [0.50, 0.58]]) {
          addBox(potG, cx, 0.21, cz, 0.11, 0.42, 0.11, woodDarkMat);
        }

        // 冬雪自动覆雪（独立 snowGroup 联控，绝不污染全校核心 241 snowMeshes 回归基线）
        const sMesh = new T.Mesh(new T.BoxGeometry(0.96, 0.06, 1.14), mkMat(0xF2F6FA, 0.85));
        sMesh.position.set(px, 0.37, pz);
        this.snowGroup.add(sMesh);

        // 第一盆（「我们班那一盆」）专属暖红屋顶小木牌，一眼识别
        if (idx === 0) {
          addBox(potG, -0.34, 0.46, 0.46, 0.05, 0.42, 0.05, woodDarkMat);
          addBox(potG, -0.34, 0.65, 0.46, 0.36, 0.22, 0.04, whiteWoodMat, 0, 0.18, 0);
          addBox(potG, -0.34, 0.77, 0.46, 0.40, 0.05, 0.08, flagRedMat, 0, 0.18, 0);
        } else {
          // 其余班级小菜盆插迷你白木签
          addBox(potG, 0.32, 0.40, 0.42, 0.035, 0.24, 0.035, woodDarkMat);
          addBox(potG, 0.32, 0.51, 0.42, 0.20, 0.12, 0.03, whiteWoodMat, 0, -0.15, 0);
        }

        const plantHolder = new T.Group();
        plantHolder.position.set(0, 0.30, 0);
        potG.add(plantHolder);
        this.potPlantGroups.push(plantHolder);

        this.group.add(potG);
        idx++;
      }
    }

    // 南沿迷你木门牌架（不挡视野、无新增纹理）
    addBox(this.group, -1.06, 0.45, 2.15, 0.08, 0.90, 0.08, woodDarkMat);
    addBox(this.group, 1.06, 0.45, 2.15, 0.08, 0.90, 0.08, woodDarkMat);
    addBox(this.group, 0, 0.84, 2.15, 2.24, 0.08, 0.08, woodMat);
    addBox(this.group, 0, 0.66, 2.15, 0.96, 0.26, 0.05, whiteWoodMat);
    addBox(this.group, 0, 0.80, 2.15, 1.04, 0.06, 0.10, flagRedMat);

    // 放在南角上的蓝色童年小铁皮洒水壶（浇水时轻微倾倒抖动！）
    const canG = new T.Group();
    canG.position.set(0.98, 0.04, 1.98);
    canG.rotation.y = -0.55;
    const canBody = new T.Mesh(new T.CylinderGeometry(0.11, 0.13, 0.24, 12), canMat);
    canBody.position.y = 0.12;
    canG.add(canBody);
    const spout = new T.Mesh(new T.CylinderGeometry(0.018, 0.030, 0.24, 8), canMat);
    spout.position.set(0.14, 0.16, 0);
    spout.rotation.z = -0.95;
    canG.add(spout);
    const rose = new T.Mesh(new T.CylinderGeometry(0.042, 0.022, 0.045, 10), brassMat);
    rose.position.set(0.24, 0.23, 0);
    rose.rotation.z = -0.95;
    canG.add(rose);
    const handle = new T.Mesh(new T.TorusGeometry(0.095, 0.014, 6, 14, Math.PI * 1.15), canMat);
    handle.position.set(-0.11, 0.14, 0);
    handle.rotation.z = Math.PI * 0.45;
    canG.add(handle);
    this.group.add(canG);
    this.waterCan = canG;

    // 浇水时的轻量水珠粒子池（8 颗低面数小水滴，0 新增纹理）
    const dropMat = new T.MeshBasicMaterial({ color: 0x7ED6F4, transparent: true, opacity: 0.86 });
    const dropGeo = new T.SphereGeometry(0.028, 6, 5);
    this.waterBurst = new T.Group();
    this.waterBurst.visible = false;
    this.group.add(this.waterBurst);
    for (let i = 0; i < 10; i++) {
      const d = new T.Mesh(dropGeo, dropMat);
      this.waterBurst.add(d);
      this.waterDrops.push({ mesh: d, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  _clearGroup(g) {
    while (g.children.length) {
      const ch = g.children[0];
      g.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
    }
  }

  _buildPlantMesh(holder, cropId, stage) {
    this._clearGroup(holder);
    const crop = CROP_MAP.get(cropId) || GARDEN_CROPS[0];
    if (stage <= 0) {
      // 刚松好的小土垄
      const moundMat = mkMat(0x6D4A30, 0.94);
      for (const [mx, mz] of [[-0.20, -0.22], [0.18, 0.16], [-0.14, 0.24], [0.22, -0.18]]) {
        const m = new T.Mesh(new T.SphereGeometry(0.11, 8, 6).scale(1.1, 0.45, 1.1), moundMat);
        m.position.set(mx, 0.02, mz);
        holder.add(m);
      }
      return;
    }

    const leafMat = mkMat(crop.leafCol, 0.72);
    const stemMat = mkMat(0x4D8B3A, 0.78);
    const accentMat = mkMat(crop.accentCol, 0.52);
    const darkCenterMat = mkMat(0x4B2F18, 0.85);
    const spots = [[-0.20, -0.26], [0.18, -0.22], [-0.18, 0.20], [0.20, 0.22]];

    spots.forEach(([sx, sz], i) => {
      const scale = stage === 1 ? 0.52 : (stage === 2 ? 0.84 : 1.06);
      const h = (cropId === 'sunflower' ? 0.52 : (cropId === 'scallion' ? 0.34 : 0.26)) * scale;

      // 嫩茎
      const stem = new T.Mesh(new T.CylinderGeometry(0.016 * scale, 0.022 * scale, h, 6), stemMat);
      stem.position.set(sx, h * 0.5, sz);
      holder.add(stem);

      // 叶片簇（随阶段变繁茂）
      const leafCnt = stage === 1 ? 2 : (stage === 2 ? 4 : 5);
      for (let k = 0; k < leafCnt; k++) {
        const ang = (k / leafCnt) * Math.PI * 2 + i * 0.7;
        const leaf = new T.Mesh(new T.SphereGeometry(0.075 * scale, 7, 5).scale(1.35, 0.36, 0.75), leafMat);
        leaf.position.set(
          sx + Math.cos(ang) * 0.065 * scale,
          h * (0.42 + (k % 2) * 0.26),
          sz + Math.sin(ang) * 0.065 * scale
        );
        leaf.rotation.y = -ang;
        leaf.rotation.z = 0.28;
        holder.add(leaf);
      }

      // 第 3 阶（开花结果）：按植物特征长出花盘/红番茄/草莓/胡萝卜顶
      if (stage >= 3) {
        if (cropId === 'sunflower') {
          const head = new T.Mesh(new T.CylinderGeometry(0.115, 0.115, 0.032, 12), accentMat);
          head.position.set(sx, h + 0.04, sz);
          head.rotation.x = Math.PI * 0.36;
          head.rotation.z = (i % 2 ? 0.25 : -0.25);
          holder.add(head);
          const center = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.038, 10), darkCenterMat);
          center.position.copy(head.position);
          center.rotation.copy(head.rotation);
          holder.add(center);
        } else if (cropId === 'tomato' || cropId === 'strawberry') {
          for (let f = 0; f < 2; f++) {
            const ang = f * 2.6 + i;
            const fruit = new T.Mesh(new T.SphereGeometry(0.042, 8, 6), accentMat);
            fruit.position.set(sx + Math.cos(ang) * 0.068, h * 0.65 + f * 0.04, sz + Math.sin(ang) * 0.068);
            holder.add(fruit);
          }
        } else if (cropId === 'carrot') {
          const top = new T.Mesh(new T.ConeGeometry(0.045, 0.09, 8), accentMat);
          top.position.set(sx, 0.035, sz);
          top.rotation.x = Math.PI;
          holder.add(top);
        } else {
          // 青菜/葱蒜：饱满嫩心
          const heart = new T.Mesh(new T.SphereGeometry(0.068, 8, 6).scale(1, 0.85, 1), accentMat);
          heart.position.set(sx, h * 0.82, sz);
          holder.add(heart);
        }
      }
    });
  }

  _rebuildAllPlants() {
    this.state.pots.forEach((pot, idx) => {
      if (this.potPlantGroups[idx]) {
        this._buildPlantMesh(this.potPlantGroups[idx], pot.crop, pot.stage);
      }
    });
  }

  _triggerWaterBurst(potIdx) {
    const potHolder = this.potPlantGroups[potIdx];
    if (!potHolder || !this.waterBurst) return;
    const basePos = potHolder.parent.position;
    this.waterBurst.visible = true;
    this.waterCanAnim = 0.85;
    this.waterDrops.forEach((d, i) => {
      const ang = (i / this.waterDrops.length) * Math.PI * 2;
      d.mesh.position.set(basePos.x + Math.cos(ang) * 0.14, basePos.y + 0.72, basePos.z + Math.sin(ang) * 0.14);
      d.vx = Math.cos(ang) * (0.28 + (i % 3) * 0.12);
      d.vy = -0.75 - (i % 2) * 0.25;
      d.vz = Math.sin(ang) * (0.28 + (i % 3) * 0.12);
      d.life = 0.62;
    });
  }

  waterPot(potIdx = 0) {
    if (!this.isOldEraFn()) return { ok: false, reason: 'not_old_era' };
    const pot = this.state.pots[potIdx];
    if (!pot) return { ok: false, reason: 'invalid_pot' };
    const prevStage = pot.stage;
    pot.waterCount += 1;
    if (pot.stage < 3) pot.stage += 1;
    this.state.totalWaters += 1;
    this._saveState();
    this._buildPlantMesh(this.potPlantGroups[potIdx], pot.crop, pot.stage);
    this._triggerWaterBurst(potIdx);
    this._playWaterSound();

    const crop = CROP_MAP.get(pot.crop) || GARDEN_CROPS[0];
    const label = potIdx === 0 ? `「${this.state.className}那一盆」` : `第 ${potIdx + 1} 盆`;
    const msg = prevStage < 3
      ? `💧 给${label}浇了水！${crop.icon} ${crop.name}现在「${STAGE_NAMES[pot.stage]}」`
      : `💧 ${label}的${crop.icon} ${crop.name}已经水灵灵地「${STAGE_NAMES[3]}」！`;
    this.onToast(msg, 3200);
    this.onStateChange();
    return { ok: true, potIdx, stage: pot.stage, stageName: STAGE_NAMES[pot.stage], totalWaters: this.state.totalWaters };
  }

  setPotCrop(potIdx, cropId) {
    const pot = this.state.pots[potIdx];
    if (!pot || !CROP_MAP.has(cropId)) return false;
    pot.crop = cropId;
    pot.stage = 1; // 换种新苗从冒出小嫩芽开始，直观可见！
    this._saveState();
    this._buildPlantMesh(this.potPlantGroups[potIdx], pot.crop, pot.stage);
    this.onStateChange();
    return true;
  }

  setClassName(name) {
    const clean = String(name || '').trim().slice(0, 10) || '大一班';
    this.state.className = clean;
    this._saveState();
    this.onStateChange();
    return clean;
  }

  setSnowVisible(on) {
    if (this.snowGroup) this.snowGroup.visible = Boolean(on);
  }

  getNearbyContext(walkPos, isOldEra) {
    if (!isOldEra) return { nearGarden: false, dist: 999 };
    const dist = Math.hypot(walkPos.x - KINDER_GARDEN_ANCHOR.centerX, walkPos.z - KINDER_GARDEN_ANCHOR.centerZ);
    return {
      nearGarden: dist <= KINDER_GARDEN_ANCHOR.interactRadius,
      dist: Number(dist.toFixed(2)),
    };
  }

  getSnapshot() {
    return {
      visible: Boolean(this.isOldEraFn() && this.group.visible),
      className: this.state.className,
      totalWaters: this.state.totalWaters,
      pots: this.state.pots.map((p, idx) => ({
        idx,
        crop: p.crop,
        cropName: (CROP_MAP.get(p.crop) || GARDEN_CROPS[0]).name,
        icon: (CROP_MAP.get(p.crop) || GARDEN_CROPS[0]).icon,
        stage: p.stage,
        stageName: STAGE_NAMES[p.stage],
        waterCount: p.waterCount,
        isOurs: idx === 0,
      })),
    };
  }

  update(dt, animSec) {
    if (!this.isOldEraFn()) return;
    // 微风轻摆植物
    for (let i = 0; i < this.potPlantGroups.length; i++) {
      this.potPlantGroups[i].rotation.z = Math.sin(animSec * 1.9 + i * 1.1) * 0.032;
    }
    // 洒水壶倾倒小动画
    if (this.waterCan && this.waterCanAnim > 0) {
      this.waterCanAnim = Math.max(0, this.waterCanAnim - dt);
      const p = Math.sin((this.waterCanAnim / 0.85) * Math.PI);
      this.waterCan.position.y = 0.04 + p * 0.14;
      this.waterCan.rotation.z = -p * 0.36;
    } else if (this.waterCan) {
      this.waterCan.position.y = 0.04;
      this.waterCan.rotation.z = 0;
    }
    // 洒水水珠下落
    if (this.waterBurst && this.waterBurst.visible) {
      let alive = 0;
      for (let i = 0; i < this.waterDrops.length; i++) {
        const d = this.waterDrops[i];
        if (d.life <= 0) continue;
        d.life -= dt;
        d.vy -= 2.4 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.visible = d.life > 0 && d.mesh.position.y > 0.28;
        if (d.mesh.visible) alive++;
      }
      if (alive === 0) this.waterBurst.visible = false;
    }
  }
}
