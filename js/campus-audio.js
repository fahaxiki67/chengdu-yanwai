// 成都盐外 · 原创 WebAudio 轻量程序化校园环境声景（v73）
// 0 外部音频文件、0 版权风险、严格遵守总静音开关与用户偏好，切换相册自动减弱。

export function createCampusAudioSystem() {
  let ctx = null;
  let masterGain = null;
  let windGain = null;
  let rainGain = null;
  let enabled = false;
  let muted = false;
  let ducked = false;
  let lastBirdAt = 0;
  let lastBallAt = 0;
  let lastBellMin = -1;

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);

      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.015) * 0.65;
      }

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 1.4;
      windGain = ctx.createGain();
      windGain.gain.value = 0.022;
      windSrc.connect(windFilter).connect(windGain).connect(masterGain);
      windSrc.start();

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 950;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(masterGain);
      rainSrc.start();

      return ctx;
    } catch {
      return null;
    }
  }

  function playChirp(vol = 0.028) {
    if (!ctx || ctx.state !== 'running' || muted || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const baseF = 2400 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.32, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(baseF * 0.92, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g).connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.20);
  }

  function playBallBounce(vol = 0.032) {
    if (!ctx || ctx.state !== 'running' || muted || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g).connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playSchoolBell(vol = 0.035) {
    if (!ctx || ctx.state !== 'running' || muted || !enabled) return;
    const now = ctx.currentTime;
    const notes = [659.25, 830.61, 987.77, 783.99];
    notes.forEach((freq, i) => {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g).connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  function syncMaster() {
    if (!ctx || !masterGain) return;
    const target = (!enabled || muted) ? 0.0 : (ducked ? 0.16 : 0.72);
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
  }

  return {
    unlock() {
      const c = ensureContext();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => {});
      enabled = true;
      syncMaster();
    },
    setMuted(m) { muted = Boolean(m); syncMaster(); },
    setDucked(d) { ducked = Boolean(d); syncMaster(); },
    update({ nowMs, weatherMode, simMin, camX = 0, camZ = 0, isCampusActive = true }) {
      if (!enabled || !ctx || ctx.state !== 'running') return;
      const wantDuck = !isCampusActive || document.hidden;
      if (wantDuck !== ducked) { ducked = wantDuck; syncMaster(); }
      if (muted || ducked) return;
      const isRain = weatherMode === 'rain';
      const isDay = simMin >= 420 && simMin <= 1140;
      if (windGain) windGain.gain.setTargetAtTime(isRain ? 0.048 : 0.018, ctx.currentTime, 0.4);
      if (rainGain) rainGain.gain.setTargetAtTime(isRain ? 0.062 : 0.0, ctx.currentTime, 0.4);
      if (!isRain && isDay && nowMs - lastBirdAt > 4800 + (nowMs % 3500)) {
        lastBirdAt = nowMs;
        if (Math.random() < 0.55) playChirp(0.022);
      }
      const dNorth = Math.hypot(camX - 0, camZ + 48);
      const dSouth = Math.hypot(camX - 31, camZ - 96);
      const dCourt = Math.min(dNorth, dSouth);
      if (!isRain && isDay && dCourt < 42 && nowMs - lastBallAt > 1400) {
        lastBallAt = nowMs;
        const atten = Math.max(0.15, 1 - dCourt / 42);
        if (Math.random() < 0.65) playBallBounce(0.036 * atten);
      }
      const mInt = Math.floor(simMin);
      if ((mInt === 480 || mInt === 720 || mInt === 1020) && lastBellMin !== mInt) {
        lastBellMin = mInt;
        playSchoolBell(0.028);
      }
    },
  };
}
