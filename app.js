import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ============================================================================
   1. 数据、主题、时光轴（3图 Bento 零溢出）、逛地方（真景封面）、抽屉与灯箱
   ============================================================================ */
let PHOTOS = [];
let timelineAsc = true;

const LANDMARKS = [
  { key: 'pool',       name: '露天老泳池',     desc: '夏天的六条泳道 · 2021年春改建下沉图书馆' },
  { key: 'gate',       name: '校门 · 孔子广场', desc: '从老校门影壁到三开间灰石牌坊与樱花道' },
  { key: 'playground', name: '300米田径场',   desc: '运动会、足球赛、跑操与青春体育课' },
  { key: 'dorm',       name: '学生公寓',       desc: '女生公寓与男生公寓的寄宿日常' },
  { key: 'canteen',    name: '学生食堂',       desc: '一食堂与二食堂的干饭记忆' },
  { key: 'library',    name: '图书馆',         desc: '从行政楼老图书馆到下沉式新馆' },
  { key: 'hall',       name: '音乐厅',         desc: '圆顶音乐厅、舞台演出与艺术节' },
  { key: 'campus',     name: '林荫道与教学楼', desc: '蓝色文化拱廊、格栅教学楼与校园四季' },
];

const favs = new Set(JSON.parse(localStorage.getItem('yanwai-favs') || '[]'));
const saveFavs = () => localStorage.setItem('yanwai-favs', JSON.stringify([...favs]));

let lastView = 'campus';
function showView(name) {
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  $('#favNavBtn').classList.toggle('active', name === 'gallery' && $('#galleryTitle').textContent === '我的收藏');
  if (name !== 'gallery') lastView = name;
  if (name === 'campus') requestAnimationFrame(resize);
  if (name === 'history' && window.__yanwaiSyncCompare) requestAnimationFrame(window.__yanwaiSyncCompare);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
$('#favNavBtn').addEventListener('click', () => openGallery('我的收藏', PHOTOS.filter((p) => favs.has(p.p)), '收藏保存在当前设备浏览器中'));
$('#galleryBack').addEventListener('click', () => showView(lastView));

const themeBtn = $('#themeBtn');
function setTheme(t) {
  document.body.dataset.theme = t;
  themeBtn.textContent = t === 'light' ? '暗房' : '暖纸';
  localStorage.setItem('yanwai-theme', t);
}
setTheme(localStorage.getItem('yanwai-theme') || 'light');
themeBtn.addEventListener('click', () => setTheme(document.body.dataset.theme === 'light' ? 'dark' : 'light'));

function photoCard(p, list, idx) {
  const b = document.createElement('button');
  b.className = 'photo-card';
  b.innerHTML = `<img loading="lazy" src="${esc(p.p)}" alt="${esc(p.t)}">
    ${favs.has(p.p) ? '<span class="fav-dot">♥</span>' : ''}
    <div class="photo-cap"><div class="t">${esc(p.t)}</div><div class="d">${esc(p.d)}${p.c ? ' · ' + esc(p.c) : ''}</div></div>`;
  b.addEventListener('click', () => openLightbox(list, idx));
  return b;
}

let galleryState = { list: [], shown: 0 };
function openGallery(title, list, meta) {
  $('#galleryTitle').textContent = title;
  $('#galleryMeta').textContent = meta || `共 ${list.length} 张`;
  galleryState = { list, shown: 0 };
  $('#galleryGrid').innerHTML = list.length ? '' : '<div class="empty">这处旧影暂时空着，欢迎盐外同学 <a href="https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp" target="_blank" rel="noopener" style="color:var(--warm);font-weight:600">点此投稿补充 →</a></div>';
  renderGalleryMore();
  showView('gallery');
}
function renderGalleryMore() {
  const { list } = galleryState, grid = $('#galleryGrid');
  const end = Math.min(list.length, galleryState.shown + 60);
  for (let i = galleryState.shown; i < end; i++) grid.appendChild(photoCard(list[i], list, i));
  galleryState.shown = end;
  $('#galleryMore').style.display = end < list.length ? '' : 'none';
  $('#galleryMore').textContent = `加载更多（已显示 ${end} / ${list.length}）`;
}
$('#galleryMore').addEventListener('click', renderGalleryMore);

let lb = { list: [], idx: 0 };
function openLightbox(list, idx) {
  lb = { list, idx };
  updateLightbox();
  $('#lightbox').classList.add('open');
  $('#lightbox').setAttribute('aria-hidden', 'false');
}
function updateLightbox() {
  const p = lb.list[lb.idx];
  if (!p) return;
  $('#lbImg').src = p.p;
  $('#lbImg').alt = p.t;
  $('#lbTitle').textContent = p.t;
  $('#lbMeta').textContent = `${p.d}${p.c ? ' · ' + p.c : ''} · ${lb.idx + 1}/${lb.list.length}`;
  $('#lbFav').textContent = favs.has(p.p) ? '♥ 已收藏' : '♡ 收藏';
}
function closeLightbox() { $('#lightbox').classList.remove('open'); $('#lightbox').setAttribute('aria-hidden', 'true'); }
$('#lbClose').addEventListener('click', closeLightbox);
$('#lbPrev').addEventListener('click', () => { lb.idx = (lb.idx - 1 + lb.list.length) % lb.list.length; updateLightbox(); });
$('#lbNext').addEventListener('click', () => { lb.idx = (lb.idx + 1) % lb.list.length; updateLightbox(); });
$('#lbFav').addEventListener('click', () => {
  const p = lb.list[lb.idx]; if (!p) return;
  favs.has(p.p) ? favs.delete(p.p) : favs.add(p.p);
  saveFavs(); updateLightbox();
});
$('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });
document.addEventListener('keydown', (e) => {
  if (!$('#lightbox').classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') $('#lbPrev').click();
  if (e.key === 'ArrowRight') $('#lbNext').click();
});

let drawerState = { list: [], shown: 0 };
function openDrawer(title, list, meta) {
  $('#drawerTitle').textContent = title;
  $('#drawerMeta').textContent = list.length ? (meta || `共 ${list.length} 张，点开看大图`) : '这处旧影暂时空着，欢迎盐外同学补充';
  drawerState = { list, shown: 0 };
  $('#drawerGrid').innerHTML = list.length ? '' : '<div class="empty">这处旧影暂时空着，欢迎盐外同学补充。</div>';
  renderDrawerMore();
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
}
function renderDrawerMore() {
  const { list } = drawerState, grid = $('#drawerGrid');
  const end = Math.min(list.length, drawerState.shown + 40);
  for (let i = drawerState.shown; i < end; i++) grid.appendChild(photoCard(list[i], list, i));
  drawerState.shown = end;
  $('#drawerMore').style.display = end < list.length ? '' : 'none';
  $('#drawerMore').textContent = `加载更多（已显示 ${end} / ${list.length}）`;
}
$('#drawerMore').addEventListener('click', renderDrawerMore);
$('#drawerClose').addEventListener('click', () => { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); });

function pickDistinctPhotos(arr, limit = 3) {
  const seen = new Set(), out = [];
  for (const item of arr) {
    if (seen.has(item.p)) continue;
    seen.add(item.p); out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function buildTimeline() {
  const main = PHOTOS.filter((p) => !p.f);
  const years = [...new Set(main.map((p) => p.y).filter(Boolean))].sort((a, b) => (timelineAsc ? a - b : b - a));
  if (!years.length) return;
  const minY = Math.min(...years), maxY = Math.max(...years);
  $('#timelineMeta').textContent = `${minY}–${maxY} · 共 ${main.length} 张校园回忆，点开拼贴看那场活动。`;
  $('#orderToggle').textContent = timelineAsc ? `正序 ${minY}→${maxY}` : `倒序 ${maxY}→${minY}`;
  const chips = $('#yearChips'); chips.innerHTML = '';
  years.forEach((y) => {
    const b = document.createElement('button'); b.textContent = y;
    b.addEventListener('click', () => document.getElementById('year-' + y)?.scrollIntoView({ behavior: 'smooth' }));
    chips.appendChild(b);
  });
  const body = $('#timelineBody'); body.innerHTML = '';
  for (const y of years) {
    const inYear = main.filter((p) => p.y === y);
    const events = new Map();
    for (const p of inYear) {
      const k = p.a + '|' + p.d;
      if (!events.has(k)) events.set(k, []);
      events.get(k).push(p);
    }
    const top = [...events.values()].filter((e) => e.length >= 3)
      .sort((a, b) => b.length - a.length).slice(0, 12)
      .sort((a, b) => (timelineAsc ? a[0].d.localeCompare(b[0].d) : b[0].d.localeCompare(a[0].d)));
    const sec = document.createElement('div'); sec.className = 'year-block'; sec.id = 'year-' + y;
    sec.innerHTML = `<h3>${y} 年</h3><p class="ymeta">${inYear.length} 张照片 · ${events.size} 场活动</p>`;
    const grid = document.createElement('div'); grid.className = 'bento';
    for (const ev of top) {
      const card = document.createElement('button'); card.className = 'bento-card';
      const thumbs = pickDistinctPhotos(ev, 3);
      card.innerHTML = `<div class="bento-collage cols-${thumbs.length}">${thumbs.map((p) => `<img loading="lazy" src="${esc(p.p)}" alt="">`).join('')}</div>
        <div class="bento-info"><div class="bt">${esc(ev[0].t)}</div><div class="bm">${esc(ev[0].d)} · ${ev.length} 张</div></div>`;
      card.addEventListener('click', () => openGallery(ev[0].t, ev, `${ev[0].d} · 共 ${ev.length} 张`));
      grid.appendChild(card);
    }
    const allCard = document.createElement('button'); allCard.className = 'bento-card';
    const yearThumbs = pickDistinctPhotos(inYear, 3);
    allCard.innerHTML = `<div class="bento-collage cols-${yearThumbs.length}">${yearThumbs.map((p) => `<img loading="lazy" src="${esc(p.p)}" alt="">`).join('')}</div>
      <div class="bento-info"><div class="bt">${y} 年全部照片</div><div class="bm">共 ${inYear.length} 张</div></div>`;
    allCard.addEventListener('click', () => openGallery(`${y} 年全部照片`, inYear));
    grid.appendChild(allCard);
    sec.appendChild(grid); body.appendChild(sec);
  }
}
$('#orderToggle').addEventListener('click', () => { timelineAsc = !timelineAsc; buildTimeline(); });

function photosForLandmark(key) {
  if (key === 'campus') return PHOTOS.filter((p) => p.l === 'campus' || p.l === 'teaching');
  return PHOTOS.filter((p) => p.l === key);
}
function buildPlaces() {
  const grid = $('#placeGrid'); grid.innerHTML = '';
  for (const info of LANDMARKS) {
    const list = photosForLandmark(info.key);
    const card = document.createElement('button'); card.className = 'place-card';
    card.innerHTML = `${list[0] ? `<img loading="lazy" src="${esc(list[0].p)}" alt="${esc(info.name)}">` : ''}
      <div class="place-info"><div class="pn2">${esc(info.name)}</div>
      <div class="pm">${esc(info.desc)}<br>${list.length} 张实拍</div></div>`;
    card.addEventListener('click', () => openGallery(info.name, list, `${info.desc} · 共 ${list.length} 张`));
    grid.appendChild(card);
  }
}
const HISTORY_PICKS = [
  'photos/landmarks/lm_010.webp',
  'photos/landmarks/lm_011.webp',
  'photos/landmarks/lm_002.webp',
  'photos/landmarks/lm_003.webp',
  'photos/landmarks/lm_025.webp',
  'photos/landmarks/lm_026.webp',
  'photos/landmarks/lm_021.webp',
  'photos/landmarks/lm_027.webp',
  'photos/landmarks/lm_030.webp',
  'photos/landmarks/lm_056.webp',
];
function buildHistoryGallery() {
  const grid = $('#historyGallery');
  if (!grid) return;
  const byPath = new Map(PHOTOS.map((p) => [p.p, p]));
  const list = HISTORY_PICKS.map((p) => byPath.get(p)).filter(Boolean);
  grid.innerHTML = '';
  list.forEach((p, idx) => grid.appendChild(photoCard(p, list, idx)));
}
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#searchInput').value.trim(); if (!q) return;
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = PHOTOS.filter((p) => {
    const hay = `${p.t || ''} ${p.c || ''} ${p.d || ''} ${p.y || ''}`.toLowerCase();
    return tokens.every((tk) => hay.includes(tk));
  });
  openGallery(`搜索「${q}」`, list, `共找到 ${list.length} 张相关照片`);
});
fetch('data.json').then((r) => r.json()).then((data) => {
  PHOTOS = data.photos.map((a) => ({ p: a[0], d: a[1], t: a[2], y: a[3], c: a[4], l: a[5], a: a[6], f: a[7] }));
  buildTimeline(); buildPlaces(); buildHistoryGallery();
}).catch((err) => { $('#timelineMeta').textContent = '照片索引加载失败：' + err.message; });

/* ============================================================================
   2. 1:1 卫星实测 & 老照微雕级成都盐外 3D 校园
      坐标系：+X 向东，+Z 向南，原点 (0,0) = 300米田径场中心
      校园略偏北西 8° (campus.rotation.y = 0.14) 对齐 2025 0.31m 卫星图与 2014 规划图
   ============================================================================ */
const canvas = $('#gl');
const pinsLayer = $('#pinsLayer');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xDCEAF6);
scene.fog = new THREE.Fog(0xDCEAF6, 260, 680);

// 轻量级实时 IBL 环境反射贴图（零外部资源，毫秒级生成，为玻璃窗/水面/金属栏杆提供真实天光倒影）
{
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
          vec3 sky = mix(vec3(0.86, 0.91, 0.97), vec3(0.36, 0.60, 0.88), pow(max(h, 0.0), 0.65));
          vec3 gnd = mix(vec3(0.76, 0.72, 0.65), vec3(0.46, 0.43, 0.38), clamp(-h * 1.6, 0.0, 1.0));
          vec3 col = h >= 0.0 ? sky : gnd;
          float sun = pow(max(dot(vP, normalize(vec3(0.55, 0.62, 0.42))), 0.0), 18.0);
          col += vec3(1.15, 0.98, 0.78) * sun * 0.95;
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
          float t = pow(clamp(h, 0.0, 1.0), 0.58);
          col = mix(uHorizon, uZenith, t);
          float sDot = max(dot(d, normalize(uSunDir)), 0.0);
          float halo = pow(sDot, 8.0) * 0.28 + pow(sDot, 48.0) * 0.42;
          float disc = smoothstep(0.9982, 0.9994, sDot) * 1.15;
          col += uSunCol * (halo + disc) * uSunPower;
          if (uCloudAlpha > 0.01 && h > 0.025) {
            vec2 uv = d.xz / (h + 0.20) * 0.82 + vec2(uTime * 0.012, uTime * 0.005);
            float n = fbm(uv);
            float cMask = smoothstep(0.46, 0.78, n) * smoothstep(0.025, 0.22, h) * uCloudAlpha;
            float sunLit = 0.84 + 0.28 * pow(sDot, 3.0) * uSunPower;
            vec3 cCol = uCloudTint * sunLit;
            col = mix(col, cCol, clamp(cMask, 0.0, 0.82));
          }
        } else {
          col = mix(uHorizon, uGround, clamp(-h * 3.8, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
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
controls.screenSpacePanning = true;
controls.panSpeed = 1.1;
controls.maxPolarAngle = Math.PI * 0.478;
controls.minDistance = 14;
controls.maxDistance = 380;
controls.update();

const hemiLight = new THREE.HemisphereLight(0xC8DFF8, 0x8E806E, 0.62);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xFFF2D9, 1.68);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -175; sunLight.shadow.camera.right = 175;
sunLight.shadow.camera.top = 175; sunLight.shadow.camera.bottom = -175;
sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 480;
sunLight.shadow.bias = -0.00035; sunLight.shadow.normalBias = 0.035;
sunLight.shadow.radius = 2.4;
scene.add(sunLight);
scene.add(sunLight.target);
const fillLight = new THREE.DirectionalLight(0xBFD6F0, 0.24);
fillLight.position.set(-85, 55, -75);
scene.add(fillLight);

let _seed = 20110901;
const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const MAT = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, ...o });

const teachingWinMats = [];
const dormWinMats = [];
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
    // 中性微亮底图，与 campusLawnMat.color 相乘可随四季完美变色！
    ctx.fillStyle = '#F2F5EE'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2800; i++) {
      const x = fr() * 256, y = fr() * 256, v = fr();
      ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(65,92,58,0.13)';
      ctx.fillRect(x, y, 1.4, 3.2);
      const bv = Math.round(92 + v * 72);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 1.5, 3);
    }
  } else {
    // leaf 碎叶凹凸与明暗噪点
    ctx.fillStyle = '#F6F7F4'; ctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#787878'; bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 950; i++) {
      const x = fr() * 256, y = fr() * 256, r = 3 + fr() * 6, v = fr();
      ctx.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(26,42,24,0.16)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      const bv = Math.round(70 + v * 130);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath(); bctx.arc(x, y, r, 0, Math.PI * 2); bctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

const surfAsphalt = makeSurfaceTex('asphalt');
surfAsphalt.map.repeat.set(3, 14); surfAsphalt.bumpMap.repeat.set(3, 14);
const surfPaver = makeSurfaceTex('paver');
surfPaver.map.repeat.set(6, 6); surfPaver.bumpMap.repeat.set(6, 6);
const surfGrass = makeSurfaceTex('grass');
surfGrass.map.repeat.set(16, 24); surfGrass.bumpMap.repeat.set(16, 24);
const surfLeaf = makeSurfaceTex('leaf');
surfLeaf.map.repeat.set(2, 2); surfLeaf.bumpMap.repeat.set(2, 2);

// 动态微水波凹凸贴图 + 实时平面镜面水面倒影系统（露天老泳池 & 女生公寓弯月水池共用 1 张 512 离屏镜像缓冲，按需隔帧更新，手机丝滑零卡顿！）
const waterBumpTex = (() => {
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

const waterReflectRT = new THREE.WebGLRenderTarget(512, 512, {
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
const waterReflectMats = [];
const waterSharedTime = { value: 0 };
let waterFrameTick = 0;

function makeReflectWaterMat({ baseMap = null, tint = 0x459AB6, reflectMin = 0.24, reflectMax = 0.78, waveAmp = 0.011, waveFreq = 0.85 } = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uReflectTex: { value: waterReflectRT.texture },
      uTexMatrix: { value: waterTexMatrix },
      uBaseMap: { value: baseMap },
      uHasBaseMap: { value: baseMap ? 1.0 : 0.0 },
      uTint: { value: new THREE.Color(tint) },
      uTime: waterSharedTime,
      uReflMin: { value: reflectMin },
      uReflMax: { value: reflectMax },
      uWaveAmp: { value: waveAmp },
      uWaveFreq: { value: waveFreq },
      uSunDir: skyUniforms.uSunDir,
      uSunCol: skyUniforms.uSunCol,
      uSunPow: skyUniforms.uSunPower,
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
      uniform float uHasBaseMap, uTime, uReflMin, uReflMax, uWaveAmp, uWaveFreq, uSunPow, uFogNear, uFogFar;
      uniform vec3 uTint, uSunDir, uSunCol, uFogCol;
      varying vec4 vReflUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz * uWaveFreq;
        float w1 = sin(p.x * 1.9 + uTime * 1.55 + cos(p.y * 1.4 - uTime * 0.9));
        float w2 = cos(p.y * 2.3 - uTime * 1.25 + sin(p.x * 1.6 + uTime * 1.1));
        vec2 ripple = vec2(w1, w2) * uWaveAmp;

        vec2 projUv = vReflUv.xy / max(0.0001, vReflUv.w);
        vec2 rUv = clamp(projUv + ripple, vec2(0.004), vec2(0.996));
        vec3 refl = texture2D(uReflectTex, rUv).rgb;

        vec3 baseCol = uTint;
        if (uHasBaseMap > 0.5) {
          vec3 texC = texture2D(uBaseMap, clamp(vUv + ripple * 0.45, vec2(0.002), vec2(0.998))).rgb;
          baseCol = mix(texC, uTint, 0.14);
        } else {
          // 自然水池微暗池深渐变 + 柔波高光肌理
          float depthShade = 0.86 + 0.14 * sin(p.x * 0.9 + p.y * 0.7);
          baseCol *= depthShade;
        }

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 nrm = normalize(vec3(ripple.x * 5.2, 1.0, ripple.y * 5.2));
        float ndv = clamp(dot(nrm, viewDir), 0.0, 1.0);
        float fresnel = mix(uReflMin, uReflMax, pow(1.0 - ndv, 2.3));

        vec3 col = mix(baseCol, refl, fresnel);
        // 水面太阳粼粼星点高光
        vec3 halfV = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(nrm, halfV), 0.0), 72.0) * 0.48 * uSunPow;
        col += uSunCol * spec;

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
  if (!waterReflectMeshes.length) return;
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
  if (!best || bestDist > 260) return;
  // 隔帧更新（或漫步/近景实时每帧更新），既极其清晰又丝毫不拖手机帧率
  waterFrameTick = (waterFrameTick + 1) % 2;
  if (!walkOn && waterFrameTick !== 0 && bestDist > 75) return;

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
  renderer.shadowMap.autoUpdate = false;
  renderer.clippingPlanes = [waterClipPlane];
  const prevRT = renderer.getRenderTarget();
  renderer.setRenderTarget(waterReflectRT);
  renderer.clear();
  renderer.render(scene, reflectCam);
  renderer.setRenderTarget(prevRT);
  renderer.clippingPlanes = [];
  renderer.shadowMap.autoUpdate = prevAutoShadow;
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

// 精细程序化建筑立面纹理（支持青绿细腰线、灰白立体格栅、竖排校训、独立窗户夜灯、玻璃镜面天空反光 roughnessMap 与窗框立体凹凸 bumpMap）
function makeFacadeMat({ floors = 5, cols = 10, wall = '#F3EFE6', win = '#7697AF', grid = false, tealStripes = false, kind = 'teaching', motto = null }) {
  const draw = (mode) => {
    const isEmissive = mode === 'emissive';
    const isRough = mode === 'rough';
    const isBump = mode === 'bump';
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = isEmissive ? '#000000' : (isRough ? '#DCDCDC' : (isBump ? '#B6B6B6' : wall));
    ctx.fillRect(0, 0, 512, 256);
    const fh = 256 / floors, cw = 512 / cols;
    if (mode === 'color') {
      // 细微瓷砖横缝质感
      ctx.fillStyle = 'rgba(115,108,98,0.09)';
      for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 512, 1);
      for (let f = 0; f < floors; f++) {
        ctx.fillStyle = grid ? 'rgba(85,82,76,0.34)' : 'rgba(105,98,88,0.18)';
        ctx.fillRect(0, f * fh, 512, grid ? 5 : 2.8);
        // 实拍标志性白墙+青绿色水平细腰线
        if (tealStripes) {
          ctx.fillStyle = '#3B7E74';
          ctx.fillRect(0, f * fh + 2, 512, 5);
        }
      }
    } else if (isBump) {
      ctx.fillStyle = '#929292';
      for (let y = 0; y < 256; y += 8) ctx.fillRect(0, y, 512, 1);
      for (let f = 0; f < floors; f++) {
        ctx.fillStyle = '#D6D6D6';
        ctx.fillRect(0, f * fh, 512, grid ? 5 : 3);
      }
    }
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < cols; i++) {
        if (motto && i >= cols - 2) continue;
        const padX = 6, padY = tealStripes ? 10 : (grid ? 7 : 8);
        const wx = i * cw + padX, wy = f * fh + padY;
        const ww = cw - padX * 2, wh = fh - padY * 1.6;
        if (isEmissive) {
          const lit = ((f * 7 + i * 11) % 5) !== 0;
          if (lit) {
            ctx.fillStyle = (f + i) % 3 === 0 ? '#FFE5A3' : '#FFCE75';
            ctx.fillRect(wx, wy, ww, wh);
          }
        } else if (isRough) {
          // 玻璃窗光滑反光，窗框与墙面哑光
          ctx.fillStyle = '#242424';
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = '#C8C8C8';
          ctx.fillRect(wx + ww * 0.33, wy, 1.8, wh);
          ctx.fillRect(wx + ww * 0.66, wy, 1.8, wh);
        } else if (isBump) {
          // 窗洞向内凹陷、窗棂微凸
          ctx.fillStyle = '#484848';
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = '#CFCFCF';
          ctx.fillRect(wx + ww * 0.33, wy, 2, wh);
          ctx.fillRect(wx + ww * 0.66, wy, 2, wh);
          ctx.fillRect(wx - 1, wy + wh - 2, ww + 2, 3);
          if (grid) { ctx.fillStyle = '#DFDFDF'; ctx.fillRect(i * cw - 2, 0, 4, 256); }
        } else {
          ctx.fillStyle = win;
          ctx.fillRect(wx, wy, ww, wh);
          // 上半段模拟天空倒影渐变与窗檐微暗影
          ctx.fillStyle = 'rgba(18,32,46,0.22)';
          ctx.fillRect(wx, wy, ww, wh * 0.16);
          ctx.fillStyle = 'rgba(255,255,255,0.26)';
          ctx.fillRect(wx, wy + wh * 0.16, ww, wh * 0.28);
          ctx.fillStyle = 'rgba(240,240,235,0.52)';
          ctx.fillRect(wx + ww * 0.33, wy, 1.5, wh);
          ctx.fillRect(wx + ww * 0.66, wy, 1.5, wh);
          if (grid) {
            ctx.fillStyle = '#DAD5CB';
            ctx.fillRect(i * cw - 2, 0, 4, 256);
          }
        }
      }
    }
    if (mode === 'color' && motto) {
      const baseX = (cols - 1.55) * cw;
      ctx.fillStyle = '#5C3928';
      ctx.font = 'bold 16px "Songti SC", "STSong", serif';
      ctx.textAlign = 'center';
      motto.split('|').forEach((line, li) => {
        const lx = baseX + li * 25;
        for (let ci = 0; ci < line.length; ci++) ctx.fillText(line[ci], lx, 34 + ci * 22);
      });
    }
    const tex = new THREE.CanvasTexture(c);
    if (mode === 'color' || isEmissive) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  const mat = new THREE.MeshStandardMaterial({
    map: draw('color'),
    roughness: 1.0,
    roughnessMap: draw('rough'),
    bumpMap: draw('bump'),
    bumpScale: 0.16,
    metalness: 0.08,
    envMapIntensity: 1.15,
    emissive: new THREE.Color(0xFFCB70),
    emissiveMap: draw('emissive'),
    emissiveIntensity: 0,
  });
  if (kind === 'teaching') teachingWinMats.push(mat);
  else if (kind === 'dorm') dormWinMats.push(mat);
  return mat;
}

function makeSignTex(lines, { bg = '#F4F0E6', fg = '#24211D', grid = false, border = null, cw = 1024, ch = 256, font = 'bold 54px "Songti SC", "STSong", serif' } = {}) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
  if (grid) {
    ctx.strokeStyle = 'rgba(95,90,82,0.36)'; ctx.lineWidth = 2;
    for (let x = 0; x <= cw; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
    for (let y = 0; y <= ch; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
  }
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw - 8, ch - 8); }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  lines.forEach((l, i) => ctx.fillText(l, cw / 2, ch * (i + 0.5) / lines.length));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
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
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function makeCheckeredPlazaTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EBE6DC'; ctx.fillRect(0, 0, 512, 512);
  // 1:1 `lm_016.webp` 行政楼·老图书馆门前「浅灰白底 + 蓝灰交叉细网格大方块地砖」！
  const step = 64;
  ctx.fillStyle = '#6D8CB3';
  for (let x = 0; x < 512; x += step) ctx.fillRect(x, 0, 10, 512);
  for (let y = 0; y < 512; y += step) ctx.fillRect(0, y, 512, 10);
  ctx.strokeStyle = 'rgba(130,136,144,0.28)'; ctx.lineWidth = 1.5;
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
const walkColliders = [];
function addWalkCollider(minX, maxX, minZ, maxZ, era = 'both') {
  walkColliders.push({ minX, maxX, minZ, maxZ, era });
}
const leafMatOpts = { map: surfLeaf.map, bumpMap: surfLeaf.bumpMap, bumpScale: 0.28, roughness: 0.86 };
const springLeafMats = [0x7BC062, 0x8DCA6E, 0x6EB059].map((c) => MAT(c, leafMatOpts));
const summerLeafMats = [0x4D7E53, 0x5E8F5E, 0x6C9A63, 0x45734A].map((c) => MAT(c, leafMatOpts));
const autumnLeafMats = [0xE5B63B, 0xD98B32, 0xECC852, 0xC66E35, 0xB84E35].map((c) => MAT(c, leafMatOpts));
const winterLeafMats = [0x5E6F64, 0x6B756C, 0x7A7369].map((c) => MAT(c, { ...leafMatOpts, roughness: 0.90 }));
const springVineMats = [0x5BA053, 0x6AAE5C].map((c) => MAT(c, { roughness: 0.86 }));
const autumnVineMats = [0xB84632, 0xCE6438, 0xD98B3E, 0x9E3828].map((c) => MAT(c, { roughness: 0.86 }));
const winterVineMats = [0x6E645A, 0x7B7065].map((c) => MAT(c, { roughness: 0.90 }));
// 有机微起伏碎叶云团几何（彻底取代光滑“圆球气球树”！）
const leafClusterGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1 + 0.14 * Math.sin(x * 5.2 + y * 3.7) * Math.cos(z * 4.9 - y * 2.8) + 0.08 * Math.sin(z * 7.3 + x * 6.1);
    pos.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals();
  return g;
})();
let foliageSeed = 0, vineSeed = 0;
function registerFoliage(mesh) {
  const idx = foliageSeed++;
  foliageItems.push({
    mesh,
    summerMat: mesh.material,
    springMat: springLeafMats[idx % springLeafMats.length],
    autumnMat: autumnLeafMats[idx % autumnLeafMats.length],
    winterMat: winterLeafMats[idx % winterLeafMats.length],
  });
  return mesh;
}
function registerVine(mesh) {
  const idx = vineSeed++;
  vineItems.push({
    mesh,
    summerMat: mesh.material,
    springMat: springVineMats[idx % springVineMats.length],
    autumnMat: autumnVineMats[idx % autumnVineMats.length],
    winterMat: winterVineMats[idx % winterVineMats.length],
  });
  return mesh;
}
function registerBlossom(mesh) {
  blossomNodes.push({ mesh, baseScale: mesh.scale.clone() });
  return mesh;
}
let campusLawnMat = null;
function applySeasonTheme(mode) {
  const season = mode === 'blossom' ? 'spring' : (mode === 'autumn' ? 'autumn' : (mode === 'snow' ? 'winter' : 'summer'));
  for (const f of foliageItems) {
    f.mesh.material = season === 'spring' ? f.springMat : (season === 'autumn' ? f.autumnMat : (season === 'winter' ? f.winterMat : f.summerMat));
  }
  for (const v of vineItems) {
    v.mesh.material = season === 'spring' ? v.springMat : (season === 'autumn' ? v.autumnMat : (season === 'winter' ? v.winterMat : v.summerMat));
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
    const col = season === 'spring' ? 0xBBE09E : (season === 'autumn' ? 0xD2CB9B : (season === 'winter' ? 0xB9C5B7 : 0xC5D5B8));
    campusLawnMat.color.setHex(col);
  }
}
const snowMat = MAT(0xF6F9FC, { roughness: 0.90, metalness: 0.02 });
const snowSoftMat = MAT(0xEEF4FA, { roughness: 0.92, transparent: true, opacity: 0.42 });
const snowVillMat = MAT(0xEEF4FA, { roughness: 0.92, transparent: true, opacity: 0.56 });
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
function addSnowBox(parent, x, y, z, w, h, d, opts = {}) {
  return addSnowMesh(parent, new THREE.BoxGeometry(w, h, d), x, y, z, opts);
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

// 几何建造工厂
function box(p, x, y, z, w, h, d, c, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  if (o.edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeMat));
  p.add(m); return m;
}
function cyl(p, x, y, z, rt, rb, h, c, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  p.add(m); return m;
}
function sphere(p, x, y, z, r, c, o = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), o.mat || MAT(c, o.matOpts));
  m.position.set(x, y, z);
  if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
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
// 经典校园带靠背木质长凳（红褐木条+黑铁脚）
function bench(p, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z); g.rotation.y = ry; p.add(g);
  box(g, 0, 0.50, 0, 2.3, 0.10, 0.62, 0x9C6A40);
  box(g, 0, 0.94, -0.28, 2.3, 0.48, 0.09, 0x9C6A40, { rx: -0.18 });
  for (const sx of [-0.9, 0.9]) box(g, sx, 0.25, 0, 0.12, 0.5, 0.56, 0x2F3136);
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
// 带层次感的乔木/涂白梧桐/垂柳/樱花/桃花/松柏（多簇有机枝叶云团 + 树杈 + 凹凸碎叶肌理 + 冬日雪帽）
function tree(p, x, z, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z); p.add(g);
  const th = o.h || (2.1 + rnd() * 0.7);
  cyl(g, 0, th / 2, 0, 0.16, 0.27, th, 0x674B36, { seg: 7 });
  if (o.whitewash) cyl(g, 0, 0.58, 0, 0.28, 0.30, 1.15, 0xF5F0E6, { seg: 7 });
  if (o.pine) {
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.2, 8), MAT(0x3B6844, leafMatOpts));
    c1.position.y = th + 1.0; c1.castShadow = true; c1.receiveShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 8), MAT(0x477750, leafMatOpts));
    c2.position.y = th + 2.5; c2.castShadow = true; c2.receiveShadow = true; g.add(c2);
    addSnowMesh(g, new THREE.ConeGeometry(1.12, 1.45, 8), 0, th + 3.16, 0);
    return g;
  }
  const r = o.r || (1.8 + rnd() * 0.65);
  const sy = o.willow ? 1.18 : 0.82;
  const baseLeafMat = o.leaf !== undefined ? MAT(o.leaf, leafMatOpts) : summerLeafMats[Math.floor(rnd() * summerLeafMats.length)];
  const addCluster = (cx, cy, cz, cr, csy = sy, cast = true) => {
    const m = new THREE.Mesh(leafClusterGeo, baseLeafMat);
    m.position.set(cx, cy, cz);
    m.scale.set(cr, cr * csy, cr * (0.92 + rnd() * 0.16));
    m.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4);
    m.castShadow = cast; m.receiveShadow = true;
    g.add(m);
    return registerFoliage(m);
  };
  // 主干顶部 2 根小斜叉树枝，第一视角仰看更自然立体
  if (r >= 1.35) {
    const ba = rnd() * Math.PI * 2;
    cyl(g, Math.cos(ba) * 0.28, th + 0.22, Math.sin(ba) * 0.28, 0.06, 0.11, 0.95, 0x674B36, { seg: 5, rx: Math.sin(ba) * 0.55, rz: -Math.cos(ba) * 0.55, cast: false });
    cyl(g, -Math.cos(ba) * 0.25, th + 0.18, -Math.sin(ba) * 0.25, 0.05, 0.10, 0.85, 0x674B36, { seg: 5, rx: -Math.sin(ba) * 0.48, rz: Math.cos(ba) * 0.48, cast: false });
  }
  addCluster(0, th + r * 0.78, 0, r * 0.92, sy, true);
  addSnowMesh(g, snowCapGeo, 0, th + r * 0.78 + 0.08, 0, { sx: r * 0.96, sy: r * sy * 0.98, sz: r * 0.96 });
  if (o.willow) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      registerFoliage(cyl(g, Math.cos(a) * r * 0.72, th + 0.5, Math.sin(a) * r * 0.72, 0.04, 0.12, 2.2, 0x82AB6B, { seg: 5, cast: false }));
    }
  } else if (o.blossom) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
      const d = r * (0.42 + rnd() * 0.35);
      const bm = new THREE.Mesh(leafClusterGeo, MAT(o.blossom, { ...leafMatOpts, roughness: 0.82 }));
      bm.position.set(Math.cos(a) * d, th + r * 0.76 + (rnd() - 0.45) * 0.85, Math.sin(a) * d);
      const br = r * (0.36 + rnd() * 0.14);
      bm.scale.set(br, br * 0.82, br);
      bm.castShadow = false; bm.receiveShadow = true;
      g.add(bm);
      registerBlossom(bm);
    }
  } else {
    // 3 簇高低错落的碎叶云团，让阳光透出柔和自然斑驳树影
    const a0 = rnd() * Math.PI * 2;
    addCluster(Math.cos(a0) * r * 0.52, th + r * 0.54, Math.sin(a0) * r * 0.52, r * 0.62, 0.78, true);
    addCluster(Math.cos(a0 + 2.15) * r * 0.48, th + r * 0.60, Math.sin(a0 + 2.15) * r * 0.48, r * 0.56, 0.80, false);
    if (r > 1.55) {
      addCluster(Math.cos(a0 + 4.35) * r * 0.42, th + r * 0.96, Math.sin(a0 + 4.35) * r * 0.42, r * 0.52, 0.75, false);
    }
  }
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
      const list = filter();
      openDrawer(title, list, `共 ${list.length} 张实拍照片，点击可放大`);
    });
    pinsLayer.appendChild(el);
    pinRegistry.push({ el, anchor, priority, tier, era, title, filter, pinPos });
  }
}

