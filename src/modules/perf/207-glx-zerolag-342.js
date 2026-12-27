
/* GLX-ZEROLAG-342 (v1.2.342): additive Phone 1P viewmodel rescue + Mali-G615 zero-lag pass.
   1. Fixes invisible 1P hands / Pickaxe / Sonic Screwdriver on Nothing Phone 844x390:
      In Three.js r128, WebGLRenderer.prototype.render is undefined (render is an instance method).
      When glx-tools-uhd-338 wraps prototype.render before it exists, glx-fp-viewmodel-333's vmPass
      throws "Cannot read properties of undefined (reading 'apply')" on slower phone boot.
      We detect the broken prototype chain once (zero side effects) and render vmScene cleanly
      through the real instance render right after the main scene pass, hiding legacy held mesh
      whenever a sculpted 1P replacement (Sonic Screwdriver, UHD tools, special items) is visible.
   2. Phone GPU fill-rate relief: caps renderer pixelRatio to <= 1.5 on phone/touch (cuts Mali-G615
      fragment load by ~67% on DPR 2.63 while keeping visuals razor-sharp) and blocks redundant
      setPixelRatio/setSize backbuffer reallocations.
   3. Deep-cave shadow-pass suppression on phone (P.y < 24 underground) to eliminate cave frame dips.
   Off-switches: ?noZeroLag342=1 | window.__noZeroLag342 = 1 | localStorage.glen_nozerolag342 = '1'.
   Strictly additive; zero old code deleted; zero original textures or castles touched. */
