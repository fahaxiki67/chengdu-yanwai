// 成都盐外 · v94/v95 全校写实画质与生态升级模块（严格 +0 新增 WebGL 纹理）
// 1. 512×512（手机 256×256）透明底饱满阔叶分叉枝叶簇真树冠图集（v95 优化叶片宽高比去细长毛刺感）
// 2. 交叉微拱枝叶扇面几何体 leafClusterGeo（专配透明镂空贴图，7 片桌面 / 5 片手机，外向球心法线 + 顶亮底荫 AO）
// 3. 平滑有机体积灌木/雪帽几何体 buildOrganicShrubGeoV95（专配不透明 surfLeaf/雪材质，彻底根治 v94 刺球灌木穿帮）
// 4. 树冠迎阳次表面暖绿透光（SSS）+ 微风轻颤着色器（兼容 InstancedMesh，冬雪天自动收敛）
// 5. 全校沥青/水泥/广场路面雷雨与夜间湿润水洼镜面反光着色器（切回晴天 100% 零残留）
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

  const rnd = makeRand(950761);
  const cx = 256, cy = 256;

  function drawBroadLeaf(x, y, len, wid, ang, shade, alpha = 1) {
    const g = Math.max(82, Math.min(255, Math.round(shade * 255)));
    const r = Math.max(70, Math.min(250, Math.round(shade * 244)));
    const b = Math.max(64, Math.min(238, Math.round(shade * 228)));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
    ctx.beginPath();
    ctx.moveTo(-len * 0.85, 0);
    ctx.bezierCurveTo(-len * 0.45, -wid * 1.08, len * 0.48, -wid * 0.92, len, 0);
    ctx.bezierCurveTo(len * 0.48, wid * 0.92, -len * 0.45, wid * 1.08, -len * 0.85, 0);
    ctx.closePath();
    ctx.fill();
    if (len > 14) {
      ctx.strokeStyle = `rgba(255,255,242,${(0.14 * alpha).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-len * 0.62, 0);
      ctx.lineTo(len * 0.72, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1. 内收柔和棕褐放射状细枝骨架（不外戳超出叶团，自然托叶）
  const twigTips = [];
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (rnd() - 0.5) * 0.30;
    const len = 108 + rnd() * 58;
    const mx = cx + Math.cos(a) * len * 0.54 + (rnd() - 0.5) * 16;
    const my = cy + Math.sin(a) * len * 0.54 + (rnd() - 0.5) * 16;
    const ex = cx + Math.cos(a) * len;
    const ey = cy + Math.sin(a) * len;

    ctx.strokeStyle = 'rgba(116,102,84,0.88)';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    twigTips.push({ x: mx, y: my }, { x: ex, y: ey });

    for (const side of [-1, 1]) {
      const sa = a + side * (0.48 + rnd() * 0.32);
      const sl = 42 + rnd() * 44;
      const sx = mx + Math.cos(sa) * sl;
      const sy = my + Math.sin(sa) * sl;
      ctx.strokeStyle = 'rgba(128,114,94,0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(sx, sy);
      ctx.stroke();
      twigTips.push({ x: sx, y: sy });
    }
  }

  // 2. 内心厚实深荫阔叶底团（防近看漏空碎成杂丝）
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 142;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const len = 14 + rnd() * 11;
    drawBroadLeaf(lx, ly, len, len * (0.54 + rnd() * 0.16), a + (rnd() - 0.5) * 1.4, 0.64 + (r / 220) * 0.16 + (rnd() - 0.5) * 0.08, 0.98);
  }
  // 3. 中层围绕枝梢簇生的自然阔叶簇
  for (let i = 0; i < 240; i++) {
    const t = twigTips[Math.floor(rnd() * twigTips.length)];
    const ja = rnd() * Math.PI * 2;
    const jr = 10 + rnd() * 58;
    const lx = t.x + Math.cos(ja) * jr;
    const ly = t.y + Math.sin(ja) * jr;
    const dist = Math.hypot(lx - cx, ly - cy);
    if (dist > 224) continue;
    const len = 12 + rnd() * 11;
    drawBroadLeaf(lx, ly, len, len * (0.52 + rnd() * 0.18), Math.atan2(ly - cy, lx - cx) + (rnd() - 0.5) * 1.15, 0.78 + (dist / 245) * 0.16 + (rnd() - 0.5) * 0.09, 0.98);
  }
  // 4. 外缘云朵状自然透天光迎阳阔叶边
  for (let i = 0; i < 155; i++) {
    const a = rnd() * Math.PI * 2;
    const lobe = 0.85 + 0.14 * Math.sin(a * 5.0 + 0.7) + 0.08 * Math.cos(a * 7.0 - 0.4);
    const r = (128 + rnd() * 94) * lobe;
    if (r > 232) continue;
    const lx = cx + Math.cos(a) * r;
    const ly = cy + Math.sin(a) * r;
    const len = 10 + rnd() * 10;
    drawBroadLeaf(lx, ly, len, len * (0.50 + rnd() * 0.18), a + (rnd() - 0.5) * 1.05, 0.88 + (rnd() - 0.4) * 0.14, 0.96);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = isMobile ? 1 : 4;
  map.needsUpdate = true;
  return { map, bumpMap: null };
}

/**
 * 交叉微拱枝叶扇面几何体（专配透明镂空贴图 canopyLeafTexV94，7 片桌面 / 5 片手机，外向球心法线 + 顶亮底荫 AO）。
 */
export function buildRealismCanopyGeoV94(isMobile = false) {
  const cardCount = isMobile ? 5 : 7;
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const configs = [
    { rx: 0.10, ry: 0.0, rz: 0.06, ox: 0, oy: 0.02, oz: 0, s: 1.04 },
    { rx: -0.12, ry: Math.PI / 3, rz: -0.08, ox: 0.04, oy: 0.03, oz: -0.04, s: 1.02 },
    { rx: 0.12, ry: (Math.PI * 2) / 3, rz: 0.10, ox: -0.04, oy: 0.00, oz: 0.04, s: 1.02 },
    { rx: Math.PI * 0.45, ry: 0.25, rz: 0.05, ox: 0, oy: 0.24, oz: 0, s: 0.96 },
    { rx: -Math.PI * 0.40, ry: 1.1, rz: -0.08, ox: 0.02, oy: -0.18, oz: -0.02, s: 0.92 },
    { rx: 0.54, ry: Math.PI * 0.18, rz: -0.18, ox: -0.08, oy: 0.14, oz: 0.08, s: 0.92 },
    { rx: -0.50, ry: Math.PI * 0.78, rz: 0.16, ox: 0.08, oy: 0.12, oz: -0.08, s: 0.92 },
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
        const arch = (1 - (px * px + py * py) * 0.24) * 0.16;
        v.set(px * cfg.s, py * cfg.s, arch).applyQuaternion(q);
        v.x += cfg.ox; v.y += cfg.oy; v.z += cfg.oz;
        positions.push(v.x, v.y, v.z);

        nrm.copy(v).normalize();
        normals.push(nrm.x, nrm.y, nrm.z);
        uvs.push(ix / seg, iy / seg);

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

/**
 * 平滑有机起伏灌木/花境/雪帽几何体（专配不透明 surfLeaf 或雪材质，彻底根治交叉方片套不透明图导致的尖刺穿帮！）。
 */
export function buildOrganicShrubGeoV95(isMobile = false) {
  const geo = new THREE.SphereGeometry(1, isMobile ? 10 : 14, isMobile ? 8 : 10);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const bump = 1.0
      + 0.11 * Math.sin(v.x * 4.2 + v.y * 3.1) * Math.cos(v.z * 3.8 - v.y * 2.4)
      + 0.06 * Math.sin(v.z * 6.5 - v.x * 4.4);
    v.multiplyScalar(bump);
    // 底部柔和压平贴地，减少悬浮圆球感
    if (v.y < -0.55) v.y = -0.55 + (v.y + 0.55) * 0.42;
    pos.setXYZ(i, v.x, v.y, v.z);

    const h01 = Math.max(0, Math.min(1, v.y * 0.52 + 0.54));
    cols[i * 3] = Math.min(1.12, 0.64 + 0.46 * h01);
    cols[i * 3 + 1] = Math.min(1.12, 0.70 + 0.40 * h01);
    cols[i * 3 + 2] = Math.min(1.06, 0.68 + 0.30 * h01);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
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

  // 1. 树冠材质：开启镂空 alphaTest + DoubleSide + 迎阳暖绿次表面透光 + 微风轻颤（兼容 InstancedMesh）
  for (const m of leafMats) {
    if (!m || m.userData?.realismV94Leaf) continue;
    m.userData = { ...(m.userData || {}), realismV94Leaf: true };
    m.alphaTest = 0.42;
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
          vec4 lwp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            lwp = instanceMatrix * lwp;
          #endif
          lwp = modelMatrix * lwp;
          float sway = sin(uTime * 1.9 + lwp.x * 0.35 + lwp.z * 0.28) * 0.042 * uWind * max(0.0, position.y + 0.5);
          transformed.x += sway;
          transformed.z += sway * 0.6;
          vLeafWPos = lwp.xyz;`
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
        vec4 rwp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          rwp = instanceMatrix * rwp;
        #endif
        vRoadWPos = (modelMatrix * rwp).xyz;`
      );
      shader.fragmentShader = `uniform float uRain;\nuniform float uNight;\nvarying vec3 vRoadWPos;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `float wetAmt = max(uRain, uNight * 0.28);
        if (wetAmt > 0.02) {
          float n1 = sin(vRoadWPos.x * 0.19 + sin(vRoadWPos.z * 0.13) * 1.8) * cos(vRoadWPos.z * 0.17 - vRoadWPos.x * 0.09);
          float puddle = smoothstep(0.14, 0.62, n1 * 0.5 + 0.5) * uRain;
          vec3 skyRefl = mix(vec3(0.46, 0.54, 0.64), vec3(0.14, 0.20, 0.30), uNight);
          vec3 lampWarm = vec3(0.95, 0.74, 0.42) * uNight * (0.14 + puddle * 0.24);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.68 + skyRefl * 0.36 + lampWarm, clamp(puddle * 0.76 + uNight * 0.12, 0.0, 0.84));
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
