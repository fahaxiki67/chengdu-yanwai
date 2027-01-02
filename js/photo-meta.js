// 成都盐外 · 统一地名主表、可撤销核图增量层（v91 首批 120 张）、三层命中检索引擎与 12 个经典回忆机位
// 严守：绝不改写原始 data.json（8,374 条路径 100% 保留），不进行人脸识别，不接触私人班级相册，不凭空推断个人身份与班级归属。

/**
 * 统一规范地名主表（全站唯一数据源，驱动搜索、地点卡、3D 标牌、回忆路线与今昔对照）
 * - key: 稳定路由键（兼容旧 ?place=<key> 链接）
 * - name / canonicalName: 规范主名
 * - aliases: 常用别名与旧称（供搜索词规范化与同义归口）
 * - era: 'old' | 'new' | 'both'
 * - years: 存续年代说明
 * - cover: 人工锁定的独立封面路径（严格 16/16 互不重复）
 * - missingHint: 缺图透明提示（有则展示补图入口）
 */
export const UNIFIED_LANDMARKS = [
  {
    key: 'gate', name: '校门 · 孔子广场', canonicalName: '校门 · 孔子广场', era: 'both', years: '2002–2026',
    aliases: ['校门', '老校门', '红瓦老校门', '红瓦门房', '新校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '东南门', '76号', '机场路土桥段76号'],
    desc: '早期红瓦门房影壁与三开间灰石牌坊、樱花道（昔日支持双态切换）',
    camera: [[24, 24, 154], [19, 5, 119]], walkPoint: [20, 115],
    cover: 'photos/landmarks/lm_002.webp',
    keywords: ['校门', '老校门', '红瓦老校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '76号'],
    preferredPaths: [
      'photos/landmarks/lm_002.webp',
      'photos/landmarks/lm_010.webp',
      'photos/bc/bc879d32570e05325a0ed5f501b68fef.webp',
      'photos/landmarks/lm_011.webp',
      'photos/landmarks/lm_003.webp',
      'photos/landmarks/lm_059.webp',
    ],
  },
  {
    key: 'sleeper_path', name: '国际部枕木小路', canonicalName: '国际部枕木小路', era: 'both', years: '2002–2026',
    aliases: ['枕木', '枕木小路', '枕木路', '枕木小径', '鹅卵石', '鹅卵石枕木路', '鹅卵石小路'],
    desc: '操场东侧树荫下的连续白鹅卵石嵌深色枕木小径与跑道边长椅',
    camera: [[25.3, 3.4, -35.6], [26.0, 0.5, -18.5]], walkPoint: [25.6, -24.0],
    cover: 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp',
    keywords: ['枕木', '枕木小路', '鹅卵石', '国际部', '长椅', '白色栅栏'],
    preferredPaths: ['photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/4f/4f6450472b5b25ced9851b08cedd3d63.webp'],
  },
  {
    key: 'intl', name: '国际部 · 体育室', canonicalName: '国际部 · 体育室', era: 'both', years: '2002–2026',
    aliases: ['国际部', '体育室', '深灰坡顶楼', '国际部教学楼'],
    desc: '深灰坡顶双楼、蓝三角玻璃入口、防腐木围栏、褐顶体育室与周边小径',
    camera: [[6, 12, 8], [31, 4, 2]], walkPoint: [23.2, 4.0],
    cover: 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp',
    keywords: ['国际部', '体育室', '外教', '英语角', '枕木小路'],
    preferredPaths: ['photos/1d/1d49fc95c3702cf96bd381f875261140.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/4f/4f6450472b5b25ced9851b08cedd3d63.webp', 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp'],
  },
  {
    key: 'pool', name: '露天老泳池', canonicalName: '露天老泳池', era: 'old', years: '2002–2020',
    aliases: ['老泳池', '旧游泳池', '露天泳池', '露天老泳池', '游泳池', '泳池'],
    desc: '昔日六泳道露天泳池、浅蓝出发台、条纹遮阳篷与浅水圆池（2021年春改建）',
    camera: [[5, 27, -2], [-31, 2, -21]], walkPoint: [-23.5, -24.0],
    cover: 'photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp',
    keywords: ['老泳池', '露天泳池', '游泳池', '泳池', '出发台', '遮阳篷'],
    preferredPaths: ['photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp', 'photos/landmarks/lm_026.webp', 'photos/landmarks/lm_025.webp'],
    nearbyPaths: ['photos/landmarks/lm_056.webp'],
  },
  {
    key: 'library', name: '下沉图书馆 · 老图书馆', canonicalName: '下沉图书馆 · 老图书馆', era: 'both', years: '2002–2026',
    aliases: ['图书馆', '下沉图书馆', '下沉馆', '新图书馆', '老图书馆', '旧图书馆', '阅览室', 'YDJFS'],
    desc: '行政楼老图书馆与 2021 年新建木格栅下沉式现代化图书馆',
    camera: [[-12, 14, -22], [-32, 3, -24]], walkPoint: [-22.5, -20.0],
    cover: 'photos/landmarks/lm_018.webp',
    keywords: ['图书馆', '下沉图书馆', '老图书馆', '阅览室', 'YDJFS'],
    preferredPaths: [
      'photos/landmarks/lm_018.webp',
      'photos/b1/b1c67f8d330eaf10fb93c83cbca01fe2.webp',
      'photos/landmarks/lm_027.webp',
      'photos/landmarks/lm_024.webp',
      'photos/landmarks/lm_021.webp',
      'photos/landmarks/lm_022.webp',
      'photos/landmarks/lm_016.webp',
    ],
  },
  {
    key: 'playground', name: '300米田径场', canonicalName: '300米田径场', era: 'both', years: '2002–2026',
    aliases: ['操场', '田径场', '300米田径场', '跑道', '塑胶跑道', '足球场'],
    desc: '运动会、足球赛、跑操、排球网、跑道边长椅与东北角跳远沙坑',
    camera: [[-48, 60, 70], [0, 1, 0]], walkPoint: [0, 12],
    cover: 'photos/landmarks/lm_040.webp',
    keywords: ['操场', '田径场', '跑道', '运动会', '跑操', '足球', '长椅'],
    preferredPaths: [
      'photos/landmarks/lm_040.webp',
      'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp',
      'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp',
      'photos/43/4360b5006aff89ba7e07ff96c7fa03db.webp',
      'photos/landmarks/lm_042.webp',
    ],
  },
  {
    key: 'middle', name: '中学部 · 十字广场', canonicalName: '中学部 · 十字广场', era: 'both', years: '2002–2026',
    aliases: ['中学部', '中学部教学楼', '十字广场', '十字喷水池', '喷水池', '喷泉', '白球雕塑', '英语角', '高中部', '初中部'],
    desc: '中学部教学楼、红石八角白球喷水池、圆形英语角与高中青春记忆',
    camera: [[-1, 16, 20], [-1, 5, 52]], walkPoint: [-0.5, 43.0],
    cover: 'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp',
    keywords: ['中学部', '高中', '初中', '十字广场', '十字喷水池', '喷水池', '白球雕塑', '成人礼'],
    preferredPaths: [
      'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp',
      'photos/c2/c2d0ca128910092a141f60602a1df34d.webp',
      'photos/landmarks/lm_012.webp',
      'photos/landmarks/lm_013.webp',
      'photos/2a/2ad84cac919edceaf65c32316a5b10cc.webp',
    ],
  },
  {
    key: 'admin', name: '行政楼 · 蓝白格广场', canonicalName: '行政楼 · 蓝白格广场', era: 'both', years: '2002–2026',
    aliases: ['行政楼', '蓝白格广场', '老图书馆外景', '关怀心灵', '乒乓球台'],
    desc: '三层齐平玻璃外廊、蓝白格纹广场、乒乓球台与「关怀心灵」顶牌',
    camera: [[10, 14, 42], [36, 7, 42]], walkPoint: [21.5, 42.0],
    cover: 'photos/landmarks/lm_016.webp',
    keywords: ['行政楼', '老图书馆', '蓝白格广场', '乒乓球台'],
    preferredPaths: ['photos/landmarks/lm_016.webp', 'photos/c9/c9bd2dc8cbd37a18667edcd151898739.webp', 'photos/landmarks/lm_021.webp'],
  },
  {
    key: 'primary', name: '小学部教学楼', canonicalName: '小学部教学楼', era: 'both', years: '2002–2026',
    aliases: ['小学部', '小学部教学楼', '蓝小操场', '少先队'],
    desc: '圆弧波浪青绿压顶、1F 悬空过道穿堂、蓝小操场与露天洗手台',
    camera: [[-6, 18, 22], [-29, 5, 16]], walkPoint: [-23.5, 17.5],
    cover: 'photos/landmarks/lm_014.webp',
    keywords: ['小学部', '小学生', '少先队', '红领巾'],
    preferredPaths: ['photos/landmarks/lm_014.webp', 'photos/landmarks/lm_017.webp'],
  },
  {
    key: 'lab', name: '双独栋实验楼', canonicalName: '双独栋实验楼', era: 'both', years: '2002–2026',
    aliases: ['实验楼', '大实验楼', '小实验楼', '双独栋实验楼', '实验室', '爬山虎隧道'],
    desc: '正方形小实验楼、工字形大实验楼与两楼间翠绿爬山虎拱顶隧道',
    camera: [[-20, 22, 34], [-44, 5, 28]], walkPoint: [-35.5, 24.0],
    cover: 'photos/78/783bc0e6c1a0570b54c696249039f982.webp',
    keywords: ['实验楼', '实验室', '爬山虎隧道', '创客'],
    preferredPaths: ['photos/0a/0af6d17ef02c193c38cca38d82266919.webp'],
    missingHint: '双独栋实验楼清晰外景实拍仍较稀缺，欢迎校友投稿补充。',
  },
  {
    key: 'blue_corridor', name: '蓝色拱廊 · 风雨走廊', canonicalName: '蓝色拱廊 · 风雨走廊', era: 'both', years: '2002–2026',
    aliases: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎长廊', '文化长廊'],
    desc: '昔日老泳池爬山虎双排蓝柱风雨长廊与今日蓝色文化拱廊',
    camera: [[-39.5, 2.15, -41.0], [-39.5, 2.15, -16.0]], walkPoint: [-39.5, -38.0],
    cover: 'photos/landmarks/lm_056.webp',
    keywords: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '爬山虎', '风雨走廊', '文化长廊'],
    preferredPaths: ['photos/landmarks/lm_056.webp', 'photos/landmarks/lm_026.webp'],
    nearbyPaths: ['photos/landmarks/lm_025.webp', 'photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp'],
  },
  {
    key: 'dorm', name: '女生公寓 · 男生公寓', canonicalName: '女生公寓 · 男生公寓', era: 'both', years: '2002–2026',
    aliases: ['宿舍', '寝室', '公寓', '学生公寓', '女生公寓', '男生公寓', '女宿', '男宿', '女寝', '男寝', '弯月水池'],
    desc: 'L 形女生公寓与弯月水池廊、北区洁白十字花瓣男生公寓与寄宿日常',
    camera: [[-5, 24, 90], [36, 9, 76]], walkPoint: [24.0, 72.0],
    cover: 'photos/landmarks/lm_036.webp',
    keywords: ['宿舍', '寝室', '公寓', '女生公寓', '男生公寓', '女宿', '男宿'],
    preferredPaths: [
      'photos/landmarks/lm_036.webp',
      'photos/landmarks/lm_035.webp',
      'photos/0d/0d46ee1362115764a7b766964b715341.webp',
      'photos/landmarks/lm_037.webp',
      'photos/landmarks/lm_038.webp',
      'photos/dc/dc6a83afa0b95cca47db2417c26929e9.webp',
    ],
    missingHint: '男生公寓清晰外景照目前暂缺，来源未标明楼栋的内景统一归「学生公寓」。',
  },
  {
    key: 'canteen', name: '一食堂 · 二食堂', canonicalName: '一食堂 · 二食堂', era: 'both', years: '2002–2026',
    aliases: ['食堂', '一食堂', '二食堂', '学生食堂', '餐厅', '干饭大道'],
    desc: '北区干饭大道旁橙檐一食堂与二食堂（含课间与午饭人流记忆）',
    camera: [[5, 21, -38], [-17, 5, -69]], walkPoint: [-25.2, -64.0],
    cover: 'photos/landmarks/lm_019.webp',
    keywords: ['食堂', '一食堂', '二食堂', '餐厅', '干饭', '午餐'],
    preferredPaths: [
      'photos/landmarks/lm_019.webp',
      'photos/landmarks/lm_020.webp',
      'photos/01/01c3c581fd79a4f5b5cb141bd076534b.webp',
      'photos/0f/0f5ace0f8febb524d681b36f398c4621.webp',
    ],
  },
  {
    key: 'north_court', name: '北区篮球场 · 小卖部', canonicalName: '北区篮球场 · 小卖部', era: 'both', years: '2002–2026',
    aliases: ['篮球场', '北篮球场', '北区篮球场', '小卖部', '板房小卖部', '校园商店', '后勤服务部'],
    desc: '矮绿篱围合的四片篮球场与北走廊旁朝向男生宿舍的校园小卖部',
    camera: [[22, 22, -32], [-6, 3, -50]], walkPoint: [-27.0, -55.0],
    cover: 'photos/landmarks/lm_047.webp',
    keywords: ['篮球场', '小卖部', '北篮球场', '零食', '冰棍'],
    preferredPaths: ['photos/landmarks/lm_047.webp', 'photos/landmarks/lm_039.webp', 'photos/82/82429ec4a6405c172e30381a22a2035f.webp'],
    missingHint: '昔日临时彩钢板房小卖部门头实拍目前暂缺，欢迎老校友补充投稿。',
  },
  {
    key: 'kinder', name: '美乐幼儿园 · 盐外附小', canonicalName: '美乐幼儿园 · 盐外附小', era: 'old', years: '2002–2020',
    aliases: ['美乐幼儿园', '美乐', '幼儿园', '彩色三角门', '盐外附小'],
    desc: '昔日彩色马赛克三角玻璃门厅的美乐幼儿园与后院小游乐场',
    camera: [[6, 7.5, -48], [6, 3.8, -65]], walkPoint: [6.0, -57.5],
    cover: 'photos/landmarks/lm_015.webp',
    keywords: ['美乐幼儿园', '美乐', '幼儿园', '彩色三角门', '附小'],
    preferredPaths: ['photos/landmarks/lm_015.webp'],
  },
  {
    key: 'hall', name: '音乐厅 · 梧桐林荫道', canonicalName: '音乐厅 · 梧桐林荫道', era: 'both', years: '2002–2026',
    aliases: ['音乐厅', '梧桐林荫道', '梧桐大道', '梧桐道', '林荫道', '天文台', '师魂亭'],
    desc: '白色圆球天文顶与弧形玻璃塔音乐厅、梧桐大道展板与师魂亭',
    camera: [[23.0, 9.0, 121.0], [3.0, 6.0, 112.0]], walkPoint: [17.5, 86.0],
    cover: 'photos/landmarks/lm_030.webp',
    keywords: ['音乐厅', '艺术节', '梧桐大道', '梧桐道', '林荫道', '师魂亭', '天文台'],
    preferredPaths: [
      'photos/landmarks/lm_030.webp',
      'photos/landmarks/lm_054.webp',
      'photos/b9/b9084f12a4f13820a4f9b97281044efd.webp',
      'photos/landmarks/lm_061.webp',
      'photos/landmarks/lm_031.webp',
      'photos/d0/d0bc72539cc7bf3a3c8f90d91dd914ab.webp',
    ],
  },
];

const LANDMARK_BY_KEY = new Map(UNIFIED_LANDMARKS.map((lm) => [lm.key, lm]));
const LANDMARK_BY_ALIAS = new Map();
for (const lm of UNIFIED_LANDMARKS) {
  LANDMARK_BY_ALIAS.set(lm.key.toLowerCase(), lm);
  LANDMARK_BY_ALIAS.set(lm.name.toLowerCase(), lm);
  for (const al of (lm.aliases || [])) {
    LANDMARK_BY_ALIAS.set(String(al).toLowerCase(), lm);
  }
}

export function getUnifiedLandmarkByKey(key) {
  return LANDMARK_BY_KEY.get(key) || null;
}

export function resolveCanonicalLandmark(term) {
  const clean = String(term || '').trim().toLowerCase();
  if (!clean) return null;
  if (LANDMARK_BY_ALIAS.has(clean)) return LANDMARK_BY_ALIAS.get(clean);
  for (const lm of UNIFIED_LANDMARKS) {
    if ((lm.aliases || []).some((al) => al.toLowerCase() === clean)) return lm;
  }
  return null;
}

export function getUnifiedLandmarkCover(lm, fallbackList = []) {
  if (lm && typeof lm.cover === 'string' && lm.cover.trim()) return lm.cover.trim();
  return fallbackList?.[0]?.p || '';
}

/**
 * 结构化三层概念词典（与统一地名主表联动）：
 * - triggers: 触发该概念的查询词（精确匹配触发词）
 * - exact: 精确等价表达（直接计入准确命中）
 * - synonyms: 强同义词（计入准确命中，权重低于精确词）
 * - related: 相关推荐词（绝不混入准确结果，仅用于第三层「附近或相关」）
 * - landmarkKey: 对应的统一地名主表键
 */
export const SEARCH_CONCEPTS = [
  {
    id: 'boys_dorm',
    landmarkKey: 'dorm',
    triggers: ['男宿', '男生宿舍', '男生公寓', '男寝', '男生寝室'],
    exact: ['男宿', '男生宿舍', '男生公寓', '男寝', '男生寝室'],
    synonyms: [],
    related: ['学生公寓', '宿舍内景', '宿舍洗漱', '宿舍', '寝室', '公寓'],
    excludeExact: /女生|女宿|女寝/,
    excludeRelated: /女生公寓|女生宿舍|女宿|女寝/,
    relatedHint: '现有公开老照片中暂无明确标注「男生宿舍 / 男生公寓」的条目（已保留补图入口），以下为通用学生公寓与宿舍影像供参考',
  },
  {
    id: 'girls_dorm',
    landmarkKey: 'dorm',
    triggers: ['女宿', '女生宿舍', '女生公寓', '女寝', '女生寝室'],
    exact: ['女宿', '女生宿舍', '女生公寓', '女寝', '女生寝室'],
    synonyms: [],
    related: ['学生公寓', '宿舍内景', '宿舍洗漱', '宿舍', '寝室', '公寓', '弯月水池'],
    excludeExact: /男生|男宿|男寝/,
    excludeRelated: /男生公寓|男生宿舍|男宿|男寝/,
    relatedHint: '以下为其他学生公寓与宿舍周边影像供参考',
  },
  {
    id: 'dorm_general',
    landmarkKey: 'dorm',
    triggers: ['宿舍', '寝室', '公寓', '学生公寓', '宿管'],
    exact: ['宿舍', '寝室', '公寓', '学生公寓', '宿管'],
    synonyms: ['男生公寓', '女生公寓', '男生宿舍', '女生宿舍', '男宿', '女宿', '旧宿舍', '上下铺'],
    related: ['弯月水池'],
  },
  {
    id: 'sleeper_path',
    landmarkKey: 'sleeper_path',
    triggers: ['枕木', '枕木小路', '鹅卵石', '鹅卵石枕木路', '枕木路', '鹅卵石小路', '枕木小径'],
    exact: ['枕木', '枕木小路', '鹅卵石', '鹅卵石枕木路', 'sleeper_path'],
    synonyms: ['枕木小径', '鹅卵石小路'],
    related: ['白色栅栏', '跑道边长椅', '涂白树干'],
    excludeExact: /外教|足球|篮球|排球|课例|研讨|聘/,
    excludeRelated: /外教|足球|篮球|排球|课例|研讨|聘|联赛/,
    relatedHint: '以下为操场东侧与国际部周边长椅实拍供参考',
  },
  {
    id: 'old_pool',
    landmarkKey: 'pool',
    triggers: ['老泳池', '旧游泳池', '露天泳池', '露天老泳池', '游泳池', '泳池'],
    exact: ['老泳池', '旧游泳池', '露天泳池', '露天老泳池', '游泳池', '泳池'],
    synonyms: ['出发台', '浅水圆池'],
    related: ['蓝色拱廊', '蓝色长廊', '爬山虎', '风雨走廊'],
    excludeExact: /图书馆|阅览室|下沉/,
    excludeRelated: /下沉图书馆|阅览室/,
    relatedHint: '以下为老泳池周边蓝色爬山虎长廊相关影像供参考',
  },
  {
    id: 'grad_photo',
    triggers: ['毕业照', '毕业合影', '毕业留念'],
    exact: ['毕业照', '毕业合影', '毕业留念'],
    synonyms: [],
    related: ['毕业典礼', '毕业季', '骊歌', '毕业晚会'],
    excludeExact: /复课|会议|研讨|家长会|动员|冲刺|复习|一诊|二诊|模拟|成人礼|教学质量|表彰|半期考|期末考|战难关/,
    excludeRelated: /复课|会议|研讨|家长会|动员|冲刺|复习|一诊|二诊|模拟|成人礼|教学质量|表彰|安全|消防|半期考|期末考|战难关/,
    relatedHint: '以下为毕业典礼与毕业季相关留念照片供参考（已过滤复课会议与考试类内容）',
  },
  {
    id: 'graduation',
    triggers: ['毕业', '毕业典礼', '毕业季', '骊歌'],
    exact: ['毕业典礼', '毕业季', '毕业照', '毕业合影', '毕业留念', '毕业晚会', '骊歌', '毕业'],
    synonyms: [],
    related: ['成人礼', '退队仪式'],
    excludeExact: /复课|会议|研讨|家长会|动员|冲刺|复习|一诊|二诊|模拟|教学质量|表彰会|成人礼|安全|消防|半期考|期末考|战难关/,
    excludeRelated: /安全|消防/,
    relatedHint: '以下为成人礼、退队仪式等青春节点相关影像供参考',
  },
  {
    id: 'sports_meet',
    landmarkKey: 'playground',
    triggers: ['运动会', '田径运动会', '校运会', '秋季运动会', '春季运动会'],
    exact: ['运动会', '田径运动会', '秋季运动会', '春季运动会', '校运会'],
    synonyms: [],
    related: ['田径', '跑道', '接力', '跳远', '操场'],
    excludeExact: /早操|广播操|课间操|大课间/,
    relatedHint: '以下为操场与田径体育相关影像供参考',
  },
  {
    id: 'morning_exercise',
    landmarkKey: 'playground',
    triggers: ['跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '阳光体育', '健美操'],
    exact: ['跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '阳光体育', '健美操', '体操'],
    synonyms: [],
    related: ['运动会', '操场', '跑道'],
    relatedHint: '现有公开标题中较少直接标注「跑操/早操」，以下为操场与运动会相关影像供参考',
  },
  {
    id: 'campus_shop',
    landmarkKey: 'north_court',
    triggers: ['小卖部', '板房小卖部', '校园商店', '校园超市'],
    exact: ['小卖部', '板房小卖部', '校园商店', '校园超市'],
    synonyms: ['冰棍', '零食'],
    related: ['后勤服务部', '北篮球场', '篮球场'],
    excludeExact: /食堂|食品安全|食堂大妈|心理疏导|教育超市/,
    excludeRelated: /食堂|食品安全|食堂大妈|心理疏导|教育超市/,
    relatedHint: '现有公开老照片中暂无明确标注「小卖部」的门面实拍，欢迎校友补图；以下为周边北区篮球场影像供参考',
  },
  {
    id: 'canteen',
    landmarkKey: 'canteen',
    triggers: ['食堂', '餐厅', '一食堂', '二食堂', '学生食堂', '干饭'],
    exact: ['食堂', '餐厅', '一食堂', '二食堂', '学生食堂'],
    synonyms: ['就餐', '午餐', '美食节', '食堂窗口', '打饭'],
    related: [],
  },
  {
    id: 'intl_dept',
    landmarkKey: 'intl',
    triggers: ['国际部', '体育室', '深灰坡顶楼'],
    exact: ['国际部', '体育室', '深灰坡顶'],
    synonyms: ['国际班', '国际理解', '国际化'],
    related: ['外教', '英语角', '枕木小路'],
  },
  {
    id: 'sunken_lib',
    landmarkKey: 'library',
    triggers: ['下沉图书馆', '下沉馆', '新图书馆'],
    exact: ['下沉图书馆', '下沉馆', '新图书馆', 'ydjfs', '木格栅'],
    synonyms: ['sunken_lib'],
    excludeExact: /旧图书馆|老图书馆/,
    related: ['图书馆', '阅览室'],
    relatedHint: '以下为盐外图书馆及阅览室相关影像供参考',
  },
  {
    id: 'old_lib',
    landmarkKey: 'admin',
    triggers: ['老图书馆', '旧图书馆', '行政楼', '蓝白格广场'],
    exact: ['老图书馆', '旧图书馆', '行政楼', '蓝白格广场'],
    synonyms: ['关怀心灵', '乒乓球台'],
    related: ['图书馆', '阅览室'],
  },
  {
    id: 'library',
    landmarkKey: 'library',
    triggers: ['图书馆', '阅览室', '书香'],
    exact: ['图书馆', '老图书馆', '旧图书馆', '下沉图书馆', '新图书馆', '阅览室'],
    synonyms: ['书香', '读书'],
    related: ['行政楼'],
  },
  {
    id: 'gate',
    landmarkKey: 'gate',
    triggers: ['校门', '老校门', '红瓦老校门', '红瓦门房', '新校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '东南门'],
    exact: ['校门', '老校门', '红瓦老校门', '红瓦门房', '新校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '东南门'],
    synonyms: ['76号', '校名标识墙', '影壁'],
    related: ['林荫道', '梧桐大道'],
  },
  {
    id: 'avenue',
    landmarkKey: 'hall',
    triggers: ['林荫道', '梧桐大道', '梧桐道', '梧桐林荫道', '梧桐', '校园大道', '樱花道'],
    exact: ['林荫道', '梧桐大道', '梧桐道', '梧桐林荫道', '梧桐', '校园大道', '樱花道'],
    synonyms: ['涂白树干'],
    excludeExact: /音乐厅演出|舞蹈|歌手|合唱|晚会/,
    related: ['校门', '音乐厅', '师魂亭'],
    relatedHint: '以下为梧桐大道两端（校门、音乐厅与师魂亭）周边影像供参考',
  },
  {
    id: 'kinder',
    landmarkKey: 'kinder',
    triggers: ['幼儿园', '美乐', '美乐幼儿园'],
    exact: ['幼儿园', '美乐', '美乐幼儿园'],
    synonyms: ['彩色三角门'],
    related: ['附小', '小学部'],
  },
  {
    id: 'lab',
    landmarkKey: 'lab',
    triggers: ['实验楼', '双独栋实验楼', '实验室', '大实验楼', '小实验楼'],
    exact: ['实验楼', '实验室', '大实验楼', '小实验楼'],
    synonyms: ['实验', '创客', '理化生'],
    related: ['小学部'],
  },
  {
    id: 'playground',
    landmarkKey: 'playground',
    triggers: ['操场', '田径场', '300米田径场', '跑道'],
    exact: ['操场', '田径场', '跑道', '塑胶跑道'],
    synonyms: ['足球场', '运动会', '记分塔'],
    related: ['篮球场'],
  },
  {
    id: 'basketball',
    landmarkKey: 'north_court',
    triggers: ['篮球场', '篮球', '北篮球场', '北区篮球场', '南篮球场'],
    exact: ['篮球场', '篮球', '北篮球场', '南篮球场'],
    synonyms: ['云帆杯', '篮架'],
    related: ['操场'],
  },
  {
    id: 'football',
    landmarkKey: 'playground',
    triggers: ['足球场', '足球'],
    exact: ['足球场', '足球'],
    synonyms: ['绿茵'],
    related: ['操场'],
  },
  {
    id: 'hall',
    landmarkKey: 'hall',
    triggers: ['音乐厅', '天文台', '师魂亭'],
    exact: ['音乐厅', '天文台', '师魂亭', '弧形塔'],
    synonyms: ['艺术节', '大礼堂'],
    related: ['梧桐大道'],
  },
  {
    id: 'blue_corridor',
    landmarkKey: 'blue_corridor',
    triggers: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎长廊', '爬山虎', '文化长廊'],
    exact: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎长廊', '爬山虎', '文化长廊', 'blue_corridor'],
    synonyms: ['藤蔓', '七里香'],
    related: ['老泳池'],
    relatedHint: '以下为蓝色长廊相邻的昔日露天老泳池影像供参考',
  },
  {
    id: 'fountain',
    landmarkKey: 'middle',
    triggers: ['十字喷水池', '喷水池', '喷泉', '十字广场', '白球雕塑'],
    exact: ['十字喷水池', '喷水池', '喷泉', '十字广场', '白球雕塑'],
    synonyms: [],
    related: ['英语角', '中学部'],
    relatedHint: '以下为十字广场相邻的中学部与操场周边影像供参考',
  },
  {
    id: 'junxun',
    triggers: ['军训', '军营'],
    exact: ['军训', '军营'],
    synonyms: ['国防教育'],
    related: ['开学'],
  },
];

export const SYNONYM_GROUPS = SEARCH_CONCEPTS.map((c) => [...new Set([...c.exact, ...c.synonyms])]);

const CONCEPT_BY_TRIGGER = new Map();
for (const c of SEARCH_CONCEPTS) {
  for (const t of c.triggers) {
    CONCEPT_BY_TRIGGER.set(t.toLowerCase(), c);
  }
}

const SEGMENT_DICT = [...new Set([
  ...SEARCH_CONCEPTS.flatMap((c) => [...c.triggers, ...c.exact, ...c.synonyms]),
  '田径运动会', '秋季运动会', '春季运动会', '毕业典礼', '毕业合影', '毕业留念', '毕业晚会', '毕业照', '毕业季', '毕业',
  '男生宿舍', '男生公寓', '女生宿舍', '女生公寓', '学生公寓', '男宿', '女宿', '男寝', '女寝', '宿舍', '寝室', '公寓',
  '鹅卵石枕木路', '枕木小路', '枕木小径', '鹅卵石', '枕木', '露天老泳池', '老泳池', '旧游泳池', '露天泳池', '游泳池', '泳池',
  '下沉图书馆', '下沉馆', '老图书馆', '旧图书馆', '新图书馆', '图书馆', '阅览室',
  '蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎长廊', '文化长廊', '爬山虎',
  '十字喷水池', '喷水池', '十字广场', '白球雕塑', '喷泉',
  '美乐幼儿园', '幼儿园', '美乐', '盐外附小', '小学部', '中学部', '国际部', '行政楼', '实验楼', '音乐厅',
  '一食堂', '二食堂', '学生食堂', '食堂', '板房小卖部', '小卖部', '校园商店', '校园超市',
  '梧桐林荫道', '梧桐大道', '梧桐道', '林荫道', '樱花道', '红瓦老校门', '老校门', '新校门', '牌坊校门', '牌坊', '校门', '孔子广场', '孔子像',
  '北区篮球场', '北篮球场', '南篮球场', '篮球场', '足球场', '300米田径场', '田径场', '操场', '跑道', '长椅',
  '运动会', '跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '军训', '艺术节', '成人礼', '合唱', '晚会',
  '校庆', '开学', '春游', '秋游', '足球', '篮球', '排球', '外教', '英语角', '体育室', '退队', '一诊', '二诊',
  '初中', '高中', '小学', '附小', '初三', '高三', '六年级', '老师', '校长',
])].sort((a, b) => b.length - a.length);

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

let rawMetaMap = new Map();
let curatedMap = new Map();
let mergedMetaMap = new Map();
let yearDiffAuditList = [];
let curatedStatsObj = null;
let metaReady = false;
let curatedReady = false;

function rebuildMergedMeta() {
  const next = new Map();
  for (const [k, v] of rawMetaMap.entries()) {
    next.set(k, v);
  }
  for (const [k, c] of curatedMap.entries()) {
    const base = rawMetaMap.get(k) || {};
    const mergedKws = [...new Set([...(base.keywords || []), ...(c.keywords || [])])];
    next.set(k, {
      ...base,
      ...c,
      // 增量层 landmarks 覆盖旧误标（如 lm_021/lm_022 从 sunken_lib 纠偏）
      landmarks: c.landmarks || base.landmarks || [],
      keywords: mergedKws,
      confidence: 'high',
      curated: true,
      captureYear: c.capturePeriod || base.captureYear || null,
      cam3d: c.cam3d || base.cam3d || null,
    });
  }
  mergedMetaMap = next;
}

export async function loadPhotoCurated(url = 'photo-curated-v91.json?v=91') {
  try {
    const res = await fetch(url);
    if (!res.ok) return false;
    const json = await res.json();
    curatedMap = new Map(Object.entries(json.entries || {}));
    yearDiffAuditList = Array.isArray(json.yearDiffAudit) ? json.yearDiffAudit : [];
    curatedStatsObj = json.stats || null;
    curatedReady = true;
    rebuildMergedMeta();
    return true;
  } catch {
    return false;
  }
}

export async function loadPhotoMeta(url = 'photo-meta.json?v=83', curatedUrl = 'photo-curated-v91.json?v=91') {
  const [metaOk] = await Promise.all([
    fetch(url).then(async (res) => {
      if (!res.ok) return false;
      const json = await res.json();
      rawMetaMap = new Map(Object.entries(json.entries || {}));
      metaReady = true;
      rebuildMergedMeta();
      return true;
    }).catch(() => false),
    curatedUrl ? loadPhotoCurated(curatedUrl) : Promise.resolve(false),
  ]);
  return metaOk;
}

export function isPhotoMetaReady() { return metaReady; }
export function isPhotoCuratedReady() { return curatedReady; }
export function getPhotoMeta(path) { return mergedMetaMap.get(path) || null; }
export function getCuratedMeta(path) { return curatedMap.get(path) || null; }
export function getCuratedStats() { return curatedStatsObj; }
export function getYearDiffAudit() { return yearDiffAuditList; }

/** 全角转半角 + 标点归一化 */
export function normalizeQueryText(raw) {
  let s = String(raw || '');
  s = s.replace(/\u3000/g, ' ');
  s = s.replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
  s = s.replace(/[，。、；：！？（）()【】\[\]《》<>「」『』“”"‘’'·•/\\|+~～—–\-]+/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function normalizeStage(txt) {
  if (!txt) return null;
  if (/初/.test(txt)) return 'junior';
  if (/高/.test(txt)) return 'senior';
  if (/小学|附小/.test(txt)) return 'primary';
  return null;
}

function stageLabel(stage) {
  if (stage === 'junior') return '初中';
  if (stage === 'senior') return '高中';
  if (stage === 'primary') return '小学/附小';
  return '';
}

function segmentChinesePiece(piece) {
  const s = piece.trim();
  if (!s) return [];
  if (CONCEPT_BY_TRIGGER.has(s.toLowerCase())) return [s];
  if (/^[a-z0-9_]+$/i.test(s)) return [s];

  const out = [];
  let i = 0;
  let buf = '';
  const flushBuf = () => {
    const clean = buf.replace(/^(的|了|在|和|与|及|年)$/, '').trim();
    if (clean) out.push(clean);
    buf = '';
  };

  while (i < s.length) {
    let matched = null;
    for (const w of SEGMENT_DICT) {
      if (s.startsWith(w, i)) {
        matched = w;
        break;
      }
    }
    if (matched) {
      flushBuf();
      out.push(matched);
      i += matched.length;
    } else {
      buf += s[i];
      i += 1;
    }
  }
  flushBuf();
  return out.length ? out : [s];
}

export function parseSearchQuery(rawQuery) {
  const raw = String(rawQuery || '').trim();
  const normalized = normalizeQueryText(raw);
  let rest = normalized;

  const cohorts = [];
  const grades = [];
  const years = [];

  rest = rest.replace(/(初|高|附小|小学)?\s*(20\d{2})\s*届\s*(初中|高中|附小|小学)?/g, (_, pre, yr, post) => {
    const y = Number(yr);
    const stage = normalizeStage(pre || post);
    cohorts.push({ year: y, stage });
    return ' ';
  });

  rest = rest.replace(/(初|高|附小|小学)?\s*(20\d{2})\s*级\s*(初中|高中|附小|小学)?/g, (_, pre, yr, post) => {
    const y = Number(yr);
    const stage = normalizeStage(pre || post);
    grades.push({ year: y, stage });
    return ' ';
  });

  rest = rest.replace(/(20\d{2})\s*年?/g, (_, yr) => {
    const y = Number(yr);
    if (y >= 2002 && y <= 2030 && !years.includes(y)) years.push(y);
    return ' ';
  });

  const rawPieces = rest.split(/\s+/).filter(Boolean);
  const keywords = [];
  for (const p of rawPieces) {
    const segs = segmentChinesePiece(p);
    for (const seg of segs) {
      if (!seg) continue;
      const st = normalizeStage(seg);
      if (st && (seg === '初中' || seg === '高中' || seg === '小学' || seg === '附小')) {
        const targetCohort = cohorts.find((c) => !c.stage);
        const targetGrade = grades.find((g) => !g.stage);
        if (targetCohort) { targetCohort.stage = st; continue; }
        if (targetGrade) { targetGrade.stage = st; continue; }
      }
      if (!keywords.includes(seg)) keywords.push(seg);
    }
  }

  // 解析规范地标归口（保留用户原词，同时展示规范名）
  let canonicalLandmark = null;
  for (const kw of keywords) {
    const lm = resolveCanonicalLandmark(kw);
    if (lm) { canonicalLandmark = lm; break; }
  }
  if (!canonicalLandmark && normalized) {
    canonicalLandmark = resolveCanonicalLandmark(normalized);
  }

  const chips = [];
  for (const y of years) chips.push(`年份：${y}年`);
  for (const c of cohorts) chips.push(`届别：${c.year}届${c.stage ? `（${stageLabel(c.stage)}）` : ''}`);
  for (const g of grades) chips.push(`入学年级：${g.year}级${g.stage ? `（${stageLabel(g.stage)}）` : ''}`);
  for (const k of keywords) chips.push(`关键词：${k}`);
  if (canonicalLandmark && !keywords.includes(canonicalLandmark.canonicalName)) {
    chips.push(`规范地标：${canonicalLandmark.canonicalName}`);
  }

  return { raw, normalized, years, cohorts, grades, keywords, canonicalLandmark, chips };
}

export function expandToken(tk) {
  const low = String(tk || '').trim().toLowerCase();
  if (!low) return [];
  const concept = CONCEPT_BY_TRIGGER.get(low);
  if (concept) {
    return [...new Set([low, ...concept.exact.map((x) => x.toLowerCase()), ...concept.synonyms.map((x) => x.toLowerCase())])];
  }
  return [low];
}

function getConceptForToken(tk) {
  return CONCEPT_BY_TRIGGER.get(String(tk || '').toLowerCase()) || null;
}

function matchStageInTitle(title, stage) {
  if (!stage) return true;
  if (stage === 'junior') return /初中|初20\d{2}|初\d{2}届|初一|初二|初三|锦江区|中考/.test(title) && !/高20\d{2}届|高中|高考/.test(title);
  if (stage === 'senior') return /高中|高20\d{2}|高\d{2}届|高一|高二|高三|成都一诊|高考/.test(title) && !/初20\d{2}届|初中|中考/.test(title);
  if (stage === 'primary') return /附小|小学|六年级|少先队/.test(title) && !/高20\d{2}届|初20\d{2}届/.test(title);
  return true;
}

function matchCohortExact(title, cohort) {
  const y = cohort.year;
  const yy = String(y).slice(2);
  const re = new RegExp(`(?:初|高|附小|小学)?${y}届|(?:初|高|附小|小学)${yy}届`);
  if (!re.test(title)) return false;
  if (cohort.stage) {
    if (cohort.stage === 'junior') {
      if (new RegExp(`高${y}届|高${yy}届|高中`).test(title)) return false;
      return new RegExp(`初${y}届|初${yy}届|初中`).test(title) || matchStageInTitle(title, 'junior');
    }
    if (cohort.stage === 'senior') {
      if (new RegExp(`初${y}届|初${yy}届|初中`).test(title)) return false;
      return new RegExp(`高${y}届|高${yy}届|高中`).test(title) || matchStageInTitle(title, 'senior');
    }
    if (cohort.stage === 'primary') {
      return new RegExp(`(?:附小|小学).*${y}届|${y}届.*(?:附小|小学)`).test(title) || matchStageInTitle(title, 'primary');
    }
  }
  return true;
}

function matchGradeExact(title, grade) {
  const y = grade.year;
  const yy = String(y).slice(2);
  const re = new RegExp(`(?:初|高|附小|小学)?${y}级|(?:初|高|附小|小学)${yy}级`);
  if (!re.test(title)) return false;
  if (grade.stage) return matchStageInTitle(title, grade.stage);
  return true;
}

function matchPhotoYear(p, m, y) {
  // 若增量层明确标注为后期转载（如 2022 校庆转载 2021 年前老泳池），仅当拍摄期包含该年或发布日含该年时按需区分
  if (m?.capturePeriod && String(m.capturePeriod).includes(String(y))) return true;
  if (p.y === y) return true;
  if (p.d && String(p.d).startsWith(String(y))) return true;
  if (m && m.captureYear && String(m.captureYear).includes(String(y))) return true;
  return false;
}

function buildHaystacks(p, m) {
  const origTitle = String(p.t || '');
  const dispTitle = m?.displayTitle ? String(m.displayTitle) : origTitle;
  const title = origTitle;
  const titleLow = origTitle.toLowerCase();
  const dispLow = dispTitle.toLowerCase();
  const catLow = String(p.c || '').toLowerCase();
  const dateLow = String(p.d || '').toLowerCase();
  const locLow = String(p.l || '').toLowerCase();
  const metaKws = (m?.keywords || []).map((x) => String(x).toLowerCase());
  const metaLms = (m?.landmarks || []).map((x) => String(x).toLowerCase());
  const metaAll = `${metaKws.join(' ')} ${metaLms.join(' ')}`;
  const fullLow = `${titleLow} ${dispLow} ${catLow} ${dateLow} ${locLow} ${metaAll}`;
  return { title, origTitle, dispTitle, titleLow, dispLow, catLow, dateLow, locLow, metaKws, metaLms, metaAll, fullLow };
}

function scoreKeywordOnPhoto(tk, hay, m) {
  const low = tk.toLowerCase();
  const concept = getConceptForToken(low);

  if (concept?.excludeExact && concept.excludeExact.test(hay.origTitle)) {
    return { level: 'none', score: 0, reason: '' };
  }
  if (concept?.excludeExact && hay.metaKws.some((k) => concept.excludeExact.test(k))) {
    return { level: 'none', score: 0, reason: '' };
  }

  const exactTerms = concept ? concept.exact.map((x) => x.toLowerCase()) : [low];
  const synTerms = concept ? concept.synonyms.map((x) => x.toLowerCase()) : [];

  // 1) 人工核图（v91 120 张或 high 置信）直接命中地标/关键词 → 优先识别为视觉核实命中
  const metaHitExact = exactTerms.some((term) => hay.metaKws.includes(term) || hay.metaLms.includes(term))
    || (m?.curated && exactTerms.some((term) => hay.dispLow.includes(term)));
  if (metaHitExact && (m?.curated || m?.confidence === 'high')) {
    const lmObj = m?.primaryLandmark ? getUnifiedLandmarkByKey(m.primaryLandmark) : null;
    return {
      level: 'visual_verified',
      score: 135,
      reason: lmObj ? `已核实画面 · ${lmObj.canonicalName}` : `已核实画面 · 命中「${tk}」`,
    };
  }

  // 2) 原标题直接完整命中
  if (hay.titleLow.includes(low)) {
    return { level: 'title_exact', score: 120, reason: `标题命中「${tk}」` };
  }
  if (exactTerms.some((term) => hay.titleLow.includes(term))) {
    const hitTerm = exactTerms.find((term) => hay.titleLow.includes(term));
    return { level: 'title_exact', score: 110, reason: `标题命中等价词「${hitTerm}」` };
  }

  // 3) 补充元数据关键词/地标命中（中/低置信）
  if (metaHitExact) {
    const confBonus = m?.confidence === 'medium' ? 18 : 0;
    return { level: 'meta_exact', score: 85 + confBonus, reason: `地标或标签关联「${tk}」` };
  }

  // 4) 分类/地标字段精确命中
  const disallowBroadCat = concept && (
    concept.id === 'grad_photo' || concept.id === 'graduation' || concept.id === 'sports_meet'
    || concept.id === 'boys_dorm' || concept.id === 'girls_dorm' || concept.id === 'campus_shop'
    || concept.id === 'sleeper_path' || concept.id === 'old_pool' || concept.id === 'fountain'
    || concept.id === 'blue_corridor' || concept.id === 'avenue' || concept.id === 'sunken_lib'
  );
  if (!disallowBroadCat && exactTerms.some((term) => hay.catLow.includes(term) || hay.locLow === term)) {
    return { level: 'cat_exact', score: 65, reason: `活动分类命中「${tk}」` };
  }

  // 5) 精确同义词命中
  if (synTerms.length) {
    if (synTerms.some((term) => hay.titleLow.includes(term))) {
      const hitSyn = synTerms.find((term) => hay.titleLow.includes(term));
      return { level: 'synonym', score: 48, reason: `标题命中同义词「${hitSyn}」` };
    }
    if (synTerms.some((term) => hay.metaKws.includes(term) || hay.metaLms.includes(term))) {
      const confBonus = m?.confidence === 'high' ? 16 : 0;
      return { level: 'synonym', score: 42 + confBonus, reason: `同义标签关联「${tk}」` };
    }
  }

  return { level: 'none', score: 0, reason: '' };
}

export function groupPhotosByEvent(list) {
  const map = new Map();
  for (const p of list) {
    const key = p.a ? `${p.a}|${p.d}` : `single|${p.p}`;
    let g = map.get(key);
    if (!g) {
      g = { key, title: p.t, date: p.d, year: p.y, cat: p.c, eventId: p.a ? `${p.a}|${p.d}` : null, photos: [] };
      map.set(key, g);
    }
    g.photos.push(p);
  }
  return [...map.values()];
}

/**
 * 同一活动内连续相似照片折叠算法：
 * - 不丢失任何原图，返回渲染流项：
 *   - { type: 'photo', photo, idx }
 *   - { type: 'cluster', key, title, date, total, previewPhotos, hiddenPhotos, allPhotos }
 */
export function collapseSimilarActivityPhotos(list, opts = {}) {
  const threshold = Number.isFinite(opts.threshold) ? opts.threshold : 3;
  const previewCount = Number.isFinite(opts.previewCount) ? opts.previewCount : 2;
  const expandedKeys = opts.expandedKeys instanceof Set ? opts.expandedKeys : new Set();

  const items = [];
  let i = 0;
  while (i < list.length) {
    const cur = list[i];
    const groupKey = cur.a && !cur.f ? `${cur.a}|${cur.d}` : null;
    if (!groupKey) {
      items.push({ type: 'photo', photo: cur, idx: i });
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < list.length && list[j].a === cur.a && list[j].d === cur.d && !list[j].f) {
      j += 1;
    }
    const runLen = j - i;
    if (runLen > threshold) {
      const runPhotos = list.slice(i, j);
      const isExpanded = expandedKeys.has(groupKey);
      // 优先展示已核实画面，其次取前 previewCount 张
      const sortedIdx = runPhotos.map((p, k) => ({ p, absIdx: i + k, curated: Boolean(getCuratedMeta(p.p)) }));
      sortedIdx.sort((a, b) => Number(b.curated) - Number(a.curated) || (a.absIdx - b.absIdx));
      if (isExpanded) {
        for (let k = 0; k < runPhotos.length; k++) {
          items.push({ type: 'photo', photo: runPhotos[k], idx: i + k, clusterKey: groupKey });
        }
        items.push({
          type: 'cluster_toggle',
          key: groupKey,
          title: cur.t,
          date: cur.d,
          total: runLen,
          expanded: true,
        });
      } else {
        const preview = sortedIdx.slice(0, previewCount);
        const hiddenCnt = runLen - preview.length;
        for (const pv of preview) {
          items.push({ type: 'photo', photo: pv.p, idx: pv.absIdx, clusterKey: groupKey });
        }
        items.push({
          type: 'cluster_toggle',
          key: groupKey,
          title: cur.t,
          date: cur.d,
          total: runLen,
          hiddenCount: hiddenCnt,
          expanded: false,
        });
      }
    } else {
      for (let k = i; k < j; k++) {
        items.push({ type: 'photo', photo: list[k], idx: k });
      }
    }
    i = j;
  }
  return items;
}

/**
 * 统一计算单张照片的前端展示信息（时间依据、命中原因、展示名/原题、3D 机位措辞）
 * 严格区分「拍摄期」与「收录/发布日」，绝不将校庆转载日期冒充拍摄年份。
 */
export function getPhotoDisplayInfo(photo, hitInfo = null) {
  if (!photo) return null;
  const m = getPhotoMeta(photo.p);
  const c = getCuratedMeta(photo.p);
  const originalTitle = String(photo.t || '');
  const displayTitle = c?.displayTitle || originalTitle;
  const hasAltTitle = Boolean(c?.displayTitle && c.displayTitle !== originalTitle);

  const isRepost = Boolean(
    c?.isRepost
    || /校庆特辑|校庆来稿|二十年校庆|20年校庆|校友回忆|老照片征集/.test(originalTitle)
  );

  let timeBadge = '';
  let timeDetail = '';
  let timeType = 'publish';

  if (c) {
    if (c.isRepost) {
      timeBadge = `拍摄：${c.capturePeriod}`;
      timeDetail = `收录/发布：${c.publishDate}（回顾转载）`;
      timeType = 'repost';
    } else if (c.capturePeriod && !c.capturePeriod.includes('待核')) {
      timeBadge = `拍摄：${c.capturePeriod}`;
      timeDetail = c.publishDate && c.publishDate !== c.capturePeriod ? `收录：${c.publishDate}` : '';
      timeType = 'capture';
    } else {
      timeBadge = `收录：${c.publishDate || photo.d || '待核'}`;
      timeDetail = '拍摄期待核';
      timeType = 'publish';
    }
  } else if (m?.captureYear) {
    timeBadge = `拍摄约 ${m.captureYear}`;
    timeDetail = photo.d ? `收录：${photo.d}` : '';
    timeType = 'capture';
  } else if (isRepost) {
    timeBadge = `收录：${photo.d || photo.y || '待核'}（回顾转载）`;
    timeDetail = '原始拍摄期待核，非收录当年拍摄';
    timeType = 'repost';
  } else if (photo.f) {
    timeBadge = photo.d && photo.d !== '校园实景' ? `收录：${photo.d}` : '校园实景（拍摄期待核）';
    timeDetail = '';
    timeType = 'publish';
  } else {
    timeBadge = photo.d ? `活动日：${photo.d}` : (photo.y ? `${photo.y} 年记录` : '日期待核');
    timeDetail = '';
    timeType = 'event';
  }

  const primaryLmKey = c?.primaryLandmark || m?.landmarks?.[0] || photo.l || null;
  const lmObj = primaryLmKey ? getUnifiedLandmarkByKey(primaryLmKey) : null;
  const landmarkLabel = lmObj ? lmObj.canonicalName : '';

  const tierKey = hitInfo?.tier || (c || m?.confidence === 'high' ? 'verified' : 'eventMatched');
  const tierLabel = tierKey === 'verified'
    ? '已核实画面'
    : (tierKey === 'nearby' ? '附近或相关' : '活动或标题匹配');

  const hitReason = hitInfo?.reason
    || (c ? `已核实画面${landmarkLabel ? ' · ' + landmarkLabel : ''}` : (landmarkLabel ? `关联地点 · ${landmarkLabel}` : (photo.c ? `分类 · ${photo.c}` : '校园档案收录')));

  const cam3d = getPhoto3DTarget(photo);
  const action3dLabel = cam3d
    ? (cam3d.exact ? `回到拍摄点 · ${cam3d.label}` : `去附近看看 · ${cam3d.label}`)
    : '';

  return {
    displayTitle,
    originalTitle,
    hasAltTitle,
    timeBadge,
    timeDetail,
    timeType,
    isRepost,
    isCurated: Boolean(c),
    shotType: c?.shotType || '',
    evidenceNote: c?.evidenceNote || '',
    landmarkKey: primaryLmKey,
    landmarkLabel,
    tierKey,
    tierLabel,
    hitReason,
    cam3d,
    action3dLabel,
  };
}

export function searchPhotosSmart(photos, rawQuery) {
  const parsed = parseSearchQuery(rawQuery);
  if (!parsed.normalized) {
    return {
      list: [], exact: [], related: [], relatedReason: '', parsed,
      suggestions: [], altYears: [], eventGroups: [],
      tiers: { verified: [], eventMatched: [], nearby: [] },
      hitMeta: new Map(),
    };
  }

  const { years, cohorts, grades, keywords, canonicalLandmark } = parsed;
  const fullNormLow = parsed.normalized.toLowerCase();

  const exactScored = [];
  const exactPaths = new Set();
  const hitMeta = new Map();

  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const m = getPhotoMeta(p.p);
    const hay = buildHaystacks(p, m);

    if (years.length && !years.some((y) => matchPhotoYear(p, m, y))) continue;
    if (cohorts.length && !cohorts.every((c) => matchCohortExact(hay.origTitle, c))) continue;
    if (grades.length && !grades.every((g) => matchGradeExact(hay.origTitle, g))) continue;

    let kwScore = 0;
    let allTitle = keywords.length > 0;
    let anyVisualVerified = false;
    let anyMetaVerified = false;
    let anySynonymOnly = false;
    let ok = true;
    const reasons = [];

    for (const tk of keywords) {
      const r = scoreKeywordOnPhoto(tk, hay, m);
      if (r.level === 'none') { ok = false; break; }
      kwScore += r.score;
      if (r.reason) reasons.push(r.reason);
      if (r.level === 'visual_verified') {
        anyVisualVerified = true;
        anyMetaVerified = true;
        allTitle = false;
      } else if (r.level !== 'title_exact') {
        allTitle = false;
      }
      if (r.level === 'meta_exact' && (m?.confidence === 'high' || m?.confidence === 'medium')) anyMetaVerified = true;
      if (r.level === 'synonym') anySynonymOnly = true;
    }
    if (!ok) continue;

    // 当仅按年份/届别/年级搜索时补充命中原因
    if (!keywords.length) {
      if (cohorts.length) reasons.push(`标题明确标注「${cohorts.map((c) => `${c.year}届`).join('/')}」`);
      if (grades.length) reasons.push(`标题明确标注「${grades.map((g) => `${g.year}级`).join('/')}」`);
      if (years.length) reasons.push(`活动/拍摄年份匹配 ${years.join('/')} 年`);
    } else {
      if (years.length) reasons.push(`${years.join('/')}年`);
      if (cohorts.length) reasons.push(`${cohorts.map((c) => `${c.year}届`).join('/')}`);
      if (grades.length) reasons.push(`${grades.map((g) => `${g.year}级`).join('/')}`);
    }

    const isVerifiedPhoto = Boolean(
      keywords.length > 0 ? anyVisualVerified : Boolean(m?.curated)
    );

    let tierScore = 0;
    if (isVerifiedPhoto && keywords.length > 0) {
      tierScore = 1320;
    } else if (hay.titleLow.includes(fullNormLow)) {
      tierScore = 1200;
    } else if (allTitle && keywords.length > 0) {
      tierScore = 1000;
    } else if (anyMetaVerified) {
      tierScore = 750;
    } else if (!anySynonymOnly && (years.length || cohorts.length || grades.length || keywords.length)) {
      tierScore = 520;
    } else {
      tierScore = 320;
    }

    let fine = kwScore;
    if (years.length && keywords.length) fine += 30;
    if (cohorts.length) fine += 40;
    if (grades.length) fine += 40;
    if (canonicalLandmark && m?.primaryLandmark === canonicalLandmark.key) fine += 60;
    if (m?.curated) fine += 35;
    else if (m?.confidence === 'high' && anyMetaVerified) fine += 25;
    const dateTie = p.d || '';

    const tier = isVerifiedPhoto ? 'verified' : 'eventMatched';
    const reasonStr = [...new Set(reasons)].join(' · ') || (tier === 'verified' ? '已核实画面' : '活动标题匹配');
    hitMeta.set(p.p, { tier, reason: reasonStr });

    exactScored.push({ p, tier, score: tierScore + fine, dateTie });
    exactPaths.add(p.p);
  }

  exactScored.sort((a, b) => (b.score - a.score) || b.dateTie.localeCompare(a.dateTie));
  const exact = exactScored.map((x) => x.p);
  const verified = exactScored.filter((x) => x.tier === 'verified').map((x) => x.p);
  const eventMatched = exactScored.filter((x) => x.tier !== 'verified').map((x) => x.p);

  // ---------- 第三层：附近或相关（严格独立，绝不混入 exact） ----------
  const relatedScored = [];
  const relatedPaths = new Set();
  const relatedReasons = [];

  const pushRelated = (p, score, reason) => {
    if (!p || exactPaths.has(p.p) || relatedPaths.has(p.p)) return;
    relatedPaths.add(p.p);
    relatedScored.push({ p, score, dateTie: p.d || '' });
    if (!hitMeta.has(p.p)) {
      hitMeta.set(p.p, { tier: 'nearby', reason: reason || '附近地标或相近主题推荐' });
    }
  };

  if (keywords.length && exact.length < 12 && !cohorts.length && !grades.length) {
    const concepts = keywords.map((k) => getConceptForToken(k)).filter(Boolean);
    const hasRelatedDefs = concepts.some((c) => c.related && c.related.length);
    if (hasRelatedDefs) {
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const m = getPhotoMeta(p.p);
        if (years.length && !years.some((y) => matchPhotoYear(p, m, y))) continue;
        const hay = buildHaystacks(p, m);
        let matchedTerm = null;
        let blocked = false;
        for (const c of concepts) {
          if (c.excludeRelated && (c.excludeRelated.test(hay.origTitle) || hay.metaKws.some((k) => c.excludeRelated.test(k)))) {
            blocked = true; break;
          }
          if (c.related) {
            for (const rt of c.related) {
              const rl = rt.toLowerCase();
              if (hay.titleLow.includes(rl) || hay.metaKws.includes(rl) || hay.metaLms.includes(rl)) {
                matchedTerm = rt;
                break;
              }
            }
          }
        }
        if (matchedTerm && !blocked) {
          const boost = m?.curated ? 30 : (m?.confidence === 'high' ? 20 : 0);
          pushRelated(p, 200 + boost, `附近或相关 · 关联「${matchedTerm}」`);
        }
      }
      for (const c of concepts) {
        if (c.relatedHint && !relatedReasons.includes(c.relatedHint)) relatedReasons.push(c.relatedHint);
      }
    }
  }

  if (cohorts.length && exact.length < 6) {
    const c0 = cohorts[0];
    if (keywords.length) {
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const m = getPhotoMeta(p.p);
        if (!matchPhotoYear(p, m, c0.year)) continue;
        const hay = buildHaystacks(p, m);
        if (keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
          pushRelated(p, 260, `${c0.year} 年同期「${keywords.join(' ')}」记录（未注明届别）`);
        }
      }
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const hay = buildHaystacks(p, getPhotoMeta(p.p));
        if (matchCohortExact(hay.origTitle, c0)) {
          pushRelated(p, 220, `明确标注「${c0.year}届」的其他校园活动`);
        }
      }
      relatedReasons.push(`标题同时注明「${c0.year}届」与「${keywords.join(' ')}」的记录较少，以下为 ${c0.year} 年相关活动及明确标注 ${c0.year} 届的影像供参考`);
    }
  }

  if (grades.length && keywords.length && exact.length === 0) {
    const g0 = grades[0];
    for (const p of photos) {
      const m = getPhotoMeta(p.p);
      const hay = buildHaystacks(p, m);
      if (matchGradeExact(hay.origTitle, g0)) pushRelated(p, 220, `明确标注「${g0.year}级」的相关活动`);
      else if (matchPhotoYear(p, m, g0.year) && keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
        pushRelated(p, 200, `${g0.year} 年同期相关记录`);
      }
    }
    relatedReasons.push(`以下为 ${g0.year} 级及 ${g0.year} 年相关影像供参考`);
  }

  const altYearsMap = new Map();
  if (years.length && keywords.length) {
    for (const p of photos) {
      if (p.f || !p.y || years.includes(p.y)) continue;
      const m = getPhotoMeta(p.p);
      const hay = buildHaystacks(p, m);
      if (keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
        altYearsMap.set(p.y, (altYearsMap.get(p.y) || 0) + 1);
        if (exact.length === 0) pushRelated(p, 150, `其他年份（${p.y}年）同主题记录`);
      }
    }
    if (exact.length === 0 && altYearsMap.size > 0) {
      relatedReasons.push(`${years.join('/')} 年暂无「${keywords.join(' ')}」记录，以下为其他年份相关照片`);
    }
  }

  relatedScored.sort((a, b) => (b.score - a.score) || b.dateTie.localeCompare(a.dateTie));
  const related = relatedScored.slice(0, 120).map((x) => x.p);

  const altYears = [...altYearsMap.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 8)
    .map(([year, count]) => ({ year, count, query: `${year}年 ${keywords.join(' ')}` }));

  const suggestions = [];
  const sugSeen = new Set();
  const pushSug = (lm) => { if (lm && !sugSeen.has(lm.key)) { sugSeen.add(lm.key); suggestions.push(lm); } };
  if (canonicalLandmark) pushSug(canonicalLandmark);
  const allTermsForSug = [...keywords, ...(parsed.normalized ? [parsed.normalized] : [])];
  for (const lm of UNIFIED_LANDMARKS) {
    if (allTermsForSug.some((tk) => {
      const low = tk.toLowerCase();
      if (low.length < 2) return false;
      return lm.name.toLowerCase().includes(low)
        || (lm.aliases || []).some((al) => al.toLowerCase() === low || al.toLowerCase().includes(low))
        || lm.keywords.some((k) => {
          const kl = k.toLowerCase();
          return kl === low || kl.includes(low) || low.includes(kl);
        });
    })) {
      pushSug(lm);
    }
  }

  const eventGroups = groupPhotosByEvent(exact);

  return {
    list: exact,
    exact,
    related,
    relatedReason: relatedReasons[0] || (related.length ? '以下为附近地标、相近主题或相关年份的推荐照片，非画面精确核实' : ''),
    parsed,
    suggestions,
    altYears,
    eventGroups,
    tiers: {
      verified,
      eventMatched,
      nearby: related,
    },
    hitMeta,
  };
}

/**
 * 按统一地标返回三层分层结果（已核实画面 / 活动或标题匹配 / 附近或相关）
 */
export function getLandmarkPhotosLayered(photos, key) {
  const lm = getUnifiedLandmarkByKey(key);
  const byPath = new Map(photos.map((p) => [p.p, p]));
  const verified = [];
  const eventMatched = [];
  const nearby = [];
  const seen = new Set();
  const hitMeta = new Map();

  const pushTo = (arr, tier, p, reason) => {
    if (!p || seen.has(p.p)) return;
    seen.add(p.p);
    arr.push(p);
    hitMeta.set(p.p, { tier, reason });
  };

  // 1) 已核实画面：preferredPaths + 增量核图归属该地标 + 高置信非低噪记录
  if (lm?.preferredPaths) {
    for (const path of lm.preferredPaths) {
      const p = byPath.get(path);
      if (p) {
        const c = getCuratedMeta(path);
        pushTo(verified, 'verified', p, c ? `已核实画面 · ${c.evidenceNote || lm.canonicalName}` : `人工优选地标实拍 · ${lm.canonicalName}`);
      }
    }
  }
  for (const p of photos) {
    const c = getCuratedMeta(p.p);
    if (c && (c.primaryLandmark === key || (c.landmarks && c.landmarks.includes(key)))) {
      const isPrimary = c.primaryLandmark === key;
      if (isPrimary || !(lm?.nearbyPaths || []).includes(p.p)) {
        pushTo(verified, 'verified', p, `已核实画面 · ${c.shotType || '地标实拍'}（${lm?.canonicalName || key}）`);
      }
    }
  }
  for (const p of photos) {
    const m = getPhotoMeta(p.p);
    if (m && !m.curated && m.landmarks && m.landmarks.includes(key) && m.confidence === 'high') {
      pushTo(verified, 'verified', p, `高置信地标实拍 · ${lm?.canonicalName || key}`);
    }
  }

  // 2) 附近预设路径（例如蓝廊相邻老泳池，严格放入第三层不冒充主体画面）
  if (lm?.nearbyPaths) {
    for (const path of lm.nearbyPaths) {
      const p = byPath.get(path);
      if (p) pushTo(nearby, 'nearby', p, `周边相邻地标 · 邻近${lm.canonicalName}`);
    }
  }

  // 3) 活动或标题匹配：主表地点列命中或中/低置信活动关联
  for (const p of photos) {
    if (key === 'campus' && (p.l === 'campus' || p.l === 'teaching')) {
      pushTo(eventMatched, 'eventMatched', p, `主表分类归属 · ${lm?.canonicalName || key}`);
    } else if (p.l === key) {
      pushTo(eventMatched, 'eventMatched', p, `主表地点归属 · ${lm?.canonicalName || key}`);
    }
  }
  for (const p of photos) {
    const m = getPhotoMeta(p.p);
    if (m && m.landmarks && m.landmarks.includes(key)) {
      if (m.confidence === 'medium') {
        pushTo(eventMatched, 'eventMatched', p, `活动标题/语境匹配 · ${lm?.canonicalName || key}`);
      } else {
        pushTo(nearby, 'nearby', p, `活动相关推测 · 与${lm?.canonicalName || key}相关（未逐张核图）`);
      }
    }
  }

  const all = [...verified, ...eventMatched, ...nearby];
  return {
    landmark: lm,
    all,
    tiers: { verified, eventMatched, nearby },
    hitMeta,
    eventGroups: groupPhotosByEvent([...verified, ...eventMatched]),
  };
}

export function getPhotosForUnifiedLandmark(photos, key) {
  return getLandmarkPhotosLayered(photos, key).all;
}

export function getPhoto3DTarget(photo) {
  if (!photo) return null;
  const m = getPhotoMeta(photo.p);
  if (m?.cam3d) return m.cam3d;
  const lmKey = m?.primaryLandmark || m?.landmarks?.[0] || photo.l;
  if (lmKey) {
    const lm = getUnifiedLandmarkByKey(lmKey);
    if (lm) {
      return {
        cam: lm.camera[0],
        tgt: lm.camera[1],
        era: lm.era === 'new' ? 'new' : 'old',
        exact: false,
        label: lm.canonicalName,
      };
    }
  }
  return null;
}

export function formatPhotoEvidenceNote(photo) {
  if (!photo) return '';
  const info = getPhotoDisplayInfo(photo);
  if (!info) return '';
  const parts = [info.timeBadge];
  if (info.timeDetail) parts.push(info.timeDetail);
  if (photo.c) parts.push(photo.c);
  if (info.cam3d?.exact && info.cam3d?.label) parts.push(`已核实拍摄点：${info.cam3d.label}`);
  else if (info.landmarkLabel) parts.push(`地标：${info.landmarkLabel}`);
  return parts.join(' · ');
}
