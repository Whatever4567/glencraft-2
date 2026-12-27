
/* GLX audio-tardis-vortex-373: TARDIS Interior, Console Hum, Space-Time Vortex & Cloister Bell (Pack 7).
   1) Console room ambience (smooth ~2.0 s crossfade while inside the TARDIS interior):
      'console_hum'   warm rhythmic time-rotor sub-pulse (52 Hz + 104 Hz, gentle 0.55 Hz breathing LFO)
                      + shimmering crystalline console harmonic hum (sine/triangle fifths D4 / A4 / E5 with
                      slow phase drift, kept silky under the 7.5 kHz ceiling).
      'console_click' crisp metallic switch / lever: brass-steel toggle snap + short resonant relay tick,
                      on flight / reverse / console control changes (passive capture-phase click & key
                      observation, playControl(kind), 'glx:tardis-control').
   2) Materialisation / dematerialisation ('demat' / 'mat' / 'teleport'):
      original procedural rhythmic resonant harmonic sweep: 3-4 cyclic bowed-brass / bandpass-noise
      respiratory swells (180 -> 780 -> 220 Hz) with a metallic resonant comb ring and a fifth overtone;
      demat fades out into air, mat locks in with a grounded sub thud, teleport = demat then mat.
   3) Physical space-time vortex tunnel:
      'vortex_forward' sweeping stereo Doppler vortex wind (two opposite-panned bandpass noise sweeps
                       driven by opposite-phase LFOs) + deep pulsing sub-bass warp thrum (44-88 Hz).
      'vortex_reverse' red-shift state: pitch & timbre slide down into a deeper rumble (36-64 Hz detuned
                       low-passed pulse + darker resonant groan + slower, heavier Doppler whoosh).
   4) Cloister Bell ('cloister_bell'): rare low resonant bronze toll (inharmonic partials 110 / 220 / 264 /
      418 / 540 Hz, ~4.5 s dark chamber decay, minimum 18 s between tolls) when taking heavy damage or near
      an active boss (365 / 366) while inside or near the TARDIS, or via playCloisterBell() / 'glx:tardis-cloister'.
   Coordination with glx-tardis-audio-347 (read-only): when 347 is on, its interior hum already carries the
   low drone, so the console bed steps back to 0.55x and leans on the new crystalline rotor shimmer; its
   flight loop / vortex theme already cover the base tunnel drone, so the forward vortex bed steps back to
   0.55x and leans on the Doppler sweep; the reverse red-shift rumble is new, so it stays at 0.8x. Automatic
   demat / mat sweeps are skipped while 347 is on (it plays its own), API / event transitions still play.
   Automatic clicks on controls that 347 already clicks (spin / view / fly) are skipped while 347 is on.
   Detection (read-only, defensive, try/catch): window.__tardisDim347 (active / flying / inVortex / trips),
   window.__tbox (inside / S position), window.__timeVortex362 (inside / reverse), lexical hp / dead / paused /
   started, window.__audioBossesRealms365 (boss / bossTheme), window.__audioBossSfx366 (bossActive / inCombat).
   Silent when muted, dead, not started, tab hidden, paused, or stopped (silencing overrides manual modes).
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops, one 650 ms timer,
   pre-baked reusable noise buffers, strict voice cap <= 12 (beds included), finished nodes disconnected.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   playSound is never wrapped; the real sheep recordings (window.__c254) stay untouched.
   API: window.__glxAudioTardis373 = { setMode(mode|null|'auto'), playTransition(kind, opts), playControl(kind, opts),
        playCloisterBell(opts), setReverse(bool|null), setIntensity(0..1), stop(), start(), tick(), status() }.
   Events: 'glx:tardis-mode', 'glx:tardis-demat', 'glx:tardis-mat', 'glx:tardis-vortex', 'glx:tardis-reverse',
           'glx:tardis-control', 'glx:tardis-cloister'.
   Off-switches: ?noAudioTardis373=1 (and ?noaudiotardis373, case-insensitive or bare),
                 window.__noAudioTardis373, localStorage.glen_noAudioTardis373 === '1'
                 (lowercase glen_noaudiotardis373 also accepted). */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__glxAudioTardis373) return;

  var MODES = ['interior', 'vortex_forward', 'vortex_reverse', 'none'];
  var TRANSITIONS = ['demat', 'mat', 'teleport'];
  var CONTROLS = ['switch', 'lever'];
  var CAP = 12;
  var TICK_MS = 650;
  var XFADE_TC = 0.67;          // ~2.0 s to settle
  var BELL_COOLDOWN = 18000;
  var HEAVY_DAMAGE = 4;
  var NEAR_TARDIS = 26;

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
        if (k.toLowerCase() === 'noaudiotardis373') {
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
      return ls.getItem('glen_noAudioTardis373') === '1' || ls.getItem('glen_noaudiotardis373') === '1';
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioTardis373 || storeOff()) {
    var noop = function () { return false; };
    WIN.__glxAudioTardis373 = {
      on: 0, off: 1, ver: 373, modes: MODES.slice(), cap: CAP, live: 0, timers: 0, listeners: 0,
      setMode: noop, playTransition: noop, playControl: noop, playCloisterBell: noop, setReverse: noop,
      setIntensity: noop, stop: noop, start: noop, tick: noop,
      status: function () { return { on: 0, off: 1, ver: 373, timers: 0, listeners: 0, live: 0, cap: CAP }; }
    };
    return;
  }

  var U = WIN.__glxAudioTardis373 = {
    on: 1, off: 0, err: null, ver: 373, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, disconnected: 0, buffersMade: 0, routedTo: null, ticks: 0,
    running: true, suppressed: null, intensity: 1,
    mode: 'none', autoMode: 'none', manualMode: null, reverse: false, reverseManual: null,
    bedMode: null, bedGain: 0, coord347: false, coord347Scale: 1,
    counts: { console_hum: 0, vortex_forward: 0, vortex_reverse: 0, console_click: 0, demat: 0, mat: 0, teleport: 0, cloister_bell: 0 },
    skipped347: 0, skippedCooldown: 0, lastCue: null, lastBellAt: -1e9, bellReason: null,
    danger: false, hp: null,
    events: { mode: 0, demat: 0, mat: 0, vortex: 0, reverse: 0, control: 0, cloister: 0, dom: 0, key: 0 }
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
  function block() {
    if (!U.running) return 'stopped';
    if (isHidden()) return 'hidden';
    if (g('started') === false) return 'not_started';
    if (isDead()) return 'dead';
    if (isMuted()) return 'muted';
    if (g('paused')) return 'paused';
    return null;
  }
  function audio347() {
    try { var A = WIN.__tardisAudio347; return !!(A && !A.off && A.on !== 0); } catch (_) { return false; }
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
    var s = 37311, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    var s = 37377;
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
    bed = null; retiring = [];
    U.bedMode = null; U.bedGain = 0;
  }

  // ---------------- one-shot instruments ----------------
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
  function noiseSweep(AC, v, dest, white, ft, pts, q, t0, dur, lvl, atk) {
    var s = track(v, AC.createBufferSource(), true);
    s.buffer = white ? getWhite(AC) : getPink(AC);
    var fl = track(v, AC.createBiquadFilter());
    fl.type = ft; fl.frequency.setValueAtTime(pts[0][1], t0);
    for (var i = 1; i < pts.length; i++) fl.frequency.exponentialRampToValueAtTime(Math.max(20, pts[i][1]), t0 + pts[i][0]);
    fl.Q.value = q;
    var gn = track(v, AC.createGain());
    var a = Math.min(atk == null ? 0.01 : atk, dur * 0.5);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(lvl, t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(gn); gn.connect(dest);
    try { s.start(t0, Math.random() * 1.0); } catch (_) { s.start(t0); }
    s.stop(t0 + dur + 0.03);
    return { s: s, f: fl, g: gn };
  }
  function lvlScale(o) {
    var k = sfxScale() * U.intensity;
    if (o && typeof o.gain === 'number') k *= clamp(o.gain, 0, 2);
    return k;
  }

  // ---------------- console click ----------------
  function cueClick(AC, v, o, k, kind) {
    var lever = kind === 'lever';
    var d = cueDest(AC, v, rnd(-0.2, 0.2));
    var t0 = (AC.currentTime || 0) + 0.005;
    var p = rnd(0.95, 1.06);
    // brass / steel toggle snap
    noiseSweep(AC, v, d, true, 'highpass', [[0, lever ? 3000 : 3800]], 0.8, t0, lever ? 0.05 : 0.032, (lever ? 0.2 : 0.16) * k, 0.0008);
    osc(AC, v, d, 'triangle', [[0, (lever ? 2300 : 2900) * p], [0.05, (lever ? 1500 : 2100) * p]], t0, 0.06, 0.09 * k, 0.0008, 0.05);
    // short resonant relay tick a few ms later
    var t1 = t0 + (lever ? 0.07 : 0.045);
    noiseSweep(AC, v, d, true, 'bandpass', [[0, 2100 * p]], 6, t1, 0.07, 0.09 * k, 0.001);
    osc(AC, v, d, 'sine', [[0, 1450 * p], [0.08, 1380 * p]], t1, 0.09, 0.045 * k, 0.001, 0.08);
    if (lever) {
      // weighty lever travel thunk
      osc(AC, v, d, 'sine', [[0, 180], [0.12, 110]], t0 + 0.01, 0.14, 0.1 * k, 0.002, 0.12, 'lowpass', 700, 0.9);
      noiseSweep(AC, v, d, false, 'bandpass', [[0, 900], [0.12, 400]], 1.5, t0 + 0.02, 0.14, 0.06 * k, 0.004);
    }
    return lever ? 0.3 : 0.2;
  }

  // ---------------- demat / mat / teleport ----------------
  // one respiratory swell: bandpass-noise breath 180 -> 780 -> 220 Hz + bowed-brass tone through a resonant comb
  function swell(AC, v, d, t, dur, strength, k, pan, up) {
    var pd = makePanner(AC, pan, d);
    if (pd !== d) track(v, pd);
    noiseSweep(AC, v, pd, false, 'bandpass', [[0, up ? 180 : 260], [dur * 0.55, 780], [dur, 220]], 4.5, t, dur, 0.16 * strength * k, dur * 0.38);
    var o = track(v, AC.createOscillator(), true);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(up ? 92 : 123, t);
    o.frequency.exponentialRampToValueAtTime(up ? 123 : 92, t + dur * 0.6);
    o.frequency.exponentialRampToValueAtTime(up ? 104 : 98, t + dur);
    var bp = track(v, AC.createBiquadFilter());
    bp.type = 'bandpass'; bp.Q.value = 5;
    bp.frequency.setValueAtTime(up ? 300 : 700, t);
    bp.frequency.exponentialRampToValueAtTime(up ? 700 : 300, t + dur * 0.6);
    var gn = track(v, AC.createGain());
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(0.09 * strength * k, t + dur * 0.4);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); bp.connect(gn); gn.connect(pd);
    // metallic resonant comb ring
    if (typeof AC.createDelay === 'function') {
      var dl = track(v, AC.createDelay(0.05)); dl.delayTime.value = 1 / 523;
      var fb = track(v, AC.createGain()); fb.gain.value = 0.42;
      var wet = track(v, AC.createGain()); wet.gain.value = 0.3;
      gn.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(pd);
    }
    o.start(t); o.stop(t + dur + 0.05);
    // fifth overtone shimmer
    osc(AC, v, pd, 'triangle', [[0, up ? 277 : 370], [dur * 0.6, up ? 370 : 277]], t + dur * 0.1, dur * 0.85, 0.025 * strength * k, dur * 0.3, dur * 0.4);
  }
  function cueTransition(AC, v, o, k, kind) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.02;
    var period = 0.82;
    var end = t0;
    function dematPart(ts, n) {
      for (var i = 0; i < n; i++) {
        var st = 0.7 + 0.3 * (1 - i / n); // fading out
        swell(AC, v, d, ts + i * period, period * 0.96, st, k, i % 2 ? 0.4 : -0.4, true);
        osc(AC, v, d, 'sine', [[0, 46 + i * 2], [period, 54 + i * 2]], ts + i * period, period, 0.2 * st * k, period * 0.4, period * 0.45);
      }
      var e = ts + n * period;
      noiseSweep(AC, v, d, true, 'bandpass', [[0, 2500], [0.9, 6500]], 1.2, e - 0.3, 1.0, 0.035 * k, 0.3);
      return e + 0.8;
    }
    function matPart(ts, n) {
      noiseSweep(AC, v, d, true, 'bandpass', [[0, 6500], [0.6, 2500]], 1.2, ts, 0.7, 0.035 * k, 0.25);
      var s0 = ts + 0.35;
      for (var i = 0; i < n; i++) {
        var st = 1.0 - 0.08 * i;
        swell(AC, v, d, s0 + i * period, period * 0.96, st, k, i % 2 ? -0.4 : 0.4, false);
        osc(AC, v, d, 'sine', [[0, 56 - i * 2], [period, 46 - i * 2]], s0 + i * period, period, 0.2 * st * k, period * 0.4, period * 0.45);
      }
      var e = s0 + n * period;
      // grounded sub thud + warm settle
      osc(AC, v, d, 'sine', [[0, 72], [0.6, 36]], e - 0.04, 0.7, 0.42 * k, 0.004, 0.62);
      noiseSweep(AC, v, d, false, 'lowpass', [[0, 320]], 0.8, e - 0.04, 0.14, 0.14 * k, 0.002);
      osc(AC, v, d, 'triangle', [[0, 146.83]], e, 0.9, 0.05 * k, 0.08, 0.7, 'lowpass', 1200, 0.8);
      osc(AC, v, d, 'sine', [[0, 220]], e + 0.02, 0.85, 0.035 * k, 0.1, 0.65);
      return e + 1.0;
    }
    if (kind === 'demat') end = dematPart(t0, 4);
    else if (kind === 'mat') end = matPart(t0, 3);
    else { var mid = dematPart(t0, 3); end = matPart(mid - 0.3, 3); }
    return end - (AC.currentTime || 0) + 0.1;
  }

  // ---------------- cloister bell ----------------
  function cueBell(AC, v, o, k) {
    var d = cueDest(AC, v, 0);
    var t0 = (AC.currentTime || 0) + 0.01;
    var dur = 4.6;
    // strike transient: soft felt-on-bronze
    noiseSweep(AC, v, d, false, 'bandpass', [[0, 700], [0.08, 300]], 1.2, t0, 0.1, 0.08 * k, 0.002);
    // inharmonic bronze partials, higher ones decay faster
    var parts = [[110, 1.0, 4.5, 0], [220, 0.55, 3.6, 3], [264, 0.42, 3.0, -4], [418, 0.26, 2.2, 6], [540, 0.16, 1.6, -7], [110.7, 0.35, 4.2, 0]];
    for (var i = 0; i < parts.length; i++) {
      var f = parts[i][0], dec = parts[i][2];
      osc(AC, v, d, 'sine', [[0, f]], t0, Math.min(dur, dec + 0.1), 0.16 * parts[i][1] * k, 0.004, dec, null, 0, 0);
    }
    // dark chamber body
    osc(AC, v, d, 'triangle', [[0, 55]], t0, 3.2, 0.06 * k, 0.02, 2.8, 'lowpass', 220, 0.8);
    return dur + 0.2;
  }

  // ---------------- beds ----------------
  var bed = null;       // { mode, v, out, AC, ... }
  var retiring = [];    // fading beds awaiting release

  function bedOsc(AC, b, type, f, det, lvl, dest) {
    var o = track(b.v, AC.createOscillator(), true);
    o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
    var gg = track(b.v, AC.createGain()); gg.gain.value = lvl;
    o.connect(gg); gg.connect(dest);
    o.start(AC.currentTime || 0);
    return { o: o, g: gg };
  }
  function bedLfo(AC, b, f, amt, target) {
    var l = track(b.v, AC.createOscillator(), true);
    l.frequency.value = f;
    var lg = track(b.v, AC.createGain()); lg.gain.value = amt;
    l.connect(lg); lg.connect(target);
    l.start(AC.currentTime || 0);
    return l;
  }
  function buildInterior(AC, b) {
    var out = b.out;
    // time-rotor sub-pulse: 52 + 104 Hz, amplitude breathing at 0.55 Hz
    var sub = track(b.v, AC.createGain()); sub.gain.value = 1;
    var slp = track(b.v, AC.createBiquadFilter()); slp.type = 'lowpass'; slp.frequency.value = 260; slp.Q.value = 0.8;
    sub.connect(slp); slp.connect(out);
    bedOsc(AC, b, 'sine', 52, 0, 0.34, sub);
    bedOsc(AC, b, 'sine', 52, 6, 0.12, sub);
    bedOsc(AC, b, 'triangle', 104, -3, 0.12, sub);
    bedLfo(AC, b, 0.55, 0.32, sub.gain);
    // crystalline console hum: D4 / A4 / E5 fifths, slow phase drift, silky low-pass
    var cry = track(b.v, AC.createGain()); cry.gain.value = 1;
    var clp = track(b.v, AC.createBiquadFilter()); clp.type = 'lowpass'; clp.frequency.value = 3200; clp.Q.value = 0.7;
    cry.connect(clp); clp.connect(out);
    var c1 = bedOsc(AC, b, 'sine', 293.66, 0, 0.05, cry);
    var c2 = bedOsc(AC, b, 'triangle', 440.0, 4, 0.028, cry);
    var c3 = bedOsc(AC, b, 'sine', 659.26, -3, 0.03, cry);
    bedOsc(AC, b, 'sine', 659.9, 0, 0.012, cry); // slow beating shimmer
    bedLfo(AC, b, 0.55, 0.018, c3.g.gain);       // shimmer breathes with the rotor
    bedLfo(AC, b, 0.071, 3.5, c1.o.detune);      // phase drift
    bedLfo(AC, b, 0.053, 4.0, c2.o.detune);
    bedLfo(AC, b, 0.037, 180, clp.frequency);
    b.sub = sub; b.cry = cry;
  }
  function buildVortex(AC, b) {
    var out = b.out;
    var t = AC.currentTime || 0;
    // Doppler wind: two opposite-panned bandpass noise sweeps, opposite-phase LFOs
    var wind = track(b.v, AC.createBufferSource(), true);
    wind.buffer = getPink(AC); wind.loop = true;
    var wL = track(b.v, AC.createBiquadFilter()); wL.type = 'bandpass'; wL.frequency.value = 620; wL.Q.value = 1.6;
    var wR = track(b.v, AC.createBiquadFilter()); wR.type = 'bandpass'; wR.frequency.value = 900; wR.Q.value = 1.8;
    var wg = track(b.v, AC.createGain()); wg.gain.value = 0.2;
    wind.connect(wL); wind.connect(wR);
    var pL = makePanner(AC, -0.75, wg), pR = makePanner(AC, 0.75, wg);
    if (pL !== wg) track(b.v, pL);
    if (pR !== wg) track(b.v, pR);
    wL.connect(pL); wR.connect(pR); wg.connect(out);
    try { wind.start(t, Math.random()); } catch (_) { wind.start(t); }
    var lfoL = bedLfo(AC, b, 0.23, 380, wL.frequency);
    var lfoR = bedLfo(AC, b, 0.23, -380, wR.frequency);
    // opposite phase: delay the right LFO start by half a cycle is not possible after start; invert via negative depth
    // opposite phase: the right sweep depth is inverted so the two sides cross in opposite directions
    // warp thrum: 44-88 Hz pulsing sub
    var th = track(b.v, AC.createGain()); th.gain.value = 1;
    var tlp = track(b.v, AC.createBiquadFilter()); tlp.type = 'lowpass'; tlp.frequency.value = 320; tlp.Q.value = 1.2;
    th.connect(tlp); tlp.connect(out);
    var t1 = bedOsc(AC, b, 'sine', 44, 0, 0.34, th);
    var t2 = bedOsc(AC, b, 'sawtooth', 66, 9, 0.08, th);
    var t3 = bedOsc(AC, b, 'sine', 88, -6, 0.08, th);
    var pulse = bedLfo(AC, b, 1.3, 0.3, th.gain);
    // darker resonant groan (reverse red-shift)
    var gr = track(b.v, AC.createGain()); gr.gain.value = 0;
    var gbp = track(b.v, AC.createBiquadFilter()); gbp.type = 'bandpass'; gbp.frequency.value = 140; gbp.Q.value = 6;
    gr.connect(gbp); gbp.connect(out);
    var g1 = bedOsc(AC, b, 'sawtooth', 49, -12, 0.5, gr);
    bedLfo(AC, b, 0.19, 30, gbp.frequency);
    b.wg = wg; b.wL = wL; b.wR = wR; b.lfoL = lfoL; b.lfoR = lfoR; b.th = th; b.tlp = tlp;
    b.t1 = t1; b.t2 = t2; b.t3 = t3; b.pulse = pulse; b.gr = gr; b.rev = 0;
  }
  function startBed(AC, mode) {
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    var out = track(v, AC.createGain());
    out.gain.setValueAtTime(0.0001, AC.currentTime || 0);
    out.connect(getBus(AC));
    var b = { mode: mode, v: v, out: out, AC: AC, fadeAt: null };
    try {
      if (mode === 'interior') buildInterior(AC, b);
      else buildVortex(AC, b);
    } catch (e) { ERR('bed', e); }
    U.counts[mode === 'interior' ? 'console_hum' : mode]++;
    return b;
  }
  function retireBed(b) {
    if (!b) return;
    setParam(b.out.gain, 0.0001, b.AC, XFADE_TC * 0.8);
    b.fadeAt = nowMs();
    retiring.push(b);
  }
  function sweepRetiring() {
    for (var i = retiring.length - 1; i >= 0; i--) {
      if (nowMs() - retiring[i].fadeAt > 2300) { release(retiring[i].v); retiring.splice(i, 1); }
    }
  }
  function coordScale(mode) {
    U.coord347 = audio347();
    if (!U.coord347) return 1;
    if (mode === 'vortex_reverse') return 0.8;
    return 0.55;
  }
  function bedTarget(mode) {
    var base = mode === 'interior' ? 0.22 : mode === 'vortex_reverse' ? 0.3 : 0.26;
    return base * sfxScale() * U.intensity * coordScale(mode);
  }
  function shapeVortex(b, rev) {
    if (!b || !b.th) return;
    var AC = b.AC;
    var r = rev ? 1 : 0;
    if (b.rev === r && b.shaped) return;
    b.rev = r; b.shaped = true;
    var tc = 0.8;
    // forward: 44 / 66 / 88 Hz bright-ish; reverse: 36 / 48 / 64 Hz detuned, darker
    setParam(b.t1.o.frequency, rev ? 36 : 44, AC, tc);
    setParam(b.t2.o.frequency, rev ? 48 : 66, AC, tc);
    setParam(b.t3.o.frequency, rev ? 64 : 88, AC, tc);
    try { setParam(b.t2.o.detune, rev ? 22 : 9, AC, tc); } catch (_) {}
    setParam(b.tlp.frequency, rev ? 150 : 320, AC, tc);
    setParam(b.pulse.frequency, rev ? 0.7 : 1.3, AC, tc);
    setParam(b.wL.frequency, rev ? 260 : 620, AC, tc);
    setParam(b.wR.frequency, rev ? 340 : 900, AC, tc);
    setParam(b.lfoL.frequency, rev ? 0.11 : 0.23, AC, tc);
    setParam(b.lfoR.frequency, rev ? 0.11 : 0.23, AC, tc);
    setParam(b.wg.gain, rev ? 0.24 : 0.2, AC, tc);
    setParam(b.gr.gain, rev ? 0.09 : 0, AC, tc);
  }
  function updateBed(AC, want) {
    sweepRetiring();
    if (!AC) { if (!want && bed) { release(bed.v); bed = null; } return; }
    var fam = function (m) { return m === 'interior' ? 'i' : (m === 'vortex_forward' || m === 'vortex_reverse') ? 'v' : null; };
    if (bed && (!want || fam(bed.mode) !== fam(want))) { retireBed(bed); bed = null; }
    if (want && !bed) bed = startBed(AC, want);
    if (bed) {
      bed.mode = want;
      if (fam(want) === 'v') shapeVortex(bed, want === 'vortex_reverse');
      var tgt = bedTarget(want);
      setParam(bed.out.gain, tgt, AC, XFADE_TC);
      U.bedGain = tgt;
    } else U.bedGain = 0;
    U.bedMode = bed ? bed.mode : null;
  }

  // ---------------- detection ----------------
  function dim() { try { return WIN.__tardisDim347 || null; } catch (_) { return null; } }
  function tbox() { try { return WIN.__tbox || null; } catch (_) { return null; } }
  function tvx() { try { return WIN.__timeVortex362 || null; } catch (_) { return null; } }
  function insideInterior() {
    var D = dim();
    if (D && D.active) return true;
    var T = tbox();
    if (T && T.inside && !(D && (D.flying || D.inVortex))) return true;
    return false;
  }
  function inVortex() {
    var D = dim();
    if (D && D.inVortex) return true;
    var V = tvx();
    if (V && !V.off && V.inside) return true;
    return false;
  }
  function reverseNow() {
    if (U.reverseManual != null) return !!U.reverseManual;
    var V = tvx();
    if (V && !V.off && typeof V.reverse === 'number') return V.reverse > 0.5;
    if (V && !V.off && V.reverse === true) return true;
    return false;
  }
  function detectAuto() {
    if (insideInterior()) return 'interior';
    if (inVortex()) return reverseNow() ? 'vortex_reverse' : 'vortex_forward';
    return 'none';
  }
  function nearTardis() {
    try {
      if (insideInterior()) return true;
      var D = dim();
      if (D && (D.flying || D.inVortex)) return true;
      var T = tbox(), P = g('P');
      if (T && T.S && T.S.on && P && typeof P.x === 'number') {
        var dx = P.x - T.S.x, dy = (P.y || 0) - (T.S.y || 0), dz = P.z - T.S.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) <= NEAR_TARDIS;
      }
    } catch (_) {}
    return false;
  }
  function bossActive() {
    try { var B = WIN.__audioBossesRealms365; if (B && !B.off && (B.boss || B.bossTheme)) return true; } catch (_) {}
    try { var S = WIN.__audioBossSfx366; if (S && !S.off && (S.bossActive === true || S.inCombat === true)) return true; } catch (_) {}
    return false;
  }

  // ---------------- players ----------------
  function playCue(kind, o, dur, build) {
    try {
      var why = block();
      U.suppressed = why;
      if (why) return false;
      var AC = getAC();
      if (!AC) return false;
      var v = allocVoice(AC, dur, false);
      if (!v) return false;
      var k = lvlScale(o);
      var real = build(AC, v, o || {}, k, kind);
      if (typeof real === 'number') v.end = (AC.currentTime || 0) + real + 0.08;
      U.counts[kind]++;
      U.lastCue = kind;
      return true;
    } catch (e) { ERR('cue:' + kind, e); return false; }
  }
  function normKind(kind) { return typeof kind === 'string' ? kind.toLowerCase().replace(/[\s-]+/g, '_') : ''; }

  function playControl(kind, opts) {
    var k = normKind(kind) || 'switch';
    if (k === 'click' || k === 'toggle' || k === 'button') k = 'switch';
    if (CONTROLS.indexOf(k) < 0) return false;
    return playCue('console_click', opts, 0.35, function (AC, v, o, kk) { return cueClick(AC, v, o, kk, k); });
  }
  var lastTransitionAt = -1e9;
  function playTransition(kind, opts) {
    var k = normKind(kind);
    if (k === 'dematerialize' || k === 'dematerialise') k = 'demat';
    if (k === 'materialize' || k === 'materialise') k = 'mat';
    if (TRANSITIONS.indexOf(k) < 0) return false;
    var ok = playCue(k, opts, k === 'teleport' ? 7.5 : 5.2, cueTransition);
    if (ok) lastTransitionAt = nowMs();
    return ok;
  }
  function autoTransition(kind) {
    if (audio347()) { U.skipped347++; return false; }
    if (nowMs() - lastTransitionAt < 1500) return false;
    return playTransition(kind);
  }
  function playCloisterBell(opts, reason) {
    var t = nowMs();
    if (t - U.lastBellAt < BELL_COOLDOWN) { U.skippedCooldown++; return false; }
    var ok = playCue('cloister_bell', opts, 5.0, cueBell);
    if (ok) { U.lastBellAt = t; U.bellReason = reason || 'manual'; }
    return ok;
  }

  // ---------------- observation ----------------
  var prevAuto = null, prevVortex = null, prevTrips = null, prevFlying = null, prevReverse = false;
  var prevHp = null, prevBoss = false;

  function observeTransitions() {
    try {
      var D = dim();
      var iv = inVortex();
      if (prevVortex !== null) {
        if (!prevVortex && iv) autoTransition('demat');
        else if (prevVortex && !iv) autoTransition('mat');
      }
      prevVortex = iv;
      if (D && typeof D.trips === 'number') {
        if (prevTrips !== null && D.trips > prevTrips && !iv) autoTransition('teleport');
        prevTrips = D.trips;
      }
      var fl = !!(D && D.flying);
      if (prevFlying !== null && prevFlying && !fl && !iv) autoTransition('mat');
      prevFlying = fl;
    } catch (e) { ERR('transitions', e); }
  }
  function observeDanger() {
    try {
      var h = g('hp');
      var heavy = false;
      if (typeof h === 'number' && isFinite(h)) {
        if (prevHp !== null && prevHp - h >= HEAVY_DAMAGE && h > 0) heavy = true;
        prevHp = h;
        U.hp = h;
      }
      var boss = bossActive();
      var bossEdge = boss && !prevBoss;
      prevBoss = boss;
      var near = nearTardis();
      U.danger = near && (boss || heavy);
      if (near && (heavy || bossEdge)) playCloisterBell(null, heavy ? 'heavy_damage' : 'boss');
    } catch (e) { ERR('danger', e); }
  }
  function updateMaster(AC) {
    if (!AC) return;
    getBus(AC);
    if (!masterGain) return;
    var on = !block() || false;
    // master follows mute / hidden; other silencing is handled per cue and per bed
    on = U.running && !isHidden() && !isMuted();
    setParam(masterGain.gain, on ? 1 : 0, AC, on ? 0.08 : 0.05);
  }

  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
      updateMaster(AC);
      var auto = detectAuto();
      U.autoMode = auto;
      U.reverse = reverseNow();
      if (prevAuto !== null && prevReverse !== U.reverse && inVortex()) U.events.reverse += 0; // state only
      prevReverse = U.reverse;
      prevAuto = auto;
      observeTransitions();
      var want = U.manualMode != null ? U.manualMode : auto;
      var why = block();
      U.suppressed = why;
      if (why) want = 'none';
      if (want === 'none') want = null;
      U.mode = want || 'none';
      updateBed(AC, want);
      observeDanger();
      U.live = live.length;
    } catch (e) { ERR('tick', e); }
  }

  // ---------------- DOM observation (passive, capture phase) ----------------
  function controlOf(el) {
    try {
      for (var n = el, i = 0; n && i < 7; i++, n = n.parentNode) {
        var id = n.id || '';
        var tid = n.getAttribute ? (n.getAttribute('data-testid') || '') : '';
        if (id === 'tardisSpinBtn347' || id === 'tardisViewBtn347') return { kind: 'switch', by347: true };
        if (id === 'tardisVortexBtn347') return { kind: 'lever', by347: false };
        if (tid === 'tardis-trip-stop') return { kind: 'lever', by347: false };
        if (id === 'tardisDestList347') return { kind: 'lever', by347: false };
        if (n.className && typeof n.className === 'string' && /(^|\s)(dest|tt348trip)(\s|$)/.test(n.className)) {
          var p = n.parentNode;
          for (var j = 0; p && j < 4; j++, p = p.parentNode) if (p.id === 'tardisDestList347') return { kind: 'lever', by347: false };
        }
      }
    } catch (_) {}
    return null;
  }
  function onClick(e) {
    try {
      var c = controlOf(e && e.target);
      if (!c) return;
      U.events.dom++;
      if (c.by347 && audio347()) { U.skipped347++; return; }
      playControl(c.kind);
    } catch (_) {}
  }
  function onKey(e) {
    try {
      var D = dim();
      if (!D || !(D.flying || D.inVortex || D.active)) return;
      var key = String((e && (e.key || e.code)) || '').toLowerCase();
      if (key === 'r' || key === 'keyr' || key === 'v' || key === 'keyv') {
        U.events.key++;
        if (audio347()) { U.skipped347++; return; }
        playControl('switch');
      }
    } catch (_) {}
  }

  // ---------------- events ----------------
  function detailOf(e) { return (e && e.detail) || {}; }
  function on(name, fn) {
    try { WIN.addEventListener(name, function (e) { try { fn(e); } catch (err) { ERR('ev:' + name, err); } }); U.listeners++; } catch (_) {}
  }
  function setMode(mode) {
    if (mode == null || mode === 'auto') { U.manualMode = null; tick(); return true; }
    var m = normKind(mode);
    if (m === 'off' || m === 'stop') m = 'none';
    if (m === 'vortex') m = reverseNow() ? 'vortex_reverse' : 'vortex_forward';
    if (m === 'console' || m === 'console_room') m = 'interior';
    if (MODES.indexOf(m) < 0) return false;
    U.manualMode = m;
    tick();
    return true;
  }
  on('glx:tardis-mode', function (e) {
    U.events.mode++;
    var d = detailOf(e);
    setMode(typeof d === 'string' ? d : (d && d.mode !== undefined ? d.mode : 'auto'));
  });
  on('glx:tardis-demat', function (e) { U.events.demat++; playTransition('demat', detailOf(e)); });
  on('glx:tardis-mat', function (e) { U.events.mat++; playTransition('mat', detailOf(e)); });
  on('glx:tardis-vortex', function (e) {
    U.events.vortex++;
    var d = detailOf(e);
    var m = d && typeof d.mode === 'string' ? d.mode : null;
    if (d && d.reverse != null) U.reverseManual = !!d.reverse;
    if (m) setMode(m);
    else if (d && (d.active === false || d.on === false)) setMode('auto');
    else setMode(reverseNow() ? 'vortex_reverse' : 'vortex_forward');
  });
  on('glx:tardis-reverse', function (e) {
    U.events.reverse++;
    var d = detailOf(e);
    var val = typeof d === 'boolean' ? d : (d && d.reverse !== undefined ? d.reverse : (d && d.on !== undefined ? d.on : true));
    U.reverseManual = val == null ? null : !!val;
    // if a vortex mode was chosen manually, the reverse flag steers it between forward and red-shift
    if (U.manualMode === 'vortex_forward' || U.manualMode === 'vortex_reverse') {
      U.manualMode = reverseNow() ? 'vortex_reverse' : 'vortex_forward';
    }
    tick();
  });
  on('glx:tardis-control', function (e) {
    U.events.control++;
    var d = detailOf(e);
    playControl(typeof d === 'string' ? d : ((d && d.kind) || 'switch'), typeof d === 'object' ? d : null);
  });
  on('glx:tardis-cloister', function (e) { U.events.cloister++; playCloisterBell(detailOf(e), 'event'); });
  try {
    var DOC = WIN.document;
    if (DOC && DOC.addEventListener) {
      DOC.addEventListener('click', onClick, true); U.listeners++;
      DOC.addEventListener('keydown', onKey, true); U.listeners++;
    }
  } catch (_) {}

  // ---------------- API ----------------
  U.setMode = setMode;
  U.playTransition = playTransition;
  U.playControl = playControl;
  U.playCloisterBell = function (opts) { return playCloisterBell(opts, 'api'); };
  U.setReverse = function (b) {
    U.reverseManual = b == null ? null : !!b;
    if (U.manualMode === 'vortex_forward' || U.manualMode === 'vortex_reverse') {
      U.manualMode = reverseNow() ? 'vortex_reverse' : 'vortex_forward';
    }
    tick();
    return U.reverseManual;
  };
  U.setIntensity = function (x) { U.intensity = clamp(x, 0, 1); return U.intensity; };

  var mainTimer = null;
  function startTimer() {
    if (mainTimer != null) return;
    try { mainTimer = WIN.setInterval(tick, TICK_MS); U.timers = 1; } catch (e) { ERR('timer', e); }
  }
  function stopTimer() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
  }
  U.stop = function () { U.running = false; stopTimer(); killAll(); U.suppressed = 'stopped'; U.mode = 'none'; return true; };
  U.start = function () { U.running = true; startTimer(); tick(); return true; };
  U.tick = tick;
  U.status = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, ver: 373, running: U.running, err: U.err,
      live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, ticks: U.ticks,
      suppressed: U.suppressed, intensity: U.intensity,
      mode: U.mode, autoMode: U.autoMode, manualMode: U.manualMode, reverse: U.reverse, reverseManual: U.reverseManual,
      bedMode: U.bedMode, bedGain: U.bedGain, bedLive: !!bed, retiring: retiring.length,
      coord347: U.coord347, coord347Scale: coordScale(U.bedMode || 'none'), skipped347: U.skipped347,
      counts: Object.assign({}, U.counts), skippedCooldown: U.skippedCooldown, lastCue: U.lastCue, bellReason: U.bellReason,
      danger: U.danger, hp: U.hp, nearTardis: nearTardis(),
      events: Object.assign({}, U.events),
      buffersMade: U.buffersMade, master: masterGain ? masterGain.gain.value : null
    };
  };

  startTimer();
})(typeof window !== 'undefined' ? window : this);
