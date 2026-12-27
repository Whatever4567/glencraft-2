
/* GLX audio-biomes-367: Per-Biome Exploration Music & Ambience (ancient Scottish / Celtic highland atmosphere).
   Four distinct procedural exploration soundscapes, smooth ~3 s equal-power crossfades:
     'oak_juniper'       Oak Woods & Juniper Moor Ireland: warm plucked harp / lute arpeggio phrases
                         (D major / D Mixolydian pentatonic, gentle rubato, 430 Hz woody body resonance)
                         over soft meadow breeze and subtle leaf rustle.
     'yew_woods'         Yew Woods: slow bowed low drone (D Dorian / Phrygian fifths, detuned breath),
                         hollow distant ocarina-like mist swells, sparse damp canopy resonance.
     'hawthorn_volcanic' Hawthorn Scrub / Black Skeleton Castle: subterranean rumble, sweeping
                         band-passed ash-wind gusts, stereo ember crackle, sparse E Phrygian cello / horn pulses.
     'northern_ice'      Northern Highlands & Ice Wall: high-altitude wind sweeps, gentle glassy crystalline
                         fifths (under the 7.5 kHz ceiling), sparse icy creak / bell resonances.
   Detection (read-only, defensive): window.__discMap364.regionAt, window.__visFirmament.zone,
   window.__bio.at, Black Skeleton Castle position (g9castles / window.__gb6), Ice Wall rim (window.__ukb),
   snow underfoot, player P; plus window events 'glx:biome-change' and 'glx:region-change'.
   Coordinates with glx-audio-bosses-realms-365: ducks under its boss theme (reads __audioBossesRealms365.boss /
   bossTheme) and steps back where that pack already plays a regional ambience (oak_village, black_castle,
   snowdonia, outer_space) so nothing is doubled. Silent underwater, underground, in other dimensions / TARDIS,
   while paused, and when SET.muted.
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops,
   one ~1000 ms timer, strict voice cap <= 12 (beds included).
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   playSound is never wrapped; the real sheep recordings (window.__c254) stay untouched.
   API: window.__glxAudioBiomes367 = { setBiome(name|null), getBiome(), setIntensity(0..1), duckForBoss(bool),
        stop(), start(), tick(), status() }.
   Off-switches: ?noAudioBiomes367=1 (case-insensitive or bare), window.__noAudioBiomes367,
                 localStorage.glen_noAudioBiomes367 === '1' (also glen_noaudiobiomes367). */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__glxAudioBiomes367) return;

  var BIOMES = ['oak_juniper', 'yew_woods', 'hawthorn_volcanic', 'northern_ice'];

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
        if (k.toLowerCase() === 'noaudiobiomes367') {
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
      return ls.getItem('glen_noAudioBiomes367') === '1' || ls.getItem('glen_noaudiobiomes367') === '1';
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioBiomes367 || storeOff()) {
    var noop = function () { return false; };
    WIN.__glxAudioBiomes367 = {
      on: 0, off: 1, ver: 367, biomes: BIOMES.slice(),
      setBiome: noop, getBiome: function () { return null; }, setIntensity: noop, duckForBoss: noop,
      stop: noop, start: noop, tick: noop,
      status: function () { return { on: 0, off: 1, timers: 0, listeners: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var XFADE = 3.0; // seconds, within the 2.5-3.5 s brief
  var U = WIN.__glxAudioBiomes367 = {
    on: 1, off: 0, err: null, ver: 367, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    biome: null, autoBiome: null, manualBiome: null, eventBiome: null, source: 'none', rawRegion: null,
    intensity: 1, bossDuck: false, bossAuto: false, peerDuck: 1, suppressed: null, running: true,
    pausedHidden: false, xfade: XFADE,
    gains: { oak_juniper: 0, yew_woods: 0, hawthorn_volcanic: 0, northern_ice: 0 },
    cues: { harp: 0, rustle: 0, mist: 0, canopy: 0, ember: 0, pulse: 0, crystal: 0, creak: 0 },
    biomes: BIOMES.slice()
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String(e && e.stack || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() { try { if (WIN.performance && WIN.performance.now) return WIN.performance.now(); } catch (_) {} return Date.now(); }
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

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
  function isDead() {
    if (g('dead') === true) return true;
    var h = g('hp');
    return typeof h === 'number' && h <= 0;
  }
  function inGame() {
    if (g('paused') || g('started') === false || g('menuOpen')) return false;
    return !isDead();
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
  function isUnderground() {
    try {
      var P = g('P');
      if (P && typeof P.y === 'number' && P.y < -6) return true;
      if (WIN.__uks && WIN.__uks.cave) return true;
      var ck = g('caveK');
      if (typeof ck === 'number' && isFinite(ck) && ck > 0.45) return true;
      var cd = g('caveDepth');
      if (typeof cd === 'function') { var d = cd(); if (typeof d === 'number' && isFinite(d) && d > 3.0) return true; }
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
  function isUfoBattleActive() {
    try {
      var n = WIN.__nightUfo;
      if (n && typeof n.isActive === 'function' && n.isActive()) return true;
      if (n && (n.active === true || n.ufoActive === true)) return true;
    } catch (_) {}
    return false;
  }

  // ---------------- coordination with bosses-realms-365 ----------------
  function bossActive365() {
    try {
      var B = WIN.__audioBossesRealms365;
      if (B && !B.off && (B.boss || B.bossTheme)) return true;
    } catch (_) {}
    try {
      var S = WIN.__audioBossSfx366;
      if (S && !S.off && (S.bossActive === true || S.inCombat === true)) return true;
    } catch (_) {}
    return false;
  }
  // Where 365 already plays a regional ambience, this pack steps back instead of doubling it.
  function peerLevel365(biome) {
    try {
      var B = WIN.__audioBossesRealms365;
      if (!B || B.off) return 1;
      var r = B.region;
      if (!r) return 1;
      if (r === 'outer_space') return 0.3;
      if (r === 'oak_village' && biome === 'oak_juniper') return 0.5;
      if (r === 'black_castle' && biome === 'hawthorn_volcanic') return 0.45;
      if (r === 'snowdonia' && biome === 'northern_ice') return 0.5;
    } catch (_) {}
    return 1;
  }

  // ---------------- shared noise & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var masterGain = null, mixAC = null;
  var laneGain = {}; // biome -> GainNode (equal-power crossfade lane)

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36711, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
      return masterGain;
    }
    try {
      var hpf = AC.createBiquadFilter();
      hpf.type = 'highpass'; hpf.frequency.value = 35; hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3.0;
        comp.attack.value = 0.01; comp.release.value = 0.2;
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
      busAC = AC; busIn = hpf; busOut = out; masterGain = mg;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 5 : 4;
      laneGain = {}; mixAC = null;
      return mg;
    } catch (e) { ERR('bus', e); return dest; }
  }
  function lane(AC, biome) {
    var mg = getBus(AC);
    if (mixAC !== AC) { laneGain = {}; mixAC = AC; }
    if (laneGain[biome]) return laneGain[biome];
    var ln = AC.createGain();
    ln.gain.value = 0;
    ln.connect(mg);
    if (biome === 'oak_juniper') {
      // warm woody body resonance around 430 Hz
      var body = AC.createBiquadFilter();
      body.type = 'peaking'; body.frequency.value = 430; body.Q.value = 0.9; body.gain.value = 3.0;
      ln.disconnect();
      ln.connect(body); body.connect(mg);
      U.nodes++;
    }
    laneGain[biome] = ln;
    U.nodes++;
    return ln;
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
  function sidePan() { return (Math.random() < 0.5 ? -1 : 1) * rnd(0.25, 0.75); }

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
      for (var i = 0; i < v.nodes.length; i++) { try { v.nodes[i].disconnect(); } catch (_) {} }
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
    if (live.length >= CAP) { U.dropped++; return null; }
    var v = { end: bed ? Infinity : now + Math.max(0.05, dur) + 0.08, nodes: [], srcs: [], bed: !!bed };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    return v;
  }
  function track(v, node, isSrc) {
    v.nodes.push(node);
    if (isSrc) v.srcs.push(node);
    return node;
  }

  // ---------------- instruments ----------------
  // Plucked harp / lute string: triangle fundamental + soft octave + faint twelfth, fast attack, natural decay.
  function pluck(AC, v, dest, f, t0, dur, lvl, lute) {
    var o = track(v, AC.createOscillator(), true);
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t0);
    var lp = track(v, AC.createBiquadFilter());
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(6000, f * (lute ? 5 : 7)), t0);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t0 + dur);
    lp.Q.value = 0.7;
    var gn = track(v, AC.createGain());
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + 0.006);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp); lp.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.03);
    var o2 = track(v, AC.createOscillator(), true);
    o2.type = 'sine'; o2.frequency.value = f * 2.003;
    var g2 = track(v, AC.createGain());
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.linearRampToValueAtTime(lvl * (lute ? 0.18 : 0.3), t0 + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.45);
    o2.connect(g2); g2.connect(dest);
    o2.start(t0); o2.stop(t0 + dur * 0.5);
    if (!lute) {
      var o3 = track(v, AC.createOscillator(), true);
      o3.type = 'sine'; o3.frequency.value = f * 3.0;
      var g3 = track(v, AC.createGain());
      g3.gain.setValueAtTime(0.0001, t0);
      g3.gain.linearRampToValueAtTime(lvl * 0.08, t0 + 0.003);
      g3.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.22);
      o3.connect(g3); g3.connect(dest);
      o3.start(t0); o3.stop(t0 + dur * 0.25);
    }
  }
  function swell(AC, v, dest, type, f, t0, dur, lvl, atk, ft, ff, q) {
    var o = track(v, AC.createOscillator(), true);
    o.type = type;
    o.frequency.value = f;
    var head = o;
    if (ft) {
      var fl = track(v, AC.createBiquadFilter());
      fl.type = ft; fl.frequency.value = ff; fl.Q.value = q || 1;
      o.connect(fl); head = fl;
    }
    var gn = track(v, AC.createGain());
    var a = Math.min(atk, dur * 0.45);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + a);
    gn.gain.setValueAtTime(lvl, t0 + Math.max(a, dur - a * 1.2));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    head.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.04);
    return o;
  }
  function noiseBurst(AC, v, dest, ft, f0, f1, q, t0, dur, lvl, atk) {
    var src = track(v, AC.createBufferSource(), true);
    src.buffer = getPink(AC);
    var fl = track(v, AC.createBiquadFilter());
    fl.type = ft;
    fl.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    fl.Q.value = q;
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.004 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl); fl.connect(gn); gn.connect(dest);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.03);
  }

  // ---------------- beds (one persistent voice per active biome lane) ----------------
  var beds = {}; // biome -> { v, AC }
  function bedNoise(AC, v, dest, ft, f, q) {
    var src = track(v, AC.createBufferSource(), true);
    src.buffer = getPink(AC); src.loop = true;
    var fl = track(v, AC.createBiquadFilter());
    fl.type = ft; fl.frequency.value = f; fl.Q.value = q;
    src.connect(fl); fl.connect(dest);
    src.start(0, Math.random() * 1.5);
    return fl;
  }
  function bedOsc(AC, v, dest, type, f, lvl) {
    var o = track(v, AC.createOscillator(), true);
    o.type = type; o.frequency.value = f;
    var gn = track(v, AC.createGain());
    gn.gain.value = lvl;
    o.connect(gn); gn.connect(dest);
    o.start(0);
    return { o: o, g: gn };
  }
  function lfo(AC, v, target, rate, depth) {
    var l = track(v, AC.createOscillator(), true);
    l.frequency.value = rate;
    var lg = track(v, AC.createGain());
    lg.gain.value = depth;
    l.connect(lg); lg.connect(target);
    l.start(0);
  }
  function buildBed(AC, biome) {
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    var out = lane(AC, biome);
    if (biome === 'oak_juniper') {
      // soft meadow breeze: airy 500-1200 Hz band with slow gust
      var br = track(v, AC.createGain()); br.gain.value = 0.05; br.connect(out);
      var bf = bedNoise(AC, v, br, 'bandpass', 800, 0.6);
      lfo(AC, v, bf.frequency, 0.07, 220);
      lfo(AC, v, br.gain, 0.09, 0.025);
      var lowB = track(v, AC.createGain()); lowB.gain.value = 0.03; lowB.connect(out);
      bedNoise(AC, v, lowB, 'lowpass', 260, 0.6);
    } else if (biome === 'yew_woods') {
      // slow bowed D drone: D2 + A2 (fifth) with a faint Eb colour, detuned breath
      var dlp = track(v, AC.createBiquadFilter());
      dlp.type = 'lowpass'; dlp.frequency.value = 520; dlp.Q.value = 0.8;
      dlp.connect(out);
      bedOsc(AC, v, dlp, 'sawtooth', 73.42, 0.05);
      bedOsc(AC, v, dlp, 'sawtooth', 73.42 * 1.004, 0.04);
      bedOsc(AC, v, dlp, 'sine', 110.0, 0.06);
      var eb = bedOsc(AC, v, dlp, 'triangle', 77.78, 0.0);
      lfo(AC, v, eb.g.gain, 0.021, 0.014);
      eb.g.gain.value = 0.014;
      var breath = track(v, AC.createGain()); breath.gain.value = 0.035; breath.connect(out);
      var brf = bedNoise(AC, v, breath, 'bandpass', 420, 1.4);
      lfo(AC, v, brf.frequency, 0.035, 120);
      lfo(AC, v, breath.gain, 0.05, 0.018);
      lfo(AC, v, dlp.frequency, 0.03, 120);
    } else if (biome === 'hawthorn_volcanic') {
      // subterranean rumble
      bedOsc(AC, v, out, 'sine', 38.5, 0.11);
      var rb = bedOsc(AC, v, out, 'sine', 57.7, 0.04);
      lfo(AC, v, rb.g.gain, 0.06, 0.025);
      var rum = track(v, AC.createGain()); rum.gain.value = 0.08; rum.connect(out);
      bedNoise(AC, v, rum, 'lowpass', 110, 0.8);
      // sweeping ash-wind gusts
      var ash = track(v, AC.createGain()); ash.gain.value = 0.07; ash.connect(out);
      var af = bedNoise(AC, v, ash, 'bandpass', 640, 1.1);
      lfo(AC, v, af.frequency, 0.04, 300);
      lfo(AC, v, ash.gain, 0.065, 0.04);
    } else if (biome === 'northern_ice') {
      // clean high-altitude wind sweeps
      var wd = track(v, AC.createGain()); wd.gain.value = 0.075; wd.connect(out);
      var wf = bedNoise(AC, v, wd, 'bandpass', 900, 0.8);
      lfo(AC, v, wf.frequency, 0.05, 380);
      lfo(AC, v, wd.gain, 0.075, 0.04);
      var hi = track(v, AC.createGain()); hi.gain.value = 0.012; hi.connect(out);
      var hf = bedNoise(AC, v, hi, 'bandpass', 3200, 5);
      lfo(AC, v, hf.frequency, 0.09, 700);
      lfo(AC, v, hi.gain, 0.06, 0.008);
      var cold = bedOsc(AC, v, out, 'sine', 98.0, 0.025);
      lfo(AC, v, cold.g.gain, 0.025, 0.012);
    }
    beds[biome] = { v: v, AC: AC };
    return beds[biome];
  }
  function killBed(biome) {
    var b = beds[biome];
    if (!b) return;
    release(b.v);
    delete beds[biome];
  }

  // ---------------- sparse musical cues ----------------
  // D major pentatonic / D Mixolydian colour: D E F# A B C (natural)
  var OAK_SCALE = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
  var OAK_PHRASES = [
    [0, 2, 4, 5, 4, 2, 3, 0],
    [5, 4, 2, 3, 1, 2, 0],
    [0, 4, 5, 7, 6, 5, 4, 2],
    [2, 3, 5, 4, 6, 5, 3, 2, 0],
    [0, 1, 2, 4, 3, 2, 1, 0]
  ];
  var oakPhraseIdx = 0;
  function cueOut(AC, biome, pan) { return makePanner(AC, pan, lane(AC, biome)); }

  function playHarp() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 7.5); if (!v) return false;
    var out = cueOut(AC, 'oak_juniper', rnd(-0.35, 0.35));
    var t = AC.currentTime + 0.05;
    var ph = OAK_PHRASES[oakPhraseIdx % OAK_PHRASES.length]; oakPhraseIdx++;
    var lute = Math.random() < 0.3;
    var shift = Math.random() < 0.25 ? 1 : 0;
    var tt = t;
    for (var i = 0; i < ph.length; i++) {
      var idx = clamp(ph[i] + shift, 0, OAK_SCALE.length - 1);
      var last = i === ph.length - 1;
      var f = OAK_SCALE[idx];
      pluck(AC, v, out, f, tt, last ? 3.2 : rnd(1.6, 2.3), last ? 0.075 : rnd(0.05, 0.068), lute);
      // gentle rubato: slightly stretched phrase ends
      var step = 0.36 * (i >= ph.length - 3 ? 1.18 : 1) * rnd(0.94, 1.07);
      tt += step;
    }
    // warm low root underneath the phrase (body)
    pluck(AC, v, out, 146.83, t, 3.6, 0.05, true);
    if (Math.random() < 0.5) pluck(AC, v, out, 220.0, t + 0.02, 3.2, 0.035, true);
    U.cues.harp++;
    return true;
  }
  function playRustle() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 1.6); if (!v) return false;
    var out = cueOut(AC, 'oak_juniper', sidePan());
    var t = AC.currentTime + 0.03;
    var n = 3 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) noiseBurst(AC, v, out, 'bandpass', rnd(2600, 4200), rnd(1800, 2600), 1.6, t + i * rnd(0.08, 0.16), rnd(0.08, 0.16), rnd(0.012, 0.022), 0.02);
    U.cues.rustle++;
    return true;
  }
  // Yew: D Dorian / Phrygian colour tones for hollow mist swells
  var YEW_TONES = [293.66, 311.13, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33];
  function playMist() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 8.5); if (!v) return false;
    var pan = sidePan() * 0.8;
    var out = cueOut(AC, 'yew_woods', pan);
    var t = AC.currentTime + 0.05;
    var f = YEW_TONES[Math.floor(Math.random() * YEW_TONES.length)];
    var dur = rnd(5.5, 7.5);
    var o = swell(AC, v, out, 'sine', f, t, dur, 0.04, dur * 0.42, 'lowpass', 1800, 0.7);
    // hollow ocarina breath
    noiseBurst(AC, v, out, 'bandpass', f * 1.01, f, 6, t + dur * 0.1, dur * 0.8, 0.008, dur * 0.35);
    if (Math.random() < 0.6) {
      var f2 = f * (Math.random() < 0.5 ? 1.4983 : 1.1892);
      swell(AC, v, cueOut(AC, 'yew_woods', -pan * 0.6), 'sine', f2, t + rnd(0.8, 1.6), dur * 0.8, 0.02, dur * 0.35, 'lowpass', 2200, 0.7);
    }
    // slow vibrato-free, slight drift
    try { o.frequency.setValueAtTime(f * 0.997, t); o.frequency.linearRampToValueAtTime(f, t + dur * 0.6); } catch (_) {}
    U.cues.mist++;
    return true;
  }
  function playCanopy() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 3.0); if (!v) return false;
    var out = cueOut(AC, 'yew_woods', sidePan());
    var t = AC.currentTime + 0.03;
    // damp forest canopy resonance: soft low wood knock with short tail
    var f = rnd(140, 210);
    swell(AC, v, out, 'sine', f, t, 0.9, 0.035, 0.004, null);
    noiseBurst(AC, v, out, 'bandpass', f * 4, f * 2.5, 3, t, 0.25, 0.018, 0.003);
    swell(AC, v, cueOut(AC, 'yew_woods', sidePan()), 'sine', f * 0.75, t + rnd(0.35, 0.6), 1.2, 0.014, 0.01, null);
    U.cues.canopy++;
    return true;
  }
  function playEmbers() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 2.4); if (!v) return false;
    var t = AC.currentTime + 0.03;
    var n = 3 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var out = cueOut(AC, 'hawthorn_volcanic', sidePan());
      noiseBurst(AC, v, out, 'bandpass', rnd(1400, 3600), 0, rnd(2.5, 5), t + rnd(0, 1.8), rnd(0.012, 0.035), rnd(0.02, 0.045), 0.001);
    }
    U.cues.ember++;
    return true;
  }
  // E Phrygian: E F G A B C D
  var PHR = [0, 1, 3, 5, 7, 8, 10];
  function phr(deg, oct) { var o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return midi(40 + PHR[i] + 12 * o + 12 * (oct || 0)); }
  var pulseStep = 0;
  function playPulse() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 9.0); if (!v) return false;
    var out = cueOut(AC, 'hawthorn_volcanic', rnd(-0.25, 0.25));
    var t = AC.currentTime + 0.05;
    var seq = [[0, 1], [1, 0], [4, 1], [0, 1]];
    var d = seq[pulseStep % seq.length]; pulseStep++;
    var f = phr(d[0], d[1]);
    var dur = rnd(6.0, 8.0);
    // dark modal cello: bowed saw through warm lowpass, slow swell
    swell(AC, v, out, 'sawtooth', f, t, dur, 0.035, dur * 0.35, 'lowpass', 620, 1.1);
    swell(AC, v, out, 'sawtooth', f * 1.0035, t, dur, 0.025, dur * 0.38, 'lowpass', 560, 1.0);
    // distant horn colour a fifth above, very soft
    if (Math.random() < 0.5) swell(AC, v, cueOut(AC, 'hawthorn_volcanic', sidePan() * 0.5), 'triangle', f * 1.4983 * 2, t + dur * 0.2, dur * 0.7, 0.012, dur * 0.3, 'lowpass', 1100, 0.8);
    U.cues.pulse++;
    return true;
  }
  function playCrystal() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 6.5); if (!v) return false;
    var out = cueOut(AC, 'northern_ice', sidePan() * 0.8);
    var t = AC.currentTime + 0.04;
    var roots = [1174.66, 1318.51, 1567.98, 1760.0];
    var f = roots[Math.floor(Math.random() * roots.length)];
    var n = 2 + Math.floor(Math.random() * 2);
    for (var i = 0; i < n; i++) {
      var fi = i === 0 ? f : i === 1 ? f * 1.4983 : f * 2.0;
      if (fi > 5200) fi *= 0.5;
      var t0 = t + i * rnd(0.18, 0.4);
      swell(AC, v, out, i % 2 ? 'triangle' : 'sine', fi, t0, rnd(3.2, 5.0), 0.016 / (1 + i * 0.4), 0.01, 'lowpass', 6000, 0.7);
      swell(AC, v, out, 'sine', fi * 2.76, t0, 1.2, 0.003, 0.004, null); // glassy inharmonic glint
    }
    U.cues.crystal++;
    return true;
  }
  function playCreak() {
    var AC = getAC(); if (!AC) return false;
    var v = allocVoice(AC, 4.5); if (!v) return false;
    var out = cueOut(AC, 'northern_ice', sidePan());
    var t = AC.currentTime + 0.03;
    if (Math.random() < 0.55) {
      // icy creak: resonant band sliding slowly
      noiseBurst(AC, v, out, 'bandpass', rnd(380, 520), rnd(620, 900), 14, t, rnd(1.4, 2.2), 0.03, 0.5);
    } else {
      // distant icy bell
      var f = rnd(880, 1320);
      swell(AC, v, out, 'sine', f, t, 3.6, 0.02, 0.005, null);
      swell(AC, v, out, 'sine', f * 2.41, t, 1.6, 0.005, 0.003, null);
    }
    U.cues.creak++;
    return true;
  }

  var nextCue = {};
  function due(k, t, lo, hi) {
    if (!nextCue[k]) { nextCue[k] = t + rnd(lo, hi) * 400; return false; }
    if (t >= nextCue[k]) { nextCue[k] = t + rnd(lo, hi) * 1000; return true; }
    return false;
  }
  function cueTick(biome, t, allowed) {
    if (!allowed || !biome) return;
    if (biome === 'oak_juniper') {
      if (due('harp', t, 7, 13)) playHarp();
      if (due('rustle', t, 5, 11)) playRustle();
    } else if (biome === 'yew_woods') {
      if (due('mist', t, 9, 16)) playMist();
      if (due('canopy', t, 7, 14)) playCanopy();
    } else if (biome === 'hawthorn_volcanic') {
      if (due('ember', t, 3, 7)) playEmbers();
      if (due('pulse', t, 10, 17)) playPulse();
    } else if (biome === 'northern_ice') {
      if (due('crystal', t, 6, 12)) playCrystal();
      if (due('creak', t, 9, 18)) playCreak();
    }
  }

  // ============================================================================
  // BIOME DETECTION
  // ============================================================================
  var ALIAS = {
    oak: 'oak_juniper', oak_woods: 'oak_juniper', oakwoods: 'oak_juniper', oak_village: 'oak_juniper',
    juniper: 'oak_juniper', juniper_moor: 'oak_juniper', junipermoor: 'oak_juniper', ireland: 'oak_juniper',
    emerald: 'oak_juniper', emerald_glens: 'oak_juniper', killarney_woods: 'oak_juniper',
    yew: 'yew_woods', yew_woods: 'yew_woods', yewwoods: 'yew_woods',
    hawthorn: 'hawthorn_volcanic', hawthorn_scrub: 'hawthorn_volcanic', hawthorndarkwoods: 'hawthorn_volcanic',
    darkwoods: 'hawthorn_volcanic', black_castle: 'hawthorn_volcanic', blackcastle: 'hawthorn_volcanic',
    blackskeletoncastle: 'hawthorn_volcanic', skeleton: 'hawthorn_volcanic', skeleton_castle: 'hawthorn_volcanic',
    skel_castle: 'hawthorn_volcanic', volcanic: 'hawthorn_volcanic',
    northern: 'northern_ice', northern_highlands: 'northern_ice', highlands: 'northern_ice', highland: 'northern_ice',
    snowdonia: 'northern_ice', ice: 'northern_ice', ice_wall: 'northern_ice', icewall: 'northern_ice',
    icewallrim: 'northern_ice', glacier: 'northern_ice', snow: 'northern_ice', scots_pine: 'northern_ice',
    pine: 'northern_ice', highlandpine: 'northern_ice'
  };
  function normalize(name) {
    if (name == null) return null;
    var s = String(name).toLowerCase().replace(/[\s\-]+/g, '_');
    if (BIOMES.indexOf(s) >= 0) return s;
    if (ALIAS[s]) return ALIAS[s];
    var c = s.replace(/_/g, '');
    if (ALIAS[c]) return ALIAS[c];
    return null;
  }
  function blackCastlePos() {
    try {
      var L = g('g9castles');
      if (L && L.length) for (var i = 0; i < L.length; i++) if (L[i] && L[i][0] === 'black') return [L[i][1], L[i][2]];
    } catch (_) {}
    try {
      var G = WIN.__gb6;
      var bc = G && typeof G.blackC === 'function' && G.blackC();
      if (bc) return [bc.x != null ? bc.x : bc[1], bc.z != null ? bc.z : bc[2]];
    } catch (_) {}
    return null;
  }
  function wallDist(P) {
    try {
      var B = WIN.__ukb;
      if (B && typeof B.X0 === 'number') return Math.min(P.x - B.X0, B.X1 - P.x, P.z - B.Z0, B.Z1 - P.z);
    } catch (_) {}
    return Infinity;
  }
  function snowUnder(P) {
    try {
      var getB = g('getB'), T = g('T');
      if (typeof getB !== 'function') return false;
      var x = Math.floor(P.x), z = Math.floor(P.z), y = Math.floor(P.y);
      for (var dy = 0; dy >= -2; dy--) {
        var b = getB(x, y + dy, z);
        if (T && ((T.SNOW != null && b === T.SNOW) || (T.ICE != null && b === T.ICE))) return true;
        if (b === 178 || b === 255) return true;
      }
    } catch (_) {}
    return false;
  }
  var eventAutoAt = null;
  function detectSafe() { try { return detectBiome(); } catch (_) { return null; } }
  function detectBiome() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return null;
    U.rawRegion = null;
    // 1) disc-world map regions
    var reg = null;
    try {
      var DM = WIN.__discMap364;
      if (DM && typeof DM.regionAt === 'function' && DM.built !== false) reg = DM.regionAt(P.x, P.z);
    } catch (_) {}
    // 2) firmament visual zone
    var zone = null;
    try {
      var VF = WIN.__visFirmament;
      if (VF && !VF.off && typeof VF.zone === 'string' && VF.zone !== 'none') zone = VF.zone;
    } catch (_) {}
    // Black Skeleton Castle zone overrides
    try {
      var bc = blackCastlePos();
      if (bc && typeof bc[0] === 'number' && Math.hypot(bc[0] - P.x, bc[1] - P.z) < 100) { U.rawRegion = 'black_castle'; return 'hawthorn_volcanic'; }
    } catch (_) {}
    if (zone === 'blackcastle') { U.rawRegion = zone; return 'hawthorn_volcanic'; }
    if (reg === 'ice_wall' || zone === 'icewall') { U.rawRegion = reg || zone; return 'northern_ice'; }
    if (reg === 'space' || reg === 'outer_realms' || zone === 'deepspace') { U.rawRegion = reg || zone; return null; }
    if (reg) {
      U.rawRegion = reg;
      var m = normalize(reg);
      if (m) return m;
      if (reg === 'ocean') return null;
    }
    if (zone) {
      U.rawRegion = U.rawRegion || zone;
      var mz = normalize(zone);
      if (mz) return mz;
    }
    // 3) Ice Wall rim by UK barrier bounds
    if (wallDist(P) < 120) { U.rawRegion = 'ice_wall_rim'; return 'northern_ice'; }
    if (snowUnder(P)) { U.rawRegion = 'snow'; return 'northern_ice'; }
    // 4) native biome map
    try {
      var bio = WIN.__bio;
      if (bio && typeof bio.at === 'function') {
        var b = bio.at(Math.floor(P.x), Math.floor(P.z));
        if (b) { U.rawRegion = U.rawRegion || b; var mb = normalize(b); if (mb) return mb; }
      }
    } catch (_) {}
    // 5) explicit hooks
    try {
      var hook = WIN.__glxBiome || WIN.__biome;
      if (typeof hook === 'function') hook = hook();
      if (typeof hook === 'string') { var mh = normalize(hook); if (mh) return mh; }
    } catch (_) {}
    return null;
  }

  // ============================================================================
  // CROSSFADE (equal-power, ~3 s)
  // ============================================================================
  var fade = {}; // biome -> { from, to, start, cur }
  for (var fi = 0; fi < BIOMES.length; fi++) fade[BIOMES[fi]] = { from: 0, to: 0, start: -1e9, cur: 0 };
  function fadeValue(f, t) {
    if (f.start < -1e8) return f.to;
    var k = clamp((t - f.start) / XFADE, 0, 1);
    // equal-power interpolation between from and to
    var a = Math.cos(k * Math.PI / 2), b = Math.sin(k * Math.PI / 2);
    return Math.sqrt(f.from * f.from * a * a + f.to * f.to * b * b) * (f.to >= f.from ? 1 : 1);
  }
  function setFadeTarget(biome, target, t) {
    var f = fade[biome];
    if (Math.abs(f.to - target) < 1e-4) return;
    f.from = fadeValue(f, t);
    f.to = target;
    f.start = t;
  }

  // ============================================================================
  // SCHEDULER
  // ============================================================================
  var duckSmooth = 1;
  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      var t = nowMs() / 1000;
      var auto = null;
      try { auto = detectBiome(); } catch (e) { ERR('detect', e); }
      U.autoBiome = auto;
      if (U.eventBiome && auto !== eventAutoAt && auto !== U.eventBiome) U.eventBiome = null;
      var biome = U.manualBiome || U.eventBiome || auto;
      if (U.manualBiome === 'none') biome = null;
      U.biome = biome;
      U.source = U.manualBiome ? 'manual' : U.eventBiome ? 'event' : auto ? 'auto' : 'none';

      var boss = bossActive365();
      U.bossAuto = boss;
      var playing = inGame() && U.running;
      var hidden = isHidden();
      U.pausedHidden = hidden;
      var uw = isSubmerged();
      var dim = inOtherDim() || isInsideTardis();
      var under = isUnderground();
      U.suppressed = !U.running ? 'stopped' : !playing ? 'paused' : hidden ? 'hidden' : dim ? 'dimension' : uw ? 'underwater' : under ? 'underground' : null;

      var mus = vol('music', 0.6), sfx = vol('sfx', 0.8);
      var level = U.suppressed ? 0 : (isMuted() ? 0 : clamp(0.5 * mus + 0.5 * sfx, 0, 1.2) * 0.62 * U.intensity);
      if (isUfoBattleActive()) level *= 0.4;
      var duckTarget = (U.bossDuck || boss) ? 0.15 : 1;
      duckSmooth += (duckTarget - duckSmooth) * 0.5;
      level *= duckSmooth;
      var peer = peerLevel365(biome);
      U.peerDuck = peer;
      level *= peer;

      if (!AC) return;
      prune(AC.currentTime || 0);
      var mg = getBus(AC);
      if (mg && mg.gain) setParam(mg.gain, level, AC, U.suppressed === 'hidden' ? 0.25 : 0.6);

      var audible = level > 0.0005;
      for (var i = 0; i < BIOMES.length; i++) {
        var b = BIOMES[i];
        var active = b === biome;
        setFadeTarget(b, active ? 1 : 0, t);
        var fv = fadeValue(fade[b], t);
        fade[b].cur = fv;
        if ((active || fv > 0.001) && !beds[b] && audible) buildBed(AC, b);
        var ln = laneGain[b];
        if (ln) {
          // schedule the equal-power curve smoothly between ticks
          try {
            var now = AC.currentTime || 0;
            ln.gain.cancelScheduledValues(now);
            ln.gain.setValueAtTime(Math.max(0, ln.gain.value), now);
            ln.gain.linearRampToValueAtTime(fv, now + 1.0);
          } catch (_) { setParam(ln.gain, fv, AC, 0.4); }
        }
        U.gains[b] = +fv.toFixed(3);
        if (!active && fv < 0.002 && beds[b] && t - fade[b].start > XFADE + 1.5) killBed(b);
        if (!audible && beds[b] && !active) killBed(b);
      }
      cueTick(biome, nowMs(), audible && fade[biome] && fade[biome].cur > 0.5);
    } catch (e) { ERR('tick', e); }
  }

  // ============================================================================
  // EVENTS
  // ============================================================================
  var handlers = [];
  function on(target, name, fn) {
    try {
      if (target && typeof target.addEventListener === 'function') {
        target.addEventListener(name, fn);
        handlers.push([target, name, fn]);
        U.listeners = handlers.length;
      }
    } catch (_) {}
  }
  function onBiomeEvent(e) {
    try {
      var d = e && e.detail;
      var name = d == null ? null : (typeof d === 'string' ? d : (d.biome || d.region || d.zone || d.name));
      eventAutoAt = detectSafe();
      if (name == null) { U.eventBiome = null; return; }
      var m = normalize(name);
      U.eventBiome = m || (String(name).toLowerCase() === 'none' ? null : U.eventBiome);
      if (!m) U.eventBiome = null;
    } catch (_) {}
  }
  on(WIN, 'glx:biome-change', onBiomeEvent);
  on(WIN, 'glx:region-change', onBiomeEvent);
  function gesture() {
    try { var AC = getAC(); if (AC && AC.state === 'suspended' && typeof AC.resume === 'function' && !isHidden()) AC.resume(); } catch (_) {}
  }
  try {
    var DOC = WIN.document;
    if (DOC) {
      on(DOC, 'visibilitychange', function () {
        try {
          var AC = getAC();
          if (DOC.hidden) {
            if (masterGain) setParam(masterGain.gain, 0, AC, 0.2);
          } else {
            gesture();
            tick();
          }
        } catch (_) {}
      });
      on(DOC, 'pointerdown', gesture);
      on(DOC, 'touchstart', gesture);
      on(DOC, 'keydown', gesture);
    }
  } catch (_) {}

  // ============================================================================
  // PUBLIC API
  // ============================================================================
  var mainTimer = null;
  function startTimer() {
    if (mainTimer != null) return;
    try { mainTimer = WIN.setInterval(tick, 1000); U.timers = 1; } catch (e) { ERR('timer', e); }
  }
  function stopTimer() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
  }
  function killAll() {
    for (var i = 0; i < BIOMES.length; i++) killBed(BIOMES[i]);
    for (var j = live.length - 1; j >= 0; j--) release(live[j]);
  }
  U.setBiome = function (name) {
    if (name == null || name === 'auto') { U.manualBiome = null; return true; }
    if (name === 'none' || name === false || name === 'off') { U.manualBiome = 'none'; return true; }
    var m = normalize(name);
    if (!m) return false;
    U.manualBiome = m;
    return true;
  };
  U.getBiome = function () { return U.biome; };
  U.setIntensity = function (x) { U.intensity = clamp(x, 0, 1); return U.intensity; };
  U.duckForBoss = function (b) { U.bossDuck = !!b; return U.bossDuck; };
  U.stop = function () {
    U.running = false;
    stopTimer();
    try { var AC = getAC(); if (masterGain && AC) setParam(masterGain.gain, 0, AC, 0.3); } catch (_) {}
    killAll();
    return true;
  };
  U.start = function () {
    U.running = true;
    startTimer();
    try { tick(); } catch (_) {}
    return true;
  };
  U.tick = tick;
  U.detectBiome = detectBiome;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 367, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err, ticks: U.ticks,
      biome: U.biome, autoBiome: U.autoBiome, manualBiome: U.manualBiome, eventBiome: U.eventBiome, source: U.source,
      rawRegion: U.rawRegion, intensity: U.intensity, bossDuck: U.bossDuck, bossAuto: U.bossAuto, peerDuck: U.peerDuck,
      suppressed: U.suppressed, running: U.running, pausedHidden: U.pausedHidden,
      gains: { oak_juniper: U.gains.oak_juniper, yew_woods: U.gains.yew_woods, hawthorn_volcanic: U.gains.hawthorn_volcanic, northern_ice: U.gains.northern_ice },
      beds: Object.keys(beds), cues: U.cues, master: masterGain ? masterGain.gain.value : null
    };
  };

  startTimer();
})(typeof window !== 'undefined' ? window : this);
