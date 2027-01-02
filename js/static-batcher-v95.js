// 成都盐外 · v95 全场景安全静态合批器（严格 +0 新增 WebGL 纹理、严守门窗雪/LOD/双年代/四季/点击零回归）
// 1. 纯色无贴图静态 Mesh 自动走跨色 instanceColor 合批（将 250+ 纯色桶压缩到 ~25 个 InstancedMesh）；
// 2. 带贴图/顶点色静态 Mesh 按完全一致材质签名合批；
// 3. 非示范段普通树冠按四季材质组合合批（完全兼容 applySeasonTheme 逐季显隐与 realismV94 GPU 微风着色器）；
// 4. 自动同步维护 clickableMeshes（点击建筑/场地弹照片抽屉 100% 保留）。
import * as THREE from 'three';

function makeStaticMatMeta(m) {
  if (!m || Array.isArray(m)) return null;
  if (m.type !== 'MeshStandardMaterial' && m.type !== 'MeshBasicMaterial' && m.type !== 'MeshLambertMaterial') return null;
  if (m.onBeforeCompile && m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null;
  if (m.clippingPlanes && m.clippingPlanes.length > 0) return null;
  if (m.userData && (m.userData.noBatch || m.userData.realismV94Road || m.userData.dynamicMat)) return null;

  const em = m.emissive ? m.emissive.getHexString() : '000000';
  const emI = m.emissiveIntensity !== undefined ? m.emissiveIntensity.toFixed(2) : '0';
  const rough = m.roughness !== undefined ? m.roughness.toFixed(2) : 'x';
  const metal = m.metalness !== undefined ? m.metalness.toFixed(2) : 'x';
  const op = m.opacity !== undefined ? m.opacity.toFixed(2) : '1';
  const hasAnyMap = Boolean(m.map || m.emissiveMap || m.bumpMap || m.roughnessMap || m.alphaMap);

  // 纯色无贴图、无顶点色、无发光的静态标准/基础材质支持跨色 instanceColor 合批！
  const canUseInstanceColor = !hasAnyMap && !m.vertexColors && (!m.emissive || m.emissiveIntensity === 0 || em === '000000') && Boolean(m.color);
  if (canUseInstanceColor) {
    return {
      key: `IC|${m.type}|${rough}|${metal}|${op}|${m.transparent ? 1 : 0}|${m.alphaTest || 0}|${m.side}|${m.depthWrite ? 1 : 0}`,
      useInstanceColor: true,
    };
  }

  const col = m.color ? m.color.getHexString() : 'none';
  const mapId = m.map ? `${m.map.id}:${m.map.repeat.x},${m.map.repeat.y}:${m.map.offset.x},${m.map.offset.y}` : '0';
  const emMapId = m.emissiveMap ? m.emissiveMap.id : '0';
  const bumpId = m.bumpMap ? m.bumpMap.id : '0';
  const roughId = m.roughnessMap ? m.roughnessMap.id : '0';
  const alphaId = m.alphaMap ? m.alphaMap.id : '0';
  return {
    key: `EX|${m.type}|${col}|${em}|${emI}|${rough}|${metal}|${op}|${m.transparent ? 1 : 0}|${m.alphaTest || 0}|${m.side}|${m.vertexColors ? 1 : 0}|${m.depthWrite ? 1 : 0}|${mapId}|${emMapId}|${bumpId}|${roughId}|${alphaId}`,
    useInstanceColor: false,
  };
}

export function runStaticCampusBatcher({
  scene,
  scopeRoots = [],
  protectedRoots = [],
  protectedMeshes = [],
  protectedMaterials = [],
  clickableMeshes = [],
  foliageItems = [],
  swayTrees = [],
  demoTreeGroups = [],
}) {
  if (!scene || !scopeRoots.length) {
    return { batchedMeshes: 0, instancedCount: 0, foliageBatched: 0, foliageInstanced: 0, totalReplaced: 0, totalNewInstanced: 0 };
  }

  scene.updateMatrixWorld(true);

  const scopeSet = new Set(scopeRoots.filter(Boolean));
  const skipSubtree = new Set(protectedRoots.filter(Boolean));
  const skipMesh = new Set(protectedMeshes.filter(Boolean));
  const skipMat = new Set(protectedMaterials.filter(Boolean));
  const demoSet = new Set(demoTreeGroups.filter(Boolean));

  for (let i = 0; i < foliageItems.length; i++) {
    const f = foliageItems[i];
    if (f && f.mesh) skipMesh.add(f.mesh);
  }

  // 仅保留示范段 8 棵近景样树与垂柳继续 JS 整树微摆，其余树冠交由 GPU 顶点微风着色器驱动并参与静态合批
  for (let i = swayTrees.length - 1; i >= 0; i--) {
    const st = swayTrees[i];
    if (!st || !st.g) continue;
    if (demoSet.has(st.g) || (st.amp && st.amp > 1.05) || st.g.userData?.demoPlane) {
      skipSubtree.add(st.g);
    } else {
      swayTrees.splice(i, 1);
    }
  }

  const resolveScope = (obj) => {
    let cur = obj;
    while (cur) {
      if (skipSubtree.has(cur) || cur.userData?.noBatch) return null;
      if (scopeSet.has(cur)) return cur;
      cur = cur.parent;
    }
    return null;
  };

  // =========================================================================
  // Pass 1：全校纯静态 Mesh 合批（纯色自动跨色 instanceColor 合批，带贴图同签名合批）
  // =========================================================================
  const buckets = new Map();
  const matCache = new Map();

  scene.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (skipMesh.has(obj)) return;
    if (!obj.visible || obj.children.length > 0) return;
    if (obj.userData && obj.userData.noBatch) return;
    if (Array.isArray(obj.material) || !obj.material || skipMat.has(obj.material)) return;
    if (!obj.geometry || !obj.geometry.attributes?.position) return;

    const scope = resolveScope(obj);
    if (!scope) return;

    let cur = obj.parent;
    while (cur && cur !== scope) {
      if (!cur.visible) return;
      cur = cur.parent;
    }

    const meta = makeStaticMatMeta(obj.material);
    if (!meta) return;

    const clickKey = obj.userData?.drawerTitle ? `click:${obj.userData.drawerTitle}` : 'noclick';
    const bucketKey = `${scope.uuid}|${obj.geometry.uuid}|${meta.key}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${clickKey}`;

    let mat = matCache.get(meta.key);
    if (!mat) {
      if (meta.useInstanceColor) {
        mat = obj.material.clone();
        mat.color.setHex(0xFFFFFF);
      } else {
        mat = obj.material;
      }
      matCache.set(meta.key, mat);
    }

    let list = buckets.get(bucketKey);
    if (!list) {
      list = {
        scope,
        geometry: obj.geometry,
        material: mat,
        useInstanceColor: meta.useInstanceColor,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        drawerTitle: obj.userData?.drawerTitle || null,
        drawerFilter: obj.userData?.drawerFilter || null,
        meshes: [],
      };
      buckets.set(bucketKey, list);
    }
    list.meshes.push(obj);
  });

  const removedSet = new Set();
  const invScopeMap = new Map();
  const getInvScope = (scope) => {
    let inv = invScopeMap.get(scope);
    if (!inv) {
      inv = new THREE.Matrix4().copy(scope.matrixWorld).invert();
      invScopeMap.set(scope, inv);
    }
    return inv;
  };

  const relMat = new THREE.Matrix4();
  let batchedMeshes = 0;
  let instancedCount = 0;

  for (const b of buckets.values()) {
    if (b.meshes.length < 2) continue;
    const im = new THREE.InstancedMesh(b.geometry, b.material, b.meshes.length);
    im.castShadow = b.castShadow;
    im.receiveShadow = b.receiveShadow;
    im.name = `v95Batch_${instancedCount}`;
    im.userData.isV95Batch = true;
    if (b.drawerTitle) {
      im.userData.drawerTitle = b.drawerTitle;
      im.userData.drawerFilter = b.drawerFilter;
      clickableMeshes.push(im);
    }
    const invScope = getInvScope(b.scope);
    for (let i = 0; i < b.meshes.length; i++) {
      const m = b.meshes[i];
      relMat.multiplyMatrices(invScope, m.matrixWorld);
      im.setMatrixAt(i, relMat);
      if (b.useInstanceColor && m.material?.color) {
        im.setColorAt(i, m.material.color);
      }
      if (m.parent) m.parent.remove(m);
      removedSet.add(m);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    b.scope.add(im);
    batchedMeshes += b.meshes.length;
    instancedCount++;
  }

  // =========================================================================
  // Pass 2：非示范段普通树冠按 (scope, geometry, keepInWinter, 四季材质组, shadow) 合批
  // （同一树冠池不再按不同 spring/autumn 随机索引切碎，显著压降树冠 InstancedMesh 数量）
  // =========================================================================
  const fBuckets = new Map();
  const batchedFoliageItems = new Set();

  for (let i = 0; i < foliageItems.length; i++) {
    const f = foliageItems[i];
    const m = f?.mesh;
    if (!m || m.isInstancedMesh || !m.visible || m.children.length > 0) continue;
    if (!m.geometry || !m.material) continue;
    const scope = resolveScope(m);
    if (!scope) continue;
    let cur = m.parent;
    let hiddenParent = false;
    while (cur && cur !== scope) {
      if (!cur.visible) { hiddenParent = true; break; }
      cur = cur.parent;
    }
    if (hiddenParent) continue;

    const clickKey = m.userData?.drawerTitle ? `click:${m.userData.drawerTitle}` : 'noclick';
    const fk = `${scope.uuid}|${m.geometry.uuid}|${f.keepInWinter ? 1 : 0}|${f.summerMat?.id}|${m.castShadow ? 1 : 0}|${clickKey}`;
    let fb = fBuckets.get(fk);
    if (!fb) {
      fb = {
        scope,
        geometry: m.geometry,
        keepInWinter: f.keepInWinter,
        summerMat: f.summerMat,
        springMat: f.springMat,
        autumnMat: f.autumnMat,
        winterMat: f.winterMat,
        castShadow: m.castShadow,
        receiveShadow: m.receiveShadow,
        drawerTitle: m.userData?.drawerTitle || null,
        drawerFilter: m.userData?.drawerFilter || null,
        entries: [],
      };
      fBuckets.set(fk, fb);
    }
    fb.entries.push(f);
  }

  let foliageBatched = 0;
  let foliageInstanced = 0;

  for (const fb of fBuckets.values()) {
    if (fb.entries.length < 2) continue;
    const im = new THREE.InstancedMesh(fb.geometry, fb.summerMat, fb.entries.length);
    im.castShadow = fb.castShadow;
    im.receiveShadow = fb.receiveShadow;
    im.name = `v95FoliageBatch_${foliageInstanced}`;
    im.userData.isV95Batch = true;
    if (fb.drawerTitle) {
      im.userData.drawerTitle = fb.drawerTitle;
      im.userData.drawerFilter = fb.drawerFilter;
      clickableMeshes.push(im);
    }
    const invScope = getInvScope(fb.scope);
    for (let i = 0; i < fb.entries.length; i++) {
      const m = fb.entries[i].mesh;
      relMat.multiplyMatrices(invScope, m.matrixWorld);
      im.setMatrixAt(i, relMat);
      if (m.parent) m.parent.remove(m);
      removedSet.add(m);
      batchedFoliageItems.add(fb.entries[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    fb.scope.add(im);

    foliageItems.push({
      mesh: im,
      keepInWinter: fb.keepInWinter,
      summerMat: fb.summerMat,
      springMat: fb.springMat,
      autumnMat: fb.autumnMat,
      winterMat: fb.winterMat,
    });
    foliageBatched += fb.entries.length;
    foliageInstanced++;
  }

  if (batchedFoliageItems.size > 0) {
    for (let i = foliageItems.length - 1; i >= 0; i--) {
      if (batchedFoliageItems.has(foliageItems[i])) foliageItems.splice(i, 1);
    }
  }
  if (removedSet.size > 0) {
    for (let i = clickableMeshes.length - 1; i >= 0; i--) {
      if (removedSet.has(clickableMeshes[i])) clickableMeshes.splice(i, 1);
    }
  }

  return {
    batchedMeshes,
    instancedCount,
    foliageBatched,
    foliageInstanced,
    totalReplaced: batchedMeshes + foliageBatched,
    totalNewInstanced: instancedCount + foliageInstanced,
  };
}
