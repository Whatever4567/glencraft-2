
/* GLX-DALEK-TOGGLE-361 (v1.2.361): Settings > Graphics > "Disable Dalek ship" (On / Off), placed right under "Disable mobs".
   On = the Dread Saucer near spawn, the night Dread Saucer, VoidClad battle drones, their beams, bolts, alerts and audio are removed
   and stay away. Off = they come back on their normal cycle, no reload needed.
   Saved in localStorage key glen_disable_dalek_ship ('1' = disabled), kept across reloads and new worlds.
   URL: ?noDalekShip=1 forces the ship off for that visit. Off-switch for this whole feature: ?noDalekToggle361=1 or window.__noDalekToggle361 = 1. */
(function glxDalekToggle361(WIN) {
  'use strict';
  if (!WIN || WIN.__dalekToggle361) return;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  try { if (WIN.__noDalekToggle361 || /[?&]noDalekToggle361=1/.test(qs)) return; } catch (_) {}

  var KEY = 'glen_disable_dalek_ship';
  var urlForce = false;
  try { urlForce = /[?&]noDalekShip=(1|true)/i.test(qs); } catch (_) {}
  var saved = false;
  try { saved = !!(WIN.localStorage && WIN.localStorage.getItem(KEY) === '1'); } catch (_) {}

  var U = WIN.__dalekToggle361 = {
    v: 361, on: 1, saved: saved, urlForce: urlForce, err: null,
    cleared: 0, blockedSpawns: 0, blockedToasts: 0, spawnHidden: 0
  };
  function isDisabled() { return !!(U.saved || U.urlForce); }
  function syncFlag() { WIN.__dalekShipDisabled = isDisabled(); }
  syncFlag();
  function ERR(tag, e) { if (!U.err) U.err = tag + ': ' + String((e && e.message) || e).slice(0, 160); }

  /* ---------- alerts: swallow Dread Saucer / VoidClad toasts while disabled ---------- */
  var ALERT = /dread saucer|voidclad/i;
  function wrapToast() {
    try {
      var t = WIN.toast;
      if (typeof t !== 'function' || t.__dalek361) return typeof t === 'function';
      var w = function (msg) {
        try { if (isDisabled() && ALERT.test(String(msg || ''))) { U.blockedToasts++; return; } } catch (_) {}
        return t.apply(this, arguments);
      };
      w.__dalek361 = true;
      WIN.toast = w;
      return true;
    } catch (e) { ERR('toast', e); return false; }
  }
  function clearAlertToast() {
    try {
      var el = WIN.document && WIN.document.getElementById('toast');
      if (el && el.classList && el.classList.contains('on') && ALERT.test(String(el.textContent || ''))) el.classList.remove('on');
    } catch (_) {}
  }

  /* ---------- audio ---------- */
  function stopAudio() {
    try { var a = WIN.__nightUfoAudio; if (a && typeof a.stopAll === 'function') a.stopAll(); } catch (_) {}
  }

  /* ---------- night Dread Saucer + VoidClad drones ---------- */
  function nightActive() {
    try { var n = WIN.__nightUfo; return !!(n && typeof n.isActive === 'function' && n.isActive()); } catch (_) { return false; }
  }
  function clearNight() {
    try {
      var n = WIN.__nightUfo;
      if (n && typeof n.despawnAll === 'function' && nightActive()) { n.despawnAll('dalekShipDisabled'); U.cleared++; }
    } catch (e) { ERR('clearNight', e); }
    stopAudio();
  }
  function wrapNight() {
    var n = WIN.__nightUfo;
    if (!n || n.__dalek361) return !!n;
    try {
      if (typeof n.tickFrame === 'function') {
        var ot = n.tickFrame;
        n.tickFrame = function (sc, cam, nowMs) {
          if (isDisabled()) {
            // keep the scene/camera references fresh without stepping the battle
            try { if (sc && sc.isScene) n.__dalek361Scene = sc; } catch (_) {}
            if (nightActive()) clearNight();
            return;
          }
          return ot.apply(this, arguments);
        };
      }
      if (typeof n.stepForTest === 'function') {
        var os = n.stepForTest;
        n.stepForTest = function () { if (isDisabled()) { if (nightActive()) clearNight(); return; } return os.apply(this, arguments); };
      }
      if (typeof n.spawnNow === 'function') {
        var ou = n.spawnNow;
        n.spawnNow = function () { if (isDisabled()) { U.blockedSpawns++; return false; } return ou.apply(this, arguments); };
      }
      if (typeof n.spawnDrone === 'function') {
        var od = n.spawnDrone;
        n.spawnDrone = function () { if (isDisabled()) { U.blockedSpawns++; return null; } return od.apply(this, arguments); };
      }
      n.__dalek361 = true;
    } catch (e) { ERR('wrapNight', e); }
    return true;
  }

  /* ---------- Dread Saucer hovering near spawn (display saucer) ---------- */
  function spawnGroup() {
    try {
      var s = WIN.__spawnSaucer357;
      if (s && s.group) return s.group;
      if (typeof scene !== 'undefined' && scene && typeof scene.getObjectByName === 'function') return scene.getObjectByName('glx_spawn_saucer357') || null;
    } catch (_) {}
    return null;
  }
  function hideSpawn() {
    var g = spawnGroup();
    if (g && g.visible) { g.visible = false; g.__hiddenByDalek361 = true; U.spawnHidden++; }
  }
  function restoreSpawn() {
    var g = spawnGroup();
    if (g && g.__hiddenByDalek361) { g.__hiddenByDalek361 = false; g.visible = true; }
  }
  function wrapSpawnSaucer() {
    var s = WIN.__spawnSaucer357;
    if (!s || s.__dalek361) return !!s;
    try {
      var cur = s.tickFrame;
      var mk = function (orig) {
        var w = function () {
          if (isDisabled()) { hideSpawn(); return; }
          if (typeof orig === 'function') return orig.apply(this, arguments);
        };
        w.__dalek361 = true;
        return w;
      };
      var wrapped = typeof cur === 'function' ? mk(cur) : undefined;
      Object.defineProperty(s, 'tickFrame', {
        configurable: true,
        enumerable: true,
        get: function () { return wrapped; },
        set: function (fn) { wrapped = (typeof fn === 'function' && !fn.__dalek361) ? mk(fn) : fn; }
      });
      s.__dalek361 = true;
    } catch (e) { ERR('wrapSpawn', e); }
    return true;
  }

  /* ---------- stray scene objects (safety net, runs only on change and every 2 s while disabled) ---------- */
  function sweepScene() {
    if (!isDisabled()) return;
    try {
      if (typeof scene === 'undefined' || !scene || !scene.children) return;
      var ch = scene.children;
      for (var i = 0; i < ch.length; i++) {
        var o = ch[i]; if (!o || !o.name) continue;
        if (o.name === 'glx_spawn_saucer357') { if (o.visible) { o.visible = false; o.__hiddenByDalek361 = true; U.spawnHidden++; } }
        else if ((o.name === 'glx_night_ufo' || o.name === 'glx_voidclad_drone' || o.name.indexOf('glx_drone_bolt_') === 0) && o.visible) {
          if (nightActive()) clearNight(); else o.visible = false;
        }
      }
    } catch (e) { ERR('sweep', e); }
  }

  function applyNow() {
    syncFlag();
    wrapToast(); wrapNight(); wrapSpawnSaucer();
    if (isDisabled()) { clearNight(); hideSpawn(); sweepScene(); clearAlertToast(); }
    else restoreSpawn();
    syncUI();
  }

  /* ---------- Settings row ---------- */
  var row = null;
  function syncUI() {
    if (!row) return;
    var dis = isDisabled();
    var bs = row.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', (Number(bs[i].getAttribute('data-v')) === 1) === dis);
  }
  U.setDisabled = function (v) {
    U.saved = !!v;
    try { if (WIN.localStorage) WIN.localStorage.setItem(KEY, U.saved ? '1' : '0'); } catch (e) { ERR('save', e); }
    applyNow();
    return isDisabled();
  };
  U.isDisabled = isDisabled;
  function home() {
    var vp = WIN.__c163 && WIN.__c163.panes && WIN.__c163.panes.video;
    var mob = WIN.document.getElementById('mobSeg');
    var mr = mob && mob.closest ? mob.closest('.set') : null;
    if (mr && mr.parentNode) { if (mr.nextSibling !== row) mr.after(row); return true; }
    if (vp) { if (row.parentNode !== vp) vp.appendChild(row); return true; }
    return false;
  }
  function buildUI() {
    if (row && row.parentNode) { home(); return true; }
    var mob = WIN.document.getElementById('mobSeg');
    var vp = WIN.__c163 && WIN.__c163.panes && WIN.__c163.panes.video;
    if (!mob && !vp) return false;
    if (!row) {
      row = WIN.document.createElement('div');
      row.className = 'set inline';
      row.id = 'dalekShipRow361';
      row.setAttribute('data-testid', 'settings-dalek-ship-row');
      row.style.touchAction = 'manipulation';
      row.innerHTML = '<span>Disable Dalek ship</span><div class="seg" id="dalekShipSeg361"><button type="button" data-v="1" data-testid="settings-dalekShipSeg-1">On</button><button type="button" data-v="0" data-testid="settings-dalekShipSeg-0">Off</button></div>';
      var bs = row.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) {
        bs[i].style.touchAction = 'manipulation';
        bs[i].addEventListener('click', function (ev) {
          try { ev.preventDefault(); } catch (_) {}
          U.setDisabled(Number(this.getAttribute('data-v')) === 1);
        });
      }
    }
    var ok = home();
    syncUI();
    return ok;
  }
  U.buildUI = buildUI;

  var tries = 0;
  var boot = WIN.setInterval(function () {
    try {
      wrapToast(); wrapNight(); wrapSpawnSaucer();
      var ui = buildUI();
      if (isDisabled()) { if (nightActive()) clearNight(); hideSpawn(); }
      if ((ui && ++tries > 40) || tries > 600) WIN.clearInterval(boot);
      tries++;
    } catch (e) { ERR('boot', e); }
  }, 500);
  WIN.setInterval(function () { try { if (isDisabled()) sweepScene(); } catch (_) {} }, 2000);
  try { applyNow(); } catch (e) { ERR('apply', e); }
})(typeof window !== 'undefined' ? window : this);
