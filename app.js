// 成都盐外 · 时光影集主入口（v93 轻量化按需加载 + 索引异步分层 + 隐私安全存储版）
// 纯相册/搜索/按年份/按地点/校史/同学回忆入口不提前下载 Three.js 与 3D 校园引擎；
// 首屏 3D 入口先拉 353 B 轻量索引，完整照片索引与详细标注在进相册/搜索/空闲时按需异步载入。
import {
  UNIFIED_LANDMARKS,
  CLASSIC_MEMORIES,
  loadPhotoMeta,
  isPhotoCuratedReady,
  getCuratedStats,
  getYearDiffAudit,
  getUnifiedLandmarkByKey,
  resolveCanonicalLandmark,
  searchPhotosSmart,
  groupPhotosByEvent,
  collapseSimilarActivityPhotos,
  getPhotosForUnifiedLandmark,
  getLandmarkPhotosLayered,
  getUnifiedLandmarkCover,
  getPhotoDisplayInfo,
  getPhoto3DTarget,
  formatPhotoEvidenceNote,
} from './js/photo-meta.js?v=91';
import { createCampusAudioSystem } from './js/campus-audio.js?v=98';
import { initMobileSceneSheet } from './js/mobile-scene-sheet.js?v=98';
import {
  initWelcomeCard,
  getSavedSchoolProfile,
  formatYearsAgoGreeting,
  computeCampusEraForYear,
  buildProfileFromWelcome,
} from './js/welcome-card.js?v=89';
import { safeGet, safeSet, safeGetJSON, safeSetJSON } from './js/safe-storage.js?v=93';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ============================================================================
   1. 数据、主题、时光轴（3图 Bento 零溢出）、逛地方（统一16地标）、抽屉与灯箱
   ============================================================================ */
let PHOTOS = [];
let photosLoaded = false;
let photosLoadPromise = null;
let photosLoadError = null;
let photoLiteMeta = null;
let timelineAsc = true;
const campusAudio = createCampusAudioSystem();
const LANDMARKS = UNIFIED_LANDMARKS;

const favs = new Set(Array.isArray(safeGetJSON('yanwai-favs', [])) ? safeGetJSON('yanwai-favs', []) : []);
const saveFavs = () => safeSetJSON('yanwai-favs', [...favs]);

let lastView = 'campus';
let resizeCampus3D = () => {};
let timelineBuilt = false, placesBuilt = false, historyBuilt = false, alumniBuilt = false, vanishedBuilt = false;

/* 统一路由、滚动快照与历史栈管理（v77 + v79 个人回忆册 + v91 无损往返与专题） */
const viewScrollPos = { campus: 0, timeline: 0, places: 0, history: 0, alumni: 0, my: 0, gallery: 0, schoolbook: 0, vanished: 0 };
const timelineExpandedState = new Map(); // year -> { open: bool, month: string | null }
let currentViewName = 'campus';
let isHandlingPopstate = false;
let suppressNextPopCount = 0;
let schoolbookCtrl = null;
let schoolbookPromise = null;
let schoolbookReturnSnapshot = null;
let schoolbookOriginSnapshot = null;
let vanishedActiveTopic = null;
let vanishedModulePromise = null;
let photoReturnState = null;

async function ensurePersonalYearbook() {
  await ensurePhotosLoaded().catch(() => false);
  if (schoolbookCtrl) return schoolbookCtrl;
  if (schoolbookPromise) return schoolbookPromise;
  schoolbookPromise = import('./js/personal-yearbook.js?v=93').then((mod) => {
    schoolbookCtrl = mod.createPersonalYearbookController({
      $, getPhotos: () => PHOTOS, showView, openGallery, openLightbox, openSiteContribute,
      commitRouteUrl, makeCleanRouteSearch, ensureCampusInitialized,
      getPhotosForLandmark: photosForLandmark,
      getRouteReturnSnapshot: () => schoolbookOriginSnapshot,
      setSchoolbookReturnSnapshot: (snap) => { schoolbookReturnSnapshot = snap; },
    });
    window.__yanwaiSchoolbook = schoolbookCtrl;
    return schoolbookCtrl;
  });
  return schoolbookPromise;
}

function getActiveViewName() {
  const el = document.querySelector('.view.active');
  return el ? el.id.replace(/^view-/, '') : currentViewName;
}

function saveCurrentViewScroll() {
  const v = getActiveViewName();
  if (v) viewScrollPos[v] = window.scrollY || document.documentElement.scrollTop || 0;
}

function makeCleanRouteSearch(paramsObj = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(paramsObj)) {
    if (v !== null && v !== undefined && v !== '') sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

function commitRouteUrl(searchStr, stateObj, mode = 'push') {
  const targetSearch = searchStr || '';
  const targetUrl = location.pathname + targetSearch;
  try {
    if (mode === 'replace' || targetSearch === location.search) {
      history.replaceState(stateObj, '', targetUrl);
    } else {
      history.pushState(stateObj, '', targetUrl);
    }
  } catch {}
}

function buildViewRouteSearch(name) {
  if (name === 'campus') return '';
  return makeCleanRouteSearch({ view: name });
}

/* ============================================================================
   1B. 同学回忆（按需动态加载多学段多班级独立暗号大厅）+ 补图建校 / 老照片投稿按需弹窗
   ============================================================================ */
let alumniCtrl = null;
let alumniWallPromise = null;
async function ensureAlumniWall() {
  if (alumniCtrl) return alumniCtrl;
  if (alumniWallPromise) return alumniWallPromise;
  alumniWallPromise = import('./js/alumni-wall.js?v=97').then(({ createAlumniWallController }) => {
    alumniCtrl = createAlumniWallController({ openLightbox });
    window.__yanwaiAlumni = alumniCtrl;
    return alumniCtrl;
  }).catch((err) => {
    alumniWallPromise = null;
    console.warn('同学回忆模块加载失败：', err);
    return null;
  });
  return alumniWallPromise;
}

function inferContributePreset(rawText) {
  const txt = String(rawText || '');
  if (!txt) return null;
  if (/下沉|图书/.test(txt)) return '下沉图书馆外景正立面';
  if (/校门|孔子|门房|牌坊/.test(txt)) return '早期无水印老校门';
  if (/风雨|爬山虎|长廊|走廊|拱廊/.test(txt)) return '蓝顶爬山虎风雨走廊';
  if (/泳池/.test(txt)) return '露天老泳池与更衣室';
  if (/食堂/.test(txt)) return '一二食堂内外景';
  if (/宿舍|公寓|寝室/.test(txt)) return '宿舍立面与室内老照';
  if (/音乐厅|玻璃塔/.test(txt)) return '音乐厅圆弧玻璃塔';
  if (/凉亭|水池|鹅卵石/.test(txt)) return '老红顶凉亭与弯月水池';
  if (/幼儿园|附小|校车/.test(txt)) return '美乐幼儿园与小黄校车';
  return null;
}

async function openAlumniCreatorFromAnywhere(presetStage = null) {
  showView('alumni');
  const ctrl = await ensureAlumniWall();
  if (ctrl) {
    if (!alumniBuilt) { alumniBuilt = true; ctrl.init(); }
    ctrl.openCreatorModal(presetStage);
  }
}

let contributeModPromise = null;
async function openSiteContribute(options = {}) {
  const norm = typeof options === 'string' ? { preset: options } : (options || {});
  try {
    if (!contributeModPromise) contributeModPromise = import('./js/contribute.js?v=97');
    const { openContributeModal } = await contributeModPromise;
    return openContributeModal({
      ...norm,
      onOpenAlumniCreator: norm.onOpenAlumniCreator || (() => openAlumniCreatorFromAnywhere()),
    });
  } catch (err) {
    contributeModPromise = null;
    console.warn('补图投稿模块加载失败：', err);
    return null;
  }
}

let seekPosterModPromise = null;
async function openSiteSeekPoster(options = {}) {
  try {
    if (!seekPosterModPromise) seekPosterModPromise = import('./js/seek-poster.js?v=97');
    const { openSeekPosterModal } = await seekPosterModPromise;
    return openSeekPosterModal(options || {});
  } catch (err) {
    seekPosterModPromise = null;
    console.warn('微信群寻图征集海报模块加载失败：', err);
    return null;
  }
}
window.__yanwaiOpenSeekPoster = openSiteSeekPoster;

function ensureViewBuilt(name) {
  if (name === 'alumni' && !alumniBuilt) {
    alumniBuilt = true;
    ensureAlumniWall().then((ctrl) => { if (ctrl) ctrl.init(); });
  }
  if (name === 'history') {
    ensureCompareViewer();
    ensureAlumniStories();
  }
  if (['timeline', 'places', 'history', 'vanished', 'my'].includes(name) && !photosLoaded) {
    renderIndexLoadingOrError(name);
    ensurePhotosLoaded().catch(() => {});
    return;
  }
  if (!PHOTOS.length) return;
  if (name === 'timeline' && !timelineBuilt) { timelineBuilt = true; buildTimeline(); }
  else if (name === 'places' && !placesBuilt) { placesBuilt = true; buildPlaces(); }
  else if (name === 'history' && !historyBuilt) { historyBuilt = true; buildHistoryGallery(); }
  else if (name === 'vanished' && !vanishedBuilt) { vanishedBuilt = true; buildVanishedTopicView(vanishedActiveTopic); }
}

function buildVanishedTopicView(topicId = null) {
  const root = $('#vanishedRoot');
  if (!root) return;
  vanishedActiveTopic = topicId || null;
  if (!vanishedModulePromise) {
    vanishedModulePromise = import('./js/vanished-yanwai.js?v=97');
  }
  vanishedModulePromise.then(({ renderVanishedView }) => {
    renderVanishedView({
      root,
      photos: PHOTOS,
      activeTopicId: vanishedActiveTopic,
      onOpenLightbox: (list, idx, meta = {}) => {
        openLightbox(list, idx, { triggerEl: meta.triggerEl, prevSearch: location.search });
      },
      onJump3D: (cam3d, meta = {}) => {
        jumpTo3DWithPhotoState(cam3d, {
          fromView: 'vanished',
          fromLightbox: false,
          vanishedTopic: meta.topicId || vanishedActiveTopic,
          scrollY: window.scrollY || 0,
          prevSearch: location.search,
          triggerEl: meta.triggerEl || null,
          returnLabel: '← 返回「消失的盐外」',
        });
      },
      onOpenCompare: (compareId) => {
        window.__yanwaiOpenCompare?.({ id: compareId });
      },
      onOpenContribute: (opts) => openSiteContribute(opts),
      onBack: () => showView('places'),
    });
  }).catch((err) => {
    vanishedModulePromise = null;
    console.warn('消失的盐外专题加载失败：', err);
  });
}

let alumniStoriesLoaded = false;
function ensureAlumniStories() {
  if (alumniStoriesLoaded) return;
  alumniStoriesLoaded = true;
  import('./js/alumni-stories.js?v=97').then(({ renderAlumniStoriesSection }) => {
    renderAlumniStoriesSection({ openSiteContribute });
  }).catch(() => { alumniStoriesLoaded = false; });
}

let compareViewerPromise = null;
function ensureCompareViewer() {
  if (compareViewerPromise) return compareViewerPromise;
  compareViewerPromise = import('./js/compare-viewer.js?v=93').then(({ initCompareViewer }) => initCompareViewer({
    getPhotos: () => PHOTOS,
    getActiveViewName,
    ensureCampusInitialized,
    openSiteContribute,
    openLightbox,
    showView,
    openPlacePhotos: (placeKey) => {
      const lm = LANDMARKS.find((x) => x.key === placeKey);
      if (lm) {
        openGallery(lm.name, photosForLandmark(placeKey), lm.desc, null, {
          backLabel: '← 回到今昔对照',
          backTarget: { type: 'view', view: 'history', scrollY: window.scrollY || 0 },
          placeKey,
          singleEvent: false,
        });
      } else {
        showView('places');
      }
    },
  })).catch((err) => {
    compareViewerPromise = null;
    console.warn('今昔对照模块加载失败：', err);
    return null;
  });
  return compareViewerPromise;
}

window.__yanwaiOpenCompare = async (opts = {}) => {
  showView('history', null, { scrollToId: 'thenNowSection', skipHistory: Boolean(opts.skipHistory) });
  const ctrl = await ensureCompareViewer();
  if (ctrl && opts.id) {
    ctrl.selectLandmark(opts.id, {
      left: opts.left,
      right: opts.right,
      split: opts.split,
      viewId: opts.viewId,
      gateDecouple: opts.gateDecouple,
      updateUrl: opts.updateUrl !== false,
    });
  }
  return ctrl;
};

{
  const submitBtn = $('#submitPhotoBtn');
  if (submitBtn) {
    submitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openSiteContribute({ tab: 'model' });
    });
  }
  const drawerSubmit = $('.drawer-submit');
  if (drawerSubmit) {
    drawerSubmit.addEventListener('click', (e) => {
      e.preventDefault();
      openSiteContribute({ place: $('#drawerTitle')?.textContent, preset: inferContributePreset($('#drawerTitle')?.textContent), template: 'old_photo', tab: 'model' });
    });
  }
  const drawerRemember = $('#drawerRememberBtn');
  if (drawerRemember) {
    drawerRemember.addEventListener('click', () => {
      openSiteContribute({ place: $('#drawerTitle')?.textContent, template: 'story', tab: 'model' });
    });
  }
  const histSubmit = $('#historyContributeLink');
  if (histSubmit) {
    histSubmit.addEventListener('click', (e) => {
      e.preventDefault();
      openSiteContribute({ tab: 'model' });
    });
  }
  const alumniSubmit = $('#alumniContribFormLink');
  if (alumniSubmit) {
    alumniSubmit.addEventListener('click', (e) => {
      e.preventDefault();
      openSiteContribute({ tab: 'photo' });
    });
  }
  const histVanishedBtn = $('#historyOpenVanishedBtn');
  if (histVanishedBtn) {
    histVanishedBtn.addEventListener('click', () => {
      vanishedBuilt = false;
      vanishedActiveTopic = null;
      showView('vanished');
    });
  }
}
function syncResponsiveHeaderAndSearch(activeViewName) {
  const isCompact = window.innerWidth <= 860;
  const bgmBar = $('#bgmBar');
  const mobileMusicSlot = $('#mobileMusicSlot');
  const campusHead = $('#view-campus .campus-head');
  if (bgmBar && mobileMusicSlot && campusHead) {
    if (isCompact) {
      if (bgmBar.parentElement !== mobileMusicSlot) {
        bgmBar.classList.add('in-mobile-header');
        mobileMusicSlot.appendChild(bgmBar);
        // 复用原按钮，保留播放状态和事件。静音开关留在页眉。
        $('#mobilePlayback').append($('#bgmToggle'), $('#bgmNext'));
      }
    } else if (bgmBar.parentElement !== campusHead) {
      bgmBar.classList.remove('in-mobile-header');
      $('#bgmMute').before($('#bgmToggle'));
      $('#audioPanelToggle').before($('#bgmNext'));
      campusHead.appendChild(bgmBar);
    }
  }
  const searchForm = $('#searchForm');
  const headerTools = $('#headerTools');
  const tlSlot = $('#timelineSearchSlot');
  const plSlot = $('#placesSearchSlot');
  let mobileSearchDrawer = $('#mobileSearchDrawer');
  if (!mobileSearchDrawer && $('.site-header')) {
    mobileSearchDrawer = document.createElement('div');
    mobileSearchDrawer.id = 'mobileSearchDrawer';
    $('.site-header').appendChild(mobileSearchDrawer);
  }
  if (searchForm && headerTools && tlSlot && plSlot) {
    if (isCompact) {
      if (document.body.classList.contains('mobile-search-open') && mobileSearchDrawer) {
        if (searchForm.parentElement !== mobileSearchDrawer) mobileSearchDrawer.appendChild(searchForm);
      } else {
        const targetSlot = activeViewName === 'places' ? plSlot : (activeViewName === 'timeline' ? tlSlot : (mobileSearchDrawer || tlSlot));
        if (searchForm.parentElement !== targetSlot) targetSlot.appendChild(searchForm);
      }
    } else if (searchForm.parentElement !== headerTools) {
      document.body.classList.remove('mobile-search-open');
      $('#mobileSearchBtn').setAttribute('aria-expanded', 'false');
      headerTools.insertBefore(searchForm, headerTools.firstChild);
    }
  }
}

