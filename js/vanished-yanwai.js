// 成都盐外 · 「消失的盐外」纯静态记忆专题（v91）
// 严守：零 Three.js 静态依赖（直链冷启 0 下载 3D/GLB），仅展示已核实真实影像与客观年代注记，
// 绝不虚构校友故事，绝不直发未审投稿；缺图处透明标示并直连现有腾讯文档离线审核流。

import { getPhotoDisplayInfo } from './photo-meta.js?v=91';

const CONTRIBUTE_FORM_URL = 'https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export const VANISHED_TOPICS = [
  {
    id: 'old_pool',
    title: '露天六泳道老泳池',
    period: '2002–2020（2021 年春改建为下沉图书馆）',
    status: '已改建',
    summary: '位于小学部北侧、紧邻爬山虎蓝色风雨长廊。六条标准泳道、浅蓝出发台、北岸浅水圆池与条纹遮阳篷，承载了近二十届盐外人的夏日体育课记忆。2021 年春原址焕新为木格栅下沉式图书馆。',
    photos: [
      'photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp',
      'photos/landmarks/lm_025.webp',
      'photos/landmarks/lm_026.webp',
    ],
    cam3d: { cam: [5, 27, -2], tgt: [-31, 2, -21], era: 'old', label: '昔日露天老泳池' },
    compareId: 'pool-library',
    contributePreset: '露天老泳池与更衣室',
  },
  {
    id: 'old_gate',
    title: '红瓦老校门与校名影壁',
    period: '2002–2018（后焕新为灰石三开间牌坊与孔子广场）',
    status: '已更替',
    summary: '2002 年建校于机场路土桥段 76 号起，红瓦坡顶门卫室、棕褐影壁与白色弧形校名标识墙「成都市盐道街外语学校」迎接了早期十余届寄宿生。2019 年前后焕新为三开间灰石牌坊与樱花大道。',
    photos: [
      'photos/landmarks/lm_010.webp',
      'photos/bc/bc879d32570e05325a0ed5f501b68fef.webp',
      'photos/landmarks/lm_011.webp',
      'photos/73/73c250441a03c67d06a5f02fe115ced4.webp',
    ],
    cam3d: { cam: [24, 15, 146], tgt: [19, 4, 118], era: 'old', gate: 'old', label: '早期红瓦老校门' },
    compareId: 'gate',
    contributePreset: '早期无水印老校门',
  },
  {
    id: 'old_shop',
    title: '临时彩钢板房小卖部',
    period: '2002–2020（现焕新为后勤服务部）',
    status: '暂缺门面实拍 · 定向征集中',
    summary: '昔日位于老泳池北走廊北侧（朝向男生宿舍）的蓝白彩钢活动板房小卖部，卷帘门与红白遮阳棚是课间买冷饮与零食的熟门熟路。目前公开归档中尚缺清晰门面原照，仅在 3D 昔日校园按校友口述示意还原，诚邀老校友翻翻相册补图。',
    photos: [],
    missingNote: '公开照片库中暂无「彩钢板房小卖部」门头实拍。如你留有当年小卖部门口或课间买冰棍的老照片，欢迎投稿（经站长审核后入库，绝不直发未审图）。',
    cam3d: { cam: [-32.0, 3.4, -59.5], tgt: [-29.4, 2.2, -50.6], era: 'old', label: '昔日彩钢板房小卖部（3D示意）' },
    contributePreset: '昔日板房小卖部门头',
  },
  {
    id: 'meile_kinder',
    title: '原美乐幼儿园 · 彩色三角门厅',
    period: '早期园区时期（2021 年前，后调整为盐外附小北区）',
    status: '已变迁',
    summary: '校园北侧曾设有美乐幼儿园，标志性的彩色马赛克三角形玻璃门厅与门头字样「爱在美乐 美好快乐」陪伴了许多从幼儿园一路读上来的老盐外娃。',
    photos: [
      'photos/landmarks/lm_015.webp',
    ],
    cam3d: { cam: [6, 7.5, -48], tgt: [6, 3.8, -65], era: 'old', label: '原美乐幼儿园正门' },
    compareId: 'kinder',
    contributePreset: '美乐幼儿园与小黄校车',
  },
  {
    id: 'old_dorm',
    title: '早期上下铺与寄宿旧寝室',
    period: '2002–2015（宿舍设施历经多轮翻新）',
    status: '已翻新',
    summary: '从 2002–2003 创校初期的铁架上下铺与木梯，到 2014–2015 年叠成豆腐块的被子、阳台一排漱口杯，几代盐外寄宿生在这里度过了熄灯后的卧谈时光。（注：来源未注明男女楼栋的内景统一归「学生公寓」）',
    photos: [
      'photos/landmarks/lm_035.webp',
      'photos/0d/0d46ee1362115764a7b766964b715341.webp',
      'photos/48/48c031b9962eac23b9a3c271423fc283.webp',
      'photos/landmarks/lm_037.webp',
      'photos/landmarks/lm_038.webp',
    ],
    cam3d: { cam: [-5, 24, 90], tgt: [36, 9, 76], era: 'old', label: '学生公寓区域' },
    contributePreset: '宿舍立面与室内老照',
  },
  {
    id: 'old_prints',
    title: '旧校刊、老图书馆与老校园印记',
    period: '2002–2020（含校刊扫描、老图书馆书架、记分塔与红顶凉亭）',
    status: '部分已改建 / 征集饭卡校刊中',
    summary: '除了建筑更替，早期「校园简讯」校刊、行政楼老图书馆书架、操场蓝色记分塔、红顶凉亭、旧饭卡与早期校徽校服同样是盐外的时代切面。站内仍在持续征集 2002–2013 年间的校刊、旧饭卡、老校服与班级旧影。',
    photos: [
      'photos/landmarks/lm_021.webp',
      'photos/landmarks/lm_022.webp',
      'photos/43/4360b5006aff89ba7e07ff96c7fa03db.webp',
      'photos/d0/d0bc72539cc7bf3a3c8f90d91dd914ab.webp',
      'photos/47/4753d2401352b1ca8a07ac95bd81b334.webp',
    ],
    cam3d: { cam: [10, 14, 42], tgt: [36, 7, 42], era: 'old', label: '行政楼 · 老图书馆' },
    compareId: 'admin',
    contributePreset: '2002–2013早期校刊/饭卡/旧校服',
  },
];

