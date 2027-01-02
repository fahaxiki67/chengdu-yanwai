// 成都盐外 · 时光影集 v58 小卖部「帮我也带一根」回忆互动与并肩合影模块
// 不扣跑酷金币、不改动购物记录；复用雕塑人物与低面数 3D 冰棍（0 新增 WebGL 纹理），
// 调整双端安全落点，实现「老同学停步回头等你挥手 → 并肩举冰棍合影明信片」完整体验。
import * as T from 'three';
import { makePerson, poseGuide } from './people.js?v=92';

export const POPSICLE_CHOICES = {
  yw_pudding: {
    id: 'yw_pudding',
    name: '小布丁雪糕',
    icon: '🍦',
    bodyColor: 0xFBF2D0,
    tipColor: 0xF4DF9E,
    stickColor: 0xD8A86C,
    buddyLine: '「我就知道你会挑小布丁！化得快，等下一起边走边吃回教室～」',
    photoQuote: '课间十分钟，帮我也带一根小布丁。',
    buddyAltId: 'yw_greenice',
  },
  yw_greenice: {
    id: 'yw_greenice',
    name: '绿舌头冰棍',
    icon: '🍏',
    bodyColor: 0x4EC257,
    tipColor: 0x7BE26C,
    stickColor: 0xD8A86C,
    buddyLine: '「哈哈果然是绿舌头！快过来，趁还没软透咱俩拍一张！」',
    photoQuote: '举着摇摇晃晃的绿舌头，和老同学并肩走回教学楼。',
    buddyAltId: 'yw_pudding',
  },
};

// 双年代安全落点（精准避开昔日蓝拱走廊 x=-35.25/-32.30/-29.35/-26.40 廊柱，正对开间 B 中央零遮挡！）
export const SHOP_MEMORY_SPOTS = {
  old: {
    playerWait: { x: -29.90, z: -54.85, yaw: -Math.PI * 0.48 }, // 小卖部朝北门前广场刚拿好冰棍
    buddyWait:  { x: -28.20, z: -54.85, yaw: Math.PI * 0.48 }, // 走出几步停下回头朝你挥手
    playerPose: { x: -30.05, z: -54.75, yaw: Math.PI }, // 朝北广场正中并肩面向镜头（背后朝北红白雨棚+柜台阿姨+门卫，零蓝柱遮挡！）
    buddyPose:  { x: -29.15, z: -54.75, yaw: Math.PI },
    camPose:    { x: -29.60, y: 2.15, z: -57.90 },
    tgtPose:    { x: -29.60, y: 1.50, z: -54.40 },
  },
  new: {
    playerWait: { x: -33.40, z: -47.25, yaw: Math.PI * 0.42 },
    buddyWait:  { x: -30.20, z: -47.25, yaw: -Math.PI * 0.52 },
    playerPose: { x: -32.65, z: -47.35, yaw: Math.PI },
    buddyPose:  { x: -31.75, z: -47.35, yaw: Math.PI },
    camPose:    { x: -32.20, y: 2.28, z: -50.85 },
    tgtPose:    { x: -32.20, y: 1.52, z: -47.10 },
  },
};

const BUDDY_PROFILES = {
  // 当主角是男生时，同桌默认亲切马尾女生；主角是女生时，同桌默认阳光盐外男生
  female: {
    style: 'skirt', cut: 'pony', slim: true,
    shirt: 0xEEF3F8, skirtColor: 0x354B6B, skirtTrim: 0xFAF6EE,
    winterColor: 0x314C74, scarfColor: 0xD96552,
    hair: 0x261E1A, skin: 0xF5D0B2, height: 0.96, bag: 'back',
  },
  male: {
    style: 'student', cut: 'short', slim: false,
    shirt: 0xEAF2FA, pantsColor: 0x314159,
    winterColor: 0x2F4668, scarfColor: 0xE6B85C,
    hair: 0x231C18, skin: 0xF2C8A6, height: 0.99, bag: 'back',
  },
};

function makePopsicleMesh(choiceId) {
  const cfg = POPSICLE_CHOICES[choiceId] || POPSICLE_CHOICES.yw_pudding;
  const g = new T.Group();
  const stickMat = new T.MeshStandardMaterial({ color: cfg.stickColor, roughness: 0.8 });
  const bodyMat = new T.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.42 });
  const tipMat = new T.MeshStandardMaterial({ color: cfg.tipColor, roughness: 0.36 });

  const stick = new T.Mesh(new T.BoxGeometry(0.018, 0.11, 0.008), stickMat);
  stick.position.y = 0.055;
  g.add(stick);

  if (choiceId === 'yw_greenice') {
    // 绿舌头略扁长微圆果冻冰棍
    const body = new T.Mesh(new T.BoxGeometry(0.056, 0.145, 0.028), bodyMat);
    body.position.y = 0.165;
    g.add(body);
    const tip = new T.Mesh(new T.SphereGeometry(0.029, 10, 8).scale(1.0, 0.9, 0.52), tipMat);
    tip.position.y = 0.238;
    g.add(tip);
  } else {
    // 小布丁圆滚滚奶白雪糕
    const body = new T.Mesh(new T.CylinderGeometry(0.032, 0.036, 0.115, 10), bodyMat);
    body.position.y = 0.155;
    g.add(body);
    const cap = new T.Mesh(new T.SphereGeometry(0.033, 10, 8), tipMat);
    cap.position.y = 0.212;
    g.add(cap);
  }
  return g;
}

