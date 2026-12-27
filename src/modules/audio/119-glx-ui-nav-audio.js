
/* GLX-UI-NAV-AUDIO (Muzic, polished for 1.2.336): premium carved-stone, aged-oak, and Highland pentatonic UI navigation sounds.
   Procedural Web Audio (zero external fetches, zero timers, zero per-frame work, zero idle allocations):
     - tap: warm woody-stone transient + soft resonant body (never a harsh beep)
     - confirm: lush D-major / A-minor Scottish pentatonic harmonic micro-chord shimmer (Play / Craft / Create / Save)
     - back: soft descending muted oak & stone settle (Back / Cancel / Close)
     - tab: crisp tactile carved-slate click with subtle round-robin pitch variation (Tabs / Hotbar / Slots)
     - toggle: clean mechanical wooden notch tick (Sliders / Checkboxes / Selects)
     - open: airy soft parchment & slate swell (Menus / Panels / Settings / Inventory)
   Passive capture listeners on pointerdown / input / change for UI elements only (ignores canvas and text inputs).
   Clean 35 ms anti-spam debounce, max 4 UI voices, wired to existing AC + master (follows SFX volume & mute).
   Off: window.__noUiNavAudio = 1, ?nouinavaudio, or localStorage.glen_nouinavaudio = '1'.
   Test: window.__uiNavAudio.trigger(kind) with kind tap | confirm | back | tab | toggle | open. */
