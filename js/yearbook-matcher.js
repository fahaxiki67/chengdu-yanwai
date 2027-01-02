// 成都盐外 · 个人专属校园回忆册 · 时间计算与可靠照片匹配引擎（v79）
// 严格保护：纯前端计算，零 Three.js 依赖，不改写原始 data.json，不收集个人信息，不杜撰校史与人物。

import {
  UNIFIED_LANDMARKS,
  getPhotoMeta,
  getPhotoDisplayInfo,
  getPhotosForUnifiedLandmark,
} from './photo-meta.js?v=91';

export const SCHOOL_STAGES = [
  { id: 'primary',        label: '小学',       years: 6,  scope: ['primary'] },
  { id: 'middle',         label: '初中',       years: 3,  scope: ['middle'] },
  { id: 'high',           label: '高中',       years: 3,  scope: ['high'] },
  { id: 'primary_middle', label: '小学至初中', years: 9,  scope: ['primary', 'middle'] },
  { id: 'middle_high',    label: '初中至高中', years: 6,  scope: ['middle', 'high'] },
  { id: 'primary_high',   label: '小学至高中', years: 12, scope: ['primary', 'middle', 'high'] },
  { id: 'custom',         label: '自定义时间', years: 3,  scope: ['primary', 'middle', 'high'] },
];

export const STAGE_BY_ID = new Map(SCHOOL_STAGES.map((s) => [s.id, s]));

// 经过核实的成都盐外校史大事记（与校史今昔页保持完全一致，严禁杜撰）
export const VERIFIED_HISTORY_NOTES = [
  { from: 2002, to: 2005, period: '2002–2005', text: '2002 年成都市盐道街中学外语学校在机场路土桥段 76 号创办，实行十二年一贯寄宿制办学，红瓦门房与棕褐影壁成为最早的盐外记忆。' },
  { from: 2006, to: 2010, period: '2006–2010', text: '露天六泳道老泳池、蓝顶爬山虎风雨走廊、梧桐大道与小黄校车陪伴着一代又一代寄宿生，学校先后获评「全国民办教育先进集体」「四川省阳光体育示范校」。' },
  { from: 2011, to: 2015, period: '2011–2015', text: '校园寄宿与外语特色日趋成熟，周五放学拉着行李箱奔向机场路校门、周日下午又在暖阳里拖箱返校，成为盐外人共通的周末节拍。' },
  { from: 2016, to: 2018, period: '2016–2018', text: '2016 年学校党总支获评「成都市先进基层党组织」；2018 年获四川省人民政府授予「四川省教育工作先进集体」荣誉称号。' },
  { from: 2019, to: 2021, period: '2019–2021', text: '东南门三开间灰石牌坊、孔子广场与春日樱花道落成；2021 年春露天老泳池原址改建为下沉式现代化图书馆，蓝色文化长廊焕新亮相。' },
  { from: 2022, to: 2023, period: '2022–2023', text: '2022 年建校二十周年之际，学校由「公参民」转设为公办学校并划归双流区管理，开启「两主一参」办学新阶段。' },
  { from: 2024, to: 2026, period: '2024–2026', text: '获评「基础教育课程国际融合创新精品课例资源基地校」与「2025 成都教育风向标学校」，廿余载盐外弦歌不辍。' },
];