function makeBlock(parent, { x, z, w, h, d, floors = 5, cols = 10, wall = '#F3EFE6', win = '#7697AF', grid = false, tealStripes = false, kind = 'teaching', motto = null, pitched = false, pitchAxis = 'x', roofColor = 0xD6CEBF, pitchColor = 0x6F675E }) {
  const g = new THREE.Group(); g.position.set(x, 0.55, z);
  const sideMat = makeFacadeMat({ floors, cols, wall, win, grid, tealStripes, kind });
  const endMat = motto
    ? makeFacadeMat({ floors, cols: Math.max(4, Math.round(cols * 0.5)), wall, win, grid, tealStripes, kind, motto })
    : makeFacadeMat({ floors, cols: Math.max(3, Math.round(cols * (d / w))), wall, win, grid, tealStripes, kind });
  const roofMat = MAT(roofColor, { roughness: 0.86 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [endMat, endMat, roofMat, roofMat, sideMat, sideMat]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
  body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), edgeMat));
  g.add(body);
  addContactShadow(g, 0, 0, w, d, 0.03);
  box(g, 0, 0.4, 0, w + 0.45, 0.8, d + 0.45, 0xC6BEB0);
  if (pitched) pitchedRoof(g, 0, h, 0, w, d, Math.min(2.8, h * 0.3), pitchColor, pitchAxis);
  else {
    box(g, 0, h + 0.3, 0, w + 0.3, 0.62, d + 0.3, 0xE6DFD2);
    addSnowBox(g, 0, h + 0.75, 0, w + 0.34, 0.28, d + 0.34);
    // 屋顶楼梯间小机房（建筑比例层次）
    if (h >= 11) {
      const mw = Math.min(4.2, w * 0.22), md = Math.min(3.5, d * 0.4);
      box(g, w * 0.22, h + 1.1, 0, mw, 1.4, md, 0xDDD6C8);
      addSnowBox(g, w * 0.22, h + 1.91, 0, mw + 0.18, 0.22, md + 0.18);
    }
  }
  parent.add(g); return g;
}

// 过滤辅助：彻底避开招生海报与会议照，优先展示验真校园实景
const noPoster = (p) => !/招生|问答|初升高|小升初|宣讲|家长会|督导|研讨|会议|座谈|投票|分数线|防汛|安全教育|工作会/.test(p.t);
const uniq = (arr) => { const s = new Set(); return arr.filter((p) => !s.has(p.p) && s.add(p.p)); };
const F = {
  lm: (k) => () => uniq(PHOTOS.filter((p) => p.l === k)),
  gate: () => uniq(PHOTOS.filter((p) => p.l === 'gate')),
  pool: () => uniq(PHOTOS.filter((p) => p.l === 'pool')),
  library: () => uniq(PHOTOS.filter((p) => p.l === 'library')),
  hall: () => uniq(PHOTOS.filter((p) => p.l === 'hall')),
  dorm: () => uniq(PHOTOS.filter((p) => p.l === 'dorm')),
  canteen: () => uniq(PHOTOS.filter((p) => p.l === 'canteen')),
  playground: () => uniq(PHOTOS.filter((p) => p.l === 'playground')),
  middle: () => uniq([...PHOTOS.filter((p) => p.l === 'teaching'), ...PHOTOS.filter((p) => !p.f && noPoster(p) && /中学|高中|初中|高三|初三|成人礼|课堂/.test(p.t))]),
  primary: () => uniq([...PHOTOS.filter((p) => p.l === 'campus'), ...PHOTOS.filter((p) => !p.f && noPoster(p) && /小学|附小|少先队|一年级|六一/.test(p.t))]),
  intl: () => uniq(PHOTOS.filter((p) => !p.f && noPoster(p) && /国际|外教|英语|戏剧/.test(p.t))),
  lab: () => uniq(PHOTOS.filter((p) => !p.f && noPoster(p) && /实验|科创|科技节|科学|化学|物理/.test(p.t))),
  admin: () => uniq([...PHOTOS.filter((p) => p.l === 'library'), ...PHOTOS.filter((p) => p.l === 'campus')]),
  kinder: () => uniq([...PHOTOS.filter((p) => p.l === 'campus'), ...PHOTOS.filter((p) => !p.f && /幼儿园|美乐|六一/.test(p.t))]),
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
  const curbMat = MAT(0xCFC7B8, { roughness: 0.88 });
  const road = (x, z, w, d, mat = rMat) => box(campus, x, 0.57, z, w, 0.08, d, 0, { mat, cast: false });
  road(20, 118, 34, 16, pMat);       // 校门内广场
  road(19.2, 106, 6.8, 26);          // 进校主大道（连大花园）
  road(17.5, 72, 6.4, 56);           // 梧桐林荫大道（紧贴女生公寓西墙笔直贯通向北，直望老图书馆广场与操场东侧，绝不撞中学部背面！）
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
    [-25.0, -14, 0.24, 86], [-19.0, -22, 0.24, 42], // 操场西林荫道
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

  // 外围半透明城南红瓦顶别墅民居（左右两侧还原 2025 卫星图周边街区）
  const cw = MAT(0xE3DED4, { transparent: true, opacity: 0.45 });
  const cr = MAT(0xC67B62, { transparent: true, opacity: 0.50 });
  for (const [vx, vz] of [
    [-70, -70], [-72, -48], [-70, -24], [-72, 0], [-70, 24], [-72, 48], [-68, 72],
    [64, -56], [68, -32], [64, -8], [68, 16], [64, 40], [68, 64], [70, 90],
  ]) {
    box(campus, vx, 3.2, vz, 10, 6.4, 9, 0, { mat: cw, cast: false });
    const rr = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.5, 4), cr);
    rr.rotation.y = Math.PI / 4; rr.position.set(vx, 7.65, vz); campus.add(rr);
    addSnowMesh(campus, new THREE.ConeGeometry(7.32, 2.54, 4), vx, 7.82, vz, { ry: Math.PI / 4, mat: snowVillMat });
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
  // 南北白色立体球门 + 南红半圆区 1:1 航拍小排球网（避开升旗方阵与足球场！）
  const gMat = MAT(0xFFFFFF, { roughness: 0.45 });
  for (const gz of [-16.5, 16.5]) {
    box(tg, -2.4, 0.95, gz, 0.2, 1.9, 0.2, 0, { mat: gMat });
    box(tg, 2.4, 0.95, gz, 0.2, 1.9, 0.2, 0, { mat: gMat });
    box(tg, 0, 1.85, gz, 5.0, 0.2, 0.2, 0, { mat: gMat });
  }
  // 2023 4K 航拍南端红半圆区小排球网
  for (const vx of [-2.4, 1.4]) cyl(tg, vx, 0.95, 20.6, 0.045, 0.045, 1.8, 0xDCE2E8, { seg: 6, cast: false });
  box(tg, -0.5, 1.42, 20.6, 3.8, 0.58, 0.04, 0xFAF8F3, { matOpts: { transparent: true, opacity: 0.72 }, cast: false });
  box(tg, -0.5, 1.72, 20.6, 3.85, 0.06, 0.06, 0xFFFFFF, { cast: false });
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
  flagRed = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.35), new THREE.MeshStandardMaterial({ color: 0xCF2820, side: THREE.DoubleSide }));
  flagRed.position.set(-18.6, 10.5, -9.8); flagRed.rotation.y = Math.PI / 2; tg.add(flagRed);
  flagSchool = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.2), new THREE.MeshStandardMaterial({ color: 0xE8C85A, side: THREE.DoubleSide }));
  flagSchool.position.set(-18.6, 10.2, 11.7); flagSchool.rotation.y = Math.PI / 2; tg.add(flagSchool);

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
    box(tg, tx, terraceH + 0.08, cz, 2.35, 0.16, len - 0.2, 0x5A8E52, { cast: false }); // 台顶绿草花坛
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

  // 足球（仅体育课/放学活动时显示）
  const soccer = sphere(playBalls, 0, 1.0, 0, 0.40, 0xF8F8F8);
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
  for (let z = -26; z <= -15; z += 4.8) tree(campus, 28.2, z, { whitewash: true, r: 1.45, h: 2.2 });
  // 高台顶上白护栏旁校园通用带靠背木长凳
  for (const bz of [-22.5, -9, 6.5, 20.5]) { const b = bench(campus, 18.1, bz, -Math.PI / 2); b.position.y = tTopY; }
  for (const bz of [-22.5, -13.4, 13.4, 22.5]) { const b = bench(campus, -18.5, bz, Math.PI / 2); b.position.y = tTopY; }
  registerClickable(tg, { title: '300米田径场', filter: F.playground, pinName: '300米田径场', pinPos: [0, 5.2, 0], pinColor: '#B84A39', priority: 10, tier: 1 });
}

/* ---------- [2] 操场正南：1:1 卫星图「十字架+中央喷水池」+ 右手边「圆形英语角」+ 旁边「师魂亭与红砖大树」+ 高中楼前特别高大树木 + 高中楼背后浓密树排 ---------- */
{
  // 宽阔葱郁草花坛底盘（被白色十字架分成四个绿象限，南北边缘带实拍毛石矮墙挡土！）
  box(campus, -0.5, 0.72, 36.5, 31.0, 0.34, 9.4, 0x5A8E52, { cast: false });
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
  cyl(fntG, -0.5, 1.18, 36.5, 1.15, 1.32, 0.40, 0xB55A44, { seg: 8 }); // 航拍实景暖红褐八角石基座
  cyl(fntG, -0.5, 1.56, 36.5, 0.68, 0.82, 0.42, 0xC66A52, { seg: 8 }); // 二层收分红石座
  cyl(fntG, -0.5, 2.15, 36.5, 0.28, 0.36, 0.88, 0xEAE4D8, { seg: 12 }); // 中央浅石纪念立柱雕塑
  sphere(fntG, -0.5, 2.74, 36.5, 0.34, 0xF4EFE6);
  campus.add(fntG);
  registerClickable(fntG, { title: '十字景观广场', filter: F.lm('campus'), pinName: '十字广场', pinPos: [-0.5, 4.4, 36.5], pinColor: '#B55A44', priority: 6, tier: 2 });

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
  // 雅致深绿立牌「英语角 · English Corner」
  cyl(engG, 0.4, 1.15, -2.85, 0.05, 0.05, 1.4, 0x2F5246, { seg: 6 });
  const engSign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.62), new THREE.MeshStandardMaterial({ map: makeSignTex(['英 语 角', 'English Corner'], { bg: '#244F45', fg: '#F7E7B4', cw: 384, ch: 140, font: 'bold 42px "Songti SC", serif' }), side: THREE.DoubleSide }));
  engSign.position.set(0.4, 1.82, -2.85); engG.add(engSign);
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
    registerFoliage(sphere(bigTreeG, 0.2, 5.4, -0.2, 2.9, 0x3A6C3D, { sy: 0.78 }));
    registerFoliage(sphere(bigTreeG, 1.55, 5.0, -0.85, 2.0, 0x4A7E48, { sy: 0.72, cast: false }));
    registerFoliage(sphere(bigTreeG, -1.25, 4.9, 0.55, 1.9, 0x457844, { sy: 0.74, cast: false }));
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
    const tgBig = tree(campus, tx, tz, { h: th, r: tr, leaf: tx < 0 ? 0x366639 : 0x3E7041 });
    registerFoliage(sphere(tgBig, -tr * 0.42, th + tr * 0.52, -tr * 0.25, tr * 0.68, 0x467B48, { cast: false }));
  }

  // 中学部（高中/初中教学楼，按俯瞰图落在林荫大道西侧 x=-22.2..+5.8，背面紧贴一整排浓密树木掩映！）
  const midG = makeBlock(campus, { x: -8.2, z: 54, w: 28, h: 14.5, d: 10.0, floors: 5, cols: 12, wall: '#F5F2EB', win: '#7292A8', tealStripes: true, kind: 'teaching' });
  // 1:1 卫星图：高中教学楼背面（南侧墙后）一整排茂密高大树木与绿篱灌木墙挡着，告别光秃秃！
  for (const [bx, bz, bh, br] of [
    [-22.2, 61.6, 3.6, 2.3], [-17.8, 61.2, 4.1, 2.5], [-13.2, 61.8, 3.8, 2.4],
    [-8.6,  61.2, 4.2, 2.6], [-4.0,  61.8, 3.9, 2.4], [0.6,   61.2, 4.0, 2.5], [5.2, 61.8, 3.5, 2.2],
    [-19.8, 65.2, 3.4, 2.2], [-11.0, 65.4, 3.8, 2.4], [-1.8,  65.2, 3.6, 2.3], [4.2, 65.4, 3.3, 2.1],
  ]) {
    tree(campus, bx, bz, { h: bh, r: br, leaf: Math.abs(Math.round(bx)) % 2 ? 0x3B6D3F : 0x487C49 });
  }
  box(campus, -8.2, 1.15, 60.0, 28.6, 1.2, 1.4, 0x2F5E35, { cast: false }); // 墙脚常绿密灌木带
  // 正对操场北立面：实心门廊平台 + 柱前 4 级落地石台阶 + 铁艺大门 + 扁平白色小屋檐门厅 + 金字「中学部」招牌红横幅
  box(campus, -8.2, 0.55 + 0.32, 48.0, 10.2, 0.64, 2.4, 0xDFD7C8); // 门廊实心平台（z=46.8..49.2）
  addSolidStairs(campus, { x: -8.2, z: 46.8, baseY: 0.55, width: 10.2, steps: 4, totalH: 0.64, depth: 1.45, dirZ: -1, color: 0xDFD7C8 });
  box(campus, -8.2, 4.15, 47.9, 10.5, 0.38, 2.6, 0xFBF8F2);
  addSnowBox(campus, -8.2, 4.46, 47.9, 10.62, 0.24, 2.72);
  box(campus, -8.2, 2.65, 48.95, 5.2, 2.9, 0.16, 0x35434F);
  const midBanner = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.75), new THREE.MeshStandardMaterial({ map: makeSignTex(['中 学 部'], { bg: '#C6342A', fg: '#F7DC78', cw: 512, ch: 96, font: 'bold 56px "Songti SC", serif' }) }));
  midBanner.position.set(-8.2, 4.17, 46.58); midBanner.rotation.y = Math.PI; campus.add(midBanner);
  for (const sx of [-4.4, 4.4]) cyl(campus, -8.2 + sx, 2.62, 46.95, 0.18, 0.18, 2.95, 0xFBF8F2, { seg: 8 });
  for (const sx of [-14.6, -1.8]) {
    box(campus, sx, 0.78, 47.6, 2.4, 0.45, 2.2, 0xD6CEC0, { cast: false });
    sphere(campus, sx, 1.35, 47.6, 0.85, 0x3D6A40, { sy: 0.78, cast: false });
  }
  tree(campus, -16.8, 47.4, { leaf: 0x629659, blossom: 0xF4A6BE, r: 1.9, h: 1.9 });
  tree(campus, 0.4, 47.4, { leaf: 0x629659, blossom: 0xF4A6BE, r: 1.9, h: 1.9 });

  // 东侧门：实心门廊平台 + 5 级矮石台阶 + 2023 航拍 `v1_31s.jpg` 东立面贯通顶底「深蓝玻璃竖向楼梯间通窗」+ 不锈钢扶手 + 素净统一浅米白与蓝白格无缝衔接广场 + 枝繁叶茂许愿大树！
  box(campus, 6.75, 0.55 + 0.38, 53.6, 1.9, 0.76, 6.4, 0xEAE4D9); // 东侧门实心门廊平台（x=5.8..7.7）
  addSolidStairs(campus, { x: 7.7, z: 53.6, baseY: 0.55, width: 6.4, steps: 5, totalH: 0.76, depth: 1.85, dirX: 1, color: 0xEAE4D9 });
  box(campus, 5.9, 2.75, 53.6, 0.30, 2.95, 4.6, 0x2A3B48);
  box(campus, 5.88, 9.65, 53.6, 0.16, 10.6, 2.6, 0x3C6A8C, { matOpts: { roughness: 0.22, metalness: 0.25 } }); // 东立面贯通蓝玻璃竖向楼梯窗（照 `lm_013.webp` & `v1_31s.jpg`！）
  for (const ly of [6.4, 9.2, 12.0]) box(campus, 5.94, ly, 53.6, 0.08, 0.12, 2.65, 0xE8E4DC, { cast: false });
  box(campus, 6.8, 4.25, 53.6, 2.2, 0.32, 6.6, 0xFBF8F2);
  addSnowBox(campus, 6.8, 4.53, 53.6, 2.32, 0.22, 6.72);
  for (const sz of [50.7, 56.5]) cyl(campus, 7.55, 2.74, sz, 0.12, 0.12, 2.86, 0xFBF8F2, { seg: 6 });
  const hrMat = MAT(0xD5DCE2, { metalness: 0.72, roughness: 0.28 });
  for (const hz of [50.48, 56.72]) {
    box(campus, 8.62, 1.72, hz, 2.02, 0.06, 0.06, 0, { mat: hrMat, rz: -0.39 });
    cyl(campus, 7.72, 1.74, hz, 0.035, 0.035, 0.86, 0, { mat: hrMat, seg: 6 });
    cyl(campus, 9.52, 0.98, hz, 0.035, 0.035, 0.86, 0, { mat: hrMat, seg: 6 });
  }
  // 与周边行政楼广场、操场主道色调完全统一的素净浅米白广场地坪（不再铺深灰/米黄变色棋盘格！）
  box(campus, 13.8, 0.57, 53.6, 12.6, 0.08, 10.6, 0xE8E1D4, { cast: false });
  // 中学部东侧特别高大葱郁的「许愿大树」（树冠舒展高大，树下仅留干净紧凑的浅石小树池，地面保持原色不变！）
  cyl(campus, 15.0, 0.78, 53.2, 1.48, 1.56, 0.46, 0xE2DCD2, { seg: 6 });
  cyl(campus, 15.0, 0.96, 53.2, 1.24, 1.28, 0.16, 0x6E5846, { seg: 6, cast: false });
  const wishTree = tree(campus, 15.0, 53.2, { h: 3.5, r: 2.75, leaf: 0x3D6E41 });
  registerFoliage(sphere(wishTree, -1.35, 5.2, 0.95, 1.75, 0x497E4B, { sy: 0.82, cast: false }));
  registerFoliage(sphere(wishTree,  1.25, 5.1, -0.85, 1.65, 0x356439, { sy: 0.84, cast: false }));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    box(campus, 15.0 + Math.cos(a) * 1.95, 4.1 + (i % 3) * 0.45, 53.2 + Math.sin(a) * 1.95, 0.14, 0.65, 0.04, 0xE8C39E, { cast: false });
  }

  registerClickable(midG, { title: '中学部教学楼', filter: F.middle, pinName: '中学部', pinPos: [-12, 18.5, 54], pinColor: '#244F45', priority: 10, tier: 1 });
  registerClickable(pavG, { title: '师魂亭 · 校园景观', filter: F.lm('campus'), pinName: '师魂亭', pinPos: [15.0, 6.2, 35.6], pinColor: '#B84A39', priority: 7, tier: 2 });
}

