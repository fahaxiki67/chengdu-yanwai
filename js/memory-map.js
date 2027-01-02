// 成都盐外 · v92 纯静态「校园记忆地图」模块（复用 v83 离线审核 alumni-stories.json）
// 严守底线：
// 1. 纯静态免后端，仅读取经离线人工审核的 alumni-stories.json；
// 2. 严禁虚构任何假校友故事、假署名、假点赞或假评论；
// 3. 所有渲染文本严格经 escHtml / textContent 纯文本转义，零 XSS；
// 4. 严守班级暗房隔离，公开记忆地图仅含已核验公开地标记忆；
// 5. 提供直连腾讯文档收集表（DWGZvbkxGVHBmUFpp）的「我也在这里留一句」离线审核入口。

export const MEMORY_MAP_SPOTS = Object.freeze([
  {
    id: 'avenue',
    poiId: 'avenue',
    landmarkAliases: ['avenue', 'wutong', '梧桐道', '梧桐大道', '林荫道'],
    name: '梧桐林荫大道',
    x: 17.5,
    z: 78.0,
    eraHint: '双年代共有',
    promptHint: '每天早读、周五放学和毕业离校都要走过的那段林荫路。',
  },
  {
    id: 'pool',
    poiId: 'pool',
    landmarkAliases: ['pool', 'pool-library', 'old_pool', 'sunken', '老泳池', '下沉图书馆', '下沉馆'],
    name: '露天老泳池 / 下沉图书馆',
    x: -31.0,
    z: -24.0,
    eraHint: '昔日老泳池 ↔ 今日下沉馆',
    promptHint: '夏天的六泳道与蓝拱廊，后来变成了一座安静的下沉式图书馆。',
  },
  {
    id: 'shop',
    poiId: 'shop',
    landmarkAliases: ['shop', '小卖部', '校园小卖部'],
    name: '校园小卖部',
    x: -29.4,
    z: -50.6,
    eraHint: '昔日北走廊旁朝向男宿',
    promptHint: '体育课后或周五放学前，总想拐过去挑一根冰棍或买瓶汽水。',
  },
  {
    id: 'dorm',
    poiId: 'dormF',
    landmarkAliases: ['dorm', 'dormM', 'dormF', '宿舍', '男生公寓', '女生公寓', '寝室'],
    name: '学生宿舍（男宿 / 女宿）',
    x: 34.0,
    z: 76.0,
    eraHint: '寄宿制青春记忆',
    promptHint: '熄灯后的轻声卧谈、阳台晾着的蓝白校服与周五拖出的行李箱。',
  },
  {
    id: 'middle',
    poiId: 'middle',
    landmarkAliases: ['middle', 'classroom', '中学部', '中学部教学楼', '十字广场', '喷水池'],
    name: '中学部教学楼 · 十字广场',
    x: -0.5,
    z: 54.0,
    eraHint: '双年代共有',
    promptHint: '早读朗朗书声、课间十分钟的走廊与晚自习亮到十点的日光灯。',
  },
  {
    id: 'canteen',
    poiId: 'canteen',
    landmarkAliases: ['canteen', '一食堂', '二食堂', '食堂'],
    name: '一食堂 · 干饭大道',
    x: -17.5,
    z: -67.5,
    eraHint: '双年代共有',
    promptHint: '下课铃一响冲向北区，领一个五格不锈钢餐盘排进熟悉的长队。',
  },
  {
    id: 'track',
    poiId: 'track',
    landmarkAliases: ['track', 'playground', '操场', '田径场'],
    name: '300 米田径场',
    x: 0.0,
    z: 0.0,
    eraHint: '双年代共有',
    promptHint: '周一升旗仪式、大课间跑操、秋季运动会与初夏全班毕业合影。',
  },
  {
    id: 'gate',
    poiId: 'gate',
    landmarkAliases: ['gate', 'gate-old', 'gate-new', '校门', '老校门', '东南门', '孔子广场'],
    name: '校门 · 机场路土桥段 76 号',
    x: 20.0,
    z: 118.0,
    eraHint: '红瓦老校门 ↔ 牌坊新校门',
    promptHint: '周五傍晚总有家人在门外等候，周日下午又背起书包再走进这里。',
  },
]);

