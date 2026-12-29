// 成都盐外 · 校友实景补图共建 3D 校园 & 老照片投稿双通道弹窗
export const YANWAI_CONTRIBUTE_FORM_URL = 'https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export const CONTRIBUTE_ZONES = [
  {
    id: 'gate',
    label: '校门与孔子广场（机场路土桥段 76 号）',
    buildings: [
      '昔日老校门与红瓦门房、棕褐影壁',
      '今日三开间灰石牌坊与樱花夹道',
      '孔子像与行政楼前主广场',
      '校门外机场路土桥段街景',
      '其他校门区域（在表单中补充）',
    ],
  },
  {
    id: 'teach',
    label: '教学楼与行政办公区',
    buildings: [
      '行政办公楼（蓝底金字楼顶与南阶）',
      '中学部教学楼（连廊与班级走廊）',
      '实验楼与过街连廊、穿楼通道',
      '综合楼 / 国际部教室',
      '其他教学楼角落（在表单中补充）',
    ],
  },
  {
    id: 'pool_lib',
    label: '露天老泳池 ↔ 下沉式图书馆',
    buildings: [
      '今日下沉式图书馆外观正立面（急缺）',
      '下沉图书馆东南角红色英式电话亭',
      '下沉图书馆室内书架与自习阶梯',
      '昔日露天六泳道老泳池与蓝白更衣室',
      '其他泳池/书院实景（在表单中补充）',
    ],
  },
  {
    id: 'corridor',
    label: '标志性长廊与校园水景',
    buildings: [
      '昔日蓝顶爬山虎风雨走廊',
      '今日蓝色文化拱廊',
      '梧桐林荫大道与宣传橱窗',
      '女生公寓北侧弯月水池、假山与长椅',
      '老红顶六角凉亭与碎拼鹅卵石广场',
    ],
  },
  {
    id: 'sport',
    label: '操场、体育馆与音乐厅',
    buildings: [
      '300米塑胶田径场与足球场草坪',
      '室内体育馆（羽毛球/乒乓球/篮球）',
      '北区露天篮球场与双排看台',
      '白色音乐厅与圆弧玻璃塔外景',
      '音乐厅二层看台与舞台内景',
    ],
  },
  {
    id: 'dorm_canteen',
    label: '学生食堂、宿舍与小卖部',
    buildings: [
      '学生一二食堂外立面与就餐大厅',
      '女生公寓外立面与楼前绿化',
      '男生公寓与北区宿舍楼群',
      '宿舍内部实景（上下铺/洗漱阳台）',
      '昔日临时板房小卖部',
    ],
  },
  {
    id: 'kinder_primary',
    label: '美乐幼儿园 ↔ 盐外附小北楼群',
    buildings: [
      '昔日美乐幼儿园操场与小黄校车',
      '今日盐外附小北楼群与彩虹入口',
      '附小国学艺术墙与教室活动区',
      '校园航拍全景或远眺视角',
      '其他校园角落（在表单中补充）',
    ],
  },
];

export const CONTRIBUTE_ERAS = [
  '2002–2010 早期记忆',
  '2011–2020 昔日盐外',
  '2021–2026 今日盐外',
];

export const CONTRIBUTE_DETAILS = [
  '建筑正面 / 门头招牌',
  '侧面 / 背面外立面',
  '走廊 / 屋顶 / 窗户细节',
  '室内实景',
  '周边道路 / 绿化 / 凉亭',
  '昔日已拆改老景',
];