/* ---------- [3] 操场东侧：1:1 `lm_016.webp` 实拍原照「行政楼·老图书馆」(三层外延挑檐上下完全对齐同一条竖直线 + 玻璃外廊护栏 + 三柱平顶大门厅五级宽台阶 + 蓝白格纹广场 + 楼顶蓝底金字大招牌 + 广场乒乓球台) + 两栋「国际部」+ 枕木鹅卵石小路 ---------- */
{
  const adminG = new THREE.Group(); adminG.position.set(36, 0.55, 42);
  // 内收三层主体米白墙体 + 玻璃窗（外廊在四周挑出 1.6，每层外延上下齐平完全在一条直线上！）
  const aWallMat = makeFacadeMat({ floors: 3, cols: 9, wall: '#F4F0E6', win: '#5A7388', kind: 'teaching' });
  const aRoofMat = MAT(0xD8D2C6, { roughness: 0.86 });
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(19.0, 11.4, 21.8), [aWallMat, aWallMat, aRoofMat, aRoofMat, aWallMat, aWallMat]);
  aBody.position.y = 5.7; aBody.castShadow = true; aBody.receiveShadow = true; adminG.add(aBody);
  addContactShadow(adminG, 0, 0, 22.8, 25.4, 0.03);
  // 1F顶 / 2F顶 / 3F屋顶 三层「完全上下齐平同一条线」的宽大银灰外挑檐板（22.4 × 25.0）+ 2F/3F 透明浅青玻璃走廊护栏！
  const aFascia = MAT(0xBDC2C7, { roughness: 0.68 });
  const aGlassRail = MAT(0x96C0CC, { transparent: true, opacity: 0.55, roughness: 0.18 });
  for (const ey of [3.9, 7.6, 11.45]) {
    box(adminG, 0, ey, 0, 22.4, 0.44, 25.0, 0, { mat: aFascia });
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
  box(adminG, 0, 12.0, 0, 15.6, 0.85, 19.2, 0x5B6978);
  addSnowBox(adminG, 0, 11.79, 0, 22.5, 0.24, 25.1);
  addSnowBox(adminG, 0, 12.55, 0, 15.75, 0.26, 19.35);
  // 1:1 `lm_016.webp` 楼顶正西面巨幅蓝底金字大招牌「关怀心灵 关注个性 和谐整合 成就未来」
  box(adminG, -10.8, 13.1, 0, 0.35, 2.55, 16.6, 0x1E6AC4);
  const libRoofSign = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 2.35), new THREE.MeshStandardMaterial({ map: makeSignTex(['关怀心灵  关注个性  和谐整合  成就未来'], { bg: '#1D74D8', fg: '#F7DF5B', border: '#8FD0FF', cw: 1024, ch: 160, font: 'bold 46px "Songti SC", serif' }) }));
  libRoofSign.position.set(-11.02, 13.1, 0); libRoofSign.rotation.y = -Math.PI / 2; adminG.add(libRoofSign);
  // 1:1 `lm_016.webp` 正对门大门厅：实心门廊平台 + 3 根米白方柱稳立平台前沿 + 柱前 5 级实心落地宽台阶 + 深色玻璃大门
  box(adminG, -11.9, 0.40, 0, 4.4, 0.80, 11.4, 0xDFD7C8); // 门廊实心平台（x=-14.1..-9.7）
  addSolidStairs(adminG, { x: -14.1, z: 0, baseY: 0, width: 11.6, steps: 5, totalH: 0.80, depth: 1.85, dirX: -1, color: 0xDFD7C8, flare: 0.28 });
  box(adminG, -12.0, 4.15, 0, 4.4, 0.50, 11.4, 0, { mat: aFascia });
  addSnowBox(adminG, -12.0, 4.52, 0, 4.52, 0.24, 11.52);
  for (const pz of [-4.6, 0, 4.6]) {
    box(adminG, -13.6, 2.38, pz, 0.72, 3.16, 0.72, 0xE6DFD2);
    if (pz !== 0) box(adminG, -14.0, 2.38, pz, 0.06, 2.65, 0.44, 0x1A62B8, { cast: false }); // 外柱蓝色竖幅校训条
  }
  box(adminG, -9.6, 2.35, 0, 0.45, 3.1, 7.6, 0x223342); // 门厅内深色玻璃大门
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
  registerClickable(adminG, { title: '行政楼 · 老图书馆', filter: F.admin, pinName: '行政楼 · 老图书馆', pinPos: [36, 16.5, 42], pinColor: '#5B7065', priority: 9, tier: 1, era: 'old' });
  registerClickable(adminG, { title: '行政楼', filter: F.admin, pinName: '行政楼', pinPos: [36, 16.5, 42], pinColor: '#5B7065', priority: 9, tier: 1, era: 'new' });

  // 操场东侧：两栋紧挨的精巧 2 层深灰坡屋顶「国际部」+ 门口带柱浅米走廊雨棚 + 标志性高挑蓝三角玻璃幕墙框门 + 下方推拉门 + 很小巧「体育室」附房
  const intlG = new THREE.Group();
  makeBlock(intlG, { x: 31, z: 12, w: 9.8, h: 7.4, d: 13.0, floors: 2, cols: 6, wall: '#F2ECE2', win: '#7294AC', pitched: true, pitchAxis: 'z', pitchColor: 0x5B5752, kind: 'teaching' });
  makeBlock(intlG, { x: 31, z: -1.5, w: 9.8, h: 7.4, d: 11.5, floors: 2, cols: 5, wall: '#F2ECE2', win: '#7294AC', pitched: true, pitchAxis: 'z', pitchColor: 0x5B5752, kind: 'teaching' });
  // 面朝操场西立面：带白柱的「国际部门口走廊雨棚」（呼应 2018 公众号“国际部门口走廊搭帐篷”与 v8 实景！）
  for (const [cz, cd] of [[15.8, 4.8], [8.2, 4.8], [-1.5, 9.6]]) {
    box(intlG, 24.7, 3.65, cz, 2.8, 0.24, cd, 0xE7DFCE);
    addSnowBox(intlG, 24.7, 3.88, cz, 2.9, 0.20, cd + 0.1);
    for (let pz = cz - cd / 2 + 0.5; pz <= cz + cd / 2 - 0.4; pz += 2.3) {
      cyl(intlG, 23.5, 2.05, pz, 0.10, 0.10, 3.0, 0xF7F3EA, { seg: 6 });
    }
  }
  // 高挑蓝色三角形玻璃幕墙框门 + 白色斜边框 + 下方长方形推拉门 + 招牌与红色欢迎横幅
  prism(intlG, 25.3, 3.0, 12, 5.6, 5.4, 1.8, 0x2665A4, { ry: Math.PI / 2, matOpts: { transparent: true, opacity: 0.88, roughness: 0.14 } });
  box(intlG, 24.5, 5.6, 10.6, 0.24, 5.8, 0.24, 0xF5F2EB, { rx: 0.48 });
  box(intlG, 24.5, 5.6, 13.4, 0.24, 5.8, 0.24, 0xF5F2EB, { rx: -0.48 });
  box(intlG, 25.3, 1.75, 12, 0.6, 2.4, 4.8, 0x1D3F60);
  box(intlG, 24.35, 3.15, 12, 0.14, 0.48, 5.6, 0xC83228); // 红色欢迎横幅
  const iSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), new THREE.MeshStandardMaterial({ map: makeSignTex(['国 际 部'], { bg: '#215447', fg: '#F3D278', cw: 512, ch: 128, font: 'bold 62px "Songti SC", serif' }) }));
  iSign.position.set(25.9, 4.8, -1.5); iSign.rotation.y = -Math.PI / 2; intlG.add(iSign);
  // 紧邻小巧单层体育室附房
  makeBlock(intlG, { x: 32, z: -11.5, w: 7.8, h: 4.2, d: 5.8, floors: 1, cols: 3, wall: '#ECE6DA', win: '#7A99B0', pitched: true, pitchAxis: 'z', pitchColor: 0x7A5746, kind: 'teaching' });
  // 国际部门前（建筑与走车走路的操场东小道之间）：暖棕防腐木围栏（留出南北大门进出豁口，围起门前绿化边！）
  {
    const woodMat = MAT(0x7B4E2D, { roughness: 0.84 });
    const woodTopMat = MAT(0x8E5D38, { roughness: 0.78 });
    for (const [z1, z2] of [[-14.2, -4.2], [1.2, 9.0], [14.8, 19.6]]) {
      const len = z2 - z1, cz = (z1 + z2) / 2;
      box(intlG, 24.15, 0.72, cz, 0.45, 0.28, len, 0x3E703F, { cast: false }); // 木围栏内侧贴边窄绿带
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

  // 国际部东背面 & 北侧枕木小路两侧：成片鲜绿立体草坪绿化带 + 灌木丛与乔木（1:1 卫星图 `crop_east_sat.jpg`！）
  box(campus, 41.8, 0.59, 1.5, 10.6, 0.08, 35.0, 0x6AA35E, { cast: false });    // 国际部后面靠东围墙鲜绿草坪带
  box(campus, 35.4, 0.59, -25.8, 22.8, 0.08, 22.0, 0x6AA35E, { cast: false });  // 国际部北侧枕木小路周边大片草坪
  for (const [gx, gz] of [[39.5, 12], [41.2, 2], [40.0, -9], [31.5, -20], [34.5, -28], [39.0, -24], [33.0, -34]]) {
    tree(campus, gx, gz, { r: 1.65 + rnd() * 0.45, h: 2.0 + rnd() * 0.5, leaf: 0x457C44 });
  }
  for (const [bx, bz] of [[37.5, 8], [38.2, -3], [29.8, -16], [30.5, -24], [30.0, -31]]) {
    sphere(campus, bx, 0.96, bz, 0.78, 0x3A6F3E, { sy: 0.72, cast: false });
  }
  // 国际部北端旁边：沿操场东白护栏与东围墙之间向北延伸的「白鹅卵石嵌深色枕木小路」+ 校园通用木长凳（1:1 `media_1798167994579_9ca594a2.jpg`）
  for (let i = 0; i < 16; i++) {
    const pz = -15 - i * 1.45;
    const px = 24.8 + Math.sin(i * 0.45) * 1.1;
    box(campus, px, 0.64, pz, 2.4, 0.06, 1.35, 0xEBE7DE, { cast: false }); // 白鹅卵石底带（浮于草坪上）
    box(campus, px, 0.68, pz, 1.9, 0.08, 0.48, 0x4A3B31, { cast: false }); // 深色横向枕木
  }
  bench(campus, 27.6, -18, -Math.PI / 2);
  bench(campus, 27.6, -26, -Math.PI / 2);
  bench(campus, 27.6, -34, -Math.PI / 2);
}

/* ---------- [4] 操场西侧：小学部大院（按俯瞰图南延紧凑贴近中学部！北端圆弧波浪青绿压顶无窗户屋顶 + 蓝小操场与露天洗手台 + 实验楼连廊 + 圆形实验楼 + 路尽头独立公共厕所） ---------- */
{
  const priG = new THREE.Group();
  makeBlock(priG, { x: -29, z: 17.5, w: 9.2, h: 11.6, d: 42, floors: 4, cols: 16, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0xE6DFD0 });
  // 北端招牌圆弧曲面山墙（3 元材质数组 [侧立面, 纯浅米平整屋顶, 屋顶]，屋顶绝无窗户！）
  const arcWall = makeFacadeMat({ floors: 4, cols: 8, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching' });
  const arcRoof = MAT(0xE8E1D2, { roughness: 0.86 });
  const arcCyl = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 11.6, 28), [arcWall, arcRoof, arcRoof]);
  arcCyl.position.set(-29, 0.55 + 5.8, -3.5); arcCyl.castShadow = true; arcCyl.receiveShadow = true; priG.add(arcCyl);
  // 标志性平滑弧形波浪青绿压顶（精准朝北 -Z 面对泳池，零锯齿方块！）+ 底层蓝色柱廊门厅（1:1 `media_1798167900684_6adae90e.jpg`）
  const arcWave = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.36, 10, 32, Math.PI), MAT(0x36766D, { roughness: 0.72 }));
  arcWave.rotation.x = -Math.PI / 2; arcWave.position.set(-29, 0.55 + 11.75, -3.5); priG.add(arcWave);
  addSnowMesh(priG, new THREE.CylinderGeometry(4.66, 4.66, 0.26, 28), -29, 0.55 + 11.78, -3.5);
  const lowCanopy = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.38, 24, 1, false, Math.PI * 0.5, Math.PI), MAT(0x2E6D9A));
  lowCanopy.position.set(-29, 0.55 + 3.1, -3.5); priG.add(lowCanopy);
  addSnowMesh(priG, new THREE.CylinderGeometry(5.44, 5.44, 0.20, 24, 1, false, Math.PI * 0.5, Math.PI), -29, 0.55 + 3.38, -3.5);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.62 + (i / 4) * Math.PI * 0.76;
    cyl(priG, -29 + Math.sin(a) * 5.05, 0.55 + 1.55, -3.5 + Math.cos(a) * 5.05, 0.16, 0.16, 3.0, 0x2E6D9A, { seg: 8 });
  }
  // 1:1 卫星图 `crop_west_sat.jpg` & 2014 规划图：小学部北端向西横拉的 2 层「北翼横楼」（紧贴蓝小操场北沿小红棚，无缝咬合小学圆弧楼，彻底填实小操场与泳池间空档！）
  makeBlock(priG, { x: -42.0, z: -5.6, w: 15.6, h: 7.6, d: 4.6, floors: 2, cols: 7, wall: '#F5F1E8', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6A6D72 });
  // 1:1 卫星图 `crop_west_sat.jpg`：泳池/下沉图书馆西侧「更衣生活配套平房 + 紧贴西沿亮蓝色长雨棚」（昔日与今日共有，填实西围墙前空带！）
  {
    const westSvcG = new THREE.Group();
    makeBlock(westSvcG, { x: -44.2, z: -23.5, w: 5.4, h: 4.2, d: 24.5, floors: 1, cols: 7, wall: '#ECE8DF', win: '#6D8BA0', kind: 'teaching', roofColor: 0xD4CEC2 });
    // 紧挨配套房西沿的卫星图标志性亮蓝色长雨棚/车棚
    box(westSvcG, -48.6, 3.45, -21.5, 3.8, 0.24, 22.0, 0x4C79B8, { rz: 0.08 });
    addSnowBox(westSvcG, -48.62, 3.68, -21.5, 3.9, 0.22, 22.1, { rz: 0.08 });
    for (let pz = -31.5; pz <= -11.5; pz += 4.0) {
      cyl(westSvcG, -50.2, 1.95, pz, 0.09, 0.09, 2.9, 0xDCE2E8, { seg: 6 });
    }
    box(westSvcG, -48.6, 0.60, -21.5, 3.6, 0.08, 22.0, 0xD8D3C8, { cast: false });
    campus.add(westSvcG);
  }

  // 小学部独立围合蓝色小操场（精准对照 `sat_south_playground_zoom.jpg` 收至 z=-1.2..13.6，为院内南侧正方形小实验楼与工字形大实验楼留出真实地盘！）
  const miniG = new THREE.Group();
  box(miniG, -42.5, 0.60, 6.2, 13.4, 0.1, 14.8, 0x3D78A3, { cast: false });
  box(miniG, -42.5, 0.66, 6.2, 11.6, 0.04, 13.2, 0x4F90BC, { cast: false });
  // 小操场南延至两栋实验楼东侧的浅蓝小庭院地坪（1:1 卫星图！）
  box(miniG, -37.2, 0.59, 25.0, 6.8, 0.08, 25.0, 0x4A85AE, { cast: false });
  // 球场中线、中圈与端线白线
  box(miniG, -42.5, 0.70, 6.2, 11.4, 0.02, 0.16, 0xFFFFFF, { cast: false });
  const mRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.68, 24), MAT(0xFFFFFF));
  mRing.rotation.x = -Math.PI / 2; mRing.position.set(-42.5, 0.71, 6.2); miniG.add(mRing);
  // 小学部小操场南北两端及侧边 4 个立体蓝白柱篮球架！（俯瞰图实锤）
  for (const [hx, hz, ry] of [[-42.5, 0.4, 0], [-42.5, 12.1, Math.PI], [-36.9, 4.4, -Math.PI / 2], [-36.9, 8.6, -Math.PI / 2]]) {
    const hg = new THREE.Group(); hg.position.set(hx, 0.66, hz); hg.rotation.y = ry;
    box(hg, 0, 1.15, 0, 0.20, 2.3, 0.20, 0x265985);
    box(hg, 0, 2.25, 0.28, 1.35, 0.85, 0.12, 0xFFFFFF);
    const rimH = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 12), MAT(0xE0632B));
    rimH.rotation.x = Math.PI / 2; rimH.position.set(0, 1.98, 0.56); hg.add(rimH);
    miniG.add(hg);
  }
  // 2023 4K 航拍 `v1_42s.jpg` & `v2_06s.jpg`：小学部东沿西主道边一排很有辨识度的「矮棕榈树」（错开今日版蓝拱立柱，零穿模！）
  for (const pz of [3.2, 7.6, 12.0, 16.4, 20.8, 25.2, 29.6, 34.0]) {
    const pg = new THREE.Group(); pg.position.set(-22.8, 0.58, pz);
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
  // 小学部西侧面向小操场的出入口大门与实心石阶（小学生定期由此走出小操场活动、课后回楼！）
  box(priG, -33.68, 2.35, 6.2, 0.34, 2.9, 3.6, 0x26435C);
  box(priG, -34.25, 3.85, 6.2, 1.6, 0.24, 4.4, 0xF5F1E8);
  addSolidStairs(priG, { x: -33.6, z: 6.2, baseY: 0.55, width: 4.0, steps: 3, totalH: 0.42, depth: 1.05, dirX: -1, color: 0xE2DBD0 });
  // 小学部小操场边「露天瓷砖长条洗手台」（贴小学部西墙、紧邻小操场东侧南段，配不锈钢水槽 + 6 个银色水龙头 + 挡水背板！）
  {
    const washG = new THREE.Group(); washG.position.set(-34.45, 0.55, 11.4);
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
  const miniBall = sphere(playBalls, -42.0, 1.0, 4.6, 0.30, 0xE57A35);
  miniBall.userData.isMiniBball = true; miniBall.visible = false;
  priG.add(miniG);
  registerClickable(miniG, { title: '小学部小操场 · 露天洗手台', filter: F.primary, pinName: '小学部小操场', pinPos: [-42.5, 4.6, 6.2], pinColor: '#3E7EA8', priority: 6, tier: 2 });

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：小学操场里面南侧「较小正方形独栋实验楼」（3 层方正白墙青绿腰线 + 深灰平顶 + 朝东门厅雨棚！）
  const smallLabG = new THREE.Group();
  makeBlock(smallLabG, { x: -45.0, z: 18.2, w: 8.2, h: 8.2, d: 8.0, floors: 3, cols: 4, wall: '#F3EFE6', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6F7378 });
  box(smallLabG, -40.7, 1.85, 18.2, 0.45, 2.9, 2.8, 0x26435C); // 朝东面向小操场内院大门
  box(smallLabG, -40.2, 3.55, 18.2, 1.4, 0.26, 3.6, 0xEFEAE0); // 门厅雨棚
  // 1:1 2023 4K 航拍 `v2_60s.jpg`：两栋实验楼之间的「浓密翠绿爬山虎拱顶长廊隧道」（严实联通小学部与实验楼西侧庭院，告别零散小树！）
  {
    const tunG = new THREE.Group(); tunG.position.set(-41.2, 0.55, 24.4);
    for (let tx = -5.6; tx <= 5.6; tx += 2.2) {
      box(tunG, tx, 1.65, -1.65, 0.18, 3.2, 0.18, 0x5C6E58);
      box(tunG, tx, 1.65,  1.65, 0.18, 3.2, 0.18, 0x5C6E58);
    }
    registerVine(box(tunG, 0, 3.25, 0, 12.2, 0.36, 3.8, 0x2F6636));
    addSnowBox(tunG, 0, 3.96, 0, 12.1, 0.28, 3.6);
    const tCols = [0x2C6333, 0x3B783E, 0x4A8B48, 0x24552B];
    for (let vx = -5.8; vx <= 5.8; vx += 1.05) {
      registerVine(sphere(tunG, vx, 3.65 + rnd() * 0.25, (rnd() - 0.5) * 1.4, 1.15 + rnd() * 0.30, tCols[Math.floor(rnd() * tCols.length)], { sy: 0.72, cast: false }));
      registerVine(sphere(tunG, vx, 2.75, -1.78, 0.58, 0x3D7A41, { sy: 1.35, cast: false }));
      registerVine(sphere(tunG, vx, 2.75,  1.78, 0.58, 0x356E39, { sy: 1.35, cast: false }));
    }
    priG.add(tunG);
  }
  priG.add(smallLabG);
  registerClickable(smallLabG, { title: '小学部独栋小实验楼', filter: F.lab, pinName: '小实验楼', pinPos: [-45.0, 11.4, 18.2], pinColor: '#4E7C74', priority: 6, tier: 2 });

  // 工字形大实验楼 ↔ 小学部南段「亮浅米灰带盖连廊」（严丝合缝连接工字楼东侧中腰与小学主楼南段 + 檐口垂挂翠绿爬山虎！）
  const corrG = new THREE.Group();
  for (const cx of [-38.8, -36.8, -34.8, -33.2]) {
    cyl(corrG, cx, 2.35, 31.3, 0.16, 0.16, 3.6, 0xF8F5EE, { seg: 8 });
    cyl(corrG, cx, 2.35, 34.3, 0.16, 0.16, 3.6, 0xF8F5EE, { seg: 8 });
  }
  box(corrG, -36.2, 0.64, 32.8, 6.4, 0.12, 3.4, 0xE6DFD2, { cast: false });
  box(corrG, -36.2, 4.25, 32.8, 6.8, 0.36, 3.8, 0xECE8DF);
  addSnowBox(corrG, -36.2, 4.55, 32.8, 6.9, 0.24, 3.9);
  box(corrG, -36.2, 4.05, 32.8, 6.9, 0.10, 3.9, 0x487A70);
  for (let vx = -39.0; vx <= -33.4; vx += 1.3) {
    for (const vz of [30.85, 34.75]) {
      registerVine(sphere(corrG, vx, 4.28, vz, 0.40 + rnd() * 0.16, rnd() > 0.4 ? 0x3D7A42 : 0x528E4F, { sy: 0.72, cast: false }));
      if (rnd() > 0.4) registerVine(sphere(corrG, vx + 0.2, 3.65, vz, 0.26, 0x4A8548, { sy: 1.35, cast: false }));
    }
  }
  priG.add(corrG);
  registerClickable(corrG, { title: '实验楼连廊', filter: F.lab, pinName: '实验楼连廊', pinPos: [-36.2, 6.2, 32.8], pinColor: '#4E7C74', priority: 5, tier: 2 });

  // 1:1 卫星图 `sat_south_playground_zoom.jpg`：小学部大院西南角「粗壮工字形 + 南北上下两个对称半椭圆凸出」4 层大实验楼！
  const labG = new THREE.Group(); labG.position.set(-44.2, 0.55, 32.8);
  const labOpts = { floors: 4, wall: '#F2EEE5', win: '#7294AC', tealStripes: true, kind: 'teaching', roofColor: 0x6F7378 };
  // ① 粗壮工字中腰（南北向核心躯干）
  makeBlock(labG, { x: 0, z: 0, w: 8.6, h: 11.2, d: 14.2, cols: 6, ...labOpts });
  // ② 工字上横翼（北翼）与 下横翼（南翼），形成厚重规整工字形轮廓！
  makeBlock(labG, { x: 0, z: -4.9, w: 13.4, h: 11.2, d: 4.5, cols: 7, ...labOpts });
  makeBlock(labG, { x: 0, z:  4.9, w: 13.4, h: 11.2, d: 4.5, cols: 7, ...labOpts });
  // ③ 工字上下（正北面 & 正南面中央）标志性「深蓝玻璃竖向弧形楼梯间凸出」（照 2023 4K 航拍 `v2_60s.jpg` 醒目白框 + 湛蓝通高玻璃弧面！）
  const bayWallMat = makeFacadeMat({ floors: 4, cols: 6, wall: '#F2EEE5', win: '#2B6294', tealStripes: true, kind: 'teaching' });
  const bayTopMat = MAT(0x6F7378, { roughness: 0.86 });
  for (const bz of [-7.0, 7.0]) {
    const bay = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 11.2, 28), [bayWallMat, bayTopMat, bayTopMat]);
    bay.scale.set(3.2, 1, 1.85);
    bay.position.set(0, 5.6, bz);
    bay.castShadow = true; bay.receiveShadow = true;
    labG.add(bay);
    // 弧面中央通高湛蓝玻璃幕墙竖带（4K 航拍极具辨识度的标志细节！）
    box(labG, 0, 5.6, bz + (bz > 0 ? 1.80 : -1.80), 1.45, 10.6, 0.16, 0x235B8E, { matOpts: { roughness: 0.18, metalness: 0.30 } });
    const bayCap = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.36, 28), MAT(0x487A70));
    bayCap.scale.set(3.2, 1, 1.85);
    bayCap.position.set(0, 11.35, bz);
    labG.add(bayCap);
    addSnowMesh(labG, new THREE.CylinderGeometry(1.04, 1.04, 0.26, 28), 0, 11.66, bz, { sx: 3.2, sy: 1, sz: 1.85 });
  }
  // 朝东中腰连廊入口大门 + 朝南面向高中部前横路的南门雨棚与台阶
  box(labG, 4.35, 1.85, 0, 0.7, 3.2, 3.2, 0x26435C);
  box(labG, 0, 1.85, 8.75, 3.2, 3.0, 0.5, 0x26435C);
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
  // 朝北面向横路的男女双侧出入口雨棚 + 连排白色通风高窗 + 「公共洗手间」标识牌
  for (const dx of [-4.6, 4.6]) {
    box(wcG, dx, 1.42, -2.74, 1.65, 2.55, 0.16, 0x2D4558);
    box(wcG, dx, 2.88, -3.18, 2.3, 0.18, 0.95, 0xEAE4D8);
  }
  for (const wx of [-6.4, -2.2, 0, 2.2, 6.4]) {
    box(wcG, wx, 2.85, -2.73, 1.25, 0.68, 0.08, 0x5B7B92, { cast: false });
    box(wcG, wx, 2.85, 2.73, 1.25, 0.68, 0.08, 0x5B7B92, { cast: false });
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
  for (const hx of [-14, -1, 1, 14]) for (const hz of [-4.0, 4.0]) {
    box(courtG, hx, 1.25, hz, 0.22, 2.5, 0.22, 0x3B6B58);
    box(courtG, hx, 2.4, hz, 0.14, 0.95, 1.45, 0xFFFFFF);
  }
  for (const [bx, bz, tag] of [[-7, -45, 'northL'], [7, -51, 'northR']]) {
    const b = sphere(playBalls, bx, 1.0, bz, 0.38, 0xE07935);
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
    box(courtG, hx, 0.44, hz, hw, 0.88, hd, 0, { mat: bhMat });
  }
  // 卫星图 `zoom_sat_north_track_sandpit.jpg` 篮球场东侧紧挨绿林边的红屋顶体育器材棚
  box(campus, 25.8, 1.9, -48.5, 3.6, 2.8, 9.6, 0xEFEAE0);
  box(campus, 25.8, 3.45, -48.5, 4.1, 0.36, 10.2, 0xB83C2E);
  addSnowBox(campus, 25.8, 3.74, -48.5, 4.22, 0.24, 10.32);
  campus.add(courtG);
  registerClickable(courtG, { title: '篮球场群', filter: F.playground, pinName: '篮球场群', pinPos: [0, 5.2, -48], pinColor: '#C05A45', priority: 7, tier: 2 });

  // 1:1 2023 4K 航拍 `v2_24s.jpg`/`v2_30s.jpg`「一食堂（南北向长条形 2F 橙红顶檐 + 南端白门厅 + 门口斑马线）& 二食堂（北侧 1F）」：精准紧邻男生公寓正东！
  const cantG = new THREE.Group();
  makeBlock(cantG, { x: -17.5, z: -67.5, w: 11.2, h: 7.4, d: 20.5, floors: 2, cols: 8, wall: '#F2EFE9', win: '#7FA0B8', kind: 'teaching', roofColor: 0x6F7276 });
  box(cantG, -17.5, 7.95, -67.5, 11.6, 1.10, 20.9, 0xC6623B); // 航拍标志性顶部暖橙红宽檐边带！
  addSnowBox(cantG, -17.5, 8.63, -67.5, 11.72, 0.28, 21.02);
  box(cantG, -17.5, 1.9, -57.1, 4.4, 3.0, 0.45, 0x2F495E); // 朝南面向篮球场/斑马线的宽大主入口！
  box(cantG, -17.5, 3.65, -56.2, 6.8, 0.16, 2.0, 0x8CB5C9, { matOpts: { transparent: true, opacity: 0.72 } }); // 南门透明玻璃雨棚
  box(cantG, -23.2, 1.9, -66.0, 0.45, 3.0, 4.0, 0x2F495E); // 西侧面向男生公寓的干饭大门
  box(cantG, -24.0, 3.65, -66.0, 1.8, 0.16, 6.2, 0x8CB5C9, { matOpts: { transparent: true, opacity: 0.72 } });
  box(cantG, -23.4, 3.30, -66.0, 0.14, 0.46, 6.0, 0xC62E24); // 门口红色食品安全横幅
  const cMainSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.5), new THREE.MeshStandardMaterial({ map: makeSignTex(['学 生 食 堂', 'Dining Hall'], { bg: '#F2EFE9', fg: '#46423D', cw: 512, ch: 160, font: 'bold 54px "Songti SC", serif' }) }));
  cMainSign.position.set(-23.2, 5.5, -66.0); cMainSign.rotation.y = -Math.PI / 2; cantG.add(cMainSign);
  for (const pz of [-68.4, -63.6]) {
    cyl(cantG, -23.7, 0.9, pz, 0.24, 0.20, 0.5, 0xE8E4DC, { seg: 8 });
    sphere(cantG, -23.7, 1.38, pz, 0.45, 0x3D6E42, { cast: false });
  }
  for (let zi = -2; zi <= 2; zi++) box(cantG, -25.5, 0.62, -66 + zi * 0.95, 2.2, 0.03, 0.36, 0xF5F2EB, { cast: false }); // 西侧干饭大道斑马线
  for (let xi = -2; xi <= 2; xi++) box(cantG, -17.5 + xi * 0.95, 0.62, -54.2, 0.36, 0.03, 2.4, 0xF5F2EB, { cast: false }); // 航拍南门前白色斑马线！
  const cSign = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 1.1), new THREE.MeshStandardMaterial({ map: makeSignTex(['一','食','堂'], { bg: '#FFFFFF', fg: '#244F45', cw: 128, ch: 384, font: 'bold 72px "PingFang SC", sans-serif' }) }));
  cSign.position.set(-23.2, 4.6, -59.5); cantG.add(cSign);
  makeBlock(cantG, { x: -16.2, z: -83.2, w: 13.8, h: 4.5, d: 8.8, floors: 1, cols: 6, wall: '#F2E5D2', win: '#86A4B8', kind: 'teaching', roofColor: 0x7A7873 });
  const c2Sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.MeshStandardMaterial({ map: makeSignTex(['二 食 堂'], { bg: '#FFFFFF', fg: '#244F45', cw: 384, ch: 128, font: 'bold 58px "PingFang SC", sans-serif' }) }));
  c2Sign.position.set(-23.2, 3.7, -83.2); c2Sign.rotation.y = -Math.PI / 2; cantG.add(c2Sign);
  campus.add(cantG);
  registerClickable(cantG, { title: '一食堂 · 二食堂', filter: F.canteen, pinName: '食堂', pinPos: [-17.5, 10.6, -69], pinColor: '#B57435', priority: 9, tier: 1 });

  // 1:1 2023 4K 航拍 `v2_30s.jpg`/`v2_36s.jpg`/`v2_42s.jpg`「洁白十字花瓣组合男生公寓群 + 顶层水箱塔 + 北 L 型白宿舍楼 + 院前红白小亭」
  const boysG = new THREE.Group();
  const bOpts = { wall: '#F4F6F8', win: '#5A84A8', grid: true, kind: 'dorm', roofColor: 0x62666B };
  // ① 南组标志性「6层洁白十字花瓣组合塔楼」（中央核 + 四向花瓣翼 + 顶层八角凸起水箱塔！）
  makeBlock(boysG, { x: -41.5, z: -61.5, w: 16.4, h: 15.6, d: 7.4, floors: 6, cols: 7, ...bOpts }); // 东西花瓣翼
  makeBlock(boysG, { x: -41.5, z: -61.5, w: 7.4, h: 15.6, d: 16.4, floors: 6, cols: 7, ...bOpts }); // 南北花瓣翼
  cyl(boysG, -41.5, 17.6, -61.5, 3.5, 3.6, 2.4, 0xEAEEF2, { seg: 8 }); // 航拍超醒目的屋顶中央八角大水箱塔楼！
  cyl(boysG, -41.5, 18.88, -61.5, 3.55, 3.55, 0.20, 0x8A8E94, { seg: 8, cast: false });
  addSnowMesh(boysG, new THREE.CylinderGeometry(3.60, 3.60, 0.24, 8), -41.5, 19.10, -61.5);
  // 西侧紧贴男生公寓的航拍亮蓝色自行车棚
  box(boysG, -50.8, 3.2, -62.5, 3.4, 0.20, 12.6, 0x4E9BE0, { rz: 0.12 });
  addSnowBox(boysG, -50.83, 3.41, -62.5, 3.5, 0.20, 12.7, { rz: 0.12 });
  // ② 北组「洁白 L 型 5 层男生宿舍楼」（围合出中央开阔浅灰石板院落！）
  makeBlock(boysG, { x: -45.5, z: -80.5, w: 8.4, h: 13.6, d: 18.0, floors: 5, cols: 7, ...bOpts });
  makeBlock(boysG, { x: -37.2, z: -85.5, w: 16.2, h: 13.6, d: 8.2, floors: 5, cols: 7, ...bOpts });
  box(boysG, -34.5, 0.58, -73.0, 12.4, 0.06, 17.5, 0xDFDCD4, { cast: false }); // 男生公寓洁净浅灰石板中庭院落
  // 男生公寓朝东主入口门厅
  box(boysG, -32.8, 3.2, -61.5, 1.8, 0.35, 4.2, 0xDCD8D0);
  box(boysG, -33.2, 1.5, -61.5, 0.4, 2.8, 3.0, 0x352B26);
  // 航拍 `v2_30s.jpg` 宿舍前院南沿超醒目的「红白顶小亭/配电小屋」
  box(boysG, -35.8, 1.65, -52.2, 2.6, 2.2, 2.2, 0xF5F3EE);
  box(boysG, -35.8, 2.85, -52.2, 2.9, 0.24, 2.5, 0xC83E2E);
  box(boysG, -35.8, 2.98, -52.2, 0.85, 0.08, 2.52, 0xFAF8F3, { cast: false });
  addSnowBox(boysG, -35.8, 3.12, -52.2, 3.0, 0.22, 2.6);
  campus.add(boysG);
  registerClickable(boysG, { title: '男生公寓', filter: F.dorm, pinName: '男生公寓', pinPos: [-42, 20.2, -70], pinColor: '#7B6759', priority: 9, tier: 1 });
}

