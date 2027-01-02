// 盐外 · v90 示范段光影、梧桐道与建筑材质精修核心（0 新增 WebGL 纹理，独立确定性采样不扰动主场景随机序列）
import * as THREE from 'three';

const { sin, cos, PI } = Math;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothStep = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function noise(i) {
  const v = sin(i * 37.31 + 4.17) * 15431.49;
  return v - Math.floor(v);
}

// 统一四时段（07:20 早读 / 12:05 午间 / 17:00 周五放学 / 20:10 晚自习）+ 天气 + 俯视远雾 + 低画质光色引擎
// 严格对齐规划书第 5 页试色基线：17:00 主光 #FFB36E、远暖近荫不整屏染橙、俯视全校自动恢复远雾；
// 确保太阳位置、天空光晕、平行光阴影与路面树影共用同一标准化方向 sunDir。
const _cTmp1 = new THREE.Color();
const _cTmp2 = new THREE.Color();
const _cZen = new THREE.Color();
const _cHor = new THREE.Color();
const _cSun = new THREE.Color();
const _cHemiSky = new THREE.Color();
const _cHemiGnd = new THREE.Color();
const _cFill = new THREE.Color();
const _cFog = new THREE.Color();
const _cCloud = new THREE.Color();
const _sunDir = new THREE.Vector3();

// 关键时刻表：[分钟, 天顶色, 地平/雾色, 主光色, 主光强, 半球天色, 半球地色, 半球强, 补光色, 补光强, 阴影强, 曝光, 近景雾近, 近景雾远]
const LIGHT_KEYS = [
  // 07:00–07:20 早读：树荫偏冷、路尽头微亮、白校服与白墙分离、远处清润不泛白
  [420, 0x5288C8, 0xC9DCEE, 0xFFEDD0, 1.56, 0xBED9F7, 0x8FA4AA, 0.72, 0x99BFE2, 0.31, 0.70, 1.06, 30, 228],
  [440, 0x568ED0, 0xCDDFEE, 0xFFF0D4, 1.66, 0xC4DFF9, 0x96ABB0, 0.76, 0xA2C6E6, 0.33, 0.72, 1.07, 32, 240],
  // 09:30 上午清亮过渡
  [570, 0x4A89D2, 0xD4E5F4, 0xFFF5E2, 1.72, 0xD2E8FF, 0xB8B19D, 0.86, 0xBBD7F6, 0.38, 0.68, 1.05, 36, 265],
  // 12:05 午间：收窄亮地和暗部反差，树下清晰辨认路缘、展板与脚下阴影
  [725, 0x4684CE, 0xD6E7F5, 0xFFF6E6, 1.60, 0xDAEBF9, 0xC5BCAA, 0.96, 0xC4DDF7, 0.44, 0.60, 1.04, 42, 285],
  // 15:00 午后过渡
  [900, 0x4C86CA, 0xDCE6EF, 0xFFF0D4, 1.76, 0xD1E4F8, 0xBCB098, 0.82, 0xB8D2F0, 0.36, 0.68, 1.07, 34, 250],
  // 17:00 周五放学：严格对齐第 5 页试色基线（主光 #FFB36E、半球 ×0.72 留阴凉、补光 ×0.64、曝光 1.12、远暖近荫不整屏染橙）
  [1020, 0x466CA3, 0xE8C8A6, 0xFFB36E, 2.16, 0xB4CDE6, 0x8F8E84, 0.59, 0x93B2D6, 0.22, 0.78, 1.12, 18, 152],
  // 18:15 暮色过渡
  [1095, 0x354B78, 0xD9A482, 0xFF9F5A, 1.38, 0x8EA6CC, 0x726C6E, 0.52, 0x7B98BF, 0.23, 0.62, 1.10, 24, 188],
  // 19:05 蓝调入夜
  [1145, 0x1D2B4C, 0x5B647F, 0xC59E88, 0.52, 0x5F76A2, 0x464B5E, 0.46, 0x627DA9, 0.22, 0.36, 1.07, 30, 235],
  // 20:10 晚自习：路灯下留暖色、远景压成蓝灰、树下最低亮度能看清行人
  [1210, 0x111C33, 0x24344E, 0x9BB8E2, 0.24, 0x536D9E, 0x3B455B, 0.48, 0x637FAE, 0.26, 0.22, 1.06, 36, 265],
  // 22:30 深夜熄灯
  [1350, 0x0C1426, 0x1A263C, 0x8AA6D4, 0.18, 0x445B88, 0x30384A, 0.42, 0x526C98, 0.22, 0.18, 1.04, 42, 290],
];

