
/* ===================== GLX-VIS338 (Visualz): 1P movement 60fps hardening + Sonic Screwdriver freeze ring & glow.
   1) glx-fpvis runs syncLights on every first-person viewmodel pass (every frame while you move in 1P). It wrote three
      debug strings with toFixed() each pass (V.torch / V.day / V.wet) -> small per-frame garbage. While the game runs,
      those three debug fields are re-defined as plain numbers (same values, rounded the same way, no strings).
   2) Sonic Screwdriver freeze effect: pooled rings (shared torus geometry + shared additive materials, built once),
      up to 16 frozen mobs at once, hidden pool = 0 draw calls. A pooled additive halo shell gives the cyan/emerald glow
      without touching any mob material (so nothing stale is ever left behind, and Animations' own mob handling is untouched).
      Freeze detection (no Sonic Screwdriver exists on b4cd177 yet, so every likely name is read):
      mob.sonicFrozen / mob.sonicFreeze / mob.frozenBySonic / mob.screwdriverFrozen (truthy),
      mob.sonicFrozenUntil / mob.frozenUntil / mob.freezeUntil (ms timestamp, performance.now or Date.now scale),
      mob.sonicFreezeT / mob.freezeTimer (seconds left), window.__sonicFrozen (array / Set / Map of mobs or mob groups),
      or window.__glxVis338.freeze(mob, seconds).
   Sonic 1.2.338 sync: also reads window.__sonic338.isFrozen(mob) (Modelz sonic-338), mob.__sonicFrozen and the root's
      userData.__sonicFrozen / userData.sonicFrozen (Animations sonic-ani-338), and scans Skulpter's
      window.__scottishWildlife335.active (wildlife + flying birds, records use .group) so zapped birds mid-air get the ring.
      Listens for 'glx:sonic-zap' and rescans at once (no 4-frame idle wait).
   Cost when no mob is frozen: one cheap flag scan of the mob list every 4th frame; the pool is not built until the first freeze.
   Off switch: ?noVis338=1, window.__noVis338 = true, localStorage.glen_vis338 = 'off'. Zero block textures touched. */
