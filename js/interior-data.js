// 成都盐外 · v81 五大建筑室内漫游纯数据与空间配置（零 Three.js 依赖）
// 所有室内碰撞体、地板高程、出入口及室外返回安全点均与 build_v81_interior_glbs.mjs 及校园室外碰撞体精确对齐。

export const VALID_INTERIOR_IDS = Object.freeze(['classroom', 'dorm', 'canteen', 'shop', 'hall']);

export const INTERIORS = {
  classroom: {
    id: 'classroom',
    name: '老教室',
    fullName: '中学部代表性老教室',
    badge: '中学部 · 真实照片参考＋回忆示意',
    glbUrl: '../assets/models/yw_interior_classroom.glb?v=83',
    note: '黑板、投影幕布、鹅黄窗帘、日光灯与浅木灰绿课桌依据 2014–2015 盐外真实课堂照还原；板报与桌面旧本为回忆示意（不含未授权个人姓名与成绩）。',
    // 室外入口与安全返回点（中学部教学楼北门正对十字喷水池 + 东侧门）
    outdoorEntrances: [
      { id: 'middle_north', label: '中学部教学楼北门', x: -0.5, z: 45.0, radius: 6.4, returnX: -0.5, returnZ: 42.8, returnYaw: Math.PI },
      { id: 'middle_east', label: '中学部教学楼东侧门', x: 14.5, z: 53.6, radius: 5.5, returnX: 15.4, returnZ: 53.6, returnYaw: Math.PI * 0.5 },
    ],
    // 室内空间边界（留墙内安全缓冲，人物与镜头绝不穿墙/穿天花板）
    bounds: { minX: -4.22, maxX: 4.18, minZ: -4.85, maxZ: 4.78, ceilY: 3.35 },
    spawn: { x: -1.18, z: 4.27, yaw: Math.PI * 0.95, pitch: -0.12 }, // 从后排过道步入教室，一览满室课桌椅、黑板讲台与鹅黄窗帘
    exitZone: { minX: -4.55, maxX: -3.55, minZ: -4.70, maxZ: -3.40, label: '前门出口 · 回到中学部走廊' },
    exitZone2: { minX: -4.55, maxX: -3.55, minZ: 3.40, maxZ: 4.70, label: '后门出口 · 回到中学部走廊' },
    // 地板高程函数（讲台区平滑抬高 0.22m）
    getFloorY(x, z) {
      if (x >= -2.75 && x <= 2.75 && z <= -3.55) return 0.22;
      return 0;
    },
    // 碰撞体 AABB（3 大双人课桌列块 + 多媒体讲桌 + 后墙储物柜，留出宽敞 1.05m 走道与前/后横向通行道）
    colliders: [
      { id: 'teacher_desk', minX: 0.45, maxX: 1.85, minZ: -4.55, maxZ: -3.76 },
      { id: 'desk_col_left', minX: -3.05, maxX: -1.66, minZ: -2.72, maxZ: 2.95 },
      { id: 'desk_col_mid', minX: -0.72, maxX: 0.72, minZ: -2.72, maxZ: 2.95 },
      { id: 'desk_col_right', minX: 1.66, maxX: 3.05, minZ: -2.72, maxZ: 2.95 },
      { id: 'back_lockers', minX: -1.98, maxX: 2.98, minZ: 4.75, maxZ: 5.30 },
      { id: 'cleaning_corner', minX: -4.35, maxX: -3.05, minZ: 4.65, maxZ: 5.30 },
    ],
    // 必做互动点
    interactions: [
      {
        id: 'sit_seat',
        label: '💺 坐到座位上看讲台',
        activeLabel: '🧍 从座位起身',
        x: -1.16, z: 0.20, radius: 2.6,
        seatPos: { x: -0.34, y: 0.0, z: 0.40 },
        seatEyeY: 1.18,
        seatYaw: Math.PI, // 面朝北(-Z)看向讲台与黑板
        seatPitch: -0.08,
        standPos: { x: -1.18, z: 0.25, yaw: Math.PI },
      },
      {
        id: 'look_window',
        label: '🪟 开窗看校园', activeLabel: '关上教室窗',
        x: 3.62, z: -0.20, radius: 2.6,
        focusPos: { x: 3.56, z: -1.25 },
        focusYaw: Math.PI * 0.5, // 面向东(+X)大铝窗与鹅黄窗帘外景
        focusPitch: -0.06,
      },
      {
        id: 'flip_notebook',
        label: '📖 翻看桌上的旧作业本',
        x: -1.16, z: -0.35, radius: 2.6,
      },
      {
        id: 'toggle_night_study',
        label: '💡 切换晚自习灯光',
        activeLabel: '☀️ 切回白天教室',
        x: -3.65, z: -3.45, radius: 3.2,
        global: true,
      },
      {
        id: 'view_schedule',
        label: '📋 查看课程表与班级倒计时',
        x: 2.85, z: -3.40, radius: 3.0,
      },
      {
        id: 'view_blackboard_duty',
        label: '📌 黑板报与值日表（匿名）',
        x: -2.40, z: 4.10, radius: 3.2,
      },
    ],
    photoRefs: [
      'photos/2c/2cc7aeb51766c490efad16ed635c961d.webp',
      'photos/3d/3dd8bbd89ae2dbf00e569fc9f4f870c8.webp',
      'photos/00/004bd096fbb026a76f02f5d175467ac2.webp',
    ],
  },

  dorm: {
    id: 'dorm',
    name: '学生寝室',
    fullName: '代表性学生寄宿寝室',
    badge: '学生公寓 · 2002–2015 实拍综合回忆示意',
    glbUrl: '../assets/models/yw_interior_dorm.glb?v=83',
    note: '综合 2002–2003 与 2015 宿舍内景/洗漱区实拍制作代表性寄宿寝室（上下铺、浅灰储物柜、蓝窗帘与大理石洗漱台）；床下行李与部分陈设为回忆示意。',
    // 男生宿舍与女生宿舍大门均可进入，退出精准返回各自入口楼前
    outdoorEntrances: [
      { id: 'boys_dorm', label: '男生公寓入口', x: -28.0, z: -60.5, radius: 7.4, returnX: -26.2, returnZ: -58.2, returnYaw: 0.0 },
      { id: 'girls_dorm', label: '女生公寓西翼入口', x: 22.5, z: 68.0, radius: 6.5, returnX: 20.8, returnZ: 68.0, returnYaw: -Math.PI * 0.5 },
      { id: 'girls_dorm_north', label: '女生公寓大门', x: 34.45, z: 75.8, radius: 6.8, returnX: 34.45, returnZ: 74.0, returnYaw: Math.PI },
    ],
    bounds: { minX: -2.02, maxX: 2.02, minZ: -3.05, maxZ: 3.45, ceilY: 2.95 },
    spawn: { x: 0.0, z: 3.03, yaw: Math.PI, pitch: -0.12 }, // 从南门走进中间走道，面向床铺与阳台窗
    exitZone: { minX: -0.82, maxX: 0.82, minZ: 3.10, maxZ: 3.85, label: '寝室门口 · 返回宿舍楼外' },
    getFloorY() { return 0; },
    colliders: [
      { id: 'left_desk', minX: -2.30, maxX: -1.42, minZ: 1.65, maxZ: 3.45 },
      { id: 'right_locker', minX: 1.42, maxX: 2.30, minZ: 2.20, maxZ: 3.55 },
      { id: 'left_bunk', minX: -2.30, maxX: -1.10, minZ: -1.42, maxZ: 0.72 },
      { id: 'right_bunk', minX: 1.10, maxX: 2.30, minZ: -1.42, maxZ: 0.72 },
      { id: 'balcony_wall_l', minX: -2.30, maxX: -0.78, minZ: -2.32, maxZ: -2.04 },
      { id: 'balcony_wall_r', minX: 0.78, maxX: 2.30, minZ: -2.32, maxZ: -2.04 },
      { id: 'wash_counter', minX: -2.30, maxX: 2.30, minZ: -3.85, maxZ: -3.12 },
    ],
    interactions: [
      {
        id: 'toggle_locker',
        label: '🚪 打开储物柜',
        activeLabel: '🚪 关闭储物柜',
        x: 0.95, z: 2.65, radius: 2.2,
      },
      {
        id: 'sit_bed',
        label: '🛏️ 在床边坐下',
        activeLabel: '🧍 起身回到走道',
        x: -0.78, z: -0.25, radius: 2.2,
        seatPos: { x: -0.96, y: 0.0, z: -0.25 },
        seatEyeY: 1.16,
        seatYaw: Math.PI * 0.42, // 面向东偏南(+X,+Z)望向对面床铺、储物柜与行李箱
        seatPitch: -0.14,
        standPos: { x: -0.45, z: -0.25, yaw: Math.PI },
      },
      {
        id: 'toggle_suitcase',
        label: '🧳 从床下取出行李箱',
        activeLabel: '🧳 把行李箱放回床下',
        x: 0.55, z: 0.35, radius: 2.4,
      },
      {
        id: 'toggle_dorm_light',
        label: '💡 关灯（熄灯卧谈模式）',
        activeLabel: '💡 打开寝室日光灯',
        x: -0.42, z: 2.95, radius: 2.4,
        global: true,
      },
      {
        id: 'look_balcony',
        label: '🪟 阳台开窗看校园', activeLabel: '关上阳台窗',
        x: 0.0, z: -2.65, radius: 2.4,
        focusPos: { x: -0.49, z: -1.88 },
        focusYaw: Math.PI, // 面朝北(-Z)看窗外与彩色漱口杯
        focusPitch: -0.12,
      },
    ],
    photoRefs: [
      'photos/landmarks/lm_037.webp',
      'photos/landmarks/lm_038.webp',
      'photos/landmarks/lm_035.webp',
    ],
  },

  canteen: {
    id: 'canteen',
    name: '老食堂',
    fullName: '一食堂 · 学生就餐大厅',
    badge: '一食堂 · 2016–2019 实拍还原＋就餐流程',
    glbUrl: '../assets/models/yw_interior_canteen.glb?v=83',
    note: '纯白方柱大厅、白色三叶吊扇、宝蓝包边圆凳餐桌与五格不锈钢餐盘依据 2016/2019 食堂实拍还原；窗口菜品为常规校园回忆示意，非盐外当年真实固定菜单与价格。',
    outdoorEntrances: [
      { id: 'canteen_west', label: '一食堂西门入口', x: -25.2, z: -61.5, radius: 7.2, returnX: -25.2, returnZ: -56.5, returnYaw: 0.0 },
      { id: 'canteen_south', label: '一食堂南门入口', x: -17.5, z: -55.8, radius: 6.5, returnX: -17.5, returnZ: -53.8, returnYaw: 0.0 },
    ],
    bounds: { minX: -7.25, maxX: 7.25, minZ: -5.95, maxZ: 8.20, ceilY: 3.90 },
    spawn: { x: 0.0, z: 7.56, yaw: Math.PI, pitch: -0.10 }, // 从南门步入中央主过道，直望满场宝蓝餐桌与北端打饭窗口
    exitZone: { minX: -1.80, maxX: 1.80, minZ: 7.75, maxZ: 8.80, label: '食堂大门 · 走出老食堂' },
    getFloorY() { return 0; },
    colliders: [
      // 两排承重方柱（8 根）
      { id: 'col_1', minX: -4.74, maxX: -4.06, minZ: -5.54, maxZ: -4.86 },
      { id: 'col_2', minX: -4.74, maxX: -4.06, minZ: -1.54, maxZ: -0.86 },
      { id: 'col_3', minX: -4.74, maxX: -4.06, minZ: 2.46, maxZ: 3.14 },
      { id: 'col_4', minX: -4.74, maxX: -4.06, minZ: 6.06, maxZ: 6.74 },
      { id: 'col_5', minX: 4.06, maxX: 4.74, minZ: -5.54, maxZ: -4.86 },
      { id: 'col_6', minX: 4.06, maxX: 4.74, minZ: -1.54, maxZ: -0.86 },
      { id: 'col_7', minX: 4.06, maxX: 4.74, minZ: 2.46, maxZ: 3.14 },
      { id: 'col_8', minX: 4.06, maxX: 4.74, minZ: 6.06, maxZ: 6.74 },
      // 北侧打饭窗口台与护栏
      { id: 'window_counter', minX: -6.0, maxX: 6.0, minZ: -8.80, maxZ: -6.05 },
      { id: 'queue_rail_l', minX: -5.05, maxX: -1.75, minZ: -5.06, maxZ: -4.84 },
      { id: 'queue_rail_r', minX: 1.75, maxX: 5.05, minZ: -5.06, maxZ: -4.84 },
      { id: 'tray_stand', minX: -6.90, maxX: -5.82, minZ: -5.75, maxZ: -3.95 },
      { id: 'return_stand', minX: 6.28, maxX: 7.45, minZ: 5.05, maxZ: 7.95 },
      // 8 张宝蓝包边长餐桌（含连体圆凳占用范围）
      { id: 'tbl_l1', minX: -6.28, maxX: -3.02, minZ: -3.28, maxZ: -1.82 },
      { id: 'tbl_l2', minX: -6.28, maxX: -3.02, minZ: -0.38, maxZ: 1.08 },
      { id: 'tbl_l3', minX: -6.28, maxX: -3.02, minZ: 2.52, maxZ: 3.98 },
      { id: 'tbl_l4', minX: -6.28, maxX: -3.02, minZ: 5.12, maxZ: 6.58 },
      { id: 'tbl_r1', minX: 3.02, maxX: 6.28, minZ: -3.28, maxZ: -1.82 },
      { id: 'tbl_r2', minX: 3.02, maxX: 6.28, minZ: -0.38, maxZ: 1.08 },
      { id: 'tbl_r3', minX: 3.02, maxX: 6.28, minZ: 2.52, maxZ: 3.98 },
      { id: 'tbl_r4', minX: 3.02, maxX: 6.28, minZ: 5.12, maxZ: 6.58 },
    ],
    // 简化完整 7 步就餐流程节点
    interactions: [
      { id: 'canteen_queue', label: '🚶 排进窗口队伍', x: 0.0, z: -4.20, radius: 3.2 },
      { id: 'canteen_tray', label: '🍽 领取五格不锈钢餐盘', x: -5.20, z: -4.40, radius: 3.4 },
      { id: 'canteen_dish', label: '🥘 在窗口选菜刷饭卡（回忆示意）', x: 0.0, z: -5.55, radius: 3.4 },
      {
        id: 'canteen_eat',
        label: '🪑 找餐桌坐下用餐',
        activeLabel: '🧍 用完餐起身',
        x: 2.35, z: 0.35, radius: 3.2,
        seatPos: { x: 3.55, y: 0.0, z: 0.92 },
        seatEyeY: 1.18,
        seatYaw: Math.PI, // 面朝桌面餐盘
        seatPitch: -0.46,
        standPos: { x: 2.15, z: 0.35, yaw: Math.PI * 0.5 },
      },
      { id: 'canteen_return', label: '♻️ 到回收处归还餐盘', x: 5.60, z: 6.80, radius: 3.4 },
    ],
    photoRefs: [
      'photos/landmarks/lm_020.webp',
      'photos/01/01c3c581fd79a4f5b5cb141bd076534b.webp',
      'photos/landmarks/lm_019.webp',
    ],
  },

  shop: {
    id: 'shop',
    name: '校园小卖部',
    fullName: '昔日校园小卖部室内',
    badge: '北走廊旁朝向男生宿舍 · 实景格局＋回忆示意',
    glbUrl: '../assets/models/yw_interior_shop.glb?v=83',
    note: '延续已校准位置（x=-29.4, z=-50.6）、朝北面向男生宿舍、蓝白彩钢与红白条纹雨棚格局；室内货架、冰柜、零食包装与柜台陈设为同年代回忆示意，严禁越过柜台进入营业员区。',
    outdoorEntrances: [
      { id: 'old_shop', label: '昔日校园小卖部（朝北面向男宿）', x: -29.4, z: -55.0, radius: 7.4, returnX: -29.4, returnZ: -56.4, returnYaw: 0.0, era: 'old' },
      { id: 'new_shop', label: '后勤服务部 · 校园小卖部', x: -33.4, z: -47.25, radius: 7.4, returnX: -33.4, returnZ: -48.8, returnYaw: 0.0, era: 'new' },
    ],
    // 严格限制在北侧顾客区（z <= -0.02），绝不允许穿入 z > 0.05 的营业员区！
    bounds: { minX: -3.30, maxX: 3.30, minZ: -2.35, maxZ: 2.30, ceilY: 2.86 },
    spawn: { x: 0.0, z: -1.98, yaw: 0.0, pitch: -0.18 }, // 从北侧敞开卷帘门走进，正面迎向木纹柜台、阿姨与三排货架
    exitZone: { minX: -1.65, maxX: 1.65, minZ: -2.60, maxZ: -2.02, label: '卷帘门口 · 拿着商品回校园' },
    getFloorY() { return 0; },
    colliders: [
      // 全宽柜台与东侧货架：物理彻底封死 z >= -0.02 营业员工作区（任何碰撞点都不允许穿过柜台！）
      { id: 'counter_barrier', minX: -3.70, maxX: 3.70, minZ: -0.02, maxZ: 2.65 },
      { id: 'freezer_west', minX: -3.35, maxX: -2.20, minZ: -2.08, maxZ: -0.22 },
      { id: 'drink_cooler_east', minX: 2.64, maxX: 3.52, minZ: -1.62, maxZ: -0.18 },
    ],
    interactions: [
      { id: 'shop_counter', label: '🏪 走近柜台挑选零食商品', x: 0.0, z: -0.62, radius: 2.6 },
      { id: 'shop_freezer', label: '🧊 打开冷饮冰柜挑冰棍', activeLabel: '🧊 盖上冰柜玻璃盖', x: -1.65, z: -1.10, radius: 2.4 },
      { id: 'shop_drinks', label: '🥤 看看冰镇饮料柜', x: 2.05, z: -0.90, radius: 2.4 },
      { id: 'shop_postcard', label: '📷 拍一张小卖部纪念明信片', x: 0.0, z: -1.20, radius: 3.5, global: true },
    ],
    photoRefs: [
      'photos/landmarks/lm_026.webp',
      'photos/landmarks/lm_056.webp',
    ],
  },

  hall: {
    id: 'hall',
    name: '音乐厅',
    fullName: '成都盐外 · 球顶音乐厅',
    badge: '音乐厅 · 2014–2022 实拍还原',
    glbUrl: '../assets/models/yw_interior_hall.glb?v=83',
    note: '米黄黑框排椅、二层弧形看台与红字横梁、浅米黄吸音板侧墙、白色错层方格吊顶、枣红大幕布与灰银弧形台口依据 2014/2020/2022 盐外音乐厅实拍还原。',
    outdoorEntrances: [
      { id: 'hall_east', label: '音乐厅大门', x: 10.6, z: 113.0, radius: 7.2, returnX: 12.2, returnZ: 113.0, returnYaw: Math.PI * 0.5 },
    ],
    bounds: { minX: -7.25, maxX: 7.25, minZ: -7.20, maxZ: 9.25, ceilY: 6.65 },
    spawn: { x: 0.0, z: 8.3, yaw: Math.PI, pitch: -0.07 }, // 从中央阶梯过道一览米黄排椅、枣红大幕布与主舞台
    exitZone: { minX: -1.35, maxX: 1.35, minZ: 8.65, maxZ: 9.65, label: '音乐厅正门 · 回到音乐厅花园' },
    // 精确地板高程：观众席平缓阶梯 + 台前 4 级登台台阶 + 抬高 0.84m 主舞台（彻底平滑零卡脚）
    getFloorY(x, z) {
      if (z <= -1.40) return 0.84; // 舞台平面
      if (z < -0.20 && (Math.abs(x + 5.6) <= 1.05 || Math.abs(x - 5.6) <= 1.05)) {
        // 台前左右登台台阶平滑斜坡
        const t = Math.max(0, Math.min(1, (-0.20 - z) / 1.20));
        return t * 0.84;
      }
      if (z >= 1.20) {
        const t = Math.max(0, Math.min(1, (z - 1.20) / 8.10));
        return t * 0.72;
      }
      return 0;
    },
    colliders: [
      // 左右观众席排椅区块（留出中央 2.1m 宽主过道、两侧 1.1m 副过道与前排台下宽通道）
      { id: 'seats_left', minX: -6.25, maxX: -1.20, minZ: 1.45, maxZ: 9.10 },
      { id: 'seats_right', minX: 1.20, maxX: 6.25, minZ: 1.45, maxZ: 9.10 },
      // 舞台前缘直墙（除了左右两口登台台阶 x≈±5.0 外，不能直接穿台沿上台）
      { id: 'stage_lip_mid', minX: -4.25, maxX: 4.25, minZ: -1.55, maxZ: -1.10 },
      { id: 'stage_lip_l', minX: -7.80, maxX: -6.55, minZ: -1.55, maxZ: -1.10 },
      { id: 'stage_lip_r', minX: 6.55, maxX: 7.80, minZ: -1.55, maxZ: -1.10 },
      // 舞台侧声学柱与主音响（留足 x=±4.5..±5.5 宽敞登台落脚通道）
      { id: 'stage_wall_l', minX: -7.80, maxX: -5.85, minZ: -2.95, maxZ: -1.45 },
      { id: 'stage_wall_r', minX: 5.85, maxX: 7.80, minZ: -2.95, maxZ: -1.45 },
      // 演讲台与嘉宾长桌
      { id: 'lectern', minX: -4.12, maxX: -3.18, minZ: -3.55, maxZ: -2.85 },
      { id: 'vip_table', minX: -1.42, maxX: 2.32, minZ: -4.82, maxZ: -3.88 },
      // 看台支撑圆柱（仅底层）
      { id: 'balcony_col_l', minX: -5.15, maxX: -4.45, minZ: 7.25, maxZ: 7.95 },
      { id: 'balcony_col_r', minX: 4.45, maxX: 5.15, minZ: 7.25, maxZ: 7.95 },
    ],
    interactions: [
      {
        id: 'hall_sit',
        label: '💺 在观众席坐下看舞台',
        activeLabel: '🧍 从观众席起身',
        x: 0.0, z: 4.55, radius: 3.4,
        seatPos: { x: 1.60, y: 0.36, z: 4.55 },
        seatEyeY: 1.24,
        seatYaw: Math.PI, // 面朝北(-Z)看主舞台
        seatPitch: 0.06,
        standPos: { x: 0.0, z: 4.55, yaw: Math.PI },
      },
      {
        id: 'hall_stage',
        label: '🎤 走上舞台看观众席',
        x: 0.0, z: -2.60, radius: 4.5,
        global: true,
        stagePos: { x: -2.65, z: -2.90, yaw: 0.0, pitch: -0.04 }, // 站在演讲台旁面朝南(+Z)回望满场排椅与二层看台
      },
      {
        id: 'hall_show_light',
        label: '✨ 切换演出灯光模式',
        activeLabel: '💡 切回正常照明',
        x: 0.0, z: 0.0, radius: 5.0,
        global: true,
      },
      {
        id: 'hall_piano',
        label: '🎹 弹奏舞台三角钢琴',
        activeLabel: '🎹 收起钢琴琴键',
        x: -3.2, z: -4.2, radius: 4.5,
        global: true,
      },
      {
        id: 'hall_photos',
        label: '🎞 查看艺术节与毕业典礼历史照片',
        x: 0.0, z: 0.0, radius: 5.0,
        global: true,
      },
    ],
    photoRefs: [
      'photos/landmarks/lm_031.webp',
      'photos/landmarks/lm_033.webp',
      'photos/landmarks/lm_034.webp',
      'photos/landmarks/lm_032.webp',
      'photos/fe/fefd6f6adb1bf8157f7d8b0cc2efcd99.webp',
    ],
  },
};

