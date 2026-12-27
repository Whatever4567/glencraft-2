
/* GLX-MENUAMB1438 (v1.2.157): no birds, water or wind noise on the main menu; the menu theme plays instead.
   Cause: (1) the v1.2.141 menu-birds fix (glx-menuBird1397) sits in a script tag that is never closed, so it runs into the
   next tag, the page cannot parse it and that fix never ran. The nature bed (birds, burn, wind) from GLX-C132 therefore
   played on the title screen, on top of the GLX-MENU1377 theme. (2) After Save and quit to title (no reload) the outdoor
   ambience (GLX-UKS wind, rain, bird bus), the rain graph and the sandstorm wind kept their last in-world level, because
   their tick returns early while no world is running.
   This block hushes them whenever started is false and lets them go again when a world starts. In-world ambience, birds and
   biome music are not changed. No old code removed. Turn off: window.__noMenuAmb1438 = 1 before load (or ?nomenuamb1438). */
(function menuAmb1438(WIN) {
  const U = WIN.__menuAmb1438 = {on: 1, hushed: 0, err: null, hushes: 0, restores: 0};
  const OFF = !!(WIN.__noMenuAmb1438 || (typeof location !== 'undefined' && /[?&]nomenuamb1438\b/.test(location.search)));
  if (OFF) { U.off = 1; U.on = 0; return; }
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const NAMES = ['__c132', '__uks', '__c216', '__c243'];
  function each(on) {
    for (let i = 0; i < NAMES.length; i++) { try { const o = WIN[NAMES[i]]; if (o && typeof o.menuHush === 'function') o.menuHush(on); } catch (e) { ERR(NAMES[i], e); } }
    try { if (on && typeof rainGain !== 'undefined' && rainGain && typeof AC !== 'undefined' && AC) rainGain.gain.setTargetAtTime(0, AC.currentTime, 0.15); } catch (e) { ERR('rain', e); }
  }
  function tick() {
    try {
      if (typeof started === 'undefined') return;
      if (!started) {
        /* hush on arrival, then again about every 2 s in case something started late (cheap: a handful of gain ramps) */
        const now = performance.now();
        if (!U.hushed || now - (U.last || 0) > 2000) { U.last = now; U.hushed = 1; U.hushes++; each(true); }
      } else if (U.hushed) { U.hushed = 0; U.restores++; each(false); }
    } catch (e) { ERR('tick', e); }
  }
  setInterval(tick, 250);
  U.tick = tick;
})(window);
