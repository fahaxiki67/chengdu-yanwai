// 成都盐外 · 时光影集 v82 真实照片与 3D 校园同机位今昔穿越对照引擎（按需动态加载，零 Three.js 静态依赖）
// 兼容微信与 iOS WebKit：采用原生 overflow: hidden + width + ResizeObserver 同步内图全宽，不使用 CSS 裁切路径。

import {
  COMPARE_LANDMARKS,
  COMPARE_SOURCE_LABELS,
  getCompareLandmark,
  isValidCompareSource,
  resolveComparePairGrade,
  resolveCompareCamera,
} from './compare-data.js?v=88';
import { ensureWenKaiFont } from './font-loader.js?v=93';

const MAX_3D_CACHE = 8;
const COMPARE_MODEL_VERSION = 'v88';

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('图片加载失败: ' + src));
    im.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawContainImg(ctx, im, x, y, w, h) {
  const iw = im.naturalWidth || im.width || 1;
  const ih = im.naturalHeight || im.height || 1;
  const scale = Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(im, dx, dy, dw, dh);
}

function drawCoverImg(ctx, im, x, y, w, h) {
  const iw = im.naturalWidth || im.width || 1;
  const ih = im.naturalHeight || im.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
}

class CompareViewerController {
  constructor(deps) {
    this.deps = deps;
    this.root = document.getElementById('thenNowSection');
    this.cache3d = new Map(); // key -> dataUrl (LRU 上限 MAX_3D_CACHE)
    this.renderToken = 0;
    this.state = {
      id: COMPARE_LANDMARKS[0].id,
      left: COMPARE_LANDMARKS[0].defaultLeft,
      right: COMPARE_LANDMARKS[0].defaultRight,
      split: 50,
      viewId: 'front',
      gateDecouple: false,
      fullscreen: false,
      altOldPhoto: false,
    };
    this.resolvedFrames = { left: null, right: null };
    this.resizeObs = null;
    this.fsModal = null;
    this.mounted = false;
    this.dragging = false;
    this.activeDragStage = null;
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onResize = () => this.syncAllSliderWidths();
  }

  mount() {
    if (this.mounted || !this.root) return;
    this.mounted = true;
    this.root.innerHTML = this._buildShellHtml();
    this._bindEvents();
    this._setupResizeObserver();
    this._renderLandmarkTabs();
    const hasCompareParam = new URLSearchParams(location.search).has('compare');
    this._preferPrebuiltOnInit = !hasCompareParam;
    if (!hasCompareParam) {
      this._applyStateAndRender({ updateUrl: false });
    }
  }

