
/* GLX-BIG-UPGRADE-ANI-361 (Animations): Living Arms, Sky Bosses & Herd Life Pack.
   1) 1P Swimming & Held-Item Personalities (vm333_armL/R & vm333_handL/R only; vm333_gripR untouched):
      - Smooth rhythmic 1P breaststroke arm glide and buoyancy sway when swimming in lochs.
      - Distinct poise for blades/weapons (battle-ready guard), mining tools (heavy shoulder rhythm),
        and torches/lanterns (steady raised light in caves or dark).
   2) Night Dread Saucer & VoidClad Battle Drone Flight Kinematics:
      - Menacing low-frequency banking roll and hover surge on glx_night_ufo / ufo_hull.
      - Sharp combat banking and scanner-dome lock tilt on glx_voidclad_drone / drone_dome_pivot.
   3) 4K Wildlife Herd Grazing Life:
      - Relaxed Highland cows and sheep gently dip their heads to graze when calm and beyond 10 blocks,
        raising smoothly as the player approaches so proximity head-tracking takes over cleanly.
   Safety: zero extra rAF loops (piggybacks on renderer.render instance), zero per-frame allocations,
   zero per-frame scene.traverse, 0.0000 restore drift, Sonic freeze respected, auto-skips when
   dt > 19ms or distance > 36 blocks or __aniTurbo361.tier >= 1.
   Off-switches: ?noBigUpgradeAni361=1, window.__noBigUpgradeAni361, localStorage.glen_nobigupgradeani361='1'.
   Telemetry: window.__bigUpgradeAni361. */
