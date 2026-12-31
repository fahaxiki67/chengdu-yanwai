// 成都盐外 · 手机端「场景设置」底部抽屉面板控制器（v78）
// 双向代理联动既有 3D 校园工具栏控件，确保全部原有功能完整保留、零状态丢失、零菜单裁切。

const PERIOD_DEFS_FALLBACK = [
  { label: '早自习', min: 455 },
  { label: '升旗晨跑', min: 495 },
  { label: '上午课', min: 560 },
  { label: '午休干饭', min: 730 },
  { label: '下午课', min: 870 },
  { label: '放学活动', min: 1020 },
  { label: '晚自习', min: 1170 },
  { label: '熄灯夜色', min: 1300 },
];

export function initMobileSceneSheet({ ensureCampus } = {}) {
  const triggerBtn = document.getElementById('mobileSceneSettingsBtn');
  const backdrop = document.getElementById('sceneSettingsBackdrop');
  const sheet = document.getElementById('sceneSettingsSheet');
  const closeBtn = document.getElementById('sceneSheetClose');
  if (!triggerBtn || !backdrop || !sheet) return { open: () => {}, close: () => {}, sync: () => {} };

  let isOpen = false;
  let syncTimer = null;

  const ensureReady = async () => {
    if (typeof ensureCampus === 'function') {
      await ensureCampus();
    }
  };

  function buildPeriodButtonsIfNeeded() {
    const host = document.getElementById('sheetPeriods');
    if (!host) return;
    const srcBtns = [...document.querySelectorAll('#periodBar button, #periodDropdown .pd-slot-btn, #periodDropdown button[data-min]')];
    const seen = new Set();
    const items = [];
    for (const b of srcBtns) {
      const min = b.dataset.min || b.dataset.t;
      const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || seen.has(txt)) continue;
      seen.add(txt);
      items.push({ label: txt, min, srcBtn: b });
    }
    if (items.length >= 4) {
      host.innerHTML = '';
      for (const it of items.slice(0, 8)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sheet-chip sheet-period-chip';
        if (it.srcBtn.classList.contains('active')) btn.classList.add('active');
        // 拆出「时间段」与「作息名称」，避免 4 列按钮文字截断
        const m = it.label.match(/^(\d{2}:\d{2}(?:[–—-]\d{2}:\d{2})?)\s*(.+)$/);
        if (m) {
          const shortTime = m[1].split(/[–—-]/)[0];
          const name = m[2].trim();
          btn.innerHTML = `<strong>${name}</strong><small>${shortTime}</small>`;
        } else {
          btn.textContent = it.label;
        }
        btn.addEventListener('click', async () => {
          await ensureReady();
          it.srcBtn.click();
          setTimeout(syncState, 60);
        });
        host.appendChild(btn);
      }
      return;
    }
    if (host.childElementCount === 0) {
      for (const pd of PERIOD_DEFS_FALLBACK) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sheet-chip';
        btn.textContent = pd.label;
        btn.dataset.min = String(pd.min);
        btn.addEventListener('click', async () => {
          await ensureReady();
          const target = [...document.querySelectorAll('#periodBar button, #periodDropdown button')].find(
            (x) => (x.textContent || '').includes(pd.label)
          );
          if (target) target.click();
          setTimeout(syncState, 60);
        });
        host.appendChild(btn);
      }
    }
  }

  function syncState() {
    // 1) 校门双态
    const gateBtn = document.getElementById('gateToggleBtn');
    const gateIsArch = gateBtn ? (gateBtn.getAttribute('aria-pressed') === 'true' || /牌坊/.test(gateBtn.textContent || '')) : false;
    sheet.querySelectorAll('[data-sheet-gate]').forEach((b) => {
      const wantArch = b.dataset.sheetGate === 'arch';
      b.classList.toggle('active', wantArch === gateIsArch);
    });

    // 2) 四季与天气
    const activeWeather = document.querySelector('#weatherBar button.active')?.dataset.weather || 'sunny';
    sheet.querySelectorAll('[data-sheet-weather]').forEach((b) => {
      b.classList.toggle('active', b.dataset.sheetWeather === activeWeather);
    });

    // 3) 星期一至周日
    const activeDay = document.querySelector('#dayMenu button.active')?.dataset.day || '1';
    sheet.querySelectorAll('[data-sheet-day]').forEach((b) => {
      b.classList.toggle('active', b.dataset.sheetDay === activeDay);
    });

    // 4) 当前时间与作息
    const ct = document.getElementById('clockTime')?.textContent || '07:15';
    const cs = document.getElementById('clockStatus')?.textContent || '';
    const dayTxt = (document.getElementById('dayBtn')?.textContent || '周一').replace('▾', '');
    const clockSummary = document.getElementById('sheetClockSummary');
    if (clockSummary) clockSummary.textContent = `${dayTxt} · ${ct}${cs ? ' · ' + cs : ''}`;
    buildPeriodButtonsIfNeeded();

    // 5) 暂停/继续与倍速
    const pauseSrc = document.getElementById('pauseBtn');
    const sheetPause = document.getElementById('sheetPauseBtn');
    if (pauseSrc && sheetPause) {
      sheetPause.textContent = pauseSrc.textContent.trim();
      sheetPause.classList.toggle('active', /继续/.test(pauseSrc.textContent));
    }
    const activeSpeed = document.querySelector('.speed-group button.active')?.dataset.speed
      || (document.getElementById('speedCycleBtn')?.textContent || '1×').replace(/[^\d]/g, '')
      || '1';
    sheet.querySelectorAll('[data-sheet-speed]').forEach((b) => {
      b.classList.toggle('active', b.dataset.sheetSpeed === activeSpeed);
    });

    // 6) 地标标签与画质
    const pinsSrc = document.getElementById('pinsBtn');
    const sheetPins = document.getElementById('sheetPinsBtn');
    if (pinsSrc && sheetPins) {
      const on = pinsSrc.classList.contains('active');
      sheetPins.classList.toggle('active', on);
      sheetPins.textContent = on ? '地标标签：开' : '地标标签：关';
    }
    const qSrc = document.getElementById('qualityBtn');
    const sheetQ = document.getElementById('sheetQualityBtn');
    if (qSrc && sheetQ) {
      sheetQ.textContent = qSrc.textContent.trim() || '画质：自动';
    }
    // 7) v83 校园空间声景与全部静音同步
    const audioSt = window.__yanwaiAudio?.getState?.();
    const sAmb = document.getElementById('sheetAmbientBtn');
    const sMute = document.getElementById('sheetAllMuteBtn');
    if (audioSt && sAmb) {
      sAmb.textContent = audioSt.ambientEnabled ? '校园原声：开' : '校园原声：关';
      sAmb.classList.toggle('active', Boolean(audioSt.ambientEnabled));
    }
    if (audioSt && sMute) {
      sMute.textContent = audioSt.allMuted ? '🔇 全部静音：已锁定' : '🔇 全部静音：关';
      sMute.classList.toggle('active', Boolean(audioSt.allMuted));
    }
  }

  function open() {
    if (isOpen) return;
    isOpen = true;
    syncState();
    backdrop.hidden = false;
    sheet.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add('open');
      sheet.classList.add('open');
    });
    triggerBtn.setAttribute('aria-expanded', 'true');
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = setInterval(syncState, 900);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.remove('open');
    sheet.classList.remove('open');
    triggerBtn.setAttribute('aria-expanded', 'false');
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    setTimeout(() => {
      if (!isOpen) {
        backdrop.hidden = true;
        sheet.hidden = true;
      }
      if (typeof window.__syncStageHeight === 'function') {
        requestAnimationFrame(window.__syncStageHeight);
      }
    }, 180);
  }

  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) close();
    else open();
  });
  if (closeBtn) closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
  });

  // 校门切换
  sheet.querySelectorAll('[data-sheet-gate]').forEach((b) => {
    b.addEventListener('click', async () => {
      await ensureReady();
      const gateBtn = document.getElementById('gateToggleBtn');
      if (!gateBtn) return;
      const curArch = gateBtn.getAttribute('aria-pressed') === 'true' || /牌坊/.test(gateBtn.textContent || '');
      const wantArch = b.dataset.sheetGate === 'arch';
      if (curArch !== wantArch) gateBtn.click();
      setTimeout(syncState, 50);
    });
  });

  // 天气切换
  sheet.querySelectorAll('[data-sheet-weather]').forEach((b) => {
    b.addEventListener('click', async () => {
      await ensureReady();
      const target = document.querySelector(`#weatherBar button[data-weather="${b.dataset.sheetWeather}"]`);
      if (target) target.click();
      setTimeout(syncState, 50);
    });
  });

  // 星期切换
  sheet.querySelectorAll('[data-sheet-day]').forEach((b) => {
    b.addEventListener('click', async () => {
      await ensureReady();
      const target = document.querySelector(`#dayMenu button[data-day="${b.dataset.sheetDay}"]`);
      if (target) target.click();
      setTimeout(syncState, 50);
    });
  });

  // 暂停/继续
  const sheetPause = document.getElementById('sheetPauseBtn');
  if (sheetPause) {
    sheetPause.addEventListener('click', async () => {
      await ensureReady();
      document.getElementById('pauseBtn')?.click();
      setTimeout(syncState, 50);
    });
  }

  // 倍速
  sheet.querySelectorAll('[data-sheet-speed]').forEach((b) => {
    b.addEventListener('click', async () => {
      await ensureReady();
      const target = document.querySelector(`.speed-group button[data-speed="${b.dataset.sheetSpeed}"]`);
      if (target) target.click();
      setTimeout(syncState, 50);
    });
  });

  // 地标标签
  const sheetPins = document.getElementById('sheetPinsBtn');
  if (sheetPins) {
    sheetPins.addEventListener('click', async () => {
      await ensureReady();
      document.getElementById('pinsBtn')?.click();
      setTimeout(syncState, 50);
    });
  }

  // 拍照 / 制作明信片
  const sheetSnap = document.getElementById('sheetSnapBtn');
  if (sheetSnap) {
    sheetSnap.addEventListener('click', async () => {
      close();
      await ensureReady();
      document.getElementById('snap3dBtn')?.click();
    });
  }

  // 视角归位
  const sheetReset = document.getElementById('sheetResetBtn');
  if (sheetReset) {
    sheetReset.addEventListener('click', async () => {
      await ensureReady();
      document.getElementById('btnReset')?.click();
      close();
    });
  }

  // 画质切换
  const sheetQuality = document.getElementById('sheetQualityBtn');
  if (sheetQuality) {
    sheetQuality.addEventListener('click', async () => {
      await ensureReady();
      document.getElementById('qualityBtn')?.click();
      setTimeout(syncState, 50);
    });
  }

  // v83 校园原声与全部静音抽屉按钮
  const sheetAmb = document.getElementById('sheetAmbientBtn');
  if (sheetAmb) {
    sheetAmb.addEventListener('click', () => {
      const cur = Boolean(window.__yanwaiAudio?.getState?.()?.ambientEnabled);
      window.__yanwaiAudio?.setAmbientEnabled?.(!cur);
      window.__yanwaiSyncAudioUI?.();
      setTimeout(syncState, 40);
    });
  }
  const sheetAllMute = document.getElementById('sheetAllMuteBtn');
  if (sheetAllMute) {
    sheetAllMute.addEventListener('click', () => {
      const cur = Boolean(window.__yanwaiAudio?.getState?.()?.allMuted);
      window.__yanwaiAudio?.setAllMuted?.(!cur);
      window.__yanwaiSyncAudioUI?.();
      setTimeout(syncState, 40);
    });
  }

  return { open, close, sync: syncState };
}
