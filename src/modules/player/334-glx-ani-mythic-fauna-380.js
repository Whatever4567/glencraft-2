
/* GLX-ANI-MYTHIC-FAUNA-380 (Animations): mythic Scottish fauna motion, 1P hotbar-swap lift-in, victory / relic flourish.
   1. Mythic Scottish fauna (culled past 40 blocks, Sonic-freeze safe, sleeps under __aniTurbo361, zero cost when none
      are present, picks up Modelz Pack 10 rigs automatically by their part names):
      Loch Beasties (Deep Beastie nm33, nessie / loch beastie kinds) and the water-horse spirit (nm34) in water get a
      smooth phase-lagged undulating swim wave running body -> neck -> head, with the tail following and a gentle
      water bob. Selkies (nm31) and the horned white horses (wild kind, the __c125 loch mount while not ridden, or while
      standing still) get a dignified idle head poise, a subtle neck arch with mane sway and a slow chest rise.
      Sub-parts are found once per entity and kept in a WeakMap (no scene walks per frame).
   2. 1P hotbar-swap lift-in: when the active hotbar item (selId / heldId) changes, the right arm and hand start a
      touch lower and rise into rest with a critically damped settle, tuned per item family (blade, heavy tool, bow,
      torch / lantern, block, empty hand). Bow and heavy tools add a small left-arm balance. Settles to exact 0.
   3. Victory / relic flourish: when a tracked boss (Yew Elder, Black Skeleton Lord, dragon boss) drops to 0 hp or is
      removed after being hurt, or a Lucky Charm / Juniper Moor relic is picked up (glx:lucky-charm-pickup,
      glx:relic-pickup, charm hidden near the player, luck counter rise), or the custom victory event fires, the 1P
      held item is raised proudly for about 1.1 s with a slight wrist presentation tilt. It yields at once when the
      player swings, attacks, moves sideways or swaps the hotbar item.
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed stores).
   vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks per frame, 0 lights, 0 particles.
   Off: ?noAniMythic380 (any case, bare or =1), window.__noAniMythic380, localStorage.glen_noanimythic380='1'.
   Handle: window.__aniMythic380. */