function sampleKeyTable(m) {
  const clamped = Math.max(LIGHT_KEYS[0][0], Math.min(LIGHT_KEYS[LIGHT_KEYS.length - 1][0], m));
  let i0 = 0;
  for (let i = 0; i < LIGHT_KEYS.length - 1; i++) {
    if (clamped >= LIGHT_KEYS[i][0] && clamped <= LIGHT_KEYS[i + 1][0]) {
      i0 = i;
      break;
    }
  }
  const a = LIGHT_KEYS[i0], b = LIGHT_KEYS[i0 + 1];
  const span = Math.max(1, b[0] - a[0]);
  const t = smoothStep(clamp01((clamped - a[0]) / span));
  _cZen.setHex(a[1]).lerp(_cTmp1.setHex(b[1]), t);
  _cHor.setHex(a[2]).lerp(_cTmp1.setHex(b[2]), t);
  _cSun.setHex(a[3]).lerp(_cTmp1.setHex(b[3]), t);
  _cHemiSky.setHex(a[5]).lerp(_cTmp1.setHex(b[5]), t);
  _cHemiGnd.setHex(a[6]).lerp(_cTmp1.setHex(b[6]), t);
  _cFill.setHex(a[8]).lerp(_cTmp1.setHex(b[8]), t);
  return {
    sunInt: lerp(a[4], b[4], t),
    hemiInt: lerp(a[7], b[7], t),
    fillInt: lerp(a[9], b[9], t),
    shadowInt: lerp(a[10], b[10], t),
    exposure: lerp(a[11], b[11], t),
    nearClose: lerp(a[12], b[12], t),
    farClose: lerp(a[13], b[13], t),
  };
}

