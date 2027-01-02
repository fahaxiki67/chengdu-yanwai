// 成都盐外 · v92 沉浸式校园回忆路线与 20 秒放学示范片段 UI 控制器（含手机单行导览条、尾幕温情浮层、路线选择面板与无 WebGL 图文降级）
// 严守：复用底缘空间、不增加顶部工具栏、手机端单行 `02/08 站点 ‹ 暂停 › ⋯`、暖米白纸张风格与深色模式适配。

import { MEMORY_ROUTES, getMemoryRouteById } from './memory-route-data.js?v=92';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function createMemoryRouteUI(handlers) {
  const stage = document.getElementById('stage');

  // 1) 路线进行中的单行底部控制条 + 站点回忆字幕条（放在 #stage 内底部，零增顶栏）
  let deck = document.getElementById('memoryRouteDeck');
  if (!deck && stage) {
    deck = document.createElement('div');
    deck.id = 'memoryRouteDeck';
    deck.className = 'mroute-deck';
    deck.hidden = true;
    deck.innerHTML = `
      <div id="mrouteCaption" class="mroute-caption" aria-live="polite">
        <div class="mroute-cap-head">
          <span id="mrouteNameBadge" class="mroute-name-badge">周五，终于放学了</span>
          <span id="mrouteGradBanner" class="mroute-grad-banner" hidden></span>
        </div>
        <p id="mrouteQuote" class="mroute-quote"></p>
        <div id="mrouteInterActs" class="mroute-inter-acts"></div>
      </div>

      <div id="mrouteMoreMenu" class="mroute-more-menu" hidden>
        <button type="button" id="mrouteSwitchBtn">🧭 换条路（6 条路线＋20 秒片段）</button>
        <button type="button" id="mrouteViewBtn">👁 切换第一人称视角</button>
        <button type="button" id="mrouteReducedBtn">🖼 减少动态（静止机位）</button>
        <button type="button" id="mrouteFollowBtn" hidden>🎯 恢复自动跟随</button>
        <button type="button" id="mrouteShareBtn">🔗 复制当前路线链接</button>
        <button type="button" id="mrouteExitBtn" class="is-exit">✕ 退出路线并还原校园</button>
      </div>

      <div class="mroute-bar" role="region" aria-label="校园回忆路线控制条">
        <div class="mroute-bar-left">
          <span id="mrouteStep" class="mroute-step">01/05</span>
          <strong id="mrouteStopTitle" class="mroute-stop-title">中学部教学楼</strong>
        </div>
        <div class="mroute-bar-ctrls">
          <button type="button" id="mroutePrevBtn" aria-label="上一站" title="上一站">‹</button>
          <button type="button" id="mroutePauseBtn" title="暂停或继续">暂停</button>
          <button type="button" id="mrouteNextBtn" aria-label="下一站" title="下一站">›</button>
          <button type="button" id="mrouteSwitchInlineBtn" class="mroute-desktop-only" title="切换校园回忆路线">换条路</button>
          <button type="button" id="mrouteMoreBtn" aria-expanded="false" aria-label="更多路线操作" title="视角、换条路、静态机位、分享与退出">⋯</button>
        </div>
      </div>
    `;
    stage.appendChild(deck);
  }

  // 1b) 「重返盐外的一天」尾幕渐暗温情浮层
  let epilogue = document.getElementById('mrouteEpilogue');
  if (!epilogue && stage) {
    epilogue = document.createElement('div');
    epilogue.id = 'mrouteEpilogue';
    epilogue.className = 'mroute-epilogue';
    epilogue.hidden = true;
    epilogue.innerHTML = `
      <div class="mroute-epilogue-card">
        <span class="mroute-epilogue-tag">22:00 · 成都盐外 · 机场路土桥段 76 号</span>
        <p id="mrouteEpilogueText" class="mroute-epilogue-text"></p>
        <div class="mroute-epilogue-acts">
          <button type="button" id="mrouteEpilogueReplay" class="btn-primary">再走一遍</button>
          <button type="button" id="mrouteEpilogueWalk" class="btn-soft">留在夜色校园</button>
          <button type="button" id="mrouteEpilogueClose" class="btn-soft">收起尾幕</button>
        </div>
      </div>
    `;
    stage.appendChild(epilogue);
  }

  // 1c) 规划书第 10 页 · 20 秒放学示范片段控制条（三段独立可点击、可暂停、可跳过）
  let demoDeck = document.getElementById('dismissalDemoDeck');
  if (!demoDeck && stage) {
    demoDeck = document.createElement('div');
    demoDeck.id = 'dismissalDemoDeck';
    demoDeck.className = 'dismissal-demo-deck';
    demoDeck.hidden = true;
    demoDeck.innerHTML = `
      <div class="ddemo-caption">
        <span class="ddemo-badge">20 秒放学示范片段</span>
        <span id="ddemoClock" class="ddemo-clock">00.0 / 20s</span>
        <p id="ddemoDesc" class="ddemo-desc"></p>
      </div>
      <div class="ddemo-bar" role="region" aria-label="20 秒放学示范片段控制条">
        <div class="ddemo-segs">
          <button type="button" class="ddemo-seg-btn" data-ddemo-seg="0">0–5s 老师让行</button>
          <button type="button" class="ddemo-seg-btn" data-ddemo-seg="1">5–12s 回头等同伴</button>
          <button type="button" class="ddemo-seg-btn" data-ddemo-seg="2">12–20s 梧桐道会合</button>
        </div>
        <div class="ddemo-ctrls">
          <button type="button" id="ddemoPauseBtn">暂停</button>
          <button type="button" id="ddemoSkipBtn">跳过</button>
        </div>
      </div>
    `;
    stage.appendChild(demoDeck);
  }

  // 2) 校园回忆路线选择暖纸弹窗（含旗舰「重返盐外的一天」、五条经典路线与 20 秒放学示范片段入口）
  let picker = document.getElementById('memoryRoutePickerModal');
  if (!picker) {
    picker = document.createElement('div');
    picker.id = 'memoryRoutePickerModal';
    picker.className = 'card-modal mroute-picker-modal';
    picker.setAttribute('aria-hidden', 'true');
    picker.setAttribute('role', 'dialog');
    picker.setAttribute('aria-label', '再走一遍 · 校园回忆路线');
    picker.innerHTML = `
      <div class="card-dialog mroute-picker-dialog">
        <div class="card-dialog-head">
          <div>
            <h3>再走一遍</h3>
            <p>有些路，我们走过很多次。后来才发现，已经是最后一次。</p>
          </div>
          <button id="mroutePickerClose" type="button" class="btn-icon" aria-label="关闭">✕</button>
        </div>
        <div class="mroute-demo-banner">
          <div>
            <strong>🎬 20 秒放学示范片段</strong>
            <span>0–5s 老师侧身让行 → 5–12s 同学回头等同伴 → 12–20s 避让行人汇入梧桐道（三段可点、可暂停、可跳过）</span>
          </div>
          <button type="button" id="mrouteStartDemo20Btn" class="btn-soft">播放 20 秒片段</button>
        </div>
        <div id="mroutePickerGrid" class="mroute-picker-grid">
          ${MEMORY_ROUTES.map((r) => `
            <button type="button" class="mroute-card${r.isFlagship ? ' is-flagship' : ''}" data-mroute-id="${esc(r.id)}">
              <div class="mroute-card-cover">
                <img loading="eager" decoding="async" src="${esc(r.cover)}" alt="${esc(r.name)}">
                <span class="mroute-card-num">${esc(r.num)}</span>
                <span class="mroute-card-dur">${esc(r.durationHint)}</span>
              </div>
              <div class="mroute-card-body">
                <strong>${esc(r.num)} ${esc(r.name)}</strong>
                <p>${esc(r.subtitle)}</p>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(picker);
  }

  // 绑定控制条与弹窗事件
  if (deck && !deck.dataset.bound) {
    deck.dataset.bound = '1';
    deck.addEventListener('pointerdown', (e) => e.stopPropagation());
    deck.addEventListener('click', (e) => e.stopPropagation());

    const moreMenu = deck.querySelector('#mrouteMoreMenu');
    const moreBtn = deck.querySelector('#mrouteMoreBtn');
    const closeMore = () => {
      if (moreMenu) moreMenu.hidden = true;
      if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    };

    deck.querySelector('#mroutePrevBtn')?.addEventListener('click', () => { closeMore(); handlers.onPrev(); });
    deck.querySelector('#mrouteNextBtn')?.addEventListener('click', () => { closeMore(); handlers.onNext(); });
    deck.querySelector('#mroutePauseBtn')?.addEventListener('click', () => { closeMore(); handlers.onTogglePause(); });
    deck.querySelector('#mrouteSwitchInlineBtn')?.addEventListener('click', () => { closeMore(); openPicker(); });
    moreBtn?.addEventListener('click', () => {
      if (!moreMenu) return;
      const open = moreMenu.hidden;
      moreMenu.hidden = !open;
      moreBtn.setAttribute('aria-expanded', String(open));
    });
    deck.querySelector('#mrouteSwitchBtn')?.addEventListener('click', () => { closeMore(); openPicker(); });
    deck.querySelector('#mrouteViewBtn')?.addEventListener('click', () => { closeMore(); handlers.onToggleView(); });
    deck.querySelector('#mrouteReducedBtn')?.addEventListener('click', () => { closeMore(); handlers.onToggleReducedMotion(); });
    deck.querySelector('#mrouteFollowBtn')?.addEventListener('click', () => { closeMore(); handlers.onToggleManualFollow(); });
    deck.querySelector('#mrouteShareBtn')?.addEventListener('click', () => { closeMore(); handlers.onCopyShare(); });
    deck.querySelector('#mrouteExitBtn')?.addEventListener('click', () => { closeMore(); handlers.onExit(); });

    deck.querySelector('#mrouteInterActs')?.addEventListener('click', (e) => {
      const b = e.target?.closest?.('button[data-mr-act]');
      if (!b) return;
      handlers.onInteraction(b.dataset.mrAct);
    });

    document.addEventListener('pointerdown', (e) => {
      if (moreMenu && !moreMenu.hidden && !deck.contains(e.target)) closeMore();
    }, true);
  }

  function closePicker() {
    if (!picker) return;
    picker.classList.remove('open');
    picker.setAttribute('aria-hidden', 'true');
  }

  function openPicker(activeId = null) {
    if (!picker) return;
    picker.querySelectorAll('.mroute-card').forEach((c) => {
      c.classList.toggle('active', Boolean(activeId && c.dataset.mrouteId === activeId));
    });
    picker.classList.add('open');
    picker.setAttribute('aria-hidden', 'false');
  }

  if (picker && !picker.dataset.bound) {
    picker.dataset.bound = '1';
    picker.querySelector('#mroutePickerClose')?.addEventListener('click', closePicker);
    picker.addEventListener('click', (e) => { if (e.target === picker) closePicker(); });
    picker.querySelector('#mrouteStartDemo20Btn')?.addEventListener('click', () => {
      closePicker();
      handlers.onStartDemo20?.(0);
    });
    picker.querySelector('#mroutePickerGrid')?.addEventListener('click', (e) => {
      const card = e.target?.closest?.('.mroute-card');
      if (!card) return;
      const rid = card.dataset.mrouteId;
      closePicker();
      handlers.onSelectRoute(rid);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && picker.classList.contains('open')) closePicker();
    });
  }

  if (epilogue && !epilogue.dataset.bound) {
    epilogue.dataset.bound = '1';
    epilogue.addEventListener('pointerdown', (e) => e.stopPropagation());
    epilogue.addEventListener('click', (e) => e.stopPropagation());
    epilogue.querySelector('#mrouteEpilogueReplay')?.addEventListener('click', () => {
      epilogue.hidden = true;
      handlers.onInteraction('replay_route');
    });
    epilogue.querySelector('#mrouteEpilogueWalk')?.addEventListener('click', () => {
      epilogue.hidden = true;
      handlers.onInteraction('free_walk');
    });
    epilogue.querySelector('#mrouteEpilogueClose')?.addEventListener('click', () => {
      epilogue.hidden = true;
      handlers.onDismissEpilogue?.();
    });
  }

  if (demoDeck && !demoDeck.dataset.bound) {
    demoDeck.dataset.bound = '1';
    demoDeck.addEventListener('pointerdown', (e) => e.stopPropagation());
    demoDeck.addEventListener('click', (e) => e.stopPropagation());
    demoDeck.querySelectorAll('[data-ddemo-seg]').forEach((btn) => {
      btn.addEventListener('click', () => handlers.onDemoJump?.(Number(btn.dataset.ddemoSeg)));
    });
    demoDeck.querySelector('#ddemoPauseBtn')?.addEventListener('click', () => handlers.onDemoPause?.());
    demoDeck.querySelector('#ddemoSkipBtn')?.addEventListener('click', () => handlers.onDemoSkip?.());
  }

  function sync(st) {
    if (!deck || !st) return;
    const stepEl = deck.querySelector('#mrouteStep');
    const titleEl = deck.querySelector('#mrouteStopTitle');
    const nameEl = deck.querySelector('#mrouteNameBadge');
    const gradEl = deck.querySelector('#mrouteGradBanner');
    const quoteEl = deck.querySelector('#mrouteQuote');
    const pauseBtn = deck.querySelector('#mroutePauseBtn');
    const viewBtn = deck.querySelector('#mrouteViewBtn');
    const redBtn = deck.querySelector('#mrouteReducedBtn');
    const folBtn = deck.querySelector('#mrouteFollowBtn');
    const actsEl = deck.querySelector('#mrouteInterActs');

    if (stepEl) stepEl.textContent = `${String(st.stopIdx + 1).padStart(2, '0')}/${String(st.stopCount).padStart(2, '0')}`;
    if (titleEl) titleEl.textContent = window.innerWidth <= 640 ? st.stopShortName : st.stopName;
    if (nameEl) nameEl.textContent = st.routeName;
    if (gradEl) {
      gradEl.textContent = st.gradBanner || '';
      gradEl.hidden = !st.gradBanner;
    }
    if (quoteEl) quoteEl.textContent = st.quote || '';
    if (pauseBtn) pauseBtn.textContent = st.paused ? '继续' : '暂停';
    if (viewBtn) viewBtn.textContent = st.firstPerson ? '👁 切换第三人称跟随' : '👁 切换第一人称视角';
    if (redBtn) redBtn.textContent = st.reducedMotion ? '▶ 恢复平滑行走运镜' : '🖼 减少动态（静止机位）';
    if (folBtn) folBtn.hidden = !st.manualCamera;

    if (actsEl) {
      const items = [];
      if (st.interiorHook) {
        const hookLabels = {
          classroom: st.stopId === 'evening_study' ? '🚪 进教室上晚自习' : '🚪 走进老教室',
          dorm: st.stopId === 'dorm_bag' ? '🚪 进寝室拿行李箱' : (st.stopId === 'dorm_drop' ? '🚪 进寝室放好行李' : '🚪 走进学生寝室'),
          canteen: '🚪 走进老食堂排队打饭',
          shop: '🚪 走进小卖部开冰柜',
          hall: '🚪 走进音乐厅看舞台',
        };
        const hl = hookLabels[st.interiorHook] || '🚪 走进建筑室内';
        items.push(`<button type="button" class="mroute-act-chip is-interior" data-mr-act="enter_interior:${esc(st.interiorHook)}">${esc(hl)}</button>`);
      }
      for (const it of (st.interactions || [])) {
        let lbl = it.label;
        if (it.id === 'toggle_now_lib') {
          lbl = st.eraCompareIsNew ? '↩ 返回昔日老泳池' : '📚 看看现在的这里（下沉图书馆）';
        } else if (it.id === 'toggle_fast_walk') {
          lbl = st.fastWalk ? '🚶 恢复正常速度' : '⚡ 切换 2× 快走';
        }
        items.push(`<button type="button" class="mroute-act-chip" data-mr-act="${esc(it.id)}">${esc(lbl)}</button>`);
      }
      actsEl.innerHTML = items.join('');
      actsEl.hidden = items.length === 0;
    }
    if (epilogue) {
      const showEp = Boolean(st.showEpilogue && st.epilogueQuote);
      epilogue.hidden = !showEp;
      epilogue.classList.toggle('show', showEp);
      const epTxt = epilogue.querySelector('#mrouteEpilogueText');
      if (epTxt && st.epilogueQuote) epTxt.textContent = st.epilogueQuote;
    }
  }

  function syncDemo20(st) {
    if (!demoDeck) return;
    if (!st || !st.active) {
      demoDeck.hidden = true;
      return;
    }
    demoDeck.hidden = false;
    const tourDeck = document.getElementById('tourDeck');
    if (tourDeck) tourDeck.hidden = true;
    const clk = demoDeck.querySelector('#ddemoClock');
    const dsc = demoDeck.querySelector('#ddemoDesc');
    const pBtn = demoDeck.querySelector('#ddemoPauseBtn');
    if (clk) clk.textContent = `${st.elapsed.toFixed(1)} / ${st.duration}s`;
    if (dsc) dsc.textContent = st.segDesc || '';
    if (pBtn) pBtn.textContent = st.paused ? '继续' : (st.ended ? '重播' : '暂停');
    demoDeck.querySelectorAll('[data-ddemo-seg]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.ddemoSeg) === st.segIdx);
    });
  }

  return {
    show(st) {
      if (deck) deck.hidden = false;
      if (demoDeck) demoDeck.hidden = true;
      const tourDeck = document.getElementById('tourDeck');
      if (tourDeck) tourDeck.hidden = true;
      sync(st);
    },
    hide() {
      if (deck) {
        deck.hidden = true;
        const mm = deck.querySelector('#mrouteMoreMenu');
        if (mm) mm.hidden = true;
      }
      if (epilogue) {
        epilogue.hidden = true;
        epilogue.classList.remove('show');
      }
    },
    sync,
    syncDemo20,
    openPicker,
    closePicker,
  };
}