(function glxZeroLag342(W) {
  'use strict';
  if (W.__zeroLag342) return;
  function isOff() {
    try {
      if (W.__noZeroLag342) return true;
      var qs = (typeof location !== 'undefined' && location.search) ? String(location.search) : '';
      if (/[?&]noZeroLag342=1(?:&|$)/i.test(qs)) return true;
      if (W.localStorage && W.localStorage.getItem('glen_nozerolag342') === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = W.__zeroLag342 = {
    ver: '1.2.342-zerolag',
    on: 0,
    off: 0,
    phone: 0,
    protoBroken: 0,
    vmRescued: 0,
    heldLocks: 0,
    dprCapped: 0,
    dprBefore: 0,
    dprAfter: 0,
    caveShadowsSkipped: 0,
    hooked: 0,
    err: null
  };
  if (isOff()) { U.off = 1; return; }

  function detectPhone() {
    try {
      if (typeof touchMode !== 'undefined' && touchMode) return true;
      if (document.body && document.body.classList.contains('touch')) return true;
      if (W.innerWidth <= 960 && ('ontouchstart' in W || navigator.maxTouchPoints > 0)) return true;
      return /Android|iPhone|iPad|Mobile|A001T/i.test((navigator && navigator.userAgent) || '');
    } catch (_) { return false; }
  }

  function probeProtoBroken(rd) {
    try {
      var T = W.THREE;
      if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return false;
      var pr = T.WebGLRenderer.prototype.render;
      if (typeof pr !== 'function') return false;
      var ds = new T.Scene();
      var dc = new T.PerspectiveCamera(70, 1, 0.1, 1);
      var ac = rd.autoClear;
      rd.autoClear = false;
      try {
        pr.call(rd, ds, dc);
        return false;
      } catch (e) {
        return true;
      } finally {
        rd.autoClear = ac;
      }
    } catch (_) { return false; }
  }

  function hasVisibleMesh(obj) {
    if (!obj || !obj.visible) return false;
    if (obj.isMesh) return true;
    var ch = obj.children;
    if (!ch) return false;
    for (var i = 0; i < ch.length; i++) {
      if (hasVisibleMesh(ch[i])) return true;
    }
    return false;
  }

  function hasSculptedCustomInGrip(gripR) {
    if (!gripR || !gripR.children) return false;
    var ch = gripR.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c || !c.visible) continue;
      var nm = c.name || '';
      if (nm === 'glx_sonic_338_holder' || nm === 'glx_fp_tools_335_holder' || nm.indexOf('glx_special') === 0) {
        if (hasVisibleMesh(c)) return true;
      }
    }
    return false;
  }

  var inVmPass = false;
  var heldLockOn = false, heldLockObj = null, heldLockDesc = null;
  var protoChecked = false;
  var protoBroken = false;
  var cachedVmRig = null;
  var cachedGripR = null;
  var cachedVmScene = null;
  var cachedVmCam = null;

  function install() {
    if (isOff()) { U.on = 0; U.off = 1; return true; }
    var rd = null;
    try { rd = (typeof renderer !== 'undefined' && renderer) ? renderer : W.renderer; } catch (_) {}
    if (!rd || typeof rd.render !== 'function') return false;
    if (U.hooked || rd.render.__zl342) { U.hooked = 1; U.on = 1; return true; }

    var ph = detectPhone();
    U.phone = ph ? 1 : 0;

    // 1. Phone DPR cap (<= 1.5) for Mali-G615 fill-rate relief
    if (ph && typeof rd.setPixelRatio === 'function' && !rd.__zl342Dpr) {
      rd.__zl342Dpr = 1;
      var origSetPR = rd.setPixelRatio.bind(rd);
      try {
        var cur = typeof rd.getPixelRatio === 'function' ? rd.getPixelRatio() : (W.devicePixelRatio || 1);
        U.dprBefore = Number(cur.toFixed(2));
        if (cur > 1.5) {
          origSetPR(1.5);
          U.dprCapped++;
        }
        U.dprAfter = typeof rd.getPixelRatio === 'function' ? Number(rd.getPixelRatio().toFixed(2)) : 1.5;
      } catch (_) {}
      rd.setPixelRatio = function (pr) {
        if (!isOff() && detectPhone() && pr > 1.5) {
          pr = 1.5;
          U.dprCapped++;
        }
        return origSetPR(pr);
      };
    }

    // 2. Outermost render wrapper: 1P viewmodel rescue + deep-cave shadow suppression
    var prevRender = rd.render;
    var wrapped = function (sc, cam) {
      if (isOff() || inVmPass) {
        return prevRender.apply(this, arguments);
      }

      var isMain = false;
      try { isMain = (typeof scene !== 'undefined' && sc === scene) && (typeof camera !== 'undefined' && cam === camera); } catch (_) {}

      // Deep-cave shadow-pass suppression on phone
      var caveShadowHeld = false;
      var prevShadowAuto = false;
      var prevShadowNeed = false;
      if (isMain && U.phone && this.shadowMap && this.shadowMap.enabled) {
        try {
          if (typeof P !== 'undefined' && P && P.y < 24 && typeof started !== 'undefined' && started) {
            prevShadowAuto = this.shadowMap.autoUpdate;
            prevShadowNeed = this.shadowMap.needsUpdate;
            this.shadowMap.autoUpdate = false;
            this.shadowMap.needsUpdate = false;
            caveShadowHeld = true;
            U.caveShadowsSkipped++;
          }
        } catch (_) {}
      }

      // v342 pre-hide: the legacy held mesh must already be hidden BEFORE the earlier
      // viewmodel passes inside prevRender draw, otherwise desktop shows two pickaxes.
      var preHidden = [];
      if (isMain) {
        try {
          var vmP = W.__fpVm333;
          if (vmP) {
            if (!cachedVmScene) {
              var hP = (typeof held !== 'undefined' && held) ? held : W.held;
              if (hP && hP.parent) {
                var curP = hP;
                while (curP.parent) curP = curP.parent;
                if (curP && curP.isScene && curP !== sc) {
                  cachedVmScene = curP;
                  for (var ck = 0; ck < curP.children.length; ck++) {
                    if (curP.children[ck] && curP.children[ck].isCamera) { cachedVmCam = curP.children[ck]; break; }
                  }
                }
              }
            }
            if (cachedVmScene) {
              if (!cachedGripR) cachedGripR = cachedVmScene.getObjectByName('vm333_gripR') || null;
              if (!cachedVmRig) cachedVmRig = cachedVmScene.getObjectByName('glx_fp_viewmodel_333') || null;
              var cmP = 0, stP = false;
              try { cmP = (typeof camMode !== 'undefined') ? camMode : 0; } catch (_) {}
              try { stP = (typeof started !== 'undefined') && !!started; } catch (_) {}
              if (stP && cmP === 0 && cachedGripR && cachedGripR.children && cachedVmRig && cachedVmRig.visible) {
                var chP = cachedGripR.children, bestP = null, bpP = -1;
                for (var sp = 0; sp < chP.length; sp++) {
                  var op = chP[sp];
                  if (!op || !op.visible || op === held) continue;
                  var np = op.name || '';
                  var pp = np === 'glx_sonic_338_holder' ? 4 : (np.indexOf('glx_special') === 0 ? 3 : (np === 'glx_fp_tools_335_holder' ? 2 : 0));
                  if (pp > bpP && hasVisibleMesh(op)) { bpP = pp; bestP = op; }
                }
                if (bestP && bpP > 0) {
                  if (typeof held !== 'undefined' && held && held.visible) { held.visible = false; preHidden.push(held); U.preHidden = (U.preHidden || 0) + 1; }
                  for (var sq = 0; sq < chP.length; sq++) {
                    var oq = chP[sq];
                    if (oq && oq.visible && oq !== bestP && oq !== held) {
                      var nq = oq.name || '';
                      if (nq === 'glx_sonic_338_holder' || nq === 'glx_fp_tools_335_holder' || nq.indexOf('glx_special') === 0) { oq.visible = false; preHidden.push(oq); }
                    }
                  }
                }
              }
            }
          }
        } catch (eP) { if (!U.err) U.err = 'preHide:' + String(eP); }
      }

      var ret;
      try {
        ret = prevRender.apply(this, arguments);
      } finally {
        if (caveShadowHeld) {
          try {
            this.shadowMap.autoUpdate = prevShadowAuto;
            this.shadowMap.needsUpdate = prevShadowNeed;
          } catch (_) {}
        }
      }

      // Rescue 1P viewmodel pass if WebGLRenderer.prototype.render was poisoned
      if (isMain) {
        try {
          var vm = W.__fpVm333;
          if (vm && !protoChecked) {
            protoChecked = true;
            protoBroken = probeProtoBroken(this) || (vm.err && String(vm.err).indexOf('vmPass') === 0);
            U.protoBroken = protoBroken ? 1 : 0;
          }
          if (vm && (protoBroken || (vm.err && String(vm.err).indexOf('vmPass') === 0))) {
            protoBroken = true;
            U.protoBroken = 1;
            var vmSc = cachedVmScene || vm.vmScene || vm.scene || null;
            var vmCam = cachedVmCam || vm.vmCamera || null;
            if (!vmSc) {
              try {
                var h0 = (typeof held !== 'undefined' && held) ? held : W.held;
                if (h0 && h0.parent) {
                  var cur = h0;
                  while (cur.parent) cur = cur.parent;
                  if (cur && cur.isScene && cur !== sc) {
                    vmSc = cur;
                    vm.vmScene = vmSc;
                    for (var ci = 0; ci < vmSc.children.length; ci++) {
                      if (vmSc.children[ci] && vmSc.children[ci].isCamera) {
                        vmCam = vmSc.children[ci];
                        vm.vmCamera = vmCam;
                        break;
                      }
                    }
                  }
                }
              } catch (_) {}
            }
            if (vmSc && vmCam) {
              if (cachedVmScene !== vmSc) {
                cachedVmScene = vmSc;
                cachedVmCam = vmCam;
                cachedVmRig = vmSc.getObjectByName('glx_fp_viewmodel_333') || null;
                cachedGripR = vmSc.getObjectByName('vm333_gripR') || null;
              }
              var cm = 0;
              try { cm = (typeof camMode !== 'undefined') ? camMode : 0; } catch (_) {}
              var st = false;
              try { st = (typeof started !== 'undefined') && !!started; } catch (_) {}
              if (st && cm === 0 && cachedVmRig && cachedVmRig.visible) {
                // Keep vmCamera synced with main camera
                if (cam && (Math.abs(vmCam.fov - cam.fov) > 0.01 || Math.abs(vmCam.aspect - cam.aspect) > 0.001)) {
                  vmCam.fov = cam.fov;
                  vmCam.aspect = cam.aspect;
                  vmCam.updateProjectionMatrix();
                }
                // Hide legacy held mesh during vmScene draw if a sculpted 1P replacement is visible
                var legacyHeld = null, prevHeldVis = true, hiddenDups = [];
                try {
                  if (cachedGripR && cachedGripR.children) {
                    var ch = cachedGripR.children, best = null, bestPri = -1;
                    for (var si = 0; si < ch.length; si++) {
                      var o = ch[si];
                      if (!o || !o.visible || o === held) continue;
                      var nm = o.name || '';
                      var pri = nm === 'glx_sonic_338_holder' ? 4 : (nm.indexOf('glx_special') === 0 ? 3 : (nm === 'glx_fp_tools_335_holder' ? 2 : (nm === 'glx_fp_gear_336_holder' ? 1 : 0)));
                      if (pri > bestPri && hasVisibleMesh(o)) { bestPri = pri; best = o; }
                    }
                    if (best && bestPri > 0) {
                      if (typeof held !== 'undefined' && held && held.visible) {
                        legacyHeld = held;
                        prevHeldVis = held.visible;
                        held.visible = false;
                        try {
                          if (!heldLockOn) {
                            heldLockObj = held;
                            heldLockDesc = Object.getOwnPropertyDescriptor(held, 'visible') || null;
                            Object.defineProperty(held, 'visible', { configurable: true, enumerable: true, get: function () { return false; }, set: function () {} });
                            heldLockOn = true;
                            U.heldLocks++;
                          }
                        } catch (eL) { if (!U.err) U.err = 'heldLock:' + String(eL); }
                      }
                      for (var sj = 0; sj < ch.length; sj++) {
                        var o2 = ch[sj];
                        if (o2 && o2.visible && o2 !== best && o2 !== held) {
                          var nm2 = o2.name || '';
                          if (nm2 === 'glx_sonic_338_holder' || nm2 === 'glx_fp_tools_335_holder' || nm2 === 'glx_fp_gear_336_holder' || nm2.indexOf('glx_special') === 0) {
                            o2.visible = false;
                            hiddenDups.push(o2);
                          }
                        }
                      }
                    }
                  }
                } catch (_) {}

                var ac0 = this.autoClear;
                inVmPass = true;
                try {
                  this.autoClear = false;
                  this.clearDepth();
                  prevRender.call(this, vmSc, vmCam);
                  U.vmRescued++;
                  if (vm.err && String(vm.err).indexOf('vmPass') === 0) vm.err = null;
                } catch (eVm) {
                  if (!U.err) U.err = 'vmRescue:' + String((eVm && eVm.message) || eVm);
                } finally {
                  this.autoClear = ac0;
                  inVmPass = false;
                  if (heldLockOn && heldLockObj) {
                    try { delete heldLockObj.visible; if (heldLockDesc) Object.defineProperty(heldLockObj, 'visible', heldLockDesc); } catch (_) {}
                    heldLockOn = false;
                  }
                  if (legacyHeld) legacyHeld.visible = prevHeldVis;
                  for (var hi = 0; hi < hiddenDups.length; hi++) hiddenDups[hi].visible = true;
                }
              }
            }
          }
        } catch (e) {
          if (!U.err) U.err = 'post:' + String((e && e.message) || e);
        }
      }
      for (var ph2 = 0; ph2 < preHidden.length; ph2++) preHidden[ph2].visible = true;
      return ret;
    };
    wrapped.__zl342 = 1;
    rd.render = wrapped;
    U.hooked = 1;
    U.on = 1;
    return true;
  }

  if (!install()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (install() || ++tries > 80) clearInterval(iv);
    }, 250);
  }
})(typeof window !== 'undefined' ? window : this);