export function renderVanishedView({
  root,
  photos,
  activeTopicId = null,
  onOpenLightbox,
  onJump3D,
  onOpenCompare,
  onOpenContribute,
  onBack,
}) {
  if (!root) return;
  const byPath = new Map((photos || []).map((p) => [p.p, p]));

  const topicChipsHtml = VANISHED_TOPICS.map((t) => (
    `<button type="button" class="van-topic-chip${activeTopicId === t.id ? ' active' : ''}" data-van-jump="${esc(t.id)}">${esc(t.title)}</button>`
  )).join('');

  const cardsHtml = VANISHED_TOPICS.map((topic, idx) => {
    const resolvedPhotos = topic.photos.map((p) => byPath.get(p)).filter(Boolean);
    const photosHtml = resolvedPhotos.length
      ? `<div class="van-photo-grid">
          ${resolvedPhotos.map((p, pIdx) => {
            const info = getPhotoDisplayInfo(p, { tier: 'verified', reason: `专题核实影像 · ${topic.title}` });
            return `
              <button type="button" class="van-photo-card js-van-photo" data-topic-id="${esc(topic.id)}" data-pidx="${pIdx}">
                <div class="van-photo-media">
                  <img loading="lazy" decoding="async" src="${esc(p.p)}" alt="${esc(info?.displayTitle || p.t)}">
                  <span class="van-tier-pill">已核实影像</span>
                </div>
                <div class="van-photo-body">
                  <strong>${esc(info?.displayTitle || p.t)}</strong>
                  ${info?.hasAltTitle ? `<small class="van-orig-title">原题：${esc(info.originalTitle)}</small>` : ''}
                  <span class="van-time-note${info?.isRepost ? ' is-repost' : ''}">${esc(info?.timeBadge || p.d || '拍摄期待核')}</span>
                  ${info?.timeDetail ? `<small class="van-time-sub">${esc(info.timeDetail)}</small>` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>`
      : `<div class="van-missing-box">
          <p>${esc(topic.missingNote || '该记忆点暂缺公开实拍，欢迎校友投稿补充。')}</p>
          <div class="van-missing-acts">
            <button type="button" class="btn-soft js-van-contrib" data-preset="${esc(topic.contributePreset || topic.title)}">补充这处老照片（离线审核入库）</button>
            <a class="btn-soft" href="${CONTRIBUTE_FORM_URL}" target="_blank" rel="noopener">直达腾讯文档收集表 →</a>
          </div>
        </div>`;

    return `
      <article id="van-topic-${esc(topic.id)}" class="van-topic-card${activeTopicId === topic.id ? ' is-highlighted' : ''}" data-topic-id="${esc(topic.id)}">
        <header class="van-topic-head">
          <div class="van-topic-title-wrap">
            <span class="van-topic-index">0${idx + 1}</span>
            <div>
              <h3>${esc(topic.title)}</h3>
              <div class="van-topic-meta">
                <span class="van-period-tag">${esc(topic.period)}</span>
                <span class="van-status-tag">${esc(topic.status)}</span>
              </div>
            </div>
          </div>
          <div class="van-topic-acts">
            <button type="button" class="btn-soft js-van-3d" data-topic-id="${esc(topic.id)}">去 3D 看昔日原貌</button>
            ${topic.compareId ? `<button type="button" class="btn-soft js-van-compare" data-compare-id="${esc(topic.compareId)}">今昔对照</button>` : ''}
            <button type="button" class="btn-soft js-van-share-topic" data-topic-id="${esc(topic.id)}">分享本节</button>
          </div>
        </header>
        <p class="van-topic-desc">${esc(topic.summary)}</p>
        ${photosHtml}
      </article>
    `;
  }).join('');

  root.innerHTML = `
    <div class="van-hero">
      <div class="van-hero-top">
        <button type="button" id="vanBackBtn" class="btn-soft">← 返回</button>
        <div class="van-hero-acts">
          <button type="button" id="vanCopyLinkBtn" class="btn-soft">复制专题链接</button>
          <button type="button" id="vanContributeTopBtn" class="btn-soft">补充早期老照片</button>
        </div>
      </div>
      <div class="van-hero-body">
        <span class="van-hero-kicker">成都盐外 · 校园变迁记忆档案（2002–2021）</span>
        <h2>消失的盐外</h2>
        <p>二十余载办学路，机场路土桥段 76 号有些角落已悄然改建或翻新——露天六泳道老泳池、红瓦老校门、彩钢板房小卖部、美乐幼儿园彩色三角门厅、创校初期的铁架上下铺与旧校刊。这里只收录经核实的真实历史照片与客观年代注记，缺图处诚实留白，等待同届校友一起补齐。</p>
        <input id="vanShareInput" class="gallery-share-input" readonly hidden aria-label="消失的盐外专题分享链接">
      </div>
      <nav class="van-topic-nav" aria-label="专题单元快捷跳转">
        ${topicChipsHtml}
      </nav>
    </div>

    <div class="van-topic-list">
      ${cardsHtml}
    </div>

    <section class="early-appeal-card van-early-appeal" aria-label="2002至2013早期记忆定向征集">
      <div class="early-appeal-head">
        <span class="early-appeal-badge">2002–2013 早期记忆定向征集</span>
        <h3>2002–2013 年的老照片，目前站内仅存 2 张</h3>
      </div>
      <p>在现存 8,374 张公开校园照片中，2014–2026 年共有 8,181 张活动记录，而 <strong>2002 年仅存 2 张、2003–2013 年共 11 个学年暂为空白</strong>。如果你手头还留着当年的老校门、露天泳池、彩钢板房小卖部、旧校刊、老饭卡、校服或班级风景照，欢迎投稿。</p>
      <p class="early-appeal-policy">审核机制：全部投稿走既有腾讯文档收集表（仅站长可见），经人工核实年代、剥离隐私元数据后才离线入库，绝不直接发布未经审核的图片。</p>
      <div class="early-appeal-acts">
        <button type="button" id="vanEarlyContribBtn" class="my-btn-primary">打开补图投稿引导</button>
        <button type="button" id="vanSeekPosterBtn" class="my-btn-soft">📣 生成微信群寻图海报</button>
        <a class="my-btn-soft" href="${CONTRIBUTE_FORM_URL}" target="_blank" rel="noopener">直连腾讯文档收集表 →</a>
      </div>
    </section>
  `;

  // 事件绑定
  root.querySelector('#vanBackBtn')?.addEventListener('click', () => onBack?.());
  root.querySelector('#vanContributeTopBtn')?.addEventListener('click', () => onOpenContribute?.({ tab: 'photo', preset: '消失的盐外早期老照片（2002–2013）' }));
  root.querySelector('#vanEarlyContribBtn')?.addEventListener('click', () => onOpenContribute?.({ tab: 'photo', preset: '2002–2013早期盐外老照片' }));
  root.querySelector('#vanSeekPosterBtn')?.addEventListener('click', () => {
    if (typeof window.__yanwaiOpenSeekPoster === 'function') window.__yanwaiOpenSeekPoster({ coverId: 'pool', qrTargetId: 'form' });
  });

  const copyShare = async (topicId = null, btnEl = null) => {
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('view', 'vanished');
    if (topicId) u.searchParams.set('topic', topicId);
    const inp = root.querySelector('#vanShareInput');
    try {
      await navigator.clipboard.writeText(u.href);
      if (btnEl) {
        const orig = btnEl.textContent;
        btnEl.textContent = '✓ 已复制链接';
        setTimeout(() => { btnEl.textContent = orig; }, 2000);
      }
    } catch {
      if (inp) {
        inp.value = u.href;
        inp.hidden = false;
        inp.select();
      }
    }
  };

  root.querySelector('#vanCopyLinkBtn')?.addEventListener('click', (e) => copyShare(null, e.currentTarget));
  root.querySelectorAll('.js-van-share-topic').forEach((btn) => {
    btn.addEventListener('click', () => copyShare(btn.dataset.topicId, btn));
  });

  root.querySelectorAll('[data-van-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.vanJump;
      const el = document.getElementById(`van-topic-${id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  root.querySelectorAll('.js-van-photo').forEach((btn) => {
    btn.addEventListener('click', () => {
      const topic = VANISHED_TOPICS.find((x) => x.id === btn.dataset.topicId);
      if (!topic) return;
      const list = topic.photos.map((p) => byPath.get(p)).filter(Boolean);
      const pidx = Number(btn.dataset.pidx) || 0;
      onOpenLightbox?.(list, pidx, { triggerEl: btn, topicId: topic.id });
    });
  });

  root.querySelectorAll('.js-van-3d').forEach((btn) => {
    btn.addEventListener('click', () => {
      const topic = VANISHED_TOPICS.find((x) => x.id === btn.dataset.topicId);
      if (!topic?.cam3d) return;
      onJump3D?.(topic.cam3d, { triggerEl: btn, topicId: topic.id });
    });
  });

  root.querySelectorAll('.js-van-compare').forEach((btn) => {
    btn.addEventListener('click', () => onOpenCompare?.(btn.dataset.compareId));
  });

  root.querySelectorAll('.js-van-contrib').forEach((btn) => {
    btn.addEventListener('click', () => onOpenContribute?.({ tab: 'photo', preset: btn.dataset.preset }));
  });

  if (activeTopicId) {
    requestAnimationFrame(() => {
      const target = document.getElementById(`van-topic-${activeTopicId}`);
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }
}
