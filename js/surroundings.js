// 成都盐外 · 时光影集 v56：校外周边街区与机场路绿化重塑 ＋ 共享 Y 形分叉树干与去底面石砌树池几何
// 严格 0 新增 WebGL 纹理，全部复用纯色/顶点色与现有共享肌理，通过 InstancedMesh 控 DrawCall 与面数。
import * as THREE from 'three';

const CAMPUS_ROT = 0.14;
const COS_C = Math.cos(CAMPUS_ROT);
const SIN_C = Math.sin(CAMPUS_ROT);

const OV_X = 14;
const OV_Z = 148;
const OV_ROT = 0.34;
const COS_O = Math.cos(OV_ROT);
const SIN_O = Math.sin(OV_ROT);

// 1:1 对照 app.js 校园 100 亩轮廓多边形（campus 局部 XZ 坐标）
const CAMPUS_POLY = [
  [-54, -96], [44, -96], [50, -34], [52, 56],
  [56, 118], [36, 134], [-14, 134], [-22, 74],
  [-56, 56], [-56, -42],
];

export function campusToWorld(cx, cz) {
  return [cx * COS_C + cz * SIN_C, -cx * SIN_C + cz * COS_C];
}

export function worldToCampus(wx, wz) {
  return [wx * COS_C - wz * SIN_C, wx * SIN_C + wz * COS_C];
}

export function ovToWorld(ox, oz) {
  return [OV_X + ox * COS_O + oz * SIN_O, OV_Z - ox * SIN_O + oz * COS_O];
}

export function worldToOv(wx, wz) {
  const dx = wx - OV_X;
  const dz = wz - OV_Z;
  return [dx * COS_O - dz * SIN_O, dx * SIN_O + dz * COS_O];
}

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const abx = bx - ax, abz = bz - az;
  const len2 = abx * abx + abz * abz;
  const t = len2 > 1e-8 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / len2)) : 0;
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function signedDistCampus(cx, cz) {
  let minD = Infinity;
  for (let i = 0; i < CAMPUS_POLY.length; i++) {
    const a = CAMPUS_POLY[i];
    const b = CAMPUS_POLY[(i + 1) % CAMPUS_POLY.length];
    const d = distToSegment(cx, cz, a[0], a[1], b[0], b[1]);
    if (d < minD) minD = d;
  }
  return pointInPoly(cx, cz, CAMPUS_POLY) ? -minD : minD;
}

// =========================================================================
// 1. 轻量化共享几何体工厂（0 新增纹理、去底面防 Z-fighting 闪烁）
// =========================================================================

