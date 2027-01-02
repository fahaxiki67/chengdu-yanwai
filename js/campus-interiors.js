// 成都盐外 · v81 五大建筑真三维室内漫游与互动引擎（严格按需动态加载，复用唯一 WebGLRenderer）
// 核心保证：
// 1. 独立 interiorScene 与室外 scene 完全隔离，退出室内 100% 释放室内专属资源，零触碰/零释放室外共享材质与纹理；
// 2. 复用室外键盘(WASD/方向键)、左下虚拟摇杆与触屏环视，支持第一/第三人称与镜头防穿墙/防穿天花板；
// 3. 门口返回室外自动退至安全点 + 2.0s 防重入冷却，杜绝门口反复进出死循环；
// 4. 完整打通五处建筑必做互动与 v80 路线联动（周五取箱、周日放箱/晚自习、夏天冰棍、中午食堂、毕业老教室/音乐厅）。

import * as THREE from 'three';
import {buildWing} from './school-wing.js?v=98';
import { makePerson, poseWalk } from './people.js?v=92';
import { fitCabinets, buildOutlook } from './window-view.js?v=92';
import {
  INTERIORS,
  INTERIOR_LIST,
  getInteriorConfig,
  isInteriorPosBlocked,
} from './interior-data.js?v=98';
import { SHOP_ITEMS } from './campus-shop-data.js?v=83';

