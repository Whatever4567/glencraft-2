
/* GLX-UISFX1439 (v1.2.158): soft PlayStation-and-Xbox-like sounds on the menus.
   The game already used sfx('pop') for inventory and a quiet pop on controller
   menu move, and some menus called sfx('click') which had no sound in playSound.
   This block adds a small synthesised set (focus, open, confirm, back, tick, error)
   through the existing AudioContext, with one delegated listener and no audio files.
   In-game HUD and touch joystick controls stay silent. Inventory slot pops are left
   as they were. Off: window.__noUiSfx1439 = 1 before load (or ?nouisfx1439). */
(function uiSfx1439(WIN) {
  const U = WIN.__uiSfx1439 = {on: 1, err: null, n: 0, last: null, lastT: 0};
  const OFF = !!(WIN.__noUiSfx1439 || (typeof location !== 'undefined' && /[?&]nouisfx1439\b/.test(location.search)));
  if (OFF) { U.off = 1; U.on = 0; return; }
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const SKIP = '#touch, #stickZone, #stickBase, #knob, #lookZone, #acts, #c, #hurt, #cross, #mine, #saveIcon';
  const MENU = '#menu, #start, #pause, #craft, #dead, #chestUI, #furnUI, #notesUI, #tradeUI, #hud, #resetAsk, .ovl, [role=dialog], .npanel, .pp';
  const CTRL = 'button, [role=button], [role=menuitem], [role=tab], .tile, .btn, .tabs button, .seg button, input[type=range], input[type=checkbox], input[type=radio], select, .nclose, .px';

  function acOk() { try { return typeof AC !== 'undefined' && AC && AC.state === 'running'; } catch (_) { return false; } }
  function vol() {
    try {
      if (!acOk()) return 0;
      const s = (typeof SET !== 'undefined' && SET && SET.sfx != null) ? +SET.sfx : 0.8;
      if (!(s > 0)) return 0;
      try { if (typeof master !== 'undefined' && master && master.gain.value <= 0.0001) return 0; } catch (_) {}
      return Math.max(0, Math.min(1, s)) * 0.45;
    } catch (_) { return 0; }
  }
  function tone(f0, f1, t0, dur, type, peak, dest) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function tickNoise(t0, dur, freq, peak, dest) {
    try {
      if (typeof noiseBuf === 'undefined' || !noiseBuf) return;
      const s = AC.createBufferSource(); s.buffer = noiseBuf;
      const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = 4;
      const g = AC.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(dest);
      s.start(t0, 0.2); s.stop(t0 + dur + 0.02);
    } catch (_) {}
  }
  const gap = {focus: 90, tick: 45, confirm: 120, back: 120, open: 140, error: 180};
  function play(kind, scale) {
    try {
      const v = vol() * (scale == null ? 1 : scale);
      if (!v) return false;
      const now = performance.now(), min = gap[kind] || 80;
      if ((kind === 'focus' || kind === 'tick') && U.last === kind && now - U.lastT < min) return false;
      if (now - U.lastT < 25 && U.last === kind) return false;
      U.last = kind; U.lastT = now; U.n++; U.kind = kind;
      const t = AC.currentTime + 0.001, out = AC.createGain(); out.gain.value = v; out.__dry = 1;
      out.connect(AC.destination);
      if (kind === 'focus') { tone(1640, 1480, t, 0.055, 'triangle', 0.22, out); tickNoise(t, 0.03, 4200, 0.07, out); }
      else if (kind === 'tick') { tone(1320, 1260, t, 0.035, 'sine', 0.16, out); tickNoise(t, 0.02, 3800, 0.05, out); }
      else if (kind === 'open') { tone(660, 880, t, 0.09, 'sine', 0.22, out); tone(990, 1320, t + 0.04, 0.12, 'triangle', 0.16, out); }
      else if (kind === 'confirm') { tone(220, 140, t, 0.09, 'sine', 0.22, out); tone(784, 880, t + 0.012, 0.1, 'sine', 0.28, out); tone(1176, 1568, t + 0.05, 0.14, 'triangle', 0.12, out); }
      else if (kind === 'back') { tone(784, 523, t, 0.11, 'sine', 0.22, out); tone(523, 392, t + 0.05, 0.12, 'triangle', 0.1, out); }
      else if (kind === 'error') { tone(320, 220, t, 0.14, 'triangle', 0.18, out); tone(240, 180, t + 0.04, 0.16, 'sine', 0.1, out); }
      setTimeout(() => { try { out.disconnect(); } catch (_) {} }, 400);
      return true;
    } catch (e) { ERR('play', e); return false; }
  }
  U.play = play;

  function ctrl(el) { try { return el && el.closest && el.closest(CTRL); } catch (_) { return null; } }
  function inMenu(el) {
    try {
      if (!el || !el.closest) return false;
      if (el.closest(SKIP)) return false;
      const m = el.closest(MENU); if (!m) return false;
      if (m.id === 'hud') { try { if (!(menuOpen || paused || (typeof started !== 'undefined' && !started))) return false; } catch (_) { return false; } }
      if (m.classList && m.classList.contains('hidden')) return false;
      return true;
    } catch (_) { return false; }
  }
  function kindOf(el, ev) {
    try {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return 'error';
      const typ = (el.type || '').toLowerCase();
      if (typ === 'range' || typ === 'checkbox' || typ === 'radio') return ev === 'focus' ? 'focus' : 'tick';
      if (el.matches && el.matches('select, [role=slider], [role=switch], .seg button, #modeSeg button, #bobSeg button, #qSeg button, #qSeg2 button, #ostSeg button')) return ev === 'focus' ? 'focus' : 'tick';
      const id = ((el.id || '') + ' ' + (el.getAttribute('data-testid') || '') + ' ' + (el.className || '')).toLowerCase();
      const label = ((el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '')).toLowerCase();
      const blob = id + ' ' + label;
      if (ev === 'focus') return 'focus';
      if (/\b(back|close|cancel|quit|no)\b/.test(blob) || /\bnclose\b|\bpx\b/.test(id)) return 'back';
      if ((el.closest && el.closest('.tabs')) || /\btab-/.test(id) || /notesbtn|setbtn|settings-button|patch-notes/.test(blob)) return 'open';
      if (el.closest && el.closest('.grid, #recipes, #chestGrid, #invHot, #hotbar, .gslot, .fslot, .aslot, .slot, .rec, .rec2')) return ev === 'click' ? null : 'focus';
      return 'confirm';
    } catch (_) { return 'confirm'; }
  }

  let lastFocusEl = null;
  function onEv(ev) {
    try {
      const t = ev.target; if (!t || t.nodeType !== 1) return;
      const el = ctrl(t); if (!el || !inMenu(el)) return;
      if (ev.type === 'pointerover') { if (ev.pointerType === 'touch') return; if (el === lastFocusEl) return; lastFocusEl = el; play('focus'); return; }
      if (ev.type === 'focusin') { if (el === lastFocusEl) return; lastFocusEl = el; play('focus'); return; }
      const k = kindOf(el, ev.type === 'input' ? 'input' : 'click'); if (k) play(k);
    } catch (e) { ERR(ev.type, e); }
  }
  const opts = {capture: true, passive: true};
  WIN.document.addEventListener('pointerover', onEv, opts);
  WIN.document.addEventListener('focusin', onEv, opts);
  WIN.document.addEventListener('click', onEv, opts);
  WIN.document.addEventListener('input', onEv, opts);
  U.onEv = onEv;

  /* Build on the existing sfx('click') sites (that kind had no playSound case) and the quiet
     sfx('pop') ticks used when moving in a menu. Louder inventory pops are unchanged. */
  function wrap() {
    try {
      if (typeof playSound !== 'function' || playSound.__ui1439) return;
      const orig = playSound;
      const w = function (kind, vol, pan, mat) {
        try {
          if (kind === 'click') { play('focus', vol == null ? 1 : Math.max(0.4, vol / 0.15)); return; }
          if (kind === 'pop' && vol != null && vol <= 0.15) { play('focus', Math.max(0.4, vol / 0.12)); return; }
        } catch (e) { ERR('wrap', e); }
        return orig.apply(this, arguments);
      };
      w.__ui1439 = 1; playSound = w; U.wrapped = 1;
    } catch (e) { ERR('wrap', e); }
  }
  wrap();
  try { setTimeout(wrap, 0); } catch (_) {}
})(window);