export class YanwaiShopPopsicleMemory {
  constructor(ctx) {
    // ctx: { campus, walkAvatar, getSeason, getPlayerGender, isOldEra, isWalkOn, setWalk, setWalkPose, setCameraPose, captureClean3dFrame, openPostcard, showToast, onStateChange }
    this.campus = ctx.campus;
    this.walkAvatar = ctx.walkAvatar;
    this.getSeason = ctx.getSeason || (() => 'summer');
    this.getPlayerGender = ctx.getPlayerGender || (() => 'male');
    this.isOldEraFn = ctx.isOldEra || (() => true);
    this.isWalkOnFn = ctx.isWalkOn || (() => false);
    this.setWalk = ctx.setWalk;
    this.setWalkPose = ctx.setWalkPose;
    this.setCameraPose = ctx.setCameraPose;
    this.captureClean3dFrame = ctx.captureClean3dFrame;
    this.openPostcard = ctx.openPostcard;
    this.showToast = ctx.showToast || (() => {});
    this.onStateChange = ctx.onStateChange || (() => {});

    this.active = false;
    this.phase = 'idle'; // 'idle' | 'waiting' | 'posing'
    this.choiceId = 'yw_pudding';
    this.eraAtStart = 'old';
    this.elapsed = 0;

    this.buddyGroup = new T.Group();
    this.buddyGroup.name = 'shop_popsicle_buddy';
    this.buddyGroup.visible = false;
    if (this.campus) this.campus.add(this.buddyGroup);

    this.buddyEntry = null;
    this.buddyPopsicle = null;
    this.playerPopsicle = null;
  }