function resolveMainNavKey(viewName) {
  if (viewName === 'campus') return 'campus';
  if (viewName === 'places' || viewName === 'timeline' || viewName === 'vanished') return 'photos';
  if (viewName === 'history') return 'history';
  if (viewName === 'my' || viewName === 'alumni' || viewName === 'schoolbook') return 'my';
  return '';
}

function renderMyHubView() {
  const prof = getSavedSchoolProfile();
  const titleEl = $('#myTimeTitle');
  const greetEl = $('#myTimeGreeting');
  const editBtn = $('#myEditTimeBtn');
  const favBadge = $('#myFavCountBadge');
  if (favBadge) favBadge.textContent = String(favs.size);
  if (prof && prof.from && prof.to) {
    const sy = Number(String(prof.from).slice(0, 4)) || 2014;
    const ey = Number(String(prof.to).slice(0, 4)) || (sy + 3);
    if (titleEl) titleEl.textContent = `我的盐外时光（${sy} — ${ey}）`;
    if (greetEl) greetEl.textContent = formatYearsAgoGreeting(sy);
    if (editBtn) editBtn.textContent = '修改入学年份';
  } else {
    if (titleEl) titleEl.textContent = '好久不见，盐外人。';
    if (greetEl) greetEl.textContent = '选下你走进机场路土桥段 76 号的那一年，一键回到对应年代校门，或生成个人盐外回忆册。';
    if (editBtn) editBtn.textContent = '设置入学年份';
  }
}

function showView(name, restoreTo = null, opts = {}) {
  const prevView = getActiveViewName();
  if (prevView && prevView !== name) saveCurrentViewScroll();
  currentViewName = name;
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  const navKey = resolveMainNavKey(name);
  document.querySelectorAll('#mainNav button[data-view]').forEach((b) => {
    const active = navKey ? b.dataset.nav === navKey : b.dataset.view === name;
    b.classList.toggle('active', active);
  });
  $('#favNavBtn').classList.toggle('active', name === 'gallery' && $('#galleryTitle').textContent === '我的收藏');
  if (name === 'my') renderMyHubView();
  if (name !== 'gallery') { lastView = name; backToBook = false; }
  ensureViewBuilt(name);
  syncResponsiveHeaderAndSearch(name);
  if (name === 'campus') {
    ensureCampusInitialized({ isInitialCampusEntry: false });
    requestAnimationFrame(() => {
      resizeCampus3D();
      if (typeof window.__syncStageHeight === 'function') window.__syncStageHeight();
      if (typeof window.__yanwaiSyncRenderLoop === 'function') window.__yanwaiSyncRenderLoop();
    });
  } else if (typeof window.__yanwaiSyncRenderLoop === 'function') {
    window.__yanwaiSyncRenderLoop();
  }
  if (name === 'history' && window.__yanwaiSyncCompare) requestAnimationFrame(window.__yanwaiSyncCompare);

  if (opts.scrollToId) {
    const targetEl = document.getElementById(opts.scrollToId);
    if (targetEl) targetEl.scrollIntoView({ block: 'start', behavior: 'instant' });
    requestAnimationFrame(() => {
      const el2 = document.getElementById(opts.scrollToId);
      if (el2) el2.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  } else if (typeof opts.scrollY === 'number') {
    window.scrollTo({ top: opts.scrollY, behavior: 'instant' });
    requestAnimationFrame(() => window.scrollTo({ top: opts.scrollY, behavior: 'instant' }));
  } else if (restoreTo?.isConnected) {
    restoreTo.focus({ preventScroll: true });
    restoreTo.scrollIntoView({ block: 'center', behavior: 'instant' });
  } else if (!opts.keepScroll) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // 主视图切换时同步地址栏与历史记录（避免残留旧活动/搜索参数）
  if (name !== 'gallery' && !opts.skipHistory && !isHandlingPopstate) {
    const targetSearch = opts.customSearch !== undefined ? opts.customSearch : buildViewRouteSearch(name);
    commitRouteUrl(targetSearch, { ywRoute: 'view', view: name }, opts.replaceHistory ? 'replace' : 'push');
  }
}

{
  // 手机端页眉「⋯ 更多」暖纸下拉菜单与响应式槽位同步
  const moreWrap = $('#headerMoreWrap');
  const moreBtn = $('#headerMoreBtn');
  const closeHeaderMore = () => {
    if (!moreWrap || !moreBtn) return;
    moreWrap.classList.remove('open');
    moreBtn.setAttribute('aria-expanded', 'false');
  };
  if (moreWrap && moreBtn) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !moreWrap.classList.contains('open');
      moreWrap.classList.toggle('open', willOpen);
      moreBtn.setAttribute('aria-expanded', String(willOpen));
    });
    const tools = $('#headerTools');
    if (tools) {
      tools.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) closeHeaderMore();
      });
    }
    document.addEventListener('pointerdown', (e) => {
      if (moreWrap.classList.contains('open') && !moreWrap.contains(e.target)) closeHeaderMore();
    }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHeaderMore(); });
  }
  const mSearchBtn = $('#mobileSearchBtn');
  if (mSearchBtn) {
    mSearchBtn.addEventListener('click', () => {
      const open = !document.body.classList.contains('mobile-search-open');
      document.body.classList.toggle('mobile-search-open', open);
      mSearchBtn.setAttribute('aria-expanded', String(open));
      syncResponsiveHeaderAndSearch(lastView);
      if (open) {
        const inp = $('#searchInput');
        if (inp) setTimeout(() => inp.focus(), 30);
      }
      if (typeof window.__syncStageHeight === 'function') requestAnimationFrame(window.__syncStageHeight);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('mobile-search-open')) {
        document.body.classList.remove('mobile-search-open');
        mSearchBtn.setAttribute('aria-expanded', 'false');
        syncResponsiveHeaderAndSearch(lastView);
        mSearchBtn.focus();
      }
    });
  }
  syncResponsiveHeaderAndSearch(lastView);
  window.addEventListener('resize', () => syncResponsiveHeaderAndSearch(lastView));
}

document.querySelectorAll('#mainNav button[data-view]').forEach((b) => b.addEventListener('click', () => {
  if ($('#returnToPhotoBtn')) $('#returnToPhotoBtn').hidden = true;
  showView(b.dataset.view);
}));
document.querySelectorAll('.photos-sub-btn[data-subview]').forEach((b) => b.addEventListener('click', () => {
  showView(b.dataset.subview);
}));

/* 「我的盐外」独立个人入口绑定（保留班级暗房严格隔离） */
{
  $('#myOpenSchoolbookBtn')?.addEventListener('click', async () => {
    const prof = getSavedSchoolProfile();
    if (prof) {
      const ctrl = await ensurePersonalYearbook();
      ctrl.openSchoolbook(prof, { fromPopstate: false });
    } else {
      welcomeCtrl?.open?.();
    }
  });
  $('#myGoEraCampusBtn')?.addEventListener('click', async () => {
    const prof = getSavedSchoolProfile() || buildProfileFromWelcome(2014, 'middle');
    const sy = Number(String(prof.from).slice(0, 4)) || 2014;
    const ey = Number(String(prof.to).slice(0, 4)) || (sy + 3);
    const eraInfo = computeCampusEraForYear(sy, ey);
    showView('campus');
    const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
    if (ok && window.__yanwaiDebug?.setEra) {
      window.__yanwaiDebug.setEra(eraInfo.eraOld, { gate: eraInfo.gate });
    }
  });
  $('#myEditTimeBtn')?.addEventListener('click', () => {
    welcomeCtrl?.open?.();
  });
  $('#myCardFavs')?.addEventListener('click', () => $('#favNavBtn')?.click());
  $('#myCardYearbook')?.addEventListener('click', () => {
    if (!yearPhotos.length && photosLoaded) pickBookYear();
    showBook();
  });
  $('#myCardPostcard')?.addEventListener('click', () => $('#postcardNavBtn')?.click());
  $('#myCardRoutes')?.addEventListener('click', async () => {
    showView('campus');
    const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
    if (ok && typeof window.__yanwaiOpenMemoryRoute === 'function') {
      window.__yanwaiOpenMemoryRoute('friday');
    }
  });
  $('#myCardContribute')?.addEventListener('click', () => openSiteContribute({ tab: 'model' }));
  $('#myCardSeekPoster')?.addEventListener('click', () => openSiteSeekPoster({ coverId: 'gate', qrTargetId: 'form' }));
  $('#myCardAlumni')?.addEventListener('click', () => showView('alumni'));
}
$('#favNavBtn').addEventListener('click', async () => {
  const fromView = getActiveViewName();
  saveCurrentViewScroll();
  if (!photosLoaded) await ensurePhotosLoaded().catch(() => false);
  openGallery('我的收藏', PHOTOS.filter((p) => favs.has(p.p)), '收藏保存在当前设备浏览器中', null, {
    backLabel: fromView === 'campus' ? '← 回到 3D 校园' : '← 返回',
    backTarget: { type: 'view', view: fromView === 'gallery' ? lastView : fromView, scrollY: viewScrollPos[fromView] || 0 },
    isFav: true,
    singleEvent: false,
  });
});

function navigateBackFromGallery() {
  const bt = galleryState.backTarget;
  if (bt && bt.type === 'book') {
    const retView = bt.returnView || 'campus';
    const yr = String(bt.year || bookYear.value || '');
    const pg = Number.isSafeInteger(bt.page) ? bt.page : 0;
    const bookSearch = yr ? makeCleanRouteSearch({ year: yr, page: pg }) : '';
    showView(retView, null, { scrollY: bt.scrollY || 0, customSearch: bookSearch });
    if (yr && bookYear) {
      bookYear.value = yr;
      pickBookYear(pg);
    }
    showBook({ skipHistory: true });
    return;
  }
  if (bt && bt.type === 'timeline') {
    const scrollOpts = bt.scrollToYear && !bt.hasSavedScroll
      ? { scrollToId: `year-${bt.scrollToYear}` }
      : (typeof bt.scrollY === 'number' ? { scrollY: bt.scrollY } : {});
    showView('timeline', bt.source || null, scrollOpts);
    return;
  }
  if (bt && bt.type === 'places') {
    showView('places', bt.source || null, typeof bt.scrollY === 'number' ? { scrollY: bt.scrollY } : {});
    return;
  }
  if (bt && bt.type === 'search') {
    if ($('#searchInput')) $('#searchInput').value = bt.query || '';
    runSmartSearch(bt.query || '', false, {
      restoreMode: bt.viewMode || 'photos',
      restoreShown: bt.shown || 60,
      restoreScrollY: bt.scrollY || 0,
      originTarget: bt.originTarget || null,
    });
    return;
  }
  if (bt && bt.type === 'schoolbook') {
    ensurePersonalYearbook().then((ctrl) => {
      ctrl.openSchoolbook(bt.profile || {}, { restoreScrollY: bt.scrollY || 0, fromPopstate: false });
    });
    return;
  }
  if (bt && bt.type === 'view') {
    showView(bt.view || 'campus', bt.source || null, typeof bt.scrollY === 'number' ? { scrollY: bt.scrollY } : {});
    return;
  }
  const reopen = backToBook;
  showView(lastView, galleryState.source, { scrollY: viewScrollPos[lastView] || 0 });
  if (reopen) showBook();
}

$('#galleryBack').addEventListener('click', navigateBackFromGallery);

const themeBtn = $('#themeBtn');
function setTheme(t) {
  document.body.dataset.theme = t;
  themeBtn.textContent = t === 'light' ? '深色模式' : '浅色暖纸';
  safeSet('yanwai-theme', t);
  if (typeof window.__yanwaiRedrawMinimap === 'function') window.__yanwaiRedrawMinimap();
}
setTheme(safeGet('yanwai-theme', 'light') || 'light');
themeBtn.addEventListener('click', () => setTheme(document.body.dataset.theme === 'light' ? 'dark' : 'light'));

function photoCard(p, list, idx, opts = {}) {
  const b = document.createElement('button');
  b.className = 'photo-card';
  b.type = 'button';
  b.dataset.photoPath = p.p;
  const hitInfo = opts.hitMeta?.get?.(p.p) || opts.hitInfo || null;
  const info = getPhotoDisplayInfo(p, hitInfo);
  const displayTitle = info?.displayTitle || p.t;
  const numTag = opts.singleEvent ? `<span class="photo-idx-badge">#${String(idx + 1).padStart(2, '0')}</span>` : '';
  const tierBadge = (opts.showGovernanceMeta && info)
    ? `<span class="photo-tier-badge is-${esc(info.tierKey)}">${esc(info.tierLabel)}</span>`
    : '';
  const timeTxt = info ? info.timeBadge : (p.d || '');
  const timeCls = info?.isRepost ? 'photo-time-tag is-repost' : (info?.timeType === 'capture' ? 'photo-time-tag is-capture' : 'photo-time-tag');
  const reasonHtml = (opts.showGovernanceMeta && info?.hitReason)
    ? `<div class="photo-hit-reason" title="${esc(info.hitReason)}">${esc(info.hitReason)}</div>`
    : '';
  const eager = Boolean(opts.eager);
  b.innerHTML = `<img ${eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"'} decoding="async" src="${esc(p.p)}" alt="${esc(displayTitle)}">
    ${favs.has(p.p) ? '<span class="fav-dot">♥</span>' : ''}${numTag}${tierBadge}
    <div class="photo-cap">
      <div class="t" title="${esc(info?.hasAltTitle ? `${displayTitle}（原题：${info.originalTitle}）` : displayTitle)}">${esc(displayTitle)}</div>
      <div class="d"><span class="${timeCls}">${esc(timeTxt)}</span>${p.c ? ' · ' + esc(p.c) : ''}</div>
      ${reasonHtml}
    </div>`;
  const img = b.querySelector('img');
  if (img) {
    img.addEventListener('error', () => {
      if (img.dataset.retried) return;
      img.dataset.retried = '1';
      b.classList.add('img-load-failed');
      const retry = document.createElement('span');
      retry.className = 'img-retry-tag';
      retry.textContent = '点此重试加载';
      retry.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const baseSrc = p.p;
        img.src = baseSrc + (baseSrc.includes('?') ? '&' : '?') + '_r=' + Date.now();
        retry.remove();
        b.classList.remove('img-load-failed');
      });
      b.appendChild(retry);
    });
  }
  b.addEventListener('click', () => openLightbox(list, idx, { triggerEl: b }));
  return b;
}

// 「回到那年」仅使用本地公开照片索引，分享链接只带年份、页码（全年带 all=1）。
const book = $('#yearbook'), bookYear = $('#bookYear');
let bookPage = 0, yearPhotos = [], bookEvents = [], backToBook = false, bookReturnView = 'campus';

function pickBookYear(page = 0) {
  yearPhotos = PHOTOS.filter(p => !p.f && p.y === Number(bookYear.value));
  const groups = new Map();
  for (const photo of yearPhotos) {
    const id = photo.a + '|' + photo.d;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(photo);
  }
  const candidates = [...groups.values()].filter(list => list.length >= 3 &&
    !/通知|告知|倡议|须知|致家长|放假|喜报|防控|简章|招生|安全提醒|成绩|表彰|招聘/.test(list[0].t));
  const highlights = candidates.filter(list =>
    /艺术节|运动会|毕业|篮球|歌手|足球|跑操|军训|合唱|晚会|开学|校庆|游园|春游|秋游|六一|元旦|体操|青春|联欢/.test(list[0].t));
  bookEvents = (highlights.length >= 2 ? highlights : candidates).sort((a,b) => b.length - a.length);
  const maxPage = Math.max(1, Math.ceil(bookEvents.length / 2));
  bookPage = Number.isSafeInteger(page) && page >= 0 && page < maxPage ? page : 0;
  $('#bookAll').textContent = '翻看全部 ' + yearPhotos.length + ' 张';
  $('#bookTurn').hidden = bookEvents.length <= 2;
  renderBookPage();
}

