// 成都盐外 · 高清 2.5D 手绘 / 实景卫星双底图校园导览小地图引擎（纯 Canvas 2D，0 新增 WebGL 纹理）
// 支持 Retina DPR 超清渲染、手绘/卫星双底图一键切换、四季天气联动、亮色暖纸 / 暗房夜视双主题、昔日 / 今日双年代实时切换、悬停与点选精准命中

const LOGICAL_W = 236;
const LOGICAL_H = 264;
const WORLD_MIN_X = -58;
const WORLD_SPAN_X = 110; // -58 .. +52
const WORLD_MIN_Z = -95;
const WORLD_SPAN_Z = 230; // -95 .. +135
const PAD_X = 11;
const PAD_Y = 11;
const INNER_W = LOGICAL_W - PAD_X * 2;
const INNER_H = LOGICAL_H - PAD_Y * 2;

const SAT_IMG_URL = new URL('../assets/minimap_sat.webp?v=83', import.meta.url).href;
let satImgObj = null;
let satImgReady = false;
let satImgLoading = false;

export function ensureSatMinimapImage(onReady) {
  if (satImgReady && satImgObj) return satImgObj;
  if (!satImgLoading) {
    satImgLoading = true;
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      satImgObj = im;
      satImgReady = true;
      satImgLoading = false;
      if (typeof onReady === 'function') onReady();
    };
    im.onerror = () => {
      satImgLoading = false;
    };
    im.src = SAT_IMG_URL;
  }
  return null;
}

export function isSatMinimapReady() {
  return satImgReady;
}

export function mapToCanvas(x, z) {
  return [
    PAD_X + ((x - WORLD_MIN_X) / WORLD_SPAN_X) * INNER_W,
    PAD_Y + ((z - WORLD_MIN_Z) / WORLD_SPAN_Z) * INNER_H,
  ];
}

function sizeToCanvas(w, d) {
  return [(w / WORLD_SPAN_X) * INNER_W, (d / WORLD_SPAN_Z) * INNER_H];
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function stadiumPath(ctx, cx, cy, rx, ry) {
  const straight = Math.max(0, (ry - rx) * 2);
  const halfS = straight * 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy - halfS, rx, Math.PI, 0, false);
  ctx.lineTo(cx + rx, cy + halfS);
  ctx.arc(cx, cy + halfS, rx, 0, Math.PI, false);
  ctx.closePath();
}

