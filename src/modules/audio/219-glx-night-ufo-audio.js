
/* GLX night-ufo-audio: 100% original procedural WebAudio invasion theme & battle SFX
   for Glencraft night-only hostile UFO + alien battle drones.
   Strictly additive, zero external fetches, zero rAF, zero per-frame work, voice cap <= 12. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__nightUfoAudio) return;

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
        if (k.toLowerCase() === 'nonightufoaudio') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nonightufoaudio') === '1'); } catch (_) { return false; }
  }
  function noop() { return false; }
  if (queryOff() || WIN.__noNightUfoAudio || storeOff()) {
    WIN.__nightUfoAudio = {
      on: 0, off: 1, err: null, themeActive: false, plays: 0,
      startTheme: noop, stopTheme: noop,
      playArrive: noop, playBeam: noop, playDepart: noop,
      playDroneFire: noop, playDroneDefeat: noop, stopAll: noop
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__nightUfoAudio = {
    on: 1, off: 0, err: null, themeActive: false, plays: 0,
    live: 0, peakLive: 0, cap: CAP, dropped: 0, nodesCreated: 0,
    stepsScheduled: 0, routedTo: null, ctxSource: null,
    musicLevel: null, sfxLevel: null, ver: 348
  };

  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, a, b) { v = +v; if (!isFinite(v)) v = a; return v < a ? a : v > b ? b : v; }
  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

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
  function envAD(p, t, a, hold, rel, peak) {
    peak = Math.max(0.0003, peak);
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(peak, t + Math.max(0.002, a));
    if (hold > 0) p.setValueAtTime(peak, t + a + hold);
    p.exponentialRampToValueAtTime(0.0001, t + a + hold + Math.max(0.008, rel));
  }

  // ---------------- levels & mute ----------------
  function SET_() { var s = g('SET'); return (s && typeof s === 'object') ? s : null; }
  function isMuted() {
    var S = SET_();
    try {
      if (S && (S.muted === true || S.muted === 1 || S.mute === true || S.mute === 1)) return true;
      if (WIN.__muted) return true;
      var m = g('master');
      if (m && m.gain && m.gain.value === 0) return true;
    } catch (_) {}
    return false;
  }
  function calcSfxLevel() {
    if (isMuted()) return 0;
    var S = SET_(), v = 0.85;
    if (S) {
      if (typeof S.sfx === 'number') v = clamp(S.sfx, 0, 1);
      if (typeof S.master === 'number') v *= clamp(S.master, 0, 1);
    }
    if (busSfxToMaster && S && typeof S.master !== 'number') {
      return (typeof S.sfx === 'number' && S.sfx <= 0) ? 0 : 1;
    }
    return clamp(v, 0, 1);
  }
  function calcMusicLevel() {
    if (isMuted()) return 0;
    var S = SET_(), v = 0.65;
    if (S) {
      if (typeof S.music === 'number') v = clamp(S.music, 0, 1);
      else if (typeof S.sfx === 'number') v = clamp(S.sfx, 0, 1);
      if (typeof S.master === 'number') v *= clamp(S.master, 0, 1);
    }
    return clamp(v, 0, 1);
  }

  // ---------------- AudioContext management ----------------
  var ownAC = null, unlockArmed = false;
  function armUnlock() {
    if (unlockArmed) return;
    unlockArmed = true;
    var evs = ['pointerdown', 'touchstart', 'mousedown', 'keydown'];
    var fn = function () {
      try {
        var c = ctx(false);
        if (c && c.state === 'suspended' && typeof c.resume === 'function') c.resume();
      } catch (_) {}
    };
    for (var i = 0; i < evs.length; i++) {
      try { WIN.addEventListener(evs[i], fn, { passive: true, capture: true }); } catch (_) {}
    }
  }
  function ctx(create) {
    var AC = g('AC');
    if (AC && AC.createGain) U.ctxSource = 'game';
    if (!AC) {
      try {
        var ia = g('initAudio');
        if (typeof ia === 'function') { ia(); AC = g('AC'); if (AC) U.ctxSource = 'initAudio'; }
      } catch (_) {}
    }
    if (!AC) AC = WIN.audioCtx || WIN.AudioCtx || null;
    if (!AC && create !== false) {
      if (!ownAC) {
        try {
          var C = WIN.AudioContext || WIN.webkitAudioContext;
          if (C) { ownAC = new C(); U.ctxSource = 'own'; }
        } catch (_) {}
      }
      AC = ownAC;
    }
    if (AC) {
      try {
        if (AC.state === 'suspended' && typeof AC.resume === 'function') {
          var p = AC.resume();
          if (p && p.catch) p.catch(function () {});
        }
      } catch (_) {}
      if (AC.state === 'suspended') armUnlock();
    }
    return AC || null;
  }

  function mk(AC, kind) {
    var n = AC[kind]();
    U.nodesCreated++;
    return n;
  }

  // ---------------- shared cached waveforms & noise buffer ----------------
  var resAC = null, noiseBuf = null, brassWave = null, stringWave = null, choirWave = null;
  function getNoise(AC) {
    if (noiseBuf && resAC === AC) return noiseBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 41927;
    for (var i = 0; i < len; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = (s / 2147483648) - 1;
    }
    noiseBuf = b; resAC = AC;
    return b;
  }
  function getWave(AC, kind) {
    if (resAC !== AC) { brassWave = stringWave = choirWave = null; }
    if (!AC.createPeriodicWave) return null;
    try {
      if (kind === 'brass') {
        if (!brassWave) {
          var n = 28, re = new Float32Array(n), im = new Float32Array(n);
          for (var h = 1; h < n; h++) {
            var roll = 1 / Math.pow(h, 0.92);
            var oddBoost = (h % 2 === 1) ? 1.15 : 0.88;
            im[h] = roll * oddBoost * (h < 10 ? 1 : 0.65);
          }
          brassWave = AC.createPeriodicWave(re, im);
        }
        return brassWave;
      }
      if (kind === 'string') {
        if (!stringWave) {
          var m = 24, r2 = new Float32Array(m), i2 = new Float32Array(m);
          for (var k = 1; k < m; k++) i2[k] = (1 / Math.pow(k, 1.18)) * (k % 3 === 0 ? 0.72 : 1.0);
          stringWave = AC.createPeriodicWave(r2, i2);
        }
        return stringWave;
      }
      if (kind === 'choir') {
        if (!choirWave) {
          var c = 18, r3 = new Float32Array(c), i3 = new Float32Array(c);
          for (var j = 1; j < c; j++) i3[j] = (1 / Math.pow(j, 1.45)) * (j <= 5 ? 1.1 : 0.55);
          choirWave = AC.createPeriodicWave(r3, i3);
        }
        return choirWave;
      }
    } catch (_) { return null; }
    return null;
  }

  // ---------------- protected output buses ----------------
  // Chain: busIn -> 32 Hz highpass -> soft compressor -> tanh soft ceiling -> destination/master
  var busAC = null, sfxBus = null, musicBus = null, busSfxToMaster = false;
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
      var n = 512, curve = new Float32Array(n), k = 1.5, norm = Math.tanh(k);
      for (var i = 0; i < n; i++) {
        var x = (i / (n - 1)) * 2 - 1;
        curve[i] = Math.tanh(k * x) / norm;
      }
      ws.curve = curve; ws.oversample = '2x';
      tail.connect(ws); tail = ws;
    }
    var ceil = mk(AC, 'createGain');
    ceil.gain.value = 0.9;
    tail.connect(ceil);
    return ceil;
  }

  function ensureBuses(AC) {
    if (busAC === AC && sfxBus && musicBus) return true;
    try {
      var sIn = mk(AC, 'createGain'); sIn.gain.value = 0;
      var mIn = mk(AC, 'createGain'); mIn.gain.value = 0;
      var sOut = safetyChain(AC, sIn);
      var mOut = safetyChain(AC, mIn);
      var master = g('master');
      busSfxToMaster = false;
      if (master && typeof master.connect === 'function' && (!master.context || master.context === AC)) {
        try { sOut.connect(master); busSfxToMaster = true; } catch (_) {}
      }
      if (!busSfxToMaster) sOut.connect(AC.destination);
      mOut.connect(AC.destination);
      U.routedTo = busSfxToMaster ? 'master' : 'destination';
      sfxBus = sIn; musicBus = mIn; busAC = AC;
      syncLevels(true);
      return true;
    } catch (e) { ERR('bus', e); return false; }
  }

  function syncLevels(immediate) {
    if (!busAC || !sfxBus || !musicBus) return;
    var t = busAC.currentTime || 0;
    var sv = calcSfxLevel();
    var mv = calcMusicLevel();
    U.sfxLevel = sv;
    U.musicLevel = mv;
    if (immediate) {
      try { sfxBus.gain.setValueAtTime(sv, t); } catch (_) { sfxBus.gain.value = sv; }
      try { musicBus.gain.setValueAtTime(mv, t); } catch (_) { musicBus.gain.value = mv; }
    } else {
      setT(sfxBus.gain, sv, t, 0.04);
      setT(musicBus.gain, mv, t, 0.06);
    }
  }

  // ---------------- SFX voice pool (strict cap <= 12) ----------------
  var live = [];
  function releaseVoice(v, idx) {
    if (!v || v.done) return;
    v.done = true;
    if (idx === undefined) idx = live.indexOf(v);
    if (idx >= 0) live.splice(idx, 1);
    for (var i = 0; i < v.srcs.length; i++) {
      try { v.srcs[i].stop(); } catch (_) {}
      try { v.srcs[i].disconnect(); } catch (_) {}
    }
    try { if (v.out) v.out.disconnect(); } catch (_) {}
    try { if (v.pan) v.pan.disconnect(); } catch (_) {}
    U.live = live.length;
  }
  function pruneVoices(now) {
    for (var i = live.length - 1; i >= 0; i--) {
      if (live[i].end <= now) releaseVoice(live[i], i);
    }
  }

  function openVoice(AC, opts, priority) {
    var now = AC.currentTime || 0;
    pruneVoices(now);
    if (live.length >= CAP) {
      if (priority) {
        releaseVoice(live[0], 0);
      } else {
        U.dropped++;
        return null;
      }
    }
    var vol = opts && typeof opts.vol === 'number' ? clamp(opts.vol, 0, 1.5) : 1;
    var panVal = opts && typeof opts.pan === 'number' ? clamp(opts.pan, -1, 1) : 0;
    var out = mk(AC, 'createGain');
    out.gain.value = vol;
    var pan = null;
    if (AC.createStereoPanner) {
      try {
        pan = mk(AC, 'createStereoPanner');
        pan.pan.value = panVal;
        out.connect(pan);
        pan.connect(sfxBus);
      } catch (_) { pan = null; }
    }
    if (!pan) out.connect(sfxBus);
    var v = { out: out, pan: pan, srcs: [], end: now + 0.1, done: false };
    live.push(v);
    U.live = live.length;
    if (U.live > U.peakLive) U.peakLive = U.live;
    return v;
  }

  function trackSrc(v, src, stopAt) {
    v.srcs.push(src);
    try { src.stop(stopAt); } catch (_) {}
    if (stopAt > v.end) v.end = stopAt;
  }

  function mkFilter(AC, type, freq, q) {
    var f = mk(AC, 'createBiquadFilter');
    f.type = type;
    f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    return f;
  }

  // ---------------- 5 ALIEN UFO & BATTLE DRONE SFX ----------------
  function playArrive(opts) {
    try {
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(false);
      if (calcSfxLevel() <= 0) return false;
      var v = openVoice(AC, opts, true);
      if (!v) return false;
      var t = AC.currentTime || 0;

      // 1) Deep hovering sub-engine warp-in with slow saucer wobble
      var sub = mk(AC, 'createOscillator');
      sub.type = 'sine';
      sub.frequency.setValueAtTime(36, t);
      sub.frequency.exponentialRampToValueAtTime(66, t + 0.9);
      sub.frequency.exponentialRampToValueAtTime(52, t + 2.2);
      var subWob = mk(AC, 'createOscillator');
      var subWobG = mk(AC, 'createGain');
      subWob.frequency.setValueAtTime(3.2, t);
      subWob.frequency.linearRampToValueAtTime(6.8, t + 1.8);
      subWobG.gain.value = 5.5;
      subWob.connect(subWobG); subWobG.connect(sub.frequency);
      var subG = mk(AC, 'createGain');
      envAD(subG.gain, t, 0.35, 0.85, 1.05, 0.42);
      sub.connect(subG); subG.connect(v.out);
      sub.start(t); subWob.start(t);
      trackSrc(v, sub, t + 2.35); trackSrc(v, subWob, t + 2.35);

      // 2) Eerie modulated metallic saucer shimmer (AM ring pair + resonant sweep)
      var car = mk(AC, 'createOscillator');
      car.type = 'triangle';
      car.frequency.setValueAtTime(240, t);
      car.frequency.exponentialRampToValueAtTime(410, t + 1.1);
      car.frequency.exponentialRampToValueAtTime(310, t + 2.1);
      var mod = mk(AC, 'createOscillator');
      mod.type = 'sine';
      mod.frequency.setValueAtTime(47, t);
      mod.frequency.linearRampToValueAtTime(83, t + 1.6);
      var am = mk(AC, 'createGain'); am.gain.value = 0.0;
      var modG = mk(AC, 'createGain'); modG.gain.value = 0.24;
      mod.connect(modG); modG.connect(am.gain);
      var bp = mkFilter(AC, 'bandpass', 520, 4.2);
      bp.frequency.setValueAtTime(420, t);
      bp.frequency.exponentialRampToValueAtTime(1650, t + 1.0);
      bp.frequency.exponentialRampToValueAtTime(680, t + 2.1);
      var shimG = mk(AC, 'createGain');
      envAD(shimG.gain, t + 0.08, 0.45, 0.6, 1.0, 0.34);
      car.connect(am); am.connect(bp); bp.connect(shimG); shimG.connect(v.out);
      car.start(t); mod.start(t);
      trackSrc(v, car, t + 2.25); trackSrc(v, mod, t + 2.25);

      // 3) Ominous dark brass cluster swell (D2, A2, Eb3 Phrygian tension)
      var freqs = [midiHz(38), midiHz(45), midiHz(51)];
      var bw = getWave(AC, 'brass');
      var brFilt = mkFilter(AC, 'lowpass', 320, 2.2);
      brFilt.frequency.setValueAtTime(280, t);
      brFilt.frequency.exponentialRampToValueAtTime(1800, t + 1.2);
      brFilt.frequency.exponentialRampToValueAtTime(520, t + 2.2);
      var brG = mk(AC, 'createGain');
      envAD(brG.gain, t + 0.12, 0.65, 0.45, 1.05, 0.24);
      brFilt.connect(brG); brG.connect(v.out);
      for (var i = 0; i < freqs.length; i++) {
        var o = mk(AC, 'createOscillator');
        if (bw) { try { o.setPeriodicWave(bw); } catch (_) { o.type = 'sawtooth'; } }
        else o.type = 'sawtooth';
        o.frequency.setValueAtTime(freqs[i], t + 0.12);
        o.connect(brFilt);
        o.start(t + 0.12);
        trackSrc(v, o, t + 2.35);
      }

      U.plays++;
      return true;
    } catch (e) { ERR('arrive', e); return false; }
  }

  function playBeam(opts) {
    try {
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(false);
      if (calcSfxLevel() <= 0) return false;
      var v = openVoice(AC, opts, true);
      if (!v) return false;
      var t = AC.currentTime || 0;

      // 1) Sweeping resonant harmonic plasma beam
      var osc = mk(AC, 'createOscillator');
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(185, t + 0.55);
      osc.frequency.exponentialRampToValueAtTime(235, t + 1.35);
      var lpf = mkFilter(AC, 'bandpass', 1400, 5.5);
      lpf.frequency.setValueAtTime(1550, t);
      lpf.frequency.exponentialRampToValueAtTime(340, t + 0.65);
      lpf.frequency.exponentialRampToValueAtTime(920, t + 1.35);
      var g1 = mk(AC, 'createGain');
      envAD(g1.gain, t, 0.08, 0.65, 0.65, 0.30);
      osc.connect(lpf); lpf.connect(g1); g1.connect(v.out);
      osc.start(t); trackSrc(v, osc, t + 1.45);

      // 2) Warbling alien tractor ring-mod pulse
      var c2 = mk(AC, 'createOscillator');
      c2.type = 'sine';
      c2.frequency.setValueAtTime(440, t);
      c2.frequency.exponentialRampToValueAtTime(295, t + 1.3);
      var m2 = mk(AC, 'createOscillator');
      m2.type = 'sine';
      m2.frequency.setValueAtTime(19, t);
      m2.frequency.linearRampToValueAtTime(8.5, t + 1.3);
      var m2G = mk(AC, 'createGain'); m2G.gain.value = 55;
      m2.connect(m2G); m2G.connect(c2.frequency);
      var g2 = mk(AC, 'createGain');
      envAD(g2.gain, t + 0.03, 0.12, 0.6, 0.62, 0.25);
      c2.connect(g2); g2.connect(v.out);
      c2.start(t + 0.03); m2.start(t + 0.03);
      trackSrc(v, c2, t + 1.45); trackSrc(v, m2, t + 1.45);

      // 3) Grounding sub hum
      var sub = mk(AC, 'createOscillator');
      sub.type = 'sine';
      sub.frequency.setValueAtTime(58, t);
      sub.frequency.exponentialRampToValueAtTime(46, t + 1.3);
      var sg = mk(AC, 'createGain');
      envAD(sg.gain, t, 0.09, 0.65, 0.6, 0.34);
      sub.connect(sg); sg.connect(v.out);
      sub.start(t); trackSrc(v, sub, t + 1.42);

      U.plays++;
      return true;
    } catch (e) { ERR('beam', e); return false; }
  }

  function playDepart(opts) {
    try {
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(false);
      if (calcSfxLevel() <= 0) return false;
      var v = openVoice(AC, opts, true);
      if (!v) return false;
      var t = AC.currentTime || 0;

      // 1) Ascending Doppler saucer spin-up
      var eng = mk(AC, 'createOscillator');
      eng.type = 'triangle';
      eng.frequency.setValueAtTime(54, t);
      eng.frequency.exponentialRampToValueAtTime(240, t + 1.35);
      var wob = mk(AC, 'createOscillator');
      wob.frequency.setValueAtTime(4.5, t);
      wob.frequency.exponentialRampToValueAtTime(24, t + 1.35);
      var wobG = mk(AC, 'createGain'); wobG.gain.value = 18;
      wob.connect(wobG); wobG.connect(eng.frequency);
      var eg = mk(AC, 'createGain');
      envAD(eg.gain, t, 0.14, 0.55, 0.85, 0.36);
      eng.connect(eg); eg.connect(v.out);
      eng.start(t); wob.start(t);
      trackSrc(v, eng, t + 1.6); trackSrc(v, wob, t + 1.6);

      // 2) Vanishing high cosmic shimmer + filtered air rush
      var hi = mk(AC, 'createOscillator');
      hi.type = 'sine';
      hi.frequency.setValueAtTime(780, t + 0.1);
      hi.frequency.exponentialRampToValueAtTime(3400, t + 1.5);
      var hg = mk(AC, 'createGain');
      envAD(hg.gain, t + 0.1, 0.25, 0.3, 0.9, 0.16);
      hi.connect(hg); hg.connect(v.out);
      hi.start(t + 0.1); trackSrc(v, hi, t + 1.6);

      var nz = mk(AC, 'createBufferSource');
      nz.buffer = getNoise(AC); nz.loop = true;
      var nf = mkFilter(AC, 'bandpass', 600, 3.0);
      nf.frequency.setValueAtTime(520, t);
      nf.frequency.exponentialRampToValueAtTime(4200, t + 1.45);
      var ng = mk(AC, 'createGain');
      envAD(ng.gain, t, 0.2, 0.35, 0.95, 0.18);
      nz.connect(nf); nf.connect(ng); ng.connect(v.out);
      nz.start(t); trackSrc(v, nz, t + 1.58);

      U.plays++;
      return true;
    } catch (e) { ERR('depart', e); return false; }
  }

  function playDroneFire(opts) {
    try {
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(false);
      if (calcSfxLevel() <= 0) return false;
      var v = openVoice(AC, opts, false);
      if (!v) return false;
      var t = AC.currentTime || 0;

      // 1) Sharp laser-plasma zap
      var zap = mk(AC, 'createOscillator');
      zap.type = 'sawtooth';
      zap.frequency.setValueAtTime(2450, t);
      zap.frequency.exponentialRampToValueAtTime(215, t + 0.12);
      var zf = mkFilter(AC, 'bandpass', 1500, 2.4);
      zf.frequency.setValueAtTime(2600, t);
      zf.frequency.exponentialRampToValueAtTime(480, t + 0.13);
      var zg = mk(AC, 'createGain');
      envAD(zg.gain, t, 0.003, 0.015, 0.12, 0.34);
      zap.connect(zf); zf.connect(zg); zg.connect(v.out);
      zap.start(t); trackSrc(v, zap, t + 0.16);

      // 2) Ring-modulated metallic alien bark
      var bark = mk(AC, 'createOscillator');
      bark.type = 'square';
      bark.frequency.setValueAtTime(540, t);
      bark.frequency.exponentialRampToValueAtTime(320, t + 0.14);
      var bMod = mk(AC, 'createOscillator');
      bMod.type = 'sine';
      bMod.frequency.setValueAtTime(113, t);
      var bModG = mk(AC, 'createGain'); bModG.gain.value = 180;
      bMod.connect(bModG); bModG.connect(bark.frequency);
      var bf = mkFilter(AC, 'bandpass', 960, 3.6);
      var bg = mk(AC, 'createGain');
      envAD(bg.gain, t, 0.004, 0.02, 0.13, 0.24);
      bark.connect(bf); bf.connect(bg); bg.connect(v.out);
      bark.start(t); bMod.start(t);
      trackSrc(v, bark, t + 0.18); trackSrc(v, bMod, t + 0.18);

      // 3) Quick punchy sub kick
      var sub = mk(AC, 'createOscillator');
      sub.type = 'sine';
      sub.frequency.setValueAtTime(132, t);
      sub.frequency.exponentialRampToValueAtTime(42, t + 0.07);
      var sg = mk(AC, 'createGain');
      envAD(sg.gain, t, 0.002, 0.01, 0.075, 0.32);
      sub.connect(sg); sg.connect(v.out);
      sub.start(t); trackSrc(v, sub, t + 0.10);

      U.plays++;
      return true;
    } catch (e) { ERR('droneFire', e); return false; }
  }

  function playDroneDefeat(opts) {
    try {
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(false);
      if (calcSfxLevel() <= 0) return false;
      var v = openVoice(AC, opts, false);
      if (!v) return false;
      var t = AC.currentTime || 0;

      // 1) Descending power-down metallic whine with flutter
      var whine = mk(AC, 'createOscillator');
      whine.type = 'sawtooth';
      whine.frequency.setValueAtTime(880, t);
      whine.frequency.exponentialRampToValueAtTime(112, t + 0.65);
      var fl = mk(AC, 'createOscillator');
      fl.frequency.value = 31;
      var flG = mk(AC, 'createGain'); flG.gain.value = 42;
      fl.connect(flG); flG.connect(whine.frequency);
      var wf = mkFilter(AC, 'bandpass', 720, 3.2);
      wf.frequency.setValueAtTime(1200, t);
      wf.frequency.exponentialRampToValueAtTime(240, t + 0.65);
      var wg = mk(AC, 'createGain');
      envAD(wg.gain, t, 0.006, 0.08, 0.58, 0.28);
      whine.connect(wf); wf.connect(wg); wg.connect(v.out);
      whine.start(t); fl.start(t);
      trackSrc(v, whine, t + 0.72); trackSrc(v, fl, t + 0.72);

      // 2) Staggered electrical arc crackle bursts
      var offsets = [0.02, 0.11, 0.23];
      for (var i = 0; i < offsets.length; i++) {
        var at = t + offsets[i];
        var arc = mk(AC, 'createBufferSource');
        arc.buffer = getNoise(AC); arc.loop = true;
        var af = mkFilter(AC, 'bandpass', 2400 + i * 650, 5.0);
        var ag = mk(AC, 'createGain');
        envAD(ag.gain, at, 0.003, 0.015, 0.085, 0.24 - i * 0.04);
        arc.connect(af); af.connect(ag); ag.connect(v.out);
        arc.start(at); trackSrc(v, arc, at + 0.12);
      }

      // 3) Deep resonant destruction boom
      var boom = mk(AC, 'createOscillator');
      boom.type = 'sine';
      boom.frequency.setValueAtTime(98, t);
      boom.frequency.exponentialRampToValueAtTime(30, t + 0.45);
      var bg = mk(AC, 'createGain');
      envAD(bg.gain, t, 0.004, 0.04, 0.48, 0.44);
      boom.connect(bg); bg.connect(v.out);
      boom.start(t); trackSrc(v, boom, t + 0.56);

      var tail = mk(AC, 'createBufferSource');
      tail.buffer = getNoise(AC); tail.loop = true;
      var tf = mkFilter(AC, 'lowpass', 480, 1.2);
      tf.frequency.setValueAtTime(620, t);
      tf.frequency.exponentialRampToValueAtTime(110, t + 0.55);
      var tg = mk(AC, 'createGain');
      envAD(tg.gain, t, 0.006, 0.05, 0.55, 0.26);
      tail.connect(tf); tf.connect(tg); tg.connect(v.out);
      tail.start(t); trackSrc(v, tail, t + 0.66);

      U.plays++;
      return true;
    } catch (e) { ERR('droneDefeat', e); return false; }
  }

  // ---------------- 100% ORIGINAL 16-BAR NIGHT UFO INVASION BATTLE THEME ----------------
  // Dark symphonic sci-fi invasion vibe in D minor / D Phrygian dominant, 136 BPM.
  // 16 bars x 16 sixteenth-note steps = 256 steps (~28.24 s seamless loop).
  var BPM = 136;
  var STEP_SEC = 60 / BPM / 4;
  var TOTAL_STEPS = 256;
  var SCHED_MS = 100;
  var LOOKAHEAD = 0.30;

  // Bar-level harmony (16 bars): [rootMidi, chordTriadMidis]
  // Phrase A (0-3): Dm -> Bb -> Eb (Phrygian bII) -> A7
  // Phrase B (4-7): Dm -> Gm -> Bb -> A
  // Phrase C (8-11): Dm -> C -> Bb -> Eb
  // Phrase D (12-15): Gm -> Dm/F -> Eb -> A7
  var BAR_ROOTS = [38, 34, 39, 33, 38, 43, 34, 33, 38, 36, 34, 39, 43, 41, 39, 33];
  var BAR_CHORDS = [
    [50, 53, 57], [46, 50, 53], [51, 55, 58], [45, 49, 52],
    [50, 53, 57], [55, 58, 62], [46, 50, 53], [45, 49, 55],
    [50, 53, 57], [48, 52, 55], [46, 50, 53], [51, 55, 58],
    [55, 58, 62], [50, 53, 57], [51, 55, 58], [45, 49, 55]
  ];

  // Original menacing sci-fi brass lead motif (sparse map: step -> [midi, lenSteps, vel])
  var BRASS_LEAD = {
    // Phrase A: stark ominous announcement
    0: [62, 6, 0.95], 6: [63, 2, 0.85], 8: [62, 4, 0.9], 12: [57, 4, 0.8],
    16: [58, 6, 0.92], 22: [62, 2, 0.82], 24: [65, 6, 0.95],
    32: [63, 6, 0.96], 38: [62, 2, 0.85], 40: [58, 4, 0.88], 44: [55, 4, 0.82],
    48: [57, 10, 0.98], 58: [61, 4, 0.88],
    // Phrase B: marching iron escalation
    64: [62, 4, 0.94], 68: [65, 4, 0.9], 72: [69, 6, 1.0], 78: [67, 2, 0.84],
    80: [67, 6, 0.95], 86: [65, 2, 0.85], 88: [62, 6, 0.9],
    96: [65, 4, 0.92], 100: [62, 4, 0.86], 104: [58, 6, 0.92],
    112: [61, 8, 0.98], 120: [64, 4, 0.92], 124: [67, 4, 0.96],
    // Phrase C: full invasion peak
    128: [74, 6, 1.0], 134: [70, 2, 0.88], 136: [69, 4, 0.94], 140: [65, 4, 0.88],
    144: [72, 6, 0.96], 150: [69, 2, 0.86], 152: [67, 6, 0.92],
    160: [70, 6, 0.96], 166: [69, 2, 0.88], 168: [65, 4, 0.9], 172: [62, 4, 0.86],
    176: [63, 8, 1.0], 184: [67, 4, 0.94], 188: [70, 4, 0.96],
    // Phrase D: dramatic reckoning & turnaround
    192: [70, 6, 0.98], 198: [67, 2, 0.86], 200: [65, 6, 0.92],
    208: [69, 6, 0.96], 214: [65, 2, 0.85], 216: [62, 6, 0.9],
    224: [63, 6, 0.98], 230: [62, 2, 0.88], 232: [58, 4, 0.9], 236: [63, 4, 0.94],
    240: [61, 10, 1.0], 250: [64, 3, 0.92], 253: [61, 3, 0.95]
  };

  // Eerie alien choir / theremin countermelody (bars 5-16)
  var CHOIR_COUNTER = {
    72: [74, 8, 0.72], 84: [70, 8, 0.70], 96: [74, 6, 0.74], 104: [72, 8, 0.72],
    114: [73, 10, 0.80],
    132: [77, 8, 0.84], 144: [76, 8, 0.82], 160: [74, 8, 0.84], 176: [75, 10, 0.88],
    194: [79, 8, 0.86], 208: [77, 8, 0.84], 224: [75, 8, 0.86], 240: [73, 12, 0.90]
  };

  // 16-step dark staccato string/synth ostinato pattern (0 = rest, 1 = root, 2 = fifth, 3 = octave/b2)
  var OST_PAT = [1, 0, 1, 1, 2, 0, 1, 0, 1, 0, 3, 1, 2, 0, 1, 2];

  var themeGen = 0;
  var themeTimer = 0;
  var guardTimer = 0;
  var themeStep = 0;
  var themeNextT = 0;
  var themeGain = null;
  var themeAC = null;
  var visBound = false;

  function playThemeOsc(AC, dest, t, freq, dur, waveKind, filtF0, filtF1, q, peak, vibHz, vibDepth) {
    var osc = mk(AC, 'createOscillator');
    var w = waveKind ? getWave(AC, waveKind) : null;
    if (w) { try { osc.setPeriodicWave(w); } catch (_) { osc.type = 'sawtooth'; } }
    else osc.type = waveKind || 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    if (vibHz && vibDepth) {
      var lfo = mk(AC, 'createOscillator');
      var lg = mk(AC, 'createGain');
      lfo.frequency.value = vibHz;
      lg.gain.value = vibDepth;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    var filt = mkFilter(AC, 'lowpass', filtF0, q || 1.4);
    if (filtF1 && filtF1 !== filtF0) {
      filt.frequency.setValueAtTime(filtF0, t);
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, filtF1), t + dur);
    }
    var gn = mk(AC, 'createGain');
    envAD(gn.gain, t, Math.min(0.035, dur * 0.2), Math.max(0, dur * 0.55), Math.max(0.04, dur * 0.35), peak);
    osc.connect(filt); filt.connect(gn); gn.connect(dest);
    osc.start(t); osc.stop(t + dur + 0.08);
  }

  function playThemeChoir(AC, dest, t, freq, dur, peak) {
    // Dual-formant dark alien choral voice with expressive vibrato
    var osc = mk(AC, 'createOscillator');
    var cw = getWave(AC, 'choir');
    if (cw) { try { osc.setPeriodicWave(cw); } catch (_) { osc.type = 'triangle'; } }
    else osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    var lfo = mk(AC, 'createOscillator');
    var lg = mk(AC, 'createGain');
    lfo.frequency.value = 5.6;
    lg.gain.value = freq * 0.012;
    lfo.connect(lg); lg.connect(osc.frequency);
    var f1 = mkFilter(AC, 'bandpass', 460, 3.8);
    var f2 = mkFilter(AC, 'bandpass', 1120, 4.4);
    var gn = mk(AC, 'createGain');
    envAD(gn.gain, t, Math.min(0.18, dur * 0.28), Math.max(0, dur * 0.45), Math.max(0.14, dur * 0.35), peak);
    osc.connect(f1); osc.connect(f2);
    f1.connect(gn); f2.connect(gn);
    gn.connect(dest);
    osc.start(t); lfo.start(t);
    osc.stop(t + dur + 0.22); lfo.stop(t + dur + 0.22);
  }

  function playThemeTimpani(AC, dest, t, freq, peak) {
    var osc = mk(AC, 'createOscillator');
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.48, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    var gn = mk(AC, 'createGain');
    envAD(gn.gain, t, 0.003, 0.02, 0.28, peak);
    osc.connect(gn); gn.connect(dest);
    osc.start(t); osc.stop(t + 0.34);
  }

  function playThemeAnvil(AC, dest, t, peak, accent) {
    // Cinematic metallic war snare + non-harmonic ping
    var nz = mk(AC, 'createBufferSource');
    nz.buffer = getNoise(AC); nz.loop = true;
    var nf = mkFilter(AC, 'bandpass', accent ? 1900 : 1450, 2.2);
    var ng = mk(AC, 'createGain');
    envAD(ng.gain, t, 0.002, 0.01, accent ? 0.16 : 0.11, peak);
    nz.connect(nf); nf.connect(ng); ng.connect(dest);
    nz.start(t); nz.stop(t + 0.20);

    var m1 = mk(AC, 'createOscillator');
    m1.type = 'triangle';
    m1.frequency.setValueAtTime(accent ? 310 : 265, t);
    m1.frequency.exponentialRampToValueAtTime(140, t + 0.09);
    var mg = mk(AC, 'createGain');
    envAD(mg.gain, t, 0.002, 0.008, 0.09, peak * 0.65);
    m1.connect(mg); mg.connect(dest);
    m1.start(t); m1.stop(t + 0.13);
  }

  function playThemeTick(AC, dest, t, peak) {
    var nz = mk(AC, 'createBufferSource');
    nz.buffer = getNoise(AC); nz.loop = true;
    var hp = mkFilter(AC, 'highpass', 5400, 1.0);
    var g1 = mk(AC, 'createGain');
    envAD(g1.gain, t, 0.001, 0.004, 0.032, peak);
    nz.connect(hp); hp.connect(g1); g1.connect(dest);
    nz.start(t); nz.stop(t + 0.05);
  }

  function playThemePad(AC, dest, t, triad, dur) {
    var lpf = mkFilter(AC, 'lowpass', 420, 1.6);
    lpf.frequency.setValueAtTime(340, t);
    lpf.frequency.exponentialRampToValueAtTime(980, t + dur * 0.55);
    lpf.frequency.exponentialRampToValueAtTime(360, t + dur);
    var gn = mk(AC, 'createGain');
    envAD(gn.gain, t, 0.35, Math.max(0.1, dur - 0.85), 0.55, 0.075);
    lpf.connect(gn); gn.connect(dest);
    for (var i = 0; i < triad.length; i++) {
      var o = mk(AC, 'createOscillator');
      o.type = i === 1 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(midiHz(triad[i]), t);
      o.connect(lpf);
      o.start(t); o.stop(t + dur + 0.1);
    }
  }

  function playThemeRiser(AC, dest, t, dur) {
    var nz = mk(AC, 'createBufferSource');
    nz.buffer = getNoise(AC); nz.loop = true;
    var bp = mkFilter(AC, 'bandpass', 260, 4.5);
    bp.frequency.setValueAtTime(240, t);
    bp.frequency.exponentialRampToValueAtTime(2900, t + dur);
    var gn = mk(AC, 'createGain');
    envAD(gn.gain, t, dur * 0.82, 0.02, 0.18, 0.14);
    nz.connect(bp); bp.connect(gn); gn.connect(dest);
    nz.start(t); nz.stop(t + dur + 0.24);
  }

  function scheduleStep(AC, dest, step, t) {
    var bar = (step >> 4) & 15;
    var pos = step & 15;
    var root = BAR_ROOTS[bar];
    var triad = BAR_CHORDS[bar];

    // 1) Staccato dark orchestral string/synth ostinato
    var pat = OST_PAT[pos];
    if (pat > 0) {
      var ostMidi = root + 12 + (pat === 2 ? 7 : pat === 3 ? (bar % 4 === 2 ? 1 : 12) : 0);
      var accent = (pos === 0 || pos === 8 || pos === 10);
      playThemeOsc(
        AC, dest, t, midiHz(ostMidi), STEP_SEC * (accent ? 1.15 : 0.78),
        'string', accent ? 1650 : 1080, 340, 2.2, accent ? 0.16 : 0.115
      );
    }

    // 2) Deep sub-bass pulse on strong beats
    if (pos === 0 || pos === 6 || pos === 10) {
      var subDur = pos === 0 ? STEP_SEC * 3.8 : STEP_SEC * 2.2;
      playThemeOsc(AC, dest, t, midiHz(root), subDur, 'sine', 160, 90, 0.7, pos === 0 ? 0.24 : 0.17);
    }

    // 3) Original menacing sci-fi brass lead motif (dual slight detune)
    var lead = BRASS_LEAD[step];
    if (lead) {
      var ldFreq = midiHz(lead[0]);
      var ldDur = lead[1] * STEP_SEC;
      var ldVel = lead[2] * 0.145;
      playThemeOsc(AC, dest, t, ldFreq, ldDur, 'brass', 2100, 720, 1.8, ldVel, 4.8, ldFreq * 0.006);
      playThemeOsc(AC, dest, t, ldFreq * 1.004, ldDur, 'brass', 1750, 620, 1.5, ldVel * 0.65);
    }

    // 4) Eerie alien choir / theremin countermelody
    var ch = CHOIR_COUNTER[step];
    if (ch) {
      playThemeChoir(AC, dest, t, midiHz(ch[0]), ch[1] * STEP_SEC, ch[2] * 0.13);
    }

    // 5) Heavy cinematic war-drums, timpani & industrial ticks
    if (pos === 0 || pos === 10 || (bar >= 8 && pos === 6)) {
      playThemeTimpani(AC, dest, t, midiHz(root + 12), pos === 0 ? 0.26 : 0.19);
    }
    if (pos === 4 || pos === 12) {
      playThemeAnvil(AC, dest, t, bar >= 8 ? 0.16 : 0.125, bar >= 8);
    }
    // Bar 8 & Bar 16 dramatic war-drum turnaround fills
    if ((bar === 7 || bar === 15) && (pos === 13 || pos === 14 || pos === 15)) {
      playThemeTimpani(AC, dest, t, midiHz(root + 12 + (pos - 12) * 2), 0.22);
      if (pos === 15) playThemeAnvil(AC, dest, t, 0.19, true);
    }
    if (bar >= 4 && (pos % 2 === 0 || (bar >= 8 && pos % 2 === 1))) {
      playThemeTick(AC, dest, t, (pos % 4 === 2) ? 0.048 : 0.026);
    }

    // 6) Dark atmospheric saucer chord pad on even bars & bar 8/16 tension risers
    if (pos === 0 && (bar % 2 === 0)) {
      playThemePad(AC, dest, t, triad, STEP_SEC * 31);
    }
    if ((bar === 7 || bar === 15) && pos === 4) {
      playThemeRiser(AC, dest, t, STEP_SEC * 12);
    }

    U.stepsScheduled++;
  }

  function checkDawnSafety() {
    if (!U.themeActive) return;
    try {
      if (WIN.__nightUfo && typeof WIN.__nightUfo.isActive === 'function' && !WIN.__nightUfo.isActive()) {
        stopTheme();
      }
    } catch (_) {}
  }

  function schedulerTick(gen) {
    if (!U.themeActive || gen !== themeGen || !themeAC || !themeGain) return;
    syncLevels(false);
    var now = themeAC.currentTime || 0;
    if (themeNextT < now - 0.5) themeNextT = now + 0.04;
    var horizon = now + LOOKAHEAD;
    var guard = 0;
    while (themeNextT < horizon && guard < 16) {
      scheduleStep(themeAC, themeGain, themeStep, themeNextT);
      themeStep = (themeStep + 1) % TOTAL_STEPS;
      themeNextT += STEP_SEC;
      guard++;
    }
  }

  function startTheme() {
    try {
      if (U.themeActive) {
        syncLevels(false);
        return true;
      }
      var AC = ctx(true);
      if (!AC || !ensureBuses(AC)) return false;
      syncLevels(true);

      themeGen++;
      var gen = themeGen;
      var t = AC.currentTime || 0;
      var tg = mk(AC, 'createGain');
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(1.0, t + 1.2);
      tg.connect(musicBus);

      themeAC = AC;
      themeGain = tg;
      themeStep = 0;
      themeNextT = t + 0.05;
      U.themeActive = true;

      schedulerTick(gen);
      themeTimer = WIN.setInterval(function () { schedulerTick(gen); }, SCHED_MS);
      guardTimer = WIN.setInterval(checkDawnSafety, 2000);

      if (!visBound) {
        visBound = true;
        try {
          WIN.addEventListener('visibilitychange', checkDawnSafety);
        } catch (_) {}
      }
      return true;
    } catch (e) { ERR('startTheme', e); return false; }
  }

  function stopTheme() {
    try {
      if (themeTimer) { WIN.clearInterval(themeTimer); themeTimer = 0; }
      if (guardTimer) { WIN.clearInterval(guardTimer); guardTimer = 0; }
      var wasActive = U.themeActive;
      U.themeActive = false;
      themeGen++;
      var oldGain = themeGain;
      var oldAC = themeAC;
      themeGain = null;
      themeAC = null;
      if (oldGain && oldAC) {
        var t = oldAC.currentTime || 0;
        try {
          if (oldGain.gain.cancelScheduledValues) oldGain.gain.cancelScheduledValues(t);
          var cur = typeof oldGain.gain.value === 'number' ? Math.max(0.0001, oldGain.gain.value) : 1.0;
          oldGain.gain.setValueAtTime(cur, t);
          oldGain.gain.linearRampToValueAtTime(0.0001, t + 1.2);
        } catch (_) {
          try { oldGain.gain.value = 0; } catch (_) {}
        }
        WIN.setTimeout(function () {
          try { oldGain.disconnect(); } catch (_) {}
        }, 1300);
      }
      return wasActive;
    } catch (e) { ERR('stopTheme', e); return false; }
  }

  function stopAll() {
    stopTheme();
    for (var i = live.length - 1; i >= 0; i--) releaseVoice(live[i], i);
    return true;
  }

  // ---------------- public API ----------------
  U.startTheme = startTheme;
  U.stopTheme = stopTheme;
  U.playArrive = playArrive;
  U.playBeam = playBeam;
  U.playDepart = playDepart;
  U.playDroneFire = playDroneFire;
  U.playDroneDefeat = playDroneDefeat;
  U.stopAll = stopAll;

  // ---------------- CustomEvent hooks ----------------
  function onEvt(name, fn) {
    try {
      WIN.addEventListener(name, function (ev) {
        try { fn(ev && ev.detail ? ev.detail : null); } catch (e) { ERR(name, e); }
      });
    } catch (e) { ERR('bind:' + name, e); }
  }
  onEvt('glx:ufo-arrive', function (d) { playArrive(d); startTheme(); });
  onEvt('glx:ufo-beam', function (d) { playBeam(d); });
  onEvt('glx:ufo-depart', function (d) { playDepart(d); stopTheme(); });
  onEvt('glx:drone-fire', function (d) { playDroneFire(d); });
  onEvt('glx:drone-defeat', function (d) { playDroneDefeat(d); });
})(typeof window !== 'undefined' ? window : this);