export function computeCampusLighting({
  simMin = 600,
  weatherMode = 'sunny',
  isMobile = false,
  qualityMode = 'auto',
  camY = 12,
  lightningFlash = 0,
}) {
  const m = Math.max(420, Math.min(1350, simMin));
  const isRain = weatherMode === 'rain';
  const isSnow = weatherMode === 'snow';
  const isAutumn = weatherMode === 'autumn';
  const isBlossom = weatherMode === 'blossom';
  const isLow = qualityMode === 'low';

  const k = sampleKeyTable(m);
  const dusk = clamp01((m - 1095) / 70);
  const nightK = clamp01((m - 1145) / 60);
  const sunsetBand = smoothStep(clamp01((m - 945) / 75)) * (1 - smoothStep(clamp01((m - 1060) / 85)));
  const morningBand = (1 - smoothStep(clamp01((m - 440) / 85)));
  const golden = clamp01((morningBand * 0.42 + sunsetBand * 1.0) * (isRain ? 0 : isSnow ? 0.25 : 1));

  // 统一太阳运行轨迹：东升(早读低角) → 南中(午间高角) → 西斜(17:00 放学斜阳) → 夜间月光高角
  const sunK = clamp01((m - 435) / (1170 - 435));
  const azim = PI * (0.14 + sunK * 0.72);
  const sunRelX = cos(azim) * 180;
  const sunRelY = Math.max(26, sin(azim) * 168);
  const sunRelZ = lerp(88, 108, sin(sunK * PI));
  _sunDir.set(sunRelX, sunRelY, sunRelZ).normalize();

  // 季节与天气色相微调（保持统一天气语义，雨天减弱直射和远景对比、冬雪清冽防死白）
  if (isAutumn && nightK < 0.85) {
    const aw = 0.34 * (1 - nightK);
    _cHor.lerp(_cTmp1.setHex(0xEED9B5), aw);
    _cSun.lerp(_cTmp1.setHex(0xFFDFB0), aw * 0.65);
    _cHemiGnd.lerp(_cTmp1.setHex(0xC9B082), aw * 0.8);
  } else if (isBlossom && nightK < 0.85) {
    const bw = 0.26 * (1 - nightK);
    _cHor.lerp(_cTmp1.setHex(0xEDE4E2), bw);
    _cSun.lerp(_cTmp1.setHex(0xFFF3E8), bw * 0.6);
  } else if (isRain) {
    const rZen = _cTmp1.setHex(0x4C5E70).lerp(_cTmp2.setHex(0x111926), nightK);
    const rHor = _cTmp2.setHex(0x8FA1B0).lerp(_cTmp1.setHex(0x1B2638), nightK);
    _cZen.lerp(rZen, 0.82);
    _cHor.lerp(rHor, 0.84);
    _cSun.lerp(_cTmp1.setHex(0xC9D7E3), 0.76);
    _cHemiSky.lerp(_cTmp1.setHex(0x9FB2C2), 0.72 * (1 - nightK * 0.5));
    _cHemiGnd.lerp(_cTmp1.setHex(0x6D7982), 0.65 * (1 - nightK * 0.5));
    _cFill.lerp(_cTmp1.setHex(0x8EA3B5), 0.70);
  } else if (isSnow) {
    const sZen = _cTmp1.setHex(0x869FB6).lerp(_cTmp2.setHex(0x142034), nightK);
    const sHor = _cTmp2.setHex(0xD3E0EC).lerp(_cTmp1.setHex(0x1E2D45), nightK);
    _cZen.lerp(sZen, 0.76);
    _cHor.lerp(sHor, 0.78);
    _cSun.lerp(_cTmp1.setHex(0xEFF5FC), 0.68);
    _cHemiSky.lerp(_cTmp1.setHex(0xCEE0F0), 0.65 * (1 - nightK * 0.55));
    _cHemiGnd.lerp(_cTmp1.setHex(0xD4E2EE), 0.82 * (1 - nightK * 0.62));
    _cFill.lerp(_cTmp1.setHex(0xB8CDE0), 0.65);
  }

  if (lightningFlash > 0.01) {
    const fl = _cTmp1.setHex(0xDCE8F7);
    _cZen.lerp(fl, lightningFlash * 0.42);
    _cHor.lerp(fl, lightningFlash * 0.48);
  }

  // 俯视全校自动恢复远雾；近地镜头按时段提供通透空气纵深（17:00 放学约 18/152，俯视 camY>=24 平滑恢复至 210/585）
  const farView = smoothStep(clamp01((camY - 22) / 72));
  let fogNear, fogFar;
  if (isRain) {
    fogNear = lerp(26, 138, farView);
    fogFar = lerp(180, 445, farView);
  } else if (isSnow) {
    fogNear = lerp(34, 168, farView);
    fogFar = lerp(215, 485, farView);
  } else {
    fogNear = lerp(k.nearClose, 210, farView);
    fogFar = lerp(k.farClose, 585, farView);
  }
  _cFog.copy(_cHor);

  // 移动端无 PMREM IBL 环境反射，需按时段精准补偿半球光和补光（且不破坏 17:00 阴凉与 20:10 蓝灰层次）
  const mobileLift = (isMobile || isLow) ? lerp(0.46, 0.24, nightK) : 0;
  let sunIntensity = k.sunInt;
  let hemiIntensity = k.hemiInt + mobileLift;
  let fillIntensity = k.fillInt + ((isMobile || isLow) ? 0.16 : 0);
  let shadowIntensity = k.shadowInt;
  let exposure = k.exposure;

  if (isRain) {
    sunIntensity = sunIntensity * 0.32 + lightningFlash * 1.15;
    hemiIntensity = hemiIntensity * 0.92 + lightningFlash * 0.78;
    fillIntensity *= 0.88;
    shadowIntensity *= 0.28;
    exposure = lerp(1.04, 1.01, nightK);
  } else if (isSnow) {
    sunIntensity *= 0.68;
    hemiIntensity *= 1.04;
    fillIntensity *= 0.95;
    shadowIntensity *= 0.56;
    exposure = lerp(1.01, 1.03, nightK);
  } else if (sunsetBand > 0.05) {
    // 俯视全校时略微回补半球与雾，保持整体明快不闷
    hemiIntensity = lerp(hemiIntensity, hemiIntensity * 1.18, farView * sunsetBand);
    exposure = lerp(exposure, 1.09, farView * sunsetBand);
  }

  // 晚自习安全底线：树下最低亮度必须能看清行人
  if (nightK > 0.5) {
    hemiIntensity = Math.max(hemiIntensity, (isMobile || isLow) ? 0.66 : 0.46);
    fillIntensity = Math.max(fillIntensity, (isMobile || isLow) ? 0.36 : 0.24);
  }

  // 云层色与太阳光晕
  _cCloud.setHex(isRain ? 0x6D7C8A : 0xFFFFFF)
    .lerp(_cTmp1.setHex(0xFFD9AE), golden * 0.85)
    .lerp(_cTmp2.setHex(0x273752), nightK);

  const sunPower = (1 - nightK) * (isRain ? 0.12 : isSnow ? 0.38 : 0.98);
  const cloudAlpha = isRain ? (0.78 * (1 - nightK * 0.48)) : isSnow ? 0.62 : (0.42 * (1 - nightK * 0.76));
  const envIntensity = (0.52 - nightK * 0.38) * (isRain ? 0.76 : isSnow ? 0.90 : 1.0);

  return {
    sunDir: _sunDir,
    sunRelX,
    sunRelY,
    sunRelZ,
    zenith: _cZen,
    horizon: _cHor,
    fogColor: _cFog,
    fogNear,
    fogFar,
    sunColor: _cSun,
    sunIntensity,
    shadowIntensity,
    hemiSky: _cHemiSky,
    hemiGround: _cHemiGnd,
    hemiIntensity,
    fillColor: _cFill,
    fillIntensity,
    exposure,
    cloudColor: _cCloud,
    cloudAlpha,
    sunPower,
    envIntensity,
    dusk,
    nightK,
    golden,
    sunsetBand,
    morningBand,
    farView,
  };
}

