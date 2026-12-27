
/* GLX-ADAPTIVE-ATMO-336 (Muzic, v1.2.336): Adaptive Highland Atmosphere & Dynamic Music Layers.
   Strictly additive procedural Web Audio engine (zero external fetches, low CPU for mobile).
   - Smoothly crossfading biome atmosphere beds via setTargetAtTime (~1.8-2.4s):
       * glen  : warm Highland breeze through heather & meadow grass (dual LFO band-pass stereo streams)
       * peak  : crisp wide high-altitude ridge gusts + whisper-soft harmonic mountain whistle
       * cave  : deep resonant cavern air bed + echoing 2-tap cave water-drip plinks (4-11s intervals)
       * beach : rhythmic lapping loch/coastal waves + stereo shoreline foam wash
     Plus smooth day/night low-pass warmth shift for intimate nocturnal atmosphere.
   - Adaptive combat / danger musical layer with hysteresis (~1.2s swell, 6s hold, ~3s release):
       * Highland bodhran low frame-drum pulse (~100 BPM, humanised accent + ghost taps)
       * Dark modal Highland cello/drone fifth (D2 + A2 / E2 + A2 + E3) tucked cleanly under main theme
       * Gentle ~25% ambience attenuation while combat is active + 32 Hz master high-pass headroom guard
   Off-switches: ?noadaptiveatmo, window.__noAdaptiveAtmo = 1, or localStorage.glen_noadaptiveatmo = '1'.
   QA hook: window.__adaptiveAtmo336 = { on, off, mode, blend, night, drips, beats, ctxState, err, setMode, setCombat }. */
