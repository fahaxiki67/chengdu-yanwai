import * as THREE from 'three';
import { dressFacades } from './campus-light.js?v=95';

// 成都盐外 3D 校园 · 双年代 / 四季兼容型轻量化近景 LOD 引擎
// 0 新增纹理：全局共享单位立方体、圆柱和拱券截面 + 1 份不透明 PBR 材质 + 1 份玻璃反光材质
// 近景隐藏原 makeBlock 贴图盒体，完整保留 37 处活动窗、22 处微敞大门、241 处冬雪积雪、牌匾校训与 10 位向导 NPC

export const LOD_BUILDING_REGISTRY = [
  {
    id: 'yw_middle',
    url: '../assets/models/yw_middle.glb?v=83',
    era: 'both',
    x: -0.5, y: 0.55, z: 54.0,
    w: 26.4, d: 10.0, cxOff: 0, czOff: 0,
    heightBias: 7.5,
  },
  {
    id: 'yw_primary',
    url: '../assets/models/yw_primary.glb?v=83',
    era: 'both',
    x: -29.0, y: 0.55, z: 17.5,
    w: 26.0, d: 52.0, cxOff: -6.0, czOff: -4.0,
    heightBias: 6.0,
  },
  {
    id: 'yw_girls_dorm',
    url: '../assets/models/yw_girls_dorm.glb?v=83',
    era: 'both',
    x: 32.0, y: 0.55, z: 83.5,
    w: 24.0, d: 25.0, cxOff: 2.0, czOff: -8.0,
    heightBias: 8.0,
  },
  {
    id: 'yw_admin',
    url: '../assets/models/yw_admin.glb?v=83',
    era: 'both',
    x: 36.0, y: 0.55, z: 42.0,
    w: 22.8, d: 25.4, cxOff: 0, czOff: 0,
    heightBias: 6.0,
  },
  {
    id: 'yw_hall',
    url: '../assets/models/yw_hall.glb?v=83',
    era: 'both',
    x: 1.6, y: 0.55, z: 113.0,
    w: 16.5, d: 22.5, cxOff: 0, czOff: 0,
    heightBias: 6.0,
  },
  {
    id: 'yw_gate_old',
    url: '../assets/models/yw_gate_old.glb?v=83',
    era: 'old',
    x: 20.0, y: 0.55, z: 126.0,
    rotY: 0.22,
    w: 36.0, d: 10.5, cxOff: 0, czOff: 0,
    heightBias: 4.0,
  },
  {
    id: 'yw_gate_new',
    url: '../assets/models/yw_gate_new.glb?v=83',
    era: 'new',
    x: 20.0, y: 0.55, z: 126.0,
    rotY: 0.22,
    w: 30.0, d: 22.0, cxOff: 1.0, czOff: -4.5,
    heightBias: 5.0,
  },
  {
    id: 'yw_intl',
    url: '../assets/models/yw_intl.glb?v=83',
    era: 'both',
    x: 31.0, y: 0.55, z: 2.0,
    w: 15.0, d: 34.5, cxOff: 0, czOff: 0,
    heightBias: 5.5,
  },
  {
    id: 'yw_lab_big',
    url: '../assets/models/yw_lab_big.glb?v=83',
    era: 'both',
    x: -44.2, y: 0.55, z: 32.8,
    w: 14.4, d: 18.5, cxOff: 0, czOff: 0,
    heightBias: 6.0,
  },
  {
    id: 'yw_lab_small',
    url: '../assets/models/yw_lab_small.glb?v=83',
    era: 'both',
    x: -45.0, y: 0.55, z: 18.2,
    w: 9.8, d: 9.0, cxOff: 0.4, czOff: 0,
    heightBias: 4.5,
  },
  {
    id: 'yw_west_svc',
    url: '../assets/models/yw_west_svc.glb?v=83',
    era: 'both',
    x: -46.0, y: 0.55, z: -23.0,
    w: 11.0, d: 26.5, cxOff: 0, czOff: 0,
    heightBias: 3.0,
  },
  {
    id: 'yw_boys_dorm',
    url: '../assets/models/yw_boys_dorm.glb?v=83',
    era: 'both',
    x: -41.5, y: 0.55, z: -72.0,
    w: 22.0, d: 39.0, cxOff: 0, czOff: 0,
    heightBias: 8.5,
  },
  {
    id: 'yw_canteen',
    url: '../assets/models/yw_canteen.glb?v=83',
    era: 'both',
    x: -17.5, y: 0.55, z: -72.0,
    w: 16.5, d: 34.0, cxOff: 0.5, czOff: 0,
    heightBias: 5.0,
  },
  {
    id: 'yw_sunken_lib',
    url: '../assets/models/yw_sunken_lib.glb?v=83',
    era: 'new',
    x: -31.0, y: 0.55, z: -24.0,
    w: 19.0, d: 30.0, cxOff: 0.2, czOff: 0.4,
    heightBias: 4.5,
  },
  {
    id: 'yw_kinder_old',
    url: '../assets/models/yw_kinder_old.glb?v=83',
    era: 'old',
    x: 6.0, y: 0.55, z: -69.0,
    w: 23.0, d: 16.0, cxOff: 0, czOff: 1.0,
    heightBias: 4.5,
  },
  {
    id: 'yw_fuxiao_new',
    url: '../assets/models/yw_fuxiao_new.glb?v=83',
    era: 'new',
    x: 4.2, y: 0.55, z: -67.8,
    w: 30.0, d: 13.0, cxOff: 1.3, czOff: 0,
    heightBias: 6.0,
    subBoxes: [
      { cxOff: 1.3, czOff: 0.0, w: 30.2, d: 13.0 },
      { cxOff: -38.2, czOff: 25.4, w: 13.8, d: 7.4 },
    ],
  },
  {
    id: 'yw_corr_pool_old', url: '../assets/models/yw_corr_pool_old.glb?v=83',
    era: 'old', x: -31, y: 0.55, z: -24, heightBias: 2, nearM: 24, farM: 30,
    subBoxes: [
      { cxOff: -8.5, czOff: -3.95, w: 3.5, d: 39.5 },
      { cxOff: -0.175, czOff: 14.45, w: 13.15, d: 2.7 },
      { cxOff: -0.35, czOff: -22.55, w: 13.7, d: 4.5 },
    ],
  },
  {
    id: 'yw_corr_blue_new', url: '../assets/models/yw_corr_blue_new.glb?v=83',
    era: 'new', x: -23.8, y: 0.55, z: 13.8, heightBias: 2, nearM: 18, farM: 23,
    cxOff: 1, w: 2.4, d: 45.4,
  },
  {
    id: 'yw_corr_lab_bridge', url: '../assets/models/yw_corr_lab_bridge.glb?v=83',
    era: 'both', x: -36.2, y: 0.55, z: 32.8, heightBias: 2, nearM: 15, farM: 19,
    cxOff: -0.55, w: 6.3, d: 3.8,
  },
  {
    id: 'yw_corr_lab_tunnel', url: '../assets/models/yw_corr_lab_tunnel.glb?v=83',
    era: 'both', x: -41.2, y: 0.55, z: 24.4, heightBias: 2, nearM: 15, farM: 19,
    subBoxes: [
      { cxOff: -2.81, czOff: -1.3, w: 6.58, d: 1.24 },
      { cxOff: 0.94, czOff: -0.52, w: 3.12, d: 2.79 },
    ],
  },
  {
    id: 'yw_corr_girls_pond', url: '../assets/models/yw_corr_girls_pond.glb?v=83',
    era: 'both', x: 34.6, y: 0.55, z: 61.4, heightBias: 2, nearM: 19, farM: 24,
    cxOff: -2.7, czOff: 3.5, w: 9.2, d: 2.55,
  },
];