// 示范段（中学部出口 → 梧桐大道 → 老校门）8 棵近景样树差异化配置表
// 精细调节分叉高度、冠幅、叶簇疏密透天光与涂白高度档位（0=标准0.36, 1=中等0.29, 2=高干低涂0.22）
// 严守：不删除任何真实校园树木、树枝绝不穿门牌与横幅
export const DEMO_PLANE_SPECS = [
  { x: 12.8, z: 63.0,  th: 3.36, r: 2.38, wwTier: 0, rotOffset: 0.18, canopyGap: 0.14, upperLift: 0.28 },
  { x: 22.8, z: 64.5,  th: 3.82, r: 2.66, wwTier: 2, rotOffset: -0.22, canopyGap: 0.18, upperLift: 0.42 },
  { x: 12.8, z: 68.4,  th: 3.96, r: 2.58, wwTier: 1, rotOffset: 0.25, canopyGap: 0.22, upperLift: 0.36 },
  { x: 22.8, z: 69.9,  th: 3.48, r: 2.44, wwTier: 0, rotOffset: -0.14, canopyGap: 0.16, upperLift: 0.20 },
  { x: 12.8, z: 73.8,  th: 3.62, r: 2.74, wwTier: 2, rotOffset: 0.11, canopyGap: 0.20, upperLift: 0.44 },
  { x: 12.8, z: 79.2,  th: 4.08, r: 2.62, wwTier: 1, rotOffset: -0.19, canopyGap: 0.24, upperLift: 0.50 },
  { x: 12.8, z: 84.6,  th: 3.74, r: 2.34, wwTier: 0, rotOffset: 0.48, canopyGap: 0.28, upperLift: 0.62 }, // 横幅旁特别留净空
  { x: 12.8, z: 95.4,  th: 3.55, r: 2.52, wwTier: 1, rotOffset: -0.12, canopyGap: 0.19, upperLift: 0.34 },
];

export function matchDemoPlaneSpec(x, z) {
  for (let i = 0; i < DEMO_PLANE_SPECS.length; i++) {
    const s = DEMO_PLANE_SPECS[i];
    if (Math.abs(s.x - x) < 0.8 && Math.abs(s.z - z) < 1.2) return { index: i, spec: s };
  }
  return null;
}

