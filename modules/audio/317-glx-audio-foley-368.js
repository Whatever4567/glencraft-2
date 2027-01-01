
/* GLX audio-foley-368: Combat, Boss & World Foley Polish (Pack 2).
   1) Surface-aware crisp footsteps: stone / grass / snow / wood.
      Auto-triggers from player horizontal movement distance while grounded (one 100 ms interval,
      no animation-frame loop, stride 1.6 blocks like the game's own step clock, rate-limited),
      listens for 'glx:footstep' { surface?, sprint?, speed? } and exposes playFootstep(surface, sprint).
   2) Heavy weapon impacts & combat foley: swing (light / heavy), impact_heavy, impact_crit,
      shield_block / parry, bow_release, arrow_hit.
      Listens for 'glx:weapon-swing', 'glx:weapon-impact', 'glx:weapon-crit', 'glx:shield-block',
      'glx:combat-hit' and exposes playWeapon(kind, opts).
      Observer fallback (no wrapping of any game function): reads swingT / swingKind / comboMul for
      swings, mob hp drops after a player swing for impacts (crit = falling strike or combo finisher),
      player hp drop while the shield is raised for blocks, new arrows near the player for bow release,
      arrows that stop for arrow hits.
   3) Atmospheric boss transitions: approach (tension swell + heartbeat sub-pulse), phase2
      (dark Highland horn fifth stab + metallic shimmer + sub drop, sits beside the 366 enrage roar),
      victory (warm ancient Celtic open-fifth bell & chord bloom).
      Listens for 'glx:boss-approach', 'glx:boss-phase2', 'glx:boss-victory', 'glx:boss-defeated'
      and exposes playBossTransition(stage, bossName).
      Observer fallback: boss mobs (boss flag / isBoss / bossType) within 34 blocks -> approach,
      hp crossing below half -> phase2, engaged boss gone or hp <= 0 -> victory.
   Complements glx-audio-boss-sfx-relic-366: no boss-attack SFX here (slam / fling / strike stay in 366).
   Strictly additive. Pure procedural WebAudio, zero network calls, zero animation-frame loops,
   pre-baked reusable noise buffers, strict voice cap <= 12, finished nodes disconnected.
   Protective bus: 35 Hz HPF -> soft DynamicsCompressorNode -> 7.5 kHz LPF ceiling -> master.
   Pauses while the document is hidden. Respects SET.sfx, SET.muted, pause, death, TARDIS / other dimensions.
   playSound is never wrapped, so the real sheep recordings (window.__c254) stay untouched.
   Off-switches: ?noAudioFoley368=1 (case-insensitive or bare ?noAudioFoley368),
                 window.__noAudioFoley368, localStorage.glen_noAudioFoley368 === '1' (any case). */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__audioFoley368) return;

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
        if (k.toLowerCase() === 'noaudiofoley368') {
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
      if (ls.getItem('glen_noAudioFoley368') === '1') return true;
      return ls.getItem('glen_noaudiofoley368') === '1';
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noAudioFoley368 || storeOff()) {
    var noop = function () { return false; };
    WIN.__audioFoley368 = {
      on: 0, off: 1, err: null, ver: 368, cap: 12, live: 0, timers: 0, listeners: 0, nodes: 0,
      playFootstep: noop, playWeapon: noop, playBossTransition: noop, detectSurface: function () { return null; },
      tick: noop,
      stats: function () { return { on: 0, off: 1, timers: 0, listeners: 0, nodes: 0, live: 0, peakLive: 0, cap: 12 }; }
    };
    return;
  }

  var CAP = 12;
  var U = WIN.__audioFoley368 = {
    on: 1, off: 0, err: null, ver: 368, cap: CAP, live: 0, peakLive: 0, dropped: 0,
    timers: 0, listeners: 0, nodes: 0, routedTo: null, ticks: 0, hidden: 0,
    played: {
      stone: 0, grass: 0, snow: 0, wood: 0,
      swing: 0, impact_heavy: 0, impact_crit: 0, shield_block: 0, parry: 0, bow_release: 0, arrow_hit: 0,
      approach: 0, phase2: 0, victory: 0
    },
    events: {
      footstep: 0, weaponSwing: 0, weaponImpact: 0, weaponCrit: 0, shieldBlock: 0, combatHit: 0,
      bossApproach: 0, bossPhase2: 0, bossVictory: 0, bossDefeated: 0
    },
    observed: { steps: 0, swings: 0, impacts: 0, crits: 0, blocks: 0, bowRelease: 0, arrowHit: 0, approach: 0, phase2: 0, victory: 0 },
    rateLimited: 0, buffersMade: 0, disconnected: 0, lastSurface: null, lastSprint: 0, suppressed: null
  };

  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String(e && e.stack || e).slice(0, 200); }
  function clamp(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return v < lo ? lo : v > hi ? hi : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function nowMs() { try { return Date.now(); } catch (_) { return 0; } }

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
  function isHidden() {
    try { var d = WIN.document; return !!(d && d.hidden); } catch (_) { return false; }
  }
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
  function guardReason() {
    if (isHidden()) return 'hidden';
    if (!inGame()) return 'paused';
    if (sfxScale() <= 0) return 'muted';
    if (inOtherDim()) return 'dimension';
    return null;
  }

  // ---------------- pre-baked reusable buffers ----------------
  var whiteBuf = null, granBuf = null, bufAC = null;
  function getWhite(AC) {
    if (whiteBuf && bufAC === AC) return whiteBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36811;
    for (var i = 0; i < len; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = (s / 2147483648) - 1;
    }
    whiteBuf = b; if (bufAC !== AC) { granBuf = null; } bufAC = AC;
    U.buffersMade++;
    return b;
  }
  // granular crackle: sparse impulses with short decays, for compressed-snow crunch
  function getGranular(AC) {
    getWhite(AC);
    if (granBuf && bufAC === AC) return granBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.0);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    var s = 36899;
    function r() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    var i = 0;
    while (i < len) {
      var gap = Math.floor(sr * (0.0015 + r() * 0.006));
      i += gap;
      if (i >= len) break;
      var amp = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.65);
      var dec = Math.floor(sr * (0.0006 + r() * 0.0018));
      for (var j = 0; j < dec && i + j < len; j++) d[i + j] += amp * (1 - j / dec) * (r() * 0.6 + 0.4);
      i += dec;
    }
    granBuf = b;
    U.buffersMade++;
    return b;
  }

  // ---------------- protective bus ----------------
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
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
      hpf.type = 'highpass'; hpf.frequency.value = 35; hpf.Q.value = 0.707;
      var comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3.0;
        comp.attack.value = 0.004; comp.release.value = 0.16;
      }
      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass'; lpf.frequency.value = 7500; lpf.Q.value = 0.707;
      var out = AC.createGain();
      out.gain.value = 0.95;
      if (comp) { hpf.connect(comp); comp.connect(lpf); } else { hpf.connect(lpf); }
      lpf.connect(out);
      out.connect(dest);
      busAC = AC; busIn = hpf; busOut = out;
      busToMaster = (dest !== AC.destination);
      U.routedTo = busToMaster ? 'master' : 'destination';
      U.nodes += comp ? 4 : 3;
      return busIn;
    } catch (e) { ERR('bus', e); return dest; }
  }

  // ---------------- voice manager (strict cap <= 12) + node GC ----------------
  var V_MAX = 48;
  var vEnd = new Float64Array(V_MAX);
  var vNodes = new Array(V_MAX);
  var vCnt = 0;
  function disconnectAll(list) {
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      try { list[i].disconnect(); U.disconnected++; } catch (_) {}
    }
  }
  function prune(t) {
    var w = 0;
    for (var i = 0; i < vCnt; i++) {
      if (vEnd[i] > t) {
        vEnd[w] = vEnd[i]; vNodes[w] = vNodes[i]; w++;
      } else {
        disconnectAll(vNodes[i]); vNodes[i] = null;
      }
    }
    for (var k = w; k < vCnt; k++) vNodes[k] = null;
    vCnt = w;
    U.live = vCnt;
  }
  // returns node list for this voice, or null if the cap is reached
  function takeVoice(AC, dur) {
    var t = AC.currentTime || 0;
    prune(t);
    if (vCnt >= CAP || vCnt >= V_MAX) { U.dropped++; return null; }
    var list = [];
    vEnd[vCnt] = t + dur + 0.06;
    vNodes[vCnt] = list;
    vCnt++;
    U.live = vCnt;
    if (vCnt > U.peakLive) U.peakLive = vCnt;
    return list;
  }

  // ---------------- per-sound output chain ----------------
  function outChain(AC, gain, pan) {
    var bus = getBus(AC);
    var gn = AC.createGain();
    gn.gain.value = gain;
    var nodes = [gn];
    if (typeof AC.createStereoPanner === 'function') {
      var sp = AC.createStereoPanner();
      sp.pan.value = clamp(pan, -0.95, 0.95);
      gn.connect(sp); sp.connect(bus);
      nodes.push(sp);
    } else {
      gn.connect(bus);
    }
    return { dest: gn, nodes: nodes };
  }
  function begin(level, pan) {
    var why = guardReason();
    U.suppressed = why;
    if (why) return null;
    var AC = getAC();
    if (!AC) { U.suppressed = 'no-audio'; return null; }
    if (AC.state === 'suspended') { U.suppressed = 'suspended'; return null; }
    var gain = sfxScale() * level;
    if (gain <= 0.0005) { U.suppressed = 'silent'; return null; }
    var oc = outChain(AC, gain, pan || 0);
    return { AC: AC, dest: oc.dest, chain: oc.nodes, now: AC.currentTime || 0 };
  }
  function endSound(s, lastEnd) {
    // chain nodes are released together with the latest voice of this sound
    var latest = -1;
    for (var i = 0; i < vCnt; i++) if (vEnd[i] > latest) latest = i;
    if (latest >= 0 && vNodes[latest]) {
      for (var k = 0; k < s.chain.length; k++) vNodes[latest].push(s.chain[k]);
      if (vEnd[latest] < lastEnd + 0.06) vEnd[latest] = lastEnd + 0.06;
    } else {
      disconnectAll(s.chain);
    }
  }

  // ---------------- synth primitives (each source = 1 voice) ----------------
  function envGain(AC, dest, list, t0, peak, atk, dur) {
    var e = AC.createGain();
    var p = e.gain;
    p.setValueAtTime(0.0001, t0);
    p.linearRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.max(0.0008, atk));
    if (dur > atk + 0.01) p.exponentialRampToValueAtTime(0.0001, t0 + dur);
    e.connect(dest);
    list.push(e);
    return e;
  }
  // tone: oscillator with optional pitch glide and filter
  function tone(AC, s, o) {
    var list = takeVoice(AC, (o.delay || 0) + o.dur);
    if (!list) return false;
    var t0 = s.now + (o.delay || 0);
    var osc = AC.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(Math.max(10, o.f1), t0 + (o.glide || o.dur));
    var head = osc;
    if (o.filter) {
      var fl = AC.createBiquadFilter();
      fl.type = o.filter; fl.frequency.value = o.ff || 800; fl.Q.value = o.q || 1;
      osc.connect(fl); head = fl;
      list.push(fl);
    }
    var e = envGain(AC, s.dest, list, t0, o.amp, o.atk || 0.004, o.dur);
    head.connect(e);
    list.push(osc);
    osc.start(t0); osc.stop(t0 + o.dur + 0.03);
    return true;
  }
  // noise: filtered (granular optional) noise with optional sweep f0 -> f1
  function noise(AC, s, o) {
    var list = takeVoice(AC, (o.delay || 0) + o.dur);
    if (!list) return false;
    var t0 = s.now + (o.delay || 0);
    var src = AC.createBufferSource();
    src.buffer = o.granular ? getGranular(AC) : getWhite(AC);
    src.loop = true;
    if (o.rate && src.playbackRate) src.playbackRate.value = o.rate;
    var head = src;
    if (o.filter !== 'none') {
      var fl = AC.createBiquadFilter();
      fl.type = o.filter || 'bandpass';
      fl.Q.value = o.q || 1;
      fl.frequency.setValueAtTime(o.f0, t0);
      if (o.f1) fl.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
      src.connect(fl); head = fl;
      list.push(fl);
    }
    var e = envGain(AC, s.dest, list, t0, o.amp, o.atk || 0.002, o.dur);
    head.connect(e);
    list.push(src);
    try { src.start(t0, Math.random() * 1.4); } catch (_) { src.start(t0); }
    src.stop(t0 + o.dur + 0.03);
    return true;
  }

  // =====================================================================
  // 1) SURFACE-AWARE CRISP FOOTSTEPS
  // =====================================================================
  var SURF_OF = null, surfT = null;
  function buildSurf() {
    var T = g('T') || {};
    var m = {};
    for (var k in T) {
      var id = T[k];
      if (typeof id !== 'number') continue;
      if (/SNOW|POWDER|^ICE$|PACKICE|BLUEICE/.test(k)) m[id] = 'snow';
      else if (/WATER/.test(k)) m[id] = 'water';
    }
    SURF_OF = m; surfT = T;
  }
  function surfaceOfBlock(id) {
    if (!SURF_OF || surfT !== g('T')) buildSurf();
    var s = SURF_OF[id];
    if (s) return s;
    try {
      var mo = g('matOf');
      if (typeof mo === 'function') {
        var t = mo(id);
        if (t === 'grass' || t === 'dirt' || t === 'leaves' || t === 'wool' || t === 'sand') return 'grass';
        if (t === 'wood') return 'wood';
        if (t === 'water') return 'water';
        return 'stone';
      }
    } catch (_) {}
    return 'stone';
  }
  function blockAt(x, y, z) {
    try { var gb = g('getB'); return typeof gb === 'function' ? (gb(Math.floor(x), Math.floor(y), Math.floor(z)) | 0) : 0; } catch (_) { return 0; }
  }
  function detectSurface() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return 'stone';
    var feet = blockAt(P.x, (P.y || 0) + 0.1, P.z);
    if (surfaceOfBlock(feet) === 'water') return 'water';
    var id = blockAt(P.x, (P.y || 0) - 0.15, P.z);
    if (!id) id = blockAt(P.x, (P.y || 0) - 0.6, P.z);
    return surfaceOfBlock(id);
  }
  U.detectSurface = detectSurface;

  function normSurface(s) {
    if (s == null) return null;
    if (typeof s === 'number') return surfaceOfBlock(s);
    s = String(s).toLowerCase();
    if (s === 'stone' || s === 'rock' || s === 'slate' || s === 'cobble' || s === 'gravel') return 'stone';
    if (s === 'grass' || s === 'soft' || s === 'earth' || s === 'dirt' || s === 'heather' || s === 'leaves' || s === 'sand' || s === 'mud' || s === 'peat') return 'grass';
    if (s === 'snow' || s === 'ice' || s === 'powder') return 'snow';
    if (s === 'wood' || s === 'planks' || s === 'plank' || s === 'log') return 'wood';
    if (s === 'water') return 'water';
    return null;
  }

  var lastStepAt = -1e9, stepCount = 0;
  var STEP_GAP_WALK = 230, STEP_GAP_SPRINT = 170;
  function playFootstep(surface, sprint, opts) {
    try {
      var o = opts || {};
      var now = nowMs();
      var isSprint;
      if (sprint && typeof sprint === 'object') { o = sprint; isSprint = !!(o.sprint || (typeof o.speed === 'number' && o.speed > 1.05)); }
      else isSprint = sprint === true || sprint === 1 || (typeof sprint === 'number' && sprint > 1.05);
      var gap = isSprint ? STEP_GAP_SPRINT : STEP_GAP_WALK;
      if (!o.force && now - lastStepAt < gap) { U.rateLimited++; return false; }
      var surf = normSurface(surface);
      if (!surf) surf = detectSurface();
      if (surf === 'water') { U.suppressed = 'water'; return false; }
      var vel = isSprint ? 1.0 : 0.72;
      if (typeof o.speed === 'number') vel = clamp(0.55 + o.speed * 0.3, 0.5, 1.1);
      stepCount++;
      var pan = (stepCount % 2 ? -1 : 1) * rnd(0.05, 0.14);
      var s = begin(0.62 * vel, pan);
      if (!s) return false;
      lastStepAt = now;
      var AC = s.AC;
      var p = rnd(0.93, 1.07); // +-7% pitch variation
      var last = 0.3;
      if (surf === 'stone') {
        // crisp high-mid tap transient
        noise(AC, s, { filter: 'bandpass', f0: 2600 * p, f1: 1900 * p, q: 1.8, amp: 0.34, atk: 0.001, dur: 0.045 });
        // tight slate click
        noise(AC, s, { filter: 'bandpass', f0: 4100 * p, q: 4.5, amp: 0.2, atk: 0.0008, dur: 0.018 });
        tone(AC, s, { type: 'sine', f0: 175 * p, f1: 95 * p, glide: 0.05, amp: 0.22, atk: 0.0015, dur: 0.06 });
        // subtle micro-gravel tail
        for (var i = 0; i < 3; i++) {
          var d = rnd(0.018, 0.085);
          noise(AC, s, { filter: 'bandpass', f0: rnd(2800, 4600) * p, q: 3.2, amp: rnd(0.04, 0.08), atk: 0.0008, dur: 0.012, delay: d });
          if (d + 0.012 > last) last = d + 0.012;
        }
      } else if (surf === 'grass') {
        // soft earthy thud
        tone(AC, s, { type: 'sine', f0: 118 * p, f1: 62 * p, glide: 0.07, amp: 0.3, atk: 0.003, dur: 0.085 });
        noise(AC, s, { filter: 'lowpass', f0: 520 * p, f1: 240, q: 0.8, amp: 0.16, atk: 0.003, dur: 0.07 });
        // short brushed foliage swish
        noise(AC, s, { filter: 'bandpass', f0: 1700 * p, f1: 900 * p, q: 0.7, amp: 0.15, atk: 0.012, dur: 0.11, delay: 0.006 });
        last = 0.12;
      } else if (surf === 'snow') {
        // two-stage compressed-snow crackle (granular bandpassed bursts)
        noise(AC, s, { granular: true, filter: 'bandpass', f0: 2300 * p, f1: 1500 * p, q: 1.1, amp: 0.34, atk: 0.002, dur: 0.07 });
        noise(AC, s, { granular: true, filter: 'bandpass', f0: 3200 * p, f1: 2100 * p, q: 1.4, amp: 0.24, atk: 0.004, dur: 0.09, delay: 0.055 });
        // damped low thump
        tone(AC, s, { type: 'sine', f0: 96 * p, f1: 58 * p, glide: 0.08, amp: 0.2, atk: 0.004, dur: 0.09 });
        last = 0.15;
      } else {
        // wood: warm hollow plank knock, resonant bandpass 240-460 Hz
        var res = clamp(rnd(240, 460) * p, 220, 480);
        tone(AC, s, { type: 'triangle', f0: res, f1: res * 0.92, amp: 0.26, atk: 0.0015, dur: 0.13, filter: 'bandpass', ff: res, q: 5 });
        tone(AC, s, { type: 'sine', f0: res * 0.5, f1: res * 0.42, glide: 0.08, amp: 0.2, atk: 0.002, dur: 0.1 });
        // crisp heel transient
        noise(AC, s, { filter: 'bandpass', f0: 1900 * p, f1: 1100 * p, q: 1.6, amp: 0.16, atk: 0.0008, dur: 0.022 });
        last = 0.14;
      }
      endSound(s, s.now + last);
      U.played[surf]++;
      U.lastSurface = surf;
      U.lastSprint = isSprint ? 1 : 0;
      return true;
    } catch (e) { ERR('footstep', e); return false; }
  }

  // =====================================================================
  // 2) HEAVY WEAPON IMPACTS & COMBAT FOLEY
  // =====================================================================
  function heavyBody(AC, s, scale, delay) {
    // punchy low-mid sub-thump 110 -> 48 Hz
    tone(AC, s, { type: 'sine', f0: 110, f1: 48, glide: 0.16, amp: 0.85 * scale, atk: 0.002, dur: 0.34, delay: delay });
    tone(AC, s, { type: 'triangle', f0: 220, f1: 90, glide: 0.08, amp: 0.22 * scale, atk: 0.0015, dur: 0.12, delay: delay });
  }
  var lastWeapon = {};
  var WEAPON_GAP = { swing: 90, impact_heavy: 70, impact_crit: 70, shield_block: 120, parry: 120, bow_release: 120, arrow_hit: 60 };
  function normWeapon(kind, opts) {
    var k = String(kind || 'impact_heavy').toLowerCase().replace(/[\s-]+/g, '_');
    if (k === 'swing' || k === 'swing_light' || k === 'light' || k === 'swing_heavy' || k === 'heavy_swing') return k === 'swing_heavy' || k === 'heavy_swing' ? 'swing_heavy' : (k === 'swing' && opts && opts.heavy ? 'swing_heavy' : 'swing');
    if (k === 'impact' || k === 'impact_heavy' || k === 'hit' || k === 'heavy' || k === 'sword' || k === 'axe' || k === 'hammer') return 'impact_heavy';
    if (k === 'impact_crit' || k === 'crit' || k === 'critical') return 'impact_crit';
    if (k === 'shield_block' || k === 'block') return 'shield_block';
    if (k === 'parry') return 'parry';
    if (k === 'bow_release' || k === 'bow' || k === 'release' || k === 'arrow_release') return 'bow_release';
    if (k === 'arrow_hit' || k === 'arrow') return 'arrow_hit';
    return 'impact_heavy';
  }
  function playWeapon(kind, opts) {
    try {
      var o = opts || {};
      var k = normWeapon(kind, o);
      var now = nowMs();
      var gapKey = k === 'swing_heavy' ? 'swing' : k;
      if (!o.force && lastWeapon[gapKey] != null && now - lastWeapon[gapKey] < (WEAPON_GAP[gapKey] || 70)) { U.rateLimited++; return false; }
      var lvl = typeof o.gain === 'number' ? clamp(o.gain, 0.05, 1.5) : 1;
      var s = begin(0.8 * lvl, typeof o.pan === 'number' ? o.pan : rnd(-0.08, 0.08));
      if (!s) return false;
      lastWeapon[gapKey] = now;
      var AC = s.AC, p = rnd(0.95, 1.05), last = 0.4;
      if (k === 'swing' || k === 'swing_heavy') {
        var heavy = k === 'swing_heavy';
        // tight air-whoosh: bandpass noise with a pitch drop
        noise(AC, s, { filter: 'bandpass', f0: (heavy ? 1500 : 2400) * p, f1: (heavy ? 380 : 700) * p, q: 1.3, amp: heavy ? 0.42 : 0.3, atk: heavy ? 0.05 : 0.03, dur: heavy ? 0.24 : 0.15 });
        if (heavy) noise(AC, s, { filter: 'lowpass', f0: 600, f1: 200, q: 0.8, amp: 0.16, atk: 0.06, dur: 0.22 });
        last = heavy ? 0.25 : 0.16;
        U.played.swing++;
      } else if (k === 'impact_heavy') {
        heavyBody(AC, s, 1, 0);
        // metallic / woody bite transient
        noise(AC, s, { filter: 'bandpass', f0: 2800 * p, f1: 1400 * p, q: 2.2, amp: 0.36, atk: 0.0008, dur: 0.035 });
        tone(AC, s, { type: 'triangle', f0: 640 * p, f1: 420 * p, amp: 0.12, atk: 0.001, dur: 0.07, filter: 'bandpass', ff: 600, q: 3 });
        // short gritty crunch tail
        noise(AC, s, { granular: true, filter: 'bandpass', f0: 1300 * p, f1: 600, q: 1.0, amp: 0.2, atk: 0.004, dur: 0.16, delay: 0.02 });
        last = 0.35;
        U.played.impact_heavy++;
      } else if (k === 'impact_crit') {
        heavyBody(AC, s, 1.1, 0);
        noise(AC, s, { filter: 'bandpass', f0: 3200 * p, f1: 1600 * p, q: 2.4, amp: 0.4, atk: 0.0008, dur: 0.035 });
        noise(AC, s, { granular: true, filter: 'bandpass', f0: 1400 * p, f1: 650, q: 1.0, amp: 0.2, atk: 0.004, dur: 0.15, delay: 0.02 });
        // resonant harmonic steel ring
        var ring = [[1860, 0.16, 0.55], [2790, 0.11, 0.48], [4185, 0.07, 0.36], [5640, 0.04, 0.26]];
        for (var r = 0; r < ring.length; r++) {
          tone(AC, s, { type: 'sine', f0: ring[r][0] * p, amp: ring[r][1], atk: 0.001, dur: ring[r][2], delay: 0.004 });
        }
        // brief sub drop
        tone(AC, s, { type: 'sine', f0: 70, f1: 36, glide: 0.4, amp: 0.6, atk: 0.01, dur: 0.5, delay: 0.03 });
        last = 0.56;
        U.played.impact_crit++;
      } else if (k === 'shield_block' || k === 'parry') {
        var parry = k === 'parry';
        // dense oak body
        tone(AC, s, { type: 'triangle', f0: 310 * p, f1: 250 * p, amp: 0.3, atk: 0.001, dur: 0.12, filter: 'bandpass', ff: 320, q: 3.5 });
        tone(AC, s, { type: 'sine', f0: 140 * p, f1: 80, glide: 0.08, amp: 0.4, atk: 0.0015, dur: 0.14 });
        noise(AC, s, { filter: 'bandpass', f0: 1200 * p, f1: 600, q: 1.4, amp: 0.26, atk: 0.0008, dur: 0.04 });
        // iron clang with short metallic decay (parry rings brighter and longer)
        var cl = parry ? [[1320, 0.2, 0.5], [2110, 0.15, 0.42], [3170, 0.1, 0.34], [4520, 0.06, 0.24]] : [[1180, 0.16, 0.3], [1890, 0.11, 0.24], [2960, 0.07, 0.18]];
        for (var c = 0; c < cl.length; c++) tone(AC, s, { type: 'sine', f0: cl[c][0] * p, amp: cl[c][1], atk: 0.001, dur: cl[c][2], delay: 0.002 });
        last = parry ? 0.52 : 0.32;
        U.played[k]++;
      } else if (k === 'bow_release') {
        // taut string twang: plucked tone with fast pitch settle + string buzz
        tone(AC, s, { type: 'sawtooth', f0: 196 * p, f1: 182 * p, glide: 0.05, amp: 0.26, atk: 0.001, dur: 0.2, filter: 'lowpass', ff: 1800, q: 2 });
        tone(AC, s, { type: 'triangle', f0: 392 * p, f1: 370 * p, glide: 0.06, amp: 0.12, atk: 0.001, dur: 0.14 });
        noise(AC, s, { filter: 'bandpass', f0: 2600 * p, f1: 1200, q: 1.2, amp: 0.18, atk: 0.0008, dur: 0.05 });
        // arrow leaving: short air flick
        noise(AC, s, { filter: 'bandpass', f0: 3400, f1: 1800, q: 1.0, amp: 0.1, atk: 0.01, dur: 0.09, delay: 0.02 });
        last = 0.21;
        U.played.bow_release++;
      } else {
        // arrow hit: crisp impact thwack into the target
        noise(AC, s, { filter: 'bandpass', f0: 2100 * p, f1: 800, q: 1.5, amp: 0.42, atk: 0.0008, dur: 0.04 });
        tone(AC, s, { type: 'sine', f0: 190 * p, f1: 85, glide: 0.06, amp: 0.42, atk: 0.0015, dur: 0.1 });
        tone(AC, s, { type: 'triangle', f0: 520 * p, f1: 380 * p, amp: 0.12, atk: 0.001, dur: 0.08, filter: 'bandpass', ff: 500, q: 4 });
        // shaft vibration
        tone(AC, s, { type: 'sine', f0: 740 * p, f1: 700 * p, amp: 0.05, atk: 0.002, dur: 0.12, delay: 0.01 });
        last = 0.14;
        U.played.arrow_hit++;
      }
      endSound(s, s.now + last);
      U.lastWeapon = k;
      return true;
    } catch (e) { ERR('weapon', e); return false; }
  }

  // =====================================================================
  // 3) ATMOSPHERIC BOSS TRANSITIONS
  // =====================================================================
  var lastBoss = { approach: -1e9, phase2: -1e9, victory: -1e9 };
  var BOSS_GAP = { approach: 6000, phase2: 4000, victory: 4000 };
  function normStage(stage) {
    var k = String(stage || 'approach').toLowerCase().replace(/[\s-]+/g, '_');
    if (k === 'phase2' || k === 'phase_2' || k === 'enrage' || k === 'escalate') return 'phase2';
    if (k === 'victory' || k === 'defeated' || k === 'defeat' || k === 'win') return 'victory';
    return 'approach';
  }
  function playBossTransition(stage, bossName, opts) {
    try {
      var o = opts || {};
      var k = normStage(stage);
      var now = nowMs();
      if (!o.force && now - lastBoss[k] < BOSS_GAP[k]) { U.rateLimited++; return false; }
      var s = begin(k === 'victory' ? 0.7 : 0.78, 0);
      if (!s) return false;
      lastBoss[k] = now;
      var AC = s.AC, last = 3;
      if (k === 'approach') {
        // deep ominous low-brass / bowed-bass swell (D1 + A1 fifth, slow rise)
        tone(AC, s, { type: 'sawtooth', f0: 36.7, amp: 0.34, atk: 2.2, dur: 3.6, filter: 'lowpass', ff: 260, q: 1.6 });
        tone(AC, s, { type: 'sawtooth', f0: 55.0, f1: 55.4, amp: 0.24, atk: 2.4, dur: 3.6, filter: 'lowpass', ff: 330, q: 1.4 });
        tone(AC, s, { type: 'triangle', f0: 73.4, amp: 0.14, atk: 2.6, dur: 3.5, filter: 'lowpass', ff: 420, q: 1 });
        // bowed air / breath of the hall
        noise(AC, s, { filter: 'bandpass', f0: 180, f1: 420, q: 0.9, amp: 0.08, atk: 2.0, dur: 3.4 });
        // slow heartbeat sub-pulse, quickening slightly toward combat
        var beats = [0.0, 0.42, 1.25, 1.64, 2.35, 2.68, 3.2, 3.46];
        for (var b = 0; b < beats.length; b++) {
          var lub = (b % 2) === 0;
          tone(AC, s, { type: 'sine', f0: lub ? 58 : 50, f1: 34, glide: 0.16, amp: (lub ? 0.55 : 0.38) * (0.55 + 0.45 * beats[b] / 3.5), atk: 0.006, dur: 0.26, delay: beats[b] });
        }
        last = 3.75;
      } else if (k === 'phase2') {
        // dramatic dark Highland horn stab on a fifth (D2 + A2), brassy bite
        tone(AC, s, { type: 'sawtooth', f0: 73.4, f1: 72.6, glide: 0.3, amp: 0.34, atk: 0.03, dur: 1.5, filter: 'lowpass', ff: 900, q: 2.2 });
        tone(AC, s, { type: 'sawtooth', f0: 110.0, f1: 109.2, glide: 0.3, amp: 0.26, atk: 0.035, dur: 1.45, filter: 'lowpass', ff: 1100, q: 2.0 });
        tone(AC, s, { type: 'sawtooth', f0: 146.8, amp: 0.12, atk: 0.04, dur: 1.2, filter: 'bandpass', ff: 700, q: 1.4 });
        // metallic tension shimmer (inharmonic, high but under the 7.5 kHz ceiling)
        var sh = [[2217, 0.07, 1.3], [3041, 0.055, 1.1], [4177, 0.04, 0.9], [5521, 0.025, 0.7]];
        for (var q = 0; q < sh.length; q++) tone(AC, s, { type: 'sine', f0: sh[q][0], f1: sh[q][0] * 0.985, amp: sh[q][1], atk: 0.01, dur: sh[q][2], delay: 0.02 });
        noise(AC, s, { filter: 'highpass', f0: 3800, q: 0.7, amp: 0.05, atk: 0.05, dur: 0.9 });
        // sub drop
        tone(AC, s, { type: 'sine', f0: 62, f1: 28, glide: 0.9, amp: 0.7, atk: 0.01, dur: 1.3 });
        last = 1.55;
      } else {
        // victory: warm ancient Celtic open-fifth bell + D major / A major chordal bloom
        var bell = [[146.8, 0.26, 3.2], [293.7, 0.2, 2.8], [440.0, 0.14, 2.4], [587.3, 0.1, 2.0], [880.0, 0.05, 1.4], [806.0, 0.035, 0.9]];
        for (var i2 = 0; i2 < bell.length; i2++) tone(AC, s, { type: 'sine', f0: bell[i2][0], amp: bell[i2][1], atk: 0.003, dur: bell[i2][2] });
        // bloom: D major (D3 F#3 A3) opening into A major colour (A3 C#4 E4), soft and warm
        var bloom = [[146.8, 0.16, 0.35, 3.4], [185.0, 0.12, 0.45, 3.3], [220.0, 0.14, 0.4, 3.4], [277.2, 0.08, 0.9, 3.0], [329.6, 0.07, 1.0, 2.8]];
        for (var j2 = 0; j2 < bloom.length; j2++) {
          tone(AC, s, { type: 'triangle', f0: bloom[j2][0], amp: bloom[j2][1], atk: bloom[j2][2], dur: bloom[j2][3], delay: bloom[j2][2] * 0.5, filter: 'lowpass', ff: 2200, q: 0.8 });
        }
        // gentle release air
        noise(AC, s, { filter: 'bandpass', f0: 900, f1: 2400, q: 0.6, amp: 0.035, atk: 0.8, dur: 2.4 });
        last = 3.6;
      }
      endSound(s, s.now + last);
      U.played[k]++;
      U.lastBossStage = k;
      U.lastBossName = bossName == null ? null : String(bossName).slice(0, 40);
      return true;
    } catch (e) { ERR('boss', e); return false; }
  }

  // =====================================================================
  // observers (read-only; no game function is wrapped)
  // =====================================================================
  // footsteps: horizontal distance while grounded
  var lastPX = null, lastPZ = null, distAcc = 0;
  function groundedNow(P) {
    if (g('flying')) return false;
    if (g('swimming')) return false;
    if (P.onGround === false) return false;
    return true;
  }
  function stepObserve() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return;
    if (lastPX != null) {
      var d = Math.hypot(P.x - lastPX, P.z - lastPZ);
      if (d < 3) { if (groundedNow(P)) distAcc += d; }
      else distAcc = 0; // teleport
    }
    lastPX = P.x; lastPZ = P.z;
    var stride = g('sprinting') ? 1.9 : 1.6;
    if (distAcc >= stride) {
      distAcc = 0;
      if (groundedNow(P) && playFootstep(null, !!g('sprinting'))) U.observed.steps++;
    }
  }

  // combat observer
  var prevSwingT = 0, swingAt = -1e9, swingHeavy = false, swingResolved = true;
  var mobHp = typeof WeakMap === 'function' ? new WeakMap() : null;
  var prevPhp = null, prevBlocking = false;
  var arrowSeen = typeof WeakMap === 'function' ? new WeakMap() : null;
  var arrowLive = [];
  function heldBow() {
    try {
      var S = g('__aniState');
      if (S && typeof S.heldKind === 'string' && /bow/i.test(S.heldKind)) return true;
    } catch (_) {}
    return false;
  }
  function combatObserve() {
    var now = nowMs();
    // swings
    var st = g('swingT');
    if (typeof st === 'number') {
      if (st > prevSwingT + 0.05 && st > 0.08) {
        var sk = String(g('swingKind') || '');
        var cm = Number(g('comboMul'));
        swingHeavy = sk === 'smash' || (isFinite(cm) && cm >= 1.6);
        swingAt = now; swingResolved = false;
        if (playWeapon(swingHeavy ? 'swing_heavy' : 'swing')) U.observed.swings++;
      }
      prevSwingT = st;
    }
    // impacts: mob hp dropped shortly after a player swing
    var mb = g('mobs');
    if (mb && mb.length && mobHp) {
      var n = Math.min(mb.length, 160);
      for (var i = 0; i < n; i++) {
        var m = mb[i];
        if (!m || typeof m.hp !== 'number') continue;
        var prev = mobHp.get(m);
        mobHp.set(m, m.hp);
        if (prev === undefined || m.hp >= prev - 0.01) continue;
        if (swingResolved || now - swingAt > 420) continue;
        swingResolved = true;
        var P = g('P');
        var crit = swingHeavy || !!(P && P.onGround === false && typeof P.vy === 'number' && P.vy < 0);
        if (playWeapon(crit ? 'impact_crit' : 'impact_heavy')) { U.observed.impacts++; if (crit) U.observed.crits++; }
      }
    }
    // shield block: player hp dropped while the shield is raised
    var php = g('hp');
    var blocking = false;
    try { blocking = typeof WIN.isBlocking === 'function' ? !!WIN.isBlocking() : false; } catch (_) {}
    if (typeof php === 'number') {
      if (prevPhp != null && php < prevPhp - 0.01 && (blocking || prevBlocking)) {
        if (playWeapon('shield_block')) U.observed.blocks++;
      }
      prevPhp = php;
    }
    prevBlocking = blocking;
    // bow: new arrows starting near the player; arrow hits: tracked arrow stops moving or vanishes
    var ar = g('arrows');
    if (ar && ar.length != null && arrowSeen) {
      var P2 = g('P');
      var na = Math.min(ar.length, 64);
      for (var j = 0; j < na; j++) {
        var a = ar[j];
        if (!a || arrowSeen.has(a)) continue;
        arrowSeen.set(a, 1);
        var mp = a.m && a.m.position;
        if (!mp || !P2 || a.src) continue;
        var dd = Math.hypot(mp.x - P2.x, mp.z - P2.z);
        if (dd < 2.5 && (heldBow() || dd < 1.6)) {
          if (arrowLive.length < 8) arrowLive.push({ a: a, x: mp.x, y: mp.y, z: mp.z, still: 0 });
          if (playWeapon('bow_release')) U.observed.bowRelease++;
        }
      }
      for (var q2 = arrowLive.length - 1; q2 >= 0; q2--) {
        var tr = arrowLive[q2];
        var pos = tr.a.m && tr.a.m.position;
        var gone = ar.indexOf(tr.a) < 0 || !pos;
        var moved = pos ? Math.hypot(pos.x - tr.x, pos.y - tr.y, pos.z - tr.z) : 0;
        if (pos) { tr.x = pos.x; tr.y = pos.y; tr.z = pos.z; }
        if (!gone && moved < 0.02) tr.still++; else tr.still = 0;
        if (gone || tr.still >= 2 || tr.a.stuck) {
          arrowLive.splice(q2, 1);
          if (playWeapon('arrow_hit')) U.observed.arrowHit++;
        }
      }
    }
  }

  // boss observer
  var B_CAP = 12;
  var bRef = new Array(B_CAP), bSeen = new Uint8Array(B_CAP), bAbove = new Uint8Array(B_CAP), bPhase = new Uint8Array(B_CAP), bMark = new Uint8Array(B_CAP);
  var bCnt = 0;
  function isBossMob(m) {
    if (!m) return false;
    var gg = m.g || m;
    var ud = gg && gg.userData;
    if (m.boss === true || m.isBoss === true || (ud && ud.isBoss === true)) return true;
    if (typeof m.bossType === 'string' || (ud && typeof ud.bossType === 'string')) return true;
    var k = typeof m.kind === 'string' ? m.kind.toLowerCase() : '';
    return /boss/.test(k) || k === 'dragon';
  }
  function bossPos(m) {
    var gg = m && (m.g || m);
    if (gg && gg.position && typeof gg.position.x === 'number') return gg.position;
    if (m && typeof m.x === 'number') return m;
    return null;
  }
  function bossName(m) {
    if (!m) return null;
    var ud = m.g && m.g.userData;
    return m.bossType || (ud && ud.bossType) || m.kind || 'boss';
  }
  function bossObserve() {
    var P = g('P');
    if (!P || typeof P.x !== 'number') return;
    var mb = g('mobs');
    for (var z = 0; z < bCnt; z++) bMark[z] = 0;
    var list = [];
    if (mb && mb.length) { for (var i = 0; i < mb.length && list.length < 64; i++) if (isBossMob(mb[i])) list.push(mb[i]); }
    if (WIN.boss && isBossMob(WIN.boss) && list.indexOf(WIN.boss) < 0) list.push(WIN.boss);
    for (var j = 0; j < list.length; j++) {
      var m = list[j];
      var idx = -1;
      for (var k = 0; k < bCnt; k++) if (bRef[k] === m) { idx = k; break; }
      var pos = bossPos(m);
      var dist = pos ? Math.hypot(pos.x - P.x, (pos.y || 0) - (P.y || 0), pos.z - P.z) : 1e9;
      var alive = typeof m.hp !== 'number' || m.hp > 0;
      if (idx < 0) {
        if (bCnt >= B_CAP || !alive) continue;
        idx = bCnt++;
        bRef[idx] = m; bSeen[idx] = 0; bPhase[idx] = 0;
        var mx0 = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : (typeof m.hp === 'number' ? m.hp : 1);
        bAbove[idx] = (typeof m.hp === 'number' && m.hp >= mx0 * 0.5) ? 1 : 0;
      }
      bMark[idx] = 1;
      if (!alive) continue;
      if (dist <= 34 && !bSeen[idx]) {
        bSeen[idx] = 1;
        if (playBossTransition('approach', bossName(m))) U.observed.approach++;
      } else if (dist > 60) {
        bSeen[idx] = 0;
      }
      var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : 0;
      if (typeof m.hp === 'number') {
        if (!maxHp) maxHp = m.hp;
        if (m.hp >= maxHp * 0.5) bAbove[idx] = 1;
        else if (bAbove[idx] && !bPhase[idx] && bSeen[idx]) {
          bPhase[idx] = 1;
          if (playBossTransition('phase2', bossName(m))) U.observed.phase2++;
        }
      }
    }
    // engaged bosses that died or left the mob list -> victory
    for (var q = bCnt - 1; q >= 0; q--) {
      var bm = bRef[q];
      var deadBoss = !bMark[q] || (typeof bm.hp === 'number' && bm.hp <= 0);
      if (!deadBoss) continue;
      if (bSeen[q] && playBossTransition('victory', bossName(bm))) U.observed.victory++;
      bRef[q] = bRef[bCnt - 1]; bSeen[q] = bSeen[bCnt - 1]; bAbove[q] = bAbove[bCnt - 1]; bPhase[q] = bPhase[bCnt - 1];
      bRef[bCnt - 1] = null;
      bCnt--;
    }
  }

  function tick() {
    U.ticks++;
    try {
      var AC = getAC();
      if (AC) prune(AC.currentTime || 0);
      U.hidden = isHidden() ? 1 : 0;
      if (U.hidden || !inGame() || inOtherDim()) {
        lastPX = null; lastPZ = null; distAcc = 0;
        return;
      }
      stepObserve();
      combatObserve();
      if (U.ticks % 3 === 0) bossObserve();
    } catch (e) { ERR('tick', e); }
  }

  // =====================================================================
  // events
  // =====================================================================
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
  on('glx:footstep', function (d) {
    U.events.footstep++;
    // Animation cues are for the audio pack; existing survival footsteps already play on contact.
    if (d && (d.source === 'player' || d.source === 'zombie' || d.source === 'dog')) return;
    d = d || {};
    playFootstep(d.surface != null ? d.surface : (d.blockId != null ? d.blockId : null), { sprint: !!d.sprint, speed: typeof d.speed === 'number' ? d.speed : undefined });
  });
  on('glx:weapon-swing', function (d) { U.events.weaponSwing++; d = d || {}; playWeapon(d.heavy ? 'swing_heavy' : 'swing', d); });
  on('glx:weapon-impact', function (d) { U.events.weaponImpact++; d = d || {}; playWeapon(d.crit ? 'impact_crit' : 'impact_heavy', d); });
  on('glx:weapon-crit', function (d) { U.events.weaponCrit++; playWeapon('impact_crit', d || {}); });
  on('glx:shield-block', function (d) { U.events.shieldBlock++; d = d || {}; playWeapon(d.parry ? 'parry' : 'shield_block', d); });
  on('glx:combat-hit', function (d) {
    U.events.combatHit++;
    d = d || {};
    if (d.blocked || d.block) playWeapon(d.parry ? 'parry' : 'shield_block', d);
    else if (d.arrow) playWeapon('arrow_hit', d);
    else playWeapon(d.crit ? 'impact_crit' : 'impact_heavy', d);
  });
  on('glx:boss-approach', function (d) { U.events.bossApproach++; d = d || {}; playBossTransition('approach', d.bossName || d.name || bossName(d.boss)); });
  on('glx:boss-phase2', function (d) { U.events.bossPhase2++; d = d || {}; playBossTransition('phase2', d.bossName || d.name || bossName(d.boss)); });
  on('glx:boss-victory', function (d) { U.events.bossVictory++; d = d || {}; playBossTransition('victory', d.bossName || d.name || bossName(d.boss)); });
  on('glx:boss-defeated', function (d) { U.events.bossDefeated++; d = d || {}; playBossTransition('victory', d.bossName || d.name || bossName(d.boss)); });

  try {
    var doc = WIN.document;
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', function () {
        U.hidden = isHidden() ? 1 : 0;
        if (U.hidden) { lastPX = null; lastPZ = null; distAcc = 0; }
      });
      U.listeners++;
    }
  } catch (_) {}

  U.playFootstep = playFootstep;
  U.playWeapon = playWeapon;
  U.playBossTransition = playBossTransition;
  U.tick = tick;
  U.stats = function () {
    var AC = getAC();
    if (AC) prune(AC.currentTime || 0);
    return {
      on: U.on, off: U.off, err: U.err, ver: 368, cap: CAP, live: U.live, peakLive: U.peakLive, dropped: U.dropped,
      timers: U.timers, listeners: U.listeners, nodes: U.nodes, routedTo: U.routedTo, ticks: U.ticks, hidden: U.hidden,
      played: U.played, events: U.events, observed: U.observed, rateLimited: U.rateLimited,
      buffersMade: U.buffersMade, disconnected: U.disconnected, lastSurface: U.lastSurface, lastSprint: U.lastSprint,
      lastWeapon: U.lastWeapon || null, lastBossStage: U.lastBossStage || null, suppressed: U.suppressed
    };
  };

  try {
    WIN.setInterval(tick, 200);
    U.timers = 1;
  } catch (e) { ERR('timer', e); }
})(typeof window !== 'undefined' ? window : this);
