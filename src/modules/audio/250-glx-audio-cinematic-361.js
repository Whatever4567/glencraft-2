
/* GLX audio-cinematic-361: Dread Saucer 3D Spin Doppler + Low-Health Survival Pulse,
   TARDIS Console Living Hum + Cloister Bell danger cue, Living Scottish Village / Castle
   Courtyard / Forge ambiance, and Bridge & Lochside Jetty surface acoustics.
   Strictly additive module. Pure procedural WebAudio, zero external fetches, zero rAF,
   zero per-frame allocations, zero dynamic lights, strict voice cap <= 12.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Respects SET.sfx, SET.music, SET.muted, window.__nightUfo, and window.__c254 (real sheep untouched).
   Coexists with glx-tardis-audio-347, glx-rich-sfx-348, glx-night-ufo-audio,
   glx-clansman-highland-349, glx-weather-danger-audio-350 and glx-audio-immersion-351.
   Off-switches: ?noAudioCinematic361=1 (case-insensitive or bare ?noAudioCinematic361),
                 window.__noAudioCinematic361, localStorage.glen_noaudiocinematic361 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioCinematic361) return;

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
        if (k.toLowerCase() === 'noaudiocinematic361') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudiocinematic361') === '1'); } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioCinematic361 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioCinematic361 = {
      on: 0, off: 1, err: null, ver: 361, cap: 12, live: 0, peakLive: 0, dropped: 0,
      timers: 0, listeners: 0, nodes: 0, routedTo: null,
      saucerBed: 0, heartbeats: 0, tardisHum: 0, cloisterBells: 0,
      forgeRings: 0, cartDoors: 0, villageAir: 0, jettyCreaks: 0, bridgeRes: 0,
      tick: noop, playHeartbeat: noop, playCloisterBell: noop, playForgeRing: noop,
      playCartDoor: noop, playVillageAir: noop, playJettyCreak: noop, playBridgeResonance: noop,
      stopTimers: noop, status: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioCinematic361 = {
    on: 1, off: 0, err: null, ver: 361, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0,
    saucerBed: 0, saucerBedOn: 0, saucerDist: null, saucerDoppler: 1, saucerKind: null,
    heartbeats: 0, heartbeatOn: 0, bpm: 0, hpFrac: null,
    tardisHum: 0, tardisHumOn: 0, inside: 0,
    cloisterBells: 0, cloisterBlocked: 0, lastBellMs: -1e9,
    forgeRings: 0, cartDoors: 0, villageAir: 0, villageChecks: 0, villageNear: 0, villageUfoSkips: 0,
    jettyCreaks: 0, bridgeRes: 0, surface: null,
    wrapped: 0
  };

  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, lo, hi) {
    v = +v;
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : v > hi ? hi : v;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() {
    try { if (WIN.performance && typeof WIN.performance.now === 'function') return WIN.performance.now(); } catch (_) {}
    return Date.now();
  }

  // Lexical game globals (let/const AC, master, P, SET, hp, mobs, scene, T live in classic script scope)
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
  function isMuted() {
    var SET = g('SET');
    return !!(SET && (SET.muted === true || SET.muted === 1));
  }
  function getSfxScale() {
    if (isMuted()) return 0;
    var SET = g('SET');
    if (!SET) return 0.8;
    var v = Number(SET.sfx);
    if (!isFinite(v)) return 0.8;
    return v <= 0.001 ? 0 : clamp(v, 0, 2);
  }
  function getMusicScale() {
    if (isMuted()) return 0;
    var SET = g('SET');
    if (!SET) return 0.6;
    var v = Number(SET.music);
    if (!isFinite(v)) return 0.6;
    return v <= 0.001 ? 0 : clamp(v, 0, 2);
  }
  // Sustained ambience beds follow both sfx and music levels.
  function getBedScale() {
    var s = getSfxScale();
    if (s <= 0) return 0;
    var m = getMusicScale();
    if (m <= 0) return 0;
    return s * clamp(0.55 + 0.45 * m, 0.55, 1.25);
  }
  function isDead() {
    var d = g('dead');
    if (d === true) return true;
    var h = g('hp');
    if (typeof h === 'number' && h <= 0) return true;
    return false;
  }
  function inGame() {
    if (g('paused') || g('started') === false) return false;
    if (isDead()) return false;
    return true;
  }
  function isUfoBattleActive() {
    try {
      var n = WIN.__nightUfo;
      if (n && typeof n.isActive === 'function' && n.isActive()) return true;
    } catch (_) {}
    return false;
  }
  function isInsideTardis() {
    try {
      var d = WIN.__tardisDim347;
      if (d && d.active) return true;
      var t = WIN.__tbox;
      if (t && t.inside && d && d.active) return true;
    } catch (_) {}
    return false;
  }
  function getDayPhase() {
    try {
      var dc = g('dayClock');
      var cyc = g('CYCLE') || 360;
      var nightFlag = g('isNight');
      if (typeof dc === 'number' && isFinite(dc) && cyc > 0) {
        var p = ((dc % cyc) + cyc) % cyc / cyc;
        var ang = p * Math.PI * 2;
        var sh = Math.sin(ang) + 0.2;
        var rising = Math.cos(ang) >= 0;
        if (sh >= -0.18 && sh <= 0.48 && rising) return 'dawn';
        if (sh >= -0.18 && sh <= 0.48 && !rising) return 'dusk';
        if (sh < -0.05) return 'night';
        return 'day';
      }
      if (nightFlag) return 'night';
    } catch (_) {}
    return 'day';
  }
  U.getDayPhase = getDayPhase;

  // Listener position: inside the TARDIS interior the player coords are interior-local,
  // so use the exterior TARDIS position for overworld proximity.
  function listenerPos() {
    var P = g('P');
    if (!P) return null;
    if (isInsideTardis()) {
      try {
        var d = WIN.__tardisDim347;
        if (d && d.extPos && isFinite(d.extPos.x)) return { x: d.extPos.x, y: d.extPos.y, z: d.extPos.z, yaw: 0 };
        var t = WIN.__tbox;
        if (t && t.S && t.S.on) return { x: t.S.x, y: t.S.y, z: t.S.z, yaw: 0 };
      } catch (_) {}
    }
    return { x: P.x, y: P.y, z: P.z, yaw: P.yaw || 0 };
  }

  // ---------------- shared buffers & protective bus ----------------
  var resAC = null, pinkBuf = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;

  function getPink(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.4);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 61803, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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
    pinkBuf = b;
    resAC = AC;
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
      var hpf = AC.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.value = 35;
      hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 3.2;
        comp.attack.value = 0.008;
        comp.release.value = 0.16;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 7500;
      lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.92;
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      busAC = AC; busIn = hpf; busOut = out;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      return busIn;
    } catch (e) {
      ERR('bus', e);
      return dest;
    }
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
    if (v && v.nodes) {
      for (var i = 0; i < v.nodes.length; i++) {
        try { v.nodes[i].disconnect(); } catch (_) {}
      }
      v.nodes.length = 0;
    }
    U.live = live.length;
  }
  function prune(now) {
    for (var i = live.length - 1; i >= 0; i--) {
      if (!live[i].bed && live[i].end <= now) release(live[i]);
    }
    U.live = live.length;
  }
  function allocVoice(AC, dur, bed) {
    var now = AC.currentTime || 0;
    prune(now);
    if (live.length >= CAP) { U.dropped++; return null; }
    var v = { end: bed ? Infinity : now + Math.max(0.08, dur) + 0.06, nodes: [], bed: !!bed };
    live.push(v);
    U.live = live.length;
    if (live.length > U.peakLive) U.peakLive = live.length;
    if (!bed) {
      try { WIN.setTimeout(function () { release(v); }, Math.max(60, (v.end - now) * 1000 + 80)); } catch (_) {}
    }
    return v;
  }

  function schedTone(AC, v, dest, type, f0, f1, t0, dur, peak, atk) {
    var o = AC.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + Math.max(0.01, dur));
    var gn = AC.createGain();
    var a = Math.min(atk || 0.008, dur * 0.4);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    o.connect(gn);
    gn.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
    v.nodes.push(o, gn);
    return o;
  }
  function schedPink(AC, v, dest, filterType, f0, f1, q, t0, dur, peak, atk) {
    var src = AC.createBufferSource();
    src.buffer = getPink(AC);
    src.loop = true;
    var flt = AC.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(Math.max(30, f0), t0);
    if (f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + Math.max(0.01, dur));
    flt.Q.value = q || 1.2;
    var gn = AC.createGain();
    var a = Math.min(atk || 0.006, dur * 0.35);
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(a + 0.015, dur));
    src.connect(flt);
    flt.connect(gn);
    gn.connect(dest);
    src.start(t0, Math.random() * 1.4);
    src.stop(t0 + dur + 0.04);
    v.nodes.push(src, flt, gn);
    return src;
  }

  // ============================================================================
  // SYSTEM 1A: DREAD SAUCER 3D SPIN DOPPLER BED
  // ============================================================================
  var saucerBed = null;      // { v, AC, gain, pan, lp, oscs:[], base:[] }
  var ufoCache = null, ufoCacheMs = -1e9;

  function findNightUfoGroup() {
    var t = nowMs();
    if (ufoCache && ufoCache.parent && t - ufoCacheMs < 4000) return ufoCache;
    ufoCacheMs = t;
    ufoCache = null;
    try {
      var sc = g('scene');
      if (!sc && WIN.scene) sc = WIN.scene;
      var ch = sc && sc.children;
      if (ch) {
        for (var i = 0; i < ch.length; i++) {
          if (ch[i] && ch[i].name === 'glx_night_ufo') { ufoCache = ch[i]; break; }
        }
      }
    } catch (_) {}
    return ufoCache;
  }

  // Returns { x, y, z, kind, battle } or null
  function findSaucer() {
    try {
      var n = WIN.__nightUfo;
      var battle = false;
      if (n && typeof n.stats === 'function') { try { battle = !!n.stats().ufoActive; } catch (_) {} }
      if (!battle && n && typeof n.isActive === 'function') { try { battle = !!n.isActive(); } catch (_) {} }
      if (battle) {
        var grp = findNightUfoGroup();
        if (grp && grp.visible !== false && grp.position) {
          return { x: grp.position.x, y: grp.position.y, z: grp.position.z, kind: 'night', battle: true };
        }
      }
      var s = WIN.__spawnSaucer357;
      if (s && s.placed && s.pos && (!s.group || (s.group.visible !== false && s.group.parent))) {
        return { x: s.pos.x, y: s.pos.y, z: s.pos.z, kind: 'spawn', battle: false };
      }
    } catch (e) { ERR('findSaucer', e); }
    return null;
  }
  U.findSaucer = findSaucer;

  function startSaucerBed(AC) {
    if (saucerBed) return saucerBed;
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var gain = AC.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      lp.Q.value = 0.7;
      var pan = makePanner(AC, 0, bus);
      lp.connect(gain);
      gain.connect(pan);
      v.nodes.push(gain, lp);
      if (pan !== bus) v.nodes.push(pan);

      // rotor throb: amplitude LFO synced to the slow hull spin (~0.62 rad/s -> blade pass pulse)
      var throb = AC.createGain();
      throb.gain.value = 0.62;
      throb.connect(lp);
      var lfo = AC.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.74;
      var lfoDepth = AC.createGain();
      lfoDepth.gain.value = 0.34;
      lfo.connect(lfoDepth);
      lfoDepth.connect(throb.gain);
      lfo.start(now);
      v.nodes.push(throb, lfo, lfoDepth);

      var base = [43.5, 87.0, 131.0, 311.0, 466.5];
      var types = ['sine', 'sine', 'triangle', 'sine', 'sine'];
      var lv = [0.9, 0.42, 0.16, 0.07, 0.04];
      var oscs = [];
      for (var i = 0; i < base.length; i++) {
        var o = AC.createOscillator();
        o.type = types[i];
        o.frequency.value = base[i];
        var og = AC.createGain();
        og.gain.value = lv[i];
        o.connect(og);
        og.connect(throb);
        o.start(now);
        oscs.push(o);
        v.nodes.push(o, og);
      }
      // slow metallic shimmer beating between two close partials
      var sh = AC.createOscillator();
      sh.type = 'sine';
      sh.frequency.value = 313.6;
      var shg = AC.createGain();
      shg.gain.value = 0.035;
      sh.connect(shg);
      shg.connect(lp);
      sh.start(now);
      v.nodes.push(sh, shg);

      saucerBed = { v: v, AC: AC, gain: gain, pan: pan, lp: lp, oscs: oscs, base: base, sh: sh };
      U.saucerBed++;
      U.saucerBedOn = 1;
      return saucerBed;
    } catch (e) {
      ERR('saucerBed', e);
      release(v);
      return null;
    }
  }
  function stopSaucerBed() {
    if (!saucerBed) return;
    var b = saucerBed;
    saucerBed = null;
    U.saucerBedOn = 0;
    try {
      var now = b.AC.currentTime || 0;
      b.gain.gain.setTargetAtTime ? b.gain.gain.setTargetAtTime(0.0001, now, 0.25) : (b.gain.gain.value = 0.0001);
      var all = b.oscs.concat([b.sh]);
      for (var i = 0; i < all.length; i++) { try { all[i].stop(now + 1.2); } catch (_) {} }
      for (var j = 0; j < b.v.nodes.length; j++) {
        var nd = b.v.nodes[j];
        if (nd && typeof nd.stop === 'function' && all.indexOf(nd) < 0) { try { nd.stop(now + 1.2); } catch (_) {} }
      }
    } catch (_) {}
    var vv = b.v;
    try { WIN.setTimeout(function () { release(vv); }, 1300); } catch (_) { release(vv); }
  }

  var prevSaucer = null, prevSaucerMs = 0, prevListener = null;
  function updateSaucer(AC) {
    var s = findSaucer();
    var L = listenerPos();
    var scale = getBedScale();
    if (!s || !L || !AC || scale <= 0 || g('started') === false) {
      stopSaucerBed();
      prevSaucer = null;
      U.saucerDist = null;
      return;
    }
    var dx = s.x - L.x, dy = s.y - L.y, dz = s.z - L.z;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    U.saucerDist = +dist.toFixed(2);
    U.saucerKind = s.kind;
    var range = s.battle ? 72 : 58;
    if (!(dist < range)) { stopSaucerBed(); prevSaucer = null; return; }

    // radial velocity (positive = closing) -> Doppler ratio
    var t = nowMs();
    var dop = 1;
    if (prevSaucer && prevListener && t > prevSaucerMs) {
      var dt = (t - prevSaucerMs) / 1000;
      if (dt > 0.05 && dt < 3) {
        var pd = Math.sqrt(Math.pow(prevSaucer.x - prevListener.x, 2) + Math.pow(prevSaucer.y - prevListener.y, 2) + Math.pow(prevSaucer.z - prevListener.z, 2));
        var closing = (pd - dist) / dt;
        dop = clamp(1 + closing / 343 * 1.6, 0.94, 1.07);
      }
    }
    prevSaucer = { x: s.x, y: s.y, z: s.z };
    prevListener = { x: L.x, y: L.y, z: L.z };
    prevSaucerMs = t;
    U.saucerDoppler = +dop.toFixed(4);

    var b = startSaucerBed(AC);
    if (!b) return;
    var prox = clamp(1 - dist / range, 0, 1);
    var lvl = (s.battle ? 0.085 : 0.05) * prox * prox * scale;
    if (isInsideTardis()) lvl *= 0.45;
    setParam(b.gain.gain, Math.max(0.0001, lvl), AC, 0.3);
    // bearing relative to player facing -> stereo pan
    var rel = Math.atan2(dx, dz) - (L.yaw || 0) + Math.PI;
    var pan = clamp(-Math.sin(rel) * 0.85, -0.9, 0.9);
    if (b.pan && b.pan.pan) setParam(b.pan.pan, pan, AC, 0.2);
    for (var i = 0; i < b.oscs.length; i++) setParam(b.oscs[i].frequency, b.base[i] * dop, AC, 0.25);
    setParam(b.sh.frequency, 313.6 * dop, AC, 0.25);
    // closer = slightly brighter metallic top
    setParam(b.lp.frequency, 900 + 1700 * prox, AC, 0.4);
  }

  // ============================================================================
  // SYSTEM 1B: LOW-HEALTH SURVIVAL DOUBLE HEARTBEAT
  // ============================================================================
  var nextBeatMs = 0;
  function healthFrac() {
    var h = g('hp');
    if (typeof h !== 'number' || !isFinite(h)) return null;
    return h / 20;
  }
  function playHeartbeat(intensity, scaleOverride) {
    var AC = getAC();
    var sfx = scaleOverride != null ? scaleOverride : getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 0.75);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      lp.Q.value = 0.8;
      lp.connect(bus);
      v.nodes.push(lp);
      var it = clamp(intensity == null ? 0.5 : intensity, 0, 1);
      var lvl = 0.1 * (0.85 + 0.3 * it) * sfx;   // ~ -20 dB
      // lub
      schedTone(AC, v, lp, 'sine', 64, 52, now, 0.17, lvl, 0.012);
      schedTone(AC, v, lp, 'sine', 128, 104, now, 0.09, lvl * 0.18, 0.01);
      schedPink(AC, v, lp, 'lowpass', 160, 90, 0.7, now, 0.08, lvl * 0.25, 0.006);
      // dub
      var t2 = now + 0.24;
      schedTone(AC, v, lp, 'sine', 76, 58, t2, 0.14, lvl * 0.78, 0.01);
      schedTone(AC, v, lp, 'sine', 150, 116, t2, 0.07, lvl * 0.12, 0.008);
      U.heartbeats++;
      return true;
    } catch (e) {
      ERR('heartbeat', e);
      release(v);
      return false;
    }
  }
  U.playHeartbeat = playHeartbeat;

  function updateHeartbeat() {
    var f = healthFrac();
    U.hpFrac = f == null ? null : +f.toFixed(3);
    var low = f != null && f <= 0.25 && f > 0 && inGame() && getSfxScale() > 0;
    if (!low) { U.heartbeatOn = 0; nextBeatMs = 0; U.bpm = 0; return; }
    U.heartbeatOn = 1;
    var danger = clamp((0.25 - f) / 0.25, 0, 1);
    if (isUfoBattleActive()) danger = clamp(danger + 0.25, 0, 1);
    var bpm = 56 + 40 * danger;
    U.bpm = +bpm.toFixed(1);
    var t = nowMs();
    if (!nextBeatMs || t >= nextBeatMs) {
      playHeartbeat(danger);
      nextBeatMs = t + 60000 / bpm;
    }
  }

  // ============================================================================
  // SYSTEM 2: TARDIS CONSOLE LIVING HUM + CLOISTER BELL
  // ============================================================================
  var humBed = null;
  function startHum(AC) {
    if (humBed) return humBed;
    var v = allocVoice(AC, 0, true);
    if (!v) return null;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var gain = AC.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      lp.Q.value = 0.7;
      lp.connect(gain);
      gain.connect(bus);
      v.nodes.push(gain, lp);

      // gentle time-rotor pulse (~0.52 Hz rise and fall)
      var rotor = AC.createGain();
      rotor.gain.value = 0.7;
      rotor.connect(lp);
      var lfo = AC.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.52;
      var ld = AC.createGain();
      ld.gain.value = 0.26;
      lfo.connect(ld);
      ld.connect(rotor.gain);
      lfo.start(now);
      v.nodes.push(rotor, lfo, ld);

      var freqs = [61.5, 82.0, 123.0, 164.2, 246.0];
      var types = ['sine', 'sine', 'triangle', 'sine', 'sine'];
      var lv = [0.55, 0.8, 0.22, 0.3, 0.07];
      var oscs = [];
      for (var i = 0; i < freqs.length; i++) {
        var o = AC.createOscillator();
        o.type = types[i];
        o.frequency.value = freqs[i] * (i === 3 ? 1.0025 : 1);
        var og = AC.createGain();
        og.gain.value = lv[i];
        o.connect(og);
        og.connect(i < 2 ? lp : rotor);
        o.start(now);
        oscs.push(o);
        v.nodes.push(o, og);
      }
      // warm wooden room resonance: very soft low-mid air
      var air = AC.createBufferSource();
      air.buffer = getPink(AC);
      air.loop = true;
      var ab = AC.createBiquadFilter();
      ab.type = 'bandpass';
      ab.frequency.value = 240;
      ab.Q.value = 1.4;
      var ag = AC.createGain();
      ag.gain.value = 0.12;
      air.connect(ab); ab.connect(ag); ag.connect(lp);
      air.start(now);
      v.nodes.push(air, ab, ag);

      humBed = { v: v, AC: AC, gain: gain, oscs: oscs, stops: oscs.concat([lfo, air]) };
      U.tardisHum++;
      U.tardisHumOn = 1;
      return humBed;
    } catch (e) {
      ERR('hum', e);
      release(v);
      return null;
    }
  }
  function stopHum() {
    if (!humBed) return;
    var b = humBed;
    humBed = null;
    U.tardisHumOn = 0;
    try {
      var now = b.AC.currentTime || 0;
      setParam(b.gain.gain, 0.0001, b.AC, 0.3);
      for (var i = 0; i < b.stops.length; i++) { try { b.stops[i].stop(now + 1.4); } catch (_) {} }
    } catch (_) {}
    var vv = b.v;
    try { WIN.setTimeout(function () { release(vv); }, 1500); } catch (_) { release(vv); }
  }
  function updateHum(AC) {
    var inside = isInsideTardis();
    U.inside = inside ? 1 : 0;
    var scale = getBedScale();
    if (!inside || !AC || scale <= 0 || g('started') === false) { stopHum(); return; }
    var b = startHum(AC);
    if (!b) return;
    setParam(b.gain.gain, 0.05 * scale, AC, 0.6);
  }

  var BELL_COOLDOWN_MS = 35000;
  function nearTardis() {
    if (isInsideTardis()) return true;
    try {
      var t = WIN.__tbox;
      var P = g('P');
      if (t && t.S && t.S.on && P) {
        return Math.hypot(P.x - t.S.x, P.z - t.S.z) < 18 && Math.abs(P.y - t.S.y) < 14;
      }
    } catch (_) {}
    return false;
  }
  U.nearTardis = nearTardis;

  function playCloisterBell(force) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var t = nowMs();
    if (!force && t - U.lastBellMs < BELL_COOLDOWN_MS) { U.cloisterBlocked++; return false; }
    var v = allocVoice(AC, 9.5);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;
      lp.Q.value = 0.7;
      lp.connect(bus);
      v.nodes.push(lp);
      var lvl = 0.16 * sfx;
      // warm inharmonic bronze partials 148 / 296 / 442 / 710 Hz with long lush decay
      var parts = [
        { f: 74.0, a: 0.35, d: 8.6 },
        { f: 148.0, a: 1.0, d: 8.0 },
        { f: 296.0, a: 0.55, d: 6.2 },
        { f: 442.0, a: 0.34, d: 4.6 },
        { f: 710.0, a: 0.16, d: 3.0 },
        { f: 149.1, a: 0.45, d: 7.6 }   // slow beating shimmer of the bronze
      ];
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        schedTone(AC, v, lp, 'sine', p.f, p.f * 0.998, now, p.d, lvl * p.a, 0.006);
      }
      // soft felt-clapper strike body (no hiss)
      schedPink(AC, v, lp, 'bandpass', 520, 300, 1.6, now, 0.07, lvl * 0.22, 0.003);
      // interior hall reflection
      schedTone(AC, v, lp, 'sine', 148.0, 147.6, now + 0.19, 5.5, lvl * 0.16, 0.05);
      U.lastBellMs = t;
      U.cloisterBells++;
      return true;
    } catch (e) {
      ERR('bell', e);
      release(v);
      return false;
    }
  }
  U.playCloisterBell = playCloisterBell;

  function saucerOverhead() {
    var s = findSaucer();
    var L = listenerPos();
    if (!s || !L || !s.battle) return false;
    return Math.hypot(s.x - L.x, s.z - L.z) < 42;
  }
  function updateBell() {
    if (!inGame() || getSfxScale() <= 0) return;
    if (!nearTardis()) return;
    var f = healthFrac();
    var crit = f != null && f <= 0.25 && f > 0;
    if (saucerOverhead() || crit) playCloisterBell(false);
  }

  // ============================================================================
  // SYSTEM 3: LIVING SCOTTISH VILLAGE, CASTLE COURTYARD & FORGE AMBIANCE
  // ============================================================================
  function clansmenNear(radius) {
    var P = g('P');
    var mobs = g('mobs');
    var n = 0, cx = 0, cz = 0;
    if (!P || !mobs || typeof mobs.length !== 'number') return { n: 0 };
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (!m || m.kind !== 'clansman' || !m.g || !m.g.position) continue;
      if (typeof m.hp === 'number' && m.hp <= 0) continue;
      var p = m.g.position;
      if (Math.hypot(p.x - P.x, p.z - P.z) <= radius && Math.abs(p.y - P.y) < 10) { n++; cx += p.x; cz += p.z; }
    }
    return n ? { n: n, x: cx / n, z: cz / n } : { n: 0 };
  }

  function playForgeRing(panOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 2.2);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var side = Math.random() < 0.5 ? -1 : 1;
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : side * rnd(0.35, 0.8);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      // distance damping: distant, soft, warm
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3400;
      lp.Q.value = 0.7;
      lp.connect(pn);
      v.nodes.push(lp);
      var lvl = 0.075 * sfx;
      var hits = Math.random() < 0.45 ? 2 : 1;
      for (var h = 0; h < hits; h++) {
        var t0 = now + h * rnd(0.42, 0.58);
        var k = h === 0 ? 1 : 0.8;
        var base = rnd(0.985, 1.015);
        schedTone(AC, v, lp, 'sine', 1046 * base, 1044 * base, t0, 1.35, lvl * 0.55 * k, 0.002);
        schedTone(AC, v, lp, 'sine', 1568 * base, 1565 * base, t0, 0.95, lvl * 0.3 * k, 0.002);
        schedTone(AC, v, lp, 'sine', 2637 * base, 2630 * base, t0, 0.55, lvl * 0.12 * k, 0.002);
        schedTone(AC, v, lp, 'sine', 523 * base, 520 * base, t0, 0.5, lvl * 0.25 * k, 0.003);
        schedPink(AC, v, lp, 'bandpass', 2400, 1500, 2.2, t0, 0.025, lvl * 0.35 * k, 0.0015);
        // anvil body thud
        schedTone(AC, v, lp, 'sine', 190, 150, t0, 0.09, lvl * 0.3 * k, 0.003);
      }
      U.forgeRings++;
      return true;
    } catch (e) {
      ERR('forge', e);
      release(v);
      return false;
    }
  }
  U.playForgeRing = playForgeRing;

  function playCartDoor(panOverride) {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 1.8);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var side = Math.random() < 0.5 ? -1 : 1;
      var pan = panOverride != null ? clamp(panOverride, -0.9, 0.9) : side * rnd(0.3, 0.75);
      var pn = makePanner(AC, pan, bus);
      if (pn !== bus) v.nodes.push(pn);
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      lp.Q.value = 0.7;
      lp.connect(pn);
      v.nodes.push(lp);
      var lvl = 0.06 * sfx;
      if (Math.random() < 0.5) {
        // distant wooden cart: rolling rumble + axle groan + a couple of wheel knocks
        schedPink(AC, v, lp, 'lowpass', 220, 140, 0.8, now, 1.3, lvl * 0.7, 0.35);
        var o = AC.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(rnd(150, 175), now + 0.2);
        o.frequency.linearRampToValueAtTime(rnd(118, 135), now + 1.1);
        var og = AC.createGain();
        og.gain.setValueAtTime(0.0001, now + 0.2);
        og.gain.linearRampToValueAtTime(lvl * 0.35, now + 0.5);
        og.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
        o.connect(og); og.connect(lp);
        o.start(now + 0.2); o.stop(now + 1.25);
        v.nodes.push(o, og);
        for (var i = 0; i < 3; i++) {
          schedTone(AC, v, lp, 'sine', rnd(120, 160), 90, now + 0.15 + i * rnd(0.28, 0.36), 0.08, lvl * 0.4, 0.004);
        }
      } else {
        // soft distant wooden door: hinge groan then latch knock
        var d = AC.createOscillator();
        d.type = 'sawtooth';
        d.frequency.setValueAtTime(rnd(210, 240), now);
        d.frequency.linearRampToValueAtTime(rnd(150, 175), now + 0.55);
        var df = AC.createBiquadFilter();
        df.type = 'bandpass';
        df.frequency.value = 420;
        df.Q.value = 3.0;
        var dg = AC.createGain();
        dg.gain.setValueAtTime(0.0001, now);
        dg.gain.linearRampToValueAtTime(lvl * 0.4, now + 0.12);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
        d.connect(df); df.connect(dg); dg.connect(lp);
        d.start(now); d.stop(now + 0.66);
        v.nodes.push(d, df, dg);
        schedTone(AC, v, lp, 'sine', 165, 120, now + 0.66, 0.16, lvl * 0.7, 0.004);
        schedPink(AC, v, lp, 'lowpass', 600, 300, 0.8, now + 0.66, 0.05, lvl * 0.4, 0.002);
      }
      U.cartDoors++;
      return true;
    } catch (e) {
      ERR('cart', e);
      release(v);
      return false;
    }
  }
  U.playCartDoor = playCartDoor;

  function playVillageAir() {
    var AC = getAC();
    var scale = getBedScale();
    if (!AC || scale <= 0) return false;
    var dur = rnd(3.2, 4.4);
    var v = allocVoice(AC, dur + 0.2);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var lvl = 0.028 * scale;
      schedPink(AC, v, bus, 'bandpass', 260, 340, 0.9, now, dur, lvl, dur * 0.4);
      schedPink(AC, v, bus, 'lowpass', 180, 140, 0.7, now, dur, lvl * 0.8, dur * 0.45);
      // faint warm hearth-smoke tone of a settled glen
      schedTone(AC, v, bus, 'sine', 98, 99, now, dur, lvl * 0.35, dur * 0.45);
      U.villageAir++;
      return true;
    } catch (e) {
      ERR('villageAir', e);
      release(v);
      return false;
    }
  }
  U.playVillageAir = playVillageAir;

  var nextForgeMs = 0, nextCartMs = 0, nextAirMs = 0;
  function villageTick() {
    U.villageChecks++;
    var P = g('P');
    if (!P || !inGame() || isInsideTardis()) { U.villageNear = 0; return false; }
    if (P.y < -6) { U.villageNear = 0; return false; }
    var ph = getDayPhase();
    if (ph !== 'day' && ph !== 'dawn') { U.villageNear = 0; return false; }
    if (isUfoBattleActive()) { U.villageUfoSkips++; U.villageNear = 0; return false; }
    var c = clansmenNear(24);
    var near = c.n >= 2;
    U.villageNear = near ? c.n : 0;
    if (!near) return false;
    if (getSfxScale() <= 0) return false;
    var t = nowMs();
    if (!nextForgeMs) nextForgeMs = t + rnd(6000, 14000);
    if (!nextCartMs) nextCartMs = t + rnd(9000, 20000);
    if (!nextAirMs) nextAirMs = t + 1000;
    var played = false;
    if (t >= nextForgeMs) { played = playForgeRing() || played; nextForgeMs = t + rnd(18000, 35000); }
    if (t >= nextCartMs) { played = playCartDoor() || played; nextCartMs = t + rnd(16000, 32000); }
    if (t >= nextAirMs) { played = playVillageAir() || played; nextAirMs = t + rnd(14000, 24000); }
    return played;
  }
  U.villageTick = villageTick;

  // ============================================================================
  // SYSTEM 4: BRIDGE & LOCHSIDE JETTY SURFACE ACOUSTICS
  // ============================================================================
  function getBSafe(x, y, z) {
    try {
      var f = g('getB');
      if (typeof f === 'function') return f(x, y, z);
    } catch (_) {}
    return undefined;
  }
  function waterNearBelow(P) {
    var T = g('T');
    if (!T) return false;
    var x = Math.floor(P.x), z = Math.floor(P.z), y0 = Math.floor(P.y);
    for (var dy = 1; dy <= 4; dy++) {
      if (getBSafe(x, y0 - dy, z) === T.WATER) return true;
      for (var s = 0; s < 4; s++) {
        var ox = s === 0 ? 1 : s === 1 ? -1 : 0, oz = s === 2 ? 1 : s === 3 ? -1 : 0;
        if (getBSafe(x + ox, y0 - dy, z + oz) === T.WATER) return true;
      }
    }
    return false;
  }
  // Returns 'jetty' | 'bridge' | null
  function detectSurface() {
    var P = g('P');
    if (!P || isInsideTardis()) return null;
    try {
      var lm = WIN.__landmarks350 || WIN.__landmarks347;
      if (lm && typeof lm.stats === 'function') {
        var st = lm.stats();
        var list = st && st.landmarks;
        if (list) {
          for (var i = 0; i < list.length; i++) {
            var L = list[i];
            if (!L) continue;
            var d = Math.hypot(L.x - P.x, L.z - P.z);
            if (L.type === 'lochside_oak_jetty' && d < 6.2 && Math.abs(P.y - L.y) < 3.0) return 'jetty';
            if (L.type === 'stone_packhorse_bridge' && d < 5.4 && Math.abs(P.y - L.y) < 3.2) return 'bridge';
          }
        }
      }
    } catch (_) {}
    try {
      var T = g('T');
      if (T) {
        var below = getBSafe(Math.floor(P.x), Math.floor(P.y - 0.25), Math.floor(P.z));
        if (below === T.PLANKS && waterNearBelow(P)) return 'jetty';
        if ((below === T.COBBLE || below === T.STONEBRICK || below === T.MOSSYBRICK) && waterNearBelow(P)) return 'bridge';
      }
    } catch (_) {}
    return null;
  }
  U.detectSurface = detectSurface;

  function playJettyCreak() {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 0.9);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, rnd(-0.3, 0.3), bus);
      if (pn !== bus) v.nodes.push(pn);
      var lvl = 0.07 * sfx;
      // weathered oak plank: stick-slip groan through a woody resonance
      var o = AC.createOscillator();
      o.type = 'sawtooth';
      var f0 = rnd(170, 230);
      o.frequency.setValueAtTime(f0, now);
      o.frequency.linearRampToValueAtTime(f0 * rnd(0.72, 0.84), now + 0.34);
      var bp = AC.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rnd(380, 520);
      bp.Q.value = 3.4;
      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      var og = AC.createGain();
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(lvl * 0.55, now + 0.05);
      og.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      o.connect(bp); bp.connect(lp); lp.connect(og); og.connect(pn);
      o.start(now); o.stop(now + 0.44);
      v.nodes.push(o, bp, lp, og);
      // hollow plank knock over water
      schedTone(AC, v, pn, 'sine', rnd(128, 150), 96, now, 0.16, lvl * 0.8, 0.004);
      schedTone(AC, v, pn, 'sine', rnd(250, 290), 210, now, 0.09, lvl * 0.25, 0.003);
      // soft loch lap under the boards
      schedPink(AC, v, pn, 'bandpass', 520, 380, 1.1, now + 0.05, 0.45, lvl * 0.22, 0.12);
      U.jettyCreaks++;
      return true;
    } catch (e) {
      ERR('jetty', e);
      release(v);
      return false;
    }
  }
  U.playJettyCreak = playJettyCreak;

  function playBridgeResonance() {
    var AC = getAC();
    var sfx = getSfxScale();
    if (!AC || sfx <= 0) return false;
    var v = allocVoice(AC, 1.3);
    if (!v) return false;
    try {
      var now = AC.currentTime || 0;
      var bus = getBus(AC);
      var pn = makePanner(AC, rnd(-0.2, 0.2), bus);
      if (pn !== bus) v.nodes.push(pn);
      var lvl = 0.075 * sfx;
      // stone footfall on the cobbled deck
      schedPink(AC, v, pn, 'bandpass', 900, 600, 1.4, now, 0.06, lvl * 0.45, 0.003);
      schedTone(AC, v, pn, 'sine', 110, 84, now, 0.12, lvl * 0.7, 0.004);
      // hollow stone-arch resonance below, with a short arch reflection
      schedTone(AC, v, pn, 'sine', 72, 70, now + 0.02, 0.85, lvl * 0.55, 0.03);
      schedTone(AC, v, pn, 'sine', 143, 140, now + 0.03, 0.6, lvl * 0.2, 0.03);
      schedTone(AC, v, pn, 'sine', 72, 70, now + 0.21, 0.6, lvl * 0.2, 0.04);
      U.bridgeRes++;
      return true;
    } catch (e) {
      ERR('bridge', e);
      release(v);
      return false;
    }
  }
  U.playBridgeResonance = playBridgeResonance;

  var lastPos = null, movedAcc = 0, nextSurfaceMs = 0;
  function surfaceTick() {
    var P = g('P');
    if (!P || !inGame()) { lastPos = null; movedAcc = 0; U.surface = null; return; }
    var surf = detectSurface();
    U.surface = surf;
    if (lastPos) {
      var d = Math.hypot(P.x - lastPos.x, P.z - lastPos.z);
      if (d < 4) movedAcc += d;
    }
    lastPos = { x: P.x, z: P.z };
    if (!surf) { movedAcc = 0; return; }
    var t = nowMs();
    if (movedAcc >= 0.9 && t >= nextSurfaceMs) {
      movedAcc = 0;
      if (surf === 'jetty') { playJettyCreak(); nextSurfaceMs = t + 620; }
      else { playBridgeResonance(); nextSurfaceMs = t + 760; }
    }
  }
  U.surfaceTick = surfaceTick;

  // ============================================================================
  // SCHEDULER: one 500 ms timer (village check every 3.5 s), zero rAF
  // ============================================================================
  var mainTimer = null, lastVillageMs = -1e9;
  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      if (AC && AC.state === 'suspended') { /* wait for user gesture elsewhere */ }
      updateSaucer(AC);
      updateHeartbeat();
      updateHum(AC);
      updateBell();
      surfaceTick();
      var t = nowMs();
      if (t - lastVillageMs >= 3500) { lastVillageMs = t; villageTick(); }
      if (AC) prune(AC.currentTime || 0);
    } catch (e) { ERR('tick', e); }
  }
  U.tick = tick;

  function stopTimers() {
    if (mainTimer != null) { try { WIN.clearInterval(mainTimer); } catch (_) {} mainTimer = null; }
    U.timers = 0;
    stopSaucerBed();
    stopHum();
  }
  U.stopTimers = stopTimers;
  U.status = function () {
    return {
      on: U.on, off: U.off, ver: 361, live: live.length, cap: CAP, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, routedTo: U.routedTo, err: U.err,
      saucerBedOn: U.saucerBedOn, saucerDist: U.saucerDist, saucerDoppler: U.saucerDoppler, saucerKind: U.saucerKind,
      heartbeatOn: U.heartbeatOn, heartbeats: U.heartbeats, bpm: U.bpm, hpFrac: U.hpFrac,
      tardisHumOn: U.tardisHumOn, inside: U.inside, cloisterBells: U.cloisterBells,
      forgeRings: U.forgeRings, cartDoors: U.cartDoors, villageAir: U.villageAir, villageNear: U.villageNear,
      jettyCreaks: U.jettyCreaks, bridgeRes: U.bridgeRes, surface: U.surface
    };
  };

  try {
    mainTimer = WIN.setInterval(tick, 500);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
