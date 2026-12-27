
/* GLX-AUDIOV2 (v1.2.326): Dynamic audio v2 for Glencraft.
   Upgrades weather/storm reactivity (smooth indoor/outdoor shelter muffling + roof-patter resonance,
   distance-scaled multi-layered thunder + storm sub-swell, drizzle-to-downpour rain shaping + post-rain drips),
   tighter layering (master soft-bus dynamics for phone headroom, smart contextual ducking of birds/ambience
   under rain/storm/shelter/cave/thunder, wet-ground footstep splash layering with anti-spam gating),
   and lean phone performance (lazy bird loading, single ~0.25 MB shared buffer, 150 ms throttled tick).
   Zero old code or audio deleted.
   Off switches: window.__noAudioV2 = 1, ?noaudiov2, or localStorage glen_noaudiov2 = '1'. */
(function audioV2(WIN) {
  'use strict';
  const VER = '1.2.326';
  let lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiov2') === '1'); } catch (_) {}
  const qs = (typeof location !== 'undefined' && location.search) || '';
  const OFF = !!(WIN.__noAudioV2 || /[?&]noaudiov2(=1|=true|&|$)/i.test(qs) || lsOff);

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const U = WIN.__audioV2 = {
    ver: VER,
    on: OFF ? 0 : 1,
    off: OFF ? 1 : 0,
    why: OFF ? 'off-switch' : 'init',
    err: null,
    forced: null,
    bus: { wired: 0, hpHz: 34, compThreshold: -6, compRatio: 4, compKnee: 12, compReduction: 0, headroomOk: 1 },
    weather: {
      shel: 0, shelLP: 16000, roofResGain: 0, roofResHz: 290,
      rainIntensity: 0, rainStage: 'dry', postRainDrip: 0, dripCount: 0,
      stormSwell: 0, thunderCount: 0, lastThunder: null
    },
    duck: { birdGain: 1, ambGain: 1, thunderBreath: 0, reason: 'clear' },
    foley: { wetSplashes: 0, wrapped: 0, minGapMs: 120, lastStepAt: 0 },
    perf: {
      ticks: 0, scanMsAvg: 0, scanMsMax: 0, bufMB: 0,
      audio404s: 0, lazyBirdsLoaded: 0, lazyBirdsDeferred: 0, activeVoices: 0, peakVoices: 0
    }
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String(e && e.stack || e).slice(0, 260); };

  if (OFF) {
    U.status = () => ({
      ver: VER, on: 0, off: 1, why: U.why, err: U.err,
      bus: Object.assign({}, U.bus), weather: Object.assign({}, U.weather),
      duck: Object.assign({}, U.duck), foley: Object.assign({}, U.foley),
      perf: Object.assign({}, U.perf)
    });
    U.force = () => null;
    U.triggerThunder = () => false;
    U.triggerWetStep = () => false;
    U.disable = () => {};
    return;
  }

  let seed = 0x51A7F00D >>> 0;
  function R() {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  let G = null;
  let sharedBuf = null;
  let iv = null;
  let birdIv = null;
  let thunderBreathUntil = 0;
  let thunderBreathPeak = 0;
  let smoothedShel = 0;
  let smoothedRain = 0;
  let smoothedStorm = 0;
  let wetMem = 0;
  let nextDripAt = 0;
  let thunderVoices = 0;
  let splashVoices = 0;
  let scanTotalMs = 0;
  let birdLoadIdx = 0;
  let lastTickT = 0;

  function getAC() { return (typeof AC !== 'undefined' && AC) ? AC : null; }
  function getMaster() { return (typeof master !== 'undefined' && master) ? master : null; }

  function ensureSharedBuf(ctx) {
    if (sharedBuf) return sharedBuf;
    const sr = 22050, secs = 1.5, N = Math.round(sr * secs), F = Math.round(sr * 0.12);
    const buf = ctx.createBuffer(2, N, sr);
    const ch0 = buf.getChannelData(0), ch1 = buf.getChannelData(1);
    const tmp0 = new Float32Array(N + F), tmp1 = new Float32Array(N + F);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, lp = 0;
    for (let i = 0; i < N + F; i++) {
      const w0 = R() * 2 - 1;
      b0 = 0.997 * b0 + w0 * 0.06;
      b1 = 0.985 * b1 + w0 * 0.10;
      b2 = 0.950 * b2 + w0 * 0.14;
      b3 = 0.840 * b3 + w0 * 0.18;
      tmp0[i] = (b0 + b1 + b2 + b3) * 0.24;
      const w1 = R() * 2 - 1;
      lp = lp * 0.45 + w1 * 0.55;
      tmp1[i] = (w1 - lp * 0.35) * 0.32;
    }
    for (let i = 0; i < N; i++) { ch0[i] = tmp0[i]; ch1[i] = tmp1[i]; }
    for (let i = 0; i < F; i++) {
      const k = i / F, a = Math.sqrt(k), b = Math.sqrt(1 - k);
      ch0[i] = ch0[i] * a + tmp0[N + i] * b;
      ch1[i] = ch1[i] * a + tmp1[N + i] * b;
    }
    sharedBuf = buf;
    U.perf.bufMB = +((buf.length * buf.numberOfChannels * 4) / (1024 * 1024)).toFixed(3);
    return sharedBuf;
  }

  function tgt(param, val, t, tc) {
    try { param.setTargetAtTime(val, t, tc || 0.2); } catch (_) { try { param.value = val; } catch (_) {} }
  }

  function ensureGraph() {
    if (G) return G;
    const ctx = getAC(), mst = getMaster();
    if (!ctx || !mst) return null;
    try {
      const buf = ensureSharedBuf(ctx);
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 34; hp.Q.value = 0.7;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -6; comp.knee.value = 12; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.16;
      const trim = ctx.createGain(); trim.gain.value = 1.0;
      try { mst.disconnect(ctx.destination); } catch (_) {}
      mst.connect(hp); hp.connect(comp); comp.connect(trim); trim.connect(ctx.destination);
      U.bus.wired = 1;

      const v2Out = ctx.createGain(); v2Out.gain.value = 1; v2Out.connect(mst);
      const shelLP = ctx.createBiquadFilter(); shelLP.type = 'lowpass'; shelLP.frequency.value = 16000; shelLP.Q.value = 0.55;
      shelLP.connect(v2Out);

      const sBody = ctx.createBufferSource(); sBody.buffer = buf; sBody.loop = true; sBody.playbackRate.value = 0.96; sBody.start(ctx.currentTime, 0);
      const sAir = ctx.createBufferSource(); sAir.buffer = buf; sAir.loop = true; sAir.playbackRate.value = 1.07; sAir.start(ctx.currentTime, 0.45);

      const drizBP = ctx.createBiquadFilter(); drizBP.type = 'bandpass'; drizBP.frequency.value = 3800; drizBP.Q.value = 0.75;
      const gDriz = ctx.createGain(); gDriz.gain.value = 0;
      sAir.connect(drizBP); drizBP.connect(gDriz); gDriz.connect(shelLP);

      const downBP = ctx.createBiquadFilter(); downBP.type = 'bandpass'; downBP.frequency.value = 290; downBP.Q.value = 0.85;
      const gDown = ctx.createGain(); gDown.gain.value = 0;
      sBody.connect(downBP); downBP.connect(gDown); gDown.connect(shelLP);

      const roofBP = ctx.createBiquadFilter(); roofBP.type = 'bandpass'; roofBP.frequency.value = 290; roofBP.Q.value = 2.4;
      const roofLP = ctx.createBiquadFilter(); roofLP.type = 'lowpass'; roofLP.frequency.value = 1450; roofLP.Q.value = 0.65;
      const gRoof = ctx.createGain(); gRoof.gain.value = 0;
      sBody.connect(roofBP); roofBP.connect(roofLP); roofLP.connect(gRoof); gRoof.connect(v2Out);

      const swellLP = ctx.createBiquadFilter(); swellLP.type = 'lowpass'; swellLP.frequency.value = 82; swellLP.Q.value = 0.9;
      const gSwell = ctx.createGain(); gSwell.gain.value = 0;
      sBody.connect(swellLP); swellLP.connect(gSwell); gSwell.connect(v2Out);

      G = { ctx, mst, hp, comp, trim, v2Out, shelLP, sBody, sAir, drizBP, gDriz, downBP, gDown, roofBP, roofLP, gRoof, swellLP, gSwell };
      U.why = 'running';
      return G;
    } catch (e) { ERR('ensureGraph', e); return null; }
  }

  function trackVoice(delta) {
    U.perf.activeVoices = Math.max(0, U.perf.activeVoices + delta);
    if (U.perf.activeVoices > U.perf.peakVoices) U.perf.peakVoices = U.perf.activeVoices;
  }

  function playDrip() {
    if (!G || U.perf.activeVoices >= 6) return;
    try {
      const ctx = G.ctx, t = ctx.currentTime + 0.005;
      const baseHz = 1450 + R() * 1350;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(baseHz, t);
      o.frequency.exponentialRampToValueAtTime(baseHz * 1.48, t + 0.042);
      const peak = (0.018 + R() * 0.018) * clamp(wetMem, 0.2, 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.058);
      o.connect(g);
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(); p.pan.value = (R() * 2 - 1) * 0.65;
        g.connect(p); p.connect(G.shelLP);
      } else { g.connect(G.shelLP); }
      trackVoice(1);
      o.onended = () => { trackVoice(-1); try { o.disconnect(); g.disconnect(); } catch (_) {} };
      o.start(t); o.stop(t + 0.068);
      U.weather.dripCount++;
    } catch (e) { ERR('drip', e); }
  }

  function triggerThunder(dist, intensity) {
    if (WIN.__noAudioV2) return false;
    const g = ensureGraph();
    if (!g || thunderVoices >= 2) return false;
    try {
      const ctx = g.ctx;
      const d = clamp(dist == null ? 60 : +dist, 5, 500);
      const inten = clamp(intensity == null ? 0.85 : +intensity, 0.2, 1);
      const near = d < 90;
      const air = clamp(1 - d / 550, 0.28, 1);
      const sh = clamp(smoothedShel, 0, 1);
      const delay = near ? clamp(d / 340, 0, 0.28) : clamp(d / 340, 0.25, 1.4);
      const t = ctx.currentTime + delay;

      const thOut = ctx.createGain();
      thOut.gain.value = (near ? 0.26 : 0.16) * inten * air * (1 - 0.35 * sh);
      const thLP = ctx.createBiquadFilter(); thLP.type = 'lowpass';
      thLP.frequency.value = (near ? 5200 : 880) * Math.pow(0.28, sh); thLP.Q.value = 0.6;
      thOut.connect(thLP); thLP.connect(g.v2Out);

      thunderVoices++; trackVoice(1);

      if (near) {
        const crSrc = ctx.createBufferSource(); crSrc.buffer = sharedBuf; crSrc.loop = false;
        const crHP = ctx.createBiquadFilter(); crHP.type = 'highpass'; crHP.frequency.value = 1800 * air; crHP.Q.value = 0.7;
        const crG = ctx.createGain();
        crG.gain.setValueAtTime(0.0001, t);
        crG.gain.linearRampToValueAtTime(0.85 * inten, t + 0.004);
        crG.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        crSrc.connect(crHP); crHP.connect(crG); crG.connect(thOut);
        crSrc.start(t, R() * 0.5); crSrc.stop(t + 0.18);

        const sub = ctx.createOscillator(), subG = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(76 + R() * 16, t + 0.015);
        sub.frequency.exponentialRampToValueAtTime(34, t + 0.48);
        subG.gain.setValueAtTime(0.0001, t + 0.015);
        subG.gain.linearRampToValueAtTime(0.55 * inten, t + 0.032);
        subG.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
        sub.connect(subG); subG.connect(thOut);
        sub.start(t + 0.015); sub.stop(t + 0.72);
      }

      const dur = near ? 3.2 + R() * 2.2 : 4.0 + R() * 2.6;
      const rSrc = ctx.createBufferSource(); rSrc.buffer = sharedBuf; rSrc.loop = true; rSrc.playbackRate.value = near ? 0.52 : 0.42;
      const rLP = ctx.createBiquadFilter(); rLP.type = 'lowpass';
      rLP.frequency.setValueAtTime((near ? 260 : 160) * air + 55, t + 0.05);
      rLP.frequency.exponentialRampToValueAtTime(62, t + dur); rLP.Q.value = 0.8;
      const rG = ctx.createGain();
      rG.gain.setValueAtTime(0.0001, t);
      rG.gain.linearRampToValueAtTime(0.75 * inten, t + (near ? 0.14 : 0.45));
      rG.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      rSrc.connect(rLP); rLP.connect(rG); rG.connect(thOut);
      rSrc.onended = () => {
        thunderVoices = Math.max(0, thunderVoices - 1); trackVoice(-1);
        try { rSrc.disconnect(); rLP.disconnect(); rG.disconnect(); thOut.disconnect(); thLP.disconnect(); } catch (_) {}
      };
      rSrc.start(t, R() * 0.6); rSrc.stop(t + dur + 0.08);

      if (d < 140) {
        const now = performance.now();
        thunderBreathPeak = clamp(0.32 * inten * (1 - d / 180), 0.1, 0.34);
        thunderBreathUntil = Math.max(thunderBreathUntil, now + (delay + 1.55) * 1000);
      }

      U.weather.thunderCount++;
      U.weather.lastThunder = { dist: Math.round(d), near: near ? 1 : 0, inten: +inten.toFixed(2), delay: +delay.toFixed(2) };
      return true;
    } catch (e) { ERR('thunder', e); return false; }
  }

  function triggerWetStep(surface, speed) {
    if (WIN.__noAudioV2) return false;
    const now = performance.now();
    if (now - U.foley.lastStepAt < U.foley.minGapMs) return false;
    if (splashVoices >= 2) return false;
    const g = ensureGraph();
    if (!g) return false;
    const st = readState();
    if (st.wet < 0.25 || st.shel > 0.55 || st.cave > 0.45) return false;
    if (surface === 'water' || surface === 'snow') return false;
    try {
      U.foley.lastStepAt = now;
      const ctx = g.ctx, t = ctx.currentTime + 0.004;
      const spd = clamp((speed == null ? 4.3 : +speed) / 6.5, 0.25, 1.2);
      const src = ctx.createBufferSource(); src.buffer = sharedBuf; src.loop = false; src.playbackRate.value = 1.15 + R() * 0.35;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2100 + R() * 900; bp.Q.value = 1.1;
      const gn = ctx.createGain();
      const peak = clamp(0.055 * st.wet * spd, 0.01, 0.09);
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(peak, t + 0.008);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      src.connect(bp); bp.connect(gn);
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(); p.pan.value = (U.foley.wetSplashes & 1 ? 0.18 : -0.18);
        gn.connect(p); p.connect(g.v2Out);
      } else { gn.connect(g.v2Out); }
      splashVoices++; trackVoice(1);
      src.onended = () => {
        splashVoices = Math.max(0, splashVoices - 1); trackVoice(-1);
        try { src.disconnect(); bp.disconnect(); gn.disconnect(); } catch (_) {}
      };
      src.start(t, R() * 0.8); src.stop(t + 0.1);
      U.foley.wetSplashes++;
      return true;
    } catch (e) { ERR('wetStep', e); return false; }
  }

  function wrapFoley() {
    if (U.foley.wrapped) return;
    try {
      const PF = WIN.__playerFoley;
      if (!PF || !PF.test || typeof PF.test.step !== 'function') return;
      const origStep = PF.test.step;
      PF.test.step = function (s, sp) {
        const r = origStep.apply(this, arguments);
        try { if (!WIN.__noAudioV2) triggerWetStep(s || 'grass', sp); } catch (_) {}
        return r;
      };
      U.foley.wrapped = 1;
    } catch (e) { ERR('wrapFoley', e); }
  }

  function readState() {
    let rain = 0, storm = 0, shel = 0, cave = 0, wet = 0;
    try {
      const WA = WIN.__weatherAmb;
      if (WA && WA.S) {
        if (WA.S.type === 'rain') rain = clamp(+WA.S.inten || 0, 0, 1);
        storm = clamp(+WA.S.storm || 0, 0, 1);
        shel = clamp(+WA.S.shel || 0, 0, 1);
        cave = clamp(+WA.S.cave || 0, 0, 1);
        wet = clamp(+WA.S.wet || 0, 0, 1);
      }
      const AB = WIN.__ambBeds;
      if (AB && AB.S) {
        if (typeof AB.S.cave === 'number') cave = Math.max(cave, clamp(AB.S.cave, 0, 1));
        if (typeof AB.S.shel === 'number') shel = Math.max(shel, clamp(AB.S.shel, 0, 1));
        if (typeof AB.S.out === 'number' && AB.S.out < 0.5) shel = Math.max(shel, clamp(1 - AB.S.out, 0, 1));
      }
    } catch (_) {}
    if (U.forced) {
      const f = U.forced;
      if (typeof f.rain === 'number') rain = clamp(f.rain, 0, 1);
      if (typeof f.storm === 'number') storm = clamp(f.storm, 0, 1);
      if (typeof f.shel === 'number') shel = clamp(f.shel, 0, 1);
      if (typeof f.indoor === 'number') shel = Math.max(shel, clamp(f.indoor, 0, 1));
      if (typeof f.cave === 'number') cave = clamp(f.cave, 0, 1);
      if (typeof f.wet === 'number') wet = clamp(f.wet, 0, 1);
    }
    return { rain, storm, shel, cave, wet };
  }

  function trickleLazyBird() {
    try {
      const B = WIN.__bird1377;
      if (!B || !B._lazy || !B._load || !B._files || !B._cache) return;
      const loaded = Object.keys(B._cache).length;
      U.perf.lazyBirdsLoaded = loaded;
      U.perf.lazyBirdsDeferred = Math.max(0, B._files.length - loaded);
      if (document.hidden || (typeof started !== 'undefined' && !started)) return;
      if (loaded >= B._files.length) return;
      for (let i = 0; i < B._files.length; i++) {
        const id = B._files[(birdLoadIdx + i) % B._files.length];
        if (!B._cache[id]) {
          birdLoadIdx = (birdLoadIdx + i + 1) % B._files.length;
          B._load(id);
          break;
        }
      }
    } catch (_) {}
  }

  function tick() {
    const t0 = performance.now();
    try {
      if (WIN.__noAudioV2) { U.disable(); return; }
      wrapFoley();
      const ctx = getAC();
      if (!ctx) { U.why = 'waiting-ac'; return; }
      const g = ensureGraph();
      if (!g) return;

      const hidden = document.hidden || (typeof SET !== 'undefined' && SET.sfx === 0);
      const now = performance.now();
      const dt = lastTickT ? clamp((now - lastTickT) / 1000, 0.02, 0.5) : 0.15;
      lastTickT = now;
      const t = ctx.currentTime;

      if (hidden) {
        tgt(g.v2Out.gain, 0, t, 0.15);
        U.why = 'muted-hidden';
        return;
      }
      tgt(g.v2Out.gain, 1, t, 0.15);
      U.why = 'running';

      const st = readState();
      smoothedShel += (st.shel - smoothedShel) * Math.min(1, dt / 0.35);
      smoothedRain += (st.rain - smoothedRain) * Math.min(1, dt / 0.6);
      smoothedStorm += (st.storm - smoothedStorm) * Math.min(1, dt / 0.8);
      if (st.rain > 0.06) wetMem = Math.max(wetMem, clamp(st.rain * 1.15, 0.35, 1));
      else wetMem = Math.max(st.wet, wetMem - dt * 0.035);
      wetMem = clamp(wetMem, 0, 1);

      const dryCave = 1 - st.cave;
      const shelK = clamp(smoothedShel, 0, 1);

      const shelFreq = 16000 * Math.pow(950 / 16000, shelK);
      tgt(g.shelLP.frequency, shelFreq, t, 0.25);

      const I = smoothedRain;
      const stage = I < 0.04 ? 'dry' : I < 0.28 ? 'drizzle' : I < 0.68 ? 'steady' : 'downpour';
      const drizGain = I > 0.02 ? 0.032 * sm(0.02, 0.25, I) * (1 - 0.55 * sm(0.5, 0.95, I)) * (1 - 0.65 * shelK) * dryCave : 0;
      const downGain = I > 0.22 ? 0.068 * sm(0.22, 0.95, I) * (1 - 0.5 * shelK) * dryCave : 0;
      tgt(g.gDriz.gain, drizGain, t, 0.3);
      tgt(g.gDown.gain, downGain, t, 0.35);

      const roofGain = (I > 0.05 && shelK > 0.15) ? 0.075 * sm(0.05, 0.85, I) * sm(0.15, 0.85, shelK) * dryCave : 0;
      const roofHz = 250 + 95 * I;
      tgt(g.gRoof.gain, roofGain, t, 0.28);
      tgt(g.roofBP.frequency, roofHz, t, 0.35);

      const swellGain = smoothedStorm > 0.05 ? 0.055 * sm(0.05, 0.9, smoothedStorm) * dryCave : 0;
      tgt(g.gSwell.gain, swellGain, t, 0.5);

      const postDripActive = (I < 0.12 && wetMem > 0.14 && st.cave < 0.5) ? 1 : 0;
      if (postDripActive && now >= nextDripAt) {
        playDrip();
        nextDripAt = now + (480 + R() * 1150) / Math.max(0.35, wetMem);
      }

      const breathActive = now < thunderBreathUntil ? clamp((thunderBreathUntil - now) / 1400, 0, 1) * thunderBreathPeak : 0;
      let birdDuck = 1;
      let reason = 'clear';
      if (st.cave > 0.35) { birdDuck *= (1 - 0.85 * sm(0.35, 0.85, st.cave)); reason = 'cave'; }
      if (smoothedStorm > 0.1) { birdDuck *= (1 - 0.8 * sm(0.1, 0.7, smoothedStorm)); reason = 'storm'; }
      else if (I > 0.3) { birdDuck *= (1 - 0.65 * sm(0.3, 0.85, I)); reason = 'heavy-rain'; }
      if (shelK > 0.45) { birdDuck *= (1 - 0.55 * sm(0.45, 0.95, shelK)); if (reason === 'clear') reason = 'sheltered'; }
      birdDuck = clamp(birdDuck * (1 - breathActive), 0.05, 1);

      const ambDuck = clamp(1 - breathActive - 0.18 * smoothedStorm, 0.55, 1);
      if (breathActive > 0.04) reason = 'thunder-breath';

      try {
        const B = WIN.__bird1377;
        if (B && B._bus && B._bus.gain) tgt(B._bus.gain, birdDuck, t, 0.22);
      } catch (_) {}

      if (breathActive > 0.02) tgt(g.v2Out.gain, 1 - breathActive * 0.5, t, 0.08);

      U.bus.compReduction = +(g.comp.reduction || 0).toFixed(2);
      U.bus.headroomOk = U.bus.compReduction > -18 ? 1 : 0;
      U.weather.shel = +shelK.toFixed(3);
      U.weather.shelLP = Math.round(shelFreq);
      U.weather.roofResGain = +roofGain.toFixed(4);
      U.weather.roofResHz = Math.round(roofHz);
      U.weather.rainIntensity = +I.toFixed(3);
      U.weather.rainStage = stage;
      U.weather.postRainDrip = postDripActive;
      U.weather.stormSwell = +swellGain.toFixed(4);
      U.duck.birdGain = +birdDuck.toFixed(3);
      U.duck.ambGain = +ambDuck.toFixed(3);
      U.duck.thunderBreath = +breathActive.toFixed(3);
      U.duck.reason = reason;
    } catch (e) { ERR('tick', e); } finally {
      const dtMs = performance.now() - t0;
      U.perf.ticks++;
      scanTotalMs += dtMs;
      U.perf.scanMsAvg = +(scanTotalMs / U.perf.ticks).toFixed(3);
      if (dtMs > U.perf.scanMsMax) U.perf.scanMsMax = +dtMs.toFixed(3);
    }
  }

  const onLightning = function (e) {
    try {
      if (WIN.__noAudioV2) return;
      const d = (e && e.detail) || {};
      triggerThunder(d.distance == null ? 80 : d.distance, d.intensity == null ? 0.85 : d.intensity);
    } catch (er) { ERR('lightningEv', er); }
  };
  try { WIN.addEventListener('glencraft-lightning', onLightning); } catch (_) {}

  U.force = o => { U.forced = o ? Object.assign({}, U.forced || {}, o) : null; tick(); return U.forced; };
  U.triggerThunder = triggerThunder;
  U.triggerWetStep = triggerWetStep;
  U.tick = tick;
  U.status = () => ({
    ver: VER, on: U.on, off: U.off, why: U.why, err: U.err,
    bus: Object.assign({}, U.bus),
    weather: Object.assign({}, U.weather),
    duck: Object.assign({}, U.duck),
    foley: Object.assign({}, U.foley),
    perf: Object.assign({}, U.perf)
  });

  U.disable = () => {
    WIN.__noAudioV2 = 1;
    U.on = 0; U.off = 1; U.why = 'disabled';
    try { clearInterval(iv); } catch (_) {}
    try { clearInterval(birdIv); } catch (_) {}
    try { WIN.removeEventListener('glencraft-lightning', onLightning); } catch (_) {}
    if (G) {
      try { G.sBody.stop(); G.sBody.disconnect(); } catch (_) {}
      try { G.sAir.stop(); G.sAir.disconnect(); } catch (_) {}
      try { G.v2Out.disconnect(); } catch (_) {}
      try { G.mst.disconnect(G.hp); G.mst.connect(G.ctx.destination); } catch (_) {}
      try { G.hp.disconnect(); G.comp.disconnect(); G.trim.disconnect(); } catch (_) {}
      G = null; U.bus.wired = 0;
    }
    try { const B = WIN.__bird1377; if (B && B._bus && B._bus.gain) B._bus.gain.value = 1; } catch (_) {}
  };

  iv = setInterval(tick, 150);
  birdIv = setInterval(trickleLazyBird, 1200);
  try { document.addEventListener('visibilitychange', tick); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
