
/* GLX audio-wildlife-underwater-363: Highland Weather & Wildlife Soundscape.
   1) Dynamic storm rain-texture shifts (warm light droplet patter -> fuller dual-band driving
      sheet rain, hiss-free) with automatic shelter / cave muffle, plus deep rolling distant
      Highland thunder (38-190 Hz sub-roll + 220-480 Hz valley echo bounce, 14-32 s spacing).
   2) Distant red-deer stag bellows (dusk / dawn / Highland hills) and golden-eagle cries
      (daytime high ridges), sparse, stereo-panned far off, suppressed by Night UFO battles.
   3) Muffled underwater acoustics: plunge whoosh on submersion, warm pressure bed + sparse
      rising bubble blips while submerged, surfacing water-break splash, own surface layers ducked.
   Strictly additive module. Pure procedural WebAudio, zero external fetches, zero rAF,
   zero per-frame allocations, zero dynamic lights, one 400 ms timer, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Respects SET.sfx, SET.music, SET.muted, window.__nightUfo, underground/cave state
   (P.y < -6 / caveK / caveDepth), and window.__c254 (real sheep untouched; playSound never wrapped).
   Coexists with glx-rich-sfx-348, glx-night-ufo-audio, glx-clansman-highland-349,
   glx-weather-danger-audio-350, glx-audio-immersion-351, glx-audio-cinematic-361 and
   glx-audio-highlands-362 (layers gently underneath, never replaces or swallows anything).
   Reads window.__weatherState (type/intensity/sheltered), weather.type, rainCover,
   window.__uw / window.__uwK (eyes in water), getB at eye level, swimming + SEA.
   Off-switches: ?noAudioWildlife363=1 (case-insensitive or bare ?noAudioWildlife363),
                 window.__noAudioWildlife363, localStorage.glen_noaudiowildlife363 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioWildlife363) return;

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
        if (k.toLowerCase() === 'noaudiowildlife363') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiowildlife363') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioWildlife363 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioWildlife363 = {
      on: 0, off: 1, err: null, ver: 363, cap: 12, live: 0, peakLive: 0, dropped: 0,
      timers: 0, listeners: 0, nodes: 0, routedTo: null,
      rainOn: 0, rainTexture: null, thunders: 0, stagCalls: 0, eagleCries: 0,
      plunges: 0, surfaces: 0, bubbles: 0, underwaterOn: 0, submerged: 0, underwaterCue: 0,
      tick: noop, playThunder: noop, playStagCall: noop, playEagleCry: noop,
      playPlunge: noop, playSurface: noop, playBubble: noop, stopTimers: noop,
      status: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioWildlife363 = {
    on: 1, off: 0, err: null, ver: 363, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    rainOn: 0, rainTexture: null, rainIntensity: 0, rainSheltered: 0, rainStarts: 0, rainGain: 0,
    rainLightBand: 0, rainHeavyBand: 0, rainMuffleHz: 0,
    thunders: 0, thunderSkips: 0, nextThunderIn: null, lastThunderPan: 0,
    stagCalls: 0, stagSkips: 0, nextStagIn: null, lastStagPan: 0,
    eagleCries: 0, eagleSkips: 0, nextEagleIn: null, lastEaglePan: 0,
    plunges: 0, surfaces: 0, bubbles: 0, underwaterOn: 0, underwaterStarts: 0,
    submerged: 0, underwaterCue: 0, surfaceDuck: 1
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

  // Lexical game globals (AC, master, P, SET, weather, swimming, SEA, getB, T live in classic script scope)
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
  function inOtherDim() {
    try { var D = g('DIM'); if (D && D.cur) return true; } catch (_) {}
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

  // Sky phase: 'dawn' | 'day' | 'dusk' | 'night' (same mapping as glx-audio-immersion-351)
  function getDayPhase() {
    try {
      var dc = g('dayClock');
      var cyc = g('CYCLE') || 360;
      var nightFlag = g('isNight');
      if (typeof dc === 'number' && isFinite(dc) && cyc > 0) {
        var p = ((dc % cyc) + cyc) % cyc / cyc;
        var ang = p * Math.PI * 2;
        var sh = Math.sin(ang) + 0.2;
        var rising = Math.cos(ang) >= 0;
        if (sh >= -0.18 && sh <= 0.48 && rising) return 'dawn';
        if (sh >= -0.18 && sh <= 0.48 && !rising) return 'dusk';
        if (sh < -0.05) return 'night';
        return 'day';
      }
      if (nightFlag) return 'night';
    } catch (_) {}
    return 'day';
  }
  U.getDayPhase = getDayPhase;

  // ---------------- weather ----------------
  function readWeather() {
    var out = { type: 'clear', intensity: 0, sheltered: false, raw: null };
    try {
      var WS = WIN.__weatherState;
      if (WS && typeof WS === 'object' && typeof WS.type === 'string') {
        out.type = WS.type;
        out.intensity = clamp(WS.intensity == null ? WS.inten : WS.intensity, 0, 1);
        out.sheltered = !!WS.sheltered;
        out.raw = WS.type;
      } else {
        var w = g('weather');
        if (w && typeof w.type === 'string') {
          var t = w.type;
          out.raw = t;
          var WE = g('WEATHER');
          var def = WE && WE[t] ? WE[t] : null;
          if (t === 'light' || t === 'heavy' || t === 'thunder') {
            out.type = t === 'thunder' ? 'storm' : 'rain';
            var base = t === 'light' ? 0.35 : t === 'heavy' ? 0.75 : 0.95;
            if (def && typeof w.dark === 'number' && def.dark > 0) base = clamp(base * (0.4 + 0.6 * Math.min(1, w.dark / def.dark)), 0, 1);
            out.intensity = base;
          } else if (t === 'snow' || t === 'sand' || t === 'sandstorm' || t === 'mist') {
            out.type = t;
          }
        }
        var WA = WIN.__weatherAmb;
        if (out.type === 'clear' && WA && WA.S && typeof WA.S.type === 'string') {
          out.type = WA.S.type;
          out.intensity = clamp(WA.S.inten == null ? WA.S.intensity : WA.S.inten, 0, 1);
        }
      }
      if (!out.sheltered) {
        var cov = g('rainCover');
        if (typeof cov === 'number' && cov > 0.45) out.sheltered = true;
        var WA2 = WIN.__weatherAmb;
        if (WA2 && WA2.S && typeof WA2.S.shel === 'number' && WA2.S.shel > 0.5) out.sheltered = true;
      }
    } catch (e) { ERR('weather', e); }
    return out;
  }
  U.readWeather = readWeather;
  function isRaining(W) { return (W.type === 'rain' || W.type === 'storm') && W.intensity > 0.03; }
  function isStorm(W) { return W.type === 'storm' || W.raw === 'thunder' || ((W.type === 'rain') && W.intensity > 0.85); }
  function isHeavyStorm(W) { return isStorm(W) || (W.type === 'rain' && W.intensity > 0.7); }

  // ---------------- underwater detection ----------------
  function isWaterId(b) {
    var T = g('T');
    if (!T || b == null) return false;
    if (T.WATER != null && b === T.WATER) return true;
    if (T.STILL_WATER != null && b === T.STILL_WATER) return true;
    return false;
  }
  // returns true / false when the eye block is readable, null when unknown
  function eyeInWater() {
    try {
      var getB = g('getB');
      if (typeof getB !== 'function') return null;
      var cam = g('camera');
      if (cam && cam.position && typeof cam.position.x === 'number') {
        return isWaterId(getB(Math.floor(cam.position.x), Math.floor(cam.position.y), Math.floor(cam.position.z)));
      }
      var P = g('P');
      if (!P || typeof P.x !== 'number') return null;
      var eye = g('EYE');
      if (typeof eye !== 'number' || !isFinite(eye)) eye = 1.6;
      return isWaterId(getB(Math.floor(P.x), Math.floor((P.y || 0) + eye), Math.floor(P.z)));
    } catch (_) { return null; }
  }
  function isSubmerged() {
    try {
      if (WIN.swimLava) return false;
      if (WIN.__uw === true || WIN.__uw === 1) return true;
      var eye = eyeInWater();
      if (eye === true) return true;
      if (typeof WIN.__uwK === 'number' && WIN.__uwK > 0.6 && eye !== false) return true;
      if (eye === false) return false;
      var P = g('P');
      var SEA = g('SEA');
      var sw = g('swimming');
      if (sw && P && typeof P.y === 'number' && typeof SEA === 'number' && P.y < SEA - 0.6) return true;
    } catch (_) {}
    return false;
  }
  U.isSubmerged = isSubmerged;

  // ---------------- shared buffers & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36317, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
  function distantPan() {
    var side = Math.random() < 0.5 ? -1 : 1;
    return side * rnd(0.35, 0.85);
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
  // Formant-filtered tone: oscillator -> bandpass(formant) -> envelope
  function schedFormant(AC, v, dest, type, f0, f1, formant, q, t0, dur, peak, atk) {
    var o = AC.createOscillator();
    o.type = type || 'sawtooth';
    o.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + Math.max(0.01, dur));
    var bp = AC.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = formant;
    bp.Q.value = q || 3;
    var gn = AC.createGain();
    var a = Math.min(atk || 0.08, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.setTargetAtTime(Math.max(0.0002, peak * 0.7), t0 + a, dur * 0.35);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(bp);
    bp.connect(gn);
    gn.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
    v.nodes.push(o, bp, gn);
    return o;
  }

  // ============================================================================
  // SYSTEM 1A: DYNAMIC STORM RAIN-TEXTURE BED
  // ============================================================================
  var rainBed = null; // { v, AC, gain, muffle, lightG, heavyLoG, heavyHiG, srcs }

  function stopRain(AC) {
    if (!rainBed) { U.rainOn = 0; U.rainGain = 0; return; }
    var b = rainBed;
    rainBed = null;
    U.rainOn = 0;
    U.rainGain = 0;
    try {
      var t = (AC && AC.currentTime) || 0;
      if (AC) b.gain.gain.setTargetAtTime(0.0001, t, 0.4);
      WIN.setTimeout(function () {
        for (var i = 0; i < b.srcs.length; i++) { try { b.srcs[i].stop(); } catch (_) {} }
        release(b.v);
      }, AC ? 1600 : 0);
    } catch (_) { release(b.v); }
  }

  function startRain(AC) {
    if (rainBed) return true;
    var v = allocVoice(AC, 0, true);
    if (!v) return false;
    try {
      var bus = getBus(AC);
      var muffle = AC.createBiquadFilter();
      muffle.type = 'lowpass';
      muffle.frequency.value = 5200;
      muffle.Q.value = 0.6;
      muffle.connect(bus);
      var gain = AC.createGain();
      gain.gain.value = 0.0001;
      gain.connect(muffle);
      v.nodes.push(muffle, gain);
      var buf = getPink(AC);
      var srcs = [];

      // Light rain: smooth warm droplet patter, 1.1-2.9 kHz band, gently amplitude-rippled
      var s1 = AC.createBufferSource(); s1.buffer = buf; s1.loop = true;
      var hp1 = AC.createBiquadFilter(); hp1.type = 'highpass'; hp1.frequency.value = 1100; hp1.Q.value = 0.6;
      var lp1 = AC.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 2900; lp1.Q.value = 0.6;
      var lightG = AC.createGain(); lightG.gain.value = 0.0001;
      s1.connect(hp1); hp1.connect(lp1); lp1.connect(lightG); lightG.connect(gain);
      var rip = AC.createOscillator(); rip.type = 'sine'; rip.frequency.value = 5.3;
      var ripG = AC.createGain(); ripG.gain.value = 0.18;
      rip.connect(ripG); ripG.connect(lightG.gain);
      s1.start(0, Math.random()); rip.start(0);
      srcs.push(s1, rip);
      v.nodes.push(s1, hp1, lp1, lightG, rip, ripG);

      // Heavy squall body: full low-mid sheet 380-1300 Hz
      var s2 = AC.createBufferSource(); s2.buffer = buf; s2.loop = true;
      var hp2 = AC.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 380; hp2.Q.value = 0.6;
      var lp2 = AC.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1300; lp2.Q.value = 0.6;
      var heavyLoG = AC.createGain(); heavyLoG.gain.value = 0.0001;
      s2.connect(hp2); hp2.connect(lp2); lp2.connect(heavyLoG); heavyLoG.connect(gain);
      var swell = AC.createOscillator(); swell.type = 'sine'; swell.frequency.value = 0.17;
      var swellG = AC.createGain(); swellG.gain.value = 0.22;
      swell.connect(swellG); swellG.connect(heavyLoG.gain);
      s2.start(0, Math.random() * 1.5); swell.start(0);
      srcs.push(s2, swell);
      v.nodes.push(s2, hp2, lp2, heavyLoG, swell, swellG);

      // Heavy squall top: driving 1.6-4.2 kHz sheet, rolled off well below hiss
      var s3 = AC.createBufferSource(); s3.buffer = buf; s3.loop = true;
      var hp3 = AC.createBiquadFilter(); hp3.type = 'highpass'; hp3.frequency.value = 1600; hp3.Q.value = 0.6;
      var lp3 = AC.createBiquadFilter(); lp3.type = 'lowpass'; lp3.frequency.value = 4200; lp3.Q.value = 0.6;
      var heavyHiG = AC.createGain(); heavyHiG.gain.value = 0.0001;
      s3.connect(hp3); hp3.connect(lp3); lp3.connect(heavyHiG); heavyHiG.connect(gain);
      s3.start(0, Math.random() * 2.0);
      srcs.push(s3);
      v.nodes.push(s3, hp3, lp3, heavyHiG);

      rainBed = { v: v, AC: AC, gain: gain, muffle: muffle, lightG: lightG, heavyLoG: heavyLoG, heavyHiG: heavyHiG, srcs: srcs };
      U.rainOn = 1;
      U.rainStarts++;
      return true;
    } catch (e) { ERR('rainStart', e); release(v); rainBed = null; return false; }
  }

  function rainTick() {
    var AC = getAC();
    var W = readWeather();
    var sub = isSubmerged();
    var scale = getBedScale();
    U.rainIntensity = W.intensity;
    var want = !!AC && AC.state !== 'suspended' && inGame() && isRaining(W) && !sub && !inOtherDim() && scale > 0;
    if (!want) { stopRain(AC); U.rainTexture = null; return; }
    if (!startRain(AC)) return;
    var b = rainBed;
    var under = isUnderground();
    var sheltered = !!W.sheltered || under;
    U.rainSheltered = sheltered ? 1 : 0;
    var inten = W.intensity;
    // texture crossfade: 0 = warm light patter, 1 = full driving sheet
    var heavyK = clamp((inten - 0.3) / 0.5, 0, 1);
    if (W.type === 'storm') heavyK = Math.max(heavyK, 0.75);
    var lightAmt = (1 - heavyK) * 0.9 + 0.1;
    var heavyAmt = heavyK;
    setParam(b.lightG.gain, lightAmt, AC, 0.6);
    setParam(b.heavyLoG.gain, heavyAmt * 1.15, AC, 0.8);
    setParam(b.heavyHiG.gain, heavyAmt * 0.55, AC, 0.8);
    U.rainLightBand = Math.round(lightAmt * 100) / 100;
    U.rainHeavyBand = Math.round(heavyAmt * 100) / 100;
    U.rainTexture = heavyK < 0.35 ? 'light' : heavyK < 0.75 ? 'steady' : 'heavy';
    if (sheltered) U.rainTexture = U.rainTexture + '-sheltered';
    var muffleHz = under ? 700 : sheltered ? 1100 : 5200;
    setParam(b.muffle.frequency, muffleHz, AC, 0.35);
    U.rainMuffleHz = muffleHz;
    var lvl = scale * (0.05 + 0.075 * inten) * (sheltered ? (under ? 0.4 : 0.55) : 1);
    setParam(b.gain.gain, Math.max(0.0001, lvl), AC, 0.5);
    U.rainGain = Math.round(lvl * 1000) / 1000;
  }

  // ============================================================================
  // SYSTEM 1B: DEEP ROLLING DISTANT HIGHLAND THUNDER
  // ============================================================================
  function playThunder(opts) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var o = opts || {};
    var dur = rnd(5.5, 8.5);
    var v = allocVoice(AC, dur + 1.2);
    if (!v) return false;
    try {
      var pan = typeof o.pan === 'number' ? o.pan : distantPan();
      U.lastThunderPan = Math.round(pan * 100) / 100;
      var dest = makePanner(AC, pan, getBus(AC));
      if (dest !== getBus(AC)) v.nodes.push(dest);
      var t0 = (AC.currentTime || 0) + 0.01;
      var shel = o.sheltered ? 0.6 : 1;
      // ~-17 dB distant: sits under glx-weather-danger-audio-350 rather than doubling it
      var pk = 0.14 * s * shel * clamp(o.gain == null ? 1 : o.gain, 0.2, 1.5);
      var stages = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (var i = 0; i < stages; i++) {
        var ts = t0 + i * rnd(0.9, 1.7);
        var sd = rnd(2.2, 3.6);
        var amp = pk * (i === 0 ? 1 : rnd(0.55, 0.9));
        // modulated sub-roll 38-190 Hz
        schedNoise(AC, v, dest, 'lowpass', rnd(150, 190), rnd(60, 90), 0.8, ts, sd, amp, sd * 0.3);
        schedTone(AC, v, dest, 'sine', rnd(52, 64), rnd(38, 44), ts, sd * 0.9, amp * 0.55, sd * 0.25);
        // slow amplitude modulation of the roll
        schedNoise(AC, v, dest, 'bandpass', rnd(90, 130), rnd(55, 75), 1.4, ts + 0.3, sd * 0.8, amp * 0.35, sd * 0.35);
      }
      // soft valley echo bounces 220-480 Hz, delayed and quieter
      var bounces = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (var k = 0; k < bounces; k++) {
        var tb = t0 + rnd(1.2, 2.4) + k * rnd(1.3, 2.1);
        schedNoise(AC, v, dest, 'bandpass', rnd(380, 480), rnd(220, 300), 1.1, tb, rnd(1.6, 2.6), pk * 0.28 / (k + 1), 0.5);
      }
      U.thunders++;
      return true;
    } catch (e) { ERR('thunder', e); release(v); return false; }
  }
  U.playThunder = playThunder;

  var nextThunderAt = 0;
  function thunderTick(W) {
    var t = nowMs();
    var sub = isSubmerged();
    var ok = inGame() && isStorm(W) && !sub && !isUnderground() && !inOtherDim() && getSfxScale() > 0;
    if (!ok) { U.nextThunderIn = null; return; }
    if (nextThunderAt === 0) { nextThunderAt = t + rnd(5000, 12000); }
    U.nextThunderIn = Math.max(0, Math.round((nextThunderAt - t) / 100) / 10);
    if (t >= nextThunderAt) {
      if (playThunder({ sheltered: !!W.sheltered })) nextThunderAt = t + rnd(14000, 32000);
      else { U.thunderSkips++; nextThunderAt = t + 3000; }
    }
  }

  // ============================================================================
  // SYSTEM 2: DISTANT RED-DEER STAG BELLOWS & GOLDEN-EAGLE CRIES
  // ============================================================================
  function playStagCall(opts) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var o = opts || {};
    var dur = rnd(1.9, 2.6);
    var v = allocVoice(AC, dur + 1.6);
    if (!v) return false;
    try {
      var pan = typeof o.pan === 'number' ? o.pan : distantPan();
      U.lastStagPan = Math.round(pan * 100) / 100;
      var bus = getBus(AC);
      var dist = AC.createBiquadFilter();
      dist.type = 'lowpass';
      dist.frequency.value = 1800; // air absorption over distance
      dist.Q.value = 0.6;
      dist.connect(bus);
      v.nodes.push(dist);
      var dest = makePanner(AC, pan, dist);
      if (dest !== dist) v.nodes.push(dest);
      var t0 = (AC.currentTime || 0) + 0.01;
      // ~-20 dB
      var pk = 0.1 * s * clamp(o.gain == null ? 1 : o.gain, 0.2, 1.5);
      var f0 = rnd(130, 140), f1 = rnd(92, 99);
      // warm resonant vocal formants F1 = 320 Hz, F2 = 780 Hz
      schedFormant(AC, v, dest, 'sawtooth', f0, f1, 320, 3.2, t0, dur, pk, 0.22);
      schedFormant(AC, v, dest, 'sawtooth', f0, f1, 780, 4.0, t0 + 0.03, dur * 0.92, pk * 0.45, 0.25);
      // chest fundamental
      schedTone(AC, v, dest, 'sine', f0, f1, t0, dur, pk * 0.5, 0.2);
      // gentle breath rasp
      schedNoise(AC, v, dest, 'bandpass', 900, 600, 1.2, t0 + 0.05, dur * 0.9, pk * 0.16, 0.3);
      // soft glen echo tail
      schedFormant(AC, v, dest, 'sawtooth', f0 * 0.98, f1 * 0.98, 320, 2.6, t0 + dur * 0.55 + 0.35, dur * 0.8, pk * 0.22, 0.3);
      schedFormant(AC, v, dest, 'sawtooth', f0 * 0.96, f1 * 0.96, 320, 2.2, t0 + dur * 0.55 + 0.95, dur * 0.7, pk * 0.09, 0.35);
      U.stagCalls++;
      return true;
    } catch (e) { ERR('stag', e); release(v); return false; }
  }
  U.playStagCall = playStagCall;

  function playEagleCry(opts) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var o = opts || {};
    var v = allocVoice(AC, 2.4);
    if (!v) return false;
    try {
      var pan = typeof o.pan === 'number' ? o.pan : distantPan();
      U.lastEaglePan = Math.round(pan * 100) / 100;
      var bus = getBus(AC);
      var dist = AC.createBiquadFilter();
      dist.type = 'lowpass';
      dist.frequency.value = 4200; // subtle air-distance roll-off, never shrill
      dist.Q.value = 0.6;
      dist.connect(bus);
      v.nodes.push(dist);
      var dest = makePanner(AC, pan, dist);
      if (dest !== dist) v.nodes.push(dest);
      var t0 = (AC.currentTime || 0) + 0.01;
      var pk = 0.055 * s * clamp(o.gain == null ? 1 : o.gain, 0.2, 1.5);
      // two-syllable descending whistle-cry 3.4 kHz -> 2.1 kHz
      var syl = [0, rnd(0.42, 0.55)];
      for (var i = 0; i < 2; i++) {
        var ts = t0 + syl[i];
        var d = rnd(0.3, 0.38);
        var a0 = i === 0 ? 3400 : 3250, a1 = i === 0 ? 2300 : 2100;
        schedTone(AC, v, dest, 'sine', a0, a1, ts, d, pk * (i === 0 ? 1 : 0.85), 0.035);
        schedTone(AC, v, dest, 'triangle', a0 * 1.002, a1 * 0.998, ts, d, pk * 0.12, 0.04);
        // faint second harmonic for body
        schedTone(AC, v, dest, 'sine', a0 * 1.5, a1 * 1.5, ts, d * 0.8, pk * 0.06, 0.04);
      }
      // soft mountain reflection
      schedTone(AC, v, dest, 'sine', 3200, 2150, t0 + syl[1] + 0.55, 0.34, pk * 0.2, 0.06);
      U.eagleCries++;
      return true;
    } catch (e) { ERR('eagle', e); release(v); return false; }
  }
  U.playEagleCry = playEagleCry;

  var nextStagAt = 0, nextEagleAt = 0;
  function wildlifeTick(W) {
    var t = nowMs();
    var P = g('P');
    var py = P && typeof P.y === 'number' ? P.y : 0;
    var phase = getDayPhase();
    var base = inGame() && !isSubmerged() && !isUnderground() && !inOtherDim() && !isUfoBattleActive() && !isHeavyStorm(W) && getSfxScale() > 0;
    var hills = py > 6;

    // Stag: dusk / dawn, or Highland hills
    var stagOk = base && (phase === 'dusk' || phase === 'dawn' || hills);
    if (!stagOk) { U.nextStagIn = null; }
    else {
      if (nextStagAt === 0) nextStagAt = t + rnd(6000, 16000);
      U.nextStagIn = Math.max(0, Math.round((nextStagAt - t) / 100) / 10);
      if (t >= nextStagAt) {
        if (playStagCall()) nextStagAt = t + rnd(22000, 48000);
        else { U.stagSkips++; nextStagAt = t + 3000; }
      }
    }

    // Eagle: daytime / high ridges (P.y > 6) or open hills
    var eagleOk = base && (phase === 'day' || phase === 'dawn') && (hills || !W.sheltered);
    if (!eagleOk) { U.nextEagleIn = null; }
    else {
      if (nextEagleAt === 0) nextEagleAt = t + rnd(5000, 14000);
      U.nextEagleIn = Math.max(0, Math.round((nextEagleAt - t) / 100) / 10);
      if (t >= nextEagleAt) {
        if (playEagleCry()) nextEagleAt = t + rnd(20000, 44000);
        else { U.eagleSkips++; nextEagleAt = t + 3000; }
      }
    }
  }

  // ============================================================================
  // SYSTEM 3: MUFFLED UNDERWATER ACOUSTICS
  // ============================================================================
  var uwBed = null; // { v, AC, gain, srcs }
  var wasSub = false, nextBubbleAt = 0;

  function playPlunge() {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 1.1);
    if (!v) return false;
    try {
      var dest = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.005;
      var pk = 0.16 * s;
      // water plunge: bright splash collapsing into a low whoosh
      schedNoise(AC, v, dest, 'bandpass', 2600, 500, 0.8, t0, 0.45, pk, 0.004);
      schedNoise(AC, v, dest, 'lowpass', 900, 220, 0.7, t0 + 0.03, 0.6, pk * 0.8, 0.02);
      schedTone(AC, v, dest, 'sine', 180, 70, t0, 0.35, pk * 0.5, 0.005);
      // bubble-burst cluster
      for (var i = 0; i < 4; i++) {
        var tb = t0 + 0.08 + i * rnd(0.05, 0.11);
        var f = rnd(260, 420);
        schedTone(AC, v, dest, 'sine', f, f * rnd(1.8, 2.4), tb, rnd(0.06, 0.1), pk * 0.28, 0.004);
      }
      U.plunges++;
      return true;
    } catch (e) { ERR('plunge', e); release(v); return false; }
  }
  U.playPlunge = playPlunge;

  function playSurface() {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var v = allocVoice(AC, 0.9);
    if (!v) return false;
    try {
      var dest = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.005;
      var pk = 0.14 * s;
      // surfacing water-break splash + breathy gasp
      schedNoise(AC, v, dest, 'bandpass', 700, 2800, 0.7, t0, 0.32, pk, 0.003);
      schedNoise(AC, v, dest, 'highpass', 1800, 3200, 0.6, t0 + 0.02, 0.22, pk * 0.35, 0.004);
      schedNoise(AC, v, dest, 'bandpass', 1100, 700, 1.6, t0 + 0.12, 0.42, pk * 0.3, 0.08);
      schedTone(AC, v, dest, 'sine', 300, 520, t0 + 0.04, 0.09, pk * 0.18, 0.004);
      U.surfaces++;
      return true;
    } catch (e) { ERR('surface', e); release(v); return false; }
  }
  U.playSurface = playSurface;

  function playBubble(opts) {
    var AC = getAC();
    if (!AC || AC.state === 'suspended') return false;
    var s = getSfxScale();
    if (s <= 0) return false;
    var o = opts || {};
    var v = allocVoice(AC, 0.25);
    if (!v) return false;
    try {
      var dest = makePanner(AC, typeof o.pan === 'number' ? o.pan : rnd(-0.5, 0.5), getBus(AC));
      if (dest !== getBus(AC)) v.nodes.push(dest);
      var t0 = (AC.currentTime || 0) + 0.005;
      var f = rnd(240, 360);
      var pk = 0.05 * s * clamp(o.gain == null ? 1 : o.gain, 0.2, 1.5);
      schedTone(AC, v, dest, 'sine', f, rnd(560, 680), t0, rnd(0.07, 0.13), pk, 0.006);
      U.bubbles++;
      return true;
    } catch (e) { ERR('bubble', e); release(v); return false; }
  }
  U.playBubble = playBubble;

  function stopUw(AC) {
    if (!uwBed) { U.underwaterOn = 0; return; }
    var b = uwBed;
    uwBed = null;
    U.underwaterOn = 0;
    try {
      var t = (AC && AC.currentTime) || 0;
      if (AC) b.gain.gain.setTargetAtTime(0.0001, t, 0.08);
      WIN.setTimeout(function () {
        for (var i = 0; i < b.srcs.length; i++) { try { b.srcs[i].stop(); } catch (_) {} }
        release(b.v);
      }, AC ? 400 : 0);
    } catch (_) { release(b.v); }
  }

  function startUw(AC) {
    if (uwBed) return true;
    var v = allocVoice(AC, 0, true);
    if (!v) return false;
    try {
      var bus = getBus(AC);
      var gain = AC.createGain();
      gain.gain.value = 0.0001;
      gain.connect(bus);
      v.nodes.push(gain);
      var buf = getPink(AC);
      var srcs = [];
      // warm deep pressure bed: 55-180 Hz low-passed liquid current
      var s1 = AC.createBufferSource(); s1.buffer = buf; s1.loop = true;
      var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 55; hp.Q.value = 0.6;
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180; lp.Q.value = 0.8;
      s1.connect(hp); hp.connect(lp); lp.connect(gain);
      var lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.11;
      var lfoG = AC.createGain(); lfoG.gain.value = 0.25;
      lfo.connect(lfoG); lfoG.connect(gain.gain);
      s1.start(0, Math.random()); lfo.start(0);
      srcs.push(s1, lfo);
      v.nodes.push(s1, hp, lp, lfo, lfoG);
      uwBed = { v: v, AC: AC, gain: gain, srcs: srcs };
      U.underwaterOn = 1;
      U.underwaterStarts++;
      return true;
    } catch (e) { ERR('uwStart', e); release(v); uwBed = null; return false; }
  }

  function underwaterTick() {
    var AC = getAC();
    var sub = isSubmerged();
    var active = inGame() && getSfxScale() > 0;
    U.submerged = sub ? 1 : 0;
    U.underwaterCue = sub ? 1 : 0; // clean cue for other packs; master is never touched
    U.surfaceDuck = sub ? 0 : 1;
    if (sub && !wasSub && active && AC) playPlunge();
    if (!sub && wasSub && active && AC) playSurface();
    wasSub = sub;
    if (!sub || !active || !AC || AC.state === 'suspended') { stopUw(AC); return; }
    if (!startUw(AC)) return;
    var depthK = 1;
    try {
      var P = g('P'), SEA = g('SEA');
      if (P && typeof P.y === 'number' && typeof SEA === 'number') depthK = clamp(1 + (SEA - P.y) * 0.03, 1, 1.5);
    } catch (_) {}
    setParam(uwBed.gain.gain, 0.16 * getBedScale() * depthK, AC, 0.25);
    var t = nowMs();
    if (nextBubbleAt === 0) nextBubbleAt = t + rnd(1200, 2600);
    if (t >= nextBubbleAt) {
      playBubble();
      nextBubbleAt = t + rnd(1800, 4200);
    }
  }

  // ============================================================================
  // SCHEDULER: one 400 ms timer, zero rAF, zero listeners
  // ============================================================================
  var mainTimer = null;
  function tick() {
    U.ticks++;
    try {
      var W = readWeather();
      underwaterTick();
      rainTick();
      thunderTick(W);
      wildlifeTick(W);
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
    } catch (e) { ERR('tick', e); }
  }
  U.tick = tick;

  function stopTimers() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
    var AC = getAC();
    stopRain(AC);
    stopUw(AC);
  }
  U.stopTimers = stopTimers;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    var W = readWeather();
    return {
      on: U.on, off: U.off, ver: 363, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err, ticks: U.ticks,
      rainOn: U.rainOn, rainTexture: U.rainTexture, rainIntensity: U.rainIntensity, rainSheltered: U.rainSheltered,
      rainLightBand: U.rainLightBand, rainHeavyBand: U.rainHeavyBand, rainMuffleHz: U.rainMuffleHz, rainGain: U.rainGain,
      thunders: U.thunders, nextThunderIn: U.nextThunderIn, lastThunderPan: U.lastThunderPan,
      stagCalls: U.stagCalls, nextStagIn: U.nextStagIn, eagleCries: U.eagleCries, nextEagleIn: U.nextEagleIn,
      plunges: U.plunges, surfaces: U.surfaces, bubbles: U.bubbles, underwaterOn: U.underwaterOn,
      submerged: U.submerged, underwaterCue: U.underwaterCue, surfaceDuck: U.surfaceDuck,
      weather: W.type, phase: getDayPhase(), underground: isUnderground(), ufo: isUfoBattleActive()
    };
  };

  try {
    mainTimer = WIN.setInterval(tick, 400);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
