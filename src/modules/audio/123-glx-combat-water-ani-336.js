
/* GLX-COMBAT-WATER-ANI-336 (v1.2.336): 3-hit first-person combat combos & enemy knockback
   stagger, startled bird takeoffs & banked thermal glides, loch plunge/dive entry & pooled
   splash droplets, and lively idle weapon heft / blade-check motion.
   Off-switch: ?noCombatWater336=1 or window.__noCombatWater336 = true.
   Zero per-frame allocations, zero per-frame scene.traverse. */
(function glxCombatWaterAni336(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noCombatWater336=1') >= 0;
  if (offQ) W.__noCombatWater336 = true;
  var isOff = function () { return offQ || !!W.__noCombatWater336; };

  var U = W.__combatWaterAni336 = {
    ver: '1.2.336',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    ticks: 0,
    comboStep: 0,
    staggers: 0,
    birdTakeoffs: 0,
    splashes: 0,
    idleFidget: 'none',
    fpHooked: 0,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 180);
  };
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smoother(t) { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }

  // ---- State (scalars only, zero per-frame allocs) ----
  var lastSwingT = 0, comboStep = 0, comboWindowT = 0, comboAnimT = 0, comboDur = 0.34;
  var wasInWater = false, diveT = 0, emergeT = 0;
  var stillT = 0, lastPx = null, lastPz = null, fidgetT = 0, fidgetCd = 6.5, fidgetKind = 'none';
  var armLRef = null, armRRef = null;

  function getHeldKind() {
    try {
      var vm = W.__fpVm333;
      if (vm && vm.lastKind) return vm.lastKind;
    } catch (_) {}
    return 'empty';
  }

  // ---- 1. Pooled Loch Splash Droplets (10 small recycled cubes, zero runtime allocs) ----
  var splashPool = null, splashActive = 0;
  function ensureSplashPool() {
    if (splashPool) return true;
    var T3 = (typeof THREE !== 'undefined' && THREE) || W.THREE;
    var sc = (typeof scene !== 'undefined' && scene) || W.scene;
    if (!T3 || !sc) return false;
    var geo = new T3.BoxGeometry(0.11, 0.11, 0.11);
    var mat = new T3.MeshBasicMaterial({ color: 0xc8e4f5, transparent: true, opacity: 0.78 });
    splashPool = [];
    for (var i = 0; i < 10; i++) {
      var m = new T3.Mesh(geo, mat);
      m.visible = false;
      m.frustumCulled = false;
      sc.add(m);
      splashPool.push({ m: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 });
    }
    return true;
  }

  function triggerSplash(x, y, z, power) {
    if (!ensureSplashPool()) return;
    U.splashes++;
    var spd = clamp(power || 1, 0.6, 1.8);
    for (var i = 0; i < splashPool.length; i++) {
      var p = splashPool[i];
      var ang = (i / splashPool.length) * 6.28318 + (i % 3) * 0.25;
      var rad = 0.25 + (i % 4) * 0.12;
      p.m.position.set(x + Math.cos(ang) * rad, y + 0.15, z + Math.sin(ang) * rad);
      p.m.scale.setScalar(0.8 + (i % 3) * 0.25);
      p.vx = Math.cos(ang) * (1.2 + (i % 3) * 0.55) * spd;
      p.vy = (2.6 + (i % 4) * 0.65) * spd;
      p.vz = Math.sin(ang) * (1.2 + (i % 3) * 0.55) * spd;
      p.maxLife = 0.45 + (i % 3) * 0.12;
      p.life = p.maxLife;
      p.m.visible = true;
    }
    splashActive = splashPool.length;
  }

  function stepSplashPool(dt) {
    if (!splashPool || splashActive <= 0) return;
    var alive = 0;
    for (var i = 0; i < splashPool.length; i++) {
      var p = splashPool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.m.visible = false;
        continue;
      }
      p.vy -= 9.8 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      var k = p.life / p.maxLife;
      p.m.scale.setScalar(0.35 + k * 0.85);
      alive++;
    }
    splashActive = alive;
  }

  // ---- 2. First-Person 3-Hit Combo, Loch Dive/Emerge & Lively Weapon Idle Fidgets ----
  function wrapArm(arm, isRight) {
    if (!arm || arm.__cw336Wrapped) return;
    var prevB = arm.onBeforeRender, prevA = arm.onAfterRender;
    var sv = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, on: false };

    arm.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      if (isOff()) { sv.on = false; return; }
      var need = (comboAnimT > 0.005) || (diveT > 0.005) || (emergeT > 0.005) || (fidgetT > 0.005);
      if (!need) { sv.on = false; return; }

      sv.px = arm.position.x; sv.py = arm.position.y; sv.pz = arm.position.z;
      sv.rx = arm.rotation.x; sv.ry = arm.rotation.y; sv.rz = arm.rotation.z;
      sv.on = true;

      var s = isRight ? 1 : -1;

      // 3-Hit Combat Combo accents (Hit 2 backhand flip, Hit 3 heavy overhead finisher)
      if (isRight && comboAnimT > 0.005) {
        var q = 1 - clamp(comboAnimT / comboDur, 0, 1);
        var env = Math.sin(q * Math.PI);
        if (comboStep === 2) {
          // Snappy backhand left-to-right cross-cut
          arm.position.x += (-0.075 + q * 0.14) * env;
          arm.position.y += 0.025 * env;
          arm.rotation.y += (-0.42 + q * 0.72) * env;
          arm.rotation.z -= 0.48 * env;
        } else if (comboStep === 3) {
          // Heavy overhead Highland finisher cleave
          var wind = q < 0.35 ? smoother(q / 0.35) : (1 - smoother((q - 0.35) / 0.20));
          var slam = q > 0.32 ? smoother((q - 0.32) / 0.22) * (1 - smoother((q - 0.65) / 0.35)) : 0;
          arm.position.y += 0.085 * wind - 0.095 * slam;
          arm.position.z += 0.035 * wind - 0.085 * slam;
          arm.rotation.x += 0.45 * wind - 0.75 * slam;
          arm.rotation.z += 0.14 * slam;
        }
      }

      // Loch plunge / dive entry dip (both arms brace forward & buoy up)
      if (diveT > 0.005) {
        var dk = Math.sin(diveT * Math.PI);
        arm.position.y -= 0.075 * dk;
        arm.position.z -= 0.060 * dk;
        arm.position.x += s * 0.028 * dk;
        arm.rotation.x -= 0.34 * dk;
        arm.rotation.z += s * 0.18 * dk;
      }

      // Water emergence shake-off lift
      if (emergeT > 0.005) {
        var ek = Math.sin(emergeT * Math.PI);
        var shake = Math.sin(emergeT * Math.PI * 5) * 0.08 * ek;
        arm.position.y += 0.038 * ek;
        arm.rotation.z += s * shake;
      }

      // Lively idle micro-fidgets (sword blade-check, tool weight-heft, bare-hand relax)
      if (fidgetT > 0.005) {
        var fk = Math.sin(fidgetT * Math.PI);
        if (isRight && fidgetKind === 'blade') {
          arm.position.x -= 0.028 * fk;
          arm.position.y += 0.024 * fk;
          arm.rotation.y += 0.26 * Math.sin(fidgetT * Math.PI * 2) * fk;
          arm.rotation.z += 0.18 * fk;
        } else if (isRight && fidgetKind === 'heft') {
          var bounce = Math.sin(fidgetT * Math.PI * 2);
          arm.position.y += 0.022 * bounce * fk;
          arm.rotation.x += 0.12 * bounce * fk;
        } else if (fidgetKind === 'hands') {
          arm.position.y += 0.014 * fk;
          arm.rotation.x += 0.08 * Math.sin(fidgetT * Math.PI * 2) * fk;
          arm.rotation.z -= s * 0.07 * fk;
        }
      }
    };

    arm.onAfterRender = function () {
      if (sv.on) {
        arm.position.set(sv.px, sv.py, sv.pz);
        arm.rotation.set(sv.rx, sv.ry, sv.rz);
        sv.on = false;
      }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };

    arm.__cw336Wrapped = true;
  }

  function tryHookFp() {
    try {
      var vm = W.__fpVm333;
      if (!vm) return;
      var sc = vm.scene || vm.vmScene;
      if (!sc || typeof sc.getObjectByName !== 'function') return;
      var aL = sc.getObjectByName('vm333_armL');
      var aR = sc.getObjectByName('vm333_armR');
      if (aL && aL !== armLRef) { wrapArm(aL, false); armLRef = aL; }
      if (aR && aR !== armRRef) { wrapArm(aR, true); armRRef = aR; }
      if (armLRef && armRRef) U.fpHooked = 1;
    } catch (e) { ERR('hookFp', e); }
  }

  // ---- 3. Enemy Knockback Stagger (amplified on Combo Finisher Hit 3) ----
  function driveKnockbackStagger(dt) {
    var list = (typeof mobs !== 'undefined' && Array.isArray(mobs)) ? mobs : null;
    if (!list || !list.length) return;
    var hasP = (typeof P !== 'undefined' && P);
    var px = hasP ? P.x : 0, pz = hasP ? P.z : 0;

    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a || !a.g || !a.g.visible || !(a.hp > 0)) continue;
      if (a.__cwHp === undefined) { a.__cwHp = a.hp; a.__cwStag = 0; a.__cwHeavy = 1; }
      var pos = a.g.position;
      var dSq = (px - pos.x) * (px - pos.x) + (pz - pos.z) * (pz - pos.z);
      if (dSq > 784) { a.__cwHp = a.hp; continue; }

      if (a.hp < a.__cwHp - 0.01) {
        a.__cwStag = 1.0;
        a.__cwHeavy = (comboStep === 3 && dSq < 49) ? 1.55 : 1.0;
        U.staggers++;
      }
      a.__cwHp = a.hp;

      if (a.__cwStag > 0) {
        a.__cwStag = Math.max(0, a.__cwStag - dt * 3.1);
        var k = Math.sin(a.__cwStag * Math.PI) * a.__cwHeavy;
        a.g.rotation.x = -0.22 * k;
        a.g.rotation.z = Math.sin(a.__cwStag * 18) * 0.10 * k;
      } else if (a.g.rotation.x !== 0 || a.g.rotation.z !== 0) {
        if (Math.abs(a.g.rotation.x) < 0.45) a.g.rotation.x = 0;
        if (Math.abs(a.g.rotation.z) < 0.45) a.g.rotation.z = 0;
      }
    }
  }

  // ---- 4. Startled Bird Takeoffs & Graceful Banked Glides (Skulpter wildlife rigs) ----
  function driveBirdTakeoffs(dt, nowS) {
    var api = W.__scottishWildlife335;
    if (!api || !api.active || !api.active.length) return;
    var hasP = (typeof P !== 'undefined' && P);
    if (!hasP) return;
    var px = P.x, py = P.y, pz = P.z;
    var list = api.active;

    for (var i = 0; i < list.length; i++) {
      var rec = list[i];
      if (!rec || !rec.flying || !rec.parts || !rec.g) continue;
      var pos = rec.g.position;
      var dx = px - pos.x, dz = pz - pos.z, dy = py - pos.y;
      var dSq = dx * dx + dz * dz;

      if (dSq < 64 && Math.abs(dy) < 5 && (!rec.__cwTakeoffCd || nowS > rec.__cwTakeoffCd)) {
        rec.__cwTakeoffT = 1.15;
        rec.__cwTakeoffCd = nowS + 10;
        U.birdTakeoffs++;
      }

      if (rec.__cwTakeoffT && rec.__cwTakeoffT > 0) {
        rec.__cwTakeoffT = Math.max(0, rec.__cwTakeoffT - dt);
        var env = Math.sin(clamp(rec.__cwTakeoffT / 1.15, 0, 1) * Math.PI);
        var p = rec.parts;
        var rapid = Math.sin(nowS * 24 + i) * 0.95;
        if (p.wingL) p.wingL.rotation.z = rapid;
        if (p.wingR) p.wingR.rotation.z = -rapid;
        if (p.body) p.body.rotation.x = -0.32 * env; // steep climb pitch
        if (p.tail) p.tail.rotation.x = 0.38 * env;  // flared takeoff tail
      }
    }
  }

  var lastMs = 0, poll = 0;
  function tick(nowMs) {
    W.requestAnimationFrame(tick);
    if (isOff()) return;
    if ((typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started)) { lastMs = nowMs; return; }
    if (!lastMs) lastMs = nowMs;
    var dt = Math.min(0.08, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    var nowS = nowMs * 0.001;
    U.ticks++;

    if (!U.fpHooked && (++poll % 20 === 1)) tryHookFp();

    // Detect fresh swing -> advance 3-hit combo
    var st = 0;
    try { st = (typeof swingT !== 'undefined') ? (+swingT || 0) : 0; } catch (_) {}
    var kind = getHeldKind();
    if (st > lastSwingT + 0.04) {
      fidgetT = 0; stillT = 0;
      if (kind === 'sword' || kind === 'axe' || kind === 'empty') {
        comboStep = (comboWindowT > 0) ? ((comboStep % 3) + 1) : 1;
        comboWindowT = 0.95;
        comboDur = (comboStep === 3) ? 0.42 : 0.30;
        comboAnimT = comboDur;
        U.comboStep = comboStep;
      }
    }
    lastSwingT = st;
    if (comboWindowT > 0) {
      comboWindowT = Math.max(0, comboWindowT - dt);
      if (comboWindowT === 0) { comboStep = 0; U.comboStep = 0; }
    }
    if (comboAnimT > 0) comboAnimT = Math.max(0, comboAnimT - dt);

    // Detect loch plunge / water emergence
    var inW = false;
    try {
      inW = !!(typeof inWater !== 'undefined' && inWater) || !!(typeof swimming !== 'undefined' && swimming);
    } catch (_) {}
    if (inW && !wasInWater) {
      diveT = 1.0;
      emergeT = 0;
      fidgetT = 0;
      try {
        if (typeof P !== 'undefined' && P) {
          triggerSplash(P.x, P.y + 0.2, P.z, clamp(Math.abs(P.vy || 3) / 4.5, 0.7, 1.7));
        }
      } catch (e) { ERR('splash', e); }
    } else if (!inW && wasInWater) {
      emergeT = 1.0;
      diveT = 0;
    }
    wasInWater = inW;
    if (diveT > 0) diveT = Math.max(0, diveT - dt * 2.2);
    if (emergeT > 0) emergeT = Math.max(0, emergeT - dt * 2.6);

    // Detect calm standing still -> occasional natural weapon/hand idle fidget
    try {
      if (typeof P !== 'undefined' && P) {
        if (lastPx === null) { lastPx = P.x; lastPz = P.z; }
        var moved = Math.abs(P.x - lastPx) + Math.abs(P.z - lastPz);
        lastPx = P.x; lastPz = P.z;
        if (moved < 0.004 && !inW && P.onGround && comboAnimT <= 0) {
          stillT += dt;
          if (stillT > fidgetCd && fidgetT <= 0) {
            fidgetKind = (kind === 'sword') ? 'blade' : ((kind === 'pick' || kind === 'axe' || kind === 'shovel') ? 'heft' : 'hands');
            fidgetT = 1.0;
            stillT = 0;
            fidgetCd = 6.5 + (U.ticks % 4);
            U.idleFidget = fidgetKind;
          }
        } else {
          stillT = 0;
          if (fidgetT > 0) fidgetT = Math.max(0, fidgetT - dt * 4);
        }
      }
    } catch (_) {}
    if (fidgetT > 0) {
      fidgetT = Math.max(0, fidgetT - dt * 0.85);
      if (fidgetT === 0) U.idleFidget = 'none';
    }

    try { stepSplashPool(dt); } catch (e) { ERR('splashStep', e); }
    try { driveKnockbackStagger(dt); } catch (e) { ERR('stagger', e); }
    try { driveBirdTakeoffs(dt, nowS); } catch (e) { ERR('birds', e); }
  }

  if (typeof W.requestAnimationFrame === 'function') {
    W.requestAnimationFrame(tick);
  }
})(typeof window !== 'undefined' ? window : this);