// 叶团主体和边缘的叶片合为一个网格。保留旧球状几何给低矮草丛和雪帽。
export function makeCrown(detailed) {
  const shell = new THREE.SphereGeometry(1, detailed ? 13 : 10, detailed ? 9 : 7);
  const { position, uv } = shell.attributes;
  const xyz = [], coords = [], colors = [], indices = Array.from(shell.index.array);
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const normals = [];
  function radius(x, y, z) {
    return 0.95 + 0.15 * sin(6 * x + 4 * y) * cos(5 * z - 3 * y)
      + 0.095 * sin(8 * z - 5 * x) * cos(7 * y + 3 * x) + 0.052 * sin(11 * x - 7 * y + 5 * z);
  }
  function point(p, n, tone, u, vCoord) {
    xyz.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    const h = Math.min(1, Math.max(0, p.y * 0.5 + 0.5));
    // 顶部暖亮受光、底腹冷青荫微 AO，让树冠有层次不糊成一团绿
    colors.push((0.55 + 0.82 * h) * tone, (0.74 + 0.50 * h) * tone, (0.73 + 0.16 * h) * tone);
    coords.push(u, vCoord);
  }
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const { x, y, z } = v, r = radius(x, y, z);
    const n = new THREE.Vector3(x + 0.18 * sin(13 * z), y + 0.17 * cos(9 * x), z + 0.18 * sin(12 * y)).normalize();
    point(v.multiplyScalar(r), n, 0.87 + (r - 0.86) * 1.14, uv.getX(i), uv.getY(i));
  }
  const side = new THREE.Vector3(), tangent = new THREE.Vector3();
  const count = detailed ? 78 : 18;
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963, y = (i + 0.5) * 2 / count - 1, r = Math.sqrt(1 - y * y);
    const axis = v.set(r * cos(a), y, r * sin(a));
    // 留出自然枝间透天光的小间隙（按确定性噪声稀疏 18% 边缘碎叶）
    if (detailed && noise(i * 3.7 + 1.1) < 0.18) continue;
    const root = axis.clone().multiplyScalar(radius(axis.x, axis.y, axis.z) * 0.90);
    side.crossVectors(axis, up).normalize();
    tangent.crossVectors(side, axis);
    for (let j = -1; j <= 1; j++) {
      const dir = axis.clone().addScaledVector(side, j * 0.74).addScaledVector(tangent, noise(i + j * 22) - 0.35).normalize();
      const n = dir.clone().addScaledVector(up, 0.52).normalize();
      const length = 0.17 + noise(i * 5 + j) * 0.085;
      const mid = root.clone().addScaledVector(dir, length * 0.56);
      const tone = 1.04 + noise(i * 4 + j) * 0.52;
      const start = xyz.length / 3;
      point(root, n, 0.72, 0.5, 0.2);
      point(mid.clone().addScaledVector(side, -0.066), n, tone, 0.38, 0.35);
      point(root.clone().addScaledVector(dir, length), n, tone * 1.14, 0.5, 0.5);
      point(mid.clone().addScaledVector(side, 0.066), n, tone, 0.62, 0.35);
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  shell.setIndex(indices);
  for (const [name, data, size] of [['position', xyz, 3], ['normal', normals, 3], ['color', colors, 3], ['uv', coords, 2]]) {
    shell.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
  }
  return shell;
}

