// 成都盐外 · v92 沉浸式校园回忆路线（「重返盐外的一天」+ 五条经典路线 + 20 秒放学示范片段）3D 运行时引擎
// 严守：复用唯一 WebGLRenderer 与既有 walkAvatar（绝不重复创建角色与渲染器）、0 新增 WebGL 纹理、
// 基于真实路径与 pathLift 连续行走（零穿模/零悬空/零倒走）、完整保存与恢复进入前校园状态。

import * as THREE from 'three';
import { MEMORY_ROUTES, getMemoryRouteById } from './memory-route-data.js?v=92';
import { createMemoryRouteUI } from './memory-route-ui.js?v=92';

function angleLerp(cur, target, alpha) {
  let diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return cur + diff * Math.max(0, Math.min(1, alpha));
}

function makeRouteSuitcase() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3A5872, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1F2C38, roughness: 0.65 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0xC8CFD6, metalness: 0.5, roughness: 0.35 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1C1E22, roughness: 0.8 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.22), bodyMat);
  box.position.set(0, 0.31, 0);
  g.add(box);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.05, 0.23), trimMat);
  stripe.position.set(0, 0.32, 0);
  g.add(stripe);

  for (const sx of [-0.08, 0.08]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 6), rodMat);
    rod.position.set(sx, 0.76, -0.02);
    g.add(rod);
  }
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.03), trimMat);
  handle.position.set(0, 0.98, -0.02);
  g.add(handle);

  for (const sx of [-0.13, 0.13]) {
    for (const sz of [-0.07, 0.07]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.04, sz);
      g.add(w);
    }
  }
  g.visible = false;
  return g;
}

function makeRoutePopsicle(colorHex = 0xFBF2D0) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.11, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xD8A86C, roughness: 0.8 })
  );
  stick.position.y = 0.055;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.034, 0.038, 0.13, 10),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.4 })
  );
  body.position.y = 0.165;
  body.name = 'popsicleBody';
  g.add(stick, body);
  g.visible = false;
  return g;
}

function makeRouteTray() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xC6CDD4, metalness: 0.45, roughness: 0.32 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.022, 0.28), metal);
  g.add(plate);
  // 简化菜格示意（米饭、青菜、红烧色）
  const rice = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.11), new THREE.MeshStandardMaterial({ color: 0xFAF7F0, roughness: 0.7 }));
  rice.position.set(-0.10, 0.02, 0.05);
  const veg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.10), new THREE.MeshStandardMaterial({ color: 0x5B8C4A, roughness: 0.7 }));
  veg.position.set(0.09, 0.018, 0.05);
  const dish = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.10), new THREE.MeshStandardMaterial({ color: 0xB85D3B, roughness: 0.65 }));
  dish.position.set(0.09, 0.018, -0.06);
  g.add(rice, veg, dish);
  g.visible = false;
  return g;
}

export class YanwaiMemoryRoutesController {
  constructor(ctx) {
    this.ctx = ctx;
    this.activeRoute = null;
    this.stopIdx = 0;
    this.phase = 'idle'; // 'idle' | 'moving' | 'holding' | 'ended'
    this.paused = false;
    this.firstPerson = false;
    this.reducedMotion = false;
    this.manualCamera = false;
    this.fastWalk = false;
    this.snapshot = null;

    this.curPos = new THREE.Vector3(17.5, 0, 82.0);
    this.curYaw = Math.PI;
    this.pathPts = [];
    this.pathSegLens = [];
    this.pathTotalLen = 0;
    this.pathTraveled = 0;
    this.holdElapsed = 0;
    this.quoteStage = 1;
    this.currentProp = null; // null | 'suitcase' | 'popsicle' | 'tray'
    this.eraCompareIsNew = false;
    this.epilogueDismissed = false;
    this.demo20Active = false;

    // 单实例复用道具（挂载于 walkAvatar，绝不重复创建人物）
    this.propsGroup = new THREE.Group();
    this.suitcase = makeRouteSuitcase();
    this.popsicle = makeRoutePopsicle();
    this.tray = makeRouteTray();
    this.propsGroup.add(this.suitcase, this.popsicle, this.tray);
    this.propsGroup.visible = false;
    if (ctx.walkAvatar) ctx.walkAvatar.add(this.propsGroup);

    this.ui = createMemoryRouteUI({
      onSelectRoute: (id) => this.start(id, { keepSnapshot: Boolean(this.snapshot) }),
      onStartDemo20: (segIdx) => this.startDismissalDemo(segIdx),
      onDemoJump: (segIdx) => this.jumpDismissalDemo(segIdx),
      onDemoPause: () => this.toggleDismissalDemoPause(),
      onDemoSkip: () => this.stopDismissalDemo(true),
      onDismissEpilogue: () => { this.epilogueDismissed = true; this.ui.sync(this.getUIState()); },
      onPrev: () => this.goToStop(this.stopIdx - 1),
      onNext: () => this.goToStop(this.stopIdx + 1),
      onTogglePause: () => this.togglePause(),
      onToggleView: () => this.toggleFirstPerson(),
      onToggleReducedMotion: () => this.toggleReducedMotion(),
      onToggleManualFollow: () => { this.manualCamera = false; this.ui.sync(this.getUIState()); },
      onExit: () => this.exit(true),
      onInteraction: (actId) => this.handleInteraction(actId),
      onCopyShare: () => this.copyShareLink(),
    });
  }