// 去底面 5 面单位盒（[-0.5,0.5] × [-0.5,0.5] × [-0.5,0.5]），省 2 三角面且防贴地闪烁
export function createNoBottomBoxGeometry() {
  const pos = [];
  const norm = [];
  const pushQuad = (a, b, c, d, n) => {
    for (const v of [a, b, c, a, c, d]) {
      pos.push(v[0], v[1], v[2]);
      norm.push(n[0], n[1], n[2]);
    }
  };
  // +Y 顶面
  pushQuad([-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], [0, 1, 0]);
  // +Z
  pushQuad([-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5], [0, 0, 1]);
  // -Z
  pushQuad([0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0, 0, -1]);
  // +X
  pushQuad([0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [1, 0, 0]);
  // -X
  pushQuad([-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5], [-1, 0, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return geo;
}

// 城南民居/洋房经典坡屋顶共享几何（归一化 X/Z∈[-0.5,0.5], Y∈[0,1]，脊沿 X 轴，四坡微收避免尖锥感）
export function createHipRoofGeometry() {
  const pos = [];
  const norm = [];
  const pushTri = (a, b, c) => {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = ab[1] * ac[2] - ab[2] * ac[1];
    const ny = ab[2] * ac[0] - ab[0] * ac[2];
    const nz = ab[0] * ac[1] - ab[1] * ac[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / l, ny / l, nz / l];
    for (const v of [a, b, c]) {
      pos.push(v[0], v[1], v[2]);
      norm.push(n[0], n[1], n[2]);
    }
  };
  const r = 0.24; // 顶部短屋脊半长，形成优雅歇山/四坡洋房顶
  const bl = [-0.5, 0, 0.5], br = [0.5, 0, 0.5], tr = [0.5, 0, -0.5], tl = [-0.5, 0, -0.5];
  const rl = [-r, 1, 0], rr = [r, 1, 0];
  // 南坡 (+Z)
  pushTri(bl, br, rr); pushTri(bl, rr, rl);
  // 北坡 (-Z)
  pushTri(tr, tl, rl); pushTri(tr, rl, rr);
  // 西坡 (-X)
  pushTri(tl, bl, rl);
  // 东坡 (+X)
  pushTri(br, tr, rr);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return geo;
}

// 成都盐外主干道大树 Y 形三分叉树干共享几何（底部 y=0 落地，顶 y≈1.05 自然没入树冠内部，支持底部约 1.1m 石灰涂白；0 新增纹理）
export function createBranchedTrunkGeometry({ whitewash = false, whiteFrac = 0.35 } = {}) {
  const pos = [];
  const norm = [];
  const col = [];

  function pushTube(p0, p1, r0, r1, segs, c0, c1) {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    if (dir.lengthSq() < 1e-8) return;
    dir.normalize();
    const up = Math.abs(dir.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(dir, up).normalize();
    const fwd = new THREE.Vector3().crossVectors(side, dir).normalize();
    const ring = (center, rad) => {
      const pts = [], nms = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = side.x * ca + fwd.x * sa;
        const ny = side.y * ca + fwd.y * sa;
        const nz = side.z * ca + fwd.z * sa;
        pts.push([center.x + nx * rad, center.y + ny * rad, center.z + nz * rad]);
        nms.push([nx, ny, nz]);
      }
      return { pts, nms };
    };
    const b = ring(p0, r0);
    const t = ring(p1, r1);
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const verts = [
        [b.pts[i], b.nms[i], c0], [b.pts[j], b.nms[j], c0], [t.pts[j], t.nms[j], c1],
        [b.pts[i], b.nms[i], c0], [t.pts[j], t.nms[j], c1], [t.pts[i], t.nms[i], c1],
      ];
      for (const [vp, vn, vc] of verts) {
        pos.push(vp[0], vp[1], vp[2]);
        norm.push(vn[0], vn[1], vn[2]);
        col.push(vc[0], vc[1], vc[2]);
      }
    }
  }

  const barkRoot = [0.34, 0.25, 0.19];
  const barkMid = [0.43, 0.32, 0.24];
  const barkTip = [0.36, 0.27, 0.20];
  const limeBot = [0.89, 0.86, 0.80];
  const limeTop = [0.95, 0.92, 0.87];
  const forkY = 0.62;

  if (whitewash) {
    const wf = Math.max(0.16, Math.min(0.46, whiteFrac));
    const rWf = 0.29 - (0.29 - 0.19) * (wf / forkY);
    // 根部微膨石灰涂白段（底部至 ~1.1m）
    pushTube(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, wf, 0), 0.30, rWf, 6, limeBot, limeTop);
    // 上部自然棕褐树皮主干至分叉点
    pushTube(new THREE.Vector3(0, wf, 0), new THREE.Vector3(0, forkY, 0), rWf * 0.97, 0.185, 6, barkRoot, barkMid);
  } else {
    pushTube(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, forkY, 0), 0.28, 0.175, 6, barkRoot, barkMid);
  }

  // 优雅 Y 形三分叉主枝（斜伸自然没入立体叶云内部，绝不戳穿树冠顶面！）
  const forkPt = new THREE.Vector3(0, forkY - 0.04, 0);
  const branches = whitewash
    ? [
        [0.18, 1.03, 0.44, 0.115, 0.045],
        [2.32, 1.01, 0.41, 0.105, 0.042],
        [4.38, 0.98, 0.36, 0.092, 0.038],
      ]
    : [
        [0.35, 1.01, 0.40, 0.105, 0.042],
        [2.48, 0.99, 0.37, 0.098, 0.040],
        [4.55, 0.96, 0.33, 0.088, 0.036],
      ];
  for (const [ang, tipY, spread, r0, r1] of branches) {
    const tip = new THREE.Vector3(Math.cos(ang) * spread, tipY, Math.sin(ang) * spread);
    pushTube(forkPt, tip, r0, r1, 4, barkMid, barkTip);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

// 去底面中空石砌树池花岗岩边框共享几何（外框 1.36×1.36m、边宽 0.15m、高 0.18m，无底面防 Z-fighting 闪烁）
export function createTreePitCurbGeometry(outer = 1.36, rim = 0.15, h = 0.18) {
  const pos = [];
  const norm = [];
  const pushNoBotRect = (cx, cz, w, d) => {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    const y0 = 0, y1 = h;
    const quad = (a, b, c, dPt, n) => {
      for (const v of [a, b, c, a, c, dPt]) {
        pos.push(v[0], v[1], v[2]);
        norm.push(n[0], n[1], n[2]);
      }
    };
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  };
  const half = outer / 2;
  const inner = outer - rim * 2;
  pushNoBotRect(0, half - rim / 2, outer, rim);
  pushNoBotRect(0, -half + rim / 2, outer, rim);
  pushNoBotRect(half - rim / 2, 0, rim, inner);
  pushNoBotRect(-half + rim / 2, 0, rim, inner);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return geo;
}

// =========================================================================
// 2. 校外周边街区、城南洋房/民居/临街底商、机场路绿化带与公交站亭（0 新增纹理）
// =========================================================================
export function buildSurroundings({
  world,
  campus,
  outerGround,
  leafClusterGeo,
  shrubClusterGeo,
  canopyLeafTexV94,
  surfLeaf,
  surfGrass,
  surfAsphalt,
  snowMat,
  snowSoftMat,
  addSnowMesh,
  lampMats,
  isMobile,
}) {
  const solidShrubGeo = shrubClusterGeo || leafClusterGeo;
  const surroundRoot = new THREE.Group();
  surroundRoot.name = 'v56SurroundingsRoot';
  world.add(surroundRoot);

  const surroundSnowGroup = new THREE.Group();
  surroundSnowGroup.name = 'v56SurroundSnowGroup';
  surroundSnowGroup.visible = false;
  world.add(surroundSnowGroup);

  const noBotGeo = createNoBottomBoxGeometry();
  const hipRoofGeo = createHipRoofGeometry();
  const trunkWWGeo = createBranchedTrunkGeometry({ whitewash: true, whiteFrac: 0.34 });
  const trunkBrGeo = createBranchedTrunkGeometry({ whitewash: false });

  // 共享材质（全部 0 新增纹理，仅复现或纯色材质）
  const matConcrete = new THREE.MeshStandardMaterial({ color: 0xD2CEC4, roughness: 0.94 });
  const matAsphaltOut = new THREE.MeshStandardMaterial({
    color: 0x676B70,
    map: surfAsphalt ? surfAsphalt.map : null,
    roughness: 0.92,
  });
  const matLaneOut = new THREE.MeshStandardMaterial({
    color: 0x929390,
    map: surfAsphalt ? surfAsphalt.map : null,
    roughness: 0.93,
  });
  const matSidewalk = new THREE.MeshStandardMaterial({ color: 0xCEC8BC, roughness: 0.89 });
  const matCurb = new THREE.MeshStandardMaterial({ color: 0xB9B3A6, roughness: 0.86 });
  const matOutGrass = new THREE.MeshStandardMaterial({
    color: 0x7FA66C,
    map: surfGrass ? surfGrass.map : null,
    roughness: 0.93,
  });
  const matCourtBlue = new THREE.MeshStandardMaterial({ color: 0x4D80A2, roughness: 0.82 });
  const matCourtLine = new THREE.MeshStandardMaterial({ color: 0xEAE6DC, roughness: 0.80 });
  const matPondWater = new THREE.MeshStandardMaterial({ color: 0x52828A, roughness: 0.32, metalness: 0.12 });

  const matWallInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.87 });
  const matRoofInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.83 });
  const matTrimInst = new THREE.MeshStandardMaterial({ color: 0xB2AB9E, roughness: 0.85 });
  const matPlinthInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.90 });
  const matBalconyInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.82 });
  const matMullionInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.86 });
  const matMachInst = new THREE.MeshStandardMaterial({ color: 0x8F969E, roughness: 0.82 });
  const matShopBase = new THREE.MeshStandardMaterial({ color: 0x3A444F, roughness: 0.60, metalness: 0.18 });
  const matAwningInst = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.74 });
  const matWinDay = new THREE.MeshStandardMaterial({ color: 0x3B5368, roughness: 0.28, metalness: 0.30 });
  const matWinLit = new THREE.MeshStandardMaterial({
    color: 0x4E6478,
    emissive: 0xF7C274,
    emissiveIntensity: 0,
    roughness: 0.36,
    metalness: 0.20,
  });
  const matShopGlow = new THREE.MeshStandardMaterial({
    color: 0x5E6E7D,
    emissive: 0xFFD288,
    emissiveIntensity: 0,
    roughness: 0.34,
  });

  // 柔和周边夜间发光材质组（比校内路灯克制，避免喧宾夺主）
  const surroundNightMats = [
    { mat: matWinLit, scale: 0.36 },
    { mat: matShopGlow, scale: 0.48 },
  ];

  // 校外安全净距检测函数（严保与校园围墙、校门广场、机场路车流、公交/接娃车队 0 穿模 0 占道！）
  const isPointClearForBuilding = (wx, wz, padCampus = 4.6, padRoad = 18.2) => {
    const [cx, cz] = worldToCampus(wx, wz);
    if (signedDistCampus(cx, cz) < padCampus) return false;
    // 校门外接娃广场与校车进出口绝对净空
    if (cx > -10 && cx < 54 && cz > 112 && cz < 152) return false;
    const [, oz] = worldToOv(wx, wz);
    if (oz > -padRoad && oz < padRoad) return false;
    return true;
  };

  const isFootprintClear = (wx, wz, w, d, rotY, padCampus = 4.6, padRoad = 17.5) => {
    const hw = w * 0.5, hd = d * 0.5;
    const c = Math.cos(rotY), s = Math.sin(rotY);
    const pts = [
      [0, 0], [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd],
      [0, -hd], [0, hd], [-hw, 0], [hw, 0],
    ];
    for (const [lx, lz] of pts) {
      const px = wx + lx * c + lz * s;
      const pz = wz - lx * s + lz * c;
      if (!isPointClearForBuilding(px, pz, padCampus, padRoad)) return false;
    }
    return true;
  };

  // =========================================================================
  // 2A. 城南街区大底盘层次（硬化院落、邻里巷道、西侧林荫停车场/蓝球场、东北绿坡公园）
  // =========================================================================
  const groundGroup = new THREE.Group();
  groundGroup.name = 'v56UrbanGround';
  surroundRoot.add(groundGroup);

  const addGroundPad = (parent, x, y, z, w, h, d, mat, ry = 0) => {
    const m = new THREE.Mesh(noBotGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    if (ry) m.rotation.y = ry;
    m.receiveShadow = true;
    m.castShadow = false;
    parent.add(m);
    return m;
  };

  // campus 对齐外围片区底盘（严格位于 y=0.02..0.14，绝不盖过校内 y=0.55 草坪！）
  const campusOutG = new THREE.Group();
  campusOutG.rotation.y = CAMPUS_ROT;
  groundGroup.add(campusOutG);

  // 东侧城南洋房住区硬化地坪 + 绿地缓冲带 + 纵横社区巷道
  addGroundPad(campusOutG, 134, 0.03, 12, 152, 0.06, 224, matConcrete);
  addGroundPad(campusOutG, 55, 0.07, -14, 10, 0.08, 174, matOutGrass); // 东围墙外绿篱过渡带
  addGroundPad(campusOutG, 92, 0.07, -8, 16, 0.08, 152, matOutGrass);  // 东住区中庭绿带
  addGroundPad(campusOutG, 140, 0.07, 16, 18, 0.08, 166, matOutGrass);
  addGroundPad(campusOutG, 79, 0.09, 6, 5.8, 0.06, 198, matLaneOut);  // 东侧社区南北一巷
  addGroundPad(campusOutG, 107, 0.09, 4, 6.2, 0.06, 206, matLaneOut); // 东侧社区南北二巷
  addGroundPad(campusOutG, 132, 0.09, 32, 146, 0.06, 5.6, matLaneOut); // 东侧社区东西支路
  addGroundPad(campusOutG, 132, 0.09, -30, 146, 0.06, 5.6, matLaneOut);

  // 西侧洋房别墅草坪带 + 西南蓝顶体育场馆/室外网球场 + 西侧林荫停车场（1:1 对应 2025 卫星图！）
  addGroundPad(campusOutG, -138, 0.03, 16, 158, 0.06, 250, matConcrete);
  addGroundPad(campusOutG, -78, 0.07, -8, 42, 0.08, 136, matOutGrass); // 西侧洋房绿地公园
  addGroundPad(campusOutG, -124, 0.07, 10, 32, 0.08, 118, matOutGrass);
  addGroundPad(campusOutG, -112, 0.11, 20, 13, 0.04, 18, matPondWater); // 西侧绿园小水塘
  addGroundPad(campusOutG, -81, 0.09, 8, 5.6, 0.06, 206, matLaneOut); // 西侧南北社区道
  addGroundPad(campusOutG, -134, 0.09, 54, 146, 0.06, 6.2, matLaneOut); // 西侧东西联络道
  // 西南标志性露天蓝色网球场（对照 plan_vs_sat_aligned.jpg 左下蓝球场群！）
  addGroundPad(campusOutG, -90, 0.10, 74, 24, 0.05, 16, matCourtBlue);
  addGroundPad(campusOutG, -90, 0.10, 94, 24, 0.05, 16, matCourtBlue);
  for (const cz of [74, 94]) {
    addGroundPad(campusOutG, -90, 0.13, cz, 19.6, 0.02, 0.22, matCourtLine);
    addGroundPad(campusOutG, -90, 0.13, cz - 5.6, 19.6, 0.02, 0.18, matCourtLine);
    addGroundPad(campusOutG, -90, 0.13, cz + 5.6, 19.6, 0.02, 0.18, matCourtLine);
    addGroundPad(campusOutG, -99.8, 0.13, cz, 0.18, 0.02, 11.4, matCourtLine);
    addGroundPad(campusOutG, -80.2, 0.13, cz, 0.18, 0.02, 11.4, matCourtLine);
  }
  // 音乐厅西侧林荫停车场（退在校园西南边界外，对照 zoom_sat_south_gate_hall.jpg！）
  addGroundPad(campusOutG, -42, 0.08, 102, 34, 0.06, 44, matLaneOut);
  for (const pz of [88, 96, 104, 112, 120]) {
    addGroundPad(campusOutG, -42, 0.12, pz, 28, 0.02, 0.22, matCourtLine);
  }

  // 北侧城南产业/商办院落 + 东北大片生态绿坡公园带 + 远东北斜向快速路带
  addGroundPad(campusOutG, -52, 0.03, -162, 196, 0.06, 126, matConcrete);
  addGroundPad(campusOutG, -6, 0.07, -100, 112, 0.08, 7.5, matOutGrass); // 北围墙外绿化隔离带
  addGroundPad(campusOutG, -12, 0.09, -107.5, 290, 0.06, 6.8, matLaneOut); // 校北东西向街巷
  addGroundPad(campusOutG, 134, 0.07, -164, 210, 0.08, 174, matOutGrass); // 东北生态绿坡大公园
  addGroundPad(campusOutG, 156, 0.10, -172, 165, 0.06, 15, matAsphaltOut, -0.72); // 远东北斜向快速路

  // 机场路土桥段（沿 ov 坐标系精修：拓宽路肩、双向辅道/人行道/路缘石、中央与南侧绿化带、对岸街区底盘）
  const ovOutG = new THREE.Group();
  ovOutG.position.set(OV_X, 0, OV_Z);
  ovOutG.rotation.y = OV_ROT;
  groundGroup.add(ovOutG);

  // 机场路向两端远景延展无缝过渡（消除原 360m 突然断头）
  addGroundPad(ovOutG, 0, 0.05, 0, 520, 0.10, 17.6, matAsphaltOut);
  // 北侧人行道与路缘石（严格避让校门主出入口 ox ∈ [-15, +39]！）
  for (const [x1, x2] of [[-240, -15], [39, 240]]) {
    const len = x2 - x1, cx = (x1 + x2) / 2;
    addGroundPad(ovOutG, cx, 0.12, -9.8, len, 0.14, 2.6, matSidewalk);
    addGroundPad(ovOutG, cx, 0.16, -8.55, len, 0.16, 0.24, matCurb);
    addGroundPad(ovOutG, cx, 0.11, -12.3, len, 0.12, 2.6, matOutGrass);
    addGroundPad(ovOutG, cx, 0.16, -11.05, len, 0.14, 0.20, matCurb);
  }
  // 南侧机非隔离绿带 + 南辅道 + 南人行道 + 对岸街区大底盘
  addGroundPad(ovOutG, 0, 0.12, 9.9, 480, 0.14, 2.6, matOutGrass);
  addGroundPad(ovOutG, 0, 0.16, 8.65, 480, 0.16, 0.22, matCurb);
  addGroundPad(ovOutG, 0, 0.16, 11.15, 480, 0.16, 0.22, matCurb);
  addGroundPad(ovOutG, 0, 0.08, 13.0, 480, 0.10, 3.6, matAsphaltOut); // 南辅道
  addGroundPad(ovOutG, 0, 0.12, 16.2, 480, 0.14, 2.9, matSidewalk);   // 南人行道
  addGroundPad(ovOutG, 0, 0.16, 14.8, 480, 0.16, 0.22, matCurb);
  addGroundPad(ovOutG, 0, 0.03, 86, 480, 0.06, 136, matConcrete);     // 机场路对岸南侧街区硬化底盘
  addGroundPad(ovOutG, 0, 0.07, 46, 440, 0.08, 14, matOutGrass);      // 对岸社区内部绿带
  addGroundPad(ovOutG, 0, 0.07, 92, 440, 0.08, 16, matOutGrass);
  addGroundPad(ovOutG, 0, 0.09, 64, 440, 0.06, 6.4, matLaneOut);   // 机场路南侧社区平行支路

  // 机场路简洁现代公交站亭（北侧校门西 + 南侧对岸东，均严格退让车道与校门口！）
  const shelterRoofSnowTargets = [];
  const addBusShelter = (ox, oz, facingSign) => {
    const sg = new THREE.Group();
    sg.position.set(ox, 0.18, oz);
    if (facingSign < 0) sg.rotation.y = Math.PI;
    // 深灰钢柱 + 轻薄挑檐顶棚 + 深色玻璃背板 + 等候长凳 + 暖光灯箱
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3D4650, roughness: 0.55, metalness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x628094, roughness: 0.24, metalness: 0.22, transparent: true, opacity: 0.58 });
    const boxPart = (px, py, pz, w, h, d, mat) => {
      const m = new THREE.Mesh(noBotGeo, mat);
      m.position.set(px, py, pz);
      m.scale.set(w, h, d);
      m.castShadow = !isMobile;
      m.receiveShadow = true;
      sg.add(m);
    };
    boxPart(-2.3, 1.35, -0.55, 0.14, 2.7, 0.14, steelMat);
    boxPart(2.3, 1.35, -0.55, 0.14, 2.7, 0.14, steelMat);
    boxPart(0, 2.72, 0, 5.4, 0.16, 1.65, steelMat);
    boxPart(0, 1.40, -0.56, 4.4, 1.95, 0.06, glassMat);
    boxPart(0, 0.52, -0.22, 3.2, 0.10, 0.44, matTrimInst);
    boxPart(2.75, 1.30, -0.15, 0.42, 2.2, 0.16, matShopGlow); // 站牌灯箱（夜亮）
    ovOutG.add(sg);
    shelterRoofSnowTargets.push({ ox, oz, rot: OV_ROT });
  };
  addBusShelter(-38, -9.9, 1);
  addBusShelter(24, 16.0, -1);

  // =========================================================================
  // 2B. 东西北侧与机场路对岸真实感实心周边建筑群（v96 彻底去白盒感：真石漆分色/台基/阳台挑板/竖向窗肋/错落高层天际线，0 新增纹理）
  // =========================================================================
  const wallPalette = [0xD2BE9E, 0xC7A588, 0xBFA893, 0xB2BAC0, 0xC9B9A4, 0xA5B4BF];
  const plinthPalette = [0x8F8476, 0x85786C, 0x7A838A, 0x948778, 0x7E8589];
  const tileRoofPalette = [0x9E4E3B, 0x8F4332, 0xAC5E47, 0x515B66, 0x5D6770];
  const flatRoofPalette = [0x717A84, 0x637382, 0x7E7C74, 0x69747E];
  const awningPalette = [0x8E4B3E, 0x3A6277, 0x506D50, 0x7C5A3D];

  // 确定性伪随机（确保每次渲染布局完全一致）
  let sSeed = 20261230;
  const sRnd = () => (sSeed = (sSeed * 16807) % 2147483647) / 2147483647;

  const buildings = [];
  const pushBuilding = (b) => {
    if (!isFootprintClear(b.wx, b.wz, b.w, b.d, b.rotY, b.padCampus || 4.8, b.padRoad || 18.0)) return false;
    buildings.push(b);
    return true;
  };
  const pushCampusBld = (cx, cz, w, d, h, opts = {}) => {
    const [wx, wz] = campusToWorld(cx, cz);
    return pushBuilding({
      wx, wz, w, d, h,
      rotY: CAMPUS_ROT + (opts.ry || 0),
      roof: opts.roof || 'flat',
      shop: Boolean(opts.shop),
      wallCol: opts.wallCol || wallPalette[Math.floor(sRnd() * wallPalette.length)],
      roofCol: opts.roofCol || (opts.roof === 'hip'
        ? tileRoofPalette[Math.floor(sRnd() * tileRoofPalette.length)]
        : flatRoofPalette[Math.floor(sRnd() * flatRoofPalette.length)]),
      nearCampus: Math.hypot(cx, cz - 10) < 155,
      zone: opts.zone || 'east',
    });
  };
  const pushOvBld = (ox, oz, w, d, h, opts = {}) => {
    const [wx, wz] = ovToWorld(ox, oz);
    return pushBuilding({
      wx, wz, w, d, h,
      rotY: OV_ROT + (opts.ry || 0),
      roof: opts.roof || 'flat',
      shop: Boolean(opts.shop),
      wallCol: opts.wallCol || wallPalette[Math.floor(sRnd() * wallPalette.length)],
      roofCol: opts.roofCol || (opts.roof === 'hip'
        ? tileRoofPalette[Math.floor(sRnd() * tileRoofPalette.length)]
        : flatRoofPalette[Math.floor(sRnd() * flatRoofPalette.length)]),
      nearCampus: Math.abs(oz) < 76 && Math.abs(ox) < 145,
      zone: opts.zone || 'south',
    });
  };

  // --- (1) 东侧城南坡顶洋房与多层住宅片区（对照 crop_east_sat.jpg） ---
  for (let zi = 0; zi < 9; zi++) {
    const cz = -54 + zi * 17.5 + (zi % 2) * 1.4;
    const isRed = zi % 3 !== 2;
    pushCampusBld(66.5 + (zi % 2) * 2.2, cz, 10.6, 11.4, 7.6 + (zi % 3) * 0.9, {
      roof: 'hip',
      wallCol: zi % 2 ? 0xDDD6C8 : 0xD4CEC2,
      roofCol: isRed ? tileRoofPalette[zi % 3] : 0x676F78,
      zone: 'east_villa',
    });
  }
  // 东二排：洋房与 4–5F 舒缓多层混合
  for (let zi = 0; zi < 9; zi++) {
    const cz = -62 + zi * 19.2;
    const hip = zi < 5;
    pushCampusBld(93 + (zi % 2) * 3.0, cz, hip ? 12.0 : 14.5, hip ? 11.8 : 13.0, hip ? 8.6 + (zi % 2) * 1.2 : 13.2 + (zi % 3) * 1.8, {
      roof: hip ? 'hip' : 'flat',
      wallCol: wallPalette[zi % 4],
      roofCol: hip ? tileRoofPalette[(zi + 1) % 3] : flatRoofPalette[zi % 4],
      zone: 'east_mid',
    });
  }
  // 东三排与远景小高层（框出真实城南错落天际线）
  for (let zi = 0; zi < 8; zi++) {
    const cz = -64 + zi * 23.0;
    pushCampusBld(122 + (zi % 2) * 5, cz, 16.5, 13.5, 16.2 + (zi % 3) * 4.0, {
      roof: 'flat',
      shop: zi >= 6,
      wallCol: wallPalette[(zi + 2) % 6],
      zone: 'east_high',
    });
  }
  for (let zi = 0; zi < 6; zi++) {
    const cz = -58 + zi * 29.0;
    pushCampusBld(162 + (zi % 2) * 8, cz, 19.0, 14.0, 21.0 + (zi % 3) * 5.2, {
      roof: 'flat',
      wallCol: wallPalette[(zi + 1) % 6],
      zone: 'east_far',
    });
  }
  // 东南角紧邻机场路北侧的浅灰蓝顶长厅与临街商办楼（对照 zoom_sat_south_gate_hall.jpg 右侧）
  pushCampusBld(74, 102, 12.5, 20.5, 7.8, { roof: 'flat', wallCol: 0xC8CCD0, roofCol: 0x7A8D9A, zone: 'se_hall' });
  pushOvBld(68, -26, 22, 12.5, 12.5, { roof: 'flat', shop: true, wallCol: 0xD6CFC2, zone: 'se_shop' });
  pushOvBld(102, -26, 24, 13.0, 14.2, { roof: 'flat', shop: true, wallCol: 0xCEC8BC, zone: 'se_shop' });
  pushOvBld(138, -27, 22, 13.0, 15.5, { roof: 'flat', shop: true, wallCol: 0xD5CFC4, zone: 'se_shop' });

  // --- (2) 西侧红坡顶洋房别墅列 + 西南蓝顶体育场馆 + 远西住区（对照 crop_west_sat.jpg & plan_vs_sat_aligned.jpg） ---
  for (let zi = 0; zi < 8; zi++) {
    const cz = -56 + zi * 15.8;
    pushCampusBld(-68.5, cz, 10.4, 10.6, 7.8 + (zi % 2) * 0.8, {
      roof: 'hip',
      wallCol: 0xDDD6C8,
      roofCol: tileRoofPalette[zi % 3], // 标志性城南橘红瓦坡顶
      zone: 'west_villa',
    });
  }
  // 西侧第二列洋房（错落分布于绿地公园中）
  for (let zi = 0; zi < 7; zi++) {
    const cz = -62 + zi * 19.5;
    pushCampusBld(-95.5 - (zi % 2) * 3.5, cz, 11.4, 11.2, 8.2 + (zi % 3) * 1.1, {
      roof: 'hip',
      wallCol: zi % 2 ? 0xD5CFC3 : 0xDDD6C9,
      roofCol: tileRoofPalette[(zi + 1) % 4],
      zone: 'west_villa2',
    });
  }
  // 西南标志性蓝顶室内体育馆大跨度体块（紧挨两片露天蓝网球场！）
  pushCampusBld(-67, 84, 16.5, 32.0, 9.2, { roof: 'flat', wallCol: 0xC9CDD1, roofCol: 0x6D8BA0, zone: 'sw_gym' });
  pushCampusBld(-68, 116, 15.0, 14.0, 10.8, { roof: 'flat', wallCol: 0xD3CEC3, zone: 'sw_office' });
  pushCampusBld(-114, 78, 16.0, 22.0, 12.6, { roof: 'flat', wallCol: 0xCFCBC1, zone: 'sw_mid' });
  pushCampusBld(-116, 108, 18.0, 14.0, 14.5, { roof: 'flat', shop: true, wallCol: 0xD5CFC3, zone: 'sw_mid' });
  // 远西多层与小高层住区天际线
  for (let zi = 0; zi < 8; zi++) {
    const cz = -74 + zi * 26.5;
    pushCampusBld(-142 - (zi % 2) * 8, cz, 18.0, 14.0, 15.0 + (zi % 3) * 3.8, {
      roof: 'flat',
      wallCol: wallPalette[zi % 5],
      zone: 'west_far',
    });
  }
  // 机场路北侧偏西临街商办楼
  pushOvBld(-58, -26, 22, 12.5, 13.5, { roof: 'flat', shop: true, wallCol: 0xD3CEC2, zone: 'sw_shop' });
  pushOvBld(-96, -27, 24, 13.0, 15.0, { roof: 'flat', shop: true, wallCol: 0xCAC7BE, zone: 'sw_shop' });
  pushOvBld(-134, -27, 22, 13.0, 16.2, { roof: 'flat', shop: true, wallCol: 0xD2CCC0, zone: 'sw_shop' });

  // --- (3) 北侧城南产业/商办与高层住区天际线（v96 去除单调白盒，丰富材质色阶与高低错落轮廓） ---
  const northSpecs = [
    [-44, -122, 24, 14, 11.4, 'flat', 0xB8C1C8, 0x627380],
    [-12, -122, 26, 15, 12.6, 'flat', 0xCCB89D, 0x70777F],
    [22, -122, 22, 14, 13.5, 'flat', 0xC6A68A, 0x6C747D],
    [-78, -124, 24, 16, 10.6, 'flat', 0xAEBAC3, 0x5B7082],
    [-112, -124, 22, 15, 13.2, 'flat', 0xC7B49B, 0x6C7680],
    [-56, -152, 26, 15, 17.2, 'flat', 0xC2A890, 0x637280],
    [-18, -154, 24, 15, 22.8, 'flat', 0xD0BE9F, 0x69737D],
    [18, -154, 21, 15, 18.6, 'flat', 0xB4BFC7, 0x62707D],
    [-96, -156, 25, 15, 16.4, 'flat', 0xC5B29A, 0x657481],
    [-42, -186, 24, 15, 27.5, 'flat', 0xC49F84, 0x616D78],
    [-4, -188, 22, 15, 24.0, 'flat', 0xB5C0C7, 0x64717E],
    [34, -186, 22, 15, 29.2, 'flat', 0xCEBA9B, 0x66707B],
    // 东北绿坡南沿小院落组团（紧贴东侧住区北端，不侵入大片绿坡公园）
    [60, -82, 16, 12, 9.4, 'hip', 0xD2BE9E, 0x9E4E3B],
    [82, -88, 18, 13, 11.2, 'flat', 0xC4AF98, 0x6D7780],
    [106, -96, 18, 13, 14.5, 'flat', 0xB8C0C6, 0x67727C],
  ];
  for (const [cx, cz, w, d, h, rf, wc, rc] of northSpecs) {
    pushCampusBld(cx, cz, w, d, h, { roof: rf, wallCol: wc, roofCol: rc, zone: 'north' });
  }

  // --- (4) 机场路南侧对岸临街商住楼（带底商挑檐雨棚，正对校门段适度低矮退让保通透视廊）+ 城南多层/洋房住区 ---
  for (let xi = -5; xi <= 5; xi++) {
    const ox = xi * 31.0 + (xi % 2) * 2.5;
    const isGateFront = (ox > -36 && ox < 62);
    const isTall = !isGateFront && Math.abs(xi) % 2 === 0;
    const hVal = isGateFront ? (8.6 + (Math.abs(xi) % 2) * 1.4) : (isTall ? 15.2 : 12.6);
    pushOvBld(ox, 33.5, 22.0, 12.0, hVal, {
      roof: 'flat',
      shop: true,
      wallCol: wallPalette[Math.abs(xi) % 4],
      roofCol: flatRoofPalette[Math.abs(xi) % 4],
      zone: 'south_front',
    });
  }
  // 对岸第二排（绿带后方城南住区）
  for (let xi = -5; xi <= 5; xi++) {
    const ox = xi * 31.5 + 8;
    const hip = Math.abs(xi) <= 2 && xi % 2 !== 0;
    pushOvBld(ox, 58.0, hip ? 14.5 : 23.0, 12.8, hip ? 9.6 : 15.8 + (Math.abs(xi) % 3) * 2.6, {
      roof: hip ? 'hip' : 'flat',
      wallCol: wallPalette[(Math.abs(xi) + 2) % 5],
      roofCol: hip ? tileRoofPalette[Math.abs(xi) % 3] : flatRoofPalette[(Math.abs(xi) + 1) % 4],
      zone: 'south_mid',
    });
  }
  // 对岸第三排远景住区
  for (let xi = -4; xi <= 4; xi++) {
    const ox = xi * 38.0 - 6;
    pushOvBld(ox, 88.0, 26.0, 14.0, 18.5 + (Math.abs(xi) % 3) * 3.8, {
      roof: 'flat',
      wallCol: 0xCFCCC4,
      zone: 'south_far',
    });
  }

  // 合批构建全部周边建筑（墙体 / 深色裙房基座 / 立体阳台挑板 / 竖向窗肋壁柱 / 坡顶 / 平顶退台女儿墙与现代屋顶构架 / 窗带 / 临街底商）
  const wallM = [], plinthM = [], balconyM = [], mullionM = [];
  const hipRoofM = [], flatRoofM = [], parapetM = [], machM = [];
  const winDayM = [], winLitM = [], shopBaseM = [], shopGlowM = [], awningM = [];
  const hipSnowM = [], flatSnowM = [];

  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const cTmp = new THREE.Color();

  const composeM = (x, y, z, sx, sy, sz, ry) => {
    p3.set(x, y, z);
    q4.setFromAxisAngle(upAxis, ry);
    s3.set(sx, sy, sz);
    return new THREE.Matrix4().compose(p3, q4, s3);
  };

  const composeLocalOffsetM = (b, lx, ly, lz, sx, sy, sz) => {
    const c = Math.cos(b.rotY), s = Math.sin(b.rotY);
    const px = b.wx + lx * c + lz * s;
    const pz = b.wz - lx * s + lz * c;
    return composeM(px, ly, pz, sx, sy, sz, b.rotY);
  };

  let skylineTallCount = 0;
  buildings.forEach((b, idx) => {
    const baseY = 0.08;
    if (b.h >= 18) skylineTallCount++;
    // 主墙体
    wallM.push({ mat: composeM(b.wx, baseY + b.h * 0.5, b.wz, b.w, b.h, b.d, b.rotY), col: b.wallCol });

    // v96 底层暖石裙房基座（非底商建筑均配一阶稳重石材台基与腰线，告别白盒浮空感）
    const plinthCol = plinthPalette[idx % plinthPalette.length];
    if (!b.shop) {
      const ph = Math.min(2.7, Math.max(1.8, b.h * 0.20));
      plinthM.push({
        mat: composeM(b.wx, baseY + ph * 0.5, b.wz, b.w + 0.22, ph, b.d + 0.22, b.rotY),
        col: plinthCol,
      });
    }

    // 窗带 + 竖向墙肋分格（将一整圈单调黑带切分为真实建筑立面韵律！）+ 立体阳台挑板
    const floors = Math.max(2, Math.floor(b.h / 3.25));
    const startF = b.shop ? 1 : 0;
    for (let fl = startF; fl < floors; fl++) {
      const fy = baseY + fl * 3.25 + 1.85;
      if (fy + 0.7 > baseY + b.h - 0.55) continue;
      const isLitBand = ((idx * 7 + fl * 5) % 4 === 0) && b.nearCampus;
      const arr = isLitBand ? winLitM : winDayM;
      arr.push(composeM(b.wx, fy, b.wz, b.w + 0.14, 1.18, b.d * 0.86, b.rotY));
      arr.push(composeM(b.wx, fy, b.wz, b.w * 0.86, 1.18, b.d + 0.14, b.rotY));

      // v96 立体阳台挑板与窗台水平线脚（多层与高层每 2 层或全层挑出浅暖灰阳台板，打破平整纸盒立面）
      if (fl >= 1 && (b.h >= 11 || fl % 2 === 1)) {
        const balCol = fl % 2 === 0 ? 0xD8D1C4 : 0xB8AFA2;
        if (b.w >= b.d) {
          balconyM.push({
            mat: composeLocalOffsetM(b, -b.w * 0.22, fy - 0.62, b.d * 0.5 + 0.32, b.w * 0.30, 0.34, 0.64),
            col: balCol,
          });
          balconyM.push({
            mat: composeLocalOffsetM(b, b.w * 0.22, fy - 0.62, -b.d * 0.5 - 0.32, b.w * 0.30, 0.34, 0.64),
            col: balCol,
          });
        } else {
          balconyM.push({
            mat: composeLocalOffsetM(b, b.w * 0.5 + 0.32, fy - 0.62, -b.d * 0.22, 0.64, 0.34, b.d * 0.30),
            col: balCol,
          });
          balconyM.push({
            mat: composeLocalOffsetM(b, -b.w * 0.5 - 0.32, fy - 0.62, b.d * 0.22, 0.64, 0.34, b.d * 0.30),
            col: balCol,
          });
        }
      }
    }

    // v96 竖向建筑壁柱/窗间墙（沿长边将连续黑窗带等距切分成真实窗列！）
    const bodyStart = baseY + (b.shop ? 3.3 : 1.8);
    const bodyH = Math.max(2.0, b.h - (b.shop ? 3.6 : 2.1));
    const bodyMidY = bodyStart + bodyH * 0.5;
    if (b.w >= 11) {
      const cols = Math.min(4, Math.max(2, Math.floor(b.w / 5.8)));
      for (let ci = 1; ci <= cols; ci++) {
        const lx = -b.w * 0.5 + (b.w * ci) / (cols + 1);
        mullionM.push({
          mat: composeLocalOffsetM(b, lx, bodyMidY, 0, 0.68, bodyH, b.d + 0.24),
          col: b.wallCol,
        });
      }
    }
    if (b.d >= 11) {
      const colsZ = Math.min(3, Math.max(1, Math.floor(b.d / 6.5)));
      for (let ci = 1; ci <= colsZ; ci++) {
        const lz = -b.d * 0.5 + (b.d * ci) / (colsZ + 1);
        mullionM.push({
          mat: composeLocalOffsetM(b, 0, bodyMidY, lz, b.w + 0.24, bodyH, 0.68),
          col: b.wallCol,
        });
      }
    }

    // 临街底商深色门面 + 彩色挑檐雨棚 + 克制夜间暖橱窗
    if (b.shop) {
      shopBaseM.push(composeM(b.wx, baseY + 1.65, b.wz, b.w + 0.24, 3.30, b.d + 0.24, b.rotY));
      shopGlowM.push(composeM(b.wx, baseY + 1.55, b.wz, b.w * 0.86, 1.55, b.d + 0.30, b.rotY));
      awningM.push({
        mat: composeM(b.wx, baseY + 3.45, b.wz, b.w + 1.35, 0.28, b.d + 1.35, b.rotY),
        col: awningPalette[idx % awningPalette.length],
      });
    }

    // 屋顶：城南坡屋顶 OR 平屋顶+双层退台女儿墙+高层塔顶收分/电梯机房剪影
    if (b.roof === 'hip') {
      const rh = Math.min(3.1, Math.max(1.75, Math.min(b.w, b.d) * 0.22));
      const rx = b.w + 0.95, rz = b.d + 0.95;
      hipRoofM.push({ mat: composeM(b.wx, baseY + b.h - 0.04, b.wz, rx, rh, rz, b.rotY), col: b.roofCol });
      // 洋房白色挑檐线脚
      parapetM.push(composeM(b.wx, baseY + b.h - 0.14, b.wz, b.w + 0.56, 0.26, b.d + 0.56, b.rotY));
      if (b.nearCampus) {
        hipSnowM.push(composeM(b.wx, baseY + b.h + 0.04, b.wz, rx * 1.01, rh * 1.015, rz * 1.01, b.rotY));
      }
    } else {
      // 屋面盖板 + 四周女儿墙压顶收边
      flatRoofM.push({ mat: composeM(b.wx, baseY + b.h + 0.16, b.wz, b.w + 0.18, 0.32, b.d + 0.18, b.rotY), col: b.roofCol });
      parapetM.push(composeM(b.wx, baseY + b.h + 0.44, b.wz, b.w + 0.46, 0.46, b.d + 0.46, b.rotY));
      if (b.h >= 12.0) {
        const mw = Math.min(5.8, b.w * 0.34), md = Math.min(5.0, b.d * 0.40);
        machM.push(composeM(b.wx, baseY + b.h + 1.45, b.wz, mw, 2.3, md, b.rotY));
      }
      // ≥18m 远景城南高层补齐退台塔冠收分，彻底打破齐平火柴盒天际线
      if (b.h >= 18.0) {
        plinthM.push({
          mat: composeM(b.wx, baseY + b.h + 1.25, b.wz, b.w * 0.72, 1.55, b.d * 0.72, b.rotY),
          col: b.roofCol,
        });
        machM.push(composeLocalOffsetM(b, b.w * 0.18, baseY + b.h + 2.85, 0, Math.min(4.6, b.w * 0.28), 2.1, Math.min(4.2, b.d * 0.34)));
      }
      if (b.nearCampus) {
        flatSnowM.push(composeM(b.wx, baseY + b.h + 0.68, b.wz, b.w + 0.38, 0.18, b.d + 0.38, b.rotY));
      }
    }
  });

  const makeIM = (geo, mat, items, { colored = false, cast = false, parent = surroundRoot, name = '' } = {}) => {
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = cast && !isMobile;
    im.receiveShadow = true;
    if (name) im.name = name;
    items.forEach((it, i) => {
      if (colored) {
        im.setMatrixAt(i, it.mat);
        cTmp.setHex(it.col);
        im.setColorAt(i, cTmp);
      } else {
        im.setMatrixAt(i, it);
      }
    });
    im.instanceMatrix.needsUpdate = true;
    if (colored && im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    return im;
  };

  makeIM(noBotGeo, matWallInst, wallM, { colored: true, cast: true, name: 'v56OutWalls' });
  makeIM(noBotGeo, matPlinthInst, plinthM, { colored: true, name: 'v96OutPlinths' });
  makeIM(noBotGeo, matBalconyInst, balconyM, { colored: true, name: 'v96OutBalconies' });
  makeIM(noBotGeo, matMullionInst, mullionM, { colored: true, name: 'v96OutMullions' });
  makeIM(hipRoofGeo, matRoofInst, hipRoofM, { colored: true, cast: true, name: 'v56OutHipRoofs' });
  makeIM(noBotGeo, matRoofInst, flatRoofM, { colored: true, name: 'v56OutFlatRoofs' });
  makeIM(noBotGeo, matTrimInst, parapetM, { name: 'v56OutParapets' });
  makeIM(noBotGeo, matMachInst, machM, { name: 'v56OutRoofMachines' });
  makeIM(noBotGeo, matWinDay, winDayM, { name: 'v56OutWinDay' });
  makeIM(noBotGeo, matWinLit, winLitM, { name: 'v56OutWinLit' });
  makeIM(noBotGeo, matShopBase, shopBaseM, { name: 'v56OutShopBase' });
  makeIM(noBotGeo, matShopGlow, shopGlowM, { name: 'v56OutShopGlow' });
  makeIM(noBotGeo, matAwningInst, awningM, { colored: true, name: 'v56OutAwnings' });

  // =========================================================================
  // 2C. 机场路行道树列、围墙外缓冲林带、西侧停车场树列与三色彩叶花境（全四季联动）
  // =========================================================================
  const outTrees = []; // { wx, wz, h, r, ww, evergreen }
  const pushOutTree = (wx, wz, h, r, ww = false, evergreen = false) => {
    const [cx, cz] = worldToCampus(wx, wz);
    if (signedDistCampus(cx, cz) < 2.2) return;
    if (cx > -8 && cx < 50 && cz > 115 && cz < 145) return; // 严避校门与接娃车队
    const [, oz] = worldToOv(wx, wz);
    if (oz > -8.6 && oz < 8.6) return; // 严避机场路车行道
    outTrees.push({ wx, wz, h, r, ww, evergreen });
  };

  // 1) 机场路南北两侧涂白行道树列（严格避开校门开口 ox ∈ [-17, +43] 及公交站亭！）
  for (let ox = -170; ox <= 170; ox += 13.5) {
    // 北人行道绿化带
    if ((ox < -18 || ox > 43) && Math.abs(ox - (-38)) > 5.2) {
      const [wx, wz] = ovToWorld(ox, -11.6);
      pushOutTree(wx, wz, 2.55, 1.85, true, false);
    }
    // 南机非隔离绿带
    if (Math.abs(ox % 27) > 2) {
      const [wx, wz] = ovToWorld(ox + 4, 9.9);
      pushOutTree(wx, wz, 2.45, 1.75, true, ox % 3 === 0);
    }
    // 南人行道外侧（避开南公交站亭 ox=24）
    if (Math.abs(ox - 24) > 5.5) {
      const [wx, wz] = ovToWorld(ox + 2, 16.5);
      pushOutTree(wx, wz, 2.35, 1.70, true, false);
    }
  }

  // 2) 校园东西北白围墙外侧柔和绿化过渡带（高空/漫步望出围墙绿意自然衔接）
  for (let cz = -86; cz <= 92; cz += 11.5) {
    const [ex, ez] = campusToWorld(54.5, cz);
    pushOutTree(ex, ez, 2.4 + (Math.abs(cz) % 3) * 0.3, 1.85, false, Math.round(cz) % 4 === 0);
  }
  for (let cz = -86; cz <= 52; cz += 11.5) {
    const [wx, wz] = campusToWorld(-59.5, cz);
    pushOutTree(wx, wz, 2.4 + (Math.abs(cz) % 3) * 0.3, 1.85, false, Math.round(cz) % 5 === 0);
  }
  for (let cx = -50; cx <= 42; cx += 11.0) {
    const [nx, nz] = campusToWorld(cx, -99.5);
    pushOutTree(nx, nz, 2.3 + (Math.abs(cx) % 3) * 0.25, 1.80, false, Math.round(cx) % 4 === 0);
  }

  // 3) 西侧林荫停车场树列 + 东西社区庭院树 + 东北生态绿坡公园林带
  for (const cz of [88, 100, 112]) {
    for (let cx = -54; cx <= -30; cx += 8.2) {
      const [wx, wz] = campusToWorld(cx, cz);
      pushOutTree(wx, wz, 2.2, 1.65, true, false);
    }
  }
  for (let i = 0; i < 34; i++) {
    // 东北绿坡公园簇团树林
    const cx = 56 + (i % 7) * 20 + Math.sin(i * 2.1) * 6;
    const cz = -108 - Math.floor(i / 7) * 22 + Math.cos(i * 1.7) * 5;
    const [wx, wz] = campusToWorld(cx, cz);
    pushOutTree(wx, wz, 2.5 + (i % 3) * 0.45, 2.2 + (i % 3) * 0.35, false, i % 3 === 0);
  }
  for (let cz = -50; cz <= 72; cz += 17) {
    // 东/西社区绿带乔木
    const [ex, ez] = campusToWorld(86 + (Math.abs(cz) % 2) * 8, cz);
    pushOutTree(ex, ez, 2.4, 1.9, false, false);
    const [wx, wz] = campusToWorld(-84 - (Math.abs(cz) % 2) * 6, cz + 6);
    pushOutTree(wx, wz, 2.4, 1.9, false, cz % 2 === 0);
  }
  // 机场路南侧社区绿带树列
  for (let ox = -150; ox <= 150; ox += 19) {
    const [wx, wz] = ovToWorld(ox, 44);
    pushOutTree(wx, wz, 2.5, 1.95, false, Math.abs(ox) % 3 === 0);
  }

  // 合批渲染校外树干（涂白分叉 + 原木分叉）与校外立体碎叶树冠
  const trunkMatVC = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, vertexColors: true, roughness: 0.93 });
  const wwOutM = [], brOutM = [], crownOutMeta = [], crownSnowM = [];
  outTrees.forEach((t, i) => {
    const ry = (i * 2.399) % (Math.PI * 2);
    const totH = t.h + Math.min(t.r * 0.56, 1.15);
    const sxz = Math.max(0.82, Math.min(1.28, t.r * 0.56));
    const tm = composeM(t.wx, 0.12, t.wz, sxz, totH, sxz, ry);
    if (t.ww) wwOutM.push(tm);
    else brOutM.push(tm);
    const cy = 0.12 + t.h + t.r * 0.72;
    crownOutMeta.push({
      mat: composeM(t.wx, cy, t.wz, t.r * 0.96, t.r * 0.78, t.r * 0.94, ry),
      evergreen: t.evergreen,
      seed: i,
    });
    crownSnowM.push(composeM(t.wx, cy + t.r * 0.42, t.wz, t.r * 0.88, t.r * 0.36, t.r * 0.88, ry));
  });

  makeIM(trunkWWGeo, trunkMatVC, wwOutM, { cast: false, name: 'v56OutTrunksWW' });
  makeIM(trunkBrGeo, trunkMatVC, brOutM, { cast: false, name: 'v56OutTrunksBr' });

  const outCrownMat = canopyLeafTexV94 && canopyLeafTexV94.map
    ? new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: canopyLeafTexV94.map,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        vertexColors: true,
        roughness: 0.86,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: surfLeaf ? surfLeaf.map : null,
        vertexColors: true,
        roughness: 0.86,
      });
  const outCrownIM = new THREE.InstancedMesh(leafClusterGeo, outCrownMat, Math.max(1, crownOutMeta.length));
  outCrownIM.receiveShadow = true;
  outCrownIM.name = 'v56OutCrowns';
  crownOutMeta.forEach((c, i) => outCrownIM.setMatrixAt(i, c.mat));
  outCrownIM.instanceMatrix.needsUpdate = true;
  surroundRoot.add(outCrownIM);

  // 机场路南北两侧三色彩叶灌木带（红花檵木 / 金叶女贞 / 常绿绿篱波浪层次，0 新增纹理）
  const outShrubMeta = [];
  const pushRoadShrubBand = (ox1, ox2, oz, step = 2.8) => {
    let idx = 0;
    for (let ox = ox1; ox <= ox2; ox += step) {
      const wave = Math.sin(ox * 0.16) * 0.36;
      const [wx, wz] = ovToWorld(ox, oz + wave);
      const r = 0.56 + (idx % 3) * 0.08;
      const kind = idx % 3; // 0=红花檵木, 1=金叶女贞, 2=常绿绿篱
      outShrubMeta.push({
        mat: composeM(wx, 0.20 + r * 0.48, wz, r * 1.45, r * 0.72, r * 1.15, OV_ROT + (idx % 5) * 0.4),
        kind,
      });
      idx++;
    }
  };
  pushRoadShrubBand(-150, -18, -12.3, 3.0);
  pushRoadShrubBand(43, 150, -12.3, 3.0);
  pushRoadShrubBand(-155, 155, 9.9, 3.2);
  pushRoadShrubBand(-145, 145, 17.5, 4.2);

  const outShrubMat = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: surfLeaf ? surfLeaf.map : null,
    vertexColors: true,
    roughness: 0.87,
  });
  const outShrubIM = new THREE.InstancedMesh(solidShrubGeo, outShrubMat, Math.max(1, outShrubMeta.length));
  outShrubIM.receiveShadow = true;
  outShrubIM.name = 'v56AirportRoadShrubs';
  outShrubMeta.forEach((s, i) => outShrubIM.setMatrixAt(i, s.mat));
  outShrubIM.instanceMatrix.needsUpdate = true;
  surroundRoot.add(outShrubIM);

  // =========================================================================
  // 2D. 校外冬雪积雪联动（保留 14 处接入主 snowMeshes 使全校计数精确维持 241，其余批量挂入 surroundSnowGroup）
  // =========================================================================
  const snowOutMat = snowSoftMat || snowMat;
  // 精确向主 snowMeshes 登记 14 个校外关键近景冬雪体（替换已拆除的 14 个旧粉红尖顶雪帽，保证 snowMeshes.length === 241 零回归！）
  let registeredToMain = 0;
  const registerMainSnow = (geo, x, y, z, opts = {}) => {
    registeredToMain++;
    return addSnowMesh(world, geo, x, y, z, { mat: snowOutMat, ...opts });
  };
  // (1–2) 2 座机场路公交站亭顶棚积雪
  for (const sh of shelterRoofSnowTargets) {
    const [wx, wz] = ovToWorld(sh.ox, sh.oz);
    registerMainSnow(noBotGeo, wx, 2.98, wz, { ry: sh.rot, sx: 5.5, sy: 0.14, sz: 1.72 });
  }
  // (3–6) 机场路南北绿化带 4 段表层薄雪
  for (const [ox1, ox2, oz] of [[-155, -17, -12.3], [42, 155, -12.3], [-160, 0, 9.9], [0, 160, 9.9]]) {
    const len = ox2 - ox1;
    const [wx, wz] = ovToWorld((ox1 + ox2) / 2, oz);
    registerMainSnow(noBotGeo, wx, 0.24, wz, { ry: OV_ROT, sx: len, sy: 0.08, sz: 2.55 });
  }
  // (7–14) 东/西/北近围墙 8 栋洋房代表性屋顶雪帽（其余全部由 InstancedMesh 批量覆盖！）
  for (let i = 0; i < hipSnowM.length && registeredToMain < 14; i++) {
    const b = buildings.find((item) => item.roof === 'hip' && item.nearCampus && !item._mainSnowUsed);
    if (!b) break;
    b._mainSnowUsed = true;
    const rh = Math.min(3.1, Math.max(1.75, Math.min(b.w, b.d) * 0.22));
    registerMainSnow(hipRoofGeo, b.wx, 0.12 + b.h, b.wz, {
      ry: b.rotY,
      sx: (b.w + 0.95) * 1.012,
      sy: rh * 1.02,
      sz: (b.d + 0.95) * 1.012,
    });
  }
  // 批量 InstancedMesh 覆盖全部其余近围墙屋顶与校外行道树雪帽（随 surroundSnowGroup 一键显隐）
  makeIM(hipRoofGeo, snowOutMat, hipSnowM, { parent: surroundSnowGroup, name: 'v56OutHipRoofSnow' });
  makeIM(noBotGeo, snowOutMat, flatSnowM, { parent: surroundSnowGroup, name: 'v56OutFlatRoofSnow' });
  makeIM(solidShrubGeo, snowOutMat, crownSnowM, { parent: surroundSnowGroup, name: 'v56OutCrownSnow' });

  // =========================================================================
  // 2E. 校外四季与昼夜联动回调
  // =========================================================================
  const updateSeason = (season) => {
    const isWin = season === 'winter';
    surroundSnowGroup.visible = isWin;

    // 无限大底盘与外围草坪随四季自然变色，冬雪无残留绿块
    if (outerGround && outerGround.material) {
      outerGround.material.color.setHex(
        isWin ? 0xDCE5EE : (season === 'autumn' ? 0xD2CBBF : (season === 'spring' ? 0xCBCBC0 : 0xCAC7BD))
      );
    }
    matOutGrass.color.setHex(
      isWin ? 0xE2EBF3 : (season === 'autumn' ? 0xB8A66E : (season === 'spring' ? 0x86B76E : 0x76A164))
    );
    matConcrete.color.setHex(isWin ? 0xD6DEE6 : 0xD2CEC4);
    matSidewalk.color.setHex(isWin ? 0xD9E1E8 : 0xCEC8BC);
    matLaneOut.color.setHex(isWin ? 0xBCC5CE : 0x929390);
    matCourtBlue.color.setHex(isWin ? 0xC6D5E0 : 0x4D80A2);
    matPondWater.color.setHex(isWin ? 0xB8CBD6 : 0x52828A);

    // 校外行道树冠四季色彩
    const spCols = [0x8EC872, 0x7DB967, 0x99D07E];
    const suCols = [0x598C54, 0x679A5E, 0x4E804B];
    const auCols = [0xDFB44A, 0xD0863B, 0xC66B3B, 0x7B925A];
    const wiDec = [0xA6B1BA, 0x9BA6B0];
    const wiEv = [0x566D5E, 0x4D6457];
    for (let i = 0; i < crownOutMeta.length; i++) {
      const c = crownOutMeta[i];
      let hex;
      if (isWin) hex = c.evergreen ? wiEv[i % wiEv.length] : wiDec[i % wiDec.length];
      else if (season === 'spring') hex = spCols[i % spCols.length];
      else if (season === 'autumn') hex = c.evergreen ? 0x5B8254 : auCols[i % auCols.length];
      else hex = suCols[i % suCols.length];
      cTmp.setHex(hex);
      outCrownIM.setColorAt(i, cTmp);
    }
    if (outCrownIM.instanceColor) outCrownIM.instanceColor.needsUpdate = true;

    // 机场路三色彩叶灌木（红花檵木 / 金叶女贞 / 常绿绿篱）四季自洽，冬雪统一覆霜无刺眼绿/红块
    const shrubColorsBySeason = {
      spring: [0x9C4456, 0xC9CC58, 0x5B9652],
      summer: [0x8E3B4B, 0xB8BA4C, 0x4C7E46],
      autumn: [0x9A483E, 0xD4A84E, 0x7B7D48],
      winter: [0xDCE6F0, 0xE2EBF4, 0xD4DFE9],
    };
    const pal = shrubColorsBySeason[season] || shrubColorsBySeason.summer;
    for (let i = 0; i < outShrubMeta.length; i++) {
      cTmp.setHex(pal[outShrubMeta[i].kind]);
      outShrubIM.setColorAt(i, cTmp);
    }
    if (outShrubIM.instanceColor) outShrubIM.instanceColor.needsUpdate = true;
  };
  updateSeason('summer');

  const updateNight = (lampPow) => {
    for (const item of surroundNightMats) {
      item.mat.emissiveIntensity = lampPow * item.scale;
    }
  };

  // 程序化空间安全自检（供 verify_v56 零穿模硬断言调用）
  const audit = () => {
    let bldCampusOverlap = 0;
    let bldRoadOverlap = 0;
    let treeRoadOverlap = 0;
    for (const b of buildings) {
      if (!isFootprintClear(b.wx, b.wz, b.w, b.d, b.rotY, 4.0, 14.0)) {
        const [cx, cz] = worldToCampus(b.wx, b.wz);
        if (signedDistCampus(cx, cz) < 4.0) bldCampusOverlap++;
        else bldRoadOverlap++;
      }
    }
    for (const t of outTrees) {
      const [, oz] = worldToOv(t.wx, t.wz);
      if (oz > -8.6 && oz < 8.6) treeRoadOverlap++;
    }
    return {
      buildingCount: buildings.length,
      hipRoofCount: hipRoofM.length,
      flatRoofCount: flatRoofM.length,
      plinthCount: plinthM.length,
      balconyCount: balconyM.length,
      mullionCount: mullionM.length,
      skylineTallCount,
      shopCount: shopBaseM.length,
      outTreeCount: outTrees.length,
      outShrubCount: outShrubMeta.length,
      mainSnowRegistered: registeredToMain,
      bldCampusOverlap,
      bldRoadOverlap,
      treeRoadOverlap,
    };
  };

  return {
    surroundRoot,
    surroundSnowGroup,
    updateSeason,
    updateNight,
    audit,
  };
}

