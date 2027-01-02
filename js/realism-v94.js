// 成都盐外 · v94 全校写实画质与生态升级模块（吸收蓬溪 v41 / 成理 v48 写实标杆，严格 +0 新增 WebGL 纹理）
// 1. 原地替换 surfLeaf：512×512（手机 256×256）透明底镂空分叉枝叶簇真树冠贴图
// 2. 重构 leafClusterGeo：7 片（手机 5 片）交叉微拱枝叶扇面替代 384 面实心球壳（面数降 70%+，真叶缝透天光 + 顶亮底荫 AO）
// 3. 树冠迎阳次表面暖绿透光（SSS）+ 微风轻颤着色器（冬雪天自动收敛）
// 4. 全校沥青/水泥/广场路面雷雨与夜间湿润水洼镜面反光着色器（切回晴天 100% 零残留）
import * as THREE from 'three';

function makeRand(seedInit = 940076) {
  let s = seedInit >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildRealismLeafTextureV94(isMobile = false) {
  const size = isMobile ? 256 : 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.scale(size / 512, size / 512);
  ctx.clearRect(0, 0, 512, 512);

  const rnd = makeRand(940761);
  const cx = 256, cy = 256;

  function drawLeaf(x, y, len, wid, ang, shade, alpha = 1) {
    const g = Math.max(76, Math.min(255, Math.round(shade * 255)));
    const r = Math.max(66, Math.min(252, Math.round(shade * 246)));
    const b = Math.max(60, Math.min(242, Math.round(shade * 234)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(-len * 0.12, -wid, len, 0);
    ctx.quadraticCurveTo(-len * 0.12, wid, -len, 0);
    ctx.closePath();
    ctx.fill();
    if (len > 15) {
      ctx.strokeStyle = `rgba(255,255,244,${(0.11 * alpha).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.65, 0);
      ctx.lineTo(len * 0.72, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. 中心放射状细枝与二级分叉骨架
  const twigTips = [];
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + (rnd() - 0.5) * 0.28;
    const len = 132 + rnd() * 68;
    const mx = cx + Math.cos(a) * len * 0.52 + (rnd() - 0.5) * 20;
    const my = cy + Math.sin(a) * len * 0.52 + (rnd() - 0.5) * 20;
    const ex = cx + Math.cos(a) * len;
    const ey = cy + Math.sin(a) * len;

    ctx.strokeStyle = 'rgba(102,94,82,0.92)';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    twigTips.push({ x: mx, y: my }, { x: ex, y: ey });

    for (const side of [-1, 1]) {
      const sa = a + side * (0.42 + rnd() * 0.34);
      const sl = 48 + rnd() * 52;
      const sx = mx + Math.cos(sa) * sl;
      const sy = my + Math.sin(sa) * sl;
      ctx.strokeStyle = 'rgba(114,106,92,0.86)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      twigTips.push({ x: sx, y: sy });
    }
  }

  // 2. 内层深荫叶 + 中层主叶簇 + 外缘迎阳锯齿碎叶
  for (let i = 0; i < 160; i++) {
    const t = twigTips[Math.floor(rnd() * twigTips.length)];
    const ja = rnd() * Math.PI * 2;
    const jr = 16 + rnd() * 48;
    const lx = t.x + Math.cos(ja) * jr * 0.72;
    const ly = t.y + Math.sin(ja) * jr * 0.72;
    const dist = Math.hypot(lx - cx, ly - cy);
    if (dist > 226) continue;
    const len = 9 + rnd() * 10;
    drawLeaf(lx, ly, len, len * (0.34 + rnd() * 0.14), Math.atan2(ly - cy, lx - cx) + (rnd() - 0.5) * 1.1, 0.62 + (dist / 240) * 0.14 + (rnd() - 0.5) * 0.08, 0.96);
  }
  for (let i = 0; i < 255; i++) {
    const t = twigTips[Math.floor(rnd() * twigTips.length)];
    const ja = rnd() * Math.PI * 2;
    const jr = 10 + rnd() * 56;
    const lx = t.x + Math.cos(ja) * jr;
    const ly = t.y + Math.sin(ja) * jr;
    const dist = Math.hypot(lx - cx, ly - cy);
    if (dist > 236) continue;
    const len = 9 + rnd() * 11;
    drawLeaf(lx, ly, len, len * (0.32 + rnd() * 0.15), Math.atan2(ly - cy, lx - cx) + (rnd() - 0.5) * 0.95, 0.78 + (dist / 245) * 0.16 + (rnd() - 0.5) * 0.09, 0.98);
  }
  for (let i = 0; i < 165; i++) {
    const a = rnd() * Math.PI * 2;
    const lobe = 0.86 + 0.16 * Math.sin(a * 5.0 + 0.7) + 0.09 * Math.cos(a * 8.0 - 0.4);
    const r = (128 + rnd() * 104) * lobe;
    if (r > 240) continue;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const len = 8 + rnd() * 10;
    drawLeaf(lx, ly, len, len * (0.30 + rnd() * 0.14), a + (rnd() - 0.5) * 0.85, 0.88 + (rnd() - 0.4) * 0.14, 0.96);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = isMobile ? 1 : 4;
  map.needsUpdate = true;
  return { map, bumpMap: null };
}

/**
 * 交叉微拱枝叶扇面几何体（替代 384 面实心球壳，7 片桌面 / 5 片手机，外向球心法线 + 顶亮底荫 AO）。
 */
export function buildRealismCanopyGeoV94(isMobile = false) {
  const cardCount = isMobile ? 5 : 7;
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const configs = [
    { rx: 0.12, ry: 0.0, rz: 0.08, ox: 0, oy: 0.02, oz: 0, s: 0.96 },
    { rx: -0.14, ry: Math.PI / 3, rz: -0.10, ox: 0.05, oy: 0.03, oz: -0.04, s: 0.94 },
    { rx: 0.15, ry: (Math.PI * 2) / 3, rz: 0.12, ox: -0.05, oy: 0.00, oz: 0.05, s: 0.94 },
    { rx: Math.PI * 0.44, ry: 0.25, rz: 0.05, ox: 0, oy: 0.26, oz: 0, s: 0.88 },
    { rx: -Math.PI * 0.38, ry: 1.1, rz: -0.08, ox: 0.03, oy: -0.20, oz: -0.03, s: 0.84 },
    { rx: 0.56, ry: Math.PI * 0.18, rz: -0.22, ox: -0.09, oy: 0.14, oz: 0.08, s: 0.82 },
    { rx: -0.52, ry: Math.PI * 0.78, rz: 0.20, ox: 0.09, oy: 0.12, oz: -0.09, s: 0.82 },
  ];

  const v = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();

  for (let c = 0; c < cardCount; c++) {
    const cfg = configs[c];
    eu.set(cfg.rx, cfg.ry, cfg.rz);
    q.setFromEuler(eu);
    const base = positions.length / 3;
    const seg = 2;
    const step = 2 / seg;
    for (let iy = 0; iy <= seg; iy++) {
      for (let ix = 0; ix <= seg; ix++) {
        const px = -1 + ix * step;
        const py = -1 + iy * step;
        // 中心略外拱形成自然枝叶蓬松体积
        const arch = (1 - (px * px + py * py) * 0.24) * 0.16;
        v.set(px * cfg.s, py * cfg.s, arch).applyQuaternion(q);
        v.x += cfg.ox; v.y += cfg.oy; v.z += cfg.oz;
        positions.push(v.x, v.y, v.z);

        // 球心外向法线，避免交叉片出现锐利暗折缝
        nrm.copy(v).normalize();
        normals.push(nrm.x, nrm.y, nrm.z);
        uvs.push(ix / seg, iy / seg);

        // 顶受阳暖亮、底枝荫微 AO
        const h01 = Math.max(0, Math.min(1, v.y * 0.5 + 0.52));
        const r = 0.68 + 0.44 * h01;
        const g = 0.74 + 0.40 * h01;
        const b = 0.72 + 0.28 * h01;
        colors.push(Math.min(1.16, r), Math.min(1.16, g), Math.min(1.06, b));
      }
    }
    const stride = seg + 1;
    for (let iy = 0; iy < seg; iy++) {
      for (let ix = 0; ix < seg; ix++) {
        const a = base + iy * stride + ix;
        const b = a + 1;
        const d = a + stride;
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

export function installCampusRealismV94({ leafMats = [], roadMats = [], isMobile = false }) {
  const sharedUniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uNight: { value: 0 },
    uWind: { value: 0.35 },
  };

  let patchedLeafCount = 0;
  let patchedRoadCount = 0;

  // 1. 树冠材质：开启镂空 alphaTest + DoubleSide + 迎阳暖绿次表面透光 + 微风轻颤
  for (const m of leafMats) {
    if (!m || m.userData?.realismV94Leaf) continue;
    m.userData = { ...(m.userData || {}), realismV94Leaf: true };
    m.alphaTest = 0.40;
    m.side = THREE.DoubleSide;
    m.roughness = 0.86;
    if (!isMobile) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = sharedUniforms.uTime;
        shader.uniforms.uWind = sharedUniforms.uWind;
        shader.uniforms.uNight = sharedUniforms.uNight;
        shader.vertexShader = `uniform float uTime;\nuniform float uWind;\nvarying vec3 vLeafWPos;\n` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 lwp = modelMatrix * vec4(transformed, 1.0);
          float sway = sin(uTime * 1.9 + lwp.x * 0.35 + lwp.z * 0.28) * 0.045 * uWind * max(0.0, position.y + 0.5);
          transformed.x += sway;
          transformed.z += sway * 0.6;
          vLeafWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
        shader.fragmentShader = `uniform float uNight;\nvarying vec3 vLeafWPos;\n` + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `float sss = clamp(dot(normalize(vec3(0.45, 0.72, 0.42)), normalize(vec3(0.0, 1.0, 0.0))) * 0.5 + 0.5, 0.0, 1.0);
          gl_FragColor.rgb += vec3(0.055, 0.075, 0.025) * sss * (1.0 - uNight * 0.85);
          #include <dithering_fragment>`
        );
      };
    }
    m.needsUpdate = true;
    patchedLeafCount++;
  }

  // 2. 全校道路/广场材质：雷雨与夜间湿润水洼镜面反光（晴天 100% 零残留）
  for (const m of roadMats) {
    if (!m || m.userData?.realismV94Road) continue;
    m.userData = { ...(m.userData || {}), realismV94Road: true };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uRain = sharedUniforms.uRain;
      shader.uniforms.uNight = sharedUniforms.uNight;
      shader.vertexShader = `varying vec3 vRoadWPos;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRoadWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
      shader.fragmentShader = `uniform float uRain;\nuniform float uNight;\nvarying vec3 vRoadWPos;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `float wetAmt = max(uRain, uNight * 0.28);
        if (wetAmt > 0.02) {
          float n1 = sin(vRoadWPos.x * 0.19 + sin(vRoadWPos.z * 0.13) * 1.8) * cos(vRoadWPos.z * 0.17 - vRoadWPos.x * 0.09);
          float puddle = smoothstep(0.18, 0.68, n1 * 0.5 + 0.5) * uRain;
          vec3 skyRefl = mix(vec3(0.42, 0.50, 0.58), vec3(0.14, 0.20, 0.30), uNight);
          vec3 lampWarm = vec3(0.95, 0.74, 0.42) * uNight * (0.12 + puddle * 0.22);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.74 + skyRefl * 0.30 + lampWarm, clamp(puddle * 0.72 + uNight * 0.12, 0.0, 0.80));
        }
        #include <dithering_fragment>`
      );
    };
    m.needsUpdate = true;
    patchedRoadCount++;
  }

  return {
    update({ nowSec = 0, weatherMode = 'sunny', nightK = 0 }) {
      sharedUniforms.uTime.value = nowSec;
      sharedUniforms.uRain.value = weatherMode === 'rain' ? 1.0 : 0.0;
      sharedUniforms.uNight.value = Math.max(0, Math.min(1, Number(nightK) || 0));
      sharedUniforms.uWind.value = weatherMode === 'rain' ? 1.65 : (weatherMode === 'snow' ? 0.15 : 0.52);
    },
    getAudit() {
      return {
        extraTextures: 0,
        patchedLeafCount,
        patchedRoadCount,
        uRain: sharedUniforms.uRain.value,
        uNight: Number(sharedUniforms.uNight.value.toFixed(2)),
      };
    },
  };
}
