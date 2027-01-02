// 成都盐外 · v98 电影级校园空气感与自然微光氛围模块（严格 +0 新增 WebGL 纹理）
// 1. 早读/放学斜阳丁达尔体积光柱（跟随统一太阳方向 sunDir、Fresnel 视角边缘柔消、高空俯视自动淡出零穿帮）
// 2. 梧桐大道与校门花园金色光尘浮粒（单 Points 零纹理柔光着色器）
// 3. 夏夜/春夜水畔与绿荫呼吸闪烁萤火虫（单 Points 零纹理柔光着色器，白天/雨雪 100% 隐藏）
// 4. 雷雨天路面水洼落地水花微环（单 InstancedMesh，切晴 100% 零残留）
import * as THREE from 'three';

function makeRand(seedInit = 980760) {
  let s = seedInit >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createCampusAtmosphereV98({ parent, isMobile = false }) {
  const root = new THREE.Group();
  root.name = 'v98AtmosphereRoot';
  root.userData.noBatch = true;
  parent.add(root);

  const rnd = makeRand(9807602);
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  // =========================================================================
  // 1. 清晨/放学斜阳丁达尔体积光柱（严格 +0 纹理，Fresnel 边缘柔化杜绝硬纸片感）
  // =========================================================================
  const beamSpots = isMobile
    ? [
        { x: 17.5, y: 0.62, z: 74.0, rTop: 1.5, rBot: 3.4, h: 17.5 },
        { x: 17.5, y: 0.62, z: 90.0, rTop: 1.6, rBot: 3.6, h: 18.0 },
        { x: 18.5, y: 0.62, z: 112.0, rTop: 1.8, rBot: 4.0, h: 19.0 },
      ]
    : [
        { x: 17.5, y: 0.62, z: 66.0, rTop: 1.4, rBot: 3.2, h: 17.0 },
        { x: 17.5, y: 0.62, z: 78.0, rTop: 1.5, rBot: 3.5, h: 18.0 },
        { x: 17.5, y: 0.62, z: 90.0, rTop: 1.6, rBot: 3.6, h: 18.0 },
        { x: 18.5, y: 0.62, z: 111.0, rTop: 1.8, rBot: 4.0, h: 19.5 },
        { x: -0.5, y: 0.62, z: 33.0, rTop: 1.8, rBot: 4.2, h: 19.0 },
        { x: -24.5, y: 0.62, z: -18.0, rTop: 1.5, rBot: 3.5, h: 17.0 },
      ];

  const beamUniforms = {
    uColor: { value: new THREE.Color(0xFFD79C) },
    uOpacity: { value: 0.0 },
    uTime: { value: 0.0 },
  };
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.75);
        float vertFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
        float shimmer = 0.86 + 0.14 * sin(vUv.x * 18.84 + uTime * 0.45);
        float a = fres * vertFade * shimmer * uOpacity;
        if (a < 0.002) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const beamGroup = new THREE.Group();
  beamGroup.name = 'v98Sunbeams';
  beamGroup.visible = false;
  const beamMeshes = [];
  for (const s of beamSpots) {
    const geo = new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 14, 1, true);
    geo.translate(0, s.h * 0.5, 0);
    const mesh = new THREE.Mesh(geo, beamMat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.renderOrder = 4;
    beamGroup.add(mesh);
    beamMeshes.push(mesh);
  }
  root.add(beamGroup);

  // =========================================================================
  // 2. 梧桐大道与校门花园金色光尘浮粒（单 Points，+0 纹理）
  // =========================================================================
  const DUST_COUNT = isMobile ? 42 : 96;
  const dustPos = new Float32Array(DUST_COUNT * 3);
  const dustPhase = new Float32Array(DUST_COUNT);
  const dustScale = new Float32Array(DUST_COUNT);
  const dustZones = [
    [13.5, 21.5, 62, 106],  // 梧桐林荫大道
    [6.0, 26.0, 106, 122],  // 校门内花园
    [-12.0, 14.0, 22, 46],  // 中学部十字广场
    [-34.0, -20.0, -34, -8],// 泳池/下沉馆林荫侧
  ];
  const dustBase = [];
  for (let i = 0; i < DUST_COUNT; i++) {
    const zb = dustZones[i % dustZones.length];
    const x = zb[0] + rnd() * (zb[1] - zb[0]);
    const y = 1.4 + rnd() * 7.2;
    const z = zb[2] + rnd() * (zb[3] - zb[2]);
    dustBase.push({ x, y, z, sp: 0.25 + rnd() * 0.45, ph: rnd() * Math.PI * 2 });
    dustPos[i * 3] = x;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = z;
    dustPhase[i] = dustBase[i].ph;
    dustScale[i] = 0.7 + rnd() * 1.1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
  dustGeo.setAttribute('aScale', new THREE.BufferAttribute(dustScale, 1));
  const dustUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color(0xFFE7B3) },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };
  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aScale;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.42 + aPhase) * 0.55;
        p.y += sin(uTime * 0.34 + aPhase * 1.7) * 0.42;
        p.z += cos(uTime * 0.38 + aPhase * 0.8) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(6.0, -mv.z);
        gl_PointSize = clamp((24.0 * aScale * uPixelRatio) / dist, 1.8, 7.5);
        vAlpha = 0.45 + 0.55 * sin(uTime * 1.35 + aPhase * 2.3);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float soft = smoothstep(0.5, 0.04, d);
        float a = soft * soft * vAlpha * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'v98DustMotes';
  dustPoints.visible = false;
  dustPoints.frustumCulled = false;
  root.add(dustPoints);

  // =========================================================================
  // 3. 夏夜/春夜校园水畔与绿荫萤火虫（单 Points，+0 纹理，白天与雨雪 100% 隐藏）
  // =========================================================================
  const FIREFLY_COUNT = isMobile ? 26 : 52;
  const ffPos = new Float32Array(FIREFLY_COUNT * 3);
  const ffPhase = new Float32Array(FIREFLY_COUNT);
  const ffScale = new Float32Array(FIREFLY_COUNT);
  const ffHabitats = [
    [34.5, 67.5, 6.2],   // 女生公寓弯月水池
    [-31.0, -24.0, 9.5], // 昔日老泳池 / 今日下沉馆草坡
    [17.5, 78.0, 8.5],   // 梧桐林荫大道树荫
    [4.0, 95.0, 9.0],    // 校门内大花园
    [12.0, 34.0, 7.0],   // 英语角与广场绿篱
    [-16.0, 26.0, 7.5],  // 西侧林荫草坡
  ];
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const hb = ffHabitats[i % ffHabitats.length];
    const ang = rnd() * Math.PI * 2;
    const rad = Math.sqrt(rnd()) * hb[2];
    ffPos[i * 3] = hb[0] + Math.cos(ang) * rad;
    ffPos[i * 3 + 1] = 1.15 + rnd() * 2.4;
    ffPos[i * 3 + 2] = hb[1] + Math.sin(ang) * rad;
    ffPhase[i] = rnd() * Math.PI * 2;
    ffScale[i] = 0.8 + rnd() * 0.9;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aPhase', new THREE.BufferAttribute(ffPhase, 1));
  ffGeo.setAttribute('aScale', new THREE.BufferAttribute(ffScale, 1));
  const ffUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2) },
  };
  const ffMat = new THREE.ShaderMaterial({
    uniforms: ffUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aPhase;
      attribute float aScale;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vPulse;
      varying float vHue;
      void main() {
        vec3 p = position;
        float t = uTime * 0.62 + aPhase;
        p.x += sin(t) * 1.15 + cos(t * 0.57) * 0.45;
        p.y += sin(t * 1.35 + aPhase) * 0.48;
        p.z += cos(t * 0.88) * 1.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(5.0, -mv.z);
        float blink = pow(max(0.0, sin(uTime * 1.85 + aPhase * 3.1) * 0.5 + 0.5), 2.2);
        vPulse = 0.16 + 0.84 * blink;
        vHue = fract(aPhase * 1.73);
        gl_PointSize = clamp((36.0 * aScale * (0.75 + 0.5 * blink) * uPixelRatio) / dist, 2.2, 11.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vPulse;
      varying float vHue;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float core = smoothstep(0.24, 0.0, d);
        float halo = smoothstep(0.5, 0.08, d) * 0.58;
        vec3 warmG = mix(vec3(0.84, 0.98, 0.46), vec3(1.0, 0.90, 0.48), vHue);
        vec3 col = mix(warmG, vec3(1.0, 1.0, 0.92), core);
        float a = (core + halo) * vPulse * uOpacity;
        if (a < 0.008) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const fireflyPoints = new THREE.Points(ffGeo, ffMat);
  fireflyPoints.name = 'v98Fireflies';
  fireflyPoints.visible = false;
  fireflyPoints.frustumCulled = false;
  root.add(fireflyPoints);

  // =========================================================================
  // 4. 雷雨天路面水洼落地水花微环（单 InstancedMesh，+0 纹理，切晴 100% 隐藏）
  // =========================================================================
  const SPLASH_COUNT = isMobile ? 24 : 56;
  const splashGeo = new THREE.RingGeometry(0.11, 0.18, 12);
  splashGeo.rotateX(-Math.PI / 2);
  const splashMat = new THREE.MeshBasicMaterial({
    color: 0xD8E8F6,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const splashMesh = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_COUNT);
  splashMesh.name = 'v98RainSplashes';
  splashMesh.visible = false;
  splashMesh.frustumCulled = false;

  const splashZones = [
    [14.6, 20.4, 58, 108],  // 梧桐大道
    [-16, 16, 41.5, 46.5],  // 中学部前横干道
    [18.2, 23.8, -34, 42],  // 操场东主道
    [-24.2, -19.5, -36, 42],// 操场西林荫道
    [8, 30, 110, 122],      // 校门广场
    [22.5, 34.5, 35, 48],   // 行政楼蓝白格广场
  ];
  const splashItems = [];
  const splashDummy = new THREE.Object3D();
  for (let i = 0; i < SPLASH_COUNT; i++) {
    const zb = splashZones[i % splashZones.length];
    splashItems.push({
      zone: zb,
      x: zb[0] + rnd() * (zb[1] - zb[0]),
      z: zb[2] + rnd() * (zb[3] - zb[2]),
      t: rnd(),
      speed: 1.45 + rnd() * 0.95,
      maxScale: 0.95 + rnd() * 0.9,
    });
  }
  root.add(splashMesh);

  let lastState = {
    sunbeamVisible: false,
    dustVisible: false,
    fireflyVisible: false,
    splashVisible: false,
    sunbeamOpacity: 0,
    fireflyOpacity: 0,
  };

  function update({
    nowSec = 0,
    dt = 0.016,
    weatherMode = 'sunny',
    simMin = 600,
    lit = null,
    camY = 20,
    qualityMode = 'auto',
    reducedMotion = false,
  }) {
    const isRain = weatherMode === 'rain';
    const isSnow = weatherMode === 'snow';
    const isAutumn = weatherMode === 'autumn';
    const isLow = qualityMode === 'low';
    const nightK = lit?.nightK ?? (simMin >= 1150 ? 1 : 0);
    const golden = lit?.golden ?? 0;

    // 1) 早读/放学丁达尔斜阳体积光束（仅晴/春/秋金色时刻且中低机位可见，高空俯视自动平滑消隐零穿帮）
    const nearFade = 1 - Math.max(0, Math.min(1, (camY - 26) / 36));
    const showBeams = !isRain && !isSnow && !isLow && !reducedMotion && nightK < 0.45 && golden > 0.08 && nearFade > 0.04;
    const beamOp = showBeams ? Math.min(0.115, (0.04 + golden * 0.085) * nearFade) : 0;
    beamGroup.visible = beamOp > 0.004;
    if (beamGroup.visible && lit?.sunDir) {
      beamUniforms.uTime.value = nowSec;
      beamUniforms.uOpacity.value = beamOp;
      beamUniforms.uColor.value.setHex(isAutumn ? 0xFFD08C : (simMin < 540 ? 0xFFF0C8 : 0xFFC986));
      tmpDir.copy(lit.sunDir).normalize();
      tmpQuat.setFromUnitVectors(upVec, tmpDir);
      for (let i = 0; i < beamMeshes.length; i++) {
        beamMeshes[i].quaternion.copy(tmpQuat);
      }
    }

    // 2) 梧桐道与校门花园金色光尘浮粒
    const showDust = !isRain && !isSnow && !isLow && !reducedMotion && nightK < 0.35 && nearFade > 0.06;
    const dustOp = showDust ? (0.20 + golden * 0.32) * nearFade : 0;
    dustPoints.visible = dustOp > 0.01;
    if (dustPoints.visible) {
      dustUniforms.uTime.value = nowSec;
      dustUniforms.uOpacity.value = dustOp;
      dustUniforms.uColor.value.setHex(golden > 0.25 ? 0xFFD994 : 0xFFF3D4);
    }

    // 3) 夏夜/春夜水畔萤火虫（19:10 后晴/春可见，雨/雪/秋/白天严格隐藏）
    const ffAppear = Math.max(0, Math.min(1, (simMin - 1145) / 38));
    const showFireflies = !isRain && !isSnow && !isAutumn && !reducedMotion && ffAppear > 0.02;
    const ffOp = showFireflies ? ffAppear * (isLow ? 0.55 : 0.92) : 0;
    fireflyPoints.visible = ffOp > 0.02;
    if (fireflyPoints.visible) {
      ffUniforms.uTime.value = nowSec;
      ffUniforms.uOpacity.value = ffOp;
    }

    // 4) 雷雨天路面水洼落地水花微环（切晴 100% 隐藏零残留）
    const showSplash = isRain && !isLow && !reducedMotion && camY < 90;
    splashMesh.visible = showSplash;
    if (showSplash) {
      splashMat.opacity = nightK > 0.5 ? 0.30 : 0.44;
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const it = splashItems[i];
        it.t += Math.min(0.05, dt) * it.speed;
        if (it.t >= 1.0) {
          it.t -= 1.0;
          const zb = it.zone;
          it.x = zb[0] + Math.random() * (zb[1] - zb[0]);
          it.z = zb[2] + Math.random() * (zb[3] - zb[2]);
        }
        const sc = 0.22 + it.t * it.maxScale;
        const fade = Math.sin(it.t * Math.PI);
        splashDummy.position.set(it.x, 0.638, it.z);
        splashDummy.scale.set(sc, 1, sc * (0.85 + 0.15 * fade));
        splashDummy.updateMatrix();
        splashMesh.setMatrixAt(i, splashDummy.matrix);
      }
      splashMesh.instanceMatrix.needsUpdate = true;
    }

    lastState = {
      sunbeamVisible: beamGroup.visible,
      dustVisible: dustPoints.visible,
      fireflyVisible: fireflyPoints.visible,
      splashVisible: splashMesh.visible,
      sunbeamOpacity: Number(beamOp.toFixed(3)),
      fireflyOpacity: Number(ffOp.toFixed(3)),
    };
  }

  return {
    root,
    update,
    getAudit() {
      return {
        extraTextures: 0,
        sunbeamCount: beamMeshes.length,
        dustCount: DUST_COUNT,
        fireflyCount: FIREFLY_COUNT,
        splashCount: SPLASH_COUNT,
        ...lastState,
      };
    },
  };
}
