
/* GLX audio-highlands-362: 3D Cascading Highland Waterfalls + Bothy Peat Hearths,
   Scottish Northern Lights (Mirrie Dancers) celestial shimmer, Iron-Age broch wind + peat-bog
   stepping-stone cues, Clinker-Built Wooden Loch Boat oar/hull acoustics, and 4K Ancient
   Highland Arsenal & Targe foley.
   Strictly additive module. Pure procedural WebAudio, zero external fetches, zero rAF,
   zero per-frame allocations, zero dynamic lights, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Respects SET.sfx, SET.music, SET.muted, window.__nightUfo, underground/cave silence,
   and window.__c254 (real sheep untouched). Coexists with glx-rich-sfx-348, glx-night-ufo-audio,
   glx-clansman-highland-349, glx-weather-danger-audio-350, glx-audio-immersion-351 and
   glx-audio-cinematic-361 (playSound is layered, never replaced or swallowed).
   Reads window.__livingHighlands360.stats().landmarks and window.__auroraBrochs362.stats()
   defensively; silently idle for those systems when the crew patches are absent.
   Off-switches: ?noAudioHighlands362=1 (case-insensitive or bare ?noAudioHighlands362),
                 window.__noAudioHighlands362, localStorage.glen_noaudiohighlands362 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioHighlands362) return;

  // ---------------- triple off-switch ----------------
  function queryOff() {
    try {
      var s = String((WIN.location && WIN.location.search) || '');
      if (s.charAt(0) === '?') s = s.slice(1);
      var parts = s.split('&');
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        if (!p) continue;
        var eq = p.indexOf('=');
        var k = eq < 0 ? p : p.slice(0, eq);
        var v = eq < 0 ? null : p.slice(eq + 1);
        try { k = decodeURIComponent(k); } catch (_) {}
        if (k.toLowerCase() === 'noaudiohighlands362') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiohighlands362') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioHighlands362 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioHighlands362 = {
      on: 0, off: 1, err: null, ver: 362, cap: 12, live: 0, peakLive: 0, dropped: 0,
      timers: 0, listeners: 0, nodes: 0, routedTo: null,
      waterfallOn: 0, bothyOn: 0, auroraSwells: 0, brochWinds: 0, bogSteps: 0,
      oarDips: 0, hullCreaks: 0, claymoreDraws: 0, axeChops: 0, targeBlocks: 0, bowTwangs: 0,
      tick: noop, playAuroraSwell: noop, playBrochWind: noop, playBogStep: noop,
      playOarDip: noop, playHullCreak: noop, playClaymoreDraw: noop, playAxeChop: noop,
      playTargeBlock: noop, playBowTwang: noop, playHearthPop: noop, stopTimers: noop,
      status: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioHighlands362 = {
    on: 1, off: 0, err: null, ver: 362, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    waterfallOn: 0, waterfallDist: null, waterfallPan: 0, waterfallGain: 0, waterfallStarts: 0,
    bothyOn: 0, bothyDist: null, hearthPops: 0,
    auroraSwells: 0, auroraSkips: 0, nextAuroraIn: null,
    brochWinds: 0, bogSteps: 0, brochNear: 0, bogNear: 0,
    oarDips: 0, hullCreaks: 0, boatMoving: 0,
    claymoreDraws: 0, axeChops: 0, targeBlocks: 0, bowTwangs: 0, heldKind: null,
    wrapped: 0, layered: 0
  };

  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, lo, hi) {
    v = +v;
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : v > hi ? hi : v;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() {
    try { if (WIN.performance && typeof WIN.performance.now === 'function') return WIN.performance.now(); } catch (_) {}
    return Date.now();
  }

  // Lexical game globals (let/const/var AC, master, P, SET, selId, riding live in classic script scope)
  var GET = {};
  function g(k) {
    try {
      var f = GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;'));
      var v = f();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }

  function getAC() {
    var ac = g('AC');
    if (ac && typeof ac.createGain === 'function' && ac.state !== 'closed') return ac;
    return null;
  }
  function isMuted() {
    var SET = g('SET');
    return !!(SET && (SET.muted === true || SET.muted === 1));
  }
  function getSfxScale() {
    if (isMuted()) return 0;
    var SET = g('SET');
    if (!SET) return 0.8;
    var v = Number(SET.sfx);
    if (!isFinite(v)) return 0.8;
    return v <= 0.001 ? 0 : clamp(v, 0, 2);
  }
  function getMusicScale() {
    if (isMuted()) return 0;
    var SET = g('SET');
    if (!SET) return 0.6;
    var v = Number(SET.music);
    if (!isFinite(v)) return 0.6;
    return v <= 0.001 ? 0 : clamp(v, 0, 2);
  }
  function getBedScale() {
    var s = getSfxScale();
    if (s <= 0) return 0;
    var m = getMusicScale();
    if (m <= 0) return 0;
    return s * clamp(0.55 + 0.45 * m, 0.55, 1.25);
  }
  function isDead() {
    if (g('dead') === true) return true;
    var h = g('hp');
    return typeof h === 'number' && h <= 0;
  }
  function inGame() {
    if (g('paused') || g('started') === false || g('menuOpen')) return false;
    return !isDead();
  }
  function isUfoBattleActive() {
    try {
      var n = WIN.__nightUfo;
      if (n && typeof n.isActive === 'function' && n.isActive()) return true;
      if (n && (n.active === true || n.ufoActive === true)) return true;
    } catch (_) {}
    return false;
  }
  function isInsideTardis() {
    try { var d = WIN.__tardisDim347; if (d && d.active) return true; } catch (_) {}
    return false;
  }
  function isUnderground() {
    try {
      var P = g('P');
      if (P && typeof P.y === 'number' && P.y < -6) return true;
      var uks = WIN.__uks;
      if (uks && uks.cave) return true;
      var ck = g('caveK');
      if (typeof ck === 'number' && isFinite(ck) && ck > 0.45) return true;
      var cd = g('caveDepth');
      if (typeof cd === 'function') {
        var d = cd();
        if (typeof d === 'number' && isFinite(d) && d > 3.0) return true;
      }
      var WA = WIN.__weatherAmb;
      if (WA && WA.S && typeof WA.S.cave === 'number' && WA.S.cave > 0.5) return true;
      if (isInsideTardis()) return true;
    } catch (_) {}
    return false;
  }
  U.isUnderground = isUnderground;

  function isNightNow() {
    try {
      var nf = g('isNight');
      var dc = g('dayClock');
      var cyc = g('CYCLE') || 360;
      if (typeof dc === 'number' && isFinite(dc) && cyc > 0) {
        var p = ((dc % cyc) + cyc) % cyc / cyc;
        var sh = Math.sin(p * Math.PI * 2) + 0.2;
        if (sh < -0.05) return true;
        if (nf === true && sh < 0.1) return true;
        return false;
      }
      return !!nf;
    } catch (_) {}
    return false;
  }
  U.isNightNow = isNightNow;

  function listenerPos() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return null;
    return P;
  }

  // Stereo bearing: camera forward is (-sin yaw, -cos yaw); right is (cos yaw, -sin yaw).
  function bearingPan(P, x, z) {
    var dx = x - P.x, dz = z - P.z;
    var d = Math.hypot(dx, dz);
    if (d < 0.001) return 0;
    var yaw = typeof P.yaw === 'number' && isFinite(P.yaw) ? P.yaw : 0;
    var right = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d;
    return clamp(right * 0.85, -0.9, 0.9);
  }

  // ---------------- shared buffers & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36217, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (var i = 0; i < len; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      var w = (s / 2147483648) - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      d[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11, -1, 1);
      b6 = w * 0.115926;
    }
    // gentle crossfade at the loop seam to avoid clicks
    var xf = Math.min(2048, len >> 2);
    for (var j = 0; j < xf; j++) {
      var a = j / xf;
      d[j] = d[j] * a + d[len - xf + j] * (1 - a);
    }
    pinkBuf = b;
    resAC = AC;
    return b;
  }

  function getBus(AC) {
    var m = g('master');
    var dest = (m && typeof m.connect === 'function') ? m : AC.destination;
    if (busIn && busAC === AC) {
      if (!busToMaster && dest !== AC.destination && busOut) {
        try { busOut.disconnect(); busOut.connect(dest); busToMaster = true; U.routedTo = 'master'; } catch (_) {}
      }
      return busIn;
    }
    try {
      var hpf = AC.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.value = 35;
      hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 3.2;
        comp.attack.value = 0.008;
        comp.release.value = 0.16;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 7500;
      lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.92;
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      busAC = AC; busIn = hpf; busOut = out;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      return busIn;
    } catch (e) {
      ERR('bus', e);
      return dest;
    }
  }

  function makePanner(AC, pan, dest) {
    var p = clamp(pan || 0, -0.95, 0.95);
    if (typeof AC.createStereoPanner === 'function') {
      var sp = AC.createStereoPanner();
      sp.pan.value = p;
      sp.connect(dest);
      return sp;
    }
    return dest;
  }
  function setParam(param, v, AC, tc) {
    try {
      if (param && typeof param.setTargetAtTime === 'function') param.setTargetAtTime(v, AC.currentTime || 0, tc || 0.15);
      else if (param) param.value = v;
    } catch (_) { try { param.value = v; } catch (__) {} }
  }

  // ---------------- voice manager (strict cap <= 12, beds included) ----------------
  var live = [];
  function release(v) {
    var idx = live.indexOf(v);
    if (idx >= 0) live.splice(idx, 1);
    if (v && v.nodes) {
      for (var i = 0; i < v.nodes.length; i++) {
        try { v.nodes[i].disconnect(); } catch (_) {}
      }
      v.nodes.length = 0;
    }
    U.live = live.length;
  }
  function prune(now) {
    for (var i = live.length - 1; i >= 0; i--) {
      if (!live[i].bed && live[i].end <= now) release(live[i]);
    }
    U.live = live.length;
  }
  function allocVoice(AC, dur, bed) {
    var now = AC.currentTime || 0;
    prune(now);
    if (live.length >= CAP) { U.dropped++; return null; }
    var v = { end: bed ? Infinity : now + Math.max(0.08, dur) + 0.06, nodes: [], bed: !!bed };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    if (!bed) {
      try { WIN.setTimeout(function () { release(v); }, Math.max(60, (v.end - now) * 1000 + 80)); } catch (_) {}
    }
    return v;
  }

  function schedTone(AC, v, dest, type, f0, f1, t0, dur, peak, atk, dec) {
    var o = AC.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + Math.max(0.01, dur));
    var gn = AC.createGain();
    var a = Math.min(atk || 0.008, dur * 0.6);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    if (dec && dec < dur - a) {
      gn.gain.setTargetAtTime(Math.max(0.0002, peak * 0.6), t0 + a, dec * 0.5);
    }
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    o.connect(gn);
    gn.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
    v.nodes.push(o, gn);
    return o;
  }
  function schedNoise(AC, v, dest, filterType, f0, f1, q, t0, dur, peak, atk) {
    var src = AC.createBufferSource();
    src.buffer = getPink(AC);
    src.loop = true;
    var flt = AC.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + Math.max(0.01, dur));
    flt.Q.value = q || 1.0;
    var gn = AC.createGain();
    var a = Math.min(atk || 0.006, dur * 0.4);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    src.connect(flt);
    flt.connect(gn);
    gn.connect(dest);
    src.start(t0, Math.random() * 1.4);
    src.stop(t0 + dur + 0.04);
    v.nodes.push(src, flt, gn);
    return src;
  }

  // ============================================================================
  // CREW COORDINATE READERS (defensive; cached, refreshed every ~2 s)
  // ============================================================================
  var lmCache = null, lmCacheMs = -1e9;
  var ptCache = null, ptCacheMs = -1e9, auroraVis = 0;

  function livingLandmarks() {
    var t = nowMs();
    if (lmCache && t - lmCacheMs < 2000) return lmCache;
    lmCacheMs = t;
    lmCache = null;
    try {
      var api = WIN.__livingHighlands360;
      if (api && typeof api.stats === 'function') {
        var st = api.stats();
        if (st && st.enabled !== 0 && st.off !== 1) {
          var arr = st.landmarks || st.points || null;
          if (arr && arr.length) lmCache = arr;
        }
      }
    } catch (_) {}
    return lmCache;
  }
  function auroraStats() {
    var t = nowMs();
    if (t - ptCacheMs < 1500) return ptCache;
    ptCacheMs = t;
    ptCache = null;
    auroraVis = 0;
    try {
      var api = WIN.__auroraBrochs362;
      if (api && typeof api.stats === 'function') {
        var st = api.stats();
        if (st && st.enabled !== 0 && st.off !== 1) {
          ptCache = st.points || [];
          auroraVis = (st.auroraVisible === 1 || st.auroraVisible === true || (typeof st.auroraOpacity === 'number' && st.auroraOpacity > 0.05)) ? 1 : 0;
        }
      }
    } catch (_) {}
    return ptCache;
  }
  function lmType(L) { return String((L && (L.type || L.kind)) || '').toLowerCase(); }

  // ============================================================================
  // SYSTEM 1A: 3D CASCADING HIGHLAND WATERFALL (continuous dual-band bed)
  // ============================================================================
  var WF_RADIUS = 42;
  var wfBed = null; // { v, AC, gain, pan, sprayGain, srcs: [] }

  function stopWaterfall(AC) {
    if (!wfBed) { U.waterfallOn = 0; return; }
    var b = wfBed;
    wfBed = null;
    U.waterfallOn = 0;
    U.waterfallGain = 0;
    try {
      var t = (AC && AC.currentTime) || 0;
      if (AC) {
        b.gain.gain.cancelScheduledValues && b.gain.gain.cancelScheduledValues(t);
        b.gain.gain.setTargetAtTime(0.0001, t, 0.35);
      }
      WIN.setTimeout(function () {
        for (var i = 0; i < b.srcs.length; i++) { try { b.srcs[i].stop(); } catch (_) {} }
        release(b.v);
      }, AC ? 1400 : 0);
    } catch (_) { release(b.v); }
  }

  function startWaterfall(AC) {
    if (wfBed) return true;
    var v = allocVoice(AC, 0, true);
    if (!v) return false;
    try {
      var bus = getBus(AC);
      var pan = makePanner(AC, 0, bus);
      if (pan !== bus) v.nodes.push(pan);
      var gain = AC.createGain();
      gain.gain.value = 0.0001;
      gain.connect(pan);
      v.nodes.push(gain);
      var buf = getPink(AC);
      var srcs = [];

      // Deep plunging water body: 140-520 Hz
      var s1 = AC.createBufferSource(); s1.buffer = buf; s1.loop = true;
      var hp1 = AC.createBiquadFilter(); hp1.type = 'highpass'; hp1.frequency.value = 140; hp1.Q.value = 0.6;
      var lp1 = AC.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 520; lp1.Q.value = 0.7;
      var g1 = AC.createGain(); g1.gain.value = 0.9;
      s1.connect(hp1); hp1.connect(lp1); lp1.connect(g1); g1.connect(gain);
      // slow swell of the plunge pool
      var lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.23;
      var lfoG = AC.createGain(); lfoG.gain.value = 0.12;
      lfo.connect(lfoG); lfoG.connect(g1.gain);
      s1.start(0, Math.random()); lfo.start(0);
      srcs.push(s1, lfo);
      v.nodes.push(s1, hp1, lp1, g1, lfo, lfoG);

      // Silky mist spray: 900-3200 Hz, rolled off smoothly with distance
      var s2 = AC.createBufferSource(); s2.buffer = buf; s2.loop = true;
      var hp2 = AC.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 900; hp2.Q.value = 0.6;
      var lp2 = AC.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 3200; lp2.Q.value = 0.7;
      var g2 = AC.createGain(); g2.gain.value = 0.0001;
      s2.connect(hp2); hp2.connect(lp2); lp2.connect(g2); g2.connect(gain);
      s2.start(0, Math.random() * 1.5);
      srcs.push(s2);
      v.nodes.push(s2, hp2, lp2, g2);

      wfBed = { v: v, AC: AC, gain: gain, pan: pan, sprayGain: g2, srcs: srcs };
      U.waterfallStarts++;
      return true;
    } catch (e) {
      ERR('wfStart', e);
      release(v);
      return false;
    }
  }

  function waterfallTick() {
    var AC = getAC();
    var P = listenerPos();
    var list = livingLandmarks();
    if (!AC || AC.state === 'suspended' || !P || !list || !inGame() || isUnderground()) {
      stopWaterfall(AC); U.waterfallDist = null; return;
    }
    var best = null, bd = Infinity;
    for (var i = 0; i < list.length; i++) {
      var L = list[i];
      if (!L || lmType(L) !== 'waterfall' || !isFinite(L.x) || !isFinite(L.z)) continue;
      var d = Math.hypot(L.x - P.x, L.z - P.z, (isFinite(L.y) ? L.y : P.y) - P.y);
      if (d < bd) { bd = d; best = L; }
    }
    var scale = getBedScale();
    if (!best || bd > WF_RADIUS || scale <= 0) { stopWaterfall(AC); U.waterfallDist = best ? +bd.toFixed(1) : null; return; }
    if (!startWaterfall(AC)) return;
    var k = clamp(1 - bd / WF_RADIUS, 0, 1);
    var target = 0.34 * Math.pow(k, 1.25) * scale;
    var pan = bearingPan(P, best.x, best.z);
    setParam(wfBed.gain.gain, Math.max(0.0001, target), AC, 0.45);
    if (wfBed.pan && wfBed.pan.pan) setParam(wfBed.pan.pan, pan, AC, 0.25);
    // spray fades faster than the body with distance (silky, never hissy)
    setParam(wfBed.sprayGain.gain, Math.max(0.0001, 0.42 * Math.pow(k, 2.2)), AC, 0.5);
    U.waterfallOn = 1;
    U.waterfallDist = +bd.toFixed(1);
    U.waterfallPan = +pan.toFixed(3);
    U.waterfallGain = +target.toFixed(4);
  }
  U.waterfallTick = waterfallTick;

  // ============================================================================
  // SYSTEM 1B: BOTHY PEAT HEARTH (warmth bed + soft ember pops, <= 14 blocks)
  // ============================================================================
  var BOTHY_RADIUS = 14;
  var bhBed = null; // { v, AC, gain, pan }
  var nextPopMs = 0;

  function stopBothy(AC) {
    if (!bhBed) { U.bothyOn = 0; return; }
    var b = bhBed;
    bhBed = null;
    U.bothyOn = 0;
    try {
      if (AC) b.gain.gain.setTargetAtTime(0.0001, AC.currentTime || 0, 0.3);
      WIN.setTimeout(function () {
        try { b.src.stop(); } catch (_) {}
        release(b.v);
      }, AC ? 1200 : 0);
    } catch (_) { release(b.v); }
  }
  function startBothy(AC) {
    if (bhBed) return true;
    var v = allocVoice(AC, 0, true);
    if (!v) return false;
    try {
      var bus = getBus(AC);
      var pan = makePanner(AC, 0, bus);
      if (pan !== bus) v.nodes.push(pan);
      var gain = AC.createGain(); gain.gain.value = 0.0001; gain.connect(pan);
      var src = AC.createBufferSource(); src.buffer = getPink(AC); src.loop = true;
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.6;
      var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; hp.Q.value = 0.6;
      src.connect(hp); hp.connect(lp); lp.connect(gain);
      src.start(0, Math.random());
      v.nodes.push(gain, src, lp, hp);
      bhBed = { v: v, AC: AC, gain: gain, pan: pan, src: src };
      return true;
    } catch (e) { ERR('bhStart', e); release(v); return false; }
  }
  function playHearthPop(pan, prox) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.25);
    if (!v) return false;
    try {
      var dest = makePanner(AC, (pan || 0) + rnd(-0.08, 0.08), getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.05 * s * clamp(prox == null ? 1 : prox, 0.2, 1);
      // soft peat ember pop: tiny low knock + brief warm crack
      schedTone(AC, v, dest, 'sine', rnd(150, 240), rnd(80, 120), t0, 0.07, pk * 0.9, 0.003);
      schedNoise(AC, v, dest, 'bandpass', rnd(900, 1600), rnd(500, 800), 1.4, t0, rnd(0.04, 0.09), pk * 0.55, 0.002);
      if (Math.random() < 0.35) schedNoise(AC, v, dest, 'bandpass', rnd(1800, 2400), 1200, 1.6, t0 + rnd(0.05, 0.12), 0.035, pk * 0.3, 0.002);
      U.hearthPops++;
      return true;
    } catch (e) { ERR('pop', e); release(v); return false; }
  }
  U.playHearthPop = playHearthPop;

  function bothyTick() {
    var AC = getAC();
    var P = listenerPos();
    var list = livingLandmarks();
    if (!AC || AC.state === 'suspended' || !P || !list || !inGame() || isUnderground()) { stopBothy(AC); U.bothyDist = null; return; }
    var best = null, bd = Infinity;
    for (var i = 0; i < list.length; i++) {
      var L = list[i];
      if (!L || lmType(L).indexOf('bothy') < 0 || !isFinite(L.x) || !isFinite(L.z)) continue;
      var d = Math.hypot(L.x - P.x, L.z - P.z);
      if (d < bd) { bd = d; best = L; }
    }
    var scale = getBedScale();
    if (!best || bd > BOTHY_RADIUS || scale <= 0) { stopBothy(AC); U.bothyDist = best ? +bd.toFixed(1) : null; return; }
    if (!startBothy(AC)) return;
    var k = clamp(1 - bd / BOTHY_RADIUS, 0, 1);
    var pan = bearingPan(P, best.x, best.z);
    setParam(bhBed.gain.gain, Math.max(0.0001, 0.11 * Math.pow(k, 0.8) * scale), AC, 0.4);
    if (bhBed.pan && bhBed.pan.pan) setParam(bhBed.pan.pan, pan, AC, 0.25);
    U.bothyOn = 1;
    U.bothyDist = +bd.toFixed(1);
    var t = nowMs();
    if (t >= nextPopMs) {
      playHearthPop(pan, 0.35 + 0.65 * k);
      nextPopMs = t + rnd(700, 2600);
    }
  }
  U.bothyTick = bothyTick;

  // ============================================================================
  // SYSTEM 2A: MIRRIE DANCERS CELESTIAL SHIMMER (night, aurora active, sparse)
  // ============================================================================
  var nextAuroraMs = 0;
  function auroraAllowed() {
    if (!inGame() || isUnderground()) return false;
    if (!isNightNow()) return false;
    if (isUfoBattleActive()) return false;
    if (getMusicScale() <= 0 || getSfxScale() <= 0) return false;
    auroraStats();
    return auroraVis === 1;
  }
  function playAuroraSwell(force) {
    if (!force && !auroraAllowed()) { U.auroraSkips++; return false; }
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var m = getMusicScale();
    if (m <= 0) return false;
    var v = allocVoice(AC, 7.4);
    if (!v) return false;
    try {
      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.02;
      var pk = 0.056 * clamp(m, 0.3, 1.3); // ~ -25 dB
      // wide, soft stereo halo via two gentle panners
      var pL = makePanner(AC, -0.35, bus);
      var pR = makePanner(AC, 0.35, bus);
      if (pL !== bus) v.nodes.push(pL);
      if (pR !== bus) v.nodes.push(pR);
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5;
      lp.connect(bus); v.nodes.push(lp);
      var dur = 7.0;
      // open fifth D4 / A4 with E5 on top, slow 2.5 s attack, 4.5 s velvet decay
      schedTone(AC, v, pL, 'sine', 293.66, 293.66, t0, dur, pk * 0.9, 2.5);
      schedTone(AC, v, pR, 'sine', 440.0, 440.0, t0 + 0.15, dur - 0.15, pk * 0.75, 2.5);
      schedTone(AC, v, lp, 'triangle', 659.25, 659.25, t0 + 0.6, dur - 0.6, pk * 0.22, 2.5);
      schedTone(AC, v, lp, 'sine', 587.33, 587.33, t0 + 1.2, dur - 1.2, pk * 0.18, 2.2);
      // faint glass shimmer, kept under the 2.4 kHz pad lowpass
      schedTone(AC, v, lp, 'sine', 880.0, 880.0, t0 + 1.8, dur - 1.8, pk * 0.08, 2.0);
      U.auroraSwells++;
      return true;
    } catch (e) { ERR('aurora', e); release(v); return false; }
  }
  U.playAuroraSwell = playAuroraSwell;

  function auroraTick() {
    var t = nowMs();
    if (!auroraAllowed()) { nextAuroraMs = Math.max(nextAuroraMs, t + 4000); U.nextAuroraIn = null; return; }
    if (nextAuroraMs === 0) { nextAuroraMs = t + rnd(6000, 14000); }
    U.nextAuroraIn = Math.max(0, Math.round((nextAuroraMs - t) / 1000));
    if (t >= nextAuroraMs) {
      playAuroraSwell(false);
      nextAuroraMs = t + rnd(18000, 34000);
    }
  }
  U.auroraTick = auroraTick;

  // ============================================================================
  // SYSTEM 2B: BROCH WIND WHISTLE + PEAT-BOG STEPPING-STONE CUES
  // ============================================================================
  var nextBrochMs = 0, nextBogMs = 0;
  var lastPX = null, lastPZ = null, moving = 0;

  function playBrochWind(pan, prox) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getBedScale();
    if (s <= 0) return false;
    var dur = rnd(2.6, 4.2);
    var v = allocVoice(AC, dur + 0.2);
    if (!v) return false;
    try {
      var dest = makePanner(AC, pan || 0, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.045 * s * clamp(prox == null ? 1 : prox, 0.25, 1);
      var f = rnd(520, 760);
      // breathy resonant whistle through the stone tower, slow swell
      schedNoise(AC, v, dest, 'bandpass', f, f * rnd(1.08, 1.25), 9, t0, dur, pk, dur * 0.4);
      schedNoise(AC, v, dest, 'bandpass', f * 2.01, f * 2.1, 12, t0 + 0.2, dur - 0.3, pk * 0.25, dur * 0.4);
      schedNoise(AC, v, dest, 'lowpass', 300, 220, 0.7, t0, dur, pk * 0.6, dur * 0.45);
      U.brochWinds++;
      return true;
    } catch (e) { ERR('broch', e); release(v); return false; }
  }
  U.playBrochWind = playBrochWind;

  function playBogStep(pan) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.4);
    if (!v) return false;
    try {
      var dest = makePanner(AC, pan || 0, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.07 * s;
      // damp mossy squelch + soft wet stone tap
      schedNoise(AC, v, dest, 'bandpass', rnd(380, 520), rnd(160, 240), 1.6, t0, rnd(0.16, 0.24), pk, 0.012);
      schedTone(AC, v, dest, 'sine', rnd(120, 160), rnd(70, 90), t0 + 0.01, 0.12, pk * 0.7, 0.004);
      schedNoise(AC, v, dest, 'lowpass', 1400, 700, 0.8, t0, 0.05, pk * 0.25, 0.002);
      U.bogSteps++;
      return true;
    } catch (e) { ERR('bog', e); release(v); return false; }
  }
  U.playBogStep = playBogStep;

  function updateMoving(P) {
    if (lastPX == null) { lastPX = P.x; lastPZ = P.z; moving = 0; return moving; }
    var d = Math.hypot(P.x - lastPX, P.z - lastPZ);
    lastPX = P.x; lastPZ = P.z;
    moving = d > 0.12 ? 1 : 0;
    return moving;
  }

  function brochBogTick(isMoving) {
    var P = listenerPos();
    var pts = auroraStats();
    U.brochNear = 0; U.bogNear = 0;
    if (!P || !pts || !pts.length || !inGame() || isUnderground()) return;
    var t = nowMs();
    var broch = null, bd = Infinity, bog = null, gd = Infinity;
    for (var i = 0; i < pts.length; i++) {
      var q = pts[i];
      if (!q || !isFinite(q.x) || !isFinite(q.z)) continue;
      var kind = String(q.kind || q.type || '').toLowerCase();
      var d = Math.hypot(q.x - P.x, q.z - P.z);
      if (kind === 'broch' && d < bd) { bd = d; broch = q; }
      else if (kind === 'bog' && d < gd) { gd = d; bog = q; }
    }
    if (broch && bd <= 18) {
      U.brochNear = 1;
      if (t >= nextBrochMs) {
        playBrochWind(bearingPan(P, broch.x, broch.z), clamp(1 - bd / 20, 0.25, 1));
        nextBrochMs = t + rnd(7000, 14000);
      }
    }
    if (bog) {
      var r = isFinite(bog.r) ? bog.r : 7;
      if (gd <= r + 1.5 && Math.abs((isFinite(bog.y) ? bog.y : P.y) - P.y) < 4) {
        U.bogNear = 1;
        if (isMoving && t >= nextBogMs && !boatState()) {
          playBogStep(rnd(-0.25, 0.25));
          nextBogMs = t + rnd(420, 620);
        }
      }
    }
  }
  U.brochBogTick = brochBogTick;

  // ============================================================================
  // SYSTEM 3: CLINKER-BUILT WOODEN LOCH BOAT OARS + HULL CREAKS
  // ============================================================================
  var nextOarMs = 0, nextCreakMs = 0, oarSide = 1;
  function boatState() {
    try {
      var r = g('riding');
      if (r && typeof r === 'object') return r;
    } catch (_) {}
    return null;
  }
  function playOarDip(side, speed) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.9);
    if (!v) return false;
    try {
      var dest = makePanner(AC, clamp((side || 1) * 0.45, -0.8, 0.8), getBus(AC));
      var t0 = AC.currentTime || 0;
      var sp = clamp(speed == null ? 3 : speed, 0.4, 9);
      var pk = 0.075 * s * (0.7 + 0.3 * sp / 9);
      // oar blade entering water: soft low plunge
      schedNoise(AC, v, dest, 'lowpass', 700, 320, 0.8, t0, 0.16, pk, 0.01);
      schedTone(AC, v, dest, 'sine', 180, 95, t0, 0.12, pk * 0.45, 0.006);
      // pull: water-wake swish
      schedNoise(AC, v, dest, 'bandpass', 520, 1100, 0.9, t0 + 0.08, 0.42, pk * 0.55, 0.08);
      // blade leaving: small drip trickle
      schedNoise(AC, v, dest, 'bandpass', 1600, 900, 1.2, t0 + 0.46, 0.14, pk * 0.18, 0.02);
      U.oarDips++;
      return true;
    } catch (e) { ERR('oar', e); release(v); return false; }
  }
  U.playOarDip = playOarDip;

  function playHullCreak(side) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var dur = rnd(0.35, 0.6);
    var v = allocVoice(AC, dur + 0.1);
    if (!v) return false;
    try {
      var dest = makePanner(AC, clamp((side || 1) * 0.25, -0.6, 0.6), getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.04 * s;
      var f = rnd(170, 260);
      // clinker-oak hull: slow woody groan with stick-slip flutter
      var o = schedTone(AC, v, dest, 'sawtooth', f, f * rnd(0.82, 0.94), t0, dur, pk, dur * 0.35);
      try {
        var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 1.2;
        o.disconnect(); o.connect(lp); lp.connect(dest); v.nodes.push(lp);
      } catch (_) {}
      schedTone(AC, v, dest, 'sine', f * 2.0, f * 1.8, t0 + 0.03, dur * 0.8, pk * 0.35, dur * 0.3);
      U.hullCreaks++;
      return true;
    } catch (e) { ERR('creak', e); release(v); return false; }
  }
  U.playHullCreak = playHullCreak;

  function boatTick() {
    var b = boatState();
    U.boatMoving = 0;
    if (!b || !inGame()) return;
    var sp = Math.abs(typeof b.v === 'number' && isFinite(b.v) ? b.v : 0);
    if (sp <= 0.4) return; // stationary: silent
    U.boatMoving = 1;
    var t = nowMs();
    var motor = !!b.motor;
    if (!motor && t >= nextOarMs) {
      playOarDip(oarSide, sp);
      oarSide = -oarSide;
      nextOarMs = t + clamp(1500 - sp * 90, 720, 1400);
    }
    if (t >= nextCreakMs) {
      playHullCreak(oarSide);
      nextCreakMs = t + rnd(3200, 7500);
    }
  }
  U.boatTick = boatTick;

  // ============================================================================
  // SYSTEM 4: 4K ANCIENT HIGHLAND ARSENAL & TARGE FOLEY (layered, non-destructive)
  // ============================================================================
  function itemName(id) {
    try {
      var N = g('NAMES');
      if (N && N[id] != null) return String(N[id]).toLowerCase();
    } catch (_) {}
    return '';
  }
  function heldKindOf(id) {
    if (id == null) return null;
    var IT = g('IT') || {};
    var n = itemName(id);
    if (id === 185 || id === IT.CLAYMORE || n.indexOf('claymore') >= 0) return 'claymore';
    if (n.indexOf('bow') >= 0 && n.indexOf('bo' + 'wl') < 0 && n.indexOf('elbow') < 0) return 'bow';
    if (id === IT.BOW) return 'bow';
    if (id === 44 || id === 93 || id === 265 || id === IT.WAXE || id === IT.IAXE || id === IT.CAXE || /\baxe\b/.test(n)) return 'axe';
    if (id === 186 || id === IT.TARGE || n.indexOf('targe') >= 0) return 'targe';
    if (/sword/.test(n)) return 'sword';
    return null;
  }
  function currentHeld() {
    var s = g('selId');
    return heldKindOf(s);
  }

  function playClaymoreDraw() {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.9);
    if (!v) return false;
    try {
      var dest = makePanner(AC, 0.15, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.06 * s;
      // leather scabbard slide then crisp forged-steel ring
      schedNoise(AC, v, dest, 'bandpass', 1800, 3200, 1.1, t0, 0.22, pk * 0.5, 0.05);
      var t1 = t0 + 0.16;
      schedTone(AC, v, dest, 'sine', 2637, 2620, t1, 0.62, pk * 0.55, 0.004);
      schedTone(AC, v, dest, 'sine', 3951, 3930, t1, 0.42, pk * 0.25, 0.003);
      schedTone(AC, v, dest, 'sine', 5274, 5250, t1, 0.26, pk * 0.1, 0.003);
      schedNoise(AC, v, dest, 'highpass', 3500, 4500, 0.7, t1, 0.05, pk * 0.2, 0.002);
      U.claymoreDraws++;
      return true;
    } catch (e) { ERR('clay', e); release(v); return false; }
  }
  U.playClaymoreDraw = playClaymoreDraw;

  function playAxeChop(vol) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.45);
    if (!v) return false;
    try {
      var dest = makePanner(AC, 0.1, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.11 * s * clamp(vol == null ? 1 : vol, 0.3, 1.5);
      // heavy bearded axe: timber thud body + iron edge bite
      schedTone(AC, v, dest, 'sine', 150, 62, t0, 0.2, pk, 0.003);
      schedNoise(AC, v, dest, 'lowpass', 900, 300, 0.9, t0, 0.14, pk * 0.7, 0.002);
      schedNoise(AC, v, dest, 'bandpass', 2200, 1400, 2.0, t0, 0.06, pk * 0.3, 0.001);
      schedTone(AC, v, dest, 'triangle', 310, 240, t0 + 0.005, 0.09, pk * 0.25, 0.002);
      U.axeChops++;
      return true;
    } catch (e) { ERR('axe', e); release(v); return false; }
  }
  U.playAxeChop = playAxeChop;

  function playTargeBlock() {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.5);
    if (!v) return false;
    try {
      var dest = makePanner(AC, -0.2, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.12 * s;
      // solid leather-and-iron Highland targe: dull hide thud + iron boss ring
      schedTone(AC, v, dest, 'sine', 130, 70, t0, 0.22, pk, 0.003);
      schedNoise(AC, v, dest, 'lowpass', 600, 250, 0.8, t0, 0.16, pk * 0.6, 0.002);
      schedTone(AC, v, dest, 'sine', 1180, 1160, t0 + 0.004, 0.3, pk * 0.22, 0.002);
      schedTone(AC, v, dest, 'sine', 1870, 1850, t0 + 0.004, 0.18, pk * 0.1, 0.002);
      U.targeBlocks++;
      return true;
    } catch (e) { ERR('targe', e); release(v); return false; }
  }
  U.playTargeBlock = playTargeBlock;

  function playBowTwang(vol) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.5);
    if (!v) return false;
    try {
      var dest = makePanner(AC, 0.05, getBus(AC));
      var t0 = AC.currentTime || 0;
      var pk = 0.08 * s * clamp(vol == null ? 1 : vol, 0.3, 1.5);
      // taut yew bowstring: plucked twang with quick pitch settle + wooden limb resonance
      schedTone(AC, v, dest, 'triangle', 330, 196, t0, 0.32, pk, 0.002);
      schedTone(AC, v, dest, 'sine', 660, 392, t0, 0.18, pk * 0.35, 0.002);
      schedNoise(AC, v, dest, 'bandpass', 1200, 600, 1.5, t0, 0.05, pk * 0.3, 0.001);
      schedTone(AC, v, dest, 'sine', 240, 230, t0 + 0.01, 0.25, pk * 0.25, 0.004);
      U.bowTwangs++;
      return true;
    } catch (e) { ERR('bow', e); release(v); return false; }
  }
  U.playBowTwang = playBowTwang;

  var lastSel = undefined, lastSelInit = false, lastDrawMs = -1e9;
  function heldTick() {
    var s = g('selId');
    if (!lastSelInit) { lastSel = s; lastSelInit = true; U.heldKind = currentHeld(); return; }
    if (s === lastSel) return;
    lastSel = s;
    var k = heldKindOf(s);
    U.heldKind = k;
    if (!inGame()) return;
    var t = nowMs();
    if (t - lastDrawMs < 180) return;
    if (k === 'claymore') { if (playClaymoreDraw()) lastDrawMs = t; }
    else if (k === 'bow') { if (playBowTwang(0.45)) lastDrawMs = t; }
  }
  U.heldTick = heldTick;

  function targeRaised() {
    try {
      var su = g('shieldUp');
      var off = g('offhand');
      if (typeof su === 'number' && su > 0.6 && off && heldKindOf(off.id) === 'targe') return true;
      if (currentHeld() === 'targe' && typeof su === 'number' && su > 0.6) return true;
    } catch (_) {}
    return false;
  }

  var lastLayerMs = {};
  function onSound(kind, vol) {
    try {
      if (typeof kind !== 'string' || kind === 'baa') return; // real Wikimedia sheep untouched
      if (!inGame() || getSfxScale() <= 0) return;
      var t = nowMs();
      var hk = currentHeld();
      if (kind === 'armour' && targeRaised()) {
        if (t - (lastLayerMs.targe || -1e9) > 150) { lastLayerMs.targe = t; playTargeBlock(); U.layered++; }
      } else if (kind === 'swoosh' || kind === 'swing' || kind === 'hit' || kind === 'thwack') {
        if (hk === 'axe' && (kind === 'hit' || kind === 'thwack')) {
          if (t - (lastLayerMs.axe || -1e9) > 160) { lastLayerMs.axe = t; playAxeChop(vol); U.layered++; }
        } else if (hk === 'bow' && (kind === 'swoosh' || kind === 'swing')) {
          if (t - (lastLayerMs.bow || -1e9) > 200) { lastLayerMs.bow = t; playBowTwang(vol); U.layered++; }
        }
      }
    } catch (e) { ERR('layer', e); }
  }
  U.onSound = onSound;

  function currentPS() {
    var a = g('playSound');
    if (typeof a === 'function') return a;
    return typeof WIN.playSound === 'function' ? WIN.playSound : null;
  }
  function installHook() {
    try {
      var ps = currentPS();
      if (!ps) return false;
      if (ps.__audioHighlands362) { U.wrapped = 1; return true; }
      var wrapped = function (kind, vol, pan, mat) {
        var r = ps.apply(this, arguments);
        try { onSound(kind, vol == null ? 1 : +vol); } catch (_) {}
        return r;
      };
      wrapped.__audioHighlands362 = 1;
      wrapped.__orig = ps;
      try { playSound = wrapped; } catch (_) {}
      try { WIN.playSound = wrapped; } catch (_) {}
      U.wrapped = 1;
      return true;
    } catch (e) { ERR('hook', e); return false; }
  }
  U.installHook = installHook;

  // ============================================================================
  // SCHEDULER: one 400 ms timer, zero rAF, zero listeners
  // ============================================================================
  var mainTimer = null, rehookLeft = 20;
  function tick() {
    U.ticks++;
    try {
      if (rehookLeft > 0) {
        rehookLeft--;
        var ps = currentPS();
        if (!ps || !ps.__audioHighlands362) installHook();
      }
      var P = listenerPos();
      var mv = P ? updateMoving(P) : 0;
      waterfallTick();
      bothyTick();
      auroraTick();
      brochBogTick(mv);
      boatTick();
      heldTick();
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
    } catch (e) { ERR('tick', e); }
  }
  U.tick = tick;

  function stopTimers() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
    var AC = getAC();
    stopWaterfall(AC);
    stopBothy(AC);
  }
  U.stopTimers = stopTimers;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 362, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err, ticks: U.ticks,
      waterfallOn: U.waterfallOn, waterfallDist: U.waterfallDist, waterfallPan: U.waterfallPan, waterfallGain: U.waterfallGain,
      bothyOn: U.bothyOn, bothyDist: U.bothyDist, hearthPops: U.hearthPops,
      auroraSwells: U.auroraSwells, auroraSkips: U.auroraSkips,
      brochWinds: U.brochWinds, bogSteps: U.bogSteps, brochNear: U.brochNear, bogNear: U.bogNear,
      oarDips: U.oarDips, hullCreaks: U.hullCreaks, boatMoving: U.boatMoving,
      claymoreDraws: U.claymoreDraws, axeChops: U.axeChops, targeBlocks: U.targeBlocks, bowTwangs: U.bowTwangs,
      heldKind: U.heldKind, wrapped: U.wrapped, layered: U.layered, underground: isUnderground(), night: isNightNow()
    };
  };

  installHook();
  try {
    mainTimer = WIN.setInterval(tick, 400);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
