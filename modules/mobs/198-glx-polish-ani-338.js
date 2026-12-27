
/* GLX-POLISH-ANI-338 (Animations): Combat, Tool Swing & Mob Idle Polish.
   1) Weighty, snappy first-person tool swings (pickaxe / axe / sword / shovel) driven ONLY on
      vm333_armR through onBeforeRender / onAfterRender. vm333_gripR is never touched, so every
      held tool stays locked inside the closed fist.
   2) Natural idle micro-motion on Skulpter's Scottish wildlife rigs and base-game animals
      (ear flicks, perched bird wing ruffles, idle head-cock / sniff tilt, mammoth trunk sway,
      deer / elk alert antler perk), layered as small additive offsets within 28 blocks.
   Off-switch: ?noPolishAni338=1 or window.__noPolishAni338 = true.
   Telemetry: window.__polishAni338.
   Zero new THREE objects, zero per-frame allocations, zero eval, zero per-frame scene.traverse. */
(function glxPolishAni338(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noPolishAni338=1') >= 0;
  if (offQ) W.__noPolishAni338 = true;
  function isOff() { return offQ || !!W.__noPolishAni338; }

  var U = W.__polishAni338 = {
    ver: '1.2.338', on: isOff() ? 0 : 1, off: isOff() ? 1 : 0,
    ticks: 0, fpHooked: 0, toolCat: 0, swings: 0, swingPhase: 0,
    wildlifeHooked: 0, mobsHooked: 0, microApplied: 0, culled: 0, err: null
  };
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function halted() {
    return (typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started);
  }
  function nowSec() { return ((W.performance && W.performance.now) ? W.performance.now() : Date.now()) * 0.001; }

  /* ======================= 1. First-person tool swing polish ======================= */
  var armR = null, gripR = null;
  var lastChild = null, lastSel = -999, toolCat = 0;
  var lastSwingT = 0, swingStart = -1, swingLen = 0.32;

  function catFromText(s) {
    if (!s) return 0;
    s = String(s).toLowerCase();
    if (s.indexOf('pick') >= 0) return 1;
    if (s.indexOf('axe') >= 0 && s.indexOf('pickaxe') < 0) return 2;
    if (s.indexOf('sword') >= 0 || s.indexOf('claymore') >= 0 || s.indexOf('blade') >= 0) return 3;
    if (s.indexOf('shovel') >= 0 || s.indexOf('spade') >= 0) return 4;
    return 0;
  }
  function catFromId(id) {
    if (!id) return 0;
    try { var v = W.__fpVm333; if (v && v.lastId === id && v.lastKind) { var c = catFromText(v.lastKind); if (c) return c; if (v.lastKind !== 'other') return 0; } } catch (_) {}
    if (id === 40 || id === 41 || id === 92 || id === 96 || id === 124 || id === 264) return 1;
    if (id === 44 || id === 45 || id === 93 || id === 97 || id === 125) return 2;
    if (id === 42 || id === 43 || id === 94 || id === 98 || id === 126 || id === 217) return 3;
    if (id === 46 || id === 47 || id === 95 || id === 99 || id === 127) return 4;
    try { if (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) return catFromText(NAMES[id]); } catch (_) {}
    return 0;
  }
  /* Only runs string checks when the held item actually changed. */
  function refreshToolCat() {
    var ch = (gripR && gripR.children && gripR.children.length) ? gripR.children[0] : null;
    var sid = -1;
    try { if (typeof selId !== 'undefined') sid = +selId || 0; } catch (_) {}
    if (ch === lastChild && sid === lastSel) return;
    lastChild = ch; lastSel = sid;
    var c = 0;
    if (ch) {
      c = catFromText(ch.name);
      if (!c && ch.userData) c = catFromText(ch.userData.kind || ch.userData.tool || '');
      if (!c && ch.children) {
        for (var i = 0; i < ch.children.length && !c; i++) if (ch.children[i]) c = catFromText(ch.children[i].name);
      }
    }
    if (!c) c = catFromId(sid);
    toolCat = c;
    U.toolCat = c;
  }

  /* 3-phase envelopes: anticipation (wind-up) -> snap strike -> impact stop & settle. */
  var E_WIND = 0, E_STRIKE = 0, E_SETTLE = 0, E_IMPACT = 0;
  function envelopes(u, impactAt, impactLen) {
    E_WIND = smooth(u / 0.26) * (1 - smooth((u - 0.26) / 0.16));
    E_STRIKE = smooth((u - 0.30) / 0.20);
    E_SETTLE = smooth((u - 0.62) / 0.38);
    var k = (u - impactAt) / impactLen;
    E_IMPACT = (k > 0 && k < 1) ? Math.sin(k * 18.8496) * (1 - k) : 0;
  }

  var sv = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, on: 0 };
  function armBefore() {
    if (isOff() || halted()) { sv.on = 0; return; }
    refreshToolCat();
    var st = 0, sd = 0.3;
    try { if (typeof swingT !== 'undefined') st = +swingT || 0; } catch (_) {}
    try { if (typeof swingDur !== 'undefined' && swingDur > 0) sd = +swingDur; else if (typeof swingD !== 'undefined' && swingD > 0) sd = +swingD; } catch (_) {}
    var now = nowSec();
    if (st > lastSwingT + 1e-4) {
      swingStart = now;
      swingLen = clamp(sd, 0.26, 0.42);
      U.swings++;
    }
    lastSwingT = st;
    if (swingStart < 0 || !toolCat) { sv.on = 0; return; }
    var u = (now - swingStart) / swingLen;
    if (u >= 1 || u < 0) { swingStart = -1; sv.on = 0; U.swingPhase = 0; return; }
    U.swingPhase = u < 0.3 ? 1 : (u < 0.55 ? 2 : 3);

    var dx = 0, dy = 0, dz = 0, rx = 0, ry = 0, rz = 0;
    if (toolCat === 1) {
      /* Pickaxe: tight vertical wind-up, crisp downward strike, 0.08s rock-impact shudder */
      envelopes(u, 0.50, 0.08 / swingLen);
      rx = 0.20 * E_WIND - 0.46 * E_STRIKE + 0.46 * E_SETTLE + 0.045 * E_IMPACT;
      dy = 0.035 * E_WIND - 0.055 * E_STRIKE + 0.055 * E_SETTLE + 0.006 * E_IMPACT;
      dz = 0.030 * E_WIND - 0.050 * E_STRIKE + 0.050 * E_SETTLE;
    } else if (toolCat === 2) {
      /* Axe: heavier diagonal wind-up, weighty arc, firm follow-through */
      envelopes(u, 0.52, 0.10 / swingLen);
      rx = 0.16 * E_WIND - 0.40 * E_STRIKE + 0.40 * E_SETTLE + 0.025 * E_IMPACT;
      rz = -0.22 * E_WIND + 0.46 * E_STRIKE - 0.46 * E_SETTLE;
      ry = -0.14 * E_WIND + 0.30 * E_STRIKE - 0.30 * E_SETTLE;
      dx = -0.030 * E_WIND + 0.060 * E_STRIKE - 0.060 * E_SETTLE;
      dz = 0.040 * E_WIND - 0.060 * E_STRIKE + 0.060 * E_SETTLE;
    } else if (toolCat === 3) {
      /* Sword: fast snappy cross-cut wrist flick, crisp recovery poise */
      E_WIND = smooth(u / 0.18) * (1 - smooth((u - 0.18) / 0.12));
      E_STRIKE = smooth((u - 0.20) / 0.16);
      E_SETTLE = smooth((u - 0.55) / 0.45);
      ry = 0.16 * E_WIND - 0.52 * E_STRIKE + 0.52 * E_SETTLE;
      rz = 0.10 * E_WIND - 0.30 * E_STRIKE + 0.30 * E_SETTLE;
      rx = -0.10 * E_STRIKE + 0.10 * E_SETTLE;
      dx = 0.025 * E_WIND - 0.070 * E_STRIKE + 0.070 * E_SETTLE;
    } else {
      /* Shovel: downward scoop dip, crisp lift flick */
      envelopes(u, 0.46, 0.08 / swingLen);
      rx = 0.10 * E_WIND - 0.34 * E_STRIKE + 0.52 * E_SETTLE * (1 - smooth((u - 0.80) / 0.20)) + 0.030 * E_IMPACT;
      dy = 0.020 * E_WIND - 0.070 * E_STRIKE + 0.095 * E_SETTLE * (1 - smooth((u - 0.78) / 0.22));
      dz = 0.020 * E_WIND - 0.070 * E_STRIKE + 0.070 * E_SETTLE;
    }

    sv.px = armR.position.x; sv.py = armR.position.y; sv.pz = armR.position.z;
    sv.rx = armR.rotation.x; sv.ry = armR.rotation.y; sv.rz = armR.rotation.z;
    sv.on = 1;
    armR.position.x += dx; armR.position.y += dy; armR.position.z += dz;
    armR.rotation.x += rx; armR.rotation.y += ry; armR.rotation.z += rz;
  }
  function armAfter() {
    if (sv.on) {
      armR.position.set(sv.px, sv.py, sv.pz);
      armR.rotation.set(sv.rx, sv.ry, sv.rz);
      sv.on = 0;
    }
  }
  function wrapArm(a) {
    if (!a || a.__polishAni338Wrapped) return;
    var prevB = a.onBeforeRender, prevA = a.onAfterRender;
    a.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { armBefore(); } catch (e) { ERR('armBefore', e); sv.on = 0; }
    };
    a.onAfterRender = function () {
      try { armAfter(); } catch (e) { ERR('armAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    a.__polishAni338Wrapped = true;
  }
  function tryHookFp() {
    try {
      var vm = W.__fpVm333;
      if (!vm) return;
      var sc = vm.scene || vm.vmScene;
      if (!sc || typeof sc.getObjectByName !== 'function') return;
      var aR = sc.getObjectByName('vm333_armR');
      var gR = sc.getObjectByName('vm333_gripR');
      if (gR) gripR = gR;
      if (aR && aR !== armR) { armR = aR; wrapArm(aR); }
      if (armR) U.fpHooked = 1;
    } catch (e) { ERR('hookFp', e); }
  }

  /* ======================= 2. Mob idle micro-motion ======================= */
  var MS = [];          /* per-part saved rotations for restore (pre-made slots, reused) */
  for (var mi = 0; mi < 8; mi++) MS.push({ o: null, x: 0, y: 0, z: 0 });
  var msN = 0;
  function addRot(o, ax, v) {
    if (!o || !o.rotation || msN >= 8 || v === 0) return;
    var s = MS[msN++];
    s.o = o; s.x = o.rotation.x; s.y = o.rotation.y; s.z = o.rotation.z;
    if (ax === 0) o.rotation.x += v; else if (ax === 1) o.rotation.y += v; else o.rotation.z += v;
  }
  function restoreParts() {
    /* reverse order: a part touched on several axes is rewound to its very first snapshot */
    for (var i = msN - 1; i >= 0; i--) {
      var s = MS[i];
      s.o.rotation.x = s.x; s.o.rotation.y = s.y; s.o.rotation.z = s.z;
      s.o = null;
    }
    msN = 0;
  }

  /* Periodic flick burst: returns 0..1 envelope, repeating every 4-9 s per seed. */
  function flickBurst(t, seed) {
    var period = 4 + (seed * 0.7957) % 5;
    var ph = (t + seed * 1.37) % period;
    if (ph > 0.42) return 0;
    var k = ph / 0.42;
    return Math.sin(k * 12.566) * (1 - k);
  }

  function microWild(rec, t) {
    var p = rec.parts, k = rec.kind, seed = rec.__polSeed;
    var moving = rec.state === 'walk' || rec.state === 'flit' || rec.state === 'glide';
    var idleK = moving ? 0.35 : 1;
    var head = p.head;
    var flick = flickBurst(t, seed);
    if (rec.flying || rec.cave) {
      var perched = rec.state === 'hang' || rec.state === 'perch' || rec.state === 'perched' || rec.state === 'idle' || rec.state === 'rest';
      if (head) {
        addRot(head, 1, Math.sin(t * 0.9 + seed) * 0.10 * idleK + flick * 0.12);
        addRot(head, 2, flick * 0.10 + Math.sin(t * 0.6 + seed) * 0.04 * idleK);
      }
      if (perched || (!moving && rec.cave)) {
        /* gentle wing tuck / ruffle while perched or hanging */
        var ruf = flickBurst(t * 1.0, seed + 2.1) * 0.16 + Math.sin(t * 1.3 + seed) * 0.025;
        addRot(p.wingL, 2, ruf);
        addRot(p.wingR, 2, -ruf);
        addRot(p.tail, 0, flick * 0.10);
      }
      return;
    }
    var isDeer = (k === 'red_deer' || k === 'giant_irish_elk');
    if (head) {
      /* soft idle head-cock + sniffing tilt */
      addRot(head, 2, Math.sin(t * 0.47 + seed) * 0.055 * idleK + flick * 0.06);
      addRot(head, 0, Math.sin(t * 2.3 + seed) * 0.018 * idleK);
      addRot(head, 1, flick * (isDeer ? 0.14 : 0.09));
    }
    if (isDeer) {
      /* alert ear/antler perk timed with the flick burst */
      var perk = flick * 0.07;
      addRot(p.antlerL, 2, perk);
      addRot(p.antlerR, 2, -perk);
      addRot(p.antlerL, 0, -Math.abs(perk) * 0.6);
      addRot(p.antlerR, 0, -Math.abs(perk) * 0.6);
    }
    if (p.trunk) {
      addRot(p.trunk, 2, Math.sin(t * 0.8 + seed) * 0.07);
      addRot(p.trunk, 0, Math.sin(t * 0.55 + seed * 1.3) * 0.05);
      if (p.trunkMid) addRot(p.trunkMid, 2, Math.sin(t * 0.8 + seed - 0.9) * 0.09);
    }
    addRot(p.tail, 1, flick * 0.08);
  }

  function microMob(a, t) {
    var seed = a.__polSeed;
    var idleK = a.moving ? 0.35 : 1;
    var flick = flickBurst(t, seed);
    if (a.head && a.head.rotation) {
      addRot(a.head, 2, Math.sin(t * 0.5 + seed) * 0.045 * idleK + flick * 0.05);
      addRot(a.head, 1, flick * 0.06);
    }
    /* sheep: ears[] ear pivots */
    var ears = a.ears || (a.parts && a.parts.ears);
    if (ears && ears.length >= 2) {
      var ef = flickBurst(t, seed + 1.7);
      addRot(ears[0], 2, ef * 0.28 + Math.sin(t * 0.7 + seed) * 0.03);
      addRot(ears[1], 2, -ef * 0.28 - Math.sin(t * 0.7 + seed + 1.1) * 0.03);
    }
    if (a.tail && a.tail.rotation && !a.parts) addRot(a.tail, 1, flick * 0.10);
  }

  function playerDistSq(g) {
    if (typeof P === 'undefined' || !P || !g || !g.position) return 0;
    var dx = g.position.x - P.x, dy = g.position.y - P.y, dz = g.position.z - P.z;
    return dx * dx + dy * dy + dz * dz;
  }

  function wrapWild(rec, idx) {
    var g = rec.group;
    if (!g || g.__polishAni338Wrapped) return;
    if (rec.__polSeed === undefined) rec.__polSeed = (idx * 1.618 + 0.37) % 6.283;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender, mine = 0;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      mine = 0;
      if (isOff() || halted() || !rec.parts) return;
      if (playerDistSq(g) > 784) { U.culled++; return; }
      try { msN = 0; microWild(rec, nowSec()); mine = msN; if (mine) U.microApplied++; } catch (e) { ERR('wild', e); mine = msN; }
    };
    g.onAfterRender = function () {
      if (mine) { msN = mine; restoreParts(); mine = 0; }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    g.__polishAni338Wrapped = true;
    U.wildlifeHooked++;
  }

  function wrapMob(a, idx) {
    var g = a.g;
    if (!g || g.__polishAni338Wrapped) return;
    if (a.__polSeed === undefined) a.__polSeed = (idx * 1.414 + 0.91) % 6.283;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender, mine = 0;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      mine = 0;
      if (isOff() || halted() || (typeof SET !== 'undefined' && SET && SET.noMobs)) return;
      if (playerDistSq(g) > 784) { U.culled++; return; }
      try { msN = 0; microMob(a, nowSec()); mine = msN; if (mine) U.microApplied++; } catch (e) { ERR('mob', e); mine = msN; }
    };
    g.onAfterRender = function () {
      if (mine) { msN = mine; restoreParts(); mine = 0; }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    g.__polishAni338Wrapped = true;
    U.mobsHooked++;
  }

  function hookLists() {
    var i, sw = W.__scottishWildlife335;
    if (sw && sw.active && sw.active.length) {
      for (i = 0; i < sw.active.length; i++) { var r = sw.active[i]; if (r && r.group && !r.group.__polishAni338Wrapped) wrapWild(r, i); }
    }
    if (typeof animals !== 'undefined' && animals && animals.length) {
      for (i = 0; i < animals.length; i++) { var b = animals[i]; if (b && b.g && !b.g.__polishAni338Wrapped) wrapMob(b, i); }
    }
    if (typeof mobs !== 'undefined' && mobs && mobs.length) {
      for (i = 0; i < mobs.length; i++) { var m = mobs[i]; if (m && m.g && !m.g.__polishAni338Wrapped) wrapMob(m, i + 50); }
    }
  }

  var lastHookMs = -1e9;
  function tick(nowMs) {
    W.requestAnimationFrame(tick);
    if (isOff()) { U.on = 0; U.off = 1; return; }
    U.on = 1; U.off = 0;
    if (halted()) return;
    U.ticks++;
    if (!U.fpHooked) tryHookFp();
    if (nowMs - lastHookMs > 500) { lastHookMs = nowMs; if (!(typeof SET !== 'undefined' && SET && SET.noMobs)) try { hookLists(); } catch (e) { ERR('hookLists', e); } }
  }
  if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(tick);
  U.tryHookFp = tryHookFp;
  U.hookLists = hookLists;
})(typeof window !== 'undefined' ? window : this);
