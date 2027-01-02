// 成都盐外 · 时光影集 v83 校友共同完善校园记忆与实盘缺口投稿系统
// 复用腾讯文档收集表：严禁把复制或打开表单误示为「已提交成功」；严禁自动发测试垃圾数据；所有文本纯文本安全转义防 XSS。
export const YANWAI_CONTRIBUTE_FORM_URL = 'https://docs.qq.com/form/page/DWGZvbkxGVHBmUFpp';

const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

// 4 类标准化投稿模板
export const CONTRIBUTE_TEMPLATES = Object.freeze([
  { id: 'old_photo',    label: '📷 补充老照片',       desc: '补充 2002—2013 早期年份或任意地标的无水印校园实拍原照' },
  { id: 'story',        label: '✍ 讲讲当年的故事',   desc: '写下你在盐外某处角落的真实回忆，经审核后署名或匿名入驻记忆故事区' },
  { id: 'detail_fix',   label: '📐 纠正建筑/校园细节', desc: '指出 3D 校园或年代标注里的细节偏差，帮我们把盐外修得更准' },
  { id: 'interior_ref', label: '🚪 补充室内或旧原貌', desc: '补充老教室、宿舍、食堂、小卖部、实验楼或已拆改老景参考照' },
]);

// 基于 data.json + photo-meta.json 8,374 张照片实盘统计的真实缺口年份（严禁把已有大量照片的 2014–2026 误标为缺失）
export const REAL_GAP_YEARS = Object.freeze([
  { year: 2002, count: 2, status: 'scarce', note: '仅存 2 张早期扫描件（老校门与宿舍内景）' },
  { year: 2003, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2004, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2005, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2006, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2007, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2008, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2009, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2010, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2011, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2012, count: 0, status: 'missing', note: '暂无照片' },
  { year: 2013, count: 0, status: 'missing', note: '暂无照片' },
]);

export const CONTRIBUTE_ZONES = [
  {
    id: 'gate',
    label: '校门与孔子广场（机场路土桥段 76 号）',
    buildings: [
      '昔日老校门与红瓦门房、棕褐影壁（缺高清无水印原照）',
      '今日三开间灰石牌坊与樱花夹道',
      '孔子像与校门广场',
      '校门外机场路土桥段街景',
      '其他校门区域',
    ],
  },
  {
    id: 'teach',
    label: '教学楼、实验楼与行政办公区',
    buildings: [
      '双独栋实验楼外景与绿藤隧道（0 实拍缺口）',
      '小学部旧主楼东立面原貌（缺正面全景实拍）',
      '中学部教学楼与十字喷水池（缺近年高层同角度新照）',
      '行政办公楼（老图书馆）与蓝白格广场',
      '国际部双楼与北侧枕木小路',
    ],
  },
  {
    id: 'pool_lib',
    label: '露天老泳池 ↔ 下沉式图书馆',
    buildings: [
      '昔日露天六泳道老泳池（缺正东平视同机位实拍）',
      '今日下沉式图书馆更多角度（已有正立面 lm_018，欢迎补雨景/湖蓝顶/夜景）',
      '下沉图书馆东南角红色电话亭',
      '老泳池更衣室与南侧通道',
    ],
  },
  {
    id: 'corridor',
    label: '标志性长廊与校园水景',
    buildings: [
      '今日蓝色文化长廊内部实拍（缺 2021 后同角度内景）',
      '昔日蓝顶爬山虎风雨走廊',
      '梧桐林荫大道与宣传展板',
      '女生公寓北侧弯月水池与红砖内院',
    ],
  },
  {
    id: 'sport',
    label: '操场、篮球场与音乐厅',
    buildings: [
      '300米塑胶田径场与足球场草坪',
      '北区露天篮球场',
      '白色音乐厅与圆弧玻璃塔外景/内景',
    ],
  },
  {
    id: 'dorm_canteen',
    label: '学生食堂、宿舍与小卖部',
    buildings: [
      '男生公寓外立面实拍（0 实拍缺口）',
      '昔日临时板房小卖部实拍（0 实拍缺口）',
      '学生一二食堂近年外景（缺 2021 后外景对比照）',
      '女生公寓近年外景与宿舍室内实景',
    ],
  },
  {
    id: 'kinder_primary',
    label: '美乐幼儿园 ↔ 盐外附小北楼群',
    buildings: [
      '昔日美乐幼儿园操场、后院与小黄校车',
      '今日盐外附小北楼群与彩色活动场',
      '校园航拍全景或远眺视角',
    ],
  },
];

