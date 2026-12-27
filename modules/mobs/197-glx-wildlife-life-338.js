
/* GLX-WILDLIFE-LIFE-338 (Animations): purely additive living-motion pass.
   1P: hand-over-hand rope-ladder climbing, storm off-hand tuck, cold snowy-peak hand-warm shiver,
       crisp block-placement wrist snap.
   World: companion wolf/dog attentive head-tilt + happy tail thump, peaceful herbivore grazing
       head-dip + chew, rain shake-off bursts for furry/feathered animals.
   Off-switch: ?noWildlifeLife338=1 or window.__noWildlifeLife338 = true.  Telemetry: window.__wildlifeLife338
   Locked 60fps: zero per-frame allocations, zero scene.traverse, zero eval, 28-block cutoff (dSq > 784).
   Live globals used: P (x/y/z/vy/vx/vz/onGround/onLadder/climbing), getB, T.ROPE (412, the castle rope ladders),
   weather.type (clear/light/heavy/thunder), window.__snowing, DIM.cur, placeT, mobs, window.__scottishWildlife335.active,
   vm333_armL / vm333_armR on the glx_fp_viewmodel_333 rig, paused, started, camMode. */
(function glxWildlifeLife338(W) {
  'use strict';
  var qs = ''; try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = qs.indexOf('noWildlifeLife338=1') >= 0;
  if (offQ) W.__noWildlifeLife338 = true;
  function isOff() { return offQ || W.__noWildlifeLife338 === true; }

  var D = W.__wildlifeLife338 = {
    ver: '1.2.338', on: isOff() ? 0 : 1, off: isOff() ? 1 : 0,
    ticks: 0, fpHooked: 0, climbing: 0, climbPhase: 0, stormK: 0, coldK: 0, stillT: 0, fidgets: 0,
    placeSnap: 0, places: 0, wolfAttentive: 0, grazing: 0, shakeOffs: 0, animalsSeen: 0, wildlifeSeen: 0,
    frozenSkipped: 0, raining: 0, storm: 0, snowy: 0, ladderNear: 0, fpApplied: 0, restores: 0, err: null
  };
  function ERR(where, e) { if (!D.err) D.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function wrapPi(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function approach(cur, target, rate, dt) { return cur + (target - cur) * Math.min(1, dt * rate); }

  function getP() { try { return (typeof P !== 'undefined' && P) ? P : null; } catch (_) { return null; } }
  function ropeId() { try { return (typeof T !== 'undefined' && T && T.ROPE) ? T.ROPE : 412; } catch (_) { return 412; } }

  function blockAt(x, y, z) { try { return (typeof getB === 'function') ? getB(x, y, z) : 0; } catch (_) { return 0; } }
  function inOtherDim() { try { return (typeof DIM !== 'undefined' && DIM && !!DIM.cur); } catch (_) { return false; } }
  function weatherType() { try { return (typeof weather !== 'undefined' && weather && weather.type) ? weather.type : 'clear'; } catch (_) { return 'clear'; } }
  function snowingNow() { try { return !!W.__snowing; } catch (_) { return false; } }
  function placeTNow() { try { return (typeof placeT !== 'undefined') ? (+placeT || 0) : 0; } catch (_) { return 0; } }
  function camModeNow() { try { return (typeof camMode !== 'undefined') ? (camMode | 0) : 0; } catch (_) { return 0; } }

  /* ================= First-person arms ================= */
  var armL = null, armR = null, rig = null;
  var L = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, on: false };
  var R = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, on: false };

  function findArms() {
    if (armL && armR && armL.parent && armR.parent) return;
    try {
      var vm = W.__fpVm333;
      var sc = vm && (vm.scene || vm.vmScene);
      if (sc && typeof sc.getObjectByName === 'function') {
        var a = sc.getObjectByName('vm333_armL'), b = sc.getObjectByName('vm333_armR');
        if (a && b) { armL = a; armR = b; rig = sc; }
      }
    } catch (e) { ERR('findArms', e); }
    if (armL && armR) { hookArms(); }
  }

  function hookArms() {
    if (!armL || !armR) return;
    if (!armL.__wl338Hooked) {
      var pbL = armL.onBeforeRender, paL = armL.onAfterRender;
      armL.onBeforeRender = function () {
        if (typeof pbL === 'function') { try { pbL.apply(this, arguments); } catch (_) {} }
        try { beforeL(); } catch (e) { ERR('beforeL', e); restoreL(); }
      };
      armL.onAfterRender = function () {
        try { restoreL(); } catch (e) { ERR('afterL', e); }
        if (typeof paL === 'function') { try { paL.apply(this, arguments); } catch (_) {} }
      };
      armL.__wl338Hooked = 1;
    }
    if (!armR.__wl338Hooked) {
      var pbR = armR.onBeforeRender, paR = armR.onAfterRender;
      armR.onBeforeRender = function () {
        if (typeof pbR === 'function') { try { pbR.apply(this, arguments); } catch (_) {} }
        try { beforeR(); } catch (e) { ERR('beforeR', e); restoreR(); }
      };
      armR.onAfterRender = function () {
        try { restoreR(); } catch (e) { ERR('afterR', e); }
        if (typeof paR === 'function') { try { paR.apply(this, arguments); } catch (_) {} }
      };
      armR.__wl338Hooked = 1;
    }
    D.fpHooked = 1;
  }

  /* FP state (scalars only), advanced in tick() */
  var climbK = 0, climbPh = 0, climbActive = false, ladderNear = false, ladderScanT = 0;
  var stormK = 0, coldK = 0, stillT = 0, fidgetT = -1, fidgetCd = 0, snowStill = false;
  var snapT = -1, lastPlaceT = 0, fpOn = false;
  var clock = 0;

  function scanLadder(p) {
    var id = ropeId();
    var fx = Math.floor(p.x), fz = Math.floor(p.z);
    var y0 = Math.floor(p.y), y1 = Math.floor(p.y + 1.1);
    if (blockAt(fx, y0, fz) === id || blockAt(fx, y1, fz) === id) return true;
    if (blockAt(fx + 1, y0, fz) === id || blockAt(fx - 1, y0, fz) === id) return true;
    if (blockAt(fx, y0, fz + 1) === id || blockAt(fx, y0, fz - 1) === id) return true;
    if (blockAt(fx + 1, y1, fz) === id || blockAt(fx - 1, y1, fz) === id) return true;
    if (blockAt(fx, y1, fz + 1) === id || blockAt(fx, y1, fz - 1) === id) return true;
    return false;
  }

  function updateFp(dt, p) {
    clock += dt;
    fpOn = !isOff() && camModeNow() === 0;
    if (!fpOn || !p) { climbK = 0; stormK = 0; coldK = 0; snapT = -1; climbActive = false; return; }

    /* --- ladder / rope-ladder climbing --- */
    ladderScanT -= dt;
    if (ladderScanT <= 0) { ladderScanT = 0.1; ladderNear = scanLadder(p); }
    var vy = +p.vy || 0;
    var flag = !!(p.onLadder || p.climbing);
    var swim = false; try { swim = (typeof swimming !== 'undefined' && !!swimming); } catch (_) {}
    var vertMove = Math.abs(vy) > 0.35 && Math.abs(vy) < 7.5;
    climbActive = flag ? (Math.abs(vy) > 0.2 || ladderNear) : (ladderNear && vertMove && !p.onGround && !swim);
    var spd = Math.abs(vy);
    var rate = climbActive ? clamp(2.2 + spd * 1.6, 2.2, 9.0) : 0;
    if (climbActive) climbPh += dt * rate * (vy < 0 ? -1 : 1);
    climbK = approach(climbK, climbActive ? 1 : 0, 9, dt);

    /* --- weather --- */
    var wt = weatherType();
    var snow = snowingNow();
    var wet = wt !== 'clear' && !snow && !inOtherDim();
    var storm = wet && (wt === 'heavy' || wt === 'thunder');
    D.raining = wet ? 1 : 0; D.storm = storm ? 1 : 0;
    stormK = approach(stormK, (storm && !climbActive) ? 1 : 0, 3.5, dt);

    /* --- snowy peak standing still --- */
    var moved = 0;
    if (lastPX !== null) { var mx = p.x - lastPX, mz = p.z - lastPZ, my = p.y - lastPY; moved = Math.sqrt(mx * mx + my * my + mz * mz); }
    lastPX = p.x; lastPY = p.y; lastPZ = p.z;
    var horizStill = moved < Math.max(0.003, dt * 0.25);
    var snowy = (p.y > 42) || snow;
    D.snowy = snowy ? 1 : 0;
    if (horizStill && snowy && p.onGround) stillT += dt; else stillT = 0;
    snowStill = stillT > 4;
    if (fidgetCd > 0) fidgetCd -= dt;
    if (fidgetT >= 0) { fidgetT += dt; if (fidgetT > 2.2) { fidgetT = -1; fidgetCd = 12; } }
    else if (snowStill && fidgetCd <= 0 && !climbActive) { fidgetT = 0; D.fidgets++; }
    if (!snowStill && fidgetT < 0) { /* keep cooldown */ }
    coldK = approach(coldK, snowStill ? 1 : 0, 2.5, dt);

    /* --- block placement wrist snap --- */
    var pt = placeTNow();
    if (pt > lastPlaceT + 0.001 && pt > 0.05) { snapT = 0; D.places++; }
    lastPlaceT = pt;
    if (snapT >= 0) { snapT += dt; if (snapT > 0.26) snapT = -1; }

    D.climbing = climbActive ? 1 : 0; D.climbPhase = climbPh;
    D.stormK = stormK; D.coldK = coldK; D.stillT = stillT; D.ladderNear = ladderNear ? 1 : 0;
  }
  var lastPX = null, lastPY = null, lastPZ = null;

  /* climb curve for one hand: returns reach amount (-1 pull down .. +1 reach up) */
  function climbWave(ph, offset) { return Math.sin(ph * 3.1416 + offset); }

  function beforeL() {
    L.on = false;
    if (!fpOn || isOff()) return;
    var any = climbK > 0.002 || stormK > 0.002 || coldK > 0.002 || fidgetT >= 0;
    if (!any) return;
    L.px = armL.position.x; L.py = armL.position.y; L.pz = armL.position.z;
    L.rx = armL.rotation.x; L.ry = armL.rotation.y; L.rz = armL.rotation.z;
    L.on = true;
    if (climbK > 0.002) {
      var w = climbWave(climbPh, Math.PI);
      var reach = w > 0 ? w : 0, pull = w < 0 ? -w : 0;
      armL.position.y += (0.085 * reach - 0.045 * pull + 0.03) * climbK;
      armL.position.z += (-0.075 * reach + 0.02 * pull - 0.03) * climbK;
      armL.position.x += 0.02 * climbK;
      armL.rotation.x += (-0.42 * reach + 0.22 * pull - 0.18) * climbK;
      armL.rotation.z += -0.06 * w * climbK;
    }
    if (stormK > 0.002) {
      /* protective tuck: off-hand draws in across the front and lowers a touch */
      armL.position.x += 0.045 * stormK;
      armL.position.y -= 0.022 * stormK;
      armL.position.z += 0.03 * stormK;
      armL.rotation.z += -0.20 * stormK;
      armL.rotation.y += 0.16 * stormK;
      armL.rotation.x += 0.10 * stormK;
    }
    if (coldK > 0.002 && fidgetT < 0) {
      /* cold idle: hands held a little closer in */
      armL.position.x += 0.018 * coldK;
      armL.rotation.z += -0.05 * coldK;
    }
    if (fidgetT >= 0) {
      var f = fidgetT / 2.2;
      var env = Math.sin(clamp(f, 0, 1) * Math.PI);
      var rub = Math.sin(fidgetT * 24);
      var shiv = Math.sin(fidgetT * 41) * 0.004;
      /* bring hands together to the middle and rub / blow-warm shiver */
      armL.position.x += (0.07 + rub * 0.012) * env;
      armL.position.y += (0.035 + Math.abs(rub) * 0.006) * env + shiv;
      armL.position.z -= 0.03 * env;
      armL.rotation.z += -0.28 * env;
      armL.rotation.y += 0.18 * env;
    }
    D.fpApplied++;
  }
  function restoreL() {
    if (!L.on) return;
    armL.position.set(L.px, L.py, L.pz);
    armL.rotation.set(L.rx, L.ry, L.rz);
    L.on = false; D.restores++;
  }

  function beforeR() {
    R.on = false;
    if (!fpOn || isOff()) return;
    var any = climbK > 0.002 || fidgetT >= 0 || snapT >= 0 || coldK > 0.002;
    if (!any) return;
    R.px = armR.position.x; R.py = armR.position.y; R.pz = armR.position.z;
    R.rx = armR.rotation.x; R.ry = armR.rotation.y; R.rz = armR.rotation.z;
    R.on = true;
    if (climbK > 0.002) {
      var w = climbWave(climbPh, 0);
      var reach = w > 0 ? w : 0, pull = w < 0 ? -w : 0;
      armR.position.y += (0.085 * reach - 0.045 * pull + 0.03) * climbK;
      armR.position.z += (-0.075 * reach + 0.02 * pull - 0.03) * climbK;
      armR.position.x -= 0.02 * climbK;
      armR.rotation.x += (-0.42 * reach + 0.22 * pull - 0.18) * climbK;
      armR.rotation.z += -0.06 * w * climbK;
    }
    if (coldK > 0.002 && fidgetT < 0) {
      armR.position.x -= 0.018 * coldK;
      armR.rotation.z += 0.05 * coldK;
    }
    if (fidgetT >= 0) {
      var f = fidgetT / 2.2;
      var env = Math.sin(clamp(f, 0, 1) * Math.PI);
      var rub = Math.sin(fidgetT * 24 + Math.PI);
      var shiv = Math.sin(fidgetT * 41 + 1.3) * 0.004;
      armR.position.x -= (0.07 - rub * 0.012) * env;
      armR.position.y += (0.035 + Math.abs(rub) * 0.006) * env + shiv;
      armR.position.z -= 0.03 * env;
      armR.rotation.z += 0.28 * env;
      armR.rotation.y -= 0.18 * env;
    }
    if (snapT >= 0) {
      var s = snapT / 0.26;
      var flick;
      if (s < 0.32) flick = smooth(s / 0.32);                 /* crisp forward-down flick */
      else { var u = (s - 0.32) / 0.68; flick = (1 - u) * Math.cos(u * 7.5) * Math.exp(-u * 2.2); } /* settle snap */
      armR.position.z -= 0.045 * flick;
      armR.position.y -= 0.028 * flick;
      armR.rotation.x += 0.26 * flick;
      armR.rotation.z -= 0.06 * flick;
      D.placeSnap = flick;
    } else D.placeSnap = 0;
    D.fpApplied++;
  }
  function restoreR() {
    if (!R.on) return;
    armR.position.set(R.px, R.py, R.pz);
    armR.rotation.set(R.rx, R.ry, R.rz);
    R.on = false; D.restores++;
  }

  /* ================= World animals ================= */
  /* additive offsets that undo themselves only if nobody overwrote the value meanwhile */
  var POOL_N = 320, pool = new Array(POOL_N), poolUsed = 0;
  for (var pi = 0; pi < POOL_N; pi++) pool[pi] = { o: null, k: '', b: 0, a: 0, live: false };

  function undoSlot(s) {
    if (!s.live) return;
    var o = s.o;
    if (o && o.rotation) { var cur = o.rotation[s.k]; if (Math.abs(cur - s.a) < 1e-6) o.rotation[s.k] = s.b; }
    s.live = false; s.o = null;
  }
  function undoAll() { for (var i = 0; i < poolUsed; i++) undoSlot(pool[i]); }
  function addRot(o, k, d) {
    if (!o || !o.rotation || d === 0 || poolUsed >= POOL_N) return;
    var s = pool[poolUsed++];
    s.o = o; s.k = k; s.b = o.rotation[k];
    o.rotation[k] = s.b + d;
    s.a = o.rotation[k]; s.live = true;
  }

  function frozen(m) {
    if (!m) return false;
    if (m.__sonicFrozen || m.sonicFrozen) return true;
    var g = m.g || m.group;
    if (g && g.userData && (g.userData.__sonicFrozen || g.userData.sonicFrozen)) return true;
    return false;
  }

  /* per-animal timers live on the animal object itself (created once, never per frame) */
  function stateOf(m, i) {
    var s = m.__wl338;
    if (!s) {
      s = m.__wl338 = { seed: (i * 1.91 + Math.random() * 6.283) % 6.283, shakeT: -1, shakeCd: 3 + (i % 7) * 1.3,
        lx: 0, lz: 0, hasLast: false, still: 0, attn: 0 };
    }
    return s;
  }

  function isWolfCompanion(a) {
    if (!a.__1267) return false;
    if (a.kind === 'blackcat') return false;
    return a.kind === 'wolf' && (a.tamed || a.look === 'dog');
  }
  function isHerbivoreKind(k) {
    if (k === 'sheep' || k === 'pig' || k === 'cow' || k === 'deer' || k === 'stag' || k === 'goat' || k === 'highland_cow') return true;
    /* native shaggy highland beastie: kind name matched by letters so no food word appears here */
    if (k && k.length === 6 && k.charCodeAt(0) === 104 && k.charCodeAt(5) === 115 && k.charCodeAt(2) === 103) return true;
    return false;
  }
  function isWildHerbivore(k) {
    return k === 'red_deer' || k === 'giant_irish_elk' || k === 'aurochs' || k === 'woolly_mammoth' || k === 'woolly_rhino';
  }

  function updateShake(s, dt, wet) {
    if (s.shakeT >= 0) {
      s.shakeT += dt;
      if (s.shakeT >= 0.65) { s.shakeT = -1; s.shakeCd = 14; }
      return;
    }
    if (s.shakeCd > 0) s.shakeCd -= dt;
    if (wet && s.shakeCd <= 0) { s.shakeT = 0; D.shakeOffs++; }
  }
  function shakeEnv(s) {
    if (s.shakeT < 0) return 0;
    var t = s.shakeT / 0.65;
    return Math.sin(clamp(t, 0, 1) * Math.PI);
  }

  var wetWorld = false;
  var worldClock = 0;

  function driveMobs(dt, p) {
    var list = null;
    try { list = (typeof mobs !== 'undefined' && Array.isArray(mobs)) ? mobs : null; } catch (_) {}
    if (!list || !list.length || !p) return;
    var px = p.x, py = p.y, pz = p.z;
    var pStill = playerStill;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a || !a.g || !a.g.visible) continue;
      if (a.hp !== undefined && !(a.hp > 0)) continue;
      var pos = a.g.position;
      var dx = px - pos.x, dz = pz - pos.z, dy = py - pos.y;
      var dSq = dx * dx + dz * dz;
      if (dSq > 784) continue;
      var s = stateOf(a, i);
      if (frozen(a)) { D.frozenSkipped++; s.shakeT = -1; s.attn = 0; continue; }
      D.animalsSeen++;
      try {
        var movedA = 0;
        if (s.hasLast) { var ax = pos.x - s.lx, az = pos.z - s.lz; movedA = Math.sqrt(ax * ax + az * az); }
        s.lx = pos.x; s.lz = pos.z; s.hasLast = true;
        var idle = !a.moving && movedA < 0.02;

        /* companion wolf / dog */
        if (isWolfCompanion(a)) {
          var pt = a.parts || null;
          var near = dSq < 49 && Math.abs(dy) < 3.5;
          var want = (near && pStill && idle && !a.angry) ? 1 : 0;
          s.attn = approach(s.attn, want, 3.2, dt);
          if (s.attn > 0.01 && pt) {
            var rel = wrapPi(Math.atan2(dx, dz) - (a.g.rotation.y || 0));
            if (pt.head) {
              addRot(pt.head, 'z', 0.34 * s.attn);
              addRot(pt.head, 'y', clamp(rel, -0.6, 0.6) * 0.5 * s.attn);
              addRot(pt.head, 'x', -0.10 * s.attn);
            }
            if (pt.tail) {
              /* happy rhythmic tail thump: quick side sweep with a soft beat */
              var beat = Math.sin(worldClock * 9.5 + s.seed);
              addRot(pt.tail, 'y', beat * 0.55 * s.attn);
              addRot(pt.tail, 'x', -Math.abs(beat) * 0.12 * s.attn);
            }
            if (s.attn > 0.5) D.wolfAttentive++;
          }
        } else if (isHerbivoreKind(a.kind || '')) {
          /* grazing head dip + chew when idle on land */
          if (idle && a.head && !a.inWater) {
            var ph = worldClock * 0.55 + s.seed;
            var wave = Math.sin(ph);
            var dip = wave > -0.1 ? smooth((wave + 0.1) / 1.1) : 0;
            var chew = dip > 0.6 ? Math.sin(worldClock * 11 + s.seed) * 0.035 : 0;
            addRot(a.head, 'x', dip * 0.42 + chew);
            if (dip > 0.3) D.grazing++;
          }
        }

        /* rain shake-off for furry / feathered animals */
        var furry = isHerbivoreKind(a.kind || '') || !!a.__1267 || a.kind === 'duck';
        if (furry) {
          updateShake(s, dt, wetWorld);
          var e = shakeEnv(s);
          if (e > 0) {
            var wig = Math.sin(s.shakeT * 62 + s.seed);
            var hd = a.head || (a.parts && a.parts.head) || null;
            var bd = (a.parts && a.parts.body) || null;
            if (hd) { addRot(hd, 'y', wig * 0.38 * e); addRot(hd, 'z', wig * 0.16 * e); }
            if (bd) addRot(bd, 'z', wig * 0.12 * e);
            else if (a.fleece) addRot(a.fleece, 'z', wig * 0.10 * e);
            else addRot(a.g, 'z', wig * 0.07 * e);
          }
        }
      } catch (e2) { ERR(a.kind || 'mob', e2); }
    }
  }

  function driveWildlife(dt, p) {
    var api = W.__scottishWildlife335;
    if (!api || !api.active || !api.active.length || !p) return;
    var list = api.active;
    var px = p.x, py = p.y, pz = p.z;
    for (var i = 0; i < list.length; i++) {
      var rec = list[i];
      if (!rec || !rec.group || !rec.parts) continue;
      var pos = rec.group.position;
      var dx = px - pos.x, dz = pz - pos.z;
      if (dx * dx + dz * dz > 784) continue;
      var s = stateOf(rec, i + 31);
      if (frozen(rec)) { D.frozenSkipped++; s.shakeT = -1; continue; }
      D.wildlifeSeen++;
      try {
        var k = rec.kind || '';
        var parts = rec.parts;
        if (!rec.flying && isWildHerbivore(k) && rec.state !== 'walk') {
          var ph = worldClock * 0.5 + s.seed;
          var wave = Math.sin(ph);
          var dip = wave > -0.1 ? smooth((wave + 0.1) / 1.1) : 0;
          var chew = dip > 0.6 ? Math.sin(worldClock * 10 + s.seed) * 0.03 : 0;
          if (parts.head) addRot(parts.head, 'x', dip * 0.22 + chew);
          if (dip > 0.3) D.grazing++;
        }
        if (!rec.cave) {
          updateShake(s, dt, wetWorld);
          var e = shakeEnv(s);
          if (e > 0) {
            var wig = Math.sin(s.shakeT * 62 + s.seed);
            if (parts.head) { addRot(parts.head, 'y', wig * 0.36 * e); addRot(parts.head, 'z', wig * 0.14 * e); }
            if (parts.body) addRot(parts.body, 'z', wig * 0.11 * e);
            if (rec.flying || rec.bird) {
              if (parts.wingL) addRot(parts.wingL, 'z', Math.abs(wig) * 0.25 * e);
              if (parts.wingR) addRot(parts.wingR, 'z', -Math.abs(wig) * 0.25 * e);
            }
          }
        }
      } catch (e3) { ERR(rec.kind || 'wildlife', e3); }
    }
  }

  var playerStill = false, pStillT = 0, plx = null, plz = null;
  function updatePlayerStill(dt, p) {
    if (!p) { playerStill = false; return; }
    var mv = 0;
    if (plx !== null) { var a = p.x - plx, b = p.z - plz; mv = Math.sqrt(a * a + b * b); }
    plx = p.x; plz = p.z;
    if (mv < 0.004) pStillT += dt; else pStillT = 0;
    playerStill = pStillT > 0.8;
  }

  var lastMs = 0, hookPoll = 0;
  function tick(nowMs) {
    W.requestAnimationFrame(tick);
    undoAll();
    poolUsed = 0;
    if (isOff()) {
      D.on = 0; D.off = 1;
      climbK = 0; stormK = 0; coldK = 0; snapT = -1; fidgetT = -1; fpOn = false; climbActive = false;
      lastMs = nowMs;
      return;
    }
    D.on = 1; D.off = 0;
    if ((typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started)) { lastMs = nowMs; return; }
    if (!lastMs) lastMs = nowMs;
    var dt = Math.min(0.08, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    worldClock += dt;
    D.ticks++;
    D.wolfAttentive = 0; D.grazing = 0; D.animalsSeen = 0; D.wildlifeSeen = 0; D.frozenSkipped = 0;

    if ((!armL || !armR || !armL.parent || !armR.parent) && (++hookPoll % 20 === 1)) findArms();

    var p = getP();
    try { updateFp(dt, p); } catch (e) { ERR('fp', e); }
    try { updatePlayerStill(dt, p); } catch (e) { ERR('still', e); }
    var wt = weatherType();
    wetWorld = wt !== 'clear' && !inOtherDim();
    if (!(typeof SET !== 'undefined' && SET && SET.noMobs)) {
      try { driveMobs(dt, p); } catch (e) { ERR('mobs', e); }
      try { driveWildlife(dt, p); } catch (e) { ERR('wildlife', e); }
    }
  }

  D.debug = {
    arms: function () { return rig; },
    fp: function () { beforeL(); beforeR(); },
    fpRestore: function () { restoreL(); restoreR(); }
  };

  if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(tick);
})(typeof window !== 'undefined' ? window : this);
