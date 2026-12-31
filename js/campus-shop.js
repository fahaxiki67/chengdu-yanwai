// 成都盐外 · 校园小卖部轻量直买闭环（纯菜单直选购买，无购物车、0 新增 WebGL 纹理）
import * as THREE from 'three';
import {
  CAMPUS_SHOP_STORAGE_KEY,
  CAMPUS_SHOP_LOCATIONS,
  SHOP_ITEMS,
  SHOP_ITEM_MAP,
  WELCOME_BONUS_COINS,
} from './campus-shop-data.js?v=78';

function makeStdMat(hex, roughness = 0.58) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.04 });
}

function addPart(parent, x, y, z, w, h, d, mat, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rz) m.rotation.z = rz;
  m.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

export class YanwaiCampusShopSystem {
  constructor(ctx) {
    // ctx: { walkAvatar, isMuted, getCoins, spendCoins, addCoins, onStateChange, onToast }
    this.walkAvatar = ctx.walkAvatar || null;
    this.isMuted = ctx.isMuted || (() => false);
    this.getCoins = ctx.getCoins || (() => 0);
    this.spendCoins = ctx.spendCoins || (() => false);
    this.addCoins = ctx.addCoins || (() => 0);
    this.onStateChange = ctx.onStateChange || (() => {});
    this.onToast = ctx.onToast || (() => {});

    this.audioCtx = null;
    this.bagBounceTimer = 0;
    this.persisted = this._loadState();

    this._buildPlayerBag();
    this._syncBagVisual();
  }

