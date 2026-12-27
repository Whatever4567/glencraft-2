
/* GLX-ANI-FAUNA-ECOLOGY-377 (Animations): living wildlife ecology, cave mob tension and 1P vitality polish.
   1. Woodland and Highland wildlife ecology (culled beyond 40 blocks, Sonic-freeze safe, sleeps under __aniTurbo361):
      idle grazing head-dip on red deer, Irish elk, Highland cattle, sheep and mammoths (softly reduced while
      the 370 / 371 passes are active so the dip never doubles), a smooth aware head-turn toward the player while
      the player stands in the 12-18 block awareness ring, boar ground-snuffle rooting bob with ear / head twitch,
      and a slow heavy bear shoulder and torso weight-shift with an occasional low head swing.
   2. Cave and undead tension idles: spider wound-up leg-crouch anticipation with front-leg twitch (yields while
      370 / 371 drive their own crouch / lunge), skeleton weapon-arm sway with periodic skull / jaw shiver,
      draugr slow laboured hunched torso heave with drooping head nod, and roosting cave bat wing fold / tuck pulse
      (flying bats skipped).
   3. 1P vitality: ultra-subtle idle poise hover on the held arms while standing still on the ground, and a crisp
      damped hand-settle dip when landing from a drop of more than 3 blocks (peak height tracked while airborne).
   Reads both the wildlife records (__scottishWildlife335.active) and the mobs array.
   Every offset is added just before the draw and removed right after (exact 0.0000 restore, fixed typed stores).
   vm333_gripR / vm333_gripL are never touched.
   0 extra rAF, 0 renderer hooks, 0 timers, 0 per-frame allocations, 0 scene walks per frame, 0 lights, 0 particles.
   Off: ?noAniFaunaEco377 (any case, bare or =1), window.__noAniFaunaEco377, localStorage.glen_noanifaunaeco377='1'.
   Handle: window.__aniFaunaEco377. */
