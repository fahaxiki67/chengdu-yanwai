// 成都盐外 · 首访「我的在校时光」轻量暖纸欢迎卡（v89）
// 原则：纯本地存储（localStorage），零个人信息收集与上报；分享直链进站不弹出打扰；可一键「随便逛逛」跳过。

const WELCOME_STATE_KEY = 'yanwai_welcome_v89';
const PROFILE_STORAGE_KEY = 'yanwai_schoolbook_profile_v1';

const WELCOME_STAGES = [
  { id: 'primary', label: '小学', years: 6 },
  { id: 'middle', label: '初中', years: 3 },
  { id: 'high', label: '高中', years: 3 },
  { id: 'primary_middle', label: '小学至初中', years: 9 },
  { id: 'middle_high', label: '初中至高中', years: 6 },
  { id: 'primary_high', label: '十二年一贯', years: 12 },
];

const DIRECT_LINK_PARAMS = ['view', 'year', 'place', 'compare', 'route', 'moment', 'event', 'photo', 'q', 'album', 'walk', 'cam', 'tour', 'pause'];

export function isDirectShareEntry(search = location.search) {
  const sp = new URLSearchParams(search || '');
  return DIRECT_LINK_PARAMS.some((k) => sp.has(k));
}

export function getSavedWelcomeState() {
  try {
    const raw = localStorage.getItem(WELCOME_STATE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : null;
  } catch {
    return null;
  }
}

export function getSavedSchoolProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (obj && obj.from && obj.to) return obj;
  } catch {}
  return null;
}

export function saveSchoolProfileAndWelcome(profile, status = 'completed') {
  const nowYear = new Date().getFullYear();
  try {
    if (profile && profile.from && profile.to) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
        stage: profile.stage || 'middle',
        mode: 'enroll',
        anchorYear: Number(profile.enrollYear || String(profile.from).slice(0, 4)) || 2013,
        from: profile.from,
        to: profile.to,
      }));
    }
    localStorage.setItem(WELCOME_STATE_KEY, JSON.stringify({
      status,
      enrollYear: profile?.enrollYear || null,
      stage: profile?.stage || null,
      savedAt: nowYear,
    }));
  } catch {}
}

export function formatYearsAgoGreeting(enrollYear, nowYear = new Date().getFullYear()) {
  const y = Number(enrollYear);
  if (!Number.isFinite(y) || y < 2002) {
    return '好久不见，盐外人。欢迎回到机场路土桥段 76 号。';
  }
  const diff = nowYear - y;
  if (diff <= 0) {
    return `${y} 年第一次走进机场路土桥段 76 号，欢迎成为新的盐外人。`;
  }
  return `${y} 年第一次走进这里…如今已过去 ${diff} 年。`;
}

export function computeCampusEraForYear(enrollYear, endYear) {
  const sy = Number(enrollYear) || 2013;
  const ey = Number(endYear) || (sy + 3);
  if (sy >= 2021) {
    return {
      eraOld: false,
      gate: 'arch',
      spot: 'gate',
      eraNote: '为你切换至「今日盐外」樱花牌坊与下沉式图书馆。',
    };
  }
  if (sy <= 2018 && ey <= 2020) {
    return {
      eraOld: true,
      gate: 'old',
      spot: 'gate',
      eraNote: '为你切换至「昔日盐外」红瓦老校门与露天六泳道老泳池。',
    };
  }
  if (sy <= 2020 && ey >= 2021) {
    return {
      eraOld: true,
      gate: sy >= 2019 ? 'arch' : 'old',
      spot: 'gate',
      eraNote: '你在校时光横跨两个年代，先从当年校门开启，随时可切「今日」对照。',
    };
  }
  return {
    eraOld: true,
    gate: 'arch',
    spot: 'gate',
    eraNote: '为你切换至「昔日盐外」露天老泳池与牌坊校门共存时期。',
  };
}

export function buildProfileFromWelcome(enrollYear, stageId) {
  const st = WELCOME_STAGES.find((s) => s.id === stageId) || WELCOME_STAGES[1];
  const sy = Math.max(2002, Math.min(2026, Number(enrollYear) || 2013));
  const ey = Math.min(2028, sy + st.years);
  return {
    stage: st.id,
    stageLabel: st.label,
    mode: 'enroll',
    anchorYear: sy,
    enrollYear: sy,
    endYear: ey,
    from: `${sy}-09`,
    to: `${ey}-06`,
  };
}