export function installBuildingLOD({
  campus,
  eraOld,
  eraNew,
  camera,
  unitBoxGeo,
  unitColumnGeo,
  isMobile = false,
  isOldEraFn = () => true,
  isGateArchFn = null,
  onRegisterMesh = null,
  onUnregisterMesh = null,
}) {
  const NEAR_DIST = isMobile ? 56 : 68;
  const FAR_DIST = isMobile ? 72 : 86;
  const MAX_ACTIVE = isMobile ? 2 : 3;
  const MAX_CACHED = isMobile ? 4 : 6;

  const rootBoth = new THREE.Group(); rootBoth.name = 'yanwaiLodBoth'; campus.add(rootBoth);
  const rootOld = new THREE.Group(); rootOld.name = 'yanwaiLodOld'; eraOld.add(rootOld);
  const rootNew = new THREE.Group(); rootNew.name = 'yanwaiLodNew'; eraNew.add(rootNew);
  const getEraRoot = (era, id = '', entry = null) => {
    if (entry?.parentGroup) return entry.parentGroup;
    if (id === 'yw_gate_old' || id === 'yw_gate_new') return rootBoth;
    return era === 'old' ? rootOld : (era === 'new' ? rootNew : rootBoth);
  };

  // 全局共享材质（0 新增纹理）
  const sharedOpaqueMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.02,
  });
  const sharedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.18,
    metalness: 0.22,
    emissive: new THREE.Color(0xffe0a3),
    emissiveIntensity: 0,
  });

  const windowHours = dressFacades(sharedOpaqueMat, sharedGlassMat);
  let gltfLoaderPromise = null;
  function getLoader() {
    if (!gltfLoaderPromise) {
      const loaderUrl = new URL('../lib/addons/loaders/GLTFLoader.js?v=83', import.meta.url).href;
      gltfLoaderPromise = import(loaderUrl).then((m) => new m.GLTFLoader());
    }
    return gltfLoaderPromise;
  }

  // 同名截面在各廊之间共享，仅持有这两种固定曲面。
  const profiles = new Map([['Round', unitColumnGeo]]);
  const entries = new Map();
  let useSeq = 0;
  let lastDusk = 0;
  let lastStudyGlow = 0;

  for (const cfg of LOD_BUILDING_REGISTRY) {
    entries.set(cfg.id, {
      id: cfg.id,
      cfg,
      lowProxies: [],
      nearExtras: [],
      parentGroup: null,
      clickMeta: null,
      group: null,
      meshes: [],
      loadPromise: null,
      retryAt: 0,
      lastUsed: 0,
      state: {
        id: cfg.id,
        era: cfg.era,
        mode: 'auto',
        near: false,
        status: 'idle',
        distance: Infinity,
      },
    });
  }

  function registerTarget(id, { lowProxies = [], nearExtras = [], clickMeta = null, parentGroup = null } = {}) {
    const entry = entries.get(id);
    if (!entry) return;
    entry.lowProxies = lowProxies.filter(Boolean);
    entry.nearExtras = nearExtras.filter(Boolean);
    entry.clickMeta = clickMeta;
    entry.parentGroup = parentGroup || null;
    if (entry.group && entry.parentGroup && entry.group.parent !== entry.parentGroup) {
      entry.parentGroup.add(entry.group);
    }
    for (const ex of entry.nearExtras) ex.visible = false;
  }

  function isEraVisible(era, id = '') {
    if (id === 'yw_gate_old') return isGateArchFn ? !isGateArchFn() : Boolean(isOldEraFn());
    if (id === 'yw_gate_new') return isGateArchFn ? Boolean(isGateArchFn()) : !Boolean(isOldEraFn());
    if (era === 'both') return true;
    const oldNow = Boolean(isOldEraFn());
    return era === 'old' ? oldNow : !oldNow;
  }

  const _camLocal = new THREE.Vector3();
  function calcDistance(entry) {
    campus.updateWorldMatrix(true, false);
    _camLocal.copy(camera.position);
    campus.worldToLocal(_camLocal);
    const c = entry.cfg;
    let dx = _camLocal.x - c.x;
    let dz = _camLocal.z - c.z;
    if (c.rotY) {
      const cos = Math.cos(-c.rotY);
      const sin = Math.sin(-c.rotY);
      const rx = dx * cos + dz * sin;
      const rz = -dx * sin + dz * cos;
      dx = rx;
      dz = rz;
    }
    const dy = _camLocal.y - c.y - (c.heightBias || 7);
    if (c.subBoxes && c.subBoxes.length) {
      let best = Infinity;
      for (const sb of c.subBoxes) {
        const ox = Math.max(0, Math.abs(dx - (sb.cxOff || 0)) - sb.w * 0.5);
        const oz = Math.max(0, Math.abs(dz - (sb.czOff || 0)) - sb.d * 0.5);
        const d = Math.hypot(ox, oz, dy);
        if (d < best) best = d;
      }
      return best;
    }
    const ox = Math.max(0, Math.abs(dx - (c.cxOff || 0)) - c.w * 0.5);
    const oz = Math.max(0, Math.abs(dz - (c.czOff || 0)) - c.d * 0.5);
    return Math.hypot(ox, oz, dy);
  }

  function setEntryVisible(entry, active) {
    if (!entry.group || entry.state.near === active) return;
    for (const lp of entry.lowProxies) lp.visible = !active;
    for (const ex of entry.nearExtras) ex.visible = active;
    entry.group.visible = active;
    entry.state.near = active;
    if (active) entry.lastUsed = ++useSeq;
  }

  function disposeEntryModel(entry) {
    if (!entry.group) return;
    setEntryVisible(entry, false);
    const parent = entry.group.parent || getEraRoot(entry.cfg.era, entry.id, entry);
    parent.remove(entry.group);
    for (const m of entry.meshes) {
      if (onUnregisterMesh) onUnregisterMesh(m);
      if (typeof m.dispose === 'function') m.dispose();
    }
    entry.group = null;
    entry.meshes = [];
    entry.loadPromise = null;
    entry.state.status = 'idle';
  }

  function pruneCacheIfNeeded() {
    const loaded = [...entries.values()].filter((e) => e.group !== null);
    if (loaded.length <= MAX_CACHED) return;
    const evictable = loaded.filter((e) => !e.state.near).sort((a, b) => a.lastUsed - b.lastUsed);
    let currentCount = loaded.length;
    while (currentCount > MAX_CACHED && evictable.length > 0) {
      disposeEntryModel(evictable.shift());
      currentCount--;
    }
  }

  function loadEntry(entry) {
    if (entry.loadPromise) return entry.loadPromise;
    entry.state.status = 'loading';
    entry.loadPromise = (async () => {
      try {
        const loader = await getLoader();
        const gltf = await loader.loadAsync(new URL(entry.cfg.url, import.meta.url).href);
        const parts = [];
        gltf.scene.traverse((obj) => {
          if (obj.isInstancedMesh && obj.instanceColor && obj.count > 0) parts.push(obj);
        });
        if (!parts.length) throw new Error('empty GLB instanced meshes');

        const opaqueParts = [];
        const glassParts = [];
        const shaped = [];
        for (const p of parts) {
          if (p.name === 'Glass') glassParts.push(p);
          else if (['Round', 'Rib', 'Arcade'].includes(p.name)) {
            if (!profiles.has(p.name)) profiles.set(p.name, p.geometry.clone());
            shaped.push(p);
          } else opaqueParts.push(p);
        }

        const origin = new THREE.Matrix4().makeTranslation(entry.cfg.x, entry.cfg.y, entry.cfg.z);
        if (entry.cfg.rotY) {
          origin.multiply(new THREE.Matrix4().makeRotationY(entry.cfg.rotY));
        }
        const tmpMat = new THREE.Matrix4();
        const tmpColor = new THREE.Color();
        const grp = new THREE.Group();
        grp.name = 'LOD_' + entry.id;
        grp.visible = false;
        const created = [];

        const buildMerged = (list, mat, castShadow, suffix, geometry = unitBoxGeo) => {
          const total = list.reduce((s, p) => s + p.count, 0);
          if (!total) return;
          const im = new THREE.InstancedMesh(geometry, mat, total);
          im.name = `LOD_${entry.id}_${suffix}`;
          im.castShadow = castShadow;
          im.receiveShadow = true;
          let dst = 0;
          for (const p of list) {
            for (let j = 0; j < p.count; j++) {
              p.getMatrixAt(j, tmpMat);
              p.getColorAt(j, tmpColor);
              im.setMatrixAt(dst, tmpMat.premultiply(origin));
              im.setColorAt(dst++, tmpColor);
            }
          }
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.computeBoundingSphere();
          if (entry.clickMeta && onRegisterMesh) onRegisterMesh(im, entry.clickMeta);
          grp.add(im);
          created.push(im);
        };

        buildMerged(opaqueParts, sharedOpaqueMat, !isMobile, 'opaque');
        for (const p of shaped) buildMerged([p], sharedOpaqueMat, !isMobile, p.name, profiles.get(p.name));
        buildMerged(glassParts, sharedGlassMat, false, 'glass');

        for (const p of parts) {
          p.geometry?.dispose?.();
          p.material?.dispose?.();
          p.dispose?.();
        }

        getEraRoot(entry.cfg.era, entry.id, entry).add(grp);
        entry.group = grp;
        entry.meshes = created;
        entry.lastUsed = ++useSeq;
        entry.state.status = 'ready';
        pruneCacheIfNeeded();
      } catch (err) {
        entry.state.status = 'fallback';
        entry.retryAt = performance.now() + 30000;
        console.warn(`建筑 ${entry.id} 近景保留原模型`, err);
      } finally {
        entry.loadPromise = null;
      }
    })();
    return entry.loadPromise;
  }

  function syncEraVisibility() {
    for (const entry of entries.values()) {
      if (!isEraVisible(entry.cfg.era, entry.id)) {
        entry.state.distance = Infinity;
        if (entry.group) {
          setEntryVisible(entry, false);
        } else {
          for (const lp of entry.lowProxies) lp.visible = true;
          for (const ex of entry.nearExtras) ex.visible = false;
        }
      }
    }
  }

  function update(dusk = 0, studyGlow = 0) {
    lastDusk = Number.isFinite(dusk) ? dusk : 0;
    lastStudyGlow = Number.isFinite(studyGlow) ? studyGlow : 0;
    windowHours.set(1 - lastDusk, lastStudyGlow, lastDusk);
    const now = performance.now();
    const candidates = [];

    for (const entry of entries.values()) {
      if (!isEraVisible(entry.cfg.era, entry.id)) {
        entry.state.distance = Infinity;
        if (entry.group) setEntryVisible(entry, false);
        continue;
      }
      const dist = calcDistance(entry);
      entry.state.distance = dist;
      const nearLimit = entry.cfg.nearM ?? NEAR_DIST;
      const farLimit = entry.cfg.farM ?? FAR_DIST;
      const threshold = entry.state.near ? farLimit : nearLimit;
      const forceNear = entry.state.mode === 'force_near';
      const eligible = entry.state.mode !== 'original' && (forceNear || dist < threshold);
      if (eligible) candidates.push(entry);
    }

    candidates.sort((a, b) => a.state.distance - b.state.distance);
    // 重叠处最多取一座近廊。主楼有优先保留位，远处小廊不挤掉贴身主楼。
    const isCorridor = (e) => e.id.startsWith('yw_corr_');
    const selected = candidates.filter((e) => !isCorridor(e)).slice(0, MAX_ACTIVE);
    const corridor = candidates.find(isCorridor);
    if (corridor && (selected.length < MAX_ACTIVE || corridor.state.distance < 9 ||
        corridor.state.distance < selected[MAX_ACTIVE - 1].state.distance)) {
      if (selected.length === MAX_ACTIVE) selected.pop();
      selected.push(corridor);
    }
    const activeSet = new Set(selected.map((e) => e.id));

    for (const entry of entries.values()) {
      const wantActive = activeSet.has(entry.id);
      if (wantActive && !entry.group && entry.state.status !== 'loading' && now >= entry.retryAt) {
        loadEntry(entry);
      }
      if (entry.group) {
        setEntryVisible(entry, wantActive);
      }
    }
    return selected;
  }

  async function prepareForCapture(dusk = 0, studyGlow = 0, { timeoutMs = 2500 } = {}) {
    syncEraVisibility();
    const selected = update(dusk, studyGlow) || [];
    const pending = selected
      .map((e) => e.loadPromise)
      .filter(Boolean);
    let timedOut = false;
    if (pending.length) {
      const timer = new Promise((resolve) => setTimeout(() => { timedOut = true; resolve(); }, timeoutMs));
      await Promise.race([Promise.allSettled(pending), timer]);
    }
    syncEraVisibility();
    update(dusk, studyGlow);
    return {
      timedOut,
      activeIds: selected.filter((e) => e.state.near).map((e) => e.id),
      selectedIds: selected.map((e) => e.id),
    };
  }

  function setMode(mode, id = null) {
    if (id) {
      const e = entries.get(id);
      if (e) e.state.mode = mode;
    } else {
      for (const e of entries.values()) e.state.mode = mode;
    }
    update(lastDusk < 0 ? 0 : lastDusk, lastStudyGlow < 0 ? 0 : lastStudyGlow);
  }

  function getStats() {
    const list = [...entries.values()].map((e) => ({
      id: e.id,
      era: e.cfg.era,
      status: e.state.status,
      near: e.state.near,
      mode: e.state.mode,
      proxyVisible: e.lowProxies.every(p => p.visible),
      parts: e.meshes.map(m => m.name.slice(e.id.length + 5)),
      distance: Number.isFinite(e.state.distance) ? Number(e.state.distance.toFixed(1)) : null,
    }));
    return {
      nearM: NEAR_DIST,
      farM: FAR_DIST,
      maxActive: MAX_ACTIVE,
      activeIds: list.filter((x) => x.near).map((x) => x.id),
      loadedIds: list.filter((x) => x.status === 'ready').map((x) => x.id),
      buildings: list,
    };
  }

  function getProtectedNodes() {
    const out = [];
    for (const e of entries.values()) {
      for (const lp of e.lowProxies) if (lp) out.push(lp);
      for (const ex of e.nearExtras) if (ex) out.push(ex);
      if (e.group) out.push(e.group);
    }
    return out;
  }

  return {
    registerTarget,
    update,
    syncEraVisibility,
    prepareForCapture,
    setMode,
    getStats,
    getProtectedNodes,
  };
}
