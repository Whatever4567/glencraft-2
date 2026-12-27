
/* GLX-FP-FOLEY (Muzic, polished for 1.2.336): producer-grade first-person action foley matched to the new first-person arms.
   Layered 3-part procedural synthesis (tight low-end body thump + material-filtered resonant core + crisp transient/air)
   with round-robin timbre shift and subtle micro-pitch variation so repeated actions feel organic and weighty.
   Tool-tier character: iron/steel/gold/diamond tools & blades add a subtle metallic ring/shimmer on draw and stone/ore hits;
   wood & stone tools stay warm and earthy. Additive material-aware footsteps and soft landing thuds (throttled, gentle,
   zero per-frame allocations) plus swimming plunge & rhythmic stroke splashes (muffled when submerged).
   All procedural WebAudio on shared noise buffers: zero audio fetches, zero per-frame work (one 90 ms timer),
   at most 8 voices, routed through a dedicated gain + 60 Hz high-pass + warm tilt + underwater low-pass into master.
   Live hooks: swing(), sfx('dig' / 'break' / 'place' / 'hit' / 'splash' / 'step' / 'land'), held item (selId), swimming, landing.
   Off: window.__noFpFoley = 1 (any time), ?nofpfoley, or localStorage glen_nofpfoley = '1'.
   Test: window.__fpFoley.trigger(kind, mat) with kind swing | hit | break | place | splash | plunge | swap | step | land. */