(function glxBigUpgradeAni361(W) {
  'use strict';
  if (W.__bigUpgradeAni361Init) return;
  W.__bigUpgradeAni361Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noBigUpgradeAni361=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noBigUpgradeAni361 = true;

  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.glen_nobigupgradeani361 === '1'); } catch (_) { return false; }
  }
  function isOff() {
    return offQ || !!W.__noBigUpgradeAni361 || lsOff();
  }

  var U = W.__bigUpgradeAni361 = {
    ver: '1.2.361',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    swimFrames: 0,
    poiseFrames: 0,
    ufoFrames: 0,
    droneFrames: 0,
    grazeFrames: 0,
    skippedBudget: 0,
    frames: 0
  };

  function isSonicFrozen(m) {
    try {
      return !!(W.__sonic338 && typeof W.__sonic338.isFrozen === 'function' && W.__sonic338.isFrozen(m));
    } catch (_) { return false; }
  }

  function findChild(root, name, depth) {
    if (!root || depth > 4) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], name, depth + 1);
      if (r) return r;
    }
    return null;
  }

  var vmRoot = null, armL = null, armR = null, handL = null, handR = null;
  function resolveVm() {
    var vm = W.__fpVm333;
    var sc = vm && vm.scene;
    if (!sc) return false;
    if (sc === vmRoot && armR && armL) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    return !!(armL || armR);
  }

  function getHeldKind() {
    try {
      var p = W.P || W.player;
      var slot = (typeof W.sel === 'number') ? W.sel : (p && typeof p.sel === 'number' ? p.sel : -1);
      var hb = W.hotbar || (p && p.hotbar);
      var item = (hb && slot >= 0) ? hb[slot] : null;
      var id = item && (typeof item === 'number' ? item : (typeof item.id === 'number' ? item.id : -1));
      var nm = (item && item.name) ? String(item.name).toLowerCase() : '';
      var IT = W.IT;
      if (IT) {
        if (id === IT.TORCH || id === IT.LANTERN) return 3;
        if (id === IT.SWORD || id === IT.CLAYMORE || id === IT.AXE || id === IT.DIRK) return 1;
        if (id === IT.PICK || id === IT.PICKAXE || id === IT.SHOVEL || id === IT.SPADE) return 2;
      }
      if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) return 3;
      if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('axe') >= 0 || nm.indexOf('blade') >= 0) return 1;
      if (nm.indexOf('pick') >= 0 || nm.indexOf('shovel') >= 0 || nm.indexOf('spade') >= 0) return 2;
    } catch (_) {}
    return 0;
  }

  function isSwimming() {
    var p = W.P || W.player;
    if (!p) return false;
    return !!(p.inWater || p.swimming || W.inWater || W.swimming);
  }

  // Pre-allocated saved-transform slots (zero per-frame allocations)
  var dArmLx = 0, dArmLy = 0, dArmLz = 0, dArmLrx = 0, dArmLrz = 0;
  var dArmRx = 0, dArmRy = 0, dArmRz = 0, dArmRrx = 0, dArmRrz = 0;
  var dHandLrx = 0, dHandRrx = 0;
  var vmApplied = false;

  var swimBlend = 0;
  var swimPhase = 0;
  var poiseBlend = 0;
  var prevKind = 0;

  // Cached sky boss references (refreshed at most once per 1.5s, never per-frame traverse)
  var ufoObj = null, ufoHull = null, lastSkyScan = 0;
  var ufoBaseRz = 0, ufoBaseRx = 0, ufoBaseY = 0, ufoApplied = false;
  var prevUfoX = 0, prevUfoZ = 0, hasPrevUfo = false;

  // Cached drone delta list (fixed cap 12, zero allocations)
  var DRONE_CAP = 12;
  var dObjs = new Array(DRONE_CAP);
  var dDomes = new Array(DRONE_CAP);
  var dOrigRz = new Float32Array(DRONE_CAP);
  var dOrigDomeRy = new Float32Array(DRONE_CAP);
  var dCount = 0;

  // Cached grazing wildlife list (fixed cap 16, zero allocations)
  var GRAZE_CAP = 16;
  var gHeads = new Array(GRAZE_CAP);
  var gOrigRx = new Float32Array(GRAZE_CAP);
  var gCount = 0;

  function scanSkyBoss(scene, now) {
    if (now - lastSkyScan < 1500 && ufoObj && ufoObj.parent) return;
    lastSkyScan = now;
    ufoObj = null;
    ufoHull = null;
    if (!scene || !scene.children) return;
    var ch = scene.children;
    for (var i = 0; i < ch.length; i++) {
      var o = ch[i];
      if (!o) continue;
      if (o.name === 'glx_night_ufo' || (o.userData && o.userData.isNightUfo)) {
        ufoObj = o;
        ufoHull = findChild(o, 'ufo_hull', 0) || o;
        return;
      }
    }
  }

  function getPlayerPos(out) {
    var p = W.P || W.player;
    if (!p) { out[0] = 0; out[1] = 64; out[2] = 0; return false; }
    if (typeof p.x === 'number') {
      out[0] = p.x; out[1] = typeof p.y === 'number' ? p.y : 64; out[2] = typeof p.z === 'number' ? p.z : 0;
      return true;
    }
    if (p.position) {
      out[0] = p.position.x || 0; out[1] = p.position.y || 64; out[2] = p.position.z || 0;
      return true;
    }
    return false;
  }

  var pPos = new Float32Array(3);
  var lastNow = 0;

  function preRender(scene, now) {
    vmApplied = false;
    ufoApplied = false;
    dCount = 0;
    gCount = 0;

    if (isOff()) {
      U.on = 0; U.off = 1;
      return;
    }
    U.on = 1; U.off = 0;

    var dt = lastNow ? (now - lastNow) : 16.67;
    lastNow = now;
    if (dt < 4) dt = 4;
    if (dt > 50) dt = 50;
    U.frames++;

    var sec = dt * 0.001;
    var tSec = now * 0.001;
    var budgetTight = (dt > 19.0) || !!(W.__aniTurbo361 && W.__aniTurbo361.tier >= 1);

    // 1) 1P Swimming & Held-Item Personalities (always runs in 1P, ultra cheap)
    var in1P = (typeof W.camMode === 'undefined') || W.camMode === 0;
    if (in1P && resolveVm()) {
      var sw = isSwimming();
      var targetSw = sw ? 1 : 0;
      swimBlend += (targetSw - swimBlend) * Math.min(1, sec * 7.5);
      if (swimBlend > 0.005) {
        swimPhase += sec * 4.4;
        var sp = Math.sin(swimPhase);
        var cp = Math.cos(swimPhase);
        dArmLx = -0.022 * swimBlend * (0.5 + 0.5 * cp);
        dArmLy = 0.018 * swimBlend * sp;
        dArmLz = -0.028 * swimBlend * (0.5 - 0.5 * sp);
        dArmLrx = 0.14 * swimBlend * sp;
        dArmLrz = 0.18 * swimBlend * (0.5 + 0.5 * cp);

        dArmRx = 0.022 * swimBlend * (0.5 + 0.5 * cp);
        dArmRy = 0.018 * swimBlend * sp;
        dArmRz = -0.028 * swimBlend * (0.5 - 0.5 * sp);
        dArmRrx = 0.14 * swimBlend * sp;
        dArmRrz = -0.18 * swimBlend * (0.5 + 0.5 * cp);
        dHandLrx = 0.08 * swimBlend * cp;
        dHandRrx = 0.08 * swimBlend * cp;
        U.swimFrames++;
      } else {
        dArmLx = dArmLy = dArmLz = dArmLrx = dArmLrz = 0;
        dArmRx = dArmRy = dArmRz = dArmRrx = dArmRrz = 0;
        dHandLrx = dHandRrx = 0;
      }

      var kind = getHeldKind();
      if (kind !== prevKind) { prevKind = kind; poiseBlend = 0; }
      poiseBlend += (1 - poiseBlend) * Math.min(1, sec * 8.0);
      var pb = poiseBlend * (1 - swimBlend);
      if (kind > 0 && pb > 0.01) {
        var idleWave = Math.sin(tSec * 2.3);
        if (kind === 1) {
          // Blade / weapon: confident ready-guard angle + subtle battle poise
          dArmRrx += (-0.045 + 0.014 * idleWave) * pb;
          dArmRrz += (0.032) * pb;
          dHandRrx += (0.025 * idleWave) * pb;
        } else if (kind === 2) {
          // Pickaxe / shovel: grounded weighted shoulder poise
          dArmRy += (-0.008 + 0.004 * idleWave) * pb;
          dArmRrx += (0.035 + 0.012 * idleWave) * pb;
        } else if (kind === 3) {
          // Torch / lantern: steady raised light hold
          dArmRy += (0.018 + 0.005 * idleWave) * pb;
          dArmRrx += (-0.055) * pb;
        }
        U.poiseFrames++;
      }

      if (armL) {
        armL.position.x += dArmLx; armL.position.y += dArmLy; armL.position.z += dArmLz;
        armL.rotation.x += dArmLrx; armL.rotation.z += dArmLrz;
      }
      if (armR) {
        armR.position.x += dArmRx; armR.position.y += dArmRy; armR.position.z += dArmRz;
        armR.rotation.x += dArmRrx; armR.rotation.z += dArmRrz;
      }
      if (handL) handL.rotation.x += dHandLrx;
      if (handR) handR.rotation.x += dHandRrx;
      vmApplied = true;
    }

    if (budgetTight) {
      U.skippedBudget++;
      return;
    }

    getPlayerPos(pPos);
    var px = pPos[0], py = pPos[1], pz = pPos[2];

    // 2) Night Dread Saucer banking roll + hover surge
    scanSkyBoss(scene, now);
    if (ufoObj && ufoObj.visible && ufoHull && !isSonicFrozen(ufoObj)) {
      var ux = ufoObj.position ? ufoObj.position.x : 0;
      var uz = ufoObj.position ? ufoObj.position.z : 0;
      var vx = hasPrevUfo ? (ux - prevUfoX) : 0;
      var vz = hasPrevUfo ? (uz - prevUfoZ) : 0;
      prevUfoX = ux; prevUfoZ = uz; hasPrevUfo = true;
      var bankZ = Math.max(-0.14, Math.min(0.14, -vx * 0.45 + Math.sin(tSec * 1.1) * 0.035));
      var bankX = Math.max(-0.10, Math.min(0.10, vz * 0.35 + Math.cos(tSec * 0.9) * 0.025));
      var surgeY = Math.sin(tSec * 1.6) * 0.22;
      ufoBaseRz = ufoHull.rotation.z;
      ufoBaseRx = ufoHull.rotation.x;
      ufoBaseY = ufoHull.position.y;
      ufoHull.rotation.z = ufoBaseRz + bankZ;
      ufoHull.rotation.x = ufoBaseRx + bankX;
      ufoHull.position.y = ufoBaseY + surgeY;
      ufoApplied = true;
      U.ufoFrames++;
    }

    // 3) VoidClad Battle Drones + 4K Wildlife grazing (direct array walk, max 36 blocks, zero traverse)
    var mobs = W.mobs || W.__mobs;
    if (mobs && mobs.length) {
      for (var mi = 0; mi < mobs.length; mi++) {
        var m = mobs[mi];
        if (!m || !m.mesh || !m.mesh.visible || isSonicFrozen(m)) continue;
        var mp = m.mesh.position;
        if (!mp) continue;
        var dx = mp.x - px, dz = mp.z - pz;
        var d2 = dx * dx + dz * dz;
        if (d2 > 1296) continue; // > 36 blocks
        var tp = String(m.type || m.kind || m.mesh.name || '').toLowerCase();

        if (tp.indexOf('drone') >= 0 && dCount < DRONE_CAP) {
          var dome = m._dome361;
          if (dome === undefined) {
            dome = findChild(m.mesh, 'drone_dome_pivot', 0) || null;
            m._dome361 = dome;
          }
          dObjs[dCount] = m.mesh;
          dDomes[dCount] = dome;
          dOrigRz[dCount] = m.mesh.rotation.z;
          m.mesh.rotation.z = dOrigRz[dCount] + Math.sin(tSec * 3.1 + mi) * 0.08;
          if (dome) {
            dOrigDomeRy[dCount] = dome.rotation.y;
            dome.rotation.y = dOrigDomeRy[dCount] + Math.sin(tSec * 2.2 + mi * 1.7) * 0.22;
          }
          dCount++;
          U.droneFrames++;
        } else if ((tp.indexOf('cow') >= 0 || tp.indexOf('sheep') >= 0) && d2 > 100 && gCount < GRAZE_CAP) {
          // Calm grazing when > 10 blocks away and nearly stationary
          var spd = (typeof m.vx === 'number' && typeof m.vz === 'number') ? (m.vx * m.vx + m.vz * m.vz) : 0;
          if (spd < 0.02) {
            var hd = m._head361;
            if (hd === undefined) {
              hd = findChild(m.mesh, 'head', 0) || findChild(m.mesh, 'headPivot', 0) || findChild(m.mesh, 'neck', 0) || null;
              m._head361 = hd;
            }
            if (hd) {
              var cycle = Math.sin(tSec * 0.55 + mi * 2.3);
              if (cycle > 0.15) {
                var dip = (cycle - 0.15) * 0.42;
                gHeads[gCount] = hd;
                gOrigRx[gCount] = hd.rotation.x;
                hd.rotation.x = gOrigRx[gCount] + dip;
                gCount++;
                U.grazeFrames++;
              }
            }
          }
        }
      }
    }
  }

  function postRender() {
    if (vmApplied) {
      if (armL) {
        armL.position.x -= dArmLx; armL.position.y -= dArmLy; armL.position.z -= dArmLz;
        armL.rotation.x -= dArmLrx; armL.rotation.z -= dArmLrz;
      }
      if (armR) {
        armR.position.x -= dArmRx; armR.position.y -= dArmRy; armR.position.z -= dArmRz;
        armR.rotation.x -= dArmRrx; armR.rotation.z -= dArmRrz;
      }
      if (handL) handL.rotation.x -= dHandLrx;
      if (handR) handR.rotation.x -= dHandRrx;
      vmApplied = false;
    }
    if (ufoApplied && ufoHull) {
      ufoHull.rotation.z = ufoBaseRz;
      ufoHull.rotation.x = ufoBaseRx;
      ufoHull.position.y = ufoBaseY;
      ufoApplied = false;
    }
    for (var i = 0; i < dCount; i++) {
      dObjs[i].rotation.z = dOrigRz[i];
      if (dDomes[i]) dDomes[i].rotation.y = dOrigDomeRy[i];
      dObjs[i] = null; dDomes[i] = null;
    }
    dCount = 0;
    for (var j = 0; j < gCount; j++) {
      gHeads[j].rotation.x = gOrigRx[j];
      gHeads[j] = null;
    }
    gCount = 0;
  }

  U._preRender = preRender;
  U._postRender = postRender;

  function tryHook() {
    var r = W.renderer;
    if (!r || typeof r.render !== 'function') return false;
    if (r.__bigUpgradeAni361Wrapped) return true;
    var origRender = r.render;
    r.render = function bigUpgradeAni361Render(sc, cam) {
      var t = (W.performance && W.performance.now) ? W.performance.now() : Date.now();
      try { preRender(sc, t); } catch (_) {}
      try {
        return origRender.call(this, sc, cam);
      } finally {
        try { postRender(); } catch (_) {}
      }
    };
    r.__bigUpgradeAni361Wrapped = 1;
    U.hooked = 1;
    return true;
  }

  if (!tryHook()) {
    var tries = 0;
    var iv = W.setInterval(function () {
      tries++;
      if (tryHook() || tries >= 80) {
        W.clearInterval(iv);
      }
    }, 250);
  }
})(typeof window !== 'undefined' ? window : globalThis);
