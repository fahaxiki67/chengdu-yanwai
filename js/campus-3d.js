// 成都盐外 · 3D 双年代校园核心引擎模块（v98 电影级听觉声景 × 空气光影氛围 × 室内光影与可弹钢琴升级）
// 100% 完整保留原有 3D 建筑、21 组 GLB LOD、双年代、校门独立切换、四季天气、漫步、小卖部、童年奇遇、小地图、明信片与声景。
import * as THREE from 'three';
import {
  buildRealismLeafTextureV94,
  buildRealismCanopyGeoV94,
  buildOrganicShrubGeoV95,
  installCampusRealismV94,
} from './realism-v94.js?v=96';
import { createCampusAtmosphereV98 } from './atmosphere-v98.js?v=98';
import { runStaticCampusBatcher } from './static-batcher-v95.js?v=95';
import { schoolDay, breakAt, prepareWalker, posePupil, pullCase, createDismissalDemo } from './school-day.js?v=92';
import {
  makeCrown,
  makeBoughs,
  avenueSurface,
  computeCampusLighting,
  DEMO_PLANE_SPECS,
  matchDemoPlaneSpec,
  applyRedBrickYardShader,
} from './campus-light.js?v=95';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { installBuildingLOD } from './building-lod.js?v=95';
import {
  BODY_TIERS,
  makePerson as makeSculptPerson,
  makeFootShadow,
  poseWalk,
  poseGuide,
  poseStaffIdle,
  guideProxy,
  makeCrowdSmoothGeos,
} from './people.js?v=92';
import { hitTestMinimapPoi, hitTestMinimapMemoryPin, renderCampusMinimap, isSatMinimapReady } from './minimap.js?v=92';
import {
  createBranchedTrunkGeometry,
  buildSurroundings,
  buildCampusTreePitsAndWaves,
} from './surroundings.js?v=96';
import { YanwaiMemoryMoments, MOMENT_DEFS, VALID_MOMENT_IDS } from './memory-moments.js?v=83';
import { YanwaiMemoryRoutesController } from './memory-routes.js?v=92';
import { VALID_MEMORY_ROUTE_IDS } from './memory-route-data.js?v=92';
import { findNearbyOutdoorEntrance, INTERIOR_LIST, getInteriorConfig } from './interior-data.js?v=98';
import {
  loadVerifiedCampusMemories,
  buildMemoryMapPins,
  openMemorySpotModal,
} from './memory-map.js?v=92';
import {
  UNIFIED_LANDMARKS,
  CLASSIC_MEMORIES,
  getPhotosForUnifiedLandmark,
} from './photo-meta.js?v=91';
import { safeGet, safeSet, safeGetJSON, safeSetJSON } from './safe-storage.js?v=93';
import { ensureWenKaiFont } from './font-loader.js?v=93';

// 轻量几何/坐标常量内联，避免首屏静态导入 parkour / campus-shop / kinder-garden / childhood 等非首屏玩法模块
const KINDER_GARDEN_COLLIDER = [2.55, 5.15, -85.75, -80.85, 'old'];
const PARKOUR_TOTAL_ITEMS = 18;
const CORE_PARKOUR_ROADS = [
  { id: 'road_east_axis', width: 5.4, points: [[19.0, 108.0], [17.5, 86.0], [17.5, 62.0], [21.8, 42.0], [21.8, 12.0], [21.8, -18.0], [21.8, -42.0]] },
  { id: 'road_middle_plaza', width: 5.0, points: [[-15.5, 43.8], [0.0, 43.8], [17.5, 43.8]] },
  { id: 'road_track_east', width: 4.8, points: [[13.6, 26.0], [13.6, 6.0], [13.6, -14.0], [13.6, -24.0]] },
  { id: 'road_track_west', width: 4.8, points: [[-13.6, 24.0], [-13.6, 4.0], [-13.6, -16.0], [-13.6, -24.0]] },
  { id: 'road_west_avenue', width: 4.0, points: [[-21.2, -10.5], [-21.2, -24.0], [-21.2, -37.5]] },
  { id: 'road_north_court', width: 4.6, points: [[-19.0, -49.5], [-4.0, -49.5], [10.0, -49.5], [19.5, -49.5]] },
  { id: 'road_canteen_north', width: 4.6, points: [[-25.5, -48.5], [-25.5, -62.0], [-25.5, -73.5], [-10.0, -73.5], [5.5, -68.5]] },
  { id: 'road_south_plaza', width: 5.2, points: [[6.0, 108.5], [19.0, 108.5], [27.5, 106.0], [25.0, 88.0], [18.5, 82.0]] },
];
const SHOP_LOCATIONS_LITE = {
  old: { name: '昔日校园小卖部', shortName: '小卖部', subtitle: '北双柱走廊旁朝向男生宿舍 · 课间解馋与冰棍冷饮', centerX: -29.4, centerZ: -50.6, standX: -29.40, standZ: -55.00, standYaw: 0.0, interactRadius: 7.6 },
  new: { name: '后勤服务部 · 校园小卖部', shortName: '小卖部', subtitle: '下沉图书馆北侧 · 课间零食饮品与文具补给', centerX: -34.0, centerZ: -42.4, standX: -33.40, standZ: -47.25, standYaw: 0.0, interactRadius: 7.6 },
};
const CHILDHOOD_STORAGE_KEY = 'yanwai_childhood_mascots_v1';

export function mountCampus3D(ctx) {
  const {
    $, esc, getPhotos, ensurePhotosLoaded, IS_MOBILE, canvas, pinsLayer, book,
    campusAudio, openDrawer, openLightbox, openSiteContribute,
    showView, showWebglFallbackUI, setResizeCampus3D,
    isInitialCampusEntry = true, onReady = null,
  } = ctx;
  async function openDrawerAsync(title, filterFn, metaFn) {
    if ((!getPhotos() || !getPhotos().length) && typeof ensurePhotosLoaded === 'function') {
      await ensurePhotosLoaded().catch(() => false);
    }
    const list = typeof filterFn === 'function' ? filterFn() : (filterFn || []);
    const meta = typeof metaFn === 'function' ? metaFn(list) : (metaFn || `共 ${list.length} 张实拍照片，点击可放大`);
    openDrawer(title, list, meta);
  }
let renderer = null;
try {
  const testGl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!testGl) throw new Error('WebGL context unavailable');
  window.__yanwaiRendererCount = (window.__yanwaiRendererCount || 0) + 1;
  renderer = new THREE.WebGLRenderer({ canvas, context: testGl, antialias: !IS_MOBILE || (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
} catch (err) {
  showWebglFallbackUI(err);
  return;
}
const waterReflectMats = [];
const QUALITY_LEVELS = ['auto', 'low', 'medium', 'high'];
const QUALITY_LABELS = { auto: '画质：自动', low: '画质：流畅', medium: '画质：标准', high: '画质：高清' };
let qualityMode = safeGet('yanwai-quality', 'auto') || 'auto';
if (!QUALITY_LEVELS.includes(qualityMode)) qualityMode = 'auto';

// v93 四档动态画质自适应状态机（仅 auto 档生效，手动锁定 low/medium/high 严格尊重锁定不擅自切档）
// autoTier: 0 = 标准全效, 1 = 中度降载（远人群隔帧/倒影降频/像素比降档）, 2 = 流畅保底（远人群每4帧/停实时倒影/像素比1.0）
const dynamicQuality = {
  tier: 0,
  locked: qualityMode !== 'auto',
  emaFps: 55,
  lowFrames: 0,
  highFrames: 0,
  lastChangeMs: 0,
  frameCounter: 0,
  farPeopleSkip: 1,
  reflInterval: IS_MOBILE ? 4 : 2,
  shadowInterval: IS_MOBILE ? 8 : 3,
  appliedPr: 1,
};

function computeEffectiveQualityParams() {
  const dpr = window.devicePixelRatio || 1;
  if (qualityMode === 'low') {
    return {
      pr: 1.0,
      shadowEnabled: false,
      useLiveRefl: 0.0,
      farPeopleSkip: 4,
      reflInterval: 16,
      shadowInterval: 16,
    };
  }
  if (qualityMode === 'medium') {
    return {
      pr: Math.min(dpr, 1.35),
      shadowEnabled: true,
      useLiveRefl: 1.0,
      farPeopleSkip: 2,
      reflInterval: IS_MOBILE ? 6 : 3,
      shadowInterval: IS_MOBILE ? 10 : 4,
    };
  }
  if (qualityMode === 'high') {
    return {
      pr: Math.min(dpr, 2.0),
      shadowEnabled: true,
      useLiveRefl: 1.0,
      farPeopleSkip: 1,
      reflInterval: 2,
      shadowInterval: 2,
    };
  }
  // auto 档：按 autoTier 阶梯调节远处人群更新频次、倒影刷新频率与 pixelRatio
  if (dynamicQuality.tier >= 2) {
    return {
      pr: 1.0,
      shadowEnabled: !IS_MOBILE,
      useLiveRefl: 0.0,
      farPeopleSkip: 4,
      reflInterval: 16,
      shadowInterval: 16,
    };
  }
  if (dynamicQuality.tier === 1) {
    return {
      pr: Math.min(dpr, IS_MOBILE ? 1.15 : 1.45),
      shadowEnabled: true,
      useLiveRefl: 1.0,
      farPeopleSkip: 2,
      reflInterval: IS_MOBILE ? 8 : 4,
      shadowInterval: IS_MOBILE ? 12 : 6,
    };
  }
  return {
    pr: Math.min(dpr, IS_MOBILE ? 1.4 : 1.85),
    shadowEnabled: true,
    useLiveRefl: 1.0,
    farPeopleSkip: 1,
    reflInterval: IS_MOBILE ? 4 : 2,
    shadowInterval: IS_MOBILE ? 8 : 3,
  };
}

function syncRendererQualityParams() {
  const eff = computeEffectiveQualityParams();
  dynamicQuality.farPeopleSkip = eff.farPeopleSkip;
  dynamicQuality.reflInterval = eff.reflInterval;
  dynamicQuality.shadowInterval = eff.shadowInterval;
  dynamicQuality.appliedPr = Number(eff.pr.toFixed(3));
  renderer.setPixelRatio(eff.pr);
  renderer.shadowMap.enabled = eff.shadowEnabled;
  renderer.shadowMap.needsUpdate = true;
  for (let i = 0; i < waterReflectMats.length; i++) {
    if (waterReflectMats[i].uniforms.uUseRefl) waterReflectMats[i].uniforms.uUseRefl.value = eff.useLiveRefl;
  }
}

function stepDynamicQuality(dtSec, nowMs = performance.now(), ignoreCooldown = false) {
  dynamicQuality.frameCounter += 1;
  if (qualityMode !== 'auto') {
    dynamicQuality.locked = true;
    return;
  }
  dynamicQuality.locked = false;
  if (!Number.isFinite(dtSec) || dtSec <= 0.002 || dtSec > 0.45) return;
  const instFps = Math.min(120, 1 / dtSec);
  dynamicQuality.emaFps = dynamicQuality.emaFps * 0.88 + instFps * 0.12;
  if (dynamicQuality.emaFps < 26) {
    dynamicQuality.lowFrames += 1;
    dynamicQuality.highFrames = 0;
  } else if (dynamicQuality.emaFps >= 42) {
    dynamicQuality.highFrames += 1;
    dynamicQuality.lowFrames = 0;
  } else {
    dynamicQuality.lowFrames = Math.max(0, dynamicQuality.lowFrames - 1);
    dynamicQuality.highFrames = Math.max(0, dynamicQuality.highFrames - 1);
  }
  const cooled = ignoreCooldown || (nowMs - dynamicQuality.lastChangeMs >= 1600);
  if (cooled && dynamicQuality.lowFrames >= 24 && dynamicQuality.tier < 2) {
    dynamicQuality.tier += 1;
    dynamicQuality.lowFrames = 0;
    dynamicQuality.highFrames = 0;
    dynamicQuality.lastChangeMs = nowMs;
    syncRendererQualityParams();
  } else if ((ignoreCooldown || nowMs - dynamicQuality.lastChangeMs >= 3200) && dynamicQuality.highFrames >= 60 && dynamicQuality.tier > 0) {
    dynamicQuality.tier -= 1;
    dynamicQuality.highFrames = 0;
    dynamicQuality.lowFrames = 0;
    dynamicQuality.lastChangeMs = nowMs;
    syncRendererQualityParams();
  }
}

function applyQualityPreset(mode) {
  qualityMode = QUALITY_LEVELS.includes(mode) ? mode : 'auto';
  safeSet('yanwai-quality', qualityMode);
  dynamicQuality.locked = qualityMode !== 'auto';
  dynamicQuality.tier = 0;
  dynamicQuality.lowFrames = 0;
  dynamicQuality.highFrames = 0;
  dynamicQuality.lastChangeMs = performance.now();
  syncRendererQualityParams();
  const qb = $('#qualityBtn');
  if (qb) qb.textContent = QUALITY_LABELS[qualityMode];
}
applyQualityPreset(qualityMode);
if ($('#qualityBtn')) {
  $('#qualityBtn').addEventListener('click', () => {
    const next = QUALITY_LEVELS[(QUALITY_LEVELS.indexOf(qualityMode) + 1) % QUALITY_LEVELS.length];
    applyQualityPreset(next);
  });
}
renderer.shadowMap.type = IS_MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
let shadowFrameTick = 0;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  window.__yanwaiContextLost = true;
}, false);
canvas.addEventListener('webglcontextrestored', () => {
  window.__yanwaiContextLost = false;
  renderer.shadowMap.needsUpdate = true;
  if (typeof window.__yanwaiSyncRenderLoop === 'function') window.__yanwaiSyncRenderLoop();
}, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xDCEAF6);
scene.fog = new THREE.Fog(0xDCEAF6, 260, 680);

// 轻量级实时 IBL 环境反射贴图（桌面端生成；手机端跳过 HDR CubeMap 省显存，由明快天光半球补齐通透度！）
if (!IS_MOBILE) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSc = new THREE.Scene();
  const envDome = new THREE.Mesh(
    new THREE.SphereGeometry(40, 16, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = clamp(vP.y, -1.0, 1.0);
          vec3 sky = mix(vec3(0.92, 0.94, 0.98), vec3(0.30, 0.56, 0.88), pow(max(h, 0.0), 0.60));
          float horizWarm = exp(-abs(h) * 8.0) * 0.14;
          sky += vec3(1.0, 0.90, 0.74) * horizWarm;
          vec3 gnd = mix(vec3(0.80, 0.76, 0.68), vec3(0.42, 0.44, 0.39), clamp(-h * 1.5, 0.0, 1.0));
          vec3 col = h >= 0.0 ? sky : gnd;
          float sun = pow(max(dot(vP, normalize(vec3(0.55, 0.62, 0.42))), 0.0), 22.0);
          col += vec3(1.22, 1.02, 0.80) * sun * 1.05;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  envSc.add(envDome);
  const envRT = pmrem.fromScene(envSc, 0.04);
  scene.environment = envRT.texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.78;
  envDome.geometry.dispose();
  envDome.material.dispose();
  pmrem.dispose();
}

// 电影级着色器动态天空穹顶（天顶→地平线大气渐变 + 太阳米氏光晕 + 漂浮柔云，完整联动昼夜与四季五态）
const skyUniforms = {
  uZenith: { value: new THREE.Color(0x4E8ED4) },
  uHorizon: { value: new THREE.Color(0xDAEAF6) },
  uGround: { value: new THREE.Color(0xDCD6CA) },
  uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.42).normalize() },
  uSunCol: { value: new THREE.Color(0xFFF3D4) },
  uSunPower: { value: 1.0 },
  uCloudAlpha: { value: 0.42 },
  uCloudTint: { value: new THREE.Color(0xFFFFFF) },
  uTime: { value: 0 },
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(560, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunCol, uCloudTint;
      uniform float uSunPower, uCloudAlpha, uTime;
      varying vec3 vDir;
      float hash21(vec2 p){
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for(int i = 0; i < 4; i++){
          v += a * vnoise(p);
          p = rot * p * 2.05 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col;
        if (h >= 0.0) {
          float t = pow(clamp(h, 0.0, 1.0), 0.56);
          col = mix(uHorizon, uZenith, t);
          vec3 sDir = normalize(uSunDir);
          float sDot = max(dot(d, sDir), 0.0);
          // 太阳方位地平线大气暖散射光带（晴日轻柔、清晨/黄昏泛出绝美暖霞）
          float horizBand = exp(-h * 5.8) * pow(sDot, 2.2) * 0.34 * uSunPower;
          float halo = pow(sDot, 7.0) * 0.24 + pow(sDot, 42.0) * 0.44;
          float disc = smoothstep(0.9983, 0.9994, sDot) * 1.25;
          col += uSunCol * (horizBand + halo + disc) * uSunPower;
          if (uCloudAlpha > 0.01 && h > 0.02) {
            vec2 uv = d.xz / (h + 0.19) * 0.82 + vec2(uTime * 0.011, uTime * 0.0045);
            float n = fbm(uv);
            float nHigh = fbm(uv * 1.95 - vec2(uTime * 0.006, 0.003));
            float horizonFade = smoothstep(0.02, 0.20, h);
            float cMask = smoothstep(0.45, 0.77, n) * horizonFade * uCloudAlpha;
            float cirrus = smoothstep(0.56, 0.84, nHigh) * horizonFade * uCloudAlpha * 0.32;
            // 云底微阴 + 朝向太阳的云边银/金边透光（Silver Lining）
            float edge = smoothstep(0.42, 0.56, n) * (1.0 - smoothstep(0.58, 0.80, n));
            float silver = edge * pow(sDot, 4.0) * 0.65 * uSunPower;
            float shade = mix(0.84, 1.08, smoothstep(0.44, 0.78, n));
            vec3 cBottom = mix(uCloudTint * 0.86, uZenith * 0.65 + uCloudTint * 0.35, 0.22);
            vec3 cCol = mix(cBottom, uCloudTint * shade, smoothstep(0.46, 0.72, n)) + uSunCol * silver;
            col = mix(col, cCol, clamp(cMask, 0.0, 0.84));
            col = mix(col, uCloudTint * 1.04 + uSunCol * 0.08 * uSunPower, clamp(cirrus, 0.0, 0.32));
          }
        } else {
          col = mix(uHorizon, uGround, clamp(-h * 3.8, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
);
scene.add(skyDome);

const camera = new THREE.PerspectiveCamera(36, 1.6, 0.35, 1200);
const DEFAULT_CAM = new THREE.Vector3(114, 128, 228);
const DEFAULT_TGT = new THREE.Vector3(4, 0, 38);
camera.position.copy(DEFAULT_CAM);

const controls = new OrbitControls(camera, canvas);
controls.target.copy(DEFAULT_TGT);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = true;
controls.screenSpacePanning = false;
controls.panSpeed = 1.05;
controls.maxPolarAngle = Math.PI * 0.478;
controls.minDistance = 14;
controls.maxDistance = 380;
controls.update();

const hemiLight = new THREE.HemisphereLight(0xC8DFF8, 0x8E806E, IS_MOBILE ? 0.76 : 0.62);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xFFF2D9, 1.68);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(IS_MOBILE ? 1024 : 2048, IS_MOBILE ? 1024 : 2048);
sunLight.shadow.camera.left = -175; sunLight.shadow.camera.right = 175;
sunLight.shadow.camera.top = 175; sunLight.shadow.camera.bottom = -175;
sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 480;
sunLight.shadow.bias = -0.00028; sunLight.shadow.normalBias = 0.028;
sunLight.shadow.radius = 1.65;
sunLight.shadow.camera.updateProjectionMatrix();
scene.add(sunLight);
scene.add(sunLight.target);
const fillLight = new THREE.DirectionalLight(0xA6CCF5, 0.34);
fillLight.position.set(-92, 62, -78);
scene.add(fillLight);

let _seed = 20110901;
const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const MAT = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, ...o });

const teachingWinMats = [];
const dormWinMats = [];
const v92SecondDemoAudit = { poolDetails: 0, sunkenDetails: 0, corridorTransition: true };
const v96SunkenSmokeAudit = { shelves: 0, tables: 0, warmLights: 0, readers: 0, planters: 0 };
let sunkenReadersGroup = null;
const lampMats = [];
const lampHalos = [];
const lampLights = [];
const carHeadMats = [];
const carTailMats = [];
const busLightMats = [];
const clickableMeshes = [];
const pinRegistry = [];
const edgeMat = new THREE.LineBasicMaterial({ color: 0x6E675C, transparent: true, opacity: 0.06 });

// 程序化近景肌理工厂（路面颗粒/广场方砖/草坪草丝/树叶碎影/动态水波/建筑接触暗影/路灯柔光晕，零外部网络请求）
function makeSurfaceTex(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 256;
  const bctx = bc.getContext('2d');
  let sr = kind === 'asphalt' ? 101 : (kind === 'paver' ? 202 : (kind === 'grass' ? 303 : 404));
  const fr = () => (sr = (sr * 16807) % 2147483647) / 2147483647;
  if (kind === 'asphalt') {
    ctx.fillStyle = '#DBD4C6'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = fr() * 256, y = fr() * 256, sz = 1 + fr() * 2.2, v = fr();
      ctx.fillStyle = v > 0.5 ? 'rgba(255,252,244,0.16)' : 'rgba(92,84,74,0.16)';
      ctx.fillRect(x, y, sz, sz);
      const bv = Math.round(105 + v * 50);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, sz, sz);
    }
    ctx.strokeStyle = 'rgba(110,102,92,0.10)'; ctx.lineWidth = 1;
    for (let y = 0; y < 256; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
  } else if (kind === 'paver') {
    ctx.fillStyle = '#E6DFD2'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#9A9A9A'; bctx.fillRect(0, 0, 256, 256);
    const step = 32;
    for (let gy = 0; gy < 256; gy += step) {
      for (let gx = 0; gx < 256; gx += step) {
        const shade = Math.round((fr() - 0.5) * 14);
        ctx.fillStyle = `rgb(${230 + shade},${223 + shade},${210 + shade})`;
        ctx.fillRect(gx + 1.5, gy + 1.5, step - 3, step - 3);
        const bv = 152 + Math.round((fr() - 0.5) * 20);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = 'rgba(128,118,104,0.28)'; ctx.lineWidth = 1.5;
    bctx.strokeStyle = '#383838'; bctx.lineWidth = 2;
    for (let p = 0; p <= 256; p += step) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
      bctx.beginPath(); bctx.moveTo(p, 0); bctx.lineTo(p, 256); bctx.stroke();
      bctx.beginPath(); bctx.moveTo(0, p); bctx.lineTo(256, p); bctx.stroke();
    }
  } else if (kind === 'grass') {
    // v96 升级：多层次自然草坪微斑块 + 细腻草丝肌理 + 柔和草茎微凹凸（严格 +0 新增纹理，与 campusLawnMat.color 及世界坐标着色器协同去塑料平绿感）
    ctx.fillStyle = '#EDF2E8'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#7C7C7C'; bctx.fillRect(0, 0, 256, 256);
    // 底层自然深浅草甸斑块（含微暖晒草与深翠草簇）
    for (let i = 0; i < 68; i++) {
      const gx = fr() * 256, gy = fr() * 256, gr = 10 + fr() * 28;
      const pick = fr();
      ctx.fillStyle = pick > 0.62 ? 'rgba(255,252,232,0.13)' : (pick > 0.25 ? 'rgba(54,88,44,0.12)' : 'rgba(138,128,82,0.08)');
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
      const bv = pick > 0.5 ? 142 : 104;
      bctx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
      bctx.beginPath(); bctx.arc(gx, gy, gr * 0.85, 0, Math.PI * 2); bctx.fill();
    }
    // 4,600 根不同倾角与明暗的精细双层草丝与微土粒
    for (let i = 0; i < 4600; i++) {
      const x = fr() * 256, y = fr() * 256, v = fr();
      const lean = (fr() - 0.5) * 1.9;
      const hLen = 2.2 + fr() * 3.4;
      ctx.strokeStyle = v > 0.62 ? 'rgba(255,255,244,0.24)' : (v > 0.22 ? 'rgba(52,86,44,0.19)' : 'rgba(128,116,74,0.14)');
      ctx.lineWidth = v > 0.78 ? 1.25 : 0.95;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + lean, y - hLen); ctx.stroke();
      const bv = Math.round(86 + v * 92);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 1.4, 2.8);
    }
  } else {
    // leaf 真实细密椭圆簇叶纹理（彻底告别圆点斑球感！）
    ctx.fillStyle = '#ECEFE9'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#747474'; bctx.fillRect(0, 0, 256, 256);
    // 底层深浅叶丛阴影块
    for (let i = 0; i < 160; i++) {
      const x = fr() * 256, y = fr() * 256, r = 6 + fr() * 11;
      ctx.fillStyle = fr() > 0.45 ? 'rgba(28,52,26,0.12)' : 'rgba(255,255,245,0.10)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // 1450 片不同朝向的细长椭圆树叶与凹凸叶脉
    for (let i = 0; i < 1450; i++) {
      const x = fr() * 256, y = fr() * 256;
      const rx = 2.0 + fr() * 3.4, ry = rx * (0.44 + fr() * 0.24);
      const ang = fr() * Math.PI * 2, v = fr();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = v > 0.56 ? 'rgba(255,255,246,0.24)' : (v > 0.24 ? 'rgba(195,212,188,0.16)' : 'rgba(24,48,22,0.22)');
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      bctx.save();
      bctx.translate(x, y);
      bctx.rotate(ang);
      const bv = Math.round(76 + v * 124);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath(); bctx.ellipse(0, 0, rx * 0.95, ry * 0.95, 0, 0, Math.PI * 2); bctx.fill();
      bctx.restore();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = IS_MOBILE ? 1 : 4;
  if (IS_MOBILE) return { map, bumpMap: null };
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

const surfAsphalt = makeSurfaceTex('asphalt');
surfAsphalt.map.repeat.set(3, 14); if (surfAsphalt.bumpMap) surfAsphalt.bumpMap.repeat.set(3, 14);
const surfPaver = makeSurfaceTex('paver');
surfPaver.map.repeat.set(6, 6); if (surfPaver.bumpMap) surfPaver.bumpMap.repeat.set(6, 6);
const surfGrass = makeSurfaceTex('grass');
surfGrass.map.repeat.set(16, 24); if (surfGrass.bumpMap) surfGrass.bumpMap.repeat.set(16, 24);
const surfLeaf = makeSurfaceTex('leaf');
surfLeaf.map.repeat.set(2, 2); if (surfLeaf.bumpMap) surfLeaf.bumpMap.repeat.set(2, 2);
// v94 专属镂空枝叶簇图集（仅用于 leafClusterGeo 交叉扇面树冠，保留原 surfLeaf 给爬山虎/灌木/外围树冠，杜绝黑底穿帮！）
const canopyLeafTexV94 = buildRealismLeafTextureV94(IS_MOBILE);
let realismV94 = null;

// 动态微水波凹凸贴图 + 实时平面镜面水面倒影系统（桌面保留；手机跳过未用凹凸图省显存）
const waterBumpTex = IS_MOBILE ? null : (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v = Math.sin(x * 0.14 + Math.sin(y * 0.08) * 1.6) * 0.5 + Math.cos(y * 0.17 - x * 0.06) * 0.5;
      const g = Math.round(128 + v * 58);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 4.0);
  return tex;
})();

const waterReflectRT = new THREE.WebGLRenderTarget(IS_MOBILE ? 256 : 512, IS_MOBILE ? 256 : 512, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
});
const reflectCam = new THREE.PerspectiveCamera();
const waterTexMatrix = new THREE.Matrix4();
const _biasMat = new THREE.Matrix4().set(
  0.5, 0, 0, 0.5,
  0, 0.5, 0, 0.5,
  0, 0, 0.5, 0.5,
  0, 0, 0, 1
);
const _reflLook = new THREE.Vector3(), _reflFwd = new THREE.Vector3(), _waterWorldPos = new THREE.Vector3();
const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
const waterReflectMeshes = [];
const waterSharedTime = { value: 0 };
let waterFrameTick = 0;
let waterReflectReady = false;

function makeReflectWaterMat({ baseMap = null, tint = 0x459AB6, reflectMin = 0.24, reflectMax = 0.78, waveAmp = 0.011, waveFreq = 0.85, isPool = false } = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uReflectTex: { value: waterReflectRT.texture },
      uTexMatrix: { value: waterTexMatrix },
      uBaseMap: { value: baseMap },
      uHasBaseMap: { value: baseMap ? 1.0 : 0.0 },
      uIsPool: { value: isPool ? 1.0 : 0.0 },
      uUseRefl: { value: qualityMode === 'low' ? 0.0 : 1.0 },
      uTint: { value: new THREE.Color(tint) },
      uTime: waterSharedTime,
      uReflMin: { value: reflectMin },
      uReflMax: { value: reflectMax },
      uWaveAmp: { value: waveAmp },
      uWaveFreq: { value: waveFreq },
      uSunDir: skyUniforms.uSunDir,
      uSunCol: skyUniforms.uSunCol,
      uSunPow: skyUniforms.uSunPower,
      uSkyHor: skyUniforms.uHorizon,
      uSkyZen: skyUniforms.uZenith,
      uFogCol: { value: new THREE.Color(0xD8E9F7) },
      uFogNear: { value: 220.0 },
      uFogFar: { value: 680.0 },
    },
    vertexShader: `
      uniform mat4 uTexMatrix;
      varying vec4 vReflUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vReflUv = uTexMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform sampler2D uReflectTex;
      uniform sampler2D uBaseMap;
      uniform float uHasBaseMap, uIsPool, uUseRefl, uTime, uReflMin, uReflMax, uWaveAmp, uWaveFreq, uSunPow, uFogNear, uFogFar;
      uniform vec3 uTint, uSunDir, uSunCol, uSkyHor, uSkyZen, uFogCol;
      varying vec4 vReflUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz * uWaveFreq;
        // 三层非对称交叉微风波纹（告别规律正弦网格，水面自然生动）
        float w1 = sin(p.x * 1.85 + p.y * 0.45 + uTime * 1.55 + cos(p.y * 1.35 - uTime * 0.92));
        float w2 = cos(p.y * 2.25 - p.x * 0.55 - uTime * 1.28 + sin(p.x * 1.65 + uTime * 1.08));
        float w3 = sin((p.x - p.y) * 3.15 + uTime * 2.15) * 0.45;
        vec2 ripple = vec2(w1 + w3 * 0.65, w2 - w3 * 0.65) * uWaveAmp;

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 nrm = normalize(vec3(ripple.x * 5.8, 1.0, ripple.y * 5.8));
        float ndv = clamp(dot(nrm, viewDir), 0.0, 1.0);

        // 高/标准档采样离屏实时平面倒影，低画质档无缝降级为环境色 + 法线反射（零黑屏、省显存与 DrawCall）
        vec3 envFallback = mix(uSkyHor, uSkyZen, clamp(0.28 + ndv * 0.58 + ripple.y * 3.2, 0.0, 1.0));
        vec3 refl = envFallback;
        if (uUseRefl > 0.5) {
          vec2 projUv = vReflUv.xy / max(0.0001, vReflUv.w);
          vec2 rUv = clamp(projUv + ripple, vec2(0.004), vec2(0.996));
          refl = texture2D(uReflectTex, rUv).rgb;
        }

        // 水下阳光晃动焦散亮纹（纯数学动态焦散，0 纹理，泳池与水池瞬间晶莹剔透！）
        vec2 cp = p * 1.42;
        float ca1 = sin(cp.x * 2.1 + uTime * 1.3 + sin(cp.y * 1.9 - uTime * 0.9));
        float ca2 = sin(cp.y * 2.4 - uTime * 1.15 + cos(cp.x * 2.2 + uTime * 1.05));
        float caustic = pow(clamp(0.5 + 0.5 * ca1 * ca2, 0.0, 1.0), 4.2) * 0.34 * max(0.25, uSunPow);

        // 池边浅水微微提亮、池壁水下青蓝反色与水线（Waterline meniscus）
        float edgeX = min(vUv.x, 1.0 - vUv.x);
        float edgeY = min(vUv.y, 1.0 - vUv.y);
        float edgeD = min(edgeX, edgeY);
        float shoreGlow = smoothstep(0.11, 0.0, edgeD);
        float wallBounce = smoothstep(0.16, 0.015, edgeD) * (1.0 - smoothstep(0.018, 0.0, edgeD));
        float waterLine = smoothstep(0.022, 0.003, edgeD);

        vec3 baseCol = uTint;
        if (uHasBaseMap > 0.5) {
          // 泳道折射微抖动（随微风波纹与视角产生浅水折射错位感）
          vec2 refractOff = ripple * (0.68 + 0.45 * (1.0 - ndv));
          vec3 texC = texture2D(uBaseMap, clamp(vUv + refractOff, vec2(0.002), vec2(0.998))).rgb;
          baseCol = mix(texC, uTint, 0.14);
          // 池壁内沿蓝绿瓷砖反色 + 泳池边清晰水线反光
          if (uIsPool > 0.5) {
            baseCol = mix(baseCol, vec3(0.16, 0.52, 0.66), wallBounce * 0.34);
            baseCol += vec3(0.42, 0.86, 0.96) * caustic * 0.88;
            baseCol = mix(baseCol, vec3(0.86, 0.95, 0.98), waterLine * 0.56);
          } else {
            baseCol += vec3(0.45, 0.88, 0.98) * caustic * 0.82;
            baseCol = mix(baseCol, baseCol + vec3(0.10, 0.15, 0.17), shoreGlow * 0.42);
          }
        } else {
          // 自然弯月水池：中心略深翡翠蓝 + 池边清透浅水 + 水下摇曳焦散 + 池壁微反色
          float depthShade = 0.84 + 0.16 * sin(p.x * 0.85 + p.y * 0.65);
          baseCol = baseCol * depthShade + vec3(0.32, 0.72, 0.84) * caustic * 0.68;
          baseCol = mix(baseCol, vec3(0.20, 0.50, 0.58), wallBounce * 0.24);
          baseCol = mix(baseCol, baseCol * 1.18 + vec3(0.06, 0.10, 0.10), shoreGlow * 0.50);
          baseCol = mix(baseCol, vec3(0.84, 0.93, 0.96), waterLine * 0.38);
        }

        float fresnel = mix(uReflMin, uReflMax, pow(1.0 - ndv, 2.4));
        vec3 col = mix(baseCol, refl, fresnel);
        // 双层水面阳光波光（柔和天光漫反 + 锐利碎金星点闪烁）
        vec3 halfV = normalize(normalize(uSunDir) + viewDir);
        float ndh = max(dot(nrm, halfV), 0.0);
        float broadSpec = pow(ndh, 36.0) * 0.22 * uSunPow;
        float sparkle = pow(ndh, 165.0) * 0.78 * uSunPow;
        col += uSunCol * (broadSpec + sparkle);

        float dist = length(cameraPosition - vWorldPos);
        float fogF = smoothstep(uFogNear, uFogFar, dist);
        col = mix(col, uFogCol, fogF);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  waterReflectMats.push(mat);
  return mat;
}

function updateWaterReflection() {
  if (!waterReflectMeshes.length || qualityMode === 'low' || (qualityMode === 'auto' && dynamicQuality.tier >= 2)) return;
  // 选取距离相机最近且当前可见的水面确定精确反射平面高度 Y
  let best = null, bestDist = Infinity, bestY = 1.0;
  for (let i = 0; i < waterReflectMeshes.length; i++) {
    const m = waterReflectMeshes[i];
    let vis = true, cur = m;
    while (cur) { if (!cur.visible) { vis = false; break; } cur = cur.parent; }
    if (!vis) continue;
    m.getWorldPosition(_waterWorldPos);
    const d = _waterWorldPos.distanceTo(camera.position);
    if (d < bestDist) { bestDist = d; best = m; bestY = _waterWorldPos.y; }
  }
  if (!best || bestDist > (IS_MOBILE ? 68 : 260)) return;
  // 首次走近立即渲染一帧有效反射防止初见发黑；后续按动态画质间隔刷新，冷启远景不额外分配纹理！
  waterFrameTick = (waterFrameTick + 1) % Math.max(1, dynamicQuality.reflInterval || (IS_MOBILE ? 4 : 2));
  if (waterReflectReady && (!walkOn || IS_MOBILE || dynamicQuality.tier > 0) && waterFrameTick !== 0 && bestDist > 42) return;
  waterReflectReady = true;

  reflectCam.fov = camera.fov;
  reflectCam.aspect = camera.aspect;
  reflectCam.near = camera.near;
  reflectCam.far = camera.far;
  reflectCam.updateProjectionMatrix();

  reflectCam.position.set(camera.position.x, 2 * bestY - camera.position.y, camera.position.z);
  camera.getWorldDirection(_reflFwd);
  _reflLook.copy(camera.position).addScaledVector(_reflFwd, 24);
  _reflLook.y = 2 * bestY - _reflLook.y;
  reflectCam.up.set(0, 1, 0);
  reflectCam.lookAt(_reflLook);
  reflectCam.updateMatrixWorld(true);

  waterTexMatrix.copy(_biasMat)
    .multiply(reflectCam.projectionMatrix)
    .multiply(reflectCam.matrixWorldInverse);

  // 渲染镜像视角时隐藏水面并裁剪水面下方遮挡物，同时暂停重算阴影贴图省出 90% GPU 开销
  waterClipPlane.constant = -bestY + 0.05;
  const prevVis = waterReflectMeshes.map((m) => m.visible);
  waterReflectMeshes.forEach((m) => { m.visible = false; });
  const prevAutoShadow = renderer.shadowMap.autoUpdate;
  const pendingShadow = renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate = false;
  renderer.shadowMap.autoUpdate = false;
  renderer.clippingPlanes = [waterClipPlane];
  const prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(waterReflectRT);
  renderer.clear();
  renderer.render(scene, reflectCam);
  renderer.setRenderTarget(prevRT);
  renderer.clippingPlanes = [];
  renderer.shadowMap.autoUpdate = prevAutoShadow;
  renderer.shadowMap.needsUpdate = pendingShadow;
  waterReflectMeshes.forEach((m, i) => { m.visible = prevVis[i]; });
}

// 建筑底部软接触阴影贴图（Contact AO，消除模型悬浮纸盒感）
const contactAoTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  g.addColorStop(0, 'rgba(22, 20, 16, 0.44)');
  g.addColorStop(0.62, 'rgba(22, 20, 16, 0.24)');
  g.addColorStop(1, 'rgba(22, 20, 16, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();
const contactAoMat = new THREE.MeshBasicMaterial({
  map: contactAoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
});
function addContactShadow(parent, x, z, w, d, y = 0.035) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 3.2, d + 3.2), contactAoMat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

// 路灯夜晚暖金径向光晕贴图（紧致柔和星芒，远看温柔、近看不糊屏）
const lampHaloTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 240, 192, 0.88)');
  g.addColorStop(0.24, 'rgba(255, 200, 110, 0.30)');
  g.addColorStop(0.55, 'rgba(255, 180, 82, 0.06)');
  g.addColorStop(1, 'rgba(255, 176, 76, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
})();

// 高效写实建筑立面纹理（按签名去重缓存 + 分通道分级分辨率 + 夜灯通道独立去重 + v95 手机端同源图集，41+36 张立面纹理合并为 2 张 GPU 纹理！）
const facadeMatCache = new Map();
const facadeEmissiveCache = new Map();
function createMobileFacadeAtlas(cols = 8, rows = 8, cellW = 256, cellH = 128) {
  if (!IS_MOBILE) return null;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');
  const baseTex = new THREE.CanvasTexture(canvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 1;
  baseTex.generateMipmaps = false;
  baseTex.minFilter = THREE.LinearFilter;
  baseTex.magFilter = THREE.LinearFilter;
  return { cols, rows, cellW, cellH, canvas, ctx, baseTex, nextSlot: 0 };
}
const MOBILE_FACADE_COLOR_ATLAS = createMobileFacadeAtlas(8, 8, 256, 128);
const MOBILE_FACADE_EMISSIVE_ATLAS = createMobileFacadeAtlas(8, 8, 256, 128);

function allocMobileFacadeAtlasSubTex(atlas, drawCb, logicalW, logicalH) {
  if (!atlas || atlas.nextSlot >= atlas.cols * atlas.rows) return null;
  const slot = atlas.nextSlot++;
  const col = slot % atlas.cols;
  const row = Math.floor(slot / atlas.cols);
  const { cellW, cellH, cols, rows, ctx, baseTex } = atlas;
  const ox = col * cellW, oy = row * cellH;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, cellW, cellH);
  ctx.clip();
  ctx.translate(ox, oy);
  ctx.scale(cellW / logicalW, cellH / logicalH);
  drawCb(ctx);
  ctx.restore();
  baseTex.needsUpdate = true;
  const subTex = baseTex.clone();
  subTex.source = baseTex.source;
  subTex.colorSpace = THREE.SRGBColorSpace;
  subTex.anisotropy = 1;
  subTex.generateMipmaps = false;
  subTex.minFilter = THREE.LinearFilter;
  subTex.magFilter = THREE.LinearFilter;
  const padU = 1 / (cols * cellW);
  const padV = 1 / (rows * cellH);
  subTex.repeat.set(1 / cols - padU * 2, 1 / rows - padV * 2);
  subTex.offset.set(col / cols + padU, 1 - (row + 1) / rows + padV);
  return subTex;
}

function makeFacadeMat({ floors = 5, cols = 10, wall = '#F3EFE6', win = '#7697AF', grid = false, tealStripes = false, kind = 'teaching', motto = null }) {
  const cacheKey = `${floors}|${cols}|${wall}|${win}|${grid ? 1 : 0}|${tealStripes ? 1 : 0}|${kind}|${motto || ''}`;
  if (facadeMatCache.has(cacheKey)) return facadeMatCache.get(cacheKey);
  const emKey = `${floors}|${cols}|${grid ? 1 : 0}|${tealStripes ? 1 : 0}|${motto ? 1 : 0}`;
  const draw = (mode) => {
    const isEmissive = mode === 'emissive';
    const isRough = mode === 'rough';
    const isBump = mode === 'bump';
    // 逻辑绘制坐标统一按 1024×512 精绘，手机端走同源图集压缩显存纹理数，桌面端保高分独立贴图
    const W = 1024, H = 512;
    const paintFacade = (ctx) => {
      ctx.fillStyle = isEmissive ? '#000000' : (isRough ? '#DEDEDE' : (isBump ? '#B6B6B6' : wall));
      ctx.fillRect(0, 0, W, H);
      const fh = H / floors, cw = W / cols;
      if (mode === 'color') {
        // 细微瓷砖横竖拼缝质感
        ctx.fillStyle = 'rgba(115,108,98,0.08)';
        for (let y = 0; y < H; y += 14) ctx.fillRect(0, y, W, 1.5);
        for (let x = 0; x < W; x += 28) ctx.fillRect(x, 0, 1, H);
        for (let f = 0; f < floors; f++) {
          ctx.fillStyle = grid ? 'rgba(85,82,76,0.36)' : 'rgba(105,98,88,0.20)';
          ctx.fillRect(0, f * fh, W, grid ? 9 : 5);
          if (tealStripes) {
            ctx.fillStyle = '#3B7E74';
            ctx.fillRect(0, f * fh + 4, W, 9);
          }
        }
        // v94 全校写实细节（+0 新增纹理）：檐口向下细微淡雨痕 + 底层墙根柔和返潮暗带
        const dampGrad = ctx.createLinearGradient(0, H * 0.86, 0, H);
        dampGrad.addColorStop(0, 'rgba(68,62,52,0)');
        dampGrad.addColorStop(1, 'rgba(54,50,42,0.22)');
        ctx.fillStyle = dampGrad;
        ctx.fillRect(0, H * 0.86, W, H * 0.14);
        const streakGrad = ctx.createLinearGradient(0, 0, 0, fh * 0.42);
        streakGrad.addColorStop(0, 'rgba(72,68,60,0.12)');
        streakGrad.addColorStop(1, 'rgba(72,68,60,0)');
        ctx.fillStyle = streakGrad;
        for (let sx = 18; sx < W; sx += 56) {
          ctx.fillRect(sx, 0, 6 + ((sx * 7) % 10), fh * 0.40);
        }
      } else if (isBump) {
        ctx.fillStyle = '#929292';
        for (let y = 0; y < H; y += 14) ctx.fillRect(0, y, W, 1.5);
        for (let f = 0; f < floors; f++) {
          ctx.fillStyle = '#DCDCDC';
          ctx.fillRect(0, f * fh, W, grid ? 9 : 5);
        }
      }
      for (let f = 0; f < floors; f++) {
        for (let i = 0; i < cols; i++) {
          if (motto && i >= cols - 2) continue;
          const padX = Math.min(11, cw * 0.16), padY = Math.min(tealStripes ? 19 : (grid ? 14 : 15), fh * 0.20);
          const wx = i * cw + padX, wy = f * fh + padY;
          const ww = cw - padX * 2, wh = fh - padY * 1.55;
          if (isEmissive) {
            const lit = ((f * 7 + i * 11) % 5) !== 0;
            if (lit) {
              // v94 三色温错落夜景暖灯（暖黄/米白/淡琥珀）
              const toneIdx = (f * 3 + i * 5) % 3;
              ctx.fillStyle = toneIdx === 0 ? '#FFE9B2' : (toneIdx === 1 ? '#FFCA6E' : '#F6B862');
              ctx.fillRect(wx + 4, wy + 4, ww - 8, wh - 8);
              ctx.fillStyle = '#FFF9E4';
              ctx.fillRect(wx + ww * 0.2, wy + wh * 0.16, ww * 0.6, 5);
            }
          } else if (isRough) {
            ctx.fillStyle = '#1E1E1E';
            ctx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
            ctx.fillStyle = '#D4D4D4';
            ctx.strokeStyle = '#D4D4D4'; ctx.lineWidth = 4;
            ctx.strokeRect(wx, wy, ww, wh);
            ctx.fillRect(wx, wy + wh * 0.26, ww, 3.5);
            ctx.fillRect(wx + ww * 0.34, wy, 3.2, wh);
            ctx.fillRect(wx + ww * 0.66, wy, 3.2, wh);
          } else if (isBump) {
            ctx.fillStyle = '#2E2E2E';
            ctx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
            ctx.fillStyle = '#E2E2E2';
            ctx.fillRect(wx - 4, wy + wh - 2, ww + 8, 7);
            ctx.fillRect(wx, wy + wh * 0.26, ww, 3.5);
            ctx.fillRect(wx + ww * 0.34, wy, 3.2, wh);
            ctx.fillRect(wx + ww * 0.66, wy, 3.2, wh);
            if (grid) { ctx.fillStyle = '#E6E6E6'; ctx.fillRect(i * cw - 4, 0, 8, H); }
          } else {
            ctx.fillStyle = 'rgba(42,38,32,0.22)';
            ctx.fillRect(wx - 3, wy + wh + 3, ww + 6, 6);
            const gg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
            gg.addColorStop(0, '#2A4458');
            gg.addColorStop(0.28, win);
            gg.addColorStop(0.75, '#4A6E88');
            gg.addColorStop(1, '#2D465A');
            ctx.fillStyle = gg;
            ctx.fillRect(wx, wy, ww, wh);
            ctx.fillStyle = 'rgba(14,22,30,0.42)';
            ctx.fillRect(wx, wy, ww, wh * 0.14);
            if ((f * 3 + i * 5) % 3 !== 0) {
              ctx.fillStyle = 'rgba(232,226,214,0.22)';
              ctx.fillRect(wx + 4, wy + wh * 0.26, ww * 0.22, wh * 0.70);
              ctx.fillRect(wx + ww * 0.76, wy + wh * 0.26, ww * 0.20, wh * 0.70);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.moveTo(wx + 4, wy + wh * 0.44); ctx.lineTo(wx + ww * 0.42, wy + 6);
            ctx.lineTo(wx + ww * 0.60, wy + 6); ctx.lineTo(wx + 4, wy + wh * 0.62);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#ECEAE2'; ctx.lineWidth = 4;
            ctx.strokeRect(wx + 1, wy + 1, ww - 2, wh - 2);
            ctx.fillStyle = '#E6E3DA';
            ctx.fillRect(wx, wy + wh * 0.26, ww, 3.2);
            ctx.fillRect(wx + ww * 0.34, wy, 3.0, wh);
            ctx.fillRect(wx + ww * 0.66, wy, 3.0, wh);
            ctx.fillStyle = '#DCD6C9';
            ctx.fillRect(wx - 4, wy + wh - 1, ww + 8, 5);
            if (grid) {
              ctx.fillStyle = '#DAD5CB';
              ctx.fillRect(i * cw - 4, 0, 8, H);
            }
          }
        }
      }
      if (mode === 'color' && motto) {
        const baseX = (cols - 1.55) * cw;
        ctx.fillStyle = '#5C3928';
        ctx.font = 'bold 32px "Songti SC", "STSong", serif';
        ctx.textAlign = 'center';
        motto.split('|').forEach((line, li) => {
          const lx = baseX + li * 50;
          for (let ci = 0; ci < line.length; ci++) ctx.fillText(line[ci], lx, 68 + ci * 44);
        });
      }
    };

    if (IS_MOBILE && (mode === 'color' || isEmissive)) {
      const targetAtlas = isEmissive ? MOBILE_FACADE_EMISSIVE_ATLAS : MOBILE_FACADE_COLOR_ATLAS;
      const subTex = allocMobileFacadeAtlasSubTex(targetAtlas, paintFacade, W, H);
      if (subTex) return subTex;
    }

    const realW = mode === 'color' ? (IS_MOBILE ? 384 : 512) : 256;
    const realH = mode === 'color' ? (IS_MOBILE ? 192 : 256) : 128;
    const c = document.createElement('canvas');
    c.width = realW; c.height = realH;
    const ctx = c.getContext('2d');
    ctx.scale(realW / W, realH / H);
    paintFacade(ctx);
    const tex = new THREE.CanvasTexture(c);
    if (mode === 'color' || isEmissive) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = IS_MOBILE ? 1 : 2;
    return tex;
  };
  let emTex = facadeEmissiveCache.get(emKey);
  if (!emTex) {
    emTex = draw('emissive');
    facadeEmissiveCache.set(emKey, emTex);
  }
  const matOpts = {
    map: draw('color'),
    roughness: IS_MOBILE ? 0.72 : 1.0,
    metalness: 0.08,
    envMapIntensity: 1.12,
    emissive: new THREE.Color(0xFFCB70),
    emissiveMap: emTex,
    emissiveIntensity: 0,
  };
  if (!IS_MOBILE) {
    matOpts.roughnessMap = draw('rough');
    matOpts.bumpMap = draw('bump');
    matOpts.bumpScale = 0.14;
  }
  const mat = new THREE.MeshStandardMaterial(matOpts);
  facadeMatCache.set(cacheKey, mat);
  if (kind === 'teaching') teachingWinMats.push(mat);
  else if (kind === 'dorm') dormWinMats.push(mat);
  return mat;
}

// 手机端共享牌匾图集（1 张 2048×2048 CanvasTexture 承载全部 40+ 块校园牌匾，严格压降手机端 WebGL 纹理至 <90！）
const MOBILE_SIGN_ATLAS = IS_MOBILE ? (() => {
  const cols = 8, rows = 16, cellW = 256, cellH = 128;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');
  const baseTex = new THREE.CanvasTexture(canvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  baseTex.anisotropy = 1;
  baseTex.generateMipmaps = false;
  baseTex.minFilter = THREE.LinearFilter;
  baseTex.magFilter = THREE.LinearFilter;
  return { cols, rows, cellW, cellH, canvas, ctx, baseTex, nextSlot: 0, cache: new Map() };
})() : null;

function makeSignTex(lines, { bg = '#F4F0E6', fg = '#24211D', grid = false, border = null, cw = 1024, ch = 256, font = 'bold 54px "Songti SC", "STSong", serif' } = {}) {
  if (MOBILE_SIGN_ATLAS && MOBILE_SIGN_ATLAS.nextSlot < MOBILE_SIGN_ATLAS.cols * MOBILE_SIGN_ATLAS.rows) {
    const key = JSON.stringify([lines, bg, fg, grid, border, cw, ch, font]);
    if (MOBILE_SIGN_ATLAS.cache.has(key)) return MOBILE_SIGN_ATLAS.cache.get(key);
    const slot = MOBILE_SIGN_ATLAS.nextSlot++;
    const col = slot % MOBILE_SIGN_ATLAS.cols;
    const row = Math.floor(slot / MOBILE_SIGN_ATLAS.cols);
    const { cellW, cellH, cols, rows, ctx, baseTex } = MOBILE_SIGN_ATLAS;
    const ox = col * cellW, oy = row * cellH;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, cellW, cellH);
    ctx.clip();
    ctx.translate(ox, oy);
    ctx.scale(cellW / cw, cellH / ch);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    if (grid) {
      ctx.strokeStyle = 'rgba(95,90,82,0.36)'; ctx.lineWidth = 2;
      for (let x = 0; x <= cw; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
      for (let y = 0; y <= ch; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
    }
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw - 8, ch - 8); }
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
    lines.forEach((l, i) => ctx.fillText(l, cw / 2, ch * (i + 0.5) / lines.length));
    ctx.restore();
    baseTex.needsUpdate = true;
    // 共享同一 Source（在 Three.js WebGLTextures 中复用唯一 WebGLTexture，零增量纹理！）
    const subTex = baseTex.clone();
    subTex.source = baseTex.source;
    subTex.colorSpace = THREE.SRGBColorSpace;
    subTex.anisotropy = 1;
    subTex.generateMipmaps = false;
    subTex.minFilter = THREE.LinearFilter;
    subTex.magFilter = THREE.LinearFilter;
    const padU = 1 / (cols * cellW), padV = 1 / (rows * cellH);
    subTex.repeat.set(1 / cols - padU * 2, 1 / rows - padV * 2);
    // Canvas y 向下、WebGL UV v 向上（flipY = true）
    subTex.offset.set(col / cols + padU, 1 - (row + 1) / rows + padV);
    MOBILE_SIGN_ATLAS.cache.set(key, subTex);
    return subTex;
  }
  const sc = IS_MOBILE ? 0.5 : 0.75;
  const rw = Math.max(128, Math.round(cw * sc)), rh = Math.max(48, Math.round(ch * sc));
  const c = document.createElement('canvas'); c.width = rw; c.height = rh;
  const ctx = c.getContext('2d');
  ctx.scale(rw / cw, rh / ch);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
  if (grid) {
    ctx.strokeStyle = 'rgba(95,90,82,0.36)'; ctx.lineWidth = 2;
    for (let x = 0; x <= cw; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
    for (let y = 0; y <= ch; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
  }
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw - 8, ch - 8); }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  lines.forEach((l, i) => ctx.fillText(l, cw / 2, ch * (i + 0.5) / lines.length));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = IS_MOBILE ? 1 : 2;
  return tex;
}

function makeTrackTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const ctx = c.getContext('2d');
  // 跑道外角柔和融入校园草坪绿底，让两个 U 形叠加 + 四角直道外伸轮廓清晰分明！
  ctx.fillStyle = '#C5D5B8'; ctx.fillRect(0, 0, 512, 1024);
  const cx = 256, cy = 512, rx = 228, ry = 256;
  const stadium = (r) => {
    ctx.beginPath();
    ctx.arc(cx, cy - ry, r, Math.PI, 0, false);
    ctx.lineTo(cx + r, cy + ry);
    ctx.arc(cx, cy + ry, r, 0, Math.PI, false);
    ctx.closePath();
  };
  // 1:1 卫星图 & 2014 规划图：两个 U 形弯道与两侧百米直跑道互相叠加，南北四角各顺着直线跑道往前多伸出一截直道！
  const drawExt = (x0, y0, w, h) => {
    ctx.fillStyle = '#B85442'; ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + i * 12, y0); ctx.lineTo(x0 + i * 12, y0 + h); ctx.stroke();
    }
  };
  // 南端东西双侧延伸直道 + 北端东西双侧延伸直道（东北延伸直道自然延长至 y=68 即 z=-26.88，尽头无缝紧接等宽长方形跳远沙坑，绝不加突兀红板子！）
  drawExt(cx - rx, cy + ry - 12, 72, 185);
  drawExt(cx + rx - 72, cy + ry - 12, 72, 185);
  drawExt(cx - rx, cy - ry - 135, 72, 148);
  drawExt(cx + rx - 72, cy - ry - 188, 72, 200);
  stadium(rx + 6); ctx.fillStyle = '#D8D1C4'; ctx.fill();
  stadium(rx); ctx.fillStyle = '#B85442'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 2;
  for (let i = 1; i <= 6; i++) { stadium(rx - i * 12); ctx.stroke(); }
  // 再次清晰勾勒四角外伸直道的白色分道线
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath(); ctx.moveTo(cx - rx + i * 12, cy + ry); ctx.lineTo(cx - rx + i * 12, cy + ry + 170); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + rx - i * 12, cy + ry); ctx.lineTo(cx + rx - i * 12, cy + ry + 170); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - rx + i * 12, cy - ry); ctx.lineTo(cx - rx + i * 12, cy - ry - 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + rx - i * 12, cy - ry); ctx.lineTo(cx + rx - i * 12, cy - ry - 186); ctx.stroke();
  }
  const ir = rx - 76;
  stadium(ir); ctx.fillStyle = '#5F8A58'; ctx.fill();
  // 南北两端半圆 D 区铺满经典红塑胶，并按 2023 4K 航拍画出排球/羽毛球场白线与东南延伸直道道次数字 1-6！
  ctx.beginPath(); ctx.arc(cx, cy - ry, ir - 2, Math.PI, 0, false); ctx.closePath(); ctx.fillStyle = '#B85442'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy + ry, ir - 2, 0, Math.PI, false); ctx.closePath(); ctx.fillStyle = '#B85442'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 1.8;
  for (const [bx, by, bw, bh] of [
    [cx - 88, cy + ry + 18, 46, 86], [cx - 28, cy + ry + 18, 56, 94], [cx + 42, cy + ry + 18, 46, 86],
    [cx - 88, cy - ry - 104, 46, 86], [cx - 28, cy - ry - 112, 56, 94], [cx + 42, cy - ry - 104, 46, 86],
  ]) {
    ctx.strokeRect(bx, by, bw, bh);
    ctx.beginPath(); ctx.moveTo(bx, by + bh / 2); ctx.lineTo(bx + bw, by + bh / 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
  for (let i = 1; i <= 6; i++) {
    ctx.fillText(String(i), cx + rx - 72 + (i - 0.5) * 12, cy + ry + 148);
  }
  const fw = ir * 1.88, fh = ry * 1.96, fx = cx - fw / 2, fy = cy - fh / 2;
  for (let s = 0; s < 14; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#557F4F' : '#638E5C';
    ctx.fillRect(fx, fy + (fh / 14) * s, fw, fh / 14 + 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  ctx.strokeRect(fx, fy, fw, fh);
  ctx.beginPath(); ctx.moveTo(fx, cy); ctx.lineTo(fx + fw, cy); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeRect(cx - 72, fy, 144, 62); ctx.strokeRect(cx - 36, fy, 72, 24);
  ctx.strokeRect(cx - 72, fy + fh - 62, 144, 62); ctx.strokeRect(cx - 36, fy + fh - 24, 72, 24);
  // EPDM 塑胶跑道细微颗粒肌理（仅叠加轻噪点区分于水泥与地砖，0 新增纹理）
  let trs = 9091;
  const trnd = () => (trs = (trs * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800; i++) {
    const gx = trnd() * 512, gy = trnd() * 1024;
    ctx.fillStyle = trnd() > 0.5 ? 'rgba(255,236,224,0.08)' : 'rgba(68,26,20,0.09)';
    ctx.fillRect(gx, gy, 1.6, 1.6);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function makeCheckeredPlazaTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EAE4D9'; ctx.fillRect(0, 0, 512, 512);
  // 1:1 `lm_016.webp` 行政楼·老图书馆门前「浅灰白底 + 蓝灰交叉细网格大方块地砖」（增加单砖微色差与砖缝清晰度）
  let cs = 5173;
  const crnd = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
  const step = 64;
  for (let gy = 0; gy < 512; gy += 16) {
    for (let gx = 0; gx < 512; gx += 16) {
      const sh = Math.round((crnd() - 0.5) * 10);
      ctx.fillStyle = `rgb(${234 + sh},${229 + sh},${219 + sh})`;
      ctx.fillRect(gx + 1, gy + 1, 14, 14);
    }
  }
  ctx.fillStyle = '#6283AA';
  for (let x = 0; x < 512; x += step) ctx.fillRect(x, 0, 11, 512);
  for (let y = 0; y < 512; y += step) ctx.fillRect(0, y, 512, 11);
  ctx.strokeStyle = 'rgba(116,124,134,0.32)'; ctx.lineWidth = 1.5;
  for (let x = 0; x < 512; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
  for (let y = 0; y < 512; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 4); tex.anisotropy = 4;
  return tex;
}

function makeBasketballTex(cols = 2, rows = 2, outer = '#5B9484', inner = '#C2614D') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = outer; ctx.fillRect(0, 0, 512, 320);
  const pad = 16, cw = (512 - pad * (cols + 1)) / cols, ch = (320 - pad * (rows + 1)) / rows;
  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    const x = pad + col * (cw + pad), y = pad + r * (ch + pad);
    ctx.fillStyle = inner; ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
    ctx.beginPath(); ctx.moveTo(x + cw / 2, y + 4); ctx.lineTo(x + cw / 2, y + ch - 4); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, 14, 0, Math.PI * 2); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makePoolTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, '#4FAFD0'); g.addColorStop(0.5, '#64C4DE'); g.addColorStop(1, '#48A2C2');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 36; i++) ctx.fillRect((i * 53) % 220, (i * 41) % 490, 30, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.setLineDash([10, 6]); ctx.lineWidth = 3;
  for (let l = 1; l <= 5; l++) { const lx = (256 / 6) * l; ctx.beginPath(); ctx.moveTo(lx, 18); ctx.lineTo(lx, 494); ctx.stroke(); }
  ctx.setLineDash([]); ctx.strokeStyle = 'rgba(22,72,92,0.42)'; ctx.lineWidth = 2.5;
  for (let l = 0; l < 6; l++) { const lx = (256 / 6) * (l + 0.5); ctx.beginPath(); ctx.moveTo(lx, 36); ctx.lineTo(lx, 476); ctx.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const world = new THREE.Group();
scene.add(world);

// 无限暖纸延伸大地
const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), MAT(0xEDE8DE, { roughness: 0.96 }));
outerGround.rotation.x = -Math.PI / 2; outerGround.position.y = -0.15; outerGround.receiveShadow = true;
world.add(outerGround);

// 校园主轴略偏北西 8°（严格对齐 2025 卫星图与 2014 总体规划图！）
const campus = new THREE.Group();
campus.rotation.y = 0.14;
world.add(campus);

// 全校屋顶/屋面/树冠积雪 + 四季皮肤统一控制 + 漫游建筑防穿模碰撞表
const snowMeshes = [];
const foliageItems = [];
const vineItems = [];
const blossomNodes = [];
const grassItems = [];
const shrubItems = [];
const winterTwigGroups = [];
const swayTrees = [];
const openWindows = [];
const seasonalPeople = [];
const waterFloaters = [];
let treeIdxCounter = 0;
const walkColliders = [];
function addWalkCollider(minX, maxX, minZ, maxZ, era = 'both') {
  walkColliders.push({ minX, maxX, minZ, maxZ, era });
}
const leafMatOpts = { map: surfLeaf.map, bumpMap: surfLeaf.bumpMap, bumpScale: 0.22, roughness: 0.84 };
const leafVCMatOpts = { map: canopyLeafTexV94.map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.86, vertexColors: true };
const springLeafMats = [0x86C96A, 0x97D477, 0x78BA61].map((c) => MAT(c, leafMatOpts));
const summerLeafMats = [0x578B56, 0x679A60, 0x76A667, 0x4C7E4E].map((c) => MAT(c, leafMatOpts));
const autumnLeafMats = [0xEBC042, 0xDF9134, 0xF3D05C, 0xCE7236, 0xBE5036].map((c) => MAT(c, leafMatOpts));
const winterLeafMats = [0x5E6F64, 0x6B756C, 0x7A7369].map((c) => MAT(c, { ...leafMatOpts, roughness: 0.90 }));
// 带 3D 顶亮底荫顶点色的树冠专用材质池（0 新增纹理，彻底消除树冠塑料球感！）
const springLeafVCMats = [0x86C96A, 0x97D477, 0x78BA61].map((c) => MAT(c, leafVCMatOpts));
const summerLeafVCMats = [0x578B56, 0x679A60, 0x76A667, 0x4C7E4E].map((c) => MAT(c, leafVCMatOpts));
const autumnLeafVCMats = [0xEBC042, 0xDF9134, 0xF3D05C, 0xCE7236, 0xBE5036].map((c) => MAT(c, leafVCMatOpts));
const winterLeafVCMats = [0x5E6F64, 0x6B756C, 0x7A7369].map((c) => MAT(c, { ...leafVCMatOpts, roughness: 0.90 }));
const vineTexOpts = { map: surfLeaf.map, bumpMap: surfLeaf.bumpMap, bumpScale: 0.14, roughness: 0.85 };
const springVineMats = [0x63AA58, 0x74B864].map((c) => MAT(c, vineTexOpts));
const autumnVineMats = [0xBC4934, 0xD2683A, 0xDE8F40, 0xA43B2B].map((c) => MAT(c, vineTexOpts));
const winterVineMats = [0xCFD8E2, 0xDCE3EC].map((c) => MAT(c, { roughness: 0.90 }));
// 全校局部草坪/花坛与低矮绿篱/灌木四季材质（v68 微降正午明度去发白塑料感 + 彻底消除冬雪天残留绿块！）
const grassSeasonMats = {
  spring: MAT(0x74B260, { map: surfGrass.map, roughness: 0.92 }),
  summer: MAT(0x588C4F, { map: surfGrass.map, roughness: 0.92 }),
  autumn: MAT(0xB8A366, { map: surfGrass.map, roughness: 0.93 }),
  winter: MAT(0xE8EFF5, { roughness: 0.92 }),
};
const shrubSeasonMats = {
  spring: MAT(0x5A9C52, vineTexOpts),
  summer: MAT(0x3A7440, vineTexOpts),
  autumn: MAT(0x947E48, vineTexOpts),
  winter: MAT(0xB8C3CA, { roughness: 0.92 }),
};
function registerGrass(mesh) {
  grassItems.push({ mesh, summerMat: mesh.material });
  return mesh;
}
function registerShrub(mesh) {
  shrubItems.push({ mesh, summerMat: mesh.material });
  return mesh;
}
// 泳池与水池四季动态联动回调钩子（后文注入：盛夏满水 / 春樱浅水花瓣 / 秋水浮落叶 / 冬雪泳池抽干露积雪池底、水池结薄冰）
let applyWaterSeason = () => {};
const pondIceMeshes = [];
const pondFloaters = [];
let pondWaterMatRef = null;
// 人物四季服装换装回调（盛夏短袖露小臂 / 春秋蓝白长袖校服 / 冬雪厚羽绒服+围巾）
const winterCoatPalette = [0x263B59, 0x8A3336, 0x2F5246, 0xA68966, 0x3D4552, 0xC9C2B6, 0x5A3F5E];
const scarfPalette = [0xC93832, 0xE8BA4A, 0x3B6E94, 0xE6DFD2, 0xC66B3A, 0x4A7C64];
const skinToneMat = MAT(0xF2CCA6, { roughness: 0.78 });
function applyPeopleSeason(season) {
  for (let i = 0; i < seasonalPeople.length; i++) {
    const p = seasonalPeople[i];
    const isWinter = season === 'winter';
    const isSummer = season === 'summer';
    if (p.body && p.summerCol !== undefined) {
      p.body.material.color.setHex(isWinter ? p.winterCol : (season === 'autumn' ? p.autumnCol : p.summerCol));
      p.body.scale.set(isWinter ? 1.15 : 1.0, 1.0, isWinter ? 1.15 : 1.0);
    }
    if (p.sleeveMat) {
      p.sleeveMat.color.setHex(isWinter ? p.winterCol : p.sleeveColor ?? (season === 'autumn' ? p.autumnCol : p.summerCol));
    }
    if (p.forearms) {
      const fMat = isSummer ? skinToneMat : p.sleeveMat;
      p.forearms.forEach((fm) => { fm.material = fMat; });
    }
    if (p.girlLegs) {
      const lMat = isWinter ? tightWinterMat : skinToneMat;
      p.girlLegs.forEach((lm) => { lm.material = lMat; });
    }
    if (p.skirtMat && p.summerSkirtCol !== undefined) {
      p.skirtMat.color.setHex(isWinter ? p.winterSkirtCol : p.summerSkirtCol);
    }
    if (p.scarf) p.scarf.visible = isWinter;
  }
  if (window.__applySculptPeopleSeason) window.__applySculptPeopleSeason(season);
}
const swingPivots = [];
// v94/v95 交叉微拱真枝叶扇面几何体（专配透明镂空贴图 canopyLeafTexV94）+ 平滑有机灌木/雪帽几何体（专配不透明 surfLeaf/雪）
const leafClusterGeo = buildRealismCanopyGeoV94(IS_MOBILE);
const shrubClusterGeo = buildOrganicShrubGeoV95(IS_MOBILE);
let foliageSeed = 0, vineSeed = 0;
function registerFoliage(mesh, keepInWinter = false) {
  const idx = foliageSeed++;
  const hasVC = Boolean(mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.color);
  const spPool = hasVC ? springLeafVCMats : springLeafMats;
  const auPool = hasVC ? autumnLeafVCMats : autumnLeafMats;
  const wiPool = hasVC ? winterLeafVCMats : winterLeafMats;
  foliageItems.push({
    mesh,
    keepInWinter,
    summerMat: mesh.material,
    springMat: spPool[idx % spPool.length],
    autumnMat: auPool[idx % auPool.length],
    winterMat: keepInWinter ? mesh.material : wiPool[idx % wiPool.length],
  });
  return mesh;
}
const vineSummerMatPool = new Map();
function registerVine(mesh) {
  const idx = vineSeed++;
  if (mesh.material && !mesh.material.map) {
    const hex = mesh.material.color.getHex();
    if (!vineSummerMatPool.has(hex)) vineSummerMatPool.set(hex, MAT(hex, vineTexOpts));
    mesh.material = vineSummerMatPool.get(hex);
  }
  vineItems.push({
    mesh,
    summerMat: mesh.material,
    springMat: springVineMats[idx % springVineMats.length],
    autumnMat: autumnVineMats[idx % autumnVineMats.length],
    winterMat: winterVineMats[idx % winterVineMats.length],
  });
  return mesh;
}
function roofVine(mesh, roof) {
  mesh.userData.snowCap = { roof, y: mesh.position.y, sy: mesh.scale.y };
  return registerVine(mesh);
}
// 独立静态代理，藤叶与积雪仍归原廊组管理。
const corridorLayers = new Map();
function corridorProxy(parent, id, title, filter) {
  const low = new THREE.Group();
  parent.add(low);
  corridorLayers.set(id, parent);
  const target = { lowProxies: [low], clickMeta: { title, filter } };
  if (id.endsWith('_old') || id.endsWith('_new')) buildingLOD.registerTarget(id, target);
  else lodTargets[id] = target;
  return low;
}
function registerBlossom(mesh) {
  blossomNodes.push({ mesh, baseScale: mesh.scale.clone() });
  return mesh;
}
let v56Surroundings = null;
let v56TreePits = null;
let v41IsSafeGardenRef = null;
let campusLawnMat = null, avenueDay = null;
function applySeasonTheme(mode) {
  renderer.shadowMap.needsUpdate = true;
  const season = mode === 'blossom' ? 'spring' : (mode === 'autumn' ? 'autumn' : (mode === 'snow' ? 'winter' : 'summer'));
  const isWin = season === 'winter';
  for (const f of foliageItems) {
    if (isWin && !f.keepInWinter) {
      f.mesh.visible = false;
    } else {
      f.mesh.visible = true;
      f.mesh.material = season === 'spring' ? f.springMat : (season === 'autumn' ? f.autumnMat : (isWin ? f.winterMat : f.summerMat));
    }
  }
  for (const tw of winterTwigGroups) {
    tw.visible = isWin;
  }
  for (const v of vineItems) {
    const cap = v.mesh.userData.snowCap;
    if (cap) {
      v.mesh.position.y = isWin ? cap.roof - 0.035 : cap.y;
      v.mesh.scale.y = isWin ? 0.06 : cap.sy;
    }
    v.mesh.material = season === 'spring' ? v.springMat : (season === 'autumn' ? v.autumnMat : (isWin ? v.winterMat : v.summerMat));
  }
  for (const b of blossomNodes) {
    const show = season === 'spring' || season === 'summer';
    b.mesh.visible = show;
    if (show) {
      const k = season === 'spring' ? 1.16 : 1.0;
      b.mesh.scale.set(b.baseScale.x * k, b.baseScale.y * k, b.baseScale.z * k);
    }
  }
  if (campusLawnMat) {
    const col = season === 'spring' ? 0xBBE09E : (season === 'autumn' ? 0xD2C48F : (isWin ? 0xE6EDF4 : 0xC5D5B8));
    campusLawnMat.color.setHex(col);
  }
  for (const g of grassItems) {
    g.mesh.material = season === 'summer' ? g.summerMat : grassSeasonMats[season];
  }
  for (const s of shrubItems) {
    s.mesh.material = season === 'summer' ? s.summerMat : shrubSeasonMats[season];
  }
  if (window.__applyV41GardenSeason) window.__applyV41GardenSeason(season);
  if (v56Surroundings) v56Surroundings.updateSeason(season);
  if (v56TreePits) v56TreePits.updateSeason(season);
  applyPeopleSeason(season);
  applyWaterSeason(season);
}
const snowMat = MAT(0xF6F9FC, { roughness: 0.90, metalness: 0.02 });
const snowSoftMat = MAT(0xF0F5FA, { roughness: 0.92, transparent: true, opacity: 0.90 });
const snowVillMat = MAT(0xEEF4FA, { roughness: 0.92, transparent: true, opacity: 0.62 });
function addSnowMesh(parent, geo, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, mat = snowMat } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
  m.castShadow = false;
  m.receiveShadow = true;
  m.visible = false;
  parent.add(m);
  snowMeshes.push(m);
  return m;
}
// 全局基础几何体共享池（彻底消除数千个重复 Box/Sphere/Cylinder WebGL 缓冲，大幅压降手机端内存！）
const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
const UNIT_SPHERE_GEO = new THREE.SphereGeometry(1, IS_MOBILE ? 9 : 12, IS_MOBILE ? 7 : 9);
const UNIT_CYL_POOL = new Map();
function getUnitCylGeo(seg) {
  let g = UNIT_CYL_POOL.get(seg);
  if (!g) { g = new THREE.CylinderGeometry(1, 1, 1, seg); UNIT_CYL_POOL.set(seg, g); }
  return g;
}
function addSnowBox(parent, x, y, z, w, h, d, opts = {}) {
  return addSnowMesh(parent, UNIT_BOX_GEO, x, y, z, {
    ...opts,
    sx: w, sy: h, sz: d,
    mat: opts.snowMat || opts.mat || snowMat,
  });
}
function addSnowPitch(parent, x, y, z, w, d, h, axis = 'x') {
  const span = axis === 'x' ? d + 0.96 : w + 0.96;
  const depth = axis === 'x' ? w + 0.96 : d + 0.96;
  const sh = h + 0.24;
  const thick = 0.26;
  const s = new THREE.Shape();
  s.moveTo(-span / 2, 0.05);
  s.lineTo(0, sh);
  s.lineTo(span / 2, 0.05);
  s.lineTo(span / 2 - 0.14, -0.02);
  s.lineTo(0, sh - thick);
  s.lineTo(-span / 2 + 0.14, -0.02);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  if (axis === 'x') geo.rotateY(Math.PI / 2);
  return addSnowMesh(parent, geo, x, y + 0.06, z);
}

// 几何建造工厂（全面接入共享单位几何体池，仅极少数带描边或锥台柱单独建缓冲！）
function box(p, x, y, z, w, h, d, c, o = {}) {
  const geo = o.edge ? new THREE.BoxGeometry(w, h, d) : UNIT_BOX_GEO;
  const m = new THREE.Mesh(geo, o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (!o.edge) m.scale.set(w, h, d);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat));
  p.add(m); return m;
}
function cyl(p, x, y, z, rt, rb, h, c, o = {}) {
  const seg = o.seg || (IS_MOBILE ? 10 : 14);
  const sameR = Math.abs(rt - rb) < 0.0001;
  const geo = sameR ? getUnitCylGeo(seg) : new THREE.CylinderGeometry(rt, rb, h, seg);
  const m = new THREE.Mesh(geo, o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (sameR) m.scale.set(rt, h, rt);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function sphere(p, x, y, z, r, c, o = {}) {
  const m = new THREE.Mesh(UNIT_SPHERE_GEO, o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  m.scale.set(r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1));
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function pitchedRoof(p, x, y, z, w, d, h, c, axis = 'x') {
  const span = axis === 'x' ? d + 0.8 : w + 0.8;
  const depth = axis === 'x' ? w + 0.8 : d + 0.8;
  const s = new THREE.Shape();
  s.moveTo(-span / 2, 0); s.lineTo(0, h); s.lineTo(span / 2, 0); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  if (axis === 'x') geo.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(geo, MAT(c, { roughness: 0.82 }));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  p.add(m);
  addSnowPitch(p, x, y, z, w, d, h, axis);
  return m;
}
function prism(p, x, y, z, w, h, d, c, o = {}) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const m = new THREE.Mesh(geo, o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry;
  m.castShadow = true; m.receiveShadow = true;
  p.add(m); return m;
}
// 经典校园木条靠背+深色弧形金属扶手长椅（参照《独家记忆》实拍，0 新增纹理）
const BENCH_WOOD_MATS = [
  MAT(0xA67244, { roughness: 0.78 }),
  MAT(0x98643A, { roughness: 0.80 }),
  MAT(0xB17C4C, { roughness: 0.76 }),
];
const BENCH_IRON_MAT = MAT(0x282C32, { roughness: 0.48, metalness: 0.55 });
const BENCH_ARM_GEO = new THREE.TorusGeometry(0.24, 0.024, 6, 12, Math.PI * 1.05);
const BENCH_SHADOW_MAT = new THREE.MeshBasicMaterial({ color: 0x161D18, transparent: true, opacity: 0.24, depthWrite: false });
const VEHICLE_SHADOW_MAT = new THREE.MeshBasicMaterial({ color: 0x141A18, transparent: true, opacity: 0.30, depthWrite: false });
const BENCH_SHADOW_GEO = new THREE.PlaneGeometry(1, 1);
BENCH_SHADOW_GEO.rotateX(-Math.PI / 2);
function bench(p, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z); g.rotation.y = ry; p.add(g);
  // 4 根微色差坐面木板条
  for (let i = 0; i < 4; i++) {
    const dz = -0.18 + i * 0.125;
    box(g, 0, 0.46, dz, 2.24, 0.042, 0.098, 0, { mat: BENCH_WOOD_MATS[i % BENCH_WOOD_MATS.length] });
  }
  // 3 根微后倾靠背木板条
  for (let i = 0; i < 3; i++) {
    const dy = 0.68 + i * 0.135;
    const dz = -0.26 - i * 0.036;
    box(g, 0, dy, dz, 2.24, 0.096, 0.038, 0, { mat: BENCH_WOOD_MATS[(i + 1) % BENCH_WOOD_MATS.length], rx: -0.22 });
  }
  // 两侧铸铁弧形腿架、斜撑与圆弧扶手
  for (const sx of [-0.94, 0.94]) {
    box(g, sx, 0.24,  0.19, 0.065, 0.48, 0.065, 0, { mat: BENCH_IRON_MAT, rx: 0.12 });
    box(g, sx, 0.24, -0.20, 0.065, 0.48, 0.065, 0, { mat: BENCH_IRON_MAT, rx: -0.12 });
    box(g, sx, 0.43,  0.00, 0.055, 0.055, 0.54, 0, { mat: BENCH_IRON_MAT });
    box(g, sx, 0.74, -0.28, 0.055, 0.56, 0.055, 0, { mat: BENCH_IRON_MAT, rx: -0.22 });
    const arm = new THREE.Mesh(BENCH_ARM_GEO, BENCH_IRON_MAT);
    arm.position.set(sx, 0.47, 0.02);
    arm.rotation.y = Math.PI / 2;
    arm.castShadow = !IS_MOBILE;
    g.add(arm);
  }
  // 中央加固横撑
  box(g, 0, 0.42, 0.02, 1.88, 0.04, 0.05, 0, { mat: BENCH_IRON_MAT, cast: false });
  // 柔和双层接触阴影（内芯深、外缘柔，随雨天自动减弱，低画质保留）
  const shOuter = new THREE.Mesh(BENCH_SHADOW_GEO, BENCH_SHADOW_MAT);
  shOuter.position.set(0, 0.018, -0.02);
  shOuter.scale.set(2.44, 1, 0.82);
  g.add(shOuter);
  const shInner = new THREE.Mesh(BENCH_SHADOW_GEO, BENCH_SHADOW_MAT);
  shInner.position.set(0, 0.021, -0.02);
  shInner.scale.set(2.12, 1, 0.52);
  g.add(shInner);
  return g;
}
// 通用实心落地石台阶构建器（每级自 baseY 实心筑至对应踏面，彻底杜绝楼梯悬空、超界或吞门柱！）
function addSolidStairs(parent, { x, z, baseY = 0, width, steps, totalH, depth, dirX = 0, dirZ = 0, color = 0xDFD7C8, flare = 0 }) {
  const stepH = totalH / steps;
  const stepD = depth / steps;
  for (let i = 0; i < steps; i++) {
    // i=0 最靠近平台最高级，i=steps-1 最外侧最低级
    const h = totalH - i * stepH;
    const dist = (i + 0.5) * stepD;
    const sx = x + dirX * dist;
    const sz = z + dirZ * dist;
    const w = width + i * flare;
    const bw = dirX !== 0 ? stepD + 0.04 : w;
    const bd = dirZ !== 0 ? stepD + 0.04 : w;
    box(parent, sx, baseY + h / 2, sz, bw, h, bd, color);
  }
}
const snowCapGeo = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.44);
// v56/v90 共享 Y 形三分叉树干几何体（0 新增纹理、3 档涂白高度 0.36/0.29/0.22 + 原木色，供示范段样树自然错落复用）
const TRUNK_WW_STD_GEO = createBranchedTrunkGeometry({ whitewash: true, whiteFrac: 0.36 });
const TRUNK_WW_MID_GEO = createBranchedTrunkGeometry({ whitewash: true, whiteFrac: 0.29 });
const TRUNK_WW_TALL_GEO = createBranchedTrunkGeometry({ whitewash: true, whiteFrac: 0.22 });
const TRUNK_BARK_GEO = createBranchedTrunkGeometry({ whitewash: false });
const TRUNK_VC_MAT = MAT(0xFFFFFF, { vertexColors: true, roughness: 0.92 });
const campusTreePitCandidates = [];
const campusCrown = makeCrown(false), avenueCrown = makeCrown(true);
const avenueBoughs = makeBoughs();
const v56TrunkStats = { whitewashed: 0, bark: 0, pine: 0 };
const v90DemoTrees = [];
// 带层次感的乔木/涂白梧桐/垂柳/樱花/桃花/松柏（Y 形分叉涂白树干 + 示范段 8 棵近景样树分叉/冠幅/透天光/涂白微差 + 冬雪褪叶露枝 + 雷雨摇曳！）
function tree(p, x, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z); p.add(g);
  const tid = treeIdxCounter++;
  const demoHit = (o.avenue && p === campus) ? matchDemoPlaneSpec(x, z) : null;
  const dSpec = demoHit ? demoHit.spec : null;
  const th = dSpec ? dSpec.th : (o.avenue ? 3.65 + 0.29 * Math.cos(tid * 1.87) : (o.h || (2.1 + rnd() * 0.7)));
  if (o.pine) {
    v56TrunkStats.pine++;
    const barkCol = tid % 2 === 0 ? 0x684E39 : 0x5E4735;
    cyl(g, 0, th / 2, 0, 0.16, 0.27, th, barkCol, { seg: 7 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.2, 8), MAT(0x3B6844, leafMatOpts));
    c1.position.y = th + 1.0; c1.castShadow = true; c1.receiveShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 8), MAT(0x477750, leafMatOpts));
    c2.position.y = th + 2.5; c2.castShadow = true; c2.receiveShadow = true; g.add(c2);
    addSnowMesh(g, new THREE.ConeGeometry(1.12, 1.45, 8), 0, th + 3.16, 0);
    swayTrees.push({ g, phase: tid * 1.1, amp: 0.65 });
    return g;
  }
  const r = dSpec ? dSpec.r : (o.avenue ? 2.52 + 0.22 * Math.sin(tid * 2.37) : (o.r || (1.8 + rnd() * 0.65)));
  const trunkGeo = o.whitewash
    ? (dSpec
      ? (dSpec.wwTier === 0 ? TRUNK_WW_STD_GEO : (dSpec.wwTier === 1 ? TRUNK_WW_MID_GEO : TRUNK_WW_TALL_GEO))
      : (th >= 3.3 ? TRUNK_WW_TALL_GEO : TRUNK_WW_STD_GEO))
    : TRUNK_BARK_GEO;
  const trunkTotalH = th + Math.min(r * 0.54, 1.32);
  const trunkScaleXZ = Math.max(0.84, Math.min(1.42, r * 0.58));
  const trunkMesh = new THREE.Mesh(trunkGeo, TRUNK_VC_MAT);
  trunkMesh.scale.set(trunkScaleXZ, trunkTotalH, trunkScaleXZ);
  trunkMesh.rotation.y = (tid * 2.399 + (dSpec ? dSpec.rotOffset : 0)) % (Math.PI * 2);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  g.add(trunkMesh);
  if (o.avenue) {
    const branches = new THREE.Mesh(avenueBoughs, TRUNK_VC_MAT);
    branches.rotation.y = (x > 17.5 ? Math.PI : 0) + (Math.abs(z - 84) < 2.5 ? 0.62 : (dSpec ? dSpec.rotOffset : 0.13 * Math.sin(tid)));
    // v95：全校所有梧桐高枝统一按 th/3.65 与主干粗细同步缩放，彻底根治非示范段树枝浮空脱节
    const bScaleXZ = Math.max(0.84, Math.min(1.12, trunkScaleXZ * 0.92));
    branches.scale.set(bScaleXZ, th / 3.65, bScaleXZ);
    branches.castShadow = branches.receiveShadow = true;
    g.add(branches);
  }
  if (dSpec) {
    g.userData.demoPlane = { index: demoHit.index, x, z, th, r, wwTier: dSpec.wwTier, canopyGap: dSpec.canopyGap };
    v90DemoTrees.push(g.userData.demoPlane);
  }
  if (o.whitewash) v56TrunkStats.whitewashed++;
  else v56TrunkStats.bark++;
  if (o.pit === true && p === campus) {
    campusTreePitCandidates.push({ x, z, y: 0.555, scale: Math.max(0.92, Math.min(1.14, r * 0.58)) });
  }
  const sy = o.willow ? 1.18 : 0.86;
  const keepInWinter = !o.blossom && !o.willow && !o.deciduous && (tid % 6 === 0);
  const baseLeafMat = o.leaf !== undefined ? MAT(o.leaf, leafVCMatOpts) : summerLeafVCMats[Math.floor(rnd() * summerLeafVCMats.length)];
  const addCluster = (cx, cy, cz, cr, csy = sy, cast = true, limb = '') => {
    // v95 根治错配：全校大树树冠统一采用交叉微拱枝叶扇面 leafClusterGeo 配透明镂空 canopyLeafTexV94，杜绝球壳 UV 横向拉伸毛刺！
    const m = new THREE.Mesh(leafClusterGeo, baseLeafMat);
    // 梧桐的三簇侧冠顺主枝展开；示范段 8 棵样树通过 canopyGap/upperLift 露出枝间透天光，绝不碰门牌与横幅。
    if (o.avenue && limb) {
      const inward = x < 17.5 ? 1 : -1;
      const high = limb === 'upper', front = limb === 'front';
      const gap = dSpec ? dSpec.canopyGap : 0;
      const lift = dSpec ? dSpec.upperLift : 0;
      cx = inward * ((high ? 3.05 : front ? 2.02 : 0.82) - gap * (high ? 1.18 : 0.62));
      cy = (high ? 6.38 + lift : front ? 5.88 + lift * 0.55 : 5.62 + lift * 0.35) + 0.22 * Math.cos(tid);
      cz = (high ? -0.15 : front ? 1.38 : -1.36) + 0.30 * Math.sin(tid * 2);
      cr = ((high ? 1.88 : 1.76) + 0.14 * Math.sin(tid)) * (1 - gap * 0.30);
      csy = high ? 0.78 : 0.84;
    }
    if (o.avenue && Math.abs(z - 84) < 2.5 && limb) {
      // 红横幅上沿 5.18 m，横枝从背面绕过，叶片留出可读空间。
      cz -= 1.32;
      cy += 0.72;
    }
    m.position.set(cx, cy, cz);
    const kR = cr * 1.12;
    m.scale.set(kR, kR * Math.max(0.76, csy), kR * (0.94 + rnd() * 0.12));
    m.rotation.set((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.35);
    m.castShadow = cast; m.receiveShadow = true;
    g.add(m);
    return registerFoliage(m, keepInWinter && !(limb && o.avenue));
  };
  addCluster(0, th + r * 0.78, 0, r * 0.92, sy, true);
  if (keepInWinter) {
    addSnowMesh(g, snowCapGeo, 0, th + r * 0.78 + 0.08, 0, { sx: r * 0.96, sy: r * sy * 0.98, sz: r * 0.96 });
  } else {
    const twG = new THREE.Group();
    twG.visible = false;
    const bCount = r > 1.65 ? 5 : 4;
    for (let bi = 0; bi < bCount; bi++) {
      const a = (bi / bCount) * Math.PI * 2 + (tid % 5) * 0.35;
      const bLen = r * (1.05 + (bi % 2) * 0.28);
      const tilt = 0.56 + (bi % 3) * 0.14;
      const bg = new THREE.Group();
      bg.position.set(0, th - 0.05, 0);
      bg.rotation.y = a;
      bg.rotation.z = tilt;
      cyl(bg, 0, bLen * 0.5, 0, 0.035, 0.095, bLen, 0x5B4638, { seg: 5, cast: true });
      box(bg, -0.04, bLen * 0.56, 0, 0.09, bLen * 0.72, 0.12, 0, { mat: snowMat, cast: false });
      sphere(bg, -0.05, bLen * 0.88, 0, 0.24 + (bi % 2) * 0.08, 0, { mat: snowMat, sy: 0.52, cast: false });
      const sub = new THREE.Group();
      sub.position.set(0, bLen * 0.54, 0);
      sub.rotation.z = -0.52;
      sub.rotation.y = 0.45;
      cyl(sub, 0, bLen * 0.26, 0, 0.022, 0.05, bLen * 0.52, 0x5B4638, { seg: 4, cast: false });
      sphere(sub, 0, bLen * 0.48, 0, 0.18, 0, { mat: snowMat, sy: 0.55, cast: false });
      bg.add(sub);
      twG.add(bg);
    }
    sphere(twG, 0, th + 0.18, 0, 0.34, 0, { mat: snowMat, sy: 0.55, cast: false });
    g.add(twG);
    winterTwigGroups.push(twG);
  }
  if (o.willow) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      registerFoliage(cyl(g, Math.cos(a) * r * 0.72, th + 0.5, Math.sin(a) * r * 0.72, 0.04, 0.12, 2.2, 0x82AB6B, { seg: 5, cast: false }), false);
    }
  } else if (o.blossom) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
      const d = r * (0.42 + rnd() * 0.35);
      const bm = new THREE.Mesh(leafClusterGeo, MAT(o.blossom, { ...leafVCMatOpts, vertexColors: false, roughness: 0.82 }));
      bm.position.set(Math.cos(a) * d, th + r * 0.76 + (rnd() - 0.45) * 0.85, Math.sin(a) * d);
      const br = r * (0.36 + rnd() * 0.14);
      bm.scale.set(br, br * 0.82, br);
      bm.castShadow = false; bm.receiveShadow = true;
      g.add(bm);
      registerBlossom(bm);
    }
  } else {
    const a0 = rnd() * Math.PI * 2;
    addCluster(Math.cos(a0) * r * 0.52, th + r * 0.54, Math.sin(a0) * r * 0.52, r * 0.62, 0.78, true, 'front');
    addCluster(Math.cos(a0 + 2.15) * r * 0.48, th + r * 0.60, Math.sin(a0 + 2.15) * r * 0.48, r * 0.56, 0.80, false, 'rear');
    if (r > 1.55) {
      addCluster(Math.cos(a0 + 4.35) * r * 0.42, th + r * 0.96, Math.sin(a0 + 4.35) * r * 0.42, r * 0.52, 0.75, false, 'upper');
    }
  }
  swayTrees.push({ g, phase: tid * 0.85, amp: o.willow ? 1.25 : 1.0 });
  return g;
}

function registerClickable(obj, { title, filter, pinName, pinPos, pinColor = '#244F45', priority = 6, tier = 1, era = 'both' }) {
  obj.traverse((ch) => {
    if (ch.isMesh) { ch.userData.drawerTitle = title; ch.userData.drawerFilter = filter; clickableMeshes.push(ch); }
  });
  if (pinName && pinPos) {
    const anchor = new THREE.Object3D(); anchor.position.set(...pinPos); campus.add(anchor);
    const el = document.createElement('button'); el.className = 'pin';
    el.innerHTML = `<span class="dot" style="background:${pinColor}"></span><span>${esc(pinName)}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openDrawerAsync(title, filter);
    });
    pinsLayer.appendChild(el);
    pinRegistry.push({ el, anchor, priority, tier, era, title, filter, pinPos });
  }
}

// 全校共享立体篮球架工厂（稳固底座+立柱+斜探挑臂+白篮板红边框红瞄准方框+醒目橙红金属篮圈+洁白锥形网格篮网！）
const HOOP_RIM_GEO = new THREE.TorusGeometry(0.24, 0.032, 6, 14);
const HOOP_NET_GEO = new THREE.CylinderGeometry(0.22, 0.125, 0.36, 10, 1, true);
const hoopRimMat = MAT(0xE45724, { roughness: 0.38, metalness: 0.42 });
const hoopNetMat = MAT(0xFAF8F3, { roughness: 0.85, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
const hoopRedMat = MAT(0xC83A2E, { roughness: 0.55 });
function addBasketballHoop(parent, x, z, rotY = 0, poleCol = 0x3B6B58, scale = 1.0) {
  const hg = new THREE.Group();
  hg.position.set(x, 0, z);
  hg.rotation.y = rotY;
  hg.scale.setScalar(scale);
  // 底座配重箱 + 主立柱 + 向球场前探斜挑臂（局部 +Z 朝向球场内！）
  box(hg, 0, 0.32, -0.18, 0.62, 0.64, 0.72, poleCol);
  box(hg, 0, 1.38, -0.08, 0.20, 2.48, 0.20, poleCol);
  box(hg, 0, 2.52, 0.28, 0.16, 0.16, 0.76, poleCol, { rx: -0.18 });
  // 篮板（白底 + 醒目红边框 + 居中红瞄准方框）
  box(hg, 0, 2.60, 0.62, 1.46, 0.96, 0.09, 0xFAF8F4);
  box(hg, 0, 3.06, 0.67, 1.46, 0.05, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg, 0, 2.14, 0.67, 1.46, 0.05, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg, -0.71, 2.60, 0.67, 0.05, 0.94, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg,  0.71, 2.60, 0.67, 0.05, 0.94, 0.02, 0, { mat: hoopRedMat, cast: false });
  // 居中红色投篮小方框
  box(hg, 0, 2.64, 0.675, 0.46, 0.04, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg, 0, 2.34, 0.675, 0.46, 0.04, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg, -0.22, 2.49, 0.675, 0.04, 0.32, 0.02, 0, { mat: hoopRedMat, cast: false });
  box(hg,  0.22, 2.49, 0.675, 0.04, 0.32, 0.02, 0, { mat: hoopRedMat, cast: false });
  // 橙红篮圈固定托架 + 立体金属篮圈 + 白色锥形编织篮网！
  box(hg, 0, 2.32, 0.72, 0.14, 0.08, 0.14, 0, { mat: hoopRimMat, cast: false });
  const rim = new THREE.Mesh(HOOP_RIM_GEO, hoopRimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.34, 0.96);
  hg.add(rim);
  const net = new THREE.Mesh(HOOP_NET_GEO, hoopNetMat);
  net.position.set(0, 2.14, 0.96);
  hg.add(net);
  parent.add(hg);
  return hg;
}

const lodTargets = {};
function makeBlock(parent, { x, z, w, h, d, floors = 5, cols = 10, endCols = null, wall = '#F3EFE6', win = '#7697AF', grid = false, tealStripes = false, kind = 'teaching', motto = null, pitched = false, pitchAxis = 'x', roofColor = 0xD6CEBF, pitchColor = 0x6F675E }) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z);
  const lowProxy = new THREE.Group();
  lowProxy.name = 'lowProxy';
  g.add(lowProxy);
  const realEndCols = endCols !== null ? endCols : (motto ? Math.max(4, Math.round(cols * 0.5)) : Math.max(3, Math.min(18, Math.round(cols * (d / w)))));
  const sideMat = makeFacadeMat({ floors, cols, wall, win, grid, tealStripes, kind });
  const endMat = motto
    ? makeFacadeMat({ floors, cols: realEndCols, wall, win, grid, tealStripes, kind, motto })
    : makeFacadeMat({ floors, cols: realEndCols, wall, win, grid, tealStripes, kind });
  const roofMat = MAT(roofColor, { roughness: 0.86 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [endMat, endMat, roofMat, roofMat, sideMat, sideMat]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), edgeMat));
  lowProxy.add(body);
  addContactShadow(g, 0, 0, w, d, 0.03);
  box(lowProxy, 0, 0.4, 0, w + 0.45, 0.8, d + 0.45, 0xC6BEB0);
  if (pitched) pitchedRoof(g, 0, h, 0, w, d, Math.min(2.8, h * 0.3), pitchColor, pitchAxis);
  else {
    box(lowProxy, 0, h + 0.3, 0, w + 0.3, 0.62, d + 0.3, 0xE6DFD2);
    addSnowBox(g, 0, h + 0.75, 0, w + 0.34, 0.28, d + 0.34);
    // 屋顶楼梯间小机房（建筑比例层次）
    if (h >= 11) {
      const mw = Math.min(4.2, w * 0.22), md = Math.min(3.5, d * 0.4);
      box(lowProxy, w * 0.22, h + 1.1, 0, mw, 1.4, md, 0xDDD6C8);
      addSnowBox(g, w * 0.22, h + 1.91, 0, mw + 0.18, 0.22, md + 0.18);
    }
  }
  g.userData.lowProxy = lowProxy;
  g.userData.endMat = endMat;
  parent.add(g); return g;
}

// 过滤辅助：彻底避开招生海报与会议照，优先展示验真校园实景
const noPoster = (p) => !/招生|问答|初升高|小升初|宣讲|家长会|督导|研讨|会议|座谈|投票|分数线|防汛|安全教育|工作会/.test(p.t);
const uniq = (arr) => { const s = new Set(); return arr.filter((p) => !s.has(p.p) && s.add(p.p)); };
const F = {
  lm: (k) => () => uniq(getPhotos().filter((p) => p.l === k)),
  gate: () => uniq(getPhotos().filter((p) => p.l === 'gate')),
  pool: () => uniq(getPhotos().filter((p) => p.l === 'pool')),
  library: () => uniq(getPhotos().filter((p) => p.l === 'library')),
  hall: () => uniq(getPhotos().filter((p) => p.l === 'hall')),
  dorm: () => uniq(getPhotos().filter((p) => p.l === 'dorm')),
  canteen: () => uniq(getPhotos().filter((p) => p.l === 'canteen')),
  playground: () => uniq(getPhotos().filter((p) => p.l === 'playground')),
  middle: () => uniq([...getPhotos().filter((p) => p.l === 'teaching'), ...getPhotos().filter((p) => !p.f && noPoster(p) && /中学|高中|初中|高三|初三|成人礼|课堂/.test(p.t))]),
  primary: () => uniq([...getPhotos().filter((p) => p.l === 'campus'), ...getPhotos().filter((p) => !p.f && noPoster(p) && /小学|附小|少先队|一年级|六一/.test(p.t))]),
  intl: () => {
    const curated = getPhotosForUnifiedLandmark(getPhotos(), 'intl');
    const act = getPhotos().filter((p) => !p.f && noPoster(p) && /国际|外教|英语|戏剧/.test(p.t));
    return uniq([...curated, ...act]);
  },
  lab: () => uniq(getPhotos().filter((p) => !p.f && noPoster(p) && /实验|科创|科技节|科学|化学|物理/.test(p.t))),
  admin: () => uniq([...getPhotos().filter((p) => p.l === 'library'), ...getPhotos().filter((p) => p.l === 'campus')]),
  kinder: () => uniq([...getPhotos().filter((p) => p.l === 'campus'), ...getPhotos().filter((p) => !p.f && /幼儿园|美乐|六一/.test(p.t))]),
};

/* ---------- 1:1 校园 100 亩轮廓草坪底盘、白围墙、林荫路网与周边淡化红顶民居 ---------- */
{
  // 对照 2014 规划图与 2025 卫星图轮廓（约 100 亩，南宽花园、北延狭长）
  const s = new THREE.Shape();
  s.moveTo(-54, -96); s.lineTo(44, -96); s.lineTo(50, -34); s.lineTo(52, 56);
  s.lineTo(56, 118); s.lineTo(36, 134); s.lineTo(-14, 134); s.lineTo(-22, 74);
  s.lineTo(-56, 56); s.lineTo(-56, -42); s.closePath();
  campusLawnMat = MAT(0xC5D5B8, { map: surfGrass.map, bumpMap: surfGrass.bumpMap, bumpScale: 0.12, roughness: 0.94 });
  const lawn = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.58, bevelEnabled: false }), campusLawnMat);
  lawn.rotation.x = Math.PI / 2; lawn.position.y = 0.55; lawn.receiveShadow = true;
  campus.add(lawn);
  // 下雪天草坪柔和薄雪薄霜层（位于道路 0.57 与操场 0.61 下方，仅轻覆草坪！）
  const lawnSnow = addSnowMesh(campus, new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), 0, 0.566, 0, { rx: Math.PI / 2, mat: snowSoftMat });
  lawnSnow.receiveShadow = true;

  // 校内柔和石灰主干道与广场（挂程序化沥青颗粒/石材方砖凹凸肌理 + 主干道路缘石与斑马线，人眼近看零塑料感！）
  const rMat = MAT(0xE0D9CB, { map: surfAsphalt.map, bumpMap: surfAsphalt.bumpMap, bumpScale: 0.08, roughness: 0.90 });
  const pMat = MAT(0xEAE3D6, { map: surfPaver.map, bumpMap: surfPaver.bumpMap, bumpScale: 0.11, roughness: 0.86 });
  const planeRoad = rMat.clone();
  avenueDay = avenueSurface(planeRoad);
  realismV94 = installCampusRealismV94({
    leafMats: [
      ...springLeafVCMats, ...summerLeafVCMats, ...autumnLeafVCMats, ...winterLeafVCMats,
    ],
    roadMats: [rMat, pMat],
    grassMats: [campusLawnMat],
    isMobile: IS_MOBILE,
  });
  const curbMat = MAT(0xCFC7B8, { roughness: 0.88 });
  const road = (x, z, w, d, mat = rMat) => box(campus, x, 0.57, z, w, 0.08, d, 0, { mat, cast: false });
  road(20, 118, 34, 16, pMat);       // 校门内广场
  road(19.2, 106, 6.8, 26);          // 进校主大道（连大花园）
  road(17.5, 72, 6.4, 56, planeRoad);           // 梧桐林荫大道（紧贴女生公寓西墙笔直贯通向北，直望老图书馆广场与操场东侧，绝不撞中学部背面！）
  // 示范段（中学部东台阶边 / 梧桐大道两侧排水沟 / 校门门槛）克制排水篦子与台阶底微暗线（0 新增纹理、仅 1 次 InstancedMesh）
  {
    const grates = [
      // 梧桐道两侧路缘排水口（按实拍间断分布，俯瞰不显大块污渍）
      [14.48, 0.614, 66.2, 0.30, 0.016, 0.68],
      [14.48, 0.614, 78.4, 0.30, 0.016, 0.68],
      [14.48, 0.614, 90.6, 0.30, 0.016, 0.68],
      [20.52, 0.614, 71.0, 0.30, 0.016, 0.68],
      [20.52, 0.614, 83.2, 0.30, 0.016, 0.68],
      // 中学部东门台阶底缘微暗接缝与排水槽
      [15.66, 0.614, 53.6, 0.24, 0.014, 6.0],
      // 行政楼大门台阶底微暗过渡带
      [19.95, 0.638, 42.0, 0.24, 0.012, 11.2],
      // 进校大道近校门排水横沟
      [19.2, 0.614, 110.2, 6.1, 0.014, 0.26],
    ];
    const grateMat = MAT(0x5A5F62, { roughness: 0.72, metalness: 0.36 });
    const grateIM = new THREE.InstancedMesh(UNIT_BOX_GEO, grateMat, grates.length);
    const gm = new THREE.Matrix4();
    grates.forEach(([gx, gy, gz, gw, gh, gd], idx) => {
      grateIM.setMatrixAt(idx, gm.makeScale(gw, gh, gd).setPosition(gx, gy, gz));
    });
    grateIM.receiveShadow = true;
    campus.add(grateIM);
  }
  road(-4, 43.8, 92, 5.4);           // 操场南横向主干道（中学部北门前，向西走到尽头直抵实验楼与长条公共厕所！）
  road(21.0, -2, 5.4, 130);          // 操场东主道（直通国际部门口、篮球场东侧与美乐幼儿园接送路口）
  road(-22, -16, 5.8, 120);          // 操场西林荫大道（小学部、老泳池、小卖部）
  road(-25.5, -66, 5.4, 48);         // 北区干饭主大道（夹在男生公寓与一二食堂正中间！）
  road(4, -37.8, 60, 4.4);           // 操场北横向大道（连接篮球场草垛外沿、东主道与西主道）
  road(-30.5, -46.2, 18, 3.8);       // 男生公寓南侧短横道（连西主道、小卖部/生活楼北沿与干饭大道）
  road(24, 42, 10, 22, pMat);        // 行政楼前广场（乒乓球台所在）
  road(0, 36.5, 34, 10.2, pMat);     // 中学部北喷泉与师魂亭广场
  // 主干道精致矮路缘石（营造近景道路立体边界，高 0.11 不绊视野）
  for (const [cx, cz, cw, cd] of [
    [14.2, 74, 0.24, 46], [20.8, 72, 0.24, 34], // 梧桐林荫道两侧
    [15.7, 106, 0.24, 18], [22.7, 106, 0.24, 16], // 进校主大道两侧
    [-25.0, -24, 0.24, 26], [-19.0, -22, 0.24, 42], // 操场西林荫道
    [23.8, -10, 0.24, 56], // 操场东主道
    [-4, 46.6, 54, 0.24], // 操场南横向主道南缘
  ]) {
    box(campus, cx, 0.62, cz, cw, 0.11, cd, 0, { mat: curbMat, cast: false });
  }
  // 小学部南端西主道斑马线（1:1 卫星图）+ 梧桐大道北口斑马线
  for (let xi = -2; xi <= 2; xi++) box(campus, -22 + xi * 0.95, 0.62, 36.5, 0.42, 0.03, 2.4, 0xF7F4EC, { cast: false });
  for (let xi = -2; xi <= 2; xi++) box(campus, 17.5 + xi * 1.0, 0.62, 56.5, 0.44, 0.03, 2.3, 0xF7F4EC, { cast: false });

  // 校园围墙（白墙灰顶）
  const wallMat = MAT(0xEDE8DE);
  box(campus, 48, 1.5, -20, 0.6, 2.2, 150, 0, { mat: wallMat, cast: false });
  box(campus, -55, 1.5, -20, 0.6, 2.2, 150, 0, { mat: wallMat, cast: false });
  box(campus, -4, 1.5, -95, 100, 2.2, 0.6, 0, { mat: wallMat, cast: false });

  // v56/v95 校外周边街区、机场路绿化带、公交站亭与大底盘（校外行道树统一镂空真树冠，灌木与雪帽用平滑有机几何，0 新增纹理！）
  v56Surroundings = buildSurroundings({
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
    isMobile: IS_MOBILE,
  });
}

// 高清五星红旗与盐外金黄校旗共享贴图 + 细分段波浪旗面构建（2 张 128×84 极轻量贴图，迎风动态飘扬！）
function makeFlagTex(isChina) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 84;
  const ctx = c.getContext('2d');
  if (isChina) {
    ctx.fillStyle = '#D4221C'; ctx.fillRect(0, 0, 128, 84);
    const drawStar = (cx, cy, r, rot = -Math.PI / 2) => {
      ctx.fillStyle = '#F7DC4A';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? r : r * 0.4;
        const a = rot + (i * Math.PI) / 5;
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };
    drawStar(22, 22, 11.5);
    drawStar(42, 10, 3.8, -0.35);
    drawStar(49, 19, 3.8, -0.05);
    drawStar(48, 30, 3.8, 0.35);
    drawStar(40, 38, 3.8, 0.65);
  } else {
    ctx.fillStyle = '#E8C55A'; ctx.fillRect(0, 0, 128, 84);
    ctx.strokeStyle = '#244F45'; ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, 118, 74);
    ctx.fillStyle = '#244F45';
    ctx.beginPath(); ctx.arc(64, 42, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FAF5E6';
    ctx.font = 'bold 20px "Songti SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('盐', 64, 43);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const flagRedTex = makeFlagTex(true);
const flagSchoolTex = makeFlagTex(false);
const animatedFlags = [];
function createWaveFlag(w, h, tex, phaseOffset = 0) {
  const geo = new THREE.PlaneGeometry(w, h, 14, 6);
  // 旗杆端定在局部 x = 0，旗面自然向 +X 伸展飘扬！
  geo.translate(w / 2, 0, 0);
  const basePos = new Float32Array(geo.attributes.position.array);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  animatedFlags.push({ mesh, geo, basePos, w, phaseOffset });
  return mesh;
}
function updateWaveFlags(secT, isRainNow) {
  const freq = isRainNow ? 9.5 : 4.2;
  const amp = isRainNow ? 0.24 : 0.11;
  for (let i = 0; i < animatedFlags.length; i++) {
    const f = animatedFlags[i];
    if (!f.mesh.visible) continue;
    const pos = f.geo.attributes.position;
    const arr = pos.array, base = f.basePos;
    for (let v = 0; v < pos.count; v++) {
      const bi = v * 3;
      const bx = base[bi], by = base[bi + 1];
      const u = Math.max(0, bx / f.w); // 0=靠杆固定, 1=旗尾大幅飘扬
      const wave = Math.sin(u * 6.2 - secT * freq + f.phaseOffset + by * 0.9) * amp * (u * u * 0.7 + u * 0.3);
      const lift = Math.sin(u * 4.0 - secT * (freq * 0.6) + f.phaseOffset) * (amp * 0.22) * u;
      arr[bi] = bx;
      arr[bi + 1] = by + lift;
      arr[bi + 2] = wave;
    }
    pos.needsUpdate = true;
  }
}

/* ---------- [1] 中心：300米田径场（紧凑真实比例）+ 1:1 复原斜顶主席台 + 对称双升旗台 + 花台白栏 + 两排涂白树 ---------- */
const playBalls = new THREE.Group();
campus.add(playBalls);
let flagRed, flagSchool, flagGate;
{
  const tg = new THREE.Group(); tg.position.set(0, 0.61, 0);
  const track = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 62), new THREE.MeshStandardMaterial({ map: makeTrackTex(), roughness: 0.92 }));
  track.receiveShadow = true; tg.add(track);
  // 冬雪天 300 米田径场内场草坪与跑道覆雪（彻底消除冬天刺眼翠绿足球场，保留淡淡球场线条轮廓！）
  {
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 512;
    const sctx = sc.getContext('2d');
    sctx.clearRect(0, 0, 256, 512);
    // 操场四周红跑道轻覆薄霜白雾，内场绿茵铺实洁白冬雪
    sctx.fillStyle = 'rgba(240, 246, 252, 0.48)';
    sctx.fillRect(0, 0, 256, 512);
    sctx.fillStyle = 'rgba(244, 248, 253, 0.94)';
    sctx.fillRect(42, 120, 172, 272);
    sctx.strokeStyle = 'rgba(182, 198, 214, 0.55)';
    sctx.lineWidth = 2;
    sctx.strokeRect(46, 126, 164, 260);
    sctx.beginPath(); sctx.moveTo(46, 256); sctx.lineTo(210, 256); sctx.stroke();
    sctx.beginPath(); sctx.arc(128, 256, 22, 0, Math.PI * 2); sctx.stroke();
    const stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace;
    const trackSnowMat = new THREE.MeshStandardMaterial({ map: stex, transparent: true, roughness: 0.92, depthWrite: false });
    addSnowMesh(tg, new THREE.PlaneGeometry(34, 62), 0, 0.075, 0, { rx: -Math.PI / 2, mat: trackSnowMat });
  }
  // 南北白色立体球门 + 南红半圆区 2 张羽毛球/排球网（供课间/下午对打羽毛球！）
  const gMat = MAT(0xFFFFFF, { roughness: 0.45 });
  for (const gz of [-16.5, 16.5]) {
    box(tg, -2.4, 0.95, gz, 0.2, 1.9, 0.2, 0, { mat: gMat });
    box(tg, 2.4, 0.95, gz, 0.2, 1.9, 0.2, 0, { mat: gMat });
    box(tg, 0, 1.85, gz, 5.0, 0.2, 0.2, 0, { mat: gMat });
  }
  // 南端红半圆区两张羽毛球网（西网 x=-0.5，东网 x=4.6）
  for (const ncx of [-0.5, 4.6]) {
    for (const vx of [ncx - 1.85, ncx + 1.85]) cyl(tg, vx, 0.90, 20.6, 0.042, 0.042, 1.72, 0xDCE2E8, { seg: 6, cast: false });
    box(tg, ncx, 1.38, 20.6, 3.7, 0.56, 0.04, 0xFAF8F3, { matOpts: { transparent: true, opacity: 0.72 }, cast: false });
    box(tg, ncx, 1.66, 20.6, 3.76, 0.06, 0.06, 0xFFFFFF, { cast: false });
  }
  // 1:1 实拍老照「斜顶主席台」（2003.4.4 原照：浅暖粉基座 + 蓝背景红横幅 + 前高后低向操场翘起14°斜顶 + 左右小楼梯 + 顶后大树）
  box(tg, -19.0, 0.9, 0, 4.4, 1.8, 13.0, 0xEADED2);
  // 蓝背景板 + 顶红横幅
  const bdMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['成都市盐道街外语学校'], { bg: '#2B6CB0', fg: '#F7F5F0', font: 'bold 46px "Songti SC", serif' }) });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 2.5), bdMat);
  bd.position.set(-20.4, 3.05, 0); bd.rotation.y = Math.PI / 2; tg.add(bd);
  box(tg, -20.6, 3.05, 0, 0.3, 2.7, 12.0, 0x2B6CB0);
  box(tg, -17.1, 4.55, 0, 0.16, 0.52, 12.2, 0xC82E24); // 红横幅
  // 前高后低、向操场方向(+X)斜翘起 14° 的大遮阳斜顶棚（rz=+0.24，前立柱严丝合缝顶于顶板下方零戳顶！）
  box(tg, -18.7, 4.95, 0, 5.6, 0.26, 13.6, 0x5B5853, { rz: 0.24 });
  addSnowBox(tg, -18.76, 5.19, 0, 5.72, 0.24, 13.72, { rz: 0.24 });
  for (const pz of [-5.4, 5.4]) cyl(tg, -17.2, 3.40, pz, 0.12, 0.12, 3.30, 0xEAE4D9, { seg: 8 });
  // 主席台左右两边实心落地小楼梯台阶（自地面筑至主席台顶 1.80，零悬空零出界！）
  addSolidStairs(tg, { x: -19.0, z: -6.5, baseY: 0, width: 3.2, steps: 5, totalH: 1.80, depth: 2.1, dirZ: -1, color: 0xDDD2C4 });
  addSolidStairs(tg, { x: -19.0, z:  6.5, baseY: 0, width: 3.2, steps: 5, totalH: 1.80, depth: 2.1, dirZ:  1, color: 0xDDD2C4 });
  // 左右对称双升旗台（左鲜红国旗 + 右浅黄校旗，18:30 自动降旗隐藏！）
  for (const fz of [-10.8, 10.8]) {
    box(tg, -18.6, 0.50, fz, 2.2, 1.0, 2.2, 0xE6DED2);
    cyl(tg, -18.6, 5.8, fz, 0.08, 0.12, 11.2, 0xD2D6DA, { seg: 8 });
    sphere(tg, -18.6, 11.5, fz, 0.16, 0xE8B34B);
  }
  flagRed = createWaveFlag(2.15, 1.38, flagRedTex, 0.0);
  flagRed.position.set(-18.6, 10.5, -10.8); flagRed.rotation.y = -Math.PI / 2; tg.add(flagRed);
  flagSchool = createWaveFlag(1.95, 1.24, flagSchoolTex, 1.7);
  flagSchool.position.set(-18.6, 10.2, 10.8); flagSchool.rotation.y = -Math.PI / 2; tg.add(flagSchool);

  // 1:1 实拍老照「操场东西两侧石砌高台花坛 + 多处上高台石台阶楼梯 + 白色矮护栏 + 台阶顶上种两排树！」
  const terraceH = 0.92;
  const fDotCols = [0xE36B6B, 0xF2CA52, 0xF09BB8, 0xFAF6EE];
  // 东侧高台（避开 3 处上台石楼梯口 z=-16, 0, 14）与 西侧高台（避开主席台和 2 处上台石楼梯口 z=-17, 17）
  const terraceSegs = [
    [18.8, -26.5, -18.2], [18.8, -13.8, -2.2], [18.8, 2.2, 11.8], [18.8, 16.2, 24.5],
    [-19.2, -25.5, -19.2], [-19.2, -14.8, -12.0], [-19.2, 12.0, 14.8], [-19.2, 19.2, 25.5],
  ];
  for (const [tx, z1, z2] of terraceSegs) {
    const len = z2 - z1, cz = (z1 + z2) / 2;
    box(tg, tx, terraceH / 2, cz, 2.6, terraceH, len, 0xC8BEB0); // 石砌挡墙高台
    registerGrass(box(tg, tx, terraceH + 0.08, cz, 2.35, 0.16, len - 0.2, 0x5A8E52, { cast: false })); // 台顶绿草花坛（四季变色覆雪）
    const railX = tx > 0 ? tx - 1.25 : tx + 1.25;
    for (let rz = z1 + 0.4; rz <= z2 - 0.3; rz += 2.6) {
      cyl(tg, railX, terraceH + 0.42, rz, 0.045, 0.045, 0.80, 0xF7F4EC, { seg: 6, cast: false });
    }
    box(tg, railX, terraceH + 0.80, cz, 0.07, 0.07, len, 0xF7F4EC, { cast: false });
    for (let kz = z1 + 1.0; kz < z2 - 0.6; kz += 2.6) {
      sphere(tg, tx + (tx > 0 ? -0.6 : 0.6), terraceH + 0.28, kz, 0.16, fDotCols[Math.abs(Math.round(kz)) % fDotCols.length], { cast: false });
    }
  }
  // 操场东西两边「上高台宽石台阶楼梯」（每处 5 级实心落地踏步，最高级严格齐平高台顶面 terraceH=0.92，绝不冒出高台！）
  const stairSpots = [
    [17.5, -16, 1], [17.5, 0, 1], [17.5, 14, 1],
    [-17.9, -17, -1], [-17.9, 17, -1],
  ];
  for (const [sx, sz, dir] of stairSpots) {
    addSolidStairs(tg, { x: sx + dir * 2.25, z: sz, baseY: 0, width: 3.5, steps: 5, totalH: terraceH, depth: 2.25, dirX: -dir, color: 0xE4DDD0 });
    for (const dz of [-1.85, 1.85]) box(tg, sx + dir * 1.12, terraceH / 2, sz + dz, 2.35, terraceH, 0.22, 0xD2C8B8);
  }

  // 主席台左右小楼梯顶层高台紧靠大树（2003 老照「楼梯顶层有树」，避让旗杆、屋檐与蓝拱长廊！）
  const tTopY = 0.55 + terraceH;
  const treeOnTerrace = (x, z, opts = {}) => { const g = tree(campus, x, z, opts); g.position.y = tTopY; return g; };
  treeOnTerrace(-19.8, -13.0, { whitewash: true, r: 1.32, h: 2.3 });
  treeOnTerrace(-19.8, 13.0, { whitewash: true, r: 1.32, h: 2.3 });

  // 足球（真实比例 r=0.17 配经典黑白五边形足球纹路，仅体育课/放学踢球时显示！）
  const soccerTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF8F4'; ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#20242A';
    const drawPatch = (cx, cy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };
    for (const [px, py] of [[16, 16], [48, 16], [80, 16], [112, 16], [32, 34], [64, 34], [96, 34], [0, 34], [128, 34], [16, 50], [48, 50], [80, 50], [112, 50]]) {
      drawPatch(px, py, 6.4);
    }
    ctx.strokeStyle = 'rgba(38,42,48,0.45)'; ctx.lineWidth = 1.2;
    for (let x = 0; x <= 128; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 16, 64); ctx.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const soccer = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 14, 10),
    new THREE.MeshStandardMaterial({ map: soccerTex, roughness: 0.52 })
  );
  soccer.position.set(0, 0.84, 0);
  soccer.castShadow = !IS_MOBILE;
  playBalls.add(soccer);
  soccer.userData.isSoccer = true;
  // 1:1 实景「东北角延伸直跑道尽头等宽长方形立定跳远沙坑」（不加任何突兀红板子！直接紧接东北延长红跑道 x=10.36..15.14 中心 12.75、精确等宽 4.80 接出白起跳板与细沙池！）
  box(tg, 12.75, 0.08, -27.05, 4.56, 0.04, 0.32, 0xFFFFFF, { cast: false }); // 与跑道等宽的白色起跳板
  box(tg, 12.75, 0.08, -29.55, 4.82, 0.11, 4.65, 0xEAE4D8, { cast: false }); // 与跑道 100% 等宽的沙坑白石围框
  box(tg, 12.75, 0.11, -29.55, 4.34, 0.10, 4.18, 0xE5D3A8, { cast: false }); // 浅米黄立定跳远细沙池
  campus.add(tg);

  // 操场东西高台顶上种两排浓密涂白高大行道树（台阶顶上才是树！西排收至 x=-19.6 半径 1.22，彻底远离今日版蓝拱长廊！）
  for (const z of [-24.5, -20.5, 20.5, 24.5]) {
    treeOnTerrace(-19.6, z, { whitewash: true, r: 1.22, h: 2.3 });
  }
  for (const z of [-25, -21, -12, -7, -3.5, 4, 9, 18.5, 23]) {
    treeOnTerrace(19.0, z, { whitewash: true, r: 1.55, h: 2.4 });
  }
  // 国际部北侧树排错开长椅列，保持疏密错落与涂白高干
  for (const [tx, tz, tr, th] of [
    [29.4, -15.4, 1.52, 2.85], [29.6, -22.2, 1.62, 3.05], [29.3, -29.8, 1.58, 2.95], [29.5, -35.8, 1.48, 2.75],
    [24.3, -20.0, 1.38, 3.25], [24.2, -26.8, 1.44, 3.40], [24.3, -33.2, 1.36, 3.15],
  ]) {
    tree(campus, tx, tz, { whitewash: true, pit: false, deciduous: true, r: tr, h: th });
  }
  // 高台顶上白护栏旁校园木条弧扶手长椅（东跑道侧呼应《独家记忆》连续座椅节奏）
  for (const bz of [-23.8, -19.8, -11.4, -5.8, 4.8, 10.0, 19.6, 23.0]) { const b = bench(campus, 18.1, bz, -Math.PI / 2); b.position.y = tTopY; }
  for (const bz of [-22.5, -13.4, 13.4, 22.5]) { const b = bench(campus, -18.5, bz, Math.PI / 2); b.position.y = tTopY; }
  registerClickable(tg, { title: '300米田径场', filter: F.playground, pinName: '300米田径场', pinPos: [0, 5.2, 0], pinColor: '#B84A39', priority: 10, tier: 1 });
}

/* ---------- [2] 操场正南：1:1 卫星图「十字架+中央喷水池」+ 右手边「圆形英语角」+ 旁边「师魂亭与红砖大树」+ 高中楼前特别高大树木 + 高中楼背后浓密树排 ---------- */
{
  // 宽阔葱郁草花坛底盘（被白色十字架分成四个绿象限，四季变色覆雪，南北边缘带实拍毛石矮墙挡土！）
  registerGrass(box(campus, -0.5, 0.72, 36.5, 31.0, 0.34, 9.4, 0x5A8E52, { cast: false }));
  box(campus, -9.8, 0.80, 31.8, 12.6, 0.52, 0.40, 0x8F8478, { cast: false }); // 西北段毛石矮墙
  box(campus,  8.6, 0.80, 31.8, 12.2, 0.52, 0.40, 0x8F8478, { cast: false }); // 东北段毛石矮墙
  box(campus, -9.8, 0.80, 41.2, 12.6, 0.52, 0.40, 0x8F8478, { cast: false }); // 西南段毛石矮墙
  box(campus,  8.6, 0.80, 41.2, 12.2, 0.52, 0.40, 0x8F8478, { cast: false }); // 东南段毛石矮墙

  // 1:1 2023 4K 航拍「白色十字架鹅卵石路 + 中央圆形广场红褐八角基座雕塑台」（告别假水柱，真实还原！）
  const crossMat = MAT(0xE8E1D5, { roughness: 0.86 });
  box(campus, -0.5, 0.90, 36.5, 2.8, 0.14, 10.6, 0, { mat: crossMat, cast: false }); // 十字架南北纵臂（连操场南弧道与中学部北门前路）
  box(campus, -0.5, 0.90, 36.5, 14.0, 0.14, 2.6, 0, { mat: crossMat, cast: false }); // 十字架东西横臂（右直连圆形英语角！）
  cyl(campus, -0.5, 0.91, 36.5, 3.45, 3.55, 0.14, 0xE2DBD0, { seg: 28, cast: false }); // 十字中心碎拼鹅卵石外环
  cyl(campus, -0.5, 0.96, 36.5, 2.45, 2.50, 0.12, 0x8F969E, { seg: 28, cast: false }); // 中心浅灰石内圆坪
  const fntG = new THREE.Group();
  // 高中部前十字广场中央八角红石喷水池（红褐八角池壁 + 浅石压顶外沿 + 晶莹动态同心涟漪池水 + 中心起伏主水柱 + 6 股抛物线水弧！）
  cyl(fntG, -0.5, 1.18, 36.5, 2.38, 2.50, 0.46, 0xB55A44, { seg: 8 }); // 外八角红石池壁
  cyl(fntG, -0.5, 1.43, 36.5, 2.46, 2.46, 0.08, 0xE6DFD2, { seg: 8, cast: false }); // 池沿浅石压顶
  const fntPoolShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: waterSharedTime,
      uSunDir: skyUniforms.uSunDir,
      uSunCol: skyUniforms.uSunCol,
      uSunPow: skyUniforms.uSunPower,
      uDusk: { value: 0 },
      uSprayOn: { value: 1.0 },
      uFrozen: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uSunPow, uDusk, uSprayOn, uFrozen;
      uniform vec3 uSunDir, uSunCol;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 c = vUv * 2.0 - 1.0;
        float r = length(c);
        float ang = atan(c.y, c.x);
        // 喷泉开/停/冰封各自独立控制波纹：开启时池心同心扩散波纹；停水时转极轻静水微风波；冰封时彻底静止
        float activeTime = uTime * (1.0 - uFrozen);
        float rip1 = sin(r * 24.0 - activeTime * 4.4);
        float rip2 = sin(r * 14.0 + cos(ang * 6.0) * 1.4 - activeTime * 3.1) * 0.5;
        float sprayWave = (rip1 + rip2) * (1.0 - smoothstep(0.65, 1.0, r));
        float calmWave = (sin(c.x * 8.0 + activeTime * 1.1) + cos(c.y * 9.0 - activeTime * 0.9)) * 0.14;
        float wave = mix(calmWave, sprayWave, uSprayOn) * (1.0 - uFrozen);
        vec3 deepCol = vec3(0.14, 0.46, 0.62);
        vec3 shallowCol = vec3(0.30, 0.72, 0.85);
        vec3 col = mix(deepCol, shallowCol, smoothstep(0.15, 0.96, r));
        // 仅喷水开启时有池心落水泛白浪花环；停水后水面静谧无白沫
        float foam = (smoothstep(0.36, 0.22, r) * 0.35 + smoothstep(0.55, 0.98, rip1) * (1.0 - r) * 0.16) * uSprayOn * (1.0 - uFrozen);
        col = mix(col, vec3(0.92, 0.98, 1.0), clamp(foam, 0.0, 0.52));
        // 阳光与夜灯粼光反射
        vec3 nrm = normalize(vec3(c.x * wave * 0.22, 1.0, c.y * wave * 0.22));
        vec3 vDir = normalize(cameraPosition - vWorldPos);
        vec3 hDir = normalize(normalize(uSunDir) + vDir);
        float spec = pow(max(dot(nrm, hDir), 0.0), 76.0) * 0.65 * uSunPow;
        col += uSunCol * spec;
        // 傍晚/夜晚池心暖灯倒影柔光
        col += vec3(0.95, 0.76, 0.42) * uDusk * (0.18 + 0.24 * (1.0 - r) + 0.15 * max(0.0, wave));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const fntWater = new THREE.Mesh(new THREE.CircleGeometry(2.06, 28), fntPoolShaderMat);
  fntWater.rotation.x = -Math.PI / 2; fntWater.position.set(-0.5, 1.482, 36.5); fntG.add(fntWater);
  const fntIce = new THREE.Mesh(new THREE.CircleGeometry(2.06, 20), MAT(0xDCEAF4, { roughness: 0.32, transparent: true, opacity: 0.90 }));
  fntIce.rotation.x = -Math.PI / 2; fntIce.position.set(-0.5, 1.495, 36.5); fntIce.visible = false; fntG.add(fntIce);
  // 池心两层红石八角台阶基座 + 标志性中央白色圆球雕塑（1:1 实拍 `photos/35/35256ea1...webp`！）
  cyl(fntG, -0.5, 1.56, 36.5, 0.96, 1.12, 0.24, 0xB8543E, { seg: 8 });
  cyl(fntG, -0.5, 1.76, 36.5, 0.64, 0.78, 0.22, 0xC6624A, { seg: 8 });
  cyl(fntG, -0.5, 2.18, 36.5, 0.26, 0.34, 0.68, 0x8F4030, { seg: 8 });
  sphere(fntG, -0.5, 2.74, 36.5, 0.38, 0xF4F0E8); // 中央标志性白球雕塑
  const fntSprayG = new THREE.Group();
  fntSprayG.position.set(-0.5, 2.02, 36.5);
  fntSprayG.userData.noBatch = true;
  fntG.add(fntSprayG);
  const fntWaterMat = MAT(0xEEF9FF, { transparent: true, opacity: 0.78, roughness: 0.12, emissive: 0xB8E4F8, emissiveIntensity: 0.22 });
  const fntDropGeo = new THREE.SphereGeometry(0.062, 6, 5);
  const fntCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 1.45, 8), fntWaterMat);
  fntCore.position.y = 0.72; fntSprayG.add(fntCore);
  const fntCenterDrops = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(fntDropGeo, fntWaterMat);
    fntSprayG.add(d);
    fntCenterDrops.push({ mesh: d, phase: i / 8, ox: (Math.cos(i * 2.1)) * 0.12, oz: (Math.sin(i * 2.1)) * 0.12 });
  }
  const fntArcDrops = [];
  for (let arm = 0; arm < 6; arm++) {
    const ang = (arm / 6) * Math.PI * 2;
    for (let k = 0; k < 5; k++) {
      const d = new THREE.Mesh(fntDropGeo, fntWaterMat);
      fntSprayG.add(d);
      fntArcDrops.push({ mesh: d, ang, phase: (k / 5) + arm * 0.11 });
    }
  }
  const fntRipples = [];
  const fntRipGeo = new THREE.RingGeometry(0.28, 0.37, 20);
  fntRipGeo.rotateX(-Math.PI / 2);
  for (let ri = 0; ri < 2; ri++) {
    const rm = new THREE.Mesh(fntRipGeo, MAT(0xF2FBFF, { transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }));
    rm.position.set(0, -0.625, 0);
    fntSprayG.add(rm);
    fntRipples.push({ mesh: rm, phase: ri * 0.5 });
  }
  window.__fountainManualOff = false;
  window.__fountainState = { sprayVisible: true, iceVisible: false, rippleMode: 'spray' };
  window.__updateFountain = (secT, isSnowNow, isRainNow, duskNow) => {
    fntIce.visible = isSnowNow;
    // 兼顾实拍停水静水旧貌与动态喷水：冬雪、手动停水或静谧时段（早读前/午休/熄灯）暂停喷水露白球与静水面
    const quietTime = (typeof simMin === 'number') && (simMin < 465 || (simMin >= 780 && simMin < 840) || simMin >= 1310);
    const sprayOn = !isSnowNow && !window.__fountainManualOff && !quietTime;
    fntSprayG.visible = sprayOn;
    fntCore.visible = sprayOn;
    fntPoolShaderMat.uniforms.uDusk.value = duskNow;
    fntPoolShaderMat.uniforms.uSprayOn.value = sprayOn ? 1.0 : 0.0;
    fntPoolShaderMat.uniforms.uFrozen.value = isSnowNow ? 1.0 : 0.0;
    window.__fountainState.sprayVisible = sprayOn;
    window.__fountainState.iceVisible = isSnowNow;
    window.__fountainState.rippleMode = isSnowNow ? 'frozen' : (sprayOn ? 'spray' : 'calm');
    if (!sprayOn) return;
    const hScale = isRainNow ? 0.58 : 1.0;
    const breath = 0.90 + 0.14 * Math.sin(secT * 2.6);
    const windX = isRainNow ? 0.24 * Math.sin(secT * 3.4) : 0;
    fntWaterMat.emissive.setHex(duskNow > 0.35 ? 0xFFE2A8 : 0xB8E4F8);
    fntWaterMat.emissiveIntensity = duskNow > 0.35 ? (0.35 + duskNow * 0.45) : 0.20;
    const coreH = 1.42 * hScale * breath;
    fntCore.scale.set(1, coreH / 1.45, 1);
    fntCore.position.set(windX * 0.25, coreH * 0.5, 0);
    for (let i = 0; i < fntCenterDrops.length; i++) {
      const cd = fntCenterDrops[i];
      const u = (secT * 1.35 + cd.phase) % 1;
      const y = (4 * u * (1 - u)) * (1.72 * hScale * breath);
      cd.mesh.position.set(cd.ox * (0.6 + u * 1.4) + windX * u, Math.max(-0.62, y - 0.12), cd.oz * (0.6 + u * 1.4));
      cd.mesh.scale.setScalar(0.8 + (1 - u) * 0.45);
    }
    for (let i = 0; i < fntArcDrops.length; i++) {
      const ad = fntArcDrops[i];
      const u = (secT * 1.05 + ad.phase) % 1;
      const dist = 0.14 + u * (1.58 * (isRainNow ? 0.85 : 1.0));
      const y = (1.05 * hScale * breath) * Math.sin(u * Math.PI) - u * u * 0.66;
      ad.mesh.position.set(Math.cos(ad.ang) * dist + windX * u, y, Math.sin(ad.ang) * dist);
      ad.mesh.scale.setScalar(0.65 + Math.sin(u * Math.PI) * 0.42);
    }
    for (let i = 0; i < fntRipples.length; i++) {
      const rp = fntRipples[i];
      const u = (secT * 0.72 + rp.phase) % 1;
      rp.mesh.scale.setScalar(0.9 + u * 4.5);
      rp.mesh.material.opacity = (1 - u) * 0.52;
    }
  };
  campus.add(fntG);
  registerClickable(fntG, { title: '十字广场喷水池', filter: F.lm('campus'), pinName: '十字喷水池', pinPos: [-0.5, 4.4, 36.5], pinColor: '#B55A44', priority: 6, tier: 2 });

  // 1:1 2023 4K 航拍：十字架右手边（正东紧连十字横臂！）的「圆形英语角广场」（鹅卵石拼花圆坪 + 弧形阶梯白石围坐席！）
  const engG = new THREE.Group(); engG.position.set(8.8, 0.55, 36.5);
  cyl(engG, 0, 0.36, 0, 3.35, 3.48, 0.22, 0xE2DCD2, { seg: 28, cast: false }); // 碎拼石外圈地坪
  cyl(engG, 0, 0.48, 0, 2.55, 2.55, 0.05, 0xCFC8BC, { seg: 28, cast: false }); // 同心卵石环
  box(engG, 0, 0.52, 0, 1.55, 0.05, 1.55, 0x98A2AC, { ry: Math.PI / 4, cast: false }); // 航拍清晰可见的中心菱形石拼花！
  // 东侧与北侧弧形白色阶梯石坐席（对照 4K 航拍 `v1_36s.jpg` 英语角外缘白色半环弧墙坐台！）
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.55 + (i / 6) * Math.PI * 0.85;
    box(engG, Math.cos(ang) * 3.18, 0.72, Math.sin(ang) * 3.18, 1.18, 0.48, 0.56, 0xE6E0D6, { ry: -ang + Math.PI / 2 });
    box(engG, Math.cos(ang) * 3.62, 0.96, Math.sin(ang) * 3.62, 1.24, 0.68, 0.42, 0xDCD6CA, { ry: -ang + Math.PI / 2 });
  }
  // 雅致深绿立牌「英语角 · English Corner」（双片独立正向贴片 + 实体背板，彻底杜绝背面镜像反字！）
  cyl(engG, 0.4, 1.15, -2.85, 0.05, 0.05, 1.4, 0x2F5246, { seg: 6 });
  box(engG, 0.4, 1.82, -2.85, 1.80, 0.66, 0.06, 0x244F45);
  const engSignMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['英 语 角', 'English Corner'], { bg: '#244F45', fg: '#F7E7B4', cw: 384, ch: 140, font: 'bold 42px "Songti SC", serif' }) });
  const engSignF = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.62), engSignMat);
  engSignF.position.set(0.4, 1.82, -2.815); engG.add(engSignF);
  const engSignB = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.62), engSignMat);
  engSignB.position.set(0.4, 1.82, -2.885); engSignB.rotation.y = Math.PI; engG.add(engSignB);
  campus.add(engG);
  registerClickable(engG, { title: '圆形英语角', filter: F.intl, pinName: '英语角', pinPos: [8.8, 3.9, 36.5], pinColor: '#2E6B5E', priority: 6, tier: 2 });

  // 1:1 实拍原照「师魂亭」（就在圆形英语角旁边东侧绿荫处，x=15.0, z=35.6，绝不盖在英语角圆广场上！）
  const pavG = new THREE.Group(); pavG.position.set(15.0, 0.55, 35.6);
  cyl(pavG, 0, 0.36, 0, 2.6, 2.8, 0.38, 0xC8BEB0, { seg: 6 });  // 六角两级石台
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    box(pavG, Math.cos(a) * 1.95, 1.95, Math.sin(a) * 1.95, 0.32, 2.9, 0.32, 0xD8CBB8);
    box(pavG, Math.cos(a + Math.PI / 6) * 1.82, 0.85, Math.sin(a + Math.PI / 6) * 1.82, 1.65, 0.22, 0.40, 0xA89C8B, { ry: -(a + Math.PI / 6) + Math.PI / 2 });
  }
  box(pavG, -1.68, 2.05, 1.15, 0.12, 1.65, 0.34, 0x542B22, { ry: 0.5 });
  box(pavG,  1.68, 2.05, 1.15, 0.12, 1.65, 0.34, 0x542B22, { ry: -0.5 });
  cyl(pavG, 0, 3.55, 0, 2.9, 3.1, 0.22, 0xDFD7C8, { seg: 6 });
  cyl(pavG, 0, 4.25, 0, 0.40, 3.0, 1.35, 0xB05743, { seg: 6 });
  addSnowMesh(pavG, new THREE.CylinderGeometry(0.45, 3.12, 1.38, 6), 0, 4.38, 0);
  sphere(pavG, 2.4, 0.72, 1.4, 0.65, 0x456F42, { cast: false });
  sphere(pavG, 2.6, 0.82, 0.3, 0.78, 0x8F8A82, { sy: 1.2, sx: 0.78 });
  const rockSign = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.58), new THREE.MeshStandardMaterial({ map: makeSignTex(['师魂'], { bg: '#8F8A82', fg: '#5C3024', cw: 256, ch: 180, font: 'bold 74px "Songti SC", serif' }) }));
  rockSign.position.set(2.6, 0.86, 1.12); pavG.add(rockSign);
  campus.add(pavG);

  // 1:1 `开卷有益` 老照：英语角与师魂亭旁的「双层圆形红砖树池 + 黑色铁艺环形靠背椅 + 遮天蔽日分叉大树」！
  {
    const bigTreeG = new THREE.Group(); bigTreeG.position.set(13.4, 0.55, 40.2);
    cyl(bigTreeG, 0, 0.24, 0, 1.72, 1.78, 0.48, 0xA44932, { seg: 20 }); // 下层圆形红砖座
    cyl(bigTreeG, 0, 0.51, 0, 1.76, 1.76, 0.07, 0xDDD5C8, { seg: 20, cast: false }); // 石台坐面
    cyl(bigTreeG, 0, 0.72, 0, 1.32, 1.36, 0.40, 0xB85339, { seg: 20 }); // 上层圆形红砖树池
    const ironRail = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.05, 6, 20), MAT(0x23262A));
    ironRail.rotation.x = Math.PI / 2; ironRail.position.y = 1.16; bigTreeG.add(ironRail);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      cyl(bigTreeG, Math.cos(a) * 1.36, 1.02, Math.sin(a) * 1.36, 0.032, 0.032, 0.34, 0x23262A, { seg: 5, cast: false });
    }
    cyl(bigTreeG, 0, 2.2, 0, 0.36, 0.48, 2.9, 0x4E3B2B, { seg: 10 });
    cyl(bigTreeG, 0.55, 3.6, -0.35, 0.18, 0.28, 2.4, 0x4E3B2B, { seg: 8, rz: -0.45, rx: -0.25 });
    cyl(bigTreeG, -0.55, 3.5, 0.25, 0.18, 0.28, 2.3, 0x4E3B2B, { seg: 8, rz: 0.48, rx: 0.20 });
    // v95：师魂亭红砖大树统一升级为镂空枝叶扇面真树冠（消除实心绿球画风割裂，保留 3 处积雪绝对守恒）
    const addBigCrown = (cx, cy, cz, cr, sy, cast = true, matIdx = 0) => {
      const m = new THREE.Mesh(leafClusterGeo, summerLeafVCMats[matIdx % summerLeafVCMats.length]);
      m.position.set(cx, cy, cz);
      m.scale.set(cr * 1.12, cr * sy * 1.08, cr * 1.12);
      m.rotation.set(0.08 * matIdx, matIdx * 1.35, -0.06 * matIdx);
      m.castShadow = cast; m.receiveShadow = true;
      bigTreeG.add(m);
      return registerFoliage(m, true);
    };
    addBigCrown(0.2, 5.45, -0.2, 2.75, 0.80, true, 3);
    addBigCrown(1.55, 5.05, -0.85, 1.98, 0.78, false, 1);
    addBigCrown(-1.25, 4.95, 0.55, 1.92, 0.78, false, 0);
    addBigCrown(-0.1, 6.15, 0.35, 1.75, 0.76, false, 2);
    addSnowMesh(bigTreeG, snowCapGeo, 0.2, 5.48, -0.2, { sx: 2.95, sy: 2.30, sz: 2.95 });
    addSnowMesh(bigTreeG, snowCapGeo, 1.55, 5.06, -0.85, { sx: 2.04, sy: 1.48, sz: 2.04 });
    addSnowMesh(bigTreeG, snowCapGeo, -1.25, 4.96, 0.55, { sx: 1.94, sy: 1.44, sz: 1.94 });
    campus.add(bigTreeG);
  }

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：高中部往前走过了十字喷泉石台，面向红色操场南弧道前的「零散高低校园铁单杠」（5 组高低错落，课间拉单杠记忆！）
  {
    const barPostMat = MAT(0x4B7B99, { roughness: 0.45, metalness: 0.35 });
    const barRailMat = MAT(0xE2E8EE, { roughness: 0.22, metalness: 0.82 });
    const addPullupBar = (x, z, h, w = 1.65, ry = 0) => {
      const bg = new THREE.Group(); bg.position.set(x, 0.58, z); bg.rotation.y = ry;
      cyl(bg, -w / 2, h / 2, 0, 0.045, 0.05, h, 0, { mat: barPostMat, seg: 6 });
      cyl(bg,  w / 2, h / 2, 0, 0.045, 0.05, h, 0, { mat: barPostMat, seg: 6 });
      cyl(bg, 0, h - 0.06, 0, 0.032, 0.032, w + 0.08, 0, { mat: barRailMat, seg: 6, rz: Math.PI / 2 });
      campus.add(bg);
    };
    addPullupBar(-10.2, 31.1, 2.25, 1.7, 0.08);
    addPullupBar(-7.5,  30.9, 2.05, 1.6, 0.04);
    addPullupBar(-5.8,  30.95, 1.65, 1.55, 0.04); // 高低连杠
    addPullupBar(5.2,   31.1, 2.20, 1.65, -0.06);
    addPullupBar(7.6,   30.9, 1.80, 1.60, -0.08);
  }

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：高中教学楼正对操场（北面）左右两侧「特别高大参天大树群」（直逼教学楼 3–4 楼！）
  for (const [tx, tz, th, tr] of [
    // 西侧参天巨树群（喷泉十字架左边至小学部东主道之间）
    [-16.4, 37.2, 5.6, 3.1], [-13.0, 35.6, 5.2, 2.8], [-11.0, 39.8, 4.8, 2.6], [-17.4, 40.4, 5.0, 2.6],
    // 东侧参天巨树群（英语角/师魂亭东北角至操场东南角）
    [16.2, 29.5, 5.4, 2.9], [18.4, 32.6, 5.0, 2.6], [12.8, 30.2, 4.7, 2.5],
  ]) {
    const tgBig = tree(campus, tx, tz, { whitewash: true, h: th, r: tr, leaf: tx < 0 ? 0x366639 : 0x3E7041 });
    // v95：参天巨树补冠同步切换镂空扇面 leafClusterGeo，彻底消除大绿球画风割裂
    const exCrown = new THREE.Mesh(leafClusterGeo, MAT(0x467B48, leafVCMatOpts));
    exCrown.position.set(-tr * 0.42, th + tr * 0.56, -tr * 0.25);
    const ecr = tr * 0.78;
    exCrown.scale.set(ecr, ecr * 0.86, ecr);
    exCrown.rotation.set(0.12, tx * 0.7, -0.08);
    exCrown.castShadow = false; exCrown.receiveShadow = true;
    tgBig.add(exCrown);
    registerFoliage(exCrown);
  }

  // 中学部（高中/初中教学楼，严格 1:1 对照 2025 卫星图与 2014 规划图：中心 x=-0.5 正对十字喷水池与操场中轴线，东端紧贴行政楼蓝白格广场，背面紧贴一整排浓密树木掩映！）
  const midG = makeBlock(campus, { x: -0.5, z: 54, w: 26.4, h: 14.5, d: 10.0, floors: 5, cols: 12, wall: '#F5F2EB', win: '#7292A8', tealStripes: true, kind: 'teaching' });
  lodTargets.yw_middle = { lowProxies: [midG.userData.lowProxy], clickMeta: { title: '中学部教学楼', filter: F.middle } };
  // 1:1 卫星图：高中教学楼背面（南侧墙后）一整排茂密高大树木与绿篱灌木墙挡着，最东止于 x=10.0 严避林荫道西矮围墙(x=11.4)！
  for (const [bx, bz, bh, br] of [
    [-13.2, 61.6, 3.6, 2.3], [-9.2, 61.2, 4.1, 2.5], [-5.2, 61.8, 3.8, 2.4],
    [-1.2,  61.2, 4.2, 2.6], [2.8,  61.8, 3.9, 2.4], [6.8,  61.2, 4.0, 2.5], [10.0, 61.8, 3.5, 2.1],
    [-11.2, 65.2, 3.4, 2.2], [-4.6, 65.4, 3.8, 2.4], [2.0,  65.2, 3.6, 2.3], [8.2,  65.4, 3.3, 2.1],
  ]) {
    tree(campus, bx, bz, { h: bh, r: br, leaf: Math.abs(Math.round(bx)) % 2 ? 0x3B6D3F : 0x487C49 });
  }
  registerShrub(box(campus, -0.5, 1.15, 60.0, 26.8, 1.2, 1.4, 0x2F5E35, { cast: false })); // 墙脚常绿密灌木带
  addSnowBox(campus, -0.5, 1.82, 60.0, 26.8, 0.14, 1.42);
  // 正对十字喷水池与操场中轴线的北立面大门厅：实心门廊平台 + 柱前 4 级落地石台阶 + 扁平白色小屋檐门厅 + 金字「中学部」招牌红横幅
  box(campus, -0.5, 0.55 + 0.32, 48.0, 10.2, 0.64, 2.4, 0xDFD7C8); // 门廊实心平台（z=46.8..49.2）
  addSolidStairs(campus, { x: -0.5, z: 46.8, baseY: 0.55, width: 10.2, steps: 4, totalH: 0.64, depth: 1.45, dirZ: -1, color: 0xDFD7C8 });
  box(campus, -0.5, 4.15, 47.9, 10.5, 0.38, 2.6, 0xFBF8F2);
  addSnowBox(campus, -0.5, 4.46, 47.9, 10.62, 0.24, 2.72);
  // 中学部北大门已由下方 addRealisticDoor 统一构建微敞玻璃双开门+暖亮门厅（不再放实心黑板挡门！）
  const midBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.75), new THREE.MeshStandardMaterial({ map: makeSignTex(['中 学 部'], { bg: '#C6342A', fg: '#F7DC78', cw: 512, ch: 96, font: 'bold 56px "Songti SC", serif' }) }));
  midBanner.position.set(-0.5, 4.17, 46.58); midBanner.rotation.y = Math.PI; campus.add(midBanner);
  for (const sx of [-4.4, 4.4]) cyl(campus, -0.5 + sx, 2.62, 46.95, 0.18, 0.18, 2.95, 0xFBF8F2, { seg: 8 });
  for (const sx of [-6.9, 5.9]) {
    box(campus, sx, 0.78, 47.6, 2.4, 0.45, 2.2, 0xD6CEC0, { cast: false });
    registerShrub(sphere(campus, sx, 1.35, 47.6, 0.85, 0x3D6A40, { sy: 0.78, cast: false }));
  }
  tree(campus, -9.1, 47.4, { whitewash: true, pit: true, leaf: 0x629659, blossom: 0xF4A6BE, r: 1.9, h: 1.9 });
  tree(campus, 8.1, 47.4, { whitewash: true, pit: true, leaf: 0x629659, blossom: 0xF4A6BE, r: 1.9, h: 1.9 });

  // 东侧门（紧贴行政楼蓝白格广场西边沿，留足林荫大道 x=17.5 南北畅通空间！）：实心门廊平台 + 5 级矮石台阶 + 深蓝玻璃竖向楼梯间通窗 + 不锈钢扶手 + 东南角许愿大树！
  box(campus, 13.45, 0.55 + 0.38, 53.6, 1.5, 0.76, 6.2, 0xEAE4D9); // 东侧门实心门廊平台（x=12.7..14.2）
  addSolidStairs(campus, { x: 14.2, z: 53.6, baseY: 0.55, width: 6.2, steps: 5, totalH: 0.76, depth: 1.40, dirX: 1, color: 0xEAE4D9 });
  // 中学部东侧门由下方 addRealisticDoor 统一换装微敞双开玻璃大门（彻底撤除旧实心黑盒！）
  box(campus, 12.78, 9.65, 53.6, 0.16, 10.6, 2.6, 0x3C6A8C, { matOpts: { roughness: 0.22, metalness: 0.25 } }); // 东立面贯通蓝玻璃竖向楼梯窗（照 `lm_013.webp` & `v1_31s.jpg`！）
  for (const ly of [6.4, 9.2, 12.0]) box(campus, 12.84, ly, 53.6, 0.08, 0.12, 2.65, 0xE8E4DC, { cast: false });
  box(campus, 13.55, 4.25, 53.6, 1.85, 0.32, 6.4, 0xFBF8F2);
  addSnowBox(campus, 13.55, 4.53, 53.6, 1.98, 0.22, 6.52);
  for (const sz of [50.8, 56.4]) cyl(campus, 14.15, 2.74, sz, 0.12, 0.12, 2.86, 0xFBF8F2, { seg: 6 });
  const hrMat = MAT(0xD5DCE2, { metalness: 0.72, roughness: 0.28 });
  for (const hz of [50.58, 56.62]) {
    box(campus, 14.90, 1.72, hz, 1.58, 0.06, 0.06, 0, { mat: hrMat, rz: -0.48 });
    cyl(campus, 14.22, 1.74, hz, 0.035, 0.035, 0.86, 0, { mat: hrMat, seg: 6 });
    cyl(campus, 15.58, 0.98, hz, 0.035, 0.035, 0.86, 0, { mat: hrMat, seg: 6 });
  }
  // 与周边行政楼蓝白格广场、林荫大道色调统一的素净浅米白衔接广场地坪
  box(campus, 16.4, 0.57, 53.6, 8.4, 0.08, 10.6, 0xE8E1D4, { cast: false });
  // 中学部东南角特别高大葱郁的「许愿大树」（紧靠教学楼东南广场绿荫角，不挡东侧门与林荫大道！）
  cyl(campus, 14.1, 0.78, 60.1, 1.40, 1.48, 0.46, 0xE2DCD2, { seg: 6 });
  cyl(campus, 14.1, 0.96, 60.1, 1.18, 1.22, 0.16, 0x6E5846, { seg: 6, cast: false });
  const wishTree = tree(campus, 14.1, 60.1, { whitewash: true, h: 3.5, r: 2.65, leaf: 0x3D6E41 });
  // v95：许愿大树补冠同步切换镂空真树冠
  for (const [wx, wy, wz, wr, wcol, wry] of [[-1.25, 5.25, 0.90, 1.85, 0x497E4B, 0.8], [1.15, 5.15, -0.80, 1.75, 0x356439, 2.2]]) {
    const wc = new THREE.Mesh(leafClusterGeo, MAT(wcol, leafVCMatOpts));
    wc.position.set(wx, wy, wz);
    wc.scale.set(wr, wr * 0.84, wr);
    wc.rotation.set(0.08, wry, -0.06);
    wc.castShadow = false; wc.receiveShadow = true;
    wishTree.add(wc);
    registerFoliage(wc);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    box(campus, 14.1 + Math.cos(a) * 1.85, 4.1 + (i % 3) * 0.45, 60.1 + Math.sin(a) * 1.85, 0.14, 0.65, 0.04, 0xE8C39E, { cast: false });
  }

  registerClickable(midG, { title: '中学部教学楼', filter: F.middle, pinName: '中学部', pinPos: [-0.5, 18.5, 54], pinColor: '#244F45', priority: 10, tier: 1 });
  registerClickable(pavG, { title: '师魂亭 · 校园景观', filter: F.lm('campus'), pinName: '师魂亭', pinPos: [15.0, 6.2, 35.6], pinColor: '#B84A39', priority: 7, tier: 2 });
}

/* ---------- [3] 操场东侧：1:1 `lm_016.webp` 实拍原照「行政楼·老图书馆」(三层外延挑檐上下完全对齐同一条竖直线 + 玻璃外廊护栏 + 三柱平顶大门厅五级宽台阶 + 蓝白格纹广场 + 楼顶蓝底金字大招牌 + 广场乒乓球台) + 两栋「国际部」+ 枕木鹅卵石小路 ---------- */
{
  const adminG = new THREE.Group(); adminG.position.set(36, 0.55, 42);
  const adminLowProxies = [];
  // 内收三层主体米白墙体 + 玻璃窗（外廊在四周挑出 1.6，每层外延上下齐平完全在一条直线上！）
  const aWallMat = makeFacadeMat({ floors: 3, cols: 9, wall: '#F4F0E6', win: '#5A7388', kind: 'teaching' });
  const aRoofMat = MAT(0xD8D2C6, { roughness: 0.86 });
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(19.0, 11.4, 21.8), [aWallMat, aWallMat, aRoofMat, aRoofMat, aWallMat, aWallMat]);
  aBody.position.y = 5.7; aBody.castShadow = true; aBody.receiveShadow = true; adminG.add(aBody);
  adminLowProxies.push(aBody);
  addContactShadow(adminG, 0, 0, 22.8, 25.4, 0.03);
  // 1F顶 / 2F顶 / 3F屋顶 三层「完全上下齐平同一条线」的宽大银灰外挑檐板（22.4 × 25.0）+ 2F/3F 透明浅青玻璃走廊护栏！
  const aFascia = MAT(0xBDC2C7, { roughness: 0.68 });
  const aGlassRail = MAT(0x96C0CC, { transparent: true, opacity: 0.55, roughness: 0.18 });
  for (const ey of [3.9, 7.6, 11.45]) {
    adminLowProxies.push(box(adminG, 0, ey, 0, 22.4, 0.44, 25.0, 0, { mat: aFascia }));
  }
  // 2F、3F 四周透明玻璃外廊护栏与银色顶扶手
  for (const gy of [4.65, 8.35]) {
    for (const sx of [-11.05, 11.05]) {
      box(adminG, sx, gy, 0, 0.10, 0.95, 24.6, 0, { mat: aGlassRail, cast: false });
      box(adminG, sx, gy + 0.50, 0, 0.14, 0.08, 24.7, 0xD6DCE0, { cast: false });
    }
    for (const sz of [-12.35, 12.35]) {
      box(adminG, 0, gy, sz, 22.1, 0.95, 0.10, 0, { mat: aGlassRail, cast: false });
      box(adminG, 0, gy + 0.50, sz, 22.2, 0.08, 0.14, 0xD6DCE0, { cast: false });
    }
  }
  // 屋顶周边矮女儿墙 + 中央深蓝灰微拱屋面（完美对齐 `crop_east_sat.jpg` 俯视图！）
  adminLowProxies.push(box(adminG, 0, 12.0, 0, 15.6, 0.85, 19.2, 0x5B6978));
  addSnowBox(adminG, 0, 11.79, 0, 22.5, 0.24, 25.1);
  addSnowBox(adminG, 0, 12.55, 0, 15.75, 0.26, 19.35);
  // 1:1 `lm_016.webp` 楼顶正西面巨幅蓝底金字大招牌「关怀心灵 关注个性 和谐整合 成就未来」
  box(adminG, -10.8, 13.1, 0, 0.35, 2.55, 16.6, 0x1E6AC4);
  const libRoofSign = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 2.35), new THREE.MeshStandardMaterial({ map: makeSignTex(['关怀心灵  关注个性  和谐整合  成就未来'], { bg: '#1D74D8', fg: '#F7DF5B', border: '#8FD0FF', cw: 1024, ch: 160, font: 'bold 46px "Songti SC", serif' }) }));
  libRoofSign.position.set(-11.02, 13.1, 0); libRoofSign.rotation.y = -Math.PI / 2; adminG.add(libRoofSign);
  // 1:1 `lm_016.webp` 正对门大门厅：实心门廊平台 + 3 根米白方柱稳立平台前沿 + 柱前 5 级实心落地宽台阶 + 深色玻璃大门
  box(adminG, -11.9, 0.40, 0, 4.4, 0.80, 11.4, 0xDFD7C8); // 门廊实心平台（x=-14.1..-9.7）
  addSolidStairs(adminG, { x: -14.1, z: 0, baseY: 0, width: 11.6, steps: 5, totalH: 0.80, depth: 1.85, dirX: -1, color: 0xDFD7C8, flare: 0.28 });
  adminLowProxies.push(box(adminG, -12.0, 4.15, 0, 4.4, 0.50, 11.4, 0, { mat: aFascia }));
  addSnowBox(adminG, -12.0, 4.52, 0, 4.52, 0.24, 11.52);
  for (const pz of [-4.6, 0, 4.6]) {
    adminLowProxies.push(box(adminG, -13.6, 2.38, pz, 0.72, 3.16, 0.72, 0xE6DFD2));
    if (pz !== 0) box(adminG, -14.0, 2.38, pz, 0.06, 2.65, 0.44, 0x1A62B8, { cast: false }); // 外柱蓝色竖幅校训条
  }
  lodTargets.yw_admin = { lowProxies: adminLowProxies, clickMeta: { title: '行政楼 · 老图书馆', filter: F.admin } };
  // 行政楼大门厅微敞玻璃大门由 addRealisticDoor 精准安放（撤除原实心黑盒避免挡门！）
  campus.add(adminG);
  // 1:1 `lm_016.webp` & 2023 4K 航拍 `v1_31s.jpg`：老图书馆正门前「蓝白格纹方块砖广场」（顺畅延展衔接到中学部东门与许愿大树，4 张室外乒乓球台！）
  const libPlaza = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.09, 28.4), new THREE.MeshStandardMaterial({ map: makeCheckeredPlazaTex(), roughness: 0.86 }));
  libPlaza.position.set(20.9, 0.59, 44.2); libPlaza.receiveShadow = true; campus.add(libPlaza);
  for (let i = 0; i < 4; i++) {
    const tz = 29.8 + i * 2.25;
    box(campus, 24.4, 1.15, tz, 1.45, 0.12, 1.90, i % 2 === 0 ? 0x2B6A9C : 0xA83A4E);
    box(campus, 24.4, 1.24, tz, 1.45, 0.05, 0.07, 0xFFFFFF, { cast: false });
    box(campus, 24.4, 1.38, tz, 1.45, 0.24, 0.04, 0xECECEC, { cast: false });
    box(campus, 24.4, 0.85, tz, 1.0, 0.56, 1.35, 0x45484E);
  }
  // 行政楼门前南侧教职工非机动车停放区：3 辆老师日常通勤自行车 + 3 辆小电瓶车（带车筐、坐垫、车把与停放白线！）
  {
    const parkMat = MAT(0xECE8DE, { roughness: 0.9 });
    box(campus, 24.3, 0.65, 52.8, 2.6, 0.02, 7.6, 0, { mat: parkMat, cast: false });
    const tireMat = MAT(0x1E2126, { roughness: 0.85 });
    const chromeMat = MAT(0xD8DFE6, { roughness: 0.28, metalness: 0.72 });
    const addBike = (x, z, col, isEbike = false) => {
      const bg = new THREE.Group(); bg.position.set(x, 0.66, z); bg.rotation.y = Math.PI / 2 + (rnd() - 0.5) * 0.16;
      const wr = isEbike ? 0.24 : 0.32;
      for (const wz of [-0.52, 0.52]) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(wr, isEbike ? 0.07 : 0.035, 6, 14), tireMat);
        w.rotation.y = Math.PI / 2; w.position.set(0, wr, wz); bg.add(w);
      }
      if (isEbike) {
        box(bg, 0, 0.42, -0.05, 0.36, 0.26, 0.88, col);
        box(bg, 0, 0.66, -0.22, 0.30, 0.12, 0.48, 0x26292E); // 黑色皮革软坐垫
        box(bg, 0, 0.66, 0.46, 0.32, 0.52, 0.24, col); // 前挡风车头
        box(bg, 0, 0.74, 0.60, 0.16, 0.14, 0.06, 0xFFF5D0, { cast: false }); // 前车大灯
        cyl(bg, 0, 0.96, 0.42, 0.022, 0.022, 0.56, 0, { mat: chromeMat, rz: Math.PI / 2, seg: 6, cast: false });
        box(bg, 0, 0.72, 0.66, 0.28, 0.22, 0.20, 0x353B42, { cast: false }); // 前置物篮
      } else {
        cyl(bg, 0, 0.56, 0, 0.024, 0.024, 0.95, col, { rx: Math.PI / 2, seg: 6, cast: false });
        cyl(bg, 0, 0.56, -0.18, 0.024, 0.024, 0.62, col, { rx: -0.25, seg: 6, cast: false });
        cyl(bg, 0, 0.66, 0.42, 0.024, 0.024, 0.78, col, { rx: 0.22, seg: 6, cast: false });
        cyl(bg, 0, 1.00, 0.46, 0.02, 0.02, 0.54, 0, { mat: chromeMat, rz: Math.PI / 2, seg: 6, cast: false });
        box(bg, 0, 0.88, -0.22, 0.16, 0.07, 0.28, 0x2A2D32, { cast: false });
        box(bg, 0, 0.80, 0.62, 0.24, 0.18, 0.18, 0x545B62, { cast: false });
      }
      campus.add(bg);
    };
    addBike(24.3, 49.8, 0x366E8C, false);
    addBike(24.3, 51.0, 0xC64E42, false);
    addBike(24.3, 52.2, 0x4E7C5B, false);
    addBike(24.3, 53.6, 0xEFECE4, true);
    addBike(24.3, 54.9, 0x456D8E, true);
    addBike(24.3, 56.2, 0xD46B5E, true);
  }
  registerClickable(adminG, { title: '行政楼 · 老图书馆', filter: F.admin, pinName: '行政楼 · 老图书馆', pinPos: [36, 16.5, 42], pinColor: '#5B7065', priority: 9, tier: 1, era: 'old' });
  registerClickable(adminG, { title: '行政楼', filter: F.admin, pinName: '行政楼', pinPos: [36, 16.5, 42], pinColor: '#5B7065', priority: 9, tier: 1, era: 'new' });

  // 操场东侧：两栋紧挨的精巧 2 层深灰坡屋顶「国际部」+ 门口带柱浅米走廊雨棚 + 标志性高挑蓝三角玻璃幕墙框门 + 下方推拉门 + 完整带门窗招牌的「体育室」附房
  const intlG = new THREE.Group();
  const intlLowProxies = [];
  const intlSouthG = makeBlock(intlG, { x: 31, z: 12, w: 9.8, h: 7.4, d: 13.0, floors: 2, cols: 5, endCols: 6, wall: '#F2ECE2', win: '#7294AC', pitched: true, pitchAxis: 'z', pitchColor: 0x5B5752, kind: 'teaching' });
  const intlNorthG = makeBlock(intlG, { x: 31, z: -1.5, w: 9.8, h: 7.4, d: 11.5, floors: 2, cols: 5, endCols: 5, wall: '#F2ECE2', win: '#7294AC', pitched: true, pitchAxis: 'z', pitchColor: 0x5B5752, kind: 'teaching' });
  intlLowProxies.push(intlSouthG.userData.lowProxy, intlNorthG.userData.lowProxy);
  // 面朝操场西立面：带白柱的「国际部门口走廊雨棚」（呼应 2018 公众号“国际部门口走廊搭帐篷”与 v8 实景！）
  for (const [cz, cd] of [[15.8, 4.8], [8.2, 4.8], [-1.5, 9.6]]) {
    intlLowProxies.push(box(intlG, 24.7, 3.65, cz, 2.8, 0.24, cd, 0xE7DFCE));
    addSnowBox(intlG, 24.7, 3.88, cz, 2.9, 0.20, cd + 0.1);
    for (let pz = cz - cd / 2 + 0.5; pz <= cz + cd / 2 - 0.4; pz += 2.3) {
      intlLowProxies.push(cyl(intlG, 23.5, 2.05, pz, 0.10, 0.10, 3.0, 0xF7F3EA, { seg: 6 }));
    }
  }
  // 高挑蓝色三角形玻璃幕墙框门 + 白色斜边框 + 红色欢迎横幅（下方玻璃大门由 addRealisticDoor 真实构建！）
  prism(intlG, 25.3, 3.0, 12, 5.6, 5.4, 1.8, 0x2665A4, { ry: Math.PI / 2, matOpts: { transparent: true, opacity: 0.88, roughness: 0.14 } });
  box(intlG, 24.5, 5.6, 10.6, 0.24, 5.8, 0.24, 0xF5F2EB, { rx: 0.48 });
  box(intlG, 24.5, 5.6, 13.4, 0.24, 5.8, 0.24, 0xF5F2EB, { rx: -0.48 });
  box(intlG, 24.35, 3.15, 12, 0.14, 0.48, 5.6, 0xC83228); // 红色欢迎横幅
  const iSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshStandardMaterial({ map: makeSignTex(['国 际 部'], { bg: '#215447', fg: '#F3D278', cw: 512, ch: 128, font: 'bold 62px "Songti SC", serif' }) }));
  iSign.position.set(25.9, 4.8, -1.5); iSign.rotation.y = -Math.PI / 2; intlG.add(iSign);
  // 国际部最北端紧邻单层「体育室」附房（补齐西面门廊雨棚、台阶、清晰「体育室」招牌与立体双开玻璃门，彻底告别用途不明！）
  const sportRoomG = makeBlock(intlG, { x: 32, z: -11.5, w: 7.8, h: 4.2, d: 5.8, floors: 1, cols: 3, endCols: 3, wall: '#ECE6DA', win: '#7A99B0', pitched: true, pitchAxis: 'z', pitchColor: 0x7A5746, kind: 'teaching' });
  intlLowProxies.push(sportRoomG.userData.lowProxy);
  lodTargets.yw_intl = { lowProxies: intlLowProxies, clickMeta: { title: '国际部 · 体育室', filter: F.intl } };
  box(intlG, 27.4, 3.28, -11.5, 1.5, 0.22, 3.6, 0xE7DFCE); // 体育室朝西门雨棚
  addSnowBox(intlG, 27.4, 3.49, -11.5, 1.6, 0.18, 3.7);
  addSolidStairs(intlG, { x: 28.0, z: -11.5, baseY: 0.55, width: 3.2, steps: 2, totalH: 0.26, depth: 0.72, dirX: -1, color: 0xDFD7C8 });
  const sportRoomSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), new THREE.MeshStandardMaterial({ map: makeSignTex(['体  育  室'], { bg: '#2B5B78', fg: '#FAF6EE', cw: 384, ch: 96, font: 'bold 50px "Songti SC", serif' }) }));
  sportRoomSign.position.set(27.98, 3.78, -11.5); sportRoomSign.rotation.y = -Math.PI / 2; intlG.add(sportRoomSign);
  // 国际部门前（建筑与走车走路的操场东小道之间）：暖棕防腐木围栏（留出南北大门与体育室门进出豁口，围起门前绿化边！）
  {
    const woodMat = MAT(0x7B4E2D, { roughness: 0.84 });
    const woodTopMat = MAT(0x8E5D38, { roughness: 0.78 });
    for (const [z1, z2] of [[-14.2, -13.0], [-9.8, -4.2], [1.2, 9.0], [14.8, 19.6]]) {
      const len = z2 - z1, cz = (z1 + z2) / 2;
      registerShrub(box(intlG, 24.15, 0.72, cz, 0.45, 0.28, len, 0x3E703F, { cast: false })); // 木围栏内侧贴边窄绿带
      box(intlG, 23.82, 1.48, cz, 0.09, 0.11, len, 0, { mat: woodTopMat, cast: false }); // 顶部横木扶手
      box(intlG, 23.82, 1.08, cz, 0.07, 0.09, len, 0, { mat: woodMat, cast: false });    // 中道横木条
      box(intlG, 23.82, 0.78, cz, 0.07, 0.09, len, 0, { mat: woodMat, cast: false });    // 下道横木条
      for (let pz = z1; pz <= z2 + 0.05; pz += 1.65) {
        box(intlG, 23.82, 1.06, pz, 0.13, 1.06, 0.13, 0, { mat: woodMat });
      }
    }
  }
  campus.add(intlG);
  registerClickable(intlG, { title: '国际部 · 体育室', filter: F.intl, pinName: '国际部', pinPos: [31, 12.6, 5], pinColor: '#3E6E85', priority: 7, tier: 2 });

  // 国际部东背面 & 北侧枕木小路两侧：林下明暗层次草坪 + 高瘦刷白成熟乔木 + 连续弯道白鹅卵石枕木小径（1:1 实拍 `photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp`）
  registerGrass(box(campus, 41.8, 0.59, 1.5, 10.6, 0.08, 35.0, 0x5B8D50, { cast: false }));    // 国际部后面靠东围墙草坪带
  registerGrass(box(campus, 35.4, 0.59, -25.8, 22.8, 0.08, 22.0, 0x55854B, { cast: false }));  // 国际部北侧枕木小路林下草坪（微降正午明度去塑料感）
  // 林下自然树荫与草地深浅色斑（0 新增纹理）
  {
    const shadeMat = MAT(0x3D633A, { roughness: 0.96, transparent: true, opacity: 0.42 });
    const leafLitterMat = MAT(0x7B6443, { roughness: 0.95, transparent: true, opacity: 0.52 });
    const shadeSpots = [
      [26.2, -18.8, 4.6, 3.8], [26.8, -24.5, 5.2, 4.2], [26.0, -31.2, 4.8, 4.0],
      [31.5, -20.0, 4.4, 4.0], [34.5, -28.0, 4.8, 4.2], [29.6, -22.2, 4.2, 3.6],
    ];
    for (const [sx, sz, sw, sd] of shadeSpots) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14), shadeMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(sx, 0.634, sz);
      m.scale.set(sw * 0.5, sd * 0.5, 1);
      m.receiveShadow = true;
      campus.add(m);
    }
    const litterInst = new THREE.InstancedMesh(UNIT_BOX_GEO, leafLitterMat, 56);
    const lMat4 = new THREE.Matrix4(), lPos = new THREE.Vector3(), lQuat = new THREE.Quaternion(), lScale = new THREE.Vector3(), lEuler = new THREE.Euler();
    for (let i = 0; i < 56; i++) {
      const lx = 24.4 + ((i * 7.13) % 8.4);
      const lz = -15.8 - ((i * 3.79) % 20.5);
      lPos.set(lx, 0.637, lz);
      lEuler.set(0, (i * 1.9) % (Math.PI * 2), 0);
      lQuat.setFromEuler(lEuler);
      lScale.set(0.18 + (i % 4) * 0.05, 0.008, 0.11 + (i % 3) * 0.04);
      lMat4.compose(lPos, lQuat, lScale);
      litterInst.setMatrixAt(i, lMat4);
    }
    campus.add(litterInst);
  }
  for (const [gx, gz, ww, hr] of [
    [39.5, 12, false, 1.0], [41.2, 2, false, 1.05], [40.0, -9, false, 1.0],
    [31.5, -20, true, 1.38], [34.5, -28, true, 1.32], [39.0, -24, false, 1.25], [33.0, -34, true, 1.28],
    [36.5, -17.5, false, 1.22], [38.2, -32.0, false, 1.18],
  ]) {
    tree(campus, gx, gz, { whitewash: ww, deciduous: true, r: (1.55 + rnd() * 0.42) * Math.min(1.18, hr), h: (2.35 + rnd() * 0.55) * hr, leaf: 0x3F733F });
  }
  // 东背面保留少量自然灌木（北侧小路改用麦冬草丛、观叶红植与青灰石块）
  for (const [bx, bz] of [[37.5, 8], [38.2, -3]]) {
    registerShrub(sphere(campus, bx, 0.96, bz, 0.78, 0x3A6F3E, { sy: 0.72, cast: false }));
  }

  // 统一中心线：国际部北侧「连续白鹅卵石嵌横向深色枕木小径」（严守主路东缘 x>=24.0 零越界，南口正对操场 z=-16 台阶零阻挡！）
  const EAST_SLEEPER_CTRL = [
    [24.95, -16.0],
    [25.70, -18.5],
    [26.38, -22.0],
    [25.52, -26.2],
    [26.28, -30.5],
    [25.72, -34.2],
    [25.35, -36.5],
  ];
  const eastSleeperCurve = new THREE.CatmullRomCurve3(
    EAST_SLEEPER_CTRL.map(([x, z]) => new THREE.Vector3(x, 0.635, z)),
    false,
    'catmullrom',
    0.45
  );
  window.__eastSleeperPath = Array.from({ length: 18 }, (_, i) => {
    const pt = eastSleeperCurve.getPointAt(i / 17);
    return [Number(pt.x.toFixed(3)), Number(pt.z.toFixed(3))];
  });
  {
    const sleeperGroup = new THREE.Group();
    const segs = 68;
    const halfW = 0.78;
    const edgeW = 0.90;
    const posArr = [], colArr = [], idxArr = [];
    const cLight = new THREE.Color(0xECE8DF);
    const cMid = new THREE.Color(0xDDD8CD);
    const cEdge = new THREE.Color(0x8E8B80);
    const tmpCol = new THREE.Color();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const pt = eastSleeperCurve.getPointAt(u);
      const tan = eastSleeperCurve.getTangentAt(u).normalize();
      const nx = -tan.z, nz = tan.x; // 水平法向
      const jitter = Math.sin(i * 1.7) * 0.035;
      // 4 点截面：左外缘、左石带、右石带、右外缘（微拱防与草坪闪面）
      const offsets = [-edgeW + jitter, -halfW + jitter, halfW + jitter, edgeW + jitter];
      const ys = [0.620, 0.638, 0.638, 0.620];
      for (let k = 0; k < 4; k++) {
        posArr.push(pt.x + nx * offsets[k], ys[k], pt.z + nz * offsets[k]);
        if (k === 0 || k === 3) tmpCol.copy(cEdge);
        else tmpCol.copy(cLight).lerp(cMid, (Math.sin(i * 3.1 + k * 2.3) * 0.5 + 0.5) * 0.65);
        colArr.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
      if (i < segs) {
        const b0 = i * 4, b1 = (i + 1) * 4;
        for (let s = 0; s < 3; s++) {
          // 逆时针绕序使法线严格朝 +Y 向上，避免背面剔除！
          idxArr.push(b0 + s, b1 + s + 1, b1 + s, b0 + s, b0 + s + 1, b1 + s + 1);
        }
      }
    }
    const stripGeo = new THREE.BufferGeometry();
    stripGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    stripGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    stripGeo.setIndex(idxArr);
    stripGeo.computeVertexNormals();
    const stripMat = MAT(0xFFFFFF, { vertexColors: true, roughness: 0.94, side: THREE.DoubleSide });
    const stripMesh = new THREE.Mesh(stripGeo, stripMat);
    stripMesh.receiveShadow = true;
    sleeperGroup.add(stripMesh);

    // 沿弧长嵌入 24 块深棕/炭褐横向枕木（严格随切线自然转向，允许微小间距变化）
    const totalLen = eastSleeperCurve.getLength();
    const sleeperCount = 24;
    const slInst = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xFFFFFF, { roughness: 0.88 }), sleeperCount);
    slInst.receiveShadow = true;
    const slCols = [new THREE.Color(0x46382E), new THREE.Color(0x524236), new THREE.Color(0x3D322A)];
    const m4 = new THREE.Matrix4(), vPos = new THREE.Vector3(), qRot = new THREE.Quaternion(), vScl = new THREE.Vector3(), eul = new THREE.Euler();
    for (let i = 0; i < sleeperCount; i++) {
      const baseU = (i + 0.5) / sleeperCount;
      const jitterU = Math.sin(i * 4.3) * 0.004;
      const u = Math.max(0.015, Math.min(0.985, baseU + jitterU));
      const pt = eastSleeperCurve.getPointAt(u);
      const tan = eastSleeperCurve.getTangentAt(u).normalize();
      const ang = Math.atan2(tan.x, tan.z);
      vPos.set(pt.x, 0.654, pt.z);
      eul.set(0, ang, 0);
      qRot.setFromEuler(eul);
      vScl.set(1.38 + (i % 3) * 0.04, 0.046, 0.31 + ((i + 1) % 2) * 0.02);
      m4.compose(vPos, qRot, vScl);
      slInst.setMatrixAt(i, m4);
      slInst.setColorAt(i, slCols[i % slCols.length]);
    }
    sleeperGroup.add(slInst);

    // 合批 320 枚低面扁圆鹅卵石颗粒（1 DrawCall，0 新增纹理，点缀于枕木间隙呈现真实碎石质感）
    const pebbleGeo = new THREE.DodecahedronGeometry(0.085, 0);
    pebbleGeo.scale(1.15, 0.36, 0.88);
    const pebCount = IS_MOBILE ? 180 : 320;
    const pebInst = new THREE.InstancedMesh(pebbleGeo, MAT(0xFFFFFF, { roughness: 0.86 }), pebCount);
    const pebCols = [new THREE.Color(0xF6F4EE), new THREE.Color(0xE4E0D6), new THREE.Color(0xD2CFC7), new THREE.Color(0xEAE7DF)];
    for (let i = 0; i < pebCount; i++) {
      const u = ((i * 0.6180339) % 0.97) + 0.015;
      const pt = eastSleeperCurve.getPointAt(u);
      const tan = eastSleeperCurve.getTangentAt(u).normalize();
      const nx = -tan.z, nz = tan.x;
      const lat = (((i * 2.71828) % 1) - 0.5) * 1.44;
      vPos.set(pt.x + nx * lat, 0.646, pt.z + nz * lat);
      eul.set(0, (i * 1.37) % (Math.PI * 2), 0);
      qRot.setFromEuler(eul);
      const s = 0.72 + (i % 5) * 0.14;
      vScl.set(s, 0.8 + (i % 3) * 0.15, s * 0.9);
      m4.compose(vPos, qRot, vScl);
      pebInst.setMatrixAt(i, m4);
      pebInst.setColorAt(i, pebCols[i % pebCols.length]);
    }
    pebInst.receiveShadow = true;
    sleeperGroup.add(pebInst);

    // 实拍同款低矮白色竖条木栅栏（沿东主道与小路之间绿带 x=23.98，z=-17.9..-35.3，避开南入口 -16 与北出口 -36.5）
    const fenceZStart = -17.9, fenceZEnd = -35.3;
    const picketCount = 46;
    const fenceMat = MAT(0xF2EFE9, { roughness: 0.78 });
    const picketInst = new THREE.InstancedMesh(UNIT_BOX_GEO, fenceMat, picketCount + 2);
    for (let i = 0; i < picketCount; i++) {
      const fz = fenceZStart + (i / (picketCount - 1)) * (fenceZEnd - fenceZStart);
      vPos.set(23.98, 0.96, fz);
      qRot.identity();
      vScl.set(0.055, 0.74, 0.085);
      m4.compose(vPos, qRot, vScl);
      picketInst.setMatrixAt(i, m4);
    }
    // 上下两道白色横档
    const fLen = Math.abs(fenceZEnd - fenceZStart);
    const fMid = (fenceZStart + fenceZEnd) * 0.5;
    vPos.set(23.98, 1.24, fMid); qRot.identity(); vScl.set(0.075, 0.07, fLen + 0.1); m4.compose(vPos, qRot, vScl);
    picketInst.setMatrixAt(picketCount, m4);
    vPos.set(23.98, 0.80, fMid); qRot.identity(); vScl.set(0.065, 0.065, fLen + 0.1); m4.compose(vPos, qRot, vScl);
    picketInst.setMatrixAt(picketCount + 1, m4);
    picketInst.castShadow = !IS_MOBILE;
    picketInst.receiveShadow = true;
    sleeperGroup.add(picketInst);

    // 实拍同款青灰天然景观石（9 块）+ 细叶麦冬草丛（30 丛）+ 暗红/紫红心观叶植物红朱蕉（8 丛）
    const rockGeo = new THREE.DodecahedronGeometry(0.42, 0);
    const rockSpots = [
      [24.55, -18.2, 1.15, 0.75, 0.95], [27.25, -20.6, 1.35, 0.82, 1.05], [24.62, -23.8, 0.95, 0.68, 0.88],
      [26.90, -24.8, 1.05, 0.72, 0.92], [24.50, -28.4, 1.25, 0.78, 1.00], [27.15, -29.2, 0.92, 0.65, 0.85],
      [24.65, -31.8, 1.10, 0.70, 0.92], [26.85, -34.8, 1.20, 0.74, 0.98], [28.60, -23.4, 1.30, 0.85, 1.05],
    ];
    const rockInst = new THREE.InstancedMesh(rockGeo, MAT(0x9A9991, { roughness: 0.93 }), rockSpots.length);
    rockSpots.forEach(([rx, rz, sx, sy, sz], idx) => {
      vPos.set(rx, 0.72, rz);
      eul.set(idx * 0.4, idx * 1.1, idx * 0.25);
      qRot.setFromEuler(eul);
      vScl.set(sx, sy, sz);
      m4.compose(vPos, qRot, vScl);
      rockInst.setMatrixAt(idx, m4);
    });
    rockInst.castShadow = !IS_MOBILE;
    rockInst.receiveShadow = true;
    sleeperGroup.add(rockInst);

    // 麦冬草丛（每丛 6 片向外舒展的深绿细长叶，单次 InstancedMesh 绘制）
    const grassTufts = [
      [24.7, -17.6], [26.9, -18.2], [24.6, -19.8], [27.4, -21.4], [24.7, -22.2], [27.6, -23.2],
      [24.6, -24.6], [26.7, -25.2], [24.5, -27.2], [27.2, -27.8], [24.7, -29.4], [27.5, -30.6],
      [24.6, -32.6], [26.9, -33.2], [24.5, -34.8], [26.7, -35.6], [28.8, -17.0], [29.0, -21.5],
      [28.9, -28.8], [29.0, -35.0], [30.8, -19.5], [32.1, -20.6], [27.3, -19.6], [24.8, -26.0],
    ];
    const bladeInst = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xFFFFFF, { roughness: 0.88 }), grassTufts.length * 6);
    const bladeCols = [new THREE.Color(0x3B6E3A), new THREE.Color(0x4C7F44), new THREE.Color(0x2F5B31)];
    let bi = 0;
    for (let t = 0; t < grassTufts.length; t++) {
      const [gx, gz] = grassTufts[t];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + t * 0.45;
        vPos.set(gx + Math.cos(a) * 0.14, 0.78, gz + Math.sin(a) * 0.14);
        eul.set(Math.sin(a) * 0.48, a, Math.cos(a) * 0.48);
        qRot.setFromEuler(eul);
        vScl.set(0.065, 0.42 + (k % 3) * 0.09, 0.032);
        m4.compose(vPos, qRot, vScl);
        bladeInst.setMatrixAt(bi, m4);
        bladeInst.setColorAt(bi++, bladeCols[(t + k) % bladeCols.length]);
      }
    }
    sleeperGroup.add(bladeInst);

    // 暗红/紫红心观叶植物（还原实拍近景最醒目的暗红叶簇！）
    const redTufts = [
      [24.85, -18.5], [27.05, -21.0], [24.65, -24.1], [26.75, -26.9],
      [24.65, -28.9], [27.05, -31.8], [24.75, -34.2], [28.75, -23.0],
    ];
    const redInst = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xFFFFFF, { roughness: 0.76 }), redTufts.length * 7);
    const redCols = [new THREE.Color(0x4E1B24), new THREE.Color(0x7B2133), new THREE.Color(0x9E263D)];
    let ri = 0;
    for (let t = 0; t < redTufts.length; t++) {
      const [rx, rz] = redTufts[t];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + t * 0.7;
        const inner = k >= 5;
        vPos.set(rx + Math.cos(a) * (inner ? 0.07 : 0.16), inner ? 0.86 : 0.80, rz + Math.sin(a) * (inner ? 0.07 : 0.16));
        eul.set(Math.sin(a) * (inner ? 0.28 : 0.56), a, Math.cos(a) * (inner ? 0.28 : 0.56));
        qRot.setFromEuler(eul);
        vScl.set(0.11, inner ? 0.44 : 0.38, 0.025);
        m4.compose(vPos, qRot, vScl);
        redInst.setMatrixAt(ri, m4);
        redInst.setColorAt(ri++, redCols[inner ? 2 : (k % 2)]);
      }
    }
    sleeperGroup.add(redInst);

    campus.add(sleeperGroup);
    registerClickable(sleeperGroup, { title: '国际部枕木小路', filter: F.intl, pinName: '枕木小路', pinPos: [25.8, 3.2, -25.8], pinColor: '#4A5D46', priority: 5, tier: 2 });
  }
  // 枕木小路东侧草坪上的 3 把木条弧扶手长椅（避让弯道与树排，面向操场与小路）
  bench(campus, 27.95, -18.5, -Math.PI / 2);
  bench(campus, 27.95, -26.0, -Math.PI / 2);
  bench(campus, 27.95, -33.5, -Math.PI / 2);
}

/* ---------- [4] 操场西侧：小学部大院（按俯瞰图南延紧凑贴近中学部！北端圆弧波浪青绿压顶无窗户屋顶 + 蓝小操场与露天洗手台 + 实验楼连廊 + 圆形实验楼 + 路尽头独立公共厕所） ---------- */
{
  const priG = new THREE.Group();
  const priMainG = makeBlock(priG, { x: -29, z: 17.5, w: 9.2, h: 11.6, d: 42, floors: 4, cols: 4, endCols: 16, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0xE6DFD0 });
  // 北端招牌圆弧曲面山墙（3 元材质数组 [侧立面, 纯浅米平整屋顶, 屋顶]，屋顶绝无窗户！）
  const arcWall = makeFacadeMat({ floors: 4, cols: 8, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching' });
  const arcRoof = MAT(0xE8E1D2, { roughness: 0.86 });
  const arcCyl = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 11.6, 28), [arcWall, arcRoof, arcRoof]);
  arcCyl.position.set(-29, 0.55 + 5.8, -3.5); arcCyl.castShadow = true; arcCyl.receiveShadow = true; priG.add(arcCyl);
  // 标志性平滑弧形波浪青绿压顶（精准朝北 -Z 面对泳池，零锯齿方块！）+ 底层蓝色柱廊门厅（1:1 `media_1798167900684_6adae90e.jpg`）
  const arcWave = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.36, 10, 32, Math.PI), MAT(0x36766D, { roughness: 0.72 }));
  arcWave.rotation.x = -Math.PI / 2; arcWave.position.set(-29, 0.55 + 11.75, -3.5); priG.add(arcWave);
  addSnowMesh(priG, new THREE.CylinderGeometry(4.66, 4.66, 0.26, 28), -29, 0.55 + 11.78, -3.5);
  const lowCanopy = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.38, 24, 1, false, Math.PI * 0.5, Math.PI * 0.78), MAT(0x2E6D9A));
  lowCanopy.position.set(-29, 0.55 + 3.1, -3.5); priG.add(lowCanopy);
  addSnowMesh(priG, new THREE.CylinderGeometry(5.44, 5.44, 0.20, 24, 1, false, Math.PI * 0.5, Math.PI * 0.78), -29, 0.55 + 3.38, -3.5);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.58 + (i / 3) * Math.PI * 0.64;
    cyl(priG, -29 + Math.sin(a) * 5.05, 0.55 + 1.55, -3.5 + Math.cos(a) * 5.05, 0.16, 0.16, 3.0, 0x2E6D9A, { seg: 8 });
  }
  // 1:1 卫星图 `crop_west_sat.jpg` & 2014 规划图：小学部北端向西横拉的 2 层「北翼横楼」（紧贴蓝小操场北沿小红棚，无缝咬合小学圆弧楼，彻底填实小操场与泳池间空档！）
  const priNorthWingG = makeBlock(priG, { x: -42.0, z: -5.6, w: 15.6, h: 7.6, d: 4.6, floors: 2, cols: 7, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6A6D72 });
  lodTargets.yw_primary = { lowProxies: [priMainG.userData.lowProxy, arcCyl, priNorthWingG.userData.lowProxy], clickMeta: { title: '小学部教学楼', filter: F.primary } };
  // 1:1 卫星图 `crop_west_sat.jpg`：泳池/下沉图书馆西侧「更衣生活配套平房 + 紧贴西沿亮蓝色长雨棚」（补齐清晰 10 扇工整窗、朝东门与标牌！）
  {
    const westSvcG = new THREE.Group();
    const westSvcLowProxies = [];
    const westSvcBlockG = makeBlock(westSvcG, { x: -44.2, z: -23.5, w: 5.4, h: 4.2, d: 24.5, floors: 1, cols: 2, endCols: 10, wall: '#ECE8DF', win: '#6D8BA0', kind: 'teaching', roofColor: 0xD4CEC2 });
    westSvcLowProxies.push(westSvcBlockG.userData.lowProxy);
    westSvcLowProxies.push(box(westSvcG, -41.0, 3.28, -23.5, 1.2, 0.20, 3.2, 0xDFD7C8));
    const wSvcSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.56), new THREE.MeshStandardMaterial({ map: makeSignTex(['配 套 用 房'], { bg: '#3E6B7A', fg: '#FAF6EE', cw: 384, ch: 96, font: 'bold 46px "PingFang SC", sans-serif' }) }));
    wSvcSign.position.set(-41.46, 3.68, -23.5); wSvcSign.rotation.y = Math.PI / 2; westSvcG.add(wSvcSign);
    // 紧挨配套房西沿的卫星图标志性亮蓝色长雨棚/车棚
    westSvcLowProxies.push(box(westSvcG, -48.6, 3.45, -21.5, 3.8, 0.24, 22.0, 0x4C79B8, { rz: 0.08 }));
    addSnowBox(westSvcG, -48.62, 3.68, -21.5, 3.9, 0.22, 22.1, { rz: 0.08 });
    for (let pz = -31.5; pz <= -11.5; pz += 4.0) {
      westSvcLowProxies.push(cyl(westSvcG, -50.2, 1.95, pz, 0.09, 0.09, 2.9, 0xDCE2E8, { seg: 6 }));
    }
    box(westSvcG, -48.6, 0.60, -21.5, 3.6, 0.08, 22.0, 0xD8D3C8, { cast: false });
    campus.add(westSvcG);
    lodTargets.yw_west_svc = { lowProxies: westSvcLowProxies, clickMeta: { title: '西侧生活配套用房', filter: F.primary } };
  }

  // 小学部独立围合蓝色小操场（精准对照 `sat_south_playground_zoom.jpg` 收至 z=-1.2..13.6，为院内南侧正方形小实验楼与工字形大实验楼留出真实地盘！）
  const miniG = new THREE.Group();
  box(miniG, -42.5, 0.60, 6.2, 13.4, 0.1, 14.8, 0x3D78A3, { cast: false });
  box(miniG, -42.5, 0.66, 6.2, 11.6, 0.04, 13.2, 0x4F90BC, { cast: false });
  // 小操场南延至两栋实验楼东侧的浅蓝小庭院地坪（1:1 卫星图！）
  box(miniG, -37.2, 0.57, 25.0, 6.8, 0.08, 25.0, 0x4A85AE, { cast: false });
  // 球场中线、中圈与端线白线
  box(miniG, -42.5, 0.70, 6.2, 11.4, 0.02, 0.16, 0xFFFFFF, { cast: false });
  const mRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.68, 24), MAT(0xFFFFFF));
  mRing.rotation.x = -Math.PI / 2; mRing.position.set(-42.5, 0.71, 6.2); miniG.add(mRing);
  // 小学部小操场南北两端及侧边 4 座完整立体篮球架（带斜探挑臂、红瞄准方框、橙红篮圈与洁白编织篮网！）
  for (const [hx, hz, ry] of [[-42.5, 0.2, 0], [-42.5, 12.3, Math.PI], [-36.7, 4.4, -Math.PI / 2], [-36.7, 8.6, -Math.PI / 2]]) {
    const hg = addBasketballHoop(miniG, hx, hz, ry, 0x265985, 0.88);
    hg.position.y = 0.66;
  }
  // 2023 4K 航拍 `v1_42s.jpg` & `v2_06s.jpg`：小学部东沿西主道边一排很有辨识度的「矮棕榈树」（错开今日版蓝拱立柱，零穿模！）
  for (const pz of [-0.7, 3, 6.8, 12, 22.5, 27.8, 32.3, 34.6]) {
    const pg = new THREE.Group(); pg.position.set(-23.67, 0.58, pz); pg.scale.set(0.39, 0.85, 0.68);
    cyl(pg, 0, 1.05, 0, 0.18, 0.26, 2.1, 0x6A533E, { seg: 7 });
    for (let li = 0; li < 6; li++) {
      const a = (li / 6) * Math.PI * 2;
      box(pg, Math.cos(a) * 0.72, 2.18, Math.sin(a) * 0.72, 1.35, 0.08, 0.42, li % 2 ? 0x3E7B3F : 0x4C8B48, { ry: -a, rz: -0.26, cast: false });
    }
    priG.add(pg);
  }
  // 小操场西沿 4 块航拍 `v1_42s.jpg` 标志性「暗红色篮球半场限制区」+ 院内南沿两棵挺拔雪松（避开课间跑动区！）
  for (let i = 0; i < 4; i++) {
    box(miniG, -46.8, 0.69, 1.5 + i * 3.1, 2.6, 0.03, 2.4, 0xA84240, { cast: false });
  }
  for (const [cx, cz] of [[-38.2, 12.8], [-46.2, 13.0]]) {
    tree(miniG, cx, cz, { pine: true, h: 1.8 });
  }
  // 小操场西沿 3 张红褐户外小活动桌/乒乓台（对齐俯瞰图西边三小块！）
  for (let i = 0; i < 3; i++) {
    box(miniG, -47.4, 1.05, 2.8 + i * 3.2, 1.35, 0.12, 1.9, 0xC85C48);
    box(miniG, -47.4, 0.82, 2.8 + i * 3.2, 0.9, 0.44, 1.3, 0x555960);
  }
  box(miniG, -42.5, 2.1, -1.8, 5.8, 0.28, 2.4, 0xB84A39); // 北端小红雨棚小主席台
  addSnowBox(miniG, -42.5, 2.35, -1.8, 5.9, 0.22, 2.5);
  for (const px of [-44.8, -40.2]) cyl(miniG, px, 1.3, -1.8, 0.10, 0.10, 1.5, 0xF5F2EB, { seg: 6 });
  // 小学部西侧面向小操场的出入口大门与小楼梯已随 yw_primary.glb 首层抬高柱廊一体精雕（微敞双开玻璃大门由 addRealisticDoor 安放于退缩柱廊内墙 x=-31.70）
  // 小学部小操场边「露天瓷砖长条洗手台」（紧贴小学部西柱廊台基、紧邻小操场东侧南段，配不锈钢水槽 + 6 个银色水龙头 + 挡水背板！）
  {
    const washG = new THREE.Group(); washG.position.set(-34.18, 0.55, 11.4);
    box(washG, 0, 0.48, 0, 0.95, 0.92, 4.6, 0xF4F2EC);                  // 白瓷砖池体
    box(washG, -0.06, 0.94, 0, 0.66, 0.10, 4.2, 0x9CB4C2, { cast: false }); // 不锈钢/浅灰水槽面
    box(washG, 0.38, 1.24, 0, 0.16, 0.66, 4.6, 0xE4E8EC);                // 贴墙瓷砖挡水背板
    const tapMat = MAT(0xDCE2E8, { metalness: 0.80, roughness: 0.22 });
    for (let i = 0; i < 6; i++) {
      const tz = -1.8 + i * 0.72;
      box(washG, 0.18, 1.18, tz, 0.26, 0.06, 0.06, 0, { mat: tapMat, cast: false });
      cyl(washG, 0.06, 1.12, tz, 0.025, 0.025, 0.14, 0, { mat: tapMat, seg: 6, cast: false });
    }
    miniG.add(washG);
  }
  const miniBall = sphere(playBalls, -42.0, 0.90, 4.6, 0.18, 0xE57A35);
  miniBall.userData.isMiniBball = true; miniBall.visible = false;
  priG.add(miniG);
  registerClickable(miniG, { title: '小学部小操场 · 露天洗手台', filter: F.primary, pinName: '小学部小操场', pinPos: [-42.5, 4.6, 6.2], pinColor: '#3E7EA8', priority: 6, tier: 2 });

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：小学操场里面南侧「较小正方形独栋实验楼」（3 层方正白墙青绿腰线 + 深灰平顶 + 朝东门厅雨棚！）
  const smallLabG = new THREE.Group();
  const smallLabBlockG = makeBlock(smallLabG, { x: -45.0, z: 18.2, w: 8.2, h: 8.2, d: 8.0, floors: 3, cols: 4, endCols: 4, wall: '#F3EFE6', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6F7378 });
  box(smallLabG, -40.2, 3.55, 18.2, 1.4, 0.26, 3.6, 0xEFEAE0); // 门厅雨棚（真玻璃门由 addRealisticDoor 统一构建）
  lodTargets.yw_lab_small = { lowProxies: [smallLabBlockG.userData.lowProxy], clickMeta: { title: '小学部独栋小实验楼', filter: F.lab } };
  // 1:1 2023 4K 航拍 `v2_60s.jpg`：两栋实验楼之间的「浓密翠绿爬山虎拱顶长廊隧道」（严实联通小学部与实验楼西侧庭院，告别零散小树！）
  {
    const tunG = new THREE.Group(); tunG.position.set(-41.2, 0.55, 24.4);
    const low = corridorProxy(tunG, 'yw_corr_lab_tunnel', '实验楼花架隧道', F.lab);
    // 东端止于局部 +3.60（世界 -37.60，严贴大实验楼东翼），彻底留空小学部与实验楼之间的蓝庭院南北通道！
    const runs = [[-6.1, -2.81, -1.92, -0.68], [-2.81, 0.48, -1.92, -0.68], [0.48, 3.60, -1.92, 0.87]];
    for (const [a,b,n,t] of runs) {
      const x = (a+b)/2, z = (n+t)/2, w = b-a, d = t-n;
      for (const px of [a+0.11,b-0.11]) for (const pz of [n+0.13,t-0.13])
        box(low, px, 1.88, pz, 0.13, 3.68, 0.13, 0x476753);
      box(low, x, 3.73, z, w, 0.18, d, 0x526654);
      box(low, x, 0.03, z, w, 0.08, d, 0x999F96);
      roofVine(box(tunG, x, 3.84, z, w, 0.18, d, 0x2F6636), 3.82);
      addSnowBox(tunG,x,3.96,z,w,0.28,d);
    }
    const tCols = [0x2C6333, 0x3B783E, 0x4A8B48, 0x24552B];
    for (let i = 0; i < 11; i++) {
      const vx = -5.8 + i * 0.90;
      const [a,b,n,t] = runs.find(r => vx <= r[1]) || runs[runs.length - 1];
      const px = Math.max(a+0.27, Math.min(b-0.27, vx));
      roofVine(sphere(tunG, px, 3.84 + rnd()*0.16, (n+t)/2+(rnd()-0.5)*0.16, 0.98+rnd()*0.22,
        tCols[Math.floor(rnd()*4)], { sx: 0.63, sy: 0.39, sz: (t-n)*0.37, cast: false }), 3.82);
      // 高出藤架顶面的绒雪，冬季与屋面雪连成一体（保持 11 枚雪帽与 241 基线严格一致）
      addSnowMesh(tunG,snowCapGeo,px,4.02,(n+t)/2,{sx:0.53,sy:0.20,sz:(t-n)*0.32});
      for (const pz of [n+0.12,t-0.12])
        registerVine(sphere(tunG, px, 3.17, pz, 0.51, pz < (n+t)/2 ? 0x3D7A41 : 0x356E39, { sx: 0.51, sy: 1.15, sz: 0.23, cast: false }));
    }
    priG.add(tunG);
  }
  priG.add(smallLabG);
  registerClickable(smallLabG, { title: '小学部独栋小实验楼', filter: F.lab, pinName: '小实验楼', pinPos: [-45.0, 11.4, 18.2], pinColor: '#4E7C74', priority: 6, tier: 2 });

  // 工字形大实验楼 ↔ 小学部南段「亮浅米灰带盖连廊」（严丝合缝连接工字楼东侧中腰与小学主楼南段 + 檐口垂挂翠绿爬山虎！）
  const corrG = new THREE.Group();
  const bridgeLow = corridorProxy(corrG, 'yw_corr_lab_bridge', '实验楼连廊', F.lab);
  for (const cx of [-38.75, -36.65, -34.32]) {
    for (const z of [31.3,34.3]) cyl(bridgeLow, cx, 2.35, z, 0.16, 0.16, 3.6, 0xF8F5EE, { seg: 8 });
  }
  box(bridgeLow, -36.51, 0.58, 32.8, 5.6, 0.08, 3.4, 0xE6DFD2, { cast: false });
  box(bridgeLow, -36.71, 4.25, 32.8, 5.94, 0.36, 3.8, 0xECE8DF);
  addSnowBox(corrG, -36.71, 4.55, 32.8, 5.94, 0.24, 3.8);
  box(bridgeLow, -36.71, 4.05, 32.8, 5.94, 0.10, 3.86, 0x487A70);
  for (let vx = -39.0; vx <= -33.4; vx += 1.3) {
    for (const vz of [30.85, 34.75]) {
      registerVine(sphere(corrG, Math.min(-34.38, vx), 4.28, vz, 0.40 + rnd() * 0.16, rnd() > 0.4 ? 0x3D7A42 : 0x528E4F, { sy: 0.72, cast: false }));
      if (rnd() > 0.4) registerVine(sphere(corrG, Math.min(-34.2, vx + 0.2), 3.65, vz, 0.26, 0x4A8548, { sy: 1.35, cast: false }));
    }
  }
  priG.add(corrG);
  registerClickable(corrG, { title: '实验楼连廊', filter: F.lab, pinName: '实验楼连廊', pinPos: [-36.2, 6.2, 32.8], pinColor: '#4E7C74', priority: 5, tier: 2 });

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：小学部大院西南角「粗壮工字形 + 南北上下两个对称半椭圆凸出」4 层大实验楼！
  const labG = new THREE.Group(); labG.position.set(-44.2, 0.55, 32.8);
  const labLowProxies = [];
  const labOpts = { floors: 4, wall: '#F2EEE5', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6F7378 };
  // ① 粗壮工字中腰（南北向核心躯干）
  const labMidG = makeBlock(labG, { x: 0, z: 0, w: 8.6, h: 11.2, d: 14.2, cols: 6, ...labOpts });
  // ② 工字上横翼（北翼）与 下横翼（南翼），形成厚重规整工字形轮廓！
  const labNorthG = makeBlock(labG, { x: 0, z: -4.9, w: 13.4, h: 11.2, d: 4.5, cols: 7, ...labOpts });
  const labSouthG = makeBlock(labG, { x: 0, z:  4.9, w: 13.4, h: 11.2, d: 4.5, cols: 7, ...labOpts });
  labLowProxies.push(labMidG.userData.lowProxy, labNorthG.userData.lowProxy, labSouthG.userData.lowProxy);
  // ③ 工字上下（正北面 & 正南面中央）标志性「深蓝玻璃竖向弧形楼梯间凸出」（照 2023 4K 航拍 `v2_60s.jpg` 醒目白框 + 湛蓝通高玻璃弧面！）
  const bayWallMat = makeFacadeMat({ floors: 4, cols: 6, wall: '#F2EEE5', win: '#2B6294', tealStripes: true, kind: 'teaching' });
  const bayTopMat = MAT(0x6F7378, { roughness: 0.86 });
  for (const bz of [-7.0, 7.0]) {
    const bay = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 11.2, 28), [bayWallMat, bayTopMat, bayTopMat]);
    bay.scale.set(3.2, 1, 1.85);
    bay.position.set(0, 5.6, bz);
    bay.castShadow = true; bay.receiveShadow = true;
    labG.add(bay);
    labLowProxies.push(bay);
    // 弧面中央通高湛蓝玻璃幕墙竖带（4K 航拍极具辨识度的标志细节！）
    labLowProxies.push(box(labG, 0, 5.6, bz + (bz > 0 ? 1.80 : -1.80), 1.45, 10.6, 0.16, 0x235B8E, { matOpts: { roughness: 0.18, metalness: 0.30 } }));
    const bayCap = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.36, 28), MAT(0x487A70));
    bayCap.scale.set(3.2, 1, 1.85);
    bayCap.position.set(0, 11.35, bz);
    labG.add(bayCap);
    labLowProxies.push(bayCap);
    addSnowMesh(labG, new THREE.CylinderGeometry(1.04, 1.04, 0.26, 28), 0, 11.66, bz, { sx: 3.2, sy: 1, sz: 1.85 });
  }
  lodTargets.yw_lab_big = { lowProxies: labLowProxies, clickMeta: { title: '工字形大实验楼', filter: F.lab } };
  // 朝东中腰连廊入口大门 + 朝南面向高中部前横路的南门雨棚与台阶（真玻璃门由 addRealisticDoor 统一构建，撤除纯黑块！）
  box(labG, 0, 3.60, 9.25, 4.0, 0.26, 1.4, 0xEFEAE0);
  box(labG, 0, 0.18, 9.25, 3.6, 0.36, 1.0, 0xDFD7C8);
  priG.add(labG);
  registerClickable(labG, { title: '工字形大实验楼', filter: F.lab, pinName: '实验楼', pinPos: [-44.2, 14.8, 32.8], pinColor: '#4E7C74', priority: 8, tier: 2 });

  campus.add(priG);
  registerClickable(priG, { title: '小学部 · 小操场 · 两栋实验楼', filter: F.primary, pinName: '小学部', pinPos: [-29, 15.2, 16], pinColor: '#B87D3B', priority: 9, tier: 1 });

  // 高中教学楼门口横路走到最西头紧挨实验楼旁的「长条形独立公共厕所」（按卫星图拉长至 15.2 单位 + 连排通风高窗 + 男女双侧宽门厅！）
  const wcG = new THREE.Group(); wcG.position.set(-41.2, 0.55, 50.0);
  box(wcG, 0, 1.95, 0, 15.2, 3.9, 5.4, 0xF4F0E7);
  box(wcG, 0, 4.05, 0, 15.8, 0.38, 6.0, 0x6F7880); // 浅灰平顶挑檐
  addSnowBox(wcG, 0, 4.36, 0, 15.92, 0.24, 6.12);
  box(wcG, 0, 3.68, 0, 15.35, 0.16, 5.55, 0x487A70); // 与教学楼统一的青绿细腰线
  // 朝北面向横路的男女双侧立体门框与半敞木纹门 + 连排白框通风高窗 + 「男/女」与「公共洗手间」标牌！
  for (const [dx, sexText, sexBg] of [[-4.6, '男 男厕', '#2B689E'], [4.6, '女 女厕', '#C05A72']]) {
    box(wcG, dx, 1.42, -2.72, 1.82, 2.58, 0.14, 0xDCD8CE); // 浅灰铝门框
    box(wcG, dx, 1.38, -2.75, 1.56, 2.40, 0.08, 0x6F7880); // 浅暗洗手间玄关屏风底
    box(wcG, dx + (dx < 0 ? -0.42 : 0.42), 1.36, -2.92, 0.82, 2.34, 0.07, 0xE6DFD2, { ry: dx < 0 ? 0.45 : -0.45 }); // 微敞门扇
    box(wcG, dx, 2.88, -3.18, 2.4, 0.18, 0.98, 0xEAE4D8);
    const sBadge = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.42), new THREE.MeshStandardMaterial({ map: makeSignTex([sexText], { bg: sexBg, fg: '#FFFFFF', cw: 256, ch: 96, font: 'bold 42px "PingFang SC", sans-serif' }) }));
    sBadge.position.set(dx, 2.66, -2.78); sBadge.rotation.y = Math.PI; wcG.add(sBadge);
  }
  for (const wx of [-6.4, -2.2, 0, 2.2, 6.4]) {
    for (const wz of [-2.72, 2.72]) {
      box(wcG, wx, 2.85, wz, 1.36, 0.78, 0.08, 0xEAE6DC, { cast: false }); // 白铝窗框
      box(wcG, wx, 2.85, wz + (wz < 0 ? -0.04 : 0.04), 1.18, 0.62, 0.04, 0x5B7B92, { cast: false });
      box(wcG, wx, 2.85, wz + (wz < 0 ? -0.05 : 0.05), 0.05, 0.62, 0.03, 0xEAE6DC, { cast: false });
    }
  }
  const wcSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.65), new THREE.MeshStandardMaterial({ map: makeSignTex(['公 共 洗 手 间'], { bg: '#3E6E78', fg: '#FFFFFF', cw: 384, ch: 96, font: 'bold 42px "PingFang SC", sans-serif' }) }));
  wcSign.position.set(0, 2.05, -2.76); wcSign.rotation.y = Math.PI; wcG.add(wcSign);
  campus.add(wcG);
  registerClickable(wcG, { title: '公共洗手间（实验楼旁）', filter: F.lm('campus'), pinName: '公共洗手间', pinPos: [-41.2, 6.2, 50.0], pinColor: '#5B7A82', priority: 4, tier: 2 });
}

/* ---------- [5] 北端 1:1 卫星图布局：4片红绿篮球场群 + 西北有横有竖交错「男生公寓群」 + 紧邻男生公寓正东的「一食堂(2F) / 二食堂(1F)」 ---------- */
{
  const courtG = new THREE.Group(); courtG.position.set(0, 0.61, -48);
  const cm = new THREE.Mesh(new THREE.BoxGeometry(32, 0.12, 16), new THREE.MeshStandardMaterial({ map: makeBasketballTex(), roughness: 0.88 }));
  cm.receiveShadow = true; courtG.add(cm);
  // 北区 4 片大篮球场 8 座完整立体篮球架（带前探斜臂、白板红方框、橙红金属篮圈与白色编织篮网，精准朝向各自半场！）
  for (const [hx, ry] of [[-14.2, Math.PI / 2], [-0.85, -Math.PI / 2], [0.85, Math.PI / 2], [14.2, -Math.PI / 2]]) {
    for (const hz of [-4.0, 4.0]) addBasketballHoop(courtG, hx, hz, ry, 0x3B6B58, 1.0);
  }
  for (const [bx, bz, tag] of [[-7, -45, 'northL'], [7, -51, 'northR']]) {
    const b = sphere(playBalls, bx, 0.92, bz, 0.21, 0xE07935);
    b.userData.isBball = true; b.userData.court = tag; b.userData.baseX = bx; b.userData.baseZ = bz;
  }
  // 1:1 卫星图 & 2014 规划图：紧围着 4 片篮球场群外缘一周的「修剪矮草垛/绿篱」（四面各留清晰进出开口，不挡通道与幼儿园大门！）
  const bhMat = MAT(0x2F6036, { roughness: 0.92 });
  for (const [hx, hz, hw, hd] of [
    // 南沿（z=+8.65，分三段在 x=-7 与 x=+7 留两个开口）
    [-12.6, 8.65, 7.6, 0.72], [0, 8.65, 10.2, 0.72], [12.6, 8.65, 7.6, 0.72],
    // 北沿（z=-8.65，分三段在 x=-6 与 x=+6 正对美乐幼儿园大门留开口）
    [-12.2, -8.65, 8.4, 0.72], [0, -8.65, 8.2, 0.72], [12.4, -8.65, 8.0, 0.72],
    // 西沿与东沿（x=±16.65，各留正中进出开口）
    [-16.65, -4.8, 0.72, 6.8], [-16.65, 4.8, 0.72, 6.8],
    [16.65,  -4.8, 0.72, 6.8], [16.65,  4.8, 0.72, 6.8],
  ]) {
    registerShrub(box(courtG, hx, 0.44, hz, hw, 0.88, hd, 0, { mat: bhMat }));
    addSnowBox(courtG, hx, 0.94, hz, hw + 0.04, 0.14, hd + 0.04);
  }
  campus.add(courtG);
  registerClickable(courtG, { title: '篮球场群', filter: F.playground, pinName: '篮球场群', pinPos: [0, 5.2, -48], pinColor: '#C05A45', priority: 7, tier: 2 });

  // 1:1 2023 4K 航拍 `v2_24s.jpg`/`v2_30s.jpg`「一食堂（南北向长条形 2F 橙红顶檐 + 南端白门厅 + 门口斑马线）& 二食堂（北侧 1F）」：精准紧邻男生公寓正东！
  const cantG = new THREE.Group();
  const canteenLowProxies = [];
  const cant1G = makeBlock(cantG, { x: -17.5, z: -67.5, w: 11.2, h: 7.4, d: 20.5, floors: 2, cols: 5, endCols: 10, wall: '#F2EFE9', win: '#7FA0B8', kind: 'teaching', roofColor: 0x6F7276 });
  canteenLowProxies.push(cant1G.userData.lowProxy);
  canteenLowProxies.push(box(cantG, -17.5, 7.95, -67.5, 11.6, 1.10, 20.9, 0xC6623B)); // 航拍标志性顶部暖橙红宽檐边带！
  addSnowBox(cantG, -17.5, 8.63, -67.5, 11.72, 0.28, 21.02);
  // 一食堂南门与西门、二食堂西门全部换装 addRealisticDoor 真实微敞双开玻璃大门+亮堂食堂门厅（彻底撤除旧实心黑框方块！）
  box(cantG, -17.5, 3.65, -56.2, 6.8, 0.16, 2.0, 0x8CB5C9, { matOpts: { transparent: true, opacity: 0.72 } }); // 南门透明玻璃雨棚
  box(cantG, -24.0, 3.65, -66.0, 1.8, 0.16, 6.2, 0x8CB5C9, { matOpts: { transparent: true, opacity: 0.72 } });
  box(cantG, -23.4, 3.30, -66.0, 0.14, 0.46, 6.0, 0xC62E24); // 门口红色食品安全横幅
  const cMainSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), new THREE.MeshStandardMaterial({ map: makeSignTex(['学 生 食 堂', 'Dining Hall'], { bg: '#F2EFE9', fg: '#46423D', cw: 512, ch: 160, font: 'bold 54px "Songti SC", serif' }) }));
  cMainSign.position.set(-23.2, 5.5, -66.0); cMainSign.rotation.y = -Math.PI / 2; cantG.add(cMainSign);
  for (const pz of [-68.4, -63.6]) {
    cyl(cantG, -23.7, 0.9, pz, 0.24, 0.20, 0.5, 0xE8E4DC, { seg: 8 });
    registerShrub(sphere(cantG, -23.7, 1.38, pz, 0.45, 0x3D6E42, { cast: false }));
  }
  for (let zi = -2; zi <= 2; zi++) box(cantG, -25.5, 0.62, -66 + zi * 0.95, 2.2, 0.03, 0.36, 0xF5F2EB, { cast: false }); // 西侧干饭大道斑马线
  for (let xi = -2; xi <= 2; xi++) box(cantG, -17.5 + xi * 0.95, 0.62, -54.2, 0.36, 0.03, 2.4, 0xF5F2EB, { cast: false }); // 航拍南门前白色斑马线！
  const cSign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 1.1), new THREE.MeshStandardMaterial({ map: makeSignTex(['一','食','堂'], { bg: '#FFFFFF', fg: '#244F45', cw: 128, ch: 384, font: 'bold 72px "PingFang SC", sans-serif' }) }));
  cSign.position.set(-23.2, 4.6, -59.5); cantG.add(cSign);
  const cant2G = makeBlock(cantG, { x: -16.2, z: -83.2, w: 13.8, h: 4.5, d: 8.8, floors: 1, cols: 6, endCols: 4, wall: '#F2E5D2', win: '#86A4B8', kind: 'teaching', roofColor: 0x7A7873 });
  canteenLowProxies.push(cant2G.userData.lowProxy);
  box(cantG, -23.9, 3.45, -83.2, 1.6, 0.16, 4.8, 0x8CB5C9, { matOpts: { transparent: true, opacity: 0.72 } }); // 二食堂西门玻璃雨棚
  const c2Sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.MeshStandardMaterial({ map: makeSignTex(['二 食 堂'], { bg: '#FFFFFF', fg: '#244F45', cw: 384, ch: 128, font: 'bold 58px "PingFang SC", sans-serif' }) }));
  c2Sign.position.set(-23.2, 4.15, -83.2); c2Sign.rotation.y = -Math.PI / 2; cantG.add(c2Sign);
  lodTargets.yw_canteen = { lowProxies: canteenLowProxies, clickMeta: { title: '一食堂 · 二食堂', filter: F.canteen } };
  campus.add(cantG);
  registerClickable(cantG, { title: '一食堂 · 二食堂', filter: F.canteen, pinName: '食堂', pinPos: [-17.5, 10.6, -69], pinColor: '#B57435', priority: 9, tier: 1 });

  // 1:1 2023 4K 航拍 `v2_30s.jpg`/`v2_36s.jpg`/`v2_42s.jpg`「洁白十字花瓣组合男生公寓群 + 顶层水箱塔 + 北 L 型白宿舍楼 + 院前红白小亭」
  const boysG = new THREE.Group();
  const boysLowProxies = [];
  const bOpts = { wall: '#F4F6F8', win: '#5A84A8', grid: true, kind: 'dorm', roofColor: 0x62666B };
  // ① 南组标志性「6层洁白十字花瓣组合塔楼」（中央核 + 四向花瓣翼 + 顶层八角凸起水箱塔！）
  const boysCrossEW = makeBlock(boysG, { x: -41.5, z: -61.5, w: 16.4, h: 15.6, d: 7.4, floors: 6, cols: 7, endCols: 4, ...bOpts }); // 东西花瓣翼
  const boysCrossNS = makeBlock(boysG, { x: -41.5, z: -61.5, w: 7.4, h: 15.6, d: 16.4, floors: 6, cols: 4, endCols: 8, ...bOpts }); // 南北花瓣翼
  boysLowProxies.push(boysCrossEW.userData.lowProxy, boysCrossNS.userData.lowProxy);
  boysLowProxies.push(cyl(boysG, -41.5, 17.6, -61.5, 3.5, 3.6, 2.4, 0xEAEEF2, { seg: 8 })); // 航拍超醒目的屋顶中央八角大水箱塔楼！
  boysLowProxies.push(cyl(boysG, -41.5, 18.88, -61.5, 3.55, 3.55, 0.20, 0x8A8E94, { seg: 8, cast: false }));
  addSnowMesh(boysG, new THREE.CylinderGeometry(3.60, 3.60, 0.24, 8), -41.5, 19.10, -61.5);
  // 西侧紧贴男生公寓的航拍亮蓝色自行车棚
  boysLowProxies.push(box(boysG, -50.8, 3.2, -62.5, 3.4, 0.20, 12.6, 0x4E9BE0, { rz: 0.12 }));
  addSnowBox(boysG, -50.83, 3.41, -62.5, 3.5, 0.20, 12.7, { rz: 0.12 });
  // ② 北组「洁白 L 型 5 层男生宿舍楼」（围合出中央开阔浅灰石板院落！）
  const boysNorthW = makeBlock(boysG, { x: -45.5, z: -80.5, w: 8.4, h: 13.6, d: 18.0, floors: 5, cols: 4, endCols: 9, ...bOpts });
  const boysNorthN = makeBlock(boysG, { x: -37.2, z: -85.5, w: 16.2, h: 13.6, d: 8.2, floors: 5, cols: 7, endCols: 4, ...bOpts });
  boysLowProxies.push(boysNorthW.userData.lowProxy, boysNorthN.userData.lowProxy);
  box(boysG, -34.5, 0.58, -73.0, 12.4, 0.06, 17.5, 0xDFDCD4, { cast: false }); // 男生公寓洁净浅灰石板中庭院落
  // 男生公寓朝东主入口门厅（真实微敞双开玻璃大门由 addRealisticDoor 构建，撤除挡门黑块！）
  boysLowProxies.push(box(boysG, -32.8, 3.2, -61.5, 1.8, 0.35, 4.2, 0xDCD8D0));
  // 航拍 `v2_30s.jpg` 宿舍前院南沿「红白顶校园配电室」（补双开金属百叶铁门、门把手、侧百叶窗与「配电室」标牌！）
  boysLowProxies.push(box(boysG, -35.8, 1.65, -52.2, 2.6, 2.2, 2.2, 0xF5F3EE));
  boysLowProxies.push(box(boysG, -35.8, 1.48, -51.07, 1.32, 1.72, 0.08, 0x5C6874)); // 朝南金属配电门
  boysLowProxies.push(box(boysG, -35.8, 1.48, -51.02, 0.04, 1.68, 0.04, 0xC8D0D8, { cast: false }));
  boysLowProxies.push(box(boysG, -34.48, 1.72, -52.2, 0.06, 0.72, 1.05, 0x62707C, { cast: false })); // 东侧通风百叶窗
  boysLowProxies.push(box(boysG, -37.12, 1.72, -52.2, 0.06, 0.72, 1.05, 0x62707C, { cast: false })); // 西侧通风百叶窗
  const pwrSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.36), new THREE.MeshStandardMaterial({ map: makeSignTex(['校园配电室'], { bg: '#D69A28', fg: '#1F2226', cw: 256, ch: 72, font: 'bold 38px "PingFang SC", sans-serif' }) }));
  pwrSign.position.set(-35.8, 2.48, -51.06); boysG.add(pwrSign);
  boysLowProxies.push(box(boysG, -35.8, 2.85, -52.2, 2.9, 0.24, 2.5, 0xC83E2E));
  boysLowProxies.push(box(boysG, -35.8, 2.98, -52.2, 0.85, 0.08, 2.52, 0xFAF8F3, { cast: false }));
  addSnowBox(boysG, -35.8, 3.12, -52.2, 3.0, 0.22, 2.6);
  lodTargets.yw_boys_dorm = { lowProxies: boysLowProxies, clickMeta: { title: '男生公寓', filter: F.dorm } };
  campus.add(boysG);
  registerClickable(boysG, { title: '男生公寓', filter: F.dorm, pinName: '男生公寓', pinPos: [-42, 20.2, -70], pinColor: '#7B6759', priority: 9, tier: 1 });
}

/* ---------- [6] 东南大花园区：L 型女生公寓（1:1 卫星图红砖内院 + 弯月水池 + 涉水石阶楼梯 + 叠石假山垂柳 + 圆柱大门厅）+ 南球场 + 音乐厅 ---------- */
const staffParkingCars = [];
{
  const girlsG = new THREE.Group();
  // 女生公寓西墙精准对齐林荫大道右手边（x=22.0），确保林荫道一路笔直畅通直通操场东侧与老图书馆广场！
  const girlsSouthG = makeBlock(girlsG, { x: 32.0, z: 83.5, w: 20, h: 15.6, d: 9.0, floors: 6, cols: 10, endCols: 5, wall: '#EFE2D4', win: '#7B8E9C', grid: true, kind: 'dorm', motto: '知而获智智达高远|修身立德德识双馨' });
  const girlsEastG = makeBlock(girlsG, { x: 41.5, z: 73.5, w: 9.0, h: 15.6, d: 21, floors: 6, cols: 4, endCols: 9, wall: '#EFE2D4', win: '#7B8E9C', grid: true, kind: 'dorm' });
  // 近景 LOD 激活时无缝保留西墙 3..4 列竖排盐外校训（直接复用原 endMat 裁剪 UV，严格 0 新增纹理！）
  const girlsMottoGeo = new THREE.PlaneGeometry(3.52, 15.4);
  const gUv = girlsMottoGeo.attributes.uv;
  for (let i = 0; i < gUv.count; i++) {
    gUv.setX(i, 0.60 + gUv.getX(i) * 0.40);
    gUv.setY(i, gUv.getY(i));
  }
  const girlsMottoPlane = new THREE.Mesh(girlsMottoGeo, girlsSouthG.userData.endMat);
  girlsMottoPlane.position.set(21.91, 0.55 + 7.80, 83.5 + 2.68);
  girlsMottoPlane.rotation.y = -Math.PI / 2;
  girlsMottoPlane.visible = false;
  girlsG.add(girlsMottoPlane);
  lodTargets.yw_girls_dorm = { lowProxies: [girlsSouthG.userData.lowProxy, girlsEastG.userData.lowProxy], nearExtras: [girlsMottoPlane], clickMeta: { title: '女生公寓 · 水池假山', filter: F.dorm } };
  // L 型女生公寓内院暖红砖广场（紧贴水池南岸，0 新增纹理程序化错缝红砖肌理，近看可辨砖缝色差、俯瞰无大块重复花纹！）
  const redBrickYardMat = applyRedBrickYardShader(MAT(0xC2866F, { roughness: 0.90 }));
  box(girlsG, 31.2, 0.59, 71.5, 11.4, 0.08, 14.0, 0, { mat: redBrickYardMat, cast: false });
  // 1:1 实拍原照 `lm_036.webp`「女生公寓大门厅」（紧扣 L 形内角，右缘严守 x≤36.9 绝不穿入东翼楼，门厅内实心高台 + 柱前紧凑 5 级落地石台阶 + 两盆门前绿植稳立平台！）
  const gPort = new THREE.Group(); gPort.position.set(34.25, 0.55, 78.95);
  box(gPort, 0, 0.38, -1.65, 5.2, 0.76, 3.3, 0xDAD5CC); // 门厅实心石平台（严贴 L 形两面墙，x∈[31.65, 36.85] 绝不穿东翼 x=37.0！）
  addSolidStairs(gPort, { x: 0, z: -3.3, baseY: 0, width: 5.2, steps: 5, totalH: 0.76, depth: 1.75, dirZ: -1, color: 0xDAD5CC }); // 柱前紧凑 5 级落地石台阶（z_world: 75.65→73.90）
  box(gPort, 0, 4.35, -1.65, 5.2, 1.55, 3.3, 0xC6C2BA);
  addSnowBox(gPort, 0, 5.24, -1.65, 5.32, 0.24, 3.42);
  cyl(gPort, -2.05, 2.18, -2.92, 0.34, 0.36, 2.86, 0x9C9992, { seg: 12 }); // 实拍门厅左侧灰石大圆柱，稳立平台顶面！
  // 女生公寓圆柱大门厅微敞玻璃大门由 addRealisticDoor 精准安放（撤除原实心黑块！）
  const gSign = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.20), new THREE.MeshStandardMaterial({ map: makeSignTex(['女 生 公 寓', 'Female Apartment'], { bg: '#BDB9B0', fg: '#FFFFFF', cw: 512, ch: 160, font: 'bold 50px "Songti SC", serif' }) }));
  gSign.position.set(0, 4.35, -3.32); gSign.rotation.y = Math.PI; gPort.add(gSign);
  for (const px of [-2.25, 2.15]) {
    cyl(gPort, px, 1.04, -3.02, 0.26, 0.20, 0.52, 0x454545, { seg: 10 });
    registerShrub(sphere(gPort, px, 1.52, -3.02, 0.46, 0x3A683E, { cast: false }));
  }
  girlsG.add(gPort);

  // 1:1 卫星图「女生公寓北侧弯弯小水池 + 水中涉水石台阶楼梯 + 叠石假山小瀑 + 垂柳」（四季水面联动：春樱飘瓣 / 夏碧波倒影 / 秋浮金叶 / 冬结薄冰霜！）
  const pondG = new THREE.Group(); pondG.position.set(34.6, 0.55, 61.4);
  const wMat = makeReflectWaterMat({ tint: 0x3A8CA6, reflectMin: 0.34, reflectMax: 0.82, waveAmp: 0.012, waveFreq: 1.05 });
  pondWaterMatRef = wMat;
  const rimMat = MAT(0xB8B0A2, { roughness: 0.90 });
  const pondWaterMeshes = [];
  const pondIceMat = MAT(0xCFE0EC, { roughness: 0.28, metalness: 0.06, transparent: true, opacity: 0.72 });
  // 弯月/葫芦双池水面与深色池底
  for (const [cx, cz, rx, rz] of [[-2.9, -0.1, 3.6, 2.9], [2.6, 0.2, 3.3, 2.6], [0, 0.1, 3.2, 2.2]]) {
    const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.36, 24), rimMat);
    rimMesh.scale.set(rx + 0.45, 1, rz + 0.45); rimMesh.position.set(cx, 0.18, cz); pondG.add(rimMesh);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wMat);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(rx, rz, 1); water.position.set(cx, 0.41, cz); pondG.add(water);
    waterReflectMeshes.push(water);
    pondWaterMeshes.push(water);
    // 冬雪水池薄冰层（冬天略覆淡青白薄冰，保留下方隐约静水反光）
    const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 28), pondIceMat);
    ice.rotation.x = -Math.PI / 2;
    ice.scale.set(rx * 0.99, rz * 0.99, 1); ice.position.set(cx, 0.425, cz);
    ice.visible = false; pondG.add(ice);
    pondIceMeshes.push(ice);
  }
  // 女生宿舍水池漂浮落叶/花瓣群（秋叶飘金黄梧桐叶、春樱飘粉花瓣，随水波轻晃！）
  {
    const fGeo = new THREE.PlaneGeometry(0.28, 0.22);
    fGeo.rotateX(-Math.PI / 2);
    const fAutumnMats = [0xE4B238, 0xD47B2C, 0xC64D32].map((c) => MAT(c, { roughness: 0.75, side: THREE.DoubleSide }));
    const fSpringMats = [0xF7B8CC, 0xFAD6E3, 0xFFFFFF].map((c) => MAT(c, { roughness: 0.75, side: THREE.DoubleSide }));
    for (let i = 0; i < 26; i++) {
      const side = i < 13 ? -2.9 : 2.6;
      const ang = (i * 2.39996);
      const rad = 0.6 + ((i * 37) % 100) / 100 * 2.1;
      const fx = side + Math.cos(ang) * rad, fz = Math.sin(ang) * rad * 0.72;
      if (Math.abs(fx) < 1.2) continue;
      const m = new THREE.Mesh(fGeo, fAutumnMats[i % fAutumnMats.length]);
      m.position.set(fx, 0.43, fz);
      m.rotation.y = i * 1.1;
      m.visible = false;
      pondG.add(m);
      const item = { mesh: m, bx: fx, bz: fz, phase: i * 0.9, autumnMat: fAutumnMats[i % fAutumnMats.length], springMat: fSpringMats[i % fSpringMats.length] };
      pondFloaters.push(item);
      waterFloaters.push(item);
    }
  }
  // 池岸天然叠石驳岸小石头
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rx = Math.cos(a) * 6.0, rz = Math.sin(a) * 3.1;
    if (Math.abs(rx) < 1.35) continue; // 让开中央跨水石台阶通道！
    sphere(pondG, rx, 0.42 + rnd() * 0.18, rz > 1.65 ? 1.55 : rz, 0.42 + rnd() * 0.24, i % 2 ? 0x8F8A80 : 0xA69D8F, { sy: 0.72, cast: false });
  }
  // 水池正中「水中涉水石台阶楼梯」（南岸 3 级下水台阶 + 5 块微露水面石踏步 + 北岸 3 级上岸台阶，照 `girls_pond_sat_zoom.jpg` 浅色跨水阶梯！）
  for (let st = 0; st < 3; st++) {
    box(pondG, 0.1, 0.36, 2.25 - st * 0.17, 2.1, 0.16, 0.16, 0xE2DAD0); // 南岸下水石台阶
    box(pondG, 0.1, 0.38 - st * 0.008, -2.95 + st * 0.48, 2.1, 0.16, 0.46, 0xE2DAD0); // 北岸上岸石台阶
  }
  for (let i = -2; i <= 2; i++) {
    box(pondG, 0.1, 0.366, i * 0.76, 1.85, 0.16, 0.56, 0xEAE3D8); // 水中半浸涉水石踏步楼梯
    box(pondG, -0.82, 0.46, i * 0.76, 0.14, 0.14, 0.50, 0xC6BEB0, { cast: false });
    box(pondG, 1.02, 0.46, i * 0.76, 0.14, 0.14, 0.50, 0xC6BEB0, { cast: false });
  }
  for (const dir of [-1,1]) {
    for (let j=0;j<3;j++) box(pondG,0.1,0.32-j*0.12,dir*(3.56+j*0.51)+(dir>0?1.38:-0.18),1.96,0.12,0.51,0xD8CDB8);
  }
  // 水池西侧「叠石假山 + 翠绿石缝小灌木 + 细白水帘」（层叠浅青灰/暖褐太湖石假山峰，清晰醒目！）
  const rockG = new THREE.Group(); rockG.position.set(-3.1, 0.30, -0.2);
  const rCols = [0xA89F92, 0x8F877B, 0xB8AFA0, 0x7D776E];
  for (const [x, y, z, sx, sy, sz, ci] of [
    [0, 0.65, 0, 2.2, 1.25, 1.9, 0],
    [-0.95, 0.55, 0.65, 1.35, 1.0, 1.25, 1],
    [1.05, 0.50, -0.55, 1.25, 0.92, 1.15, 2],
    [-0.25, 1.65, -0.15, 1.38, 1.45, 1.18, 3],
    [0.55, 1.42, 0.35, 0.98, 1.10, 0.92, 0],
    [-0.10, 2.55, -0.10, 0.85, 1.15, 0.75, 2], // 假山主峰顶！
  ]) {
    const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), MAT(rCols[ci], { roughness: 0.92 }));
    rk.scale.set(sx, sy, sz); rk.position.set(x, y, z); rk.rotation.set(x * 0.4, y * 0.6, z * 0.3);
    rk.castShadow = true; rk.receiveShadow = true; rockG.add(rk);
  }
  // 假山正面垂落细细清泉水帘 + 石缝翠绿小灌木
  box(rockG, 0.55, 1.20, 0.88, 0.42, 1.95, 0.10, 0xD8F5FC, { rx: 0.16, matOpts: { transparent: true, opacity: 0.86 } });
  sphere(rockG, -1.05, 1.25, 0.55, 0.46, 0x3D7342, { cast: false });
  sphere(rockG, 0.85, 1.78, -0.35, 0.38, 0x4C864E, { cast: false });
  pondG.add(rockG);

  // 1:1 卫星图 `girls_pond_sat_zoom.jpg`：女生宿舍水池靠女生宿舍南岸的「带盖顶爬山虎小长廊」（架于红砖内院与水池南沿之间，中段留跨水石阶通行口，廊顶铺满浓密翠绿爬山虎！）
  {
    const pCorrG = new THREE.Group();
    const low = corridorProxy(pCorrG, 'yw_corr_girls_pond', '弯月水池长廊', F.dorm);
    for (const px of [-6.93,-4.12,-1.4,1.6]) {
      for (const pz of [2.55,4.45]) box(low, px, 1.64, pz, 0.24, 3.28, 0.24, 0xE8E2D6);
      box(low, px, 3.25, 3.5, 0.22, 0.18, 2.35, 0x7B563A);
    }
    box(low,-2.7,0.24,3.5,9.2,0.44,2.4,0xD3C6AF);
    box(low,-2.7,3.47,3.5,9.2,0.30,2.55,0x6E5A48);
    addSnowBox(pCorrG,-2.7,3.74,3.5,9.1,0.24,2.45);
    const pVineCols = [0x2F6637,0x3E7B43,0x4E8E4E,0x295A31];
    for (let vx = -7.2; vx <= 1.8; vx += 0.92) {
      const px = Math.min(1.0,vx);
      roofVine(sphere(pCorrG,px,3.68+rnd()*0.18,3.50+(rnd()-0.5)*1.1,0.72+rnd()*0.26,pVineCols[Math.floor(rnd()*4)],{sy:0.52,cast:false}),3.62);
      if (rnd() > 0.28) {
        registerVine(sphere(pCorrG,px,3.12-rnd()*0.23,2.28,0.34,0x458046,{sy:1.4,cast:false}));
        registerVine(sphere(pCorrG,px,3.15-rnd()*0.24,4.72,0.30,0x3D7640,{sy:1.35,cast:false}));
      }
    }
    pondG.add(pCorrG);
  }
  girlsG.add(pondG);
  // 两棵垂柳种在水池北西、北东外岸，既衬水色又绝不遮挡假山正面与涉水石台阶！
  tree(girlsG, 27.4, 59.5, { willow: true, r: 1.35, h: 2.0 });
  tree(girlsG, 41.6, 60.4, { willow: true, r: 1.35, h: 1.9 });
  // 老图书馆与女生公寓水池之间的洁净白砖人行步道
  box(girlsG, 33.0, 0.58, 56.6, 17.5, 0.06, 3.6, 0xE6E0D4, { cast: false });
  bench(girlsG, 25.5, 89.2, 0);
  bench(girlsG, 31.0, 89.2, 0);
  bench(girlsG, 36.5, 89.2, 0);
  // 1:1 2023 4K 航拍 `v1_16s.jpg`/`v1_21s.jpg`：女生公寓东墙外「L 形蓝彩钢坡顶后勤保障房」（补齐窗格、卷帘门横纹框与标识牌！）
  {
    const blueAnnex = new THREE.Group();
    box(blueAnnex, 49.4, 2.1, 82.0, 4.4, 3.2, 12.2, 0x7A7E84);
    pitchedRoof(blueAnnex, 49.4, 3.7, 82.0, 4.4, 12.2, 0.85, 0x3D8ED0, 'z');
    box(blueAnnex, 51.8, 2.1, 86.4, 4.6, 3.2, 4.4, 0x7A7E84);
    pitchedRoof(blueAnnex, 51.8, 3.7, 86.4, 4.6, 4.4, 0.80, 0x3D8ED0, 'x');
    for (const wz of [78.4, 82.0, 85.4]) {
      box(blueAnnex, 47.18, 2.2, wz, 0.08, 1.05, 1.55, 0xECE8DE, { cast: false });
      box(blueAnnex, 47.15, 2.2, wz, 0.04, 0.88, 1.38, 0x5B7B92, { cast: false });
    }
    box(blueAnnex, 51.8, 1.45, 88.62, 2.4, 2.15, 0.14, 0xDCD8CE); // 卷帘门外框
    box(blueAnnex, 51.8, 1.42, 88.66, 2.15, 1.98, 0.10, 0x2F7E62); // 航拍南侧绿卷帘门
    for (let sy = 0.72; sy <= 2.15; sy += 0.28) box(blueAnnex, 51.8, sy, 88.72, 2.12, 0.03, 0.02, 0x235D48, { cast: false });
    const annexSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.44), new THREE.MeshStandardMaterial({ map: makeSignTex(['后勤保障房'], { bg: '#2B5B78', fg: '#FFFFFF', cw: 256, ch: 64, font: 'bold 34px "PingFang SC", sans-serif' }) }));
    annexSign.position.set(51.8, 2.82, 88.66); blueAnnex.add(annexSign);
    girlsG.add(blueAnnex);
  }
  campus.add(girlsG);
  registerClickable(girlsG, { title: '女生公寓 · 水池假山', filter: F.dorm, pinName: '女生公寓', pinPos: [36, 19.5, 76], pinColor: '#946B5C', priority: 9, tier: 1 });

  // 南侧红绿球场 + 2023 4K 航拍 `v1_11s.jpg`/`v1_16s.jpg` 东侧绿胶地「白色单杠/双杠健身器材阵」（配齐 4 座带橙篮圈与白篮网完整篮球架！）
  const scG = new THREE.Group(); scG.position.set(33.6, 0.60, 99);
  const sc = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.1, 12), new THREE.MeshStandardMaterial({ map: makeBasketballTex(2, 1), roughness: 0.88 }));
  sc.receiveShadow = true; scG.add(sc);
  for (const [hx, ry] of [[-6.7, Math.PI / 2], [-0.55, -Math.PI / 2], [0.55, Math.PI / 2], [6.7, -Math.PI / 2]]) {
    addBasketballHoop(scG, hx, 0, ry, 0x3B6B58, 0.95);
  }
  // 东侧绿色塑胶延伸健身区 + 2 排共 8 组白色单杠/双杠器材阵（x_world: 41.3..43.6，绝不碰 x=44.1 教职工停车场！）
  box(scG, 8.85, 0.0, 0, 2.3, 0.10, 12.0, 0x459A84, { cast: false });
  const gymMat = MAT(0xECEFF2, { roughness: 0.35, metalness: 0.55 });
  for (const gx of [8.25, 9.45]) {
    for (let gz = -4.2; gz <= 4.2; gz += 2.8) {
      cyl(scG, gx, 0.95, gz - 0.85, 0.04, 0.04, 1.85, 0, { mat: gymMat, seg: 6, cast: false });
      cyl(scG, gx, 0.95, gz + 0.85, 0.04, 0.04, 1.85, 0, { mat: gymMat, seg: 6, cast: false });
      cyl(scG, gx, 1.82, gz, 0.03, 0.03, 1.75, 0, { mat: gymMat, seg: 6, rx: Math.PI / 2, cast: false });
    }
  }
  const sb = sphere(playBalls, 33.6, 0.92, 99, 0.20, 0xE07935);
  sb.userData.isBball = true; sb.userData.court = 'south'; sb.userData.baseX = 33.6; sb.userData.baseZ = 99;
  campus.add(scG);

  // 1:1 卫星图 `zoom_sat_south_gate_hall.jpg` & 2014 官方总体规划图：校门西侧「音乐厅 / 天文馆」复合体（原建一体：南端白色大圆球顶 + 正北紧连大型深灰平顶方形音乐厅主楼 + 东面圆弧白色玻璃转角塔与竖排校名 + 东大门厅！）
  const hallG = new THREE.Group(); hallG.position.set(1.6, 0.55, 113.0);
  const hallLowProxies = [];
  addContactShadow(hallG, 0, 0, 15.2, 22.0, 0.03);
  // ① 南端标志性白色圆鼓基座 + 洁白大球形天文顶（紧靠校门南侧外广场！）
  hallLowProxies.push(cyl(hallG, 0.4, 3.4, 4.8, 5.4, 5.6, 6.8, 0xEFECE4, { seg: 28 }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.35, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT(0xFAF7F0, { roughness: 0.42, metalness: 0.1 }));
  dome.position.set(0.4, 6.8, 4.8); dome.castShadow = true; hallG.add(dome);
  addSnowMesh(hallG, new THREE.SphereGeometry(5.46, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.38), 0.4, 6.86, 4.8);
  cyl(hallG, 0.4, 12.6, 4.8, 0.13, 0.24, 1.2, 0xD8A84E, { seg: 8 });
  // ② 正北紧连的「大型方形现代音乐厅主楼」（2014 规划图与 2025 卫星图原建一体，深灰平顶 + 洁白立面 + 大片高挑现代蓝灰玻璃幕墙！）
  hallLowProxies.push(box(hallG, -0.4, 4.2, -4.4, 13.6, 8.4, 11.2, 0xF3F0E8));
  hallLowProxies.push(box(hallG, -0.4, 8.55, -4.4, 14.0, 0.32, 11.6, 0x565A60)); // 卫星图清晰可见的深灰平屋顶
  addSnowBox(hallG, -0.4, 8.85, -4.4, 14.12, 0.28, 11.72);
  hallLowProxies.push(box(hallG, -0.4, 9.1, -4.4, 5.2, 0.9, 4.4, 0x6A6E74));     // 屋顶舞台声学/设备机房
  addSnowBox(hallG, -0.4, 9.67, -4.4, 5.32, 0.24, 4.52);
  // 东立面面向校门广场的高挑现代蓝灰玻璃幕墙（1:1 `lm_030.webp`！）
  hallLowProxies.push(box(hallG, 6.46, 4.5, -7.2, 0.14, 6.2, 3.6, 0x3D627C, { matOpts: { roughness: 0.22, metalness: 0.25 } }));
  hallLowProxies.push(box(hallG, 6.46, 4.5, -1.6, 0.14, 6.2, 3.4, 0x3D627C, { matOpts: { roughness: 0.22, metalness: 0.25 } }));
  hallLowProxies.push(box(hallG, 0.4, 4.2, 0.8, 10.4, 7.6, 4.0, 0xF1EEE6)); // 方形主楼与圆球顶之间的连体过渡廊大厅
  // ③ 东立面标志性「圆弧白色转角玻璃塔」（1:1 `lm_030.webp`：竖条窄玻璃窗 + 竖排深蓝校名！）
  hallLowProxies.push(cyl(hallG, 6.6, 4.55, -4.4, 1.75, 1.75, 8.9, 0xF7F5EE, { seg: 20 }));
  hallLowProxies.push(cyl(hallG, 6.6, 9.1, -4.4, 1.82, 1.82, 0.24, 0x626A72, { seg: 20 }));
  addSnowMesh(hallG, new THREE.CylinderGeometry(1.86, 1.86, 0.22, 20), 6.6, 9.33, -4.4);
  hallLowProxies.push(box(hallG, 8.28, 4.8, -4.4, 0.16, 6.8, 0.62, 0x3B6480)); // 竖条窄窗
  const hallVertSign = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 5.6), new THREE.MeshStandardMaterial({ map: makeSignTex(['成','都','市','盐','道','街','外','语','学','校'], { bg: '#F7F5EE', fg: '#3A5878', cw: 96, ch: 768, font: 'bold 46px "Songti SC", serif' }) }));
  hallVertSign.position.set(7.65, 4.8, -5.85); hallVertSign.rotation.y = Math.PI - 0.55; hallG.add(hallVertSign);
  // ④ 面向校门广场正东的「音乐厅平顶大门厅」（实心门廊平台 + 双白柱立平台前沿 + 柱前 3 级实心落地宽石台阶 + 玻璃大门 +「音乐厅」牌！）
  box(hallG, 7.8, 0.24, 0.4, 2.8, 0.48, 5.2, 0xDFD7C8);
  addSolidStairs(hallG, { x: 9.2, z: 0.4, baseY: 0, width: 5.2, steps: 3, totalH: 0.48, depth: 1.20, dirX: 1, color: 0xDFD7C8, flare: 0.25 });
  hallLowProxies.push(box(hallG, 7.8, 3.65, 0.4, 2.8, 0.36, 5.4, 0x7A8088));
  addSnowBox(hallG, 7.8, 3.94, 0.4, 2.92, 0.22, 5.52);
  // 音乐厅东大门微敞玻璃双开门由 addRealisticDoor 精准安放（撤除原实心黑盒！）
  for (const dz of [-2.0, 2.8]) hallLowProxies.push(box(hallG, 8.9, 2.02, dz, 0.34, 3.08, 0.34, 0xEAE4D8));
  const hallTitle = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({ map: makeSignTex(['音 乐 厅'], { bg: '#5B4958', fg: '#FAF5E8', cw: 384, ch: 96, font: 'bold 52px "Songti SC", serif' }) }));
  hallTitle.position.set(9.22, 3.66, 0.4); hallTitle.rotation.y = Math.PI / 2; hallG.add(hallTitle);
  lodTargets.yw_hall = { lowProxies: hallLowProxies, clickMeta: { title: '音乐厅 · 天文馆', filter: F.hall } };
  campus.add(hallG);
  registerClickable(hallG, { title: '音乐厅 · 天文馆', filter: F.hall, pinName: '音乐厅', pinPos: [2.0, 15.5, 113.0], pinColor: '#6C5668', priority: 8, tier: 2 });

  // 1:1 卫星图 `zoom_sat_south_gate_hall.jpg`：校门右侧（南篮球场正东边）规整画线「教职工停车场」+ 8 车位真实上下班动态变车系统（按时段/星期动态进出车位、午休外出、守晚自习、周末留值班车！）
  const parkG = new THREE.Group(); parkG.position.set(48.2, 0.58, 103.5);
  box(parkG, 0, 0.02, 0, 8.2, 0.06, 16.4, 0x6F747A, { cast: false });
  for (let pz = -6.4; pz <= 6.4; pz += 3.2) box(parkG, 0, 0.06, pz, 7.2, 0.02, 0.12, 0xECE8DE, { cast: false });
  box(parkG, 0, 0.06, 0, 0.12, 0.02, 14.8, 0xECE8DE, { cast: false });
  const staffParkSpecs = [
    // 车位 [cx, cz], 车身颜色, 是否SUV, 各时段在场窗口（支持午间开走又回来、不同星期轮换、平滑驶入驶出！）
    { cx: -1.9, cz: -4.8, col: 0xF0EFEA, suv: true,  days: [1,2,3,4,5,6,7], wins: [[435, 1350]] },                                  // 0: 宿管/值班常驻车
    { cx:  1.9, cz: -4.8, col: 0x456384, suv: false, days: [1,2,3,4,5],     wins: [[445, 1090]] },                                  // 1: 早到行政/班主任车
    { cx: -1.9, cz: -1.6, col: 0x2A2F36, suv: false, days: [1,2,3,4,5,7],   wins: [[455, 1328]], friEnd: 1065, sunWins: [[1110, 1328]] }, // 2: 守晚自习主科老师车
    { cx:  1.9, cz: -1.6, col: 0xC9B48B, suv: true,  days: [1,2,3,4,5],     wins: [[465, 735], [825, 1105]], friEnd: 1050 },        // 3: 中午开走午饭/办事、下午返校车！
    { cx: -1.9, cz:  1.6, col: 0xC8CDD4, suv: false, days: [1,2,3,4,5],     wins: [[480, 1075]], friEnd: 1035 },                    // 4: 日间任课老师车
    { cx:  1.9, cz:  1.6, col: 0x9C3E38, suv: true,  days: [1,2,3,4,5,7],   wins: [[495, 1335]], friEnd: 1055, sunWins: [[900, 1335]] },  // 5: 守晚自习+周日值班老师车
    { cx: -1.9, cz:  4.8, col: 0x3D6A58, suv: false, days: [2,4,5],         wins: [[505, 1060]], friEnd: 1020 },                    // 6: 周二/四/五轮班老师车
    { cx:  1.9, cz:  4.8, col: 0x5D7FA3, suv: false, days: [1,3,7],         wins: [[470, 1080]], sunWins: [[860, 1170]] },          // 7: 周一/三/周日下午返校协调车
  ];
  staffParkSpecs.forEach((sp) => {
    const cg = new THREE.Group();
    const bh = sp.suv ? 0.78 : 0.65, ch = sp.suv ? 0.54 : 0.46;
    box(cg, 0, 0.28 + bh / 2, 0, 2.75, bh, 1.42, sp.col);
    box(cg, sp.suv ? -0.15 : -0.1, 0.28 + bh + ch / 2 - 0.04, 0, sp.suv ? 1.8 : 1.4, ch, 1.24, 0x263544);
    for (const wx of [-0.85, 0.85]) for (const wz of [-0.70, 0.70]) cyl(cg, wx, 0.26, wz, 0.26, 0.26, 0.18, 0x202226, { seg: 8, rx: Math.PI / 2 });
    // 车底与车轮柔和接触阴影（0 新增纹理，随雨天减弱、低画质保留）
    const carSh = new THREE.Mesh(BENCH_SHADOW_GEO, VEHICLE_SHADOW_MAT);
    carSh.position.set(0, 0.055, 0);
    carSh.scale.set(2.96, 1, 1.64);
    cg.add(carSh);
    const hm = new THREE.MeshStandardMaterial({ color: 0xFFF3C6, emissive: 0xFFD98A, emissiveIntensity: 0 });
    const tm = new THREE.MeshStandardMaterial({ color: 0x8A1C1C, emissive: 0xFF2B1C, emissiveIntensity: 0 });
    box(cg, -1.40, 0.52, 0, 0.10, 0.20, 1.06, 0, { mat: hm, cast: false });
    box(cg,  1.40, 0.52, 0, 0.10, 0.20, 1.06, 0, { mat: tm, cast: false });
    cg.position.set(sp.cx, 0, sp.cz);
    parkG.add(cg);
    staffParkingCars.push({ g: cg, hm, tm, ...sp });
  });
  campus.add(parkG);
}

/* ---------- [7] 双年代切换：昔日盐外 2011–2020 ⇄ 今日盐外 2021–2026 ---------- */
const eraOld = new THREE.Group();
const eraNew = new THREE.Group();
campus.add(eraOld, eraNew);
let isGateArch = false;
const buildingLOD = installBuildingLOD({
  campus,
  eraOld,
  eraNew,
  camera,
  unitBoxGeo: UNIT_BOX_GEO,
  unitColumnGeo: getUnitCylGeo(16).clone().scale(0.5, 1, 0.5),
  isMobile: IS_MOBILE,
  isOldEraFn: () => eraOld.visible,
  isGateArchFn: () => isGateArch,
  onRegisterMesh: (mesh, meta) => {
    mesh.userData.drawerTitle = meta.title;
    mesh.userData.drawerFilter = meta.filter;
    clickableMeshes.push(mesh);
  },
  onUnregisterMesh: (mesh) => {
    const idx = clickableMeshes.indexOf(mesh);
    if (idx >= 0) clickableMeshes.splice(idx, 1);
  },
});
for (const [lodId, target] of Object.entries(lodTargets)) {
  buildingLOD.registerTarget(lodId, target);
}
const gateBarPivots = [];
function addGateBarrier(parent, x, z, len = 3.6) {
  box(parent, x, 0.55, z, 0.42, 1.10, 0.40, 0xF0A629);
  box(parent, x, 1.12, z, 0.46, 0.08, 0.44, 0x2A323A, { cast: false });
  const piv = new THREE.Group();
  piv.position.set(x, 0.92, z);
  const segs = 6, segW = len / segs;
  for (let i = 0; i < segs; i++) {
    box(piv, -segW * (i + 0.5), 0, 0, segW, 0.10, 0.06, i % 2 === 0 ? 0xD63228 : 0xFAF8F3, { cast: false });
  }
  parent.add(piv);
  gateBarPivots.push(piv);
  return piv;
}

// === 昔日盐外 ===
{
  // (a) 1:1 复刻老校门（照 `media_1798168074728_cd4ed0fd.jpg`：左1层+右1.5层大斜坡阁楼门房+棕褐大理石影壁金字+高挑白色网格横匾+影壁后旗杆国旗+黑铁门+道闸+门卫牌+防冲撞石墩+两棵松柏！）
  const og = new THREE.Group(); og.position.set(20, 0.55, 126); og.rotation.y = 0.22;
  const oldGateLowProxies = [];
  // 左门房 1 层
  oldGateLowProxies.push(box(og, -12.2, 2.1, 0, 7.6, 4.2, 5.2, 0xF8F5EE));
  oldGateLowProxies.push(box(og, -12.2, 4.45, 0, 8.4, 1.1, 6.0, 0x8F4230)); // 红褐斜坡瓦檐
  addSnowBox(og, -12.2, 5.12, 0, 8.52, 0.26, 6.12);
  oldGateLowProxies.push(box(og, -12.2, 2.1, 2.66, 2.74, 2.12, 0.10, 0xE8E4DA));
  oldGateLowProxies.push(box(og, -12.2, 2.1, 2.71, 2.48, 1.86, 0.08, 0x3D627C));
  oldGateLowProxies.push(box(og, -12.2, 2.1, 2.75, 0.06, 1.86, 0.04, 0xE8E4DA, { cast: false }));
  // 右门房 1.5 层标志性不对称大斜坡红褐瓦阁楼（门卫室主岗，配「门卫室」标牌与夜班暖窗灯！）
  oldGateLowProxies.push(box(og, 12.6, 2.3, 0, 8.8, 4.6, 5.6, 0xF8F5EE));
  oldGateLowProxies.push(box(og, 10.6, 4.75, 0, 4.8, 0.9, 6.2, 0x8F4230)); // 左翼低檐
  addSnowBox(og, 10.6, 5.31, 0, 4.92, 0.24, 6.32);
  oldGateLowProxies.push(box(og, 13.8, 6.2, -0.3, 6.4, 3.2, 5.4, 0x8F4230)); // 右高耸阁楼主体红瓦
  addSnowBox(og, 13.8, 7.92, -0.3, 6.54, 0.26, 5.54);
  oldGateLowProxies.push(box(og, 17.5, 5.2, -0.3, 1.2, 4.6, 5.5, 0x8F4230, { rz: 0.36 })); // 右侧标志性陡斜坡瓦面
  addSnowBox(og, 18.08, 5.38, -0.3, 0.28, 4.66, 5.6, { rz: 0.36 });
  oldGateLowProxies.push(box(og, 13.6, 6.1, 2.46, 3.8, 1.9, 0.22, 0xF8F5EE)); // 正面白色阁楼凹框
  oldGateLowProxies.push(box(og, 13.6, 6.15, 2.60, 2.9, 1.25, 0.10, 0x2A435C)); // 阁楼深蓝玻璃窗
  const guardWinOld = new THREE.MeshStandardMaterial({ color: 0x263442, emissive: 0xFFD98A, emissiveIntensity: 0 });
  lampMats.push(guardWinOld);
  box(og, 11.4, 2.1, 2.84, 2.78, 2.06, 0.10, 0xE8E4DA);
  box(og, 11.4, 2.1, 2.89, 2.52, 1.82, 0.08, 0x263442, { mat: guardWinOld });
  box(og, 11.4, 2.1, 2.93, 0.06, 1.82, 0.04, 0xE8E4DA, { cast: false });
  const ogDutySign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.52), new THREE.MeshStandardMaterial({ map: makeSignTex(['门 卫 室 · 校园安保'], { bg: '#1E4C7A', fg: '#FFFFFF', cw: 384, ch: 96, font: 'bold 34px "PingFang SC", sans-serif' }) }));
  ogDutySign.position.set(11.4, 3.52, 2.84); og.add(ogDutySign);
  // 门右车道红白自动起落道闸（有校车/车辆通过自动抬杆！）+ 校门外防冲撞圆石墩（照卫星图！）
  addGateBarrier(og, 8.15, 0.95, 3.25);
  for (const bx of [-9.2, -4.6, -2.3, 0, 2.3, 4.6, 9.6]) {
    oldGateLowProxies.push(sphere(og, bx, 0.30, 4.2, 0.28, 0xDCD7CE, { cast: false }));
  }
  // 正中央棕褐色大理石影壁墙（金字题词）
  oldGateLowProxies.push(box(og, 0, 2.8, -1.8, 10.6, 5.6, 1.1, 0x623F2E));
  addSnowBox(og, 0, 5.71, -1.8, 10.72, 0.22, 1.24);
  const mMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['教育要面向现代化，', '面向世界，面向未来'], { bg: '#583728', fg: '#F3D278', font: 'bold 42px "Songti SC", serif' }) });
  const mF = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.4), mMat); mF.position.set(0, 2.9, -1.22); og.add(mF);
  const mB = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.4), mMat); mB.position.set(0, 2.9, -2.38); mB.rotation.y = Math.PI; og.add(mB);
  // 高挑白色网格横匾（「成都市盐道街中学外语学校」）+ 钢桁架立柱
  for (const sx of [-4.2, 4.2]) oldGateLowProxies.push(cyl(og, sx, 5.9, -1.8, 0.08, 0.08, 2.8, 0xD2D6DA, { seg: 6 }));
  const sMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['成都市盐道街中学外语学校'], { bg: '#FBF8F2', fg: '#2D241C', grid: true, font: 'bold 54px "Songti SC", serif' }) });
  const spF = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.85), sMat); spF.position.set(0, 7.2, -1.5); og.add(spF);
  const spB = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.85), sMat); spB.position.set(0, 7.2, -2.1); spB.rotation.y = Math.PI; og.add(spB);
  // 影壁后高耸国旗杆 + 飘扬国旗
  cyl(og, 0, 6.8, -4.4, 0.08, 0.13, 13.6, 0xCDD1D6, { seg: 8 });
  sphere(og, 0, 13.7, -4.4, 0.16, 0xE8B34B);
  flagGate = createWaveFlag(2.15, 1.38, flagRedTex, 0.8);
  flagGate.position.set(0.0, 12.6, -4.4); og.add(flagGate);
  // 左右黑铁艺大门（左门常闭，右门半敞留出校车进出通道！）
  for (let i = -2; i <= 2; i++) oldGateLowProxies.push(cyl(og, -6.8 + i * 0.65, 1.8, 0.3, 0.05, 0.05, 3.6, 0x202226, { seg: 6 }));
  oldGateLowProxies.push(box(og, -6.8, 3.55, 0.3, 3.4, 0.14, 0.14, 0x202226));
  for (const gx of [5.15, 8.45]) oldGateLowProxies.push(cyl(og, gx, 1.8, 0.3, 0.07, 0.07, 3.6, 0x202226, { seg: 6 }));
  // 门房前两棵修剪松柏树（右松柏外移至右檐外，完整露出门卫室招牌与保安执勤岗！）
  tree(og, -16.8, 3.8, { pine: true, h: 1.5 });
  tree(og, 15.8, 4.2, { pine: true, h: 1.7 });
  const gateOldGroup = new THREE.Group();
  gateOldGroup.add(og);
  campus.add(gateOldGroup);
  window.__gateOldGroup = gateOldGroup;
  buildingLOD.registerTarget('yw_gate_old', { lowProxies: oldGateLowProxies, parentGroup: gateOldGroup, clickMeta: { title: '老校门', filter: F.gate } });
  registerClickable(og, { title: '老校门', filter: F.gate, pinName: '老校门', pinPos: [20, 14.5, 126], pinColor: '#8C624A', priority: 10, tier: 1, era: 'gate_old' });

  // (b) 1:1 复原露天老泳池（向北延展贴满至北双柱蓝拱走廊南沿 z=-44.82，零空档！盛夏满池碧波倒影 / 春樱浅浅春水飘花瓣 / 秋叶水漂金黄落叶 / 冬雪彻底抽干露出褪色瓷砖池底与池底积雪！）
  const poolG = new THREE.Group(); poolG.position.set(-31, 0.55, -24);
  box(poolG, 0.33, 0.25, -3.85, 14.94, 0.5, 34.0, 0xECE7DC); // 洁净白色池岸台面（向北贴满至 z_local=-20.85 即 z_world=-44.85，紧挨北双柱走廊！）
  // 干涸浅灰蓝瓷砖池底（抽干的冬天显现，保留褪色 6 泳道线 + 散落白雪斑块！）
  const poolDryTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#B7C7D0'; ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
    for (let x = 0; x < 256; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    for (let y = 0; y < 512; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(72, 102, 120, 0.42)'; ctx.lineWidth = 2.5;
    for (let l = 0; l < 6; l++) { const lx = (256 / 6) * (l + 0.5); ctx.beginPath(); ctx.moveTo(lx, 36); ctx.lineTo(lx, 476); ctx.stroke(); }
    // 干池底零星浅白积雪斑块
    for (const [sx, sy, sr] of [[52, 95, 38], [185, 160, 44], [95, 290, 52], [190, 390, 42], [75, 435, 36], [140, 210, 34]]) {
      const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr);
      sg.addColorStop(0, 'rgba(246, 250, 254, 0.92)');
      sg.addColorStop(0.65, 'rgba(242, 248, 253, 0.65)');
      sg.addColorStop(1, 'rgba(242, 248, 253, 0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const poolDryFloor = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 19.6), MAT(0xFFFFFF, { map: poolDryTex, roughness: 0.88 }));
  poolDryFloor.rotation.x = -Math.PI / 2; poolDryFloor.position.set(0.4, 0.515, 1.75); poolDryFloor.receiveShadow = true; poolG.add(poolDryFloor);
  // 南段标准矩形 6 泳道主池（实时平面镜面倒影 + 6 泳道清透折射 + 池壁反色与清晰水线 + 低画质环境色法线降级！）
  const poolWaterMat = makeReflectWaterMat({ baseMap: makePoolTex(), tint: 0x4EAED0, reflectMin: 0.22, reflectMax: 0.72, waveAmp: 0.010, waveFreq: 0.80, isPool: true });
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 19.6), poolWaterMat);
  pw.rotation.x = -Math.PI / 2; pw.position.set(0.4, 0.54, 1.75); poolG.add(pw);
  waterReflectMeshes.push(pw);
  // 正北端独立浅水小圆形泳池（随泳池北延饱满贴满北岸，抽干时露浅灰蓝池底+薄雪）
  cyl(poolG, 0.4, 0.42, -14.2, 4.5, 4.7, 0.84, 0xECE7DC, { seg: 24 });
  const roundPoolDry = new THREE.Mesh(new THREE.CircleGeometry(3.80, 28), MAT(0xC2D1DA, { roughness: 0.88 }));
  roundPoolDry.rotation.x = -Math.PI / 2; roundPoolDry.position.set(0.4, 0.86, -14.2); roundPoolDry.receiveShadow = true; poolG.add(roundPoolDry);
  addSnowMesh(poolG, new THREE.CircleGeometry(2.95, 20), 0.4, 0.88, -14.2, { rx: -Math.PI / 2, mat: snowSoftMat });
  const roundPoolMat = makeReflectWaterMat({ tint: 0x5CC0DB, reflectMin: 0.26, reflectMax: 0.76, waveAmp: 0.010, waveFreq: 0.95 });
  const rpw = new THREE.Mesh(new THREE.CircleGeometry(3.80, 28), roundPoolMat);
  rpw.rotation.x = -Math.PI / 2; rpw.position.set(0.4, 0.92, -14.2); poolG.add(rpw);
  waterReflectMeshes.push(rpw);
  // 1:1 实拍 `photos/bf/bf7aafa8...webp`：老泳池北岸 6 座浅天蓝倾斜踏板出发台 + 弧形不锈钢扶梯 + 浅水圆池南侧蓝白黄绿条纹拱形遮阳篷（0 新增纹理，仅昔日可见！）
  {
    const blockBaseMat = MAT(0xCFD6DC, { roughness: 0.35, metalness: 0.65 });
    const blockTopMat = MAT(0x66C7E0, { roughness: 0.45 });
    for (let li = 0; li < 6; li++) {
      const bx = -4.25 + li * 1.86;
      const bz = -8.55;
      box(poolG, bx, 0.72, bz, 0.46, 0.42, 0.42, 0, { mat: blockBaseMat, cast: false });
      box(poolG, bx, 0.96, bz + 0.04, 0.56, 0.07, 0.58, 0, { mat: blockTopMat, rx: 0.18, cast: false });
    }
    const ladderArcGeo = new THREE.TorusGeometry(0.24, 0.025, 6, 12, Math.PI);
    for (const [lx, lz, lry] of [[-5.25, -4.5, Math.PI / 2], [6.05, -4.5, Math.PI / 2], [-5.25, 7.2, Math.PI / 2], [6.05, 7.2, Math.PI / 2]]) {
      for (const dz of [-0.26, 0.26]) {
        const rail = new THREE.Mesh(ladderArcGeo, blockBaseMat);
        rail.position.set(lx, 0.96, lz + dz);
        rail.rotation.y = lry;
        poolG.add(rail);
        cyl(poolG, lx, 0.72, lz + dz, 0.024, 0.024, 0.48, 0xCFD6DC, { seg: 6, cast: false });
      }
    }
    const awningCols = [0x268276, 0xF4F2EC, 0xD9B45A, 0x4E8EBC];
    for (let ai = 0; ai < 8; ai++) {
      const ax = -4.2 + ai * 1.32;
      box(poolG, ax, 2.72, -10.35, 1.32, 0.08, 2.55, awningCols[ai % awningCols.length], { rx: 0.12, cast: false });
    }
    for (const ax of [-4.6, -1.2, 2.2, 5.4]) {
      for (const az of [-9.35, -11.35]) {
        cyl(poolG, ax, 1.62, az, 0.045, 0.045, 2.15, 0x3A6E8C, { seg: 6, cast: false });
      }
    }
  }
  // 泳池水面漂浮落叶/花瓣（秋天 38 片金黄梧桐叶、春天 24 片粉樱瓣漂浮微荡，夏天清澈洁净，冬天抽干隐藏！）
  const poolFloaters = [];
  {
    const pfGeo = new THREE.PlaneGeometry(0.32, 0.24);
    pfGeo.rotateX(-Math.PI / 2);
    const pfAutumn = [0xE4B238, 0xD67E2E, 0xC64E32, 0xECC852].map((c) => MAT(c, { roughness: 0.76, side: THREE.DoubleSide }));
    const pfSpring = [0xF7B8CC, 0xFCE0EA, 0xFFFFFF].map((c) => MAT(c, { roughness: 0.76, side: THREE.DoubleSide }));
    for (let i = 0; i < 38; i++) {
      const fx = -4.6 + ((i * 73) % 100) / 100 * 10.0;
      const fz = -7.2 + ((i * 41) % 100) / 100 * 17.8;
      const m = new THREE.Mesh(pfGeo, pfAutumn[i % pfAutumn.length]);
      m.position.set(fx, 0.56, fz);
      m.rotation.y = i * 1.3;
      m.visible = false;
      poolG.add(m);
      const item = { mesh: m, bx: fx, bz: fz, phase: i * 0.7, autumnMat: pfAutumn[i % pfAutumn.length], springMat: pfSpring[i % pfSpring.length], springShow: i < 22 };
      poolFloaters.push(item);
      waterFloaters.push(item);
    }
  }
  // 盛夏露天老泳池畅游人群（仅昔日盐外 + 盛夏晴天 09:00–19:25 显现：6 泳道戴彩帽畅游划水+水花波纹 + 北浅水圆池 2 位戏水 + 西岸坐池沿踢水 + 南跳台热身 + 东岸红衣救生老师！）
  const poolSwimmersG = new THREE.Group();
  poolSwimmersG.visible = false;
  poolG.add(poolSwimmersG);
  const poolSwimmers = [];
  const poolCircleKids = [];
  let poolDangler = null, poolWarmup = null, poolGuard = null;
  {
    const swHeadGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const swTorsoGeo = new THREE.CapsuleGeometry(0.16, 0.56, 3, 7);
    const swArmGeo = new THREE.CapsuleGeometry(0.055, 0.34, 2, 5);
    const swSplashGeo = new THREE.RingGeometry(0.12, 0.32, 12);
    swSplashGeo.rotateX(-Math.PI / 2);
    const swRingGeo = new THREE.TorusGeometry(0.32, 0.10, 6, 12);
    swRingGeo.rotateX(Math.PI / 2);
    const swSplashMat = MAT(0xFFFFFF, { transparent: true, opacity: 0.78, roughness: 0.3, side: THREE.DoubleSide });
    const swSkinMat = MAT(0xF2CCA6, { roughness: 0.80 });
    const swGoggleMat = MAT(0x1E2630, { roughness: 0.22 });
    const capCols = [0xE0483E, 0x2D84C8, 0xF2C238, 0xE86C96, 0xFAF8F3, 0x35A87E];
    const suitCols = [0x1F4E7A, 0xC83E52, 0x2B3A4E, 0x3A8A80, 0xD46838, 0x2D5482];
    const laneXs = [-4.35, -2.45, -0.55, 1.35, 3.25, 5.15];
    for (let i = 0; i < 6; i++) {
      const sg = new THREE.Group();
      // 平伏在水面的躯干（+Z 为前进游动方向）
      const torso = new THREE.Mesh(swTorsoGeo, MAT(suitCols[i], { roughness: 0.72 }));
      torso.rotation.x = Math.PI / 2;
      torso.position.set(0, 0.04, 0);
      sg.add(torso);
      // 露在水面上的头 + 鲜明彩色泳帽 + 护目泳镜
      const head = new THREE.Mesh(swHeadGeo, swSkinMat);
      head.position.set(0, 0.17, 0.44);
      sg.add(head);
      const cap = new THREE.Mesh(swHeadGeo, MAT(capCols[i], { roughness: 0.55 }));
      cap.scale.set(1.06, 0.82, 1.06);
      cap.position.set(0, 0.22, 0.42);
      sg.add(cap);
      box(sg, 0, 0.18, 0.59, 0.22, 0.065, 0.06, 0, { mat: swGoggleMat, cast: false });
      // 左右交替划水手臂
      const armL = new THREE.Group(); armL.position.set(-0.22, 0.10, 0.26);
      const aLm = new THREE.Mesh(swArmGeo, swSkinMat); aLm.position.set(0, 0, 0.22); aLm.rotation.x = Math.PI / 2; armL.add(aLm);
      const armR = new THREE.Group(); armR.position.set( 0.22, 0.10, 0.26);
      const aRm = new THREE.Mesh(swArmGeo, swSkinMat); aRm.position.set(0, 0, 0.22); aRm.rotation.x = Math.PI / 2; armR.add(aRm);
      sg.add(armL, armR);
      // 脚部动态白色打水水花波纹
      const sp1 = new THREE.Mesh(swSplashGeo, swSplashMat); sp1.position.set(0, 0.03, -0.58); sg.add(sp1);
      const sp2 = new THREE.Mesh(swSplashGeo, swSplashMat); sp2.position.set(0, 0.035, -0.82); sg.add(sp2);
      const initDir = i % 2 === 0 ? 1 : -1;
      const initZ = -3.8 + ((i * 2.7) % 12.2);
      sg.position.set(laneXs[i], 0.54, initZ);
      poolSwimmersG.add(sg);
      poolSwimmers.push({ g: sg, armL, armR, head, sp1, sp2, x: laneXs[i], z: initZ, dir: initDir, speed: 1.55 + (i % 3) * 0.28, phase: i * 1.35, weekendShow: i % 2 === 0 });
    }
    // 北浅水圆池 2 位戴泳圈戏水同学
    for (const [ci, [ang0, r0, ringCol, capCol]] of [[0.6, 1.55, 0xFF8C3B, 0x3596D8], [3.5, 1.75, 0xF26D96, 0xF4CA42]].entries()) {
      const kg = new THREE.Group();
      const ring = new THREE.Mesh(swRingGeo, MAT(ringCol, { roughness: 0.45 }));
      ring.position.y = 0.05; kg.add(ring);
      const hd = new THREE.Mesh(swHeadGeo, swSkinMat); hd.position.y = 0.34; kg.add(hd);
      const cp = new THREE.Mesh(swHeadGeo, MAT(capCol, { roughness: 0.55 })); cp.scale.set(1.06, 0.80, 1.06); cp.position.y = 0.40; kg.add(cp);
      const wv = new THREE.Mesh(swSplashGeo, swSplashMat); wv.position.y = 0.02; wv.scale.setScalar(1.35); kg.add(wv);
      kg.position.set(0.4 + Math.cos(ang0) * r0, 0.93, -14.2 + Math.sin(ang0) * r0);
      poolSwimmersG.add(kg);
      poolCircleKids.push({ g: kg, wv, ang: ang0, rad: r0, speed: ci === 0 ? 0.34 : -0.28, phase: ci * 2.4 });
    }
    // 西池沿坐着把腿垂进水里踢水花的同学
    {
      const dg = new THREE.Group(); dg.position.set(-5.48, 0.52, 4.2); dg.rotation.y = Math.PI / 2;
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 3, 7), MAT(0x2F78B8));
      body.position.y = 0.36; dg.add(body);
      const hd = new THREE.Mesh(swHeadGeo, swSkinMat); hd.position.y = 0.78; dg.add(hd);
      const cp = new THREE.Mesh(swHeadGeo, MAT(0xF2C238)); cp.scale.set(1.05, 0.82, 1.05); cp.position.y = 0.83; dg.add(cp);
      const lL = new THREE.Group(); lL.position.set(-0.10, 0.16, 0.16);
      const lLm = new THREE.Mesh(swArmGeo, swSkinMat); lLm.position.y = -0.18; lL.add(lLm);
      const lR = new THREE.Group(); lR.position.set( 0.10, 0.16, 0.16);
      const lRm = new THREE.Mesh(swArmGeo, swSkinMat); lRm.position.y = -0.18; lR.add(lRm);
      const wsp = new THREE.Mesh(swSplashGeo, swSplashMat); wsp.position.set(0, 0.04, 0.42); dg.add(wsp);
      dg.add(lL, lR);
      poolSwimmersG.add(dg);
      poolDangler = { g: dg, lL, lR, wsp };
    }
    // 南跳台旁站立扩胸热身准备下水的同学
    {
      const wg = new THREE.Group(); wg.position.set(1.6, 0.52, 11.15); wg.rotation.y = Math.PI;
      for (const sx of [-0.10, 0.10]) box(wg, sx, 0.28, 0, 0.10, 0.52, 0.10, 0xF2CCA6, { cast: false });
      const bd = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.40, 3, 7), MAT(0x243E5C)); bd.position.y = 0.80; wg.add(bd);
      const hd = new THREE.Mesh(swHeadGeo, swSkinMat); hd.position.y = 1.24; wg.add(hd);
      const cp = new THREE.Mesh(swHeadGeo, MAT(0xE0483E)); cp.scale.set(1.06, 0.82, 1.06); cp.position.y = 1.29; wg.add(cp);
      const aL = new THREE.Group(); aL.position.set(-0.24, 0.96, 0);
      const aLm = new THREE.Mesh(swArmGeo, swSkinMat); aLm.position.y = -0.16; aL.add(aLm);
      const aR = new THREE.Group(); aR.position.set( 0.24, 0.96, 0);
      const aRm = new THREE.Mesh(swArmGeo, swSkinMat); aRm.position.y = -0.16; aR.add(aRm);
      wg.add(aL, aR);
      poolSwimmersG.add(wg);
      poolWarmup = { g: wg, aL, aR };
    }
    // 东池岸穿亮红 T 恤挂哨子巡视看护的游泳课老师/救生员
    {
      const lg = new THREE.Group(); lg.position.set(6.65, 0.52, 2.5); lg.rotation.y = -Math.PI / 2;
      for (const sx of [-0.11, 0.11]) box(lg, sx, 0.34, 0, 0.12, 0.62, 0.12, 0x242A34, { cast: false });
      const bd = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.48, 3, 8), MAT(0xD83A2E)); bd.position.y = 0.96; lg.add(bd);
      box(lg, 0, 1.08, 0.23, 0.08, 0.08, 0.06, 0xE6ECEF, { cast: false }); // 胸前银色口哨
      const hd = new THREE.Mesh(swHeadGeo, swSkinMat); hd.scale.setScalar(1.08); hd.position.y = 1.48; lg.add(hd);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.09, 10), MAT(0xFAF8F3)); hat.position.y = 1.62; lg.add(hat);
      poolSwimmersG.add(lg);
      poolGuard = { g: lg };
    }
  }
  window.__updatePoolSwimmers = (secT, dtSim, simMin, isSun, isBad, isWknd) => {
    // 放宽至 07:00–19:30 全天白天畅游，开屏默认 07:15 切换「盛夏」也能一眼看到老泳池 6 泳道彩帽划水！
    const show = isOldEra && isSun && !isBad && simMin >= 420 && simMin <= 1170;
    poolSwimmersG.visible = show;
    if (!show) return;
    for (let i = 0; i < poolSwimmers.length; i++) {
      const sw = poolSwimmers[i];
      sw.g.visible = !isWknd || sw.weekendShow;
      if (!sw.g.visible) continue;
      if (dtSim > 0) {
        sw.z += sw.dir * sw.speed * dtSim;
        if (sw.z > 9.6) { sw.z = 9.6; sw.dir = -1; }
        else if (sw.z < -6.6) { sw.z = -6.6; sw.dir = 1; }
      }
      sw.g.position.set(sw.x, 0.54 + Math.sin(secT * 5.0 + sw.phase) * 0.015, sw.z);
      sw.g.rotation.y = sw.dir > 0 ? 0 : Math.PI;
      const stroke = secT * 6.4 + sw.phase;
      sw.armL.rotation.x = Math.sin(stroke) * 1.35;
      sw.armR.rotation.x = -Math.sin(stroke) * 1.35;
      sw.head.rotation.z = Math.sin(stroke * 0.5) * 0.28;
      const spS1 = 0.85 + Math.abs(Math.sin(stroke * 1.6)) * 0.55;
      const spS2 = 0.75 + Math.abs(Math.cos(stroke * 1.6)) * 0.65;
      sw.sp1.scale.setScalar(spS1);
      sw.sp2.scale.setScalar(spS2);
    }
    for (const ck of poolCircleKids) {
      if (dtSim > 0) ck.ang += ck.speed * dtSim;
      ck.g.position.set(0.4 + Math.cos(ck.ang) * ck.rad, 0.93 + Math.sin(secT * 3.8 + ck.phase) * 0.03, -14.2 + Math.sin(ck.ang) * ck.rad);
      ck.g.rotation.y = -ck.ang;
      ck.wv.scale.setScalar(1.25 + Math.sin(secT * 4.5 + ck.phase) * 0.24);
    }
    if (poolDangler) {
      const hideForEgg = Boolean(window.__yanwaiHidePoolDangler);
      poolDangler.g.visible = !hideForEgg;
      if (!hideForEgg) {
        poolDangler.lL.rotation.x = -0.35 + Math.sin(secT * 5.2) * 0.42;
        poolDangler.lR.rotation.x = -0.35 - Math.sin(secT * 5.2) * 0.42;
        poolDangler.wsp.scale.setScalar(0.85 + Math.abs(Math.sin(secT * 5.2)) * 0.45);
      }
    }
    if (poolWarmup) {
      const s = Math.sin(secT * 2.8);
      poolWarmup.aL.rotation.z = -0.45 - Math.abs(s) * 0.85;
      poolWarmup.aR.rotation.z =  0.45 + Math.abs(s) * 0.85;
    }
    if (poolGuard) {
      const gz = 2.6 + Math.sin(secT * 0.32) * 4.2;
      poolGuard.g.position.set(6.65, 0.52 + Math.abs(Math.sin(secT * 3.2)) * 0.03, gz);
      poolGuard.g.rotation.y = -Math.PI / 2 + Math.sin(secT * 0.65) * 0.32;
    }
  };

  // 统一四季水体形态切换（盛夏满池 / 春樱浅池飘瓣 / 秋水浮满梧桐叶 / 冬雪泳池抽干露池底积雪 + 女生水池结薄冰）
  applyWaterSeason = (season) => {
    const isWin = season === 'winter';
    const isSpr = season === 'spring';
    const isAut = season === 'autumn';
    // 1. 露天老泳池：冬天彻底抽干（隐藏水面、露干瓷砖雪底）；春天浅水微降；夏/秋满水
    pw.visible = !isWin;
    rpw.visible = !isWin;
    pw.position.y = isSpr ? 0.525 : 0.54;
    rpw.position.y = isSpr ? 0.895 : 0.92;
    poolWaterMat.uniforms.uTint.value.setHex(isSpr ? 0x6BBED2 : (isAut ? 0x458DA4 : 0x4EAED0));
    poolWaterMat.uniforms.uReflMin.value = isSpr ? 0.16 : 0.22;
    for (const f of poolFloaters) {
      f.mesh.visible = isAut || (isSpr && f.springShow);
      if (f.mesh.visible) {
        f.mesh.material = isAut ? f.autumnMat : f.springMat;
        f.mesh.position.y = isSpr ? 0.542 : 0.558;
      }
    }
    // 2. 女生宿舍弯月水池：冬天结淡青薄冰（波幅大幅减弱），秋漂金叶、春漂樱瓣
    pondIceMeshes.forEach((im) => { im.visible = isWin; });
    if (pondWaterMatRef) {
      pondWaterMatRef.uniforms.uWaveAmp.value = isWin ? 0.002 : 0.012;
      pondWaterMatRef.uniforms.uTint.value.setHex(isWin ? 0x7A98AA : (isAut ? 0x3D7A8E : 0x3A8CA6));
    }
    for (const f of pondFloaters) {
      f.mesh.visible = isAut || isSpr;
      if (f.mesh.visible) f.mesh.material = isAut ? f.autumnMat : f.springMat;
    }
  };
  // 四面 360° 全封闭围护（南沿矮白墙+铁艺栏杆；北沿贴满北双柱走廊 z_local=-20.82，走廊东端外延段补齐白矮墙+黑铁围栏防坠！）
  {
    const ez = 12.6;
    box(poolG, 0, 0.45, ez, 15.4, 0.55, 0.30, 0xF7F3EA);
    for (let rx = -7.4; rx <= 7.4; rx += 1.1) cyl(poolG, rx, 1.12, ez, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
    box(poolG, 0, 1.56, ez, 15.4, 0.08, 0.08, 0x26292E, { cast: false });
    box(poolG, 0, 1.05, ez, 15.4, 0.05, 0.05, 0x26292E, { cast: false });
    // 北沿东出头段（x_local=+4.6..+7.6，走廊东柱至泳池东北角）白矮墙 + 黑铁艺栏杆无缝收边
    const nz = -20.82;
    box(poolG, 6.1, 0.45, nz, 3.2, 0.55, 0.30, 0xF7F3EA);
    for (let rx = 4.9; rx <= 7.5; rx += 0.85) cyl(poolG, rx, 1.12, nz, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
    box(poolG, 6.1, 1.56, nz, 3.2, 0.08, 0.08, 0x26292E, { cast: false });
    box(poolG, 6.1, 1.05, nz, 3.2, 0.05, 0.05, 0x26292E, { cast: false });
  }
  // 东侧紧挨操场西马路：完整加高黑铁艺防坠栅栏 + 栏杆外侧一层厚实修剪矮草垛/绿篱（北延贴满至 z_local=-20.82！）
  box(poolG, 7.6, 0.45, -4.11, 0.30, 0.55, 33.6, 0xF7F3EA);
  for (let rz = -20.4; rz <= 12.2; rz += 1.1) cyl(poolG, 7.6, 1.12, rz, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
  box(poolG, 7.6, 1.56, -4.11, 0.08, 0.08, 33.6, 0x26292E, { cast: false });
  box(poolG, 7.6, 1.05, -4.11, 0.05, 0.05, 33.6, 0x26292E, { cast: false });
  // 栏杆外侧齐整厚实深绿矮草垛/冬青绿篱墙（紧贴东栏杆外缘，四季变色+冬雪顶霜，东侧留足硬化马路宽度绝不挤占路人！）
  registerShrub(box(poolG, 8.00, 0.62, -4.11, 0.66, 1.12, 33.8, 0x2A5832));
  addSnowBox(poolG, 8.00, 1.24, -4.11, 0.68, 0.14, 33.8);
  for (let hz = -20.2; hz <= 12.0; hz += 1.7) {
    registerShrub(sphere(poolG, 8.00, 1.16, hz, 0.38, hz % 2 ? 0x35693B : 0x2E5E35, { sx: 0.82, sy: 0.62, cast: false }));
  }
  // 西岸安全门两侧由廊柱与护栏收边，门内三级缓步接池岸。
  for (let j=0;j<3;j++) box(poolG,-7.68+j*0.22,0.114+j*0.144,2.5,0.22,0.2,4.4,0xDFD6C2);
  // v92 第二品质样板（老泳池↔蓝廊片区，0 新增 WebGL 纹理）：防滑池沿双色收边、东岸排水沟篦子与池岸柔和接触阴影
  addContactShadow(poolG, 0.35, -3.85, 15.6, 34.4, 0.026);
  for (const sx of [-5.85, 6.65]) {
    box(poolG, sx, 0.515, 1.75, 0.34, 0.032, 20.6, 0xDFD8C8, { cast: false });
    box(poolG, sx + (sx > 0 ? 0.42 : -0.42), 0.506, 1.75, 0.14, 0.014, 20.2, 0x5E676E, { cast: false });
    v92SecondDemoAudit.poolDetails += 2;
  }
  for (const sz of [-8.55, 12.05]) {
    box(poolG, 0.4, 0.515, sz, 12.8, 0.032, 0.34, 0xDFD8C8, { cast: false });
    v92SecondDemoAudit.poolDetails += 1;
  }
  // 池壁水线细条（呼应近看池壁反色）
  box(poolG, 0.4, 0.532, -8.35, 12.1, 0.022, 0.08, 0x2F7BA3, { cast: false });
  box(poolG, 0.4, 0.532, 11.85, 12.1, 0.022, 0.08, 0x2F7BA3, { cast: false });
  v92SecondDemoAudit.poolDetails += 2;
  // 4 个标志性圆弧双腿不锈钢出发跳台（无大白平板！）+ 一排上下水双管铁扶梯
  const steelMat = MAT(0xDCE2E8, { metalness: 0.78, roughness: 0.25 });
  for (let i = 0; i < 4; i++) {
    const bx = -3.6 + i * 2.6;
    for (const dx of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 10, Math.PI * 1.15), steelMat);
      leg.position.set(bx + dx, 0.74, 11.75); leg.rotation.y = Math.PI / 2; poolG.add(leg);
    }
    box(poolG, bx, 1.02, 11.75, 0.62, 0.07, 0.62, 0xF4F2EC, { rx: -0.14 });
  }
  for (const lz of [-3.5, 2.5, 8.5]) {
    for (const ox of [-0.24, 0.24]) {
      const lad = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.048, 6, 12, Math.PI), steelMat);
      lad.position.set(6.4, 0.80, lz + ox); lad.rotation.y = Math.PI / 2; poolG.add(lad);
    }
  }
  // 1:1 实拍原照「泳池西侧+北侧双排柱欧式蓝色拱廊风雨走廊 + 湖蓝色走廊顶屋面/亮白内天花板与天蓝横梁 + 贴泳池银白细护栏 + 尽头实心下坡石台阶 + 浓密翠绿爬山虎藤蔓与白七里香花瀑」
  const wCorrG = new THREE.Group();
  const poolLow = corridorProxy(wCorrG, 'yw_corr_pool_old', '泳池爬山虎风雨走廊', F.pool);
  const cBlueMat = MAT(0x2F88B8, { roughness: 0.66 });
  const col = (x,z,y0=0.04) => box(poolLow,x,(4.0+y0)/2,z,0.31,4.0-y0,0.31,0,{mat:cBlueMat});
  const zs = [-20.82,-18.2,-15.5,-12.4,-9.3,-6.2,-3.1,0,5,8,11,13.2];
  for (const [i,z] of zs.entries()) {
    const y0 = z <= -20.8 ? 0.45 : 0.04;
    col(-7.2,z,y0);
    col(-9.82,z===0?-1.65:z,y0);
    box(poolLow,-8.5,3.8,z,2.9,0.24,0.26,0,{mat:cBlueMat,cast:false});
    if (!i) continue;
    const span = z-zs[i-1], mid = z-span/2;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1,0.095,5,12,Math.PI),cBlueMat);
    arch.scale.set(span/2,1.42,1.4);
    arch.rotation.y = Math.PI/2; arch.position.set(-7.2,2.46,mid); poolLow.add(arch);
    if (z<=0 || z>5) {
      box(poolLow,-7.2,0.59,mid,0.39,0.26,span-0.31,0x8F4938);
      box(poolLow,-7.2,1.65,mid,0.08,0.08,span-0.31,0xDCE2E8);
    }
  }
  for (let z=-19.5; z<=15; z+=3.1) {
    if (Math.abs(z-3)>2) registerShrub(sphere(wCorrG,-6.55,0.85,z>12.5?10.55:z,0.42,0x457D44,{sy:0.85,cast:false}));
  }
  const cover = (x,z,w,d,floorY=0.03,floorH=0.08) => {
    box(poolLow,x,floorY,z,w,floorH,d,0xE6DFD2,{cast:false});
    box(poolLow,x,3.94,z,w,0.12,d,0xF7F6F0,{cast:false});
    box(poolLow,x,4.17,z,w,0.34,d,0x3B96C8);
    addSnowBox(wCorrG,x,4.46,z,w,0.24,d);
  };
  cover(-8.5,-0.4,3.5,32.4);
  // 走廊顶檐与东侧面向泳池垂满「茂密翠绿爬山虎藤蔓 + 奶白/淡黄七里香花瀑布」！（1:1 老照灵魂还原）
  const vineCols = [0x366E3C, 0x468448, 0x569653, 0x2E5D34];
  const qiliCols = [0xFAF7EA, 0xF5EFC8, 0xFFFFFF];
  for (let vz = -16.0; vz <= 15.2; vz += 1.35) {
    // 东西两条藤带的积雪随枝叶起伏，雪帽下沿贴入藤簇。
    for (const x of [-7,-9.5]) addSnowMesh(wCorrG,snowCapGeo,x,4.54,vz,{sx:0.75,sy:0.61+0.10*Math.sin(vz),sz:0.76});
    // 顶檐蓬松爬山虎绿簇
    registerVine(sphere(wCorrG, -7.0 + (rnd() - 0.5) * 0.4, 4.45 + rnd() * 0.25, vz, 0.72 + rnd() * 0.28, vineCols[Math.floor(rnd() * vineCols.length)], { sy: 0.76, cast: false }));
    registerVine(sphere(wCorrG, -9.5 + (rnd() - 0.5) * 0.3, 4.35 + rnd() * 0.20, vz, 0.58 + rnd() * 0.22, vineCols[Math.floor(rnd() * vineCols.length)], { sy: 0.72, cast: false }));
    // 沿蓝拱檐口垂落下来的藤蔓帘
    if (rnd() > 0.22) {
      registerVine(sphere(wCorrG, -6.85, 3.55 - rnd() * 0.45, vz + 0.2, 0.42 + rnd() * 0.16, 0x4A8849, { sy: 1.55, cast: false }));
      // 点缀成串奶白色七里香花簇！
      registerBlossom(sphere(wCorrG, -6.62, 4.15 - rnd() * 0.65, vz + (rnd() - 0.5) * 0.5, 0.26 + rnd() * 0.14, qiliCols[Math.floor(rnd() * qiliCols.length)], { cast: false }));
      if (rnd() > 0.45) registerBlossom(sphere(wCorrG, -6.72, 4.65, vz - 0.3, 0.22, 0xFFFDF2, { cast: false }));
    }
  }
  // 折向东无缝衔接小学北翼、北圆弧与西林荫大道（x_local=-8.4..+6.4 即 x_world=-39.4..-24.6，全线贯通小学部！）
  for (const x of [-6.05,-3.1,-0.15,2.8,5.75]) col(x,13.28);
  cover(-0.175,14.45,13.15,2.7);
  for (let vx = -7.6; vx <= 6.2; vx += 1.6) {
    registerVine(sphere(wCorrG, vx, 4.42, 13.0, 0.56, 0x458046, { sy: 0.75, cast: false }));
    registerBlossom(sphere(wCorrG, vx, 4.25, 12.8, 0.22, 0xFAF7E8, { cast: false }));
  }
  // 北端双排柱蓝拱走廊（紧贴泳池北岸 z_world=-44.82，南排满配栏杆，抬高石砌地台 + 西北/东/南三口实心下坡台阶！）
  col(-9.82,-23.44,0.45);
  box(poolLow,-8.5,3.8,-23.44,2.9,0.24,0.26,0,{mat:cBlueMat,cast:false});
  const northXs = [-7.2,-4.25,-1.3,1.65,4.6];
  for (const [i,x] of northXs.entries()) {
    col(x,-23.44,0.45);
    if (i > 0) col(x,-20.82,0.45);
    box(poolLow,x,3.8,-22.13,0.24,0.24,2.9,0,{mat:cBlueMat,cast:false});
    if (i > 0) {
      const span = x - northXs[i - 1], mid = (x + northXs[i - 1]) / 2;
      for (const rz of [-23.44, -20.82]) {
        const a = new THREE.Mesh(new THREE.TorusGeometry(1,0.095,5,12,Math.PI),cBlueMat);
        a.scale.set(span/2,1.42,1.4); a.position.set(mid,2.46,rz); poolLow.add(a);
      }
      // 南排贴泳池矮墙与银白护栏
      box(poolLow,mid,0.65,-20.82,span-0.31,0.36,0.39,0x8F4938);
      box(poolLow,mid,1.76,-20.82,span-0.31,0.08,0.08,0xDCE2E8);
    }
  }
  cover(-8.5,-20.15,3.5,7.1,0.225,0.45);
  cover(-0.675,-22.13,12.15,3.14,0.225,0.45);
  // 低模三口实心下坡台阶（与高模 yw_corr_pool_old.glb 1:1 对齐！）
  addSolidStairs(poolLow, { x: -8.51, z: -23.70, baseY: 0, width: 2.46, steps: 4, totalH: 0.45, depth: 1.40, dirZ: -1, color: 0xDFD6C2 });
  addSolidStairs(poolLow, { x:  5.40, z: -22.13, baseY: 0, width: 2.48, steps: 4, totalH: 0.45, depth: 1.32, dirX:  1, color: 0xDFD6C2 });
  addSolidStairs(poolLow, { x: -8.51, z: -20.82, baseY: 0.07, width: 2.46, steps: 3, totalH: 0.38, depth: 1.30, dirZ: 1, color: 0xDFD6C2 });
  for (let vx = -7.6; vx <= 5.2; vx += 1.8) {
    registerVine(sphere(wCorrG, vx, 4.42, -23.5, 0.54, 0x458046, { sy: 0.72, cast: false }));
    registerBlossom(sphere(wCorrG, vx, 4.24, -23.6, 0.20, 0xFAF7E8, { cast: false }));
  }
  poolG.add(wCorrG);
  eraOld.add(poolG);
  registerClickable(poolG, { title: '露天老泳池', filter: F.pool, pinName: '露天老泳池', pinPos: [-31, 6.5, -22], pinColor: '#2F87A8', priority: 10, tier: 1, era: 'old' });
  registerClickable(wCorrG, { title: '泳池爬山虎风雨走廊', filter: F.pool, pinName: '风雨走廊', pinPos: [-39.4, 6.6, -11], pinColor: '#3D8266', priority: 6, tier: 2, era: 'old' });

  // (c) 昔日「临时板房小卖部」（位于北双柱蓝拱走廊右边/北侧靠男生宿舍，背对走廊、铺面与红白遮阳棚朝北正对男生宿舍前院迎客，东侧保留敞开窗台！）
  box(eraOld, -29.8, 0.56, -55.0, 11.6, 0.06, 5.4, 0xDFDBD2, { cast: false }); // 小卖部朝北门前开阔浅灰石板广场（连通男生宿舍前院、干饭大道与西北下坡台阶！）
  const shopG = new THREE.Group(); shopG.position.set(-29.4, 0.55, -50.6);
  // 轻型活动板房地台 + 南墙/西墙蓝白彩钢板（背对北走廊、敞开朝北面向男生宿舍与朝东面向干饭大道！）
  box(shopG, 0, 0.14, 0, 9.0, 0.28, 4.2, 0xD8D3C8, { cast: false });
  box(shopG, 0, 1.68, 1.96, 8.8, 3.0, 0.24, 0xE6EEF4);         // 南侧彩钢活动板后墙（紧贴北走廊北沿）
  box(shopG, -4.38, 1.68, 0, 0.24, 3.0, 4.0, 0xE6EEF4);        // 西侧彩钢板墙（紧邻配电室留安全净距）
  box(shopG, -3.28, 1.68, -1.96, 2.2, 3.0, 0.24, 0xE6EEF4);    // 朝北西段储物小间
  box(shopG, 0, 3.28, 0, 9.4, 0.22, 4.6, 0x4E7BA3, { rx: -0.05 }); // 轻薄蓝灰彩钢板斜顶屋面（北高南低利排水）
  addSnowBox(shopG, 0, 3.49, 0, 9.52, 0.22, 4.72, { rx: -0.05 });
  // 南侧彩钢板后墙竖向接缝装饰条与高气窗（走廊内回望质感自然整洁！）
  for (let sx = -3.8; sx <= 3.8; sx += 1.52) {
    box(shopG, sx, 1.68, 2.10, 0.06, 2.9, 0.04, 0xB8C8D6, { cast: false });
  }
  for (const wx of [-1.2, 1.4, 3.2]) {
    box(shopG, wx, 2.38, 2.09, 1.12, 0.56, 0.06, 0xDCE4EC, { cast: false });
    box(shopG, wx, 2.38, 2.12, 0.96, 0.42, 0.03, 0x5E829B, { cast: false });
  }
  // 敞开式朝北铺面内景（暖黄内灯墙面 + 银灰卷起的卷帘门顶罩 + 3 排彩色零食货架 + 透明门冷饮冰柜 + 敞开售卖柜台 + 面朝北的小卖部阿姨！）
  box(shopG, 0.95, 1.55, 1.78, 6.7, 2.55, 0.12, 0xFFF2D2, { cast: false }); // 暖黄明亮店铺内墙（靠南墙内侧）
  box(shopG, 0.95, 2.86, -1.94, 6.7, 0.44, 0.26, 0xB6BDC4);                 // 朝北向上卷起的银灰卷帘门罩
  // 靠南后墙 3 排彩色零食饮料货架（朝北一目了然！）
  const snackCols = [0xD94B3D, 0xF2BE38, 0x3D85B8, 0x4E9E5A, 0xE67E45];
  for (let r = 0; r < 3; r++) {
    const rx = -1.45 + r * 2.02;
    box(shopG, rx, 1.25, 1.38, 1.72, 2.1, 0.50, 0xF5F2EB);
    for (let lv = 0; lv < 3; lv++) {
      for (let c = 0; c < 4; c++) {
        box(shopG, rx - 0.58 + c * 0.39, 0.65 + lv * 0.62, 1.18, 0.28, 0.36, 0.22, snackCols[(r + lv + c) % snackCols.length], { cast: false });
      }
    }
  }
  // 铺面东侧白色玻璃门冷饮冰柜（朝北/朝东拐角一眼可见！）
  box(shopG, 3.65, 1.15, 0.85, 1.05, 2.0, 0.90, 0xF7F9FB);
  box(shopG, 3.65, 1.22, 0.37, 0.84, 1.55, 0.06, 0x7EC4E0, { cast: false });
  box(shopG, 4.19, 1.22, 0.85, 0.06, 1.55, 0.68, 0x7EC4E0, { cast: false });
  // 敞开式售卖收银柜台（横在朝北正对男生宿舍与朝东拐角，底下留空不封闭！）
  box(shopG, 0.85, 0.62, -1.58, 6.2, 1.0, 0.66, 0xC98D56);
  box(shopG, 0.85, 1.14, -1.58, 6.3, 0.08, 0.74, 0xF5EFE4, { cast: false });
  box(shopG, 4.18, 0.62, -0.32, 0.66, 1.0, 2.05, 0xC98D56); // 东侧敞开小卖窗台
  // 柜台后戴围裙的小卖部阿姨（面向北侧男生宿舍迎客！）
  const auntG = new THREE.Group(); auntG.position.set(0.85, 0.28, -0.72); auntG.rotation.y = Math.PI;
  const aBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.58, 4, 8), MAT(0xD96B5E));
  aBody.position.y = 0.78; auntG.add(aBody);
  sphere(auntG, 0, 1.46, 0, 0.25, 0xF2CCA6);
  sphere(auntG, 0, 1.54, -0.05, 0.26, 0x261E18);
  shopG.add(auntG);
  window.__yanwaiShopAunt = auntG;
  // 铺面朝北伸出的红白条纹伸缩遮阳雨棚（面向男生宿舍！）+ 门口冷饮冰棍箱 + 双面「小卖部」店招！
  box(shopG, 0.90, 2.55, -2.52, 6.9, 0.12, 1.38, 0xD94B3D, { rx: -0.24 });
  addSnowBox(shopG, 0.90, 2.71, -2.55, 6.98, 0.16, 1.44, { rx: -0.24 });
  for (let bx = -1.9; bx <= 3.7; bx += 1.4) box(shopG, bx, 2.58, -2.52, 0.56, 0.13, 1.40, 0xFAF6EE, { rx: -0.24, cast: false });
  box(shopG, 3.25, 0.56, -2.28, 1.18, 0.85, 0.68, 0xF7FAFC); // 门口冷饮冰棍箱（紧贴朝北柜台东端，不挡广场与门卫！）
  const shSignMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['小 卖 部 · 零食冷饮'], { bg: '#C63A2E', fg: '#FFF6E0', cw: 512, ch: 112, font: 'bold 48px "PingFang SC", sans-serif' }) });
  box(shopG, 0.85, 3.68, -2.30, 4.46, 0.84, 0.10, 0xA82E24); // 朝北招牌实体背板盒（背面整洁绝不露镜像倒字！）
  const shSignN = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.80), shSignMat);
  shSignN.position.set(0.85, 3.68, -2.36); shSignN.rotation.y = Math.PI; shopG.add(shSignN);
  box(shopG, 4.68, 3.56, 0, 0.10, 0.74, 3.06, 0xA82E24); // 朝东侧招实体背板盒（略高出屋檐零穿模！）
  const shSignE = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.70), shSignMat);
  shSignE.position.set(4.74, 3.56, 0); shSignE.rotation.y = Math.PI / 2; shopG.add(shSignE);
  eraOld.add(shopG);
  registerClickable(shopG, { title: '昔日临时板房小卖部', filter: F.canteen, pinName: '小卖部', pinPos: [-29.4, 6.2, -50.6], pinColor: '#C46838', priority: 6, tier: 2, era: 'old' });

  // (d) 篮球场正北偏东（食堂正东侧，1:1 卫星图 16 号！）：原美乐幼儿园（1:1 实拍 `lm_015.webp` 标志性彩色马赛克三角形玻璃门厅 + 「爱在美乐 美好快乐」深炭灰门楣 + 4 级宽台阶！）
  const kdG = makeBlock(eraOld, { x: 6, z: -69, w: 22, h: 7.2, d: 10.5, floors: 2, cols: 7, wall: '#F8DFB6', win: '#7FA0B8', pitched: true, pitchAxis: 'x', pitchColor: 0xC86B4E, kind: 'teaching' });
  const kinderLowProxies = [kdG.userData.lowProxy];
  box(eraOld, 6, 0.55 + 0.24, -62.6, 7.6, 0.48, 2.5, 0xE6DFD2);
  addSolidStairs(eraOld, { x: 6, z: -61.35, baseY: 0.55, width: 7.6, steps: 4, totalH: 0.48, depth: 1.35, dirZ: 1, color: 0xE6DFD2 });
  kinderLowProxies.push(box(eraOld, 6, 4.18, -62.4, 8.2, 0.78, 2.9, 0x26282C));
  addSnowBox(eraOld, 6, 4.65, -62.4, 8.32, 0.22, 3.02);
  for (const px of [2.5, 9.5]) kinderLowProxies.push(cyl(eraOld, px, 2.50, -61.6, 0.16, 0.16, 3.05, 0xFAF6EE, { seg: 8 }));
  // 标志性「美乐幼儿园」彩色马赛克三角形玻璃门头（严格按 lm_015.webp 仅挂于昔日美乐幼儿园，不碰国际部！0 新增纹理）
  {
    const triG = new THREE.Group(); triG.position.set(6, 4.58, -61.18);
    box(triG, -1.72, 1.95, 0.04, 0.24, 4.65, 0.28, 0xF5F2EA, { rz: -0.68 });
    box(triG,  1.72, 1.95, 0.04, 0.24, 4.65, 0.28, 0xF5F2EA, { rz:  0.68 });
    box(triG, 0, 0.08, 0.04, 6.8, 0.20, 0.28, 0xF5F2EA);
    const mosaicCols = [0xD94136, 0xF2B938, 0x2878C8, 0x45A852, 0xE87A30, 0x7A4EA8, 0x4BB8D4];
    const mosaicTiles = [];
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = 0.42 + r * 0.62;
      const halfSpan = Math.max(0.32, (rows - r) * 0.56);
      const cols = Math.max(1, Math.floor((halfSpan * 2) / 0.64));
      for (let c = 0; c < cols; c++) {
        const x = -halfSpan + (c + 0.5) * ((halfSpan * 2) / cols);
        mosaicTiles.push([x, y, ((halfSpan * 2) / cols) - 0.06, 0.56, mosaicCols[(r * 3 + c * 2) % mosaicCols.length]]);
      }
    }
    const mInst = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xFFFFFF, { roughness: 0.22, metalness: 0.15 }), mosaicTiles.length);
    const mm = new THREE.Matrix4(), mp = new THREE.Vector3(), mq = new THREE.Quaternion(), ms = new THREE.Vector3();
    mosaicTiles.forEach(([x, y, w, h, col], i) => {
      mp.set(x, y, -0.02); ms.set(w, h, 0.12);
      mm.compose(mp, mq, ms);
      mInst.setMatrixAt(i, mm);
      mInst.setColorAt(i, new THREE.Color(col));
    });
    triG.add(mInst);
    eraOld.add(triG);
  }
  buildingLOD.registerTarget('yw_kinder_old', { lowProxies: kinderLowProxies, clickMeta: { title: '原美乐幼儿园', filter: F.kinder } });
  const kdSign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.72), new THREE.MeshStandardMaterial({ map: makeSignTex(['爱在美乐 · 美乐幼儿园'], { bg: '#26282C', fg: '#F5D576', cw: 512, ch: 96, font: 'bold 46px "Songti SC", serif' }) }));
  kdSign.position.set(6, 4.18, -60.93); eraOld.add(kdSign);
  // 幼儿园门前西侧多彩儿童活动地垫 + 东侧连接操场东主道的「校车接送车道与黄线停靠区」
  box(eraOld, 1.6, 0.60, -59.2, 8.4, 0.08, 3.4, 0xE6BA68, { cast: false });
  cyl(eraOld, -0.8, 0.66, -59.2, 1.0, 1.0, 0.06, 0xD96B5E, { seg: 16, cast: false });
  cyl(eraOld, 3.8, 0.66, -59.2, 1.0, 1.0, 0.06, 0x5CA8C4, { seg: 16, cast: false });
  box(eraOld, 14.8, 0.58, -58.8, 14.8, 0.08, 3.8, 0xDED7C9, { cast: false }); // 幼儿园校车专用接送车道（连东主道 x=21.6）
  for (const dz of [-1.45, 1.45]) box(eraOld, 12.2, 0.63, -58.8 + dz, 6.2, 0.03, 0.14, 0xE8B93C, { cast: false });
  for (const dx of [-3.1, 3.1]) box(eraOld, 12.2 + dx, 0.63, -58.8, 0.14, 0.03, 3.0, 0xE8B93C, { cast: false });
  registerClickable(kdG, { title: '原美乐幼儿园', filter: F.kinder, pinName: '原美乐幼儿园', pinPos: [6, 12.2, -69], pinColor: '#D4804A', priority: 8, tier: 2, era: 'old' });

  // (d-2) 原美乐幼儿园正后方（北侧 x=-6..+18, z=-89..-75）：幼儿园后院小游乐场 + 迷你小操场（仅昔日盐外可见，绝不影响今日版盐外附小！）
  {
    const pg = new THREE.Group();
    // 彩色软胶后院基地（西侧游乐场暖米/鹅黄 + 东侧迷你塑胶小操场暖橘与天蓝跑道）
    box(pg, 6.0, 0.59, -82.0, 23.6, 0.08, 13.6, 0xEEDFC2, { cast: false });
    addSnowBox(pg, 6.0, 0.65, -82.0, 23.4, 0.04, 13.4, { snowMat: snowSoftMat });
    // 东半区：幼儿园迷你小操场（红橘软胶地坪 + 小跑道白框 + 中心彩垫 + 跳房子彩格）
    box(pg, 11.4, 0.635, -82.0, 11.4, 0.04, 11.2, 0xD97B59, { cast: false });
    box(pg, 11.4, 0.655, -82.0, 8.0, 0.03, 7.6, 0x6BB07C, { cast: false });
    for (const dz of [-4.6, 4.6]) box(pg, 11.4, 0.665, -82.0 + dz, 9.8, 0.02, 0.12, 0xFAF6EE, { cast: false });
    for (const dx of [-4.9, 4.9]) box(pg, 11.4 + dx, 0.665, -82.0, 0.12, 0.02, 9.2, 0xFAF6EE, { cast: false });
    cyl(pg, 11.4, 0.675, -82.0, 1.85, 1.85, 0.02, 0xF4C95D, { seg: 20, cast: false });
    cyl(pg, 11.4, 0.685, -82.0, 1.05, 1.05, 0.02, 0x66B5D2, { seg: 16, cast: false });
    // 跳房子彩色方块（小操场南沿）
    const hopCols = [0xE86F5C, 0xF4C95D, 0x66B5D2, 0x7EC47B, 0xD682B4];
    for (let hi = 0; hi < 5; hi++) {
      box(pg, 8.2 + hi * 1.4, 0.665, -77.1, 1.1, 0.02, 1.1, hopCols[hi], { cast: false });
    }
    // 西半区：缤纷组合滑滑梯（黄顶彩柱小木屋平台 + 扶手爬梯 + 鲜红斜滑道 + 蓝色缓冲软垫）
    const slx = -1.6, slz = -82.2;
    box(pg, slx, 0.64, slz, 7.4, 0.05, 7.2, 0x7DC2D6, { cast: false });
    for (const [cx, cz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
      cyl(pg, slx + cx, 2.1, slz + cz, 0.11, 0.11, 3.0, 0xE85F4C, { seg: 8 });
    }
    box(pg, slx, 2.25, slz, 2.2, 0.18, 2.2, 0xF5BE42); // 高台底板
    // 顶部尖角童话小屋顶
    const roofSlide = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.25, 4), MAT(0xE85B48));
    roofSlide.position.set(slx, 4.18, slz); roofSlide.rotation.y = Math.PI / 4; roofSlide.castShadow = true; pg.add(roofSlide);
    addSnowMesh(pg, new THREE.ConeGeometry(1.80, 1.15, 4), slx, 4.28, slz, { ry: Math.PI / 4 });
    // 攀爬小楼梯（西侧上）
    for (let st = 0; st < 5; st++) {
      box(pg, slx - 1.35 - st * 0.36, 0.88 + st * 0.28, slz, 0.34, 0.12, 1.15, st % 2 ? 0x62B2CE : 0xF4C95D);
    }
    // 宽弧度红色大滑道（向东下滑）+ 两侧安全护边
    const slideChute = box(pg, slx + 2.35, 1.48, slz, 3.45, 0.14, 1.15, 0xE85342, { rz: -0.52 });
    addSnowBox(pg, slx + 2.35, 1.60, slz, 3.3, 0.08, 1.05, { rz: -0.52 });
    for (const sz of [-0.60, 0.60]) box(pg, slx + 2.35, 1.62, slz + sz, 3.45, 0.28, 0.10, 0xF5BE42, { rz: -0.52 });
    // 另一侧小黄波浪辅滑道（向南下）
    box(pg, slx, 1.46, slz + 2.15, 1.05, 0.12, 2.95, 0xF4C244, { rx: 0.54 });
    addWalkCollider(slx - 1.6, slx + 3.2, slz - 1.4, slz + 2.6, 'old');

    // 西北角：双人原木框架秋千架（带轻微随风摇摆动画！）
    const swx = -1.2, swz = -87.4;
    for (const sx of [-2.1, 2.1]) {
      cyl(pg, swx + sx, 1.85, swz - 0.65, 0.09, 0.09, 2.75, 0x8F5E38, { seg: 7, rx: 0.24 });
      cyl(pg, swx + sx, 1.85, swz + 0.65, 0.09, 0.09, 2.75, 0x8F5E38, { seg: 7, rx: -0.24 });
    }
    cyl(pg, swx, 3.12, swz, 0.10, 0.10, 4.6, 0x7A4E2D, { seg: 8, rz: Math.PI / 2 });
    addSnowBox(pg, swx, 3.24, swz, 4.65, 0.12, 0.24);
    for (const [idx, ox] of [[-0.95, 0xE85E4E], [0.95, 0x4E9AC4]].entries()) {
      const piv = new THREE.Group();
      piv.position.set(swx + ox[0], 3.08, swz);
      for (const rx of [-0.32, 0.32]) cyl(piv, rx, -1.02, 0, 0.025, 0.025, 2.04, 0x464B52, { seg: 5, cast: false });
      box(piv, 0, -2.04, 0, 0.78, 0.10, 0.38, ox[1]);
      pg.add(piv);
      swingPivots.push({ piv, phase: idx * 2.1 });
    }

    // 西南侧：双色跷跷板 + 2 只彩色弹簧摇摇马 + 幼师看护彩绘矮凳
    const ssx = 3.2, ssz = -77.6;
    cyl(pg, ssx, 0.92, ssz, 0.14, 0.20, 0.62, 0x526478, { seg: 8 });
    box(pg, ssx, 1.24, ssz, 3.4, 0.12, 0.38, 0xF29F4B, { rz: 0.14 });
    for (const ex of [-1.45, 1.45]) box(pg, ssx + ex, 1.46 + (ex > 0 ? 0.20 : -0.20), ssz, 0.10, 0.34, 0.32, 0x5AB088);
    for (const [rx, rz, col] of [[-4.5, -77.6, 0xE86D7C], [-3.1, -76.9, 0x62B2CE]]) {
      cyl(pg, rx, 0.84, rz, 0.09, 0.09, 0.44, 0x4B535E, { seg: 6 });
      box(pg, rx, 1.18, rz, 0.85, 0.42, 0.34, col);
      sphere(pg, rx + 0.36, 1.42, rz, 0.20, 0xF5BE42);
    }
    bench(pg, 4.4, -87.8, 0);
    bench(pg, 14.8, -87.8, 0);

    // 彩色低矮木栏围合后院游乐区（南面留 6m 宽口直通幼儿园后门，方便漫步进入游乐场！）
    const fenceCols = [0xF29A4B, 0x66B5D2, 0x86C47E, 0xE87A86, 0xF4C95D];
    const addKidFence = (x1, z1, x2, z2) => {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const cnt = Math.max(2, Math.round(dist / 1.4));
      const ang = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 0; i <= cnt; i++) {
        const u = i / cnt;
        box(pg, x1 + (x2 - x1) * u, 1.05, z1 + (z2 - z1) * u, 0.16, 0.92, 0.16, fenceCols[i % fenceCols.length], { cast: false });
      }
      box(pg, (x1 + x2) / 2, 1.24, (z1 + z2) / 2, 0.10, 0.10, dist, 0xFAF6EE, { ry: ang, cast: false });
    };
    addKidFence(-5.8, -88.8, 17.8, -88.8);
    addKidFence(-5.8, -88.8, -5.8, -75.2);
    addKidFence(17.8, -88.8, 17.8, -75.2);
    addKidFence(-5.8, -75.2, 2.2, -75.2);
    addKidFence(9.8, -75.2, 17.8, -75.2);

    eraOld.add(pg);
    registerClickable(pg, { title: '原美乐幼儿园后院游乐场', filter: F.kinder, pinName: '幼儿园游乐场', pinPos: [6, 6.2, -82], pinColor: '#E59A4B', priority: 9, tier: 3, era: 'old' });
  }
}

// === 今日盐外 ===
{
  // (a) 1:1 2023 4K 航拍 `v1_01s.jpg`/`v1_06s.jpg` + `lm_002.webp`/`lm_004.webp`（今日盐外专属纵深布局！昔日老校门原貌丝毫不动！）：
  // 南端外铁艺大门+左右现代灰门房+道闸+石墩 → 门内开阔灰砖广场+红书卷+小方水池+樱花道 → 广场北端孔子像三阶平台 → 广场尽头三开间灰色「成都盐外」牌坊！
  const ng = new THREE.Group(); ng.position.set(20, 0.55, 126); ng.rotation.y = 0.22;
  const newGateLowProxies = [];
  const st = MAT(0x8D8982), dk = MAT(0x6D6962);
  // ① 南端外大门线（lz = +2.4）：黑铁艺围栏门 + 左右灰色现代门卫岗亭 + 76号门牌 + 右车道自动起落道闸 + 外侧防冲撞石墩！
  const guardWinNew = new THREE.MeshStandardMaterial({ color: 0x263B4D, emissive: 0xFFD98A, emissiveIntensity: 0 });
  lampMats.push(guardWinNew);
  for (const [gx, label] of [[-10.4, '访 客 登 记'], [11.6, '警 务 室 · 门 卫']]) {
    newGateLowProxies.push(box(ng, gx, 1.85, 1.2, 4.2, 3.7, 3.6, 0x7A7873));
    newGateLowProxies.push(box(ng, gx, 3.82, 1.2, 4.7, 0.32, 4.1, 0x5A5854));
    addSnowBox(ng, gx, 4.10, 1.2, 4.82, 0.24, 4.22);
    box(ng, gx, 2.05, 3.02, 2.74, 1.78, 0.10, 0xDCD8CE);
    box(ng, gx, 2.05, 3.07, 2.48, 1.54, 0.08, 0x263B4D, { mat: guardWinNew });
    box(ng, gx, 2.05, 3.11, 0.06, 1.54, 0.04, 0xDCD8CE, { cast: false });
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.48), new THREE.MeshStandardMaterial({ map: makeSignTex([label], { bg: '#1D528C', fg: '#FFFFFF', cw: 384, ch: 84, font: 'bold 34px "PingFang SC", sans-serif' }) }));
    gs.position.set(gx, 3.35, 3.06); ng.add(gs);
  }
  // 左右花岗岩石门柱 + 蓝底白字「机场路土桥段 76号」门牌（照 `lm_007.webp`）
  for (const px of [-8.0, 4.6, 9.1]) newGateLowProxies.push(box(ng, px, 1.55, 2.65, 0.85, 3.1, 0.85, 0xC6C2B9));
  const no76 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.78), new THREE.MeshStandardMaterial({ map: makeSignTex(['机场路土桥段', '76号'], { bg: '#1D528C', fg: '#FFFFFF', cw: 256, ch: 160, font: 'bold 42px "PingFang SC", sans-serif' }) }));
  no76.position.set(9.1, 2.15, 3.10); ng.add(no76);
  for (let fx = -7.6; fx <= 4.2; fx += 0.65) newGateLowProxies.push(cyl(ng, fx, 1.12, 2.65, 0.035, 0.035, 2.1, 0x202226, { seg: 5, cast: false }));
  newGateLowProxies.push(box(ng, -1.7, 2.15, 2.65, 12.0, 0.10, 0.10, 0x202226, { cast: false }));
  addGateBarrier(ng, 8.65, 2.65, 3.8);
  for (const bx of [-8.8, -6.2, -3.6, -1.0, 1.6, 4.2, 9.6]) newGateLowProxies.push(sphere(ng, bx, 0.30, 4.6, 0.26, 0xDCD7CE, { cast: false }));
  // ② 门内纵深灰砖大广场：航拍标志性「黑石方水池」+「红色书卷雕塑」+ 两侧红砖花箱樱花树（绝不挡右校车通道！）
  box(ng, 1.8, 0.05, -4.6, 17.5, 0.10, 14.5, 0xDFDCD4, { cast: false });
  newGateLowProxies.push(box(ng, -1.8, 0.14, 0.2, 3.2, 0.22, 2.2, 0x353C44, { cast: false })); // 航拍 `v1_01s.jpg` 门内暗石方水池
  newGateLowProxies.push(box(ng, -1.8, 0.26, 0.2, 2.7, 0.06, 1.7, 0x45748A, { cast: false }));
  newGateLowProxies.push(box(ng, 2.0, 0.30, -1.8, 4.2, 0.58, 2.2, 0xA64234)); // 航拍 `v1_01s.jpg` 红砖书卷雕塑
  newGateLowProxies.push(box(ng, 2.0, 0.78, -1.8, 3.7, 0.42, 1.7, 0xC4382A));
  newGateLowProxies.push(cyl(ng, 0.15, 0.92, -1.8, 0.46, 0.46, 1.75, 0xB02C20, { seg: 14, rx: Math.PI / 2 }));
  for (const tz of [-3.4, -7.2]) {
    for (const sx of [-5.2, 8.6]) {
      box(ng, sx, 0.36, tz, 1.25, 0.72, 1.25, 0xB8543E, { cast: false });
      tree(ng, sx, tz, { leaf: 0xEEB8C5, blossom: 0xF8D5DF, r: 1.45, h: 1.7 });
    }
  }
  // ③ 广场北端（lz = -10.8，中心偏东 lx = +2.6 彻底避开音乐厅与西矮围墙！）：三开间灰色民国拱形牌坊 + 正前方三阶平台孔子像！
  const archG = new THREE.Group(); archG.position.set(2.6, 0, -10.8);
  for (const [px, ph] of [[-7.4, 6.2], [-3.0, 8.4], [3.0, 8.4], [7.4, 6.2]]) newGateLowProxies.push(box(archG, px, ph / 2, 0, 1.2, ph, 1.55, 0, { mat: st }));
  newGateLowProxies.push(box(archG, 0, 7.8, 0, 7.6, 2.1, 1.7, 0, { mat: st }));
  newGateLowProxies.push(box(archG, 0, 9.25, 0, 5.4, 0.9, 1.75, 0, { mat: dk }));
  addSnowBox(archG, 0, 9.81, 0, 5.56, 0.24, 1.88);
  addSnowBox(archG, 0, 8.96, 0, 7.72, 0.22, 1.82);
  const mArch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.28, 8, 20, Math.PI), dk); mArch.position.set(0, 3.8, 0); archG.add(mArch);
  newGateLowProxies.push(mArch);
  for (const sx of [-5.2, 5.2]) {
    newGateLowProxies.push(box(archG, sx, 5.8, 0, 4.4, 1.35, 1.5, 0, { mat: st }));
    addSnowBox(archG, sx, 6.58, 0, 4.54, 0.22, 1.62);
    const sArch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.20, 8, 16, Math.PI), dk); sArch.position.set(sx, 3.3, 0); archG.add(sArch);
    newGateLowProxies.push(sArch);
  }
  const pF = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshStandardMaterial({ map: makeSignTex(['成 都 盐 外'], { bg: '#EFEBE2', fg: '#23201C' }) }));
  pF.position.set(0, 7.8, 0.88); archG.add(pF);
  const pB = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.05), new THREE.MeshStandardMaterial({ map: makeSignTex(['厚 德 载 物'], { bg: '#EFEBE2', fg: '#23201C' }) }));
  pB.position.set(0, 7.8, -0.88); pB.rotation.y = Math.PI; archG.add(pB);
  // 孔子像稳立在牌坊正前方（南侧 lz=+3.2）三阶方台与四角矮树花池中央（1:1 航拍 `v1_06s.jpg`！）
  newGateLowProxies.push(box(archG, 0, 0.24, 3.2, 5.8, 0.48, 3.6, 0x8F8B84));
  addSolidStairs(archG, { x: 0, z: 5.0, baseY: 0, width: 5.8, steps: 3, totalH: 0.48, depth: 0.95, dirZ: 1, color: 0x9C9890 });
  newGateLowProxies.push(box(archG, 0, 1.24, 3.2, 1.85, 1.52, 1.55, 0xA85848));
  newGateLowProxies.push(cyl(archG, 0, 3.35, 3.2, 0.50, 0.72, 2.8, 0xD2C4B5, { seg: 12 }));
  newGateLowProxies.push(sphere(archG, 0, 5.05, 3.2, 0.42, 0xD6C8B9));
  for (const fx of [-2.4, 2.4]) for (const fz of [1.8, 4.4]) {
    newGateLowProxies.push(box(archG, fx, 0.56, fz, 0.85, 0.24, 0.85, 0x7A7772, { cast: false }));
    registerShrub(sphere(archG, fx, 1.08, fz, 0.46, 0x3D7A41, { cast: false }));
  }
  ng.add(archG);
  const gateNewGroup = new THREE.Group();
  gateNewGroup.add(ng);
  gateNewGroup.visible = false;
  campus.add(gateNewGroup);
  window.__gateNewGroup = gateNewGroup;
  buildingLOD.registerTarget('yw_gate_new', { lowProxies: newGateLowProxies, parentGroup: gateNewGroup, clickMeta: { title: '东南门 · 孔子广场', filter: F.gate } });
  registerClickable(ng, { title: '东南门 · 孔子广场', filter: F.gate, pinName: '东南门 · 孔子广场', pinPos: [20, 13.5, 118], pinColor: '#8C624A', priority: 10, tier: 1, era: 'gate_new' });

  // (a2) 今日盐外专属：行政楼 2023 翻新顶部大跨度浅灰彩钢拱顶礼堂结构（仅今日版可见，昔日老图书馆蓝底招牌原貌不动！）
  {
    const newRoofG = new THREE.Group(); newRoofG.position.set(36, 0.55, 42);
    const archShell = new THREE.Mesh(
      new THREE.CylinderGeometry(7.8, 7.8, 19.8, 24, 1, false, -Math.PI / 2, Math.PI),
      MAT(0x98A5B2, { roughness: 0.48, metalness: 0.28 })
    );
    archShell.rotation.x = Math.PI / 2;
    archShell.rotation.z = Math.PI / 2;
    archShell.scale.set(0.28, 1.0, 1.0);
    archShell.position.set(0, 12.15, 0);
    archShell.castShadow = true;
    newRoofG.add(archShell);
    addSnowMesh(newRoofG, new THREE.CylinderGeometry(7.98, 7.98, 19.96, 24, 1, false, -Math.PI * 0.49, Math.PI * 0.98), 0, 12.32, 0, { rx: Math.PI / 2, rz: Math.PI / 2, sx: 0.29, sy: 1.0, sz: 1.0 });
    eraNew.add(newRoofG);
  }

  // (b) 1:1 实拍 `lm_018.webp` & 2025 卫星图 `zoom_sunken_lib.jpg`：「下沉图书馆 + 层层向下宽大阶梯下沉广场」（西半 2 层现代木格栅主楼+标志绿植艺术墙 + 东北亮蓝顶半地下阅览厅 + 东南透明护栏/木箱花坛/宽大下沉楼梯广场与 YDJFS 立体白字！）
  const libG = new THREE.Group(); libG.position.set(-31, 0.55, -24);
  const sunkenLibLowProxies = [];
  addContactShadow(libG, -4.8, 0, 8.4, 28.4, 0.03);
  const slatMat = MAT(0x5E4332, { roughness: 0.78 });
  const glassRailMat = MAT(0xB8DAE8, { transparent: true, opacity: 0.46, roughness: 0.16 });
  const railSteelMat = MAT(0xDCE2E8, { metalness: 0.75, roughness: 0.25 });

  // ① 西半侧：2 层现代浅灰白 + 深棕垂直木格栅主楼（照 `lm_018.webp`！）
  sunkenLibLowProxies.push(box(libG, -4.8, 3.4, 0, 7.2, 6.8, 27.6, 0xEBE7DF)); // 主楼体
  sunkenLibLowProxies.push(box(libG, -4.5, 6.95, 0, 8.2, 0.36, 28.2, 0x9E9B95)); // 现代浅灰平屋顶大挑檐
  addSnowBox(libG, -4.5, 7.26, 0, 8.32, 0.28, 28.32);
  sunkenLibLowProxies.push(box(libG, -4.5, 3.55, 0, 8.0, 0.28, 28.0, 0xA6A39D)); // 二层外廊楼板挑檐
  // 一层落地玻璃大厅 + 二层长外廊通窗 + 南北两端补现代竖向落地窗（告别空白端墙！）
  sunkenLibLowProxies.push(box(libG, -1.15, 1.75, 0, 0.18, 3.1, 25.8, 0x263B4C, { matOpts: { roughness: 0.20, metalness: 0.25 } }));
  sunkenLibLowProxies.push(box(libG, -1.15, 5.15, 0, 0.18, 2.7, 25.8, 0x2D465A, { matOpts: { roughness: 0.20, metalness: 0.25 } }));
  for (const ez of [-13.84, 13.84]) {
    for (const ex of [-6.4, -3.4]) {
      sunkenLibLowProxies.push(box(libG, ex, 3.4, ez, 1.85, 5.4, 0.08, 0xDCD8CE, { cast: false }));
      sunkenLibLowProxies.push(box(libG, ex, 3.4, ez + (ez > 0 ? 0.04 : -0.04), 1.65, 5.1, 0.04, 0x3A5E7A, { cast: false }));
    }
  }
  // 东立面标志性一排排「深棕垂直木格栅遮阳条」（照 `lm_018.webp` 外立面灵魂特征！）
  for (let gz = -12.4; gz <= 12.4; gz += 3.6) {
    for (let k = -1; k <= 1; k++) {
      sunkenLibLowProxies.push(box(libG, -0.58, 5.2, gz + k * 0.28, 0.14, 3.1, 0.11, 0, { mat: slatMat }));
    }
    if (gz > 2.5 || gz < -6.5) {
      for (let k = -1; k <= 1; k++) {
        sunkenLibLowProxies.push(box(libG, -0.58, 1.8, gz + k * 0.28, 0.14, 3.2, 0.11, 0, { mat: slatMat }));
      }
    }
  }
  // 一层正面标志性「几何拼色翠绿植艺墙」（照 `lm_018.webp` 中右那面超醒目绿色几何植物墙！）
  sunkenLibLowProxies.push(box(libG, -0.82, 1.80, -1.8, 0.22, 3.05, 7.6, 0x3D8A42));
  sunkenLibLowProxies.push(box(libG, -0.68, 1.80, -3.4, 0.10, 2.6, 2.4, 0x5BA852, { rz: 0.25, cast: false }));
  const greenSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshStandardMaterial({ map: makeSignTex(['关爱若盐', '适融有道'], { bg: '#F7F5EE', fg: '#4D6B4A', cw: 256, ch: 224, font: 'bold 42px "Songti SC", serif' }) }));
  greenSign.position.set(-0.64, 1.9, -1.6); greenSign.rotation.y = Math.PI / 2; libG.add(greenSign);
  // 二层开放长外廊透明玻璃护栏 + 银色扶手
  box(libG, -0.62, 4.18, 0, 0.08, 0.95, 27.2, 0, { mat: glassRailMat, cast: false });
  box(libG, -0.62, 4.68, 0, 0.10, 0.07, 27.4, 0, { mat: railSteelMat, cast: false });

  // ② 东北半块：2025 卫星图 `zoom_sunken_lib.jpg` 标志性「亮蓝色矩形平顶半地下阅览厅」（四条镂空窄白铝框边，中间清透蓝顶全露！）
  // v96 升级：半透明玻璃墙内补齐实体暖木书架、彩色书脊、原木阅读长桌与傍晚/雨夜暖光阅读灯带（0 新增纹理，不入 lowProxies，切 GLB 依然完整可见！）
  box(libG, 3.6, 1.25, -5.8, 8.2, 2.5, 14.6, 0x628FA8, { matOpts: { transparent: true, opacity: 0.44, roughness: 0.16, depthWrite: false } });
  {
    const libWoodMat = MAT(0x8D6442, { roughness: 0.78 });
    const libDeskMat = MAT(0xC8A77E, { roughness: 0.72 });
    const libWarmLampMat = MAT(0xFFF3D4, { emissive: 0xFFCA76, emissiveIntensity: 0.55, roughness: 0.30 });
    libWarmLampMat.userData = { ...(libWarmLampMat.userData || {}), minEmissive: 0.55 };
    lampMats.push(libWarmLampMat);
    // 阅览厅内暖浅米地面与 3 列暖木书架（含彩书脊色带，透过蓝玻清晰看到书香纵深）
    box(libG, 3.6, 0.06, -5.8, 7.8, 0.10, 14.0, 0xDFD5C3, { cast: false });
    const bookColors = [0x9C4234, 0x3A678A, 0x4E7C52, 0xC6933E, 0x6C567B];
    for (let si = 0; si < 3; si++) {
      const sz = -10.4 + si * 4.4;
      box(libG, 1.5, 1.05, sz, 2.4, 1.95, 0.42, 0, { mat: libWoodMat, cast: false });
      for (let lv = 0; lv < 3; lv++) {
        box(libG, 1.5, 0.48 + lv * 0.52, sz, 2.18, 0.24, 0.45, bookColors[(si + lv) % bookColors.length], { cast: false });
      }
      v96SunkenSmokeAudit.shelves++;
    }
    // 靠东玻璃长条原木阅读桌 + 小台灯 + 顶部柔和阅读灯条（傍晚亮起满厅暖意）
    for (const tz of [-8.4, -3.2]) {
      box(libG, 5.4, 0.76, tz, 1.25, 0.07, 3.4, 0, { mat: libDeskMat, cast: false });
      box(libG, 5.4, 0.38, tz - 1.35, 1.0, 0.72, 0.08, 0, { mat: libWoodMat, cast: false });
      box(libG, 5.4, 0.38, tz + 1.35, 1.0, 0.72, 0.08, 0, { mat: libWoodMat, cast: false });
      box(libG, 5.4, 0.96, tz, 0.24, 0.14, 0.56, 0, { mat: libWarmLampMat, cast: false });
      v96SunkenSmokeAudit.tables++;
      v96SunkenSmokeAudit.warmLights++;
    }
    box(libG, 3.6, 2.38, -5.8, 4.6, 0.08, 11.4, 0, { mat: libWarmLampMat, cast: false });
    v96SunkenSmokeAudit.warmLights++;
  }
  sunkenLibLowProxies.push(box(libG, 3.6, 2.68, -5.8, 8.8, 0.36, 15.2, 0x3D6BA8)); // 卫星图标志性纯湖蓝矩形屋顶！
  addSnowBox(libG, 3.6, 2.98, -5.8, 8.92, 0.26, 15.32);
  sunkenLibLowProxies.push(box(libG, 3.6, 2.90, -13.3, 8.9, 0.12, 0.24, 0xE4E8EC, { cast: false }));
  sunkenLibLowProxies.push(box(libG, 3.6, 2.90,   1.7, 8.9, 0.12, 0.24, 0xE4E8EC, { cast: false }));
  sunkenLibLowProxies.push(box(libG, -0.75, 2.90, -5.8, 0.24, 0.12, 15.2, 0xE4E8EC, { cast: false }));
  sunkenLibLowProxies.push(box(libG,  7.95, 2.90, -5.8, 0.24, 0.12, 15.2, 0xE4E8EC, { cast: false }));

  // ③ 东南半块：真正「从地面一层层走下去的宽大阶梯下沉广场」（照 `lm_018.webp` & `zoom_sunken_lib.jpg`！）
  // 下沉庭院深色负一层地面基座（用深灰下沉阴影面与四周挡土墙营造清晰“凹下去一层”的视觉立体深度！）
  box(libG, 3.6, 0.04, 7.6, 8.6, 0.08, 11.4, 0x5D6369, { cast: false }); // 负一层下沉中庭深色底坪
  // 东侧与南侧地面高台外沿挡土墙 + 宽敞顶沿步道
  box(libG, 8.15, 0.72, 7.6, 1.2, 1.44, 12.2, 0xDDD6C8);  // 东侧地面高台边道
  box(libG, 3.6,  0.72, 13.4, 9.8, 1.44, 1.2, 0xDDD6C8);  // 南侧地面高台边道
  // 从南侧地面步道一层层向北走下去的「6 级超宽浅灰白下沉大阶梯 + 阶梯坐台」（核心下沉楼梯！）
  for (let s = 0; s < 6; s++) {
    const sy = 1.32 - s * 0.21;
    const sz = 12.2 - s * 0.96;
    box(libG, 3.5, sy / 2, sz, 7.8, sy, 0.94, s % 2 ? 0xEAE4DA : 0xDCD5C8);
    // v92 第二品质样板：阶梯防滑深灰压条与木箱基座柔影（0 新增纹理）
    box(libG, 3.5, sy + 0.012, sz - 0.43, 7.72, 0.018, 0.055, 0x6F7378, { cast: false });
    v92SecondDemoAudit.sunkenDetails += 1;
    // 每隔两级宽坐台表面镶一条暖原木休憩坐板（1:1 `lm_018.webp` 左下阶梯坐台！）
    if (s === 1 || s === 3) box(libG, 2.8, sy + 0.03, sz, 5.2, 0.05, 0.42, 0x9C7552, { cast: false });
  }
  // 下沉广场与西侧蓝色文化长廊衔接过渡微坡条与接触阴影
  addContactShadow(libG, 3.6, 7.6, 9.2, 12.0, 0.025);
  box(libG, 3.6, 1.445, 13.95, 9.6, 0.022, 0.26, 0xCFC7B8, { cast: false });
  v92SecondDemoAudit.sunkenDetails += 2;
  // 阶梯东侧无障碍斜坡/扶手栏杆
  box(libG, 7.1, 0.95, 9.6, 0.08, 0.08, 5.8, 0, { mat: railSteelMat, rx: 0.22, cast: false });
  // 地面外沿一圈「透明玻璃不锈钢围栏 + 暖深棕木箱花坛」（1:1 `lm_018.webp` 前景标志元素！）
  box(libG, 8.55, 1.90, 0.5, 0.08, 0.96, 26.8, 0, { mat: glassRailMat, cast: false });
  box(libG, 8.55, 2.40, 0.5, 0.10, 0.07, 27.0, 0, { mat: railSteelMat, cast: false });
  for (let rz = -12.0; rz <= 13.0; rz += 3.2) {
    cyl(libG, 8.55, 1.92, rz, 0.035, 0.035, 1.0, 0, { mat: railSteelMat, seg: 6, cast: false });
  }
  for (let pz = -10.5; pz <= 11.5; pz += 4.4) {
    box(libG, 8.76, 0.98, pz, 0.54, 0.72, 1.60, 0x7A4E2E); // 暖深棕防腐木箱花坛（紧贴玻璃栏杆留足东马路空间！）
    registerShrub(sphere(libG, 8.76, 1.44, pz, 0.36, 0x3D7A42, { sy: 0.62, sz: 1.40, cast: false }));
  }
  // 阶梯广场边缘白色立体标志大字雕塑「YDJFS」（1:1 `lm_018.webp` 左侧灵魂地标！）
  const ydjfsSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.15), new THREE.MeshStandardMaterial({ map: makeSignTex(['Y D J F S'], { bg: '#EAE6DE', fg: '#FFFFFF', cw: 512, ch: 160, font: 'bold 92px "PingFang SC", sans-serif' }), transparent: true }));
  ydjfsSign.position.set(1.2, 1.75, 11.6); ydjfsSign.rotation.y = Math.PI / 2; libG.add(ydjfsSign);
  for (let li = 0; li < 5; li++) {
    box(libG, 0.9, 1.68, 10.2 + li * 0.68, 0.24, 0.85, 0.44, 0xFAF8F3);
  }
  // 1:1 2023 4K 航拍 `v1_42s.jpg`/`v2_18s.jpg` 实景彩蛋：下沉图书馆东南角路边的经典「红色英式复古电话亭」！
  {
    const pbG = new THREE.Group(); pbG.position.set(6.91, 1.415, 13.4);
    box(pbG, 0, 1.25, 0, 1.05, 2.45, 1.05, 0xC42B23);
    box(pbG, 0, 1.32, 0, 1.09, 1.42, 0.72, 0xE6EFF5, { cast: false });
    box(pbG, 0, 1.32, 0, 0.72, 1.42, 1.09, 0xE6EFF5, { cast: false });
    box(pbG, 0, 1.32, 0, 1.11, 0.08, 0.74, 0xC42B23, { cast: false });
    box(pbG, 0, 2.58, 0, 1.15, 0.24, 1.15, 0xA82019);
    sphere(pbG, 0, 2.78, 0, 0.42, 0xC42B23, { sy: 0.48, cast: false });
    addSnowMesh(pbG, new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 2.84, 0, { sy: 0.52 });
    libG.add(pbG);
  }
  // v96 下沉广场阅读烟火气：原木休闲阅读圆桌、盆栽绿植、4 盏落地暖光草坪灯柱 + 3 位在阶梯原木坐台捧书阅读/交流的盐外同学（雨天/周六自动避雨隐去）
  {
    const plazaLampGlow = MAT(0xFFF0C6, { emissive: 0xFFC56B, emissiveIntensity: 0.22, roughness: 0.32 });
    lampMats.push(plazaLampGlow);
    // 下沉负一层中庭 2 组原木阅读小圆桌 + 坐凳（落于深灰中庭底坪 y=0.08，绝对不阻东马路与 6 级大阶梯）
    for (const [tx, tz] of [[1.9, 4.2], [5.4, 4.5]]) {
      cyl(libG, tx, 0.42, tz, 0.07, 0.11, 0.68, 0x4C5258, { seg: 8, cast: false });
      cyl(libG, tx, 0.78, tz, 0.58, 0.58, 0.06, 0xBC966D, { seg: 12, cast: false });
      // 桌面摊开的书本与淡绿保温杯
      box(libG, tx - 0.14, 0.83, tz + 0.05, 0.28, 0.028, 0.20, 0xFAF6EC, { ry: 0.25, cast: false });
      cyl(libG, tx + 0.22, 0.89, tz - 0.10, 0.045, 0.045, 0.16, 0x5D9C8C, { seg: 8, cast: false });
      for (const sx of [-0.74, 0.74]) {
        cyl(libG, tx + sx, 0.25, tz, 0.22, 0.20, 0.42, 0x9C7552, { seg: 8, cast: false });
      }
      v96SunkenSmokeAudit.tables++;
    }
    // 阶梯两侧 4 盆陶瓷盆栽与 4 盏现代低矮草坪暖光柱灯（夜晚在下沉广场泛起温柔暖光）
    for (const [px, py, pz] of [[0.45, 1.44, 12.6], [7.55, 1.44, 12.4], [7.55, 1.44, 6.2], [0.55, 0.08, 2.7]]) {
      cyl(libG, px, py + 0.22, pz, 0.22, 0.17, 0.44, 0xD8D0C2, { seg: 8, cast: false });
      sphere(libG, px, py + 0.62, pz, 0.30, 0x3E7B45, { sy: 1.15, cast: false });
      v96SunkenSmokeAudit.planters++;
    }
    for (const [lx, ly, lz] of [[7.72, 1.44, 10.6], [7.72, 1.44, 4.2], [1.15, 1.44, 13.0], [3.6, 0.08, 2.25]]) {
      box(libG, lx, ly + 0.34, lz, 0.12, 0.68, 0.12, 0x454D54, { cast: false });
      box(libG, lx, ly + 0.62, lz, 0.15, 0.16, 0.15, 0, { mat: plazaLampGlow, cast: false });
      v96SunkenSmokeAudit.warmLights++;
    }
    // 3 位坐在 6 级下沉阶梯原木坐台上捧书自习的盐外学生（纯共享低面几何 0 新增纹理，随 eraNew 互斥、雨天/周六自动退场）
    sunkenReadersGroup = new THREE.Group();
    sunkenReadersGroup.name = 'v96SunkenReaders';
    const readerSpecs = [
      { x: 1.85, y: 1.14, z: 11.24, ry: Math.PI, hair: 0x241B17, book: 0x3A6C8E, isGirl: true },
      { x: 2.95, y: 1.14, z: 11.24, ry: Math.PI - 0.18, hair: 0x2C211C, book: 0xC66E4E, isGirl: false },
      { x: 4.10, y: 0.72, z: 9.32,  ry: Math.PI + 0.12, hair: 0x3B281E, book: 0x4F8A62, isGirl: true },
    ];
    for (const rd of readerSpecs) {
      const rg = new THREE.Group();
      rg.position.set(rd.x, rd.y, rd.z);
      rg.rotation.y = rd.ry;
      // 坐姿校裤/百褶裙 + 蓝白校服上身 + 头与发 + 捧在手里的摊开书本
      box(rg, 0, 0.12, 0.16, 0.32, 0.18, 0.36, 0x25344A, { cast: false });
      box(rg, 0, 0.44, 0.0, 0.34, 0.44, 0.22, 0xF5F3EC, { cast: false });
      box(rg, 0, 0.56, 0.0, 0.36, 0.12, 0.24, 0x23477C, { cast: false }); // 盐外校服蓝肩领
      sphere(rg, 0, 0.79, 0.02, 0.135, 0xF2C7A2, { cast: false });
      sphere(rg, 0, 0.84, -0.02, 0.145, rd.hair, { sy: 0.86, cast: false });
      if (rd.isGirl) box(rg, 0, 0.68, -0.10, 0.22, 0.24, 0.08, rd.hair, { cast: false });
      // 双臂微前伸捧开书本
      box(rg, -0.19, 0.42, 0.16, 0.08, 0.09, 0.28, 0xF5F3EC, { cast: false });
      box(rg,  0.19, 0.42, 0.16, 0.08, 0.09, 0.28, 0xF5F3EC, { cast: false });
      box(rg, 0, 0.43, 0.31, 0.30, 0.03, 0.22, rd.book, { rx: 0.38, cast: false });
      box(rg, 0, 0.45, 0.30, 0.27, 0.02, 0.19, 0xFFFDF6, { rx: 0.38, cast: false });
      sunkenReadersGroup.add(rg);
      v96SunkenSmokeAudit.readers++;
    }
    libG.add(sunkenReadersGroup);
  }
  eraNew.add(libG);
  buildingLOD.registerTarget('yw_sunken_lib', { lowProxies: sunkenLibLowProxies, clickMeta: { title: '下沉图书馆 · 下沉阶梯广场', filter: F.library } });
  registerClickable(libG, { title: '下沉图书馆 · 下沉阶梯广场', filter: F.library, pinName: '下沉图书馆', pinPos: [-31, 9.6, -24], pinColor: '#2F87A8', priority: 10, tier: 1, era: 'new' });

  // (b2) 1:1 卫星图 `zoom_shop_vs_plan.jpg` 右侧实锤：今日版下沉图书馆正北为方正灰褐水泥平顶「后勤服务部」（补门雨棚、真玻璃门与标牌！）
  const fuxiaoNewLowProxies = [];
  const lifeG = makeBlock(eraNew, { x: -34.0, z: -42.4, w: 13.0, h: 4.8, d: 5.8, floors: 1, cols: 6, endCols: 3, wall: '#EDE8DE', win: '#6D8BA0', kind: 'teaching', roofColor: 0x7C7770 });
  fuxiaoNewLowProxies.push(lifeG.userData.lowProxy);
  fuxiaoNewLowProxies.push(box(eraNew, -34.0, 3.35, -46.0, 4.2, 0.20, 1.4, 0xDFD7C8));
  const lifeSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.62), new THREE.MeshStandardMaterial({ map: makeSignTex(['后 勤 服 务 部'], { bg: '#3E5E6A', fg: '#FAF6EE', cw: 384, ch: 96, font: 'bold 46px "PingFang SC", sans-serif' }) }));
  lifeSign.position.set(-34.0, 3.92, -45.38); lifeSign.rotation.y = Math.PI; eraNew.add(lifeSign);
  registerClickable(lifeG, { title: '后勤配套房（原小卖部位置）', filter: F.canteen, pinName: '后勤配套房', pinPos: [-34.0, 7.2, -42.4], pinColor: '#7B7468', priority: 5, tier: 2, era: 'new' });

  // (c) 今日翻新标识：小学部东侧「蓝色连续圆拱文化长廊（欧式长廊）」顺势北延至小学北端（z=-8.8..36.2），无缝衔接西林荫道与下沉馆→食堂主通道！
  const blueArchG = new THREE.Group();
  // 北入口与图书馆西侧步道按墙面留缝铺装，衔接后勤部北侧横道。
  for (const [x,z,w,d] of [[-31.52,-9.385,18.78,1.03],[-40.26,-24.12,1.3,28.44],[-40.91,-38.8,2.60,0.92],[-41.57,-43.6,1.28,8.68],[-32.38,-47.46,17.1,0.96]]) {
    box(eraNew,x,0.579,z,w,0.08,d,0xD3C9B5,{cast:false});
  }
  const blueLow = corridorProxy(blueArchG, 'yw_corr_blue_new', '蓝色文化长廊', F.lm('campus'));
  const bArchMat = MAT(0x2B72A8, { roughness: 0.72 });
  const bays = [-8.6,-3.5,1.75,4.375,9.625,14.875,20.125,25.375,30.625,36.2];
  for (const [i,z] of bays.entries()) {
    box(blueLow,-23.8,1.68,z,0.32,2.2,0.32,0,{mat:bArchMat});
    box(blueLow,-23.38,2.75,z,1.22,0.26,0.4,0,{mat:bArchMat});
    if (!i) continue;
    const span=z-bays[i-1];
    const a = new THREE.Mesh(new THREE.TorusGeometry(1,0.09,6,14,Math.PI), bArchMat);
    a.scale.set(span/2,1.78,1.54);
    a.rotation.y=Math.PI/2; a.position.set(-22.99,2.85,z-span/2); blueLow.add(a);
  }
  box(blueLow,-22.43,4.88,13.8,1.53,0.42,45.4,0x2B72A8);
  addSnowBox(blueArchG,-22.43,5.21,13.8,1.53,0.24,45.4);
  const topSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshStandardMaterial({ map: makeSignTex(['关怀心灵 · 关注个性'], { bg: '#21619A', fg: '#FFFFFF', cw: 768, ch: 128, font: 'bold 54px "PingFang SC", sans-serif' }) }));
  topSign.position.set(-24.2, 13.2, 16); topSign.rotation.y = Math.PI / 2; blueArchG.add(topSign);
  eraNew.add(blueArchG);
  registerClickable(blueArchG, { title: '蓝色文化长廊', filter: F.lm('campus'), pinName: '蓝拱文化廊', pinPos: [-23.8, 7.2, 16], pinColor: '#2B72A8', priority: 5, tier: 2, era: 'new' });

  // (d) 1:1 2023 4K 航拍 `v2_24s.jpg`：今日版篮球场北端三段式灰白教学楼群 + 中段正南「盐外附小」牌匾（仅今日版可见，昔日美乐幼儿园丝毫不动！）
  const pnG = new THREE.Group();
  const pnWestG = makeBlock(pnG, { x: -4.8, z: -66.5, w: 9.2, h: 10.8, d: 10.2, floors: 3, cols: 5, wall: '#EDEBE6', win: '#6D8AA0', kind: 'teaching', roofColor: 0x6F7276 });
  const pnMidG  = makeBlock(pnG, { x:  4.2, z: -67.8, w: 8.6, h: 12.2, d: 10.8, floors: 4, cols: 4, wall: '#EAE8E2', win: '#6D8AA0', kind: 'teaching', roofColor: 0x686B70 });
  const pnEastG = makeBlock(pnG, { x: 14.5, z: -68.5, w: 11.8, h: 11.2, d: 10.4, floors: 3, cols: 6, wall: '#EDEBE6', win: '#6D8AA0', kind: 'teaching', roofColor: 0x6F7276 });
  fuxiaoNewLowProxies.push(pnWestG.userData.lowProxy, pnMidG.userData.lowProxy, pnEastG.userData.lowProxy);
  // 中段「盐外附小」深蓝门牌（照 `v2_24s.jpg`）
  fuxiaoNewLowProxies.push(box(pnG, 4.2, 3.6, -61.8, 5.2, 0.36, 1.6, 0xDCD8D0));
  addSnowBox(pnG, 4.2, 3.89, -61.8, 5.32, 0.22, 1.72);
  const fuxiaoSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.88), new THREE.MeshStandardMaterial({ map: makeSignTex(['盐 外 附 小'], { bg: '#214A78', fg: '#FFFFFF', cw: 512, ch: 112, font: 'bold 54px "Songti SC", serif' }) }));
  fuxiaoSign.position.set(4.2, 4.35, -62.25); pnG.add(fuxiaoSign);
  eraNew.add(pnG);
  buildingLOD.registerTarget('yw_fuxiao_new', { lowProxies: fuxiaoNewLowProxies, clickMeta: { title: '盐外附小 · 小学部北楼', filter: F.primary } });
  registerClickable(pnG, { title: '盐外附小 · 小学部北楼', filter: F.primary, pinName: '盐外附小', pinPos: [5, 16.5, -68], pinColor: '#B87D3B', priority: 8, tier: 2, era: 'new' });
}

/* ---------- [8] 门内精简 2 辆黄校车 + 校门外东南斜向「成都双层机场高速高架桥」上下双层双向车流 ---------- */
const trafficCars = [];
function makeVehicle(parent, color, isBus = false) {
  const g = new THREE.Group(); parent.add(g);
  if (isBus) {
    box(g, 0, 1.4, 0, 6.4, 2.1, 2.2, 0xF2B830);
    box(g, 0, 1.95, 0, 6.1, 0.72, 2.26, 0x243444);
    box(g, 0, 2.48, 0, 5.9, 0.16, 2.05, 0xFAF6EE);
    for (const wx of [-2.0, 2.0]) for (const wz of [-1.1, 1.1]) cyl(g, wx, 0.52, wz, 0.52, 0.52, 0.26, 0x222226, { seg: 10, rx: Math.PI / 2 });
  } else {
    box(g, 0, 0.62, 0, 3.6, 0.85, 1.65, color);
    box(g, -0.15, 1.25, 0, 1.9, 0.65, 1.48, 0x243444);
    for (const wx of [-1.15, 1.15]) for (const wz of [-0.84, 0.84]) cyl(g, wx, 0.34, wz, 0.34, 0.34, 0.24, 0x222226, { seg: 10, rx: Math.PI / 2 });
  }
  const hm = new THREE.MeshStandardMaterial({ color: 0xFFF3C6, emissive: 0xFFD98A, emissiveIntensity: 0 });
  const tm = new THREE.MeshStandardMaterial({ color: 0x7A1C1C, emissive: 0xFF2B1C, emissiveIntensity: 0 });
  const fx = isBus ? 3.25 : 1.85;
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, isBus ? 1.85 : 1.3), hm); hl.position.set(fx, isBus ? 0.9 : 0.62, 0); g.add(hl);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, isBus ? 1.85 : 1.3), tm); tl.position.set(-fx, isBus ? 0.9 : 0.66, 0); g.add(tl);
  // 校车/社会车辆车身与车轮柔和接触阴影（低画质与雨天同步适配）
  const vSh = new THREE.Mesh(BENCH_SHADOW_GEO, VEHICLE_SHADOW_MAT);
  vSh.position.set(0, 0.065, 0);
  vSh.scale.set(isBus ? 6.65 : 3.85, 1, isBus ? 2.48 : 1.86);
  g.add(vSh);
  return { g, hm, tm };
}

// 校门右侧专属「校车停靠泊位区」（已由门左彻底挪至门右，100% 远离「爱我盐道」景石、门房、樱花树与教职工停车场，零碰撞！）
box(campus, 36.2, 0.58, 115.6, 13.4, 0.06, 8.2, 0x7A7F85, { cast: false });
for (const lx of [29.7, 33.8, 37.8, 41.8]) box(campus, lx, 0.62, 115.6, 0.12, 0.02, 7.2, 0xF2EFE6, { cast: false });
// 2 辆整齐停靠在校门右侧专属泊位的经典黄校车（22:15 同步关灯）
for (const [bx, bz] of [[35.8, 115.6], [39.6, 115.6]]) {
  const { g, hm, tm } = makeVehicle(campus, 0xF2B830, true);
  g.position.set(bx, 0.55, bz); g.rotation.y = Math.PI / 2;
  busLightMats.push(hm, tm);
}
// 动态接送学生上下学的「通勤黄校车」（经门右通道进出、停靠门右第 1 校车泊位 [31.6, 115.6]，全程避开影壁、孔子像、石头与静态校车！）
const shuttleObj = makeVehicle(campus, 0xF2B830, true);
const shuttleBus = shuttleObj.g;
shuttleBus.position.set(31.6, 0.55, 115.6); shuttleBus.rotation.y = Math.PI / 2;
shuttleBus.visible = false;
const shuttleHM = shuttleObj.hm, shuttleTM = shuttleObj.tm;
const SHUTTLE_META_IN = buildPathMeta([[26.8, 142.0], [26.8, 124.8], [31.6, 118.2], [31.6, 115.6]]);
const SHUTTLE_META_OUT = buildPathMeta([[31.6, 115.6], [31.6, 118.6], [26.8, 124.8], [26.8, 142.0]]);

// 昔日美乐幼儿园专属「幼儿园接送小黄校车」（早上 07:36–08:24 送小萌娃入园、傍晚 17:56–18:38 接小萌娃放学，全程经国际部门口东主道直达美乐幼儿园门口！）
function makeKinderBus(parent) {
  const g = new THREE.Group(); parent.add(g);
  box(g, 0, 1.25, 0, 5.2, 1.85, 2.0, 0xF5BE2E);
  box(g, 0.1, 1.72, 0, 4.9, 0.64, 2.06, 0x26384A);
  box(g, 0, 2.22, 0, 4.7, 0.16, 1.86, 0xFAF6EE);
  box(g, 2.48, 0.92, 0, 0.45, 0.72, 1.85, 0xE6A722); // 标志性长鼻小校车车头
  // 车顶安全闪烁提示灯 + 车身侧牌「美乐幼儿园校车」
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xE84B35, emissive: 0xFF5A36, emissiveIntensity: 0.9 });
  cyl(g, 0.6, 2.42, 0, 0.16, 0.18, 0.24, 0xE84B35, { seg: 8, mat: beaconMat });
  const kbSignMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['美乐幼儿园校车'], { bg: '#F5BE2E', fg: '#23201C', cw: 512, ch: 96, font: 'bold 48px "PingFang SC", sans-serif' }) });
  for (const [sz, ry] of [[1.02, 0], [-1.02, Math.PI]]) {
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.52), kbSignMat);
    pl.position.set(-0.2, 0.98, sz); pl.rotation.y = ry; g.add(pl);
  }
  for (const wx of [-1.55, 1.55]) for (const wz of [-0.98, 0.98]) cyl(g, wx, 0.46, wz, 0.46, 0.46, 0.24, 0x222226, { seg: 10, rx: Math.PI / 2 });
  const hm = new THREE.MeshStandardMaterial({ color: 0xFFF3C6, emissive: 0xFFD98A, emissiveIntensity: 0.4 });
  const tm = new THREE.MeshStandardMaterial({ color: 0x7A1C1C, emissive: 0xFF2B1C, emissiveIntensity: 0.3 });
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 1.6), hm); hl.position.set(2.74, 0.88, 0); g.add(hl);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 1.6), tm); tl.position.set(-2.62, 0.88, 0); g.add(tl);
  return { g, hm, tm, beaconMat };
}
const kinderBusObj = makeKinderBus(eraOld);
const kinderBus = kinderBusObj.g;
kinderBus.visible = false;
const KINDER_PATH_IN = [
  [26.6, 139.0], [26.4, 125.0], [19.4, 114.0], [17.5, 95.0],
  [17.5, 61.5],  [20.4, 43.8],
  [21.6, 26.0],  [21.6, 12.0],  [21.6, -1.5],  [21.6, -37.8],
  [21.6, -58.8], [12.2, -58.8],
];
const KINDER_PATH_OUT = [...KINDER_PATH_IN].reverse();
function buildPathMeta(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return { pts, cum, total: cum[cum.length - 1] };
}
const KINDER_META_IN = buildPathMeta(KINDER_PATH_IN);
const KINDER_META_OUT = buildPathMeta(KINDER_PATH_OUT);
function samplePath(meta, u) {
  const target = clamp01(u) * meta.total;
  for (let i = 0; i < meta.pts.length - 1; i++) {
    if (target <= meta.cum[i + 1] || i === meta.pts.length - 2) {
      const segLen = Math.max(0.001, meta.cum[i + 1] - meta.cum[i]);
      const k = clamp01((target - meta.cum[i]) / segLen);
      const [x0, z0] = meta.pts[i], [x1, z1] = meta.pts[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      return { x: x0 + dx * k, z: z0 + dz * k, yaw: Math.atan2(-dz, dx), segIdx: i, segK: k };
    }
  }
  const p = meta.pts[meta.pts.length - 1];
  return { x: p[0], z: p[1], yaw: Math.PI, segIdx: meta.pts.length - 2, segK: 1 };
}

// 东南斜向双层机场高速高架桥（上下双层车流 + 桥墩避开校门出口 + 夜晚车灯与桥灯亮起）
{
  const ov = new THREE.Group();
  ov.position.set(14, 0, 148); ov.rotation.y = 0.34;
  box(ov, 0, 0.08, 0, 360, 0.16, 17, 0x62666B, { cast: false });
  for (let x = -168; x <= 168; x += 10) box(ov, x, 0.18, 0, 4.5, 0.04, 0.32, 0xEAE4D9, { cast: false });
  const deckY = 8.4;
  box(ov, 0, deckY, 2.8, 360, 1.35, 11.8, 0xB8B5AE);
  box(ov, 0, deckY + 0.72, 2.8, 360, 0.16, 10.8, 0x5B5F64, { cast: false });
  for (const dz of [-5.5, 5.5]) box(ov, 0, deckY + 1.3, 2.8 + dz, 360, 0.9, 0.38, 0xC6C2B9, { cast: false });
  for (let x = -168; x <= 168; x += 10) box(ov, x, deckY + 0.84, 2.8, 4.5, 0.04, 0.35, 0xE6B954, { cast: false });
  for (const px of [-144, -110, -76, -42, -8, 46, 80, 114, 148]) {
    cyl(ov, px, deckY / 2 - 0.2, 2.8, 1.15, 1.45, deckY - 0.5, 0xB5B1AA, { seg: 12 });
    box(ov, px, deckY - 0.9, 2.8, 2.6, 0.9, 9.8, 0xABA7A0);
  }
  // 高架桥上层中央一排「双头 T 型高架桥路灯」（夜晚同步点亮，还原 v10 机场高速夜景！）
  for (let lx = -140; lx <= 140; lx += 28) {
    cyl(ov, lx, deckY + 2.8, 2.8, 0.09, 0.12, 4.2, 0x90959C, { seg: 6 });
    box(ov, lx, deckY + 4.85, 2.8, 0.14, 0.12, 2.4, 0x90959C, { cast: false });
    const hlm = new THREE.MeshStandardMaterial({ color: 0xFFF4D6, emissive: 0xFFD98A, emissiveIntensity: 0 });
    lampMats.push(hlm);
    for (const sz of [-1.15, 1.15]) box(ov, lx, deckY + 4.78, 2.8 + sz, 0.34, 0.14, 0.55, 0xFFF4D6, { mat: hlm, cast: false });
  }
  // 下层地面「机场路」路面标识 + 校门侧人行道安全金属护栏（避开校门出入口！）
  const roadLabel = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.2), new THREE.MeshStandardMaterial({ map: makeSignTex(['机 场 路'], { bg: '#62666B', fg: '#E6E1D6', cw: 512, ch: 160, font: 'bold 64px "PingFang SC", sans-serif' }), roughness: 0.95 }));
  roadLabel.rotation.x = -Math.PI / 2; roadLabel.position.set(-22, 0.19, 6.2); ov.add(roadLabel);
  for (const [rx1, rx2] of [[-130, -14], [38, 130]]) {
    const rlen = rx2 - rx1, rcx = (rx1 + rx2) / 2;
    box(ov, rcx, 0.98, -8.3, rlen, 0.08, 0.08, 0xE6E4DE, { cast: false });
    box(ov, rcx, 0.56, -8.3, rlen, 0.06, 0.06, 0xE6E4DE, { cast: false });
    for (let px = rx1; px <= rx2; px += 4.0) cyl(ov, px, 0.55, -8.3, 0.05, 0.05, 0.95, 0x7A828C, { seg: 6, cast: false });
  }
  const cCols = [0xEFEFEF, 0x456384, 0xB84A39, 0x35383D, 0xC9B48B, 0x6D8C78];
  const lanes = [
    { y: deckY + 0.82, z: -0.9, dir: 1, sp: 24, n: 7, bus: false },
    { y: deckY + 0.82, z: 6.4,  dir: -1, sp: 26, n: 7, bus: false },
    { y: 0.18,         z: -4.2, dir: 1, sp: 14, n: 5, bus: true },
    { y: 0.18,         z: 4.4,  dir: -1, sp: 13, n: 5, bus: false },
  ];
  lanes.forEach((ln, li) => {
    for (let i = 0; i < ln.n; i++) {
      const isBus = ln.bus && i === 0;
      const { g, hm, tm } = makeVehicle(ov, cCols[(li * 3 + i) % cCols.length], isBus);
      carHeadMats.push(hm); carTailMats.push(tm);
      g.position.set(-168 + ((i * 52 + li * 27) % 336), ln.y, ln.z);
      if (ln.dir < 0) g.rotation.y = Math.PI;
      trafficCars.push({ g, dir: ln.dir, speed: ln.sp + (i % 3) * 2 });
    }
  });
  world.add(ov);
}

// 周五下午放学接娃 & 周日下午返校送娃：校门外露天广场与辅道家长私家车车队（6 辆门外两侧停靠双闪私家车 + 4 辆动态进出循环接送私家车 + 4 位门外等候家长，100% 露在高架桥外侧全视野零遮挡！）
const parentDropG = new THREE.Group();
parentDropG.position.set(20, 0.55, 131.8);
parentDropG.rotation.y = 0.22;
campus.add(parentDropG);

const parentParkedCars = [];
const parentMovingCars = [];
const parentWaiters = [];
const parentHazardMats = [];
function makeParentCar(color, isSuv = false) {
  const g = new THREE.Group();
  const bodyH = isSuv ? 0.98 : 0.82;
  const cabH = isSuv ? 0.72 : 0.62;
  const cabL = isSuv ? 2.45 : 1.90;
  box(g, 0, 0.34 + bodyH / 2, 0, 3.8, bodyH, 1.72, color);
  box(g, isSuv ? -0.22 : -0.15, 0.34 + bodyH + cabH / 2 - 0.04, 0, cabL, cabH, 1.54, 0x263544);
  for (const wx of [-1.18, 1.18]) for (const wz of [-0.86, 0.86]) {
    cyl(g, wx, 0.34, wz, 0.34, 0.34, 0.24, 0x202226, { seg: 10, rx: Math.PI / 2 });
  }
  const hm = new THREE.MeshStandardMaterial({ color: 0xFFF3C6, emissive: 0xFFD98A, emissiveIntensity: 0.45 });
  const tm = new THREE.MeshStandardMaterial({ color: 0x8A1C1C, emissive: 0xFF2B1C, emissiveIntensity: 0.45 });
  const hz = new THREE.MeshStandardMaterial({ color: 0xFFB830, emissive: 0xFFAE1A, emissiveIntensity: 0 });
  parentHazardMats.push(hz);
  box(g,  1.92, 0.66, 0, 0.12, 0.26, 1.32, 0, { mat: hm, cast: false });
  box(g, -1.92, 0.68, 0, 0.12, 0.26, 1.32, 0, { mat: tm, cast: false });
  // 车头车尾左右四颗闪烁暖黄双闪警示灯！
  for (const hx of [-1.92, 1.92]) for (const hsz of [-0.66, 0.66]) {
    box(g, hx, 0.66, hsz, 0.16, 0.20, 0.22, 0, { mat: hz, cast: false });
  }
  parentDropG.add(g);
  return { g, hm, tm, hz };
}
// 6 辆停靠在校门外左右露天广场边接送娃的家长私家车（正中留出 13 米宽大门道，完全在高架桥北侧露天可见！）
[
  { x: -21.0, z: 0.6, col: 0xF2F1EC, suv: true,  sunGroup: 0 },
  { x: -14.8, z: 0.6, col: 0x2B333E, suv: false, sunGroup: 1 },
  { x:  -8.8, z: 0.6, col: 0xC8CDD4, suv: true,  sunGroup: 0 },
  { x:   8.5, z: 0.6, col: 0x3D5B7E, suv: false, sunGroup: 1 },
  { x:  14.8, z: 0.6, col: 0x9C3E38, suv: true,  sunGroup: 0 },
  { x:  21.0, z: 0.6, col: 0xC9B48B, suv: false, sunGroup: 1 },
].forEach((cfg) => {
  const c = makeParentCar(cfg.col, cfg.suv);
  c.g.position.set(cfg.x, 0, cfg.z);
  c.g.visible = false;
  parentParkedCars.push({ ...c, ...cfg });
});
// 4 辆动态循环驶近校门停靠接送再驶离的家长私家车（沿门外全露天辅道缓缓进出停靠亮双闪！）
[
  { stopX: -10.5, z: 3.6, col: 0xF5F4F0, suv: false, phase: 0.00, dur: 22 },
  { stopX:   5.8, z: 3.6, col: 0x3A4E66, suv: true,  phase: 0.28, dur: 24 },
  { stopX:  11.8, z: 3.6, col: 0x262930, suv: true,  phase: 0.56, dur: 21 },
  { stopX:  -5.2, z: 3.6, col: 0xD2D6DC, suv: false, phase: 0.80, dur: 25 },
].forEach((cfg) => {
  const c = makeParentCar(cfg.col, cfg.suv);
  c.g.visible = false;
  parentMovingCars.push({ ...c, ...cfg });
});
// 4 位站在门外私家车旁挥手迎娃/送娃的家长小人（面向校门，随周五放学与周日下午返校出现！）
for (const [pi, [px, pz, col]] of [[-9.4, -0.9, 0x4A5868], [-15.2, -0.9, 0x8C584C], [9.2, -0.9, 0x3B594E], [15.4, -0.9, 0x62546B]].entries()) {
  const pg = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.68, 4, 8), MAT(col));
  coat.position.y = 0.84; coat.castShadow = true; pg.add(coat);
  sphere(pg, 0, 1.60, 0, 0.26, 0xF2CCA6);
  sphere(pg, 0, 1.68, -0.04, 0.27, 0x241E1A);
  pg.position.set(px, 0, pz); pg.rotation.y = Math.PI;
  pg.visible = false;
  parentDropG.add(pg);
  parentWaiters.push({ g: pg, idx: pi });
}

/* ---------- [9] 灵魂绿化林荫道（西侧进门左手边从校门广场一路连贯封严实绝不开口！仅东侧右手边女生宿舍南墙后面对南篮球场留出唯一豁口！） ---------- */
const hedgeMat = MAT(0x396B3C, vineTexOpts);
const hedgeTips = [];
function avenueHedge(x,z,length) {
  registerShrub(box(campus,x,0.91,z,0.84,0.75,length,0,{ mat:hedgeMat,cast:false }));
  const n = Math.ceil(length / 0.46);
  for (let i=0; i<n; i++) hedgeTips.push([x,z+((i+.5)/n-.5)*length]);
}
// 西侧（进门左手边）绿篱：z=63..113 全线连贯封死，零断口！（四季覆雪变色）
for (let z = 63; z <= 113; z += 4.5) {
  avenueHedge(14.0, z, 4.3);
  addSnowBox(campus, 14.0, 1.54, z, 0.98, 0.14, 4.32);
}
// 东侧（进门右手边）绿篱：z=60..63.8 与 z=71..74.4（中段 z=64.2..70.6 为女生公寓正门前院留宽敞石板进出豁口，绝不穿草垛！），z=75..88 放公示栏，z=89..95 留南篮球场豁口！
for (const [gz, gLen] of [[61.8, 3.6], [72.6, 3.2]]) {
  avenueHedge(21.3, gz, gLen);
  addSnowBox(campus, 21.3, 1.54, gz, 0.98, 0.14, gLen + 0.04);
}
box(campus, 22.8, 0.58, 67.4, 5.4, 0.08, 6.4, 0xE6E0D4, { cast: false }); // 女生公寓前院直通林荫道石板路口！
for (let z = 97.5; z <= 113; z += 4.5) {
  avenueHedge(22.4, z, 4.2);
  addSnowBox(campus, 22.4, 1.54, z, 0.98, 0.14, 4.22);
}
// 低矮绿篱顶面，沿原有边界收口，保留女生宿舍和球场入口。
{
  const tips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1), hedgeMat, hedgeTips.length);
  const dummy = new THREE.Object3D();
  hedgeTips.forEach(([x,z], i) => {
    dummy.position.set(x,1.23+.048*Math.cos(i*1.7),z);
    dummy.scale.set(.51,.29,.44);
    dummy.rotation.y = i*2.4;
    dummy.updateMatrix();
    tips.setMatrixAt(i,dummy.matrix);
    tips.setColorAt(i,new THREE.Color().setScalar(.91+.21*Math.sin(i*4.1)));
  });
  tips.receiveShadow=true;
  campus.add(registerShrub(tips));
}
// 林荫道两侧最外沿「浅灰砖石矮围墙」（最外侧矮围墙 → 墙内梧桐树排 → 林荫大道；左侧全线一条封死绝不开口，仅右侧女生宿舍南墙后 z=89.0..95.5 敞开连南篮球场！）
{
  const lowWallMat = MAT(0xDCD6CA, { roughness: 0.88 });
  const lowCapMat = MAT(0x9C9890, { roughness: 0.82 });
  // 左侧（西侧）唯一一整条连贯不断开的砖石矮围墙 + 黑铁艺栏杆（x=11.4, z=62..113.5，零开口！）
  {
    const fx = 11.4, z1 = 62, z2 = 113.5, flen = z2 - z1, fcz = (z1 + z2) / 2;
    box(campus, fx, 1.08, fcz, 0.36, 1.05, flen, 0, { mat: lowWallMat });
    box(campus, fx, 1.64, fcz, 0.44, 0.12, flen, 0, { mat: lowCapMat, cast: false });
    box(campus, fx, 2.45, fcz, 0.08, 0.08, flen, 0x24282E, { cast: false });
    for (let rz = z1; rz <= z2 + 0.1; rz += 4.65) {
      box(campus, fx, 1.62, rz, 0.50, 2.15, 0.50, 0x9C9890);
      box(campus, fx, 2.74, rz, 0.60, 0.12, 0.60, 0xB8B4AC, { cast: false });
    }
    for (let bz = z1 + 0.6; bz < z2; bz += 0.95) {
      cyl(campus, fx, 2.05, bz, 0.025, 0.025, 0.82, 0x24282E, { seg: 4, cast: false });
    }
  }
  // 右侧（东侧）：撤销原挡在女生宿舍正门口(z=62..74.5)的错误厚砖墙！仅在「公示牌后方(z=75.6..89.2)」与「南段绿地边(z=95.6..112.0)」设轻巧通透的细黑色铁艺栏杆（非厚砖围墙），保留女生宿舍大门前院全敞开及南墙后去南篮球场的唯一石板豁口！
  const addLightRail = (rx, z1, z2) => {
    const len = z2 - z1, rcz = (z1 + z2) / 2;
    box(campus, rx, 1.56, rcz, 0.06, 0.06, len, 0x262B30, { cast: false });
    box(campus, rx, 0.92, rcz, 0.05, 0.05, len, 0x262B30, { cast: false });
    for (let pz = z1; pz <= z2 + 0.05; pz += 2.6) {
      box(campus, rx, 1.10, pz, 0.10, 1.12, 0.10, 0x2D333A);
    }
    for (let bz = z1 + 0.35; bz < z2; bz += 0.55) {
      cyl(campus, rx, 1.24, bz, 0.018, 0.018, 0.64, 0x262B30, { seg: 4, cast: false });
    }
  };
  addLightRail(21.78, 75.6, 89.2);   // 公示牌正后方细黑色铁艺栏杆（紧护公示牌背后至女生宿舍西墙南角！）
  addLightRail(24.8,  95.8, 111.8);  // 豁口以南至进校花园东侧轻巧铁艺护栏（不再砌厚砖围墙）
  // 1:1 卫星图 `zoom_sat_south_gate_hall.jpg`：大门口南篮球场（小操场）在女生宿舍楼后面（南墙外 z=91.5）唯一开口直通林荫大道的「浅米白石板通道」+ 两侧铁艺端柱！
  box(campus, 24.4, 0.58, 91.8, 9.2, 0.08, 3.4, 0xE6E0D4, { cast: false }); // 从林荫道 x=19.8 直穿到南篮球场西沿 x=29.0！
  box(campus, 27.6, 0.58, 94.2, 3.6, 0.08, 4.6, 0xE6E0D4, { cast: false, ry: -0.35 }); // 弧形接南篮球场西北角
  for (const gz of [89.4, 95.6]) {
    box(campus, 24.8, 1.15, gz, 0.16, 1.24, 0.16, 0x2D333A);
  }
}
// 右手边女生公寓西墙底沿林荫道一排「校园公示牌 / 宣传栏橱窗」（1:1 `lm_054.webp` 右侧紧贴女生公寓墙脚！）
{
  const noticeTex = makeSignTex(['校园风采 · 公示栏', '光荣榜 · 通知公告'], { bg: '#F7F4EC', fg: '#3A4652', border: '#8D959C', cw: 512, ch: 256, font: 'bold 34px "PingFang SC", sans-serif' });
  const nMat = new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.55 });
  for (let i = 0; i < 4; i++) {
    const nz = 77.2 + i * 3.35;
    for (const dz of [-1.25, 1.25]) box(campus, 21.3, 1.45, nz + dz, 0.12, 1.85, 0.12, 0x6D737A);
    box(campus, 21.3, 1.72, nz, 0.18, 1.42, 2.85, 0x7A8087);
    box(campus, 21.3, 2.48, nz, 0.48, 0.10, 3.05, 0x626870);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.20), nMat);
    face.position.set(21.19, 1.72, nz); face.rotation.y = -Math.PI / 2; campus.add(face);
  }
}
// 复古蓝杆白圆球校园路灯（林荫道 & 操场周边，附傍晚/夜间柔和暖金光晕 Sprite！）
function addStreetLamp(x, z) {
  cyl(campus, x, 2.5, z, 0.075, 0.10, 4.0, 0x28548A, { seg: 6 });
  const lm = new THREE.MeshStandardMaterial({ color: 0xFBF8F0, emissive: 0xFFD07B, emissiveIntensity: 0 });
  lampMats.push(lm);
  sphere(campus, x, 4.65, z, 0.36, 0xFBF8F0, { mat: lm, cast: false });
  const hm = new THREE.SpriteMaterial({ map: lampHaloTex, color: 0xFFBE66, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const sp = new THREE.Sprite(hm);
  sp.position.set(x, 4.66, z);
  sp.scale.set(1.55, 1.55, 1);
  campus.add(sp);
  lampHalos.push(hm);
}
for (let z = 64; z <= 112; z += 8) addStreetLamp(14.2, z);
for (const z of [64, 72, 80, 88, 99, 108]) addStreetLamp(z >= 96 ? 22.4 : 21.4, z);
for (let z = -34; z <= 32; z += 13) addStreetLamp(17.8, z);
for (const z of [-34, -22, -13, 13, 23, 33]) addStreetLamp(-18.6, z);

for (const [x, z] of [[17.5, 78], [19.5, 108], [0, 38], [20, 10], [-22, 0], [0, -44]]) {
  const pl = new THREE.PointLight(0xFFD082, 0, 62, 1.45);
  pl.position.set(x, 7.0, z); campus.add(pl); lampLights.push(pl);
}

// 进校大花园圆形五彩小花坛（还原 v9 实景进校公园生机！）
function flowerRing(cx, cz, rad = 3.2) {
  cyl(campus, cx, 0.62, cz, rad, rad + 0.15, 0.14, 0xD8CFC0, { seg: 20, cast: false });
  registerGrass(cyl(campus, cx, 0.68, cz, rad - 0.22, rad - 0.22, 0.10, 0x5B8E54, { seg: 20, cast: false }));
  const cols = [0xDE5D62, 0xF0C64D, 0xF299B8, 0xFAF6EE];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    registerBlossom(sphere(campus, cx + Math.cos(a) * (rad - 0.8), 0.92, cz + Math.sin(a) * (rad - 0.8), 0.34, cols[i % cols.length], { cast: false }));
  }
}
flowerRing(1.5, 95.5, 2.8);
flowerRing(8.2, 106.5, 2.6); // 移至校门左前大花园，彻底让出校门右侧校车停靠泊位！

// 40% 高绿化率浓密校园树林（西侧树排紧贴西矮围墙内侧 x=12.8 全线连贯不断！东侧仅女生宿舍南墙后豁口 z=89..95 敞开！）
for (let z = 63; z <= 112.5; z += 5.4) {
  tree(campus, 12.8, z, { whitewash: true, pit: true, avenue: true });
}
for (let z = 63; z <= 73; z += 5.4) {
  tree(campus, 22.8, z + 1.5, { whitewash: true, pit: true, avenue: true });
}
for (let z = 98.5; z <= 111.5; z += 6.2) {
  tree(campus, 23.6, z, { whitewash: true, pit: true, avenue: true });
}
for (const [tx, tz] of [
  // 音乐厅与林荫道之间的浓密进校大花园林荫公园树群（1:1 卫星图 `zoom_sat_south_gate_hall.jpg`！）
  [-8, 96], [-10, 108], [-6, 119], [-2, 92], [-7, 102], [-13, 98], [4, 88], [8, 96], [6, 74], [3, 66], [7, 82],
  [28, 107.5], [43.5, 111.0], [47.5, 116.5], [53.5, 91.5],
  [-12, 82], [-14, 72], [-8, 66], [-16, 62], [-22, 62], [-32, 58], [-40, 58], [-50, 56],
  [-16, 88], [-6, 84], [44.5, 121.5], [48, 74], [48, 56], [45, 24], [45, -16], [44, -36],
  // 东北角还原卫星图大片浓郁绿林（避让原美乐幼儿园后院游乐场！）
  [30, -45], [32, -54], [38, -50], [26, -60], [34, -66], [40, -62], [26, -74], [34, -78], [24, -85], [14, -91.5], [-6, -91.5],
  [-28, -90], [-48, -90], [-52, -72], [-52, -46],
  // 西围墙全线与男生宿舍南院林荫游园树带（对照 2014 规划图与 2025 卫星图，彻底消除西侧空旷感！）
  [-52.2, -38], [-52.2, -28], [-52.2, -18], [-52.2, -9], [-52.2, 1], [-52.2, 11], [-52.2, 20],
  [-45.5, -39.5], [-43.0, -43.0], [-42.8, -50.5], [-31.2, -59.2],
  [-52, 28], [-52, 46], [-24, 56],
]) {
  const isGateAxis = (tx >= 4 && tx <= 45 && tz >= 80 && tz <= 122);
  tree(campus, tx, tz, { whitewash: isGateAxis, pit: isGateAxis && tx >= 27 && tz <= 112, r: 2.05 + rnd() * 0.65, h: 2.2 + rnd() * 0.7 });
}
// 男生宿舍南院与西侧游园小花坛与树下石径（收至配电室西侧小游园，彻底让开昔日小卖部朝北石板广场与西北下坡台阶！）
registerGrass(box(campus, -38.8, 0.60, -52.2, 4.6, 0.08, 4.8, 0x6AA35E, { cast: false }));
registerGrass(box(campus, -45.2, 0.60, -40.8, 7.6, 0.08, 7.2, 0x6AA35E, { cast: false }));
bench(campus, -36.0, -48.6, 0);
bench(campus, -43.2, -38.8, Math.PI / 2);
// 校园草坪低矮深绿灌木球点缀层次（四季变色+冬雪覆霜）
for (const [bx, bz] of [[-4, 92], [11, 109], [43.8, 118.5], [-10, 76], [8, 66], [38, 56.5], [32, 26], [-22, 46]]) {
  registerShrub(sphere(campus, bx, 0.95, bz, 0.95, 0x3D6E42, { sy: 0.72, cast: false }));
  addSnowMesh(campus, snowCapGeo, bx, 1.02, bz, { sx: 0.96, sy: 0.70, sz: 0.96 });
}
// 进校大花园「爱我盐道」校园大景石（放于校门西侧迎宾草坪，彻底避让西侧连贯矮围墙！）
{
  const stG = new THREE.Group(); stG.position.set(10.8, 0.55, 116.8);
  sphere(stG, 0, 1.05, 0, 1.55, 0xC4B8A8, { sx: 1.35, sy: 0.92, sz: 0.65 });
  const stSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.15), new THREE.MeshStandardMaterial({ map: makeSignTex(['爱 我 盐 道'], { bg: '#C4B8A8', fg: '#B83328', cw: 384, ch: 192, font: 'bold 64px "Songti SC", serif' }) }));
  stSign.position.set(0, 1.15, 0.98); stG.add(stSign);
  campus.add(stG);
}
// 林荫大道侧边一排「斜立校园文化展板画廊」+ 树间红横幅（照 `2022-04-06_林荫道与展板.jpg`！）
{
  const notices = new THREE.InstancedMesh(UNIT_BOX_GEO, MAT(0xffffff), 6*8);
  notices.receiveShadow = true;
  let noticeCount=0;
  const boardCols = [0xC9453B, 0x2F78A8, 0x458A66, 0x3D6A96, 0xD47E3A, 0x2F78A8];
  for (let i = 0; i < 6; i++) {
    const bz = 66 + i * 4.2;
    box(campus, 14.70, 1.35, bz, 0.08, 1.55, 1.05, boardCols[i % boardCols.length], { rz: -0.18 });
    // 展板正面朝道路。彩色刊头、纸页和照片栏用同一批实例表现。
    const panel = new THREE.Matrix4().makeRotationZ(-0.18).setPosition(14.70,1.35,bz);
    const slab = (dy,dz,h,w,color,depth) => {
      const matrix = new THREE.Matrix4().makeScale(.012,h,w).setPosition(depth,dy,dz);
      notices.setMatrixAt(noticeCount, matrix.premultiply(panel));
      notices.setColorAt(noticeCount++,new THREE.Color(color));
    };
    slab(-.085,0,1.20,.91,0xF5EBD5,.048);
    slab(.632,0,.062,.63,0xFFDE9A,.05);
    slab(.212,0,.46,.76,[0x83A695,0x8DADBD,0xD6A77D][i%3],.064);
    slab(-.33,.22,.42,.32,boardCols[(i+2)%boardCols.length],.064);
    for (let line=0;line<4;line++) slab(-.164-line*.102,-.19,.029,.31,0x8B8880,.064);
  }
  campus.add(notices);
  // 梧桐树冠间横拉红色迎新/校园横幅（双片朝向相反的单面几何共享同一现有材质 + 暗红夹层，正反走过零镜像反字零闪面！）
  const bnrMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['欢迎回到成都盐外 · 青春不散场'], { bg: '#C82F26', fg: '#FFE98A', cw: 768, ch: 112, font: 'bold 42px "Songti SC", serif' }) });
  const bnrGroup = new THREE.Group(); bnrGroup.position.set(17.5, 4.75, 84);
  box(bnrGroup, 0, 0, 0, 7.22, 0.86, 0.03, 0x9E221B, { cast: false });
  const bnrFront = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.85), bnrMat);
  bnrFront.position.z = 0.022; bnrGroup.add(bnrFront);
  const bnrBack = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.85), bnrMat);
  bnrBack.position.z = -0.022; bnrBack.rotation.y = Math.PI; bnrGroup.add(bnrBack);
  campus.add(bnrGroup);
}
// 林荫道树下木长凳（紧贴绿篱内沿，绝不重叠进东侧绿篱草丛）
bench(campus, 14.4, 68, Math.PI / 2);
bench(campus, 14.4, 77, Math.PI / 2);
bench(campus, 14.4, 86, Math.PI / 2);
bench(campus, 20.42, 72, -Math.PI / 2);

// 第一视角街道生活微细节：蓝绿双分类垃圾桶 + 路口校园指示牌 + 操场南发光宣传橱窗
function addTrashBin(x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.58, z); g.rotation.y = ry;
  box(g, -0.24, 0.42, 0, 0.38, 0.80, 0.36, 0x2B6CB0, { cast: false });
  box(g,  0.24, 0.42, 0, 0.38, 0.80, 0.36, 0x3A7E56, { cast: false });
  box(g, 0, 0.88, 0, 0.96, 0.12, 0.44, 0x4E545A, { cast: false });
  campus.add(g);
}
for (const [bx, bz, bry] of [
  [14.3, 102, Math.PI / 2], [14.3, 73, Math.PI / 2], [21.3, 66, -Math.PI / 2],
  [12.8, 46.9, 0], [-14.0, 46.9, 0], [-25.2, 26, Math.PI / 2], [-25.2, -32, Math.PI / 2], [-22.4, -64, -Math.PI / 2],
]) addTrashBin(bx, bz, bry);

function addWaySign(x, z, lines, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.58, z); g.rotation.y = ry;
  cyl(g, 0, 1.35, 0, 0.06, 0.075, 2.7, 0x3D4956, { seg: 8 });
  const sm = new THREE.MeshStandardMaterial({ map: makeSignTex(lines, { bg: '#214E6E', fg: '#FAF7EE', border: '#E5D3A2', cw: 384, ch: 224, font: 'bold 34px "PingFang SC", sans-serif' }), roughness: 0.55 });
  box(g, 0, 2.15, 0, 1.48, 0.92, 0.10, 0x2A3542);
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), sm); f1.position.set(0, 2.15, 0.06); g.add(f1);
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), sm); f2.position.set(0, 2.15, -0.06); f2.rotation.y = Math.PI; g.add(f2);
  campus.add(g);
}
addWaySign(14.8, 109.5, ['↑ 梧桐大道 · 操场', '← 音乐厅  → 停车场'], 0);
addWaySign(15.6, 46.4,  ['← 中学部 · 实验楼', '↑ 300米操场  → 行政楼'], 0);
addWaySign(-19.2, 34.5, ['↑ 图书馆 · 一二食堂', '← 小学部  → 田径场'], 0);

// 操场南广场东/西两侧带顶微发光玻璃宣传橱窗（夜间柔光亮起）
{
  const glassBoxMat = new THREE.MeshStandardMaterial({
    map: makeSignTex(['成都市盐道街中学外语学校', '关爱若盐 · 适融有道 · 校园风采'], { bg: '#F8F4EA', fg: '#244F45', border: '#B84A39', cw: 512, ch: 256, font: 'bold 32px "Songti SC", serif' }),
    emissive: new THREE.Color(0xFFE7B8), emissiveIntensity: 0, roughness: 0.25,
  });
  lampMats.push(glassBoxMat);
  for (const cx of [-13.2, 12.2]) {
    const g = new THREE.Group(); g.position.set(cx, 0.58, 46.8);
    for (const dx of [-1.45, 1.45]) box(g, dx, 1.15, 0, 0.12, 2.3, 0.14, 0x565E66);
    box(g, 0, 1.42, 0, 3.05, 1.45, 0.22, 0x626A72);
    box(g, 0, 2.24, 0, 3.35, 0.14, 0.62, 0x434B54);
    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.24), glassBoxMat); p1.position.set(0, 1.42, 0.12); g.add(p1);
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.24), glassBoxMat); p2.position.set(0, 1.42, -0.12); p2.rotation.y = Math.PI; g.add(p2);
    campus.add(g);
  }
}

// 全校自由漫步防穿模碰撞表（严格对应 campus 局部坐标，双年代各自精准生效！）
for (const c of [
  // 中学部、行政楼、国际部、小学部、实验楼、洗手间、食堂、男女生公寓、音乐厅、主席台、师魂亭
  [-14.1, 13.1,  48.6,  59.4, 'both'], // 中学部主楼（正对十字喷水池与操场中轴线！）
  [ 24.4, 47.6,  29.2,  54.8, 'both'], // 行政楼
  [ 25.6, 36.4,  -8.0,  19.0, 'both'], // 国际部双楼
  [ 27.8, 36.2, -14.8,  -8.2, 'both'], // 体育室
  [-31.20,-24.30, -8.0,  15.00, 'both'], // 小学部北圆弧 + 主楼北段 1F 东 3/4 教室（西侧 1/4 悬空过道与中央 5m 东大门穿堂全畅通！）
  [-31.20,-24.30, 20.00, 38.50, 'both'], // 小学部主楼南段 1F 东 3/4 教室（西侧 1/4 悬空过道直通实验楼连廊与南端小楼梯！）
  [-49.80,-38.66, -7.90, -5.05, 'both'], // 小学部北翼西 5 跨 1F 厕所/泳池更衣室（南侧 1.75m 悬空过道与东 2 跨开放穿堂全畅通！）
  [-47.2,-41.2, -36.2, -10.8, 'both'], // 小学西配套房
  [-49.5,-40.84, 13.8, 22.4, 'both'], // 小实验楼
  [-51.4,-37.38,25.48,30.24,'both'], // 两翼和中腰分开，保留东门前廊
  [-51.4,-37.38,35.36,40.4,'both'],
  [-48.64,-39.86,30.24,35.36,'both'],
  [-47.58,-40.82,23.8,25.5,'both'],
  [-47.58,-40.82,40.35,41.83,'both'],
  [-47.8,-34.6,  47.2,  53.0, 'both'], // 公共洗手间
  [-23.5,-11.5, -78.2, -56.8, 'both'], // 一食堂
  [-23.5, -8.8, -88.0, -78.4, 'both'], // 二食堂
  [-50.2,-32.8, -70.2, -52.8, 'both'], // 男生公寓南花瓣楼
  [-50.2,-28.6, -90.0, -71.0, 'both'], // 男生公寓北 L 楼
  [ 21.6, 42.2,  78.8,  88.4, 'both'], // 女生公寓 L 形南横楼（留出红砖内院与大门前广场可自由漫步！）
  [ 36.8, 46.4,  62.8,  84.2, 'both'], // 女生公寓 L 形东竖楼
  [28.4,33.66,58.2,63.85,'both'], [35.74,40.8,58.2,63.85,'both'], // 留出跨水石阶
  [ -6.2,  9.2, 102.6, 123.6, 'both'], // 音乐厅与大白球顶
  [-21.4,-16.4,  -7.6,   7.6, 'both'], // 操场斜顶主席台
  [ 12.6, 17.4,  33.2,  38.0, 'both'], // 师魂亭
  // 男生院前配电室、女生公寓东侧后勤房
  [-37.3,-34.3, -53.5, -50.9, 'both'], // 校园配电室
  [ 47.0, 54.4,  75.6,  89.0, 'both'], // 女生公寓东侧后勤保障房
  // 全校矮草垛绿篱、矮围墙、操场高台花坛与十字花坛（严防行人及漫步直接穿越草垛！精准保留全部真实通道豁口！）
  // ① 篮球场四周 10 段矮草垛绿篱（保留南北 4 个与东西 2 个真实进出豁口！）
  [-16.5, -8.7, -39.9, -38.8, 'both'], [ -5.2,  5.2, -39.9, -38.8, 'both'], [  8.7, 16.5, -39.9, -38.8, 'both'],
  [-16.5, -7.9, -57.2, -56.1, 'both'], [ -4.2,  4.2, -57.2, -56.1, 'both'], [  8.3, 16.5, -57.2, -56.1, 'both'],
  [-17.2,-16.1, -56.2, -49.4, 'both'], [-17.2,-16.1, -46.6, -39.8, 'both'],
  [ 16.1, 17.2, -56.2, -49.4, 'both'], [ 16.1, 17.2, -46.6, -39.8, 'both'],
  // ② 梧桐林荫道东西两侧绿篱与矮围墙（保留女生公寓前院 z=64.2..70.6 与南篮球场 z=89.4..95.6 两大真实豁口！）
  [ 11.1, 14.6,  60.8, 114.2, 'both'], // 林荫道西侧全线绿篱+矮围墙
  [ 20.8, 22.0,  59.8,  63.8, 'both'], // 林荫道东侧北段绿篱
  [ 20.8, 22.0,  70.9,  74.5, 'both'], // 林荫道东侧中段绿篱
  [ 20.8, 22.2,  75.2,  89.2, 'both'], // 女生宿舍西墙公示牌与护栏
  [ 21.8, 25.1,  95.8, 113.5, 'both'], // 林荫道东侧南段绿篱与护栏
  // ③ 操场东西两侧石砌高台花坛与白护栏（精准保留 5 处上台石台阶口 z=-16, 0, 14 与 z=-17, 17！）
  [ 17.5, 20.1, -26.5, -18.2, 'both'], [ 17.5, 20.1, -13.8,  -2.2, 'both'], [ 17.5, 20.1,   2.2,  11.8, 'both'], [ 17.5, 20.1,  16.2,  24.5, 'both'],
  [-20.5,-17.9, -25.5, -19.2, 'both'], [-20.5,-17.9, -14.8, -12.0, 'both'], [-20.5,-17.9,  12.0,  14.8, 'both'], [-20.5,-17.9,  19.2,  25.5, 'both'],
  // ④ 操场南十字景观花坛 4 个毛石矮墙草坪象限（精准保留宽敞十字人行道与英语角通道！）
  [-16.0, -2.1,  31.6,  35.0, 'both'], [-16.0, -2.1,  38.0,  41.4, 'both'],
  [  1.2,  5.5,  31.6,  35.0, 'both'], [  1.2,  5.5,  38.0,  41.4, 'both'],
  // ⑤ 国际部门前 4 段暖棕防腐木围栏与绿化边（保留南北大门与体育室门豁口，北端止于 -14.2 与 -16 枕木小路南口留足净空！）
  [ 23.6, 24.5, -14.2, -13.0, 'both'], [ 23.6, 24.5,  -9.8,  -4.2, 'both'], [ 23.6, 24.5,   1.2,   9.0, 'both'], [ 23.6, 24.5,  14.8,  19.6, 'both'],
  // ⑤b 国际部北侧枕木小路旁实体长椅、白色矮木栅栏与成熟大树树干贴合局部碰撞（绝不阻挡树冠、草丛与小路两端出入！）
  [ 27.55, 28.35, -19.65, -17.35, 'both'], // 枕木路南长椅
  [ 27.55, 28.35, -27.15, -24.85, 'both'], // 枕木路中长椅
  [ 27.55, 28.35, -34.65, -32.35, 'both'], // 枕木路北长椅
  [ 23.88, 24.08, -35.30, -17.90, 'both'], // 枕木路西侧低矮白木栅栏（让开南口 -16 与北口 -36.5）
  [ 31.15, 31.85, -20.35, -19.65, 'both'], // 草坪成熟乔木树干 (31.5, -20)
  [ 34.15, 34.85, -28.35, -27.65, 'both'], // 草坪成熟乔木树干 (34.5, -28)
  [ 32.65, 33.35, -34.35, -33.65, 'both'], // 草坪成熟乔木树干 (33.0, -34)
  [ 29.08, 29.72, -15.72, -15.08, 'both'], // 林下乔木树干 (29.4, -15.4)
  [ 29.28, 29.92, -22.52, -21.88, 'both'], // 林下乔木树干 (29.6, -22.2)
  [ 28.98, 29.62, -30.12, -29.48, 'both'], // 林下乔木树干 (29.3, -29.8)
  [ 29.18, 29.82, -36.12, -35.48, 'both'], // 林下乔木树干 (29.5, -35.8)
  // ⑥ 原美乐幼儿园后院彩色低矮木栏（精准保留南面 x=2.2..9.8 宽阔进出大门！）
  [ -6.1, 18.1, -89.2, -88.4, 'old'],  [ -6.1, -5.5, -89.0, -75.0, 'old'],  [ 17.5, 18.1, -89.0, -75.0, 'old'],
  [ -6.1,  2.2, -75.5, -74.9, 'old'],  [  9.8, 18.1, -75.5, -74.9, 'old'],
  KINDER_GARDEN_COLLIDER, // 美乐后院班级小菜园木花箱（仅昔日生效，切今日 0 残留）
  // 早期红瓦老校门专属碰撞（独立跟随 gateMode，允许牌坊校门与老泳池共存！）
  [  4.2, 12.8, 123.0, 129.8, 'gate_old'],  // 老校门左门房
  [ 28.0, 38.6, 122.4, 129.6, 'gate_old'],  // 老校门右门房
  [ 14.2, 25.4, 122.6, 125.6, 'gate_old'],  // 老校门棕褐影壁墙
  // 昔日盐外专属（露天老泳池水体、板房小卖部、原美乐幼儿园）
  [-37.4,-23.1,-44.75,-11.4,'old'],
  [-38.39,-37.4,-44.75,-23.7,'old'], [-38.39,-37.4,-19.3,-11.4,'old'],  // 露天老泳池与东侧绿篱围栏（北延贴满北双柱走廊南沿 z=-44.82，严格收在栏杆内零阻走廊！）
  [-34.1,-24.8, -53.2, -48.3, 'old'],  // 昔日小卖部（位于北双柱蓝拱走廊右边靠男生宿舍、朝北面向男生宿舍迎客！）
  [ -5.4, 17.4, -74.6, -63.4, 'old'],  // 原美乐幼儿园
  // 牌坊校门专属碰撞（允许在昔日模式与老泳池共存！）
  [  6.4, 12.6, 122.2, 127.8, 'gate_new'],  // 新校门左门房
  [ 27.6, 33.8, 122.2, 127.8, 'gate_new'],  // 新校门右门房
  // 今日盐外专属（下沉图书馆主楼与阅览厅与东侧木箱花坛、后勤配套房、盐外附小北楼群）
  [-32.3,-22.25,-11.2,-10.0, 'new'], // 下沉广场南沿及电话亭
  [-39.6,-32.0, -38.4,  -9.6, 'new'],  // 下沉图书馆西主楼
  [-31.6,-22.8, -37.8, -22.0, 'new'],  // 下沉图书馆蓝顶半地下厅
  [-22.6,-21.8, -35.8, -11.4, 'new'],  // 下沉图书馆东侧木箱花坛绿篱
  [-40.8,-27.2, -45.6, -39.2, 'new'],  // 后勤配套房
  [-10.0, 21.0, -74.2, -60.8, 'new'],  // 盐外附小北楼群
]) addWalkCollider(c[0], c[1], c[2], c[3], c[4]);

// 夜晚静谧星空（420 颗圆润软光晕星点，分主星与微星两层轻柔闪烁）+ 皎洁明月与柔光月华（晚自习/熄灯抬头可见，且实时倒映在泳池与女生公寓水池中！）
const nightSkyGroup = new THREE.Group();
scene.add(nightSkyGroup);

const starGlowTex = (() => {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(244,248,255,0.72)');
  g.addColorStop(1, 'rgba(220,234,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function makeStarLayer(count, size, minElev, palette) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const th = rnd() * Math.PI * 2;
    const ph = minElev + rnd() * (Math.PI * 0.46 - minElev);
    const r = 465 + rnd() * 35;
    pos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
    pos[i * 3 + 1] = Math.sin(ph) * r;
    pos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
    tmp.setHex(palette[i % palette.length]);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: starGlowTex, size, sizeAttenuation: false, vertexColors: true,
    transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  nightSkyGroup.add(pts);
  return mat;
}
const starMat = makeStarLayer(340, 2.8, 0.08, [0xFFFFFF, 0xDCEBFF, 0xFFF4DC, 0xE8F1FF]);
const starBrightMat = makeStarLayer(80, 5.2, 0.12, [0xFFF8E6, 0xCFE4FF, 0xFFFFFF, 0xFFE8C2]);

// 皎洁明月（含细腻月海肌理 + 柔和月华光晕，高悬西北/北天际，高空、漫步抬头与两处水池倒影皆清晰可见！）
const moonTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(58, 56, 8, 64, 64, 58);
  g.addColorStop(0, '#FFFDF5');
  g.addColorStop(0.76, '#F4EEDB');
  g.addColorStop(0.93, '#DFD8C4');
  g.addColorStop(1, 'rgba(223,216,196,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
  // 淡雅月海阴影（柔和真实，不生硬）
  ctx.save();
  ctx.beginPath(); ctx.arc(64, 64, 54, 0, Math.PI * 2); ctx.clip();
  for (const [mx, my, mr, a] of [[46, 48, 17, 0.12], [68, 42, 13, 0.10], [78, 66, 16, 0.11], [54, 76, 12, 0.08], [62, 58, 10, 0.07]]) {
    const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
    mg.addColorStop(0, `rgba(148,144,132,${a})`);
    mg.addColorStop(1, 'rgba(148,144,132,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const moonHaloTex = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 250, 232, 0.55)');
  g.addColorStop(0.36, 'rgba(216, 232, 255, 0.22)');
  g.addColorStop(1, 'rgba(180, 210, 255, 0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const moonDiscMat = new THREE.SpriteMaterial({ map: moonTex, transparent: true, opacity: 0, depthWrite: false, fog: false });
const moonHaloMat = new THREE.SpriteMaterial({ map: moonHaloTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
const moonDisc = new THREE.Sprite(moonDiscMat);
const moonHalo = new THREE.Sprite(moonHaloMat);
// 置于校园北偏西高空（仰角约 24°），漫步梧桐道、操场或水池边一抬头即见明月与水中月！
const MOON_DIR = new THREE.Vector3(-0.22, 0.40, -0.89).normalize();
moonDisc.position.copy(MOON_DIR).multiplyScalar(470);
moonDisc.scale.set(28, 28, 1);
moonHalo.position.copy(MOON_DIR).multiplyScalar(476);
moonHalo.scale.set(96, 96, 1);
nightSkyGroup.add(moonHalo, moonDisc);

// 天空盘旋振翅的校园飞鸟群（白鹭与雨燕/喜鹊，3 组编队共 14 只，振翅与滑翔自然交替，雷雨与深夜自动归巢！）
const skyBirds = [];
{
  const birdWhiteMat = MAT(0xFAF8F2, { roughness: 0.65, side: THREE.DoubleSide });
  const birdDarkMat = MAT(0x3A414A, { roughness: 0.72, side: THREE.DoubleSide });
  const wingShapeL = new THREE.Shape();
  wingShapeL.moveTo(0, 0);
  wingShapeL.quadraticCurveTo(-0.42, 0.14, -1.02, -0.22);
  wingShapeL.lineTo(-0.78, -0.34);
  wingShapeL.quadraticCurveTo(-0.32, -0.10, 0, -0.26);
  wingShapeL.closePath();
  const wingGeoL = new THREE.ShapeGeometry(wingShapeL);
  wingGeoL.rotateX(-Math.PI / 2);
  const wingGeoR = wingGeoL.clone();
  wingGeoR.scale(-1, 1, 1);
  const bodyGeo = new THREE.ConeGeometry(0.11, 0.72, 5);
  bodyGeo.rotateX(Math.PI / 2);

  const flocks = [
    { cx: 8,  cz: 36, rx: 46, rz: 36, y: 26, speed:  0.19, count: 5, white: true },  // 林荫道与中学部上空低盘白鹭
    { cx: -6, cz: -8, rx: 58, rz: 48, y: 36, speed: -0.15, count: 5, white: false }, // 操场与小学部上空雨燕
    { cx: 14, cz: 78, rx: 42, rz: 32, y: 31, speed:  0.17, count: 4, white: true },  // 校门大花园与女生公寓上空白鹭
  ];
  flocks.forEach((fl, fi) => {
    for (let i = 0; i < fl.count; i++) {
      const g = new THREE.Group();
      const mat = fl.white ? birdWhiteMat : birdDarkMat;
      const body = new THREE.Mesh(bodyGeo, mat);
      g.add(body);
      const lw = new THREE.Group();
      lw.add(new THREE.Mesh(wingGeoL, mat));
      const rw = new THREE.Group();
      rw.add(new THREE.Mesh(wingGeoR, mat));
      g.add(lw, rw);
      const sc = fl.white ? (0.95 + (i % 3) * 0.14) : (0.72 + (i % 3) * 0.12);
      g.scale.setScalar(sc);
      campus.add(g);
      skyBirds.push({
        g, lw, rw,
        cx: fl.cx + (i - 2) * 3.8,
        cz: fl.cz + ((i % 2) ? 2.8 : -2.8),
        rx: fl.rx + (i - 2) * 3.2,
        rz: fl.rz + (i - 2) * 2.4,
        baseY: fl.y + (i - 2) * 2.2,
        speed: fl.speed * (0.92 + (i % 3) * 0.06),
        angle: (fi * 2.1) + i * 0.36,
        flapPhase: i * 1.45 + fi * 2.3,
        flapSpeed: fl.white ? 5.6 : 8.2,
        winterKeep: fi === 0,
      });
    }
  });
}

// 成都盐外·双流国际机场航道专属彩蛋：民航客机拖着渐隐白色尾迹从盐外天空划过（夜晚带红/绿翼尖航行灯与白闪防撞灯！）
const planeSys = (() => {
  const g = new THREE.Group();
  const hullMat = MAT(0xF6F8FB, { roughness: 0.34, metalness: 0.18, envMapIntensity: 1.2 });
  const bellyMat = MAT(0xC6CED6, { roughness: 0.42, metalness: 0.25 });
  const tailRedMat = MAT(0xC6322B, { roughness: 0.46, metalness: 0.12 });
  const wingMat = MAT(0xE8EDF2, { roughness: 0.38, metalness: 0.22 });
  const glassMat = MAT(0x1E2E42, { roughness: 0.15, metalness: 0.35 });
  // 机身（+Z 方向为机头前进方向）
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 11.4, 14), hullMat);
  fuse.rotation.x = Math.PI / 2; g.add(fuse);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.8, 14), hullMat);
  nose.rotation.x = Math.PI / 2; nose.position.z = 7.1; g.add(nose);
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.0, 14), bellyMat);
  tailCone.rotation.x = -Math.PI / 2; tailCone.position.z = -7.2; g.add(tailCone);
  // 驾驶舱舷窗条
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 0.72), glassMat);
  cockpit.position.set(0, 0.38, 5.75); g.add(cockpit);
  // 双侧后掠主翼 + 朱红上翘小翼梢
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 2.0); wingShape.lineTo(6.9, -1.6); wingShape.lineTo(6.9, -2.55); wingShape.lineTo(0, -0.5); wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.16, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wR = new THREE.Mesh(wingGeo, wingMat); wR.position.set(0, -0.10, 0.3); g.add(wR);
  const wL = wR.clone(); wL.scale.x = -1; g.add(wL);
  for (const sx of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.82), tailRedMat);
    tip.position.set(sx * 6.92, 0.30, -1.78); tip.rotation.z = -sx * 0.24; g.add(tip);
    // 翼下涡扇发动机吊舱
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 1.95, 10), bellyMat);
    eng.rotation.x = Math.PI / 2; eng.position.set(sx * 2.55, -0.56, 0.55); g.add(eng);
  }
  // 垂直尾翼（典雅朱红涂装，向机尾后掠）与双侧水平尾翼
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0); vTailShape.lineTo(-2.6, 0); vTailShape.lineTo(-3.4, 2.65); vTailShape.lineTo(-2.2, 2.65); vTailShape.closePath();
  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, { depth: 0.18, bevelEnabled: false });
  vTailGeo.rotateY(-Math.PI / 2);
  const vTail = new THREE.Mesh(vTailGeo, tailRedMat);
  vTail.position.set(0.09, 0.45, -4.6); g.add(vTail);
  for (const sx of [-1, 1]) {
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 1.05), wingMat);
    hStab.position.set(sx * 1.4, 0.12, -6.5); hStab.rotation.y = sx * 0.32; g.add(hStab);
  }
  // 航行灯（左红右绿 + 机腹白色频闪灯）
  const navRedMat = new THREE.MeshBasicMaterial({ color: 0xFF3326 });
  const navGrnMat = new THREE.MeshBasicMaterial({ color: 0x2CE876 });
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
  const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), navRedMat);
  navRed.position.set(-6.95, 0.15, -1.78); g.add(navRed);
  const navGrn = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), navGrnMat);
  navGrn.position.set(6.95, 0.15, -1.78); g.add(navGrn);
  const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), strobeMat);
  strobe.position.set(0, -0.82, 0.2); g.add(strobe);

  // 渐隐双条白色尾迹条带（由近机尾处向后平滑透明消散）
  const trailCanvas = document.createElement('canvas');
  trailCanvas.width = 64; trailCanvas.height = 256;
  const tctx = trailCanvas.getContext('2d');
  const tg = tctx.createLinearGradient(0, 0, 0, 256);
  tg.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  tg.addColorStop(0.12, 'rgba(255,255,255,0.52)');
  tg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  tg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  tctx.fillStyle = tg; tctx.fillRect(0, 0, 64, 256);
  const trailTex = new THREE.CanvasTexture(trailCanvas);
  const trailMat = new THREE.MeshBasicMaterial({
    map: trailTex, color: 0xFFFFFF, transparent: true, opacity: 0.56,
    side: THREE.DoubleSide, depthWrite: false, fog: true,
  });
  for (const sx of [-2.55, 2.55]) {
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 48), trailMat);
    tr.rotation.x = -Math.PI / 2;
    tr.position.set(sx, -0.52, -25.5);
    g.add(tr);
  }
  g.scale.setScalar(0.86);
  g.visible = false;
  campus.add(g);

  // 两条双流国际机场低空航向（机场路土桥段近郊起飞爬升 / 进近降落，高空鸟瞰与第一视角抬头均可清晰目睹客机拖尾迹划过！）
  const routes = [
    { from: new THREE.Vector3(-190, 32, -25), to: new THREE.Vector3(195, 58, -110) },
    { from: new THREE.Vector3(195, 56, -95), to: new THREE.Vector3(-190, 30, -10) },
  ];
  return {
    g, trailMat, navRed, navGrn, strobe, routes,
    active: false, t: 0, dur: 16.5, routeIdx: 0, cooldown: 3.5,
    spawn(progress = 0, rIdx = null) {
      this.active = true;
      this.routeIdx = rIdx === null ? (this.routeIdx + 1) % routes.length : (rIdx % routes.length);
      this.t = Math.max(0, Math.min(0.95, progress)) * this.dur;
      this.g.visible = true;
    },
  };
})();

// 成都刮风细雨斜落雨丝粒子（单次 GPU DrawCall 900 根清润斜飘微雨丝，白昼烟雨天一眼可见、零卡顿！）
const RAIN_COUNT = 900;
const rainPos = new Float32Array(RAIN_COUNT * 6);
const rainSeeds = [];
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (rnd() - 0.5) * 165, ry = rnd() * 58, rz = -95 + rnd() * 245;
  rainSeeds.push({ x: rx, y: ry, z: rz, sp: 38 + rnd() * 18 });
  rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz;
  rainPos[i * 6 + 3] = rx + 0.72; rainPos[i * 6 + 4] = ry - 2.4; rainPos[i * 6 + 5] = rz + 0.35;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.LineBasicMaterial({ color: 0x6E8CA8, transparent: true, opacity: 0.58 });
const rainLines = new THREE.LineSegments(rainGeo, rainMat);
rainLines.visible = false;
campus.add(rainLines);

// 雨天高空分叉闪电折线（主干 11 段 + 2 条分支电弧 = 19 线段，零新增纹理，伴随统一三层立体声远雷！）
const boltPos = new Float32Array(19 * 2 * 3);
const boltGeo = new THREE.BufferGeometry();
boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3));
const boltMat = new THREE.LineBasicMaterial({ color: 0xEEF6FF, transparent: true, opacity: 0.95, fog: false });
const lightningBolt = new THREE.LineSegments(boltGeo, boltMat);
lightningBolt.visible = false;
scene.add(lightningBolt);
let lightningFlash = 0, nextLightningAt = 4500, lightningDouble = false;

// 春日樱花花瓣粒子系统（舒朗清雅 115 片，自然轻盈不糊屏）
const PETAL_COUNT = 115;
const petalShape = new THREE.Shape();
petalShape.moveTo(0,-0.14);
petalShape.bezierCurveTo(-0.19,0.02,-0.08,0.18,0,0.09);
petalShape.bezierCurveTo(0.08,0.18,0.19,0.02,0,-0.14);
const petalGeo = new THREE.ShapeGeometry(petalShape,4);
const petalMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
const petalMesh = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
const petalData = [];
const petalDummy = new THREE.Object3D();
const petalPalette = [new THREE.Color(0xE85A7A), new THREE.Color(0xF58EA6), new THREE.Color(0xFFC0CE), new THREE.Color(0xFFF2F6)];
for (let i = 0; i < PETAL_COUNT; i++) {
  const p = {
    x: -74 + rnd() * 148,
    y: 2 + rnd() * 68,
    z: -95 + rnd() * 238,
    vx: 1.65 + rnd() * 1.8,
    vy: 1.25 + rnd() * 1.6,
    vz: (rnd() - 0.5) * 2.4,
    rx: rnd() * Math.PI * 2,
    ry: rnd() * Math.PI * 2,
    rz: rnd() * Math.PI * 2,
    spin: 1.5 + rnd() * 2.2,
    phase: rnd() * Math.PI * 2,
    scale: 0.80 + rnd() * 0.72,
  };
  petalData.push(p);
  petalMesh.setColorAt(i, petalPalette[i % petalPalette.length]);
  petalDummy.position.set(p.x, p.y, p.z);
  petalDummy.rotation.set(p.rx, p.ry, p.rz);
  petalDummy.scale.setScalar(p.scale);
  petalDummy.updateMatrix();
  petalMesh.setMatrixAt(i, petalDummy.matrix);
}
petalMesh.instanceMatrix.needsUpdate = true;
if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
petalMesh.visible = false;
campus.add(petalMesh);

// 冬日漫天飘雪粒子系统（560 片柔白雪花随微风轻盈飘落，配合全校屋顶积雪展现南国盐外冬雪奇景！）
const SNOW_COUNT = 560;
const snowFlakeGeo = new THREE.CircleGeometry(0.115, 6);
const snowFlakeMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
const snowFlakeMesh = new THREE.InstancedMesh(snowFlakeGeo, snowFlakeMat, SNOW_COUNT);
const snowData = [];
const snowDummy = new THREE.Object3D();
const snowPalette = [new THREE.Color(0xFFFFFF), new THREE.Color(0xF0F7FD), new THREE.Color(0xDFEEF9)];
for (let i = 0; i < SNOW_COUNT; i++) {
  const p = {
    x: -78 + rnd() * 156,
    y: 2 + rnd() * 72,
    z: -98 + rnd() * 246,
    vx: 1.4 + rnd() * 2.0,
    vy: 4.2 + rnd() * 3.8,
    vz: (rnd() - 0.5) * 1.8,
    rx: rnd() * Math.PI * 2,
    ry: rnd() * Math.PI * 2,
    rz: rnd() * Math.PI * 2,
    spin: 0.8 + rnd() * 1.4,
    phase: rnd() * Math.PI * 2,
    scale: 0.68 + rnd() * 0.88,
  };
  snowData.push(p);
  snowFlakeMesh.setColorAt(i, snowPalette[i % snowPalette.length]);
  snowDummy.position.set(p.x, p.y, p.z);
  snowDummy.rotation.set(p.rx, p.ry, p.rz);
  snowDummy.scale.setScalar(p.scale);
  snowDummy.updateMatrix();
  snowFlakeMesh.setMatrixAt(i, snowDummy.matrix);
}
snowFlakeMesh.instanceMatrix.needsUpdate = true;
if (snowFlakeMesh.instanceColor) snowFlakeMesh.instanceColor.needsUpdate = true;
snowFlakeMesh.visible = false;
campus.add(snowFlakeMesh);

// 金秋飘落秋叶粒子系统（清朗 135 片，点缀林荫与操场不密集杂乱）
const LEAF_COUNT = 135;
// 五裂梧桐叶，空中与地面实例共用轮廓。平放时沿叶脉微卷。
const planeLeaf = new THREE.Shape();
planeLeaf.moveTo(-.009,-.22);
for (const [x,y] of [[-.01,-.09],[-.14,-.10],[-.11,-.045],[-.22,.055],[-.09,.052],
    [-.12,.147],[-.037,.092],[0,.228],[.052,.10],[.133,.153],[.10,.04],
    [.218,.067],[.117,-.04],[.159,-.096],[.009,-.09],[.009,-.22]]) planeLeaf.lineTo(x,y);
planeLeaf.closePath();
const leafGeo = new THREE.ShapeGeometry(planeLeaf);
const leafPos = leafGeo.attributes.position;
for (let i=0; i<leafPos.count; i++) leafPos.setZ(i, Math.abs(leafPos.getX(i))*.116);
leafGeo.computeVertexNormals();
const leafMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.94 });
const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, LEAF_COUNT);
const leafData = [];
const leafDummy = new THREE.Object3D();
const leafPalette = [new THREE.Color(0xF0C23E), new THREE.Color(0xE38E2D), new THREE.Color(0xD15D32), new THREE.Color(0xF5D969)];
for (let i = 0; i < LEAF_COUNT; i++) {
  const p = {
    x: -74 + rnd() * 148,
    y: 2 + rnd() * 68,
    z: -95 + rnd() * 238,
    vx: 3.0 + rnd() * 3.2,
    vy: 1.85 + rnd() * 1.65,
    vz: (rnd() - 0.5) * 2.2,
    rx: rnd() * Math.PI * 2,
    ry: rnd() * Math.PI * 2,
    rz: rnd() * Math.PI * 2,
    spin: 1.6 + rnd() * 2.4,
    phase: rnd() * Math.PI * 2,
    scale: 0.80 + rnd() * 0.78,
  };
  leafData.push(p);
  leafMesh.setColorAt(i, leafPalette[i % leafPalette.length]);
  leafDummy.position.set(p.x, p.y, p.z);
  leafDummy.rotation.set(p.rx, p.ry, p.rz);
  leafDummy.scale.setScalar(p.scale);
  leafDummy.updateMatrix();
  leafMesh.setMatrixAt(i, leafDummy.matrix);
}
leafMesh.instanceMatrix.needsUpdate = true;
if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
leafMesh.visible = false;
campus.add(leafMesh);

// 秋日林荫大道与操场周边暖金落叶地面散片（仅秋叶态显示，切走瞬间清零！）
const GROUND_LEAF_COUNT = 320;
const gLeafGeo = leafGeo;
const gLeafMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.92, side: THREE.DoubleSide });
const autumnGroundMesh = new THREE.InstancedMesh(gLeafGeo, gLeafMat, GROUND_LEAF_COUNT);
const gLeafZones = [
  [14.2, 20.6, 46, 108],    // 梧桐林荫大道
  [18.2, 23.8, -36, 44],    // 操场东主道
  [-24.6, -19.2, -38, 44],  // 操场西林荫道
  [-26, 18, 41.2, 46.6],    // 中学部前横干道
  [4, 34, 111, 123],        // 校门内广场
];
for (let i = 0; i < GROUND_LEAF_COUNT; i++) {
  const zBox = gLeafZones[i % gLeafZones.length];
  const lx = zBox[0] + rnd() * (zBox[1] - zBox[0]);
  const lz = zBox[2] + rnd() * (zBox[3] - zBox[2]);
  leafDummy.position.set(lx, 0.632, lz);
  leafDummy.rotation.set(-Math.PI / 2, 0, rnd() * Math.PI * 2);
  leafDummy.scale.setScalar(0.65 + rnd() * 0.85);
  leafDummy.updateMatrix();
  autumnGroundMesh.setMatrixAt(i, leafDummy.matrix);
  autumnGroundMesh.setColorAt(i, leafPalette[i % leafPalette.length]);
}
autumnGroundMesh.instanceMatrix.needsUpdate = true;
if (autumnGroundMesh.instanceColor) autumnGroundMesh.instanceColor.needsUpdate = true;
autumnGroundMesh.visible = false;
campus.add(autumnGroundMesh);
function buildBoltAt(bx, bz) {
  const arr = boltGeo.attributes.position.array;
  let seg = 0;
  const pushSeg = (x0, y0, z0, x1, y1, z1) => {
    const o = seg * 6;
    arr[o] = x0; arr[o + 1] = y0; arr[o + 2] = z0;
    arr[o + 3] = x1; arr[o + 4] = y1; arr[o + 5] = z1;
    seg++;
  };
  let cx = bx, cy = 118, cz = bz;
  let fork1 = null, fork2 = null;
  for (let i = 0; i < 11; i++) {
    const nx = cx + (Math.random() - 0.5) * 9.2;
    const ny = cy - (7.4 + Math.random() * 2.6);
    const nz = cz + (Math.random() - 0.5) * 4.8;
    pushSeg(cx, cy, cz, nx, ny, nz);
    if (i === 3) fork1 = [nx, ny, nz];
    if (i === 6) fork2 = [nx, ny, nz];
    cx = nx; cy = ny; cz = nz;
  }
  for (const [fk, dirSign] of [[fork1, 1], [fork2, -1]]) {
    let fx = fk[0], fy = fk[1], fz = fk[2];
    for (let j = 0; j < 4; j++) {
      const nx = fx + dirSign * (3.5 + Math.random() * 4.5);
      const ny = fy - (5.2 + Math.random() * 2.4);
      const nz = fz + (Math.random() - 0.5) * 3.8;
      pushSeg(fx, fy, fz, nx, ny, nz);
      fx = nx; fy = ny; fz = nz;
    }
  }
  boltGeo.attributes.position.needsUpdate = true;
}
function playSoftThunder() {
  if (campusAudio && typeof campusAudio.playThunder === 'function') {
    campusAudio.playThunder({
      indoor: Boolean(interiorCtrl && interiorCtrl.isActive()),
      distance: 0.35 + Math.random() * 0.4,
      allowWithBgm: true,
    });
  }
}

/* ---------- [10] 校园活体群像：升旗仪仗方阵、上下午体育课、打球、雨天彩色小雨伞、6 位老师 & 扎马尾女生主角 ---------- */
const umbrellas = [];
const umbCols = [0x2B5B84, 0xC94E5A, 0x3D7A63, 0xE6B84C, 0x6B588C, 0xDCE8F2, 0x5898BA, 0xD9846A];
let umbIdx = 0;
function makeUmbrella(color, transparent = false) {
  const u = new THREE.Group();
  cyl(u, 0, 1.56, 0, 0.025, 0.025, 0.96, 0x26292E, { seg: 5, cast: false }); // 细黑伞柄
  cyl(u, 0, 2.38, 0, 0.015, 0.025, 0.12, 0x26292E, { seg: 5, cast: false }); // 小伞尖
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.46),
    MAT(color, transparent ? { transparent: true, opacity: 0.76, roughness: 0.25, side: THREE.DoubleSide } : { roughness: 0.55, side: THREE.DoubleSide })
  );
  dome.position.y = 1.98;
  dome.scale.set(1, 0.52, 1);
  dome.castShadow = true;
  u.add(dome);
  u.position.set(0.14, 0, 0.04);
  u.rotation.z = -0.10; // 迎风微微倾斜挡雨！
  u.visible = false;
  umbrellas.push(u);
  return u;
}
// 全校 36 扇 1:1 严丝合缝贴合模型窗户尺寸的真实 3D 外推双扇活页窗（整窗宽高与立面贴图 0 误差重合 + 深色完整窗洞 + 顶部固定上亮窗 + 左右双扇外推玻璃窗扇 + 雷雨大风双扇呼呼向外拍打绝不穿墙！）
{
  const wFrameMat = MAT(0xF0ECE2, { roughness: 0.48 });
  const wHoleMat = MAT(0x18222C, { roughness: 0.92 });
  const wStayMat = MAT(0xB8C2CC, { roughness: 0.35, metalness: 0.65 });
  const wTopGlassMat = MAT(0x467498, { roughness: 0.14, metalness: 0.25 });
  const wPaneMat = MAT(0x5282A8, { roughness: 0.12, metalness: 0.28, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
  const addAlignedSwingWin = (spec, face, floorFromBottom, colIdx, primarySide = 'left', phase = 0, keepWinterCrack = false) => {
    const { x, z, w, h, d, floors, cols, endCols = null, tealStripes = false, grid = false } = spec;
    const isEnd = face === 'east' || face === 'west';
    const faceCols = isEnd ? (endCols !== null ? endCols : Math.max(3, Math.min(18, Math.round(cols * (d / w))))) : cols;
    const faceSpan = isEnd ? d : w;
    // 与 makeFacadeMat 100% 一致的像素/UV 映射公式（整扇窗框宽高 winW × winH 与中心 cy 毫米级完全咬合，不再缩水或偏移！）
    const W = 1024, H = 512;
    const fh = H / floors, cw = W / faceCols;
    const padX = Math.min(11, cw * 0.16);
    const padY = Math.min(tealStripes ? 19 : (grid ? 14 : 15), fh * 0.20);
    const fTop = floors - 1 - floorFromBottom; // Canvas 顶行为第 0 层（楼顶），底层为 floors - 1
    const wx = colIdx * cw + padX, ww = cw - padX * 2;
    const wy = fTop * fh + padY, wh = fh - padY * 1.55;
    const uCenter = (wx + ww * 0.5) / W;
    const vCenter = 1 - (wy + wh * 0.5) / H;
    const winW = faceSpan * (ww / W);
    const winH = h * (wh / H);
    const cy = 0.55 + h * vCenter;

    let cx = x, cz = z, rotY = 0;
    const offU = uCenter - 0.5;
    if (face === 'south')      { cx = x + w * offU;  cz = z + d * 0.5;  rotY = 0; }
    else if (face === 'north') { cx = x - w * offU;  cz = z - d * 0.5;  rotY = Math.PI; }
    else if (face === 'east')  { cx = x + w * 0.5;   cz = z - d * offU; rotY = Math.PI / 2; }
    else                       { cx = x - w * 0.5;   cz = z + d * offU; rotY = -Math.PI / 2; }

    const base = new THREE.Group();
    base.position.set(cx, cy, cz);
    base.rotation.y = rotY;

    // 1) 完整整窗深色室内窗洞底板 + 1:1 四边白色铝合金外窗框 + 与贴图 0.26 处 100% 对齐的上亮窗横挺与固定上亮窗玻璃！
    const fT = 0.068;
    const topBandH = winH * 0.26;
    const mainH = winH - topBandH;
    const mainCenterY = -topBandH * 0.5;
    const topCenterY = winH * 0.5 - topBandH * 0.5;
    const barY = winH * 0.5 - topBandH;
    box(base, 0, mainCenterY, 0.024, winW - fT, mainH - fT * 0.6, 0.02, 0, { mat: wHoleMat, cast: false });
    box(base, 0, topCenterY, 0.028, winW - fT, Math.max(0.10, topBandH - fT), 0.02, 0, { mat: wTopGlassMat, cast: false });
    box(base, 0,  winH * 0.5 - fT * 0.5, 0.04, winW, fT, 0.075, 0, { mat: wFrameMat, cast: false });
    box(base, 0, -winH * 0.5 + fT * 0.5, 0.04, winW, fT, 0.075, 0, { mat: wFrameMat, cast: false });
    box(base, -winW * 0.5 + fT * 0.5, 0, 0.04, fT, winH, 0.075, 0, { mat: wFrameMat, cast: false });
    box(base,  winW * 0.5 - fT * 0.5, 0, 0.04, fT, winH, 0.075, 0, { mat: wFrameMat, cast: false });
    box(base, 0, barY, 0.045, winW, fT * 0.85, 0.075, 0, { mat: wFrameMat, cast: false });

    // 2) 左右两扇完整 1:1 对开外推窗扇（各宽 50% 严丝合缝铺满整窗宽度、高 100% 顶齐上亮窗横挺与底框！）
    const sashW = (winW - fT * 1.4) * 0.5;
    const sashH = mainH - fT * 0.8;
    const bT = 0.055;
    const buildLeaf = (isLeft) => {
      const piv = new THREE.Group();
      const hingeX = isLeft ? -(winW * 0.5 - fT * 0.7) : (winW * 0.5 - fT * 0.7);
      const dirX = isLeft ? 1 : -1;
      piv.position.set(hingeX, mainCenterY, 0.055);
      const scx = dirX * (sashW * 0.5);
      box(piv, scx,  sashH * 0.5 - bT * 0.5, 0, sashW, bT, 0.058, 0, { mat: wFrameMat, cast: false });
      box(piv, scx, -sashH * 0.5 + bT * 0.5, 0, sashW, bT, 0.058, 0, { mat: wFrameMat, cast: false });
      box(piv, dirX * (bT * 0.5), 0, 0, bT, sashH, 0.058, 0, { mat: wFrameMat, cast: false });
      box(piv, dirX * (sashW - bT * 0.5), 0, 0, bT, sashH, 0.058, 0, { mat: wFrameMat, cast: false });
      box(piv, scx, 0, 0, Math.max(0.18, sashW - bT * 1.7), Math.max(0.36, sashH - bT * 1.7), 0.022, 0, { mat: wPaneMat, cast: false });
      box(piv, dirX * (sashW * 0.42), -sashH * 0.42, -0.045, sashW * 0.52, 0.026, 0.026, 0, { mat: wStayMat, cast: false });
      base.add(piv);
      return piv;
    };
    const pivL = buildLeaf(true);
    const pivR = buildLeaf(false);
    campus.add(base);
    const isPrimL = primarySide === 'left';
    openWindows.push({
      piv: pivL, openDir: -1, phase,
      restAngle: isPrimL ? (0.76 + (phase % 3) * 0.14) : (0.28 + (phase % 2) * 0.10),
      gustSpeed: 5.0 + (phase % 4) * 1.30,
      keepWinterCrack: keepWinterCrack && isPrimL,
    });
    openWindows.push({
      piv: pivR, openDir: 1, phase: phase + 0.85,
      restAngle: !isPrimL ? (0.76 + (phase % 3) * 0.14) : (0.26 + (phase % 2) * 0.10),
      gustSpeed: 5.4 + ((phase + 1) % 4) * 1.25,
      keepWinterCrack: keepWinterCrack && !isPrimL,
    });
  };

  // ① 中学部北立面（5 层 × 12 列，随主楼同步平移至 x=-0.5，严丝合缝贴窗心，避开底楼大门 4..7 列！）
  const midSpec = { x: -0.5, z: 54, w: 26.4, h: 14.5, d: 10.0, floors: 5, cols: 12, tealStripes: true };
  [
    [1, 1, 'left'], [1, 3, 'right'], [1, 8, 'left'], [1, 10, 'right'],
    [2, 2, 'left'], [2, 5, 'right'], [2, 7, 'left'], [2, 10, 'left'],
    [3, 1, 'right'], [3, 4, 'left'], [3, 8, 'right'], [4, 6, 'left'],
  ].forEach(([fl, col, side], i) => addAlignedSwingWin(midSpec, 'north', fl, col, side, i * 1.25, i === 2));

  // ② 小学部东立面面向操场（4 层 × 16 列，精确落窗心！）
  const priSpec = { x: -29, z: 17.5, w: 9.2, h: 11.6, d: 42, floors: 4, cols: 4, endCols: 16, tealStripes: true };
  [
    [1, 2, 'left'], [1, 5, 'right'], [1, 9, 'left'], [1, 13, 'right'],
    [2, 1, 'right'], [2, 6, 'left'], [2, 10, 'right'], [2, 14, 'left'],
    [3, 4, 'left'], [3, 11, 'right'],
  ].forEach(([fl, col, side], i) => addAlignedSwingWin(priSpec, 'east', fl, col, side, i * 1.45 + 4, i === 3));

  // ③ 国际部南北双楼西立面面向操场（2 层 × 6/5 列，精确落 2 层窗心！）
  const intlSpec1 = { x: 31, z: 12, w: 9.8, h: 7.4, d: 13.0, floors: 2, cols: 5, endCols: 6 };
  const intlSpec2 = { x: 31, z: -1.5, w: 9.8, h: 7.4, d: 11.5, floors: 2, cols: 5, endCols: 5 };
  [[intlSpec1, 1, 1, 'left'], [intlSpec1, 1, 4, 'right'], [intlSpec2, 1, 1, 'left'], [intlSpec2, 1, 3, 'right']].forEach(([sp, fl, col, side], i) => {
    addAlignedSwingWin(sp, 'west', fl, col, side, i * 1.6 + 11, false);
  });

  // ④ 女生公寓南主楼北立面（面向内院水池）+ 西立面（仅放真实有窗的 0..2 列，严格避开 3..4 列竖排校训字区！）
  const girlsSpec = { x: 32.0, z: 83.5, w: 20, h: 15.6, d: 9.0, floors: 6, cols: 10, endCols: 5, grid: true };
  [
    ['north', 1, 2, 'left'], ['north', 2, 4, 'right'], ['north', 2, 7, 'left'], ['north', 3, 3, 'left'], ['north', 4, 6, 'right'], ['north', 4, 8, 'left'],
    ['west', 1, 1, 'left'], ['west', 2, 2, 'right'], ['west', 3, 0, 'left'], ['west', 4, 1, 'right'], ['west', 5, 2, 'left'],
  ].forEach(([face, fl, col, side], i) => addAlignedSwingWin(girlsSpec, face, fl, col, side, i * 1.35 + 16, i === 1));
}

// 全校主要楼栋「真实立体微敞双开玻璃大门 + 假室内门厅/亮堂食堂纵深」+ 漫步走近大门口温馨提示点（全校 18 处彻底消灭纯黑框框！）
const buildingDoors = [];
{
  const makeInteriorTex = (isCanteen = false) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    if (isCanteen) {
      g.addColorStop(0, '#FFF5DE'); g.addColorStop(0.55, '#E8DAC2'); g.addColorStop(1, '#B8AA96');
    } else {
      g.addColorStop(0, '#E2DCD0'); g.addColorStop(0.55, '#BDB5AA'); g.addColorStop(1, '#847D74');
    }
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
    if (isCanteen) {
      // 明亮食堂内景：顶灯条 + 远端打菜明档窗口 + 几排餐桌剪影，一眼像真的打通的明亮学生食堂！
      for (const lx of [42, 108, 174]) { ctx.fillStyle = '#FFFDF0'; ctx.fillRect(lx, 20, 42, 12); }
      ctx.fillStyle = '#C95E42'; ctx.fillRect(36, 62, 184, 24); // 打菜明档红橙招牌带
      ctx.fillStyle = '#FFF3D4'; ctx.fillRect(42, 88, 172, 46); // 明档窗口
      for (let wx = 54; wx <= 184; wx += 44) { ctx.fillStyle = '#E0C69E'; ctx.fillRect(wx, 94, 32, 34); }
      ctx.fillStyle = '#D8CFC2'; ctx.fillRect(32, 154, 192, 82); // 亮瓷砖食堂地面
      ctx.fillStyle = '#7A8C99';
      ctx.fillRect(52, 166, 60, 22); ctx.fillRect(142, 166, 60, 22); // 食堂不锈钢餐桌
      ctx.fillRect(42, 198, 72, 24); ctx.fillRect(140, 198, 72, 24);
    } else {
      ctx.fillStyle = '#6A655E'; ctx.fillRect(76, 50, 104, 148);
      ctx.fillStyle = '#9E988E'; ctx.fillRect(88, 62, 80, 126);
      ctx.fillStyle = '#FFF7DC'; ctx.fillRect(98, 20, 60, 14); // 室内天花暖白灯带
      ctx.fillStyle = '#EAE3D6'; ctx.fillRect(96, 118, 64, 10);
      ctx.fillRect(96, 134, 64, 10); ctx.fillRect(96, 150, 64, 10);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.26)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(76, 50); ctx.moveTo(256, 0); ctx.lineTo(180, 50);
    ctx.moveTo(0, 256); ctx.lineTo(76, 198); ctx.moveTo(256, 256); ctx.lineTo(180, 198); ctx.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const hallBackMat = new THREE.MeshStandardMaterial({ map: makeInteriorTex(false), emissive: new THREE.Color(0xFFE5B4), emissiveIntensity: 0.34, roughness: 0.82 });
  const cantBackMat = new THREE.MeshStandardMaterial({ map: makeInteriorTex(true), emissive: new THREE.Color(0xFFEDC2), emissiveIntensity: 0.45, roughness: 0.78 });
  const frameAlumMat = MAT(0xE2E7EC, { roughness: 0.28, metalness: 0.62 });
  const doorGlassMat = MAT(0x98C6E0, { transparent: true, opacity: 0.44, roughness: 0.10, metalness: 0.22, side: THREE.DoubleSide });
  const canopyMat = MAT(0x6E767E, { roughness: 0.45, metalness: 0.35 });
  const pilasterMat = MAT(0xE6DFD3, { roughness: 0.80 });
  const sillMat = MAT(0xCFC7B8, { roughness: 0.85 });
  const addRealisticDoor = ({ x, y = 0.62, z, rotY = 0, w = 3.4, h = 2.65, name, msg, era = 'both', style = 'hall' }) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;
    // 360° 立体实心深嵌门斗：两侧实体石材门柱 + 深嵌顶檐雨棚 + 底部门槛石 + 银白铝框外廓 + 明亮纵深室内门厅（近看侧看零纸片缝！）
    box(dg, 0, h + 0.16, 0.28, w + 0.72, 0.18, 0.82, 0, { mat: canopyMat, cast: false });
    box(dg, 0, h + 0.26, 0.30, w + 0.76, 0.05, 0.86, 0, { mat: frameAlumMat, cast: false });
    for (const sx of [-w / 2 - 0.20, w / 2 + 0.20]) {
      box(dg, sx, h / 2, 0.14, 0.28, h + 0.12, 0.56, 0, { mat: pilasterMat, cast: false });
    }
    box(dg, 0, 0.05, 0.24, w + 0.68, 0.10, 0.62, 0, { mat: sillMat, cast: false });
    box(dg, 0, h + 0.05, 0.08, w + 0.30, 0.16, 0.30, 0, { mat: frameAlumMat, cast: false });
    for (const sx of [-w / 2 - 0.08, w / 2 + 0.08]) box(dg, sx, h / 2, 0.08, 0.16, h, 0.30, 0, { mat: frameAlumMat, cast: false });
    const backP = new THREE.Mesh(new THREE.PlaneGeometry(w, h), style === 'canteen' ? cantBackMat : hallBackMat);
    backP.position.set(0, h / 2, 0.02); dg.add(backP);
    // 左右两扇优雅向外微敞的透明玻璃大门（左开 32°、右开 48°，带银色四边门框、中腰防撞档与不锈钢长拉手！）
    const leafW = w * 0.48;
    for (const [side, openAng] of [[-1, -0.56], [1, 0.82]]) {
      const piv = new THREE.Group();
      piv.position.set(side * (w / 2), 0, 0.22);
      piv.rotation.y = openAng;
      const cx = -side * (leafW / 2);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.14, h - 0.18), doorGlassMat);
      pane.position.set(cx, h / 2, 0); piv.add(pane);
      box(piv, cx, h - 0.06, 0, leafW, 0.10, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, cx, 0.08, 0, leafW, 0.14, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, cx, h * 0.42, 0, leafW - 0.08, 0.08, 0.06, 0, { mat: frameAlumMat, cast: false });
      box(piv, -side * (leafW - 0.05), h / 2, 0, 0.09, h, 0.06, 0, { mat: frameAlumMat, cast: false });
      cyl(piv, -side * (leafW - 0.18), h * 0.46, 0.07, 0.02, 0.02, 0.52, 0, { mat: frameAlumMat, seg: 6, cast: false });
      dg.add(piv);
    }
    if (era === 'old') eraOld.add(dg);
    else if (era === 'new') eraNew.add(dg);
    else campus.add(dg);
    buildingDoors.push({ x, z, name, msg, era });
  };
  addRealisticDoor({ x: -0.5,  y: 1.18, z: 48.94, rotY: Math.PI,     w: 4.4, h: 2.75, name: '中学部教学楼', msg: '🚪 中学部教学楼 · 点下方「走进 老教室」或右上「更多 → 走进建筑室内」即可进入。' });
  addRealisticDoor({ x: 12.76, y: 1.31, z: 53.6,  rotY: Math.PI / 2, w: 4.2, h: 2.75, name: '中学部东侧门', msg: '🚪 中学部东侧门 · 点下方「走进 老教室」或右上「更多 → 走进建筑室内」即可进入。' });
  addRealisticDoor({ x: 26.44, y: 1.35, z: 42.0,  rotY: -Math.PI/2,  w: 4.8, h: 2.85, name: '行政楼',       msg: '🚪 已到行政楼大门厅！目前仅开放室外校园漫步，室内展厅与图书馆书架暂未开放（点下方可看实拍老照片～）' });
  addRealisticDoor({ x: 26.05, y: 0.62, z: 12.0,  rotY: -Math.PI/2,  w: 3.8, h: 2.55, name: '国际部南楼',   msg: '🚪 已到国际部大门口！目前仅支持室外漫步，教室室内暂未开放（点下方可看国际部实拍老照片～）' });
  addRealisticDoor({ x: 26.05, y: 0.62, z: -1.5,  rotY: -Math.PI/2,  w: 3.4, h: 2.55, name: '国际部北楼',   msg: '🚪 已到国际部北楼门口！目前仅支持室外漫步，点下方可看国际部实拍老照片～' });
  addRealisticDoor({ x: 28.05, y: 0.80, z: -11.5, rotY: -Math.PI/2,  w: 2.6, h: 2.35, name: '体育室',       msg: '🚪 已到国际部北侧体育室门口！里面放着羽毛球、排球与体育教学器材，暂不支持进室内～' });
  addRealisticDoor({ x: -27.80,y: 1.07, z: 15.05, rotY: 0,           w: 2.6, h: 2.20, name: '小学部教学楼', msg: '🚪 已到小学部一楼教室门口！东大门穿堂直连西侧悬空过道与蓝小操场，楼内教室暂未开放（点下方可看小学部实拍老照片～）' });
  addRealisticDoor({ x: -27.80,y: 1.07, z: 19.95, rotY: Math.PI,     w: 2.6, h: 2.20, name: '小学部南楼道', msg: '🚪 已到小学部一楼穿堂门厅！沿西侧悬空过道往北可经开放走廊直通泳池连廊，往南可通往实验楼连廊与厕所～' });
  addRealisticDoor({ x: -40.86,y: 0.62, z: 18.2,  rotY: Math.PI/2,   w: 2.8, h: 2.55, name: '小实验楼',     msg: '🚪 已到小学部独栋小实验楼门口！室内实验室暂未开放，点下方可看相关老照片～' });
  addRealisticDoor({ x: -39.86,y: 0.62, z: 32.8,  rotY: Math.PI/2,   w: 3.0, h: 2.65, name: '大实验楼',     msg: '🚪 已到工字形大实验楼连廊入口！室内理化生实验室暂未开放，点下方可看老照片～' });
  addRealisticDoor({ x: -44.2, y: 0.90, z: 41.54, rotY: 0,           w: 3.0, h: 2.60, name: '实验楼南门',   msg: '🚪 已到实验楼南大门口！室内暂未开放，点下方可看相关老照片～' });
  addRealisticDoor({ x: -41.45,y: 0.62, z: -23.5, rotY: Math.PI/2,   w: 2.4, h: 2.30, name: '配套用房',     msg: '🚪 已到西侧配套用房门口！目前仅支持室外校园漫步～' });
  addRealisticDoor({ x: 34.45, y: 1.31, z: 78.90, rotY: Math.PI,     w: 3.6, h: 2.68, name: '女生公寓', msg: '🚪 女生公寓 · 点下方「走进 学生寝室」或右上「更多 → 走进建筑室内」即可进入。' });
  addRealisticDoor({ x: -33.24,y: 0.62, z: -61.5, rotY: Math.PI/2,   w: 3.2, h: 2.60, name: '男生公寓', msg: '🚪 男生公寓 · 点下方「走进 学生寝室」或右上「更多 → 走进建筑室内」即可进入。' });
  addRealisticDoor({ x: -17.5, y: 0.62, z: -57.18,rotY: 0,           w: 4.2, h: 2.75, name: '一食堂南门', msg: '🚪 一食堂南门 · 点下方「走进 老食堂」或右上「更多 → 走进建筑室内」即可进入。', style: 'canteen' });
  addRealisticDoor({ x: -23.16,y: 0.62, z: -66.0, rotY: -Math.PI/2,  w: 3.8, h: 2.72, name: '一食堂西门', msg: '🚪 一食堂西门 · 点下方「走进 老食堂」或右上「更多 → 走进建筑室内」即可进入。', style: 'canteen' });
  addRealisticDoor({ x: -23.15,y: 0.62, z: -83.2, rotY: -Math.PI/2,  w: 3.2, h: 2.55, name: '二食堂',       msg: '🚪 已到二食堂门口！目前暂不支持进室内打菜，点下方可看食堂实拍老照片～', style: 'canteen' });
  addRealisticDoor({ x: 8.18,  y: 1.03, z: 113.4, rotY: Math.PI/2,   w: 3.6, h: 2.72, name: '音乐厅', msg: '🚪 音乐厅 · 点下方「走进 音乐厅」或右上「更多 → 走进建筑室内」即可进入。' });
  addRealisticDoor({ x: 6.0,   y: 1.03, z: -63.70,rotY: 0,           w: 4.4, h: 2.75, name: '原美乐幼儿园', msg: '🚪 已到原美乐幼儿园大门口！室内教室暂未开放，可以绕到楼后去逛逛幼儿园彩色游乐场和滑滑梯～', era: 'old' });
  addRealisticDoor({ x: 4.2,   y: 0.62, z: -62.32,rotY: 0,           w: 3.6, h: 2.65, name: '盐外附小',     msg: '🚪 已到盐外附小主楼大门口！目前仅支持室外漫步，点下方可看小学部实拍老照片～', era: 'new' });
  addRealisticDoor({ x: -34.0, y: 0.62, z: -45.36,rotY: Math.PI,     w: 2.8, h: 2.40, name: '后勤服务部',   msg: '已到后勤服务部（校园小卖部）门口！可点下方「校园小卖部」直接用跑酷金币买零食和文具～', era: 'new' });
}

// v41 零新增纹理 InstancedMesh 校园灌木球与春日樱粉月季花境加密（严守手机显存，经碰撞与道路/球场/操场/泳池安全过滤 0 冲突！）
{
  const v41IsSafeGarden = (x, z) => {
    if (x < -51 || x > 44 || z < -89 || z > 121) return false;
    if (z > 56 && x < -20) return false;
    // 避开 300m 操场及高台通道、4 片篮球场、主林荫大道、西林荫道与门前道路
    if (x > -20.5 && x < 20.5 && z > -32 && z < 32.5) return false;
    if (x > -16 && x < 22 && z > -57 && z < -37) return false;
    if (x > 13.5 && x < 22.5 && z > 30 && z < 118) return false; // 东林荫主道
    if (x > -24.0 && x < -19.2 && z > -60 && z < 46) return false; // 西通道
    if (x > -18 && x < 22 && z > 41.5 && z < 48.5) return false; // 中学部北路
    for (let i = 0; i < walkColliders.length; i++) {
      const c = walkColliders[i];
      if (x > c.minX - 0.85 && x < c.maxX + 0.85 && z > c.minZ - 0.85 && z < c.maxZ + 0.85) return false;
    }
    return true;
  };
  const shrubSpots = [];
  const flowerSpots = [];
  const pushStrip = (x0, z0, x1, z1, count, jitter = 0.55, withFlower = true) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const sx = x0 + (x1 - x0) * t + Math.sin(i * 2.7 + x0) * jitter;
      const sz = z0 + (z1 - z0) * t + Math.cos(i * 3.1 + z0) * jitter;
      if (!v41IsSafeGarden(sx, sz)) continue;
      shrubSpots.push([sx, sz, 0.52 + ((i * 37) % 10) * 0.036]);
      if (withFlower && i % 2 === 0) flowerSpots.push([sx + Math.cos(i) * 0.35, sz + Math.sin(i) * 0.35, 0.24 + (i % 3) * 0.04]);
    }
  };
  // 1) 十字喷水池四象限花坛边缘（避开十字鹅卵石路）
  pushStrip(-14.2, 33.4, -4.6, 33.4, 5, 0.25, true);
  pushStrip(4.0, 33.4, 13.0, 33.4, 5, 0.25, true);
  pushStrip(-14.2, 39.6, -4.6, 39.6, 5, 0.25, true);
  pushStrip(4.0, 39.6, 13.0, 39.6, 5, 0.25, true);
  // 2) 中学部南后方绿荫林带 & 音乐厅大花园周边
  pushStrip(-13.5, 62.5, 11.5, 62.5, 12, 0.45, true);
  pushStrip(-11.5, 96.5, 9.5, 96.5, 9, 0.55, true);
  pushStrip(-12.0, 106.0, -12.0, 118.5, 6, 0.45, true);
  // 3) 国际部东后侧枕木草坪绿带 & 行政楼南北绿角
  pushStrip(39.8, -14.0, 39.8, 22.0, 14, 0.5, true);
  pushStrip(26.5, 25.5, 41.0, 25.5, 6, 0.4, true);
  pushStrip(26.5, 55.5, 40.5, 55.5, 6, 0.4, true);
  // 4) 小学部西/南绿化带 & 校园北/西围墙绿篱补密
  shrubSpots.push([-49.8, -40.5, 0.6]); // 为北侧弧形梯间让出的灌木移植到西花园
  pushStrip(-48.5, -10.0, -48.5, 38.0, 14, 0.55, false);
  pushStrip(-48.0, -86.5, -26.0, -86.5, 8, 0.45, false);
  pushStrip(25.5, -56.0, 39.5, -56.0, 6, 0.4, true);
  pushStrip(34.0, -82.0, 34.0, -60.0, 8, 0.5, false);

  const gShrubMat = MAT(0x5A8E50, { ...vineTexOpts, roughness: 0.86 });
  const gFlowerMat = MAT(0xF4B6C2, { roughness: 0.78 });
  const shrubSolidGeo = new THREE.IcosahedronGeometry(0.92, 1);
  const shrubIM = new THREE.InstancedMesh(shrubSolidGeo, gShrubMat, Math.max(1, shrubSpots.length));
  const flowerIM = new THREE.InstancedMesh(UNIT_SPHERE_GEO, gFlowerMat, Math.max(1, flowerSpots.length));
  const dm = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const sCols = [0x4E8046, 0x5E8F52, 0x6A9A58, 0x477742];
  shrubSpots.forEach(([x, z, r], i) => {
    dm.position.set(x, 0.58 + r * 0.46, z);
    dm.scale.set(r * 1.18, r * 0.78, r * 1.12);
    dm.rotation.set(0, i * 0.7, 0);
    dm.updateMatrix();
    shrubIM.setMatrixAt(i, dm.matrix);
    cTmp.setHex(sCols[i % sCols.length]);
    shrubIM.setColorAt(i, cTmp);
  });
  shrubIM.instanceMatrix.needsUpdate = true;
  if (shrubIM.instanceColor) shrubIM.instanceColor.needsUpdate = true;
  shrubIM.receiveShadow = true;
  campus.add(shrubIM);

  const fCols = [0xF6B7C6, 0xF9D3DC, 0xF299B0, 0xF8E39A];
  flowerSpots.forEach(([x, z, r], i) => {
    dm.position.set(x, 0.92 + (i % 3) * 0.08, z);
    dm.scale.set(r * 1.1, r * 0.75, r * 1.1);
    dm.rotation.set(0, i * 1.1, 0);
    dm.updateMatrix();
    flowerIM.setMatrixAt(i, dm.matrix);
    cTmp.setHex(fCols[i % fCols.length]);
    flowerIM.setColorAt(i, cTmp);
  });
  flowerIM.instanceMatrix.needsUpdate = true;
  if (flowerIM.instanceColor) flowerIM.instanceColor.needsUpdate = true;
  campus.add(flowerIM);
  window.__v41GardenCount = { shrubs: shrubSpots.length, flowers: flowerSpots.length };
  v41IsSafeGardenRef = v41IsSafeGarden;
  window.__applyV41GardenSeason = (season) => {
    if (season === 'spring') gShrubMat.color.setHex(0xC6DC9C);
    else if (season === 'autumn') gShrubMat.color.setHex(0xD8B464);
    else if (season === 'winter') gShrubMat.color.setHex(0xE6EEF8);
    else gShrubMat.color.setHex(0xAAC8A2); // 亮基底与 instanceColor 相乘明润清透、绝不发黑！
    flowerIM.visible = (season === 'spring' || season === 'summer');
  };
  window.__applyV41GardenSeason('summer');
}

// v98 电影级校园空气感与微光氛围（斜阳丁达尔光束、梧桐金尘、夏夜水畔萤火虫、雷雨落地水花微环，严格 +0 WebGL 纹理）
const atmosphereV98 = createCampusAtmosphereV98({ parent: campus, isMobile: IS_MOBILE });

// v95 全校静态安全合批（在 6000+ 行动态师生/玩法生成前执行，天然隔离全部动态角色，严格守恒 doors=21 / snow=240 / win=74 / 21 组 GLB LOD / 四季 / 点击！）
const v95BatchStats = runStaticCampusBatcher({
  scene,
  scopeRoots: [campus, eraOld, eraNew, window.__gateOldGroup, window.__gateNewGroup, world].filter(Boolean),
  protectedRoots: [
    ...buildingLOD.getProtectedNodes(),
    ...openWindows.map((w) => w.piv),
    ...winterTwigGroups,
    ...gateBarPivots.map((p) => p?.piv || p),
    ...swingPivots.map((p) => p?.piv || p),
    ...staffParkingCars.map((c) => c.g),
    ...trafficCars.map((c) => c.g),
    ...skyBirds.map((b) => b.g),
    playBalls,
    parentDropG,
    shuttleBus,
    kinderBus,
    planeSys?.g,
    rainLines,
    petalMesh,
    snowFlakeMesh,
    leafMesh,
    autumnGroundMesh,
    atmosphereV98?.root,
    skyDome,
    nightSkyGroup,
    v56Surroundings?.surroundRoot,
    v56Surroundings?.surroundSnowGroup,
    sunkenReadersGroup,
  ],
  protectedMeshes: [
    ...snowMeshes,
    ...vineItems.map((v) => v.mesh),
    ...blossomNodes.map((b) => b.mesh),
    ...grassItems.map((g) => g.mesh),
    ...shrubItems.map((s) => s.mesh),
    ...animatedFlags.map((f) => f.mesh),
    ...waterReflectMeshes,
    ...pondIceMeshes,
    ...pondFloaters.map((f) => f?.mesh || f),
    ...waterFloaters.map((f) => f?.mesh || f),
    ...lampHalos.map((h) => h?.mesh || h),
  ],
  protectedMaterials: [
    ...teachingWinMats,
    ...dormWinMats,
    ...lampMats,
    ...carHeadMats,
    ...carTailMats,
    ...busLightMats,
    shuttleHM,
    shuttleTM,
    kinderBusObj?.hm,
    kinderBusObj?.tm,
    kinderBusObj?.beaconMat,
  ],
  clickableMeshes,
  foliageItems,
  swayTrees,
});

// 立体双腿+鞋子+男女 5:5 校服与丰富发型人物工厂（含女生盐外百褶裙+4种发型、男生校裤短发、2位2010s挑染非主流彩蛋、四季换装与迈腿摆臂动画！）
const shoeWhiteMat = MAT(0xF6F5F0, { roughness: 0.68 });
const shoeDarkMat = MAT(0x23262C, { roughness: 0.62 });
const pantNavyMat = MAT(0x25344A, { roughness: 0.82 });
const tightWinterMat = MAT(0x2B303A, { roughness: 0.85 });
const hairBlackMat = MAT(0x211A16, { roughness: 0.78 });
const hairBrownMat = MAT(0x463022, { roughness: 0.78 });
const altHairTips = [0xC93458, 0x8A38C4, 0xE2B236];
const walkingPeople = [];
// 全校 152 位人物零冗余共享平滑放样几何体常量（0 新增纹理、0 新增 DrawCall，大幅提升近中景流畅轮廓！）
const CROWD_SMOOTH_GEOS = makeCrowdSmoothGeos();
const P_LEG_GEO = CROWD_SMOOTH_GEOS.leg;
const P_SOCK_GEO = new THREE.CylinderGeometry(0.072, 0.068, 0.14, 7);
const P_SHOE_GEO = CROWD_SMOOTH_GEOS.shoe;
const P_TORSO_GEO = CROWD_SMOOTH_GEOS.torso;
const P_SKIRT_GEO = CROWD_SMOOTH_GEOS.skirt;
const P_HIP_GEO = new THREE.CylinderGeometry(0.23, 0.22, 0.22, 8);
const P_ARM_UP_GEO = CROWD_SMOOTH_GEOS.armUp;
const P_ARM_DN_GEO = CROWD_SMOOTH_GEOS.armDn;
const P_PONY_GEO = new THREE.ConeGeometry(0.11, 0.44, 6);
const P_TWIN_GEO = new THREE.ConeGeometry(0.085, 0.36, 5);
const P_SCARF_RING_GEO = new THREE.CylinderGeometry(0.22, 0.24, 0.13, 8);
const P_BOB_HAIR_GEO = new THREE.CylinderGeometry(0.24, 0.26, 0.26, 8);
// v95：全校人物五官、鞋袜、领口与短发单网格共享顶点色合批工厂（0 新增纹理，150 名普通师生立省 ~1,400 DrawCalls！）
function buildMergedColoredGeo(parts) {
  const pos = [], nrm = [], col = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4(), nm3 = new THREE.Matrix3();
  const q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), eu = new THREE.Euler(), cObj = new THREE.Color();
  for (const pt of parts) {
    const g = pt.geo.index ? pt.geo.toNonIndexed() : pt.geo;
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    p.set(pt.px || 0, pt.py || 0, pt.pz || 0);
    eu.set(pt.rx || 0, pt.ry || 0, pt.rz || 0);
    q.setFromEuler(eu);
    s.set(pt.sx ?? 1, pt.sy ?? 1, pt.sz ?? 1);
    m4.compose(p, q, s);
    nm3.getNormalMatrix(m4);
    cObj.setHex(pt.color);
    for (let i = 0; i < pAttr.count; i++) {
      v.fromBufferAttribute(pAttr, i).applyMatrix4(m4);
      pos.push(v.x, v.y, v.z);
      if (nAttr) {
        n.fromBufferAttribute(nAttr, i).applyMatrix3(nm3).normalize();
        nrm.push(n.x, n.y, n.z);
      } else {
        nrm.push(0, 1, 0);
      }
      col.push(cObj.r, cObj.g, cObj.b);
    }
    if (g !== pt.geo) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const P_EYE_GEO = new THREE.SphereGeometry(0.029, 6, 5);
const P_EYE_HI_GEO = new THREE.SphereGeometry(0.011, 5, 4);
const P_BLUSH_GEO = new THREE.SphereGeometry(0.036, 6, 4);
const P_MOUTH_GEO = new THREE.BoxGeometry(0.068, 0.016, 0.014);
const P_FACE_VC_MAT = MAT(0xFFFFFF, { vertexColors: true, roughness: 0.42 });
const P_CLOTH_VC_MAT = MAT(0xFFFFFF, { vertexColors: true, roughness: 0.78 });

function buildUnitFaceGeo(isSoft) {
  const parts = [];
  for (const sx of [-1, 1]) {
    parts.push({ geo: P_EYE_GEO, px: sx * 0.34, py: 0.06, pz: 0.92, sx: 0.95 / 0.24, sy: 1.08 / 0.24, sz: 0.65 / 0.24, color: 0x231A16 });
    parts.push({ geo: P_EYE_HI_GEO, px: sx * 0.31 + 0.008 / 0.24, py: 0.10, pz: 0.92 + 0.018 / 0.24, sx: 1 / 0.24, sy: 1 / 0.24, sz: 1 / 0.24, color: 0xFFFFFF });
    if (isSoft) {
      parts.push({ geo: P_BLUSH_GEO, px: sx * 0.54, py: -0.12, pz: 0.92 - 0.02 / 0.24, sx: 1.1 / 0.24, sy: 0.65 / 0.24, sz: 0.45 / 0.24, color: 0xF0A2A0 });
    }
  }
  parts.push({ geo: P_MOUTH_GEO, px: 0, py: -0.30, pz: 0.92 + 0.005 / 0.24, sx: 1 / 0.24, sy: 1 / 0.24, sz: 1 / 0.24, color: 0xC86B64 });
  return buildMergedColoredGeo(parts);
}
const P_FACE_PLAIN_GEO = buildUnitFaceGeo(false);
const P_FACE_SOFT_GEO = buildUnitFaceGeo(true);

// 合并女生白袜+鞋（浅鞋/深鞋 2 份共享几何）与男女校服领口+领结（4 份共享几何）与男生双层短发帽（1 份共享几何）
const P_GIRL_SOCK_SHOE_WHITE = buildMergedColoredGeo([
  { geo: P_SOCK_GEO, py: -0.40, color: 0xF6F5F0 },
  { geo: P_SHOE_GEO, py: -0.51, pz: 0.045, color: 0xF6F5F0 },
]);
const P_GIRL_SOCK_SHOE_DARK = buildMergedColoredGeo([
  { geo: P_SOCK_GEO, py: -0.40, color: 0xF6F5F0 },
  { geo: P_SHOE_GEO, py: -0.51, pz: 0.045, color: 0x23262C },
]);
const P_COLLAR_GEOS = {
  schG: buildMergedColoredGeo([
    { geo: UNIT_BOX_GEO, py: 1.235, pz: 0.135, sx: 0.20, sy: 0.083, sz: 0.052, color: 0x254572 },
    { geo: UNIT_BOX_GEO, py: 1.146, pz: 0.17, sx: 0.116, sy: 0.053, sz: 0.026, color: 0xB83A3A },
  ]),
  schB: buildMergedColoredGeo([
    { geo: UNIT_BOX_GEO, py: 1.235, pz: 0.135, sx: 0.20, sy: 0.083, sz: 0.052, color: 0x254572 },
    { geo: UNIT_BOX_GEO, py: 1.146, pz: 0.17, sx: 0.05, sy: 0.16, sz: 0.026, color: 0x243B5C },
  ]),
  casG: buildMergedColoredGeo([
    { geo: UNIT_BOX_GEO, py: 1.235, pz: 0.135, sx: 0.20, sy: 0.083, sz: 0.052, color: 0xFAF8F3 },
    { geo: UNIT_BOX_GEO, py: 1.146, pz: 0.17, sx: 0.116, sy: 0.053, sz: 0.026, color: 0xB83A3A },
  ]),
  casB: buildMergedColoredGeo([
    { geo: UNIT_BOX_GEO, py: 1.235, pz: 0.135, sx: 0.20, sy: 0.083, sz: 0.052, color: 0xFAF8F3 },
    { geo: UNIT_BOX_GEO, py: 1.146, pz: 0.17, sx: 0.05, sy: 0.16, sz: 0.026, color: 0x243B5C },
  ]),
};
const P_BOY_HAIR_CAP_GEO = buildMergedColoredGeo([
  { geo: UNIT_SPHERE_GEO, py: 1.58, pz: -0.05, sx: 0.252, sy: 0.252 * 0.88, sz: 0.252, color: 0xFFFFFF },
  { geo: UNIT_SPHERE_GEO, py: 1.65, pz: 0.04, sx: 0.215 * 1.05, sy: 0.215 * 0.52, sz: 0.215 * 0.85, color: 0xFFFFFF },
]);

function addFaceFeatures(g, headY, headR = 0.24, isSoft = false) {
  const fm = new THREE.Mesh(isSoft ? P_FACE_SOFT_GEO : P_FACE_PLAIN_GEO, P_FACE_VC_MAT);
  fm.position.set(0, headY, 0);
  fm.scale.setScalar(headR);
  g.add(fm);
}

function makePerson(shirtColor, scale = 0.92, withSkirt = null, customUmb = null, opts = {}) {
  const g = new THREE.Group();
  const pidx = seasonalPeople.length;
  // 未指定性别时自动按 5:5 男女均衡混合！
  const isGirl = withSkirt === null ? (pidx % 2 === 1) : Boolean(withSkirt);
  const schoolShirt=shirtCols.includes(shirtColor);
  const bodyMat = MAT(schoolShirt?0xF5F6F1:shirtColor);
  const sleeveMat = MAT(schoolShirt?0x26558B:shirtColor);
  const skirtCol = (pidx % 3 === 0) ? 0x7A2E3A : 0x263854; // 盐外经典深蓝/酒红格百褶校服裙
  const legSkinOrTight = isGirl ? skinToneMat : pantNavyMat;

  // 1) 左右立体双腿与小白鞋/皮鞋（支持走路自然迈腿动画！v95 合并女生袜+鞋为单网格减 DrawCall）
  const legL = new THREE.Group(); legL.position.set(-0.125, 0.56, 0);
  const legR = new THREE.Group(); legR.position.set( 0.125, 0.56, 0);
  const makeLeg = (lg) => {
    const legMesh = new THREE.Mesh(P_LEG_GEO, legSkinOrTight);
    legMesh.position.y = -0.24; legMesh.castShadow = !IS_MOBILE; lg.add(legMesh);
    if (isGirl) {
      const sockShoe = new THREE.Mesh(pidx % 2 ? P_GIRL_SOCK_SHOE_DARK : P_GIRL_SOCK_SHOE_WHITE, P_CLOTH_VC_MAT);
      lg.add(sockShoe);
    } else {
      const shoe = new THREE.Mesh(P_SHOE_GEO, shoeWhiteMat);
      shoe.position.set(0, -0.51, 0.045); lg.add(shoe);
    }
    return legMesh;
  };
  const legMeshL = makeLeg(legL);
  const legMeshR = makeLeg(legR);
  g.add(legL, legR);

  // 2) 合身上衣校服躯干 + 合并白翻领/领结 + 女生立体百褶短裙
  const body = new THREE.Mesh(P_TORSO_GEO, bodyMat);
  body.position.y = 0.94; body.castShadow = true; g.add(body);
  const collarKey = (schoolShirt ? 'sch' : 'cas') + (isGirl ? 'G' : 'B');
  g.add(new THREE.Mesh(P_COLLAR_GEOS[collarKey], P_CLOTH_VC_MAT));
  if (isGirl) {
    const skirt = new THREE.Mesh(P_SKIRT_GEO, MAT(skirtCol, { roughness: 0.84 }));
    skirt.position.y = 0.62; skirt.castShadow = !IS_MOBILE; g.add(skirt);
  } else {
    // 男生腰胯衔接裤头
    const hip = new THREE.Mesh(P_HIP_GEO, pantNavyMat);
    hip.position.y = 0.64; g.add(hip);
  }

  // 3) 左右立体手臂（上袖 + 下小臂：盛夏短袖露小臂 / 春秋长袖校服 / 冬雪厚羽绒服+围巾！）
  const armL = new THREE.Group(); armL.position.set(-0.30, 1.12, 0);
  const armR = new THREE.Group(); armR.position.set( 0.30, 1.12, 0);
  const upL = new THREE.Mesh(P_ARM_UP_GEO, sleeveMat); upL.position.y = -0.10; armL.add(upL);
  const upR = new THREE.Mesh(P_ARM_UP_GEO, sleeveMat); upR.position.y = -0.10; armR.add(upR);
  const foreL = new THREE.Mesh(P_ARM_DN_GEO, skinToneMat); foreL.position.y = -0.31; armL.add(foreL);
  const foreR = new THREE.Mesh(P_ARM_DN_GEO, skinToneMat); foreR.position.y = -0.31; armR.add(foreR);
  g.add(armL, armR);

  // 4) 冬日彩色暖围巾（冬雪天自动显现！）
  const scarf = new THREE.Group();
  const scCol = scarfPalette[pidx % scarfPalette.length];
  const scRing = new THREE.Mesh(P_SCARF_RING_GEO, MAT(scCol)); scRing.position.y = 1.27; scarf.add(scRing);
  box(scarf, 0.09, 1.09, 0.20, 0.12, 0.30, 0.07, scCol, { rz: -0.12, cast: false });
  scarf.visible = false;
  g.add(scarf);

  // 5) 头部与男女丰富发型（清秀圆豆眼五官 + 柔和圆润贴合发型 + 2 位 2010s 挑染非主流彩蛋，彻底消除“一条黑直线怪眼睛”！）
  sphere(g, 0, 1.49, 0, 0.24, 0xF2CCA6, { cast: false });
  addFaceFeatures(g, 1.49, 0.24, isGirl);
  const hMat = (pidx % 5 === 0) ? hairBrownMat : hairBlackMat;
  if (opts.altHair) {
    // 2010 年代盐外怀旧彩蛋：夸张炸毛刺猬/斜长刘海挑染非主流发型！
    const tipMat = MAT(altHairTips[pidx % altHairTips.length], { roughness: 0.72 });
    sphere(g, 0, 1.56, -0.04, 0.26, 0, { mat: hMat, cast: false });
    for (let si = 0; si < 7; si++) {
      const ang = (si / 7) * Math.PI * 2;
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.30, 5), si % 2 === 0 ? tipMat : hMat);
      spk.position.set(Math.cos(ang) * 0.17, 1.72 + (si % 2) * 0.06, Math.sin(ang) * 0.17 - 0.03);
      spk.rotation.set(Math.sin(ang) * 0.65, 0, -Math.cos(ang) * 0.65);
      g.add(spk);
    }
    box(g, 0.10, 1.60, 0.19, 0.18, 0.11, 0.07, 0, { mat: tipMat, rz: -0.42, cast: false });
  } else if (isGirl) {
    const hStyle = pidx % 4;
    sphere(g, 0, 1.56, -0.05, 0.255, 0, { mat: hMat, cast: false });
    if (hStyle === 0) {
      const pony = new THREE.Mesh(P_PONY_GEO, hMat);
      pony.position.set(0, 1.46, -0.28); pony.rotation.x = 0.38; g.add(pony);
    } else if (hStyle === 1) {
      box(g, 0, 1.24, -0.14, 0.42, 0.56, 0.18, 0, { mat: hMat, cast: false });
    } else if (hStyle === 2) {
      for (const sx of [-0.24, 0.24]) {
        const tp = new THREE.Mesh(P_TWIN_GEO, hMat);
        tp.position.set(sx, 1.42, -0.10); tp.rotation.z = sx > 0 ? -0.32 : 0.32; g.add(tp);
      }
    } else {
      const bob = new THREE.Mesh(P_BOB_HAIR_GEO, hMat);
      bob.position.set(0, 1.44, -0.06); g.add(bob);
    }
  } else {
    // 男生清爽圆润贴合短发帽（v95 双层合并为 1 个共享网格）
    const boyHair = new THREE.Mesh(P_BOY_HAIR_CAP_GEO, hMat);
    boyHair.castShadow = false;
    g.add(boyHair);
  }

  const umb = makeUmbrella(customUmb ?? umbCols[umbIdx++ % umbCols.length], customUmb === 0xBCE0F5);
  g.add(umb); g.userData.umbrella = umb;
  g.userData.armL = armL; g.userData.armR = armR;
  g.userData.legL = legL; g.userData.legR = legR;
  g.userData.isGirl = isGirl;
  g.userData.bodyTier = opts.tier || (scale <= 0.78 ? 'primary' : 'secondary');
  g.userData.shoulderWidth = scale <= 0.78 ? 0.50 : 0.60;
  g.userData.legLength = scale <= 0.78 ? 0.46 : 0.58;
  g.userData.heightScale = scale;
  seasonalPeople.push({
    body, sleeveMat, forearms: [foreL, foreR], scarf,
    girlLegs: isGirl ? [legMeshL, legMeshR] : null,
    summerCol: schoolShirt?0xF5F6F1:shirtColor,
    sleeveColor: schoolShirt?0x26558B:null,
    autumnCol: schoolShirt?0xDEEAF3:shirtColor,
    winterCol: winterCoatPalette[pidx % winterCoatPalette.length],
  });
  walkingPeople.push({ g, legL, legR, armL, armR, phase: pidx * 1.15, lastX: 0, lastZ: 0 });
  g.scale.setScalar(scale); campus.add(g); return g;
}
function makeTeacherPerson(suitColor, folderColor = 0xC84638, gender = null) {
  const g = new THREE.Group();
  const pidx = seasonalPeople.length;
  const isFemale = gender === 'female' ? true : (gender === 'male' ? false : (pidx % 2 === 1));
  // 老师明显更高挑修长（男老师 1.15 / 女老师 1.10，显著高于中学生 0.88–0.92！）
  const legL = new THREE.Group(); legL.position.set(-0.125, 0.66, 0);
  const legR = new THREE.Group(); legR.position.set( 0.125, 0.66, 0);
  let legMeshL, legMeshR, skirtMat = null, summerSkirtCol = null, winterSkirtCol = null;
  if (isFemale) {
    // 优雅女老师：修长双腿 + 黑色小低跟鞋 + 剪裁优雅过膝长裙（冬自动换深色修身打底裤与暖呢长裙）
    for (const [idx, lg] of [legL, legR].entries()) {
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.58, 8), skinToneMat);
      lm.position.y = -0.29; lm.castShadow = true; lg.add(lm);
      if (idx === 0) legMeshL = lm; else legMeshR = lm;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.23), shoeDarkMat);
      sh.position.set(0, -0.60, 0.05); lg.add(sh);
    }
    summerSkirtCol = suitColor;
    winterSkirtCol = 0x3A2E35;
    skirtMat = MAT(summerSkirtCol, { roughness: 0.84 });
    const dressSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.62, 14), skirtMat);
    dressSkirt.position.y = 0.66; dressSkirt.castShadow = true; g.add(dressSkirt);
  } else {
    // 挺拔男老师：深色修身西裤 + 亮黑皮鞋
    for (const lg of [legL, legR]) {
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.074, 0.58, 8), pantNavyMat);
      lm.position.y = -0.29; lm.castShadow = true; lg.add(lm);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.09, 0.26), shoeDarkMat);
      sh.position.set(0, -0.60, 0.055); lg.add(sh);
    }
  }
  g.add(legL, legR);

  const coatMat = MAT(suitColor, { roughness: 0.82 });
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(isFemale ? 0.225 : 0.265, 0.48, 4, 10), coatMat);
  coat.position.y = 1.12; coat.castShadow = true; g.add(coat);
  if (isFemale) {
    // 柔美米白翻领/丝巾领口 + 修身腰带细节
    box(g, 0, 1.32, 0.19, 0.18, 0.20, 0.09, 0xFAF6EE, { cast: false });
    cyl(g, 0, 0.94, 0, 0.235, 0.235, 0.06, 0x4A362C, { seg: 12, cast: false });
  } else {
    // 男老师白衬衣领口 + 深色领带
    box(g, 0, 1.32, 0.22, 0.20, 0.28, 0.10, 0xFAF8F3, { cast: false });
    box(g, 0, 1.24, 0.275, 0.055, 0.26, 0.03, 0x7A2A2A, { cast: false });
  }

  const armL = new THREE.Group(); armL.position.set(isFemale ? -0.28 : -0.33, 1.28, 0);
  const armR = new THREE.Group(); armR.position.set(isFemale ?  0.28 :  0.33, 1.28, 0);
  const sleeveMat = MAT(suitColor, { roughness: 0.82 });
  const foreMeshes = [];
  for (const ag of [armL, armR]) {
    const up = new THREE.Mesh(new THREE.CylinderGeometry(isFemale ? 0.064 : 0.076, isFemale ? 0.056 : 0.068, 0.26, 7), sleeveMat);
    up.position.y = -0.13; ag.add(up);
    const fm = new THREE.Mesh(new THREE.CylinderGeometry(isFemale ? 0.052 : 0.062, isFemale ? 0.044 : 0.054, 0.25, 7), sleeveMat);
    fm.position.y = -0.36; ag.add(fm);
    foreMeshes.push(fm);
  }
  // 道具区分：男老师右手夹/提一只立体深棕真皮公文包（带金属提手与双金扣），女老师自然提优雅教案/手包！
  if (!isFemale) {
    const brief = new THREE.Group();
    brief.position.set(0.08, -0.46, 0.05);
    box(brief, 0, 0, 0, 0.14, 0.34, 0.48, 0x4D3020);
    box(brief, 0.072, 0.07, 0, 0.02, 0.12, 0.46, 0x3D2417, { cast: false });
    box(brief, 0.082, 0.02, -0.12, 0.02, 0.05, 0.04, 0xD8B45C, { cast: false });
    box(brief, 0.082, 0.02,  0.12, 0.02, 0.05, 0.04, 0xD8B45C, { cast: false });
    box(brief, 0, 0.20, 0, 0.04, 0.08, 0.16, 0x2F1D12, { cast: false });
    armR.add(brief);
  } else {
    const tote = new THREE.Group();
    tote.position.set(0.04, -0.44, 0.06);
    box(tote, 0, 0, 0, 0.11, 0.28, 0.32, folderColor);
    box(tote, 0, 0.16, 0, 0.03, 0.09, 0.14, 0x3B2B22, { cast: false });
    armR.add(tote);
  }
  g.add(armL, armR);

  const scarf = new THREE.Group();
  cyl(scarf, 0, 1.44, 0, 0.22, 0.25, 0.14, isFemale ? 0xC64E4A : 0x6E2A28, { seg: 10, cast: false });
  scarf.visible = false;
  g.add(scarf);

  // 头部与鲜明男女发型（清秀圆豆眼五官 + 女老师飘逸黑长直长发；男老师圆润稳重短发，去除硬横条！）
  sphere(g, 0, 1.70, 0, 0.235, 0xF2CCA6);
  addFaceFeatures(g, 1.70, 0.235, isFemale);
  sphere(g, 0, 1.78, -0.05, 0.245, 0, { mat: hairBlackMat, cast: false });
  if (isFemale) {
    // 柔顺黑长直背发（自然垂至肩背下方，层次舒展）+ 两侧黑长直顺滑垂发
    box(g, 0, 1.38, -0.14, 0.42, 0.72, 0.14, 0, { mat: hairBlackMat, cast: false });
    box(g, 0, 1.06, -0.15, 0.38, 0.22, 0.10, 0, { mat: hairBlackMat, cast: false });
    box(g, -0.19, 1.46, -0.01, 0.10, 0.50, 0.14, 0, { mat: hairBlackMat, cast: false });
    box(g,  0.19, 1.46, -0.01, 0.10, 0.50, 0.14, 0, { mat: hairBlackMat, cast: false });
  } else {
    sphere(g, 0, 1.84, 0.03, 0.215, 0, { mat: hairBlackMat, sx: 1.04, sy: 0.50, sz: 0.85, cast: false });
  }

  const umb = makeUmbrella(isFemale ? 0x8F4A58 : 0x2A3644);
  umb.position.y = 0.18;
  g.add(umb); g.userData.umbrella = umb;
  g.userData.legL = legL; g.userData.legR = legR;
  g.userData.armL = armL; g.userData.armR = armR;
  g.userData.isFemaleTeacher = isFemale;
  g.userData.bodyTier = 'teacher';
  g.userData.shoulderWidth = isFemale ? 0.56 : 0.66;
  g.userData.legLength = 0.66;
  g.userData.heightScale = isFemale ? 1.10 : 1.15;
  // Keep the low-detail silhouette at distance. Near staff share the articulated guide rig.
  const sport = suitColor===0xB84A39;
  g.userData.staffScarf = scarf;
  g.userData.staff = {
    low:g.children.filter(c=>c!==umb), variants:new Map(),
    profile:{
      adult:true, style:sport?'sport':isFemale?'longcoat':'briefcase',
      cut:sport?'crop':isFemale?(suitColor===0x36586A?'bun':suitColor===0x8C4A52?'long':'bob'):'side',
      slim:isFemale, noHairRibbon:true, glasses:!sport && (!isFemale || suitColor===0x3C6458),
      handTote:isFemale, whiteShoes:sport, hair:0x2f231f, skin:0xf1c7a3,
      shirt:suitColor, pants:0x293746, skirtColor:suitColor, bagColor:0x75472f,
      winterColor:isFemale?0x6c3d42:0x27303c, scarfColor:folderColor,
      height:1.03, widthScale:.95
    }
  };
  seasonalPeople.push({
    body: coat, sleeveMat, forearms: isFemale ? foreMeshes : null, scarf,
    girlLegs: isFemale ? [legMeshL, legMeshR] : null,
    skirtMat, summerSkirtCol, winterSkirtCol,
    summerCol: suitColor, autumnCol: suitColor, winterCol: isFemale ? 0x7A4842 : 0x232B38,
  });
  walkingPeople.push({ g, legL, legR, armL, armR, phase: pidx * 1.4, lastX: 0, lastZ: 0 });
  g.scale.setScalar(isFemale ? 1.10 : 1.15); campus.add(g); return g;
}

const students = [];
const shirtCols = [0x365980, 0xF2EFEA, 0x4E7A9C, 0xDCE5EE, 0x3D6A62];
// 35 名操场集合方阵同学（36 格严格预留 block=1, r=2, c=2 即 (2.1, 3.0) 给女生主角，零重叠！且带集合入场与全员解散跑回教室动画！）
const HERO_FLAG_X = 2.1, HERO_FLAG_Z = 3.0;
let peCount = 0;
for (let slot = 0; slot < 36; slot++) {
  const block = Math.floor(slot / 12), idx = slot % 12;
  const r = Math.floor(idx / 4), c = idx % 4;
  if (block === 1 && r === 2 && c === 2) continue; // 专门留给扎马尾女生主角的空位！
  const g = makePerson(shirtCols[slot % shirtCols.length], 0.88);
  const flagX = -5.5 + c * 3.8;
  const flagZ = -13.5 + block * 11.5 + r * 2.5;
  // 按方阵分配各自教学楼大门（解散后全员跟主角一起冲回中学部/小学部/国际部教室，绝不瞬间消失！）
  let doorX = -0.5 + (c - 1.5) * 2.8, doorZ = 44.5;
  if (block === 0 && c < 2) { doorX = -22; doorZ = 4 + r * 4; }
  else if (block === 0 && c >= 2) { doorX = 21; doorZ = 2 + r * 4; }
  const isPeSlot = peCount < 16;
  const peCol = peCount % 4, peRow = Math.floor(peCount / 4);
  if (isPeSlot) peCount++;
  students.push({
    g, role: isPeSlot ? 'pe' : 'flagOnly',
    flagX, flagZ, doorX, doorZ,
    stagger: (slot % 7) * 0.22,
    homeX: -4.5 + peCol * 3.0, homeZ: -6 + peRow * 4.0,
    tx: 0, tz: 0, speed: 2.2, phase: slot * 0.7,
  });
}
// 2 名国旗护卫队升旗手（白衬衣红绶带，升旗入场列队、礼毕后一同退场！）
const flagGuards = [];
for (const [idx, fz] of [[-10.8], [10.8]].entries()) {
  const g = makePerson(0xFAF8F3, 0.94);
  box(g, 0, 0.92, 0.18, 0.16, 0.65, 0.32, 0xD23028, { rz: 0.45 });
  g.position.set(-16.8, 0.58, fz[0]); g.rotation.y = -Math.PI / 2;
  flagGuards.push({ g, fz: fz[0], doorX: -3.5 + idx * 6.0, doorZ: 44.5 });
}
// 12 名打篮球同学（北左场 4 人 + 北右场 4 人 + 南球场 4 人，初始化即站在对应球场球旁，与 3 颗篮球严格一一绑定！）
for (const [court, zx, zz, rx, rz, sp] of [
  ['northL', -7, -45, 4.2, 3.2, 3.1],
  ['northR',  7, -51, 4.2, 3.2, 3.1],
  ['south',  33.6,  99, 4.2, 3.2, 2.9],
]) {
  for (let i = 0; i < 4; i++) {
    const g = makePerson(shirtCols[(i + (court === 'northR' ? 1 : court === 'south' ? 2 : 0)) % shirtCols.length], 0.90);
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const sx = zx + Math.cos(a) * 2.6, sz = zz + Math.sin(a) * 2.2;
    g.position.set(sx, 0.58, sz);
    g.rotation.y = Math.atan2(zx - sx, zz - sz);
    const tx = zx + Math.cos(a + 1.4) * 3.0, tz = zz + Math.sin(a + 1.4) * 2.4;
    students.push({ g, role: 'bball', court, zx, zz, rx, rz, tx, tz, speed: sp, phase: i * 1.9 + rnd() * 2 });
  }
}
// 行政楼广场 2 组 4 位同学真实挥拍打乒乓球（手持红黑双面球拍 + 醒目亮橙乒乓球真实过网落台弹跳 + 左右移步挥拍抽杀！）
const pingPongMatches = [];
{
  const ppHandleMat = MAT(0xC99862, { roughness: 0.78 });
  const ppRedMat = MAT(0xD6362C, { roughness: 0.45 });
  const ppBlkMat = MAT(0x20242A, { roughness: 0.48 });
  const ppBallMat = MAT(0xFF9E2C, { roughness: 0.32, emissive: 0xFF8C1A, emissiveIntensity: 0.25 });
  const ppPadGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.024, 12);
  const ppBallGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const makePaddle = () => {
    const pg = new THREE.Group();
    cyl(pg, 0, 0.08, 0, 0.022, 0.026, 0.16, 0, { mat: ppHandleMat, seg: 6, cast: false });
    const redFace = new THREE.Mesh(ppPadGeo, ppRedMat);
    redFace.rotation.x = Math.PI / 2; redFace.position.set(0, 0.24, 0.008); pg.add(redFace);
    const blkFace = new THREE.Mesh(ppPadGeo, ppBlkMat);
    blkFace.rotation.x = Math.PI / 2; blkFace.position.set(0, 0.24, -0.008); pg.add(blkFace);
    pg.position.set(0, -0.40, 0.06);
    pg.rotation.x = Math.PI * 0.42;
    return pg;
  };
  for (const [ti, tz] of [[0, 29.8], [1, 34.3]]) {
    const p1 = makePerson(shirtCols[(ti * 2) % shirtCols.length], 0.90, ti === 1);
    const p2 = makePerson(shirtCols[(ti * 2 + 1) % shirtCols.length], 0.90, ti === 0);
    p1.userData.armR.add(makePaddle());
    p2.userData.armR.add(makePaddle());
    p1.userData.customPose = true; p2.userData.customPose = true;
    p1.position.set(24.4, 0.62, tz - 1.32); p1.rotation.y = 0;
    p2.position.set(24.4, 0.62, tz + 1.32); p2.rotation.y = Math.PI;
    const ball = new THREE.Mesh(ppBallGeo, ppBallMat);
    ball.position.set(24.4, 1.48, tz);
    campus.add(ball);
    pingPongMatches.push({ p1, p2, ball, cx: 24.4, cz: tz, z1: tz - 1.15, z2: tz + 1.15, phase: ti * 1.9 });
  }
}
for (let i = 0; i < 2; i++) {
  const g = makePerson(shirtCols[i + 2], 0.88);
  g.position.set(-34 + i * 2.2, 0.58, -45.6); g.rotation.y = i === 0 ? 1.2 : -1.2;
  students.push({ g, role: 'shop', fixed: true, phase: i * 2 });
}
// 校园青春生活微剧场：①操场南红半圆区 4 人挥拍打羽毛球 + 2 颗飞舞小白球 ②长凳坐着看书/并肩聊天/仰躺晒太阳 ③路边与英语角捧书看书 ④广场 3 人甩动 3D 跳绳 ⑤树荫角落 3 人低头围玩亮屏掌上游戏机 ⑥冬雪天操场 3 名厚棉服围巾赏雪同学！
const badmintonMatches = [];
{
  const racketShaftMat = MAT(0x2B2F36, { roughness: 0.4 });
  const racketRingMat = MAT(0xD8483E, { roughness: 0.45 });
  const racketNetMat = MAT(0xFAF8F3, { transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  const makeRacket = () => {
    const rg = new THREE.Group();
    cyl(rg, 0, 0.26, 0, 0.02, 0.024, 0.52, 0, { mat: racketShaftMat, seg: 6, cast: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 6, 16), racketRingMat);
    ring.scale.set(0.84, 1.18, 1); ring.position.y = 0.68; rg.add(ring);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.18, 14), racketNetMat);
    mesh.scale.set(0.84, 1.18, 1); mesh.position.y = 0.68; rg.add(mesh);
    rg.position.set(0, -0.42, 0.08);
    rg.rotation.x = Math.PI * 0.42;
    return rg;
  };
  const makeShuttle = () => {
    const sg = new THREE.Group();
    sphere(sg, 0, 0, 0, 0.075, 0xFAF6EE, { cast: false });
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8, 1, true), MAT(0xFFFFFF, { side: THREE.DoubleSide }));
    skirt.position.y = 0.12; skirt.rotation.x = Math.PI; sg.add(skirt);
    campus.add(sg);
    return sg;
  };
  for (const [mi, ncx] of [[-0.5], [4.6]].entries()) {
    const p1 = makePerson(shirtCols[(mi * 2) % shirtCols.length], 0.90, mi === 1);
    const p2 = makePerson(shirtCols[(mi * 2 + 1) % shirtCols.length], 0.90, mi === 0);
    p1.userData.armR.add(makeRacket());
    p2.userData.armR.add(makeRacket());
    p1.position.set(ncx[0], 0.64, 18.2); p1.rotation.y = 0;
    p2.position.set(ncx[0], 0.64, 23.0); p2.rotation.y = Math.PI;
    p1.userData.customPose = true; p2.userData.customPose = true;
    const shuttle = makeShuttle();
    badmintonMatches.push({ p1, p2, shuttle, cx: ncx[0], z1: 18.2, z2: 23.0, phase: mi * 2.4 });
  }
}

function makeOpenBook(coverCol = 0x2F6690) {
  const bg = new THREE.Group();
  box(bg, -0.14, 0, 0, 0.26, 0.03, 0.34, coverCol, { rz: 0.24, cast: false });
  box(bg,  0.14, 0, 0, 0.26, 0.03, 0.34, coverCol, { rz: -0.24, cast: false });
  box(bg, -0.13, 0.022, 0, 0.23, 0.02, 0.30, 0xFAF7EE, { rz: 0.24, cast: false });
  box(bg,  0.13, 0.022, 0, 0.23, 0.02, 0.30, 0xFAF7EE, { rz: -0.24, cast: false });
  return bg;
}
function makeHandheldConsole() {
  const cg = new THREE.Group();
  box(cg, 0, 0, 0, 0.34, 0.16, 0.045, 0x242830, { cast: false });
  box(cg, -0.14, 0, 0.005, 0.07, 0.15, 0.05, 0x3582C4, { cast: false });
  box(cg,  0.14, 0, 0.005, 0.07, 0.15, 0.05, 0xD94B40, { cast: false });
  const scrMat = new THREE.MeshStandardMaterial({ color: 0x62E6FF, emissive: 0x42D2F5, emissiveIntensity: 1.4, roughness: 0.2 });
  box(cg, 0, 0, 0.026, 0.19, 0.11, 0.01, 0, { mat: scrMat, cast: false });
  return { cg, scrMat };
}

const campusLifeActors = [];
{
  const makeSeatedPerson = (shirtCol, x, z, ry, mode = 'book', withSkirt = false) => {
    const p = makePerson(shirtCol, 0.88, withSkirt);
    // 坐姿：双腿向前屈膝垂于木长凳面，隐藏原有直立脚部防穿透地面
    p.position.set(x, 0.56, z);
    p.rotation.y = ry;
    if (p.userData.legL) { p.userData.legL.rotation.x = -1.42; p.userData.legL.position.set(-0.13, 0.54, 0.08); }
    if (p.userData.legR) { p.userData.legR.rotation.x = -1.42; p.userData.legR.position.set( 0.13, 0.54, 0.08); }
    if (mode === 'book') {
      p.userData.armL.rotation.x = -0.88; p.userData.armR.rotation.x = -0.88;
      const bk = makeOpenBook(0x2D5F8A); bk.position.set(0, 0.96, 0.44); bk.rotation.x = 0.45; p.add(bk);
    } else if (mode === 'console') {
      p.userData.armL.rotation.x = -0.92; p.userData.armR.rotation.x = -0.92;
      const hc = makeHandheldConsole(); hc.cg.position.set(0, 0.96, 0.42); hc.cg.rotation.x = -0.45; p.add(hc.cg);
      p.userData.consoleMat = hc.scrMat;
    } else {
      p.userData.armL.rotation.x = -0.45; p.userData.armR.rotation.x = -0.45;
    }
    campusLifeActors.push({ g: p, kind: 'bench', phase: rnd() * 6 });
    p.userData.customPose = true;
    return p;
  };
  makeSeatedPerson(0xF2EFEA, 14.52, 77.0, Math.PI / 2, 'book', true);
  makeSeatedPerson(0x365980, 14.52, 85.45, Math.PI / 2 - 0.12, 'console', false);
  makeSeatedPerson(0x4E7A9C, 14.52, 86.55, Math.PI / 2 + 0.18, 'chat', false);
  {
    const ly = makePerson(0xDCE5EE, 0.88, false);
    ly.position.set(20.42, 1.18, 72.0);
    ly.rotation.set(Math.PI / 2, 0, 0);
    ly.userData.armL.rotation.x = -2.4; ly.userData.armR.rotation.x = -2.4;
    ly.userData.customPose = true;
    box(ly, 0, 1.56, -0.26, 0.36, 0.42, 0.18, 0x2B5446, { cast: false });
    campusLifeActors.push({ g: ly, kind: 'bench', phase: 1.5 });
  }
  {
    const sp = makeSeatedPerson(0x3D6A62, 18.0, 6.5, -Math.PI / 2, 'book', true);
    sp.position.y = 0.55 + 0.92 + 0.14;
  }
  for (const [rx, rz, rry, col] of [[8.8, 35.4, 0.5, 0x365980], [14.8, 36.2, -1.2, 0xF2EFEA]]) {
    const rd = makePerson(col, 0.88, col === 0xF2EFEA);
    rd.position.set(rx, 0.62, rz); rd.rotation.y = rry;
    rd.userData.armL.rotation.x = -0.82; rd.userData.armR.rotation.x = -0.82;
    rd.userData.customPose = true;
    const bk = makeOpenBook(0xB84A39); bk.position.set(0, 1.02, 0.42); bk.rotation.x = 0.38; rd.add(bk);
    campusLifeActors.push({ g: rd, kind: 'read', baseX: rx, baseZ: rz, phase: rnd() * 6 });
  }
}

const jumpRopeScene = (() => {
  const cx = 4.2, cz = 41.6;
  const tL = makePerson(0x4E7A9C, 0.88, true);
  const tR = makePerson(0xF2EFEA, 0.88, false);
  const jmp = makePerson(0x365980, 0.88, true);
  tL.userData.customPose = true; tR.userData.customPose = true; jmp.userData.customPose = true;
  tL.position.set(cx - 2.3, 0.61, cz); tL.rotation.y = Math.PI / 2;
  tR.position.set(cx + 2.3, 0.61, cz); tR.rotation.y = -Math.PI / 2;
  jmp.position.set(cx, 0.61, cz); jmp.rotation.y = 0;
  const ropePts = new Float32Array(17 * 3);
  const ropeGeo = new THREE.BufferGeometry();
  ropeGeo.setAttribute('position', new THREE.BufferAttribute(ropePts, 3));
  const ropeLine = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0xE86F48 }));
  campus.add(ropeLine);
  return { cx, cz, tL, tR, jmp, ropeLine, ropeGeo };
})();

const handheldSquad = (() => {
  const cx = -16.6, cz = 46.8;
  const p0 = makePerson(0x365980, 0.86, false, null, { altHair: true }); // 非主流挑染彩蛋 #1：树荫摸鱼掌机队长！
  const p1 = makePerson(0xDCE5EE, 0.86, false);
  const p2 = makePerson(0x3D6A62, 0.86, true);
  p0.userData.customPose = true; p1.userData.customPose = true; p2.userData.customPose = true;
  p0.position.set(cx, 0.56, cz); p0.rotation.y = 0;
  p1.position.set(cx - 0.72, 0.56, cz + 0.42); p1.rotation.y = Math.PI * 0.65;
  p2.position.set(cx + 0.72, 0.56, cz + 0.42); p2.rotation.y = -Math.PI * 0.65;
  p0.userData.armL.rotation.x = -0.95; p0.userData.armR.rotation.x = -0.95;
  const hc = makeHandheldConsole();
  hc.cg.position.set(0, 0.94, 0.42); hc.cg.rotation.x = -0.5;
  p0.add(hc.cg);
  return { members: [p0, p1, p2], scrMat: hc.scrMat };
})();

const winterStrollers = [];
for (let i = 0; i < 3; i++) {
  const g = makePerson(shirtCols[i], 0.90, i === 1);
  winterStrollers.push({ g, angle: i * 2.1 + 0.4, speed: 0.085 + i * 0.012, rx: 14.2, rz: 24.5 });
}

// 6 名背书包上下学走读小人 + 校园主干道常驻流动师生（严格限定在硬化主道正中，彻底避开泳池/下沉馆东侧绿篱草丛、操场高台与建筑！）
const roamZones = [
  { zx: 21.8, zz: -4, rx: 0.75, rz: 32, role: 'road' },
  { zx: 17.5, zz: 76, rx: 1.45, rz: 14, role: 'road' },
  { zx: -26.2, zz: -66, rx: 1.25, rz: 14, role: 'canteen' },
  { zx: -21.12, zz: -26, rx: 0.28, rz: 12, role: 'dorm' },
];
const isStaticBlockedAnyEra = (x, z, pad = 0.36) => walkColliders.some((c) => x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad);
for (let i = 0; i < 28; i++) {
  const zn = roamZones[i % roamZones.length];
  // 第 2 位非主流彩蛋（i===5 混在林荫道常驻路人里，一眼惊喜不突兀！）
  const g = makePerson(shirtCols[i % shirtCols.length], 0.85 + rnd() * 0.16, null, null, i === 5 ? { altHair: true } : {});
  const bag = i < 8 ? box(g, 0, 0.92, -0.30, 0.42, 0.50, 0.22, i % 2 ? 0x2B5446 : 0x35597A) : null;
  if (i!==5) {
    prepareWalker(g,2*(Math.floor(i/4)%4)+Number(g.userData.isGirl));
    g.userData.walker.schoolbag=bag;
  }
  let sx = zn.zx + (rnd() - 0.5) * zn.rx * 2, sz = zn.zz + (rnd() - 0.5) * zn.rz * 2;
  // 出生点双年代全量安全检测：绝不让任何人初始掉进昔日/今日任一草丛/绿篱/碰撞体！
  for (let tries = 0; tries < 8 && isStaticBlockedAnyEra(sx, sz, 0.36); tries++) {
    sx = zn.zx + (rnd() - 0.5) * zn.rx * 0.8;
    sz = zn.zz + (rnd() - 0.5) * zn.rz * 1.4;
  }
  if (isStaticBlockedAnyEra(sx, sz, 0.36)) { sx = zn.zx; sz = zn.zz; }
  g.position.set(sx, 0.58, sz);
  students.push({ g, bag, ...zn, tx: sx, tz: sz, speed: 2.0 + rnd() * 1.6, phase: rnd() * 10 });
}

// 操场 16 人真实迷你 7v7 校园足球赛 AI（独立随机无球跑位 + 真实带球变向 + 空位传球/起脚射门 + 门将横移扑救 + 防扎堆排斥，彻底告别克隆人齐步同一轨迹！）
const soccerPlayers = students.filter((s) => s.role === 'pe');
{
  const formations = [
    // Team 0（攻北门 z=-16.5）：1 门将 + 2 后卫 + 3 中场 + 2 前锋
    { team: 0, pos: 'gk',  ax:  0.0, az:  14.8 },
    { team: 0, pos: 'def', ax: -4.2, az:   9.2 },
    { team: 0, pos: 'def', ax:  4.2, az:   9.0 },
    { team: 0, pos: 'mid', ax: -5.8, az:   3.2 },
    { team: 0, pos: 'mid', ax:  0.2, az:   2.4 },
    { team: 0, pos: 'mid', ax:  5.8, az:   3.0 },
    { team: 0, pos: 'fwd', ax: -3.4, az:  -4.8 },
    { team: 0, pos: 'fwd', ax:  3.6, az:  -5.2 },
    // Team 1（攻南门 z=+16.5）：1 门将 + 2 后卫 + 3 中场 + 2 前锋
    { team: 1, pos: 'gk',  ax:  0.0, az: -14.8 },
    { team: 1, pos: 'def', ax: -4.2, az:  -9.2 },
    { team: 1, pos: 'def', ax:  4.2, az:  -9.0 },
    { team: 1, pos: 'mid', ax: -5.8, az:  -3.2 },
    { team: 1, pos: 'mid', ax: -0.2, az:  -2.4 },
    { team: 1, pos: 'mid', ax:  5.8, az:  -3.0 },
    { team: 1, pos: 'fwd', ax: -3.4, az:   4.8 },
    { team: 1, pos: 'fwd', ax:  3.6, az:   5.2 },
  ];
  soccerPlayers.forEach((p, idx) => {
    const f = formations[idx % formations.length];
    p.sTeam = f.team;
    p.sPos = f.pos;
    p.sAx = f.ax; p.sAz = f.az;
    p.sX = f.ax + (rnd() - 0.5) * 2.2;
    p.sZ = f.az + (rnd() - 0.5) * 2.2;
    p.sTx = p.sX; p.sTz = p.sZ;
    p.sSpeed = f.pos === 'gk' ? 3.2 : (2.7 + rnd() * 1.45);
    p.sWait = rnd() * 1.2;
    p.sRethink = 0.6 + rnd() * 2.2;
    p.sKickT = 0;
    p.sYaw = f.team === 0 ? Math.PI : 0;
  });
}
const soccerMatch = {
  bx: 0, bz: 0, by: 0.84, vx: 0, vz: 0, vy: 0,
  mode: 'dribble', carrier: 4, dribbleT: 1.8, dribbleAng: Math.PI,
  lastKicker: -1, kickCool: 0, resetT: 0, activePrev: false,
};

// 6 位高挑鲜明的男女校园老师（男老师夹深棕公文包+西裤皮鞋、女老师穿优雅过膝长裙+黑长直长发！）
const teachers = [
  { g: makeTeacherPerson(0xB84A39, 0x2C3540, 'male'),   role: 'pe', t: 0, speed: 0 },           // 男体育老师（红运动外套+公文/战术板）
  { g: makeTeacherPerson(0x2B384A, 0xD85040, 'male'),   role: 'podium', t: 0, speed: 0 },       // 升旗仪式主席台讲话男老师
  { g: makeTeacherPerson(0x36586A, 0xC8A98A, 'female'), role: 'gateDuty', t: 0, speed: 0 },     // 校门值班迎校女老师（黛青长裙+黑长直）
  { g: makeTeacherPerson(0x8C4A52, 0xDFC7AE, 'female'), role: 'patrol', t: 1.2, speed: 0.055 }, // 林荫道巡校女老师（酒红优雅连衣裙+黑长直）
  { g: makeTeacherPerson(0x2E4254, 0x4D3020, 'male'),   role: 'patrol', t: 2.8, speed: 0.062 }, // 行政楼/东主道巡校男老师（夹真皮公文包）
  { g: makeTeacherPerson(0x3C6458, 0xD8B48A, 'female'), role: 'patrol', t: 4.5, speed: 0.050 }, // 教学楼南通道巡校女老师（墨绿优雅长裙+黑长直）
];

// 10 名小学生（带醒目红领巾，定期从小学部西大门走出到「小学部小操场」做操/打球/玩耍，活动完走回教学楼！）+ 1 名小学带队老师
const PRIMARY_PLAY_WINDOWS = [
  [575, 615],   // 09:35–10:15 上午大课间
  [645, 690],   // 10:45–11:30 小学上午体育活动
  [735, 775],   // 12:15–12:55 午饭后小操场撒欢
  [885, 930],   // 14:45–15:30 下午大课间/体育
  [980, 1025],  // 16:20–17:05 下午课间活动
  [1075, 1115], // 17:55–18:35 放学前小操场玩耍
];
const primaryCols = [0x4A8CC4, 0xF5F2EB, 0x5AA396, 0xE89268, 0x4573A3];
const primaryKids = [];
for (let i = 0; i < 10; i++) {
  const g = makePerson(primaryCols[i % primaryCols.length], 0.72, i % 3 === 1);
  // 胸前鲜红红领巾，一眼区分小学生！
  box(g, 0, 1.12, 0.25, 0.22, 0.16, 0.08, 0xD92B24, { rz: Math.PI / 4 });
  g.visible = false;
  const isCourtBall = i < 4;
  const hx = isCourtBall ? (-42.0 + Math.cos(i * 1.6) * 2.0) : (-45.0 + (i % 3) * 3.0);
  const hz = isCourtBall ? (4.4 + Math.sin(i * 1.6) * 1.8) : (8.4 + Math.floor((i - 4) / 3) * 2.4);
  g.position.set(hx, 0.62, hz);
  primaryKids.push({
    g, isCourtBall, hx, hz,
    tx: hx, tz: hz, speed: 2.3 + (i % 3) * 0.35,
    stagger: i * 0.18, phase: i * 1.3,
  });
}
const primaryTeacher = makeTeacherPerson(0x3B7268, 0xE8C86A, 'female');
primaryTeacher.visible = false;

// 8 名美乐幼儿园小萌娃（迷你体型 + 明快园服 + 小黄遮阳帽 + 小书包）+ 2 名幼儿园老师（一前一后带队走出到 300 米操场阳光草坪简单玩耍一会再整队回去，早晚照常乘校车上下园！）
const kinderCols = [0xF2A65A, 0xF28CA4, 0x6CB4D8, 0x86C47E, 0xE8C958, 0xB58ED6, 0xF08B72, 0x6EC4B4];
const kinderKids = [];
for (let i = 0; i < 8; i++) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 0.56, 4, 8), MAT(kinderCols[i]));
  body.position.y = 0.76; body.castShadow = true; g.add(body);
  sphere(g, 0, 1.44, 0, 0.29, 0xF4D0AE);
  // 标志性幼儿园明黄小太阳帽（高空俯瞰也能一眼认出幼儿园萌娃小队！）
  cyl(g, 0, 1.66, 0, 0.28, 0.34, 0.14, 0xF8D347, { seg: 10 });
  cyl(g, 0, 1.59, 0, 0.42, 0.42, 0.04, 0xF8D347, { seg: 10, cast: false });
  const kbag = box(g, 0, 0.82, -0.34, 0.42, 0.46, 0.22, kinderCols[(i + 2) % kinderCols.length]);
  const kumb = makeUmbrella(kinderCols[(i + 3) % kinderCols.length]);
  g.add(kumb); g.userData.umbrella = kumb;
  g.scale.setScalar(0.58);
  g.visible = false;
  eraOld.add(g);
  kinderKids.push({ g, bag: kbag, idx: i, phase: i * 1.1 });
}
function makeKinderTeacher(coatCol, umbCol) {
  const tg = makeTeacherPerson(coatCol, 0xE8D2B5, 'female');
  if (tg.userData.umbrella) {
    tg.remove(tg.userData.umbrella);
    const ktUmb = makeUmbrella(umbCol);
    ktUmb.position.y = 0.18;
    tg.add(ktUmb); tg.userData.umbrella = ktUmb;
  }
  tg.scale.setScalar(1.07);
  tg.visible = false;
  campus.remove(tg);
  eraOld.add(tg);
  return tg;
}
const kinderTeacher = makeKinderTeacher(0xD97D86, 0xE8A6B0);  // 领队幼师（暖粉外套）
const kinderTeacher2 = makeKinderTeacher(0xE8A85C, 0xF2C88B); // 压队护航幼师（暖杏外套）
// 美乐幼儿园 2 位幼师带 8 名小萌娃就在门口的北区篮球场（东半场空地）安全围圈玩耍一会再带回园（与篮球打球错峰、雨雪天不出门！）
const KINDER_OUTING_OUT = buildPathMeta([
  [6.0, -61.8], [6.4, -56.2], [7.2, -48.5],
]);
const KINDER_OUTING_BACK = buildPathMeta([...KINDER_OUTING_OUT.pts].reverse());

// 校门口 2 位安保大叔（藏青保安制服 + 荧光黄执勤反光背心 + 黑色大檐帽 + 执勤棒；1号常驻门右岗亭道闸旁全周值守，2号平时左门岗巡查、早晚上下学与周末接送高峰站至门口疏导人车！）
function makeGuardPerson(withBaton = true) {
  const g = new THREE.Group();
  const suit = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 4, 8), MAT(0x1B2B44));
  suit.position.y = 0.88; suit.castShadow = true; g.add(suit);
  // 醒目荧光黄绿反光执勤背心横条（远看高空一眼识别校门保安！）
  cyl(g, 0, 1.02, 0, 0.34, 0.34, 0.34, 0xC8E832, { seg: 10, cast: false });
  box(g, 0, 1.24, 0.24, 0.18, 0.22, 0.14, 0xA8D4F0); // 浅蓝安保衬衫领
  sphere(g, 0, 1.66, 0, 0.27, 0xF0C69E);
  // 黑色安保大檐帽 + 帽檐 + 金色帽徽
  cyl(g, 0, 1.88, 0, 0.30, 0.26, 0.15, 0x161B24, { seg: 10 });
  box(g, 0, 1.81, 0.20, 0.42, 0.04, 0.24, 0x11151C, { cast: false });
  box(g, 0, 1.89, 0.27, 0.08, 0.08, 0.04, 0xE8BE42, { cast: false });
  if (withBaton) {
    cyl(g, 0.40, 0.96, 0.18, 0.032, 0.032, 0.48, 0xD93829, { seg: 6, rx: 0.45, cast: false });
  }
  const umb = makeUmbrella(0x1F2B3C);
  umb.position.y = 0.12;
  g.add(umb); g.userData.umbrella = umb;
  g.scale.setScalar(1.06);
  campus.add(g);
  return g;
}
const gateGuardMain = makeGuardPerson(true);   // 1号常驻门右门卫室/道闸保安（全天候守护校园）
const gateGuardPatrol = makeGuardPerson(true); // 2号门左巡守/高峰期护学岗保安

// 立体 3D 拉杆行李箱工厂（周五下午拖箱离校 & 周日下午零散拖箱返校！）
function makeSuitcase(color) {
  const g = new THREE.Group();
  box(g, 0, 0.34, 0, 0.42, 0.56, 0.24, color); // 硬壳箱体
  box(g, 0, 0.34, 0, 0.44, 0.08, 0.26, 0x2B2F36, { cast: false }); // 中框锁边
  for (const dx of [-0.10, 0.10]) cyl(g, dx, 0.78, 0, 0.022, 0.022, 0.36, 0xD8DCE0, { seg: 6, cast: false }); // 双伸缩拉杆
  box(g, 0, 0.96, 0, 0.26, 0.05, 0.06, 0x24282E, { cast: false }); // 拉杆把手
  for (const wx of [-0.14, 0.14]) for (const wz of [-0.08, 0.08]) sphere(g, wx, 0.05, wz, 0.05, 0x1E2024, { cast: false }); // 万向轮
  g.position.set(0.46, 0.02, -0.34);
  g.rotation.x = -0.26;
  return g;
}

// 24 名寄宿拖箱同学（12 名住男生公寓 + 12 名住女生公寓：周五下午全校拖行李箱涌向校门回家，周日下午零零散散拖行李箱返校住校！）
const BOARDER_BOYS_OUT = buildPathMeta([
  [-31.2, -65], [-25.5, -65], [-25.5, -37.8], [21.0, -37.8], [21.0, 44.0], [17.5, 58.0], [17.5, 95.0], [19.4, 114.0], [20.0, 138.0],
]);
const BOARDER_BOYS_IN = buildPathMeta([...BOARDER_BOYS_OUT.pts].reverse());
const BOARDER_GIRLS_OUT = buildPathMeta([
  [34.2, 74.2], [26.8, 68.0], [21.5, 67.4], [17.5, 67.4], [17.5, 95.0], [19.4, 114.0], [20.0, 138.0],
]);
const BOARDER_GIRLS_IN = buildPathMeta([...BOARDER_GIRLS_OUT.pts].reverse());
const suitcaseCols = [0xC9453B, 0x2D5F8A, 0xC8CDD2, 0x2F6B54, 0xD88D3A, 0x7A5C88, 0xD46A7E, 0x45586C];
const boarders = [];
for (let i = 0; i < 24; i++) {
  const isGirl = i % 2 === 1;
  const g = makePerson(shirtCols[i % shirtCols.length], 0.88 + (i % 3) * 0.04, isGirl);
  const sc = makeSuitcase(suitcaseCols[i % suitcaseCols.length]);
  prepareWalker(g,i%8,sc);
  g.add(sc);
  g.visible = false;
  // 周五 16:32–17:48 集中分波拖箱离校；周日 14:05–18:55 零零散散陆陆续续拖箱返校！
  const friStart = 992 + (i % 12) * 3.6 + (isGirl ? 1.5 : 0);
  const friDur = isGirl ? (14 + (i % 4) * 2.2) : (22 + (i % 4) * 2.5);
  // 用确定性错落分布让周日下午零零散散，每间隔十几分钟来两三个！
  const sunOrder = (i * 7 + (isGirl ? 3 : 0)) % 24;
  const sunStart = 845 + sunOrder * 10.5 + (i % 3) * 2.4;
  const sunDur = isGirl ? (16 + (i % 4) * 2.5) : (24 + (i % 4) * 2.8);
  // 同一时间出发的两人并肩走，预留中间位置给女主角。
  const laneOff = i<12 ? -1.08+(i%3)*.1 : .78+(i%3)*.12;
  boarders.push({ g, isGirl, friStart, friDur, sunStart, sunDur, laneOff, phase: i * 1.7 });
}

// 扎马尾盐外女生主角（升级雕塑级关节精模 + 四季换装 + 墨绿书包 / 周五周日拉杆行李箱 / 雨天半透明淡蓝小雨伞！）
const HEROINE_PROFILE = {
  cut: 'pony', slim: true, style: 'skirt', collar: true, bowTie: true,
  shirt: 0x365980, autumnColor: 0x365980, winterColor: 0x263B59,
  skirtColor: 0x263854, skirtTrim: 0xF5F2EA, tieColor: 0xC83A2B,
  accent: 0xC83A2B, scarfColor: 0xE8BA4A, hair: 0x261E18, skin: 0xF4CFB0, height: 0.98,
};
const heroine = new THREE.Group();
const heroineCache = new Map();
let heroineParts = null;
const heroineAnim = { phase: 0, clock: 0, move: 0, run: 0 };
function syncHeroineSeason(season) {
  const key = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  let rec = heroineCache.get(key);
  if (!rec) {
    rec = makeSculptPerson(HEROINE_PROFILE, key);
    heroineCache.set(key, rec);
    heroine.add(rec.model);
  }
  heroineCache.forEach((r, k) => { r.model.visible = (k === key); });
  heroineParts = rec;
}
syncHeroineSeason('summer');
const heroineShadow = makeFootShadow(0.38);
heroine.add(heroineShadow);
const heroineUmb = makeUmbrella(0xBCE0F5, true);
heroine.add(heroineUmb);
heroine.userData.umbrella = heroineUmb;
const backpack = new THREE.Group();
box(backpack, 0, 1.04, -0.26, 0.36, 0.44, 0.18, 0x2B5446);
box(backpack, 0, 0.94, -0.35, 0.28, 0.16, 0.05, 0xE8DFCE, { cast: false });
heroine.add(backpack);
const heroSuitcase = makeSuitcase(0xD97882);
heroSuitcase.visible = false;
heroine.add(heroSuitcase);
campus.add(heroine);
heroineUmb.position.set(-.18,0,.31);
heroineUmb.rotation.z=.08;
const dailyLife = schoolDay(campus);
const dismissalDemo = createDismissalDemo(campus);

// v92 周日下午家长送寄宿生返校微场景（仅周日 14:00–18:55 显示，0 新增 WebGL 纹理）
const sundaySendoffGroup = new THREE.Group();
sundaySendoffGroup.name = 'v92SundayParentSendoff';
sundaySendoffGroup.visible = false;
campus.add(sundaySendoffGroup);
const sundaySendoffPairs = [
  { px: 16.4, pz: 117.6, ry: -0.25 },
  { px: 22.8, pz: 118.8, ry: 0.35 },
].map((sp, idx) => {
  const pairG = new THREE.Group();
  pairG.position.set(sp.px, 0.58, sp.pz);
  pairG.rotation.y = sp.ry;
  const parentRig = makeSculptPerson({
    tier: 'teacher', adult: true, style: idx === 0 ? 'longcoat' : 'briefcase',
    cut: idx === 0 ? 'bob' : 'side', slim: idx === 0,
    shirt: idx === 0 ? 0x6f5548 : 0x384654, pants: 0x2a323c,
    skin: 0xefc6a2, hair: 0x2e231f, height: idx === 0 ? 1.04 : 1.09, widthScale: 0.94,
  }, 'summer');
  parentRig.model.position.set(-0.42, 0, 0.16);
  parentRig.model.rotation.y = 0.55;
  const studentRig = makeSculptPerson({
    tier: 'secondary', style: idx === 0 ? 'skirt' : 'tracksuit',
    cut: idx === 0 ? 'pony' : 'crop', slim: idx === 0,
    shirt: 0xfaf8f1, uniform: 0x23477c, collar: true,
    skirtColor: 0x263b5b, pants: 0x1e304e, bagType: 'backpack', bagColor: 0x335c53,
    skin: 0xf4cfa8, hair: 0x241d19, height: 0.95, widthScale: 0.88,
  }, 'summer');
  studentRig.model.position.set(0.40, 0, -0.14);
  studentRig.model.rotation.y = -2.25;
  const sc = makeSuitcase(idx === 0 ? 0x2D5F8A : 0xC9453B);
  sc.position.set(0.86, 0.02, -0.22);
  sc.rotation.set(0.08, 0.3, 0);
  pairG.add(makeFootShadow(0.38), parentRig.model, studentRig.model, sc);
  sundaySendoffGroup.add(pairG);
  return { pairG, parentRig, studentRig, phase: idx * 2.1 + 0.7 };
});

/* ---------- [11] 完整一周 7 天寄宿循环（周一至周四上学 / 周五下午拖箱放学 / 周六与周日上午空校 / 周日下午零散返校与晚自习） ---------- */
const DAY_NAMES = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
let simDay = 1; // 1=周一 .. 5=周五, 6=周六, 7=周日
const PERIODS = [
  { start: 435, end: 540,  range: '07:15–09:00', name: '早自习' },
  { start: 540, end: 720,  range: '09:00–12:00', name: '上午课' },
  { start: 720, end: 750,  range: '12:00–12:30', name: '干饭' },
  { start: 750, end: 840,  range: '12:30–14:00', name: '午休' },
  { start: 840, end: 1080, range: '14:00–18:00', name: '下午课' },
  { start: 1080, end: 1170, range: '18:00–19:30', name: '放学' },
  { start: 1170, end: 1320, range: '19:30–22:00', name: '晚自习' },
  { start: 1320, end: 1350, range: '22:00–22:30', name: '熄灯' },
];

// 周一～周四精确路线关键帧（沿畅通林荫大道 x=17.5 笔直入校，直抵正对喷水池的中学部北门 x=-0.5！）
const ROUTE = [
  [435, 19.6, 114], [439, 17.5, 95], [444, 17.5, 60], [447, 17.5, 44], [450, -0.5, 44],
  [451.5, -0.5, 44], [453.5, 0, 28], [455.5, HERO_FLAG_X, HERO_FLAG_Z], [467.0, HERO_FLAG_X, HERO_FLAG_Z], [468.8, 0, 26], [470.5, -0.5, 44],
  [615, -0.5, 44],
  [620, 0, 28], [628, 12, 16], [636, 12, -16], [644, -12, -16], [652, -12, 16], [660, 0, 28], [668, -0.5, 44],
  [720, -0.5, 44],
  [722, -22, 43.8], [725.5, -22, -37.8], [727, -25.5, -52], [728, -23.5, -66],
  [744, -23.5, -66],
  [747, -25.5, -37.8], [749.5, 21.8, -37.8], [752, 21.8, 58], [753.2, 17.5, 67.4], [754.2, 26.8, 67.8], [755, 34.2, 74.2],
  [825, 34.2, 74.2],
  [827.5, 26.8, 67.8], [830.5, 17.5, 67.4], [834, 17.5, 58], [837, 17.5, 44], [840, -0.5, 44],
  [1080, -0.5, 44],
  [1084, -22, 43.8], [1088, -22, -37.8], [1090, -23.5, -66], [1110, -23.5, -66],
  [1122, -25.5, -37.8], [1135, 21.8, -37.8], [1148, 21.8, 26], [1160, 12, 43.8], [1170, -0.5, 44],
  [1320, -0.5, 44],
  [1322.5, 17.5, 44], [1325, 17.5, 67.4], [1327.5, 26.8, 67.8], [1330, 34.2, 74.2],
  [1350, 34.2, 74.2],
];
// 周五下午 16:30 放学回寝取行李箱、拖箱走向校门离开路线（990..1035）
const ROUTE_FRI_LEAVE = [
  [990, -0.5, 44], [993, 17.5, 44], [996, 17.5, 67.4], [998, 26.8, 67.8], [1000, 34.2, 74.2],
  [1005, 34.2, 74.2],
  [1008, 26.8, 67.8], [1011, 17.5, 67.4], [1021, 17.5, 95], [1028, 19.6, 120], [1035, 20, 138],
];
// 周日下午 15:25 拖箱返校回女生公寓，19:15 去上晚自习，22:00 回寝熄灯路线
const ROUTE_SUN = [
  [925, 20, 138], [931, 19.6, 120], [938, 17.5, 95], [947, 17.5, 67.4], [952, 26.8, 67.8], [956, 34.2, 74.2],
  [1155, 34.2, 74.2],
  [1158, 26.8, 67.8], [1162, 17.5, 67.4], [1166, 17.5, 44], [1170, -0.5, 44],
  [1320, -0.5, 44],
  [1322.5, 17.5, 44], [1325, 17.5, 67.4], [1327.5, 26.8, 67.8], [1330, 34.2, 74.2],
  [1350, 34.2, 74.2],
];
const INDOOR = [
  [450, 451.5, 'class'], [470.5, 615, 'class'], [668, 720, 'class'], [728, 744, 'canteen'], [755, 825, 'dorm'],
  [840, 1080, 'class'], [1090, 1110, 'canteen'], [1170, 1320, 'class'], [1330, 1351, 'dorm'],
];
function indoorAt(m) {
  if (simDay === 6) return 'away';
  if (simDay === 5) {
    if (m >= 1035) return 'away';
    if (m >= 1000 && m < 1005) return 'dorm';
    if (m >= 990) return null;
  }
  if (simDay === 7) {
    if (m < 925) return 'away';
    if (m >= 956 && m < 1155) return 'dorm';
    if (m >= 1170 && m < 1320) return 'class';
    if (m >= 1330) return 'dorm';
    return null;
  }
  if (weatherMode === 'rain' && ((m >= 450 && m < 470.5) || (m >= 615 && m < 668))) return 'class';
  return INDOOR.find(([a, b]) => m >= a && m < b)?.[2] || null;
}
const smoothStep = (t) => t * t * (3 - 2 * t);

function evalRoute(arr, m) {
  for (let i = 0; i < arr.length - 1; i++) {
    const [t0, x0, z0] = arr[i], [t1, x1, z1] = arr[i + 1];
    if (m >= t0 && m <= t1) {
      const k = smoothStep((m - t0) / Math.max(0.001, t1 - t0));
      const dx = x1 - x0, dz = z1 - z0, dist = Math.hypot(dx, dz);
      return {
        x: x0 + dx * k, z: z0 + dz * k,
        yaw: dist > 0.2 ? Math.atan2(dx, dz) : null,
        moving: dist > 0.5 && k > 0.01 && k < 0.99,
      };
    }
  }
  const last = arr[arr.length - 1];
  return { x: last[1], z: last[2], yaw: null, moving: false };
}

function heroineAt(m) {
  if (simDay === 5 && m >= 990) {
    const r = evalRoute(ROUTE_FRI_LEAVE, Math.min(m, 1035));
    return { ...r, running: false, suitcase: m >= 1005 && m < 1035 };
  }
  if (simDay === 7) {
    const r = evalRoute(ROUTE_SUN, Math.max(925, m));
    return { ...r, running: false, suitcase: m >= 925 && m < 956 };
  }
  const r = evalRoute(ROUTE, m);
  return { ...r, running: (m >= 720 && m < 728) || (m >= 467 && m < 470.5), suitcase: false };
}

function shortStatus(m) {
  if (simDay === 6) return '周末空校';
  if (simDay === 7) {
    if (m < 840) return '周末空校';
    if (m < 1150) return '陆续返校';
    if (m < 1170) return '去上晚习';
    if (m < 1320) return '周日晚习';
    if (m < 1330) return '走回宿舍';
    if (m < 1345) return '陆续熄灯';
    return '关灯晚安';
  }
  if (simDay === 5) {
    if (m >= 990 && m < 1090) return '拖箱放学';
    if (m >= 1090) return '周末空校';
  }
  if (m < 450) return weatherMode === 'rain' ? '撑伞上学' : (weatherMode === 'snow' ? '雪中上学' : (weatherMode === 'autumn' ? '秋日上学' : '上学路上'));
  if (m < 467) return weatherMode === 'rain' ? '雨天早读' : '升旗仪式';
  const recess=breakAt(m);
  if (recess!==undefined) return m>=recess+8.35?'回教室中':'课间休息';
  if (m < 470.5) return weatherMode === 'rain' ? '雨天早读' : '跑回教室';
  if (m < 540) return '教室早读';
  if (m < 615) return '教室上课';
  if (m < 668) return weatherMode === 'rain' ? '室内体育' : '操场体育';
  if (m < 720) return '教室上课';
  if (m < 728) return '冲去干饭';
  if (m < 744) return '食堂干饭';
  if (m < 755) return '回寝路上';
  if (m < 825) return '宿舍午休';
  if (m < 840) return '返校上课';
  if (m < 1080) return '下午上课';
  if (m < 1110) return '食堂晚餐';
  if (m < 1155) return '傍晚逛校';
  if (m < 1170) return '回教室中';
  if (m < 1320) return '教室晚习';
  if (m < 1330) return '走回宿舍';
  if (m < 1335) return '宿舍洗漱';
  if (m < 1345) return '陆续熄灯';
  return '关灯晚安';
}

// 室内靠窗外望坐标（校园局部坐标，自动随 campus.rotation.y 转换到世界坐标！）
const WINDOW_LOCAL = {
  class:   { pos: new THREE.Vector3(-0.5, 10.6, 48.2), look: new THREE.Vector3(-0.5, 2.8, -10) },
  canteen: { pos: new THREE.Vector3(-23.2, 5.2, -66), look: new THREE.Vector3(-38, 3.0, -68) },
  dorm:    { pos: new THREE.Vector3(31, 14.2, 88.9), look: new THREE.Vector3(20, 4.5, 142) },
  away:    { pos: new THREE.Vector3(24, 16.0, 152), look: new THREE.Vector3(16, 4.0, 114) },
};

// 构建 8 时间段条（桌面端下方保留原 8 段条，顶部下拉「那时候 + 校园作息」在桌面与手机端均可一眼直达！）
const periodBar = $('#periodBar');
const periodDropdown = $('#periodDropdown');
const periodPicker = $('#periodPicker');
const periodTriggerBtn = $('#periodTriggerBtn');
const periodTriggerLabel = $('#periodTriggerLabel');
const closePeriodDropdown = () => {
  if (!periodPicker || !periodTriggerBtn) return;
  periodPicker.classList.remove('open');
  periodTriggerBtn.setAttribute('aria-expanded', 'false');
};
if (periodTriggerBtn && periodPicker) {
  periodTriggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = !periodPicker.classList.contains('open');
    periodPicker.classList.toggle('open', willOpen);
    periodTriggerBtn.setAttribute('aria-expanded', String(willOpen));
    if (willOpen && periodDropdown) {
      periodDropdown.style.left = '';
      periodDropdown.style.right = '';
      periodDropdown.style.transform = '';
      const r = periodDropdown.getBoundingClientRect();
      if (r.right > window.innerWidth - 8) {
        periodDropdown.style.left = 'auto';
        periodDropdown.style.right = '0';
        periodDropdown.style.transform = 'none';
      } else if (r.left < 8) {
        periodDropdown.style.left = '0';
        periodDropdown.style.right = 'auto';
        periodDropdown.style.transform = 'none';
      }
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (periodPicker.classList.contains('open') && !periodPicker.contains(e.target)) closePeriodDropdown();
  }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePeriodDropdown(); });
}

let memoryMoments = null;
const momentDropdownBtns = [];
let periodDropGrid = null;
if (periodDropdown) {
  periodDropdown.innerHTML = '';
  const mHead = document.createElement('div');
  mHead.className = 'pd-sec-title';
  mHead.innerHTML = '<span>那时候 · 怀旧时刻</span><span>点开即看</span>';
  periodDropdown.appendChild(mHead);

  const mList = document.createElement('div');
  mList.className = 'pd-moments-list';
  const momentCards = [
    { id: 'break_time', icon: '📖', title: '课间十分钟', sub: '看作业、拍篮球，预备铃响了再回教室' },
    { id: 'lunch_dash', icon: '🍚', title: '冲向一食堂', sub: '中午十二点，从中学部台阶跑下去' },
    { id: 'friday_home', icon: '🧳', title: '周五回家 ↔ 周日返校', sub: '同一条梧桐道，拖箱离校与独自返校' },
    { id: 'old_pool',    icon: '🏊', title: '这里以前是游泳池',   sub: '按住看当年旧照，切今日下沉图书馆' },
  ];
  momentCards.forEach((mc) => {
    const mb = document.createElement('button');
    mb.type = 'button';
    mb.className = 'pd-moment-btn';
    mb.dataset.momentId = mc.id;
    mb.innerHTML = `<span class="pm-main"><strong>${mc.icon} ${mc.title}</strong><small>${mc.sub}</small></span><span class="pm-go">去看 →</span>`;
    mb.addEventListener('click', (e) => {
      e.stopPropagation();
      closePeriodDropdown();
      if (memoryMoments) memoryMoments.open(mc.id);
    });
    mList.appendChild(mb);
    momentDropdownBtns.push(mb);
  });
  periodDropdown.appendChild(mList);

  const divEl = document.createElement('div');
  divEl.className = 'pd-divider';
  periodDropdown.appendChild(divEl);

  const pHead = document.createElement('div');
  pHead.className = 'pd-sec-title';
  pHead.innerHTML = '<span>校园作息 · 一天八段</span>';
  periodDropdown.appendChild(pHead);

  periodDropGrid = document.createElement('div');
  periodDropGrid.className = 'pd-periods-grid';
  periodDropdown.appendChild(periodDropGrid);

  const divEl2 = document.createElement('div');
  divEl2.className = 'pd-divider';
  periodDropdown.appendChild(divEl2);
  const cHead = document.createElement('div');
  cHead.className = 'pd-sec-title';
  cHead.innerHTML = '<span>经典回忆机位 · 12 处</span><span>直达现场</span>';
  periodDropdown.appendChild(cHead);
  const cGrid = document.createElement('div');
  cGrid.className = 'pd-classics-grid';
  CLASSIC_MEMORIES.forEach((cm) => {
    const cb = document.createElement('button');
    cb.type = 'button'; cb.className = 'pd-classic-btn';
    cb.innerHTML = `<strong>${esc(cm.name)}</strong><small>${esc(cm.sub)}</small>`;
    cb.addEventListener('click', (e) => {
      e.stopPropagation();
      closePeriodDropdown();
      if (cm.moment && memoryMoments) { memoryMoments.open(cm.moment, { instant: true }); return; }
      if (typeof window.__yanwaiJumpTo3DTarget === 'function') {
        window.__yanwaiJumpTo3DTarget({ cam: cm.cam, tgt: cm.tgt, era: cm.era, gate: cm.gate, time: cm.time }, false);
      }
    });
    cGrid.appendChild(cb);
  });
  periodDropdown.appendChild(cGrid);
}

const periodEls = PERIODS.map((p) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'period-btn';
  b.innerHTML = `<span class="pr-range">${p.range}</span><span class="pr-name">${p.name}</span><span class="pr-bar"><span class="pr-fill"></span></span>`;
  b.addEventListener('click', () => {
    if (memoryMoments && memoryMoments.isActive()) memoryMoments.exit(false);
    simMin = p.start + 0.05;
    updateClockUI(simMin);
  });
  periodBar.appendChild(b);

  let dropBtn = null;
  if (periodDropGrid) {
    dropBtn = document.createElement('button');
    dropBtn.type = 'button';
    dropBtn.className = 'period-drop-btn';
    dropBtn.innerHTML = `<span class="pd-name">${p.name}</span><span class="pd-range">${p.range}</span>`;
    dropBtn.addEventListener('click', () => {
      if (memoryMoments && memoryMoments.isActive()) memoryMoments.exit(false);
      simMin = p.start + 0.05;
      updateClockUI(simMin);
      closePeriodDropdown();
    });
    periodDropGrid.appendChild(dropBtn);
  }
  return { btn: b, dropBtn, fill: b.querySelector('.pr-fill'), ...p };
});

let simMin = 435, paused = false, speedMult = 1, animMs = 0, walkOn = false, pinsVisible = true, isOldEra = true;
let weatherMode = 'sunny', weatherManual = false;
let tourOn = true, tourPaused = false, tourIdx = 0, tourElapsed = 0, tourWasUserPaused = false, tourReady = false, mapAutoOpened = false;
function setGateMode(mode) {
  const arch = (mode === 'arch' || mode === 'new' || mode === true);
  isGateArch = arch;
  if (window.__gateOldGroup) window.__gateOldGroup.visible = !arch;
  if (window.__gateNewGroup) window.__gateNewGroup.visible = arch;
  if (typeof buildingLOD?.syncEraVisibility === 'function') buildingLOD.syncEraVisibility();
  renderer.shadowMap.needsUpdate = true;
  const gBtn = $('#gateToggleBtn');
  if (gBtn) {
    gBtn.textContent = arch ? '牌坊校门' : '红瓦老校门';
    gBtn.setAttribute('aria-pressed', String(arch));
  }
  if (tourReady) updateTourBar();
}
function setEra(old, opts = {}) {
  renderer.shadowMap.needsUpdate = true;
  isOldEra = old; eraOld.visible = old; eraNew.visible = !old;
  if (!opts.keepGate) {
    setGateMode(opts.gate ? opts.gate : (old ? 'old' : 'arch'));
  } else if (typeof buildingLOD?.syncEraVisibility === 'function') {
    buildingLOD.syncEraVisibility();
  }
  $('#eraOld').classList.toggle('active', old);
  $('#eraNew').classList.toggle('active', !old);
  const spotPl = $('#walkSpotPoolLib');
  if (spotPl) spotPl.textContent = old ? '老泳池' : '下沉馆';
  if (walkOn) {
    const safe = findNearestSafeWalkPos(walkPos.x, walkPos.z);
    walkPos.x = safe.x; walkPos.z = safe.z;
  }
  if (typeof window.__yanwaiOnEraChanged === 'function') window.__yanwaiOnEraChanged();
  if (typeof window.__yanwaiOnInteriorEraChanged === 'function') window.__yanwaiOnInteriorEraChanged(old);
  if (tourReady) updateTourBar();
}
setEra(true);
$('#eraOld').addEventListener('click', () => setEra(true));
$('#eraNew').addEventListener('click', () => setEra(false));

function setSpeed(v, autoResume = false) {
  speedMult = v;
  document.querySelectorAll('.speed-group button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.speed) === v);
  });
  const scb = $('#speedCycleBtn');
  if (scb) {
    scb.textContent = `${v}×`;
    scb.classList.toggle('active', v > 1);
  }
  if (autoResume && paused && v > 1) {
    paused = false;
    $('#pauseBtn').textContent = '暂停时间';
  }
}
if ($('#gateToggleBtn')) {
  $('#gateToggleBtn').addEventListener('click', () => {
    setGateMode(isGateArch ? 'old' : 'arch');
  });
}
if ($('#campusExpandBtn')) {
  const expBtn = $('#campusExpandBtn');
  const setWide = (on) => {
    document.body.classList.toggle('campus-wide', on);
    expBtn.setAttribute('aria-pressed', String(on));
    expBtn.querySelector('span').textContent = on ? '退出宽景' : '宽景';
    if (window.innerWidth <= 860 || window.innerHeight <= 500) window.scrollTo(0, 0);
    if (typeof window.__syncStageHeight === 'function') requestAnimationFrame(window.__syncStageHeight);
    else requestAnimationFrame(resize);
  };
  expBtn.addEventListener('click', () => setWide(!document.body.classList.contains('campus-wide')));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('campus-wide') && !document.querySelector('dialog[open]') && !$('#lightbox')?.classList.contains('open')) {
      setWide(false);
    }
  });
}
document.querySelectorAll('.speed-group button').forEach((b) => {
  b.addEventListener('click', () => setSpeed(Number(b.dataset.speed) || 1, true));
});
if ($('#speedCycleBtn')) {
  $('#speedCycleBtn').addEventListener('click', () => {
    const seq = [1, 2, 5];
    const next = seq[(seq.indexOf(speedMult) + 1) % seq.length];
    setSpeed(next, true);
  });
}

// 真·第一视角自由漫步系统（电脑 WASD/方向键/Shift/Q/E + 鼠标拖拽环视 + 电脑与手机通用「轻点路面自动行走」+ 防穿模滑动碰撞 + 6 处地标快捷传送）
const WALK_SPOTS = {
  gate:       { x:  19.2, z: 112.5, yaw: Math.PI,        pitch: -0.14, name: '校门广场' },
  avenue:     { x:  17.5, z:  76.5, yaw: Math.PI,        pitch: -0.14, name: '梧桐林荫大道' },
  middle:     { x:  -0.5, z:  43.8, yaw: 0.0,            pitch: -0.12, name: '中学部广场' },
  playground: { x:  12.5, z:  18.5, yaw: -Math.PI * 0.72,pitch: -0.14, name: '300米田径场' },
  pool_lib:   { x: -21.4, z: -15.0, yaw: -Math.PI * 0.56,pitch: -0.14, name: '西林荫道' },
  shop:       { x: -29.40, z: -55.00, yaw: 0.0,           pitch: -0.08, name: '校园小卖部' },
  garden:     { x:   3.85, z: -79.80, yaw: Math.PI,       pitch: -0.14, name: '美乐后院小菜园' },
  canteen:    { x: -25.5,  z: -62.5,  yaw: Math.PI * 0.84, pitch: -0.12, name: '一二食堂大道' },
};
const walkPos = new THREE.Vector3(17.5, 0, 82.0);
let walkYaw = Math.PI, walkPitch = -0.14, walkYawTarget = Math.PI, walkPitchTarget = -0.14;
let walkLookManualUntil = 0;
let walkAvatarYaw = Math.PI; // 人物身体朝向与相机水平角 walkYaw 解耦，站定拖动可 360° 看正面与穿搭
let walkOrbit = null; // 漫步「↻ 绕一圈」状态机：{ time, angle, focus, paused, returnAngle?, returnFocus? }
let walkTarget = null, walkBob = 0;
let walkThirdPerson = true; // 默认稍微拉高拉远的肩后背影视角，镜头开阔顺手；支持一键切纯第一视角！
let walkActiveSpot = 'avenue', walkNearbyRef = null, walkNearbyTick = 0;
let walkDoorCooldown = 0, walkLastDoorName = '';
const walkKeys = Object.create(null);
// 左下角全局通用虚拟小摇杆（全景模式水平平移镜头；漫步模式持续移动满 2 秒触发 2× 快走，任意拐弯/掉头不断档，键盘换键留 0.16s 宽限）
const walkJoy = { active: false, pointerId: null, x: 0, y: 0, elevBlend: 0, holdSec: 0, holdStartAt: 0, releaseSec: 0, fromKey: false, sprintReady: false, sprintEnabled: true };
// 漫步三连跳物理状态（支持连续 3 段跳跃：一跳轻跃 / 二跳连跃 / 三跳高空 360° 翻腾＋弹性落地！）
const walkJump = { y: 0, vy: 0, count: 0, flip: 0, landSquash: 0 };
const walkAnim = { phase: 0, clock: 0, move: 0, run: 0, air: 0 };
function syncWalkOrbitUI() {
  const btn = $('#walkOrbitBtn');
  if (!btn) return;
  btn.hidden = !walkThirdPerson;
  btn.dataset.state = !walkOrbit ? 'idle' : (walkOrbit.paused ? 'paused' : 'playing');
  btn.textContent = !walkOrbit ? '↻ 绕一圈' : (walkOrbit.paused ? '↩ 归位' : 'Ⅱ 停在这');
  const moreBtn = $('#walkMoreBtn');
  if (moreBtn) moreBtn.classList.toggle('has-active', Boolean(walkOrbit));
}
function resetWalkOrbit() {
  walkOrbit = null;
  document.body.classList.remove('walk-orbit');
  syncWalkOrbitUI();
}
function toggleWalkOrbit() {
  if (!walkOn || !walkThirdPerson) return;
  if (!walkOrbit) {
    walkOrbit = { time: 0, angle: 0, focus: 0, paused: false };
    document.body.classList.add('walk-orbit');
  } else if (!walkOrbit.paused) {
    walkOrbit.paused = true;
  } else {
    const a = walkOrbit.angle;
    walkOrbit.returnAngle = Math.atan2(Math.sin(a), Math.cos(a));
    walkOrbit.returnFocus = walkOrbit.focus;
    walkOrbit.time = 0;
  }
  syncWalkOrbitUI();
}
function updateWalkOrbit(dt) {
  if (!walkOrbit) return;
  const o = walkOrbit;
  const ease = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
  o.time += dt;
  if (o.returnAngle !== undefined) {
    const k = 1 - ease(o.time / 0.55);
    o.angle = o.returnAngle * k;
    o.focus = o.returnFocus * k;
    if (k <= 0.0001) resetWalkOrbit();
  } else if (o.paused) {
    o.focus += (1 - o.focus) * (1 - Math.exp(-dt * 6));
  } else {
    // 前 3 秒绕到正对面、正对面停 1 秒、后 3 秒回到原位，起止平滑拉近拉远
    o.angle = Math.PI * (ease(o.time / 3) + ease((o.time - 4) / 3));
    o.focus = ease(o.time / 0.85) * ease((7 - o.time) / 0.85);
    if (o.time >= 7) resetWalkOrbit();
  }
}
const updateJumpDotsUI = () => {
  const dots = document.querySelectorAll('#walkJumpDots i');
  dots.forEach((d, i) => d.classList.toggle('on', i < walkJump.count));
  const btn = $('#walkJumpBtn');
  if (btn) btn.classList.toggle('combo3', walkJump.count >= 3);
};
function triggerWalkJump() {
  if (!walkOn) return false;
  if (walkJump.count >= 3) return false;
  walkJump.count += 1;
  // 1 跳轻跃、2 跳再拔高、3 跳高空前空翻，走起来轻快有弹性！
  const impulses = [0, 8.4, 9.6, 11.0];
  walkJump.vy = impulses[walkJump.count];
  if (walkJump.count === 3) walkJump.flip = 0.001;
  walkJump.landSquash = 0;
  updateJumpDotsUI();
  const btn = $('#walkJumpBtn');
  if (btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'), 120);
  }
  return true;
}
const _joyFwd = new THREE.Vector3(), _joyRight = new THREE.Vector3();
{
  const joyEl = $('#walkJoystick'), knobEl = $('#walkJoyKnob');
  const sprintChip = $('#walkSprintChip'), jumpBtn = $('#walkJumpBtn');
  if (sprintChip) {
    const syncSprintChip = () => {
      sprintChip.classList.toggle('active', walkJoy.sprintEnabled);
      sprintChip.textContent = walkJoy.sprintEnabled ? '⚡ 快走 2×' : '🚶 正常 1×';
    };
    sprintChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    sprintChip.addEventListener('click', (e) => {
      e.stopPropagation();
      walkJoy.sprintEnabled = !walkJoy.sprintEnabled;
      syncSprintChip();
    });
    window.__syncSprintChip = syncSprintChip;
  }
  if (jumpBtn) {
    jumpBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      triggerWalkJump();
    });
  }
  if (joyEl && knobEl) {
    const MAX_R = 28;
    const setJoyVec = (clientX, clientY) => {
      const r = joyEl.getBoundingClientRect();
      const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.5;
      let dx = clientX - cx, dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_R) { dx = (dx / dist) * MAX_R; dy = (dy / dist) * MAX_R; }
      knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      walkJoy.x = dx / MAX_R;      // 右为正，左为负
      walkJoy.y = -dy / MAX_R;     // 上推为正（前进），下拉为负（后退）
    };
    const resetJoy = () => {
      walkJoy.active = false; walkJoy.pointerId = null; walkJoy.x = 0; walkJoy.y = 0;
      walkJoy.holdSec = 0; walkJoy.holdStartAt = 0; walkJoy.releaseSec = 0; walkJoy.fromKey = false; walkJoy.sprintReady = false;
      joyEl.classList.remove('active', 'sprinting');
      if (sprintChip) sprintChip.hidden = true;
      knobEl.style.transform = 'translate(0px, 0px)';
    };
    joyEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#walkSprintChip')) return;
      e.stopPropagation(); e.preventDefault();
      walkJoy.active = true; walkJoy.pointerId = e.pointerId;
      joyEl.classList.add('active');
      if (walkOn) {
        walkTarget = null; walkMarker.visible = false;
        if (!walkThirdPerson) setWalkViewMode(true);
      } else {
        if (tourOn) setTour(false, true);
      }
      try { joyEl.setPointerCapture(e.pointerId); } catch {}
      setJoyVec(e.clientX, e.clientY);
    });
    joyEl.addEventListener('pointermove', (e) => {
      if (!walkJoy.active || e.pointerId !== walkJoy.pointerId) return;
      e.stopPropagation(); e.preventDefault();
      setJoyVec(e.clientX, e.clientY);
    });
    const endJoy = (e) => {
      if (!walkJoy.active || e.pointerId !== walkJoy.pointerId) return;
      e.stopPropagation();
      try { joyEl.releasePointerCapture(e.pointerId); } catch {}
      resetJoy();
    };
    joyEl.addEventListener('pointerup', endJoy);
    joyEl.addEventListener('pointercancel', endJoy);
    window.__resetWalkJoy = resetJoy;
  }
}
// 校园移动车辆实时列表（供人车礼让与漫步防穿车实时查询！）
const activeVehicles = [];
const vehicleYieldState = { parentPhase: [], kinderPause: 0, shuttlePause: 0 };
const walkGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.58);
const _invCampus = new THREE.Matrix4(), _hitW = new THREE.Vector3(), _hitL = new THREE.Vector3();
const _walkEye = new THREE.Vector3(), _walkLook = new THREE.Vector3(), _walkWorldP = new THREE.Vector3();
const _camLocalP = new THREE.Vector3(), _camLocalFwd = new THREE.Vector3();

// 8 位盐外校园漫步角色体系（全面接入 js/people.js 雕塑级关节模型 + 四季换装 + 脚底顶点软阴影 + 雨天撑伞 + 老师 0.58× 慢步）
const WALK_AVATARS = [
  {
    id: 'boy_blue', group: '男学生', short: '蓝白校服', tag: '经典清爽短发', gender: 'male', isTeacher: false, speedMul: 1.0, speedLabel: '标准步速',
    umb: 0xBCE0F5,
    profile: { cut: 'tousled', style: 'backpack', collar: true, tieColor: 0x243B5C, shirt: 0x365980, pants: 0x25344A, winterColor: 0x263B59, scarfColor: 0xE8BA4A, bagColor: 0x29466B, hair: 0x211B18, skin: 0xF1C7A3, height: 0.96, whiteShoes: true },
  },
  {
    id: 'boy_white', group: '男学生', short: '白衬衣领带', tag: '学院正装风', gender: 'male', isTeacher: false, speedMul: 1.0, speedLabel: '标准步速',
    umb: 0xD8E8F4,
    profile: { cut: 'crop', glasses: true, style: 'backpack', collar: true, tieColor: 0x243B5C, shirt: 0xF2EFE8, autumnColor: 0xE6DFD2, pants: 0x263448, winterColor: 0x2F5246, scarfColor: 0xD98A3A, bagColor: 0x3B495E, hair: 0x3D2B20, skin: 0xF1C7A3, height: 0.96, whiteShoes: true },
  },
  {
    id: 'boy_hoodie', group: '男学生', short: '运动卫衣', tag: '操场活力装', gender: 'male', isTeacher: false, speedMul: 1.04, speedLabel: '标准步速',
    umb: 0xCBE2D4,
    profile: { cut: 'side', style: 'backpack', collar: false, shirt: 0x3C6B5C, pants: 0x2B303A, winterColor: 0x3D4552, scarfColor: 0xC93832, bagColor: 0x2B303A, hair: 0x211B18, skin: 0xEFC29C, height: 0.97, whiteShoes: true },
  },
  {
    id: 'girl_long', group: '女学生', short: '黑长直披肩', tag: '百褶裙+侧挎包', gender: 'female', isTeacher: false, speedMul: 0.98, speedLabel: '轻盈步速',
    umb: 0xF4CFD8,
    profile: { cut: 'long', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0xB83A3A, bagType: 'sidebag', bagColor: 0xC8A77E, shirt: 0xF2EFE8, autumnColor: 0xE6DFD2, skirtColor: 0x263854, skirtTrim: 0xF5F2EA, winterColor: 0x8A3336, scarfColor: 0xE6DFD2, hair: 0x1F1916, skin: 0xF4CFB0, height: 0.94, ribbonColor: 0xA6343C },
  },
  {
    id: 'girl_pony', group: '女学生', short: '高马尾红裙', tag: '活力马尾摇曳', gender: 'female', isTeacher: false, speedMul: 1.0, speedLabel: '轻盈步速',
    umb: 0xF7D9A8,
    profile: { cut: 'pony', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0x263854, bagType: 'backpack', bagColor: 0x5E3E3B, accent: 0xD4403A, shirt: 0xF5F1E8, autumnColor: 0xE8E0D2, skirtColor: 0x7A2E3A, skirtTrim: 0xF5F2EA, winterColor: 0x5A3F5E, scarfColor: 0xE8BA4A, hair: 0x3E2A1E, skin: 0xF4CFB0, height: 0.95 },
  },
  {
    id: 'girl_twin', group: '女学生', short: '双马尾开衫', tag: '柔顺双马尾', gender: 'female', isTeacher: false, speedMul: 0.98, speedLabel: '轻盈步速',
    umb: 0xCFE4F5,
    profile: { cut: 'twin', slim: true, style: 'skirt', collar: true, bowTie: true, tieColor: 0xC8423B, bagType: 'backpack', bagColor: 0x8B5A42, accent: 0xD4403A, shirt: 0x4E7599, skirtColor: 0x283B58, skirtTrim: 0xF5F2EA, winterColor: 0xA68966, scarfColor: 0xC93832, hair: 0x1F1916, skin: 0xF4CFB0, height: 0.93 },
  },
  {
    id: 'teacher_male', group: '老师', short: '男老师', tag: '西装拎公文包', gender: 'male', isTeacher: true, speedMul: 0.58, speedLabel: '从容慢步 0.58×',
    umb: 0x4A5A6E,
    profile: { cut: 'side', glasses: true, style: 'briefcase', shirt: 0x323D4B, pants: 0x232A34, winterColor: 0x27303C, scarfColor: 0x3B6E94, innerColor: 0xFAF8F3, tieColor: 0x7A2A2A, bagColor: 0x563522, hair: 0x1F1B18, skin: 0xEDC29D, height: 1.10, widthScale: 0.92 },
  },
  {
    id: 'teacher_fem', group: '老师', short: '女老师', tag: '黑长直套装裙', gender: 'female', isTeacher: true, speedMul: 0.58, speedLabel: '从容慢步 0.58×',
    umb: 0xD8B4BE,
    profile: { cut: 'long', slim: true, style: 'longcoat', handTote: true, shirt: 0x6E3B42, skirtColor: 0x6E3B42, winterColor: 0x4A2E35, winterSkirtColor: 0x3A2E35, scarfColor: 0xE6DFD2, innerColor: 0xFAF6EE, bagColor: 0x5C3328, hair: 0x1F1815, skin: 0xF4CFB0, height: 1.05, widthScale: 0.88, noHairRibbon: true },
  },
];

const walkAvatar = new THREE.Group();
walkAvatar.visible = false;
walkAvatar.position.set(17.5, 0.62, 82.0);
const walkFootShadow = makeFootShadow(0.42);
walkAvatar.add(walkFootShadow);
campus.add(walkAvatar);
const walkAvatarCache = new Map(); // `${roleId}:${season}` -> { parts, umb, holder }
let walkRoleId = (() => {
  try {
    const saved = localStorage.getItem('yw_walk_role');
    if (saved && WALK_AVATARS.some((r) => r.id === saved)) return saved;
  } catch (_) {}
  return 'boy_blue';
})();
const lastRoleByGender = {
  male: WALK_AVATARS.find((r) => r.id === walkRoleId && r.gender === 'male')?.id || 'boy_blue',
  female: WALK_AVATARS.find((r) => r.id === walkRoleId && r.gender === 'female')?.id || 'girl_long',
};
let walkAvatarActiveEntry = null;
let walkAvatarPhase = 0;

function getCurrentSeasonKey() {
  return weatherMode === 'blossom' ? 'spring' : (weatherMode === 'autumn' ? 'autumn' : (weatherMode === 'snow' ? 'winter' : 'summer'));
}
function getActiveWalkRole() {
  return WALK_AVATARS.find((r) => r.id === walkRoleId) || WALK_AVATARS[0];
}
function ensureWalkAvatarEntry(cfg, season) {
  const key = `${cfg.id}:${season}`;
  let entry = walkAvatarCache.get(key);
  if (!entry) {
    const holder = new THREE.Group();
    const parts = makeSculptPerson({...cfg.profile,adult:cfg.isTeacher}, season);
    holder.add(parts.model);
    const umb = makeUmbrella(cfg.umb);
    umb.position.y = cfg.isTeacher ? 0.16 : 0.04;
    holder.add(umb);
    holder.visible = false;
    walkAvatar.add(holder);
    entry = { key, cfg, season, parts, umb, holder };
    walkAvatarCache.set(key, entry);
  }
  return entry;
}
function renderWalkRoleUI() {
  const active = getActiveWalkRole();
  const strip = $('#walkRoleStrip');
  if (strip) {
    strip.querySelectorAll('.walk-role-chip').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.gender === active.gender));
    });
  }
  const sel = $('#walkRoleSelect');
  if (sel) {
    const sameGender = WALK_AVATARS.filter((r) => r.gender === active.gender);
    sel.innerHTML = '';
    sameGender.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r.id;
      opt.textContent = r.isTeacher ? `${r.short} (0.58×)` : r.short;
      if (r.id === active.id) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.value = active.id;
  }
}
function setWalkRole(roleId, fromUser = false) {
  const cfg = WALK_AVATARS.find((r) => r.id === roleId) || WALK_AVATARS[0];
  walkRoleId = cfg.id;
  lastRoleByGender[cfg.gender] = cfg.id;
  try { localStorage.setItem('yw_walk_role', walkRoleId); } catch (_) {}
  const curSeason = getCurrentSeasonKey();
  const entry = ensureWalkAvatarEntry(cfg, curSeason);
  walkAvatarCache.forEach((e) => { e.holder.visible = (e === entry); });
  walkAvatarActiveEntry = entry;
  entry.umb.visible = (weatherMode === 'rain');
  renderWalkRoleUI();
  if (fromUser) showWalkToast(`🧑 已切换角色：${cfg.group} · ${cfg.short}（${cfg.isTeacher ? '步速更从容稳重 0.58×' : cfg.tag}）`, 2400);
}
function cycleWalkRole() {
  const idx = WALK_AVATARS.findIndex((r) => r.id === walkRoleId);
  const next = WALK_AVATARS[(idx + 1) % WALK_AVATARS.length];
  setWalkRole(next.id, true);
}
{
  const strip = $('#walkRoleStrip');
  const sel = $('#walkRoleSelect');
  if (strip) {
    strip.addEventListener('pointerdown', (e) => e.stopPropagation());
    strip.querySelectorAll('.walk-role-chip').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const g = btn.dataset.gender;
        const active = getActiveWalkRole();
        if (active.gender !== g) {
          setWalkRole(lastRoleByGender[g] || WALK_AVATARS.find((r) => r.gender === g)?.id, true);
        }
      });
    });
  }
  if (sel) {
    sel.addEventListener('pointerdown', (e) => e.stopPropagation());
    sel.addEventListener('change', (e) => {
      e.stopPropagation();
      setWalkRole(sel.value, true);
      sel.blur();
    });
  }
}
setWalkRole(walkRoleId, false);

// 轻量 Toast 提示（门口“暂不支持室内漫步” / 故事路线打卡 / 摄影集章祝贺）
let walkToastTimer = null;
function showWalkToast(msg, ms = 3200) {
  const el = $('#walkToast');
  if (!el) return;
  if (document.body.classList.contains('in-interior')) ms=Math.min(ms,2200);
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(walkToastTimer);
  walkToastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// 3D 地面流光金色引导线（从当前位置经主道指向导航目标或故事路线下一站）
const navLineGroup = new THREE.Group();
navLineGroup.visible = false;
const navPathPts = new Float32Array(24 * 3);
const navPathGeo = new THREE.BufferGeometry();
navPathGeo.setAttribute('position', new THREE.BufferAttribute(navPathPts, 3));
const navPathLine = new THREE.Line(navPathGeo, new THREE.LineBasicMaterial({ color: 0xF5BE42, transparent: true, opacity: 0.94 }));
navLineGroup.add(navPathLine);
const navDots = [];
for (let i = 0; i < 6; i++) {
  const sp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xFFE68A, transparent: true, opacity: 0.92 })
  );
  navLineGroup.add(sp);
  navDots.push(sp);
}
const navBeacon = new THREE.Group();
const navBeaconRing = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.92, 24),
  new THREE.MeshBasicMaterial({ color: 0xF5BE42, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })
);
navBeaconRing.rotation.x = -Math.PI / 2;
const navBeaconCol = new THREE.Mesh(
  new THREE.CylinderGeometry(0.18, 0.42, 5.2, 12, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xFFD966, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false })
);
navBeaconCol.position.y = 2.6;
navBeacon.add(navBeaconRing, navBeaconCol);
navLineGroup.add(navBeacon);
campus.add(navLineGroup);

// 10 位全校楼前向导 NPC ＋ RPG 校园寻访彩蛋任务系统（头顶 ! / ★ / ✓ 轻标识 + 走近转身招手 + 自动轻对话气泡不锁屏 + 串联金线接力 + 集齐「盐外全校通」限定金章！）
const WALK_NPCS = [
  {
    id: 'guard', badge: '校门迎新', place: '老校门 / 东南门', name: '校门保安大叔', x: 19.8, z: 111.2, ry: -0.6, role: 'teacher_male', suit: 0x2A4158,
    text: '“回来啦？又忘了戴校牌哇！快进校门逛逛，当年周五下午机场路土桥段 76 号门前排满接娃大巴和私家车，热闹得很。”',
    hint: '💡 小彩蛋：顺手沿着梧桐道往北走，去「中学部教学楼」找正对喷水池的班主任报个到吧！',
    nextId: 'middle',
    extra: { label: '🎞 去翻同学老合照', action: () => { if (walkOn) setWalk(false); showView('alumni'); } },
    filter: () => F.gate(),
  },
  {
    id: 'hall', badge: '艺术向导', place: '音乐厅 · 大花园', name: '音乐厅声乐女老师', x: 12.15, z: 115.55, ry: 1.55, role: 'teacher_female', suit: 0x7A4856,
    text: '“圆顶音乐厅里回荡过多少届迎新晚会、十佳歌手和合唱排练的掌声！门口大花园里春天满是红花，演完节目大家总爱在台阶上拍合影。”',
    hint: '💡 向导指引：从这里折回林荫道一路向北，正前方就是中学部教学楼和十字喷水池。',
    nextId: 'middle',
    filter: () => F.hall(),
  },
  {
    id: 'middle', badge: '中学部导师', place: '中学部教学楼北门', name: '中学部班主任', x: -0.5, z: 45.2, ry: Math.PI, role: 'teacher_male', suit: 0x324152,
    text: '“站在这儿一抬头就能看全：操场南球门、十字喷水池和咱们中学部大门正好三点一线！当年晚自习下课铃一响，全楼涌出来往宿舍和食堂跑的劲头，现在想想还是热血。”',
    hint: '💡 任务接力：东边紧挨着就是行政楼与蓝白格乒乓球广场，去找校史女老师聊聊盐外二十余年变化吧！',
    nextId: 'admin',
    filter: () => F.lm('campus'),
  },
  {
    id: 'admin', badge: '校史向导', place: '行政楼 · 师魂亭广场', name: '行政楼校史女老师', x: 23.6, z: 42.0, ry: -1.55, role: 'teacher_female', suit: 0x355C54,
    text: '“行政楼三层玻璃外廊里藏着老图书馆的书香气，门前蓝白格广场每天课间都抢不到乒乓球台，旁边的六角师魂亭和红砖大树陪着一届又一届盐外人毕业。”',
    hint: '💡 向导指引：继续沿着东林荫道往北走几步，就是国际部教学楼与 300 米操场啦！',
    nextId: 'intl',
    extra: { label: '📖 看盐外校史今昔', action: () => { if (walkOn) setWalk(false); showView('history'); } },
    filter: () => F.library(),
  },
  {
    id: 'intl', badge: '双语向导', place: '国际部教学楼前', name: '国际部英语辅导员', x: 23.4, z: 11.5, ry: -1.55, role: 'teacher_female', suit: 0x486580,
    text: '“Morning！国际部门前这段防腐木围栏外就是宽阔的 300 米红跑道，楼后是安静的草坪枕木路，再往东北角走两步就是和直道等宽的立定跳远沙坑。”',
    hint: '💡 任务接力：跨过跑道往操场边走，体育老师正吹着哨子等你切磋呢！',
    nextId: 'pe',
    filter: () => F.lm('campus'),
  },
  {
    id: 'pe', badge: '操场教练', place: '300米田径场边', name: '操场体育老师', x: 13.6, z: 15.8, ry: -1.8, role: 'teacher_male', suit: 0xB84A39,
    text: '“别偷懒，300 米跑道最后两圈坚持住！周一清晨全校蓝白校服在操场站方阵升国旗，下午绿草坪上永远少不了追着足球满场狂奔的身影。”',
    hint: '💡 向导指引：往西穿过操场，去小学部圆弧教学楼和蓝小操场转一转吧！',
    nextId: 'primary',
    extra: { label: '☀ 切盛夏看老泳池', action: () => { setEra(true); setWeather('sunny', true); showWalkToast('☀ 已切回昔日盛夏！快去西边露天老泳池看 6 泳道畅游～', 3400); } },
    filter: () => F.playground(),
  },
  {
    id: 'primary', badge: '小学部导师', place: '小学部圆弧楼前', name: '小学部语文女老师', x: -21.4, z: 17.5, ry: 1.55, role: 'teacher_female', suit: 0x8F5246,
    text: '“绕过小学部圆弧楼就是那片最受欢迎的蓝色小操场和露天洗手台，西边还立着一大一小两栋独栋实验楼。多少同学都是从这里系着红领巾一步步长大的。”',
    hint: '💡 任务接力：沿着西边这条通道一路向北，前面就是全校最让人怀念的露天老泳池 / 下沉图书馆！',
    nextId: 'pool',
    filter: () => F.lm('campus'),
  },
  {
    id: 'pool', badge: '时空见证人', place: '露天老泳池 / 下沉图书馆', name: '泳池边学姐', newName: '下沉图书馆学姐', x: -21.2, z: -14.2, ry: 1.5, role: 'student', suit: 0xF2EFEA, girl: true,
    text: '“以前夏天最盼着这片六泳道露天老泳池放水，蓝拱长廊爬满爬山虎和白七里香，晚风里全是夏天的味道！想知道这里后来变成什么样了吗？”',
    newText: '“2021 年春天，承载了无数人夏夜记忆的露天老泳池原址改建成了这座下沉式图书馆——层层阶梯下沉广场配木格栅主楼，换了一种方式继续陪着盐外学弟学妹。”',
    hint: '💡 时空彩蛋：点下方按钮可以原地切换「昔日老泳池 ↔ 今日下沉馆」对比实景变化！',
    nextId: 'canteen',
    extra: {
      label: () => (isOldEra ? '🕰 穿越看今日下沉馆' : '🕰 回到昔日老泳池'),
      action: () => { setEra(!isOldEra); showWalkToast(isOldEra ? '🕰 已回到昔日盐外（2011–2020）：六泳道露天老泳池回来了！' : '🕰 已穿越至今日盐外（2021–2026）：原址长出了下沉式图书馆！', 3400); },
    },
    filter: () => (isOldEra ? F.pool() : F.library()),
  },
  {
    id: 'canteen', badge: '干饭向导', place: '一食堂南门', name: '一食堂干饭学长', x: -24.4, z: -57.5, ry: 0.4, role: 'student', suit: 0x3D6A62, girl: false,
    text: '“下课铃一打就要狂奔过操场冲向一食堂！二楼的小炒、一楼的面条，还有昔日南边小卖部排长队买的冰棒和烤肠，这会儿隔着屏幕都闻着香味了。”',
    hint: '💡 最后一站：往东穿过四片北区篮球场，去原美乐幼儿园 / 盐外附小找最后一站向导老师吧！',
    nextId: 'kinder',
    filter: () => F.canteen(),
  },
  {
    id: 'kinder', badge: '童年彩蛋', place: '原美乐幼儿园 / 盐外附小', name: '美乐幼儿园带班老师', newName: '盐外附小教导老师', x: 6.0, z: -59.5, ry: 0.0, role: 'teacher_female', suit: 0xC46C45,
    text: '“欢迎来到校园最北边的美乐幼儿园！早晚小黄校车就停在门口，绕到楼后院还能看到彩色滑滑梯、秋千和小操场——好多盐外娃的童年第一步就是从这迈出的。”',
    newText: '“这里曾是陪伴老校友长大的美乐幼儿园，如今升级成了盐外附小北楼。站在北区四片篮球场边看夕阳落下来，依旧是记忆里最温暖的盐外校园。”',
    hint: '💡 寻访圆满彩蛋：聊齐全部 10 位校园向导，即可解锁专属「盐外全校通」金边朱砂明信片印章！',
    nextId: 'guard',
    extra: {
      label: () => (isOldEra ? '🛝 绕去后院看游乐场' : '🕰 切昔日看老幼儿园'),
      action: () => {
        if (!isOldEra) { setEra(true); showWalkToast('🕰 已切回昔日盐外：原美乐幼儿园和楼后游乐场出现啦！', 3200); }
        else { setActiveNav({ name: '幼儿园后院小游乐场', x: 6.0, z: -76.5 }); showWalkToast('🧭 金线已引路至楼后彩色滑滑梯游乐场～', 3000); }
      },
    },
    filter: () => F.lm('campus'),
  },
];

// 3 张共享 64×64 NPC 头顶状态轻标记贴图（! 未聊 / ★ 当前任务目标 / ✓ 已聊，极低显存开销）
function makeNpcBadgeTex(symbol, bg, fg, ring) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ring; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(32, 32, 25, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px "PingFang SC", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: true, depthWrite: false });
}
const npcSpriteMatNew    = makeNpcBadgeTex('!', '#F5BE42', '#261B0A', '#FFFDF8');
const npcSpriteMatTarget = makeNpcBadgeTex('★', '#D94E3B', '#FFF5C4', '#FFE27A');
const npcSpriteMatDone   = makeNpcBadgeTex('✓', '#244F45', '#FFFDF8', '#D7ECE4');

const metNpcs = new Set(Array.isArray(safeGetJSON('yw_walk_npcs_met', [])) ? safeGetJSON('yw_walk_npcs_met', []) : []);
const saveMetNpcs = () => { safeSetJSON('yw_walk_npcs_met', [...metNpcs]); };
let npcAutoPopup = safeGet('yw_npc_auto', '0') === '1';
let npcQuestTargetId = null;
const npcAutoCooldown = new Map(); // npc.id -> timestamp
let npcCurrentAutoId = null;

function getNpcDisplayName(npc) { return (!isOldEra && npc.newName) ? npc.newName : npc.name; }
function getNpcDisplayText(npc) { return (!isOldEra && npc.newText) ? npc.newText : npc.text; }

const NPC_SCULPT_PROFILES = {
  guard:   { style: 'security',  cut: 'crop',    shirt: 0x2A4158, pants: 0x1E2B3A, accent: 0x20354B, winterColor: 0x1D2E40, scarfColor: 0x3B6E94, hair: 0x221E1C, skin: 0xEBC09A, height: 1.08, widthScale: 0.92, umb: 0x2A3644 },
  hall:    { style: 'longcoat',  cut: 'long',    slim: true, handTote: true, shirt: 0x7A4856, skirtColor: 0x7A4856, winterColor: 0x58333E, winterSkirtColor: 0x452A33, scarfColor: 0xF2E4CF, bagColor: 0x5C3328, hair: 0x211916, skin: 0xF4CFB0, height: 1.03, noHairRibbon: true, umb: 0x8F4A58 },
  middle:  { style: 'briefcase', cut: 'side',    glasses: true, shirt: 0x324152, pants: 0x232B36, winterColor: 0x25303D, scarfColor: 0x6E2A28, bagColor: 0x563522, hair: 0x1F1B18, skin: 0xEDC29D, height: 1.08, widthScale: 0.92, umb: 0x2A3644 },
  admin:   { style: 'longcoat',  cut: 'bob',     slim: true, glasses: true, shirt: 0x355C54, skirtColor: 0x355C54, winterColor: 0x28433D, winterSkirtColor: 0x243430, scarfColor: 0xE6DFD2, hair: 0x221A16, skin: 0xF3CCB0, height: 1.03, umb: 0x4F7A70 },
  intl:    { style: 'badge',     cut: 'pony',    slim: true, shirt: 0x486580, pants: 0x2B3644, accent: 0xD9A74A, winterColor: 0x33495E, scarfColor: 0xC93832, hair: 0x36241C, skin: 0xF3CCB0, height: 1.02, umb: 0x5C7E9E },
  pe:      { style: 'sport',     cut: 'crop',    shirt: 0xB84A39, pants: 0x252C36, winterColor: 0x8F3426, scarfColor: 0xE6DFD2, hair: 0x201B18, skin: 0xE9BB94, height: 1.08, widthScale: 0.92, whiteShoes: true, umb: 0x2A3644 },
  primary: { style: 'longcoat',  cut: 'bun',     slim: true, glasses: true, shirt: 0x8F5246, skirtColor: 0x8F5246, accent: 0xE8BA4A, winterColor: 0x6C3D34, winterSkirtColor: 0x4D302A, scarfColor: 0xF0E4CF, hair: 0x241B17, skin: 0xF4CFB0, height: 1.02, umb: 0xA86B5E },
  pool:    { style: 'book',      cut: 'long',    slim: true, collar: true, shirt: 0xF2EFEA, autumnColor: 0xE5DDD0, pants: 0x2C3C54, accent: 0x5C89A6, winterColor: 0x4C6B82, scarfColor: 0xC93832, hair: 0x231B17, skin: 0xF4CFB0, height: 0.95, umb: 0xBCE0F5 },
  canteen: { style: 'backpack',  cut: 'tousled', shirt: 0x3D6A62, pants: 0x2B303A, bagColor: 0x2D4A44, winterColor: 0x2C4B45, scarfColor: 0xE8BA4A, hair: 0x211B18, skin: 0xEFC29C, height: 0.97, whiteShoes: true, umb: 0xCBE2D4 },
  kinder:  { style: 'skirt',     cut: 'bob',     slim: true, shirt: 0xC46C45, skirtColor: 0x4F3D35, skirtTrim: 0xF5E8D4, winterColor: 0x994F30, scarfColor: 0xF2E4CF, hair: 0x2B1E18, skin: 0xF4CFB0, height: 1.01, umb: 0xD98B68 },
};

const npcRings = [];
const npcClickTargets = [];
function registerNpcClickable(root, npc) {
  root.traverse((ch) => {
    if (ch.isMesh) {
      ch.userData.npcObj = npc;
      npcClickTargets.push(ch);
    }
  });
}
function ensureNpcNear(npc, season) {
  const key = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  let rec = npc.nearCache.get(key);
  if (!rec) {
    rec = makeSculptPerson({...npc.sculptProfile, adult:npc.role.startsWith('teacher')}, key);
    rec.model.visible = false;
    npc.nearHolder.add(rec.model);
    registerNpcClickable(rec.model, npc);
    npc.nearCache.set(key, rec);
  }
  return rec;
}
function setNpcLodState(npc, showNear, season) {
  npc.isNear = showNear;
  npc.proxy.group.visible = !showNear;
  const wantKey = (season === 'spring' || season === 'autumn' || season === 'winter') ? season : 'summer';
  npc.proxy.topMat.color.setHex(wantKey === 'winter' ? (npc.sculptProfile.winterColor || npc.suit) : npc.suit);
  if (showNear) {
    const rec = ensureNpcNear(npc, wantKey);
    npc.nearCache.forEach((r, k) => { r.model.visible = (k === wantKey); });
    npc.activeNear = rec;
  } else {
    npc.nearCache.forEach((r) => { r.model.visible = false; });
    npc.activeNear = null;
  }
}

WALK_NPCS.forEach((npc, idx) => {
  const prof = NPC_SCULPT_PROFILES[npc.id] || { style: 'badge', cut: 'side', shirt: npc.suit, pants: 0x2B3644, hair: 0x211B18, skin: 0xF1C7A3, height: 1.0, umb: 0x4A5A6E };
  npc.sculptProfile = prof;
  const g = new THREE.Group();
  g.position.set(npc.x, 0.62, npc.z);
  g.rotation.y = npc.ry;
  g.userData.customPose = true;

  const footShadow = makeFootShadow(0.40);
  g.add(footShadow);

  const proxy = guideProxy(npc.suit, prof.height || 1.0);
  g.add(proxy.group);
  registerNpcClickable(proxy.group, npc);

  const nearHolder = new THREE.Group();
  g.add(nearHolder);

  const umb = makeUmbrella(prof.umb || 0x4A5A6E);
  umb.position.y = npc.role.startsWith('teacher') ? 0.16 : 0.04;
  g.add(umb);
  g.userData.umbrella = umb;

  npc.mesh = g;
  npc.proxy = proxy;
  npc.nearHolder = nearHolder;
  npc.nearCache = new Map();
  npc.activeNear = null;
  npc.isNear = false;
  npc.curYaw = npc.ry;
  npc.waveAmt = 0;

  const sp = new THREE.Sprite(metNpcs.has(npc.id) ? npcSpriteMatDone : npcSpriteMatNew);
  sp.scale.set(0.86, 0.86, 1);
  sp.position.set(0, npc.role.startsWith('teacher') ? 2.48 : 2.22, 0);
  sp.userData.npcObj = npc;
  g.add(sp);
  npcClickTargets.push(sp);
  npc.badgeSprite = sp;
  npc.badgeBaseY = sp.position.y;
  campus.add(g);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.95, 22),
    new THREE.MeshBasicMaterial({ color: 0xF5BE42, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(npc.x, 0.66, npc.z);
  campus.add(ring);
  npcRings.push({ ring, phase: idx * 1.1, npc });
});

// v56/v95 校内主干道去底面石砌树池框（深棕树穴土）＋ 三色彩叶波浪花境（采用平滑有机 shrubClusterGeo，0 新增纹理！）
v56TreePits = buildCampusTreePitsAndWaves({
  campus,
  treePitCandidates: campusTreePitCandidates,
  leafClusterGeo,
  shrubClusterGeo,
  surfLeaf,
  isSafeGarden: v41IsSafeGardenRef,
  walkNpcs: WALK_NPCS,
  parkourRoads: CORE_PARKOUR_ROADS,
});

window.__applySculptPeopleSeason = (season) => {
  syncHeroineSeason(season);
  const cfg = getActiveWalkRole();
  const entry = ensureWalkAvatarEntry(cfg, season);
  walkAvatarCache.forEach((e) => { e.holder.visible = (e === entry); });
  walkAvatarActiveEntry = entry;
  entry.umb.visible = (weatherMode === 'rain');
  WALK_NPCS.forEach((npc) => {
    setNpcLodState(npc, npc.isNear, season);
  });
};
function refreshNpcSprites() {
  WALK_NPCS.forEach((npc) => {
    if (!npc.badgeSprite) return;
    if (npcQuestTargetId === npc.id) npc.badgeSprite.material = npcSpriteMatTarget;
    else if (metNpcs.has(npc.id)) npc.badgeSprite.material = npcSpriteMatDone;
    else npc.badgeSprite.material = npcSpriteMatNew;
  });
}

// 2D 小地图建筑清单（1:1 实景精准坐标，短名防重叠，全模式通用，随昔日/今日动态切换！）
const MAP_POIS = [
  { id: 'gate',    name: '老校门',   newName: '东南门',     x: 20,  z: 124, w: 18, d: 11, col: '#C86B4E', tx: 19.2, tz: 112.5, yaw: Math.PI },
  { id: 'hall',    name: '音乐厅',   x: 2,   z: 112, w: 18, d: 14, col: '#B77D52', tx: 9.5,  tz: 102.0, yaw: -Math.PI * 0.65 },
  { id: 'avenue',  name: '林荫道',   x: 16,  z: 88,  w: 6,  d: 36, col: '#6FA172', tx: 17.5, tz: 76.5,  yaw: Math.PI },
  { id: 'dormF',   name: '女宿',     x: 37,  z: 77,  w: 15, d: 14, col: '#C57B7B', tx: 22.0, tz: 74.0,  yaw: Math.PI * 0.5 },
  { id: 'pond',    name: '水池',     x: 35,  z: 61,  w: 11, d: 8,  col: '#5B9BB4', tx: 24.5, tz: 61.5,  yaw: Math.PI * 0.5 },
  { id: 'admin',   name: '行政楼',   x: 36,  z: 42,  w: 14, d: 22, col: '#9B8976', tx: 22.8, tz: 45.0,  yaw: Math.PI * 0.5 },
  { id: 'middle',  name: '中学部',   x: -0.5, z: 54, w: 27, d: 11, col: '#C68559', tx: -0.5, tz: 43.8,  yaw: 0.0 },
  { id: 'intl',    name: '国际部',   x: 32,  z: 5,   w: 12, d: 22, col: '#8E99A2', tx: 21.5, tz: 5.0,   yaw: Math.PI * 0.5 },
  { id: 'track',   name: '操场',     x: 0,   z: 0,   w: 32, d: 64, col: '#69A065', tx: 12.5, tz: 18.5,  yaw: -Math.PI * 0.72 },
  { id: 'primary', name: '小学部',   x: -33, z: 16,  w: 14, d: 26, col: '#D09464', tx: -21.5,tz: 16.0,  yaw: -Math.PI * 0.5 },
  { id: 'pool',    name: '老泳池',   x: -31, z: -27.5, w: 16, d: 33, col: '#4F9BBF', tx: -21.4,tz: -18.0, yaw: -Math.PI * 0.56, era: 'old' },
  { id: 'pool',    name: '下沉馆',   x: -31, z: -22,   w: 16, d: 26, col: '#4F9BBF', tx: -21.4,tz: -18.0, yaw: -Math.PI * 0.56, era: 'new' },
  { id: 'shop',    name: '小卖部',   x: -29.4, z: -50.6, w: 9.2, d: 4.4, col: '#D45742', tx: -29.4, tz: -55.0, yaw: 0.0,    era: 'old' },
  { id: 'shop',    name: '小卖部',   x: -34.0, z: -42.4, w: 12,  d: 5,   col: '#D45742', tx: -33.4, tz: -47.25, yaw: 0.0,    era: 'new' },
  { id: 'bball',   name: '篮球场',   x: 0,   z: -48, w: 28, d: 14, col: '#C05A45', tx: 6.5,  tz: -48.0, yaw: -Math.PI * 0.5 },
  { id: 'dormM',   name: '男宿',     x: -42, z: -70, w: 15, d: 20, col: '#6F8BA4', tx: -27.0,tz: -64.0, yaw: -Math.PI * 0.5 },
  { id: 'canteen', name: '食堂',     x: -19, z: -69, w: 16, d: 15, col: '#C78A4E', tx: -23.0,tz: -58.0, yaw: Math.PI * 0.9 },
  { id: 'kinder',  name: '幼儿园',   newName: '附小',       x: 7,   z: -68, w: 20, d: 11, col: '#D4804A', tx: 6.0, tz: -59.5, yaw: Math.PI },
  { id: 'kplay',   name: '游乐场',   x: 7,   z: -83, w: 20, d: 11, col: '#E59A4B', tx: 6.0, tz: -76.5, yaw: Math.PI, era: 'old' },
];
let mapOpen = false, mapSelectedPoi = null, mapHoveredPoi = null, mapDrawTick = 0, mapBaseMode = 'hand';
let activeNavGoal = null; // { name, x, z, routeStopIdx? }

// 3 条盐外怀旧故事路线（每条 4 站，走完自动盖「全线打卡」朱砂章并支持领足迹明信片）
const WALK_ROUTES = [
  {
    id: 'enroll',
    title: '那年报到日',
    desc: '提着行李箱踏进机场路土桥段 76 号，穿过梧桐林荫大道去中学部报到，再把床单铺进宿舍。',
    stops: [
      { name: '盐外校门', x: 19.2, z: 112.5, note: '第一次踏进机场路土桥段 76 号，一切从这里开始。' },
      { name: '梧桐林荫大道', x: 17.5, z: 82.0, note: '树影斑驳的梧桐大道，走过一千遍也走不腻。' },
      { name: '中学部教学楼', x: 1.5, z: 43.8, note: '红墙走廊里找班级分班表，新同桌正朝你笑。' },
      { name: '女生公寓与水池', x: 24.5, z: 62.0, note: '铺好蓝白格子床单，去北侧弯月水池边背会儿单词，盐外寄宿青春正式启程！' },
    ],
  },
  {
    id: 'rush',
    title: '泳池与干饭冲刺',
    desc: '下课铃一响，绕过老泳池/下沉馆与 300 米操场，一鼓作气冲向一食堂抢热气腾腾的窗口！',
    stops: [
      { name: '中学部广场', x: 1.5, z: 43.8, note: '下课铃声响起，把书往桌洞一塞准备开冲！' },
      { name: '老泳池 / 下沉馆', x: -21.4, z: -15.0, note: '昔日六泳道碧波荡漾，今日下沉书院静谧书香。' },
      { name: '300米田径场', x: 12.5, z: 12.0, note: '横穿红色塑胶跑道，操场上总有人在挥拍奔跑。' },
      { name: '一二食堂大道', x: -24.2, z: -58.0, note: '顺利抢到窗口第一波！干饭人的盐外快乐达成！' },
    ],
  },
  {
    id: 'friday',
    title: '周五拖箱放学的路',
    desc: '背上书包拖着行李箱，一路路过篮球场、行政楼与体育馆，奔向校门口回家的阳光。',
    stops: [
      { name: '宿舍楼前出发', x: -26.0, z: -58.0, note: '周五下午收拾好一周的卷子和换洗衣物。' },
      { name: '北区篮球场', x: 6.5, z: -49.5, note: '路过篮球场和幼儿园门口，还能听见打球声和笑声。' },
      { name: '行政楼前东主道', x: 22.5, z: 55.0, note: '老师们的自行车与小电瓶车整齐停在行政楼南阶前。' },
      { name: '校门广场回家', x: 19.2, z: 112.5, note: '走出校门回头望一眼盐外，下周日傍晚再见！' },
    ],
  },
];
let activeRouteId = null, routeStopIdx = 0;
const completedRoutes = new Set(Array.isArray(safeGetJSON('yanwai-routes-v1', [])) ? safeGetJSON('yanwai-routes-v1', []) : []);

// 6 枚盐外地标摄影集章（拍照或按 P 键自动判定解锁并可印上明信片！）
const WALK_STAMPS = [
  { id: 'gate',   title: '校门印',     sub: '土桥76号',   x: 19.2,  z: 114.0, r: 24 },
  { id: 'avenue', title: '林荫印',     sub: '梧桐夹道',   x: 17.5,  z: 82.0,  r: 22 },
  { id: 'track',  title: '操场印',     sub: '红道绿茵',   x: 2.0,   z: 2.0,   r: 30 },
  { id: 'pool',   title: '泳池书香印', sub: '碧波下沉馆', x: -26.0, z: -20.0, r: 24 },
  { id: 'pond',   title: '弯月水池印', sub: '假山映垂柳', x: 31.0,  z: 61.4,  r: 22 },
  { id: 'sky',    title: '双流云天印', sub: '飞鸟航迹月', x: 0,     z: 0,     r: 999, isSky: true },
];
const unlockedStamps = new Set(Array.isArray(safeGetJSON('yanwai-stamps-v1', [])) ? safeGetJSON('yanwai-stamps-v1', []) : []);
let latestPostcardSeal = null; // 传给明信片的最新圆形朱砂印章文案 { title, sub }

function saveStamps() {
  safeSetJSON('yanwai-stamps-v1', [...unlockedStamps]);
}
function saveRoutes() {
  safeSetJSON('yanwai-routes-v1', [...completedRoutes]);
}

function setActiveNav(goal) {
  activeNavGoal = goal;
  const bn = $('#walkNavBanner'), nt = $('#walkNavTarget');
  if (goal) {
    navLineGroup.visible = true;
    navBeacon.position.set(goal.x, 0.68, goal.z);
    if (bn && nt) { nt.textContent = goal.name; bn.hidden = false; }
  } else {
    navLineGroup.visible = false;
    if (bn) bn.hidden = true;
  }
}

function updateNavLineGeometry(now) {
  if (!activeNavGoal || !navLineGroup.visible) return;
  const sx = walkPos.x, sz = walkPos.z, gx = activeNavGoal.x, gz = activeNavGoal.z;
  // 若横向跨越建筑区，自动借道最近南北主干道（x=18 东主道或 x=-21 西林荫道）平滑折线
  const waypoints = [[sx, sz]];
  if (Math.abs(gx - sx) > 22 && Math.abs(gz - sz) > 18) {
    const laneX = Math.abs(sx - 18) < Math.abs(sx + 21) ? 18.5 : -21.2;
    waypoints.push([laneX, sz], [laneX, gz]);
  }
  waypoints.push([gx, gz]);
  const segs = [];
  let totalL = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [x1, z1] = waypoints[i], [x2, z2] = waypoints[i + 1];
    const l = Math.hypot(x2 - x1, z2 - z1);
    if (l > 0.01) { segs.push({ x1, z1, x2, z2, l, acc: totalL }); totalL += l; }
  }
  if (totalL < 0.1) return;
  const sampleAt = (u) => {
    const target = u * totalL;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (target <= s.acc + s.l || i === segs.length - 1) {
        const k = Math.max(0, Math.min(1, (target - s.acc) / s.l));
        return [s.x1 + (s.x2 - s.x1) * k, s.z1 + (s.z2 - s.z1) * k];
      }
    }
    return [gx, gz];
  };
  const arr = navPathGeo.attributes.position.array;
  for (let i = 0; i < 24; i++) {
    const [px, pz] = sampleAt(i / 23);
    arr[i * 3] = px; arr[i * 3 + 1] = 0.78; arr[i * 3 + 2] = pz;
  }
  navPathGeo.attributes.position.needsUpdate = true;
  const flow = (now * 0.00028) % 1;
  navDots.forEach((d, i) => {
    const u = (flow + i / navDots.length) % 1;
    const [px, pz] = sampleAt(u);
    d.position.set(px, 0.94 + Math.sin(now * 0.006 + i) * 0.12, pz);
  });
  navBeaconRing.scale.setScalar(0.9 + Math.sin(now * 0.005) * 0.18);
  navBeaconCol.rotation.y = now * 0.0012;
}

function renderStampUI() {
  const cnt = unlockedStamps.size;
  const sb = $('#walkStampBtn'), sc = $('#walkStampCount'), sg = $('#walkStampGrid');
  if (sb) sb.textContent = `🏅 ${cnt}/${WALK_STAMPS.length}`;
  if (sc) sc.textContent = String(cnt);
  if (!sg) return;
  sg.innerHTML = WALK_STAMPS.map((st) => {
    const got = unlockedStamps.has(st.id);
    return `<button type="button" class="walk-stamp-card${got ? ' got' : ''}" data-stamp="${st.id}">
      <span class="walk-stamp-seal">${got ? '印' : '未'}</span>
      <strong>${st.title}</strong>
      <small>${got ? '已集章 · ' + st.sub : '点此金线导航'}</small>
    </button>`;
  }).join('');
  sg.querySelectorAll('button[data-stamp]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const st = WALK_STAMPS.find((s) => s.id === b.dataset.stamp);
      if (!st) return;
      if (st.isSky) {
        showWalkToast('📷 抬头仰望天空（或高空视角）按 P 键拍照，即可解锁「双流云天印」～', 3600);
        return;
      }
      if (!walkOn) setWalk(true, 'avenue');
      setActiveNav({ name: `${st.title}（${st.sub}）`, x: st.x, z: st.z });
      $('#walkStampPanel').hidden = true;
      showWalkToast(`🧭 已开启金线导航前往「${st.sub}」，走近按 P 拍照即可盖红章！`);
    });
  });
}

function checkPhotoStampUnlock() {
  let picked = null;
  if (walkOn) {
    if (walkPitch > 0.24) picked = WALK_STAMPS.find((s) => s.id === 'sky');
    if (!picked) {
      let bestD = Infinity;
      WALK_STAMPS.forEach((s) => {
        if (s.isSky) return;
        const d = Math.hypot(s.x - walkPos.x, s.z - walkPos.z);
        if (d < s.r && d < bestD) { bestD = d; picked = s; }
      });
    }
  } else {
    // 全景/导览/跟拍模式下，按相机朝向焦点就近判定地标印章或云天印
    campus.updateMatrixWorld(true);
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(controls.target).applyMatrix4(_invCampus);
    let bestD = Infinity;
    WALK_STAMPS.forEach((s) => {
      if (s.isSky) return;
      const d = Math.hypot(s.x - _camLocalP.x, s.z - _camLocalP.z);
      if (d < s.r + 12 && d < bestD) { bestD = d; picked = s; }
    });
    if (!picked) picked = WALK_STAMPS.find((s) => s.id === 'sky');
  }
  if (!picked) picked = WALK_STAMPS[1];
  const isNew = !unlockedStamps.has(picked.id);
  unlockedStamps.add(picked.id);
  saveStamps();
  latestPostcardSeal = { title: picked.title, sub: picked.sub };
  renderStampUI();
  showWalkToast(
    isNew
      ? `🏅 解锁新红章「${picked.title} · ${picked.sub}」（${unlockedStamps.size}/${WALK_STAMPS.length}），已盖在明信片上！`
      : `📷 已拍下「${picked.sub}」，明信片已盖「${picked.title}」朱砂章～`,
    3600
  );
  return picked;
}

function renderRouteUI() {
  const mBox = $('#routeMomentsBox');
  if (mBox && !mBox.dataset.bound) {
    mBox.dataset.bound = '1';
    mBox.innerHTML = `
      <div class="rm-title">🕰 那时候 · 直达怀旧时刻</div>
      <div class="rm-btns">
        <button type="button" data-open-moment="friday_home">🧳 周五回家 / 周日返校</button>
        <button type="button" data-open-moment="old_pool">🏊 这里以前是游泳池</button>
      </div>`;
    mBox.querySelectorAll('button[data-open-moment]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if ($('#walkRoutePanel')) $('#walkRoutePanel').hidden = true;
        if (memoryMoments) memoryMoments.open(btn.dataset.openMoment);
      });
    });
  }
  const tabs = $('#walkRouteTabs'), body = $('#walkRouteBody');
  if (!tabs || !body) return;
  const curId = activeRouteId || WALK_ROUTES[0].id;
  tabs.innerHTML = WALK_ROUTES.map((r) => {
    const done = completedRoutes.has(r.id);
    return `<button type="button" class="${r.id === curId ? 'active' : ''}" data-rid="${r.id}">${done ? '✓ ' : ''}${r.title}</button>`;
  }).join('');
  tabs.querySelectorAll('button[data-rid]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const rid = b.dataset.rid;
      if (activeRouteId !== rid) { activeRouteId = rid; routeStopIdx = 0; }
      const rt = WALK_ROUTES.find((r) => r.id === rid);
      if (rt) {
        const st = rt.stops[Math.min(routeStopIdx, rt.stops.length - 1)];
        setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true });
      }
      renderRouteUI();
    });
  });
  const rt = WALK_ROUTES.find((r) => r.id === curId) || WALK_ROUTES[0];
  const isRunning = activeRouteId === rt.id;
  const isAllDone = completedRoutes.has(rt.id);
  body.innerHTML = `
    <p class="walk-route-desc">${rt.desc}</p>
    <ol class="walk-route-steps">
      ${rt.stops.map((st, idx) => {
        const passed = isAllDone || (isRunning && idx < routeStopIdx);
        const cur = isRunning && idx === routeStopIdx && !isAllDone;
        return `<li class="${passed ? 'done' : (cur ? 'cur' : '')}">
          <div><strong>${idx + 1}. ${st.name}</strong><small>${st.note}</small></div>
          <button type="button" class="walk-step-go" data-sidx="${idx}">${passed ? '重访' : '前往'}</button>
        </li>`;
      }).join('')}
    </ol>
    <div class="walk-route-actions">
      <button type="button" id="walkRouteStartBtn" class="walk-act-btn">${isRunning ? '🧭 继续金线导航' : '🧭 开启此路线'}</button>
      ${isAllDone ? '<button type="button" id="walkRouteCardBtn" class="walk-act-btn alt">🪪 领全线红章明信片</button>' : ''}
    </div>`;
  const startBtn = $('#walkRouteStartBtn');
  if (startBtn) startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    activeRouteId = rt.id;
    if (routeStopIdx >= rt.stops.length) routeStopIdx = 0;
    const st = rt.stops[routeStopIdx];
    if (!walkOn) setWalk(true, 'gate');
    setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true });
    $('#walkRoutePanel').hidden = true;
    showWalkToast(`🧭 已开启《${rt.title}》，请沿地面金线前往第 ${routeStopIdx + 1} 站「${st.name}」`);
    renderRouteUI();
  });
  const cardBtn = $('#walkRouteCardBtn');
  if (cardBtn) cardBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    latestPostcardSeal = { title: '全线打卡', sub: rt.title };
    if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true);
  });
  body.querySelectorAll('.walk-step-go').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(b.dataset.sidx);
      const st = rt.stops[idx];
      if (!st) return;
      activeRouteId = rt.id; routeStopIdx = idx;
      if (!walkOn) setWalk(true, 'avenue');
      walkPos.set(st.x, 0, st.z);
      walkTarget = null; walkMarker.visible = false;
      setActiveNav({ name: `${rt.title} · ${st.name}`, x: st.x, z: st.z, isRoute: true });
      $('#walkRoutePanel').hidden = true;
      renderRouteUI();
    });
  });
}

// 高清 2.5D 手绘风校园导览小地图渲染（交由 js/minimap.js 统一绘制，支持四季/暗房/双年代/悬停与漫步+全景全模式）
function syncMinimapMetaUI() {
  const badge = $('#walkMapEraBadge');
  if (badge) {
    const compact = window.innerWidth <= 600;
    badge.textContent = isOldEra ? (compact ? '昔日' : '昔日 2011–2020') : (compact ? '今日' : '今日 2021–2026');
    badge.classList.toggle('is-new', !isOldEra);
  }
  const baseBtn = $('#walkMapBaseBtn');
  if (baseBtn) {
    baseBtn.textContent = mapBaseMode === 'sat' ? '切手绘' : '切卫星';
    baseBtn.classList.toggle('active', mapBaseMode === 'sat');
  }
  const tpBtn = $('#walkMapTpBtn');
  if (tpBtn) tpBtn.textContent = walkOn ? '⚡ 前往' : '⚡ 飞去看';
  const bar = $('#walkMapSelBar'), nm = $('#walkMapSelName');
  if (bar && nm) {
    if (mapSelectedPoi && !((mapSelectedPoi.era === 'old' && !isOldEra) || (mapSelectedPoi.era === 'new' && isOldEra))) {
      nm.textContent = `📍 ${(!isOldEra && mapSelectedPoi.newName) ? mapSelectedPoi.newName : mapSelectedPoi.name}`;
      bar.hidden = false;
    } else {
      mapSelectedPoi = null;
      bar.hidden = true;
    }
  }
}

let cachedMemoryPins = buildMemoryMapPins(null);
loadVerifiedCampusMemories().then((payload) => {
  cachedMemoryPins = buildMemoryMapPins(payload);
  if (mapOpen) drawMinimap();
});

function drawMinimap() {
  if (!mapOpen) return;
  const cv = $('#walkMinimap');
  if (!cv) return;
  syncMinimapMetaUI();
  let curX = walkPos.x, curZ = walkPos.z, viewAng = walkYaw;
  if (!walkOn) {
    campus.updateMatrixWorld(true);
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(camera.position).applyMatrix4(_invCampus);
    _camLocalFwd.copy(controls.target).applyMatrix4(_invCampus);
    curX = Math.max(-56, Math.min(50, _camLocalP.x));
    curZ = Math.max(-94, Math.min(132, _camLocalP.z));
    viewAng = Math.atan2(_camLocalFwd.x - _camLocalP.x, _camLocalFwd.z - _camLocalP.z);
  }
  renderCampusMinimap(cv, {
    isOldEra,
    weatherMode,
    isDark: document.body.dataset.theme === 'dark',
    baseMode: mapBaseMode,
    onSatReady: () => { if (mapOpen && mapBaseMode === 'sat') drawMinimap(); },
    pois: MAP_POIS,
    selectedPoi: mapSelectedPoi,
    hoveredPoi: mapHoveredPoi,
    npcs: WALK_NPCS,
    metNpcs,
    npcQuestTargetId,
    activeNavGoal,
    memoryPins: cachedMemoryPins,
    showMemoryPins: true,
    playerX: curX,
    playerZ: curZ,
    viewAng,
    walkOn,
    nowMs: performance.now(),
  });
}
function setMapBaseMode(mode) {
  mapBaseMode = mode === 'sat' ? 'sat' : 'hand';
  syncMinimapMetaUI();
  if (mapOpen) drawMinimap();
}
window.__yanwaiRedrawMinimap = () => { if (mapOpen) drawMinimap(); };
window.__yanwaiOnEraChanged = () => {
  if (mapOpen) drawMinimap();
  if (window.__renderShopPanel) window.__renderShopPanel();
};

function setMapOpen(on, fromUser = true) {
  mapOpen = Boolean(on);
  if (fromUser) mapAutoOpened = false;
  const boxEl = $('#walkMinimapBox'), btnEl = $('#globalMapBtn'), stgEl = $('#stage');
  if (boxEl) boxEl.hidden = !mapOpen;
  if (btnEl) btnEl.classList.toggle('active', mapOpen);
  if (stgEl) stgEl.classList.toggle('map-open', mapOpen);
  if (mapOpen) drawMinimap();
}

function setWalkViewMode(thirdPerson) {
  walkThirdPerson = Boolean(thirdPerson);
  walkAvatarYaw = walkYaw;
  resetWalkOrbit();
  const vb = $('#walkViewBtn');
  if (vb) {
    vb.classList.toggle('active', !walkThirdPerson);
    vb.textContent = walkThirdPerson ? '👁 第一视角' : '🎒 肩后视角';
  }
  walkAvatar.visible = walkOn && walkThirdPerson;
  if (walkOn) {
    camera.fov = walkThirdPerson ? 48 : 50;
    camera.updateProjectionMatrix();
  }
}

// 精准识别 5 处低矮长廊顶棚范围（供跑酷引擎避让，防止高空金币/奇趣块跳穿顶棚；不拦截西林荫道露天主道）
function isLowCorridorCanopy(x, z, pad = 0.6) {
  return (
    (x >= -51 - pad && x <= -34 + pad && z >= 22.4 - pad && z <= 35.4 + pad) ||
    (x >= 27 - pad && x <= 36.8 + pad && z >= 56 - pad && z <= 68 + pad) ||
    (x >= -24.8 - pad && x <= -22.6 + pad && z >= -9.5 - pad && z <= 37.2 + pad) ||
    (x >= -42.2 - pad && x <= -23.8 + pad && z >= -50.2 - pad && z <= -8.0 + pad)
  );
}

// 严格按需动态导入跑酷引擎（默认「慢慢逛」完全不下载也不创建；仅在显式开启「跑酷彩蛋」或打开图鉴时 dynamic import()）
const PARKOUR_MODE_KEY = 'yanwai_walk_parkour_on';
let parkourModeOn = safeGet(PARKOUR_MODE_KEY, '0') === '1';
let parkourSys = null;
let parkourDataMod = null;
let parkourLoadPromise = null;
let pkActiveCat = 'all';
let pkCollectNoticeTimer = null;
let pkLastCollectedId = null;
let pkResetConfirmTimer = null;

function readSavedParkourSummary() {
  if (parkourSys) {
    const st = parkourSys.getHudStats();
    return { coins: st.coins, collectedCount: st.collectedCount, totalItems: st.totalItems };
  }
  const raw = safeGetJSON('yanwai_parkour_v1', null);
  if (!raw || typeof raw !== 'object') return { coins: 0, collectedCount: 0, totalItems: PARKOUR_TOTAL_ITEMS };
  const cnt = raw.collected ? Object.keys(raw.collected).length : 0;
  return { coins: Math.max(0, Number(raw.coins) || 0), collectedCount: Math.min(cnt, PARKOUR_TOTAL_ITEMS), totalItems: PARKOUR_TOTAL_ITEMS };
}

function syncParkourModeUI() {
  const pkBtn = $('#walkParkourBtn');
  const toggleBtn = $('#walkParkourToggleBtn');
  const summary = readSavedParkourSummary();
  if (pkBtn) {
    pkBtn.hidden = !parkourModeOn;
    if (parkourModeOn) {
      const cEl = $('#pkCoinCnt'), dEl = $('#pkDexCnt');
      if (cEl) cEl.textContent = String(summary.coins || 0);
      if (dEl) dEl.textContent = `${summary.collectedCount || 0}/${summary.totalItems || PARKOUR_TOTAL_ITEMS}`;
    }
  }
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', String(Boolean(parkourModeOn)));
    toggleBtn.classList.toggle('is-on', Boolean(parkourModeOn));
    const hasLegacy = !parkourModeOn && (summary.coins > 0 || summary.collectedCount > 0);
    toggleBtn.textContent = parkourModeOn
      ? '🪙 跑酷彩蛋：开'
      : (hasLegacy ? `🪙 跑酷彩蛋：关（${summary.coins}币）` : '🪙 跑酷彩蛋：关');
  }
  if (!parkourModeOn) {
    clearTimeout(pkCollectNoticeTimer);
    clearTimeout(shopCoinTipTimer);
    if ($('#parkourCombo')) $('#parkourCombo').hidden = true;
    if ($('#parkourCollectNotice')) $('#parkourCollectNotice').hidden = true;
    if ($('#shopCoinTipPill')) $('#shopCoinTipPill').hidden = true;
    if ($('#walkParkourPanel')) $('#walkParkourPanel').hidden = true;
    if ($('#walkSprintChip')) $('#walkSprintChip').hidden = true;
    const joyElRef = $('#walkJoystick');
    if (joyElRef) joyElRef.classList.remove('sprinting');
  }
  if (tourReady) updateTourBar();
}

function setParkourMode(on, fromUser = false) {
  const next = Boolean(on);
  parkourModeOn = next;
  if (fromUser) {
    safeSet(PARKOUR_MODE_KEY, next ? '1' : '0');
  }
  if (next) {
    if (walkOn) {
      ensureParkourSystemAsync().then((pk) => {
        if (!pk || !parkourModeOn) return;
        pk.syncFromStorage();
        pk.setVisible(true, walkPos, walkYaw);
        pk.ensureNearby(walkPos, walkYaw);
      });
    } else if (parkourSys) {
      parkourSys.syncFromStorage();
    }
  } else {
    walkJoy.sprintReady = false;
    walkJoy.holdSec = 0;
    walkJoy.holdStartAt = 0;
    if (parkourSys) parkourSys.setVisible(false);
  }
  syncParkourModeUI();
  if (window.__renderShopPanel) window.__renderShopPanel();
  if (fromUser) {
    showWalkToast(
      next
        ? '🪙 已开启跑酷彩蛋：金币、奇趣块、2× 自动快走与 18 件图鉴全部恢复'
        : '🍃 已切回慢慢逛：安静逛校园，原有金币与图鉴进度完整保留',
      3000
    );
  }
}

function readSavedParkourFullSeal() {
  const parsed = safeGetJSON('yanwai_parkour_v1', null);
  const cnt = parsed && parsed.collected ? Object.keys(parsed.collected).length : 0;
  if (cnt >= PARKOUR_TOTAL_ITEMS) {
    return { title: '盐外跑酷全图鉴', sub: '十八件记忆全收', gold: true };
  }
  return null;
}

function syncParkourHud(stats, pulse = false) {
  if (!stats) return;
  const cEl = $('#pkCoinCnt'), dEl = $('#pkDexCnt'), btn = $('#walkParkourBtn');
  if (cEl) cEl.textContent = String(stats.coins || 0);
  if (dEl) dEl.textContent = `${stats.collectedCount || 0}/${stats.totalItems || PARKOUR_TOTAL_ITEMS}`;
  if (pulse && btn) {
    btn.classList.remove('pulse');
    void btn.offsetWidth;
    btn.classList.add('pulse');
  }
  const panel = $('#walkParkourPanel');
  if (panel && !panel.hidden && window.__renderParkourPanel) window.__renderParkourPanel();
}

function syncParkourCombo(combo) {
  const el = $('#parkourCombo');
  if (!el) return;
  if (!walkOn || combo < 2) {
    el.hidden = true;
    return;
  }
  el.textContent = combo >= 8 ? `🔥 ×${combo}` : `×${combo}`;
  el.hidden = false;
}

function showParkourCollectNotice(payload) {
  const pill = $('#parkourCollectNotice');
  const txt = $('#parkourCollectText');
  if (!pill || !txt || !payload || !payload.item) return;
  pkLastCollectedId = payload.item.id;
  const it = payload.item;
  let msg = '';
  if (payload.isNew && payload.totalCollected >= payload.totalItems) {
    msg = `🏆 全图鉴 18/18 解锁！${it.icon} ${it.name} +${payload.bonusCoins}🪙`;
  } else if (payload.isNew && (payload.totalCollected === 6 || payload.totalCollected === 12)) {
    msg = `✨ 达成 ${payload.totalCollected}/18！${it.icon} ${it.name} +${payload.bonusCoins}🪙`;
  } else if (payload.isNew) {
    msg = `新 ${it.icon} ${it.name} +${payload.bonusCoins}🪙`;
  } else {
    msg = `${it.icon} ${it.name} ×${payload.count} +${payload.bonusCoins}🪙`;
  }
  txt.textContent = msg;
  pill.hidden = false;
  clearTimeout(pkCollectNoticeTimer);
  pkCollectNoticeTimer = setTimeout(() => { pill.hidden = true; }, 4000);
}

function handleParkourItemCollected(payload) {
  if (!payload) return;
  if (payload.totalCollected >= payload.totalItems) {
    latestPostcardSeal = { title: '盐外跑酷全图鉴', sub: '十八件记忆全收', gold: true };
  }
  showParkourCollectNotice(payload);
}

let shopCoinTipShown = false;
let shopCoinTipTimer = null;
let shopPanelTab = 'menu'; // 'menu' | 'pocket'
let shopCatFilter = 'all';

function readParkourCoinsNow() {
  if (parkourSys) return Math.max(0, Number(parkourSys.state.coins) || 0);
  const raw = safeGetJSON('yanwai_parkour_v1', {});
  return Math.max(0, Number(raw?.coins) || 0);
}

function addParkourCoinsNow(delta) {
  const n = Math.max(0, Math.floor(Number(delta) || 0));
  if (!n) return readParkourCoinsNow();
  if (parkourSys) return parkourSys.addCoins(n);
  const raw = safeGetJSON('yanwai_parkour_v1', {}) || {};
  raw.coins = Math.max(0, Number(raw.coins) || 0) + n;
  if (!raw.collected) raw.collected = {};
  safeSetJSON('yanwai_parkour_v1', raw);
  const cEl = $('#pkCoinCnt');
  if (cEl) cEl.textContent = String(readParkourCoinsNow());
  return readParkourCoinsNow();
}

function spendParkourCoinsNow(amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  if (!n) return false;
  if (parkourSys) return parkourSys.spendCoins(n);
  const cur = readParkourCoinsNow();
  if (cur < n) return false;
  const raw = safeGetJSON('yanwai_parkour_v1', {}) || {};
  raw.coins = Math.max(0, cur - n);
  if (!raw.collected) raw.collected = {};
  safeSetJSON('yanwai_parkour_v1', raw);
  const cEl = $('#pkCoinCnt');
  if (cEl) cEl.textContent = String(readParkourCoinsNow());
  return true;
}

// v93 漫步扩展玩法（小卖部、冰棍回忆、幼儿园小菜园）严格按需动态导入，首屏冷启 0 下载
let campusShop = null;
let shopDataMod = null;
let kinderGarden = null;
let gardenCropsList = [];
let shopPopsicle = null;
let popsicleChoicesMap = {};
let walkExtrasPromise = null;

function getShopLocationFast(oldFlag = isOldEra) {
  if (campusShop) return campusShop.getLocation(oldFlag);
  return oldFlag ? SHOP_LOCATIONS_LITE.old : SHOP_LOCATIONS_LITE.new;
}

async function ensureWalkExtrasAsync() {
  if (campusShop && kinderGarden && shopPopsicle) {
    return { campusShop, kinderGarden, shopPopsicle, shopDataMod, gardenCropsList, popsicleChoicesMap };
  }
  if (walkExtrasPromise) return walkExtrasPromise;
  walkExtrasPromise = Promise.all([
    import('./campus-shop.js?v=83'),
    import('./campus-shop-data.js?v=83'),
    import('./kinder-garden.js?v=83'),
    import('./shop-popsicle.js?v=92'),
  ]).then(([shopMod, sDataMod, gardenMod, popMod]) => {
    shopDataMod = sDataMod;
    gardenCropsList = gardenMod.GARDEN_CROPS || [];
    popsicleChoicesMap = popMod.POPSICLE_CHOICES || {};
    if (!campusShop) {
      campusShop = new shopMod.YanwaiCampusShopSystem({
        walkAvatar,
        isMuted: () => Boolean(window.__yanwaiSoundMuted && window.__yanwaiSoundMuted()),
        getCoins: readParkourCoinsNow,
        spendCoins: spendParkourCoinsNow,
        addCoins: addParkourCoinsNow,
        onStateChange: () => { if (window.__renderShopPanel) window.__renderShopPanel(); },
        onToast: (msg, ms) => showWalkToast(msg, ms || 3200),
      });
    }
    if (!kinderGarden) {
      kinderGarden = new gardenMod.YanwaiKinderGarden({
        eraOld,
        addSnowBox,
        isOldEra: () => isOldEra,
        isMuted: () => Boolean(window.__yanwaiSoundMuted && window.__yanwaiSoundMuted()),
        onStateChange: () => { if (window.__renderGardenPanel) window.__renderGardenPanel(); },
        onToast: (msg, ms) => showWalkToast(msg, ms || 3200),
      });
      kinderGarden.setSnowVisible(weatherMode === 'snow');
    }
    if (!shopPopsicle) {
      shopPopsicle = new popMod.YanwaiShopPopsicleMemory({
        campus,
        walkAvatar,
        getSeason: getCurrentSeasonKey,
        getPlayerGender: () => getActiveWalkRole().gender,
        isOldEra: () => isOldEra,
        isWalkOn: () => walkOn,
        setWalk: (on, spot, opts) => setWalk(on, spot, opts),
        setWalkPose: (x, z, yaw, pitch = -0.06) => {
          walkPos.set(x, 0, z);
          walkYaw = walkYawTarget = walkAvatarYaw = yaw;
          walkPitch = walkPitchTarget = pitch;
          resetWalkOrbit();
          walkTarget = null;
          walkMarker.visible = false;
        },
        setCameraPose: (camLocal, tgtLocal) => {
          _walkEye.set(camLocal.x, camLocal.y, camLocal.z).applyMatrix4(campus.matrixWorld);
          _walkLook.set(tgtLocal.x, tgtLocal.y, tgtLocal.z).applyMatrix4(campus.matrixWorld);
          camera.position.copy(_walkEye);
          camera.lookAt(_walkLook);
        },
        captureClean3dFrame: () => (window.__yanwaiCaptureClean3d ? window.__yanwaiCaptureClean3d() : null),
        openPostcard: (opts) => {
          if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true, opts);
        },
        showToast: (msg, ms) => showWalkToast(msg, ms || 3400),
        onStateChange: () => { if (window.__renderPopsicleBar) window.__renderPopsicleBar(); },
      });
    }
    if (window.__renderShopPanel) window.__renderShopPanel();
    if (window.__renderGardenPanel) window.__renderGardenPanel();
    return { campusShop, kinderGarden, shopPopsicle, shopDataMod, gardenCropsList, popsicleChoicesMap };
  }).catch((err) => {
    walkExtrasPromise = null;
    console.warn('漫步扩展模块按需加载失败：', err);
    return null;
  });
  return walkExtrasPromise;
}

// v93 童年彩蛋套件（门卫 + 童年偶遇 + 校园漫步彩蛋）默认关闭且严格按需动态导入（首屏立省 ~235 KB JS）
let childhoodModeEnabled = safeGet(CHILDHOOD_STORAGE_KEY, '0') === '1';
let childhoodGuardians = null;
let childhoodEncounters = null;
let animeCameos = null;
let digimonPairsList = [];
let summerEggQuoteText = '那年我们还小，以为暑假很长，以为永远都不会长大。';
let childhoodLoadPromise = null;

async function ensureChildhoodModulesAsync() {
  if (childhoodGuardians && childhoodEncounters && animeCameos) {
    return { childhoodGuardians, childhoodEncounters, animeCameos, digimonPairsList };
  }
  if (childhoodLoadPromise) return childhoodLoadPromise;
  childhoodLoadPromise = Promise.all([
    import('./childhood-mascots.js?v=93'),
    import('./childhood-encounters.js?v=93'),
    import('./digimon-cast.js?v=93'),
    import('./anime-cameos.js?v=93'),
  ]).then(([mascotsMod, encMod, castMod, cameosMod]) => {
    digimonPairsList = castMod.DIGIMON_PAIRS || [];
    summerEggQuoteText = encMod.SUMMER_EGG_QUOTE || summerEggQuoteText;
    if (!childhoodGuardians) {
      childhoodGuardians = new mascotsMod.YanwaiChildhoodGuardians({
        eraOld,
        eraNew,
        isOldEra: () => isOldEra,
      });
      childhoodGuardians.setEnabled(childhoodModeEnabled, false);
    }
    if (!animeCameos) {
      animeCameos = new cameosMod.YanwaiAnimeCameos({
        campus,
        initialEnabled: childhoodModeEnabled,
        isBlocked: (x, z, pad = 0.32) => isWalkBlocked(x, z, pad),
        groundYAt: (x, z) => 0.62 + pathLift(x, z),
        getWeather: () => weatherMode,
      });
    }
    if (!childhoodEncounters) {
      childhoodEncounters = new encMod.YanwaiChildhoodEncounters({
        campus,
        initialEnabled: childhoodModeEnabled,
        isOldEra: () => isOldEra,
        getWeather: () => weatherMode,
        getSimDay: () => simDay,
        getSimMin: () => simMin,
        isWalkOn: () => walkOn,
        getWalkPos: () => walkPos,
        getWalkYaw: () => walkYaw,
        isBlocked: (x, z, pad = 0.34) => isWalkBlocked(x, z, pad),
        isBlockedAnyEra: (x, z, pad = 0.42) => isStaticBlockedAnyEra(x, z, pad),
        groundYAt: (x, z) => 0.62 + pathLift(x, z),
        setEra: (oldFlag) => setEra(oldFlag),
        setWeather: (mode, manual = true) => setWeather(mode, manual),
        setSimDayMin: (day, min) => {
          simDay = ((day - 1 + 7) % 7) + 1;
          simMin = min;
          const db = $('#dayBtn');
          const lbls = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
          if (db) db.textContent = `${lbls[simDay] || '周五'}▾`;
          document.querySelectorAll('#dayMenu button').forEach((b) => b.classList.toggle('active', Number(b.dataset.day) === simDay));
          updateClockUI(simMin);
        },
        setWalk: (on, spot, opts) => setWalk(on, spot, opts),
        setWalkPose: (x, z, yaw, pitch = -0.06) => {
          walkPos.set(x, 0, z);
          walkYaw = walkYawTarget = walkAvatarYaw = yaw;
          walkPitch = walkPitchTarget = pitch;
          resetWalkOrbit();
          walkTarget = null;
          walkMarker.visible = false;
        },
        captureClean3dFrame: () => (window.__yanwaiCaptureClean3d ? window.__yanwaiCaptureClean3d() : null),
        openPostcard: (opts) => {
          if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true, opts);
        },
        showToast: (msg, ms) => showWalkToast(msg, ms || 3600),
        onStateChange: () => { if (window.__renderDigimonUI) window.__renderDigimonUI(); },
      });
      if (walkOn && childhoodModeEnabled) childhoodEncounters.onEnterWalk();
    }
    if (window.__renderDigimonUI) window.__renderDigimonUI();
    return { childhoodGuardians, childhoodEncounters, animeCameos, digimonPairsList };
  }).catch((err) => {
    childhoodLoadPromise = null;
    console.warn('童年奇遇模块按需加载失败：', err);
    return null;
  });
  return childhoodLoadPromise;
}

if (childhoodModeEnabled) {
  // 仅当用户此前显式开启过童年奇遇时，待首屏稳定后异步载入
  setTimeout(() => { if (childhoodModeEnabled) ensureChildhoodModulesAsync(); }, 1200);
}

function triggerFirstCoinShopTip() {
  if (shopCoinTipShown || !walkOn || !parkourModeOn) return;
  shopCoinTipShown = true;
  const pill = $('#shopCoinTipPill');
  if (!pill) return;
  pill.hidden = false;
  clearTimeout(shopCoinTipTimer);
  shopCoinTipTimer = setTimeout(() => { pill.hidden = true; }, 10000);
}

async function ensureParkourSystemAsync() {
  if (parkourSys) return parkourSys;
  if (parkourLoadPromise) return parkourLoadPromise;
  parkourLoadPromise = Promise.all([
    import('./parkour.js?v=83'),
    import('./parkour-data.js?v=83'),
  ]).then(([pkMod, dataMod]) => {
    parkourDataMod = dataMod;
    if (!parkourSys) {
      parkourSys = new pkMod.YanwaiParkourSystem({
        isBlockedAnyEra: (x, z, pad = 0.58) => isStaticBlockedAnyEra(x, z, pad) || isLowCorridorCanopy(x, z, pad),
        groundYAt: (x, z) => 0.62 + pathLift(x, z),
        isMuted: () => Boolean(window.__yanwaiSoundMuted && window.__yanwaiSoundMuted()),
        onHudUpdate: (stats, pulse) => {
          syncParkourHud(stats, pulse);
          if (window.__renderShopPanel) window.__renderShopPanel();
        },
        onItemCollected: (payload) => handleParkourItemCollected(payload),
        onComboChange: (combo) => syncParkourCombo(combo),
        onFirstCoin: () => triggerFirstCoinShopTip(),
      });
      campus.add(parkourSys.group);
      syncParkourHud(parkourSys.getHudStats(), false);
    }
    return parkourSys;
  }).catch((err) => {
    parkourLoadPromise = null;
    console.warn('跑酷模块按需加载失败：', err);
    return null;
  });
  return parkourLoadPromise;
}

// 绑定左上角全模式小地图、路线、集章、视角与回忆人物交互按钮
{
  const gb = $('#globalMapBtn'), mc = $('#walkMapClose'), mb = $('#walkMapBaseBtn'), cv = $('#walkMinimap');
  if (gb) gb.addEventListener('click', (e) => { e.stopPropagation(); setMapOpen(!mapOpen); });
  if (mc) mc.addEventListener('click', (e) => { e.stopPropagation(); setMapOpen(false); });
  if (mb) mb.addEventListener('click', (e) => { e.stopPropagation(); setMapBaseMode(mapBaseMode === 'sat' ? 'hand' : 'sat'); });
  if (cv) {
    cv.addEventListener('pointermove', (e) => {
      if (!mapOpen) return;
      const hit = hitTestMinimapPoi(cv, e.clientX, e.clientY, MAP_POIS, isOldEra);
      if (hit !== mapHoveredPoi) {
        mapHoveredPoi = hit;
        cv.style.cursor = hit ? 'pointer' : 'default';
        drawMinimap();
      }
    });
    cv.addEventListener('pointerleave', () => {
      if (mapHoveredPoi) {
        mapHoveredPoi = null;
        drawMinimap();
      }
    });
    cv.addEventListener('click', (e) => {
      e.stopPropagation();
      const memHit = hitTestMinimapMemoryPin(cv, e.clientX, e.clientY, cachedMemoryPins);
      if (memHit) {
        openMemorySpotModal(memHit.id, {
          openContribute: openSiteContribute,
          onLocate3D: (sp) => {
            const p = MAP_POIS.find((item) => item.id === sp.poiId) || MAP_POIS[0];
            if (!p) return;
            const tgt = resolvePoiTarget(p);
            if (!walkOn) setWalk(true, 'avenue');
            walkPos.set(tgt.x, 0, tgt.z);
            walkYaw = walkYawTarget = tgt.yaw;
            showWalkToast(`📍 已来到「${sp.name}」现场`);
          },
        });
        return;
      }
      const best = hitTestMinimapPoi(cv, e.clientX, e.clientY, MAP_POIS, isOldEra);
      mapSelectedPoi = best || null;
      syncMinimapMetaUI();
      drawMinimap();
    });
  }
  const resolvePoiTarget = (poi) => {
    if (poi.id === 'shop') {
      const loc = getShopLocationFast(isOldEra);
      return { x: loc.standX, z: loc.standZ, yaw: loc.standYaw, name: loc.name };
    }
    const nm = (!isOldEra && poi.newName) ? poi.newName : poi.name;
    return { x: poi.tx, z: poi.tz, yaw: poi.yaw, name: nm };
  };
  const memBtn = $('#walkMapMemBtn'), navBtn = $('#walkMapNavBtn'), tpBtn = $('#walkMapTpBtn');
  if (memBtn) memBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const sid = mapSelectedPoi?.id || 'avenue';
    openMemorySpotModal(sid, {
      openContribute: openSiteContribute,
      onLocate3D: (sp) => {
        const p = MAP_POIS.find((item) => item.id === sp.poiId) || mapSelectedPoi;
        if (!p) return;
        const tgt = resolvePoiTarget(p);
        if (!walkOn) setWalk(true, 'avenue');
        walkPos.set(tgt.x, 0, tgt.z);
        walkYaw = walkYawTarget = tgt.yaw;
      },
    });
  });
  if (navBtn) navBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!mapSelectedPoi) return;
    const tgt = resolvePoiTarget(mapSelectedPoi);
    if (!walkOn) setWalk(true, 'avenue');
    setActiveNav({ name: tgt.name, x: tgt.x, z: tgt.z });
    showWalkToast(`🧭 地面金线已指向「${tgt.name}」，可沿金线漫步或轻点路面走过去`);
    drawMinimap();
  });
  if (tpBtn) tpBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!mapSelectedPoi) return;
    const tgt = resolvePoiTarget(mapSelectedPoi);
    if (walkOn) {
      walkPos.set(tgt.x, 0, tgt.z);
      walkYaw = walkYawTarget = walkAvatarYaw = tgt.yaw;
      walkPitch = walkPitchTarget = 0.04;
      resetWalkOrbit();
      walkTarget = null; walkMarker.visible = false;
      showWalkToast(`⚡ 已抵达「${tgt.name}」`);
    } else {
      if (tourOn) setTour(false, true);
      camera.position.set(mapSelectedPoi.x + 28, 34, mapSelectedPoi.z + 44);
      controls.target.set(mapSelectedPoi.x, 3, mapSelectedPoi.z);
      controls.update();
    }
    drawMinimap();
  });

  const moreBtn = $('#walkMoreBtn'), moreMenu = $('#walkMoreMenu');
  const cleanBtn = $('#walkCleanBtn'), cleanRestoreBtn = $('#walkCleanRestoreBtn');
  const setWalkMoreOpen = (open) => {
    if (!moreMenu || !moreBtn) return;
    moreMenu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(Boolean(open)));
    moreBtn.classList.toggle('active', Boolean(open));
  };
  const setWalkClean = (on) => {
    const stg = $('#stage');
    if (stg) stg.classList.toggle('hud-clean', Boolean(on));
    if (cleanBtn) cleanBtn.setAttribute('aria-pressed', String(Boolean(on)));
    if (cleanRestoreBtn) cleanRestoreBtn.hidden = !on;
    if (on) setWalkMoreOpen(false);
  };
  window.__setWalkMoreOpen = setWalkMoreOpen;
  window.__setWalkClean = setWalkClean;

  const vb = $('#walkViewBtn');
  if (vb) vb.addEventListener('click', (e) => { e.stopPropagation(); setWalkMoreOpen(false); setWalkViewMode(!walkThirdPerson); });
  const ob = $('#walkOrbitBtn');
  if (ob) ob.addEventListener('click', (e) => { e.stopPropagation(); setWalkMoreOpen(false); toggleWalkOrbit(); });
  syncWalkOrbitUI();
  const qBtn = $('#walkQuestBtn'), qClose = $('#walkQuestClose'), qPanel = $('#walkQuestPanel');
  const rb = $('#walkRouteBtn'), rc = $('#walkRouteClose'), rp = $('#walkRoutePanel');
  const sb = $('#walkStampBtn'), sc = $('#walkStampClose'), sp = $('#walkStampPanel');
  const pkBtn = $('#walkParkourBtn'), pkClose = $('#walkParkourClose'), pkPanel = $('#walkParkourPanel');
  const shopMenuBtn = $('#walkShopMenuBtn'), shopClose = $('#walkShopClose'), shopPanel = $('#walkShopPanel');
  const shopPill = $('#walkShopPill'), shopCoinTipPill = $('#shopCoinTipPill');
  const gardenMenuBtn = $('#walkGardenMenuBtn'), gardenClose = $('#walkGardenClose'), gardenPanel = $('#walkGardenPanel'), gardenPill = $('#walkGardenPill');
  const digimonMenuBtn = $('#walkDigimonMenuBtn'), digimonClose = $('#walkDigimonClose'), digimonPanel = $('#walkDigimonPanel');
  const digimonModal = $('#walkDigimonModal'), digimonModalClose = $('#digimonModalClose');
  const digimonPill = $('#walkDigimonPill'), summerEggPill = $('#walkSummerEggPill');
  const childhoodToggleBtn = $('#walkChildhoodToggleBtn');
  const helpBtn = $('#walkHelpBtn'), helpClose = $('#walkHelpClose'), helpCard = $('#walkHelpCard');
  const setWalkHelpOpen = (open) => {
    if (!helpCard || !helpBtn) return;
    helpCard.hidden = !open;
    helpBtn.setAttribute('aria-expanded', String(Boolean(open)));
  };
  window.__setWalkHelpOpen = setWalkHelpOpen;
  const closeAllWalkPanels = (except = null) => {
    [qPanel, rp, sp, pkPanel, shopPanel, gardenPanel, digimonPanel].forEach((el) => { if (el && el !== except) el.hidden = true; });
    if (except !== helpCard) setWalkHelpOpen(false);
    if (except !== moreMenu) setWalkMoreOpen(false);
    if (except && except !== helpCard && except !== moreMenu && window.__dismissModeNotice) window.__dismissModeNotice();
  };

  // v58/v59/v93 童年奇遇独立开关（默认关、开启时按需动态 import()，取消版权角色姓名展示）
  const syncChildhoodToggleUI = () => {
    const on = childhoodModeEnabled;
    if (childhoodToggleBtn) {
      childhoodToggleBtn.setAttribute('aria-pressed', String(on));
      childhoodToggleBtn.textContent = on ? '✨ 童年奇遇：开' : '✨ 童年奇遇：关';
    }
    if (digimonMenuBtn) digimonMenuBtn.hidden = !on;
  };
  syncChildhoodToggleUI();
  if (childhoodToggleBtn) childhoodToggleBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const nextOn = !childhoodModeEnabled;
    childhoodModeEnabled = nextOn;
    safeSet(CHILDHOOD_STORAGE_KEY, nextOn ? '1' : '0');
    syncChildhoodToggleUI();
    if (nextOn) {
      showWalkToast('✨ 正在载入童年奇遇彩蛋…', 2000);
      const mods = await ensureChildhoodModulesAsync();
      if (mods && childhoodModeEnabled) {
        mods.childhoodGuardians.setEnabled(true);
        mods.childhoodEncounters.setEnabled(true);
        mods.animeCameos.setEnabled(true);
        showWalkToast('✨ 童年奇遇已开启：小卖部门前伙伴与校园童年彩蛋都回来啦！', 3200);
      }
    } else {
      if (childhoodGuardians) childhoodGuardians.setEnabled(false);
      if (childhoodEncounters) childhoodEncounters.setEnabled(false);
      if (animeCameos) animeCameos.setEnabled(false);
      if (digimonPanel) digimonPanel.hidden = true;
      if (digimonModal) digimonModal.hidden = true;
      if (digimonPill) digimonPill.hidden = true;
      if (summerEggPill) summerEggPill.hidden = true;
      showWalkToast('🌿 童年奇遇已关闭，恢复 100% 写实盐外校园', 3200);
    }
    setWalkMoreOpen(false);
  });

  // v59/v93 童年奇遇图鉴、对话轻卡、短同行与「童年的某个暑假」彩蛋 UI（彻底去除版权角色真名）
  let activeDigimonModalPairId = null;
  window.__nearbyDigimonEnc = null;

  const openDigimonModal = (enc) => {
    if (!enc || !digimonModal || !childhoodEncounters) return;
    activeDigimonModalPairId = enc.pairId;
    childhoodEncounters.markSeen(enc.pairId);
    const snap = childhoodEncounters.getSnapshot();
    const cur = snap.activeEncounters.find((a) => a.pairId === enc.pairId);
    if ($('#digimonModalBadge')) $('#digimonModalBadge').textContent = `${enc.meta.crest}搭档 · ${enc.spot.place}`;
    if ($('#digimonModalTitle')) $('#digimonModalTitle').textContent = `${enc.meta.crest}童年伙伴`;
    if ($('#digimonModalText')) $('#digimonModalText').textContent = cur ? cur.line : enc.meta.lines[0];
    const followBtn = $('#digimonModalFollowBtn');
    const isThisFollowing = Boolean(snap.following && snap.following.pairId === enc.pairId);
    if (followBtn) followBtn.textContent = isThisFollowing ? '👋 结束同行' : '🚶 一起逛一截';
    digimonModal.hidden = false;
    renderDigimonUI();
  };

  const renderDigimonUI = () => {
    if (!childhoodEncounters) {
      if (digimonMenuBtn) digimonMenuBtn.hidden = !childhoodModeEnabled;
      if ($('#digimonFollowBar')) $('#digimonFollowBar').hidden = true;
      if ($('#digimonPhotoBar')) $('#digimonPhotoBar').hidden = true;
      return;
    }
    const snap = childhoodEncounters.getSnapshot();
    if (digimonMenuBtn) {
      digimonMenuBtn.hidden = !snap.enabled;
      digimonMenuBtn.textContent = `🌟 奇遇图鉴 ${snap.seenCount}/${snap.totalPairs}`;
    }
    if ($('#digimonSeenCount')) $('#digimonSeenCount').textContent = String(snap.seenCount);

    // 贴底短同行条（无版权姓名）
    const fBar = $('#digimonFollowBar');
    if (fBar) {
      fBar.hidden = !snap.enabled || !snap.following || Boolean(snap.pairPhoto) || snap.summerModalActive;
      if (!fBar.hidden && snap.following && $('#digimonFollowTitle')) {
        $('#digimonFollowTitle').textContent = '🚶 正和童年伙伴同行';
      }
    }

    // 贴底单组合影 / 老泳池全员毕业照控制条
    const pBar = $('#digimonPhotoBar');
    if (pBar) {
      const showPhotoBar = snap.enabled && (snap.summerModalActive || Boolean(snap.pairPhoto));
      pBar.hidden = !showPhotoBar;
      if (showPhotoBar) {
        const tglBtn = $('#digimonPhotoToggleViewBtn');
        const shootBtn = $('#digimonPhotoShootBtn');
        if (snap.summerModalActive) {
          if ($('#digimonPhotoTitle')) $('#digimonPhotoTitle').textContent = '🌅 童年的某个暑假 · 老泳池蓝廊全员毕业照';
          if ($('#digimonPhotoSub')) $('#digimonPhotoSub').textContent = summerEggQuoteText;
          if (tglBtn) {
            tglBtn.hidden = false;
            tglBtn.textContent = snap.summerViewMode === 'close' ? '🌅 全景大合照' : '🔍 拉近细看';
          }
          if (shootBtn) shootBtn.textContent = '📷 生成毕业合影明信片';
        } else if (snap.pairPhoto) {
          if ($('#digimonPhotoTitle')) $('#digimonPhotoTitle').textContent = '📷 和童年伙伴并肩合影';
          const encObj = snap.activeEncounters.find((a) => a.pairId === snap.pairPhoto.pairId);
          if ($('#digimonPhotoSub')) $('#digimonPhotoSub').textContent = encObj ? encObj.photoQuote : '把这趟盐外童年奇遇留在 3:4 明信片里～';
          if (tglBtn) tglBtn.hidden = true;
          if (shootBtn) shootBtn.textContent = '📷 生成 3:4 合影明信片';
        }
      }
    }

    if (!digimonPanel || digimonPanel.hidden) return;
    const badge = $('#digimonEggBadge');
    if (badge) badge.textContent = snap.summerGatherActive ? '✨ 已在老泳池集合' : '探索线索';

    const actBox = $('#digimonActiveBox');
    if (actBox) {
      if (snap.summerGatherActive) {
        actBox.innerHTML = `<div class="digimon-active-row"><div><strong>🌅 全员 8 组已集合！</strong><small>正在昔日老泳池蓝色爬山虎长廊等你拍毕业照</small></div></div>`;
      } else if (snap.activeEncounters.length) {
        actBox.innerHTML = snap.activeEncounters.map((a) => {
          const pMeta = digimonPairsList.find((x) => x.id === a.pairId);
          const lbl = pMeta ? `${pMeta.crest}童年伙伴` : '童年伙伴';
          return `<div class="digimon-active-row">
            <div><strong>✨ ${esc(lbl)}</strong><small>此刻在：${esc(a.place)}</small></div>
            <button type="button" class="walk-mini-pill" data-diginav="${esc(a.pairId)}">🧭 找他们</button>
          </div>`;
        }).join('');
        actBox.querySelectorAll('[data-diginav]').forEach((b) => {
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const target = snap.activeEncounters.find((x) => x.pairId === b.dataset.diginav);
            if (!target) return;
            digimonPanel.hidden = true;
            setActiveNav({ name: `童年伙伴（${target.place}）`, x: target.x, z: target.z });
            showWalkToast(`🧭 地面金线已指向「${target.place}」，快去打个招呼吧！`, 3400);
          });
        });
      } else {
        actBox.innerHTML = `<div class="digimon-active-row"><div><strong>漫步探索中</strong><small>走走逛逛就能在校园里偶遇他们～</small></div></div>`;
      }
    }

    const dexEl = $('#digimonDexGrid');
    if (dexEl) {
      const seenSet = new Set(snap.seenIds);
      dexEl.innerHTML = digimonPairsList.map((p) => {
        const seen = seenSet.has(p.id);
        return `<div class="digimon-dex-item${seen ? ' seen' : ''}">
          <strong>${seen ? '✓ ' : ''}${esc(p.crest)}伙伴</strong>
          <span>${esc(p.kidName)} · ${esc(p.monName)}</span>
        </div>`;
      }).join('');
    }
  };
  const openDigimonPanel = async (open = true) => {
    if (!digimonPanel) return;
    if (open && !childhoodModeEnabled) {
      showWalkToast('✨ 请先开启「童年奇遇」开关后再查看图鉴哦～', 2800);
      return;
    }
    if (open) {
      await ensureChildhoodModulesAsync();
      closeAllWalkPanels(digimonPanel);
      digimonPanel.hidden = false;
      renderDigimonUI();
    } else {
      digimonPanel.hidden = true;
    }
  };
  window.__renderDigimonUI = renderDigimonUI;
  window.__openDigimonPanel = openDigimonPanel;
  if (digimonMenuBtn) digimonMenuBtn.addEventListener('click', (e) => { e.stopPropagation(); setWalkMoreOpen(false); openDigimonPanel(true); });
  if (digimonClose) digimonClose.addEventListener('click', (e) => { e.stopPropagation(); openDigimonPanel(false); });
  if (digimonModalClose) digimonModalClose.addEventListener('click', (e) => { e.stopPropagation(); if (digimonModal) digimonModal.hidden = true; });
  if (digimonPill) digimonPill.addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.__nearbyDigimonEnc) openDigimonModal(window.__nearbyDigimonEnc);
  });
  if (summerEggPill) summerEggPill.addEventListener('click', (e) => {
    e.stopPropagation();
    if (childhoodEncounters) childhoodEncounters.enterSummerEgg(false);
  });
  if ($('#digimonEggGoBtn')) $('#digimonEggGoBtn').addEventListener('click', async (e) => {
    e.stopPropagation();
    openDigimonPanel(false);
    await ensureChildhoodModulesAsync();
    if (childhoodEncounters) childhoodEncounters.enterSummerEgg(true);
  });
  if ($('#digimonRerollBtn')) $('#digimonRerollBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!childhoodEncounters) return;
    if (childhoodEncounters.summerModalActive) childhoodEncounters.exitSummerEgg(true);
    const rolled = childhoodEncounters.rollEncounters();
    renderDigimonUI();
    showWalkToast(`✨ 已刷新校园偶遇：此刻有 ${rolled.length} 组老朋友正在盐外散步！`, 3000);
  });
  if ($('#digimonModalNextBtn')) $('#digimonModalNextBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeDigimonModalPairId || !childhoodEncounters) return;
    const line = childhoodEncounters.nextDialogLine(activeDigimonModalPairId);
    if (line && $('#digimonModalText')) $('#digimonModalText').textContent = line;
  });
  if ($('#digimonModalFollowBtn')) $('#digimonModalFollowBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeDigimonModalPairId || !childhoodEncounters) return;
    const snap = childhoodEncounters.getSnapshot();
    if (snap.following && snap.following.pairId === activeDigimonModalPairId) {
      childhoodEncounters.stopFollowing(false);
    } else {
      childhoodEncounters.startFollowing(activeDigimonModalPairId);
    }
    if (digimonModal) digimonModal.hidden = true;
  });
  if ($('#digimonModalPhotoBtn')) $('#digimonModalPhotoBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeDigimonModalPairId || !childhoodEncounters) return;
    if (digimonModal) digimonModal.hidden = true;
    childhoodEncounters.startPairPhoto(activeDigimonModalPairId);
  });
  if ($('#digimonModalDexBtn')) $('#digimonModalDexBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (digimonModal) digimonModal.hidden = true;
    openDigimonPanel(true);
  });
  if ($('#digimonFollowPhotoBtn')) $('#digimonFollowPhotoBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!childhoodEncounters) return;
    const snap = childhoodEncounters.getSnapshot();
    if (snap.following) childhoodEncounters.startPairPhoto(snap.following.pairId);
  });
  if ($('#digimonFollowStopBtn')) $('#digimonFollowStopBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (childhoodEncounters) childhoodEncounters.stopFollowing(false);
  });
  if ($('#digimonPhotoToggleViewBtn')) $('#digimonPhotoToggleViewBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!childhoodEncounters) return;
    const snap = childhoodEncounters.getSnapshot();
    if (snap.summerModalActive) {
      childhoodEncounters.setSummerViewMode(snap.summerViewMode === 'close' ? 'wide' : 'close');
    }
  });
  if ($('#digimonPhotoShootBtn')) $('#digimonPhotoShootBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!childhoodEncounters) return;
    const snap = childhoodEncounters.getSnapshot();
    if (snap.summerModalActive) childhoodEncounters.captureSummerPostcard();
    else if (snap.pairPhoto) childhoodEncounters.capturePairPostcard();
  });
  if ($('#digimonPhotoExitBtn')) $('#digimonPhotoExitBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!childhoodEncounters) return;
    const snap = childhoodEncounters.getSnapshot();
    if (snap.summerModalActive) childhoodEncounters.exitSummerEgg(true);
    else if (snap.pairPhoto) childhoodEncounters.exitPairPhoto(false);
  });

  // v58/v93 美乐后院「我们班那一盆」菜园面板（按需动态加载）
  const renderGardenPanel = () => {
    if (gardenMenuBtn) gardenMenuBtn.hidden = !isOldEra;
    if (!kinderGarden) return;
    const snap = kinderGarden.getSnapshot();
    const pillNm = $('#walkGardenPillName');
    if (pillNm) pillNm.textContent = `${snap.className}那一盆`;
    if (!gardenPanel || gardenPanel.hidden) return;
    if (!isOldEra) { gardenPanel.hidden = true; return; }
    const inp = $('#gardenClassInput');
    if (inp && document.activeElement !== inp) inp.value = snap.className;
    const listEl = $('#gardenPotList');
    if (!listEl) return;
    listEl.innerHTML = snap.pots.map((p) => {
      const title = p.isOurs ? `🌟 ${esc(snap.className)}那一盆 · ${p.icon} ${esc(p.cropName)}` : `第 ${p.idx + 1} 盆 · ${p.icon} ${esc(p.cropName)}`;
      const optsHtml = gardenCropsList.map((c) => `<option value="${c.id}"${c.id === p.crop ? ' selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('');
      return `<div class="garden-pot-card${p.isOurs ? ' ours' : ''}">
        <div class="garden-pot-top">
          <span>${title}</span>
          <span class="garden-pot-stage">${esc(p.stageName)}（浇水 ${p.waterCount} 次）</span>
        </div>
        <div class="garden-pot-acts">
          <select data-gardencrop="${p.idx}" aria-label="选择第 ${p.idx + 1} 盆植物">${optsHtml}</select>
          <button type="button" class="garden-water-btn" data-gardenwater="${p.idx}">💧 浇水</button>
        </div>
      </div>`;
    }).join('');
    listEl.querySelectorAll('[data-gardenwater]').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (kinderGarden) kinderGarden.waterPot(Number(b.dataset.gardenwater));
      });
    });
    listEl.querySelectorAll('[data-gardencrop]').forEach((sel) => {
      sel.addEventListener('change', (ev) => {
        ev.stopPropagation();
        if (kinderGarden) kinderGarden.setPotCrop(Number(sel.dataset.gardencrop), sel.value);
      });
    });
  };
  const openGardenPanel = async (open = true) => {
    if (!gardenPanel) return;
    if (open && !isOldEra) {
      showWalkToast('🌱 美乐后院班级小菜园仅在「昔日盐外」开放，可切回昔日去看看～', 3200);
      return;
    }
    if (open) {
      await ensureWalkExtrasAsync();
      closeAllWalkPanels(gardenPanel);
      gardenPanel.hidden = false;
      renderGardenPanel();
    } else {
      gardenPanel.hidden = true;
    }
  };
  window.__renderGardenPanel = renderGardenPanel;
  window.__openGardenPanel = openGardenPanel;
  if (gardenClose) gardenClose.addEventListener('click', (e) => { e.stopPropagation(); openGardenPanel(false); });
  if (gardenPill) gardenPill.addEventListener('click', (e) => { e.stopPropagation(); openGardenPanel(true); });
  if (gardenMenuBtn) gardenMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setWalkMoreOpen(false);
    if (!isOldEra) { showWalkToast('🌱 美乐后院小菜园仅在昔日盐外开放哦～', 2800); return; }
    teleportWalkSpot('garden');
    openGardenPanel(true);
  });
  if ($('#gardenClassSaveBtn')) $('#gardenClassSaveBtn').addEventListener('click', async (e) => {
    e.stopPropagation();
    await ensureWalkExtrasAsync();
    if (!kinderGarden) return;
    const val = $('#gardenClassInput')?.value || '';
    const saved = kinderGarden.setClassName(val);
    showWalkToast(`🪧 小木牌已写上「${saved}那一盆」`, 2400);
  });

  // v58/v93 小卖部「帮我也带一根」贴底控制条（按需动态加载）
  const renderPopsicleBar = () => {
    const bar = $('#popsicleBar');
    if (!bar) return;
    if (!shopPopsicle) { bar.hidden = true; return; }
    const snap = shopPopsicle.getSnapshot();
    bar.hidden = !snap.active;
    if (!snap.active) return;
    const cfg = popsicleChoicesMap[snap.choiceId] || popsicleChoicesMap.yw_pudding || { icon: '🍦', name: '小布丁', buddyLine: '' };
    if ($('#popsicleTitle')) $('#popsicleTitle').textContent = `${cfg.icon} 帮我也带一根 · ${cfg.name}（不扣金币）`;
    if ($('#popsicleLine')) $('#popsicleLine').textContent = snap.phase === 'posing'
      ? '并肩站好啦！身后就是小卖部，点击即可生成合影明信片～'
      : cfg.buddyLine;
    const poseBtn = $('#popsiclePoseBtn');
    if (poseBtn) poseBtn.textContent = snap.phase === 'posing' ? '✓ 已并肩站好' : '🤝 走过去并肩站好';
    const swapBtn = $('#popsicleSwapBtn');
    if (swapBtn) swapBtn.textContent = snap.choiceId === 'yw_pudding' ? '🍏 换绿舌头' : '🍦 换小布丁';
  };
  window.__renderPopsicleBar = renderPopsicleBar;
  if ($('#shopMemoryCard')) {
    $('#shopMemoryCard').querySelectorAll('[data-popsicle]').forEach((b) => {
      b.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        openShopPanel(false);
        await ensureWalkExtrasAsync();
        if (shopPopsicle) shopPopsicle.start(b.dataset.popsicle);
      });
    });
  }
  if ($('#popsiclePoseBtn')) $('#popsiclePoseBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (shopPopsicle) shopPopsicle.poseSideBySide();
  });
  if ($('#popsiclePhotoBtn')) $('#popsiclePhotoBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (shopPopsicle) shopPopsicle.takeGroupPostcard();
  });
  if ($('#popsicleSwapBtn')) $('#popsicleSwapBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (shopPopsicle) shopPopsicle.switchPopsicle();
  });
  if ($('#popsicleExitBtn')) $('#popsicleExitBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (shopPopsicle) shopPopsicle.exit(false);
  });

  // 切年代时同步刷新菜园面板/入口可见性
  const prevEraCb = window.__yanwaiOnEraChanged;
  window.__yanwaiOnEraChanged = () => {
    if (typeof prevEraCb === 'function') prevEraCb();
    if (!isOldEra) {
      if (gardenPanel) gardenPanel.hidden = true;
      if (gardenPill) gardenPill.hidden = true;
    }
    renderGardenPanel();
    if (childhoodGuardians) childhoodGuardians.syncVisibility();
    if (childhoodEncounters) {
      if (!isOldEra && childhoodEncounters.summerModalActive) {
        childhoodEncounters.exitSummerEgg(false);
      } else {
        childhoodEncounters._syncScenePlacement();
      }
    }
    if (window.__renderDigimonUI) window.__renderDigimonUI();
  };

  const renderShopPanel = () => {
    if (!shopPanel) return;
    const loc = getShopLocationFast(isOldEra);
    const bal = readParkourCoinsNow();
    const ownedTotal = campusShop ? campusShop.getOwnedTotalCount() : 0;
    if ($('#shopPanelTitle')) $('#shopPanelTitle').textContent = `🏪 ${loc.name}`;
    if ($('#shopPanelSub')) $('#shopPanelSub').textContent = loc.subtitle;
    if ($('#shopBalCoins')) $('#shopBalCoins').textContent = String(bal);
    if ($('#shopPocketCnt')) $('#shopPocketCnt').textContent = String(ownedTotal);
    if ($('#shopWelcomeBanner')) $('#shopWelcomeBanner').hidden = Boolean(campusShop?.persisted?.welcomeClaimed);

    shopPanel.querySelectorAll('.shop-mode-tabs button').forEach((b) => {
      b.classList.toggle('active', b.dataset.shoptab === shopPanelTab);
    });
    if (shopPanel.hidden) return;
    if (!campusShop || !shopDataMod) {
      const bodyEl0 = $('#shopPanelBody');
      if (bodyEl0) bodyEl0.innerHTML = '<div class="shop-empty-note">正在打开校园小卖部货架…</div>';
      ensureWalkExtrasAsync().then(() => { if (!shopPanel.hidden) renderShopPanel(); });
      return;
    }

    const catEl = $('#shopCatTabs');
    const bodyEl = $('#shopPanelBody');
    if (!bodyEl) return;
    const shopCategories = shopDataMod.SHOP_CATEGORIES || [];
    const shopItems = shopDataMod.SHOP_ITEMS || [];

    if (catEl) {
      if (shopPanelTab === 'menu') {
        catEl.hidden = false;
        catEl.innerHTML = shopCategories.map((c) => (
          `<button type="button" data-shopcat="${c.id}" class="${shopCatFilter === c.id ? 'active' : ''}">${c.icon} ${esc(c.label)}</button>`
        )).join('');
        catEl.querySelectorAll('button').forEach((b) => {
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            shopCatFilter = b.dataset.shopcat || 'all';
            renderShopPanel();
          });
        });
      } else {
        catEl.hidden = true;
      }
    }

    if (shopPanelTab === 'menu') {
      const list = shopCatFilter === 'all' ? shopItems : shopItems.filter((it) => it.cat === shopCatFilter);
      bodyEl.innerHTML = list.map((it) => {
        const ownedQty = campusShop.persisted.owned[it.id] || 0;
        const canBuy = bal >= it.price;
        return `<div class="shop-item-card">
          <div class="shop-item-icon" style="background:${it.colorHex};color:#fff">${it.icon}</div>
          <div class="shop-item-info">
            <div class="shop-item-title">
              <span>${esc(it.name)}</span>
              ${ownedQty > 0 ? `<span class="shop-item-owned-tag">已有 ${ownedQty}</span>` : ''}
            </div>
            <div class="shop-item-desc">${esc(it.desc)}</div>
          </div>
          <button type="button" class="shop-buy-btn${canBuy ? '' : ' poor'}" data-shopbuy="${it.id}">🪙 ${it.price} 买</button>
        </div>`;
      }).join('');
      bodyEl.querySelectorAll('[data-shopbuy]').forEach((b) => {
        b.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const res = campusShop.buyItem(b.dataset.shopbuy);
          if (!res.ok && res.reason === 'insufficient_coins') {
            const tip = campusShop.persisted.welcomeClaimed
              ? '快在校园跑酷吃金币再来买吧！'
              : '可点上方领取 10 体验金币，或跑酷吃金币再来买！';
            showWalkToast(`🪙 金币不够啦（需 ${res.need}，当前 ${res.balance}），${tip}`, 3400);
          }
        });
      });
    } else {
      const entries = campusShop.getOwnedEntries();
      if (!entries.length) {
        bodyEl.innerHTML = '<div class="shop-empty-note">口袋还是空的～<br>回「菜单直选」用跑酷金币挑几样盐外小卖部零食吧！</div>';
      } else {
        const carryLabel = campusShop.persisted.carryBag ? '🛍️ 正拎在手上（点此收起）' : '🎒 已收进书包（点此拎手里）';
        bodyEl.innerHTML = `<div class="shop-pocket-head">
          <span>共 ${ownedTotal} 件 · 累计消费 ${campusShop.persisted.totalSpent} 币</span>
          <button type="button" id="shopToggleBagBtn" class="walk-mini-pill">${carryLabel}</button>
        </div>` + entries.map(({ item: it, qty }) => (
          `<div class="shop-item-card">
            <div class="shop-item-icon" style="background:${it.colorHex};color:#fff">${it.icon}</div>
            <div class="shop-item-info">
              <div class="shop-item-title"><span>${esc(it.name)}</span><span class="shop-item-owned-tag">×${qty}</span></div>
              <div class="shop-item-desc">${esc(it.desc)}</div>
            </div>
            <button type="button" class="shop-use-btn" data-shopuse="${it.id}">${esc(it.useVerb || '享用')}</button>
          </div>`
        )).join('');
        const tgl = bodyEl.querySelector('#shopToggleBagBtn');
        if (tgl) tgl.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const on = campusShop.toggleCarryBag();
          showWalkToast(on ? '🛍️ 已拎起校园小卖部手提袋逛校园！' : '🎒 已把零食袋收进书包啦', 2400);
        });
        bodyEl.querySelectorAll('[data-shopuse]').forEach((b) => {
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            campusShop.useOwnedItem(b.dataset.shopuse);
          });
        });
      }
    }
  };
  const openShopPanel = async (open = true, tab = null) => {
    if (!shopPanel) return;
    if (tab) shopPanelTab = tab;
    if (open) {
      await ensureWalkExtrasAsync();
      closeAllWalkPanels(shopPanel);
      shopPanel.hidden = false;
      renderShopPanel();
    } else {
      shopPanel.hidden = true;
    }
  };
  window.__renderShopPanel = renderShopPanel;
  window.__openShopPanel = openShopPanel;

  if (shopMenuBtn) shopMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setWalkMoreOpen(false);
    openShopPanel(true, 'menu');
  });
  if (shopClose) shopClose.addEventListener('click', (e) => { e.stopPropagation(); openShopPanel(false); });
  if (shopPill) shopPill.addEventListener('click', (e) => { e.stopPropagation(); openShopPanel(true, 'menu'); });
  if ($('#shopClaimWelcomeBtn')) $('#shopClaimWelcomeBtn').addEventListener('click', async (e) => {
    e.stopPropagation();
    await ensureWalkExtrasAsync();
    if (campusShop) campusShop.claimWelcomeBonus();
  });
  if (shopPanel) {
    shopPanel.querySelectorAll('.shop-mode-tabs button').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        shopPanelTab = b.dataset.shoptab || 'menu';
        renderShopPanel();
      });
    });
  }
  if (shopCoinTipPill) shopCoinTipPill.addEventListener('click', (e) => {
    e.stopPropagation();
    shopCoinTipPill.hidden = true;
    clearTimeout(shopCoinTipTimer);
    const loc = getShopLocationFast(isOldEra);
    setActiveNav({ name: loc.name, x: loc.standX, z: loc.standZ });
    showWalkToast(`🧭 地面金线已指向「${loc.name}」，走过去即可点单买零食！`, 3400);
  });
  if ($('#pkGoShopBtn')) $('#pkGoShopBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (pkPanel) pkPanel.hidden = true;
    const loc = getShopLocationFast(isOldEra);
    const dist = Math.hypot(walkPos.x - loc.standX, walkPos.z - loc.standZ);
    if (dist <= loc.interactRadius + 2.0) {
      openShopPanel(true, 'menu');
    } else {
      teleportWalkSpot('shop');
      openShopPanel(true, 'menu');
      showWalkToast(`🏪 已来到「${loc.name}」，挑几样课间零食吧！`, 3000);
    }
  });
  if (moreBtn && moreMenu) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = moreMenu.hidden;
      if (next) {
        closeAllWalkPanels(moreMenu);
        if (window.__dismissModeNotice) window.__dismissModeNotice();
      }
      setWalkMoreOpen(next);
    });
  }
  if (cleanBtn) cleanBtn.addEventListener('click', (e) => { e.stopPropagation(); setWalkClean(true); });
  if (cleanRestoreBtn) cleanRestoreBtn.addEventListener('click', (e) => { e.stopPropagation(); setWalkClean(false); });

  const renderParkourPanel = (focusItemId = null) => {
    if (!pkPanel) return;
    if (!parkourDataMod) {
      if ($('#pkDexList')) $('#pkDexList').innerHTML = '<div class="shop-empty-note">正在载入跑酷图鉴…</div>';
      ensureParkourSystemAsync().then(() => { if (!pkPanel.hidden) renderParkourPanel(focusItemId); });
      return;
    }
    const pkItems = parkourDataMod.PARKOUR_ITEMS || [];
    const pkCats = parkourDataMod.PARKOUR_CATEGORIES || [];
    const pk = parkourSys;
    const stats = pk ? pk.getHudStats() : { coins: 0, bestCombo: 0, collectedCount: 0, totalItems: pkItems.length };
    const collectedMap = pk ? pk.state.collected : {};
    if ($('#pkPanelCount')) $('#pkPanelCount').textContent = String(stats.collectedCount);
    if ($('#pkStatCoins')) $('#pkStatCoins').textContent = String(stats.coins);
    if ($('#pkStatCombo')) $('#pkStatCombo').textContent = String(stats.bestCombo);
    if ($('#pkStatProg')) $('#pkStatProg').textContent = `${stats.collectedCount}/${stats.totalItems}`;
    const cardBtn = $('#pkCardBtn');
    if (cardBtn) cardBtn.hidden = stats.collectedCount < stats.totalItems;
    const msEl = $('#pkMilestoneNote');
    if (msEl) {
      if (stats.collectedCount >= stats.totalItems) {
        msEl.textContent = '🏆 18/18 盐外写真全图鉴已集齐！「盐外跑酷全图鉴」朱砂金章已解锁，可一键印在 3:4 纪念明信片上！';
      } else if (stats.collectedCount >= 12) {
        msEl.textContent = `🌟 已达成 12 件里程碑（当前 ${stats.collectedCount}/18），再集 ${stats.totalItems - stats.collectedCount} 件即可解锁「盐外跑酷全图鉴」朱砂金章！`;
      } else if (stats.collectedCount >= 6) {
        msEl.textContent = `✨ 已达成 6 件里程碑（当前 ${stats.collectedCount}/18），下一个里程碑 12/18，集齐 18 件解锁明信片金章！`;
      } else {
        msEl.textContent = '撞破校道与田径场奇趣块，收集 18 件盐外校园记忆；集满 6 / 12 / 18 件解锁里程碑与「盐外跑酷全图鉴」朱砂金章！';
      }
    }
    const tabsEl = $('#pkCatTabs');
    if (tabsEl) {
      tabsEl.innerHTML = '';
      pkCats.forEach((cat) => {
        const cnt = cat.id === 'all'
          ? stats.collectedCount
          : pkItems.filter((it) => it.cat === cat.id && Boolean(collectedMap[it.id])).length;
        const tot = cat.id === 'all'
          ? pkItems.length
          : pkItems.filter((it) => it.cat === cat.id).length;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = pkActiveCat === cat.id ? 'active' : '';
        b.textContent = `${cat.label} ${cnt}/${tot}`;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          pkActiveCat = cat.id;
          renderParkourPanel();
        });
        tabsEl.appendChild(b);
      });
    }
    const listEl = $('#pkDexList');
    if (!listEl) return;
    listEl.innerHTML = '';
    const items = pkActiveCat === 'all' ? pkItems : pkItems.filter((it) => it.cat === pkActiveCat);
    let focusNode = null;
    items.forEach((it) => {
      const rec = collectedMap[it.id];
      const got = Boolean(rec);
      const card = document.createElement('article');
      card.className = 'pk-dex-card ' + (got ? 'got' : 'locked') + (focusItemId === it.id ? ' highlight' : '');
      card.dataset.itemId = it.id;
      if (got) {
        card.innerHTML = `
          <div class="pk-card-head">
            <span class="pk-card-icon">${esc(it.icon)}</span>
            <strong class="pk-card-title">${esc(it.name)}</strong>
            <span class="pk-card-rarity">${esc(it.rarity)}${rec.count > 1 ? ` · ×${rec.count}` : ''}</span>
          </div>
          <p class="pk-card-desc">${esc(it.desc)}</p>
          <div class="pk-card-meta"><span>首次拾取：${esc(rec.firstRoad || '校园主干道')}</span><span>✓ 已收录</span></div>`;
      } else {
        card.innerHTML = `
          <div class="pk-card-head">
            <span class="pk-card-icon">？</span>
            <strong class="pk-card-title">未发现的盐外记忆</strong>
            <span class="pk-card-rarity">${esc(it.rarity)}</span>
          </div>
          <p class="pk-card-desc">寻宝线索：${esc(it.clue)}</p>
          <div class="pk-card-meta"><span>撞破对应奇趣块掉落</span><span>未收集</span></div>`;
      }
      listEl.appendChild(card);
      if (focusItemId === it.id) focusNode = card;
    });
    if (focusNode) {
      requestAnimationFrame(() => {
        try { focusNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
      });
    }
  };
  window.__renderParkourPanel = renderParkourPanel;

  const openParkourPanel = async (open = true, focusItemId = null) => {
    if (!pkPanel) return;
    if (open) {
      await ensureParkourSystemAsync();
      if (focusItemId) pkActiveCat = 'all';
      closeAllWalkPanels(pkPanel);
      pkPanel.hidden = false;
      renderParkourPanel(focusItemId);
    } else {
      pkPanel.hidden = true;
    }
  };
  window.__openParkourPanel = openParkourPanel;
  window.__toggleParkourPanel = () => {
    if (!pkPanel) return;
    openParkourPanel(pkPanel.hidden);
  };

  const pkToggleBtn = $('#walkParkourToggleBtn');
  if (pkToggleBtn) {
    pkToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setWalkMoreOpen(false);
      setParkourMode(!parkourModeOn, true);
    });
  }
  const poolPhotoPill = $('#walkPoolPhotoPill');
  if (poolPhotoPill) {
    poolPhotoPill.addEventListener('click', (e) => {
      e.stopPropagation();
      if (memoryMoments) memoryMoments.openPoolPhotoFromWalk();
    });
  }
  syncParkourModeUI();

  if (helpBtn && helpCard) {
    helpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const next = helpCard.hidden;
      if (next) closeAllWalkPanels(helpCard);
      setWalkHelpOpen(next);
    });
  }
  if (helpClose) helpClose.addEventListener('click', (e) => { e.stopPropagation(); setWalkHelpOpen(false); });
  if (pkBtn && pkPanel) {
    pkBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openParkourPanel(pkPanel.hidden);
    });
  }
  if (pkClose && pkPanel) pkClose.addEventListener('click', (e) => { e.stopPropagation(); pkPanel.hidden = true; });
  if ($('#parkourCollectNotice')) {
    $('#parkourCollectNotice').addEventListener('click', (e) => {
      e.stopPropagation();
      $('#parkourCollectNotice').hidden = true;
      openParkourPanel(true, pkLastCollectedId);
    });
  }
  if ($('#pkFindNearBtn')) {
    $('#pkFindNearBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      const pk = ensureParkourSystem();
      const target = pk.findNearestSpecial(walkPos);
      if (!target || !target.block) {
        showWalkToast('当前附近暂无可引导奇趣块，请稍后再试');
        return;
      }
      const blk = target.block;
      const dist = Math.round(Math.hypot(blk.x - walkPos.x, blk.z - walkPos.z));
      setActiveNav({ name: `奇趣块 · ${blk.roadName}`, x: blk.x, z: blk.z });
      walkYawTarget = Math.atan2(blk.x - walkPos.x, blk.z - walkPos.z);
      if (pkPanel) pkPanel.hidden = true;
      showWalkToast(`🧭 金线已指向「${blk.roadName}」附近奇趣块（约 ${dist}m）`, 3200);
    });
  }
  if ($('#pkCardBtn')) {
    $('#pkCardBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      latestPostcardSeal = { title: '盐外跑酷全图鉴', sub: '十八件记忆全收', gold: true };
      if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true);
    });
  }
  if ($('#pkResetBtn')) {
    const resetBtn = $('#pkResetBtn');
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!resetBtn.classList.contains('confirm')) {
        resetBtn.classList.add('confirm');
        resetBtn.textContent = '确认重置？';
        clearTimeout(pkResetConfirmTimer);
        pkResetConfirmTimer = setTimeout(() => {
          resetBtn.classList.remove('confirm');
          resetBtn.textContent = '重置进度';
        }, 4000);
        return;
      }
      clearTimeout(pkResetConfirmTimer);
      resetBtn.classList.remove('confirm');
      resetBtn.textContent = '重置进度';
      if (parkourSys) parkourSys.resetProgress();
      renderParkourPanel();
      showWalkToast('已重置盐外跑酷金币与图鉴进度', 2600);
    });
  }

  const renderQuestUI = () => {
    const cnt = metNpcs.size;
    if (qBtn) qBtn.textContent = `🎒 寻访 ${cnt}/${WALK_NPCS.length}`;
    if ($('#walkQuestCount')) $('#walkQuestCount').textContent = String(cnt);
    const autoBtn = $('#walkQuestAutoBtn');
    if (autoBtn) {
      autoBtn.classList.toggle('active', npcAutoPopup);
      autoBtn.textContent = npcAutoPopup ? '自动招呼：开' : '自动招呼：关';
    }
    const cardBtn = $('#walkQuestCardBtn');
    if (cardBtn) cardBtn.hidden = cnt < WALK_NPCS.length;
    const descEl = $('#walkQuestDesc');
    if (descEl) {
      descEl.textContent = cnt >= WALK_NPCS.length
        ? '🏆 已结识全校 10 位楼前向导！专属「盐外全校通」金边朱砂章已解锁，可一键盖上 3:4 纪念明信片！'
        : (cnt >= 5
          ? `🎓 已结识 ${cnt}/10 位向导（已获「盐外熟门熟路」称号），继续找齐剩余 ${WALK_NPCS.length - cnt} 位解锁限定明信片金章！`
          : '走到各楼门前，向导老师会转身招手弹出对话并指引下一站；聊满 10 位解锁限定「盐外全校通」明信片金章！');
    }
    const listEl = $('#walkQuestList');
    if (!listEl) return;
    listEl.innerHTML = '';
    WALK_NPCS.forEach((npc) => {
      const met = metNpcs.has(npc.id);
      const isTgt = npcQuestTargetId === npc.id;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'walk-quest-item' + (met ? ' met' : '') + (isTgt ? ' target' : '');
      item.innerHTML = `
        <div class="walk-quest-item-l">
          <strong>${esc(getNpcDisplayName(npc))}</strong>
          <span>${esc(npc.place)} · ${esc(npc.badge)}</span>
        </div>
        <span class="walk-quest-status">${isTgt ? '★ 引导中' : (met ? '✓ 已拜访' : '🧭 前往')}</span>`;
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        npcQuestTargetId = npc.id;
        setActiveNav({ name: `${getNpcDisplayName(npc)}（${npc.place}）`, x: npc.x, z: npc.z });
        refreshNpcSprites();
        renderQuestUI();
        if (qPanel) qPanel.hidden = true;
        showWalkToast(`🧭 金线已指向「${getNpcDisplayName(npc)}」，走近门前就会向你招手对话～`, 3200);
      });
      listEl.appendChild(item);
    });
  };
  const guideToNextNpc = (preferredId = null) => {
    let next = preferredId ? WALK_NPCS.find((n) => n.id === preferredId && !metNpcs.has(n.id)) : null;
    if (!next) next = WALK_NPCS.find((n) => !metNpcs.has(n.id));
    if (!next && preferredId) next = WALK_NPCS.find((n) => n.id === preferredId);
    if (!next) next = WALK_NPCS[0];
    npcQuestTargetId = next.id;
    setActiveNav({ name: `${getNpcDisplayName(next)}（${next.place}）`, x: next.x, z: next.z });
    refreshNpcSprites();
    renderQuestUI();
    showWalkToast(`👉 下一站引导：沿金线去找「${getNpcDisplayName(next)}」（${next.place}）`, 3200);
  };
  if (qBtn && qPanel) qBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = qPanel.hidden;
    closeAllWalkPanels(qPanel);
    qPanel.hidden = !next;
    if (next) renderQuestUI();
  });
  if (qClose && qPanel) qClose.addEventListener('click', (e) => { e.stopPropagation(); qPanel.hidden = true; });
  if ($('#walkQuestAutoBtn')) $('#walkQuestAutoBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    npcAutoPopup = !npcAutoPopup;
    try { localStorage.setItem('yw_npc_auto', npcAutoPopup ? '1' : '0'); } catch (_) {}
    renderQuestUI();
    showWalkToast(npcAutoPopup ? '💬 已开启：走近向导自动展开半透明介绍' : '❗ 已改为点感叹号打开（走近不挡视线）', 2600);
  });
  if ($('#walkQuestStartBtn')) $('#walkQuestStartBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    guideToNextNpc();
    if (qPanel) qPanel.hidden = true;
  });
  if ($('#walkQuestCardBtn')) $('#walkQuestCardBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    latestPostcardSeal = { title: '盐外全校通', sub: '十楼寻访圆满', gold: true };
    if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true);
  });

  if (rb && rp) rb.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = rp.hidden;
    closeAllWalkPanels(rp);
    rp.hidden = !next;
    if (next) renderRouteUI();
  });
  if (rc && rp) rc.addEventListener('click', (e) => { e.stopPropagation(); rp.hidden = true; });
  if (sb && sp) sb.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = sp.hidden;
    closeAllWalkPanels(sp);
    sp.hidden = !next;
    if (next) renderStampUI();
  });
  if (sc && sp) sc.addEventListener('click', (e) => { e.stopPropagation(); sp.hidden = true; });
  const nb = $('#walkNavBanner');
  if (nb) nb.addEventListener('click', (e) => { e.stopPropagation(); npcQuestTargetId = null; refreshNpcSprites(); setActiveNav(null); showWalkToast('已取消地面导航'); });

  const npcPill = $('#walkNpcPill'), npcModal = $('#walkNpcModal'), npcClose = $('#walkNpcClose');
  const npcPhotoBtn = $('#walkNpcPhotoBtn'), npcNextBtn = $('#walkNpcNextBtn'), npcExtraBtn = $('#walkNpcExtraBtn');
  let activeNpcObj = null;
  const openNpcDialog = (npc, isAuto = false) => {
    if (!npc || !npcModal) return;
    activeNpcObj = npc;
    npcModal.dataset.npcId = npc.id;
    npcCurrentAutoId = isAuto ? npc.id : null;
    const wasMet = metNpcs.has(npc.id);
    if (!wasMet) {
      metNpcs.add(npc.id);
      saveMetNpcs();
      if (npcQuestTargetId === npc.id) { npcQuestTargetId = null; setActiveNav(null); }
      refreshNpcSprites();
      renderQuestUI();
      if (metNpcs.size === 5) {
        showWalkToast('🎓 已拜访 5 位向导老师！解锁「盐外熟门熟路」彩蛋称号～', 4200);
      } else if (metNpcs.size >= WALK_NPCS.length) {
        latestPostcardSeal = { title: '盐外全校通', sub: '十楼寻访圆满', gold: true };
        showWalkToast('🏆 寻访圆满！解锁限定称号「盐外全校通」+ 专属金边朱砂明信片印章！', 5200);
      }
    } else if (npcQuestTargetId === npc.id) {
      npcQuestTargetId = null; setActiveNav(null); refreshNpcSprites(); renderQuestUI();
    }
    if ($('#walkNpcBadge')) $('#walkNpcBadge').textContent = npc.badge || '校园向导';
    $('#walkNpcTitle').textContent = getNpcDisplayName(npc);
    $('#walkNpcText').textContent = getNpcDisplayText(npc);
    const hintEl = $('#walkNpcHint');
    if (hintEl) {
      if (npc.hint) { hintEl.textContent = npc.hint; hintEl.hidden = false; }
      else hintEl.hidden = true;
    }
    if (npcNextBtn) {
      const nextTarget = WALK_NPCS.find((n) => n.id === npc.nextId && !metNpcs.has(n.id))
        || WALK_NPCS.find((n) => !metNpcs.has(n.id))
        || WALK_NPCS.find((n) => n.id === npc.nextId);
      npcNextBtn.textContent = metNpcs.size >= WALK_NPCS.length
        ? '🪪 领全校通明信片'
        : `👉 下一站：${getNpcDisplayName(nextTarget)}`;
    }
    if (npcExtraBtn) {
      if (npc.extra) {
        const lbl = typeof npc.extra.label === 'function' ? npc.extra.label() : npc.extra.label;
        npcExtraBtn.textContent = lbl;
        npcExtraBtn.hidden = false;
      } else {
        npcExtraBtn.hidden = true;
      }
    }
    npcModal.hidden = false;
  };
  window.__openNpcDialog = openNpcDialog;
  window.__renderQuestUI = renderQuestUI;
  window.__setNearbyNpc = (npc, dist = 99, nowMs = performance.now()) => {
    const pn = $('#walkNpcPillName');
    if (npc && dist < 8.5) {
      activeNpcObj = npc;
      if (npcPill && pn) {
        pn.textContent = getNpcDisplayName(npc);
        npcPill.hidden = !npcModal.hidden;
      }
      // 仅当用户手动开启「自动招呼」且不在绕拍特写时才自动弹卡；默认只浮轻量「!」感叹号胶囊不挡视线！
      if (npcAutoPopup && !walkOrbit && dist < 5.6 && npcModal && npcModal.hidden) {
        const lastAt = npcAutoCooldown.has(npc.id) ? npcAutoCooldown.get(npc.id) : -999999;
        if (nowMs - lastAt > 60000) {
          npcAutoCooldown.set(npc.id, nowMs);
          openNpcDialog(npc, true);
        }
      }
    } else {
      if (npcPill) npcPill.hidden = true;
      // 走远超过 9.4m 时自动收起向导卡片，绝不滞留挡路
      if (npcModal && !npcModal.hidden && (!npc || dist > 9.4 || (activeNpcObj && npc.id !== activeNpcObj.id))) {
        npcModal.hidden = true;
        npcCurrentAutoId = null;
      }
    }
  };
  if (npcPill && npcModal) npcPill.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeNpcObj) return;
    openNpcDialog(activeNpcObj, false);
  });
  if (npcClose && npcModal) npcClose.addEventListener('click', (e) => { e.stopPropagation(); npcModal.hidden = true; npcCurrentAutoId = null; });
  if (npcNextBtn) npcNextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (npcModal) npcModal.hidden = true;
    npcCurrentAutoId = null;
    if (metNpcs.size >= WALK_NPCS.length) {
      latestPostcardSeal = { title: '盐外全校通', sub: '十楼寻访圆满', gold: true };
      if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true);
    } else {
      guideToNextNpc(activeNpcObj?.nextId || null);
    }
  });
  if (npcExtraBtn) npcExtraBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeNpcObj?.extra?.action) {
      activeNpcObj.extra.action();
      if (npcModal) npcModal.hidden = true;
      npcCurrentAutoId = null;
    }
  });
  if (npcPhotoBtn) npcPhotoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (activeNpcObj && activeNpcObj.filter) {
      if (npcModal) npcModal.hidden = true;
      openDrawerAsync(getNpcDisplayName(activeNpcObj) + ' · 相关实拍', activeNpcObj.filter);
    }
  });
  refreshNpcSprites();
  renderWalkRoleUI();
  renderQuestUI();
  renderStampUI();
  renderRouteUI();
}

// 地面点击落点双环暖玉脉冲指示圈
const walkMarker = new THREE.Group();
walkMarker.visible = false;
const walkRingInner = new THREE.Mesh(
  new THREE.RingGeometry(0.24, 0.44, 28),
  new THREE.MeshBasicMaterial({ color: 0x3BD1A8, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false })
);
walkRingInner.rotation.x = -Math.PI / 2;
const walkRingPulse = new THREE.Mesh(
  new THREE.RingGeometry(0.54, 0.72, 28),
  new THREE.MeshBasicMaterial({ color: 0xFFF3CE, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false })
);
walkRingPulse.rotation.x = -Math.PI / 2;
const walkDot = new THREE.Mesh(
  new THREE.CircleGeometry(0.14, 16),
  new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false })
);
walkDot.rotation.x = -Math.PI / 2;
walkMarker.add(walkRingInner, walkRingPulse, walkDot);
walkMarker.position.y = 0.67;
campus.add(walkMarker);

// 室外窄道与小学部两栋楼全一楼悬空架空层使用人物实际半径，其他区域沿用原有宽松避让范围。
function corridorZone(x,z) {
  return (x>=-51 && x<=-34 && z>=22.4 && z<=35.4) ||
    (x>=-34.8 && x<=-23.1 && z>=-8.4 && z<=40.0) ||
    (x>=-50.0 && x<=-33.0 && z>=-8.4 && z<=-2.1) ||
    (x>=27 && x<=36.8 && z>=56 && z<=68) ||
    (x>=-24.4 && x<=-20 && z>=-40 && z<=37) ||
    (isOldEra && x>=-41.35 && x<=-24 && z>=-57.5 && z<=-8) ||
    (!isOldEra && x>=-42 && x<=-24 && z>=-50 && z<=-8);
}
function pathLift(x,z) {
  if (x>=33.66 && x<=35.74 && z>=56.5 && z<=67.4) {
    const off=z-61.4;
    return Math.max(0,Math.min(0.39,(off+4.65)*0.26,(6-off)*0.31));
  }
  if(x>=27.3 && x<33.66 && z>=63.7 && z<=66.1) return 0.39;
  if(isOldEra && z>-23.7 && z<-19.3 && x>-38.79 && x<-37.4) return Math.min(0.43,(x+38.79)*0.65);
  // 昔日泳池北双柱走廊抬高地台（+0.38m）与三处尽头下坡石台阶（西北口朝北下至男生宿舍前院、东口朝东下至林荫西道、西北转角朝南接回西走廊）
  if (isOldEra) {
    if (x>=-41.18 && x<=-25.60 && z>=-47.70 && z<=-44.82) return 0.38;
    if (x>=-40.90 && x<=-38.12 && z>=-49.10 && z<-47.70) return Math.max(0, Math.min(0.38, ((z + 49.10) / 1.40) * 0.38));
    if (x>-25.60 && x<=-24.28 && z>=-47.48 && z<=-44.78) return Math.max(0, Math.min(0.38, ((-24.28 - x) / 1.32) * 0.38));
    if (x>=-40.90 && x<=-38.12 && z>-44.82 && z<=-43.52) return Math.max(0, Math.min(0.38, ((-43.52 - z) / 1.30) * 0.38));
  }
  // 小学部主楼西 1/4 悬空过道 + 东大门穿堂 + 北翼厕所前过道与东 2 跨开放穿堂（+0.45m -> 脚底落 1.07m 与台面严丝合缝）
  if (x>=-33.65 && x<=-31.15 && z>=-4.30 && z<=38.55) return 0.45;
  if (x>=-31.20 && x<=-24.35 && z>=14.90 && z<=20.10) return 0.45;
  if (x>=-49.85 && x<=-38.60 && z>=-5.10 && z<=-3.28) return 0.45;
  if (x>=-38.70 && x<=-33.55 && z>=-6.96 && z<=-3.28) return 0.45;
  // 北翼穿堂北侧小楼梯（z=-8.00 -> -6.96，直连泳池风雨连廊）
  if (x>=-38.50 && x<=-33.70 && z>=-8.00 && z<-6.96) return Math.max(0, Math.min(0.45, ((z + 8.00) / 1.04) * 0.45));
  // 北翼穿堂南侧与西侧小楼梯（z=-3.28 -> -2.30）
  if (((x>=-38.50 && x<=-33.70) || (x>=-49.10 && x<=-46.55)) && z>-3.28 && z<=-2.30) {
    return Math.max(0, Math.min(0.45, ((-2.30 - z) / 0.98) * 0.45));
  }
  // 主楼东大门宽大 4.6m 小楼梯（x=-24.35 -> -23.35，z=17.5，面向 300m 操场！）
  if (x>-24.35 && x<=-23.35 && z>=15.0 && z<=20.0) {
    return Math.max(0, Math.min(0.45, ((-23.35 - x) / 1.00) * 0.45));
  }
  // 主楼西侧 4 处小楼梯（x=-34.60 -> -33.65，分别在 z=-0.4, 6.2, 17.5, 32.8）
  if (x>=-34.60 && x<-33.65 && (
    (z>=-2.1 && z<=1.3) || (z>=4.1 && z<=8.3) || (z>=15.3 && z<=19.7) || (z>=31.0 && z<=34.6)
  )) {
    return Math.max(0, Math.min(0.45, ((x + 34.60) / 0.95) * 0.45));
  }
  // 主楼南端西过道口小楼梯（x∈[-33.5,-31.3], z=38.55 -> 39.55，直通厕所方向！）
  if (x>=-33.5 && x<=-31.3 && z>38.55 && z<=39.55) {
    return Math.max(0, Math.min(0.45, ((39.55 - z) / 1.00) * 0.45));
  }
  return 0;
}
for (const [x,z,dx,dz,era] of [
  // 小学部主楼西沿悬空柱廊立柱 + 北翼南沿与东穿堂北沿立柱 + 露天洗手台（1F 教室/厕所墙体已独立注册碰撞体！）
  ...[-3.5,2.4,8.8,14.0,21.0,26.2,30.6,35.0,38.3].map(z=>[-33.41,z,.21,.21,'both']),
  ...[-49.60,-46.35,-44.12,-42.11,-40.33,-38.66,-33.80].map(x=>[x,-3.50,.21,.21,'both']),
  ...[-38.66,-33.80].map(x=>[x,-7.70,.21,.21,'both']),
  [-34.18,11.4,.52,2.35,'both'],
  ...[-47.44,-44.82,-42.2,-39.5,-36.4,-33.3,-30.2,-27.1,-25.65,-19,-16,-13,-10.8].map(z=>[-40.82,z,.22,.22,'old']),
  ...[-37.05,-34.1,-31.15,-28.2,-25.25].map(x=>[x,-10.72,.22,.22,'old']),
  ...[-38.2,-35.25,-32.3,-29.35,-26.4].map(x=>[x,-47.44,.22,.22,'old']),
  ...[-38.2,-35.25,-32.3,-29.35,-26.4].map(x=>[x,-44.82,.22,.22,'old']),
  [-40.96,-23.5,.60,1.38,'both'],
  ...[-8.6,-3.5,1.75,4.375,9.625,14.875,20.125,25.375,30.625,36.2].map(z=>[-23.8,z,.22,.23,'new']),
  ...[-0.7,3,6.8,12,22.5,27.8,32.3,34.6].map(z=>[-23.67,z,.11,.18,'both']),
  [-39.22,32.8,.71,1.52,'both'],
  ...[-38.75,-36.65,-34.32].flatMap(x=>[31.3,34.3].map(z=>[x,z,.25,.25,'both'])),
  ...[27.67,30.48,33.2,36.2].flatMap(x=>[63.95,65.85].map(z=>[x,z,.21,.21,'both'])),
  [30.46,64.1,2.78,.25,'both'],
  ...[[-47.3,-40.72,22.48,23.72],[-40.72,-37.60,22.48,25.27]]
    .flatMap(([a,b,n,t])=>[n+.13,t-.13].map(z=>[(a+b)/2,z,(b-a)/2,.08,'both'])),
]) addWalkCollider(x-dx,x+dx,z-dz,z+dz,era);
function isWalkBlocked(x, z, pad = 0.85, checkVehicles = true) {
  if (corridorZone(x,z)) pad = Math.min(pad,0.33);
  if (x < -52.5 || x > 45.8 || z < -92.5 || z > 130.5) return true;
  if (z > 56 && x < -20.5) return true; // 校园西南外角缺口
  for (let i = 0; i < walkColliders.length; i++) {
    const c = walkColliders[i];
    if ((c.era === 'old' && !isOldEra) || (c.era === 'new' && isOldEra) || (c.era === 'gate_old' && isGateArch) || (c.era === 'gate_new' && !isGateArch)) continue;
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
  }
  if (checkVehicles) {
    for (let i = 0; i < activeVehicles.length; i++) {
      const v = activeVehicles[i];
      if (Math.hypot(x - v.x, z - v.z) < v.r + pad * 0.65) return true;
    }
  }
  return false;
}
// 螺旋寻找最近可走安全点（用于切年代或退出时刻时防穿墙、防漂水面、严禁生硬回弹校门）
function findNearestSafeWalkPos(x, z) {
  const cx = Math.max(-51.5, Math.min(45.0, Number(x) || 17.5));
  const cz = Math.max(-91.5, Math.min(129.0, Number(z) || 76.5));
  if (!isWalkBlocked(cx, cz, 0.42, false)) return { x: cx, z: cz };
  for (let r = 0.8; r <= 24; r += 0.8) {
    const steps = Math.max(12, Math.round(r * 6));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const tx = cx + Math.cos(a) * r;
      const tz = cz + Math.sin(a) * r;
      if (!isWalkBlocked(tx, tz, 0.45, false)) return { x: tx, z: tz };
    }
  }
  const sp = WALK_SPOTS[walkActiveSpot] || WALK_SPOTS.avenue;
  return { x: sp.x, z: sp.z };
}
function resolveWalkPos(ox, oz, nx, nz) {
  let rx = ox, rz = oz;
  if (!isWalkBlocked(nx, rz)) rx = nx;
  if (!isWalkBlocked(rx, nz)) rz = nz;
  // 若初始就在碰撞体内（例如切年代瞬间），安全滑移至最近可走点，绝不回弹校门
  if (isWalkBlocked(rx, rz, 0.4)) {
    return findNearestSafeWalkPos(rx, rz);
  }
  return { x: rx, z: rz };
}
function clampWalkGoal(gx, gz) {
  let tx = Math.max(-51.8, Math.min(45.2, gx));
  let tz = Math.max(-91.8, Math.min(129.5, gz));
  if (!isWalkBlocked(tx, tz)) return { x: tx, z: tz };
  // 如果点到建筑边缘，沿当前玩家朝向回退寻找最近安全站立点
  for (let s = 1; s <= 12; s++) {
    const k = 1 - s / 13;
    const cx = walkPos.x + (tx - walkPos.x) * k;
    const cz = walkPos.z + (tz - walkPos.z) * k;
    if (!isWalkBlocked(cx, cz)) return { x: cx, z: cz };
  }
  return null;
}
function teleportWalkSpot(key) {
  let sp = WALK_SPOTS[key] || WALK_SPOTS.avenue;
  if (key === 'shop') {
    const loc = getShopLocationFast(isOldEra);
    sp = { x: loc.standX, z: loc.standZ, yaw: loc.standYaw, pitch: -0.10, name: loc.name };
  }
  walkActiveSpot = key;
  walkPos.set(sp.x, 0, sp.z);
  walkYaw = walkYawTarget = walkAvatarYaw = sp.yaw;
  walkPitch = walkPitchTarget = sp.pitch;
  resetWalkOrbit();
  walkTarget = null;
  walkMarker.visible = false;
  document.querySelectorAll('#walkSpots button').forEach((b) => b.classList.toggle('active', b.dataset.spot === key));
  if (walkOn && parkourModeOn && parkourSys) parkourSys.ensureNearby(walkPos, walkYaw);
}
function setShadowQuality(closeMode) {
  renderer.shadowMap.needsUpdate = true;
  const r = closeMode ? 58 : 175;
  sunLight.shadow.camera.left = -r;
  sunLight.shadow.camera.right = r;
  sunLight.shadow.camera.top = r;
  sunLight.shadow.camera.bottom = -r;
  sunLight.shadow.camera.updateProjectionMatrix();
  if (!closeMode) {
    sunLight.target.position.set(0, 0, 0);
    sunLight.target.updateMatrixWorld();
  }
}
function setWalk(on, spotKey = null, opts = {}) {
  if (on && memoryMoments && memoryMoments.isActive() && !opts.keepMoment) memoryMoments.exit(false);
  if (on && tourOn) setTour(false, true);
  resetWalkOrbit();
  if (!on && window.__dismissModeNotice) window.__dismissModeNotice();
  walkOn = on;
  const wb = $('#walkBtn');
  if (wb) {
    wb.classList.toggle('active', on);
    wb.textContent = on ? '退出漫步' : '🚶 漫步';
  }
  const hud = $('#walkHud');
  if (hud) {
    hud.classList.toggle('open', on);
    hud.setAttribute('aria-hidden', String(!on));
  }
  const dock = $('#walkDock');
  if (dock) dock.hidden = !on;
  const stg = $('#stage');
  if (stg) stg.classList.toggle('is-walking', on);
  if (on) {
    if (window.__yanwaiMarkWalkActive) window.__yanwaiMarkWalkActive();
  } else {
    if (window.__yanwaiClearWalkIdle) window.__yanwaiClearWalkIdle();
  }
  if (!on) {
    if (window.__setWalkMoreOpen) window.__setWalkMoreOpen(false);
    if (window.__setWalkClean) window.__setWalkClean(false);
  }
  const joyLbl = $('#walkJoyLbl');
  if (joyLbl) joyLbl.textContent = on ? '漫步' : '移动';
  controls.enabled = !on;
  setShadowQuality(on);
  if (on) {
    camera.fov = walkThirdPerson ? 48 : 50;
    camera.updateProjectionMatrix();
    pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
    if (opts.pose) {
      const safe = findNearestSafeWalkPos(opts.pose.x, opts.pose.z);
      walkPos.set(safe.x, 0, safe.z);
      walkYaw = walkYawTarget = walkAvatarYaw = Number.isFinite(opts.pose.yaw) ? opts.pose.yaw : Math.PI;
      walkPitch = walkPitchTarget = Number.isFinite(opts.pose.pitch) ? opts.pose.pitch : -0.10;
      walkTarget = null;
      walkMarker.visible = false;
    } else {
      teleportWalkSpot(spotKey || 'avenue');
    }
    setWalkViewMode(walkThirdPerson);
    ensureWalkExtrasAsync();
    if (parkourModeOn) {
      ensureParkourSystemAsync().then((pk) => {
        if (!pk || !walkOn || !parkourModeOn) return;
        pk.syncFromStorage();
        pk.setVisible(true, walkPos, walkYaw);
        pk.ensureNearby(walkPos, walkYaw);
      });
    } else if (parkourSys) {
      parkourSys.setVisible(false);
    }
    syncParkourModeUI();
    if (childhoodEncounters) childhoodEncounters.onEnterWalk();
    if (window.__renderDigimonUI) window.__renderDigimonUI();
    if (window.__setWalkHelpOpen) window.__setWalkHelpOpen(false);
    if (window.__setWalkMoreOpen) window.__setWalkMoreOpen(false);
  } else {
    walkTarget = null;
    walkMarker.visible = false;
    walkAvatar.visible = false;
    walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0; walkJump.landSquash = 0;
    updateJumpDotsUI();
    walkAnim.move = 0; walkAnim.run = 0; walkAnim.air = 0;
    if (!walkOn && campusAudio?.stopMovement) campusAudio.stopMovement();
    if (parkourSys) parkourSys.setVisible(false);
    clearTimeout(pkCollectNoticeTimer);
    clearTimeout(shopCoinTipTimer);
    if ($('#parkourCombo')) $('#parkourCombo').hidden = true;
    if ($('#parkourCollectNotice')) $('#parkourCollectNotice').hidden = true;
    if ($('#shopCoinTipPill')) $('#shopCoinTipPill').hidden = true;
    if ($('#walkShopPill')) $('#walkShopPill').hidden = true;
    if ($('#walkInteriorPill')) $('#walkInteriorPill').hidden = true;
    if ($('#walkGardenPill')) $('#walkGardenPill').hidden = true;
    if ($('#walkPoolPhotoPill')) $('#walkPoolPhotoPill').hidden = true;
    if ($('#walkDigimonPill')) $('#walkDigimonPill').hidden = true;
    if ($('#walkSummerEggPill')) $('#walkSummerEggPill').hidden = true;
    if (shopPopsicle) shopPopsicle.exit(true);
    if (childhoodEncounters) childhoodEncounters.onExitWalk();
    if (window.__setWalkHelpOpen) window.__setWalkHelpOpen(false);
    if (window.__resetWalkJoy) window.__resetWalkJoy();
    setActiveNav(null);
    ['#walkQuestPanel', '#walkRoutePanel', '#walkStampPanel', '#walkParkourPanel', '#walkShopPanel', '#walkGardenPanel', '#walkDigimonPanel', '#walkNpcModal', '#walkDigimonModal'].forEach((sel) => {
      if ($(sel)) $(sel).hidden = true;
    });
    npcCurrentAutoId = null;
    if (window.__setNearbyNpc) window.__setNearbyNpc(null);
    if (mapAutoOpened && mapOpen) {
      mapAutoOpened = false;
      setMapOpen(false, false);
    }
    for (const k in walkKeys) delete walkKeys[k];
    camera.fov = 36;
    camera.updateProjectionMatrix();
    if (!opts.silentCam) {
      camera.position.copy(DEFAULT_CAM);
      controls.target.copy(DEFAULT_TGT);
      controls.update();
    }
  }
  if (tourReady) updateTourBar();
}
const walkBtnEl = $('#walkBtn');
if (walkBtnEl) walkBtnEl.addEventListener('click', () => setWalk(!walkOn));
const walkExitEl = $('#walkExitBtn');
if (walkExitEl) walkExitEl.addEventListener('click', () => setWalk(false));
document.querySelectorAll('#walkSpots button').forEach((b) => {
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!walkOn) setWalk(true, b.dataset.spot);
    else teleportWalkSpot(b.dataset.spot);
  });
});
const walkNearbyEl = $('#walkNearby');
if (walkNearbyEl) {
  walkNearbyEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (walkNearbyRef && walkNearbyRef.filter) {
      openDrawerAsync(walkNearbyRef.title, walkNearbyRef.filter);
    }
  });
}
window.addEventListener('keydown', (e) => {
  if (book.open || $('#lightbox').classList.contains('open')) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!$('#view-campus').classList.contains('active')) return;
  if (interiorCtrl?.isActive()) {
    if ($('#cardModal')?.classList.contains('open')) return;
    if (e.code === 'Escape') {
      if (!$('#walkShopPanel').hidden) $('#walkShopPanel').hidden=true;
      else if (!$('#interiorModal').hidden) interiorCtrl.closeModal();
      else interiorCtrl.exit();
      return;
    }
    if (!$('#interiorModal').hidden || !$('#walkShopPanel').hidden) return;
    if (e.code==='KeyV') { interiorCtrl.setThirdPerson(!interiorCtrl.thirdPerson); return; }
    if (!/^(Key[WASDP]|ShiftLeft|ShiftRight|Arrow.+)$/.test(e.code)) return;
  }
  if (window.__dismissModeNotice && /^(Escape|Key[WASDCV]|Arrow.+|Space)$/.test(e.code)) window.__dismissModeNotice();
  if (e.code === 'KeyM') { setMapOpen(!mapOpen, true); return; }
  if (e.code === 'KeyP') {
    checkPhotoStampUnlock();
    if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true);
    return;
  }
  if (walkOn) {
    if (e.code === 'Space') { e.preventDefault(); triggerWalkJump(); return; }
    if (e.code === 'KeyB') {
      if (parkourModeOn) {
        if (window.__toggleParkourPanel) window.__toggleParkourPanel();
      } else {
        showWalkToast('当前为慢慢逛模式，可在右上角「更多」里随时开启跑酷彩蛋', 2600);
      }
      return;
    }
    if (e.code === 'KeyV') { setWalkViewMode(!walkThirdPerson); return; }
    if (e.code === 'KeyC') { cycleWalkRole(); return; }
    if (e.code === 'KeyQ') { const qp = $('#walkQuestPanel'); if (qp) { const n = qp.hidden; ['#walkRoutePanel', '#walkStampPanel', '#walkParkourPanel'].forEach((s) => { if ($(s)) $(s).hidden = true; }); if (window.__setWalkHelpOpen) window.__setWalkHelpOpen(false); qp.hidden = !n; if (n && window.__renderQuestUI) window.__renderQuestUI(); } return; }
    if (e.code === 'Escape') { setWalk(false); return; }
  }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) {
    walkKeys[e.code] = true;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (walkOn) { walkTarget = null; walkMarker.visible = false; }
      else if (tourOn) setTour(false, true);
      e.preventDefault();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (walkKeys[e.code]) delete walkKeys[e.code];
});
window.addEventListener('blur', () => { for (const k in walkKeys) delete walkKeys[k]; });

/* ---------- [12] 首屏 9 站近中景电影感航拍导览（首镜从校门与林荫道优美近中景切入，全程同步轮播两遍四季，拖动或缩放立即自动暂停接管！） ---------- */
const TOUR_STOPS = [
  {
    oldName: '老校门 · 音乐厅与林荫道', newName: '东南门 · 孔子广场与樱花道',
    oldDesc: '红瓦斜坡老门房、棕褐影壁、黄校车、方形主楼配大白球顶音乐厅与梧桐林荫道入口',
    newDesc: '三开间灰石牌坊、76号门牌、樱花大道、方形主楼配大白球顶音乐厅与孔子广场',
    tgt: [17, 5.5, 108], from: [40, 22, 152], to: [0, 24, 146], dur: 7.4,
  },
  {
    name: '梧桐林荫道 · 女生公寓与水池长廊',
    desc: '两边矮围墙内夹梧桐树排、南球场后门豁口、公示牌、女生公寓水池假山与爬山虎盖顶小长廊',
    tgt: [24, 5.5, 72], from: [-10, 28, 104], to: [-6, 30, 50], dur: 7.8,
  },
  {
    name: '行政楼 · 老图书馆与师魂亭',
    desc: '三层上下齐平玻璃外廊、蓝白格广场乒乓球台、六角师魂亭与红砖大树',
    tgt: [24, 6, 42], from: [-16, 30, 66], to: [-12, 32, 14], dur: 7.8,
  },
  {
    name: '中学部教学楼 · 十字喷水池与英语角',
    desc: '十字架中央喷水池、圆形英语角、石台前零散单杠、北侧参天大树与楼后绿树排',
    tgt: [-1, 5.5, 44], from: [32, 30, 12], to: [-34, 32, 12], dur: 7.8,
  },
  {
    name: '国际部 · 300米田径场与跳远沙坑',
    desc: '双U形外伸跑道、斜顶主席台、国际部门前防腐木围栏、后方草坪枕木路与东北跳远沙坑',
    tgt: [6, 4, -2], from: [-42, 38, 28], to: [-38, 40, -40], dur: 8.0,
  },
  {
    oldName: '露天老泳池 · 爬山虎蓝拱长廊', newName: '下沉图书馆 · 阶梯下沉广场',
    oldDesc: '六泳道主池与小圆池、栏外矮草垛、湖蓝顶欧式长廊贯通小卖部、白七里香花瀑',
    newDesc: '2021年老泳池原址改建：木格栅现代主楼、蓝顶阅览厅与层层向下大阶梯下沉广场',
    tgt: [-31, 4.5, -20], from: [12, 34, 6], to: [8, 34, -48], dur: 7.8,
  },
  {
    name: '小学部 · 小操场与双独栋实验楼',
    desc: '小学圆弧楼与北翼横楼、蓝小操场与露天洗手台、正方形小实验楼、双半椭圆工字大实验楼与加长洗手间',
    tgt: [-35, 5.5, 18], from: [-78, 36, 48], to: [-74, 36, -16], dur: 8.0,
  },
  {
    oldName: '北区篮球场 · 美乐幼儿园、食堂与男生公寓', newName: '北区篮球场 · 小学北楼、食堂与男生公寓',
    oldDesc: '矮草垛围合四片篮球场、早晚接送的幼儿园小黄校车、一二食堂与男生公寓群',
    newDesc: '矮草垛围合四片篮球场、小学部北楼、一二食堂与交错男生公寓群',
    tgt: [-14, 5.5, -62], from: [36, 40, -22], to: [-40, 42, -22], dur: 8.0,
  },
  {
    name: '百亩盐外 · 温暖全景回望',
    desc: '9 大地标两遍四季巡游收官，随后自动落入林荫道进入自由漫游',
    tgt: [2, 5, 16], from: [82, 74, 138], to: [46, 66, 146], dur: 6.4,
  },
];

// 9 站自动导览全程同步轮播两遍完整四季（春樱→盛夏→秋叶→冬雪 × 2），第 1 站盛夏浓荫入场，收官后切回盛夏衔接自由漫游
const TOUR_SEASON_SCHEDULE = [
  'sunny',   // 01 老校门/东南门（盛夏浓荫近中景开场）
  'blossom', // 02 梧桐林荫道（第 1 遍·春樱）
  'sunny',   // 03 行政楼与师魂亭（第 1 遍·盛夏）
  'autumn',  // 04 中学部教学楼（第 1 遍·秋叶）
  'snow',    // 05 300m 田径场（第 1 遍·冬雪）
  'blossom', // 06 老泳池 / 下沉馆（第 2 遍·春樱）
  'sunny',   // 07 小学部与双实验楼（第 2 遍·盛夏）
  'autumn',  // 08 北区篮球场、食堂与男宿（第 2 遍·秋叶）
  'snow',    // 09 百亩盐外回望（第 2 遍·冬雪，结束后回盛夏进漫步）
];
const WEATHER_LABELS = {
  blossom: '🌸 春樱',
  sunny:   '☀ 盛夏',
  autumn:  '🍂 秋叶',
  snow:    '❄ 冬雪',
  rain:    '⛈ 雷雨',
};
let tourSeasonCycleLog = [];
function syncTourSeasonForStop(idx) {
  const targetSeason = TOUR_SEASON_SCHEDULE[idx % TOUR_SEASON_SCHEDULE.length] || 'sunny';
  // 尊重用户手动选定的天气，或周二默认雷雨模式不被覆盖
  if (!weatherManual && simDay !== 2 && targetSeason !== weatherMode) {
    setWeather(targetSeason, false);
  }
  tourSeasonCycleLog.push({ stop: idx, weather: weatherMode });
  if (tourSeasonCycleLog.length > 24) tourSeasonCycleLog.shift();
  const sTag = $('#tourSeasonTag');
  if (sTag) sTag.textContent = WEATHER_LABELS[weatherMode] || '☀ 盛夏';
}

tourReady = true;
const _tStartPos = new THREE.Vector3(), _tStartTgt = new THREE.Vector3();
const _tFromPos = new THREE.Vector3(), _tToPos = new THREE.Vector3(), _tGoalTgt = new THREE.Vector3();
const _tCurPos = new THREE.Vector3(), _tCurTgt = new THREE.Vector3(), _tMidPos = new THREE.Vector3();
let tourFlyDur = 2.4;

// 竖屏开场在校门外稍退，避免影壁和屋檐占满前景。其余站点小幅拉宽。
function frameTourView(stop, from, target, to) {
  target.fromArray(stop.tgt).applyMatrix4(campus.matrixWorld);
  from.fromArray(stop.from).applyMatrix4(campus.matrixWorld);
  to.fromArray(stop.to).applyMatrix4(campus.matrixWorld);
  const portrait = clamp01((1.35 - camera.aspect) / 0.75);
  const pullBack = stop === TOUR_STOPS[0] ? 0.12 + portrait * 0.51 : portrait * 0.36;
  from.lerp(target, -pullBack);
  to.lerp(target, -pullBack);
  if (stop === TOUR_STOPS[0]) {
    from.y += 7 * portrait;
    to.y += 7 * portrait;
    target.x -= 3 * portrait;
  }
}

const stationSelect = $('#tourSelect');
const stationShortNames = ['老校门', '梧桐林荫道', '行政楼', '中学部', '田径场', '露天老泳池', '小学部', '北区篮球场', '全景回望'];
function syncStations() {
  const era = isOldEra ? 'old' : 'new';
  if (stationSelect.dataset.era !== era) {
    stationSelect.replaceChildren(...TOUR_STOPS.map((stop, i) =>
      new Option(`${String(i + 1).padStart(2, '0')} · ${stopLabel(stop)}`, i)));
    stationSelect.dataset.era = era;
  }
  stationSelect.value = String(tourIdx);
  $('#tourShort').textContent = !isOldEra && tourIdx === 0 ? '东南门'
    : !isOldEra && tourIdx === 5 ? '下沉图书馆' : stationShortNames[tourIdx];
}
stationSelect.addEventListener('change', () => goTourStop(Number(stationSelect.value)));

// v72 逐站精确复核九站导览实拍
const stationAlbums = [
  { paths: ['photos/landmarks/lm_010.webp','photos/landmarks/lm_011.webp','photos/landmarks/lm_030.webp','photos/landmarks/lm_031.webp'],
    todayPaths: ['photos/landmarks/lm_002.webp','photos/landmarks/lm_003.webp','photos/landmarks/lm_004.webp','photos/landmarks/lm_030.webp'],
    line: '放学那天，谁在校门口等你？' },
  { paths: ['photos/landmarks/lm_054.webp','photos/landmarks/lm_061.webp','photos/landmarks/lm_036.webp','photos/landmarks/lm_060.webp'],
    line: '从宿舍到教室，你和谁一起走过这条路？' },
  { paths: ['photos/landmarks/lm_016.webp','photos/c9/c9bd2dc8cbd37a18667edcd151898739.webp','photos/landmarks/lm_021.webp','photos/landmarks/lm_022.webp','photos/landmarks/lm_024.webp'],
    line: '还记得在行政楼蓝白格广场和老图书馆借走的那本书吗？' },
  { paths: ['photos/35/35256ea1bf4bfadee4cf132fe962882b.webp','photos/landmarks/lm_012.webp','photos/landmarks/lm_013.webp','photos/landmarks/lm_017.webp'],
    line: '那扇窗后面，是不是你们班？' },
  { paths: ['photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp','photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp','photos/landmarks/lm_040.webp','photos/landmarks/lm_042.webp','photos/landmarks/lm_050.webp','photos/landmarks/lm_051.webp'],
    line: '运动会上你跑哪一棒？还记得国际部旁边的枕木小路和跑道长椅吗？' },
  { paths: ['photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp','photos/landmarks/lm_026.webp','photos/landmarks/lm_025.webp','photos/landmarks/lm_056.webp'],
    todayPaths: ['photos/landmarks/lm_018.webp','photos/landmarks/lm_027.webp','photos/landmarks/lm_025.webp','photos/landmarks/lm_026.webp'],
    line: '还记得爬山虎下面那一池水，和后来新建的下沉图书馆吗？' },
  { paths: ['photos/landmarks/lm_014.webp','photos/landmarks/lm_056.webp'],
    line: '下课铃一响，你最先跑去哪里？' },
  { paths: ['photos/landmarks/lm_019.webp','photos/landmarks/lm_020.webp','photos/landmarks/lm_047.webp','photos/landmarks/lm_015.webp'],
    line: '如果今天还在食堂吃饭，你会排哪个窗口？' },
  { paths: ['photos/landmarks/lm_010.webp','photos/landmarks/lm_002.webp','photos/landmarks/lm_054.webp','photos/35/35256ea1bf4bfadee4cf132fe962882b.webp','photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp'],
    line: '全校回忆精选：要是再给你一节课的时间，想回哪儿坐坐？' },
];
$('#stationPhotos').addEventListener('click', () => {
  const album = stationAlbums[tourIdx];
  const useToday = (!isOldEra || (tourIdx === 0 && isGateArch)) && album.todayPaths;
  const targetPaths = useToday ? album.todayPaths : album.paths;
  const list = targetPaths.map((pth) => getPhotos().find((p) => p.p === pth)).filter(Boolean);
  if (list.length) {
    openLightbox(list, 0);
    $('#lbClose').focus({ preventScroll: true });
  }
});

function stopLabel(s) { return (isOldEra ? s.oldName : s.newName) || s.name; }
function stopDesc(s)  { return (isOldEra ? s.oldDesc : s.newDesc) || s.desc; }

const TOUR_TOTAL_DUR = TOUR_STOPS.reduce((acc, s) => acc + (s.dur || 8.2), 0);
let modeNoticeTimer = null;
function setModeNoticeExpanded(expanded) {
  const card = $('#modeNoticeCard'), pill = $('#modeNoticePill');
  if (card) card.hidden = !expanded;
  if (pill) pill.setAttribute('aria-expanded', String(Boolean(expanded)));
}
function dismissModeNotice() {
  clearTimeout(modeNoticeTimer);
  modeNoticeTimer = null;
  setModeNoticeExpanded(false);
  const el = $('#modeNotice');
  if (el) el.hidden = true;
}
window.__dismissModeNotice = dismissModeNotice;
window.__collapseModeNoticeCard = () => setModeNoticeExpanded(false);

function getCampusMode() {
  return walkOn ? 'walk' : (tourOn ? 'tour' : 'overview');
}
function syncCampusModeUI() {
  const mode = getCampusMode();
  document.querySelectorAll('#campusModeGroup .mode-btn').forEach((b) => {
    const active = b.dataset.mode === mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const bar = $('#tourBar');
  if (bar) bar.classList.toggle('is-tour', mode === 'tour');
  const deck = $('#tourDeck');
  if (deck) deck.hidden = (mode !== 'tour');
  const joyEl = $('#walkJoystick');
  if (joyEl) joyEl.hidden = (mode === 'tour') || Boolean(memoryMoments && memoryMoments.isActive());
  if (mode === 'walk' && danmuLayer) {
    danmuLayer.querySelectorAll('.danmu-item').forEach((el) => {
      if (el.style.bottom) el.remove();
    });
  }
  const pBtn = $('#tourPauseBtn');
  if (pBtn) {
    pBtn.hidden = (mode !== 'tour');
    pBtn.textContent = tourPaused ? '继续导览' : '暂停导览';
    pBtn.classList.toggle('active', tourPaused);
  }
  const dpBtn = $('#tourDeckPause');
  if (dpBtn) {
    dpBtn.textContent = tourPaused ? '继续导览' : '暂停导览';
    dpBtn.classList.toggle('active', tourPaused);
  }
  const sBtn = $('#tourSkipWalkBtn');
  if (sBtn) sBtn.hidden = (mode !== 'tour');
  if (mode !== 'tour') {
    const fill = $('#tourProgressFill');
    if (fill) fill.style.transform = 'scaleX(0)';
    const dfill = $('#tourDeckFill');
    if (dfill) dfill.style.transform = 'scaleX(0)';
  }
  if (mode !== 'walk') dismissModeNotice();
}
function switchCampusMode(mode, opts = {}) {
  if (window.__yanwaiInteriors?.isActive()) interiorCtrl.exit({instant:true});
  dismissModeNotice();
  if (memoryMoments && memoryMoments.isActive()) memoryMoments.exit(false);
  if (mode === 'walk') {
    setWalk(true, opts.spot || 'avenue');
  } else if (mode === 'tour') {
    tourPaused = false;
    goTourStop(opts.stop !== undefined ? opts.stop : 0, true);
  } else {
    if (walkOn) setWalk(false);
    if (tourOn) setTour(false, true);
    syncCampusModeUI();
  }
}
function finishTourToWalk() {
  if (seasonShowcaseOn) stopSeasonShowcase();
  tourOn = false;
  tourPaused = false;
  if (!weatherManual) setWeather(simDay === 2 ? 'rain' : 'sunny', false);
  setWalk(true, 'avenue');
  const notice = $('#modeNotice');
  if (notice) {
    // 导览播完默认只露缩小半透明「!」边角胶囊，绝不自动展开大卡挡视线
    setModeNoticeExpanded(false);
    notice.hidden = false;
    clearTimeout(modeNoticeTimer);
    modeNoticeTimer = setTimeout(dismissModeNotice, 18000);
  }
}
function updateTourProgressBar() {
  if (!tourOn) return;
  let passed = 0;
  for (let i = 0; i < tourIdx; i++) passed += (TOUR_STOPS[i].dur || 8.2);
  passed += Math.min(tourElapsed, TOUR_STOPS[tourIdx]?.dur || 8.2);
  const ratio = Math.max(0, Math.min(1, passed / Math.max(1, TOUR_TOTAL_DUR)));
  const sx = `scaleX(${ratio.toFixed(4)})`;
  const fill = $('#tourProgressFill');
  if (fill) fill.style.transform = sx;
  const dfill = $('#tourDeckFill');
  if (dfill) dfill.style.transform = sx;
}

function updateTourBar() {
  const el = $('#tourText');
  const btn = $('#tourBtn');
  if (btn) {
    btn.classList.toggle('active', tourOn);
    btn.textContent = tourOn ? '自动导览' : '开启导览';
  }
  syncCampusModeUI();
  const s = TOUR_STOPS[tourIdx];
  const cntEl = $('#tourCounter'), plcEl = $('#tourPlace'), seaEl = $('#tourSeasonTag');
  if (cntEl) cntEl.textContent = `${String(tourIdx + 1).padStart(2, '0')}/${String(TOUR_STOPS.length).padStart(2, '0')}`;
  if (plcEl && s) plcEl.textContent = stopLabel(s);
  syncStations();
  if (seaEl) seaEl.textContent = WEATHER_LABELS[weatherMode] || '☀ 盛夏';
  if (!el) return;
  el.removeAttribute('title');
  if (tourOn) {
    const pauseTag = tourPaused ? '（已暂停）' : '';
    el.title = stopDesc(s) + '（拖动旋转或滚轮缩放可随时接管）';
    el.innerHTML = `<strong>${esc(stopLabel(s))}${pauseTag}</strong> · ${esc(stationAlbums[tourIdx].line)}`;
    updateTourProgressBar();
  } else if (walkOn) {
    el.innerHTML = parkourModeOn
      ? `<strong>自由漫游 · 跑酷彩蛋</strong> · 推摇杆或 WASD 持续 2 秒触发 2× 快走 · 拖动 360° 看人物 · 空格三连跳跑酷买零食`
      : `<strong>自由漫游 · 慢慢逛</strong> · 推摇杆或 WASD 慢慢走 · 拖动 360° 看校园 · 右上角「更多」可随时开启跑酷彩蛋`;
  } else {
    el.innerHTML = `<strong>校园全景</strong> · 摇杆平移 · 拖动旋转 · 滚轮缩放 · 点建筑看老照片`;
  }
}

function goTourStop(idx, startTour = true) {
  tourIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length;
  tourElapsed = 0;
  tourPaused = false;
  _tStartPos.copy(camera.position);
  _tStartTgt.copy(controls.target);
  const s = TOUR_STOPS[tourIdx];
  frameTourView(s, _tFromPos, _tGoalTgt, _tToPos);
  const d0 = _tStartPos.distanceTo(_tFromPos);
  tourFlyDur = d0 < 3.0 ? 0 : Math.min(2.6, Math.max(1.6, d0 / 85));
  if (startTour) {
    if (walkOn) setWalk(false);
    tourOn = true;
    tourWasUserPaused = false;
  }
  syncTourSeasonForStop(tourIdx);
  updateTourBar();
}

function setTour(on, byUser = false) {
  tourOn = on;
  tourPaused = false;
  if (!on) {
    tourWasUserPaused = byUser;
    if (byUser && seasonShowcaseOn) stopSeasonShowcase();
  }
  if (on) {
    if (walkOn) setWalk(false);
    tourElapsed = 0;
    _tStartPos.copy(camera.position);
    _tStartTgt.copy(controls.target);
    const s = TOUR_STOPS[tourIdx];
    frameTourView(s, _tFromPos, _tGoalTgt, _tToPos);
    const d0 = _tStartPos.distanceTo(_tFromPos);
    tourFlyDur = d0 < 3.0 ? 0 : Math.min(2.6, Math.max(1.6, d0 / 85));
    syncTourSeasonForStop(tourIdx);
  }
  updateTourBar();
}

const legacyTourBtn = $('#tourBtn');
if (legacyTourBtn) {
  legacyTourBtn.addEventListener('click', () => {
    if (tourOn) setTour(false, true);
    else goTourStop(tourIdx === 0 && tourWasUserPaused ? 1 : tourIdx, true);
  });
}
$('#tourPrev').addEventListener('click', () => goTourStop(tourIdx - 1, true));
$('#tourNext').addEventListener('click', () => goTourStop(tourIdx + 1, true));
if ($('#tourDeckPrev')) $('#tourDeckPrev').addEventListener('click', () => goTourStop(tourIdx - 1, true));
if ($('#tourDeckNext')) $('#tourDeckNext').addEventListener('click', () => goTourStop(tourIdx + 1, true));
const toggleTourPause = () => {
  if (!tourOn) return;
  tourPaused = !tourPaused;
  updateTourBar();
};
if ($('#tourPauseBtn')) $('#tourPauseBtn').addEventListener('click', toggleTourPause);
if ($('#tourDeckPause')) $('#tourDeckPause').addEventListener('click', toggleTourPause);
if ($('#tourSkipWalkBtn')) $('#tourSkipWalkBtn').addEventListener('click', () => finishTourToWalk());
if ($('#tourDeckSkip')) $('#tourDeckSkip').addEventListener('click', () => finishTourToWalk());
document.querySelectorAll('#campusModeGroup .mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetMode = btn.dataset.mode;
    if (interiorCtrl?.isActive()) interiorCtrl.exit({instant:true});
    if (targetMode !== getCampusMode()) switchCampusMode(targetMode);
  });
});
if ($('#modeNoticePill')) {
  $('#modeNoticePill').addEventListener('click', (e) => {
    e.stopPropagation();
    const card = $('#modeNoticeCard');
    const next = card ? card.hidden : false;
    setModeNoticeExpanded(next);
    if (next) {
      clearTimeout(modeNoticeTimer);
      modeNoticeTimer = null;
    }
  });
}
if ($('#modeNoticeClose')) $('#modeNoticeClose').addEventListener('click', (e) => { e.stopPropagation(); dismissModeNotice(); });
if ($('#noticeKeepWalk')) $('#noticeKeepWalk').addEventListener('click', (e) => { e.stopPropagation(); dismissModeNotice(); });
document.querySelectorAll('#modeNotice [data-switch]').forEach((btn) => {
  btn.addEventListener('click', () => switchCampusMode(btn.dataset.switch));
});
document.addEventListener('pointerdown', (e) => {
  const card = $('#modeNoticeCard'), notice = $('#modeNotice');
  if (card && !card.hidden && notice && !notice.contains(e.target)) setModeNoticeExpanded(false);
  const helpCard = $('#walkHelpCard'), helpBtn = $('#walkHelpBtn');
  if (helpCard && !helpCard.hidden && !helpCard.contains(e.target) && (!helpBtn || !helpBtn.contains(e.target))) {
    if (window.__setWalkHelpOpen) window.__setWalkHelpOpen(false);
  }
  const moreMenu = $('#walkMoreMenu'), moreBtn = $('#walkMoreBtn');
  if (moreMenu && !moreMenu.hidden && !moreMenu.contains(e.target) && (!moreBtn || !moreBtn.contains(e.target))) {
    if (window.__setWalkMoreOpen) window.__setWalkMoreOpen(false);
  }
}, true);

/* ---------- [13] 校园回忆弹幕（接地气、有梗、有温度的盐外校友真实大白话，仅占顶 2 排与底 2 排半透明飘过，中间 3D 视野 100% 不挡！） ---------- */
const SEED_DANMU = [
  '12点下课铃还没响完，前排兄弟已经在往一食堂狂奔了',
  '周五下午全校拖行李箱冲向校门，轮子滚得比啥都快',
  '周日下午拖箱子回寝室：每走一步都觉得箱子重了二十斤',
  '成都一刮风下毛毛雨，林荫道上立马长出一片五颜六色的小雨伞',
  '一食堂二楼还是二食堂，每天中午都在做人生重大抉择',
  '小卖部那排平房，以前课间不去买包辣条总觉得少了点啥',
  '十点晚自习下课冲回寝室，洗漱完刚躺下宿管就来查寝了',
  '男生宿舍晚上熄灯后卧谈会，聊着聊着就听见宿管脚步声',
  '升旗仪式站方阵最怕听见“下面再讲最后三点”',
  '老泳池夏天游泳课，空气里全是消毒水混着爬山虎和七里香的味儿',
  '进校林荫道右边女生宿舍墙底那排公示栏，每次考完试路过心跳加速',
  '女生公寓门口那个水池假山，以前总想数清楚石头台阶有几级',
  '当年在食堂排长队，最怕打菜阿姨手抖一下',
  '师魂亭旁边那棵大树下的红砖圆台，夏天乘凉背书太巴适了',
  '老图书馆门前蓝白格广场，午休打乒乓球谁赢谁占台',
  '高中部门口走到头就是实验楼和那排长条公共厕所，一点没变！',
  '小学部小操场下课冲去边上露天洗手台抢水龙头，谁懂啊',
  '操场东北角那个立定跳远沙坑，当年体测跳完一鞋沙',
  '每天早上美乐幼儿园那辆小黄校车慢悠悠从国际部门口开过去',
  '体育课老师突然生病变成数学课的痛，盐外人懂的都懂',
  '每周五校门口全是接娃的车，机场路堵得水泄不通',
  '晚自习抬头就看见机场高速高架桥的车灯流，飞成都的航班一架接一架',
  '背着书包卡点七点半进教室，放下书包就开始狂补早读',
  '国际部那个蓝三角玻璃门和后头的枕木小路，拍照出片率拉满',
  '怎么感觉篮球场那几个兄弟运球运了一整天都不累的哈哈',
  '校门红瓦老门房、棕褐影壁配大黄校车，梦回那年刚报到',
  '音乐厅大圆顶还在！当年文艺汇演在里头紧张到手心出汗',
  '切到今日盐外一看，老泳池变下沉图书馆了，羡慕学弟学妹',
  '原来周六的学校真的空荡荡的，连篮球场都安静下来了',
  '点开每一栋楼居然能翻出十来年前的老照片，差点在里头找到自己',
  '我知道，那些夏天就像青春一样回不来',
  '我吹过你吹过的风，而盐外的天，依旧那么暖',
  '兜兜转转，我还是好想回盐外看一眼',
  '一转眼毕业这么多年，原来大家走过的是同一条梧桐道',
  '当年天天盼着周五放学，现在却想拖着箱子再走回寝室一次',
  '谢谢盐外，装下了我整个学生时代最吵也最亮的几年',
  '有老照片的校友记得右上角传一下，把咱们的青春补全！',
];
const USER_DANMU_KEY = 'yanwai-user-danmu-v1';
let userDanmu = [];
{
  const rawArr = safeGetJSON(USER_DANMU_KEY, []);
  const rawU = Array.isArray(rawArr) ? rawArr.filter((x) => typeof x === 'string' && x.trim()) : [];
  userDanmu = [...new Set(rawU)];
}
let danmuEnabled = true, danmuQueueIdx = 0, userDanmuIdx = 0, danmuTick = 0, danmuLane = 0;
const danmuLayer = $('#danmuLayer');
// 仅占画布最顶上 2 排 + 最下面 2 排，中间大片 3D 校园视野完全留白不挡视线！
const DANMU_TRACKS = [
  { top: '10px' },
  { top: '42px' },
  { bottom: '42px' },
  { bottom: '10px' },
];
const danmuLaneLastAt = [0, 0, 0, 0];

// 文明留言与敏感词/脏话过滤守卫（检测昵称、届别、弹幕与明信片寄语，自动防空格与符号拆分绕过）
const BAD_WORDS_RE = /操你|草你|肏|日你|干你妈|你妈逼|妈逼|傻逼|煞笔|沙比|傻比|sb\b|cnm|nmsl|tmd|他妈的|她妈的|草泥马|操蛋|去死|滚蛋|智障|脑残|贱人|婊子|妓女|嫖娼|做爱|性交|强奸|乱伦|色情|黄片|成人网|赌博|博彩|六合彩|代开发票|办证|枪支|冰毒|海洛因|大麻|毒品|传销|法轮功|台独|藏独|疆独|港独|反共|习近平|毛泽东|邓小平|胡锦涛|江泽民|六四|天安门事件|fuck|shit|bitch|asshole|cunt|dick|porn/i;
function hasBlockedWord(str) {
  if (!str) return false;
  const clean = String(str).toLowerCase().replace(/[\s\-_.,，。！？!?:：;；'"~`*@#￥$%^&()（）【】\[\]]+/g, '');
  return BAD_WORDS_RE.test(clean) || BAD_WORDS_RE.test(String(str).toLowerCase());
}

function spawnDanmu(text, isMine = false, isNight = false, forceTop = false) {
  if (!danmuEnabled || !danmuLayer || !$('#view-campus').classList.contains('active')) return;
  if (hasBlockedWord(text)) return;
  if (danmuLayer.childElementCount >= 6 && !forceTop) return;
  const now = performance.now();
  let laneIdx;
  // 漫步态与导览态仅使用顶部 2 排轨道，绝不穿过底部摇杆、跳跃键或贴底导览条
  const topOnly = forceTop || walkOn || tourOn;
  if (topOnly) {
    laneIdx = danmuLaneLastAt[0] <= danmuLaneLastAt[1] ? 0 : 1;
  } else {
    laneIdx = danmuLane++ % DANMU_TRACKS.length;
    if (now - danmuLaneLastAt[laneIdx] < 5500) {
      let best = laneIdx;
      for (let i = 0; i < DANMU_TRACKS.length; i++) if (danmuLaneLastAt[i] < danmuLaneLastAt[best]) best = i;
      laneIdx = best;
    }
  }
  danmuLaneLastAt[laneIdx] = now;
  const el = document.createElement('div');
  el.className = 'danmu-item' + (isMine ? ' mine' : '') + (isNight ? ' night' : '');
  if (isMine) {
    const mTag = text.match(/^【([^】]+)】(.*)$/);
    if (mTag) {
      el.innerHTML = `<span class="danmu-badge">校友 · ${esc(mTag[1])}</span>${esc(mTag[2])}`;
    } else {
      el.innerHTML = `<span class="danmu-badge">校友</span>${esc(text)}`;
    }
  } else {
    el.textContent = text;
  }
  const tr = DANMU_TRACKS[laneIdx];
  if (tr.top) el.style.top = tr.top;
  if (tr.bottom) el.style.bottom = tr.bottom;
  el.style.setProperty('--dur', '18s');
  el.addEventListener('animationend', () => el.remove());
  danmuLayer.appendChild(el);
}

function syncDanmuUI() {
  const dt = $('#danmuToggle');
  if (dt) {
    dt.classList.toggle('active', danmuEnabled);
    dt.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关';
  }
  const dTop = $('#danmuTopToggle');
  if (dTop) {
    dTop.classList.toggle('active', danmuEnabled);
    dTop.setAttribute('aria-pressed', String(danmuEnabled));
    dTop.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关';
  }
  if (!danmuEnabled && danmuLayer) danmuLayer.innerHTML = '';
}
function setDanmuEnabled(on, persist = true) {
  danmuEnabled = Boolean(on);
  if (persist) { safeSet('yanwai-danmu', danmuEnabled ? '1' : '0'); }
  syncDanmuUI();
}
{
  const savedDm = safeGet('yanwai-danmu', null);
  if (savedDm === '0') danmuEnabled = false;
  syncDanmuUI();
}
$('#danmuToggle').addEventListener('click', () => setDanmuEnabled(!danmuEnabled, true));
if ($('#danmuTopToggle')) {
  $('#danmuTopToggle').addEventListener('click', () => setDanmuEnabled(!danmuEnabled, true));
}

{
  const nInp = $('#danmuNick');
  if (nInp) {
    const savedN = safeGet('yanwai-nick', '') || '';
    if (savedN) nInp.value = savedN;
    nInp.addEventListener('change', () => safeSet('yanwai-nick', nInp.value.trim().slice(0, 8)));
  }
  const gInp = $('#danmuGrade');
  if (gInp) {
    const savedG = safeGet('yanwai-grade', '') || '';
    if (savedG) gInp.value = savedG;
    gInp.addEventListener('change', () => safeSet('yanwai-grade', gInp.value.trim().slice(0, 10)));
  }
}

$('#danmuForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#danmuInput');
  const nInp = $('#danmuNick');
  const gInp = $('#danmuGrade');
  const txt = (inp.value || '').trim().slice(0, 36);
  if (!txt) return;
  const nick = (nInp ? nInp.value : '').trim().slice(0, 8);
  const g = (gInp ? gInp.value : '').trim().slice(0, 10);
  if (!nick) {
    if (nInp) { nInp.focus(); nInp.placeholder = '先取个昵称'; }
    alert('请先给自己取一个小昵称（例如：阿明、09届小陈），方便大家分辨这是真人校友发的弹幕～');
    return;
  }
  if (hasBlockedWord(nick) || hasBlockedWord(g) || hasBlockedWord(txt)) {
    alert('内容包含不适宜词汇，请文明留言，给母校留下一段温暖的记忆吧。');
    return;
  }
  safeSet('yanwai-nick', nick);
  if (g) safeSet('yanwai-grade', g);
  const label = g ? `${g} · ${nick}` : nick;
  const fullTxt = `【${label}】${txt}`;
  if (!danmuEnabled) {
    danmuEnabled = true;
    $('#danmuToggle').classList.add('active');
    $('#danmuToggle').textContent = '弹幕 开';
  }
  userDanmu = [fullTxt, ...userDanmu.filter((x) => x !== fullTxt)];
  if (userDanmu.length > 40) userDanmu = userDanmu.slice(0, 40);
  safeSetJSON(USER_DANMU_KEY, userDanmu);
  spawnDanmu(fullTxt, true, simMin >= 1140, true);
  inp.value = '';
});

function emitNextDanmu() {
  if (!danmuEnabled || document.hidden || !$('#view-campus').classList.contains('active')) return;
  danmuTick++;
  // 每轮播 4 条精选校友弹幕穿插 1 条本机自发弹幕（发出的瞬间已在顶行展示，避免开头全是重复旧自发弹幕！）
  const useMine = userDanmu.length > 0 && danmuTick % 5 === 0;
  let txt, isMine = false;
  if (useMine) {
    txt = userDanmu[userDanmuIdx % userDanmu.length];
    userDanmuIdx++;
    isMine = true;
  } else {
    txt = SEED_DANMU[danmuQueueIdx % SEED_DANMU.length];
    danmuQueueIdx++;
  }
  spawnDanmu(txt, isMine, simMin >= 1140, false);
}
setInterval(emitNextDanmu, 2300);
setTimeout(emitNextDanmu, 550);

/* ---------- [14] 3D 框外最下方与独立校史页：成都盐外真实校史时间轴 ---------- */
const SCHOOL_HISTORY = [
  ['2002年', '成都市盐道街中学外语学校在机场路土桥段76号创办，占地百余亩，实行十二年一贯寄宿制办学；首任校长谢丹琦开启廿载掌舵征程，确立小班化外语特色与「关爱若盐，适融有道」育人理念', true],
  ['2000年代–2010年代', '老校门红瓦门房与棕褐影壁、露天六泳道老泳池、爬山虎蓝拱廊与黄校车成为几代盐外人共同记忆；学校先后获评「全国民办教育先进集体」「四川省阳光体育示范校」「成都市普通高中教育教学工作优秀学校」', false],
  ['2016年', '学校党总支获评「成都市先进基层党组织」荣誉称号', false],
  ['2018年', '获四川省人民政府授予「四川省教育工作先进集体」光荣称号', false],
  ['2019–2021年', '东南门三开间灰石牌坊、孔子广场与春日樱花大道落成；2021年春老泳池原址改建为下沉式现代化图书馆，蓝色欧式文化长廊焕新亮相', true],
  ['2022年', '建校二十周年之际正式由「公参民」转设为公办学校并划归双流区管理，实行「两主一参」新机制；孟红、魏东等新一届领导班子接棒前行', true],
  ['2024–2026年', '获评「基础教育课程国际融合创新精品课例资源基地校」与「2025成都教育风向标学校」，廿余载盐外弦歌不辍，欢迎校友常回来看看', true],
];
{
  const chunkHtml = `<div class="history-chunk">${SCHOOL_HISTORY.map(([y, t]) => `<p class="history-row"><span class="history-yr">${esc(y)}</span>${esc(t)}</p>`).join('')}</div>`;
  const track = $('#historyTrack');
  if (track) track.innerHTML = chunkHtml + chunkHtml;
  const ticker = $('#historyTicker');
  if (ticker) ticker.addEventListener('click', (e) => { if (e.target.id === 'openHistoryBtn') return; ticker.classList.toggle('paused'); });
  const ob = $('#openHistoryBtn');
  if (ob) ob.addEventListener('click', (e) => { e.stopPropagation(); showView('history'); });
  const full = $('#historyTimelineFull');
  if (full) {
    full.innerHTML = SCHOOL_HISTORY.map(([y, t, ms]) => `<div class="hist-item${ms ? ' milestone' : ''}"><div class="hist-item-yr">${esc(y)}</div><p class="hist-item-txt">${esc(t)}</p></div>`).join('');
  }
}

$('#pauseBtn').addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? '继续时间' : '暂停时间'; });
$('#pinsBtn').addEventListener('click', (e) => {
  pinsVisible = !pinsVisible;
  e.target.classList.toggle('active', pinsVisible);
  if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
});
$('#btnReset').addEventListener('click', () => {
  if (interiorCtrl?.isActive()) interiorCtrl.exit({instant:true});
  if (tourOn) setTour(false, true);
  if (walkOn) setWalk(false);
  camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update();
});

let ptrDown = null, ptrId = null, walkLastX = 0, walkLastY = 0, walkDragged = false;
canvas.addEventListener('pointerdown', (e) => {
  if (interiorCtrl?.isActive()) { ptrDown=null; return; }
  if (walkJoy.active && e.pointerId === walkJoy.pointerId) return;
  ptrDown = [e.clientX, e.clientY, performance.now()];
  ptrId = e.pointerId;
  walkLastX = e.clientX; walkLastY = e.clientY; walkDragged = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptrDown || (ptrId !== null && e.pointerId !== ptrId)) return;
  const moved = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]);
  if (walkOn) {
    const dx = e.clientX - walkLastX, dy = e.clientY - walkLastY;
    walkLastX = e.clientX; walkLastY = e.clientY;
    if (moved > 5) walkDragged = true;
    if (walkDragged) {
      const sens = e.pointerType === 'touch' ? 0.0046 : 0.0034;
      // 横纵触控方向 100% 统一：左拉左看、右拉右看、上拉抬头看、下拉低头看；绕拍中拖动自动暂停并微调偏角！
      if (walkOrbit) {
        if (!walkOrbit.paused) toggleWalkOrbit();
        walkOrbit.angle -= dx * sens;
      } else {
        walkYawTarget -= dx * sens;
      }
      walkPitchTarget = Math.max(-0.42, Math.min(0.56, walkPitchTarget - dy * sens * 0.85));
      walkLookManualUntil = performance.now() + 3500;
    }
    return;
  }
  if (tourOn && moved > 6) setTour(false, true);
});
canvas.addEventListener('pointercancel', (e) => { if (ptrId === null || e.pointerId === ptrId) { ptrDown = null; ptrId = null; walkDragged = false; } });
canvas.addEventListener('wheel', () => {
  if (tourOn) setTour(false, true);
}, { passive: true });
canvas.addEventListener('touchstart', (e) => {
  if (tourOn && e.touches.length >= 2) setTour(false, true);
}, { passive: true });
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerup', (e) => {
  if (!ptrDown || (ptrId !== null && e.pointerId !== ptrId)) return;
  const dist = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]), dur = performance.now() - ptrDown[2];
  ptrDown = null; ptrId = null;
  if (walkOn) {
    const wasDrag = walkDragged;
    walkDragged = false;
    if (wasDrag || dist > 10 || dur > 420) return;
    const rect = canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    // 优先检测是否直接点击了 3D 场景中当前可见的向导 NPC 或头顶「!」感叹号图标
    const visNpcTargets = npcClickTargets.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
    const npcHits = raycaster.intersectObjects(visNpcTargets, false);
    if (npcHits.length && npcHits[0].distance < 26 && npcHits[0].object.userData.npcObj) {
      if (window.__openNpcDialog) window.__openNpcDialog(npcHits[0].object.userData.npcObj, false);
      return;
    }
    // 再判定是否点在很近的高处建筑立面上（看老照片），否则优先按「点击路面自动行走」落地！
    const active = clickableMeshes.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
    const bHits = raycaster.intersectObjects(active, false);
    if (bHits.length && bHits[0].distance < 22 && bHits[0].point.y > 2.8) {
      const { drawerTitle, drawerFilter } = bHits[0].object.userData;
      if (drawerFilter) { openDrawerAsync(drawerTitle, drawerFilter); return; }
    }
    if (raycaster.ray.intersectPlane(walkGroundPlane, _hitW)) {
      campus.updateMatrixWorld(true);
      _invCampus.copy(campus.matrixWorld).invert();
      _hitL.copy(_hitW).applyMatrix4(_invCampus);
      // 忽略极远地平线误点（限制单次点击寻路在 140 单位内）
      if (Math.hypot(_hitL.x - walkPos.x, _hitL.z - walkPos.z) < 145) {
        const goal = clampWalkGoal(_hitL.x, _hitL.z);
        if (goal) {
          walkTarget = goal;
          walkMarker.position.set(goal.x, 0.67, goal.z);
          walkMarker.visible = true;
        }
      }
    }
    return;
  }
  if (dist > 6 || dur > 420) return;
  const rect = canvas.getBoundingClientRect();
  const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  const visNpcTargets2 = npcClickTargets.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
  const npcHits = raycaster.intersectObjects(visNpcTargets2, false);
  if (npcHits.length && npcHits[0].distance < 48 && npcHits[0].object.userData.npcObj) {
    if (tourOn) setTour(false, true);
    if (window.__openNpcDialog) window.__openNpcDialog(npcHits[0].object.userData.npcObj, false);
    return;
  }
  const active = clickableMeshes.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
  const hits = raycaster.intersectObjects(active, false);
  if (!hits.length) return;
  if (tourOn) setTour(false, true);
  const { drawerTitle, drawerFilter } = hits[0].object.userData;
  if (drawerFilter) { openDrawerAsync(drawerTitle, drawerFilter); }
});

// 细引线微标：按缩放距离分级显隐 + 零重叠碰撞避让！
const _proj = new THREE.Vector3();
function updatePins(isNight) {
  if (!pinsVisible || walkOn) { pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); return; }
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const camDist = camera.position.distanceTo(controls.target);
  const showTier2 = camDist <= 230;
  // 导览时仅标注本站周边，最后一站和手动全景仍可浏览全校。
  const focus = tourOn && tourIdx < TOUR_STOPS.length - 1 ? TOUR_STOPS[tourIdx].tgt : null;
  const maxPins = focus ? (w < 600 ? 3 : 5) : Infinity;
  const list = [];
  for (const p of pinRegistry) {
    if ((focus && Math.hypot(p.pinPos[0] - focus[0], p.pinPos[2] - focus[2]) > 40) ||
        (p.era === 'old' && !isOldEra) || (p.era === 'new' && isOldEra) ||
        (p.era === 'gate_old' && isGateArch) || (p.era === 'gate_new' && !isGateArch) || (p.tier > 1 && !showTier2)) {
      p.el.style.display = 'none'; continue;
    }
    p.anchor.getWorldPosition(_proj); _proj.project(camera);
    if (_proj.z > 1 || _proj.z < -1) { p.el.style.display = 'none'; continue; }
    const sx = (_proj.x * 0.5 + 0.5) * w, sy = (-_proj.y * 0.5 + 0.5) * h;
    if (sx < 14 || sx > w - 14 || sy < 14 || sy > h - 18) { p.el.style.display = 'none'; continue; }
    list.push({ ...p, sx, sy });
  }
  list.sort((a, b) => b.priority - a.priority);
  const placed = [{l: 0, r: 82, t: 0, b: 44}]; // 左上角地图
  if (tourOn) placed.push({l: (w - 540) / 2, r: (w + 540) / 2, t: h - 58, b: h});
  let visibleCount = 0;
  for (const p of list) {
    if (visibleCount >= maxPins) { p.el.style.display = 'none'; continue; }
    p.el.style.display = 'flex'; p.el.classList.toggle('night', isNight);
    const pw = p.el.offsetWidth || 68, ph = p.el.offsetHeight || 20;
    const x = Math.min(w - pw / 2 - 6, Math.max(pw / 2 + 6, p.sx));
    const y = Math.min(h - ph - 14, Math.max(8, p.sy - ph - 10));
    const bx = { l: x - pw / 2 - 4, r: x + pw / 2 + 4, t: y - 3, b: y + ph + 10 };
    if (placed.some((b) => !(bx.r < b.l || bx.l > b.r || bx.b < b.t || bx.t > b.b))) {
      p.el.style.display = 'none';
    } else {
      placed.push(bx);
      visibleCount++;
      p.el.style.transform = `translate3d(${Math.round(x - pw / 2)}px, ${Math.round(y)}px, 0)`;
    }
  }
}

const SKY = [
  [435, 0xF5DEC2, 1.05], [540, 0xEAE4DA, 1.35], [1020, 0xECE6DC, 1.32],
  [1095, 0xF0C398, 1.02], [1145, 0xC88A72, 0.58], [1175, 0x26314A, 0.28], [1290, 0x1A2236, 0.16], [1350, 0x131929, 0.12],
];
const _cA = new THREE.Color(), _cB = new THREE.Color();
function skyAt(m) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [t0, c0, s0] = SKY[i], [t1, c1, s1] = SKY[i + 1];
    if (m >= t0 && m <= t1) { const k = (m - t0) / (t1 - t0); _cA.setHex(c0); _cB.setHex(c1); return { color: _cA.lerp(_cB, k), sun: s0 + (s1 - s0) * k }; }
  }
  return { color: _cA.setHex(0x131929), sun: 0.12 };
}

// 动态五态四季天气系统（🌸 春樱 / ☀ 盛夏 / 🍂 秋叶 / ❄ 冬雪+全校屋顶积雪 / ⛈ 雷雨；支持开屏边导览边电影感快速流转五态！）
const SHOWCASE_SEQ = ['blossom', 'sunny', 'autumn', 'snow', 'rain'];
const SHOWCASE_TITLES = { blossom: '🌸 春樱', sunny: '☀ 盛夏', autumn: '🍂 秋叶', snow: '❄ 冬雪', rain: '⛈ 雷雨' };
const SHOWCASE_STEP_SEC = 2.6;
let seasonShowcaseOn = false, seasonShowcaseElapsed = 0, seasonShowcaseStep = -1;
function stopSeasonShowcase() {
  if (!seasonShowcaseOn) return;
  seasonShowcaseOn = false;
  seasonShowcaseStep = -1;
  if (tourReady) updateTourBar();
}
function startSeasonShowcase() {
  seasonShowcaseOn = true;
  seasonShowcaseElapsed = 0;
  seasonShowcaseStep = 0;
  setWeather(SHOWCASE_SEQ[0], false);
  if (tourReady) updateTourBar();
}

const _rainTintDay = new THREE.Color(0x9FB1BF), _rainTintNight = new THREE.Color(0x131A28);
const _snowTintDay = new THREE.Color(0xD8E3EE), _snowTintNight = new THREE.Color(0x1C2738);
const _springTintDay = new THREE.Color(0xEDF2EC);
const _autumnTintDay = new THREE.Color(0xEFE1C5);
const _flashCol = new THREE.Color(0xDCE8F7);
function setWeather(mode, manual = false) {
  if (manual) stopSeasonShowcase();
  weatherMode = (mode === 'rain' || mode === 'blossom' || mode === 'autumn' || mode === 'snow') ? mode : 'sunny';
  weatherManual = manual;
  const isRainNow = weatherMode === 'rain';
  const isBlossomNow = weatherMode === 'blossom';
  const isAutumnNow = weatherMode === 'autumn';
  const isSnowNow = weatherMode === 'snow';
  document.querySelectorAll('#weatherBar button').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === weatherMode);
  });
  const wxLbl = $('#weatherTriggerLabel');
  if (wxLbl) wxLbl.textContent = WEATHER_LABELS[weatherMode] || '☀ 盛夏';
  const seaTag = $('#tourSeasonTag');
  if (seaTag) seaTag.textContent = WEATHER_LABELS[weatherMode] || '☀ 盛夏';
  applySeasonTheme(weatherMode);
  rainLines.visible = isRainNow;
  petalMesh.visible = isBlossomNow;
  leafMesh.visible = isAutumnNow;
  autumnGroundMesh.visible = isAutumnNow;
  snowFlakeMesh.visible = isSnowNow;
  snowMeshes.forEach((m) => { m.visible = isSnowNow; });
  if (!isRainNow) { lightningBolt.visible = false; lightningFlash = 0; }
  else { nextLightningAt = performance.now() + (seasonShowcaseOn ? 850 : 2600 + Math.random() * 3500); }
  umbrellas.forEach((u) => { u.visible = isRainNow; });
  if (typeof window.__yanwaiRedrawMinimap === 'function') window.__yanwaiRedrawMinimap();
  lastClockStr = '';
}
{
  const wxPicker = $('#weatherPicker');
  const wxBtn = $('#weatherTriggerBtn');
  const wxBar = $('#weatherBar');
  const closeWxDropdown = () => {
    if (!wxPicker || !wxBtn) return;
    wxPicker.classList.remove('open');
    wxBtn.setAttribute('aria-expanded', 'false');
  };
  if (wxBtn && wxPicker) {
    wxBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !wxPicker.classList.contains('open');
      wxPicker.classList.toggle('open', willOpen);
      wxBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen && wxBar) {
        wxBar.style.left = '';
        wxBar.style.right = '';
        wxBar.style.transform = '';
        const r = wxBar.getBoundingClientRect();
        if (r.right > window.innerWidth - 8) {
          wxBar.style.left = 'auto';
          wxBar.style.right = '0';
          wxBar.style.transform = 'none';
        } else if (r.left < 8) {
          wxBar.style.left = '0';
          wxBar.style.right = 'auto';
          wxBar.style.transform = 'none';
        }
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (wxPicker.classList.contains('open') && !wxPicker.contains(e.target)) closeWxDropdown();
    }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWxDropdown(); });
  }
  document.querySelectorAll('#weatherBar button').forEach((b) => {
    b.addEventListener('click', () => {
      setWeather(b.dataset.weather, true);
      closeWxDropdown();
    });
  });
}

// 星期切换菜单（周二默认刮风雷雨 / 周五放学接娃车队 / 周六空校 / 周日下午家长送娃返校，每天 22:30 自动进下一天形成 7 天完整循环！）
function setDay(d, autoJump = false) {
  simDay = ((d - 1 + 7) % 7) + 1;
  if (!weatherManual) setWeather(simDay === 2 ? 'rain' : 'sunny', false);
  const db = $('#dayBtn');
  if (db) {
    db.textContent = `${DAY_NAMES[simDay]}▾`;
    db.classList.toggle('weekend', simDay >= 5);
  }
  document.querySelectorAll('#dayMenu button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.day) === simDay);
  });
  if (autoJump) {
    if (simDay === 5) simMin = 998;       // 周五 16:38：立刻看到全校大部队拖行李箱涌向校门！
    else if (simDay === 6) simMin = 600;  // 周六 10:00：立刻看到阳光静谧的空校园！
    else if (simDay === 7) simMin = 915;  // 周日 15:15：立刻看到零零散散拖箱返校！
    else if (simMin >= 1340) simMin = 435;
  }
  lastClockStr = '';
  updateClockUI(simMin);
}
{
  // 将 #dayMenu 挂至 document.body 顶层 + fixed 动态防溢出定位，彻底根治手机端横滑栏裁切，点整颗时钟胶囊即可开关！
  const dayMenuEl = $('#dayMenu'), dayBtnEl = $('#dayBtn'), clockPillEl = $('.clock-pill'), tbRow1El = $('#tbRow1');
  if (dayMenuEl && dayBtnEl) {
    if (dayMenuEl.parentElement !== document.body) document.body.appendChild(dayMenuEl);
    const closeDayMenu = () => { dayMenuEl.classList.remove('open'); dayMenuEl.setAttribute('aria-hidden', 'true'); };
    const positionDayMenu = () => {
      const anchor = (clockPillEl || dayBtnEl).getBoundingClientRect();
      const mw = Math.max(204, dayMenuEl.offsetWidth || 204);
      const mh = dayMenuEl.offsetHeight || 248;
      const left = Math.max(8, Math.min(window.innerWidth - mw - 8, anchor.left));
      let top = anchor.bottom + 6;
      if (top + mh > window.innerHeight - 10) top = Math.max(8, anchor.top - mh - 6);
      dayMenuEl.style.left = `${Math.round(left)}px`;
      dayMenuEl.style.top = `${Math.round(top)}px`;
    };
    const toggleDayMenu = (e) => {
      e.stopPropagation();
      const op = !dayMenuEl.classList.contains('open');
      if (op) {
        dayMenuEl.classList.add('open');
        dayMenuEl.setAttribute('aria-hidden', 'false');
        positionDayMenu();
      } else closeDayMenu();
    };
    if (clockPillEl) clockPillEl.addEventListener('click', toggleDayMenu);
    else dayBtnEl.addEventListener('click', toggleDayMenu);
    dayMenuEl.addEventListener('click', (e) => e.stopPropagation());
    dayMenuEl.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      setDay(Number(b.dataset.day) || 1, true);
      closeDayMenu();
    }));
    document.addEventListener('click', closeDayMenu);
    window.addEventListener('resize', () => { if (dayMenuEl.classList.contains('open')) positionDayMenu(); });
    if (tbRow1El) tbRow1El.addEventListener('scroll', () => { if (dayMenuEl.classList.contains('open')) positionDayMenu(); }, { passive: true });
  }
}

let lastClockStr = '';
function updateClockUI(m) {
  const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(Math.floor(m % 60)).padStart(2, '0');
  const st = shortStatus(m), str = `${simDay}|${hh}:${mm}|${st}`;
  if (str !== lastClockStr) { lastClockStr = str; $('#clockTime').textContent = `${hh}:${mm}`; $('#clockStatus').textContent = st; }
  let activePeriodName = '';
  for (const p of periodEls) {
    const isAct = m >= p.start && m < p.end;
    p.btn.classList.toggle('active', isAct);
    if (p.dropBtn) p.dropBtn.classList.toggle('active', isAct);
    if (isAct) activePeriodName = p.name;
    const pct = m >= p.end ? 100 : (m <= p.start ? 0 : ((m - p.start) / (p.end - p.start)) * 100);
    p.fill.style.width = `${pct.toFixed(1)}%`;
  }
  if (periodTriggerLabel) {
    let displayTitle = activePeriodName || '早自习';
    if (memoryMoments && memoryMoments.isActive()) {
      displayTitle = memoryMoments.getActiveTitle();
    } else if (simDay === 5 && m >= 990 && m < 1090) {
      displayTitle = '周五放学';
    } else if (simDay === 7 && m >= 840 && m < 1150) {
      displayTitle = '周日返校';
    }
    const nextHtml = `🕰 <span class="pt-prefix">时光 · </span>${displayTitle}`;
    if (periodTriggerLabel.innerHTML !== nextHtml) periodTriggerLabel.innerHTML = nextHtml;
  }
  if (momentDropdownBtns.length) {
    const curMid = memoryMoments ? memoryMoments.getActiveId() : null;
    momentDropdownBtns.forEach((mb) => {
      const mid = mb.dataset.momentId;
      const isAct = Boolean(curMid && (curMid === mid || (mid === 'friday_home' && curMid === 'sunday_back')));
      mb.classList.toggle('active', isAct);
    });
  }
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let lastNow = performance.now(), heroYaw = Math.PI;
const _wPos = new THREE.Vector3(), _wLook = new THREE.Vector3(), _hWorld = new THREE.Vector3(), _fwd = new THREE.Vector3();

// 一批静态树下遮蔽，一批动态脚影。复用已有渐变圆盘，控制近地接触感。
const groundDisc = makeFootShadow(1);
const treeBases = swayTrees.filter(({g}) => g.parent === campus && Math.abs(g.position.y-.55)<.02);
const treeShade = new THREE.InstancedMesh(groundDisc.geometry, groundDisc.material, treeBases.length);
const shadowMatrix = new THREE.Matrix4();
treeBases.forEach(({g},i) => {
  const {x,z} = g.position;
  const dp = g.userData?.demoPlane;
  const r = dp ? dp.r * 1.36 : (x >= 12 && x <= 24 && z > 60 ? 3.45 : 2.5);
  treeShade.setMatrixAt(i,shadowMatrix.makeScale(r,1,r*.93).setPosition(x,.618,z));
});
campus.add(treeShade);
// 树池底部紧凑接触暗影圈（复用同一 groundDisc 零新增纹理，强化树池接地感）
const pitBases = campusTreePitCandidates.filter((c) => Math.abs(c.y - 0.555) < 0.02);
const pitShade = new THREE.InstancedMesh(groundDisc.geometry, groundDisc.material.clone(), Math.max(1, pitBases.length));
pitBases.forEach((pt, i) => {
  const pr = 1.18 * (pt.scale || 1);
  pitShade.setMatrixAt(i, shadowMatrix.makeScale(pr, 1, pr).setPosition(pt.x, 0.622, pt.z));
});
pitShade.count = pitBases.length;
pitShade.instanceMatrix.needsUpdate = true;
campus.add(pitShade);
const shoeShade = new THREE.InstancedMesh(groundDisc.geometry,groundDisc.material.clone(),walkingPeople.length);
shoeShade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
shoeShade.frustumCulled = false;
campus.add(shoeShade);
function updateGroundShadows(snow, dusk, isRainNow = false) {
  const rainMul = isRainNow ? 0.42 : 1.0;
  treeShade.material.opacity = (snow ? 0.28 : (0.76 - dusk * 0.30)) * rainMul;
  pitShade.material.opacity = (snow ? 0.22 : (0.58 - dusk * 0.22)) * rainMul;
  shoeShade.material.opacity = (snow ? 0.44 : (0.78 - dusk * 0.24)) * (isRainNow ? 0.52 : 1.0);
  BENCH_SHADOW_MAT.opacity = (snow ? 0.14 : (0.25 - dusk * 0.08)) * rainMul;
  VEHICLE_SHADOW_MAT.opacity = (snow ? 0.18 : (0.32 - dusk * 0.10)) * rainMul;
  if (typeof walkFootShadow !== 'undefined' && walkFootShadow?.material) {
    walkFootShadow.material.opacity = (snow ? 0.48 : 0.80) * (isRainNow ? 0.55 : 1.0);
  }
  let count=0;
  for (const {g} of walkingPeople) {
    if (g.parent !== campus || !g.visible || g.userData.customPose) continue;
    const {x,y,z}=g.position;
    if (y<.54 || y>.78) continue;
    const r=.58*g.scale.x;
    shoeShade.setMatrixAt(count++,shadowMatrix.makeScale(r,1,r*.76).setPosition(x,.625,z));
  }
  shoeShade.count=count;
  shoeShade.instanceMatrix.needsUpdate=true;
}

let _rafId = 0;
let _loopRunning = false;
function isCampusRenderNeeded() {
  return !document.hidden
    && Boolean($('#view-campus')?.classList.contains('active'))
    && !Boolean($('#lightbox')?.classList.contains('open'));
}
function stopRenderLoop() {
  if (_rafId) {
    cancelAnimationFrame(_rafId);
    _rafId = 0;
  }
  _loopRunning = false;
  campusAudio.update({ nowMs: performance.now(), weatherMode, simMin, isCampusActive: false });
}
function startRenderLoop() {
  if (_rafId || !isCampusRenderNeeded()) return;
  lastNow = performance.now();
  _loopRunning = true;
  _rafId = requestAnimationFrame(animate);
}
window.__yanwaiSyncRenderLoop = () => {
  if (isCampusRenderNeeded()) startRenderLoop();
  else stopRenderLoop();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopRenderLoop();
  else startRenderLoop();
});

function animate(now) {
  _rafId = 0;
  if (!isCampusRenderNeeded()) {
    _loopRunning = false;
    lastNow = now;
    campusAudio.stopMovement?.();
    campusAudio.update({ nowMs: now, weatherMode, simMin, simDay, isOldEra, isCampusActive: false });
    return;
  }
  _loopRunning = true;
  _rafId = requestAnimationFrame(animate);
  const rawDt = (now - lastNow) / 1000;
  const dt = Math.min(0.05, Math.max(0, rawDt)); lastNow = now;
  stepDynamicQuality(rawDt, now, false);
  if (interiorCtrl && interiorCtrl.isActive()) {
    interiorCtrl.update(dt, { walkKeys, walkJoy });
    const interiorId = interiorCtrl.activeId;
    campusAudio.update({
      nowMs: now, weatherMode, simMin, simDay, isOldEra,
      camX: camera.position.x, camZ: camera.position.z, camYaw: walkYaw,
      isCampusActive: true, interiorId,
    });
    if (campusAudio.syncPlane) {
      campusAudio.syncPlane({
        active: Boolean(planeSys?.active),
        progress: planeSys?.active ? (planeSys.t / Math.max(1, planeSys.dur)) : 0,
        x: planeSys?.g?.position?.x || 0,
        z: planeSys?.g?.position?.z || 0,
        camX: camera.position.x,
        camZ: camera.position.z,
        camYaw: walkYaw,
        indoor: true,
      });
    }
    if ($('#view-campus').classList.contains('active')) {
      renderer.render(interiorCtrl.getActiveScene(), camera);
    }
    return;
  }
  campusAudio.update({
    nowMs: now, weatherMode, simMin, simDay, isOldEra,
    camX: camera.position.x, camZ: camera.position.z,
    camYaw: walkOn ? walkYaw : Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z),
    isCampusActive: true, interiorId: null,
  });
  const dtSim = paused ? 0 : dt * speedMult;
  animMs += dtSim * 1000;
  const indoor = indoorAt(simMin);
  if (dtSim > 0) {
    // 周末空校时段自动轻快流过；周五/周日「那时候」片段内柔和放慢步调，确保进场看清行李箱与走向！
    const momentRate = memoryMoments ? memoryMoments.getSimRateOverride() : null;
    const isEmptyWeekend = simDay === 6 || (simDay === 7 && simMin < 840) || (simDay === 5 && simMin >= 1095);
    const isBoarderMove = (simDay === 5 && simMin >= 990 && simMin < 1090) || (simDay === 7 && simMin >= 840 && simMin < 1155);
    const inBreak = simDay <= 5 && !(simDay===5 && simMin>=990) && breakAt(simMin)!==undefined;
    const rate = momentRate !== null ? momentRate : inBreak ? .76 : (isEmptyWeekend ? 18.0 : (isBoarderMove ? 2.4 : (indoor ? 6.5 : 1.25)));
    simMin += dtSim * rate;
    if (simMin >= 1350) {
      simMin = 435;
      setDay(simDay + 1, false);
    }
  }
  const m = simMin;
  updateClockUI(m);

  // 周一～周五为上学日（周五 16:30 后放学无晚自习），周六全天与周日 14:00 前校园完全无人！
  const isWeekday = simDay <= 5;
  const isFriAfterSchool = simDay === 5 && m >= 990;
  const isFriEmptyNight = simDay === 5 && m >= 1090;
  const isSchoolActive = isWeekday && !isFriAfterSchool;
  const hasNightStudy = simDay <= 4 || simDay === 7; // 周一～周四 + 周日晚自习！

  // 电影感开屏：边镜头自动导览、边快速流畅过一遍「春樱 → 盛夏 → 秋叶 → 冬雪 → 雷雨」五态，完成后回归盛夏（周二则留雷雨）并继续导览！
  if (seasonShowcaseOn && tourOn && $('#view-campus').classList.contains('active')) {
    seasonShowcaseElapsed += dt;
    const step = Math.floor(seasonShowcaseElapsed / SHOWCASE_STEP_SEC);
    if (step >= SHOWCASE_SEQ.length) {
      seasonShowcaseOn = false;
      seasonShowcaseStep = -1;
      if (!weatherManual) setWeather(simDay === 2 ? 'rain' : 'sunny', false);
      updateTourBar();
    } else if (step !== seasonShowcaseStep) {
      seasonShowcaseStep = step;
      setWeather(SHOWCASE_SEQ[step], false);
      updateTourBar();
    }
  }

  const isRain = weatherMode === 'rain';
  const isBlossom = weatherMode === 'blossom';
  const isAutumn = weatherMode === 'autumn';
  const isSnow = weatherMode === 'snow';
  if (isRain) {
    if (!paused && now >= nextLightningAt) {
      lightningFlash = 1.0;
      lightningDouble = Math.random() > 0.45;
      buildBoltAt(-65 + Math.random() * 130, -90 + Math.random() * 65);
      lightningBolt.visible = true;
      setTimeout(playSoftThunder, 420);
      nextLightningAt = now + (8000 + Math.random() * 6500);
    }
    if (lightningFlash > 0) {
      lightningFlash = Math.max(0, lightningFlash - dt * 4.2);
      if (lightningDouble && lightningFlash < 0.35 && lightningFlash > 0.15) {
        lightningFlash = 0.78; lightningDouble = false;
      }
      lightningBolt.visible = lightningFlash > 0.42;
      boltMat.opacity = Math.min(1, lightningFlash * 1.4);
    } else {
      lightningBolt.visible = false;
    }
  } else {
    lightningBolt.visible = false; lightningFlash = 0;
  }

  // v90 统一四时段光色与单向日影体系（太阳、天空光晕、平行光阴影、路面树影严格共用同一标准化方向 sunDir）
  const lit = computeCampusLighting({
    simMin: m,
    weatherMode,
    isMobile: IS_MOBILE,
    qualityMode,
    camY: camera.position.y,
    lightningFlash,
  });
  const dusk = lit.dusk;
  const nightK = lit.nightK;
  const golden = lit.golden;
  const sunRelX = lit.sunRelX, sunRelY = lit.sunRelY, sunRelZ = lit.sunRelZ;
  window.__v90Lit = lit;

  scene.fog.near = lit.fogNear;
  scene.fog.far = lit.fogFar;
  scene.background.copy(lit.horizon);
  scene.fog.color.copy(lit.fogColor);

  if (!walkOn) {
    sunLight.target.position.set(0, 0, 0);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(sunRelX, sunRelY, sunRelZ);
  }

  skyUniforms.uZenith.value.copy(lit.zenith);
  skyUniforms.uHorizon.value.copy(lit.horizon);
  skyUniforms.uGround.value.copy(lit.horizon).multiplyScalar(0.86);
  skyUniforms.uSunDir.value.copy(lit.sunDir);
  skyUniforms.uSunCol.value.copy(lit.sunColor);
  skyUniforms.uSunPower.value = lit.sunPower;
  skyUniforms.uCloudAlpha.value = lit.cloudAlpha;
  skyUniforms.uCloudTint.value.copy(lit.cloudColor);
  skyUniforms.uTime.value = now * 0.001;
  skyDome.position.copy(camera.position);
  nightSkyGroup.position.copy(camera.position);

  const cloudy = isRain || isSnow;
  sunLight.color.copy(lit.sunColor);
  sunLight.intensity = lit.sunIntensity;
  sunLight.shadow.intensity = lit.shadowIntensity;
  hemiLight.color.copy(lit.hemiSky);
  hemiLight.groundColor.copy(lit.hemiGround);
  hemiLight.intensity = lit.hemiIntensity;
  fillLight.color.copy(lit.fillColor);
  fillLight.intensity = lit.fillIntensity;
  // 补光保持在太阳侧对向，强化冷暖暗部体积感且不产生双阴影冲突
  fillLight.position.set(-sunRelX * 0.55, 64, -sunRelZ * 0.65);
  renderer.toneMappingExposure = lit.exposure;
  if (typeof kinderGarden !== 'undefined' && kinderGarden) kinderGarden.setSnowVisible(isSnow);
  if ('environmentIntensity' in scene) scene.environmentIntensity = lit.envIntensity;

  // 梧桐道斑驳树影严格沿统一太阳方向投影（将世界太阳方向转入 campus 局部 XZ），静止不飘移、雨天开启低洼水渍微反光、晴天归零
  const sunLocalX = lit.sunDir.x * Math.cos(-0.14) - lit.sunDir.z * Math.sin(-0.14);
  const sunLocalZ = lit.sunDir.x * Math.sin(-0.14) + lit.sunDir.z * Math.cos(-0.14);
  const projScale = 4.6 / Math.max(0.28, lit.sunDir.y);
  const sunPatchStr = cloudy ? 0 : (1 - dusk) * (isAutumn ? 0.78 : 1.0);
  avenueDay.state.set(
    -sunLocalX * projScale,
    sunPatchStr,
    Math.max(dusk * 1.15, isRain ? 0.25 : 0),
    paused ? 0 : animMs * 0.0007
  );
  avenueDay.env.set(
    -sunLocalZ * projScale,
    isRain ? 1.0 : 0.0,
    golden,
    cloudy ? 1.0 : 0.0
  );
  avenueDay.skyCol.copy(lit.horizon);
  if (realismV94) realismV94.update({ nowSec: now * 0.001, weatherMode, nightK: dusk });
  if (atmosphereV98) {
    atmosphereV98.update({
      nowSec: now * 0.001,
      dt,
      weatherMode,
      simMin: m,
      lit,
      camY: camera.position.y,
      qualityMode,
      reducedMotion: document.body.classList.contains('reduce-motion'),
    });
  }
  if (dtSim > 0) {
    if (waterBumpTex) {
      waterBumpTex.offset.x = (waterBumpTex.offset.x + dt * 0.045) % 1;
      waterBumpTex.offset.y = (waterBumpTex.offset.y + dt * 0.032) % 1;
    }
    waterSharedTime.value += dt;
  }
  for (let i = 0; i < waterReflectMats.length; i++) {
    const u = waterReflectMats[i].uniforms;
    u.uFogCol.value.copy(scene.fog.color);
    u.uFogNear.value = scene.fog.near;
    u.uFogFar.value = scene.fog.far;
  }

  // 夜晚明月与分级闪烁星空（盛夏/春樱/秋叶 18:55 后渐显，冬雪夜留云间淡月晕，雷雨夜云蔽星月）
  const starVis = (isRain || isSnow) ? 0 : clamp01((m - 1140) / 48);
  const twinkle = 0.86 + 0.14 * Math.sin(now * 0.0024);
  starMat.opacity = starVis * 0.78 * twinkle;
  starBrightMat.opacity = starVis * 0.94 * (0.82 + 0.18 * Math.cos(now * 0.0033));
  const moonAppear = clamp01((m - 1125) / 45);
  moonDiscMat.opacity = isRain ? 0 : (isSnow ? moonAppear * 0.28 : moonAppear * 0.96);
  moonHaloMat.opacity = isRain ? 0 : (isSnow ? moonAppear * 0.24 : moonAppear * 0.72);
  moonDisc.visible = moonDiscMat.opacity > 0.01;
  moonHalo.visible = moonHaloMat.opacity > 0.01;
  const lampPow = Math.max(dusk * 2.5, isRain ? 0.7 : 0);
  lampMats.forEach((lm) => { lm.emissiveIntensity = Math.max(lampPow, lm.userData?.minEmissive || 0); });
  if (v56Surroundings) v56Surroundings.updateNight(lampPow);
  if (sunkenReadersGroup) {
    // 阶梯阅读同学：周六空校、雷雨天、深夜(>=21:30)自动室内避雨/回寝室，其余白天与黄昏惬意读书
    sunkenReadersGroup.visible = !isRain && simDay !== 6 && m >= 450 && m <= 1290;
  }
  const lampBreath = 0.93 + 0.07 * Math.sin(now * 0.0022);
  const haloOp = Math.max(dusk * 0.40 * lampBreath, isRain ? 0.19 : 0);
  lampHalos.forEach((hm) => { hm.opacity = haloOp; });
  lampLights.forEach((pl) => { pl.intensity = Math.max(dusk * 18, isRain ? 4.5 : 0); });

  // 水面飘浮落叶/花瓣轻荡 + 雷雨大风摇树 + 36 扇活页窗扇大风砰砰一开一关震动！
  {
    const secT = now * 0.001;
    if (!paused) {
      for (let i = 0; i < waterFloaters.length; i++) {
        const wf = waterFloaters[i];
        if (!wf.mesh.visible) continue;
        wf.mesh.position.x = wf.bx + Math.sin(secT * 0.65 + wf.phase) * 0.24;
        wf.mesh.position.z = wf.bz + Math.cos(secT * 0.52 + wf.phase) * 0.22;
        wf.mesh.rotation.y += dt * 0.22;
      }
    }
    const windGust = isRain ? (0.65 + 0.35 * Math.sin(secT * 2.8) * Math.cos(secT * 1.3)) : 0.14;
    const swayAmp = isRain ? 0.082 * windGust : (isSnow ? 0.018 : 0.012);
    for (let i = 0; i < swayTrees.length; i++) {
      const st = swayTrees[i];
      const w = Math.sin(secT * (isRain ? 3.8 : 1.35) + st.phase) * swayAmp * st.amp;
      st.g.rotation.z = w + (isRain ? 0.032 : 0);
      st.g.rotation.x = Math.cos(secT * (isRain ? 3.1 : 1.05) + st.phase) * swayAmp * 0.55 * st.amp;
    }
    for (let i = 0; i < openWindows.length; i++) {
      const ow = openWindows[i];
      let ang;
      if (isSnow) {
        ang = ow.keepWinterCrack ? 0.16 : 0.02;
      } else if (isRain) {
        // 雷雨大风：窗扇在室外 6°~80° 之间被狂风呼呼猛吹向外推开又砰砰拍回框边抖动，绝不穿墙！
        const wave = 0.5 + 0.5 * Math.sin(secT * ow.gustSpeed + ow.phase);
        const jitter = Math.sin(secT * 21.0 + ow.phase) * 0.08 * (wave < 0.25 ? 1.0 : 0.22);
        ang = Math.max(0.08, 0.14 + wave * 1.24 + jitter);
      } else {
        ang = ow.restAngle + Math.sin(secT * 1.35 + ow.phase) * 0.04;
      }
      ow.piv.rotation.y = ow.openDir * ang;
    }
  }

  // 天空飞鸟群盘旋振翅动画（雷雨天与深夜自动归巢，晴/春/秋全队欢飞，冬雪保留 5 只）
  {
    const secT = now * 0.001;
    const hideAllBirds = isRain || nightK > 0.55;
    for (let i = 0; i < skyBirds.length; i++) {
      const b = skyBirds[i];
      const vis = !hideAllBirds && (!isSnow || b.winterKeep);
      b.g.visible = vis;
      if (!vis) continue;
      if (!paused) b.angle += b.speed * dt;
      const a = b.angle;
      const x = b.cx + Math.cos(a) * b.rx;
      const z = b.cz + Math.sin(a) * b.rz;
      const y = b.baseY + Math.sin(a * 2.0 + b.flapPhase) * 2.4;
      const vx = -Math.sin(a) * b.rx * b.speed;
      const vz =  Math.cos(a) * b.rz * b.speed;
      b.g.position.set(x, y, z);
      b.g.rotation.y = Math.atan2(vx, vz);
      // 模拟真实鸟类“扇几下翅 → 短暂滑翔”的柔和节拍
      const glideMod = Math.sin(secT * 0.72 + b.flapPhase) > -0.25 ? 1.0 : 0.12;
      const flap = Math.sin(secT * b.flapSpeed + b.flapPhase) * 0.58 * glideMod;
      b.lw.rotation.z = flap;
      b.rw.rotation.z = -flap;
    }
  }

  // 双流机场航道民航客机定期划过盐外上空（附尾迹与夜间频闪航行灯！）
  {
    if (!planeSys.active) {
      if (!paused) {
        planeSys.cooldown -= dt;
        if (planeSys.cooldown <= 0) planeSys.spawn(0);
      }
    } else {
      if (!paused) planeSys.t += dt;
      const u = planeSys.t / planeSys.dur;
      if (u >= 1) {
        planeSys.active = false;
        planeSys.g.visible = false;
        planeSys.cooldown = 24 + Math.random() * 12;
      } else {
        const rt = planeSys.routes[planeSys.routeIdx];
        planeSys.g.position.lerpVectors(rt.from, rt.to, u);
        const dx = rt.to.x - rt.from.x, dy = rt.to.y - rt.from.y, dz = rt.to.z - rt.from.z;
        const horiz = Math.hypot(dx, dz);
        planeSys.g.rotation.set(-Math.atan2(dy, horiz), Math.atan2(dx, dz), 0, 'YXZ');
        const edgeFade = Math.min(1, u * 7, (1 - u) * 7);
        planeSys.trailMat.opacity = (isRain ? 0.16 : (nightK > 0.5 ? 0.22 : 0.54)) * edgeFade;
        planeSys.trailMat.color.setHex(golden > 0.25 ? 0xFFE2BD : (nightK > 0.5 ? 0x9FB6D6 : 0xFFFFFF));
        const navVis = dusk > 0.18 || isRain;
        planeSys.navRed.visible = navVis;
        planeSys.navGrn.visible = navVis;
        planeSys.strobe.visible = navVis && ((now % 1100) < 120);
      }
    }
    if (campusAudio && typeof campusAudio.syncPlane === 'function') {
      const pCamYaw = walkOn ? walkYaw : Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z);
      campusAudio.syncPlane({
        active: Boolean(planeSys.active),
        progress: planeSys.active ? (planeSys.t / Math.max(1, planeSys.dur)) : 0,
        x: planeSys.g.position.x,
        z: planeSys.g.position.z,
        camX: camera.position.x,
        camZ: camera.position.z,
        camYaw: pCamYaw,
        indoor: false,
      });
    }
  }
  carHeadMats.forEach((cm) => { cm.emissiveIntensity = Math.max(dusk * 3.0, isRain ? 1.4 : 0); });
  carTailMats.forEach((cm) => { cm.emissiveIntensity = Math.max(dusk * 2.8, isRain ? 1.2 : 0); });
  const busGlow = (hasNightStudy && m < 1335) ? Math.max(dusk * 2.6, isRain ? 1.1 : 0) : 0; // 周五/周六夜晚校车全暗
  busLightMats.forEach((bm) => { bm.emissiveIntensity = busGlow; });
  // v92 教学楼 22:00 后分批逐栋熄灯（22:00–22:18 按楼栋错峰熄灭，22:15–22:25 宿舍再逐格熄灯）
  let litTeachCount = 0;
  teachingWinMats.forEach((tm, idx) => {
    const offMin = 1320 + Math.round((idx / Math.max(1, teachingWinMats.length - 1)) * 18);
    const lit = hasNightStudy && m >= 1115 && m < offMin;
    if (lit) litTeachCount++;
    tm.emissiveIntensity = lit ? dusk * 1.4 : (isRain && isSchoolActive && m < 1320 ? 0.38 : 0);
  });
  const teachGlow = litTeachCount > 0
    ? (litTeachCount / Math.max(1, teachingWinMats.length)) * dusk * 1.4
    : (isRain && isSchoolActive && m < 1320 ? 0.38 : 0);
  dormWinMats.forEach((dm, i) => {
    const offMin = 1335 + (i / Math.max(1, dormWinMats.length)) * 10; // 周一～周四与周日 22:15–22:25 宿舍逐格熄灯；周五/周六全暗空寝！
    dm.emissiveIntensity = (hasNightStudy && m >= 1115 && m < offMin) ? dusk * 1.5 : 0;
  });

  // 微风斜雨丝动画（雨天激活，风速斜吹，廊下避雨少雨，低画质自动减半粒子，暂停时定格）
  rainLines.visible = isRain;
  const activeRainCount = qualityMode === 'low' ? Math.floor(RAIN_COUNT * 0.45) : RAIN_COUNT;
  rainGeo.setDrawRange(0, activeRainCount * 2);
  if (isRain && dtSim > 0) {
    const pos = rainGeo.attributes.position.array;
    const stepDt = Math.min(0.08, dtSim);
    for (let i = 0; i < activeRainCount; i++) {
      const s = rainSeeds[i];
      s.x += 12.5 * stepDt;
      s.y -= s.sp * stepDt;
      s.z += 6.0 * stepDt;
      // 廊下与架空层避雨：落入有顶棚走廊（corridorZone）且低于棚顶 4.4m 的雨丝及时回收，营造真实「廊下少雨」
      const underShelter = s.y < 4.5 && corridorZone(s.x, s.z);
      if (s.y < 0.5 || underShelter || s.x > 84 || s.z > 152) {
        s.x = -82 + ((i * 37) % 160);
        s.y = 48 + (i % 12);
        s.z = -95 + ((i * 53) % 240);
      }
      const b = i * 6;
      pos[b] = s.x; pos[b + 1] = s.y; pos[b + 2] = s.z;
      pos[b + 3] = s.x + 0.72; pos[b + 4] = s.y - 2.4; pos[b + 5] = s.z + 0.35;
    }
    rainGeo.attributes.position.needsUpdate = true;
    rainMat.opacity = dusk > 0.4 ? 0.38 : 0.60;
  }
  if (isBlossom) {
    const secT = now * 0.001;
    for (let i = 0; i < PETAL_COUNT; i++) {
      const p = petalData[i];
      p.x += (p.vx + Math.sin(secT * 1.1 + p.phase) * 1.9) * dt;
      p.y -= p.vy * dt;
      p.z += (p.vz + Math.cos(secT * 0.9 + p.phase) * 1.5) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.8 * dt; p.rz += p.spin * 0.6 * dt;
      if (p.y < 1.2 || p.x > 82) {
        p.x = -76 + Math.random() * 144;
        p.y = 58 + Math.random() * 18;
        p.z = -95 + Math.random() * 238;
      }
      petalDummy.position.set(p.x, p.y, p.z);
      petalDummy.rotation.set(p.rx, p.ry, p.rz);
      petalDummy.scale.setScalar(p.scale);
      petalDummy.updateMatrix();
      petalMesh.setMatrixAt(i, petalDummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;
  } else if (isAutumn) {
    const secT = now * 0.001;
    for (let i = 0; i < LEAF_COUNT; i++) {
      const p = leafData[i];
      p.x += (p.vx + Math.sin(secT * 0.95 + p.phase) * 2.1) * dt;
      p.y -= p.vy * dt;
      p.z += (p.vz + Math.cos(secT * 0.85 + p.phase) * 1.6) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.9 * dt; p.rz += p.spin * 0.7 * dt;
      if (p.y < 1.0 || p.x > 82) {
        p.x = -76 + Math.random() * 144;
        p.y = 58 + Math.random() * 18;
        p.z = -95 + Math.random() * 238;
      }
      leafDummy.position.set(p.x, p.y, p.z);
      leafDummy.rotation.set(p.rx, p.ry, p.rz);
      leafDummy.scale.setScalar(p.scale);
      leafDummy.updateMatrix();
      leafMesh.setMatrixAt(i, leafDummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  } else if (isSnow) {
    const secT = now * 0.001;
    const activeSnowCount = qualityMode === 'low' ? Math.floor(SNOW_COUNT * 0.45) : SNOW_COUNT;
    snowFlakeMesh.count = activeSnowCount;
    for (let i = 0; i < activeSnowCount; i++) {
      const p = snowData[i];
      p.x += (p.vx + Math.sin(secT * 0.85 + p.phase) * 1.4) * dt;
      p.y -= p.vy * dt;
      p.z += (p.vz + Math.cos(secT * 0.75 + p.phase) * 1.2) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
      const underShelter = p.y < 4.5 && corridorZone(p.x, p.z);
      if (p.y < 1.0 || underShelter || p.x > 84) {
        p.x = -78 + Math.random() * 150;
        p.y = 62 + Math.random() * 18;
        p.z = -98 + Math.random() * 246;
      }
      snowDummy.position.set(p.x, p.y, p.z);
      snowDummy.rotation.set(p.rx, p.ry, p.rz);
      snowDummy.scale.setScalar(p.scale);
      snowDummy.updateMatrix();
      snowFlakeMesh.setMatrixAt(i, snowDummy.matrix);
    }
    snowFlakeMesh.instanceMatrix.needsUpdate = true;
  }

  // 全校清晨升国旗仪式（仅周一～周五晴天上学日！雨天取消露天升旗改为室内，旗帜随强风猎猎大幅飘动！）
  // 室外大升旗：仅周一～周五晴好天气（雷雨或大雪天取消操场集合，改室内升旗！）
  const isBadWeather = isRain || isSnow;
  const isFlagPhase = isWeekday && !isBadWeather && m >= 451 && m < 472.5;
  const isFlagStanding = isWeekday && !isRain && m >= 455.5 && m < 467.0;
  const flagUp = isWeekday && m >= 452 && m < (simDay === 5 ? 1085 : 1110);
  flagRed.visible = flagUp; flagSchool.visible = flagUp;
  if (flagGate) flagGate.visible = isWeekday && m >= 435 && m < (simDay === 5 ? 1085 : 1110);
  const windFreq = isRain ? 185 : 380, windAmp = isRain ? 0.34 : 0.16;
  if (flagUp) {
    const rk = clamp01((m - 455.5) / 9.5);
    flagRed.position.y = 3.0 + rk * 7.5; flagSchool.position.y = 2.8 + rk * 7.4;
    flagRed.rotation.y = -Math.PI / 2 + Math.sin(animMs / windFreq) * (windAmp * 0.45);
    flagSchool.rotation.y = -Math.PI / 2 + Math.sin(animMs / (windFreq + 25) + 1) * (windAmp * 0.42);
  }
  if (flagGate && flagGate.visible) {
    const grk = clamp01((m - 435) / 10);
    flagGate.position.y = 6.2 + grk * 6.4; flagGate.rotation.y = Math.sin(animMs / windFreq) * (windAmp * 0.45);
  }
  updateWaveFlags(now * 0.001, isRain);

  // 动态接送学生上下学的「通勤黄校车」：经校门右侧通道进出、停靠门右第 1 校车泊位 [31.6, 115.6]，零碰撞！
  const busMorning = isWeekday && m >= 435 && m < 455;
  const busEvening = simDay <= 4 && m >= 1080 && m < 1115;
  const busFriDismiss = simDay === 5 && m >= 995 && m < 1075;
  const busSunReturn = simDay === 7 && m >= 910 && m < 1050;
  shuttleBus.visible = busMorning || busEvening || busFriDismiss || busSunReturn;
  let shuttleCrossingGate = false;
  if (shuttleBus.visible) {
    let sp = { x: 31.6, z: 115.6, yaw: Math.PI / 2 };
    if (busMorning) {
      if (m < 441) { sp = samplePath(SHUTTLE_META_IN, (m - 435) / 6); shuttleCrossingGate = m < 439.5; }
      else if (m < 449) { sp = { x: 31.6, z: 115.6, yaw: Math.PI / 2 }; }
      else { sp = samplePath(SHUTTLE_META_OUT, (m - 449) / 6); shuttleCrossingGate = m > 450.2; }
    } else if (busFriDismiss) {
      if (m < 1005) { sp = samplePath(SHUTTLE_META_IN, (m - 995) / 10); shuttleCrossingGate = m < 1003; }
      else if (m < 1063) { sp = { x: 31.6, z: 115.6, yaw: Math.PI / 2 }; }
      else { sp = samplePath(SHUTTLE_META_OUT, (m - 1063) / 12); shuttleCrossingGate = m > 1065; }
    } else if (busSunReturn) {
      if (m < 922) { sp = samplePath(SHUTTLE_META_IN, (m - 910) / 12); shuttleCrossingGate = m < 920; }
      else if (m < 1038) { sp = { x: 31.6, z: 115.6, yaw: Math.PI / 2 }; }
      else { sp = samplePath(SHUTTLE_META_OUT, (m - 1038) / 12); shuttleCrossingGate = m > 1040; }
    } else {
      if (m < 1088) { sp = samplePath(SHUTTLE_META_IN, (m - 1080) / 8); shuttleCrossingGate = m < 1086; }
      else if (m < 1105) { sp = { x: 31.6, z: 115.6, yaw: Math.PI / 2 }; }
      else { sp = samplePath(SHUTTLE_META_OUT, (m - 1105) / 10); shuttleCrossingGate = m > 1107; }
    }
    shuttleBus.position.set(sp.x, 0.55, sp.z); shuttleBus.rotation.y = sp.yaw;
    const sGlow = (busEvening || dusk > 0.2) ? Math.max(1.2, dusk * 2.8) : 0.45;
    shuttleHM.emissiveIntensity = sGlow; shuttleTM.emissiveIntensity = sGlow * 0.9;
  }

  // 实时登记当前活跃车辆（供人车安全礼让与漫步玩家防穿车！）
  activeVehicles.length = 0;
  if (shuttleBus.visible) {
    activeVehicles.push({ x: shuttleBus.position.x, z: shuttleBus.position.z, r: 3.1, dirX: Math.cos(shuttleBus.rotation.y), dirZ: -Math.sin(shuttleBus.rotation.y), obj: shuttleBus });
  }
  if (kinderBus.visible) {
    activeVehicles.push({ x: kinderBus.position.x, z: kinderBus.position.z, r: 2.8, dirX: Math.cos(kinderBus.rotation.y), dirZ: -Math.sin(kinderBus.rotation.y), obj: kinderBus });
  }
  // 2 辆静态停放黄校车同样加入碰撞防穿模
  activeVehicles.push({ x: 35.8, z: 115.6, r: 2.4, dirX: 0, dirZ: -1 }, { x: 39.6, z: 115.6, r: 2.4, dirX: 0, dirZ: -1 });

  // 校门口 2 位安保大叔全天候值守 + 自动起落道闸随校车进出平滑抬杆！
  {
    const gateRush = (isWeekday && m >= 435 && m < 505) || (simDay <= 4 && m >= 1075 && m < 1125) || (simDay === 5 && m >= 988 && m < 1090) || (simDay === 7 && m >= 840 && m < 1140);
    const kbCrossingGate = isOldEra && isWeekday && ((m >= 456 && m < 462) || (m >= 498 && m < 504) || (m >= (simDay === 5 ? 1005 : 1076) && m < (simDay === 5 ? 1011 : 1082)) || (m >= (simDay === 5 ? 1041 : 1112) && m < (simDay === 5 ? 1047 : 1118)));
    const wantGateOpen = shuttleCrossingGate || kbCrossingGate;
    const targetBarAngle = wantGateOpen ? -1.36 : 0;
    gateBarPivots.forEach((p) => { p.rotation.z += (targetBarAngle - p.rotation.z) * Math.min(1, dt * 5.0 + 0.08); });
    // 1号保安：常驻右门卫室前外侧安全身位（远离道闸箱体与门房墙，老/新校门双年代均完整露出！）
    gateGuardMain.visible = true;
    gateGuardMain.position.set(30.4, 0.58 + (gateRush ? Math.abs(Math.sin(animMs / 340)) * 0.04 : 0), 127.8);
    gateGuardMain.rotation.y = 0.22 + (gateRush ? Math.sin(animMs / 900) * 0.35 : 0);
    // 2号保安：高峰期站于右门通道前侧护学疏导，平时在校门左岗亭前小幅巡视
    gateGuardPatrol.visible = true;
    if (gateRush) {
      gateGuardPatrol.position.set(23.8, 0.58 + Math.abs(Math.sin(animMs / 360 + 1.2)) * 0.04, 128.8);
      gateGuardPatrol.rotation.y = 0.32 + Math.sin(animMs / 820) * 0.38;
    } else {
      const px = 11.4 + Math.sin(animMs / 3800) * 1.4;
      gateGuardPatrol.position.set(px, 0.58 + Math.abs(Math.sin(animMs / 240)) * 0.03, 129.8);
      gateGuardPatrol.rotation.y = Math.cos(animMs / 3800) >= 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  // 周五下午 16:30–18:05 接娃私家车队 + 周日下午 14:00–19:00 家长送娃私家车队（门外停靠亮双闪 + 动态进出循环接送！）
  {
    const friPickup = simDay === 5 && m >= 990 && m < 1085;
    const sunDrop = simDay === 7 && m >= 840 && m < 1140;
    const hazOn = Math.sin(animMs / 210) > 0;
    const hazVal = (friPickup || sunDrop) && hazOn ? 2.6 : 0;
    parentHazardMats.forEach((hz) => { hz.emissiveIntensity = hazVal; });
    parentParkedCars.forEach((pc, idx) => {
      if (friPickup) {
        pc.g.visible = true;
      } else if (sunDrop) {
        // 周日下午分波次陆续来停靠送娃，呈现零散但源源不断的家长送学生返校感！
        const wave = Math.floor((m - 840) / 55) % 2;
        pc.g.visible = pc.sunGroup === wave || idx === 0 || idx === 3;
      } else {
        pc.g.visible = false;
      }
      if (pc.g.visible) {
        const gGlow = Math.max(0.5, dusk * 2.4);
        pc.hm.emissiveIntensity = gGlow; pc.tm.emissiveIntensity = gGlow;
      }
    });
    parentMovingCars.forEach((mc, idx) => {
      const active = friPickup || (sunDrop && idx < 3);
      mc.g.visible = active;
      if (!active) return;
      // 独立推进进度并带「礼让过路行人自动刹车」机制：过校门正中口如前方 4.5m 有拖箱/放学学生或漫步玩家则刹停礼让并亮红刹车灯！
      if (mc.curU === undefined) mc.curU = mc.phase;
      const calcX = (uVal) => {
        if (uVal < 0.34) return -52 + (mc.stopX + 52) * smoothStep(uVal / 0.34);
        if (uVal < 0.64) return mc.stopX;
        return mc.stopX + (56 - mc.stopX) * smoothStep((uVal - 0.64) / 0.36);
      };
      const curX = calcX(mc.curU);
      const isMovingSeg = mc.curU < 0.33 || mc.curU > 0.65;
      // 转成 campus 坐标检查正前方有无过马路行人（parentDropG 位于 (20, 0.55, 131.8), ry=0.22）
      const cosR = Math.cos(0.22), sinR = Math.sin(0.22);
      const carZ = mc.z + 0.6;
      const wx = 20 + curX * cosR + carZ * sinR;
      const wz = 131.8 - curX * sinR + carZ * cosR;
      let yielding = false;
      if (isMovingSeg && Math.abs(curX) < 16) {
        const aheadX = wx + cosR * 3.6, aheadZ = wz - sinR * 3.6;
        if (walkOn && Math.hypot(walkPos.x - aheadX, walkPos.z - aheadZ) < 3.4) yielding = true;
        if (!yielding && heroine.visible && Math.hypot(heroine.position.x - aheadX, heroine.position.z - aheadZ) < 3.2) yielding = true;
        if (!yielding) {
          for (let bi = 0; bi < boarders.length; bi++) {
            const b = boarders[bi];
            if (b.g.visible && Math.hypot(b.g.position.x - aheadX, b.g.position.z - aheadZ) < 3.2) { yielding = true; break; }
          }
        }
      }
      if (!paused && !yielding) mc.curU = (mc.curU + dt / mc.dur) % 1;
      const cx = calcX(mc.curU);
      mc.g.position.set(cx, 0, carZ);
      mc.hz.emissiveIntensity = (mc.curU >= 0.30 && mc.curU <= 0.68 && hazOn) ? 2.8 : 0;
      const mGlow = Math.max(0.6, dusk * 2.5);
      mc.hm.emissiveIntensity = mGlow;
      mc.tm.emissiveIntensity = yielding ? 3.2 : mGlow; // 礼让刹停时亮起醒目红刹车尾灯！
      activeVehicles.push({
        x: 20 + cx * cosR + carZ * sinR,
        z: 131.8 - cx * sinR + carZ * cosR,
        r: 2.3, dirX: cosR, dirZ: -sinR,
      });
    });
    parentWaiters.forEach((pw) => {
      pw.g.visible = friPickup || (sunDrop && pw.idx % 2 === 0);
      if (pw.g.visible) pw.g.position.y = Math.abs(Math.sin(animMs / 420 + pw.idx)) * 0.05;
    });
  }

  // 校门右侧「教职工停车场」按真实时间表动态上下班进出变车（早班陆续驶入、午休外出又返校、晚自习留守、周末空场仅留值班车！）
  staffParkingCars.forEach((sc) => {
    if (!sc.days.includes(simDay)) { sc.g.visible = false; return; }
    let activeWin = null;
    const wins = (simDay === 7 && sc.sunWins) ? sc.sunWins : sc.wins;
    for (const [s0, rawE] of wins) {
      const e0 = (simDay === 5 && sc.friEnd) ? Math.min(rawE, sc.friEnd) : rawE;
      if (m >= s0 - 6 && m <= e0 + 6) { activeWin = [s0, e0]; break; }
    }
    if (!activeWin) { sc.g.visible = false; return; }
    sc.g.visible = true;
    const [s0, e0] = activeWin;
    let px = sc.cx, pz = sc.cz, moving = false;
    if (s0 > 440 && m < s0) {
      // 上班缓缓沿入口通道驶入停稳车位
      const k = smoothStep(clamp01((m - (s0 - 6)) / 6));
      px = sc.cx - (1 - k) * 4.8;
      pz = sc.cz + (1 - k) * 9.5;
      moving = true;
    } else if (e0 < 1345 && m > e0) {
      // 下班或午休外出缓缓倒出驶离停车场
      const k = smoothStep(clamp01((m - e0) / 6));
      px = sc.cx - k * 4.8;
      pz = sc.cz + k * 9.5;
      moving = true;
    }
    sc.g.position.set(px, 0, pz);
    const glow = moving ? Math.max(1.4, dusk * 2.8) : (dusk > 0.5 && m < 1335 ? 0.25 : 0);
    sc.hm.emissiveIntensity = glow;
    sc.tm.emissiveIntensity = moving ? glow : 0;
  });

  // 昔日美乐幼儿园专属「幼儿园接送小黄校车」（仅周一～周五！周五提前于 16:45–17:30 接小萌娃放学，周末停运！）
  const kbMorning = isOldEra && isWeekday && m >= 456 && m < 504;
  const kbEvStart = simDay === 5 ? 1005 : 1076;
  const kbEvening = isOldEra && isWeekday && m >= kbEvStart && m < kbEvStart + 42;
  kinderBus.visible = kbMorning || kbEvening;
  if (kinderBus.visible) {
    let sp;
    if (kbMorning) {
      if (m < 468) sp = samplePath(KINDER_META_IN, (m - 456) / 12);
      else if (m < 488) sp = { x: 12.2, z: -58.8, yaw: Math.PI, segIdx: -1, segK: 0 };
      else {
        sp = samplePath(KINDER_META_OUT, (m - 488) / 16);
        if (sp.segIdx === 0) sp.yaw = -Math.PI + smoothStep(clamp01((sp.segK - 0.55) / 0.45)) * (Math.PI / 2);
      }
    } else {
      const dm = m - kbEvStart;
      if (dm < 12) sp = samplePath(KINDER_META_IN, dm / 12);
      else if (dm < 28) sp = { x: 12.2, z: -58.8, yaw: Math.PI, segIdx: -1, segK: 0 };
      else {
        sp = samplePath(KINDER_META_OUT, (dm - 28) / 14);
        if (sp.segIdx === 0) sp.yaw = -Math.PI + smoothStep(clamp01((sp.segK - 0.55) / 0.45)) * (Math.PI / 2);
      }
    }
    kinderBus.position.set(sp.x, 0.55, sp.z);
    kinderBus.rotation.y = sp.yaw;
    const kbGlow = kbEvening ? Math.max(1.3, dusk * 2.8) : 0.45;
    kinderBusObj.hm.emissiveIntensity = kbGlow;
    kinderBusObj.tm.emissiveIntensity = kbGlow * 0.9;
    kinderBusObj.beaconMat.emissiveIntensity = 0.5 + Math.abs(Math.sin(animMs / 240)) * 1.4;
  }

  // 美乐幼儿园 8 名小萌娃与 2 名幼师（周一～周五早晚校车接送 + 上下午晴天由 2 名幼师一前一后带领排两列纵队走到 300 米操场阳光草坪围圈简单玩耍一会儿，再整队走回幼儿园！）
  {
    const kMorningDrop = isOldEra && isWeekday && m >= 468 && m < 487;
    const kBoardStart = kbEvStart + 12;
    const kEveningBoard = isOldEra && isWeekday && m >= kBoardStart && m < kBoardStart + 16;
    const kOutingWin = (isOldEra && isSchoolActive && !isBadWeather)
      ? (m >= 575 && m < 608 ? [575, 608] : (m >= 895 && m < 922 ? [895, 922] : null))
      : null;
    if (kMorningDrop) {
      kinderTeacher.visible = true; kinderTeacher2.visible = false;
      const tk = m < 471 ? smoothStep((m - 468) / 3) : (m > 484 ? 1 - smoothStep((m - 484) / 3) : 1);
      kinderTeacher.position.set(6.0 + 3.4 * tk, 0.58, -62.0 + 1.4 * tk);
      kinderTeacher.rotation.y = m > 484 ? Math.PI : 1.05;
      kinderKids.forEach((kk, i) => {
        const t0 = 469.0 + i * 1.45, t1 = t0 + 4.4;
        kk.bag.visible = true;
        if (m < t0 || m >= t1) { kk.g.visible = false; return; }
        kk.g.visible = true;
        const k = smoothStep((m - t0) / (t1 - t0));
        kk.g.position.set(11.0 - 5.0 * k, 0.58 + Math.abs(Math.sin(animMs / 120 + kk.phase)) * 0.08, -60.2 - 1.8 * k);
        kk.g.rotation.y = Math.atan2(-5.0, -1.8);
      });
    } else if (kEveningBoard) {
      const bm = m - kBoardStart;
      kinderTeacher.visible = true; kinderTeacher2.visible = false;
      const tk = bm < 2 ? smoothStep(bm / 2) : (bm > 13.5 ? 1 - smoothStep((bm - 13.5) / 2.5) : 1);
      kinderTeacher.position.set(6.0 + 3.4 * tk, 0.58, -62.0 + 1.4 * tk);
      kinderTeacher.rotation.y = bm > 13.5 ? Math.PI : 1.05;
      kinderKids.forEach((kk, i) => {
        const t0 = 0.8 + i * 1.2, t1 = t0 + 4.0;
        kk.bag.visible = true;
        if (bm < t0 || bm >= t1) { kk.g.visible = false; return; }
        kk.g.visible = true;
        const k = smoothStep((bm - t0) / (t1 - t0));
        kk.g.position.set(6.0 + 5.0 * k, 0.58 + Math.abs(Math.sin(animMs / 120 + kk.phase)) * 0.08, -62.0 + 1.8 * k);
        kk.g.rotation.y = Math.atan2(5.0, 1.8);
      });
    } else if (kOutingWin) {
      const [ws, we] = kOutingWin;
      const walkDur = 4.5;
      const playStart = ws + walkDur, playEnd = we - walkDur;
      const placeInLine = (meta, uRaw, laneOff, grp, bobRate = 135) => {
        if (uRaw <= 0 || uRaw >= 1) { grp.visible = false; return; }
        grp.visible = true;
        const sp = samplePath(meta, uRaw);
        const pyaw = sp.yaw + Math.PI / 2;
        grp.position.set(sp.x + Math.cos(pyaw) * laneOff, 0.62 + Math.abs(Math.sin(animMs / bobRate + laneOff * 3)) * 0.07, sp.z - Math.sin(pyaw) * laneOff);
        grp.rotation.y = pyaw;
      };
      if (m < playStart) {
        const baseU = (m - ws) / walkDur;
        placeInLine(KINDER_OUTING_OUT, Math.min(0.995, baseU * 1.06), 0, kinderTeacher, 165);
        placeInLine(KINDER_OUTING_OUT, Math.max(0.005, baseU - 0.14), 0, kinderTeacher2, 165);
        kinderKids.forEach((kk, i) => {
          kk.bag.visible = false;
          const row = Math.floor(i / 2), side = (i % 2 === 0 ? -0.58 : 0.58);
          const ku = baseU - 0.032 * (row + 1);
          placeInLine(KINDER_OUTING_OUT, ku, side, kk.g, 118);
        });
      } else if (m < playEnd) {
        kinderTeacher.visible = true; kinderTeacher2.visible = true;
        kinderTeacher.position.set(3.4, 0.64 + Math.abs(Math.sin(animMs / 320)) * 0.05, -48.5);
        kinderTeacher.rotation.y = Math.PI / 2;
        kinderTeacher2.position.set(11.0, 0.64 + Math.abs(Math.sin(animMs / 320 + 1.5)) * 0.05, -48.5);
        kinderTeacher2.rotation.y = -Math.PI / 2;
        kinderKids.forEach((kk, i) => {
          kk.bag.visible = false;
          kk.g.visible = true;
          const a = (i / kinderKids.length) * Math.PI * 2 + animMs / 1650;
          const rad = 2.45 + Math.sin(animMs / 950 + i) * 0.22;
          kk.g.position.set(7.2 + Math.cos(a) * rad, 0.66 + Math.abs(Math.sin(animMs / 155 + kk.phase)) * 0.11, -48.5 + Math.sin(a) * rad);
          kk.g.rotation.y = -a + Math.PI;
        });
      } else {
        const baseU = (m - playEnd) / walkDur;
        placeInLine(KINDER_OUTING_BACK, Math.min(0.995, baseU * 1.06), 0, kinderTeacher, 165);
        placeInLine(KINDER_OUTING_BACK, Math.max(0.005, baseU - 0.14), 0, kinderTeacher2, 165);
        kinderKids.forEach((kk, i) => {
          kk.bag.visible = false;
          const row = Math.floor(i / 2), side = (i % 2 === 0 ? -0.58 : 0.58);
          const ku = baseU - 0.032 * (row + 1);
          placeInLine(KINDER_OUTING_BACK, ku, side, kk.g, 118);
        });
      }
    } else {
      kinderTeacher.visible = false; kinderTeacher2.visible = false;
      kinderKids.forEach((kk) => { kk.g.visible = false; });
    }
  }

  // 24 名寄宿拉杆箱大部队：周五下午 16:32–18:05 全校拖箱离校涌向校门；周日下午 14:05–19:05 零零散散拖箱返校回男女公寓！
  const syncBoardersAt = (dayVal, minVal) => {
    boarders.forEach((bd) => {
      let meta = null, u = -1;
      if (dayVal === 5 && minVal >= bd.friStart && minVal < bd.friStart + bd.friDur) {
        meta = bd.isGirl ? BOARDER_GIRLS_OUT : BOARDER_BOYS_OUT;
        u = (minVal - bd.friStart) / bd.friDur;
      } else if (dayVal === 7 && minVal >= bd.sunStart && minVal < bd.sunStart + bd.sunDur) {
        meta = bd.isGirl ? BOARDER_GIRLS_IN : BOARDER_BOYS_IN;
        u = (minVal - bd.sunStart) / bd.sunDur;
      }
      if (!meta) { bd.g.visible = false; return; }
      bd.g.visible = true;
      const sp = samplePath(meta, u);
      // samplePath yaw 是车头(+X)角，而人物面朝(+Z)，转换公式为 yawPerson = sp.yaw + Math.PI / 2
      const pyaw = sp.yaw + Math.PI / 2;
      const nx = sp.x + Math.cos(pyaw) * bd.laneOff;
      const nz = sp.z - Math.sin(pyaw) * bd.laneOff;
      bd.g.position.set(nx, 0.61, nz);
      bd.g.rotation.y = pyaw;
    });
  };
  window.__syncBoardersAt = syncBoardersAt;
  syncBoardersAt(simDay, m);

  // 小学部 10 名小学生 + 小学老师（仅周一～周五晴好上学日，雷雨/下雪天避寒避雨不出露天小操场！）
  const pWin = (isSchoolActive && !isBadWeather) ? (PRIMARY_PLAY_WINDOWS.find(([a, b]) => m >= a && m < b) || null) : null;
  const isPrimaryBallActive = Boolean(pWin && m >= pWin[0] + 3.2 && m < pWin[1] - 3.2);
  if (pWin) {
    const [ws, we] = pWin;
    primaryTeacher.visible = true;
    if (m < ws + 3.0) {
      const k = smoothStep((m - ws) / 3.0);
      primaryTeacher.position.set(-33.8 + (-41.5 + 33.8) * k, 0.58 + Math.abs(Math.sin(animMs / 160)) * 0.06, 6.2 + (1.2 - 6.2) * k);
      primaryTeacher.rotation.y = Math.atan2(-7.7, -5.0);
    } else if (m >= we - 3.0) {
      const k = smoothStep((m - (we - 3.0)) / 3.0);
      primaryTeacher.position.set(-41.5 + (-33.8 + 41.5) * k, 0.58 + Math.abs(Math.sin(animMs / 160)) * 0.06, 1.2 + (6.2 - 1.2) * k);
      primaryTeacher.rotation.y = Math.atan2(7.7, 5.0);
    } else {
      primaryTeacher.position.set(-41.5, 0.58, 1.2);
      primaryTeacher.rotation.y = 0;
    }
    primaryKids.forEach((pk) => {
      const tIn0 = ws + pk.stagger * 0.5, tIn1 = tIn0 + 2.8;
      const tOut0 = we - 3.2 + pk.stagger * 0.4, tOut1 = Math.min(we, tOut0 + 2.8);
      if (m < tIn0 || m >= tOut1) { pk.g.visible = false; return; }
      pk.g.visible = true;
      if (m < tIn1) {
        const k = smoothStep((m - tIn0) / (tIn1 - tIn0));
        pk.g.position.set(-33.8 + (pk.hx + 33.8) * k, 0.58 + Math.abs(Math.sin(animMs / 130 + pk.phase)) * 0.08, 6.2 + (pk.hz - 6.2) * k);
        pk.g.rotation.y = Math.atan2(pk.hx + 33.8, pk.hz - 6.2);
      } else if (m >= tOut0) {
        const k = smoothStep((m - tOut0) / Math.max(0.2, tOut1 - tOut0));
        pk.g.position.set(pk.hx + (-33.8 - pk.hx) * k, 0.58 + Math.abs(Math.sin(animMs / 120 + pk.phase)) * 0.08, pk.hz + (6.2 - pk.hz) * k);
        pk.g.rotation.y = Math.atan2(-33.8 - pk.hx, 6.2 - pk.hz);
      } else {
        if (pk.g.position.x > -35.2 || pk.g.position.x < -48.5 || pk.g.position.z < 0.6 || pk.g.position.z > 12.6) {
          pk.g.position.set(pk.hx, 0.62, pk.hz);
        }
        const dx = pk.tx - pk.g.position.x, dz = pk.tz - pk.g.position.z, d = Math.hypot(dx, dz);
        if (d < 0.7) {
          if (pk.isCourtBall) {
            pk.tx = -42.0 + (Math.random() - 0.5) * 5.2; pk.tz = 4.4 + (Math.random() - 0.5) * 3.8;
          } else {
            pk.tx = -42.0 + (Math.random() - 0.5) * 6.4; pk.tz = 9.4 + (Math.random() - 0.5) * 4.4;
          }
        } else if (dtSim > 0) {
          const step = Math.min(d, pk.speed * dtSim);
          pk.g.position.x += (dx / d) * step; pk.g.position.z += (dz / d) * step;
          pk.g.rotation.y = Math.atan2(dx, dz);
          pk.g.position.y = 0.62 + Math.abs(Math.sin(animMs / 135 + pk.phase)) * 0.09;
        }
      }
    });
  } else {
    primaryTeacher.visible = false;
    primaryKids.forEach((pk) => { pk.g.visible = false; });
  }

  // 双层高架桥上下车流
  for (const c of trafficCars) {
    c.g.position.x += c.dir * c.speed * dtSim;
    if (c.g.position.x > 170) c.g.position.x = -170;
    if (c.g.position.x < -170) c.g.position.x = 170;
  }

  // 操场升旗 / 体育课 / 羽毛球 / 偶尔错峰篮球 / 校园生活微剧场（严格符合真实天气与作息：冬雪与雷雨天清场回室内，路上通勤行人按季节换装/撑伞始终连贯不凭空蒸发！）
  const isPE = isSchoolActive && !isBadWeather && ((m >= 615 && m < 668) || (m >= 900 && m < 945));
  const isPlay = simDay <= 4 && !isBadWeather && m >= 1095 && m < 1160;
  const bballNorthL = isSchoolActive && !isBadWeather && ((m >= 765 && m < 795) || (simDay <= 4 && m >= 1105 && m < 1142));
  const bballNorthR = simDay <= 4 && !isBadWeather && (m >= 1098 && m < 1138);
  const bballSouth  = isSchoolActive && !isBadWeather && ((m >= 925 && m < 948) || (simDay <= 4 && m >= 1102 && m < 1148));
  const isBadmintonActive = isSchoolActive && !isBadWeather && (isPE || isPlay || (m >= 745 && m < 798) || (m >= 975 && m < 1015));
  const inRecess = isSchoolActive && breakAt(m)!==undefined;
  const isLifeActive = isSchoolActive && !isBadWeather && (inRecess || isPE || (m>=440 && m<450) || (m>=720 && m<840) || (m>=1080 && m<1155));
  dailyLife.update(simDay,m,animMs*.001,getCurrentSeasonKey(),isBadWeather);
  const isMorning = isWeekday && m >= 435 && m < 458;
  const isLunch = isWeekday && m >= 720 && m < 760;
  const isNightWalk = hasNightStudy && m >= 1320 && m < 1335;
  const isDaytimeCampus = isWeekday && m >= 435 && m < 1155 && !isFriEmptyNight;
  // 高中部前十字广场喷水池实时动画（晴/春/秋/夜优雅喷水，冬雪结薄霜停喷，雷雨微压水柱）
  if (typeof window.__updateFountain === 'function') {
    window.__updateFountain(animMs * 0.001, isSnow, isRain, dusk);
  }

  // 操场 16 人真实迷你 7v7 足球赛实时物理 + 独立随机自主跑位 AI（彻底告别齐步同一轨迹！）
  const isSoccerLive = !isFlagPhase && (isPE || isPlay);
  if (isSoccerLive && soccerPlayers.length) {
    if (!soccerMatch.activePrev) {
      soccerMatch.bx = 0; soccerMatch.bz = 0; soccerMatch.by = 0.84;
      soccerMatch.vx = 0; soccerMatch.vz = 0; soccerMatch.vy = 0;
      soccerMatch.mode = 'dribble'; soccerMatch.carrier = 4; soccerMatch.dribbleT = 1.6;
      soccerPlayers.forEach((p) => {
        p.sX = p.sAx + (Math.random() - 0.5) * 2.4;
        p.sZ = p.sAz + (Math.random() - 0.5) * 2.4;
        p.sTx = p.sX; p.sTz = p.sZ; p.sRethink = 0.5 + Math.random() * 1.8; p.sWait = 0;
      });
    }
    const sdt = Math.min(0.08, dtSim);
    if (sdt > 0) {
      if (soccerMatch.kickCool > 0) soccerMatch.kickCool = Math.max(0, soccerMatch.kickCool - sdt);
      const kickBall = (kickerIdx, tx, tz, spd, loft = 0) => {
        const dx = tx - soccerMatch.bx, dz = tz - soccerMatch.bz;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        soccerMatch.vx = (dx / d) * spd;
        soccerMatch.vz = (dz / d) * spd;
        soccerMatch.vy = loft;
        soccerMatch.mode = 'flight';
        soccerMatch.carrier = -1;
        soccerMatch.lastKicker = kickerIdx;
        soccerMatch.kickCool = 0.42;
        if (kickerIdx >= 0 && soccerPlayers[kickerIdx]) soccerPlayers[kickerIdx].sKickT = 0.32;
      };
      if (soccerMatch.mode === 'kickoff') {
        soccerMatch.resetT -= sdt;
        soccerMatch.bx += (0 - soccerMatch.bx) * Math.min(1, sdt * 6);
        soccerMatch.bz += (0 - soccerMatch.bz) * Math.min(1, sdt * 6);
        soccerMatch.by = 0.84;
        if (soccerMatch.resetT <= 0) {
          soccerMatch.bx = 0; soccerMatch.bz = 0;
          soccerMatch.mode = 'dribble';
          soccerMatch.carrier = Math.random() < 0.5 ? 4 : 12;
          soccerMatch.dribbleT = 1.3 + Math.random() * 1.4;
        }
      } else if (soccerMatch.mode === 'dribble') {
        const c = soccerPlayers[soccerMatch.carrier];
        const atkDir = c.sTeam === 0 ? -1 : 1; // 队0攻北(-Z)，队1攻南(+Z)
        soccerMatch.dribbleT -= sdt;
        // 持球人随机小幅度变向晃人推进，脚前 0.44m 处带球滚动
        if (Math.random() < sdt * 1.8) {
          const baseAng = atkDir < 0 ? Math.PI : 0;
          soccerMatch.dribbleAng = baseAng + (Math.random() - 0.5) * 1.35;
        }
        const dSpd = c.sPos === 'gk' ? 2.4 : 4.25;
        let nx = c.sX + Math.sin(soccerMatch.dribbleAng) * dSpd * sdt;
        let nz = c.sZ + Math.cos(soccerMatch.dribbleAng) * dSpd * sdt;
        if (nx < -8.0 || nx > 8.0) { soccerMatch.dribbleAng = -soccerMatch.dribbleAng; nx = Math.max(-8.0, Math.min(8.0, nx)); }
        if (nz < -14.2 || nz > 14.2) { nz = Math.max(-14.2, Math.min(14.2, nz)); soccerMatch.dribbleT = 0; }
        c.sX = nx; c.sZ = nz; c.sYaw = soccerMatch.dribbleAng;
        soccerMatch.bx = c.sX + Math.sin(c.sYaw) * 0.44;
        soccerMatch.bz = c.sZ + Math.cos(c.sYaw) * 0.44;
        soccerMatch.by = 0.84;
        soccerMatch.vx = Math.sin(c.sYaw) * dSpd;
        soccerMatch.vz = Math.cos(c.sYaw) * dSpd;
        // 定时决策：进入前场随机起脚抽射球门，或精准斜传给空位队友！
        if (soccerMatch.dribbleT <= 0) {
          const goalZ = atkDir < 0 ? -16.4 : 16.4;
          const distGoal = Math.abs(goalZ - c.sZ);
          if (c.sPos !== 'gk' && distGoal < 10.5 && Math.random() < 0.48) {
            kickBall(soccerMatch.carrier, (Math.random() - 0.5) * 4.2, goalZ, 12.5 + Math.random() * 3.5, 2.2 + Math.random() * 1.8);
          } else {
            const mates = [];
            for (let j = 0; j < soccerPlayers.length; j++) {
              if (j === soccerMatch.carrier || soccerPlayers[j].sTeam !== c.sTeam || soccerPlayers[j].sPos === 'gk') continue;
              const d = Math.hypot(soccerPlayers[j].sX - c.sX, soccerPlayers[j].sZ - c.sZ);
              if (d > 2.6 && d < 16.0) mates.push(j);
            }
            if (mates.length) {
              const targetIdx = mates[Math.floor(Math.random() * mates.length)];
              const tm = soccerPlayers[targetIdx];
              const leadX = Math.max(-8.2, Math.min(8.2, tm.sX + (Math.random() - 0.5) * 2.2));
              const leadZ = Math.max(-14.2, Math.min(14.2, tm.sZ + atkDir * (1.2 + Math.random() * 2.2)));
              const d = Math.hypot(leadX - soccerMatch.bx, leadZ - soccerMatch.bz);
              kickBall(soccerMatch.carrier, leadX, leadZ, Math.min(12.2, 6.2 + d * 0.55), d > 8.5 ? (1.8 + Math.random() * 1.4) : 0.45);
            } else {
              soccerMatch.dribbleT = 1.2;
            }
          }
        }
      } else {
        // 足球自由飞行/草地滚动与弹跳物理
        soccerMatch.bx += soccerMatch.vx * sdt;
        soccerMatch.bz += soccerMatch.vz * sdt;
        soccerMatch.by += soccerMatch.vy * sdt;
        if (soccerMatch.by > 0.84) {
          soccerMatch.vy -= 14.5 * sdt;
        } else {
          soccerMatch.by = 0.84;
          soccerMatch.vy = Math.abs(soccerMatch.vy) > 1.1 ? -soccerMatch.vy * 0.46 : 0;
          const drag = Math.exp(-1.75 * sdt);
          soccerMatch.vx *= drag; soccerMatch.vz *= drag;
        }
        // 边线反弹 / 进球或底线出界重新中圈开球
        if (soccerMatch.bx < -8.8 || soccerMatch.bx > 8.8) {
          soccerMatch.bx = Math.max(-8.8, Math.min(8.8, soccerMatch.bx));
          soccerMatch.vx *= -0.65;
        }
        if (Math.abs(soccerMatch.bz) > 16.2) {
          soccerMatch.mode = 'kickoff'; soccerMatch.resetT = 0.9;
          soccerMatch.vx = 0; soccerMatch.vz = 0; soccerMatch.vy = 0;
        }
      }

      // 挑选离球最近的 1 名防守逼抢者与 1 名无球接应者，其余队员各自在职责区独立随机游走！
      const carrierTeam = soccerMatch.carrier >= 0 ? soccerPlayers[soccerMatch.carrier].sTeam : -1;
      let chaser0 = -1, bestD0 = 999, chaser1 = -1, bestD1 = 999;
      for (let i = 0; i < soccerPlayers.length; i++) {
        const p = soccerPlayers[i];
        if (i === soccerMatch.carrier || p.sPos === 'gk') continue;
        const d = Math.hypot(soccerMatch.bx - p.sX, soccerMatch.bz - p.sZ);
        if (p.sTeam === 0 && d < bestD0) { bestD0 = d; chaser0 = i; }
        if (p.sTeam === 1 && d < bestD1) { bestD1 = d; chaser1 = i; }
      }

      for (let i = 0; i < soccerPlayers.length; i++) {
        const p = soccerPlayers[i];
        if (p.sKickT > 0) p.sKickT = Math.max(0, p.sKickT - sdt);
        if (i !== soccerMatch.carrier) {
          let goalX = p.sTx, goalZ = p.sTz, spd = p.sSpeed;
          if (p.sPos === 'gk') {
            // 守门员沿门线随足球横移盯防，球进禁区果断出击扑球！
            const gkZ = p.sTeam === 0 ? 15.1 : -15.1;
            const inBox = Math.abs(soccerMatch.bz - gkZ) < 4.5 && Math.abs(soccerMatch.bx) < 3.6;
            goalX = inBox ? soccerMatch.bx : Math.max(-2.2, Math.min(2.2, soccerMatch.bx * 0.42));
            goalZ = inBox ? Math.max(-15.6, Math.min(15.6, soccerMatch.bz)) : gkZ;
            spd = inBox ? 4.4 : 2.9;
          } else if (i === chaser0 || i === chaser1) {
            // 双方离球最近的球员主动追球逼抢/截球
            const isDefending = carrierTeam !== -1 && p.sTeam !== carrierTeam;
            goalX = soccerMatch.bx + (isDefending ? 0 : (p.sAx > 0 ? 2.6 : -2.6));
            goalZ = soccerMatch.bz + (isDefending ? 0 : (p.sTeam === 0 ? -3.0 : 3.0));
            spd = isDefending ? 4.35 : 3.75;
          } else {
            // 其余 12 名无球球员：独立随机选点、错峰停顿观察、随攻防起伏动态跑空当，绝不齐步走！
            p.sRethink -= sdt;
            if (p.sWait > 0) {
              p.sWait -= sdt;
              goalX = p.sX; goalZ = p.sZ;
            } else if (p.sRethink <= 0 || Math.hypot(p.sTx - p.sX, p.sTz - p.sZ) < 0.75) {
              if (Math.random() < 0.28) {
                p.sWait = 0.45 + Math.random() * 1.1;
                p.sRethink = 0.8 + Math.random() * 1.4;
              } else {
                const shiftZ = soccerMatch.bz * 0.34;
                p.sTx = Math.max(-8.4, Math.min(8.4, p.sAx + (Math.random() - 0.5) * 7.2));
                p.sTz = Math.max(-14.2, Math.min(14.2, p.sAz + shiftZ + (Math.random() - 0.5) * 6.8));
                p.sSpeed = 2.1 + Math.random() * 2.1;
                p.sRethink = 1.1 + Math.random() * 2.6;
              }
              goalX = p.sTx; goalZ = p.sTz;
            }
          }
          // 轻量球员间距排斥防重叠
          let repX = 0, repZ = 0;
          for (let j = 0; j < soccerPlayers.length; j++) {
            if (i === j) continue;
            const ox = p.sX - soccerPlayers[j].sX, oz = p.sZ - soccerPlayers[j].sZ;
            const od = Math.hypot(ox, oz);
            if (od > 0.01 && od < 1.25) {
              const push = (1.25 - od) * 1.8;
              repX += (ox / od) * push; repZ += (oz / od) * push;
            }
          }
          const dx = goalX - p.sX + repX * 0.45, dz = goalZ - p.sZ + repZ * 0.45;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.14) {
            const step = Math.min(dist, spd * sdt);
            p.sX = Math.max(-8.6, Math.min(8.6, p.sX + (dx / dist) * step));
            p.sZ = Math.max(-15.5, Math.min(15.5, p.sZ + (dz / dist) * step));
            const tgtYaw = Math.atan2(dx, dz);
            let yd = tgtYaw - p.sYaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            p.sYaw += yd * Math.min(1, sdt * 9);
          } else {
            // 停步观察时转头看向足球方向
            const lookYaw = Math.atan2(soccerMatch.bx - p.sX, soccerMatch.bz - p.sZ);
            let yd = lookYaw - p.sYaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            p.sYaw += yd * Math.min(1, sdt * 6);
          }
          // 接球 / 抢断 / 门将扑救判定
          const distBall = Math.hypot(soccerMatch.bx - p.sX, soccerMatch.bz - p.sZ);
          if (soccerMatch.mode !== 'kickoff' && soccerMatch.by < 1.95) {
            if (soccerMatch.mode === 'flight' && distBall < 0.85 && (i !== soccerMatch.lastKicker || soccerMatch.kickCool <= 0)) {
              if (p.sPos === 'gk') {
                // 门将扑救后立刻大脚开往中前场！
                const outZ = p.sTeam === 0 ? (-2 - Math.random() * 6) : (2 + Math.random() * 6);
                kickBall(i, (Math.random() - 0.5) * 11, outZ, 11.2, 2.4);
              } else {
                soccerMatch.mode = 'dribble'; soccerMatch.carrier = i;
                soccerMatch.dribbleT = 1.2 + Math.random() * 1.8;
                soccerMatch.dribbleAng = (p.sTeam === 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.9;
              }
            } else if (soccerMatch.mode === 'dribble' && p.sTeam !== carrierTeam && distBall < 0.68 && soccerMatch.kickCool <= 0) {
              // 防守队员贴身抢断反击！
              soccerMatch.carrier = i;
              soccerMatch.dribbleT = 1.1 + Math.random() * 1.6;
              soccerMatch.dribbleAng = (p.sTeam === 0 ? Math.PI : 0) + (Math.random() - 0.5) * 1.1;
              soccerMatch.kickCool = 0.55;
            }
          }
        }
        // 同步到 3D 人物网格与起脚踢球动画
        p.g.position.set(p.sX, 0.58 + (i === soccerMatch.carrier || p.sWait <= 0 ? Math.abs(Math.sin(animMs / 150 + p.phase)) * 0.08 : 0), p.sZ);
        p.g.rotation.y = p.sYaw;
        if (p.sKickT > 0 && p.g.userData.legR) {
          p.g.userData.legR.rotation.x = -Math.sin((p.sKickT / 0.32) * Math.PI) * 1.15;
        }
      }
    }
  }
  soccerMatch.activePrev = isSoccerLive;

  playBalls.visible = isPE || isPlay || bballNorthL || bballNorthR || bballSouth || isPrimaryBallActive;
  playBalls.children.forEach((b) => {
    if (b.userData.isSoccer) {
      b.visible = isSoccerLive;
      if (b.visible) {
        b.position.set(soccerMatch.bx, soccerMatch.by, soccerMatch.bz);
        if (dtSim > 0) {
          b.rotation.x += soccerMatch.vz * dtSim * 3.8;
          b.rotation.z -= soccerMatch.vx * dtSim * 3.8;
        }
      }
    } else if (b.userData.isBball) {
      b.visible = b.userData.court === 'northL' ? bballNorthL : (b.userData.court === 'northR' ? bballNorthR : bballSouth);
      if (b.visible) {
        const ph = b.userData.court === 'south' ? 1.4 : (b.userData.court === 'northR' ? 0.7 : 0);
        b.position.x = b.userData.baseX + Math.sin(animMs / 750 + ph) * 2.2;
        b.position.z = b.userData.baseZ + Math.cos(animMs / 880 + ph) * 1.6;
        b.position.y = 0.88 + Math.abs(Math.sin(animMs / 240 + ph)) * 1.15;
      }
    } else if (b.userData.isMiniBball) {
      b.visible = isPrimaryBallActive;
      if (b.visible) {
        b.position.x = -42.0 + Math.sin(animMs / 680) * 1.8;
        b.position.z = 4.4 + Math.cos(animMs / 790) * 1.4;
        b.position.y = 0.84 + Math.abs(Math.sin(animMs / 230)) * 0.92;
      }
    }
  });

  badmintonMatches.forEach((bm) => {
    bm.p1.visible = isBadmintonActive;
    bm.p2.visible = isBadmintonActive;
    bm.shuttle.visible = isBadmintonActive;
    if (!isBadmintonActive) return;
    const t = animMs * 0.0022 + bm.phase;
    const u = (Math.sin(t) + 1) * 0.5;
    const sz = bm.z1 + (bm.z2 - bm.z1) * u;
    const sy = 1.55 + Math.sin(u * Math.PI) * 2.55;
    const sx = bm.cx + Math.sin(t * 0.5) * 0.65;
    bm.shuttle.position.set(sx, sy, sz);
    bm.shuttle.rotation.x = Math.cos(t) * 0.85;
    bm.p1.position.x = bm.cx + Math.sin(t * 0.5) * 0.55;
    bm.p2.position.x = bm.cx - Math.sin(t * 0.5) * 0.55;
    bm.p1.position.y = 0.64 + Math.abs(Math.sin(t * 2)) * 0.08;
    bm.p2.position.y = 0.64 + Math.abs(Math.cos(t * 2)) * 0.08;
    const swing1 = u < 0.16 ? -2.2 + (u / 0.16) * 1.3 : -0.45;
    const swing2 = u > 0.84 ? -2.2 + ((1 - u) / 0.16) * 1.3 : -0.45;
    bm.p1.userData.armR.rotation.x = swing1;
    bm.p2.userData.armR.rotation.x = swing2;
  });

  // 行政楼广场 2 组 4 位同学真实打乒乓球动画（亮橙小乒乓球过网+真实落台反弹轨迹 + 双方随球小碎步移位与正手挥拍抽击！）
  {
    const isPingPongActive = isSchoolActive && !isBadWeather && (isPlay || isLunch || (m >= 975 && m < 1015));
    pingPongMatches.forEach((pp) => {
      pp.p1.visible = isPingPongActive;
      pp.p2.visible = isPingPongActive;
      pp.ball.visible = isPingPongActive;
      if (!isPingPongActive) return;
      const cyc = (animMs * 0.00145 + pp.phase) % 2.0; // 0..1: p1→p2, 1..2: p2→p1
      const toP2 = cyc < 1.0;
      const f = toP2 ? cyc : (cyc - 1.0);
      const bz = toP2 ? (pp.z1 + (pp.z2 - pp.z1) * f) : (pp.z2 - (pp.z2 - pp.z1) * f);
      // 真实乒乓球弹跳高度曲线：发球越过球网(1.52) → 在对方半台 f=0.72 触台弹起(1.24) → 弹高到击球点(1.48)！
      let by;
      if (f < 0.72) {
        const k = f / 0.72;
        by = 1.24 + Math.sin(k * Math.PI) * 0.44 + (1 - k) * 0.16;
      } else {
        const k = (f - 0.72) / 0.28;
        by = 1.24 + Math.sin(k * Math.PI * 0.78) * 0.28;
      }
      const bx = pp.cx + Math.sin((animMs * 0.00145 + pp.phase) * 2.1) * 0.38;
      pp.ball.position.set(bx, by, bz);
      // 双方脚步随球左右轻盈挪位 + 击球瞬间右臂大幅挥拍抽球！
      pp.p1.position.x = pp.cx + Math.sin(animMs * 0.0022 + pp.phase) * 0.34;
      pp.p2.position.x = pp.cx - Math.sin(animMs * 0.0022 + pp.phase) * 0.34;
      pp.p1.position.y = 0.62 + Math.abs(Math.sin(animMs * 0.0044 + pp.phase)) * 0.04;
      pp.p2.position.y = 0.62 + Math.abs(Math.cos(animMs * 0.0044 + pp.phase)) * 0.04;
      const hit1 = (!toP2 && f > 0.78) ? -1.75 + ((f - 0.78) / 0.22) * 1.15 : (toP2 && f < 0.18 ? -0.60 - (1 - f / 0.18) * 0.6 : -0.78);
      const hit2 = (toP2 && f > 0.78) ? -1.75 + ((f - 0.78) / 0.22) * 1.15 : (!toP2 && f < 0.18 ? -0.60 - (1 - f / 0.18) * 0.6 : -0.78);
      pp.p1.userData.armR.rotation.x = hit1;
      pp.p1.userData.armR.rotation.z = toP2 ? 0.18 : -0.18;
      pp.p2.userData.armR.rotation.x = hit2;
      pp.p2.userData.armR.rotation.z = toP2 ? -0.18 : 0.18;
    });
  }

  // 盛夏露天老泳池畅游人群实时动画更新（仅昔日盐外 + 盛夏晴天 09:00–19:25 显现！）
  if (typeof window.__updatePoolSwimmers === 'function') {
    window.__updatePoolSwimmers(animMs * 0.001, dtSim, m, weatherMode === 'sunny', isBadWeather, simDay >= 6);
  }

  campusLifeActors.forEach((ac) => {
    ac.g.visible = isLifeActive;
    if (!isLifeActive) return;
    if (ac.kind === 'read') ac.g.position.x = ac.baseX + Math.sin(animMs * 0.0005 + ac.phase) * 0.55;
    if (ac.g.userData.consoleMat) ac.g.userData.consoleMat.emissiveIntensity = 1.1 + 0.5 * Math.sin(animMs * 0.009 + ac.phase);
  });

  {
    const jrVis = isLifeActive && (isPE || isPlay || (m >= 740 && m < 810) || (m >= 970 && m < 1020));
    jumpRopeScene.tL.visible = jrVis;
    jumpRopeScene.tR.visible = jrVis;
    jumpRopeScene.jmp.visible = jrVis;
    jumpRopeScene.ropeLine.visible = jrVis;
    if (jrVis) {
      const ph = animMs * 0.0068;
      const sinP = Math.sin(ph), cosP = Math.cos(ph);
      jumpRopeScene.tL.userData.armR.rotation.x = -0.8 + sinP * 0.65;
      jumpRopeScene.tR.userData.armL.rotation.x = -0.8 + sinP * 0.65;
      jumpRopeScene.jmp.position.y = 0.61 + Math.max(0, -sinP) * 0.58;
      const arr = jumpRopeScene.ropeGeo.attributes.position.array;
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const arch = Math.sin(u * Math.PI);
        arr[i * 3] = (jumpRopeScene.cx - 2.15) + u * 4.3;
        arr[i * 3 + 1] = Math.max(0.64, 1.38 + arch * sinP * 1.18);
        arr[i * 3 + 2] = jumpRopeScene.cz + arch * cosP * 1.05;
      }
      jumpRopeScene.ropeGeo.attributes.position.needsUpdate = true;
    }
  }

  {
    const hsVis = isLifeActive && ((m >= 735 && m < 825) || (m >= 1075 && m < 1145) || (m >= 580 && m < 612));
    handheldSquad.members.forEach((mObj, idx) => {
      mObj.visible = hsVis;
      if (hsVis && idx > 0) mObj.position.y = 0.46 + Math.abs(Math.sin(animMs * 0.005 + idx * 1.7)) * 0.04;
    });
    if (hsVis) handheldSquad.scrMat.emissiveIntensity = 1.0 + 0.65 * Math.sin(animMs * 0.011);
  }

  winterStrollers.forEach((ws) => {
    const show = isSnow && isWeekday && !isFriEmptyNight && m >= 445 && m < 1145;
    ws.g.visible = show;
    if (!show) return;
    if (dtSim > 0) ws.angle += ws.speed * dtSim;
    const x = Math.cos(ws.angle) * ws.rx, z = Math.sin(ws.angle) * ws.rz;
    const vx = -Math.sin(ws.angle) * ws.rx, vz = Math.cos(ws.angle) * ws.rz;
    ws.g.position.set(x, 0.66 + Math.abs(Math.sin(animMs / 240 + ws.angle)) * 0.06, z);
    ws.g.rotation.y = Math.atan2(vx, vz);
  });

  // 2 名国旗护卫队升旗手随升旗入场、解散后跑回教学楼
  flagGuards.forEach((fg) => {
    if (!isFlagPhase) { fg.g.visible = false; return; }
    const tOutEnd = 470.8;
    if (m >= tOutEnd) { fg.g.visible = false; return; }
    fg.g.visible = true;
    if (m < 454.5) {
      const k = smoothStep(clamp01((m - 451.2) / 3.3));
      fg.g.position.set(fg.doorX + (-16.8 - fg.doorX) * k, 0.58 + Math.abs(Math.sin(animMs / 140)) * 0.08, fg.doorZ + (fg.fz - fg.doorZ) * k);
      fg.g.rotation.y = Math.atan2(-16.8 - fg.doorX, fg.fz - fg.doorZ);
    } else if (m < 467.2) {
      fg.g.position.set(-16.8, 0.58, fg.fz); fg.g.rotation.y = -Math.PI / 2;
    } else {
      const k = smoothStep(clamp01((m - 467.2) / (tOutEnd - 467.2)));
      fg.g.position.set(-16.8 + (fg.doorX + 16.8) * k, 0.58 + Math.abs(Math.sin(animMs / 110)) * 0.10, fg.fz + (fg.doorZ - fg.fz) * k);
      fg.g.rotation.y = Math.atan2(fg.doorX + 16.8, fg.doorZ - fg.fz);
    }
  });

  let roamCounter = 0;
  students.forEach((s) => {
    if (s.bag) s.bag.visible = isMorning || (simDay <= 4 && m >= 1080 && m < 1110);
    let vis = false;
    if (s.role === 'flagOnly') vis = isFlagPhase;
    else if (s.role === 'pe') vis = isFlagPhase || isPE || isPlay;
    else if (s.role === 'bball') vis = s.court === 'northL' ? bballNorthL : (s.court === 'northR' ? bballNorthR : bballSouth);
    else if (s.role === 'pingpong') vis = !isBadWeather && (isPlay || isLunch);
    else if (s.role === 'shop') vis = isOldEra && !isBadWeather && (isPlay || isLunch);
    else if (s.role === 'canteen') vis = isLunch || (simDay <= 4 && m >= 1080 && m < 1120);
    else {
      const rIdx = roamCounter++;
      const peak = inRecess || isMorning || isLunch || isPlay || isNightWalk || (isWeekday && m >= 1080 && m < 1150);
      if (isFriAfterSchool) vis = false;
      else if (!peak && isSchoolActive && ((m>=450 && m<720) || (m>=840 && m<1080))) vis = rIdx < 2;
      else if (isSnow) vis = isDaytimeCampus && (rIdx < (peak ? 12 : 6));
      else vis = (peak && isWeekday) || (isDaytimeCampus && rIdx < 12);
    }
    s.g.visible = vis;
    if (!vis) return;
    if (s.fixed) { s.g.position.y = 0.58 + Math.abs(Math.sin(animMs / 280 + s.phase)) * 0.06; return; }
    if ((s.role === 'pe' || s.role === 'flagOnly') && isFlagPhase) {
      const tIn0 = 451.0 + s.stagger * 0.6, tIn1 = 454.8 + s.stagger * 0.6;
      const tOut0 = 466.8 + s.stagger * 0.5, tOut1 = 470.4 + s.stagger * 0.9;
      if (m < tIn0 || m >= tOut1) { s.g.visible = false; return; }
      if (m < tIn1) {
        // 入场集合走上操场排好方阵
        const k = smoothStep((m - tIn0) / (tIn1 - tIn0));
        const nx = s.doorX + (s.flagX - s.doorX) * k, nz = s.doorZ + (s.flagZ - s.doorZ) * k;
        s.g.position.set(nx, 0.58 + Math.abs(Math.sin(animMs / 145 + s.phase)) * 0.08, nz);
        s.g.rotation.y = Math.atan2(s.flagX - s.doorX, s.flagZ - s.doorZ);
      } else if (m < tOut0) {
        // 升旗仪式立正：面向西侧主席台（-X）行注目礼！
        s.g.position.set(s.flagX, 0.58, s.flagZ);
        s.g.rotation.y = -Math.PI / 2;
      } else {
        // 升旗礼毕解散：全校同学一起快步跑回各自教学楼教室，到达门口后自然进楼！
        const k = smoothStep((m - tOut0) / (tOut1 - tOut0));
        const nx = s.flagX + (s.doorX - s.flagX) * k, nz = s.flagZ + (s.doorZ - s.flagZ) * k;
        s.g.position.set(nx, 0.58 + Math.abs(Math.sin(animMs / 105 + s.phase)) * 0.11, nz);
        s.g.rotation.y = Math.atan2(s.doorX - s.flagX, s.doorZ - s.flagZ);
      }
      return;
    }
    if (s.role === 'pe' && isSoccerLive) {
      return; // 操场足球赛 16 人已由上方真实迷你足球赛 AI 独立驱动！
    }
    // 防陷脱困自救：若因切年代等导致路人落入草丛/绿篱碰撞体，立即推回所属马路中心
    if (s.role !== 'bball' && isWalkBlocked(s.g.position.x, s.g.position.z, 0.34, false)) {
      s.g.position.x = s.zx ?? 0;
      s.tx = s.zx ?? 0;
      s.tz = (s.zz ?? 0) + (Math.random() - 0.5) * (s.rz ?? 10);
    }
    // v92 雨天人群转向有顶走廊：雨天时室外漫游学生优先往西侧蓝拱廊/泳池北双柱走廊靠拢避雨
    const rainShelterActive = isRain && (s.role === 'road' || s.role === 'dorm' || s.role === 'canteen');
    if (rainShelterActive && !s._rainSheltered) {
      s._rainSheltered = true;
      const useNorthCorr = isOldEra && (Math.round(s.phase * 10) % 3 === 0);
      if (useNorthCorr) {
        s.tx = -34.5 + (s.phase % 1) * 10.5;
        s.tz = -46.12;
      } else {
        s.tx = -22.2;
        s.tz = -6.0 + ((s.phase * 7.3) % 36.0);
      }
    } else if (!rainShelterActive && s._rainSheltered) {
      s._rainSheltered = false;
    }
    const dx = s.tx - s.g.position.x, dz = s.tz - s.g.position.z, d = Math.hypot(dx, dz);
    if (d < 0.8) {
      if (rainShelterActive) {
        const useNorthCorr = isOldEra && (Math.round(s.phase * 10) % 3 === 0);
        s.tx = useNorthCorr ? (-36.5 + Math.random() * 13.0) : (-22.2 + (Math.random() - 0.5) * 0.6);
        s.tz = useNorthCorr ? -46.12 : (-6.0 + Math.random() * 38.0);
      } else {
        const zx = s.zx ?? 0, zz = s.zz ?? 0, rx = s.rx ?? 12, rz = s.rz ?? 20;
        s.tx = zx + (Math.random() - 0.5) * rx * 2; s.tz = zz + (Math.random() - 0.5) * rz * 2;
      }
    } else if (dtSim > 0) {
      const step = Math.min(d, s.speed * dtSim);
      const nx = s.g.position.x + (dx / d) * step;
      const nz = s.g.position.z + (dz / d) * step;
      // 严守草垛与绿篱边界：绝不让路人或打球同学直接穿进矮草垛或建筑里！
      if (s.role !== 'bball' && isWalkBlocked(nx, nz, 0.35, false)) {
        const zx = s.zx ?? 0, zz = s.zz ?? 0, rx = s.rx ?? 0.35, rz = s.rz ?? 12;
        s.tx = zx + (Math.random() - 0.5) * rx * 1.4; s.tz = zz + (Math.random() - 0.5) * rz * 1.6;
      } else {
        s.g.position.x = nx; s.g.position.z = nz;
        s.g.rotation.y = Math.atan2(dx, dz);
        s.g.position.y = 0.58 + pathLift(nx, nz) + Math.abs(Math.sin(animMs / 160 + s.phase)) * 0.08;
      }
    }
  });

  // v92 周日下午家长送寄宿生返校温馨告别微场景更新
  {
    const showSendoff = (simDay === 7 && m >= 840 && m <= 1135);
    sundaySendoffGroup.visible = showSendoff;
    if (showSendoff) {
      const secT = animMs * 0.001;
      for (const pair of sundaySendoffPairs) {
        poseGuide(pair.parentRig, secT + pair.phase, 0.32 * (0.5 + 0.5 * Math.sin(secT * 0.9 + pair.phase)), { style: 'longcoat', near: true, phaseSeed: pair.phase });
        poseGuide(pair.studentRig, secT + pair.phase + 1.3, 0.28 * (0.5 + 0.5 * Math.cos(secT * 0.8 + pair.phase)), { style: 'skirt', near: true, phaseSeed: pair.phase + 1.7 });
      }
    }
  }

  const isClassPeriod = isSchoolActive && ((m >= 540 && m < 720) || (m >= 840 && m < 1080));
  teachers.forEach((t, i) => {
    if (t.role === 'pe') {
      t.g.visible = isPE;
      if (t.g.visible) { t.g.position.set(0, 0.58, 12); t.g.rotation.y = Math.PI; }
      return;
    }
    if (t.role === 'podium') {
      if (!isFlagPhase || m < 452 || m >= 471) { t.g.visible = false; return; }
      t.g.visible = true;
      if (m < 467.4) { t.g.position.set(-18.2, 2.38, 0); t.g.rotation.y = Math.PI / 2; }
      else {
        const k = smoothStep(clamp01((m - 467.4) / 3.6));
        t.g.position.set(-18.2 + (22 + 18.2) * k, 0.58 + (1 - k) * 1.4, 0 + 38 * k);
        t.g.rotation.y = Math.atan2(40.2, 38);
      }
      return;
    }
    if (t.role === 'gateDuty') {
      t.g.visible = isMorning || (simDay <= 4 && m >= 1080 && m < 1120) || (simDay === 5 && m >= 990 && m < 1080) || (simDay === 7 && m >= 840 && m < 1130);
      if (t.g.visible) { t.g.position.set(18.5, 0.58, 121.2); t.g.rotation.y = 0.22; }
      return;
    }
    t.g.visible = isClassPeriod || isPlay;
    if (!t.g.visible) return;
    if (dtSim > 0) t.t += dtSim * t.speed;
    if (i === 3) { t.g.position.set(17.5, 0.58, 76 + Math.sin(t.t) * 14); t.g.rotation.y = Math.cos(t.t) >= 0 ? 0 : Math.PI; }
    else if (i === 4) { t.g.position.set(22.3, 0.58, -4 + Math.sin(t.t) * 28); t.g.rotation.y = Math.cos(t.t) >= 0 ? 0 : Math.PI; }
    else { t.g.position.set(-4 + Math.sin(t.t) * 14, 0.58, 43.8); t.g.rotation.y = Math.cos(t.t) >= 0 ? Math.PI / 2 : -Math.PI / 2; }
  });

  // 女生主角（雕塑级关节精模 + 四季换装 + 周一～周五早背书包 / 周五周日拖拉杆行李箱 / 跑步走路自然姿态！）
  const hp = heroineAt(m);
  heroine.position.set(hp.x, 0.58, hp.z);
  if (isFlagStanding) heroYaw = -Math.PI / 2;
  else if (hp.yaw !== null) heroYaw = hp.yaw;
  heroine.rotation.y = heroYaw;
  backpack.visible = isWeekday && m >= 435 && m < 450;
  heroSuitcase.visible = Boolean(hp.suitcase);
  heroine.visible = !indoor;
  if (heroine.visible && heroineParts) {
    const hk = 1 - Math.exp(-dt * 12);
    heroineAnim.move += (Number(Boolean(hp.moving)) - heroineAnim.move) * hk;
    heroineAnim.run += (Number(Boolean(hp.running)) - heroineAnim.run) * hk;
    heroineAnim.clock += dtSim;
    const heroTravel=Math.hypot(hp.x-(heroineAnim.x??hp.x),hp.z-(heroineAnim.z??hp.z));
    heroineAnim.x=hp.x; heroineAnim.z=hp.z;
    if(dtSim && heroTravel<3) heroineAnim.phase += heroTravel*4.3;
    poseWalk(heroineParts, heroineAnim.phase, heroineAnim.move, heroineAnim.run * 0.45, 0, 0, heroineAnim.clock, true);
    if(hp.suitcase) pullCase(heroineParts,heroSuitcase,heroineAnim.clock,heroineAnim.move,isRain);
  }

  // 全校行人主动靠边避让车辆（与车辆自动刹停组成双保险，彻底杜绝上下学车辆从任何人身上穿过去！）
  if (activeVehicles.length) {
    const yieldOne = (grp) => {
      if (!grp || !grp.visible) return;
      for (let vi = 0; vi < activeVehicles.length; vi++) {
        const v = activeVehicles[vi];
        const dx = grp.position.x - v.x, dz = grp.position.z - v.z;
        const safeR = v.r + 1.05;
        const dist = Math.hypot(dx, dz);
        if (dist < safeR) {
          // 优先向垂直于车头的路缘外侧平稳让开，且不把人推进绿篱或建筑中！
          const latX = -v.dirZ, latZ = v.dirX;
          const sideSign = (dx * latX + dz * latZ) >= 0 ? 1 : -1;
          const push = safeR - dist + 0.18;
          const cand1X = grp.position.x + latX * sideSign * push;
          const cand1Z = grp.position.z + latZ * sideSign * push;
          if (!isWalkBlocked(cand1X, cand1Z, 0.25, false)) {
            grp.position.x = cand1X; grp.position.z = cand1Z;
          } else {
            const cand2X = grp.position.x - latX * sideSign * push;
            const cand2Z = grp.position.z - latZ * sideSign * push;
            if (!isWalkBlocked(cand2X, cand2Z, 0.25, false)) {
              grp.position.x = cand2X; grp.position.z = cand2Z;
            }
          }
        }
      }
    };
    yieldOne(heroine);
    for (let i = 0; i < boarders.length; i++) yieldOne(boarders[i].g);
    for (let i = 0; i < teachers.length; i++) yieldOne(teachers[i].g);
    for (let i = 0; i < students.length; i++) {
      if (students[i].role === 'road' || students[i].role === 'dorm' || students[i].role === 'canteen') yieldOne(students[i].g);
    }
  }

  // 幼儿园后院双人秋千柔和随风摇荡
  for (let i = 0; i < swingPivots.length; i++) {
    const sw = swingPivots[i];
    const amp = weatherMode === 'rain' ? 0.28 : 0.09;
    sw.piv.rotation.x = Math.sin(animMs * 0.0022 + sw.phase) * amp;
  }
  // 向导脚底金环与头顶标记：慢逛模式下远处彻底安静不悬大叹号与金环，走近 (<11m) 或设为导航目标才柔和显现；开启跑酷时按原样常显
  const quietWalk = walkOn && !parkourModeOn;
  const momentQuiet = Boolean(memoryMoments && memoryMoments.isActive());
  for (let i = 0; i < npcRings.length; i++) {
    const nr = npcRings[i];
    const dPlayer = walkOn ? Math.hypot(walkPos.x - nr.npc.x, walkPos.z - nr.npc.z) : 99;
    const isTarget = npcQuestTargetId === nr.npc.id;
    const showRing = walkOn && (!quietWalk || dPlayer < 10.5 || isTarget);
    nr.ring.visible = showRing;
    if (showRing) {
      const s = (quietWalk && !isTarget ? 0.72 : 0.92) + Math.sin(now * 0.0035 + nr.phase) * 0.14;
      nr.ring.scale.set(s, s, 1);
    }
  }
  // 全校行走师生实时迈腿摆臂动画（自动画质降档时阶梯降低远处人群更新频次，避让自定义姿势角色！）
  _invCampus.copy(campus.matrixWorld).invert();
  _camLocalP.copy(camera.position).applyMatrix4(_invCampus);
  const farSkip = Math.max(1, dynamicQuality.farPeopleSkip || 1);
  const farDistSq = (dynamicQuality.tier >= 2 ? 24 : 28) ** 2;
  const dqTick = dynamicQuality.frameCounter;
  for (let i = 0; i < walkingPeople.length; i++) {
    const w = walkingPeople[i];
    if (!w.g.visible || w.g.userData.customPose) continue;
    if (farSkip > 1 && w.g.position.distanceToSquared(_camLocalP) > farDistSq && ((dqTick + i) % farSkip !== 0)) continue;
    const gx = w.g.position.x, gz = w.g.position.z;
    const ds = Math.hypot(gx - w.lastX, gz - w.lastZ);
    w.lastX = gx; w.lastZ = gz;
    const staff=w.g.userData.staff;
    if(staff){
      const near=w.g.position.distanceToSquared(_camLocalP)<(staff.current?23:20)**2;
      const season=getCurrentSeasonKey()==='winter'?'winter':'summer';
      if(near && !staff.variants.has(season)){
        const person=makeSculptPerson(staff.profile,season);
        staff.variants.set(season,person);
        w.g.add(person.model);
      }
      const current=near ? staff.variants.get(season) : null;
      if(staff.current!==current) {
        staff.low.forEach(child=>child.visible=!near && child!==w.g.userData.staffScarf);
        if(staff.current) staff.current.model.visible=false;
        staff.current=current;
        if(current) current.model.visible=true;
      }
      if(current){
        w.g.userData.staffScarf.visible=false;
        if(dtSim && ds<2) w.phase+=ds*4.2;
        const move=dtSim && ds<2 ? Math.min(1,ds/Math.max(.001,dt)) : 0;
        const staffSec = animMs * 0.001 + i * 0.73;
        if (move > 0.06) {
          poseWalk(current,w.phase,move,0,0,0,staffSec,staff.profile.slim);
          current.head.rotation.y+=.085*Math.sin(staffSec*1.2+w.phase*.12);
        } else {
          const dStaffPlayer = walkOn ? Math.hypot(walkPos.x - gx, walkPos.z - gz) : 99;
          if (!walkOn || dStaffPlayer > 7.2) staff.greetAt = null;
          if (walkOn && dStaffPlayer < 5.6 && staff.greetAt == null) staff.greetAt = staffSec;
          const wantStaffWave = (staff.greetAt != null && staffSec - staff.greetAt < 1.8) ? 1 : 0;
          staff.waveAmt = (staff.waveAmt || 0) + (wantStaffWave - (staff.waveAmt || 0)) * Math.min(1, dt * 5.0);
          poseStaffIdle(current, staffSec, {
            style: staff.profile.style,
            near: walkOn && dStaffPlayer < 6.8,
            wave: staff.waveAmt,
          });
        }
        continue;
      }
      w.g.userData.staffScarf.visible=season==='winter';
    }
    if (w.g.userData.walker) {
      const near=w.g.position.distanceToSquared(_camLocalP)<(IS_MOBILE?18:24)**2;
      if (dtSim && ds<3) w.phase+=ds*4.6;
      w.g.position.y=.61;
      posePupil(w,getCurrentSeasonKey(),animMs*.001,ds,dtSim,isRain,near);
      if (near) continue;
    }
    if (!dtSim) continue;
    if (ds > 0.0018 && ds < 4.5) {
      if(!w.g.userData.walker) w.phase += ds * 4.6;
      const sw = Math.sin(w.phase);
      if (w.legL) w.legL.rotation.x = sw * 0.56;
      if (w.legR) w.legR.rotation.x = -sw * 0.56;
      if (w.armL) w.armL.rotation.x = -sw * 0.42;
      if (w.armR && !w.g.userData.walker?.bag) w.armR.rotation.x = sw * 0.42;
    } else {
      if (w.legL) w.legL.rotation.x *= 0.80;
      if (w.legR) w.legR.rotation.x *= 0.80;
      if (w.armL) w.armL.rotation.x *= 0.80;
      if (w.armR && !w.g.userData.walker?.bag) w.armR.rotation.x *= 0.80;
    }
  }

  campus.updateMatrixWorld(true);
  updateGroundShadows(isSnow, dusk, isRain);
  // 10 位楼前向导 NPC 近远分级切换（<34m 雕塑精模屈肘挥手 / >36m 40 面轻量代理控面数，滞回 2m 防抖）
  {
    const npcSec = now * 0.001;
    const curSeasonKey = getCurrentSeasonKey();
    _invCampus.copy(campus.matrixWorld).invert();
    _camLocalP.copy(camera.position).applyMatrix4(_invCampus);
    for (let i = 0; i < npcRings.length; i++) {
      const nr = npcRings[i], npc = nr.npc;
      const refX = walkOn ? walkPos.x : _camLocalP.x;
      const refZ = walkOn ? walkPos.z : _camLocalP.z;
      const dCam = Math.hypot(refX - npc.x, refZ - npc.z);
      const wantNear = npc.isNear ? (dCam < 36.0) : (dCam < 34.0);
      if (wantNear !== npc.isNear) setNpcLodState(npc, wantNear, curSeasonKey);
      if (npc.badgeSprite) {
        const dPlayer = walkOn ? Math.hypot(walkPos.x - npc.x, walkPos.z - npc.z) : 99;
        const isTarget = npcQuestTargetId === npc.id;
        const hideBadge = momentQuiet || (quietWalk && dPlayer > 11.0 && !isTarget);
        npc.badgeSprite.visible = !hideBadge;
        if (!hideBadge) {
          const bScale = (quietWalk && !isTarget) ? 0.54 : 0.86;
          npc.badgeSprite.scale.set(bScale, bScale, 1);
          npc.badgeSprite.position.y = npc.badgeBaseY + Math.sin(npcSec * 2.6 + nr.phase) * 0.14;
        }
      }
      if (npc.mesh) {
        const dPlayer = walkOn ? Math.hypot(walkPos.x - npc.x, walkPos.z - npc.z) : 99;
        const targetYaw = (walkOn && dPlayer < 7.2) ? Math.atan2(walkPos.x - npc.x, walkPos.z - npc.z) : npc.ry;
        let dy = targetYaw - npc.curYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        npc.curYaw += dy * Math.min(1, dt * 4.2);
        npc.mesh.rotation.y = npc.curYaw;
        if (!walkOn || dPlayer > 7.5) npc.greetAt=null;
        if (dPlayer < 6.6 && npc.greetAt == null) npc.greetAt = npcSec;
        const wantWave = npc.greetAt != null && npcSec-npc.greetAt < 1.8 ? 1 : 0;
        npc.waveAmt += (wantWave - npc.waveAmt) * Math.min(1, dt * 5.0);
        if (npc.activeNear) {
          const npcModalEl = $('#walkNpcModal');
          const isTalking = Boolean(npcModalEl && !npcModalEl.hidden && npcModalEl.dataset.npcId === npc.id);
          poseGuide(npc.activeNear, npcSec + nr.phase * 0.5, npc.waveAmt, {
            ...npc.sculptProfile,
            near: walkOn && dPlayer < 7.2,
            talking: isTalking,
          });
        }
      }
    }
  }
  if (walkOn) {
    updateWalkOrbit(dt);

    // E 键微转头 + 阻尼柔和插值视角（彻底消除拖动顿挫和晕眩感！）
    if (walkKeys.KeyE) walkYawTarget -= 1.65 * dt;
    let yDiff = walkYawTarget - walkYaw;
    while (yDiff > Math.PI) yDiff -= Math.PI * 2;
    while (yDiff < -Math.PI) yDiff += Math.PI * 2;
    walkYaw += yDiff * Math.min(1, dt * 11.5);
    walkPitch += (walkPitchTarget - walkPitch) * Math.min(1, dt * 11.5);

    const activeRole = getActiveWalkRole();
    const roleSpdMul = activeRole.speedMul || 1.0;
    const fKey = (walkKeys.KeyW || walkKeys.ArrowUp ? 1 : 0) - (walkKeys.KeyS || walkKeys.ArrowDown ? 1 : 0);
    const rKey = (walkKeys.KeyD || walkKeys.ArrowRight ? 1 : 0) - (walkKeys.KeyA || walkKeys.ArrowLeft ? 1 : 0);
    const keyMoveActive = (fKey !== 0 || rKey !== 0);
    const joyMag = walkJoy.active ? Math.hypot(walkJoy.x, walkJoy.y) : 0;
    const usingJoy = joyMag > 0.12;
    const fIn = usingJoy ? walkJoy.y : fKey;
    const rIn = usingJoy ? walkJoy.x : rKey;
    const inMag = Math.hypot(fIn, rIn);
    // 持续移动满 2.0 秒触发 2× 自动快走（仅跑酷彩蛋开启时自动冲刺；慢逛模式普通走路保持自然步速，仍保留 Shift 手动快走与跳跃！）
    const joyElRef = $('#walkJoystick'), sprintChipRef = $('#walkSprintChip');
    if (parkourModeOn && inMag > 0.35) {
      if (window.__setWalkHelpOpen) window.__setWalkHelpOpen(false);
      if (window.__collapseModeNoticeCard) window.__collapseModeNoticeCard();
      if (walkJoy.holdStartAt <= 0) walkJoy.holdStartAt = now;
      walkJoy.holdSec = (now - walkJoy.holdStartAt) * 0.001;
      walkJoy.releaseSec = 0;
      walkJoy.fromKey = keyMoveActive && !usingJoy;
      if (walkJoy.holdSec >= 2.0) walkJoy.sprintReady = true;
    } else if (walkJoy.holdStartAt > 0 || walkJoy.sprintReady) {
      if (parkourModeOn && walkJoy.fromKey && walkJoy.releaseSec < 0.16) {
        walkJoy.releaseSec += dt;
      } else {
        walkJoy.holdStartAt = 0;
        walkJoy.holdSec = 0;
        walkJoy.releaseSec = 0;
        walkJoy.fromKey = false;
        walkJoy.sprintReady = false;
      }
    }
    const isSprint2x = parkourModeOn && walkJoy.sprintReady && walkJoy.sprintEnabled;
    if (sprintChipRef) {
      const wantHidden = !walkJoy.sprintReady;
      if (sprintChipRef.hidden !== wantHidden) {
        sprintChipRef.hidden = wantHidden;
        if (!wantHidden && window.__syncSprintChip) window.__syncSprintChip();
      }
    }
    if (joyElRef) joyElRef.classList.toggle('sprinting', isSprint2x);

    const walk1xSpd = usingJoy ? (5.2 + Math.min(1, joyMag) * 4.6) : 9.8;
    const speedMul = isSprint2x ? 2.0 : ((walkKeys.ShiftLeft || walkKeys.ShiftRight) ? 1.5 : 1.0);
    const speed = walk1xSpd * speedMul * roleSpdMul;
    let movedDist = 0, blockedMove = false;
    const prevX = walkPos.x, prevZ = walkPos.z;
    if (Math.abs(fIn) > 0.02 || Math.abs(rIn) > 0.02) {
      const len = Math.max(1, Math.hypot(fIn, rIn));
      const nf = fIn / len, nr = rIn / len;
      const fx = Math.sin(walkYaw), fz = Math.cos(walkYaw);
      const rx = -Math.cos(walkYaw), rz = Math.sin(walkYaw);
      const stepX = (fx * nf + rx * nr) * speed * dt;
      const stepZ = (fz * nf + rz * nr) * speed * dt;
      const res = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x + stepX, walkPos.z + stepZ);
      movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
      if (Math.hypot(stepX, stepZ) > 0.02 && movedDist < Math.hypot(stepX, stepZ) * 0.45) blockedMove = true;
      walkPos.x = res.x; walkPos.z = res.z;
      if (usingJoy && !walkOrbit) {
        if (!walkDragged && Math.abs(walkJoy.x) > 0.14) walkYawTarget -= walkJoy.x * 1.42 * dt;
      }
      if (!walkDragged && !walkOrbit && walkThirdPerson && now > walkLookManualUntil) {
        walkPitchTarget += (-0.18 - walkPitchTarget) * Math.min(1, dt * 3.8);
      }
    } else if (walkTarget) {
      const dx = walkTarget.x - walkPos.x, dz = walkTarget.z - walkPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.55) {
        walkTarget = null;
        walkMarker.visible = false;
      } else {
        const step = Math.min(d, 10.6 * roleSpdMul * dt);
        const nx = walkPos.x + (dx / d) * step;
        const nz = walkPos.z + (dz / d) * step;
        const res = resolveWalkPos(walkPos.x, walkPos.z, nx, nz);
        movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
        walkPos.x = res.x; walkPos.z = res.z;
        if (!walkDragged && !walkOrbit) {
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - walkYawTarget;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          walkYawTarget += diff * Math.min(1, dt * 4.5);
        }
        if (movedDist < step * 0.15) {
          blockedMove = true;
          walkTarget = null;
          walkMarker.visible = false;
        }
      }
    }
    // 移动时人物身体朝向平滑转向实际行进方向；站定时保留上次朝向，拖动屏幕可 360° 自由环看正面与穿搭
    if (movedDist > 0.002) {
      const moveYaw = Math.atan2(walkPos.x - prevX, walkPos.z - prevZ);
      let aDiff = moveYaw - walkAvatarYaw;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      walkAvatarYaw += aDiff * Math.min(1, dt * 14);
    } else if (!walkThirdPerson) {
      walkAvatarYaw = walkYaw;
    }

    walkJoy.elevBlend += ((usingJoy ? 1 : 0) - walkJoy.elevBlend) * Math.min(1, dt * 4.5);
    if (walkMarker.visible) {
      const pulse = (now * 0.0022) % 1;
      const sc = 0.85 + pulse * 1.15;
      walkRingPulse.scale.set(sc, sc, 1);
      walkRingPulse.material.opacity = (1 - pulse) * 0.78;
    }
    if (movedDist > 0.005) {
      walkBob += movedDist * (activeRole.isTeacher ? 1.02 : 1.35);
      walkAvatarPhase += movedDist * (activeRole.isTeacher ? 1.75 : 2.35);
    }

    // 三连跳竖直抛物线物理 + 第三跳 360° 空中前空翻 + 落地弹性缓冲！
    if (walkJump.y > 0 || walkJump.vy !== 0) {
      walkJump.vy -= 26.0 * dt;
      walkJump.y += walkJump.vy * dt;
      if (walkJump.flip > 0) {
        walkJump.flip = Math.min(Math.PI * 2, walkJump.flip + dt * 11.2);
      }
      if (walkJump.y <= 0) {
        walkJump.y = 0; walkJump.vy = 0; walkJump.count = 0; walkJump.flip = 0;
        walkJump.landSquash = 1.0;
        updateJumpDotsUI();
      }
    } else if (walkJump.landSquash > 0) {
      walkJump.landSquash = Math.max(0, walkJump.landSquash - dt * 6.5);
    }

    // 同步 8 位雕塑级角色替身位置、解耦朝向、脚底软阴影、三连跳前空翻、地面 2× 冲刺与雨天撑伞！
    walkAvatar.visible = walkThirdPerson;
    const lift = pathLift(walkPos.x, walkPos.z);
    walkAvatar.position.set(walkPos.x, 0.62 + lift + walkJump.y, walkPos.z);
    walkAvatar.rotation.y = walkAvatarYaw;
    const sqY = 1 - Math.sin(walkJump.landSquash * Math.PI) * 0.12;
    const sqXZ = 1 + Math.sin(walkJump.landSquash * Math.PI) * 0.06;
    walkAvatar.scale.set(sqXZ, sqY, sqXZ);

    const kAnim = 1 - Math.exp(-dt * 14);
    const isMovingNow = movedDist > 0.003;
    const inAirNow = walkJump.y > 0.05;
    if (campusAudio && typeof campusAudio.syncMovement === 'function') {
      const approxSpeed = dt > 0.0001 ? (movedDist / dt) : 0;
      const onStairsNow = Math.abs(lift) > 0.04 && Math.abs(lift) < 0.36;
      const routeProp = memoryRoutes?.getDebugState?.()?.prop || null;
      const detectSurface = (px, pz) => {
        if (weatherMode === 'snow') return 'snow';
        if (weatherMode === 'rain') return 'rain_puddle';
        if (px >= 22.0 && px <= 44.0 && pz >= 58.0 && pz <= 82.0) return 'brick';
        if (Math.abs(px) <= 10.6 && pz >= -22.5 && pz <= 19.0) return 'grass';
        if (Math.abs(px) <= 18.6 && pz >= -34.5 && pz <= 28.5) return 'track';
        if (px >= -16.0 && px <= 12.0 && pz >= 86.0 && pz <= 112.0) return 'grass';
        return 'asphalt';
      };
      campusAudio.syncMovement({
        moving: isMovingNow && !inAirNow,
        speed: approxSpeed,
        dt,
        onStairs: onStairsNow,
        pullingSuitcase: routeProp === 'suitcase',
        surface: detectSurface(walkPos.x, walkPos.z),
      });
    }
    walkAnim.move += (Number(isMovingNow) - walkAnim.move) * kAnim;
    walkAnim.air += (Number(inAirNow) - walkAnim.air) * (1 - Math.exp(-dt * 24));
    walkAnim.run += (Number(isMovingNow && isSprint2x && !inAirNow) - walkAnim.run) * kAnim;
    walkAnim.clock += dt;
    walkAnim.phase += dt * (8.4 + walkAnim.run * 5.2 + Number(speedMul > 1.35 && !isSprint2x) * 2.0) * roleSpdMul * walkAnim.move;

    walkFootShadow.position.y = 0.018 - walkJump.y;
    walkFootShadow.scale.set(1, 1, 0.74 + 0.30 * walkAnim.move);
    walkFootShadow.material.opacity = 1 / (1 + walkJump.y * 0.67);

    if (walkAvatarActiveEntry) {
      walkAvatarActiveEntry.umb.visible = (weatherMode === 'rain');
      const hasCoatOrSkirt = ['skirt', 'longcoat', 'labcoat'].includes(activeRole.profile.style);
      poseWalk(
        walkAvatarActiveEntry.parts,
        walkAnim.phase,
        walkAnim.move,
        walkAnim.run * (1 - walkAnim.air),
        walkAnim.air,
        walkJump.flip,
        walkAnim.clock,
        hasCoatOrSkirt
      );
    }

    // 校园小卖部左手手提袋轻摆动画 + 昔日小卖部阿姨轻微迎客动作 + v58 冰棍回忆同桌动画 + v59 童年奇遇搭档更新（按需载入空安全）
    if (campusShop) campusShop.update(dt, walkOn, walkAnim.phase, walkAnim.move);
    if (shopPopsicle) shopPopsicle.update(dt, animMs * 0.001);
    if (childhoodGuardians) childhoodGuardians.update(animMs * 0.001);
    if (childhoodEncounters) childhoodEncounters.update(dt, animMs * 0.001);
    window.__yanwaiHidePoolDangler = Boolean(childhoodEncounters && childhoodEncounters.summerGatherActive);
    if (window.__yanwaiShopAunt && isOldEra) {
      const distAunt = Math.hypot(walkPos.x - (-30.6), walkPos.z - (-43.25));
      const wave = distAunt < 8.0 ? Math.sin(now * 0.0065) * 0.14 : Math.sin(now * 0.0022) * 0.03;
      window.__yanwaiShopAunt.rotation.z = wave;
    }

    // 校园跑酷引擎逐帧更新（仅在显式开启「跑酷彩蛋」时驱动，关闭时 0 拾取/0 碰撞/0 延迟奖励）
    if (parkourModeOn && parkourSys) parkourSys.update(dt, walkPos, walkJump.y);

    // 漫步/跑酷相机：若处于「帮我也带一根」或「童年奇遇/童年暑假」合影态则切正面暖距镜头，否则常规第三/第一人称
    const cp = Math.cos(walkPitch);
    const poseCam = (shopPopsicle && shopPopsicle.getActiveCameraPose()) || (childhoodEncounters && childhoodEncounters.getActiveCameraPose());
    if (poseCam) {
      _walkEye.set(poseCam.cam.x, poseCam.cam.y, poseCam.cam.z).applyMatrix4(campus.matrixWorld);
      _walkLook.set(poseCam.tgt.x, poseCam.tgt.y, poseCam.tgt.z).applyMatrix4(campus.matrixWorld);
    } else if (walkThirdPerson) {
      const eb = walkJoy.elevBlend;
      const sprintRatio = walkAnim.run;
      const focus = walkOrbit?.focus || 0;
      const camYaw = walkYaw + (walkOrbit?.angle || 0);
      let camBack = THREE.MathUtils.lerp(6.1 + eb * 1.85 + sprintRatio * 0.65, 2.55, focus);
      const backDirX = -Math.sin(camYaw), backDirZ = -Math.cos(camYaw);
      for (let t = 1.0; t >= 0.35; t -= 0.15) {
        if (!isWalkBlocked(walkPos.x + backDirX * camBack * t, walkPos.z + backDirZ * camBack * t, 0.35)) {
          camBack *= t; break;
        }
      }
      const underCover = corridorZone(walkPos.x, walkPos.z);
      if (underCover) {
        camBack = Math.min(camBack, Math.min(3.2, THREE.MathUtils.lerp(3.2, 2.35, focus)));
        for (let d = 0.3; d <= camBack; d += 0.15) {
          if (isWalkBlocked(walkPos.x + backDirX * d, walkPos.z + backDirZ * d, 0.15)) { camBack = Math.max(0.75, d - 0.15); break; }
        }
      }
      const camX = walkPos.x + backDirX * camBack;
      const camZ = walkPos.z + backDirZ * camBack;
      const baseCamY = Math.max(2.45, (4.55 + eb * 1.65 + sprintRatio * 0.55) - Math.sin(walkPitch) * 2.2) + walkJump.y * 0.80;
      const focusCamY = Math.max(1.48 + lift, 1.92 + lift - Math.sin(walkPitch) * 1.25) + walkJump.y * 0.85;
      let camY = THREE.MathUtils.lerp(baseCamY, focusCamY, focus);
      if (underCover) camY = Math.min(camY, 2.72 + lift);
      _walkEye.set(camX, camY, camZ).applyMatrix4(campus.matrixWorld);
      const lookFarX = walkPos.x + Math.sin(camYaw) * (9.2 + eb * 2.5);
      const lookFarY = (1.68 - eb * 0.18) + Math.sin(walkPitch) * 6.0 + walkJump.y * 0.85;
      const lookFarZ = walkPos.z + Math.cos(camYaw) * (9.2 + eb * 2.5);
      _walkLook.set(
        THREE.MathUtils.lerp(lookFarX, walkPos.x, focus),
        THREE.MathUtils.lerp(lookFarY, 1.54 + lift + walkJump.y, focus),
        THREE.MathUtils.lerp(lookFarZ, walkPos.z, focus)
      ).applyMatrix4(campus.matrixWorld);
    } else {
      const bobY = (walkJump.y <= 0.02 && movedDist > 0.005) ? Math.sin(walkBob) * (activeRole.isTeacher ? 0.042 : 0.065) : 0;
      const eyeY = lift + (activeRole.isTeacher ? 2.68 : 2.45) + bobY + walkJump.y;
      _walkEye.set(walkPos.x, eyeY, walkPos.z).applyMatrix4(campus.matrixWorld);
      _walkLook.set(
        walkPos.x + Math.sin(walkYaw) * cp * 12,
        eyeY + Math.sin(walkPitch) * 12,
        walkPos.z + Math.cos(walkYaw) * cp * 12
      ).applyMatrix4(campus.matrixWorld);
    }
    camera.position.copy(_walkEye);
    camera.lookAt(_walkLook);

    // 阴影跟随玩家周边，并执行正交纹素网格对齐（Texel Snapping），根治静止 10 秒阴影闪烁与转身树影滑移！
    _walkWorldP.set(walkPos.x, 0.58, walkPos.z).applyMatrix4(campus.matrixWorld);
    const snapSpan = (sunLight.shadow.camera.right - sunLight.shadow.camera.left);
    const texelSize = snapSpan / Math.max(512, sunLight.shadow.mapSize.x || 1024);
    const snappedX = Math.round(_walkWorldP.x / texelSize) * texelSize;
    const snappedZ = Math.round(_walkWorldP.z / texelSize) * texelSize;
    sunLight.target.position.set(snappedX, 0.58, snappedZ);
    sunLight.target.updateMatrixWorld();
    const sunDist = 195;
    sunLight.position.set(
      snappedX + lit.sunDir.x * sunDist,
      0.58 + lit.sunDir.y * sunDist,
      snappedZ + lit.sunDir.z * sunDist
    );

    // 3D 地面金线导航实时动画 + 到达自动结算/故事路线打卡
    if (activeNavGoal) {
      updateNavLineGeometry(now);
      const gd = Math.hypot(activeNavGoal.x - walkPos.x, activeNavGoal.z - walkPos.z);
      if (gd < 5.0) {
        if (activeNavGoal.isRoute && activeRouteId) {
          const rt = WALK_ROUTES.find((r) => r.id === activeRouteId);
          if (rt) {
            const curStop = rt.stops[routeStopIdx];
            routeStopIdx++;
            if (routeStopIdx >= rt.stops.length) {
              completedRoutes.add(rt.id);
              saveRoutes();
              latestPostcardSeal = { title: '全线打卡', sub: rt.title };
              setActiveNav(null);
              showWalkToast(`🎉 走完《${rt.title}》全线！已获「全线打卡」红章，点路线面板可领足迹明信片～`, 4500);
            } else {
              const nxt = rt.stops[routeStopIdx];
              setActiveNav({ name: `${rt.title} · ${nxt.name}`, x: nxt.x, z: nxt.z, isRoute: true });
              showWalkToast(`✓ 打卡「${curStop.name}」：${curStop.note} → 下一站「${nxt.name}」`, 4200);
            }
            renderRouteUI();
          }
        } else {
          const arrived = activeNavGoal.name;
          setActiveNav(null);
          showWalkToast(`✨ 已抵达「${arrived}」`);
        }
      }
    }

    // 靠近楼门时显示该处的进入方式。
    if (now > walkDoorCooldown || blockedMove) {
      for (let i = 0; i < buildingDoors.length; i++) {
        const dr = buildingDoors[i];
        if ((dr.era === 'old' && !isOldEra) || (dr.era === 'new' && isOldEra)) continue;
        const dd = Math.hypot(dr.x - walkPos.x, dr.z - walkPos.z);
        if (dd < (blockedMove ? 4.2 : 2.9) && (dr.name !== walkLastDoorName || now > walkDoorCooldown)) {
          walkLastDoorName = dr.name;
          walkDoorCooldown = now + 6500;
          showWalkToast(dr.msg, 3400);
          break;
        }
      }
    }

    // 每 160ms 检测最近可看老照片的建筑 & 10 位楼前向导 NPC 靠近自动对话检测
    if (now - walkNearbyTick > 160) {
      walkNearbyTick = now;
      let best = null, bestD = 24;
      for (let i = 0; i < pinRegistry.length; i++) {
        const p = pinRegistry[i];
        if ((p.era === 'old' && !isOldEra) || (p.era === 'new' && isOldEra) || (p.era === 'gate_old' && isGateArch) || (p.era === 'gate_new' && !isGateArch) || !p.pinPos) continue;
        const d = Math.hypot(p.pinPos[0] - walkPos.x, p.pinPos[2] - walkPos.z);
        if (d < bestD) { bestD = d; best = p; }
      }
      walkNearbyRef = best;
      const digiCtx = childhoodEncounters ? childhoodEncounters.getNearbyContext(walkPos) : { nearEncounter: null, nearSummerEgg: false };
      const photoOverlayActive = Boolean((shopPopsicle && shopPopsicle.active) || (childhoodEncounters && (childhoodEncounters.pairPhoto || childhoodEncounters.summerModalActive)));
      const nb = $('#walkNearby'), nm = $('#walkNearbyName');
      if (nb && nm) {
        if (best && !photoOverlayActive) { nm.textContent = best.title; nb.hidden = false; }
        else { nb.hidden = true; }
      }
      let bestNpc = null, bestNpcD = 12.0;
      for (let i = 0; i < WALK_NPCS.length; i++) {
        const npc = WALK_NPCS[i];
        const d = Math.hypot(npc.x - walkPos.x, npc.z - walkPos.z);
        if (d < bestNpcD) { bestNpcD = d; bestNpc = npc; }
      }
      if (window.__setNearbyNpc) window.__setNearbyNpc(photoOverlayActive ? null : bestNpc, bestNpcD, now);
      const shopCtx = campusShop ? campusShop.getNearbyContext(walkPos, isOldEra) : { nearShop: false, loc: getShopLocationFast(isOldEra) };
      const gardenCtx = kinderGarden ? kinderGarden.getNearbyContext(walkPos, isOldEra) : { nearGarden: false };
      const spPill = $('#walkShopPill'), spNm = $('#walkShopPillName');
      const intPill = $('#walkInteriorPill'), intNm = $('#walkInteriorPillName');
      const gPill = $('#walkGardenPill');
      const poolPill = $('#walkPoolPhotoPill');
      const dgPill = $('#walkDigimonPill'), dgNm = $('#walkDigimonPillName');
      const eggPill = $('#walkSummerEggPill');
      const nearPoolSite = walkPos.x >= -42.5 && walkPos.x <= -17.0 && walkPos.z >= -39.5 && walkPos.z <= -6.0;
      const inExitCool = Boolean(interiorCtrl && interiorCtrl.isInExitCooldown());
      const nearInt = (!inExitCool && !photoOverlayActive) ? findNearbyOutdoorEntrance(walkPos.x, walkPos.z, isOldEra) : null;
      window.__nearbyInteriorEnt = nearInt;
      if (intPill && intNm) {
        if (nearInt) {
          intNm.textContent = nearInt.cfg.name;
          intPill.hidden = false;
        } else {
          intPill.hidden = true;
        }
      }
      window.__nearbyDigimonEnc = digiCtx.nearEncounter || null;
      if (eggPill) {
        eggPill.hidden = !digiCtx.nearSummerEgg || photoOverlayActive;
      }
      if (dgPill && dgNm) {
        if (window.__nearbyDigimonEnc && !photoOverlayActive) {
          dgNm.textContent = `${window.__nearbyDigimonEnc.meta.crest}童年伙伴`;
          dgPill.hidden = false;
        } else {
          dgPill.hidden = true;
        }
      }
      if (spPill && spNm) {
        if (shopCtx.nearShop && !photoOverlayActive) {
          spNm.textContent = shopCtx.loc.name;
          spPill.hidden = false;
        } else {
          spPill.hidden = true;
        }
      }
      if (gPill) {
        gPill.hidden = !gardenCtx.nearGarden || photoOverlayActive;
      }
      if (poolPill) {
        poolPill.hidden = !nearPoolSite || photoOverlayActive;
      }
      // 慢逛模式下底部只保留一个最相关主动作，保持画面清静零堆叠
      if (!parkourModeOn) {
        const navEl = $('#walkNavBanner');
        const npcPillEl = $('#walkNpcPill');
        const nearbyEl = $('#walkNearby');
        const ordered = [navEl, eggPill, dgPill, intPill, poolPill, gPill, spPill, npcPillEl, nearbyEl];
        let kept = false;
        for (let i = 0; i < ordered.length; i++) {
          const el = ordered[i];
          if (!el || el.hidden) continue;
          if (!kept) kept = true;
          else el.hidden = true;
        }
      }
    }
  } else if (tourOn && $('#view-campus').classList.contains('active')) {
    // 电影感两段无跳帧巡游：先走二次贝塞尔抬高弧线顺滑飞跃楼顶树冠，再平稳赏景；播完第 9 站平滑进入自由漫游！
    const s = TOUR_STOPS[tourIdx];
    const totalDur = s.dur || 8.2;
    if (!tourPaused && !book.open && !$('#lightbox').classList.contains('open') &&
        !$('#drawer').classList.contains('open')) tourElapsed += dt;
    updateTourProgressBar();
    frameTourView(s, _tFromPos, _tGoalTgt, _tToPos);
    if (tourFlyDur > 0 && tourElapsed < tourFlyDur) {
      const k = smoothStep(clamp01(tourElapsed / tourFlyDur));
      _tMidPos.addVectors(_tStartPos, _tFromPos).multiplyScalar(0.5);
      _tMidPos.y = Math.max(_tStartPos.y, _tFromPos.y) + 18;
      const ik = 1 - k;
      _tCurPos.set(
        ik * ik * _tStartPos.x + 2 * ik * k * _tMidPos.x + k * k * _tFromPos.x,
        ik * ik * _tStartPos.y + 2 * ik * k * _tMidPos.y + k * k * _tFromPos.y,
        ik * ik * _tStartPos.z + 2 * ik * k * _tMidPos.z + k * k * _tFromPos.z
      );
      _tCurTgt.lerpVectors(_tStartTgt, _tGoalTgt, k);
    } else {
      const k = smoothStep(clamp01((tourElapsed - tourFlyDur) / Math.max(0.8, totalDur - tourFlyDur)));
      _tCurPos.lerpVectors(_tFromPos, _tToPos, k);
      _tCurTgt.copy(_tGoalTgt);
    }
    camera.position.copy(_tCurPos);
    controls.target.copy(_tCurTgt);
    camera.lookAt(_tCurTgt);
    if (!tourPaused && tourElapsed >= totalDur) {
      if (tourIdx >= TOUR_STOPS.length - 1) {
        finishTourToWalk();
      } else {
        goTourStop(tourIdx + 1, true);
      }
    }
  } else {
    // 全局全景模式：虚拟小摇杆 + 电脑方向键/WASD 共用四向纯水平平滑平移（高度与俯角稳如泰山！）
    const fKey = (walkKeys.KeyW || walkKeys.ArrowUp ? 1 : 0) - (walkKeys.KeyS || walkKeys.ArrowDown ? 1 : 0);
    const rKey = (walkKeys.KeyD || walkKeys.ArrowRight ? 1 : 0) - (walkKeys.KeyA || walkKeys.ArrowLeft ? 1 : 0);
    const joyMag = walkJoy.active ? Math.hypot(walkJoy.x, walkJoy.y) : 0;
    const inX = joyMag > 0.08 ? walkJoy.x : rKey;
    const inY = joyMag > 0.08 ? walkJoy.y : fKey;
    if (Math.hypot(inX, inY) > 0.08) {
      if (memoryMoments && memoryMoments.isActive()) memoryMoments.handBackCamera();
      _joyFwd.set(controls.target.x - camera.position.x, 0, controls.target.z - camera.position.z);
      if (_joyFwd.lengthSq() < 1e-4) { camera.getWorldDirection(_joyFwd); _joyFwd.y = 0; }
      _joyFwd.normalize();
      _joyRight.set(-_joyFwd.z, 0, _joyFwd.x);
      const dist = camera.position.distanceTo(controls.target);
      const moveSpd = Math.max(16, Math.min(130, dist * 0.62));
      const dx = (_joyFwd.x * inY + _joyRight.x * inX) * moveSpd * dt;
      const dz = (_joyFwd.z * inY + _joyRight.z * inX) * moveSpd * dt;
      const nextTx = Math.max(-135, Math.min(135, controls.target.x + dx));
      const nextTz = Math.max(-155, Math.min(165, controls.target.z + dz));
      const adx = nextTx - controls.target.x, adz = nextTz - controls.target.z;
      controls.target.x = nextTx; controls.target.z = nextTz;
      camera.position.x += adx; camera.position.z += adz;
    }
    if (memoryMoments && memoryMoments.isActive()) memoryMoments.update(dt);
    if (memoryRoutes && memoryRoutes.isActive()) memoryRoutes.update(dt);
    if (childhoodGuardians) childhoodGuardians.update(animMs * 0.001);
    if (childhoodEncounters) childhoodEncounters.update(dt, animMs * 0.001);
    window.__yanwaiHidePoolDangler = Boolean(childhoodEncounters && childhoodEncounters.summerGatherActive);
    if (kinderGarden) kinderGarden.update(dt, animMs * 0.001);
    controls.update();
  }

  if ($('#view-campus').classList.contains('active')) {
    if (animeCameos) animeCameos.update(dt, animMs * 0.001);
    // 阴影贴图按设备与动态画质频率节流更新；暂停且场景/太阳稳定时仅在首次变化重绘，彻底杜绝静止 10 秒阴影闪烁
    const sunKey = `${sunLight.position.x.toFixed(2)},${sunLight.position.y.toFixed(2)},${sunLight.position.z.toFixed(2)}|${sunLight.target.position.x.toFixed(2)},${sunLight.target.position.z.toFixed(2)}|${weatherMode}|${isOldEra}|${isGateArch}`;
    if (sunKey !== window.__lastShadowKey) {
      window.__lastShadowKey = sunKey;
      renderer.shadowMap.needsUpdate = true;
    } else if (!paused && renderer.shadowMap.enabled) {
      shadowFrameTick = (shadowFrameTick + 1) % Math.max(1, dynamicQuality.shadowInterval || (IS_MOBILE ? 8 : 3));
      if (shadowFrameTick === 0) renderer.shadowMap.needsUpdate = true;
    }
    buildingLOD.update(dusk, teachGlow / 1.4);
    updateWaterReflection();
    renderer.render(scene, camera);
    updatePins(dusk > 0.45);
    if (mapOpen && now - mapDrawTick > 90) {
      mapDrawTick = now;
      drawMinimap();
    }
  }
}

memoryMoments = new YanwaiMemoryMoments({
  campus,
  camera,
  controls,
  isMuted: () => Boolean(window.__yanwaiSoundMuted && window.__yanwaiSoundMuted()),
  getMode: () => getCampusMode(),
  getWalkPose: () => ({ x: walkPos.x, z: walkPos.z, yaw: walkYaw, pitch: walkPitch }),
  isOldEra: () => isOldEra,
  setEra: (old, opts) => setEra(old, opts),
  setGateMode: (mode) => setGateMode(mode),
  getGateMode: () => (isGateArch ? 'arch' : 'old'),
  setFountainOff: (off) => { window.__fountainManualOff = Boolean(off); },
  getDay: () => simDay,
  setDayTemp: (d) => {
    simDay = ((d - 1 + 7) % 7) + 1;
    const db = $('#dayBtn');
    if (db) {
      db.textContent = `${DAY_NAMES[simDay]}▾`;
      db.classList.toggle('weekend', simDay >= 5);
    }
    document.querySelectorAll('#dayMenu button').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.day) === simDay);
    });
    lastClockStr = '';
    updateClockUI(simMin);
  },
  getSimMin: () => simMin,
  setSimMin: (mVal) => { simMin = Math.max(420, Math.min(1349, mVal)); updateClockUI(simMin); },
  getPaused: () => paused,
  setPaused: (v) => {
    paused = Boolean(v);
    const pb = $('#pauseBtn');
    if (pb) pb.textContent = paused ? '继续' : '暂停';
  },
  getSpeed: () => speedMult,
  setSpeed: (sp) => setSpeed(sp, false),
  getWeather: () => weatherMode,
  getWeatherManual: () => weatherManual,
  setWeatherTemp: (w) => {
    const prevManual = weatherManual;
    setWeather(w, false);
    weatherManual = prevManual;
  },
  restoreWeather: (w, man) => {
    weatherManual = Boolean(man);
    setWeather(w || 'sunny', false);
    weatherManual = Boolean(man);
  },
  getPinsVisible: () => pinsVisible,
  setPinsTemp: (v) => {
    pinsVisible = Boolean(v);
    const pb = $('#pinsBtn');
    if (pb) pb.classList.toggle('active', pinsVisible);
    if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
  },
  getDanmuEnabled: () => danmuEnabled,
  setDanmuTemp: (v) => {
    danmuEnabled = Boolean(v);
    const dtBtn = $('#danmuToggle');
    if (dtBtn) {
      dtBtn.classList.toggle('active', danmuEnabled);
      dtBtn.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关';
    }
    if (!danmuEnabled && danmuLayer) danmuLayer.innerHTML = '';
  },
  isWalkOn: () => walkOn,
  isTourOn: () => tourOn,
  setWalk: (on, spot, opts) => setWalk(on, spot, opts),
  setTour: (on, byUser) => setTour(on, byUser),
  ensureCampusView: () => {
    if (!$('#view-campus').classList.contains('active')) showView('campus');
  },
  enterWalkAt: (pose) => {
    setWalk(true, null, { pose, keepMoment: true });
  },
  ensureWalkSafePos: () => {
    if (!walkOn) return;
    const safe = findNearestSafeWalkPos(walkPos.x, walkPos.z);
    walkPos.x = safe.x;
    walkPos.z = safe.z;
  },
  getBoarders: () => boarders,
  syncBoardersOnce: (dVal, mVal) => {
    if (typeof window.__syncBoardersAt === 'function') window.__syncBoardersAt(dVal, mVal);
  },
  captureClean3dFrame: () => (window.__yanwaiCaptureClean3d ? window.__yanwaiCaptureClean3d() : null),
  openPostcard: (opts) => {
    if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true, opts);
  },
  showToast: (msg, ms) => showWalkToast(msg, ms || 3000),
  onMomentChanged: id => {
    document.querySelectorAll('[data-quick-scene]').forEach(btn => {
      const current = id === 'sunday_back' ? 'friday_home' : MOMENT_DEFS[id]?.group==='bells'?'break_time':id;
      btn.setAttribute('aria-pressed', String(btn.dataset.quickScene === current));
    });
    updateClockUI(simMin);
    if (tourReady) updateTourBar();
  },
});
const memoryRoutes = new YanwaiMemoryRoutesController({
  campus,
  camera,
  controls,
  walkAvatar,
  dismissalDemo,
  pathLift,
  isWalkBlocked,
  getPhotos,
  openLightbox,
  getMode: () => getCampusMode(),
  getWalkPose: () => ({ x: walkPos.x, z: walkPos.z, yaw: walkYaw, pitch: walkPitch }),
  getWalkThirdPerson: () => walkThirdPerson,
  setWalkThirdPerson: (v) => setWalkViewMode(Boolean(v)),
  isOldEra: () => isOldEra,
  setEra: (old, opts) => setEra(old, opts),
  getGateMode: () => (isGateArch ? 'arch' : 'old'),
  getDay: () => simDay,
  setDayTemp: (d) => {
    simDay = ((d - 1 + 7) % 7) + 1;
    const db = $('#dayBtn');
    if (db) {
      db.textContent = `${DAY_NAMES[simDay]}▾`;
      db.classList.toggle('weekend', simDay >= 5);
    }
    document.querySelectorAll('#dayMenu button').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.day) === simDay);
    });
    lastClockStr = '';
    updateClockUI(simMin);
  },
  getSimMin: () => simMin,
  setSimMin: (mVal) => { simMin = Math.max(420, Math.min(1349, mVal)); updateClockUI(simMin); },
  getPaused: () => paused,
  setPaused: (v) => {
    paused = Boolean(v);
    const pb = $('#pauseBtn');
    if (pb) pb.textContent = paused ? '继续时间' : '暂停时间';
  },
  getSpeed: () => speedMult,
  setSpeed: (sp) => setSpeed(sp, false),
  getWeather: () => weatherMode,
  getWeatherManual: () => weatherManual,
  setWeatherTemp: (w) => {
    const prevManual = weatherManual;
    setWeather(w, false);
    weatherManual = prevManual;
  },
  restoreWeather: (w, man) => {
    weatherManual = Boolean(man);
    setWeather(w || 'sunny', false);
    weatherManual = Boolean(man);
  },
  getPinsVisible: () => pinsVisible,
  setPinsTemp: (v) => {
    pinsVisible = Boolean(v);
    const pb = $('#pinsBtn');
    if (pb) pb.classList.toggle('active', pinsVisible);
    if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
  },
  getDanmuEnabled: () => danmuEnabled,
  setDanmuTemp: (v) => {
    danmuEnabled = Boolean(v);
    const dtBtn = $('#danmuToggle');
    if (dtBtn) {
      dtBtn.classList.toggle('active', danmuEnabled);
      dtBtn.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关';
    }
    if (!danmuEnabled && danmuLayer) danmuLayer.innerHTML = '';
  },
  isWalkOn: () => walkOn,
  isTourOn: () => tourOn,
  setWalk: (on, spot, opts) => setWalk(on, spot, opts),
  setTour: (on, byUser) => setTour(on, byUser),
  ensureCampusView: () => {
    if (!$('#view-campus').classList.contains('active')) showView('campus');
  },
  exitActiveMoment: () => {
    if (memoryMoments && memoryMoments.isActive()) memoryMoments.exit(false);
  },
  syncBoardersOnce: (dVal, mVal) => {
    if (typeof window.__syncBoardersAt === 'function') window.__syncBoardersAt(dVal, mVal);
  },
  poseRouteAvatar: (dt, isMoving, speedNorm) => {
    if (!walkAvatarActiveEntry) setWalkRole(walkRoleId, false);
    if (!walkAvatarActiveEntry) return;
    if (isMoving) walkAvatarPhase += dt * (7.2 * Math.max(0.7, speedNorm || 1.0));
    poseWalk(walkAvatarActiveEntry.parts, walkAvatarPhase, isMoving ? 1 : 0, speedNorm > 1.3 ? 0.5 : 0, 0, 0, animMs * 0.001, true);
  },
  openShopMenu: () => {
    if (typeof window.__openShopPanel === 'function') window.__openShopPanel();
  },
  enterInterior: (id, opts = {}) => enterBuildingInterior(id, opts),
  openPostcard: (opts) => {
    if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true, opts);
  },
  showToast: (msg, ms) => showWalkToast(msg, ms || 3000),
});

// ===== v81 五大建筑真三维室内漫游按需挂载（严格懒加载：首屏/纯相册/未进室内绝不加载室内模块与 GLB）=====
let interiorCtrl = null;
let interiorLoadPromise = null;
async function ensureInteriorController() {
  if (interiorCtrl) return interiorCtrl;
  if (!interiorLoadPromise) {
    interiorLoadPromise = import('./campus-interiors.js?v=98').then(({ YanwaiInteriorController }) => {
      interiorCtrl = new YanwaiInteriorController({
        renderer,
        camera,
        controls,
        getQuality: () => (typeof qualityMode === 'string' ? qualityMode : 'standard'),
        getSimMin: () => simMin,
        getWeatherMode: () => weatherMode,
        isOldEra: () => isOldEra,
        getSunDir: () => {
          const v = sunLight.position.clone().normalize();
          return [Number(v.x.toFixed(3)), Number(v.y.toFixed(3)), Number(v.z.toFixed(3))];
        },
        getMode: () => getCampusMode(),
        getWalkPose: () => ({ x: walkPos.x, z: walkPos.z, yaw: walkYaw, pitch: walkPitch }),
        getWalkRole: () => getActiveWalkRole(),
        getSeason: getCurrentSeasonKey,
        getPinsVisible: () => pinsVisible,
        getPhotos,
        openLightbox,
        getShopCoins: readParkourCoinsNow,
        buyShopItem: (itemId) => (campusShop ? campusShop.buyItem(itemId) : null),
        openShopMenu: () => { if (typeof window.__openShopPanel === 'function') window.__openShopPanel(); },
        openPostcard: (opts) => { if (window.__yanwaiOpenPostcard) window.__yanwaiOpenPostcard(true, opts); },
        showToast: (msg, ms) => showWalkToast(msg, ms || 3000),
        onEnterInterior: () => {
          for(const id of ['walkToast','walkShopPanel']){
            const el=document.getElementById(id);
            el.hidden=true;
            $('#stage').appendChild(el);
          }
          $('#walkToast').setAttribute('role','status');
          setMapOpen(false);
          if (mapOpen) { mapOpen = false; const mp = $('#walkMapWrap'); if (mp) mp.hidden = true; }
          const mrDeck = document.getElementById('memoryRouteDeck');
          if (mrDeck && memoryRoutes?.isActive()) mrDeck.hidden = true;
          pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
        },
        onExitInterior: (payload, saved) => {
          for(const id of ['walkToast','walkShopPanel']){
            const el=document.getElementById(id);
            el.hidden=true;
            $('#walkHud').appendChild(el);
          }
          const mrDeck = document.getElementById('memoryRouteDeck');
          if (payload.fromRoute && memoryRoutes?.isActive()) {
            if (mrDeck) mrDeck.hidden = false;
            memoryRoutes.applyInteriorHandoff(payload);
            return;
          }
          if (saved && saved.mode === 'walk') {
            const rawP = payload.returnPose || saved.walkPose;
            const safeP = rawP ? { ...rawP, ...findNearestSafeWalkPos(rawP.x, rawP.z) } : rawP;
            setWalk(true, null, { pose: safeP });
          } else if (payload.returnPose) {
            const safeP = { ...payload.returnPose, ...findNearestSafeWalkPos(payload.returnPose.x, payload.returnPose.z) };
            setWalk(true, null, { pose: safeP });
          } else if (saved) {
            camera.position.copy(saved.camPos);
            controls.target.copy(saved.camTgt);
            controls.update();
          }
          if (payload.interiorId === 'shop' && payload.shopPickedItem) {
            const picked = payload.shopPickedItem;
            ensureWalkExtrasAsync().then(() => {
              if (shopPopsicle) shopPopsicle.start(picked === 'greenice' ? 'yw_greenice' : 'yw_pudding');
            });
            showWalkToast(picked === 'greenice' ? '🍏 手里拿着绿舌头冰棍走出了小卖部！' : '🍦 手里拿着小布丁走出了小卖部！', 3200);
          }
        },
      });
      window.__yanwaiOnInteriorEraChanged = (oldFlag) => {
        if (interiorCtrl && interiorCtrl.isActive()) interiorCtrl.onEraChanged(oldFlag);
      };
      return interiorCtrl;
    });
  }
  return interiorLoadPromise;
}

async function enterBuildingInterior(id, opts = {}) {
  showView('campus');
  const ctrl = await ensureInteriorController();
  return ctrl.enter(id, opts);
}

function openInteriorPickerModal() {
  let modal = document.getElementById('interiorPickerModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'interiorPickerModal';
    modal.className = 'card-modal interior-picker-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', '走进盐外五大建筑室内');
    modal.innerHTML = `
      <div class="card-dialog interior-picker-dialog">
        <div class="card-dialog-head">
          <div>
            <h3>🚪 走进建筑室内</h3>
            <p>教学楼与宿舍可从一楼走到二楼，也可直达房间。楼层与走廊为回忆示意。</p>
          </div>
          <button id="interiorPickerClose" type="button" class="btn-icon" aria-label="关闭">✕</button>
        </div>
        <div class="interior-picker-list">
          ${INTERIOR_LIST.map((it) => `
            <button type="button" class="interior-pick-card" data-int-id="${it.id}">
              <strong>${it.fullName}${['classroom','dorm'].includes(it.id)?' · 走廊与楼梯':''}</strong>
              <span class="interior-pick-badge">${it.badge}</span>
              <p>${it.note}</p>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
    modal.querySelector('#interiorPickerClose')?.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    modal.querySelectorAll('.interior-pick-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.intId;
        close();
        const cfg = getInteriorConfig(targetId);
        const ent = cfg?.outdoorEntrances?.find(e=>!e.era || e.era === (isOldEra?'old':'new'));
        enterBuildingInterior(targetId, { entrance: ent });
      });
    });
  }
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

$('#walkInteriorPill')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const near = window.__nearbyInteriorEnt;
  if (near) enterBuildingInterior(near.interiorId, { entrance: near.entrance });
});
$('#walkInteriorMenuBtn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (window.__setWalkMoreOpen) window.__setWalkMoreOpen(false);
  openInteriorPickerModal();
});

window.__yanwaiInteriors = {
  enter: (id, opts = {}) => enterBuildingInterior(id, opts),
  exit: (opts = {}) => (interiorCtrl ? interiorCtrl.exit(opts) : { ok: false, reason: 'not_loaded' }),
  isActive: () => Boolean(interiorCtrl && interiorCtrl.isActive()),
  isLoaded: () => Boolean(interiorCtrl),
  getState: () => (interiorCtrl ? interiorCtrl.getDebugState() : { active: false, loaded: false, loadCount: 0, enterCount: 0 }),
  trigger: (actId) => (interiorCtrl ? interiorCtrl.triggerInteraction(actId) : { ok: false, reason: 'not_loaded' }),
  setThirdPerson: (on) => { if (interiorCtrl) interiorCtrl.setThirdPerson(on); },
  setPoseForTest: (x, z, yaw, pitch) => (interiorCtrl ? interiorCtrl.setPoseForTest(x, z, yaw, pitch) : false),
  syncEnvForTest: () => (interiorCtrl ? interiorCtrl.syncEnvForTest() : null),
  testMove: (dx, dz) => (interiorCtrl ? interiorCtrl.testMoveAttempt(dx, dz) : null),
  openPicker: () => openInteriorPickerModal(),
};
window.__yanwaiMemoryRoutes = memoryRoutes;
window.__yanwaiStartDismissalDemo = (segIdx = 0) => {
  if (interiorCtrl?.isActive()) interiorCtrl.exit({ instant: true });
  showView('campus');
  return memoryRoutes.startDismissalDemo(segIdx);
};
window.__yanwaiOpenMemoryRoute = (id, opts = {}) => {
  if(interiorCtrl?.isActive()) interiorCtrl.exit({instant:true});
  showView('campus');
  return memoryRoutes.start(id, opts);
};
window.__yanwaiOpenMemoryRoutePicker = () => {
  showView('campus');
  memoryRoutes.openPicker();
};

controls.addEventListener('start', () => {
  if (memoryMoments && memoryMoments.isActive()) memoryMoments.handBackCamera();
  if (memoryRoutes && memoryRoutes.isActive()) memoryRoutes.onUserCameraControl();
});

{
  window.__yanwaiOpenMoment = (id, opts = {}) => {
    if(interiorCtrl?.isActive()) interiorCtrl.exit({instant:true});
    showView('campus');
    if (memoryRoutes && memoryRoutes.isActive()) memoryRoutes.exit(false);
    if (memoryMoments) memoryMoments.open(id, opts);
  };
  window.__yanwaiSetYearGateHint = (yr) => {
    if (yr === 2019 || yr === 2020) {
      setEra(true, { gate: 'arch' });
    }
  };
  window.__yanwaiJumpTo3DTarget = (target, showBackBtn = false) => {
    showView('campus');
    if (memoryMoments?.isActive()) memoryMoments.exit(true);
    switchCampusMode('overview');
    if (mapOpen) setMapOpen(false, true);
    if (target.era === 'old') setEra(true, { gate: target.gate || undefined });
    else if (target.era === 'new') setEra(false, { gate: target.gate || 'arch' });
    else if (target.gate) setGateMode(target.gate);
    if (Number.isFinite(target.time)) { simMin = target.time; updateClockUI(simMin); }
    campus.updateMatrixWorld(true);
    resize();
    controls.target.fromArray(target.tgt).applyMatrix4(campus.matrixWorld);
    camera.position.fromArray(target.cam).applyMatrix4(campus.matrixWorld);
    controls.update();
    const backBtn = $('#returnToPhotoBtn');
    if (backBtn) backBtn.hidden = !showBackBtn;
    $('#stage').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };
  window.__yanwaiVisit3DPlace = (key) => {
    const lm = UNIFIED_LANDMARKS.find((x) => x.key === key);
    if (!lm) { showView('campus'); return; }
    const useNewLib = (key === 'library' && !isOldEra);
    const cam = useNewLib ? [-12, 14, -22] : lm.camera[0];
    const tgt = useNewLib ? [-32, 3, -24] : lm.camera[1];
    window.__yanwaiJumpTo3DTarget({
      cam, tgt,
      era: key === 'pool' || key === 'kinder' ? 'old' : null,
    }, false);
    $('#btnModeOverview')?.focus({ preventScroll: true });
  };
  const q = new URLSearchParams(location.search);
  if (q.get('day')) {
    const dv = Number(q.get('day'));
    if (dv >= 1 && dv <= 7) setDay(dv, false);
  }
  const hasCustomWeather = Boolean(q.get('weather'));
  if (q.get('weather') === 'rain') setWeather('rain', true);
  else if (q.get('weather') === 'blossom') setWeather('blossom', true);
  else if (q.get('weather') === 'autumn') setWeather('autumn', true);
  else if (q.get('weather') === 'snow') setWeather('snow', true);
  else if (q.get('weather') === 'sunny') setWeather('sunny', true);
  if (q.get('pins') === '0') {
    pinsVisible = false;
    $('#pinsBtn').classList.remove('active');
    pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
  }
  if (q.get('danmu') === '0') {
    danmuEnabled = false;
    const dtBtn = $('#danmuToggle');
    if (dtBtn) { dtBtn.classList.remove('active'); dtBtn.textContent = '弹幕 关'; }
    if (danmuLayer) danmuLayer.innerHTML = '';
  }
  if (isInitialCampusEntry) {
    if (q.get('view') && ['campus', 'timeline', 'places', 'history', 'alumni', 'my'].includes(q.get('view'))) {
      showView(q.get('view'), null, { skipHistory: true });
    } else if (q.get('album')) {
      showView('alumni', null, { skipHistory: true });
    }
  }
  if (q.get('t')) simMin = Math.max(435, Math.min(1349, Number(q.get('t')) || 435));
  if (q.get('era') === 'new') setEra(false);
  if (q.get('speed')) {
    const sp = Number(q.get('speed'));
    if ([1, 2, 5].includes(sp)) setSpeed(sp, false);
  }
  if (q.get('pause') === '1') { paused = true; $('#pauseBtn').textContent = '继续时间'; }
  if (q.get('gate') === 'arch' || q.get('gate') === 'old') { setGateMode(q.get('gate')); }
  // v69 ResizeObserver 动态计算 3D 画布高度（适配 1920/1440/1366/1280/1093 短屏及手机端，确保首屏导览条 0 截断！）
  const syncStageHeight = () => {
    const stageEl = $('#stage');
    const viewCampus = $('#view-campus');
    if (!stageEl || !viewCampus || !viewCampus.classList.contains('active')) return;
    const top = Math.max(0, stageEl.getBoundingClientRect().top);
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const isDesktop = window.innerWidth >= 861;
    const reserve = isDesktop ? (vh <= 650 ? 6 : 12) : 10;
    const shortLandscape = vh <= 500 && window.innerWidth >= 560;
    const normalMin = isDesktop ? (vh <= 640 ? 340 : 400) : 240;
    const minH = shortLandscape ? (isDesktop ? 200 : 170) : normalMin;
    const maxH = document.body.classList.contains('campus-wide') ? 980 : (isDesktop ? 860 : 760);
    const h = Math.round(Math.max(minH, Math.min(maxH, vh - top - reserve)));
    document.documentElement.style.setProperty('--stage-h', `${h}px`);
    resize();
  };
  window.__syncStageHeight = syncStageHeight;

  // v89：漫游模式下数秒无操作自动轻淡出非必要控件，触屏/移动/按键即恢复
  {
    let walkAutoFadeEnabled = true;
    let walkIdleTimer = null;
    let walkIdleFaded = false;
    let lastPtrX = -999, lastPtrY = -999;

    const hasWalkPanelOpen = () => {
      const sels = [
        '#walkMoreMenu', '#walkShopPanel', '#walkQuestPanel', '#walkParkourPanel',
        '#walkRoutePanel', '#walkStampPanel', '#walkGardenPanel', '#walkDigimonPanel',
        '#walkNpcModal', '#walkDigimonModal', '#walkHelpCard', '#walkMinimapBox',
      ];
      return sels.some((s) => {
        const el = $(s);
        return Boolean(el && !el.hidden);
      });
    };

    const setWalkIdleVisual = (faded) => {
      walkIdleFaded = Boolean(faded);
      const stg = $('#stage');
      if (stg) stg.classList.toggle('walk-hud-idle', walkIdleFaded);
    };

    const clearWalkIdle = () => {
      if (walkIdleTimer) { clearTimeout(walkIdleTimer); walkIdleTimer = null; }
      setWalkIdleVisual(false);
    };

    const scheduleWalkIdle = () => {
      if (walkIdleTimer) { clearTimeout(walkIdleTimer); walkIdleTimer = null; }
      if (!walkOn || !walkAutoFadeEnabled) return;
      const delay = Math.max(200, Number(window.__yanwaiWalkIdleMs) || 4000);
      walkIdleTimer = setTimeout(() => {
        walkIdleTimer = null;
        if (!walkOn || !walkAutoFadeEnabled) return;
        const moving = walkJoy.active || Object.values(walkKeys).some(Boolean);
        if (moving || hasWalkPanelOpen() || $('#stage')?.classList.contains('hud-clean')) {
          scheduleWalkIdle();
          return;
        }
        setWalkIdleVisual(true);
      }, delay);
    };

    const markWalkActive = () => {
      if (walkIdleFaded) setWalkIdleVisual(false);
      if (walkOn && walkAutoFadeEnabled) scheduleWalkIdle();
    };

    window.__yanwaiSetWalkAutoFade = (on) => {
      walkAutoFadeEnabled = Boolean(on);
      if (!walkAutoFadeEnabled) clearWalkIdle();
      else if (walkOn) scheduleWalkIdle();
    };
    window.__yanwaiMarkWalkActive = markWalkActive;
    window.__yanwaiClearWalkIdle = clearWalkIdle;
    window.__yanwaiGetWalkIdleState = () => ({
      walkOn,
      enabled: walkAutoFadeEnabled,
      faded: walkIdleFaded,
    });

    const stageEl = $('#stage');
    if (stageEl) {
      stageEl.addEventListener('pointerdown', markWalkActive, { passive: true });
      stageEl.addEventListener('touchstart', markWalkActive, { passive: true });
      stageEl.addEventListener('pointermove', (e) => {
        if (!walkOn) return;
        if (Math.hypot(e.clientX - lastPtrX, e.clientY - lastPtrY) >= 5) {
          lastPtrX = e.clientX; lastPtrY = e.clientY;
          markWalkActive();
        }
      }, { passive: true });
      stageEl.addEventListener('wheel', markWalkActive, { passive: true });
    }
    window.addEventListener('keydown', () => { if (walkOn) markWalkActive(); }, { passive: true });
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => requestAnimationFrame(syncStageHeight));
    ['.site-header', '.campus-head', '.campus-toolbar'].forEach((sel) => {
      const el = $(sel);
      if (el) ro.observe(el);
    });
  }
  window.addEventListener('resize', () => requestAnimationFrame(syncStageHeight));
  requestAnimationFrame(syncStageHeight);
  if (q.get('walk') === '1') { setWalk(true, q.get('spot') || 'avenue'); }
  if (q.get('cam')) {
    const v = q.get('cam').split(',').map(Number);
    if (v.length === 6 && v.every(Number.isFinite)) {
      tourOn = false;
      camera.position.set(v[0], v[1], v[2]);
      controls.target.set(v[3], v[4], v[5]);
      controls.update();
    }
  }
  if (q.get('tour') === '0' || q.get('pause') === '1' || q.get('walk') === '1') tourOn = false;
  if (q.get('tour') === '1') { tourOn = true; tourIdx = Math.max(0, Math.min(TOUR_STOPS.length - 1, Math.trunc(Number(q.get('stop'))) || 0)); }
  if (tourOn) {
    campus.updateMatrixWorld(true);
    const s0 = TOUR_STOPS[tourIdx] || TOUR_STOPS[0];
    resize();
    frameTourView(s0, camera.position, controls.target, _tToPos);
    controls.update();
    _tStartPos.copy(camera.position);
    _tStartTgt.copy(controls.target);
    tourFlyDur = 0;
    if (!hasCustomWeather && !q.get('cam') && q.get('intro') !== '0' && !paused && !walkOn) {
      syncTourSeasonForStop(tourIdx);
    }
  }
  const reqMoment = q.get('moment');
  const reqRoute = q.get('route');
  if (reqRoute && (VALID_MEMORY_ROUTE_IDS.includes(reqRoute) || reqRoute === 'dismissal20')) {
    const reqStopNum = Number(q.get('stop'));
    const stopIndex = Number.isFinite(reqStopNum) && reqStopNum >= 1 ? reqStopNum - 1 : 0;
    memoryRoutes.start(reqRoute, { stopIndex, updateUrl: false });
  } else if (reqMoment && VALID_MOMENT_IDS.includes(reqMoment)) {
    const reqEra = q.get('era') === 'new' ? 'new' : (q.get('era') === 'old' ? 'old' : undefined);
    memoryMoments.open(reqMoment, { era: reqEra, instant: true, respectPause: q.get('pause') === '1' });
  }
  updateTourBar();
}
window.__yanwaiDebug = {
  setEra: (old, opts) => setEra(old, opts),
  setGateMode: (mode) => setGateMode(mode),
  getGateMode: () => (isGateArch ? 'arch' : 'old'),
  setFountainOff: (off) => { window.__fountainManualOff = Boolean(off); },
  setWeather: (m) => setWeather(m, true),
  setSimMin: (m) => { simMin = Math.max(420, Math.min(1349, m)); updateClockUI(simMin); },
  setWalk: (on, spot) => setWalk(on, spot),
  setWalkRole: (id) => setWalkRole(id, true),
  getWalkRole: () => getActiveWalkRole(),
  getNpcList: () => WALK_NPCS.map((n) => ({ id: n.id, name: getNpcDisplayName(n), x: n.x, z: n.z, met: metNpcs.has(n.id), blocked: isWalkBlocked(n.x, n.z, 0.35, false) })),
  openNpcById: (id) => { const n = WALK_NPCS.find((x) => x.id === id); if (n && window.__openNpcDialog) window.__openNpcDialog(n, false); },
  walkTo: (x, z) => {
    const g = clampWalkGoal(x, z);
    if (g) { walkTarget = g; walkMarker.position.set(g.x, 0.67, g.z); walkMarker.visible = true; }
    return g;
  },
  setWalkPose: (x, z, yaw, pitch = 0.04) => {
    walkPos.set(x, 0, z); walkYaw = walkYawTarget = walkAvatarYaw = yaw; walkPitch = walkPitchTarget = pitch; resetWalkOrbit(); walkTarget = null; walkMarker.visible = false;
  },
  setWalkView: (thirdPerson) => setWalkViewMode(thirdPerson),
  getMode: () => getCampusMode(),
  switchMode: (m, opts) => switchCampusMode(m, opts),
  toggleWalkOrbit: () => toggleWalkOrbit(),
  getOrbitState: () => walkOrbit ? { time: Number(walkOrbit.time.toFixed(3)), angle: Number(walkOrbit.angle.toFixed(3)), focus: Number(walkOrbit.focus.toFixed(3)), paused: Boolean(walkOrbit.paused), returning: walkOrbit.returnAngle !== undefined } : null,
  finishTourNow: () => {
    if (!tourOn) switchCampusMode('tour', { stop: TOUR_STOPS.length - 1 });
    tourIdx = TOUR_STOPS.length - 1;
    tourElapsed = (TOUR_STOPS[tourIdx].dur || 8.2) + 0.05;
    tourPaused = false;
  },
  dragWalkLook: (dx, dy = 0) => {
    if (!walkOn) return;
    if (walkOrbit) {
      if (!walkOrbit.paused) toggleWalkOrbit();
      walkOrbit.angle -= dx * 0.0034;
    } else {
      walkYawTarget -= dx * 0.0034;
    }
    walkPitchTarget = Math.max(-0.42, Math.min(0.56, walkPitchTarget - dy * 0.0034 * 0.85));
  },
  setWalkKey: (code, down) => {
    if (down) walkKeys[code] = true;
    else delete walkKeys[code];
  },
  getAvatarStats: () => ({
    roleId: walkRoleId,
    gender: getActiveWalkRole().gender,
    isTeacher: getActiveWalkRole().isTeacher,
    speedMul: getActiveWalkRole().speedMul,
    season: walkAvatarActiveEntry?.season || getCurrentSeasonKey(),
    umbrellaVisible: Boolean(walkAvatarActiveEntry?.umb?.visible),
    avatarYaw: Number(walkAvatarYaw.toFixed(3)),
    walkYaw: Number(walkYaw.toFixed(3)),
    runBlend: Number(walkAnim.run.toFixed(3)),
    moveBlend: Number(walkAnim.move.toFixed(3)),
    airBlend: Number(walkAnim.air.toFixed(3)),
    cachedAvatars: walkAvatarCache.size,
    hasTwinTails: Boolean(walkAvatarActiveEntry?.parts?.twinTails?.length === 2),
    hasTail: Boolean(walkAvatarActiveEntry?.parts?.tail),
  }),
  getSchoolDay: () => ({ positions: dailyLife.snapshot(), near: walkingPeople.filter(w=>w.g.visible && w.g.userData.walker?.rig?.model.visible).length }),
  getPeopleSummary: () => ({
    npcsTotal: WALK_NPCS.length,
    npcsNear: WALK_NPCS.filter((n) => n.isNear).map((n) => n.id),
    npcsWave: WALK_NPCS.filter((n) => n.waveAmt > 0.2).map((n) => ({ id: n.id, wave: Number(n.waveAmt.toFixed(2)) })),
    heroineSeason: heroineParts?.season || null,
    walkingPeople: walkingPeople.length,
    crowdSmoothVerts: P_TORSO_GEO.attributes.position.count,
  }),
  setJoy: (x, y) => { walkJoy.active = (Math.hypot(x, y) > 0.05); walkJoy.x = x; walkJoy.y = y; if (!walkOn && walkJoy.active && tourOn) setTour(false, true); },
  jump: () => triggerWalkJump(),
  getCam: () => ({ cam: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))], tgt: [Number(controls.target.x.toFixed(2)), Number(controls.target.y.toFixed(2)), Number(controls.target.z.toFixed(2))] }),
  getSoccerState: () => ({ ball: [Number(soccerMatch.bx.toFixed(2)), Number(soccerMatch.by.toFixed(2)), Number(soccerMatch.bz.toFixed(2))], mode: soccerMatch.mode, carrier: soccerMatch.carrier, players: soccerPlayers.map((p) => ({ x: Number(p.sX.toFixed(2)), z: Number(p.sZ.toFixed(2)), yaw: Number(p.sYaw.toFixed(2)), pos: p.sPos })) }),
  getDormRoadPeople: () => students.filter((s) => s.role === 'dorm').map((s) => ({ x: Number(s.g.position.x.toFixed(2)), z: Number(s.g.position.z.toFixed(2)), blocked: isWalkBlocked(s.g.position.x, s.g.position.z, 0.34, false) })),
  isBlocked: (x, z) => isWalkBlocked(x, z),
  isStaticBlockedAnyEra: (x, z, pad = 0.36) => isStaticBlockedAnyEra(x, z, pad),
  isLowCorridorCanopy: (x, z, pad = 0.6) => isLowCorridorCanopy(x, z, pad),
  openContribute: (opts) => openSiteContribute(opts),
  openDisclaimer: (open = true) => { if (window.__yanwaiSetDisclaimer) window.__yanwaiSetDisclaimer(open); },
  hasParkour: () => Boolean(parkourSys),
  getParkourMode: () => parkourModeOn,
  setParkourMode: (on, fromUser = false) => setParkourMode(on, fromUser),
  openMoment: (id, opts = {}) => (memoryMoments ? memoryMoments.open(id, opts) : false),
  exitMoment: (restore = true) => { if (memoryMoments) memoryMoments.exit(restore); },
  getMomentState: () => (memoryMoments ? memoryMoments.getDebugState() : null),
  togglePoolEra: () => { if (memoryMoments) memoryMoments.togglePoolEra(); },
  openPoolPhoto: (pinned = true) => { if (memoryMoments) { if (pinned) memoryMoments.openPoolPhotoFromWalk(); else { memoryMoments.photoHolding = true; memoryMoments.photoPinned = false; memoryMoments._showPhotoOverlay(true); } } },
  closePoolPhoto: () => { if (memoryMoments) memoryMoments.closePhotoOverlay(); },
  getBoardersVisible: () => boarders.filter((b) => b.g.visible).map((b) => ({
    x: Number(b.g.position.x.toFixed(2)),
    z: Number(b.g.position.z.toFixed(2)),
    yaw: Number(b.g.rotation.y.toFixed(2)),
    isGirl: b.isGirl,
  })),
  getNpcBadgeStates: () => WALK_NPCS.map((n, i) => ({
    id: n.id,
    badgeVisible: Boolean(n.badgeSprite && n.badgeSprite.visible),
    ringVisible: Boolean(npcRings[i] && npcRings[i].ring.visible),
  })),
  getParkourStats: () => parkourSys ? parkourSys.getHudStats() : null,
  auditParkour: () => parkourSys ? parkourSys.audit() : null,
  findNearestSpecial: () => parkourSys ? parkourSys.findNearestSpecial(walkPos) : null,
  getParkourEntities: () => parkourSys ? {
    coins: parkourSys.coinGroups.flatMap((g) => g.coins.filter((c) => !c.collected).map((c) => ({ x: c.x, y: c.y, z: c.z, offsetY: c.offsetY, big: c.big }))),
    blocks: parkourSys.specialBlocks.filter((b) => !b.collected).map((b) => ({ id: b.id, kind: b.kind, x: b.x, y: b.y, z: b.z, offsetY: b.offsetY, roadName: b.roadName })),
    activeDrops: parkourSys.activeDrops.length,
    burstParticles: parkourSys.burstParticles.length,
  } : null,
  openParkourDex: (open = true, focusItemId = null) => { if (window.__openParkourPanel) window.__openParkourPanel(open, focusItemId); },
  resetParkour: () => { if (parkourSys) { parkourSys.resetProgress(); if (window.__renderParkourPanel) window.__renderParkourPanel(); } },
  setSimDay: (d) => { simDay = d; },
  setMapOpen: (on) => setMapOpen(on, true),
  setMapBase: (mode) => setMapBaseMode(mode),
  getMapBase: () => ({ mode: mapBaseMode, satReady: isSatMinimapReady() }),
  goTourStop: (idx) => goTourStop(idx, true),
  getTourState: () => ({
    tourOn,
    tourPaused,
    tourIdx,
    totalStops: TOUR_STOPS.length,
    weatherMode,
    weatherManual,
    schedule: TOUR_SEASON_SCHEDULE.slice(),
    cycleLog: tourSeasonCycleLog.slice(),
  }),
  setNavGoal: (name, x, z) => setActiveNav(name ? { name, x, z } : null),
  unlockStamp: () => checkPhotoStampUnlock(),
  triggerToast: (msg) => showWalkToast(msg, 5000),
  spawnPlane: (progress = 0.46, routeIdx = 0) => { planeSys.spawn(progress, routeIdx); },
  getWalkState: () => ({ jumpCount: walkJump.count, flip: walkJump.flip, holdSec: walkJoy.holdSec, sprintReady: walkJoy.sprintReady, sprintEnabled: walkJoy.sprintEnabled, speedFactor: walkJoy.sprintReady && walkJoy.sprintEnabled ? 2 : 1, runBlend: Number(walkAnim.run.toFixed(3)), walkOn, walkThirdPerson, mapOpen, mapAutoOpened, role: walkRoleId, metNpcs: metNpcs.size, x: Number(walkPos.x.toFixed(2)), z: Number(walkPos.z.toFixed(2)), yaw: Number(walkYaw.toFixed(2)), avatarYaw: Number(walkAvatarYaw.toFixed(2)), pitch: Number(walkPitch.toFixed(2)), orbit: Boolean(walkOrbit), hasTarget: Boolean(walkTarget), nearby: walkNearbyRef?.title || null, stamps: unlockedStamps.size }),
  getShopState: () => (campusShop ? campusShop.getDebugSnapshot() : null),
  getShopNearby: () => (campusShop ? campusShop.getNearbyContext(walkPos, isOldEra) : { nearShop: false, loc: getShopLocationFast(isOldEra) }),
  openShopPanel: (open = true, tab = null) => { if (window.__openShopPanel) window.__openShopPanel(open, tab); },
  claimShopWelcome: async () => { await ensureWalkExtrasAsync(); return campusShop ? campusShop.claimWelcomeBonus() : null; },
  buyShopItem: async (id) => { await ensureWalkExtrasAsync(); return campusShop ? campusShop.buyItem(id) : null; },
  useShopItem: async (id) => { await ensureWalkExtrasAsync(); return campusShop ? campusShop.useOwnedItem(id) : null; },
  toggleShopBag: async () => { await ensureWalkExtrasAsync(); return campusShop ? campusShop.toggleCarryBag() : null; },
  resetShop: () => (campusShop ? campusShop.resetShopState() : null),
  triggerFirstCoinTip: () => triggerFirstCoinShopTip(),
  getLazyModuleStatus: () => ({
    parkourLoaded: Boolean(parkourSys || parkourDataMod),
    shopLoaded: Boolean(campusShop),
    gardenLoaded: Boolean(kinderGarden),
    popsicleLoaded: Boolean(shopPopsicle),
    childhoodLoaded: Boolean(childhoodGuardians || childhoodEncounters || animeCameos),
    childhoodEnabled: childhoodModeEnabled,
  }),
  getGuardians: () => (childhoodGuardians ? childhoodGuardians.getDebugSnapshot() : { enabled: childhoodModeEnabled, loaded: false }),
  getAnimeCameos: () => (animeCameos ? animeCameos.getSnapshot() : { enabled: childhoodModeEnabled, loaded: false, count: 0, actors: [] }),
  focusAnimeCameo: async (id, dist = 2.6, sideOffset = 0.35) => {
    await ensureChildhoodModulesAsync();
    const a = animeCameos ? animeCameos.actors.find((x) => x.def.id === id) : null;
    if (!a) return null;
    if (walkOn) setWalk(false);
    setTour(false, true);
    const p = a.built.root.position;
    const yaw = a.built.root.rotation.y;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const localCam = new THREE.Vector3(p.x + fx * dist + rx * sideOffset, p.y + 1.25, p.z + fz * dist + rz * sideOffset).applyMatrix4(campus.matrixWorld);
    const localTgt = new THREE.Vector3(p.x, p.y + 0.92, p.z).applyMatrix4(campus.matrixWorld);
    camera.position.copy(localCam);
    controls.target.copy(localTgt);
    controls.update();
    return { id, name: a.def.name, pos: [p.x, p.y, p.z] };
  },
  setChildhoodMode: async (on) => {
    childhoodModeEnabled = Boolean(on);
    safeSet(CHILDHOOD_STORAGE_KEY, childhoodModeEnabled ? '1' : '0');
    if (childhoodModeEnabled) {
      const mods = await ensureChildhoodModulesAsync();
      if (mods) {
        mods.childhoodGuardians.setEnabled(true);
        mods.childhoodEncounters.setEnabled(true);
        mods.animeCameos.setEnabled(true);
      }
    } else {
      if (childhoodGuardians) childhoodGuardians.setEnabled(false);
      if (childhoodEncounters) childhoodEncounters.setEnabled(false);
      if (animeCameos) animeCameos.setEnabled(false);
    }
    const btn = $('#walkChildhoodToggleBtn');
    if (btn) {
      btn.setAttribute('aria-pressed', String(childhoodModeEnabled));
      btn.textContent = childhoodModeEnabled ? '✨ 童年奇遇：开' : '✨ 童年奇遇：关';
    }
    const menuBtn = $('#walkDigimonMenuBtn');
    if (menuBtn) menuBtn.hidden = !childhoodModeEnabled;
    return childhoodModeEnabled;
  },
  setWalkPose: (x, z, yaw = Math.PI, pitch = -0.08) => {
    walkPos.set(x, 0, z);
    walkYaw = walkYawTarget = walkAvatarYaw = yaw;
    walkPitch = walkPitchTarget = pitch;
    resetWalkOrbit();
    walkTarget = null;
    walkMarker.visible = false;
  },
  getDigimonState: () => (childhoodEncounters ? childhoodEncounters.getSnapshot() : { enabled: childhoodModeEnabled, loaded: false, activeEncounters: [], seenIds: [], seenCount: 0, totalPairs: 8 }),
  rollDigimon: async (n = null) => { await ensureChildhoodModulesAsync(); return childhoodEncounters ? childhoodEncounters.rollEncounters(n) : []; },
  revealAllDigimon: async () => { await ensureChildhoodModulesAsync(); return childhoodEncounters ? childhoodEncounters.revealAllEncountersForDebug() : []; },
  startDigimonFollow: async (pairId) => { await ensureChildhoodModulesAsync(); return childhoodEncounters ? childhoodEncounters.startFollowing(pairId) : false; },
  stopDigimonFollow: (silent = true) => (childhoodEncounters ? childhoodEncounters.stopFollowing(silent) : false),
  startDigimonPhoto: async (pairId) => { await ensureChildhoodModulesAsync(); return childhoodEncounters ? childhoodEncounters.startPairPhoto(pairId) : false; },
  captureDigimonPostcard: () => (childhoodEncounters ? childhoodEncounters.capturePairPostcard() : false),
  exitDigimonPhoto: (silent = true) => (childhoodEncounters ? childhoodEncounters.exitPairPhoto(silent) : false),
  enterSummerEgg: async (autoSwitch = true) => { await ensureChildhoodModulesAsync(); return childhoodEncounters ? childhoodEncounters.enterSummerEgg(autoSwitch) : false; },
  setSummerView: (mode) => (childhoodEncounters ? childhoodEncounters.setSummerViewMode(mode) : false),
  captureSummerPostcard: () => (childhoodEncounters ? childhoodEncounters.captureSummerPostcard() : false),
  exitSummerEgg: (restore = true) => (childhoodEncounters ? childhoodEncounters.exitSummerEgg(restore) : false),
  openDigimonPanel: (open = true) => { if (window.__openDigimonPanel) window.__openDigimonPanel(open); },
  getGardenState: () => (kinderGarden ? kinderGarden.getSnapshot() : null),
  waterGarden: async (idx = 0) => { await ensureWalkExtrasAsync(); return kinderGarden ? kinderGarden.waterPot(idx) : null; },
  setGardenCrop: async (idx, cropId) => { await ensureWalkExtrasAsync(); return kinderGarden ? kinderGarden.setPotCrop(idx, cropId) : null; },
  setGardenClass: async (name) => { await ensureWalkExtrasAsync(); return kinderGarden ? kinderGarden.setClassName(name) : null; },
  openGardenPanel: (open = true) => { if (window.__openGardenPanel) window.__openGardenPanel(open); },
  startPopsicleMemory: async (id = 'yw_pudding') => { await ensureWalkExtrasAsync(); return shopPopsicle ? shopPopsicle.start(id) : null; },
  posePopsicleMemory: () => (shopPopsicle ? shopPopsicle.poseSideBySide() : null),
  swapPopsicleMemory: (id) => (shopPopsicle ? shopPopsicle.switchPopsicle(id) : null),
  takePopsiclePostcard: () => (shopPopsicle ? shopPopsicle.takeGroupPostcard() : null),
  exitPopsicleMemory: (silent = true) => (shopPopsicle ? shopPopsicle.exit(silent) : null),
  getPopsicleState: () => (shopPopsicle ? shopPopsicle.getSnapshot() : { active: false }),
  setCam: (x, y, z, tx, ty, tz, fov = null) => {
    if (walkOn) setWalk(false);
    setTour(false, true);
    if (fov !== null && Number.isFinite(fov)) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.set(x, y, z);
    controls.target.set(tx, ty, tz);
    controls.update();
  },
  setCamLocal: (x, y, z, tx, ty, tz, fov = null) => {
    if (walkOn) setWalk(false);
    setTour(false, true);
    campus.updateMatrixWorld(true);
    const wp = new THREE.Vector3(x, y, z).applyMatrix4(campus.matrixWorld);
    const wt = new THREE.Vector3(tx, ty, tz).applyMatrix4(campus.matrixWorld);
    if (fov !== null && Number.isFinite(fov)) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(wp);
    controls.target.copy(wt);
    controls.update();
  },
  setQuality: (mode) => applyQualityPreset(mode),
  getQuality: () => qualityMode,
  getRendererCount: () => window.__yanwaiRendererCount || 0,
  getQualityState: () => ({
    mode: qualityMode,
    locked: dynamicQuality.locked,
    tier: dynamicQuality.tier,
    emaFps: Number(dynamicQuality.emaFps.toFixed(1)),
    farPeopleSkip: dynamicQuality.farPeopleSkip,
    reflInterval: dynamicQuality.reflInterval,
    shadowInterval: dynamicQuality.shadowInterval,
    pixelRatio: Number(renderer.getPixelRatio().toFixed(3)),
    shadowEnabled: Boolean(renderer.shadowMap.enabled),
    useLiveRefl: waterReflectMats[0]?.uniforms?.uUseRefl?.value ?? 0,
  }),
  simulateFpsForTest: (fps = 18, frames = 40) => {
    const dtSimFps = 1 / Math.max(5, Math.min(120, Number(fps) || 30));
    let fakeNow = performance.now() + 5000;
    for (let i = 0; i < Math.max(1, Number(frames) || 1); i++) {
      fakeNow += dtSimFps * 1000;
      stepDynamicQuality(dtSimFps, fakeNow, true);
    }
    return {
      mode: qualityMode,
      locked: dynamicQuality.locked,
      tier: dynamicQuality.tier,
      emaFps: Number(dynamicQuality.emaFps.toFixed(1)),
      farPeopleSkip: dynamicQuality.farPeopleSkip,
      reflInterval: dynamicQuality.reflInterval,
      pixelRatio: Number(renderer.getPixelRatio().toFixed(3)),
      useLiveRefl: waterReflectMats[0]?.uniforms?.uUseRefl?.value ?? 0,
    };
  },
  getLightingState: () => {
    const shadowDir = new THREE.Vector3().subVectors(sunLight.position, sunLight.target.position).normalize();
    const skyDir = skyUniforms.uSunDir.value.clone().normalize();
    const dotAlign = shadowDir.dot(skyDir);
    return {
      simMin,
      weatherMode,
      qualityMode,
      sunDir: [Number(skyDir.x.toFixed(4)), Number(skyDir.y.toFixed(4)), Number(skyDir.z.toFixed(4))],
      shadowDir: [Number(shadowDir.x.toFixed(4)), Number(shadowDir.y.toFixed(4)), Number(shadowDir.z.toFixed(4))],
      sunShadowDot: Number(dotAlign.toFixed(5)),
      sunHex: '#' + sunLight.color.getHexString().toUpperCase(),
      sunIntensity: Number(sunLight.intensity.toFixed(3)),
      hemiIntensity: Number(hemiLight.intensity.toFixed(3)),
      fillIntensity: Number(fillLight.intensity.toFixed(3)),
      shadowIntensity: Number(sunLight.shadow.intensity.toFixed(3)),
      exposure: Number(renderer.toneMappingExposure.toFixed(3)),
      fogNear: Number(scene.fog.near.toFixed(1)),
      fogFar: Number(scene.fog.far.toFixed(1)),
      avenueWet: avenueDay ? Number(avenueDay.env.y.toFixed(2)) : 0,
      avenueSunOffX: avenueDay ? Number(avenueDay.state.x.toFixed(3)) : 0,
      shadowMapEnabled: renderer.shadowMap.enabled,
      shoeShadeOpacity: Number(shoeShade.material.opacity.toFixed(3)),
      treeShadeOpacity: Number(treeShade.material.opacity.toFixed(3)),
      benchShadowOpacity: Number(BENCH_SHADOW_MAT.opacity.toFixed(3)),
      vehicleShadowOpacity: Number(VEHICLE_SHADOW_MAT.opacity.toFixed(3)),
    };
  },
  getDemoTreesInfo: () => ({
    count: v90DemoTrees.length,
    specs: v90DemoTrees.map((t) => ({ ...t })),
    bannerClear: v90DemoTrees.every((t) => !(Math.abs(t.x - 17.5) < 3.6 && Math.abs(t.z - 84) < 1.5)),
  }),
  getFountainState: () => ({
    manualOff: Boolean(window.__fountainManualOff),
    ...(window.__fountainState || {}),
  }),
  getWeatherResidue: () => ({
    weatherMode,
    rainVisible: rainLines.visible,
    lightningVisible: lightningBolt.visible,
    snowFlakesVisible: snowFlakeMesh.visible,
    snowMeshesVisibleCount: snowMeshes.filter((m) => m.visible).length,
    petalVisible: petalMesh.visible,
    leafVisible: leafMesh.visible,
    autumnGroundVisible: autumnGroundMesh.visible,
    umbrellasVisibleCount: umbrellas.filter((u) => u.visible).length,
    pondIceVisibleCount: pondIceMeshes.filter((m) => m.visible).length,
    fountainIceVisible: Boolean(window.__fountainState?.iceVisible),
    avenueRainWet: avenueDay ? avenueDay.env.y : 0,
  }),
  eastSleeperPath: window.__eastSleeperPath || [],
  getSceneCounts: () => ({
    buildingDoors: buildingDoors.length,
    snowMeshes: snowMeshes.length,
    walkColliders: walkColliders.length,
    openWindows: openWindows.length,
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries,
    drawCalls: renderer.info.render.calls,
  }),
  getBodyTierMetrics: () => {
    const pSample = primaryKids[0]?.g;
    const sSample = students.find((s) => s.role === 'road')?.g || students[0]?.g;
    const tSample = teachers[0]?.g;
    const boxHeight = (obj) => {
      if (!obj) return 0;
      const prevVis = obj.visible;
      obj.visible = true;
      obj.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(obj);
      obj.visible = prevVis;
      return Number((bb.max.y - bb.min.y).toFixed(3));
    };
    return {
      tiers: BODY_TIERS,
      primary: { scale: pSample?.scale.y || 0, shoulder: pSample?.userData.shoulderWidth || 0, leg: pSample?.userData.legLength || 0, worldH: boxHeight(pSample) },
      secondary: { scale: sSample?.scale.y || 0, shoulder: sSample?.userData.shoulderWidth || 0, leg: sSample?.userData.legLength || 0, worldH: boxHeight(sSample) },
      teacher: { scale: tSample?.scale.y || 0, shoulder: tSample?.userData.shoulderWidth || 0, leg: tSample?.userData.legLength || 0, worldH: boxHeight(tSample) },
    };
  },
  getNightLightsState: () => ({
    simDay,
    simMin: Math.round(simMin),
    teachingTotal: teachingWinMats.length,
    teachingLit: teachingWinMats.filter((tm) => tm.emissiveIntensity > 0.05).length,
    dormTotal: dormWinMats.length,
    dormLit: dormWinMats.filter((dm) => dm.emissiveIntensity > 0.05).length,
    sundaySendoffVisible: sundaySendoffGroup.visible,
  }),
  getAsyncPoseSample: () => {
    const guideYaws = WALK_NPCS.map((n) => (n.activeNear?.head ? Number(n.activeNear.head.rotation.y.toFixed(4)) : null)).filter((v) => v !== null);
    const guideSeeds = WALK_NPCS.map((n) => (n.activeNear?.face?.blinkSeed ?? null)).filter((v) => v !== null);
    const walkerSeeds = walkingPeople.map((w) => w.g.userData.walker?.phaseSeed).filter((v) => typeof v === 'number');
    return {
      guideYawCount: guideYaws.length,
      guideYaws,
      uniqueGuideSeeds: new Set(guideSeeds.map((v) => v.toFixed(3))).size,
      uniqueWalkerSeeds: new Set(walkerSeeds.map((v) => v.toFixed(3))).size,
    };
  },
  getRainShelterStats: () => {
    const roamList = students.filter((s) => s.role === 'road' || s.role === 'dorm' || s.role === 'canteen');
    return {
      weatherMode,
      roamTotal: roamList.length,
      shelteredCount: roamList.filter((s) => s._rainSheltered).length,
    };
  },
  getSecondDemoAudit: () => ({ ...v92SecondDemoAudit }),
  getCompareHiddenDecorCount: () => Number(window.__yanwaiLastCompareHiddenDecorCount || 0),
  getDismissalDemoState: () => dismissalDemo.getState(),
  setPins: (v) => { pinsVisible = v; $('#pinsBtn').classList.toggle('active', v); if (!v) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); },
  traceWalk: (points) => {
    let pos = {x:points[0][0],z:points[0][1]}, steps = 0;
    for (let i=1;i<points.length;i++) {
      const dx=points[i][0]-pos.x, dz=points[i][1]-pos.z, count=Math.ceil(Math.hypot(dx,dz)/0.08);
      for (let j=0;j<count;j++) {
        const x=pos.x+dx/count,z=pos.z+dz/count;
        pos=resolveWalkPos(pos.x,pos.z,x,z);
        steps++;
        if (Math.hypot(pos.x-x,pos.z-z)>0.0001) return {steps,blocked:[x,z]};
      }
    }
    return {steps,blocked:null,end:pos};
  },
  getCorridor: (id) => {
    const g = corridorLayers.get(id);
    const leaves = vineItems.filter(v=>v.mesh.parent===g);
    const snow = snowMeshes.filter(m=>m.parent===g && m.geometry===UNIT_BOX_GEO);
    g.updateWorldMatrix(true,true);
    return { vines: leaves.map(v=>v.mesh.material.color.getHex()), snow: snow.map(m=>({
      visible: m.visible, base: +(m.getWorldPosition(new THREE.Vector3()).y-m.scale.y/2).toFixed(4)
    })), visible: g.parent.visible && (id.endsWith('_old') ? eraOld.visible : id.endsWith('_new') ? eraNew.visible : true) };
  },
  getLodStats: () => buildingLOD.getStats(),
  setLodMode: (mode, id = null) => buildingLOD.setMode(mode, id),
  auditV56: () => ({
    surroundings: v56Surroundings ? v56Surroundings.audit() : null,
    trunks: { ...v56TrunkStats },
    treePits: v56TreePits ? v56TreePits.pitCount : 0,
    waveShrubs: v56TreePits ? v56TreePits.waveCount : 0,
  }),
  showView,
  stats: () => ({
    photos: getPhotos().length,
    snowMeshes: snowMeshes.length,
    foliageItems: foliageItems.length,
    vineItems: vineItems.length,
    walkColliders: walkColliders.length,
    lampHalos: lampHalos.length,
    openWindows: openWindows.length,
    buildingDoors: buildingDoors.length,
    walkingPeople: walkingPeople.length,
    npcs: WALK_NPCS.length,
    gardenV41: window.__v41GardenCount || null,
    lodActive: buildingLOD.getStats().activeIds,
    lodLoaded: buildingLOD.getStats().loadedIds,
    stamps: unlockedStamps.size,
    glGeos: renderer.info.memory.geometries,
    glTexs: renderer.info.memory.textures,
    glCalls: renderer.info.render.calls,
    glTris: renderer.info.render.triangles,
    isMobile: IS_MOBILE,
    weatherMode,
    isOldEra,
    seasonShowcaseOn,
    walkOn,
    walkThirdPerson,
    mapOpen,
  }),
};

/* ---------- [14.5] v55 工具栏已重构为桌面单行 + 手机 5×2 严格等宽网格，零横滑箭头 ---------- */

/* ---------- [15] 极轻校园背景轻音乐（保留 5 首原序与音量均衡，升级为播放/暂停 + 独立一键静音 + 下一首三控，静音同步雷声） ---------- */
{
  const BGM_TRACKS = [
    { title: '水边的阿狄丽娜', src: './audio/03_adeline.mp3',  vol: 0.20 },
    { title: '起风了',         src: './audio/04_qifengle.mp3', vol: 0.13 },
    { title: '梦中的婚礼',     src: './audio/02_mariage.mp3',  vol: 0.20 },
    { title: '献给爱丽丝',     src: './audio/01_elise.mp3',    vol: 0.20 },
    { title: '把回忆拼好给你', src: './audio/05_huiyi.mp3',    vol: 0.13 },
  ];
  const bgmAudio = new Audio();
  bgmAudio.preload = 'metadata';
  bgmAudio.playsInline = true;
  bgmAudio.src = BGM_TRACKS[0].src;
  let bgmIdx = 0, bgmPlaying = false, bgmUserPaused = false, bgmMuted = false, bgmFadeTimer = null, bgmAutoBlocked = false;
  const btnToggle = $('#bgmToggle'), btnMute = $('#bgmMute'), btnNext = $('#bgmNext');

  const BGM_ICON_PLAY = '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7Z" fill="currentColor" stroke="none"/></svg>';
  const BGM_ICON_PAUSE = '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7ZM13.5 5H17v14h-3.5Z" fill="currentColor" stroke="none"/></svg>';
  const BGM_ICON_SOUND = '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
  let bgmDuckScale = 1.0;

  function updateBgmUI() {
    const t = BGM_TRACKS[bgmIdx];
    if (btnToggle) {
      const activePlay = bgmPlaying && !bgmMuted;
      btnToggle.setAttribute('aria-label', (bgmPlaying ? '暂停' : '播放') + ' · ' + t.title);
      btnToggle.classList.toggle('playing', activePlay);
      btnToggle.classList.toggle('need-tap', !bgmPlaying && !bgmUserPaused && !bgmMuted && bgmAutoBlocked);
      if (bgmPlaying) {
        btnToggle.innerHTML = `${BGM_ICON_PAUSE}<span id="bgmTrackName">${esc(t.title)}</span>`;
      } else if (bgmAutoBlocked && !bgmUserPaused) {
        btnToggle.innerHTML = `${BGM_ICON_SOUND}<span class="bgm-play-prefix">点此开声 · </span><span id="bgmTrackName">${esc(t.title)}</span>`;
      } else {
        btnToggle.innerHTML = `${BGM_ICON_PLAY}<span class="bgm-play-prefix">播放 · </span><span id="bgmTrackName">${esc(t.title)}</span>`;
      }
      btnToggle.title = bgmPlaying ? '点击暂停背景轻音乐' : '点击播放背景轻音乐（浏览器限制自动发声时轻点任意处即自动响起）';
    }
    if (btnMute) {
      btnMute.classList.toggle('muted', bgmMuted);
      const mIcon = bgmMuted
        ? '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="m16 9 5 6m0-6-5 6"/></svg>'
        : '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
      btnMute.innerHTML = bgmMuted ? `${mIcon}<span class="bgm-mute-txt">已静音</span>` : `${mIcon}<span class="bgm-mute-txt">静音</span>`;
      btnMute.title = bgmMuted ? '点击恢复声音' : '一键静音（同步静音雷声）';
    }
    if (typeof window.__yanwaiSyncAudioUI === 'function') {
      try { window.__yanwaiSyncAudioUI(); } catch {}
    }
  }

  function fadeVolumeTo(target, ms = 1400) {
    if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    const start = bgmAudio.volume;
    const steps = 20, stepMs = ms / steps;
    let step = 0;
    bgmFadeTimer = setInterval(() => {
      step++;
      const k = Math.min(1, step / steps);
      bgmAudio.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k >= 1) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
    }, stepMs);
  }

  let bgmVolScale = campusAudio?.getState?.()?.bgmVol ?? 0.8;
  bgmMuted = Boolean(campusAudio?.getState?.()?.allMuted);
  if (bgmMuted) {
    bgmUserPaused = true;
    bgmAudio.muted = true;
  }

  function scaledTrackVol(tr) {
    return Math.max(0, Math.min(1, (tr?.vol ?? 0.18) * bgmVolScale * bgmDuckScale));
  }

  if (campusAudio && typeof campusAudio.onBgmDuckChange === 'function') {
    campusAudio.onBgmDuckChange((isDuck) => {
      bgmDuckScale = isDuck ? 0.18 : 1.0;
      if (bgmPlaying && !bgmMuted) {
        fadeVolumeTo(scaledTrackVol(BGM_TRACKS[bgmIdx]), isDuck ? 360 : 950);
      }
    });
  }

  if (campusAudio && typeof campusAudio.onBgmPrefChange === 'function') {
    campusAudio.onBgmPrefChange(({ bgmVol, allMuted }) => {
      bgmVolScale = Number.isFinite(bgmVol) ? bgmVol : 0.8;
      const wantMute = Boolean(allMuted);
      if (wantMute !== bgmMuted) {
        bgmMuted = wantMute;
        bgmAudio.muted = bgmMuted;
        if (bgmMuted) {
          bgmUserPaused = true;
          if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
          if (bgmPlaying) { bgmAudio.pause(); bgmPlaying = false; }
        }
      }
      if (bgmPlaying && !bgmMuted) {
        bgmAudio.volume = scaledTrackVol(BGM_TRACKS[bgmIdx]);
      }
      updateBgmUI();
    });
  }

  function playTrack(idx, autoFade = true) {
    if (bgmMuted) return;
    bgmIdx = (idx + BGM_TRACKS.length) % BGM_TRACKS.length;
    updateBgmUI();
    const tr = BGM_TRACKS[bgmIdx];
    const targetVol = scaledTrackVol(tr);
    if (!bgmAudio.src.endsWith(tr.src.replace('./', ''))) {
      bgmAudio.src = tr.src;
    }
    bgmAudio.muted = bgmMuted;
    bgmAudio.volume = autoFade ? 0.01 : targetVol;
    const p = bgmAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        bgmPlaying = true;
        bgmAutoBlocked = false;
        updateBgmUI();
        if (autoFade) fadeVolumeTo(targetVol, 1500);
      }).catch(() => {
        bgmPlaying = false;
        bgmAutoBlocked = true;
        updateBgmUI();
      });
    } else {
      bgmPlaying = true;
      bgmAutoBlocked = false;
      updateBgmUI();
      if (autoFade) fadeVolumeTo(targetVol, 1500);
    }
  }

  bgmAudio.addEventListener('ended', () => {
    if (!bgmUserPaused && !bgmMuted) playTrack(bgmIdx + 1, true);
  });

  if (btnToggle) {
    btnToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (bgmPlaying) {
        bgmUserPaused = true;
        bgmPlaying = false;
        if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
        bgmAudio.pause();
        updateBgmUI();
      } else {
        bgmUserPaused = false;
        bgmMuted = false;
        bgmAudio.muted = false;
        playTrack(bgmIdx, true);
      }
    });
  }
  if (btnMute) {
    btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      const nextMute = !bgmMuted;
      bgmMuted = nextMute;
      bgmAudio.muted = bgmMuted;
      campusAudio.setAllMuted ? campusAudio.setAllMuted(bgmMuted) : campusAudio.setMuted(bgmMuted);
      if (bgmMuted) {
        bgmUserPaused = true;
        if (bgmFadeTimer) { clearInterval(bgmFadeTimer); bgmFadeTimer = null; }
        if (bgmPlaying) { bgmAudio.pause(); bgmPlaying = false; }
      } else {
        bgmUserPaused = false;
        if (!bgmPlaying) playTrack(bgmIdx, true);
      }
      updateBgmUI();
    });
  }
  if (btnNext) {
    btnNext.addEventListener('click', (e) => {
      e.stopPropagation();
      bgmUserPaused = false;
      bgmMuted = false;
      bgmAudio.muted = false;
      playTrack(bgmIdx + 1, true);
    });
  }

  // 微信与手机/桌面浏览器最强自动播放兼容（进站立即尝试 + 微信 WeixinJSBridgeReady 自动播 + 任意首次触碰/点击/按键/滚轮捕获即刻响起！）
  window.__yanwaiBgmMuted = () => bgmMuted || bgmUserPaused || !bgmPlaying;
  window.__yanwaiSoundMuted = () => bgmMuted;
  window.__yanwaiBgmControl = {
    getTracks: () => BGM_TRACKS.map((tr, idx) => ({ idx, title: tr.title })),
    getCurrentIndex: () => bgmIdx,
    isPlaying: () => Boolean(bgmPlaying && !bgmMuted),
    selectTrack: (idx) => {
      bgmUserPaused = false;
      if (bgmMuted) {
        bgmMuted = false;
        bgmAudio.muted = false;
        campusAudio.setAllMuted ? campusAudio.setAllMuted(false) : campusAudio.setMuted(false);
      }
      playTrack(idx, true);
    },
  };
  function tryAutoStart(e) {
    if (bgmMuted) return; // 红线：全部静音严格锁定，绝不因后续点击页面重新拉响！
    campusAudio.unlock();
    if (bgmUserPaused || bgmMuted || bgmPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest('#bgmBar')) return;
    playTrack(bgmIdx, true);
  }
  for (const evName of ['pointerdown', 'click', 'touchend', 'keydown', 'wheel']) {
    window.addEventListener(evName, tryAutoStart, { passive: true, capture: true });
  }
  document.addEventListener('WeixinJSBridgeReady', () => {
    if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true);
  }, false);
  // 进站立刻尝试播放，120ms 与 800ms 各补探一次（支持允许自动播的环境直接开声）
  playTrack(0, true);
  setTimeout(() => { if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true); }, 800);
  updateBgmUI();
}

/* ---------- [16] v82 单渲染器固定机位静态帧捕获接口（复用唯一 WebGLRenderer，零新建渲染器、零新增纹理、退出 100% 还原状态） ---------- */
{
  const _cmpSavedPos = new THREE.Vector3();
  const _cmpSavedTgt = new THREE.Vector3();
  const _cmpTargetPos = new THREE.Vector3();
  const _cmpTargetTgt = new THREE.Vector3();
  const _cmpPrevSize = new THREE.Vector2();

  async function captureCompareFrame(spec = {}) {
    if (!renderer || !scene || !camera) return null;
    // 1. 快照当前全部 3D 与界面状态，保证拍摄后 100% 无损恢复
    const prevOldEra = isOldEra;
    const prevGateArch = isGateArch;
    const prevWeather = weatherMode;
    const prevWeatherManual = weatherManual;
    const prevSimMin = simMin;
    const prevPaused = paused;
    const prevTourOn = tourOn;
    const prevWalkOn = walkOn;
    const prevFov = camera.fov;
    const prevAspect = camera.aspect;
    _cmpSavedPos.copy(camera.position);
    _cmpSavedTgt.copy(controls.target);
    renderer.getSize(_cmpPrevSize);
    const prevPR = renderer.getPixelRatio();

    const prevPkVis = parkourSys ? parkourSys.group.visible : false;
    const prevDanmuVis = danmuLayer ? danmuLayer.style.visibility : '';
    const savedNpcVis = [];
    const savedBadgeVis = [];
    const savedRingVis = [];
    const savedDecorVis = [];

    let dataUrl = null;
    try {
      // 2. 临时清理挡镜干扰（跑酷、弹幕、向导大叹号与金环、以及经过镜头的装饰性路人与校园生活角色）
      if (parkourSys) parkourSys.group.visible = false;
      if (danmuLayer) danmuLayer.style.visibility = 'hidden';
      const hideDecorObj = (obj) => {
        if (!obj || !obj.visible) return;
        savedDecorVis.push([obj, obj.visible]);
        obj.visible = false;
      };
      for (let i = 0; i < students.length; i++) hideDecorObj(students[i].g);
      for (let i = 0; i < boarders.length; i++) hideDecorObj(boarders[i].g);
      for (let i = 0; i < teachers.length; i++) hideDecorObj(teachers[i].g);
      for (let i = 0; i < primaryKids.length; i++) hideDecorObj(primaryKids[i].g);
      hideDecorObj(primaryTeacher);
      for (let i = 0; i < kinderKids.length; i++) hideDecorObj(kinderKids[i].g);
      hideDecorObj(kinderTeacher);
      hideDecorObj(kinderTeacher2);
      hideDecorObj(heroine);
      hideDecorObj(sundaySendoffGroup);
      for (let i = 0; i < campusLifeActors.length; i++) hideDecorObj(campusLifeActors[i].g);
      for (let i = 0; i < winterStrollers.length; i++) hideDecorObj(winterStrollers[i].g);
      for (let i = 0; i < flagGuards.length; i++) hideDecorObj(flagGuards[i].g);
      for (let i = 0; i < handheldSquad.members.length; i++) hideDecorObj(handheldSquad.members[i]);
      hideDecorObj(jumpRopeScene.tL); hideDecorObj(jumpRopeScene.tR); hideDecorObj(jumpRopeScene.jmp); hideDecorObj(jumpRopeScene.ropeLine);
      for (let i = 0; i < badmintonMatches.length; i++) {
        hideDecorObj(badmintonMatches[i].p1); hideDecorObj(badmintonMatches[i].p2); hideDecorObj(badmintonMatches[i].shuttle);
      }
      for (let i = 0; i < pingPongMatches.length; i++) {
        hideDecorObj(pingPongMatches[i].p1); hideDecorObj(pingPongMatches[i].p2); hideDecorObj(pingPongMatches[i].ball);
      }
      dailyLife.setCaptureHidden(true);
      dismissalDemo.setCaptureHidden(true);
      window.__yanwaiLastCompareHiddenDecorCount = savedDecorVis.length;
      for (let i = 0; i < WALK_NPCS.length; i++) {
        const n = WALK_NPCS[i];
        if (n.badgeSprite) {
          savedBadgeVis.push([n.badgeSprite, n.badgeSprite.visible]);
          n.badgeSprite.visible = false;
        }
        if (npcRings[i]?.ring) {
          savedRingVis.push([npcRings[i].ring, npcRings[i].ring.visible]);
          npcRings[i].ring.visible = false;
        }
        if (n.mesh && n.mesh.visible) {
          savedNpcVis.push([n.mesh, n.mesh.visible]);
          n.mesh.visible = false;
        }
      }

      // 3. 切换目标年代、校门（完整保留校门与年代解耦）、晴朗天气与明朗日光
      const wantOld = spec.era !== 'new';
      const wantGate = spec.gate || (wantOld ? 'old' : 'arch');
      setEra(wantOld, { gate: wantGate });
      setWeather(spec.weather || 'sunny', false);
      const targetMin = Number.isFinite(spec.simMin) ? spec.simMin : 615;
      simMin = targetMin;

      // 同步统一光照与天穹参数（复用 computeCampusLighting），确保同机位帧与正式场景光色完全一致
      const m = targetMin;
      const capLit = computeCampusLighting({
        simMin: m,
        weatherMode: spec.weather || 'sunny',
        isMobile: IS_MOBILE,
        qualityMode,
        camY: Array.isArray(spec.pos) ? (spec.pos[1] || 12) : 12,
        lightningFlash: 0,
      });
      const dusk = capLit.dusk;
      const studyGlow = (m >= 1110 && m <= 1350) ? 1 : 0;
      scene.background.copy(capLit.horizon);
      scene.fog.near = capLit.fogNear;
      scene.fog.far = capLit.fogFar;
      scene.fog.color.copy(capLit.fogColor);
      sunLight.target.position.set(0, 0, 0);
      sunLight.target.updateMatrixWorld();
      sunLight.position.set(capLit.sunRelX, capLit.sunRelY, capLit.sunRelZ);
      sunLight.color.copy(capLit.sunColor);
      sunLight.intensity = capLit.sunIntensity;
      sunLight.shadow.intensity = capLit.shadowIntensity;
      hemiLight.color.copy(capLit.hemiSky);
      hemiLight.groundColor.copy(capLit.hemiGround);
      hemiLight.intensity = capLit.hemiIntensity;
      fillLight.color.copy(capLit.fillColor);
      fillLight.intensity = capLit.fillIntensity;
      renderer.toneMappingExposure = capLit.exposure;
      skyUniforms.uZenith.value.copy(capLit.zenith);
      skyUniforms.uHorizon.value.copy(capLit.horizon);
      skyUniforms.uGround.value.copy(capLit.horizon).multiplyScalar(0.86);
      skyUniforms.uSunDir.value.copy(capLit.sunDir);
      skyUniforms.uSunCol.value.copy(capLit.sunColor);
      skyUniforms.uSunPower.value = capLit.sunPower;
      skyUniforms.uCloudAlpha.value = capLit.cloudAlpha;
      skyUniforms.uCloudTint.value.copy(capLit.cloudColor);

      // 4. 先就位目标相机，再同步门型/年代 LOD 并等待目标近景模型就绪，彻底根除跨年代串景
      const capW = 960;
      const capH = 640;
      campus.updateMatrixWorld(true);
      _cmpTargetPos.fromArray(spec.pos || [-10.4, 19.8, -5.2]).applyMatrix4(campus.matrixWorld);
      _cmpTargetTgt.fromArray(spec.tgt || [-33.6, 1.4, -20.8]).applyMatrix4(campus.matrixWorld);
      renderer.setPixelRatio(1);
      renderer.setSize(capW, capH, false);
      camera.aspect = capW / capH;
      camera.fov = Number(spec.fov) || 46;
      camera.position.copy(_cmpTargetPos);
      camera.lookAt(_cmpTargetTgt);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      skyDome.position.copy(camera.position);
      nightSkyGroup.position.copy(camera.position);

      if (typeof buildingLOD?.prepareForCapture === 'function') {
        await buildingLOD.prepareForCapture(dusk, studyGlow, { timeoutMs: 2500 });
      } else if (typeof buildingLOD?.update === 'function') {
        buildingLOD.update(dusk, studyGlow);
      }
      // 再次强锁门型与年代显隐，防等待期间主循环或外部状态变动
      setEra(wantOld, { gate: wantGate });
      camera.position.copy(_cmpTargetPos);
      camera.lookAt(_cmpTargetTgt);
      camera.updateMatrixWorld(true);

      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      try {
        dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      } catch (_) {
        dataUrl = null;
      }
    } finally {
      // 5. 100% 无损恢复全部校园状态、相机、LOD 与画布尺寸
      if (parkourSys) parkourSys.group.visible = prevPkVis;
      if (danmuLayer) danmuLayer.style.visibility = prevDanmuVis;
      for (const [obj, vis] of savedBadgeVis) obj.visible = vis;
      for (const [obj, vis] of savedRingVis) obj.visible = vis;
      for (const [obj, vis] of savedNpcVis) obj.visible = vis;
      for (const [obj, vis] of savedDecorVis) obj.visible = vis;
      dailyLife.setCaptureHidden(false);
      dismissalDemo.setCaptureHidden(false);

      setEra(prevOldEra, { gate: prevGateArch ? 'arch' : 'old' });
      setWeather(prevWeather, prevWeatherManual);
      simMin = prevSimMin;
      paused = prevPaused;
      tourOn = prevTourOn;
      walkOn = prevWalkOn;
      updateClockUI(simMin);

      renderer.setPixelRatio(prevPR);
      if (_cmpPrevSize.x > 0 && _cmpPrevSize.y > 0) {
        renderer.setSize(_cmpPrevSize.x, _cmpPrevSize.y, false);
      }
      camera.fov = prevFov;
      camera.aspect = prevAspect;
      camera.position.copy(_cmpSavedPos);
      controls.target.copy(_cmpSavedTgt);
      camera.updateProjectionMatrix();
      controls.update();
      skyDome.position.copy(camera.position);
      nightSkyGroup.position.copy(camera.position);
      if (typeof buildingLOD?.update === 'function') {
        const prevDusk = clamp01((prevSimMin - 1100) / 65);
        const prevStudy = (prevSimMin >= 1110 && prevSimMin <= 1350) ? 1 : 0;
        buildingLOD.syncEraVisibility?.();
        buildingLOD.update(prevDusk, prevStudy);
      }
      renderer.shadowMap.needsUpdate = true;
      if ($('#view-campus')?.classList.contains('active')) {
        renderer.render(scene, camera);
      }
    }
    return dataUrl;
  }

  window.__yanwaiCompare3D = {
    captureFrame: (spec) => captureCompareFrame(spec),
    getRendererCount: () => window.__yanwaiRendererCount || 1,
  };
}

/* ---------- [17] 成都盐外校友纪念明信片生成器（900×1200 3:4 暖纸竖版，支持实时 3D 拍照与双年代/天气标签） ---------- */
{
  const modal = $('#cardModal');
  const previewImg = $('#cardPreviewImg');
  const gradeInp = $('#cardGrade');
  const quoteInp = $('#cardQuote');
  const dlBtn = $('#cardDownloadBtn');
  const closeBtn = $('#cardCloseBtn');
  const openBtn = $('#postcardNavBtn');
  const bannerBtn = $('#postcardBannerBtn');
  const snapBtn = $('#snap3dBtn');

  let activeScene = 'photos/landmarks/lm_002.webp';
  let cached3dDataUrl = null;
  let cachedDualPayload = null; // { topUrl, bottomUrl, topLabel, bottomLabel }
  let lastCardDataUrl = '';
  let renderSeq = 0;

  function captureClean3dFrame() {
    if (interiorCtrl?.isActive()) {
      renderer.render(interiorCtrl.getActiveScene(), camera);
      return canvas.toDataURL('image/png');
    }
    // 拍照时临时清除跑酷物件、头顶大叹号/金环及镜头正前方近距挡住画面正中的向导，拍完立刻还原
    const prevPkVis = parkourSys ? parkourSys.group.visible : false;
    if (parkourSys) parkourSys.group.visible = false;
    const savedBadges = [];
    const savedRings = [];
    const savedNpcs = [];
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    const tmpNpcW = new THREE.Vector3();
    for (let i = 0; i < WALK_NPCS.length; i++) {
      const npc = WALK_NPCS[i];
      if (npc.badgeSprite) {
        savedBadges.push([npc.badgeSprite, npc.badgeSprite.visible]);
        npc.badgeSprite.visible = false;
      }
      if (npcRings[i]?.ring) {
        savedRings.push([npcRings[i].ring, npcRings[i].ring.visible]);
        npcRings[i].ring.visible = false;
      }
      if (npc.mesh && npc.mesh.visible) {
        npc.mesh.getWorldPosition(tmpNpcW);
        const toNpc = tmpNpcW.clone().sub(camera.position);
        const dist = toNpc.length();
        if (dist < 6.5 && dist > 0.01) {
          const dot = toNpc.normalize().dot(camDir);
          if (dot > 0.86) {
            savedNpcs.push([npc.mesh, npc.mesh.visible]);
            npc.mesh.visible = false;
          }
        }
      }
    }
    renderer.render(scene, camera);
    let url = null;
    try { url = canvas.toDataURL('image/png'); } catch (_) { url = null; }
    if (parkourSys) parkourSys.group.visible = prevPkVis;
    savedBadges.forEach(([sp, v]) => { sp.visible = v; });
    savedRings.forEach(([rg, v]) => { rg.visible = v; });
    savedNpcs.forEach(([m, v]) => { m.visible = v; });
    return url;
  }
  window.__yanwaiCaptureClean3d = captureClean3dFrame;
  function capture3dFrame() {
    return captureClean3dFrame();
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = src;
    });
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCoverImg(ctx, im, x, y, w, h, r = 16) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    const ir = im.width / Math.max(im.height, 1);
    const tr = w / h;
    let sx = 0, sy = 0, sw = im.width, sh = im.height;
    if (ir > tr) { sw = im.height * tr; sx = (im.width - sw) / 2; }
    else { sh = im.width / tr; sy = (im.height - sh) / 2; }
    ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function wrapCjkLines(ctx, text, maxW, maxLines = 3) {
    const lines = [];
    let cur = '';
    for (const ch of String(text || '').replace(/\r?\n/g, ' ')) {
      const test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  const WEATHER_LABEL = { blossom: '春日樱花', sunny: '盛夏晴朗', autumn: '金秋落叶', snow: '冬日雪景', rain: '刮风雷雨' };

  async function renderPostcard() {
    const seq = ++renderSeq;
    try { await ensureWenKaiFont(); } catch (_) {}
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (_) {}
    }
    const W = 900, H = 1200;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 暖纸底色与精致双层画框
    ctx.fillStyle = '#F6F2EA';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#DDD3C1';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = 'rgba(36, 79, 69, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(34, 34, W - 68, H - 68);

    // 顶部眉标与盐外邮戳 + 朱砂「盐外」方印
    ctx.fillStyle = '#6F685E';
    ctx.font = '600 17px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText('CHENGDU YANDAOJIE FOREIGN LANGUAGE SCHOOL · 2002–2026', 58, 86);
    ctx.fillStyle = '#244F45';
    ctx.font = '400 20px "YanwaiWenKai", "Kaiti SC", serif';
    ctx.fillText('机场路土桥段 76 号 · 成都盐外时光明信片', 58, 118);

    // 邮戳圆圈
    ctx.save();
    ctx.translate(722, 92);
    ctx.rotate(-0.14);
    ctx.strokeStyle = 'rgba(36, 79, 69, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(36, 79, 69, 0.68)';
    ctx.font = '600 13px "YanwaiSerif", serif';
    ctx.textAlign = 'center';
    ctx.fillText('梧桐道下', 0, -4);
    ctx.font = '400 12px "YanwaiWenKai", serif';
    ctx.fillText('盐外留念', 0, 15);
    ctx.restore();

    // 砖红方形小印章「盐外」
    ctx.save();
    roundRectPath(ctx, 792, 62, 48, 48, 8);
    ctx.fillStyle = '#B84A39';
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = '600 21px "YanwaiSerif", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('盐外', 816, 87);
    ctx.restore();

    // 主图区：支持同机位上下双图（900×1200 暖纸版式）或单图
    if (activeScene === 'dual' && cachedDualPayload && cachedDualPayload.topUrl && cachedDualPayload.bottomUrl) {
      try {
        const [imTop, imBot] = await Promise.all([
          loadImage(cachedDualPayload.topUrl),
          loadImage(cachedDualPayload.bottomUrl),
        ]);
        if (seq !== renderSeq) return;
        const slots = [
          { im: imTop, y: 150, label: cachedDualPayload.topLabel || '昔日盐外' },
          { im: imBot, y: 424, label: cachedDualPayload.bottomLabel || '今日盐外' },
        ];
        slots.forEach((sl) => {
          drawCoverImg(ctx, sl.im, 56, sl.y, 788, 262, 14);
          ctx.strokeStyle = 'rgba(36, 33, 29, 0.14)';
          ctx.lineWidth = 1.4;
          roundRectPath(ctx, 56, sl.y, 788, 262, 14);
          ctx.stroke();
          ctx.save();
          ctx.font = '400 17px "YanwaiWenKai", serif';
          const tw = ctx.measureText(sl.label).width + 24;
          roundRectPath(ctx, 72, sl.y + 14, tw, 31, 15);
          ctx.fillStyle = 'rgba(24, 22, 20, 0.62)';
          ctx.fill();
          ctx.fillStyle = '#FFFDF8';
          ctx.fillText(sl.label, 84, sl.y + 35);
          ctx.restore();
        });
      } catch (_) {}
    } else {
      const srcUrl = activeScene === '3d' ? (cached3dDataUrl || 'photos/landmarks/lm_002.webp') : activeScene;
      try {
        const im = await loadImage(srcUrl);
        if (seq !== renderSeq) return;
        drawCoverImg(ctx, im, 56, 150, 788, 536, 18);
        ctx.strokeStyle = 'rgba(36, 33, 29, 0.12)';
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, 56, 150, 788, 536, 18);
        ctx.stroke();
      } catch (_) {}
    }

    // 3D 单图时右上角轻印「昔日/今日 + 星期时刻 + 天气」标签
    if (activeScene === '3d') {
      const eraTxt = isOldEra ? '昔日盐外' : '今日盐外';
      const wTxt = WEATHER_LABEL[weatherMode] || '晴朗';
      const clk = `${eraTxt} · ${DAY_NAMES[simDay]} ${$('#clockTime')?.textContent || '07:15'} · ${wTxt}`;
      ctx.save();
      ctx.font = '400 18px "YanwaiWenKai", serif';
      const tw = ctx.measureText(clk).width + 28;
      roundRectPath(ctx, 828 - tw, 168, tw, 34, 17);
      ctx.fillStyle = 'rgba(24, 22, 20, 0.58)';
      ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillText(clk, 828 - tw + 14, 191);
      ctx.restore();
    }
    const sealInfo = latestPostcardSeal || readSavedParkourFullSeal() || (unlockedStamps.size > 0 ? (() => {
      const lastId = [...unlockedStamps][unlockedStamps.size - 1];
      const st = WALK_STAMPS.find((s) => s.id === lastId);
      return st ? { title: st.title, sub: st.sub } : null;
    })() : null);
    if (sealInfo) {
      ctx.save();
      ctx.translate(772, 616);
      ctx.rotate(-0.18);
      ctx.fillStyle = sealInfo.gold ? 'rgba(255, 248, 224, 0.94)' : 'rgba(255, 250, 242, 0.86)';
      ctx.beginPath(); ctx.arc(0, 0, sealInfo.gold ? 54 : 48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sealInfo.gold ? '#C8921E' : '#B8392C';
      ctx.lineWidth = sealInfo.gold ? 3.8 : 3;
      ctx.beginPath(); ctx.arc(0, 0, sealInfo.gold ? 50 : 44, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#B8392C';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, sealInfo.gold ? 43 : 37, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#B8392C';
      ctx.textAlign = 'center';
      const titleStr = String(sealInfo.title || '').slice(0, 7);
      ctx.font = titleStr.length > 5 ? '700 12.5px "YanwaiSerif", serif' : '700 16px "YanwaiSerif", serif';
      ctx.fillText(titleStr, 0, -2);
      ctx.font = '400 12px "YanwaiWenKai", serif';
      ctx.fillText(String(sealInfo.sub || '').slice(0, 7), 0, 18);
      ctx.restore();
    }

    // 主标题 + 届别徽章
    ctx.fillStyle = '#24211D';
    ctx.font = '600 36px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText('成都市盐道街中学外语学校', 58, 756);

    const rawGrade = (gradeInp?.value || '').trim();
    const gradeTxt = (rawGrade && !hasBlockedWord(rawGrade)) ? rawGrade : '盐外校友';
    ctx.save();
    ctx.font = '600 22px "YanwaiSerif", serif';
    const gw = Math.min(260, ctx.measureText(gradeTxt).width + 38);
    roundRectPath(ctx, 840 - gw, 722, gw, 44, 22);
    ctx.fillStyle = '#244F45';
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gradeTxt, 840 - gw / 2, 745);
    ctx.restore();

    // 霞鹜文楷温暖寄语卡片区
    roundRectPath(ctx, 58, 796, 784, 196, 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.strokeStyle = '#E2DACB';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    roundRectPath(ctx, 78, 826, 6, 136, 3);
    ctx.fillStyle = '#B84A39';
    ctx.fill();

    const rawQuote = (quoteInp?.value || '').trim();
    const quoteTxt = (rawQuote && !hasBlockedWord(rawQuote)) ? rawQuote : '离开盐外多年，归来仍是梧桐道下的少年。';
    ctx.fillStyle = '#24211D';
    ctx.font = '400 31px "YanwaiWenKai", "Kaiti SC", serif';
    const lines = wrapCjkLines(ctx, quoteTxt, 706, 3);
    const startY = lines.length === 1 ? 896 : (lines.length === 2 ? 876 : 856);
    lines.forEach((ln, idx) => ctx.fillText(ln, 108, startY + idx * 46));

    // 底部分割线与盐外校训及公益署名（不挂个人真名）
    ctx.strokeStyle = '#DDD3C1';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(60, 1044); ctx.lineTo(840, 1044); ctx.stroke();

    ctx.fillStyle = '#244F45';
    ctx.font = '400 21px "YanwaiWenKai", "Kaiti SC", serif';
    ctx.fillText('知而获智，智达高远 · 修身立德，德识双馨', 58, 1090);

    ctx.fillStyle = '#6F685E';
    ctx.font = '400 18px "YanwaiWenKai", serif';
    ctx.fillText('关爱若盐 · 适融有道（2002–2026）', 58, 1132);

    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#24211D';
    ctx.font = '600 19px "YanwaiSerif", serif';
    ctx.fillText('成都盐外 · 时光影集', 840, 1090);
    ctx.fillStyle = '#6F685E';
    ctx.font = '400 17px "YanwaiWenKai", serif';
    ctx.fillText('老校友自发公益制作', 840, 1132);
    ctx.restore();

    lastCardDataUrl = cv.toDataURL('image/png');
    if (previewImg) previewImg.src = lastCardDataUrl;
  }

  function setSceneChip(val) {
    activeScene = val;
    document.querySelectorAll('#cardSceneChips button').forEach((b) => b.classList.toggle('active', b.dataset.scene === val));
    if (val === '3d') cached3dDataUrl = capture3dFrame();
    renderPostcard();
  }

  function openCardModal(defaultTo3d = false, opts = null) {
    if (!modal) return;
    ensureWenKaiFont().catch(() => {});
    const savedG = safeGet('yanwai-grade', null);
    if (savedG && gradeInp && (!gradeInp.value || gradeInp.value === '盐外校友')) gradeInp.value = savedG;
    const dualChip = $('#cardDualChip');
    if (opts && opts.mode === 'dual' && opts.topUrl && opts.bottomUrl) {
      cachedDualPayload = {
        topUrl: opts.topUrl,
        bottomUrl: opts.bottomUrl,
        topLabel: opts.topLabel,
        bottomLabel: opts.bottomLabel,
      };
      if (opts.defaultQuote && quoteInp) quoteInp.value = opts.defaultQuote;
      if (dualChip) dualChip.hidden = false;
      cached3dDataUrl = capture3dFrame();
      setSceneChip('dual');
    } else {
      if (dualChip) dualChip.hidden = !Boolean(cachedDualPayload);
      if (opts && opts.defaultQuote && quoteInp) quoteInp.value = opts.defaultQuote;
      cached3dDataUrl = (opts && opts.shotDataUrl) || capture3dFrame();
      if (defaultTo3d) setSceneChip('3d');
      else renderPostcard();
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeCardModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  if (openBtn) openBtn.addEventListener('click', () => openCardModal(false));
  if (bannerBtn) bannerBtn.addEventListener('click', () => openCardModal(false));
  if (snapBtn) snapBtn.addEventListener('click', () => {
    checkPhotoStampUnlock();
    openCardModal(true);
  });
  if (closeBtn) closeBtn.addEventListener('click', closeCardModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeCardModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal?.classList.contains('open')) closeCardModal(); });

  document.querySelectorAll('#cardSceneChips button').forEach((b) => b.addEventListener('click', () => setSceneChip(b.dataset.scene)));
  document.querySelectorAll('#cardGradePresets button').forEach((b) => b.addEventListener('click', () => {
    if (gradeInp) gradeInp.value = b.dataset.val;
    safeSet('yanwai-grade', b.dataset.val);
    renderPostcard();
  }));
  document.querySelectorAll('#cardQuotePresets button').forEach((b) => b.addEventListener('click', () => {
    if (quoteInp) quoteInp.value = b.dataset.val;
    renderPostcard();
  }));
  if (gradeInp) gradeInp.addEventListener('input', () => { safeSet('yanwai-grade', gradeInp.value.trim().slice(0, 14)); renderPostcard(); });
  if (quoteInp) quoteInp.addEventListener('input', renderPostcard);

  if (dlBtn) {
    dlBtn.addEventListener('click', () => {
      if (!lastCardDataUrl) return;
      const a = document.createElement('a');
      const g = (gradeInp?.value || '校友').replace(/[^\u4e00-\u9fa5A-Za-z0-9_-]/g, '');
      a.download = `成都盐外纪念明信片_${g || '校友'}.png`;
      a.href = lastCardDataUrl;
      a.click();
    });
  }
  window.__yanwaiOpenPostcard = openCardModal;
}

setResizeCampus3D(resize);
resize();
if (window.__yanwaiDebug) {
  window.__yanwaiDebug.v94 = () => ({
    ...(realismV94 ? realismV94.getAudit() : {}),
    doors: buildingDoors.length,
    snow: snowMeshes.length,
    win: openWindows.length,
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries,
  });
  window.__yanwaiDebug.v95 = () => ({
    ...(realismV94 ? realismV94.getAudit() : {}),
    batch: v95BatchStats,
    mobileFacadeColorSlots: MOBILE_FACADE_COLOR_ATLAS ? MOBILE_FACADE_COLOR_ATLAS.nextSlot : 0,
    mobileFacadeEmissiveSlots: MOBILE_FACADE_EMISSIVE_ATLAS ? MOBILE_FACADE_EMISSIVE_ATLAS.nextSlot : 0,
    doors: buildingDoors.length,
    snow: snowMeshes.length,
    win: openWindows.length,
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  });
  window.__yanwaiDebug.v96 = () => {
    const stg = document.getElementById('stage')?.getBoundingClientRect();
    const hdr = document.querySelector('.site-header')?.getBoundingClientRect();
    return {
      ...(realismV94 ? realismV94.getAudit() : {}),
      surroundV96: v56Surroundings ? v56Surroundings.audit() : null,
      sunkenSmoke: { ...v96SunkenSmokeAudit, readersVisible: Boolean(sunkenReadersGroup && sunkenReadersGroup.visible) },
      batch: v95BatchStats,
      mobileFacadeColorSlots: MOBILE_FACADE_COLOR_ATLAS ? MOBILE_FACADE_COLOR_ATLAS.nextSlot : 0,
      mobileFacadeEmissiveSlots: MOBILE_FACADE_EMISSIVE_ATLAS ? MOBILE_FACADE_EMISSIVE_ATLAS.nextSlot : 0,
      headerH: hdr ? Math.round(hdr.height) : null,
      stageTop: stg ? Math.round(stg.top) : null,
      stageHeight: stg ? Math.round(stg.height) : null,
      doors: buildingDoors.length,
      snow: snowMeshes.length,
      win: openWindows.length,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  };
  window.__yanwaiDebug.v98 = () => ({
    atmosphere: atmosphereV98 ? atmosphereV98.getAudit() : null,
    audio: campusAudio ? campusAudio.getState() : null,
    bgmTracks: window.__yanwaiBgmControl ? window.__yanwaiBgmControl.getTracks() : [],
    bgmCurrentIndex: window.__yanwaiBgmControl ? window.__yanwaiBgmControl.getCurrentIndex() : -1,
    doors: buildingDoors.length,
    snow: snowMeshes.length,
    win: openWindows.length,
    textures: renderer.info.memory.textures,
    geometries: renderer.info.memory.geometries,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  });
  window.__yanwaiDebug.getRenderLoopState = () => ({
    rafRunning: _rafId !== 0,
    loopRunning: _loopRunning,
    rendererCount: window.__yanwaiRendererCount || 1,
  });
}
startRenderLoop();
if (typeof onReady === 'function') onReady();
setTimeout(() => {
  const ld = $('#loading');
  if (ld) ld.style.display = 'none';
  resize();
  if (typeof window.__syncStageHeight === 'function') window.__syncStageHeight();
}, 260);
return { startRenderLoop, stopRenderLoop, resize };

} // end mountCampus3D
