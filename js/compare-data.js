// 成都盐外 · 时光影集 v82 真实照片与 3D 校园同机位今昔穿越对照数据表
// 所有拟用真实照片均经逐张原图核查，严禁拉伸变形照片、镜像招牌或用 AI/3D 图冒充真实历史照。
// 分级口径：
//   A 级（同机位对照）：视角、参照点与透视足够接近，至少记录 3 个固定建筑/场地参照点，允许左右滑杆叠加对比；
//   B 级（同地点不同角度）：左右并排/切换对比，页面明标「同地点，不同拍摄角度」，严禁强行滑杆叠加；
//   C 级（资料尚待补充）：单侧或双侧缺可靠实拍，提供昔日 3D ↔ 今日 3D 对照并明标「3D 校园还原」，挂补图入口。

export const COMPARE_SOURCE_LABELS = Object.freeze({
  oldphoto: '昔日实拍',
  old3d: '昔日 3D',
  new3d: '今日 3D',
  newphoto: '今日实拍',
});

export const COMPARE_VALID_SOURCES = Object.freeze(['oldphoto', 'old3d', 'new3d', 'newphoto']);

/**
 * 12 处重点地标对照数据表（按第一/二/三优先级排序）
 * 注：camOld / camNew 均为 3D 校园世界坐标系（与 CLASSIC_MEMORIES / UNIFIED_LANDMARKS 完全一致），
 *     walkSpot 用于「走到这里」安全漫步落点（校园局部坐标，走 clampWalkGoal 安全落位）。
 */