/* ---------- [6] 东南大花园区：L 型女生公寓（1:1 卫星图红砖内院 + 弯月水池 + 涉水石阶楼梯 + 叠石假山垂柳 + 圆柱大门厅）+ 南球场 + 音乐厅 ---------- */
const staffParkingCars = [];
{
  const girlsG = new THREE.Group();
  // 女生公寓西墙精准对齐林荫大道右手边（x=22.0），确保林荫道一路笔直畅通直通操场东侧与老图书馆广场！
  makeBlock(girlsG, { x: 32.0, z: 83.5, w: 20, h: 15.6, d: 9.0, floors: 6, cols: 10, wall: '#EFE2D4', win: '#7B8E9C', grid: true, kind: 'dorm', motto: '知而获智智达高远|修身立德德识双馨' });
  makeBlock(girlsG, { x: 41.5, z: 73.5, w: 9.0, h: 15.6, d: 21, floors: 6, cols: 6, wall: '#EFE2D4', win: '#7B8E9C', grid: true, kind: 'dorm' });
  // L 型女生公寓内院暖红砖广场（紧贴水池南岸，照 `girls_pond_sat_zoom.jpg`！）
  box(girlsG, 31.2, 0.59, 71.5, 11.4, 0.08, 14.0, 0xC99882, { cast: false });
  // 1:1 实拍原照 `lm_036.webp`「女生公寓大门厅」（紧扣 L 形内角，右缘严守 x≤36.9 绝不穿入东翼楼，门厅内实心高台 + 柱前紧凑 5 级落地石台阶 + 两盆门前绿植稳立平台！）
  const gPort = new THREE.Group(); gPort.position.set(34.25, 0.55, 78.95);
  box(gPort, 0, 0.38, -1.65, 5.2, 0.76, 3.3, 0xDAD5CC); // 门厅实心石平台（严贴 L 形两面墙，x∈[31.65, 36.85] 绝不穿东翼 x=37.0！）
  addSolidStairs(gPort, { x: 0, z: -3.3, baseY: 0, width: 5.2, steps: 5, totalH: 0.76, depth: 1.75, dirZ: -1, color: 0xDAD5CC }); // 柱前紧凑 5 级落地石台阶（z_world: 75.65→73.90）
  box(gPort, 0, 4.35, -1.65, 5.2, 1.55, 3.3, 0xC6C2BA);
  addSnowBox(gPort, 0, 5.24, -1.65, 5.32, 0.24, 3.42);
  cyl(gPort, -2.05, 2.18, -2.92, 0.34, 0.36, 2.86, 0x9C9992, { seg: 12 }); // 实拍门厅左侧灰石大圆柱，稳立平台顶面！
  box(gPort, 0.2, 2.22, -0.05, 3.6, 2.9, 0.25, 0x3D2B22);
  const gSign = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.20), new THREE.MeshStandardMaterial({ map: makeSignTex(['女 生 公 寓', 'Female Apartment'], { bg: '#BDB9B0', fg: '#FFFFFF', cw: 512, ch: 160, font: 'bold 50px "Songti SC", serif' }) }));
  gSign.position.set(0, 4.35, -3.32); gSign.rotation.y = Math.PI; gPort.add(gSign);
  for (const px of [-2.25, 2.15]) {
    cyl(gPort, px, 1.04, -3.02, 0.26, 0.20, 0.52, 0x454545, { seg: 10 });
    sphere(gPort, px, 1.52, -3.02, 0.46, 0x3A683E, { cast: false });
  }
  girlsG.add(gPort);

  // 1:1 卫星图「女生公寓北侧弯弯小水池 + 水中涉水石台阶楼梯 + 叠石假山小瀑 + 垂柳」（配实时平面倒影与柔波涟漪！）
  const pondG = new THREE.Group(); pondG.position.set(34.6, 0.55, 61.4);
  const wMat = makeReflectWaterMat({ tint: 0x3A8CA6, reflectMin: 0.34, reflectMax: 0.82, waveAmp: 0.012, waveFreq: 1.05 });
  const rimMat = MAT(0xB8B0A2, { roughness: 0.90 });
  // 弯月/葫芦双池水面与深色池底
  for (const [cx, cz, rx, rz] of [[-2.9, -0.1, 3.6, 2.9], [2.6, 0.2, 3.3, 2.6], [0, 0.1, 3.2, 2.2]]) {
    const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.36, 24), rimMat);
    rimMesh.scale.set(rx + 0.45, 1, rz + 0.45); rimMesh.position.set(cx, 0.18, cz); pondG.add(rimMesh);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 28), wMat);
    water.rotation.x = -Math.PI / 2;
    water.scale.set(rx, rz, 1); water.position.set(cx, 0.41, cz); pondG.add(water);
    waterReflectMeshes.push(water);
  }
  // 池岸天然叠石驳岸小石头
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rx = Math.cos(a) * 6.0, rz = Math.sin(a) * 3.1;
    if (Math.abs(rx) < 1.35) continue; // 让开中央跨水石台阶通道！
    sphere(pondG, rx, 0.42 + rnd() * 0.18, rz, 0.42 + rnd() * 0.24, i % 2 ? 0x8F8A80 : 0xA69D8F, { sy: 0.72, cast: false });
  }
  // 水池正中「水中涉水石台阶楼梯」（南岸 3 级下水台阶 + 5 块微露水面石踏步 + 北岸 3 级上岸台阶，照 `girls_pond_sat_zoom.jpg` 浅色跨水阶梯！）
  for (let st = 0; st < 3; st++) {
    box(pondG, 0.1, 0.36 - st * 0.08, 3.05 - st * 0.48, 2.1, 0.16, 0.46, 0xE2DAD0); // 南岸下水石台阶
    box(pondG, 0.1, 0.36 - st * 0.08, -2.95 + st * 0.48, 2.1, 0.16, 0.46, 0xE2DAD0); // 北岸上岸石台阶
  }
  for (let i = -2; i <= 2; i++) {
    box(pondG, 0.1, 0.36, i * 0.76, 1.85, 0.16, 0.56, 0xEAE3D8); // 水中半浸涉水石踏步楼梯
    box(pondG, -0.82, 0.46, i * 0.76, 0.14, 0.14, 0.50, 0xC6BEB0, { cast: false });
    box(pondG, 1.02, 0.46, i * 0.76, 0.14, 0.14, 0.50, 0xC6BEB0, { cast: false });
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
    const pColMat = MAT(0xE8E2D6, { roughness: 0.82 });
    const pBeamMat = MAT(0x7B563A, { roughness: 0.80 });
    for (const px of [-4.2, -1.4, 1.6, 4.4]) {
      box(pCorrG, px, 1.55, 2.55, 0.24, 2.9, 0.24, 0, { mat: pColMat });
      box(pCorrG, px, 1.55, 4.45, 0.24, 2.9, 0.24, 0, { mat: pColMat });
      box(pCorrG, px, 3.02, 3.50, 0.22, 0.18, 2.35, 0, { mat: pBeamMat, cast: false });
    }
    box(pCorrG, 0.1, 3.16, 3.50, 9.2, 0.24, 2.55, 0x6E5A48); // 长廊木石平盖顶
    addSnowBox(pCorrG, 0.1, 3.74, 3.50, 9.1, 0.24, 2.45);
    // 盖顶与前后檐口垂满浓密翠绿爬山虎叶簇（1:1 对照俯瞰图深绿爬山虎顶！）
    const pVineCols = [0x2F6637, 0x3E7B43, 0x4E8E4E, 0x295A31];
    for (let vx = -4.4; vx <= 4.6; vx += 0.92) {
      registerVine(sphere(pCorrG, vx, 3.45 + rnd() * 0.18, 3.50 + (rnd() - 0.5) * 1.1, 0.72 + rnd() * 0.26, pVineCols[Math.floor(rnd() * pVineCols.length)], { sy: 0.62, cast: false }));
      if (rnd() > 0.28) {
        registerVine(sphere(pCorrG, vx, 2.75 - rnd() * 0.32, 2.38, 0.34, 0x458046, { sy: 1.45, cast: false })); // 朝水池面垂落藤帘
        registerVine(sphere(pCorrG, vx, 2.82 - rnd() * 0.28, 4.62, 0.30, 0x3D7640, { sy: 1.35, cast: false })); // 朝内院面垂落藤帘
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
  // 1:1 2023 4K 航拍 `v1_16s.jpg`/`v1_21s.jpg`：女生公寓东墙外「L 形蓝彩钢坡顶附楼」（位于女生公寓东侧与教职工停车场北侧之间，零碰撞！）
  {
    const blueAnnex = new THREE.Group();
    box(blueAnnex, 49.4, 2.1, 82.0, 4.4, 3.2, 12.2, 0x62666C);
    pitchedRoof(blueAnnex, 49.4, 3.7, 82.0, 4.4, 12.2, 0.85, 0x3D8ED0, 'z');
    box(blueAnnex, 51.8, 2.1, 86.4, 4.6, 3.2, 4.4, 0x62666C);
    pitchedRoof(blueAnnex, 51.8, 3.7, 86.4, 4.6, 4.4, 0.80, 0x3D8ED0, 'x');
    box(blueAnnex, 51.8, 1.45, 88.64, 2.2, 2.0, 0.12, 0x2F7E62); // 航拍南侧绿卷帘门
    girlsG.add(blueAnnex);
  }
  campus.add(girlsG);
  registerClickable(girlsG, { title: '女生公寓 · 水池假山', filter: F.dorm, pinName: '女生公寓', pinPos: [36, 19.5, 76], pinColor: '#946B5C', priority: 9, tier: 1 });

  // 南侧红绿球场 + 2023 4K 航拍 `v1_11s.jpg`/`v1_16s.jpg` 东侧绿胶地「白色单杠/双杠健身器材阵」（向西微移 1.4m 留足绿区，与教职工停车场零碰撞！）
  const scG = new THREE.Group(); scG.position.set(33.6, 0.60, 99);
  const sc = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.1, 12), new THREE.MeshStandardMaterial({ map: makeBasketballTex(2, 1), roughness: 0.88 }));
  sc.receiveShadow = true; scG.add(sc);
  for (const hx of [-6.5, -0.6, 0.6, 6.5]) {
    box(scG, hx, 1.25, 0, 0.20, 2.5, 0.20, 0x3B6B58);
    box(scG, hx, 2.35, 0, 0.14, 0.9, 1.35, 0xFFFFFF);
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
  const sb = sphere(playBalls, 33.6, 1.0, 99, 0.36, 0xE07935);
  sb.userData.isBball = true; sb.userData.court = 'south'; sb.userData.baseX = 33.6; sb.userData.baseZ = 99;
  campus.add(scG);

  // 1:1 卫星图 `zoom_sat_south_gate_hall.jpg` & 2014 官方总体规划图：校门西侧「音乐厅 / 天文馆」复合体（原建一体：南端白色大圆球顶 + 正北紧连大型深灰平顶方形音乐厅主楼 + 东面圆弧白色玻璃转角塔与竖排校名 + 东大门厅！）
  const hallG = new THREE.Group(); hallG.position.set(1.6, 0.55, 113.0);
  addContactShadow(hallG, 0, 0, 15.2, 22.0, 0.03);
  // ① 南端标志性白色圆鼓基座 + 洁白大球形天文顶（紧靠校门南侧外广场！）
  cyl(hallG, 0.4, 3.4, 4.8, 5.4, 5.6, 6.8, 0xEFECE4, { seg: 28 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.35, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT(0xFAF7F0, { roughness: 0.42, metalness: 0.1 }));
  dome.position.set(0.4, 6.8, 4.8); dome.castShadow = true; hallG.add(dome);
  addSnowMesh(hallG, new THREE.SphereGeometry(5.46, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.38), 0.4, 6.86, 4.8);
  cyl(hallG, 0.4, 12.6, 4.8, 0.13, 0.24, 1.2, 0xD8A84E, { seg: 8 });
  // ② 正北紧连的「大型方形现代音乐厅主楼」（2014 规划图与 2025 卫星图原建一体，深灰平顶 + 洁白立面 + 大片高挑现代蓝灰玻璃幕墙！）
  box(hallG, -0.4, 4.2, -4.4, 13.6, 8.4, 11.2, 0xF3F0E8);
  box(hallG, -0.4, 8.55, -4.4, 14.0, 0.32, 11.6, 0x565A60); // 卫星图清晰可见的深灰平屋顶
  addSnowBox(hallG, -0.4, 8.85, -4.4, 14.12, 0.28, 11.72);
  box(hallG, -0.4, 9.1, -4.4, 5.2, 0.9, 4.4, 0x6A6E74);     // 屋顶舞台声学/设备机房
  addSnowBox(hallG, -0.4, 9.67, -4.4, 5.32, 0.24, 4.52);
  // 东立面面向校门广场的高挑现代蓝灰玻璃幕墙（1:1 `lm_030.webp`！）
  box(hallG, 6.46, 4.5, -7.2, 0.14, 6.2, 3.6, 0x3D627C, { matOpts: { roughness: 0.22, metalness: 0.25 } });
  box(hallG, 6.46, 4.5, -1.6, 0.14, 6.2, 3.4, 0x3D627C, { matOpts: { roughness: 0.22, metalness: 0.25 } });
  box(hallG, 0.4, 4.2, 0.8, 10.4, 7.6, 4.0, 0xF1EEE6); // 方形主楼与圆球顶之间的连体过渡廊大厅
  // ③ 东立面标志性「圆弧白色转角玻璃塔」（1:1 `lm_030.webp`：竖条窄玻璃窗 + 竖排深蓝校名！）
  cyl(hallG, 6.6, 4.55, -4.4, 1.75, 1.75, 8.9, 0xF7F5EE, { seg: 20 });
  cyl(hallG, 6.6, 9.1, -4.4, 1.82, 1.82, 0.24, 0x626A72, { seg: 20 });
  addSnowMesh(hallG, new THREE.CylinderGeometry(1.86, 1.86, 0.22, 20), 6.6, 9.33, -4.4);
  box(hallG, 8.28, 4.8, -4.4, 0.16, 6.8, 0.62, 0x3B6480); // 竖条窄窗
  const hallVertSign = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 5.6), new THREE.MeshStandardMaterial({ map: makeSignTex(['成','都','市','盐','道','街','外','语','学','校'], { bg: '#F7F5EE', fg: '#3A5878', cw: 96, ch: 768, font: 'bold 46px "Songti SC", serif' }) }));
  hallVertSign.position.set(7.65, 4.8, -5.85); hallVertSign.rotation.y = Math.PI - 0.55; hallG.add(hallVertSign);
  // ④ 面向校门广场正东的「音乐厅平顶大门厅」（实心门廊平台 + 双白柱立平台前沿 + 柱前 3 级实心落地宽石台阶 + 玻璃大门 +「音乐厅」牌！）
  box(hallG, 7.8, 0.24, 0.4, 2.8, 0.48, 5.2, 0xDFD7C8);
  addSolidStairs(hallG, { x: 9.2, z: 0.4, baseY: 0, width: 5.2, steps: 3, totalH: 0.48, depth: 1.20, dirX: 1, color: 0xDFD7C8, flare: 0.25 });
  box(hallG, 7.8, 3.65, 0.4, 2.8, 0.36, 5.4, 0x7A8088);
  addSnowBox(hallG, 7.8, 3.94, 0.4, 2.92, 0.22, 5.52);
  box(hallG, 6.55, 1.98, 0.4, 0.30, 3.0, 3.8, 0x1E2F3E);
  box(hallG, 6.72, 1.98, 0.4, 0.08, 2.9, 0.08, 0xEAE4D8);
  for (const dz of [-2.0, 2.8]) box(hallG, 8.9, 2.02, dz, 0.34, 3.08, 0.34, 0xEAE4D8);
  const hallTitle = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({ map: makeSignTex(['音 乐 厅'], { bg: '#5B4958', fg: '#FAF5E8', cw: 384, ch: 96, font: 'bold 52px "Songti SC", serif' }) }));
  hallTitle.position.set(9.22, 3.66, 0.4); hallTitle.rotation.y = Math.PI / 2; hallG.add(hallTitle);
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
  // 左门房 1 层
  box(og, -12.2, 2.1, 0, 7.6, 4.2, 5.2, 0xF8F5EE);
  box(og, -12.2, 4.45, 0, 8.4, 1.1, 6.0, 0x8F4230); // 红褐斜坡瓦檐
  addSnowBox(og, -12.2, 5.12, 0, 8.52, 0.26, 6.12);
  box(og, -12.2, 2.1, 2.66, 2.6, 2.0, 0.12, 0x263442);
  // 右门房 1.5 层标志性不对称大斜坡红褐瓦阁楼（门卫室主岗，配「门卫室」标牌与夜班暖窗灯！）
  box(og, 12.6, 2.3, 0, 8.8, 4.6, 5.6, 0xF8F5EE);
  box(og, 10.6, 4.75, 0, 4.8, 0.9, 6.2, 0x8F4230); // 左翼低檐
  addSnowBox(og, 10.6, 5.31, 0, 4.92, 0.24, 6.32);
  box(og, 13.8, 6.2, -0.3, 6.4, 3.2, 5.4, 0x8F4230); // 右高耸阁楼主体红瓦
  addSnowBox(og, 13.8, 7.92, -0.3, 6.54, 0.26, 5.54);
  box(og, 17.5, 5.2, -0.3, 1.2, 4.6, 5.5, 0x8F4230, { rz: 0.36 }); // 右侧标志性陡斜坡瓦面
  addSnowBox(og, 18.08, 5.38, -0.3, 0.28, 4.66, 5.6, { rz: 0.36 });
  box(og, 13.6, 6.1, 2.46, 3.8, 1.9, 0.22, 0xF8F5EE); // 正面白色阁楼凹框
  box(og, 13.6, 6.15, 2.60, 2.9, 1.25, 0.10, 0x2A435C); // 阁楼深蓝玻璃窗
  const guardWinOld = new THREE.MeshStandardMaterial({ color: 0x263442, emissive: 0xFFD98A, emissiveIntensity: 0 });
  lampMats.push(guardWinOld);
  box(og, 11.4, 2.1, 2.86, 2.6, 1.9, 0.12, 0x263442, { mat: guardWinOld });
  const ogDutySign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.52), new THREE.MeshStandardMaterial({ map: makeSignTex(['门 卫 室 · 校园安保'], { bg: '#1E4C7A', fg: '#FFFFFF', cw: 384, ch: 96, font: 'bold 34px "PingFang SC", sans-serif' }) }));
  ogDutySign.position.set(11.4, 3.52, 2.84); og.add(ogDutySign);
  // 门右车道红白自动起落道闸（有校车/车辆通过自动抬杆！）+ 校门外防冲撞圆石墩（照卫星图！）
  addGateBarrier(og, 8.15, 0.95, 3.25);
  for (const bx of [-9.2, -4.6, -2.3, 0, 2.3, 4.6, 9.6]) {
    sphere(og, bx, 0.30, 4.2, 0.28, 0xDCD7CE, { cast: false });
  }
  // 正中央棕褐色大理石影壁墙（金字题词）
  box(og, 0, 2.8, -1.8, 10.6, 5.6, 1.1, 0x623F2E);
  addSnowBox(og, 0, 5.71, -1.8, 10.72, 0.22, 1.24);
  const mMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['教育要面向现代化，', '面向世界，面向未来'], { bg: '#583728', fg: '#F3D278', font: 'bold 42px "Songti SC", serif' }) });
  const mF = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.4), mMat); mF.position.set(0, 2.9, -1.22); og.add(mF);
  const mB = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.4), mMat); mB.position.set(0, 2.9, -2.38); mB.rotation.y = Math.PI; og.add(mB);
  // 高挑白色网格横匾（「成都市盐道街中学外语学校」）+ 钢桁架立柱
  for (const sx of [-4.2, 4.2]) cyl(og, sx, 5.9, -1.8, 0.08, 0.08, 2.8, 0xD2D6DA, { seg: 6 });
  const sMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['成都市盐道街中学外语学校'], { bg: '#FBF8F2', fg: '#2D241C', grid: true, font: 'bold 54px "Songti SC", serif' }) });
  const spF = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.85), sMat); spF.position.set(0, 7.2, -1.5); og.add(spF);
  const spB = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.85), sMat); spB.position.set(0, 7.2, -2.1); spB.rotation.y = Math.PI; og.add(spB);
  // 影壁后高耸国旗杆 + 飘扬国旗
  cyl(og, 0, 6.8, -4.4, 0.08, 0.13, 13.6, 0xCDD1D6, { seg: 8 });
  sphere(og, 0, 13.7, -4.4, 0.16, 0xE8B34B);
  flagGate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.35), new THREE.MeshStandardMaterial({ color: 0xCF2820, side: THREE.DoubleSide }));
  flagGate.position.set(1.05, 12.6, -4.4); og.add(flagGate);
  // 左右黑铁艺大门（左门常闭，右门半敞留出校车进出通道！）
  for (let i = -2; i <= 2; i++) cyl(og, -6.8 + i * 0.65, 1.8, 0.3, 0.05, 0.05, 3.6, 0x202226, { seg: 6 });
  box(og, -6.8, 3.55, 0.3, 3.4, 0.14, 0.14, 0x202226);
  for (const gx of [5.15, 8.45]) cyl(og, gx, 1.8, 0.3, 0.07, 0.07, 3.6, 0x202226, { seg: 6 });
  // 门房前两棵修剪松柏树（右松柏外移至右檐外，完整露出门卫室招牌与保安执勤岗！）
  tree(og, -16.8, 3.8, { pine: true, h: 1.5 });
  tree(og, 15.8, 4.2, { pine: true, h: 1.7 });
  eraOld.add(og);
  registerClickable(og, { title: '老校门', filter: F.gate, pinName: '老校门', pinPos: [20, 14.5, 126], pinColor: '#8C624A', priority: 10, tier: 1, era: 'old' });

  // (b) 1:1 复原露天老泳池（南矩形 6 泳道大池 + 正北独立浅水小圆池 + 三面矮白砖细黑铁栏 + 圆弧腿不锈钢出发跳台 + 一排上下水双管铁扶梯 + 西侧亮浅米灰「风雨走廊」直连小学部！）
  const poolG = new THREE.Group(); poolG.position.set(-31, 0.55, -24);
  box(poolG, 0, 0.25, -1.6, 15.6, 0.5, 29.5, 0xECE7DC); // 洁净白色池岸台面
  // 南段标准矩形 6 泳道主池（实时平面镜面倒影 + 6 泳道清透池底 + 动态柔波高光！）
  const poolWaterMat = makeReflectWaterMat({ baseMap: makePoolTex(), tint: 0x4EAED0, reflectMin: 0.22, reflectMax: 0.72, waveAmp: 0.010, waveFreq: 0.80 });
  const pw = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 17.5), poolWaterMat);
  pw.rotation.x = -Math.PI / 2; pw.position.set(0.4, 0.54, 2.8); poolG.add(pw);
  waterReflectMeshes.push(pw);
  // 正北端独立浅水小圆形泳池（1:1 2014 规划图！与主池由 1.5 单位白池岸隔开，同享实时倒影）
  cyl(poolG, 0.4, 0.42, -10.8, 4.3, 4.5, 0.84, 0xECE7DC, { seg: 24 });
  const roundPoolMat = makeReflectWaterMat({ tint: 0x5CC0DB, reflectMin: 0.26, reflectMax: 0.76, waveAmp: 0.010, waveFreq: 0.95 });
  const rpw = new THREE.Mesh(new THREE.CircleGeometry(3.65, 28), roundPoolMat);
  rpw.rotation.x = -Math.PI / 2; rpw.position.set(0.4, 0.92, -10.8); poolG.add(rpw);
  waterReflectMeshes.push(rpw);
  // 四面 360° 全封闭矮白砖墙 + 细竖黑铁艺围栏栅栏（靠马路/小卖部/小学部/西侧风雨走廊严实围护防掉水，仅西侧留安全小铁门！）
  for (const ez of [-15.8, 12.6]) {
    box(poolG, 0, 0.45, ez, 15.4, 0.55, 0.30, 0xF7F3EA);
    for (let rx = -7.4; rx <= 7.4; rx += 1.1) cyl(poolG, rx, 1.12, ez, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
    box(poolG, 0, 1.56, ez, 15.4, 0.08, 0.08, 0x26292E, { cast: false });
    box(poolG, 0, 1.05, ez, 15.4, 0.05, 0.05, 0x26292E, { cast: false });
  }
  // 东侧紧挨操场西马路：完整加高黑铁艺防坠栅栏 + 栏杆外侧一层厚实修剪矮草垛/绿篱（1:1 泳池原照！）
  box(poolG, 7.6, 0.45, -1.6, 0.30, 0.55, 28.6, 0xF7F3EA);
  for (let rz = -15.4; rz <= 12.2; rz += 1.1) cyl(poolG, 7.6, 1.12, rz, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
  box(poolG, 7.6, 1.56, -1.6, 0.08, 0.08, 28.6, 0x26292E, { cast: false });
  box(poolG, 7.6, 1.05, -1.6, 0.05, 0.05, 28.6, 0x26292E, { cast: false });
  // 栏杆外侧齐整厚实深绿矮草垛/冬青绿篱墙（紧贴东栏杆外缘，不占西主道！）
  box(poolG, 8.12, 0.62, -1.6, 0.72, 1.12, 28.8, 0x2A5832);
  for (let hz = -15.2; hz <= 12.0; hz += 1.7) {
    sphere(poolG, 8.12, 1.16, hz, 0.42, hz % 2 ? 0x35693B : 0x2E5E35, { sx: 0.85, sy: 0.62, cast: false });
  }
  // 西侧靠风雨走廊：完整闭合围栏（在 z=1.5..4.5 处设一扇安全入口小铁门！）
  for (const [z1, z2] of [[-15.8, 1.2], [4.6, 12.6]]) {
    const len = z2 - z1, cz = (z1 + z2) / 2;
    box(poolG, -7.2, 0.45, cz, 0.28, 0.55, len, 0xF7F3EA);
    for (let rz = z1 + 0.4; rz <= z2 - 0.3; rz += 1.1) cyl(poolG, -7.2, 1.12, rz, 0.032, 0.032, 0.92, 0x26292E, { seg: 5, cast: false });
    box(poolG, -7.2, 1.56, cz, 0.08, 0.08, len, 0x26292E, { cast: false });
  }
  // 西侧安全小铁门门柱
  for (const gz of [1.2, 4.6]) box(poolG, -7.2, 0.95, gz, 0.32, 1.6, 0.32, 0xEAE4D8);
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
  // 1:1 实拍原照「泳池西侧欧式蓝色拱廊风雨走廊 + 湖蓝色走廊顶屋面/亮白内天花板与天蓝横梁 + 拱洞银白细护栏 + 浓密翠绿爬山虎藤蔓与白七里香花瀑」（南北拉通到位：北接小卖部与男生宿舍口，南接小学北翼与圆弧楼！）
  const wCorrG = new THREE.Group();
  const cBlueMat = MAT(0x2F88B8, { roughness: 0.66 });
  const cTopBlueMat = MAT(0x3B96C8, { roughness: 0.62 });
  for (let z = -16.0; z <= 15.0; z += 3.1) {
    box(wCorrG, -9.6, 2.25, z, 0.34, 3.5, 0.34, 0, { mat: cBlueMat });
    box(wCorrG, -7.2, 2.25, z, 0.34, 3.5, 0.34, 0, { mat: cBlueMat });
    box(wCorrG, -8.4, 3.78, z, 2.5, 0.24, 0.26, 0, { mat: cBlueMat, cast: false }); // 内侧天蓝色横梁
    if (z < 14.0) {
      // 面向泳池东侧标志性连续天蓝圆拱洞 + 下方矮红褐坐台与细白铁艺栏杆（1:1 `lm_056.webp`！）
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.20, 7, 12, Math.PI), cBlueMat);
      arch.rotation.y = Math.PI / 2; arch.position.set(-7.2, 2.75, z + 1.55); wCorrG.add(arch);
      if (Math.abs(z - 2.5) > 2.2) {
        box(wCorrG, -7.2, 0.92, z + 1.55, 0.38, 0.36, 2.8, 0x8F4938, { cast: false });
        box(wCorrG, -7.2, 1.55, z + 1.55, 0.06, 0.06, 2.8, 0xDCE2E8, { cast: false });
      }
    }
    // 廊脚修剪圆润小绿灌木（实拍泳池岸边一排小绿球！）
    if (Math.abs(z - 3.0) > 2.0) sphere(wCorrG, -6.55, 0.85, z, 0.42, 0x457D44, { sy: 0.85, cast: false });
  }
  box(wCorrG, -8.4, 0.62, -0.5, 3.0, 0.10, 32.0, 0xE6DFD2, { cast: false });
  box(wCorrG, -8.4, 3.92, -0.5, 3.1, 0.10, 31.8, 0xF7F6F0, { cast: false }); // 走廊内侧洁白内天花板
  box(wCorrG, -8.4, 4.16, -0.5, 3.5, 0.34, 32.4, 0, { mat: cTopBlueMat });  // 走廊顶面鲜亮湖蓝色天花板屋面！
  addSnowBox(wCorrG, -8.4, 4.46, -0.5, 3.58, 0.24, 32.5);
  // 走廊顶檐与东侧面向泳池垂满「茂密翠绿爬山虎藤蔓 + 奶白/淡黄七里香花瀑布」！（1:1 老照灵魂还原）
  const vineCols = [0x366E3C, 0x468448, 0x569653, 0x2E5D34];
  const qiliCols = [0xFAF7EA, 0xF5EFC8, 0xFFFFFF];
  for (let vz = -16.0; vz <= 15.2; vz += 1.35) {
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
  // 折向东无缝衔接小学北翼与圆弧蓝柱廊外缘（贴走泳池南墙与小学北翼间 3.5m 走廊，零穿模！）
  for (let x = -7.0; x <= -2.8; x += 2.1) {
    box(wCorrG, x, 2.25, 13.4, 0.32, 3.5, 0.32, 0, { mat: cBlueMat });
    box(wCorrG, x, 2.25, 15.6, 0.32, 3.5, 0.32, 0, { mat: cBlueMat });
  }
  box(wCorrG, -5.0, 0.62, 14.5, 7.6, 0.10, 2.8, 0xE6DFD2, { cast: false });
  box(wCorrG, -5.0, 3.92, 14.5, 7.5, 0.10, 2.9, 0xF7F6F0, { cast: false });
  box(wCorrG, -5.0, 4.16, 14.5, 7.9, 0.34, 3.2, 0, { mat: cTopBlueMat });
  addSnowBox(wCorrG, -5.0, 4.46, 14.5, 8.0, 0.24, 3.3);
  for (let vx = -7.6; vx <= -2.6; vx += 1.4) {
    registerVine(sphere(wCorrG, vx, 4.42, 13.1, 0.56, 0x458046, { sy: 0.75, cast: false }));
    registerBlossom(sphere(wCorrG, vx, 4.25, 12.9, 0.22, 0xFAF7E8, { cast: false }));
  }
  poolG.add(wCorrG);
  eraOld.add(poolG);
  registerClickable(poolG, { title: '露天老泳池', filter: F.pool, pinName: '露天老泳池', pinPos: [-31, 6.5, -22], pinColor: '#2F87A8', priority: 10, tier: 1, era: 'old' });
  registerClickable(wCorrG, { title: '泳池爬山虎风雨走廊', filter: F.pool, pinName: '风雨走廊', pinPos: [-39.4, 6.6, -11], pinColor: '#3D8266', priority: 6, tier: 2, era: 'old' });

  // (c) 昔日「临时板房小卖部」（照 2014 规划图与校友记忆：非全封闭实心墙房，而是泳池北端路边搭的轻型浅蓝白彩钢活动板房，敞开式卷帘门铺面，里面清清楚楚可见暖黄内景、彩色零食货架、透明冷饮冰柜、收银柜台与小卖部阿姨，朝北/朝东均清晰可看！）
  const shopG = new THREE.Group(); shopG.position.set(-34.0, 0.55, -42.5);
  // 轻型活动板房地台 + 后墙/西墙蓝白彩钢板（敞开朝北与朝东拐角铺面，告别封闭死墙！）
  box(shopG, 0, 0.14, 0, 12.6, 0.28, 4.4, 0xD8D3C8, { cast: false });
  box(shopG, 0, 1.68, 2.05, 12.4, 3.0, 0.24, 0xE6EEF4);        // 南侧彩钢活动板后墙
  box(shopG, -6.1, 1.68, 0, 0.24, 3.0, 4.2, 0xE6EEF4);         // 西侧彩钢板墙
  box(shopG, -4.6, 1.68, -2.05, 3.0, 3.0, 0.24, 0xE6EEF4);     // 朝北西段储物小间
  box(shopG, 0, 3.28, 0, 13.2, 0.22, 4.9, 0x4E7BA3, { rx: 0.05 }); // 轻薄蓝灰彩钢板斜顶屋面
  addSnowBox(shopG, 0, 3.49, 0, 13.32, 0.22, 5.02, { rx: 0.05 });
  // 彩钢板竖向接缝装饰条（一眼辨认活动板房质感！）
  for (let sx = -5.6; sx <= 5.6; sx += 1.6) {
    box(shopG, sx, 1.68, 2.19, 0.06, 2.9, 0.04, 0xB8C8D6, { cast: false });
  }
  // 敞开式铺面内景（暖黄内灯墙面 + 银灰卷起的卷帘门顶罩 + 3 排彩色零食货架 + 透明门冷饮冰柜 + 敞开售卖柜台 + 小卖部阿姨！）
  box(shopG, 1.4, 1.55, 1.85, 9.2, 2.55, 0.12, 0xFFF2D2, { cast: false }); // 暖黄明亮店铺内墙
  box(shopG, 1.4, 2.86, -2.02, 9.2, 0.44, 0.26, 0xB6BDC4);                 // 向上卷起的银灰卷帘门罩
  // 靠后墙 3 排彩色零食饮料货架（红/黄/蓝/绿商品点缀！）
  const snackCols = [0xD94B3D, 0xF2BE38, 0x3D85B8, 0x4E9E5A, 0xE67E45];
  for (let r = 0; r < 3; r++) {
    const rx = -1.8 + r * 2.5;
    box(shopG, rx, 1.25, 1.45, 2.1, 2.1, 0.52, 0xF5F2EB);
    for (let lv = 0; lv < 3; lv++) {
      for (let c = 0; c < 4; c++) {
        box(shopG, rx - 0.72 + c * 0.48, 0.65 + lv * 0.62, 1.26, 0.34, 0.36, 0.22, snackCols[(r + lv + c) % snackCols.length], { cast: false });
      }
    }
  }
  // 铺面右侧白色玻璃门冷饮冰柜（朝北/朝东拐角一眼可见！）
  box(shopG, 5.2, 1.15, 0.9, 1.15, 2.0, 0.95, 0xF7F9FB);
  box(shopG, 5.2, 1.22, 0.40, 0.92, 1.55, 0.06, 0x7EC4E0, { cast: false });
  box(shopG, 5.80, 1.22, 0.9, 0.06, 1.55, 0.72, 0x7EC4E0, { cast: false });
  // 敞开式售卖收银柜台（横在朝北与朝东拐角，底下留空不封闭，买零食直接伸手递！）
  box(shopG, 1.1, 0.62, -1.65, 8.2, 1.0, 0.68, 0xC98D56);
  box(shopG, 1.1, 1.14, -1.65, 8.3, 0.08, 0.76, 0xF5EFE4, { cast: false });
  box(shopG, 5.9, 0.62, -0.3, 0.68, 1.0, 2.2, 0xC98D56); // 东侧敞开小卖窗台
  // 柜台后戴围裙的小卖部阿姨
  const auntG = new THREE.Group(); auntG.position.set(1.2, 0.28, -0.75);
  const aBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.58, 4, 8), MAT(0xD96B5E));
  aBody.position.y = 0.78; auntG.add(aBody);
  sphere(auntG, 0, 1.46, 0, 0.25, 0xF2CCA6);
  sphere(auntG, 0, 1.54, 0.05, 0.26, 0x261E18);
  shopG.add(auntG);
  // 铺面前伸出的红白条纹伸缩遮阳雨棚 + 门口小冰棍箱与双面「小卖部」店招！
  box(shopG, 1.4, 2.55, -2.95, 9.6, 0.12, 1.9, 0xD94B3D, { rx: -0.26 });
  addSnowBox(shopG, 1.4, 2.71, -2.99, 9.68, 0.16, 1.96, { rx: -0.26 });
  for (let bx = -2.8; bx <= 5.4; bx += 1.6) box(shopG, bx, 2.58, -2.95, 0.65, 0.13, 1.92, 0xFAF6EE, { rx: -0.26, cast: false });
  box(shopG, 4.2, 0.56, -2.55, 1.25, 0.85, 0.72, 0xF7FAFC); // 门口冷饮冰棍箱
  const shSignMat = new THREE.MeshStandardMaterial({ map: makeSignTex(['小 卖 部 · 零食冷饮'], { bg: '#C63A2E', fg: '#FFF6E0', cw: 512, ch: 112, font: 'bold 48px "PingFang SC", sans-serif' }), side: THREE.DoubleSide });
  const shSignN = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.82), shSignMat);
  shSignN.position.set(1.2, 3.35, -2.18); shSignN.rotation.y = Math.PI; shopG.add(shSignN);
  const shSignE = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.72), shSignMat);
  shSignE.position.set(6.28, 3.32, 0); shSignE.rotation.y = Math.PI / 2; shopG.add(shSignE);
  eraOld.add(shopG);
  registerClickable(shopG, { title: '昔日临时板房小卖部', filter: F.canteen, pinName: '小卖部', pinPos: [-34.0, 6.2, -42.5], pinColor: '#C46838', priority: 6, tier: 2, era: 'old' });

  // (d) 篮球场正北偏东（食堂正东侧，1:1 卫星图 16 号！）：原美乐幼儿园（正常建筑平檐门厅 + 宽大双开透明玻璃大门 + 实心落地台阶！）
  const kdG = makeBlock(eraOld, { x: 6, z: -69, w: 22, h: 7.2, d: 10.5, floors: 2, cols: 7, wall: '#F8DFB6', win: '#7FA0B8', pitched: true, pitchAxis: 'x', pitchColor: 0xC86B4E, kind: 'teaching' });
  box(eraOld, 6, 0.55 + 0.24, -62.6, 7.4, 0.48, 2.4, 0xE6DFD2); // 幼儿园实心门厅平台
  addSolidStairs(eraOld, { x: 6, z: -61.4, baseY: 0.55, width: 7.4, steps: 3, totalH: 0.48, depth: 1.15, dirZ: 1, color: 0xE6DFD2 });
  box(eraOld, 6, 4.25, -62.6, 7.6, 0.42, 2.8, 0xFAF6EE); // 正常平檐门厅顶
  addSnowBox(eraOld, 6, 4.58, -62.6, 7.72, 0.24, 2.92);
  for (const px of [2.5, 9.5]) cyl(eraOld, px, 2.55, -61.6, 0.16, 0.16, 3.05, 0xFAF6EE, { seg: 8 });
  box(eraOld, 6, 2.45, -63.4, 5.2, 3.0, 0.22, 0x6AA2BE, { matOpts: { transparent: true, opacity: 0.78, roughness: 0.14 } }); // 宽大透明玻璃大门
  box(eraOld, 6, 2.45, -63.26, 0.10, 2.9, 0.10, 0xF5F2EB); // 双开门中缝立框
  const kdSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.88), new THREE.MeshStandardMaterial({ map: makeSignTex(['美 乐 幼 儿 园'], { bg: '#C86B4E', fg: '#FFF9EC', cw: 512, ch: 96, font: 'bold 52px "Songti SC", serif' }) }));
  kdSign.position.set(6, 4.86, -61.22); eraOld.add(kdSign);
  // 幼儿园门前西侧多彩儿童活动地垫 + 东侧连接操场东主道的「校车接送车道与黄线停靠区」
  box(eraOld, 1.6, 0.60, -59.2, 8.4, 0.08, 3.4, 0xE6BA68, { cast: false });
  cyl(eraOld, -0.8, 0.66, -59.2, 1.0, 1.0, 0.06, 0xD96B5E, { seg: 16, cast: false });
  cyl(eraOld, 3.8, 0.66, -59.2, 1.0, 1.0, 0.06, 0x5CA8C4, { seg: 16, cast: false });
  box(eraOld, 14.8, 0.58, -58.8, 14.8, 0.08, 3.8, 0xDED7C9, { cast: false }); // 幼儿园校车专用接送车道（连东主道 x=21.6）
  for (const dz of [-1.45, 1.45]) box(eraOld, 12.2, 0.63, -58.8 + dz, 6.2, 0.03, 0.14, 0xE8B93C, { cast: false });
  for (const dx of [-3.1, 3.1]) box(eraOld, 12.2 + dx, 0.63, -58.8, 0.14, 0.03, 3.0, 0xE8B93C, { cast: false });
  registerClickable(kdG, { title: '原美乐幼儿园', filter: F.kinder, pinName: '原美乐幼儿园', pinPos: [6, 12.2, -69], pinColor: '#D4804A', priority: 8, tier: 2, era: 'old' });
}