(function uiNavAudio(WIN) {
  'use strict';
  let lsOff = false;
  try { lsOff = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nouinavaudio') === '1'); } catch (_) {}
  const qs = (typeof location !== 'undefined' && location.search) || '';
  const OFF = !!(WIN.__noUiNavAudio || /[?&]nouinavaudio\b/i.test(qs) || lsOff);
  if (OFF) { WIN.__uiNavAudio = { on: 0, off: 1, err: null }; return; }

  const U = WIN.__uiNavAudio = {
    on: 1, off: 0, played: 0,
    byKind: { tap: 0, confirm: 0, back: 0, tab: 0, toggle: 0, open: 0 },
    lastKind: null, err: null, ctxState: 'none', voices: 0
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String(e && e.stack || e).slice(0, 240); };
  const g = (n) => { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Subtle round-robin pitch variation so rapid slot/tab clicks feel alive and organic
  const RR = [0.975, 1.015, 0.992, 1.032];
  let rrIdx = 0;
  const rr = () => { rrIdx = (rrIdx + 1) & 3; return RR[rrIdx] * rnd(0.99, 1.01); };

  let noise = null, noiseAC = null;
  function noiseBuf(AC) {
    if (noise && noiseAC === AC) return noise;
    const n = Math.floor(AC.sampleRate * 0.35), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    noise = b; noiseAC = AC; return b;
  }
  function hit(AC, nodes, srcs, out, t, o) {   // carved-stone / aged-oak transient burst
    const s = AC.createBufferSource(); s.buffer = noiseBuf(AC); s.playbackRate.value = o.rate || 1;
    const f = AC.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1.3;
    f.frequency.setValueAtTime(o.hz, t);
    if (o.hz1) f.frequency.exponentialRampToValueAtTime(o.hz1, t + o.dur);
    const e = AC.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(o.peak, t + (o.a || 0.002));
    e.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    s.connect(f); f.connect(e); e.connect(out); s.start(t, rnd(0, 0.15)); s.stop(t + o.dur + 0.02);
    nodes.push(s, f, e); srcs.push(s);
  }
  function body(AC, nodes, srcs, out, t, o) {  // warm tonal partial / pentatonic harmonic
    const osc = AC.createOscillator(); osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.dur);
    const e = AC.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(o.peak, t + (o.a || 0.004));
    e.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(e); e.connect(out); osc.start(t); osc.stop(t + o.dur + 0.02);
    nodes.push(osc, e); srcs.push(osc);
  }

  const SYN = {
    // Warm aged-oak & carved-stone button tap
    tap(AC, out, nodes, srcs, t) {
      const k = rr();
      hit(AC, nodes, srcs, out, t, { hz: 1750 * k, hz1: 1200 * k, q: 1.35, dur: 0.028, peak: 0.15 });
      body(AC, nodes, srcs, out, t, { type: 'triangle', f0: 235 * k, f1: 142 * k, dur: 0.088, peak: 0.135, a: 0.003 });
      body(AC, nodes, srcs, out, t, { type: 'sine', f0: 520 * k, f1: 430 * k, dur: 0.048, peak: 0.042, a: 0.003 });
      return 0.12;
    },
    // Crisp tactile carved-slate click for tabs, hotbar slots, inventory/crafting sockets
    tab(AC, out, nodes, srcs, t) {
      const k = rr();
      hit(AC, nodes, srcs, out, t, { type: 'highpass', hz: 3400 * k, q: 0.9, dur: 0.016, peak: 0.115 });
      body(AC, nodes, srcs, out, t, { type: 'sine', f0: 1180 * k, f1: 930 * k, dur: 0.042, peak: 0.072, a: 0.002 });
      body(AC, nodes, srcs, out, t, { type: 'triangle', f0: 360 * k, f1: 270 * k, dur: 0.036, peak: 0.045, a: 0.002 });
      return 0.07;
    },
    // Lush D-major Scottish pentatonic micro-chord shimmer (D5 -> F#5 -> A5 + airy D6 shimmer)
    confirm(AC, out, nodes, srcs, t) {
      const k = rnd(0.994, 1.006);
      hit(AC, nodes, srcs, out, t, { hz: 2150, q: 1.5, dur: 0.02, peak: 0.065 });
      body(AC, nodes, srcs, out, t, { type: 'triangle', f0: 587.33 * k, dur: 0.28, peak: 0.062, a: 0.006 });
      body(AC, nodes, srcs, out, t + 0.045, { type: 'sine', f0: 739.99 * k, dur: 0.30, peak: 0.056, a: 0.007 });
      body(AC, nodes, srcs, out, t + 0.088, { type: 'sine', f0: 880.0 * k, dur: 0.36, peak: 0.062, a: 0.008 });
      body(AC, nodes, srcs, out, t + 0.095, { type: 'sine', f0: 1174.66 * k, dur: 0.26, peak: 0.024, a: 0.012 });
      return 0.48;
    },
    // Soft descending muted oak & stone settle (A4 -> E4)
    back(AC, out, nodes, srcs, t) {
      const k = rnd(0.98, 1.02);
      const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = 0.7;
      lp.connect(out); nodes.push(lp);
      hit(AC, nodes, srcs, lp, t, { hz: 1350 * k, q: 1.3, dur: 0.024, peak: 0.08 });
      body(AC, nodes, srcs, lp, t, { type: 'triangle', f0: 440.0 * k, f1: 392.0 * k, dur: 0.14, peak: 0.068, a: 0.005 });
      body(AC, nodes, srcs, lp, t + 0.062, { type: 'triangle', f0: 329.63 * k, f1: 293.66 * k, dur: 0.22, peak: 0.06, a: 0.006 });
      return 0.32;
    },
    // Clean mechanical wooden notch tick for toggles & sliders
    toggle(AC, out, nodes, srcs, t) {
      const k = rr();
      hit(AC, nodes, srcs, out, t, { hz: 3800 * k, q: 2.6, dur: 0.012, peak: 0.115 });
      body(AC, nodes, srcs, out, t, { type: 'sine', f0: 1680 * k, f1: 1260 * k, dur: 0.026, peak: 0.048, a: 0.0015 });
      return 0.045;
    },
    // Airy parchment & slate panel swell with subtle Highland fifth bloom (D4 -> A4)
    open(AC, out, nodes, srcs, t) {
      const k = rnd(0.98, 1.02);
      hit(AC, nodes, srcs, out, t, { type: 'bandpass', hz: 460 * k, hz1: 1350 * k, q: 0.9, dur: 0.11, peak: 0.075, a: 0.025 });
      body(AC, nodes, srcs, out, t, { type: 'triangle', f0: 293.66 * k, f1: 329.63 * k, dur: 0.24, peak: 0.058, a: 0.028 });
      body(AC, nodes, srcs, out, t + 0.04, { type: 'sine', f0: 440.0 * k, f1: 493.88 * k, dur: 0.25, peak: 0.036, a: 0.035 });
      return 0.34;
    }
  };

  function play(kind) {
    try {
      if (!SYN[kind] || WIN.__noUiNavAudio) return false;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
      const SET = g('SET'); if (SET && !(Number(SET.sfx) > 0)) return false;
      const AC = g('AC'), master = g('master');
      U.ctxState = AC ? AC.state : 'none';
      if (!AC || !master || AC.state !== 'running') return false;
      if (U.voices >= 4) return false;
      const nodes = [], srcs = [];
      const out = AC.createGain(); out.gain.value = 0.82; out.connect(master); nodes.push(out);
      const dur = SYN[kind](AC, out, nodes, srcs, AC.currentTime + 0.004);
      U.voices++;
      setTimeout(() => {
        for (const s of srcs) { try { s.stop(); } catch (_) {} }
        for (const n of nodes) { try { n.disconnect(); } catch (_) {} }
        U.voices = Math.max(0, U.voices - 1);
      }, Math.ceil((dur + 0.28) * 1000));
      U.played++; U.byKind[kind]++; U.lastKind = kind;
      return true;
    } catch (e) { ERR('play', e); return false; }
  }
  U.trigger = (kind) => play(kind);

  const BACK = /\b(back|close|cancel|exit|quit|return|done|x)\b|[✕✖×]|^(back|close)/i;
  const CONFIRM = /\b(confirm|ok|okay|yes|play|start|create|new world|continue|save|apply|accept|enter|craft|build|equip)\b/i;
  const OPEN = /\b(menu|settings|inventory|map|pause|options|chest|furnace)\b/i;
  function label(el) {
    return ((el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('data-testid'))) || '') +
      ' ' + (el.id || '') + ' ' + String(el.textContent || '').slice(0, 40);
  }
  function classify(t) {
    if (!t || !t.closest) return null;
    if (t.closest('canvas')) return null;
    const inp = t.closest('input, select');
    if (inp) {
      const ty = (inp.type || '').toLowerCase();
      if (ty === 'range' || ty === 'checkbox' || inp.tagName === 'SELECT') return 'toggle';
      if (ty === 'text' || ty === 'password' || ty === 'number' || ty === 'search') return null;
    }
    const el = t.closest('button, .btn, .slot, .gslot, .tab, .tabs > *, .tile, .tbtn, [role=button], [role=tab], a, label, .set');
    if (!el) return null;
    if (el.closest && el.closest('#hotbar')) return 'tab';
    const cls = String(el.className || '');
    if (/\b(slot|gslot|tab)\b/.test(cls) || (el.getAttribute && el.getAttribute('role') === 'tab')) return 'tab';
    const L = label(el);
    if (BACK.test(L)) return 'back';
    if (CONFIRM.test(L)) return 'confirm';
    if (OPEN.test(L)) return 'open';
    return 'tap';
  }

  let lastAt = 0, lastSlide = 0;
  const onDown = (ev) => {
    try {
      const k = classify(ev.target); if (!k) return;
      const now = performance.now(); if (now - lastAt < 35) return; lastAt = now;
      play(k);
    } catch (e) { ERR('down', e); }
  };
  const onInput = (ev) => {
    try {
      const t = ev.target; if (!t || (t.type || '').toLowerCase() !== 'range') return;
      const now = performance.now(); if (now - lastSlide < 55) return; lastSlide = now;
      play('toggle');
    } catch (e) { ERR('input', e); }
  };
  const onChange = (ev) => {
    try {
      const t = ev.target; if (!t) return;
      const ty = (t.type || '').toLowerCase();
      if (ty === 'checkbox' || t.tagName === 'SELECT') {
        const now = performance.now(); if (now - lastAt < 35) return; lastAt = now;
        play('toggle');
      }
    } catch (e) { ERR('change', e); }
  };

  document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
  document.addEventListener('input', onInput, { capture: true, passive: true });
  document.addEventListener('change', onChange, { capture: true, passive: true });
  U.disable = () => {
    WIN.__noUiNavAudio = 1; U.on = 0; U.off = 1;
    document.removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('input', onInput, true);
    document.removeEventListener('change', onChange, true);
  };
})(typeof window !== 'undefined' ? window : this);
