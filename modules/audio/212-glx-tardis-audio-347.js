
/* Glencraft v1.2.347 - TARDIS audio module (procedural WebAudio, offline-safe, zero external files).
   Exposes window.__tardisAudio347. Strictly additive: creates no game objects, patches nothing.
   Off: ?oldTardisInside=1 (or bare ?oldTardisInside), window.__noTardisAudio347, localStorage.glen_notardisaudio347 = '1'. */
(function () {
  'use strict';
  var WIN = window;
  if (WIN.__tardisAudio347 && WIN.__tardisAudio347.__v === 347) return;

  var METHODS = ['startInteriorHum', 'stopInteriorHum', 'playDoor', 'playDematerialize', 'playMaterialize',
    'setFlightLoop', 'playLeverClick', 'playConsoleChime', 'startVortexTheme', 'stopVortexTheme'];

  function isOff() {
    try {
      var s = String((WIN.location && WIN.location.search) || '');
      var m = /[?&]oldtardisinside(?:=([^&]*))?(?:&|$)/i.exec(s);
      if (m && (m[1] === undefined || m[1] === '' || /^(1|true|yes|on)$/i.test(m[1]))) return 'url';
    } catch (_) {}
    try { if (WIN.__noTardisAudio347) return 'flag'; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notardisaudio347') === '1') return 'storage'; } catch (_) {}
    return null;
  }

  var offWhy = isOff();
  if (offWhy) {
    var stub = { __v: 347, on: 0, off: 1, err: null, offReason: offWhy, humActive: false, flightActive: false, vortexActive: false, plays: 0, activeVoices: 0 };
    for (var si = 0; si < METHODS.length; si++) stub[METHODS[si]] = function () { return false; };
    stub.stats = function () { return { on: 0, off: 1, offReason: offWhy }; };
    WIN.__tardisAudio347 = stub;
    return;
  }

  var U = WIN.__tardisAudio347 = {
    __v: 347, on: 1, off: 0, err: null,
    humActive: false, flightActive: false, vortexActive: false,
    plays: 0, activeVoices: 0, loops: 0, nodesCreated: 0, dropped: 0,
    ctxSource: null, routedTo: null, musicLevel: null, sfxLevel: null
  };

  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, a, b) { v = +v; if (!isFinite(v)) v = a; return v < a ? a : v > b ? b : v; }

  // Lexical game globals (let AC / let master / const SET live in classic script scope, not on window).
  var GET = {};
  function g(k) {
    try {
      var f = GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;'));
      var v = f();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }
  function setT(p, val, t, tc) {
    if (!p) return;
    try { p.setTargetAtTime(val, t, tc); } catch (_) { try { p.value = val; } catch (_) {} }
  }

  // ---------------- levels / mute ----------------
  function SET_() { var s = g('SET'); return (s && typeof s === 'object') ? s : null; }
  function isMuted() {
    var S = SET_();
    try {
      if (S && (S.muted === true || S.muted === 1 || S.mute === true || S.mute === 1)) return true;
      if (WIN.__muted) return true;
      var m = g('master');
      var sfx = S && typeof S.sfx === 'number' ? S.sfx : 0.8;
      if (m && m.gain && m.gain.value === 0 && sfx > 0) return true; // loading-cover / arcade mute pulls master to 0
    } catch (_) {}
    return false;
  }
  function sfxLevel() {
    if (isMuted()) return 0;
    var S = SET_(), v = 0.8;
    if (S) {
      if (typeof S.master === 'number') v *= clamp(S.master, 0, 1);
      if (typeof S.sfx === 'number') v = (typeof S.master === 'number' ? v : 1) * clamp(S.sfx, 0, 1);
    }
    // if routed through the game master, master already applies SET.sfx (and mute) - avoid squaring it
    if (S && typeof S.master !== 'number' && busSfxToMaster) v = (isMuted() ? 0 : 1);
    return clamp(v, 0, 1);
  }
  function musicLevel() {
    if (isMuted()) return 0;
    var S = SET_(), v = 0.6;
    if (S) {
      if (typeof S.music === 'number') v = clamp(S.music, 0, 1);
      else if (typeof S.sfx === 'number') v = clamp(S.sfx, 0, 1);
      if (typeof S.master === 'number') v *= clamp(S.master, 0, 1);
    }
    return clamp(v, 0, 1);
  }

  // ---------------- context ----------------
  var ownAC = null, unlockArmed = false;
  function armUnlock() {
    if (unlockArmed) return;
    unlockArmed = true;
    var evs = ['pointerdown', 'touchstart', 'mousedown', 'keydown'];
    var fn = function () { try { var c = ctx(false); if (c && c.state === 'suspended' && c.resume) c.resume(); } catch (_) {} };
    for (var i = 0; i < evs.length; i++) { try { WIN.addEventListener(evs[i], fn, { passive: true, capture: true }); } catch (_) {} }
    try { WIN.addEventListener('visibilitychange', fn); } catch (_) {}
  }
  function ctx(create) {
    var AC = g('AC');
    if (AC && AC.createGain) U.ctxSource = 'game';
    if (!AC) {
      try { var ia = g('initAudio'); if (typeof ia === 'function') { ia(); AC = g('AC'); if (AC) U.ctxSource = 'initAudio'; } } catch (_) {}
    }
    if (!AC) AC = WIN.audioCtx || WIN.AudioCtx || null;
    if (!AC && create !== false) {
      if (!ownAC) {
        try { var C = WIN.AudioContext || WIN.webkitAudioContext; if (C) { ownAC = new C(); U.ctxSource = 'own'; } } catch (_) {}
      }
      AC = ownAC;
    }
    if (AC) {
      try { if (AC.state === 'suspended' && typeof AC.resume === 'function') { var p = AC.resume(); if (p && p.catch) p.catch(function () {}); } } catch (_) {}
      if (AC.state === 'suspended') armUnlock();
    }
    return AC || null;
  }

  function mk(AC, kind) {
    var n = AC[kind]();
    U.nodesCreated++;
    return n;
  }

  // ---------------- output buses: level -> 32 Hz HP -> compressor -> soft ceiling ----------------
  var busAC = null, sfxBus = null, musicBus = null, busSfxToMaster = false, levelTimer = 0;
  function safetyChain(AC, input) {
    var hp = mk(AC, 'createBiquadFilter');
    hp.type = 'highpass'; hp.frequency.value = 32; hp.Q.value = 0.707;
    input.connect(hp);
    var tail = hp;
    if (AC.createDynamicsCompressor) {
      var comp = mk(AC, 'createDynamicsCompressor');
      try {
        comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8;
        comp.attack.value = 0.004; comp.release.value = 0.18;
      } catch (_) {}
      tail.connect(comp); tail = comp;
    }
    if (AC.createWaveShaper) {
      var ws = mk(AC, 'createWaveShaper');
      var n = 1024, curve = new Float32Array(n), k = 1.6, norm = Math.tanh(k);
      for (var i = 0; i < n; i++) { var x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(k * x) / norm; }
      ws.curve = curve; ws.oversample = '2x';
      tail.connect(ws); tail = ws;
    }
    var ceil = mk(AC, 'createGain'); ceil.gain.value = 0.9;
    tail.connect(ceil);
    return ceil;
  }
  function ensureBuses(AC) {
    if (busAC === AC && sfxBus) return true;
    try {
      var sIn = mk(AC, 'createGain'); sIn.gain.value = 0;
      var mIn = mk(AC, 'createGain'); mIn.gain.value = 0;
      var sOut = safetyChain(AC, sIn);
      var mOut = safetyChain(AC, mIn);
      var master = g('master');
      busSfxToMaster = false;
      if (master && typeof master.connect === 'function' && (master.context === AC || !master.context)) {
        try { sOut.connect(master); busSfxToMaster = true; } catch (_) {}
      }
      if (!busSfxToMaster) sOut.connect(AC.destination);
      mOut.connect(AC.destination); // music bus: level applied by us from SET.music
      U.routedTo = busSfxToMaster ? 'master' : 'destination';
      sfxBus = sIn; musicBus = mIn; busAC = AC;
      syncLevels(true);
      return true;
    } catch (e) { ERR('bus', e); return false; }
  }
  function syncLevels(now) {
    if (!busAC) return;
    var t = busAC.currentTime || 0;
    var sv = sfxLevel(), mv = musicLevel();
    U.sfxLevel = sv; U.musicLevel = mv;
    if (now) { try { sfxBus.gain.value = sv; musicBus.gain.value = mv; } catch (_) {} }
    else { setT(sfxBus.gain, sv, t, 0.05); setT(musicBus.gain, mv, t, 0.08); }
  }
  function startLevelWatch() {
    if (levelTimer) return;
    levelTimer = setInterval(function () {
      try {
        syncLevels(false);
        if (!U.humActive && !U.flightActive && !U.vortexActive && U.activeVoices === 0 && !humState && !flightState && !vortex) {
          clearInterval(levelTimer); levelTimer = 0;
        }
      } catch (e) { ERR('levels', e); }
    }, 250);
  }
  function ready(music) {
    var AC = ctx(true);
    if (!AC || !ensureBuses(AC)) return null;
    syncLevels(false);
    startLevelWatch();
    return AC;
  }

  // ---------------- shared buffers / waves ----------------
  var noiseCache = null, noiseCacheAC = null;
  function noiseBuffer(AC) {
    if (noiseCache && noiseCacheAC === AC) return noiseCache;
    var len = Math.floor(AC.sampleRate * 2.0);
    var b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.7 + last * 1.8; }
    noiseCache = b; noiseCacheAC = AC;
    return b;
  }
  var brassWave = null, brassWaveAC = null, reedWave = null, reedWaveAC = null;
  function harmWave(AC, amps) {
    var real = new Float32Array(amps.length + 1), imag = new Float32Array(amps.length + 1);
    for (var i = 0; i < amps.length; i++) imag[i + 1] = amps[i];
    return AC.createPeriodicWave(real, imag);
  }
  function getBrass(AC) {
    if (brassWave && brassWaveAC === AC) return brassWave;
    if (!AC.createPeriodicWave) return null;
    brassWave = harmWave(AC, [1, 0.72, 0.55, 0.38, 0.3, 0.2, 0.15, 0.1, 0.07, 0.05, 0.035, 0.02]);
    brassWaveAC = AC; return brassWave;
  }
  function getReed(AC) {
    if (reedWave && reedWaveAC === AC) return reedWave;
    if (!AC.createPeriodicWave) return null;
    reedWave = harmWave(AC, [1, 0.25, 0.62, 0.12, 0.34, 0.08, 0.2, 0.05, 0.12, 0.03, 0.07]);
    reedWaveAC = AC; return reedWave;
  }

  // ---------------- one-shot voice management (cap + guaranteed cleanup) ----------------
  var voices = [];
  var MAX_VOICES = 10;
  function Voice(AC, kind, bus, maxDur) {
    this.AC = AC; this.kind = kind; this.nodes = []; this.sources = []; this.dead = false;
    this.out = mk(AC, 'createGain'); this.out.gain.value = 1;
    this.out.connect(bus);
    this.nodes.push(this.out);
    var self = this;
    this.timer = setTimeout(function () { self.kill(); }, Math.ceil((maxDur + 0.6) * 1000));
    voices.push(this);
    U.activeVoices = voices.length;
  }
  Voice.prototype.add = function (n) { this.nodes.push(n); return n; };
  Voice.prototype.src = function (s) { this.sources.push(s); this.nodes.push(s); return s; };
  Voice.prototype.kill = function () {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.timer);
    for (var i = 0; i < this.sources.length; i++) { try { this.sources[i].stop(); } catch (_) {} }
    for (var j = 0; j < this.nodes.length; j++) { try { this.nodes[j].disconnect(); } catch (_) {} }
    var ix = voices.indexOf(this); if (ix >= 0) voices.splice(ix, 1);
    U.activeVoices = voices.length;
  };
  Voice.prototype.fadeKill = function (sec) {
    var t = this.AC.currentTime;
    try { this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, sec / 4); } catch (_) {}
    var self = this; clearTimeout(this.timer);
    this.timer = setTimeout(function () { self.kill(); }, Math.ceil(sec * 1000) + 40);
  };
  function newVoice(AC, kind, maxDur, bus) {
    // same kind retrigger: fade the older one so rapid taps never pile up
    for (var i = voices.length - 1; i >= 0; i--) if (voices[i].kind === kind) voices[i].fadeKill(0.12);
    while (voices.length >= MAX_VOICES) { U.dropped++; voices[0].kill(); }
    return new Voice(AC, kind, bus || sfxBus, maxDur);
  }

  // helpers building into a voice
  function envADSR(param, t0, a, peak, hold, rel) {
    param.setValueAtTime(0.0001, t0);
    param.linearRampToValueAtTime(peak, t0 + a);
    param.setValueAtTime(peak, t0 + a + hold);
    param.exponentialRampToValueAtTime(0.0001, t0 + a + hold + rel);
  }
  function panTo(V, node, pan) {
    var AC = V.AC;
    if (AC.createStereoPanner && pan) {
      var p = V.add(AC.createStereoPanner()); p.pan.value = clamp(pan, -1, 1);
      node.connect(p); return p;
    }
    return node;
  }
  function tone(V, dest, o) {
    var AC = V.AC, t0 = o.t, dur = o.dur;
    var osc = V.src(AC.createOscillator());
    if (o.wave) { try { osc.setPeriodicWave(o.wave); } catch (_) { osc.type = 'sawtooth'; } }
    else osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(15, o.f1), t0 + dur);
    if (o.detune) osc.detune.value = o.detune;
    var gn = V.add(AC.createGain());
    envADSR(gn.gain, t0, o.a == null ? 0.01 : o.a, o.peak, o.hold == null ? dur * 0.3 : o.hold, o.rel == null ? dur * 0.6 : o.rel);
    var head = osc;
    if (o.lp) { var f = V.add(AC.createBiquadFilter()); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t0); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t0 + dur); f.Q.value = o.q || 0.8; osc.connect(f); head = f; }
    if (o.bp) { var b = V.add(AC.createBiquadFilter()); b.type = 'bandpass'; b.frequency.setValueAtTime(o.bp, t0); if (o.bp1) b.frequency.exponentialRampToValueAtTime(o.bp1, t0 + dur); b.Q.value = o.q || 3; head.connect(b); head = b; }
    head.connect(gn);
    var tail = panTo(V, gn, o.pan);
    tail.connect(dest || V.out);
    if (o.vib) {
      var lfo = V.src(AC.createOscillator()); lfo.frequency.value = o.vibRate || 5.2;
      var lg = V.add(AC.createGain()); lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(o.vib, t0 + Math.min(dur, o.vibDelay || 0.25));
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.1);
    }
    osc.start(t0); osc.stop(t0 + dur + 0.1);
    return osc;
  }
  function noise(V, dest, o) {
    var AC = V.AC, t0 = o.t, dur = o.dur;
    var s = V.src(AC.createBufferSource()); s.buffer = noiseBuffer(AC); s.loop = true;
    var f = V.add(AC.createBiquadFilter()); f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.f, t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + dur * (o.fMid == null ? 1 : o.fMid));
    if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + dur);
    f.Q.value = o.q == null ? 1 : o.q;
    var gn = V.add(AC.createGain());
    envADSR(gn.gain, t0, o.a == null ? 0.005 : o.a, o.peak, o.hold == null ? dur * 0.2 : o.hold, o.rel == null ? dur * 0.75 : o.rel);
    s.connect(f); f.connect(gn);
    var tail = panTo(V, gn, o.pan);
    tail.connect(dest || V.out);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.1);
    return f;
  }
  // small generated room impulse (procedural, short) for depth
  function miniVerb(V, seconds, decay, wet) {
    var AC = V.AC;
    if (!AC.createConvolver) return V.out;
    var len = Math.floor(AC.sampleRate * seconds);
    var ir = AC.createBuffer(2, len, AC.sampleRate);
    for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    var cv = V.add(AC.createConvolver()); cv.buffer = ir;
    var wg = V.add(AC.createGain()); wg.gain.value = wet;
    cv.connect(wg); wg.connect(V.out);
    return cv;
  }
  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // =====================================================================
  // INTERIOR HUM (reusable loop, idempotent)
  // =====================================================================
  var humState = null, humGen = 0;
  function startInteriorHum() {
    try {
      if (humState && !humState.stopping) return true; // idempotent
      var AC = ready(); if (!AC) return false;
      if (humState && humState.stopping) humState.teardown();
      var t = AC.currentTime;
      var out = mk(AC, 'createGain'); out.gain.setValueAtTime(0.0001, t);
      var lp = mk(AC, 'createBiquadFilter'); lp.type = 'lowpass'; lp.frequency.value = 360; lp.Q.value = 0.9;
      var body = mk(AC, 'createBiquadFilter'); body.type = 'peaking'; body.frequency.value = 120; body.Q.value = 1.1; body.gain.value = 4; // wooden body resonance
      lp.connect(body); body.connect(out); out.connect(sfxBus);
      var nodes = [out, lp, body], srcs = [];
      function osc(type, f, det, lvl, dest) {
        var o = mk(AC, 'createOscillator'); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
        var gg = mk(AC, 'createGain'); gg.gain.value = lvl;
        o.connect(gg); gg.connect(dest || lp); o.start(t); srcs.push(o); nodes.push(o, gg); return gg;
      }
      osc('sine', 55, 0, 0.55);            // A1 sub
      osc('sine', 55, 7, 0.22);            // gentle beating
      osc('triangle', 110, -4, 0.16);      // A2
      osc('sawtooth', 164.81, 6, 0.05);    // E3 fifth, detuned
      osc('sine', 220, 0, 0.035);          // A3 air
      // crystalline rotor shimmer pulse ~0.65 Hz
      var shimG = osc('sine', 659.26, 0, 0.0);
      var shimG2 = osc('sine', 987.77, 3, 0.0);
      var pulse = mk(AC, 'createOscillator'); pulse.frequency.value = 0.65;
      var pAmt = mk(AC, 'createGain'); pAmt.gain.value = 0.012;
      pulse.connect(pAmt); pAmt.connect(shimG.gain); shimG.gain.value = 0.014; // base shimmer level, pulse swings around it
      var pAmt2 = mk(AC, 'createGain'); pAmt2.gain.value = 0.006;
      pulse.connect(pAmt2); pAmt2.connect(shimG2.gain);
      pulse.start(t); srcs.push(pulse); nodes.push(pulse, pAmt, pAmt2);
      // ultra-slow breathing on the low-pass
      var breath = mk(AC, 'createOscillator'); breath.frequency.value = 0.07;
      var bAmt = mk(AC, 'createGain'); bAmt.gain.value = 110;
      breath.connect(bAmt); bAmt.connect(lp.frequency); breath.start(t); srcs.push(breath); nodes.push(breath, bAmt);
      var breath2 = mk(AC, 'createOscillator'); breath2.frequency.value = 0.113;
      var bAmt2 = mk(AC, 'createGain'); bAmt2.gain.value = 40;
      breath2.connect(bAmt2); bAmt2.connect(lp.frequency); breath2.start(t); srcs.push(breath2); nodes.push(breath2, bAmt2);

      out.gain.setTargetAtTime(0.20, t, 1.2 / 3); // smooth ~1.2 s fade-in
      var gen = ++humGen;
      var st = { stopping: false, nodes: nodes, srcs: srcs, out: out, gen: gen };
      st.teardown = function () {
        for (var i = 0; i < srcs.length; i++) { try { srcs[i].stop(); } catch (_) {} }
        for (var j = 0; j < nodes.length; j++) { try { nodes[j].disconnect(); } catch (_) {} }
        if (humState === st) { humState = null; U.humActive = false; }
        U.loops = (humState ? 1 : 0) + (flightState ? 1 : 0);
      };
      humState = st; U.humActive = true; U.plays++;
      U.loops = 1 + (flightState ? 1 : 0);
      return true;
    } catch (e) { ERR('startInteriorHum', e); return false; }
  }
  function stopInteriorHum() {
    try {
      if (!humState) return true;
      var st = humState;
      if (st.stopping) return true;
      st.stopping = true;
      U.humActive = false;
      var AC = busAC, t = AC ? AC.currentTime : 0;
      try { st.out.gain.cancelScheduledValues(t); st.out.gain.setTargetAtTime(0.0001, t, 0.8 / 4); } catch (_) {}
      setTimeout(function () { st.teardown(); }, 900);
      return true;
    } catch (e) { ERR('stopInteriorHum', e); return false; }
  }

  // =====================================================================
  // FLIGHT LOOP (reusable, speed-reactive, zero per-call node creation after start)
  // =====================================================================
  var flightState = null;
  function buildFlight(AC) {
    var t = AC.currentTime;
    var out = mk(AC, 'createGain'); out.gain.setValueAtTime(0.0001, t); out.connect(sfxBus);
    var nodes = [out], srcs = [];
    // vortex wind: looped noise through sweeping bandpass, stereo spread via two bandpasses panned
    var wind = mk(AC, 'createBufferSource'); wind.buffer = noiseBuffer(AC); wind.loop = true;
    var wbpL = mk(AC, 'createBiquadFilter'); wbpL.type = 'bandpass'; wbpL.frequency.value = 520; wbpL.Q.value = 1.2;
    var wbpR = mk(AC, 'createBiquadFilter'); wbpR.type = 'bandpass'; wbpR.frequency.value = 760; wbpR.Q.value = 1.4;
    var wg = mk(AC, 'createGain'); wg.gain.value = 0.16;
    wind.connect(wbpL); wind.connect(wbpR);
    var pans = [];
    if (AC.createStereoPanner) {
      var pL = mk(AC, 'createStereoPanner'); pL.pan.value = -0.6; var pR = mk(AC, 'createStereoPanner'); pR.pan.value = 0.6;
      wbpL.connect(pL); pL.connect(wg); wbpR.connect(pR); pR.connect(wg); pans.push(pL, pR);
    } else { wbpL.connect(wg); wbpR.connect(wg); }
    wg.connect(out);
    wind.start(t); srcs.push(wind); nodes.push(wind, wbpL, wbpR, wg); nodes = nodes.concat(pans);
    var swirl = mk(AC, 'createOscillator'); swirl.frequency.value = 0.18;
    var swirlAmt = mk(AC, 'createGain'); swirlAmt.gain.value = 180;
    swirl.connect(swirlAmt); swirlAmt.connect(wbpL.frequency); swirlAmt.connect(wbpR.frequency);
    swirl.start(t); srcs.push(swirl); nodes.push(swirl, swirlAmt);
    // resonant harmonic turbine drone
    var tlp = mk(AC, 'createBiquadFilter'); tlp.type = 'lowpass'; tlp.frequency.value = 420; tlp.Q.value = 2.2;
    var tg = mk(AC, 'createGain'); tg.gain.value = 0.13;
    tlp.connect(tg); tg.connect(out); nodes.push(tlp, tg);
    var turb = [];
    var spec = [['sawtooth', 55, 0], ['sawtooth', 55, 9], ['triangle', 82.41, -5], ['sine', 110, 0]];
    for (var i = 0; i < spec.length; i++) {
      var o = mk(AC, 'createOscillator'); o.type = spec[i][0]; o.frequency.value = spec[i][1]; o.detune.value = spec[i][2];
      o.connect(tlp); o.start(t); turb.push(o); srcs.push(o); nodes.push(o);
    }
    // rhythmic time-rotor pulse (amplitude throb on turbine)
    var rotor = mk(AC, 'createOscillator'); rotor.type = 'sine'; rotor.frequency.value = 1.1;
    var rotorAmt = mk(AC, 'createGain'); rotorAmt.gain.value = 0.04;
    rotor.connect(rotorAmt); rotorAmt.connect(tg.gain); rotor.start(t); srcs.push(rotor); nodes.push(rotor, rotorAmt);
    var st = { out: out, nodes: nodes, srcs: srcs, turb: turb, tlp: tlp, wbpL: wbpL, wbpR: wbpR, rotor: rotor, rotorAmt: rotorAmt, wg: wg, stopping: false };
    st.teardown = function () {
      for (var a = 0; a < srcs.length; a++) { try { srcs[a].stop(); } catch (_) {} }
      for (var b = 0; b < nodes.length; b++) { try { nodes[b].disconnect(); } catch (_) {} }
      if (flightState === st) { flightState = null; U.flightActive = false; }
      U.loops = (humState ? 1 : 0) + (flightState ? 1 : 0);
    };
    return st;
  }
  function setFlightLoop(active, speed01) {
    try {
      var sp = clamp(speed01 == null ? 0 : speed01, 0, 1);
      if (!active) {
        if (!flightState || flightState.stopping) { U.flightActive = false; return true; }
        var fs = flightState; fs.stopping = true; U.flightActive = false;
        var tt = busAC ? busAC.currentTime : 0;
        try { fs.out.gain.cancelScheduledValues(tt); fs.out.gain.setTargetAtTime(0.0001, tt, 0.7 / 4); } catch (_) {}
        setTimeout(function () { fs.teardown(); }, 800);
        return true;
      }
      var AC = ready(); if (!AC) return false;
      if (flightState && flightState.stopping) flightState.teardown();
      if (!flightState) {
        flightState = buildFlight(AC);
        flightState.out.gain.setTargetAtTime(0.9, AC.currentTime, 0.3);
        U.plays++;
      }
      var st = flightState, t = AC.currentTime;
      U.flightActive = true;
      var mult = 1 + sp * 0.5;
      var base = [55, 55, 82.41, 110];
      for (var i = 0; i < st.turb.length; i++) setT(st.turb[i].frequency, base[i] * mult, t, 0.25);
      setT(st.tlp.frequency, 380 + sp * 1500, t, 0.3);
      setT(st.wbpL.frequency, 420 + sp * 900, t, 0.3);
      setT(st.wbpR.frequency, 640 + sp * 1300, t, 0.3);
      setT(st.wg.gain, 0.12 + sp * 0.16, t, 0.3);
      setT(st.rotor.frequency, 0.9 + sp * 1.6, t, 0.3);
      setT(st.rotorAmt.gain, 0.03 + sp * 0.06, t, 0.3);
      U.loops = (humState ? 1 : 0) + 1;
      return true;
    } catch (e) { ERR('setFlightLoop', e); return false; }
  }

  // =====================================================================
  // DOORS
  // =====================================================================
  function playDoor(opening) {
    try {
      var AC = ready(); if (!AC) return false;
      var V = newVoice(AC, 'door', 2.2);
      var t = AC.currentTime + 0.01;
      if (opening) {
        // brass latch click
        noise(V, null, { t: t, dur: 0.05, filter: 'highpass', f: 3200, peak: 0.35, a: 0.001, hold: 0.004, rel: 0.04 });
        tone(V, null, { t: t, dur: 0.09, type: 'triangle', f: 2350, f1: 1700, peak: 0.16, a: 0.001, hold: 0.005, rel: 0.08 });
        tone(V, null, { t: t + 0.012, dur: 0.07, type: 'sine', f: 3700, peak: 0.06, a: 0.001, hold: 0.004, rel: 0.06, pan: 0.2 });
        // deep wooden resonance creak (slow stick-slip wobble)
        var cr = V.src(AC.createOscillator()); cr.type = 'sawtooth';
        cr.frequency.setValueAtTime(118, t + 0.06);
        cr.frequency.linearRampToValueAtTime(146, t + 0.35);
        cr.frequency.linearRampToValueAtTime(104, t + 0.75);
        var wob = V.src(AC.createOscillator()); wob.type = 'square'; wob.frequency.setValueAtTime(7.5, t + 0.06); wob.frequency.linearRampToValueAtTime(13, t + 0.7);
        var wobG = V.add(AC.createGain()); wobG.gain.value = 9;
        wob.connect(wobG); wobG.connect(cr.frequency);
        var cf = V.add(AC.createBiquadFilter()); cf.type = 'bandpass'; cf.frequency.value = 420; cf.Q.value = 4.5; // oak formant
        var cf2 = V.add(AC.createBiquadFilter()); cf2.type = 'peaking'; cf2.frequency.value = 165; cf2.Q.value = 2; cf2.gain.value = 6;
        var cg = V.add(AC.createGain()); envADSR(cg.gain, t + 0.06, 0.08, 0.16, 0.35, 0.35);
        cr.connect(cf); cf.connect(cf2); cf2.connect(cg); cg.connect(V.out);
        cr.start(t + 0.06); cr.stop(t + 0.9); wob.start(t + 0.06); wob.stop(t + 0.9);
        // wooden body resonance under the creak
        tone(V, null, { t: t + 0.08, dur: 0.6, type: 'sine', f: 82, f1: 74, peak: 0.12, a: 0.05, hold: 0.2, rel: 0.35 });
        // airy interior space reveal
        var verb = miniVerb(V, 1.4, 2.2, 0.5);
        noise(V, verb, { t: t + 0.35, dur: 1.3, filter: 'bandpass', f: 900, f1: 2400, q: 0.7, peak: 0.07, a: 0.45, hold: 0.2, rel: 0.65, pan: -0.3 });
        noise(V, verb, { t: t + 0.4, dur: 1.2, filter: 'highpass', f: 4500, q: 0.5, peak: 0.025, a: 0.5, hold: 0.1, rel: 0.6, pan: 0.35 });
      } else {
        // warm wooden swing
        noise(V, null, { t: t, dur: 0.32, filter: 'bandpass', f: 700, f1: 260, q: 1.1, peak: 0.12, a: 0.06, hold: 0.1, rel: 0.16 });
        tone(V, null, { t: t, dur: 0.3, type: 'triangle', f: 130, f1: 95, peak: 0.06, a: 0.05, hold: 0.1, rel: 0.15 });
        // solid double-thud latch seal
        var hits = [[t + 0.30, 1.0], [t + 0.43, 0.72]];
        for (var i = 0; i < hits.length; i++) {
          var ht = hits[i][0], k = hits[i][1];
          tone(V, null, { t: ht, dur: 0.28, type: 'sine', f: 95, f1: 52, peak: 0.55 * k, a: 0.002, hold: 0.02, rel: 0.25 });
          tone(V, null, { t: ht, dur: 0.16, type: 'triangle', f: 190, f1: 120, peak: 0.18 * k, a: 0.002, hold: 0.01, rel: 0.14, lp: 900 });
          noise(V, null, { t: ht, dur: 0.09, filter: 'bandpass', f: 1100, q: 1.6, peak: 0.28 * k, a: 0.001, hold: 0.005, rel: 0.08 });
        }
        // brass latch snap between the thuds
        tone(V, null, { t: t + 0.36, dur: 0.06, type: 'triangle', f: 2600, f1: 1900, peak: 0.1, a: 0.001, hold: 0.004, rel: 0.05, pan: 0.15 });
        noise(V, null, { t: t + 0.36, dur: 0.04, filter: 'highpass', f: 3800, peak: 0.18, a: 0.001, hold: 0.003, rel: 0.035 });
      }
      U.plays++;
      return true;
    } catch (e) { ERR('playDoor', e); return false; }
  }

  // =====================================================================
  // DEMATERIALISE / MATERIALISE
  // =====================================================================
  // one wheezing metallic-harmonic sweep
  function wheezeSweep(V, t, dur, up, strength, pan, verb) {
    var AC = V.AC;
    var fA = up ? 260 : 1500, fB = up ? 1500 : 300;
    // bandpass-swept noise breath (the "wheeze")
    noise(V, verb, { t: t, dur: dur, filter: 'bandpass', f: fA, f1: fB, f2: up ? 520 : 900, fMid: 0.62, q: 5.5, peak: 0.20 * strength, a: dur * 0.35, hold: dur * 0.1, rel: dur * 0.55, pan: pan });
    noise(V, null, { t: t, dur: dur, filter: 'bandpass', f: fA * 2.02, f1: fB * 2.02, f2: (up ? 520 : 900) * 2, fMid: 0.62, q: 8, peak: 0.06 * strength, a: dur * 0.35, hold: dur * 0.1, rel: dur * 0.55, pan: -pan });
    // resonant metallic formant chord: detuned saw pair -> three formant bandpasses
    var o1 = V.src(AC.createOscillator()); o1.type = 'sawtooth';
    var o2 = V.src(AC.createOscillator()); o2.type = 'sawtooth'; o2.detune.value = 11;
    var o3 = V.src(AC.createOscillator()); o3.type = 'square'; o3.detune.value = -7;
    var base = up ? 73.4 : 110;
    var tgt = up ? 110 : 73.4;
    [o1, o2, o3].forEach(function (o, ix) {
      o.frequency.setValueAtTime(base * (ix === 2 ? 1.5 : 1), t);
      o.frequency.exponentialRampToValueAtTime(tgt * (ix === 2 ? 1.5 : 1), t + dur * 0.62);
      o.frequency.exponentialRampToValueAtTime(base * (ix === 2 ? 1.5 : 1) * (up ? 1.12 : 0.94), t + dur);
    });
    var mix = V.add(AC.createGain()); mix.gain.value = 0.5;
    o1.connect(mix); o2.connect(mix); o3.connect(mix);
    var formants = [[620, 7, 1.0], [1180, 9, 0.55], [2360, 11, 0.25]];
    var fg = V.add(AC.createGain());
    envADSR(fg.gain, t, dur * 0.3, 0.16 * strength, dur * 0.2, dur * 0.5);
    for (var i = 0; i < formants.length; i++) {
      var bp = V.add(AC.createBiquadFilter()); bp.type = 'bandpass'; bp.Q.value = formants[i][1];
      bp.frequency.setValueAtTime(formants[i][0] * (up ? 0.85 : 1.15), t);
      bp.frequency.exponentialRampToValueAtTime(formants[i][0] * (up ? 1.2 : 0.8), t + dur * 0.62);
      bp.frequency.exponentialRampToValueAtTime(formants[i][0], t + dur);
      var lvl = V.add(AC.createGain()); lvl.gain.value = formants[i][2];
      mix.connect(bp); bp.connect(lvl); lvl.connect(fg);
    }
    var fgp = panTo(V, fg, pan * 0.5);
    fgp.connect(V.out); if (verb) fg.connect(verb);
    // metallic ring: comb-like short delay feedback on the formant output
    if (AC.createDelay) {
      var dl = V.add(AC.createDelay(0.05)); dl.delayTime.value = 1 / 587;
      var fb = V.add(AC.createGain()); fb.gain.value = 0.45;
      var wet = V.add(AC.createGain()); wet.gain.value = 0.35;
      fg.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(V.out);
    }
    o1.start(t); o2.start(t); o3.start(t);
    o1.stop(t + dur + 0.1); o2.stop(t + dur + 0.1); o3.stop(t + dur + 0.1);
  }

  function playDematerialize() {
    try {
      var AC = ready(); if (!AC) return false;
      var V = newVoice(AC, 'demat', 4.8);
      var t = AC.currentTime + 0.02;
      var verb = miniVerb(V, 1.8, 2.0, 0.45);
      var N = 5, period = 0.78;
      for (var i = 0; i < N; i++) {
        var ts = t + i * period;
        var strength = 0.75 + i * 0.07;
        wheezeSweep(V, ts, period * 0.98, true, strength, (i % 2 ? 0.35 : -0.35), verb);
        // deep pulsing sub-bass swell rising in pitch
        tone(V, null, { t: ts, dur: period, type: 'sine', f: 38 + i * 3, f1: 50 + i * 4, peak: 0.34, a: period * 0.4, hold: period * 0.1, rel: period * 0.5 });
      }
      var end = t + N * period;
      // evaporates into an airy shimmer tail
      noise(V, verb, { t: end - 0.4, dur: 1.0, filter: 'bandpass', f: 3000, f1: 7000, q: 1.2, peak: 0.06, a: 0.3, hold: 0.1, rel: 0.6, pan: 0.4 });
      var sh = [1318.5, 1760, 2093, 2637];
      for (var s = 0; s < sh.length; s++) tone(V, verb, { t: end - 0.35 + s * 0.06, dur: 0.9, type: 'sine', f: sh[s], peak: 0.025, a: 0.2, hold: 0.1, rel: 0.6, pan: (s % 2 ? 0.5 : -0.5) });
      U.plays++;
      return true;
    } catch (e) { ERR('playDematerialize', e); return false; }
  }

  function playMaterialize() {
    try {
      var AC = ready(); if (!AC) return false;
      var V = newVoice(AC, 'mat', 4.8);
      var t = AC.currentTime + 0.02;
      var verb = miniVerb(V, 1.8, 2.0, 0.45);
      // arrives from shimmering high air
      noise(V, verb, { t: t, dur: 0.9, filter: 'bandpass', f: 7500, f1: 2800, q: 1.3, peak: 0.07, a: 0.35, hold: 0.1, rel: 0.45, pan: -0.4 });
      var sh = [2637, 2093, 1760, 1318.5];
      for (var s = 0; s < sh.length; s++) tone(V, verb, { t: t + s * 0.07, dur: 0.8, type: 'sine', f: sh[s], peak: 0.028, a: 0.15, hold: 0.1, rel: 0.55, pan: (s % 2 ? -0.5 : 0.5) });
      var N = 4, period = 0.76, start = t + 0.45;
      for (var i = 0; i < N; i++) {
        var ts = start + i * period;
        var strength = 1.05 - i * 0.06;
        wheezeSweep(V, ts, period * 0.98, false, strength, (i % 2 ? -0.35 : 0.35), verb);
        tone(V, null, { t: ts, dur: period, type: 'sine', f: 52 - i * 3, f1: 42 - i * 2, peak: 0.34, a: period * 0.4, hold: period * 0.1, rel: period * 0.5 });
      }
      var end = start + N * period;
      // grounding sub-bass thump + warm brassy harmonic settle
      tone(V, null, { t: end - 0.05, dur: 0.7, type: 'sine', f: 70, f1: 34, peak: 0.6, a: 0.004, hold: 0.05, rel: 0.62 });
      noise(V, null, { t: end - 0.05, dur: 0.12, filter: 'lowpass', f: 300, peak: 0.2, a: 0.002, hold: 0.01, rel: 0.1 });
      var brass = getBrass(AC);
      var chord = [110, 164.81, 220, 261.63];
      for (var c = 0; c < chord.length; c++) {
        tone(V, verb, { t: end - 0.02 + c * 0.015, dur: 0.9, wave: brass, type: 'sawtooth', f: chord[c], detune: c % 2 ? 5 : -5, lp: 1800, lp1: 500, peak: 0.07, a: 0.08, hold: 0.2, rel: 0.6, pan: (c - 1.5) * 0.25 });
      }
      U.plays++;
      return true;
    } catch (e) { ERR('playMaterialize', e); return false; }
  }

  // =====================================================================
  // CONSOLE LEVER + CHIME
  // =====================================================================
  function playLeverClick() {
    try {
      var AC = ready(); if (!AC) return false;
      var V = newVoice(AC, 'lever', 0.8);
      var t = AC.currentTime + 0.005;
      // sharp mechanical brass latch snap
      noise(V, null, { t: t, dur: 0.035, filter: 'highpass', f: 4200, peak: 0.34, a: 0.0008, hold: 0.003, rel: 0.03 });
      tone(V, null, { t: t, dur: 0.07, type: 'triangle', f: 3100, f1: 2200, peak: 0.14, a: 0.0008, hold: 0.004, rel: 0.06 });
      tone(V, null, { t: t + 0.004, dur: 0.05, type: 'sine', f: 5230, peak: 0.05, a: 0.0008, hold: 0.003, rel: 0.045, pan: 0.2 });
      // weighty mahogany housing thump
      tone(V, null, { t: t + 0.018, dur: 0.22, type: 'sine', f: 140, f1: 78, peak: 0.42, a: 0.002, hold: 0.015, rel: 0.2 });
      tone(V, null, { t: t + 0.018, dur: 0.12, type: 'triangle', f: 285, f1: 210, peak: 0.14, a: 0.002, hold: 0.01, rel: 0.1, bp: 330, q: 3 });
      noise(V, null, { t: t + 0.018, dur: 0.07, filter: 'bandpass', f: 850, q: 2.2, peak: 0.2, a: 0.001, hold: 0.005, rel: 0.06 });
      // tiny spring settle
      var sp = V.src(AC.createOscillator()); sp.type = 'sine';
      sp.frequency.setValueAtTime(1750, t + 0.09);
      var vib = V.src(AC.createOscillator()); vib.frequency.value = 38;
      var vg = V.add(AC.createGain()); vg.gain.value = 120;
      vib.connect(vg); vg.connect(sp.frequency);
      var sg = V.add(AC.createGain()); envADSR(sg.gain, t + 0.09, 0.004, 0.035, 0.03, 0.22);
      sp.connect(sg); sg.connect(V.out);
      sp.start(t + 0.09); sp.stop(t + 0.36); vib.start(t + 0.09); vib.stop(t + 0.36);
      U.plays++;
      return true;
    } catch (e) { ERR('playLeverClick', e); return false; }
  }

  function playConsoleChime() {
    try {
      var AC = ready(); if (!AC) return false;
      var V = newVoice(AC, 'chime', 2.6);
      var t = AC.currentTime + 0.005;
      var verb = miniVerb(V, 1.6, 2.4, 0.4);
      // E major pentatonic / fifth crystalline bell: E5 -> B5 -> E6, soft bell partials
      var notes = [[76, 0, -0.3], [83, 0.11, 0.3], [88, 0.22, 0]];
      var partials = [[1, 1.0, 1.6], [2.0, 0.32, 1.1], [2.76, 0.18, 0.7], [5.4, 0.06, 0.35]];
      for (var n = 0; n < notes.length; n++) {
        var f = midiHz(notes[n][0]), ts = t + notes[n][1];
        for (var p = 0; p < partials.length; p++) {
          var dec = partials[p][2];
          tone(V, verb, { t: ts, dur: dec, type: 'sine', f: f * partials[p][0], peak: 0.11 * partials[p][1] * (n === 2 ? 1.1 : 1), a: 0.004, hold: 0.01, rel: dec, pan: notes[n][2] * (p + 1) * 0.5 });
        }
        // warm body
        tone(V, null, { t: ts, dur: 0.9, type: 'triangle', f: f / 2, peak: 0.03, a: 0.01, hold: 0.05, rel: 0.8, lp: 1500 });
      }
      U.plays++;
      return true;
    } catch (e) { ERR('playConsoleChime', e); return false; }
  }

  // =====================================================================
  // VORTEX THEME - original 2008-era dramatic sci-fi time-vortex cue (procedural)
  // 136 BPM, 12/8 galloping triplet bass, E minor, 16-bar loop, lookahead scheduler
  // =====================================================================
  var BPM = 136;
  var BEAT = 60 / BPM;          // quarter note
  var TRI = BEAT / 3;           // triplet eighth
  var BAR = BEAT * 4;           // 12 triplet eighths
  var LOOKAHEAD = 0.30, TICK_MS = 100;

  // harmony per bar: [bass root midi, chord tones midi]
  var PROG = [
    [40, [52, 55, 59]], [40, [52, 55, 59]], [36, [48, 52, 55]], [38, [50, 54, 57]],
    [40, [52, 55, 59]], [33, [48, 52, 57]], [35, [47, 51, 54]], [40, [52, 55, 59]],
    [40, [52, 55, 59]], [31, [50, 55, 59]], [36, [48, 52, 55]], [38, [50, 54, 57]],
    [33, [48, 52, 57]], [36, [48, 52, 55]], [35, [51, 54, 59]], [40, [52, 55, 59]]
  ];
  // lead melody: [bar, triplet index, length in triplets, midi]
  var LEAD = [
    [0, 0, 4, 76], [0, 4, 2, 74], [0, 6, 3, 76], [0, 9, 3, 79],
    [1, 0, 6, 83], [1, 6, 2, 81], [1, 8, 4, 79],
    [2, 0, 4, 79], [2, 4, 2, 76], [2, 6, 6, 72],
    [3, 0, 3, 74], [3, 3, 3, 78], [3, 6, 6, 81],
    [4, 0, 4, 83], [4, 4, 2, 81], [4, 6, 3, 79], [4, 9, 3, 76],
    [5, 0, 6, 76], [5, 6, 3, 72], [5, 9, 3, 76],
    [6, 0, 4, 78], [6, 4, 2, 75], [6, 6, 6, 78],
    [7, 0, 9, 76], [7, 9, 3, 71],
    [8, 0, 3, 76], [8, 3, 3, 79], [8, 6, 6, 83],
    [9, 0, 4, 86], [9, 4, 2, 83], [9, 6, 6, 79],
    [10, 0, 3, 79], [10, 3, 3, 84], [10, 6, 4, 88], [10, 10, 2, 86],
    [11, 0, 6, 86], [11, 6, 3, 81], [11, 9, 3, 78],
    [12, 0, 4, 81], [12, 4, 2, 79], [12, 6, 6, 76],
    [13, 0, 3, 76], [13, 3, 3, 79], [13, 6, 6, 84],
    [14, 0, 4, 83], [14, 4, 2, 81], [14, 6, 3, 78], [14, 9, 3, 75],
    [15, 0, 10, 76]
  ];
  // countermelody (strings), answering in the gaps
  var COUNTER = [
    [1, 0, 6, 64], [1, 6, 6, 67],
    [2, 0, 12, 67],
    [3, 0, 6, 66], [3, 6, 6, 69],
    [5, 0, 12, 69],
    [6, 0, 6, 71], [6, 6, 6, 66],
    [7, 6, 6, 67],
    [9, 0, 12, 71],
    [10, 0, 6, 72], [10, 6, 6, 76],
    [11, 0, 12, 74],
    [12, 0, 6, 72], [12, 6, 6, 69],
    [13, 6, 6, 72],
    [14, 0, 12, 71],
    [15, 3, 9, 71]
  ];

  var vortex = null;

  function vTrack(src, nodes) {
    var vx = vortex;
    if (!vx) return;
    vx.live.push(src);
    src.onended = function () {
      for (var i = 0; i < nodes.length; i++) { try { nodes[i].disconnect(); } catch (_) {} }
      if (vx) { var ix = vx.live.indexOf(src); if (ix >= 0) vx.live.splice(ix, 1); }
    };
  }
  function vOsc(AC, t, dur, o, dest) {
    var osc = AC.createOscillator(); U.nodesCreated++;
    if (o.wave) { try { osc.setPeriodicWave(o.wave); } catch (_) { osc.type = 'sawtooth'; } } else osc.type = o.type || 'sawtooth';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.detune) osc.detune.value = o.detune;
    var nodes = [osc];
    var head = osc;
    if (o.lp) {
      var f = AC.createBiquadFilter(); U.nodesCreated++; f.type = 'lowpass'; f.Q.value = o.q || 0.9;
      f.frequency.setValueAtTime(o.lp, t);
      if (o.lpPeak) { f.frequency.linearRampToValueAtTime(o.lpPeak, t + Math.min(0.12, dur * 0.3)); f.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp), t + dur); }
      osc.connect(f); head = f; nodes.push(f);
    }
    var gn = AC.createGain(); U.nodesCreated++;
    var a = o.a == null ? 0.01 : o.a, rel = o.rel == null ? 0.08 : o.rel;
    var sus = o.sus == null ? 0.8 : o.sus;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(o.peak, t + a);
    gn.gain.linearRampToValueAtTime(o.peak * sus, t + Math.max(a + 0.01, dur - rel));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel * 0.5);
    head.connect(gn); nodes.push(gn);
    var tail = gn;
    if (o.pan && AC.createStereoPanner) { var p = AC.createStereoPanner(); U.nodesCreated++; p.pan.value = o.pan; gn.connect(p); tail = p; nodes.push(p); }
    tail.connect(dest);
    if (o.vib) {
      var lfo = AC.createOscillator(); U.nodesCreated++; lfo.frequency.value = o.vibRate || 5.4;
      var lg = AC.createGain(); U.nodesCreated++;
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib, t + Math.min(dur, 0.28));
      lfo.connect(lg); lg.connect(osc.detune || osc.frequency); // vibrato in cents when detune exists
      lfo.start(t); lfo.stop(t + dur + rel + 0.05); nodes.push(lfo, lg);
      vTrack(lfo, [lfo, lg]);
    }
    osc.start(t); osc.stop(t + dur + rel + 0.05);
    vTrack(osc, nodes);
  }
  function vNoise(AC, t, dur, o, dest) {
    var s = AC.createBufferSource(); U.nodesCreated++; s.buffer = noiseBuffer(AC);
    var f = AC.createBiquadFilter(); U.nodesCreated++; f.type = o.filter || 'bandpass'; f.frequency.setValueAtTime(o.f, t); f.Q.value = o.q || 1;
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    var gn = AC.createGain(); U.nodesCreated++;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(o.peak, t + (o.a == null ? 0.002 : o.a));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(gn);
    var nodes = [s, f, gn], tail = gn;
    if (o.pan && AC.createStereoPanner) { var p = AC.createStereoPanner(); U.nodesCreated++; p.pan.value = o.pan; gn.connect(p); tail = p; nodes.push(p); }
    tail.connect(dest);
    s.start(t, Math.random() * 1.2); s.stop(t + dur + 0.02);
    vTrack(s, nodes);
  }

  function scheduleBar(AC, vx, bar, t0) {
    var P = PROG[bar], root = P[0], chord = P[1];
    var brass = vx.brass, reed = vx.reed;
    // 1) galloping triplet bass: pattern per triplet: root, root, octave / root, fifth, octave accents
    var pat = [0, 0, 12, 0, 7, 12, 0, 0, 12, 0, 7, 10];
    if (bar % 4 === 3) pat = [0, 0, 12, 0, 7, 12, 0, 3, 12, 5, 7, 10];
    for (var i = 0; i < 12; i++) {
      var tb = t0 + i * TRI;
      var accent = (i % 3 === 0) ? 1.0 : (i % 3 === 2 ? 0.82 : 0.7);
      var f = midiHz(root + pat[i] - 12);
      vOsc(AC, tb, TRI * 0.82, { wave: reed, type: 'sawtooth', f: f, lp: 260, lpPeak: 900, q: 3.5, peak: 0.20 * accent, a: 0.006, sus: 0.55, rel: 0.04 }, vx.bassBus);
      vOsc(AC, tb, TRI * 0.8, { type: 'sine', f: f / 2 < 30 ? f : f / 2, peak: 0.16 * accent, a: 0.005, sus: 0.6, rel: 0.04 }, vx.bassBus);
    }
    // 2) lead brass with vibrato
    for (var L = 0; L < LEAD.length; L++) {
      var n = LEAD[L]; if (n[0] !== bar) continue;
      var tl = t0 + n[1] * TRI, dl = n[2] * TRI * 0.95, fl = midiHz(n[3]);
      vOsc(AC, tl, dl, { wave: brass, type: 'sawtooth', f: fl, detune: -6, lp: 1400, lpPeak: 3600, peak: 0.075, a: 0.035, sus: 0.85, rel: 0.12, vib: dl > 0.3 ? 14 : 0, vibRate: 5.6, pan: -0.12 }, vx.leadBus);
      vOsc(AC, tl, dl, { wave: brass, type: 'sawtooth', f: fl, detune: 7, lp: 1300, lpPeak: 3200, peak: 0.06, a: 0.04, sus: 0.85, rel: 0.12, vib: dl > 0.3 ? 12 : 0, vibRate: 5.3, pan: 0.18 }, vx.leadBus);
      vOsc(AC, tl, dl, { type: 'triangle', f: fl, lp: 2500, peak: 0.03, a: 0.03, sus: 0.8, rel: 0.1 }, vx.leadBus);
    }
    // countermelody strings
    for (var C = 0; C < COUNTER.length; C++) {
      var c = COUNTER[C]; if (c[0] !== bar) continue;
      var tc = t0 + c[1] * TRI, dc = c[2] * TRI * 0.95, fc = midiHz(c[3]);
      vOsc(AC, tc, dc, { type: 'sawtooth', f: fc, detune: -8, lp: 1800, peak: 0.035, a: 0.12, sus: 0.9, rel: 0.2, vib: 8, vibRate: 5.0, pan: 0.45 }, vx.leadBus);
      vOsc(AC, tc, dc, { type: 'sawtooth', f: fc, detune: 8, lp: 1800, peak: 0.035, a: 0.12, sus: 0.9, rel: 0.2, vib: 8, vibRate: 4.8, pan: -0.45 }, vx.leadBus);
    }
    // 4) cosmic pad: chord tones, wide stereo, filter sweep per bar
    for (var k = 0; k < chord.length; k++) {
      var fp = midiHz(chord[k] + 12);
      vOsc(AC, t0, BAR * 0.98, { type: 'sawtooth', f: fp, detune: -9, lp: 500 + (bar % 4) * 250, lpPeak: 1500 + (bar % 4) * 300, q: 1.4, peak: 0.028, a: BAR * 0.25, sus: 0.9, rel: 0.3, pan: -0.7 + k * 0.2 }, vx.padBus);
      vOsc(AC, t0, BAR * 0.98, { type: 'sawtooth', f: fp, detune: 9, lp: 500 + (bar % 4) * 250, lpPeak: 1500 + (bar % 4) * 300, q: 1.4, peak: 0.028, a: BAR * 0.25, sus: 0.9, rel: 0.3, pan: 0.7 - k * 0.2 }, vx.padBus);
    }
    // 3) timpani & cinematic percussion
    var timp = [0]; if (bar % 2 === 1) timp.push(6); if (bar % 4 === 3) timp = [0, 6, 9, 10, 11];
    for (var ti = 0; ti < timp.length; ti++) {
      var tt = t0 + timp[ti] * TRI;
      var ft = midiHz(root - 12);
      var o = AC.createOscillator(); U.nodesCreated++; o.type = 'sine';
      o.frequency.setValueAtTime(ft * 1.35, tt); o.frequency.exponentialRampToValueAtTime(ft, tt + 0.09);
      var og = AC.createGain(); U.nodesCreated++;
      og.gain.setValueAtTime(0.0001, tt); og.gain.linearRampToValueAtTime(0.42, tt + 0.006); og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.6);
      o.connect(og); og.connect(vx.drumBus); o.start(tt); o.stop(tt + 0.65);
      vTrack(o, [o, og]);
      vNoise(AC, tt, 0.08, { filter: 'lowpass', f: 400, peak: 0.12 }, vx.drumBus);
    }
    // metallic snare / tick propulsion on triplet subdivisions
    for (var s = 0; s < 12; s++) {
      var ts = t0 + s * TRI;
      if (s % 3 === 1 || s % 3 === 2) {
        vNoise(AC, ts, 0.07, { filter: 'bandpass', f: 2600, q: 1.4, peak: s % 3 === 2 ? 0.07 : 0.05, pan: s % 2 ? 0.3 : -0.3 }, vx.drumBus);
      }
      if (s === 3 || s === 9) {
        vNoise(AC, ts, 0.16, { filter: 'bandpass', f: 1900, q: 0.9, peak: 0.16 }, vx.drumBus);
        vOsc(AC, ts, 0.1, { type: 'triangle', f: 210, f1: 0, lp: 1200, peak: 0.08, a: 0.002, rel: 0.08 }, vx.drumBus);
      }
      if (s % 2 === 0) vNoise(AC, ts, 0.03, { filter: 'highpass', f: 7000, peak: 0.025, pan: s % 4 ? 0.5 : -0.5 }, vx.drumBus);
    }
    // shimmer transitions at phrase ends (bars 3,7,11) and big swell into loop restart (15)
    if (bar % 4 === 3) {
      var big = bar === 15;
      vNoise(AC, t0 + BAR * 0.5, BAR * 0.5 + (big ? 0.4 : 0), { filter: 'bandpass', f: 1200, f1: big ? 8000 : 5000, q: 1.5, peak: big ? 0.07 : 0.045, a: BAR * 0.45, pan: 0.4 }, vx.padBus);
      vNoise(AC, t0 + BAR * 0.5, BAR * 0.5, { filter: 'bandpass', f: 1600, f1: 6000, q: 1.5, peak: big ? 0.06 : 0.04, a: BAR * 0.45, pan: -0.4 }, vx.padBus);
      if (big) { // crash
        vNoise(AC, t0 + BAR, 1.4, { filter: 'highpass', f: 4500, peak: 0.09, a: 0.003 }, vx.drumBus);
      }
    }
    vx.barsScheduled++;
  }

  function vortexTick() {
    var vx = vortex;
    if (!vx || vx.stopping) return;
    try {
      var AC = vx.AC, now = AC.currentTime;
      if (vx.nextTime < now - 0.05) vx.nextTime = now + 0.05; // recover from background throttling
      var guard = 0;
      while (vx.nextTime < now + LOOKAHEAD && guard++ < 4) {
        scheduleBar(AC, vx, vx.bar, vx.nextTime);
        vx.nextTime += BAR;
        vx.bar = (vx.bar + 1) % 16;
      }
      U.vortexLive = vx.live.length;
    } catch (e) { ERR('vortexTick', e); }
  }

  function startVortexTheme() {
    try {
      if (vortex && !vortex.stopping) return true; // idempotent
      var AC = ready(true); if (!AC) return false;
      if (vortex && vortex.stopping) vortex.teardown();
      var t = AC.currentTime;
      var out = AC.createGain(); U.nodesCreated++; out.gain.setValueAtTime(0.0001, t); out.connect(musicBus);
      var mkBus = function (lvl) { var b = AC.createGain(); U.nodesCreated++; b.gain.value = lvl; b.connect(out); return b; };
      var vx = {
        AC: AC, out: out, stopping: false, live: [], bar: 0, nextTime: t + 0.08, timer: 0, barsScheduled: 0,
        bassBus: mkBus(1.0), leadBus: mkBus(1.0), padBus: mkBus(1.0), drumBus: mkBus(0.9),
        brass: getBrass(AC), reed: getReed(AC)
      };
      // gentle glue on the theme
      vx.nodes = [out, vx.bassBus, vx.leadBus, vx.padBus, vx.drumBus];
      vx.teardown = function () {
        if (vx.timer) { clearInterval(vx.timer); vx.timer = 0; }
        for (var i = 0; i < vx.live.length; i++) { try { vx.live[i].onended = null; vx.live[i].stop(); } catch (_) {} try { vx.live[i].disconnect(); } catch (_) {} }
        vx.live.length = 0;
        for (var j = 0; j < vx.nodes.length; j++) { try { vx.nodes[j].disconnect(); } catch (_) {} }
        if (vortex === vx) { vortex = null; U.vortexActive = false; }
        U.vortexLive = 0;
      };
      vortex = vx;
      out.gain.setTargetAtTime(0.85, t, 1.0 / 3); // smooth ~1.0 s fade-in
      vortexTick();
      vx.timer = setInterval(vortexTick, TICK_MS);
      U.vortexActive = true; U.plays++;
      return true;
    } catch (e) { ERR('startVortexTheme', e); return false; }
  }
  function stopVortexTheme() {
    try {
      if (!vortex) return true;
      var vx = vortex;
      if (vx.stopping) return true;
      vx.stopping = true;
      U.vortexActive = false;
      if (vx.timer) { clearInterval(vx.timer); vx.timer = 0; } // scheduler stops immediately
      var t = vx.AC.currentTime;
      try { vx.out.gain.cancelScheduledValues(t); vx.out.gain.setTargetAtTime(0.0001, t, 0.8 / 4); } catch (_) {}
      setTimeout(function () { vx.teardown(); }, 900);
      return true;
    } catch (e) { ERR('stopVortexTheme', e); return false; }
  }

  function stats() {
    return {
      on: U.on, off: U.off, err: U.err, humActive: U.humActive, flightActive: U.flightActive, vortexActive: U.vortexActive,
      plays: U.plays, activeVoices: U.activeVoices, loops: U.loops, nodesCreated: U.nodesCreated, dropped: U.dropped,
      ctxSource: U.ctxSource, routedTo: U.routedTo, sfxLevel: U.sfxLevel, musicLevel: U.musicLevel,
      vortexLive: vortex ? vortex.live.length : 0, vortexTimer: vortex ? !!vortex.timer : false,
      humNodes: !!humState, flightNodes: !!flightState, levelWatch: !!levelTimer
    };
  }

  var api = {
    startInteriorHum: startInteriorHum, stopInteriorHum: stopInteriorHum, playDoor: playDoor,
    playDematerialize: playDematerialize, playMaterialize: playMaterialize, setFlightLoop: setFlightLoop,
    playLeverClick: playLeverClick, playConsoleChime: playConsoleChime,
    startVortexTheme: startVortexTheme, stopVortexTheme: stopVortexTheme, stats: stats
  };
  for (var key in api) U[key] = api[key];
  U.stopAll = function () { stopInteriorHum(); setFlightLoop(false, 0); stopVortexTheme(); return true; };
})();