// 梧桐树高枝从两侧伸向道路上方。以树干为原点，不动地面树池或通行边界。
export function makeBoughs() {
  const pos = [], col = [], idx = [];
  const tube = (a, b, base, tip) => {
    const dir = b.clone().sub(a).normalize();
    const u = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize();
    const v = new THREE.Vector3().crossVectors(dir, u);
    const k = pos.length / 3;
    for (let j = 0; j < 6; j++) {
      const side = u.clone().multiplyScalar(cos(j * PI / 3)).addScaledVector(v, sin(j * PI / 3));
      for (const p of [a.clone().addScaledVector(side, base), b.clone().addScaledVector(side, tip)]) {
        pos.push(p.x, p.y, p.z); col.push(0.24, 0.168, 0.106);
      }
      const l = k + j * 2, m = k + (j + 1) % 6 * 2;
      idx.push(l, m, m + 1, l, m + 1, l + 1);
    }
  };
  const P = (...p) => new THREE.Vector3(...p);
  // v95：主枝起点上收嵌入主干分叉点(y=2.78)、管径柔收，彻底杜绝从栏杆侧裸露粗木棍穿帮
  const joint = P(0.76, 4.18, 0.10), bend = P(1.72, 4.96, 0.16);
  tube(P(0, 2.78, 0), joint, 0.125, 0.095);
  tube(joint, bend, 0.098, 0.072);
  tube(joint, P(1.16, 5.44, -0.88), 0.078, 0.032);
  tube(bend, P(2.76, 5.82, -0.24), 0.070, 0.026);
  tube(bend, P(2.24, 5.74, 0.86), 0.060, 0.022);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

// 梧桐大道与示范段路面着色（0 新增 WebGL 纹理）：
// 1. 严格跟随统一太阳方向 sunDir 投影斑驳树影（静止无抖动、转身绝不随镜头滑移）；
// 2. 路缘排水浅沟克制旧痕（实拍位置在道路两侧边缘，俯瞰无大块重复花纹）；
// 3. 20:10 晚自习路灯下柔和暖色光池；
// 4. 雨天仅在低洼排水边产生克制水洼微反光（切回晴天 100% 归零）。
export function avenueSurface(material) {
  const state = new THREE.Vector4(); // x: sunOffX, y: sunPatchStrength, z: lampNightStrength, w: windPhase
  const env = new THREE.Vector4(0, 0, 0, 0); // x: sunOffZ, y: rainWet, z: goldenWarm, w: overcast
  const skyCol = new THREE.Color(0x98AAB8);
  material.customProgramCacheKey = () => 'yw-avenue-90';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.ywDay = { value: state };
    shader.uniforms.ywEnv = { value: env };
    shader.uniforms.ywWetSky = { value: skyCol };
    shader.vertexShader = 'varying vec2 ywRoad;\nvarying vec3 ywWorldP;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n ywRoad = position.xz * vec2(6.4, 56.0) + vec2(17.5, 72.0);\n ywWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
    shader.fragmentShader = `
      uniform vec4 ywDay;
      uniform vec4 ywEnv;
      uniform vec3 ywWetSky;
      varying vec2 ywRoad;
      varying vec3 ywWorldP;
      float leafHash(vec2 p){
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float leafNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(leafHash(i), leafHash(i + vec2(1, 0)), f.x),
                   mix(leafHash(i + vec2(0, 1)), leafHash(i + 1.), f.x), f.y);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 xy = ywRoad;
      // 道路左右边界距离（路面宽 6.4，中心 x=17.5，边沿距中心 3.2）
      float edgeDist = abs(xy.x - 17.5);
      float gutterBand = smoothstep(2.48, 3.12, edgeDist);
      float gutterNoise = leafNoise(xy * vec2(1.4, 0.52));
      // 路缘与排水浅沟克制旧痕（仅在近边带出现，俯瞰柔和不显大块污渍）
      float wear = gutterBand * (0.065 + 0.055 * gutterNoise);
      // 伸缩缝细线（每 6.2m 一道，低对比自然水泥路特征）
      float seam = 1.0 - smoothstep(0.015, 0.048, abs(fract(xy.y / 6.2) - 0.5));
      outgoingLight *= (1.0 - wear - seam * 0.045);

      // 梧桐树冠覆盖段（按树冠密度控制明暗：示范段 z=57..102 树荫最连续，随太阳方向投影不随镜头滑动）
      float underTrees = smoothstep(56.5, 65.5, xy.y) * (1.0 - smoothstep(95.0, 102.5, xy.y));
      // 树冠密度沿路微微起伏，呼应 6-8 棵示范样树的疏密差异
      float canopyDensity = 0.78 + 0.22 * sin(xy.y * 0.58 + 0.6) * cos(xy.x * 0.42);
      vec2 samplePt = xy + vec2(ywDay.x, ywEnv.x);
      samplePt.x += 0.022 * sin(ywDay.w + xy.y * 1.9);
      float canopy = 0.44 * leafNoise(samplePt * 0.82) + 0.32 * leafNoise(samplePt * 3.1) + 0.24 * leafNoise(samplePt * 8.2);
      float aa = min(0.22, length(fwidth(samplePt)) * 0.38);
      float sunPatch = smoothstep(0.51 - aa, 0.63 + aa, canopy);
      // 树荫偏冷青、漏光斑点随夕阳(ywEnv.z)自然带微暖金，绝不把阴凉区一起染橙
      vec3 shadeTint = mix(vec3(0.58, 0.66, 0.72), vec3(0.55, 0.62, 0.70), ywEnv.z);
      vec3 litTint = mix(vec3(1.24, 1.19, 1.08), vec3(1.36, 1.16, 0.92), ywEnv.z);
      vec3 tint = mix(shadeTint, litTint, sunPatch);
      outgoingLight *= mix(vec3(1.0), tint, underTrees * canopyDensity * ywDay.y);

      // 雨天低洼排水边微弱水洼反光（仅雨天 ywEnv.y > 0，且严格限定在路缘低洼微凹处，晴天 0 残留）
      if (ywEnv.y > 0.01) {
        float puddleMask = smoothstep(0.58, 0.78, leafNoise(xy * vec2(0.55, 0.32) + vec2(3.1, 1.7)));
        float lowZone = clamp(gutterBand * 1.15 + puddleMask * 0.35, 0.0, 1.0) * puddleMask;
        vec3 vDir = normalize(cameraPosition - ywWorldP);
        float fres = pow(1.0 - clamp(vDir.y, 0.0, 1.0), 2.4);
        outgoingLight *= (1.0 - 0.14 * ywEnv.y * (0.4 + 0.6 * lowZone));
        outgoingLight = mix(outgoingLight, ywWetSky * 0.92, lowZone * (0.16 + 0.36 * fres) * ywEnv.y);
      }

      // 晚自习路灯下柔和暖光池（压暗远景蓝灰的同时照亮林荫道行人）
      float lampZ = mod(xy.y + 4.0, 8.0) - 4.0;
      vec2 lampDist = vec2(3.15 - abs(xy.x - 17.5), lampZ);
      outgoingLight += vec3(0.185, 0.108, 0.044) * exp(-dot(lampDist, lampDist) * 0.14) * underTrees * ywDay.z;
      #include <opaque_fragment>`);
  };
  return { state, env, skyCol };
}

