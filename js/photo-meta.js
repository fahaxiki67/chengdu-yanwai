// 成都盐外 · 照片补充元数据、同义词检索、统一地标配置与 12 个经典回忆机位（v70–v72 / v76）
// 严守：不改写原始 data.json，不进行人脸识别，不接触私人班级相册。

export const SYNONYM_GROUPS = [
  ['寝室', '宿舍', '公寓', '男宿', '女宿', '男生公寓', '女生公寓', '宿管'],
  ['游泳池', '泳池', '老泳池', '露天泳池'],
  ['食堂', '餐厅', '一食堂', '二食堂', '干饭', '就餐', '午餐', '美食节'],
  ['球场', '篮球场', '足球场', '操场', '田径场', '南篮球场', '北篮球场'],
  ['林荫道', '梧桐大道', '梧桐', '校园大道', '樱花道'],
  ['国际部', '枕木小路', '枕木', '鹅卵石', '操场东侧', '体育室', '国际', '外教', '英语角'],
  ['跑操', '课间操', '广播操', '大课间', '早操', '体操', '健美操', '阳光体育', '运动会', '体能'],
  ['毕业', '毕业典礼', '毕业季', '成人礼', '骊歌'],
  ['图书馆', '老图书馆', '下沉图书馆', '新图书馆', '阅览室', '书香'],
  ['校门', '老校门', '新校门', '牌坊', '孔子广场', '孔子像', '东南门'],
  ['幼儿园', '美乐', '美乐幼儿园'],
  ['实验楼', '实验室', '大实验楼', '小实验楼'],
  ['小卖部', '零食', '冰棍', '后勤服务部'],
];

const SYNONYM_MAP = new Map();
for (const grp of SYNONYM_GROUPS) {
  for (const w of grp) {
    const key = w.toLowerCase();
    const cur = SYNONYM_MAP.get(key) || new Set();
    for (const alias of grp) cur.add(alias.toLowerCase());
    SYNONYM_MAP.set(key, cur);
  }
}

