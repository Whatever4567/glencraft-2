
/* GLX-AUDIO-338 (Muzic, v1.2.338): Cave Hiss Glitch Guard + Crisp Sonic Screwdriver Audio.
   1) Cave Hiss Fix:
      - Caps glx-ambbeds cave pink-noise levels (LV.cave <= 0.020, LV.caveAir <= 0.006).
      - Caps GLX-UKS / liminal ConvolverNode wet sends in caves (<= 0.16) so 2.2s-5.5s white-noise IRs
        never turn continuous cave beds into a loud roaring hiss wall on mobile Android Chrome.
      - Caps DelayNode feedback gains in caves (<= 0.24) and clamps extreme BiquadFilterNode Q (> 7.5).
      - Splices a smooth underground de-hiss stage (1800 Hz high-shelf -11 dB + 2400 Hz gentle low-pass
        + DynamicsCompressorNode safety ceiling) onto master so loud spikes or resume flushes cannot occur.
   2) Sonic Screwdriver Procedural Synthesizer (window.__sonicAudio338):
      - Twin detuned oscillators (sine + soft triangle) + octave shimmer partial + 14-22 Hz smooth LFO warble
        + subtle resonant band-pass sparkle; zero external files, click-free ADSR, wired to AC & SET.sfx.
      - Cues: zapFreeze(), zapUnfreeze(), buzz(durSec), startHold(), stopHold() (2.5s auto-cap).
      - Auto-wired events: 'glx:sonic-zap' ({ detail: { frozen: true/false } }) and 'glx:sonic-buzz'.
   Off-switches: ?noaudio338, window.__noAudio338 = 1, or localStorage.glen_noaudio338 = '1'.
   QA hook: window.__audio338 = { on, off, caveCapped, hissFixes, sonicPlays, lastSonic, err, testCave, testSonic }. */
