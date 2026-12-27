
/* GLX audio-immersion-351: Living Underground Caverns, Dawn/Dusk Highland Wildlife,
   3D Spatial Crackling Hearths/Torches, and Tactile Material-Aware Gameplay Foley.
   Strictly additive module. Pure procedural WebAudio, zero external fetches, zero rAF,
   zero per-frame allocations, zero dynamic lights, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Respects SET.sfx, SET.music, SET.muted, window.__nightUfo.isActive(), and window.__c254 (real sheep).
   Off-switches: ?noAudioImmersion351=1 (case-insensitive or bare ?noAudioImmersion351),
                 window.__noAudioImmersion351, localStorage.glen_noaudioimmersion351 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioImmersion351) return;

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
        if (k.toLowerCase() === 'noaudioimmersion351') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudioimmersion351') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioImmersion351 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioImmersion351 = {
      on: 0, off: 1, err: null, ver: 351, cap: 12, live: 0, peakLive: 0, dropped: 0,
      drips: 0, breaths: 0, creaks: 0, cavernTails: 0,
      dawnBirds: 0, duskOwls: 0, twilightTicks: 0, hearthCrackles: 0,
      blockFoley: 0, combatFoley: 0, craftFoley: 0, fanfares: 0,
      wrapped: 0, passed: 0, fallback: 0, ufoSkips: 0, timers: 0, routedTo: null,
      playCaveDrip: noop, playCavernBreath: noop, playMineCreak: noop, playCavernTail: noop,
      playDawnBird: noop, playDuskOwl: noop, playTwilightPulse: noop, playHearthCrackle: noop,
      playBlockFoley: noop, playCombatFoley: noop, playCraftFoley: noop, playDiscoveryFanfare: noop,
      scanHearths: function () { return null; }, ambientTick: noop,
      isUnderground: function () { return false; }, getDayPhase: function () { return 'day'; },
      stopTimers: noop, status: function () { return { on: 0, off: 1, timers: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioImmersion351 = {
    on: 1, off: 0, err: null, ver: 351, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    drips: 0, breaths: 0, creaks: 0, cavernTails: 0,
    dawnBirds: 0, duskOwls: 0, twilightTicks: 0, hearthCrackles: 0,
    blockFoley: 0, combatFoley: 0, craftFoley: 0, fanfares: 0,
    wrapped: 0, passed: 0, fallback: 0, ufoSkips: 0, timers: 0, routedTo: null,
    nearestFire: null, byKind: {}, byMat: {}
  };

  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, lo, hi) {
    v = +v;
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : v > hi ? hi : v;
  }
  function rnd(a, b) {
    return a + Math.random() * (b - a);
  }

  // Lexical game globals (let AC / let master / let P / let SET live in classic script scope)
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
    if (SET && SET.muted) return true;
    return false;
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
  function inGame() {
    if (g('paused') || g('dead') || g('started') === false) return false;
    return true;
  }
  function isUfoBattleActive() {
    try {
      if (WIN.__nightUfo && typeof WIN.__nightUfo.isActive === 'function' && WIN.__nightUfo.isActive()) return true;
    } catch (_) {}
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
    } catch (_) {}
    return false;
  }
  U.isUnderground = isUnderground;

  // Determine sky phase: 'dawn' | 'day' | 'dusk' | 'night'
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

  // ---------------- shared buffers & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var live = [];

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.4);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 61803, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    pinkBuf = b;
    resAC = AC;
    return b;
  }

  // Protective chain: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master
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

      if (comp) {
        hpf.connect(comp);
        comp.connect(lpf);
      } else {
        hpf.connect(lpf);
      }
      lpf.connect(out);
      out.connect(dest);

      busAC = AC;
      busIn = hpf;
      busOut = out;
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

  // ---------------- voice manager (strict cap <= 12) ----------------
  function prune(now) {
    for (var i = live.length - 1; i >= 0; i--) {
      if (live[i].end <= now) {
        release(live[i]);
      }
    }
    U.live = live.length;
  }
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
  function allocVoice(AC, dur) {
    var now = AC.currentTime || 0;
    prune(now);
    if (live.length >= CAP) {
      U.dropped++;
      return null;
    }
    var v = { end: now + Math.max(0.08, dur) + 0.06, nodes: [] };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    try {
      WIN.setTimeout(function () { release(v); }, Math.max(60, (v.end - now) * 1000 + 80));
    } catch (_) {}
    return v;
  }

  // Schedule a clean tone with zero-click envelope
  function schedTone(AC, v, dest, type, f0, f1, t0, dur, peak, atk) {
    var o = AC.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1 && f1 !== f0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + Math.max(0.01, dur));
    }
    var gn = AC.createGain();
    var a = Math.min(atk || 0.008, dur * 0.4);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    o.connect(gn);
    gn.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
    v.nodes.push(o, gn);
    return o;
  }

  // Schedule a filtered pink-noise burst (zero raw harsh white-noise hiss)
  function schedPink(AC, v, dest, filterType, f0, f1, q, t0, dur, peak, atk) {
    var src = AC.createBufferSource();
    src.buffer = getPink(AC);
    src.loop = true;
    var flt = AC.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 && f1 !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + Math.max(0.01, dur));
    }
    flt.Q.value = q || 1.2;
    var gn = AC.createGain();
    var a = Math.min(atk || 0.006, dur * 0.35);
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
  // PILLAR 1: LIVING UNDERGROUND & CAVERN WORLD
  // ============================================================================

  // 1A. 3D Echoing Stone Water Drips (650 -> 1450 Hz bubble plop + 2-3 decaying stone echoes)
  function playCaveDrip(panOverride, volOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 0.95);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : rnd(-0.82, 0.82);
      var level = clamp((volOverride != null ? +volOverride : rnd(0.28, 0.48)) * sfx, 0.01, 0.65);

      var baseF0 = rnd(640, 820);
      var baseF1 = baseF0 * rnd(1.85, 2.25);
      var echoes = [
        { dt: 0, gain: 1.0, lp: 4200, pan: pan },
        { dt: rnd(0.12, 0.16), gain: 0.42, lp: 2400, pan: clamp(pan * 0.45 - 0.18, -0.85, 0.85) },
        { dt: rnd(0.26, 0.33), gain: 0.20, lp: 1550, pan: clamp(-pan * 0.35 + 0.12, -0.85, 0.85) },
        { dt: rnd(0.41, 0.50), gain: 0.09, lp: 1050, pan: clamp(pan * 0.2, -0.85, 0.85) }
      ];

      for (var i = 0; i < echoes.length; i++) {
        var ec = echoes[i];
        var t0 = now + ec.dt;
        var lpf = AC.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = ec.lp;
        lpf.Q.value = 0.8;
        var pn = makePanner(AC, ec.pan, bus);
        lpf.connect(pn);
        v.nodes.push(lpf);
        if (pn !== bus) v.nodes.push(pn);

        schedTone(AC, v, lpf, 'sine', baseF0, Math.min(2400, baseF1), t0, 0.068, level * 0.44 * ec.gain, 0.003);
        if (i === 0) {
          schedTone(AC, v, lpf, 'sine', baseF1 * 0.92, baseF1 * 1.15, t0 + 0.015, 0.055, level * 0.16, 0.004);
        }
      }
      U.drips++;
      return true;
    } catch (e) {
      ERR('drip', e);
      release(v);
      return false;
    }
  }
  U.playCaveDrip = playCaveDrip;

  // 1B. Deep Cavern Air Resonance (48-115 Hz warm sub-cavern breath, ~-26 dB, zero hiss)
  function playCavernBreath(volOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var dur = rnd(3.6, 5.2);
    var v = allocVoice(AC, dur + 0.2);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var level = clamp((volOverride != null ? +volOverride : 0.055) * sfx, 0.005, 0.12);
      var pan = rnd(-0.35, 0.35);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);

      var fStart = rnd(54, 78);
      var fEnd = rnd(82, 112);
      schedPink(AC, v, pn, 'bandpass', fStart, fEnd, 3.2, now, dur, level * 0.95, dur * 0.38);
      schedTone(AC, v, pn, 'sine', rnd(48, 62), rnd(52, 68), now, dur, level * 0.32, dur * 0.42);
      U.breaths++;
      return true;
    } catch (e) {
      ERR('breath', e);
      release(v);
      return false;
    }
  }
  U.playCavernBreath = playCavernBreath;

  // 1C. Distant Mine Timber Creaks & Stone Settling (18-38s, quiet, panned to one side)
  function playMineCreak(modeOverride, panOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var isStone = modeOverride === 'stone' || (modeOverride !== 'timber' && Math.random() < 0.48);
    var dur = isStone ? 0.85 : 1.45;
    var v = allocVoice(AC, dur + 0.15);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var side = Math.random() < 0.5 ? -1 : 1;
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : side * rnd(0.45, 0.85);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      var level = 0.14 * sfx;

      if (isStone) {
        var taps = 3 + Math.floor(Math.random() * 3);
        for (var i = 0; i < taps; i++) {
          var t0 = now + i * rnd(0.065, 0.14);
          var f = rnd(1250, 2600);
          schedPink(AC, v, pn, 'bandpass', f, f * 0.72, 4.5, t0, rnd(0.035, 0.065), level * (0.72 - i * 0.11), 0.004);
        }
        schedPink(AC, v, pn, 'lowpass', 240, 130, 0.9, now + 0.02, 0.36, level * 0.45, 0.03);
      } else {
        var o = AC.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(rnd(108, 128), now);
        o.frequency.linearRampToValueAtTime(rnd(78, 92), now + dur);

        var lfo = AC.createOscillator();
        var lg = AC.createGain();
        lfo.frequency.value = rnd(12, 18);
        lg.gain.value = 6.5;
        lfo.connect(lg);
        lg.connect(o.frequency);

        var bp = AC.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = rnd(290, 410);
        bp.Q.value = 5.5;

        var gn = AC.createGain();
        gn.gain.setValueAtTime(0.0001, now);
        gn.gain.linearRampToValueAtTime(level * 0.65, now + 0.25);
        gn.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        o.connect(bp);
        bp.connect(gn);
        gn.connect(pn);
        o.start(now);
        lfo.start(now);
        o.stop(now + dur + 0.05);
        lfo.stop(now + dur + 0.05);
        v.nodes.push(o, lfo, lg, bp, gn);
      }
      U.creaks++;
      return true;
    } catch (e) {
      ERR('creak', e);
      release(v);
      return false;
    }
  }
  U.playMineCreak = playMineCreak;

  // 1D. Cavern Acoustic Tail on Underground Actions (subtle dark-warm slapback echo)
  function playCavernTail(mat, vol, pan) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 0.58);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var basePan = clamp(pan || 0, -0.8, 0.8);
      var level = clamp((vol != null ? +vol : 0.7) * 0.16 * sfx, 0.01, 0.28);
      var isBright = mat === 'metal' || mat === 'ore' || mat === 'glass';
      var taps = [
        { dt: 0.085, lp: isBright ? 2100 : 1450, gain: 0.85, pan: clamp(basePan - 0.35, -0.85, 0.85) },
        { dt: 0.185, lp: isBright ? 1400 : 1020, gain: 0.48, pan: clamp(basePan + 0.38, -0.85, 0.85) },
        { dt: 0.315, lp: 780, gain: 0.22, pan: clamp(-basePan * 0.4, -0.85, 0.85) }
      ];
      for (var i = 0; i < taps.length; i++) {
        var tp = taps[i];
        var pn = makePanner(AC, tp.pan, bus);
        if (pn !== bus) v.nodes.push(pn);
        schedPink(AC, v, pn, 'bandpass', tp.lp * 0.7, tp.lp * 0.45, 1.4, now + tp.dt, 0.14, level * tp.gain, 0.012);
        if (isBright && i < 2) {
          schedTone(AC, v, pn, 'sine', rnd(920, 1280), rnd(860, 1180), now + tp.dt, 0.12, level * 0.22 * tp.gain, 0.008);
        }
      }
      U.cavernTails++;
      return true;
    } catch (e) {
      ERR('tail', e);
      release(v);
      return false;
    }
  }
  U.playCavernTail = playCavernTail;

  // ============================================================================
  // PILLAR 2: DYNAMIC DAWN / DUSK WILDLIFE & 3D CRACKLING HEARTHS / TORCHES
  // ============================================================================

  // 2A. Dawn Songbird Trills (melodic Highland two/three-note FM/harmonic phrases)
  function playDawnBird(panOverride, volOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    if (isUfoBattleActive()) { U.ufoSkips++; return false; }
    var v = allocVoice(AC, 1.15);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : rnd(-0.85, 0.85);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      var level = clamp((volOverride != null ? +volOverride : rnd(0.11, 0.18)) * sfx, 0.01, 0.28);

      var motif = Math.floor(Math.random() * 3);
      var notes;
      if (motif === 0) {
        var r0 = rnd(2150, 2550);
        notes = [
          { dt: 0, dur: 0.13, f0: r0, f1: r0 * 1.18, g: 0.9 },
          { dt: 0.16, dur: 0.17, f0: r0 * 1.24, f1: r0 * 1.06, g: 1.0 },
          { dt: 0.37, dur: 0.12, f0: r0 * 1.12, f1: r0 * 0.96, g: 0.65 }
        ];
      } else if (motif === 1) {
        var r1 = rnd(2600, 3150);
        notes = [
          { dt: 0, dur: 0.09, f0: r1, f1: r1 * 0.88, g: 0.85 },
          { dt: 0.11, dur: 0.09, f0: r1 * 1.08, f1: r1 * 0.94, g: 0.95 },
          { dt: 0.22, dur: 0.15, f0: r1 * 0.92, f1: r1 * 1.16, g: 0.8 }
        ];
      } else {
        var r2 = rnd(1750, 2050);
        notes = [
          { dt: 0, dur: 0.26, f0: r2, f1: r2 * 1.22, g: 0.9 },
          { dt: 0.34, dur: 0.32, f0: r2 * 1.15, f1: r2 * 1.32, g: 0.78 }
        ];
      }

      for (var i = 0; i < notes.length; i++) {
        var n = notes[i];
        var t0 = now + n.dt;
        var o = AC.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(n.f0, t0);
        o.frequency.exponentialRampToValueAtTime(n.f1, t0 + n.dur);

        var vib = AC.createOscillator();
        var vg = AC.createGain();
        vib.frequency.value = rnd(14, 21);
        vg.gain.value = n.f0 * 0.012;
        vib.connect(vg);
        vg.connect(o.frequency);

        var gn = AC.createGain();
        gn.gain.setValueAtTime(0.0001, t0);
        gn.gain.linearRampToValueAtTime(level * n.g, t0 + 0.016);
        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);

        o.connect(gn);
        gn.connect(pn);
        o.start(t0);
        vib.start(t0);
        o.stop(t0 + n.dur + 0.03);
        vib.stop(t0 + n.dur + 0.03);
        v.nodes.push(o, vib, vg, gn);
      }
      U.dawnBirds++;
      return true;
    } catch (e) {
      ERR('bird', e);
      release(v);
      return false;
    }
  }
  U.playDawnBird = playDawnBird;

  // 2B. Dusk / Night Distant Owl Hoot (360 -> 310 Hz soft velvety flute-like cadence)
  function playDuskOwl(panOverride, volOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    if (isUfoBattleActive()) { U.ufoSkips++; return false; }
    var v = allocVoice(AC, 1.85);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : rnd(-0.82, 0.82);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      var level = clamp((volOverride != null ? +volOverride : rnd(0.11, 0.17)) * sfx, 0.01, 0.25);

      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 820;
      lpf.Q.value = 0.7;
      lpf.connect(pn);
      v.nodes.push(lpf);

      var fHi = rnd(352, 372);
      var fLo = rnd(302, 318);
      var phrases = [
        { dt: 0.00, dur: 0.34, f0: fHi, f1: fLo * 1.03, g: 0.88 },
        { dt: 0.62, dur: 0.18, f0: fHi * 0.98, f1: fHi * 0.94, g: 0.72 },
        { dt: 0.86, dur: 0.62, f0: fHi * 0.96, f1: fLo, g: 1.0 }
      ];
      for (var i = 0; i < phrases.length; i++) {
        var ph = phrases[i];
        var t0 = now + ph.dt;
        schedTone(AC, v, lpf, 'sine', ph.f0, ph.f1, t0, ph.dur, level * ph.g, 0.055);
        schedTone(AC, v, lpf, 'triangle', ph.f0 * 2, ph.f1 * 2, t0, ph.dur * 0.9, level * 0.09 * ph.g, 0.06);
      }
      U.duskOwls++;
      return true;
    } catch (e) {
      ERR('owl', e);
      release(v);
      return false;
    }
  }
  U.playDuskOwl = playDuskOwl;

  // 2C. Gentle Dusk/Night Meadow Cricket & Twilight Pulse (low-level, hiss-free)
  function playTwilightPulse(panOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    if (isUfoBattleActive()) { U.ufoSkips++; return false; }
    var v = allocVoice(AC, 0.95);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : rnd(-0.85, 0.85);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      var level = 0.032 * sfx;
      var baseF = rnd(3950, 4350);
      for (var i = 0; i < 3; i++) {
        var t0 = now + i * 0.14;
        schedTone(AC, v, pn, 'sine', baseF, baseF * 0.985, t0, 0.048, level, 0.008);
      }
      U.twilightTicks++;
      return true;
    } catch (e) {
      ERR('twilight', e);
      release(v);
      return false;
    }
  }
  U.playTwilightPulse = playTwilightPulse;

  // 2D. 3D Spatial Crackling Fire / Torches / Castle Hearths (lightweight 2.2s scan, radius <= 10)
  function isFireBlock(b, T) {
    if (!b) return false;
    if (b === 67 || b === 14 || b === 52 || b === 18) return true; // TORCH, FURNACE, LAVA, CAULDRON
    if (T) {
      if (b === T.TORCH || b === T.FURNACE || b === T.LAVA || b === T.CAULDRON) return true;
      if (T.CAMPFIRE && b === T.CAMPFIRE) return true;
      if (T.HEARTH && b === T.HEARTH) return true;
      if (T.FIRE && b === T.FIRE) return true;
      if (T.LANTERN && b === T.LANTERN) return true;
    }
    return false;
  }

  function scanHearths() {
    try {
      var P = g('P');
      var getB = g('getB');
      if (!P || typeof getB !== 'function') { U.nearestFire = null; return null; }
      var T = g('T');
      var px = Math.floor(P.x || 0);
      var py = Math.floor(P.y || 0);
      var pz = Math.floor(P.z || 0);
      var bestD2 = 101;
      var bx = 0, by = 0, bz = 0, btype = 0, found = false;

      for (var dx = -10; dx <= 10; dx += 2) {
        for (var dz = -10; dz <= 10; dz += 2) {
          var h2 = dx * dx + dz * dz;
          if (h2 > 100) continue;
          for (var dy = -3; dy <= 4; dy += 2) {
            var d2 = h2 + dy * dy;
            if (d2 >= bestD2) continue;
            var b = getB(px + dx, py + dy, pz + dz);
            if (isFireBlock(b, T)) {
              bestD2 = d2; bx = px + dx; by = py + dy; bz = pz + dz; btype = b; found = true;
            }
          }
        }
      }
      for (var ox = -4; ox <= 4; ox++) {
        for (var oz = -4; oz <= 4; oz++) {
          for (var oy = -2; oy <= 3; oy++) {
            var nd2 = ox * ox + oy * oy + oz * oz;
            if (nd2 >= bestD2) continue;
            var nb = getB(px + ox, py + oy, pz + oz);
            if (isFireBlock(nb, T)) {
              bestD2 = nd2; bx = px + ox; by = py + oy; bz = pz + oz; btype = nb; found = true;
            }
          }
        }
      }

      if (!found) {
        U.nearestFire = null;
        return null;
      }
      var dist = Math.sqrt(bestD2);
      var vx = (bx + 0.5) - (P.x || 0);
      var vz = (bz + 0.5) - (P.z || 0);
      var yaw = typeof P.yaw === 'number' && isFinite(P.yaw) ? P.yaw : 0;
      var angle = Math.atan2(vx, -vz);
      var pan = clamp(Math.sin(angle - yaw) * Math.min(1, dist / 2.5), -0.9, 0.9);
      U.nearestFire = { x: bx, y: by, z: bz, dist: dist, pan: pan, block: btype };
      return U.nearestFire;
    } catch (e) {
      ERR('scanFire', e);
      return null;
    }
  }
  U.scanHearths = scanHearths;

  // Warm 3D-panned ember crackles (band-limited wood pops + warm 110-260 Hz hearth rumble)
  function playHearthCrackle(distOverride, panOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var dist = distOverride != null ? clamp(+distOverride, 0.5, 10) : (U.nearestFire ? U.nearestFire.dist : 3.5);
    if (dist > 10) return false;
    var v = allocVoice(AC, 0.85);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : (U.nearestFire ? U.nearestFire.pan : 0);
      var atten = clamp(1 - (dist / 10.5), 0.08, 1.0);
      atten = atten * atten;
      var level = 0.24 * atten * sfx;
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);

      // Warm cozy hearth rumble (110-260 Hz bandpass pink noise, zero harsh hiss)
      schedPink(AC, v, pn, 'bandpass', rnd(130, 195), rnd(115, 240), 1.6, now, rnd(0.45, 0.72), level * 0.65, 0.09);

      // 2-3 crisp band-limited ember/wood pops
      var pops = 2 + (Math.random() < 0.45 ? 1 : 0);
      for (var i = 0; i < pops; i++) {
        var t0 = now + rnd(0.03, 0.58);
        var pf = rnd(1650, 3600);
        schedPink(AC, v, pn, 'bandpass', pf, pf * 0.65, 5.5, t0, rnd(0.009, 0.019), level * rnd(0.55, 0.95), 0.002);
      }
      U.hearthCrackles++;
      return true;
    } catch (e) {
      ERR('hearth', e);
      release(v);
      return false;
    }
  }
  U.playHearthCrackle = playHearthCrackle;

  // ============================================================================
  // PILLAR 3: TACTILE DOPAMINE GAMEPLAY FOLEY (BLOCKS, COMBAT, CRAFTING & LOOT)
  // ============================================================================

  function normMat(mat) {
    var m = String(mat || 'stone').toLowerCase();
    if (m === 'wood' || m === 'log' || m === 'planks' || m === 'timber') return 'wood';
    if (m === 'glass' || m === 'crystal') return 'glass';
    if (m === 'metal' || m === 'ore' || m === 'iron' || m === 'gold' || m === 'copper' || m === 'diamond') return 'metal';
    if (m === 'grass' || m === 'dirt' || m === 'sand' || m === 'peat' || m === 'mud' || m === 'leaves' || m === 'wool') return 'earth';
    return 'stone';
  }

  // 3A. Material-Specific Block Break, Dig & Place
  function playBlockFoley(kind, vol, pan, mat) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var isBreak = kind === 'break';
    var isPlace = kind === 'place';
    var fam = normMat(mat);
    var v = allocVoice(AC, isBreak ? 0.34 : 0.22);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, pan || 0, bus);
      if (pn !== bus) v.nodes.push(pn);

      var pitchVar = rnd(0.92, 1.09);
      var level = clamp((vol != null ? +vol : 0.7) * 0.42 * sfx, 0.02, 0.65);

      if (fam === 'stone') {
        schedPink(AC, v, pn, 'bandpass', 1750 * pitchVar, 1150 * pitchVar, 2.8, now, 0.055, level * 0.85, 0.002);
        schedTone(AC, v, pn, 'triangle', 225 * pitchVar, 110 * pitchVar, now, 0.075, level * 0.55, 0.003);
        if (isBreak) {
          for (var s = 0; s < 3; s++) {
            var st = now + 0.032 + s * rnd(0.032, 0.052);
            schedPink(AC, v, pn, 'bandpass', rnd(1300, 2500), rnd(900, 1500), 3.4, st, 0.045, level * (0.52 - s * 0.12), 0.003);
          }
        }
      } else if (fam === 'wood') {
        var f1 = (isPlace ? 310 : 370) * pitchVar;
        schedTone(AC, v, pn, 'triangle', f1, f1 * 0.76, now, 0.085, level * 0.72, 0.003);
        schedTone(AC, v, pn, 'sine', f1 * 2.28, f1 * 1.95, now, 0.055, level * 0.36, 0.002);
        schedPink(AC, v, pn, 'bandpass', 880 * pitchVar, 540 * pitchVar, 3.0, now, 0.048, level * 0.45, 0.002);
        if (isBreak) {
          schedTone(AC, v, pn, 'triangle', f1 * 1.18, f1 * 0.82, now + 0.052, 0.07, level * 0.48, 0.003);
        }
      } else if (fam === 'glass') {
        var chimes = isBreak ? 4 : 2;
        var baseG = 2550 * pitchVar;
        for (var c = 0; c < chimes; c++) {
          var ct = now + c * rnd(0.022, 0.044);
          var cf = baseG * (1 + c * 0.27 + rnd(-0.04, 0.05));
          schedTone(AC, v, pn, 'sine', Math.min(6400, cf), Math.min(6200, cf * 0.96), ct, isBreak ? 0.16 : 0.10, level * (0.36 - c * 0.06), 0.002);
        }
        schedPink(AC, v, pn, 'bandpass', 4400 * pitchVar, 3200, 4.5, now, 0.06, level * 0.42, 0.002);
      } else if (fam === 'metal') {
        var mf = 1120 * pitchVar;
        schedTone(AC, v, pn, 'sine', mf, mf * 0.985, now, isBreak ? 0.26 : 0.16, level * 0.45, 0.002);
        schedTone(AC, v, pn, 'sine', mf * 1.56, mf * 1.53, now, isBreak ? 0.21 : 0.13, level * 0.30, 0.002);
        schedTone(AC, v, pn, 'sine', mf * 2.42, mf * 2.38, now, 0.11, level * 0.18, 0.002);
        schedPink(AC, v, pn, 'bandpass', 2400 * pitchVar, 1600, 3.8, now, 0.042, level * 0.58, 0.002);
      } else {
        schedTone(AC, v, pn, 'sine', 155 * pitchVar, 74 * pitchVar, now, 0.075, level * 0.65, 0.004);
        schedPink(AC, v, pn, 'bandpass', 1250 * pitchVar, 720 * pitchVar, 1.3, now, isBreak ? 0.095 : 0.06, level * 0.55, 0.005);
        if (isBreak) {
          schedPink(AC, v, pn, 'lowpass', 620, 280, 0.9, now + 0.04, 0.085, level * 0.42, 0.006);
        }
      }

      U.blockFoley++;
      U.byMat[fam] = (U.byMat[fam] || 0) + 1;

      if (isUnderground() && (isBreak || fam === 'stone' || fam === 'metal')) {
        playCavernTail(fam, vol, pan);
      }
      return true;
    } catch (e) {
      ERR('block', e);
      release(v);
      return false;
    }
  }
  U.playBlockFoley = playBlockFoley;

  // 3B. Weighty Combat Swings & Impacts
  function playCombatFoley(kind, vol, pan) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var isSwing = kind === 'swoosh' || kind === 'swing' || kind === 'sword';
    var v = allocVoice(AC, isSwing ? 0.28 : 0.30);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, pan || 0, bus);
      if (pn !== bus) v.nodes.push(pn);
      var pitchVar = rnd(0.93, 1.08);
      var level = clamp((vol != null ? +vol : 0.75) * 0.45 * sfx, 0.02, 0.72);

      if (isSwing) {
        schedPink(AC, v, pn, 'bandpass', 440 * pitchVar, 1520 * pitchVar, 1.9, now, 0.14, level * 0.78, 0.028);
        schedPink(AC, v, pn, 'bandpass', 1200 * pitchVar, 520 * pitchVar, 1.4, now + 0.06, 0.16, level * 0.42, 0.02);
        if (kind === 'sword') {
          schedTone(AC, v, pn, 'sine', 2480 * pitchVar, 2180 * pitchVar, now + 0.02, 0.11, level * 0.11, 0.015);
        }
      } else {
        var isThud = kind === 'thud';
        schedTone(AC, v, pn, 'sine', (isThud ? 105 : 142) * pitchVar, 44, now, isThud ? 0.22 : 0.14, level * 0.92, 0.003);
        schedPink(AC, v, pn, 'bandpass', 480 * pitchVar, 190, 1.2, now, 0.095, level * 0.75, 0.003);
        if (!isThud) {
          schedTone(AC, v, pn, 'sine', 1840 * pitchVar, 1790 * pitchVar, now + 0.005, 0.15, level * 0.16, 0.002);
          schedTone(AC, v, pn, 'sine', 2910 * pitchVar, 2860 * pitchVar, now + 0.005, 0.10, level * 0.10, 0.002);
        }
      }
      U.combatFoley++;
      return true;
    } catch (e) {
      ERR('combat', e);
      release(v);
      return false;
    }
  }
  U.playCombatFoley = playCombatFoley;

  // 3C. Dopamine Crafting / Anvil Ring
  function playCraftFoley(kind, vol, pan) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 0.65);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, pan || 0, bus);
      if (pn !== bus) v.nodes.push(pn);
      var pitchVar = rnd(0.97, 1.04);
      var level = clamp((vol != null ? +vol : 0.8) * 0.42 * sfx, 0.02, 0.65);

      schedPink(AC, v, pn, 'bandpass', 2200 * pitchVar, 1100, 3.0, now, 0.038, level * 0.68, 0.002);
      schedTone(AC, v, pn, 'triangle', 370 * pitchVar, 355 * pitchVar, now, 0.28, level * 0.42, 0.002);
      schedTone(AC, v, pn, 'sine', 740 * pitchVar, 736 * pitchVar, now, 0.52, level * 0.48, 0.002);
      schedTone(AC, v, pn, 'sine', 1480 * pitchVar, 1472 * pitchVar, now, 0.40, level * 0.28, 0.002);
      schedTone(AC, v, pn, 'sine', 2260 * pitchVar, 2248 * pitchVar, now, 0.26, level * 0.14, 0.002);
      U.craftFoley++;
      return true;
    } catch (e) {
      ERR('craft', e);
      release(v);
      return false;
    }
  }
  U.playCraftFoley = playCraftFoley;

  // 3D. Lush Shimmering Celtic Harp / Brass Micro-Fanfare (Loot, Discovery, Milestones)
  function playDiscoveryFanfare(vol, pan, gentle) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 1.35);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, pan || 0, bus);
      if (pn !== bus) v.nodes.push(pn);
      var scale = gentle ? 0.55 : 1.0;
      var level = clamp((vol != null ? +vol : 0.75) * 0.26 * scale * sfx, 0.015, 0.42);

      // Scottish D-major pentatonic harp shimmer: D5, F#5, A5, B5, D6
      var harp = [587.33, 739.99, 880.00, 987.77, 1174.66];
      var count = gentle ? 3 : 5;
      for (var i = 0; i < count; i++) {
        var t0 = now + i * 0.072;
        var f = harp[i];
        schedTone(AC, v, pn, 'triangle', f, f * 0.998, t0, 0.52 - i * 0.04, level * (0.72 - i * 0.07), 0.006);
        schedTone(AC, v, pn, 'sine', f * 2, f * 1.996, t0, 0.26, level * 0.18, 0.006);
      }

      // Warm low-passed brass/horn glow underneath (scales with SET.music)
      var mus = getMusicScale();
      if (mus > 0) {
        var brassLvl = clamp(level * 0.24 * mus, 0.005, 0.14);
        var lpf = AC.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = 1150;
        lpf.Q.value = 0.7;
        lpf.connect(pn);
        v.nodes.push(lpf);
        schedTone(AC, v, lpf, 'sawtooth', 293.66, 293.66, now + 0.02, 0.85, brassLvl, 0.12);
        schedTone(AC, v, lpf, 'sawtooth', 440.00, 440.00, now + 0.06, 0.82, brassLvl * 0.75, 0.14);
      }

      U.fanfares++;
      return true;
    } catch (e) {
      ERR('fanfare', e);
      release(v);
      return false;
    }
  }
  U.playDiscoveryFanfare = playDiscoveryFanfare;

  // ============================================================================
  // PLAYSOUND WRAPPER (NON-DESTRUCTIVE, RESPECTS EXISTING PACKS & REAL SHEEP)
  // ============================================================================

  var BLOCK_KINDS = { dig: 1, break: 1, place: 1 };
  var COMBAT_KINDS = { swoosh: 1, swing: 1, sword: 1, hit: 1, thud: 1 };
  var CRAFT_KINDS = { craft: 1, anvil: 1, forge: 1, smith: 1 };
  var FANFARE_KINDS = { loot: 1, discovery: 1, milestone: 1, fanfare: 1 };
  var HALO_KINDS = { chestOpen: 1, levelup: 1 };

  function currentPS() {
    var a = g('playSound');
    if (typeof a === 'function') return a;
    return typeof WIN.playSound === 'function' ? WIN.playSound : null;
  }

  function installHook() {
    try {
      var ps = currentPS();
      if (!ps) return false;
      if (ps.__audioImmersion351) { U.wrapped = 1; return true; }
      var wrapped = function (kind, vol, pan, mat) {
        if (typeof kind === 'string') {
          // Never interfere with real Wikimedia sheep recordings (window.__c254)
          if (kind === 'baa') {
            U.passed++;
            return ps.apply(this, arguments);
          }
          var v = vol == null ? 0.75 : +vol;
          if (v > 0.001 && isFinite(v)) {
            if (BLOCK_KINDS[kind]) {
              var okB = playBlockFoley(kind, Math.min(v, 2.5), pan || 0, mat);
              if (okB) { U.byKind[kind] = (U.byKind[kind] || 0) + 1; return; }
              U.fallback++;
            } else if (COMBAT_KINDS[kind]) {
              var okC = playCombatFoley(kind, Math.min(v, 2.5), pan || 0);
              if (okC) { U.byKind[kind] = (U.byKind[kind] || 0) + 1; return; }
              U.fallback++;
            } else if (CRAFT_KINDS[kind]) {
              var okK = playCraftFoley(kind, Math.min(v, 2.5), pan || 0);
              if (okK) { U.byKind[kind] = (U.byKind[kind] || 0) + 1; return; }
              U.fallback++;
            } else if (FANFARE_KINDS[kind]) {
              var okF = playDiscoveryFanfare(Math.min(v, 2.5), pan || 0, false);
              if (okF) { U.byKind[kind] = (U.byKind[kind] || 0) + 1; return; }
              U.fallback++;
            } else if (HALO_KINDS[kind]) {
              try { playDiscoveryFanfare(Math.min(v, 1.8), pan || 0, true); } catch (_) {}
              U.byKind[kind] = (U.byKind[kind] || 0) + 1;
              return ps.apply(this, arguments);
            }
          }
        }
        U.passed++;
        return ps.apply(this, arguments);
      };
      wrapped.__audioImmersion351 = 1;
      wrapped.__orig = ps;
      try { playSound = wrapped; } catch (_) {}
      try { if (WIN.playSound === ps || typeof WIN.playSound !== 'function') WIN.playSound = wrapped; } catch (_) {}
      U.wrapped = 1;
      return true;
    } catch (e) {
      ERR('hook', e);
      return false;
    }
  }
  U.installHook = installHook;

  // ============================================================================
  // LIGHTWEIGHT AMBIENT SCHEDULER (ZERO rAF, ZERO PER-FRAME WORK)
  // ============================================================================

  var nextDripAt = 0;
  var nextBreathAt = 0;
  var nextCreakAt = 0;
  var nextBirdAt = 0;
  var nextOwlAt = 0;
  var nextTwilightAt = 0;

  function ambientTick(nowMsOverride) {
    try {
      if (!inGame()) return false;
      var AC = getAC();
      if (!AC || AC.state === 'suspended') return false;
      if (getSfxScale() <= 0) return false;
      var t = nowMsOverride != null ? +nowMsOverride : Date.now();
      var under = isUnderground();

      if (under) {
        if (t >= nextDripAt) {
          playCaveDrip();
          nextDripAt = t + rnd(4000, 11000);
        }
        if (t >= nextBreathAt) {
          playCavernBreath();
          nextBreathAt = t + rnd(6500, 11000);
        }
        if (t >= nextCreakAt) {
          playMineCreak();
          nextCreakAt = t + rnd(18000, 38000);
        }
      } else {
        if (!isUfoBattleActive()) {
          var phase = getDayPhase();
          if (phase === 'dawn') {
            if (t >= nextBirdAt) {
              playDawnBird();
              nextBirdAt = t + rnd(5000, 12500);
            }
          } else if (phase === 'dusk' || phase === 'night') {
            if (t >= nextOwlAt) {
              playDuskOwl();
              nextOwlAt = t + rnd(14000, 28000);
            }
            if (t >= nextTwilightAt) {
              playTwilightPulse();
              nextTwilightAt = t + rnd(5500, 11500);
            }
          }
        } else {
          U.ufoSkips++;
        }
      }

      if (U.nearestFire && U.nearestFire.dist <= 10) {
        playHearthCrackle(U.nearestFire.dist, U.nearestFire.pan);
      }
      return true;
    } catch (e) {
      ERR('tick', e);
      return false;
    }
  }
  U.ambientTick = ambientTick;

  var tAmb = null, tFire = null, tRehook = null;
  function stopTimers() {
    if (tAmb != null) { try { WIN.clearInterval(tAmb); } catch (_) {} tAmb = null; }
    if (tFire != null) { try { WIN.clearInterval(tFire); } catch (_) {} tFire = null; }
    if (tRehook != null) { try { WIN.clearInterval(tRehook); } catch (_) {} tRehook = null; }
    U.timers = 0;
  }
  U.stopTimers = stopTimers;

  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, err: U.err, ver: U.ver, cap: U.cap,
      live: U.live, peakLive: U.peakLive, dropped: U.dropped,
      drips: U.drips, breaths: U.breaths, creaks: U.creaks, cavernTails: U.cavernTails,
      dawnBirds: U.dawnBirds, duskOwls: U.duskOwls, twilightTicks: U.twilightTicks,
      hearthCrackles: U.hearthCrackles, blockFoley: U.blockFoley, combatFoley: U.combatFoley,
      craftFoley: U.craftFoley, fanfares: U.fanfares,
      wrapped: U.wrapped, passed: U.passed, ufoSkips: U.ufoSkips,
      timers: U.timers, routedTo: U.routedTo, phase: getDayPhase(), underground: isUnderground()
    };
  };

  installHook();
  tAmb = WIN.setInterval(function () { ambientTick(); }, 1500);
  tFire = WIN.setInterval(function () { if (inGame()) scanHearths(); }, 2200);
  U.timers = 2;

  var tries = 0;
  tRehook = WIN.setInterval(function () {
    try { var ps = currentPS(); if (ps && !ps.__audioImmersion351) installHook(); } catch (_) {}
    if (++tries >= 16) {
      try { WIN.clearInterval(tRehook); } catch (_) {}
      tRehook = null;
    }
  }, 500);

  try { WIN.addEventListener('load', function () { WIN.setTimeout(installHook, 80); }); } catch (_) {}
  try { WIN.addEventListener('beforeunload', stopTimers); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