(function fpFoley(WIN) {
  'use strict';
  var lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nofpfoley') === '1'); } catch (_) {}
  var qs = ''; try { qs = String(WIN.location.search || ''); } catch (_) {}
  var OFF = !!(WIN.__noFpFoley || /[?&]nofpfoley(=1|=true|&|$)/i.test(qs) || lsOff);
  if (OFF) { WIN.__fpFoley = { on: 0, off: 1, err: null }; return; }

  var U = WIN.__fpFoley = {
    on: 1, off: 0, swings: 0, hits: 0, places: 0, splashes: 0, swaps: 0, steps: 0, lands: 0, submerged: 0,
    lastKind: null, lastMat: null, lastCls: null, lastTier: null, ctxState: null, voices: 0, peakVoices: 0,
    hooked: { swing: 0, sfx: 0 },
    live: { swing: 0, hit: 0, place: 0, splash: 0, swap: 0, step: 0, land: 0 }, err: null
  };
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && e.stack) || e).slice(0, 240); };

  var GET = {};
  var g = function (k) { try { return (GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;')))(); } catch (_) { return undefined; } };
  var SETF = {};
  var s = function (k, v) { try { (SETF[k] || (SETF[k] = Function('v', k + ' = v;')))(v); return true; } catch (_) { return false; } };
  var now = function () { return (WIN.performance && WIN.performance.now) ? WIN.performance.now() : Date.now(); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var isOff = function () { if (WIN.__noFpFoley) { U.on = 0; U.off = 1; return true; } return false; };

  // Round-robin timbre shift so repeated swings, hits, placements, and footsteps never sound robotic
  var RR = [-0.042, 0.028, -0.018, 0.046], rrIdx = 0;
  function rrShift() { rrIdx = (rrIdx + 1) & 3; return 1 + RR[rrIdx] + rnd(-0.018, 0.018); }

  var noiseW = null, noiseP = null, bus = null, hp = null, lp = null, busCtx = null, uwLp = 0;
  function engine() {
    var AC = g('AC'), master = g('master');
    if (!AC || !master) return null;
    if (bus && busCtx === AC) return AC;
    try {
      var len = Math.floor(AC.sampleRate * 1.5);
      noiseW = AC.createBuffer(1, len, AC.sampleRate);
      noiseP = AC.createBuffer(1, len, AC.sampleRate);
      var dw = noiseW.getChannelData(0), dp = noiseP.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        dw[i] = w;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        dp[i] = clamp((b0 + b1 + b2 + w * 0.18) * 1.8, -1, 1);
      }
      bus = AC.createGain(); bus.gain.value = 0.92;
      hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 60; hp.Q.value = 0.7;
      lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.6;
      bus.connect(hp); hp.connect(lp); lp.connect(master);
      busCtx = AC; uwLp = 0;
    } catch (e) { ERR('engine', e); bus = null; return null; }
    return AC;
  }
  function ready() {
    if (isOff()) return null;
    var AC = engine(); if (!AC) return null;
    U.ctxState = AC.state;
    if (AC.state !== 'running') { try { AC.resume(); } catch (_) {} if (AC.state !== 'running') return null; }
    var SET = g('SET'); if (SET && !(Number(SET.sfx) > 0)) return null;
    if (WIN.document && WIN.document.hidden) return null;
    var sub = 0; try { sub = (WIN.__uwK || 0) > 0.5 ? 1 : 0; } catch (_) {}
    U.submerged = sub;
    if (sub !== uwLp) { uwLp = sub; try { lp.frequency.setTargetAtTime(sub ? 850 : 20000, AC.currentTime, 0.06); } catch (_) {} }
    return AC;
  }

  var voices = [], vtok = null;
  function voiceStart() {
    var t = now(); vtok = null;
    for (var i = voices.length - 1; i >= 0; i--) if (voices[i].end <= t) voices.splice(i, 1);
    U.voices = voices.length; if (U.voices >= 8) return false;
    vtok = { end: 0 }; voices.push(vtok);
    return true;
  }
  function voiceEnd(AC, t) {
    if (vtok) {
      var e = (t - AC.currentTime) * 1000 + now() + 35;
      if (e > vtok.end) vtok.end = e;
      U.voices = voices.length; if (U.voices > U.peakVoices) U.peakVoices = U.voices;
    }
  }
  function pan(AC, node, p) {
    if (AC.createStereoPanner && p) {
      var sp = AC.createStereoPanner(); sp.pan.value = clamp(p, -1, 1);
      node.connect(sp); sp.connect(bus);
      return sp;
    }
    node.connect(bus); return null;
  }
  // Filtered noise layer (pink=true for warm earthy body, pink=false for crisp air/transient)
  function nz(AC, t, dur, type, f0, f1, q, peak, a, p, pink) {
    var src = AC.createBufferSource(); src.buffer = pink ? noiseP : noiseW;
    var f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    var gn = AC.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.0015, a));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(gn); var sp = pan(AC, gn, p);
    src.onended = function () { try { src.disconnect(); f.disconnect(); gn.disconnect(); if (sp) sp.disconnect(); } catch (_) {} };
    voiceEnd(AC, t + dur + 0.02);
    src.start(t, Math.random() * 1.15); src.stop(t + dur + 0.02);
  }
  // Tonal body / shimmer layer
  function tn(AC, t, dur, type, f0, f1, peak, p, a) {
    var o = AC.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(Math.max(25, f0), t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    var gn = AC.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + (a || Math.min(0.004, dur / 4)));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); var sp = pan(AC, gn, p);
    o.onended = function () { try { o.disconnect(); gn.disconnect(); if (sp) sp.disconnect(); } catch (_) {} };
    voiceEnd(AC, t + dur + 0.02);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function heldId() { var v = g('selId'); return v == null ? 0 : v; }
  function itemClass(id) {
    try {
      var IT = g('IT'); if (!IT || !id) return 'hand';
      var TOOL = g('TOOL');
      if (TOOL && TOOL[id]) { var k = TOOL[id][0]; if (k === 'sword') return 'sword'; if (k === 'axe') return 'axe'; return 'tool'; }
      for (var key in IT) if (IT[key] === id) {
        if (/SWORD/.test(key)) return 'sword';
        if (/AXE/.test(key)) return 'axe';
        if (/PICK|SHOVEL|HOE|SHEAR/.test(key)) return 'tool';
        if (/TORCH/.test(key)) return 'hand';
        break;
      }
      var T = g('T'); if (T && T.TORCH != null && id === T.TORCH) return 'hand';
      return 'item';
    } catch (_) { return 'hand'; }
  }
  function itemTier(id) {
    if (!id) return 'hand';
    try {
      var tm = g('toolMat');
      if (typeof tm === 'function') {
        var m = tm(id);
        if (m) return String(m).toLowerCase();
      }
      var IT = g('IT');
      if (IT) {
        for (var key in IT) if (IT[key] === id) {
          if (/DIAMOND|D(PICK|AXE|SWORD|SHOVEL|HOE)/.test(key)) return 'diamond';
          if (/GOLD|G(PICK|AXE|SWORD|SHOVEL|HOE)/.test(key)) return 'gold';
          if (/STEEL/.test(key)) return 'steel';
          if (/IRON|I(PICK|AXE|SWORD|SHOVEL|HOE)/.test(key)) return 'iron';
          if (/COPPER|SILVER/.test(key)) return 'copper';
          if (/STONE|S(PICK|AXE|SWORD|SHOVEL|HOE)/.test(key)) return 'stone';
          if (/WOOD|W(PICK|AXE|SWORD|SHOVEL|HOE)/.test(key)) return 'wood';
          break;
        }
      }
    } catch (_) {}
    return 'wood';
  }
  function isMetalTier(tier) {
    return tier === 'iron' || tier === 'steel' || tier === 'gold' || tier === 'diamond' || tier === 'copper' || tier === 'silver';
  }
  // Subtle metallic shimmer for iron / steel / gold / diamond tools & blades
  function metalRing(AC, t, tier, amt, p) {
    if (!isMetalTier(tier)) return;
    var fBase = tier === 'diamond' ? 4350 : tier === 'gold' ? 2850 : tier === 'steel' ? 3750 : 3300;
    var j = rnd(0.97, 1.03);
    tn(AC, t, tier === 'diamond' ? 0.14 : 0.11, 'sine', fBase * j, fBase * 0.96 * j, 0.036 * amt, p, 0.002);
    tn(AC, t + 0.003, 0.09, 'triangle', fBase * 1.49 * j, fBase * 1.44 * j, 0.018 * amt, -p, 0.003);
  }
  function matName(mat, blockId) {
    if (typeof mat === 'string' && mat) return mat;
    try { var mf = g('matOf'); if (blockId && typeof mf === 'function') return mf(blockId); } catch (_) {}
    return 'stone';
  }

  var lastSwing = -1e9, swingSide = 1;
  function swing(cls, live) {
    var t0 = now(); if (t0 - lastSwing < 82) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastSwing = t0;
    var id = heldId();
    cls = cls || itemClass(id);
    var tier = itemTier(id);
    var t = AC.currentTime + 0.004, p = (swingSide = -swingSide) * rnd(0.14, 0.3), j = rrShift();
    if (cls === 'sword' || cls === 'axe') {
      var heavy = cls === 'axe' ? 0.84 : 1;
      // 1. Low chest whoosh body + 2. Mid contoured air rush + 3. Leading edge snap (+ metallic shimmer)
      tn(AC, t + 0.02, 0.13, 'sine', 195 * heavy * j, 78 * heavy, 0.068, 0, 0.014);
      nz(AC, t, 0.21, 'bandpass', 2550 * j * heavy, 580 * heavy, 1.15, 0.22, 0.042, p, true);
      nz(AC, t + 0.018, 0.15, 'bandpass', 5100 * j, 1950, 3.2, 0.065, 0.038, -p, false);
      if (isMetalTier(tier)) metalRing(AC, t + 0.025, tier, 0.65, p);
    } else if (cls === 'tool') {
      tn(AC, t + 0.012, 0.095, 'sine', 165 * j, 82, 0.052, 0, 0.01);
      nz(AC, t, 0.145, 'bandpass', 1850 * j, 720, 1.7, 0.21, 0.03, p, true);
      nz(AC, t + 0.008, 0.09, 'highpass', 3600 * j, 2600, 0.8, 0.05, 0.02, -p, false);
      if (isMetalTier(tier)) metalRing(AC, t + 0.02, tier, 0.4, p);
    } else {
      nz(AC, t, 0.095, 'bandpass', 3300 * j, 1350, 1.35, 0.17, 0.018, p, false);
      nz(AC, t + 0.006, 0.04, 'highpass', 4800 * j, 3600, 0.7, 0.055, 0.005, -p, false);
      tn(AC, t + 0.008, 0.055, 'sine', 210 * j, 115, 0.035, 0, 0.006);
    }
    U.swings++; U.lastKind = 'swing'; U.lastCls = cls; U.lastTier = tier; if (live) U.live.swing++;
    return true;
  }

  var lastHit = -1e9;
  function hit(mat, live, brk) {
    var t0 = now(); if (t0 - lastHit < 56) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastHit = t0;
    mat = matName(mat);
    var tier = itemTier(heldId());
    var t = AC.currentTime + 0.003, j = rrShift(), k = brk ? 1.24 : 1, p = rnd(-0.16, 0.16);
    if (mat === 'flesh' || mat === 'mob') {
      // Weighty impact thump + damped body + crisp surface slap
      tn(AC, t, 0.105, 'sine', 162 * j, 54, 0.19 * k, 0, 0.002);
      nz(AC, t, 0.085, 'lowpass', 960 * j, 280, 0.85, 0.27 * k, 0.003, p, true);
      nz(AC, t, 0.022, 'bandpass', 2600 * j, 1600, 1.5, 0.14 * k, 0.0015, -p, false);
    } else if (mat === 'wood') {
      // Low hollow knock + mid timber resonance + crisp bark transient
      tn(AC, t, 0.11, 'sine', 225 * j, 115, 0.21 * k, 0, 0.002);
      nz(AC, t, 0.068, 'bandpass', 780 * j, 580, 3.1, 0.22 * k, 0.002, p, true);
      nz(AC, t, 0.026, 'bandpass', 1850 * j, 1450, 2.8, 0.12 * k, 0.0015, -p, false);
    } else if (mat === 'dirt' || mat === 'grass' || mat === 'sand' || mat === 'leaves' || mat === 'wool') {
      var sandy = mat === 'sand', leafy = mat === 'leaves' || mat === 'grass';
      tn(AC, t, 0.072, 'sine', (leafy ? 128 : 108) * j, 62, 0.12 * k, 0, 0.003);
      nz(AC, t, sandy ? 0.095 : 0.075, sandy ? 'highpass' : 'lowpass', (sandy ? 2500 : 1050) * j, sandy ? 1750 : 380, 0.75, 0.24 * k, 0.003, p, !sandy);
      nz(AC, t + 0.004, 0.045, 'bandpass', (sandy ? 4200 : 2100) * j, 1400, 1.2, 0.09 * k, 0.002, -p, false);
    } else if (mat === 'glass') {
      nz(AC, t, 0.055, 'highpass', 4600 * j, 3600, 1.1, 0.19 * k, 0.0015, p, false);
      tn(AC, t, 0.085, 'sine', 4300 * j, 3650, 0.068 * k, -p, 0.0015);
      tn(AC, t + 0.006, 0.07, 'sine', 6100 * j, 5200, 0.035 * k, p, 0.002);
    } else if (mat === 'metal') {
      tn(AC, t, 0.08, 'sine', 190 * j, 95, 0.11 * k, 0, 0.002);
      nz(AC, t, 0.13, 'bandpass', 2900 * j, 2750, 9.5, 0.17 * k, 0.0015, p, false);
      tn(AC, t, 0.16, 'sine', 3950 * j, 3780, 0.06 * k, -p, 0.002);
      metalRing(AC, t, isMetalTier(tier) ? tier : 'iron', 0.9 * k, p);
    } else {
      // Stone / ore: tight sub thump + resonant rock core + crisp pick-tip transient + tool-tier ring
      tn(AC, t, 0.055, 'sine', 155 * j, 74, 0.13 * k, 0, 0.002);
      nz(AC, t, 0.048, 'bandpass', 2250 * j, 1650, 2.5, 0.27 * k, 0.0015, p, false);
      nz(AC, t + 0.004, 0.058, 'bandpass', 960 * j, 780, 1.7, 0.16 * k, 0.002, -p, true);
      tn(AC, t, 0.036, 'triangle', 2600 * j, 1950, 0.055 * k, 0, 0.0015);
      if (isMetalTier(tier)) metalRing(AC, t + 0.002, tier, 0.85 * k, -p);
    }
    if (brk) {
      nz(AC, t + 0.035, 0.135, 'lowpass', 1480 * j, 420, 0.75, 0.125, 0.008, p, true);
      nz(AC, t + 0.05, 0.085, 'bandpass', 2900 * j, 1700, 1.4, 0.06, 0.005, -p, false);
    }
    U.hits++; U.lastKind = 'hit'; U.lastMat = mat; U.lastTier = tier; if (live) U.live.hit++;
    return true;
  }

  var lastPlace = -1e9;
  function place(mat, live) {
    var t0 = now(); if (t0 - lastPlace < 52) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastPlace = t0;
    mat = matName(mat); var t = AC.currentTime + 0.003, j = rrShift(), p = rnd(-0.12, 0.12);
    if (mat === 'wood') {
      tn(AC, t, 0.095, 'sine', 255 * j, 138, 0.21, 0, 0.002);
      nz(AC, t, 0.052, 'bandpass', 920 * j, 760, 3.1, 0.19, 0.002, p, true);
      nz(AC, t, 0.018, 'highpass', 2600 * j, 2200, 0.8, 0.06, 0.0015, -p, false);
    } else if (mat === 'dirt' || mat === 'grass' || mat === 'sand' || mat === 'leaves' || mat === 'wool') {
      tn(AC, t, 0.068, 'sine', 118 * j, 68, 0.12, 0, 0.003);
      nz(AC, t, 0.085, 'lowpass', 840 * j, 340, 0.75, 0.23, 0.004, p, true);
      nz(AC, t + 0.006, 0.04, 'bandpass', 2000 * j, 1300, 1.1, 0.065, 0.002, -p, false);
    } else if (mat === 'glass' || mat === 'metal') {
      tn(AC, t, 0.05, 'sine', 180 * j, 100, 0.08, 0, 0.002);
      nz(AC, t, 0.072, 'bandpass', (mat === 'glass' ? 4700 : 3050) * j, 2900, 6.2, 0.15, 0.002, p, false);
      tn(AC, t, 0.085, 'sine', (mat === 'glass' ? 4100 : 3250) * j, 3000, 0.048, -p, 0.002);
    } else {
      tn(AC, t, 0.058, 'sine', 290 * j, 145, 0.14, 0, 0.002);
      nz(AC, t, 0.042, 'bandpass', 2450 * j, 1900, 2.5, 0.23, 0.002, p, false);
      nz(AC, t + 0.003, 0.048, 'bandpass', 980 * j, 800, 1.8, 0.12, 0.002, -p, true);
    }
    U.places++; U.lastKind = 'place'; U.lastMat = mat; if (live) U.live.place++;
    return true;
  }

  var lastSplash = -1e9;
  function splash(mode, live) {
    var t0 = now(); if (t0 - lastSplash < 135) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastSplash = t0;
    var entry = mode === 'entry' || mode === 'plunge';
    var t = AC.currentTime + 0.003, j = rnd(0.92, 1.08), m = U.submerged ? 0.52 : 1, p = rnd(-0.24, 0.24);
    if (entry) {
      tn(AC, t, 0.18, 'sine', 175 * j, 58, 0.14 * m, 0, 0.005);
      nz(AC, t, 0.44, 'bandpass', 660 * j, 2750, 0.72, 0.31 * m, 0.014, p, true);
      nz(AC, t + 0.045, 0.32, 'highpass', 2350 * j, 3800, 0.65, 0.11 * m, 0.035, -p, false);
    } else {
      tn(AC, t + 0.01, 0.11, 'sine', 135 * j, 74, 0.055 * m, 0, 0.012);
      nz(AC, t, 0.26, 'bandpass', 1050 * j, 2450 * j, 0.82, 0.18 * m, 0.045, p, true);
      nz(AC, t + 0.055, 0.14, 'highpass', 3000 * j, 4200, 0.7, 0.055 * m, 0.028, -p, false);
    }
    U.splashes++; U.lastKind = entry ? 'plunge' : 'splash'; if (live) U.live.splash++;
    return true;
  }

  var lastSwap = -1e9;
  function swap(cls, live) {
    var t0 = now(); if (t0 - lastSwap < 68) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastSwap = t0;
    var id = heldId();
    cls = cls || itemClass(id);
    var tier = itemTier(id);
    var metal = isMetalTier(tier) || cls === 'sword' || cls === 'axe';
    var t = AC.currentTime + 0.003, j = rrShift();
    // Leather/cloth draw brush + grip settle + metallic tier shimmer
    nz(AC, t, 0.068, 'bandpass', 1750 * j, 2650, 0.95, 0.105, 0.014, -0.14, true);
    nz(AC, t + 0.042, 0.036, 'bandpass', (metal ? 1550 : 820) * j, metal ? 1400 : 700, metal ? 4.2 : 2.6, 0.16, 0.002, 0.14, false);
    if (isMetalTier(tier)) {
      metalRing(AC, t + 0.04, tier, cls === 'sword' ? 1.1 : 0.8, 0.12);
    } else if (metal) {
      tn(AC, t + 0.044, 0.06, 'sine', 3050 * j, 2850, 0.034, 0.1, 0.002);
    } else {
      tn(AC, t + 0.042, 0.048, 'sine', 235 * j, 150, 0.078, 0.1, 0.002);
    }
    U.swaps++; U.lastKind = 'swap'; U.lastCls = cls; U.lastTier = tier; if (live) U.live.swap++;
    return true;
  }

  // Gentle additive surface-aware footsteps (throttled, quiet, tucked cleanly beneath main audio)
  var lastStep = -1e9, stepSide = 1;
  function step(mat, live, vol) {
    var t0 = now(); if (t0 - lastStep < 210) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastStep = t0;
    mat = matName(mat);
    var v = clamp(vol == null ? 0.7 : Number(vol), 0.25, 1.0);
    var t = AC.currentTime + 0.003, j = rrShift(), p = (stepSide = -stepSide) * rnd(0.06, 0.13);
    if (mat === 'water') {
      nz(AC, t, 0.14, 'bandpass', 1200 * j, 2300, 0.9, 0.085 * v, 0.015, p, true);
      tn(AC, t, 0.06, 'sine', 165 * j, 90, 0.04 * v, 0, 0.004);
    } else if (mat === 'wood') {
      tn(AC, t, 0.065, 'sine', 185 * j, 108, 0.085 * v, 0, 0.003);
      nz(AC, t, 0.038, 'bandpass', 820 * j, 620, 2.6, 0.075 * v, 0.002, p, true);
    } else if (mat === 'sand' || mat === 'dirt') {
      var sandy = mat === 'sand';
      tn(AC, t, 0.05, 'sine', 96 * j, 58, 0.055 * v, 0, 0.004);
      nz(AC, t, 0.065, sandy ? 'highpass' : 'lowpass', (sandy ? 2300 : 950) * j, sandy ? 1700 : 360, 0.7, 0.085 * v, 0.005, p, !sandy);
    } else if (mat === 'grass' || mat === 'leaves' || mat === 'wool') {
      tn(AC, t, 0.048, 'sine', 105 * j, 64, 0.05 * v, 0, 0.004);
      nz(AC, t, 0.058, 'bandpass', 2400 * j, 1550, 0.9, 0.075 * v, 0.006, p, false);
    } else {
      // stone / slate / metal
      tn(AC, t, 0.036, 'sine', 145 * j, 82, 0.06 * v, 0, 0.002);
      nz(AC, t, 0.026, 'bandpass', 2350 * j, 1850, 2.2, 0.085 * v, 0.0015, p, false);
    }
    U.steps++; U.lastKind = 'step'; U.lastMat = mat; if (live) U.live.step++;
    return true;
  }

  // Grounded landing thud scaled by fall intensity
  var lastLand = -1e9;
  function land(mat, live, vol) {
    var t0 = now(); if (t0 - lastLand < 190) return false;
    var AC = ready(); if (!AC) return false; if (!voiceStart()) return false;
    lastLand = t0;
    mat = matName(mat);
    var v = clamp(vol == null ? 0.75 : Number(vol), 0.3, 1.0);
    var t = AC.currentTime + 0.003, j = rrShift(), p = rnd(-0.08, 0.08);
    // Low weight thud + material impact scuff
    tn(AC, t, 0.125, 'sine', 118 * j, 46, 0.18 * v, 0, 0.003);
    if (mat === 'wood') {
      tn(AC, t + 0.004, 0.095, 'triangle', 195 * j, 110, 0.1 * v, 0, 0.003);
      nz(AC, t, 0.065, 'bandpass', 760 * j, 520, 2.4, 0.14 * v, 0.003, p, true);
    } else if (mat === 'sand' || mat === 'dirt' || mat === 'grass' || mat === 'leaves') {
      nz(AC, t, 0.11, 'lowpass', 980 * j, 320, 0.75, 0.17 * v, 0.004, p, true);
      nz(AC, t + 0.008, 0.06, 'bandpass', 2400 * j, 1400, 1.0, 0.075 * v, 0.004, -p, false);
    } else {
      nz(AC, t, 0.055, 'bandpass', 2100 * j, 1450, 2.0, 0.17 * v, 0.002, p, false);
      nz(AC, t + 0.006, 0.07, 'lowpass', 880 * j, 360, 0.8, 0.13 * v, 0.003, -p, true);
    }
    U.lands++; U.lastKind = 'land'; U.lastMat = mat; if (live) U.live.land++;
    return true;
  }

  U.trigger = function (kind, mat) {
    try {
      switch (kind) {
        case 'swing': return swing(typeof mat === 'string' ? mat : null, 0);
        case 'hit': case 'mine': return hit(mat, 0, 0);
        case 'break': return hit(mat, 0, 1);
        case 'place': return place(mat, 0);
        case 'splash': case 'stroke': return splash('stroke', 0);
        case 'plunge': case 'entry': return splash('entry', 0);
        case 'swap': return swap(typeof mat === 'string' ? mat : null, 0);
        case 'step': return step(mat, 0, 0.75);
        case 'land': return land(mat, 0, 0.8);
      }
    } catch (e) { ERR('trigger', e); }
    return false;
  };
  U.disable = function () { WIN.__noFpFoley = 1; U.on = 0; U.off = 1; };

  // ---- live game hooks ----
  function wrapSwing() {
    try {
      var f = g('swing'); if (typeof f !== 'function' || f.__fpFoley) return;
      var w = function () {
        var before = g('swingT');
        var r = f.apply(this, arguments);
        try {
          var after = g('swingT'), kind = g('swingKind');
          if (after > 0 && !(before > 0.05) && kind !== 'place') swing(null, 1);
        } catch (e) { ERR('swingHook', e); }
        return r;
      };
      w.__fpFoley = 1; try { for (var k in f) w[k] = f[k]; } catch (_) {}
      if (s('swing', w)) U.hooked.swing = 1;
    } catch (e) { ERR('wrapSwing', e); }
  }
  function wrapSfx() {
    try {
      var f = g('sfx'); if (typeof f !== 'function' || f.__fpFoley) return;
      var w = function (kind, vol, mat) {
        var r = f.apply(this, arguments);
        try {
          if (kind === 'dig') hit(mat, 1, 0);
          else if (kind === 'break') hit(mat, 1, 1);
          else if (kind === 'place') place(mat, 1);
          else if (kind === 'hit') hit('flesh', 1, 0);
          else if (kind === 'splash') splash(g('swimming') ? 'stroke' : 'entry', 1);
          else if (kind === 'step') step(mat, 1, vol);
          else if (kind === 'land') land(mat, 1, vol);
        } catch (e) { ERR('sfxHook', e); }
        return r;
      };
      w.__fpFoley = 1; try { for (var k in f) w[k] = f[k]; } catch (_) {}
      if (s('sfx', w)) U.hooked.sfx = 1;
    } catch (e) { ERR('wrapSfx', e); }
  }

  function footMat(P) {
    try {
      var getB = g('getB'), mf = g('matOf'), T = g('T');
      if (typeof getB === 'function') {
        var b = getB(Math.floor(P.x), Math.floor(P.y - 0.5), Math.floor(P.z));
        if (T && b === T.WATER) return 'water';
        if (typeof mf === 'function') return mf(b);
      }
    } catch (_) {}
    return 'grass';
  }

  var lastSel = null, wasSwim = 0, nextStroke = 0, px = null, py = null, pz = null, pt = 0;
  var wasGround = 1, minVy = 0;
  function tick() {
    try {
      if (isOff()) { clearInterval(iv); return; }
      wrapSwing(); wrapSfx();
      var AC = g('AC'); U.ctxState = AC ? AC.state : null;
      if (!g('started')) return;
      var id = heldId();
      if (lastSel !== null && id !== lastSel) swap(null, 1);
      lastSel = id;
      var sw = 0; try { sw = g('swimming') && !WIN.swimLava ? 1 : 0; } catch (_) {}
      var t = now(), P = g('P');
      if (sw && !wasSwim) { splash('entry', 1); nextStroke = t + 450; }
      if (sw) {
        var moving = 0;
        if (P && px != null && t > pt) {
          var dt = (t - pt) / 1000;
          moving = Math.hypot(P.x - px, P.z - pz) / Math.max(dt, 0.01) > 0.4 ||
            Math.abs(P.y - (py == null ? P.y : py)) / Math.max(dt, 0.01) > 0.4 ||
            Math.abs(P.vy || 0) > 0.6 ? 1 : 0;
        }
        if (!moving) { try { var K = g('keys'); if (K && (K.KeyW || K.KeyA || K.KeyS || K.KeyD || K.Space)) moving = 1; } catch (_) {} }
        if (!moving && (WIN.__swimFast || WIN.__swimPlank > 0.5)) moving = 1;
        if (P) { px = P.x; py = P.y; pz = P.z; pt = t; }
        if (moving && t >= nextStroke) { splash('stroke', 1); nextStroke = t + (WIN.__swimFast ? 700 : 950); }
        wasGround = 0; minVy = 0;
      } else {
        px = null; py = null; pz = null;
        // Fallback landing detection if player drops onto ground and sfx('land') did not fire
        if (P && typeof P.onGround === 'boolean') {
          var vy = Number(P.vy || 0);
          if (!P.onGround && vy < minVy) minVy = vy;
          if (P.onGround && !wasGround && minVy < -3.2 && (t - lastLand > 220)) {
            land(footMat(P), 1, clamp(-minVy / 13, 0.38, 1.0));
          }
          if (P.onGround) minVy = 0;
          wasGround = P.onGround ? 1 : 0;
        }
      }
      wasSwim = sw;
      try { U.submerged = (WIN.__uwK || 0) > 0.5 ? 1 : 0; } catch (_) {}
    } catch (e) { ERR('tick', e); }
  }
  var iv = setInterval(tick, 90);

  var resume = function () { try { var AC = g('AC'); if (AC && AC.state === 'suspended') AC.resume(); } catch (_) {} };
  try { ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { WIN.addEventListener(ev, resume, { passive: true, capture: true }); }); } catch (_) {}
  tick();
})(typeof window !== 'undefined' ? window : this);