// === 今日盐外 ===
{
  // (a) 1:1 2023 4K 航拍 `v1_01s.jpg`/`v1_06s.jpg` + `lm_002.webp`/`lm_004.webp`（今日盐外专属纵深布局！昔日老校门原貌丝毫不动！）：
  // 南端外铁艺大门+左右现代灰门房+道闸+石墩 → 门内开阔灰砖广场+红书卷+小方水池+樱花道 → 广场北端孔子像三阶平台 → 广场尽头三开间灰色「成都盐外」牌坊！
  const ng = new THREE.Group(); ng.position.set(20, 0.55, 126); ng.rotation.y = 0.22;
  const st = MAT(0x8D8982), dk = MAT(0x6D6962);
  // ① 南端外大门线（lz = +2.4）：黑铁艺围栏门 + 左右灰色现代门卫岗亭 + 76号门牌 + 右车道自动起落道闸 + 外侧防冲撞石墩！
  const guardWinNew = new THREE.MeshStandardMaterial({ color: 0x263B4D, emissive: 0xFFD98A, emissiveIntensity: 0 });
  lampMats.push(guardWinNew);
  for (const [gx, label] of [[-10.4, '访 客 登 记'], [11.6, '警 务 室 · 门 卫']]) {
    box(ng, gx, 1.85, 1.2, 4.2, 3.7, 3.6, 0x7A7873);
    box(ng, gx, 3.82, 1.2, 4.7, 0.32, 4.1, 0x5A5854);
    addSnowBox(ng, gx, 4.10, 1.2, 4.82, 0.24, 4.22);
    box(ng, gx, 2.05, 3.04, 2.6, 1.65, 0.12, 0x263B4D, { mat: guardWinNew });
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.48), new THREE.MeshStandardMaterial({ map: makeSignTex([label], { bg: '#1D528C', fg: '#FFFFFF', cw: 384, ch: 84, font: 'bold 34px "PingFang SC", sans-serif' }) }));
    gs.position.set(gx, 3.35, 3.06); ng.add(gs);
  }
  // 左右花岗岩石门柱 + 蓝底白字「机场路土桥段 76号」门牌（照 `lm_007.webp`）
  for (const px of [-8.0, 4.6, 9.1]) box(ng, px, 1.55, 2.65, 0.85, 3.1, 0.85, 0xC6C2B9);
  const no76 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.78), new THREE.MeshStandardMaterial({ map: makeSignTex(['机场路土桥段', '76号'], { bg: '#1D528C', fg: '#FFFFFF', cw: 256, ch: 160, font: 'bold 42px "PingFang SC", sans-serif' }) }));
  no76.position.set(9.1, 2.15, 3.10); ng.add(no76);
  for (let fx = -7.6; fx <= 4.2; fx += 0.65) cyl(ng, fx, 1.12, 2.65, 0.035, 0.035, 2.1, 0x202226, { seg: 5, cast: false });
  box(ng, -1.7, 2.15, 2.65, 12.0, 0.10, 0.10, 0x202226, { cast: false });
  addGateBarrier(ng, 8.65, 2.65, 3.8);
  for (const bx of [-8.8, -6.2, -3.6, -1.0, 1.6, 4.2, 9.6]) sphere(ng, bx, 0.30, 4.6, 0.26, 0xDCD7CE, { cast: false });
  // ② 门内纵深灰砖大广场：航拍标志性「黑石方水池」+「红色书卷雕塑」+ 两侧红砖花箱樱花树（绝不挡右校车通道！）
  box(ng, 1.8, 0.05, -4.6, 17.5, 0.10, 14.5, 0xDFDCD4, { cast: false });
  box(ng, -1.8, 0.14, 0.2, 3.2, 0.22, 2.2, 0x353C44, { cast: false }); // 航拍 `v1_01s.jpg` 门内暗石方水池
  box(ng, -1.8, 0.26, 0.2, 2.7, 0.06, 1.7, 0x45748A, { cast: false });
  box(ng, 2.0, 0.30, -1.8, 4.2, 0.58, 2.2, 0xA64234); // 航拍 `v1_01s.jpg` 红砖书卷雕塑
  box(ng, 2.0, 0.78, -1.8, 3.7, 0.42, 1.7, 0xC4382A);
  cyl(ng, 0.15, 0.92, -1.8, 0.46, 0.46, 1.75, 0xB02C20, { seg: 14, rx: Math.PI / 2 });
  for (const tz of [-3.4, -7.2]) {
    for (const sx of [-5.2, 8.6]) {
      box(ng, sx, 0.36, tz, 1.25, 0.72, 1.25, 0xB8543E, { cast: false });
      tree(ng, sx, tz, { leaf: 0xEEB8C5, blossom: 0xF8D5DF, r: 1.45, h: 1.7 });
    }
  }
  // ③ 广场北端（lz = -10.8，中心偏东 lx = +2.6 彻底避开音乐厅与西矮围墙！）：三开间灰色民国拱形牌坊 + 正前方三阶平台孔子像！
  const archG = new THREE.Group(); archG.position.set(2.6, 0, -10.8);
  for (const [px, ph] of [[-7.4, 6.2], [-3.0, 8.4], [3.0, 8.4], [7.4, 6.2]]) box(archG, px, ph / 2, 0, 1.2, ph, 1.55, 0, { mat: st });
  box(archG, 0, 7.8, 0, 7.6, 2.1, 1.7, 0, { mat: st });
  box(archG, 0, 9.25, 0, 5.4, 0.9, 1.75, 0, { mat: dk });
  addSnowBox(archG, 0, 9.81, 0, 5.56, 0.24, 1.88);
  addSnowBox(archG, 0, 8.96, 0, 7.72, 0.22, 1.82);
  const mArch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.28, 8, 20, Math.PI), dk); mArch.position.set(0, 3.8, 0); archG.add(mArch);
  for (const sx of [-5.2, 5.2]) {
    box(archG, sx, 5.8, 0, 4.4, 1.35, 1.5, 0, { mat: st });
    addSnowBox(archG, sx, 6.58, 0, 4.54, 0.22, 1.62);
    const sArch = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.20, 8, 16, Math.PI), dk); sArch.position.set(sx, 3.3, 0); archG.add(sArch);
  }
  const pF = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshStandardMaterial({ map: makeSignTex(['成 都 盐 外'], { bg: '#EFEBE2', fg: '#23201C' }) }));
  pF.position.set(0, 7.8, 0.88); archG.add(pF);
  const pB = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.05), new THREE.MeshStandardMaterial({ map: makeSignTex(['厚 德 载 物'], { bg: '#EFEBE2', fg: '#23201C' }) }));
  pB.position.set(0, 7.8, -0.88); pB.rotation.y = Math.PI; archG.add(pB);
  // 孔子像稳立在牌坊正前方（南侧 lz=+3.2）三阶方台与四角矮树花池中央（1:1 航拍 `v1_06s.jpg`！）
  box(archG, 0, 0.24, 3.2, 5.8, 0.48, 3.6, 0x8F8B84);
  addSolidStairs(archG, { x: 0, z: 5.0, baseY: 0, width: 5.8, steps: 3, totalH: 0.48, depth: 0.95, dirZ: 1, color: 0x9C9890 });
  box(archG, 0, 1.24, 3.2, 1.85, 1.52, 1.55, 0xA85848);
  cyl(archG, 0, 3.35, 3.2, 0.50, 0.72, 2.8, 0xD2C4B5, { seg: 12 });
  sphere(archG, 0, 5.05, 3.2, 0.42, 0xD6C8B9);
  for (const fx of [-2.4, 2.4]) for (const fz of [1.8, 4.4]) {
    box(archG, fx, 0.56, fz, 0.85, 0.24, 0.85, 0x7A7772, { cast: false });
    sphere(archG, fx, 1.08, fz, 0.46, 0x3D7A41, { cast: false });
  }
  ng.add(archG);
  eraNew.add(ng);
  registerClickable(ng, { title: '东南门 · 孔子广场', filter: F.gate, pinName: '东南门 · 孔子广场', pinPos: [20, 13.5, 118], pinColor: '#8C624A', priority: 10, tier: 1, era: 'new' });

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
  addContactShadow(libG, -4.8, 0, 8.4, 28.4, 0.03);
  const slatMat = MAT(0x5E4332, { roughness: 0.78 });
  const glassRailMat = MAT(0xB8DAE8, { transparent: true, opacity: 0.46, roughness: 0.16 });
  const railSteelMat = MAT(0xDCE2E8, { metalness: 0.75, roughness: 0.25 });

  // ① 西半侧：2 层现代浅灰白 + 深棕垂直木格栅主楼（照 `lm_018.webp`！）
  box(libG, -4.8, 3.4, 0, 7.2, 6.8, 27.6, 0xEBE7DF); // 主楼体
  box(libG, -4.5, 6.95, 0, 8.2, 0.36, 28.2, 0x9E9B95); // 现代浅灰平屋顶大挑檐
  addSnowBox(libG, -4.5, 7.26, 0, 8.32, 0.28, 28.32);
  box(libG, -4.5, 3.55, 0, 8.0, 0.28, 28.0, 0xA6A39D); // 二层外廊楼板挑檐
  // 一层落地玻璃大厅 + 二层长外廊通窗
  box(libG, -1.15, 1.75, 0, 0.18, 3.1, 25.8, 0x263B4C, { matOpts: { roughness: 0.20, metalness: 0.25 } });
  box(libG, -1.15, 5.15, 0, 0.18, 2.7, 25.8, 0x2D465A, { matOpts: { roughness: 0.20, metalness: 0.25 } });
  // 东立面标志性一排排「深棕垂直木格栅遮阳条」（照 `lm_018.webp` 外立面灵魂特征！）
  for (let gz = -12.4; gz <= 12.4; gz += 3.6) {
    for (let k = -1; k <= 1; k++) {
      box(libG, -0.58, 5.2, gz + k * 0.28, 0.14, 3.1, 0.11, 0, { mat: slatMat });
    }
    if (gz > 2.5 || gz < -6.5) {
      for (let k = -1; k <= 1; k++) {
        box(libG, -0.58, 1.8, gz + k * 0.28, 0.14, 3.2, 0.11, 0, { mat: slatMat });
      }
    }
  }
  // 一层正面标志性「几何拼色翠绿植艺墙」（照 `lm_018.webp` 中右那面超醒目绿色几何植物墙！）
  box(libG, -0.82, 1.80, -1.8, 0.22, 3.05, 7.6, 0x3D8A42);
  box(libG, -0.68, 1.80, -3.4, 0.10, 2.6, 2.4, 0x5BA852, { rz: 0.25, cast: false });
  const greenSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshStandardMaterial({ map: makeSignTex(['关爱若盐', '适融有道'], { bg: '#F7F5EE', fg: '#4D6B4A', cw: 256, ch: 224, font: 'bold 42px "Songti SC", serif' }) }));
  greenSign.position.set(-0.64, 1.9, -1.6); greenSign.rotation.y = Math.PI / 2; libG.add(greenSign);
  // 二层开放长外廊透明玻璃护栏 + 银色扶手
  box(libG, -0.62, 4.18, 0, 0.08, 0.95, 27.2, 0, { mat: glassRailMat, cast: false });
  box(libG, -0.62, 4.68, 0, 0.10, 0.07, 27.4, 0, { mat: railSteelMat, cast: false });

  // ② 东北半块：2025 卫星图 `zoom_sunken_lib.jpg` 标志性「亮蓝色矩形平顶半地下阅览厅」（四条镂空窄白铝框边，中间清透蓝顶全露！）
  box(libG, 3.6, 1.25, -5.8, 8.2, 2.5, 14.6, 0x628FA8, { matOpts: { transparent: true, opacity: 0.84, roughness: 0.18 } });
  box(libG, 3.6, 2.68, -5.8, 8.8, 0.36, 15.2, 0x3D6BA8); // 卫星图标志性纯湖蓝矩形屋顶！
  addSnowBox(libG, 3.6, 2.98, -5.8, 8.92, 0.26, 15.32);
  box(libG, 3.6, 2.90, -13.3, 8.9, 0.12, 0.24, 0xE4E8EC, { cast: false });
  box(libG, 3.6, 2.90,   1.7, 8.9, 0.12, 0.24, 0xE4E8EC, { cast: false });
  box(libG, -0.75, 2.90, -5.8, 0.24, 0.12, 15.2, 0xE4E8EC, { cast: false });
  box(libG,  7.95, 2.90, -5.8, 0.24, 0.12, 15.2, 0xE4E8EC, { cast: false });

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
    // 每隔两级宽坐台表面镶一条暖原木休憩坐板（1:1 `lm_018.webp` 左下阶梯坐台！）
    if (s === 1 || s === 3) box(libG, 2.8, sy + 0.03, sz, 5.2, 0.05, 0.42, 0x9C7552, { cast: false });
  }
  // 阶梯东侧无障碍斜坡/扶手栏杆
  box(libG, 7.1, 0.95, 9.6, 0.08, 0.08, 5.8, 0, { mat: railSteelMat, rx: 0.22, cast: false });
  // 地面外沿一圈「透明玻璃不锈钢围栏 + 暖深棕木箱花坛」（1:1 `lm_018.webp` 前景标志元素！）
  box(libG, 8.55, 1.90, 0.5, 0.08, 0.96, 26.8, 0, { mat: glassRailMat, cast: false });
  box(libG, 8.55, 2.40, 0.5, 0.10, 0.07, 27.0, 0, { mat: railSteelMat, cast: false });
  for (let rz = -12.0; rz <= 13.0; rz += 3.2) {
    cyl(libG, 8.55, 1.92, rz, 0.035, 0.035, 1.0, 0, { mat: railSteelMat, seg: 6, cast: false });
  }
  for (let pz = -10.5; pz <= 11.5; pz += 4.4) {
    box(libG, 8.92, 0.98, pz, 0.62, 0.72, 1.65, 0x7A4E2E); // 暖深棕防腐木箱花坛
    sphere(libG, 8.92, 1.46, pz, 0.46, 0x3D7A42, { sy: 0.62, sz: 1.45, cast: false });
  }
  // 阶梯广场边缘白色立体标志大字雕塑「YDJFS」（1:1 `lm_018.webp` 左侧灵魂地标！）
  const ydjfsSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.15), new THREE.MeshStandardMaterial({ map: makeSignTex(['Y D J F S'], { bg: '#EAE6DE', fg: '#FFFFFF', cw: 512, ch: 160, font: 'bold 92px "PingFang SC", sans-serif' }), transparent: true }));
  ydjfsSign.position.set(1.2, 1.75, 11.6); ydjfsSign.rotation.y = Math.PI / 2; libG.add(ydjfsSign);
  for (let li = 0; li < 5; li++) {
    box(libG, 0.9, 1.68, 10.2 + li * 0.68, 0.24, 0.85, 0.44, 0xFAF8F3);
  }
  // 1:1 2023 4K 航拍 `v1_42s.jpg`/`v2_18s.jpg` 实景彩蛋：下沉图书馆东南角路边的经典「红色英式复古电话亭」！
  {
    const pbG = new THREE.Group(); pbG.position.set(8.65, 1.44, 14.35);
    box(pbG, 0, 1.25, 0, 1.05, 2.45, 1.05, 0xC42B23);
    box(pbG, 0, 1.32, 0, 1.09, 1.42, 0.72, 0xE6EFF5, { cast: false });
    box(pbG, 0, 1.32, 0, 0.72, 1.42, 1.09, 0xE6EFF5, { cast: false });
    box(pbG, 0, 1.32, 0, 1.11, 0.08, 0.74, 0xC42B23, { cast: false });
    box(pbG, 0, 2.58, 0, 1.15, 0.24, 1.15, 0xA82019);
    sphere(pbG, 0, 2.78, 0, 0.42, 0xC42B23, { sy: 0.48, cast: false });
    addSnowMesh(pbG, new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 2.84, 0, { sy: 0.52 });
    libG.add(pbG);
  }
  eraNew.add(libG);
  registerClickable(libG, { title: '下沉图书馆 · 下沉阶梯广场', filter: F.library, pinName: '下沉图书馆', pinPos: [-31, 9.6, -24], pinColor: '#2F87A8', priority: 10, tier: 1, era: 'new' });

  // (b2) 1:1 卫星图 `zoom_shop_vs_plan.jpg` 右侧实锤：今日版下沉图书馆正北为方正灰褐水泥平顶「后勤配套房」（原北圆池与昔日板房小卖部区域改建，彻底填实空档！）
  const lifeG = makeBlock(eraNew, { x: -34.0, z: -42.4, w: 13.0, h: 4.8, d: 5.8, floors: 1, cols: 6, wall: '#EDE8DE', win: '#6D8BA0', kind: 'teaching', roofColor: 0x7C7770 });
  registerClickable(lifeG, { title: '后勤配套房（原小卖部位置）', filter: F.canteen, pinName: '后勤配套房', pinPos: [-34.0, 7.2, -42.4], pinColor: '#7B7468', priority: 5, tier: 2, era: 'new' });

  // (c) 今日翻新标识：小学部东侧「蓝色连续圆拱文化长廊（欧式长廊）」随小学部南延拉长（z=1..35），紧贴小学东墙（x=-23.8）彻底避让西林荫大道与操场高台树！
  const blueArchG = new THREE.Group();
  const bArchMat = MAT(0x2B72A8, { roughness: 0.72 });
  for (let z = 1; z <= 36.2; z += 4.4) {
    box(blueArchG, -23.8, 2.0, z, 0.36, 3.0, 0.36, 0, { mat: bArchMat });
    if (z < 35) {
      const a = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.22, 8, 14, Math.PI), bArchMat);
      a.rotation.y = Math.PI / 2; a.position.set(-23.8, 3.0, z + 2.2); blueArchG.add(a);
    }
  }
  box(blueArchG, -24.15, 4.95, 18.6, 1.2, 0.28, 35.8, 0x2B72A8);
  addSnowBox(blueArchG, -24.15, 5.21, 18.6, 1.32, 0.24, 35.92);
  const topSign = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshStandardMaterial({ map: makeSignTex(['关怀心灵 · 关注个性'], { bg: '#21619A', fg: '#FFFFFF', cw: 768, ch: 128, font: 'bold 54px "PingFang SC", sans-serif' }) }));
  topSign.position.set(-24.2, 13.2, 16); topSign.rotation.y = Math.PI / 2; blueArchG.add(topSign);
  eraNew.add(blueArchG);
  registerClickable(blueArchG, { title: '蓝色文化长廊', filter: F.lm('campus'), pinName: '蓝拱文化廊', pinPos: [-23.8, 7.2, 16], pinColor: '#2B72A8', priority: 5, tier: 2, era: 'new' });

  // (d) 1:1 2023 4K 航拍 `v2_24s.jpg`：今日版篮球场北端三段式灰白教学楼群 + 中段正南「盐外附小」牌匾（仅今日版可见，昔日美乐幼儿园丝毫不动！）
  const pnG = new THREE.Group();
  makeBlock(pnG, { x: -4.8, z: -66.5, w: 9.2, h: 10.8, d: 10.2, floors: 3, cols: 5, wall: '#EDEBE6', win: '#6D8AA0', kind: 'teaching', roofColor: 0x6F7276 });
  makeBlock(pnG, { x:  4.2, z: -67.8, w: 8.6, h: 12.2, d: 10.8, floors: 4, cols: 4, wall: '#EAE8E2', win: '#6D8AA0', kind: 'teaching', roofColor: 0x686B70 });
  makeBlock(pnG, { x: 14.5, z: -68.5, w: 11.8, h: 11.2, d: 10.4, floors: 3, cols: 6, wall: '#EDEBE6', win: '#6D8AA0', kind: 'teaching', roofColor: 0x6F7276 });
  // 中段「盐外附小」深蓝门牌（照 `v2_24s.jpg`）
  box(pnG, 4.2, 3.6, -61.8, 5.2, 0.36, 1.6, 0xDCD8D0);
  addSnowBox(pnG, 4.2, 3.89, -61.8, 5.32, 0.22, 1.72);
  const fuxiaoSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.88), new THREE.MeshStandardMaterial({ map: makeSignTex(['盐 外 附 小'], { bg: '#214A78', fg: '#FFFFFF', cw: 512, ch: 112, font: 'bold 54px "Songti SC", serif' }) }));
  fuxiaoSign.position.set(4.2, 4.35, -62.25); pnG.add(fuxiaoSign);
  eraNew.add(pnG);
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
const hedgeMat = MAT(0x2E5835, { roughness: 0.92 });
// 西侧（进门左手边）绿篱：z=63..113 全线连贯封死，零断口！
for (let z = 63; z <= 113; z += 4.5) {
  box(campus, 14.0, 1.0, z, 0.95, 0.95, 4.3, 0, { mat: hedgeMat, cast: false });
}
// 东侧（进门右手边）绿篱：女生宿舍西墙底 z=75..88 放公示栏，z=89..95 留南篮球场豁口，其余封闭！
for (let z = 63; z <= 73; z += 4.5) {
  box(campus, 21.3, 1.0, z, 0.95, 0.95, 4.2, 0, { mat: hedgeMat, cast: false });
}
for (let z = 97.5; z <= 113; z += 4.5) {
  box(campus, 22.4, 1.0, z, 0.95, 0.95, 4.2, 0, { mat: hedgeMat, cast: false });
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
  cyl(campus, cx, 0.68, cz, rad - 0.22, rad - 0.22, 0.10, 0x5B8E54, { seg: 20, cast: false });
  const cols = [0xDE5D62, 0xF0C64D, 0xF299B8, 0xFAF6EE];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    sphere(campus, cx + Math.cos(a) * (rad - 0.8), 0.92, cz + Math.sin(a) * (rad - 0.8), 0.34, cols[i % cols.length], { cast: false });
  }
}
flowerRing(1.5, 95.5, 2.8);
flowerRing(8.2, 106.5, 2.6); // 移至校门左前大花园，彻底让出校门右侧校车停靠泊位！