  _disposeGroup(g) {
    while (g.children.length) {
      const ch = g.children[0];
      g.remove(ch);
      ch.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
      });
    }
  }

  _ensureBuddyModel() {
    this._disposeGroup(this.buddyGroup);
    const buddyGender = this.getPlayerGender() === 'male' ? 'female' : 'male';
    const profile = BUDDY_PROFILES[buddyGender];
    const season = this.getSeason();
    const parts = makePerson(profile, season);
    this.buddyGroup.add(parts.model);

    // 同桌左手拿着另一款经典冰棍，轻轻抬起朝你招手
    const cfg = POPSICLE_CHOICES[this.choiceId] || POPSICLE_CHOICES.yw_pudding;
    const pop = makePopsicleMesh(cfg.buddyAltId);
    pop.position.set(0.24, 1.04, 0.24);
    pop.rotation.x = 0.22;
    this.buddyGroup.add(pop);

    this.buddyEntry = { parts, gender: buddyGender, season };
    this.buddyPopsicle = pop;
  }

  _attachPlayerPopsicle(choiceId) {
    if (this.playerPopsicle && this.walkAvatar) {
      this.walkAvatar.remove(this.playerPopsicle);
      this.playerPopsicle.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.playerPopsicle = null;
    }
    if (!this.walkAvatar) return;
    const pop = makePopsicleMesh(choiceId);
    // 举在主角右手侧（-X 侧，避开左手可能拎着的小卖部纸袋）
    pop.position.set(-0.27, 0.96, 0.24);
    pop.rotation.set(0.18, 0, 0.12);
    this.walkAvatar.add(pop);
    this.playerPopsicle = pop;
  }

  _removePlayerPopsicle() {
    if (this.playerPopsicle && this.walkAvatar) {
      this.walkAvatar.remove(this.playerPopsicle);
      this.playerPopsicle.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      this.playerPopsicle = null;
    }
  }

  _getSpots() {
    return this.isOldEraFn() ? SHOP_MEMORY_SPOTS.old : SHOP_MEMORY_SPOTS.new;
  }

  start(choiceId = 'yw_pudding') {
    const cid = POPSICLE_CHOICES[choiceId] ? choiceId : 'yw_pudding';
    this.choiceId = cid;
    this.eraAtStart = this.isOldEraFn() ? 'old' : 'new';
    this.active = true;
    this.phase = 'waiting';
    this.elapsed = 0;

    const spots = this._getSpots();
    if (!this.isWalkOnFn()) {
      this.setWalk(true, null, { pose: { x: spots.playerWait.x, z: spots.playerWait.z, yaw: spots.playerWait.yaw, pitch: -0.06 } });
    } else {
      this.setWalkPose(spots.playerWait.x, spots.playerWait.z, spots.playerWait.yaw, -0.06);
    }

    this._ensureBuddyModel();
    this._attachPlayerPopsicle(cid);
    this.buddyGroup.position.set(spots.buddyWait.x, 0.62, spots.buddyWait.z);
    this.buddyGroup.rotation.y = spots.buddyWait.yaw;
    this.buddyGroup.visible = true;

    const cfg = POPSICLE_CHOICES[cid];
    this.showToast(`${cfg.icon} 拿好「${cfg.name}」（回忆片段 · 不扣金币）——前面老同学正回头等你！`, 3800);
    this.onStateChange();
    return this.getSnapshot();
  }

  switchPopsicle(choiceId) {
    if (!this.active) return this.start(choiceId);
    const cid = POPSICLE_CHOICES[choiceId] ? choiceId : (this.choiceId === 'yw_pudding' ? 'yw_greenice' : 'yw_pudding');
    this.choiceId = cid;
    this._attachPlayerPopsicle(cid);
    this._ensureBuddyModel();
    const spots = this._getSpots();
    const p = this.phase === 'posing' ? spots.buddyPose : spots.buddyWait;
    this.buddyGroup.position.set(p.x, 0.62, p.z);
    this.buddyGroup.rotation.y = p.yaw;
    this.buddyGroup.visible = true;
    const cfg = POPSICLE_CHOICES[cid];
    this.showToast(`${cfg.icon} 换成「${cfg.name}」啦（不扣金币）`, 2400);
    this.onStateChange();
    return this.getSnapshot();
  }

  poseSideBySide() {
    if (!this.active) return false;
    this.phase = 'posing';
    const spots = this._getSpots();
    this.setWalkPose(spots.playerPose.x, spots.playerPose.z, spots.playerPose.yaw, -0.04);
    this.buddyGroup.position.set(spots.buddyPose.x, 0.62, spots.buddyPose.z);
    this.buddyGroup.rotation.y = spots.buddyPose.yaw;
    this.buddyGroup.visible = true;

    // 切到正面温暖合影中近景机位（身后是小卖部与亚古兽/皮卡丘门卫！）
    if (this.setCameraPose) {
      this.setCameraPose(spots.camPose, spots.tgtPose);
    }
    this.onStateChange();
    return true;
  }

  takeGroupPostcard() {
    if (!this.active) return false;
    if (this.phase !== 'posing') this.poseSideBySide();
    const cfg = POPSICLE_CHOICES[this.choiceId] || POPSICLE_CHOICES.yw_pudding;
    const shot = this.captureClean3dFrame ? this.captureClean3dFrame() : null;
    if (this.openPostcard) {
      this.openPostcard({
        shotDataUrl: shot,
        defaultQuote: cfg.photoQuote,
      });
    }
    return Boolean(shot);
  }

  exit(silent = false) {
    if (!this.active) return;
    this.active = false;
    this.phase = 'idle';
    this.buddyGroup.visible = false;
    this._disposeGroup(this.buddyGroup);
    this.buddyEntry = null;
    this.buddyPopsicle = null;
    this._removePlayerPopsicle();
    if (!silent) this.showToast('🍦 冰棍吃完啦，继续慢慢逛盐外～', 2200);
    this.onStateChange();
  }

  isPosingCamera() {
    return this.active && this.phase === 'posing';
  }

  getActiveCameraPose() {
    if (!this.isPosingCamera()) return null;
    const spots = this._getSpots();
    return { cam: spots.camPose, tgt: spots.tgtPose };
  }

  update(dt, animSec) {
    if (!this.active || !this.buddyEntry) return;
    this.elapsed += dt;
    const spots = this._getSpots();

    // 若用户切年代，平滑同步同桌站位到当前年代小卖部前
    const curEra = this.isOldEraFn() ? 'old' : 'new';
    if (curEra !== this.eraAtStart) {
      this.eraAtStart = curEra;
      const bp = this.phase === 'posing' ? spots.buddyPose : spots.buddyWait;
      this.buddyGroup.position.set(bp.x, 0.62, bp.z);
      this.buddyGroup.rotation.y = bp.yaw;
    }

    // 动画：等待态回头朝你微笑招手；合影态并肩微晃举冰棍
    const parts = this.buddyEntry.parts;
    poseGuide(parts, animSec, this.phase === 'waiting' ? 0.92 : 0.30, {});
    if (this.buddyPopsicle) {
      this.buddyPopsicle.position.y = (this.phase === 'posing' ? 1.08 : 1.04) + Math.sin(animSec * 3.0) * 0.025;
      this.buddyPopsicle.rotation.z = Math.sin(animSec * 2.4) * 0.08;
    }
    if (this.playerPopsicle) {
      this.playerPopsicle.position.y = (this.phase === 'posing' ? 1.04 : 0.96) + Math.sin(animSec * 2.8 + 0.6) * 0.02;
    }
  }

  getSnapshot() {
    const cfg = POPSICLE_CHOICES[this.choiceId] || POPSICLE_CHOICES.yw_pudding;
    return {
      active: this.active,
      phase: this.phase,
      choiceId: this.choiceId,
      choiceName: cfg.name,
      buddyLine: cfg.buddyLine,
      buddyVisible: this.buddyGroup.visible,
      playerPopsicleVisible: Boolean(this.playerPopsicle),
      era: this.isOldEraFn() ? 'old' : 'new',
    };
  }
}
