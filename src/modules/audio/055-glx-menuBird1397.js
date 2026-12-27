
/* GLX-MENUBIRD1397 (t1397): stop the old nature-day bed (birds included) from
   playing under the 1.2.132 menu theme. C132's interval keeps the original
   tick, so wrapping __c132.tick in MENU1377 did not actually hush it.
   In-world birds1377 and the menu theme are unchanged. The nature-day files
   stay in the game. window.__noMenuBird1397 = 1 restores the previous
   menu-birds behaviour. */
(function menuBird1397(WIN) {
  const U = WIN.__menuBird1397 = {on: 1, stopped: 0, err: null, held: 0};
  const OFF = !!(WIN.__noMenuBird1397 || (typeof location !== 'undefined' && /[?&]nomenubird1397\b/.test(location.search)));
  if (OFF) { U.off = 1; U.on = 0; return; }
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const held = [];

  function onMenu() {
    try {
      if (WIN.__noMenu1377) return false;
      return typeof started !== 'undefined' && !started;
    } catch (_) { return false; }
  }
  function isNature(el) {
    try {
      const s = (el && (el.currentSrc || el.src)) || '';
      return /assets\/music\/nature_day/.test(s) || /assets\/music\/nature_night/.test(s);
    } catch (_) { return false; }
  }
  function remember(el) {
    if (el && isNature(el) && held.indexOf(el) < 0) { held.push(el); U.held = held.length; }
  }
  function hushEl(el) {
    try {
      if (!el || !isNature(el)) return;
      remember(el);
      if (!el.paused) {
        try { el.pause(); } catch (_) {}
        U.stopped++;
        U.last = String(el.currentSrc || el.src || '').split('/').pop();
      }
    } catch (e) { ERR('hush', e); }
  }

  try {
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      try {
        remember(this);
        if (!OFF && onMenu() && isNature(this)) {
          hushEl(this);
          return Promise.resolve();
        }
      } catch (e) { ERR('play', e); }
      return origPlay.apply(this, arguments);
    };
  } catch (e) { ERR('hookPlay', e); }

  try {
    const desc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime');
    if (desc && desc.get) {
      Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
        get() { try { remember(this); } catch (_) {} return desc.get.call(this); },
        set(v) { return desc.set ? desc.set.call(this, v) : v; },
        configurable: true, enumerable: desc.enumerable
      });
    }
  } catch (e) { ERR('hookTime', e); }

  function tick() {
    try {
      if (OFF) return;
      if (!onMenu()) return;
      try { if (WIN.__c132 && typeof __c132.el === 'function') __c132.el(); } catch (_) {}
      for (let i = 0; i < held.length; i++) hushEl(held[i]);
    } catch (e) { ERR('tick', e); }
  }
  setInterval(tick, 200);
  U.tick = tick;
})(window);
