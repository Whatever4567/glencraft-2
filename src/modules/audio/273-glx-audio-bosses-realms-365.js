
/* GLX audio-bosses-realms-365: Boss Themes & Disc-World Regional Ambiences.
   1) Two cinema-grade procedural boss themes (memorable motif, countermelody, tension arc,
      layered percussion, deep brass / strings / choir feel):
        'yew'      Ancient Yew Elder Boss Treeman: primal dark-woodland ritual war drums,
                   deep bowed cello / contrabass drone in D Dorian, gnarled wood-percussion
                   ostinato, brooding tragic Celtic horn melody, heavy sub-thud accents.
        'skeleton' Black Skeleton Boss: relentless gothic battle theme, driving timpani and
                   metallic chain / anvil percussion, rapid E Phrygian string / harpsichord
                   ostinato, dark resonant choir swells, fierce low-brass stabs.
      Auto-detects boss mobs (mobs / window.boss / window.enemies, boss flags or names) within
      combat radius, or trigger via window.__audioBossesRealms365.setBoss('yew'|'skeleton'|null).
      Smooth crossfade; regional ambience ducks automatically while a boss theme plays.
   2) Four regional ambiences (+ Ice Wall edge transition):
        'oak_village'  warm woodland birdsong, oak-leaf breeze, distant village hearth crackle,
                       sparse gentle Celtic wooden-flute / harp overtones.
        'black_castle' ominous low gothic dread drone, hollow iron-gate & tower wind howl,
                       eerie distant stone echoes, tense dark sub-pulse.
        'snowdonia'    sweeping high-altitude mountain gale, crisp slate-crag wind whistle,
                       high-ridge stillness, sparse distant soaring mountain eagle cry.
        'outer_space'  haunting cosmic void sub-drone (42-88 Hz), crystalline weightless stellar
                       shimmer, hollow vacuum-edge stillness, distant glacial Ice Wall groans.
      Auto-detects from castle / lat-lon / height / Ice Wall edge hooks, or
      window.__audioBossesRealms365.setRegion('oak_village'|'black_castle'|'snowdonia'|'outer_space'|null).
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops,
   zero per-frame allocations, zero dynamic lights, one 450 ms timer, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Respects SET.sfx, SET.music, SET.muted, pause, underwater (window.__uw), window.__nightUfo,
   underground / caves, TARDIS and other dimensions. playSound is never wrapped, so the real
   sheep recordings (window.__c254) and every earlier audio pack stay untouched.
   Off-switches: ?noAudioBosses365=1 (case-insensitive or bare ?noAudioBosses365),
                 window.__noAudioBosses365, localStorage.glen_noaudiobosses365 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioBossesRealms365) return;

  var REGIONS = ['oak_village', 'black_castle', 'snowdonia', 'outer_space'];
  var BOSSES = ['yew', 'skeleton'];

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
        if (k.toLowerCase() === 'noaudiobosses365') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiobosses365') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioBosses365 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioBossesRealms365 = {
      on: 0, off: 1, err: null, ver: 365, cap: 12, live: 0, timers: 0, listeners: 0, nodes: 0,
      region: null, boss: null, regions: REGIONS.slice(), bosses: BOSSES.slice(),
      setBoss: noop, setRegion: noop, tick: noop, stopTimers: noop, detectRegion: function () { return null; },
      detectBoss: function () { return null; },
      status: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioBossesRealms365 = {
    on: 1, off: 0, err: null, ver: 365, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    region: null, autoRegion: null, manualRegion: null, regionSource: 'none',
    boss: null, autoBoss: null, manualBoss: undefined, bossSource: 'none',
    bossTheme: null, ambienceDuck: 1, iceEdge: 0,
    regions: REGIONS.slice(), bosses: BOSSES.slice(),
    regionGain: { oak_village: 0, black_castle: 0, snowdonia: 0, outer_space: 0 },
    cues: { birds: 0, hearth: 0, flute: 0, harp: 0, gate: 0, stoneEcho: 0, eagle: 0, groan: 0 },
    bossEvents: { yew: 0, skeleton: 0 }, bossStarts: 0, suppressed: null
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String(e && e.stack || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() { try { if (WIN.performance && WIN.performance.now) return WIN.performance.now(); } catch (_) {} return Date.now(); }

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

  // ---------------- guards ----------------
  function isMuted() {
    var SET = g('SET');
    return !!(SET && (SET.muted === true || SET.muted === 1));
  }
  function vol(key, dflt) {
    var SET = g('SET');
    if (!SET) return dflt;
    var v = Number(SET[key]);
    if (!isFinite(v)) return dflt;
    return v <= 0.001 ? 0 : clamp(v, 0, 2);
  }
  function getSfxScale() { return isMuted() ? 0 : vol('sfx', 0.8); }
  function getMusicScale() { return isMuted() ? 0 : vol('music', 0.6); }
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
    try { if (WIN.__tardisInside === true) return true; } catch (_) {}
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
      if (WIN.__uks && WIN.__uks.cave) return true;
      var ck = g('caveK');
      if (typeof ck === 'number' && isFinite(ck) && ck > 0.45) return true;
      var cd = g('caveDepth');
      if (typeof cd === 'function') { var d = cd(); if (typeof d === 'number' && isFinite(d) && d > 3.0) return true; }
      var WA = WIN.__weatherAmb;
      if (WA && WA.S && typeof WA.S.cave === 'number' && WA.S.cave > 0.5) return true;
    } catch (_) {}
    return false;
  }
  function isWaterId(b) {
    var T = g('T');
    if (!T || b == null) return false;
    return (T.WATER != null && b === T.WATER) || (T.STILL_WATER != null && b === T.STILL_WATER);
  }
  function isSubmerged() {
    try {
      if (WIN.swimLava) return false;
      if (WIN.__uw === true || WIN.__uw === 1) return true;
      var W3 = WIN.__audioWildlife363;
      if (W3 && W3.underwaterCue) return true;
      var getB = g('getB'), P = g('P');
      if (typeof getB === 'function' && P && typeof P.x === 'number') {
        var eye = g('EYE');
        if (typeof eye !== 'number' || !isFinite(eye)) eye = 1.6;
        if (isWaterId(getB(Math.floor(P.x), Math.floor((P.y || 0) + eye), Math.floor(P.z)))) return true;
      }
      if (typeof WIN.__uwK === 'number' && WIN.__uwK > 0.6) return true;
    } catch (_) {}
    return false;
  }
  function getDayPhase() {
    try {
      var dc = g('dayClock'), cyc = g('CYCLE') || 360;
      if (typeof dc === 'number' && isFinite(dc) && cyc > 0) {
        var p = ((dc % cyc) + cyc) % cyc / cyc;
        var sh = Math.sin(p * Math.PI * 2) + 0.2;
        if (sh < -0.05) return 'night';
        return 'day';
      }
      if (g('isNight')) return 'night';
    } catch (_) {}
    return 'day';
  }
  function stormHeavy() {
    try {
      var WS = WIN.__weatherState;
      if (WS && typeof WS.type === 'string') return WS.type === 'storm' || (WS.type === 'rain' && Number(WS.intensity) > 0.7);
      var w = g('weather');
      if (w && (w.type === 'thunder' || w.type === 'heavy')) return true;
    } catch (_) {}
    return false;
  }

  // ---------------- shared buffer & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var ambBus = null, bossBus = null, mixAC = null;

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36517, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    pinkBuf = b; resAC = AC;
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
      hpf.type = 'highpass'; hpf.frequency.value = 35; hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 3.2;
        comp.attack.value = 0.008; comp.release.value = 0.16;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass'; lpf.frequency.value = 7500; lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.92;
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      busAC = AC; busIn = hpf; busOut = out;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 4 : 3;
      return busIn;
    } catch (e) { ERR('bus', e); return dest; }
  }
  function getMix(AC) {
    var bus = getBus(AC);
    if (mixAC === AC && ambBus && bossBus) return;
    ambBus = AC.createGain(); ambBus.gain.value = 1; ambBus.connect(bus);
    bossBus = AC.createGain(); bossBus.gain.value = 1; bossBus.connect(bus);
    mixAC = AC;
    U.nodes += 2;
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
  function sidePan() { return (Math.random() < 0.5 ? -1 : 1) * rnd(0.3, 0.8); }

  // ---------------- voice manager (strict cap <= 12, beds included) ----------------
  var live = [];
  function release(v) {
    var idx = live.indexOf(v);
    if (idx >= 0) live.splice(idx, 1);
    if (v && v.nodes) {
      for (var i = 0; i < v.nodes.length; i++) { try { v.nodes[i].disconnect(); } catch (_) {} }
      v.nodes.length = 0;
    }
    if (v && v.srcs) {
      for (var j = 0; j < v.srcs.length; j++) { try { v.srcs[j].stop(); } catch (_) {} }
      v.srcs.length = 0;
    }
    U.live = live.length;
  }
  function prune(now) {
    for (var i = live.length - 1; i >= 0; i--) if (!live[i].bed && live[i].end <= now) release(live[i]);
    U.live = live.length;
  }
  function allocVoice(AC, dur, bed) {
    var now = AC.currentTime || 0;
    prune(now);
    if (live.length >= CAP) { U.dropped++; return null; }
    var v = { end: bed ? Infinity : now + Math.max(0.05, dur) + 0.06, nodes: [], srcs: [], bed: !!bed };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    return v;
  }

  // one-shot helpers (all nodes belong to voice v)
  function tone(AC, v, dest, type, f0, f1, t0, dur, peak, atk, hold) {
    var o = AC.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + Math.max(0.01, dur));
    var gn = AC.createGain();
    var a = Math.min(atk == null ? 0.006 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    if (hold) gn.gain.setValueAtTime(Math.max(0.0002, peak), t0 + Math.min(dur * 0.9, a + hold));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    o.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.04);
    v.nodes.push(o, gn);
    return o;
  }
  function filtTone(AC, v, dest, type, f0, f1, ft, ff, q, t0, dur, peak, atk, hold) {
    var o = AC.createOscillator();
    o.type = type || 'sawtooth';
    o.frequency.setValueAtTime(Math.max(20, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + Math.max(0.01, dur));
    var fl = AC.createBiquadFilter();
    fl.type = ft || 'lowpass'; fl.frequency.value = ff; fl.Q.value = q || 0.8;
    var gn = AC.createGain();
    var a = Math.min(atk == null ? 0.02 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    if (hold) gn.gain.setValueAtTime(Math.max(0.0002, peak * 0.85), t0 + Math.min(dur * 0.9, a + hold));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.02, dur));
    o.connect(fl); fl.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.04);
    v.nodes.push(o, fl, gn);
    return o;
  }
  function noiseHit(AC, v, dest, ft, f0, f1, q, t0, dur, peak, atk) {
    var src = AC.createBufferSource();
    src.buffer = getPink(AC);
    var fl = AC.createBiquadFilter();
    fl.type = ft || 'bandpass';
    fl.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + Math.max(0.01, dur));
    fl.Q.value = q || 1;
    var gn = AC.createGain();
    var a = Math.min(atk == null ? 0.004 : atk, dur * 0.4);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.01, dur));
    src.connect(fl); fl.connect(gn); gn.connect(dest);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.03);
    v.nodes.push(src, fl, gn);
  }
  function vibrato(AC, v, osc, rate, depth, t0, dur) {
    try {
      var l = AC.createOscillator(); l.frequency.value = rate;
      var lg = AC.createGain(); lg.gain.value = depth;
      l.connect(lg); lg.connect(osc.frequency);
      l.start(t0); l.stop(t0 + dur + 0.04);
      v.nodes.push(l, lg);
    } catch (_) {}
  }

  // ============================================================================
  // REGION DETECTION
  // ============================================================================
  function blackCastlePos() {
    try {
      var L = g('g9castles');
      if (L && L.length) for (var i = 0; i < L.length; i++) if (L[i] && L[i][0] === 'black') return [L[i][1], L[i][2]];
    } catch (_) {}
    try {
      var G = WIN.__gb6;
      var bc = G && typeof G.blackC === 'function' && G.blackC();
      if (bc) return [bc[1], bc[2]];
    } catch (_) {}
    return null;
  }
  function latLonOf(x, z) {
    try {
      var c = WIN.__c339;
      var K = (c && c.K) || 300, LAT0 = (c && c.LAT0 != null) ? c.LAT0 : 57.45, LON0 = (c && c.LON0 != null) ? c.LON0 : -3.75;
      var W = g('W'), D = g('D');
      if (typeof W !== 'number' || typeof D !== 'number') return null;
      var lat = LAT0 - (z - (D >> 1)) / K;
      var lon = LON0 + (x - (W >> 1)) / (K * Math.cos(lat * Math.PI / 180));
      return [lat, lon];
    } catch (_) { return null; }
  }
  // 0..1 proximity to the outer Ice Wall edge (UK barrier bounds, or disc radius hooks if present)
  function iceEdgeK(P) {
    var k = 0;
    try {
      var B = WIN.__ukb;
      if (B && typeof B.X0 === 'number') {
        var d = Math.min(P.x - B.X0, B.X1 - P.x, P.z - B.Z0, B.Z1 - P.z);
        k = Math.max(k, clamp((110 - d) / 80, 0, 1));
      }
    } catch (_) {}
    try {
      var R = WIN.__discRadius365 || WIN.__discRadius || (WIN.__discWorld && WIN.__discWorld.radius);
      if (typeof R === 'number' && R > 100) {
        var W = g('W'), D = g('D');
        var cx = typeof W === 'number' ? W / 2 : 0, cz = typeof D === 'number' ? D / 2 : 0;
        var rr = Math.hypot(P.x - cx, P.z - cz);
        k = Math.max(k, clamp((rr - (R - 140)) / 100, 0, 1));
      }
    } catch (_) {}
    return k;
  }
  function sampleBlocks(P) {
    var out = { oak: 0, built: 0, snow: 0, dark: 0, n: 0 };
    try {
      var getB = g('getB'), T = g('T');
      if (typeof getB !== 'function' || !T) return out;
      var px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * 6.2832;
        for (var ri = 0; ri < 2; ri++) {
          var r = ri ? 11 : 5;
          var x = Math.floor(px + Math.cos(a) * r), z = Math.floor(pz + Math.sin(a) * r);
          for (var dy = -1; dy <= 5; dy += 2) {
            var b = getB(x, py + dy, z);
            out.n++;
            if (b === T.LOG || b === T.LEAVES) out.oak++;
            if (b === T.PLANKS || b === T.COBBLE || b === T.TORCH || (T.OAKDOOR != null && b === T.OAKDOOR)) out.built++;
            if ((T.SNOW != null && b === T.SNOW) || (T.ICE != null && b === T.ICE) || b === 178) out.snow++;
            if ((T.BLACKSTONE != null && b === T.BLACKSTONE) || (T.OBSIDIAN != null && b === T.OBSIDIAN)) out.dark++;
          }
        }
      }
    } catch (_) {}
    return out;
  }
  function detectRegion() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return null;
    var SEA = g('SEA'); if (typeof SEA !== 'number') SEA = 31;
    // explicit game hooks from the disc-world map, if present
    try {
      var hook = WIN.__discRegion365 || WIN.__discRegion;
      if (typeof hook === 'function') hook = hook();
      if (typeof hook === 'string' && REGIONS.indexOf(hook) >= 0) return hook;
    } catch (_) {}
    var edge = iceEdgeK(P);
    U.iceEdge = edge;
    if (P.y > SEA + 330 || edge >= 0.85) return 'outer_space';
    try { if (WIN.__c309 && WIN.__c309.on && P.y > SEA + 200) return 'outer_space'; } catch (_) {}
    var bc = blackCastlePos();
    if (bc && typeof bc[0] === 'number' && Math.hypot(bc[0] - P.x, bc[1] - P.z) < 95) return 'black_castle';
    var S = null;
    var ll = latLonOf(P.x, P.z);
    if (ll) {
      var dS = Math.hypot((ll[0] - 53.07) * 1.0, (ll[1] + 4.08) * 0.62);
      if (dS < 0.42) return 'snowdonia';
    }
    S = sampleBlocks(P);
    if (S.dark >= 6) return 'black_castle';
    if (P.y > SEA + 48 && (S.snow >= 2 || (ll && ll[0] < 54.2 && ll[0] > 51.8 && ll[1] < -3.3 && ll[1] > -4.9))) return 'snowdonia';
    if (S.oak >= 4 && S.built >= 2) return 'oak_village';
    if (edge >= 0.45) return 'outer_space';
    return null;
  }
  U.detectRegion = detectRegion;

  // ============================================================================
  // BOSS DETECTION
  // ============================================================================
  var COMBAT_R = 64;
  function mobLabel(m) {
    var s = '';
    try {
      s += ' ' + (m.kind || '') + ' ' + (m.name || '') + ' ' + (m.type || '') + ' ' + (m.id || '') + ' ' + (m.title || '') + ' ' + (m.bossName || '');
      if (typeof m.boss === 'string') s += ' ' + m.boss;
      if (typeof m.bossType === 'string') s += ' ' + m.bossType;
    } catch (_) {}
    return s.toLowerCase();
  }
  function classifyBoss(m) {
    if (!m || typeof m !== 'object') return null;
    if (m.hp != null && m.hp <= 0) return null;
    if (m.dead === true || m.alive === false) return null;
    var s = mobLabel(m);
    var flag = m.boss === true || m.isBoss === true || m.boss === 1 || m.elder === true || (typeof m.boss === 'string' && m.boss.length > 0);
    var named = /boss|elder/.test(s);
    if ((/yew/.test(s) && (flag || named || /elder/.test(s))) || (/treeman|tree man|ent\b/.test(s) && (flag || named))) return 'yew';
    if (/elder/.test(s) && /tree|wood|oak|yew/.test(s)) return 'yew';
    if (/skel/.test(s) && (flag || named)) return 'skeleton';
    if (/black/.test(s) && /skel/.test(s) && flag) return 'skeleton';
    return null;
  }
  function mobPos(m) {
    try {
      if (m.g && m.g.position) return m.g.position;
      if (m.position) return m.position;
      if (typeof m.x === 'number') return m;
    } catch (_) {}
    return null;
  }
  function detectBoss() {
    var P = g('P');
    if (!P) return null;
    var lists = [];
    try { var m0 = g('mobs'); if (m0 && m0.length) lists.push(m0); } catch (_) {}
    try { if (WIN.enemies && WIN.enemies.length) lists.push(WIN.enemies); } catch (_) {}
    try { if (WIN.bosses && WIN.bosses.length) lists.push(WIN.bosses); } catch (_) {}
    var best = null, bestD = Infinity;
    for (var li = 0; li < lists.length; li++) {
      var L = lists[li];
      for (var i = 0; i < L.length; i++) {
        var m = L[i];
        var c = classifyBoss(m);
        if (!c) continue;
        var p = mobPos(m);
        var d = p ? Math.hypot((p.x || 0) - P.x, (p.z || 0) - P.z) : 0;
        if (d <= COMBAT_R && d < bestD) { best = c; bestD = d; }
      }
    }
    try {
      var b = WIN.boss;
      if (b && !best) {
        if (typeof b === 'string') { var sb = b.toLowerCase(); if (/yew|elder|treeman/.test(sb)) best = 'yew'; else if (/skel/.test(sb)) best = 'skeleton'; }
        else {
          var cb = classifyBoss(b);
          if (!cb && b.active && typeof b.kind === 'string') { var kk = b.kind.toLowerCase(); if (/yew|elder|treeman/.test(kk)) cb = 'yew'; else if (/skel/.test(kk)) cb = 'skeleton'; }
          if (cb) { var bp = mobPos(b); if (!bp || Math.hypot(bp.x - P.x, bp.z - P.z) <= COMBAT_R * 1.5) best = cb; }
        }
      }
    } catch (_) {}
    return best;
  }
  U.detectBoss = detectBoss;

  // ============================================================================
  // REGION AMBIENCE BEDS (one persistent voice per region bed)
  // ============================================================================
  var beds = {}; // region -> { v, gain, AC, parts }

  function bedNoise(AC, v, dest, ft, f, q) {
    var src = AC.createBufferSource();
    src.buffer = getPink(AC); src.loop = true;
    var fl = AC.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; fl.Q.value = q;
    src.connect(fl); fl.connect(dest);
    src.start(0, Math.random() * 1.5);
    v.nodes.push(src, fl); v.srcs.push(src);
    return fl;
  }
  function bedOsc(AC, v, dest, type, f, lvl) {
    var o = AC.createOscillator(); o.type = type; o.frequency.value = f;
    var gn = AC.createGain(); gn.gain.value = lvl;
    o.connect(gn); gn.connect(dest);
    o.start(0);
    v.nodes.push(o, gn); v.srcs.push(o);
    return { o: o, g: gn };
  }
  function lfo(AC, v, target, rate, depth) {
    var l = AC.createOscillator(); l.frequency.value = rate;
    var lg = AC.createGain(); lg.gain.value = depth;
    l.connect(lg); lg.connect(target);
    l.start(0);
    v.nodes.push(l, lg); v.srcs.push(l);
  }

  function buildBed(AC, region) {
    getMix(AC);
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    var gain = AC.createGain(); gain.gain.value = 0.0001;
    gain.connect(ambBus);
    v.nodes.push(gain);
    var b = { v: v, gain: gain, AC: AC, level: 0 };
    if (region === 'oak_village') {
      // soft breeze through oak leaves: airy band 600-1500 Hz with slow gust swell
      var gust = AC.createGain(); gust.gain.value = 0.55; gust.connect(gain); v.nodes.push(gust);
      bedNoise(AC, v, gust, 'bandpass', 950, 0.7);
      lfo(AC, v, gust.gain, 0.11, 0.3);
      var low = AC.createGain(); low.gain.value = 0.25; low.connect(gain); v.nodes.push(low);
      bedNoise(AC, v, low, 'lowpass', 320, 0.6);
      b.level = 0.16;
    } else if (region === 'black_castle') {
      // ominous low gothic dread drone + hollow tower wind howl
      bedOsc(AC, v, gain, 'sawtooth', 41.2, 0.16);
      bedOsc(AC, v, gain, 'sawtooth', 41.2 * 1.006, 0.12);
      bedOsc(AC, v, gain, 'sine', 61.7, 0.12); // flat fifth, hollow
      var howl = AC.createGain(); howl.gain.value = 0.22; howl.connect(gain); v.nodes.push(howl);
      var hf = bedNoise(AC, v, howl, 'bandpass', 520, 6);
      lfo(AC, v, hf.frequency, 0.07, 180);
      lfo(AC, v, howl.gain, 0.05, 0.12);
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      // tense dark sub-pulse
      var pulse = bedOsc(AC, v, gain, 'sine', 46, 0.0);
      lfo(AC, v, pulse.g.gain, 0.62, 0.11);
      pulse.g.gain.value = 0.12;
      b.level = 0.34;
    } else if (region === 'snowdonia') {
      // sweeping high-altitude mountain gale + crisp slate-crag whistle
      var gale = AC.createGain(); gale.gain.value = 0.6; gale.connect(gain); v.nodes.push(gale);
      var gf = bedNoise(AC, v, gale, 'bandpass', 620, 0.9);
      lfo(AC, v, gf.frequency, 0.045, 260);
      lfo(AC, v, gale.gain, 0.08, 0.28);
      var wh = AC.createGain(); wh.gain.value = 0.05; wh.connect(gain); v.nodes.push(wh);
      var wf = bedNoise(AC, v, wh, 'bandpass', 2300, 14);
      lfo(AC, v, wf.frequency, 0.13, 500);
      lfo(AC, v, wh.gain, 0.09, 0.035);
      b.level = 0.3;
    } else if (region === 'outer_space') {
      // cosmic void sub-drone 42-88 Hz + crystalline stellar shimmer
      bedOsc(AC, v, gain, 'sine', 43.65, 0.3);
      var d2 = bedOsc(AC, v, gain, 'sine', 65.4, 0.12);
      lfo(AC, v, d2.g.gain, 0.03, 0.06);
      bedOsc(AC, v, gain, 'triangle', 87.3, 0.05);
      var sh1 = bedOsc(AC, v, gain, 'sine', 2637, 0.006);
      lfo(AC, v, sh1.g.gain, 0.17, 0.005);
      var sh2 = bedOsc(AC, v, gain, 'sine', 3520, 0.004);
      lfo(AC, v, sh2.g.gain, 0.11, 0.0035);
      var sh3 = bedOsc(AC, v, gain, 'sine', 1760 * 1.5, 0.004);
      lfo(AC, v, sh3.g.gain, 0.07, 0.003);
      var vac = AC.createGain(); vac.gain.value = 0.05; vac.connect(gain); v.nodes.push(vac);
      bedNoise(AC, v, vac, 'bandpass', 300, 3);
      b.level = 0.3;
    }
    beds[region] = b;
    return b;
  }
  function killBed(region) {
    var b = beds[region];
    if (!b) return;
    release(b.v);
    delete beds[region];
    U.regionGain[region] = 0;
  }

  // ============================================================================
  // REGION SPARSE CUES
  // ============================================================================
  var nextCue = { birds: 0, hearth: 0, flute: 0, gate: 0, stoneEcho: 0, eagle: 0, groan: 0 };

  function cueOut(AC, pan) {
    getMix(AC);
    return makePanner(AC, pan, ambBus);
  }
  function playBirds(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 1.8); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan());
    var t = AC.currentTime + 0.03;
    var n = 2 + Math.floor(Math.random() * 3);
    var base = rnd(2900, 3800);
    for (var i = 0; i < n; i++) {
      var t0 = t + i * rnd(0.16, 0.26);
      var o = tone(AC, v, out, 'sine', base * rnd(0.95, 1.1), base * rnd(1.15, 1.4), t0, 0.11, 0.035, 0.012);
      if (i === n - 1) o.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.11);
    }
    U.cues.birds++;
    return true;
  }
  function playHearth(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 1.4); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan() * 0.6);
    var t = AC.currentTime + 0.03;
    noiseHit(AC, v, out, 'lowpass', 1400, 700, 0.7, t, 1.1, 0.03, 0.2);
    for (var i = 0; i < 7; i++) noiseHit(AC, v, out, 'bandpass', rnd(1800, 4200), 0, 3, t + rnd(0.05, 1.0), 0.025, rnd(0.02, 0.05), 0.002);
    U.cues.hearth++;
    return true;
  }
  // D major pentatonic for gentle Celtic overtones
  var PENT = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
  function playFlute(opts) {
    var AC = getAC(); if (!AC) return false;
    var harp = !!(opts && opts.harp) || Math.random() < 0.45;
    var v = allocVoice(AC, 4.2); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan() * 0.5);
    var t = AC.currentTime + 0.05;
    var idx = 2 + Math.floor(Math.random() * 3);
    var phrase = [0, 2, 1, 3, 2, -1];
    if (harp) {
      for (var i = 0; i < phrase.length; i++) {
        var f = PENT[clamp(idx + phrase[i] + 1, 0, PENT.length - 1)];
        var t0 = t + i * 0.34;
        tone(AC, v, out, 'triangle', f, 0, t0, 1.3, 0.03, 0.004);
        tone(AC, v, out, 'sine', f * 2, 0, t0, 0.5, 0.008, 0.003);
      }
      U.cues.harp++;
    } else {
      var tt = t;
      for (var j = 0; j < phrase.length; j++) {
        var f2 = PENT[clamp(idx + phrase[j], 0, PENT.length - 1)];
        var dur = j === phrase.length - 1 ? 1.1 : rnd(0.38, 0.55);
        var o = filtTone(AC, v, out, 'triangle', f2 * 0.985, f2, 'lowpass', 2400, 0.7, tt, dur, 0.032, 0.07, dur * 0.6);
        vibrato(AC, v, o, 5.2, f2 * 0.008, tt + 0.15, dur);
        noiseHit(AC, v, out, 'bandpass', 3000, 0, 1.2, tt, dur * 0.8, 0.004, 0.06);
        tt += dur * 0.92;
      }
      U.cues.flute++;
    }
    return true;
  }
  function playGate(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 3.2); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan());
    var t = AC.currentTime + 0.03;
    // hollow iron groan: low resonant partials bending down, with metallic squeal
    filtTone(AC, v, out, 'sawtooth', 118, 92, 'bandpass', 240, 7, t, 2.4, 0.05, 0.5, 1.2);
    tone(AC, v, out, 'sine', 236, 190, t + 0.1, 2.0, 0.018, 0.4);
    filtTone(AC, v, out, 'sine', 1320, 980, 'bandpass', 1400, 12, t + 0.3, 1.2, 0.008, 0.3);
    noiseHit(AC, v, out, 'bandpass', 700, 300, 2, t + 2.2, 0.35, 0.04, 0.01); // clank at end
    tone(AC, v, out, 'sine', 180, 120, t + 2.2, 0.5, 0.03, 0.005);
    U.cues.gate++;
    return true;
  }
  function playStoneEcho(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 3.0); if (!v) return false;
    var pan = opts && opts.pan != null ? opts.pan : sidePan();
    var out = cueOut(AC, pan);
    var out2 = cueOut(AC, -pan * 0.7);
    var t = AC.currentTime + 0.03;
    var f = rnd(150, 230);
    for (var i = 0; i < 4; i++) {
      var d = i * rnd(0.28, 0.36);
      noiseHit(AC, v, i % 2 ? out2 : out, 'bandpass', f * 3, f * 2, 2.5, t + d, 0.18, 0.05 * Math.pow(0.55, i), 0.003);
      tone(AC, v, i % 2 ? out2 : out, 'sine', f, f * 0.8, t + d, 0.4, 0.035 * Math.pow(0.55, i), 0.004);
    }
    U.cues.stoneEcho++;
    return true;
  }
  function playEagle(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 2.2); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan());
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.connect(out); v.nodes.push(lp);
    var t = AC.currentTime + 0.03;
    for (var i = 0; i < 2; i++) {
      var t0 = t + i * 0.55;
      var o = filtTone(AC, v, lp, 'sawtooth', 2100, 1500, 'bandpass', 2400, 3.5, t0, 0.42, 0.03, 0.04, 0.2);
      o.frequency.setValueAtTime(2100, t0);
      o.frequency.linearRampToValueAtTime(2450, t0 + 0.1);
      o.frequency.exponentialRampToValueAtTime(1450, t0 + 0.42);
      vibrato(AC, v, o, 11, 60, t0, 0.42);
    }
    U.cues.eagle++;
    return true;
  }
  function playGroan(opts) {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 6.0); if (!v) return false;
    var out = cueOut(AC, opts && opts.pan != null ? opts.pan : sidePan());
    var t = AC.currentTime + 0.03;
    // deep sub-glacial ice-shelf stress groan 55 -> 38 Hz
    var o = filtTone(AC, v, out, 'sawtooth', 55, 38, 'lowpass', 220, 2.5, t, 4.6, 0.12, 1.2, 2.2);
    vibrato(AC, v, o, 0.7, 2.5, t, 4.6);
    tone(AC, v, out, 'sine', 110, 76, t + 0.2, 4.0, 0.04, 1.0);
    // distant sharp crystalline ice snap echo
    var ts = t + rnd(2.6, 3.4);
    noiseHit(AC, v, out, 'highpass', 2400, 0, 0.7, ts, 0.08, 0.05, 0.001);
    tone(AC, v, out, 'sine', 3100, 2200, ts + 0.18, 0.5, 0.012, 0.005);
    tone(AC, v, out, 'sine', 2800, 2000, ts + 0.42, 0.6, 0.006, 0.005);
    U.cues.groan++;
    return true;
  }
  U.playBirds = playBirds; U.playHearth = playHearth; U.playFlute = playFlute;
  U.playGate = playGate; U.playStoneEcho = playStoneEcho; U.playEagle = playEagle; U.playGroan = playGroan;

  function cueTick(region, t, cuesAllowed) {
    if (!cuesAllowed || !region) return;
    var phase = getDayPhase();
    function due(k, lo, hi) {
      if (nextCue[k] === 0) { nextCue[k] = t + rnd(lo, hi) * 500; return false; }
      if (t >= nextCue[k]) { nextCue[k] = t + rnd(lo, hi) * 1000; return true; }
      return false;
    }
    if (region === 'oak_village') {
      if (due('birds', 5, 11) && phase !== 'night') playBirds();
      if (due('hearth', 7, 14)) playHearth();
      if (due('flute', 22, 40) && phase !== 'night') playFlute();
    } else if (region === 'black_castle') {
      if (due('gate', 18, 34)) playGate();
      if (due('stoneEcho', 12, 26)) playStoneEcho();
    } else if (region === 'snowdonia') {
      if (due('eagle', 20, 40) && phase !== 'night') playEagle();
    } else if (region === 'outer_space') {
      if (due('groan', 12, 28)) playGroan();
    }
  }

  // ============================================================================
  // BOSS THEMES
  // ============================================================================
  // pitches
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // D Dorian degrees from D2 (midi 38)
  var DOR = [0, 2, 3, 5, 7, 9, 10];
  function dor(deg, oct) { var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midi(38 + DOR[i] + 12 * o + 12 * (oct || 0)); }
  // E Phrygian from E2 (midi 40)
  var PHR = [0, 1, 3, 5, 7, 8, 10];
  function phr(deg, oct) { var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midi(40 + PHR[i] + 12 * o + 12 * (oct || 0)); }

  var theme = null; // { kind, AC, bedV, bedGain, step, nextT, startT, fade }

  // --- instrument hits (boss bus) ---
  function bossOut(AC, pan) { getMix(AC); return pan ? makePanner(AC, pan, bossBus) : bossBus; }

  function warDrum(AC, t, accent) {
    var v = allocVoice(AC, 0.9); if (!v) return;
    var out = bossOut(AC, accent ? 0 : (Math.random() - 0.5) * 0.3);
    tone(AC, v, out, 'sine', accent ? 92 : 78, accent ? 44 : 50, t, accent ? 0.7 : 0.45, accent ? 0.34 : 0.22, 0.003);
    noiseHit(AC, v, out, 'lowpass', 900, 300, 0.7, t, 0.08, accent ? 0.12 : 0.08, 0.002);
    if (accent) tone(AC, v, out, 'sine', 46, 36, t, 1.0, 0.22, 0.004); // heavy sub-thud accent
  }
  function woodHit(AC, t, pan, hi) {
    var v = allocVoice(AC, 0.2); if (!v) return;
    var out = bossOut(AC, pan);
    var f = hi ? rnd(1250, 1500) : rnd(720, 860);
    tone(AC, v, out, 'sine', f, f * 0.82, t, 0.09, 0.07, 0.001);
    noiseHit(AC, v, out, 'bandpass', f * 1.4, 0, 4, t, 0.035, 0.05, 0.001);
  }
  function cello(AC, t, f, dur, lvl) {
    var v = allocVoice(AC, dur + 0.2); if (!v) return;
    var out = bossOut(AC, -0.15);
    var o = filtTone(AC, v, out, 'sawtooth', f * 0.992, f, 'lowpass', 620, 1.1, t, dur, lvl, Math.min(0.35, dur * 0.3), dur * 0.6);
    vibrato(AC, v, o, 4.6, f * 0.006, t + 0.3, dur);
    filtTone(AC, v, out, 'sawtooth', f * 1.004, f, 'lowpass', 500, 1.0, t, dur, lvl * 0.6, Math.min(0.4, dur * 0.3), dur * 0.6);
  }
  function horn(AC, t, f, dur, lvl) {
    var v = allocVoice(AC, dur + 0.2); if (!v) return;
    var out = bossOut(AC, 0.12);
    var o = filtTone(AC, v, out, 'sawtooth', f * 0.97, f, 'lowpass', 1500, 0.9, t, dur, lvl, Math.min(0.18, dur * 0.25), dur * 0.55);
    vibrato(AC, v, o, 5.0, f * 0.007, t + 0.25, dur);
    filtTone(AC, v, out, 'triangle', f * 0.5, 0, 'lowpass', 700, 0.8, t, dur, lvl * 0.45, 0.15, dur * 0.5);
  }
  function timpani(AC, t, f, accent) {
    var v = allocVoice(AC, 0.8); if (!v) return;
    var out = bossOut(AC, accent ? -0.1 : 0.1);
    tone(AC, v, out, 'sine', f * 1.06, f, t, accent ? 0.65 : 0.4, accent ? 0.32 : 0.2, 0.003);
    tone(AC, v, out, 'sine', f * 1.5, f * 1.48, t, 0.25, 0.06, 0.003);
    noiseHit(AC, v, out, 'lowpass', 1200, 400, 0.7, t, 0.06, 0.1, 0.002);
  }
  function metalHit(AC, t, kind) {
    var v = allocVoice(AC, 0.6); if (!v) return;
    var out = bossOut(AC, kind === 'anvil' ? 0.35 : -0.35);
    if (kind === 'anvil') {
      // anvil: inharmonic metallic partials
      tone(AC, v, out, 'sine', 1180, 1170, t, 0.45, 0.05, 0.001);
      tone(AC, v, out, 'sine', 1870, 1860, t, 0.35, 0.035, 0.001);
      tone(AC, v, out, 'sine', 2960, 2940, t, 0.22, 0.02, 0.001);
      noiseHit(AC, v, out, 'highpass', 3000, 0, 0.7, t, 0.03, 0.05, 0.001);
    } else {
      // chain rattle: quick cluster of short metallic ticks
      for (var i = 0; i < 4; i++) noiseHit(AC, v, out, 'bandpass', rnd(3200, 5600), 0, 5, t + i * 0.028, 0.03, 0.035, 0.001);
      tone(AC, v, out, 'square', 4200, 3800, t, 0.05, 0.008, 0.001);
    }
  }
  function ostinato(AC, t, f, dur, harp) {
    var v = allocVoice(AC, dur + 0.1); if (!v) return;
    var out = bossOut(AC, harp ? 0.25 : -0.25);
    if (harp) {
      // harpsichord: bright plucked quill, fast decay
      filtTone(AC, v, out, 'sawtooth', f, 0, 'lowpass', 3800, 0.8, t, Math.min(dur, 0.22), 0.05, 0.002);
      tone(AC, v, out, 'square', f * 2, 0, t, 0.05, 0.012, 0.001);
    } else {
      filtTone(AC, v, out, 'sawtooth', f, 0, 'lowpass', 2200, 1.2, t, dur, 0.055, 0.012, dur * 0.5);
    }
  }
  function choir(AC, t, freqs, dur, lvl) {
    var v = allocVoice(AC, dur + 0.3); if (!v) return;
    var out = bossOut(AC, 0);
    for (var i = 0; i < freqs.length; i++) {
      var f = freqs[i];
      // vowel formants: two bandpass-ish partial stacks via filtered saw + sine
      var o = filtTone(AC, v, out, 'sawtooth', f * 0.995, f, 'bandpass', 620, 2.2, t, dur, lvl, dur * 0.35, dur * 0.3);
      vibrato(AC, v, o, 4.8 + i * 0.3, f * 0.005, t + dur * 0.3, dur);
      filtTone(AC, v, out, 'sawtooth', f * 1.006, f, 'bandpass', 1180, 3.0, t, dur, lvl * 0.45, dur * 0.4, dur * 0.3);
    }
  }
  function brassStab(AC, t, freqs, dur, lvl) {
    var v = allocVoice(AC, dur + 0.2); if (!v) return;
    var out = bossOut(AC, 0);
    for (var i = 0; i < freqs.length; i++) {
      var o = AC.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freqs[i] * 0.94, t);
      o.frequency.exponentialRampToValueAtTime(freqs[i], t + 0.05);
      var fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 1.4;
      fl.frequency.setValueAtTime(500, t);
      fl.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
      fl.frequency.exponentialRampToValueAtTime(700, t + dur);
      var gn = AC.createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(lvl, t + 0.025);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(fl); fl.connect(gn); gn.connect(out);
      o.start(t); o.stop(t + dur + 0.03);
      v.nodes.push(o, fl, gn);
    }
  }

  // --- Yew Elder: 72 bpm, eighth-note steps, 32-step cycle (2 bars of 4/4 x2) ---
  // Horn motif (tragic Celtic, D Dorian): degrees relative, with rests (-99)
  var YEW_HORN = [7, -99, 8, 7, 5, -99, 4, -99, 3, -99, 4, 5, 4, -99, 2, 0,
                  7, -99, 9, 8, 7, -99, 5, -99, 6, 5, 4, -99, 3, 2, 0, -99];
  var YEW_HORN_LEN = [2, 0, 1, 1, 2, 0, 2, 0, 2, 0, 1, 1, 2, 0, 1, 3,
                      2, 0, 1, 1, 2, 0, 2, 0, 1, 1, 2, 0, 1, 1, 4, 0];
  // countermelody: cello line answering in the gaps
  var YEW_CELLO = [-99, 0, -99, -99, -99, 2, -99, 1, -99, -99, 0, -99, -99, -1, -99, -99,
                   -99, 3, -99, -99, -99, 2, -99, 4, -99, -99, 1, -99, -99, 0, -99, -99];
  function yewStep(AC, s, t, e8, arc) {
    var bar = s % 32;
    // ritual war drums
    if (bar % 8 === 0) warDrum(AC, t, true);
    else if (bar % 8 === 3 || bar % 8 === 6) warDrum(AC, t, false);
    if (arc > 0.6 && (bar % 8 === 7)) warDrum(AC, t, false);
    // gnarled wood-percussion ostinato
    if (bar % 2 === 1) woodHit(AC, t, 0.3, bar % 4 === 3);
    if (arc > 0.35 && bar % 4 === 2) woodHit(AC, t + e8 * 0.5, -0.3, true);
    // cello countermelody
    var c = YEW_CELLO[bar];
    if (c !== -99) cello(AC, t, dor(c + 7, 0), e8 * 1.9, 0.07 + 0.03 * arc);
    // horn melody enters after intro (tension arc)
    if (arc > 0.2) {
      var h = YEW_HORN[bar];
      if (h !== -99) horn(AC, t, dor(h, 1), e8 * Math.max(1, YEW_HORN_LEN[bar]) * 0.95, 0.06 + 0.05 * arc);
    }
    // deep drone re-bow every 16 steps, D pedal with occasional C (Dorian colour)
    if (bar % 16 === 0) cello(AC, t, dor(bar === 16 && arc > 0.5 ? -1 : 0, -1), e8 * 16.2, 0.09);
  }

  // --- Black Skeleton: 144 bpm, sixteenth steps, 32-step cycle ---
  var SK_OST = [0, 7, 1, 7, 0, 7, 3, 7, 0, 7, 1, 7, 4, 3, 1, 0,
                0, 7, 1, 7, 0, 8, 7, 6, 5, 4, 3, 2, 1, 3, 1, 0];
  var SK_MEL = [-99, -99, -99, -99, -99, -99, -99, -99, 7, -99, 8, -99, 7, 6, -99, 5,
                -99, -99, -99, -99, -99, -99, -99, -99, 10, -99, 8, 7, -99, 6, 5, -99];
  function skelStep(AC, s, t, e16, arc) {
    var bar = s % 32;
    // driving timpani
    if (bar % 4 === 0) timpani(AC, t, bar % 16 < 8 ? phr(0, 0) : phr(4, -1) * 2, bar % 8 === 0);
    if (arc > 0.5 && bar % 8 === 6) timpani(AC, t, phr(0, 0), false);
    if (bar === 30 || bar === 31) timpani(AC, t, phr(4, -1) * 2, true);
    // metallic chain / anvil
    if (bar % 4 === 2) metalHit(AC, t, 'chain');
    if (bar % 8 === 4 && arc > 0.25) metalHit(AC, t, 'anvil');
    // rapid string / harpsichord ostinato (alternating timbre)
    ostinato(AC, t, phr(SK_OST[bar], 1), e16 * 0.9, bar % 2 === 1);
    // gothic choir swells at phrase starts
    if (bar === 0) choir(AC, t, [phr(0, 1), phr(2, 1), phr(4, 1)], e16 * 15, 0.035 + 0.02 * arc);
    if (bar === 16) choir(AC, t, [phr(3, 1), phr(5, 1), phr(7, 1)], e16 * 15, 0.035 + 0.025 * arc);
    // fierce low-brass stabs
    if (bar === 0 || bar === 6 || (arc > 0.4 && (bar === 16 || bar === 22)) || bar === 28) {
      brassStab(AC, t, [phr(0, 0), phr(4, 0), phr(0, 1)], e16 * 1.6, 0.07 + 0.03 * arc);
    }
    // high string counter-melody once tension rises
    if (arc > 0.3) {
      var m = SK_MEL[bar];
      if (m !== -99) ostinato(AC, t, phr(m, 2), e16 * 1.8, false);
    }
  }

  function startTheme(AC, kind) {
    getMix(AC);
    stopTheme(AC, true);
    theme = { kind: kind, AC: AC, step: 0, nextT: AC.currentTime + 0.08, startT: AC.currentTime, level: 0 };
    U.bossTheme = kind;
    U.bossStarts++;
  }
  function stopTheme(AC, immediate) {
    if (!theme) return;
    theme = null;
    U.bossTheme = null;
  }
  function themeTick(AC, kind, audible) {
    if (!kind) { if (theme) stopTheme(AC); return; }
    if (!theme || theme.kind !== kind || theme.AC !== AC) startTheme(AC, kind);
    if (!audible) { theme.nextT = Math.max(theme.nextT, AC.currentTime + 0.05); return; }
    var now = AC.currentTime;
    if (theme.nextT < now - 0.5) theme.nextT = now + 0.05;
    var horizon = now + 0.7;
    var guard = 0;
    while (theme.nextT < horizon && guard++ < 24) {
      var elapsed = theme.nextT - theme.startT;
      // tension arc: 0..1 over ~24 s, cycling gently with a release
      var cyc = (elapsed % 48) / 48;
      var arc = cyc < 0.75 ? cyc / 0.75 : 1 - (cyc - 0.75) / 0.25 * 0.5;
      if (theme.kind === 'yew') {
        var e8 = 60 / 72 / 2;
        yewStep(AC, theme.step, theme.nextT, e8, arc);
        theme.nextT += e8;
      } else {
        var e16 = 60 / 144 / 4;
        skelStep(AC, theme.step, theme.nextT, e16, arc);
        theme.nextT += e16;
      }
      theme.step++;
      U.bossEvents[theme.kind]++;
    }
  }

  // ============================================================================
  // PUBLIC API
  // ============================================================================
  U.setBoss = function (kind) {
    if (kind == null || kind === 'auto') { U.manualBoss = undefined; return true; }
    if (kind === 'none' || kind === false || kind === 'off') { U.manualBoss = null; return true; }
    kind = String(kind).toLowerCase();
    if (kind === 'treeman' || kind === 'elder' || kind === 'yew_elder') kind = 'yew';
    if (kind === 'black_skeleton' || kind === 'blackskel' || kind === 'skel') kind = 'skeleton';
    if (BOSSES.indexOf(kind) < 0) return false;
    U.manualBoss = kind;
    return true;
  };
  U.setRegion = function (r) {
    if (r == null || r === 'auto') { U.manualRegion = null; return true; }
    r = String(r).toLowerCase();
    if (REGIONS.indexOf(r) < 0) return false;
    U.manualRegion = r;
    return true;
  };

  // ============================================================================
  // SCHEDULER: one 450 ms timer
  // ============================================================================
  var duck = 1;
  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      var t = nowMs();
      // detection
      var auto = null;
      try { auto = detectRegion(); } catch (e) { ERR('region', e); }
      U.autoRegion = auto;
      var region = U.manualRegion || auto;
      U.region = region;
      U.regionSource = U.manualRegion ? 'manual' : auto ? 'auto' : 'none';
      var ab = null;
      try { ab = detectBoss(); } catch (e) { ERR('boss', e); }
      U.autoBoss = ab;
      var boss = U.manualBoss !== undefined ? U.manualBoss : ab;
      U.boss = boss;
      U.bossSource = U.manualBoss !== undefined ? 'manual' : ab ? 'auto' : 'none';

      var playing = inGame();
      var uw = isSubmerged();
      var dim = inOtherDim() || isInsideTardis();
      var under = isUnderground();
      var ufo = isUfoBattleActive();
      var sfx = getSfxScale(), mus = getMusicScale();
      U.suppressed = !playing ? 'paused' : dim ? 'dimension' : uw ? 'underwater' : under ? 'underground' : ufo ? 'ufo' : null;

      var ambLevel = (!playing || dim || uw || under) ? 0 : sfx * clamp(0.55 + 0.45 * mus, 0.55, 1.25);
      if (ufo) ambLevel *= 0.35;
      var bossLevel = (!playing || dim) ? 0 : mus * (uw ? 0.45 : 1) * (ufo ? 0.25 : 1);

      if (!AC) return;
      prune(AC.currentTime || 0);

      // boss theme
      var wantBoss = boss && bossLevel > 0 ? boss : null;
      themeTick(AC, boss && playing && !dim ? boss : null, !!wantBoss);
      if (bossBus) setParam(bossBus.gain, bossLevel, AC, 0.6);

      // ambience ducking under boss theme
      var duckTarget = (theme && wantBoss) ? 0.2 : 1;
      duck += (duckTarget - duck) * 0.35;
      U.ambienceDuck = duck;
      if (ambBus) setParam(ambBus.gain, duck, AC, 0.5);

      // region beds with smooth crossfade
      for (var i = 0; i < REGIONS.length; i++) {
        var r = REGIONS[i];
        var active = r === region;
        var b = beds[r];
        if (active && !b && ambLevel > 0) b = buildBed(AC, r);
        if (!b) { U.regionGain[r] = 0; continue; }
        var target = active ? b.level * ambLevel : 0;
        // Ice Wall edge transition: outer_space bed swells in as you approach the edge
        if (r === 'outer_space' && !active && region !== 'outer_space' && U.iceEdge > 0.05 && !U.manualRegion) {
          target = b.level * ambLevel * U.iceEdge * 0.8;
        }
        setParam(b.gain.gain, Math.max(0.0001, target), AC, active ? 1.1 : 1.4);
        b.gainTarget = target;
        U.regionGain[r] = target;
        if (!active && target <= 0) {
          b.silentSince = b.silentSince || t;
          if (t - b.silentSince > 6000) killBed(r);
        } else b.silentSince = 0;
      }
      // edge bed needs to exist for the transition
      if (!U.manualRegion && region !== 'outer_space' && U.iceEdge > 0.05 && !beds.outer_space && ambLevel > 0) buildBed(AC, 'outer_space');

      var cuesAllowed = ambLevel > 0 && !ufo && !stormHeavy() && !(theme && wantBoss);
      cueTick(region, t, cuesAllowed);
    } catch (e) { ERR('tick', e); }
  }
  U.tick = tick;

  var mainTimer = null;
  function stopTimers() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
    for (var i = 0; i < REGIONS.length; i++) killBed(REGIONS[i]);
    stopTheme();
    for (var j = live.length - 1; j >= 0; j--) release(live[j]);
  }
  U.stopTimers = stopTimers;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 365, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err, ticks: U.ticks,
      region: U.region, autoRegion: U.autoRegion, manualRegion: U.manualRegion, regionSource: U.regionSource,
      boss: U.boss, autoBoss: U.autoBoss, manualBoss: U.manualBoss === undefined ? 'auto' : U.manualBoss,
      bossSource: U.bossSource, bossTheme: U.bossTheme, ambienceDuck: U.ambienceDuck, iceEdge: U.iceEdge,
      regionGain: { oak_village: U.regionGain.oak_village, black_castle: U.regionGain.black_castle, snowdonia: U.regionGain.snowdonia, outer_space: U.regionGain.outer_space },
      beds: Object.keys(beds), cues: U.cues, bossEvents: U.bossEvents, bossStarts: U.bossStarts,
      suppressed: U.suppressed, phase: getDayPhase()
    };
  };

  try {
    mainTimer = WIN.setInterval(tick, 450);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