// 40% 高绿化率浓密校园树林（西侧树排紧贴西矮围墙内侧 x=12.8 全线连贯不断！东侧仅女生宿舍南墙后豁口 z=89..95 敞开！）
for (let z = 63; z <= 112.5; z += 5.4) {
  tree(campus, 12.8, z, { whitewash: true, r: 1.80, h: 2.5 });
}
for (let z = 63; z <= 73; z += 5.4) {
  tree(campus, 22.8, z + 1.5, { whitewash: true, r: 1.65, h: 2.35 });
}
for (let z = 98.5; z <= 111.5; z += 6.2) {
  tree(campus, 23.6, z, { whitewash: true, r: 1.70, h: 2.35 });
}
for (const [tx, tz] of [
  // 音乐厅与林荫道之间的浓密进校大花园林荫公园树群（1:1 卫星图 `zoom_sat_south_gate_hall.jpg`！）
  [-8, 96], [-10, 108], [-6, 119], [-2, 92], [-7, 102], [-13, 98], [4, 88], [8, 96], [6, 74], [3, 66], [7, 82],
  [28, 107.5], [43.5, 111.0], [47.5, 116.5], [53.5, 91.5],
  [-12, 82], [-14, 72], [-8, 66], [-16, 62], [-22, 62], [-32, 58], [-40, 58], [-50, 56],
  [-16, 88], [-6, 84], [44.5, 121.5], [48, 74], [48, 56], [45, 24], [45, -16], [44, -36],
  // 东北角还原卫星图大片浓郁绿林（避让篮球场东侧红顶器材房！）
  [30, -45], [32, -54], [38, -50], [26, -60], [34, -66], [40, -62], [26, -74], [34, -78], [20, -82], [8, -84], [-4, -84],
  [-28, -90], [-48, -90], [-52, -72], [-52, -46],
  // 西围墙全线与男生宿舍南院林荫游园树带（对照 2014 规划图与 2025 卫星图，彻底消除西侧空旷感！）
  [-52.2, -38], [-52.2, -28], [-52.2, -18], [-52.2, -9], [-52.2, 1], [-52.2, 11], [-52.2, 20],
  [-45.5, -39.5], [-43.0, -43.0], [-36.5, -51.0], [-32.0, -52.5],
  [-52, 28], [-52, 46], [-24, 56],
]) {
  tree(campus, tx, tz, { r: 2.05 + rnd() * 0.65, h: 2.2 + rnd() * 0.7 });
}
// 男生宿舍南院与西侧游园小花坛与树下石径（1:1 对照 2014 规划图男生公寓南侧绿园！）
box(campus, -34.5, 0.60, -51.5, 8.6, 0.08, 6.2, 0x6AA35E, { cast: false });
box(campus, -45.2, 0.60, -40.8, 7.6, 0.08, 7.2, 0x6AA35E, { cast: false });
bench(campus, -36.0, -48.6, 0);
bench(campus, -43.2, -38.8, Math.PI / 2);
// 校园草坪低矮深绿灌木球点缀层次（避让校门右侧校车泊位区！）
for (const [bx, bz] of [[-4, 92], [11, 109], [43.8, 118.5], [-10, 76], [8, 66], [38, 56.5], [32, 26], [-22, 46]]) {
  sphere(campus, bx, 0.95, bz, 0.95, 0x3D6E42, { sy: 0.72, cast: false });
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
  const boardCols = [0xC9453B, 0x2F78A8, 0x458A66, 0x3D6A96, 0xD47E3A, 0x2F78A8];
  for (let i = 0; i < 6; i++) {
    const bz = 66 + i * 4.2;
    box(campus, 14.70, 1.35, bz, 0.08, 1.55, 1.05, boardCols[i % boardCols.length], { rz: -0.18 });
    box(campus, 14.65, 1.35, bz, 0.04, 1.32, 0.85, 0xFAF6EE, { rz: -0.18, cast: false });
  }
  // 梧桐树冠间横拉红色迎新/校园横幅
  const bnr = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.85), new THREE.MeshStandardMaterial({ map: makeSignTex(['欢迎回到成都盐外 · 青春不散场'], { bg: '#C82F26', fg: '#FFE98A', cw: 768, ch: 112, font: 'bold 42px "Songti SC", serif' }), side: THREE.DoubleSide }));
  bnr.position.set(17.5, 4.75, 84); campus.add(bnr);
}
// 林荫道树下木长凳（紧贴绿篱内沿，绝不穿墙）
bench(campus, 14.4, 68, Math.PI / 2);
bench(campus, 14.4, 77, Math.PI / 2);
bench(campus, 14.4, 86, Math.PI / 2);
bench(campus, 21.3, 72, -Math.PI / 2);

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
addWaySign(14.6, 51.5,  ['← 中学部 · 实验楼', '↑ 300米操场  → 行政楼'], 0);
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
  [-22.6,  6.2,  48.6,  59.4, 'both'], // 中学部主楼
  [ 24.4, 47.6,  29.2,  54.8, 'both'], // 行政楼
  [ 25.6, 36.4,  -8.0,  19.0, 'both'], // 国际部双楼
  [ 27.8, 36.2, -14.8,  -8.2, 'both'], // 体育室
  [-34.2,-24.0,  -4.0,  39.0, 'both'], // 小学部南北主楼
  [-50.2,-33.8,  -8.2,  -3.0, 'both'], // 小学部北翼
  [-47.2,-41.2, -36.2, -10.8, 'both'], // 小学西配套房
  [-49.5,-40.5,  13.8,  22.6, 'both'], // 小实验楼
  [-51.4,-37.0,  25.2,  40.4, 'both'], // 工字大实验楼
  [-47.8,-34.6,  47.2,  53.0, 'both'], // 公共洗手间
  [-23.5,-11.5, -78.2, -56.8, 'both'], // 一食堂
  [-23.5, -8.8, -88.0, -78.4, 'both'], // 二食堂
  [-50.2,-32.8, -70.2, -52.8, 'both'], // 男生公寓南花瓣楼
  [-50.2,-28.6, -90.0, -71.0, 'both'], // 男生公寓北 L 楼
  [ 21.6, 46.5,  62.6,  88.5, 'both'], // 女生公寓 L 楼
  [ 28.4, 40.8,  58.2,  64.6, 'both'], // 女生公寓水池与假山
  [ -6.2,  9.2, 102.6, 123.6, 'both'], // 音乐厅与大白球顶
  [-21.4,-16.4,  -7.6,   7.6, 'both'], // 操场斜顶主席台
  [ 12.6, 17.4,  33.2,  38.0, 'both'], // 师魂亭
  // 昔日盐外专属（老校门两侧门房与影壁、露天老泳池水体、板房小卖部、原美乐幼儿园）
  [  4.2, 12.8, 123.0, 129.8, 'old'],  // 老校门左门房
  [ 28.0, 38.6, 122.4, 129.6, 'old'],  // 老校门右门房
  [ 14.2, 25.4, 122.6, 125.6, 'old'],  // 老校门棕褐影壁墙
  [-39.2,-22.6, -40.2, -10.8, 'old'],  // 露天老泳池与围栏
  [-41.2,-26.8, -45.4, -39.4, 'old'],  // 昔日小卖部
  [ -5.4, 17.4, -74.6, -63.4, 'old'],  // 原美乐幼儿园
  // 今日盐外专属（新校门门房、下沉图书馆主楼与阅览厅、后勤配套房、盐外附小北楼群）
  [  6.4, 12.6, 122.2, 127.8, 'new'],  // 新校门左门房
  [ 27.6, 33.8, 122.2, 127.8, 'new'],  // 新校门右门房
  [-39.6,-32.0, -38.4,  -9.6, 'new'],  // 下沉图书馆西主楼
  [-31.6,-22.8, -37.8, -22.0, 'new'],  // 下沉图书馆蓝顶半地下厅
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

// 雨天高空闪电折线（雷雨天每隔 8–14 秒在远空自然闪现一道分支电光，伴随天空瞬时电闪与极轻远雷！）
const boltPos = new Float32Array(12 * 3);
const boltGeo = new THREE.BufferGeometry();
boltGeo.setAttribute('position', new THREE.BufferAttribute(boltPos, 3));
const boltMat = new THREE.LineBasicMaterial({ color: 0xEEF6FF, transparent: true, opacity: 0.95, fog: false });
const lightningBolt = new THREE.Line(boltGeo, boltMat);
lightningBolt.visible = false;
scene.add(lightningBolt);
let lightningFlash = 0, nextLightningAt = 4500, lightningDouble = false, thunderAudioCtx = null;

// 春日漫天樱花花瓣粒子系统（420 片高可见度樱粉/绯红/柔白花瓣，呼应盐外樱花大道与林荫春景！）
const PETAL_COUNT = 420;
const petalGeo = new THREE.PlaneGeometry(1.55, 0.98);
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
    vx: 3.6 + rnd() * 3.8,
    vy: 3.8 + rnd() * 3.6,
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
const snowFlakeGeo = new THREE.CircleGeometry(0.62, 6);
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

// 金秋漫天飘落秋叶粒子系统（460 片银杏金黄/梧桐琥珀/枫红秋叶立体翻飞飘落！）
const LEAF_COUNT = 460;
const leafGeo = new THREE.PlaneGeometry(1.58, 0.96);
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
    vy: 3.4 + rnd() * 3.4,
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
const gLeafGeo = new THREE.PlaneGeometry(1.05, 0.78);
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
  leafDummy.rotation.set(-Math.PI / 2, rnd() * Math.PI * 2, 0);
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
  let cx = bx, cy = 115, cz = bz;
  for (let i = 0; i < 12; i++) {
    arr[i * 3] = cx; arr[i * 3 + 1] = cy; arr[i * 3 + 2] = cz;
    cx += (Math.random() - 0.5) * 9.5;
    cy -= 7.2 + Math.random() * 2.5;
    cz += (Math.random() - 0.5) * 5.0;
  }
  boltGeo.attributes.position.needsUpdate = true;
}
function playSoftThunder() {
  if (typeof window.__yanwaiBgmMuted === 'function' && window.__yanwaiBgmMuted()) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!thunderAudioCtx) thunderAudioCtx = new AC();
    if (thunderAudioCtx.state === 'suspended') return;
    const ctx = thunderAudioCtx, dur = 2.6, sr = ctx.sampleRate;
    const buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.95));
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(115, ctx.currentTime); lp.frequency.exponentialRampToValueAtTime(42, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.001, ctx.currentTime); g.gain.linearRampToValueAtTime(0.085, ctx.currentTime + 0.18); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(lp); lp.connect(g); g.connect(ctx.destination);
    src.start();
  } catch {}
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
function makePerson(shirtColor, scale = 0.92, withSkirt = false, customUmb = null) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 0.62, 4, 8), MAT(shirtColor));
  body.position.y = 0.80; body.castShadow = true; g.add(body);
  if (withSkirt) cyl(g, 0, 0.54, 0, 0.32, 0.52, 0.54, 0x2F3B52, { seg: 10 });
  sphere(g, 0, 1.52, 0, 0.27, 0xF2CCA6);
  sphere(g, 0, 1.59, -0.06, 0.29, 0x261E18);
  const umb = makeUmbrella(customUmb ?? umbCols[umbIdx++ % umbCols.length], customUmb === 0xBCE0F5);
  g.add(umb); g.userData.umbrella = umb;
  g.scale.setScalar(scale); campus.add(g); return g;
}
function makeTeacherPerson(suitColor, folderColor = 0xC84638) {
  const g = new THREE.Group();
  // 修长正装西服外套 + 浅白衬衫内领 + 深色西裤 + 手持醒目教案夹，与蓝白校服学生一眼分明！
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 4, 8), MAT(suitColor));
  coat.position.y = 0.88; coat.castShadow = true; g.add(coat);
  box(g, 0, 1.18, 0.24, 0.22, 0.34, 0.14, 0xFAF8F3); // 白衬衫领口
  sphere(g, 0, 1.66, 0, 0.27, 0xF2CCA6);
  sphere(g, 0, 1.74, -0.05, 0.28, 0x241E1A);
  box(g, 0.44, 0.88, 0.12, 0.14, 0.52, 0.38, folderColor); // 醒目教案夹/公文包
  const umb = makeUmbrella(0x2A3644);
  umb.position.y = 0.12;
  g.add(umb); g.userData.umbrella = umb;
  g.scale.setScalar(1.08); campus.add(g); return g;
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
  let doorX = -4 + (c - 1.5) * 3.2, doorZ = 44.5;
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
  flagGuards.push({ g, fz: fz[0], doorX: -8 + idx * 8, doorZ: 44.5 });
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
for (let i = 0; i < 2; i++) {
  const g = makePerson(shirtCols[i], 0.90);
  g.position.set(24.4, 0.58, 31.3 + i * 2.5); g.rotation.y = i === 0 ? 0 : Math.PI;
  students.push({ g, role: 'pingpong', fixed: true, phase: i * 3 });
}
for (let i = 0; i < 2; i++) {
  const g = makePerson(shirtCols[i + 2], 0.88);
  g.position.set(-34 + i * 2.2, 0.58, -45.6); g.rotation.y = i === 0 ? 1.2 : -1.2;
  students.push({ g, role: 'shop', fixed: true, phase: i * 2 });
}
// 6 名背书包上下学走读小人（早上 07:15–07:35 从校车下车进校、傍晚 18:00–18:35 走向校门坐校车！）
const roamZones = [
  { zx: 20, zz: -4, rx: 1.4, rz: 34, role: 'road' },
  { zx: 17.5, zz: 76, rx: 1.6, rz: 14, role: 'road' },
  { zx: -25.5, zz: -66, rx: 1.8, rz: 14, role: 'canteen' },
  { zx: -22, zz: -28, rx: 1.4, rz: 14, role: 'dorm' },
];
for (let i = 0; i < 28; i++) {
  const zn = roamZones[i % roamZones.length];
  const g = makePerson(shirtCols[i % shirtCols.length], 0.85 + rnd() * 0.16);
  const bag = i < 8 ? box(g, 0, 0.88, -0.36, 0.46, 0.58, 0.24, i % 2 ? 0x2B5446 : 0x35597A) : null;
  const sx = zn.zx + (rnd() - 0.5) * zn.rx * 2, sz = zn.zz + (rnd() - 0.5) * zn.rz * 2;
  g.position.set(sx, 0.58, sz);
  students.push({ g, bag, ...zn, tx: sx, tz: sz, speed: 2.0 + rnd() * 1.6, phase: rnd() * 10 });
}

// 6 位一眼可辨的校园老师（①体育老师 ②升旗主席台讲话老师 ③校门早晚值班迎校老师 ④–⑥ 行政楼/教学楼/林荫道巡校老师）
const teachers = [
  { g: makeTeacherPerson(0xB84A39, 0x2C3540), role: 'pe', t: 0, speed: 0 },             // 体育老师（红运动外套+哨/板）
  { g: makeTeacherPerson(0x2B384A, 0xD85040), role: 'podium', t: 0, speed: 0 },         // 升旗仪式主席台讲话老师
  { g: makeTeacherPerson(0x3D4654, 0xE8D8B8), role: 'gateDuty', t: 0, speed: 0 },       // 校门口早晚值班迎校老师
  { g: makeTeacherPerson(0x4F4339, 0xC84638), role: 'patrol', t: 1.2, speed: 0.055 },   // 林荫道巡校老师
  { g: makeTeacherPerson(0x2E4254, 0xF0E6D2), role: 'patrol', t: 2.8, speed: 0.062 },   // 行政楼/东主道巡校老师
  { g: makeTeacherPerson(0x3A4A42, 0xB84A39), role: 'patrol', t: 4.5, speed: 0.050 },   // 教学楼南通道巡校老师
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
const primaryTeacher = makeTeacherPerson(0x3B7268, 0xE8C86A);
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
  const tg = new THREE.Group();
  const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 0.68, 4, 8), MAT(coatCol));
  coat.position.y = 0.84; coat.castShadow = true; tg.add(coat);
  box(tg, 0, 1.14, 0.22, 0.20, 0.30, 0.12, 0xFFF8F0);
  sphere(tg, 0, 1.60, 0, 0.26, 0xF4D0AE);
  sphere(tg, 0, 1.68, -0.05, 0.27, 0x2B211C);
  const ktUmb = makeUmbrella(umbCol);
  tg.add(ktUmb); tg.userData.umbrella = ktUmb;
  tg.scale.setScalar(1.0);
  tg.visible = false;
  eraOld.add(tg);
  return tg;
}
const kinderTeacher = makeKinderTeacher(0xD97D86, 0xE8A6B0);  // 领队幼师（暖粉外套）
const kinderTeacher2 = makeKinderTeacher(0xE8A85C, 0xF2C88B); // 压队护航幼师（暖杏外套）
// 幼儿园小朋友前往 300 米大操场北半场阳光绿茵草坪 (0, -8.5) 简单玩耍的往返路径（彻底避开北球门 z=-16.5、草垛与车辆！）
const KINDER_OUTING_OUT = buildPathMeta([
  [6.0, -61.8], [18.5, -58.8], [21.0, -37.8], [10.5, -37.8], [10.5, -18.5], [0.0, -8.5],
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
  [34.2, 76.0], [24.0, 68.0], [17.5, 62.0], [17.5, 95.0], [19.4, 114.0], [20.0, 138.0],
]);
const BOARDER_GIRLS_IN = buildPathMeta([...BOARDER_GIRLS_OUT.pts].reverse());
const suitcaseCols = [0xC9453B, 0x2D5F8A, 0xC8CDD2, 0x2F6B54, 0xD88D3A, 0x7A5C88, 0xD46A7E, 0x45586C];
const boarders = [];
for (let i = 0; i < 24; i++) {
  const isGirl = i % 2 === 1;
  const g = makePerson(shirtCols[i % shirtCols.length], 0.88 + (i % 3) * 0.04, isGirl);
  const sc = makeSuitcase(suitcaseCols[i % suitcaseCols.length]);
  g.add(sc);
  g.visible = false;
  // 周五 16:32–17:48 集中分波拖箱离校；周日 14:05–18:55 零零散散陆陆续续拖箱返校！
  const friStart = 992 + (i % 12) * 3.6 + (isGirl ? 1.5 : 0);
  const friDur = isGirl ? (14 + (i % 4) * 2.2) : (22 + (i % 4) * 2.5);
  // 用确定性错落分布让周日下午零零散散，每间隔十几分钟来两三个！
  const sunOrder = (i * 7 + (isGirl ? 3 : 0)) % 24;
  const sunStart = 845 + sunOrder * 10.5 + (i % 3) * 2.4;
  const sunDur = isGirl ? (16 + (i % 4) * 2.5) : (24 + (i % 4) * 2.8);
  const laneOff = ((i % 5) - 2) * 0.65;
  boarders.push({ g, isGirl, friStart, friDur, sunStart, sunDur, laneOff, phase: i * 1.7 });
}

// 扎马尾盐外女生主角（平时 07:15–07:30 背墨绿书包；周五下午与周日下午拖拉杆行李箱；雨天撑一把温柔半透明淡蓝小雨伞！）
const heroine = makePerson(0x365980, 1.0, true, 0xBCE0F5);
box(heroine, 0, 0.98, 0, 0.64, 0.22, 0.62, 0xF7F5F0);
cyl(heroine, 0, 1.34, -0.32, 0.09, 0.15, 0.62, 0x261E18, { seg: 8, rx: 0.35 });
sphere(heroine, 0, 1.62, -0.25, 0.085, 0xC83A2B);
const backpack = box(heroine, 0, 0.98, -0.40, 0.58, 0.74, 0.30, 0x2B5446);
const heroSuitcase = makeSuitcase(0xD97882);
heroSuitcase.visible = false;
heroine.add(heroSuitcase);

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

// 周一～周四精确路线关键帧（沿畅通林荫大道 x=17.5 笔直入校，直抵中学部北门 x=-8.2！）
const ROUTE = [
  [435, 19.6, 114], [439, 17.5, 95], [444, 17.5, 60], [447, 17.5, 44], [450, -8.2, 44],
  [451.5, -8.2, 44], [453.5, 0, 28], [455.5, HERO_FLAG_X, HERO_FLAG_Z], [467.0, HERO_FLAG_X, HERO_FLAG_Z], [468.8, 0, 26], [470.5, -8.2, 44],
  [615, -8.2, 44],
  [620, 0, 28], [628, 12, 16], [636, 12, -16], [644, -12, -16], [652, -12, 16], [660, 0, 28], [668, -8.2, 44],
  [720, -8.2, 44],
  [722, -22, 43.8], [725.5, -22, -37.8], [727, -25.5, -52], [728, -23.5, -66],
  [744, -23.5, -66],
  [747, -25.5, -37.8], [749.5, 20, -37.8], [752, 20, 58], [753.8, 25, 69], [755, 34.2, 76.0],
  [825, 34.2, 76.0],
  [828, 24, 68], [833, 17.5, 58], [837, 17.5, 44], [840, -8.2, 44],
  [1080, -8.2, 44],
  [1084, -22, 43.8], [1088, -22, -37.8], [1090, -23.5, -66], [1110, -23.5, -66],
  [1122, -25.5, -37.8], [1135, 20, -37.8], [1148, 20, 26], [1160, 12, 43.8], [1170, -8.2, 44],
  [1320, -8.2, 44],
  [1322.5, 17.5, 44], [1325, 17.5, 58], [1327.5, 25, 69], [1330, 34.2, 76.0],
  [1350, 34.2, 76.0],
];
// 周五下午 16:30 放学回寝取行李箱、拖箱走向校门离开路线（990..1035）
const ROUTE_FRI_LEAVE = [
  [990, -8.2, 44], [993, 17.5, 44], [996, 17.5, 58], [998, 25, 69], [1000, 34.2, 76.0],
  [1005, 34.2, 76.0],
  [1008, 25, 69], [1011, 17.5, 60], [1021, 17.5, 95], [1028, 19.6, 120], [1035, 20, 138],
];
// 周日下午 15:25 拖箱返校回女生公寓，19:15 去上晚自习，22:00 回寝熄灯路线
const ROUTE_SUN = [
  [925, 20, 138], [931, 19.6, 120], [938, 17.5, 95], [947, 17.5, 60], [952, 25, 69], [956, 34.2, 76.0],
  [1155, 34.2, 76.0],
  [1158, 25, 69], [1162, 17.5, 58], [1166, 17.5, 44], [1170, -8.2, 44],
  [1320, -8.2, 44],
  [1322.5, 17.5, 44], [1325, 17.5, 58], [1327.5, 25, 69], [1330, 34.2, 76.0],
  [1350, 34.2, 76.0],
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
  class:   { pos: new THREE.Vector3(-8.2, 10.6, 48.2), look: new THREE.Vector3(0, 2.8, -10) },
  canteen: { pos: new THREE.Vector3(-23.2, 5.2, -66), look: new THREE.Vector3(-38, 3.0, -68) },
  dorm:    { pos: new THREE.Vector3(31, 14.2, 88.9), look: new THREE.Vector3(20, 4.5, 142) },
  away:    { pos: new THREE.Vector3(24, 16.0, 152), look: new THREE.Vector3(16, 4.0, 114) },
};

// 构建 8 时间段条
const periodBar = $('#periodBar');
const periodEls = PERIODS.map((p) => {
  const b = document.createElement('button');
  b.className = 'period-btn';
  b.innerHTML = `<span class="pr-range">${p.range}</span><span class="pr-name">${p.name}</span><span class="pr-bar"><span class="pr-fill"></span></span>`;
  b.addEventListener('click', () => { simMin = p.start + 0.05; updateClockUI(simMin); });
  periodBar.appendChild(b);
  return { btn: b, fill: b.querySelector('.pr-fill'), ...p };
});

let simMin = 435, paused = false, speedMult = 1, animMs = 0, fpvOn = false, fpvSnap = false, walkOn = false, pinsVisible = true, isOldEra = true;
let tourOn = true, tourIdx = 0, tourElapsed = 0, tourWasUserPaused = false, tourReady = false;
function setEra(old) {
  isOldEra = old; eraOld.visible = old; eraNew.visible = !old;
  $('#eraOld').classList.toggle('active', old);
  $('#eraNew').classList.toggle('active', !old);
  const spotPl = $('#walkSpotPoolLib');
  if (spotPl) spotPl.textContent = old ? '老泳池' : '下沉馆';
  if (walkOn) {
    const safe = resolveWalkPos(walkPos.x, walkPos.z, walkPos.x, walkPos.z);
    walkPos.x = safe.x; walkPos.z = safe.z;
  }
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
  if (autoResume && paused && v > 1) {
    paused = false;
    $('#pauseBtn').textContent = '暂停';
  }
}
document.querySelectorAll('.speed-group button').forEach((b) => {
  b.addEventListener('click', () => setSpeed(Number(b.dataset.speed) || 1, true));
});

// 真·第一视角自由漫步系统（电脑 WASD/方向键/Shift/Q/E + 鼠标拖拽环视 + 电脑与手机通用「轻点路面自动行走」+ 防穿模滑动碰撞 + 6 处地标快捷传送）
const WALK_SPOTS = {
  gate:       { x:  19.2, z: 112.5, yaw: Math.PI,        pitch: 0.04, name: '校门广场' },
  avenue:     { x:  17.5, z:  82.0, yaw: Math.PI,        pitch: 0.05, name: '梧桐林荫大道' },
  middle:     { x:   1.5, z:  43.8, yaw: Math.PI * 0.14, pitch: 0.08, name: '中学部广场' },
  playground: { x:  12.5, z:  18.5, yaw: -Math.PI * 0.72,pitch: 0.03, name: '300米田径场' },
  pool_lib:   { x: -21.4, z: -15.0, yaw: -Math.PI * 0.56,pitch: 0.04, name: '西林荫道' },
  canteen:    { x: -25.5, z: -62.5, yaw: Math.PI * 0.84, pitch: 0.05, name: '一二食堂大道' },
};
const walkPos = new THREE.Vector3(17.5, 0, 82.0);
let walkYaw = Math.PI, walkPitch = 0.05, walkTarget = null, walkBob = 0;
let walkActiveSpot = 'avenue', walkNearbyRef = null, walkNearbyTick = 0;
const walkKeys = Object.create(null);
const walkGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.58);
const _invCampus = new THREE.Matrix4(), _hitW = new THREE.Vector3(), _hitL = new THREE.Vector3();
const _walkEye = new THREE.Vector3(), _walkLook = new THREE.Vector3(), _walkWorldP = new THREE.Vector3();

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

function isWalkBlocked(x, z, pad = 0.85) {
  if (x < -52.5 || x > 45.8 || z < -92.5 || z > 130.5) return true;
  if (z > 56 && x < -20.5) return true; // 校园西南外角缺口
  for (let i = 0; i < walkColliders.length; i++) {
    const c = walkColliders[i];
    if ((c.era === 'old' && !isOldEra) || (c.era === 'new' && isOldEra)) continue;
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
  }
  return false;
}
function resolveWalkPos(ox, oz, nx, nz) {
  let rx = ox, rz = oz;
  if (!isWalkBlocked(nx, rz)) rx = nx;
  if (!isWalkBlocked(rx, nz)) rz = nz;
  // 若初始就在碰撞体内（例如切年代瞬间），安全回弹至最近主道
  if (isWalkBlocked(rx, rz, 0.4)) {
    const sp = WALK_SPOTS[walkActiveSpot] || WALK_SPOTS.avenue;
    return { x: sp.x, z: sp.z };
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
  const sp = WALK_SPOTS[key] || WALK_SPOTS.avenue;
  walkActiveSpot = key;
  walkPos.set(sp.x, 0, sp.z);
  walkYaw = sp.yaw;
  walkPitch = sp.pitch;
  walkTarget = null;
  walkMarker.visible = false;
  document.querySelectorAll('#walkSpots button').forEach((b) => b.classList.toggle('active', b.dataset.spot === key));
}
function setShadowQuality(closeMode) {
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
function setWalk(on, spotKey = null) {
  if (on && tourOn) setTour(false, true);
  if (on && fpvOn) {
    fpvOn = false;
    const fb = $('#fpvBtn');
    if (fb) { fb.classList.remove('active'); fb.textContent = '跟拍'; }
  }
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
  const stg = $('#stage');
  if (stg) stg.classList.toggle('is-walking', on);
  const hint = $('#walkHintText');
  if (hint) {
    const isTouch = (window.innerWidth <= 760) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    hint.textContent = isTouch
      ? '单指拖动环视四周 · 轻点路面自动走过去'
      : 'WASD 移动 · Shift 小跑 · 拖动环视 · 轻点路面自动走';
  }
  controls.enabled = !on;
  setShadowQuality(on);
  if (on) {
    camera.fov = 52;
    camera.updateProjectionMatrix();
    pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
    teleportWalkSpot(spotKey || 'avenue');
  } else {
    walkTarget = null;
    walkMarker.visible = false;
    for (const k in walkKeys) delete walkKeys[k];
    camera.fov = 36;
    camera.updateProjectionMatrix();
    camera.position.copy(DEFAULT_CAM);
    controls.target.copy(DEFAULT_TGT);
    controls.update();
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
      const list = walkNearbyRef.filter();
      openDrawer(walkNearbyRef.title, list, `共 ${list.length} 张实拍照片，点击可放大`);
    }
  });
}
window.addEventListener('keydown', (e) => {
  if (!walkOn) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.code === 'Escape') { setWalk(false); return; }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyQ', 'KeyE'].includes(e.code)) {
    walkKeys[e.code] = true;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      walkTarget = null;
      walkMarker.visible = false;
      e.preventDefault();
    }
  }
});
window.addEventListener('keyup', (e) => {
  if (walkKeys[e.code]) delete walkKeys[e.code];
});
window.addEventListener('blur', () => { for (const k in walkKeys) delete walkKeys[k]; });

function setFpv(on) {
  if (on && walkOn) setWalk(false);
  if (on && tourOn) setTour(false, true);
  fpvOn = on;
  const btn = $('#fpvBtn');
  btn.classList.toggle('active', on);
  btn.textContent = on ? '退出跟拍' : '跟拍';
  if (!on) { camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update(); }
  if (tourReady) updateTourBar();
}
$('#fpvBtn').addEventListener('click', () => setFpv(!fpvOn));