// 女生公寓红砖内院程序化错缝红砖材质（0 新增 WebGL 纹理，行走视角可辨砖缝与微色差，俯瞰柔和不显大块重复花纹）
export function applyRedBrickYardShader(material) {
  material.customProgramCacheKey = () => 'yw-redbrick-yard-90';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 ywBrickPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n ywBrickPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
    );
    shader.fragmentShader = `
      varying vec3 ywBrickPos;
      float brickHash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 bp = ywBrickPos.xz * vec2(3.6, 7.2);
      float rowId = floor(bp.y);
      bp.x += mod(rowId, 2.0) * 0.5;
      vec2 cell = floor(bp);
      vec2 f = fract(bp);
      vec2 fw = max(fwidth(bp), vec2(0.002));
      float detailFade = 1.0 - smoothstep(0.18, 0.65, max(fw.x, fw.y));
      float h = brickHash(cell);
      // 单块陶红砖微妙烧结色差
      vec3 tone = mix(vec3(0.91, 0.86, 0.83), vec3(1.07, 1.01, 0.96), h);
      diffuseColor.rgb *= mix(vec3(1.0), tone, detailFade * 0.85);
      // 浅灰暖色勾缝（细而清晰，远景自动淡出防摩尔纹）
      float mx = 1.0 - smoothstep(0.04, 0.08 + fw.x * 0.6, min(f.x, 1.0 - f.x));
      float my = 1.0 - smoothstep(0.05, 0.10 + fw.y * 0.6, min(f.y, 1.0 - f.y));
      float mortar = max(mx, my) * detailFade;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.72, 0.67), mortar * 0.52);
    `);
  };
  return material;
}