  _buildShellHtml() {
    return `
      <div class="cmp-head">
        <div class="cmp-title-row">
          <div>
            <h3>真实照片与 3D 校园 · 今昔穿越对照</h3>
            <p class="cmp-sub">覆盖 12 处校园重点地标，支持「昔日实拍 / 昔日 3D / 今日 3D / 今日实拍」四源同位置对照；严格按实拍机位执行 A / B / C 三档分级。</p>
          </div>
          <div class="cmp-grade-pill" id="cmpGradePill" data-grade="A">A 级 · 同机位滑杆对照</div>
        </div>
        <div class="cmp-landmark-strip" id="cmpLandmarkStrip" role="tablist" aria-label="12 处重点地标切换"></div>
      </div>

      <div class="cmp-controls">
        <div class="cmp-side-ctrl">
          <span class="cmp-side-label">左侧画面</span>
          <div class="cmp-src-group" id="cmpLeftGroup" role="group" aria-label="选择左侧画面来源"></div>
        </div>
        <button type="button" class="cmp-swap-btn" id="cmpSwapBtn" title="对调左右画面" aria-label="对调左右画面">⇄ 对调</button>
        <div class="cmp-side-ctrl">
          <span class="cmp-side-label">右侧画面</span>
          <div class="cmp-src-group" id="cmpRightGroup" role="group" aria-label="选择右侧画面来源"></div>
        </div>
      </div>

      <div class="cmp-subopts" id="cmpSubOpts" hidden></div>

      <div class="cmp-stage-wrap" id="cmpStageWrap">
        <div class="cmp-loading" id="cmpLoading" hidden>
          <span class="cmp-spinner" aria-hidden="true"></span>
          <span id="cmpLoadingText">正在校准 3D 固定机位静态帧…</span>
        </div>

        <!-- A 级：原生容器宽度裁切同机位滑杆（兼容微信/iOS WebKit） -->
        <div class="compare-stage cmp-slider-stage" id="compareStage" tabindex="0" role="group" aria-label="同机位今昔拖动对比舞台">
          <img id="compareAfter" class="compare-img" alt="右侧对比画面">
          <div id="compareBeforeWrap" class="compare-before-wrap" style="width:50%;">
            <img id="compareBefore" class="compare-img compare-img-before" alt="左侧对比画面">
          </div>
          <div id="compareDivider" class="compare-divider" style="left:50%;" aria-hidden="true"><span class="compare-knob">‹ ›</span></div>
          <span id="compareLabelLeft" class="compare-tag left"></span>
          <span id="compareLabelRight" class="compare-tag right"></span>
          <input id="compareRange" class="compare-range" type="range" min="4" max="96" value="50" aria-label="左右拖动对比昔日与今日画面">
        </div>

        <!-- B 级：同地点不同拍摄角度左右并排（严禁强行滑杆叠加、严禁拉伸） -->
        <div class="cmp-sidebyside" id="cmpSideBySide" hidden>
          <div class="cmp-b-notice">同地点，不同拍摄角度 · 为避免构图错位与拉伸失真，本组合采用原比例并排对照</div>
          <div class="cmp-sbs-grid">
            <figure class="cmp-sbs-card">
              <div class="cmp-sbs-imgbox"><img id="cmpSbsLeftImg" alt="左侧画面"></div>
              <figcaption id="cmpSbsLeftCap"></figcaption>
            </figure>
            <figure class="cmp-sbs-card">
              <div class="cmp-sbs-imgbox"><img id="cmpSbsRightImg" alt="右侧画面"></div>
              <figcaption id="cmpSbsRightCap"></figcaption>
            </figure>
          </div>
        </div>

        <!-- C 级：资料尚待补充提示卡 -->
        <div class="cmp-missing-card" id="cmpMissingCard" hidden>
          <div class="cmp-missing-badge">C 级 · 资料尚待补充</div>
          <h4 id="cmpMissingTitle">此地标暂缺该时期实拍照片</h4>
          <p id="cmpMissingDesc"></p>
          <div class="cmp-missing-acts">
            <button type="button" class="btn-primary" id="cmpFallback3dBtn">先看昔日 3D ↔ 今日 3D（3D 校园还原）</button>
            <button type="button" class="btn-soft" id="cmpMissingContributeBtn">📷 补充此地标实拍老照片</button>
          </div>
        </div>
      </div>

      <div class="cmp-slider-toolbar" id="cmpSliderToolbar">
        <div class="cmp-quick-splits">
          <button type="button" class="cmp-mini-btn" id="cmpFullLeftBtn">全览左侧</button>
          <button type="button" class="cmp-mini-btn" id="cmpReset50Btn">恢复 50%</button>
          <button type="button" class="cmp-mini-btn" id="cmpFullRightBtn">全览右侧</button>
          <span class="cmp-split-readout" id="cmpSplitReadout">50%</span>
        </div>
        <button type="button" class="cmp-mini-btn" id="cmpFullscreenBtn">⛶ 全屏查看</button>
      </div>

      <div class="cmp-action-bar" id="cmpActionBar">
        <button type="button" class="cmp-act-btn primary" id="cmpWalkHereBtn">🚶 走到这里</button>
        <button type="button" class="cmp-act-btn" id="cmpSwitchEraBtn">🕰 切换年代</button>
        <button type="button" class="cmp-act-btn" id="cmpViewPhotosBtn">📷 查看实拍</button>
        <button type="button" class="cmp-act-btn" id="cmpSaveCardBtn">🖼 保存今昔纪念图</button>
        <button type="button" class="cmp-act-btn" id="cmpShareBtn">🔗 分享给老同学</button>
      </div>

      <div class="cmp-meta-card" id="cmpMetaCard">
        <p id="compareTip" class="compare-tip"></p>
        <div class="cmp-meta-grid" id="cmpMetaGrid"></div>
        <div class="cmp-meta-foot">
          <span id="cmpMissingFootNote" class="cmp-missing-foot"></span>
          <button type="button" class="cmp-link-btn" id="cmpContributeFootBtn">📷 补充此地标实拍老照片</button>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    const q = (id) => document.getElementById(id);
    const stage = q('compareStage');
    const range = q('compareRange');

    if (range) {
      range.addEventListener('input', () => this.setSplit(Number(range.value), true));
      range.addEventListener('change', () => this.setSplit(Number(range.value), true));
    }
    if (stage) {
      stage.addEventListener('pointerdown', (e) => {
        if (e.target === range) return;
        this.dragging = true;
        this.activeDragStage = stage;
        this._updateSplitFromPointer(e.clientX, stage);
      });
      stage.addEventListener('keydown', (e) => this._handleStageArrowKey(e));
    }

    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);

    q('cmpSwapBtn')?.addEventListener('click', () => {
      const tmp = this.state.left;
      this.state.left = this.state.right;
      this.state.right = tmp;
      this._applyStateAndRender({ updateUrl: true });
    });

    q('cmpFullLeftBtn')?.addEventListener('click', () => this.setSplit(96, true));
    q('cmpReset50Btn')?.addEventListener('click', () => this.setSplit(50, true));
    q('cmpFullRightBtn')?.addEventListener('click', () => this.setSplit(4, true));
    q('cmpFullscreenBtn')?.addEventListener('click', () => this.openFullscreen());

    q('cmpFallback3dBtn')?.addEventListener('click', () => {
      this.state.left = 'old3d';
      this.state.right = 'new3d';
      this.state.split = 50;
      this._applyStateAndRender({ updateUrl: true });
    });

    const openContributeForCurrent = () => {
      const lm = getCompareLandmark(this.state.id);
      if (typeof this.deps.openSiteContribute === 'function') {
        this.deps.openSiteContribute({
          tab: 'photo',
          place: lm.name,
          landmarkId: lm.id,
          template: 'old_photo',
          hint: `补充「${lm.name}」实拍照片（可附拍摄年份与拍摄方位）`,
        });
      }
    };
    q('cmpMissingContributeBtn')?.addEventListener('click', openContributeForCurrent);
    q('cmpContributeFootBtn')?.addEventListener('click', openContributeForCurrent);

    q('cmpWalkHereBtn')?.addEventListener('click', () => this.walkToCurrentLandmark());
    q('cmpSwitchEraBtn')?.addEventListener('click', () => this.quickToggleEra());
    q('cmpViewPhotosBtn')?.addEventListener('click', () => this.openLandmarkRealPhotos());
    q('cmpSaveCardBtn')?.addEventListener('click', () => this.exportCompareMemoryImage());
    q('cmpShareBtn')?.addEventListener('click', () => this.copyShareLink());

    // B 级并排点击大图查看
    const openSbsLightbox = (side) => {
      const fr = this.resolvedFrames[side];
      if (!fr || !fr.src || fr.src.startsWith('data:')) return;
      const photos = this.deps.getPhotos ? this.deps.getPhotos() : [];
      const found = photos.find((p) => p.p === fr.src);
      if (found && typeof this.deps.openLightbox === 'function') {
        this.deps.openLightbox([found], 0, { prevSearch: location.search });
      }
    };
    q('cmpSbsLeftImg')?.addEventListener('click', () => openSbsLightbox('left'));
    q('cmpSbsRightImg')?.addEventListener('click', () => openSbsLightbox('right'));
  }

  _setupResizeObserver() {
    const stage = document.getElementById('compareStage');
    if (stage && typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.syncAllSliderWidths());
      this.resizeObs.observe(stage);
    }
  }

  _handlePointerMove(e) {
    if (!this.dragging || !this.activeDragStage) return;
    this._updateSplitFromPointer(e.clientX, this.activeDragStage);
  }

  _handlePointerUp() {
    this.dragging = false;
    this.activeDragStage = null;
  }

  _handleStageArrowKey(e) {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.setSplit(this.state.split - step, true);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.setSplit(this.state.split + step, true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      this.setSplit(4, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      this.setSplit(96, true);
    } else if (e.key === '0' || e.key === '5') {
      e.preventDefault();
      this.setSplit(50, true);
    }
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape' && this.state.fullscreen) {
      e.preventDefault();
      this.closeFullscreen();
    }
  }

  _updateSplitFromPointer(clientX, stageEl) {
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    this.setSplit(pct, true);
  }

  syncAllSliderWidths() {
    const pairs = [
      [document.getElementById('compareStage'), document.getElementById('compareBefore')],
      [document.getElementById('cmpFsStage'), document.getElementById('cmpFsBefore')],
    ];
    for (const [st, im] of pairs) {
      if (st && im) {
        const w = st.clientWidth;
        if (w > 20) im.style.width = `${w}px`;
      }
    }
  }

  setSplit(val, updateUrl = false) {
    const pct = Math.max(4, Math.min(96, Math.round(Number(val) || 50)));
    this.state.split = pct;
    this.syncAllSliderWidths();
    const applyOne = (wrapId, divId, rangeId) => {
      const wrap = document.getElementById(wrapId);
      const div = document.getElementById(divId);
      const rng = document.getElementById(rangeId);
      if (wrap) wrap.style.width = `${pct}%`;
      if (div) div.style.left = `${pct}%`;
      if (rng && Number(rng.value) !== pct) rng.value = String(pct);
    };
    applyOne('compareBeforeWrap', 'compareDivider', 'compareRange');
    applyOne('cmpFsBeforeWrap', 'cmpFsDivider', 'cmpFsRange');
    const ro = document.getElementById('cmpSplitReadout');
    if (ro) ro.textContent = `${pct}%`;
    const fsRo = document.getElementById('cmpFsSplitReadout');
    if (fsRo) fsRo.textContent = `${pct}%`;
    if (updateUrl) this._syncUrl();
  }

  _renderLandmarkTabs() {
    const strip = document.getElementById('cmpLandmarkStrip');
    if (!strip) return;
    strip.innerHTML = COMPARE_LANDMARKS.map((lm) => {
      const active = lm.id === this.state.id ? ' active' : '';
      const prioTag = lm.priority === 1 ? '<span class="cmp-prio-dot">重点</span>' : '';
      return `<button type="button" role="tab" aria-selected="${lm.id === this.state.id}" class="cmp-lm-tab${active}" data-cmp-id="${lm.id}">${prioTag}${escapeHtml(lm.shortName)}<span class="cmp-lm-grade g-${lm.grade}">${lm.grade}</span></button>`;
    }).join('');
    strip.querySelectorAll('[data-cmp-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lm = getCompareLandmark(btn.dataset.cmpId);
        this.selectLandmark(lm.id, { updateUrl: true });
      });
    });
  }

  _renderSourceGroups(lm) {
    const renderGroup = (elId, side) => {
      const box = document.getElementById(elId);
      if (!box) return;
      const cur = this.state[side];
      box.innerHTML = ['oldphoto', 'old3d', 'new3d', 'newphoto'].map((src) => {
        const missing = (src === 'oldphoto' && !lm.oldPhoto) || (src === 'newphoto' && !lm.newPhoto);
        const active = cur === src ? ' active' : '';
        const missCls = missing ? ' is-missing' : '';
        const label = COMPARE_SOURCE_LABELS[src] + (missing ? '·缺' : '');
        return `<button type="button" class="cmp-src-btn${active}${missCls}" data-side="${side}" data-src="${src}" aria-pressed="${cur === src}">${escapeHtml(label)}</button>`;
      }).join('');
      box.querySelectorAll('.cmp-src-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._preferPrebuiltOnInit = false;
          this.state[btn.dataset.side] = btn.dataset.src;
          this._applyStateAndRender({ updateUrl: true });
        });
      });
    };
    renderGroup('cmpLeftGroup', 'left');
    renderGroup('cmpRightGroup', 'right');
  }

  _renderSubOptions(lm) {
    const box = document.getElementById('cmpSubOpts');
    if (!box) return;
    const parts = [];
    if (Array.isArray(lm.multiViews) && lm.multiViews.length) {
      const btns = lm.multiViews.map((mv) => {
        const act = mv.id === this.state.viewId ? ' active' : '';
        return `<button type="button" class="cmp-sub-btn${act}" data-view-id="${mv.id}">${escapeHtml(mv.label)}</button>`;
      }).join('');
      const mvLabel = lm.multiViewsLabel || '机位切换：';
      parts.push(`<div class="cmp-sub-group"><span class="cmp-sub-lbl">${escapeHtml(mvLabel)}</span>${btns}</div>`);
    }
    if (lm.supportsGateDecouple) {
      const checked = this.state.gateDecouple ? ' checked' : '';
      parts.push(`<label class="cmp-decouple-chk"><input type="checkbox" id="cmpGateDecoupleChk"${checked}> 昔日校园＋牌坊校门共存态（2015–2020 校门与年代解耦）</label>`);
    }
    if (lm.oldPhoto?.altSrc && (this.state.left === 'oldphoto' || this.state.right === 'oldphoto')) {
      parts.push(`<button type="button" class="cmp-sub-btn${this.state.altOldPhoto ? ' active' : ''}" id="cmpAltPhotoBtn">${this.state.altOldPhoto ? '已切至辅图 · 切回主图' : '切换另一张同地标老照片'}</button>`);
    }
    if (!parts.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML = parts.join('');
    box.querySelectorAll('[data-view-id]').forEach((b) => {
      b.addEventListener('click', () => {
        this.state.viewId = b.dataset.viewId;
        this._applyStateAndRender({ updateUrl: true });
      });
    });
    const chk = document.getElementById('cmpGateDecoupleChk');
    if (chk) {
      chk.addEventListener('change', () => {
        this.state.gateDecouple = chk.checked;
        this._applyStateAndRender({ updateUrl: true });
      });
    }
    const altBtn = document.getElementById('cmpAltPhotoBtn');
    if (altBtn) {
      altBtn.addEventListener('click', () => {
        this.state.altOldPhoto = !this.state.altOldPhoto;
        this._applyStateAndRender({ updateUrl: false });
      });
    }
  }

  _cacheKey(lm, src, cam, partnerSrc = '') {
    const pos = cam.pos.map((n) => Number(n).toFixed(2)).join(',');
    const tgt = cam.tgt.map((n) => Number(n).toFixed(2)).join(',');
    return `${COMPARE_MODEL_VERSION}|${lm.id}|${src}|${partnerSrc || '-'}|${this.state.viewId}|${cam.era}|${cam.gate}|${cam.weather || 'sunny'}|${pos}|${tgt}|${cam.fov || 46}|${cam.simMin || 615}`;
  }

  _getCached3d(key) {
    if (!this.cache3d.has(key)) return null;
    const v = this.cache3d.get(key);
    this.cache3d.delete(key);
    this.cache3d.set(key, v);
    return v;
  }

  _setCached3d(key, dataUrl) {
    if (this.cache3d.has(key)) this.cache3d.delete(key);
    this.cache3d.set(key, dataUrl);
    while (this.cache3d.size > MAX_3D_CACHE) {
      const oldest = this.cache3d.keys().next().value;
      this.cache3d.delete(oldest);
    }
  }

  clearCache() {
    this.cache3d.clear();
  }

  async _resolveSingleSource(lm, src, partnerSrc) {
    if (src === 'oldphoto') {
      if (!lm.oldPhoto) return { missing: true, src: '', label: `${lm.shortName} · 昔日实拍（待补充）`, is3d: false, year: '待补充', yearBasis: lm.missingNote };
      const p = (this.state.altOldPhoto && lm.oldPhoto.altSrc) ? lm.oldPhoto.altSrc : lm.oldPhoto.src;
      return {
        missing: false,
        src: p,
        label: `${lm.oldPhoto.year} · ${COMPARE_SOURCE_LABELS.oldphoto}`,
        caption: lm.oldPhoto.caption,
        year: lm.oldPhoto.year,
        yearBasis: lm.oldPhoto.yearBasis,
        is3d: false,
      };
    }
    if (src === 'newphoto') {
      if (!lm.newPhoto) return { missing: true, src: '', label: `${lm.shortName} · 今日实拍（待补充）`, is3d: false, year: '待补充', yearBasis: lm.missingNote };
      return {
        missing: false,
        src: lm.newPhoto.src,
        label: `${lm.newPhoto.year} · ${COMPARE_SOURCE_LABELS.newphoto}`,
        caption: lm.newPhoto.caption,
        year: lm.newPhoto.year,
        yearBasis: lm.newPhoto.yearBasis,
        is3d: false,
      };
    }

    // 3D 校园静态帧：通过唯一 WebGLRenderer 按需捕获，绝不新建第二个渲染器
    const cam = resolveCompareCamera(lm, src, {
      viewId: this.state.viewId,
      gateDecouple: this.state.gateDecouple,
      partnerSrc,
    });
    const eraText = src === 'old3d'
      ? (this.state.gateDecouple && lm.supportsGateDecouple ? '昔日校园＋牌坊校门（3D 校园还原）' : '昔日 3D 校园还原')
      : '今日 3D 校园还原';
    const key = this._cacheKey(lm, src, cam, partnerSrc);
    const cached = this._getCached3d(key);
    if (cached) {
      return { missing: false, src: cached, label: eraText, caption: `${lm.name} · ${eraText}`, year: src === 'old3d' ? '昔日盐外（2011–2020）' : '今日盐外（2021–2026）', yearBasis: '由本站唯一 3D 渲染器固定同机位实时捕获静态帧', is3d: true, cam };
    }

    // 若尚未加载 3D 且本次为默认视图初开（非主动点击切换/非跨地标实时请求），优先用预置同机位静态图实现 0 成本瞬开、不提前加载 Three.js
    const campusReady = window.__yanwaiCampus3D?.getState?.()?.state === 'ready';
    const prebuiltFb = src === 'old3d' ? lm.fallback3dOld : lm.fallback3dNew;
    if (!campusReady && prebuiltFb && this._preferPrebuiltOnInit) {
      return {
        missing: false,
        src: prebuiltFb,
        label: eraText,
        caption: `${lm.name} · ${eraText}`,
        year: src === 'old3d' ? '昔日盐外（2011–2020）' : '今日盐外（2021–2026）',
        yearBasis: '3D 校园同机位静态渲染帧（不提前加载 3D 引擎，切其他机位按需单渲染器实时捕获）',
        is3d: true,
        cam,
      };
    }

    // 若设备无 WebGL 且有预置静态 3D 对照图，优先降级展示预置图
    if (window.__yanwaiWebglFailed) {
      const fb = src === 'old3d' ? lm.fallback3dOld : lm.fallback3dNew;
      if (fb) {
        return { missing: false, src: fb, label: eraText, caption: `${lm.name} · ${eraText}`, year: src === 'old3d' ? '昔日盐外' : '今日盐外', yearBasis: 'WebGL 降级静态渲染参考图', is3d: true, cam };
      }
      return { missing: true, src: '', label: `${eraText}（当前设备不支持 WebGL）`, is3d: true, year: '—', yearBasis: '当前浏览器未启用 WebGL' };
    }

    const ok = await this.deps.ensureCampusInitialized({ isInitialCampusEntry: false });
    if (!ok || !window.__yanwaiCompare3D || typeof window.__yanwaiCompare3D.captureFrame !== 'function') {
      const fb = src === 'old3d' ? lm.fallback3dOld : lm.fallback3dNew;
      if (fb) {
        return { missing: false, src: fb, label: eraText, caption: `${lm.name} · ${eraText}`, year: src === 'old3d' ? '昔日盐外' : '今日盐外', yearBasis: '3D 校园预置同机位静态帧', is3d: true, cam };
      }
      return { missing: true, src: '', label: `${eraText}（捕获失败）`, is3d: true, year: '—', yearBasis: '3D 渲染引擎暂不可用' };
    }

    const dataUrl = await window.__yanwaiCompare3D.captureFrame(cam);
    if (dataUrl) {
      this._setCached3d(key, dataUrl);
      return { missing: false, src: dataUrl, label: eraText, caption: `${lm.name} · ${eraText}`, year: src === 'old3d' ? '昔日盐外（2011–2020）' : '今日盐外（2021–2026）', yearBasis: '由本站唯一 3D 渲染器固定同机位捕获静态帧（无双开渲染器）', is3d: true, cam };
    }
    return { missing: true, src: '', label: `${eraText}（未能捕获画面）`, is3d: true, year: '—', yearBasis: '静态帧捕获为空' };
  }

  async _applyStateAndRender({ updateUrl = false } = {}) {
    const token = ++this.renderToken;
    const lm = getCompareLandmark(this.state.id);
    if (updateUrl) this._syncUrl();

    // 更新地标高亮与左右源按钮
    this.root.querySelectorAll('.cmp-lm-tab').forEach((b) => {
      const isAct = b.dataset.cmpId === lm.id;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });
    this._renderSourceGroups(lm);
    this._renderSubOptions(lm);

    const pairGrade = resolveComparePairGrade(lm, this.state.left, this.state.right);
    const pill = document.getElementById('cmpGradePill');
    if (pill) {
      pill.dataset.grade = pairGrade;
      pill.textContent = pairGrade === 'A'
        ? `A 级 · 同机位滑杆对照（${lm.anchors.length} 处参照点）`
        : (pairGrade === 'B' ? 'B 级 · 同地点，不同拍摄角度（并排对照）' : 'C 级 · 资料尚待补充');
    }

    const stage = document.getElementById('compareStage');
    const sbs = document.getElementById('cmpSideBySide');
    const missCard = document.getElementById('cmpMissingCard');
    const sliderBar = document.getElementById('cmpSliderToolbar');
    const loading = document.getElementById('cmpLoading');

    const need3d = (this.state.left === 'old3d' || this.state.left === 'new3d' || this.state.right === 'old3d' || this.state.right === 'new3d');
    if (pairGrade === 'C') {
      if (loading) loading.hidden = true;
      if (stage) stage.hidden = true;
      if (sbs) sbs.hidden = true;
      if (sliderBar) sliderBar.hidden = true;
      if (missCard) missCard.hidden = false;
      const missingWhich = (this.state.left === 'oldphoto' || this.state.right === 'oldphoto') && !lm.oldPhoto
        ? '昔日实拍' : '今日实拍';
      const mt = document.getElementById('cmpMissingTitle');
      const md = document.getElementById('cmpMissingDesc');
      if (mt) mt.textContent = `「${lm.name}」暂缺${missingWhich}照片`;
      if (md) md.textContent = lm.missingNote || '站内暂缺该时期实拍原图，可先切换「昔日 3D ↔ 今日 3D（3D 校园还原）」查看，也欢迎校友投稿补充。';
      this.resolvedFrames = { left: null, right: null };
      this._renderMeta(lm, pairGrade, null, null);
      return;
    }

    if (missCard) missCard.hidden = true;
    if (loading) {
      loading.hidden = !need3d;
      const lt = document.getElementById('cmpLoadingText');
      if (lt) lt.textContent = `正在以单渲染器固定机位生成「${lm.shortName}」3D 静态帧…`;
    }

    // 顺序解析左右帧（涉及 3D 时严格串行使用唯一渲染器，零并发竞态）
    const leftFrame = await this._resolveSingleSource(lm, this.state.left, this.state.right);
    if (token !== this.renderToken) return;
    const rightFrame = await this._resolveSingleSource(lm, this.state.right, this.state.left);
    if (token !== this.renderToken) return;

    if (loading) loading.hidden = true;
    this.resolvedFrames = { left: leftFrame, right: rightFrame };

    if (leftFrame.missing || rightFrame.missing) {
      if (stage) stage.hidden = true;
      if (sbs) sbs.hidden = true;
      if (sliderBar) sliderBar.hidden = true;
      if (missCard) missCard.hidden = false;
      const md = document.getElementById('cmpMissingDesc');
      if (md) md.textContent = lm.missingNote;
      this._renderMeta(lm, 'C', leftFrame, rightFrame);
      return;
    }

    if (pairGrade === 'A') {
      if (stage) stage.hidden = false;
      if (sbs) sbs.hidden = true;
      if (sliderBar) sliderBar.hidden = false;
      const imgB = document.getElementById('compareBefore');
      const imgA = document.getElementById('compareAfter');
      const lblL = document.getElementById('compareLabelLeft');
      const lblR = document.getElementById('compareLabelRight');
      if (imgB) { imgB.src = leftFrame.src; imgB.alt = leftFrame.label; }
      if (imgA) { imgA.src = rightFrame.src; imgA.alt = rightFrame.label; }
      if (lblL) lblL.textContent = leftFrame.label;
      if (lblR) lblR.textContent = rightFrame.label;
      this.setSplit(this.state.split, false);
      requestAnimationFrame(() => this.syncAllSliderWidths());
    } else {
      // B 级：左右并排，严禁强行滑杆叠加
      if (stage) stage.hidden = true;
      if (sbs) sbs.hidden = false;
      if (sliderBar) sliderBar.hidden = true;
      const li = document.getElementById('cmpSbsLeftImg');
      const ri = document.getElementById('cmpSbsRightImg');
      const lc = document.getElementById('cmpSbsLeftCap');
      const rc = document.getElementById('cmpSbsRightCap');
      if (li) { li.src = leftFrame.src; li.alt = leftFrame.label; }
      if (ri) { ri.src = rightFrame.src; ri.alt = rightFrame.label; }
      if (lc) lc.innerHTML = `<strong>${escapeHtml(leftFrame.label)}</strong><span>${escapeHtml(leftFrame.caption || '')}</span>`;
      if (rc) rc.innerHTML = `<strong>${escapeHtml(rightFrame.label)}</strong><span>${escapeHtml(rightFrame.caption || '')}</span>`;
    }

    this._renderMeta(lm, pairGrade, leftFrame, rightFrame);
    if (this.state.fullscreen) this._syncFullscreenContent(lm, pairGrade);
  }

  _renderMeta(lm, pairGrade, leftFrame, rightFrame) {
    const tip = document.getElementById('compareTip');
    const grid = document.getElementById('cmpMetaGrid');
    const footNote = document.getElementById('cmpMissingFootNote');
    if (tip) tip.textContent = lm.description;
    if (footNote) footNote.textContent = lm.missingNote;
    if (!grid) return;

    const anchorItems = (lm.anchors || []).map((a) => `<li>${escapeHtml(a)}</li>`).join('');
    const leftBasis = leftFrame ? `${leftFrame.year} · ${leftFrame.yearBasis}` : (lm.oldPhoto?.yearBasis || '待补充');
    const rightBasis = rightFrame ? `${rightFrame.year} · ${rightFrame.yearBasis}` : (lm.newPhoto?.yearBasis || '待补充');

    grid.innerHTML = `
      <div class="cmp-meta-box">
        <h5>固定建筑 / 场地参照点（${lm.anchors.length} 处）</h5>
        <ul class="cmp-anchor-list">${anchorItems}</ul>
      </div>
      <div class="cmp-meta-box">
        <h5>画面来源与拍摄年份依据</h5>
        <p><strong>左侧：</strong>${escapeHtml(leftBasis)}</p>
        <p><strong>右侧：</strong>${escapeHtml(rightBasis)}</p>
        <p><strong>当前分级：</strong>${pairGrade === 'A' ? 'A 级（同机位滑杆对照）' : (pairGrade === 'B' ? 'B 级（同地点，不同拍摄角度）' : 'C 级（资料尚待补充）')}</p>
      </div>
    `;
  }

  selectLandmark(id, opts = {}) {
    this._preferPrebuiltOnInit = false;
    const lm = getCompareLandmark(id);
    this.state.id = lm.id;
    this.state.left = isValidCompareSource(opts.left) ? opts.left : lm.defaultLeft;
    this.state.right = isValidCompareSource(opts.right) ? opts.right : lm.defaultRight;
    this.state.split = Number.isFinite(Number(opts.split)) ? Math.max(4, Math.min(96, Math.round(Number(opts.split)))) : 50;
    this.state.viewId = opts.viewId || 'front';
    this.state.gateDecouple = Boolean(opts.gateDecouple && lm.supportsGateDecouple);
    this.state.altOldPhoto = false;
    this._applyStateAndRender({ updateUrl: opts.updateUrl !== false });
  }

  applyFromUrlParams(q) {
    const id = q.get('compare');
    if (!id) return false;
    const lm = getCompareLandmark(id);
    const left = isValidCompareSource(q.get('left')) ? q.get('left') : lm.defaultLeft;
    const right = isValidCompareSource(q.get('right')) ? q.get('right') : lm.defaultRight;
    const splitRaw = Number(q.get('split'));
    const split = Number.isFinite(splitRaw) && splitRaw >= 4 && splitRaw <= 96 ? Math.round(splitRaw) : 50;
    const viewId = q.get('cview') || 'front';
    const gateDecouple = q.get('cgate') === 'arch';
    this.selectLandmark(lm.id, { left, right, split, viewId, gateDecouple, updateUrl: false });
    return true;
  }

  buildShareUrl() {
    const u = new URL(location.href);
    u.search = '';
    u.hash = '';
    u.searchParams.set('compare', this.state.id);
    u.searchParams.set('left', this.state.left);
    u.searchParams.set('right', this.state.right);
    u.searchParams.set('split', String(this.state.split));
    if (this.state.viewId && this.state.viewId !== 'front') u.searchParams.set('cview', this.state.viewId);
    if (this.state.gateDecouple) u.searchParams.set('cgate', 'arch');
    return u.toString();
  }

  _syncUrl() {
    if (typeof history.replaceState !== 'function') return;
    if (this.deps.getActiveViewName && this.deps.getActiveViewName() !== 'history') return;
    const u = new URL(this.buildShareUrl());
    try {
      history.replaceState({ ywRoute: 'compare', compare: this.state.id }, '', u.pathname + u.search);
    } catch (_) {}
  }

  async walkToCurrentLandmark() {
    const lm = getCompareLandmark(this.state.id);
    const ok = await this.deps.ensureCampusInitialized({ isInitialCampusEntry: false });
    if (!ok) return;
    const cam = resolveCompareCamera(lm, this.state.right === 'new3d' ? 'new3d' : 'old3d', {
      viewId: this.state.viewId,
      gateDecouple: this.state.gateDecouple,
    });
    if (typeof window.__yanwaiJumpTo3DTarget === 'function' && cam) {
      window.__yanwaiJumpTo3DTarget({
        cam: cam.pos,
        tgt: cam.tgt,
        era: cam.era,
        gate: cam.gate,
        time: cam.simMin || 615,
      }, false);
    }
  }

  quickToggleEra() {
    if ((this.state.left === 'old3d' && this.state.right === 'new3d') || (this.state.left === 'new3d' && this.state.right === 'old3d')) {
      const t = this.state.left;
      this.state.left = this.state.right;
      this.state.right = t;
    } else {
      this.state.left = 'old3d';
      this.state.right = 'new3d';
    }
    this._applyStateAndRender({ updateUrl: true });
  }

  openLandmarkRealPhotos() {
    const lm = getCompareLandmark(this.state.id);
    if (typeof this.deps.openPlacePhotos === 'function') {
      this.deps.openPlacePhotos(lm.placeKey);
    } else if (typeof this.deps.showView === 'function') {
      this.deps.showView('places');
    }
  }

  async copyShareLink() {
    const url = this.buildShareUrl();
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      try { copied = document.execCommand('copy'); } catch (_) {}
      ta.remove();
    }
    const btn = document.getElementById('cmpShareBtn');
    if (btn) {
      const old = btn.textContent;
      btn.textContent = copied ? '✓ 已复制今昔链接' : '链接已更新至地址栏';
      setTimeout(() => { btn.textContent = old; }, 2200);
    }
    this._syncUrl();
    return url;
  }

  async exportCompareMemoryImage() {
    const lm = getCompareLandmark(this.state.id);
    const pairGrade = resolveComparePairGrade(lm, this.state.left, this.state.right);
    const lf = this.resolvedFrames.left;
    const rf = this.resolvedFrames.right;
    if (!lf || !rf || lf.missing || rf.missing) {
      this.state.left = 'old3d';
      this.state.right = 'new3d';
      await this._applyStateAndRender({ updateUrl: false });
    }
    const fL = this.resolvedFrames.left;
    const fR = this.resolvedFrames.right;
    if (!fL?.src || !fR?.src) return null;

    try { await ensureWenKaiFont(); } catch (_) {}
    try { if (document.fonts?.ready) await document.fonts.ready; } catch (_) {}
    const [imL, imR] = await Promise.all([loadImg(fL.src), loadImg(fR.src)]);

    const W = 1200, H = 900;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 暖米白纸张底色
    ctx.fillStyle = '#F6F1E6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#D9CEB8';
    ctx.lineWidth = 3;
    roundRect(ctx, 20, 20, W - 40, H - 40, 18);
    ctx.stroke();

    // 顶部标题区
    ctx.fillStyle = '#244F45';
    ctx.font = '600 32px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText(`成都盐外 · 今昔穿越对照｜${lm.name}`, 48, 76);

    ctx.fillStyle = '#7D3C2E';
    ctx.font = '400 18px "YanwaiWenKai", serif';
    const gTxt = pairGrade === 'A' ? 'A 级 · 同机位对照' : 'B 级 · 同地点不同角度并排';
    ctx.fillText(`${gTxt} · 机场路土桥段 76 号`, 48, 110);

    // 画面绘制区（A 级按当前 split 合成滑杆叠图，B 级双框等比原图绝不拉伸）
    const sx = 48, sy = 136, sw = W - 96, sh = 580;
    if (pairGrade === 'A') {
      ctx.save();
      roundRect(ctx, sx, sy, sw, sh, 14);
      ctx.clip();
      drawCoverImg(ctx, imR, sx, sy, sw, sh);
      const cutW = Math.round(sw * (this.state.split / 100));
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, cutW, sh);
      ctx.clip();
      drawCoverImg(ctx, imL, sx, sy, sw, sh);
      ctx.restore();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(sx + cutW - 2, sy, 4, sh);
      ctx.restore();
    } else {
      const gap = 22;
      const bw = Math.floor((sw - gap) / 2);
      ctx.fillStyle = '#ECE4D4';
      roundRect(ctx, sx, sy, bw, sh, 12); ctx.fill();
      roundRect(ctx, sx + bw + gap, sy, bw, sh, 12); ctx.fill();
      drawContainImg(ctx, imL, sx + 8, sy + 8, bw - 16, sh - 16);
      drawContainImg(ctx, imR, sx + bw + gap + 8, sy + 8, bw - 16, sh - 16);
    }

    // 画面底栏标签
    ctx.fillStyle = 'rgba(24,22,20,0.68)';
    roundRect(ctx, sx + 14, sy + 14, 340, 36, 18); ctx.fill();
    roundRect(ctx, sx + sw - 354, sy + 14, 340, 36, 18); ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = '400 16px "YanwaiWenKai", sans-serif';
    ctx.fillText(fL.label.slice(0, 22), sx + 28, sy + 38);
    ctx.textAlign = 'right';
    ctx.fillText(fR.label.slice(0, 22), sx + sw - 28, sy + 38);
    ctx.textAlign = 'left';

    // 底部说明与留白寄语
    ctx.fillStyle = '#2A2622';
    ctx.font = '400 20px "YanwaiWenKai", serif';
    ctx.fillText(lm.description.slice(0, 52), 48, 760);
    if (lm.description.length > 52) {
      ctx.fillText(lm.description.slice(52, 104), 48, 792);
    }
    ctx.fillStyle = '#6B6257';
    ctx.font = '400 15px sans-serif';
    ctx.fillText('成都盐外 · 时光影集（老校友自发公益制作）  https://fahaxiki67.github.io/chengdu-yanwai/', 48, 846);

    const dataUrl = cv.toDataURL('image/png');
    window.__yanwaiLastCompareCard = { id: lm.id, width: W, height: H, bytes: dataUrl.length, grade: pairGrade };

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `成都盐外_今昔对照_${lm.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    const btn = document.getElementById('cmpSaveCardBtn');
    if (btn) {
      const old = btn.textContent;
      btn.textContent = '✓ 已导出纪念图 PNG';
      setTimeout(() => { btn.textContent = old; }, 2200);
    }
    return dataUrl;
  }

  openFullscreen() {
    const lm = getCompareLandmark(this.state.id);
    const pairGrade = resolveComparePairGrade(lm, this.state.left, this.state.right);
    if (pairGrade !== 'A') return;
    if (!this.fsModal) {
      const el = document.createElement('div');
      el.className = 'cmp-fs-modal';
      el.id = 'cmpFsModal';
      el.innerHTML = `
        <div class="cmp-fs-inner">
          <div class="cmp-fs-bar">
            <strong id="cmpFsTitle"></strong>
            <div class="cmp-fs-acts">
              <button type="button" class="cmp-mini-btn" id="cmpFsResetBtn">恢复 50%</button>
              <span class="cmp-split-readout" id="cmpFsSplitReadout">50%</span>
              <button type="button" class="cmp-mini-btn" id="cmpFsCloseBtn">✕ 退出全屏</button>
            </div>
          </div>
          <div class="compare-stage cmp-fs-stage" id="cmpFsStage" tabindex="0">
            <img id="cmpFsAfter" class="compare-img" alt="右侧对比画面">
            <div id="cmpFsBeforeWrap" class="compare-before-wrap" style="width:50%;">
              <img id="cmpFsBefore" class="compare-img compare-img-before" alt="左侧对比画面">
            </div>
            <div id="cmpFsDivider" class="compare-divider" style="left:50%;" aria-hidden="true"><span class="compare-knob">‹ ›</span></div>
            <span id="cmpFsLabelLeft" class="compare-tag left"></span>
            <span id="cmpFsLabelRight" class="compare-tag right"></span>
            <input id="cmpFsRange" class="compare-range" type="range" min="4" max="96" value="50" aria-label="全屏左右拖动对比">
          </div>
        </div>
      `;
      document.body.appendChild(el);
      this.fsModal = el;
      const fsStage = document.getElementById('cmpFsStage');
      const fsRange = document.getElementById('cmpFsRange');
      fsRange?.addEventListener('input', () => this.setSplit(Number(fsRange.value), true));
      fsStage?.addEventListener('pointerdown', (e) => {
        if (e.target === fsRange) return;
        this.dragging = true;
        this.activeDragStage = fsStage;
        this._updateSplitFromPointer(e.clientX, fsStage);
      });
      fsStage?.addEventListener('keydown', (e) => this._handleStageArrowKey(e));
      document.getElementById('cmpFsResetBtn')?.addEventListener('click', () => this.setSplit(50, true));
      document.getElementById('cmpFsCloseBtn')?.addEventListener('click', () => this.closeFullscreen());
      el.addEventListener('click', (e) => { if (e.target === el) this.closeFullscreen(); });
      if (fsStage && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => this.syncAllSliderWidths()).observe(fsStage);
      }
    }
    this.state.fullscreen = true;
    this.fsModal.classList.add('open');
    this._syncFullscreenContent(lm, pairGrade);
    requestAnimationFrame(() => this.syncAllSliderWidths());
  }

