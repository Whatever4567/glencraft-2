
/* GLX-ZONE-WILDLIFE-AUDIO (Muzic, polished for 1.2.336): atmospheric zone wildlife & Stone Age Highland soundscape,
   synthesised procedurally with Web Audio (zero files, zero fetches, ultra-lightweight for Android).
   Spatial depth: subtle stereo panning, distance air-absorption low-pass, and reusable 2-tap Highland open-air
   and cave echo buses (created once on the existing AudioContext, zero per-call delay allocation).
   Core zone voices:
     - Skeleton Castle: warm resonant pigeon coos + occasional soft wing-flaps
     - Clansman area (castleFriendly): bright, musical multi-note Highland robin warbles
     - Black Skeleton Castle ('black' / __gb6.blackC()): distant raspy double/triple formant crow caws
     - Beaches / shoreline: expressive gliding coastal seagull cries with sea-air breath
     - Caves / underground: delicate high bat echolocation chirps + papery wing flutters in cave echo,
       plus rare faint wispy cave-spider web/chitter rustles
   Rare atmospheric Stone Age Scottish beast calls by habitat:
     - Snowy peaks & high ridges: distant deep woolly mammoth low brassy trumpet/rumble + soaring golden eagle cry
     - Forests & woodland: distant red deer / giant elk Highland bugle + occasional low brown bear grunt
     - Open glens & moors: sparse roaming birds + rare distant elk bugle across the valley
   Strict cap of 2 concurrent voices, one ~1.5 s scheduler, zero per-frame work, tucked gently under the soundtrack.
   Off: window.__noZoneWildlifeAudio = 1, ?nozonewildlifeaudio, or localStorage.glen_nozonewildlifeaudio = '1'.
   Test: window.__zoneWildlifeAudio.trigger(kind, pan) with pigeon | robin | crow | seagull | bat | mammoth | eagle | elk | bear | spider | roam. */