/* ---------- [12] 首屏 9 站高空大全貌航拍导览（高 50–70、距 75–102 舒展看清整栋建筑全貌，拖动或缩放立即自动暂停接管！） ---------- */
const TOUR_STOPS = [
  {
    name: '校园全景 · 俯瞰百亩盐外',
    desc: '支持左键拖动旋转、滚轮放大缩小，点击任意建筑看实拍老照片',
    tgt: [0, 4, 15], from: [122, 124, 184], to: [64, 114, 192], dur: 6.5,
  },
  {
    oldName: '老校门 · 音乐厅与大花园', newName: '东南门 · 孔子广场与音乐厅',
    oldDesc: '红瓦斜坡老门房、棕褐影壁、黄校车、方形主楼配大白球顶音乐厅与教职工停车场',
    newDesc: '三开间灰石牌坊、76号门牌、樱花大道、方形主楼配大白球顶音乐厅与停车场',
    tgt: [16, 5, 114], from: [74, 52, 188], to: [-24, 50, 184], dur: 8.2,
  },
  {
    name: '梧桐林荫道 · 女生公寓与水池长廊',
    desc: '两边矮围墙内夹梧桐树排、南球场后门豁口、公示牌、女生公寓水池假山与爬山虎盖顶小长廊',
    tgt: [27, 6, 72], from: [-28, 52, 118], to: [-22, 54, 42], dur: 8.2,
  },
  {
    name: '行政楼 · 老图书馆与师魂亭',
    desc: '三层上下齐平玻璃外廊、蓝白格广场乒乓球台、六角师魂亭与红砖大树',
    tgt: [20, 6, 42], from: [-38, 52, 68], to: [-32, 54, 4], dur: 8.2,
  },
  {
    name: '中学部教学楼 · 十字喷水池与英语角',
    desc: '十字架中央喷水池、圆形英语角、石台前零散单杠、北侧参天大树与楼后绿树排',
    tgt: [-2, 6, 44], from: [44, 52, -4], to: [-48, 54, -2], dur: 8.2,
  },
  {
    name: '国际部 · 300米田径场与跳远沙坑',
    desc: '双U形外伸跑道、斜顶主席台、国际部门前防腐木围栏、后方草坪枕木路与东北跳远沙坑',
    tgt: [8, 4, -2], from: [-62, 62, 34], to: [-54, 64, -52], dur: 8.5,
  },
  {
    oldName: '露天老泳池 · 爬山虎蓝拱长廊', newName: '下沉图书馆 · 阶梯下沉广场',
    oldDesc: '六泳道主池与小圆池、栏外矮草垛、湖蓝顶欧式长廊贯通小卖部、白七里香花瀑',
    newDesc: '2021年老泳池原址改建：木格栅现代主楼、蓝顶阅览厅与层层向下大阶梯下沉广场',
    tgt: [-34, 4, -18], from: [32, 56, 12], to: [24, 56, -58], dur: 8.2,
  },
  {
    name: '小学部 · 小操场与双独栋实验楼',
    desc: '小学圆弧楼与北翼横楼、蓝小操场与露天洗手台、正方形小实验楼、双半椭圆工字大实验楼与加长洗手间',
    tgt: [-36, 6, 18], from: [-102, 58, 58], to: [-96, 58, -24], dur: 8.5,
  },
  {
    oldName: '北区篮球场 · 美乐幼儿园、食堂与男生公寓', newName: '北区篮球场 · 小学北楼、食堂与男生公寓',
    oldDesc: '矮草垛围合四片篮球场、早晚接送的幼儿园小黄校车、一二食堂与男生公寓群',
    newDesc: '矮草垛围合四片篮球场、小学部北楼、一二食堂与交错男生公寓群',
    tgt: [-12, 6, -60], from: [54, 64, -10], to: [-52, 66, -8], dur: 8.6,
  },
];

tourReady = true;
const _tStartPos = new THREE.Vector3(), _tStartTgt = new THREE.Vector3();
const _tFromPos = new THREE.Vector3(), _tToPos = new THREE.Vector3(), _tGoalTgt = new THREE.Vector3();
const _tCurPos = new THREE.Vector3(), _tCurTgt = new THREE.Vector3();

function stopLabel(s) { return (isOldEra ? s.oldName : s.newName) || s.name; }
function stopDesc(s)  { return (isOldEra ? s.oldDesc : s.newDesc) || s.desc; }

function updateTourBar() {
  const el = $('#tourText');
  const btn = $('#tourBtn');
  if (btn) {
    btn.classList.toggle('active', tourOn);
    btn.textContent = tourOn ? '自动导览' : '开启导览';
  }
  if (!el) return;
  const s = TOUR_STOPS[tourIdx];
  if (tourOn) {
    const showBadge = seasonShowcaseOn && seasonShowcaseStep >= 0
      ? ` · 四季光影 ${seasonShowcaseStep + 1}/${SHOWCASE_SEQ.length}（${SHOWCASE_TITLES[SHOWCASE_SEQ[seasonShowcaseStep]]}）`
      : '';
    el.innerHTML = `<strong>自动巡游 ${tourIdx + 1}/${TOUR_STOPS.length} · ${esc(stopLabel(s))}${esc(showBadge)}</strong> — ${esc(stopDesc(s))}`;
  } else if (walkOn) {
    el.innerHTML = `<strong>第一视角自由漫步中</strong> · 电脑可用 WASD + 拖动环视，手机可单指转头 + 轻点路面自动走，靠近建筑随时看老照片`;
  } else if (fpvOn) {
    el.innerHTML = `<strong>第一视角跟拍中</strong> · 拖动画面可随时退出跟拍并自由环视`;
  } else {
    el.innerHTML = `<strong>自由操控中</strong> · 左键拖动旋转 / 滚轮放大缩小 / 点「🚶 漫步」落到地面逛盐外 / 点击建筑看老照片`;
  }
}

function goTourStop(idx, startTour = true) {
  tourIdx = (idx + TOUR_STOPS.length) % TOUR_STOPS.length;
  tourElapsed = 0;
  _tStartPos.copy(camera.position);
  _tStartTgt.copy(controls.target);
  if (startTour) {
    if (walkOn) setWalk(false);
    if (fpvOn) setFpv(false);
    tourOn = true;
    tourWasUserPaused = false;
  }
  updateTourBar();
}

function setTour(on, byUser = false) {
  tourOn = on;
  if (!on) {
    tourWasUserPaused = byUser;
    if (byUser && seasonShowcaseOn) stopSeasonShowcase();
  }
  if (on) {
    if (fpvOn) setFpv(false);
    tourElapsed = 0;
    _tStartPos.copy(camera.position);
    _tStartTgt.copy(controls.target);
  }
  updateTourBar();
}

$('#tourBtn').addEventListener('click', () => {
  if (tourOn) setTour(false, true);
  else goTourStop(tourIdx === 0 && tourWasUserPaused ? 1 : tourIdx, true);
});
$('#tourPrev').addEventListener('click', () => goTourStop(tourIdx - 1, true));
$('#tourNext').addEventListener('click', () => goTourStop(tourIdx + 1, true));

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
try {
  const rawU = JSON.parse(localStorage.getItem(USER_DANMU_KEY) || '[]').filter((x) => typeof x === 'string' && x.trim());
  userDanmu = [...new Set(rawU)];
} catch {}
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

function spawnDanmu(text, isMine = false, isNight = false, forceTop = false) {
  if (!danmuEnabled || !danmuLayer || !$('#view-campus').classList.contains('active')) return;
  if (danmuLayer.childElementCount >= 6 && !forceTop) return;
  const now = performance.now();
  let laneIdx;
  if (forceTop) {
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
  el.textContent = text;
  const tr = DANMU_TRACKS[laneIdx];
  if (tr.top) el.style.top = tr.top;
  if (tr.bottom) el.style.bottom = tr.bottom;
  el.style.setProperty('--dur', '18s');
  el.addEventListener('animationend', () => el.remove());
  danmuLayer.appendChild(el);
}

$('#danmuToggle').addEventListener('click', (e) => {
  danmuEnabled = !danmuEnabled;
  e.target.classList.toggle('active', danmuEnabled);
  e.target.textContent = danmuEnabled ? '弹幕 开' : '弹幕 关';
  if (!danmuEnabled && danmuLayer) danmuLayer.innerHTML = '';
});

{
  const gInp = $('#danmuGrade');
  if (gInp) {
    const savedG = localStorage.getItem('yanwai-grade') || '';
    if (savedG) gInp.value = savedG;
    gInp.addEventListener('change', () => localStorage.setItem('yanwai-grade', gInp.value.trim().slice(0, 10)));
  }
}

$('#danmuForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#danmuInput');
  const txt = (inp.value || '').trim().slice(0, 36);
  if (!txt) return;
  const gInp = $('#danmuGrade');
  const g = gInp ? gInp.value.trim().slice(0, 10) : '';
  if (g) localStorage.setItem('yanwai-grade', g);
  const fullTxt = g ? `【${g}】${txt}` : txt;
  if (!danmuEnabled) {
    danmuEnabled = true;
    $('#danmuToggle').classList.add('active');
    $('#danmuToggle').textContent = '弹幕 开';
  }
  userDanmu = [fullTxt, ...userDanmu.filter((x) => x !== fullTxt)];
  if (userDanmu.length > 40) userDanmu = userDanmu.slice(0, 40);
  try { localStorage.setItem(USER_DANMU_KEY, JSON.stringify(userDanmu)); } catch {}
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

$('#pauseBtn').addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? '继续' : '暂停'; });
$('#pinsBtn').addEventListener('click', (e) => {
  pinsVisible = !pinsVisible;
  e.target.classList.toggle('active', pinsVisible);
  if (!pinsVisible) pinRegistry.forEach((p) => { p.el.style.display = 'none'; });
});
$('#btnReset').addEventListener('click', () => {
  if (tourOn) setTour(false, true);
  if (walkOn) setWalk(false);
  if (fpvOn) setFpv(false);
  camera.position.copy(DEFAULT_CAM); controls.target.copy(DEFAULT_TGT); controls.update();
});
$('#btnRotate').addEventListener('click', () => {
  if (walkOn) setWalk(false);
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE; controls.touches.ONE = THREE.TOUCH.ROTATE;
  $('#btnRotate').classList.add('active'); $('#btnPan').classList.remove('active');
});
$('#btnPan').addEventListener('click', () => {
  if (walkOn) setWalk(false);
  controls.mouseButtons.LEFT = THREE.MOUSE.PAN; controls.touches.ONE = THREE.TOUCH.PAN;
  $('#btnPan').classList.add('active'); $('#btnRotate').classList.remove('active');
});

let ptrDown = null, walkLastX = 0, walkLastY = 0, walkDragged = false;
canvas.addEventListener('pointerdown', (e) => {
  ptrDown = [e.clientX, e.clientY, performance.now()];
  walkLastX = e.clientX; walkLastY = e.clientY; walkDragged = false;
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptrDown) return;
  const moved = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]);
  if (walkOn) {
    const dx = e.clientX - walkLastX, dy = e.clientY - walkLastY;
    walkLastX = e.clientX; walkLastY = e.clientY;
    if (moved > 5) walkDragged = true;
    if (walkDragged) {
      const sens = e.pointerType === 'touch' ? 0.0056 : 0.0042;
      walkYaw += dx * sens;
      walkPitch = Math.max(-0.56, Math.min(0.92, walkPitch + dy * sens));
    }
    return;
  }
  if (tourOn && moved > 6) setTour(false, true);
  if (fpvOn && moved > 14) setFpv(false);
});
canvas.addEventListener('pointercancel', () => { ptrDown = null; walkDragged = false; });
canvas.addEventListener('wheel', () => {
  if (tourOn) setTour(false, true);
}, { passive: true });
canvas.addEventListener('touchstart', (e) => {
  if (tourOn && e.touches.length >= 2) setTour(false, true);
}, { passive: true });
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerup', (e) => {
  if (!ptrDown) return;
  const dist = Math.hypot(e.clientX - ptrDown[0], e.clientY - ptrDown[1]), dur = performance.now() - ptrDown[2];
  ptrDown = null;
  if (walkOn) {
    const wasDrag = walkDragged;
    walkDragged = false;
    if (wasDrag || dist > 10 || dur > 420) return;
    const rect = canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    // 先判定是否点在很近的高处建筑立面上（看老照片），否则优先按「点击路面自动行走」落地！
    const active = clickableMeshes.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
    const bHits = raycaster.intersectObjects(active, false);
    if (bHits.length && bHits[0].distance < 22 && bHits[0].point.y > 2.8) {
      const { drawerTitle, drawerFilter } = bHits[0].object.userData;
      if (drawerFilter) { const list = drawerFilter(); openDrawer(drawerTitle, list, `共 ${list.length} 张实拍照片，点击可放大`); return; }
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
  const active = clickableMeshes.filter((o) => { let c = o; while (c) { if (!c.visible) return false; c = c.parent; } return true; });
  const hits = raycaster.intersectObjects(active, false);
  if (!hits.length) return;
  if (tourOn) setTour(false, true);
  const { drawerTitle, drawerFilter } = hits[0].object.userData;
  if (drawerFilter) { const list = drawerFilter(); openDrawer(drawerTitle, list, `共 ${list.length} 张实拍照片，点击可放大`); }
});

// 细引线微标：按缩放距离分级显隐 + 零重叠碰撞避让！
const _proj = new THREE.Vector3();
function updatePins(isNight) {
  if (!pinsVisible || fpvOn || walkOn) { pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); return; }
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const camDist = camera.position.distanceTo(controls.target);
  const showTier2 = camDist <= 230;
  const list = [];
  for (const p of pinRegistry) {
    if ((p.era === 'old' && !isOldEra) || (p.era === 'new' && isOldEra) || (p.tier > 1 && !showTier2)) {
      p.el.style.display = 'none'; continue;
    }
    p.anchor.getWorldPosition(_proj); _proj.project(camera);
    if (_proj.z > 1 || _proj.z < -1) { p.el.style.display = 'none'; continue; }
    const sx = (_proj.x * 0.5 + 0.5) * w, sy = (-_proj.y * 0.5 + 0.5) * h;
    if (sx < 14 || sx > w - 14 || sy < 14 || sy > h - 18) { p.el.style.display = 'none'; continue; }
    list.push({ ...p, sx, sy });
  }
  list.sort((a, b) => b.priority - a.priority);
  const placed = [];
  for (const p of list) {
    p.el.style.display = 'flex'; p.el.classList.toggle('night', isNight);
    const pw = p.el.offsetWidth || 68, ph = p.el.offsetHeight || 20;
    const x = Math.min(w - pw / 2 - 6, Math.max(pw / 2 + 6, p.sx));
    const y = Math.min(h - ph - 14, Math.max(8, p.sy - ph - 10));
    const bx = { l: x - pw / 2 - 4, r: x + pw / 2 + 4, t: y - 3, b: y + ph + 10 };
    if (placed.some((b) => !(bx.r < b.l || bx.l > b.r || bx.b < b.t || bx.t > b.b))) {
      p.el.style.display = 'none';
    } else {
      placed.push(bx);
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
let weatherMode = 'sunny', weatherManual = false;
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
  document.querySelectorAll('#weatherGroup button').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === weatherMode);
  });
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
  lastClockStr = '';
}
document.querySelectorAll('#weatherGroup button').forEach((b) => {
  b.addEventListener('click', () => setWeather(b.dataset.weather, true));
});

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
$('#dayBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('#dayMenu');
  const open = !menu.classList.contains('open');
  menu.classList.toggle('open', open);
  menu.setAttribute('aria-hidden', String(!open));
});
document.querySelectorAll('#dayMenu button').forEach((b) => {
  b.addEventListener('click', () => {
    setDay(Number(b.dataset.day) || 1, true);
    $('#dayMenu').classList.remove('open');
    $('#dayMenu').setAttribute('aria-hidden', 'true');
  });
});
document.addEventListener('click', () => {
  const menu = $('#dayMenu');
  if (menu && menu.classList.contains('open')) {
    menu.classList.remove('open');
    menu.setAttribute('aria-hidden', 'true');
  }
});

