
/* GLX rich-sfx-348: producer-grade procedural upgrades for the remaining flat in-game sounds.
   Strictly additive wrapper around playSound. Every other kind passes straight through untouched.
   Pure WebAudio synthesis, zero fetches, zero rAF, zero per-frame work. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__richSfx348) return;

  // ---------------- triple off-switch ----------------
  function queryOff() {
    try {
      var s = String((WIN.location && WIN.location.search) || '');
      if (s.charAt(0) === '?') s = s.slice(1);
      var parts = s.split('&');
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; if (!p) continue;
        var eq = p.indexOf('='), k = eq < 0 ? p : p.slice(0, eq), v = eq < 0 ? null : p.slice(eq + 1);
        try { k = decodeURIComponent(k); } catch (_) {}
        if (k.toLowerCase() === 'norichsfx348') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_norichsfx348') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noRichSfx348 || storeOff()) {
    WIN.__richSfx348 = { on: 0, off: 1, err: null, plays: 0 };
    return;
  }

  var U = WIN.__richSfx348 = {
    on: 1, off: 0, err: null, plays: 0, wrapped: 0, passed: 0, dropped: 0, fallback: 0,
    live: 0, peakLive: 0, cap: 12, byKind: {}, routedTo: null, ver: 348
  };
  var ERR = function (tag, e) { if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200); };

  // Lexical game globals (let AC / let master live in classic script scope, not on window).
  var GET = {};
  function g(k) {
    try {
      var f = GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;'));
      var v = f();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }

  var KINDS = {
    pop: 1, chestOpen: 1, chestClose: 1, doorOpen: 1, doorClose: 1, creak: 1, bow: 1, armour: 1,
    shear: 1, splash: 1, drink: 1, levelup: 1,
    baa: 1, quack: 1, squeal: 1, groan: 1, growl: 1, roar: 1
  };
  KINDS['eat'] = 1; // engine key for the crunch event
  var MOB = { baa: 1, quack: 1, squeal: 1, groan: 1, growl: 1, roar: 1 };
  var CAP = 12;

  // ---------------- shared, lazily built resources (never per frame) ----------------
  var resAC = null, noiseBuf = null, pulseWave = null, reedWave = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var live = [];

  function noise(AC) {
    if (noiseBuf && resAC === AC) return noiseBuf;
    var len = Math.floor(AC.sampleRate * 2), b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0);
    var s = 22222;
    for (var i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648) - 1; }
    noiseBuf = b; resAC = AC;
    return b;
  }
  function wave(AC, kind) {
    if (resAC !== AC) { pulseWave = reedWave = null; }
    if (!AC.createPeriodicWave) return null;
    try {
      if (kind === 'pulse') {
        if (!pulseWave) {
          var n = 32, re = new Float32Array(n), im = new Float32Array(n);
          for (var h = 1; h < n; h++) im[h] = (2 / (h * Math.PI)) * Math.sin(h * Math.PI * 0.28); // narrow glottal-ish pulse
          pulseWave = AC.createPeriodicWave(re, im);
        }
        return pulseWave;
      }
      if (!reedWave) {
        var m = 20, r2 = new Float32Array(m), i2 = new Float32Array(m);
        for (var k = 1; k < m; k++) i2[k] = 1 / Math.pow(k, 1.25);
        reedWave = AC.createPeriodicWave(r2, i2);
      }
      return reedWave;
    } catch (_) { return null; }
  }

  // output chain: in -> 32 Hz high-pass -> soft compressor -> soft ceiling -> game master
  function ensureBus(AC) {
    if (busAC === AC && busIn) return busIn;
    var input = AC.createGain(); input.gain.value = 1;
    var tail = input;
    try {
      var hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 32; hp.Q.value = 0.707;
      tail.connect(hp); tail = hp;
    } catch (_) {}
    try {
      if (AC.createDynamicsCompressor) {
        var c = AC.createDynamicsCompressor();
        c.threshold.value = -12; c.knee.value = 8; c.ratio.value = 6; c.attack.value = 0.003; c.release.value = 0.16;
        tail.connect(c); tail = c;
      }
    } catch (_) {}
    try {
      if (AC.createWaveShaper) {
        var ws = AC.createWaveShaper(), n = 1024, curve = new Float32Array(n), kk = 1.4, norm = Math.tanh(kk);
        for (var i = 0; i < n; i++) { var x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(kk * x) / norm; }
        ws.curve = curve; try { ws.oversample = '2x'; } catch (_) {}
        tail.connect(ws); tail = ws;
      }
    } catch (_) {}
    var ceil = AC.createGain(); ceil.gain.value = 0.85; tail.connect(ceil);
    var master = g('master');
    busToMaster = false;
    if (master && typeof master.connect === 'function' && (!master.context || master.context === AC)) {
      try { ceil.connect(master); busToMaster = true; } catch (_) {}
    }
    if (!busToMaster) ceil.connect(AC.destination);
    U.routedTo = busToMaster ? 'master' : 'destination';
    busAC = AC; busIn = input; busOut = ceil;
    return busIn;
  }

  // ---------------- voice bookkeeping ----------------
  function prune(now) {
    for (var i = live.length - 1; i >= 0; i--) if (live[i].end <= now) release(live[i], i);
  }
  function release(v, idx) {
    if (v.done) return;
    v.done = true;
    if (idx === undefined) idx = live.indexOf(v);
    if (idx >= 0) live.splice(idx, 1);
    try { v.out.disconnect(); } catch (_) {}
    try { if (v.pan) v.pan.disconnect(); } catch (_) {}
    U.live = live.length;
  }

  // Per-sound destination: preserves vol, pan, mob-voice bus and 3D routing done by outNode.
  function makeDest(AC, kind, vol, pan) {
    var out = null;
    try {
      if (MOB[kind] && typeof WIN.mobOut === 'function') out = WIN.mobOut(vol, pan);
      else { var on = g('outNode'); if (typeof on === 'function') out = on(vol, pan); }
    } catch (_) { out = null; }
    if (out) return { node: out, pan: null };
    // fallback: own gain + panner into our safety bus
    var gg = AC.createGain(); gg.gain.value = vol;
    var pn = null;
    if (AC.createStereoPanner) { try { pn = AC.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, pan || 0)); gg.connect(pn); pn.connect(ensureBus(AC)); } catch (_) { pn = null; } }
    if (!pn) gg.connect(ensureBus(AC));
    return { node: gg, pan: pn };
  }

  // ---------------- tiny synth helpers bound to one voice ----------------
  function env(p, t, a, hold, rel, peak) {
    peak = Math.max(0.0003, peak);
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(peak, t + Math.max(0.001, a));
    if (hold > 0) p.setValueAtTime(peak, t + a + hold);
    p.exponentialRampToValueAtTime(0.0001, t + a + hold + Math.max(0.005, rel));
  }
  function mkFilter(AC, type, f, q) { var b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }

  function Synth(AC, dest, t0) { this.AC = AC; this.dest = dest; this.t0 = t0; this.end = t0; this.srcs = []; }
  Synth.prototype.track = function (src, stopAt) {
    this.srcs.push(src);
    try { src.stop(stopAt); } catch (_) {}
    if (stopAt > this.end) this.end = stopAt;
  };
  // tone: oscillator with optional pitch glide, optional filter, AD envelope
  Synth.prototype.tone = function (o) {
    var AC = this.AC, t = this.t0 + (o.at || 0), dur = o.dur;
    var osc = AC.createOscillator();
    if (o.wave) { var w = wave(AC, o.wave); if (w) { try { osc.setPeriodicWave(w); } catch (_) { osc.type = 'sawtooth'; } } else osc.type = o.type || 'sawtooth'; }
    else osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1 && o.f1 !== o.f0) {
      if (o.lin) osc.frequency.linearRampToValueAtTime(o.f1, t + dur);
      else osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
    }
    if (o.vib) { // vibrato / bleat via a short LFO on frequency
      var lfo = AC.createOscillator(), lg = AC.createGain();
      lfo.frequency.value = o.vib; lg.gain.value = o.vibDepth || o.f0 * 0.03;
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t); this.track(lfo, t + dur + 0.03);
    }
    var gn = AC.createGain();
    env(gn.gain, t, o.a == null ? 0.005 : o.a, o.hold || 0, o.rel == null ? dur : o.rel, o.peak == null ? 0.2 : o.peak);
    var node = osc;
    if (o.filt) { var f = mkFilter(AC, o.filt, o.ff || 1000, o.q); if (o.ff1) { f.frequency.setValueAtTime(o.ff, t); f.frequency.exponentialRampToValueAtTime(o.ff1, t + dur); } node.connect(f); node = f; }
    node.connect(gn); gn.connect(o.out || this.dest);
    osc.start(t); this.track(osc, t + (o.a || 0.005) + (o.hold || 0) + (o.rel == null ? dur : o.rel) + 0.03);
    return osc;
  };
  // noise burst through a filter (optionally sweeping), AD envelope
  Synth.prototype.nz = function (o) {
    var AC = this.AC, t = this.t0 + (o.at || 0), dur = o.dur;
    var s = AC.createBufferSource(); s.buffer = noise(AC); s.loop = true;
    var f = mkFilter(AC, o.filt || 'bandpass', o.ff || 1000, o.q);
    if (o.ff1) { f.frequency.setValueAtTime(o.ff, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ff1), t + dur); }
    var gn = AC.createGain();
    env(gn.gain, t, o.a == null ? 0.003 : o.a, o.hold || 0, o.rel == null ? dur : o.rel, o.peak == null ? 0.2 : o.peak);
    s.connect(f); f.connect(gn); gn.connect(o.out || this.dest);
    var off = Math.random() * 1.2;
    try { s.start(t, off); } catch (_) { s.start(t); }
    this.track(s, t + (o.a || 0.003) + (o.hold || 0) + (o.rel == null ? dur : o.rel) + 0.03);
    return s;
  };
  // vocal: pulse source -> two parallel formant band-passes (+ optional breath), natural jitter
  Synth.prototype.voice = function (o) {
    var AC = this.AC, t = this.t0 + (o.at || 0), dur = o.dur, self = this;
    var mix = AC.createGain(); mix.gain.value = 1;
    var src = AC.createOscillator();
    var w = wave(AC, 'pulse'); if (w) { try { src.setPeriodicWave(w); } catch (_) { src.type = 'sawtooth'; } } else src.type = 'sawtooth';
    var jit = 1 + (Math.random() * 2 - 1) * (o.jitter == null ? 0.05 : o.jitter);
    var f0 = o.f0 * jit, f1 = (o.f1 || o.f0) * jit;
    src.frequency.setValueAtTime(f0, t);
    if (o.peakF) { src.frequency.linearRampToValueAtTime(o.peakF * jit, t + dur * 0.25); src.frequency.linearRampToValueAtTime(f1, t + dur); }
    else src.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (o.vib) {
      var lfo = AC.createOscillator(), lg = AC.createGain();
      lfo.frequency.value = o.vib * (0.92 + Math.random() * 0.16); lg.gain.value = o.vibDepth || f0 * 0.035;
      lfo.connect(lg); lg.connect(src.frequency); lfo.start(t); this.track(lfo, t + dur + 0.05);
    }
    var formants = o.formants;
    for (var i = 0; i < formants.length; i++) {
      var fm = formants[i];
      var bp = mkFilter(AC, 'bandpass', fm[0], fm[2] || 5);
      if (fm[3]) { bp.frequency.setValueAtTime(fm[0], t); bp.frequency.exponentialRampToValueAtTime(fm[3], t + dur); }
      var fg = AC.createGain(); fg.gain.value = fm[1];
      src.connect(bp); bp.connect(fg); fg.connect(mix);
    }
    // gentle body low-pass keeps the top from turning buzzy on phone speakers
    var lp = mkFilter(AC, 'lowpass', o.lp || 4200, 0.7);
    var gn = AC.createGain();
    env(gn.gain, t, o.a == null ? 0.03 : o.a, o.hold == null ? dur * 0.4 : o.hold, o.rel == null ? dur * 0.5 : o.rel, o.peak == null ? 0.3 : o.peak);
    mix.connect(lp); lp.connect(gn); gn.connect(this.dest);
    src.start(t); this.track(src, t + (o.a || 0.03) + (o.hold == null ? dur * 0.4 : o.hold) + (o.rel == null ? dur * 0.5 : o.rel) + 0.05);
    if (o.breath) {
      this.nz({ at: o.at || 0, dur: dur, filt: 'bandpass', ff: o.breathF || formants[0][0] * 1.6, q: 0.9, a: o.a == null ? 0.03 : o.a, hold: dur * 0.3, rel: dur * 0.5, peak: o.breath });
    }
    if (o.sub) { // chest resonance for large creatures
      this.tone({ at: o.at || 0, type: 'sine', f0: f0 * 0.5, f1: f1 * 0.5, dur: dur, a: o.a == null ? 0.05 : o.a, hold: dur * 0.3, rel: dur * 0.5, peak: o.sub });
    }
    return src;
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  var popRun = 0, popLast = -10;

  // ---------------- the sounds ----------------
  var S = {};

  S.pop = function (s, AC) { // crystalline harmonic pop + woody snap, pitch climbs through a quick run of pickups
    var now = s.t0;
    popRun = (now - popLast < 0.45) ? Math.min(popRun + 1, 9) : 0; popLast = now;
    var p = Math.pow(2, (popRun * 0.6 + rnd(-0.35, 0.35)) / 12);
    s.tone({ type: 'sine', f0: 880 * p, f1: 1760 * p, dur: 0.07, a: 0.002, rel: 0.09, peak: 0.22 });
    s.tone({ type: 'sine', f0: 2637 * p, f1: 2500 * p, dur: 0.05, at: 0.012, a: 0.002, rel: 0.13, peak: 0.08 });
    s.tone({ type: 'triangle', f0: 3520 * p, dur: 0.04, at: 0.02, a: 0.002, rel: 0.16, peak: 0.035 });
    s.tone({ type: 'sine', f0: 420 * p, f1: 180 * p, dur: 0.05, a: 0.002, rel: 0.05, peak: 0.12 }); // woody body
    s.nz({ dur: 0.018, filt: 'bandpass', ff: 2400 * p, q: 1.6, a: 0.001, rel: 0.02, peak: 0.12 });
  };

  function woodBody(s, at, amt, pitch) {
    s.tone({ at: at, type: 'sine', f0: 120 * pitch, f1: 62 * pitch, dur: 0.12, a: 0.003, rel: 0.14, peak: 0.34 * amt });
    s.tone({ at: at, type: 'triangle', f0: 240 * pitch, f1: 190 * pitch, dur: 0.08, a: 0.002, rel: 0.1, peak: 0.1 * amt, filt: 'bandpass', ff: 300, q: 2 });
    s.nz({ at: at, dur: 0.05, filt: 'lowpass', ff: 900, q: 0.8, a: 0.002, rel: 0.06, peak: 0.22 * amt });
  }
  function latch(s, at, amt) { // brass / iron latch click with tiny metallic ring
    s.nz({ at: at, dur: 0.012, filt: 'highpass', ff: 3200, q: 0.8, a: 0.001, rel: 0.014, peak: 0.2 * amt });
    s.tone({ at: at, type: 'sine', f0: 2150, dur: 0.03, a: 0.001, rel: 0.07, peak: 0.06 * amt });
    s.tone({ at: at, type: 'sine', f0: 3470, dur: 0.02, a: 0.001, rel: 0.05, peak: 0.035 * amt });
  }
  function hinge(s, at, dur, f0, f1, amt) { // warm oak hinge resonance: stick-slip grain, not a buzzer
    var steps = Math.max(3, Math.round(dur / 0.075));
    for (var i = 0; i < steps; i++) {
      var k = i / steps, at2 = at + dur * k + rnd(0, 0.012);
      var f = f0 + (f1 - f0) * k;
      s.nz({ at: at2, dur: 0.035, filt: 'bandpass', ff: f * rnd(0.94, 1.06), ff1: f * 1.08, q: 7, a: 0.006, rel: 0.04, peak: 0.13 * amt * (0.7 + 0.3 * Math.sin(k * Math.PI)) });
      s.tone({ at: at2, type: 'triangle', f0: f * 0.5, f1: f * 0.53, dur: 0.04, a: 0.006, rel: 0.035, peak: 0.05 * amt, filt: 'bandpass', ff: f * 0.6, q: 4 });
    }
    // low wooden body resonance under the hinge
    s.tone({ at: at, type: 'sine', f0: 165, f1: 150, dur: dur, a: 0.03, hold: dur * 0.4, rel: dur * 0.4, peak: 0.05 * amt });
  }
  S.chestOpen = function (s) { latch(s, 0, 0.9); hinge(s, 0.03, 0.42, 520, 760, 1); woodBody(s, 0.44, 0.45, 1.1); };
  S.chestClose = function (s) { hinge(s, 0, 0.16, 700, 540, 0.8); woodBody(s, 0.16, 1, 0.9); latch(s, 0.2, 1); };
  S.doorOpen = function (s) { latch(s, 0, 1); hinge(s, 0.04, 0.4, 440, 640, 0.9); };
  S.doorClose = function (s) { hinge(s, 0, 0.14, 600, 460, 0.75); woodBody(s, 0.14, 1.1, 0.85); latch(s, 0.18, 1.1); };
  S.creak = function (s) { hinge(s, 0, 1.25, 380, 300, 1.1); hinge(s, 0.2, 0.9, 820, 700, 0.35); };

  S.bow = function (s) { // taut string twang + wooden flex + feathered arrow whoosh
    var p = rnd(0.96, 1.05);
    s.tone({ type: 'triangle', f0: 330 * p, f1: 150 * p, dur: 0.16, a: 0.001, rel: 0.2, peak: 0.2, vib: 38, vibDepth: 6 });
    s.tone({ type: 'sine', f0: 660 * p, f1: 300 * p, dur: 0.1, a: 0.001, rel: 0.12, peak: 0.06 });
    s.nz({ dur: 0.02, filt: 'bandpass', ff: 1800, q: 2, a: 0.001, rel: 0.025, peak: 0.16 }); // string release snap
    s.tone({ type: 'sine', f0: 190 * p, f1: 120 * p, dur: 0.12, a: 0.003, rel: 0.14, peak: 0.12 }); // wooden flex
    s.nz({ at: 0.03, dur: 0.26, filt: 'bandpass', ff: 1200, ff1: 3600, q: 1.1, a: 0.03, rel: 0.2, peak: 0.14 }); // whoosh
    s.nz({ at: 0.06, dur: 0.2, filt: 'highpass', ff: 5000, q: 0.7, a: 0.04, rel: 0.16, peak: 0.04 }); // feather flutter
  };

  S.armour = function (s) { // forged plate / chainmail clink + leather strap settle
    var p = rnd(0.95, 1.06);
    var partials = [[1, 0.12, 0.32], [1.52, 0.08, 0.26], [2.41, 0.06, 0.2], [3.17, 0.04, 0.15], [4.63, 0.025, 0.1]];
    for (var i = 0; i < partials.length; i++) {
      var q = partials[i];
      s.tone({ type: 'sine', f0: 1240 * p * q[0], dur: 0.05, a: 0.001, rel: q[2], peak: q[1] });
    }
    s.tone({ at: 0.045, type: 'sine', f0: 1660 * p, dur: 0.04, a: 0.001, rel: 0.2, peak: 0.06 }); // second link
    s.tone({ at: 0.08, type: 'sine', f0: 1390 * p, dur: 0.03, a: 0.001, rel: 0.16, peak: 0.04 });
    s.nz({ dur: 0.015, filt: 'highpass', ff: 4000, a: 0.001, rel: 0.02, peak: 0.12 });
    s.nz({ at: 0.05, dur: 0.12, filt: 'lowpass', ff: 1400, ff1: 600, q: 0.8, a: 0.02, rel: 0.1, peak: 0.08 }); // leather
    s.tone({ at: 0.05, type: 'sine', f0: 150, f1: 95, dur: 0.08, a: 0.005, rel: 0.08, peak: 0.08 });
  };

  S.shear = function (s) { // twin steel blade snips + wool rustle
    for (var i = 0; i < 2; i++) {
      var at = i * 0.11, p = rnd(0.95, 1.06);
      s.nz({ at: at, dur: 0.014, filt: 'highpass', ff: 5200, a: 0.001, rel: 0.018, peak: 0.2 });
      s.nz({ at: at + 0.012, dur: 0.02, filt: 'bandpass', ff: 6800 * p, q: 3, a: 0.001, rel: 0.03, peak: 0.1 }); // blade scrape
      s.tone({ at: at, type: 'sine', f0: 4100 * p, dur: 0.02, a: 0.001, rel: 0.06, peak: 0.05 });
      s.tone({ at: at, type: 'sine', f0: 5900 * p, dur: 0.015, a: 0.001, rel: 0.045, peak: 0.03 });
      s.nz({ at: at + 0.02, dur: 0.08, filt: 'bandpass', ff: 2600, ff1: 1500, q: 0.6, a: 0.015, rel: 0.07, peak: 0.05 }); // wool
    }
  };

  S.splash = function (s) { // deep plunge + surface spray + droplet scatter
    var p = rnd(0.94, 1.06);
    s.tone({ type: 'sine', f0: 150 * p, f1: 48 * p, dur: 0.28, a: 0.004, rel: 0.26, peak: 0.34 });
    s.nz({ dur: 0.34, filt: 'lowpass', ff: 1600, ff1: 300, q: 0.8, a: 0.006, rel: 0.32, peak: 0.28 });
    s.nz({ at: 0.01, dur: 0.22, filt: 'highpass', ff: 3500, ff1: 6500, q: 0.7, a: 0.008, rel: 0.2, peak: 0.12 });
    for (var i = 0; i < 6; i++) {
      var at = 0.08 + Math.random() * 0.32, f = rnd(700, 1900);
      s.tone({ at: at, type: 'sine', f0: f, f1: f * rnd(1.5, 2.2), dur: 0.045, a: 0.003, rel: 0.04, peak: rnd(0.03, 0.07) });
    }
  };

  S['eat'] = function (s) { // organic tactile crunch resonance
    for (var i = 0; i < 3; i++) {
      var at = i * 0.11 + rnd(0, 0.015), p = rnd(0.9, 1.1);
      s.nz({ at: at, dur: 0.045, filt: 'bandpass', ff: 1900 * p, ff1: 1200 * p, q: 1.4, a: 0.002, rel: 0.05, peak: 0.26 });
      s.nz({ at: at + 0.012, dur: 0.025, filt: 'highpass', ff: 4200, a: 0.001, rel: 0.03, peak: 0.08 });
      s.tone({ at: at, type: 'triangle', f0: 320 * p, f1: 210 * p, dur: 0.04, a: 0.002, rel: 0.045, peak: 0.08 });
    }
  };

  S.drink = function (s) { // warm flask liquid gulp harmonics
    for (var i = 0; i < 4; i++) {
      var at = i * 0.17, p = rnd(0.95, 1.05);
      s.tone({ at: at, type: 'sine', f0: 260 * p, f1: 520 * p, dur: 0.07, a: 0.008, rel: 0.06, peak: 0.16, filt: 'bandpass', ff: 600, q: 2.5 });
      s.tone({ at: at + 0.05, type: 'sine', f0: 520 * p, f1: 240 * p, dur: 0.06, a: 0.004, rel: 0.06, peak: 0.1 });
      s.nz({ at: at, dur: 0.07, filt: 'bandpass', ff: 900, q: 1.2, a: 0.01, rel: 0.06, peak: 0.04 });
    }
    s.tone({ at: 0.02, type: 'sine', f0: 180, dur: 0.6, a: 0.05, hold: 0.3, rel: 0.25, peak: 0.03 }); // flask body
  };

  S.levelup = function (s) { // uplifting Highland harp arpeggio + warm brass fifth shimmer
    var notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]; // D major pentatonic climb
    for (var i = 0; i < notes.length; i++) {
      var at = i * 0.075, f = notes[i];
      s.tone({ at: at, type: 'triangle', f0: f, dur: 0.05, a: 0.002, rel: 0.55 - i * 0.03, peak: 0.13 });
      s.tone({ at: at, type: 'sine', f0: f * 2, dur: 0.03, a: 0.002, rel: 0.25, peak: 0.035 });
      s.tone({ at: at, type: 'sine', f0: f * 3.01, dur: 0.02, a: 0.002, rel: 0.12, peak: 0.012 });
    }
    var bt = 0.42;
    s.tone({ at: bt, wave: 'reed', f0: 587.33, dur: 0.9, a: 0.08, hold: 0.45, rel: 0.5, peak: 0.07, filt: 'lowpass', ff: 900, ff1: 2600, q: 1.2 });
    s.tone({ at: bt, wave: 'reed', f0: 880.0, dur: 0.9, a: 0.1, hold: 0.45, rel: 0.5, peak: 0.055, filt: 'lowpass', ff: 900, ff1: 2800, q: 1.2 });
    s.tone({ at: bt, type: 'sine', f0: 293.66, dur: 0.9, a: 0.06, hold: 0.4, rel: 0.5, peak: 0.07 });
  };

  // ---- HD mob vocals: dual-formant voice + breath + pitch jitter ----
  S.baa = function (s) {
    s.voice({ f0: 300, f1: 255, dur: 0.62, vib: 8.5, vibDepth: 16, a: 0.04, hold: 0.3, rel: 0.26, peak: 0.55,
      formants: [[760, 1.0, 4, 700], [1750, 0.55, 6, 1600], [2900, 0.2, 7]], breath: 0.05, breathF: 2200, lp: 4500 });
  };
  S.quack = function (s) {
    for (var i = 0; i < 2; i++) {
      s.voice({ at: i * 0.18, f0: 520, f1: 350, dur: 0.13, a: 0.008, hold: 0.05, rel: 0.07, peak: 0.5,
        formants: [[1100, 1.0, 3.5, 900], [2300, 0.6, 5, 2000]], breath: 0.09, breathF: 1800, lp: 5000, jitter: 0.04 });
    }
  };
  S.squeal = function (s) {
    s.voice({ f0: 780, peakF: 1320, f1: 1050, dur: 0.27, a: 0.012, hold: 0.12, rel: 0.12, peak: 0.42, vib: 24, vibDepth: 30,
      formants: [[1450, 1.0, 4, 1900], [3100, 0.45, 6]], breath: 0.06, breathF: 3200, lp: 6000 });
  };
  S.groan = function (s) {
    s.voice({ f0: 108, f1: 80, dur: 1.1, a: 0.16, hold: 0.5, rel: 0.45, peak: 0.6, vib: 4.2, vibDepth: 3,
      formants: [[480, 1.0, 4.5, 420], [1050, 0.5, 6, 950], [2400, 0.12, 7]], breath: 0.07, breathF: 900, sub: 0.18, lp: 3000 });
  };
  S.growl = function (s) {
    s.voice({ f0: 62, f1: 50, dur: 1.9, a: 0.22, hold: 1.0, rel: 0.7, peak: 0.62, vib: 6.5, vibDepth: 4,
      formants: [[330, 1.0, 3.5], [820, 0.45, 5], [1800, 0.1, 6]], breath: 0.08, breathF: 600, sub: 0.28, lp: 2200, jitter: 0.06 });
    s.voice({ at: 0.03, f0: 66, f1: 53, dur: 1.85, a: 0.25, hold: 0.95, rel: 0.65, peak: 0.3,
      formants: [[360, 0.8, 4], [900, 0.3, 5]], lp: 2000, jitter: 0.08 });
  };
  S.roar = function (s) {
    s.voice({ f0: 100, peakF: 125, f1: 58, dur: 1.6, a: 0.06, hold: 0.8, rel: 0.7, peak: 0.75, vib: 5.5, vibDepth: 5,
      formants: [[520, 1.0, 3, 420], [1150, 0.6, 4.5, 950], [2300, 0.22, 6]], breath: 0.14, breathF: 1300, sub: 0.3, lp: 3800 });
  };

  // ---------------- playback ----------------
  function play(kind, vol, pan) {
    var AC = g('AC');
    if (!AC || typeof AC.createOscillator !== 'function') return false;
    if (AC.state === 'suspended') { try { var p = AC.resume(); if (p && p.catch) p.catch(function () {}); } catch (_) {} }
    var now = AC.currentTime;
    prune(now);
    if (live.length >= CAP) {
      // free the voice closest to finishing if it is nearly done; otherwise drop this one
      var best = -1, bestEnd = Infinity;
      for (var i = 0; i < live.length; i++) if (live[i].end < bestEnd) { bestEnd = live[i].end; best = i; }
      if (best >= 0 && bestEnd - now < 0.05) release(live[best], best);
      else { U.dropped++; return true; } // capped: skip rather than pile up nodes
    }
    var d = makeDest(AC, kind, vol, pan);
    var t0 = now + 0.003;
    var syn = new Synth(AC, d.node, t0);
    S[kind](syn, AC);
    var v = { out: d.node, pan: d.pan, end: syn.end + 0.05, done: false, kind: kind };
    live.push(v); U.live = live.length; if (live.length > U.peakLive) U.peakLive = live.length;
    // release when the last scheduled source ends (no timers needed for correctness), with a timer backstop
    var last = syn.srcs[syn.srcs.length - 1];
    if (last) { try { last.onended = function () { release(v); }; } catch (_) {} }
    try { WIN.setTimeout(function () { release(v); }, Math.max(50, (v.end - now) * 1000 + 400)); } catch (_) {}
    return true;
  }

  // ---------------- wrap playSound ----------------
  function currentPS() {
    var a = g('playSound');
    if (typeof a === 'function') return a;
    return typeof WIN.playSound === 'function' ? WIN.playSound : null;
  }
  function install() {
    try {
      var ps = currentPS();
      if (!ps) return false;
      if (ps.__richSfx348) { U.wrapped = 1; return true; }
      var w = function (kind, vol, pan, mat) {
        if (typeof kind === 'string' && KINDS[kind] === 1) {
          var v = vol == null ? 1 : +vol;
          // quiet menu tick pops (vol <= 0.15) keep their existing UI sound
          var menuTick = kind === 'pop' && vol != null && v <= 0.15;
          // preserve real sheep recordings (GLX-C254) whenever loaded; only fall back to synth baa if missing
          var realSheep = kind === 'baa' && WIN.__c254 && WIN.__c254.loaded > 0;
          if (!menuTick && !realSheep && v > 0.001 && isFinite(v)) {
            var ok = false;
            try { ok = play(kind, Math.min(v, 3), pan || 0); } catch (e) { ERR(kind, e); ok = false; }
            if (ok) { U.plays++; U.byKind[kind] = (U.byKind[kind] || 0) + 1; return; }
            U.fallback++;
          }
        }
        U.passed++;
        return ps.apply(this, arguments);
      };
      w.__richSfx348 = 1; w.__orig = ps;
      try { playSound = w; } catch (_) {}
      try { if (WIN.playSound === ps || typeof WIN.playSound !== 'function') WIN.playSound = w; } catch (_) {}
      U.wrapped = 1;
      return true;
    } catch (e) { ERR('install', e); return false; }
  }
  U.install = install;
  U.status = function () { prune((g('AC') || { currentTime: 0 }).currentTime); return { on: U.on, off: U.off, err: U.err, plays: U.plays, live: live.length, peakLive: U.peakLive, dropped: U.dropped, wrapped: U.wrapped, routedTo: U.routedTo, byKind: U.byKind }; };

  install();
  // other modules may wrap playSound later during load; re-assert a few times, then stop (no standing timers)
  var tries = 0;
  var iv = WIN.setInterval(function () {
    try { var ps = currentPS(); if (ps && !ps.__richSfx348) install(); } catch (_) {}
    if (++tries >= 24) { try { WIN.clearInterval(iv); } catch (_) {} }
  }, 500);
  try { WIN.addEventListener('load', function () { WIN.setTimeout(install, 50); }); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