export const CONTRIBUTE_PRIORITY_SPOTS = [
  { label: '下沉图书馆外景正立面', zoneId: 'pool_lib', building: '今日下沉式图书馆外观正立面（急缺）', era: '2021–2026 今日盐外', details: ['建筑正面 / 门头招牌', '侧面 / 背面外立面'] },
  { label: '早期无水印老校门', zoneId: 'gate', building: '昔日老校门与红瓦门房、棕褐影壁', era: '2002–2010 早期记忆', details: ['建筑正面 / 门头招牌', '昔日已拆改老景'] },
  { label: '蓝顶爬山虎风雨走廊', zoneId: 'corridor', building: '昔日蓝顶爬山虎风雨走廊', era: '2011–2020 昔日盐外', details: ['走廊 / 屋顶 / 窗户细节', '昔日已拆改老景'] },
  { label: '露天老泳池与更衣室', zoneId: 'pool_lib', building: '昔日露天六泳道老泳池与蓝白更衣室', era: '2011–2020 昔日盐外', details: ['昔日已拆改老景', '周边道路 / 绿化 / 凉亭'] },
  { label: '一二食堂内外景', zoneId: 'dorm_canteen', building: '学生一二食堂外立面与就餐大厅', era: '2011–2020 昔日盐外', details: ['建筑正面 / 门头招牌', '室内实景'] },
  { label: '宿舍立面与室内老照', zoneId: 'dorm_canteen', building: '宿舍内部实景（上下铺/洗漱阳台）', era: '2011–2020 昔日盐外', details: ['室内实景', '侧面 / 背面外立面'] },
  { label: '音乐厅圆弧玻璃塔', zoneId: 'sport', building: '白色音乐厅与圆弧玻璃塔外景', era: '2021–2026 今日盐外', details: ['建筑正面 / 门头招牌', '侧面 / 背面外立面'] },
  { label: '老红顶凉亭与弯月水池', zoneId: 'corridor', building: '老红顶六角凉亭与碎拼鹅卵石广场', era: '2002–2010 早期记忆', details: ['周边道路 / 绿化 / 凉亭', '昔日已拆改老景'] },
  { label: '美乐幼儿园与小黄校车', zoneId: 'kinder_primary', building: '昔日美乐幼儿园操场与小黄校车', era: '2011–2020 昔日盐外', details: ['昔日已拆改老景', '建筑正面 / 门头招牌'] },
];

export function buildContributeSummary({ zoneLabel, building, era, details }) {
  const z = String(zoneLabel || '校园片区').trim();
  const b = String(building || '待补充建筑').trim();
  const e = String(era || CONTRIBUTE_ERAS[2]).trim();
  const d = (details && details.length) ? details.map((x) => String(x).trim()).join('、') : '外观综合参考';
  return `【成都盐外补图｜${z}｜${b}｜${e}｜${d}】`;
}

