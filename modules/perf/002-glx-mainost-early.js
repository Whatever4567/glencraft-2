
/* GLX-MAINOST early flag (v1.2.161). Decides, before any other script, whether the Glencraft main soundtrack owns the launch.
   If it does, GLX-MENU1377 is switched off with its own documented switch (window.__noMenu1377), because song 1 of the main
   soundtrack IS the extended menu theme and keeps playing into the world. Menu code itself is not edited.
   Off: window.__noMainOst = 1 (or ?nomainost). Keep the old menu theme but still use the main soundtrack in-world: window.__noMainOstLaunch = 1. */
(function () { try {
  var off = !!(window.__noMainOst || /[?&]nomainost\b/.test(location.search));
  window.__mainOstOff = off;
  if (off) return;
  var st = null; try { var s = JSON.parse(localStorage.getItem('glen_set') || 'null'); st = s && s.soundtrack; } catch (_) {}
  var mig = null; try { mig = localStorage.getItem('glen_mainost_mig'); } catch (_) {}
  var will = st === 'main' || (!mig && (!st || st === 'calm'));
  window.__mainOstWill = will;
  if (will && !window.__noMainOstLaunch && !/[?&]nomainostlaunch\b/.test(location.search)) window.__noMenu1377 = 1;
} catch (e) {} })();
