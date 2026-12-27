
/* GLX audio-boss-sfx-relic-366: Cinema-grade procedural boss combat SFX + Juniper Moor Lucky Charm relic audio.
   Listens on window for the glx-boss-souls-ani-365 CustomEvents (dispatched on window):
     'glx:boss-yew-slam'    detail { boss, x, y, z }          -> playYewSlam(detail)
     'glx:boss-yew-fling'   detail { boss, vx, vy, vz }       -> playYewFling(detail)
     'glx:boss-skel-strike' detail { boss, hit: 1 | 2 | 3 }   -> playSkelStrike(detail)
   Relic pickup: 'glx:relic-pickup' / 'glx:lucky-charm-pickup' -> playRelicChime().
   Phase-2 enrage (boss hp below 50% of maxHp) auto-triggers playYewRoar / playSkelRoar once per boss.
   Nearby Lucky Charm (userData.isLuckyCharm / relicType 'juniper_charm' / kind366 'juniper_lucky_charm' /
   name 'juniper_lucky_charm' / window.__juniperCharmPos) within 18 blocks: sparse emerald Celtic shimmer.
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops,
   zero per-frame allocations, zero dynamic lights, one 500 ms timer, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master
   (underwater lowpass, slightly darker, in front of the bus).
   Respects SET.sfx, SET.muted, pause, underwater (window.__uw), TARDIS and other dimensions.
   playSound is never wrapped, so the real sheep recordings (window.__c254) and every earlier audio pack stay untouched.
   Off-switches: ?noAudioBossSfx366=1 (case-insensitive or bare ?noAudioBossSfx366),
                 window.__noAudioBossSfx366, localStorage.glen_noaudiobosssfx366 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioBossSfx366) return;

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
        if (k.toLowerCase() === 'noaudiobosssfx366') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiobosssfx366') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioBossSfx366 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioBossSfx366 = {
      on: 0, off: 1, err: null, ver: 366, cap: 12, live: 0, timers: 0, listeners: 0, nodes: 0,
      playYewSlam: noop, playYewFling: noop, playYewRoar: noop,
      playSkelStrike: noop, playSkelRoar: noop, playRelicChime: noop, playRelicShimmer: noop,
      tick: noop,
      stats: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, peakLive: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioBossSfx366 = {
    on: 1, off: 0, err: null, ver: 366, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    played: { yewSlam: 0, yewFling: 0, yewRoar: 0, skel1: 0, skel2: 0, skel3: 0, skelRoar: 0, relicChime: 0, relicShimmer: 0 },
    events: { yewSlam: 0, yewFling: 0, skelStrike: 0, relicPickup: 0 },
    lastGain: 0, lastPan: 0, lastDist: -1, lastHit: 0, lastFlingScale: 1,
    relicNear: 0, relicDist: -1, underwater: 0, suppressed: null
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String(e && e.stack || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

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
  function sfxScale() {
    if (isMuted()) return 0;
    var SET = g('SET');
    if (!SET) return 0.8;
    var v = Number(SET.sfx);
    if (!isFinite(v)) return 0.8;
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
  function inOtherDim() {
    try { var d = WIN.__tardisDim347; if (d && d.active) return true; } catch (_) {}
    try { if (WIN.__tardisInside === true) return true; } catch (_) {}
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
  function guardReason() {
    if (!inGame()) return 'paused';
    if (sfxScale() <= 0) return 'muted';
    if (inOtherDim()) return 'dimension';
    return null;
  }

  // ---------------- shared noise & protective bus ----------------
  var noiseBuf = null, noiseAC = null;
  var busAC = null, busIn = null, busOut = null, uwLpf = null, busToMaster = false;

  function getNoise(AC) {
    if (noiseBuf && noiseAC === AC) return noiseBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36611;
    for (var i = 0; i < len; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = (s / 2147483648) - 1;
    }
    noiseBuf = b; noiseAC = AC;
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
      var uw = AC.createBiquadFilter();
      uw.type = 'lowpass'; uw.frequency.value = 18000; uw.Q.value = 0.6;
      var hpf = AC.createBiquadFilter();
      hpf.type = 'highpass'; hpf.frequency.value = 35; hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 3.2;
        comp.attack.value = 0.006; comp.release.value = 0.18;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass'; lpf.frequency.value = 7500; lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.95;
      uw.connect(hpf);
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      busAC = AC; busIn = uw; uwLpf = uw; busOut = out;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 5 : 4;
      return busIn;
    } catch (e) { ERR('bus', e); return dest; }
  }
  function applyUnderwater(AC) {
    var sub = isSubmerged();
    U.underwater = sub ? 1 : 0;
    if (uwLpf && busAC === AC) {
      try {
        var f = uwLpf.frequency;
        if (typeof f.setTargetAtTime === 'function') f.setTargetAtTime(sub ? 2600 : 18000, AC.currentTime || 0, 0.12);
        else f.value = sub ? 2600 : 18000;
      } catch (_) {}
    }
    return sub;
  }

  // ---------------- voice manager (strict cap <= 12) ----------------
  var vEnd = new Float64Array(CAP);
  var vCnt = 0;
  function prune(t) {
    var w = 0;
    for (var i = 0; i < vCnt; i++) {
      if (vEnd[i] > t) vEnd[w++] = vEnd[i];
    }
    vCnt = w;
    U.live = vCnt;
  }
  function takeVoice(AC, dur) {
    var t = AC.currentTime || 0;
    prune(t);
    if (vCnt >= CAP) { U.dropped++; return false; }
    vEnd[vCnt++] = t + dur + 0.05;
    U.live = vCnt;
    if (vCnt > U.peakLive) U.peakLive = vCnt;
    return true;
  }

  // ---------------- spatial ----------------
  var SP = { gain: 1, pan: 0, dist: -1 };
  function posOf(o) {
    if (!o) return null;
    if (o.position && typeof o.position.x === 'number') return o.position;
    if (o.g && o.g.position && typeof o.g.position.x === 'number') return o.g.position;
    if (typeof o.x === 'number' && typeof o.z === 'number') return o;
    return null;
  }
  function spatial(detail) {
    SP.gain = 1; SP.pan = 0; SP.dist = -1;
    try {
      var x, y, z, p = null;
      if (detail && typeof detail.x === 'number' && typeof detail.z === 'number') {
        x = detail.x; y = typeof detail.y === 'number' ? detail.y : 0; z = detail.z;
      } else if (detail) {
        p = posOf(detail.pos) || posOf(detail.position) || posOf(detail.boss) || posOf(detail.source);
        if (p) { x = p.x; y = p.y || 0; z = p.z; }
      }
      var P = g('P');
      if (x === undefined || !P || typeof P.x !== 'number') return SP;
      var dx = x - P.x, dz = z - P.z, dy = (y || 0) - (P.y || 0);
      var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      SP.dist = dist;
      SP.gain = dist <= 6 ? 1 : clamp(6 / dist, 0.06, 1) * (dist > 60 ? clamp(1 - (dist - 60) / 40, 0, 1) : 1);
      var yaw = typeof P.yaw === 'number' ? P.yaw : 0;
      var cam = g('camera');
      if (cam && cam.rotation && typeof cam.rotation.y === 'number' && typeof P.yaw !== 'number') yaw = cam.rotation.y;
      // right vector for yaw (forward = (-sin yaw, -cos yaw))
      var rx = Math.cos(yaw), rz = -Math.sin(yaw);
      var horiz = Math.sqrt(dx * dx + dz * dz);
      SP.pan = horiz > 0.5 ? clamp((dx * rx + dz * rz) / horiz, -1, 1) * 0.85 : 0;
    } catch (_) {}
    return SP;
  }
  function outChain(AC, gain, pan) {
    var bus = getBus(AC);
    applyUnderwater(AC);
    var gn = AC.createGain();
    gn.gain.value = gain;
    if (typeof AC.createStereoPanner === 'function') {
      var sp = AC.createStereoPanner();
      sp.pan.value = clamp(pan, -0.95, 0.95);
      gn.connect(sp); sp.connect(bus);
    } else {
      gn.connect(bus);
    }
    return gn;
  }

  // ---------------- synth primitives (each source = 1 voice) ----------------
  function envGain(AC, dest, t0, peak, atk, dur) {
    var e = AC.createGain();
    var p = e.gain;
    p.setValueAtTime(0.0001, t0);
    p.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + atk);
    p.exponentialRampToValueAtTime(0.0001, t0 + dur);
    e.connect(dest);
    return e;
  }
  // tone: oscillator with optional pitch glide
  function tone(AC, dest, o) {
    if (!takeVoice(AC, o.dur)) return;
    var t0 = (AC.currentTime || 0) + (o.delay || 0);
    var osc = AC.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(Math.max(10, o.f1), t0 + (o.glide || o.dur));
    var head = osc;
    if (o.filter) {
      var fl = AC.createBiquadFilter();
      fl.type = o.filter; fl.frequency.value = o.ff || 800; fl.Q.value = o.q || 1;
      osc.connect(fl); head = fl;
    }
    var e = envGain(AC, dest, t0, o.amp, o.atk || 0.005, o.dur);
    head.connect(e);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
  }
  // noise: filtered noise with optional filter sweep f0 -> f1 -> f2
  function noise(AC, dest, o) {
    if (!takeVoice(AC, o.dur)) return;
    var t0 = (AC.currentTime || 0) + (o.delay || 0);
    var src = AC.createBufferSource();
    src.buffer = getNoise(AC);
    src.loop = true;
    var fl = AC.createBiquadFilter();
    fl.type = o.filter || 'bandpass';
    fl.Q.value = o.q || 1;
    fl.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) {
      var mid = o.f2 ? t0 + o.dur * (o.mid || 0.45) : t0 + o.dur;
      fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), mid);
      if (o.f2) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.dur);
    }
    var e = envGain(AC, dest, t0, o.amp, o.atk || 0.004, o.dur);
    src.connect(fl); fl.connect(e);
    try { src.start(t0, Math.random() * 1.5); } catch (_) { src.start(t0); }
    src.stop(t0 + o.dur + 0.03);
  }

  // ---------------- begin a sound: returns destination or null ----------------
  function begin(detail, level) {
    var why = guardReason();
    U.suppressed = why;
    if (why) return null;
    var AC = getAC();
    if (!AC) { U.suppressed = 'no-audio'; return null; }
    var sp = spatial(detail);
    var gain = sfxScale() * level * sp.gain;
    U.lastGain = gain; U.lastPan = sp.pan; U.lastDist = sp.dist;
    if (gain <= 0.0005) { U.suppressed = 'far'; return null; }
    return { AC: AC, dest: outChain(AC, gain, sp.pan) };
  }

  // ---------------- Ancient Yew Elder Boss Treeman ----------------
  function playYewSlam(detail) {
    try {
      var s = begin(detail, 1.0);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // subterranean sub drop 46 -> 26 Hz
      tone(AC, d, { type: 'sine', f0: 46, f1: 26, glide: 0.55, amp: 0.95, atk: 0.006, dur: 1.25 });
      tone(AC, d, { type: 'triangle', f0: 92, f1: 48, glide: 0.3, amp: 0.28, atk: 0.004, dur: 0.5 });
      // heavy gnarled-timber crack
      noise(AC, d, { filter: 'bandpass', f0: 1500, f1: 520, q: 1.6, amp: 0.55, atk: 0.002, dur: 0.16 });
      tone(AC, d, { type: 'sawtooth', f0: 210, f1: 120, glide: 0.12, amp: 0.22, atk: 0.002, dur: 0.2, filter: 'lowpass', ff: 900, q: 2.5 });
      // initial earth thud body
      noise(AC, d, { filter: 'lowpass', f0: 420, f1: 120, q: 0.8, amp: 0.7, atk: 0.003, dur: 0.55 });
      // rolling soil / stone debris scatter
      for (var i = 0; i < 5; i++) {
        noise(AC, d, { filter: 'bandpass', f0: rnd(900, 2600), q: 3.5, amp: rnd(0.08, 0.18), atk: 0.002, dur: rnd(0.04, 0.09), delay: 0.12 + i * rnd(0.07, 0.13) });
      }
      U.played.yewSlam++;
      return true;
    } catch (e) { ERR('yewSlam', e); return false; }
  }

  function playYewFling(detail) {
    try {
      var scale = 1;
      if (detail && (typeof detail.vx === 'number' || typeof detail.vy === 'number' || typeof detail.vz === 'number')) {
        var vx = Number(detail.vx) || 0, vy = Number(detail.vy) || 0, vz = Number(detail.vz) || 0;
        var sp = Math.sqrt(vx * vx + vy * vy + vz * vz);
        scale = clamp(0.8 + sp / 60, 0.8, 1.35);
      }
      U.lastFlingScale = scale;
      var s = begin(detail, 0.9 * Math.min(scale, 1.2));
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // heavy two-hand trunk wrench: low timber groan + creak
      tone(AC, d, { type: 'sawtooth', f0: 78, f1: 58, glide: 0.35, amp: 0.32, atk: 0.03, dur: 0.42, filter: 'lowpass', ff: 380, q: 3 });
      noise(AC, d, { filter: 'bandpass', f0: 640, f1: 900, q: 6, amp: 0.2, atk: 0.02, dur: 0.3 });
      // violent rushing air-launch whoosh 180 -> 620 -> 140 Hz
      noise(AC, d, { filter: 'bandpass', f0: 180, f1: 620 * scale, f2: 140, mid: 0.4, q: 1.1, amp: 0.62, atk: 0.09, dur: 0.85 / Math.min(scale, 1.15), delay: 0.16 });
      noise(AC, d, { filter: 'highpass', f0: 900, f1: 2400, f2: 700, mid: 0.45, q: 0.7, amp: 0.16, atk: 0.12, dur: 0.7, delay: 0.18 });
      // launch body thump
      tone(AC, d, { type: 'sine', f0: 70, f1: 40, glide: 0.3, amp: 0.45, atk: 0.01, dur: 0.5, delay: 0.18 });
      U.played.yewFling++;
      return true;
    } catch (e) { ERR('yewFling', e); return false; }
  }

  function playYewRoar(detail) {
    try {
      var s = begin(detail, 0.95);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // deep ancient hollow wood-creak
      noise(AC, d, { filter: 'bandpass', f0: 420, f1: 760, f2: 380, mid: 0.5, q: 7, amp: 0.26, atk: 0.15, dur: 1.1 });
      tone(AC, d, { type: 'sawtooth', f0: 140, f1: 118, glide: 0.9, amp: 0.12, atk: 0.2, dur: 1.2, filter: 'bandpass', ff: 520, q: 5 });
      // primal resonant low-register groan 95 -> 62 Hz with formants
      tone(AC, d, { type: 'sawtooth', f0: 95, f1: 62, glide: 1.6, amp: 0.5, atk: 0.18, dur: 2.1, delay: 0.1, filter: 'lowpass', ff: 700, q: 2 });
      tone(AC, d, { type: 'sawtooth', f0: 96.5, f1: 63, glide: 1.6, amp: 0.22, atk: 0.2, dur: 2.0, delay: 0.1, filter: 'bandpass', ff: 260, q: 4 });
      tone(AC, d, { type: 'sine', f0: 47, f1: 31, glide: 1.8, amp: 0.4, atk: 0.25, dur: 2.2, delay: 0.1 });
      noise(AC, d, { filter: 'lowpass', f0: 600, f1: 260, q: 0.9, amp: 0.2, atk: 0.3, dur: 1.9, delay: 0.15 });
      U.played.yewRoar++;
      return true;
    } catch (e) { ERR('yewRoar', e); return false; }
  }

  // ---------------- Black Skeleton Boss ----------------
  function hitIndex(detail) {
    var h = 1;
    if (typeof detail === 'number') h = detail;
    else if (detail) {
      if (typeof detail.hit === 'number') h = detail.hit;
      else if (typeof detail.step === 'number') h = detail.step;
      else if (typeof detail.index === 'number') h = detail.index;
    }
    h = Math.round(h);
    return h === 2 ? 2 : h >= 3 ? 3 : 1;
  }
  function playSkelStrike(detail) {
    try {
      var hit = hitIndex(detail);
      U.lastHit = hit;
      var s = begin(detail && typeof detail === 'object' ? detail : null, hit === 3 ? 1.0 : 0.85);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      if (hit === 1) {
        // diagonal slash: fast heavy dark-iron blade whoosh + resonant steel ring
        noise(AC, d, { filter: 'bandpass', f0: 700, f1: 2600, f2: 500, mid: 0.45, q: 1.3, amp: 0.5, atk: 0.05, dur: 0.32 });
        tone(AC, d, { type: 'sine', f0: 620, amp: 0.2, atk: 0.003, dur: 0.9, delay: 0.12 });
        tone(AC, d, { type: 'sine', f0: 1180, amp: 0.14, atk: 0.003, dur: 0.7, delay: 0.12 });
        tone(AC, d, { type: 'sine', f0: 2450, amp: 0.08, atk: 0.002, dur: 0.45, delay: 0.12 });
        tone(AC, d, { type: 'sine', f0: 120, f1: 70, glide: 0.15, amp: 0.25, atk: 0.004, dur: 0.25, delay: 0.12 });
      } else if (hit === 2) {
        // reverse backhand cleave: sharper snapping steel-whip hiss + bone-rattle clack + tighter metallic bite
        noise(AC, d, { filter: 'bandpass', f0: 1800, f1: 4200, f2: 1400, mid: 0.35, q: 2.2, amp: 0.46, atk: 0.015, dur: 0.2 });
        noise(AC, d, { filter: 'bandpass', f0: 3200, q: 5, amp: 0.3, atk: 0.001, dur: 0.035, delay: 0.07 });
        noise(AC, d, { filter: 'bandpass', f0: 2100, q: 6, amp: 0.22, atk: 0.001, dur: 0.03, delay: 0.105 });
        noise(AC, d, { filter: 'bandpass', f0: 2700, q: 6, amp: 0.16, atk: 0.001, dur: 0.03, delay: 0.135 });
        tone(AC, d, { type: 'sine', f0: 1480, amp: 0.16, atk: 0.002, dur: 0.4, delay: 0.07 });
        tone(AC, d, { type: 'sine', f0: 2960, amp: 0.09, atk: 0.002, dur: 0.28, delay: 0.07 });
        tone(AC, d, { type: 'triangle', f0: 330, f1: 240, glide: 0.06, amp: 0.2, atk: 0.002, dur: 0.1, delay: 0.07 });
      } else {
        // leaping overhead execution slam: claymore ground-cleave boom
        noise(AC, d, { filter: 'bandpass', f0: 2400, f1: 600, q: 1.2, amp: 0.4, atk: 0.08, dur: 0.22 });
        tone(AC, d, { type: 'sine', f0: 55, f1: 30, glide: 0.6, amp: 0.95, atk: 0.005, dur: 1.3, delay: 0.2 });
        noise(AC, d, { filter: 'lowpass', f0: 500, f1: 110, q: 0.8, amp: 0.65, atk: 0.003, dur: 0.5, delay: 0.2 });
        // ringing black-iron shockwave
        tone(AC, d, { type: 'sine', f0: 410, amp: 0.2, atk: 0.003, dur: 1.4, delay: 0.2 });
        tone(AC, d, { type: 'sine', f0: 1103, amp: 0.12, atk: 0.003, dur: 1.0, delay: 0.2 });
        tone(AC, d, { type: 'sine', f0: 1877, amp: 0.07, atk: 0.002, dur: 0.7, delay: 0.2 });
        // stony spark shatter
        for (var i = 0; i < 4; i++) {
          noise(AC, d, { filter: 'bandpass', f0: rnd(2200, 5200), q: 6, amp: rnd(0.08, 0.16), atk: 0.001, dur: rnd(0.03, 0.07), delay: 0.22 + i * rnd(0.04, 0.08) });
        }
      }
      U.played['skel' + hit]++;
      return true;
    } catch (e) { ERR('skelStrike', e); return false; }
  }

  function playSkelRoar(detail) {
    try {
      var s = begin(detail, 0.85);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // hollow chilling bone-and-iron metallic screech-resonance (kept well under 6.5 kHz)
      tone(AC, d, { type: 'sawtooth', f0: 310, f1: 520, glide: 0.7, amp: 0.16, atk: 0.12, dur: 1.6, filter: 'bandpass', ff: 1900, q: 6 });
      tone(AC, d, { type: 'sawtooth', f0: 313, f1: 470, glide: 0.9, amp: 0.12, atk: 0.15, dur: 1.7, filter: 'bandpass', ff: 3100, q: 8 });
      tone(AC, d, { type: 'square', f0: 155, f1: 140, glide: 1.4, amp: 0.1, atk: 0.1, dur: 1.6, filter: 'bandpass', ff: 760, q: 5 });
      tone(AC, d, { type: 'sine', f0: 2360, f1: 2520, glide: 1.2, amp: 0.07, atk: 0.2, dur: 1.5 });
      noise(AC, d, { filter: 'bandpass', f0: 2800, f1: 4400, f2: 2200, mid: 0.4, q: 3, amp: 0.18, atk: 0.1, dur: 1.3 });
      // bone rattle tail
      for (var i = 0; i < 4; i++) {
        noise(AC, d, { filter: 'bandpass', f0: rnd(1600, 3000), q: 7, amp: 0.1, atk: 0.001, dur: 0.03, delay: 1.1 + i * 0.06 });
      }
      U.played.skelRoar++;
      return true;
    } catch (e) { ERR('skelRoar', e); return false; }
  }

  // ---------------- Juniper Moor Lucky Charm Relic ----------------
  var NOTE = { D4: 293.66, Fs4: 369.99, A4: 440.0, D5: 587.33, E5: 659.25, A5: 880.0, Fs6: 1479.98 };
  function harp(AC, d, f, amp, delay, dur) {
    tone(AC, d, { type: 'triangle', f0: f, amp: amp, atk: 0.004, dur: dur, delay: delay, filter: 'lowpass', ff: 4200, q: 0.7 });
    tone(AC, d, { type: 'sine', f0: f * 2.003, amp: amp * 0.28, atk: 0.003, dur: dur * 0.55, delay: delay });
  }
  function playRelicChime(detail) {
    try {
      var s = begin(detail && typeof detail === 'object' ? detail : null, 0.8);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // 4-note Celtic emerald harp bloom D4 -> F#4 -> A4 -> D5 -> E5, warm golden tail
      harp(AC, d, NOTE.D4, 0.34, 0.0, 2.6);
      harp(AC, d, NOTE.Fs4, 0.32, 0.16, 2.5);
      harp(AC, d, NOTE.A4, 0.32, 0.32, 2.5);
      harp(AC, d, NOTE.D5, 0.34, 0.48, 2.8);
      harp(AC, d, NOTE.E5, 0.3, 0.66, 3.0);
      // crystalline harmonic chord bloom + golden tail
      tone(AC, d, { type: 'sine', f0: NOTE.Fs6, amp: 0.06, atk: 0.25, dur: 2.6, delay: 0.6 });
      tone(AC, d, { type: 'sine', f0: NOTE.A5, amp: 0.09, atk: 0.3, dur: 2.8, delay: 0.6 });
      tone(AC, d, { type: 'sine', f0: NOTE.D4 / 2, amp: 0.12, atk: 0.3, dur: 3.0, delay: 0.5 });
      U.played.relicChime++;
      return true;
    } catch (e) { ERR('relicChime', e); return false; }
  }
  function playRelicShimmer(detail) {
    try {
      var s = begin(detail && typeof detail === 'object' ? detail : null, 0.32);
      if (!s) return false;
      var AC = s.AC, d = s.dest;
      // delicate emerald Celtic harmonic shimmer D5 / A5 / F#6 soft bell-harp swell
      tone(AC, d, { type: 'sine', f0: NOTE.D5, amp: 0.3, atk: 0.35, dur: 2.2 });
      tone(AC, d, { type: 'sine', f0: NOTE.A5, amp: 0.2, atk: 0.45, dur: 2.0, delay: 0.12 });
      tone(AC, d, { type: 'sine', f0: NOTE.Fs6, amp: 0.09, atk: 0.55, dur: 1.7, delay: 0.24 });
      U.played.relicShimmer++;
      return true;
    } catch (e) { ERR('relicShimmer', e); return false; }
  }

  // ---------------- relic proximity + enrage detection (500 ms) ----------------
  function isCharm(o) {
    if (!o) return false;
    var ud = o.userData;
    if (ud) {
      if (ud.isLuckyCharm === true || ud.luckyCharm === true) return true;
      if (ud.relicType === 'juniper_charm' || ud.kind366 === 'juniper_lucky_charm') return true;
    }
    return o.name === 'juniper_lucky_charm';
  }
  var WV = null;
  function worldPos(o) {
    try {
      if (typeof o.getWorldPosition === 'function') {
        var T3 = WIN.THREE;
        if (!WV && T3 && T3.Vector3) WV = new T3.Vector3();
        if (WV) { o.getWorldPosition(WV); return WV; }
      }
    } catch (_) {}
    return o.position || null;
  }
  var bestD = Infinity, bestPos = null, budget = 0;
  function scanObj(o, depth) {
    if (!o || budget <= 0 || depth > 6) return;
    budget--;
    if (o.visible === false) return;
    if (isCharm(o)) {
      var p = worldPos(o), P = g('P');
      if (p && P) {
        var dx = p.x - P.x, dy = (p.y || 0) - (P.y || 0), dz = p.z - P.z;
        var dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dd < bestD) { bestD = dd; bestPos = p; }
      }
    }
    var ch = o.children;
    if (ch) for (var i = 0; i < ch.length; i++) scanObj(ch[i], depth + 1);
  }
  function nearestCharm() {
    bestD = Infinity; bestPos = null;
    var P = g('P');
    if (!P || typeof P.x !== 'number') return null;
    try {
      var jp = WIN.__juniperCharmPos;
      if (jp) {
        var list = Array.isArray(jp) ? jp : [jp];
        for (var j = 0; j < list.length; j++) {
          var q = list[j];
          if (!q || typeof q.x !== 'number') continue;
          var ax = q.x - P.x, ay = (q.y || 0) - (P.y || 0), az = (q.z || 0) - P.z;
          var ad = Math.sqrt(ax * ax + ay * ay + az * az);
          if (ad < bestD) { bestD = ad; bestPos = q; }
        }
      }
    } catch (_) {}
    try {
      budget = 6000;
      var sc = g('scene');
      if (sc) scanObj(sc, 0);
      var dr = g('drops');
      if (dr && dr.length) {
        for (var k = 0; k < dr.length; k++) {
          var it = dr[k];
          if (it) { scanObj(it.mesh || it.g || it, 4); }
        }
      }
    } catch (e) { ERR('scan', e); }
    if (!bestPos) return null;
    NEAR.x = bestPos.x; NEAR.y = bestPos.y || 0; NEAR.z = bestPos.z;
    NEAR.dist = bestD;
    return NEAR;
  }
  var NEAR = { x: 0, y: 0, z: 0, dist: 0 };
  var nextShimmer = 0;

  // enrage tracking: fixed table, no per-tick allocation
  var E_CAP = 16;
  var eBoss = new Array(E_CAP), eSeen = new Uint8Array(E_CAP), eRoared = new Uint8Array(E_CAP), eCnt = 0;
  function bossKind(m) {
    if (!m) return 0;
    var gg = m.g || m;
    var ud = gg && gg.userData;
    if (ud && ud.bossType === 'yew') return 1;
    if (ud && ud.bossType === 'black_skeleton') return 2;
    if (m.bossType === 'yew' || m.yewBoss) return 1;
    if (m.bossType === 'black_skeleton' || m.blackSkeletonBoss) return 2;
    var k = m.kind ? String(m.kind).toLowerCase() : '';
    var sc = gg && gg.scale && typeof gg.scale.x === 'number' ? gg.scale.x : 1;
    var big = !!(m.isBoss || m.boss || (ud && ud.isBoss) || sc >= 2.0 || (typeof m.hp === 'number' && m.hp >= 22));
    if (k === 'yew_boss' || k === 'yew_elder_boss' || k === 'elder_treeman' || (k === 'treeman' && big)) return 1;
    if (k === 'black_skeleton_boss' || k === 'dark_skeleton_boss' || (k === 'skeleton' && (big || m.blackBoss))) return 2;
    return 0;
  }
  function checkEnrage(m) {
    var kind = bossKind(m);
    if (!kind || typeof m.hp !== 'number') return;
    var idx = -1;
    for (var i = 0; i < eCnt; i++) if (eBoss[i] === m) { idx = i; break; }
    if (idx < 0) {
      if (eCnt >= E_CAP) return;
      idx = eCnt++;
      eBoss[idx] = m; eSeen[idx] = 0; eRoared[idx] = 0;
    }
    var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : 40;
    if (m.hp <= 0) return;
    if (m.hp >= maxHp * 0.5) { eSeen[idx] = 1; return; }
    if (eSeen[idx] && !eRoared[idx]) {
      eRoared[idx] = 1;
      var det = ENR; det.boss = m;
      if (kind === 1) playYewRoar(det); else playSkelRoar(det);
      det.boss = null;
    }
  }
  var ENR = { boss: null };

  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
      var blocked = !!guardReason();
      // relic proximity shimmer
      var near = blocked ? null : nearestCharm();
      U.relicNear = near && near.dist <= 18 ? 1 : 0;
      U.relicDist = near ? near.dist : -1;
      var now = Date.now();
      if (U.relicNear && now >= nextShimmer) {
        if (playRelicShimmer(near)) nextShimmer = now + rnd(4000, 7000);
      }
      // phase-2 enrage roars
      var mb = g('mobs');
      if (mb && mb.length) {
        for (var i = 0; i < mb.length; i++) checkEnrage(mb[i]);
      }
      if (WIN.boss) checkEnrage(WIN.boss);
    } catch (e) { ERR('tick', e); }
  }

  // ---------------- events (window, matching glx-boss-souls-ani-365 dispatch) ----------------
  var L = [];
  function on(name, fn) {
    try {
      if (typeof WIN.addEventListener !== 'function') return;
      var h = function (ev) { try { fn(ev && ev.detail); } catch (e) { ERR(name, e); } };
      WIN.addEventListener(name, h);
      L.push([name, h]);
      U.listeners = L.length;
    } catch (_) {}
  }
  on('glx:boss-yew-slam', function (d) { U.events.yewSlam++; playYewSlam(d); });
  on('glx:boss-yew-fling', function (d) { U.events.yewFling++; playYewFling(d); });
  on('glx:boss-skel-strike', function (d) { U.events.skelStrike++; playSkelStrike(d); });
  on('glx:relic-pickup', function (d) { U.events.relicPickup++; playRelicChime(d); });
  on('glx:lucky-charm-pickup', function (d) { U.events.relicPickup++; playRelicChime(d); });

  U.playYewSlam = playYewSlam;
  U.playYewFling = playYewFling;
  U.playYewRoar = playYewRoar;
  U.playSkelStrike = playSkelStrike;
  U.playSkelRoar = playSkelRoar;
  U.playRelicChime = playRelicChime;
  U.playRelicShimmer = playRelicShimmer;
  U.tick = tick;
  U.stats = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, err: U.err, ver: 366, cap: CAP, live: U.live, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, nodes: U.nodes, routedTo: U.routedTo, ticks: U.ticks,
      played: U.played, events: U.events, lastGain: U.lastGain, lastPan: U.lastPan, lastDist: U.lastDist,
      lastHit: U.lastHit, lastFlingScale: U.lastFlingScale, relicNear: U.relicNear, relicDist: U.relicDist,
      underwater: U.underwater, suppressed: U.suppressed
    };
  };

  try {
    WIN.setInterval(tick, 500);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
