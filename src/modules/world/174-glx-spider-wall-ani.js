
/* GLX-SPIDER-WALL-ANI (v1.2.336): Additive wall-crawling scuttle & web-spinning pause animation
   for cave spiders (kind 'spider' and 'nspider', compatible with Modelz's shrunk cave spider pass).
   Off-switch: ?noSpiderWallAni=1 or window.__noSpiderWallAni = true.
   Zero per-frame allocations, zero per-frame scene.traverse. */
(function glxSpiderWallAni(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noSpiderWallAni=1') >= 0;
  if (offQ) W.__noSpiderWallAni = true;
  var isOff = function () { return offQ || !!W.__noSpiderWallAni; };

  var U = W.__spiderWallAni = {
    ver: '1.2.336',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    hooked: 0,
    activeSpiders: 0,
    wallFrames: 0,
    spinFrames: 0,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 180);
  };

  function hasSolid(x, y, z) {
    try {
      if (typeof solid === 'function') return !!solid(x, y, z);
      if (typeof W.solid === 'function') return !!W.solid(x, y, z);
    } catch (_) {}
    return false;
  }

  // Find nearest adjacent vertical cave wall normal (nx, nz) without allocating objects
  var wNx = 0, wNz = 0;
  function findWall(px, py, pz) {
    var bx = Math.floor(px), by = Math.floor(py + 0.35), bz = Math.floor(pz);
    wNx = 0; wNz = 0;
    if (hasSolid(bx + 1, by, bz) && hasSolid(bx + 1, by + 1, bz)) { wNx = -1; return true; }
    if (hasSolid(bx - 1, by, bz) && hasSolid(bx - 1, by + 1, bz)) { wNx = 1; return true; }
    if (hasSolid(bx, by, bz + 1) && hasSolid(bx, by + 1, bz + 1)) { wNz = -1; return true; }
    if (hasSolid(bx, by, bz - 1) && hasSolid(bx, by + 1, bz - 1)) { wNz = 1; return true; }
    return false;
  }

  function animateSpider(a, dt) {
    if (!a || !a.g || !a.rig) return;
    var p = a.g.position;
    if (!p) return;

    var inCave = !!a.cave || (typeof caveK !== 'undefined' && caveK > 0.25);
    var nearWall = findWall(p.x, p.y, p.z);
    var onWall = !!a.climb || !!a.onWall || (inCave && nearWall && !a.aggro && !a.vic);

    // Periodic still web-spinning pause when calm near a cave wall/corner (or if Modelz flags spinning)
    if (a.__swSpinT === undefined) {
      a.__swSpinT = 0;
      a.__swCool = 3.0 + Math.random() * 5.0;
      a.__swWallK = 0;
      a.__swSpinK = 0;
      a.__swPhase = Math.random() * 6.283;
    }

    var externalSpin = !!(a.spinning || a.webSpin || a.state === 'web' || a.state === 'spin');
    var aggro = !!(a.aggro > 0 || a.vic || a.slam);

    if (aggro) {
      a.__swSpinT = 0;
      a.__swCool = 4.0;
    } else if (externalSpin) {
      a.__swSpinT = Math.max(a.__swSpinT, 0.5);
    } else if (a.__swSpinT > 0) {
      a.__swSpinT -= dt;
      if (a.__swSpinT <= 0) a.__swCool = 6.0 + Math.random() * 7.0;
    } else if (inCave && nearWall) {
      a.__swCool -= dt;
      if (a.__swCool <= 0) {
        a.__swSpinT = 3.5 + Math.random() * 3.5;
      }
    }

    var isSpinning = !aggro && (externalSpin || a.__swSpinT > 0);
    if (isSpinning) {
      // Hold spider steady while weaving silk
      a.moving = false;
      if (a.timer !== undefined && a.timer < 0.25) a.timer = 0.4;
      if (onWall) {
        a.vy = 0;
        a.onGround = false;
      }
    }

    var blend = Math.min(1, dt * 8);
    a.__swWallK += ((onWall ? 1 : 0) - a.__swWallK) * blend;
    a.__swSpinK += ((isSpinning ? 1 : 0) - a.__swSpinK) * blend;

    var wallK = a.__swWallK;
    var spinK = a.__swSpinK;
    if (wallK > 0.15) U.wallFrames++;
    if (spinK > 0.15) U.spinFrames++;

    // Advance smooth motion phase
    var speedRate = isSpinning ? 5.2 : (onWall ? 14.5 : 8.5);
    a.__swPhase += dt * speedRate;
    var ph = a.__swPhase;

    // Align spider rig cleanly against cave wall when climbing or clinging
    if (wallK > 0.01) {
      var targetPitch = -1.32 * wallK;
      var weaveRoll = spinK * Math.sin(ph * 0.85) * 0.16;
      var weaveBob = spinK * Math.sin(ph * 1.7) * 0.035;
      a.rig.rotation.x = a.rig.rotation.x * (1 - wallK) + targetPitch + spinK * Math.sin(ph * 0.9) * 0.08;
      a.rig.rotation.z = weaveRoll;
      a.rig.position.y += wallK * 0.12 + weaveBob;
    } else if (spinK > 0.01) {
      a.rig.rotation.x = spinK * (0.14 + Math.sin(ph * 1.1) * 0.07);
      a.rig.rotation.z = spinK * Math.sin(ph * 0.75) * 0.10;
    }

    // Drive night-spider 8-leg rig (nsLegs)
    var ns = a.nsLegs;
    if (ns && ns.length) {
      for (var i = 0; i < ns.length; i++) {
        var L = ns[i];
        if (!L || !L.yaw || !L.up || !L.kn) continue;
        if (spinK > 0.05) {
          // Front & mid legs brace firmly; rear pair (k === 3) strokes silk in figure-8
          if (L.k === 3) {
            var sp = ph + (L.s > 0 ? 0 : Math.PI);
            L.yaw.rotation.y = L.y0 + Math.sin(sp) * 0.42 * L.s * spinK;
            L.up.rotation.z = 0.72 + Math.cos(sp) * 0.34 * spinK;
            L.kn.rotation.z = -1.85 - Math.sin(sp * 2) * 0.28 * spinK;
          } else {
            var brace = Math.sin(ph * 0.5 + L.k) * 0.04 * spinK;
            L.yaw.rotation.y = L.y0 + brace * L.s;
            L.up.rotation.z = 0.58 + (L.k === 0 ? 0.18 : 0.0) * spinK;
            L.kn.rotation.z = -2.05;
          }
        } else if (wallK > 0.05) {
          // Crisp alternating 8-leg wall-crawl scuttle
          var wp = ph + L.k * 0.95 + (L.s > 0 ? Math.PI : 0);
          var sw = Math.sin(wp) * 0.58 * wallK;
          var lf = Math.max(0, Math.cos(wp)) * 0.48 * wallK;
          L.yaw.rotation.y = L.y0 + sw * L.s;
          L.up.rotation.z = 0.62 + lf;
          L.kn.rotation.z = -1.88 - lf * 0.65;
        }
      }
    }

    // Drive mini cave-spider 8-leg rig (spLegs)
    var spL = a.spLegs;
    if (spL && spL.length) {
      for (var j = 0; j < spL.length; j++) {
        var hip = spL[j];
        if (!hip) continue;
        var k = j % 4;
        var side = j < 4 ? -1 : 1;
        if (spinK > 0.05 && k === 3) {
          var rp = ph + (side > 0 ? 0 : Math.PI);
          hip.rotation.z = Math.sin(rp) * 0.38 * spinK;
          hip.rotation.x = Math.cos(rp) * 0.22 * spinK;
        } else if (wallK > 0.05) {
          var cp = ph + k * 0.95 + (side > 0 ? Math.PI : 0);
          hip.rotation.z = Math.sin(cp) * 0.42 * wallK;
          hip.rotation.x = Math.max(0, Math.cos(cp)) * 0.25 * wallK;
        }
      }
    }
  }

  function install() {
    if (isOff() || U.hooked) return;
    if (typeof updateMobs !== 'function') return;
    try {
      var origUpdate = updateMobs;
      var wrapped = function (dt) {
        var res = origUpdate.apply(this, arguments);
        if (!isOff() && typeof mobs !== 'undefined' && mobs && mobs.length) {
          var count = 0;
          var stepDt = (dt > 0 && dt < 0.25) ? dt : 0.016;
          for (var i = 0; i < mobs.length; i++) {
            var a = mobs[i];
            if (!a || !(a.hp > 0)) continue;
            if (a.kind === 'spider' || a.kind === 'nspider') {
              count++;
              try { animateSpider(a, stepDt); } catch (e) { ERR('step', e); }
            }
          }
          U.activeSpiders = count;
        }
        return res;
      };
      wrapped.__glxSpiderWallAni = true;
      updateMobs = wrapped;
      U.hooked = 1;
    } catch (e) {
      ERR('install', e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  var tries = 0;
  var iv = setInterval(function () {
    install();
    if (U.hooked || ++tries > 60) clearInterval(iv);
  }, 500);
})(typeof window !== 'undefined' ? window : this);