export const UNIFIED_LANDMARKS = [
  {
    key: 'gate', name: '校门 · 孔子广场', era: 'both',
    desc: '早期红瓦门房影壁与三开间灰石牌坊、樱花道（昔日支持双态切换）',
    camera: [[24, 24, 154], [19, 5, 119]], walkPoint: [20, 115],
    keywords: ['校门', '老校门', '牌坊', '孔子广场', '孔子像', '76号'],
    preferredPaths: ['photos/landmarks/lm_002.webp', 'photos/landmarks/lm_010.webp', 'photos/landmarks/lm_011.webp', 'photos/landmarks/lm_003.webp'],
  },
  {
    key: 'sleeper_path', name: '国际部枕木小路', era: 'both',
    desc: '操场东侧树荫下的连续白鹅卵石嵌深色枕木小径与跑道边长椅',
    camera: [[25.3, 3.4, -35.6], [26.0, 0.5, -18.5]], walkPoint: [25.6, -24.0],
    keywords: ['枕木', '枕木小路', '鹅卵石', '国际部', '长椅', '白色栅栏'],
    preferredPaths: ['photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/4f/4f6450472b5b25ced9851b08cedd3d63.webp'],
  },
  {
    key: 'intl', name: '国际部 · 体育室', era: 'both',
    desc: '深灰坡顶双楼、蓝三角玻璃入口、防腐木围栏、褐顶体育室与周边小径',
    camera: [[6, 12, 8], [31, 4, 2]], walkPoint: [23.2, 4.0],
    keywords: ['国际部', '体育室', '外教', '英语角', '枕木小路'],
    preferredPaths: ['photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp'],
  },
  {
    key: 'pool', name: '露天老泳池', era: 'old',
    desc: '昔日六泳道露天泳池、浅蓝出发台、条纹遮阳篷与浅水圆池（2021年改建）',
    camera: [[5, 27, -2], [-31, 2, -21]], walkPoint: [-23.5, -24.0],
    keywords: ['老泳池', '游泳池', '泳池', '出发台', '遮阳篷'],
    preferredPaths: ['photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp', 'photos/landmarks/lm_026.webp', 'photos/landmarks/lm_025.webp', 'photos/landmarks/lm_056.webp'],
  },
  {
    key: 'library', name: '下沉图书馆 · 老图书馆', era: 'both',
    desc: '行政楼老图书馆与 2021 年新建木格栅下沉式现代化图书馆',
    camera: [[-12, 14, -22], [-32, 3, -24]], walkPoint: [-22.5, -20.0],
    keywords: ['图书馆', '下沉图书馆', '老图书馆', '阅览室', 'YDJFS'],
    preferredPaths: ['photos/landmarks/lm_018.webp', 'photos/landmarks/lm_027.webp', 'photos/landmarks/lm_016.webp', 'photos/landmarks/lm_021.webp'],
  },
  {
    key: 'playground', name: '300米田径场', era: 'both',
    desc: '运动会、足球赛、跑操、排球网、跑道边长椅与东北角跳远沙坑',
    camera: [[-48, 60, 70], [0, 1, 0]], walkPoint: [0, 12],
    keywords: ['操场', '田径场', '跑道', '运动会', '跑操', '足球', '长椅'],
    preferredPaths: ['photos/35/35256ea1bf4bfadee4cf132fe962882b.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/landmarks/lm_040.webp'],
  },
  {
    key: 'middle', name: '中学部 · 十字广场', era: 'both',
    desc: '中学部教学楼、红石八角白球喷水池、圆形英语角与高中青春记忆',
    camera: [[-1, 16, 20], [-1, 5, 52]], walkPoint: [-0.5, 43.0],
    keywords: ['中学部', '高中', '初中', '十字广场', '喷水池', '成人礼'],
    preferredPaths: ['photos/35/35256ea1bf4bfadee4cf132fe962882b.webp', 'photos/landmarks/lm_012.webp', 'photos/landmarks/lm_013.webp'],
  },
  {
    key: 'admin', name: '行政楼 · 蓝白格广场', era: 'both',
    desc: '三层齐平玻璃外廊、蓝白格纹广场、乒乓球台与「关怀心灵」顶牌',
    camera: [[10, 14, 42], [36, 7, 42]], walkPoint: [21.5, 42.0],
    keywords: ['行政楼', '老图书馆', '蓝白格广场', '乒乓球台'],
    preferredPaths: ['photos/landmarks/lm_016.webp', 'photos/c9/c9bd2dc8cbd37a18667edcd151898739.webp'],
  },
  {
    key: 'primary', name: '小学部教学楼', era: 'both',
    desc: '圆弧波浪青绿压顶、1F 悬空过道穿堂、蓝小操场与露天洗手台',
    camera: [[-6, 18, 22], [-29, 5, 16]], walkPoint: [-23.5, 17.5],
    keywords: ['小学部', '小学生', '少先队', '红领巾'],
    preferredPaths: ['photos/landmarks/lm_014.webp'],
  },
  {
    key: 'lab', name: '双独栋实验楼', era: 'both',
    desc: '正方形小实验楼、工字形大实验楼与两楼间翠绿爬山虎拱顶隧道',
    camera: [[-20, 22, 34], [-44, 5, 28]], walkPoint: [-35.5, 24.0],
    keywords: ['实验楼', '实验室', '爬山虎隧道', '创客'],
    preferredPaths: [],
  },
  {
    key: 'blue_corridor', name: '蓝色拱廊 · 风雨走廊', era: 'both',
    desc: '昔日老泳池爬山虎双排蓝柱风雨长廊与今日蓝色文化拱廊',
    camera: [[-18, 12, -14], [-38, 3, -28]], walkPoint: [-38.5, -24.0],
    keywords: ['蓝色拱廊', '爬山虎', '风雨走廊', '文化长廊'],
    preferredPaths: ['photos/landmarks/lm_056.webp', 'photos/landmarks/lm_026.webp'],
  },
  {
    key: 'dorm', name: '女生公寓 · 男生公寓', era: 'both',
    desc: 'L 形女生公寓与弯月水池廊、北区洁白十字花瓣男生公寓与寄宿日常',
    camera: [[-5, 24, 90], [36, 9, 76]], walkPoint: [24.0, 72.0],
    keywords: ['宿舍', '寝室', '公寓', '女生公寓', '男生公寓', '女宿', '男宿'],
    preferredPaths: ['photos/landmarks/lm_036.webp', 'photos/landmarks/lm_035.webp', 'photos/landmarks/lm_038.webp'],
  },
  {
    key: 'canteen', name: '一食堂 · 二食堂', era: 'both',
    desc: '北区干饭大道旁橙檐一食堂与二食堂（含课间与午饭人流记忆）',
    camera: [[5, 21, -38], [-17, 5, -69]], walkPoint: [-25.2, -64.0],
    keywords: ['食堂', '一食堂', '二食堂', '餐厅', '干饭', '午餐'],
    preferredPaths: ['photos/landmarks/lm_019.webp', 'photos/landmarks/lm_020.webp'],
  },
  {
    key: 'north_court', name: '北区篮球场 · 小卖部', era: 'both',
    desc: '矮绿篱围合的四片篮球场与北走廊旁朝向男生宿舍的校园小卖部',
    camera: [[22, 22, -32], [-6, 3, -50]], walkPoint: [-27.0, -55.0],
    keywords: ['篮球场', '小卖部', '北篮球场', '零食', '冰棍'],
    preferredPaths: ['photos/landmarks/lm_047.webp'],
  },
  {
    key: 'kinder', name: '美乐幼儿园 · 盐外附小', era: 'old',
    desc: '昔日彩色马赛克三角玻璃门厅的美乐幼儿园与后院小游乐场',
    camera: [[6, 7.5, -48], [6, 3.8, -65]], walkPoint: [6.0, -57.5],
    keywords: ['美乐幼儿园', '美乐', '幼儿园', '彩色三角门', '附小'],
    preferredPaths: ['photos/landmarks/lm_015.webp'],
  },
  {
    key: 'hall', name: '音乐厅 · 梧桐林荫道', era: 'both',
    desc: '白色圆球天文顶与弧形玻璃塔音乐厅、梧桐大道展板与师魂亭',
    camera: [[27, 19, 146], [2, 8, 113]], walkPoint: [17.5, 86.0],
    keywords: ['音乐厅', '艺术节', '梧桐大道', '林荫道', '师魂亭', '天文台'],
    preferredPaths: ['photos/landmarks/lm_030.webp', 'photos/landmarks/lm_054.webp', 'photos/landmarks/lm_061.webp'],
  },
];