// 近景建筑墙体与窗玻璃：
// 1. 墙根与台阶边依世界坐标叠加极克制的非重复自然旧痕（绝不给每栋楼叠同一张污渍）；
// 2. 窗内灯光随晚自习与熄灯作息自然点亮。
export function dressFacades(wall, glass) {
  const light = new THREE.Vector3();
  wall.customProgramCacheKey = () => 'yw-masonry-90';
  wall.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 ywWall;\nvarying vec3 ywWallWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n ywWall = (instanceMatrix * vec4(position, 1.)).xyz;\n ywWallWorld = (modelMatrix * vec4(ywWall, 1.)).xyz;'
    );
    shader.fragmentShader = `
      varying vec3 ywWall;
      varying vec3 ywWallWorld;
      float wallHash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float wallNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(wallHash(i), wallHash(i + vec2(1, 0)), f.x),
                   mix(wallHash(i + vec2(0, 1)), wallHash(i + 1.), f.x), f.y);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      // 墙根微湿润旧痕：按世界坐标唯一相位打散，每栋楼位置/强弱均不同，且仅压在近地 1.1m 内，俯瞰不显脏
      float baseMask = 1.0 - smoothstep(0.18, 1.25, ywWall.y);
      float wPat = wallNoise(vec2(ywWallWorld.x * 0.27 + ywWallWorld.z * 0.21, ywWall.y * 1.6));
      float plinthWear = baseMask * (0.06 + 0.09 * smoothstep(0.35, 0.85, wPat));
      float heightFade = smoothstep(0.6, 8.5, ywWall.y);
      diffuseColor.rgb *= mix(vec3(0.75, 0.78, 0.76), vec3(0.99, 0.985, 0.945), heightFade);
      diffuseColor.rgb *= (1.0 - plinthWear);
      vec2 tile = vec2(ywWall.x + ywWall.z, ywWall.y) * vec2(3.5, 7.);
      vec2 fw = max(fwidth(tile), vec2(0.001));
      vec2 mortar = 1. - smoothstep(vec2(0.012), 0.03 + fw * 0.5, abs(fract(tile) - 0.5));
      float detail = max(mortar.x, mortar.y) * (1. - smoothstep(0.12, 0.55, max(fw.x, fw.y)));
      diffuseColor.rgb *= 1. - 0.14 * detail;`);
  };
  glass.customProgramCacheKey = () => 'yw-classroom-90';
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.ywHours = { value: light };
    shader.vertexShader = 'varying vec4 ywWindow;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 center = instanceMatrix[3].xyz;
      vec3 room = floor(center / vec3(4.8, 3.2, 4.8));
      float id = fract(sin(dot(room, vec3(13.73, 87.19, 24.37))) * 431.71);
      float sash = length(instanceMatrix[0].xyz) > length(instanceMatrix[2].xyz) ? position.x : position.z;
      ywWindow = vec4(sash + .5, position.y + .5, id, center.y);`);
    shader.fragmentShader = 'uniform vec3 ywHours; varying vec4 ywWindow;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float id = ywWindow.z;
      float curtain = (1. - smoothstep(.03, .084, abs(ywWindow.x - .5) - .21)) * step(.68, id);
      float topGlow = smoothstep(.2, .88, ywWindow.y);
      diffuseColor.rgb *= (.66 + .28 * id + .32 * topGlow) * mix(.85, 1.05, smoothstep(1., 16., ywWindow.w));
      diffuseColor.rgb += vec3(.046, .061, .065) * topGlow * ywHours.x;
      diffuseColor.rgb += vec3(.036, .031, .021) * curtain * ywHours.x;
      float lit = smoothstep(.21, .28, id) * ywHours.y;
      float line = smoothstep(.72, .79, ywWindow.y) * (1. - smoothstep(.81, .88, ywWindow.y));
      vec3 lamp = mix(vec3(1., .46, .14), vec3(1., .73, .38), id);
      totalEmissiveRadiance = lamp * (.18 + .38 * topGlow + .30 * line) * lit + vec3(.015, .023, .036) * ywHours.z;`);
  };
  return light;
}
