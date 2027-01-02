// 成都盐外 · 「我的盐外」个人专属校园回忆册 UI 与交互控制器（v79）
// 严格保护：零 Three.js 静态依赖，仅当用户明确点击「回到这里 / 3D 校园」时才按需触发 ensureCampusInitialized()。

import {
  SCHOOL_STAGES,
  STAGE_BY_ID,
  computeSchoolSpan,
  suggestRangeForStage,
  buildPersonalYearbookData,
  buildSchoolbookShareParams,
} from './yearbook-matcher.js?v=91';
import {
  CARD_TEMPLATES,
  CARD_SIZES,
  renderPersonalMemoryCard,
} from './yearbook-card.js?v=93';
import { ensureWenKaiFont } from './font-loader.js?v=93';

const STORAGE_KEY = 'yanwai_schoolbook_profile_v1';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function loadSavedProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (obj && obj.from && obj.to) return obj;
  } catch {}
  return null;
}

function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stage: profile.stage,
      mode: profile.mode || 'enroll',
      anchorYear: profile.anchorYear || 2013,
      from: profile.from,
      to: profile.to,
    }));
  } catch {}
}

function clearSavedProfile() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

function populateYearOptions(sel, minY, maxY, value) {
  if (!sel) return;
  const opts = [];
  for (let y = minY; y <= maxY; y++) {
    opts.push(`<option value="${y}"${y === value ? ' selected' : ''}>${y} 年</option>`);
  }
  sel.innerHTML = opts.join('');
}

function populateMonthOptions(sel, value) {
  if (!sel) return;
  const opts = [];
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    opts.push(`<option value="${mm}"${m === value ? ' selected' : ''}>${m} 月</option>`);
  }
  sel.innerHTML = opts.join('');
}

