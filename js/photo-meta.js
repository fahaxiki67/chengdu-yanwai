// 成都盐外 · 照片补充元数据、中文自然语言智能检索、统一地标配置与 12 个经典回忆机位（v77 升级版）
// 严守：不改写原始 data.json，不进行人脸识别，不接触私人班级相册，不凭空推断个人身份与班级归属。

/**
 * 结构化三层概念词典：
 * - triggers: 触发该概念的查询词（精确匹配触发词）
 * - exact: 精确等价表达（直接计入准确命中）
 * - synonyms: 强同义词（计入准确命中，权重低于精确词）
 * - related: 相关推荐词（绝不混入准确结果，仅用于相关推荐区）
 * - excludeExact: 命中该正则的照片严禁进入该概念的准确结果
 * - excludeRelated: 命中该正则的照片严禁进入该概念的相关推荐
 * - relatedHint: 当准确结果为 0 时展示给用户的相关推荐说明
 */
export const SEARCH_CONCEPTS = [
  {
    id: 'boys_dorm',
    triggers: ['男宿', '男生宿舍', '男生公寓', '男寝', '男生寝室'],
    exact: ['男宿', '男生宿舍', '男生公寓', '男寝', '男生寝室'],
    synonyms: [],
    related: ['学生公寓', '宿舍内景', '宿舍洗漱', '宿舍', '寝室', '公寓'],
    excludeExact: /女生|女宿|女寝/,
    excludeRelated: /女生公寓|女生宿舍|女宿|女寝/,
    relatedHint: '现有公开老照片中暂无明确标注「男生宿舍 / 男生公寓」的条目，以下为学生公寓与宿舍相关影像供参考',
  },
  {
    id: 'girls_dorm',
    triggers: ['女宿', '女生宿舍', '女生公寓', '女寝', '女生寝室'],
    exact: ['女宿', '女生宿舍', '女生公寓', '女寝', '女生寝室'],
    synonyms: [],
    related: ['学生公寓', '宿舍内景', '宿舍洗漱', '宿舍', '寝室', '公寓'],
    excludeExact: /男生|男宿|男寝/,
    excludeRelated: /男生公寓|男生宿舍|男宿|男寝/,
    relatedHint: '以下为其他学生公寓与宿舍相关影像供参考',
  },
  {
    id: 'dorm_general',
    triggers: ['宿舍', '寝室', '公寓', '学生公寓', '宿管'],
    exact: ['宿舍', '寝室', '公寓', '学生公寓', '宿管'],
    synonyms: ['男生公寓', '女生公寓', '男生宿舍', '女生宿舍', '男宿', '女宿'],
    related: [],
  },
  {
    id: 'sleeper_path',
    triggers: ['枕木', '枕木小路', '鹅卵石', '鹅卵石枕木路', '枕木路', '鹅卵石小路'],
    exact: ['枕木', '枕木小路', '鹅卵石', '鹅卵石枕木路', 'sleeper_path'],
    synonyms: ['枕木小径', '鹅卵石小路'],
    related: ['白色栅栏', '跑道边长椅', '涂白树干'],
    excludeExact: /外教|足球|篮球|排球|课例|研讨|聘/,
    excludeRelated: /外教|足球|篮球|排球|课例|研讨|聘|联赛/,
    relatedHint: '以下为操场东侧与国际部周边长椅实拍供参考',
  },
  {
    id: 'old_pool',
    triggers: ['老泳池', '旧游泳池', '露天泳池', '游泳池', '泳池'],
    exact: ['老泳池', '旧游泳池', '露天泳池', '游泳池', '泳池'],
    synonyms: ['出发台', '浅水圆池'],
    related: ['蓝色拱廊', '爬山虎', '风雨走廊'],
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
    triggers: ['运动会', '田径运动会', '校运会', '秋季运动会', '春季运动会'],
    exact: ['运动会', '田径运动会', '秋季运动会', '春季运动会', '校运会'],
    synonyms: [],
    related: ['田径', '跑道', '接力', '跳远', '操场'],
    excludeExact: /早操|广播操|课间操|大课间/,
    relatedHint: '以下为操场与田径体育相关影像供参考',
  },
  {
    id: 'morning_exercise',
    triggers: ['跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '阳光体育', '健美操'],
    exact: ['跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '阳光体育', '健美操', '体操'],
    synonyms: [],
    related: ['运动会', '操场', '跑道'],
    relatedHint: '现有公开标题中较少直接标注「跑操/早操」，以下为操场与运动会相关影像供参考',
  },
  {
    id: 'campus_shop',
    triggers: ['小卖部', '校园商店', '校园超市'],
    exact: ['小卖部', '校园商店', '校园超市'],
    synonyms: ['冰棍', '零食'],
    related: ['后勤服务部', '北篮球场', '篮球场'],
    excludeExact: /食堂|食品安全|食堂大妈|心理疏导|教育超市/,
    excludeRelated: /食堂|食品安全|食堂大妈|心理疏导|教育超市/,
    relatedHint: '现有公开老照片中暂无明确标注「小卖部」的实拍，欢迎校友补图；以下为周边区域影像供参考',
  },
  {
    id: 'canteen',
    triggers: ['食堂', '餐厅', '一食堂', '二食堂', '学生食堂', '干饭'],
    exact: ['食堂', '餐厅', '一食堂', '二食堂', '学生食堂'],
    synonyms: ['就餐', '午餐', '美食节'],
    related: [],
  },
  {
    id: 'intl_dept',
    triggers: ['国际部', '体育室'],
    exact: ['国际部', '体育室'],
    synonyms: ['国际班', '国际理解', '国际化'],
    related: ['外教', '英语角', '枕木小路'],
  },
  {
    id: 'sunken_lib',
    triggers: ['下沉图书馆', '新图书馆'],
    exact: ['下沉图书馆', '新图书馆', 'ydjfs'],
    synonyms: ['sunken_lib'],
    related: ['图书馆', '阅览室'],
  },
  {
    id: 'old_lib',
    triggers: ['老图书馆', '行政楼'],
    exact: ['老图书馆', '行政楼', '蓝白格广场'],
    synonyms: ['关怀心灵', '乒乓球台'],
    related: ['图书馆', '阅览室'],
  },
  {
    id: 'library',
    triggers: ['图书馆', '阅览室', '书香'],
    exact: ['图书馆', '老图书馆', '下沉图书馆', '新图书馆', '阅览室'],
    synonyms: ['书香', '读书'],
    related: ['行政楼'],
  },
  {
    id: 'gate',
    triggers: ['校门', '老校门', '新校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '东南门'],
    exact: ['校门', '老校门', '新校门', '牌坊', '牌坊校门', '孔子广场', '孔子像', '东南门'],
    synonyms: ['红瓦门房', '76号', '樱花道'],
    related: ['林荫道', '梧桐大道'],
  },
  {
    id: 'avenue',
    triggers: ['林荫道', '梧桐大道', '梧桐道', '梧桐', '校园大道', '樱花道'],
    exact: ['林荫道', '梧桐大道', '梧桐道', '梧桐', '校园大道', '樱花道'],
    synonyms: ['涂白树干'],
    related: ['校门', '音乐厅'],
  },
  {
    id: 'kinder',
    triggers: ['幼儿园', '美乐', '美乐幼儿园'],
    exact: ['幼儿园', '美乐', '美乐幼儿园'],
    synonyms: ['彩色三角门'],
    related: ['附小', '小学部'],
  },
  {
    id: 'lab',
    triggers: ['实验楼', '实验室', '大实验楼', '小实验楼'],
    exact: ['实验楼', '实验室', '大实验楼', '小实验楼'],
    synonyms: ['实验', '创客'],
    related: ['小学部'],
  },
  {
    id: 'playground',
    triggers: ['操场', '田径场', '跑道'],
    exact: ['操场', '田径场', '跑道', '塑胶跑道'],
    synonyms: ['足球场', '运动会'],
    related: ['篮球场'],
  },
  {
    id: 'basketball',
    triggers: ['篮球场', '篮球', '北篮球场', '南篮球场'],
    exact: ['篮球场', '篮球', '北篮球场', '南篮球场'],
    synonyms: ['云帆杯'],
    related: ['操场'],
  },
  {
    id: 'football',
    triggers: ['足球场', '足球'],
    exact: ['足球场', '足球'],
    synonyms: ['绿茵'],
    related: ['操场'],
  },
  {
    id: 'hall',
    triggers: ['音乐厅', '天文台', '师魂亭'],
    exact: ['音乐厅', '天文台', '师魂亭', '弧形塔'],
    synonyms: ['艺术节'],
    related: ['梧桐大道'],
  },
  {
    id: 'blue_corridor',
    triggers: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎', '文化长廊'],
    exact: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '爬山虎', '文化长廊', 'blue_corridor'],
    synonyms: ['藤蔓', '七里香'],
    related: ['老泳池'],
  },
  {
    id: 'fountain',
    triggers: ['十字喷水池', '喷水池', '喷泉', '十字广场', '白球雕塑'],
    exact: ['十字喷水池', '喷水池', '喷泉', '十字广场', '白球雕塑'],
    synonyms: [],
    related: ['英语角'],
  },
  {
    id: 'junxun',
    triggers: ['军训', '军营'],
    exact: ['军训', '军营'],
    synonyms: ['国防教育'],
    related: ['开学'],
  },
];

// 兼容导出：按概念保留精确+同义词表（不再过度跨界合并）
export const SYNONYM_GROUPS = SEARCH_CONCEPTS.map((c) => [...new Set([...c.exact, ...c.synonyms])]);

const CONCEPT_BY_TRIGGER = new Map();
for (const c of SEARCH_CONCEPTS) {
  for (const t of c.triggers) {
    CONCEPT_BY_TRIGGER.set(t.toLowerCase(), c);
  }
}

// 正向最大匹配分词词表（优先长词，防止粘连中文词无法切开）
const SEGMENT_DICT = [...new Set([
  ...SEARCH_CONCEPTS.flatMap((c) => [...c.triggers, ...c.exact, ...c.synonyms]),
  '田径运动会', '秋季运动会', '春季运动会', '毕业典礼', '毕业合影', '毕业留念', '毕业晚会', '毕业照', '毕业季', '毕业',
  '男生宿舍', '男生公寓', '女生宿舍', '女生公寓', '学生公寓', '男宿', '女宿', '男寝', '女寝', '宿舍', '寝室', '公寓',
  '鹅卵石枕木路', '枕木小路', '鹅卵石', '枕木', '老泳池', '旧游泳池', '露天泳池', '游泳池', '泳池',
  '下沉图书馆', '老图书馆', '新图书馆', '图书馆', '阅览室',
  '蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '风雨走廊', '文化长廊', '爬山虎',
  '十字喷水池', '喷水池', '十字广场', '白球雕塑', '喷泉',
  '美乐幼儿园', '幼儿园', '美乐', '盐外附小', '小学部', '中学部', '国际部', '行政楼', '实验楼', '音乐厅',
  '一食堂', '二食堂', '学生食堂', '食堂', '小卖部', '校园商店', '校园超市',
  '梧桐大道', '梧桐道', '林荫道', '樱花道', '老校门', '新校门', '牌坊校门', '牌坊', '校门', '孔子广场', '孔子像',
  '北篮球场', '南篮球场', '篮球场', '足球场', '田径场', '操场', '跑道', '长椅',
  '运动会', '跑操', '早操', '课间操', '广播操', '广播体操', '大课间', '军训', '艺术节', '成人礼', '合唱', '晚会',
  '校庆', '开学', '春游', '秋游', '足球', '篮球', '排球', '外教', '英语角', '体育室', '退队', '一诊', '二诊',
  '初中', '高中', '小学', '附小', '初三', '高三', '六年级', '老师', '校长',
])].sort((a, b) => b.length - a.length);

export const UNIFIED_LANDMARKS = [
  {
    key: 'gate', name: '校门 · 孔子广场', era: 'both',
    desc: '早期红瓦门房影壁与三开间灰石牌坊、樱花道（昔日支持双态切换）',
    camera: [[24, 24, 154], [19, 5, 119]], walkPoint: [20, 115],
    cover: 'photos/landmarks/lm_002.webp',
    keywords: ['校门', '老校门', '牌坊', '孔子广场', '孔子像', '76号'],
    preferredPaths: ['photos/landmarks/lm_002.webp', 'photos/landmarks/lm_010.webp', 'photos/landmarks/lm_011.webp', 'photos/landmarks/lm_003.webp'],
  },
  {
    key: 'sleeper_path', name: '国际部枕木小路', era: 'both',
    desc: '操场东侧树荫下的连续白鹅卵石嵌深色枕木小径与跑道边长椅',
    camera: [[25.3, 3.4, -35.6], [26.0, 0.5, -18.5]], walkPoint: [25.6, -24.0],
    cover: 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp',
    keywords: ['枕木', '枕木小路', '鹅卵石', '国际部', '长椅', '白色栅栏'],
    preferredPaths: ['photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/4f/4f6450472b5b25ced9851b08cedd3d63.webp'],
  },
  {
    key: 'intl', name: '国际部 · 体育室', era: 'both',
    desc: '深灰坡顶双楼、蓝三角玻璃入口、防腐木围栏、褐顶体育室与周边小径',
    camera: [[6, 12, 8], [31, 4, 2]], walkPoint: [23.2, 4.0],
    cover: 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp',
    keywords: ['国际部', '体育室', '外教', '英语角', '枕木小路'],
    preferredPaths: ['photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp', 'photos/4f/4f6450472b5b25ced9851b08cedd3d63.webp', 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp'],
  },
  {
    key: 'pool', name: '露天老泳池', era: 'old',
    desc: '昔日六泳道露天泳池、浅蓝出发台、条纹遮阳篷与浅水圆池（2021年改建）',
    camera: [[5, 27, -2], [-31, 2, -21]], walkPoint: [-23.5, -24.0],
    cover: 'photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp',
    keywords: ['老泳池', '游泳池', '泳池', '出发台', '遮阳篷'],
    preferredPaths: ['photos/bf/bf7aafa8558cce6526e1d1f25319c35d.webp', 'photos/landmarks/lm_026.webp', 'photos/landmarks/lm_025.webp', 'photos/landmarks/lm_056.webp'],
  },
  {
    key: 'library', name: '下沉图书馆 · 老图书馆', era: 'both',
    desc: '行政楼老图书馆与 2021 年新建木格栅下沉式现代化图书馆',
    camera: [[-12, 14, -22], [-32, 3, -24]], walkPoint: [-22.5, -20.0],
    cover: 'photos/landmarks/lm_018.webp',
    keywords: ['图书馆', '下沉图书馆', '老图书馆', '阅览室', 'YDJFS'],
    preferredPaths: ['photos/landmarks/lm_018.webp', 'photos/landmarks/lm_027.webp', 'photos/landmarks/lm_016.webp', 'photos/landmarks/lm_021.webp'],
  },
  {
    key: 'playground', name: '300米田径场', era: 'both',
    desc: '运动会、足球赛、跑操、排球网、跑道边长椅与东北角跳远沙坑',
    camera: [[-48, 60, 70], [0, 1, 0]], walkPoint: [0, 12],
    cover: 'photos/landmarks/lm_040.webp',
    keywords: ['操场', '田径场', '跑道', '运动会', '跑操', '足球', '长椅'],
    preferredPaths: ['photos/landmarks/lm_040.webp', 'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp', 'photos/aa/aae3ff78d07cb6b3a4f4a172a90c3a8b.webp'],
  },
  {
    key: 'middle', name: '中学部 · 十字广场', era: 'both',
    desc: '中学部教学楼、红石八角白球喷水池、圆形英语角与高中青春记忆',
    camera: [[-1, 16, 20], [-1, 5, 52]], walkPoint: [-0.5, 43.0],
    cover: 'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp',
    keywords: ['中学部', '高中', '初中', '十字广场', '十字喷水池', '喷水池', '白球雕塑', '成人礼'],
    preferredPaths: ['photos/35/35256ea1bf4bfadee4cf132fe962882b.webp', 'photos/c2/c2d0ca128910092a141f60602a1df34d.webp', 'photos/landmarks/lm_012.webp', 'photos/landmarks/lm_013.webp'],
  },
  {
    key: 'admin', name: '行政楼 · 蓝白格广场', era: 'both',
    desc: '三层齐平玻璃外廊、蓝白格纹广场、乒乓球台与「关怀心灵」顶牌',
    camera: [[10, 14, 42], [36, 7, 42]], walkPoint: [21.5, 42.0],
    cover: 'photos/landmarks/lm_016.webp',
    keywords: ['行政楼', '老图书馆', '蓝白格广场', '乒乓球台'],
    preferredPaths: ['photos/landmarks/lm_016.webp', 'photos/c9/c9bd2dc8cbd37a18667edcd151898739.webp'],
  },
  {
    key: 'primary', name: '小学部教学楼', era: 'both',
    desc: '圆弧波浪青绿压顶、1F 悬空过道穿堂、蓝小操场与露天洗手台',
    camera: [[-6, 18, 22], [-29, 5, 16]], walkPoint: [-23.5, 17.5],
    cover: 'photos/landmarks/lm_014.webp',
    keywords: ['小学部', '小学生', '少先队', '红领巾'],
    preferredPaths: ['photos/landmarks/lm_014.webp'],
  },
  {
    key: 'lab', name: '双独栋实验楼', era: 'both',
    desc: '正方形小实验楼、工字形大实验楼与两楼间翠绿爬山虎拱顶隧道',
    camera: [[-20, 22, 34], [-44, 5, 28]], walkPoint: [-35.5, 24.0],
    cover: 'photos/78/783bc0e6c1a0570b54c696249039f982.webp',
    keywords: ['实验楼', '实验室', '爬山虎隧道', '创客'],
    preferredPaths: [],
  },
  {
    key: 'blue_corridor', name: '蓝色拱廊 · 风雨走廊', era: 'both',
    desc: '昔日老泳池爬山虎双排蓝柱风雨长廊与今日蓝色文化拱廊',
    camera: [[-39.5, 2.15, -41.0], [-39.5, 2.15, -16.0]], walkPoint: [-39.5, -38.0],
    cover: 'photos/landmarks/lm_056.webp',
    keywords: ['蓝色拱廊', '蓝色长廊', '蓝拱廊', '蓝长廊', '爬山虎', '风雨走廊', '文化长廊'],
    preferredPaths: ['photos/landmarks/lm_056.webp', 'photos/landmarks/lm_026.webp'],
  },
  {
    key: 'dorm', name: '女生公寓 · 男生公寓', era: 'both',
    desc: 'L 形女生公寓与弯月水池廊、北区洁白十字花瓣男生公寓与寄宿日常',
    camera: [[-5, 24, 90], [36, 9, 76]], walkPoint: [24.0, 72.0],
    cover: 'photos/landmarks/lm_036.webp',
    keywords: ['宿舍', '寝室', '公寓', '女生公寓', '男生公寓', '女宿', '男宿'],
    preferredPaths: ['photos/landmarks/lm_036.webp', 'photos/landmarks/lm_035.webp', 'photos/landmarks/lm_038.webp'],
  },
  {
    key: 'canteen', name: '一食堂 · 二食堂', era: 'both',
    desc: '北区干饭大道旁橙檐一食堂与二食堂（含课间与午饭人流记忆）',
    camera: [[5, 21, -38], [-17, 5, -69]], walkPoint: [-25.2, -64.0],
    cover: 'photos/landmarks/lm_019.webp',
    keywords: ['食堂', '一食堂', '二食堂', '餐厅', '干饭', '午餐'],
    preferredPaths: ['photos/landmarks/lm_019.webp', 'photos/landmarks/lm_020.webp'],
  },
  {
    key: 'north_court', name: '北区篮球场 · 小卖部', era: 'both',
    desc: '矮绿篱围合的四片篮球场与北走廊旁朝向男生宿舍的校园小卖部',
    camera: [[22, 22, -32], [-6, 3, -50]], walkPoint: [-27.0, -55.0],
    cover: 'photos/landmarks/lm_047.webp',
    keywords: ['篮球场', '小卖部', '北篮球场', '零食', '冰棍'],
    preferredPaths: ['photos/landmarks/lm_047.webp'],
  },
  {
    key: 'kinder', name: '美乐幼儿园 · 盐外附小', era: 'old',
    desc: '昔日彩色马赛克三角玻璃门厅的美乐幼儿园与后院小游乐场',
    camera: [[6, 7.5, -48], [6, 3.8, -65]], walkPoint: [6.0, -57.5],
    cover: 'photos/landmarks/lm_015.webp',
    keywords: ['美乐幼儿园', '美乐', '幼儿园', '彩色三角门', '附小'],
    preferredPaths: ['photos/landmarks/lm_015.webp'],
  },
  {
    key: 'hall', name: '音乐厅 · 梧桐林荫道', era: 'both',
    desc: '白色圆球天文顶与弧形玻璃塔音乐厅、梧桐大道展板与师魂亭',
    camera: [[23.0, 9.0, 121.0], [3.0, 6.0, 112.0]], walkPoint: [17.5, 86.0],
    cover: 'photos/landmarks/lm_030.webp',
    keywords: ['音乐厅', '艺术节', '梧桐大道', '梧桐道', '林荫道', '师魂亭', '天文台'],
    preferredPaths: ['photos/landmarks/lm_030.webp', 'photos/landmarks/lm_054.webp', 'photos/landmarks/lm_061.webp'],
  },
];

export function getUnifiedLandmarkCover(lm, fallbackList = []) {
  if (lm && typeof lm.cover === 'string' && lm.cover.trim()) return lm.cover.trim();
  return fallbackList?.[0]?.p || '';
}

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

export async function loadPhotoMeta(url = 'photo-meta.json?v=83') {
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
  // 如果是纯英文或数字，直接返回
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

/**
 * 解析中文自然语言搜索词，精准区分：
 * - 年份（years）：2019 / 2019年 / 2019运动会 / 运动会2019年
 * - 届别（cohorts）：2019届 / 初2019届 / 2019届初中 / 高2019届 / 2019届高中
 * - 入学年级（grades）：2019级 / 初2019级 / 2019级军训
 * - 剩余关键词（keywords）
 */
export function parseSearchQuery(rawQuery) {
  const raw = String(rawQuery || '').trim();
  const normalized = normalizeQueryText(raw);
  let rest = normalized;

  const cohorts = [];
  const grades = [];
  const years = [];

  // 1) 提取届别：初2019届 / 2019届初中 / 2019届 / 附小2019届
  rest = rest.replace(/(初|高|附小|小学)?\s*(20\d{2})\s*届\s*(初中|高中|附小|小学)?/g, (_, pre, yr, post) => {
    const y = Number(yr);
    const stage = normalizeStage(pre || post);
    cohorts.push({ year: y, stage });
    return ' ';
  });

  // 2) 提取入学年级：初2019级 / 2019级军训 / 2019级高中
  rest = rest.replace(/(初|高|附小|小学)?\s*(20\d{2})\s*级\s*(初中|高中|附小|小学)?/g, (_, pre, yr, post) => {
    const y = Number(yr);
    const stage = normalizeStage(pre || post);
    grades.push({ year: y, stage });
    return ' ';
  });

  // 3) 提取明确年份：2019年 / 2019（兼容不加空格如 2019运动会 / 运动会2019 / 2019年运动会）
  rest = rest.replace(/(20\d{2})\s*年?/g, (_, yr) => {
    const y = Number(yr);
    if (y >= 2002 && y <= 2030 && !years.includes(y)) years.push(y);
    return ' ';
  });

  // 4) 切分剩余词元
  const rawPieces = rest.split(/\s+/).filter(Boolean);
  let keywords = [];
  for (const p of rawPieces) {
    const segs = segmentChinesePiece(p);
    for (const seg of segs) {
      if (!seg) continue;
      // 如果前面有未指定学段的届别/年级，且词元正好是学段词，则合并到届别/年级条件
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

  const chips = [];
  for (const y of years) chips.push(`年份：${y}年`);
  for (const c of cohorts) chips.push(`届别：${c.year}届${c.stage ? `（${stageLabel(c.stage)}）` : ''}`);
  for (const g of grades) chips.push(`入学年级：${g.year}级${g.stage ? `（${stageLabel(g.stage)}）` : ''}`);
  for (const k of keywords) chips.push(`关键词：${k}`);

  return { raw, normalized, years, cohorts, grades, keywords, chips };
}

/** 兼容导出：只扩展精确词与强同义词，绝不跨界混入不相关词 */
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
  if (p.y === y) return true;
  if (p.d && String(p.d).startsWith(String(y))) return true;
  if (m && m.captureYear && String(m.captureYear).includes(String(y))) return true;
  return false;
}

function buildHaystacks(p, m) {
  const title = String(p.t || '');
  const titleLow = title.toLowerCase();
  const catLow = String(p.c || '').toLowerCase();
  const dateLow = String(p.d || '').toLowerCase();
  const locLow = String(p.l || '').toLowerCase();
  const metaKws = (m?.keywords || []).map((x) => String(x).toLowerCase());
  const metaLms = (m?.landmarks || []).map((x) => String(x).toLowerCase());
  const metaAll = `${metaKws.join(' ')} ${metaLms.join(' ')}`;
  const fullLow = `${titleLow} ${catLow} ${dateLow} ${locLow} ${metaAll}`;
  return { title, titleLow, catLow, dateLow, locLow, metaKws, metaLms, metaAll, fullLow };
}

/**
 * 评估单个关键词在单张照片上的命中层级：
 * 返回 { level: 'title_exact' | 'meta_exact' | 'cat_exact' | 'synonym' | 'none', score: number }
 */
function scoreKeywordOnPhoto(tk, hay, m) {
  const low = tk.toLowerCase();
  const concept = getConceptForToken(low);

  if (concept?.excludeExact && concept.excludeExact.test(hay.title)) {
    return { level: 'none', score: 0 };
  }
  if (concept?.excludeExact && hay.metaKws.some((k) => concept.excludeExact.test(k))) {
    return { level: 'none', score: 0 };
  }

  const exactTerms = concept ? concept.exact.map((x) => x.toLowerCase()) : [low];
  const synTerms = concept ? concept.synonyms.map((x) => x.toLowerCase()) : [];

  // 1) 标题直接完整命中
  if (hay.titleLow.includes(low)) {
    return { level: 'title_exact', score: 120 };
  }
  if (exactTerms.some((term) => hay.titleLow.includes(term))) {
    return { level: 'title_exact', score: 110 };
  }

  // 2) 人工核实元数据精确关键词/地标命中
  const metaHitExact = exactTerms.some((term) => hay.metaKws.includes(term) || hay.metaLms.includes(term));
  if (metaHitExact) {
    const confBonus = m?.confidence === 'high' ? 40 : (m?.confidence === 'medium' ? 18 : 0);
    return { level: 'meta_exact', score: 85 + confBonus };
  }

  // 3) 分类/地标字段精确命中（对「毕业」「运动会」等特殊词避免被宽泛分类误捞）
  const disallowBroadCat = concept && (concept.id === 'grad_photo' || concept.id === 'graduation' || concept.id === 'sports_meet' || concept.id === 'boys_dorm' || concept.id === 'girls_dorm' || concept.id === 'campus_shop' || concept.id === 'sleeper_path' || concept.id === 'old_pool');
  if (!disallowBroadCat && exactTerms.some((term) => hay.catLow.includes(term) || hay.locLow === term)) {
    return { level: 'cat_exact', score: 65 };
  }

  // 4) 精确同义词命中（标题或元数据）
  if (synTerms.length) {
    if (synTerms.some((term) => hay.titleLow.includes(term))) {
      return { level: 'synonym', score: 48 };
    }
    if (synTerms.some((term) => hay.metaKws.includes(term) || hay.metaLms.includes(term))) {
      const confBonus = m?.confidence === 'high' ? 16 : 0;
      return { level: 'synonym', score: 42 + confBonus };
    }
  }

  return { level: 'none', score: 0 };
}

/** 将照片数组按活动聚合（保留原排序下各活动首次出现次序） */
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

export function searchPhotosSmart(photos, rawQuery) {
  const parsed = parseSearchQuery(rawQuery);
  if (!parsed.normalized) {
    return { list: [], exact: [], related: [], relatedReason: '', parsed, suggestions: [], altYears: [], eventGroups: [] };
  }

  const { years, cohorts, grades, keywords } = parsed;
  const fullNormLow = parsed.normalized.toLowerCase();

  const exactScored = [];
  const exactPaths = new Set();

  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    const m = metaMap.get(p.p);
    const hay = buildHaystacks(p, m);

    // 1) 年份硬过滤（用户明确给出年份，绝不混入其他年份）
    if (years.length && !years.some((y) => matchPhotoYear(p, m, y))) continue;

    // 2) 届别硬过滤（匹配标题明确标注的届别，不机械锁死当年）
    if (cohorts.length && !cohorts.every((c) => matchCohortExact(hay.title, c))) continue;

    // 3) 入学年级硬过滤
    if (grades.length && !grades.every((g) => matchGradeExact(hay.title, g))) continue;

    // 4) 关键词匹配与分级打分
    let kwScore = 0;
    let allTitle = keywords.length > 0;
    let anyMetaVerified = false;
    let anySynonymOnly = false;
    let ok = true;

    for (const tk of keywords) {
      const r = scoreKeywordOnPhoto(tk, hay, m);
      if (r.level === 'none') { ok = false; break; }
      kwScore += r.score;
      if (r.level !== 'title_exact') allTitle = false;
      if (r.level === 'meta_exact' && (m?.confidence === 'high' || m?.confidence === 'medium')) anyMetaVerified = true;
      if (r.level === 'synonym') anySynonymOnly = true;
    }
    if (!ok) continue;

    // 分层优先级：
    // Tier 1 (1000+): 标题完整命中查询或所有关键词全中标题
    // Tier 2 (700+):  明确人工核实的地标及关键词命中
    // Tier 3 (500+):  年份/届别/年级 + 关键词组合命中
    // Tier 4 (300+):  准确同义词命中
    let tierScore = 0;
    if (hay.titleLow.includes(fullNormLow)) {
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

    // 同 tier 内微调：年份+关键词组合微加分；高置信度仅作同层细排不越层压标题
    let fine = kwScore;
    if (years.length && keywords.length) fine += 30;
    if (cohorts.length) fine += 40;
    if (grades.length) fine += 40;
    if (m?.confidence === 'high' && anyMetaVerified) fine += 25;
    // 较清晰或含完整日期的活动靠前微调
    const dateTie = p.d || '';

    exactScored.push({ p, score: tierScore + fine, dateTie });
    exactPaths.add(p.p);
  }

  exactScored.sort((a, b) => (b.score - a.score) || b.dateTie.localeCompare(a.dateTie));
  const exact = exactScored.map((x) => x.p);

  // ---------- 相关推荐区（严格独立，绝不混入 exact） ----------
  const relatedScored = [];
  const relatedPaths = new Set();
  const relatedReasons = [];

  const pushRelated = (p, score) => {
    if (!p || exactPaths.has(p.p) || relatedPaths.has(p.p)) return;
    relatedPaths.add(p.p);
    relatedScored.push({ p, score, dateTie: p.d || '' });
  };

  // 情况 A：概念自带相关推荐词（如「男宿」→ 学生公寓/宿舍内景、「毕业照」→ 毕业典礼/毕业季）
  // 注意：若查询已明确指定届别或入学年级，则由情况 B/C 专属处理，不混入其他年份的通用相关词
  if (keywords.length && exact.length < 12 && !cohorts.length && !grades.length) {
    const concepts = keywords.map((k) => getConceptForToken(k)).filter(Boolean);
    const hasRelatedDefs = concepts.some((c) => c.related && c.related.length);
    if (hasRelatedDefs) {
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const m = metaMap.get(p.p);
        if (years.length && !years.some((y) => matchPhotoYear(p, m, y))) continue;
        const hay = buildHaystacks(p, m);
        let matched = false;
        let blocked = false;
        for (const c of concepts) {
          if (c.excludeRelated && (c.excludeRelated.test(hay.title) || hay.metaKws.some((k) => c.excludeRelated.test(k)))) {
            blocked = true; break;
          }
          if (c.related && c.related.some((rt) => {
            const rl = rt.toLowerCase();
            return hay.titleLow.includes(rl) || hay.metaKws.includes(rl) || hay.metaLms.includes(rl);
          })) {
            matched = true;
          }
        }
        if (matched && !blocked) {
          const boost = m?.confidence === 'high' ? 20 : 0;
          pushRelated(p, 200 + boost);
        }
      }
      for (const c of concepts) {
        if (c.relatedHint && !relatedReasons.includes(c.relatedHint)) relatedReasons.push(c.relatedHint);
      }
    }
  }

  // 情况 B：查了「2019届毕业」或「2019届」等届别，提供对应年份相关活动与该届其他活动作为明确标注的推荐
  if (cohorts.length && exact.length < 6) {
    const c0 = cohorts[0];
    if (keywords.length) {
      // ① 同年份 + 匹配关键词（例如 2019 年毕业典礼「骊歌响起，毕业不散」）
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const m = metaMap.get(p.p);
        if (!matchPhotoYear(p, m, c0.year)) continue;
        const hay = buildHaystacks(p, m);
        if (keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
          pushRelated(p, 260);
        }
      }
      // ② 明确标注该届别的其他校园活动（不限制年份）
      for (const p of photos) {
        if (exactPaths.has(p.p)) continue;
        const hay = buildHaystacks(p, metaMap.get(p.p));
        if (matchCohortExact(hay.title, c0)) {
          pushRelated(p, 220);
        }
      }
      relatedReasons.push(`标题同时注明「${c0.year}届」与「${keywords.join(' ')}」的记录较少，以下为 ${c0.year} 年相关活动及明确标注 ${c0.year} 届的影像供参考`);
    }
  }

  // 情况 C：查了「2019级 + 关键词」但准确结果不足
  if (grades.length && keywords.length && exact.length === 0) {
    const g0 = grades[0];
    for (const p of photos) {
      const m = metaMap.get(p.p);
      const hay = buildHaystacks(p, m);
      if (matchGradeExact(hay.title, g0)) pushRelated(p, 220);
      else if (matchPhotoYear(p, m, g0.year) && keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
        pushRelated(p, 200);
      }
    }
    relatedReasons.push(`以下为 ${g0.year} 级及 ${g0.year} 年相关影像供参考`);
  }

  // 情况 D：查了明确年份 + 关键词，但该年份为 0 张 → 推荐其他年份同关键词 + 生成 altYears 按钮
  const altYearsMap = new Map();
  if (years.length && keywords.length) {
    for (const p of photos) {
      if (p.f || !p.y || years.includes(p.y)) continue;
      const m = metaMap.get(p.p);
      const hay = buildHaystacks(p, m);
      if (keywords.every((tk) => scoreKeywordOnPhoto(tk, hay, m).level !== 'none')) {
        altYearsMap.set(p.y, (altYearsMap.get(p.y) || 0) + 1);
        if (exact.length === 0) pushRelated(p, 150);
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

  // 相近地标推荐
  const suggestions = [];
  const allTermsForSug = [...keywords, ...(parsed.normalized ? [parsed.normalized] : [])];
  for (const lm of UNIFIED_LANDMARKS) {
    if (allTermsForSug.some((tk) => {
      const low = tk.toLowerCase();
      if (low.length < 2) return false;
      return lm.name.toLowerCase().includes(low) || lm.keywords.some((k) => {
        const kl = k.toLowerCase();
        return kl === low || kl.includes(low) || low.includes(kl);
      });
    })) {
      suggestions.push(lm);
    }
  }

  const eventGroups = groupPhotosByEvent(exact);

  return {
    list: exact,
    exact,
    related,
    relatedReason: relatedReasons[0] || (related.length ? '以下为相近主题或相关年份的推荐照片，非精确匹配' : ''),
    parsed,
    suggestions,
    altYears,
    eventGroups,
  };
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