/**
 * 无 WebGL 设备降级：把指定校园回忆路线渲染为暖纸图文版 + 真实校园照片
 */
export function renderRouteTextFallback(container, routeId, opts = {}) {
  const route = getMemoryRouteById(routeId) || MEMORY_ROUTES[0];
  if (!container) return;
  let box = container.querySelector('.mroute-fallback-card');
  if (!box) {
    box = document.createElement('div');
    box.className = 'mroute-fallback-card';
    container.appendChild(box);
  }
  box.innerHTML = `
    <div class="mroute-fb-head">
      <div>
        <span class="mroute-fb-badge">图文版回忆路线（当前设备未开启 WebGL）</span>
        <h3>${esc(route.num)} ${esc(route.name)}</h3>
        <p>${esc(route.subtitle)}</p>
      </div>
      <div class="mroute-fb-tabs">
        ${MEMORY_ROUTES.map((r) => `<button type="button" class="btn-soft${r.id === route.id ? ' active' : ''}" data-fb-route="${esc(r.id)}">${esc(r.shortName)}</button>`).join('')}
      </div>
    </div>
    <ol class="mroute-fb-stops">
      ${route.stops.map((st, idx) => `
        <li>
          <div class="mroute-fb-stop-title"><strong>${String(idx + 1).padStart(2, '0')} · ${esc(st.name)}</strong></div>
          <p>${esc(st.quote)}${st.quote2 ? ' ' + esc(st.quote2) : ''}</p>
          ${st.photoRefs?.length ? `<div class="mroute-fb-photos">${st.photoRefs.map((src) => `<img loading="lazy" decoding="async" src="${esc(src)}" alt="${esc(st.name)}">`).join('')}</div>` : ''}
        </li>
      `).join('')}
    </ol>
  `;
  box.querySelectorAll('[data-fb-route]').forEach((b) => {
    b.addEventListener('click', () => renderRouteTextFallback(container, b.dataset.fbRoute, opts));
  });
}