export function escMemoryText(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

let cachedPayload = null;
let loadPromise = null;

export async function loadVerifiedCampusMemories(force = false) {
  if (cachedPayload && !force) return cachedPayload;
  if (!loadPromise || force) {
    loadPromise = fetch('alumni-stories.json?v=92')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        cachedPayload = (data && typeof data === 'object')
          ? {
              version: data.version || 1,
              updatedAt: data.updatedAt || '',
              verifiedCount: Number(data.verifiedCount || 0),
              notice: String(data.notice || ''),
              stories: Array.isArray(data.stories) ? data.stories : [],
            }
          : { version: 1, updatedAt: '', verifiedCount: 0, notice: '', stories: [] };
        return cachedPayload;
      })
      .catch(() => {
        cachedPayload = { version: 1, updatedAt: '', verifiedCount: 0, notice: '', stories: [] };
        return cachedPayload;
      });
  }
  return loadPromise;
}

export function matchStoryToSpot(story) {
  if (!story || typeof story !== 'object') return null;
  const key = String(story.landmark || story.poiId || story.landmarkName || '').trim().toLowerCase();
  if (!key) return null;
  for (const sp of MEMORY_MAP_SPOTS) {
    if (sp.id === key || sp.poiId.toLowerCase() === key) return sp.id;
    if (sp.landmarkAliases.some((al) => al.toLowerCase() === key || key.includes(al.toLowerCase()))) {
      return sp.id;
    }
  }
  return null;
}

export function buildMemoryMapPins(payload = cachedPayload) {
  const stories = Array.isArray(payload?.stories) ? payload.stories : [];
  const grouped = new Map(MEMORY_MAP_SPOTS.map((s) => [s.id, []]));
  for (const st of stories) {
    // 严格隔离：绝不收录任何带 classOnly/private 标记的非公开条目
    if (st && (st.private || st.classOnly || st.scope === 'class')) continue;
    const spotId = matchStoryToSpot(st);
    if (spotId && grouped.has(spotId)) grouped.get(spotId).push(st);
  }
  return MEMORY_MAP_SPOTS.map((sp) => ({
    ...sp,
    stories: grouped.get(sp.id) || [],
    count: (grouped.get(sp.id) || []).length,
  }));
}

let memoryModalEl = null;

function ensureMemorySpotModal() {
  if (memoryModalEl) return memoryModalEl;
  let el = document.getElementById('campusMemoryMapModal');
  if (!el) {
    el = document.createElement('div');
    el.id = 'campusMemoryMapModal';
    el.className = 'card-modal memory-map-modal';
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '校园记忆地图 · 地标回忆');
    el.innerHTML = `
      <div class="card-dialog memory-map-dialog">
        <div class="card-dialog-head">
          <div>
            <h3 id="mmSpotTitle">校园记忆地图</h3>
            <p id="mmSpotSub">经离线审核入库的校友地标文字记忆 · 纯静态零虚构</p>
          </div>
          <button type="button" id="mmSpotClose" class="btn-icon" aria-label="关闭">✕</button>
        </div>
        <div id="mmSpotBody" class="memory-map-body"></div>
      </div>
    `;
    document.body.appendChild(el);
    const close = () => {
      el.classList.remove('open');
      el.setAttribute('aria-hidden', 'true');
    };
    el.querySelector('#mmSpotClose')?.addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('open')) close();
    });
  }
  memoryModalEl = el;
  return el;
}