function getPalette(weatherMode, isDark) {
  const isSnow = weatherMode === 'snow';
  const isAutumn = weatherMode === 'autumn';
  const isSpring = weatherMode === 'blossom';
  if (isDark) {
    return {
      paper: isSnow ? '#1A242D' : '#192124',
      grid: 'rgba(182, 214, 202, 0.055)',
      campusFill: isSnow ? '#243440' : '#21302B',
      campusStroke: 'rgba(158, 211, 190, 0.36)',
      outerRoad: '#252E32',
      roadEdge: '#151C1F',
      roadFill: isSnow ? '#354552' : '#353F41',
      roadDash: 'rgba(235, 224, 200, 0.22)',
      plaza: isSnow ? '#344755' : '#313C3B',
      tree: isSnow ? 'rgba(218, 232, 245, 0.55)' : (isAutumn ? 'rgba(218, 152, 68, 0.45)' : (isSpring ? 'rgba(232, 162, 180, 0.48)' : 'rgba(92, 164, 118, 0.42)')),
      turfA: isSnow ? '#364A58' : '#2F5C43',
      turfB: isSnow ? '#3E5464' : '#36684D',
      track: isSnow ? '#8A6767' : '#A95244',
      water: isSnow ? '#4A738D' : '#2C7FA0',
      waterDeep: isSnow ? '#395A70' : '#1F6380',
      shadow: 'rgba(0, 0, 0, 0.38)',
      roofEdge: 'rgba(255, 248, 232, 0.28)',
      labelText: '#F4EFE4',
      labelHalo: 'rgba(18, 24, 26, 0.88)',
      compassText: '#B6DFCE',
      compassRing: 'rgba(158, 211, 190, 0.42)',
      scaleText: 'rgba(220, 232, 226, 0.72)',
      coneStart: 'rgba(128, 222, 190, 0.42)',
      coneEnd: 'rgba(128, 222, 190, 0.0)',
      dotRing: '#FFFDF8',
      outsideRoadTxt: 'rgba(210, 222, 218, 0.46)',
    };
  }
  return {
    paper: isSnow ? '#EFF4F8' : '#F7F1E4',
    grid: 'rgba(36, 79, 69, 0.048)',
    campusFill: isSnow ? '#DFE9F2' : (isAutumn ? '#EAE6D3' : '#E5EBD9'),
    campusStroke: isSnow ? 'rgba(68, 108, 134, 0.38)' : 'rgba(36, 79, 69, 0.32)',
    outerRoad: isSnow ? '#D2DEE8' : '#E4DAC8',
    roadEdge: isSnow ? '#B8CAD8' : '#CBBFA9',
    roadFill: isSnow ? '#F4F8FB' : '#F4EEE0',
    roadDash: 'rgba(122, 108, 86, 0.24)',
    plaza: isSnow ? '#EBF2F8' : '#EDE5D3',
    tree: isSnow ? 'rgba(255, 255, 255, 0.78)' : (isAutumn ? 'rgba(219, 153, 56, 0.46)' : (isSpring ? 'rgba(235, 158, 178, 0.50)' : 'rgba(84, 146, 94, 0.38)')),
    turfA: isSnow ? '#D2E2EE' : '#73AA6B',
    turfB: isSnow ? '#DFECF5' : '#81B778',
    track: isSnow ? '#C58A7E' : '#C96149',
    water: isSnow ? '#9FC3D9' : '#4E9FC2',
    waterDeep: isSnow ? '#84AFC9' : '#3584A8',
    shadow: 'rgba(42, 34, 24, 0.16)',
    roofEdge: 'rgba(255, 252, 244, 0.62)',
    labelText: '#231F1A',
    labelHalo: 'rgba(252, 248, 240, 0.92)',
    compassText: '#244F45',
    compassRing: 'rgba(36, 79, 69, 0.34)',
    scaleText: 'rgba(54, 62, 56, 0.72)',
    coneStart: 'rgba(36, 79, 69, 0.34)',
    coneEnd: 'rgba(36, 79, 69, 0.0)',
    dotRing: '#FFFFFF',
    outsideRoadTxt: 'rgba(98, 90, 76, 0.62)',
  };
}

// 为各建筑做精细化标签位置微调（避免小卖部、老泳池、食堂、男宿、幼儿园、游乐场互相重叠）
const LABEL_OFFSETS = {
  shop:    [0, -1],
  pool:    [0, 3],
  canteen: [0, 1],
  dormM:   [0, 0],
  kinder:  [0, 2],
  kplay:   [0, -1],
  pond:    [0, 0],
  dormF:   [1, 1],
  avenue:  [0, 0],
  gate:    [0, 1],
  hall:    [0, -4.5],
};

// 从像素坐标命中校园记忆地图标点（若点击记忆气泡优先触发记忆卡弹窗）
export function hitTestMinimapMemoryPin(canvasEl, clientX, clientY, memoryPins) {
  if (!canvasEl || !Array.isArray(memoryPins) || !memoryPins.length) return null;
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const cx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
  const cy = ((clientY - rect.top) / rect.height) * LOGICAL_H;
  let best = null;
  let bestD = 11.5;
  for (const pin of memoryPins) {
    const [px, py] = mapToCanvas(pin.x, pin.z);
    // 气泡偏移在右上角 (+6, -6)，避免完全盖住地标中心点击
    const d = Math.hypot(cx - (px + 6), cy - (py - 6));
    if (d < bestD) {
      bestD = d;
      best = pin;
    }
  }
  return best;
}

// 从像素坐标命中最近 POI（优先矩形内部命中，再按中心距兜底）
export function hitTestMinimapPoi(canvasEl, clientX, clientY, pois, isOldEra) {
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const cx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
  const cy = ((clientY - rect.top) / rect.height) * LOGICAL_H;

  let insideBest = null;
  let insideDist = Infinity;
  let nearBest = null;
  let nearDist = 22;

  for (const p of pois) {
    if (p.era === 'old' && !isOldEra) continue;
    if (p.era === 'new' && isOldEra) continue;
    const [px, py] = mapToCanvas(p.x, p.z);
    const [rw, rh] = sizeToCanvas(p.w, p.d);
    const bw = Math.max(16, rw);
    const bh = Math.max(12, rh);
    const d = Math.hypot(cx - px, cy - py);
    if (Math.abs(cx - px) <= bw * 0.55 + 3 && Math.abs(cy - py) <= bh * 0.55 + 3) {
      // 小地标（如小卖部/水池）优先级高于大操场
      const score = d + (p.id === 'track' ? 14 : 0);
      if (score < insideDist) {
        insideDist = score;
        insideBest = p;
      }
    }
    if (d < nearDist) {
      nearDist = d;
      nearBest = p;
    }
  }
  return insideBest || nearBest;
}

