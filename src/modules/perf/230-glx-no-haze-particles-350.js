
/* GLX-NO-HAZE-PARTICLES-350 (Animations): removes the haze / mist layers and the lag-causing ambient floating particles.
   Default: haze and ambient particles OFF. Restore them with ?keepHazeParticles=1 or window.__keepHazeParticles = true.
   Telemetry: window.__noHazeParticles350.
   Disables (visible locked off, zero draw calls):
     ha335Motes (glx-highland-atmo-335 sunlit motes, THREE.Points),
     envMotion338Drips (glx-env-motion-338 cave drip glints, THREE.Points),
     glx-leaf1462 ambient falling leaf motes (meshes with material.userData.l1462),
     rain1500-mist valley mist banks (glx-rain1500),
     __rain1440.meshes.mist Highland mist banks, __rain1471.meshes.gmist ground mist, __rain1480.meshes.valley valley mist,
     mossy castle island mist sprites and black castle red mist cloud sprites,
     desert sandstorm blowing-sand haze (THREE.Points, colour 0xd8b878),
     #glenBg .mist menu background mist layers (CSS),
     glx-vis322 distance haze tint (uVis322HazeK held at 0),
     glx-vis326 valley mist term (uNgMistY pushed far below the world so its height factor is 0).
   Keeps sky, sun, moon, stars, clouds, water, rain drops, blocks, castles, mobs, players and effect bursts untouched.
   Cost: no requestAnimationFrame loop, no per-frame traverse, no per-frame allocation. Checks run on scene.add / renderer.render
   at most once per ~700 ms, walking only direct children (depth 3). */