function renderBookPage() {
  const strip = $('#bookPhotos');
  strip.replaceChildren();
  $('#copyYear').textContent = '复制这一页，发给老同学';
  $('#bookLink').hidden = true;
  const events = bookEvents.slice(bookPage * 2, bookPage * 2 + 2);
  if (events.length === 1 && bookEvents.length > 1) events.push(bookEvents[0]);
  for (const list of events) {
    const photo = list[Math.floor(list.length / 2)];
    const button = document.createElement('button');
    button.title = photo.t;
    button.innerHTML = `<img loading="lazy" decoding="async" src="${esc(photo.p)}" alt=""><small>${esc(photo.d)} · ${list.length} 张</small><strong>${esc(photo.t)}</strong>`;
    button.addEventListener('click', () => openBookAlbum(photo.t, list, { isYearAll: false }));
    strip.appendChild(button);
  }
}

function openBookAlbum(title, list, opts = {}) {
  const isYearAll = Boolean(opts.isYearAll);
  const yr = Number(bookYear.value);
  const pg = bookPage;
  book.close();
  backToBook = true;
  if ((yr === 2019 || yr === 2020) && typeof window.__yanwaiSetYearGateHint === 'function') {
    window.__yanwaiSetYearGateHint(yr);
  }
  const backTarget = { type: 'book', year: yr, page: pg, returnView: bookReturnView || 'campus', scrollY: viewScrollPos[bookReturnView || 'campus'] || 0 };
  if (isYearAll) {
    openGallery(title, list, `${yr} 年全部活动照片 · 共 ${list.length} 张`, null, {
      backLabel: `← 回到 ${yr} 年回忆册`,
      backTarget,
      yearAll: yr,
      singleEvent: false,
    });
  } else {
    openGallery(title, list, `${list[0]?.d || ''}${list[0]?.c ? ' · ' + list[0].c : ''} · 共 ${list.length} 张`, null, {
      backLabel: `← 回到 ${yr} 年回忆册`,
      backTarget,
      eventId: list[0]?.a ? `${list[0].a}|${list[0].d}` : null,
      singleEvent: true,
    });
  }
}

function showBook(opts = {}) {
  if (typeof book.showModal !== 'function') {
    showView('timeline');
    return;
  }
  if (!book.open) {
    bookReturnView = getActiveViewName() === 'gallery' ? lastView : getActiveViewName();
    schoolbookOriginSnapshot = { view: bookReturnView, scrollY: viewScrollPos[bookReturnView] || 0 };
    book.showModal();
  }
  book.scrollTop = 0;
  ensurePersonalYearbook();
  if (!opts.skipHistory && !isHandlingPopstate && bookYear?.value) {
    commitRouteUrl(
      makeCleanRouteSearch({ year: bookYear.value, page: bookPage }),
      { ywRoute: 'book', year: Number(bookYear.value), page: bookPage },
      'push'
    );
  }
}

function initYearbookFromLite(lite) {
  const years = Array.isArray(lite?.years) ? lite.years : [];
  if (years.length && bookYear && !bookYear.options.length) {
    bookYear.replaceChildren(...years.map((year) => new Option(year + ' 年', year)));
  }
  if ($('#openBook')) $('#openBook').disabled = false;
}

function initYearbook() {
  const years = [...new Set(PHOTOS.filter(p => !p.f && p.y).map(p => p.y))].sort((a,b) => a-b);
  if (!years.length) return;
  const prevVal = bookYear.value;
  bookYear.replaceChildren(...years.map(year => new Option(year + ' 年', year)));
  if (prevVal && years.includes(Number(prevVal))) bookYear.value = prevVal;
  const query = new URLSearchParams(location.search);
  const year = Number(query.get('year'));
  const isAll = query.get('all') === '1';
  if (years.includes(year) && !isAll && !query.has('album') && !query.has('moment') && !query.has('view') && !query.has('event') && !query.has('photo') && !query.has('place') && !query.has('q')) {
    bookYear.value = String(year);
    pickBookYear(Number(query.get('page')));
    showBook({ skipHistory: true });
  }
  $('#openBook').disabled = false;
}

// 首次展开时回忆册模块可能仍在下载，保留用户的第一次点选。
$('#bookModeTabs').addEventListener('click', async (event) => {
  const tab = event.target.closest('button[data-booktab]');
  if (!tab) return;
  await ensurePersonalYearbook();
  if (book.open) window.__yanwaiSetBookModalTab(tab.dataset.booktab);
});
$('#openBook').addEventListener('click', async () => {
  if (!photosLoaded) {
    const ok = await ensurePhotosLoaded().catch(() => false);
    if (!ok) {
      showBook();
      if ($('#bookEvents')) $('#bookEvents').innerHTML = `<div class="empty">照片索引加载失败 <button type="button" class="btn-soft js-retry-index">重新加载</button></div>`;
      return;
    }
  }
  if (!yearPhotos.length) pickBookYear();
  showBook();
});
$('#bookClose').addEventListener('click', () => {
  book.close();
  if (!isHandlingPopstate && new URLSearchParams(location.search).has('year') && !new URLSearchParams(location.search).has('all')) {
    commitRouteUrl(buildViewRouteSearch(bookReturnView || 'campus'), { ywRoute: 'view', view: bookReturnView || 'campus' }, 'replace');
  }
});
book.addEventListener('cancel', () => {
  if (!isHandlingPopstate && new URLSearchParams(location.search).has('year') && !new URLSearchParams(location.search).has('all')) {
    commitRouteUrl(buildViewRouteSearch(bookReturnView || 'campus'), { ywRoute: 'view', view: bookReturnView || 'campus' }, 'replace');
  }
});
bookYear.addEventListener('change', () => {
  pickBookYear(0);
  if (book.open && !isHandlingPopstate) {
    commitRouteUrl(makeCleanRouteSearch({ year: bookYear.value, page: bookPage }), { ywRoute: 'book', year: Number(bookYear.value), page: bookPage }, 'replace');
  }
});
$('#bookAll').addEventListener('click', () => openBookAlbum(bookYear.value + ' 年的盐外', yearPhotos, { isYearAll: true }));
$('#bookTurn').addEventListener('click', () => {
  bookPage = (bookPage + 1) % Math.max(1, Math.ceil(bookEvents.length / 2));
  renderBookPage();
  if (book.open && !isHandlingPopstate) {
    commitRouteUrl(makeCleanRouteSearch({ year: bookYear.value, page: bookPage }), { ywRoute: 'book', year: Number(bookYear.value), page: bookPage }, 'replace');
  }
});
$('#copyYear').addEventListener('click', async () => {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('year', bookYear.value);
  url.searchParams.set('page', bookPage);
  try {
    await navigator.clipboard.writeText(url.href);
    $('#copyYear').textContent = '已复制这一页的链接';
  } catch {
    const link = $('#bookLink');
    link.value = url.href;
    link.hidden = false;
    link.select();
    $('#copyYear').textContent = '请长按下方网址复制';
  }
});
document.querySelectorAll('#yearbook [data-memory], [data-quick-scene]').forEach(button => button.addEventListener('click', async () => {
  if (book.open) book.close();
  const mid = button.dataset.quickScene || button.dataset.memory;
  showView('campus');
  const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
  if (!ok) return;
  if (mid === 'friday_home' && typeof window.__yanwaiOpenMemoryRoute === 'function') {
    window.__yanwaiOpenMemoryRoute('friday');
  } else if (mid === 'sunday_back' && typeof window.__yanwaiOpenMemoryRoute === 'function') {
    window.__yanwaiOpenMemoryRoute('sunday');
  } else if (typeof window.__yanwaiOpenMoment === 'function') {
    window.__yanwaiOpenMoment(mid, { instant: true });
  }
  $('#stage').scrollIntoView({ block: 'nearest', behavior: 'instant' });
}));

let galleryState = {
  list: [], shown: 0, singleEvent: false, backLabel: '← 返回', backTarget: null,
  shareUrl: null, shareSearch: '', placeKey: null, searchQuery: null, yearAll: null, eventId: null,
  viewMode: 'photos', eventGroups: [], related: [], relatedShown: 0, relatedReason: '',
  parsedChips: [], suggestions: [], altYears: [], isFav: false,
  tiers: null, hitMeta: null, missingHint: '', expandedActivities: new Set(),
  collapseSimilar: true,
};

function makeTierHeadingEl(tierKey, title, count, desc) {
  const hd = document.createElement('div');
  hd.className = `gallery-tier-divider is-${tierKey}`;
  hd.id = `gallery-tier-${tierKey}`;
  hd.innerHTML = `<span class="tier-pill is-${tierKey}">${esc(title)}</span><strong>${count} 张</strong><small>${esc(desc)}</small>`;
  return hd;
}

function makeClusterToggleCard(item) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `similar-cluster-card${item.expanded ? ' is-expanded' : ''}`;
  b.dataset.clusterKey = item.key;
  if (item.expanded) {
    b.innerHTML = `<div class="cluster-inner">
      <span class="cluster-badge">同活动已全部展开（共 ${item.total} 张）</span>
      <strong>${esc(item.title)}</strong>
      <small>${esc(item.date || '')} · 点击重新折叠相似连拍</small>
      <span class="cluster-action">收起相似照片 ▴</span>
    </div>`;
  } else {
    b.innerHTML = `<div class="cluster-inner">
      <span class="cluster-badge">已折叠 ${item.hiddenCount} 张同活动相似照</span>
      <strong>${esc(item.title)}</strong>
      <small>${esc(item.date || '')} · 本场活动共 ${item.total} 张（无丢图）</small>
      <span class="cluster-action">展开全部 ${item.total} 张 ▾</span>
    </div>`;
  }
  b.addEventListener('click', () => {
    if (galleryState.expandedActivities.has(item.key)) {
      galleryState.expandedActivities.delete(item.key);
    } else {
      galleryState.expandedActivities.add(item.key);
    }
    const prevY = window.scrollY || 0;
    renderGalleryView();
    window.scrollTo({ top: prevY, behavior: 'instant' });
  });
  return b;
}

function renderGalleryView() {
  const grid = $('#galleryGrid');
  const moreBtn = $('#galleryMore');
  const { list, singleEvent, viewMode, eventGroups, searchQuery, suggestions, altYears, tiers, hitMeta } = galleryState;
  grid.classList.toggle('is-single-event', singleEvent && viewMode === 'photos');
  grid.classList.toggle('is-event-groups', viewMode === 'events');

  const tierSumEl = $('#galleryTierSummary');
  if (tierSumEl) {
    if (tiers && viewMode === 'photos') {
      const vCnt = tiers.verified?.length || 0;
      const eCnt = tiers.eventMatched?.length || 0;
      const nCnt = tiers.nearby?.length || 0;
      tierSumEl.innerHTML = `
        <span class="tier-sum-lbl">命中分层：</span>
        <button type="button" class="tier-sum-chip is-verified" data-tier-jump="gallery-tier-verified">已核实画面 ${vCnt} 张</button>
        <button type="button" class="tier-sum-chip is-eventMatched" data-tier-jump="gallery-tier-eventMatched">活动或标题匹配 ${eCnt} 张</button>
        <button type="button" class="tier-sum-chip is-nearby" data-tier-jump="galleryRelatedSection">附近或相关 ${nCnt} 张</button>
      `;
      tierSumEl.querySelectorAll('[data-tier-jump]').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById(btn.dataset.tierJump)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      tierSumEl.hidden = false;
    } else {
      tierSumEl.hidden = true;
      tierSumEl.innerHTML = '';
    }
  }

  const missEl = $('#galleryMissingNotice');
  if (missEl) {
    if (galleryState.missingHint) {
      missEl.innerHTML = `<span>${esc(galleryState.missingHint)}</span><button type="button" class="btn-soft js-miss-contrib">补充老照片（离线审核入库）</button>`;
      missEl.querySelector('.js-miss-contrib')?.addEventListener('click', () => {
        openSiteContribute({ tab: 'photo', preset: inferContributePreset($('#galleryTitle')?.textContent) || $('#galleryTitle')?.textContent });
      });
      missEl.hidden = false;
    } else {
      missEl.hidden = true;
      missEl.innerHTML = '';
    }
  }

  if (!list.length) {
    const sugPlaces = (suggestions && suggestions.length)
      ? `<div class="gallery-empty-sug">对应规范地标：${suggestions.map((lm) => `<button type="button" class="btn-soft js-sug-place" data-place="${esc(lm.key)}">${esc(lm.name)}</button>`).join('')}</div>`
      : '';
    const sugYears = (altYears && altYears.length)
      ? `<div class="gallery-empty-sug">其他年份：${altYears.map((ay) => `<button type="button" class="btn-soft js-sug-year" data-q="${esc(ay.query)}">${ay.year}年（${ay.count}张）</button>`).join('')}</div>`
      : '';
    const msg = searchQuery
      ? `暂无精确匹配「${esc(searchQuery)}」的公开照片${galleryState.related.length ? '，下方第三层「附近或相关」已为你列出参考影像' : ''}。`
      : '暂时没有找到匹配照片。';
    grid.innerHTML = `<div class="gallery-empty-box"><p>${msg}</p>${sugPlaces}${sugYears}<div class="gallery-empty-contrib"><a class="gallery-contrib-link" href="https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp" target="_blank" rel="noopener">有相关老照片？欢迎盐外同学点此补图 / 投稿 →</a></div></div>`;
    grid.querySelectorAll('.js-sug-place').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.place;
        const lm = LANDMARKS.find((x) => x.key === key);
        if (lm) {
          openLandmarkGallery(lm, null, {
            backLabel: searchQuery ? '← 回到搜索' : '← 回到按地点',
            backTarget: searchQuery ? { type: 'search', query: searchQuery, viewMode: galleryState.viewMode, shown: galleryState.shown, scrollY: window.scrollY, originTarget: galleryState.backTarget } : { type: 'places' },
          });
        }
      });
    });
    grid.querySelectorAll('.js-sug-year').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nq = btn.dataset.q;
        if ($('#searchInput')) $('#searchInput').value = nq;
        runSmartSearch(nq, false);
      });
    });
    const emptyLink = grid.querySelector('.gallery-contrib-link');
    if (emptyLink) {
      emptyLink.addEventListener('click', (e) => {
        e.preventDefault();
        openSiteContribute({ preset: inferContributePreset($('#galleryTitle')?.textContent), tab: 'model' });
      });
    }
    moreBtn.style.display = 'none';
    return;
  }

  grid.innerHTML = '';
  if (viewMode === 'events') {
    for (const g of eventGroups) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'search-event-card';
      const thumbs = pickDistinctPhotos(g.photos, 3);
      card.innerHTML = `<div class="bento-collage cols-${thumbs.length}">${thumbs.map((p) => `<img loading="lazy" decoding="async" src="${esc(p.p)}" alt="">`).join('')}</div>
        <div class="bento-info"><div class="bt">${esc(g.title)}</div><div class="bm">${esc(g.date || '')}${g.cat ? ' · ' + esc(g.cat) : ''} · ${g.photos.length} 张</div></div>`;
      card.addEventListener('click', () => {
        const curScroll = window.scrollY || 0;
        openGallery(g.title, g.photos, `${g.date || ''}${g.cat ? ' · ' + g.cat : ''} · 共 ${g.photos.length} 张`, null, {
          backLabel: searchQuery ? `← 回到搜索「${searchQuery}」` : '← 返回相册',
          backTarget: searchQuery
            ? { type: 'search', query: searchQuery, viewMode: 'events', shown: galleryState.shown, scrollY: curScroll, originTarget: galleryState.backTarget }
            : (galleryState.yearAll ? { type: 'view', view: 'timeline' } : galleryState.backTarget),
          eventId: g.eventId,
          singleEvent: g.photos.length > 1,
        });
      });
      grid.appendChild(card);
    }
    moreBtn.style.display = 'none';
    return;
  }

  // 当存在三层结构且为多活动或地点浏览时，分段展示「已核实画面」与「活动或标题匹配」，并对同活动连续相似照折叠
  if (tiers && !singleEvent) {
    const verifiedList = tiers.verified || [];
    const eventList = tiers.eventMatched || [];
    const frag = document.createDocumentFragment();
    if (verifiedList.length) {
      frag.appendChild(makeTierHeadingEl('verified', '第一层 · 已核实画面', verifiedList.length, '经视觉核图确认画面主体或精确机位'));
      verifiedList.forEach((p, idx) => {
        frag.appendChild(photoCard(p, verifiedList, idx, { singleEvent: false, eager: idx < 6, hitMeta, showGovernanceMeta: true }));
      });
    }
    if (eventList.length) {
      frag.appendChild(makeTierHeadingEl('eventMatched', '第二层 · 活动或标题匹配', eventList.length, '标题、年份或活动主题匹配（连续相似连拍可一键展开）'));
      const sliceLimit = Math.max(36, galleryState.shown || 36);
      const visibleEventList = eventList.slice(0, sliceLimit);
      const collapsedStream = collapseSimilarActivityPhotos(visibleEventList, {
        threshold: 3,
        previewCount: 2,
        expandedKeys: galleryState.expandedActivities,
      });
      for (const item of collapsedStream) {
        if (item.type === 'photo') {
          frag.appendChild(photoCard(item.photo, eventList, item.idx, { singleEvent: false, eager: false, hitMeta, showGovernanceMeta: true }));
        } else if (item.type === 'cluster_toggle') {
          frag.appendChild(makeClusterToggleCard(item));
        }
      }
      galleryState.shown = visibleEventList.length;
      moreBtn.style.display = visibleEventList.length < eventList.length ? '' : 'none';
      moreBtn.textContent = `加载更多活动匹配（已载入 ${visibleEventList.length} / ${eventList.length} 张）`;
    } else {
      galleryState.shown = verifiedList.length;
      moreBtn.style.display = 'none';
    }
    grid.appendChild(frag);
    return;
  }

  const targetCount = Math.max(24, galleryState.shown || 24);
  galleryState.shown = 0;
  renderGalleryMore(targetCount);
}