export function openMemorySpotModal(spotId, opts = {}) {
  const payload = opts.payloadOverride || cachedPayload || { verifiedCount: 0, stories: [] };
  const pins = buildMemoryMapPins(payload);
  const spot = pins.find((p) => p.id === spotId || p.poiId === spotId) || pins[0];
  const modal = ensureMemorySpotModal();
  const titleEl = modal.querySelector('#mmSpotTitle');
  const subEl = modal.querySelector('#mmSpotSub');
  const bodyEl = modal.querySelector('#mmSpotBody');

  if (titleEl) titleEl.textContent = `🗺 ${spot.name} · 校友记忆`;
  if (subEl) subEl.textContent = `${spot.eraHint} · 已审核入库 ${spot.count} 条（纯静态离线审核，严禁虚构）`;

  if (bodyEl) {
    bodyEl.textContent = '';

    const intro = document.createElement('p');
    intro.className = 'mm-spot-intro';
    intro.textContent = spot.promptHint;
    bodyEl.appendChild(intro);

    if (spot.stories.length > 0) {
      const list = document.createElement('div');
      list.className = 'mm-story-list';
      for (const st of spot.stories) {
        const card = document.createElement('article');
        card.className = 'mm-story-item';

        const meta = document.createElement('div');
        meta.className = 'mm-story-meta';
        const authorTxt = `${st.year ? `${st.year}届 · ` : ''}${st.author || '匿名校友'}`;
        meta.textContent = st.stage ? `${authorTxt} · ${st.stage}` : authorTxt;
        card.appendChild(meta);

        if (st.title) {
          const h4 = document.createElement('h4');
          h4.textContent = String(st.title);
          card.appendChild(h4);
        }

        const p = document.createElement('p');
        p.textContent = String(st.content || '');
        card.appendChild(p);
        list.appendChild(card);
      }
      bodyEl.appendChild(list);
    } else {
      const empty = document.createElement('div');
      empty.className = 'mm-spot-empty';
      const badge = document.createElement('div');
      badge.className = 'mm-spot-empty-badge';
      badge.textContent = '首批校友记忆征集中 · 当前已审核 0 条';
      const desc = document.createElement('p');
      desc.textContent = '为坚守真实校史，本站不虚构任何一条匿名留言。欢迎通过下方离线审核表写下你在这里的一句话，经站长人工核验后将入驻本坐标。';
      empty.appendChild(badge);
      empty.appendChild(desc);
      bodyEl.appendChild(empty);
    }

    const acts = document.createElement('div');
    acts.className = 'mm-spot-acts';

    const leaveBtn = document.createElement('button');
    leaveBtn.type = 'button';
    leaveBtn.className = 'btn-primary';
    leaveBtn.id = 'mmLeaveMemoryBtn';
    leaveBtn.textContent = '✍ 我也在这里留一句';
    leaveBtn.addEventListener('click', () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      if (typeof opts.openContribute === 'function') {
        opts.openContribute({ place: spot.name, template: 'story', landmarkId: spot.id });
      } else if (typeof window.__yanwaiOpenContribute === 'function') {
        window.__yanwaiOpenContribute({ place: spot.name, template: 'story', landmarkId: spot.id });
      }
    });
    acts.appendChild(leaveBtn);

    if (typeof opts.onLocate3D === 'function') {
      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'btn-soft';
      goBtn.textContent = '📍 在 3D 校园看看这里';
      goBtn.addEventListener('click', () => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        opts.onLocate3D(spot);
      });
      acts.appendChild(goBtn);
    }
    bodyEl.appendChild(acts);
  }

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  return { ok: true, spotId: spot.id, count: spot.count };
}

export function renderMemoryMapBoard(hostEl, payload, deps = {}) {
  if (!hostEl) return;
  const pins = buildMemoryMapPins(payload);
  hostEl.textContent = '';

  const head = document.createElement('div');
  head.className = 'mm-board-head';
  const h4 = document.createElement('h4');
  h4.textContent = '🗺 校园记忆地图 · 8 处核心地标回忆坐标';
  const sp = document.createElement('span');
  const totalVerified = pins.reduce((acc, p) => acc + p.count, 0);
  sp.textContent = `纯静态离线审核 · 已入库 ${totalVerified} 条`;
  head.appendChild(h4);
  head.appendChild(sp);
  hostEl.appendChild(head);

  const grid = document.createElement('div');
  grid.className = 'mm-board-grid';
  for (const pin of pins) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mm-pin-card' + (pin.count > 0 ? ' has-story' : '');
    btn.dataset.mmSpot = pin.id;

    const top = document.createElement('div');
    top.className = 'mm-pin-top';
    const nameEl = document.createElement('strong');
    nameEl.textContent = pin.name;
    const cntEl = document.createElement('span');
    cntEl.className = 'mm-pin-count';
    cntEl.textContent = pin.count > 0 ? `${pin.count} 条回忆` : '征集中';
    top.appendChild(nameEl);
    top.appendChild(cntEl);

    const hint = document.createElement('p');
    hint.textContent = pin.count > 0
      ? `「${String(pin.stories[0].content || '').slice(0, 42)}」`
      : pin.promptHint;

    btn.appendChild(top);
    btn.appendChild(hint);
    btn.addEventListener('click', () => {
      openMemorySpotModal(pin.id, {
        payloadOverride: payload,
        openContribute: deps.openSiteContribute,
        onLocate3D: deps.onLocate3D,
      });
    });
    grid.appendChild(btn);
  }
  hostEl.appendChild(grid);
}
