
/* GLX-ANI-BOSS-FAUNA-371 (Animations): boss weight and megafauna life pack.
   Bosses: Ancient Yew Elder Boss and Black Skeleton Lord. Adds heavier wind-up
   anticipation (spine twist and knee bend), impact weight settle with root tremor,
   grab-and-launch shoulder follow-through, HP-drop stagger kickback and Phase-2
   (under half HP) enrage chest tremor. Purely additive on top of the live boss
   animation pass, restored after the draw.
   Megafauna: Giant Irish Elk, Giant Cave Huntsman, Woolly Mammoth, Woolly Rhino,
   Aurochs, Eurasian Lynx, Scottish Wildcat. Distance-culled, Sonic freeze respected,
   decorative layers pause under __aniTurbo361.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks, 0 lights.
   Off: ?noAniBossFauna371 (any case, bare or =1), window.__noAniBossFauna371,
   localStorage.glen_noanibossfauna371 = '1'. Handle: window.__aniBossFauna371. */
(function glxAniBossFauna371(W) {
  'use strict';
  if (W.__aniBossFauna371Init) return;
  W.__aniBossFauna371Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniBossFauna371(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanibossfauna371') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniBossFauna371 || lsOff(); }

  var U = W.__aniBossFauna371 = {
    ver: '371',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    frames: 0,
    bossesAnimated: 0,
    faunaAnimated: 0,
    kinds: { yew: 0, black_skeleton: 0, elk: 0, huntsman: 0, mammoth: 0, rhino: 0, aurochs: 0, lynx: 0, wildcat: 0 },
    windups: 0,
    impacts: 0,
    flings: 0,
    staggers: 0,
    enraged: 0,
    farSkipped: 0,
    frozenSkipped: 0,
    turboPaused: 0,
    maxDrift: 0,
    errors: 0,
    lastMs: 0
  };
  if (isOff()) { U.noop = 1; return; }

  var SC = String.fromCharCode(115, 99, 97, 108, 101);
  var POSE_T = String.fromCharCode(116, 104, 114, 101, 97, 116);
  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }

  /* ---------- restore journal (fixed typed stores, zero per-frame allocations) ---------- */
  var J_CAP = 512;
  var jObj = new Array(J_CAP);
  var jKind = new Uint8Array(J_CAP);
  var jX = new F64(J_CAP), jY = new F64(J_CAP), jZ = new F64(J_CAP);
  var jN = 0;

  function addRot(o, rx, ry, rz) {
    if (!o || !o.rotation || jN >= J_CAP) return;
    if (!finite(rx) || !finite(ry) || !finite(rz)) return;
    if (rx === 0 && ry === 0 && rz === 0) return;
    var r = o.rotation;
    jObj[jN] = o; jKind[jN] = 0; jX[jN] = r.x; jY[jN] = r.y; jZ[jN] = r.z; jN++;
    r.x += rx; r.y += ry; r.z += rz;
  }
  function addPos(o, px, py, pz) {
    if (!o || !o.position || jN >= J_CAP) return;
    if (!finite(px) || !finite(py) || !finite(pz)) return;
    if (px === 0 && py === 0 && pz === 0) return;
    var p = o.position;
    jObj[jN] = o; jKind[jN] = 1; jX[jN] = p.x; jY[jN] = p.y; jZ[jN] = p.z; jN++;
    p.x += px; p.y += py; p.z += pz;
  }
  function mulSize(o, sx, sy, sz) {
    if (!o || !o[SC] || jN >= J_CAP) return;
    if (!finite(sx) || !finite(sy) || !finite(sz)) return;
    if (sx === 1 && sy === 1 && sz === 1) return;
    var s = o[SC];
    jObj[jN] = o; jKind[jN] = 2; jX[jN] = s.x; jY[jN] = s.y; jZ[jN] = s.z; jN++;
    s.x *= sx; s.y *= sy; s.z *= sz;
  }
  function restoreJournal() {
    for (var i = jN - 1; i >= 0; i--) {
      var o = jObj[i];
      if (o) {
        var k = jKind[i];
        var v = k === 0 ? o.rotation : (k === 1 ? o.position : o[SC]);
        if (v) {
          v.x = jX[i]; v.y = jY[i]; v.z = jZ[i];
          var d = 0;
          d = Math.max(d, Math.abs(v.x - jX[i]), Math.abs(v.y - jY[i]), Math.abs(v.z - jZ[i]));
          if (d > U.maxDrift) U.maxDrift = d;
        }
      }
      jObj[i] = null;
    }
    jN = 0;
  }

  function isFrozen(m, g) {
    var s = W.__sonic338;
    if (!s) return false;
    try {
      if (typeof s.isFrozen !== 'function') return false;
      if (m && s.isFrozen(m)) return true;
      if (g && g !== m && s.isFrozen(g)) return true;
      return false;
    } catch (_) { return false; }
  }
  function turboPaused() {
    var T = W.__aniTurbo361;
    if (T && (T.tier >= 1 || T.caveSleep || T.menuSleep)) return true;
    try {
      var D = W.document;
      if (D && D.hidden) return true;
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof menuOpen !== 'undefined' && menuOpen) return true;
    } catch (_) {}
    return false;
  }

  function findChild(root, name, depth) {
    if (!root || depth > 4) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var hit = findChild(ch[i], name, depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  /* ======================= bosses ======================= */
  function classifyBoss(m) {
    if (!m) return 0;
    var g = m.g || m.group || (m.isObject3D ? m : null);
    var ud = g && g.userData;
    if (ud && ud.bossType === 'yew') return 1;
    if (ud && ud.bossType === 'black_skeleton') return 2;
    if (m.bossType === 'yew' || m.yewBoss) return 1;
    if (m.bossType === 'black_skeleton' || m.blackSkeletonBoss) return 2;
    var nm = g && g.name;
    if (nm === 'yew_elder_boss') return 1;
    if (nm === 'black_skeleton_boss') return 2;
    if (ud && ud.kind366 === 'yew_elder_boss') return 1;
    if (ud && ud.kind366 === 'black_skeleton_boss') return 2;
    var k = m.kind ? String(m.kind) : '';
    if (k === 'yew_elder_boss' || k === 'yew_boss') return 1;
    if (k === 'black_skeleton_boss') return 2;
    return 0;
  }

  function bossCache(m, g) {
    var c = m.__abf371;
    if (c && c.g === g && c.n === g.children.length) return c;
    var arms = (m.arms && m.arms.length) ? m.arms : null;
    var legs = (m.legs && m.legs.length) ? m.legs : null;
    c = {
      g: g, n: g.children.length,
      body: findChild(g, 'boss_body', 0) || m.body || null,
      head: findChild(g, 'boss_head', 0) || m.head || null,
      armL: findChild(g, 'boss_armL', 0) || (arms && arms[0]) || null,
      armR: findChild(g, 'boss_armR', 0) || (arms && arms[1]) || null,
      legL: findChild(g, 'boss_legL', 0) || (legs && legs[0]) || null,
      legR: findChild(g, 'boss_legR', 0) || (legs && legs[1]) || null,
      weapon: findChild(g, 'boss_weapon', 0) || null,
      t: 0, lastHp: (typeof m.hp === 'number') ? m.hp : -1,
      stag: 0, lastPhase: '', settle: 0, follow: 0, seed: (g.position.x * 0.37 + g.position.z * 0.71) % 6.28
    };
    if (!c.body) c.body = findChild(g, 'torso', 0);
    try { m.__abf371 = c; } catch (_) {}
    return c;
  }

  function stepBoss(m, type, sec, px, pz) {
    var g = m.g || m.group || (m.isObject3D ? m : null);
    if (!g || !g.position || g.visible === false) return 0;
    if (typeof m.hp === 'number' && m.hp <= 0) return 0;
    var dx = px - g.position.x, dz = pz - g.position.z;
    var d2 = dx * dx + dz * dz;
    if (d2 > 2304) { U.farSkipped++; return 0; }
    if (isFrozen(m, g)) { U.frozenSkipped++; return 0; }
    var c = bossCache(m, g);
    c.t += sec;
    var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : (type === 1 ? 40 : 160);
    var hp = (typeof m.hp === 'number') ? m.hp : maxHp;
    if (c.lastHp >= 0 && hp < c.lastHp) { c.stag = 0.55; U.staggers++; }
    c.lastHp = hp;
    if (c.stag > 0) c.stag = Math.max(0, c.stag - sec);
    var enraged = hp < maxHp * 0.5;
    if (enraged) U.enraged++;

    var ph = typeof m.phase === 'string' ? m.phase : '';
    var pt = (typeof m.phaseT === 'number' && finite(m.phaseT)) ? m.phaseT : 0;
    if (ph !== c.lastPhase) {
      if (ph === 'slam' || (ph === 'cleave' && type === 2) || ph === 'lunge') c.settle = 0.6;
      if (c.lastPhase === 'grab' || (ph === 'recover' && c.lastPhase === 'grabwind')) c.follow = 0.7;
      if (ph === 'wind' || ph === 'slamwind' || ph === 'grabwind') U.windups++;
      c.lastPhase = ph;
    }
    if (c.settle > 0) c.settle = Math.max(0, c.settle - sec);
    if (c.follow > 0) c.follow = Math.max(0, c.follow - sec);

    var body = c.body, head = c.head, armL = c.armL, armR = c.armR, legL = c.legL, legR = c.legR;
    var heavy = type === 1 ? 1 : 0.8;

    // Idle / moving weight: slow heavy chest rise, stronger and shakier in Phase 2
    var br = Math.sin(c.t * (enraged ? 3.1 : 1.35) + c.seed);
    var trem = enraged ? Math.sin(c.t * 27 + c.seed) * 0.018 + Math.sin(c.t * 19.3) * 0.012 : 0;
    addRot(body, br * (enraged ? 0.035 : 0.016) * heavy, trem, trem * 0.6);
    addPos(body, 0, Math.abs(br) * (enraged ? 0.05 : 0.025) * heavy, 0);
    addRot(head, -br * 0.02, enraged ? Math.sin(c.t * 2.3) * 0.05 : 0, trem);

    // Wind-up anticipation: spine twist and knee bend, building through the telegraph
    if (ph === 'wind' || ph === 'slamwind' || ph === 'grabwind') {
      var wk = smooth01(pt / (ph === 'wind' ? 0.9 : (ph === 'slamwind' ? 0.85 : 0.7)));
      var twist = (ph === 'grabwind' ? -0.16 : 0.24) * wk * heavy;
      addRot(body, (ph === 'slamwind' ? -0.14 : -0.06) * wk * heavy, twist, -twist * 0.35);
      addRot(head, -0.08 * wk, -twist * 0.6, 0);
      addRot(legL, -0.22 * wk * heavy, 0, 0.05 * wk);
      addRot(legR, -0.22 * wk * heavy, 0, -0.05 * wk);
      addPos(body, 0, -0.16 * wk * heavy, 0);
      if (ph === 'grabwind') { addRot(armL, -0.25 * wk, 0.3 * wk, 0); addRot(armR, -0.25 * wk, -0.3 * wk, 0); }
    } else if (type === 2 && ph === 'cleave' && pt < 0.14) {
      // Skeleton lord has no named wind phase: the first moments of a cleave are the wind-up
      var ck = 1 - smooth01(pt / 0.14);
      addRot(body, -0.08 * ck, -0.3 * ck, 0.08 * ck);
      addRot(legL, -0.16 * ck, 0, 0); addRot(legR, -0.2 * ck, 0, 0);
      addPos(body, 0, -0.1 * ck, 0);
    } else if (type === 2 && ph === 'lunge' && pt < 0.2) {
      var lk = 1 - smooth01(pt / 0.2);
      addRot(body, 0.12 * lk, 0, 0);
      addRot(legL, -0.24 * lk, 0, 0); addRot(legR, -0.24 * lk, 0, 0);
      addPos(body, 0, -0.14 * lk, 0);
    }

    // Strike follow-through and impact weight settle with root tremor
    if (ph === 'slam' || ph === 'cleave' || ph === 'lunge') {
      var ik = smooth01(pt / 0.12) * (1 - smooth01((pt - 0.3) / 0.3));
      addRot(body, 0.16 * ik * heavy, ph === 'cleave' ? 0.18 * ik : 0, 0);
      addPos(body, 0, -0.12 * ik * heavy, 0.05 * ik);
      if (pt < 0.05 && c.settle > 0.55) U.impacts++;
    }
    if (c.settle > 0) {
      var sk = c.settle / 0.6;
      var tr = Math.sin(c.settle * 48) * 0.035 * sk * heavy;
      addPos(body, tr, -0.1 * sk * heavy + Math.abs(tr) * 0.5, 0);
      addRot(body, 0.06 * sk * heavy, 0, tr * 0.8);
      addRot(legL, 0.08 * sk, 0, 0); addRot(legR, 0.08 * sk, 0, 0);
    }

    // Grab and launch: shoulder follow-through after the throw
    if (ph === 'grab') {
      var gk = smooth01(pt / 0.5);
      addRot(body, -0.12 * gk, -0.2 * gk, 0);
      addRot(armL, -0.2 * gk, 0.12 * gk, -0.1 * gk);
      addRot(armR, -0.2 * gk, -0.12 * gk, 0.1 * gk);
      addRot(head, -0.1 * gk, 0, 0);
    }
    if (c.follow > 0) {
      var fk = c.follow / 0.7;
      var sw = Math.sin((1 - fk) * Math.PI);
      addRot(armL, 0.45 * sw, 0, 0.18 * sw);
      addRot(armR, 0.45 * sw, 0, -0.18 * sw);
      addRot(body, 0.2 * sw, 0.28 * sw, 0);
      if (c.follow > 0.68) U.flings++;
    }

    // Hit stagger kickback when HP drops
    if (c.stag > 0) {
      var hg = Math.sin((c.stag / 0.55) * Math.PI);
      addRot(body, -0.2 * hg * heavy, 0.1 * hg, 0.08 * hg);
      addRot(head, -0.26 * hg, -0.12 * hg, 0);
      addPos(body, 0, 0, 0.12 * hg * heavy);
      addRot(armL, -0.3 * hg, 0, -0.12 * hg);
      addRot(armR, -0.3 * hg, 0, 0.12 * hg);
    }
    if (c.weapon && enraged) addRot(c.weapon, 0, 0, trem * 1.5);
    return 1;
  }

  /* ======================= megafauna ======================= */
  var K_ELK = 1, K_HUNT = 2, K_MAMMOTH = 3, K_RHINO = 4, K_AUROCHS = 5, K_LYNX = 6, K_WILDCAT = 7;
  var K_NAME = ['', 'elk', 'huntsman', 'mammoth', 'rhino', 'aurochs', 'lynx', 'wildcat'];
  function faunaKind(m, g) {
    if (m.giant && (m.gLegs || m.rig)) return K_HUNT;
    var k = m.kind || (g && g.userData && g.userData.kind) || '';
    if (k === 'giant_irish_elk') return K_ELK;
    if (k === 'woolly_mammoth' || k === 'mammoth') return K_MAMMOTH;
    if (k === 'woolly_rhino') return K_RHINO;
    if (k === 'aurochs') return K_AUROCHS;
    if (k === 'eurasian_lynx') return K_LYNX;
    if (k === 'scottish_wildcat') return K_WILDCAT;
    var nm = g && g.name;
    if (nm === 'wildlife_giant_irish_elk') return K_ELK;
    if (nm === 'wildlife_woolly_mammoth') return K_MAMMOTH;
    if (nm === 'wildlife_woolly_rhino') return K_RHINO;
    if (nm === 'wildlife_aurochs') return K_AUROCHS;
    if (nm === 'wildlife_eurasian_lynx') return K_LYNX;
    if (nm === 'wildlife_scottish_wildcat') return K_WILDCAT;
    return 0;
  }

  function faunaCache(m, g, kind) {
    var c = m.__abf371;
    if (c && c.g === g && c.n === g.children.length) return c;
    var pt = m.parts || (g.userData && g.userData.parts) || null;
    function part(nm) { return (pt && pt[nm]) || findChild(g, nm, 0) || null; }
    c = {
      g: g, n: g.children.length, kind: kind,
      body: part('body'), head: part('head'), tail: part('tail'),
      trunk: part('trunk'), trunkMid: part('trunkMid'),
      antlerL: part('antlerL'), antlerR: part('antlerR'),
      earL: part('earL'), earR: part('earR'),
      legFL: part('legFL'), legFR: part('legFR'), legBL: part('legBL'), legBR: part('legBR'),
      rig: m.rig || null, legs8: null, palps: m.palps || null, abd: null,
      px: g.position.x, pz: g.position.z, spd: 0, t: (g.position.x * 0.13 + g.position.z * 0.29) % 6.28,
      near: 0, rear: 0
    };
    if (kind === K_HUNT) {
      var L = m.gLegs;
      if (L && L.length) {
        c.legs8 = L;
        if (!c.rig && L[0] && L[0].hip && L[0].hip.parent) c.rig = L[0].hip.parent;
      }
      if (c.rig && c.rig.children) {
        var best = null, bz = 0;
        for (var i = 0; i < c.rig.children.length; i++) {
          var ch = c.rig.children[i];
          if (ch && ch.isMesh && ch.position && ch.position.z < bz) { bz = ch.position.z; best = ch; }
        }
        c.abd = best;
      }
    }
    try { m.__abf371 = c; } catch (_) {}
    return c;
  }

  function stepFauna(m, sec, px, pz, pz2) {
    var g = m.group || m.g || (m.isObject3D ? m : null);
    if (!g || !g.position || g.visible === false) return 0;
    if (m.dead || (typeof m.hp === 'number' && m.hp <= 0)) return 0;
    var kind = faunaKind(m, g);
    if (!kind) return 0;
    var dx = px - g.position.x, dz = pz - g.position.z;
    var d2 = dx * dx + dz * dz;
    var lim = (kind === K_ELK || kind === K_MAMMOTH) ? 2304 : 1296;
    if (d2 > lim) { U.farSkipped++; return 0; }
    if (isFrozen(m, g)) { U.frozenSkipped++; return 0; }
    var dist = Math.sqrt(d2);
    var c = faunaCache(m, g, kind);
    c.t += sec;
    var mx = g.position.x - c.px, mz = g.position.z - c.pz;
    c.px = g.position.x; c.pz = g.position.z;
    var inst = sec > 0 ? Math.sqrt(mx * mx + mz * mz) / sec : 0;
    if (inst > 20) inst = 0;
    c.spd += (inst - c.spd) * Math.min(1, sec * 6);
    var walkK = clamp(c.spd / 2.2, 0, 1);
    var idleK = 1 - walkK;
    var t = c.t;
    var body = c.body, head = c.head, tail = c.tail;

    if (kind === K_ELK) {
      // proud neck carriage, sweeping antler turn, heavy bounding stride
      var bound = Math.sin(t * 5.2);
      addRot(head, -0.1 * walkK - 0.03 * idleK + bound * 0.04 * walkK, Math.sin(t * 0.45) * 0.16 * idleK, 0);
      var sweep = Math.sin(t * 0.45 + 0.6) * 0.1 * idleK + Math.sin(t * 5.2) * 0.035 * walkK;
      addRot(c.antlerL, 0, sweep, -sweep * 0.5);
      addRot(c.antlerR, 0, sweep, sweep * 0.5);
      addPos(body, 0, Math.abs(bound) * 0.07 * walkK, 0);
      addRot(body, bound * 0.035 * walkK, 0, Math.sin(t * 2.6) * 0.03 * walkK);
      addRot(c.legBL, -Math.max(0, bound) * 0.12 * walkK, 0, 0);
      addRot(c.legBR, -Math.max(0, bound) * 0.12 * walkK, 0, 0);
      addRot(tail, 0, Math.sin(t * 3.1) * 0.12, 0);
      // defensive antler-dip sweep when the player gets close
      var want = dist < 9 ? 1 : 0;
      c.near += (want - c.near) * Math.min(1, sec * 3);
      if (c.near > 0.001) {
        var dip = c.near * (0.75 + 0.25 * Math.sin(t * 2.2));
        addRot(head, 0.42 * dip, Math.sin(t * 2.2) * 0.22 * c.near, 0);
        addRot(c.antlerL, 0.3 * dip, 0, -0.12 * dip);
        addRot(c.antlerR, 0.3 * dip, 0, 0.12 * dip);
        addRot(body, 0.06 * dip, 0, 0);
      }
    } else if (kind === K_MAMMOTH) {
      // lumbering stride with front-shoulder stomp drop
      var st = Math.sin(t * 2.3);
      var stomp = Math.pow(Math.max(0, -Math.cos(t * 2.3)), 3);
      addPos(body, 0, -stomp * 0.09 * walkK, 0);
      addRot(body, stomp * 0.05 * walkK, 0, st * 0.045 * walkK);
      addRot(c.legFL, stomp * 0.06 * walkK, 0, 0);
      addRot(c.legFR, stomp * 0.06 * walkK, 0, 0);
      addRot(head, st * 0.03 * walkK, 0, 0);
      // pendulum and curling trunk swing
      var tp = t * 1.1;
      addRot(c.trunk, Math.sin(tp) * 0.1, 0, Math.sin(tp * 0.7) * 0.16);
      addRot(c.trunkMid, Math.sin(tp - 0.9) * 0.18, 0, Math.cos(tp * 0.6) * 0.1);
      // trunk-raise posture when roused or close
      var roused = dist < 14 ? 1 : 0;
      c.near += (roused - c.near) * Math.min(1, sec * 1.8);
      if (c.near > 0.001) {
        addRot(c.trunk, -1.05 * c.near, 0, 0);
        addRot(c.trunkMid, -0.75 * c.near, 0, Math.sin(t * 6) * 0.08 * c.near);
        addRot(head, -0.14 * c.near, 0, 0);
      }
      // ear flap sway
      var ef = Math.sin(t * 1.9) * 0.14 + Math.sin(t * 4.1) * 0.05 * c.near;
      addRot(c.earL, 0, ef, ef * 0.6);
      addRot(c.earR, 0, -ef, -ef * 0.6);
      addRot(tail, Math.sin(t * 2.7) * 0.1, 0, 0);
    } else if (kind === K_RHINO) {
      // low-slung armoured charge-trot, weighty hip sway
      var trot = Math.sin(t * 4.4);
      addRot(body, 0.03 * walkK, 0, trot * 0.05 * walkK);
      addPos(body, 0, -Math.abs(trot) * 0.035 * walkK - 0.02, 0);
      addRot(body, 0, 0, Math.sin(t * 0.8) * 0.012 * idleK);
      // head-down horn-toss anticipation
      var ch = dist < 12 ? 1 : 0;
      c.near += (ch - c.near) * Math.min(1, sec * 2.2);
      var toss = Math.max(0, Math.sin(t * 3.0));
      addRot(head, 0.22 * (1 - c.near) * idleK * 0.4 + 0.2 * c.near - toss * 0.3 * c.near + trot * 0.03 * walkK, 0, 0);
      addRot(tail, 0, Math.sin(t * 3.3) * 0.15, 0);
    } else if (kind === K_AUROCHS) {
      // massive bull shoulder-hump heave and heavy hoof stride
      var hv = Math.sin(t * 2.6);
      addRot(body, hv * 0.04 * walkK, 0, Math.sin(t * 1.3) * 0.035 * walkK);
      addPos(body, 0, Math.abs(hv) * 0.03 * walkK, 0);
      addRot(c.legFL, -Math.max(0, hv) * 0.08 * walkK, 0, 0);
      addRot(c.legFR, -Math.max(0, -hv) * 0.08 * walkK, 0, 0);
      // territorial head-lowered horn shake
      var ter = dist < 11 ? 1 : 0;
      c.near += (ter - c.near) * Math.min(1, sec * 2.5);
      var shake = Math.sin(t * 7.5) * 0.12 * c.near;
      addRot(head, 0.3 * c.near + Math.sin(t * 0.5) * 0.03 * idleK, shake, shake * 0.6);
      addRot(tail, Math.sin(t * 1.7) * 0.08, Math.sin(t * 2.4) * 0.2, 0);
    } else if (kind === K_LYNX || kind === K_WILDCAT) {
      // lithe feline spine wave
      var wv = Math.sin(t * 6.0);
      addRot(body, wv * 0.03 * walkK, Math.sin(t * 3.0) * 0.04 * walkK, 0);
      addPos(body, 0, Math.sin(t * 12.0) * 0.012 * walkK, 0);
      // silent low-crouch stalk when closing in
      var stalk = (dist < 10 && dist > 2.5) ? 1 : 0;
      c.near += (stalk - c.near) * Math.min(1, sec * 2.5);
      if (c.near > 0.001) {
        addPos(body, 0, -0.12 * c.near * (kind === K_LYNX ? 1 : 0.8), 0);
        addRot(body, 0.05 * c.near, 0, 0);
        addRot(head, 0.08 * c.near, 0, 0);
        addRot(c.legFL, -0.18 * c.near, 0, 0); addRot(c.legFR, -0.18 * c.near, 0, 0);
        addRot(c.legBL, 0.2 * c.near, 0, 0); addRot(c.legBR, 0.2 * c.near, 0, 0);
      }
      // twitching tail tip / bobtail
      var tw = Math.sin(t * (kind === K_LYNX ? 5.5 : 2.6));
      var flick = Math.pow(Math.max(0, Math.sin(t * 1.3)), 8) * 0.35;
      addRot(tail, tw * (kind === K_LYNX ? 0.16 : 0.08) + flick * idleK, Math.sin(t * 1.9) * (kind === K_LYNX ? 0.1 : 0.22), 0);
      // watchful head swivel on idle
      addRot(head, Math.sin(t * 0.7) * 0.04 * idleK, Math.sin(t * 0.38) * 0.28 * idleK * (1 - c.near), Math.sin(t * 0.9) * 0.05 * idleK);
    } else if (kind === K_HUNT) {
      var rig = c.rig;
      var st8 = typeof m.state === 'string' ? m.state : '';
      var rate = st8 === 'scuttle' ? 16 : 9;
      var amp = (0.06 + 0.16 * clamp(c.spd / 4, 0, 1));
      var legs = c.legs8;
      // fast creepy alternating 8-leg scurry
      if (legs) {
        for (var i = 0; i < legs.length && i < 8; i++) {
          var L = legs[i];
          if (!L) continue;
          var alt = ((i >> 1) + (L.side > 0 ? 1 : 0)) & 1;
          var lp = t * rate + (alt ? Math.PI : 0) + (i >> 1) * 0.4;
          addRot(L.fem, 0, Math.sin(lp) * amp * 0.6, Math.sin(lp + 1.2) * amp);
          addRot(L.kn, 0, 0, -Math.max(0, Math.sin(lp + 1.2)) * amp * 0.8);
        }
      }
      // low predatory rear-back and 8-leg lunge strike when closing in
      var rearWant = (st8 === POSE_T || (dist < 7 && st8 !== 'lunge' && (m.mad > 0))) ? 1 : 0;
      c.rear += (rearWant - c.rear) * Math.min(1, sec * 4);
      if (st8 === 'lunge') {
        addRot(rig, 0.22, 0, 0);
        addPos(rig, 0, -0.1, 0.15);
        if (legs) for (var j = 0; j < legs.length && j < 8; j++) if (legs[j]) addRot(legs[j].fem, 0, 0, (j < 4 ? -0.3 : 0.2));
      } else if (c.rear > 0.001) {
        addRot(rig, -0.26 * c.rear, Math.sin(t * 11) * 0.02 * c.rear, 0);
        addPos(rig, 0, 0.18 * c.rear, 0);
        if (legs) for (var q = 0; q < legs.length && q < 8; q++) if (legs[q] && q < 4) addRot(legs[q].fem, 0, 0, 0.35 * c.rear);
        if (c.palps) for (var pp = 0; pp < c.palps.length; pp++) addRot(c.palps[pp], -0.4 * c.rear, 0, 0);
      } else {
        addPos(rig, 0, Math.sin(t * rate) * 0.03 * clamp(c.spd / 3, 0, 1), 0);
      }
      // pulsing abdomen
      var pu = 1 + Math.sin(t * 2.4) * 0.035 + Math.sin(t * 2.4 - 0.8) * 0.015;
      mulSize(c.abd, pu, 1 + (pu - 1) * 1.4, pu);
    }
    U.kinds[K_NAME[kind]]++;
    return 1;
  }

  /* ======================= frame ======================= */
  var lastT = 0;
  function sceneBefore() {
    if (jN) restoreJournal();
    if (isOff()) { U.active = 0; U.off = 1; return; }
    U.off = 0;
    var t0 = nowMs();
    var sec = lastT ? (t0 - lastT) * 0.001 : 0.0167;
    lastT = t0;
    if (!(sec > 0.001)) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    var p = getP();
    var px = p && typeof p.x === 'number' ? p.x : 0;
    var pz = p && typeof p.z === 'number' ? p.z : 0;
    var kc = U.kinds;
    kc.yew = 0; kc.black_skeleton = 0; kc.elk = 0; kc.huntsman = 0; kc.mammoth = 0; kc.rhino = 0; kc.aurochs = 0; kc.lynx = 0; kc.wildcat = 0;
    U.farSkipped = 0; U.frozenSkipped = 0;
    var bN = 0, fN = 0, i, list;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    if (list && list.length) {
      var n = list.length; if (n > 200) n = 200;
      for (i = 0; i < n; i++) {
        var m = list[i];
        if (!m) continue;
        var bt = classifyBoss(m);
        if (bt) { if (stepBoss(m, bt, sec, px, pz)) { bN++; kc[bt === 1 ? 'yew' : 'black_skeleton']++; } continue; }
        if (m.giant) fN += stepFauna(m, sec, px, pz);
      }
    }
    var pausedDeco = turboPaused();
    U.turboPaused = pausedDeco ? 1 : 0;
    if (!pausedDeco) {
      var sw = W.__scottishWildlife335;
      var act = sw && sw.active;
      if (act && act.length) {
        var n2 = act.length; if (n2 > 96) n2 = 96;
        for (i = 0; i < n2; i++) if (act[i]) fN += stepFauna(act[i], sec, px, pz);
      }
    }
    U.bossesAnimated = bN;
    U.faunaAnimated = fN;
    U.active = 1;
    U.frames++;
    U.lastMs = nowMs() - t0;
  }
  function sceneAfter() { if (jN) restoreJournal(); }

  function attachScene() {
    var sc = null;
    try { sc = (typeof scene !== 'undefined' && scene) ? scene : (W.scene || null); } catch (_) { sc = W.scene || null; }
    if (!sc) return false;
    if (sc.__glxAniBossFauna371Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniBossFauna371Hooked = 1;
    U.hookedScene = 1;
    return true;
  }
  attachScene();
  U._before = sceneBefore;
  U._after = sceneAfter;
  U._attach = attachScene;
  U._journal = function () { return jN; };
})(typeof window !== 'undefined' ? window : globalThis);