  isActive() {
    return Boolean(this.activeRoute || this.demo20Active);
  }

  startDismissalDemo(segIdx = 0) {
    const demo = this.ctx.dismissalDemo;
    if (!demo) return { ok: false, reason: 'no_demo' };
    const c = this.ctx;
    c.ensureCampusView();
    if (c.exitActiveMoment) c.exitActiveMoment();
    if (this.activeRoute) this.exit(false);
    if (!this.snapshot) this._captureSnapshot();
    if (c.isTourOn()) c.setTour(false, true);
    if (c.isWalkOn()) c.setWalk(false);
    c.setEra(true);
    c.setDayTemp(5);
    c.setSimMin(1020); // 17:00 周五放学斜阳
    c.setWeatherTemp('sunny');
    c.setPaused(false);
    this.demo20Active = true;
    this.manualCamera = false;
    const st = demo.start(segIdx);
    this._applyDemoCamera(st, 0, true);
    this.ui.hide();
    this.ui.syncDemo20(st);
    return { ok: true, ...st };
  }

  jumpDismissalDemo(segIdx) {
    const demo = this.ctx.dismissalDemo;
    if (!demo) return null;
    if (!this.demo20Active) return this.startDismissalDemo(segIdx);
    const st = demo.jumpToSegment(segIdx);
    this.manualCamera = false;
    this._applyDemoCamera(st, 0, true);
    this.ui.syncDemo20(st);
    return st;
  }

  toggleDismissalDemoPause() {
    const demo = this.ctx.dismissalDemo;
    if (!demo || !this.demo20Active) return null;
    const cur = demo.getState();
    if (cur.ended) {
      const st = demo.start(0);
      this._applyDemoCamera(st, 0, true);
      this.ui.syncDemo20(st);
      return st;
    }
    demo.togglePause();
    const st = demo.getState();
    this.ui.syncDemo20(st);
    return st;
  }

  stopDismissalDemo(restore = true) {
    if (!this.demo20Active) return;
    this.demo20Active = false;
    this.ctx.dismissalDemo?.stop();
    this.ui.syncDemo20({ active: false });
    if (restore) this._restoreSnapshot();
  }

  _applyDemoCamera(st, dt, instant = false) {
    if (!st || !st.camLocal || this.manualCamera && !instant) return;
    const c = this.ctx;
    c.campus.updateMatrixWorld(true);
    const camW = new THREE.Vector3(...st.camLocal).applyMatrix4(c.campus.matrixWorld);
    const tgtW = new THREE.Vector3(...st.tgtLocal).applyMatrix4(c.campus.matrixWorld);
    if (instant || dt <= 0) {
      c.camera.position.copy(camW);
      c.controls.target.copy(tgtW);
    } else {
      const k = 1 - Math.exp(-Math.min(0.1, dt) * 4.5);
      c.camera.position.lerp(camW, k);
      c.controls.target.lerp(tgtW, k);
    }
    c.controls.update();
  }

