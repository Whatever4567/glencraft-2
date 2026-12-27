
/* GLX audio-boss-castles-374: Boss Combat Themes (Phase 1 / Phase 2 / Victory) & Skeleton Castle Interior Dread (Pack 8).
   1) Ancient Yew Elder Boss ('yew_boss', D Dorian, 72 BPM Phase 1 -> urgent 144 BPM double-time feel in Phase 2 below 50% HP):
      deep Celtic war-drums (bodhran / taiko skin thump 95 -> 44 Hz + rim accent), bowed low-drone pulse (D2 / A2 saw + triangle,
      lowpassed, breathing swell), creaking ancient-timber percussion (hollow oak groan + dry wood crack), haunting modal
      horn / flute phrases (D4 E4 F4 A4 B4 C5). Phase 2: heavier double-time war-drum groove, sharper timber, richer horn fifths.
      Victory: warm ancient Celtic D-major / A-major open-fifth bloom with soft harp-bell release.
   2) Black Skeleton Boss ('skeleton_boss', E Phrygian, 144 BPM -> relentless Phase 2 below 50% HP):
      iron-anvil percussion (inharmonic metallic clang partials on offbeats / downbeats), driving low-brass / cello ostinato
      (E2 F2 G2 B2 E3 eighth-note figure), storm-tension swells. Phase 2: anvil double-hits, heavier sub-brass octaves,
      heightened storm swells. Victory: dramatic dark-to-triumphant E-major / B-major brass & bronze-bell resolution.
   3) Skeleton Castle Interior Dread ('castle_dread'): hollow stereo battlement wind (dual bandpass sweeps), rare distant
      iron-chain / portcullis resonances (every 14-28 s, stereo-panned), low brooding E2 / B2 stone drone.
      Ducks to 10% whenever a boss theme is active.
   Coordination with glx-audio-bosses-realms-365 (never doubles it): while 365 is active and playing, 374 layers only its
   signature elements in harmonic lock (same 72 / 144 BPM grids, same D Dorian / E Phrygian pitch sets, aligned to the 365
   theme start): timber percussion, deeper war-drum accents, anvil percussion, storm swells, Phase-2 escalation layers and
   victories; castle dread steps back to 0.5x wind with chain / portcullis cues only. Full standalone richness (bowed drone,
   ostinato, horn / flute phrases, full castle drone) when 365 is disabled / absent.
   Boss detection mirrors 365 / 366: mobs, window.boss, window.enemies, window.bosses; bossType 'yew' / 'black_skeleton',
   yewBoss, blackSkeletonBoss, blackBoss, names yew_elder_boss / black_skeleton_boss; HP ratio = hp / maxHp.
   Castles read-only from g9castles and window.__gb6.blackC(); interior = near a castle with roof / surrounding stone walls.
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops, one 700 ms timer,
   strict voice cap <= 12 (beds included). Protective bus: 35 Hz HPF -> soft DynamicsCompressor -> 7.5 kHz LPF -> master.
   Silenced when hidden, muted, paused, dead, not started, underwater, inside the TARDIS or another dimension
   (these override manual modes). playSound is never wrapped; window.__c254 untouched.
   Off-switches: ?noAudioBossCastles374=1 (case-insensitive or bare; =0 stays enabled),
                 window.__noAudioBossCastles374, localStorage.glen_noAudioBossCastles374 === '1' (lowercase accepted). */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__glxAudioBossCastles374) return;

  var CAP = 12;
  var TICK_MS = 700;
  var COMBAT_R = 64;
  var DUCK = 0.10;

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
        if (k.toLowerCase() === 'noaudiobosscastles374') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try {
      var ls = WIN.localStorage;
      if (!ls) return false;
      return ls.getItem('glen_noAudioBossCastles374') === '1' || ls.getItem('glen_noaudiobosscastles374') === '1';
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioBossCastles374 || storeOff()) {
    var noop = function () { return false; };
    WIN.__glxAudioBossCastles374 = {
      on: 0, off: 1, ver: 374, cap: CAP, live: 0, timers: 0, listeners: 0,
      setBoss: noop, setPhase: noop, setCastleDread: noop, playVictory: noop, setIntensity: noop,
      stop: noop, start: noop, tick: noop,
      status: function () { return { on: 0, off: 1, ver: 374, timers: 0, listeners: 0, live: 0, cap: CAP }; }
    };
    return;
  }

  var U = WIN.__glxAudioBossCastles374 = {
    on: 1, off: 0, err: null, ver: 374, cap: CAP, live: 0, peakLive: 0, dropped: 0, stolen: 0,
    timers: 0, listeners: 0, nodes: 0, buffersMade: 0, disconnected: 0, routedTo: null, ticks: 0,
    running: true, intensity: 1,
    boss: null, autoBoss: null, manualBoss: undefined, bossSource: 'none', hpRatio: null,
    phase: 1, manualPhase: null, theme: null, mode: 'standalone', coord365: false,
    castle: false, autoCastle: false, manualCastle: undefined, castleGain: 0, castleDuck: 1,
    suppressed: null, victories: 0, lastVictory: null, chainCues: 0, themeStarts: 0, phase2Entries: 0,
    events: { theme: 0, phase2: 0, defeated: 0, victory: 0, castle: 0 },
    counts: { drum: 0, timber: 0, horn: 0, anvil: 0, ostinato: 0, storm: 0, brass: 0, chain: 0, victory: 0 }
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200); }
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
    if (SET && (SET.muted === true || SET.muted === 1 || SET.mute === true)) return true;
    if (SET) { var s = Number(SET.sfx); if (isFinite(s) && s <= 0.001) return true; }
    return false;
  }
  function musicScale() {
    var SET = g('SET');
    if (!SET) return 0.6;
    if (SET.muted === true || SET.muted === 1) return 0;
    var v = Number(SET.music);
    if (!isFinite(v)) v = 0.6;
    var s = Number(SET.sfx);
    if (isFinite(s) && s <= 0.001) return 0;
    return v <= 0.001 ? 0 : clamp(v, 0, 1.5);
  }
  function isDead() {
    if (g('dead') === true) return true;
    var h = g('hp');
    return typeof h === 'number' && h <= 0;
  }
  function isHidden() {
    try { var d = WIN.document; return !!(d && d.hidden); } catch (_) { return false; }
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
      if (typeof WIN.__uwK === 'number' && WIN.__uwK > 0.6) return true;
      var getB = g('getB'), P = g('P');
      if (typeof getB === 'function' && P && typeof P.x === 'number') {
        var eye = g('EYE');
        if (typeof eye !== 'number' || !isFinite(eye)) eye = 1.6;
        if (isWaterId(getB(Math.floor(P.x), Math.floor((P.y || 0) + eye), Math.floor(P.z)))) return true;
      }
    } catch (_) {}
    return false;
  }
  function block() {
    if (!U.running) return 'stopped';
    if (isHidden()) return 'hidden';
    if (g('started') === false) return 'not_started';
    if (isDead()) return 'dead';
    if (isMuted()) return 'muted';
    if (g('paused') || g('menuOpen')) return 'paused';
    if (isInsideTardis() || inOtherDim()) return 'tardis';
    if (isSubmerged()) return 'underwater';
    return null;
  }
  function audio365() {
    try { var A = WIN.__audioBossesRealms365; return !!(A && !A.off && A.on !== 0); } catch (_) { return false; }
  }

  // ---------------- shared noise & protective bus ----------------
  var resAC = null, pinkBuf = null, whiteBuf = null;
  var busAC = null, busOut = null, busToMaster = false, masterGain = null;
  var themeBus = null, castleBus = null, castleCueBus = null, victoryBus = null;
  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 37411, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    for (var j = 0; j < xf; j++) { var a = j / xf; d[j] = d[j] * a + d[len - xf + j] * (1 - a); }
    pinkBuf = b; resAC = AC; U.buffersMade++;
    return b;
  }
  function getWhite(AC) {
    getPink(AC);
    if (whiteBuf && resAC === AC) return whiteBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 37477;
    for (var i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648) - 1; }
    whiteBuf = b; U.buffersMade++;
    return b;
  }
  function getBus(AC) {
    var m = g('master');
    var dest = (m && typeof m.connect === 'function') ? m : AC.destination;
    if (masterGain && busAC === AC) {
      if (!busToMaster && dest !== AC.destination && busOut) {
        try { busOut.disconnect(); busOut.connect(dest); busToMaster = true; U.routedTo = 'master'; } catch (_) {}
      }
      return masterGain;
    }
    try {
      var hpf = AC.createBiquadFilter();
      hpf.type = 'highpass'; hpf.frequency.value = 35; hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 3.0;
        comp.attack.value = 0.012; comp.release.value = 0.22;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass'; lpf.frequency.value = 7500; lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.9;
      var mg = AC.createGain();
      mg.gain.value = 0;
      mg.connect(hpf);
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      themeBus = AC.createGain(); themeBus.gain.value = 1; themeBus.connect(mg);
      castleBus = AC.createGain(); castleBus.gain.value = 1; castleBus.connect(mg);
      castleCueBus = AC.createGain(); castleCueBus.gain.value = 1; castleCueBus.connect(castleBus);
      victoryBus = AC.createGain(); victoryBus.gain.value = 1; victoryBus.connect(mg);
      busAC = AC; busOut = out; masterGain = mg;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 8 : 7;
      return mg;
    } catch (e) { ERR('bus', e); return dest; }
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
    if (v && v.srcs) {
      for (var j = 0; j < v.srcs.length; j++) { try { v.srcs[j].stop(); } catch (_) {} }
      v.srcs.length = 0;
    }
    if (v && v.nodes) {
      for (var i = 0; i < v.nodes.length; i++) { try { v.nodes[i].disconnect(); U.disconnected++; } catch (_) {} }
      v.nodes.length = 0;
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
    if (live.length >= CAP) {
      // at the cap: retire the one-shot that ends soonest instead of dropping the new sound
      var victim = null;
      for (var i = 0; i < live.length; i++) if (!live[i].bed && (!victim || live[i].end < victim.end)) victim = live[i];
      if (!victim) { U.dropped++; return null; }
      release(victim); U.stolen++;
    }
    var v = { end: bed ? Infinity : now + Math.max(0.05, dur) + 0.08, nodes: [], srcs: [], bed: !!bed };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    if (!bed) { try { WIN.setTimeout(function () { release(v); }, Math.max(60, dur * 1000 + 150)); } catch (_) {} }
    return v;
  }
  function track(v, node, isSrc) { v.nodes.push(node); if (isSrc) v.srcs.push(node); return node; }
  function killAll() {
    for (var i = live.length - 1; i >= 0; i--) release(live[i]);
    themeBed = null; castleBed = null; seq = null;
    U.theme = null; U.castleGain = 0;
  }
  function out(AC, v, bus, pan) {
    getBus(AC);
    var dest = bus || getBus(AC);
    var pn = makePanner(AC, pan, dest);
    if (pn !== dest) track(v, pn);
    return pn;
  }

  // ---------------- one-shot synthesis ----------------
  // pts: [[tOffset, freq], ...] exponential pitch path
  function osc(AC, v, dest, type, pts, t0, dur, lvl, atk, rel, ft, ff, q) {
    var o = track(v, AC.createOscillator(), true);
    o.type = type;
    o.frequency.setValueAtTime(pts[0][1], t0 + pts[0][0]);
    for (var i = 1; i < pts.length; i++) o.frequency.exponentialRampToValueAtTime(Math.max(15, pts[i][1]), t0 + pts[i][0]);
    var head = o;
    if (ft) {
      var fl = track(v, AC.createBiquadFilter());
      fl.type = ft; fl.frequency.value = ff; fl.Q.value = q || 1;
      o.connect(fl); head = fl;
    }
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.02 : atk, dur * 0.5);
    var r = Math.min(rel == null ? dur * 0.3 : rel, dur - a);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, lvl), t0 + a);
    gn.gain.setValueAtTime(Math.max(0.0002, lvl), t0 + dur - r);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    head.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  function noiseHit(AC, v, dest, white, ft, f0, f1, q, t0, dur, lvl, atk) {
    var s = track(v, AC.createBufferSource(), true);
    s.buffer = white ? getWhite(AC) : getPink(AC);
    var fl = track(v, AC.createBiquadFilter());
    fl.type = ft; fl.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    fl.Q.value = q;
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.004 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, lvl), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(gn); gn.connect(dest);
    try { s.start(t0, Math.random() * 1.0); } catch (_) { s.start(t0); }
    s.stop(t0 + dur + 0.03);
  }
  function vibrato(AC, v, o, rate, depth, t0, dur) {
    try {
      var l = track(v, AC.createOscillator(), true); l.frequency.value = rate;
      var lg = track(v, AC.createGain()); lg.gain.value = depth;
      l.connect(lg); lg.connect(o.frequency);
      l.start(t0); l.stop(t0 + dur + 0.04);
    } catch (_) {}
  }

  // pitches (A4 = 440)
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var DOR = [0, 2, 3, 5, 7, 9, 10];   // D Dorian from D2 (midi 38)
  var PHR = [0, 1, 3, 5, 7, 8, 10];   // E Phrygian from E2 (midi 40)
  function dor(deg, oct) { var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midi(38 + DOR[i] + 12 * o + 12 * (oct || 0)); }
  function phr(deg, oct) { var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midi(40 + PHR[i] + 12 * o + 12 * (oct || 0)); }

  // --- Yew: deep Celtic war-drum (skin thump 95 -> 44 Hz + rim accent) ---
  function warDrum(AC, t, accent, heavy, pan, into) {
    var dur = accent ? 0.55 : 0.38;
    var v = into || allocVoice(AC, dur + 0.05); if (!v) return;
    var d = out(AC, v, themeBus, pan || 0);
    var k = heavy ? 1.25 : 1;
    osc(AC, v, d, 'sine', [[0, accent ? 95 : 88], [0.11, 44]], t, dur, (accent ? 0.34 : 0.22) * k, 0.004, dur * 0.7);
    osc(AC, v, d, 'triangle', [[0, 190], [0.05, 70]], t, 0.09, 0.08 * k, 0.002, 0.07);
    noiseHit(AC, v, d, false, 'lowpass', 420, 160, 0.8, t, 0.16, 0.10 * k);
    if (accent || heavy) noiseHit(AC, v, d, true, 'bandpass', 2100, 1700, 3.5, t, 0.05, 0.07 * k, 0.001); // rim
    U.counts.drum++;
  }
  // --- Yew: creaking ancient-timber percussion (hollow oak groan + dry wood crack) ---
  function timber(AC, t, pan, sharp, into) {
    var dur = sharp ? 0.26 : 0.62;
    var v = into || allocVoice(AC, dur + 0.05); if (!v) return;
    var d = out(AC, v, themeBus, pan);
    if (sharp) {
      noiseHit(AC, v, d, true, 'bandpass', 2600, 1500, 5, t, 0.07, 0.11, 0.001);
      osc(AC, v, d, 'triangle', [[0, 740], [0.05, 520]], t, 0.12, 0.05, 0.001, 0.1, 'bandpass', 900, 4);
    } else {
      // groan: resonant formant gliding downward, slight stick-slip wobble
      var o = osc(AC, v, d, 'sawtooth', [[0, 212], [dur * 0.35, 186], [dur, 158]], t, dur, 0.07, dur * 0.25, dur * 0.45, 'bandpass', 640, 7);
      vibrato(AC, v, o, 11, 9, t, dur);
      noiseHit(AC, v, d, false, 'bandpass', 900, 520, 6, t, dur * 0.9, 0.05, dur * 0.2);
    }
    U.counts.timber++;
  }
  // --- Yew: haunting modal horn / flute phrase note (breathy) ---
  function horn(AC, t, f, dur, lvl, fifth, into) {
    var v = into || allocVoice(AC, dur + 0.1); if (!v) return;
    var d = out(AC, v, themeBus, 0.15);
    var o = osc(AC, v, d, 'sawtooth', [[0, f * 0.985], [0.08, f]], t, dur, lvl, Math.min(0.12, dur * 0.3), dur * 0.35, 'lowpass', 1150, 1.2);
    vibrato(AC, v, o, 5.2, f * 0.006, t + 0.1, dur);
    osc(AC, v, d, 'triangle', [[0, f * 2]], t, dur, lvl * 0.22, 0.08, dur * 0.4);           // flute-like octave air
    noiseHit(AC, v, d, false, 'bandpass', f * 2.2, f * 2.0, 2.5, t, Math.min(dur, 0.5), lvl * 0.35, 0.05); // breath
    if (fifth) osc(AC, v, d, 'sawtooth', [[0, f * 1.5]], t, dur, lvl * 0.55, 0.1, dur * 0.35, 'lowpass', 1400, 1);
    U.counts.horn++;
  }
  // --- Skeleton: iron-anvil percussion (inharmonic metallic clang partials) ---
  var ANVIL = [1, 2.76, 5.40, 8.93];
  function anvil(AC, t, accent, pan, dbl) {
    var dur = accent ? 0.42 : 0.26;
    var v = allocVoice(AC, dur + (dbl ? 0.12 : 0) + 0.05); if (!v) return;
    var d = out(AC, v, themeBus, pan == null ? 0.35 : pan);
    function clang(ts, k) {
      for (var i = 0; i < ANVIL.length; i++) {
        var f = 523 * ANVIL[i];
        if (f > 7200) continue;
        osc(AC, v, d, i === 0 ? 'triangle' : 'sine', [[0, f]], ts, dur * (1 - i * 0.18), (accent ? 0.075 : 0.05) * k / (1 + i * 0.6), 0.001, dur * 0.8);
      }
      noiseHit(AC, v, d, true, 'highpass', 3200, 4200, 0.7, ts, 0.03, 0.06 * k, 0.001);
    }
    clang(t, 1);
    if (dbl) clang(t + 0.085, 0.8);
    U.counts.anvil++;
  }
  // --- Skeleton: driving low-brass / cello ostinato note ---
  function ostinato(AC, t, f, dur, brass, pan) {
    var v = allocVoice(AC, dur + 0.05); if (!v) return;
    var d = out(AC, v, themeBus, pan == null ? -0.25 : pan);
    if (brass) {
      osc(AC, v, d, 'sawtooth', [[0, f]], t, dur, 0.075, 0.025, dur * 0.35, 'lowpass', 720, 1.6);
      osc(AC, v, d, 'square', [[0, f * 0.5]], t, dur, 0.03, 0.02, dur * 0.35, 'lowpass', 300, 1);
    } else {
      osc(AC, v, d, 'sawtooth', [[0, f]], t, dur, 0.06, 0.012, dur * 0.4, 'lowpass', 900, 1.1);
    }
    U.counts.ostinato++;
  }
  // --- Skeleton: storm-tension swell (dark wind crescendo + low brass rise) ---
  function storm(AC, t, dur, strength, root) {
    var v = allocVoice(AC, dur + 0.1); if (!v) return;
    var d = out(AC, v, themeBus, 0);
    noiseHit(AC, v, d, false, 'bandpass', 180, 1400, 1.4, t, dur, 0.10 * strength, dur * 0.82);
    noiseHit(AC, v, d, true, 'highpass', 1800, 4200, 0.7, t, dur, 0.025 * strength, dur * 0.85);
    osc(AC, v, d, 'sawtooth', [[0, root], [dur, root * 1.0595]], t, dur, 0.05 * strength, dur * 0.8, dur * 0.18, 'lowpass', 520, 1.4);
    U.counts.storm++;
  }
  // --- Skeleton Phase 2: sub-brass octave stab ---
  function subBrass(AC, t, f, dur, lvl) {
    var v = allocVoice(AC, dur + 0.05); if (!v) return;
    var d = out(AC, v, themeBus, 0);
    osc(AC, v, d, 'sawtooth', [[0, f]], t, dur, lvl, 0.03, dur * 0.4, 'lowpass', 480, 1.8);
    osc(AC, v, d, 'sawtooth', [[0, f * 2]], t, dur, lvl * 0.6, 0.03, dur * 0.4, 'lowpass', 700, 1.4);
    osc(AC, v, d, 'sine', [[0, f * 0.5]], t, dur, lvl * 0.7, 0.02, dur * 0.4);
    U.counts.brass++;
  }
  // --- Castle: distant iron-chain rattle + deep stone-gate / portcullis groan ---
  function chainCue(AC, t) {
    var dur = 3.2;
    var v = allocVoice(AC, dur + 0.1); if (!v) return;
    var pan = (Math.random() < 0.5 ? -1 : 1) * rnd(0.45, 0.85);
    var d = out(AC, v, castleCueBus, pan);
    var n = 5 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var ts = t + 0.05 + i * rnd(0.07, 0.13);
      var f = rnd(2300, 3900);
      noiseHit(AC, v, d, true, 'bandpass', f, f * 0.9, 9, ts, 0.06, 0.035 * (1 - i / (n + 2)), 0.001);
      osc(AC, v, d, 'sine', [[0, f * 1.31]], ts, 0.07, 0.012, 0.001, 0.06);
    }
    // portcullis groan: low resonant grind, slow downward
    var o = osc(AC, v, d, 'sawtooth', [[0.3, 74], [2.6, 58]], t + 0.3, 2.7, 0.06, 0.7, 1.1, 'bandpass', 210, 6);
    vibrato(AC, v, o, 7.5, 4, t + 0.3, 2.7);
    noiseHit(AC, v, d, false, 'lowpass', 300, 160, 1, t + 0.4, 2.4, 0.05, 0.8);
    U.counts.chain++; U.chainCues++;
  }

  // --- Victory resolutions ---
  function harpBell(AC, v, d, t, f, lvl, dur) {
    osc(AC, v, d, 'sine', [[0, f]], t, dur, lvl, 0.004, dur * 0.9);
    osc(AC, v, d, 'sine', [[0, f * 2.0]], t, dur * 0.6, lvl * 0.3, 0.003, dur * 0.55);
    osc(AC, v, d, 'triangle', [[0, f * 3.01]], t, dur * 0.35, lvl * 0.08, 0.002, dur * 0.3);
  }
  function playVictory(kind, why) {
    kind = normBoss(kind);
    if (kind !== 'yew_boss' && kind !== 'skeleton_boss') return false;
    if (block()) return false;
    var AC = getAC(); if (!AC) return false;
    try {
      getBus(AC);
      var t = AC.currentTime + 0.05;
      var dur = kind === 'yew_boss' ? 7.0 : 7.5;
      var v = allocVoice(AC, dur + 0.2); if (!v) return false;
      var d = out(AC, v, victoryBus, 0);
      var i, f;
      if (kind === 'yew_boss') {
        // warm D-major / A-major open-fifth bloom: D2 A2 D3 A3 then D4 F#4 A4, soft harp-bell release
        var bloom = [midi(38), midi(45), midi(50), midi(57)];
        for (i = 0; i < bloom.length; i++) {
          f = bloom[i];
          osc(AC, v, d, 'sawtooth', [[0, f]], t + i * 0.18, dur - i * 0.18, 0.055, 1.6, 2.2, 'lowpass', 900, 0.9);
          osc(AC, v, d, 'triangle', [[0, f * 1.003]], t + i * 0.18, dur - i * 0.18, 0.04, 1.8, 2.2);
        }
        osc(AC, v, d, 'triangle', [[0, midi(66)]], t + 1.2, dur - 1.6, 0.035, 1.2, 2.0, 'lowpass', 1600, 0.8); // F#4 major colour
        var harp = [midi(74), midi(78), midi(81), midi(86), midi(81), midi(78), midi(74)];
        for (i = 0; i < harp.length; i++) harpBell(AC, v, d, t + 2.4 + i * 0.32, harp[i], 0.045, 2.2);
      } else {
        // dramatic dark-to-triumphant: E Phrygian F2 shadow -> E-major / B-major brass & bronze bell
        osc(AC, v, d, 'sawtooth', [[0, midi(41)]], t, 1.3, 0.07, 0.05, 0.6, 'lowpass', 500, 1.5);
        osc(AC, v, d, 'sawtooth', [[0, midi(40)]], t + 0.9, 1.0, 0.06, 0.05, 0.5, 'lowpass', 600, 1.5);
        var em = [midi(40), midi(47), midi(52), midi(56), midi(59), midi(64)]; // E2 B2 E3 G#3 B3 E4
        for (i = 0; i < em.length; i++) {
          f = em[i];
          osc(AC, v, d, 'sawtooth', [[0, f]], t + 1.6 + i * 0.06, dur - 1.8, 0.05, 0.35, 2.4, 'lowpass', 1300, 1.1);
        }
        osc(AC, v, d, 'sawtooth', [[0, midi(66)]], t + 3.0, dur - 3.2, 0.035, 0.6, 2.0, 'lowpass', 1500, 1); // F#5-ish B-major colour (F#4)
        // bronze bell on E4 / B4 with hum
        var bells = [[midi(64), 0.06], [midi(71), 0.045]];
        for (i = 0; i < bells.length; i++) {
          var bt = t + 2.2 + i * 1.4, bf = bells[i][0];
          osc(AC, v, d, 'sine', [[0, bf * 0.5]], bt, 4.0, bells[i][1] * 0.6, 0.003, 3.8);
          osc(AC, v, d, 'sine', [[0, bf]], bt, 3.6, bells[i][1], 0.003, 3.4);
          osc(AC, v, d, 'sine', [[0, bf * 2.76]], bt, 1.6, bells[i][1] * 0.25, 0.002, 1.5);
          osc(AC, v, d, 'sine', [[0, bf * 5.4]], bt, 0.8, bells[i][1] * 0.1, 0.002, 0.75);
        }
      }
      U.victories++; U.lastVictory = kind; U.counts.victory++;
      victoryUntil = nowMs() + dur * 1000;
      return true;
    } catch (e) { ERR('victory', e); return false; }
  }
  var victoryUntil = 0;

  // ---------------- beds ----------------
  var themeBed = null;   // { v, gain, kind, AC, drone }
  var castleBed = null;  // { v, gain, AC }
  function bedOsc(AC, b, type, f, det, lvl, dest) {
    var o = track(b.v, AC.createOscillator(), true);
    o.type = type; o.frequency.value = f; if (o.detune) o.detune.value = det || 0;
    var gn = track(b.v, AC.createGain()); gn.gain.value = lvl;
    o.connect(gn); gn.connect(dest);
    o.start(AC.currentTime);
    return o;
  }
  function bedNoise(AC, b, dest, ft, f, q, lvl) {
    var s = track(b.v, AC.createBufferSource(), true);
    s.buffer = getPink(AC); s.loop = true;
    var fl = track(b.v, AC.createBiquadFilter());
    fl.type = ft; fl.frequency.value = f; fl.Q.value = q;
    var gn = track(b.v, AC.createGain()); gn.gain.value = lvl;
    s.connect(fl); fl.connect(gn); gn.connect(dest);
    s.start(AC.currentTime, Math.random() * 1.5);
    return fl;
  }
  function bedLfo(AC, b, f, amt, target) {
    var l = track(b.v, AC.createOscillator(), true); l.frequency.value = f;
    var lg = track(b.v, AC.createGain()); lg.gain.value = amt;
    l.connect(lg); lg.connect(target);
    l.start(AC.currentTime);
  }
  function startThemeBed(AC, kind, drone) {
    stopThemeBed();
    var v = allocVoice(AC, 0, true); if (!v) return;
    getBus(AC);
    var gn = track(v, AC.createGain()); gn.gain.value = 0.0001; gn.connect(themeBus);
    var b = { v: v, gain: gn, kind: kind, AC: AC, drone: !!drone };
    if (drone) {
      var lp = track(v, AC.createBiquadFilter());
      lp.type = 'lowpass'; lp.frequency.value = kind === 'yew_boss' ? 380 : 330; lp.Q.value = 1.1;
      var swell = track(v, AC.createGain()); swell.gain.value = 0.7;
      lp.connect(swell); swell.connect(gn);
      var r1 = kind === 'yew_boss' ? midi(38) : midi(40); // D2 / E2
      var r2 = kind === 'yew_boss' ? midi(45) : midi(47); // A2 / B2
      bedOsc(AC, b, 'sawtooth', r1, -5, 0.09, lp);
      bedOsc(AC, b, 'triangle', r1, 4, 0.11, lp);
      bedOsc(AC, b, 'sawtooth', r2, 6, 0.05, lp);
      bedOsc(AC, b, 'triangle', r2, -3, 0.05, lp);
      if (kind === 'skeleton_boss') bedOsc(AC, b, 'sine', r1 * 0.5, 0, 0.08, lp);
      // breathing swell: slow bow pulse
      bedLfo(AC, b, kind === 'yew_boss' ? 0.3 : 0.6, 0.28, swell.gain);
      bedLfo(AC, b, 0.07, 90, lp.frequency);
    }
    themeBed = b;
  }
  function stopThemeBed() {
    if (themeBed) { release(themeBed.v); themeBed = null; }
  }
  function startCastleBed(AC) {
    if (castleBed && castleBed.AC === AC) return;
    stopCastleBed();
    var v = allocVoice(AC, 0, true); if (!v) return;
    getBus(AC);
    var gn = track(v, AC.createGain()); gn.gain.value = 0.0001; gn.connect(castleBus);
    var b = { v: v, gain: gn, AC: AC };
    // hollow battlement wind: stereo dual bandpass sweeps
    var sides = [[-0.7, 520, 0.9, 0.045], [0.7, 880, 1.3, 0.035]];
    for (var i = 0; i < 2; i++) {
      var pn = makePanner(AC, sides[i][0], gn);
      if (pn !== gn) track(v, pn);
      var fl = bedNoise(AC, b, pn, 'bandpass', sides[i][1], 3.2, sides[i][3]);
      bedLfo(AC, b, sides[i][2] * 0.11, sides[i][1] * 0.45, fl.frequency);
    }
    bedNoise(AC, b, gn, 'lowpass', 240, 0.8, 0.05); // low corridor breath
    // low brooding stone drone E2 / B2
    var lp = track(v, AC.createBiquadFilter());
    lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 1.4;
    var dg = track(v, AC.createGain()); dg.gain.value = 1;
    lp.connect(dg); dg.connect(gn);
    b.drone = dg;
    bedOsc(AC, b, 'sine', midi(40), 0, 0.10, lp);
    bedOsc(AC, b, 'triangle', midi(40), -6, 0.05, lp);
    bedOsc(AC, b, 'sine', midi(47), 5, 0.045, lp);
    bedOsc(AC, b, 'sine', midi(28), 0, 0.05, lp);
    bedLfo(AC, b, 0.045, 0.25, dg.gain);
    castleBed = b;
  }
  function stopCastleBed() {
    if (castleBed) { release(castleBed.v); castleBed = null; }
  }

  // ---------------- sequencer ----------------
  // Yew horn / flute phrase (D Dorian degrees, octave offset applied), -99 = rest
  var YEW_MEL = [0, -99, 1, 2, -99, 4, -99, 5, 4, -99, 2, 1, 0, -99, -99, -99,
                 4, -99, 5, 6, 5, -99, 4, -99, 2, 1, 2, -99, 1, 0, -99, -99];
  var YEW_LEN = [2, 0, 1, 2, 0, 2, 0, 1, 1, 0, 1, 1, 3, 0, 0, 0,
                 2, 0, 1, 1, 2, 0, 2, 0, 1, 1, 2, 0, 1, 3, 0, 0];
  // Skeleton ostinato figure E2 F2 G2 B2 E3 (degrees 0,1,2,4,7)
  var SK_OST = [0, 7, 1, 7, 2, 7, 4, 7, 0, 7, 1, 2, 4, 2, 1, 0];
  var seq = null; // { kind, AC, step, nextT, startT, layeredPhase }

  function stepDur(kind, phase) {
    if (kind === 'yew_boss') return phase === 2 ? 60 / 144 / 2 : 60 / 72 / 2; // eighth notes
    return 60 / 144 / 2; // skeleton eighth notes at 144
  }
  function yewStep(AC, s, t, phase, layered) {
    var bar = s % 32;
    // Phase-2 double-time standalone: bundle the step's drum + timber + horn into ONE voice so the
    // <= 12 voice budget holds (lookahead schedules ~4 steps ahead).
    var bundle = null;
    if (!layered && phase === 2) bundle = allocVoice(AC, 0.8);
    if (!layered) {
      if (phase === 1) {
        if (bar % 8 === 0) warDrum(AC, t, true, false, 0);
        else if (bar % 8 === 4) warDrum(AC, t, false, false, -0.1);
        else if (bar % 8 === 6) warDrum(AC, t, false, false, 0.1);
      } else {
        // double-time groove: every step a drum, accents on the beat
        warDrum(AC, t, bar % 4 === 0, true, bar % 2 ? 0.12 : -0.12, bundle);
        if (bar % 4 === 3) warDrum(AC, t + stepDur('yew_boss', 2) * 0.5, false, true, 0.2, bundle);
      }
      var h = YEW_MEL[bar];
      if (h !== -99) horn(AC, t, dor(h, 2), stepDur('yew_boss', phase) * Math.max(1, YEW_LEN[bar]) * 0.95, phase === 2 ? 0.06 : 0.05, phase === 2, bundle);
    } else {
      // layered with 365: deeper war-drum accents on its downbeats only
      if (phase === 1) { if (bar % 16 === 8) warDrum(AC, t, true, true, 0); }
      else { if (bar % 4 === 0) warDrum(AC, t, true, true, 0); if (bar % 8 === 6) warDrum(AC, t, false, true, 0.15); }
    }
    // creaking ancient-timber percussion (signature layer in both modes)
    if (phase === 1) {
      if (bar % 4 === 1) timber(AC, t, 0.35, false);
      if (bar % 8 === 5) timber(AC, t, -0.35, true);
    } else {
      if (bar % 2 === 1) timber(AC, t, bar % 4 === 1 ? 0.4 : -0.4, true, bundle);
      if (bar % 8 === 3) timber(AC, t, -0.3, false, bundle);
    }
  }
  function skelStep(AC, s, t, phase, layered) {
    var bar = s % 32;
    var e8 = stepDur('skeleton_boss', phase);
    // iron-anvil percussion
    if (phase === 1) {
      if (bar % 4 === 2) anvil(AC, t, false, 0.35, false);
      if (!layered && bar % 8 === 0) anvil(AC, t, true, -0.3, false);
      if (layered && bar % 16 === 0) anvil(AC, t, true, -0.3, false);
    } else {
      if (bar % 4 === 2) anvil(AC, t, false, 0.35, true);
      if (bar % 8 === 0) anvil(AC, t, true, -0.3, true);
      if (bar % 8 === 5) anvil(AC, t, false, 0.2, false);
    }
    if (!layered) {
      var deg = SK_OST[bar % 16];
      ostinato(AC, t, phr(deg, 0), e8 * 0.85, bar % 4 === 0, bar % 2 ? -0.25 : -0.1);
    }
    // storm-tension swells at phrase ends
    if (bar === 28) storm(AC, t, e8 * 4.2, phase === 2 ? 1.5 : (layered ? 0.8 : 1.0), phr(0, 1));
    if (phase === 2 && bar === 12) storm(AC, t, e8 * 3.6, 1.2, phr(1, 1));
    // Phase-2 escalation: sub-brass octaves (also the layered escalation)
    if (phase === 2) {
      if (bar % 8 === 0) subBrass(AC, t, phr(0, -1), e8 * 1.6, layered ? 0.07 : 0.09);
      if (bar % 8 === 6) subBrass(AC, t, phr(1, -1), e8 * 0.9, layered ? 0.05 : 0.07);
      if (layered && bar % 2 === 1) ostinato(AC, t, phr(SK_OST[(bar + 4) % 16], 1), e8 * 0.5, true, 0.25);
    }
  }
  function startSeq(AC, kind) {
    seq = { kind: kind, AC: AC, step: 0, nextT: AC.currentTime + 0.08, phase: U.phase };
    U.themeStarts++;
    // align to 365 theme grid when it is playing the same boss (best effort: 365 exposes bossTheme)
  }
  function runSeq(AC, kind, phase, layered, audible) {
    if (!seq || seq.kind !== kind || seq.AC !== AC) startSeq(AC, kind);
    var now = AC.currentTime;
    if (!audible) { seq.nextT = Math.max(seq.nextT, now + 0.05); return; }
    if (seq.nextT < now - 0.4) seq.nextT = now + 0.05;
    var horizon = now + 0.85;
    var guard = 0;
    while (seq.nextT < horizon && guard++ < 16) {
      var sd = stepDur(kind, phase);
      if (kind === 'yew_boss') yewStep(AC, seq.step, seq.nextT, phase, layered);
      else skelStep(AC, seq.step, seq.nextT, phase, layered);
      seq.nextT += sd;
      seq.step++;
    }
  }

  // ---------------- detection ----------------
  function mobLabel(m) {
    var s = '';
    try {
      s += ' ' + (m.kind || '') + ' ' + (m.name || '') + ' ' + (m.type || '') + ' ' + (m.id || '') + ' ' + (m.title || '') + ' ' + (m.bossName || '');
      if (typeof m.boss === 'string') s += ' ' + m.boss;
      if (typeof m.bossType === 'string') s += ' ' + m.bossType;
      var gg = m.g;
      if (gg) {
        s += ' ' + (gg.name || '');
        var ud = gg.userData;
        if (ud) s += ' ' + (ud.bossType || '') + ' ' + (ud.kind366 || '') + (ud.yewBoss ? ' yewboss' : '') + (ud.blackSkeletonBoss ? ' blackskeletonboss' : '');
      }
    } catch (_) {}
    return s.toLowerCase();
  }
  function classifyBoss(m) {
    if (!m || typeof m !== 'object') return null;
    if (m.bossType === 'yew' || m.yewBoss) return 'yew_boss';
    if (m.bossType === 'black_skeleton' || m.blackSkeletonBoss) return 'skeleton_boss';
    try {
      var ud = m.g && m.g.userData;
      if (ud && (ud.bossType === 'yew' || ud.yewBoss)) return 'yew_boss';
      if (ud && (ud.bossType === 'black_skeleton' || ud.blackSkeletonBoss)) return 'skeleton_boss';
    } catch (_) {}
    var s = mobLabel(m);
    var flag = m.boss === true || m.isBoss === true || m.boss === 1 || m.elder === true || m.blackBoss === 1 || (typeof m.boss === 'string' && m.boss.length > 0);
    var named = /boss|elder/.test(s);
    if (/yew/.test(s) && (flag || named)) return 'yew_boss';
    if (/treeman|tree man/.test(s) && (flag || named)) return 'yew_boss';
    if (/skel/.test(s) && (flag || named)) return 'skeleton_boss';
    return null;
  }
  function isDeadMob(m) {
    try { return (m.hp != null && m.hp <= 0) || m.dead === true || m.alive === false; } catch (_) { return false; }
  }
  function mobPos(m) {
    try {
      if (m.g && m.g.position) return m.g.position;
      if (m.position) return m.position;
      if (typeof m.x === 'number') return m;
    } catch (_) {}
    return null;
  }
  function hpRatioOf(m, kind) {
    try {
      if (!m || typeof m.hp !== 'number') return null;
      var mx = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : (kind === 'skeleton_boss' ? 160 : 80);
      return clamp(m.hp / mx, 0, 1);
    } catch (_) { return null; }
  }
  var engaged = null; // { mob, kind } last auto-detected live boss
  var DET = { kind: null, mob: null, ratio: null, defeated: null };
  function detectBoss() {
    DET.kind = null; DET.mob = null; DET.ratio = null; DET.defeated = null;
    var P = g('P');
    if (!P) return DET;
    var lists = [];
    try { var m0 = g('mobs'); if (m0 && m0.length) lists.push(m0); } catch (_) {}
    try { if (WIN.enemies && WIN.enemies.length) lists.push(WIN.enemies); } catch (_) {}
    try { if (WIN.bosses && WIN.bosses.length) lists.push(WIN.bosses); } catch (_) {}
    var bestD = Infinity;
    for (var li = 0; li < lists.length; li++) {
      var L = lists[li];
      for (var i = 0; i < L.length; i++) {
        var m = L[i];
        var c = classifyBoss(m);
        if (!c || isDeadMob(m)) continue;
        var p = mobPos(m);
        var d = p ? Math.hypot((p.x || 0) - P.x, (p.z || 0) - P.z) : 0;
        if (d <= COMBAT_R && d < bestD) { DET.kind = c; DET.mob = m; bestD = d; }
      }
    }
    try {
      var b = WIN.boss;
      if (b && !DET.kind && typeof b === 'object') {
        var cb = classifyBoss(b);
        if (cb && !isDeadMob(b)) {
          var bp = mobPos(b);
          if (!bp || Math.hypot(bp.x - P.x, bp.z - P.z) <= COMBAT_R * 1.5) { DET.kind = cb; DET.mob = b; }
        }
      }
    } catch (_) {}
    if (DET.mob) DET.ratio = hpRatioOf(DET.mob, DET.kind);
    // defeat: previously engaged boss now dead
    if (engaged && engaged.mob && isDeadMob(engaged.mob)) {
      if (!DET.kind) DET.defeated = engaged.kind;
      engaged = null;
    }
    if (DET.mob) engaged = { mob: DET.mob, kind: DET.kind };
    else if (engaged && engaged.mob && !isDeadMob(engaged.mob)) {
      // walked away: keep tracking only for defeat, no victory
    }
    return DET;
  }

  function isSolidId(b) {
    if (!b) return false;
    if (isWaterId(b)) return false;
    var T = g('T');
    if (T) {
      if (T.LAVA != null && b === T.LAVA) return false;
      if (T.LEAVES != null && b === T.LEAVES) return false;
    }
    return true;
  }
  function castleNear(P) {
    var best = Infinity, kind = null;
    try {
      var L = g('g9castles');
      if (L && L.length) for (var i = 0; i < L.length; i++) {
        var c = L[i]; if (!c) continue;
        if (typeof c[1] === 'number' && typeof c[2] === 'number') {
          var d = Math.hypot(c[1] - P.x, c[2] - P.z);
          if (d < best) { best = d; kind = c[0]; }
        }
      }
    } catch (_) {}
    try {
      var G = WIN.__gb6;
      var bc = G && typeof G.blackC === 'function' && G.blackC();
      if (bc) {
        var bx = bc.x != null ? bc.x : bc[1], bz = bc.z != null ? bc.z : bc[2];
        if (typeof bx === 'number' && typeof bz === 'number') {
          var db = Math.hypot(bx - P.x, bz - P.z);
          if (db < best) { best = db; kind = 'black'; }
        }
      }
    } catch (_) {}
    return { d: best, kind: kind };
  }
  var enc = { at: -1e9, roof: 0, walls: 0 };
  function scanEnclosure(P, t) {
    if (t - enc.at < 1400) return enc;
    enc.at = t; enc.roof = 0; enc.walls = 0;
    try {
      var getB = g('getB');
      if (typeof getB !== 'function') return enc;
      var px = Math.floor(P.x), py = Math.floor((P.y || 0) + 1.6), pz = Math.floor(P.z);
      for (var y = 1; y <= 26; y++) { if (isSolidId(getB(px, py + y, pz))) { enc.roof = y; break; } }
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
      for (var i = 0; i < dirs.length; i++) {
        for (var s = 1; s <= 18; s++) {
          if (isSolidId(getB(Math.floor(P.x + dirs[i][0] * s), py, Math.floor(P.z + dirs[i][1] * s)))) { enc.walls++; break; }
        }
      }
    } catch (_) {}
    return enc;
  }
  function detectCastle() {
    try {
      var P = g('P');
      if (!P || typeof P.x !== 'number') return false;
      var c = castleNear(P);
      if (!(c.d < 34)) return false;
      var E = scanEnclosure(P, nowMs());
      var roofed = E.roof > 0 && E.roof <= 24;
      if (roofed && E.walls >= 3) return true;
      if (c.d < 22 && E.walls >= 5) return true; // battlement walk / courtyard ringed by stone
      try { var K = WIN.__uks; if (K && K.roof && K.enc >= 0.5 && E.walls >= 3) return true; } catch (_) {}
      return false;
    } catch (_) { return false; }
  }

  function normBoss(kind) {
    if (kind == null) return null;
    if (typeof kind === 'object') {
      if (kind.kind != null && typeof kind.kind !== 'object') kind = kind.kind;
      else if (kind.boss != null) kind = kind.boss;
      else if (kind.theme != null) kind = kind.theme;
      else return classifyBoss(kind);
    }
    var k = String(kind).toLowerCase().replace(/[\s-]+/g, '_');
    if (k === 'yew' || k === 'yew_boss' || k === 'yew_elder' || k === 'yew_elder_boss' || k === 'treeman' || k === 'elder' || k === 'ancient_yew_elder') return 'yew_boss';
    if (k === 'skeleton' || k === 'skeleton_boss' || k === 'black_skeleton' || k === 'black_skeleton_boss' || k === 'blackskel' || k === 'skel') return 'skeleton_boss';
    if (k === 'none' || k === 'off' || k === 'null') return 'none';
    if (k === 'auto') return 'auto';
    return null;
  }

  // ---------------- events ----------------
  function detailOf(e) { return e && e.detail !== undefined ? e.detail : {}; }
  function on(name, fn) {
    try { WIN.addEventListener(name, function (e) { try { fn(e); } catch (err) { ERR('ev:' + name, err); } }); U.listeners++; } catch (_) {}
  }
  var evBoss = undefined; // event override until auto changes
  on('glx:boss-theme', function (e) {
    U.events.theme++;
    var d = detailOf(e);
    var k = normBoss(d === null ? null : (typeof d === 'object' && d.active === false) ? 'none' : d);
    if (k === 'auto' || (d === null)) { U.manualBoss = undefined; return; }
    if (k === 'none') { U.manualBoss = null; return; }
    if (k) U.manualBoss = k;
  });
  on('glx:boss-phase2', function (e) {
    U.events.phase2++;
    var d = detailOf(e);
    if (d && typeof d === 'object' && (d.active === false || d.phase === 1)) { U.manualPhase = null; return; }
    U.manualPhase = 2;
  });
  on('glx:boss-defeated', function (e) {
    U.events.defeated++;
    var k = normBoss(detailOf(e));
    if (k !== 'yew_boss' && k !== 'skeleton_boss') k = U.boss || lastThemeKind;
    if (k) playVictory(k, 'event');
    if (U.manualBoss !== undefined) U.manualBoss = null;
  });
  on('glx:boss-victory', function (e) {
    U.events.victory++;
    var k = normBoss(detailOf(e));
    if (k !== 'yew_boss' && k !== 'skeleton_boss') k = U.boss || lastThemeKind || 'yew_boss';
    playVictory(k, 'event');
  });
  on('glx:castle-dread', function (e) {
    U.events.castle++;
    var d = detailOf(e);
    if (d && typeof d === 'object') d = d.active !== undefined ? d.active : d.on !== undefined ? d.on : d.inside;
    if (d == null || d === 'auto') { U.manualCastle = undefined; return; }
    U.manualCastle = !(d === false || d === 0 || d === '0' || d === 'false' || d === 'off');
  });
  var lastThemeKind = null;

  // ---------------- main tick ----------------
  var nextChain = 0;
  var prevAutoBoss = null;
  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      var t = nowMs();
      if (AC) prune(AC.currentTime || 0);

      var det = detectBoss();
      U.autoBoss = det.kind;
      var boss = U.manualBoss !== undefined ? U.manualBoss : det.kind;
      U.boss = boss;
      U.bossSource = U.manualBoss !== undefined ? 'manual' : det.kind ? 'auto' : 'none';
      var ratio = null;
      if (U.manualBoss !== undefined) ratio = (det.kind === U.manualBoss) ? det.ratio : null;
      else ratio = det.ratio;
      U.hpRatio = ratio;
      var phase = U.manualPhase != null ? U.manualPhase : (ratio != null && ratio < 0.5 ? 2 : 1);
      if (phase === 2 && U.phase !== 2 && boss) U.phase2Entries++;
      U.phase = phase;

      // auto victory on defeat
      if (det.defeated && U.manualBoss === undefined) playVictory(det.defeated, 'defeat');

      var why = block();
      U.suppressed = why;
      var mus = musicScale() * U.intensity;
      var active = !why && mus > 0;

      var layered = audio365();
      U.coord365 = layered;
      U.mode = layered ? 'layered' : 'standalone';

      var autoC = false;
      try { autoC = detectCastle(); } catch (e) { ERR('castle', e); }
      U.autoCastle = autoC;
      var castle = U.manualCastle !== undefined ? U.manualCastle : autoC;
      U.castle = !!castle;

      if (!AC) return;
      getBus(AC);
      setParam(masterGain.gain, active ? clamp(mus * 1.25, 0, 1.2) : 0, AC, active ? 0.25 : 0.08);

      if (!active) {
        if (live.length) killAll();
        U.theme = null;
        nextChain = 0;
        return;
      }

      // boss theme
      var victoryNow = t < victoryUntil;
      if (boss) {
        lastThemeKind = boss;
        var drone = !layered;
        if (layered) { if (themeBed) stopThemeBed(); }
        else if (!themeBed || themeBed.kind !== boss || themeBed.AC !== AC || themeBed.drone !== drone) startThemeBed(AC, boss, drone);
        if (themeBed) setParam(themeBed.gain.gain, drone ? 1 : 0.0001, AC, 0.6);
        runSeq(AC, boss, phase, layered, true);
        U.theme = boss;
      } else {
        if (themeBed) stopThemeBed();
        seq = null;
        U.theme = null;
      }

      // castle dread
      if (castle) {
        startCastleBed(AC);
        if (castleBed) {
          var base = layered ? 0.5 : 1.0;
          var duck = (boss || victoryNow) ? DUCK : 1;
          U.castleDuck = duck;
          if (castleCueBus) setParam(castleCueBus.gain, duck, AC, 0.35);
          // layered: wind only (drone stepped out), standalone: full drone
          if (castleBed.drone) setParam(castleBed.drone.gain, layered ? 0.0001 : 1, AC, 0.8);
          var target = base * duck;
          setParam(castleBed.gain.gain, target, AC, duck < 1 ? 0.35 : 1.2);
          U.castleGain = target;
        }
        if (!nextChain) nextChain = t + rnd(6000, 12000);
        if (t >= nextChain) {
          if (!(boss)) chainCue(AC, AC.currentTime + 0.05);
          nextChain = t + rnd(14000, 28000);
        }
      } else {
        if (castleBed) {
          setParam(castleBed.gain.gain, 0.0001, AC, 0.8);
          var cb = castleBed; castleBed = null;
          try { WIN.setTimeout(function () { release(cb.v); }, 3500); } catch (_) { release(cb.v); }
        }
        U.castleGain = 0;
        nextChain = 0;
      }
    } catch (e) { ERR('tick', e); }
  }

  // ---------------- API ----------------
  U.setBoss = function (kind) {
    if (kind == null || kind === 'auto') { U.manualBoss = undefined; return true; }
    var k = normBoss(kind);
    if (k === 'auto') { U.manualBoss = undefined; return true; }
    if (k === 'none' || kind === false) { U.manualBoss = null; return true; }
    if (k !== 'yew_boss' && k !== 'skeleton_boss') return false;
    U.manualBoss = k;
    return true;
  };
  U.setPhase = function (p) {
    if (p == null || p === 'auto') { U.manualPhase = null; return true; }
    p = Number(p);
    if (p !== 1 && p !== 2) return false;
    U.manualPhase = p === 2 ? 2 : null;
    if (p === 1) U.manualPhase = 1;
    return true;
  };
  U.setCastleDread = function (b) {
    if (b == null || b === 'auto') { U.manualCastle = undefined; return true; }
    U.manualCastle = !(b === false || b === 0 || b === '0' || b === 'false');
    return true;
  };
  U.playVictory = function (kind) { return playVictory(kind || U.boss || lastThemeKind || 'yew_boss', 'api'); };
  U.setIntensity = function (x) { U.intensity = clamp(x, 0, 1); return U.intensity; };
  U.tick = tick;

  var mainTimer = null;
  function startTimer() {
    if (mainTimer != null) return;
    try { mainTimer = WIN.setInterval(tick, TICK_MS); U.timers = 1; } catch (e) { ERR('timer', e); }
  }
  function stopTimer() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
  }
  U.stop = function () { U.running = false; stopTimer(); killAll(); U.suppressed = 'stopped'; if (masterGain && busAC) setParam(masterGain.gain, 0, busAC, 0.05); return true; };
  U.start = function () { U.running = true; startTimer(); tick(); return true; };
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 374, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err, ticks: U.ticks, running: U.running,
      intensity: U.intensity, boss: U.boss, autoBoss: U.autoBoss, manualBoss: U.manualBoss === undefined ? 'auto' : U.manualBoss,
      bossSource: U.bossSource, hpRatio: U.hpRatio, phase: U.phase, manualPhase: U.manualPhase, theme: U.theme,
      themeBed: !!themeBed, themeDrone: !!(themeBed && themeBed.drone), mode: U.mode, coord365: U.coord365,
      castle: U.castle, autoCastle: U.autoCastle, manualCastle: U.manualCastle === undefined ? 'auto' : U.manualCastle,
      castleBed: !!castleBed, castleGain: U.castleGain, castleDuck: U.castleDuck,
      suppressed: U.suppressed, victories: U.victories, lastVictory: U.lastVictory, chainCues: U.chainCues,
      themeStarts: U.themeStarts, phase2Entries: U.phase2Entries, events: U.events, counts: U.counts,
      buffersMade: U.buffersMade, disconnected: U.disconnected
    };
  };

  startTimer();
})(typeof window !== 'undefined' ? window : this);