function renderRelatedMore(batch = 24) {
  const sec = $('#galleryRelatedSection');
  const grid = $('#galleryRelatedGrid');
  const moreBtn = $('#galleryRelatedMore');
  if (!sec || !grid) return;
  const rel = galleryState.related || [];
  if (!rel.length) {
    sec.hidden = true;
    return;
  }
  sec.hidden = false;
  const badgeEl = sec.querySelector('.gallery-related-badge');
  if (badgeEl) badgeEl.textContent = `第三层 · 附近或相关（${rel.length} 张 · 非画面精确核实）`;
  if ($('#galleryRelatedReason')) $('#galleryRelatedReason').textContent = galleryState.relatedReason || '以下为附近地标、相近主题或相关年份的推荐照片，非画面精确核实';
  const end = Math.min(rel.length, galleryState.relatedShown + batch);
  for (let i = galleryState.relatedShown; i < end; i++) {
    grid.appendChild(photoCard(rel[i], rel, i, { singleEvent: false, hitMeta: galleryState.hitMeta, showGovernanceMeta: Boolean(galleryState.tiers) }));
  }
  galleryState.relatedShown = end;
  if (moreBtn) {
    moreBtn.hidden = end >= rel.length;
    moreBtn.textContent = `加载更多附近或相关（已显示 ${end} / ${rel.length}）`;
  }
}

function openGallery(title, list, meta, source = null, opts = {}) {
  const prevView = getActiveViewName();
  if (prevView !== 'gallery') saveCurrentViewScroll();
  if ($('#view-gallery').classList.contains('active') && !opts.keepBackToBook) backToBook = false;
  const isSingleEvent = Boolean(
    opts.singleEvent !== undefined
      ? opts.singleEvent
      : (list.length > 1 && list.every((p) => p.t === list[0].t && p.d === list[0].d))
  );
  $('#galleryTitle').textContent = title;
  const autoMeta = isSingleEvent && list[0]
    ? `${list[0].d}${list[0].c ? ' · ' + list[0].c : ''} · 共 ${list.length} 张`
    : (meta || `共 ${list.length} 张`);
  $('#galleryMeta').textContent = autoMeta;

  const backBtn = $('#galleryBack');
  if (backBtn) {
    backBtn.textContent = opts.backLabel || (lastView === 'timeline' ? '← 回到按年份' : lastView === 'places' ? '← 回到按地点' : '← 返回');
  }

  // 构建标准公开分享链接（严禁包含暗房/私人参数）
  const shareUrlObj = new URL(location.pathname, location.origin);
  let hasShare = false;
  if (opts.yearAll) {
    shareUrlObj.searchParams.set('year', String(opts.yearAll));
    shareUrlObj.searchParams.set('all', '1');
    hasShare = true;
  } else if (opts.eventId) {
    shareUrlObj.searchParams.set('event', opts.eventId);
    hasShare = true;
  } else if (opts.placeKey) {
    shareUrlObj.searchParams.set('place', opts.placeKey);
    hasShare = true;
  } else if (opts.searchQuery) {
    shareUrlObj.searchParams.set('q', opts.searchQuery);
    hasShare = true;
  }

  const shareBtn = $('#galleryShareBtn');
  const shareInp = $('#galleryShareInput');
  if (shareBtn) { shareBtn.hidden = !hasShare; shareBtn.textContent = '🔗 分享这组照片'; }
  if (shareInp) shareInp.hidden = true;
  const to3dBtn = $('#galleryTo3dBtn');
  if (to3dBtn) { to3dBtn.hidden = !opts.placeKey; to3dBtn.dataset.place = opts.placeKey || ''; }

  const eventGroups = opts.eventGroups || (!isSingleEvent && list.length > 1 ? groupPhotosByEvent(list) : []);
  const canGroup = !isSingleEvent && eventGroups.length > 1 && list.length >= 6;
  const initialMode = (canGroup && opts.viewMode === 'events') ? 'events' : 'photos';

  const modeSwitch = $('#galleryModeSwitch');
  if (modeSwitch) {
    modeSwitch.hidden = !canGroup;
    modeSwitch.querySelectorAll('button[data-gmode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.gmode === initialMode);
    });
  }

  const chipsEl = $('#galleryQueryChips');
  if (chipsEl) {
    const chips = opts.parsedChips || [];
    if (opts.searchQuery && (chips.length || list.length >= 0)) {
      const exactBadge = `<span class="gallery-q-chip is-count">准确命中 ${list.length} 张${eventGroups.length > 1 ? ` · ${eventGroups.length} 场活动` : ''}</span>`;
      const relBadge = (opts.related && opts.related.length)
        ? `<span class="gallery-q-chip">相关推荐 ${opts.related.length} 张</span>` : '';
      chipsEl.innerHTML = exactBadge + chips.map((c) => `<span class="gallery-q-chip">${esc(c)}</span>`).join('') + relBadge;
      chipsEl.hidden = false;
    } else {
      chipsEl.hidden = true;
      chipsEl.innerHTML = '';
    }
  }

  const defaultBackTarget = opts.backTarget || (
    lastView === 'timeline' ? { type: 'timeline', scrollY: viewScrollPos.timeline || 0, source }
    : lastView === 'places' ? { type: 'places', scrollY: viewScrollPos.places || 0, source }
    : { type: 'view', view: lastView || 'campus', scrollY: viewScrollPos[lastView] || 0, source }
  );

  galleryState = {
    list,
    shown: opts.initialShown || 24,
    source,
    singleEvent: isSingleEvent,
    backLabel: backBtn?.textContent || '← 返回',
    backTarget: defaultBackTarget,
    shareUrl: hasShare ? shareUrlObj.href : null,
    shareSearch: hasShare ? shareUrlObj.search : '',
    placeKey: opts.placeKey || null,
    searchQuery: opts.searchQuery || null,
    yearAll: opts.yearAll || null,
    eventId: opts.eventId || null,
    viewMode: initialMode,
    eventGroups,
    related: opts.related || [],
    relatedShown: 0,
    relatedReason: opts.relatedReason || '',
    parsedChips: opts.parsedChips || [],
    suggestions: opts.suggestions || [],
    altYears: opts.altYears || [],
    isFav: Boolean(opts.isFav),
    tiers: opts.tiers || null,
    hitMeta: opts.hitMeta || null,
    missingHint: opts.missingHint || '',
    expandedActivities: opts.expandedActivities instanceof Set
      ? new Set(opts.expandedActivities)
      : (Array.isArray(opts.expandedActivities) ? new Set(opts.expandedActivities) : new Set()),
    collapseSimilar: opts.collapseSimilar !== false,
  };

  renderGalleryView();
  const relGrid = $('#galleryRelatedGrid');
  if (relGrid) relGrid.innerHTML = '';
  renderRelatedMore(24);

  showView('gallery', null, {
    skipHistory: true,
    scrollY: typeof opts.restoreScrollY === 'number' ? opts.restoreScrollY : 0,
  });
  if ($('#favNavBtn')) $('#favNavBtn').classList.toggle('active', Boolean(opts.isFav));

  if (hasShare && !opts.fromPopstate && !isHandlingPopstate) {
    commitRouteUrl(
      shareUrlObj.search,
      {
        ywRoute: 'gallery',
        yearAll: opts.yearAll || null,
        eventId: opts.eventId || null,
        placeKey: opts.placeKey || null,
        searchQuery: opts.searchQuery || null,
      },
      opts.replaceHistory ? 'replace' : 'push'
    );
  } else if (opts.isFav && !opts.fromPopstate && !isHandlingPopstate) {
    commitRouteUrl(
      makeCleanRouteSearch({ view: 'favorites' }),
      { ywRoute: 'favorites' },
      opts.replaceHistory ? 'replace' : 'push'
    );
  }
}

if ($('#galleryModeSwitch')) {
  $('#galleryModeSwitch').addEventListener('click', (e) => {
    const btn = e.target?.closest?.('button[data-gmode]');
    if (!btn) return;
    const mode = btn.dataset.gmode;
    if (mode === galleryState.viewMode) return;
    galleryState.viewMode = mode;
    $('#galleryModeSwitch').querySelectorAll('button[data-gmode]').forEach((b) => b.classList.toggle('active', b === btn));
    renderGalleryView();
  });
}
if ($('#galleryRelatedMore')) {
  $('#galleryRelatedMore').addEventListener('click', () => renderRelatedMore(24));
}
if ($('#galleryShareBtn')) {
  $('#galleryShareBtn').addEventListener('click', async () => {
    if (!galleryState.shareUrl) return;
    try {
      await navigator.clipboard.writeText(galleryState.shareUrl);
      $('#galleryShareBtn').textContent = '✓ 已复制链接';
    } catch {
      const inp = $('#galleryShareInput');
      if (inp) { inp.value = galleryState.shareUrl; inp.hidden = false; inp.select(); }
      $('#galleryShareBtn').textContent = '请复制下方网址';
    }
  });
}
if ($('#galleryTo3dBtn')) {
  $('#galleryTo3dBtn').addEventListener('click', () => {
    const k = $('#galleryTo3dBtn').dataset.place;
    if (k) {
      const lm = getUnifiedLandmarkByKey(k);
      if (lm) {
        jumpTo3DWithPhotoState({
          cam: lm.camera[0],
          tgt: lm.camera[1],
          era: k === 'pool' || k === 'kinder' ? 'old' : null,
          label: lm.canonicalName,
        }, {
          fromView: 'gallery',
          fromLightbox: false,
          scrollY: window.scrollY || 0,
          prevSearch: location.search,
          triggerEl: $('#galleryTo3dBtn'),
          returnLabel: `← 返回「${lm.canonicalName}」照片`,
        });
        return;
      }
      visitPlace(k);
    }
  });
}
function renderGalleryMore(batch = 36) {
  const { list, singleEvent, tiers } = galleryState, grid = $('#galleryGrid');
  if (tiers && !singleEvent) {
    galleryState.shown = (galleryState.shown || 36) + (typeof batch === 'number' && batch > 0 ? batch : 36);
    renderGalleryView();
    return;
  }
  const step = typeof batch === 'number' && batch > 0 ? batch : 36;
  const end = Math.min(list.length, galleryState.shown + step);
  const frag = document.createDocumentFragment();
  for (let i = galleryState.shown; i < end; i++) {
    frag.appendChild(photoCard(list[i], list, i, { singleEvent, eager: i < 8, hitMeta: galleryState.hitMeta }));
  }
  grid.appendChild(frag);
  galleryState.shown = end;
  $('#galleryMore').style.display = end < list.length ? '' : 'none';
  $('#galleryMore').textContent = `加载更多（已显示 ${end} / ${list.length}）`;
}
$('#galleryMore').addEventListener('click', () => renderGalleryMore(36));
if (typeof IntersectionObserver !== 'undefined' && $('#galleryMore')) {
  const galleryMoreIO = new IntersectionObserver((entries) => {
    for (const ent of entries) {
      if (ent.isIntersecting && getActiveViewName() === 'gallery' && galleryState.viewMode === 'photos' && galleryState.shown < galleryState.list.length) {
        renderGalleryMore(24);
      }
    }
  }, { rootMargin: '320px 0px' });
  galleryMoreIO.observe($('#galleryMore'));
}