(function glxNoHazeParticles350(W) {
  'use strict';
  if (W.__noHazeParticles350Init) return;
  W.__noHazeParticles350Init = 1;

  function keepWanted() {
    try { if (W.__keepHazeParticles) return true; } catch (_) {}
    try { if (/[?&]keepHazeParticles=1(?:&|$)/i.test(String(W.location && W.location.search || ''))) return true; } catch (_) {}
    return false;
  }

  var U = W.__noHazeParticles350 = {
    ver: '350', on: keepWanted() ? 0 : 1, keep: keepWanted() ? 1 : 0,
    hidden: 0, locked: 0, caughtOnAdd: 0, checks: 0, restored: 0, hazeK: 0, vis326Mist: 0, menuMist: 0,
    hooks: { add: 0, render: 0 }, kinds: {}, list: [], err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).substring(0, 160); }

  var lockedList = [];
  var hazeLocks = [];
  var mistYLocks = [];

  function lockVisible(o, kind) {
    if (!o || o.__nhp350) return;
    try {
      var d = Object.getOwnPropertyDescriptor(o, 'visible');
      if (d && d.configurable === false) { o.visible = false; o.__nhp350 = kind; return; }
      var prev = true;
      try { prev = d && d.get ? !!d.get.call(o) : !!o.visible; } catch (_) {}
      o.__nhp350 = kind;
      o.__nhp350Desc = d || null;
      o.__nhp350Prev = prev;
      Object.defineProperty(o, 'visible', {
        configurable: true, enumerable: true,
        get: function () { return false; },
        set: function (v) { o.__nhp350Prev = !!v; }
      });
      lockedList.push(o);
      U.locked = lockedList.length;
      U.kinds[kind] = (U.kinds[kind] || 0) + 1;
      if (U.list.length < 40) U.list.push((o.name || o.type || 'obj') + ':' + kind);
    } catch (e) { ERR('lock', e); try { o.visible = false; } catch (_) {} }
  }

  function unlockAll() {
    for (var i = 0; i < lockedList.length; i++) {
      var o = lockedList[i];
      try {
        delete o.visible;
        if (o.__nhp350Desc && (o.__nhp350Desc.get || o.__nhp350Desc.set)) Object.defineProperty(o, 'visible', o.__nhp350Desc);
        else o.visible = o.__nhp350Prev !== false;
        o.__nhp350 = 0;
        U.restored++;
      } catch (e) { ERR('unlock', e); }
    }
    lockedList.length = 0;
    U.locked = 0;
    for (var j = 0; j < hazeLocks.length; j++) {
      var u = hazeLocks[j];
      try { delete u.value; u.value = u.__nhp350V || 0; u.__nhp350 = 0; } catch (_) {}
    }
    hazeLocks.length = 0;
    for (var q = 0; q < mistYLocks.length; q++) {
      var mu = mistYLocks[q];
      try { delete mu.value; mu.value = mu.__nhp350mV; mu.__nhp350m = 0; } catch (_) {}
    }
    mistYLocks.length = 0;
    try {
      var st = W.document && W.document.getElementById('glx-no-haze-particles-350-css');
      if (st && st.parentNode) st.parentNode.removeChild(st);
    } catch (_) {}
  }

  function hex(m) { try { return m && m.color && m.color.getHex ? m.color.getHex() : -1; } catch (_) { return -1; } }

  /* returns a kind string when the object is a haze layer or ambient floating particle system */
  function kindOf(o) {
    if (!o) return null;
    var n = o.name || '';
    if (n === 'ha335Motes') return 'highlandMotes';
    if (n === 'envMotion338Drips') return 'caveDrips';
    if (n === 'rain1500-mist') return 'valleyMist1500';
    var m = o.material;
    if (o.isMesh && m && m.userData && m.userData.l1462) return 'leafMotes1462';
    if (o.isPoints && m && m.size === 0.12 && hex(m) === 0xd8b878 && o.userData && o.userData.__dcR === 1e9) return 'sandstormHaze';
    if (o.isSprite && m) {
      var ud = o.userData, s = o.scale;
      if (ud && typeof ud.v === 'number' && m.fog === true && m.opacity === 0.5 && s && s.x >= 12 && s.x <= 26 && s.y >= 4 && s.y <= 9) return 'mossyCastleMist';
      if (ud && typeof ud.sp === 'number' && typeof ud.ph === 'number' && typeof ud.r === 'number' && typeof ud.b === 'number' &&
          o.renderOrder === 4 && m.fog === false && s && s.x >= 60 && s.y < s.x) return 'blackCastleRedMist';
    }
    return null;
  }

  function checkObj(o, depth, fromAdd) {
    if (!o) return;
    var k = kindOf(o);
    if (k && !o.__nhp350) { lockVisible(o, k); if (fromAdd) U.caughtOnAdd++; }
    checkHazeUniform(o);
    if (depth > 0 && o.children && o.children.length) {
      var c = o.children;
      for (var i = 0; i < c.length; i++) checkObj(c[i], depth - 1, fromAdd);
    }
  }

  function lockHazeK(u) {
    if (!u || u.__nhp350) return;
    try {
      u.__nhp350V = +u.value || 0;
      u.__nhp350 = 1;
      Object.defineProperty(u, 'value', { configurable: true, enumerable: true,
        get: function () { return 0; }, set: function (v) { u.__nhp350V = +v || 0; } });
      hazeLocks.push(u);
      U.hazeK = hazeLocks.length;
    } catch (e) { ERR('hazeK', e); }
  }
  function checkHazeUniform(o) {
    try {
      var m = o && o.material; if (!m) return;
      if (Array.isArray(m)) { for (var i = 0; i < m.length; i++) if (m[i] && m[i].uniforms && m[i].uniforms.uVis322HazeK) lockHazeK(m[i].uniforms.uVis322HazeK); }
      else if (m.uniforms && m.uniforms.uVis322HazeK) lockHazeK(m.uniforms.uVis322HazeK);
    } catch (_) {}
  }

  function checkRefs() {
    try { var a = W.__rain1440; if (a && a.meshes && a.meshes.mist && !a.meshes.mist.__nhp350) lockVisible(a.meshes.mist, 'highlandMistBanks1440'); } catch (_) {}
    try { var b = W.__rain1471; if (b && b.meshes && b.meshes.gmist && !b.meshes.gmist.__nhp350) lockVisible(b.meshes.gmist, 'groundMist1471'); } catch (_) {}
    try { var c = W.__rain1480; if (c && c.meshes && c.meshes.valley && !c.meshes.valley.__nhp350) lockVisible(c.meshes.valley, 'valleyMist1480'); } catch (_) {}
    try { var t = W.__TA; if (t && t.mat && t.mat.uniforms && t.mat.uniforms.uVis322HazeK) lockHazeK(t.mat.uniforms.uVis322HazeK); } catch (_) {}
    try { var v = W.__glxVis326; if (v && v.u && v.u.uNgMistY) lockMistY(v.u.uNgMistY); } catch (_) {}
    try { var t2 = W.__TA; if (t2 && t2.mat && t2.mat.uniforms && t2.mat.uniforms.uNgMistY) lockMistY(t2.mat.uniforms.uNgMistY); } catch (_) {}
  }

  function lockMistY(u) {
    if (!u || u.__nhp350m) return;
    try {
      u.__nhp350mV = +u.value || 0;
      u.__nhp350m = 1;
      Object.defineProperty(u, 'value', { configurable: true, enumerable: true,
        get: function () { return -100000; }, set: function (v) { u.__nhp350mV = +v || 0; } });
      mistYLocks.push(u);
      U.vis326Mist = mistYLocks.length;
    } catch (e) { ERR('mistY', e); }
  }

  function menuMistCss() {
    try {
      var D = W.document; if (!D || !D.head && !D.documentElement) return;
      if (D.getElementById('glx-no-haze-particles-350-css')) return;
      var st = D.createElement('style');
      st.id = 'glx-no-haze-particles-350-css';
      st.textContent = '#glenBg .mist{display:none!important;animation:none!important;}';
      (D.head || D.documentElement).appendChild(st);
      U.menuMist = 1;
    } catch (e) { ERR('css', e); }
  }

  var active = !keepWanted();
  var lastCheck = 0;
  function check(force) {
    try {
      var want = !keepWanted();
      if (want !== active) {
        active = want;
        U.keep = want ? 0 : 1; U.on = want ? 1 : 0;
        if (!want) { unlockAll(); return; }
      }
      if (!active) return;
      var now = Date.now();
      if (!force && now - lastCheck < 700) return;
      lastCheck = now;
      U.checks++;
      menuMistCss();
      checkRefs();
      var sc = null;
      try { if (typeof scene !== 'undefined' && scene) sc = scene; } catch (_) {}
      if (!sc && W.scene) sc = W.scene;
      if (sc) checkObj(sc, 3, false);
      U.hidden = lockedList.length;
    } catch (e) { ERR('check', e); }
  }

  /* hook Object3D.prototype.add so lazily created haze / particle objects are caught the moment they enter the scene */
  function hookAdd() {
    try {
      var T = W.THREE || (typeof THREE !== 'undefined' ? THREE : null);
      if (!T || !T.Object3D || !T.Object3D.prototype || U.hooks.add) return !!U.hooks.add;
      var P0 = T.Object3D.prototype, orig = P0.add;
      if (typeof orig !== 'function') return false;
      if (orig.__nhp350) { U.hooks.add = 1; return true; }
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        if (active) {
          try { for (var i = 0; i < arguments.length; i++) checkObj(arguments[i], 3, true); } catch (e) { ERR('add', e); }
        }
        return r;
      };
      wrapped.__nhp350 = 1;
      P0.add = wrapped;
      U.hooks.add = 1;
      return true;
    } catch (e) { ERR('hookAdd', e); return false; }
  }

  /* light renderer.render hook: throttled re-check (catches refs exposed after build and late keep-switch flips) */
  function hookRender() {
    try {
      var rd = null;
      try { if (typeof renderer !== 'undefined' && renderer) rd = renderer; } catch (_) {}
      if (!rd && W.renderer) rd = W.renderer;
      if (!rd || typeof rd.render !== 'function' || U.hooks.render) return !!U.hooks.render;
      var orig = rd.render, _nhT = 0;
      rd.render = function () { var _n = performance.now(); if (_n - _nhT > 2000) { _nhT = _n; check(false); } return orig.apply(this, arguments); };
      U.hooks.render = 1;
      return true;
    } catch (e) { ERR('hookRender', e); return false; }
  }

  var tries = 0;
  function boot() {
    tries++;
    var a = hookAdd(), r = hookRender();
    check(true);
    if ((!a || !r) && tries < 60) W.setTimeout(boot, 500);
  }
  /* slow fallback timer (every 4 s) in case nothing renders, e.g. menus */
  W.setInterval(function () { check(true); }, 4000);
  if (W.document && W.document.readyState === 'loading') W.document.addEventListener('DOMContentLoaded', boot); else boot();
  U.check = check;
})(typeof window !== 'undefined' ? window : this);