  _loadState() {
    const fallback = {
      welcomeClaimed: false,
      carryBag: true,
      owned: {}, // itemId -> count
      totalSpent: 0,
      orders: 0,
    };
    try {
      const raw = localStorage.getItem(CAMPUS_SHOP_STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return fallback;
      const owned = {};
      if (p.owned && typeof p.owned === 'object') {
        for (const [k, v] of Object.entries(p.owned)) {
          if (SHOP_ITEM_MAP.has(k) && Number(v) > 0) owned[k] = Math.floor(Number(v));
        }
      }
      return {
        welcomeClaimed: Boolean(p.welcomeClaimed),
        carryBag: p.carryBag !== false,
        owned,
        totalSpent: Math.max(0, Number(p.totalSpent) || 0),
        orders: Math.max(0, Number(p.orders) || 0),
      };
    } catch (_) {
      return fallback;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(CAMPUS_SHOP_STORAGE_KEY, JSON.stringify(this.persisted));
    } catch (_) {}
  }

  _ensureAudio() {
    if (this.isMuted()) return null;
    try {
      if (!this.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
      return this.audioCtx;
    } catch (_) {
      return null;
    }
  }

  _playTone(freqs, stepDur = 0.08, type = 'triangle', peak = 0.08) {
    const ctx = this._ensureAudio();
    if (!ctx || this.isMuted()) return;
    try {
      freqs.forEach((f, idx) => {
        const t0 = ctx.currentTime + idx * stepDur;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0004, t0 + stepDur * 1.45);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + stepDur * 1.6);
        osc.onended = () => { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      });
    } catch (_) {}
  }

  // 主角左手迷你校园小卖部手提纸袋（0 新增纹理，纯低面数几何）
  _buildPlayerBag() {
    if (!this.walkAvatar) return;
    const g = new THREE.Group();
    g.name = 'yanwaiShopHandBag';
    const bagBodyMat = makeStdMat(0xF5E6C8, 0.72); // 暖牛皮纸袋
    const bandMat = makeStdMat(0xC63A2E, 0.50);    // 盐外砖红袋身条纹（呼应小卖部红招牌）
    const handleMat = makeStdMat(0x8C5630, 0.65);

    addPart(g, 0, 0.14, 0, 0.24, 0.28, 0.14, bagBodyMat);
    addPart(g, 0, 0.15, 0.072, 0.20, 0.07, 0.012, bandMat);
    addPart(g, 0, 0.15, -0.072, 0.20, 0.07, 0.012, bandMat);
    for (const sz of [-0.046, 0.046]) {
      addPart(g, -0.056, 0.32, sz, 0.02, 0.10, 0.018, handleMat);
      addPart(g, 0.056, 0.32, sz, 0.02, 0.10, 0.018, handleMat);
      addPart(g, 0, 0.37, sz, 0.13, 0.02, 0.018, handleMat);
    }
    // 袋口探出的彩色小零食角
    const peeks = [0xE53935, 0x43A047, 0xF3C969];
    peeks.forEach((col, i) => {
      addPart(g, -0.055 + i * 0.055, 0.29 + (i % 2) * 0.02, i % 2 ? 0.02 : -0.02, 0.07, 0.085, 0.04, makeStdMat(col, 0.45), (i - 1) * 0.14);
    });

    // 挂在主角左手边（+Z 朝前，左手在 +X 侧）
    g.position.set(0.35, 0.26, 0.08);
    g.visible = false;
    this.walkAvatar.add(g);
    this.playerBag = g;
  }

  _syncBagVisual() {
    if (!this.playerBag) return;
    const total = this.getOwnedTotalCount();
    this.playerBag.visible = total > 0 && Boolean(this.persisted.carryBag);
  }

  getOwnedTotalCount() {
    return Object.values(this.persisted.owned).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  getOwnedEntries() {
    const out = [];
    for (const it of SHOP_ITEMS) {
      const qty = this.persisted.owned[it.id] || 0;
      if (qty > 0) out.push({ item: it, qty });
    }
    return out;
  }

  getLocation(isOldEra) {
    return isOldEra ? CAMPUS_SHOP_LOCATIONS.old : CAMPUS_SHOP_LOCATIONS.new;
  }

  getNearbyContext(walkPos, isOldEra) {
    const loc = this.getLocation(isOldEra);
    const distCenter = Math.hypot(walkPos.x - loc.centerX, walkPos.z - loc.centerZ);
    const distStand = Math.hypot(walkPos.x - loc.standX, walkPos.z - loc.standZ);
    const dist = Math.min(distCenter, distStand);
    return {
      nearShop: dist <= loc.interactRadius,
      dist: Number(dist.toFixed(2)),
      loc,
    };
  }

  claimWelcomeBonus() {
    if (this.persisted.welcomeClaimed) {
      return { ok: false, reason: 'already_claimed', balance: this.getCoins() };
    }
    this.persisted.welcomeClaimed = true;
    this._saveState();
    this.addCoins(WELCOME_BONUS_COINS);
    this._playTone([587.33, 783.99, 1046.5], 0.08, 'sine', 0.09);
    this.onToast(`🎁 领到小卖部 ${WELCOME_BONUS_COINS} 体验金币！快挑几样课间零食吧～`, 3400);
    this.onStateChange();
    return { ok: true, added: WELCOME_BONUS_COINS, balance: this.getCoins() };
  }

  toggleCarryBag() {
    this.persisted.carryBag = !this.persisted.carryBag;
    this._saveState();
    this._syncBagVisual();
    this.onStateChange();
    return this.persisted.carryBag;
  }

  // 直接点单买一份（扣跑酷金币 -> 放入口袋 -> 拎上小卖部手提袋）
  buyItem(itemId) {
    const it = SHOP_ITEM_MAP.get(itemId);
    if (!it) return { ok: false, reason: 'not_found' };
    const bal = this.getCoins();
    if (bal < it.price) {
      this._playTone([280, 220], 0.11, 'sawtooth', 0.05);
      return { ok: false, reason: 'insufficient_coins', need: it.price, balance: bal };
    }
    if (!this.spendCoins(it.price)) return { ok: false, reason: 'spend_failed', balance: this.getCoins() };

    this.persisted.owned[it.id] = (this.persisted.owned[it.id] || 0) + 1;
    this.persisted.carryBag = true;
    this.persisted.totalSpent += it.price;
    this.persisted.orders += 1;
    this._saveState();
    this._syncBagVisual();
    this.bagBounceTimer = 0.85;

    this._playTone([659.25, 880, 1174.66], 0.08, 'triangle', 0.085);
    this.onToast(`🛍️ 花了 ${it.price} 金币买下「${it.name}」，已装进你的小卖部手提袋！`, 3200);
    this.onStateChange();
    return { ok: true, item: it, spent: it.price, balance: this.getCoins(), ownedTotal: this.getOwnedTotalCount() };
  }

  useOwnedItem(itemId) {
    const it = SHOP_ITEM_MAP.get(itemId);
    const cur = this.persisted.owned[itemId] || 0;
    if (!it || cur <= 0) return { ok: false, reason: 'not_owned' };
    if (cur <= 1) delete this.persisted.owned[itemId];
    else this.persisted.owned[itemId] = cur - 1;
    this._saveState();
    this._syncBagVisual();

    this._playTone([523.25, 659.25, 783.99], 0.075, 'sine', 0.08);
    this.onToast(`😋 ${it.useLine}`, 3200);
    this.onStateChange();
    return { ok: true, remaining: this.persisted.owned[itemId] || 0, ownedTotal: this.getOwnedTotalCount() };
  }

  resetShopState() {
    this.persisted = { welcomeClaimed: false, carryBag: true, owned: {}, totalSpent: 0, orders: 0 };
    this._saveState();
    this._syncBagVisual();
    this.onStateChange();
  }

  update(dt, walkOn, walkPhase = 0, moveAmt = 0) {
    if (!this.playerBag || !this.playerBag.visible) return;
    if (this.bagBounceTimer > 0) {
      this.bagBounceTimer = Math.max(0, this.bagBounceTimer - dt);
      const p = 1 - this.bagBounceTimer / 0.85;
      const sc = 0.72 + 0.28 * Math.min(1, p * 2.4) + Math.sin(p * Math.PI) * 0.14;
      this.playerBag.scale.setScalar(sc);
    } else {
      this.playerBag.scale.setScalar(1);
    }
    // 走路时手提袋轻轻随步频摆动
    const sway = walkOn ? Math.sin(walkPhase) * 0.16 * moveAmt : 0;
    this.playerBag.rotation.x = sway;
    this.playerBag.position.y = 0.26 + Math.abs(sway) * 0.05;
  }

  getDebugSnapshot() {
    return {
      welcomeClaimed: this.persisted.welcomeClaimed,
      carryBag: this.persisted.carryBag,
      ownedTotal: this.getOwnedTotalCount(),
      owned: { ...this.persisted.owned },
      totalSpent: this.persisted.totalSpent,
      orders: this.persisted.orders,
      playerBagVisible: Boolean(this.playerBag && this.playerBag.visible),
      itemCount: SHOP_ITEMS.length,
    };
  }
}