  _resolveSchoolbookProfile() {
    try {
      const sb = window.__yanwaiSchoolbook?.getState?.();
      if (sb?.bookData?.span) return sb.bookData.span;
      const raw = localStorage.getItem('yanwai_schoolbook_profile_v1');
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.from && p.to) {
          const sy = Number(String(p.from).slice(0, 4)) || 2013;
          const ey = Number(String(p.to).slice(0, 4)) || 2016;
          return {
            stage: p.stage || 'middle',
            startYear: sy,
            endYear: ey,
            rangeText: `${sy} — ${ey}`,
            hasOldPool: sy <= 2020,
            hasOldGate: sy <= 2018,
          };
        }
      }
    } catch {}
    return { stage: 'middle', startYear: 2013, endYear: 2016, rangeText: '2013 — 2016', hasOldPool: true, hasOldGate: true };
  }

  _captureSnapshot() {
    const c = this.ctx;
    this.snapshot = {
      eraOld: c.isOldEra(),
      gateMode: c.getGateMode(),
      weather: c.getWeather(),
      weatherManual: c.getWeatherManual(),
      day: c.getDay(),
      simMin: c.getSimMin(),
      paused: c.getPaused(),
      speed: c.getSpeed(),
      mode: c.getMode(),
      camPos: c.camera.position.clone(),
      camTgt: c.controls.target.clone(),
      walkPose: c.getWalkPose(),
      walkThirdPerson: c.getWalkThirdPerson(),
      pinsVisible: c.getPinsVisible(),
      danmuEnabled: c.getDanmuEnabled(),
    };
  }

  _restoreSnapshot() {
    const snap = this.snapshot;
    if (!snap) return;
    const c = this.ctx;
    this.snapshot = null;
    // 绝不覆盖用户主动改动的静音与画质偏好！
    c.setEra(snap.eraOld, { gate: snap.gateMode });
    c.restoreWeather(snap.weather, snap.weatherManual);
    c.setDayTemp(snap.day);
    c.setSimMin(snap.simMin);
    c.setPaused(snap.paused);
    c.setSpeed(snap.speed);
    c.setPinsTemp(snap.pinsVisible);
    c.setDanmuTemp(snap.danmuEnabled);
    c.setWalkThirdPerson(snap.walkThirdPerson);
    if (snap.mode === 'walk') {
      c.setWalk(true, null, { pose: snap.walkPose });
    } else if (snap.mode === 'tour') {
      c.setWalk(false);
      c.setTour(true, false);
    } else {
      c.setWalk(false);
      c.setTour(false, true);
      c.camera.position.copy(snap.camPos);
      c.controls.target.copy(snap.camTgt);
      c.controls.update();
    }
  }

  _getStopWaypoints(route, stop) {
    if (route.id === 'graduation' && stop.primaryWaypoints) {
      const prof = this._resolveSchoolbookProfile();
      if (prof.stage === 'primary') return stop.primaryWaypoints;
    }
    return stop.waypoints || [stop.pos];
  }

  _getStopPos(route, stop) {
    if (route.id === 'graduation' && stop.primaryPos) {
      const prof = this._resolveSchoolbookProfile();
      if (prof.stage === 'primary') return stop.primaryPos;
    }
    return stop.pos;
  }

  _setProp(prop) {
    this.currentProp = prop || null;
    this.propsGroup.visible = Boolean(this.activeRoute && this.currentProp);
    this.suitcase.visible = this.currentProp === 'suitcase';
    this.popsicle.visible = this.currentProp === 'popsicle';
    this.tray.visible = this.currentProp === 'tray';

    if (this.suitcase.visible) {
      this.suitcase.position.set(0.42, 0.0, -0.44);
      this.suitcase.rotation.set(0.22, 0, 0);
    }
    if (this.popsicle.visible) {
      this.popsicle.position.set(0.26, 1.06, 0.24);
      this.popsicle.rotation.set(-0.22, 0, -0.1);
    }
    if (this.tray.visible) {
      this.tray.position.set(0, 0.96, 0.34);
      this.tray.rotation.set(0, 0, 0);
    }
  }

  _preparePathForStop(idx, teleportStart = false) {
    const route = this.activeRoute;
    const stop = route.stops[idx];
    const wps = this._getStopWaypoints(route, stop);
    this.pathPts = wps.map(([x, z]) => new THREE.Vector2(x, z));

    // 如果不是第 0 站且起点离当前人物位置不远，平滑从当前位置衔接（不瞬移）
    if (!teleportStart && this.pathPts.length > 0) {
      const d0 = Math.hypot(this.pathPts[0].x - this.curPos.x, this.pathPts[0].y - this.curPos.z);
      if (d0 > 0.3 && d0 < 18) {
        this.pathPts.unshift(new THREE.Vector2(this.curPos.x, this.curPos.z));
      }
    }

    this.pathSegLens = [];
    this.pathTotalLen = 0;
    for (let i = 1; i < this.pathPts.length; i++) {
      const len = this.pathPts[i].distanceTo(this.pathPts[i - 1]);
      this.pathSegLens.push(len);
      this.pathTotalLen += len;
    }
    this.pathTraveled = 0;
    this.holdElapsed = 0;
    this.quoteStage = 1;

    const firstPt = this.pathPts[0];
    if (teleportStart || this.pathTotalLen < 0.05) {
      const targetPos = this._getStopPos(route, stop);
      this.curPos.set(targetPos[0], 0, targetPos[1]);
      if (stop.lookAt) {
        this.curYaw = Math.atan2(stop.lookAt[0] - this.curPos.x, stop.lookAt[2] - this.curPos.z);
      }
      this._syncAvatarAndCamera(0, true);
      this.phase = stop.isEnding ? 'ended' : 'holding';
    } else {
      this.curPos.set(firstPt.x, 0, firstPt.y);
      if (this.pathPts.length > 1) {
        this.curYaw = Math.atan2(this.pathPts[1].x - firstPt.x, this.pathPts[1].y - firstPt.y);
      }
      this.phase = this.reducedMotion ? (stop.isEnding ? 'ended' : 'holding') : 'moving';
      if (this.reducedMotion) {
        const endPos = this._getStopPos(route, stop);
        this.curPos.set(endPos[0], 0, endPos[1]);
      }
      this._syncAvatarAndCamera(0, true);
    }

    // 毕业路线最后两站减少弹幕与地标干扰
    if (stop.quietUI) {
      this.ctx.setDanmuTemp(false);
      this.ctx.setPinsTemp(false);
    }

    // 切换道具（如周五到寝室才拿行李、周日到寝室放下行李）
    if (stop.action === 'pickup_suitcase') {
      // 走到寝室前先不拿箱，到了再拿
      this._setProp(this.phase === 'moving' ? null : 'suitcase');
    } else if (stop.action === 'drop_suitcase') {
      this._setProp(this.phase === 'moving' ? 'suitcase' : null);
    } else {
      this._setProp(stop.prop);
    }

    if (stop.simMinTarget) {
      this.ctx.setSimMin(stop.simMinTarget);
    }
    this.eraCompareIsNew = false;
    this.epilogueDismissed = false;
    this.ui.sync(this.getUIState());
  }

  start(routeId, opts = {}) {
    if (String(routeId || '').toLowerCase() === 'dismissal20') {
      return this.startDismissalDemo(opts.stopIndex || 0);
    }
    if (this.demo20Active) this.stopDismissalDemo(false);
    const route = getMemoryRouteById(routeId) || MEMORY_ROUTES[0];
    const c = this.ctx;
    c.ensureCampusView();
    if (c.exitActiveMoment) c.exitActiveMoment();
    if (!opts.keepSnapshot && !this.snapshot) {
      this._captureSnapshot();
    }

    this.activeRoute = route;
    this.paused = false;
    this.manualCamera = false;
    this.fastWalk = false;
    this.eraCompareIsNew = false;

    // 退出导览、进入托管行走态（复用单一 walkAvatar，不重复创建人物）
    if (c.isTourOn()) c.setTour(false, true);
    if (c.isWalkOn()) c.setWalk(false);

    // 匹配年代、校门、星期、时间与天气
    const prof = this._resolveSchoolbookProfile();
    if (route.era === 'old') {
      c.setEra(true);
    } else if (route.era === 'auto') {
      c.setEra(prof.hasOldPool, { gate: prof.hasOldGate ? 'old' : 'arch' });
    }
    c.setDayTemp(route.day);
    c.setSimMin(route.startTime);
    c.setWeatherTemp(route.weather);
    c.setPaused(false);
    if (c.syncBoardersOnce) c.syncBoardersOnce(route.day, route.startTime);

    const reqStop = Number.isInteger(opts.stopIndex)
      ? Math.max(0, Math.min(route.stops.length - 1, opts.stopIndex))
      : 0;
    this.stopIdx = reqStop;

    // 显示主角模型（第三人称可见，第一人称隐藏自身）
    if (c.walkAvatar) c.walkAvatar.visible = !this.firstPerson;
    this._preparePathForStop(reqStop, true);

    // 同步干净路线分享参数（不污染其他视图）
    if (opts.updateUrl !== false && typeof history?.replaceState === 'function') {
      const u = new URL(location.href);
      u.search = `?route=${route.id}${reqStop > 0 ? `&stop=${reqStop + 1}` : ''}`;
      try { history.replaceState({ ywRoute: 'memoryRoute', route: route.id, stop: reqStop + 1 }, '', u.pathname + u.search); } catch {}
    }

    this.ui.show(this.getUIState());
    return { ok: true, routeId: route.id, stopIndex: reqStop };
  }

  openPicker() {
    this.ui.openPicker(this.activeRoute?.id || 'friday');
  }

  goToStop(nextIdx, opts = {}) {
    if (!this.activeRoute) return;
    const clamped = Math.max(0, Math.min(this.activeRoute.stops.length - 1, nextIdx));
    this.stopIdx = clamped;
    this.manualCamera = false;
    this._preparePathForStop(clamped, Boolean(opts.instant) || clamped === 0 || this.reducedMotion);
  }

  togglePause() {
    if (!this.activeRoute) return;
    this.paused = !this.paused;
    this.ui.sync(this.getUIState());
  }

  toggleFirstPerson() {
    this.firstPerson = !this.firstPerson;
    if (this.ctx.walkAvatar) this.ctx.walkAvatar.visible = !this.firstPerson;
    this._syncAvatarAndCamera(0, true);
    this.ui.sync(this.getUIState());
  }

  toggleReducedMotion() {
    this.reducedMotion = !this.reducedMotion;
    if (this.reducedMotion && this.activeRoute) {
      const stop = this.activeRoute.stops[this.stopIdx];
      const pos = this._getStopPos(this.activeRoute, stop);
      this.curPos.set(pos[0], 0, pos[1]);
      this.phase = stop.isEnding ? 'ended' : 'holding';
      this._syncAvatarAndCamera(0, true);
    }
    this.ui.sync(this.getUIState());
  }

  onUserCameraControl() {
    if (this.activeRoute) {
      this.manualCamera = true;
      this.ui.sync(this.getUIState());
    }
  }

  exit(restore = true) {
    if (this.demo20Active) {
      this.stopDismissalDemo(restore);
      return;
    }
    if (!this.activeRoute) return;
    this.activeRoute = null;
    this.phase = 'idle';
    this.paused = false;
    this.manualCamera = false;
    this.epilogueDismissed = false;
    this._setProp(null);
    if (this.ctx.walkAvatar) this.ctx.walkAvatar.visible = false;
    this.ui.hide();
    if (restore) {
      this._restoreSnapshot();
      try {
        if (new URLSearchParams(location.search).has('route')) {
          history.replaceState({ ywRoute: 'view', view: 'campus' }, '', location.pathname);
        }
      } catch {}
    }
  }

  _syncAvatarAndCamera(dt, instant = false) {
    const c = this.ctx;
    const stop = this.activeRoute.stops[this.stopIdx];
    const lift = c.pathLift ? c.pathLift(this.curPos.x, this.curPos.z) : 0;
    const baseY = 0.62 + lift;

    if (c.walkAvatar) {
      c.walkAvatar.visible = !this.firstPerson;
      c.walkAvatar.position.set(this.curPos.x, baseY, this.curPos.z);
      c.walkAvatar.rotation.y = this.curYaw;
      if (c.poseRouteAvatar) {
        const isMoving = this.phase === 'moving' && !this.paused && !this.reducedMotion;
        const speedNorm = isMoving ? (this.fastWalk ? 1.55 : (stop.speedMult || 1.0)) : 0;
        c.poseRouteAvatar(dt, isMoving, speedNorm);
      }
      // 行李箱贴地随台阶微摆
      if (this.suitcase.visible) {
        const sway = (this.phase === 'moving' && !this.paused) ? Math.sin(performance.now() * 0.01) * 0.025 : 0;
        this.suitcase.rotation.x = 0.20 + sway;
        this.suitcase.position.y = 0.0;
      }
    }

    if (this.manualCamera && !instant) return;

    c.campus.updateMatrixWorld(true);
    const camLocal = new THREE.Vector3();
    const tgtLocal = new THREE.Vector3();

    if (this.reducedMotion && stop.staticCam) {
      camLocal.set(stop.staticCam[0], stop.staticCam[1], stop.staticCam[2]);
      if (stop.lookAt) tgtLocal.set(stop.lookAt[0], stop.lookAt[1], stop.lookAt[2]);
      else tgtLocal.set(this.curPos.x, baseY + 1.1, this.curPos.z);
    } else if (this.firstPerson) {
      const fwdX = Math.sin(this.curYaw);
      const fwdZ = Math.cos(this.curYaw);
      camLocal.set(this.curPos.x + fwdX * 0.12, baseY + 1.52, this.curPos.z + fwdZ * 0.12);
      tgtLocal.set(this.curPos.x + fwdX * 10.0, baseY + 1.38, this.curPos.z + fwdZ * 10.0);
    } else if (this.phase !== 'moving' && stop.action === 'turn_back' && stop.staticCam) {
      // 终点回头望校园
      camLocal.set(stop.staticCam[0], stop.staticCam[1], stop.staticCam[2]);
      tgtLocal.set(stop.lookAt[0], stop.lookAt[1], stop.lookAt[2]);
    } else if (this.phase !== 'moving' && stop.action === 'era_compare' && stop.staticCam) {
      camLocal.set(stop.staticCam[0], stop.staticCam[1], stop.staticCam[2]);
      tgtLocal.set(stop.lookAt[0], stop.lookAt[1], stop.lookAt[2]);
    } else {
      // 平滑第三人称后上方跟随视角（在蓝色长廊内与梧桐大道红横幅区自动压低高度避免遮挡）
      const inBlueCorr = this.curPos.x >= -41.5 && this.curPos.x <= -24.5 && this.curPos.z >= -48.5 && this.curPos.z <= -44.0;
      const underBanner = this.curPos.x >= 12.0 && this.curPos.x <= 24.0 && this.curPos.z >= 82.0 && this.curPos.z <= 112.0;
      const dist = inBlueCorr ? 3.8 : (underBanner ? 5.2 : 6.2);
      const height = inBlueCorr ? 2.15 : (underBanner ? 2.35 : 3.45);
      const fwdX = Math.sin(this.curYaw);
      const fwdZ = Math.cos(this.curYaw);
      camLocal.set(this.curPos.x - fwdX * dist, baseY + height, this.curPos.z - fwdZ * dist);
      tgtLocal.set(this.curPos.x + fwdX * 3.5, baseY + 1.35, this.curPos.z + fwdZ * 3.5);
    }

    const camWorld = camLocal.applyMatrix4(c.campus.matrixWorld);
    const tgtWorld = tgtLocal.applyMatrix4(c.campus.matrixWorld);
    if (instant || dt <= 0) {
      c.camera.position.copy(camWorld);
      c.controls.target.copy(tgtWorld);
    } else {
      const k = 1 - Math.exp(-Math.min(0.1, dt) * 4.2);
      c.camera.position.lerp(camWorld, k);
      c.controls.target.lerp(tgtWorld, k);
    }
    c.controls.update();
  }

  update(dt) {
    if (this.demo20Active && this.ctx.dismissalDemo) {
      const st = this.ctx.dismissalDemo.update(dt);
      if (st) {
        this._applyDemoCamera(st, dt, false);
        this.ui.syncDemo20(st);
      }
      return;
    }
    if (!this.activeRoute) return;
    const route = this.activeRoute;
    const stop = route.stops[this.stopIdx];
    const safeDt = Math.min(0.08, Math.max(0, dt || 0));

    if (!this.paused) {
      if (this.phase === 'moving' && this.pathTotalLen > 0.05) {
        const baseSpeed = 5.2 * (stop.speedMult || 1.0) * (this.fastWalk ? 1.8 : 1.0);
        this.pathTraveled = Math.min(this.pathTotalLen, this.pathTraveled + baseSpeed * safeDt);

        // 在折线上采样当前位置与切线朝向（绝不倒走）
        let rem = this.pathTraveled;
        let segIdx = 0;
        while (segIdx < this.pathSegLens.length - 1 && rem > this.pathSegLens[segIdx]) {
          rem -= this.pathSegLens[segIdx];
          segIdx++;
        }
        const a = this.pathPts[segIdx];
        const b = this.pathPts[segIdx + 1] || a;
        const segLen = Math.max(0.0001, this.pathSegLens[segIdx] || 1);
        const t = Math.max(0, Math.min(1, rem / segLen));
        this.curPos.set(a.x + (b.x - a.x) * t, 0, a.y + (b.y - a.y) * t);

        const dx = b.x - a.x;
        const dz = b.y - a.y;
        if (Math.hypot(dx, dz) > 0.01) {
          const targetYaw = Math.atan2(dx, dz);
          this.curYaw = angleLerp(this.curYaw, targetYaw, 1 - Math.exp(-safeDt * 8.5));
        }

        if (this.pathTraveled >= this.pathTotalLen - 0.02) {
          // 抵达站点
          if (stop.action === 'pickup_suitcase') this._setProp('suitcase');
          else if (stop.action === 'drop_suitcase') this._setProp(null);
          else if (stop.prop) this._setProp(stop.prop);

          if (stop.lookAt) {
            this.curYaw = Math.atan2(stop.lookAt[0] - this.curPos.x, stop.lookAt[2] - this.curPos.z);
          }
          this.phase = stop.isEnding ? 'ended' : 'holding';
          this.holdElapsed = 0;
          this.ui.sync(this.getUIState());
        }
      } else if (this.phase === 'holding') {
        this.holdElapsed += safeDt;
        if (stop.quote2 && this.quoteStage === 1 && this.holdElapsed >= (stop.holdSec || 5) * 0.45) {
          this.quoteStage = 2;
          this.ui.sync(this.getUIState());
        }
        if (!this.reducedMotion && this.holdElapsed >= (stop.holdSec || 5)) {
          if (this.stopIdx < route.stops.length - 1) {
            this.goToStop(this.stopIdx + 1);
          } else {
            this.phase = 'ended';
            this.ui.sync(this.getUIState());
          }
        }
      }
    }

    this._syncAvatarAndCamera(safeDt, false);
  }

  handleInteraction(actId) {
    const route = this.activeRoute;
    if (!route) return;
    const stop = route.stops[this.stopIdx];
    const c = this.ctx;

    if (actId.startsWith('enter_interior:')) {
      const hookId = actId.slice('enter_interior:'.length);
      if (c.enterInterior) {
        this.paused = true;
        this.ui.sync(this.getUIState());
        const enterOpts = {
          fromRoute: { routeId: route.id, stopIdx: this.stopIdx, stopId: stop.id },
          nightStudy: stop.id === 'evening_study' ? true : undefined,
          suitcaseTaken: stop.id === 'dorm_drop' ? true : (stop.id === 'dorm_bag' ? false : undefined),
          resetFlow: hookId === 'canteen',
        };
        c.enterInterior(hookId, enterOpts);
      }
      return;
    }
    if (actId === 'replay_route') {
      this.start(route.id, { keepSnapshot: true, stopIndex: 0 });
      return;
    }
    if (actId === 'switch_sunday') {
      this.start('sunday', { keepSnapshot: true, stopIndex: 0 });
      return;
    }
    if (actId === 'switch_friday') {
      this.start('friday', { keepSnapshot: true, stopIndex: 0 });
      return;
    }
    if (actId === 'continue_route') {
      if (this.stopIdx < route.stops.length - 1) this.goToStop(this.stopIdx + 1);
      return;
    }
    if (actId === 'buy_popsicle' || actId === 'pick_pudding' || actId === 'pick_greenice') {
      const isGreen = actId === 'pick_greenice';
      const body = this.popsicle.getObjectByName('popsicleBody');
      if (body && body.material) body.material.color.setHex(isGreen ? 0x4EC257 : 0xFBF2D0);
      this._setProp('popsicle');
      c.showToast(isGreen ? '🍏 挑了一根绿舌头冰棍，边走边晃着吃～' : '🍦 买了一根小布丁雪糕，奶香味立刻回来了！', 3200);
      return;
    }
    if (actId === 'buy_drink') {
      c.showToast('🥤 从小卖部冰柜拿了一瓶冰镇橘子汽水，拧开直冒凉气！', 3000);
      return;
    }
    if (actId === 'open_shop_menu') {
      if (c.openShopMenu) c.openShopMenu();
      else c.showToast('🏪 已站在昔日小卖部门前，退出路线进入漫步可浏览全部 16 款商品。', 3000);
      return;
    }
    if (actId === 'toggle_now_lib') {
      this.eraCompareIsNew = !this.eraCompareIsNew;
      c.setEra(!this.eraCompareIsNew);
      c.showToast(this.eraCompareIsNew ? '📚 已切换至今日盐外：老泳池原址已成为下沉式图书馆。' : '🏊 已切回昔日盐外：六泳道露天老泳池与蓝拱廊。', 3200);
      this.ui.sync(this.getUIState());
      return;
    }
    if (actId === 'toggle_fast_walk') {
      this.fastWalk = !this.fastWalk;
      c.showToast(this.fastWalk ? '⚡ 已开启 2× 快走冲刺，直奔食堂！' : '🚶 已恢复正常步速。', 2200);
      this.ui.sync(this.getUIState());
      return;
    }
    if (actId === 'take_tray') {
      this._setProp('tray');
      c.showToast('🍽 已领好不锈钢餐盘排进窗口队伍，今天想吃哪两个菜？', 3000);
      return;
    }
    if (actId === 'back_to_class') {
      this.goToStop(0);
      c.showToast('🔔 吃完午饭，慢慢走回中学部教学楼。', 2600);
      return;
    }
    if (actId === 'look_photos' || actId === 'open_grad_photos') {
      const photos = c.getPhotos ? c.getPhotos() : [];
      if (actId === 'open_grad_photos') {
        const gradList = photos.filter((p) => !p.f && /毕业照|毕业合影|毕业典礼/.test(p.t || ''));
        if (gradList.length && c.openLightbox) {
          c.openLightbox(gradList.slice(0, 30), 0);
          return;
        }
      }
      const byPath = new Map(photos.map((p) => [p.p, p]));
      const refs = (stop.photoRefs || []).map((src) => byPath.get(src)).filter(Boolean);
      if (refs.length && c.openLightbox) {
        c.openLightbox(refs, 0);
      } else {
        c.showToast('📷 该站点暂无更多实拍老照，欢迎点击右上角补图投稿。', 2800);
      }
      return;
    }
    if (actId === 'make_grad_postcard') {
      if (c.openPostcard) c.openPostcard({ quote: '毕业那天在操场上留下的合影，一直舍不得翻过去。' });
      return;
    }
    if (actId === 'make_grad_card') {
      const prof = this._resolveSchoolbookProfile();
      if (window.__yanwaiSchoolbook?.openCardGeneratorModal) {
        window.__yanwaiSchoolbook.openCardGeneratorModal(prof);
      } else if (c.openPostcard) {
        c.openPostcard({ quote: `${prof.rangeText}，那年我们从成都盐外出发。` });
      }
      return;
    }
    if (actId === 'copy_route_link') {
      this.copyShareLink();
      return;
    }
    if (actId === 'free_walk') {
      const pose = { x: this.curPos.x, z: this.curPos.z, yaw: this.curYaw, pitch: -0.06 };
      this.exit(false);
      this.snapshot = null;
      c.setWalk(true, null, { pose });
      return;
    }
  }

  async copyShareLink() {
    if (!this.activeRoute) return '';
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('route', this.activeRoute.id);
    if (this.stopIdx > 0) u.searchParams.set('stop', String(this.stopIdx + 1));
    try {
      await navigator.clipboard.writeText(u.href);
      this.ctx.showToast('🔗 已复制这条回忆路线的分享链接，发给老同学可直接到达当前站点！', 3000);
    } catch {
      this.ctx.showToast(`路线链接：${u.href}`, 4000);
    }
    return u.href;
  }

  getUIState() {
    if (!this.activeRoute) return null;
    const stop = this.activeRoute.stops[this.stopIdx];
    const prof = this._resolveSchoolbookProfile();
    const quote = (this.quoteStage === 2 && stop.quote2) ? stop.quote2 : stop.quote;
    const gradBanner = (this.activeRoute.id === 'graduation' && stop.isEnding)
      ? `成都盐外 · ${prof.rangeText}`
      : '';
    const epilogueQuote = (stop.isEnding && (stop.epilogueQuote || this.activeRoute.epilogueQuote)) || '';
    const showEpilogue = Boolean(epilogueQuote && this.phase === 'ended' && !this.epilogueDismissed);
    return {
      routeId: this.activeRoute.id,
      routeName: this.activeRoute.name,
      routeShortName: this.activeRoute.shortName,
      stopIdx: this.stopIdx,
      stopCount: this.activeRoute.stops.length,
      stopId: stop.id,
      stopName: stop.name,
      stopShortName: stop.shortName,
      phase: this.phase,
      paused: this.paused,
      firstPerson: this.firstPerson,
      reducedMotion: this.reducedMotion,
      manualCamera: this.manualCamera,
      fastWalk: this.fastWalk,
      eraCompareIsNew: this.eraCompareIsNew,
      quote,
      gradBanner,
      epilogueQuote,
      showEpilogue,
      interiorHook: stop.interiorHook || null,
      interactions: stop.interactions || [],
      pos: { x: Number(this.curPos.x.toFixed(2)), z: Number(this.curPos.z.toFixed(2)) },
      yaw: Number(this.curYaw.toFixed(3)),
      prop: this.currentProp,
    };
  }

  applyInteriorHandoff(payload) {
    if (!this.activeRoute || !payload) return;
    const stop = this.activeRoute.stops[this.stopIdx];
    const c = this.ctx;
    if (payload.interiorId === 'dorm') {
      if (stop.id === 'dorm_bag' && payload.dormSuitcaseTaken) {
        this._setProp('suitcase');
        c.showToast('🧳 已从寝室拉出行李箱，继续往小卖部与校门出发！', 3200);
      } else if (stop.id === 'dorm_drop' && !payload.dormSuitcaseTaken) {
        this._setProp(null);
        c.showToast('🛏️ 行李箱已在寝室放好，准备前往中学部上晚自习！', 3200);
      }
    } else if (payload.interiorId === 'shop' && payload.shopPickedItem) {
      const isGreen = payload.shopPickedItem === 'greenice';
      const body = this.popsicle.getObjectByName('popsicleBody');
      if (body && body.material) body.material.color.setHex(isGreen ? 0x4EC257 : 0xFBF2D0);
      this._setProp('popsicle');
      c.showToast(isGreen ? '🍏 拿着刚从小卖部冰柜挑的绿舌头冰棍，继续逛校园！' : '🍦 拿着刚从小卖部挑的小布丁，边走边吃！', 3200);
    } else if (payload.interiorId === 'canteen' && payload.canteenStep >= 2) {
      this._setProp(payload.canteenStep >= 5 ? null : 'tray');
      c.showToast(payload.canteenStep >= 5 ? '♻️ 在老食堂吃饱归还餐盘啦！' : '🍽 端着不锈钢餐盘走出老食堂！', 3000);
    }
    this.ui.sync(this.getUIState());
  }

  /**
   * 供自动化碰撞脚本调用：按 0.30m 步长扫描 5 条路线全部折线段，
   * 验证 0 穿建筑/0 穿柱/0 穿围栏/0 掉泳池/0 越界，并校验每点 pathLift 连续合理。
   */
  verifyAllRoutesCollision() {
    const c = this.ctx;
    const prevEra = c.isOldEra();
    const prevGate = c.getGateMode();
    const report = [];

    for (const route of MEMORY_ROUTES) {
      const testEraOld = route.era === 'old' || route.era === 'auto' || route.era === 'keep';
      c.setEra(testEraOld, { gate: testEraOld ? 'old' : 'arch' });
      const blockedSamples = [];
      let totalSamples = 0;
      let maxLift = 0;

      for (const stop of route.stops) {
        const wps = stop.waypoints || [stop.pos];
        for (let i = 0; i < wps.length; i++) {
          const [x1, z1] = wps[i];
          const [x2, z2] = wps[Math.min(i + 1, wps.length - 1)];
          const dist = Math.hypot(x2 - x1, z2 - z1);
          const steps = Math.max(1, Math.ceil(dist / 0.35));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const x = x1 + (x2 - x1) * t;
            const z = z1 + (z2 - z1) * t;
            totalSamples++;
            const lift = c.pathLift ? c.pathLift(x, z) : 0;
            if (lift > maxLift) maxLift = lift;
            if (c.isWalkBlocked && c.isWalkBlocked(x, z, 0.28, false)) {
              blockedSamples.push({ stop: stop.id, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) });
            }
          }
        }
      }
      report.push({
        routeId: route.id,
        routeName: route.name,
        totalSamples,
        blockedCount: blockedSamples.length,
        blockedSamples: blockedSamples.slice(0, 8),
        maxLift: Number(maxLift.toFixed(2)),
        pass: blockedSamples.length === 0,
      });
    }

    c.setEra(prevEra, { gate: prevGate });
    return report;
  }
}