let lb = { list: [], idx: 0, zoom: 1, prevSearch: '', pushedHistory: false, fromExternalPhoto: false }, lightboxTrigger = null, lastLbSnapshot = null;
function setBackgroundInert(on) {
  ['header.site-header', 'main.page-main', 'footer.site-footer', '#drawer'].forEach((sel) => {
    const el = $(sel);
    if (el) {
      if ('inert' in el) el.inert = on;
      el.setAttribute('aria-hidden', String(on));
    }
  });
}
function setLbZoom(z) {
  lb.zoom = Math.max(1, Math.min(3.2, z));
  const img = $('#lbImg'), st = $('#lbStage');
  if (img) img.style.transform = lb.zoom > 1.01 ? `scale(${lb.zoom.toFixed(2)})` : '';
  if (st) st.classList.toggle('is-zoomed', lb.zoom > 1.01);
}
function preloadNeighborPhotos() {
  if (!lb.list.length) return;
  const deltas = lb.list.length > 2 ? [-1, 1, 2] : [-1, 1];
  for (const delta of deltas) {
    const np = lb.list[(lb.idx + delta + lb.list.length) % lb.list.length];
    if (np && np.p && !np.p.startsWith('blob:')) {
      const im = new Image(); im.decoding = 'async'; im.src = np.p;
    }
  }
}
if ($('#lbImg')) {
  $('#lbImg').addEventListener('error', () => {
    const p = lb.list[lb.idx];
    if (!p || !p.p || $('#lbImg').dataset.retriedSrc === p.p) return;
    $('#lbImg').dataset.retriedSrc = p.p;
    const meta = $('#lbMeta');
    if (meta && !meta.querySelector('.lb-retry-btn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-soft lb-retry-btn';
      btn.textContent = '图片加载失败，点此重试';
      btn.style.marginLeft = '8px';
      btn.addEventListener('click', () => {
        $('#lbImg').src = p.p + (p.p.includes('?') ? '&' : '?') + '_r=' + Date.now();
        btn.remove();
      });
      meta.appendChild(btn);
    }
  });
}
function isPublicPhoto(p) {
  return Boolean(p && p.p && !p.p.startsWith('blob:') && !p.p.includes('/alumni/'));
}
function openLightbox(list, idx, opts = {}) {
  lightboxTrigger = opts.triggerEl || document.activeElement;
  const prevSearch = opts.prevSearch !== undefined ? opts.prevSearch : location.search;
  const p = list[idx];
  const shouldPush = !opts.fromPopstate && !opts.fromExternalPhoto && !isHandlingPopstate && isPublicPhoto(p);
  lb = {
    list, idx, zoom: 1,
    prevSearch,
    pushedHistory: shouldPush,
    fromExternalPhoto: Boolean(opts.fromExternalPhoto),
  };
  updateLightbox();
  const lbEl = $('#lightbox');
  lbEl.classList.add('open');
  lbEl.setAttribute('aria-hidden', 'false');
  setBackgroundInert(true);
  campusAudio.setDucked(true);
  if (typeof window.__yanwaiSyncRenderLoop === 'function') window.__yanwaiSyncRenderLoop();
  $('#lbClose')?.focus({ preventScroll: true });
  if (shouldPush && p) {
    commitRouteUrl(
      makeCleanRouteSearch({ photo: p.p }),
      { ywRoute: 'lightbox', photo: p.p, prevSearch },
      'push'
    );
  }
}
function updateLightbox() {
  const p = lb.list[lb.idx];
  if (!p) return;
  setLbZoom(1);
  const lbImg = $('#lbImg');
  lbImg.decoding = 'async';
  lbImg.src = p.p;
  const info = getPhotoDisplayInfo(p, galleryState.hitMeta?.get?.(p.p));
  lbImg.alt = info?.displayTitle || p.t;
  $('#lbTitle').textContent = info?.hasAltTitle ? `${info.displayTitle}（原题：${info.originalTitle}）` : (info?.displayTitle || p.t);
  const evNote = formatPhotoEvidenceNote(p);
  const hitSuffix = info?.hitReason ? ` · ${info.hitReason}` : '';
  $('#lbMeta').textContent = `${evNote || `${p.d}${p.c ? ' · ' + p.c : ''}`}${hitSuffix} · ${lb.idx + 1}/${lb.list.length}`;
  $('#lbFav').textContent = favs.has(p.p) ? '♥ 已收藏' : '♡ 收藏';
  const shareBtn = $('#lbShare');
  if (shareBtn) {
    const isPrivate = !isPublicPhoto(p);
    shareBtn.hidden = isPrivate;
    shareBtn.textContent = '🔗 分享';
  }
  const go3dBtn = $('#lbGo3d');
  if (go3dBtn) {
    const target = isPublicPhoto(p) ? getPhoto3DTarget(p) : null;
    go3dBtn.hidden = !target || Boolean(window.__yanwaiWebglFailed);
    if (target) {
      go3dBtn.textContent = target.exact ? `📍 回到拍摄点 · ${target.label}` : `📍 去附近看看 · ${target.label}`;
    }
  }
  if ((lb.pushedHistory || lb.fromExternalPhoto) && isPublicPhoto(p) && !isHandlingPopstate && $('#lightbox')?.classList.contains('open')) {
    commitRouteUrl(makeCleanRouteSearch({ photo: p.p }), { ywRoute: 'lightbox', photo: p.p, prevSearch: lb.prevSearch }, 'replace');
  }
  preloadNeighborPhotos();
}
function closeLightbox(opts = {}) {
  const lbEl = $('#lightbox');
  if (!lbEl.classList.contains('open')) return;
  const wasPushed = lb.pushedHistory;
  const wasExternal = lb.fromExternalPhoto;
  const prevSearch = lb.prevSearch;
  lb.pushedHistory = false;
  lb.fromExternalPhoto = false;

  lbEl.classList.remove('open');
  lbEl.setAttribute('aria-hidden', 'true');
  setBackgroundInert(false);
  campusAudio.setDucked(false);
  if (typeof window.__yanwaiSyncRenderLoop === 'function') window.__yanwaiSyncRenderLoop();
  setLbZoom(1);

  if (!opts.fromPopstate && !opts.skipHistoryRestore) {
    if (wasPushed && history.state?.ywRoute === 'lightbox') {
      suppressNextPopCount += 1;
      try { history.back(); } catch { suppressNextPopCount = Math.max(0, suppressNextPopCount - 1); }
    } else if (wasExternal || new URLSearchParams(location.search).has('photo')) {
      const restoreSearch = (getActiveViewName() === 'gallery' && galleryState.shareSearch)
        ? galleryState.shareSearch
        : (prevSearch && !new URLSearchParams(prevSearch).has('photo') ? prevSearch : buildViewRouteSearch(getActiveViewName()));
      commitRouteUrl(restoreSearch, { ywRoute: getActiveViewName() }, 'replace');
    }
  }
  if (lightboxTrigger && lightboxTrigger.isConnected && !opts.skipFocus) {
    lightboxTrigger.focus({ preventScroll: true });
  }
}
$('#lbClose').addEventListener('click', () => closeLightbox());
$('#lbPrev').addEventListener('click', () => { lb.idx = (lb.idx - 1 + lb.list.length) % lb.list.length; updateLightbox(); });
$('#lbNext').addEventListener('click', () => { lb.idx = (lb.idx + 1) % lb.list.length; updateLightbox(); });
$('#lbFav').addEventListener('click', () => {
  const p = lb.list[lb.idx]; if (!p) return;
  favs.has(p.p) ? favs.delete(p.p) : favs.add(p.p);
  saveFavs(); updateLightbox();
});
if ($('#lbShare')) {
  $('#lbShare').addEventListener('click', async () => {
    const p = lb.list[lb.idx];
    if (!isPublicPhoto(p)) return;
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('photo', p.p);
    try {
      await navigator.clipboard.writeText(u.href);
      $('#lbShare').textContent = '✓ 已复制';
    } catch {
      prompt('复制这张照片的分享链接：', u.href);
    }
  });
}
function capturePhotoReturnState(extra = {}) {
  const fromView = extra.fromView || getActiveViewName();
  const snap = {
    id: `pr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromView,
    fromLightbox: Boolean(extra.fromLightbox),
    photoPath: extra.photoPath || null,
    photoList: extra.photoList || null,
    photoIdx: Number.isFinite(extra.photoIdx) ? extra.photoIdx : 0,
    triggerEl: extra.triggerEl || null,
    scrollY: typeof extra.scrollY === 'number' ? extra.scrollY : (window.scrollY || 0),
    prevSearch: extra.prevSearch !== undefined ? extra.prevSearch : location.search,
    searchQuery: galleryState.searchQuery,
    placeKey: galleryState.placeKey,
    eventId: galleryState.eventId,
    yearAll: galleryState.yearAll,
    viewMode: galleryState.viewMode,
    shown: galleryState.shown,
    expandedActivities: [...(galleryState.expandedActivities || [])],
    vanishedTopic: extra.vanishedTopic || vanishedActiveTopic || null,
    returnLabel: extra.returnLabel || '← 返回原照片',
  };
  photoReturnState = snap;
  lastLbSnapshot = snap.fromLightbox ? {
    list: snap.photoList,
    idx: snap.photoIdx,
    triggerEl: snap.triggerEl,
    fromView: snap.fromView,
    scrollY: snap.scrollY,
    prevSearch: snap.prevSearch,
    galleryShown: snap.shown,
  } : null;
  return snap;
}

function jumpTo3DWithPhotoState(target, stateOpts = {}) {
  const snap = capturePhotoReturnState(stateOpts);
  const runJump = () => {
    if (typeof window.__yanwaiJumpTo3DTarget === 'function') {
      window.__yanwaiJumpTo3DTarget(target, true);
    }
    const retBtn = $('#returnToPhotoBtn');
    if (retBtn) {
      retBtn.textContent = snap.returnLabel || '← 返回原照片';
      retBtn.hidden = false;
    }
    if (!isHandlingPopstate) {
      commitRouteUrl('', { ywRoute: 'campus_from_photo', returnId: snap.id }, 'push');
    }
  };
  if (typeof window.__yanwaiJumpTo3DTarget === 'function') {
    runJump();
  } else if (typeof window.__yanwaiRequestCampus3D === 'function') {
    showView('campus', null, { skipHistory: true });
    window.__yanwaiRequestCampus3D().then(() => runJump());
  }
}

function restorePhotoReturnState(snap, opts = {}) {
  if (!snap) return false;
  const fromPop = Boolean(opts.fromPopstate);
  const retBtn = $('#returnToPhotoBtn');
  if (retBtn) {
    retBtn.hidden = true;
    retBtn.textContent = '← 返回原照片';
  }
  if (snap.fromView === 'gallery') {
    if (snap.searchQuery && galleryState.searchQuery !== snap.searchQuery) {
      if ($('#searchInput')) $('#searchInput').value = snap.searchQuery;
      runSmartSearch(snap.searchQuery, true, {
        restoreMode: snap.viewMode || 'photos',
        restoreShown: snap.shown || 36,
        restoreScrollY: snap.scrollY || 0,
        expandedActivities: snap.expandedActivities || [],
      });
    } else if (snap.placeKey && galleryState.placeKey !== snap.placeKey) {
      const lm = getUnifiedLandmarkByKey(snap.placeKey);
      if (lm) {
        openLandmarkGallery(lm, null, {
          fromPopstate: true,
          restoreScrollY: snap.scrollY || 0,
          initialShown: snap.shown || 36,
          expandedActivities: snap.expandedActivities || [],
        });
      }
    } else {
      if (Array.isArray(snap.expandedActivities) && snap.expandedActivities.length) {
        galleryState.expandedActivities = new Set(snap.expandedActivities);
        renderGalleryView();
      }
      showView('gallery', null, { scrollY: snap.scrollY || 0, skipHistory: true });
    }
    if (!fromPop && snap.prevSearch !== undefined) {
      commitRouteUrl(snap.prevSearch, { ywRoute: 'gallery', searchQuery: snap.searchQuery, placeKey: snap.placeKey }, 'replace');
    }
  } else if (snap.fromView === 'vanished') {
    vanishedActiveTopic = snap.vanishedTopic || null;
    showView('vanished', null, { scrollY: snap.scrollY || 0, skipHistory: true });
    if (!fromPop && snap.prevSearch !== undefined) {
      commitRouteUrl(snap.prevSearch, { ywRoute: 'view', view: 'vanished' }, 'replace');
    }
  } else if (snap.fromView && snap.fromView !== 'campus') {
    showView(snap.fromView, null, { scrollY: snap.scrollY || 0, skipHistory: true });
    if (!fromPop && snap.prevSearch !== undefined) {
      commitRouteUrl(snap.prevSearch, { ywRoute: snap.fromView }, 'replace');
    }
  }

  // 定位并还原焦点卡片
  const focusCard = snap.photoPath
    ? document.querySelector(`.photo-card[data-photo-path="${CSS.escape(snap.photoPath)}"]`)
    : (snap.triggerEl?.isConnected ? snap.triggerEl : null);

  if (snap.fromLightbox && snap.photoList?.length) {
    openLightbox(snap.photoList, snap.photoIdx || 0, {
      triggerEl: focusCard || snap.triggerEl,
      prevSearch: snap.prevSearch || galleryState.shareSearch || buildViewRouteSearch(snap.fromView),
      fromPopstate: fromPop,
    });
  } else if (focusCard) {
    focusCard.focus({ preventScroll: true });
  }
  return true;
}

if ($('#lbGo3d')) {
  $('#lbGo3d').addEventListener('click', () => {
    const p = lb.list[lb.idx];
    const target = getPhoto3DTarget(p);
    if (!target) return;
    const fromView = getActiveViewName();
    const savedScroll = window.scrollY || 0;
    const savedSearch = lb.prevSearch || galleryState.shareSearch || buildViewRouteSearch(fromView);
    const savedList = lb.list;
    const savedIdx = lb.idx;
    const savedTrigger = lightboxTrigger;
    closeLightbox({ skipHistoryRestore: true, skipFocus: true });
    jumpTo3DWithPhotoState(target, {
      fromView,
      fromLightbox: true,
      photoPath: p.p,
      photoList: savedList,
      photoIdx: savedIdx,
      triggerEl: savedTrigger,
      scrollY: savedScroll,
      prevSearch: savedSearch,
      returnLabel: '← 返回原照片',
    });
  });
}
if ($('#returnToPhotoBtn')) {
  $('#returnToPhotoBtn').addEventListener('click', () => {
    const retBtn = $('#returnToPhotoBtn');
    retBtn.hidden = true;
    retBtn.textContent = '← 返回原照片';
    if (schoolbookReturnSnapshot) {
      const snap = schoolbookReturnSnapshot;
      schoolbookReturnSnapshot = null;
      ensurePersonalYearbook().then((ctrl) => {
        ctrl.openSchoolbook(snap.profile, { restoreScrollY: snap.scrollY || 0, fromPopstate: false, replaceHistory: false });
      });
      return;
    }
    if (photoReturnState) {
      const snap = photoReturnState;
      photoReturnState = null;
      lastLbSnapshot = null;
      if (history.state?.ywRoute === 'campus_from_photo') {
        suppressNextPopCount += 1;
        try { history.back(); } catch { suppressNextPopCount = Math.max(0, suppressNextPopCount - 1); }
      }
      restorePhotoReturnState(snap, { fromPopstate: false });
      return;
    }
    if (lastLbSnapshot) {
      const snap = lastLbSnapshot;
      lastLbSnapshot = null;
      if (snap.fromView && snap.fromView !== 'campus') {
        showView(snap.fromView, null, { scrollY: snap.scrollY || 0, skipHistory: true });
        if (snap.prevSearch !== undefined) {
          commitRouteUrl(snap.prevSearch, { ywRoute: snap.fromView }, 'replace');
        }
      }
      openLightbox(snap.list, snap.idx, { triggerEl: snap.triggerEl, prevSearch: snap.prevSearch });
    }
  });
}
if ($('#lbStage')) {
  const st = $('#lbStage');
  st.addEventListener('wheel', (e) => {
    if (!$('#lightbox').classList.contains('open')) return;
    e.preventDefault();
    setLbZoom(lb.zoom + (e.deltaY < 0 ? 0.35 : -0.35));
  }, { passive: false });
  st.addEventListener('dblclick', () => setLbZoom(lb.zoom > 1.2 ? 1 : 2.1));
  let touchX = 0;
  st.addEventListener('touchstart', (e) => { if (e.touches.length === 1) touchX = e.touches[0].clientX; }, { passive: true });
  st.addEventListener('touchend', (e) => {
    if (!touchX || lb.zoom > 1.1 || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = 0;
    if (Math.abs(dx) > 48) {
      if (dx > 0) $('#lbPrev').click();
      else $('#lbNext').click();
    }
  }, { passive: true });
}
$('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });
document.addEventListener('keydown', (e) => {
  const lbEl = $('#lightbox');
  if (!lbEl.classList.contains('open')) return;
  if (e.key === 'Tab') {
    const focusables = [...lbEl.querySelectorAll('button:not([hidden]):not([disabled]), [tabindex]:not([tabindex="-1"])')];
    if (focusables.length) {
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    return;
  }
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
  if (e.key === 'ArrowLeft') $('#lbPrev').click();
  if (e.key === 'ArrowRight') $('#lbNext').click();
}, true);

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
  const extras = PHOTOS.filter((p) => p.f);
  const early = PHOTOS.filter((p) => p.y && p.y <= 2013);
  const years = [...new Set(main.map((p) => p.y).filter(Boolean))].sort((a, b) => (timelineAsc ? a - b : b - a));
  if (!years.length) return;
  const minY = Math.min(...years), maxY = Math.max(...years);
  $('#timelineMeta').textContent = `共收录 ${PHOTOS.length.toLocaleString()} 张校园记忆 · 活动照片 ${main.length.toLocaleString()} 张（${minY}–${maxY}）· 其他校园影像 ${extras.length} 张`;
  $('#orderToggle').textContent = timelineAsc ? `正序 ${minY}→${maxY}` : `倒序 ${maxY}→${minY}`;
  const chips = $('#yearChips'); chips.innerHTML = '';
  years.forEach((y) => {
    const b = document.createElement('button'); b.textContent = y;
    b.addEventListener('click', () => {
      const year = document.getElementById('year-' + y);
      year?.scrollIntoView({ block: 'start', behavior: 'instant' });
      year?.querySelector('button')?.focus({ preventScroll: true });
    });
    chips.appendChild(b);
  });
  const body = $('#timelineBody'); body.innerHTML = '';
  const extraBar = document.createElement('div');
  extraBar.className = 'timeline-extras';
  const btnExtras = document.createElement('button');
  btnExtras.type = 'button'; btnExtras.className = 'btn-soft';
  btnExtras.textContent = `📷 浏览其他校园影像（${extras.length} 张）`;
  btnExtras.addEventListener('click', () => openGallery('其他校园影像与地标收录', extras, `地标与专题收录 · 共 ${extras.length} 张`, btnExtras, { backLabel: '← 回到按年份' }));
  extraBar.appendChild(btnExtras);
  if (early.length) {
    const btnEarly = document.createElement('button');
    btnEarly.type = 'button'; btnEarly.className = 'btn-soft';
    btnEarly.textContent = `🕰 早期历史影像 2002–2013（${early.length} 张）`;
    btnEarly.addEventListener('click', () => openGallery('早期历史影像（2002–2013）', early, `早期建校与旧貌记录 · 共 ${early.length} 张`, btnEarly, { backLabel: '← 回到按年份' }));
    extraBar.appendChild(btnEarly);
  }
  const btnVanished = document.createElement('button');
  btnVanished.type = 'button'; btnVanished.className = 'btn-soft';
  btnVanished.textContent = '消失的盐外（专题）→';
  btnVanished.addEventListener('click', () => { vanishedBuilt = false; vanishedActiveTopic = null; showView('vanished'); });
  extraBar.appendChild(btnVanished);
  body.appendChild(extraBar);

  // v91：2002–2013 早期记忆定向补图卡（实盘统计：2002年2张，2003–2013共11学年空白；离线审核流不直发未审图）
  const earlyCard = document.createElement('section');
  earlyCard.className = 'early-appeal-card timeline-early-appeal';
  earlyCard.setAttribute('aria-label', '2002至2013早期记忆定向征集');
  earlyCard.innerHTML = `
    <div class="early-appeal-head">
      <span class="early-appeal-badge">2002–2013 早期记忆定向征集</span>
      <strong>2002 年仅存 ${early.length} 张 · 2003–2013 年共 11 个学年暂缺校园老照</strong>
    </div>
    <p>如果你还留着 2002–2013 年的红瓦老校门、露天老泳池、彩钢板房小卖部、美乐幼儿园、旧校刊、老饭卡或军训运动会旧照，欢迎一起补全盐外最早的十年。</p>
    <div class="early-appeal-acts">
      <button type="button" class="btn-soft js-tl-early-contrib">补充 2002–2013 老照片（审核后入库）</button>
      <button type="button" class="btn-soft js-tl-seek-poster">📣 生成微信群寻图海报</button>
      <a class="btn-soft" href="https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp" target="_blank" rel="noopener">直连腾讯文档收集表 →</a>
      <button type="button" class="btn-soft js-tl-open-vanished">看看「消失的盐外」专题 →</button>
    </div>
  `;
  earlyCard.querySelector('.js-tl-early-contrib')?.addEventListener('click', () => {
    openSiteContribute({ tab: 'photo', preset: '2002–2013早期盐外老照片' });
  });
  earlyCard.querySelector('.js-tl-seek-poster')?.addEventListener('click', () => {
    openSiteSeekPoster({ coverId: 'gate', qrTargetId: 'form' });
  });
  earlyCard.querySelector('.js-tl-open-vanished')?.addEventListener('click', () => {
    vanishedBuilt = false; vanishedActiveTopic = null; showView('vanished');
  });
  body.appendChild(earlyCard);

  let yearIdx = 0;
  for (const y of years) {
    const inYear = main.filter((p) => p.y === y);
    const events = new Map();
    for (const p of inYear) {
      const k = p.a + '|' + p.d;
      if (!events.has(k)) events.set(k, []);
      events.get(k).push(p);
    }
    const allEvs = [...events.values()].sort((a, b) => (timelineAsc ? a[0].d.localeCompare(b[0].d) : b[0].d.localeCompare(a[0].d)));
    const top = [...events.values()].filter((e) => e.length >= 3)
      .sort((a, b) => b.length - a.length).slice(0, 12)
      .sort((a, b) => (timelineAsc ? a[0].d.localeCompare(b[0].d) : b[0].d.localeCompare(a[0].d)));
    const sec = document.createElement('div'); sec.className = 'year-block'; sec.id = 'year-' + y;
    sec.innerHTML = `<h3>${y} 年</h3><p class="ymeta">${inYear.length} 张活动照片 · 共 ${events.size} 场活动（下方为精选 ${top.length} 场）</p>`;
    const back = document.createElement('button');
    back.className = 'year-back';
    back.textContent = '↑ 选年份';
    back.addEventListener('click', () => {
      chips.scrollIntoView({ block: 'center', behavior: 'instant' });
      chips.children[years.indexOf(y)]?.focus({ preventScroll: true });
    });
    sec.prepend(back);

    const toolsRow = document.createElement('div');
    toolsRow.className = 'year-tools-row';
    const months = [...new Set(inYear.map((p) => (p.d || '').slice(5, 7)).filter((m) => /^\d{2}$/.test(m)))].sort();
    const dirWrap = document.createElement('div');
    dirWrap.className = 'year-dir-list';
    dirWrap.hidden = true;
    const renderDir = (monthFilter = null) => {
      dirWrap.innerHTML = '';
      const filtered = monthFilter ? allEvs.filter((ev) => (ev[0].d || '').slice(5, 7) === monthFilter) : allEvs;
      filtered.forEach((ev) => {
        const it = document.createElement('button');
        it.type = 'button'; it.className = 'year-dir-item';
        it.innerHTML = `<span>${esc(ev[0].t)}</span><small>${esc(ev[0].d)} · ${ev.length}张</small>`;
        it.addEventListener('click', () => {
          const curY = window.scrollY || 0;
          openGallery(ev[0].t, ev, `${ev[0].d} · 共 ${ev.length} 张`, it, {
            backLabel: `← 回到 ${y} 年`,
            backTarget: { type: 'timeline', scrollToYear: y, scrollY: curY, hasSavedScroll: true, source: it },
            eventId: `${ev[0].a}|${ev[0].d}`,
            singleEvent: ev.length > 1,
          });
        });
        dirWrap.appendChild(it);
      });
    };
    const toggleDirBtn = document.createElement('button');
    toggleDirBtn.type = 'button'; toggleDirBtn.className = 'year-month-chip';
    toggleDirBtn.textContent = `展开全年 ${allEvs.length} 场活动目录 ▾`;
    toggleDirBtn.addEventListener('click', () => {
      const show = dirWrap.hidden;
      dirWrap.hidden = !show;
      toggleDirBtn.classList.toggle('active', show);
      toggleDirBtn.textContent = show ? `收起全部 ${allEvs.length} 场目录 ▴` : `展开全年 ${allEvs.length} 场活动目录 ▾`;
      timelineExpandedState.set(y, { open: show, month: null });
      if (show && !dirWrap.childElementCount) renderDir(null);
    });
    toolsRow.appendChild(toggleDirBtn);
    const monthBtns = new Map();
    months.forEach((mo) => {
      const mb = document.createElement('button');
      mb.type = 'button'; mb.className = 'year-month-chip';
      mb.textContent = `${Number(mo)}月`;
      mb.addEventListener('click', () => {
        dirWrap.hidden = false;
        toggleDirBtn.classList.add('active');
        toggleDirBtn.textContent = `收起 ${Number(mo)}月 活动目录 ▴`;
        toolsRow.querySelectorAll('.year-month-chip').forEach((c) => { if (c !== toggleDirBtn) c.classList.remove('active'); });
        mb.classList.add('active');
        timelineExpandedState.set(y, { open: true, month: mo });
        renderDir(mo);
      });
      monthBtns.set(mo, mb);
      toolsRow.appendChild(mb);
    });
    // 恢复此前保存的展开与月份筛选状态
    const savedYrSt = timelineExpandedState.get(y);
    if (savedYrSt?.open) {
      dirWrap.hidden = false;
      toggleDirBtn.classList.add('active');
      if (savedYrSt.month && monthBtns.has(savedYrSt.month)) {
        monthBtns.get(savedYrSt.month).classList.add('active');
        toggleDirBtn.textContent = `收起 ${Number(savedYrSt.month)}月 活动目录 ▴`;
        renderDir(savedYrSt.month);
      } else {
        toggleDirBtn.textContent = `收起全部 ${allEvs.length} 场目录 ▴`;
        renderDir(null);
      }
    }
    sec.appendChild(toolsRow);

    const grid = document.createElement('div'); grid.className = 'bento';
    for (const ev of top) {
      const card = document.createElement('button'); card.className = 'bento-card';
      const thumbs = pickDistinctPhotos(ev, 3);
      const eagerYear = yearIdx < 2;
      card.innerHTML = `<div class="bento-collage cols-${thumbs.length}">${thumbs.map((p) => eagerYear
        ? `<img loading="lazy" decoding="async" src="${esc(p.p)}" alt="">`
        : `<img loading="lazy" decoding="async" data-lazy-src="${esc(p.p)}" alt="">`).join('')}</div>
        <div class="bento-info"><div class="bt">${esc(ev[0].t)}</div><div class="bm">${esc(ev[0].d)} · ${ev.length} 张</div></div>`;
      card.addEventListener('click', () => {
        const curY = window.scrollY || 0;
        openGallery(ev[0].t, ev, `${ev[0].d} · 共 ${ev.length} 张`, card, {
          backLabel: `← 回到 ${y} 年`,
          backTarget: { type: 'timeline', scrollToYear: y, scrollY: curY, hasSavedScroll: true, source: card },
          eventId: `${ev[0].a}|${ev[0].d}`,
          singleEvent: ev.length > 1,
        });
      });
      grid.appendChild(card);
    }
    const allCard = document.createElement('button'); allCard.className = 'bento-card';
    const yearThumbs = pickDistinctPhotos(inYear, 3);
    const eagerYearAll = yearIdx < 2;
    allCard.innerHTML = `<div class="bento-collage cols-${yearThumbs.length}">${yearThumbs.map((p) => eagerYearAll
      ? `<img loading="lazy" decoding="async" src="${esc(p.p)}" alt="">`
      : `<img loading="lazy" decoding="async" data-lazy-src="${esc(p.p)}" alt="">`).join('')}</div>
      <div class="bento-info"><div class="bt">${y} 年全部照片</div><div class="bm">共 ${inYear.length} 张</div></div>`;
    allCard.addEventListener('click', () => {
      const curY = window.scrollY || 0;
      openGallery(`${y} 年全部照片`, inYear, `${y} 年全部活动照片 · 共 ${inYear.length} 张`, allCard, {
        backLabel: `← 回到 ${y} 年`,
        backTarget: { type: 'timeline', scrollToYear: y, scrollY: curY, hasSavedScroll: true, source: allCard },
        yearAll: y,
        singleEvent: false,
      });
    });
    grid.appendChild(allCard);
    sec.appendChild(grid);
    sec.appendChild(dirWrap);
    body.appendChild(sec);
    yearIdx += 1;
  }
  hydrateTimelineLazyImages(body);
}
let _timelineImgIO = null;
function hydrateYearBlockImages(sec) {
  if (!sec) return;
  sec.querySelectorAll('img[data-lazy-src]').forEach((img) => {
    img.src = img.dataset.lazySrc;
    img.removeAttribute('data-lazy-src');
  });
}
function hydrateTimelineLazyImages(root) {
  if (_timelineImgIO) _timelineImgIO.disconnect();
  if (typeof IntersectionObserver === 'undefined') {
    hydrateYearBlockImages(root);
    return;
  }
  _timelineImgIO = new IntersectionObserver((entries) => {
    for (const ent of entries) {
      if (ent.isIntersecting) {
        hydrateYearBlockImages(ent.target);
        _timelineImgIO.unobserve(ent.target);
      }
    }
  }, { rootMargin: '420px 0px' });
  root.querySelectorAll('.year-block').forEach((sec) => _timelineImgIO.observe(sec));
}
$('#orderToggle').addEventListener('click', () => { timelineAsc = !timelineAsc; buildTimeline(); });

function photosForLandmark(key) {
  return getPhotosForUnifiedLandmark(PHOTOS, key);
}
async function visitPlace(key) {
  showView('campus');
  const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
  if (ok && typeof window.__yanwaiVisit3DPlace === 'function') {
    window.__yanwaiVisit3DPlace(key);
  }
}

function openLandmarkGallery(lm, source = null, opts = {}) {
  if (!lm) return;
  const layered = getLandmarkPhotosLayered(PHOTOS, lm.key);
  const exactList = [...layered.tiers.verified, ...layered.tiers.eventMatched];
  const metaTxt = `${lm.desc} · 已核实画面 ${layered.tiers.verified.length} 张 · 活动匹配 ${layered.tiers.eventMatched.length} 张${layered.tiers.nearby.length ? ` · 附近或相关 ${layered.tiers.nearby.length} 张` : ''}`;
  openGallery(lm.name, exactList, metaTxt, source, {
    backLabel: opts.backLabel || '← 回到按地点',
    backTarget: opts.backTarget || { type: 'places', scrollY: window.scrollY || 0, source },
    placeKey: lm.key,
    singleEvent: false,
    tiers: layered.tiers,
    hitMeta: layered.hitMeta,
    eventGroups: layered.eventGroups,
    related: layered.tiers.nearby,
    relatedReason: `以下为「${lm.name}」周边相邻地标或未逐张核图的活动相关影像（非画面精确核实）`,
    missingHint: lm.missingHint || '',
    fromPopstate: Boolean(opts.fromPopstate),
    restoreScrollY: opts.restoreScrollY,
    initialShown: opts.initialShown || 36,
    expandedActivities: opts.expandedActivities,
  });
}

function buildPlaces() {
  const grid = $('#placeGrid'); grid.innerHTML = '';
  for (const info of LANDMARKS) {
    const layered = getLandmarkPhotosLayered(PHOTOS, info.key);
    const list = layered.all;
    const verifiedCnt = layered.tiers.verified.length;
    const group = document.createElement('article');
    group.className = 'place-entry';
    const card = document.createElement('button'); card.className = 'place-card';
    const countLabel = list.length
      ? `${verifiedCnt ? `已核 ${verifiedCnt} · ` : ''}共 ${list.length} 张`
      : '待校友补图';
    const eraTag = info.era === 'old' ? '昔日 · ' : (info.era === 'new' ? '今日 · ' : '');
    const coverSrc = getUnifiedLandmarkCover(info, list);
    card.innerHTML = `${coverSrc ? `<img loading="lazy" decoding="async" src="${esc(coverSrc)}" alt="">` : ''}
      <span class="place-info"><span class="pn2">${esc(info.name)}</span>
      <span class="pm">${esc(eraTag + info.desc)}</span></span>
      <span class="place-count">${countLabel}</span>`;
    card.addEventListener('click', () => {
      const curY = window.scrollY || 0;
      openLandmarkGallery(info, card, {
        backLabel: '← 回到按地点',
        backTarget: { type: 'places', scrollY: curY, source: card },
      });
    });
    const visit = document.createElement('button');
    visit.className = 'visit-place';
    visit.textContent = info.key === 'pool' ? '看昔日泳池 →' : '去 3D 校园 →';
    visit.setAttribute('aria-label', `去 3D 校园看${info.name}`);
    visit.addEventListener('click', () => visitPlace(info.key));
    group.append(card, visit);
    grid.appendChild(group);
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
async function runSmartSearch(rawQ, fromPopstate = false, opts = {}) {
  const q = String(rawQ || '').trim();
  if (!q) return;
  const fromView = getActiveViewName();
  const originTarget = opts.originTarget || (
    fromView === 'gallery' && galleryState.backTarget ? galleryState.backTarget
    : { type: 'view', view: fromView === 'gallery' ? lastView : fromView, scrollY: viewScrollPos[fromView] || 0 }
  );
  if (!photosLoaded) {
    openGallery(`搜索「${q}」`, [], '正在载入照片索引，请稍候…', null, { backLabel: '← 返回', backTarget: originTarget });
    const ok = await ensurePhotosLoaded().catch(() => false);
    if (!ok) {
      if ($('#galleryMeta')) {
        $('#galleryMeta').innerHTML = `照片索引加载失败（${esc(photosLoadError || '网络异常')}） <button type="button" class="btn-soft js-retry-index" data-retry-search="${esc(q)}">重新加载</button>`;
      }
      return;
    }
  }
  const res = searchPhotosSmart(PHOTOS, q);
  const vCnt = res.tiers?.verified?.length || 0;
  const eCnt = res.tiers?.eventMatched?.length || 0;
  const metaTxt = res.exact.length
    ? `准确命中 ${res.exact.length} 张（已核实画面 ${vCnt} · 活动/标题匹配 ${eCnt}）${res.eventGroups.length > 1 ? ` · 共 ${res.eventGroups.length} 场活动` : ''}${res.related.length ? ` · 附近或相关 ${res.related.length} 张` : ''}`
    : (res.related.length ? `暂无准确结果 · 下方「附近或相关」提供 ${res.related.length} 张参考` : '暂无准确匹配照片');
  const canonicalMissing = res.parsed?.canonicalLandmark?.missingHint || '';
  openGallery(`搜索「${q}」`, res.exact, metaTxt, null, {
    backLabel: originTarget?.view === 'timeline' ? '← 回到按年份' : (originTarget?.view === 'places' ? '← 回到按地点' : '← 返回'),
    backTarget: originTarget,
    searchQuery: q,
    suggestions: res.suggestions,
    altYears: res.altYears,
    parsedChips: res.parsed?.chips || [],
    eventGroups: res.eventGroups,
    related: res.related,
    relatedReason: res.relatedReason,
    tiers: res.tiers,
    hitMeta: res.hitMeta,
    missingHint: res.exact.length === 0 ? canonicalMissing : '',
    viewMode: opts.restoreMode || 'photos',
    initialShown: opts.restoreShown || 36,
    restoreScrollY: opts.restoreScrollY,
    expandedActivities: opts.expandedActivities,
    singleEvent: false,
    fromPopstate,
  });
}
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#searchInput');
  const q = inp ? inp.value.trim() : '';
  if (!q) return;
  // 手机输入法点击搜索后自动收起软键盘与搜索抽屉
  if (inp) inp.blur();
  document.body.classList.remove('mobile-search-open');
  const mSearchBtn = $('#mobileSearchBtn');
  if (mSearchBtn) mSearchBtn.setAttribute('aria-expanded', 'false');
  syncResponsiveHeaderAndSearch(getActiveViewName());
  runSmartSearch(q, false);
});

{
  const earlyQ = new URLSearchParams(location.search);
  const v = earlyQ.get('view');
  if (earlyQ.get('compare')) {
    showView('history', null, { skipHistory: true, scrollToId: 'thenNowSection' });
    ensureCompareViewer().then((ctrl) => { if (ctrl) ctrl.applyFromUrlParams(earlyQ); });
  } else if (v && ['campus', 'timeline', 'places', 'history', 'alumni', 'my', 'schoolbook', 'vanished'].includes(v)) {
    if (v === 'vanished') vanishedActiveTopic = earlyQ.get('topic') || null;
    showView(v, null, { skipHistory: true });
  } else if (earlyQ.get('album')) {
    showView('alumni', null, { skipHistory: true });
  }
}

function applyPhotoDeepLinks(fromPopstate = false) {
  if (!photosLoaded) return;
  const q = new URLSearchParams(location.search);
  const photoPath = q.get('photo');
  const eventId = q.get('event');
  const placeKey = q.get('place');
  const searchQ = q.get('q');
  const viewParam = q.get('view');
  const yrParam = Number(q.get('year'));
  const isYearAll = q.get('all') === '1' && Number.isFinite(yrParam) && yrParam >= 2002 && yrParam <= 2030;

  if (book?.open && !(yrParam && !isYearAll)) {
    book.close();
  }

  if (viewParam === 'schoolbook') {
    const profile = {
      stage: q.get('stage') || 'middle',
      from: q.get('from') || '2013-09',
      to: q.get('to') || '2016-06',
    };
    ensurePersonalYearbook().then((ctrl) => {
      ctrl.openSchoolbook(profile, { fromPopstate: true, restoreScrollY: fromPopstate ? (viewScrollPos.schoolbook || 0) : 0 });
    });
    return;
  }

  if (viewParam === 'vanished') {
    vanishedBuilt = true;
    vanishedActiveTopic = q.get('topic') || null;
    showView('vanished', null, { skipHistory: true, scrollY: fromPopstate ? (viewScrollPos.vanished || 0) : 0 });
    buildVanishedTopicView(vanishedActiveTopic);
    return;
  }

  if (viewParam === 'favorites') {
    openGallery('我的收藏', PHOTOS.filter((p) => favs.has(p.p)), '收藏保存在当前设备浏览器中', null, {
      backLabel: '← 回到 3D 校园',
      backTarget: { type: 'view', view: 'campus' },
      isFav: true,
      singleEvent: false,
      fromPopstate: true,
    });
  } else if (isYearAll) {
    const list = PHOTOS.filter((p) => !p.f && p.y === yrParam);
    if (list.length) {
      if (bookYear) bookYear.value = String(yrParam);
      openGallery(`${yrParam} 年的盐外`, list, `${yrParam} 年全部活动照片 · 共 ${list.length} 张`, null, {
        backLabel: `← 回到 ${yrParam} 年回忆册`,
        backTarget: { type: 'book', year: yrParam, page: 0, returnView: 'campus' },
        yearAll: yrParam,
        singleEvent: false,
        fromPopstate: true,
      });
    }
  } else if (searchQ) {
    if ($('#searchInput')) $('#searchInput').value = searchQ;
    runSmartSearch(searchQ, true, { originTarget: { type: 'view', view: 'campus' } });
  } else if (placeKey) {
    const lm = LANDMARKS.find((x) => x.key === placeKey);
    if (lm) {
      openLandmarkGallery(lm, null, {
        backLabel: '← 回到按地点',
        backTarget: { type: 'places' },
        fromPopstate: true,
      });
    }
  } else if (eventId) {
    const [aid, dt] = eventId.split('|');
    const ev = PHOTOS.filter((p) => String(p.a) === aid && (!dt || p.d === dt));
    if (ev.length) {
      const evYear = ev[0].y || null;
      openGallery(ev[0].t, ev, `${ev[0].d} · 共 ${ev.length} 张`, null, {
        backLabel: evYear ? `← 回到 ${evYear} 年` : '← 回到按年份',
        backTarget: evYear
          ? { type: 'timeline', scrollToYear: evYear, hasSavedScroll: false }
          : { type: 'timeline' },
        eventId,
        singleEvent: ev.length > 1,
        fromPopstate: true,
      });
    }
  } else if (yrParam && !q.has('album') && !q.has('moment') && !q.has('view') && !photoPath) {
    const years = [...new Set(PHOTOS.filter((p) => !p.f && p.y).map((p) => p.y))];
    if (years.includes(yrParam)) {
      if (getActiveViewName() === 'gallery') showView('campus', null, { skipHistory: true });
      bookYear.value = String(yrParam);
      pickBookYear(Number(q.get('page')));
      showBook({ skipHistory: true });
    }
  }

  if (photoPath && !photoPath.includes('/alumni/')) {
    const target = PHOTOS.find((p) => p.p === photoPath);
    if (target) {
      const sameEv = PHOTOS.filter((p) => p.a && p.a === target.a && p.d === target.d);
      const list = sameEv.length > 1 ? sameEv : [target];
      const idx = Math.max(0, list.findIndex((p) => p.p === photoPath));
      if (!eventId && !isYearAll && sameEv.length > 1 && getActiveViewName() !== 'gallery') {
        const evYear = target.y || null;
        openGallery(target.t, sameEv, `${target.d} · 共 ${sameEv.length} 张`, null, {
          backLabel: evYear ? `← 回到 ${evYear} 年` : '← 回到按年份',
          backTarget: evYear
            ? { type: 'timeline', scrollToYear: evYear, hasSavedScroll: false }
            : { type: 'timeline' },
          eventId: `${target.a}|${target.d}`,
          singleEvent: true,
          fromPopstate: true,
        });
      }
      openLightbox(list, idx, { fromPopstate: true, fromExternalPhoto: !fromPopstate, prevSearch: galleryState.shareSearch || '' });
    }
  }
}

window.addEventListener('popstate', () => {
  if (suppressNextPopCount > 0) {
    suppressNextPopCount -= 1;
    return;
  }
  isHandlingPopstate = true;
  try {
    const q = new URLSearchParams(location.search);
    const hasPhoto = Boolean(q.get('photo'));
    const wasLbOpen = Boolean($('#lightbox')?.classList.contains('open'));
    if (wasLbOpen && !hasPhoto) {
      closeLightbox({ fromPopstate: true });
      // 如果退回的就是当前已在显示的收藏列表，无需重绘直接保留滚动位置
      if (q.get('view') === 'favorites' && getActiveViewName() === 'gallery' && galleryState.isFav) {
        return;
      }
      if (getActiveViewName() === 'gallery' && galleryState.shareSearch === location.search) {
        return;
      }
    }
    // v91：如果当前正在 3D 校园且存在无损返回快照，浏览器后退回到带照片/筛选/滚动位置的原状态
    if (getActiveViewName() === 'campus' && photoReturnState && history.state?.ywRoute !== 'campus_from_photo') {
      const snap = photoReturnState;
      photoReturnState = null;
      lastLbSnapshot = null;
      restorePhotoReturnState(snap, { fromPopstate: true });
      return;
    }
    if (q.get('compare')) {
      showView('history', null, { skipHistory: true, scrollToId: 'thenNowSection' });
      ensureCompareViewer().then((ctrl) => { if (ctrl) ctrl.applyFromUrlParams(q); });
    } else if (q.get('view') === 'schoolbook' || q.get('view') === 'vanished' || q.get('view') === 'favorites' || q.get('event') || q.get('place') || q.get('q') || q.get('photo') || (q.get('year') && q.get('all') === '1')) {
      applyPhotoDeepLinks(true);
    } else if (q.get('year') && !q.get('view') && !q.get('album') && !q.get('moment')) {
      if (getActiveViewName() === 'gallery') showView('campus', null, { skipHistory: true });
      if (photosLoaded && bookYear) {
        bookYear.value = q.get('year');
        pickBookYear(Number(q.get('page')));
        showBook({ skipHistory: true });
      }
    } else {
      if (book?.open) book.close();
      const v = q.get('view');
      if (v && ['campus', 'timeline', 'places', 'history', 'alumni', 'my'].includes(v)) {
        showView(v, null, { skipHistory: true, scrollY: viewScrollPos[v] || 0 });
      } else if (q.get('album')) {
        showView('alumni', null, { skipHistory: true });
      } else {
        showView('campus', null, { skipHistory: true, scrollY: viewScrollPos.campus || 0 });
      }
    }
  } finally {
    isHandlingPopstate = false;
  }
});

function shouldLoadPhotosImmediately() {
  const q = new URLSearchParams(location.search);
  const v = q.get('view');
  if (v && ['timeline', 'places', 'history', 'my', 'favorites', 'schoolbook', 'vanished'].includes(v)) return true;
  if (q.get('year') || q.get('event') || q.get('photo') || q.get('place') || q.get('q') || q.get('compare')) return true;
  return false;
}

function renderIndexLoadingOrError(viewName) {
  const errHtml = photosLoadError
    ? `照片索引加载失败（${esc(photosLoadError)}） <button type="button" class="btn-soft js-retry-index">重新加载索引</button>`
    : '正在按需载入 8,374 张校园照片索引…';
  if (viewName === 'timeline' && $('#timelineMeta')) $('#timelineMeta').innerHTML = errHtml;
  if (viewName === 'places' && $('#placeGrid') && !placesBuilt) {
    $('#placeGrid').innerHTML = `<div class="empty index-status-box">${errHtml}</div>`;
  }
  if (viewName === 'vanished' && $('#vanishedRoot') && !vanishedBuilt) {
    $('#vanishedRoot').innerHTML = `<div class="empty index-status-box">${errHtml}</div>`;
  }
}

function publishPhotoGovernanceHandle() {
  window.__yanwaiPhotoGovernance = {
    version: 'v94',
    photosCount: PHOTOS.length,
    loaded: photosLoaded,
    liteReady: Boolean(photoLiteMeta),
    curatedReady: isPhotoCuratedReady(),
    curatedStats: getCuratedStats(),
    yearDiffAudit: getYearDiffAudit(),
    landmarks: UNIFIED_LANDMARKS,
    resolveCanonicalLandmark,
    ensureLoaded: (opts) => ensurePhotosLoaded(opts),
    search: (q) => searchPhotosSmart(PHOTOS, q),
    getLandmarkLayered: (k) => getLandmarkPhotosLayered(PHOTOS, k),
    getDisplayInfo: (path, hitInfo) => {
      const p = PHOTOS.find((x) => x.p === path);
      return p ? getPhotoDisplayInfo(p, hitInfo) : null;
    },
    getReturnState: () => photoReturnState ? { ...photoReturnState, triggerEl: undefined, photoList: undefined } : null,
    getGalleryState: () => ({
      searchQuery: galleryState.searchQuery,
      placeKey: galleryState.placeKey,
      viewMode: galleryState.viewMode,
      shown: galleryState.shown,
      expandedActivities: [...(galleryState.expandedActivities || [])],
    }),
  };
}
publishPhotoGovernanceHandle();

async function ensurePhotosLoaded(opts = {}) {
  if (photosLoaded && !opts.forceRetry) return true;
  if (photosLoadPromise && !opts.forceRetry) return photosLoadPromise;
  photosLoadError = null;
  photosLoadPromise = Promise.all([
    fetch('data.json?v=83').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }),
    loadPhotoMeta('photo-meta.json?v=97', 'photo-curated-v91.json?v=91'),
  ]).then(([data]) => {
    if (!data || !Array.isArray(data.photos)) throw new Error('索引格式异常');
    PHOTOS = data.photos.map((a) => ({ p: a[0], d: a[1], t: a[2], y: a[3], c: a[4], l: a[5], a: a[6], f: a[7] }));
    photosLoaded = true;
    photosLoadError = null;
    timelineBuilt = false; placesBuilt = false; historyBuilt = false; vanishedBuilt = false;
    publishPhotoGovernanceHandle();
    ensureViewBuilt(getActiveViewName() || lastView);
    initYearbook();
    if ($('#stationPhotos')) $('#stationPhotos').disabled = false;
    applyPhotoDeepLinks(false);
    return true;
  }).catch((err) => {
    photosLoadError = err?.message || '网络异常';
    photosLoadPromise = null;
    const activeV = getActiveViewName();
    renderIndexLoadingOrError(activeV);
    if ($('#timelineMeta')) {
      $('#timelineMeta').innerHTML = `照片索引加载失败（${esc(photosLoadError)}） <button type="button" class="btn-soft js-retry-index">重新加载索引</button>`;
    }
    return false;
  });
  return photosLoadPromise;
}

document.addEventListener('click', (e) => {
  const retryBtn = e.target?.closest?.('.js-retry-index');
  if (!retryBtn) return;
  const searchQ = retryBtn.dataset.retrySearch;
  retryBtn.disabled = true;
  retryBtn.textContent = '正在重新加载…';
  ensurePhotosLoaded({ forceRetry: true }).then((ok) => {
    if (ok && searchQ) runSmartSearch(searchQ, false);
    else if (ok && book?.open) { pickBookYear(); }
  });
});

if (shouldLoadPhotosImmediately()) {
  ensurePhotosLoaded();
} else {
  // 首屏 3D 校园先加载 353 B 轻量摘要索引，待进入相册/搜索或页面空闲 6.5s 后再异步载入完整索引与详细标注
  fetch('photo-index-lite.json?v=93')
    .then((r) => (r.ok ? r.json() : null))
    .then((lite) => {
      if (!lite) return;
      photoLiteMeta = lite;
      initYearbookFromLite(lite);
      if ($('#stationPhotos')) $('#stationPhotos').disabled = false;
      publishPhotoGovernanceHandle();
    })
    .catch(() => {
      if ($('#openBook')) $('#openBook').disabled = false;
    });

  // 页面静置空闲 6.5s 后在空闲帧静默预热完整索引（避开 4.5s 首屏体量采样窗口，不抢占首屏渲染）
  setTimeout(() => {
    if (photosLoaded || photosLoadPromise) return;
    const startBg = () => {
      if (!photosLoaded && !photosLoadPromise && document.visibilityState === 'visible') {
        ensurePhotosLoaded().catch(() => {});
      }
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(startBg, { timeout: 2500 });
    else startBg();
  }, 6500);
}

// 聚焦搜索框即提前启动照片索引加载
$('#searchInput')?.addEventListener('focus', () => {
  if (!photosLoaded) ensurePhotosLoaded().catch(() => {});
});

/* ============================================================================
   2. 1:1 卫星实测 & 老照微雕级成都盐外 3D 校园（含 WebGL 失败优雅隔离降级！）
   ============================================================================ */
const IS_MOBILE = /iPhone|iPad|iPod|Android|Mobile|MicroMessenger/i.test(navigator.userAgent) || (window.innerWidth <= 760);
const canvas = $('#gl');
const pinsLayer = $('#pinsLayer');
function showWebglFallbackUI(err) {
  window.__yanwaiWebglFailed = true;
  const loadEl = $('#loading');
  if (loadEl) loadEl.style.display = 'none';
  const st = $('#stage');
  if (!st || st.querySelector('.webgl-fallback-card')) return;
  const card = document.createElement('div');
  card.className = 'webgl-fallback-card';
  card.innerHTML = `<img src="og-cover.jpg" alt="成都盐外校园实拍封面">
    <h3>当前设备暂时无法加载 3D 校园</h3>
    <p>你的浏览器或显卡暂未启用 WebGL，但站内全部 8,374 张老照片、按年份、按地点、校史今昔和同学回忆均可正常浏览。</p>
    <div class="webgl-fallback-acts">
      <button type="button" class="primary" id="fbGoPhotos">先看校园照片</button>
      <button type="button" id="fbGoHistory">查看校史</button>
      <button type="button" id="fbRetry3d">重新尝试</button>
    </div>`;
  st.appendChild(card);
  card.querySelector('#fbGoPhotos')?.addEventListener('click', () => showView('places'));
  card.querySelector('#fbGoHistory')?.addEventListener('click', () => showView('history'));
  card.querySelector('#fbRetry3d')?.addEventListener('click', () => location.reload());
  const routeParam = new URLSearchParams(location.search).get('route');
  if (routeParam) {
    import('./js/memory-route-ui.js?v=92').then(({ renderRouteTextFallback }) => {
      renderRouteTextFallback(card, routeParam);
    }).catch(() => {});
  }
  console.warn('WebGL 降级模式启动：', err?.message || err);
}


/* ---------- [18] 页脚补图建校与独立免责声明弹窗绑定（独立于 3D，WebGL 失败同样完整可用！） ---------- */
{
  const dModal = $('#disclaimerModal');
  const dClose = $('#disclaimerCloseBtn');
  const setDisclaimerOpen = (open) => {
    if (!dModal) return;
    dModal.classList.toggle('open', Boolean(open));
    dModal.setAttribute('aria-hidden', String(!open));
  };
  window.__yanwaiSetDisclaimer = setDisclaimerOpen;
  if ($('#footerDisclaimerBtn')) $('#footerDisclaimerBtn').addEventListener('click', () => setDisclaimerOpen(true));
  document.querySelectorAll('.js-open-disclaimer').forEach((b) => b.addEventListener('click', () => setDisclaimerOpen(true)));
  if (dClose) dClose.addEventListener('click', () => setDisclaimerOpen(false));
  if (dModal) dModal.addEventListener('click', (e) => { if (e.target === dModal) setDisclaimerOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dModal?.classList.contains('open')) setDisclaimerOpen(false); });
  if ($('#footerContributeBtn')) $('#footerContributeBtn').addEventListener('click', () => openSiteContribute({ tab: 'model' }));
  if ($('#footerCorrectionBtn')) $('#footerCorrectionBtn').addEventListener('click', () => openSiteContribute({ correction: true, tab: 'model' }));

  // v83：声音与校园空间声景控制浮层（独立开关、三轨音量、全部静音锁定）
  {
    const toggleBtn = $('#audioPanelToggle');
    const panel = $('#audioControlPanel');
    const closeBtn = $('#audioPanelClose');
    const ambBtn = $('#audioAmbientToggle');
    const bgmSlider = $('#audioBgmVol');
    const ambSlider = $('#audioAmbientVol');
    const sfxSlider = $('#audioSfxVol');
    const bgmTxt = $('#audioBgmVolTxt');
    const ambTxt = $('#audioAmbientVolTxt');
    const sfxTxt = $('#audioSfxVolTxt');
    const zoneEl = $('#audioZoneStatus');
    const allMuteBtn = $('#audioAllMuteBtn');
    const trackListEl = $('#audioTrackList');

    const FALLBACK_BGM_TITLES = [
      '水边的阿狄丽娜',
      '起风了',
      '梦中的婚礼',
      '献给爱丽丝',
      '把回忆拼好给你',
    ];

    function renderAudioTrackList() {
      if (!trackListEl) return;
      const ctl = window.__yanwaiBgmControl;
      const tracks = ctl?.getTracks ? ctl.getTracks() : FALLBACK_BGM_TITLES.map((title, idx) => ({ idx, title }));
      const curIdx = ctl?.getCurrentIndex ? ctl.getCurrentIndex() : 0;
      const isPlaying = ctl?.isPlaying ? ctl.isPlaying() : false;
      trackListEl.innerHTML = tracks.map((tr, i) => {
        const active = i === curIdx;
        const cls = `audio-track-item${active ? ' active' : ''}${active && isPlaying ? ' playing' : ''}`;
        return `<button type="button" class="${cls}" role="option" aria-selected="${active ? 'true' : 'false'}" data-track-idx="${i}">
          <span class="atk-num">${i + 1}</span>
          <span class="atk-title">${esc(tr.title)}</span>
          <span class="atk-ind" aria-hidden="true">${active && isPlaying ? '<i></i><i></i><i></i>' : (active ? '当前' : '点播')}</span>
        </button>`;
      }).join('');
      trackListEl.querySelectorAll('[data-track-idx]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const idx = Number(btn.dataset.trackIdx || 0);
          window.__yanwaiBgmControl?.selectTrack?.(idx);
          setTimeout(syncAudioPanelUI, 60);
        });
      });
    }

    function syncAudioPanelUI() {
      const st = campusAudio.getState();
      renderAudioTrackList();
      if (ambBtn) {
        ambBtn.textContent = st.ambientEnabled ? '开' : '关（默认）';
        ambBtn.classList.toggle('active', st.ambientEnabled);
        ambBtn.setAttribute('aria-pressed', String(st.ambientEnabled));
      }
      if (bgmSlider) bgmSlider.value = String(Math.round(st.bgmVol * 100));
      if (ambSlider) ambSlider.value = String(Math.round(st.ambientVol * 100));
      if (sfxSlider) sfxSlider.value = String(Math.round(st.sfxVol * 100));
      if (bgmTxt) bgmTxt.textContent = `${Math.round(st.bgmVol * 100)}%`;
      if (ambTxt) ambTxt.textContent = `${Math.round(st.ambientVol * 100)}%`;
      if (sfxTxt) sfxTxt.textContent = `${Math.round(st.sfxVol * 100)}%`;
      if (allMuteBtn) {
        allMuteBtn.classList.toggle('muted', st.allMuted);
        allMuteBtn.setAttribute('aria-pressed', String(st.allMuted));
        allMuteBtn.textContent = st.allMuted ? '🔇 已全部静音（已锁定）' : '🔇 全部静音';
      }
      if (zoneEl) {
        if (st.indoorId) {
          zoneEl.textContent = `室内声景：${st.atmosphereLabel || st.currentZoneName}（室外低通衰减）`;
        } else {
          zoneEl.textContent = `当前声景：${st.atmosphereLabel || st.currentZoneName || '校园'}`;
        }
      }
      const bMute = $('#bgmMute');
      if (bMute) {
        bMute.classList.toggle('muted', st.allMuted);
        const icon = st.allMuted
          ? '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="m16 9 5 6m0-6-5 6"/></svg>'
          : '<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
        bMute.innerHTML = st.allMuted
          ? `${icon}<span class="bgm-mute-txt">已静音</span>`
          : `${icon}<span class="bgm-mute-txt">静音</span>`;
      }
    }
    window.__yanwaiSyncAudioUI = syncAudioPanelUI;

    if (toggleBtn && panel) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        toggleBtn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) syncAudioPanelUI();
      });
      closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !panel.hidden) {
          closeBtn.click();
          toggleBtn.focus();
        }
      });
      document.addEventListener('pointerdown', (e) => {
        if (!panel.hidden && !panel.contains(e.target) && !toggleBtn.contains(e.target)) {
          panel.hidden = true;
          toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
    ambBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = campusAudio.getState().ambientEnabled;
      campusAudio.setAmbientEnabled(!cur);
      syncAudioPanelUI();
    });
    bgmSlider?.addEventListener('input', () => { campusAudio.setBgmVolume(Number(bgmSlider.value) / 100); syncAudioPanelUI(); });
    ambSlider?.addEventListener('input', () => { campusAudio.setAmbientVolume(Number(ambSlider.value) / 100); syncAudioPanelUI(); });
    sfxSlider?.addEventListener('input', () => { campusAudio.setSfxVolume(Number(sfxSlider.value) / 100); syncAudioPanelUI(); });
    allMuteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = campusAudio.getState().allMuted;
      campusAudio.setAllMuted(!cur);
      syncAudioPanelUI();
    });
    syncAudioPanelUI();
  }
}



/* ============================================================================
   2. 3D 校园按需动态加载状态机（v78：纯相册入口零下载 Three.js 与 3D 引擎）
   ============================================================================ */
let campus3dState = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
let campus3dPromise = null;
let campus3dLoadCount = 0;
let campus3dApi = null;

function updateLoadingOverlay(mode, stageText = '') {
  const ld = $('#loading');
  if (!ld) return;
  const stEl = $('#loadingStageText');
  const errActs = $('#loadingErrorActs');
  if (mode === 'hide') {
    ld.style.display = 'none';
    return;
  }
  ld.style.display = 'flex';
  ld.classList.toggle('is-error', mode === 'error');
  if (stEl && stageText) stEl.textContent = stageText;
  if (errActs) errActs.hidden = mode !== 'error';
}

function shouldSkipInitial3D() {
  const q = new URLSearchParams(location.search);
  // 显式指定 3D 场景/路线/漫步/机位参数时立即初始化 3D
  if (q.get('route') || q.get('moment') || q.get('walk') === '1' || q.get('cam') || q.get('tour') === '1' || q.get('view') === 'campus') {
    return false;
  }
  // v82 今昔对照直链：若仅对照实拍（或进入校史今昔页默认纯实拍对照），严格跳过 3D 冷启；需 3D 帧时再由 compare-viewer 按需初始化
  if (q.get('compare')) {
    return true;
  }
  const v = q.get('view');
  if (v && ['timeline', 'places', 'history', 'alumni', 'my', 'favorites', 'schoolbook', 'vanished'].includes(v)) return true;
  if (q.get('year') || q.get('event') || q.get('photo') || q.get('place') || q.get('q') || q.get('album')) return true;
  return false;
}

async function ensureCampusInitialized(opts = {}) {
  if (campus3dState === 'ready') {
    if (typeof window.__yanwaiSyncRenderLoop === 'function') window.__yanwaiSyncRenderLoop();
    return true;
  }
  if (window.__yanwaiWebglFailed) {
    campus3dState = 'failed';
    return false;
  }
  if (campus3dPromise) return campus3dPromise;

  campus3dState = 'loading';
  updateLoadingOverlay('loading', '正在载入三维校园引擎…');

  campus3dPromise = (async () => {
    try {
      const mod = await import('./js/campus-3d.js?v=98');
      updateLoadingOverlay('loading', '正在唤醒建筑、林荫道与校园光影…');
      campus3dLoadCount += 1;
      campus3dApi = mod.mountCampus3D({
        $, esc,
        getPhotos: () => PHOTOS,
        ensurePhotosLoaded,
        IS_MOBILE, canvas, pinsLayer, book,
        campusAudio, openDrawer, openLightbox, openSiteContribute,
        showView, showWebglFallbackUI,
        setResizeCampus3D: (fn) => { resizeCampus3D = fn; },
        isInitialCampusEntry: Boolean(opts.isInitialCampusEntry),
        onReady: () => {
          campus3dState = 'ready';
          if (mobileSceneSheet) mobileSceneSheet.applyPrefsToCampus();
        },
      });
      if (window.__yanwaiWebglFailed) {
        campus3dState = 'failed';
        return false;
      }
      campus3dState = 'ready';
      return true;
    } catch (err) {
      console.error('3D 校园按需加载失败：', err);
      campus3dState = 'failed';
      updateLoadingOverlay('error', '3D 校园暂时未能加载，请检查网络或切换先看老照片');
      return false;
    } finally {
      if (campus3dState !== 'ready') campus3dPromise = null;
    }
  })();

  return campus3dPromise;
}

window.__yanwaiRequestCampus3D = () => ensureCampusInitialized({ isInitialCampusEntry: false });
window.__yanwaiCampus3D = {
  ensure: ensureCampusInitialized,
  getState: () => ({
    state: campus3dState,
    loadCount: campus3dLoadCount,
    rendererCount: window.__yanwaiRendererCount || 0,
    loop: window.__yanwaiDebug?.getRenderLoopState?.() || { rafRunning: false, loopRunning: false, rendererCount: 0 },
  }),
};

// 加载失败时的重试与直达老照片入口
if ($('#loadingRetryBtn')) {
  $('#loadingRetryBtn').addEventListener('click', () => {
    window.__yanwaiWebglFailed = false;
    campus3dState = 'idle';
    campus3dPromise = null;
    ensureCampusInitialized({ isInitialCampusEntry: false });
  });
}
if ($('#loadingPhotosBtn')) {
  $('#loadingPhotosBtn').addEventListener('click', () => showView('places'));
}

// 手机端场景设置抽屉（状态双向联动与偏好记忆）
const mobileSceneSheet = initMobileSceneSheet({
  ensureCampus: () => ensureCampusInitialized({ isInitialCampusEntry: false }),
  onOpenBook: () => {
    if (!yearPhotos.length && photosLoaded) pickBookYear();
    showBook();
  },
});
window.__yanwaiMobileSceneSheet = mobileSceneSheet;

// v89 首访「我的在校时光」轻量欢迎卡（直链进站自动免打扰，跳过后记入 localStorage）
const welcomeCtrl = initWelcomeCard({
  ensureCampusInitialized: () => ensureCampusInitialized({ isInitialCampusEntry: false }),
  openPersonalSchoolbook: async (prof) => {
    const ctrl = await ensurePersonalYearbook();
    ctrl.openSchoolbook(prof, { fromPopstate: false });
  },
  onProfileUpdated: () => {
    renderMyHubView();
  },
});
window.__yanwaiWelcome = welcomeCtrl;
renderMyHubView();

// 导航栏「领明信片」与 3D 模式按钮在 3D 尚未初始化时先按需加载
if ($('#postcardNavBtn')) {
  $('#postcardNavBtn').addEventListener('click', async () => {
    if (campus3dState !== 'ready') {
      const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
      if (ok && typeof window.__yanwaiOpenPostcard === 'function') window.__yanwaiOpenPostcard(false);
    }
  });
}
['#btnModeTour', '#btnModeWalk', '#btnModeOverview', '#eraOld', '#eraNew', '#danmuTopToggle'].forEach((sel) => {
  const el = $(sel);
  if (!el) return;
  el.addEventListener('click', async () => {
    if (campus3dState === 'idle') {
      const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
      if (ok) el.click();
    }
  }, { once: false });
});

// 首页默认直接初始化 3D；纯相册/搜索/年份/地标/暗房直链保持 idle 零下载 3D 资源
if (!shouldSkipInitial3D()) {
  ensureCampusInitialized({ isInitialCampusEntry: true });
} else {
  updateLoadingOverlay('hide');
}