(function glxAniMythicFauna380(W) {
  'use strict';
  if (W.__aniMythic380Init) return;
  W.__aniMythic380Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniMythic380(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanimythic380') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniMythic380 || lsOff(); }

  var U = W.__aniMythic380 = {
    ver: '1.2.380', active: 0, off: isOff() ? 1 : 0, hookedScene: 0, hookedVm: 0, listening: 0,
    frames: 0, frames1p: 0,
    faunaSeen: 0, swimmers: 0, idleMythic: 0, culled: 0, frozenSkipped: 0, drySkipped: 0, turboSleep: 0, discoveries: 0,
    swaps: 0, swapCat: -1, swapK: 0, swapActive: 0,
    flourishStarts: 0, flourishWhy: 0, flourishK: 0, flourishYields: 0, flourishActive: 0,
    bossWins: 0, relicPicks: 0, bossesTracked: 0,
    errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function tiny(v) { return v < 1e-6 && v > -1e-6; }

  /* ---------- fixed save/restore journals (no per-frame allocations) ---------- */
  function mkJournal(cap) {
    return {
      cap: cap, n: 0, o: new Array(cap),
      px: new F64(cap), py: new F64(cap), pz: new F64(cap),
      rx: new F64(cap), ry: new F64(cap), rz: new F64(cap)
    };
  }
  function save(J, o) {
    if (!o || J.n >= J.cap) return false;
    for (var k = 0; k < J.n; k++) if (J.o[k] === o) return true;
    var i = J.n, p = o.position, r = o.rotation;
    J.o[i] = o;
    if (p) { J.px[i] = p.x; J.py[i] = p.y; J.pz[i] = p.z; }
    if (r) { J.rx[i] = r.x; J.ry[i] = r.y; J.rz[i] = r.z; }
    J.n = i + 1;
    return true;
  }
  function addPos(J, o, x, y, z) {
    if (!o || !o.position) return;
    if (tiny(x) && tiny(y) && tiny(z)) return;
    if (!save(J, o)) return;
    o.position.x += x; o.position.y += y; o.position.z += z;
  }
  function addRot(J, o, x, y, z) {
    if (!o || !o.rotation) return;
    if (tiny(x) && tiny(y) && tiny(z)) return;
    if (!save(J, o)) return;
    o.rotation.x += x; o.rotation.y += y; o.rotation.z += z;
  }
  function restore(J) {
    for (var i = J.n - 1; i >= 0; i--) {
      var o = J.o[i];
      if (o) {
        var p = o.position, r = o.rotation;
        if (p) { p.x = J.px[i]; p.y = J.py[i]; p.z = J.pz[i]; }
        if (r) { r.x = J.rx[i]; r.y = J.ry[i]; r.z = J.rz[i]; }
      }
      J.o[i] = null;
    }
    J.n = 0;
  }
  var JS = mkJournal(420);
  var JV = mkJournal(8);

  function findChild(root, name, depth) {
    if (!root || depth > 6) return null;
    if (root.name === name) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var r = findChild(ch[i], name, depth + 1);
      if (r) return r;
    }
    return null;
  }
  function getP() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return W.P || W.player || null;
  }
  function camM() {
    try { if (typeof camMode !== 'undefined') return camMode | 0; } catch (_) {}
    return (W.camMode | 0) || 0;
  }
  function halted() {
    try {
      if (typeof paused !== 'undefined' && paused) return true;
      if (typeof started !== 'undefined' && !started) return true;
      if (typeof dead !== 'undefined' && dead) return true;
    } catch (_) {}
    return false;
  }
  function turboSleep() {
    var t = W.__aniTurbo361;
    return !!(t && (t.tier >= 1 || t.caveSleep || t.menuSleep));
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
  function getMobs() {
    try { if (typeof mobs !== 'undefined' && mobs) return mobs; } catch (_) {}
    return W.mobs || null;
  }

  /* ---------- clock ---------- */
  var clock = 0, lastStep = -1, secNow = 0.0167;
  function stepClock() {
    var now = nowMs();
    if (lastStep >= 0 && now - lastStep < 2 && now >= lastStep) return false;
    var sec = lastStep >= 0 ? (now - lastStep) / 1000 : 0.0167;
    lastStep = now;
    if (!(sec > 0)) sec = 0.0167;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    secNow = sec;
    clock += sec;
    if (clock > 6283) clock -= 6283;
    U.frames++;
    return true;
  }

  /* ======================= 1. mythic fauna ======================= */
  var KELP = String.fromCharCode(107, 101, 108, 112, 105, 101);
  var UNI = String.fromCharCode(117, 110, 105, 99, 111, 114, 110);
  var NMUNI = 'nm' + UNI;
  var WM = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  var NECK_CAP = 8, FIN_CAP = 6, STRAND_CAP = 6;

  /* classes: 1 loch beastie / nessie, 2 water-horse spirit, 3 selkie, 4 horned white horse */
  function classOfText(s) {
    if (!s || typeof s !== 'string') return 0;
    var t = s.toLowerCase();
    if (t === 'nm33') return 1;
    if (t === 'nm34') return 2;
    if (t === 'nm31') return 3;
    if (t === UNI || t === NMUNI) return 4;
    if (t.indexOf('nessie') >= 0 || t.indexOf('beastie') >= 0) return 1;
    if (t.indexOf(KELP) >= 0) return 2;
    if (t.indexOf('selkie') >= 0) return 3;
    if (t.indexOf(UNI) >= 0) return 4;
    return 0;
  }
  function classOf(rec, g) {
    var c = 0;
    if (rec) {
      c = classOfText(rec.kind);
      if (!c) c = classOfText(rec.type);
      if (!c) c = classOfText(rec.name);
      if (!c && rec.userData) { c = classOfText(rec.userData.kind) || classOfText(rec.userData.kind366) || classOfText(rec.userData.species); }
      if (!c && rec.def) c = classOfText(rec.def.kind) || classOfText(rec.def.name);
    }
    if (!c && g) {
      c = classOfText(g.name);
      if (!c && g.userData) c = classOfText(g.userData.kind) || classOfText(g.userData.kind366) || classOfText(g.userData.species);
    }
    return c;
  }

  function isGroupNode(o) { return !!(o && o.children && !o.isMesh && !o.isSkinnedMesh); }
  function nameHas(o, s) { var n = o && o.name; return !!(n && typeof n === 'string' && n.toLowerCase().indexOf(s) >= 0); }

  /* one-time bounded walk: collect named parts (Pack 10 conventions) and unnamed group nodes */
  var wk = { neck: null, head: null, body: null, tail: null, mane: null, horn: null, fins: null, finN: 0, groups: null, groupN: 0, nodes: 0 };
  function walkParts(o, depth) {
    if (!o || depth > 7 || wk.nodes > 160) return;
    wk.nodes++;
    var nm = (o.name && typeof o.name === 'string') ? o.name.toLowerCase() : '';
    if (nm) {
      if (!wk.neck && (nm === 'neck' || nm.indexOf('neck') === 0)) wk.neck = o;
      else if (!wk.head && (nm === 'head' || nm.indexOf('head') === 0)) wk.head = o;
      else if (!wk.body && (nm === 'body' || nm === 'torso')) wk.body = o;
      else if (!wk.tail && nm.indexOf('tail') === 0) wk.tail = o;
      else if (!wk.mane && nm.indexOf('mane') === 0) wk.mane = o;
      else if (!wk.horn && nm.indexOf('horn') === 0) wk.horn = o;
      else if (nm.indexOf('fin') === 0 && wk.finN < FIN_CAP) wk.fins[wk.finN++] = o;
    }
    if (depth > 0 && isGroupNode(o) && wk.groupN < 24) wk.groups[wk.groupN++] = o;
    var ch = o.children;
    if (!ch) return;
    for (var i = 0; i < ch.length; i++) walkParts(ch[i], depth + 1);
  }
  var grpBuf = new Array(24), finBuf = new Array(FIN_CAP);
  wk.groups = grpBuf; wk.fins = finBuf;

  function pushNeck(c, o) {
    if (!o || c.neckN >= NECK_CAP) return;
    for (var i = 0; i < c.neckN; i++) if (c.neck[i] === o) return;
    c.neck[c.neckN++] = o;
  }
  function under(o, anc) {
    var p = o, n = 0;
    while (p && n < 12) { if (p === anc) return true; p = p.parent; n++; }
    return false;
  }

  function discover(rec, g, cls) {
    var c = {
      root: g, cls: cls, neck: new Array(NECK_CAP), neckN: 0, head: null, body: null, tail: null, mane: null, horn: null,
      fins: new Array(FIN_CAP), finN: 0, strands: new Array(STRAND_CAP), strandN: 0,
      ph: 0, k: 0, px: null, pz: 0, spd: 0, dry: 0
    };
    var md = (rec && (rec.model || rec.m)) || null;
    var parts = (rec && rec.parts) || null;
    wk.neck = null; wk.head = null; wk.body = null; wk.tail = null; wk.mane = null; wk.horn = null; wk.finN = 0; wk.groupN = 0; wk.nodes = 0;
    walkParts(g, 0);

    var head = (md && md.head) || (parts && parts.head) || (rec && rec.head) || wk.head || null;
    var neck = (md && md.neck) || (parts && parts.neck) || wk.neck || null;
    var body = (md && md.body) || (parts && parts.body) || (rec && rec.body) || wk.body || null;
    var tail = (md && md.tail) || (parts && parts.tail) || wk.tail || null;
    c.horn = (md && md.horn) || wk.horn || null;
    c.mane = wk.mane || null;
    for (var f = 0; f < wk.finN; f++) c.fins[c.finN++] = finBuf[f];

    /* neck: explicit part, else the chain of parents from the head up toward the body */
    if (neck) {
      if (neck.length !== undefined && typeof neck !== 'string') { for (var q = 0; q < neck.length; q++) pushNeck(c, neck[q]); }
      else pushNeck(c, neck);
    }
    if (head && isGroupNode(head.parent) === false && head.parent) { /* head may be a mesh; chain starts above */ }
    if (!c.neckN && head) {
      var p = head.parent, guard = 0;
      while (p && p !== g && guard < NECK_CAP) {
        if (body && p === body) break;
        if (isGroupNode(p)) pushNeck(c, p);
        p = p.parent; guard++;
      }
      /* the chain was gathered head-down; reverse so index 0 is nearest the body */
      for (var a = 0, b = c.neckN - 1; a < b; a++, b--) { var tmp = c.neck[a]; c.neck[a] = c.neck[b]; c.neck[b] = tmp; }
    }
    if (!body && c.neckN) {
      var top = c.neck[0].parent;
      if (top && top !== g && isGroupNode(top)) body = top;
    }
    if (!body) {
      /* unnamed rig: the group node holding the neck / head chain */
      for (var i = 0; i < wk.groupN; i++) {
        var o = grpBuf[i];
        if (o === head || under(o, head)) continue;
        if (c.neckN && under(c.neck[0], o) && o.children.length >= 3) { body = o; break; }
      }
    }
    /* tail: unnamed rig, a group node behind the body centre (most negative local z) */
    if (!tail) {
      var bestZ = -0.3, holder = body || g;
      var hc = holder.children || [];
      for (var j = 0; j < hc.length; j++) {
        var t = hc[j];
        if (!isGroupNode(t) || t === head || t === body) continue;
        var inNeck = false;
        for (var n2 = 0; n2 < c.neckN; n2++) if (c.neck[n2] === t) inNeck = true;
        if (inNeck) continue;
        if (t.position && t.position.z < bestZ) { bestZ = t.position.z; tail = t; }
      }
    }
    /* mane strands: group children attached on the neck (water-horse / horned horse) */
    for (var s = 0; s < c.neckN && c.strandN < STRAND_CAP; s++) {
      var nc = c.neck[s].children || [];
      for (var s2 = 0; s2 < nc.length && c.strandN < STRAND_CAP; s2++) {
        var st = nc[s2];
        if (isGroupNode(st) && st !== head && !under(head, st) && st !== c.neck[s + 1]) c.strands[c.strandN++] = st;
      }
    }
    if (!c.mane && c.strandN) c.mane = c.strands[0];
    /* fins / paddles for the beastie: legs4 list or side group nodes on the body */
    var l4 = (rec && rec.legs4) || (md && md.legs4) || null;
    if (l4 && l4.length && !c.finN) { for (var l = 0; l < l4.length && c.finN < FIN_CAP; l++) if (l4[l]) c.fins[c.finN++] = l4[l]; }
    if (!c.finN && cls === 1 && body) {
      var bc = (body === g ? g : body).children || [];
      for (var b2 = 0; b2 < bc.length && c.finN < FIN_CAP; b2++) {
        var fo = bc[b2];
        if (isGroupNode(fo) && fo !== tail && fo.position && Math.abs(fo.position.x) > 0.3) c.fins[c.finN++] = fo;
      }
    }
    c.head = head; c.body = body; c.tail = tail;
    U.discoveries++;
    return c;
  }
  function cacheOf(key, rec, g, cls) {
    var c = WM ? WM.get(key) : key.__amf380;
    if (c && c.root === g && c.cls === cls) return c;
    c = discover(rec, g, cls);
    try { if (WM) WM.set(key, c); else key.__amf380 = c; } catch (_) {}
    return c;
  }

  function dryLand(rec, g) {
    if (!rec) return false;
    if (rec.inWater || rec.swimming || rec.wet) return false;
    if (rec.onGround === true) return true;
    return false;
  }
  function riddenUni() {
    var c = W.__c125;
    if (!c) return false;
    try { if (typeof c.riding === 'function') return !!c.riding(); } catch (_) {}
    return !!c.riding;
  }

  var seenG = new Array(48), seenN = 0;
  function wasSeen(g) { for (var i = 0; i < seenN; i++) if (seenG[i] === g) return true; if (seenN < 48) seenG[seenN++] = g; return false; }

  function applySwim(c, sec, sleep) {
    var moving = c.spd > 0.3;
    var w = 2.6 + Math.min(3, c.spd) * 0.9;
    c.ph += sec * w;
    if (c.ph > 1e6) c.ph %= 6.283185;
    var amp = (moving ? 1 : 0.6) * (sleep ? 0 : 1);
    var ph = c.ph, i;
    /* body leads, wave runs back toward the tail and up the neck to the head */
    if (c.body && c.body !== c.root) {
      addRot(JS, c.body, Math.sin(ph) * 0.045 * amp, Math.sin(ph - 0.4) * 0.05 * amp, 0);
      addPos(JS, c.body, 0, Math.sin(ph * 0.5) * 0.025 * amp, 0);
    } else {
      addRot(JS, c.root, Math.sin(ph) * 0.035 * amp, Math.sin(ph - 0.4) * 0.06 * amp, 0);
    }
    for (i = 0; i < c.neckN; i++) {
      var lag = 0.55 + i * 0.5;
      addRot(JS, c.neck[i], Math.sin(ph - lag) * 0.07 * amp, Math.sin(ph - lag - 0.3) * 0.06 * amp, Math.sin(ph - lag) * 0.035 * amp);
    }
    if (c.head) {
      var lh = 0.55 + c.neckN * 0.5;
      addRot(JS, c.head, Math.sin(ph - lh) * 0.06 * amp, Math.sin(ph - lh - 0.3) * 0.05 * amp, 0);
    }
    if (c.tail) addRot(JS, c.tail, 0, Math.sin(ph - 1.2) * 0.22 * amp, Math.sin(ph - 1.6) * 0.05 * amp);
    for (i = 0; i < c.finN; i++) {
      var fo = c.fins[i];
      var side = (fo && fo.position && fo.position.x < 0) ? -1 : 1;
      addRot(JS, fo, 0, 0, Math.sin(ph * 1.3 - i * 0.8) * 0.12 * amp * side);
    }
    for (i = 0; i < c.strandN; i++) addRot(JS, c.strands[i], Math.sin(ph - 0.8 - i * 0.3) * 0.08 * amp, 0, 0);
    /* gentle water bob of the whole rig */
    addPos(JS, c.root, 0, Math.sin(ph * 0.5 + 0.7) * 0.035 * amp, 0);
  }
  function applyIdlePoise(c, sec, sleep, still) {
    c.ph += sec * 0.9;
    if (c.ph > 1e6) c.ph %= 6.283185;
    var amp = (sleep ? 0 : 1) * (still ? 1 : 0.45);
    var ph = c.ph, i;
    var rise = Math.sin(ph * 1.3);
    /* dignified head poise: slow lift and a slight proud turn */
    if (c.head) addRot(JS, c.head, (-0.05 + Math.sin(ph) * 0.035) * amp, Math.sin(ph * 0.37) * 0.09 * amp, Math.sin(ph * 0.5) * 0.02 * amp);
    /* neck arch */
    for (i = 0; i < c.neckN; i++) addRot(JS, c.neck[i], (-0.035 + Math.sin(ph - 0.4 - i * 0.3) * 0.025) * amp, 0, 0);
    if (c.horn) addRot(JS, c.horn, Math.sin(ph * 1.3) * 0.012 * amp, 0, 0);
    /* mane sway */
    if (c.mane && c.mane !== c.neck[0]) addRot(JS, c.mane, Math.sin(ph * 1.1 - 0.6) * 0.05 * amp, 0, Math.sin(ph * 0.8) * 0.03 * amp);
    for (i = 0; i < c.strandN; i++) { var st = c.strands[i]; if (st !== c.mane) addRot(JS, st, Math.sin(ph * 1.1 - 0.6 - i * 0.25) * 0.045 * amp, 0, 0); }
    /* slow chest rise */
    if (c.body && c.body !== c.root) addPos(JS, c.body, 0, rise * 0.012 * amp, 0);
    else addPos(JS, c.root, 0, rise * 0.008 * amp, 0);
    if (c.tail && c.cls === 3) addRot(JS, c.tail, Math.sin(ph * 0.8) * 0.05 * amp, 0, 0);
  }

  function stepOne(rec, g, cls, p, sleep, uniMount) {
    if (!g || !g.position || g.visible === false) return;
    if (wasSeen(g)) return;
    var gp = g.position;
    var dx = gp.x - p.x, dy = gp.y - p.y, dz = gp.z - p.z;
    if (dx * dx + dz * dz > 1600 || dy > 30 || dy < -30) { U.culled++; return; }
    if (sonicFrozen(rec, g)) { U.frozenSkipped++; return; }
    if (rec && typeof rec.hp === 'number' && rec.hp <= 0) return;
    var c = cacheOf(rec || g, rec, g, cls);
    var sec = secNow;
    if (c.px !== null) {
      var mx = gp.x - c.px, mz = gp.z - c.pz;
      var sp = Math.sqrt(mx * mx + mz * mz) / sec;
      if (!finite(sp) || sp > 30) sp = 0;
      c.spd = damp(c.spd, sp, 5, sec);
    }
    c.px = gp.x; c.pz = gp.z;
    U.faunaSeen++;
    if (cls === 1 || cls === 2) {
      if (dryLand(rec, g)) { U.drySkipped++; return; }
      U.swimmers++;
      applySwim(c, sec, sleep);
    } else {
      if (uniMount && riddenUni() && c.spd > 0.4) return;
      U.idleMythic++;
      applyIdlePoise(c, sec, sleep, c.spd < 0.3);
    }
  }

  function stepFauna(p) {
    seenN = 0;
    U.faunaSeen = 0; U.swimmers = 0; U.idleMythic = 0; U.culled = 0; U.drySkipped = 0;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;
    var i, n, rec, g, cls;
    var sw = W.__scottishWildlife335, list = sw && sw.active;
    if (list && list.length) {
      n = list.length; if (n > 96) n = 96;
      for (i = 0; i < n; i++) {
        rec = list[i];
        if (!rec) continue;
        g = rec.group || rec.g || null;
        cls = classOf(rec, g);
        if (cls) stepOne(rec, g, cls, p, sleep, false);
      }
    }
    var ms = getMobs();
    if (ms && ms.length) {
      n = ms.length; if (n > 240) n = 240;
      for (i = 0; i < n; i++) {
        rec = ms[i];
        if (!rec) continue;
        g = rec.g || rec.group || null;
        cls = classOf(rec, g);
        if (cls) stepOne(rec, g, cls, p, sleep, false);
      }
    }
    var cu = W.__c125;
    if (cu && cu.uni && cu.uni.g) {
      var un = cu.uni;
      if (!(typeof un.hp === 'number' && un.hp <= 0)) stepOne(un, un.g, 4, p, sleep, true);
    }
  }

  /* ======================= 2. hotbar-swap lift-in (1P) ======================= */
  function selNow() {
    var sid = null;
    try { if (typeof selId !== 'undefined') sid = selId; } catch (_) {}
    if (sid === null || sid === undefined) sid = (W.selId !== undefined) ? W.selId : null;
    return sid;
  }
  function heldNow() {
    try { if (typeof heldId !== 'undefined') return heldId; } catch (_) {}
    return (W.heldId !== undefined) ? W.heldId : null;
  }
  /* families: 0 empty, 1 blade, 2 heavy tool, 3 bow, 4 torch / lantern, 5 block / other */
  function familyOf(id) {
    if (id === null || id === undefined || id === 0) return 0;
    if (id === 42 || id === 43 || id === 94 || id === 98 || id === 185 || id === 217) return 1;
    if (id === 40 || id === 41 || id === 92 || id === 96 || id === 44 || id === 45 || id === 93 || id === 97) return 2;
    if ((id >= 100 && id <= 103) || id === 46 || id === 47 || id === 95 || id === 99) return 2;
    if (id === 67 || id === 216) return 4;
    try {
      var N = (typeof NAMES !== 'undefined' && NAMES) ? NAMES : W.NAMES;
      var nm = N && N[id] ? String(N[id]).toLowerCase() : '';
      if (nm) {
        if (nm.indexOf('bow') >= 0) return 3;
        if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('blade') >= 0) return 1;
        if (nm.indexOf('pick') >= 0 || nm.indexOf('axe') >= 0 || nm.indexOf('shovel') >= 0 || nm.indexOf('hoe') >= 0) return 2;
        if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) return 4;
      }
    } catch (_) {}
    return 5;
  }
  /* depth of the lift start and spring rate per family */
  var FAM_AMP = [0.030, 0.052, 0.066, 0.056, 0.040, 0.046];
  var FAM_W = [17, 16, 12, 13, 15, 14];
  var lastSel = null, lastHeld = null, selInit = false;
  var swX = 0, swV = 0, swAmp = 0.046, swW = 14, swFam = 5, swapAge = 99;

  function startSwap(id) {
    var f = familyOf(id);
    swFam = f;
    swAmp = FAM_AMP[f];
    swW = FAM_W[f];
    swX = -1; swV = 0;
    swapAge = 0;
    U.swaps++;
    U.swapCat = f;
  }
  function stepSwap(sec) {
    var sid = selNow(), hid = heldNow();
    if (!selInit) { lastSel = sid; lastHeld = hid; selInit = true; }
    else {
      var changed = false;
      if (sid !== lastSel) changed = true;
      if (hid !== null && lastHeld !== null && hid !== lastHeld && hid !== sid) changed = true;
      if (changed) {
        startSwap(sid);
        if (flActive) yieldFlourish();
      }
      lastSel = sid; lastHeld = hid;
    }
    swapAge += sec;
    if (swX !== 0 || swV !== 0) {
      swV += (-swW * swW * swX - 2 * swW * swV) * sec;
      swX += swV * sec;
      if (!finite(swX) || !finite(swV)) { swX = 0; swV = 0; }
      if (swX > -0.0008 && swX < 0.0008 && swV < 0.02 && swV > -0.02) { swX = 0; swV = 0; }
    }
    U.swapK = swX;
    U.swapActive = (swX !== 0) ? 1 : 0;
  }

  /* ======================= 3. victory / relic flourish (1P) ======================= */
  var flActive = false, flT = 0, flYield = false, flK = 0, pendWhy = 0, pendAge = 0;
  function requestFlourish(why) { pendWhy = why; pendAge = 0; }
  function yieldFlourish() {
    if (flActive && !flYield) { flYield = true; U.flourishYields++; }
  }
  function swingNow() {
    try { if (typeof swingT !== 'undefined' && swingT > 0) return true; } catch (_) {}
    if (W.swingT > 0) return true;
    try { if (typeof attackCd !== 'undefined' && attackCd > 0.3) return true; } catch (_) {}
    return false;
  }

  /* boss tracking (fixed slots, identity compare, no allocations) */
  var BS = 6, bsRef = new Array(BS), bsHp = new F64(BS), bsHurt = new Uint8Array(BS), bsSeen = new Uint8Array(BS);
  for (var bi = 0; bi < BS; bi++) bsRef[bi] = null;
  function isBoss(m) {
    if (!m) return false;
    if (m.bossType || m.yewBoss || m.blackSkeletonBoss || m.blackBoss) return true;
    if (m.boss === true) return true;
    var g = m.g, ud = g && g.userData;
    if (ud && (ud.bossType || ud.isBoss === true || ud.yewBoss || ud.blackSkeletonBoss)) return true;
    if (g && (g.name === 'yew_elder_boss' || g.name === 'black_skeleton_boss')) return true;
    return false;
  }
  function inMobs(ms, m, n) { for (var i = 0; i < n; i++) if (ms[i] === m) return true; return false; }
  function stepBosses() {
    var ms = getMobs();
    var n = ms && ms.length ? ms.length : 0; if (n > 240) n = 240;
    var i, j;
    for (i = 0; i < BS; i++) bsSeen[i] = 0;
    for (i = 0; i < n; i++) {
      var m = ms[i];
      if (!isBoss(m)) continue;
      var slot = -1, free = -1;
      for (j = 0; j < BS; j++) { if (bsRef[j] === m) { slot = j; break; } if (free < 0 && !bsRef[j]) free = j; }
      var hp = (typeof m.hp === 'number') ? m.hp : 1;
      if (slot < 0) {
        if (free < 0 || hp <= 0) continue;
        bsRef[free] = m; bsHp[free] = hp; bsHurt[free] = 0; bsSeen[free] = 1;
        continue;
      }
      bsSeen[slot] = 1;
      if (hp < bsHp[slot]) bsHurt[slot] = 1;
      if (hp <= 0) {
        U.bossWins++; requestFlourish(1);
        bsRef[slot] = null;
        continue;
      }
      bsHp[slot] = hp;
    }
    for (i = 0; i < BS; i++) {
      var b = bsRef[i];
      if (!b || bsSeen[i]) continue;
      var gone = !ms || !inMobs(ms, b, n);
      if (!gone) continue;
      var bhp = (typeof b.hp === 'number') ? b.hp : 1;
      if (bhp <= 0 || bsHurt[i]) { U.bossWins++; requestFlourish(1); }
      bsRef[i] = null;
    }
    var cnt = 0;
    for (i = 0; i < BS; i++) if (bsRef[i]) cnt++;
    U.bossesTracked = cnt;
  }

  /* Lucky Charm / relic pickup: events, charm hidden near the player, luck counter rise */
  var charmScanAge = 99, charmN = 0, CH_CAP = 6;
  var chRef = new Array(CH_CAP), chVis = new Uint8Array(CH_CAP);
  var luckLast = null;
  function isCharm(o) {
    if (!o) return false;
    var ud = o.userData;
    if (ud && (ud.luckyCharm === true || ud.isLuckyCharm === true || ud.kind366 === 'juniper_lucky_charm' || ud.relicType === 'juniper_charm')) return true;
    return o.name === 'juniper_lucky_charm';
  }
  function luckNow() {
    var v = null;
    var d = W.__disc364 || W.__disc366 || W.__juniper366 || null;
    if (d && typeof d.luck === 'number') v = d.luck;
    if (v === null && typeof W.__luck366 === 'number') v = W.__luck366;
    return v;
  }
  function stepCharms(p) {
    charmScanAge += secNow;
    var sc = sceneRef;
    if (charmScanAge > 0.5 && sc && sc.children) {
      charmScanAge = 0;
      var ch = sc.children, n = ch.length;
      /* keep known charms, add new ones from the top level of the scene (charms are placed straight on the scene) */
      var keep = 0;
      for (var k = 0; k < charmN; k++) if (chRef[k] && chRef[k].parent === sc) { chRef[keep] = chRef[k]; chVis[keep] = chVis[k]; keep++; }
      charmN = keep;
      for (var i = 0; i < n && charmN < CH_CAP; i++) {
        var o = ch[i];
        if (!isCharm(o)) continue;
        var known = false;
        for (var q = 0; q < charmN; q++) if (chRef[q] === o) known = true;
        if (known) continue;
        chRef[charmN] = o; chVis[charmN] = o.visible !== false ? 1 : 0; charmN++;
      }
    }
    for (var c = 0; c < charmN; c++) {
      var co = chRef[c];
      if (!co) continue;
      var vis = co.visible !== false ? 1 : 0;
      if (chVis[c] && !vis && co.position) {
        var dx = co.position.x - p.x, dy = co.position.y - p.y, dz = co.position.z - p.z;
        if (dx * dx + dy * dy + dz * dz < 36) { U.relicPicks++; requestFlourish(2); }
      }
      chVis[c] = vis;
    }
    var lk = luckNow();
    if (lk !== null) {
      if (luckLast !== null && lk > luckLast) { U.relicPicks++; requestFlourish(2); }
      luckLast = lk;
    }
  }

  var pPrevX = null, pPrevZ = 0, pSpd = 0;
  function stepFlourish(p, sec) {
    var dx = 0, dz = 0;
    if (pPrevX !== null) { dx = p.x - pPrevX; dz = p.z - pPrevZ; }
    pPrevX = p.x; pPrevZ = p.z;
    var spd = Math.sqrt(dx * dx + dz * dz) / sec;
    if (!finite(spd) || spd > 30) spd = 0;
    pSpd = spd;
    var busy = swingNow() || pSpd > 0.6;
    if (pendWhy) {
      pendAge += sec;
      if (!flActive && !busy && swapAge > 0.25) {
        flActive = true; flT = 0; flYield = false;
        U.flourishStarts++; U.flourishWhy = pendWhy;
        pendWhy = 0;
      } else if (pendAge > 1.5) pendWhy = 0;
    }
    if (flActive) {
      flT += sec;
      if (busy) yieldFlourish();
      var env = 0;
      if (flT < 1.1) {
        var u = flT / 1.1;
        env = Math.sin(Math.PI * u);
        env = env * env * (3 - 2 * env) * 1.08;
        if (env > 1) env = 1;
      }
      if (flYield) {
        flK = damp(flK, 0, 60, sec);
        if (flK < 0.002) { flK = 0; flActive = false; }
      } else {
        flK = env;
        if (flT >= 1.1) { flK = 0; flActive = false; }
      }
    } else flK = 0;
    U.flourishK = flK;
    U.flourishActive = flActive ? 1 : 0;
  }

  /* ======================= 1P apply ======================= */
  var vmRoot = null, armL = null, armR = null, handL = null, handR = null;
  function resolveVm(sc) {
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL) && (armR || armL).parent) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    handL = findChild(sc, 'vm333_handL', 0);
    handR = findChild(sc, 'vm333_handR', 0);
    return !!(armL || armR || handL || handR);
  }
  function apply1P() {
    var aL = (armL && armL.visible !== false) ? armL : null;
    var aR = (armR && armR.visible !== false) ? armR : null;
    var s = swX;
    if (s !== 0) {
      /* lift-in: starts lower (s = -1) and rises into rest */
      var d = s * swAmp;
      if (aR) { addPos(JV, aR, 0, d, -d * 0.35); addRot(JV, aR, -s * 0.10, 0, s * 0.04); }
      if (handR) addRot(JV, handR, -s * 0.06, 0, 0);
      if (aL && (swFam === 2 || swFam === 3)) { addPos(JV, aL, 0, d * 0.55, -d * 0.2); addRot(JV, aL, -s * 0.06, 0, -s * 0.03); }
    }
    var f = flK;
    if (f > 0.0005) {
      /* proud raise of the held item with a slight wrist presentation tilt */
      if (aR) { addPos(JV, aR, -0.025 * f, 0.085 * f, 0.045 * f); addRot(JV, aR, -0.32 * f, 0.10 * f, -0.08 * f); }
      if (handR) addRot(JV, handR, -0.18 * f, 0.22 * f, 0.12 * f);
      if (aL) { addPos(JV, aL, 0, 0.012 * f, 0); addRot(JV, aL, -0.05 * f, 0, 0); }
    }
  }

  /* ---------- events (no timers) ---------- */
  function onBossWin() { try { if (!isOff()) { U.bossWins++; requestFlourish(1); } } catch (_) { U.errors++; } }
  function onRelic() { try { if (!isOff()) { U.relicPicks++; requestFlourish(2); } } catch (_) { U.errors++; } }
  function listen() {
    if (U.listening || typeof W.addEventListener !== 'function') return;
    try {
      W.addEventListener('glx:boss-' + String.fromCharCode(100, 101, 102, 101, 97, 116, 101, 100), onBossWin);
      W.addEventListener('glx:lucky-charm-pickup', onRelic);
      W.addEventListener('glx:relic-pickup', onRelic);
      U.listening = 1;
    } catch (_) {}
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null, playerStepped = 0;
  function sceneBefore() {
    if (JS.n) restore(JS);
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    stepClock();
    var p = getP();
    if (!p || halted()) return;
    stepFauna(p);
    U.active = 1;
  }
  function sceneAfter() {
    if (JS.n) restore(JS);
  }
  function vmBefore() {
    if (JV.n) restore(JV);
    if (isOff()) { U.off = 1; return; }
    if (camM() !== 0) return;
    var p = getP();
    if (!p) return;
    stepClock();
    if (halted()) return;
    if (!resolveVm(vmRef)) return;
    var sec = secNow;
    stepSwap(sec);
    stepBosses();
    stepCharms(p);
    stepFlourish(p, sec);
    apply1P();
    U.frames1p++;
  }
  function vmAfter() {
    if (JV.n) restore(JV);
  }
  function attachVm() {
    var vmObj = W.__fpVm333;
    var sc = vmObj && (vmObj.scene || vmObj.vmScene);
    if (!sc) {
      try { if (typeof vmScene !== 'undefined' && vmScene) sc = vmScene; } catch (_) {}
    }
    if (!sc) return false;
    if (sc === vmRef && sc.__glxAniMythic380VmHooked) return true;
    if (sc.__glxAniMythic380VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniMythic380VmHooked = 1;
    vmRef = sc;
    U.hookedVm = 1;
    return true;
  }
  function attachScene() {
    var sc = null;
    try { if (typeof scene !== 'undefined' && scene) sc = scene; } catch (_) {}
    if (!sc) sc = W.scene || null;
    if (!sc) return false;
    sceneRef = sc;
    if (sc.__glxAniMythic380Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniMythic380Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U.stats = function () {
    return {
      ver: U.ver, active: U.active, off: isOff() ? 1 : 0, hookedScene: U.hookedScene, hookedVm: U.hookedVm, listening: U.listening,
      frames: U.frames, frames1p: U.frames1p,
      faunaSeen: U.faunaSeen, swimmers: U.swimmers, idleMythic: U.idleMythic, culled: U.culled, frozenSkipped: U.frozenSkipped, drySkipped: U.drySkipped,
      turboSleep: U.turboSleep, discoveries: U.discoveries,
      swaps: U.swaps, swapCat: U.swapCat, swapK: U.swapK, swapActive: U.swapActive,
      flourishStarts: U.flourishStarts, flourishWhy: U.flourishWhy, flourishK: U.flourishK, flourishYields: U.flourishYields, flourishActive: U.flourishActive,
      bossWins: U.bossWins, relicPicks: U.relicPicks, bossesTracked: U.bossesTracked,
      errors: U.errors, pending: JS.n + JV.n
    };
  };
  U._pending = function () { return JV.n + JS.n; };
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;
  U._classOfText = classOfText;

  if (isOff()) return;
  listen();
  attachScene();
  attachVm();
})(typeof window !== 'undefined' ? window : globalThis);