export const CLASSIC_MEMORIES = [
  { id: 'cm_gate_back',   name: '站在校门口回望学校',   sub: '牌坊与林荫道尽头', era: 'old', gate: 'arch', time: 1020, cam: [24.0, 4.2, 137.0], tgt: [19.0, 4.0, 108.0] },
  { id: 'cm_avenue_in',   name: '从校门走进梧桐大道',   sub: '斑驳树影与展板',   era: 'old', gate: 'old',  time: 570,  cam: [17.5, 3.0, 99.0],  tgt: [17.5, 2.4, 62.0] },
  { id: 'cm_track_bench', name: '坐在操场旁的长椅',     sub: '看跑道与踢球同学', era: 'old', gate: null,   time: 990,  cam: [17.6, 2.3, -5.8],  tgt: [-2.0, 1.4, -2.0] },
  { id: 'cm_sleeper',     name: '走在国际部枕木小路',   sub: '白鹅卵石与林荫',   era: 'old', gate: null,   time: 660,  cam: [25.3, 3.0, -35.6], tgt: [26.0, 0.6, -18.5] },
  { id: 'cm_middle_view', name: '从中学部俯瞰操场',     sub: '十字白球与红跑道', era: 'old', gate: null,   time: 600,  cam: [-0.5, 11.2, 49.0], tgt: [-0.5, 1.2, 18.0] },
  { id: 'cm_pool_arch',   name: '从蓝拱廊看老泳池',     sub: '出发台与爬山虎',   era: 'old', gate: null,   time: 940,  cam: [-38.2, 3.2, -23.0],tgt: [-28.5, 1.2, -33.5] },
  { id: 'cm_canteen_out', name: '从食堂门口看放学人群', sub: '干饭大道热气腾腾', era: 'old', gate: null,   time: 725,  cam: [-25.5, 3.2, -55.0],tgt: [-18.5, 2.0, -68.0] },
  { id: 'cm_girls_ave',   name: '从女生公寓前看林荫道', sub: '水池假山与红砖院', era: 'old', gate: null,   time: 455,  cam: [24.8, 3.4, 71.0],  tgt: [15.5, 2.2, 82.0] },
  { id: 'cm_boys_shop',   name: '从男生公寓前看小卖部', sub: '课间买根小布丁',   era: 'old', gate: null,   time: 960,  cam: [-32.0, 3.0, -59.5],tgt: [-29.4, 2.2, -50.6] },
  { id: 'cm_friday',      name: '周五下午拖行李箱离校', sub: '17:00 放学大迁徙', moment: 'friday_home' },
  { id: 'cm_sunday',      name: '周日下午拖箱返校',     sub: '16:45 回到宿舍',   moment: 'sunday_back' },
  { id: 'cm_night_back',  name: '晚自习结束走回宿舍',   sub: '21:40 窗灯与星空', era: 'old', gate: null,   time: 1300, cam: [17.5, 3.2, 54.0],  tgt: [24.0, 3.0, 82.0] },
];

let metaMap = new Map();
let metaReady = false;

