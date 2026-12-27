
/* GLX-TARDIS-COMBAT-ANI-348 (Animations): 60fps TARDIS Cockpit Arm Feel + 4K Night Spider & Horned Black
   Skeleton Motion + Clansmen & Singer silky motion.
   1) TARDIS cockpit (GLX-TARDIS-DIMENSION-347 tardisCockpitHelm347, works with Modelz glx_tardis_armL/R_348 and
      Skulpter tardisArm347_L/R): while piloting in cockpit view, subtle forearm brace + flight-vibration
      micro-motion on the pilot arms and stick pivot reacting to turn (yaw) rate, pitch / altitude change and
      warp / flight speed, hard-capped <= 0.05 rad so hands never leave the oak crossbar. Zero work outside TARDIS.
   2) Night spider (nspider) + spider: alternating tripod-gait leg ripple, subtle abdomen pulse, predatory
      fang / head twitch when close to the player.
   3) Skeleton / horned black skeleton (blackskel): menacing torso / helm breath-sway, buckler / war-shield
      guard bob, weapon-arm ready-shift when alert near the player.
   4) Clansmen: Highland idle breath, weapon / targe guard poise, head glance; arm offsets bounded so
      limbs / tartan cape never clip into torso or legs.
   5) Singer (GLX-SING1316 placed singers): expressive performance sway, head tilt / nod, gentle arm gesture
      phrasing on her skin bones (bone.matrix, exact restore), zero clothing clipping.
   Within 22 blocks on phone (28 desktop), respecting window.__aniLod339 skip / behind flags; Sonic-frozen
   mobs / NPCs stay smoothly alive. Every offset is applied in onBeforeRender and restored to the exact base
   values in onAfterRender (0.0000 drift). Base arm / hand / grip / stick positions are never changed.
   Off-switch: ?noTardisCombatAni348=1 or window.__noTardisCombatAni348 = true. Telemetry: window.__tardisCombatAni348.
   Locked 60fps: zero new THREE objects, zero per-frame allocations, zero eval, zero per-frame scene.traverse. */