export const COMPARE_LANDMARKS = [
  {
    id: 'pool-library',
    name: '老露天游泳池 ↔ 下沉图书馆',
    shortName: '老泳池 ↔ 下沉馆',
    priority: 1,
    priorityLabel: '第一优先',
    grade: 'A',
    defaultLeft: 'old3d',
    defaultRight: 'new3d',
    placeKey: 'pool',
    altPlaceKey: 'library',
    walkSpot: { x: -21.2, z: -10.5, yaw: -2.51, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_026.webp',
      altSrc: 'photos/landmarks/lm_025.webp',
      year: '2020年前（2022-04-08 校友回忆转引）',
      yearBasis: '站内 data.json 标注「旧游泳池与周边 · 校友回忆」，原露天六泳道泳池于 2021 年春改建为下沉图书馆',
      caption: '昔日露天六泳道老泳池、不锈钢扶梯、出发台与爬山虎白花蓝拱廊',
      aspect: 1080 / 810,
      camMatch: { pos: [-20.5, 4.4, -10.2], tgt: [-35.5, 2.2, -23.5], fov: 46, era: 'old', gate: 'old', simMin: 940, weather: 'sunny' },
    },
    newPhoto: {
      src: 'photos/landmarks/lm_018.webp',
      year: '2022年5月',
      yearBasis: '站内 data.json 2022-05-13 实拍原图（含木格栅二层立面、绿植校训墙与 YDJFS 立体字）',
      caption: '今日下沉式图书馆正立面、木格栅外廊、6 级下沉阶梯与绿植校训墙',
      aspect: 1080 / 810,
      camMatch: { pos: [-16.2, 3.2, -23.2], tgt: [-34.5, 3.0, -23.2], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    },
    // 昔日 3D ↔ 今日 3D 严格锁死同一固定机位（无人物弹幕干扰，全视角对照同一地块变迁）
    camOld: { pos: [-10.4, 19.8, -5.2], tgt: [-33.6, 1.4, -20.8], fov: 46, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [-10.4, 19.8, -5.2], tgt: [-33.6, 1.4, -20.8], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    fallback3dOld: 'photos/landmarks/compare_pool_3d_old.webp',
    fallback3dNew: 'photos/landmarks/compare_lib_3d_new.webp',
    anchors: [
      '西侧蓝色双柱长廊走向与小学部北翼轮廓线',
      '北侧通行道路及后勤/原小卖部建筑边界',
      '东侧西林荫道直道路缘石与行道树冠',
      '广场地坪标高与操场旗杆相对方位',
      '南侧通往小学部蓝小操场的连接通道',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'A',
      'newphoto|new3d': 'A',
      'oldphoto|newphoto': 'B',
      'oldphoto|new3d': 'B',
      'old3d|newphoto': 'B',
    },
    missingNote: '老泳池实拍（lm_026）为池岸斜望蓝拱廊机位，下沉图书馆实拍（lm_018）为东侧平视正立面机位，二者属同地点不同拍摄角度（B 级并排）；双 3D 对照及实拍↔对应年代 3D 均为严格同机位（A 级滑杆）。欢迎校友补充与下沉馆正立面完全同站位的老泳池原照。',
    description: '2021 年春，陪伴几代盐外人的露天六泳道老泳池原址焕新为下沉式现代化图书馆。固定同一高台机位，可一滑见证水面与书香的时空重叠。',
  },
  {
    id: 'gate',
    name: '红瓦老校门 ↔ 牌坊校门',
    shortName: '老校门 ↔ 牌坊校门',
    priority: 1,
    priorityLabel: '第一优先',
    grade: 'A',
    defaultLeft: 'old3d',
    defaultRight: 'new3d',
    placeKey: 'gate',
    walkSpot: { x: 20.0, z: 115.0, yaw: 0.22, era: 'old' },
    supportsGateDecouple: true,
    oldPhoto: {
      src: 'photos/landmarks/lm_010.webp',
      year: '2002—2003年',
      yearBasis: '校刊《校园简讯》老照扫描件（data.json 标注 2002-2003），红瓦双门房与棕褐影壁清晰可辨',
      caption: '2002 年建校初期的红瓦门房老校门、棕褐影壁与中轴旗杆',
      aspect: 1080 / 562,
      camMatch: { pos: [24.2, 4.6, 148.5], tgt: [18.4, 4.0, 114.0], fov: 46, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    },
    newPhoto: {
      src: 'photos/landmarks/lm_002.webp',
      altSrc: 'photos/landmarks/lm_004.webp',
      year: '2019年4月',
      yearBasis: '站内 data.json 2019-04-17 正面樱花夹道三开间灰石牌坊实拍',
      caption: '三开间灰石牌坊校门、红石书卷雕塑、孔子像与樱花夹道广场',
      aspect: 550 / 366,
      camMatch: { pos: [24.6, 4.2, 146.5], tgt: [18.8, 4.2, 115.0], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    },
    camOld: { pos: [24.6, 4.4, 147.5], tgt: [18.6, 4.2, 114.5], fov: 46, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [24.6, 4.4, 147.5], tgt: [18.6, 4.2, 114.5], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    multiViewsLabel: '校门多机位：',
    multiViews: [
      {
        id: 'front',
        label: '正面广场',
        camOld: { pos: [24.6, 4.4, 147.5], tgt: [18.6, 4.2, 114.5], fov: 46, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [24.6, 4.4, 147.5], tgt: [18.6, 4.2, 114.5], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
      {
        id: 'outside-in',
        label: '校外向内',
        camOld: { pos: [28.4, 3.0, 155.8], tgt: [17.8, 3.8, 108.0], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [28.4, 3.0, 155.8], tgt: [17.8, 3.8, 108.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
      {
        id: 'inside-out',
        label: '校内向外',
        camOld: { pos: [17.6, 3.2, 99.5], tgt: [22.2, 3.8, 134.0], fov: 48, era: 'old', gate: 'old', simMin: 1005, weather: 'sunny' },
        camNew: { pos: [17.6, 3.2, 99.5], tgt: [22.2, 3.8, 134.0], fov: 48, era: 'new', gate: 'arch', simMin: 1005, weather: 'sunny' },
      },
    ],
    anchors: [
      '机场路土桥段 76 号校门入口中轴线（偏角 0.22 rad）',
      '正北后方教学楼与宿舍楼群远景天际线',
      '西侧音乐厅建筑体块与球顶方位',
      '入口广场东西两侧围墙与道路边界',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'A',
      'newphoto|new3d': 'A',
      'oldphoto|newphoto': 'B',
      'oldphoto|new3d': 'B',
      'old3d|newphoto': 'B',
    },
    missingNote: '2002 年老校门实拍（lm_010）为校刊横幅扫描件，与 2019 年牌坊实拍（lm_002）画幅比例与焦段存在差异，双实拍采用 B 级并排展示以免拉伸失真；支持切换「正面广场 / 校外向内 / 校内向外」3 组 3D 同机位，并完整保留校门与年代解耦（可切换 2015—2020 昔日老泳池＋牌坊校门共存态）。',
    description: '从 2002 年的红瓦双门房与棕褐影壁，到后来的三开间灰石牌坊与孔子像樱花广场，机场路土桥段 76 号见证了一代代新生的第一张合影。',
  },
  {
    id: 'sycamore',
    name: '梧桐林荫大道',
    shortName: '梧桐大道',
    priority: 2,
    priorityLabel: '第二优先',
    grade: 'A',
    defaultLeft: 'oldphoto',
    defaultRight: 'newphoto',
    placeKey: 'hall',
    walkSpot: { x: 17.5, z: 96.0, yaw: Math.PI, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_054.webp',
      year: '2015年4月',
      yearBasis: '照片右下角相机时间戳 16/04/2015 及 data.json 记录（由南向北拍摄）',
      caption: '2015 年春日静谧的梧桐林荫道，左侧铁艺围墙、右侧展板与宿舍楼',
      aspect: 600 / 450,
    },
    newPhoto: {
      src: 'photos/landmarks/lm_058.webp',
      altSrc: 'photos/landmarks/lm_061.webp',
      year: '2022年3月',
      yearBasis: '站内 data.json 2022-03-17 同向由南向北实拍原图（核对避开了反向拍摄的 lm_060）',
      caption: '2022 年枝繁叶茂的梧桐大道，左侧同排铁艺围墙与涂白梧桐树干',
      aspect: 1080 / 810,
    },
    camOld: { pos: [17.5, 2.5, 96.0], tgt: [17.5, 2.6, 56.0], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [17.5, 2.5, 96.0], tgt: [17.5, 2.6, 56.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '道路左侧砖柱铁艺围墙的连续透视线',
      '大道两侧对称排列的涂白梧桐树干',
      '中央沥青主干道双侧路缘石与远端消失点',
      '右侧宣传展板与宿舍区建筑立面边线',
    ],
    pairGrades: {
      'oldphoto|newphoto': 'A',
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'A',
      'newphoto|new3d': 'A',
      'oldphoto|new3d': 'A',
      'old3d|newphoto': 'A',
    },
    missingNote: '2015 年与 2022 年两张实拍均为 4:3 画幅且严格同向由南望北，四组画面组合均达 A 级同机位标准。',
    description: '从校门步入校园的主动脉：左侧连贯铁艺围墙、两侧涂白法国梧桐与头顶斑驳树影，周五拖箱回家与周日返校都会经过这里。',
  },
  {
    id: 'blue-corridor',
    name: '蓝色长廊',
    shortName: '蓝色长廊',
    priority: 2,
    priorityLabel: '第二优先',
    grade: 'B',
    defaultLeft: 'oldphoto',
    defaultRight: 'old3d',
    placeKey: 'blue_corridor',
    walkSpot: { x: -39.5, z: -38.0, yaw: 0, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_056.webp',
      year: '2019年4月',
      yearBasis: '站内 data.json 2019-04-17 蓝色拱廊内部实拍（左拱门爬山虎＋银白栏杆＋单排吊灯）',
      caption: '2019 年昔日蓝色圆拱风雨长廊内景，左侧栏杆外绿意垂帘',
      aspect: 550 / 366,
    },
    newPhoto: null,
    // v88 校准：沿通道由北向南反向取景，让栏杆回到左侧、看清池边与走廊关系（暂用 B 级并排对照）
    camOld: { pos: [-39.5, 2.15, -41.0], tgt: [-39.5, 2.15, -16.0], fov: 62, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [-39.5, 2.15, -41.0], tgt: [-39.5, 2.15, -16.0], fov: 62, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '连续半圆蓝色拱门列阵透视消失点',
      '走廊左侧踢脚矮墙与银白竖向细栏杆',
      '顶部蓝色横梁、单排吊灯轴线与池岸关系',
    ],
    pairGrades: {
      'oldphoto|old3d': 'B',
      'old3d|new3d': 'A',
      'oldphoto|new3d': 'B',
      'oldphoto|newphoto': 'C',
      'newphoto|new3d': 'C',
      'old3d|newphoto': 'C',
    },
    missingNote: '已校准蓝色长廊沿廊反向候选机位（栏杆位于左侧、避开立柱压视线），因尚未满足实拍逐点叠加精度，实拍与 3D 暂采用 B 级原比例并排对照；双 3D 为同机位 A 级滑杆。暂缺 2021 年后今日文化长廊同角度内景实拍。',
    description: '昔日紧邻老泳池的蓝柱圆拱爬山虎风雨廊，晴天遮荫、雨天躲雨，也是下课通往小卖部与食堂的必经之路。',
  },
  {
    id: 'fountain',
    name: '中学部十字喷水池',
    shortName: '十字喷水池',
    priority: 2,
    priorityLabel: '第二优先',
    grade: 'A',
    defaultLeft: 'oldphoto',
    defaultRight: 'old3d',
    placeKey: 'middle',
    walkSpot: { x: -0.5, z: 38.0, yaw: Math.PI, era: 'old' },
    oldPhoto: {
      src: 'photos/35/35256ea1bf4bfadee4cf132fe962882b.webp',
      year: '2016年前后（校内俯拍实证）',
      yearBasis: '站内 data.json 与 photo-meta.json 核实校园俯拍原图，清晰可见红石两层八角基座白球雕塑、圆形水池、英语角与 300m 操场中轴',
      caption: '从中学部高层中轴俯瞰红石八角白球喷水池、右侧英语角与 300 米操场',
      aspect: 720 / 540,
    },
    newPhoto: null,
    // v88 校准：俯拍略向下压以完整纳入喷水池池沿，并增设北向南反向机位对齐白球、八角红石台与中学部入口
    camOld: { pos: [-0.5, 11.4, 48.2], tgt: [-0.5, 0.8, 21.0], fov: 54, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [-0.5, 11.4, 48.2], tgt: [-0.5, 0.8, 21.0], fov: 54, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    multiViewsLabel: '喷水池多机位：',
    multiViews: [
      {
        id: 'front',
        label: '高层俯拍（含池沿与中轴）',
        camOld: { pos: [-0.5, 11.4, 48.2], tgt: [-0.5, 0.8, 21.0], fov: 54, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [-0.5, 11.4, 48.2], tgt: [-0.5, 0.8, 21.0], fov: 54, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
      {
        id: 'reverse',
        label: '反向视角（白球对中学部）',
        camOld: { pos: [-0.5, 4.5, 27.0], tgt: [-0.5, 4.0, 42.0], fov: 54, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [-0.5, 4.5, 27.0], tgt: [-0.5, 4.0, 42.0], fov: 54, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
    ],
    anchors: [
      '中央红石两层八角基座与顶部白色圆球雕塑',
      '正圆形水池外沿与四向十字碎石步道',
      '右侧半圆形英语角白石坐台弧线',
      '正北方 300m 操场南球门与中轴跑道线',
    ],
    pairGrades: {
      'oldphoto|old3d': 'A',
      'old3d|new3d': 'A',
      'oldphoto|new3d': 'A',
      'oldphoto|newphoto': 'C',
      'newphoto|new3d': 'C',
      'old3d|newphoto': 'C',
    },
    missingNote: '站内已有中学部高层俯拍十字喷水池与操场中轴的珍贵同机位实拍，暂缺 2022 年后同角度新照，欢迎校友在中学部北走廊补拍对照。',
    description: '中学部教学楼北门正对的十字广场中轴地标：红石八角白球喷水池与东侧半圆英语角，正北三点一线直望操场球门。',
  },
  {
    id: 'track',
    name: '300 米田径场',
    shortName: '300米田径场',
    priority: 2,
    priorityLabel: '第二优先',
    grade: 'A',
    defaultLeft: 'old3d',
    defaultRight: 'new3d',
    placeKey: 'playground',
    walkSpot: { x: 10.5, z: 18.0, yaw: -2.4, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_040.webp',
      year: '2021年10月',
      yearBasis: '站内 data.json 2021-10-14 东南角跑道道次号与主席台实拍',
      caption: '东南直道 1–6 道次号、绿茵足球场、西侧主席台与旗杆',
      aspect: 1080 / 664,
      camMatch: { pos: [13.2, 2.0, 21.5], tgt: [-10.5, 2.6, -4.5], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    },
    newPhoto: {
      src: 'photos/landmarks/lm_044.webp',
      year: '2022年3月',
      yearBasis: '站内 data.json 2022-03-24 足球场草坪望向南侧中学部教学楼实拍',
      caption: '足球场草坪与南侧青白横线四层中学部教学楼全景',
      aspect: 800 / 534,
      camMatch: { pos: [0.0, 2.4, -14.0], tgt: [-0.5, 5.2, 46.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    },
    camOld: { pos: [13.2, 2.2, 21.5], tgt: [-10.5, 2.6, -4.5], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [13.2, 2.2, 21.5], tgt: [-10.5, 2.6, -4.5], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '东南侧 6 条红色塑胶直道与白色道次分道线',
      '中央绿色人造草坪足球场与球门方位',
      '西侧主席台顶棚、国旗杆与后方建筑群天际线',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'A',
      'oldphoto|new3d': 'A',
      'newphoto|new3d': 'A',
      'oldphoto|newphoto': 'B',
      'old3d|newphoto': 'B',
    },
    missingNote: 'lm_040（跑道东南角望西北主席台）与 lm_044（球场中线望南侧中学部）站位朝向不同，双实拍按 B 级左右并排；对应 3D 机位与双 3D 为 A 级同机位。',
    description: '秋季运动会、大课间跑操、午后七人制足球赛和毕业合照都在这片 300 米红色跑道与绿茵场上演。',
  },
  {
    id: 'sleeper-path',
    name: '国际部枕木小路',
    shortName: '枕木小路',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'B',
    defaultLeft: 'oldphoto',
    defaultRight: 'old3d',
    placeKey: 'sleeper_path',
    walkSpot: { x: 25.6, z: -24.0, yaw: 0, era: 'old' },
    oldPhoto: {
      src: 'photos/f9/f94946b22a7df595ec09c24faa57f6f8.webp',
      year: '校内实拍（具体拍摄年份待核实）',
      yearBasis: '站内 data.json 与 photo-meta.json 核实国际部北侧白鹅卵石嵌枕木小径原图（竖构图）',
      caption: '操场东侧树荫下的白鹅卵石嵌深色枕木小路、白色矮木栅栏与跑道长椅',
      aspect: 3 / 4,
      portrait: true,
    },
    newPhoto: null,
    camOld: { pos: [25.6, 2.2, -34.2], tgt: [25.8, 0.7, -18.0], fov: 50, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [25.6, 2.2, -34.2], tgt: [25.8, 0.7, -18.0], fov: 50, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '连续曲线白鹅卵石嵌深色枕木步道',
      '右侧白色矮木栅栏与跑道东沿木长椅',
      '两侧涂白乔木树干与红朱蕉景观石',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'B',
      'oldphoto|new3d': 'B',
      'oldphoto|newphoto': 'C',
      'newphoto|new3d': 'C',
      'old3d|newphoto': 'C',
    },
    missingNote: '现有枕木小路实拍为竖构图原照，为严格避免拉伸裁切照片，实拍与 3D 采用 B 级原比例并排对照；双 3D 支持 A 级同机位滑杆。欢迎补充横幅与近年实拍。',
    description: '沿着操场东侧国际部北端蜿蜒延伸的林荫小径，白色鹅卵石嵌着深色枕木，外侧一排矮木栅栏与跑道长椅相伴。',
  },
  {
    id: 'primary',
    name: '小学部教学楼',
    shortName: '小学部',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'C',
    defaultLeft: 'old3d',
    defaultRight: 'new3d',
    placeKey: 'primary',
    walkSpot: { x: -23.5, z: 17.5, yaw: -1.57, era: 'old' },
    oldPhoto: null,
    newPhoto: {
      src: 'photos/landmarks/lm_014.webp',
      year: '2021年10月',
      yearBasis: '站内 data.json 2021-10-14 北区盐外附小正立面与橙绿活动场实拍',
      caption: '2021 年北区新建盐外附小教学楼正立面与彩色活动场',
      aspect: 1080 / 810,
      camMatch: { pos: [4.5, 4.8, -42.0], tgt: [4.5, 4.5, -66.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    },
    camOld: { pos: [-7.0, 15.0, 22.0], tgt: [-29.0, 5.2, 16.0], fov: 46, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [-7.0, 15.0, 22.0], tgt: [-29.0, 5.2, 16.0], fov: 46, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '小学部南北主楼波浪青绿屋顶压顶线',
      '一层东侧教室窗格与中央穿堂大门位置',
      '东侧 300m 操场西沿绿化与蓝小操场方位',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'newphoto|new3d': 'B',
      'oldphoto|old3d': 'C',
      'oldphoto|newphoto': 'C',
      'oldphoto|new3d': 'C',
      'old3d|newphoto': 'B',
    },
    missingNote: '站内暂缺早期小学部主楼东立面完整实拍原照（仅有 2021 年北区盐外附小新楼实拍 lm_014），现提供昔日/今日 3D 校园还原对照与补充老照入口。',
    description: '西侧波浪压顶的小学部老主楼与 1F 悬空过道，承载着少先队入队仪式和课间大跳绳；今日北区又添了崭新的盐外附小楼群。',
  },
  {
    id: 'hall',
    name: '音乐厅',
    shortName: '音乐厅',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'B',
    defaultLeft: 'oldphoto',
    defaultRight: 'old3d',
    placeKey: 'hall',
    walkSpot: { x: 14.5, z: 108.0, yaw: -1.8, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_030.webp',
      year: '2019年4月',
      yearBasis: '站内 data.json 2019-04-17 音乐厅白色楼体与圆弧玻璃塔实拍',
      caption: '2019 年音乐厅东立面白色圆弧转角塔、竖排校名与大面积玻璃幕墙',
      aspect: 550 / 366,
    },
    newPhoto: {
      src: 'photos/landmarks/lm_031.webp',
      year: '2020年4月',
      yearBasis: '站内 data.json 2020-04-14 音乐厅内景阶梯排椅与二层看台实拍',
      caption: '2020 年音乐厅内部米黄软垫阶梯座椅、二层看台与校训横梁',
      aspect: 1080 / 810,
    },
    // v88 校准：移出树冠遮挡并完整纳入圆顶、门厅与方楼，同时增设塔楼近景核对竖排校名与弧窗（不为镜头删树）
    camOld: { pos: [23.0, 9.0, 121.0], tgt: [3.0, 6.0, 112.0], fov: 53, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [23.0, 9.0, 121.0], tgt: [3.0, 6.0, 112.0], fov: 53, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    multiViewsLabel: '音乐厅多机位：',
    multiViews: [
      {
        id: 'front',
        label: '全貌机位（圆顶与主楼）',
        camOld: { pos: [23.0, 9.0, 121.0], tgt: [3.0, 6.0, 112.0], fov: 53, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [23.0, 9.0, 121.0], tgt: [3.0, 6.0, 112.0], fov: 53, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
      {
        id: 'tower',
        label: '塔楼近景（校名与弧窗）',
        camOld: { pos: [12.4, 4.6, 101.6], tgt: [8.4, 5.2, 109.2], fov: 54, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
        camNew: { pos: [12.4, 4.6, 101.6], tgt: [8.4, 5.2, 109.2], fov: 54, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
      },
    ],
    anchors: [
      '南端白色大圆球顶与平顶大门厅',
      '东立面白色半圆柱弧形玻璃转角塔与竖排校名',
      '正北深灰平顶方形音乐厅主楼体块',
    ],
    pairGrades: {
      'oldphoto|old3d': 'B',
      'oldphoto|new3d': 'B',
      'old3d|new3d': 'A',
      'oldphoto|newphoto': 'B',
      'newphoto|new3d': 'B',
      'old3d|newphoto': 'B',
    },
    missingNote: '已将音乐厅候选机位校准至避开前景树冠的位置（保留真实园林树木），并新增「塔楼近景」便于核对竖排校名与弧窗；实拍与 3D 暂用 B 级并排对照，双 3D 为同机位 A 级滑杆。',
    description: '校门西侧一体成型的白色球顶与圆弧玻璃塔音乐厅，校园艺术节、合唱比赛和毕业典礼都在这里落幕与启程。',
  },
  {
    id: 'admin',
    name: '行政楼（老图书馆）',
    shortName: '行政楼·老图',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'A',
    defaultLeft: 'oldphoto',
    defaultRight: 'newphoto',
    placeKey: 'admin',
    walkSpot: { x: 21.5, z: 42.0, yaw: 1.57, era: 'old' },
    oldPhoto: {
      src: 'photos/c9/c9bd2dc8cbd37a18667edcd151898739.webp',
      year: '2015年',
      yearBasis: '横幅「第一届文化艺术节美术比赛」及 data.json 2015 年活动记录，正对行政楼蓝白格广场',
      caption: '2015 年行政楼正面蓝白格广场、四柱门厅与楼顶「关怀心灵」蓝底金字牌匾',
      aspect: 600 / 450,
    },
    newPhoto: {
      src: 'photos/landmarks/lm_016.webp',
      year: '2022年3月',
      yearBasis: '站内 data.json 2022-03-24 行政楼正面蓝白格广场与乒乓球台实拍',
      caption: '2022 年行政楼三层齐平挑檐、玻璃外廊、蓝白格广场与左侧乒乓球台',
      aspect: 800 / 534,
    },
    camOld: { pos: [13.2, 4.2, 42.0], tgt: [34.5, 6.4, 42.0], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [13.2, 4.2, 42.0], tgt: [34.5, 6.4, 42.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      '楼顶「关怀心灵、关注个性、和谐整合、成就未来」蓝底金字顶牌',
      '三层上下齐平的外挑檐板与通透玻璃栏杆外廊',
      '正面四柱门厅与宽阔五级大台阶',
      '门前标志性蓝白方格地砖广场与左侧乒乓球台',
    ],
    pairGrades: {
      'oldphoto|newphoto': 'A',
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'A',
      'newphoto|new3d': 'A',
      'oldphoto|new3d': 'A',
      'old3d|newphoto': 'A',
    },
    missingNote: '2015 年与 2022 年两张正面蓝白格广场实拍同轴对称，与 3D 校园（含老图书馆平顶↔今日顶棚礼堂变化）四源组合均满足 A 级同机位。',
    description: '三层挑檐上下齐平的行政楼与老图书馆，门前蓝白方格地砖和三张乒乓球台记录着无数个课间切磋的午后。',
  },
  {
    id: 'dorm',
    name: '学生宿舍',
    shortName: '学生宿舍',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'C',
    defaultLeft: 'old3d',
    defaultRight: 'new3d',
    placeKey: 'dorm',
    walkSpot: { x: 24.0, z: 72.0, yaw: 1.57, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_036.webp',
      year: '2015年4月',
      yearBasis: '画面右下角日期时间戳 16/04/2015 及 data.json「女生公寓外景 · 2015」',
      caption: '2015 年女生公寓门厅台阶、浅灰砖墙与「女生公寓」门头实拍',
      aspect: 600 / 450,
    },
    newPhoto: null,
    camOld: { pos: [14.0, 12.2, 82.0], tgt: [34.0, 7.6, 74.0], fov: 48, era: 'old', gate: 'old', simMin: 615, weather: 'sunny' },
    camNew: { pos: [14.0, 12.2, 82.0], tgt: [34.0, 7.6, 74.0], fov: 48, era: 'new', gate: 'arch', simMin: 615, weather: 'sunny' },
    anchors: [
      'L 形女生公寓红砖内院与弯月水池廊轮廓',
      '北侧圆柱门厅与灰砖外墙窗格排布',
      '林荫大道东侧入口豁口与院内绿植',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'B',
      'oldphoto|new3d': 'B',
      'oldphoto|newphoto': 'C',
      'newphoto|new3d': 'C',
      'old3d|newphoto': 'C',
    },
    missingNote: '站内已有 2015 年女生公寓门厅近景（lm_036）与 2002/2015 宿舍内景，暂缺近年男女生公寓同机位外景新照（尤其缺男生公寓清晰外拍），默认展示双 3D 对照并欢迎校友补充。',
    description: '寄宿制校园里的第二个家：L 形女生公寓红砖内院与弯月水池，北区洁白的十字花瓣男生公寓，每逢周五周日都响着行李箱滚轮声。',
  },
  {
    id: 'canteen',
    name: '学生食堂',
    shortName: '学生食堂',
    priority: 3,
    priorityLabel: '第三优先',
    grade: 'B',
    defaultLeft: 'oldphoto',
    defaultRight: 'old3d',
    placeKey: 'canteen',
    walkSpot: { x: -25.2, z: -64.0, yaw: 0.5, era: 'old' },
    oldPhoto: {
      src: 'photos/landmarks/lm_019.webp',
      year: '2019年4月',
      yearBasis: '站内 data.json 2019-04-17「学生食堂外景」正门实拍',
      caption: '2019 年一食堂橙檐入口、「学生食堂 Dining Hall」白字招牌与玻璃雨棚',
      aspect: 550 / 366,
    },
    newPhoto: {
      src: 'photos/landmarks/lm_020.webp',
      year: '2019年4月',
      yearBasis: '站内 data.json 2019-04-17「食堂内景」大厅实拍（外景暂缺 2021 年后对比新照）',
      caption: '一食堂纯白方柱大厅与标志性白面宝蓝包边餐桌圆凳内景',
      aspect: 550 / 366,
    },
    camOld: { pos: [-24.5, 4.6, -54.0], tgt: [-17.0, 4.2, -68.5], fov: 48, era: 'old', gate: 'old', simMin: 725, weather: 'sunny' },
    camNew: { pos: [-24.5, 4.6, -54.0], tgt: [-17.0, 4.2, -68.5], fov: 48, era: 'new', gate: 'arch', simMin: 725, weather: 'sunny' },
    anchors: [
      '干饭大道东侧橙色挑檐一食堂主体立面',
      '食堂入口台阶、玻璃雨棚与白墙立柱',
      '北侧相邻道路与男生宿舍方向相对位置',
    ],
    pairGrades: {
      'old3d|new3d': 'A',
      'oldphoto|old3d': 'B',
      'oldphoto|new3d': 'B',
      'oldphoto|newphoto': 'B',
      'newphoto|new3d': 'B',
      'old3d|newphoto': 'B',
    },
    missingNote: '2019 年实拍包含食堂外景（lm_019）与大厅内景（lm_020），不同视角按 B 级并排呈现；暂缺 2021 年后一/二食堂外景新照，欢迎校友补拍。',
    description: '每到下课铃响，干饭大道上奔跑的人流都汇向这栋橙檐白墙的学生食堂，五格不锈钢餐盘和宝蓝包边长桌是共同的午饭记忆。',
  },
];

export function getCompareLandmark(id) {
  return COMPARE_LANDMARKS.find((x) => x.id === id) || COMPARE_LANDMARKS[0];
}

export function isValidCompareSource(src) {
  return COMPARE_VALID_SOURCES.includes(src);
}

/**
 * 计算任意地标在给定 (leftSrc, rightSrc) 组合下的实际展示分级（A / B / C）
 * 严格守则：任一侧缺失实拍必归 C；未达同机位标准的组合必归 B，绝不强行滑杆叠加。
 */
export function resolveComparePairGrade(lm, leftSrc, rightSrc) {
  if (!lm) return 'C';
  if ((leftSrc === 'oldphoto' && !lm.oldPhoto) || (rightSrc === 'oldphoto' && !lm.oldPhoto)) return 'C';
  if ((leftSrc === 'newphoto' && !lm.newPhoto) || (rightSrc === 'newphoto' && !lm.newPhoto)) return 'C';
  if (leftSrc === rightSrc) return 'B';
  const k1 = `${leftSrc}|${rightSrc}`;
  const k2 = `${rightSrc}|${leftSrc}`;
  const mapped = lm.pairGrades?.[k1] || lm.pairGrades?.[k2];
  if (mapped === 'A' || mapped === 'B' || mapped === 'C') {
    // 强校验：A 级必须至少有 3 个固定建筑/场地参照点
    if (mapped === 'A' && (!Array.isArray(lm.anchors) || lm.anchors.length < 3)) return 'B';
    return mapped;
  }
  return 'B';
}

/**
 * 解析指定地标、来源（old3d/new3d）及多机位/校门解耦选项对应的精确 3D 相机配置
 */
export function resolveCompareCamera(lm, src, opts = {}) {
  if (!lm) return null;
  const viewId = opts.viewId || 'front';
  const gateDecouple = Boolean(opts.gateDecouple && lm.supportsGateDecouple);
  const partnerSrc = opts.partnerSrc || '';

  // 若与特定单侧实拍对照且定义了实拍专属匹配相机（如老泳池 lm_026 或下沉馆 lm_018），使用精确对齐机位
  if (src === 'old3d' && partnerSrc === 'oldphoto' && lm.oldPhoto?.camMatch) {
    const c = { ...lm.oldPhoto.camMatch };
    if (gateDecouple) c.gate = 'arch';
    return c;
  }
  if (src === 'new3d' && partnerSrc === 'newphoto' && lm.newPhoto?.camMatch) {
    return { ...lm.newPhoto.camMatch };
  }

  // 多机位地标（如红瓦老校门 ↔ 牌坊校门：正面/校外向内/校内向外）
  if (Array.isArray(lm.multiViews) && lm.multiViews.length) {
    const mv = lm.multiViews.find((v) => v.id === viewId) || lm.multiViews[0];
    const base = src === 'new3d' ? { ...mv.camNew } : { ...mv.camOld };
    if (src === 'old3d' && gateDecouple) base.gate = 'arch';
    return base;
  }

  const base = src === 'new3d' ? { ...lm.camNew } : { ...lm.camOld };
  if (src === 'old3d' && gateDecouple) base.gate = 'arch';
  return base;
}