let lastClockStr = '';
function updateClockUI(m) {
  const hh = String(Math.floor(m / 60)).padStart(2, '0'), mm = String(Math.floor(m % 60)).padStart(2, '0');
  const st = shortStatus(m), str = `${simDay}|${hh}:${mm}|${st}`;
  if (str !== lastClockStr) { lastClockStr = str; $('#clockTime').textContent = `${hh}:${mm}`; $('#clockStatus').textContent = st; }
  for (const p of periodEls) {
    p.btn.classList.toggle('active', m >= p.start && m < p.end);
    const pct = m >= p.end ? 100 : (m <= p.start ? 0 : ((m - p.start) / (p.end - p.start)) * 100);
    p.fill.style.width = `${pct.toFixed(1)}%`;
  }
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let lastNow = performance.now(), heroYaw = Math.PI;
const _wPos = new THREE.Vector3(), _wLook = new THREE.Vector3(), _hWorld = new THREE.Vector3(), _fwd = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
  const dtSim = paused ? 0 : dt * speedMult;
  animMs += dtSim * 1000;
  const indoor = indoorAt(simMin);
  if (dtSim > 0) {
    // 周末空校时段自动轻快流过，不让观众久等；周五拖箱离校与周日下午返校保持真实步调细看！
    const isEmptyWeekend = simDay === 6 || (simDay === 7 && simMin < 840) || (simDay === 5 && simMin >= 1095);
    const isBoarderMove = (simDay === 5 && simMin >= 990 && simMin < 1090) || (simDay === 7 && simMin >= 840 && simMin < 1155);
    const rate = isEmptyWeekend ? 18.0 : (isBoarderMove ? 2.4 : (indoor ? 6.5 : 1.25));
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
  if (seasonShowcaseOn && tourOn && !fpvOn && $('#view-campus').classList.contains('active')) {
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
  const sky = skyAt(m);
  const dusk = clamp01((m - 1100) / 65);
  if (isRain) {
    // 成都刮风雷雨天：天空与雾色转清润烟雨灰蓝，阳光柔和、微风斜雨飘落 + 定时远空电闪与柔和轻雷！
    const rCol = _rainTintDay.clone().lerp(_rainTintNight, dusk);
    sky.color.lerp(rCol, 0.74);
    scene.fog.near = 145; scene.fog.far = 490;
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
      sky.color.lerp(_flashCol, lightningFlash * 0.45);
    } else {
      lightningBolt.visible = false;
    }
  } else if (isSnow) {
    // 冬日雪景：清冽柔润淡灰蓝雪天，轻雾朦胧、白雪屋顶与漫天飞雪清晰透亮！
    const sCol = _snowTintDay.clone().lerp(_snowTintNight, dusk);
    sky.color.lerp(sCol, 0.68);
    scene.fog.near = 175; scene.fog.far = 540;
    lightningBolt.visible = false; lightningFlash = 0;
  } else if (isAutumn) {
    // 金秋校园：清朗暖金秋阳天色，金黄梧桐与秋红爬山虎更通透温暖！
    if (dusk < 0.5) sky.color.lerp(_autumnTintDay, 0.42 * (1 - dusk));
    scene.fog.near = 210; scene.fog.far = 650;
    lightningBolt.visible = false; lightningFlash = 0;
  } else if (isBlossom) {
    // 春日樱花：明快清润春光！
    if (dusk < 0.5) sky.color.lerp(_springTintDay, 0.34 * (1 - dusk));
    scene.fog.near = 220; scene.fog.far = 680;
    lightningBolt.visible = false; lightningFlash = 0;
  } else {
    scene.fog.near = 220; scene.fog.far = 680;
    lightningBolt.visible = false; lightningFlash = 0;
  }
  scene.background.copy(sky.color); scene.fog.color.copy(sky.color);
  const sunK = clamp01((m - 435) / (1170 - 435)), ang = Math.PI * (0.14 + sunK * 0.72);
  const sunRelX = Math.cos(ang) * 180, sunRelY = Math.max(24, Math.sin(ang) * 165), sunRelZ = 95;
  if (!walkOn) sunLight.position.set(sunRelX, sunRelY, sunRelZ);

  // 驱动电影级动态天空穹顶、云层、太阳色温与环境反射强度
  const golden = clamp01(1 - Math.abs(m - 1095) / 68) + clamp01(1 - Math.abs(m - 455) / 48) * 0.65;
  const nightK = clamp01((m - 1150) / 55);
  const zDay = isRain ? 0x4C5E70 : (isSnow ? 0x8BA3B8 : (isAutumn ? 0x3D72B4 : (isBlossom ? 0x62A0DF : 0x4888D0)));
  const hDay = isRain ? 0x98AAB8 : (isSnow ? 0xDBE6F0 : (isAutumn ? 0xF2DEBA : (isBlossom ? 0xF3E6E2 : 0xD8E9F7)));
  skyUniforms.uZenith.value.setHex(zDay);
  skyUniforms.uHorizon.value.setHex(hDay);
  if (golden > 0.02 && !isRain) {
    skyUniforms.uZenith.value.lerp(_cA.setHex(0x3B5682), Math.min(0.68, golden * 0.62));
    skyUniforms.uHorizon.value.lerp(_cB.setHex(0xF5AE72), Math.min(0.85, golden * 0.80));
  }
  if (nightK > 0.01) {
    skyUniforms.uZenith.value.lerp(_cA.setHex(0x0D1528), nightK);
    skyUniforms.uHorizon.value.lerp(_cB.setHex(0x1C2A45), nightK);
  }
  if (lightningFlash > 0.01) {
    skyUniforms.uZenith.value.lerp(_flashCol, lightningFlash * 0.42);
    skyUniforms.uHorizon.value.lerp(_flashCol, lightningFlash * 0.48);
  }
  skyUniforms.uGround.value.copy(skyUniforms.uHorizon.value).multiplyScalar(0.86);
  scene.fog.color.copy(skyUniforms.uHorizon.value);
  skyUniforms.uSunDir.value.set(sunRelX, sunRelY, sunRelZ).normalize();
  skyUniforms.uSunCol.value.setHex(golden > 0.25 ? 0xFFB870 : 0xFFF4DA);
  skyUniforms.uSunPower.value = (1 - nightK) * (isRain ? 0.12 : (isSnow ? 0.35 : 0.96));
  skyUniforms.uCloudAlpha.value = isRain ? (0.78 * (1 - nightK * 0.5)) : (isSnow ? 0.64 : (0.44 * (1 - nightK * 0.78)));
  skyUniforms.uCloudTint.value.setHex(isRain ? 0x6F7E8C : (golden > 0.25 ? 0xFFE0BA : (nightK > 0.5 ? 0x263550 : 0xFFFFFF)));
  skyUniforms.uTime.value = now * 0.001;
  skyDome.position.copy(camera.position);
  nightSkyGroup.position.copy(camera.position);

  // 拉大暖阳与冷色天光的立体明暗反差，夜晚补清柔冷蓝月色
  sunLight.color.setHex(nightK > 0.65 ? 0x9BBCE8 : (golden > 0.25 && !isRain ? 0xFFC88A : (isAutumn ? 0xFFF0CE : 0xFFF5E2)));
  sunLight.intensity = sky.sun * (isRain ? 0.52 : (isSnow ? 0.88 : (isAutumn ? 1.24 : 1.22))) + (nightK > 0.5 && !isRain ? 0.14 * nightK : 0) + lightningFlash * 1.15;
  hemiLight.color.setHex(nightK > 0.5 ? 0x2F4468 : (isRain ? 0xA8BBCB : 0xC6DDF7));
  hemiLight.intensity = (0.28 + sky.sun * 0.34) * (isRain ? 0.88 : (isSnow ? 1.12 : 1.0)) + lightningFlash * 0.85;
  if ('environmentIntensity' in scene) scene.environmentIntensity = (0.76 - nightK * 0.48) * (isRain ? 0.72 : 1.0);
  if (dtSim > 0) {
    waterBumpTex.offset.x = (waterBumpTex.offset.x + dt * 0.045) % 1;
    waterBumpTex.offset.y = (waterBumpTex.offset.y + dt * 0.032) % 1;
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
  lampMats.forEach((lm) => { lm.emissiveIntensity = lampPow; });
  const haloOp = Math.max(dusk * 0.34, isRain ? 0.16 : 0);
  lampHalos.forEach((hm) => { hm.opacity = haloOp; });
  lampLights.forEach((pl) => { pl.intensity = Math.max(dusk * 18, isRain ? 4.5 : 0); });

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
  }
  carHeadMats.forEach((cm) => { cm.emissiveIntensity = Math.max(dusk * 3.0, isRain ? 1.4 : 0); });
  carTailMats.forEach((cm) => { cm.emissiveIntensity = Math.max(dusk * 2.8, isRain ? 1.2 : 0); });
  const busGlow = (hasNightStudy && m < 1335) ? Math.max(dusk * 2.6, isRain ? 1.1 : 0) : 0; // 周五/周六夜晚校车全暗
  busLightMats.forEach((bm) => { bm.emissiveIntensity = busGlow; });
  const teachGlow = (hasNightStudy && m >= 1115 && m < 1332) ? dusk * 1.4 : (isRain && isSchoolActive ? 0.38 : 0);
  teachingWinMats.forEach((tm) => { tm.emissiveIntensity = teachGlow; });
  dormWinMats.forEach((dm, i) => {
    const offMin = 1335 + (i / Math.max(1, dormWinMats.length)) * 10; // 周一～周四与周日 22:15–22:25 宿舍逐格熄灯；周五/周六全暗空寝！
    dm.emissiveIntensity = (hasNightStudy && m >= 1115 && m < offMin) ? dusk * 1.5 : 0;
  });

  // 微风斜雨丝动画（雨天激活，风速斜吹，暂停时定格）
  rainLines.visible = isRain;
  if (isRain && dtSim > 0) {
    const pos = rainGeo.attributes.position.array;
    const stepDt = Math.min(0.08, dtSim);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const s = rainSeeds[i];
      s.x += 12.5 * stepDt;
      s.y -= s.sp * stepDt;
      s.z += 6.0 * stepDt;
      if (s.y < 0.5 || s.x > 84 || s.z > 152) {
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
    for (let i = 0; i < SNOW_COUNT; i++) {
      const p = snowData[i];
      p.x += (p.vx + Math.sin(secT * 0.85 + p.phase) * 1.4) * dt;
      p.y -= p.vy * dt;
      p.z += (p.vz + Math.cos(secT * 0.75 + p.phase) * 1.2) * dt;
      p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
      if (p.y < 1.0 || p.x > 84) {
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
  const isFlagPhase = isWeekday && !isRain && m >= 451 && m < 472.5;
  const isFlagStanding = isWeekday && !isRain && m >= 455.5 && m < 467.0;
  const flagUp = isWeekday && m >= 452 && m < (simDay === 5 ? 1085 : 1110);
  flagRed.visible = flagUp; flagSchool.visible = flagUp;
  if (flagGate) flagGate.visible = isWeekday && m >= 435 && m < (simDay === 5 ? 1085 : 1110);
  const windFreq = isRain ? 185 : 380, windAmp = isRain ? 0.34 : 0.16;
  if (flagUp) {
    const rk = clamp01((m - 455.5) / 9.5);
    flagRed.position.y = 3.0 + rk * 7.5; flagSchool.position.y = 2.8 + rk * 7.4;
    flagRed.rotation.y = Math.PI / 2 + Math.sin(animMs / windFreq) * windAmp;
    flagSchool.rotation.y = Math.PI / 2 + Math.sin(animMs / (windFreq + 25) + 1) * (windAmp * 0.9);
  }
  if (flagGate && flagGate.visible) {
    const grk = clamp01((m - 435) / 10);
    flagGate.position.y = 6.2 + grk * 6.4; flagGate.rotation.y = Math.sin(animMs / windFreq) * (windAmp * 1.1);
  }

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
      // 每个周期：0..0.34 缓缓驶向校门停靠点 → 0.34..0.64 停在门外接娃/送娃（闪双闪）→ 0.64..1.00 缓缓加速驶离汇入机场路！
      const u = ((animMs / 1000) / mc.dur + mc.phase) % 1;
      let cx;
      if (u < 0.34) {
        cx = -52 + (mc.stopX + 52) * smoothStep(u / 0.34);
      } else if (u < 0.64) {
        cx = mc.stopX;
      } else {
        cx = mc.stopX + (56 - mc.stopX) * smoothStep((u - 0.64) / 0.36);
      }
      mc.g.position.set(cx, 0, mc.z);
      mc.hz.emissiveIntensity = (u >= 0.30 && u <= 0.68 && hazOn) ? 2.8 : 0;
      const mGlow = Math.max(0.6, dusk * 2.5);
      mc.hm.emissiveIntensity = mGlow; mc.tm.emissiveIntensity = mGlow;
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
    const kOutingWin = (isOldEra && isSchoolActive && !isRain)
      ? (m >= 575 && m < 612 ? [575, 612] : (m >= 905 && m < 942 ? [905, 942] : null))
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
      const walkDur = 9.5; // 9.5 模拟分钟整齐走出到操场，约 18 分钟在操场围圈开心玩耍，最后 9.5 分钟整队走回幼儿园！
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
          const ku = baseU - 0.028 * (row + 1);
          placeInLine(KINDER_OUTING_OUT, ku, side, kk.g, 118);
        });
      } else if (m < playEnd) {
        // 在 300 米大操场北半场开阔阳光绿茵草坪 (0, -8.5)：8 个萌娃围圆圈转圈拍手蹦跳玩耍，2 位幼师在圆圈两侧微笑看护（远离球门零穿模！）
        kinderTeacher.visible = true; kinderTeacher2.visible = true;
        kinderTeacher.position.set(-4.2, 0.64 + Math.abs(Math.sin(animMs / 320)) * 0.05, -8.5);
        kinderTeacher.rotation.y = Math.PI / 2;
        kinderTeacher2.position.set(4.2, 0.64 + Math.abs(Math.sin(animMs / 320 + 1.5)) * 0.05, -8.5);
        kinderTeacher2.rotation.y = -Math.PI / 2;
        kinderKids.forEach((kk, i) => {
          kk.bag.visible = false;
          kk.g.visible = true;
          const a = (i / kinderKids.length) * Math.PI * 2 + animMs / 1700;
          const rad = 2.85 + Math.sin(animMs / 950 + i) * 0.25;
          kk.g.position.set(Math.cos(a) * rad, 0.66 + Math.abs(Math.sin(animMs / 155 + kk.phase)) * 0.11, -8.5 + Math.sin(a) * rad);
          kk.g.rotation.y = -a + Math.PI;
        });
      } else {
        // 玩完后 2 位幼师整队护送 8 个小朋友原路走回幼儿园！
        const baseU = (m - playEnd) / walkDur;
        placeInLine(KINDER_OUTING_BACK, Math.min(0.995, baseU * 1.06), 0, kinderTeacher, 165);
        placeInLine(KINDER_OUTING_BACK, Math.max(0.005, baseU - 0.14), 0, kinderTeacher2, 165);
        kinderKids.forEach((kk, i) => {
          kk.bag.visible = false;
          const row = Math.floor(i / 2), side = (i % 2 === 0 ? -0.58 : 0.58);
          const ku = baseU - 0.028 * (row + 1);
          placeInLine(KINDER_OUTING_BACK, ku, side, kk.g, 118);
        });
      }
    } else {
      kinderTeacher.visible = false; kinderTeacher2.visible = false;
      kinderKids.forEach((kk) => { kk.g.visible = false; });
    }
  }

  // 24 名寄宿拉杆箱大部队：周五下午 16:32–18:05 全校拖箱离校涌向校门；周日下午 14:05–19:05 零零散散拖箱返校回男女公寓！
  boarders.forEach((bd) => {
    let meta = null, u = -1;
    if (simDay === 5 && m >= bd.friStart && m < bd.friStart + bd.friDur) {
      meta = bd.isGirl ? BOARDER_GIRLS_OUT : BOARDER_BOYS_OUT;
      u = (m - bd.friStart) / bd.friDur;
    } else if (simDay === 7 && m >= bd.sunStart && m < bd.sunStart + bd.sunDur) {
      meta = bd.isGirl ? BOARDER_GIRLS_IN : BOARDER_BOYS_IN;
      u = (m - bd.sunStart) / bd.sunDur;
    }
    if (!meta) { bd.g.visible = false; return; }
    bd.g.visible = true;
    const sp = samplePath(meta, u);
    // samplePath yaw 是车头(+X)角，而人物面朝(+Z)，转换公式为 yawPerson = sp.yaw + Math.PI / 2
    const pyaw = sp.yaw + Math.PI / 2;
    const nx = sp.x + Math.cos(pyaw) * bd.laneOff;
    const nz = sp.z - Math.sin(pyaw) * bd.laneOff;
    bd.g.position.set(nx, 0.58 + Math.abs(Math.sin(animMs / 145 + bd.phase)) * 0.08, nz);
    bd.g.rotation.y = pyaw;
  });

  // 小学部 10 名小学生 + 小学老师（仅周一～周五晴天上学日，雨天避雨不出露天小操场！）
  const pWin = (isSchoolActive && !isRain) ? (PRIMARY_PLAY_WINDOWS.find(([a, b]) => m >= a && m < b) || null) : null;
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

  // 操场升旗方阵 / 上下午体育课 / 篮球场严格绑定球与人（周末无人无球；雨天露天球场自动避雨，林荫道与干饭/放学全员撑伞！）
  const isPE = isSchoolActive && !isRain && ((m >= 615 && m < 668) || (m >= 900 && m < 945));
  const isPlay = simDay <= 4 && !isRain && m >= 1095 && m < 1160;
  const isBballActive = isPlay || isPE;
  const isMorning = isWeekday && m >= 435 && m < 452;
  const isLunch = isWeekday && m >= 720 && m < 756;
  const isNightWalk = hasNightStudy && m >= 1320 && m < 1332;
  const isRainWalk = isRain && isWeekday && (isMorning || isLunch || (simDay <= 4 && m >= 1080 && m < 1150) || isNightWalk);
  playBalls.visible = isPE || isPlay || isPrimaryBallActive;
  playBalls.children.forEach((b) => {
    if (b.userData.isSoccer) {
      b.visible = isPE || isPlay;
      if (b.visible) { b.position.x = Math.sin(animMs / 1100) * 5.5; b.position.z = Math.cos(animMs / 1300) * 10; }
    } else if (b.userData.isBball) {
      b.visible = isBballActive;
      if (b.visible) {
        const ph = b.userData.court === 'south' ? 1.4 : (b.userData.court === 'northR' ? 0.7 : 0);
        b.position.x = b.userData.baseX + Math.sin(animMs / 750 + ph) * 2.2;
        b.position.z = b.userData.baseZ + Math.cos(animMs / 880 + ph) * 1.6;
        b.position.y = 1.0 + Math.abs(Math.sin(animMs / 240 + ph)) * 1.15;
      }
    } else if (b.userData.isMiniBball) {
      b.visible = isPrimaryBallActive;
      if (b.visible) {
        b.position.x = -42.0 + Math.sin(animMs / 680) * 1.8;
        b.position.z = 4.4 + Math.cos(animMs / 790) * 1.4;
        b.position.y = 0.92 + Math.abs(Math.sin(animMs / 230)) * 0.95;
      }
    }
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

  students.forEach((s) => {
    if (s.bag) s.bag.visible = isMorning || (simDay <= 4 && m >= 1080 && m < 1110);
    let vis = false;
    if (s.role === 'flagOnly') vis = isFlagPhase;
    else if (s.role === 'pe') vis = isFlagPhase || isPE || isPlay;
    else if (s.role === 'bball') vis = isBballActive;
    else if (s.role === 'pingpong') vis = isPlay || isLunch;
    else if (s.role === 'shop') vis = isOldEra && (isPlay || isLunch);
    else if (s.role === 'canteen') vis = isLunch || (simDay <= 4 && m >= 1080 && m < 1120);
    else vis = isMorning || isLunch || isPlay || isNightWalk || isRainWalk;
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
    if (s.role === 'pe' && isPE) {
      s.g.position.set(s.homeX + Math.sin(animMs / 900) * 1.4, 0.58 + Math.abs(Math.sin(animMs / 150 + s.phase)) * 0.09, s.homeZ + Math.cos(animMs / 900) * 2.5);
      s.g.rotation.y = Math.sin(animMs / 900) > 0 ? 0 : Math.PI;
      return;
    }
    const dx = s.tx - s.g.position.x, dz = s.tz - s.g.position.z, d = Math.hypot(dx, dz);
    if (d < 0.8) {
      const zx = s.zx ?? 0, zz = s.zz ?? 0, rx = s.rx ?? 12, rz = s.rz ?? 20;
      s.tx = zx + (Math.random() - 0.5) * rx * 2; s.tz = zz + (Math.random() - 0.5) * rz * 2;
    } else if (dtSim > 0) {
      const step = Math.min(d, s.speed * dtSim);
      s.g.position.x += (dx / d) * step; s.g.position.z += (dz / d) * step;
      s.g.rotation.y = Math.atan2(dx, dz);
      s.g.position.y = 0.58 + Math.abs(Math.sin(animMs / 160 + s.phase)) * 0.08;
    }
  });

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
    else if (i === 4) { t.g.position.set(20, 0.58, -4 + Math.sin(t.t) * 28); t.g.rotation.y = Math.cos(t.t) >= 0 ? 0 : Math.PI; }
    else { t.g.position.set(-4 + Math.sin(t.t) * 14, 0.58, 43.8); t.g.rotation.y = Math.cos(t.t) >= 0 ? Math.PI / 2 : -Math.PI / 2; }
  });

  // 女生主角（周一～周五早背书包；周五下午与周日下午拖拉杆行李箱；周六与周日上午在家里不在校园！）
  const hp = heroineAt(m);
  heroine.position.set(hp.x, 0.58 + (hp.moving ? Math.abs(Math.sin(animMs / (hp.running ? 95 : 150))) * 0.10 : 0), hp.z);
  if (isFlagStanding) heroYaw = -Math.PI / 2;
  else if (hp.yaw !== null) heroYaw = hp.yaw;
  heroine.rotation.y = heroYaw;
  backpack.visible = isWeekday && m >= 435 && m < 450;
  heroSuitcase.visible = Boolean(hp.suitcase);
  heroine.visible = !indoor;

  campus.updateMatrixWorld(true);
  if (walkOn) {
    // Q/E 键盘微转头
    if (walkKeys.KeyQ) walkYaw += 1.65 * dt;
    if (walkKeys.KeyE) walkYaw -= 1.65 * dt;
    const fIn = (walkKeys.KeyW || walkKeys.ArrowUp ? 1 : 0) - (walkKeys.KeyS || walkKeys.ArrowDown ? 1 : 0);
    const rIn = (walkKeys.KeyD || walkKeys.ArrowRight ? 1 : 0) - (walkKeys.KeyA || walkKeys.ArrowLeft ? 1 : 0);
    const speed = (walkKeys.ShiftLeft || walkKeys.ShiftRight) ? 17.5 : 9.8;
    let movedDist = 0;
    if (fIn !== 0 || rIn !== 0) {
      const len = Math.hypot(fIn, rIn);
      const nf = fIn / len, nr = rIn / len;
      const fx = Math.sin(walkYaw), fz = Math.cos(walkYaw);
      const rx = -Math.cos(walkYaw), rz = Math.sin(walkYaw);
      const nx = walkPos.x + (fx * nf + rx * nr) * speed * dt;
      const nz = walkPos.z + (fz * nf + rz * nr) * speed * dt;
      const res = resolveWalkPos(walkPos.x, walkPos.z, nx, nz);
      movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
      walkPos.x = res.x; walkPos.z = res.z;
    } else if (walkTarget) {
      const dx = walkTarget.x - walkPos.x, dz = walkTarget.z - walkPos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.55) {
        walkTarget = null;
        walkMarker.visible = false;
      } else {
        const step = Math.min(d, 10.6 * dt);
        const nx = walkPos.x + (dx / d) * step;
        const nz = walkPos.z + (dz / d) * step;
        const res = resolveWalkPos(walkPos.x, walkPos.z, nx, nz);
        movedDist = Math.hypot(res.x - walkPos.x, res.z - walkPos.z);
        walkPos.x = res.x; walkPos.z = res.z;
        // 未手动拖拽转头时，视角柔和朝目标方向转动
        if (!walkDragged) {
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - walkYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          walkYaw += diff * Math.min(1, dt * 4.5);
        }
        // 若撞墙停步则自动清除不可达目标
        if (movedDist < step * 0.15) {
          walkTarget = null;
          walkMarker.visible = false;
        }
      }
    }
    if (walkMarker.visible) {
      const pulse = (now * 0.0022) % 1;
      const sc = 0.85 + pulse * 1.15;
      walkRingPulse.scale.set(sc, sc, 1);
      walkRingPulse.material.opacity = (1 - pulse) * 0.78;
    }
    if (movedDist > 0.005) walkBob += movedDist * 1.35;
    const bobY = movedDist > 0.005 ? Math.sin(walkBob) * 0.075 : 0;
    const eyeY = 2.28 + bobY;
    _walkEye.set(walkPos.x, eyeY, walkPos.z).applyMatrix4(campus.matrixWorld);
    const cp = Math.cos(walkPitch);
    _walkLook.set(
      walkPos.x + Math.sin(walkYaw) * cp * 12,
      eyeY + Math.sin(walkPitch) * 12,
      walkPos.z + Math.cos(walkYaw) * cp * 12
    ).applyMatrix4(campus.matrixWorld);
    camera.position.copy(_walkEye);
    camera.lookAt(_walkLook);
    // 阴影跟随玩家周边 58 单位，让第一视角树影、护栏影与屋檐影细腻锐利！
    _walkWorldP.set(walkPos.x, 0.58, walkPos.z).applyMatrix4(campus.matrixWorld);
    sunLight.target.position.copy(_walkWorldP);
    sunLight.target.updateMatrixWorld();
    sunLight.position.set(_walkWorldP.x + sunRelX * 0.85, sunRelY * 0.85, _walkWorldP.z + sunRelZ * 0.85);

    // 每 160ms 检测最近可看老照片的建筑
    if (now - walkNearbyTick > 160) {
      walkNearbyTick = now;
      let best = null, bestD = 24;
      for (let i = 0; i < pinRegistry.length; i++) {
        const p = pinRegistry[i];
        if ((p.era === 'old' && !isOldEra) || (p.era === 'new' && isOldEra) || !p.pinPos) continue;
        const d = Math.hypot(p.pinPos[0] - walkPos.x, p.pinPos[2] - walkPos.z);
        if (d < bestD) { bestD = d; best = p; }
      }
      walkNearbyRef = best;
      const nb = $('#walkNearby'), nm = $('#walkNearbyName');
      if (nb && nm) {
        if (best) { nm.textContent = best.title; nb.hidden = false; }
        else { nb.hidden = true; }
      }
    }
  } else if (fpvOn) {
    if (indoor && WINDOW_LOCAL[indoor]) {
      const wl = WINDOW_LOCAL[indoor];
      _wPos.copy(wl.pos).applyMatrix4(campus.matrixWorld);
      _wLook.copy(wl.look).setX(wl.look.x + Math.sin(animMs / 2600) * 1.5).applyMatrix4(campus.matrixWorld);
      if (fpvSnap) { camera.position.copy(_wPos); controls.target.copy(_wLook); fpvSnap = false; }
      else { camera.position.lerp(_wPos, Math.min(0.38, 0.10 * speedMult)); controls.target.lerp(_wLook, Math.min(0.42, 0.12 * speedMult)); }
      camera.lookAt(controls.target);
    } else if (isFlagStanding) {
      // 升旗仪式第一视角：站在专属方阵位仰望西侧斜顶主席台与缓缓升起的红国旗、黄校旗！
      heroine.getWorldPosition(_hWorld);
      _wPos.copy(new THREE.Vector3(hp.x + 3.2, 2.55, hp.z)).applyMatrix4(campus.matrixWorld);
      _wLook.copy(new THREE.Vector3(-18.6, 6.2, -2)).applyMatrix4(campus.matrixWorld);
      if (fpvSnap) { camera.position.copy(_wPos); controls.target.copy(_wLook); fpvSnap = false; }
      else { camera.position.lerp(_wPos, Math.min(0.32, 0.08 * speedMult)); controls.target.lerp(_wLook, Math.min(0.38, 0.10 * speedMult)); }
      camera.lookAt(controls.target);
    } else {
      heroine.getWorldPosition(_hWorld);
      const worldYaw = heroYaw + campus.rotation.y;
      _fwd.set(Math.sin(worldYaw), 0, Math.cos(worldYaw));
      _wPos.copy(_hWorld).addScaledVector(_fwd, -4.2).add(new THREE.Vector3(0, 2.35, 0));
      _wLook.copy(_hWorld).addScaledVector(_fwd, 9.5).add(new THREE.Vector3(0, 1.35, 0));
      if (fpvSnap) { camera.position.copy(_wPos); controls.target.copy(_wLook); fpvSnap = false; }
      else { camera.position.lerp(_wPos, Math.min(0.45, 0.12 * speedMult)); controls.target.lerp(_wLook, Math.min(0.50, 0.14 * speedMult)); }
      camera.lookAt(controls.target);
    }
  } else if (tourOn && $('#view-campus').classList.contains('active')) {
    const s = TOUR_STOPS[tourIdx];
    const flyDur = 2.6, totalDur = s.dur || 8.0;
    tourElapsed += dt;
    _tGoalTgt.set(s.tgt[0], s.tgt[1], s.tgt[2]).applyMatrix4(campus.matrixWorld);
    _tFromPos.set(s.from[0], s.from[1], s.from[2]).applyMatrix4(campus.matrixWorld);
    _tToPos.set(s.to[0], s.to[1], s.to[2]).applyMatrix4(campus.matrixWorld);
    if (tourElapsed < flyDur) {
      const k = smoothStep(clamp01(tourElapsed / flyDur));
      _tCurPos.lerpVectors(_tStartPos, _tFromPos, k);
      _tCurTgt.lerpVectors(_tStartTgt, _tGoalTgt, k);
    } else {
      const k = smoothStep(clamp01((tourElapsed - flyDur) / Math.max(0.5, totalDur - flyDur)));
      _tCurPos.lerpVectors(_tFromPos, _tToPos, k);
      _tCurTgt.copy(_tGoalTgt);
    }
    camera.position.copy(_tCurPos);
    controls.target.copy(_tCurTgt);
    camera.lookAt(_tCurTgt);
    if (tourElapsed >= totalDur) {
      goTourStop(tourIdx + 1, true);
    }
  } else {
    controls.update();
  }

  if ($('#view-campus').classList.contains('active')) {
    updateWaterReflection();
    renderer.render(scene, camera);
    updatePins(dusk > 0.45);
  }
}

{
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
  if (q.get('view') && ['campus', 'timeline', 'places', 'history'].includes(q.get('view'))) {
    showView(q.get('view'));
  }
  if (q.get('t')) simMin = Math.max(435, Math.min(1349, Number(q.get('t')) || 435));
  if (q.get('era') === 'new') setEra(false);
  if (q.get('speed')) {
    const sp = Number(q.get('speed'));
    if ([1, 2, 5].includes(sp)) setSpeed(sp, false);
  }
  if (q.get('pause') === '1') { paused = true; $('#pauseBtn').textContent = '继续'; }
  if (q.get('fpv') === '1') { fpvSnap = true; setFpv(true); }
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
  if (q.get('tour') === '0' || q.get('pause') === '1' || q.get('fpv') === '1' || q.get('walk') === '1') tourOn = false;
  if (q.get('tour') === '1') { tourOn = true; tourIdx = Number(q.get('stop')) || 0; }
  if (tourOn) {
    _tStartPos.copy(camera.position);
    _tStartTgt.copy(controls.target);
    if (!hasCustomWeather && !q.get('cam') && q.get('intro') !== '0' && !paused && !fpvOn && !walkOn) {
      startSeasonShowcase();
    }
  }
  updateTourBar();
}
window.__yanwaiDebug = {
  setEra: (old) => setEra(old),
  setWeather: (m) => setWeather(m, true),
  setSimMin: (m) => { simMin = Math.max(435, Math.min(1349, m)); updateClockUI(simMin); },
  setWalk: (on, spot) => setWalk(on, spot),
  walkTo: (x, z) => {
    const g = clampWalkGoal(x, z);
    if (g) { walkTarget = g; walkMarker.position.set(g.x, 0.67, g.z); walkMarker.visible = true; }
    return g;
  },
  setWalkPose: (x, z, yaw, pitch = 0.04) => {
    walkPos.set(x, 0, z); walkYaw = yaw; walkPitch = pitch; walkTarget = null; walkMarker.visible = false;
  },
  spawnPlane: (progress = 0.46, routeIdx = 0) => { planeSys.spawn(progress, routeIdx); },
  getWalkState: () => ({ walkOn, x: Number(walkPos.x.toFixed(2)), z: Number(walkPos.z.toFixed(2)), yaw: Number(walkYaw.toFixed(2)), pitch: Number(walkPitch.toFixed(2)), hasTarget: Boolean(walkTarget), nearby: walkNearbyRef?.title || null }),
  setCam: (x, y, z, tx, ty, tz) => { if (walkOn) setWalk(false); setTour(false, true); camera.position.set(x, y, z); controls.target.set(tx, ty, tz); controls.update(); },
  setPins: (v) => { pinsVisible = v; $('#pinsBtn').classList.toggle('active', v); if (!v) pinRegistry.forEach((p) => { p.el.style.display = 'none'; }); },
  showView,
  stats: () => ({
    photos: PHOTOS.length,
    snowMeshes: snowMeshes.length,
    foliageItems: foliageItems.length,
    vineItems: vineItems.length,
    walkColliders: walkColliders.length,
    lampHalos: lampHalos.length,
    weatherMode,
    isOldEra,
    seasonShowcaseOn,
    walkOn,
  }),
};

/* ---------- [14.5] 手机端横滑工具栏三合一引导（左右渐隐 + 可点翻页箭头 + 首次进页 1.4 秒一次性轻推回弹） ---------- */
{
  const setups = [
    { wrap: $('#tbWrap1'), scroller: $('#tbRow1') },
    { wrap: $('#tbWrap2'), scroller: $('#periodBar') },
  ];
  let userTouchedBar = false;
  function syncScrollArrows(wrap, scroller) {
    if (!wrap || !scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    if (maxScroll <= 4) {
      wrap.classList.remove('has-left', 'has-right');
      return;
    }
    wrap.classList.toggle('has-left', scroller.scrollLeft > 6);
    wrap.classList.toggle('has-right', scroller.scrollLeft < maxScroll - 6);
  }
  setups.forEach(({ wrap, scroller }) => {
    if (!wrap || !scroller) return;
    const btnL = wrap.querySelector('.tb-arrow-l');
    const btnR = wrap.querySelector('.tb-arrow-r');
    const update = () => syncScrollArrows(wrap, scroller);
    scroller.addEventListener('scroll', update, { passive: true });
    scroller.addEventListener('pointerdown', () => { userTouchedBar = true; }, { passive: true });
    scroller.addEventListener('touchstart', () => { userTouchedBar = true; }, { passive: true });
    if (btnL) btnL.addEventListener('click', () => { userTouchedBar = true; scroller.scrollBy({ left: -180, behavior: 'smooth' }); });
    if (btnR) btnR.addEventListener('click', () => { userTouchedBar = true; scroller.scrollBy({ left: 180, behavior: 'smooth' }); });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(update).observe(scroller);
    window.addEventListener('resize', update);
    requestAnimationFrame(update);
  });

  // 仅手机端可横滑时：进页停顿 1.1 秒后，轻轻向左滑出 54px 再柔和弹回（全长 1.4 秒、仅演一次，触屏即停！）
  function runOncePeek(scroller) {
    if (!scroller || userTouchedBar) return;
    if (scroller.scrollWidth - scroller.clientWidth <= 20) return;
    const dist = Math.min(56, scroller.scrollWidth - scroller.clientWidth);
    const t0 = performance.now(), dur = 1400;
    function step(now) {
      if (userTouchedBar) return;
      const k = Math.min(1, (now - t0) / dur);
      // 正弦钟形曲线：0 -> dist -> 0 柔和往返
      const ease = Math.sin(k * Math.PI);
      scroller.scrollLeft = Math.round(dist * ease * ease);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  setTimeout(() => {
    if (window.innerWidth <= 600 && !userTouchedBar) {
      runOncePeek($('#tbRow1'));
      setTimeout(() => runOncePeek($('#periodBar')), 320);
    }
  }, 1100);
}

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
  bgmAudio.preload = 'none';
  let bgmIdx = 0, bgmPlaying = false, bgmUserPaused = false, bgmMuted = false, bgmFadeTimer = null;
  const btnToggle = $('#bgmToggle'), btnMute = $('#bgmMute'), btnNext = $('#bgmNext');

  function updateBgmUI() {
    const t = BGM_TRACKS[bgmIdx];
    if (btnToggle) {
      const activePlay = bgmPlaying && !bgmMuted;
      btnToggle.classList.toggle('playing', activePlay);
      btnToggle.textContent = bgmPlaying ? `⏸ ${t.title}` : `▶ 播放 · ${t.title}`;
      btnToggle.title = bgmPlaying ? '点击暂停背景轻音乐' : '点击播放背景轻音乐';
    }
    if (btnMute) {
      btnMute.classList.toggle('muted', bgmMuted);
      btnMute.textContent = bgmMuted ? '🔇 已静音' : '🔇 静音';
      btnMute.title = bgmMuted ? '点击恢复声音' : '一键静音（同步静音雷声）';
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

  function playTrack(idx, autoFade = true) {
    bgmIdx = (idx + BGM_TRACKS.length) % BGM_TRACKS.length;
    updateBgmUI();
    const tr = BGM_TRACKS[bgmIdx];
    if (!bgmAudio.src.endsWith(tr.src.replace('./', ''))) {
      bgmAudio.src = tr.src;
    }
    bgmAudio.muted = bgmMuted;
    bgmAudio.volume = autoFade ? 0.01 : tr.vol;
    const p = bgmAudio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        bgmPlaying = true;
        updateBgmUI();
        if (autoFade) fadeVolumeTo(tr.vol, 1500);
      }).catch(() => {
        bgmPlaying = false;
        updateBgmUI();
      });
    } else {
      bgmPlaying = true;
      updateBgmUI();
      if (autoFade) fadeVolumeTo(tr.vol, 1500);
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
      bgmMuted = !bgmMuted;
      bgmAudio.muted = bgmMuted;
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

  // 微信与手机/桌面浏览器自动播放策略兼容 + 静音同步屏蔽雷声
  window.__yanwaiBgmMuted = () => bgmMuted || bgmUserPaused || !bgmPlaying;
  function tryAutoStart(e) {
    if (thunderAudioCtx && thunderAudioCtx.state === 'suspended') { try { thunderAudioCtx.resume(); } catch {} }
    if (bgmUserPaused || bgmMuted || bgmPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest('#bgmBar')) return;
    playTrack(bgmIdx, true);
  }
  window.addEventListener('pointerdown', tryAutoStart, { passive: true });
  window.addEventListener('keydown', tryAutoStart, { passive: true });
  setTimeout(() => { if (!bgmUserPaused && !bgmMuted && !bgmPlaying) playTrack(0, true); }, 600);
  updateBgmUI();
}

/* ---------- [16] 穿越二十余载 · 今昔对照滑块（纯宽度裁切 + 固定全宽内图，100% 兼容 iOS Safari / 微信） ---------- */
{
  const PAIRS = [
    {
      before: 'photos/landmarks/lm_010.webp',
      after:  'photos/landmarks/lm_002.webp',
      left:   '2002 · 红瓦门房老校门',
      right:  '2019 · 三开间牌坊与樱花夹道',
      tip:    '左右拖动中间滑块对比新旧校门；左图为早期校刊旧照，欢迎校友投稿更清晰的早期无水印老校门原图。',
    },
    {
      before: 'photos/landmarks/lm_021.webp',
      after:  'photos/landmarks/lm_027.webp',
      left:   '2015 · 行政楼老图书馆书架',
      right:  '2022 · 下沉式新图书馆内景',
      tip:    '左右拖动中间滑块对比两代图书馆阅览空间变迁。',
    },
    {
      before: 'photos/landmarks/compare_pool_3d_old.webp',
      after:  'photos/landmarks/compare_lib_3d_new.webp',
      left:   '昔日盐外 · 露天六泳道老泳池（3D同机位）',
      right:  '今日盐外 · 下沉式图书馆（3D同机位）',
      tip:    '因暂缺下沉图书馆外观正立面实拍，本组暂以双年代 3D 同机位渲染对照呈现，欢迎校友投稿新馆外景实拍补全。',
    },
    {
      before: 'photos/landmarks/lm_054.webp',
      after:  'photos/landmarks/lm_060.webp',
      left:   '2015 · 静谧梧桐林荫大道',
      right:  '2022 · 毕业生跃起的林荫道',
      tip:    '同一条林荫大道，绿荫依旧，一届又一届少年在这里奔跑毕业。',
    },
  ];
  const stage = $('#compareStage'), range = $('#compareRange');
  const wrapB = $('#compareBeforeWrap'), divider = $('#compareDivider');
  const imgB = $('#compareBefore'), imgA = $('#compareAfter');
  const lblL = $('#compareLabelLeft'), lblR = $('#compareLabelRight'), tipEl = $('#compareTip');
  if (stage && range && wrapB && divider && imgB) {
    let splitPct = 50;
    const syncWidth = () => {
      const w = stage.clientWidth;
      if (w > 20) imgB.style.width = `${w}px`;
    };
    const applySplit = (val) => {
      splitPct = Math.max(4, Math.min(96, Number(val) || 50));
      syncWidth();
      wrapB.style.width = `${splitPct}%`;
      divider.style.left = `${splitPct}%`;
      range.value = String(Math.round(splitPct));
    };
    window.__yanwaiSyncCompare = () => applySplit(splitPct);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => syncWidth()).observe(stage);
    }
    window.addEventListener('resize', syncWidth);
    range.addEventListener('input', () => applySplit(range.value));
    range.addEventListener('change', () => applySplit(range.value));
    const updateFromClientX = (clientX) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return;
      applySplit(((clientX - rect.left) / rect.width) * 100);
    };
    let dragging = false;
    stage.addEventListener('pointerdown', (e) => { dragging = true; updateFromClientX(e.clientX); });
    window.addEventListener('pointermove', (e) => { if (dragging) updateFromClientX(e.clientX); });
    window.addEventListener('pointerup', () => { dragging = false; });

    document.querySelectorAll('#compareTabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pair = PAIRS[Number(btn.dataset.pair) || 0];
        document.querySelectorAll('#compareTabs button').forEach((b) => b.classList.toggle('active', b === btn));
        imgB.src = pair.before;
        if (imgA) imgA.src = pair.after;
        if (lblL) lblL.textContent = pair.left;
        if (lblR) lblR.textContent = pair.right;
        if (tipEl && pair.tip) tipEl.textContent = pair.tip;
        applySplit(50);
      });
    });
    applySplit(50);
  }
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
  let lastCardDataUrl = '';
  let renderSeq = 0;

  function capture3dFrame() {
    renderer.render(scene, camera);
    try { return canvas.toDataURL('image/png'); } catch (_) { return null; }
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

    // 主图区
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

    // 3D 场景时右上角轻印「昔日/今日 + 星期时刻 + 天气」标签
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

    // 主标题 + 届别徽章
    ctx.fillStyle = '#24211D';
    ctx.font = '600 36px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText('成都市盐道街中学外语学校', 58, 756);

    const gradeTxt = (gradeInp?.value || '').trim() || '盐外校友';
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

    const quoteTxt = (quoteInp?.value || '').trim() || '离开盐外多年，归来仍是梧桐道下的少年。';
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

  function openCardModal(defaultTo3d = false) {
    if (!modal) return;
    const savedG = localStorage.getItem('yanwai-grade');
    if (savedG && gradeInp && (!gradeInp.value || gradeInp.value === '盐外校友')) gradeInp.value = savedG;
    cached3dDataUrl = capture3dFrame();
    if (defaultTo3d) setSceneChip('3d');
    else renderPostcard();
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
  if (snapBtn) snapBtn.addEventListener('click', () => openCardModal(true));
  if (closeBtn) closeBtn.addEventListener('click', closeCardModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeCardModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal?.classList.contains('open')) closeCardModal(); });

  document.querySelectorAll('#cardSceneChips button').forEach((b) => b.addEventListener('click', () => setSceneChip(b.dataset.scene)));
  document.querySelectorAll('#cardGradePresets button').forEach((b) => b.addEventListener('click', () => {
    if (gradeInp) gradeInp.value = b.dataset.val;
    localStorage.setItem('yanwai-grade', b.dataset.val);
    renderPostcard();
  }));
  document.querySelectorAll('#cardQuotePresets button').forEach((b) => b.addEventListener('click', () => {
    if (quoteInp) quoteInp.value = b.dataset.val;
    renderPostcard();
  }));
  if (gradeInp) gradeInp.addEventListener('input', () => { localStorage.setItem('yanwai-grade', gradeInp.value.trim().slice(0, 14)); renderPostcard(); });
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

resize();
requestAnimationFrame(animate);
setTimeout(() => { $('#loading').style.display = 'none'; resize(); }, 450);