(function zoneWildlifeAudio(WIN) {
  'use strict';
  let lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nozonewildlifeaudio') === '1'); } catch (_) {}
  const qs = (typeof location !== 'undefined' && location.search) || '';
  const OFF = !!(WIN.__noZoneWildlifeAudio || /[?&]nozonewildlifeaudio\b/i.test(qs) || lsOff);
  if (OFF) { WIN.__zoneWildlifeAudio = { on: 0, off: 1, err: null }; return; }

  const U = WIN.__zoneWildlifeAudio = {
    on: 1, off: 0, zone: 'none', calls: 0,
    byZone: { skeleton: 0, clansman: 0, black: 0, beach: 0, cave: 0, peak: 0, forest: 0, glen: 0, roam: 0 },
    lastKind: null, lastZone: null, voices: 0, peakVoices: 0, ctxState: 'none', err: null, castles: 0, pos: null
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String(e && e.stack || e).slice(0, 240); };
  const g = (n) => { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  let noise = null, noiseAC = null;
  function noiseBuf(AC) {
    if (noise && noiseAC === AC) return noise;
    const n = Math.floor(AC.sampleRate * 1.1), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    noise = b; noiseAC = AC; return b;
  }
  function ctx() { const AC = g('AC'), master = g('master'); return (AC && master) ? AC : null; }

  // Reusable lightweight 2-tap spatial echo sends (open Highland air + cave slapback)
  let fxAC = null, openSend = null, caveSend = null;
  function ensureFx(AC, master) {
    if (fxAC === AC && openSend && caveSend) return;
    fxAC = AC; openSend = null; caveSend = null;
    try {
      if (!AC.createDelay) return;
      // Open-air Highland 2-tap echo (0.19s + 0.37s, warm low-pass rolloff)
      openSend = AC.createGain(); openSend.gain.value = 0.22;
      const oLp = AC.createBiquadFilter(); oLp.type = 'lowpass'; oLp.frequency.value = 1850; oLp.Q.value = 0.6;
      const d1 = AC.createDelay(0.5); d1.delayTime.value = 0.19;
      const d2 = AC.createDelay(0.5); d2.delayTime.value = 0.37;
      const g1 = AC.createGain(); g1.gain.value = 0.65;
      const g2 = AC.createGain(); g2.gain.value = 0.35;
      openSend.connect(oLp);
      oLp.connect(d1); d1.connect(g1); g1.connect(master);
      oLp.connect(d2); d2.connect(g2); g2.connect(master);

      // Cave 2-tap stone reflection (0.105s + 0.225s, crisp stone-filtered bounce)
      caveSend = AC.createGain(); caveSend.gain.value = 0.3;
      const cLp = AC.createBiquadFilter(); cLp.type = 'lowpass'; cLp.frequency.value = 2800; cLp.Q.value = 0.7;
      const cd1 = AC.createDelay(0.4); cd1.delayTime.value = 0.105;
      const cd2 = AC.createDelay(0.4); cd2.delayTime.value = 0.225;
      const cg1 = AC.createGain(); cg1.gain.value = 0.68;
      const cg2 = AC.createGain(); cg2.gain.value = 0.36;
      caveSend.connect(cLp);
      cLp.connect(cd1); cd1.connect(cg1); cg1.connect(master);
      cLp.connect(cd2); cd2.connect(cg2); cg2.connect(master);
    } catch (e) { ERR('fx', e); }
  }

  // One spatialized voice: inp -> airAbsorptionLP -> (panner) -> master (+ optional echo send)
  function voice(AC, master, pan, nodes, airHz, send) {
    const inp = AC.createGain(); inp.gain.value = 1;
    const air = AC.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = airHz || 14000; air.Q.value = 0.55;
    inp.connect(air);
    let tail = air;
    if (AC.createStereoPanner) {
      const pn = AC.createStereoPanner(); pn.pan.value = clamp(pan, -1, 1);
      air.connect(pn); tail = pn; nodes.push(pn);
    }
    tail.connect(master);
    if (send) {
      const sg = AC.createGain(); sg.gain.value = 1;
      air.connect(sg); sg.connect(send); nodes.push(sg);
    }
    nodes.push(inp, air);
    U.voices++; if (U.voices > U.peakVoices) U.peakVoices = U.voices;
    return inp;
  }
  function finish(nodes, srcs, ms) {
    setTimeout(() => {
      for (const s of srcs) { try { s.stop(); } catch (_) {} }
      for (const n of nodes) { try { n.disconnect(); } catch (_) {} }
      U.voices = Math.max(0, U.voices - 1);
    }, ms);
  }
  function env(AC, t0, a, hold, rel, peak) {
    const e = AC.createGain();
    e.gain.setValueAtTime(0.0001, t0);
    e.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.max(0.002, a));
    e.gain.setValueAtTime(Math.max(0.0002, peak), t0 + a + Math.max(0.001, hold));
    e.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + Math.max(0.005, rel));
    return e;
  }
  function tone(AC, nodes, srcs, type, t0, dur, f0, f1, f2) {
    const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(Math.max(22, f0), t0);
    if (f2 != null) {
      o.frequency.exponentialRampToValueAtTime(Math.max(22, f1), t0 + dur * 0.44);
      o.frequency.exponentialRampToValueAtTime(Math.max(22, f2), t0 + dur);
    } else if (f1 != null) {
      o.frequency.exponentialRampToValueAtTime(Math.max(22, f1), t0 + dur);
    }
    o.start(t0); o.stop(t0 + dur + 0.05); nodes.push(o); srcs.push(o); return o;
  }
  function filt(AC, nodes, type, hz, q) {
    const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; nodes.push(f); return f;
  }

  // ---------- core zone species ----------
  function pigeon(AC, out, nodes, srcs, t, vol) {   // warm resonant two/three-note "coo-COO-oo"
    const k = rnd(0.93, 1.07), n = 2 + (Math.random() < 0.55 ? 1 : 0);
    const lp = filt(AC, nodes, 'lowpass', 960, 0.75), fm = filt(AC, nodes, 'peaking', 415 * k, 2.4); fm.gain.value = 7.5;
    lp.connect(fm); fm.connect(out);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const dur = i === 1 ? rnd(0.34, 0.44) : rnd(0.21, 0.29), base = 325 * k * (i === 1 ? 1.09 : i === 2 ? 0.96 : 1);
      const e = env(AC, tt, 0.048, dur * 0.52, dur * 0.44, vol * (i === 1 ? 1 : 0.74)); nodes.push(e);
      const o = tone(AC, nodes, srcs, 'sine', tt, dur, base * 0.91, base * 1.05, base * 0.85);
      const o2 = tone(AC, nodes, srcs, 'triangle', tt, dur, base * 1.82, base * 2.1, base * 1.7);
      const g2 = AC.createGain(); g2.gain.value = 0.16; nodes.push(g2);
      const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = rnd(16, 23); lg.gain.value = 8.5 * k; nodes.push(lfo, lg); srcs.push(lfo);
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(tt); lfo.stop(tt + dur + 0.05);
      o.connect(e); o2.connect(g2); g2.connect(e); e.connect(lp);
      tt += dur + rnd(0.08, 0.14);
    }
    return tt - t + 0.22;
  }
  function flaps(AC, out, nodes, srcs, t, vol) {     // soft papery wing-flap burst
    const nb = noiseBuf(AC), bp = filt(AC, nodes, 'bandpass', rnd(680, 980), 0.95); bp.connect(out);
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const tt = t + i * rnd(0.08, 0.105);
      const s = AC.createBufferSource(); s.buffer = nb; s.playbackRate.value = rnd(0.82, 1.18); nodes.push(s); srcs.push(s);
      const e = env(AC, tt, 0.011, 0.02, 0.052, vol * (1 - i * 0.13)); nodes.push(e);
      s.connect(e); e.connect(bp); s.start(tt, rnd(0, 0.5)); s.stop(tt + 0.12);
    }
    return n * 0.105 + 0.2;
  }
  function robin(AC, out, nodes, srcs, t, vol) {     // bright musical multi-note Highland warble
    const k = rnd(0.95, 1.07), hp = filt(AC, nodes, 'highpass', 1500, 0.7); hp.connect(out);
    // Musical pentatonic-leaning intervals around 2.8–4.4 kHz
    const SCALE = [1, 1.12, 1.26, 1.49, 1.33, 1.19, 0.94, 1.41];
    const base = rnd(2750, 3150) * k, n = 6 + (Math.random() * 4 | 0);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.048, 0.105), f = base * SCALE[(i + (Math.random() * 3 | 0)) % SCALE.length];
      const o = tone(AC, nodes, srcs, 'sine', tt, dur, f * 0.93, f * 1.08, f * 0.98);
      const m = AC.createOscillator(), mg = AC.createGain(); m.frequency.value = rnd(30, 62); mg.gain.value = f * rnd(0.018, 0.045); nodes.push(m, mg); srcs.push(m);
      m.connect(mg); mg.connect(o.frequency); m.start(tt); m.stop(tt + dur + 0.02);
      const e = env(AC, tt, 0.007, dur * 0.42, dur * 0.5, vol * rnd(0.58, 1)); nodes.push(e);
      o.connect(e); e.connect(hp);
      tt += dur + (i === 2 ? rnd(0.07, 0.12) : rnd(0.018, 0.055));
    }
    return tt - t + 0.25;
  }
  function crow(AC, out, nodes, srcs, t, vol) {      // distant raspy double/triple formant caw
    const k = rnd(0.9, 1.08), n = Math.random() < 0.3 ? 3 : 2;
    const bp = filt(AC, nodes, 'bandpass', 1140 * k, 1.7), f2 = filt(AC, nodes, 'peaking', 2350 * k, 2.6); f2.gain.value = 5.5;
    const lp = filt(AC, nodes, 'lowpass', 3100, 0.7);
    bp.connect(f2); f2.connect(lp); lp.connect(out);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.25, 0.36);
      const o = tone(AC, nodes, srcs, 'sawtooth', tt, dur, 530 * k, 435 * k, 355 * k);
      const m = AC.createOscillator(), mg = AC.createGain(); m.type = 'sawtooth'; m.frequency.value = rnd(58, 78); mg.gain.value = 64; nodes.push(m, mg); srcs.push(m);
      m.connect(mg); mg.connect(o.frequency); m.start(tt); m.stop(tt + dur + 0.02);
      const e = env(AC, tt, 0.028, dur * 0.46, dur * 0.5, vol * (i === n - 1 ? 0.85 : 1)); nodes.push(e);
      o.connect(e); e.connect(bp);
      tt += dur + rnd(0.2, 0.38);
    }
    return tt - t + 0.35;
  }
  function seagull(AC, out, nodes, srcs, t, vol) {   // expressive gliding coastal cry + sea-air breath
    const k = rnd(0.93, 1.07), bp = filt(AC, nodes, 'bandpass', 1950 * k, 0.95), hp = filt(AC, nodes, 'highpass', 920, 0.7);
    bp.connect(hp); hp.connect(out);
    let tt = t; const n = 2 + (Math.random() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.38, 0.56);
      const o = tone(AC, nodes, srcs, 'sawtooth', tt, dur, 1080 * k, 1820 * k, 1180 * k);
      const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = rnd(8.5, 13); vg.gain.value = 46; nodes.push(vib, vg); srcs.push(vib);
      vib.connect(vg); vg.connect(o.frequency); vib.start(tt); vib.stop(tt + dur + 0.02);
      const e = env(AC, tt, 0.055, dur * 0.54, dur * 0.36, vol * (i ? 0.82 : 1)); nodes.push(e);
      o.connect(e); e.connect(bp);
      const air = AC.createBufferSource(); air.buffer = noiseBuf(AC); nodes.push(air); srcs.push(air);
      const ab = filt(AC, nodes, 'bandpass', 3100, 1.25), ae = env(AC, tt, 0.075, dur * 0.5, dur * 0.32, vol * 0.24); nodes.push(ae);
      air.connect(ab); ab.connect(ae); ae.connect(out); air.start(tt); air.stop(tt + dur + 0.1);
      tt += dur + rnd(0.11, 0.21);
    }
    return tt - t + 0.4;
  }
  function bat(AC, out, nodes, srcs, t, vol) {       // delicate high chirps + papery cave wing flutter
    const k = rnd(0.95, 1.06), hp = filt(AC, nodes, 'highpass', 4400, 0.7); hp.connect(out);
    let tt = t; const n = 4 + (Math.random() * 5 | 0);
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.013, 0.023), f = rnd(7200, 10200) * k;
      const o = tone(AC, nodes, srcs, 'sine', tt, dur, f, f * 0.6);
      const e = env(AC, tt, 0.002, dur * 0.32, dur * 0.58, vol * rnd(0.6, 1)); nodes.push(e);
      o.connect(e); e.connect(hp);
      tt += dur + rnd(0.028, 0.068) * (i > n - 3 ? 0.6 : 1);
    }
    if (Math.random() < 0.78) {
      const s = AC.createBufferSource(); s.buffer = noiseBuf(AC); nodes.push(s); srcs.push(s);
      const bp = filt(AC, nodes, 'bandpass', rnd(3400, 4900), 1.45);
      const fl = 5 + (Math.random() * 4 | 0);
      for (let i = 0; i < fl; i++) {
        const ft = t + rnd(0, 0.09) + i * 0.044;
        const e = env(AC, ft, 0.006, 0.008, 0.026, vol * 0.36); nodes.push(e);
        bp.connect(e); e.connect(out);
      }
      s.connect(bp); s.start(t); s.stop(t + 0.6);
    }
    return tt - t + 0.7;
  }

  // ---------- rare atmospheric Stone Age Scottish beasts & cave ambience ----------
  function mammoth(AC, out, nodes, srcs, t, vol) {   // distant deep woolly mammoth brassy trumpet + rumble
    const k = rnd(0.92, 1.08), dur = rnd(1.15, 1.55);
    const bp = filt(AC, nodes, 'bandpass', 360 * k, 1.5), pk = filt(AC, nodes, 'peaking', 720 * k, 2.2); pk.gain.value = 6;
    const lp = filt(AC, nodes, 'lowpass', 1450, 0.7);
    bp.connect(pk); pk.connect(lp); lp.connect(out);
    // Brassy horn glide: low chest -> rising trumpet crest -> falling rumble
    const o1 = tone(AC, nodes, srcs, 'sawtooth', t, dur, 118 * k, 255 * k, 96 * k);
    const o2 = tone(AC, nodes, srcs, 'triangle', t, dur, 59 * k, 127 * k, 48 * k);
    const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = rnd(5.5, 7.5); vg.gain.value = 9 * k; nodes.push(vib, vg); srcs.push(vib);
    vib.connect(vg); vg.connect(o1.frequency); vib.start(t); vib.stop(t + dur + 0.05);
    const e1 = env(AC, t, 0.16, dur * 0.42, dur * 0.42, vol); nodes.push(e1);
    const e2 = env(AC, t, 0.18, dur * 0.48, dur * 0.34, vol * 0.75); nodes.push(e2);
    o1.connect(e1); e1.connect(bp);
    o2.connect(e2); e2.connect(lp);
    return dur + 0.55;
  }
  function eagle(AC, out, nodes, srcs, t, vol) {     // high soaring Highland golden eagle cry
    const k = rnd(0.94, 1.06), hp = filt(AC, nodes, 'highpass', 1800, 0.75), bp = filt(AC, nodes, 'bandpass', 3300 * k, 1.4);
    hp.connect(bp); bp.connect(out);
    const n = 2 + (Math.random() < 0.4 ? 1 : 0);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.28, 0.42), f0 = 3950 * k * (1 - i * 0.05);
      const o = tone(AC, nodes, srcs, 'sawtooth', tt, dur, f0, f0 * 0.82, f0 * 0.64);
      const m = AC.createOscillator(), mg = AC.createGain(); m.frequency.value = rnd(34, 48); mg.gain.value = 85; nodes.push(m, mg); srcs.push(m);
      m.connect(mg); mg.connect(o.frequency); m.start(tt); m.stop(tt + dur + 0.02);
      const e = env(AC, tt, 0.022, dur * 0.38, dur * 0.55, vol * (i === 0 ? 1 : 0.78)); nodes.push(e);
      o.connect(e); e.connect(hp);
      tt += dur + rnd(0.14, 0.24);
    }
    return tt - t + 0.45;
  }
  function elk(AC, out, nodes, srcs, t, vol) {       // distant red deer / giant Irish elk Highland bugle
    const k = rnd(0.93, 1.07), dur = rnd(1.05, 1.45);
    const bp = filt(AC, nodes, 'bandpass', 920 * k, 1.25), lp = filt(AC, nodes, 'lowpass', 2400, 0.7);
    bp.connect(lp); lp.connect(out);
    const o1 = tone(AC, nodes, srcs, 'sawtooth', t, dur, 320 * k, 1060 * k, 460 * k);
    const o2 = tone(AC, nodes, srcs, 'sine', t, dur, 640 * k, 2120 * k, 920 * k);
    const g2 = AC.createGain(); g2.gain.value = 0.22; nodes.push(g2);
    const vib = AC.createOscillator(), vg = AC.createGain(); vib.frequency.value = rnd(6.5, 9); vg.gain.value = 18; nodes.push(vib, vg); srcs.push(vib);
    vib.connect(vg); vg.connect(o1.frequency); vib.start(t); vib.stop(t + dur + 0.04);
    const e = env(AC, t, 0.18, dur * 0.42, dur * 0.4, vol); nodes.push(e);
    o1.connect(e); o2.connect(g2); g2.connect(e); e.connect(bp);
    return dur + 0.55;
  }
  function bear(AC, out, nodes, srcs, t, vol) {      // low earthy Highland brown bear huff/grunt
    const k = rnd(0.92, 1.08), n = Math.random() < 0.65 ? 2 : 1;
    const lp = filt(AC, nodes, 'lowpass', 480 * k, 0.9), pk = filt(AC, nodes, 'peaking', 210 * k, 2.2); pk.gain.value = 6.5;
    lp.connect(pk); pk.connect(out);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const dur = rnd(0.26, 0.38);
      const o = tone(AC, nodes, srcs, 'sawtooth', tt, dur, 102 * k, 82 * k, 64 * k);
      const e = env(AC, tt, 0.035, dur * 0.35, dur * 0.55, vol * (i === 0 ? 1 : 0.8)); nodes.push(e);
      o.connect(e); e.connect(lp);
      const s = AC.createBufferSource(); s.buffer = noiseBuf(AC); nodes.push(s); srcs.push(s);
      const nb = filt(AC, nodes, 'lowpass', 380, 0.8), ne = env(AC, tt, 0.03, dur * 0.3, dur * 0.5, vol * 0.42); nodes.push(ne);
      s.connect(nb); nb.connect(ne); ne.connect(out); s.start(tt, rnd(0, 0.4)); s.stop(tt + dur + 0.06);
      tt += dur + rnd(0.18, 0.3);
    }
    return tt - t + 0.3;
  }
  function spider(AC, out, nodes, srcs, t, vol) {    // faint wispy cave spider silk-click / chitter rustle
    const nb = noiseBuf(AC), hp = filt(AC, nodes, 'highpass', 2900, 0.9); hp.connect(out);
    const n = 5 + (Math.random() * 4 | 0);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const s = AC.createBufferSource(); s.buffer = nb; s.playbackRate.value = rnd(1.0, 1.45); nodes.push(s); srcs.push(s);
      const bp = filt(AC, nodes, 'bandpass', rnd(3400, 5600), 3.2);
      const e = env(AC, tt, 0.002, 0.004, 0.016, vol * rnd(0.55, 1)); nodes.push(e);
      s.connect(bp); bp.connect(e); e.connect(hp);
      s.start(tt, rnd(0, 0.5)); s.stop(tt + 0.04);
      tt += rnd(0.026, 0.055);
    }
    return tt - t + 0.35;
  }
  function roam(AC, out, nodes, srcs, t, vol) {      // sparse, quiet songbird phrase while exploring
    return Math.random() < 0.55 ? robin(AC, out, nodes, srcs, t, vol) : pigeon(AC, out, nodes, srcs, t, vol);
  }

  const SYN = { pigeon, robin, crow, seagull, bat, mammoth, eagle, elk, bear, spider, roam };
  const LEVEL = {
    pigeon: 0.082, robin: 0.058, crow: 0.052, seagull: 0.058, bat: 0.04,
    mammoth: 0.068, eagle: 0.042, elk: 0.054, bear: 0.062, spider: 0.032, roam: 0.034
  };
  // Per-species distance air absorption cutoff & spatial send mode ('open' | 'cave' | 'dry')
  const SPACE = {
    pigeon: [8500, 'dry'], robin: [13000, 'dry'], crow: [3800, 'open'], seagull: [6500, 'open'],
    bat: [15000, 'cave'], mammoth: [1900, 'open'], eagle: [5200, 'open'], elk: [3200, 'open'],
    bear: [1800, 'dry'], spider: [11000, 'cave'], roam: [9000, 'dry']
  };

  function play(kind, zone, pan) {
    try {
      if (!SYN[kind]) return false;
      if (U.voices >= 2) return false;
      const AC = ctx(); if (!AC) return false;
      U.ctxState = AC.state; if (AC.state !== 'running') return false;
      const master = g('master');
      ensureFx(AC, master);
      const sp = SPACE[kind] || [10000, 'dry'];
      const send = sp[1] === 'open' ? openSend : sp[1] === 'cave' ? caveSend : null;
      const nodes = [], srcs = [];
      const out = voice(AC, master, pan == null ? rnd(-0.65, 0.65) : pan, nodes, sp[0], send);
      const t = AC.currentTime + 0.03;
      let dur = SYN[kind](AC, out, nodes, srcs, t, LEVEL[kind]);
      if (kind === 'pigeon' && Math.random() < 0.34) dur = Math.max(dur, flaps(AC, out, nodes, srcs, t + dur * 0.58, LEVEL.pigeon * 0.58) + dur * 0.58);
      finish(nodes, srcs, Math.ceil((dur + 0.5) * 1000));
      U.calls++; if (zone && U.byZone[zone] != null) U.byZone[zone]++;
      U.lastKind = kind; U.lastZone = zone || null;
      return true;
    } catch (e) { ERR('play', e); return false; }
  }

  // ---------- accurate castle & habitat zone detection ----------
  function castleList() {
    const L = [];
    try { const c = g('g9castles'); if (c && c.length) for (const q of c) if (q) L.push(q); } catch (_) {}
    try { const G = WIN.__gb6, bc = G && typeof G.blackC === 'function' && G.blackC(); if (bc && !L.some(q => q[0] === 'black')) L.push(bc); } catch (_) {}
    return L;
  }
  function zoneOfCastle(c) {
    if (!c) return null;
    const k = String(c[0] || '');
    if (k === 'black') return 'black';
    // Match live game castleFriendly(c): friendly castles spawn Clansmen; non-friendly non-black spawn Skeletons
    try {
      const cf = g('castleFriendly');
      if (typeof cf === 'function') return cf(c) ? 'clansman' : 'skeleton';
    } catch (_) {}
    if (k === 'human' || k === 'citadel' || /^clan/i.test(k)) return 'clansman';
    if (k === 'mossy' || k === 'skeleton' || k === 'peak') return 'skeleton';
    return 'skeleton';
  }
  function nearBeach(P) {
    try {
      const T = g('T'), getB = g('getB'); if (!T || typeof getB !== 'function') return false;
      const SEA = g('SEA'); const sea = typeof SEA === 'number' ? SEA : 31;
      if (P.y > sea + 7) return false;
      const px = Math.floor(P.x), pz = Math.floor(P.z), py = Math.floor(P.y);
      let sand = 0, water = 0;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 6.2832;
        for (const r of [3, 7, 11]) {
          const x = Math.floor(px + Math.cos(a) * r), z = Math.floor(pz + Math.sin(a) * r);
          for (let y = py - 4; y <= py + 1; y++) { const b = getB(x, y, z); if (b === T.SAND) sand++; else if (b === T.WATER) water++; }
        }
      }
      const under = getB(px, py - 1, pz);
      return sand >= 3 || under === T.SAND || (water >= 6 && sand >= 1);
    } catch (_) { return false; }
  }
  function inCave(P) {
    try {
      const ck = g('caveK'); if (typeof ck === 'number' && ck > 0.35) return true;
      const cd = g('caveDepth'); if (typeof cd === 'function' && cd() > 3.5) return true;
      const DIM = g('DIM'); if (DIM && DIM.cur && /cave|deep|agartha/i.test(String(DIM.cur.name || DIM.cur.id || DIM.cur))) return true;
    } catch (_) {}
    return false;
  }
  function habitatZone(P) {
    try {
      const SEA = g('SEA'), sea = typeof SEA === 'number' ? SEA : 31;
      let bm = '';
      try { const ba = g('biomeAt'); if (typeof ba === 'function') bm = String(ba(P.x, P.z) || ''); } catch (_) {}
      if (P.y >= sea + 13 || (bm === 'high' && P.y >= sea + 8)) return 'peak';
      if (bm === 'pine') return 'forest';
      // Check nearby trees for woodland detection even inside the home glen
      const T = g('T'), getB = g('getB');
      if (T && typeof getB === 'function') {
        const px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
        let trees = 0;
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * 6.2832;
          const x = Math.floor(px + Math.cos(a) * 6), z = Math.floor(pz + Math.sin(a) * 6);
          const b1 = getB(x, py + 1, z), b2 = getB(x, py + 3, z);
          if (b1 === T.LOG || b2 === T.LEAVES) trees++;
        }
        if (trees >= 3) return 'forest';
      }
      if (bm === 'moor') return 'glen';
    } catch (_) {}
    return 'roam';
  }
  function detect() {
    const P = g('P'); if (!P || typeof P.x !== 'number') return { zone: 'none', dist: 0, dx: 0, dz: 0 };
    U.pos = [Math.round(P.x), Math.round(P.y), Math.round(P.z)];
    if (inCave(P)) return { zone: 'cave', dist: 0, dx: 0, dz: 0 };
    const L = castleList(); U.castles = L.length;
    let best = null, bd = 1e9;
    for (const c of L) {
      const z = zoneOfCastle(c); if (!z) continue;
      const d = Math.hypot(c[1] - P.x, c[2] - P.z);
      if (d < bd) { bd = d; best = { z, c }; }
    }
    if (best && bd < 62) return { zone: best.z, dist: bd, dx: best.c[1] - P.x, dz: best.c[2] - P.z };
    if (nearBeach(P)) return { zone: 'beach', dist: 0, dx: 0, dz: 0 };
    return { zone: habitatZone(P), dist: 0, dx: 0, dz: 0 };
  }
  U.detect = () => { try { const d = detect(); U.zone = d.zone; return d; } catch (e) { ERR('detect', e); return null; } };

  function pickKind(zone) {
    if (zone === 'skeleton') return 'pigeon';
    if (zone === 'clansman') return 'robin';
    if (zone === 'black') return 'crow';
    if (zone === 'beach') return 'seagull';
    if (zone === 'cave') return Math.random() < 0.78 ? 'bat' : 'spider';
    if (zone === 'peak') { const r = Math.random(); return r < 0.42 ? 'eagle' : r < 0.8 ? 'mammoth' : 'roam'; }
    if (zone === 'forest') { const r = Math.random(); return r < 0.42 ? 'elk' : r < 0.68 ? 'bear' : 'robin'; }
    if (zone === 'glen') return Math.random() < 0.35 ? 'elk' : 'roam';
    return 'roam';
  }
  const GAP = {
    skeleton: [10, 19], clansman: [9, 17], black: [16, 30], beach: [11, 22], cave: [6, 13],
    peak: [24, 48], forest: [22, 44], glen: [28, 56], roam: [34, 72]
  };
  let nextAt = 0, lastZone = null;

  function gate() {
    if (WIN.__noZoneWildlifeAudio) return 'off';
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return 'hidden';
    if (!g('started')) return 'menu'; if (g('menuOpen')) return 'menu'; if (g('paused')) return 'paused'; if (g('dead')) return 'dead';
    const SET = g('SET'); if (SET && !(Number(SET.sfx) > 0)) return 'sfx0';
    return '';
  }
  function panFor(d) {
    const P = g('P'); if (!P || (!d.dx && !d.dz)) return rnd(-0.55, 0.55);
    const rx = Math.cos(P.yaw || 0), rz = -Math.sin(P.yaw || 0);
    const len = Math.hypot(d.dx, d.dz) || 1;
    return clamp((d.dx * rx + d.dz * rz) / len * 0.72, -0.8, 0.8);
  }
  function tick() {
    try {
      const AC = ctx(); U.ctxState = AC ? AC.state : 'none';
      if (WIN.__noZoneWildlifeAudio) { U.on = 0; U.off = 1; try { clearInterval(iv); } catch (_) {} return; }
      if (gate()) return;
      const d = detect(); U.zone = d.zone;
      const now = performance.now() / 1000;
      if (d.zone !== lastZone) { lastZone = d.zone; const gp = GAP[d.zone] || [22, 44]; nextAt = now + rnd(gp[0] * 0.25, gp[0] * 0.65); }
      if (now < nextAt || d.zone === 'none') return;
      const gp = GAP[d.zone] || [24, 48]; nextAt = now + rnd(gp[0], gp[1]);
      if (!AC || AC.state !== 'running') return;
      play(pickKind(d.zone), d.zone, panFor(d));
    } catch (e) { ERR('tick', e); }
  }

  U.trigger = (kind, pan) => { try { const AC = ctx(); U.ctxState = AC ? AC.state : 'none'; return play(kind, null, pan); } catch (e) { ERR('trigger', e); return false; } };
  U.disable = () => { WIN.__noZoneWildlifeAudio = 1; U.on = 0; U.off = 1; try { clearInterval(iv); } catch (_) {} };

  const iv = setInterval(tick, 1500);
  U.iv = 1;
})(typeof window !== 'undefined' ? window : this);