(function audio338(WIN) {
  'use strict';
  let lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_noaudio338') === '1'); } catch (_) {}
  const qs = (typeof location !== 'undefined' && location.search) || '';
  const OFF = !!(WIN.__noAudio338 || /[?&]noaudio338\b/i.test(qs) || lsOff);

  if (OFF) {
    WIN.__audio338 = {
      on: 0, off: 1, caveCapped: 0, hissFixes: 0, sonicPlays: 0, lastSonic: null, err: null,
      testCave: () => false, testSonic: () => false
    };
    WIN.__sonicAudio338 = {
      off: 1, zapFreeze: () => false, zapUnfreeze: () => false, buzz: () => false,
      startHold: () => false, stopHold: () => false
    };
    return;
  }

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const U = WIN.__audio338 = {
    on: 1, off: 0, caveCapped: 0, hissFixes: 0, sonicPlays: 0, lastSonic: null, err: null,
    testCave: null, testSonic: null
  };
  const ERR = (tag, e) => {
    if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 220);
  };

  const GET = {};
  function g(k) {
    try {
      const v = (GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;')))();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }

  function setTarget(param, val, t, tc) {
    if (!param) return;
    try {
      if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(val, t, tc);
      else if (typeof param.setValueAtTime === 'function') param.setValueAtTime(val, t);
      else param.value = val;
    } catch (_) {
      try { param.value = val; } catch (_) {}
    }
  }

  function sfxScale() {
    try {
      const SET = g('SET');
      if (SET && typeof SET.sfx === 'number') return clamp(SET.sfx, 0, 1);
    } catch (_) {}
    return 0.7;
  }

  // ---------------- CAVE DETECTION ----------------
  let forcedCave = null;
  function detectCave() {
    if (typeof forcedCave === 'number') return clamp(forcedCave, 0, 1);
    let cf = 0;
    try {
      const uks = WIN.__uks;
      if (uks && uks.cave) cf = Math.max(cf, 0.85);
      const ck = g('caveK');
      if (typeof ck === 'number' && isFinite(ck)) cf = Math.max(cf, clamp(ck, 0, 1));
      const cd = g('caveDepth');
      if (typeof cd === 'function') {
        const d = cd();
        if (typeof d === 'number' && isFinite(d) && d > 2.2) cf = Math.max(cf, clamp((d - 2.2) / 5.5, 0, 1));
      }
      const ab = WIN.__ambBeds;
      if (ab && ab.S && typeof ab.S.cave === 'number') cf = Math.max(cf, clamp(ab.S.cave, 0, 1));
      const aa = WIN.__adaptiveAtmo336;
      if (aa && aa.blend && typeof aa.blend.cave === 'number') cf = Math.max(cf, clamp(aa.blend.cave, 0, 1));
      const DIM = g('DIM');
      if (DIM && DIM.cur && /cave|deep|agartha/i.test(String(DIM.cur.name || DIM.cur.id || DIM.cur))) cf = 1;
    } catch (_) {}
    return clamp(cf, 0, 1);
  }

  // ---------------- CAVE HISS GUARDS & MASTER SAFETY CHAIN ----------------
  const MAX_CONV_WET_CAVE = 0.16;
  const MAX_DLY_FB_CAVE = 0.24;
  const MAX_FILTER_Q_CAVE = 6.5;
  const MAX_FILTER_Q_GLOBAL = 8.0;
  const MAX_AMBBED_CAVE = 0.020;
  const MAX_AMBBED_AIR = 0.006;
  const MAX_ATMO_SOFT_CAVE = 0.24; // 0.145 * 0.24 = 0.0348 <= 0.035

  const trackedConvWets = [];
  const trackedDlyFbs = [];
  const trackedAtmoOuts = [];
  const seenNodes = typeof WeakSet !== 'undefined' ? new WeakSet() : null;

  function remember(list, node) {
    if (!node) return;
    if (seenNodes) {
      if (seenNodes.has(node)) return;
      seenNodes.add(node);
    } else if (list.indexOf(node) >= 0) return;
    if (list.length < 48) list.push(node);
  }

  function wrapGainCap(gainNode, getMax) {
    if (!gainNode || !gainNode.gain || gainNode.__glx338Capped) return;
    gainNode.__glx338Capped = 1;
    const p = gainNode.gain;
    const wrapMethod = (fnName) => {
      if (typeof p[fnName] !== 'function') return;
      const origFn = p[fnName].bind(p);
      p[fnName] = function (val) {
        const cap = getMax();
        if (cap != null && typeof val === 'number' && val > cap) {
          val = cap;
          U.caveCapped++;
        }
        const args = Array.prototype.slice.call(arguments);
        args[0] = val;
        return origFn.apply(p, args);
      };
    };
    wrapMethod('setTargetAtTime');
    wrapMethod('setValueAtTime');
    wrapMethod('linearRampToValueAtTime');
    wrapMethod('exponentialRampToValueAtTime');
  }

  let curCave = 0;
  function installPrototypeGuards() {
    try {
      const AN = WIN.AudioNode;
      if (AN && AN.prototype && typeof AN.prototype.connect === 'function' && !AN.prototype.connect.__glx338) {
        const prevConnect = AN.prototype.connect;
        const wrappedConnect = function (dest) {
          try {
            if (this && dest) {
              // Capture ConvolverNode -> wet GainNode
              if (typeof WIN.ConvolverNode !== 'undefined' && this instanceof WIN.ConvolverNode && dest.gain) {
                remember(trackedConvWets, dest);
                wrapGainCap(dest, () => curCave > 0.25 ? MAX_CONV_WET_CAVE : null);
                U.hissFixes++;
              }
              // Capture feedback GainNode -> DelayNode
              if (typeof WIN.DelayNode !== 'undefined' && dest instanceof WIN.DelayNode && this.gain) {
                remember(trackedDlyFbs, this);
                wrapGainCap(this, () => curCave > 0.25 ? MAX_DLY_FB_CAVE : null);
                U.hissFixes++;
              }
              // Capture adaptive-atmo softOut (0.86) -> master
              const master = g('master');
              if (master && dest === master && this.gain && Math.abs((this.gain.value || 0) - 0.86) < 0.02) {
                remember(trackedAtmoOuts, this);
                U.hissFixes++;
              }
            }
          } catch (_) {}
          return prevConnect.apply(this, arguments);
        };
        wrappedConnect.__glx338 = 1;
        AN.prototype.connect = wrappedConnect;
      }

      // Clamp extreme BiquadFilterNode Q values (prevents wind/whistle self-oscillation on mobile)
      const CtxCtor = WIN.AudioContext || WIN.webkitAudioContext;
      if (CtxCtor && CtxCtor.prototype && typeof CtxCtor.prototype.createBiquadFilter === 'function' && !CtxCtor.prototype.createBiquadFilter.__glx338) {
        const prevCreateBF = CtxCtor.prototype.createBiquadFilter;
        const wrappedBF = function () {
          const bf = prevCreateBF.apply(this, arguments);
          try {
            if (bf && bf.Q && !bf.Q.__glx338Q) {
              bf.Q.__glx338Q = 1;
              ['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime'].forEach(fn => {
                if (typeof bf.Q[fn] !== 'function') return;
                const origFn = bf.Q[fn].bind(bf.Q);
                bf.Q[fn] = function (val) {
                  const limit = curCave > 0.25 ? MAX_FILTER_Q_CAVE : MAX_FILTER_Q_GLOBAL;
                  if (typeof val === 'number' && val > limit) {
                    val = limit;
                    U.caveCapped++;
                  }
                  const args = Array.prototype.slice.call(arguments);
                  args[0] = val;
                  return origFn.apply(bf.Q, args);
                };
              });
            }
          } catch (_) {}
          return bf;
        };
        wrappedBF.__glx338 = 1;
        CtxCtor.prototype.createBiquadFilter = wrappedBF;
      }
    } catch (e) {
      ERR('protoGuard', e);
    }
  }

  let masterChainAC = null;
  let masterChain = null;
  function ensureMasterSafety(AC, master) {
    if (!AC || !master) return null;
    if (masterChain && masterChainAC === AC) return masterChain;
    try {
      const t = AC.currentTime || 0;
      const shelf = AC.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.setValueAtTime(1800, t);
      shelf.gain.setValueAtTime(0, t);

      const lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(18000, t);
      lp.Q.setValueAtTime(0.65, t);

      const trim = AC.createGain();
      trim.gain.setValueAtTime(1, t);

      let comp = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        comp = AC.createDynamicsCompressor();
        try {
          comp.threshold.setValueAtTime(-12, t);
          comp.knee.setValueAtTime(10, t);
          comp.ratio.setValueAtTime(10, t);
          comp.attack.setValueAtTime(0.003, t);
          comp.release.setValueAtTime(0.16, t);
        } catch (_) {}
      } else {
        comp = AC.createGain();
        comp.gain.setValueAtTime(0.95, t);
      }

      // Splice gently onto master output without breaking GLX-UKS routing
      try { master.disconnect(); } catch (_) {}
      master.connect(shelf);
      shelf.connect(lp);
      lp.connect(trim);
      trim.connect(comp);
      // Connecting to AC.destination lets GLX-UKS intercept into revIn if active, or go straight to speakers
      comp.connect(AC.destination);

      masterChain = { shelf, lp, trim, comp };
      masterChainAC = AC;
      U.hissFixes++;
      return masterChain;
    } catch (e) {
      ERR('masterSafety', e);
      return null;
    }
  }

  let ambBedsCapped = false;
  function capAmbBeds() {
    try {
      const ab = WIN.__ambBeds;
      if (ab && ab.LV) {
        let changed = false;
        if (typeof ab.LV.cave === 'number' && ab.LV.cave > MAX_AMBBED_CAVE) {
          ab.LV.cave = MAX_AMBBED_CAVE;
          changed = true;
        }
        if (typeof ab.LV.caveAir === 'number' && ab.LV.caveAir > MAX_AMBBED_AIR) {
          ab.LV.caveAir = MAX_AMBBED_AIR;
          changed = true;
        }
        if (changed) {
          U.caveCapped++;
          if (!ambBedsCapped) { ambBedsCapped = true; U.hissFixes++; }
        }
      }
    } catch (e) {
      ERR('ambBeds', e);
    }
  }

  function tickCaveGuard() {
    try {
      capAmbBeds();
      curCave = detectCave();
      const AC = g('AC'), master = g('master');
      if (!AC || !master) return;
      const chain = ensureMasterSafety(AC, master);
      const t = AC.currentTime || 0;

      if (chain) {
        // Smooth underground de-hiss: -11 dB shelf above 1800 Hz, gentle 2400 Hz low-pass, 0.78 trim
        const shelfDb = -11 * curCave;
        const lpHz = 18000 * Math.pow(2400 / 18000, curCave);
        const trimVal = 1 - 0.22 * curCave;
        setTarget(chain.shelf.gain, shelfDb, t, 0.35);
        setTarget(chain.lp.frequency, lpHz, t, 0.35);
        setTarget(chain.trim.gain, trimVal, t, 0.35);
        if (curCave > 0.25) U.caveCapped++;
      }

      if (curCave > 0.25) {
        for (let i = 0; i < trackedConvWets.length; i++) {
          const n = trackedConvWets[i];
          if (n && n.gain && n.gain.value > MAX_CONV_WET_CAVE) {
            setTarget(n.gain, MAX_CONV_WET_CAVE, t, 0.2);
            U.caveCapped++;
          }
        }
        for (let i = 0; i < trackedDlyFbs.length; i++) {
          const n = trackedDlyFbs[i];
          if (n && n.gain && n.gain.value > MAX_DLY_FB_CAVE) {
            setTarget(n.gain, MAX_DLY_FB_CAVE, t, 0.2);
            U.caveCapped++;
          }
        }
        for (let i = 0; i < trackedAtmoOuts.length; i++) {
          const n = trackedAtmoOuts[i];
          if (n && n.gain && n.gain.value > MAX_ATMO_SOFT_CAVE) {
            setTarget(n.gain, MAX_ATMO_SOFT_CAVE, t, 0.4);
            U.caveCapped++;
          }
        }
      } else {
        for (let i = 0; i < trackedAtmoOuts.length; i++) {
          const n = trackedAtmoOuts[i];
          if (n && n.gain && n.gain.value < 0.84) {
            setTarget(n.gain, 0.86, t, 0.6);
          }
        }
      }
    } catch (e) {
      ERR('caveTick', e);
    }
  }

  // ---------------- SONIC SCREWDRIVER PROCEDURAL SYNTH ----------------
  let sonicBusAC = null;
  let sonicBus = null;
  let holdState = null;

  function ensureAudioCtx() {
    let AC = g('AC');
    if (!AC) {
      try {
        const initA = g('initAudio');
        if (typeof initA === 'function') initA();
        AC = g('AC');
      } catch (_) {}
    }
    if (!AC) return null;
    try {
      if (AC.state === 'suspended' && typeof AC.resume === 'function') AC.resume();
    } catch (_) {}
    return AC;
  }

  function ensureSonicBus(AC) {
    if (sonicBus && sonicBusAC === AC) return sonicBus;
    try {
      const out = AC.createGain();
      out.gain.value = 1;
      let lim = null;
      if (typeof AC.createDynamicsCompressor === 'function') {
        lim = AC.createDynamicsCompressor();
        try {
          lim.threshold.value = -10;
          lim.knee.value = 8;
          lim.ratio.value = 8;
          lim.attack.value = 0.002;
          lim.release.value = 0.12;
        } catch (_) {}
      } else {
        lim = AC.createGain();
        lim.gain.value = 0.9;
      }
      // Keep Sonic Screwdriver crisp and dry even deep inside caves (bypasses GLX-UKS 5.5s convolver)
      lim.__dry = true;
      out.connect(lim);
      lim.connect(AC.destination);
      sonicBus = out;
      sonicBusAC = AC;
      return sonicBus;
    } catch (e) {
      ERR('sonicBus', e);
      return null;
    }
  }

  function playSonicVoice(opts) {
    const vol = sfxScale();
    if (vol <= 0.001) return false;
    const AC = ensureAudioCtx();
    if (!AC) return false;
    const bus = ensureSonicBus(AC);
    if (!bus) return false;

    try {
      const t0 = (AC.currentTime || 0) + 0.004;
      const dur = clamp(opts.dur || 0.35, 0.08, 2.5);
      const f0 = opts.f0 || 740;
      const f1 = opts.f1 || 860;
      const lfo0 = opts.lfo0 || 16;
      const lfo1 = opts.lfo1 || 21;
      const peak = clamp((opts.gain || 0.22) * vol, 0.001, 0.34);

      const env = AC.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.016);
      env.gain.setValueAtTime(peak * 0.92, t0 + Math.max(0.025, dur - 0.055));
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(5200, t0);
      lp.Q.setValueAtTime(0.7, t0);

      const sparkle = AC.createBiquadFilter();
      sparkle.type = 'bandpass';
      sparkle.frequency.setValueAtTime(opts.sparkleHz || 1850, t0);
      sparkle.Q.setValueAtTime(2.6, t0);
      const sparkleG = AC.createGain();
      sparkleG.gain.setValueAtTime(0.36, t0);

      const dryMix = AC.createGain();
      dryMix.gain.setValueAtTime(0.78, t0);

      // Twin detuned carriers + octave shimmer partial
      const c1 = AC.createOscillator(); c1.type = 'sine';
      c1.frequency.setValueAtTime(f0, t0);
      c1.frequency.exponentialRampToValueAtTime(Math.max(80, f1), t0 + dur);

      const c2 = AC.createOscillator(); c2.type = 'triangle';
      c2.frequency.setValueAtTime(f0 * 1.0045, t0);
      c2.frequency.exponentialRampToValueAtTime(Math.max(80, f1 * 1.0045), t0 + dur);
      const c2G = AC.createGain(); c2G.gain.setValueAtTime(0.48, t0);

      const sh = AC.createOscillator(); sh.type = 'sine';
      sh.frequency.setValueAtTime(f0 * 2.18, t0);
      sh.frequency.exponentialRampToValueAtTime(Math.max(160, f1 * 2.18), t0 + dur);
      const shG = AC.createGain(); shG.gain.setValueAtTime(0.24, t0);

      // Rapid smooth LFO pitch flutter (14-22 Hz)
      const lfo = AC.createOscillator(); lfo.type = 'sine';
      lfo.frequency.setValueAtTime(lfo0, t0);
      lfo.frequency.linearRampToValueAtTime(lfo1, t0 + dur);
      const lfoDepth = AC.createGain(); lfoDepth.gain.setValueAtTime(24, t0);
      const lfoShDepth = AC.createGain(); lfoShDepth.gain.setValueAtTime(42, t0);
      lfo.connect(lfoDepth);
      lfoDepth.connect(c1.frequency);
      lfoDepth.connect(c2.frequency);
      lfo.connect(lfoShDepth);
      lfoShDepth.connect(sh.frequency);

      c1.connect(dryMix);
      c2.connect(c2G); c2G.connect(dryMix);
      sh.connect(shG); shG.connect(dryMix);
      shG.connect(sparkle);
      c2G.connect(sparkle);

      dryMix.connect(lp);
      sparkle.connect(sparkleG); sparkleG.connect(lp);
      lp.connect(env);
      env.connect(bus);

      c1.start(t0); c2.start(t0); sh.start(t0); lfo.start(t0);
      const stopAt = t0 + dur + 0.03;
      c1.stop(stopAt); c2.stop(stopAt); sh.stop(stopAt); lfo.stop(stopAt);

      // Optional crystalline lock-in chime (freeze) or airy release pop (unfreeze)
      if (opts.chime === 'lock') {
        const ct = t0 + dur * 0.68;
        [1318.5, 1975.5].forEach((hz, idx) => {
          const co = AC.createOscillator(); co.type = 'sine';
          co.frequency.setValueAtTime(hz, ct);
          const cg = AC.createGain();
          const cp = peak * (idx === 0 ? 0.52 : 0.30);
          cg.gain.setValueAtTime(0.0001, ct);
          cg.gain.linearRampToValueAtTime(cp, ct + 0.008);
          cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.19);
          co.connect(cg); cg.connect(bus);
          co.start(ct); co.stop(ct + 0.21);
        });
      } else if (opts.chime === 'release') {
        const rt = t0 + dur * 0.66;
        const po = AC.createOscillator(); po.type = 'sine';
        po.frequency.setValueAtTime(740, rt);
        po.frequency.exponentialRampToValueAtTime(340, rt + 0.085);
        const pg = AC.createGain();
        pg.gain.setValueAtTime(0.0001, rt);
        pg.gain.linearRampToValueAtTime(peak * 0.45, rt + 0.008);
        pg.gain.exponentialRampToValueAtTime(0.0001, rt + 0.095);
        po.connect(pg); pg.connect(bus);
        po.start(rt); po.stop(rt + 0.11);
      }

      U.sonicPlays++;
      U.lastSonic = opts.label || 'buzz';
      return true;
    } catch (e) {
      ERR('sonicPlay', e);
      return false;
    }
  }

  function stopHold() {
    if (!holdState) return false;
    const h = holdState;
    holdState = null;
    try { if (h.timer) clearTimeout(h.timer); } catch (_) {}
    try {
      const t = (h.AC && h.AC.currentTime) || 0;
      if (h.env && h.env.gain) {
        h.env.gain.cancelScheduledValues(t);
        h.env.gain.setValueAtTime(Math.max(0.0001, h.env.gain.value || 0.0001), t);
        h.env.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      }
      const stopT = t + 0.065;
      h.oscs.forEach(o => { try { o.stop(stopT); } catch (_) {} });
    } catch (_) {}
    return true;
  }

  function startHold() {
    stopHold();
    const vol = sfxScale();
    if (vol <= 0.001) return false;
    const AC = ensureAudioCtx();
    if (!AC) return false;
    const bus = ensureSonicBus(AC);
    if (!bus) return false;
    try {
      const t0 = (AC.currentTime || 0) + 0.004;
      const peak = clamp(0.19 * vol, 0.001, 0.30);
      const env = AC.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.025);

      const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(4800, t0); lp.Q.setValueAtTime(0.7, t0);
      const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1800, t0); bp.Q.setValueAtTime(2.5, t0);
      const bpG = AC.createGain(); bpG.gain.setValueAtTime(0.32, t0);

      const c1 = AC.createOscillator(); c1.type = 'sine'; c1.frequency.setValueAtTime(780, t0);
      const c2 = AC.createOscillator(); c2.type = 'triangle'; c2.frequency.setValueAtTime(784, t0);
      const c2G = AC.createGain(); c2G.gain.setValueAtTime(0.45, t0);
      const sh = AC.createOscillator(); sh.type = 'sine'; sh.frequency.setValueAtTime(1700, t0);
      const shG = AC.createGain(); shG.gain.setValueAtTime(0.22, t0);

      const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.setValueAtTime(18, t0);
      const lfoG = AC.createGain(); lfoG.gain.setValueAtTime(22, t0);
      lfo.connect(lfoG); lfoG.connect(c1.frequency); lfoG.connect(c2.frequency);

      c1.connect(lp);
      c2.connect(c2G); c2G.connect(lp); c2G.connect(bp);
      sh.connect(shG); shG.connect(lp); shG.connect(bp);
      bp.connect(bpG); bpG.connect(lp);
      lp.connect(env); env.connect(bus);

      c1.start(t0); c2.start(t0); sh.start(t0); lfo.start(t0);

      // Hard 2.5s safety auto-cap so continuous hold can never get stuck
      const timer = setTimeout(() => { stopHold(); }, 2500);
      holdState = { AC, env, oscs: [c1, c2, sh, lfo], timer };
      U.sonicPlays++;
      U.lastSonic = 'hold';
      return true;
    } catch (e) {
      ERR('sonicHold', e);
      return false;
    }
  }

  const S = WIN.__sonicAudio338 = {
    off: 0,
    zapFreeze: () => playSonicVoice({ label: 'zapFreeze', dur: 0.38, f0: 680, f1: 940, lfo0: 17, lfo1: 22, sparkleHz: 1960, gain: 0.23, chime: 'lock' }),
    zapUnfreeze: () => playSonicVoice({ label: 'zapUnfreeze', dur: 0.32, f0: 920, f1: 660, lfo0: 21, lfo1: 14, sparkleHz: 1680, gain: 0.21, chime: 'release' }),
    buzz: (durSec) => playSonicVoice({ label: 'buzz', dur: typeof durSec === 'number' ? durSec : 0.35, f0: 750, f1: 820, lfo0: 16, lfo1: 19, sparkleHz: 1820, gain: 0.20, chime: null }),
    startHold,
    stopHold
  };

  // Auto-wire custom events so @Modelz / @Grook can trigger in one line
  try {
    WIN.addEventListener('glx:sonic-zap', (e) => {
      try {
        const d = e && e.detail;
        if (d && d.frozen === false) S.zapUnfreeze();
        else S.zapFreeze();
      } catch (err) { ERR('evtZap', err); }
    });
    WIN.addEventListener('glx:sonic-buzz', (e) => {
      try {
        const d = e && e.detail;
        S.buzz(d && typeof d.dur === 'number' ? d.dur : 0.35);
      } catch (err) { ERR('evtBuzz', err); }
    });
  } catch (_) {}

  // Diagnostics / QA helpers
  U.testCave = () => {
    const prev = forcedCave;
    try {
      forcedCave = 1;
      tickCaveGuard();
      const ab = WIN.__ambBeds;
      const lvOk = !ab || !ab.LV || (ab.LV.cave <= MAX_AMBBED_CAVE && ab.LV.caveAir <= MAX_AMBBED_AIR);
      return { ok: !U.err && lvOk, caveCapped: U.caveCapped, hissFixes: U.hissFixes, err: U.err };
    } finally {
      forcedCave = prev;
      tickCaveGuard();
    }
  };
  U.testSonic = () => {
    const r1 = S.zapFreeze();
    const r2 = S.zapUnfreeze();
    const r3 = S.buzz(0.22);
    const r4 = S.startHold();
    const r5 = S.stopHold();
    return { ok: !!(r1 && r2 && r3 && r4 && r5 && !U.err), sonicPlays: U.sonicPlays, lastSonic: U.lastSonic, err: U.err };
  };

  installPrototypeGuards();
  setInterval(tickCaveGuard, 350);
  tickCaveGuard();
})(typeof window !== 'undefined' ? window : this);