// 个人回忆册「记忆里的那些地方」完整清单（按年代智能排序）
export const YEARBOOK_PLACES = [
  { id: 'old_gate',     lmKey: 'gate',         name: '红瓦老校门',         era: 'old',  years: [2002, 2018], desc: '早期红瓦门房与棕褐影壁，许多老校友第一次走进 76 号的地方。', photo: 'photos/landmarks/lm_010.webp', cam3d: { cam: [24, 15, 146], tgt: [19, 4, 118], era: 'old', gate: 'old' } },
  { id: 'arch_gate',    lmKey: 'gate',         name: '牌坊校门与樱花道',   era: 'new',  years: [2019, 2026], desc: '三开间灰石牌坊、孔子广场与春日樱花夹道。', photo: 'photos/landmarks/lm_002.webp', cam3d: { cam: [24, 15, 146], tgt: [19, 4, 118], era: 'new', gate: 'arch' } },
  { id: 'avenue',       lmKey: 'hall',         name: '梧桐大道',           era: 'both', years: [2002, 2026], desc: '从校门一路向北的林荫道，周五放学和周日返校走过无数遍。', photo: 'photos/landmarks/lm_054.webp', cam3d: { cam: [17.5, 3.2, 99], tgt: [17.5, 2.4, 62], era: 'old' } },
  { id: 'middle',       lmKey: 'middle',       name: '中学部教学楼',       era: 'both', years: [2002, 2026], desc: '晚自习亮着灯的走廊、俯瞰操场的窗台，装满初中与高中的青春。', photo: 'photos/landmarks/lm_012.webp', cam3d: { cam: [-1, 16, 20], tgt: [-1, 5, 52], era: 'old' } },
  { id: 'primary',      lmKey: 'primary',      name: '小学部教学楼',       era: 'both', years: [2002, 2026], desc: '波浪青绿压顶、一楼悬空过道穿堂与课间热闹的蓝色小操场。', photo: 'photos/landmarks/lm_014.webp', cam3d: { cam: [-6, 18, 22], tgt: [-29, 5, 16], era: 'old' } },
  { id: 'fountain',     lmKey: 'middle',       name: '十字喷水池',         era: 'both', years: [2002, 2026], desc: '中学部北门前正对操场中轴线的红石八角水池与白色雕塑。', photo: 'photos/landmarks/lm_013.webp', cam3d: { cam: [8, 8, 30], tgt: [-0.5, 2.5, 34], era: 'old' } },
  { id: 'hall',         lmKey: 'hall',         name: '音乐厅',             era: 'both', years: [2002, 2026], desc: '白色圆球天文顶与弧形玻璃塔，艺术节、歌手赛和毕业典礼的舞台。', photo: 'photos/landmarks/lm_030.webp', cam3d: { cam: [27, 19, 146], tgt: [2, 8, 113], era: 'old' } },
  { id: 'blue_corridor',lmKey: 'blue_corridor',name: '蓝色长廊',           era: 'both', years: [2002, 2026], desc: '昔日爬满爬山虎的蓝柱风雨走廊，雨天总能听见落雨声。', photo: 'photos/landmarks/lm_056.webp', cam3d: { cam: [-38.2, 3.2, -23], tgt: [-28.5, 1.8, -33.5], era: 'old' } },
  { id: 'old_pool',     lmKey: 'pool',         name: '老露天游泳池',       era: 'old',  years: [2002, 2020], desc: '六泳道主池、浅蓝出发台与条纹遮阳篷，2021 年春改建为下沉图书馆。', photo: 'photos/landmarks/lm_026.webp', cam3d: { cam: [5, 27, -2], tgt: [-31, 2, -21], era: 'old' } },
  { id: 'playground',   lmKey: 'playground',   name: '300米田径场',        era: 'both', years: [2002, 2026], desc: '运动会、早操、踢足球和傍晚散步绕了一圈又一圈的红色跑道。', photo: 'photos/landmarks/lm_040.webp', cam3d: { cam: [-48, 60, 70], tgt: [0, 1, 0], era: 'old' } },
  { id: 'sleeper_path', lmKey: 'sleeper_path', name: '国际部北侧枕木小路', era: 'both', years: [2002, 2026], desc: '树荫下白鹅卵石嵌着深色枕木的小径与跑道旁长椅。', photo: 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp', cam3d: { cam: [25.3, 3.4, -35.6], tgt: [26.0, 0.5, -18.5], era: 'old' } },
  { id: 'boys_dorm',    lmKey: 'dorm',         name: '男生公寓',           era: 'both', years: [2002, 2026], desc: '北区宿舍楼群，周五下午拖着箱子冲出门，周日傍晚又提着行李回来。', photo: 'photos/landmarks/lm_035.webp', cam3d: { cam: [-24, 18, -86], tgt: [-34, 7, -64], era: 'old' } },
  { id: 'girls_dorm',   lmKey: 'dorm',         name: '女生公寓',           era: 'both', years: [2002, 2026], desc: '红砖小院、弯月水池与爬山虎长廊，傍晚最常听到姐妹们谈笑。', photo: 'photos/landmarks/lm_036.webp', cam3d: { cam: [-5, 24, 90], tgt: [36, 9, 76], era: 'old' } },
  { id: 'canteen',      lmKey: 'canteen',      name: '一食堂 · 二食堂',    era: 'both', years: [2002, 2026], desc: '下课铃一响全校往北区冲去的地方，端着餐盘排队打饭的热气记忆。', photo: 'photos/landmarks/lm_019.webp', cam3d: { cam: [5, 21, -38], tgt: [-17, 5, -69], era: 'old' } },
  { id: 'shop',         lmKey: 'north_court',  name: '小卖部',             era: 'old',  years: [2002, 2020], desc: '老泳池北走廊旁朝向男生宿舍的彩钢板房小卖部，体育课后的一根冰棍。', photo: 'photos/landmarks/lm_047.webp', cam3d: { cam: [-32.0, 3.4, -59.5], tgt: [-29.4, 2.2, -50.6], era: 'old' } },
  { id: 'old_lib',      lmKey: 'admin',        name: '老图书馆 · 行政楼',  era: 'both', years: [2002, 2026], desc: '三层外挑玻璃廊、蓝白格广场乒乓球台与楼顶「关怀心灵」大字。', photo: 'photos/landmarks/lm_016.webp', cam3d: { cam: [10, 14, 42], tgt: [36, 7, 42], era: 'old' } },
  { id: 'sunken_lib',   lmKey: 'library',      name: '下沉图书馆',         era: 'new',  years: [2021, 2026], desc: '2021 年建于老泳池原址的木格栅下沉式图书馆与东南角红电话亭。', photo: 'photos/landmarks/lm_018.webp', cam3d: { cam: [-12, 14, -22], tgt: [-32, 3, -24], era: 'new' } },
];

const NON_MEMORY_TITLE_RE = /通知|告知|倡议|须知|致家长|放假|防控|简章|招生|安全提醒|招聘|公告|公示|中标|采购|防疫|核酸|停课|教研|研讨会|党总支|支部|会议|表彰大会|喜报|录取|一诊|二诊|模拟考|教学质量|安全演练|消防/;
const ANNIVERSARY_REPOST_RE = /校庆特辑|校庆来稿|二十年校庆|20年校庆|廿载|老照片征集|岁月|往昔|回顾|建校二十|建校20/;

const ARRIVAL_KW_RE = /开学|新生|入学|军训|升旗|第一课|迎新|报到|校门|校园全景|校园风光|教学楼|宿舍|校园生活/;
const LIFE_THEMES = [
  { key: 'sports',   label: '运动会与体育', re: /运动会|田径|校运会|篮球|足球|排球|跑操|早操|课间操|广播操|大课间|体育|游泳|羽毛球|乒乓球/ },
  { key: 'art',      label: '艺术与晚会',   re: /艺术节|歌手|合唱|音乐|晚会|元旦|迎新|联欢|汇演|戏剧|舞蹈|朗诵|书画/ },
  { key: 'english',  label: '英语与社团',   re: /英语节|外语|英语|社团|游园|文化节|读书|科技节|创客|辩论/ },
  { key: 'festival', label: '节日与春秋游', re: /六一|儿童节|春游|秋游|研学|实践|端午|中秋|国庆|植树|运动|趣味/ },
  { key: 'daily',    label: '校园日常',     re: /食堂|宿舍|教室|寝室|校园|课堂|自习|午休|图书馆|风景|银杏|樱花|梧桐|雪|春|秋/ },
];
const GRAD_EXACT_RE = /毕业典礼|毕业季|毕业照|毕业合影|毕业留念|毕业晚会|骊歌|毕业班|成人礼|离校|母校寄语|毕业寄语|退队仪式|毕业/;
const GRAD_EXCLUDE_RE = /复课|会议|研讨|家长会|动员|冲刺|复习|一诊|二诊|模拟|教学质量|表彰会|安全|消防|半期考|期末考|战难关|招生|喜报/;

const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

export function formatDurationChinese(count) {
  if (!Number.isFinite(count) || count <= 0) return '一段';
  if (count <= 12) return `${CN_NUM[count]}年`;
  return `${count}年`;
}

export function parseYM(str) {
  const m = String(str || '').trim().match(/^(\d{4})-(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || y < 2002 || y > 2029 || mo < 1 || mo > 12) return null;
  return { year: y, month: mo, value: y * 12 + (mo - 1), str: `${y}-${String(mo).padStart(2, '0')}` };
}

export function suggestRangeForStage(stageId, mode, anchorYear) {
  const st = STAGE_BY_ID.get(stageId) || SCHOOL_STAGES[1];
  const yr = Math.max(2002, Math.min(2028, Number(anchorYear) || 2013));
  const span = st.years || 3;
  if (mode === 'graduate') {
    const startY = Math.max(2002, yr - span);
    return { from: `${startY}-09`, to: `${yr}-06` };
  }
  const endY = Math.min(2028, yr + span);
  return { from: `${yr}-09`, to: `${endY}-06` };
}

/**
 * 精准计算个人在校学年（遵循秋季 9 月入学、次年夏季 6 月毕业）
 * 例：2013-09 至 2016-06 → 严格 3 个学年（2013—2014、2014—2015、2015—2016），绝不误算为 4 年！
 */
export function computeSchoolSpan({ stage = 'middle', from = '2013-09', to = '2016-06' } = {}) {
  const stageObj = STAGE_BY_ID.get(stage) || STAGE_BY_ID.get('custom');
  const f = parseYM(from);
  const t = parseYM(to);
  if (!f || !t) {
    return { valid: false, error: '请选择 2002 年及以后有效的起止年月。' };
  }
  if (t.value < f.value) {
    return { valid: false, error: '毕业（离校）时间不能早于入学时间，请重新检查起止年月。' };
  }
  if (f.year < 2002) {
    return { valid: false, error: '成都盐外建校于 2002 年，入学年份请从 2002 年起选择。' };
  }

  // 根据自然年月推算覆盖到的每个学年（每学年从 Y 年 9 月至 Y+1 年 8 月）
  const firstAcStart = f.month >= 9 ? f.year : f.year - 1;
  const lastAcStart = t.month >= 9 ? t.year : t.year - 1;
  const academicYears = [];
  for (let sy = Math.max(2002, firstAcStart); sy <= lastAcStart; sy++) {
    const segStart = Math.max(f.value, sy * 12 + 8);       // sy-09
    const segEnd = Math.min(t.value, (sy + 1) * 12 + 7);   // (sy+1)-08
    if (segEnd >= segStart) {
      academicYears.push({
        startYear: sy,
        endYear: sy + 1,
        label: `${sy}—${sy + 1}学年`,
        shortLabel: `${sy}-${String(sy + 1).slice(2)}`,
        fromYM: `${Math.floor(segStart / 12)}-${String((segStart % 12) + 1).padStart(2, '0')}`,
        toYM: `${Math.floor(segEnd / 12)}-${String((segEnd % 12) + 1).padStart(2, '0')}`,
        index: academicYears.length,
      });
    }
  }
  if (!academicYears.length) {
    academicYears.push({
      startYear: f.year,
      endYear: Math.max(f.year + 1, t.year),
      label: `${f.year}—${Math.max(f.year + 1, t.year)}学年`,
      shortLabel: `${f.year}-${String(Math.max(f.year + 1, t.year)).slice(2)}`,
      fromYM: f.str,
      toYM: t.str,
      index: 0,
    });
  }

  const totalMonths = t.value - f.value + 1;
  const yearCount = academicYears.length;
  const durationText = yearCount === 1 && totalMonths < 8
    ? `${totalMonths}个月`
    : formatDurationChinese(yearCount);
  const coverTitle = `我的盐外${durationText}`;
  const rangeText = `${f.year} — ${t.year}`;

  // 校史年代归属
  let eraSpan = 'old';
  if (t.year <= 2013) eraSpan = 'early';
  else if (f.year >= 2021) eraSpan = 'new';
  else if (f.year <= 2020 && t.year >= 2021) eraSpan = 'cross';
  else eraSpan = 'old';

  const hasOldPool = f.year <= 2020;
  const hasNewLib = t.year >= 2021;
  const hasOldGate = f.year <= 2018;
  const hasArchGate = t.year >= 2019;

  return {
    valid: true,
    stage: stageObj.id,
    stageLabel: stageObj.label,
    stageScope: stageObj.scope,
    from: f,
    to: t,
    fromStr: f.str,
    toStr: t.str,
    startYear: f.year,
    endYear: t.year,
    gradYear: t.year,
    totalMonths,
    yearCount,
    durationText,
    coverTitle,
    rangeText,
    academicYears,
    eraSpan,
    hasOldPool,
    hasNewLib,
    hasOldGate,
    hasArchGate,
  };
}

function getPhotoYMValue(p) {
  const d = String(p.d || '');
  const m = d.match(/^(\d{4})-(\d{2})/);
  if (m) return Number(m[1]) * 12 + (Number(m[2]) - 1);
  if (p.y && Number.isFinite(p.y)) return p.y * 12 + 5;
  return null;
}

function detectPhotoStage(p) {
  const txt = `${p.t || ''} ${p.c || ''}`;
  const out = [];
  if (/附小|小学|少先队|红领巾|六一|儿童节|一年级|二年级|三年级|四年级|五年级|六年级/.test(txt)) out.push('primary');
  if (/初中|初一|初二|初三|初20\d{2}|初\d{2}届|七年级|八年级|九年级|中考|退队/.test(txt)) out.push('middle');
  if (/高中|高一|高二|高三|高20\d{2}|高\d{2}届|成人礼|高考/.test(txt)) out.push('high');
  return out;
}

function isStageCompatible(photoStages, userScope) {
  if (!photoStages.length) return 'all';
  const hit = photoStages.some((s) => userScope.includes(s));
  return hit ? 'exact' : 'other';
}

function isAnniversaryRepostPhoto(p, meta) {
  const t = String(p.t || '');
  if (ANNIVERSARY_REPOST_RE.test(t)) return true;
  if (meta && meta.captureYear && p.y && !String(meta.captureYear).includes(String(p.y))) return true;
  return false;
}

function matchCohortForSpan(title, gradYear, userScope) {
  const yy = String(gradYear).slice(2);
  const cohortRe = new RegExp(`(?:初|高|附小|小学)?${gradYear}届|(?:初|高|附小|小学)${yy}届`);
  if (!cohortRe.test(title)) return false;
  if (userScope.length < 3) {
    const isJ = new RegExp(`初${gradYear}届|初${yy}届|初中`).test(title);
    const isS = new RegExp(`高${gradYear}届|高${yy}届|高中`).test(title);
    const isP = new RegExp(`(?:附小|小学).*${gradYear}届|${gradYear}届.*(?:附小|小学)|附小`).test(title);
    if (isJ && !userScope.includes('middle')) return false;
    if (isS && !userScope.includes('high')) return false;
    if (isP && !userScope.includes('primary')) return false;
  }
  return true;
}

function hasOtherCohortInTitle(title, gradYear) {
  const re = /(?:初|高|附小|小学)?(20\d{2})届/g;
  let m;
  let foundOther = false;
  while ((m = re.exec(title)) !== null) {
    const y = Number(m[1]);
    if (y !== gradYear) foundOther = true;
  }
  return foundOther;
}

function pickRepresentativePhoto(list) {
  if (!list || !list.length) return null;
  if (list.length <= 2) return list[0];
  return list[Math.floor(list.length / 2)];
}

function buildPhotoTimeCaption(p, meta) {
  const info = getPhotoDisplayInfo(p);
  if (info) {
    return info.timeDetail ? `${info.timeBadge}（${info.timeDetail}）` : info.timeBadge;
  }
  if (meta?.captureYear) {
    return `核实拍摄约 ${meta.captureYear} 年`;
  }
  if (isAnniversaryRepostPhoto(p, meta)) {
    return `发布于 ${p.d || p.y || ''}（校庆回顾转载，拍摄年份待核实）`;
  }
  if (p.f) {
    return p.d ? `校园影像 · ${p.d}（拍摄年份待核实）` : '校园实景影像（拍摄年份待核实）';
  }
  return p.d ? `活动日期 ${p.d}` : `${p.y || ''} 年校园记录`;
}

function buildEventGroups(photos) {
  const map = new Map();
  for (const p of photos) {
    if (p.f) continue;
    const key = p.a ? `${p.a}|${p.d}` : `single|${p.p}`;
    let g = map.get(key);
    if (!g) {
      const meta = getPhotoMeta(p.p);
      g = {
        key,
        eventId: p.a ? `${p.a}|${p.d}` : null,
        title: p.t || '',
        date: p.d || '',
        year: p.y || null,
        cat: p.c || '',
        ymValue: getPhotoYMValue(p),
        stages: detectPhotoStage(p),
        isRepost: isAnniversaryRepostPhoto(p, meta),
        isAdminNotice: NON_MEMORY_TITLE_RE.test(p.t || ''),
        photos: [],
      };
      map.set(key, g);
    }
    g.photos.push(p);
  }
  const out = [...map.values()];
  for (const g of out) {
    g.cover = pickRepresentativePhoto(g.photos);
    g.coverMeta = g.cover ? getPhotoMeta(g.cover.p) : null;
    g.timeNote = g.cover ? buildPhotoTimeCaption(g.cover, g.coverMeta) : g.date;
  }
  return out;
}

function detectTheme(title, cat) {
  const txt = `${title || ''} ${cat || ''}`;
  for (const th of LIFE_THEMES) {
    if (th.re.test(txt)) return th.key;
  }
  return 'other';
}

function pickRelevantHistory(startYear, endYear) {
  return VERIFIED_HISTORY_NOTES.filter((h) => h.to >= startYear && h.from <= endYear);
}

/**
 * 为指定学段与在校年月生成完整的个人回忆册结构（纯确定性排序，分享链接重开 100% 一致）
 */
export function buildPersonalYearbookData(photos, profile) {
  const span = computeSchoolSpan(profile);
  if (!span.valid) return { valid: false, error: span.error };

  const allGroups = buildEventGroups(photos);
  const byPath = new Map(photos.map((p) => [p.p, p]));

  // 1) 封面背景（按年代优选真实校园地标，绝不提前初始化 3D）
  const coverPhotoPath = span.startYear <= 2018
    ? (span.endYear >= 2021 ? 'photos/landmarks/lm_054.webp' : 'photos/landmarks/lm_010.webp')
    : 'photos/landmarks/lm_002.webp';
  const coverPhoto = byPath.get(coverPhotoPath) || byPath.get('photos/landmarks/lm_002.webp') || photos[0] || null;
  const coverQuote = span.eraSpan === 'early'
    ? '那时的照片留得不多，但走过的每一条路，我们一直记得。'
    : '有些路，后来再也没有走过。有些地方，却一直记得。';

  // 2) 第一篇：初来盐外（聚焦入学第一学年，严防把 2022 校庆转载当实拍）
  const firstAc = span.academicYears[0];
  const firstAcStartVal = parseYM(firstAc.fromYM).value;
  const firstAcEndVal = parseYM(firstAc.toYM).value;

  const arrivalScored = [];
  for (const g of allGroups) {
    if (g.isAdminNotice || g.isRepost || g.photos.length < 2) continue;
    if (g.ymValue === null) continue;
    const inFirstAc = g.ymValue >= firstAcStartVal - 1 && g.ymValue <= firstAcEndVal;
    if (!inFirstAc) continue;
    const stCompat = isStageCompatible(g.stages, span.stageScope);
    if (stCompat === 'other') continue;
    let score = 0;
    if (ARRIVAL_KW_RE.test(g.title) || g.cat === '开学迎新') score += 90;
    if (/新生|军训|开学典礼|第一课|迎新/.test(g.title)) score += 60;
    if (stCompat === 'exact') score += 45;
    // 秋季学期（9–11月）更贴近「初来盐外」
    const mo = Number((g.date || '').slice(5, 7));
    if (mo >= 8 && mo <= 11) score += 35;
    score += Math.min(25, g.photos.length);
    arrivalScored.push({ g, score, priority: stCompat === 'exact' ? 2 : 3 });
  }
  arrivalScored.sort((a, b) => (b.score - a.score) || a.g.date.localeCompare(b.g.date) || a.g.key.localeCompare(b.g.key));
  const arrivalEvents = arrivalScored.slice(0, 4).map((x) => ({
    ...x.g,
    matchLabel: x.priority === 2 ? '入学学年 · 对应学段记录' : '入学学年 · 校园活动记录',
  }));

  // 若入学当年缺少活动照（如 2002–2013），补充经过明确说明的早期/同期地标参考照
  const arrivalFallbackPhotos = [];
  if (arrivalEvents.length < 2) {
    const refPaths = span.startYear <= 2013
      ? [
          { path: 'photos/landmarks/lm_010.webp', note: '已核实 2002–2003 建校初期校门与旧教学楼校刊扫描' },
          { path: 'photos/landmarks/lm_035.webp', note: '已核实 2002–2003 早期学生宿舍内景老照片' },
          { path: 'photos/landmarks/lm_054.webp', note: '同地点校园参考：梧桐林荫大道（后期实拍参考）' },
          { path: 'photos/landmarks/lm_026.webp', note: '同地点校园参考：昔日露天老泳池（后期实拍参考）' },
        ]
      : [
          { path: span.hasOldGate ? 'photos/landmarks/lm_010.webp' : 'photos/landmarks/lm_002.webp', note: '对应年代校园校门参考影像' },
          { path: 'photos/landmarks/lm_030.webp', note: '校园地标参考：音乐厅与林荫道' },
        ];
    for (const rp of refPaths) {
      const p = byPath.get(rp.path);
      if (p) arrivalFallbackPhotos.push({ photo: p, note: rp.note });
    }
  }

  // 3) 第二篇：那几年的校园生活（按学年逐年精选 3–6 场不同类型代表活动，杜绝刷屏）
  const yearChapters = [];
  let totalMatchedEvents = 0;
  for (const ac of span.academicYears) {
    const sVal = parseYM(ac.fromYM).value;
    const eVal = parseYM(ac.toYM).value;
    const candidates = [];

    for (const g of allGroups) {
      if (g.isAdminNotice || g.isRepost || g.photos.length < 2) continue;
      if (g.ymValue === null || g.ymValue < sVal || g.ymValue > eVal) continue;
      const stCompat = isStageCompatible(g.stages, span.stageScope);
      if (stCompat === 'other') continue;

      const theme = detectTheme(g.title, g.cat);
      const cohortHit = matchCohortForSpan(g.title, span.gradYear, span.stageScope);
      let score = 0;
      let priority = 3;
      if (cohortHit) { score += 160; priority = 1; }
      else if (stCompat === 'exact') { score += 95; priority = 2; }
      else { score += 55; priority = 3; }

      if (theme !== 'other') score += 45;
      if (g.photos.length >= 5) score += 25;
      else if (g.photos.length >= 3) score += 14;
      score += Math.min(20, Math.floor(g.photos.length / 2));

      candidates.push({ g, theme, score, priority });
    }

    candidates.sort((a, b) => (b.score - a.score) || a.g.date.localeCompare(b.g.date) || a.g.key.localeCompare(b.g.key));

    // 多样性选择：优先每类主题各取 1 场，凑满 3–6 场代表性活动
    const selected = [];
    const usedKeys = new Set();
    const usedThemes = new Set();
    const targetLimit = span.yearCount >= 9 ? 4 : 6;

    for (const item of candidates) {
      if (selected.length >= targetLimit) break;
      if (item.theme !== 'other' && !usedThemes.has(item.theme)) {
        usedThemes.add(item.theme);
        usedKeys.add(item.g.key);
        selected.push(item);
      }
    }
    for (const item of candidates) {
      if (selected.length >= targetLimit) break;
      if (usedKeys.has(item.g.key)) continue;
      usedKeys.add(item.g.key);
      selected.push(item);
    }

    // 组内按时间正序排列，阅读更顺畅
    selected.sort((a, b) => a.g.date.localeCompare(b.g.date) || a.g.key.localeCompare(b.g.key));
    totalMatchedEvents += selected.length;

    const historyNotes = pickRelevantHistory(ac.startYear, ac.endYear);
    const earlyRefs = [];
    if (!selected.length) {
      if (ac.startYear <= 2005) {
        if (byPath.get('photos/landmarks/lm_010.webp')) earlyRefs.push({ photo: byPath.get('photos/landmarks/lm_010.webp'), note: '2002–2003 建校初期老校门（已核实早期档案）' });
        if (byPath.get('photos/landmarks/lm_035.webp')) earlyRefs.push({ photo: byPath.get('photos/landmarks/lm_035.webp'), note: '2002–2003 学生宿舍内景（已核实早期档案）' });
      } else if (ac.startYear <= 2013) {
        const refPath = ac.index % 2 === 0 ? 'photos/landmarks/lm_026.webp' : 'photos/landmarks/lm_056.webp';
        const refLabel = ac.index % 2 === 0 ? '后期同地点参考：昔日露天老泳池（非当年实拍）' : '后期同地点参考：蓝顶爬山虎长廊（非当年实拍）';
        if (byPath.get(refPath)) earlyRefs.push({ photo: byPath.get(refPath), note: refLabel });
      }
    }

    yearChapters.push({
      ...ac,
      allEventCount: candidates.length,
      events: selected.map((x) => ({
        ...x.g,
        priority: x.priority,
        matchLabel: x.priority === 1 ? '匹配本届届别' : (x.priority === 2 ? `匹配${span.stageLabel}学段` : '在校期间全校活动'),
      })),
      missing: selected.length === 0,
      historyNotes,
      earlyRefs,
    });
  }

  // 4) 第三篇：记忆里的那些地方（按就读年代排序）
  const places = YEARBOOK_PLACES.map((pl) => {
    const overlap = pl.years[0] <= span.endYear && pl.years[1] >= span.startYear;
    let rank = overlap ? 100 : 20;
    if (pl.id === 'old_pool' && span.hasOldPool) rank += 35;
    if (pl.id === 'sunken_lib' && span.hasNewLib) rank += 35;
    if (pl.id === 'old_gate' && span.hasOldGate) rank += 30;
    if (pl.id === 'arch_gate' && span.hasArchGate) rank += 30;
    if (pl.id === 'primary' && span.stageScope.includes('primary')) rank += 25;
    if (pl.id === 'middle' && (span.stageScope.includes('middle') || span.stageScope.includes('high'))) rank += 25;
    if (pl.id === 'shop' && span.hasOldPool) rank += 20;
    const lmPhotos = getPhotosForUnifiedLandmark(photos, pl.lmKey);
    const coverP = byPath.get(pl.photo) || lmPhotos[0] || null;
    const nowCam = pl.id === 'old_pool'
      ? { cam: [-12, 14, -22], tgt: [-32, 3, -24], era: 'new', gate: 'arch', label: '今日下沉图书馆' }
      : pl.id === 'old_gate'
        ? { cam: [24, 15, 146], tgt: [19, 4, 118], era: 'new', gate: 'arch', label: '今日牌坊校门' }
        : { ...pl.cam3d, era: 'new', gate: 'arch', label: `今日 · ${pl.name}` };
    const thenCam = {
      ...pl.cam3d,
      era: pl.era === 'new' ? 'new' : (span.startYear >= 2021 ? 'new' : 'old'),
      gate: pl.id === 'old_gate' ? 'old' : (pl.id === 'arch_gate' ? 'arch' : (span.hasOldGate && !span.hasArchGate ? 'old' : undefined)),
      label: pl.name,
    };
    return {
      ...pl,
      rank,
      inEra: overlap,
      eraBadge: pl.era === 'old' ? '昔日记忆' : (pl.era === 'new' ? '今日新貌' : '一直陪伴'),
      photoCount: lmPhotos.length,
      coverPhoto: coverP,
      thenCam,
      nowCam,
    };
  }).sort((a, b) => b.rank - a.rank);

  // 5) 第四篇：毕业那一年（严守 v77 精确与推荐隔离，绝不拿其他年份/届别毕业照冒充本届）
  const gradExact = [];
  const gradRelated = [];
  const gradY = span.gradYear;
  const lastAc = span.academicYears[span.academicYears.length - 1];
  const lastAcStartVal = parseYM(lastAc.fromYM).value;
  const lastAcEndVal = parseYM(lastAc.toYM).value;

  for (const g of allGroups) {
    if (g.isRepost || GRAD_EXCLUDE_RE.test(g.title)) continue;
    const isGradTopic = GRAD_EXACT_RE.test(g.title) || g.cat === '毕业与成人礼';
    if (!isGradTopic) continue;
    if (hasOtherCohortInTitle(g.title, gradY)) continue;

    const cohortHit = matchCohortForSpan(g.title, gradY, span.stageScope);
    const stCompat = isStageCompatible(g.stages, span.stageScope);
    const inGradYear = g.year === gradY || (g.ymValue !== null && g.ymValue >= lastAcStartVal && g.ymValue <= lastAcEndVal + 2);

    if (cohortHit) {
      gradExact.push({ ...g, priority: 1, matchLabel: `精确匹配 ${gradY} 届` });
    } else if (inGradYear && stCompat !== 'other') {
      gradExact.push({ ...g, priority: 2, matchLabel: `${gradY} 毕业季记录` });
    } else if (inGradYear) {
      gradRelated.push({ ...g, priority: 4, matchLabel: `${gradY} 年其他学段毕业活动（仅供参考）` });
    }
  }
  // 如果毕业当年未查到标题含「毕业」的活动，给出毕业当年最后一学期的代表性校园留念（明确标明非毕业照）
  if (!gradExact.length && !gradRelated.length) {
    for (const g of allGroups) {
      if (g.isAdminNotice || g.isRepost || g.photos.length < 3) continue;
      if (g.year === gradY && isStageCompatible(g.stages, span.stageScope) !== 'other') {
        gradRelated.push({ ...g, priority: 4, matchLabel: `${gradY} 年同期校园影像（非毕业典礼专场）` });
      }
      if (gradRelated.length >= 4) break;
    }
  }
  gradExact.sort((a, b) => (a.priority - b.priority) || b.date.localeCompare(a.date));
  gradRelated.sort((a, b) => b.date.localeCompare(a.date));

  // 6) 第五篇：再回盐外（今昔真实差异说明）
  const changes = [];
  if (span.hasOldPool) {
    changes.push({
      title: '老露天游泳池 → 下沉式图书馆',
      text: '那时候，蓝色长廊旁边还是六泳道露天游泳池。2021 年春天，这里建起了一座新的下沉式图书馆。',
      thenPhoto: 'photos/landmarks/lm_026.webp',
      nowPhoto: 'photos/landmarks/lm_018.webp',
    });
  }
  if (span.hasOldGate) {
    changes.push({
      title: '红瓦老校门 → 三开间灰石牌坊与樱花道',
      text: '当年每天进出的红瓦门房与棕褐影壁，后来焕新为三开间灰石牌坊、孔子广场与春日樱花夹道。',
      thenPhoto: 'photos/landmarks/lm_010.webp',
      nowPhoto: 'photos/landmarks/lm_002.webp',
    });
  }
  if (span.hasOldPool) {
    changes.push({
      title: '临时板房小卖部 → 后勤服务部',
      text: '体育课后总想跑去买一根冰棍的彩钢板房小卖部，如今已焕新为后勤服务部，但林荫道和操场依然还在。',
      thenPhoto: 'photos/landmarks/lm_056.webp',
      nowPhoto: 'photos/landmarks/lm_054.webp',
    });
  }
  if (!changes.length) {
    changes.push({
      title: '樱花牌坊与下沉图书馆陪伴的盐外新篇章',
      text: '你所熟悉的樱花校门、下沉式图书馆与蓝色文化长廊，正和更早年代的老校门、老泳池一起，留在盐外的时光档案里。',
      thenPhoto: 'photos/landmarks/lm_002.webp',
      nowPhoto: 'photos/landmarks/lm_018.webp',
    });
  }

  return {
    valid: true,
    span,
    cover: {
      title: span.coverTitle,
      rangeText: span.rangeText,
      schoolName: '成都盐道街中学外语学校',
      address: '机场路土桥段76号',
      quote: coverQuote,
      photo: coverPhoto,
    },
    arrival: {
      events: arrivalEvents,
      fallbackPhotos: arrivalFallbackPhotos,
      historyNotes: pickRelevantHistory(span.startYear, span.startYear + 1),
    },
    life: {
      chapters: yearChapters,
      totalMatchedEvents,
    },
    places,
    graduation: {
      year: gradY,
      exact: gradExact.slice(0, 6),
      related: gradRelated.slice(0, 4),
      missing: gradExact.length === 0 && gradRelated.length === 0,
    },
    revisit: {
      changes,
      teachPlaceKey: span.stageScope.includes('primary') && !span.stageScope.includes('middle') && !span.stageScope.includes('high') ? 'primary' : 'middle',
    },
  };
}

/** 构造可公开分享的个人回忆册 URL 参数（不含任何私人信息） */
export function buildSchoolbookShareParams(span) {
  return {
    view: 'schoolbook',
    stage: span.stage,
    from: span.fromStr,
    to: span.toStr,
  };
}
