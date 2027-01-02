// 成都盐外 · 个人专属校园回忆册 · 高清纪念卡绘制器（v93 按需注入霞鹜文楷）
// 纯 Canvas 2D 绘制，不依赖 Three.js，不加载 3D 场景，默认使用校园建筑实景避免未经授权个人肖像。
import { ensureWenKaiFont } from './font-loader.js?v=93';

export const CARD_TEMPLATES = [
  {
    id: 'gate',
    name: '校门纪念卡',
    desc: '对应年代校门主视觉 · 暖纸毕业册排版',
  },
  {
    id: 'avenue',
    name: '梧桐大道纪念卡',
    desc: '林荫大道竖构图 · 胶片与印章质感',
  },
  {
    id: 'collage',
    name: '校园时光纪念卡',
    desc: '四格校园地标拼贴 · 收藏整段盐外青春',
  },
];

export const CARD_SIZES = [
  { id: '3x4', label: '竖版 1080×1440', width: 1080, height: 1440 },
  { id: '9x16', label: '长图 1080×1920', width: 1080, height: 1920 },
];

function loadImageSafe(src) {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** 居中裁切铺满目标矩形，绝不拉伸变形 */
function drawCoverImage(ctx, img, x, y, w, h, radius = 0) {
  ctx.save();
  if (radius > 0) {
    roundedRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const ir = img.naturalWidth / img.naturalHeight;
    const br = w / h;
    let dw = w, dh = h, dx = x, dy = y;
    if (ir > br) {
      dh = h;
      dw = h * ir;
      dx = x - (dw - w) / 2;
    } else {
      dw = w;
      dh = w / ir;
      dy = y - (dh - h) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#244F45');
    grad.addColorStop(1, '#3A6B5E');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** 绘制暖纸纸张颗粒纹理 */
function drawWarmPaperBackground(ctx, W, H) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#FBF7EE');
  grad.addColorStop(0.55, '#F6F0E3');
  grad.addColorStop(1, '#EFE7D6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 柔和纸纹微点（确定性伪随机，不闪动）
  ctx.save();
  ctx.fillStyle = 'rgba(130, 110, 82, 0.045)';
  let seed = 20020901;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 620; i++) {
    const px = rand() * W;
    const py = rand() * H;
    const sz = 1 + rand() * 2.2;
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.restore();

  // 双层经典纪念册边框
  ctx.save();
  ctx.strokeStyle = 'rgba(36, 79, 69, 0.22)';
  ctx.lineWidth = 3;
  roundedRectPath(ctx, 34, 34, W - 68, H - 68, 22);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(168, 72, 54, 0.16)';
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, 48, 48, W - 96, H - 96, 16);
  ctx.stroke();
  ctx.restore();
}

/** 绘制中文自动换行文本，返回结束 y */
function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, align = 'left') {
  const lines = [];
  const paragraphs = String(text || '').split('\n');
  for (const para of paragraphs) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  ctx.textAlign = align;
  let curY = y;
  for (const ln of lines) {
    ctx.fillText(ln, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/** 绘制角落红印章 */
function drawRedStamp(ctx, cx, cy, lines) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.08);
  const w = 112, h = 112;
  ctx.strokeStyle = '#A84836';
  ctx.lineWidth = 4;
  roundedRectPath(ctx, -w / 2, -h / 2, w, h, 12);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  roundedRectPath(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 8);
  ctx.stroke();
  ctx.fillStyle = '#A84836';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "YanwaiSerif", "Songti SC", "STSong", serif';
  ctx.fillText(lines[0] || '成都', 0, -18);
  ctx.fillText(lines[1] || '盐外', 0, 18);
  ctx.restore();
}

function drawFooter(ctx, W, H, span) {
  const fy = H - 108;
  ctx.save();
  ctx.strokeStyle = 'rgba(36, 79, 69, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(82, fy - 28);
  ctx.lineTo(W - 82, fy - 28);
  ctx.stroke();

  ctx.fillStyle = '#244F45';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 27px "YanwaiSerif", "Songti SC", "STSong", serif';
  ctx.fillText('成都盐外 · 时光影集', 82, fy + 8);

  ctx.fillStyle = '#6A655A';
  ctx.font = '400 21px "YanwaiWenkai", "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('fahaxiki67.github.io/chengdu-yanwai', 82, fy + 40);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#8B5A3C';
  ctx.font = '500 22px "YanwaiWenkai", "PingFang SC", sans-serif';
  ctx.fillText(`${span.stageLabel} · ${span.fromStr} 至 ${span.toStr}`, W - 82, fy + 24);
  ctx.restore();
}

function getTemplateImages(templateId, span) {
  const oldGate = 'photos/landmarks/lm_010.webp';
  const newGate = 'photos/landmarks/lm_002.webp';
  const avenue = 'photos/landmarks/lm_054.webp';
  const hall = 'photos/landmarks/lm_030.webp';
  const pool = 'photos/landmarks/lm_026.webp';
  const lib = 'photos/landmarks/lm_018.webp';
  const corridor = 'photos/landmarks/lm_056.webp';
  const playground = 'photos/landmarks/lm_040.webp';

  const gateImg = span.startYear <= 2018 ? oldGate : newGate;
  if (templateId === 'gate') return [gateImg];
  if (templateId === 'avenue') return [avenue];
  // 校园时光 4 图拼贴（全部使用建筑/校园环境实拍，避开未经授权的个人特写）
  return [
    gateImg,
    avenue,
    span.hasOldPool ? pool : lib,
    span.hasOldPool ? corridor : playground,
  ];
}

/**
 * 渲染高清个人纪念卡（支持 1080×1440 与 1080×1920，三套模板）
 * 返回 { dataUrl, width, height, templateId, sizeId, filename }
 */
export async function renderPersonalMemoryCard({
  span,
  templateId = 'gate',
  sizeId = '3x4',
  customNote = '',
} = {}) {
  // 按需动态注入霞鹜文楷并等待字体就绪，避免首屏加载负担与回退错算
  try { await ensureWenKaiFont(); } catch {}
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch {}
  }

  const sizeObj = CARD_SIZES.find((s) => s.id === sizeId) || CARD_SIZES[0];
  const W = sizeObj.width;
  const H = sizeObj.height;
  const isTall = H > 1500;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  drawWarmPaperBackground(ctx, W, H);

  const imgSrcs = getTemplateImages(templateId, span);
  const imgs = await Promise.all(imgSrcs.map((s) => loadImageSafe(s)));

  // 顶部栏标识
  ctx.save();
  ctx.fillStyle = '#244F45';
  ctx.font = '600 24px "YanwaiWenkai", "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('成都市盐道街中学外语学校 · 校友时光纪念卡', 82, 102);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A84836';
  ctx.font = '700 24px "YanwaiSerif", "Songti SC", serif';
  ctx.fillText('NO. 76', W - 82, 102);
  ctx.restore();

  if (templateId === 'gate') {
    const photoX = 82, photoY = 136, photoW = W - 164;
    const photoH = isTall ? 880 : 620;

    // 拍立得白底照片框
    ctx.save();
    ctx.shadowColor = 'rgba(30, 36, 30, 0.14)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    roundedRectPath(ctx, photoX - 18, photoY - 18, photoW + 36, photoH + 62, 16);
    ctx.fill();
    ctx.restore();

    drawCoverImage(ctx, imgs[0], photoX, photoY, photoW, photoH, 8);

    // 照片框底角日期印章
    ctx.save();
    ctx.fillStyle = '#7A7265';
    ctx.font = '500 22px "YanwaiWenkai", "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(span.startYear <= 2018 ? '机场路土桥段76号 · 昔日老校门' : '机场路土桥段76号 · 牌坊校门', photoX + photoW - 4, photoY + photoH + 30);
    ctx.restore();

    const textTop = photoY + photoH + (isTall ? 150 : 122);
    ctx.fillStyle = '#1D3E35';
    ctx.font = '700 66px "YanwaiSerif", "Songti SC", "STSong", serif';
    ctx.textAlign = 'left';
    ctx.fillText(span.coverTitle, 84, textTop);

    ctx.fillStyle = '#A84836';
    ctx.font = '700 44px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText(span.rangeText, 84, textTop + 68);

    ctx.fillStyle = '#4B473F';
    ctx.font = '500 30px "YanwaiWenkai", "PingFang SC", sans-serif';
    ctx.fillText('成都盐道街中学外语学校', 84, textTop + 128);

    const quote = customNote.trim() || '那年，我们从这里走进来。';
    ctx.fillStyle = '#2A332E';
    ctx.font = '400 34px "YanwaiWenkai", "PingFang SC", sans-serif';
    drawWrappedText(ctx, quote, 84, textTop + (isTall ? 210 : 192), W - 260, 50, 'left');

    drawRedStamp(ctx, W - 156, textTop + 60, ['盐外', '记忆']);
  } else if (templateId === 'avenue') {
    // 梧桐大道纪念卡：上部诗意文案 + 胶片边大竖图
    const topY = isTall ? 210 : 186;
    ctx.fillStyle = '#1D3E35';
    ctx.font = '700 54px "YanwaiSerif", "Songti SC", serif';
    const quoteLines = customNote.trim()
      ? customNote.trim()
      : `有一条路，\n我走了${span.durationText}，\n却记了好多年。`;
    const afterTextY = drawWrappedText(ctx, quoteLines, 84, topY, W - 220, 74, 'left');

    ctx.fillStyle = '#A84836';
    ctx.font = '700 34px "YanwaiSerif", "Songti SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${span.rangeText}  ·  成都盐外`, 84, afterTextY + 22);

    drawRedStamp(ctx, W - 148, topY + 56, ['梧桐', '大道']);

    const frameY = afterTextY + (isTall ? 78 : 58);
    const frameH = H - frameY - 178;
    const frameX = 82;
    const frameW = W - 164;

    ctx.save();
    ctx.shadowColor = 'rgba(24, 34, 30, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#21352F';
    roundedRectPath(ctx, frameX - 14, frameY - 14, frameW + 28, frameH + 28, 16);
    ctx.fill();
    ctx.restore();

    drawCoverImage(ctx, imgs[0], frameX, frameY, frameW, frameH, 10);

    // 右下角柔和暖纸角标（按真实字宽自适应防贴边）
    ctx.save();
    const aveTag = '机场路土桥段76号 · 梧桐林荫道';
    ctx.font = '600 22px "YanwaiWenkai", "PingFang SC", sans-serif';
    const tagW = Math.ceil(ctx.measureText(aveTag).width) + 46;
    const tagX = frameX + frameW - tagW - 18;
    const tagY = frameY + frameH - 62;
    ctx.fillStyle = 'rgba(251, 247, 238, 0.92)';
    roundedRectPath(ctx, tagX, tagY, tagW, 44, 22);
    ctx.fill();
    ctx.fillStyle = '#244F45';
    ctx.textAlign = 'center';
    ctx.fillText(aveTag, tagX + tagW / 2, tagY + 29);
    ctx.restore();
  } else {
    // 校园时光四格拼贴纪念卡
    const gridX = 82, gridY = 144, gridW = W - 164;
    const gap = 20;
    const cellW = (gridW - gap) / 2;
    const cellH = isTall ? 430 : 320;
    const labels = [
      span.startYear <= 2018 ? '老校门' : '牌坊校门',
      '梧桐大道',
      span.hasOldPool ? '露天老泳池' : '下沉图书馆',
      span.hasOldPool ? '蓝色长廊' : '300米田径场',
    ];

    for (let i = 0; i < 4; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = gridX + col * (cellW + gap);
      const cy = gridY + row * (cellH + gap);

      ctx.save();
      ctx.shadowColor = 'rgba(28, 34, 30, 0.12)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#FFFFFF';
      roundedRectPath(ctx, cx - 8, cy - 8, cellW + 16, cellH + 16, 14);
      ctx.fill();
      ctx.restore();

      drawCoverImage(ctx, imgs[i], cx, cy, cellW, cellH, 8);

      ctx.save();
      ctx.fillStyle = 'rgba(24, 42, 36, 0.72)';
      roundedRectPath(ctx, cx + 12, cy + cellH - 46, 152, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#FBF7EE';
      ctx.textAlign = 'center';
      ctx.font = '500 20px "YanwaiWenkai", "PingFang SC", sans-serif';
      ctx.fillText(labels[i], cx + 88, cy + cellH - 22);
      ctx.restore();
    }

    const textY = gridY + cellH * 2 + gap + (isTall ? 150 : 112);
    ctx.fillStyle = '#1D3E35';
    ctx.textAlign = 'center';
    ctx.font = '700 54px "YanwaiSerif", "Songti SC", serif';
    const titleQuote = customNote.trim() || '我的青春，曾经在这里。';
    drawWrappedText(ctx, titleQuote, W / 2, textY, W - 180, 68, 'center');

    ctx.fillStyle = '#A84836';
    ctx.font = '700 40px "YanwaiSerif", "Songti SC", serif';
    ctx.fillText(span.rangeText, W / 2, textY + (isTall ? 116 : 86));

    ctx.fillStyle = '#554F45';
    ctx.font = '500 28px "YanwaiWenkai", "PingFang SC", sans-serif';
    ctx.fillText(`机场路土桥段76号  ·  ${span.coverTitle}`, W / 2, textY + (isTall ? 174 : 138));
  }

  drawFooter(ctx, W, H, span);

  const dataUrl = canvas.toDataURL('image/png');
  const filename = `成都盐外_${span.coverTitle}_${span.startYear}-${span.endYear}_${templateId}_${sizeId}.png`;
  return { dataUrl, width: W, height: H, templateId, sizeId, filename };
}