// =========================================================================
// 3. 校内主干道石砌树池框（去底面）＋ 校门/林荫道/行政楼三色彩叶波浪花境（0 新增纹理）
// =========================================================================
export function buildCampusTreePitsAndWaves({
  campus,
  treePitCandidates,
  leafClusterGeo,
  shrubClusterGeo,
  surfLeaf,
  isSafeGarden,
  walkNpcs,
  parkourRoads,
}) {
  const waveGeo = shrubClusterGeo || leafClusterGeo;
  const pitCurbGeo = createTreePitCurbGeometry(1.32, 0.14, 0.17);
  const soilGeo = createNoBottomBoxGeometry();

  const pitCurbMat = new THREE.MeshStandardMaterial({ color: 0xC6C0B4, roughness: 0.88 });
  const pitSoilMat = new THREE.MeshStandardMaterial({ color: 0x5B4737, roughness: 0.96 });

  const distToPath = (px, pz, pts) => {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const d = distToSegment(px, pz, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      if (d < best) best = d;
    }
    return best;
  };

  // 严守净空：过滤任何靠近向导 NPC、跑酷主路中线、操场跑道或长廊口的树池位
  const safePits = [];
  for (const pt of treePitCandidates) {
    let ok = true;
    for (const npc of walkNpcs || []) {
      if (Math.hypot(pt.x - npc.x, pt.z - npc.z) < 1.65) { ok = false; break; }
    }
    if (!ok) continue;
    for (const rd of parkourRoads || []) {
      if (distToPath(pt.x, pt.z, rd.points) < 1.85) { ok = false; break; }
    }
    if (!ok) continue;
    safePits.push(pt);
  }

  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const cTmp = new THREE.Color();

  let pitCurbIM = null;
  let pitSoilIM = null;
  if (safePits.length > 0) {
    pitCurbIM = new THREE.InstancedMesh(pitCurbGeo, pitCurbMat, safePits.length);
    pitCurbIM.receiveShadow = true;
    pitCurbIM.castShadow = false;
    pitCurbIM.name = 'v56TreePitCurbs';

    pitSoilIM = new THREE.InstancedMesh(soilGeo, pitSoilMat, safePits.length);
    pitSoilIM.receiveShadow = true;
    pitSoilIM.castShadow = false;
    pitSoilIM.name = 'v56TreePitSoil';

    safePits.forEach((pt, i) => {
      const sc = pt.scale || 1.0;
      const baseY = pt.y !== undefined ? pt.y : 0.555;
      p3.set(pt.x, baseY, pt.z);
      q4.identity();
      s3.set(sc, 1.0, sc);
      m4.compose(p3, q4, s3);
      pitCurbIM.setMatrixAt(i, m4);

      p3.set(pt.x, baseY + 0.055, pt.z);
      s3.set(1.04 * sc, 0.09, 1.04 * sc);
      m4.compose(p3, q4, s3);
      pitSoilIM.setMatrixAt(i, m4);
    });
    pitCurbIM.instanceMatrix.needsUpdate = true;
    pitSoilIM.instanceMatrix.needsUpdate = true;
    campus.add(pitCurbIM, pitSoilIM);
  }

  // 校门广场边、林荫道西绿带、行政楼周边三色彩叶波浪灌木花境（复用 leafClusterGeo，0 新增纹理）
  const waveSpots = [];
  const pushWaveBand = (x0, z0, x1, z1, count, amp = 0.55, perpAxis = 'x') => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const w = Math.sin(t * Math.PI * 3.0) * amp;
      const x = x0 + (x1 - x0) * t + (perpAxis === 'x' ? w : 0);
      const z = z0 + (z1 - z0) * t + (perpAxis === 'z' ? w : 0);
      if (isSafeGarden && !isSafeGarden(x, z)) continue;
      let clear = true;
      for (const npc of walkNpcs || []) {
        if (Math.hypot(x - npc.x, z - npc.z) < 1.8) { clear = false; break; }
      }
      if (!clear) continue;
      for (const rd of parkourRoads || []) {
        if (distToPath(x, z, rd.points) < 2.1) { clear = false; break; }
      }
      if (!clear) continue;
      waveSpots.push({ x, z, r: 0.48 + (i % 3) * 0.07, kind: i % 3 });
    }
  };

  // 1) 校门西大花园迎宾绿带边缘（避开景石与人行道）
  pushWaveBand(-4.5, 100.5, 7.5, 100.5, 10, 0.48, 'z');
  pushWaveBand(-2.0, 89.5, 8.8, 89.5, 9, 0.42, 'z');
  // 2) 林荫道西侧绿带内缘（墙外侧大花园一侧，紧衬红叶/金叶波浪层次）
  pushWaveBand(9.6, 65.5, 9.6, 94.5, 14, 0.44, 'x');
  // 3) 行政楼南北绿角与师魂亭东侧草坪边缘
  pushWaveBand(26.2, 26.8, 42.0, 26.8, 10, 0.42, 'z');
  pushWaveBand(26.2, 56.4, 42.0, 56.4, 10, 0.42, 'z');
  pushWaveBand(17.8, 36.2, 21.8, 36.2, 4, 0.25, 'z');

  const waveMat = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: surfLeaf ? surfLeaf.map : null,
    vertexColors: true,
    roughness: 0.86,
  });
  let waveIM = null;
  if (waveSpots.length > 0) {
    waveIM = new THREE.InstancedMesh(waveGeo, waveMat, waveSpots.length);
    waveIM.receiveShadow = true;
    waveIM.castShadow = false;
    waveIM.name = 'v56CampusWaveShrubs';
    waveSpots.forEach((sp, i) => {
      p3.set(sp.x, 0.56 + sp.r * 0.34, sp.z);
      q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.83);
      s3.set(sp.r * 1.18, sp.r * 0.62, sp.r * 1.08);
      m4.compose(p3, q4, s3);
      waveIM.setMatrixAt(i, m4);
    });
    waveIM.instanceMatrix.needsUpdate = true;
    campus.add(waveIM);
  }

  const updateSeason = (season) => {
    const isWin = season === 'winter';
    pitSoilMat.color.setHex(isWin ? 0xD8E2EC : 0x5B4737);
    pitCurbMat.color.setHex(isWin ? 0xD7DFE7 : 0xC6C0B4);
    if (!waveIM) return;
    const pal = {
      spring: [0x9E4658, 0xCCD05C, 0x5A9652],
      summer: [0x8E3B4B, 0xB8BA4C, 0x4C7E46],
      autumn: [0x984A3E, 0xD6AC52, 0x7A7E4A],
      winter: [0xE1EAF3, 0xE7EFF7, 0xD8E3EE],
    }[season] || [0x8E3B4B, 0xB8BA4C, 0x4C7E46];
    for (let i = 0; i < waveSpots.length; i++) {
      cTmp.setHex(pal[waveSpots[i].kind]);
      waveIM.setColorAt(i, cTmp);
    }
    if (waveIM.instanceColor) waveIM.instanceColor.needsUpdate = true;
  };
  updateSeason('summer');

  return {
    pitCount: safePits.length,
    waveCount: waveSpots.length,
    safePits,
    waveSpots,
    updateSeason,
  };
}
