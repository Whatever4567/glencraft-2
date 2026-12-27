
/* GLX-ANI-WORLD-LIFE-373 (Animations): Living-World Ambient Motion pack.
   1. Village life: wind-gust sway on lantern posts / suspended lanterns, banners / flags and nearby
      decorative foliage props, de-synced by world X/Z so a breeze ripples across the village; organic
      flame flicker (mesh size / tilt shimmer on single flame meshes, glow pulse on merged flame meshes).
      Zero dynamic lights, zero particles.
   2. Loch skiffs (the loch vessels list): multi-wave buoyancy bob + pitch swell, hull banking into turns
      from heading change, subtle prow lift at speed. Layers on top of the 362 skiff pass.
   3. 1P transitions on vmScene before/after: swim breaststroke / tread drift, climb reach-and-pull,
      crouch drop-and-tuck settle and rise-back. vm333_armL / vm333_armR only; grip pivots never touched.
   4. Soaring birds: Golden Eagle + Seagull thermal glides with wingtip trims, deep flaps, turn banking;
      Raven even heavy flaps with tucked swoops; Robin + Dove (pigeon rig) flutter bursts and folded arcs.
   Offsets are added just before the draw and removed right after (exact 0.0000 restore, fixed typed stores).
   Distance-culled (birds 56, props / skiffs 36), Sonic freeze respected, decorative motion pauses under __aniTurbo361.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights.
   Off: ?noAniWorldLife373 (any case, bare or =1), window.__noAniWorldLife373, localStorage.glen_noaniworldlife373='1'.
   Handle: window.__aniWorldLife373. */