(function glxVis338(WIN) {
  'use strict';
  var U = WIN.__glxVis338 = { ver: 'GLX-VIS338', on: 0, off: 0, fpFixed: 0, active: 0, zaps: 0,
    poolBuilt: 0, frames: 0, scans: 0, hooked: 0, err: null, frozen: [] };
  var ERR = function (w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.message || e)) || e).slice(0, 160); };
  var off = !!WIN.__noVis338;
  try { if (/[?&]noVis338=1\b/.test(location.search)) off = true; } catch (_) {}
  try { if (localStorage.getItem('glen_vis338') === 'off') off = true; } catch (_) {}
  if (off) { U.off = 1; return; }
  U.on = 1;
  var isOff = function () { return !!WIN.__noVis338; };

  /* ---------- 1) glx-fpvis debug strings -> plain numbers ---------- */
  function fixFpVis() {
    try {
      var V = WIN.__fpVis;
      if (!V || U.fpFixed || !V.hooked) return;
      var names = ['torch', 'day', 'wet'];
      for (var i = 0; i < names.length; i++) {
        var k = names[i], d = Object.getOwnPropertyDescriptor(V, k);
        if (d && !d.configurable) continue;
        (function (key, init) {
          var v = typeof init === 'number' ? init : 0;
          Object.defineProperty(V, key, { configurable: true, enumerable: true,
            get: function () { return v; },
            set: function (x) { v = typeof x === 'number' ? Math.round(x * 100) / 100 : +x || 0; } });
        })(k, V[k]);
      }
      U.fpFixed = 1;
    } catch (e) { ERR('fpvis', e); }
  }

  /* ---------- 3) Sonic freeze ring + glow ---------- */
  var POOL = 16, slots = [], ringGeoA = null, ringGeoB = null, haloGeo = null;
  var matCyan = null, matEmerald = null, matHalo = null, root = null, manual = [];
  var box = null;

  function buildPool() {
    if (root || typeof THREE === 'undefined' || typeof scene === 'undefined' || !scene) return;
    ringGeoA = new THREE.TorusGeometry(1, 0.045, 6, 40);
    ringGeoB = new THREE.TorusGeometry(1, 0.022, 5, 36);
    haloGeo = new THREE.SphereGeometry(1, 14, 10);
    var mk = function (hex, op) {
      return new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false,
        blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
    };
    matCyan = mk(0x3fd8ff, 0.9);
    matEmerald = mk(0x3dffb0, 0.75);
    matHalo = new THREE.MeshBasicMaterial({ color: 0x49e6ff, transparent: true, opacity: 0.16, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false, toneMapped: false });
    root = new THREE.Group();
    root.name = 'glx_vis338_sonic_pool';
    root.userData.__dcR = 1e9;
    for (var i = 0; i < POOL; i++) {
      var g = new THREE.Group();
      var a = new THREE.Mesh(ringGeoA, matCyan);     // main ring, flat around the torso
      a.rotation.x = Math.PI / 2;
      var b = new THREE.Mesh(ringGeoB, matEmerald);  // thin counter-rotating ring, tilted
      var c = new THREE.Mesh(ringGeoB, matCyan);     // vertical pulse ring
      var h = new THREE.Mesh(haloGeo, matHalo);      // soft glow shell
      b.rotation.x = Math.PI / 2 + 0.42;
      c.rotation.y = 0;
      a.frustumCulled = b.frustumCulled = c.frustumCulled = h.frustumCulled = true;
      a.userData.__dcR = b.userData.__dcR = c.userData.__dcR = h.userData.__dcR = 1e9;
      g.add(a); g.add(b); g.add(c); g.add(h);
      g.visible = false;
      root.add(g);
      slots.push({ g: g, a: a, b: b, c: c, h: h, mob: null, t0: 0, end: 0, fade: 0, r: 0.6, hh: 1.2 });
    }
    scene.add(root);
    U.poolBuilt = 1;
  }

  function nowMs() { return performance.now(); }
  function untilLeft(v) {
    if (typeof v !== 'number' || !isFinite(v) || v <= 0) return 0;
    // performance.now scale or Date.now scale
    var n = v > 1e11 ? Date.now() : nowMs();
    return (v - n) / 1000;
  }
  function listed(m) {
    var L = WIN.__sonicFrozen;
    if (!L) return false;
    try {
      if (typeof L.has === 'function') return L.has(m) || (m.g && L.has(m.g));
      if (typeof L.indexOf === 'function') return L.indexOf(m) >= 0 || (m.g && L.indexOf(m.g) >= 0);
      if (typeof L.get === 'function') return L.get(m) != null || (m.g && L.get(m.g) != null);
    } catch (_) {}
    return false;
  }
  // root Object3D of a mob (m.g) or a Skulpter wildlife record (rec.group)
  function rootOf(m) { return m ? (m.g || m.group || null) : null; }
  function apiFrozen(m) {
    var S = WIN.__sonic338;
    if (!S || typeof S.isFrozen !== 'function') return false;
    try { if (S.isFrozen(m)) return true; var r = rootOf(m); if (r && r !== m && S.isFrozen(r)) return true; } catch (_) {}
    return false;
  }
  function wildList() {
    try {
      var sw = WIN.__scottishWildlife335;
      if (sw && Array.isArray(sw.active)) return sw.active;
      if (Array.isArray(WIN.__wildlife)) return WIN.__wildlife;
      if (Array.isArray(WIN.birds)) return WIN.birds;
    } catch (_) {}
    return null;
  }
  // returns seconds left (>0 frozen), -1 frozen with unknown end, 0 not frozen
  function frozenLeft(m) {
    if (!m || !rootOf(m)) return 0;
    for (var i = 0; i < manual.length; i++) if (manual[i].m === m) { var l = (manual[i].end - nowMs()) / 1000; if (l > 0) return l; }
    var t;
    t = untilLeft(m.sonicFrozenUntil); if (t > 0) return t;
    t = Math.max(untilLeft(m.frozenUntil), untilLeft(m.freezeUntil)); if (t > 0 && (m.sonic || m.sonicFrozen || m.bySonic || listed(m))) return t;
    if (typeof m.sonicFreezeT === 'number' && m.sonicFreezeT > 0) return m.sonicFreezeT;
    if (typeof m.freezeTimer === 'number' && m.freezeTimer > 0 && (m.sonic || m.sonicFrozen || listed(m))) return m.freezeTimer;
    if (m.sonicFrozen || m.__sonicFrozen || m.sonicFreeze || m.frozenBySonic || m.screwdriverFrozen || listed(m)) return -1;
    var rr = rootOf(m), ud = rr && rr.userData;
    if (ud && (ud.__sonicFrozen || ud.sonicFrozen)) return -1;
    if (apiFrozen(m)) return -1;
    return 0;
  }
  U.freeze = function (m, secs) {
    if (!m) return false;
    if (m.g === undefined && m.isObject3D) { try { for (var i = 0; i < mobs.length; i++) if (mobs[i].g === m) { m = mobs[i]; break; } } catch (_) {} }
    if (!rootOf(m) && m.isObject3D) { try { var WL = wildList(); if (WL) for (var j = 0; j < WL.length; j++) if (WL[j] && WL[j].group === m) { m = WL[j]; break; } } catch (_) {} }
    manual.push({ m: m, end: nowMs() + 1000 * (typeof secs === 'number' && secs > 0 ? secs : 5) });
    if (manual.length > 32) manual.shift();
    return true;
  };
  U.thaw = function (m) { for (var i = manual.length - 1; i >= 0; i--) if (manual[i].m === m) manual.splice(i, 1); };

  function sizeOf(m, s) {
    var r = typeof m.hitR === 'number' && m.hitR > 0 ? m.hitR : 0.6;
    var hy = typeof m.hitY === 'number' && m.hitY > 0 ? m.hitY : 0.9;
    s.r = Math.max(0.35, Math.min(3.5, r * 1.35));
    s.hh = Math.max(0.5, Math.min(6, hy * 2.0));
  }
  function slotOf(m) { for (var i = 0; i < slots.length; i++) if (slots[i].mob === m) return slots[i]; return null; }
  function freeSlot() { for (var i = 0; i < slots.length; i++) if (!slots[i].mob) return slots[i]; return null; }

  function inWild(m) { var W = wildList(); return !!W && W.indexOf(m) >= 0; }
  function attachIf(m, t) {
    var r = rootOf(m);
    if (!m || !r || m.dead || (typeof m.hp === 'number' && m.hp <= 0) || r.parent === null) return;
    var left = frozenLeft(m);
    if (left === 0) return;
    var s = slotOf(m);
    if (!s) { s = freeSlot(); if (!s) return; s.mob = m; s.t0 = t; s.fade = 0; sizeOf(m, s); s.g.visible = true; U.zaps++; }
    s.left = left; s.end = left > 0 ? t + left : 0; s.seen = 1;
  }
  var scanTick = 0, lastT = 0, wake = 0;
  function step() {
    if (isOff()) { hideAll(); return; }
    if (!root) {
      var anyF = manual.length > 0 || !!WIN.__sonicFrozen, L0 = null, W0 = wildList();
      try { L0 = typeof mobs !== 'undefined' ? mobs : null; } catch (_) {}
      if (!anyF && wake) anyF = true;                   // a glx:sonic-zap just fired: look now
      if (!anyF && (L0 || W0)) {
        if ((scanTick++ & 3) !== 0) return;
        if (L0) for (var z = 0; z < L0.length; z++) if (frozenLeft(L0[z]) !== 0) { anyF = true; break; }
        if (!anyF && W0) for (var zw = 0; zw < W0.length; zw++) if (frozenLeft(W0[zw]) !== 0) { anyF = true; break; }
      }
      if (!anyF) return;
      buildPool();
      if (!root) return;
    }
    var t = nowMs() / 1000;
    var dt = lastT ? Math.min(0.1, t - lastT) : 0.016; lastT = t;
    var pausedNow = false;
    try { pausedNow = (typeof paused !== 'undefined' && paused) || (typeof menuOpen !== 'undefined' && menuOpen) || document.hidden; } catch (_) {}
    var list = null;
    try { list = typeof mobs !== 'undefined' ? mobs : null; } catch (_) {}
    var any = false;
    for (var q = 0; q < slots.length; q++) if (slots[q].mob) { any = true; break; }
    if (!any && !wake && (scanTick++ & 3) !== 0) return; // idle: scan every 4th frame only (unless a zap just fired)
    wake = 0;
    if (!any && manual.length === 0 && !WIN.__sonicFrozen) {
      // still need to check mob flags, cheap loop below
    }
    U.frames++;
    if (list && !pausedNow) {
      U.scans++;
      for (var i = 0; i < list.length; i++) {
        attachIf(list[i], t);
      }
      var WL2 = wildList();
      if (WL2 && WL2 !== list) for (var iw = 0; iw < WL2.length; iw++) attachIf(WL2[iw], t);
    }
    var active = 0;
    for (var k = 0; k < slots.length; k++) {
      var sl = slots[k];
      if (!sl.mob) continue;
      var mob = sl.mob, mroot = rootOf(mob), gone = !mroot || mroot.parent === null || mob.dead || (typeof mob.hp === 'number' && mob.hp <= 0);
      var still = !gone && frozenLeft(mob) !== 0;
      if (list && list.indexOf(mob) < 0 && !inWild(mob)) still = false;
      if (!still) sl.fade += dt / 0.45; else sl.fade = 0;
      if (sl.fade >= 1) { sl.mob = null; sl.g.visible = false; continue; }
      active++;
      if (pausedNow) continue;                          // hold pose while paused / menus
      var p = mroot.position;
      var age = t - sl.t0;
      var pop = age < 0.28 ? 0.35 + 0.65 * (1 - (1 - age / 0.28) * (1 - age / 0.28)) + 0.18 * Math.sin(age / 0.28 * Math.PI) : 1;
      var fadeK = 1 - sl.fade;
      var left2 = still ? frozenLeft(mob) : 0;
      var warn = (left2 > 0 && left2 < 1.6) ? 1 : 0;    // gentle fast pulse before thaw
      var pulse = 1 + 0.05 * Math.sin(t * 5.0) + (warn ? 0.09 * Math.sin(t * 16.0) : 0);
      var R = sl.r * pop * pulse * (1 + 0.25 * sl.fade);
      sl.g.position.set(p.x, p.y, p.z);
      var ty = sl.hh * 0.5;
      sl.a.position.y = ty + 0.06 * Math.sin(t * 2.2);
      sl.a.rotation.z = t * 1.6;
      sl.a.scale.set(R, R, R);
      sl.b.position.y = ty;
      sl.b.rotation.z = -t * 2.4;
      sl.b.scale.set(R * 1.12, R * 1.12, R * 1.12);
      var rise = (t * 0.7) % 1;
      sl.c.position.y = sl.hh * (0.08 + 0.84 * rise);
      sl.c.rotation.z = t * 0.9;
      var cr = R * (0.75 + 0.25 * Math.sin(rise * Math.PI));
      sl.c.scale.set(cr, cr, cr);
      sl.h.position.y = ty;
      sl.h.scale.set(sl.r * 1.25 * pop, sl.hh * 0.62 * pop, sl.r * 1.25 * pop);
      var vis = fadeK > 0.02;
      sl.a.visible = sl.b.visible = sl.h.visible = vis;
      sl.c.visible = vis && still;
    }
    U.active = active;
  }
  function hideAll() { for (var i = 0; i < slots.length; i++) { slots[i].g.visible = false; slots[i].mob = null; } U.active = 0; }

  // glx:sonic-zap (Modelz sonic-338): wake the scan at once; attach/pop the ring on a named mob if detail carries one
  function onZap(e) {
    try {
      if (isOff()) return;
      wake = 1; U.zapEvents = (U.zapEvents || 0) + 1;
      var d = e && e.detail;
      if (!d || typeof d !== 'object') return;
      var m = d.mob || d.target || d.entity || d.ref || null;
      if (!m || typeof m !== 'object') return;
      var un = d.frozen === false || d.action === 'unfreeze' || d.action === 'thaw';
      if (un) { U.thaw(m); return; }
      if (d.frozen === true || d.action === 'freeze') {
        if (frozenLeft(m) === 0 && rootOf(m)) U.freeze(m);
      }
      // action 'toggle' or no action: the freeze state is read from Modelz/Animations flags on the next frame
    } catch (err) { ERR('zap', err); }
  }
  try { WIN.addEventListener('glx:sonic-zap', onZap); U.zapListener = 1; } catch (e) { ERR('listen', e); }

  function hook() {
    try {
      if (U.hooked || typeof renderer === 'undefined' || !renderer || !renderer.render || renderer.render.__v338) return;
      var prev = renderer.render;
      var w = function (sc, cam) {
        try {
          var main = typeof scene !== 'undefined' && sc === scene;
          var startedOk = typeof started !== 'undefined' && started;
          if (main && startedOk) step();
        } catch (e) { ERR('step', e); }
        return prev.apply(this, arguments);
      };
      for (var k in prev) try { w[k] = prev[k]; } catch (_) {}
      w.__v338 = 1;
      renderer.render = w;
      U.hooked = 1;
    } catch (e) { ERR('hook', e); }
  }
  var n = 0;
  var iv = setInterval(function () {
    n++;
    fixFpVis(); hook();
    if (isOff()) { hideAll(); }
    if (n > 150) clearInterval(iv);
  }, 500);
  fixFpVis(); hook();
})(typeof window !== 'undefined' ? window : this);