export async function loadPhotoMeta(url = 'photo-meta.json?v=76') {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    const json = await res.json();
    metaMap = new Map(Object.entries(json.entries || {}));
    metaReady = true;
    return true;
  } catch {
    return false;
  }
}

export function isPhotoMetaReady() { return metaReady; }
export function getPhotoMeta(path) { return metaMap.get(path) || null; }

export function expandToken(tk) {
  const low = tk.toLowerCase();
  const out = new Set([low]);
  for (const [k, aliases] of SYNONYM_MAP.entries()) {
    if (low === k || (low.length >= 2 && (k.includes(low) || low.includes(k)))) {
      for (const a of aliases) out.add(a);
    }
  }
  return [...out];
}

export function searchPhotosSmart(photos, rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return { list: [], suggestions: [] };
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  const expandedGroups = tokens.map((tk) => expandToken(tk));

  const scored = [];
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const m = metaMap.get(p.p);
    const metaLms = m?.landmarks ? m.landmarks.join(' ') : '';
    const metaKws = m?.keywords ? m.keywords.join(' ') : '';
    const baseHay = `${p.t || ''} ${p.c || ''} ${p.d || ''} ${p.y || ''} ${p.l || ''}`.toLowerCase();
    const fullHay = `${baseHay} ${metaLms} ${metaKws}`.toLowerCase();

    let allMatch = true;
    let score = 0;
    for (let g = 0; g < expandedGroups.length; g++) {
      const orig = tokens[g];
      const alts = expandedGroups[g];
      if (baseHay.includes(orig)) score += 10;
      else if (fullHay.includes(orig)) score += 9;
      else if (alts.some((a) => fullHay.includes(a))) score += 4;
      else { allMatch = false; break; }
    }
    if (!allMatch) continue;
    if (m?.confidence === 'high') score += 30;
    else if (m?.confidence === 'medium') score += 12;
    scored.push({ p, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const list = scored.map((x) => x.p);

  const suggestions = [];
  if (list.length < 6) {
    for (const lm of UNIFIED_LANDMARKS) {
      if (tokens.some((tk) => lm.name.includes(tk) || lm.keywords.some((k) => k.includes(tk) || tk.includes(k)))) {
        suggestions.push(lm);
      }
    }
  }
  return { list, suggestions };
}

export function getPhotosForUnifiedLandmark(photos, key) {
  const lm = UNIFIED_LANDMARKS.find((x) => x.key === key);
  const byPath = new Map(photos.map((p) => [p.p, p]));
  const result = [];
  const seen = new Set();
  const push = (p) => { if (p && !seen.has(p.p)) { seen.add(p.p); result.push(p); } };

  if (lm?.preferredPaths) {
    for (const path of lm.preferredPaths) push(byPath.get(path));
  }
  for (const p of photos) {
    const m = metaMap.get(p.p);
    if (m && m.landmarks && m.landmarks.includes(key) && m.confidence !== 'low') push(p);
  }
  for (const p of photos) {
    if (key === 'campus' && (p.l === 'campus' || p.l === 'teaching')) push(p);
    else if (p.l === key) push(p);
  }
  for (const p of photos) {
    const m = metaMap.get(p.p);
    if (m && m.landmarks && m.landmarks.includes(key)) push(p);
  }
  return result;
}

export function getPhoto3DTarget(photo) {
  if (!photo) return null;
  const m = metaMap.get(photo.p);
  if (m?.cam3d) return m.cam3d;
  const lmKey = m?.landmarks?.[0] || photo.l;
  if (lmKey) {
    const lm = UNIFIED_LANDMARKS.find((x) => x.key === lmKey);
    if (lm) {
      return {
        cam: lm.camera[0],
        tgt: lm.camera[1],
        era: lm.era === 'new' ? 'new' : 'old',
        exact: false,
        label: lm.name,
      };
    }
  }
  return null;
}

export function formatPhotoEvidenceNote(photo) {
  if (!photo) return '';
  const m = metaMap.get(photo.p);
  const parts = [];
  if (m?.captureYear) parts.push(`拍摄约 ${m.captureYear}`);
  else if (photo.d) parts.push(`收录日 ${photo.d}`);
  if (photo.c) parts.push(photo.c);
  if (m?.confidence === 'high' && m?.cam3d?.label) parts.push(`实拍地点：${m.cam3d.label}`);
  else if (m?.landmarks?.length) {
    const lm = UNIFIED_LANDMARKS.find((x) => x.key === m.landmarks[0]);
    if (lm) parts.push(`相关场景：${lm.name}`);
  }
  return parts.join(' · ');
}