export const CONTRIBUTE_ERAS = [
  '2002–2010 早期记忆',
  '2011–2020 昔日盐外',
  '2021–2026 今日盐外',
];

export const CONTRIBUTE_STAGES = [
  '不限 / 全校',
  '小学 / 附小',
  '初中',
  '高中',
  '国际部',
  '教职工 / 校友',
];

export const CONTRIBUTE_DETAILS = [
  '建筑正面 / 门头招牌',
  '侧面 / 背面外立面',
  '走廊 / 屋顶 / 窗户细节',
  '室内实景',
  '周边道路 / 绿化 / 活动场景',
  '昔日已拆改老景',
];

// 严格依据 8,374 张照片实盘审计生成的真实缺口清单（不误标已有正立面的下沉馆）
export const CONTRIBUTE_PRIORITY_SPOTS = [
  { label: '男生公寓外景（0 实拍）', zoneId: 'dorm_canteen', building: '男生公寓外立面实拍（0 实拍缺口）', era: '2011–2020 昔日盐外', details: ['建筑正面 / 门头招牌', '侧面 / 背面外立面'], template: 'old_photo', landmarkId: 'dorm' },
  { label: '昔日板房小卖部（0 实拍）', zoneId: 'dorm_canteen', building: '昔日临时板房小卖部实拍（0 实拍缺口）', era: '2011–2020 昔日盐外', details: ['昔日已拆改老景', '室内实景'], template: 'interior_ref', landmarkId: 'shop' },
  { label: '双独栋实验楼（0 实拍）', zoneId: 'teach', building: '双独栋实验楼外景与绿藤隧道（0 实拍缺口）', era: '2011–2020 昔日盐外', details: ['建筑正面 / 门头招牌', '走廊 / 屋顶 / 窗户细节'], template: 'old_photo', landmarkId: 'lab' },
  { label: '2002–2010 无水印老校门', zoneId: 'gate', building: '昔日老校门与红瓦门房、棕褐影壁（缺高清无水印原照）', era: '2002–2010 早期记忆', details: ['建筑正面 / 门头招牌', '昔日已拆改老景'], template: 'old_photo', landmarkId: 'gate' },
  { label: '小学部旧主楼正立面', zoneId: 'teach', building: '小学部旧主楼东立面原貌（缺正面全景实拍）', era: '2011–2020 昔日盐外', details: ['建筑正面 / 门头招牌', '走廊 / 屋顶 / 窗户细节'], template: 'old_photo', landmarkId: 'primary' },
  { label: '今日蓝色文化长廊内景', zoneId: 'corridor', building: '今日蓝色文化长廊内部实拍（缺 2021 后同角度内景）', era: '2021–2026 今日盐外', details: ['走廊 / 屋顶 / 窗户细节'], template: 'old_photo', landmarkId: 'blue-corridor' },
  { label: '十字喷水池近年高层俯拍', zoneId: 'teach', building: '中学部教学楼与十字喷水池（缺近年高层同角度新照）', era: '2021–2026 今日盐外', details: ['周边道路 / 绿化 / 活动场景'], template: 'old_photo', landmarkId: 'fountain' },
  { label: '学生食堂近年外景新照', zoneId: 'dorm_canteen', building: '学生一二食堂近年外景（缺 2021 后外景对比照）', era: '2021–2026 今日盐外', details: ['建筑正面 / 门头招牌'], template: 'old_photo', landmarkId: 'canteen' },
];

