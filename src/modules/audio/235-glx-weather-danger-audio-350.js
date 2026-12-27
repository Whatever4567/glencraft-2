
/* GLX weather-danger-audio-350: Living Scottish Weather Audio, Night Mob Proximity Tension,
   Crisp Surface Footsteps & Subtle Armour Clinks.
   Strictly additive module. Pure WebAudio, zero external fetches, zero rAF, zero per-frame work,
   voice cap <= 10. Protective chain: 35 Hz HPF -> soft compressor -> 7.2 kHz LPF ceiling.
   Reads window.__weatherState (type/intensity/sheltered), surface blocks via getB/T, player via P.
   Off-switches: ?noWeatherDanger350=1 (or bare ?noWeatherDanger350),
                 window.__noWeatherDanger350, localStorage.glen_noweatherdanger350 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__weatherDanger350) return;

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
        if (k.toLowerCase() === 'noweatherdanger350') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noweatherdanger350') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noWeatherDanger350 || storeOff()) {
    var noop = function () { return false; };
    WIN.__weatherDanger350 = {
      on: 0, off: 1, err: null, ver: 350, cap: 10, live: 0, peakLive: 0, dropped: 0,
      rainDrops: 0, thunders: 0, steps: 0, clinks: 0, tension: 0, timers: 0,
      playRainDrop: noop, playThunder: noop, playFootstep: noop, playArmourClink: noop,
      weatherTick: noop, threatTick: noop, stepTick: noop, isUnderground: function () { return false; },
      stopTimers: noop, status: function () { return { on: 0, off: 1 }; }
    };
    return;
  }

  var CAP = 10;
  var U = WIN.__weatherDanger350 = {
    on: 1, off: 0, err: null, ver: 350, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    rainDrops: 0, rainSurface: null, thunders: 0, steps: 0, stepsBySurface: {}, clinks: 0,
    tension: 0, tensionOn: 0, threatCount: 0, threatDist: null, routedTo: null, timers: 0,
    hookedStep: 0, hookedFoley: 0, ufoSkips: 0
  };
  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = +v; if (!isFinite(v)) v = lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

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
    var AC = g('AC');
    if (!AC || typeof AC.createGain !== 'function') return null;
    if (AC.state === 'suspended' && typeof AC.resume === 'function') { try { AC.resume(); } catch (_) {} }
    return AC;
  }
  function isMuted() {
    var SET = g('SET');
    if (SET && (SET.muted === true || SET.muted === 1)) return true;
    var m = g('master');
    if (m && m.gain && typeof m.gain.value === 'number' && m.gain.value <= 0.0001) return true;
    return false;
  }
  function sfxVol() {
    if (isMuted()) return 0;
    var SET = g('SET');
    var v = (SET && typeof SET.sfx === 'number') ? clamp(SET.sfx, 0, 1) : 0.7;
    return v <= 0.001 ? 0 : v;
  }
  function musicVol() {
    if (isMuted()) return 0;
    var SET = g('SET');
    var v = (SET && typeof SET.music === 'number') ? clamp(SET.music, 0, 1) : 0.6;
    return v <= 0.001 ? 0 : v;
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

  // ---------------- shared resources & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var live = [];

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.5);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 48271, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    pinkBuf = b; resAC = AC;
    return b;
  }

  function getBus(AC) {
    var m = g('master');
    var dest = (m && typeof m.connect === 'function') ? m : AC.destination;
    if (busIn && busAC === AC) {
      if (!busToMaster && m && typeof m.connect === 'function') {
        try { busOut.disconnect(); busOut.connect(m); busToMaster = true; U.routedTo = 'master'; } catch (_) {}
      }
      return busIn;
    }
    try {
      var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 35; hp.Q.value = 0.7;
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200; lp.Q.value = 0.65;
      var out = AC.createGain(); out.gain.value = 0.92;
      if (typeof AC.createDynamicsCompressor === 'function') {
        var comp = AC.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 3.5;
        comp.attack.value = 0.008; comp.release.value = 0.18;
        hp.connect(comp); comp.connect(lp);
      } else hp.connect(lp);
      lp.connect(out);
      out.connect(dest);
      busAC = AC; busIn = hp; busOut = out;
      busToMaster = (dest === m && !!m);
      U.routedTo = busToMaster ? 'master' : 'destination';
      return busIn;
    } catch (e) { ERR('bus', e); return dest; }
  }

  function pruneVoices(now) {
    var i = 0;
    while (i < live.length) { if (live[i].end <= now) live.splice(i, 1); else i++; }
    U.live = live.length;
  }
  // The sustained tension bed is not counted against the one-shot cap.
  function claimVoice(AC, durSec) {
    var now = AC.currentTime || 0;
    pruneVoices(now);
    if (live.length >= CAP) { U.dropped++; return null; }
    live.push({ end: now + Math.max(0.05, durSec) + 0.05 });
    U.live = live.length;
    if (U.live > U.peakLive) U.peakLive = U.live;
    return true;
  }
  function makePanner(AC, pan) {
    var p = clamp(pan || 0, -0.9, 0.9);
    if (typeof AC.createStereoPanner === 'function') {
      var sp = AC.createStereoPanner();
      sp.pan.value = p;
      return sp;
    }
    var n = AC.createGain(); n.gain.value = 1;
    return n;
  }
  function env(p, t, a, hold, rel, peak) {
    peak = Math.max(0.0003, peak);
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(peak, t + Math.max(0.001, a));
    if (hold > 0) p.setValueAtTime(peak, t + a + hold);
    p.exponentialRampToValueAtTime(0.0001, t + a + hold + Math.max(0.005, rel));
  }
  function tone(AC, dest, o) {
    var osc = AC.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), o.t + o.dur);
    var gn = AC.createGain();
    env(gn.gain, o.t, o.a == null ? 0.003 : o.a, o.hold || 0, o.rel == null ? o.dur : o.rel, o.peak);
    var node = osc;
    if (o.filt) {
      var f = AC.createBiquadFilter(); f.type = o.filt; f.frequency.value = o.ff || 1000; if (o.q) f.Q.value = o.q;
      node.connect(f); node = f;
    }
    node.connect(gn); gn.connect(dest);
    osc.start(o.t);
    try { osc.stop(o.t + (o.a || 0.003) + (o.hold || 0) + (o.rel == null ? o.dur : o.rel) + 0.03); } catch (_) {}
  }
  function noiseBurst(AC, dest, o) {
    var s = AC.createBufferSource();
    s.buffer = getPink(AC); s.loop = true;
    var f = AC.createBiquadFilter(); f.type = o.filt || 'bandpass'; f.frequency.value = o.ff || 1000; if (o.q) f.Q.value = o.q;
    if (o.ff1) { f.frequency.setValueAtTime(o.ff, o.t); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff1), o.t + o.dur); }
    var gn = AC.createGain();
    env(gn.gain, o.t, o.a == null ? 0.002 : o.a, o.hold || 0, o.rel == null ? o.dur : o.rel, o.peak);
    s.connect(f); f.connect(gn); gn.connect(dest);
    try { s.start(o.t, Math.random() * 1.5); } catch (_) { s.start(o.t); }
    try { s.stop(o.t + (o.a || 0.002) + (o.hold || 0) + (o.rel == null ? o.dur : o.rel) + 0.03); } catch (_) {}
  }

  // ---------------- surface detection (getB / T under the player) ----------------
  function surfaceBlock() {
    try {
      var P = g('P'), getB = g('getB');
      if (!P || typeof P.x !== 'number' || typeof getB !== 'function') return null;
      var x = Math.floor(P.x), z = Math.floor(P.z);
      for (var dy = 0; dy <= 2; dy++) {
        var b = getB(x, Math.floor(P.y - 0.1) - dy, z);
        if (typeof b === 'number' && b !== 0) return b;
      }
    } catch (_) {}
    return null;
  }
  function surfaceClass(b, mat) {
    var T = g('T') || {};
    if (typeof mat === 'string') {
      if (mat === 'grass' || mat === 'leaves' || mat === 'wool') return 'soft';
      if (mat === 'wood') return 'wood';
      if (mat === 'sand' || mat === 'dirt') return 'earth';
      if (mat === 'water') return 'water';
      if (mat === 'stone' || mat === 'glass') return 'stone';
    }
    if (b == null) return 'earth';
    if (b === (T.WATER == null ? 5 : T.WATER)) return 'water';
    if (b === (T.GRASS == null ? 1 : T.GRASS) || b === (T.HEATHER == null ? 4 : T.HEATHER) || b === T.FARM || b === T.LEAVES) return 'soft';
    if (b === (T.PLANKS == null ? 10 : T.PLANKS) || b === (T.LOG == null ? 8 : T.LOG)) return 'wood';
    if (b === (T.SAND == null ? 6 : T.SAND) || b === (T.DIRT == null ? 2 : T.DIRT) || b === (T.PEAT == null ? 7 : T.PEAT) || b === T.MUD) return 'earth';
    return 'stone';
  }
  U.surfaceClass = surfaceClass;

  // ---------------- 1) LIVING SCOTTISH WEATHER AUDIO ----------------
  function weather() {
    var WS = WIN.__weatherState;
    if (WS && typeof WS === 'object') return WS;
    var WA = WIN.__weatherAmb;
    if (WA && WA.S) return { type: WA.S.type, intensity: WA.S.inten, sheltered: (WA.S.shel || 0) > 0.5 };
    return null;
  }

  // Single droplet tap. stone: crisp subtle resonant tap (1.6-3.2 kHz ping + tiny tick).
  // soft (heather/grass): muted, dull low-mid pat with no ring.
  function playRainDrop(surface, opts) {
    try {
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;
      var o = opts || {};
      if (!claimVoice(AC, 0.25)) return false;
      var bus = getBus(AC);
      var t = (AC.currentTime || 0) + 0.005;
      var inten = clamp(o.inten == null ? 0.6 : o.inten, 0, 1);
      var lvl = sv * (typeof o.gain === 'number' ? o.gain : 1) * rnd(0.7, 1.0);
      var pn = makePanner(AC, typeof o.pan === 'number' ? o.pan : rnd(-0.8, 0.8));
      pn.connect(bus);
      if (surface === 'stone' || surface === 'wood') {
        var f = surface === 'wood' ? rnd(900, 1500) : rnd(1700, 3100);
        tone(AC, pn, { t: t, type: 'sine', f0: f, f1: f * 0.82, dur: 0.05, a: 0.0015, rel: surface === 'wood' ? 0.035 : 0.055, peak: 0.055 * lvl });
        noiseBurst(AC, pn, { t: t, dur: 0.012, filt: 'bandpass', ff: Math.min(5200, f * 1.3), q: 2.5, a: 0.001, rel: 0.012, peak: 0.03 * lvl });
      } else if (surface === 'water') {
        var fw = rnd(600, 1200);
        tone(AC, pn, { t: t, type: 'sine', f0: fw, f1: fw * 1.6, dur: 0.06, a: 0.003, rel: 0.05, peak: 0.045 * lvl });
      } else {
        // heather / grass / earth: soft muted pat, lowpassed, no resonance tail
        noiseBurst(AC, pn, { t: t, dur: 0.03, filt: 'lowpass', ff: 1100, ff1: 500, q: 0.7, a: 0.003, rel: 0.03, peak: 0.05 * lvl * (0.8 + 0.3 * inten) });
        tone(AC, pn, { t: t, type: 'sine', f0: rnd(260, 380), f1: 180, dur: 0.03, a: 0.003, rel: 0.025, peak: 0.018 * lvl });
      }
      U.rainDrops++;
      U.rainSurface = surface;
      return true;
    } catch (e) { ERR('drop', e); return false; }
  }
  U.playRainDrop = playRainDrop;

  // Distant rolling Scottish thunder: 45-240 Hz filtered multi-stage roll (3-4 overlapping swells).
  function playThunder(opts) {
    try {
      if (isUnderground()) return false;
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;
      var o = opts || {};
      var dur = clamp(o.dur || rnd(4.5, 7.0), 3.0, 8.0);
      if (!claimVoice(AC, dur)) return false;
      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.02;
      var lvl = sv * (typeof o.gain === 'number' ? o.gain : 0.22);
      var pn = makePanner(AC, typeof o.pan === 'number' ? o.pan : rnd(-0.6, 0.6));
      pn.connect(bus);
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.8;
      var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 45; hp.Q.value = 0.7;
      lp.connect(hp); hp.connect(pn);
      var stages = 3 + (Math.random() < 0.5 ? 1 : 0);
      for (var i = 0; i < stages; i++) {
        var at = t0 + i * rnd(0.55, 1.1);
        var sd = dur * rnd(0.45, 0.7);
        var amp = lvl * (i === 0 ? 1.0 : rnd(0.45, 0.8)) * (1 - i * 0.12);
        var s = AC.createBufferSource();
        s.buffer = getPink(AC); s.loop = true;
        var bp = AC.createBiquadFilter(); bp.type = 'lowpass';
        bp.frequency.setValueAtTime(rnd(150, 230), at);
        bp.frequency.exponentialRampToValueAtTime(rnd(60, 95), at + sd);
        bp.Q.value = 1.1;
        var gn = AC.createGain();
        env(gn.gain, at, sd * rnd(0.08, 0.2), sd * 0.15, sd * 0.7, Math.max(0.001, amp));
        s.connect(bp); bp.connect(gn); gn.connect(lp);
        try { s.start(at, Math.random() * 1.2); } catch (_) { s.start(at); }
        try { s.stop(at + sd + 0.05); } catch (_) {}
        tone(AC, lp, { t: at, type: 'sine', f0: rnd(52, 68), f1: rnd(38, 46), dur: sd, a: sd * 0.15, hold: sd * 0.2, rel: sd * 0.6, peak: Math.max(0.001, amp * 0.55) });
      }
      U.thunders++;
      return true;
    } catch (e) { ERR('thunder', e); return false; }
  }
  U.playThunder = playThunder;

  var nextDropAt = 0, nextThunderAt = 0;
  function weatherTick() {
    try {
      if (!inGame()) return;
      var WS = weather();
      if (!WS) return;
      var type = WS.type;
      var inten = clamp(WS.intensity == null ? WS.inten : WS.intensity, 0, 1);
      var raining = (type === 'rain' || type === 'storm') && inten > 0.03;
      if (!raining) return;
      var now = Date.now();
      var under = isUnderground();
      var sheltered = !!WS.sheltered;
      if (!under && now >= nextDropAt) {
        var surf = surfaceClass(surfaceBlock());
        var n = 1 + Math.floor(inten * 3) + (type === 'storm' ? 1 : 0);
        var gain = sheltered ? 0.45 : 1;
        for (var i = 0; i < n; i++) playRainDrop(surf, { inten: inten, gain: gain });
        nextDropAt = now + rnd(90, 260) / (0.5 + inten);
      }
      if ((type === 'storm' || inten > 0.75) && !under && now >= nextThunderAt) {
        playThunder();
        nextThunderAt = now + rnd(14000, 32000);
      } else if (nextThunderAt === 0) {
        nextThunderAt = now + rnd(6000, 14000);
      }
    } catch (e) { ERR('weatherTick', e); }
  }
  U.weatherTick = weatherTick;

  // ---------------- 2) NIGHT MOB PROXIMITY TENSION ----------------
  var HOSTILE_KINDS = { spider: 1, nspider: 1, skeleton: 1, blackskel: 1, zombie: 1, creeper: 1, treeman: 1, hound: 1 };
  var bed = null;

  function isNight() {
    try {
      var WA = WIN.__weatherAmb;
      if (WA && WA.S && typeof WA.S.night === 'number') return WA.S.night > 0.5;
      var nt = g('nightT');
      if (typeof nt === 'number') return nt > 0.5;
      var isN = g('isNight');
      if (typeof isN === 'boolean') return isN;
      if (typeof isN === 'function') return !!isN();
      var dn = g('dayNight');
      if (typeof dn === 'number') return dn > 0.5;
    } catch (_) {}
    return true; // unknown: rely on hostile presence
  }

  function scanThreats() {
    var P = g('P'), mobs = g('mobs');
    var res = { count: 0, nearest: Infinity };
    if (!P || typeof P.x !== 'number' || !Array.isArray(mobs)) return res;
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (!m || !m.g || !m.g.position) continue;
      if (typeof m.hp === 'number' && m.hp <= 0) continue;
      var hostile = m.hostile === true || m.hostile === 1 || HOSTILE_KINDS[m.kind] === 1;
      if (!hostile || m.kind === 'clansman' || m.tamed) continue;
      var q = m.g.position;
      var d = Math.hypot(q.x - P.x, (q.y || 0) - (P.y || 0), q.z - P.z);
      if (d <= 26) { res.count++; if (d < res.nearest) res.nearest = d; }
    }
    return res;
  }

  function ensureBed(AC) {
    if (bed && bed.AC === AC) return bed;
    var bus = getBus(AC);
    var gain = AC.createGain(); gain.gain.value = 0.0001;
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.9;
    // dark low cello-like tone: detuned saws through lowpass + fifth + sub sine, slow bow pulse
    var cello = AC.createOscillator(); cello.type = 'sawtooth'; cello.frequency.value = 65.41; // C2
    var cello2 = AC.createOscillator(); cello2.type = 'sawtooth'; cello2.frequency.value = 65.41 * 1.006;
    var fifth = AC.createOscillator(); fifth.type = 'triangle'; fifth.frequency.value = 98.0; // G2
    var sub = AC.createOscillator(); sub.type = 'sine'; sub.frequency.value = 32.7;
    var gC = AC.createGain(); gC.gain.value = 0.5;
    var gC2 = AC.createGain(); gC2.gain.value = 0.35;
    var gF = AC.createGain(); gF.gain.value = 0.22;
    var gS = AC.createGain(); gS.gain.value = 0.6;
    cello.connect(gC); cello2.connect(gC2); fifth.connect(gF);
    gC.connect(lp); gC2.connect(lp); gF.connect(lp);
    sub.connect(gS); gS.connect(gain);
    var pulse = AC.createGain(); pulse.gain.value = 0.8;
    var lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.9;
    var lfoG = AC.createGain(); lfoG.gain.value = 0.2;
    lfo.connect(lfoG); lfoG.connect(pulse.gain);
    lp.connect(pulse); pulse.connect(gain);
    gain.connect(bus);
    var t = AC.currentTime || 0;
    cello.start(t); cello2.start(t); fifth.start(t); sub.start(t); lfo.start(t);
    bed = { AC: AC, gain: gain, oscs: [cello, cello2, fifth, sub, lfo] };
    return bed;
  }

  function setTension(AC, target) {
    var b = ensureBed(AC);
    var t = AC.currentTime || 0;
    try {
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setTargetAtTime(Math.max(0.0001, target), t, target > U.tension ? 1.6 : 2.6);
    } catch (_) { b.gain.gain.value = Math.max(0.0001, target); }
    U.tension = target;
    U.tensionOn = target > 0.0005 ? 1 : 0;
  }

  function threatTick() {
    try {
      var mv = musicVol();
      var AC = getAC();
      if (!AC) return;
      var target = 0;
      var th = scanThreats();
      U.threatCount = th.count;
      U.threatDist = isFinite(th.nearest) ? +th.nearest.toFixed(1) : null;
      var blocked = mv <= 0 || !inGame() || isUnderground() || !isNight();
      if (!blocked && isUfoBattleActive()) { blocked = true; U.ufoSkips++; }
      if (!blocked && th.count > 0) {
        var prox = clamp(1 - th.nearest / 26, 0, 1);
        var crowd = clamp(0.75 + 0.12 * (th.count - 1), 0.75, 1.15);
        // ~-24 dB peak (0.063) scaled by music volume, proximity and crowd
        target = 0.063 * mv * (0.35 + 0.65 * prox) * crowd;
      }
      if (target > 0 || bed) setTension(AC, target);
    } catch (e) { ERR('threat', e); }
  }
  U.threatTick = threatTick;

  // ---------------- 3) CRISP SURFACE FOOTSTEPS & SUBTLE ARMOUR CLINKS ----------------
  function isArmoured() {
    try {
      var a = g('armour');
      if (a && typeof a.length === 'number') {
        for (var i = 0; i < a.length; i++) if (a[i]) return true;
      }
    } catch (_) {}
    return false;
  }

  function playArmourClink(opts) {
    try {
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;
      if (!claimVoice(AC, 0.3)) return false;
      var o = opts || {};
      var bus = getBus(AC);
      var t = (AC.currentTime || 0) + 0.02;
      var lvl = sv * (typeof o.gain === 'number' ? o.gain : 0.5);
      var pn = makePanner(AC, typeof o.pan === 'number' ? o.pan : rnd(-0.15, 0.15));
      pn.connect(bus);
      var p = rnd(0.94, 1.07);
      if (Math.random() < 0.6) {
        // crisp metallic link tick: short inharmonic partials, quiet
        var parts = [[2480, 0.030, 0.10], [3760, 0.018, 0.075], [5310, 0.010, 0.05]];
        for (var i = 0; i < parts.length; i++) {
          tone(AC, pn, { t: t, type: 'sine', f0: parts[i][0] * p, dur: 0.02, a: 0.001, rel: parts[i][2], peak: parts[i][1] * lvl });
        }
      }
      // leather strap settle
      noiseBurst(AC, pn, { t: t, dur: 0.06, filt: 'bandpass', ff: rnd(700, 1100), ff1: 500, q: 1.6, a: 0.008, rel: 0.05, peak: 0.035 * lvl });
      U.clinks++;
      return true;
    } catch (e) { ERR('clink', e); return false; }
  }
  U.playArmourClink = playArmourClink;

  var lastStepAt = 0, lastClinkAt = 0, stepCount = 0;
  function playFootstep(surface, opts) {
    try {
      var sv = sfxVol();
      if (sv <= 0) return false;
      var now = Date.now();
      if (now - lastStepAt < 170) return false; // natural cooldown, no spam
      var AC = getAC();
      if (!AC) return false;
      if (!claimVoice(AC, 0.35)) return false;
      lastStepAt = now;
      var o = opts || {};
      var surf = surface || surfaceClass(surfaceBlock(), o.mat);
      if (g('swimming')) surf = 'water';
      var bus = getBus(AC);
      var t = (AC.currentTime || 0) + 0.004;
      var spd = clamp(o.speed == null ? 1 : o.speed, 0.4, 1.6);
      var lvl = sv * (typeof o.gain === 'number' ? o.gain : 0.55) * spd * rnd(0.88, 1.08);
      stepCount++;
      var pn = makePanner(AC, (stepCount % 2 ? -1 : 1) * rnd(0.06, 0.16));
      pn.connect(bus);
      if (surf === 'stone') {
        // stone crunch: short gritty knock + scattered grit grains
        tone(AC, pn, { t: t, type: 'sine', f0: rnd(150, 190), f1: 80, dur: 0.06, a: 0.002, rel: 0.055, peak: 0.13 * lvl });
        noiseBurst(AC, pn, { t: t, dur: 0.035, filt: 'bandpass', ff: rnd(1800, 2600), ff1: 1200, q: 1.3, a: 0.001, rel: 0.035, peak: 0.11 * lvl });
        for (var i = 0; i < 3; i++) {
          noiseBurst(AC, pn, { t: t + rnd(0.012, 0.06), dur: 0.008, filt: 'bandpass', ff: rnd(2400, 4200), q: 3.5, a: 0.001, rel: 0.01, peak: rnd(0.025, 0.05) * lvl });
        }
      } else if (surf === 'soft') {
        // grass / heather brush: soft swish with gentle low body
        noiseBurst(AC, pn, { t: t, dur: 0.09, filt: 'bandpass', ff: rnd(900, 1400), ff1: 600, q: 0.8, a: 0.012, rel: 0.08, peak: 0.10 * lvl });
        tone(AC, pn, { t: t, type: 'sine', f0: rnd(110, 140), f1: 70, dur: 0.06, a: 0.004, rel: 0.05, peak: 0.07 * lvl });
      } else if (surf === 'wood') {
        // wood thud: hollow resonant knock
        tone(AC, pn, { t: t, type: 'sine', f0: rnd(170, 210), f1: 95, dur: 0.08, a: 0.002, rel: 0.08, peak: 0.15 * lvl });
        tone(AC, pn, { t: t, type: 'triangle', f0: rnd(380, 460), f1: 300, dur: 0.05, a: 0.002, rel: 0.05, peak: 0.05 * lvl, filt: 'bandpass', ff: 420, q: 3 });
        noiseBurst(AC, pn, { t: t, dur: 0.02, filt: 'lowpass', ff: 1400, q: 0.8, a: 0.001, rel: 0.02, peak: 0.06 * lvl });
      } else if (surf === 'water') {
        // shallow water splash: short plunge + droplet scatter
        noiseBurst(AC, pn, { t: t, dur: 0.14, filt: 'bandpass', ff: rnd(1200, 1800), ff1: 500, q: 0.9, a: 0.006, rel: 0.13, peak: 0.12 * lvl });
        tone(AC, pn, { t: t, type: 'sine', f0: 140, f1: 60, dur: 0.1, a: 0.004, rel: 0.09, peak: 0.08 * lvl });
        for (var j = 0; j < 3; j++) {
          var fd = rnd(700, 1600);
          tone(AC, pn, { t: t + rnd(0.04, 0.16), type: 'sine', f0: fd, f1: fd * 1.6, dur: 0.04, a: 0.003, rel: 0.035, peak: rnd(0.015, 0.035) * lvl });
        }
      } else {
        // earth / sand: dull soft thud with muted scuff
        tone(AC, pn, { t: t, type: 'sine', f0: rnd(120, 150), f1: 65, dur: 0.06, a: 0.003, rel: 0.055, peak: 0.11 * lvl });
        noiseBurst(AC, pn, { t: t, dur: 0.05, filt: 'lowpass', ff: 1000, ff1: 450, q: 0.8, a: 0.004, rel: 0.045, peak: 0.08 * lvl });
      }
      U.steps++;
      U.stepsBySurface[surf] = (U.stepsBySurface[surf] || 0) + 1;
      U.lastStepSurface = surf;
      if (isArmoured() && now - lastClinkAt > 520 && Math.random() < 0.7) {
        lastClinkAt = now;
        playArmourClink({ gain: 0.45 * spd });
      }
      return true;
    } catch (e) { ERR('step', e); return false; }
  }
  U.playFootstep = playFootstep;

  // Wrap playSound 'step' (the original step still plays underneath; we only add the surface layer)
  function currentPS() {
    var a = g('playSound');
    if (typeof a === 'function') return a;
    return typeof WIN.playSound === 'function' ? WIN.playSound : null;
  }
  function hookStep() {
    try {
      var ps = currentPS();
      if (!ps || ps.__weatherDanger350) return false;
      var w = function (kind, vol, pan, mat) {
        var r = ps.apply(this, arguments);
        try {
          if (kind === 'step' && (vol == null || +vol > 0.05)) {
            playFootstep(surfaceClass(surfaceBlock(), mat), { speed: vol == null ? 1 : +vol, mat: mat });
          }
        } catch (e) { ERR('stepHook', e); }
        return r;
      };
      w.__weatherDanger350 = 1; w.__orig = ps;
      try { playSound = w; } catch (_) {}
      try { if (WIN.playSound === ps) WIN.playSound = w; } catch (_) {}
      U.hookedStep = 1;
      return true;
    } catch (e) { ERR('hookStep', e); return false; }
  }
  U.hookStep = hookStep;

  // Newer player foley can skip the old 'step' sound; listen to its gait hook when present.
  function hookFoley() {
    try {
      var H = WIN.__glxAniHooks;
      if (!H || typeof H.on !== 'function' || U.hookedFoley) return false;
      H.on('footstep', function () {
        try { playFootstep(); } catch (e) { ERR('foley', e); } // 170 ms cooldown prevents doubling with 'step'
      });
      U.hookedFoley = 1;
      return true;
    } catch (e) { ERR('hookFoley', e); return false; }
  }

  // Distance-based fallback: if the player moved > 1.6 blocks and no step trigger reached us
  // for > 700 ms, add the layer ourselves (covers skipped old step sounds).
  var lastPX = null, lastPZ = null, distAcc = 0;
  function stepTick() {
    try {
      if (!U.hookedStep) hookStep();
      if (!U.hookedFoley) hookFoley();
      if (!inGame()) return;
      var P = g('P');
      if (!P || typeof P.x !== 'number') return;
      if (lastPX != null) {
        var d = Math.hypot(P.x - lastPX, P.z - lastPZ);
        if (d < 3) distAcc += d;
      }
      lastPX = P.x; lastPZ = P.z;
      if (distAcc >= 1.6) {
        distAcc = 0;
        var grounded = P.onGround !== false && !g('flying');
        if (grounded && Date.now() - lastStepAt > 700) playFootstep(null, { speed: g('sprinting') ? 1.15 : 1 });
      }
    } catch (e) { ERR('stepTick', e); }
  }
  U.stepTick = stepTick;

  // ---------------- schedulers (intervals only, zero rAF) ----------------
  var tWeather = null, tThreat = null, tStep = null;
  function startTimers() {
    hookStep();
    hookFoley();
    tWeather = WIN.setInterval(weatherTick, 120);
    tThreat = WIN.setInterval(threatTick, 2000);
    tStep = WIN.setInterval(stepTick, 100);
    U.timers = 3;
  }
  U.stopTimers = function () {
    if (tWeather) { WIN.clearInterval(tWeather); tWeather = null; }
    if (tThreat) { WIN.clearInterval(tThreat); tThreat = null; }
    if (tStep) { WIN.clearInterval(tStep); tStep = null; }
    U.timers = 0;
    return true;
  };
  U.status = function () {
    var AC = g('AC');
    pruneVoices(AC ? AC.currentTime : 0);
    return {
      on: U.on, off: U.off, err: U.err, live: live.length, peakLive: U.peakLive, dropped: U.dropped,
      rainDrops: U.rainDrops, rainSurface: U.rainSurface, thunders: U.thunders, steps: U.steps,
      stepsBySurface: U.stepsBySurface, clinks: U.clinks, tension: U.tension, tensionOn: U.tensionOn,
      threatCount: U.threatCount, threatDist: U.threatDist, routedTo: U.routedTo
    };
  };

  startTimers();
})(typeof window !== 'undefined' ? window : this);