export function renderCampusMinimap(cv, state) {
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const targetW = Math.round(LOGICAL_W * dpr);
  const targetH = Math.round(LOGICAL_H * dpr);
  if (cv.width !== targetW || cv.height !== targetH) {
    cv.width = targetW;
    cv.height = targetH;
  }

  const ctx = cv.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const {
    isOldEra,
    weatherMode,
    isDark,
    baseMode = 'hand',
    onSatReady = null,
    pois,
    selectedPoi,
    hoveredPoi,
    npcs,
    metNpcs,
    npcQuestTargetId,
    activeNavGoal,
    memoryPins = null,
    showMemoryPins = true,
    playerX,
    playerZ,
    viewAng,
    walkOn,
    nowMs,
  } = state;

  const isSat = baseMode === 'sat';
  const satImg = isSat ? ensureSatMinimapImage(onSatReady) : null;
  const pal = getPalette(weatherMode, isDark);
  const W = LOGICAL_W, H = LOGICAL_H;
  const visiblePois = pois.filter((p) => !(p.era === 'old' && !isOldEra) && !(p.era === 'new' && isOldEra));

  if (isSat && satImg) {
    // 实景卫星底图模式（纯 Canvas 2D drawImage，0 新增 WebGL 纹理）
    ctx.drawImage(satImg, 0, 0, W, H);
    if (isDark) {
      ctx.fillStyle = 'rgba(10, 18, 28, 0.28)';
      ctx.fillRect(0, 0, W, H);
    } else if (weatherMode === 'snow') {
      ctx.fillStyle = 'rgba(220, 236, 250, 0.16)';
      ctx.fillRect(0, 0, W, H);
    }
    // 卫星模式下仅绘制选中/悬停半透明建筑高亮与醒目小卖部标点
    for (const p of visiblePois) {
      const [px, py] = mapToCanvas(p.x, p.z);
      const [rawW, rawH] = sizeToCanvas(p.w, p.d);
      const bw = Math.max(12, rawW);
      const bh = Math.max(8.5, rawH);
      const isSel = selectedPoi && selectedPoi.id === p.id;
      const isHov = hoveredPoi && hoveredPoi.id === p.id;
      if (p.id === 'shop') {
        ctx.save();
        ctx.fillStyle = '#E04B36';
        ctx.strokeStyle = '#FFFDF8';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(px, py - 5, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (isSel || isHov) {
        ctx.save();
        const pulse = isSel ? (0.76 + 0.24 * Math.sin((nowMs || 0) * 0.006)) : 0.72;
        if (p.id === 'track') {
          const [rw, rh] = sizeToCanvas(31, 64);
          stadiumPath(ctx, px, py, rw * 0.5 + 2, rh * 0.5 + 2);
        } else {
          roundRectPath(ctx, px - bw / 2 - 1.5, py - bh / 2 - 1.5, bw + 3, bh + 3, 4);
        }
        ctx.fillStyle = isSel ? 'rgba(245, 190, 66, 0.26)' : 'rgba(245, 190, 66, 0.15)';
        ctx.fill();
        ctx.strokeStyle = isSel ? `rgba(255, 214, 92, ${pulse.toFixed(2)})` : 'rgba(255, 214, 92, 0.75)';
        ctx.lineWidth = isSel ? 2.2 : 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }
  } else {
  // 1) 暖纸/暗夜测绘底图 + 淡雅经纬网格
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (let gx = 20; gx < W; gx += 20) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
  for (let gy = 20; gy < H; gy += 20) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
  ctx.stroke();

  // 2) 真实校园外轮廓（含西南外角切口，告别生硬长方形）
  const campusPts = [
    [-54, -93],
    [48, -93],
    [48, 130],
    [-20.5, 130],
    [-20.5, 56],
    [-54, 56],
  ].map(([x, z]) => mapToCanvas(x, z));

  ctx.save();
  ctx.beginPath();
  campusPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.fillStyle = pal.campusFill;
  ctx.fill();
  ctx.strokeStyle = pal.campusStroke;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 南侧校外「机场路」示意条
  {
    const [ax1, ay1] = mapToCanvas(-22, 132.5);
    const [ax2] = mapToCanvas(49, 132.5);
    ctx.strokeStyle = pal.outerRoad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax1, ay1);
    ctx.lineTo(ax2, ay1);
    ctx.stroke();
    ctx.fillStyle = pal.outsideRoadTxt;
    ctx.font = '500 7.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('机场路土桥段', ax1 + 2, ay1 + 2.5);
  }

  // 3) 广场铺装（校门广场 / 中学部十字广场 / 行政楼蓝白广场）
  const drawPlaza = (x, z, w, d, r = 4) => {
    const [px, py] = mapToCanvas(x, z);
    const [rw, rh] = sizeToCanvas(w, d);
    roundRectPath(ctx, px - rw / 2, py - rh / 2, rw, rh, r);
    ctx.fillStyle = pal.plaza;
    ctx.fill();
  };
  drawPlaza(20, 118, 34, 15, 4);
  drawPlaza(0, 38.5, 32, 10, 4);
  drawPlaza(24, 42, 10, 22, 3);

  // 4) 双层校园路网（暗边路缘 + 浅暖路面 + 路口圆角融接）
  const roadSegs = [
    [[19.2, 126], [19.2, 102]],   // 进校主大道
    [[17.5, 102], [17.5, 44]],    // 梧桐林荫大道
    [[21.0, 44],  [21.0, -68]],   // 操场东主道
    [[-22.0, 44], [-22.0, -76]],  // 操场西林荫大道
    [[-25.5, -45], [-25.5, -86]], // 北区干饭主大道
    [[-46, 43.8], [36, 43.8]],    // 操场南横向主干道
    [[-22, -37.8], [26, -37.8]],  // 操场北横向大道
    [[-39, -46.2], [-21.5, -46.2]], // 男生公寓南短横道（小卖部前）
  ];
  const strokeRoads = (width, color, dash = null) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    for (const [[x1, z1], [x2, z2]] of roadSegs) {
      const [p1x, p1y] = mapToCanvas(x1, z1);
      const [p2x, p2y] = mapToCanvas(x2, z2);
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
    }
    ctx.stroke();
    ctx.restore();
  };
  strokeRoads(6.8, pal.roadEdge);
  strokeRoads(5.0, pal.roadFill);
  strokeRoads(0.7, pal.roadDash, [2.5, 3]);

  // 4b) 国际部北侧连续弯道枕木鹅卵石小路（与 3D 场景共享中心线）
  const sleeperPts = (typeof window !== 'undefined' && Array.isArray(window.__eastSleeperPath) && window.__eastSleeperPath.length >= 3)
    ? window.__eastSleeperPath
    : [[24.75, -16.0], [25.55, -18.5], [26.35, -22.0], [25.45, -26.2], [26.25, -30.5], [25.70, -34.2], [25.35, -36.5]];
  ctx.save();
  ctx.beginPath();
  sleeperPts.forEach(([sx, sz], idx) => {
    const [px, py] = mapToCanvas(sx, sz);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = isDark ? 'rgba(225, 220, 206, 0.55)' : 'rgba(240, 236, 226, 0.95)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = isDark ? 'rgba(138, 108, 86, 0.85)' : 'rgba(84, 65, 52, 0.85)';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([1.3, 1.8]);
  ctx.stroke();
  ctx.restore();

  // 5) 手绘林荫树冠点阵（联动春夏秋冬天气色调）
  const treeSpots = [
    [13.2, 92], [13.2, 82], [13.2, 72], [13.2, 62],
    [21.8, 92], [21.8, 82], [21.8, 72],
    [-26.2, 34], [-26.2, 22], [-26.2, 8], [-26.2, -6],
    [25.5, 22], [25.5, -14], [25.5, -30],
    [-12, 62], [0, 62], [11, 62],
    [-44, -42], [-46, -24], [38, 102], [41, 90],
  ];
  ctx.fillStyle = pal.tree;
  for (const [tx, tz] of treeSpots) {
    const [cx, cy] = mapToCanvas(tx, tz);
    ctx.beginPath();
    ctx.arc(cx, cy, 3.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6) 300 米标准田径场（真实直道 + 两端半圆弯道 + 条纹绿茵内场 + 球场白线）
  {
    const [cx, cy] = mapToCanvas(0, 0);
    const [rw, rh] = sizeToCanvas(31, 64);
    const rx = rw * 0.5, ry = rh * 0.5;
    // 外阴影
    ctx.save();
    stadiumPath(ctx, cx + 1.4, cy + 1.8, rx, ry);
    ctx.fillStyle = pal.shadow;
    ctx.fill();
    // 赤陶红跑道
    stadiumPath(ctx, cx, cy, rx, ry);
    ctx.fillStyle = pal.track;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.55)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 内场草坪 + 条纹
    const irx = rx - 4.2, iry = ry - 4.8;
    stadiumPath(ctx, cx, cy, irx, iry);
    ctx.fillStyle = pal.turfA;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = pal.turfB;
    for (let sy = cy - iry; sy < cy + iry; sy += 7.5) {
      ctx.fillRect(cx - irx, sy, irx * 2, 3.7);
    }
    ctx.restore();

    // 足球场中线、中圈与南北禁区
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx - irx + 1.5, cy);
    ctx.lineTo(cx + irx - 1.5, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(cx - 7.5, cy - iry + 4, 15, 5.5);
    ctx.strokeRect(cx - 7.5, cy + iry - 9.5, 15, 5.5);
    ctx.restore();
  }

  // 7) 中学部北十字喷水池（八角碧蓝水池）
  {
    const [fx, fy] = mapToCanvas(-0.5, 36.8);
    ctx.fillStyle = pal.water;
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 8) 小学部西侧蓝色小操场 & 独栋大小实验楼（辅助建筑轮廓，增强校园真实度）
  {
    const drawAux = (x, z, w, d, col, r = 2) => {
      const [px, py] = mapToCanvas(x, z);
      const [rw, rh] = sizeToCanvas(w, d);
      roundRectPath(ctx, px - rw / 2 + 1, py - rh / 2 + 1.3, rw, rh, r);
      ctx.fillStyle = pal.shadow;
      ctx.fill();
      roundRectPath(ctx, px - rw / 2, py - rh / 2, rw, rh, r);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = pal.roofEdge;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };
    drawAux(-43, 6.2, 12.5, 14, isDark ? '#2B5674' : '#5F99C0', 2); // 小操场
    drawAux(-45, 18.2, 8.2, 8.0, isDark ? '#6D7A84' : '#B8B0A0', 2); // 小实验楼
    drawAux(-45, 33.5, 11.5, 14.5, isDark ? '#687480' : '#AFA799', 2); // 工字大实验楼
  }

  // 9) 2.5D 立体投影主建筑群（含特征轮廓：音乐厅白球顶、女宿L形、泳池六泳道、篮球场4片、小卖部红白棚）
  for (const p of visiblePois) {
    const [px, py] = mapToCanvas(p.x, p.z);
    const [rawW, rawH] = sizeToCanvas(p.w, p.d);
    const bw = Math.max(12, rawW);
    const bh = Math.max(8.5, rawH);
    const isSel = selectedPoi && selectedPoi.id === p.id;
    const isHov = hoveredPoi && hoveredPoi.id === p.id;

    if (p.id === 'track') {
      if (isSel || isHov) {
        const [rw, rh] = sizeToCanvas(31, 64);
        ctx.save();
        stadiumPath(ctx, px, py, rw * 0.5 + 2.5, rh * 0.5 + 2.5);
        ctx.strokeStyle = isSel ? '#F5BE42' : 'rgba(245, 190, 66, 0.72)';
        ctx.lineWidth = isSel ? 2.2 : 1.4;
        ctx.stroke();
        ctx.restore();
      }
      continue;
    }

    if (p.id === 'avenue') {
      if (isSel || isHov) {
        roundRectPath(ctx, px - bw / 2 - 2, py - bh / 2 - 2, bw + 4, bh + 4, 4);
        ctx.strokeStyle = isSel ? '#F5BE42' : 'rgba(45, 125, 99, 0.65)';
        ctx.lineWidth = isSel ? 2 : 1.3;
        ctx.stroke();
      }
      continue;
    }

    ctx.save();
    // 统一建筑东南投影
    roundRectPath(ctx, px - bw / 2 + 1.5, py - bh / 2 + 2.0, bw, bh, 3.2);
    ctx.fillStyle = pal.shadow;
    ctx.fill();

    // 按标志性建筑画特征形态
    if (p.id === 'pool') {
      if (isOldEra) {
        // 昔日六泳道碧蓝露天老泳池
        roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh, 3.5);
        ctx.fillStyle = isDark ? '#2B404C' : '#F3EEE3';
        ctx.fill();
        roundRectPath(ctx, px - bw / 2 + 2, py - bh / 2 + 2, bw - 4, bh - 4, 2.5);
        ctx.fillStyle = pal.water;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.lineWidth = 0.65;
        for (let k = 1; k <= 4; k++) {
          const lx = px - bw / 2 + 2 + ((bw - 4) * k) / 5;
          ctx.beginPath(); ctx.moveTo(lx, py - bh / 2 + 3); ctx.lineTo(lx, py + bh / 2 - 3); ctx.stroke();
        }
      } else {
        // 今日下沉图书馆（木格栅主楼 + 湖蓝顶阅览厅）
        roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh, 3.5);
        ctx.fillStyle = isDark ? '#705D4B' : '#B9926A';
        ctx.fill();
        roundRectPath(ctx, px - bw / 2 + bw * 0.44, py - bh / 2 + 2, bw * 0.52, bh * 0.46, 2.2);
        ctx.fillStyle = pal.water;
        ctx.fill();
      }
    } else if (p.id === 'pond') {
      // 女生公寓弯月碧蓝水池
      ctx.beginPath();
      ctx.ellipse(px, py, bw * 0.52, bh * 0.52, -0.18, 0, Math.PI * 2);
      ctx.fillStyle = pal.water;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    } else if (p.id === 'bball') {
      // 北区 4 片标准篮球场
      roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh, 2.8);
      ctx.fillStyle = isDark ? '#6D3C34' : '#C5644F';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.58)';
      ctx.lineWidth = 0.7;
      for (let i = 1; i < 4; i++) {
        const cx = px - bw / 2 + (bw * i) / 4;
        ctx.beginPath(); ctx.moveTo(cx, py - bh / 2 + 1.5); ctx.lineTo(cx, py + bh / 2 - 1.5); ctx.stroke();
      }
      ctx.strokeRect(px - bw / 2 + 1.5, py - bh / 2 + 1.5, bw - 3, bh - 3);
    } else if (p.id === 'shop') {
      // 校园小卖部（醒目砖红 + 昔日红白遮阳棚条纹）
      roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh, 3);
      ctx.fillStyle = isOldEra ? '#D44937' : '#4E7482';
      ctx.fill();
      if (isOldEra) {
        ctx.fillStyle = 'rgba(255, 250, 240, 0.76)';
        for (let sx = -bw / 2 + 2; sx < bw / 2 - 2; sx += 4.5) {
          ctx.fillRect(px + sx, py - bh / 2, 2.0, 2.6);
        }
      } else {
        ctx.fillStyle = '#E05744';
        ctx.fillRect(px - bw / 2, py - bh / 2, bw, 2.4);
      }
    } else if (p.id === 'hall') {
      // 音乐厅（深暖方楼 + 南端经典白色大圆球顶）
      roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh * 0.76, 3);
      ctx.fillStyle = isDark ? '#8C6A4F' : '#B77D52';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py + bh * 0.28, Math.min(bw, bh) * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#DCE2E8' : '#FAF6EE';
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 102, 74, 0.45)';
      ctx.lineWidth = 0.85;
      ctx.stroke();
    } else if (p.id === 'dormF') {
      // 女生公寓 L 形屋顶轮廓
      const x0 = px - bw / 2, y0 = py - bh / 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + bw, y0);
      ctx.lineTo(x0 + bw, y0 + bh);
      ctx.lineTo(x0 + bw * 0.45, y0 + bh);
      ctx.lineTo(x0 + bw * 0.45, y0 + bh * 0.44);
      ctx.lineTo(x0, y0 + bh * 0.44);
      ctx.closePath();
      ctx.fillStyle = isSel ? '#C84E3B' : p.col;
      ctx.fill();
      ctx.strokeStyle = pal.roofEdge;
      ctx.lineWidth = 0.85;
      ctx.stroke();
    } else {
      // 其余标准建筑（微圆角屋顶 + 浅色屋檐高光边 + 屋脊细线）
      roundRectPath(ctx, px - bw / 2, py - bh / 2, bw, bh, 3.2);
      ctx.fillStyle = isSel ? '#C84E3B' : p.col;
      ctx.fill();
      ctx.strokeStyle = pal.roofEdge;
      ctx.lineWidth = 0.85;
      ctx.stroke();
      // 屋脊中线细节
      ctx.strokeStyle = 'rgba(255, 252, 244, 0.26)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      if (bw >= bh) {
        ctx.moveTo(px - bw * 0.36, py);
        ctx.lineTo(px + bw * 0.36, py);
      } else {
        ctx.moveTo(px, py - bh * 0.36);
        ctx.lineTo(px, py + bh * 0.36);
      }
      ctx.stroke();
    }

    // 选中 / 悬停外光晕描边
    if (isSel || isHov) {
      const pulse = isSel ? (0.72 + 0.28 * Math.sin((nowMs || 0) * 0.006)) : 0.75;
      roundRectPath(ctx, px - bw / 2 - 2.2, py - bh / 2 - 2.2, bw + 4.4, bh + 4.4, 4.5);
      ctx.strokeStyle = isSel ? `rgba(245, 190, 66, ${pulse.toFixed(2)})` : 'rgba(245, 190, 66, 0.65)';
      ctx.lineWidth = isSel ? 2.2 : 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }
  } // end hand-drawn base branch

  // 10) 10 位楼前向导 NPC 精致圆点（白描边，目标点带柔红光环）
  if (npcs && npcs.length) {
    for (const npc of npcs) {
      const [nx, ny] = mapToCanvas(npc.x, npc.z);
      const isTgt = npcQuestTargetId === npc.id;
      const isMet = metNpcs && metNpcs.has(npc.id);
      if (isTgt) {
        const pr = 5.2 + Math.sin((nowMs || 0) * 0.007) * 1.3;
        ctx.fillStyle = 'rgba(217, 78, 59, 0.28)';
        ctx.beginPath(); ctx.arc(nx, ny, pr, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = isTgt ? '#D94E3B' : (isMet ? '#2D8A6B' : '#E8AE2E');
      ctx.strokeStyle = pal.dotRing;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(nx, ny, isTgt ? 3.3 : 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 10b) v92 纯静态「校园记忆地图」地标记忆标点（有经审核故事亮琥珀金气泡，征集中显示柔和素雅圆环）
  if (showMemoryPins && Array.isArray(memoryPins) && memoryPins.length) {
    ctx.save();
    for (const pin of memoryPins) {
      const [px, py] = mapToCanvas(pin.x, pin.z);
      const bx = px + 6;
      const by = py - 6;
      if (pin.count > 0) {
        ctx.fillStyle = '#D9822B';
        ctx.strokeStyle = '#FFFDF8';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(bx, by, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        ctx.font = '700 6.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pin.count > 9 ? '9+' : String(pin.count), bx, by + 0.4);
      } else {
        ctx.fillStyle = isDark ? 'rgba(244, 212, 146, 0.20)' : 'rgba(168, 70, 44, 0.14)';
        ctx.strokeStyle = isDark ? 'rgba(244, 212, 146, 0.72)' : 'rgba(168, 70, 44, 0.62)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 11) 动态流光导航金线 + 终点定位水滴标
  if (activeNavGoal) {
    const [sx, sy] = mapToCanvas(playerX, playerZ);
    const [gx, gy] = mapToCanvas(activeNavGoal.x, activeNavGoal.z);
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 184, 46, 0.34)';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(gx, gy); ctx.stroke();

    ctx.strokeStyle = '#E89B14';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([5, 3.5]);
    ctx.lineDashOffset = -((nowMs || 0) * 0.018);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(gx, gy); ctx.stroke();
    ctx.setLineDash([]);

    const pulseR = 6.2 + Math.sin((nowMs || 0) * 0.008) * 1.5;
    ctx.fillStyle = 'rgba(232, 155, 20, 0.28)';
    ctx.beginPath(); ctx.arc(gx, gy, pulseR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E89B14';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(gx, gy, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 12) 高对比防重叠中文短名标签（柔和纸色外描边，保证任何底色都一清二楚）
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const p of visiblePois) {
    const [px, py] = mapToCanvas(p.x, p.z);
    const [ox, oy] = LABEL_OFFSETS[p.id] || [0, 0];
    const label = (!isOldEra && p.newName) ? p.newName : p.name;
    const isSel = selectedPoi && selectedPoi.id === p.id;
    const isShop = p.id === 'shop';
    ctx.font = `${isSel || isShop ? '700' : '600'} ${isSel ? 9.5 : 8.8}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.lineWidth = isSat ? 3.2 : 3.0;
    ctx.strokeStyle = isSat ? 'rgba(12, 18, 22, 0.90)' : pal.labelHalo;
    ctx.strokeText(label, px + ox, py + oy);
    ctx.fillStyle = isSat
      ? (isSel ? '#FFE07A' : (isShop ? '#FFB5A4' : '#FFFDF8'))
      : (isSel ? (isDark ? '#FFD870' : '#A62D1F') : (isShop && !isDark ? '#8E2318' : pal.labelText));
    ctx.fillText(label, px + ox, py + oy);
  }
  ctx.restore();

  // 13) 当前位置定位点 + 径向渐变柔光视角扇形锥
  {
    const [mx, my] = mapToCanvas(playerX, playerZ);
    const canvasAng = Math.atan2(Math.cos(viewAng), Math.sin(viewAng));
    const coneR = walkOn ? 25 : 28;
    ctx.save();
    const grad = ctx.createRadialGradient(mx, my, 2, mx, my, coneR);
    grad.addColorStop(0, isSat ? 'rgba(255, 224, 118, 0.56)' : pal.coneStart);
    grad.addColorStop(1, isSat ? 'rgba(255, 224, 118, 0.0)' : pal.coneEnd);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.arc(mx, my, coneR, canvasAng - 0.50, canvasAng + 0.50);
    ctx.closePath();
    ctx.fill();

    // 呼吸脉冲外圈
    const haloR = 7.4 + Math.sin((nowMs || 0) * 0.005) * 1.4;
    ctx.fillStyle = 'rgba(184, 74, 57, 0.24)';
    ctx.beginPath(); ctx.arc(mx, my, haloR, 0, Math.PI * 2); ctx.fill();

    // 朱砂定位核心点
    ctx.fillStyle = '#C44533';
    ctx.strokeStyle = pal.dotRing;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(mx, my, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 14) 右上角精致复古双色罗盘指北针（内置 N 徽，绝不压校园围墙线）
  {
    const cx = W - 16, cy = 16;
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(20, 26, 30, 0.84)' : 'rgba(255, 252, 245, 0.90)';
    ctx.strokeStyle = pal.compassRing;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 北指针（朱砂红）
    ctx.fillStyle = '#C64432';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6.2);
    ctx.lineTo(cx + 2.2, cy);
    ctx.lineTo(cx - 2.2, cy);
    ctx.closePath();
    ctx.fill();
    // 南指针（墨绿）
    ctx.fillStyle = isDark ? '#78B6A0' : '#244F45';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 6.2);
    ctx.lineTo(cx + 2.2, cy);
    ctx.lineTo(cx - 2.2, cy);
    ctx.closePath();
    ctx.fill();
    // 中心点
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(cx, cy, 1.1, 0, Math.PI * 2); ctx.fill();
    // 左侧小巧字母 N（清晰不压右侧边线）
    if (isSat) {
      ctx.fillStyle = 'rgba(14, 20, 24, 0.72)';
      roundRectPath(ctx, cx - 22, cy - 6, 11, 12, 4);
      ctx.fill();
    }
    ctx.fillStyle = isSat ? '#FFFDF8' : pal.compassText;
    ctx.font = '700 7.5px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx - 13.5, cy);
    ctx.restore();
  }

  // 15) 左下角 25m 迷你比例尺
  {
    const sx = 12, sy = H - 10;
    const bar25 = (25 / WORLD_SPAN_X) * INNER_W;
    ctx.save();
    if (isSat) {
      ctx.fillStyle = 'rgba(14, 20, 24, 0.68)';
      roundRectPath(ctx, sx - 4, sy - 9.5, bar25 + 30, 13.5, 5);
      ctx.fill();
    }
    ctx.strokeStyle = isSat ? '#FFFDF8' : pal.scaleText;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3);
    ctx.lineTo(sx, sy);
    ctx.lineTo(sx + bar25, sy);
    ctx.lineTo(sx + bar25, sy - 3);
    ctx.stroke();
    ctx.fillStyle = isSat ? '#FFFDF8' : pal.scaleText;
    ctx.font = '600 7.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('25m', sx + bar25 + 3, sy - 0.5);
    ctx.restore();
  }

  ctx.restore();
}