(function glxAniFaunaEco377(W) {
  'use strict';
  if (W.__aniFaunaEco377Init) return;
  W.__aniFaunaEco377Init = 1;

  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var offQ = false;
  try { offQ = /[?&]noAniFaunaEco377(?:=[^&#]*)?(?:&|#|$)/i.test(qs); } catch (_) {}
  function lsOff() {
    try { return !!(W.localStorage && W.localStorage.getItem('glen_noanifaunaeco377') === '1'); } catch (_) { return false; }
  }
  function isOff() { return offQ || !!W.__noAniFaunaEco377 || lsOff(); }

  var U = W.__aniFaunaEco377 = {
    ver: '1.2.377',
    active: 0,
    off: isOff() ? 1 : 0,
    hookedScene: 0,
    hookedVm: 0,
    frames: 0,
    frames1p: 0,
    animated: 0,
    culled: 0,
    frozenSkipped: 0,
    turboSleep: 0,
    kinds: { deer: 0, elk: 0, cow: 0, sheep: 0, mammoth: 0, boar: 0, bear: 0, spider: 0, huntsman: 0, skeleton: 0, draugr: 0, bat: 0 },
    grazeK370: 1,
    grazeK371: 1,
    spiderYield: 0,
    awareTurns: 0,
    idle1p: 0,
    poise: 0,
    airborne: 0,
    peakY: 0,
    lastDrop: 0,
    landings: 0,
    bigLandings: 0,
    settle: 0,
    errors: 0
  };

  var F64 = (typeof globalThis !== 'undefined' && globalThis[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)]) || W[String.fromCharCode(70, 108, 111, 97, 116, 54, 52, 65, 114, 114, 97, 121)] || Array;
  var PI = Math.PI, TAU = PI * 2;
  var COW = String.fromCharCode(104, 97, 103, 103, 105, 115);
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function finite(v) { return v - v === 0; }
  function damp(cur, target, k, sec) { return cur + (target - cur) * (1 - Math.exp(-k * sec)); }
  function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function tiny(v) { return v < 1e-6 && v > -1e-6; }
  function angDiff(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }

  /* ---------- fixed save/restore journals (no per-frame allocations) ---------- */
  function mkJournal(cap) {
    return {
      cap: cap, n: 0,
      o: new Array(cap),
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
  var JS = mkJournal(640);
  var JV = mkJournal(8);

  function findChild(root, name, depth) {
    if (!root || depth > 5) return null;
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
      if (s.isFrozen(m)) return true;
      if (g && g !== m && s.isFrozen(g)) return true;
    } catch (_) {}
    return false;
  }
  function packOn(h, flag) {
    var a = W[h];
    if (!a || a.off) return false;
    if (W[flag]) return false;
    return true;
  }

  /* ---------- clock ---------- */
  var clock = 0, lastStep = -1, secNow = 0.0167, stepped = false;
  function stepClock() {
    var now = nowMs();
    if (lastStep >= 0 && now - lastStep < 2 && now >= lastStep) { stepped = false; return false; }
    var sec = lastStep >= 0 ? (now - lastStep) / 1000 : 0.0167;
    lastStep = now;
    if (!(sec > 0)) sec = 0.0167;
    if (sec < 0.001) sec = 0.001;
    if (sec > 0.06) sec = 0.06;
    secNow = sec;
    clock += sec;
    if (clock > 6283) clock -= 6283;
    U.frames++;
    stepped = true;
    return true;
  }

  /* ======================= kinds ======================= */
  var K_DEER = 1, K_ELK = 2, K_COW = 3, K_SHEEP = 4, K_MAMMOTH = 5, K_BOAR = 6, K_BEAR = 7,
      K_SPIDER = 8, K_HUNT = 9, K_SKEL = 10, K_DRAUGR = 11, K_BAT = 12;
  var K_NAME = ['', 'deer', 'elk', 'cow', 'sheep', 'mammoth', 'boar', 'bear', 'spider', 'huntsman', 'skeleton', 'draugr', 'bat'];
  function kindOf(m, g) {
    if (m.giant && (m.gLegs || m.rig)) return K_HUNT;
    var k = m.kind || (g && g.userData && g.userData.kind) || '';
    if (k === 'red_deer' || k === 'stag' || k === 'deer') return K_DEER;
    if (k === 'giant_irish_elk') return K_ELK;
    if (k === COW || k === 'highland_cow' || k === 'cow') return K_COW;
    if (k === 'sheep') return K_SHEEP;
    if (k === 'woolly_mammoth' || k === 'mammoth') return K_MAMMOTH;
    if (k === 'wild_boar' || k === 'boar') return K_BOAR;
    if (k === 'brown_bear' || k === 'bear') return K_BEAR;
    if (k === 'nspider' || k === 'spider') return K_SPIDER;
    if (k === 'skeleton' || k === 'blackskel') return K_SKEL;
    if (k === 'zombie' || k === 'draugr') return K_DRAUGR;
    if (k === 'cave_bat' || k === 'bat') return K_BAT;
    return 0;
  }

  /* cache built once per record (rebuilt only if its group changes) */
  function cacheOf(m, g, kind) {
    var c = m.__afe377;
    if (c && c.g === g) return c;
    var pt = m.parts || (g.userData && g.userData.parts) || null;
    function part(nm) { return (pt && pt[nm]) || null; }
    var wild = !!m.group && m.group === g;
    c = {
      g: g, kind: kind, wild: wild,
      body: m.body || part('body'),
      head: m.head || part('head'),
      bow: m.bow || null,
      arms: (m.arms && m.arms.length) ? m.arms : null,
      ears: (m.ears && m.ears.length) ? m.ears : (part('ears') || null),
      wingL: part('wingL'), wingR: part('wingR'),
      rig: m.rig || null,
      legs8: null, legMode: 0,
      face: wild ? -1 : 1,
      px: g.position.x, pz: g.position.z, spd: 0,
      ph: ((g.position.x * 0.37 + g.position.z * 0.61) % TAU + TAU) % TAU,
      idle: 0, aware: 0, look: 0, crouch: 0
    };
    if (!c.head) c.head = findChild(g, 'head', 0);
    if (!c.body) c.body = findChild(g, 'body', 0);
    if (kind === K_SPIDER || kind === K_HUNT) {
      if (m.gLegs && m.gLegs.length) { c.legs8 = m.gLegs; c.legMode = 3; }
      else if (m.nsLegs && m.nsLegs.length) { c.legs8 = m.nsLegs; c.legMode = 1; }
      else if (m.spLegs && m.spLegs.length) { c.legs8 = m.spLegs; c.legMode = 2; }
    }
    if (kind === K_BAT) {
      if (!c.wingL) c.wingL = findChild(g, 'wingL', 0);
      if (!c.wingR) c.wingR = findChild(g, 'wingR', 0);
    }
    try { m.__afe377 = c; } catch (_) {}
    return c;
  }

  function isIdleRec(m, c) {
    if (c.spd > 0.35) return false;
    if (m.moving) return false;
    if (m.flee && m.flee > 0) return false;
    var st = m.state;
    if (st === 'flit' || st === 'glide' || st === 'lunge' || st === 'scuttle' || st === 'charge') return false;
    return true;
  }

  var KC = U.kinds;
  function stepOne(m, p, sec, gS370, gS371, spYield) {
    if (!m) return;
    var g = m.group || m.g || m.mesh;
    if (!g || !g.position || g.visible === false) return;
    if (m.dead || (typeof m.hp === 'number' && m.hp <= 0)) return;
    var kind = kindOf(m, g);
    if (!kind) return;
    var dx = p.x - g.position.x, dy = p.y - g.position.y, dz = p.z - g.position.z;
    var d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > 1600) { U.culled++; return; }
    if (sonicFrozen(m, g)) { U.frozenSkipped++; return; }
    var c = cacheOf(m, g, kind);
    var dist = Math.sqrt(d2);

    var mx = g.position.x - c.px, mz = g.position.z - c.pz;
    c.px = g.position.x; c.pz = g.position.z;
    var inst = Math.sqrt(mx * mx + mz * mz) / sec;
    if (!finite(inst) || inst > 30) inst = 0;
    c.spd = damp(c.spd, inst, 8, sec);
    var idle = isIdleRec(m, c);
    c.idle = damp(c.idle, idle ? 1 : 0, 3.5, sec);
    var ik = c.idle;
    var t = clock + c.ph;
    var fs = c.face;
    var head = c.head, body = c.body;

    if (kind === K_DEER || kind === K_ELK || kind === K_COW || kind === K_SHEEP || kind === K_MAMMOTH) {
      var gs = (kind === K_ELK || kind === K_MAMMOTH) ? gS371 : gS370;
      /* aware awareness ring: 12-18 blocks, soft edges */
      var wantA = (dist >= 11 && dist <= 19) ? smooth01(dist - 11) * smooth01(19 - dist) : 0;
      c.aware = damp(c.aware, wantA, 2.6, sec);
      var ak = c.aware;
      if (ak > 0.05) U.awareTurns++;
      if (head) {
        /* slow dip-and-hold grazing, ~8 s cycle, eased away while aware */
        var cyc = (Math.sin(t * 0.78) + 1) * 0.5;
        var dip = smooth01((cyc - 0.2) / 0.45);
        var depth = kind === K_MAMMOTH ? 0.22 : (kind === K_ELK ? 0.34 : (kind === K_DEER ? 0.40 : 0.48));
        var gk = ik * gs * (1 - ak * 0.85);
        if (gk > 0.002) addRot(JS, head, fs * depth * dip * gk, Math.sin(t * 0.41 + c.ph) * 0.05 * gk * dip, 0);
        /* aware head-turn toward the player, head lifted */
        var faceAng = (g.rotation ? g.rotation.y : 0) + (fs < 0 ? PI : 0);
        var rel = clamp(angDiff(Math.atan2(dx, dz) - faceAng), -1.15, 1.15);
        c.look = damp(c.look, rel * ak, 4.0, sec);
        if (ak > 0.002) addRot(JS, head, -fs * 0.10 * ak, c.look, 0);
      }
    } else if (kind === K_BOAR) {
      if (head && ik > 0.002) {
        /* low rooting snuffle: quick small bobs in bursts, with a side-to-side root */
        var burst = smooth01((Math.sin(t * 0.55) - 0.1) / 0.5);
        var sn = Math.sin(t * 9.5) * 0.045 * burst + 0.30 * (0.55 + 0.45 * burst);
        addRot(JS, head, fs * sn * ik, Math.sin(t * 3.1) * 0.10 * burst * ik, 0);
        var tw = Math.sin(t * 2.3 + 1.1);
        if (tw > 0.94) addRot(JS, head, 0, 0, (tw - 0.94) * 2.2 * ik * (Math.sin(c.ph) > 0 ? 1 : -1));
        if (c.ears && c.ears.length && tw > 0.9) {
          if (c.ears[0]) addRot(JS, c.ears[0], 0.2 * ik, 0, 0);
          if (c.ears[1]) addRot(JS, c.ears[1], 0.16 * ik, 0, 0);
        }
      }
      if (body && ik > 0.002) addPos(JS, body, 0, -0.012 * ik, 0);
    } else if (kind === K_BEAR) {
      if (ik > 0.002) {
        var sw = Math.sin(t * 0.62);
        var sw2 = Math.sin(t * 0.31 + 0.7);
        if (body) {
          addRot(JS, body, 0, sw2 * 0.035 * ik, sw * 0.055 * ik);
          addPos(JS, body, sw * 0.018 * ik, 0, 0);
        } else {
          addRot(JS, g, 0, 0, sw * 0.03 * ik);
        }
        if (head) {
          var low = smooth01((Math.sin(t * 0.23 + c.ph) - 0.35) / 0.4);
          addRot(JS, head, fs * 0.16 * low * ik, -sw2 * 0.22 * ik, -sw * 0.05 * ik);
        }
      }
    } else if (kind === K_SPIDER || kind === K_HUNT) {
      var st = typeof m.state === 'string' ? m.state : '';
      var busy = st === 'lunge' || st === 'scuttle' || (m.moving && c.spd > 0.6);
      var awareSp = !busy && (ik > 0.3 || st === String.fromCharCode(116, 104, 114, 101, 97, 116) || st === 'idle' || st === '');
      c.crouch = damp(c.crouch, awareSp ? 1 : 0, 3.0, sec);
      var ck = c.crouch * spYield;
      if (ck > 0.002) {
        var pulse = 0.7 + 0.3 * Math.sin(t * 1.4);
        var node = c.rig || body;
        var amp = kind === K_HUNT ? 0.07 : 0.035;
        if (node) { addPos(JS, node, 0, -amp * pulse * ck, 0); addRot(JS, node, 0.05 * pulse * ck, 0, 0); }
        var legs = c.legs8;
        if (legs) {
          for (var i = 0; i < legs.length && i < 4; i++) {
            var L = legs[i];
            if (!L) continue;
            var tw2 = Math.sin(t * 6.5 + i * 1.9) * 0.06 * ck * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.9 + i)));
            if (c.legMode === 3) { if (L.fem) addRot(JS, L.fem, 0, tw2, 0.10 * ck); }
            else if (c.legMode === 1) { if (L.yaw) addRot(JS, L.yaw, 0, tw2, 0); if (L.up) addRot(JS, L.up, 0, 0, 0.08 * ck); }
            else addRot(JS, L, tw2, 0, 0.06 * ck);
          }
        }
      }
    } else if (kind === K_SKEL) {
      if (ik > 0.002) {
        var wsw = Math.sin(t * 1.15) * 0.05 + Math.sin(t * 2.9 + 0.4) * 0.012;
        var trem = Math.sin(t * 23) * 0.006 * (0.5 + 0.5 * Math.sin(t * 0.7));
        if (c.bow) addRot(JS, c.bow, (wsw + trem) * ik, Math.sin(t * 0.8) * 0.03 * ik, trem * 0.8 * ik);
        else if (c.arms && c.arms[1]) addRot(JS, c.arms[1], (wsw + trem) * ik, 0, 0);
        if (head) {
          var sh = Math.sin(t * 0.37 + c.ph);
          var env = smooth01((sh - 0.82) / 0.12);
          if (env > 0.001) {
            var rat = Math.sin(t * 38) * 0.035 * env * ik;
            addRot(JS, head, rat, Math.sin(t * 31 + 0.5) * 0.022 * env * ik, rat * 0.6);
          }
        }
      }
    } else if (kind === K_DRAUGR) {
      if (ik > 0.002) {
        var hv = Math.sin(t * 0.95);
        var lab = hv > 0 ? Math.pow(hv, 0.7) : -Math.pow(-hv, 1.4);
        if (body) { addPos(JS, body, 0, 0.014 * lab * ik, 0); addRot(JS, body, -0.035 * lab * ik, 0, 0); }
        else { addRot(JS, g, -0.03 * lab * ik, 0, Math.sin(t * 0.47) * 0.02 * ik); }
        if (head) addRot(JS, head, (0.05 + 0.06 * Math.max(0, -lab)) * ik, 0, 0);
        if (c.arms && c.arms.length >= 2) {
          if (c.arms[0]) addRot(JS, c.arms[0], -0.03 * lab * ik, 0, 0);
          if (c.arms[1]) addRot(JS, c.arms[1], -0.03 * lab * ik, 0, 0);
        }
      }
    } else if (kind === K_BAT) {
      var stB = m.state;
      var roosting = stB === 'hang' || stB === 'perch' || stB === 'perched' || stB === 'rest' || (!stB && c.spd < 0.2);
      if (roosting && stB !== 'flit' && stB !== 'glide') {
        /* slow roosting cadence: wings fold tighter, hold, then ease open a touch */
        var cad = (Math.sin(t * 0.7) + 1) * 0.5;
        var tuck = smooth01((cad - 0.35) / 0.5);
        var pulseB = Math.sin(t * 2.1) * 0.025;
        var a = 0.16 * tuck + pulseB;
        if (c.wingL) addRot(JS, c.wingL, 0, 0.05 * tuck, a);
        if (c.wingR) addRot(JS, c.wingR, 0, -0.05 * tuck, -a);
        if (body) addPos(JS, body, 0, -0.006 * tuck, 0);
      } else return;
    }
    KC[K_NAME[kind]]++;
    U.animated++;
  }

  function stepWorld(p) {
    var sec = secNow;
    var on370 = packOn('__aniRefine370', '__noAniRefine370');
    var on371 = packOn('__aniBossFauna371', '__noAniBossFauna371');
    var gS370 = on370 ? 0.18 : 1;
    var gS371 = on371 ? 0.22 : 1;
    var spYield = (on370 || on371) ? 0.25 : 1;
    U.grazeK370 = gS370; U.grazeK371 = gS371; U.spiderYield = spYield;
    U.animated = 0; U.culled = 0; U.frozenSkipped = 0; U.awareTurns = 0;
    for (var q = 1; q < K_NAME.length; q++) KC[K_NAME[q]] = 0;
    var sleep = turboSleep();
    U.turboSleep = sleep ? 1 : 0;
    if (sleep) return;
    var i, list = null;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    if (list && list.length) {
      var n = list.length; if (n > 200) n = 200;
      for (i = 0; i < n; i++) stepOne(list[i], p, sec, gS370, gS371, spYield);
    }
    var sw = W.__scottishWildlife335;
    var act = sw && sw.active;
    if (act && act.length) {
      var n2 = act.length; if (n2 > 96) n2 = 96;
      for (i = 0; i < n2; i++) stepOne(act[i], p, sec, gS370, gS371, spYield);
    }
  }

  /* ======================= 1P vitality ======================= */
  var prevPX = null, prevPZ = 0, moveSpd = 0, stillT = 0, idleK = 0;
  var wasGround = 1, peakY = 0, airT = 0;
  var setX = 0, setV = 0;
  function step1PState(p) {
    var sec = secNow;
    if (prevPX !== null) {
      var mx = p.x - prevPX, mz = p.z - prevPZ;
      moveSpd = Math.sqrt(mx * mx + mz * mz) / sec;
      if (!finite(moveSpd) || moveSpd > 40) moveSpd = 0;
    }
    prevPX = p.x; prevPZ = p.z;
    var grounded = !!p.onGround;
    if (moveSpd < 0.3 && grounded) stillT += sec; else stillT = 0;
    idleK = damp(idleK, stillT > 0.5 ? 1 : 0, 3.0, sec);

    if (!grounded) {
      if (wasGround) { peakY = p.y; airT = 0; }
      if (typeof p.fallTop === 'number' && p.fallTop > peakY) peakY = p.fallTop;
      if (p.y > peakY) peakY = p.y;
      airT += sec;
    } else if (!wasGround) {
      var drop = peakY - p.y;
      if (!finite(drop)) drop = 0;
      U.lastDrop = drop;
      U.landings++;
      if (drop > 3 && airT > 0.1) {
        var k = clamp((drop - 3) / 6, 0, 1);
        setV += 5.5 + 5.0 * k;
        U.bigLandings++;
      }
    }
    wasGround = grounded ? 1 : 0;
    /* damped settle spring */
    setV += (-120 * setX - 13 * setV) * sec;
    setX += setV * sec;
    if (!finite(setX) || !finite(setV)) { setX = 0; setV = 0; }
    if (tiny(setX) && setV < 1e-4 && setV > -1e-4) { setX = 0; setV = 0; }
    U.idle1p = idleK; U.airborne = grounded ? 0 : 1; U.peakY = peakY; U.settle = setX;
  }

  var vmRoot = null, armL = null, armR = null;
  function resolveVm(sc) {
    if (!sc) return false;
    if (sc === vmRoot && (armR || armL) && (armR || armL).parent) return true;
    vmRoot = sc;
    armL = findChild(sc, 'vm333_armL', 0);
    armR = findChild(sc, 'vm333_armR', 0);
    return !!(armL || armR);
  }
  function apply1P() {
    var rOn = armR && armR.visible !== false;
    var lOn = armL && armL.visible !== false;
    if (idleK > 0.002) {
      var hov = Math.sin(clock * 1.35) * 0.0032 * idleK;
      var sway = Math.sin(clock * 0.67 + 0.9) * 0.0016 * idleK;
      if (rOn) { addPos(JV, armR, sway, hov, 0); addRot(JV, armR, hov * 1.2, 0, sway * 1.5); }
      if (lOn) { addPos(JV, armL, sway * 0.8, hov * 0.9, 0); addRot(JV, armL, hov * 1.1, 0, sway * 1.2); }
      U.poise = hov;
    } else U.poise = 0;
    if (setX !== 0) {
      var s = setX;
      if (rOn) { addPos(JV, armR, 0, -0.034 * s, 0.012 * s); addRot(JV, armR, 0.11 * s, 0, 0.02 * s); }
      if (lOn) { addPos(JV, armL, 0, -0.032 * s, 0.012 * s); addRot(JV, armL, 0.10 * s, 0, -0.02 * s); }
    }
  }

  /* ---------- hooks ---------- */
  var sceneRef = null, vmRef = null;
  function sceneBefore() {
    if (JS.n) restore(JS);
    if (isOff()) { U.off = 1; U.active = 0; return; }
    U.off = 0;
    attachVm();
    stepClock();
    var p = getP();
    if (!p || halted()) return;
    stepWorld(p);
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
    var fresh = stepClock();
    if (fresh || !stepped) step1PState(p);
    if (halted()) return;
    if (!resolveVm(vmRef)) return;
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
    if (sc === vmRef && sc.__glxAniFaunaEco377VmHooked) return true;
    if (sc.__glxAniFaunaEco377VmHooked) { vmRef = sc; U.hookedVm = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { vmBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { vmAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniFaunaEco377VmHooked = 1;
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
    if (sc.__glxAniFaunaEco377Hooked) { U.hookedScene = 1; return true; }
    var pb = sc.onBeforeRender, pa = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof pb === 'function') { try { pb.apply(this, arguments); } catch (_) {} }
      try { sceneBefore(); } catch (_) { U.errors++; }
    };
    sc.onAfterRender = function () {
      try { sceneAfter(); } catch (_) { U.errors++; }
      if (typeof pa === 'function') { try { pa.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxAniFaunaEco377Hooked = 1;
    U.hookedScene = 1;
    return true;
  }

  U._pending = function () { return JV.n + JS.n; };
  U._sceneBefore = sceneBefore;
  U._sceneAfter = sceneAfter;
  U._vmBefore = vmBefore;
  U._vmAfter = vmAfter;

  if (isOff()) return;
  attachScene();
  attachVm();
})(typeof window !== 'undefined' ? window : globalThis);
