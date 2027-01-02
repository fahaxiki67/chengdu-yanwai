// 成都盐外 · v97 微信群老照片寻图征集海报生成器（纯本地 Canvas 2D + 零外网离线 QR 编码器，按需动态加载）
// 严格遵循：不挂站长真名、零 AI 腔、不捏造年份数据、零第三方 API、生成 1080×1680 高清竖版 PNG 适配微信群/朋友圈直发。
import { ensureWenKaiFont } from './font-loader.js?v=93';
import { YANWAI_CONTRIBUTE_FORM_URL, copyPlainText } from './contribute.js?v=97';

export const YANWAI_SITE_URL = 'https://fahaxiki67.github.io/chengdu-yanwai/';

// =========================================================================
// 1. 纯本地离线 ISO/IEC 18004 QR Code Version 4-M (33×33) 编码器（支持 <= 62 字节 ASCII/UTF-8 URL）
// =========================================================================
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(deg) {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function formatBits(ecLevelBits, maskId) {
  const data = (ecLevelBits << 3) | maskId;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

export function encodeQrV4M(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  if (bytes.length > 62) throw new Error(`QR V4-M payload too long: ${bytes.length}`);

  // 1) 位流封装：Mode 0100 + 8-bit 长度 + payload + 终止符 + 字节对齐 + 交替 0xEC / 0x11 填满 64 字节
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxDataBits = 64 * 8;
  const term = Math.min(4, maxDataBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
    cw.push(v);
  }
  let padToggle = 0;
  while (cw.length < 64) {
    cw.push(padToggle === 0 ? 0xec : 0x11);
    padToggle ^= 1;
  }

  // 2) Version 4-M 分 2 块（每块 32 数据码字 + 18 纠错码字），按标准交织
  const b0 = Uint8Array.from(cw.slice(0, 32));
  const b1 = Uint8Array.from(cw.slice(32, 64));
  const e0 = rsRemainder(b0, 18);
  const e1 = rsRemainder(b1, 18);
  const finalBytes = [];
  for (let i = 0; i < 32; i++) { finalBytes.push(b0[i], b1[i]); }
  for (let i = 0; i < 18; i++) { finalBytes.push(e0[i], e1[i]); }

  const stream = [];
  for (const fb of finalBytes) {
    for (let i = 7; i >= 0; i--) stream.push((fb >> i) & 1);
  }
  for (let i = 0; i < 7; i++) stream.push(0); // Version 4 剩余 7 位

  // 3) 放置功能图形（33×33）
  const N = 33;
  const grid = Array.from({ length: N }, () => new Int8Array(N)); // 0=空, 1=黑, -1=白
  const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= N || c < 0 || c >= N) return;
    grid[r][c] = dark ? 1 : -1;
    isFunc[r][c] = 1;
  };
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= N || c < 0 || c >= N) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (isBorder || isCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // 对齐图形 (26, 26)
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setFunc(26 + dr, 26 + dc, dark);
    }
  }
  // 定位定时线
  for (let i = 8; i < N - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
  }
  // 固定黑点 + 预留格式区
  setFunc(N - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunc[8][N - 1 - i]) setFunc(8, N - 1 - i, false);
    if (!isFunc[N - 1 - i][8]) setFunc(N - 1 - i, 8, false);
  }

  // 4) 按之字形填入数据位
  let bitIdx = 0;
  let dirUp = true;
  for (let col = N - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < N; step++) {
      const row = dirUp ? (N - 1 - step) : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[row][c]) {
          grid[row][c] = stream[bitIdx++] ? 1 : -1;
        }
      }
    }
    dirUp = !dirUp;
  }

  // 5) 评估 8 种掩码并择优
  const maskFn = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  const applyFormat = (mat, mId) => {
    const fb = formatBits(0b00, mId); // EC Level M = 00
    const bit = (i) => ((fb >> i) & 1) === 1;
    // 左上角（bit 14 -> 0）
    const topLeftCoords = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
    ];
    for (let i = 0; i < 15; i++) {
      const [r, c] = topLeftCoords[i];
      mat[r][c] = bit(14 - i) ? 1 : -1;
    }
    // 左下 7 位（bit 14..8）+ 右上 8 位（bit 7..0）
    for (let i = 0; i < 7; i++) mat[N - 1 - i][8] = bit(14 - i) ? 1 : -1;
    for (let i = 0; i < 8; i++) mat[8][N - 8 + i] = bit(7 - i) ? 1 : -1;
  };

  const penalty = (mat) => {
    let score = 0;
    for (let r = 0; r < N; r++) {
      let run = 1;
      for (let c = 1; c < N; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < N; c++) {
      let run = 1;
      for (let r = 1; r < N; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let r = 0; r < N - 1; r++) {
      for (let c = 0; c < N - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
      }
    }
    let dark = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mat[r][c] === 1) dark++;
    const diff = Math.abs(Math.round((dark * 100) / (N * N)) - 50);
    score += Math.floor(diff / 5) * 10;
    return score;
  };

  let bestMat = null;
  let bestScore = Infinity;
  for (let mId = 0; mId < 8; mId++) {
    const mat = grid.map((row) => Int8Array.from(row));
    const fn = maskFn[mId];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!isFunc[r][c] && fn(r, c)) mat[r][c] = -mat[r][c];
      }
    }
    applyFormat(mat, mId);
    const sc = penalty(mat);
    if (sc < bestScore) {
      bestScore = sc;
      bestMat = mat;
    }
  }
  return bestMat;
}