let gltfLoaderPromise = null;
const interiorGlbBufferCache = new Map(); // 最多缓存 5 处轻量室内 GLB 原始二进制（总计约 135.6 KB），避免重复拉网，退出仍 100% 释放 WebGL 几何与材质
function getInteriorGltfLoader() {
  if (!gltfLoaderPromise) {
    const loaderUrl = new URL('../lib/addons/loaders/GLTFLoader.js?v=83', import.meta.url).href;
    gltfLoaderPromise = import(loaderUrl).then((m) => new m.GLTFLoader());
  }
  return gltfLoaderPromise;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function angleLerp(cur, target, alpha) {
  const diff = Math.atan2(Math.sin(target-cur), Math.cos(target-cur));
  return cur + diff * clamp(alpha, 0, 1);
}

// 室内专属低面数动态构件辅助：所有创建的几何与材质统一登记到 disposables，退出时 100% 干净释放
function createDisposableFactory(disposables) {
  const geoPool = new Map();
  const matPool = new Map();
  function boxGeo(w, h, d) {
    const k = `b:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
    if (!geoPool.has(k)) {
      const g = new THREE.BoxGeometry(w, h, d);
      geoPool.set(k, g);
      disposables.geometries.push(g);
    }
    return geoPool.get(k);
  }
  function cylGeo(rt, rb, h, seg = 10) {
    const k = `c:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${seg}`;
    if (!geoPool.has(k)) {
      const g = new THREE.CylinderGeometry(rt, rb, h, seg);
      geoPool.set(k, g);
      disposables.geometries.push(g);
    }
    return geoPool.get(k);
  }
  function stdMat(hex, opts = {}) {
    const k = `m:${hex}:${opts.roughness ?? 0.7}:${opts.metalness ?? 0.05}:${opts.emissive ?? 0}:${opts.emissiveIntensity ?? 0}:${opts.opacity ?? 1}:${opts.unique ? Math.random() : 0}`;
    if (!matPool.has(k)) {
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        roughness: opts.roughness ?? 0.72,
        metalness: opts.metalness ?? 0.05,
        emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
        emissiveIntensity: opts.emissiveIntensity ?? 0,
        transparent: (opts.opacity ?? 1) < 1,
        opacity: opts.opacity ?? 1,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      });
      matPool.set(k, m);
      disposables.materials.push(m);
    }
    return matPool.get(k);
  }
  function addBox(parent, hex, x, y, z, w, h, d, opts = {}) {
    const m = new THREE.Mesh(boxGeo(w, h, d), stdMat(hex, opts));
    m.position.set(x, y, z);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    parent.add(m);
    return m;
  }
  return { boxGeo, cylGeo, stdMat, addBox };
}

export class YanwaiInteriorController {
  constructor(ctx) {
    this.ctx = ctx;
    this.activeId = null;
    this.activeCfg = null;
    this.activeEntrance = null;
    this.fromRouteContext = null; // 记录从 v80 路线进入时的上下文
    this.savedOutdoorState = null;

    this.scene = null;
    this.disposables = { geometries: [], materials: [] };
    this.dynamicRefs = {};
    this.loading = false;
    this.loadCount = 0; // 记录动态按需加载次数，供内存压测校验
    this.enterCount = 0;
    this.exitCooldownUntil = 0;

    // 室内角色位置与视角（支持第一人称默认 + 第三人称切换）
    this.pos = new THREE.Vector3(0, 0, 0);
    this.yaw = Math.PI;
    this.pitch = -0.04;
    this.yawTarget = Math.PI;
    this.pitchTarget = -0.04;
    this.thirdPerson = false;
    this.avatarGroup = null;
    this.avatarPhase = 0;
    this.seatedId = null;
    this.seatedInfo = null;
    this.prevStandPos = null;
    this.exitTriggered = false;
    this.enteredAt = 0;

    // 五处室内可持久化/交互状态
    this.roomState = {
      classroomNight: false,
      dormLockerOpen: false,
      dormLightOff: false,
      dormSuitcaseTaken: false,
      canteenStep: 0, // 0进入 -> 1排队 -> 2领餐盘 -> 3选菜 -> 4就座用餐 -> 5归还餐盘
      canteenDishes: [],
      shopFreezerOpen: false,
      shopPickedItem: null, // 'pudding' | 'greenice' | itemId
      hallShowMode: false,
      hallPianoOpen: false,
    };

    // 室内拖拽环视状态
    this._dragActive = false;
    this._dragPid = null;
    this._dragX = 0;
    this._dragY = 0;

    this._ensureUI();
    this._bindCanvasLook();
  }

  isActive() {
    return Boolean(this.activeId && this.scene);
  }

  isInExitCooldown() {
    return performance.now() < this.exitCooldownUntil;
  }

  getActiveScene() {
    return this.scene;
  }

  getQualityTier() {
    const q = this.ctx.getQuality ? this.ctx.getQuality() : 'standard';
    if (q === 'low') return 'low';
    if (q === 'high') return 'high';
    return 'medium';
  }

  _ensureUI() {
    const stage = document.getElementById('stage');
    if (!stage) return;

    // 1. 柔和暖纸加载/切换过场层
    let fade = document.getElementById('interiorFadeOverlay');
    if (!fade) {
      fade = document.createElement('div');
      fade.id = 'interiorFadeOverlay';
      fade.className = 'interior-fade-overlay';
      fade.setAttribute('aria-hidden', 'true');
      fade.innerHTML = '<div class="interior-fade-card"><span class="interior-fade-title">正在推门进入…</span><span class="interior-fade-sub">加载三维室内空间</span></div>';
      stage.appendChild(fade);
    }
    this.fadeEl = fade;

    // 2. 室内专属精简暖纸 HUD（严禁多排厚重遮挡，手机端紧凑单行防溢出）
    let hud = document.getElementById('interiorHud');
    if (!hud) {
      hud = document.createElement('div');
      hud.id = 'interiorHud';
      hud.className = 'interior-hud';
      hud.hidden = true;
      hud.innerHTML = `
        <div class="interior-top-bar">
          <div class="interior-title-pill">
            <strong id="interiorNameLbl">老教室</strong>
            <span id="interiorSubLbl" class="interior-sub-tag">回忆示意</span>
          </div>
          <div class="interior-top-actions">
            <button type="button" id="interiorViewBtn" class="interior-btn" title="切换第一/第三人称">👁 第三人称</button>
            <button type="button" id="interiorNoteBtn" class="interior-btn" title="查看参考依据说明">ⓘ 说明</button>
            <button type="button" id="interiorExitBtn" class="interior-btn interior-btn-exit">↩ 离开室内</button>
          </div>
        </div>
        <div id="interiorStatusChip" class="interior-status-chip" hidden></div>
        <div class="interior-bottom-dock">
          <div id="interiorActionRow" class="interior-action-row"></div>
        </div>
      `;
      stage.appendChild(hud);
    }
    this.hudEl = hud;
    const toolbar = document.createElement('div');
    toolbar.id='roomTools';
    toolbar.innerHTML = '<button class="btn-pill" id="wingLink" hidden>去走廊</button><button class="btn-pill" id="roomReset">回到门口</button><button class="btn-pill" id="roomFov" aria-pressed="true">开阔视野</button><button class="btn-pill" id="roomPhoto">拍照</button><small>左右滑动选项</small>';
    document.querySelector('.campus-toolbar').appendChild(toolbar);
    toolbar.querySelector('#wingLink').onclick=()=>this._placeWing(this.wing.zone==='room'?'upper':'room');
    toolbar.querySelector('#roomPhoto').onclick=()=>{this._stopWalk();this.ctx.openPostcard({});};
    this.wide=true;
    toolbar.querySelector('#roomFov').onclick=(e)=>{
      this.wide=!this.wide;
      e.currentTarget.textContent=this.wide?'开阔视野':'标准视野';
      e.currentTarget.setAttribute('aria-pressed',String(this.wide));
      this._syncCamera(0,true);
    };
    toolbar.querySelector('#roomReset').onclick=()=>{
      const s=this.activeCfg.spawn;
      this.closeModal();
      document.getElementById('walkShopPanel').hidden=true;
      if(this.wing) this._placeWing(this.wing.zone==='room'?'room':'lower');
      else this._focus(s.x,s.z,s.yaw,s.pitch);
      this.hudEl.querySelector('#interiorActionRow').scrollLeft=0;
    };

    // 3. 室内互动暖纸轻弹窗（旧作业本、课表、食堂选菜、小卖部货架/冰柜、参考图说明）
    let modal = document.getElementById('interiorModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'interiorModal';
      modal.className = 'interior-modal';
      modal.hidden = true;
      modal.innerHTML = `
        <div class="interior-modal-card" role="dialog" aria-modal="true">
          <div class="interior-modal-head">
            <h3 id="interiorModalTitle">室内互动</h3>
            <button type="button" id="interiorModalClose" class="interior-modal-close" aria-label="关闭">✕</button>
          </div>
          <div id="interiorModalBody" class="interior-modal-body"></div>
        </div>
      `;
      stage.appendChild(modal);
    }
    this.modalEl = modal;

    const exitBtn = hud.querySelector('#interiorExitBtn');
    const viewBtn = hud.querySelector('#interiorViewBtn');
    const noteBtn = hud.querySelector('#interiorNoteBtn');
    const closeBtn = modal.querySelector('#interiorModalClose');

    exitBtn.addEventListener('click', (e) => { e.stopPropagation(); this.exit(); });
    viewBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setThirdPerson(!this.thirdPerson);
    });
    noteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._openNoteModal();
    });
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeModal();
    });
    modal.addEventListener('click', (e) => {
      if (e.target === modal) this.closeModal();
    });

    // 4. v98 音乐厅可弹三角钢琴迷你琴台（仅在音乐厅点击「弹奏舞台三角钢琴」时显示，支持触屏与键盘 A-K 及 3 首校园曲目）
    let pianoDock = document.getElementById('hallPianoDock');
    if (!pianoDock) {
      const PIANO_KEYS = [
        { midi: 60, note: 'do', key: 'A', code: 'KeyA' },
        { midi: 62, note: 're', key: 'S', code: 'KeyS' },
        { midi: 64, note: 'mi', key: 'D', code: 'KeyD' },
        { midi: 65, note: 'fa', key: 'F', code: 'KeyF' },
        { midi: 67, note: 'sol', key: 'G', code: 'KeyG' },
        { midi: 69, note: 'la', key: 'H', code: 'KeyH' },
        { midi: 71, note: 'si', key: 'J', code: 'KeyJ' },
        { midi: 72, note: 'do\'', key: 'K', code: 'KeyK' },
      ];
      pianoDock = document.createElement('div');
      pianoDock.id = 'hallPianoDock';
      pianoDock.className = 'hall-piano-dock';
      pianoDock.hidden = true;
      pianoDock.innerHTML = `
        <div class="hall-piano-head">
          <strong>舞台三角钢琴 · 音乐厅立体声混响</strong>
          <button type="button" id="hallPianoCloseBtn" class="interior-modal-close" aria-label="收起钢琴">✕</button>
        </div>
        <div class="hall-piano-songs" role="group" aria-label="校园旋律自动演奏">
          <button type="button" class="hall-piano-song-btn" data-piano-song="farewell">送别 · 毕业季</button>
          <button type="button" class="hall-piano-song-btn" data-piano-song="afterschool">梧桐道放学小品</button>
          <button type="button" class="hall-piano-song-btn" data-piano-song="twinkle">星光琴房小调</button>
          <button type="button" class="hall-piano-song-btn" id="hallPianoStopBtn" hidden>停止演奏</button>
        </div>
        <div class="hall-piano-keys" role="group" aria-label="八键钢琴键盘">
          ${PIANO_KEYS.map((k, idx) => `<button type="button" class="piano-key" data-midi="${k.midi}" data-kidx="${idx}" data-kcode="${k.code}"><b>${k.note}</b><small>${k.key}</small></button>`).join('')}
        </div>
        <p class="hall-piano-tip"><span>点按琴键或按键盘 A–K 试弹（弹琴自动调柔背景音乐）</span><span id="hallPianoStatus">待演奏</span></p>
      `;
      stage.appendChild(pianoDock);

      const pressKeyByIdx = (idx, midi) => {
        window.__yanwaiAudio?.playPianoNote?.(midi, 1.45, 0.76);
        this._pulsePianoKey3D(idx);
        const keyBtn = pianoDock.querySelector(`.piano-key[data-kidx="${idx}"]`);
        if (keyBtn) {
          keyBtn.classList.add('is-pressed');
          setTimeout(() => keyBtn.classList.remove('is-pressed'), 180);
        }
      };

      pianoDock.querySelectorAll('.piano-key').forEach((btn) => {
        btn.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          pressKeyByIdx(Number(btn.dataset.kidx || 0), Number(btn.dataset.midi || 60));
          const stEl = pianoDock.querySelector('#hallPianoStatus');
          if (stEl) stEl.textContent = `弹奏：${btn.querySelector('b')?.textContent || ''}`;
        });
      });

      const stopBtn = pianoDock.querySelector('#hallPianoStopBtn');
      const syncSongBtns = (activeId = null) => {
        pianoDock.querySelectorAll('[data-piano-song]').forEach((b) => {
          b.classList.toggle('active', b.dataset.pianoSong === activeId);
        });
        if (stopBtn) stopBtn.hidden = !activeId;
        const stEl = pianoDock.querySelector('#hallPianoStatus');
        if (stEl) {
          const songTitle = activeId ? (window.__yanwaiAudio?.pianoSongs?.[activeId]?.title || '演奏中') : '待演奏';
          stEl.textContent = activeId ? `自动演奏：${songTitle}` : '待演奏';
        }
      };
      this._syncPianoSongBtns = syncSongBtns;

      pianoDock.querySelectorAll('[data-piano-song]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const songId = btn.dataset.pianoSong;
          const ok = window.__yanwaiAudio?.playPianoSong?.(
            songId,
            (midi) => {
              const mapMidi = { 59: 6, 60: 0, 62: 1, 64: 2, 65: 3, 67: 4, 69: 5, 71: 6, 72: 7, 74: 7 };
              const kIdx = mapMidi[midi] ?? (midi % 8);
              this._pulsePianoKey3D(kIdx);
              const kb = pianoDock.querySelector(`.piano-key[data-kidx="${kIdx}"]`);
              if (kb) {
                kb.classList.add('is-pressed');
                setTimeout(() => kb.classList.remove('is-pressed'), 180);
              }
            },
            () => syncSongBtns(null)
          );
          if (ok) syncSongBtns(songId);
          else if (this.ctx.showToast) this.ctx.showToast('当前已开启全部静音，解除静音后即可听见钢琴声。', 2600);
        });
      });

      stopBtn?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        window.__yanwaiAudio?.stopPianoSong?.();
        syncSongBtns(null);
      });

      pianoDock.querySelector('#hallPianoCloseBtn')?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this._setHallPianoOpen(false);
      });

      window.addEventListener('keydown', (ev) => {
        if (!this.isActive() || this.activeId !== 'hall' || !this.roomState.hallPianoOpen) return;
        if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const hit = PIANO_KEYS.findIndex((k) => k.code === ev.code);
        if (hit >= 0) {
          ev.preventDefault();
          pressKeyByIdx(hit, PIANO_KEYS[hit].midi);
        }
      });
    }
    this.pianoDockEl = pianoDock;
  }

  _pulsePianoKey3D(kIdx = 0) {
    const refs = this.dynamicRefs;
    if (refs?.pianoKeys && refs.pianoKeys[kIdx]) {
      refs.pianoKeys[kIdx].userData.press = 1.0;
    }
    if (refs?.pianoAura) {
      refs.pianoAura.userData.glow = 1.0;
    }
  }

  _setHallPianoOpen(open) {
    const next = Boolean(open && this.activeId === 'hall');
    this.roomState.hallPianoOpen = next;
    if (this.pianoDockEl) this.pianoDockEl.hidden = !next;
    if (next) {
      const wt = document.getElementById('walkToast');
      if (wt) wt.hidden = true;
    } else {
      window.__yanwaiAudio?.stopPianoSong?.();
      this._syncPianoSongBtns?.(null);
    }
    this._renderHUD();
  }

  _bindCanvasLook() {
    const canvas = this.ctx.renderer?.domElement;
    if (!canvas) return;
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.isActive()) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      this._stopWalk();
      this._dragStart = [e.clientX,e.clientY];
      this._dragActive = true;
      this._dragPid = e.pointerId;
      this._dragX = e.clientX;
      this._dragY = e.clientY;
    }, { passive: true });
    window.addEventListener('pointermove', (e) => {
      if (!this.isActive() || !this._dragActive || e.pointerId !== this._dragPid) return;
      const dx = e.clientX - this._dragX;
      const dy = e.clientY - this._dragY;
      this._dragX = e.clientX;
      this._dragY = e.clientY;
      // 严守与室外漫步完全一致的四向直觉：“指哪看哪”
      this.yawTarget -= dx * 0.0042;
      this.pitchTarget = clamp(this.pitchTarget - dy * 0.0036, -0.58, 0.62);
    }, { passive: true });
    const endDrag = (e) => {
      if (this._dragActive && e.pointerId === this._dragPid) {
        if (e.type === 'pointerup' && this.wing?.zone==='room' && this.dynamicRefs.outlook && Math.hypot(e.clientX-this._dragStart[0], e.clientY-this._dragStart[1])<5) {
          const r = canvas.getBoundingClientRect();
          const ray = new THREE.Raycaster();
          ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1, y:1-2*(e.clientY-r.top)/r.height}, this.ctx.camera);
          // Hit the window opening even when the glass has already slid away.
          const east = this.activeId === 'classroom';
          const plane = east ? new THREE.Plane(new THREE.Vector3(1,0,0),-4.66)
                             : new THREE.Plane(new THREE.Vector3(0,0,1),3.78);
          const hit = ray.ray.intersectPlane(plane,new THREE.Vector3());
          if (hit && (east ? (hit.y>1 && hit.y<2.9 && Math.abs(hit.z)<4.84 && Math.abs(hit.z%2.5)>0.18 && Math.abs(hit.z%2.5)<2.32)
                           : (hit.y>1.04 && hit.y<2.62 && Math.abs(hit.x)<2.15))) {
            this.triggerInteraction(this.activeId==='classroom'?'look_window':'look_balcony');
          }
        }
        this._dragActive = false;
        this._dragPid = null;
      }
    };
    window.addEventListener('pointerup', endDrag, { passive: true });
    window.addEventListener('pointercancel', endDrag, { passive: true });
  }

  _showFade(visible, title = '', sub = '') {
    if (!this.fadeEl) return;
    if (title) {
      const t = this.fadeEl.querySelector('.interior-fade-title');
      if (t) t.textContent = title;
    }
    if (sub) {
      const s = this.fadeEl.querySelector('.interior-fade-sub');
      if (s) s.textContent = sub;
    }
    this.fadeEl.classList.toggle('show', Boolean(visible));
  }

  setThirdPerson(on) {
    if (on && this.seatedId) {
      this.ctx.showToast('坐下时使用第一人称，请先起身再切换视角。');
      return;
    }
    if (on && !this.thirdPerson) {
      // Leave enough space for the camera near an entrance, without crossing furniture.
      const s=this.activeCfg.spawn;
      if(Math.hypot(this.pos.x-s.x,this.pos.z-s.z)<.12 && Math.cos(this.yaw-s.yaw)>.98) {
        for(let n=0;n<12;n++) {
          if (!this._tryMove(Math.sin(s.yaw)*.1,Math.cos(s.yaw)*.1)) break;
        }
      }
    }
    this.thirdPerson = Boolean(on);
    if (this.avatarGroup) this.avatarGroup.visible = this.thirdPerson;
    const btn = document.getElementById('interiorViewBtn');
    if (btn) btn.textContent = this.thirdPerson ? '👁 第一人称' : '👁 第三人称';
    this._syncCamera(0, true);
  }

  // 构建极轻量化室内角色替身（0 新增纹理，退出即完整释放，绝不从室外 scene 摘除 walkAvatar 破坏室外结构）
  _buildInteriorAvatar(fac) {
    const g = new THREE.Group();
    g.name = 'interiorAvatar';
    const role=this.ctx.getWalkRole();
    const rig=makePerson({...role.profile,adult:role.isTeacher},this.ctx.getSeason());
    g.add(rig.model);

    // 室内手持道具占位（食堂餐盘 / 冰棍 / 行李箱）
    const handTray = new THREE.Group();
    fac.addBox(handTray, 0xcad2d9, 0, 0, 0, 0.40, 0.025, 0.28, { metalness: 0.5, roughness: 0.3 });
    const trayRice = fac.addBox(handTray, 0xf8f6ef, -0.10, 0.022, 0.05, 0.14, 0.022, 0.11);
    const trayVeg = fac.addBox(handTray, 0x5c9449, 0.09, 0.022, 0.05, 0.12, 0.022, 0.10);
    const trayMeat = fac.addBox(handTray, 0xc45c3c, 0.09, 0.022, -0.06, 0.12, 0.022, 0.10);
    trayRice.visible = false; trayVeg.visible = false; trayMeat.visible = false;
    handTray.position.set(0, 0.94, 0.34);
    handTray.visible = false;
    g.add(handTray);

    const handPopsicle = new THREE.Group();
    fac.addBox(handPopsicle, 0xd8a86c, 0, 0.05, 0, 0.018, 0.10, 0.010);
    const popBody = fac.addBox(handPopsicle, 0xfbf2d0, 0, 0.15, 0, 0.06, 0.12, 0.04, { unique: true });
    handPopsicle.position.set(0.28, 1.00, 0.24);
    handPopsicle.visible = false;
    g.add(handPopsicle);

    g.userData = { rig, handTray, trayRice, trayVeg, trayMeat, handPopsicle, popBody };
    g.visible = this.thirdPerson;
    return g;
  }

  // 为每处室内场景创建专属动态灯光与可动交互物件（0 新增纹理）
  _buildRoomDynamicDetails(id, scene, fac) {
    const refs = {};
    const tier = this.getQualityTier();

    // 基础室内环境光 + 柔和主方向光
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xcbc2b0, 0.85);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xfff6e5, 0.65);
    dir.position.set(4, 8, 3);
    scene.add(dir);
    refs.hemi = hemi;
    refs.dir = dir;

    if (id === 'classroom') {
      // 两排双管悬吊日光灯管（晚自习时高发光亮起）
      const lampMat = fac.stdMat(0xf8fbff, { roughness: 0.25, emissive: 0xfff8e6, emissiveIntensity: 0.35, unique: true });
      const lampGeo = fac.boxGeo(0.16, 0.05, 1.35);
      for (const lx of [-2.1, 0.0, 2.1]) {
        for (const lz of [-2.4, 0.0, 2.4]) {
          const lm = new THREE.Mesh(lampGeo, lampMat);
          lm.position.set(lx, 3.16, lz);
          scene.add(lm);
          fac.addBox(scene, 0xc2c6ca, lx, 3.36, lz - 0.45, 0.02, 0.36, 0.02);
          fac.addBox(scene, 0xc2c6ca, lx, 3.36, lz + 0.45, 0.02, 0.36, 0.02);
        }
      }
      // 3 台白色三叶吊扇（缓缓转动）
      refs.fans = [];
      for (const fz of [-1.4, 1.6]) {
        for (const fx of [-1.2, 1.2]) {
          const fg = new THREE.Group();
          fg.position.set(fx, 3.08, fz);
          fac.addBox(fg, 0xe8eaec, 0, 0.24, 0, 0.04, 0.46, 0.04);
          fac.addBox(fg, 0xf2f4f6, 0, 0, 0, 0.16, 0.08, 0.16);
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI * 2) / 3;
            const blade = fac.addBox(fg, 0xf6f7f8, Math.sin(ang) * 0.34, 0, Math.cos(ang) * 0.34, 0.11, 0.015, 0.56, { ry: ang });
            blade.name = 'blade';
          }
          scene.add(fg);
          refs.fans.push(fg);
        }
      }
      // 晚自习主光源
      const studyPt = new THREE.PointLight(0xfff1d2, 0.9, 14, 1.4);
      studyPt.position.set(0, 2.9, 0);
      scene.add(studyPt);

      // v92 寄宿生活细节：老教室后墙实体 3D 匿名黑板报＋值日表（0 新增纹理，退出自动释放，绝无真实学生姓名）
      const bbBack = new THREE.Group();
      bbBack.position.set(0.25, 1.82, 4.92);
      fac.addBox(bbBack, 0x6b472d, 0, 0, 0, 3.66, 1.24, 0.08);
      fac.addBox(bbBack, 0x1e4438, 0, 0, -0.045, 3.48, 1.08, 0.03);
      // 粉笔色彩区块（主题报头 + 三栏板报插画框 + 粉笔文字横条示意）
      fac.addBox(bbBack, 0xe89b52, 0, 0.36, -0.068, 1.38, 0.14, 0.012);
      fac.addBox(bbBack, 0x7bc2a8, -1.05, 0.02, -0.068, 0.88, 0.56, 0.012);
      fac.addBox(bbBack, 0xf2e4c4, 0.05, 0.02, -0.068, 0.96, 0.56, 0.012);
      fac.addBox(bbBack, 0xe6a89c, 1.08, 0.02, -0.068, 0.82, 0.56, 0.012);
      for (let ln = 0; ln < 4; ln++) {
        fac.addBox(bbBack, 0xfaf6ea, 0.05, 0.18 - ln * 0.11, -0.076, 0.72, 0.022, 0.008);
      }
      // 匿名值日表白板框（紧邻黑板报西侧，仅标「值日小组」格线，严禁姓名）
      fac.addBox(bbBack, 0xd8d2c4, -2.52, -0.02, -0.02, 0.92, 1.06, 0.05);
      fac.addBox(bbBack, 0x265e51, -2.52, 0.38, -0.052, 0.84, 0.14, 0.012);
      for (let row = 0; row < 5; row++) {
        fac.addBox(bbBack, 0x9aa4a0, -2.52, 0.22 - row * 0.15, -0.052, 0.78, 0.016, 0.008);
      }
      scene.add(bbBack);

      // v96 教室烟火气细节（0 新增纹理，全部走 fac.addBox 退出 100% 释放，严格落于讲台/课桌/窗台不阻走道）
      const crSmoke = new THREE.Group();
      // 1) 黑板粉笔槽与彩色粉笔盒 + 粉笔擦 + 讲台红色作业本摞与保温杯
      fac.addBox(crSmoke, 0xe8d9b8, -0.45, 1.15, -4.84, 0.14, 0.05, 0.08);
      fac.addBox(crSmoke, 0x5c4738, -0.18, 1.15, -4.84, 0.14, 0.045, 0.06);
      fac.addBox(crSmoke, 0xc84b3c, 0.92, 0.99, -4.12, 0.26, 0.08, 0.19, { ry: 0.08 });
      fac.addBox(crSmoke, 0xfaf6ec, 0.95, 1.05, -4.10, 0.24, 0.04, 0.18, { ry: -0.05 });
      fac.addBox(crSmoke, 0x3b6e84, 1.38, 1.06, -4.18, 0.075, 0.22, 0.075);
      // 2) 课桌错落书本、打开的练习册、文具盒与水杯（对应三列双人桌坐标）
      const deskProps = [
        [-2.35, -1.55, 0x3c6f96, 0x62a88c],
        [-2.20, 0.65,  0xc85d44, 0xe8b54f],
        [-0.15, -0.55, 0x4b8058, 0x5288b0],
        [0.20,  1.65,  0x8b5e83, 0xd88856],
        [2.32,  -1.25, 0x3e6b8a, 0x70a894],
        [2.15,  1.10,  0xc27848, 0x4e7aa0],
      ];
      for (const [dx, dz, bCol, cupCol] of deskProps) {
        fac.addBox(crSmoke, bCol, dx - 0.12, 0.77, dz, 0.24, 0.036, 0.18, { ry: 0.12 });
        fac.addBox(crSmoke, 0xfaf6ec, dx + 0.10, 0.765, dz + 0.03, 0.28, 0.02, 0.19, { ry: -0.06 });
        fac.addBox(crSmoke, cupCol, dx + 0.26, 0.84, dz - 0.12, 0.065, 0.16, 0.065);
      }
      // 3) 东侧窗台两盆生机绿萝盆栽 + 后角扫帚与垃圾桶
      for (const pz of [-1.85, 1.35]) {
        fac.addBox(crSmoke, 0xc97b54, 4.18, 1.02, pz, 0.18, 0.16, 0.18);
        fac.addBox(crSmoke, 0x3d8248, 4.18, 1.18, pz, 0.24, 0.18, 0.24);
      }
      fac.addBox(crSmoke, 0x5a6872, -3.72, 0.22, 4.78, 0.28, 0.42, 0.28);
      fac.addBox(crSmoke, 0xa88254, -3.32, 0.62, 4.86, 0.03, 1.18, 0.03, { rz: 0.12 });
      fac.addBox(crSmoke, 0xd4b678, -3.24, 0.10, 4.86, 0.16, 0.20, 0.06, { rz: 0.12 });
      scene.add(crSmoke);

      // v98 教室窗边斜阳丁达尔光束 + 空中飘浮粉笔微尘 + 同步校园时间的墙面挂钟（0 新增纹理，全部自动释放）
      const crSunGroup = new THREE.Group();
      const beamMat = fac.stdMat(0xffe9b5, { emissive: 0xffd98a, emissiveIntensity: 0.65, opacity: 0.075, doubleSide: true, unique: true });
      beamMat.depthWrite = false;
      for (const bz of [-2.4, 0.0, 2.4]) {
        const shaft = new THREE.Mesh(fac.boxGeo(3.6, 0.12, 1.55), beamMat);
        shaft.position.set(2.55, 1.72, bz);
        shaft.rotation.z = 0.44;
        crSunGroup.add(shaft);
      }
      const dustMotes = [];
      const moteMat = fac.stdMat(0xfff4cf, { emissive: 0xffe49c, emissiveIntensity: 0.9, opacity: 0.42, unique: true });
      moteMat.depthWrite = false;
      const moteGeo = fac.boxGeo(0.022, 0.022, 0.022);
      for (let mi = 0; mi < 16; mi++) {
        const m = new THREE.Mesh(moteGeo, moteMat);
        const bx = 0.9 + (mi % 4) * 0.82;
        const by = 1.15 + ((mi * 37) % 10) * 0.14;
        const bz = -2.8 + (mi / 16) * 5.6;
        m.position.set(bx, by, bz);
        m.userData = { bx, by, bz, ph: mi * 0.78 };
        crSunGroup.add(m);
        dustMotes.push(m);
      }
      scene.add(crSunGroup);

      // 黑板右上方空白墙面走动挂钟（指针同步校园 simMin，避开红横幅与右侧原墙框）
      const clockGroup = new THREE.Group();
      clockGroup.position.set(2.15, 2.78, -4.90);
      fac.addBox(clockGroup, 0x3b4846, 0, 0, 0, 0.34, 0.34, 0.04);
      fac.addBox(clockGroup, 0xfaf6ec, 0, 0, 0.022, 0.28, 0.28, 0.01);
      const hourHand = new THREE.Group();
      hourHand.position.set(0, 0, 0.032);
      fac.addBox(hourHand, 0x22282a, 0, 0.038, 0, 0.016, 0.08, 0.008);
      const minHand = new THREE.Group();
      minHand.position.set(0, 0, 0.036);
      fac.addBox(minHand, 0x9e3a2c, 0, 0.052, 0, 0.011, 0.11, 0.008);
      clockGroup.add(hourHand, minHand);
      scene.add(clockGroup);

      refs.sunbeams = crSunGroup;
      refs.dustMotes = dustMotes;
      refs.clockHour = hourHand;
      refs.clockMin = minHand;
      refs.lampMat = lampMat;
      refs.studyPt = studyPt;
    } else if (id === 'dorm') {
      // v92 寄宿生活细节：寝室阳台上方晾衣杆与晾晒的盐外蓝白校服（纯几何 0 新增纹理，退出 100% 释放）
      const dryGroup = new THREE.Group();
      fac.addBox(dryGroup, 0xc0c8ce, 0, 2.38, -2.68, 3.45, 0.032, 0.032, { metalness: 0.55, roughness: 0.35 });
      for (const hx of [-0.95, 0.85]) {
        fac.addBox(dryGroup, 0xd8cab2, hx, 2.28, -2.68, 0.44, 0.024, 0.024);
        fac.addBox(dryGroup, 0xf6f4ec, hx, 1.96, -2.68, 0.40, 0.56, 0.06);
        fac.addBox(dryGroup, 0x23477c, hx, 2.15, -2.68, 0.44, 0.14, 0.068);
        fac.addBox(dryGroup, 0x1e3352, hx, 1.56, -2.68, 0.32, 0.28, 0.055);
      }
      scene.add(dryGroup);

      // v96 寝室寄宿烟火气（书桌书摞/水杯/笔筒/小闹钟、上下铺整洁被褥枕头与毛巾、阳台牙刷杯/脸盆/拖鞋，0 新增纹理）
      const dormSmoke = new THREE.Group();
      // 书桌课本摞、笔筒、马克杯、小闹钟
      fac.addBox(dormSmoke, 0x3b678a, -1.76, 0.82, 2.25, 0.24, 0.09, 0.18);
      fac.addBox(dormSmoke, 0xc86446, -1.76, 0.89, 2.25, 0.22, 0.06, 0.17, { ry: 0.12 });
      fac.addBox(dormSmoke, 0xe8d8b8, -1.62, 0.84, 2.58, 0.075, 0.12, 0.075);
      fac.addBox(dormSmoke, 0x62a898, -1.86, 0.84, 2.56, 0.07, 0.10, 0.07);
      // 左右下铺叠得方正的蓝白格/暖米色被褥与枕头 + 床尾毛巾
      for (const [bx, qCol, pCol] of [[-1.62, 0x7da2bf, 0xf6f2e8], [1.62, 0xd8b896, 0xf4efe4]]) {
        fac.addBox(dormSmoke, qCol, bx, 0.72, -0.76, 0.66, 0.22, 0.56);
        fac.addBox(dormSmoke, pCol, bx, 0.66, 0.28, 0.54, 0.12, 0.34);
        fac.addBox(dormSmoke, 0xe8cf96, bx * 0.76, 0.84, 0.62, 0.04, 0.32, 0.22);
      }
      // 阳台大理石洗漱台彩色牙刷杯、牙膏与洗漱脸盆 + 一双小拖鞋
      for (const [cx, col] of [[-1.15, 0x5da4c4], [-0.88, 0xe8968a], [0.85, 0x7ab882]]) {
        fac.addBox(dormSmoke, col, cx, 0.90, -3.38, 0.075, 0.11, 0.075);
      }
      fac.addBox(dormSmoke, 0x5a9cc6, -1.55, 0.88, -3.38, 0.34, 0.11, 0.34);
      fac.addBox(dormSmoke, 0xe69c92,  1.45, 0.88, -3.38, 0.34, 0.11, 0.34);
      fac.addBox(dormSmoke, 0x4e7aa4, -0.92, 0.03, -0.10, 0.11, 0.04, 0.24, { ry: 0.15 });
      fac.addBox(dormSmoke, 0x4e7aa4, -0.78, 0.03, -0.06, 0.11, 0.04, 0.24, { ry: -0.08 });
      scene.add(dormSmoke);
      // 可动画开关的左侧储物柜门（绕铰链旋转 95°）
      const doorPivot = new THREE.Group();
      doorPivot.position.set(1.48, 1.02, 2.28);
      fac.addBox(doorPivot, 0xb2b7be, 0, 0, 0.28, 0.04, 1.98, 0.56);
      fac.addBox(doorPivot, 0x70767e, -0.03, 0.06, 0.46, 0.03, 0.14, 0.025);
      scene.add(doorPivot);
      refs.lockerPivot = doorPivot;
      refs.lockerAngle = 0;

      // 可取放 3D 行李箱（床下 x=+1.20, z=0.25 ↔ 走道中 x=+0.38, z=0.45）
      const sc = new THREE.Group();
      fac.addBox(sc, 0x3a5872, 0, 0.31, 0, 0.36, 0.52, 0.22);
      fac.addBox(sc, 0x1f2c38, 0, 0.32, 0, 0.37, 0.05, 0.23);
      fac.addBox(sc, 0xc8cfd6, -0.08, 0.74, -0.02, 0.02, 0.40, 0.02);
      fac.addBox(sc, 0xc8cfd6, 0.08, 0.74, -0.02, 0.02, 0.40, 0.02);
      fac.addBox(sc, 0x1f2c38, 0, 0.94, -0.02, 0.20, 0.03, 0.03);
      sc.position.set(1.32, 0, 0.18);
      scene.add(sc);
      refs.suitcase = sc;

      // 顶部日光灯 + 书桌蓝绿暖光小台灯（参照 D1 lm_035）
      const lampMat = fac.stdMat(0xffffff, { emissive: 0xfff7e4, emissiveIntensity: 0.75, unique: true });
      const tube = new THREE.Mesh(fac.boxGeo(0.14, 0.05, 1.30), lampMat);
      tube.position.set(0, 3.04, 0.2);
      scene.add(tube);
      // 书桌蓝绿台灯
      fac.addBox(scene, 0x3c8a96, -1.86, 0.80, 2.95, 0.14, 0.05, 0.14);
      fac.addBox(scene, 0x3c8a96, -1.88, 0.96, 2.95, 0.03, 0.30, 0.03);
      const deskLampMat = fac.stdMat(0x4ba6b3, { emissive: 0xffd27d, emissiveIntensity: 0.12, unique: true });
      const shade = new THREE.Mesh(fac.boxGeo(0.18, 0.12, 0.18), deskLampMat);
      shade.position.set(-1.80, 1.12, 2.95);
      scene.add(shade);

      const mainPt = new THREE.PointLight(0xfff5e0, 1.1, 10, 1.5);
      mainPt.position.set(0, 2.8, 0.4);
      scene.add(mainPt);
      const deskPt = new THREE.PointLight(0xffcb78, 0.2, 5.5, 1.6);
      deskPt.position.set(-1.55, 1.18, 2.95);
      scene.add(deskPt);

      // v98 寝室熄灯后窗帘缝隙静谧银蓝月光束（仅熄灯且非雨天显示，0 新增纹理）
      const moonMat = fac.stdMat(0x9fc2f0, { emissive: 0x7ea8e6, emissiveIntensity: 0.72, opacity: 0.095, doubleSide: true, unique: true });
      moonMat.depthWrite = false;
      const moonBeam = new THREE.Mesh(fac.boxGeo(1.18, 0.08, 3.35), moonMat);
      moonBeam.position.set(0, 1.38, -1.62);
      moonBeam.rotation.x = 0.42;
      moonBeam.visible = false;
      scene.add(moonBeam);

      refs.moonBeam = moonBeam;
      refs.lampMat = lampMat;
      refs.deskLampMat = deskLampMat;
      refs.mainPt = mainPt;
      refs.deskPt = deskPt;
    } else if (id === 'canteen') {
      // 两排白色三叶吊扇（参照 F1 lm_020）+ 明亮格栅灯
      refs.fans = [];
      for (const fx of [-2.2, 2.2]) {
        for (const fz of [-3.4, 0.4, 4.2]) {
          const fg = new THREE.Group();
          fg.position.set(fx, 3.55, fz);
          fac.addBox(fg, 0xeaecef, 0, 0.26, 0, 0.045, 0.52, 0.045);
          fac.addBox(fg, 0xf6f7f9, 0, 0, 0, 0.18, 0.09, 0.18);
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI * 2) / 3;
            fac.addBox(fg, 0xf8f9fa, Math.sin(ang) * 0.42, 0, Math.cos(ang) * 0.42, 0.12, 0.016, 0.72, { ry: ang });
          }
          scene.add(fg);
          refs.fans.push(fg);
        }
      }
      // 窗口内值班打饭阿姨简影（2 位戴白帽白围裙）
      for (const ax of [-3.7, 0.0]) {
        const ag = new THREE.Group();
        ag.position.set(ax, 0, -7.75);
        const worker = makePerson({adult:true,style:'labcoat',cut:'bun',slim:true,shirt:0xf8f6f1,pants:0x414a54,skin:0xf4c598,hair:0x332824,height:.97});
        ag.add(worker.model);
        fac.addBox(ag,0xfffdf6,0,1.65,0,.31,.126,.30);
        scene.add(ag);
      }
      // 桌面上放的动态就餐餐盘（就座用餐时亮出）
      const seatTray = new THREE.Group();
      fac.addBox(seatTray, 0xcfd6dc, 0, 0, 0, 0.40, 0.024, 0.28, { metalness: 0.45, roughness: 0.3 });
      fac.addBox(seatTray, 0xfaf7ef, -0.10, 0.02, 0.05, 0.14, 0.022, 0.11);
      fac.addBox(seatTray, 0x5c9449, 0.09, 0.02, 0.05, 0.12, 0.022, 0.10);
      fac.addBox(seatTray, 0xc85c3a, 0.09, 0.02, -0.06, 0.12, 0.022, 0.10);
      seatTray.position.set(3.55, 0.785, 0.48);
      seatTray.visible = false;
      scene.add(seatTray);
      refs.seatTray = seatTray;

      // v96 老食堂烟火气：保温台不锈钢大菜盆（翠绿青菜/红烧肉/番茄炒蛋/紫菜汤锅）、餐桌纸巾盒醋瓶与缓升窗口热气（0 新增纹理）
      const canteenSmoke = new THREE.Group();
      const dishCols = [0x4c8c42, 0xa84c32, 0xe8b63a, 0xc86b42, 0x6ba04c, 0xd6964e];
      for (let di = 0; di < dishCols.length; di++) {
        const dx = -4.2 + di * 1.65;
        fac.addBox(canteenSmoke, 0xc4ccd2, dx, 0.96, -6.58, 0.72, 0.10, 0.52, { metalness: 0.42, roughness: 0.32 });
        fac.addBox(canteenSmoke, dishCols[di], dx, 1.01, -6.58, 0.62, 0.04, 0.42);
      }
      // 窗口暖色菜单灯带
      fac.addBox(canteenSmoke, 0xfff0cc, 0, 2.38, -6.12, 9.6, 0.16, 0.06, { emissive: 0xffd284, emissiveIntensity: 0.68 });
      // 餐桌纸巾盒与小醋瓶/辣椒罐
      for (const [tx, tz] of [[-4.65, -2.55], [-4.65, 3.25], [4.65, -2.55], [4.65, 3.25]]) {
        fac.addBox(canteenSmoke, 0xf2e6c9, tx, 0.81, tz, 0.18, 0.09, 0.11);
        fac.addBox(canteenSmoke, 0x5c3628, tx + 0.18, 0.83, tz, 0.055, 0.13, 0.055);
        fac.addBox(canteenSmoke, 0xb83828, tx - 0.16, 0.81, tz, 0.065, 0.09, 0.065);
      }
      scene.add(canteenSmoke);
      // 6 缕缓缓上升的饭菜热气软片（退出 100% 自动销毁）
      refs.steamPuffs = [];
      for (let si = 0; si < 6; si++) {
        const puff = fac.addBox(scene, 0xfffcf5, -3.8 + si * 1.52, 1.15 + (si % 3) * 0.25, -6.52, 0.22, 0.18, 0.08, { opacity: 0.22 });
        puff.userData.baseX = -3.8 + si * 1.52;
        puff.userData.phase = si * 1.1;
        refs.steamPuffs.push(puff);
      }

      const winPt = new THREE.PointLight(0xfff0d4, 1.2, 16, 1.4);
      winPt.position.set(0, 2.7, -5.8);
      scene.add(winPt);
      if (tier !== 'low') {
        const midPt = new THREE.PointLight(0xfffaf0, 0.85, 18, 1.4);
        midPt.position.set(0, 3.4, 2.0);
        scene.add(midPt);
      }
    } else if (id === 'shop') {
      // 可平滑推拉的白色冰柜透明玻璃顶盖
      const lid = new THREE.Group();
      lid.position.set(-2.75, 0.85, -1.15);
      fac.addBox(lid, 0xd8eef7, 0, 0, -0.38, 0.82, 0.025, 0.82, { opacity: 0.62 });
      fac.addBox(lid, 0xe8edf2, 0, 0.015, 0.02, 0.84, 0.03, 0.05);
      scene.add(lid);
      refs.freezerLid = lid;
      refs.freezerSlide = 0;

      // 柜台后亲切的小卖部阿姨（营业员区 z=+1.18，招手微动）
      const aunt = new THREE.Group();
      aunt.position.set(0.15, 0, 1.18);
      const vendor=makePerson({adult:true,style:'badge',cut:'bob',slim:true,shirt:0xc95546,pants:0x324455,skin:0xefc59e,hair:0x30211b,height:1.02});
      vendor.model.rotation.y=Math.PI;
      aunt.add(vendor.model);
      fac.addBox(aunt,0xffe8cc,0,1.02,-.147,.327,.42,.019);
      scene.add(aunt);
      refs.aunt = aunt;

      // 门外晴朗蓝天与男生宿舍剪影背景板（位于北口外 z=-4.2）
      fac.addBox(scene, 0xa8d4f0, 0, 1.8, -4.4, 9.0, 4.4, 0.1, { emissive: 0x8cc2e6, emissiveIntensity: 0.4 });
      fac.addBox(scene, 0xeae5d9, 0, 1.8, -4.2, 5.4, 3.2, 0.12); // 男生宿舍白楼剪影
      // 顶部日光灯
      fac.addBox(scene, 0xffffff, -1.4, 2.94, 0.2, 1.4, 0.05, 0.12, { emissive: 0xfff8e6, emissiveIntensity: 0.85 });
      fac.addBox(scene, 0xffffff, 1.4, 2.94, 0.2, 1.4, 0.05, 0.12, { emissive: 0xfff8e6, emissiveIntensity: 0.85 });
      // v96 小卖部柜台烟火气：红色零钱盒、五彩糖果罐、暖水瓶/关东煮小锅、棒棒糖插架与冰柜内彩盒（0 新增纹理）
      const shopSmoke = new THREE.Group();
      fac.addBox(shopSmoke, 0xc83a2c, -0.68, 0.99, 0.26, 0.26, 0.08, 0.18); // 红色零钱盒
      fac.addBox(shopSmoke, 0xe8f4f8, 0.72, 1.06, 0.24, 0.16, 0.22, 0.16, { opacity: 0.56 }); // 透明糖果罐
      fac.addBox(shopSmoke, 0xf2a83b, 0.72, 1.02, 0.24, 0.12, 0.12, 0.12);
      fac.addBox(shopSmoke, 0x3b7a58, 1.28, 1.10, 0.30, 0.16, 0.30, 0.16); // 老式绿白暖水瓶
      fac.addBox(shopSmoke, 0xd84c3c, 1.28, 1.27, 0.30, 0.10, 0.06, 0.10);
      fac.addBox(shopSmoke, 0x2f3b38, -1.28, 1.06, 0.28, 0.30, 0.22, 0.04, { rx: -0.18 }); // 小黑板价签立牌
      for (let li = 0; li < 5; li++) {
        const lCol = [0xe85a64, 0xf4c442, 0x5ab878, 0x64a4e2, 0xd876b8][li];
        fac.addBox(shopSmoke, lCol, -0.16 + li * 0.06, 1.08, 0.18, 0.036, 0.036, 0.036);
      }
      // 冰柜内部五彩冰棍盒排布
      for (let ii = 0; ii < 4; ii++) {
        const iCol = [0xfcf3cf, 0x54b862, 0xf4a498, 0x8ac4e8][ii];
        fac.addBox(shopSmoke, iCol, -2.75, 0.70, -1.68 + ii * 0.32, 0.64, 0.12, 0.24);
      }
      scene.add(shopSmoke);
      const pt = new THREE.PointLight(0xfff5e2, 1.15, 11, 1.4);
      pt.position.set(0, 2.6, -0.2);
      scene.add(pt);
    } else if (id === 'hall') {
      // 舞台主屏动态光效面（正常照明柔和校园蓝灰 ↔ 演出模式暖金星光氛围）
      const screenMat = fac.stdMat(0x2d4866, { roughness: 0.35, emissive: 0x2b4a70, emissiveIntensity: 0.35, unique: true });
      const screenMesh = new THREE.Mesh(fac.boxGeo(8.16, 4.00, 0.02), screenMat);
      screenMesh.position.set(0, 3.55, -7.70);
      scene.add(screenMesh);
      refs.screenMat = screenMat;

      // 正常照明：观众席主暖光 + 舞台主光
      const hallMainPt = new THREE.PointLight(0xfff3de, 1.4, 26, 1.2);
      hallMainPt.position.set(0, 6.1, 3.5);
      scene.add(hallMainPt);
      const stagePt = new THREE.PointLight(0xffe9c2, 1.2, 18, 1.2);
      stagePt.position.set(0, 5.8, -4.2);
      scene.add(stagePt);

      // 演出照明专属追光灯束（半透明柔和光锥，正常模式隐藏，演出模式亮起）
      const showGroup = new THREE.Group();
      const beamMatGold = fac.stdMat(0xffd27a, { emissive: 0xffc45e, emissiveIntensity: 0.9, opacity: 0.16, doubleSide: true, unique: true });
      const beamMatBlue = fac.stdMat(0x74b8ff, { emissive: 0x5aa4ff, emissiveIntensity: 0.85, opacity: 0.14, doubleSide: true, unique: true });
      [
        { x: -2.4, z: -4.2, rz: 0.18, mat: beamMatBlue },
        { x: 0.0,  z: -4.5, rz: 0.0,  mat: beamMatGold },
        { x: 2.4,  z: -4.2, rz: -0.18, mat: beamMatBlue },
      ].forEach((b) => {
        const cone = new THREE.Mesh(fac.cylGeo(0.22, 1.85, 5.2, 14), b.mat);
        cone.position.set(b.x, 3.45, b.z);
        cone.rotation.z = b.rz;
        showGroup.add(cone);
      });
      const showSpotL = new THREE.PointLight(0x6eb4ff, 1.5, 16, 1.3);
      showSpotL.position.set(-3.2, 5.5, -4.0);
      const showSpotR = new THREE.PointLight(0xffb866, 1.7, 16, 1.3);
      showSpotR.position.set(2.5, 5.5, -4.0);
      showGroup.add(showSpotL, showSpotR);
      showGroup.visible = false;
      scene.add(showGroup);

      // v96 音乐厅仪式烟火气：台沿一排暖金地脚灯、舞台两侧迎宾鲜花盆栽、演讲台红文件夹与侧翼黑色三角钢琴轮廓（0 新增纹理）
      const hallSmoke = new THREE.Group();
      const footLampMat = fac.stdMat(0xffe0a2, { emissive: 0xffc66e, emissiveIntensity: 0.35, unique: true });
      for (let fi = -3; fi <= 3; fi++) {
        const fl = new THREE.Mesh(fac.boxGeo(0.24, 0.08, 0.14), footLampMat);
        fl.position.set(fi * 1.15, 0.88, -1.52);
        hallSmoke.add(fl);
      }
      for (const fx of [-4.15, 4.15]) {
        fac.addBox(hallSmoke, 0xd8cec0, fx, 1.06, -1.78, 0.36, 0.42, 0.36);
        fac.addBox(hallSmoke, 0x3b7846, fx, 1.42, -1.78, 0.48, 0.36, 0.48);
        fac.addBox(hallSmoke, 0xd64a42, fx, 1.62, -1.78, 0.24, 0.14, 0.24);
      }
      // 舞台左侧立式/三角钢琴简影与琴凳（位于 x=-4.4, z=-4.8 绝不挡中央主舞台动线）
      fac.addBox(hallSmoke, 0x1c2026, -4.35, 1.56, -4.85, 1.32, 0.34, 1.62, { roughness: 0.24, metalness: 0.18 });
      fac.addBox(hallSmoke, 0x14171c, -4.35, 1.82, -4.96, 1.24, 0.05, 1.25, { rx: 0.28, roughness: 0.22, metalness: 0.22 }); // 微微撑开的三角钢琴琴盖
      fac.addBox(hallSmoke, 0x262a30, -4.35, 1.44, -4.08, 1.22, 0.04, 0.28);
      // v98 8 枚可同步按下微动的 3D 白键与温暖音符光晕（0 新增纹理，全部自动释放）
      const pianoKeys = [];
      for (let ki = 0; ki < 8; ki++) {
        const km = fac.stdMat(0xfcfaf4, { roughness: 0.28, emissive: 0xffcf7a, emissiveIntensity: 0.0, unique: true });
        const kMesh = new THREE.Mesh(fac.boxGeo(0.125, 0.042, 0.22), km);
        const kx = -4.84 + ki * 0.14;
        kMesh.position.set(kx, 1.485, -4.04);
        kMesh.userData = { baseY: 1.485, press: 0 };
        hallSmoke.add(kMesh);
        pianoKeys.push(kMesh);
      }
      const pianoAuraMat = fac.stdMat(0xffd98c, { emissive: 0xffca68, emissiveIntensity: 0.9, opacity: 0.0, doubleSide: true, unique: true });
      pianoAuraMat.depthWrite = false;
      const pianoAura = new THREE.Mesh(fac.boxGeo(1.18, 0.06, 0.28), pianoAuraMat);
      pianoAura.position.set(-4.35, 1.54, -4.04);
      pianoAura.userData = { glow: 0 };
      hallSmoke.add(pianoAura);
      for (const [lx, lz] of [[-4.85, -4.20], [-3.85, -4.20], [-4.35, -5.48]]) {
        fac.addBox(hallSmoke, 0x1c2026, lx, 1.14, lz, 0.09, 0.60, 0.09);
      }
      fac.addBox(hallSmoke, 0x262a30, -4.35, 1.10, -3.52, 0.68, 0.50, 0.34);
      scene.add(hallSmoke);

      refs.pianoKeys = pianoKeys;
      refs.pianoAura = pianoAura;
      refs.footLampMat = footLampMat;
      refs.hallMainPt = hallMainPt;
      refs.stagePt = stagePt;
      refs.showGroup = showGroup;
    }

    return refs;
  }

  _applyRoomVisualStates() {
    const id = this.activeId;
    const refs = this.dynamicRefs;
    if (!id || !refs) return;
    const simMin = typeof this.ctx?.getSimMin === 'function' ? this.ctx.getSimMin() : null;
    const weatherMode = typeof this.ctx?.getWeatherMode === 'function' ? this.ctx.getWeatherMode() : 'sunny';
    const isOldEra = typeof this.ctx?.isOldEra === 'function' ? this.ctx.isOldEra() : true;
    const sunDir = typeof this.ctx?.getSunDir === 'function' ? this.ctx.getSunDir() : [0.45, 0.78, 0.42];
    const isNightEnv = simMin !== null ? simMin >= 1145 : (id === 'classroom' ? this.roomState.classroomNight : this.roomState.dormLightOff);
    const isRainEnv = weatherMode === 'rain';
    const isSnowEnv = weatherMode === 'snow';
    const isSunsetEnv = !isNightEnv && simMin !== null && simMin >= 960 && simMin < 1145;
    const isEarlyEnv = !isNightEnv && simMin !== null && simMin < 510;

    if (refs.dir && Array.isArray(sunDir) && sunDir.length === 3) {
      refs.dir.position.set(sunDir[0] * 10, Math.max(3.5, sunDir[1] * 10), sunDir[2] * 10);
    }

    this.wing?.setNight(id === 'classroom' ? (this.roomState.classroomNight || isNightEnv) : (this.roomState.dormLightOff || isNightEnv));
    refs.outlook?.light({
      night: id === 'classroom' ? (this.roomState.classroomNight || isNightEnv) : (this.roomState.dormLightOff || isNightEnv),
      simMin: simMin !== null ? simMin : ((id === 'classroom' ? this.roomState.classroomNight : this.roomState.dormLightOff) ? 1210 : 725),
      weatherMode,
      isOldEra,
      sunDir,
    });

    if (id === 'classroom') {
      const night = this.roomState.classroomNight || isNightEnv;

      if (refs.hemi) {
        refs.hemi.intensity = night ? 0.34 : (isRainEnv ? 0.64 : (isSnowEnv ? 0.82 : (isSunsetEnv ? 0.72 : 0.88)));
      }
      if (refs.dir) {
        refs.dir.intensity = night ? 0.14 : (isRainEnv ? 0.24 : (isSnowEnv ? 0.42 : (isSunsetEnv ? 0.86 : (isEarlyEnv ? 0.58 : 0.68))));
        refs.dir.color.setHex(night ? 0x8faed8 : (isSunsetEnv ? 0xffb36e : (isRainEnv ? 0xc2d0dc : (isSnowEnv ? 0xeaf2fa : (isEarlyEnv ? 0xfff0d4 : 0xfff7e8)))));
      }
      if (refs.studyPt) {
        refs.studyPt.intensity = night ? 1.55 : (isRainEnv ? 0.85 : 0.55);
        refs.studyPt.color.setHex(night ? 0xffe9be : 0xfff8ea);
      }
      if (refs.lampMat) refs.lampMat.emissiveIntensity = night ? 1.35 : (isRainEnv ? 0.65 : 0.28);
      if (refs.sunbeams) {
        refs.sunbeams.visible = !night && !isRainEnv && !isSnowEnv;
      }
      if (refs.clockHour && refs.clockMin) {
        const curM = simMin !== null ? simMin : (night ? 1210 : 600);
        const hAng = -((curM % 720) / 720) * Math.PI * 2;
        const mAng = -((curM % 60) / 60) * Math.PI * 2;
        refs.clockHour.rotation.z = hAng;
        refs.clockMin.rotation.z = mAng;
      }
    } else if (id === 'dorm') {
      const off = this.roomState.dormLightOff || isNightEnv;

      if (refs.hemi) {
        refs.hemi.intensity = off ? 0.22 : (isRainEnv ? 0.62 : (isSnowEnv ? 0.80 : (isSunsetEnv ? 0.68 : 0.86)));
      }
      if (refs.dir) {
        refs.dir.intensity = off ? 0.08 : (isRainEnv ? 0.22 : (isSnowEnv ? 0.38 : (isSunsetEnv ? 0.76 : (isEarlyEnv ? 0.50 : 0.58))));
        refs.dir.color.setHex(off ? 0x8ca8d4 : (isSunsetEnv ? 0xffb36e : (isRainEnv ? 0xc2d0dc : (isSnowEnv ? 0xeaf2fa : (isEarlyEnv ? 0xfff0d4 : 0xfff7e8)))));
      }
      if (refs.mainPt) refs.mainPt.intensity = off ? 0.08 : (isRainEnv ? 1.25 : 1.15);
      if (refs.deskPt) refs.deskPt.intensity = off ? 1.25 : 0.18;
      if (refs.lampMat) refs.lampMat.emissiveIntensity = off ? 0.06 : 0.85;
      if (refs.deskLampMat) refs.deskLampMat.emissiveIntensity = off ? 1.15 : 0.10;
      if (refs.moonBeam) refs.moonBeam.visible = Boolean(off && !isRainEnv);
      if (refs.suitcase) {
        if (this.roomState.dormSuitcaseTaken) {
          refs.suitcase.position.set(0.32, 0, 0.58);
          refs.suitcase.rotation.y = -0.35;
        } else {
          refs.suitcase.position.set(1.32, 0, 0.18);
          refs.suitcase.rotation.y = 0;
        }
      }
    } else if (id === 'canteen') {
      if (this.scene) this.scene.background = new THREE.Color(0xefede6);
      const step = this.roomState.canteenStep;
      const ud = this.avatarGroup?.userData;
      if (ud?.handTray) {
        ud.handTray.visible = step >= 2 && step < 4;
        const hasFood = step >= 3;
        ud.trayRice.visible = hasFood;
        ud.trayVeg.visible = hasFood;
        ud.trayMeat.visible = hasFood;
      }
      if (refs.seatTray) {
        refs.seatTray.visible = step === 4;
      }
    } else if (id === 'shop') {
      if (this.scene) this.scene.background = new THREE.Color(0xe6eef2);
      const ud = this.avatarGroup?.userData;
      if (ud?.handPopsicle) {
        const picked = this.roomState.shopPickedItem;
        ud.handPopsicle.visible = picked === 'pudding' || picked === 'greenice';
        if (ud.popBody?.material) {
          ud.popBody.material.color.setHex(picked === 'greenice' ? 0x4eb857 : 0xfbf2d0);
        }
      }
    } else if (id === 'hall') {
      const show = this.roomState.hallShowMode;
      if (this.scene) this.scene.background = new THREE.Color(show ? 0x10131c : 0xe4dfd4);
      if (refs.hemi) refs.hemi.intensity = show ? 0.22 : 0.90;
      if (refs.dir) refs.dir.intensity = show ? 0.12 : 0.62;
      if (refs.hallMainPt) refs.hallMainPt.intensity = show ? 0.15 : 1.45;
      if (refs.stagePt) refs.stagePt.intensity = show ? 1.85 : 1.15;
      if (refs.showGroup) refs.showGroup.visible = show;
      if (refs.screenMat) {
        refs.screenMat.color.setHex(show ? 0x3b2a52 : 0x2d4866);
        refs.screenMat.emissive.setHex(show ? 0xd48b48 : 0x2b4a70);
        refs.screenMat.emissiveIntensity = show ? 0.72 : 0.32;
      }
      if (refs.footLampMat) {
        refs.footLampMat.emissiveIntensity = show ? 1.45 : 0.32;
      }
    }
  }

  async enter(interiorId, opts = {}) {
    const cfg = getInteriorConfig(interiorId);
    if (!cfg || this.loading) return { ok: false, reason: 'invalid_or_loading' };
    if (this.activeId === cfg.id) return { ok: true, id: cfg.id, alreadyActive: true };

    // 如果当前在另一处室内，先干净释放
    if (this.activeId) this._disposeActiveScene();

    this.loading = true;
    const instant = Boolean(opts.instant);
    if (!instant) this._showFade(true, `正在走进${cfg.name}…`, cfg.fullName);

    try {
      // 保存室外相机、模式与路线现场
      if (!this.savedOutdoorState) {
        const c = this.ctx;
        this.savedOutdoorState = {
          mode: c.getMode ? c.getMode() : 'walk',
          walkPose: c.getWalkPose ? c.getWalkPose() : null,
          camPos: c.camera.position.clone(),
          camTgt: c.controls.target.clone(),
          controlsEnabled: c.controls.enabled,
          fov: c.camera.fov, near: c.camera.near,
          pinsVisible: c.getPinsVisible ? c.getPinsVisible() : true,
        };
      }
      this.fromRouteContext = opts.fromRoute || null;
      this.activeEntrance = opts.entrance || cfg.outdoorEntrances[0];

      // 预设联动初始态（例如周日返校路线默认拉出箱子/晚自习默认开晚自习灯光）
      if (cfg.id === 'classroom' && opts.nightStudy !== undefined) {
        this.roomState.classroomNight = Boolean(opts.nightStudy);
      }
      if (cfg.id === 'dorm' && opts.suitcaseTaken !== undefined) {
        this.roomState.dormSuitcaseTaken = Boolean(opts.suitcaseTaken);
      }
      if (cfg.id === 'shop') {
        this.roomState.shopFreezerOpen = false;
        this.roomState.shopPickedItem = null;
      }
      if (cfg.id === 'canteen' && (opts.resetFlow || !opts.fromRoute)) {
        this.roomState.canteenStep = 0;
        this.roomState.canteenDishes = [];
      }

      // 动态加载对应室内 GLB（首次按需网络拉取并缓存 15-44KB 二进制，重进零网络请求秒开，退出仍 100% 释放 WebGL 几何与材质）
      const loader = await getInteriorGltfLoader();
      const url = new URL(cfg.glbUrl, import.meta.url).href;
      let rawBuf = interiorGlbBufferCache.get(cfg.id);
      if (!rawBuf) {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${cfg.glbUrl}`);
        rawBuf = await resp.arrayBuffer();
        interiorGlbBufferCache.set(cfg.id, rawBuf);
        this.loadCount += 1;
      }
      const gltf = await loader.parseAsync(rawBuf.slice(0), '');

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xede7db);
      this.disposables = { geometries: [], materials: [] };

      const root = gltf.scene || new THREE.Group();
      root.traverse((obj) => {
        if (obj.isMesh || obj.isInstancedMesh) {
          if (obj.geometry) this.disposables.geometries.push(obj.geometry);
          const isGlass = /glass/i.test(obj.name || obj.material?.name || '');
          const isMetal = /metal/i.test(obj.name || obj.material?.name || '');
          const mat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: isGlass ? 0.16 : (isMetal ? 0.34 : 0.80),
            metalness: isGlass ? 0.18 : (isMetal ? 0.55 : 0.03),
            transparent: isGlass,
            opacity: isGlass ? 0.45 : 1.0,
          });
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
            else obj.material.dispose?.();
          }
          obj.material = mat;
          this.disposables.materials.push(mat);
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });
      scene.add(root);

      const fac = createDisposableFactory(this.disposables);
      this.dynamicRefs = this._buildRoomDynamicDetails(cfg.id, scene, fac);
      fitCabinets(cfg.id, root, scene, fac);
      this.roomState.windowOpen = false;
      if (cfg.id === 'classroom' || cfg.id === 'dorm') {
        const outlook = buildOutlook(root, scene, fac, cfg.id === 'classroom');
        this.dynamicRefs.outlook = outlook;
        this.wing=buildWing(cfg,root,scene,this.disposables);
        this.disposables.materials.push(...outlook.plain);
      }
      this.avatarGroup = this._buildInteriorAvatar(fac);
      scene.add(this.avatarGroup);

      this.scene = scene;
      this.activeId = cfg.id;
      this.activeCfg = cfg;
      this.enterCount += 1;
      this.enteredAt = performance.now();
      this.exitTriggered = false;
      this.seatedId = null;
      this.seatedInfo = null;
      this.prevStandPos = null;

      // 定位室内出生点
      const sp = cfg.spawn;
      this.pos.set(sp.x, cfg.getFloorY(sp.x, sp.z), sp.z);
      this.yaw = this.yawTarget = sp.yaw;
      this.pitch = this.pitchTarget = sp.pitch || -0.04;
      if(this.wing) this.wing.place(this, opts.fromRoute || opts.directRoom ? 'room' : 'lower');
      this.thirdPerson = Boolean(opts.thirdPerson);
      if (this.avatarGroup) this.avatarGroup.visible = this.thirdPerson;

      // 暂停室外 OrbitControls 与地标浮标，保持左下虚拟摇杆可见可用
      if (this.ctx.controls) this.ctx.controls.enabled = false;
      if (this.ctx.onEnterInterior) this.ctx.onEnterInterior(cfg);
      document.body.classList.add('in-interior');

      this._applyRoomVisualStates();
      this._syncCamera(0, true);
      this._renderHUD();

      if (this.ctx.showToast) {
        this.ctx.showToast(this.wing?.zone==='lower'?'沿走廊向前，左侧上楼。点下方按钮可自动带路。':`🚪 已进入「${cfg.fullName}」，可拖动环视，用摇杆或方向键行走。`, 3400);
      }
      return { ok: true, id: cfg.id, name: cfg.fullName };
    } catch (err) {
      console.error('[v81 interior enter failed]', err);
      this._disposeActiveScene();
      if (this.ctx.showToast) this.ctx.showToast('室内模型加载失败，请重试。', 3000);
      return { ok: false, error: String(err) };
    } finally {
      this.loading = false;
      if (!instant) {
        setTimeout(() => this._showFade(false), 180);
      } else {
        this._showFade(false);
      }
    }
  }

  _disposeActiveScene() {
    this.closeModal();
    this.roomState.hallPianoOpen = false;
    if (this.pianoDockEl) this.pianoDockEl.hidden = true;
    window.__yanwaiAudio?.stopPianoSong?.();
    window.__yanwaiAudio?.stopMovement?.();
    this._syncPianoSongBtns?.(null);
    this.wing?.dispose();
    this.wing=null;
    this._dragActive=false;
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.isMesh || obj.isInstancedMesh) {
          if (obj.geometry && !this.disposables.geometries.includes(obj.geometry)) {
            this.disposables.geometries.push(obj.geometry);
          }
          if (obj.isInstancedMesh && typeof obj.dispose === 'function') {
            try { obj.dispose(); } catch {}
          }
        }
      });
      while (this.scene.children.length > 0) {
        this.scene.remove(this.scene.children[0]);
      }
    }
    // 严格只释放室内专属几何体与材质，绝不碰任何室外共享对象或纹理！
    const seenGeo = new Set();
    for (const g of this.disposables.geometries) {
      if (g && !seenGeo.has(g)) { seenGeo.add(g); try { g.dispose(); } catch {} }
    }
    const seenMat = new Set();
    for (const m of this.disposables.materials) {
      if (m && !seenMat.has(m)) { seenMat.add(m); try { m.dispose(); } catch {} }
    }
    this.disposables = { geometries: [], materials: [] };
    this.scene = null;
    this.dynamicRefs = {};
    this.avatarGroup = null;
    this.activeId = null;
    this.activeCfg = null;
    this.seatedId = null;
    this.seatedInfo = null;
  }

  exit(opts = {}) {
    if (!this.activeId) return { ok: false, reason: 'not_active' };
    const prevId = this.activeId;
    const prevCfg = this.activeCfg;
    const entrance = this.activeEntrance || prevCfg?.outdoorEntrances?.[0];
    const fromRoute = this.fromRouteContext;
    const saved = this.savedOutdoorState;
    const instant = Boolean(opts.instant);

    // 2.0s 门口防重入冷却：100% 杜绝退到门口又被立刻吸回室内的死循环！
    this.exitCooldownUntil = performance.now() + 2000;
    this.exitTriggered = true;

    if (!instant) this._showFade(true, '正在走出建筑…', '回到盐外校园');

    this._disposeActiveScene();
    this.hudEl.querySelector("#interiorActionRow").scrollLeft = 0;
    document.body.classList.remove('in-interior');
    if (this.hudEl) this.hudEl.hidden = true;

    // 恢复室外控制器、视野与准确室外返回坐标
    const c = this.ctx;
    if (saved) {
      if (c.camera && saved.fov) {
        c.camera.fov = saved.fov;
        c.camera.near = saved.near;
        c.camera.updateProjectionMatrix();
      }
      if (c.controls) c.controls.enabled = saved.controlsEnabled !== false;
    }

    const retPose = entrance
      ? { x: entrance.returnX, z: entrance.returnZ, yaw: entrance.returnYaw, pitch: -0.06 }
      : saved?.walkPose;

    const handoffPayload = {
      interiorId: prevId,
      dormSuitcaseTaken: this.roomState.dormSuitcaseTaken,
      shopPickedItem: this.roomState.shopPickedItem,
      canteenStep: this.roomState.canteenStep,
      classroomNight: this.roomState.classroomNight,
      fromRoute,
      returnPose: retPose,
    };

    if (c.onExitInterior) c.onExitInterior(handoffPayload, saved);

    this.savedOutdoorState = null;
    this.fromRouteContext = null;
    this.activeEntrance = null;

    if (!instant) {
      setTimeout(() => this._showFade(false), 180);
    } else {
      this._showFade(false);
    }
    return { ok: true, exitedId: prevId, returnPose: retPose };
  }

  _tryMove(dx, dz) {
    if (!this.activeCfg || this.seatedId) return false;
    const cfg = this.activeCfg;
    if (this.wing) return this.wing.move(this.pos,dx,dz);
    const pad = 0.28;
    let moved = false;
    const nx = this.pos.x + dx;
    const nz = this.pos.z + dz;
    if (!isInteriorPosBlocked(cfg, nx, nz, pad)) {
      this.pos.x = nx;
      this.pos.z = nz;
      moved = true;
    } else {
      // 分轴滑动碰撞，沿墙/桌边顺滑滑行不卡死
      if (Math.abs(dx) > 1e-4 && !isInteriorPosBlocked(cfg, nx, this.pos.z, pad)) {
        this.pos.x = nx;
        moved = true;
      }
      if (Math.abs(dz) > 1e-4 && !isInteriorPosBlocked(cfg, this.pos.x, nz, pad)) {
        this.pos.z = nz;
        moved = true;
      }
    }
    this.pos.y = cfg.getFloorY(this.pos.x, this.pos.z);
    return moved;
  }

  // 严格镜头防穿墙与防穿天花板裁剪（确保第一人称和第三人称都 100% 在墙体净空内）
  _clampCamInsideRoom(camPos) {
    const b = this.activeCfg?.bounds;
    if (!b) return camPos;
    if(this.wing) {
      // Pull the shoulder camera toward the player if a turn would put it through a partition.
      const dx=camPos.x-this.pos.x,dz=camPos.z-this.pos.z;
      const n=Math.ceil(Math.hypot(dx,dz)/.085);
      let prev=this.pos.y;
      for(let k=1;k<=n;k++){
        const h=this.wing.surface(this.pos.x+dx*k/n,this.pos.z+dz*k/n,prev,.18);
        if(h==null || Math.abs(h-prev)>.28 || Math.abs(h-this.pos.y)>.68) {
          camPos.x=this.pos.x+dx*(k-1)/n;
          camPos.z=this.pos.z+dz*(k-1)/n;
          break;
        }
        prev=h;
      }
      camPos.y=clamp(camPos.y,prev+.72,prev+2.78);
      return camPos;
    }
    const margin = 0.22;
    camPos.x = clamp(camPos.x, b.minX + margin, b.maxX - margin);
    camPos.z = clamp(camPos.z, b.minZ + margin, b.maxZ - margin);
    const fy = this.activeCfg.getFloorY(camPos.x, camPos.z);
    camPos.y = clamp(camPos.y, fy + 0.55, b.ceilY - 0.16);
    return camPos;
  }

  _syncCamera(dt, instant = false) {
    if (!this.activeCfg || !this.ctx.camera) return;
    const cam = this.ctx.camera;
    const cfg = this.activeCfg;
    // Keep a useful horizontal field in portrait orientation. Limit distortion at the edges.
    const small = cfg.id === 'shop' || cfg.id === 'dorm';
    const fov = (this.wide ? 0 : -12) + clamp((small ? 64 : 60) + Math.max(0, 1.52-cam.aspect)*25, 60, 84);
    if (cam.fov !== fov || cam.near !== .065) {
      cam.fov=fov; cam.near=.065; cam.updateProjectionMatrix();
    }

    if (instant || dt <= 0) {
      this.yaw = this.yawTarget;
      this.pitch = this.pitchTarget;
    } else {
      const k = 1 - Math.exp(-dt * 14);
      this.yaw = angleLerp(this.yaw, this.yawTarget, k);
      this.pitch = this.pitch + (this.pitchTarget - this.pitch) * k;
    }

    const fy = this.seatedInfo ? (this.seatedInfo.seatPos.y ?? cfg.getFloorY(this.pos.x, this.pos.z)) : (this.wing ? this.pos.y : cfg.getFloorY(this.pos.x, this.pos.z));
    this.pos.y = fy;

    if (this.avatarGroup) {
      this.avatarGroup.position.set(this.pos.x, this.seatedId ? fy - 0.24 : fy, this.pos.z);
      this.avatarGroup.rotation.y = this.yaw;
      this.avatarGroup.visible = this.thirdPerson;
    }

    const fwdX = Math.sin(this.yaw) * Math.cos(this.pitch);
    const fwdY = Math.sin(this.pitch);
    const fwdZ = Math.cos(this.yaw) * Math.cos(this.pitch);

    const eyeH = this.seatedInfo ? (this.seatedInfo.seatEyeY || 1.18) : 1.56;
    const targetCam = new THREE.Vector3();
    const targetLook = new THREE.Vector3();

    if (this.thirdPerson && !this.seatedId) {
      const dist = 2.15;
      const backX = Math.sin(this.yaw);
      const backZ = Math.cos(this.yaw);
      targetCam.set(this.pos.x - backX * dist, fy + 1.88, this.pos.z - backZ * dist);
      this._clampCamInsideRoom(targetCam);
      const gap = Math.hypot(targetCam.x-this.pos.x,targetCam.z-this.pos.z);
      if (gap<1.18) {
        targetCam.y = Math.min(cfg.bounds.ceilY-.2,fy+2.38);
      }
      if (this.avatarGroup) this.avatarGroup.visible = gap > .52;
      targetLook.set(this.pos.x + fwdX * 3.6, fy + 1.32 + fwdY * 2.0, this.pos.z + fwdZ * 3.6);
    } else {
      if (this.avatarGroup) this.avatarGroup.visible = false;
      targetCam.set(this.pos.x, fy + eyeH, this.pos.z);
      this._clampCamInsideRoom(targetCam);
      targetLook.set(targetCam.x + fwdX * 6.0, targetCam.y + fwdY * 6.0, targetCam.z + fwdZ * 6.0);
    }

    if (instant || dt <= 0) {
      cam.position.copy(targetCam);
    } else {
      cam.position.lerp(targetCam, 1 - Math.exp(-dt * 12));
    }
    if(this.wing && this.thirdPerson) this._clampCamInsideRoom(cam.position);
    cam.lookAt(targetLook);
  }

  update(dt, inputs = {}) {
    if (!this.isActive()) return;
    const safeDt = clamp(dt || 0, 0, 0.08);
    const cfg = this.activeCfg;

    // 读取键盘(WASD/方向键)与左下虚拟摇杆
    const blocked=!this.modalEl.hidden || document.querySelector('#cardModal.open,#lightbox.open');
    const keys = blocked ? {} : inputs.walkKeys || {};
    const joy = (!blocked && inputs.walkJoy) || { active: false, x: 0, y: 0 };
    const fKey = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const rKey = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const inF = joy.active && Math.abs(joy.y) > 0.08 ? joy.y : fKey;
    const inR = joy.active && Math.abs(joy.x) > 0.08 ? joy.x : rKey;

    let moving = false;
    if (!this.seatedId && Math.hypot(inF, inR) > 0.08) {
      this._stopWalk();
      const speed = (keys.ShiftLeft || keys.ShiftRight) ? 3.8 : 2.65;
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      // 前方为 (sinY, cosY)，右侧为 (-cosY, sinY)
      const dx = (sinY * inF - cosY * inR) * speed * safeDt;
      const dz = (cosY * inF + sinY * inR) * speed * safeDt;
      moving = this._tryMove(dx, dz);
    } else if(!blocked && this.wing?.path) moving=this.wing.step(this,safeDt);
    if(this.wing){
      const area=this.wing.area(this.pos);
      if(area!==this.wing.zone){
        this.wing.zone=area;
        this._renderHUD();
      }
    }

    // 室内脚步声实时同步（带房间混响，停步瞬间归零）
    if (window.__yanwaiAudio?.syncMovement) {
      const onStairs = this.wing?.zone === 'flight1' || this.wing?.zone === 'flight2';
      window.__yanwaiAudio.syncMovement({
        moving,
        speed: moving ? ((keys.ShiftLeft || keys.ShiftRight) ? 5.6 : 3.2) : 0,
        dt: safeDt,
        onStairs,
        pullingSuitcase: false,
        surface: 'indoor',
      });
    }

    // 室内角色轻步行摆臂动画
    if (this.avatarGroup?.visible && this.avatarGroup?.userData) {
      const rig=this.avatarGroup.userData.rig;
      if(moving) this.avatarPhase+=safeDt*8;
      poseWalk(rig,this.avatarPhase,moving?1:0,0,0,0,performance.now()*.001,true);
    }

    // 动态建筑构件微动画（吊扇旋转、微尘缓漂、钢琴琴键回弹、储物柜门平滑开合、冰柜盖平滑推拉、小卖部阿姨点头）
    const refs = this.dynamicRefs;
    refs.outlook?.update(safeDt, this.roomState.windowOpen);
    if (refs.fans) {
      const spin = safeDt * 2.2;
      for (const f of refs.fans) f.rotation.y += spin;
    }
    if (refs.dustMotes && refs.sunbeams?.visible) {
      const tSec = performance.now() * 0.001;
      for (const m of refs.dustMotes) {
        const u = m.userData;
        m.position.x = u.bx + Math.sin(tSec * 0.48 + u.ph) * 0.14;
        m.position.y = u.by + Math.sin(tSec * 0.36 + u.ph * 1.4) * 0.12;
        m.position.z = u.bz + Math.cos(tSec * 0.42 + u.ph) * 0.14;
      }
    }
    if (refs.pianoKeys) {
      for (const km of refs.pianoKeys) {
        if (km.userData.press > 0.001) {
          km.userData.press = Math.max(0, km.userData.press - safeDt * 4.2);
          km.position.y = km.userData.baseY - km.userData.press * 0.022;
          if (km.material) km.material.emissiveIntensity = km.userData.press * 0.95;
        }
      }
    }
    if (refs.pianoAura && refs.pianoAura.userData.glow > 0.001) {
      refs.pianoAura.userData.glow = Math.max(0, refs.pianoAura.userData.glow - safeDt * 1.6);
      if (refs.pianoAura.material) refs.pianoAura.material.opacity = refs.pianoAura.userData.glow * 0.22;
    }
    if (refs.steamPuffs) {
      const tSec = performance.now() * 0.001;
      for (const p of refs.steamPuffs) {
        const cyc = (tSec * 0.42 + p.userData.phase) % 1;
        p.position.y = 1.08 + cyc * 0.82;
        p.position.x = p.userData.baseX + Math.sin(tSec * 1.4 + p.userData.phase) * 0.07;
        if (p.material) p.material.opacity = Math.sin(cyc * Math.PI) * 0.24;
      }
    }
    if (refs.lockerPivot) {
      const targetAng = this.roomState.dormLockerOpen ? -Math.PI * 0.54 : 0;
      refs.lockerAngle += (targetAng - refs.lockerAngle) * Math.min(1, safeDt * 8);
      refs.lockerPivot.rotation.y = refs.lockerAngle;
    }
    if (refs.freezerLid) {
      const targetS = this.roomState.shopFreezerOpen ? 0.68 : 0;
      refs.freezerSlide += (targetS - refs.freezerSlide) * Math.min(1, safeDt * 8);
      refs.freezerLid.position.z = -1.15 + refs.freezerSlide;
    }
    if (refs.aunt) {
      refs.aunt.rotation.z = Math.sin(performance.now() * 0.002) * 0.03;
    }

    this._syncCamera(safeDt, false);

    // 走出室内出口感应（进入 1.2s 后才允许自动走出口离开，避免出生在门附近立刻误触发退出）
    if (!this.exitTriggered && !this.seatedId && performance.now() - this.enteredAt > 1200 && moving) {
      const inZone = (z) => z && this.pos.x >= z.minX && this.pos.x <= z.maxX && this.pos.z >= z.minZ && this.pos.z <= z.maxZ;
      const leaving=this.wing ? this.wing.zone==='lower' && this.wing.local(this.pos.x,this.pos.z).v>13.27 && Math.abs(this.wing.local(this.pos.x,this.pos.z).u)<1.03 : inZone(cfg.exitZone) || inZone(cfg.exitZone2);
      if (leaving) {
        this.exit();
      }
    }
  }

  _placeWing(where) {
    if(!this.wing) return;
    this.closeModal();
    this.wing.place(this,where);
    this._syncCamera(0,true);
    this._renderHUD();
    document.getElementById('interiorActionRow').scrollLeft=0;
  }

  _stopWalk(){
    if(!this.wing?.path) return;
    this.wing.path=null;
    this._renderHUD();
  }

  _renderHUD() {
    if (!this.hudEl || !this.activeCfg) return;
    const cfg = this.activeCfg;
    this.hudEl.hidden = false;
    const nameEl = this.hudEl.querySelector('#interiorNameLbl');
    const subEl = this.hudEl.querySelector('#interiorSubLbl');
    const viewBtn = this.hudEl.querySelector('#interiorViewBtn');
    const statusChip = this.hudEl.querySelector('#interiorStatusChip');
    const actionRow = this.hudEl.querySelector('#interiorActionRow');

    const w=this.wing;
    const corridor=w && w.zone!=='room';
    const link=document.getElementById('wingLink');
    link.hidden=!w;
    if(w) link.textContent=corridor?'直达'+w.target:'去走廊';
    document.getElementById('roomReset').textContent=corridor?'回一楼':'回到门口';
    if (nameEl) nameEl.textContent = corridor?w.name+' · '+({lower:'一楼',upper:'二楼',flight1:'楼梯',flight2:'楼梯',landing:'转角平台'})[w.zone]:cfg.fullName;
    if (subEl) subEl.textContent = corridor?'楼层布局为回忆示意':cfg.badge;
    if (viewBtn) viewBtn.textContent = this.thirdPerson ? '👁 第一人称' : '👁 第三人称';

    // 状态提示条（如食堂当前步骤 / 教室灯光 / 寝室行李箱）
    let statusText = '';
    if (cfg.id === 'canteen') {
      const stepLabels = ['① 已进食堂 · 先去排队领餐盘', '② 正在窗口排队', '③ 已领五格不锈钢餐盘 · 去窗口选菜', '④ 菜打好啦 · 找宝蓝餐桌坐下用餐', '⑤ 正在用餐 · 吃完记得归还餐盘', '⑥ 已归还餐盘 · 可离开食堂回校园'];
      if (!this.seatedId) stepLabels[4] = '⑤ 已用完餐 · 请归还餐盘';
      statusText = stepLabels[Math.min(this.roomState.canteenStep, stepLabels.length - 1)];
    } else if (cfg.id === 'dorm') {
      statusText = this.roomState.dormSuitcaseTaken
        ? '🧳 行李箱已从床下取出（返校路线可继续提箱）'
        : (this.roomState.dormLightOff ? '🌙 已熄灯 · 书桌小台灯微亮' : '🛏️ 寝室日光灯已开启 · 可开关储物柜或取放行李箱');
    } else if (cfg.id === 'classroom') {
      statusText = this.roomState.classroomNight
        ? '🌙 晚自习灯光已亮起 · 窗外夜色正浓'
        : (this.seatedId ? '💺 正坐在课桌前看向讲台与黑板' : '☀️ 白天教室 · 可落座、望窗外或翻看旧作业本');
    } else if (cfg.id === 'shop') {
      statusText = this.roomState.shopPickedItem
        ? `🍦 已选好「${this.roomState.shopPickedItem === 'greenice' ? '绿舌头冰棍' : '小布丁雪糕'}」，走出小卖部即可边走边吃`
        : '🏪 站在柜台前 · 可看货架商品、推开冰柜选冰棍或拍纪念明信片';
    } else if (cfg.id === 'hall') {
      statusText = this.roomState.hallShowMode
        ? '✨ 演出灯光模式 · 舞台追光已点亮'
        : (this.seatedId ? '💺 坐在米黄排椅观众席望向舞台' : '🎭 可走下过道就座、登上舞台或看艺术节与毕业典礼历史照');
    }
    if(corridor){
      statusText=w.path?'带路中 · 拖动画面或操作摇杆可停下':({
        lower:'沿走廊向前，尽头左侧上楼',
        flight1:'一楼与平台之间 · 沿扶手行走',
        landing:'转角平台 · 沿另一侧楼梯继续',
        flight2:'平台与二楼之间 · 沿扶手行走',
        upper:'二楼 · 找红色门牌，走进'+w.target
      })[w.zone];
    }
    if (statusChip) {
      statusChip.hidden = !statusText;
      statusChip.textContent = statusText;
    }

    if (actionRow) {
      const scroll = actionRow.scrollLeft;
      actionRow.innerHTML = '';
      if(corridor || w?.path){
        const add=(id,label,fn,active=false)=>{
          const b=document.createElement('button');
          b.type='button'; b.className='interior-act-btn'+(active?' is-active':'');
          b.dataset.wing=id; b.textContent=label;
          b.onclick=e=>{ e.stopPropagation();fn(); };
          actionRow.appendChild(b);
        };
        if(w.path) add('pause','停下看看',()=>this._stopWalk(),true);
        else {
          add('up',w.zone==='upper'?'带我进'+w.target:'带我上楼去'+w.target,()=>{w.guide(this,true);this._renderHUD();},true);
          if(w.zone!=='lower') add('down','带我下楼',()=>{w.guide(this,false);this._renderHUD();});
          if(w.zone==='lower') add('stairs','到楼梯口',()=>this._placeWing('stairs'));
        }
        add('direct','直达'+w.target,()=>this._placeWing('room'));
        actionRow.scrollLeft=0;
        return;
      }
      for (const act of cfg.interactions) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'interior-act-btn';
        btn.dataset.act = act.id;
        let active = (act.id === 'look_window' || act.id === 'look_balcony') && this.roomState.windowOpen;
        if (act.id === 'sit_seat' || act.id === 'sit_bed' || act.id === 'hall_sit' || act.id === 'canteen_eat') {
          active = this.seatedId === act.id;
        } else if (act.id === 'toggle_night_study') active = this.roomState.classroomNight;
        else if (act.id === 'toggle_locker') active = this.roomState.dormLockerOpen;
        else if (act.id === 'toggle_suitcase') active = this.roomState.dormSuitcaseTaken;
        else if (act.id === 'toggle_dorm_light') active = this.roomState.dormLightOff;
        else if (act.id === 'shop_freezer') active = this.roomState.shopFreezerOpen;
        else if (act.id === 'hall_show_light') active = this.roomState.hallShowMode;
        else if (act.id === 'hall_piano') active = this.roomState.hallPianoOpen;

        btn.classList.toggle('is-active', active);
        btn.textContent = (active && act.activeLabel) ? act.activeLabel : act.label;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.triggerInteraction(act.id);
        });
        actionRow.appendChild(btn);
      }
      actionRow.scrollLeft = scroll;
    }
  }

  openModal(title, htmlContent) {
    if (!this.modalEl) return;
    this._stopWalk();
    const t = this.modalEl.querySelector('#interiorModalTitle');
    const b = this.modalEl.querySelector('#interiorModalBody');
    if (t) t.textContent = title;
    if (b) b.innerHTML = htmlContent;
    this.modalEl.hidden = false;
  }

  closeModal() {
    if (this.modalEl) this.modalEl.hidden = true;
  }

  _openNoteModal() {
    const cfg = this.activeCfg;
    if (!cfg) return;
    this.openModal(`${cfg.fullName} · 制作依据说明`, `
      <p class="int-modal-p">${cfg.note}</p>
      ${this.dynamicRefs.outlook?'<p class="int-modal-p">走廊、楼梯与窗景均为回忆示意，只有红色门牌的房间可进入。点窗户或下方开窗按钮可推拉窗扇，固定护栏保留。</p>':''}
      <div class="int-modal-tip">操作提示：电脑用 <b>WASD / 方向键</b> 行走、鼠标拖拽环视；手机用左下<b>虚拟摇杆</b>移动、单指拖拽环视；点「离开室内」返回校园。教室和寝室从二楼房门通往走廊，可下楼从一楼出口离开。</div>
      <div class="int-modal-btns">
        <button type="button" class="int-mbtn primary" id="intOpenRefPhotosBtn">📷 查看本建筑真实参考老照片</button>
      </div>
    `);
    const btn = this.modalEl.querySelector('#intOpenRefPhotosBtn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.closeModal();
        this._openBuildingPhotos(cfg.photoRefs);
      });
    }
  }

  _openBuildingPhotos(paths, filterFn = null) {
    const photos = this.ctx.getPhotos ? this.ctx.getPhotos() : [];
    let list = [];
    if (filterFn) {
      list = photos.filter(filterFn).slice(0, 36);
    }
    if (!list.length && paths && paths.length) {
      const byPath = new Map(photos.map((p) => [p.p, p]));
      list = paths.map((src) => byPath.get(src)).filter(Boolean);
    }
    if (list.length && this.ctx.openLightbox) {
      this.ctx.openLightbox(list, 0);
    } else if (this.ctx.showToast) {
      this.ctx.showToast('📷 暂未找到对应历史照片，欢迎通过右上角投稿补充。', 2600);
    }
  }

  _toggleSeat(act) {
    if (this.seatedId === act.id) {
      // 起身回到安全过道站位
      const sp = this.prevStandPos || act.standPos;
      this.seatedId = null;
      this.seatedInfo = null;
      if (sp) {
        this.pos.set(sp.x, this.activeCfg.getFloorY(sp.x, sp.z), sp.z);
        if (sp.yaw !== undefined) this.yaw = this.yawTarget = sp.yaw;
      }
      this.pitch = this.pitchTarget = -0.04;
      this._syncCamera(0, true);
      this._renderHUD();
      return { ok: true, seated: false };
    }
    this.prevStandPos = act.standPos ? { ...act.standPos } : { x: this.pos.x, z: this.pos.z, yaw: this.yaw };
    this.thirdPerson=false;
    this.seatedId = act.id;
    this.seatedInfo = act;
    this.pos.set(act.seatPos.x, act.seatPos.y ?? this.activeCfg.getFloorY(act.seatPos.x, act.seatPos.z), act.seatPos.z);
    this.yaw = this.yawTarget = act.seatYaw;
    this.pitch = this.pitchTarget = act.seatPitch ?? 0.0;
    this._syncCamera(0, true);
    this._renderHUD();
    return { ok: true, seated: true };
  }

  _focus(x,z,yaw,pitch) {
    this.seatedId = this.seatedInfo = null;
    this.thirdPerson = false;
    this.pos.set(x,this.activeCfg.getFloorY(x,z),z);
    this.yaw = this.yawTarget = yaw;
    this.pitch = this.pitchTarget = pitch;
    this._syncCamera(0,true);
    this._renderHUD();
  }

  triggerInteraction(actId) {
    const cfg = this.activeCfg;
    if (!cfg) return { ok: false, reason: 'not_active' };
    const act = cfg.interactions.find((a) => a.id === actId);
    if (!act) return { ok: false, reason: 'unknown_action' };
    if(this.wing && this.wing.zone!=='room') this._placeWing('room');
    const toast = (m) => { if (this.ctx.showToast) this.ctx.showToast(m, 3000); };

    // === 1. 老教室互动 ===
    if (actId === 'sit_seat') {
      window.__yanwaiAudio?.playAction?.('chair');
      window.__yanwaiAudio?.playAction?.('sit');
      const r = this._toggleSeat(act);
      toast(r.seated ? '💺 坐回靠过道的木课桌前，讲台和黑板就在正前方。' : '🧍 从课桌旁起身，回到教室过道。');
      return r;
    }
    if (actId === 'look_window' || actId === 'look_balcony') {
      this.roomState.windowOpen = !this.roomState.windowOpen;
      this._focus(act.focusPos.x, act.focusPos.z, act.focusYaw, act.focusPitch);
      toast(this.roomState.windowOpen ? '窗已推开 · 拖动画面环视校园（示意）' : '窗已关好 · 隔着玻璃也能看见校园');
      return { ok: true, action: actId };
    }
    if (actId === 'flip_notebook') {
      window.__yanwaiAudio?.playAction?.('flip_book');
      this.openModal('📖 桌上的旧作业本与课堂回忆', `
        <div class="int-notebook-page">
          <div class="int-nb-head"><span>成都市盐道街中学外语学校 · 作业本（回忆示意）</span><span>第 12 页</span></div>
          <p>· 数学错题摘抄：二次函数顶点式与对称轴记得画草图再算；</p>
          <p>· 英语单词听写：周五放学前背完 Unit 6 词组，组长抽查；</p>
          <p>· 课间小纸条：「下节体育课后去小卖部买小布丁吗？」</p>
          <div class="int-nb-note">注：以上为盐外校园日常氛围回忆示意，不含任何未授权的真实学生姓名、成绩或个人信息。</div>
        </div>
        <div class="int-modal-btns">
          <button type="button" class="int-mbtn primary" id="intClassPhotosBtn">📷 翻看站内真实课堂老照片</button>
        </div>
      `);
      this.modalEl.querySelector('#intClassPhotosBtn')?.addEventListener('click', () => {
        this.closeModal();
        this._openBuildingPhotos(cfg.photoRefs);
      });
      return { ok: true, action: actId };
    }
    if (actId === 'toggle_night_study') {
      this.roomState.classroomNight = !this.roomState.classroomNight;
      this._applyRoomVisualStates();
      this._renderHUD();
      toast(this.roomState.classroomNight ? '💡 已切换为晚自习灯光，头顶两排日光灯亮起。' : '☀️ 已切回白天教室自然采光。');
      return { ok: true, night: this.roomState.classroomNight };
    }
    if (actId === 'view_schedule') {
      this.openModal('📋 墙上的课程表与班级提示（回忆示意）', `
        <div class="int-schedule-grid">
          <div><b>早读</b><span>07:30 — 08:00 语文 / 英语交替朗读</span></div>
          <div><b>上午</b><span>第 1–4 节 · 课间操与大课间跑操</span></div>
          <div><b>午休</b><span>12:00 直奔一食堂 · 午睡至 13:50</span></div>
          <div><b>下午</b><span>第 5–8 节 · 体育课与社团活动</span></div>
          <div><b>晚自习</b><span>18:50 — 21:30 作业与答疑</span></div>
        </div>
        <p class="int-nb-note">注：节次安排为典型寄宿制中学回忆示意，实际各年级作息以各年代为准。</p>
      `);
      return { ok: true, action: actId };
    }
    if (actId === 'view_blackboard_duty') {
      this.openModal('📌 后墙黑板报与值日表（匿名回忆示意）', `
        <div class="int-schedule-grid">
          <div><b>黑板报主题</b><span>「青春起航 · 新学期班级风采」（彩色粉笔手绘示意）</span></div>
          <div><b>周一 / 周二</b><span>第一组、第二组 · 擦黑板、清扫讲台与过道</span></div>
          <div><b>周三 / 周四</b><span>第三组、第四组 · 摆齐课桌、清理窗台与绿植浇水</span></div>
          <div><b>周五放学前</b><span>第五组 · 关窗、断电、锁好前后门</span></div>
        </div>
        <p class="int-nb-note">隐私说明：值日表严格匿名，仅展示寄宿制班级轮值安排，不包含任何真实学生姓名或个人信息。</p>
      `);
      return { ok: true, action: actId };
    }

    // === 2. 学生寝室互动 ===
    if (actId === 'toggle_locker') {
      window.__yanwaiAudio?.playAction?.('cabinet');
      this._focus(-.34,2.62,Math.PI/2,-.24);
      this.roomState.dormLockerOpen = !this.roomState.dormLockerOpen;
      this._renderHUD();
      toast(this.roomState.dormLockerOpen ? '🚪 拉开了浅灰储物柜，里面整整齐齐叠着蓝白校服。' : '🚪 轻轻关上了储物柜门。');
      return { ok: true, lockerOpen: this.roomState.dormLockerOpen };
    }
    if (actId === 'sit_bed') {
      window.__yanwaiAudio?.playAction?.('sit');
      const r = this._toggleSeat(act);
      toast(r.seated ? '🛏️ 在下铺床边坐下歇了口气，看看熟悉的铁艺架床和蓝窗帘。' : '🧍 从床边起身站回寝室走道。');
      return r;
    }
    if (actId === 'toggle_suitcase') {
      window.__yanwaiAudio?.playAction?.('luggage');
      this._focus(-.36,2.67,2.75,-.41);
      this.roomState.dormSuitcaseTaken = !this.roomState.dormSuitcaseTaken;
      this._applyRoomVisualStates();
      this._renderHUD();
      toast(this.roomState.dormSuitcaseTaken
        ? '🧳 从床下把行李箱拉了出来，拉杆一提随时可以放学出发！'
        : '🧳 把行李箱推回床下放整齐，准备去教学楼上晚自习。');
      return { ok: true, suitcaseTaken: this.roomState.dormSuitcaseTaken };
    }
    if (actId === 'toggle_dorm_light') {
      this.roomState.dormLightOff = !this.roomState.dormLightOff;
      this._applyRoomVisualStates();
      this._renderHUD();
      toast(this.roomState.dormLightOff ? '🌙 寝室熄灯啦，只剩书桌蓝绿台灯一点柔光。' : '💡 打开寝室日光灯，整个房间暖亮起来。');
      return { ok: true, lightOff: this.roomState.dormLightOff };
    }
    // Enforce the same steps as the on-screen instructions, including after returning a tray.
    if (cfg.id === 'canteen') {
      const step = this.roomState.canteenStep;
      if (actId === 'canteen_queue' && step === 5) {
        this.roomState.canteenStep=0;
        this.roomState.canteenDishes=[];
      } else if (actId === 'canteen_return' ? step < 2 || step === 5 :
                 actId === 'canteen_eat' ? step < 3 || step === 5 :
                 actId === 'canteen_dish' ? step < 2 || step >= 4 :
                 actId === 'canteen_tray' ? step < 1 || step > 2 : step>1) {
        toast(['请先排队，再领取餐盘','请先领取餐盘','请在窗口选菜并刷卡','饭已打好，请落座或归还餐盘','请先归还餐盘','餐盘已归还，可重新排队'][step]);
        return {ok:false,reason:'meal_step'};
      }
    }
    // === 3. 老食堂完整就餐流程互动 ===
    if (actId === 'canteen_queue') {
      this.seatedId = null; this.seatedInfo = null;
      this.pos.set(0.0, 0, -4.35);
      this.yaw = this.yawTarget = Math.PI;
      this.pitch = this.pitchTarget = -0.02;
      this.roomState.canteenStep = Math.max(this.roomState.canteenStep, 1);
      this._applyRoomVisualStates();
      this._syncCamera(0, true);
      this._renderHUD();
      toast('🚶 已排进一食堂窗口队伍，前面热气腾腾的饭菜香飘过来了。');
      return { ok: true, step: this.roomState.canteenStep };
    }
    if (actId === 'canteen_tray') {
      window.__yanwaiAudio?.playAction?.('tray');
      this.seatedId = null; this.seatedInfo = null;
      this.pos.set(-5.42, 0, -4.34);
      this.yaw = this.yawTarget = -Math.PI * 0.63;
      this.pitch = this.pitchTarget = -.4;
      this.roomState.canteenStep = Math.max(this.roomState.canteenStep, 2);
      this._applyRoomVisualStates();
      this._syncCamera(0, true);
      this._renderHUD();
      toast('🍽 领好了一个五格不锈钢餐盘，再去北侧窗口选菜刷饭卡吧！');
      return { ok: true, step: this.roomState.canteenStep };
    }
    if (actId === 'canteen_dish') {
      this.seatedId = null; this.seatedInfo = null;
      this.pos.set(0.0, 0, -5.55);
      this.yaw = this.yawTarget = Math.PI;
      this.pitch = this.pitchTarget = -0.06;
      this._syncCamera(0, true);
      const sampleDishes = ['家常回锅肉（示意）', '番茄炒鸡蛋（示意）', '清炒时蔬（示意）', '紫菜蛋花汤（示意）'];
      this.openModal('🥘 打饭窗口选菜与刷饭卡', `
        <p class="int-modal-p">选两样热乎家常菜盛进五格不锈钢餐盘，再在右侧饭卡机「滴」一下：</p>
        <div class="int-dish-list">
          ${sampleDishes.map((d, i) => `<label class="int-dish-item"><input type="checkbox" value="${d}" ${i < 2 ? 'checked' : ''}><span>${d}</span></label>`).join('')}
        </div>
        <div class="int-nb-note">说明：菜品仅为同年代校园食堂常规回忆示意，不代表盐外当年真实固定菜单与价格。</div>
        <div class="int-modal-btns">
          <button type="button" class="int-mbtn primary" id="intConfirmDishBtn">💳 刷饭卡打好饭菜</button>
        </div>
      `);
      this.modalEl.querySelector('#intConfirmDishBtn')?.addEventListener('click', () => {
        const picked = [...this.modalEl.querySelectorAll('.int-dish-list input:checked')].map((i) => i.value);
        if (picked.length !== 2) { toast('请选两样菜再刷饭卡'); return; }
        this.roomState.canteenDishes = picked;
        this.roomState.canteenStep = Math.max(this.roomState.canteenStep, 3);
        this.closeModal();
        this._applyRoomVisualStates();
        this._renderHUD();
        toast('💳 「滴！」饭菜已打进不锈钢餐盘，去找张宝蓝圆凳餐桌坐下用餐吧！');
      });
      return { ok: true, step: this.roomState.canteenStep };
    }
    if (actId === 'canteen_eat') {
      window.__yanwaiAudio?.playAction?.('sit');
      if (this.roomState.canteenStep < 3) this.roomState.canteenStep = 3;
      const r = this._toggleSeat(act);
      if (r.seated) {
        this.roomState.canteenStep = 4;
        this._applyRoomVisualStates();
        this._renderHUD();
        toast('🪑 在熟悉的白面宝蓝包边餐桌坐下开吃啦！吃完记得去东侧归还餐盘。');
      } else {
        this._applyRoomVisualStates();
        this._renderHUD();
        toast('🧍 用完餐起身，去东侧餐具回收处归还餐盘吧。');
      }
      return { ok: true, seated: r.seated, step: this.roomState.canteenStep };
    }
    if (actId === 'canteen_return') {
      window.__yanwaiAudio?.playAction?.('tray');
      this.seatedId = null; this.seatedInfo = null;
      this.pos.set(5.55, 0, 6.75);
      this.yaw = this.yawTarget = Math.PI * 0.5; // 面向东(+X)餐具回收台
      this.pitch = this.pitchTarget = -0.05;
      this.roomState.canteenStep = 5;
      this._applyRoomVisualStates();
      this._syncCamera(0, true);
      this._renderHUD();
      toast('♻️ 餐盘已放回不锈钢回收台，可以走出食堂回教室或操场啦！');
      return { ok: true, step: this.roomState.canteenStep };
    }

    // === 4. 小卖部互动（严守柜台物理隔离 + 联动既有购买与冰棍系统） ===
    if (actId === 'shop_counter') {
      this.pos.set(0.0, 0, -1.54);
      this.yaw = this.yawTarget = 0.0; // 面朝南(+Z)看木纹柜台、阿姨与三排货架
      this.pitch = this.pitchTarget = -0.03;
      this._syncCamera(0, true);
      const coins = this.ctx.getShopCoins ? this.ctx.getShopCoins() : 0;
      const listHtml = SHOP_ITEMS.slice(0, 8).map((it) => `
        <div class="int-shop-row">
          <span>${it.icon} <b>${it.name}</b> <small>(${it.price}币)</small></span>
          <button type="button" class="int-mbtn small" data-buy-id="${it.id}">购买</button>
        </div>
      `).join('');
      this.openModal('🏪 柜台与三排货架（回忆示意）', `
        <p class="int-modal-p">当前金币：<b>${coins}</b>（如金币不足也可免费点选小布丁/绿舌头回忆冰棍，或领体验金币）。</p>
        <div class="int-shop-grid">${listHtml}</div>
        <div class="int-modal-btns">
          <button type="button" class="int-mbtn" id="intOpenFullShopBtn">🛍 打开全部 16 款完整小卖部菜单</button>
        </div>
      `);
      this.modalEl.querySelectorAll('[data-buy-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const itemId = b.dataset.buyId;
          const res = this.ctx.buyShopItem ? this.ctx.buyShopItem(itemId) : null;
          if (res?.ok) {
            if (itemId === 'yw_pudding') this.roomState.shopPickedItem = 'pudding';
            else if (itemId === 'yw_greenice') this.roomState.shopPickedItem = 'greenice';
            this._applyRoomVisualStates();
            this._renderHUD();
            this.closeModal();
            toast(`已买到「${res.item.name}」 · 余额 ${res.balance} 币`);
          } else if (res?.reason === 'insufficient_coins') {
            toast('🪙 金币还差一点，可去冰柜免费体验挑一根怀旧冰棍，或在完整菜单领体验金币！');
          }
        });
      });
      this.modalEl.querySelector('#intOpenFullShopBtn')?.addEventListener('click', () => {
        this.closeModal();
        if (this.ctx.openShopMenu) this.ctx.openShopMenu();
      });
      return { ok: true, action: actId };
    }
    if (actId === 'shop_freezer') {
      window.__yanwaiAudio?.playAction?.('freezer');
      this.pos.set(-1.0, 0, -1.10);
      this.yaw = this.yawTarget = -Math.PI * 0.5; // 面向西(-X)正视白色卧式玻璃冰柜与冰棍盒
      this.pitch = this.pitchTarget = -0.32;
      this.roomState.shopFreezerOpen = !this.roomState.shopFreezerOpen;
      this._syncCamera(0, true);
      this._renderHUD();
      if (this.roomState.shopFreezerOpen) {
        this.openModal('🧊 冷饮大冰柜 · 挑一根冰棍', `
          <p class="int-modal-p">推开起雾的玻璃盖，冷气扑面而来！挑一根带出小卖部边走边吃：</p>
          <div class="int-modal-btns">
            <button type="button" class="int-mbtn primary" data-pick-pop="pudding">🍦 拿一根小布丁</button>
            <button type="button" class="int-mbtn primary" data-pick-pop="greenice">🍏 拿一根绿舌头</button>
          </div>
          <p class="int-nb-note">提示：挑选后走出小卖部即可手持冰棍逛校园，并可点击「拍纪念明信片」留影。</p>
        `);
        this.modalEl.querySelectorAll('[data-pick-pop]').forEach((b) => {
          b.addEventListener('click', () => {
            window.__yanwaiAudio?.playAction?.('wrapper');
            const p = b.dataset.pickPop;
            this.roomState.shopPickedItem = p;
            this._applyRoomVisualStates();
            this._renderHUD();
            this.closeModal();
            toast(p === 'greenice' ? '🍏 拿了一根绿舌头冰棍！走出小卖部就能边走边吃。' : '🍦 拿了一根奶香小布丁！走出小卖部就能边走边吃。');
          });
        });
      } else {
        toast('🧊 推回冰柜玻璃盖，留住里面的冷气。');
      }
      return { ok: true, freezerOpen: this.roomState.shopFreezerOpen };
    }
    if (actId === 'shop_drinks') {
      this.pos.set(1.03, 0, -0.9);
      this.yaw = this.yawTarget = Math.PI * 0.5; // 面朝东(+X)看立式饮料冷藏柜
      this.pitch = this.pitchTarget = -0.31;
      this._syncCamera(0, true);
      toast('🥤 玻璃饮料柜里整整齐齐冰着汽水、冰红茶和甜牛奶。');
      return { ok: true, action: actId };
    }
    if (actId === 'shop_postcard') {
      if (this.ctx.openPostcard) {
        this.ctx.openPostcard({ defaultQuote: '下课铃一响，最惦记的就是小卖部冰柜里那根冰棍。' });
      }
      return { ok: true, action: actId };
    }

    // === 5. 音乐厅互动 ===
    if (actId === 'hall_sit') {
      const r = this._toggleSeat(act);
      toast(r.seated ? '💺 坐进米黄软垫剧场排椅，正前方就是枣红大幕布与主舞台。' : '🧍 从观众席起身回到中央过道。');
      return r;
    }
    if (actId === 'hall_stage') {
      this.seatedId = null; this.seatedInfo = null;
      const sp = act.stagePos;
      this.pos.set(sp.x, cfg.getFloorY(sp.x, sp.z), sp.z);
      this.yaw = this.yawTarget = sp.yaw;
      this.pitch = this.pitchTarget = sp.pitch;
      this._syncCamera(0, true);
      this._renderHUD();
      toast('🎤 沿着台前台阶站上舞台演讲台旁，回望满场排椅与二层弧形看台！');
      return { ok: true, onStage: true };
    }
    if (actId === 'hall_show_light') {
      this.roomState.hallShowMode = !this.roomState.hallShowMode;
      this._applyRoomVisualStates();
      this._renderHUD();
      toast(this.roomState.hallShowMode ? '✨ 已切换演出灯光模式：观众席压暗，舞台追光亮起！' : '💡 已恢复音乐厅正常照明。');
      return { ok: true, showMode: this.roomState.hallShowMode };
    }
    if (actId === 'hall_piano') {
      const next = !this.roomState.hallPianoOpen;
      if (next) {
        this._focus(-2.45, -3.65, -1.97, -0.28);
      }
      this._setHallPianoOpen(next);
      if (!next) toast('🎹 已收起钢琴琴键。');
      return { ok: true, pianoOpen: this.roomState.hallPianoOpen };
    }
    if (actId === 'hall_photos') {
      this._openBuildingPhotos(cfg.photoRefs, (p) => !p.f && /音乐厅|艺术节|毕业典礼|合唱|元旦晚会/.test(p.t || ''));
      return { ok: true, action: actId };
    }

    return { ok: false, reason: 'unhandled' };
  }

  // 供自动化测试脚本检查室内状态、碰撞、位置与镜头合法性
  getDebugState() {
    if (!this.activeCfg) {
      return { active: false, loadCount: this.loadCount, enterCount: this.enterCount, inCooldown: this.isInExitCooldown() };
    }
    const cam = this.ctx.camera;
    const b = this.activeCfg.bounds;
    const camInside = this.wing && cam ? this.wing.surface(cam.position.x,cam.position.z,this.pos.y,.06)!=null || !!this.seatedId : cam
      ? (cam.position.x >= b.minX && cam.position.x <= b.maxX && cam.position.z >= b.minZ && cam.position.z <= b.maxZ && cam.position.y >= this.pos.y && cam.position.y <= b.ceilY)
      : true;
    return {
      active: true,
      id: this.activeId,
      name: this.activeCfg.fullName,
      zone: this.wing?.zone, guiding: Boolean(this.wing?.path),
      pos: { x: Number(this.pos.x.toFixed(2)), y: Number(this.pos.y.toFixed(2)), z: Number(this.pos.z.toFixed(2)) },
      yaw: Number(this.yaw.toFixed(3)),
      pitch: Number(this.pitch.toFixed(3)),
      thirdPerson: this.thirdPerson,
      seatedId: this.seatedId,
      camPos: cam ? [Number(cam.position.x.toFixed(2)), Number(cam.position.y.toFixed(2)), Number(cam.position.z.toFixed(2))] : null,
      camInside,
      roomState: { ...this.roomState },
      v98Features: {
        hasSunbeams: Boolean(this.dynamicRefs?.sunbeams),
        sunbeamsVisible: Boolean(this.dynamicRefs?.sunbeams?.visible),
        hasWallClock: Boolean(this.dynamicRefs?.clockHour && this.dynamicRefs?.clockMin),
        hasMoonBeam: Boolean(this.dynamicRefs?.moonBeam),
        moonBeamVisible: Boolean(this.dynamicRefs?.moonBeam?.visible),
        pianoKeysCount: this.dynamicRefs?.pianoKeys?.length || 0,
        pianoDockOpen: Boolean(this.roomState.hallPianoOpen && this.pianoDockEl && !this.pianoDockEl.hidden),
      },
      loadCount: this.loadCount,
      enterCount: this.enterCount,
      disposableGeos: this.disposables.geometries.length,
      disposableMats: this.disposables.materials.length,
    };
  }

  // 供自动化碰撞脚本调用：验证室内边界、桌椅/柜台不可穿越、出生点/过道安全、无越界
  setPoseForTest(x, z, yaw, pitch = -0.04) {
    if (!this.activeCfg) return false;
    this.seatedId = null; this.seatedInfo = null;
    this.pos.set(x, this.activeCfg.getFloorY(x, z), z);
    if (this.wing) {
      this.wing.path = null;
      this.wing.zone = this.wing.area(this.pos);
    }
    if (yaw !== undefined) this.yaw = this.yawTarget = yaw;
    this.pitch = this.pitchTarget = pitch;
    this._syncCamera(0, true);
    return true;
  }

  // v92 室内切换年代时给出清晰友好提示，并同步更新窗外远景与对应年代安全出口
  onEraChanged(isOldEra) {
    if (!this.isActive() || !this.activeCfg) return null;
    this._applyRoomVisualStates();
    const eraName = isOldEra ? '昔日盐外（2011–2020）' : '今日盐外（2021–2026）';
    const matchingEnt = this.activeCfg.outdoorEntrances?.find(
      (e) => !e.era || e.era === (isOldEra ? 'old' : 'new')
    );
    if (matchingEnt) this.activeEntrance = matchingEnt;
    let tip = `🕰 已切换为${eraName}，窗外远景已同步更新，走出建筑即可看到校园变化。`;
    if (this.activeId === 'shop') {
      tip = isOldEra
        ? '🕰 已切回昔日盐外：走出门即是北走廊旁朝向男生宿舍的校园小卖部。'
        : '🕰 已切至今日盐外：原小卖部现为后勤服务部，出门后将自动回到对应安全入口。';
    }
    this.lastEraNotice = tip;
    if (this.ctx.showToast) this.ctx.showToast(tip, 3600);
    return { eraOld: isOldEra, notice: tip, returnEntrance: this.activeEntrance?.id || null };
  }

  syncEnvForTest() {
    if (!this.activeId) return null;
    this._applyRoomVisualStates();
    return this.dynamicRefs.outlook?.getIndoorWeatherCheck?.() || { rainVisible: false, snowVisible: false, indoorParticles: 0 };
  }

  testMoveAttempt(dx, dz) {
    if (!this.activeCfg) return null;
    const before = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
    const moved = this._tryMove(dx, dz);
    if(this.wing) this.wing.zone=this.wing.area(this.pos);
    this._syncCamera(0, true);
    return {
      moved,
      before,
      after: { x: Number(this.pos.x.toFixed(3)), y: Number(this.pos.y.toFixed(3)), z: Number(this.pos.z.toFixed(3)) },
      blockedAtTarget: isInteriorPosBlocked(this.activeCfg, before.x + dx, before.z + dz, 0.28),
    };
  }
}

export { INTERIORS, INTERIOR_LIST, getInteriorConfig, isInteriorPosBlocked };