(function glxTardisCombatAni348(W) {
  'use strict';
  if (W.__tardisCombatAni348Init) return;
  W.__tardisCombatAni348Init = 1;

  var qs = ''; try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false; try { offQ = /[?&]noTardisCombatAni348=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  if (offQ) W.__noTardisCombatAni348 = true;

  var U = W.__tardisCombatAni348 = {
    ver: '1.2.348', on: offQ ? 0 : 1, ticks: 0, exits: 0,
    cockpitFound: 0, cockpitHooked: 0, cockpitFrames: 0, cockpitActive: 0, cockpitMax: 0,
    mobsWrapped: 0, spiderFrames: 0, skelFrames: 0, clanFrames: 0, singerFrames: 0,
    singersWrapped: 0, lodSkipped: 0, farSkipped: 0, frozenLive: 0,
    restored: 0, maxDrift: 0, phone: 0, cutSq: 784, err: null
  };
  function isOff() { return offQ || !!W.__noTardisCombatAni348; }
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function halted() { return (typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started); }
  function nowSec() { return ((W.performance && W.performance.now) ? W.performance.now() : Date.now()) * 0.001; }

  var phone = false;
  try {
    var lod0 = W.__aniLod339;
    if (lod0 && typeof lod0.phone !== 'undefined') phone = !!lod0.phone;
    else phone = /Android|iPhone|iPad|Mobile/i.test(String((W.navigator && W.navigator.userAgent) || ''));
  } catch (_) {}
  U.phone = phone ? 1 : 0;
  U.cutSq = phone ? 484 : 784;
  function refreshCut() {
    var L = W.__aniLod339;
    if (L && typeof L.phone !== 'undefined' && !!L.phone !== phone) {
      phone = !!L.phone; U.phone = phone ? 1 : 0; U.cutSq = phone ? 484 : 784;
    }
    return U.cutSq;
  }

  /* ======================= shared restore stacks (preallocated once) ======================= */
  var RS = [], msN = 0;
  for (var i0 = 0; i0 < 48; i0++) RS.push({ o: null, m: 0, px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0,
    e0: 0, e1: 0, e2: 0, e4: 0, e5: 0, e6: 0, e8: 0, e9: 0, e10: 0 });
  /* m: 0 = rotation axis, 1 = full pos+rot, 2 = bone matrix (3x3 part) */

  function addRot(o, ax, v) {
    if (!o || !o.rotation || msN >= 48 || v === 0) return;
    var s = RS[msN++];
    s.o = o; s.m = 0;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    if (ax === 0) o.rotation.x = s.rx + v; else if (ax === 1) o.rotation.y = s.ry + v; else o.rotation.z = s.rz + v;
  }
  function addFull(o, dx, dy, dz, rx, ry, rz) {
    if (!o || !o.rotation || !o.position || msN >= 48) return;
    var s = RS[msN++];
    s.o = o; s.m = 1;
    s.px = o.position.x; s.py = o.position.y; s.pz = o.position.z;
    s.rx = o.rotation.x; s.ry = o.rotation.y; s.rz = o.rotation.z;
    o.position.x = s.px + dx; o.position.y = s.py + dy; o.position.z = s.pz + dz;
    o.rotation.x = s.rx + rx; o.rotation.y = s.ry + ry; o.rotation.z = s.rz + rz;
  }
  /* rotate a bone's (matrixAutoUpdate = false) matrix in its own local frame: M = M * R(axis, a) */
  function addBone(b, ax, a) {
    if (!b || !b.matrix || !b.matrix.elements || msN >= 48 || a === 0) return;
    var e = b.matrix.elements, s = RS[msN++];
    s.o = b; s.m = 2;
    s.e0 = e[0]; s.e1 = e[1]; s.e2 = e[2];
    s.e4 = e[4]; s.e5 = e[5]; s.e6 = e[6];
    s.e8 = e[8]; s.e9 = e[9]; s.e10 = e[10];
    var c = Math.cos(a), n = Math.sin(a);
    if (ax === 0) {          /* about local X */
      e[4] = s.e4 * c + s.e8 * n;  e[5] = s.e5 * c + s.e9 * n;  e[6] = s.e6 * c + s.e10 * n;
      e[8] = s.e8 * c - s.e4 * n;  e[9] = s.e9 * c - s.e5 * n;  e[10] = s.e10 * c - s.e6 * n;
    } else if (ax === 1) {   /* about local Y */
      e[0] = s.e0 * c - s.e8 * n;  e[1] = s.e1 * c - s.e9 * n;  e[2] = s.e2 * c - s.e10 * n;
      e[8] = s.e0 * n + s.e8 * c;  e[9] = s.e1 * n + s.e9 * c;  e[10] = s.e2 * n + s.e10 * c;
    } else {                 /* about local Z */
      e[0] = s.e0 * c + s.e4 * n;  e[1] = s.e1 * c + s.e5 * n;  e[2] = s.e2 * c + s.e6 * n;
      e[4] = s.e4 * c - s.e0 * n;  e[5] = s.e5 * c - s.e1 * n;  e[6] = s.e6 * c - s.e2 * n;
    }
  }
  function restoreFrom(owner) {
    if (!owner || !owner.__tca348n) return;
    var base = owner.__tca348base | 0;
    owner.__tca348n = 0;
    for (var i = msN - 1; i >= base; i--) {
      var s = RS[i], o = s.o;
      if (s.m === 2) {
        var e = o.matrix.elements;
        e[0] = s.e0; e[1] = s.e1; e[2] = s.e2;
        e[4] = s.e4; e[5] = s.e5; e[6] = s.e6;
        e[8] = s.e8; e[9] = s.e9; e[10] = s.e10;
      } else {
        if (s.m === 1) { o.position.x = s.px; o.position.y = s.py; o.position.z = s.pz; }
        o.rotation.x = s.rx; o.rotation.y = s.ry; o.rotation.z = s.rz;
      }
      s.o = null;
    }
    msN = base;
    U.restored++;
  }

  function frozen(m, g) {
    if (m.__sonicFrozen || m.sonicFrozen || m.frozen) return true;
    var ud = g && g.userData;
    return !!(ud && (ud.__sonicFrozen || ud.sonicFrozen || ud.frozen));
  }
  function playerDistSq(g) {
    var px = 0, py = 0, pz = 0;
    try { if (typeof P !== 'undefined' && P) { px = P.x; py = P.y; pz = P.z; } } catch (_) {}
    var dx = g.position.x - px, dy = g.position.y - py, dz = g.position.z - pz;
    return dx * dx + dy * dy + dz * dz;
  }

  /* ======================= 1) TARDIS cockpit ======================= */
  var rig = null, stick = null, cArmL = null, cArmR = null, renderHooked = false;
  var prevHead = 0, prevPitch = 0, havePrev = false, prevT = 0;
  var yawRate = 0, pitchRate = 0;

  function findCockpit(sc) {
    var ch = sc.children;
    if (!ch) return;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (c && c.name === 'tardisCockpitHelm347') { rig = c; U.cockpitFound = 1; hookCockpit(); return; }
    }
  }
  function hookRender() {
    try {
      if (renderHooked || typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      var cur = renderer.render;
      if (cur.__tca348) { renderHooked = true; return; }
      var wrapped = function (sc) {
        if (!rig && sc && sc.isScene) { try { findCockpit(sc); } catch (e) { ERR('findCockpit', e); } }
        return cur.apply(this, arguments);
      };
      wrapped.__tca348 = 1;
      renderer.render = wrapped;
      renderHooked = true;
    } catch (e) { ERR('hookRender', e); }
  }
  function pickParts() {
    if (!rig) return;
    var st = null, i, j, ch;
    for (i = 0; i < rig.children.length; i++) {
      ch = rig.children[i];
      if (!ch || ch.isMesh || ch.isLight || !ch.children) continue;
      var groups = 0;
      for (j = 0; j < ch.children.length; j++) if (ch.children[j] && ch.children[j].type === 'Group') groups++;
      if (groups >= 2) { st = ch; break; }
    }
    if (!st) return;
    stick = st;
    var L = null, R = null, un = [];
    for (i = 0; i < st.children.length; i++) {
      ch = st.children[i];
      if (!ch || ch.type !== 'Group') continue;
      var nm = ch.name || '';
      if (nm === 'glx_tardis_armL_348' || nm === 'tardisArm347_L') { if (ch.visible !== false) L = ch; continue; }
      if (nm === 'glx_tardis_armR_348' || nm === 'tardisArm347_R') { if (ch.visible !== false) R = ch; continue; }
      if (ch.visible !== false && ch.children && ch.children.length >= 6) un.push(ch);
    }
    if (!L && un.length >= 1) L = un[0];
    if (!R && un.length >= 2) R = un[1];
    cArmL = L; cArmR = R;
  }
  function cockpitBefore() {
    if (stick && stick.__tca348n) restoreFrom(stick);
    if (isOff() || halted()) { havePrev = false; return; }
    var D = W.__tardisDim347;
    if (!D || !D.flying || D.flyView !== 'cockpit') { havePrev = false; U.cockpitActive = 0; return; } /* zero work outside TARDIS */
    if (!stick) pickParts();
    if (!stick) return;
    U.cockpitActive = 1;
    var t = nowSec();
    var h = +D.flyHeading || 0, p = +D.flyPitch || 0;
    if (havePrev) {
      var dt = t - prevT;
      if (dt > 0.0005 && dt < 0.5) {
        var dh = h - prevHead;
        if (dh > Math.PI) dh -= Math.PI * 2; else if (dh < -Math.PI) dh += Math.PI * 2;
        yawRate += ((dh / dt) - yawRate) * 0.2;
        pitchRate += (((p - prevPitch) / dt) - pitchRate) * 0.2;
      }
    }
    prevHead = h; prevPitch = p; prevT = t; havePrev = true;

    var spd = Math.abs(+D.flySpeed || 0);
    var warp = clamp(spd / 55, 0, 1) + (D.boosting ? 0.35 : 0) + (D.inVortex ? 0.3 : 0);
    warp = clamp(warp, 0, 1.4);
    var sx = clamp(+D.steerX || 0, -1, 1), sy = clamp(+D.steerY || 0, -1, 1);
    var yr = clamp(yawRate, -2.5, 2.5), pr = clamp(pitchRate, -2.5, 2.5);

    /* flight vibration grows with warp speed; brace leans into turns / climbs */
    var vib = 0.0012 + 0.0042 * warp;
    var vz = Math.sin(t * 37.0) * vib + Math.sin(t * 23.0) * vib * 0.5;
    var vx = Math.sin(t * 31.0 + 1.3) * vib * 0.8;
    var braceZ = -sx * 0.018 - yr * 0.008;          /* roll brace into the turn */
    var braceX = -sy * 0.014 - pr * 0.006;          /* pitch brace on climb / dive */
    var stZ = clamp(braceZ + vz, -0.03, 0.03);
    var stX = clamp(braceX + vx, -0.03, 0.03);
    var stY = clamp(Math.sin(t * 1.2) * 0.004 * (0.4 + warp), -0.012, 0.012);
    var armB = clamp(0.006 + 0.012 * warp + Math.abs(sx) * 0.008, 0, 0.026);   /* forearm brace tension */

    stick.__tca348base = msN;
    var n0 = msN;
    addFull(stick, 0, 0, 0, stX, stY, stZ);
    /* arms are children of the stick pivot: they ride with it, so hands stay locked on the crossbar */
    if (cArmL) addRot(cArmL, 0, clamp(-armB * 0.5 + Math.sin(t * 29.0) * vib * 0.4, -0.02, 0.02));
    if (cArmR) addRot(cArmR, 0, clamp(-armB * 0.5 + Math.sin(t * 29.0 + 0.7) * vib * 0.4, -0.02, 0.02));
    stick.__tca348n = msN - n0;
    U.cockpitFrames++;
    var mx = Math.max(Math.abs(stX), Math.abs(stZ), Math.abs(stY));
    if (mx > U.cockpitMax) U.cockpitMax = mx;
  }
  function hookCockpit() {
    if (!rig) return;
    pickParts();
    if (!stick || stick.__tca348Cockpit) { if (stick) U.cockpitHooked = 1; return; }
    stick.__tca348Cockpit = 1;
    var prevB = stick.onBeforeRender, prevA = stick.onAfterRender;
    stick.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { cockpitBefore(); } catch (e) { ERR('cockpitBefore', e); restoreFrom(stick); }
    };
    stick.onAfterRender = function () {
      try { restoreFrom(stick); } catch (e) { ERR('cockpitAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    U.cockpitHooked = 1;
  }

  /* ======================= mobs / NPCs ======================= */
  function childByName(o, nm) {
    if (!o || !o.children) return null;
    for (var i = 0; i < o.children.length; i++) if (o.children[i] && o.children[i].name === nm) return o.children[i];
    return null;
  }
  function named(g, nm) {
    try { if (g && typeof g.getObjectByName === 'function') return g.getObjectByName(nm) || null; } catch (_) {}
    return null;
  }
  function cacheParts(m, g) {
    var c = m.__tca348p;
    if (c && c.g === g) return c;
    c = m.__tca348p = { g: g, legs: null, head: null, abd: null, body: null, armL: null, armR: null, shield: null, torso: null };
    var k = m.kind;
    if (k === 'nspider' || k === 'spider') {
      c.legs = (m.nsLegs && m.nsLegs.length) ? m.nsLegs : (m.spLegs && m.spLegs.length) ? m.spLegs : null;
      c.head = m.head || null;
      var r = m.rig || null, best = null, bz = 0.05;
      if (r && r.children) for (var i = 0; i < r.children.length; i++) {
        var o = r.children[i];
        if (o && o.isMesh && o.position && o.position.z < bz) { bz = o.position.z; best = o; }
      }
      c.abd = best;
      if (!c.head && r) c.head = r;
    } else {
      c.head = m.head || null;
      c.body = m.body || null;
      if (m.arms && m.arms.length) { c.armL = m.arms[0] || null; c.armR = m.arms[1] || null; }
      if (k === 'blackskel') {
        c.torso = named(g, 'en336_bskel_torso');
        c.shield = (c.armL && (childByName(c.armL, 'en336_war_shield') || childByName(c.armL, 'en336_buckler'))) || named(g, 'en336_war_shield') || named(g, 'en336_buckler');
      } else if (k === 'skeleton') {
        c.shield = (c.armL && childByName(c.armL, 'en336_buckler')) || named(g, 'en336_buckler');
      } else if (k === 'clansman') {
        c.torso = named(g, 'en336_clan_torso');
        if (!c.head) c.head = named(g, 'en336_clan_head');
        c.shield = (c.armL && childByName(c.armL, 'en336_targe')) || named(g, 'en336_targe');
      }
    }
    return c;
  }

  function spiderMotion(m, g, c, t, ph, dSq) {
    U.spiderFrames++;
    var legs = c.legs;
    var wk = +m.walk || 0;
    var moving = m.moving ? 1 : 0;
    var amp = moving ? 0.075 : 0.035;
    if (legs) {
      for (var i = 0; i < legs.length && i < 8; i++) {
        var L = legs[i]; if (!L) continue;
        var side, kk;
        if (L.s !== undefined) { side = L.s > 0 ? 1 : 0; kk = L.k | 0; }
        else { side = i < 4 ? 0 : 1; kk = i % 4; }
        /* alternating tripod: group A = (side+k) even, group B = odd */
        var grp = (side + kk) & 1;
        var w = Math.sin(t * (moving ? 11.0 : 3.2) + wk * 0.8 + grp * Math.PI + ph);
        var rip = Math.sin(t * 6.5 - kk * 0.9 + grp * Math.PI + ph) * 0.35;
        addRot(L, 2, (w + rip) * amp * (side ? 1 : -1) * 0.6);
        addRot(L, 1, w * amp * 0.5);
      }
    }
    if (c.abd) {
      var pulse = Math.sin(t * 2.1 + ph);
      addRot(c.abd, 0, pulse * 0.025);
    }
    if (c.head) {
      var close = dSq < 64 ? 1 : 0;            /* predatory within 8 blocks */
      var tw = Math.sin(t * 1.3 + ph * 2.1);
      var twitch = tw > 0.86 ? (tw - 0.86) / 0.14 : 0;
      addRot(c.head, 0, twitch * (close ? 0.09 : 0.035) * (Math.sin(t * 26.0) > 0 ? 1 : -1) + Math.sin(t * 1.7 + ph) * 0.012);
      if (close) addRot(c.head, 1, Math.sin(t * 0.8 + ph) * 0.03);
    }
  }

  function skelMotion(m, g, c, t, ph, dSq) {
    U.skelFrames++;
    var alert = (dSq < 196 || m.aggro > 0 || m.engaged) ? 1 : 0;
    var br = Math.sin(t * (alert ? 2.2 : 1.35) + ph);
    if (c.body) { addRot(c.body, 0, br * 0.018); addRot(c.body, 2, Math.sin(t * 0.7 + ph) * (alert ? 0.03 : 0.015)); }
    else if (c.torso) { addRot(c.torso, 0, br * 0.014); addRot(c.torso, 2, Math.sin(t * 0.7 + ph) * 0.02); }
    if (c.head) {
      addRot(c.head, 0, br * 0.022 + (alert ? 0.03 : 0));            /* helm lowers menacingly when alert */
      addRot(c.head, 2, Math.sin(t * 0.55 + ph * 1.3) * 0.03);
    }
    if (c.shield) addRot(c.shield, 0, Math.sin(t * (alert ? 2.6 : 1.5) + ph + 0.6) * (alert ? 0.05 : 0.025)); /* guard bob */
    if (c.armL && !c.shield) addRot(c.armL, 0, Math.sin(t * 1.6 + ph) * 0.025);
    if (c.armR && alert && !(m.swing > 0)) addRot(c.armR, 0, -0.05 + Math.sin(t * 2.4 + ph) * 0.03);  /* weapon ready-shift */
  }

  function clanMotion(m, g, c, t, ph, dSq) {
    if (m.sleeping) return;
    U.clanFrames++;
    var moving = m.moving ? 1 : 0;
    var br = Math.sin(t * 1.25 + ph);
    if (c.body) addRot(c.body, 0, br * (moving ? 0.008 : 0.016));
    else if (c.torso) addRot(c.torso, 0, br * (moving ? 0.006 : 0.012));
    var fighting = !!(m.tgt || (m.job && m.job.type === 'fight') || m.angryT > 0);
    /* guard poise: small bounded arm lift, kept well inside clearance so arms / targe never enter torso */
    var guard = fighting ? 0.06 : 0.025;
    if (c.armL && !(m.swing > 0)) addRot(c.armL, 0, clamp(-guard + br * 0.012, -0.09, 0.03));
    if (c.armR && !(m.swing > 0)) addRot(c.armR, 0, clamp(-guard * 0.6 + Math.sin(t * 1.25 + ph + 0.4) * 0.012, -0.07, 0.03));
    if (c.shield) addRot(c.shield, 2, clamp(Math.sin(t * 1.1 + ph) * 0.02, -0.03, 0.03));
    if (c.head) {
      var near = dSq < 36;
      var glance = Math.sin(t * 0.37 + ph * 1.9);
      addRot(c.head, 1, clamp(glance * (near ? 0.05 : 0.09), -0.1, 0.1));
      addRot(c.head, 0, br * 0.012);
    }
  }

  function mobBefore(m, g) {
    if (g.__tca348n) restoreFrom(g);
    if (isOff() || halted()) return;
    if (!(m.hp > 0) && m.hp !== undefined) return;
    if (m.__aniLodSkip === 1 || m.__aniLodBehind === 1) { U.lodSkipped++; return; }
    var dSq = playerDistSq(g);
    if (dSq > refreshCut()) { U.farSkipped++; return; }
    var k = m.kind;
    var c = cacheParts(m, g);
    g.__tca348base = msN;
    var n0 = msN;
    var t = nowSec();
    var ph = (g.position.x * 0.13 + g.position.z * 0.07);
    if (frozen(m, g)) U.frozenLive++;
    if (k === 'nspider' || k === 'spider') spiderMotion(m, g, c, t, ph, dSq);
    else if (k === 'skeleton' || k === 'blackskel' || k === 'bskel' || k === 'black_skeleton') skelMotion(m, g, c, t, ph, dSq);
    else if (k === 'clansman') clanMotion(m, g, c, t, ph, dSq);
    g.__tca348n = msN - n0;
  }
  function wrapMob(m) {
    var g = m.g || m.group || m.mesh || m.root;
    if (!g || typeof g !== 'object') return;
    if (g.__tca348Mob === m) return;
    g.__tca348Mob = m;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { mobBefore(m, g); } catch (e) { ERR('mobBefore', e); restoreFrom(g); }
    };
    g.onAfterRender = function () {
      try { restoreFrom(g); } catch (e) { ERR('mobAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    U.mobsWrapped++;
  }

  /* ======================= Singer ======================= */
  function classifySinger(s) {
    var A = s.anim;
    if (s.__tca348cls === A) return s.__tca348cl;
    var cl = { head: -1, armL: -1, armR: -1, torso: -1 };
    if (A && A.length) {
      var hiY = -1e9, minX = 1e9, maxX = -1e9, i, e, x, y;
      for (i = 0; i < A.length; i++) {
        if (!A[i] || !A[i].matrix) continue;
        e = A[i].matrix.elements; x = e[12]; y = e[13];
        if (y > hiY) { hiY = y; cl.head = i; }
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
      var bestL = 1e9, bestR = 1e9, bestT = 1e9;
      for (i = 0; i < A.length; i++) {
        if (!A[i] || !A[i].matrix || i === cl.head) continue;
        e = A[i].matrix.elements; x = e[12]; y = e[13];
        if (x <= minX + 0.01 && y < bestL) { bestL = y; cl.armL = i; }
        if (x >= maxX - 0.01 && y < bestR) { bestR = y; cl.armR = i; }
        var dt = Math.abs(y - hiY * 0.62) + Math.abs(x) * 0.5;
        if (dt < bestT) { bestT = dt; cl.torso = i; }
      }
    }
    s.__tca348cls = A; s.__tca348cl = cl;
    return cl;
  }
  function singerBefore(s, g) {
    if ((s && s.__singer348) || (W.__singer348 && !W.__noSinger348)) return;
    if (g.__tca348n) restoreFrom(g);
    if (isOff() || halted()) return;
    if (g.visible === false) return;
    var px = 0, py = 0, pz = 0;
    try { if (typeof P !== 'undefined' && P) { px = P.x; py = P.y; pz = P.z; } } catch (_) {}
    var dx = g.position.x - px, dy = g.position.y - py, dz = g.position.z - pz;
    if (dx * dx + dy * dy + dz * dz > refreshCut()) { U.farSkipped++; return; }
    g.__tca348base = msN;
    var n0 = msN;
    var t = nowSec() + (+s.ph || 0);
    /* performance sway of the whole figure: tiny, feet stay planted on the block */
    addRot(g, 2, Math.sin(t * 1.6) * 0.025);
    addRot(g, 0, Math.sin(t * 0.8) * 0.012);
    var cl = classifySinger(s), A = s.anim;
    if (A && A.length) {
      if (cl.torso >= 0) addBone(A[cl.torso], 2, Math.sin(t * 1.6 + 0.3) * 0.03);
      if (cl.head >= 0) {
        addBone(A[cl.head], 0, Math.sin(t * 2.4) * 0.06);          /* vocal nod on the beat */
        addBone(A[cl.head], 2, Math.sin(t * 1.2 + 0.8) * 0.07);    /* expressive head tilt */
      }
      var phr = Math.sin(t * 1.1), lift = phr * phr;               /* phrase-shaped gesture */
      if (cl.armL >= 0) addBone(A[cl.armL], 2, lift * 0.08 + Math.sin(t * 2.2) * 0.02);
      if (cl.armR >= 0) addBone(A[cl.armR], 2, -lift * 0.08 - Math.sin(t * 2.2 + 0.5) * 0.02);
    }
    g.__tca348n = msN - n0;
    U.singerFrames++;
  }
  function wrapSinger(s) {
    var g = s.g;
    if (!g || g.__tca348Singer === s) return;
    g.__tca348Singer = s;
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    g.onBeforeRender = function () {
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      try { singerBefore(s, g); } catch (e) { ERR('singerBefore', e); restoreFrom(g); }
    };
    g.onAfterRender = function () {
      try { restoreFrom(g); } catch (e) { ERR('singerAfter', e); }
      if (typeof prevA === 'function') prevA.apply(this, arguments);
    };
    U.singersWrapped++;
  }

  function scan() {
    try {
      if (typeof mobs !== 'undefined' && mobs) for (var i = 0; i < mobs.length; i++) {
        var m = mobs[i]; if (!m) continue;
        var k = m.kind;
        if (k === 'nspider' || k === 'spider' || k === 'skeleton' || k === 'blackskel' || k === 'bskel' || k === 'black_skeleton' || k === 'clansman') wrapMob(m);
      }
    } catch (_) {}
    try {
      var S = W.__sing1316;
      if (S && S.list) for (var j = 0; j < S.list.length; j++) if (S.list[j]) wrapSinger(S.list[j]);
    } catch (_) {}
    if (!rig) hookRender();
    else if (!U.cockpitHooked || (stick && (cArmL === null || cArmR === null))) hookCockpit();
  }

  var timer = null;
  function tick() {
    try {
      U.on = isOff() ? 0 : 1;
      if (!isOff()) {
        U.ticks++;
        if (halted()) U.exits++;
        else scan();
      }
    } catch (e) { ERR('tick', e); }
  }
  if (!offQ && typeof W.setInterval === 'function') { timer = W.setInterval(tick, 500); tick(); }
  U.stop = function () { if (timer !== null) { W.clearInterval(timer); timer = null; } return true; };
  U.debug = function () { return { rig: rig, stick: stick, armL: cArmL, armR: cArmR, pending: msN, yawRate: yawRate, pitchRate: pitchRate }; };
})(typeof window !== 'undefined' ? window : this);