// =========================================================================
// 2. 微信群寻图征集海报 Canvas 2D 高清绘制引擎（1080×1680，零外网资源）
// =========================================================================
export const POSTER_COVERS = [
  {
    id: 'gate',
    label: '樱花老校门（暖纸手账风）',
    src: 'photos/landmarks/lm_002.webp',
    caption: '机场路土桥段 76 号 · 春日校门樱花夹道',
  },
  {
    id: 'pool',
    label: '昔日露天老泳池（盛夏记忆风）',
    src: 'photos/landmarks/lm_026.webp',
    caption: '2021 年改建前的六泳道露天老泳池与蓝拱长廊',
  },
];

export const POSTER_QR_TARGETS = [
  {
    id: 'form',
    label: '扫码直接投稿老照片（腾讯文档收集表）',
    url: YANWAI_CONTRIBUTE_FORM_URL,
    qrTitle: '微信长按识别 · 免注册直接传图',
    qrSub: '跳转腾讯文档收集表（结果仅站长可见）',
  },
  {
    id: 'site',
    label: '扫码逛 3D 成都盐外时光影集（网站）',
    url: YANWAI_SITE_URL,
    qrTitle: '微信长按识别 · 逛 3D 盐外时光影集',
    qrSub: '手机直开双年代 3D 校园与 8,374 张照片',
  },
];

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawQrOnCanvas(ctx, url, x, y, size, fg = '#144C42', bg = '#FFFFFF') {
  const mat = encodeQrV4M(url);
  const N = mat.length;
  const quiet = 3;
  const total = N + quiet * 2;
  const cell = size / total;

  ctx.save();
  roundRectPath(ctx, x, y, size, size, 16);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (mat[r][c] === 1) {
        ctx.fillRect(
          Math.floor(x + (c + quiet) * cell),
          Math.floor(y + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
  ctx.restore();
}

function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const chars = [...para];
    let line = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        // 避免把相邻两个英文字母（如 QQ / GPS）硬拆两行
        if (/^[A-Za-z0-9]$/.test(ch) && /[A-Za-z0-9]$/.test(line)) {
          const m = line.match(/([A-Za-z0-9]+)$/);
          if (m && m[1].length < line.length) {
            lines.push(line.slice(0, -m[1].length));
            line = m[1] + ch;
            continue;
          }
        }
        lines.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
  }
  const out = lines.slice(0, maxLines);
  for (let i = 0; i < out.length; i++) {
    ctx.fillText(out[i], x, y + i * lineH);
  }
}

export function buildWechatGroupCopy({ initiator = '', qrTargetId = 'form' } = {}) {
  const who = String(initiator || '').trim();
  const lead = who ? `各位老同学，${who}帮母校校友公益项目转个寻图启事：` : '各位盐外老同学，帮母校校友自发做的公益网站转个寻图启事：';
  const targetLine = qrTargetId === 'site'
    ? `现在手机微信直接点开就能逛 3D 盐外校园、翻 8,374 张校园影像（${YANWAI_SITE_URL}），`
    : `网站里已经汇集了 8,374 张盐外照片和双年代 3D 校园（${YANWAI_SITE_URL}），`;
  return `${lead}${targetLine}唯独 2002–2013 年的老照片目前只存 2 张，男生公寓外景、昔日板房小卖部和双独栋实验楼也还缺实拍。大家要是旧手机、网盘或 QQ 空间里还留着当年的校门、泳池、老教室、旧校刊或校园风景照，长按海报二维码就能直接传（微信免注册，站长审核并清掉定位信息后再入库，也可以只勾选「仅作 3D 建模参考不公开」）。`;
}

export async function renderSeekPosterCanvas(canvas, opts = {}) {
  await ensureWenKaiFont();
  const cover = POSTER_COVERS.find((c) => c.id === opts.coverId) || POSTER_COVERS[0];
  const qrTarget = POSTER_QR_TARGETS.find((q) => q.id === opts.qrTargetId) || POSTER_QR_TARGETS[0];
  const initiator = String(opts.initiator || '').trim().slice(0, 26);

  const W = 1080;
  const H = 1680;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1) 暖宣纸底色与细框装帧
  ctx.fillStyle = '#F7F4EA';
  ctx.fillRect(0, 0, W, H);
  // 极淡温暖顶光晕
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#FBF9F2');
  bgGrad.addColorStop(0.55, '#F5F1E6');
  bgGrad.addColorStop(1, '#EFEAD9');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 典雅双线画框
  ctx.strokeStyle = 'rgba(20, 76, 66, 0.22)';
  ctx.lineWidth = 3;
  roundRectPath(ctx, 28, 28, W - 56, H - 56, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20, 76, 66, 0.10)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, 40, 40, W - 80, H - 80, 20);
  ctx.stroke();

  // 2) 顶部刊头（墨绿徽章 + 校史副标）
  ctx.fillStyle = '#144C42';
  roundRectPath(ctx, 64, 66, 336, 46, 23);
  ctx.fill();
  ctx.fillStyle = '#F7F5ED';
  ctx.font = '600 22px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('成都盐外 · 时光影集寻图令', 94, 89);

  ctx.fillStyle = '#6B7A74';
  ctx.font = '500 22px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('机场路土桥段 76 号 · 2002 建校', W - 68, 89);
  ctx.textAlign = 'left';

  // 3) 主视觉相框（已核实盐外无水印实拍 + 右上朱砂红章）
  const imgX = 64, imgY = 138, imgW = W - 128, imgH = 440;
  ctx.save();
  ctx.shadowColor = 'rgba(20, 52, 44, 0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, imgX, imgY, imgW, imgH, 22);
  ctx.fillStyle = '#FFFDF8';
  ctx.fill();
  ctx.restore();

  const img = await loadImg(cover.src);
  ctx.save();
  roundRectPath(ctx, imgX + 12, imgY + 12, imgW - 24, imgH - 60, 14);
  ctx.clip();
  if (img) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.max((imgW - 24) / iw, (imgH - 60) / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, imgX + 12 + (imgW - 24 - dw) / 2, imgY + 12 + (imgH - 60 - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#DCE5DC';
    ctx.fillRect(imgX + 12, imgY + 12, imgW - 24, imgH - 60);
  }
  ctx.restore();

  // 相片底部温情题注
  ctx.fillStyle = '#53645E';
  ctx.font = '400 22px "YanwaiWenKai", "Kaiti SC", "STKaiti", serif';
  ctx.fillText(cover.caption, imgX + 20, imgY + imgH - 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8B7968';
  ctx.font = '500 20px "PingFang SC", sans-serif';
  ctx.fillText('双年代 3D 校园 · 8,374 张校友影集', imgX + imgW - 20, imgY + imgH - 24);
  ctx.textAlign = 'left';

  // 右上角朱砂砖红圆章
  ctx.save();
  ctx.translate(imgX + imgW - 76, imgY + 76);
  ctx.rotate(-0.14);
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(168, 70, 44, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#FBE8CC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFF9EE';
  ctx.textAlign = 'center';
  ctx.font = '700 22px "Source Han Serif CN", "Songti SC", serif';
  ctx.fillText('校友公益', 0, -11);
  ctx.fillText('寻图征集', 0, 17);
  ctx.restore();

  // 4) 醒目宋体主标题与走心引言
  ctx.fillStyle = '#144C42';
  ctx.font = '700 58px "Source Han Serif CN", "Songti SC", "STSong", serif';
  ctx.fillText('寻找 2002–2013 的成都盐外', 64, 646);

  ctx.fillStyle = '#384D46';
  ctx.font = '400 26px "YanwaiWenKai", "Kaiti SC", "PingFang SC", sans-serif';
  drawWrappedText(
    ctx,
    '站内已收录 2014–2026 年 8,372 张校园影像，唯独建校头十二年（2002 仅存 2 张，2003–2013 共 11 学年暂空）正等校友补齐。翻翻旧相册和 QQ 空间，把当年的盐外留下来。',
    64, 702, W - 128, 38, 3
  );

  // 5) 实盘年份收录进度可视化条
  const barY = 824;
  roundRectPath(ctx, 64, barY, W - 128, 126, 18);
  ctx.fillStyle = '#EFECE0';
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 76, 66, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#213E36';
  ctx.font = '700 24px "PingFang SC", sans-serif';
  ctx.fillText('站内 25 年影像收录实况（8,374 张全量索引已完成）', 92, barY + 34);

  // 三段进度条：2002(2张) | 2003-2013(0张空窗) | 2014-2026(8372张)
  const bx = 92, by = barY + 62, bw = W - 184, bh = 22;
  const w1 = 44, w2 = 380, w3 = bw - w1 - w2 - 12;
  roundRectPath(ctx, bx, by, w1, bh, 8);
  ctx.fillStyle = '#D9822B'; ctx.fill();
  roundRectPath(ctx, bx + w1 + 6, by, w2, bh, 8);
  ctx.fillStyle = 'rgba(168, 70, 44, 0.20)'; ctx.fill();
  ctx.strokeStyle = '#A8462C'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  roundRectPath(ctx, bx + w1 + w2 + 12, by, w3, bh, 8);
  ctx.fillStyle = '#144C42'; ctx.fill();

  ctx.font = '600 19px "PingFang SC", sans-serif';
  ctx.fillStyle = '#A8462C';
  ctx.fillText('2002（2张）   ←  2003–2013 急缺 11 个学年（0 张）', bx, by + 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#144C42';
  ctx.fillText('2014–2026（已收 8,372 张）', bx + bw, by + 44);
  ctx.textAlign = 'left';

  // 6) 四类急缺实拍清单（2×2 卡片）
  ctx.fillStyle = '#A8462C';
  ctx.font = '700 28px "Source Han Serif CN", "Songti SC", serif';
  ctx.fillText('眼下最缺这四类老照片', 64, 996);

  const cards = [
    { num: '01', title: '2002–2013 任意校园照', desc: '老校门、老泳池、教学楼、运动会、旧校刊或蓝白校服留影' },
    { num: '02', title: '男生公寓外立面实拍', desc: '北区男生宿舍清晰外景目前 0 张，欢迎补充不同角度原照' },
    { num: '03', title: '昔日彩钢板房小卖部', desc: '泳池北侧朝向男宿的老小卖部门头、红白遮阳棚与老冰柜' },
    { num: '04', title: '双独栋实验楼与旧貌', desc: '工字大实验楼、小实验楼、绿藤隧道、老食堂或美乐旧影' },
  ];
  const cw = (W - 128 - 24) / 2;
  const ch = 136;
  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 64 + col * (cw + 24);
    const cy = 1026 + row * (ch + 20);
    roundRectPath(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 76, 66, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    roundRectPath(ctx, cx + 18, cy + 20, 44, 34, 9);
    ctx.fillStyle = idx === 0 ? '#A8462C' : '#144C42';
    ctx.fill();
    ctx.fillStyle = '#FFF9EE';
    ctx.font = '700 19px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.num, cx + 40, cy + 37);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#183730';
    ctx.font = '700 24px "PingFang SC", sans-serif';
    ctx.fillText(c.title, cx + 74, cy + 37);

    ctx.fillStyle = '#5B6C66';
    ctx.font = '400 20px "PingFang SC", sans-serif';
    drawWrappedText(ctx, c.desc, cx + 18, cy + 78, cw - 36, 29, 2);
  });

  // 7) 底部墨绿沉稳扫码区（左：离线高清实扫二维码，右：大白话扫码指引 + 隐私承诺）
  const footY = 1334;
  const footH = 264;
  roundRectPath(ctx, 64, footY, W - 128, footH, 22);
  ctx.fillStyle = '#144C42';
  ctx.fill();

  const qrSize = 204;
  drawQrOnCanvas(ctx, qrTarget.url, 94, footY + 30, qrSize, '#144C42', '#FFFDF8');

  const tx = 326;
  ctx.fillStyle = '#FBE8C8';
  ctx.font = '700 30px "PingFang SC", sans-serif';
  ctx.fillText(qrTarget.qrTitle, tx, footY + 60);

  ctx.fillStyle = '#DCECE6';
  ctx.font = '400 22px "PingFang SC", sans-serif';
  ctx.fillText(qrTarget.qrSub, tx, footY + 102);

  ctx.fillStyle = '#B8D4CA';
  ctx.font = '400 20px "PingFang SC", sans-serif';
  drawWrappedText(
    ctx,
    '• 人工核实年代并清除 GPS/设备信息后再入库\n• 可勾选「仅作 3D 建模参考，绝不公开展示」\n• 老校友自发公益维护，非商用，随时可撤下',
    tx, footY + 144, W - tx - 82, 34, 4
  );

  // 底部发起人署名与纯公益小注
  ctx.fillStyle = '#6B7A74';
  ctx.font = '500 20px "PingFang SC", sans-serif';
  const signTxt = initiator ? `发起转发：${initiator} · 盐外校友公益影集` : '盐外老校友自发公益发起 · 欢迎转发给同届微信群';
  ctx.fillText(signTxt, 64, 1630);
  ctx.textAlign = 'right';
  ctx.fillText('fahaxiki67.github.io/chengdu-yanwai', W - 64, 1630);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

// =========================================================================
// 3. 站内按需弹窗（预览 / 换封面 / 换扫码目标 / 自定义届别 / 下载 PNG / 复制微信群文案）
// =========================================================================
let posterModalEl = null;
let lastPosterUrl = '';

export async function openSeekPosterModal(options = {}) {
  let mask = posterModalEl || document.getElementById('seekPosterModal');
  if (!mask) {
    mask = document.createElement('div');
    mask.id = 'seekPosterModal';
    mask.className = 'card-modal seek-poster-modal';
    mask.setAttribute('aria-hidden', 'true');
    mask.setAttribute('role', 'dialog');
    mask.setAttribute('aria-label', '生成成都盐外微信群寻图征集海报');

    const coverOpts = POSTER_COVERS.map((c, idx) => (
      `<button type="button" class="poster-opt-chip${idx === 0 ? ' active' : ''}" data-poster-cover="${c.id}">${c.label}</button>`
    )).join('');
    const qrOpts = POSTER_QR_TARGETS.map((q, idx) => (
      `<button type="button" class="poster-opt-chip${idx === 0 ? ' active' : ''}" data-poster-qr="${q.id}">${q.label}</button>`
    )).join('');

    mask.innerHTML = `
      <div class="card-dialog seek-poster-dialog">
        <div class="card-dialog-head">
          <div>
            <h3>📣 微信群寻图征集海报</h3>
            <p>纯本地高清生成（1080×1680），自带真实可扫二维码，保存后直接发盐外校友群或朋友圈</p>
          </div>
          <button id="seekPosterCloseBtn" type="button" class="btn-icon" aria-label="关闭">✕</button>
        </div>
        <div class="seek-poster-layout">
          <div class="seek-poster-preview-wrap">
            <canvas id="seekPosterCanvas" class="seek-poster-canvas" aria-label="寻图征集海报预览"></canvas>
          </div>
          <div class="seek-poster-controls">
            <div class="poster-field">
              <label>1. 选择海报封面</label>
              <div class="poster-chip-row" id="seekPosterCoverRow">${coverOpts}</div>
            </div>
            <div class="poster-field">
              <label>2. 二维码扫码直达</label>
              <div class="poster-chip-row" id="seekPosterQrRow">${qrOpts}</div>
            </div>
            <div class="poster-field">
              <label for="seekPosterInitiator">3. 发起届别或署名（选填，留空显示校友公益发起）</label>
              <input id="seekPosterInitiator" type="text" maxlength="26" placeholder="如：初2010届校友 / 高2012级二班" autocomplete="off">
            </div>
            <div class="poster-field">
              <label for="seekPosterCopyBox">4. 配套微信群转发大白话</label>
              <textarea id="seekPosterCopyBox" rows="5" readonly></textarea>
            </div>
            <div class="seek-poster-acts">
              <button id="seekPosterDownloadBtn" type="button" class="my-btn-primary">📥 保存高清征集海报（PNG）</button>
              <button id="seekPosterCopyBtn" type="button" class="my-btn-soft">📋 复制群转发文案</button>
            </div>
            <p id="seekPosterStatus" class="seek-poster-status" aria-live="polite"></p>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(mask);
    posterModalEl = mask;

    let curCover = options.coverId || 'gate';
    let curQr = options.qrTargetId || 'form';
    const canvas = mask.querySelector('#seekPosterCanvas');
    const initInp = mask.querySelector('#seekPosterInitiator');
    const copyBox = mask.querySelector('#seekPosterCopyBox');
    const statusEl = mask.querySelector('#seekPosterStatus');

    const refresh = async () => {
      const initiator = initInp.value.trim();
      copyBox.value = buildWechatGroupCopy({ initiator, qrTargetId: curQr });
      statusEl.textContent = '正在绘制高清海报…';
      lastPosterUrl = await renderSeekPosterCanvas(canvas, { coverId: curCover, qrTargetId: curQr, initiator });
      statusEl.textContent = '已就绪（1080×1680 高清图，微信长按海报二维码即可直达）';
    };

    mask.querySelectorAll('[data-poster-cover]').forEach((btn) => {
      btn.addEventListener('click', () => {
        curCover = btn.dataset.posterCover;
        mask.querySelectorAll('[data-poster-cover]').forEach((b) => b.classList.toggle('active', b === btn));
        refresh();
      });
    });
    mask.querySelectorAll('[data-poster-qr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        curQr = btn.dataset.posterQr;
        mask.querySelectorAll('[data-poster-qr]').forEach((b) => b.classList.toggle('active', b === btn));
        refresh();
      });
    });
    let timer = null;
    initInp.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 240);
    });

    mask.querySelector('#seekPosterDownloadBtn').addEventListener('click', () => {
      if (!lastPosterUrl) return;
      const a = document.createElement('a');
      a.download = `成都盐外_老照片寻图征集海报_${curCover}.png`;
      a.href = lastPosterUrl;
      a.click();
      statusEl.textContent = '✓ 已触发保存高清 PNG 海报，可直接发送到盐外校友微信群。';
    });

    mask.querySelector('#seekPosterCopyBtn').addEventListener('click', async () => {
      const ok = await copyPlainText(copyBox.value);
      statusEl.textContent = ok ? '✓ 已复制微信群转发文案，贴到群里配上刚才的海报就行。' : '请长按上方文本框手动复制文案。';
    });

    const close = () => {
      mask.classList.remove('open');
      mask.setAttribute('aria-hidden', 'true');
    };
    mask.querySelector('#seekPosterCloseBtn').addEventListener('click', close);
    mask.addEventListener('click', (e) => { if (e.target === mask) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mask.classList.contains('open')) close(); });

    mask._refreshPoster = refresh;
  }

  if (options.initiator && mask.querySelector('#seekPosterInitiator')) {
    mask.querySelector('#seekPosterInitiator').value = String(options.initiator).slice(0, 26);
  }
  mask.classList.add('open');
  mask.setAttribute('aria-hidden', 'false');
  await mask._refreshPoster();
  return { opened: true, dataUrl: lastPosterUrl };
}