export const INTERIOR_LIST = VALID_INTERIOR_IDS.map((id) => INTERIORS[id]);

export function getInteriorConfig(id) {
  return INTERIORS[String(id || '').toLowerCase()] || null;
}

/**
 * 室外入口检测：传入校园室外坐标 (x, z) 与是否昔日年代，返回最近的建筑室内入口信息
 */
export function findNearbyOutdoorEntrance(x, z, isOldEra = true) {
  let best = null;
  for (const cfg of INTERIOR_LIST) {
    for (const ent of cfg.outdoorEntrances) {
      if (ent.era === 'old' && !isOldEra) continue;
      if (ent.era === 'new' && isOldEra) continue;
      const d = Math.hypot(x - ent.x, z - ent.z);
      if (d <= ent.radius && (!best || d < best.dist)) {
        best = { interiorId: cfg.id, cfg, entrance: ent, dist: Number(d.toFixed(2)) };
      }
    }
  }
  return best;
}

/**
 * 室内空间碰撞检测（严格禁止穿墙、穿桌椅、穿柜台进入营业员区、穿舞台立沿）
 */
export function isInteriorPosBlocked(cfg, x, z, pad = 0.28) {
  if (!cfg) return false;
  const b = cfg.bounds;
  if (x < b.minX + pad || x > b.maxX - pad || z < b.minZ + pad || z > b.maxZ - pad) {
    return true;
  }
  for (const c of cfg.colliders) {
    if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) {
      return true;
    }
  }
  return false;
}
