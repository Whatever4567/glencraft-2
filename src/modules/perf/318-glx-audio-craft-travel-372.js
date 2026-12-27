
/* GLX audio-craft-travel-372: Crafting & Village Interactions + Loch Boat & Firmament Map Travel (Pack 6).
   1) Crafting & village interactions:
     'craft'           wood-bench craft click: crisp two-part oak mallet tap + hardwood lock-in knock
                       (warm 340 Hz bandpass body + 1.25 kHz transient + woody low body, slight pitch variation).
     'furnace_ignite'  stone-furnace ignition: low stone-hearth whoosh (bandpass noise sweep 140 -> 620 -> 260 Hz)
                       + bright flint-spark crackle.
     'furnace_smelt'   warm smelt hiss: sustained-then-tapering molten-hearth hiss + warm stone glow
                       (filtered noise 750 -> 2200 Hz + soft 180 Hz stone hum).
     'chest_open'      short heavy oak hinge creak (FM-modulated wood resonance 210 -> 340 Hz) + crisp iron clasp click.
     'chest_close'     solid oak lid thud (140 -> 65 Hz) + tight metallic latch snap.
   2) Loch boat & Firmament map travel:
     'boat_hull'       continuous wooden-hull water-lap bed while in a boat and moving: gentle hull creak +
                       rhythmic water lap, modulated by boat speed, 1.8 s smooth crossfades; silent when stopped.
     'oar_dip'         soft oar dip & stroke: organic paddle plunge + water-sweep pull, on rowing cadence.
     'map_open' / 'map_close'  crisp parchment unfurl / fold: dry vellum rustle (dual-stage 1.4-4.2 kHz noise
                       with crisp paper-crease micro-envelopes).
     'travel_chime'    warm Celtic harmonic travel chime: open-fifth D / A harp-bell bloom (D4 + A4 + D5 + F#5)
                       with a 430 Hz woody body and a 2.6 s silky decay.
   Detection (read-only, defensive, try/catch): lexical openChestKey / openFurnaceKey / furnaces / inv / riding / boats,
   window.__map1357.open, window.__discMapUi366.tps, window.__discMap364.regionAt, plus passive capture-phase
   pointer/click observation of the crafting list, chest close and disc-map teleport controls, plus window events
   'glx:craft', 'glx:furnace-ignite', 'glx:furnace-smelt', 'glx:chest-open', 'glx:chest-close', 'glx:boat-oar',
   'glx:map-open', 'glx:map-close', 'glx:land-travel', 'glx:region-change'.
   Coordination: when glx-audio-highlands-362 is active (it already plays rowing oar dips and hull creaks), the
   automatic oar strokes step back so they never double up; manual / event oar strokes still play.
   Ducks to 15% during boss fights (365 boss / bossTheme, 366 bossActive / inCombat, or duckForBoss).
   Silent when muted, dead, not started, tab hidden, or stopped. While paused only the map parchment cues may play
   (the full-screen map pauses the world). Crafting / chest / furnace cues may play while their panels are open.
   The boat hull bed is also silent underwater, underground, in outer space, in the TARDIS / other realms,
   while paused or while a panel is open.
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops, one 600 ms timer,
   pre-baked reusable noise buffers, strict voice cap <= 12 (bed included), finished nodes disconnected.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   playSound is never wrapped; the real sheep recordings (window.__c254) stay untouched.
   API: window.__glxAudioCraftTravel372 = { playCraft(kind, opts), playTravel(kind, opts), playBoat(kind, opts),
        setBoatSpeed(0..1|null), setIntensity(0..1), duckForBoss(bool), stop(), start(), tick(), status() }.
   Off-switches: ?noAudioCraftTravel372=1 (and ?noaudiocrafttravel372, case-insensitive or bare),
                 window.__noAudioCraftTravel372, localStorage.glen_noAudioCraftTravel372 === '1'
                 (lowercase glen_noaudiocrafttravel372 also accepted). */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__glxAudioCraftTravel372) return;

  var CRAFT_KINDS = ['craft', 'furnace_ignite', 'furnace_smelt', 'chest_open', 'chest_close'];
  var TRAVEL_KINDS = ['oar_dip', 'map_open', 'map_close', 'travel_chime'];
  var CAP = 12;
  var TICK_MS = 600;
  var XFADE_TC = 0.6; // setTargetAtTime constant: ~1.8 s to settle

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
        if (k.toLowerCase() === 'noaudiocrafttravel372') {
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
      return ls.getItem('glen_noAudioCraftTravel372') === '1' || ls.getItem('glen_noaudiocrafttravel372') === '1';
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioCraftTravel372 || storeOff()) {
    var noop = function () { return false; };
    WIN.__glxAudioCraftTravel372 = {
      on: 0, off: 1, ver: 372, craftKinds: CRAFT_KINDS.slice(), travelKinds: TRAVEL_KINDS.slice(), cap: CAP, live: 0, timers: 0, listeners: 0,
      playCraft: noop, playTravel: noop, playBoat: noop, setBoatSpeed: noop, setIntensity: noop, duckForBoss: noop,
      stop: noop, start: noop, tick: noop,
      status: function () { return { on: 0, off: 1, ver: 372, timers: 0, listeners: 0, live: 0, cap: CAP }; }
    };
    return;
  }

  var U = WIN.__glxAudioCraftTravel372 = {
    on: 1, off: 0, err: null, ver: 372, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, disconnected: 0, buffersMade: 0, routedTo: null, ticks: 0,
    running: true, suppressed: null, bossDuck: false, bossAuto: false, duck: 1, intensity: 1,
    counts: { craft: 0, furnace_ignite: 0, furnace_smelt: 0, chest_open: 0, chest_close: 0,
      boat_hull: 0, oar_dip: 0, map_open: 0, map_close: 0, travel_chime: 0 },
    skipped: 0, lastCue: null,
    inBoat: false, boatSpeed: 0, boatSpeedManual: null, hullOn: false, hullGain: 0, oarSide: 1, oarAutoSkips362: 0, coord362: false,
    chestOpen: false, furnaceOpen: false, mapOpen: false, region: null, seenRegions: [],
    events: { craft: 0, furnaceIgnite: 0, furnaceSmelt: 0, chestOpen: 0, chestClose: 0, boatOar: 0, mapOpen: 0, mapClose: 0, landTravel: 0, regionChange: 0, dom: 0 },
    craftKinds: CRAFT_KINDS.slice(), travelKinds: TRAVEL_KINDS.slice()
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() { try { if (WIN.performance && WIN.performance.now) return WIN.performance.now(); } catch (_) {} return Date.now(); }

  // Lexical game globals live in classic script scope; read them defensively.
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
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (typeof s === 'number' && isFinite(s)) return s; } } catch (_) {}
    var SEA = g('SEA');
    return (typeof SEA === 'number' && isFinite(SEA)) ? SEA : 31;
  }

  // ---------------- guards ----------------
  function isMuted() {
    var SET = g('SET');
    if (SET && (SET.muted === true || SET.muted === 1)) return true;
    if (SET) {
      var s = Number(SET.sfx);
      if (isFinite(s) && s <= 0.001) return true;
    }
    return false;
  }
  function sfxScale() {
    var SET = g('SET');
    if (!SET) return 0.8;
    var v = Number(SET.sfx);
    if (!isFinite(v)) return 0.8;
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
  function mapIsOpen() {
    try { var m = WIN.__map1357; if (m && m.open) return true; } catch (_) {}
    try {
      var d = WIN.document;
      var ov = d && d.getElementById && d.getElementById('map1357');
      if (ov && ov.classList && ov.classList.contains('on')) return true;
    } catch (_) {}
    return false;
  }
  // base: returns null when a cue may play, else the reason
  function baseBlock() {
    if (!U.running) return 'stopped';
    if (isHidden()) return 'hidden';
    if (g('started') === false) return 'not_started';
    if (isDead()) return 'dead';
    if (isMuted()) return 'muted';
    return null;
  }
  function cueBlock(kind) {
    var b = baseBlock();
    if (b) return b;
    if (g('paused')) {
      var isMap = kind === 'map_open' || kind === 'map_close';
      if (!(isMap && (mapIsOpen() || nowMs() - lastMapSeen < 1500))) return 'paused';
    }
    return null;
  }
  function isInsideTardis() {
    try { var d = WIN.__tardisDim347; if (d && d.active) return true; } catch (_) {}
    try { if (WIN.__tardisInterior || WIN.__inTardis) return true; } catch (_) {}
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
      var getB = g('getB'), P = g('P');
      if (typeof getB === 'function' && P && typeof P.x === 'number') {
        var eye = g('EYE');
        if (typeof eye !== 'number' || !isFinite(eye)) eye = 1.6;
        if (isWaterId(getB(Math.floor(P.x), Math.floor((P.y || 0) + eye), Math.floor(P.z)))) return true;
      } else if (typeof WIN.__uwK === 'number' && WIN.__uwK > 0.6) return true;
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
      if (typeof cd === 'function') { var d = cd(); if (typeof d === 'number' && isFinite(d) && d > 3.0) return true; }
      var C4 = WIN.__glxAudioCavesRealms370;
      if (C4 && !C4.off && C4.space === 'caves') return true;
    } catch (_) {}
    return false;
  }
  function isOuterSpace() {
    try {
      var P = g('P');
      var DM = WIN.__discMap364;
      if (P && DM && typeof DM.regionAt === 'function' && DM.built !== false) {
        var r = DM.regionAt(P.x, P.z);
        if (r === 'outer_realms' || r === 'space' || r === 'outer_space') return true;
      }
      var VF = WIN.__visFirmament;
      if (VF && !VF.off && VF.zone === 'deepspace') return true;
      var C4 = WIN.__glxAudioCavesRealms370;
      if (C4 && !C4.off && C4.space === 'starry_edge') return true;
    } catch (_) {}
    return false;
  }
  function bossActive() {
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
  function active362() {
    try { var H = WIN.__audioHighlands362; return !!(H && !H.off && H.on !== 0); } catch (_) { return false; }
  }

  // ---------------- shared noise & protective bus ----------------
  var resAC = null, pinkBuf = null, whiteBuf = null;
  var busAC = null, busOut = null, busToMaster = false, masterGain = null;
  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 3.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 37211, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    var s = 37277;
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
      busAC = AC; busOut = out; masterGain = mg;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 5 : 4;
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
  function cueDest(AC, v, pan) {
    var bus = getBus(AC);
    var pn = makePanner(AC, pan, bus);
    if (pn !== bus) track(v, pn);
    return pn;
  }

  // ---------------- voice manager (strict cap <= 12, bed included) ----------------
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
    if (live.length >= CAP) { U.dropped++; return null; }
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
    hull = null;
    U.hullOn = false; U.hullGain = 0;
  }

  // ---------------- instruments ----------------
  function osc(AC, v, dest, type, pts, t0, dur, lvl, atk, rel, ft, ff, q) {
    var o = track(v, AC.createOscillator(), true);
    o.type = type;
    o.frequency.setValueAtTime(pts[0][1], t0 + pts[0][0]);
    for (var i = 1; i < pts.length; i++) o.frequency.exponentialRampToValueAtTime(Math.max(20, pts[i][1]), t0 + pts[i][0]);
    var head = o;
    if (ft) {
      var fl = track(v, AC.createBiquadFilter());
      fl.type = ft; fl.frequency.value = ff; fl.Q.value = q || 1;
      o.connect(fl); head = fl;
    }
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.05 : atk, dur * 0.5);
    var r = Math.min(rel == null ? dur * 0.3 : rel, dur - a);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + a);
    gn.gain.setValueAtTime(lvl, t0 + dur - r);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    head.connect(gn); gn.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
    return { o: o, g: gn };
  }
  function noiseBurst(AC, v, dest, white, ft, f0, f1, q, t0, dur, lvl, atk, hold) {
    var s = track(v, AC.createBufferSource(), true);
    s.buffer = white ? getWhite(AC) : getPink(AC);
    var fl = track(v, AC.createBiquadFilter());
    fl.type = ft; fl.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    fl.Q.value = q;
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.01 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + a);
    if (hold) gn.gain.setValueAtTime(lvl, t0 + Math.min(dur - 0.01, a + hold));
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(gn); gn.connect(dest);
    try { s.start(t0, Math.random() * 1.0); } catch (_) { s.start(t0); }
    s.stop(t0 + dur + 0.03);
    return { s: s, f: fl, g: gn };
  }
  // noise with an arbitrary filter contour [[t, f], ...]
  function noiseSweep(AC, v, dest, white, ft, pts, q, t0, dur, lvl, atk) {
    var n = noiseBurst(AC, v, dest, white, ft, pts[0][1], pts[0][1], q, t0, dur, lvl, atk);
    for (var i = 1; i < pts.length; i++) n.f.frequency.exponentialRampToValueAtTime(Math.max(20, pts[i][1]), t0 + pts[i][0]);
    return n;
  }
  function lvlScale(o) {
    var k = sfxScale() * U.intensity * U.duck;
    if (o && typeof o.gain === 'number') k *= clamp(o.gain, 0, 2);
    return k;
  }

  // ---------------- crafting & village cues ----------------
  function cueCraft(AC, v, o, k) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.01;
    var p = rnd(0.94, 1.07);
    // part 1: oak mallet tap
    noiseBurst(AC, v, d, true, 'bandpass', 1250 * p, 1250 * p, 1.6, t0, 0.045, 0.16 * k, 0.0015);
    osc(AC, v, d, 'sine', [[0, 340 * p], [0.09, 300 * p]], t0, 0.11, 0.13 * k, 0.002, 0.09, 'bandpass', 340 * p, 2.2);
    // part 2: hardwood lock-in knock ~70 ms later
    var t1 = t0 + rnd(0.06, 0.08);
    noiseBurst(AC, v, d, true, 'bandpass', 1100 * p, 900 * p, 1.4, t1, 0.04, 0.11 * k, 0.0015);
    osc(AC, v, d, 'triangle', [[0, 215 * p], [0.14, 170 * p]], t1, 0.17, 0.12 * k, 0.003, 0.14, 'lowpass', 900, 0.9);
    osc(AC, v, d, 'sine', [[0, 340 * p * 1.5]], t1, 0.08, 0.035 * k, 0.002, 0.07);
    return 0.3;
  }
  function cueIgnite(AC, v, o, k) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.01;
    // flint strike
    noiseBurst(AC, v, d, true, 'highpass', 3800, 3000, 0.8, t0, 0.035, 0.09 * k, 0.001);
    osc(AC, v, d, 'sine', [[0, 3100], [0.05, 2400]], t0, 0.06, 0.03 * k, 0.001, 0.05);
    // hearth whoosh: 140 -> 620 -> 260 Hz
    noiseSweep(AC, v, d, false, 'bandpass', [[0, 140], [0.28, 620], [0.95, 260]], 1.1, t0 + 0.03, 1.0, 0.2 * k, 0.12);
    osc(AC, v, d, 'sine', [[0, 90], [0.8, 60]], t0 + 0.05, 0.9, 0.05 * k, 0.15, 0.5);
    // flint-spark crackle
    for (var i = 0; i < 6; i++) {
      var tc = t0 + 0.12 + rnd(0, 0.7);
      noiseBurst(AC, v, d, true, 'bandpass', rnd(2200, 4600), null, 3.0, tc, rnd(0.012, 0.03), rnd(0.03, 0.07) * k, 0.001);
    }
    return 1.1;
  }
  function cueSmelt(AC, v, o, k) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.01;
    var dur = 1.9;
    // sustained-then-tapering hiss 750 -> 2200 Hz
    noiseSweep(AC, v, d, true, 'bandpass', [[0, 750], [1.2, 2200], [dur, 1500]], 0.9, t0, dur, 0.075 * k, 0.25, 0.7);
    noiseBurst(AC, v, d, false, 'lowpass', 1400, 700, 0.7, t0, dur, 0.05 * k, 0.3, 0.6);
    // warm 180 Hz stone hum
    var h = osc(AC, v, d, 'sine', [[0, 180], [dur, 176]], t0, dur, 0.045 * k, 0.35, 0.9);
    try {
      var l = track(v, AC.createOscillator(), true);
      l.frequency.value = 5.5;
      var lg = track(v, AC.createGain()); lg.gain.value = 0.012 * k;
      l.connect(lg); lg.connect(h.g.gain);
      l.start(t0); l.stop(t0 + dur + 0.05);
    } catch (_) {}
    osc(AC, v, d, 'sine', [[0, 430]], t0 + 0.1, dur * 0.8, 0.012 * k, 0.3, 0.8);
    return dur + 0.1;
  }
  function cueChestOpen(AC, v, o, k) {
    var d = cueDest(AC, v, rnd(-0.15, 0.15));
    var t0 = (AC.currentTime || 0) + 0.01;
    // iron clasp click first
    noiseBurst(AC, v, d, true, 'bandpass', 3200, 2600, 2.5, t0, 0.03, 0.1 * k, 0.001);
    osc(AC, v, d, 'sine', [[0, 2450], [0.05, 2300]], t0, 0.06, 0.035 * k, 0.001, 0.05);
    // FM hinge creak 210 -> 340 Hz with stick-slip flutter
    var t1 = t0 + 0.05, dur = 0.55;
    var c = osc(AC, v, d, 'sawtooth', [[0, 210], [dur * 0.7, 340], [dur, 315]], t1, dur, 0.055 * k, 0.06, 0.18, 'bandpass', 620, 2.4);
    try {
      var m = track(v, AC.createOscillator(), true);
      m.type = 'sine';
      m.frequency.setValueAtTime(38, t1);
      m.frequency.linearRampToValueAtTime(17, t1 + dur);
      var mg = track(v, AC.createGain());
      mg.gain.setValueAtTime(55, t1);
      mg.gain.linearRampToValueAtTime(18, t1 + dur);
      m.connect(mg); mg.connect(c.o.frequency);
      m.start(t1); m.stop(t1 + dur + 0.05);
    } catch (_) {}
    osc(AC, v, d, 'sine', [[0, 420], [dur, 680]], t1, dur * 0.9, 0.02 * k, 0.08, 0.2);
    return 0.7;
  }
  function cueChestClose(AC, v, o, k) {
    var d = cueDest(AC, v, rnd(-0.15, 0.15));
    var t0 = (AC.currentTime || 0) + 0.01;
    // oak lid thud 140 -> 65 Hz
    osc(AC, v, d, 'sine', [[0, 140], [0.16, 65]], t0, 0.24, 0.2 * k, 0.003, 0.2);
    noiseBurst(AC, v, d, false, 'lowpass', 600, 220, 0.8, t0, 0.12, 0.12 * k, 0.002);
    osc(AC, v, d, 'triangle', [[0, 280], [0.08, 210]], t0, 0.1, 0.05 * k, 0.002, 0.08, 'bandpass', 340, 1.8);
    // metallic latch snap
    var t1 = t0 + 0.07;
    noiseBurst(AC, v, d, true, 'bandpass', 3600, 3000, 3.2, t1, 0.035, 0.09 * k, 0.001);
    osc(AC, v, d, 'sine', [[0, 2850]], t1, 0.09, 0.03 * k, 0.001, 0.08);
    osc(AC, v, d, 'sine', [[0, 4310]], t1, 0.05, 0.015 * k, 0.001, 0.045);
    return 0.3;
  }

  // ---------------- boat & map cues ----------------
  function cueOar(AC, v, o, k) {
    var side = o && (o.side === -1 || o.side === 1) ? o.side : U.oarSide;
    var d = cueDest(AC, v, side * 0.4);
    var t0 = (AC.currentTime || 0) + 0.01;
    var sp = clamp(o && typeof o.speed === 'number' ? o.speed : 0.5, 0, 1);
    var pk = (0.11 + 0.05 * sp) * k;
    // plunge
    noiseBurst(AC, v, d, false, 'lowpass', 750, 300, 0.8, t0, 0.17, pk, 0.012);
    osc(AC, v, d, 'sine', [[0, 170], [0.12, 90]], t0, 0.14, pk * 0.4, 0.006, 0.11);
    // pull: water sweep
    noiseBurst(AC, v, d, false, 'bandpass', 500, 1150, 0.9, t0 + 0.08, 0.46, pk * 0.6, 0.09);
    // blade lift: soft trickle
    noiseBurst(AC, v, d, true, 'bandpass', 1700, 950, 1.2, t0 + 0.5, 0.15, pk * 0.16, 0.02);
    return 0.7;
  }
  function cueMap(AC, v, o, k, open) {
    var d = cueDest(AC, v, open ? -0.1 : 0.1);
    var t0 = (AC.currentTime || 0) + 0.01;
    var dur = open ? 0.62 : 0.46;
    // body rustle: dual-stage 1.4-4.2 kHz
    noiseSweep(AC, v, d, true, 'bandpass', open ? [[0, 1500], [dur * 0.6, 4000], [dur, 2600]] : [[0, 3800], [dur, 1500]], 0.8, t0, dur, 0.07 * k, open ? 0.08 : 0.03);
    noiseSweep(AC, v, d, true, 'highpass', open ? [[0, 2400], [dur, 4200]] : [[0, 4200], [dur, 2200]], 0.7, t0, dur * 0.9, 0.03 * k, 0.05);
    // paper-crease micro-envelopes
    var n = open ? 7 : 5;
    for (var i = 0; i < n; i++) {
      var tc = t0 + (i / n) * dur * 0.9 + rnd(0, 0.03);
      var f = open ? rnd(1600, 4200) : rnd(1400, 3600);
      noiseBurst(AC, v, d, true, 'bandpass', f, f * rnd(0.85, 1.15), 2.2, tc, rnd(0.018, 0.045), rnd(0.035, 0.075) * k, 0.002);
    }
    if (!open) noiseBurst(AC, v, d, false, 'bandpass', 900, 600, 1.2, t0 + dur * 0.8, 0.06, 0.05 * k, 0.003);
    return dur + 0.1;
  }
  var CHIME = [
    { f: 293.66, a: 1.0, t: 0.0 },   // D4
    { f: 440.0, a: 0.8, t: 0.09 },   // A4
    { f: 587.33, a: 0.7, t: 0.18 },  // D5
    { f: 739.99, a: 0.5, t: 0.27 }   // F#5
  ];
  function cueChime(AC, v, o, k) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.02;
    var silk = track(v, AC.createBiquadFilter());
    silk.type = 'lowpass'; silk.frequency.value = 5200; silk.Q.value = 0.6;
    silk.connect(d);
    for (var i = 0; i < CHIME.length; i++) {
      var c = CHIME[i], t = t0 + c.t, dec = 2.6 - i * 0.25;
      // harp pluck: fundamental + soft octave + faint bell partial
      osc(AC, v, silk, 'triangle', [[0, c.f]], t, dec, 0.07 * c.a * k, 0.006, dec - 0.01, 'lowpass', 2600, 0.7);
      osc(AC, v, silk, 'sine', [[0, c.f]], t, dec, 0.05 * c.a * k, 0.008, dec - 0.01);
      osc(AC, v, silk, 'sine', [[0, c.f * 2]], t, dec * 0.55, 0.016 * c.a * k, 0.004, dec * 0.5);
      osc(AC, v, silk, 'sine', [[0, c.f * 2.76]], t, dec * 0.3, 0.006 * c.a * k, 0.003, dec * 0.28);
      // stereo bloom tail
      var pn = makePanner(AC, (i % 2 ? 1 : -1) * 0.35, silk);
      if (pn !== silk) track(v, pn);
      osc(AC, v, pn, 'sine', [[0, c.f * 1.003]], t + 0.05, dec * 0.8, 0.018 * c.a * k, 0.05, dec * 0.7);
    }
    // 430 Hz woody body
    osc(AC, v, d, 'sine', [[0, 430], [1.6, 426]], t0, 1.8, 0.03 * k, 0.04, 1.6);
    osc(AC, v, d, 'sine', [[0, 146.83]], t0, 2.2, 0.035 * k, 0.03, 2.0);
    return 3.0;
  }

  var COOLDOWN = { craft: 110, furnace_ignite: 1500, furnace_smelt: 2500, chest_open: 250, chest_close: 250,
    oar_dip: 420, map_open: 300, map_close: 300, travel_chime: 2500 };
  var lastAt = {};
  var lastMapSeen = -1e9;
  var BUILD = {
    craft: cueCraft, furnace_ignite: cueIgnite, furnace_smelt: cueSmelt, chest_open: cueChestOpen, chest_close: cueChestClose,
    oar_dip: cueOar, travel_chime: cueChime
  };
  function normKind(kind) {
    if (kind && typeof kind === 'object') kind = kind.kind || (kind.detail && kind.detail.kind) || '';
    return String(kind || '').toLowerCase().replace(/[\s\-]+/g, '_');
  }
  function play(kind, o, group) {
    try {
      kind = normKind(kind);
      if (kind === 'ignite') kind = 'furnace_ignite';
      if (kind === 'smelt') kind = 'furnace_smelt';
      if (kind === 'chest') kind = 'chest_open';
      if (kind === 'oar' || kind === 'boat_oar') kind = 'oar_dip';
      if (kind === 'travel' || kind === 'land_travel' || kind === 'region_change') kind = 'travel_chime';
      var isCraft = CRAFT_KINDS.indexOf(kind) >= 0, isTravel = TRAVEL_KINDS.indexOf(kind) >= 0;
      if (!isCraft && !isTravel) return false;
      if (group === 'craft' && !isCraft) return false;
      if (group === 'travel' && !isTravel) return false;
      var why = cueBlock(kind);
      if (why) { U.suppressed = why; U.skipped++; return false; }
      var t = nowMs();
      if (lastAt[kind] != null && t - lastAt[kind] < COOLDOWN[kind]) { U.skipped++; return false; }
      var AC = getAC();
      if (!AC || AC.state === 'suspended') { U.skipped++; return false; }
      var k = lvlScale(o);
      if (k <= 0.0005) { U.skipped++; return false; }
      var v = allocVoice(AC, 3.2);
      if (!v) return false;
      var dur;
      try {
        if (kind === 'map_open') dur = cueMap(AC, v, o || {}, k, true);
        else if (kind === 'map_close') dur = cueMap(AC, v, o || {}, k, false);
        else dur = BUILD[kind](AC, v, o || {}, k);
      } catch (e) { ERR('cue:' + kind, e); release(v); return false; }
      v.end = (AC.currentTime || 0) + dur + 0.1;
      lastAt[kind] = t;
      U.counts[kind]++;
      U.lastCue = kind;
      U.suppressed = null;
      return true;
    } catch (e) { ERR('play', e); return false; }
  }

  // ---------------- boat hull water-lap bed ----------------
  var hull = null;
  function buildHull(AC) {
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    try {
      var out = track(v, AC.createGain());
      out.gain.value = 0;
      var bus = getBus(AC);
      out.connect(bus);
      // water lap: bandpass noise, amplitude pulsed by a slow rowing-rate LFO
      var s1 = track(v, AC.createBufferSource(), true);
      s1.buffer = getPink(AC); s1.loop = true;
      var bp = track(v, AC.createBiquadFilter());
      bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.7;
      var lap = track(v, AC.createGain());
      lap.gain.value = 0.05;
      s1.connect(bp); bp.connect(lap); lap.connect(out);
      var l1 = track(v, AC.createOscillator(), true);
      l1.frequency.value = 0.85;
      var l1g = track(v, AC.createGain()); l1g.gain.value = 0.035;
      l1.connect(l1g); l1g.connect(lap.gain);
      // low hull wash
      var s2 = track(v, AC.createBufferSource(), true);
      s2.buffer = getPink(AC); s2.loop = true;
      var lp = track(v, AC.createBiquadFilter());
      lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 0.8;
      var wash = track(v, AC.createGain()); wash.gain.value = 0.05;
      s2.connect(lp); lp.connect(wash); wash.connect(out);
      // gentle wooden hull creak: resonant sawtooth with slow drift + stick-slip flutter
      var cr = track(v, AC.createOscillator(), true);
      cr.type = 'sawtooth'; cr.frequency.value = 185;
      var cf = track(v, AC.createBiquadFilter());
      cf.type = 'bandpass'; cf.frequency.value = 430; cf.Q.value = 3.0;
      var cg = track(v, AC.createGain()); cg.gain.value = 0.012;
      cr.connect(cf); cf.connect(cg); cg.connect(out);
      var l2 = track(v, AC.createOscillator(), true);
      l2.frequency.value = 0.23;
      var l2g = track(v, AC.createGain()); l2g.gain.value = 28;
      l2.connect(l2g); l2g.connect(cr.frequency);
      var l3 = track(v, AC.createOscillator(), true);
      l3.frequency.value = 6.5;
      var l3g = track(v, AC.createGain()); l3g.gain.value = 0.008;
      l3.connect(l3g); l3g.connect(cg.gain);
      var t0 = AC.currentTime || 0;
      s1.start(t0); s2.start(t0, 0.7); cr.start(t0); l1.start(t0); l2.start(t0); l3.start(t0);
      return { v: v, out: out, lap: l1, AC: AC };
    } catch (e) { ERR('hull', e); release(v); return null; }
  }
  function hullTarget(speed) {
    return (0.35 + 0.65 * clamp(speed, 0, 1)) * sfxScale() * U.intensity * U.duck;
  }
  function updateHull(AC, want, speed) {
    if (want && !hull && AC) {
      hull = buildHull(AC);
      if (hull) U.counts.boat_hull++;
    }
    if (!hull) { U.hullOn = false; U.hullGain = 0; return; }
    var tgt = want ? hullTarget(speed) : 0;
    setParam(hull.out.gain, tgt, hull.AC, want ? XFADE_TC : XFADE_TC * 0.6);
    try { setParam(hull.lap.frequency, 0.6 + 0.9 * clamp(speed, 0, 1), hull.AC, 0.5); } catch (_) {}
    U.hullGain = tgt;
    U.hullOn = !!want;
    if (!want) {
      // release the bed voice after the fade-out completes
      if (hull.fadeAt == null) hull.fadeAt = nowMs();
      if (nowMs() - hull.fadeAt > 1900) { release(hull.v); hull = null; }
    } else hull.fadeAt = null;
  }

  // ---------------- observation ----------------
  var prevChest = undefined, prevFurn = undefined, prevMap = undefined;
  var furnPrev = null; // Map key -> { lit, out }
  var invSnap = null, invSnapAt = -1e9;
  var prevTps = null;
  var prevRegion = null, pendingRegion = null, pendingSince = 0;
  var seen = {};
  var lastPos = null;
  var oarDist = 0, lastBoatTick = 0;
  var lastTravelAt = -1e9;

  function invSig() {
    try {
      var inv = g('inv');
      if (!inv) return null;
      var s = 0, n = 0;
      for (var k in inv) { var c = Number(inv[k]) || 0; s += c * (1 + (Number(k) % 97) * 0.013); n += c; }
      return n * 1000 + Math.round(s * 100) / 100;
    } catch (_) { return null; }
  }
  function boatOf() {
    try {
      var r = g('riding');
      if (!r || typeof r !== 'object' || r.mob) return null;
      var B = g('boats');
      if (B && typeof B.indexOf === 'function' && B.indexOf(r) >= 0) return r;
      if (r.c191) return r;
      if (typeof r.v === 'number' && r.g && r.kind == null && typeof r.yaw === 'number') return r;
    } catch (_) {}
    return null;
  }
  function regionNow() {
    try {
      var P = g('P');
      var DM = WIN.__discMap364;
      if (P && typeof P.x === 'number' && DM && typeof DM.regionAt === 'function' && DM.built !== false) {
        var r = DM.regionAt(P.x, P.z);
        if (typeof r === 'string' && r) return r.toLowerCase();
      }
    } catch (_) {}
    return null;
  }
  function observeFurnaces() {
    try {
      var F = g('furnaces');
      if (!F || typeof F.forEach !== 'function') return;
      var cur = {}, ignite = false, done = false;
      F.forEach(function (f, key) {
        if (!f) return;
        var lit = (Number(f.burn) || 0) > 0;
        var out = f.out ? (Number(f.out[1]) || 0) : 0;
        cur[key] = { lit: lit, out: out };
        if (furnPrev && furnPrev[key]) {
          if (!furnPrev[key].lit && lit) ignite = true;
          if (out > furnPrev[key].out) done = true;
        } else if (furnPrev && !furnPrev[key] && lit) ignite = true;
      });
      var first = furnPrev === null;
      furnPrev = cur;
      if (first) return;
      if (ignite) play('furnace_ignite', null, 'craft');
      if (done) play('furnace_smelt', null, 'craft');
    } catch (e) { ERR('furnaces', e); }
  }
  function observeChestFurnacePanels() {
    try {
      var ck = g('openChestKey');
      var fk = g('openFurnaceKey');
      var cOpen = ck != null;
      if (prevChest !== undefined) {
        if (!prevChest && cOpen) play('chest_open', null, 'craft');
        else if (prevChest && !cOpen) play('chest_close', null, 'craft');
      }
      prevChest = cOpen;
      U.chestOpen = cOpen;
      U.furnaceOpen = fk != null;
    } catch (e) { ERR('chest', e); }
  }
  function observeMap() {
    try {
      var mo = mapIsOpen();
      if (mo) lastMapSeen = nowMs();
      if (prevMap !== undefined) {
        if (!prevMap && mo) play('map_open', null, 'travel');
        else if (prevMap && !mo) { lastMapSeen = nowMs(); play('map_close', null, 'travel'); }
      }
      prevMap = mo;
      U.mapOpen = mo;
    } catch (e) { ERR('map', e); }
  }
  function travel(reason) {
    lastTravelAt = nowMs();
    return play('travel_chime', null, 'travel');
  }
  function observeTravel() {
    try {
      var DM = WIN.__discMapUi366;
      if (DM && typeof DM.tps === 'number') {
        if (prevTps !== null && DM.tps > prevTps) travel('teleport');
        prevTps = DM.tps;
      }
    } catch (_) {}
    try {
      var r = regionNow();
      var P = g('P');
      var jumped = false;
      if (P && typeof P.x === 'number') {
        if (lastPos && Math.hypot(P.x - lastPos.x, P.z - lastPos.z) > 48) jumped = true;
        lastPos = { x: P.x, z: P.z };
      }
      if (!r) return;
      if (prevRegion === null) { prevRegion = r; seen[r] = 1; U.region = r; return; }
      if (r !== prevRegion) {
        // debounce: region must hold for one more tick (unless a teleport jump)
        if (pendingRegion !== r) { pendingRegion = r; pendingSince = nowMs(); if (!jumped) return; }
        var fresh = !seen[r];
        prevRegion = r; pendingRegion = null;
        U.region = r;
        U.events.regionChange++;
        seen[r] = 1;
        if ((fresh || jumped) && nowMs() - lastTravelAt > 3000) travel(jumped ? 'jump' : 'region');
      } else pendingRegion = null;
    } catch (e) { ERR('region', e); }
  }
  function observeBoat(AC) {
    var b = boatOf();
    var sp = 0;
    if (b) {
      var raw = Math.abs(typeof b.v === 'number' && isFinite(b.v) ? b.v : 0);
      sp = clamp(raw / 8, 0, 1);
    }
    if (U.boatSpeedManual != null) { sp = U.boatSpeedManual; if (!b && sp > 0) b = { manual: 1 }; }
    U.inBoat = !!b;
    U.boatSpeed = b ? sp : 0;
    var why = baseBlock();
    var env = !why && !g('paused') && !g('menuOpen') && !isSubmerged() && !isUnderground() && !isOuterSpace() && !isInsideTardis() && !inOtherDim();
    if (why) U.suppressed = why;
    var moving = !!b && sp > 0.05;
    updateHull(AC, !!(env && moving), sp);
    var t = nowMs();
    var dt = lastBoatTick ? Math.min(2, (t - lastBoatTick) / 1000) : 0;
    lastBoatTick = t;
    if (env && moving && b && !b.manual && !b.motor) {
      oarDist += sp * 8 * dt;
      var stroke = clamp(3.4 - sp * 1.4, 1.8, 3.4);
      if (oarDist >= stroke) {
        oarDist = 0;
        U.coord362 = active362();
        if (U.coord362) U.oarAutoSkips362++;
        else { U.oarSide = -U.oarSide; play('oar_dip', { side: U.oarSide, speed: sp }, 'travel'); }
      }
    } else if (!moving) oarDist = 0;
  }
  function updateMaster(AC) {
    if (!AC) return;
    getBus(AC);
    if (!masterGain) return;
    U.bossAuto = bossActive();
    U.duck = (U.bossDuck || U.bossAuto) ? 0.15 : 1;
    var on = U.running && !isHidden() && !isMuted();
    setParam(masterGain.gain, on ? 1 : 0, AC, on ? 0.08 : 0.05);
  }

  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
      updateMaster(AC);
      observeChestFurnacePanels();
      observeFurnaces();
      observeMap();
      observeTravel();
      observeBoat(AC);
      U.live = live.length;
    } catch (e) { ERR('tick', e); }
  }

  // ---------------- DOM observation (passive, capture phase) ----------------
  function closestMatch(el) {
    try {
      for (var n = el, i = 0; n && i < 6; i++, n = n.parentNode) {
        if (!n.getAttribute) continue;
        var tid = n.getAttribute('data-testid') || '';
        if (tid.indexOf('craft-') === 0 && tid.length > 6 && tid !== 'craft-panel' && tid !== 'craft-' + 'rec' + 'ipes') return 'craft';
        if (n.id === 'chestClose' || tid === 'chest-close-button') return 'chest_close';
        if (n.id === 'discMapGo366' || tid === 'disc-map-tp-go') return 'tp';
        if (n.className && typeof n.className === 'string' && (' ' + n.className + ' ').indexOf(' rec ') >= 0) return 'craft';
      }
    } catch (_) {}
    return null;
  }
  function onPointerDown(e) {
    try {
      var m = closestMatch(e && e.target);
      if (m === 'craft') { invSnap = invSig(); invSnapAt = nowMs(); }
    } catch (_) {}
  }
  function onClick(e) {
    try {
      var m = closestMatch(e && e.target);
      if (!m) return;
      U.events.dom++;
      if (m === 'craft') {
        var before = (nowMs() - invSnapAt < 4000) ? invSnap : null;
        WIN.setTimeout(function () {
          try {
            var after = invSig();
            if (before == null || after == null || after !== before) play('craft', null, 'craft');
          } catch (_) {}
        }, 0);
      } else if (m === 'chest_close') {
        WIN.setTimeout(function () { try { if (g('openChestKey') == null && prevChest) { prevChest = false; U.chestOpen = false; play('chest_close', null, 'craft'); } } catch (_) {} }, 0);
      }
      // teleport: observed via __discMapUi366.tps on the next tick (only fires when the travel succeeded)
    } catch (_) {}
  }

  // ---------------- events ----------------
  function detailOf(e) { return (e && e.detail) || {}; }
  function on(name, fn) {
    try { WIN.addEventListener(name, function (e) { try { fn(e); } catch (err) { ERR('ev:' + name, err); } }); U.listeners++; } catch (_) {}
  }
  on('glx:craft', function () { U.events.craft++; play('craft', null, 'craft'); });
  on('glx:furnace-ignite', function () { U.events.furnaceIgnite++; play('furnace_ignite', null, 'craft'); });
  on('glx:furnace-smelt', function () { U.events.furnaceSmelt++; play('furnace_smelt', null, 'craft'); });
  on('glx:chest-open', function () { U.events.chestOpen++; play('chest_open', null, 'craft'); });
  on('glx:chest-close', function () { U.events.chestClose++; play('chest_close', null, 'craft'); });
  on('glx:boat-oar', function (e) { U.events.boatOar++; play('oar_dip', detailOf(e), 'travel'); });
  on('glx:map-open', function () { U.events.mapOpen++; play('map_open', null, 'travel'); });
  on('glx:map-close', function () { U.events.mapClose++; play('map_close', null, 'travel'); });
  on('glx:land-travel', function () { U.events.landTravel++; travel('event'); });
  on('glx:region-change', function (e) {
    U.events.regionChange++;
    var d = detailOf(e);
    if (d && typeof d.region === 'string') { seen[d.region.toLowerCase()] = 1; U.region = d.region.toLowerCase(); }
    travel('event');
  });
  try {
    var DOC = WIN.document;
    if (DOC && DOC.addEventListener) {
      DOC.addEventListener('pointerdown', onPointerDown, true); U.listeners++;
      DOC.addEventListener('click', onClick, true); U.listeners++;
    }
  } catch (_) {}

  // ---------------- API ----------------
  U.playCraft = function (kind, opts) { return play(kind, opts, 'craft'); };
  U.playTravel = function (kind, opts) { return play(kind, opts, 'travel'); };
  U.playBoat = function (kind, opts) {
    var k = normKind(kind);
    if (k === 'boat_hull' || k === 'hull') { U.boatSpeedManual = U.boatSpeedManual == null ? 0.5 : U.boatSpeedManual; tick(); return !!hull; }
    return play(k || 'oar_dip', opts, 'travel');
  };
  U.setBoatSpeed = function (s) {
    if (s == null) U.boatSpeedManual = null;
    else U.boatSpeedManual = clamp(s, 0, 1);
    return U.boatSpeedManual;
  };
  U.setIntensity = function (x) { U.intensity = clamp(x, 0, 1); return U.intensity; };
  U.duckForBoss = function (b) { U.bossDuck = !!b; var AC = getAC(); updateMaster(AC); return U.bossDuck; };

  var mainTimer = null;
  function startTimer() {
    if (mainTimer != null) return;
    try { mainTimer = WIN.setInterval(tick, TICK_MS); U.timers = 1; } catch (e) { ERR('timer', e); }
  }
  function stopTimer() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
  }
  U.stop = function () { U.running = false; stopTimer(); killAll(); U.suppressed = 'stopped'; return true; };
  U.start = function () { U.running = true; startTimer(); tick(); return true; };
  U.tick = tick;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 372, running: U.running, err: U.err,
      live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, ticks: U.ticks,
      suppressed: U.suppressed, bossDuck: U.bossDuck, bossAuto: U.bossAuto, duck: U.duck, intensity: U.intensity,
      counts: Object.assign({}, U.counts), skipped: U.skipped, lastCue: U.lastCue,
      inBoat: U.inBoat, boatSpeed: U.boatSpeed, boatSpeedManual: U.boatSpeedManual,
      hullOn: U.hullOn, hullGain: U.hullGain, hullLive: !!hull, coord362: U.coord362, oarAutoSkips362: U.oarAutoSkips362,
      chestOpen: U.chestOpen, furnaceOpen: U.furnaceOpen, mapOpen: U.mapOpen, region: U.region,
      events: Object.assign({}, U.events),
      buffersMade: U.buffersMade, master: masterGain ? masterGain.gain.value : null
    };
  };

  startTimer();
})(typeof window !== 'undefined' ? window : this);