export async function copyPlainText(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

let modalHandlers = null;

export function createContributeModal(opts = {}) {
  let mask = document.getElementById('contributeModal');
  if (mask) return mask;

  mask = document.createElement('div');
  mask.id = 'contributeModal';
  mask.className = 'card-modal contrib-modal';
  mask.setAttribute('aria-hidden', 'true');
  mask.setAttribute('role', 'dialog');
  mask.setAttribute('aria-label', '成都盐外校友补图建校与老照片投稿');

  const priorityHtml = CONTRIBUTE_PRIORITY_SPOTS.map((sp, i) => (
    `<button type="button" class="contrib-spot-chip" data-spot-idx="${i}">${escHtml(sp.label)}</button>`
  )).join('');

  const zoneOptsHtml = CONTRIBUTE_ZONES.map((z) => (
    `<option value="${escHtml(z.id)}">${escHtml(z.label)}</option>`
  )).join('');

  const eraHtml = CONTRIBUTE_ERAS.map((era, idx) => (
    `<label class="contrib-choice"><input type="radio" name="contribEra" value="${escHtml(era)}"${idx === 2 ? ' checked' : ''}><span>${escHtml(era)}</span></label>`
  )).join('');

  const detailHtml = CONTRIBUTE_DETAILS.map((det, idx) => (
    `<label class="contrib-choice"><input type="checkbox" name="contribDetail" value="${escHtml(det)}"${idx === 0 ? ' checked' : ''}><span>${escHtml(det)}</span></label>`
  )).join('');

  mask.innerHTML = `
    <div class="card-dialog contrib-dialog">
      <div class="card-dialog-head">
        <div>
          <h3>📷 校友补图建校 · 老照片投稿</h3>
          <p>把记忆里的机场路土桥段 76 号修得更还原，所有来稿仅审核入库，不直接公开</p>
        </div>
        <button id="contribCloseBtn" type="button" class="btn-icon" aria-label="关闭">✕</button>
      </div>

      <div class="contrib-tabs" role="tablist">
        <button type="button" class="contrib-tab active" data-ctab="model" role="tab" aria-selected="true">🏛 补拍 3D 校园实景</button>
        <button type="button" class="contrib-tab" data-ctab="photo" role="tab" aria-selected="false">🎞 投稿老照 / 班级回忆入驻</button>
      </div>

      <div id="contribPaneModel" class="contrib-pane">
        <p class="contrib-intro">目前全校 21 组核心建筑与长廊虽已实景精修，但仍有部分楼栋背面、下沉馆外景、昔日老校门与宿舍内景缺少无水印参考照。选好对应楼栋复制定位说明，对照表单上传即可帮我们把 3D 盐外修得更像！</p>

        <div class="contrib-sec">
          <div class="contrib-sec-title">🎯 当前急缺实景（点一下自动填入下方定位）</div>
          <div id="contribPriorityList" class="contrib-spots">${priorityHtml}</div>
        </div>

        <div class="contrib-card">
          <div class="contrib-sec-title">📍 位置与拍摄细节速配</div>
          <div class="contrib-grid">
            <label class="card-field">
              <span>所属片区</span>
              <select id="contribZoneSel">${zoneOptsHtml}</select>
            </label>
            <label class="card-field">
              <span>具体建筑或场景</span>
              <select id="contribBldSel"></select>
            </label>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">拍摄年代</div>
            <div class="contrib-choices" id="contribEraGroup">${eraHtml}</div>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">可补充的细节（可多选）</div>
            <div class="contrib-choices" id="contribDetailGroup">${detailHtml}</div>
          </div>
          <div class="contrib-preview-box">
            <span class="contrib-preview-lbl">定位说明预览（前往投稿时自动复制，直接粘贴进收集表备注即可）：</span>
            <code id="contribPreviewText" class="contrib-preview-code"></code>
          </div>
        </div>

        <div id="contribFeedback" class="contrib-feedback" hidden role="status" aria-live="polite"></div>

        <div class="contrib-foot">
          <button id="contribCopyBtn" type="button" class="alumni-btn-soft">📋 仅复制定位说明</button>
          <button id="contribGoBtn" type="button" class="alumni-btn-primary">📤 复制说明并前往投稿 →</button>
        </div>
      </div>

      <div id="contribPanePhoto" class="contrib-pane" hidden>
        <div class="contrib-photo-cards">
          <article class="contrib-way-card">
            <strong>📮 校园老照片 / 活动合影投稿</strong>
            <p>欢迎投递运动会、英语节、歌手大赛、毕业典礼、操场/教室日常等无水印老照片，或告知不便公开展示的照片申请撤除。</p>
            <a class="alumni-btn-primary" href="${YANWAI_CONTRIBUTE_FORM_URL}" target="_blank" rel="noopener">打开盐外老照片收集表 →</a>
          </article>
          <article class="contrib-way-card">
            <strong>🔐 班级专属加密回忆相册入驻</strong>
            <p>想为自己那一届、自己班建立独立暗号保护的拍立得回忆墙？可先在「同学回忆」页由创建人本地加密生成回忆包（连管理员也看不到明文暗号与原照），再提交入驻官网。</p>
            <button id="contribGoAlumniCreateBtn" type="button" class="alumni-btn-soft">✨ 去创建我们班的回忆相册 →</button>
          </article>
        </div>
      </div>

      <p class="contrib-legal-note">公益非商用提示：本站为盐外校友公益留念、非学校官网，严禁将本站图文与 3D 画面用于商用；来稿版权仍归原作者所有，仅作公益校园还原参考或署名展示，随时可申请撤除。</p>
    </div>`;

  document.body.appendChild(mask);

  const zoneSel = mask.querySelector('#contribZoneSel');
  const bldSel = mask.querySelector('#contribBldSel');
  const previewEl = mask.querySelector('#contribPreviewText');
  const feedbackEl = mask.querySelector('#contribFeedback');
  const paneModel = mask.querySelector('#contribPaneModel');
  const panePhoto = mask.querySelector('#contribPanePhoto');

  function setTab(tab) {
    const isModel = tab !== 'photo';
    paneModel.hidden = !isModel;
    panePhoto.hidden = isModel;
    mask.querySelectorAll('.contrib-tab').forEach((b) => {
      const on = (b.dataset.ctab === (isModel ? 'model' : 'photo'));
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function syncBuildings(preferBuilding = null) {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    bldSel.innerHTML = z.buildings.map((b) => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
    if (preferBuilding && z.buildings.includes(preferBuilding)) {
      bldSel.value = preferBuilding;
    }
    updatePreview();
  }

  function getSelection() {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    const eraInput = mask.querySelector('input[name="contribEra"]:checked');
    const detailInputs = Array.from(mask.querySelectorAll('input[name="contribDetail"]:checked'));
    return {
      zoneId: z.id,
      zoneLabel: z.label,
      building: bldSel.value || z.buildings[0],
      era: eraInput ? eraInput.value : CONTRIBUTE_ERAS[2],
      details: detailInputs.map((el) => el.value),
    };
  }

  function updatePreview() {
    const summary = buildContributeSummary(getSelection());
    previewEl.textContent = summary;
    return summary;
  }

  function showFeedback(msg) {
    feedbackEl.textContent = String(msg || '');
    feedbackEl.hidden = !msg;
  }

  function applySpotPreset(spot) {
    if (!spot) return;
    zoneSel.value = spot.zoneId;
    syncBuildings(spot.building);
    if (spot.era) {
      const radio = mask.querySelector(`input[name="contribEra"][value="${spot.era}"]`);
      if (radio) radio.checked = true;
    }
    if (Array.isArray(spot.details) && spot.details.length) {
      mask.querySelectorAll('input[name="contribDetail"]').forEach((cb) => {
        cb.checked = spot.details.includes(cb.value);
      });
    }
    updatePreview();
  }

  function closeModal() {
    mask.classList.remove('open');
    mask.setAttribute('aria-hidden', 'true');
  }

  mask.querySelectorAll('.contrib-tab').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.ctab));
  });
  zoneSel.addEventListener('change', () => syncBuildings());
  bldSel.addEventListener('change', updatePreview);
  mask.querySelector('#contribEraGroup').addEventListener('change', updatePreview);
  mask.querySelector('#contribDetailGroup').addEventListener('change', updatePreview);

  mask.querySelectorAll('.contrib-spot-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.spotIdx);
      const sp = CONTRIBUTE_PRIORITY_SPOTS[idx];
      mask.querySelectorAll('.contrib-spot-chip').forEach((b) => b.classList.toggle('active', b === btn));
      applySpotPreset(sp);
      showFeedback(`已定位到「${sp.label}」，点下方按钮即可自动复制说明并打开盐外投稿表。`);
    });
  });

  mask.querySelector('#contribCopyBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    showFeedback(`已复制定位说明：${txt}，打开收集表后可直接粘贴。`);
  });

  mask.querySelector('#contribGoBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    showFeedback('已自动复制定位说明，正在新标签打开成都盐外专属收集表…');
    window.open(YANWAI_CONTRIBUTE_FORM_URL, '_blank', 'noopener,noreferrer');
  });

  mask.querySelector('#contribGoAlumniCreateBtn').addEventListener('click', () => {
    closeModal();
    if (typeof opts.onOpenAlumniCreator === 'function') opts.onOpenAlumniCreator();
  });

  mask.querySelector('#contribCloseBtn').addEventListener('click', closeModal);
  mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mask.classList.contains('open')) closeModal(); });

  zoneSel.value = 'pool_lib';
  syncBuildings('今日下沉式图书馆外观正立面（急缺）');

  modalHandlers = {
    mask,
    setTab,
    applySpotPreset,
    getSelection,
    getSummary: updatePreview,
    showFeedback,
    closeModal,
    zoneSel,
    syncBuildings,
  };
  return mask;
}

export function openContributeModal(options = {}) {
  const { preset = null, tab = 'model', onOpenAlumniCreator = null } = typeof options === 'string'
    ? { preset: options }
    : (options || {});
  createContributeModal({ onOpenAlumniCreator });
  if (!modalHandlers) return null;
  modalHandlers.showFeedback('');
  modalHandlers.setTab(tab);
  if (preset) {
    const sp = CONTRIBUTE_PRIORITY_SPOTS.find((x) => x.label.includes(preset) || x.building.includes(preset));
    if (sp) modalHandlers.applySpotPreset(sp);
  }
  modalHandlers.mask.classList.add('open');
  modalHandlers.mask.setAttribute('aria-hidden', 'false');
  const dlg = modalHandlers.mask.querySelector('.contrib-dialog');
  const r = dlg.getBoundingClientRect();
  return {
    opened: modalHandlers.mask.classList.contains('open'),
    summary: modalHandlers.getSummary(),
    formUrl: YANWAI_CONTRIBUTE_FORM_URL,
    insideViewport: r.left >= -1 && r.top >= -1 && r.right <= window.innerWidth + 1 && r.bottom <= window.innerHeight + 1,
  };
}

export function closeContributeModal() {
  if (modalHandlers) modalHandlers.closeModal();
}