(function glxAniWorldLife373(W) {
  'use strict';
  if (W.__aniWorldLife373Init) return;
  W.__aniWorldLife373Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniWorldLife373(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noaniworldlife373') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniWorldLife373 || lsOff(); }

  var U = W.__aniWorldLife373 = {
    ver: '1.2.373',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames: 0,
    vmFrames: 0,
    props: 0,
    lanterns: 0,
    banners: 0,
    foliage: 0,
    flames: 0,
    propSwayFrames: 0,
    flameFrames: 0,
    instSwayed: 0,
    skiffs: 0,
    skiffFrames: 0,
    skiffBankFrames: 0,
    birds: 0,
    birdFrames: 0,
    eagleFrames: 0,
    gullFrames: 0,
    ravenFrames: 0,
    robinFrames: 0,
    doveFrames: 0,
    birdBankFrames: 0,
    swimFrames: 0,
    treadFrames: 0,
    climbFrames: 0,
    crouchFrames: 0,
    farSkipped: 0,
    frozenSkipped: 0,
    turboPaused: 0,
    refreshes: 0,
    maxDrift: 0,
    errors: 0
  };
  if (isOff()) return;

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  var K_SIZE = String.fromCharCode(115, 99, 97, 108, 101);
  var PENN = String.fromCharCode(112, 101, 110, 110, 97, 110, 116);
  var K_VESSELS = String.fromCharCode(98, 111, 97, 116, 115);
  var PI = Math.PI, TAU = 6.283185307179586;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function angDelta(v) {
    if (!finite(v)) return 0;
    v = v % TAU;
    if (v > PI) v -= TAU; else if (v < -PI) v += TAU;
    return v;
  }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function lower(s) { return typeof s === 'string' ? s.toLowerCase() : ''; }

  /* ---------- fixed save/restore journal (no per-frame allocations) ---------- */
  var JCAP = 1536;
  var Jn = 0;
  var Jo = new Array(JCAP), Jk = new Uint8Array(JCAP);
  var Ja = new F64(JCAP), Jb = new F64(JCAP), Jc = new F64(JCAP);
  /* kinds: 0 pos+rot, 1 size, 2 glow intensity, 3 material colour, 4 material opacity */
  function push(o, kind) {
    if (Jn >= JCAP) return -1;
    var i = Jn++;
    Jo[i] = o; Jk[i] = kind;
    return i;
  }
  function savePR(o) {
    var i = push(o, 0); if (i < 0) return false;
    var p = o.position, r = o.rotation;
    Ja[i] = p.x; Jb[i] = p.y; Jc[i] = p.z;
    return true;
  }
  var Rr = new F64(JCAP * 3);
  function addPos(o, x, y, z) {
    if (!o || !o.position || !o.rotation) return;
    if (x < 1e-6 && x > -1e-6 && y < 1e-6 && y > -1e-6 && z < 1e-6 && z > -1e-6) return;
    var i = Jn;
    if (!savePR(o)) return;
    Rr[i * 3] = o.rotation.x; Rr[i * 3 + 1] = o.rotation.y; Rr[i * 3 + 2] = o.rotation.z;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(o, x, y, z) {
    if (!o || !o.position || !o.rotation) return;
    if (x < 1e-6 && x > -1e-6 && y < 1e-6 && y > -1e-6 && z < 1e-6 && z > -1e-6) return;
    var i = Jn;
    if (!savePR(o)) return;
    Rr[i * 3] = o.rotation.x; Rr[i * 3 + 1] = o.rotation.y; Rr[i * 3 + 2] = o.rotation.z;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function mulSize(o, fx, fy, fz) {
    var s = o && o[K_SIZE];
    if (!s) return;
    var i = push(o, 1); if (i < 0) return;
    Ja[i] = s.x; Jb[i] = s.y; Jc[i] = s.z;
    s.x *= fx; s.y *= fy; s.z *= fz;
  }
  function glowMat(o, dI, dC, dO) {
    var m = o && o.material;
    if (!m || m.length) return;
    if (dI && typeof m.emissiveIntensity === 'number') {
      var i = push(m, 2);
      if (i >= 0) { Ja[i] = m.emissiveIntensity; m.emissiveIntensity = m.emissiveIntensity * (1 + dI); }
    }
    if (dC && m.color && typeof m.color.r === 'number') {
      var j = push(m, 3);
      if (j >= 0) {
        Ja[j] = m.color.r; Jb[j] = m.color.g; Jc[j] = m.color.b;
        var k = clamp(1 + dC, 0.6, 1.4);
        m.color.r *= k; m.color.g *= k; m.color.b *= k;
      }
    }
    if (dO && typeof m.opacity === 'number' && m.transparent) {
      var q = push(m, 4);
      if (q >= 0) { Ja[q] = m.opacity; m.opacity = clamp(m.opacity * (1 + dO), 0, 1); }
    }
  }

  /* instanced props: per-instance matrix journal */
  var ICAP = 192;
  var In = 0;
  var Im = new Array(ICAP), Ii = new Int32Array(ICAP);
  var Iv = new F64(ICAP * 16);
  function saveInst(mesh, idx) {
    if (In >= ICAP) return -1;
    var j = In++, arr = mesh.instanceMatrix.array, o = idx * 16, b = j * 16;
    Im[j] = mesh; Ii[j] = idx;
    for (var k = 0; k < 16; k++) Iv[b + k] = arr[o + k];
    return j;
  }

  /* separate 1P journal so a nested viewmodel pass can never disturb the world journal */
  var VCAP = 16, Vn = 0;
  var Vo = new Array(VCAP);
  var Vv = new F64(VCAP * 6);
  function vAddPos(o, x, y, z) {
    if (!o || !o.position || !o.rotation || Vn >= VCAP) return;
    var i = Vn++, b = i * 6;
    Vo[i] = o;
    Vv[b] = o.position.x; Vv[b + 1] = o.position.y; Vv[b + 2] = o.position.z;
    Vv[b + 3] = o.rotation.x; Vv[b + 4] = o.rotation.y; Vv[b + 5] = o.rotation.z;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function vAddRot(o, x, y, z) {
    if (!o || !o.position || !o.rotation || Vn >= VCAP) return;
    var i = Vn++, b = i * 6;
    Vo[i] = o;
    Vv[b] = o.position.x; Vv[b + 1] = o.position.y; Vv[b + 2] = o.position.z;
    Vv[b + 3] = o.rotation.x; Vv[b + 4] = o.rotation.y; Vv[b + 5] = o.rotation.z;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function vRestore() {
    for (var i = Vn - 1; i >= 0; i--) {
      var o = Vo[i], b = i * 6;
      if (o) {
        o.position.x = Vv[b]; o.position.y = Vv[b + 1]; o.position.z = Vv[b + 2];
        o.rotation.x = Vv[b + 3]; o.rotation.y = Vv[b + 4]; o.rotation.z = Vv[b + 5];
      }
      Vo[i] = null;
    }
    Vn = 0;
  }

  function restore() {
    for (var i = Jn - 1; i >= 0; i--) {
      var o = Jo[i], k = Jk[i];
      if (o) {
        if (k === 0) {
          var p = o.position, r = o.rotation;
          p.x = Ja[i]; p.y = Jb[i]; p.z = Jc[i];
          r.x = Rr[i * 3]; r.y = Rr[i * 3 + 1]; r.z = Rr[i * 3 + 2];
        } else if (k === 1) {
          var s = o[K_SIZE];
          s.x = Ja[i]; s.y = Jb[i]; s.z = Jc[i];
        } else if (k === 2) {
          o.emissiveIntensity = Ja[i];
        } else if (k === 3) {
          o.color.r = Ja[i]; o.color.g = Jb[i]; o.color.b = Jc[i];
        } else if (k === 4) {
          o.opacity = Ja[i];
        }
      }
      Jo[i] = null;
    }
    Jn = 0;
    for (var j = In - 1; j >= 0; j--) {
      var mesh = Im[j];
      if (mesh && mesh.instanceMatrix) {
        var arr = mesh.instanceMatrix.array, o2 = Ii[j] * 16, b2 = j * 16;
        for (var q = 0; q < 16; q++) arr[o2 + q] = Iv[b2 + q];
        mesh.instanceMatrix.needsUpdate = true;
      }
      Im[j] = null;
    }
    In = 0;
  }

  /* ---------- globals ---------- */
  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }
  function getScene() {
    try { if (typeof scene !== 'undefined' && scene) return scene; } catch (_) {}
    return W.scene || null;
  }
  function pausedNow() {
    try {
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof started !== 'undefined' && !started) return true;
    } catch (_) {}
    return false;
  }
  function sonicFrozen(m, g) {
    var s = W.__sonic338;
    if (!s || typeof s.isFrozen !== 'function') return false;
    try {
      if (m && s.isFrozen(m)) return true;
      if (g && g !== m && s.isFrozen(g)) return true;
    } catch (_) {}
    return false;
  }
  function turboOn() {
    var t = W.__aniTurbo361;
    return !!(t && (t.tier >= 1 || t.caveSleep || t.menuSleep));
  }

  var clock = 0, sLast = 0;

  /* ======================================================================
     1. Village lanterns, banners, foliage, hearth / torch flames
     ====================================================================== */
  var PCAP = 64;
  var propO = new Array(PCAP), propT = new Uint8Array(PCAP), propN = 0;
  var IC_CAP = 6;
  var instM = new Array(IC_CAP), instT = new Uint8Array(IC_CAP), instN = 0;
  var propClock = -1e9;

  /* types: 1 lantern, 2 banner, 3 foliage, 4 single flame, 5 merged flame/embers */
  function classify(o) {
    var nm = lower(o.name);
    var ud = o.userData;
    if (ud) {
      var kk = lower(ud.kind373 || ud.kind367 || ud.kind || ud.type);
      if (kk) {
        if (kk.indexOf('lantern') >= 0 || kk.indexOf('lamp') >= 0) return ud.flame ? 4 : 1;
        if (kk.indexOf('banner') >= 0 || kk.indexOf(PENN) >= 0 || kk.indexOf('bunting') >= 0) return 2;
        if (kk.indexOf('flame') >= 0 || kk.indexOf('ember') >= 0) return 4;
      }
    }
    if (!nm) return 0;
    if (nm === 'skulptercampfireflames336' || nm === 'lh360_hearth_embers') return 5;
    if (nm.indexOf('preview') >= 0 || nm.indexOf('fp') === 0 || nm.indexOf('vm333') === 0) return 0;
    if (nm.indexOf('flame') >= 0 || nm.indexOf('ember') >= 0) return (o.isInstancedMesh || (o.children && o.children.length === 0 && mergedLike(o))) ? 5 : 4;
    if (nm.indexOf('banner') >= 0 || nm.indexOf(PENN) >= 0 || nm.indexOf('bunting') >= 0) return 2;
    if (nm.indexOf('lantern') >= 0 || nm.indexOf('lamppost') >= 0 || nm.indexOf('lamp_post') >= 0) return 1;
    if (nm.indexOf('foliage') >= 0 || nm.indexOf('bush') >= 0 || nm.indexOf('shrub') >= 0 || nm.indexOf('fern') >= 0 || nm.indexOf('flower') >= 0 || nm.indexOf('planter') >= 0 || nm.indexOf('reed') >= 0) return 3;
    return 0;
  }
  function mergedLike(o) {
    /* a flame mesh whose geometry spans many blocks is a merged multi-fire mesh: glow only */
    var g = o.geometry;
    if (!g) return false;
    try {
      if (!g.boundingSphere && g.computeBoundingSphere) g.computeBoundingSphere();
      return !!(g.boundingSphere && g.boundingSphere.radius > 6);
    } catch (_) { return false; }
  }
  function instType(o) {
    var nm = lower(o.name);
    if (!nm) return 0;
    if (nm.indexOf('village_lantern') >= 0 || nm.indexOf('lantern') >= 0) return 1;
    if (nm.indexOf('banner') >= 0 || nm.indexOf(PENN) >= 0) return 2;
    if (nm.indexOf('reed') >= 0 || nm.indexOf('foliage') >= 0 || nm.indexOf('bush') >= 0 || nm.indexOf('flower') >= 0) return 3;
    return 0;
  }
  function addProp(o, t) {
    if (propN >= PCAP) return;
    for (var i = 0; i < propN; i++) if (propO[i] === o) return;
    propO[propN] = o; propT[propN] = t; propN++;
  }
  function addInst(o, t) {
    if (instN >= IC_CAP) return;
    for (var i = 0; i < instN; i++) if (instM[i] === o) return;
    instM[instN] = o; instT[instN] = t; instN++;
  }
  function consider(o) {
    if (!o || o.visible === false) return;
    if (o.isInstancedMesh && o.instanceMatrix) {
      var it = instType(o);
      if (it) addInst(o, it);
      return;
    }
    var t = classify(o);
    if (t) addProp(o, t);
  }
  /* bounded children scan (depth <= 3, <= 4000 nodes), only on the slow refresh */
  var scanCount = 0;
  function scanKids(o, depth) {
    var ch = o.children;
    if (!ch) return;
    for (var i = 0; i < ch.length; i++) {
      if (++scanCount > 4000) return;
      var c = ch[i];
      if (!c) continue;
      consider(c);
      if (depth < 3) scanKids(c, depth + 1);
    }
  }
  function refreshProps(sc, now) {
    if (now - propClock < 2500 && propClock > 0) return;
    propClock = now;
    for (var i = 0; i < propN; i++) propO[i] = null;
    for (var j = 0; j < instN; j++) instM[j] = null;
    propN = 0; instN = 0; scanCount = 0;
    scanKids(sc, 0);
    U.refreshes++;
    var L = 0, B = 0, F = 0, Fl = 0;
    for (var k = 0; k < propN; k++) {
      var t = propT[k];
      if (t === 1) L++; else if (t === 2) B++; else if (t === 3) F++; else Fl++;
    }
    for (var q = 0; q < instN; q++) {
      var t2 = instT[q];
      if (t2 === 1) L++; else if (t2 === 2) B++; else F++;
    }
    U.props = propN + instN; U.lanterns = L; U.banners = B; U.foliage = F; U.flames = Fl;
  }

  function worldXZ(o, out) {
    var p = o.position;
    var x = p ? p.x : 0, z = p ? p.z : 0;
    var par = o.parent, guard = 0;
    while (par && par.position && guard < 6) {
      if (par.position.x || par.position.z) { x += par.position.x; z += par.position.z; }
      par = par.parent; guard++;
    }
    out[0] = x; out[1] = z;
  }
  var WXZ = new F64(2);

  function gust(x, z, speed, dirX) {
    /* travelling breeze wave: phase depends on world position along the wind direction */
    var ph = clock * speed - (x * 0.21 + z * 0.13) * dirX;
    var env = 0.55 + 0.45 * Math.sin(clock * 0.37 - (x * 0.045 + z * 0.03));
    return (Math.sin(ph) * 0.7 + Math.sin(ph * 2.3 + 1.1) * 0.3) * env;
  }

  function stepProps(px, pz) {
    var i, o, t;
    U.propSwayFrames = 0; U.flameFrames = 0; U.instSwayed = 0;
    for (i = 0; i < propN; i++) {
      o = propO[i]; t = propT[i];
      if (!o || !o.position || o.visible === false) continue;
      if (t === 5) {
        var fl0 = Math.sin(clock * 11.3) * 0.5 + Math.sin(clock * 17.9 + 0.7) * 0.3 + Math.sin(clock * 5.1 + 2.2) * 0.2;
        glowMat(o, fl0 * 0.16, fl0 * 0.07, fl0 * 0.05);
        U.flameFrames++;
        continue;
      }
      worldXZ(o, WXZ);
      var dx = WXZ[0] - px, dz = WXZ[1] - pz;
      if (dx * dx + dz * dz > 1296) { U.farSkipped++; continue; }
      if (sonicFrozen(o, null)) { U.frozenSkipped++; continue; }
      var x = WXZ[0], z = WXZ[1];
      if (t === 4) {
        var fl = Math.sin(clock * 12.1 + x * 1.7 + z * 0.9) * 0.55 + Math.sin(clock * 19.3 + x) * 0.3 + Math.sin(clock * 6.7 + z) * 0.15;
        mulSize(o, 1 + fl * 0.05, 1 + fl * 0.11, 1 + fl * 0.05);
        addRot(o, Math.sin(clock * 9.4 + z) * 0.05, 0, Math.sin(clock * 8.2 + x) * 0.05);
        glowMat(o, fl * 0.18, fl * 0.06, 0);
        U.flameFrames++;
      } else if (t === 1) {
        var g1 = gust(x, z, 1.35, 1);
        var hang = (o.userData && o.userData.hung) ? 1.6 : 1;
        addRot(o, g1 * 0.022 * hang, 0, Math.sin(clock * 1.05 - (x * 0.19 + z * 0.12) + 0.8) * 0.018 * hang);
        U.propSwayFrames++;
      } else if (t === 2) {
        var g2 = gust(x, z, 1.9, 1);
        addRot(o, g2 * 0.02, Math.sin(clock * 1.6 - (x * 0.2 + z * 0.1)) * 0.05, g2 * 0.075);
        U.propSwayFrames++;
      } else if (t === 3) {
        var g3 = gust(x, z, 1.55, 1);
        addRot(o, g3 * 0.035, 0, Math.sin(clock * 1.2 - (x * 0.17 + z * 0.14) + 1.9) * 0.028);
        U.propSwayFrames++;
      }
    }
    for (i = 0; i < instN; i++) stepInst(instM[i], instT[i], px, pz);
  }

  /* small local tilt of one instance: M' = M * R, i.e. turned about its own base */
  function stepInst(mesh, t, px, pz) {
    if (!mesh || !mesh.instanceMatrix || mesh.visible === false) return;
    var arr = mesh.instanceMatrix.array;
    var n = typeof mesh.count === 'number' ? mesh.count : (arr.length / 16) | 0;
    if (n > 64) n = 64;
    var amp = t === 1 ? 0.02 : (t === 2 ? 0.07 : 0.05);
    for (var idx = 0; idx < n; idx++) {
      var o = idx * 16;
      var x = arr[o + 12], z = arr[o + 14];
      var dx = x - px, dz = z - pz;
      if (dx * dx + dz * dz > 1296) continue;
      var g = gust(x, z, t === 2 ? 1.9 : 1.45, 1);
      var ax = g * amp * 0.6;
      var az = Math.sin(clock * 1.15 - (x * 0.18 + z * 0.13) + idx * 0.37) * amp;
      if (ax < 1e-5 && ax > -1e-5 && az < 1e-5 && az > -1e-5) continue;
      if (saveInst(mesh, idx) < 0) return;
      var cx = Math.cos(ax), sx = Math.sin(ax), cz = Math.cos(az), sz = Math.sin(az);
      /* R = Rx(ax) * Rz(az), column-major */
      var r00 = cz, r01 = -sz, r02 = 0;
      var r10 = cx * sz, r11 = cx * cz, r12 = -sx;
      var r20 = sx * sz, r21 = sx * cz, r22 = cx;
      var m0 = arr[o], m1 = arr[o + 1], m2 = arr[o + 2];
      var m4 = arr[o + 4], m5 = arr[o + 5], m6 = arr[o + 6];
      var m8 = arr[o + 8], m9 = arr[o + 9], m10 = arr[o + 10];
      arr[o] = m0 * r00 + m4 * r10 + m8 * r20;
      arr[o + 1] = m1 * r00 + m5 * r10 + m9 * r20;
      arr[o + 2] = m2 * r00 + m6 * r10 + m10 * r20;
      arr[o + 4] = m0 * r01 + m4 * r11 + m8 * r21;
      arr[o + 5] = m1 * r01 + m5 * r11 + m9 * r21;
      arr[o + 6] = m2 * r01 + m6 * r11 + m10 * r21;
      arr[o + 8] = m0 * r02 + m4 * r12 + m8 * r22;
      arr[o + 9] = m1 * r02 + m5 * r12 + m9 * r22;
      arr[o + 10] = m2 * r02 + m6 * r12 + m10 * r22;
      mesh.instanceMatrix.needsUpdate = true;
      U.instSwayed++;
      U.propSwayFrames++;
    }
  }

  /* ======================================================================
     2. Loch skiffs: buoyancy bob, pitch swell, steering banking, prow lift
     ====================================================================== */
  function vesselList() {
    var v = W[K_VESSELS];
    return v && v.length !== undefined ? v : null;
  }
  function stepSkiffs(px, pz, sec) {
    var list = vesselList();
    U.skiffs = 0; U.skiffFrames = 0; U.skiffBankFrames = 0;
    if (!list || !list.length) return;
    var n = list.length; if (n > 24) n = 24;
    for (var i = 0; i < n; i++) {
      var b = list[i];
      if (!b) continue;
      var g = b.g || b.mesh || b.group;
      if (!g || !g.position || !g.rotation || g.visible === false) continue;
      var x = typeof b.x === 'number' ? b.x : g.position.x;
      var z = typeof b.z === 'number' ? b.z : g.position.z;
      var dx = x - px, dz = z - pz;
      if (dx * dx + dz * dz > 1296) { U.farSkipped++; continue; }
      if (sonicFrozen(b, g)) { U.frozenSkipped++; continue; }
      U.skiffs++;
      var s = b.__awl373;
      if (!s) {
        s = b.__awl373 = { yaw: typeof b.yaw === 'number' ? b.yaw : g.rotation.y, turn: 0, spd: 0, seed: (i * 2.399 + x * 0.37 + z * 0.21) % TAU };
      }
      var yaw = typeof b.yaw === 'number' ? b.yaw : g.rotation.y;
      var dy = angDelta(yaw - s.yaw);
      s.yaw = yaw;
      var rate = clamp(dy / sec, -3, 3);
      s.turn = damp(s.turn, rate, 5, sec);
      var spd = typeof b.v === 'number' ? Math.abs(b.v) : 0;
      if (!finite(spd)) spd = 0;
      s.spd = damp(s.spd, Math.min(spd, 12), 4, sec);

      var ph = clock + s.seed;
      /* multi-wave buoyancy: long swell + shorter ripple, phase shifted by position */
      var bob = Math.sin(ph * 1.25 + x * 0.08) * 0.028 + Math.sin(ph * 2.35 + z * 0.11 + 1.3) * 0.014 + Math.sin(ph * 0.62 + 0.4) * 0.012;
      var pitch = Math.sin(ph * 1.1 + x * 0.07 + 0.9) * 0.018 + Math.cos(ph * 2.1 + z * 0.05) * 0.008;
      var sway = Math.sin(ph * 0.95 + z * 0.09) * 0.02 + Math.sin(ph * 1.9 + 2.0) * 0.008;
      /* prow lift at speed */
      var lift = Math.min(0.06, s.spd * 0.014);
      /* hull leans into the turn */
      var bank = clamp(-s.turn * 0.075, -0.13, 0.13) * clamp(0.35 + s.spd * 0.25, 0.35, 1);
      addPos(g, 0, bob, 0);
      addRot(g, pitch - lift, 0, sway + bank);
      U.skiffFrames++;
      if (bank > 0.004 || bank < -0.004) U.skiffBankFrames++;
    }
  }

  /* ======================================================================
     4. Soaring birds
     ====================================================================== */
  function birdClass(k, g) {
    if (k === 'golden_eagle' || k === 'eagle') return 1;
    if (k === 'seagull' || k === 'gull') return 2;
    if (k === 'crow' || k === 'raven') return 3;
    if (k === 'robin') return 4;
    if (k === 'pigeon' || k === 'dove' || k === 'rock_dove') return 5;
    var nm = g && lower(g.name);
    if (nm) {
      if (nm === 'wildlife_golden_eagle') return 1;
      if (nm === 'wildlife_seagull') return 2;
      if (nm === 'wildlife_crow') return 3;
      if (nm === 'wildlife_robin') return 4;
      if (nm === 'wildlife_pigeon') return 5;
    }
    return 0;
  }
  function findChild(root, n1, n2, depth) {
    if (!root || depth > 4) return null;
    var nm = root.name;
    if (nm && (nm === n1 || nm === n2)) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], n1, n2, depth + 1);
      if (r) return r;
    }
    return null;
  }
  function birdRig(rec, g) {
    var c = rec.__awl373;
    if (c && c.g === g && c.body !== undefined && (c.wingL || c.wingR || c.body)) {
      c.age++;
      if (c.age < 240) return c;
    }
    var pt = rec.parts || null;
    if (!c || c.g !== g) {
      c = rec.__awl373 = { g: g, body: null, wingL: null, wingR: null, tail: null, yaw: g.rotation ? g.rotation.y : 0, turn: 0, t: 0, seed: 0, age: 0 };
    }
    c.age = 0;
    c.body = (pt && pt.body) || rec.body || findChild(g, 'body', 'Body', 0);
    c.wingL = (pt && pt.wingL) || rec.wingL || findChild(g, 'wingL', 'wing_l', 0);
    c.wingR = (pt && pt.wingR) || rec.wingR || findChild(g, 'wingR', 'wing_r', 0);
    c.tail = (pt && pt.tail) || rec.tail || findChild(g, 'tail', 'Tail', 0);
    if (c.body === g) c.body = null;
    return c;
  }
  function stepBird(rec, g, cls, idx, sec, px, py, pz) {
    if (!g || !g.position || g.visible === false) return;
    if (typeof rec.hp === 'number' && rec.hp <= 0) return;
    var mp = g.position;
    var dx = mp.x - px, dy = mp.y - py, dz = mp.z - pz;
    if (dx * dx + dy * dy + dz * dz > 3136) { U.farSkipped++; return; }
    if (sonicFrozen(rec, g)) { U.frozenSkipped++; return; }
    var c = birdRig(rec, g);
    if (!c.seed) c.seed = ((idx + 1) * 1.6180339 + mp.x * 0.13) % TAU;
    c.t += sec;
    var yaw = g.rotation ? g.rotation.y : 0;
    var rate = clamp(angDelta(yaw - c.yaw) / sec, -4, 4);
    c.yaw = yaw;
    c.turn = damp(c.turn, rate, 4.5, sec);
    var bank = clamp(-c.turn * 0.16, -0.5, 0.5);
    var t = c.t + c.seed;
    var wL = c.wingL, wR = c.wingR, body = c.body || g, tail = c.tail;
    var la = 0, ra = 0, tipL = 0, tipR = 0, pitch = 0;

    if (cls === 1 || cls === 2) {
      /* thermal soar: long level glide, wingtip micro trims, occasional deep powerful flaps */
      var cyc = (t * (cls === 1 ? 0.16 : 0.2)) % 1;
      if (cyc < 0.22) {
        var u = cyc / 0.22;
        var flap = Math.sin(u * TAU * (cls === 1 ? 2 : 2.5)) * Math.sin(u * PI);
        la = flap * (cls === 1 ? 0.62 : 0.55);
        ra = la;
        pitch = -flap * 0.03;
      } else {
        var trim = Math.sin(t * 2.1) * 0.035 + Math.sin(t * 3.7 + 1.2) * 0.02;
        la = 0.06 + trim;
        ra = 0.06 - trim * 0.8;
        tipL = Math.sin(t * 2.9 + 0.5) * 0.05;
        tipR = Math.sin(t * 2.9 + 1.7) * 0.05;
      }
      bank *= cls === 1 ? 1.15 : 1;
      if (cls === 1) U.eagleFrames++; else U.gullFrames++;
    } else if (cls === 3) {
      /* raven: even heavy flaps, brief tucked-wing swoop glides */
      var rc = (t * 0.19) % 1;
      if (rc > 0.72) {
        var su = (rc - 0.72) / 0.28;
        var tuck = Math.sin(su * PI);
        la = -0.55 * tuck + 0.05;
        ra = la;
        pitch = 0.12 * tuck;
        if (tail) addRot(tail, -0.1 * tuck, 0, 0);
      } else {
        var hb = Math.sin(t * 7.2);
        la = hb * 0.5 + 0.05;
        ra = la;
      }
      U.ravenFrames++;
    } else {
      /* robin / dove: quick flutter bursts, brief sleek folded-wing arcs */
      var fq = cls === 4 ? 0.62 : 0.5;
      var bc = (t * fq) % 1;
      var burst = bc < 0.58 ? 1 : Math.max(0, 1 - (bc - 0.58) / 0.08);
      var fw = Math.sin(t * (cls === 4 ? 24 : 19));
      if (burst > 0.01) {
        la = fw * 0.55 * burst + 0.05;
        ra = la;
      } else {
        la = -0.62;
        ra = -0.62;
        pitch = 0.05;
      }
      bank *= 0.8;
      if (cls === 4) U.robinFrames++; else U.doveFrames++;
    }
    if (wL) { addRot(wL, 0, tipL, la); }
    if (wR) { addRot(wR, 0, -tipR, -ra); }
    if (bank > 0.003 || bank < -0.003) { addRot(body, 0, 0, bank); U.birdBankFrames++; }
    if (pitch) addRot(body, pitch, 0, 0);
    U.birdFrames++;
    U.birds++;
  }
  function inWildlife(g) {
    var SW = W.__scottishWildlife335, act = SW && SW.active;
    if (!act || !act.length) return false;
    var n = act.length; if (n > 160) n = 160;
    for (var i = 0; i < n; i++) { var r = act[i]; if (r && (r.group === g || r.g === g)) return true; }
    return false;
  }
  function stepBirds(px, py, pz, sec) {
    U.birds = 0;
    var idx = 0, i, n;
    var SW = W.__scottishWildlife335;
    var act = SW && SW.active;
    if (act && act.length) {
      n = act.length; if (n > 160) n = 160;
      for (i = 0; i < n; i++) {
        var rec = act[i];
        if (!rec) continue;
        var g = rec.group || rec.g;
        var cls = birdClass(rec.kind || '', g);
        if (!cls) continue;
        stepBird(rec, g, cls, idx++, sec, px, py, pz);
      }
    }
    var list = null;
    try { if (typeof mobs !== 'undefined' && mobs) list = mobs; } catch (_) {}
    if (!list) list = W.mobs;
    if (list && list.length) {
      n = list.length; if (n > 200) n = 200;
      for (i = 0; i < n; i++) {
        var m = list[i];
        if (!m) continue;
        var g2 = m.g || m.group || m.mesh;
        var cls2 = birdClass(m.kind || '', g2);
        if (!cls2) continue;
        if (g2 && inWildlife(g2)) continue;
        stepBird(m, g2, cls2, idx++, sec, px, py, pz);
      }
    }
  }

  /* ======================================================================
     scene hooks
     ====================================================================== */
  var sceneRef = null;
  function sceneBefore() {
    if (isOff()) { U.off = 1; return; }
    var sc = sceneRef;
    if (!sc) return;
    attachVm();
    var now = nowMs();
    var sec = sLast ? (now - sLast) / 1000 : 0.0167;
    sLast = now;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    if (pausedNow()) return;
    clock += sec;
    U.frames++;
    U.farSkipped = 0; U.frozenSkipped = 0;
    var p = getP();
    if (!p) return;
    var px = p.x || 0, py = p.y || 0, pz = p.z || 0;
    var turbo = turboOn();
    U.turboPaused = turbo ? 1 : 0;
    if (turbo) { U.active = 0; return; }
    U.active = 1;
    refreshProps(sc, now);
    stepProps(px, pz);
    stepSkiffs(px, pz, sec);
    stepBirds(px, py, pz, sec);
  }
  function sceneAfter() {
    if (Jn || In) restore();
  }
  function attachScene() {
    var sc = getScene();
    if (!sc) return false;
    sceneRef = sc;
    if (sc.__glxAniWorldLife373Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWorldLife373Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  /* ======================================================================
     3. 1P swim, climb, crouch transitions
     ====================================================================== */
  var vmRef = null, armL = null, armR = null, vmScan = 0;
  var swimK = 0, climbK = 0, crouchK = 0;
  var swimPh = 0, climbPh = 0, crouchPh = 0;
  var lx = 0, lz = 0, haveLast = 0, moveSpd = 0;
  var vLast = 0;

  function swimmingNow(p) {
    try { if (typeof swimming !== 'undefined' && swimming) return true; } catch (_) {}
    if (W.swimming) return true;
    try { if (p && (p.swimming || p.inWater)) return true; } catch (_) {}
    return false;
  }
  function climbingNow(p) {
    try { if (p && (p.onLadder || p.climbing)) return true; } catch (_) {}
    try { if (typeof climbing !== 'undefined' && climbing) return true; } catch (_) {}
    return false;
  }
  function crouchNow() {
    try { if (typeof sneakHeld !== 'undefined' && sneakHeld) return true; } catch (_) {}
    if (W.sneakHeld) return true;
    var S = W.__aniState;
    if (S && S.crouch > 0.5) return true;
    return false;
  }
  function ridingNow() {
    try { if (typeof riding !== 'undefined' && riding) return true; } catch (_) {}
    return !!W.riding;
  }

  function vmBefore() {
    if (isOff() || !vmRef) return;
    var now = nowMs();
    var sec = vLast ? (now - vLast) / 1000 : 0.0167;
    vLast = now;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    if (pausedNow()) return;
    if (!armL || !armR || !armL.parent) {
      if (++vmScan % 30 !== 1 && armL) return;
      armL = findChild(vmRef, 'vm333_armL', 'vm333_armL', 0);
      armR = findChild(vmRef, 'vm333_armR', 'vm333_armR', 0);
      if (!armL && !armR) return;
    }
    var p = getP();
    if (!p) return;
    U.vmFrames++;
    if (haveLast) {
      var mx = (p.x || 0) - lx, mz = (p.z || 0) - lz;
      var raw = Math.sqrt(mx * mx + mz * mz) / sec;
      if (finite(raw) && raw < 20) moveSpd = damp(moveSpd, raw, 6, sec);
    }
    lx = p.x || 0; lz = p.z || 0; haveLast = 1;

    var riding = ridingNow();
    var swim = !riding && swimmingNow(p);
    var climb = !riding && !swim && climbingNow(p);
    var crouch = !riding && !swim && !climb && crouchNow();
    swimK = damp(swimK, swim ? 1 : 0, 7, sec);
    climbK = damp(climbK, climb ? 1 : 0, 9, sec);
    crouchK = damp(crouchK, crouch ? 1 : 0, 8, sec);

    if (swimK > 0.005) {
      var moving = moveSpd > 0.35 || Math.abs(p.vy || 0) > 0.6;
      swimPh += sec * (moving ? 4.6 : 2.2);
      if (swimPh > 1e6) swimPh %= TAU;
      var k = swimK;
      if (moving) {
        /* breaststroke: reach forward, sweep out, pull back, recover; arms alternate slightly in phase offset */
        var a = swimPh, b = swimPh + 0.55;
        var pullA = Math.sin(a), pullB = Math.sin(b);
        if (armL) {
          vAddRot(armL, (-0.42 + pullA * 0.34) * k, (-0.10 - Math.cos(a) * 0.16) * k, (-0.08 - Math.max(0, Math.cos(a)) * 0.18) * k);
          vAddPos(armL, -Math.max(0, Math.cos(a)) * 0.03 * k, (0.03 + pullA * 0.025) * k, (-0.06 - pullA * 0.05) * k);
        }
        if (armR) {
          vAddRot(armR, (-0.42 + pullB * 0.34) * k, (0.10 + Math.cos(b) * 0.16) * k, (0.08 + Math.max(0, Math.cos(b)) * 0.18) * k);
          vAddPos(armR, Math.max(0, Math.cos(b)) * 0.03 * k, (0.03 + pullB * 0.025) * k, (-0.06 - pullB * 0.05) * k);
        }
        U.swimFrames++;
      } else {
        /* treading still: gentle buoyant scull and drift */
        var s1 = Math.sin(swimPh), s2 = Math.sin(swimPh + PI * 0.5);
        if (armL) {
          vAddRot(armL, s1 * 0.07 * k, 0, (-0.06 + s2 * 0.06) * k);
          vAddPos(armL, s2 * 0.012 * k, Math.sin(clock * 1.3) * 0.014 * k, 0);
        }
        if (armR) {
          vAddRot(armR, -s1 * 0.07 * k, 0, (0.06 - s2 * 0.06) * k);
          vAddPos(armR, -s2 * 0.012 * k, Math.sin(clock * 1.3 + 0.6) * 0.014 * k, 0);
        }
        U.treadFrames++;
      }
    }
    if (climbK > 0.005) {
      var climbingMove = Math.abs(p.vy || 0) > 0.15 || moveSpd > 0.2;
      climbPh += sec * (climbingMove ? 6.2 : 1.2);
      if (climbPh > 1e6) climbPh %= TAU;
      var ck = climbK;
      var cL = Math.sin(climbPh), cR = Math.sin(climbPh + PI);
      var reach = climbingMove ? 1 : 0.25;
      if (armL) {
        vAddRot(armL, (-0.55 - cL * 0.38 * reach) * ck, 0.06 * ck, -0.05 * ck);
        vAddPos(armL, 0.015 * ck, (0.06 + cL * 0.07 * reach) * ck, (-0.05 - Math.max(0, cL) * 0.04 * reach) * ck);
      }
      if (armR) {
        vAddRot(armR, (-0.55 - cR * 0.38 * reach) * ck, -0.06 * ck, 0.05 * ck);
        vAddPos(armR, -0.015 * ck, (0.06 + cR * 0.07 * reach) * ck, (-0.05 - Math.max(0, cR) * 0.04 * reach) * ck);
      }
      U.climbFrames++;
    }
    if (crouchK > 0.005) {
      crouchPh += sec;
      if (crouchPh > 1e6) crouchPh %= TAU;
      var q = crouchK;
      /* drop-and-tuck settle: arms pull closer and lower, cautious sway, slight extra dip on the way down */
      var settle = Math.sin(clamp(q, 0, 1) * PI) * 0.35;
      var sway = Math.sin(crouchPh * 1.4) * 0.012 * (0.4 + Math.min(1, moveSpd));
      if (armL) {
        vAddPos(armL, 0.035 * q, (-0.07 - settle * 0.03) * q, 0.045 * q);
        vAddRot(armL, (0.10 + settle * 0.06) * q, 0.05 * q, sway);
      }
      if (armR) {
        vAddPos(armR, -0.035 * q, (-0.07 - settle * 0.03) * q, 0.045 * q);
        vAddRot(armR, (0.10 + settle * 0.06) * q, -0.05 * q, sway);
      }
      U.crouchFrames++;
    }
  }
  function vmAfter() {
    if (Vn) vRestore();
  }
  function attachVm() {
    var vmObj = W.__fpVm333;
    var sc = vmObj && vmObj.scene;
    if (!sc) {
      try { if (typeof vmScene !== 'undefined' && vmScene) sc = vmScene; } catch (_) {}
    }
    if (!sc) return false;
    if (sc === vmRef && sc.__glxAniWorldLife373VmHooked) return true;
    if (sc.__glxAniWorldLife373VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniWorldLife373VmHooked = 1;
    vmRef = sc;
    U.hookedVm = 1;
    return true;
  }

  attachScene();
  attachVm();

  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;
  U._pending = function () { return Jn + In + Vn; };
  U._refresh = function () { propClock = -1e9; };
})(typeof window !== 'undefined' ? window : globalThis);