(function adaptiveAtmo336(WIN) {
  'use strict';
  let lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_noadaptiveatmo') === '1'); } catch (_) {}
  const qs = (typeof location !== 'undefined' && location.search) || '';
  const OFF = !!(WIN.__noAdaptiveAtmo || /[?&]noadaptiveatmo\b/i.test(qs) || lsOff);
  if (OFF) { WIN.__adaptiveAtmo336 = { on: 0, off: 1, err: null }; return; }

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const g = (n) => { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } };

  const U = WIN.__adaptiveAtmo336 = {
    on: 1,
    off: 0,
    mode: 'glen',
    blend: { glen: 1, peak: 0, cave: 0, beach: 0, combat: 0 },
    night: 0,
    drips: 0,
    beats: 0,
    ctxState: 'none',
    err: null,
    setMode: setMode,
    setCombat: setCombat
  };

  const ERR = (where, e) => {
    if (!U.err) U.err = where + ': ' + String((e && e.stack) || e).substring(0, 220);
  };

  const VALID_MODES = { glen: 1, peak: 1, cave: 1, beach: 1 };
  let forcedMode = null;
  let forcedCombat = null;

  // Audio graph state (created lazily once per AudioContext)
  let builtAC = null;
  let G = null;

  // Runtime state
  let lastThreatMs = 0;
  let lastHp = null;
  let nextDripMs = 0;
  let combatSmooth = 0;
  let wavePhase = 0;
  let lastTickMs = 0;
  let nextBeatAt = 0;
  let stepIdx = 0;
  let barIdx = 0;

  const HOLD_MS = 6000;
  const HOSTILE_KINDS = {
    skeleton: 1, blackskel: 1, zombie: 1, creeper: 1, guardian: 1, spider: 1, nspider: 1
  };

  function liveCtx() {
    const AC = g('AC'), master = g('master');
    return (AC && master) ? { AC, master } : null;
  }

  function makeNoiseBuffers(AC) {
    const sr = AC.sampleRate || 44100;
    const len = Math.floor(sr * 2.5);
    const pink = AC.createBuffer(1, len, sr);
    const brown = AC.createBuffer(1, len, sr);
    const pd = pink.getChannelData(0);
    const bd = brown.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, br = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      pd[i] = clamp((b0 + b1 + b2 + w * 0.1848) * 0.14, -1, 1);
      br = (br + 0.024 * w) / 1.024;
      bd[i] = clamp(br * 3.1, -1, 1);
    }
    // Smooth loop seam over final 512 samples
    const fade = Math.min(512, len >> 2);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      pd[len - fade + i] = pd[len - fade + i] * (1 - k) + pd[i] * k;
      bd[len - fade + i] = bd[len - fade + i] * (1 - k) + bd[i] * k;
    }
    return { pink, brown };
  }

  function mkPan(AC, val) {
    if (typeof AC.createStereoPanner === 'function') {
      const p = AC.createStereoPanner();
      p.pan.value = clamp(val, -1, 1);
      return p;
    }
    const gNode = AC.createGain();
    gNode.gain.value = 1;
    return gNode;
  }

  function mkLoop(AC, buf, rate) {
    const s = AC.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    if (rate && s.playbackRate) s.playbackRate.value = rate;
    s.start(0);
    return s;
  }

  function setTarget(param, val, t, tc) {
    if (!param) return;
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(val, t, tc);
    } else if (typeof param.setValueAtTime === 'function') {
      param.setValueAtTime(val, t);
    } else {
      param.value = val;
    }
  }

  function ensureGraph(AC, master) {
    if (builtAC === AC && G) return G;
    try {
      const bufs = makeNoiseBuffers(AC);
      const t = AC.currentTime || 0;

      // Master bus: 32 Hz high-pass headroom guard + soft output trim -> live master
      const masterBus = AC.createGain(); masterBus.gain.setValueAtTime(0.0001, t);
      const hp32 = AC.createBiquadFilter(); hp32.type = 'highpass'; hp32.frequency.setValueAtTime(32, t); hp32.Q.setValueAtTime(0.707, t);
      const softOut = AC.createGain(); softOut.gain.setValueAtTime(WIN.__noAudioFix340 ? 0.86 : 0.42, t);
      masterBus.connect(hp32); hp32.connect(softOut); softOut.connect(master);

      // Shared biome ambience bus with day/night warmth filter & combat attenuation
      const ambienceBus = AC.createGain(); ambienceBus.gain.setValueAtTime(1, t);
      const nightLp = AC.createBiquadFilter(); nightLp.type = 'lowpass'; nightLp.frequency.setValueAtTime(6200, t); nightLp.Q.setValueAtTime(0.55, t);
      ambienceBus.connect(nightLp); nightLp.connect(masterBus);

      // 1) GLEN: warm Highland breeze through heather & meadow grass (dual LFO stereo streams)
      const glenGain = AC.createGain(); glenGain.gain.setValueAtTime(0.0001, t); glenGain.connect(ambienceBus);
      const gSrc1 = mkLoop(AC, bufs.pink, 0.96);
      const gBp1 = AC.createBiquadFilter(); gBp1.type = 'bandpass'; gBp1.frequency.setValueAtTime(370, t); gBp1.Q.setValueAtTime(1.15, t);
      const gPan1 = mkPan(AC, -0.32);
      const gLfo1 = AC.createOscillator(); gLfo1.type = 'sine'; gLfo1.frequency.setValueAtTime(0.085, t);
      const gLfoG1 = AC.createGain(); gLfoG1.gain.setValueAtTime(115, t);
      gLfo1.connect(gLfoG1); gLfoG1.connect(gBp1.frequency); gLfo1.start(0);
      gSrc1.connect(gBp1); gBp1.connect(gPan1); gPan1.connect(glenGain);

      const gSrc2 = mkLoop(AC, bufs.pink, 1.07);
      const gBp2 = AC.createBiquadFilter(); gBp2.type = 'bandpass'; gBp2.frequency.setValueAtTime(740, t); gBp2.Q.setValueAtTime(1.45, t);
      const gPan2 = mkPan(AC, 0.34);
      const gLfo2 = AC.createOscillator(); gLfo2.type = 'sine'; gLfo2.frequency.setValueAtTime(0.135, t);
      const gLfoG2 = AC.createGain(); gLfoG2.gain.setValueAtTime(175, t);
      gLfo2.connect(gLfoG2); gLfoG2.connect(gBp2.frequency); gLfo2.start(0);
      const gSub2 = AC.createGain(); gSub2.gain.setValueAtTime(0.58, t);
      gSrc2.connect(gBp2); gBp2.connect(gSub2); gSub2.connect(gPan2); gPan2.connect(glenGain);

      // 2) PEAK: crisp wide high-altitude wind gusts + airy harmonic mountain whistle
      const peakGain = AC.createGain(); peakGain.gain.setValueAtTime(0.0001, t); peakGain.connect(ambienceBus);
      const pSrc1 = mkLoop(AC, bufs.pink, 1.18);
      const pBp1 = AC.createBiquadFilter(); pBp1.type = 'bandpass'; pBp1.frequency.setValueAtTime(980, t); pBp1.Q.setValueAtTime(1.65, t);
      const pPan1 = mkPan(AC, -0.45);
      const pLfo1 = AC.createOscillator(); pLfo1.type = 'sine'; pLfo1.frequency.setValueAtTime(0.16, t);
      const pLfoG1 = AC.createGain(); pLfoG1.gain.setValueAtTime(310, t);
      pLfo1.connect(pLfoG1); pLfoG1.connect(pBp1.frequency); pLfo1.start(0);
      pSrc1.connect(pBp1); pBp1.connect(pPan1); pPan1.connect(peakGain);

      const pSrc2 = mkLoop(AC, bufs.pink, 0.91);
      const pBp2 = AC.createBiquadFilter(); pBp2.type = 'bandpass'; pBp2.frequency.setValueAtTime(1880, t); pBp2.Q.setValueAtTime(2.3, t);
      const pPan2 = mkPan(AC, 0.45);
      const pSub2 = AC.createGain(); pSub2.gain.setValueAtTime(0.45, t);
      const pLfo2 = AC.createOscillator(); pLfo2.type = 'sine'; pLfo2.frequency.setValueAtTime(0.11, t);
      const pLfoG2 = AC.createGain(); pLfoG2.gain.setValueAtTime(390, t);
      pLfo2.connect(pLfoG2); pLfoG2.connect(pBp2.frequency); pLfo2.start(0);
      pSrc2.connect(pBp2); pBp2.connect(pSub2); pSub2.connect(pPan2); pPan2.connect(peakGain);

      // Subtle harmonic mountain whistle (high-Q resonant sweep around D5/E5, whisper-soft)
      const pWhistleBp = AC.createBiquadFilter(); pWhistleBp.type = 'bandpass'; pWhistleBp.frequency.setValueAtTime(618, t); pWhistleBp.Q.setValueAtTime(14, t);
      const pWhistleLfo = AC.createOscillator(); pWhistleLfo.type = 'sine'; pWhistleLfo.frequency.setValueAtTime(0.068, t);
      const pWhistleLfoG = AC.createGain(); pWhistleLfoG.gain.setValueAtTime(34, t);
      pWhistleLfo.connect(pWhistleLfoG); pWhistleLfoG.connect(pWhistleBp.frequency); pWhistleLfo.start(0);
      const pWhistleG = AC.createGain(); pWhistleG.gain.setValueAtTime(WIN.__noAudioFix340 ? 0.16 : 0.025, t);
      pSrc1.connect(pWhistleBp); pWhistleBp.connect(pWhistleG); pWhistleG.connect(peakGain);

      // 3) CAVE: deep resonant cavern air bed + reusable 2-tap delay bus for water drips
      const caveGain = AC.createGain(); caveGain.gain.setValueAtTime(0.0001, t); caveGain.connect(ambienceBus);
      const cSrc = mkLoop(AC, bufs.brown, 0.82);
      const cLp = AC.createBiquadFilter(); cLp.type = 'lowpass'; cLp.frequency.setValueAtTime(145, t); cLp.Q.setValueAtTime(1.6, t);
      const cRes = AC.createBiquadFilter(); cRes.type = 'bandpass'; cRes.frequency.setValueAtTime(92, t); cRes.Q.setValueAtTime(3.0, t);
      const cLfo = AC.createOscillator(); cLfo.type = 'sine'; cLfo.frequency.setValueAtTime(0.058, t);
      const cLfoG = AC.createGain(); cLfoG.gain.setValueAtTime(14, t);
      cLfo.connect(cLfoG); cLfoG.connect(cRes.frequency); cLfo.start(0);
      const cResG = AC.createGain(); cResG.gain.setValueAtTime(0.55, t);
      cSrc.connect(cLp); cLp.connect(caveGain);
      cSrc.connect(cRes); cRes.connect(cResG); cResG.connect(caveGain);

      // Reusable 2-tap cave echo bus for occasional water-drip plinks
      const dripBus = AC.createGain(); dripBus.gain.setValueAtTime(1, t); dripBus.connect(caveGain);
      let dripEchoSend = null;
      if (typeof AC.createDelay === 'function') {
        dripEchoSend = AC.createGain(); dripEchoSend.gain.setValueAtTime(0.42, t);
        const eLp = AC.createBiquadFilter(); eLp.type = 'lowpass'; eLp.frequency.setValueAtTime(2400, t); eLp.Q.setValueAtTime(0.6, t);
        const d1 = AC.createDelay(0.6); d1.delayTime.setValueAtTime(0.18, t);
        const d2 = AC.createDelay(0.6); d2.delayTime.setValueAtTime(0.39, t);
        const g1 = AC.createGain(); g1.gain.setValueAtTime(0.52, t);
        const g2 = AC.createGain(); g2.gain.setValueAtTime(0.28, t);
        dripEchoSend.connect(eLp);
        eLp.connect(d1); d1.connect(g1); g1.connect(dripBus);
        eLp.connect(d2); d2.connect(g2); g2.connect(dripBus);
      }

      // 4) BEACH: gentle rhythmic lapping waves + coastal foam wash (asymmetric wave swell)
      const beachGain = AC.createGain(); beachGain.gain.setValueAtTime(0.0001, t); beachGain.connect(ambienceBus);
      const bWaveSrc = mkLoop(AC, bufs.brown, 0.92);
      const bWaveLp = AC.createBiquadFilter(); bWaveLp.type = 'lowpass'; bWaveLp.frequency.setValueAtTime(340, t); bWaveLp.Q.setValueAtTime(0.9, t);
      const bWaveMod = AC.createGain(); bWaveMod.gain.setValueAtTime(0.65, t);
      const bWavePan = mkPan(AC, -0.2);
      bWaveSrc.connect(bWaveLp); bWaveLp.connect(bWaveMod); bWaveMod.connect(bWavePan); bWavePan.connect(beachGain);

      const bFoamSrc = mkLoop(AC, bufs.pink, 1.03);
      const bFoamBp = AC.createBiquadFilter(); bFoamBp.type = 'bandpass'; bFoamBp.frequency.setValueAtTime(1450, t); bFoamBp.Q.setValueAtTime(0.85, t);
      const bFoamMod = AC.createGain(); bFoamMod.gain.setValueAtTime(0.22, t);
      const bFoamPan = mkPan(AC, 0.24);
      bFoamSrc.connect(bFoamBp); bFoamBp.connect(bFoamMod); bFoamMod.connect(bFoamPan); bFoamPan.connect(beachGain);

      // 5) COMBAT MUSICAL LAYER: dark Highland drone fifth (D2 + A2 / E2 + A2 + E3) + bodhran frame-drum bus
      const combatGain = AC.createGain(); combatGain.gain.setValueAtTime(0.0001, t); combatGain.connect(masterBus);
      const droneLp = AC.createBiquadFilter(); droneLp.type = 'lowpass'; droneLp.frequency.setValueAtTime(330, t); droneLp.Q.setValueAtTime(0.85, t);
      const droneGain = AC.createGain(); droneGain.gain.setValueAtTime(0.36, t);
      droneLp.connect(droneGain); droneGain.connect(combatGain);

      const droneOsc1 = AC.createOscillator(); droneOsc1.type = 'sawtooth'; droneOsc1.frequency.setValueAtTime(73.42, t); // D2
      const droneOsc2 = AC.createOscillator(); droneOsc2.type = 'triangle'; droneOsc2.frequency.setValueAtTime(110.0, t); // A2
      const droneOsc3 = AC.createOscillator(); droneOsc3.type = 'sine'; droneOsc3.frequency.setValueAtTime(146.83, t); // D3 warm octave
      const dG1 = AC.createGain(); dG1.gain.setValueAtTime(0.42, t);
      const dG2 = AC.createGain(); dG2.gain.setValueAtTime(0.45, t);
      const dG3 = AC.createGain(); dG3.gain.setValueAtTime(0.22, t);
      droneOsc1.connect(dG1); dG1.connect(droneLp);
      droneOsc2.connect(dG2); dG2.connect(droneLp);
      droneOsc3.connect(dG3); dG3.connect(droneLp);
      // Gentle bow-swell tremolo on drone
      const droneLfo = AC.createOscillator(); droneLfo.type = 'sine'; droneLfo.frequency.setValueAtTime(0.18, t);
      const droneLfoG = AC.createGain(); droneLfoG.gain.setValueAtTime(0.06, t);
      droneLfo.connect(droneLfoG); droneLfoG.connect(droneGain.gain);
      droneOsc1.start(0); droneOsc2.start(0); droneOsc3.start(0); droneLfo.start(0);

      const drumBus = AC.createGain(); drumBus.gain.setValueAtTime(0.95, t); drumBus.connect(combatGain);

      builtAC = AC;
      G = {
        AC, bufs, masterBus, ambienceBus, nightLp,
        glenGain, peakGain, caveGain, beachGain,
        dripBus, dripEchoSend,
        bWaveLp, bWaveMod, bFoamMod,
        combatGain, droneOsc1, droneOsc2, droneOsc3, drumBus
      };
      return G;
    } catch (e) {
      ERR('ensureGraph', e);
      return null;
    }
  }

  // Trigger one echoing cave water-drip plink (upward-chirping bubble resonance)
  function triggerDrip() {
    if (!G || !G.AC || G.AC.state !== 'running') return false;
    try {
      const AC = G.AC;
      const t = (AC.currentTime || 0) + 0.02;
      const f0 = rnd(1180, 2150);
      const osc = AC.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t);
      if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(f0 * rnd(1.32, 1.48), t + 0.045);
      }
      const env = AC.createGain();
      env.gain.setValueAtTime(0.0001, t);
      if (typeof env.gain.linearRampToValueAtTime === 'function') {
        env.gain.linearRampToValueAtTime(rnd(0.16, 0.28), t + 0.0025);
      }
      if (typeof env.gain.exponentialRampToValueAtTime === 'function') {
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      }
      const pan = mkPan(AC, rnd(-0.65, 0.65));
      osc.connect(env); env.connect(pan);
      pan.connect(G.dripBus);
      if (G.dripEchoSend) pan.connect(G.dripEchoSend);
      osc.start(t);
      osc.stop(t + 0.09);
      osc.onended = () => {
        try { osc.disconnect(); env.disconnect(); pan.disconnect(); } catch (_) {}
      };
      U.drips++;
      return true;
    } catch (e) {
      ERR('triggerDrip', e);
      return false;
    }
  }

  // Schedule one Highland bodhran / frame-drum hit at exact Web Audio time
  // Pattern steps (8 eighth-notes per 4/4 bar at ~100 BPM):
  //   0: deep accent, 2: ghost rim, 3: thumb pickup, 4: mid backbeat, 6: ghost brush, 7: lead-in
  const STEP_SPEC = [
    { v: 1.00, f0: 108, f1: 52, dur: 0.17, skin: 0.22 },
    null,
    { v: 0.32, f0: 152, f1: 98, dur: 0.08, skin: 0.14 },
    { v: 0.46, f0: 96,  f1: 60, dur: 0.11, skin: 0.12 },
    { v: 0.78, f0: 118, f1: 62, dur: 0.15, skin: 0.18 },
    null,
    { v: 0.28, f0: 158, f1: 104, dur: 0.075, skin: 0.13 },
    { v: 0.42, f0: 102, f1: 68, dur: 0.10, skin: 0.15 }
  ];

  function scheduleBodhranHit(step, at) {
    if (!G || !G.AC || G.AC.state !== 'running') return;
    const spec = STEP_SPEC[step & 7];
    if (!spec) return;
    try {
      const AC = G.AC;
      const drift = rnd(0.96, 1.04);
      const vel = spec.v * rnd(0.92, 1.05) * 0.46;

      // Warm low-passed membrane body
      const osc = AC.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(spec.f0 * drift, at);
      if (typeof osc.frequency.exponentialRampToValueAtTime === 'function') {
        osc.frequency.exponentialRampToValueAtTime(Math.max(36, spec.f1 * drift), at + spec.dur * 0.85);
      }
      const lp = AC.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, at);
      lp.Q.setValueAtTime(0.9, at);
      const env = AC.createGain();
      env.gain.setValueAtTime(0.0001, at);
      if (typeof env.gain.linearRampToValueAtTime === 'function') {
        env.gain.linearRampToValueAtTime(vel, at + 0.004);
      }
      if (typeof env.gain.exponentialRampToValueAtTime === 'function') {
        env.gain.exponentialRampToValueAtTime(0.0001, at + spec.dur + 0.04);
      }
      osc.connect(lp); lp.connect(env); env.connect(G.drumBus);
      osc.start(at); osc.stop(at + spec.dur + 0.06);
      osc.onended = () => {
        try { osc.disconnect(); lp.disconnect(); env.disconnect(); } catch (_) {}
      };

      // Subtle membrane mallet brush transient
      const ns = AC.createBufferSource();
      ns.buffer = G.bufs.brown;
      const bp = AC.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(230 * drift, at);
      bp.Q.setValueAtTime(1.4, at);
      const ne = AC.createGain();
      ne.gain.setValueAtTime(0.0001, at);
      if (typeof ne.gain.linearRampToValueAtTime === 'function') {
        ne.gain.linearRampToValueAtTime(vel * spec.skin, at + 0.003);
      }
      if (typeof ne.gain.exponentialRampToValueAtTime === 'function') {
        ne.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
      }
      ns.connect(bp); bp.connect(ne); ne.connect(G.drumBus);
      ns.start(at, rnd(0, 1.4)); ns.stop(at + 0.07);
      ns.onended = () => {
        try { ns.disconnect(); bp.disconnect(); ne.disconnect(); } catch (_) {}
      };

      U.beats++;
    } catch (e) {
      ERR('scheduleBodhranHit', e);
    }
  }

  function shiftDroneHarmony(bar) {
    if (!G || !G.AC) return;
    const t = G.AC.currentTime || 0;
    // Alternate smoothly every 4 bars between D2+A2+D3 (Highland D modal) and E2+A2+E3 (modal fifth lift)
    const lift = ((bar >> 2) & 1) === 1;
    setTarget(G.droneOsc1.frequency, lift ? 82.41 : 73.42, t, 0.35);
    setTarget(G.droneOsc2.frequency, 110.0, t, 0.35);
    setTarget(G.droneOsc3.frequency, lift ? 164.81 : 146.83, t, 0.35);
  }

  function beatPump() {
    if (!G || !G.AC || G.AC.state !== 'running') return;
    if (combatSmooth < 0.04) { nextBeatAt = 0; return; }
    const AC = G.AC;
    const now = AC.currentTime || 0;
    const eighthSec = 60 / 100 / 2; // 100 BPM -> 0.30s per eighth step
    if (!nextBeatAt || nextBeatAt < now - 0.25) nextBeatAt = now + 0.05;
    let guard = 0;
    while (nextBeatAt < now + 0.24 && guard++ < 4) {
      if (stepIdx === 0) shiftDroneHarmony(barIdx);
      scheduleBodhranHit(stepIdx, nextBeatAt);
      nextBeatAt += eighthSec;
      stepIdx = (stepIdx + 1) & 7;
      if (stepIdx === 0) barIdx++;
    }
  }

  // ---------- World & Combat State Detection ----------
  function playerPos() {
    const P = g('P');
    if (P && typeof P.x === 'number') return P;
    const cam = g('camera');
    if (cam && cam.position && typeof cam.position.x === 'number') return cam.position;
    return null;
  }

  function detectCaveFactor(P) {
    let cf = 0;
    try {
      const ck = g('caveK');
      if (typeof ck === 'number' && Number.isFinite(ck)) cf = Math.max(cf, clamp(ck, 0, 1));
      const cd = g('caveDepth');
      if (typeof cd === 'function') {
        const d = cd();
        if (typeof d === 'number' && d > 1.5) cf = Math.max(cf, clamp((d - 1.5) / 10, 0, 1));
      }
      const DIM = g('DIM');
      if (DIM && DIM.cur && /cave|deep|agartha/i.test(String(DIM.cur.name || DIM.cur.id || DIM.cur))) cf = 1;
    } catch (_) {}
    return cf;
  }

  function detectBeachFactor(P) {
    if (!P) return 0;
    try {
      const SEA = g('SEA');
      const sea = typeof SEA === 'number' ? SEA : 31;
      if (P.y > sea + 8) return 0;
      const T = g('T'), getB = g('getB');
      if (!T || typeof getB !== 'function') {
        let bm = '';
        try { const ba = g('biomeAt'); if (typeof ba === 'function') bm = String(ba(P.x, P.z) || ''); } catch (_) {}
        return bm === 'loch' && P.y <= sea + 4 ? 0.85 : 0;
      }
      const px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
      let sand = 0, water = 0;
      for (let i = 0; i < 8; i++) {
        const a = i * 0.7854;
        for (let r = 3; r <= 9; r += 6) {
          const x = Math.floor(px + Math.cos(a) * r);
          const z = Math.floor(pz + Math.sin(a) * r);
          const b0 = getB(x, py - 1, z);
          const b1 = getB(x, py - 2, z);
          if (b0 === T.SAND || b1 === T.SAND) sand++;
          if (b0 === T.WATER || b1 === T.WATER) water++;
        }
      }
      const under = getB(px, py - 1, pz);
      if (under === T.SAND || under === T.WATER) return 1;
      const score = clamp((sand * 0.16) + (water * 0.12), 0, 1);
      return score >= 0.3 ? score : 0;
    } catch (_) {
      return 0;
    }
  }

  function detectPeakFactor(P) {
    if (!P) return 0;
    try {
      const SEA = g('SEA');
      const sea = typeof SEA === 'number' ? SEA : 31;
      let bm = '';
      try { const ba = g('biomeAt'); if (typeof ba === 'function') bm = String(ba(P.x, P.z) || ''); } catch (_) {}
      const alt = P.y - sea;
      if (alt >= 14) return 1;
      if (bm === 'high' && alt >= 7) return clamp((alt - 6) / 7, 0.35, 1);
      if (alt >= 10) return clamp((alt - 9) / 6, 0, 1);
    } catch (_) {}
    return 0;
  }

  function detectNightFactor() {
    try {
      const dl = g('daylight');
      if (typeof dl === 'number' && Number.isFinite(dl)) return clamp(1 - dl, 0, 1);
      const isN = g('isNight');
      if (typeof isN === 'boolean') return isN ? 1 : 0;
    } catch (_) {}
    return 0;
  }

  function detectCombatThreat(P, nowMs) {
    let threat = false;
    try {
      const hp = g('hp');
      if (typeof hp === 'number' && Number.isFinite(hp)) {
        if (lastHp !== null && hp < lastHp - 0.1) threat = true;
        lastHp = hp;
      }
      const mobs = g('mobs');
      if (!threat && P && Array.isArray(mobs) && mobs.length) {
        const swT = g('swingT');
        const swinging = typeof swT === 'number' && swT > 0.05;
        for (let i = 0; i < mobs.length; i++) {
          const m = mobs[i];
          if (!m || m.dead || (typeof m.hp === 'number' && m.hp <= 0)) continue;
          const isHostile = !!(m.hostile || HOSTILE_KINDS[m.kind]);
          if (!isHostile) continue;
          const mp = (m.g && m.g.position) || m.pos || m;
          if (!mp || typeof mp.x !== 'number') continue;
          const dx = mp.x - P.x, dz = mp.z - P.z, dy = Math.abs((mp.y || 0) - P.y);
          if (dy > 9) continue;
          const d2 = dx * dx + dz * dz;
          const range = (m.kind === 'spider' || m.kind === 'nspider') ? 13 : 18;
          if (d2 <= range * range) { threat = true; break; }
          if (swinging && d2 <= 22 * 22) { threat = true; break; }
        }
      }
    } catch (_) {}
    if (threat) lastThreatMs = nowMs;
    return lastThreatMs > 0 && (nowMs - lastThreatMs) < HOLD_MS;
  }

  function musicScale() {
    try {
      const SET = g('SET');
      if (SET && typeof SET.music === 'number' && Number.isFinite(SET.music)) {
        return clamp(SET.music, 0, 1);
      }
    } catch (_) {}
    return 0.6;
  }

  function isActivePlay() {
    try {
      if (typeof document !== 'undefined' && document.hidden) return false;
      const paused = g('paused'); if (paused === true) return false;
      const dead = g('dead'); if (dead === true) return false;
      const started = g('started'); if (started === false) return false;
    } catch (_) {}
    return true;
  }

  function computeBlends(nowMs) {
    if (forcedMode && VALID_MODES[forcedMode]) {
      U.mode = forcedMode;
      U.blend.glen = forcedMode === 'glen' ? 1 : 0;
      U.blend.peak = forcedMode === 'peak' ? 1 : 0;
      U.blend.cave = forcedMode === 'cave' ? 1 : 0;
      U.blend.beach = forcedMode === 'beach' ? 1 : 0;
    } else {
      const P = playerPos();
      const cave = detectCaveFactor(P);
      const surface = 1 - cave;
      const beach = surface * detectBeachFactor(P);
      const peak = surface * (1 - beach * 0.7) * detectPeakFactor(P);
      const glen = clamp(surface * (1 - Math.max(beach, peak) * 0.85), 0, 1);
      const sum = glen + peak + cave + beach || 1;
      U.blend.glen = +(glen / sum).toFixed(3);
      U.blend.peak = +(peak / sum).toFixed(3);
      U.blend.cave = +(cave / sum).toFixed(3);
      U.blend.beach = +(beach / sum).toFixed(3);

      let dom = 'glen', best = U.blend.glen;
      if (U.blend.peak > best) { dom = 'peak'; best = U.blend.peak; }
      if (U.blend.cave > best) { dom = 'cave'; best = U.blend.cave; }
      if (U.blend.beach > best) { dom = 'beach'; best = U.blend.beach; }
      U.mode = dom;
    }

    U.night = +detectNightFactor().toFixed(3);

    let wantCombat = false;
    if (forcedCombat !== null) {
      wantCombat = !!forcedCombat;
    } else {
      wantCombat = detectCombatThreat(playerPos(), nowMs);
    }
    const targetCombat = wantCombat ? 1 : 0;
    const dt = lastTickMs ? clamp((nowMs - lastTickMs) / 1000, 0.05, 1.0) : 0.35;
    const rate = wantCombat ? (dt / 1.1) : (dt / 2.6);
    combatSmooth = clamp(combatSmooth + (targetCombat - combatSmooth) * clamp(rate, 0.08, 1), 0, 1);
    if (forcedCombat !== null) combatSmooth = targetCombat;
    U.blend.combat = +combatSmooth.toFixed(3);
  }

  function applyGains(dtSec) {
    const live = liveCtx();
    if (!live) { U.ctxState = 'none'; return; }
    const { AC, master } = live;
    U.ctxState = AC.state || 'unknown';
    if (AC.state !== 'running') return;

    const gph = ensureGraph(AC, master);
    if (!gph) return;

    const t = AC.currentTime || 0;
    const active = isActivePlay() || forcedMode !== null || forcedCombat !== null;

    // Master smooth enable/disable
    setTarget(gph.masterBus.gain, active ? 1 : 0.0001, t, 0.45);

    // Day/night warmth filter: 6200 Hz bright daylight -> 2150 Hz intimate night
    const nightCut = 6200 - U.night * 4050;
    setTarget(gph.nightLp.frequency, nightCut, t, 1.8);

    // Subtle ~25% ambience attenuation while combat layer is active
    const ambAtten = 1 - 0.25 * combatSmooth;
    setTarget(gph.ambienceBus.gain, ambAtten, t, 0.9);

    // Biome crossfade gains via setTargetAtTime (~1.9s time constant -> seamless, zero clicks)
    const tc = 1.9;
    const aScale = WIN.__noAudioFix340 ? 1 : 0.22;
    setTarget(gph.glenGain.gain, Math.max(0.0001, U.blend.glen * 0.115 * aScale), t, tc);
    setTarget(gph.peakGain.gain, Math.max(0.0001, U.blend.peak * 0.105 * aScale), t, tc);
    setTarget(gph.caveGain.gain, Math.max(0.0001, U.blend.cave * 0.145 * aScale), t, tc);
    setTarget(gph.beachGain.gain, Math.max(0.0001, U.blend.beach * 0.120 * aScale), t, tc);

    // Asymmetric coastal wave swell (~0.15 Hz) on beach bed
    wavePhase = (wavePhase + dtSec * 0.15 * 6.2832) % 6.2832;
    const s = Math.sin(wavePhase);
    const swell = Math.pow(0.5 + 0.5 * s, 1.7);
    setTarget(gph.bWaveMod.gain, 0.36 + swell * 0.64, t, 0.35);
    setTarget(gph.bWaveLp.frequency, 270 + swell * 280, t, 0.35);
    setTarget(gph.bFoamMod.gain, 0.08 + swell * 0.32, t, 0.28);

    // Adaptive combat musical layer (ramps in ~1.2s, fades out ~3s, scaled by music setting)
    const cTarget = combatSmooth * 0.165 * clamp(musicScale() / 0.6, 0, 1.35);
    const cTc = combatSmooth > 0.5 ? 0.85 : 1.65;
    setTarget(gph.combatGain.gain, Math.max(0.0001, cTarget), t, cTc);
  }

  function setMode(m) {
    if (m === null || m === undefined || m === 'auto' || m === '') {
      forcedMode = null;
    } else if (VALID_MODES[String(m)]) {
      forcedMode = String(m);
    } else {
      return false;
    }
    const nowMs = Date.now();
    computeBlends(nowMs);
    applyGains(0.35);
    return U.mode;
  }

  function setCombat(v) {
    if (v === null || v === undefined || v === 'auto') {
      forcedCombat = null;
    } else {
      forcedCombat = !!v;
    }
    const nowMs = Date.now();
    computeBlends(nowMs);
    applyGains(0.35);
    if (combatSmooth >= 0.04) beatPump();
    return U.blend.combat;
  }

  function tick() {
    try {
      const nowMs = Date.now();
      const dtSec = lastTickMs ? clamp((nowMs - lastTickMs) / 1000, 0.05, 1.0) : 0.35;
      computeBlends(nowMs);
      lastTickMs = nowMs;
      applyGains(dtSec);

      // Schedule occasional cave water-drip plinks (4-11s intervals) when underground
      if (U.blend.cave > 0.32 && G && G.AC && G.AC.state === 'running' && (isActivePlay() || forcedMode === 'cave')) {
        if (!nextDripMs) nextDripMs = nowMs + rnd(2000, 5000);
        if (nowMs >= nextDripMs) {
          triggerDrip();
          nextDripMs = nowMs + rnd(4000, 11000);
        }
      } else {
        nextDripMs = 0;
      }
    } catch (e) {
      ERR('tick', e);
    }
  }

  // Low-CPU schedulers: 350ms world/biome/fade check, 150ms combat drum pump
  setInterval(tick, 350);
  setInterval(beatPump, 150);
  tick();
})(typeof window !== 'undefined' ? window : this);