export function initWelcomeCard(deps = {}) {
  const {
    ensureCampusInitialized,
    openPersonalSchoolbook,
    onProfileUpdated,
  } = deps;

  const wrap = document.getElementById('welcomeOverlay');
  const stageHost = document.getElementById('welcomeStageGrid');
  const yearSel = document.getElementById('welcomeEnrollYear');
  const previewEl = document.getElementById('welcomePreviewLine');
  const eraHintEl = document.getElementById('welcomeEraHint');
  const goCampusBtn = document.getElementById('welcomeGoCampusBtn');
  const goBookBtn = document.getElementById('welcomeGoBookBtn');
  const skipBtn = document.getElementById('welcomeSkipBtn');
  const closeBtn = document.getElementById('welcomeCloseBtn');
  const echoToast = document.getElementById('welcomeEchoToast');
  const echoText = document.getElementById('welcomeEchoText');
  const echoBookBtn = document.getElementById('welcomeEchoBookBtn');
  const echoCloseBtn = document.getElementById('welcomeEchoCloseBtn');

  if (!wrap || !stageHost || !yearSel) {
    return {
      open: () => {},
      close: () => {},
      shouldShowOnLoad: () => false,
      getState: () => ({ visible: false, saved: getSavedWelcomeState() }),
    };
  }

  const savedProfile = getSavedSchoolProfile();
  let selectedStage = savedProfile?.stage && WELCOME_STAGES.some((s) => s.id === savedProfile.stage)
    ? savedProfile.stage
    : 'middle';
  let selectedYear = Number(savedProfile?.anchorYear || String(savedProfile?.from || '').slice(0, 4)) || 2014;
  if (!Number.isFinite(selectedYear) || selectedYear < 2002 || selectedYear > 2026) selectedYear = 2014;
  let echoTimer = null;

  // 渲染年份选项（2002–2026，倒序方便多数校友快速选到，同时支持完整范围）
  const yOpts = [];
  for (let y = 2026; y >= 2002; y--) {
    yOpts.push(`<option value="${y}"${y === selectedYear ? ' selected' : ''}>${y} 年入学</option>`);
  }
  yearSel.innerHTML = yOpts.join('');

  // 渲染学段选项
  stageHost.innerHTML = WELCOME_STAGES.map((st) => (
    `<button type="button" class="wc-stage-chip${st.id === selectedStage ? ' active' : ''}" data-wc-stage="${st.id}" aria-pressed="${st.id === selectedStage}">${st.label}</button>`
  )).join('');

  function syncPreview() {
    const prof = buildProfileFromWelcome(selectedYear, selectedStage);
    const eraInfo = computeCampusEraForYear(prof.enrollYear, prof.endYear);
    if (previewEl) previewEl.textContent = formatYearsAgoGreeting(prof.enrollYear);
    if (eraHintEl) eraHintEl.textContent = `${prof.stageLabel}（${prof.enrollYear}—${prof.endYear}）· ${eraInfo.eraNote}`;
    stageHost.querySelectorAll('.wc-stage-chip').forEach((b) => {
      const on = b.dataset.wcStage === selectedStage;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (yearSel.value !== String(selectedYear)) yearSel.value = String(selectedYear);
  }

  function showEchoToast(prof) {
    if (!echoToast || !echoText) return;
    echoText.textContent = formatYearsAgoGreeting(prof.enrollYear);
    echoToast.hidden = false;
    clearTimeout(echoTimer);
    echoTimer = setTimeout(() => {
      if (echoToast) echoToast.hidden = true;
    }, 9000);
  }

  function open() {
    syncPreview();
    wrap.hidden = false;
    document.body.classList.add('welcome-card-open');
    requestAnimationFrame(() => wrap.classList.add('open'));
  }

  function close(markSkipped = false) {
    if (markSkipped) {
      const prev = getSavedWelcomeState();
      if (!prev || prev.status !== 'completed') {
        saveSchoolProfileAndWelcome(null, 'skipped');
      }
    }
    wrap.classList.remove('open');
    document.body.classList.remove('welcome-card-open');
    wrap.hidden = true;
  }

  stageHost.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('.wc-stage-chip');
    if (!btn) return;
    selectedStage = btn.dataset.wcStage || 'middle';
    syncPreview();
  });

  yearSel.addEventListener('change', () => {
    selectedYear = Number(yearSel.value) || 2014;
    syncPreview();
  });

  goCampusBtn?.addEventListener('click', async () => {
    const prof = buildProfileFromWelcome(selectedYear, selectedStage);
    const eraInfo = computeCampusEraForYear(prof.enrollYear, prof.endYear);
    saveSchoolProfileAndWelcome(prof, 'completed');
    close(false);
    if (typeof onProfileUpdated === 'function') onProfileUpdated(prof);
    showEchoToast(prof);
    if (typeof ensureCampusInitialized === 'function') {
      const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
      if (ok && window.__yanwaiDebug?.setEra) {
        window.__yanwaiDebug.setEra(eraInfo.eraOld, { gate: eraInfo.gate });
      }
    }
  });

  goBookBtn?.addEventListener('click', async () => {
    const prof = buildProfileFromWelcome(selectedYear, selectedStage);
    saveSchoolProfileAndWelcome(prof, 'completed');
    close(false);
    if (typeof onProfileUpdated === 'function') onProfileUpdated(prof);
    if (typeof openPersonalSchoolbook === 'function') {
      await openPersonalSchoolbook(prof);
    }
  });

  skipBtn?.addEventListener('click', () => close(true));
  closeBtn?.addEventListener('click', () => close(true));

  // 点击欢迎卡外部的柔和幕布时，等同于“随便逛逛”直接放行，不阻碍操作
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) close(true);
  });

  // 顶部导航或搜索交互时自动礼貌收起，确保任何顶部入口一触即达
  document.querySelector('.site-header')?.addEventListener('pointerdown', () => {
    if (!wrap.hidden) close(false);
  }, true);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !wrap.hidden) close(true);
  });

  echoCloseBtn?.addEventListener('click', () => {
    clearTimeout(echoTimer);
    if (echoToast) echoToast.hidden = true;
  });
  echoBookBtn?.addEventListener('click', async () => {
    clearTimeout(echoTimer);
    if (echoToast) echoToast.hidden = true;
    const prof = getSavedSchoolProfile() || buildProfileFromWelcome(selectedYear, selectedStage);
    if (typeof openPersonalSchoolbook === 'function') {
      await openPersonalSchoolbook(prof);
    }
  });

  function shouldShowOnLoad() {
    if (isDirectShareEntry(location.search)) return false;
    const saved = getSavedWelcomeState();
    if (saved && (saved.status === 'skipped' || saved.status === 'completed')) return false;
    return true;
  }

  syncPreview();
  if (shouldShowOnLoad()) {
    open();
  }

  return {
    open,
    close,
    shouldShowOnLoad,
    getState: () => ({
      visible: !wrap.hidden,
      selectedYear,
      selectedStage,
      saved: getSavedWelcomeState(),
      profile: getSavedSchoolProfile(),
    }),
  };
}