export function createPersonalYearbookController(deps) {
  const {
    $, getPhotos, showView, openGallery, openLightbox, openSiteContribute,
    commitRouteUrl, makeCleanRouteSearch, ensureCampusInitialized,
    getPhotosForLandmark, getRouteReturnSnapshot, setSchoolbookReturnSnapshot,
  } = deps;

  let currentProfile = loadSavedProfile() || {
    stage: 'middle',
    mode: 'enroll',
    anchorYear: 2013,
    from: '2013-09',
    to: '2016-06',
  };
  let currentBookData = null;
  let lastSavedScrollY = 0;
  let cardState = { templateId: 'gate', sizeId: '3x4', customNote: '', lastRender: null };
  let syncControlsFromProfile;
  let cardModalBound = false;
  let activeYearIdx = 0;

  /* ---------- 1. 升级「回到那年」弹窗内的「我的在校时光」选择器 ---------- */
  function bindSelectorUI() {
    if (syncControlsFromProfile) return;
    const tabsWrap = $('#bookModeTabs');
    const yearPane = $('#bookYearPane');
    const personalPane = $('#bookPersonalPane');
    if (!tabsWrap || !yearPane || !personalPane) return;

    const setModalTab = (tab) => {
      const isPersonal = tab === 'personal';
      yearPane.hidden = isPersonal;
      personalPane.hidden = !isPersonal;
      $('#yearbook').scrollTop = 0;
      tabsWrap.querySelectorAll('button[data-booktab]').forEach((b) => {
        const active = b.dataset.booktab === tab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
    };

    // 渲染学段选项
    const stageGrid = $('#sbStageGrid');
    if (stageGrid) {
      stageGrid.innerHTML = SCHOOL_STAGES.map((st) => (
        `<button type="button" class="sb-stage-chip${st.id === currentProfile.stage ? ' active' : ''}" data-stage="${st.id}">
          <strong>${esc(st.label)}</strong>
          <span>${st.id === 'custom' ? '自由选年月' : `默认 ${st.years} 年`}</span>
        </button>`
      )).join('');
    }

    const modeBtns = personalPane.querySelectorAll('button[data-sbmode]');
    const anchorSel = $('#sbAnchorYear');
    const adjustRange = $('#sbAdjustRange');
    const setRangeExpanded = (expanded) => {
      adjustRange.setAttribute('aria-expanded', String(expanded));
    };
    adjustRange.addEventListener('click', () => {
      const expand = adjustRange.getAttribute('aria-expanded') !== 'true';
      setRangeExpanded(expand);
      if (expand) $('#sbDates').scrollIntoView({ block: 'nearest' });
    });
    const fromYearSel = $('#sbFromYear');
    const fromMonthSel = $('#sbFromMonth');
    const toYearSel = $('#sbToYear');
    const toMonthSel = $('#sbToMonth');
    const previewEl = $('#sbSpanPreview');
    const errEl = $('#sbSpanError');
    const genBtn = $('#sbGenerateBtn');
    const clearBtn = $('#sbClearBtn');
    const anchorPrefix = $('#sbAnchorPrefix');
    const anchorSuffix = $('#sbAnchorSuffix');

    syncControlsFromProfile = () => {
      const [fy, fm] = currentProfile.from.split('-').map(Number);
      const [ty, tm] = currentProfile.to.split('-').map(Number);
      const custom = currentProfile.stage === 'custom';
      personalPane.classList.toggle('is-custom', custom);
      if (custom) setRangeExpanded(true);
      populateYearOptions(anchorSel, 2002, currentProfile.mode === 'graduate' ? 2028 : 2026, currentProfile.anchorYear || fy);
      populateYearOptions(fromYearSel, 2002, 2026, fy);
      populateMonthOptions(fromMonthSel, fm);
      populateYearOptions(toYearSel, 2002, 2028, ty);
      populateMonthOptions(toMonthSel, tm);
      if (stageGrid) {
        stageGrid.querySelectorAll('.sb-stage-chip').forEach((b) => {
          b.classList.toggle('active', b.dataset.stage === currentProfile.stage);
          b.setAttribute('aria-pressed', String(b.dataset.stage === currentProfile.stage));
        });
      }
      modeBtns.forEach((b) => {
        b.classList.toggle('active', b.dataset.sbmode === currentProfile.mode);
        b.setAttribute('aria-pressed', String(b.dataset.sbmode === currentProfile.mode));
      });
      if (anchorPrefix && anchorSuffix) {
        if (currentProfile.mode === 'graduate') {
          anchorPrefix.textContent = '我是';
          anchorSuffix.textContent = '届毕业生';
        } else {
          anchorPrefix.textContent = '我是';
          anchorSuffix.textContent = '年入学的';
        }
      }
      updateSpanPreview();
    };

    const readCustomRangeFromInputs = () => {
      currentProfile.from = `${fromYearSel.value}-${fromMonthSel.value}`;
      currentProfile.to = `${toYearSel.value}-${toMonthSel.value}`;
    };

    const updateSpanPreview = () => {
      const span = computeSchoolSpan(currentProfile);
      if (!span.valid) {
        if (errEl) { errEl.textContent = span.error; errEl.hidden = false; }
        if (previewEl) previewEl.hidden = true;
        if (genBtn) genBtn.disabled = true;
        setRangeExpanded(true);
        return;
      }
      if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
      if (genBtn) genBtn.disabled = false;
      if (previewEl) {
        const acList = span.academicYears.map((a) => a.label).join(' · ');
        const earlyHint = span.eraSpan === 'early'
          ? '（2002–2013 早期年份照片较少，将自动融合校史档案与昔日校园影像）'
          : (span.eraSpan === 'cross' ? '（横跨 2021 双年代：同时保留老泳池与下沉图书馆记忆）' : '');
        previewEl.innerHTML = `<strong>${esc(span.coverTitle)}</strong><span>（${esc(span.fromStr)} 至 ${esc(span.toStr)} · 共 ${span.yearCount} 个学年）</span><small>${esc(acList)}${esc(earlyHint)}</small>`;
        previewEl.hidden = false;
      }
      if (clearBtn) clearBtn.hidden = !loadSavedProfile();
    };

    const applyStageOrAnchorSuggestion = () => {
      const suggested = suggestRangeForStage(currentProfile.stage, currentProfile.mode, Number(anchorSel.value));
      currentProfile.anchorYear = Number(anchorSel.value);
      currentProfile.from = suggested.from;
      currentProfile.to = suggested.to;
      syncControlsFromProfile();
    };

    if (stageGrid) {
      stageGrid.addEventListener('click', (e) => {
        const btn = e.target?.closest?.('.sb-stage-chip');
        if (!btn) return;
        if (currentProfile.stage === 'custom') setRangeExpanded(false);
        currentProfile.stage = btn.dataset.stage;
        if (currentProfile.stage !== 'custom') {
          applyStageOrAnchorSuggestion();
        } else {
          syncControlsFromProfile();
        }
      });
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        currentProfile.mode = btn.dataset.sbmode;
        if (currentProfile.mode === 'graduate') {
          currentProfile.anchorYear = Number(toYearSel.value) || 2016;
        } else {
          currentProfile.anchorYear = Number(fromYearSel.value) || 2013;
        }
        applyStageOrAnchorSuggestion();
      });
    });

    anchorSel?.addEventListener('change', () => applyStageOrAnchorSuggestion());
    [fromYearSel, fromMonthSel, toYearSel, toMonthSel].forEach((sel) => {
      sel?.addEventListener('change', () => {
        readCustomRangeFromInputs();
        currentProfile.anchorYear = Number(currentProfile.mode === 'graduate' ? toYearSel.value : fromYearSel.value);
        anchorSel.value = String(currentProfile.anchorYear);
        updateSpanPreview();
      });
    });

    genBtn?.addEventListener('click', () => {
      readCustomRangeFromInputs();
      const span = computeSchoolSpan(currentProfile);
      if (!span.valid) {
        updateSpanPreview();
        return;
      }
      saveProfile(currentProfile);
      const bookDlg = $('#yearbook');
      if (bookDlg?.open) bookDlg.close();
      openSchoolbook(currentProfile, { fromPopstate: false });
    });

    clearBtn?.addEventListener('click', () => {
      clearSavedProfile();
      setRangeExpanded(false);
      currentProfile = { stage: 'middle', mode: 'enroll', anchorYear: 2013, from: '2013-09', to: '2016-06' };
      syncControlsFromProfile();
      if (clearBtn) clearBtn.hidden = true;
    });

    syncControlsFromProfile();
    window.__yanwaiSetBookModalTab = setModalTab;
  }

  /* ---------- 2. 渲染个人专属校园回忆册视图 #view-schoolbook ---------- */
  function openSchoolbook(profile, opts = {}) {
    ensureWenKaiFont().catch(() => {});
    bindSelectorUI();
    const photos = getPhotos();
    const data = buildPersonalYearbookData(photos, profile);
    if (!data.valid) {
      return { ok: false, error: data.error };
    }
    currentProfile = {
      stage: data.span.stage,
      mode: profile.mode || 'enroll',
      anchorYear: profile.mode === 'graduate' ? data.span.endYear : data.span.startYear,
      from: data.span.fromStr,
      to: data.span.toStr,
    };
    syncControlsFromProfile?.();
    currentBookData = data;
    activeYearIdx = 0;

    renderSchoolbookView(data);
    const shareParams = buildSchoolbookShareParams(data.span);
    const searchStr = makeCleanRouteSearch(shareParams);
    showView('schoolbook', null, {
      skipHistory: true,
      scrollY: typeof opts.restoreScrollY === 'number' ? opts.restoreScrollY : 0,
    });
    if (!opts.fromPopstate) {
      commitRouteUrl(
        searchStr,
        { ywRoute: 'schoolbook', ...shareParams },
        opts.replaceHistory ? 'replace' : 'push'
      );
    }
    return { ok: true, data };
  }

  function renderSchoolbookView(data) {
    const root = $('#schoolbookRoot');
    if (!root) return;
    const { span, cover, arrival, life, places, graduation, revisit } = data;
    const shareUrlObj = new URL(location.pathname, location.origin);
    const sp = buildSchoolbookShareParams(span);
    for (const [k, v] of Object.entries(sp)) shareUrlObj.searchParams.set(k, v);
    const shareUrl = shareUrlObj.href;

    const yearQuickChips = life.chapters.map((ch, idx) => (
      `<button type="button" class="sb-yr-pill${idx === 0 ? ' active' : ''}" data-sb-jump="sb-ac-${idx}">${esc(ch.shortLabel)}</button>`
    )).join('');

    const sidebarToc = `
      <aside class="sb-sidebar" aria-label="回忆册目录">
        <div class="sb-toc-card">
          <div class="sb-toc-head">
            <strong>${esc(cover.title)}</strong>
            <span>${esc(cover.rangeText)} · ${esc(span.stageLabel)}</span>
          </div>
          <div class="sb-progress-wrap" aria-label="阅读进度">
            <div class="sb-progress-bar"><i id="sbReadProgressFill"></i></div>
            <span id="sbReadProgressText">封面</span>
          </div>
          <nav class="sb-toc-nav">
            <button type="button" data-sb-jump="sb-cover" class="active">封面 · 盐外时光</button>
            <button type="button" data-sb-jump="sb-ch1">第一篇 · 初来盐外</button>
            <button type="button" data-sb-jump="sb-ch2">第二篇 · 那几年的校园生活</button>
            <div class="sb-toc-subyears">
              ${life.chapters.map((ch, idx) => `<button type="button" data-sb-jump="sb-ac-${idx}">${esc(ch.label)}${ch.missing ? '（寻图中）' : ''}</button>`).join('')}
            </div>
            <button type="button" data-sb-jump="sb-ch3">第三篇 · 记忆里的那些地方</button>
            <button type="button" data-sb-jump="sb-ch4">第四篇 · 毕业那一年</button>
            <button type="button" data-sb-jump="sb-ch5">第五篇 · 再回盐外</button>
          </nav>
          <div class="sb-toc-pager">
            <button type="button" id="sbPrevYearBtn" class="btn-soft">↑ 上一学年</button>
            <button type="button" id="sbNextYearBtn" class="btn-soft">↓ 下一学年</button>
          </div>
          <div class="sb-toc-actions">
            <button type="button" class="btn-soft js-sb-open-card">🪪 保存我的纪念卡</button>
            <button type="button" class="btn-soft js-sb-copy-share">🔗 复制分享链接</button>
            <button type="button" class="btn-soft js-sb-change-time">✎ 修改在校时间</button>
          </div>
        </div>
      </aside>
    `;

    // 第一篇 HTML
    const ch1Html = `
      <section id="sb-ch1" class="sb-chapter" data-sb-sec="第一篇 · 初来盐外">
        <header class="sb-ch-head">
          <span class="sb-ch-no">第一篇</span>
          <h3>初来盐外</h3>
          <p>${span.startYear} 年秋天，背着书包走进机场路土桥段 76 号。</p>
        </header>
        ${arrival.events.length ? `
          <div class="sb-event-grid">
            ${arrival.events.map((ev, i) => renderEventCardHtml(ev, `arr-${i}`)).join('')}
          </div>
        ` : ''}
        ${arrival.fallbackPhotos.length ? `
          <div class="sb-ref-box">
            <p class="sb-ref-tip">${arrival.events.length ? '以下同期/校史参考影像同样留存了那时的校园模样：' : `${span.startYear} 年的校园活动照片尚未收集齐全，以下为已核实的早期档案与对应年代校园参考影像：`}</p>
            <div class="sb-ref-grid">
              ${arrival.fallbackPhotos.map((rf, i) => `
                <button type="button" class="sb-polaroid js-sb-ref-photo" data-ref-src="${esc(rf.photo.p)}">
                  <img loading="lazy" decoding="async" src="${esc(rf.photo.p)}" alt="${esc(rf.photo.t)}">
                  <span class="sb-polaroid-cap">${esc(rf.photo.t)}</span>
                  <small class="sb-polaroid-note">${esc(rf.note)}</small>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
        ${arrival.historyNotes.length ? `
          <div class="sb-hist-strip">
            ${arrival.historyNotes.map((h) => `<p><b>${esc(h.period)}</b> · ${esc(h.text)}</p>`).join('')}
          </div>
        ` : ''}
      </section>
    `;

    // 第二篇 HTML（按学年逐章排列）
    const ch2Html = `
      <section id="sb-ch2" class="sb-chapter" data-sb-sec="第二篇 · 那几年的校园生活">
        <header class="sb-ch-head">
          <span class="sb-ch-no">第二篇</span>
          <h3>那几年的校园生活</h3>
          <p>按 ${span.yearCount} 个学年梳理运动会、艺术节、英语节、春秋游与日常记忆，每学年精选代表性活动。</p>
        </header>
        <div class="sb-ac-list">
          ${life.chapters.map((ch, idx) => `
            <article id="sb-ac-${idx}" class="sb-ac-block" data-sb-ac-idx="${idx}" data-sb-sec="${esc(ch.label)}">
              <div class="sb-ac-head">
                <div class="sb-ac-title">
                  <span class="sb-stamp-yr">${esc(ch.shortLabel)}</span>
                  <h4>${esc(ch.label)}</h4>
                </div>
                <span class="sb-ac-meta">${ch.missing ? '本学年老照片寻图中' : `精选 ${ch.events.length} 场代表活动（当年共检索 ${ch.allEventCount} 场）`}</span>
              </div>
              ${ch.missing ? `
                <div class="sb-missing-card">
                  <span class="sb-early-badge">${ch.startYear <= 2013 ? '2002–2013 早期记忆定向补图' : '本学年照片寻图中'}</span>
                  <p class="sb-missing-lead">${ch.startYear <= 2013 ? `${ch.label}的校园影像目前站内暂为空白，我们正在向当年亲历的校友征集。` : '这一年的照片，我们还在寻找。'}</p>
                  <p>${ch.startYear <= 2013 ? '无论是红瓦老校门、露天老泳池、彩钢板房小卖部、旧校刊、老饭卡，还是当年相册里随手拍的操场与教学楼，都可以交给站长离线审核后补进这一页（绝不直发未审图）。' : '如果你的电脑、旧手机或者 QQ 空间里，还留着那时候的盐外，欢迎把这段记忆补充进来（经站长审核后入库，不直发未审图）。'}</p>
                  ${ch.historyNotes.length ? `<div class="sb-missing-hist">${ch.historyNotes.map((h) => `<p>校史记事（${esc(h.period)}）：${esc(h.text)}</p>`).join('')}</div>` : ''}
                  ${ch.earlyRefs.length ? `
                    <div class="sb-ref-grid compact">
                      ${ch.earlyRefs.map((rf) => `
                        <button type="button" class="sb-polaroid js-sb-ref-photo" data-ref-src="${esc(rf.photo.p)}">
                          <img loading="lazy" decoding="async" src="${esc(rf.photo.p)}" alt="${esc(rf.photo.t)}">
                          <span class="sb-polaroid-cap">${esc(rf.photo.t)}</span>
                          <small class="sb-polaroid-note">${esc(rf.note)}</small>
                        </button>
                      `).join('')}
                    </div>
                  ` : ''}
                  <div class="sb-missing-acts">
                    <button type="button" class="btn-soft js-sb-contrib-year" data-year="${ch.startYear}">补充 ${ch.startYear} 年老照片</button>
                    <a class="btn-soft" href="https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp" target="_blank" rel="noopener">直连腾讯文档收集表 →</a>
                  </div>
                </div>
              ` : `
                <div class="sb-event-grid">
                  ${ch.events.map((ev, j) => renderEventCardHtml(ev, `ac-${idx}-${j}`)).join('')}
                </div>
              `}
            </article>
          `).join('')}
        </div>
      </section>
    `;

    // 第三篇 HTML（记忆里的那些地方）
    const ch3Html = `
      <section id="sb-ch3" class="sb-chapter" data-sb-sec="第三篇 · 记忆里的那些地方">
        <header class="sb-ch-head">
          <span class="sb-ch-no">第三篇</span>
          <h3>记忆里的那些地方</h3>
          <p>按你在校时的年代优先排布熟悉地标，可翻看当年老照片，也可以直接回到 3D 校园里再看一眼。</p>
        </header>
        <div class="sb-places-grid">
          ${places.map((pl) => `
            <article class="sb-place-card${pl.inEra ? ' is-in-era' : ''}">
              <div class="sb-place-thumb">
                ${pl.coverPhoto ? `<img loading="lazy" decoding="async" src="${esc(pl.coverPhoto.p)}" alt="${esc(pl.name)}">` : ''}
                <span class="sb-place-badge">${esc(pl.eraBadge)}</span>
              </div>
              <div class="sb-place-body">
                <h4>${esc(pl.name)}</h4>
                <p>${esc(pl.desc)}</p>
                <div class="sb-place-acts">
                  <button type="button" class="btn-soft js-sb-place-photos" data-plid="${esc(pl.id)}">看看那时候的照片${pl.photoCount ? ` (${pl.photoCount})` : ''}</button>
                  <button type="button" class="btn-soft is-primary js-sb-place-3d" data-plid="${esc(pl.id)}" data-mode="then">回到这里</button>
                  <button type="button" class="btn-soft js-sb-place-3d" data-plid="${esc(pl.id)}" data-mode="now">看看现在的样子</button>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `;

    // 第四篇 HTML（毕业那一年）
    const ch4Html = `
      <section id="sb-ch4" class="sb-chapter" data-sb-sec="第四篇 · 毕业那一年">
        <header class="sb-ch-head">
          <span class="sb-ch-no">第四篇</span>
          <h3>毕业那一年（${graduation.year} 年）</h3>
          <p>严格区分届别与年份，不把其他届别的毕业照冒充你的那一年。</p>
        </header>
        ${graduation.exact.length ? `
          <div class="sb-event-grid">
            ${graduation.exact.map((ev, i) => renderEventCardHtml(ev, `grad-ex-${i}`)).join('')}
          </div>
        ` : ''}
        ${graduation.related.length ? `
          <div class="sb-related-block">
            <span class="sb-related-tag">相关参考 · 非精确届别匹配</span>
            <p class="sb-related-desc">${graduation.exact.length ? '以下为同年其他学段或相关校园活动供参考：' : `${graduation.year} 年暂未找到明确标注你所在学段届别的毕业专场，以下为当年同期校园影像供参考：`}</p>
            <div class="sb-event-grid">
              ${graduation.related.map((ev, i) => renderEventCardHtml(ev, `grad-rel-${i}`)).join('')}
            </div>
          </div>
        ` : ''}
        ${graduation.missing ? `
          <div class="sb-missing-card">
            <p class="sb-missing-lead">${graduation.year} 年的毕业照片，我们还在寻找。</p>
            <p>如果手里还留着当年的毕业典礼、离校合影或校园留念，欢迎一起补全盐外这一届的记忆。</p>
            <div class="sb-missing-acts">
              <button type="button" class="btn-soft js-sb-contrib-year" data-year="${graduation.year}">📷 补充 ${graduation.year} 年毕业老照片</button>
            </div>
          </div>
        ` : ''}
      </section>
    `;

    // 第五篇 HTML（再回盐外）
    const ch5Html = `
      <section id="sb-ch5" class="sb-chapter" data-sb-sec="第五篇 · 再回盐外">
        <header class="sb-ch-head">
          <span class="sb-ch-no">第五篇</span>
          <h3>再回盐外</h3>
          <p>时间悄悄改写了校园的一角，但走在机场路土桥段 76 号时，那段时光依然清晰。</p>
        </header>
        <div class="sb-change-list">
          ${revisit.changes.map((c) => `
            <article class="sb-change-card">
              <div class="sb-change-imgs">
                <figure><img loading="lazy" decoding="async" src="${esc(c.thenPhoto)}" alt=""><figcaption>那时</figcaption></figure>
                <figure><img loading="lazy" decoding="async" src="${esc(c.nowPhoto)}" alt=""><figcaption>如今</figcaption></figure>
              </div>
              <div class="sb-change-body">
                <h4>${esc(c.title)}</h4>
                <p>${esc(c.text)}</p>
              </div>
            </article>
          `).join('')}
        </div>
        <div class="sb-revisit-routes">
          <div class="sb-revisit-routes-head">
            <strong>再走一遍 · 五条沉浸式校园回忆路线</strong>
            <span>进入 3D 校园亲历一段完整的盐外日常</span>
          </div>
          <div class="sb-revisit-route-chips">
            <button type="button" class="btn-soft js-sb-open-route" data-route-id="friday">① 周五，终于放学了</button>
            <button type="button" class="btn-soft js-sb-open-route" data-route-id="sunday">② 周日，又该返校了</button>
            <button type="button" class="btn-soft js-sb-open-route" data-route-id="summer">③ 那年夏天的体育课</button>
            <button type="button" class="btn-soft js-sb-open-route" data-route-id="lunch">④ 下课铃一响，直奔食堂</button>
            <button type="button" class="btn-soft js-sb-open-route" data-route-id="graduation">⑤ 毕业那一天</button>
          </div>
        </div>
        <div class="sb-revisit-actions">
          <button type="button" class="sb-act-btn is-accent js-sb-revisit-friday">🎒 再走一遍放学路</button>
          <button type="button" class="sb-act-btn js-sb-revisit-teach">🏫 回到当年的教学楼</button>
          <button type="button" class="sb-act-btn js-sb-revisit-now">🌿 去看看现在的盐外</button>
          <button type="button" class="sb-act-btn js-sb-revisit-pool">🏊 查看老泳池今昔</button>
          <button type="button" class="sb-act-btn is-warm js-sb-open-card">🪪 保存我的纪念卡</button>
          <button type="button" class="sb-act-btn js-sb-copy-share">🔗 分享给老同学</button>
        </div>
        <div id="sbShareBar" class="sb-share-bar" hidden>
          <span id="sbShareStatus">分享链接已准备好（免登录直接打开同一本回忆册）：</span>
          <input id="sbShareUrlInput" type="text" readonly value="${esc(shareUrl)}" aria-label="个人回忆册分享链接">
        </div>
      </section>
    `;

    root.innerHTML = `
      <div class="sb-topbar">
        <button type="button" id="sbBackBtn" class="btn-soft">← 返回</button>
        <div class="sb-topbar-title">
          <strong>${esc(cover.title)}</strong>
          <span>${esc(cover.rangeText)} · ${esc(span.stageLabel)}</span>
        </div>
        <div class="sb-topbar-acts">
          <button type="button" class="btn-soft js-sb-open-card">🪪 纪念卡</button>
          <button type="button" class="btn-soft js-sb-copy-share">🔗 分享</button>
          <button type="button" class="btn-soft js-sb-change-time">换时间</button>
        </div>
      </div>

      <div class="sb-mobile-quickbar" role="navigation" aria-label="快速跳转学年">
        <button type="button" class="sb-yr-pill" data-sb-jump="sb-cover">封面</button>
        <button type="button" class="sb-yr-pill" data-sb-jump="sb-ch1">初来</button>
        ${yearQuickChips}
        <button type="button" class="sb-yr-pill" data-sb-jump="sb-ch3">老地方</button>
        <button type="button" class="sb-yr-pill" data-sb-jump="sb-ch4">毕业</button>
        <button type="button" class="sb-yr-pill" data-sb-jump="sb-ch5">再回</button>
      </div>

      <div class="sb-layout">
        ${sidebarToc}
        <div class="sb-book-body">
          <section id="sb-cover" class="sb-cover-card" data-sb-sec="封面">
            <div class="sb-cover-media">
              ${cover.photo ? `<img loading="eager" decoding="async" src="${esc(cover.photo.p)}" alt="${esc(cover.schoolName)}">` : ''}
            </div>
            <div class="sb-cover-content">
              <div class="sb-cover-stamp">成都盐外 · 个人回忆册</div>
              <h2>${esc(cover.title)}</h2>
              <div class="sb-cover-years">${esc(cover.rangeText)}</div>
              <p class="sb-cover-school">${esc(cover.schoolName)} · ${esc(cover.address)}</p>
              <p class="sb-cover-meta">${esc(span.stageLabel)} · ${esc(span.fromStr)} 至 ${esc(span.toStr)} · 共 ${span.yearCount} 个学年</p>
              <blockquote class="sb-cover-quote">${esc(cover.quote)}</blockquote>
              <div class="sb-cover-acts">
                <button type="button" class="sb-act-btn is-accent" data-sb-jump="sb-ch1">翻开第一页 ↓</button>
                <button type="button" class="sb-act-btn is-warm js-sb-open-card">🪪 生成我的纪念卡</button>
                <button type="button" class="sb-act-btn js-sb-copy-cohort">复制同届专属分享</button>
              </div>
              <div class="sb-cohort-share-strip" aria-label="同届专属分享页信息">
                <span class="sb-cohort-tag">同届专属直链 · ${esc(span.gradYear)}届（${esc(span.stageLabel)}）</span>
                <small>链接仅包含公开学段与起止年月，不含个人收藏与班级暗房信息；发给同届老同学秒开同一本回忆册。</small>
                <span id="sbCohortCopyStatus" class="sb-cohort-status" aria-live="polite"></span>
              </div>
            </div>
          </section>
          ${ch1Html}
          ${ch2Html}
          ${ch3Html}
          ${ch4Html}
          ${ch5Html}
        </div>
      </div>
    `;

    bindRenderedBookEvents(root, data, shareUrl);
  }

  function renderEventCardHtml(ev, uid) {
    const cover = ev.cover || ev.photos[0];
    return `
      <article class="sb-event-card" data-ev-uid="${esc(uid)}">
        <button type="button" class="sb-event-photo-btn js-sb-open-lb" data-ev-uid="${esc(uid)}" title="点开查看大图">
          <div class="sb-film-frame">
            <img loading="lazy" decoding="async" src="${esc(cover.p)}" alt="${esc(ev.title)}">
            <span class="sb-date-stamp">${esc(ev.date || String(ev.year || ''))}</span>
            <span class="sb-count-tag">${ev.photos.length} 张</span>
          </div>
        </button>
        <div class="sb-event-info">
          <span class="sb-match-tag">${esc(ev.matchLabel || '校园记录')}</span>
          <h5 title="${esc(ev.title)}">${esc(ev.title)}</h5>
          <p class="sb-event-time">${esc(ev.timeNote || ev.date)}</p>
          <div class="sb-event-foot">
            <button type="button" class="btn-soft js-sb-open-event" data-ev-uid="${esc(uid)}">查看全部活动照片 (${ev.photos.length})</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindRenderedBookEvents(root, data, shareUrl) {
    // 收集全部事件引用便于点击直达大图或完整活动相册
    const evMap = new Map();
    data.arrival.events.forEach((ev, i) => evMap.set(`arr-${i}`, ev));
    data.life.chapters.forEach((ch, idx) => ch.events.forEach((ev, j) => evMap.set(`ac-${idx}-${j}`, ev)));
    data.graduation.exact.forEach((ev, i) => evMap.set(`grad-ex-${i}`, ev));
    data.graduation.related.forEach((ev, i) => evMap.set(`grad-rel-${i}`, ev));

    const photosByPath = new Map(getPhotos().map((p) => [p.p, p]));

    // 返回按钮：不强行进入 3D 校园（默认回到按年份相册，或回到打开回忆册前的视图）
    root.querySelector('#sbBackBtn')?.addEventListener('click', () => {
      const snap = getRouteReturnSnapshot?.();
      if (snap && snap.view && snap.view !== 'schoolbook' && snap.view !== 'campus') {
        showView(snap.view, null, { scrollY: snap.scrollY || 0 });
      } else {
        showView('timeline');
      }
    });

    // 目录与学年快捷跳转
    root.querySelectorAll('[data-sb-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.sbJump;
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (targetId.startsWith('sb-ac-')) activeYearIdx = Number(targetId.replace('sb-ac-', '')) || 0;
      });
    });

    root.querySelector('#sbPrevYearBtn')?.addEventListener('click', () => {
      activeYearIdx = Math.max(0, activeYearIdx - 1);
      document.getElementById(`sb-ac-${activeYearIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    root.querySelector('#sbNextYearBtn')?.addEventListener('click', () => {
      activeYearIdx = Math.min(Math.max(0, data.life.chapters.length - 1), activeYearIdx + 1);
      document.getElementById(`sb-ac-${activeYearIdx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // 滚动阅读进度
    const updateScrollProgress = () => {
      if (!document.getElementById('view-schoolbook')?.classList.contains('active')) return;
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      lastSavedScrollY = scrollTop;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100));
      const fill = $('#sbReadProgressFill');
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      const secs = [...root.querySelectorAll('[data-sb-sec]')];
      let curLabel = '封面';
      for (const s of secs) {
        if (s.getBoundingClientRect().top <= 160) curLabel = s.dataset.sbSec || curLabel;
      }
      const txt = $('#sbReadProgressText');
      if (txt) txt.textContent = curLabel;
    };
    window.removeEventListener('scroll', window.__yanwaiSbScrollFn);
    window.__yanwaiSbScrollFn = updateScrollProgress;
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();

    // 点击事件照片打开现有大图查看器（关闭大图后精确保留当前滚动位置）
    root.querySelectorAll('.js-sb-open-lb').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = evMap.get(btn.dataset.evUid);
        if (!ev || !ev.photos.length) return;
        const coverIdx = Math.max(0, ev.photos.findIndex((p) => p.p === ev.cover?.p));
        lastSavedScrollY = window.scrollY || 0;
        openLightbox(ev.photos, coverIdx, { triggerEl: btn, prevSearch: location.search });
      });
    });

    // 点击参考旧照打开大图
    root.querySelectorAll('.js-sb-ref-photo').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = photosByPath.get(btn.dataset.refSrc);
        if (!p) return;
        lastSavedScrollY = window.scrollY || 0;
        openLightbox([p], 0, { triggerEl: btn, prevSearch: location.search });
      });
    });

    // 点击「查看全部活动照片」进入通用相册，返回时精准恢复回忆册阅读位置
    root.querySelectorAll('.js-sb-open-event').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = evMap.get(btn.dataset.evUid);
        if (!ev || !ev.photos.length) return;
        const curY = window.scrollY || 0;
        lastSavedScrollY = curY;
        openGallery(ev.title, ev.photos, `${ev.date}${ev.cat ? ' · ' + ev.cat : ''} · 共 ${ev.photos.length} 张`, btn, {
          backLabel: `← 返回${data.cover.title}`,
          backTarget: { type: 'schoolbook', profile: { ...currentProfile }, scrollY: curY },
          eventId: ev.eventId,
          singleEvent: ev.photos.length > 1,
        });
      });
    });

    // 第三篇地标按钮：看照片 / 回到这里(3D) / 看看现在的样子(3D)
    root.querySelectorAll('.js-sb-place-photos').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pl = data.places.find((x) => x.id === btn.dataset.plid);
        if (!pl) return;
        const curY = window.scrollY || 0;
        lastSavedScrollY = curY;
        const list = getPhotosForLandmark(pl.lmKey);
        openGallery(pl.name, list, `${pl.desc} · 共 ${list.length} 张`, btn, {
          backLabel: `← 返回${data.cover.title}`,
          backTarget: { type: 'schoolbook', profile: { ...currentProfile }, scrollY: curY },
          placeKey: pl.lmKey,
          singleEvent: false,
        });
      });
    });

    const jumpTo3DWithReturn = async (targetCam, momentId = null) => {
      const curY = window.scrollY || 0;
      lastSavedScrollY = curY;
      setSchoolbookReturnSnapshot?.({
        profile: { ...currentProfile },
        scrollY: curY,
        title: data.cover.title,
      });
      showView('campus');
      const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
      if (!ok) return;
      if (momentId && typeof window.__yanwaiOpenMoment === 'function') {
        window.__yanwaiOpenMoment(momentId, { instant: true });
      } else if (targetCam && typeof window.__yanwaiJumpTo3DTarget === 'function') {
        window.__yanwaiJumpTo3DTarget(targetCam, false);
      }
      const retBtn = $('#returnToPhotoBtn');
      if (retBtn) {
        retBtn.textContent = `← 返回${data.cover.title}`;
        retBtn.hidden = false;
      }
    };

    root.querySelectorAll('.js-sb-place-3d').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pl = data.places.find((x) => x.id === btn.dataset.plid);
        if (!pl) return;
        const target = btn.dataset.mode === 'now' ? pl.nowCam : pl.thenCam;
        jumpTo3DWithReturn(target);
      });
    });

    // 第五篇：再回盐外接入 v80 五条沉浸式回忆路线
    const openRouteFromBook = async (routeId) => {
      const curY = window.scrollY || 0;
      lastSavedScrollY = curY;
      setSchoolbookReturnSnapshot?.({ profile: { ...currentProfile }, scrollY: curY, title: data.cover.title });
      showView('campus');
      const ok = await ensureCampusInitialized({ isInitialCampusEntry: false });
      if (ok && typeof window.__yanwaiOpenMemoryRoute === 'function') {
        window.__yanwaiOpenMemoryRoute(routeId, { fromSchoolbook: true });
      }
      const retBtn = $('#returnToPhotoBtn');
      if (retBtn) {
        retBtn.textContent = `← 返回${data.cover.title}`;
        retBtn.hidden = false;
      }
    };
    root.querySelectorAll('.js-sb-open-route').forEach((btn) => {
      btn.addEventListener('click', () => openRouteFromBook(btn.dataset.routeId));
    });
    root.querySelector('.js-sb-revisit-friday')?.addEventListener('click', () => openRouteFromBook('friday'));
    root.querySelector('.js-sb-revisit-teach')?.addEventListener('click', () => {
      const targetPl = data.places.find((x) => x.lmKey === data.revisit.teachPlaceKey) || data.places[0];
      jumpTo3DWithReturn(targetPl?.thenCam);
    });
    root.querySelector('.js-sb-revisit-now')?.addEventListener('click', () => {
      jumpTo3DWithReturn({ cam: [24, 24, 154], tgt: [19, 5, 119], era: 'new', gate: 'arch', label: '今日盐外' });
    });
    root.querySelector('.js-sb-revisit-pool')?.addEventListener('click', () => {
      jumpTo3DWithReturn(null, 'old_pool');
    });

    // 补充缺失年份老照片
    root.querySelectorAll('.js-sb-contrib-year').forEach((btn) => {
      btn.addEventListener('click', () => {
        openSiteContribute({ tab: 'photo', preset: `${btn.dataset.year}年校园老照片` });
      });
    });

    // 修改在校时间
    root.querySelectorAll('.js-sb-change-time').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = $('#yearbook');
        if (dlg && typeof dlg.showModal === 'function') {
          if (typeof window.__yanwaiSetBookModalTab === 'function') window.__yanwaiSetBookModalTab('personal');
          if (!dlg.open) dlg.showModal();
        }
      });
    });

    // 分享链接
    root.querySelectorAll('.js-sb-copy-share').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const bar = $('#sbShareBar');
        const st = $('#sbShareStatus');
        const inp = $('#sbShareUrlInput');
        if (bar) bar.hidden = false;
        try {
          await navigator.clipboard.writeText(shareUrl);
          if (st) st.textContent = '✓ 已复制回忆册链接，发给老同学可直接打开同一段盐外时光：';
          btn.textContent = '✓ 已复制链接';
          setTimeout(() => { btn.textContent = btn.classList.contains('sb-act-btn') ? '🔗 分享给老同学' : '🔗 分享'; }, 2200);
        } catch {
          if (st) st.textContent = '请长按或全选下方链接复制分享：';
          if (inp) { inp.focus(); inp.select(); }
        }
      });
    });

    // 同届专属分享文案+纯净链接复制
    root.querySelectorAll('.js-sb-copy-cohort').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = `我们是成都盐外 ${data.span.rangeText}（${data.span.stageLabel}）同届校友，点开翻看那几年的盐外回忆册：${shareUrl}`;
        const statusEl = $('#sbCohortCopyStatus');
        const bar = $('#sbShareBar');
        const inp = $('#sbShareUrlInput');
        if (bar) bar.hidden = false;
        try {
          await navigator.clipboard.writeText(msg);
          if (statusEl) statusEl.textContent = '✓ 已复制同届专属邀请与链接';
          btn.textContent = '✓ 已复制同届分享';
          setTimeout(() => { btn.textContent = '复制同届专属分享'; }, 2200);
        } catch {
          if (statusEl) statusEl.textContent = '请在下方复制同届专属链接';
          if (inp) { inp.value = shareUrl; inp.hidden = false; inp.focus(); inp.select(); }
        }
      });
    });

    // 打开纪念卡生成器
    root.querySelectorAll('.js-sb-open-card').forEach((btn) => {
      btn.addEventListener('click', () => openCardGeneratorModal(data.span));
    });
  }

  /* ---------- 3. 个人专属高清纪念卡弹窗 ---------- */
  function bindCardModal() {
    if (cardModalBound) return;
    const modal = $('#schoolbookCardModal');
    if (!modal) return;
    cardModalBound = true;

    const closeBtn = $('#sbCardCloseBtn');
    const tplWrap = $('#sbCardTemplates');
    const sizeWrap = $('#sbCardSizes');
    const noteInp = $('#sbCardNoteInput');
    const regenBtn = $('#sbCardRegenBtn');
    const dlBtn = $('#sbCardDownloadBtn');
    const openRawBtn = $('#sbCardOpenRawBtn');

    if (tplWrap) {
      tplWrap.innerHTML = CARD_TEMPLATES.map((t) => (
        `<button type="button" class="sb-card-tpl-btn${t.id === cardState.templateId ? ' active' : ''}" data-tpl="${t.id}">
          <strong>${esc(t.name)}</strong>
          <span>${esc(t.desc)}</span>
        </button>`
      )).join('');
      tplWrap.addEventListener('click', (e) => {
        const b = e.target?.closest?.('button[data-tpl]');
        if (!b) return;
        cardState.templateId = b.dataset.tpl;
        tplWrap.querySelectorAll('button[data-tpl]').forEach((x) => x.classList.toggle('active', x === b));
        refreshCardPreview();
      });
    }

    if (sizeWrap) {
      sizeWrap.innerHTML = CARD_SIZES.map((s) => (
        `<button type="button" class="btn-soft${s.id === cardState.sizeId ? ' active' : ''}" data-size="${s.id}">${esc(s.label)}</button>`
      )).join('');
      sizeWrap.addEventListener('click', (e) => {
        const b = e.target?.closest?.('button[data-size]');
        if (!b) return;
        cardState.sizeId = b.dataset.size;
        sizeWrap.querySelectorAll('button[data-size]').forEach((x) => x.classList.toggle('active', x === b));
        refreshCardPreview();
      });
    }

    const close = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    };
    closeBtn?.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });

    regenBtn?.addEventListener('click', () => {
      cardState.customNote = noteInp ? noteInp.value : '';
      refreshCardPreview();
    });

    dlBtn?.addEventListener('click', () => {
      if (!cardState.lastRender?.dataUrl) return;
      const a = document.createElement('a');
      a.href = cardState.lastRender.dataUrl;
      a.download = cardState.lastRender.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    openRawBtn?.addEventListener('click', () => {
      if (!cardState.lastRender?.dataUrl) return;
      const w = window.open();
      if (w) {
        w.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(cardState.lastRender.filename)}</title><style>body{margin:0;background:#1a1e1c;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;color:#f6f2ea;font-family:sans-serif;padding:16px}img{max-width:100%;height:auto;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.4)}p{font-size:14px;opacity:.85;margin-top:12px}</style></head><body><img src="${cardState.lastRender.dataUrl}" alt="成都盐外个人纪念卡"><p>长按上方高清纪念卡即可保存到手机相册</p></body></html>`);
        w.document.close();
      }
    });
  }

  async function refreshCardPreview() {
    if (!currentBookData?.span) return;
    const imgEl = $('#sbCardPreviewImg');
    const metaEl = $('#sbCardPreviewMeta');
    if (metaEl) metaEl.textContent = '正在绘制高清纪念卡…';
    const res = await renderPersonalMemoryCard({
      span: currentBookData.span,
      templateId: cardState.templateId,
      sizeId: cardState.sizeId,
      customNote: cardState.customNote,
    });
    cardState.lastRender = res;
    if (imgEl) imgEl.src = res.dataUrl;
    if (metaEl) metaEl.textContent = `高清 PNG · ${res.width}×${res.height} · 电脑点击下载，手机可长按图片保存`;
    return res;
  }

  async function openCardGeneratorModal(span) {
    bindCardModal();
    const modal = $('#schoolbookCardModal');
    if (!modal) return null;
    const noteInp = $('#sbCardNoteInput');
    if (noteInp) noteInp.value = cardState.customNote || '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    return refreshCardPreview();
  }

  bindSelectorUI();

  return {
    bindSelectorUI,
    openSchoolbook,
    openCardGeneratorModal,
    refreshCardPreview,
    getState: () => ({
      profile: { ...currentProfile },
      bookData: currentBookData,
      lastSavedScrollY,
      lastCard: cardState.lastRender,
    }),
  };
}
