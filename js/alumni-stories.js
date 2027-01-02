// 成都盐外 · 时光影集 v83 经审核校友记忆故事区与「一起补全盐外的记忆」实盘缺口面板
// 严禁虚构任何假投稿、假署名、假点赞或假评论；所有文本纯文本安全转义防 XSS。

import { REAL_GAP_YEARS, CONTRIBUTE_PRIORITY_SPOTS } from './contribute.js?v=83';
import {
  renderMemoryMapBoard,
  openMemorySpotModal,
  buildMemoryMapPins,
} from './memory-map.js?v=92';

function escText(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export async function renderAlumniStoriesSection(deps = {}) {
  const host = document.getElementById('alumniStoriesSection');
  if (!host) return null;

  let payload = { verifiedCount: 0, stories: [], notice: '' };
  try {
    const res = await fetch('alumni-stories.json?v=92');
    if (res.ok) payload = await res.json();
  } catch (_) {}

  renderIntoHost(host, payload, deps);
  window.__yanwaiAlumniStories = {
    getData: () => payload,
    // 供隐私/XSS 自动化脚本在内存中安全测试转义渲染（绝不污染持久化数据）
    renderPreviewForTest: (testPayload) => renderIntoHost(host, testPayload, deps),
  };
  window.__yanwaiMemoryMap = {
    getPins: (override) => buildMemoryMapPins(override || payload),
    openSpot: (spotId, override) => openMemorySpotModal(spotId, {
      payloadOverride: override || payload,
      openContribute: deps.openSiteContribute,
    }),
    renderPreviewForTest: (testPayload) => {
      const board = host.querySelector('#alumniMemoryMapBoard');
      if (board) renderMemoryMapBoard(board, testPayload, deps);
      return buildMemoryMapPins(testPayload);
    },
  };
  return payload;
}

function renderIntoHost(host, payload, deps) {
  const stories = Array.isArray(payload?.stories) ? payload.stories : [];
  const gapYearsHtml = REAL_GAP_YEARS.map((g) => (
    `<button type="button" class="gap-year-btn${g.count === 0 ? ' is-empty' : ''}" data-gap-year="${g.year}" title="${escText(g.note)}">${g.year}年<small>${g.count === 0 ? '缺图' : `仅${g.count}张`}</small></button>`
  )).join('');

  const gapSpotsHtml = CONTRIBUTE_PRIORITY_SPOTS.slice(0, 6).map((sp) => (
    `<button type="button" class="gap-spot-btn" data-gap-place="${escText(sp.label)}" data-gap-tpl="${escText(sp.template || 'old_photo')}" data-gap-lm="${escText(sp.landmarkId || '')}">${escText(sp.label)}</button>`
  )).join('');

  const storiesHtml = stories.length
    ? `<div class="story-grid">${stories.map((st) => {
        const photoHtml = (st.photo && !String(st.photo).startsWith('javascript:'))
          ? `<img class="story-photo" src="${escText(st.photo)}" alt="${escText(st.title)}" loading="lazy">`
          : '';
        return `<article class="story-card">
          ${photoHtml}
          <div class="story-meta">
            <span class="story-badge">${escText(st.year ? `${st.year}年` : '盐外记忆')}</span>
            ${st.stage ? `<span class="story-tag">${escText(st.stage)}</span>` : ''}
            ${st.landmarkName ? `<span class="story-tag">${escText(st.landmarkName)}</span>` : ''}
          </div>
          <h4>${escText(st.title)}</h4>
          <p class="story-body">${escText(st.content)}</p>
          <div class="story-foot">
            <span class="story-author">讲述人：${escText(st.author || '匿名盐外校友')}</span>
            ${st.landmark ? `<button type="button" class="story-jump-btn" data-story-lm="${escText(st.landmark)}">去今昔对照看看 →</button>` : ''}
          </div>
        </article>`;
      }).join('')}</div>`
    : `<div class="stories-empty-card">
        <div class="stories-empty-badge">首批校友记忆征集中 · 当前已审核入库 0 篇</div>
        <h4>把你记得的机场路土桥段 76 号，留给更多盐外人</h4>
        <p>为保持校史记录真实克制，本站<strong>严禁虚构任何假投稿、假校友署名、假点赞或假评论</strong>。所有校友文字与老照片均由站长离线核验授权、剥离图片 EXIF 定位信息后再精选入驻。</p>
        <div class="stories-empty-acts">
          <button type="button" class="btn-primary" id="storiesWriteBtn">✍ 写下我的盐外故事</button>
          <button type="button" class="btn-soft" id="storiesPhotoBtn">📷 按年份补充老照片</button>
          <button type="button" class="btn-soft" id="storiesCorrectBtn">🛡 信息更正与撤下申请</button>
        </div>
      </div>`;

  host.innerHTML = `
    <div class="hist-subhead">
      <h3>一起补全盐外的记忆 · 实盘缺口与校友故事</h3>
      <span>基于全库 8,374 张照片实盘核查</span>
    </div>
    <div class="gap-board">
      <div class="gap-col">
        <h4>📅 急需补充的早期年份（2002–2013）</h4>
        <p class="gap-note">2014–2026 年已有 8,372 张较完整活动影像；2002 年仅 2 张，<strong>2003–2013 年共 11 年目前为 0 张</strong>。点任一年份直接带入补图：</p>
        <div class="gap-year-grid">${gapYearsHtml}</div>
      </div>
      <div class="gap-col">
        <h4>🏛 急需补充的地标与室内原貌</h4>
        <p class="gap-note">以下均按站内原图逐项实盘核查（男生公寓外景、昔日板房小卖部与双独栋实验楼目前仍为 0 实拍）：</p>
        <div class="gap-spot-grid">${gapSpotsHtml}</div>
      </div>
    </div>
    <div id="alumniMemoryMapBoard" class="mm-board-section"></div>
    <div class="stories-wrap">
      ${storiesHtml}
    </div>
  `;

  const mmBoard = host.querySelector('#alumniMemoryMapBoard');
  if (mmBoard) renderMemoryMapBoard(mmBoard, payload, deps);

  host.querySelectorAll('[data-gap-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deps.openSiteContribute?.({ year: Number(btn.dataset.gapYear), template: 'old_photo' });
    });
  });
  host.querySelectorAll('[data-gap-place]').forEach((btn) => {
    btn.addEventListener('click', () => {
      deps.openSiteContribute?.({
        place: btn.dataset.gapPlace,
        template: btn.dataset.gapTpl || 'old_photo',
        landmarkId: btn.dataset.gapLm || '',
      });
    });
  });
  host.querySelector('#storiesWriteBtn')?.addEventListener('click', () => {
    deps.openSiteContribute?.({ template: 'story' });
  });
  host.querySelector('#storiesPhotoBtn')?.addEventListener('click', () => {
    deps.openSiteContribute?.({ template: 'old_photo', year: 2008 });
  });
  host.querySelector('#storiesCorrectBtn')?.addEventListener('click', () => {
    deps.openSiteContribute?.({ correction: true });
  });
  host.querySelectorAll('[data-story-lm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.__yanwaiOpenCompare?.({ id: btn.dataset.storyLm });
    });
  });
}