export function buildContributeSummary({ template, zoneLabel, building, era, year, stage, details, scope, storyText, isCorrection }) {
  if (isCorrection) {
    const z = String(zoneLabel || '相关页面/照片').trim();
    const b = String(building || '需更正或撤下条目').trim();
    const note = String(storyText || '请填写照片编号/页面位置及更正或撤下诉求').trim();
    return `【成都盐外信息更正与撤下申请｜${z}｜${b}｜说明：${note}】`;
  }
  const tplObj = CONTRIBUTE_TEMPLATES.find((t) => t.id === template) || CONTRIBUTE_TEMPLATES[0];
  const z = String(zoneLabel || '校园片区').trim();
  const b = String(building || '待补充建筑').trim();
  const e = String(era || CONTRIBUTE_ERAS[1]).trim();
  const y = year ? `${year}年` : '年份待补充';
  const st = String(stage || '不限').trim();
  const d = (details && details.length) ? details.map((x) => String(x).trim()).join('、') : '综合参考';
  const sc = scope === 'model_only' ? '授权：仅限3D建模参考（绝不公开展示）' : '授权：允许审核去EXIF后公益公开展示';
  const extra = storyText ? `｜回忆/说明：${String(storyText).trim()}` : '';
  return `【成都盐外共建｜${tplObj.label.replace(/^[^\u4e00-\u9fa5]+/, '')}｜${z}｜${b}｜${e}｜${y}｜${st}｜${d}｜${sc}${extra}】`;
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
  mask.setAttribute('aria-label', '成都盐外校友共同完善校园记忆');

  const tplHtml = CONTRIBUTE_TEMPLATES.map((t, i) => (
    `<button type="button" class="contrib-tpl-btn${i === 0 ? ' active' : ''}" data-tpl-id="${t.id}">${escHtml(t.label)}</button>`
  )).join('');

  const gapYearHtml = REAL_GAP_YEARS.map((g) => (
    `<button type="button" class="contrib-year-chip${g.count === 0 ? ' is-zero' : ''}" data-gap-year="${g.year}" title="${escHtml(g.note)}">${g.year}${g.count === 0 ? '·0张' : `·${g.count}张`}</button>`
  )).join('');

  const priorityHtml = CONTRIBUTE_PRIORITY_SPOTS.map((sp, i) => (
    `<button type="button" class="contrib-spot-chip" data-spot-idx="${i}">${escHtml(sp.label)}</button>`
  )).join('');

  const zoneOptsHtml = CONTRIBUTE_ZONES.map((z) => (
    `<option value="${escHtml(z.id)}">${escHtml(z.label)}</option>`
  )).join('');

  const stageOptsHtml = CONTRIBUTE_STAGES.map((st) => (
    `<option value="${escHtml(st)}">${escHtml(st)}</option>`
  )).join('');

  const eraHtml = CONTRIBUTE_ERAS.map((era, idx) => (
    `<label class="contrib-choice"><input type="radio" name="contribEra" value="${escHtml(era)}"${idx === 1 ? ' checked' : ''}><span>${escHtml(era)}</span></label>`
  )).join('');

  const detailHtml = CONTRIBUTE_DETAILS.map((det, idx) => (
    `<label class="contrib-choice"><input type="checkbox" name="contribDetail" value="${escHtml(det)}"${idx === 0 ? ' checked' : ''}><span>${escHtml(det)}</span></label>`
  )).join('');

  mask.innerHTML = `
    <div class="card-dialog contrib-dialog">
      <div class="card-dialog-head">
        <div>
          <h3>📷 一起补全盐外的记忆 · 投稿与更正</h3>
          <p>所有来稿均须站长离线审核、剥离 EXIF 定位信息后再入库；未审核稿件与私人联系方式绝不公开</p>
        </div>
        <button id="contribCloseBtn" type="button" class="btn-icon" aria-label="关闭">✕</button>
      </div>

      <div class="contrib-tabs" role="tablist">
        <button type="button" class="contrib-tab active" data-ctab="model" role="tab" aria-selected="true">✍ 我记得这里 / 补图共建</button>
        <button type="button" class="contrib-tab" data-ctab="photo" role="tab" aria-selected="false">🔐 班级暗房入驻 / 撤下申请</button>
      </div>

      <div id="contribPaneModel" class="contrib-pane">
        <div class="contrib-sec">
          <div class="contrib-sec-title">1. 选择投稿类型（4 类模板）</div>
          <div class="contrib-tpl-row" id="contribTplRow">${tplHtml}</div>
          <p id="contribTplDesc" class="contrib-tpl-desc">${escHtml(CONTRIBUTE_TEMPLATES[0].desc)}</p>
        </div>

        <div class="contrib-sec">
          <div class="contrib-sec-title">2. 实盘缺口直达（基于站内 8,374 张照片真实统计：2003–2013 为 0 张缺口，点选自动带入）</div>
          <div class="contrib-year-strip" id="contribGapYears">${gapYearHtml}</div>
          <div id="contribPriorityList" class="contrib-spots">${priorityHtml}</div>
          <div class="contrib-poster-strip">
            <span>想发校友群一起翻老相册？一键生成带二维码的高清征集海报</span>
            <button type="button" id="contribOpenPosterBtn" class="btn-soft">📣 生成微信群寻图海报</button>
          </div>
        </div>

        <div class="contrib-card">
          <div class="contrib-card-head">
            <div class="contrib-sec-title">3. 填写记忆定位与授权范围（自动带入后可自由修改）</div>
            <button type="button" id="contribClearBtn" class="contrib-clear-btn">🗑 清空重填</button>
          </div>
          <div class="contrib-grid">
            <label class="card-field">
              <span>所属片区</span>
              <select id="contribZoneSel">${zoneOptsHtml}</select>
            </label>
            <label class="card-field">
              <span>具体建筑或地标</span>
              <select id="contribBldSel"></select>
            </label>
            <label class="card-field">
              <span>拍摄 / 回忆年份（2002–2026，选填）</span>
              <input id="contribYearInput" type="number" min="2002" max="2026" placeholder="如 2009">
            </label>
            <label class="card-field">
              <span>学段（选填）</span>
              <select id="contribStageSel">${stageOptsHtml}</select>
            </label>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">年代范围</div>
            <div class="contrib-choices" id="contribEraGroup">${eraHtml}</div>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">画面细节（可多选）</div>
            <div class="contrib-choices" id="contribDetailGroup">${detailHtml}</div>
          </div>
          <div class="contrib-block">
            <div class="contrib-lbl">授权范围（严格离线分流保护隐私）</div>
            <div class="contrib-choices" id="contribScopeGroup">
              <label class="contrib-choice"><input type="radio" name="contribScope" value="public" checked><span>允许审核剥离 EXIF 后公益展示（可署名或匿名）</span></label>
              <label class="contrib-choice"><input type="radio" name="contribScope" value="model_only"><span>仅限 3D 建模参考，绝不公开展示与上传公开库</span></label>
            </div>
          </div>
          <label class="card-field contrib-story-field">
            <span>记忆片段 / 纠错详情 / 署名意愿（选填，勿填写手机号或身份证号）</span>
            <textarea id="contribStoryInput" rows="2" maxlength="400" placeholder="例如：2008 年夏天在老泳池北走廊买过小布丁……（署名可填「2011届某校友」或留空匿名）"></textarea>
          </label>
          <div class="contrib-preview-box">
            <span class="contrib-preview-lbl">规范投稿文本预览（步骤：一键复制 → 打开腾讯文档收集表粘贴并上传照片 → 在收集表点击提交）：</span>
            <code id="contribPreviewText" class="contrib-preview-code"></code>
          </div>
        </div>

        <div id="contribFeedback" class="contrib-feedback" hidden role="status" aria-live="polite"></div>

        <div class="contrib-foot">
          <button id="contribCopyBtn" type="button" class="alumni-btn-soft">📋 复制规范投稿文本</button>
          <button id="contribGoBtn" type="button" class="alumni-btn-primary">📤 复制文本并打开腾讯文档收集表 →</button>
        </div>
      </div>

      <div id="contribPanePhoto" class="contrib-pane" hidden>
        <div class="contrib-photo-cards">
          <article class="contrib-way-card">
            <strong>🛡 信息更正与撤下申请</strong>
            <p>如站内公开照片或校史信息存在年份误差、涉及个人肖像不便展示或需更正署名，点下方按钮一键带入「信息更正与撤下申请」模板，核实后将及时处理并撤下。</p>
            <button id="contribCorrectionBtn" type="button" class="alumni-btn-primary">🛡 填写信息更正 / 撤下申请 →</button>
          </article>
          <article class="contrib-way-card">
            <strong>🔐 班级专属暗房回忆相册入驻</strong>
            <p>想为自己班建立独立暗号保护的拍立得回忆墙？可在「同学回忆」页本地加密生成班级回忆包（保持暗房隔离，原图与明文暗号不进公开库），再通过收集表提交。</p>
            <button id="contribGoAlumniCreateBtn" type="button" class="alumni-btn-soft">✨ 去创建我们班的回忆相册 →</button>
          </article>
        </div>
      </div>

      <p class="contrib-legal-note">隐私与安全说明：本站无人脸识别、不收集真实姓名与联系方式；公开入库照片均离线剥离 EXIF 定位与设备信息；复制文本或打开收集表均不代表已自动提交，请在腾讯文档页面完成最终提交。</p>
    </div>`;

  document.body.appendChild(mask);

  const zoneSel = mask.querySelector('#contribZoneSel');
  const bldSel = mask.querySelector('#contribBldSel');
  const yearInp = mask.querySelector('#contribYearInput');
  const stageSel = mask.querySelector('#contribStageSel');
  const storyInp = mask.querySelector('#contribStoryInput');
  const previewEl = mask.querySelector('#contribPreviewText');
  const feedbackEl = mask.querySelector('#contribFeedback');
  const paneModel = mask.querySelector('#contribPaneModel');
  const panePhoto = mask.querySelector('#contribPanePhoto');
  const tplDescEl = mask.querySelector('#contribTplDesc');

  let activeTemplate = 'old_photo';
  let isCorrectionMode = false;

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

  function setTemplate(tplId) {
    const found = CONTRIBUTE_TEMPLATES.find((t) => t.id === tplId) || CONTRIBUTE_TEMPLATES[0];
    activeTemplate = found.id;
    isCorrectionMode = false;
    mask.querySelectorAll('.contrib-tpl-btn').forEach((b) => b.classList.toggle('active', b.dataset.tplId === found.id));
    if (tplDescEl) tplDescEl.textContent = found.desc;
    updatePreview();
  }

  function syncBuildings(preferBuilding = null) {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    bldSel.innerHTML = z.buildings.map((b) => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
    if (preferBuilding) {
      const matched = z.buildings.find((b) => b === preferBuilding || b.includes(preferBuilding));
      if (matched) bldSel.value = matched;
    }
    updatePreview();
  }

  function getSelection() {
    const z = CONTRIBUTE_ZONES.find((item) => item.id === zoneSel.value) || CONTRIBUTE_ZONES[0];
    const eraInput = mask.querySelector('input[name="contribEra"]:checked');
    const scopeInput = mask.querySelector('input[name="contribScope"]:checked');
    const detailInputs = Array.from(mask.querySelectorAll('input[name="contribDetail"]:checked'));
    return {
      template: activeTemplate,
      isCorrection: isCorrectionMode,
      zoneId: z.id,
      zoneLabel: z.label,
      building: bldSel.value || z.buildings[0],
      era: eraInput ? eraInput.value : CONTRIBUTE_ERAS[1],
      year: yearInp.value ? Number(yearInp.value) : null,
      stage: stageSel.value,
      scope: scopeInput ? scopeInput.value : 'public',
      details: detailInputs.map((el) => el.value),
      storyText: storyInp.value,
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

  function clearFields() {
    isCorrectionMode = false;
    setTemplate('old_photo');
    zoneSel.value = CONTRIBUTE_ZONES[0].id;
    syncBuildings();
    yearInp.value = '';
    stageSel.value = CONTRIBUTE_STAGES[0];
    storyInp.value = '';
    const pubRadio = mask.querySelector('input[name="contribScope"][value="public"]');
    if (pubRadio) pubRadio.checked = true;
    mask.querySelectorAll('.contrib-spot-chip, .contrib-year-chip').forEach((b) => b.classList.remove('active'));
    updatePreview();
    showFeedback('已清空已填内容，你可以自由选择任意年份、地点或模板重新填写。');
  }

  function applySpotPreset(spot) {
    if (!spot) return;
    isCorrectionMode = false;
    if (spot.template) setTemplate(spot.template);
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

  function autoFillFromContext(ctx = {}) {
    isCorrectionMode = Boolean(ctx.correction);
    if (ctx.template) setTemplate(ctx.template);
    const placeTxt = String(ctx.place || ctx.preset || '');
    if (placeTxt) {
      const spotMatch = CONTRIBUTE_PRIORITY_SPOTS.find((x) => x.label.includes(placeTxt) || x.building.includes(placeTxt) || (ctx.landmarkId && x.landmarkId === ctx.landmarkId));
      if (spotMatch) {
        applySpotPreset(spotMatch);
      } else {
        for (const z of CONTRIBUTE_ZONES) {
          const bm = z.buildings.find((b) => b.includes(placeTxt) || placeTxt.includes(b.slice(0, 3)));
          if (bm || z.label.includes(placeTxt)) {
            zoneSel.value = z.id;
            syncBuildings(bm || null);
            break;
          }
        }
      }
    }
    if (ctx.year) {
      const y = Number(ctx.year);
      if (Number.isFinite(y) && y >= 2002 && y <= 2026) {
        yearInp.value = String(y);
        const eraVal = y <= 2010 ? CONTRIBUTE_ERAS[0] : (y <= 2020 ? CONTRIBUTE_ERAS[1] : CONTRIBUTE_ERAS[2]);
        const r = mask.querySelector(`input[name="contribEra"][value="${eraVal}"]`);
        if (r) r.checked = true;
      }
    }
    if (ctx.stage) {
      const st = CONTRIBUTE_STAGES.find((s) => s.includes(ctx.stage));
      if (st) stageSel.value = st;
    }
    if (ctx.hint) {
      storyInp.value = String(ctx.hint).slice(0, 400);
    }
    if (ctx.correction) {
      isCorrectionMode = true;
      setTab('model');
      storyInp.placeholder = '请写明需要更正或撤下的照片位置、年份或原因，核实后及时处理';
    }
    updatePreview();
  }

  function closeModal() {
    mask.classList.remove('open');
    mask.setAttribute('aria-hidden', 'true');
  }

  mask.querySelectorAll('.contrib-tab').forEach((btn) => btn.addEventListener('click', () => setTab(btn.dataset.ctab)));
  mask.querySelectorAll('.contrib-tpl-btn').forEach((btn) => btn.addEventListener('click', () => setTemplate(btn.dataset.tplId)));
  zoneSel.addEventListener('change', () => syncBuildings());
  bldSel.addEventListener('change', updatePreview);
  yearInp.addEventListener('input', updatePreview);
  stageSel.addEventListener('change', updatePreview);
  storyInp.addEventListener('input', updatePreview);
  mask.querySelector('#contribEraGroup').addEventListener('change', updatePreview);
  mask.querySelector('#contribDetailGroup').addEventListener('change', updatePreview);
  mask.querySelector('#contribScopeGroup').addEventListener('change', updatePreview);
  mask.querySelector('#contribClearBtn').addEventListener('click', clearFields);

  mask.querySelectorAll('.contrib-year-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const y = Number(btn.dataset.gapYear);
      mask.querySelectorAll('.contrib-year-chip').forEach((b) => b.classList.toggle('active', b === btn));
      autoFillFromContext({ year: y, template: 'old_photo' });
      showFeedback(`已自动带入缺口年份 ${y} 年（当前可自由修改或清空），请复制说明后到收集表上传该年老照片。`);
    });
  });

  mask.querySelectorAll('.contrib-spot-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.spotIdx);
      const sp = CONTRIBUTE_PRIORITY_SPOTS[idx];
      mask.querySelectorAll('.contrib-spot-chip').forEach((b) => b.classList.toggle('active', b === btn));
      applySpotPreset(sp);
      showFeedback(`已自动定位到「${sp.label}」，请复制说明并打开腾讯文档收集表粘贴上传。`);
    });
  });

  mask.querySelector('#contribCopyBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    showFeedback('已复制规范投稿文本（尚未提交）。请打开腾讯文档收集表粘贴文本、上传照片并在收集表内点击提交。');
  });

  mask.querySelector('#contribGoBtn').addEventListener('click', async () => {
    const txt = updatePreview();
    await copyPlainText(txt);
    showFeedback('已复制投稿文本并正在新标签打开腾讯文档收集表（注意：此处不会自动提交，请在新页面粘贴说明并点击提交按钮）。');
    window.open(YANWAI_CONTRIBUTE_FORM_URL, '_blank', 'noopener,noreferrer');
  });

  mask.querySelector('#contribCorrectionBtn').addEventListener('click', () => {
    autoFillFromContext({ correction: true, hint: '申请更正或撤下：' });
    showFeedback('已切换为「信息更正与撤下申请」模板，请补充具体位置后复制并打开收集表提交，站长核实后及时撤下。');
  });

  mask.querySelector('#contribGoAlumniCreateBtn').addEventListener('click', () => {
    closeModal();
    if (typeof opts.onOpenAlumniCreator === 'function') opts.onOpenAlumniCreator();
  });

  mask.querySelector('#contribOpenPosterBtn')?.addEventListener('click', () => {
    closeModal();
    if (typeof window.__yanwaiOpenSeekPoster === 'function') {
      window.__yanwaiOpenSeekPoster({ qrTargetId: 'form' });
    }
  });

  mask.querySelector('#contribCloseBtn').addEventListener('click', closeModal);
  mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mask.classList.contains('open')) closeModal(); });

  zoneSel.value = 'dorm_canteen';
  syncBuildings('男生公寓外立面实拍（0 实拍缺口）');

  modalHandlers = {
    mask,
    setTab,
    setTemplate,
    applySpotPreset,
    autoFillFromContext,
    clearFields,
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
  const norm = typeof options === 'string' ? { preset: options } : (options || {});
  const { tab = 'model', onOpenAlumniCreator = null } = norm;
  createContributeModal({ onOpenAlumniCreator });
  if (!modalHandlers) return null;
  modalHandlers.showFeedback('');
  modalHandlers.setTab(tab === 'photo' && !norm.place && !norm.year && !norm.template ? 'photo' : 'model');
  if (norm.preset || norm.place || norm.year || norm.stage || norm.template || norm.hint || norm.correction) {
    modalHandlers.autoFillFromContext(norm);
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