  _syncFullscreenContent(lm, pairGrade) {
    if (!this.fsModal || pairGrade !== 'A') return;
    const fL = this.resolvedFrames.left;
    const fR = this.resolvedFrames.right;
    if (!fL || !fR) return;
    const t = document.getElementById('cmpFsTitle');
    if (t) t.textContent = `${lm.name} · 同机位今昔对照`;
    const imB = document.getElementById('cmpFsBefore');
    const imA = document.getElementById('cmpFsAfter');
    const lL = document.getElementById('cmpFsLabelLeft');
    const lR = document.getElementById('cmpFsLabelRight');
    if (imB) imB.src = fL.src;
    if (imA) imA.src = fR.src;
    if (lL) lL.textContent = fL.label;
    if (lR) lR.textContent = fR.label;
    this.setSplit(this.state.split, false);
  }

  closeFullscreen() {
    this.state.fullscreen = false;
    if (this.fsModal) this.fsModal.classList.remove('open');
  }

  getDebugState() {
    const lm = getCompareLandmark(this.state.id);
    return {
      ...this.state,
      pairGrade: resolveComparePairGrade(lm, this.state.left, this.state.right),
      cacheSize: this.cache3d.size,
      maxCache: MAX_3D_CACHE,
      landmarkCount: COMPARE_LANDMARKS.length,
      anchorsCount: lm.anchors.length,
      leftReady: Boolean(this.resolvedFrames.left && !this.resolvedFrames.left.missing),
      rightReady: Boolean(this.resolvedFrames.right && !this.resolvedFrames.right.missing),
    };
  }
}

let singleton = null;

export function initCompareViewer(deps) {
  if (!singleton) {
    singleton = new CompareViewerController(deps);
  }
  singleton.mount();
  window.__yanwaiCompareViewer = singleton;
  window.__yanwaiSyncCompare = () => singleton.syncAllSliderWidths();
  return singleton;
}
