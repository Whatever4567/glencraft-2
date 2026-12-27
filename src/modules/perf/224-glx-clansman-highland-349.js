
/* GLX clansman-highland-349: Elevated 3D Clansman Voices & Living Highland Soundscape.
   Perfection pass 350: multi-point Highland pitch contours, chest sub-harmonics, consonant/aspiration attacks,
   per-utterance micro-variation, stereo dreamy Celtic harp shimmer, silky multi-swell heather wind.
   Strictly additive module: warm procedural Scottish vocal formant synthesis + sparse zero-hiss Highland soundscape.
   Pure WebAudio, zero external fetches, zero rAF, zero per-frame allocations, voice cap <= 10.
   Off-switches: ?noClansmanHighland349=1 (or bare ?noClansmanHighland349),
                 window.__noClansmanHighland349, localStorage.glen_noclansmanhighland349 === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__clansmanHighland349) return;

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
        if (k.toLowerCase() === 'noclansmanhighland349') {
          if (v === null || v === '' || v === '1' || String(v).toLowerCase() === 'true') return true;
        }
      }
    } catch (_) {}
    return false;
  }
  function storeOff() {
    try {
      return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noclansmanhighland349') === '1');
    } catch (_) { return false; }
  }
  if (queryOff() || WIN.__noClansmanHighland349 || storeOff()) {
    var noop = function () { return false; };
    WIN.__clansmanHighland349 = {
      on: 0, off: 1, err: null, plays: 0, voicePlays: 0, windPlays: 0, waterPlays: 0, valleyPlays: 0,
      dropped: 0, live: 0, peakLive: 0, cap: 10, hookedC100: 0, ver: 349,
      playClansmanVoice: noop, playWindGust: noop, playWaterLap: noop, playValleyEcho: noop,
      isUnderground: function () { return false; },
      stopTimers: noop
    };
    return;
  }

  var CAP = 10;
  var VOICE_RADIUS = 30;
  var U = WIN.__clansmanHighland349 = {
    on: 1, off: 0, err: null, plays: 0, voicePlays: 0, windPlays: 0, waterPlays: 0, valleyPlays: 0,
    dropped: 0, live: 0, peakLive: 0, cap: CAP, hookedC100: 0, byMood: {}, routedTo: null, ver: 350, harpPlays: 0, variations: 0, lastVariation: null,
    lastVoice: null, lastSurface: null, timers: 0
  };
  function ERR(tag, e) {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 200);
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // Lexical game globals (let AC / let master / let P / let SET live in classic script scope)
  var GET = {};
  function g(k) {
    try {
      var f = GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;'));
      var v = f();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }

  // ---------------- audio state & volume helpers ----------------
  function getAC() {
    var AC = g('AC');
    if (!AC || typeof AC.createGain !== 'function') return null;
    if (AC.state === 'suspended' && typeof AC.resume === 'function') {
      try { AC.resume(); } catch (_) {}
    }
    return AC;
  }

  function isMuted() {
    var SET = g('SET');
    if (SET && (SET.muted === true || SET.muted === 1)) return true;
    var m = g('master');
    if (m && m.gain && typeof m.gain.value === 'number' && m.gain.value <= 0.0001) return true;
    return false;
  }

  function sfxVol() {
    if (isMuted()) return 0;
    var SET = g('SET');
    var v = (SET && typeof SET.sfx === 'number') ? clamp(SET.sfx, 0, 1) : 0.7;
    return v <= 0.001 ? 0 : v;
  }

  function musicVol() {
    if (isMuted()) return 0;
    var SET = g('SET');
    var v = (SET && typeof SET.music === 'number') ? clamp(SET.music, 0, 1) : 0.6;
    return v <= 0.001 ? 0 : v;
  }

  function isUfoBattleActive() {
    try {
      if (WIN.__nightUfo && typeof WIN.__nightUfo.isActive === 'function' && WIN.__nightUfo.isActive()) return true;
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
      if (typeof cd === 'function') {
        var d = cd();
        if (typeof d === 'number' && isFinite(d) && d > 3.0) return true;
      }
    } catch (_) {}
    return false;
  }
  U.isUnderground = isUnderground;

  function isNearWater() {
    try {
      var P = g('P');
      if (!P || typeof P.x !== 'number' || typeof P.y !== 'number' || typeof P.z !== 'number') return false;
      var sw = g('swimming');
      if (sw) return true;
      var SEA = g('SEA');
      var seaLvl = (typeof SEA === 'number' && isFinite(SEA)) ? SEA : 12;
      if (P.y <= seaLvl + 3.5 && P.y >= -6) {
        var getB = g('getB');
        var T = g('T');
        var WATER = (T && typeof T.WATER === 'number') ? T.WATER : 5;
        if (typeof getB === 'function') {
          var px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
          for (var dx = -8; dx <= 8; dx += 4) {
            for (var dz = -8; dz <= 8; dz += 4) {
              if (getB(px + dx, Math.min(py, seaLvl), pz + dz) === WATER ||
                  getB(px + dx, Math.min(py - 1, seaLvl - 1), pz + dz) === WATER) {
                return true;
              }
            }
          }
          return false;
        }
        return true;
      }
    } catch (_) {}
    return false;
  }

  // ---------------- shared lazy resources & protective bus ----------------
  // Protective chain: 35 Hz HPF -> soft DynamicsCompressor -> 7.5 kHz LPF ceiling -> master
  var resAC = null, pinkBuf = null, glottalWave = null, harpWave = null;
  var busAC = null, busIn = null, busOut = null, busToMaster = false;
  var live = [];

  function getPinkNoise(AC) {
    if (pinkBuf && resAC === AC) return pinkBuf;
    var sr = AC.sampleRate || 44100;
    var len = Math.floor(sr * 2.5);
    var b = AC.createBuffer(1, len, sr);
    var d = b.getChannelData(0);
    // Paul Kellet pink filter on deterministic PRNG (warm low-mid energy, zero harsh fizz)
    var s = 48271;
    var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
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

  function getGlottalWave(AC) {
    if (glottalWave && resAC === AC) return glottalWave;
    if (typeof AC.createPeriodicWave !== 'function') return null;
    // Warm LF-inspired glottal source: strong fundamental + warm chest 2nd/3rd harmonics, smooth rolloff
    var N = 18;
    var real = new Float32Array(N);
    var imag = new Float32Array(N);
    for (var k = 1; k < N; k++) {
      var roll = 1 / Math.pow(k, 1.48);
      var chest = k === 1 ? 1.15 : k === 2 ? 0.95 : k === 3 ? 0.72 : 1.0;
      imag[k] = roll * chest * (k % 2 === 0 ? -0.92 : 1.0);
      real[k] = roll * 0.18;
    }
    glottalWave = AC.createPeriodicWave(real, imag);
    resAC = AC;
    return glottalWave;
  }

  function getHarpWave(AC) {
    if (harpWave && resAC === AC) return harpWave;
    if (typeof AC.createPeriodicWave !== 'function') return null;
    var N = 10;
    var real = new Float32Array(N);
    var imag = new Float32Array(N);
    imag[1] = 1.0;
    imag[2] = 0.34;
    imag[3] = 0.14;
    imag[4] = 0.06;
    imag[5] = 0.025;
    harpWave = AC.createPeriodicWave(real, imag);
    resAC = AC;
    return harpWave;
  }

  function getBus(AC) {
    var m = g('master');
    var dest = (m && typeof m.connect === 'function') ? m : AC.destination;
    if (busIn && busAC === AC) {
      if (!busToMaster && m && typeof m.connect === 'function') {
        try {
          busOut.disconnect();
          busOut.connect(m);
          busToMaster = true;
          U.routedTo = 'master';
        } catch (_) {}
      }
      return busIn;
    }
    try {
      var hp = AC.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 35;
      hp.Q.value = 0.7;

      var lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7500;
      lp.Q.value = 0.65;

      var out = AC.createGain();
      out.gain.value = 0.92;

      if (typeof AC.createDynamicsCompressor === 'function') {
        var comp = AC.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 20;
        comp.ratio.value = 3.5;
        comp.attack.value = 0.008;
        comp.release.value = 0.18;
        hp.connect(comp);
        comp.connect(lp);
      } else {
        hp.connect(lp);
      }
      lp.connect(out);
      out.connect(dest);

      busAC = AC;
      busIn = hp;
      busOut = out;
      busToMaster = (dest === m && !!m);
      U.routedTo = busToMaster ? 'master' : 'destination';
      return busIn;
    } catch (e) {
      ERR('bus', e);
      return dest;
    }
  }

  // ---------------- strict voice cap (<= 10) ----------------
  function pruneVoices(now) {
    var i = 0;
    while (i < live.length) {
      if (live[i].end <= now) live.splice(i, 1);
      else i++;
    }
    U.live = live.length;
  }

  function claimVoice(AC, durSec) {
    var now = AC.currentTime || 0;
    pruneVoices(now);
    if (live.length >= CAP) {
      U.dropped++;
      return null;
    }
    var entry = { end: now + Math.max(0.08, durSec) + 0.05 };
    live.push(entry);
    U.live = live.length;
    if (U.live > U.peakLive) U.peakLive = U.live;
    return entry;
  }

  function makePanner(AC, pan) {
    var p = clamp(pan || 0, -0.9, 0.9);
    if (typeof AC.createStereoPanner === 'function') {
      var sp = AC.createStereoPanner();
      sp.pan.value = p;
      return sp;
    }
    var gNode = AC.createGain();
    gNode.gain.value = 1;
    return gNode;
  }

  // ---------------- 3D spatial helper ----------------
  function computeSpatial(pos, maxRadius) {
    var R = maxRadius || VOICE_RADIUS;
    if (!pos || typeof pos.x !== 'number' || typeof pos.z !== 'number') {
      return { ok: true, atten: 1, pan: 0, dist: 0, lpf: 5600 };
    }
    var P = g('P');
    if (!P || typeof P.x !== 'number' || typeof P.z !== 'number') {
      return { ok: true, atten: 1, pan: 0, dist: 0, lpf: 5600 };
    }
    var py = typeof pos.y === 'number' ? pos.y : (P.y || 0);
    var dx = pos.x - P.x;
    var dy = py - (P.y || 0);
    var dz = pos.z - P.z;
    var d = Math.hypot(dx, dy, dz);
    if (d > R) return { ok: false, atten: 0, pan: 0, dist: d, lpf: 1200 };
    var norm = clamp(1 - d / R, 0, 1);
    var atten = Math.pow(norm, 1.35);
    var yaw = typeof P.yaw === 'number' ? P.yaw : 0;
    var rx = Math.cos(yaw);
    var rz = -Math.sin(yaw);
    var pan = d > 0.1 ? clamp(((dx * rx + dz * rz) / d) * 0.85, -0.85, 0.85) : 0;
    // Distance air-warmth lowpass (closer = clearer, farther = warmer)
    var lpf = 1400 + 4200 * norm;
    return { ok: true, atten: atten, pan: pan, dist: d, lpf: lpf };
  }

  // ---------------- ELEVATED 3D CLANSMAN VOICES ----------------
  // Natural Scottish Highland vowel formant targets [F1, F2, F3] (Hz)
  var FORMANT = {
    a: [680, 1150, 2450],  // warm open Highland 'ah'
    o: [460, 860, 2350],   // rounded 'och' / 'oh'
    u: [330, 760, 2250],   // deep 'oo'
    e: [510, 1520, 2480],  // warm 'eh' / 'aye'
    i: [340, 1980, 2680],  // gentle 'ee'
    m: [270, 1020, 2280]   // warm humming murmur
  };

  // Expressive syllable scripts per mood: [offset, dur, f0StartMul, f0EndMul, vStart, vEnd, breathAmp, amp]
  var MOOD_SCRIPTS = {
    greet: [
      // Warm friendly rising-falling Highland welcome ("och... aye-hm")
      [0.00, 0.17, 0.96, 1.12, 'o', 'a', 0.05, 0.78],
      [0.20, 0.28, 1.18, 0.92, 'a', 'e', 0.03, 0.88],
      [0.52, 0.15, 0.90, 0.84, 'm', 'o', 0.00, 0.44]
    ],
    trade: [
      // Pleased, hearty confirming chuckle/nod cadence ("aye! hm-hm")
      [0.00, 0.24, 1.14, 0.96, 'a', 'i', 0.04, 0.86],
      [0.27, 0.11, 1.06, 0.98, 'e', 'o', 0.04, 0.62],
      [0.41, 0.13, 1.00, 0.90, 'o', 'm', 0.03, 0.56]
    ],
    rally: [
      // Strong, proud 3-syllable Highland clansman battle-ready call (deep chest + short answering tail)
      [0.00, 0.20, 0.88, 1.08, 'o', 'a', 0.06, 0.92],
      [0.22, 0.32, 1.12, 0.96, 'a', 'o', 0.04, 1.00],
      [0.57, 0.14, 0.95, 0.86, 'o', 'm', 0.02, 0.52]
    ],
    warn: [
      // Low, urgent 3-syllable alert call when hostiles are near (hushed drop, sharp rise, clipped close)
      [0.00, 0.13, 0.92, 0.80, 'u', 'o', 0.06, 0.84],
      [0.16, 0.19, 0.84, 1.08, 'o', 'a', 0.05, 0.94],
      [0.38, 0.11, 1.00, 0.88, 'a', 'e', 0.04, 0.60]
    ]
  };

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pickVoiceProfile(who, opts) {
    var vType = opts && opts.voiceType;
    var seed = 0;
    if (who && (who.name || who.role)) {
      seed = hashStr(String(who.name || '') + ':' + String(who.role || ''));
    } else if (opts && opts.pos) {
      seed = hashStr(Math.round(opts.pos.x || 0) + ',' + Math.round(opts.pos.z || 0));
    } else {
      seed = Math.floor(Math.random() * 997);
    }
    var isFemale = vType === 'female' ? true : vType === 'male' ? false : ((seed % 5) === 0);
    var role = who && who.role ? String(who.role).toLowerCase() : '';
    var pitchJitter = 0.94 + ((seed % 13) / 100); // 0.94 .. 1.06
    var baseF0 = isFemale ? (184 * pitchJitter) : (112 * pitchJitter);
    if (!isFemale && (role === 'guard' || role === 'hunter')) baseF0 *= 0.93;
    if (!isFemale && role === 'miner') baseF0 *= 1.04;
    var fScale = isFemale ? 1.16 : 0.96;
    return { baseF0: baseF0, fScale: fScale, isFemale: isFemale, vibRate: 4.9 + (seed % 7) * 0.12 };
  }

  // Per-utterance micro-variation: each call picks a fresh contour variant, tempo, pitch,
  // formant colour and breath weight so repeated interactions never sound identical.
  var CONTOUR_VARIANTS = {
    greet: [[1.00, 1.00, 1.00], [1.04, 0.97, 1.03], [0.97, 1.05, 0.96], [1.02, 1.02, 0.94]],
    trade: [[1.00, 1.00, 1.00], [1.03, 0.98, 1.04], [0.98, 1.03, 0.97], [1.05, 1.00, 0.95]],
    rally: [[1.00, 1.00, 1.00], [0.97, 1.04, 1.02], [1.03, 0.97, 0.98], [1.00, 1.03, 0.95]],
    warn:  [[1.00, 1.00, 1.00], [1.03, 0.96, 1.02], [0.97, 1.04, 0.97], [1.01, 1.01, 1.04]]
  };
  var lastVarIdx = -1;

  function playClansmanVoice(mood, opts) {
    try {
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;

      var mKey = (mood && MOOD_SCRIPTS[mood]) ? mood : 'greet';
      var o = opts || {};
      var sp = computeSpatial(o.pos, o.radius || VOICE_RADIUS);
      if (!sp.ok || sp.atten <= 0.005) return false;

      var script = MOOD_SCRIPTS[mKey];
      var lastSyl = script[script.length - 1];
      var totalDur = (lastSyl[0] + lastSyl[1]) * 1.08 + 0.12;
      if (!claimVoice(AC, totalDur)) return false;

      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.012;
      var prof = pickVoiceProfile(o.who, o);
      var moodPitch = mKey === 'rally' ? 0.91 : mKey === 'warn' ? 0.87 : mKey === 'trade' ? 1.04 : 1.0;
      // Fresh per-utterance micro-variation (never the same variant twice in a row)
      var variants = CONTOUR_VARIANTS[mKey] || CONTOUR_VARIANTS.greet;
      var vIdx = Math.floor(Math.random() * variants.length);
      if (vIdx === lastVarIdx) vIdx = (vIdx + 1 + Math.floor(Math.random() * (variants.length - 1))) % variants.length;
      lastVarIdx = vIdx;
      var vMul = variants[vIdx];
      var tempo = 0.93 + Math.random() * 0.14;          // 0.93 .. 1.07 syllable timing
      var fJit = 0.975 + Math.random() * 0.05;          // formant colour drift
      var breathMul = 0.75 + Math.random() * 0.55;      // aspiration weight
      var vibDepthMul = 0.8 + Math.random() * 0.5;
      U.variations++;
      U.lastVariation = { mood: mKey, variant: vIdx, tempo: +tempo.toFixed(3) };
      var f0Base = prof.baseF0 * moodPitch * (0.965 + Math.random() * 0.07);

      // Voice output strip: distance air-warmth LPF -> gain -> stereo panner -> protective bus
      var vLpf = AC.createBiquadFilter();
      vLpf.type = 'lowpass';
      vLpf.frequency.setValueAtTime(sp.lpf, t0);
      vLpf.Q.value = 0.6;

      var vGain = AC.createGain();
      var masterLevel = clamp(sv * sp.atten * (typeof o.gain === 'number' ? o.gain : 0.42), 0.001, 0.85);
      vGain.gain.setValueAtTime(masterLevel, t0);

      var panner = makePanner(AC, sp.pan);
      vLpf.connect(vGain);
      vGain.connect(panner);
      panner.connect(bus);

      var gWave = getGlottalWave(AC);
      var pBuf = getPinkNoise(AC);

      // Shared formant filter bank (3 parallel natural human vocal formants)
      var fNodes = [];
      var fGains = [1.0, 0.56, 0.22];
      var fQs = [3.2, 4.2, 5.2];
      for (var fi = 0; fi < 3; fi++) {
        var bf = AC.createBiquadFilter();
        bf.type = 'bandpass';
        bf.Q.value = fQs[fi];
        var fg = AC.createGain();
        fg.gain.value = fGains[fi];
        bf.connect(fg);
        fg.connect(vLpf);
        fNodes.push(bf);
      }

      // Warm chest sub-resonance path (grounded human body, zero harshness)
      var chestLpf = AC.createBiquadFilter();
      chestLpf.type = 'lowpass';
      chestLpf.frequency.value = prof.isFemale ? 420 : 280;
      chestLpf.Q.value = 0.7;
      var chestGain = AC.createGain();
      chestGain.gain.value = mKey === 'rally' ? 0.38 : 0.28;
      chestLpf.connect(chestGain);
      chestGain.connect(vLpf);

      // Warm chest sub-harmonic body (one octave below the fundamental, softly rolled off)
      var subLpf = AC.createBiquadFilter();
      subLpf.type = 'lowpass';
      subLpf.frequency.value = prof.isFemale ? 260 : 170;
      subLpf.Q.value = 0.7;
      var subGain = AC.createGain();
      subGain.gain.value = mKey === 'rally' ? 0.30 : mKey === 'warn' ? 0.26 : 0.20;
      subLpf.connect(subGain);
      subGain.connect(vLpf);

      // Schedule each syllable smoothly
      for (var si = 0; si < script.length; si++) {
        var sy = script[si];
        var st = t0 + sy[0] * tempo + (si > 0 ? (Math.random() - 0.5) * 0.012 : 0);
        var dur = sy[1] * tempo * (0.97 + Math.random() * 0.06);
        var vm = vMul[Math.min(si, vMul.length - 1)];
        var fA = f0Base * sy[2] * vm;
        var fB = f0Base * sy[3] * vm;
        // Mid-syllable Highland inflection point (rise-then-settle or lean-then-lift)
        var midShape = (si % 2 === 0) ? 1.035 : 0.972;
        var fMid = Math.sqrt(fA * fB) * midShape * (0.99 + Math.random() * 0.02);
        var vA = FORMANT[sy[4]] || FORMANT.a;
        var vB = FORMANT[sy[5]] || vA;
        var brAmp = sy[6];
        var amp = sy[7];

        // Warm glottal source oscillator
        var osc = AC.createOscillator();
        if (gWave) osc.setPeriodicWave(gWave);
        else osc.type = 'triangle';
        osc.frequency.setValueAtTime(fA, st);
        osc.frequency.exponentialRampToValueAtTime(Math.max(55, fMid), st + dur * 0.38);
        osc.frequency.exponentialRampToValueAtTime(Math.max(55, fB), st + dur);

        // Gentle natural vocal vibrato
        var vib = AC.createOscillator();
        vib.type = 'sine';
        vib.frequency.setValueAtTime(prof.vibRate, st);
        var vibG = AC.createGain();
        vibG.gain.setValueAtTime(0.0001, st);
        vibG.gain.linearRampToValueAtTime(fA * 0.016 * vibDepthMul, st + dur * 0.55);
        vib.connect(vibG);
        vibG.connect(osc.frequency);

        // Warm chest sine layer
        var chestOsc = AC.createOscillator();
        chestOsc.type = 'sine';
        chestOsc.frequency.setValueAtTime(fA, st);
        chestOsc.frequency.exponentialRampToValueAtTime(Math.max(55, fMid), st + dur * 0.38);
        chestOsc.frequency.exponentialRampToValueAtTime(Math.max(55, fB), st + dur);

        // Sub-harmonic chest sine (f0 / 2) following the same contour
        var subOsc = AC.createOscillator();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(Math.max(40, fA * 0.5), st);
        subOsc.frequency.exponentialRampToValueAtTime(Math.max(40, fMid * 0.5), st + dur * 0.38);
        subOsc.frequency.exponentialRampToValueAtTime(Math.max(40, fB * 0.5), st + dur);
        var subEnv = AC.createGain();
        subEnv.gain.setValueAtTime(0.0001, st);
        subEnv.gain.linearRampToValueAtTime(amp * 0.9, st + Math.min(0.045, dur * 0.3));
        subEnv.gain.exponentialRampToValueAtTime(0.0001, st + dur);
        subOsc.connect(subEnv);
        subEnv.connect(subLpf);
        subOsc.start(st);
        subOsc.stop(st + dur + 0.03);

        // Syllable amplitude envelope (soft natural onset & tapered release)
        var sEnv = AC.createGain();
        var atk = Math.min(0.032, dur * 0.28);
        var relStart = st + dur * 0.68;
        sEnv.gain.setValueAtTime(0.0001, st);
        sEnv.gain.linearRampToValueAtTime(amp, st + atk);
        sEnv.gain.setValueAtTime(amp * 0.92, relStart);
        sEnv.gain.exponentialRampToValueAtTime(0.0001, st + dur);

        osc.connect(sEnv);
        for (var fj = 0; fj < 3; fj++) {
          fNodes[fj].frequency.setValueAtTime(vA[fj] * prof.fScale * fJit, st);
          fNodes[fj].frequency.linearRampToValueAtTime(vB[fj] * prof.fScale * fJit, st + dur);
          sEnv.connect(fNodes[fj]);
        }

        var cEnv = AC.createGain();
        cEnv.gain.setValueAtTime(0.0001, st);
        cEnv.gain.linearRampToValueAtTime(amp, st + atk);
        cEnv.gain.exponentialRampToValueAtTime(0.0001, st + dur);
        chestOsc.connect(cEnv);
        cEnv.connect(chestLpf);

        osc.start(st);
        vib.start(st);
        chestOsc.start(st);
        osc.stop(st + dur + 0.03);
        vib.stop(st + dur + 0.03);
        chestOsc.stop(st + dur + 0.03);

        // Natural consonant attack: soft voiced 'h'/'ch'-like onset body (300-520 Hz knock)
        // on the first syllable, plus a lighter articulatory tick between syllables.
        {
          var cSrc = AC.createBufferSource();
          cSrc.buffer = pBuf;
          var cF = AC.createBiquadFilter();
          cF.type = 'bandpass';
          cF.frequency.value = (si === 0 ? 460 : 380) * prof.fScale * (0.94 + Math.random() * 0.12);
          cF.Q.value = 2.6;
          var cG = AC.createGain();
          var cAmp = (si === 0 ? 0.16 : 0.07) * amp * (0.8 + Math.random() * 0.4);
          var cDur = si === 0 ? 0.035 : 0.022;
          cG.gain.setValueAtTime(0.0001, st);
          cG.gain.linearRampToValueAtTime(cAmp, st + 0.005);
          cG.gain.exponentialRampToValueAtTime(0.0001, st + cDur);
          cSrc.connect(cF);
          cF.connect(cG);
          cG.connect(vLpf);
          cSrc.start(st, Math.random() * 0.8);
          cSrc.stop(st + cDur + 0.02);
        }

        // Subtle warm aspirated breath onset (550-1100 Hz, zero harsh hiss)
        brAmp = brAmp * breathMul;
        if (brAmp > 0.005) {
          var bSrc = AC.createBufferSource();
          bSrc.buffer = pBuf;
          var bF = AC.createBiquadFilter();
          bF.type = 'bandpass';
          bF.frequency.value = 820 * prof.fScale;
          bF.Q.value = 1.4;
          var bG = AC.createGain();
          var bDur = Math.min(0.06, dur * 0.35);
          bG.gain.setValueAtTime(0.0001, st);
          bG.gain.linearRampToValueAtTime(brAmp, st + 0.012);
          bG.gain.exponentialRampToValueAtTime(0.0001, st + bDur);
          bSrc.connect(bF);
          bF.connect(bG);
          bG.connect(vLpf);
          bSrc.start(st, Math.random() * 0.8);
          bSrc.stop(st + bDur + 0.02);
        }
      }

      U.plays++;
      U.voicePlays++;
      U.byMood[mKey] = (U.byMood[mKey] || 0) + 1;
      U.lastVoice = mKey;
      return true;
    } catch (e) {
      ERR('voice', e);
      return false;
    }
  }
  U.playClansmanVoice = playClansmanVoice;

  // ---------------- ELEVATED LIVING HIGHLAND SOUNDSCAPE ----------------
  // 1) Silky Dynamic Highland Wind Gusts Through Heather (180-650 Hz, strict 1.4 kHz ceiling, zero hiss)
  //    Each gust breathes through 2-3 organic swells that rise and recede at different speeds,
  //    with a slow stereo drift and a soft low heather-rustle body so it never feels static.
  function playWindGust(opts) {
    try {
      if (isUnderground()) return false;
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;

      var o = opts || {};
      var dur = clamp(o.dur || (4.2 + Math.random() * 2.2), 2.0, 7.0);
      if (!claimVoice(AC, dur)) return false;

      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.02;
      var src = AC.createBufferSource();
      src.buffer = getPinkNoise(AC);
      src.loop = true;

      // Dual warm low-mid resonant breeze filters + strict 1400 Hz LPF guard (zero hiss)
      var bp1 = AC.createBiquadFilter();
      bp1.type = 'bandpass';
      var f1 = 200 + Math.random() * 130;
      bp1.frequency.setValueAtTime(f1, t0);
      bp1.frequency.linearRampToValueAtTime(f1 + 110, t0 + dur * 0.38);
      bp1.frequency.linearRampToValueAtTime(f1 + 40, t0 + dur * 0.7);
      bp1.frequency.linearRampToValueAtTime(Math.max(180, f1 - 30), t0 + dur);
      bp1.Q.value = 1.9;

      var bp2 = AC.createBiquadFilter();
      bp2.type = 'bandpass';
      var f2 = 420 + Math.random() * 170;
      bp2.frequency.setValueAtTime(f2, t0);
      bp2.frequency.linearRampToValueAtTime(Math.min(650, f2 + 95), t0 + dur * 0.45);
      bp2.frequency.linearRampToValueAtTime(Math.min(620, f2 + 20), t0 + dur * 0.75);
      bp2.frequency.linearRampToValueAtTime(f2 - 40, t0 + dur);
      bp2.Q.value = 2.2;

      var lpfGuard = AC.createBiquadFilter();
      lpfGuard.type = 'lowpass';
      lpfGuard.frequency.value = 1400;
      lpfGuard.Q.value = 0.6;

      // Organic multi-swell envelope: gentle rise, brief lull, second (sometimes third) swell, long recede
      var env = AC.createGain();
      var peak = clamp(sv * (typeof o.gain === 'number' ? o.gain : 0.14), 0.001, 0.25);
      var swells = Math.random() < 0.45 ? 3 : 2;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak * (0.85 + Math.random() * 0.15), t0 + dur * (0.20 + Math.random() * 0.06));
      env.gain.linearRampToValueAtTime(peak * (0.38 + Math.random() * 0.14), t0 + dur * 0.40);
      env.gain.linearRampToValueAtTime(peak, t0 + dur * (0.55 + Math.random() * 0.05));
      if (swells === 3) {
        env.gain.linearRampToValueAtTime(peak * (0.55 + Math.random() * 0.1), t0 + dur * 0.70);
        env.gain.linearRampToValueAtTime(peak * (0.78 + Math.random() * 0.12), t0 + dur * 0.80);
      }
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      // Slow stereo drift across the gust (wind moving over the moor)
      var panVal = typeof o.pan === 'number' ? o.pan : ((Math.random() * 2 - 1) * 0.6);
      var panner = makePanner(AC, panVal);
      if (panner.pan && typeof panner.pan.linearRampToValueAtTime === 'function') {
        var drift = (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.22);
        panner.pan.linearRampToValueAtTime(clamp(panVal + drift, -0.85, 0.85), t0 + dur);
      }

      src.connect(bp1);
      src.connect(bp2);
      bp1.connect(lpfGuard);
      bp2.connect(lpfGuard);
      lpfGuard.connect(env);
      env.connect(panner);
      panner.connect(bus);

      src.start(t0, Math.random() * 1.2);
      src.stop(t0 + dur + 0.05);

      U.plays++;
      U.windPlays++;
      U.lastSurface = 'wind';
      return true;
    } catch (e) {
      ERR('wind', e);
      return false;
    }
  }
  U.playWindGust = playWindGust;

  // 2) Lochside Water Lap (soft musical resonant water ripples & gentle shoreline lap)
  function playWaterLap(opts) {
    try {
      if (isUnderground()) return false;
      var sv = sfxVol();
      if (sv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;

      var o = opts || {};
      var dur = 2.2;
      if (!claimVoice(AC, dur)) return false;

      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.02;
      var level = clamp(sv * (typeof o.gain === 'number' ? o.gain : 0.12), 0.001, 0.22);
      var panVal = typeof o.pan === 'number' ? o.pan : ((Math.random() * 2 - 1) * 0.55);
      var panner = makePanner(AC, panVal);
      panner.connect(bus);

      // Gentle shoreline wash swell (240-480 Hz, zero fizz)
      var wash = AC.createBufferSource();
      wash.buffer = getPinkNoise(AC);
      var wBp = AC.createBiquadFilter();
      wBp.type = 'bandpass';
      wBp.frequency.setValueAtTime(260, t0);
      wBp.frequency.linearRampToValueAtTime(440, t0 + 0.75);
      wBp.frequency.linearRampToValueAtTime(240, t0 + 1.9);
      wBp.Q.value = 2.4;
      var wEnv = AC.createGain();
      wEnv.gain.setValueAtTime(0.0001, t0);
      wEnv.gain.linearRampToValueAtTime(level * 0.85, t0 + 0.55);
      wEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.95);
      wash.connect(wBp);
      wBp.connect(wEnv);
      wEnv.connect(panner);
      wash.start(t0, Math.random() * 1.1);
      wash.stop(t0 + 2.0);

      // 3 soft musical resonant water ripple blooms (340-760 Hz)
      var freqs = [370 + Math.random() * 60, 520 + Math.random() * 80, 440 + Math.random() * 90];
      for (var i = 0; i < 3; i++) {
        var rt = t0 + 0.18 + i * 0.38 + Math.random() * 0.12;
        var ro = AC.createOscillator();
        ro.type = 'sine';
        ro.frequency.setValueAtTime(freqs[i], rt);
        ro.frequency.exponentialRampToValueAtTime(freqs[i] * 1.24, rt + 0.14);
        var re = AC.createGain();
        re.gain.setValueAtTime(0.0001, rt);
        re.gain.linearRampToValueAtTime(level * 0.36, rt + 0.025);
        re.gain.exponentialRampToValueAtTime(0.0001, rt + 0.22);
        ro.connect(re);
        re.connect(panner);
        ro.start(rt);
        ro.stop(rt + 0.25);
      }

      U.plays++;
      U.waterPlays++;
      U.lastSurface = 'water';
      return true;
    } catch (e) {
      ERR('water', e);
      return false;
    }
  }
  U.playWaterLap = playWaterLap;

  // 3) Distant Highland Valley Echoes (Celtic harp fifth shimmer or far-off warm Highland drone swell)
  function playValleyEcho(opts) {
    try {
      if (isUnderground()) return false;
      if (isUfoBattleActive()) return false;
      var mv = musicVol();
      if (mv <= 0) return false;
      var AC = getAC();
      if (!AC) return false;

      var o = opts || {};
      var style = o.style || (Math.random() < 0.6 ? 'harp' : 'drone');
      var dur = style === 'harp' ? 4.2 : 5.4;
      if (!claimVoice(AC, dur)) return false;

      var bus = getBus(AC);
      var t0 = (AC.currentTime || 0) + 0.03;
      // Tucked gently at ~-22 dB so it never clashes with the main theme
      var baseGain = clamp(mv * (typeof o.gain === 'number' ? o.gain : 0.08), 0.001, 0.14);

      var lpf = AC.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = style === 'harp' ? 2400 : 520;
      lpf.Q.value = 0.65;

      var panVal = typeof o.pan === 'number' ? o.pan : ((Math.random() * 2 - 1) * 0.5);
      var panner = makePanner(AC, panVal);
      lpf.connect(panner);
      panner.connect(bus);

      if (style === 'harp') {
        // Lush dreamy stereo Celtic harp: exactly 3 notes, D-pentatonic / open-fifth shapes,
        // soft plucked attack, warm woody body resonance and a long gentle decay.
        var shapes = [
          [293.66, 440.0, 587.33],   // D4 A4 D5 open fifth + octave
          [220.0, 329.63, 440.0],    // A3 E4 A5-ish open fifth
          [293.66, 369.99, 440.0],   // D4 F#4 A4 (warm major colour)
          [246.94, 369.99, 493.88],  // B3 F#4 B4 open fifth
          [329.63, 440.0, 587.33]    // E4 A4 D5 pentatonic descent colour
        ];
        var notes = shapes[Math.floor(Math.random() * shapes.length)];
        var hWave = getHarpWave(AC);
        var spacing = 0.26 + Math.random() * 0.1;
        var side = Math.random() < 0.5 ? -1 : 1;
        for (var i = 0; i < 3; i++) {
          var nt = t0 + i * spacing + (i > 0 ? Math.random() * 0.03 : 0);
          var nf = notes[i];
          var ampN = baseGain * (1.0 - i * 0.1) * (0.92 + Math.random() * 0.12);
          var decay = 2.8 + Math.random() * 0.6 - i * 0.15;

          // Each note sits in its own stereo spot, spreading the arpeggio across the valley
          var nPan = makePanner(AC, clamp(panVal + side * (i - 1) * 0.32, -0.8, 0.8));
          nPan.connect(lpf);

          // Fundamental string (harp wave) with soft pluck attack
          var ho = AC.createOscillator();
          if (hWave) ho.setPeriodicWave(hWave);
          else ho.type = 'triangle';
          ho.frequency.setValueAtTime(nf, nt);
          var he = AC.createGain();
          he.gain.setValueAtTime(0.0001, nt);
          he.gain.linearRampToValueAtTime(ampN, nt + 0.009);
          he.gain.exponentialRampToValueAtTime(ampN * 0.42, nt + 0.55);
          he.gain.exponentialRampToValueAtTime(0.0001, nt + decay);
          ho.connect(he);
          he.connect(nPan);
          ho.start(nt);
          ho.stop(nt + decay + 0.05);

          // Warm woody body resonance (octave below, sine, slower bloom)
          var wo = AC.createOscillator();
          wo.type = 'sine';
          wo.frequency.setValueAtTime(nf * 0.5, nt);
          var we = AC.createGain();
          we.gain.setValueAtTime(0.0001, nt);
          we.gain.linearRampToValueAtTime(ampN * 0.30, nt + 0.03);
          we.gain.exponentialRampToValueAtTime(0.0001, nt + decay * 0.8);
          wo.connect(we);
          we.connect(nPan);
          wo.start(nt);
          wo.stop(nt + decay * 0.8 + 0.05);

          // Soft fingernail pluck transient (band-limited, low level, no click/hiss)
          var pk = AC.createBufferSource();
          pk.buffer = getPinkNoise(AC);
          var pkF = AC.createBiquadFilter();
          pkF.type = 'bandpass';
          pkF.frequency.value = Math.min(2200, nf * 3.0);
          pkF.Q.value = 2.0;
          var pkG = AC.createGain();
          pkG.gain.setValueAtTime(0.0001, nt);
          pkG.gain.linearRampToValueAtTime(ampN * 0.18, nt + 0.003);
          pkG.gain.exponentialRampToValueAtTime(0.0001, nt + 0.035);
          pk.connect(pkF);
          pkF.connect(pkG);
          pkG.connect(nPan);
          pk.start(nt, Math.random() * 0.9);
          pk.stop(nt + 0.06);
        }
        // Soft distant stereo valley echo repeat of the last note, on the opposite side
        var ePan = makePanner(AC, -panVal * 0.85 - side * 0.2);
        ePan.connect(bus);
        var eLpf = AC.createBiquadFilter();
        eLpf.type = 'lowpass';
        eLpf.frequency.value = 1400;
        eLpf.connect(ePan);
        var eo = AC.createOscillator();
        eo.type = 'sine';
        eo.frequency.setValueAtTime(notes[2], t0 + spacing * 2 + 0.95);
        var ee = AC.createGain();
        ee.gain.setValueAtTime(0.0001, t0 + spacing * 2 + 0.95);
        ee.gain.linearRampToValueAtTime(baseGain * 0.32, t0 + spacing * 2 + 1.08);
        ee.gain.exponentialRampToValueAtTime(0.0001, t0 + spacing * 2 + 3.6);
        eo.connect(ee);
        ee.connect(eLpf);
        eo.start(t0 + spacing * 2 + 0.95);
        eo.stop(t0 + spacing * 2 + 3.7);
        U.harpPlays++;
      } else {
        // Far-off warm Highland open-fifth drone swell (D2 + A2 + soft D3)
        var droneNotes = [73.42, 110.0, 146.83];
        var droneAmps = [0.65, 0.55, 0.25];
        for (var j = 0; j < droneNotes.length; j++) {
          var dOsc = AC.createOscillator();
          dOsc.type = j === 0 ? 'triangle' : 'sine';
          dOsc.frequency.setValueAtTime(droneNotes[j], t0);
          var dEnv = AC.createGain();
          dEnv.gain.setValueAtTime(0.0001, t0);
          dEnv.gain.linearRampToValueAtTime(baseGain * droneAmps[j], t0 + 2.1);
          dEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          dOsc.connect(dEnv);
          dEnv.connect(lpf);
          dOsc.start(t0);
          dOsc.stop(t0 + dur + 0.05);
        }
      }

      U.plays++;
      U.valleyPlays++;
      U.lastSurface = 'valley:' + style;
      return true;
    } catch (e) {
      ERR('valley', e);
      return false;
    }
  }
  U.playValleyEcho = playValleyEcho;

  // ---------------- AUTOMATIC HOOKS & LIGHTWEIGHT SCHEDULERS ----------------
  // 1) CustomEvent listener: glx:clansman-voice
  function onClansmanEvent(ev) {
    try {
      var d = (ev && ev.detail) || {};
      playClansmanVoice(d.mood || 'greet', d);
    } catch (e) { ERR('event', e); }
  }
  try {
    if (typeof WIN.addEventListener === 'function') {
      WIN.addEventListener('glx:clansman-voice', onClansmanEvent);
    }
  } catch (e) { ERR('listen', e); }

  // 2) Cleanly elevate existing window.__c100.voice (clansman trade / greeting / chatter / rant)
  var C100_MOOD_MAP = {
    open: 'greet', ochaye: 'greet', oohaye: 'greet', happy: 'greet', huh: 'greet',
    rright: 'greet', hrr: 'greet', mumble: 'greet',
    aye: 'trade', hehheh: 'trade',
    rant: 'rally', grr: 'rally',
    ach: 'warn', grumble: 'warn', wheesht: 'warn', hmmph: 'warn', hmm: 'warn'
  };

  function hookC100Voice() {
    try {
      var c100 = WIN.__c100;
      if (!c100 || typeof c100.voice !== 'function' || c100.voice.__glxCH349) return false;
      var origVoice = c100.voice;
      var wrapped = function (kind, pos, who) {
        if (kind === 'yawn' || (who && who.sleeping)) {
          return origVoice.apply(this, arguments);
        }
        var mood = C100_MOOD_MAP[kind] || 'greet';
        var played = playClansmanVoice(mood, { pos: pos, who: who });
        if (!played) return origVoice.apply(this, arguments);
        if (who) {
          who.lastSay = kind;
          who.chatT = Math.max(who.chatT || 0, 2.2);
        }
      };
      wrapped.__glxCH349 = true;
      c100.voice = wrapped;
      U.hookedC100 = 1;
      return true;
    } catch (e) {
      ERR('hookC100', e);
      return false;
    }
  }

  // 3) v1.2.373: proximity auto-greeting disabled (LT interact only); if (true) return;
  var clanCooldown = new WeakMap();
  var nextWindAt = 0;
  var nextValleyAt = 0;
  var proxTimer = null;
  var atmoTimer = null;

  function findClansmanLists() {
    var out = [];
    var mobs = g('mobs');
    if (Array.isArray(mobs)) out.push(mobs);
    var npcs = g('npcs');
    if (Array.isArray(npcs) && npcs !== mobs) out.push(npcs);
    var animals = g('animals');
    if (Array.isArray(animals) && animals !== mobs && animals !== npcs) out.push(animals);
    return out;
  }

  function hasHostileNear(pos, radius) {
    var mobs = g('mobs');
    if (!Array.isArray(mobs) || !pos) return false;
    var r2 = radius * radius;
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (!m || !m.hostile || m.kind === 'clansman' || !(m.hp > 0) || !m.g || !m.g.position) continue;
      var q = m.g.position;
      var dx = q.x - pos.x, dz = q.z - pos.z;
      if (dx * dx + dz * dz <= r2) return true;
    }
    return false;
  }

  function proximityTick() {
    try {
      if (!U.hookedC100) hookC100Voice();
      if (g('paused') || g('dead') || g('started') === false || (typeof SET !== 'undefined' && SET && SET.noMobs)) return;
      var P = g('P');
      if (!P || typeof P.x !== 'number') return;
      var now = Date.now();
      var lists = findClansmanLists();
      for (var li = 0; li < lists.length; li++) {
        var arr = lists[li];
        for (var i = 0; i < arr.length; i++) {
          var a = arr[i];
          if (!a || a.kind !== 'clansman' || a.sleeping || a.trading) continue;
          if (typeof a.hp === 'number' && a.hp <= 0) continue;
          var pos = (a.g && a.g.position) ? a.g.position : a.pos;
          if (!pos || typeof pos.x !== 'number') continue;
          var d = Math.hypot(pos.x - P.x, (pos.y || P.y) - P.y, pos.z - P.z);
          if (d > 12) continue;
          var lastAt = clanCooldown.get(a) || 0;
          if (now - lastAt < 14000) continue;
          var mood = a.tgt ? 'rally' : (hasHostileNear(pos, 16) ? 'warn' : 'greet');
          if (playClansmanVoice(mood, { pos: pos, who: a })) {
            clanCooldown.set(a, now);
            return; // max 1 proximity greeting per tick
          }
        }
      }
    } catch (e) { ERR('prox', e); }
  }

  function soundscapeTick() {
    try {
      if (g('paused') || g('dead') || g('started') === false) return;
      if (isUnderground()) return;
      var now = Date.now();
      if (now >= nextWindAt) {
        if (isNearWater() && Math.random() < 0.55) playWaterLap();
        else playWindGust();
        nextWindAt = now + 6500 + Math.floor(Math.random() * 7500); // 6.5 - 14s
      }
      if (now >= nextValleyAt) {
        playValleyEcho();
        nextValleyAt = now + 25000 + Math.floor(Math.random() * 20000); // 25 - 45s
      }
    } catch (e) { ERR('atmo', e); }
  }

  function startTimers() {
    var now = Date.now();
    nextWindAt = now + 4500;
    nextValleyAt = now + 18000;
    hookC100Voice();
    proxTimer = WIN.setInterval(proximityTick, 2500);
    atmoTimer = WIN.setInterval(soundscapeTick, 4500);
    U.timers = 2;
  }

  U.stopTimers = function () {
    if (proxTimer) { WIN.clearInterval(proxTimer); proxTimer = null; }
    if (atmoTimer) { WIN.clearInterval(atmoTimer); atmoTimer = null; }
    U.timers = 0;
    return true;
  };

  startTimers();
})(typeof window !== 'undefined' ? window : this);
