
/* GLX-KILLER-XMAS-TREE-394: Doctor Who "The Christmas Invasion" Killer Christmas Tree at Oak Woods spawn.
   Idle disguise -> aggro starts Frankie's track from 0.0s, tree stays still with flashing lights during the lead-in,
   at SPIN_START_SEC (45.36s, where the spin sound and the on-screen spin begin in the clip) it buzzsaw-spins and glides.
   Sonic Screwdriver zap aimed at / near it: cyan flash + explosion.
   Off switches: ?noKillerXmasTree=1, window.__noKillerXmasTree, localStorage.glen_nokillerxmastree === '1'. */
(function (W) {
  'use strict';
  if (W.__killerXmasTree394) return;
  var U = W.__killerXmasTree394 = { on: 1, err: null, version: '394' };
  try {
    if (W.__noKillerXmasTree) { U.on = 0; return; }
    if (/[?&]noKillerXmasTree=1/.test(location.search)) { U.on = 0; return; }
    if (W.localStorage && localStorage.getItem('glen_nokillerxmastree') === '1') { U.on = 0; return; }
  } catch (_) {}

  var SPIN_START_SEC = 45.36;
  var AUDIO_SRC = 'assets/audio/killer_xmas_tree_attack.mp3';
  var AGGRO_R = 11, LEASH_R = 26, SONIC_R = 21;
  var MAX_HP = 70, SPIN_MAX = 16, CHASE_SPEED = 3.4, RESPAWN_S = 75;
  var PLACE_MIN = 14, PLACE_MAX = 18;

  var THREE_ = null, tree = null, spin = null, proxy = null;
  var state = 'boot', spinFxT = 0;
  var home = null, spawnAnchor = null;
  var hp = MAX_HP, spinSpeed = 0, spinAngle = 0, flash = 0, hitFlash = 0;
  var aggroClock = 0, audioStarted = false, audioPlayInvoked = false, audioPlaying = false;
  var audio = null, unlocked = false, biteCd = 0, respawnT = 0, dead404 = false;
  var lightMats = [], lightBase = [], tinselMesh = null, fx = null, fxParts = [], sonicFlash = null, sonicCore = null, sonicFlashT = 0;
  var lastT = 0, bob = 0, contactBurstT = 0, hidden = false, kills = 0, sonicKills = 0;
  var lightsLevel = 0.6;

  function err(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180); }
  function T3() { if (!THREE_) THREE_ = (typeof THREE !== 'undefined') ? THREE : W.THREE; return THREE_; }
  function ready() {
    try {
      return typeof started !== 'undefined' && started && typeof scene !== 'undefined' && scene && typeof P !== 'undefined' && P && T3();
    } catch (_) { return false; }
  }
  function mobsOff() { try { return typeof SET !== 'undefined' && SET && !!SET.noMobs; } catch (_) { return false; } }
  function muted() {
    try { if (typeof SET !== 'undefined' && SET && (SET.muted === true || SET.muted === 1)) return true; } catch (_) {}
    try { if (typeof master !== 'undefined' && master && master.gain && master.gain.value <= 0.0001) return true; } catch (_) {}
    return false;
  }
  function masterVol() {
    try { if (typeof SET !== 'undefined' && SET && typeof SET.vol === 'number') return Math.max(0, Math.min(1, SET.vol)); } catch (_) {}
    return 1;
  }

  /* ---------------- terrain ---------------- */
  function isLeafy(b) { try { return (typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b]); } catch (_) { return false; } }
  function groundAt(x, z, fromY) {
    var fx = Math.floor(x), fz = Math.floor(z);
    try {
      var top = Math.floor(fromY + 4);
      for (var y = top; y > 1; y--) {
        var b = getB(fx, y, fz);
        if (!b) continue;
        if (typeof T !== 'undefined' && (b === T.WATER || b === T.LAVA)) return { y: y + 1, wet: true };
        if (isLeafy(b)) continue;
        if (solid(fx, y, fz)) return { y: y + 1, wet: false };
      }
    } catch (e) { err('ground', e); }
    try { var f = floorBelow(x, fromY + 2, z); return { y: f, wet: false }; } catch (_) {}
    return { y: fromY, wet: false };
  }
  function clearAbove(x, z, gy, h) {
    try {
      for (var y = Math.floor(gy); y < gy + h; y++) { var b = getB(Math.floor(x), y, Math.floor(z)); if (b && solid(Math.floor(x), y, Math.floor(z))) return false; }
    } catch (_) {}
    return true;
  }
  function spawnPos() {
    try { if (typeof spawnPt !== 'undefined' && spawnPt && isFinite(spawnPt[0])) return [spawnPt[0] + 0.5, spawnPt[1], spawnPt[2] + 0.5]; } catch (_) {}
    try { var dm = W.__discMap364; if (dm && dm.oakSpawn) { var o = dm.oakSpawn(); if (o) return [o[0] + 0.5, o[1], o[2] + 0.5]; } } catch (_) {}
    return [P.x, P.y, P.z];
  }
  function pickSpot() {
    var sp = spawnPos();
    spawnAnchor = sp;
    var best = null, bestScore = 1e9;
    for (var r = PLACE_MIN; r <= PLACE_MAX; r += 1) {
      for (var k = 0; k < 32; k++) {
        var a = (k / 32) * Math.PI * 2 + r * 0.37;
        var x = Math.floor(sp[0] + Math.cos(a) * r) + 0.5, z = Math.floor(sp[2] + Math.sin(a) * r) + 0.5;
        var g = groundAt(x, z, sp[1]);
        if (g.wet) continue;
        if (Math.abs(g.y - sp[1]) > 3) continue;
        if (!clearAbove(x, z, g.y, 5)) continue;
        var ok = true, flat = 0;
        for (var q = 0; q < 4; q++) {
          var nx = x + [1.2, -1.2, 0, 0][q], nz = z + [0, 0, 1.2, -1.2][q];
          var gg = groundAt(nx, nz, g.y);
          if (gg.wet) ok = false;
          flat += Math.abs(gg.y - g.y);
        }
        if (!ok) continue;
        var score = flat * 2 + Math.abs(r - 16) * 0.5 + Math.abs(g.y - sp[1]) * 0.5;
        if (score < bestScore) { bestScore = score; best = { x: x, y: g.y, z: z }; }
      }
    }
    if (!best) { var g2 = groundAt(sp[0] + 16, sp[2], sp[1]); best = { x: Math.floor(sp[0] + 16) + 0.5, y: g2.y, z: Math.floor(sp[2]) + 0.5 }; }
    return best;
  }

  /* ---------------- textures ---------------- */
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function needleTexture() {
    var T_ = T3(), c = canvas(512, 512), g = c.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    var rnd = mulberry(394);
    // layered bough: central woody stem with dense needle sprays
    for (var layer = 0; layer < 3; layer++) {
      for (var s = 0; s < 46; s++) {
        var y0 = 20 + rnd() * 470;
        var side = rnd() < 0.5 ? -1 : 1;
        var x0 = 256 + (rnd() - 0.5) * 30;
        var len = 90 + rnd() * 150;
        var ang = side * (0.55 + rnd() * 0.55) + Math.PI / 2 * 0; // sideways-down spray
        var ex = x0 + side * len * (0.75 + rnd() * 0.25), ey = y0 + len * (0.35 + rnd() * 0.4);
        g.strokeStyle = layer === 0 ? '#2a1d10' : '#3a2a16';
        g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(ex, ey); g.stroke();
        var n = 26;
        for (var i = 0; i < n; i++) {
          var t = i / n;
          var px = x0 + (ex - x0) * t, py = y0 + (ey - y0) * t;
          for (var q = 0; q < 2; q++) {
            var dir = q ? 1 : -1;
            var nl = 12 + rnd() * 20;
            var na = Math.atan2(ey - y0, ex - x0) + dir * (0.6 + rnd() * 0.5);
            var shade = rnd();
            g.strokeStyle = shade < 0.25 ? '#1d5a28' : shade < 0.55 ? '#2f7d38' : shade < 0.85 ? '#469c46' : '#6cbf5a';
            g.lineWidth = 1.3 + rnd() * 0.9;
            g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); g.stroke();
          }
        }
      }
    }
    var tex = new T_.CanvasTexture(c);
    tex.anisotropy = 4;
    if (T_.sRGBEncoding) tex.encoding = T_.sRGBEncoding;
    return tex;
  }
  function coreTexture() {
    var T_ = T3(), c = canvas(256, 256), g = c.getContext('2d');
    var rnd = mulberry(77);
    g.fillStyle = '#1f5a2a'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 5200; i++) {
      var x = rnd() * 256, y = rnd() * 256, l = 5 + rnd() * 9, a = Math.PI / 2 + (rnd() - 0.5) * 1.2;
      var s = rnd();
      g.strokeStyle = s < 0.25 ? '#174a20' : s < 0.55 ? '#2c7434' : s < 0.82 ? '#3f9140' : '#62b354';
      g.lineWidth = 1 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    var tex = new T_.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T_.RepeatWrapping;
    if (T_.sRGBEncoding) tex.encoding = T_.sRGBEncoding;
    return tex;
  }
  function starTexture() {
    var T_ = T3(), c = canvas(64, 64), g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64);
    var grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,1)';
    g.beginPath();
    for (var i = 0; i < 8; i++) {
      var r = i % 2 ? 5 : 30, a = -Math.PI / 2 + i * Math.PI / 4;
      g.lineTo(32 + Math.cos(a) * r * (i % 2 ? 1 : 1), 32 + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    return new T_.CanvasTexture(c);
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ---------------- geometry merge ---------------- */
  function Merger() { this.p = []; this.n = []; this.u = []; this.c = []; this.idx = []; this.v = 0; }
  Merger.prototype.add = function (geo, m, color, uvScale) {
    var T_ = T3();
    if (geo.index) geo = geo.toNonIndexed();
    geo.applyMatrix4(m);
    var p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
    var col = color ? new T_.Color(color) : null;
    for (var i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) this.n.push(n.getX(i), n.getY(i), n.getZ(i)); else this.n.push(0, 1, 0);
      if (u) this.u.push(u.getX(i) * (uvScale || 1), u.getY(i) * (uvScale || 1)); else this.u.push(0, 0);
      if (col) this.c.push(col.r, col.g, col.b);
    }
    this.v += p.count;
    geo.dispose();
  };
  Merger.prototype.build = function (colors) {
    var T_ = T3(), g = new T_.BufferGeometry();
    g.setAttribute('position', new T_.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T_.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T_.Float32BufferAttribute(this.u, 2));
    if (colors) g.setAttribute('color', new T_.Float32BufferAttribute(this.c, 3));
    return g;
  };
  function mat4(px, py, pz, rx, ry, rz, sx, sy, sz) {
    var T_ = T3(), m = new T_.Matrix4(), q = new T_.Quaternion(), e = new T_.Euler(rx || 0, ry || 0, rz || 0, 'YXZ');
    q.setFromEuler(e);
    m.compose(new T_.Vector3(px, py, pz), q, new T_.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
    return m;
  }

  var TIERS = [
    { y: 0.55, r: 1.55, h: 1.05 },
    { y: 1.05, r: 1.38, h: 1.00 },
    { y: 1.55, r: 1.20, h: 0.95 },
    { y: 2.02, r: 1.00, h: 0.88 },
    { y: 2.46, r: 0.78, h: 0.78 },
    { y: 2.86, r: 0.55, h: 0.66 },
    { y: 3.20, r: 0.32, h: 0.52 }
  ];

  function buildTree() {
    var T_ = T3();
    tree = new T_.Group(); tree.name = 'killerXmasTree394';
    spin = new T_.Group(); spin.name = 'killerXmasTree394spin';
    tree.add(spin);

    // stand: wooden cross feet + turned brass column and cup
    var stand = new Merger();
    stand.add(new T_.BoxGeometry(1.7, 0.14, 0.24), mat4(0, 0.07, 0, 0, 0, 0), 0x7a4a22);
    stand.add(new T_.BoxGeometry(0.24, 0.14, 1.7), mat4(0, 0.07, 0, 0, 0, 0), 0x7a4a22);
    for (var f = 0; f < 4; f++) {
      var fa = f * Math.PI / 2;
      stand.add(new T_.BoxGeometry(0.14, 0.07, 0.2), mat4(Math.sin(fa) * 0.56, 0.1, Math.cos(fa) * 0.56, 0, fa, 0), 0xb08d3c);
    }
    stand.add(new T_.CylinderGeometry(0.07, 0.1, 0.34, 12), mat4(0, 0.25, 0), 0xc9a24a);
    stand.add(new T_.SphereGeometry(0.11, 12, 8), mat4(0, 0.3, 0, 0, 0, 0, 1, 0.7, 1), 0xd8b256);
    stand.add(new T_.CylinderGeometry(0.2, 0.13, 0.2, 14), mat4(0, 0.5, 0), 0xb8923f);
    stand.add(new T_.CylinderGeometry(0.09, 0.11, 0.5, 8), mat4(0, 0.62, 0), 0x4a2f18);
    var standMesh = new T_.Mesh(stand.build(true), new T_.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 }));
    tree.add(standMesh);

    // foliage core: tiered cones with crisp needle texture
    var core = new Merger();
    for (var t = 0; t < TIERS.length; t++) {
      var tr = TIERS[t];
      var cg = new T_.ConeGeometry(tr.r * 0.86, tr.h, 28, 4, true);
      var pos = cg.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        var rr = Math.hypot(x, z);
        if (rr > 0.001) {
          var ang = Math.atan2(z, x);
          var jag = 1 + 0.07 * Math.sin(ang * 9 + t * 1.7) + 0.04 * Math.sin(ang * 17 - t);
          var droop = (rr / (tr.r * 0.86));
          pos.setXYZ(i, x * jag, y - droop * droop * 0.16, z * jag);
        }
      }
      cg.computeVertexNormals();
      core.add(cg, mat4(0, tr.y + tr.h / 2, 0), null, 1);
      // underside skirt ring to give depth
      core.add(new T_.CylinderGeometry(tr.r * 0.84, tr.r * 0.5, 0.08, 28, 1, true), mat4(0, tr.y - 0.02, 0), null, 1);
    }
    var coreMat = new T_.MeshLambertMaterial({ map: coreTexture(), emissive: 0x1d4f24, emissiveIntensity: 0.55, side: T_.DoubleSide });
    coreMat.map.repeat.set(3, 1.5);
    var coreMesh = new T_.Mesh(core.build(false), coreMat);
    spin.add(coreMesh);

    // needle bough cards radiating and drooping from each tier
    var cards = new Merger();
    var rnd = mulberry(2026);
    for (var t2 = 0; t2 < TIERS.length; t2++) {
      var tt = TIERS[t2];
      var count = Math.max(7, Math.round(tt.r * 11));
      for (var b = 0; b < count; b++) {
        var ba = (b / count) * Math.PI * 2 + t2 * 0.41 + rnd() * 0.2;
        for (var cross = 0; cross < 2; cross++) {
          var len = tt.r * (0.95 + rnd() * 0.12);
          var pg = new T_.PlaneGeometry(len, tt.h * 0.62, 1, 1);
          // plane local: x along length, y vertical; rotate so length points outward and droops
          var m = new T_.Matrix4();
          var droopA = 0.42 + rnd() * 0.18;
          var mm = mat4(0, 0, 0, 0, 0, 0);
          var eul = new T_.Euler(cross ? Math.PI / 2 * 0.0 : 0, -ba + Math.PI / 2, 0, 'YXZ');
          // build transform: translate card center outward
          var outR = tt.r * 0.55;
          var cx = Math.sin(ba) * outR, cz = Math.cos(ba) * outR;
          var cy = tt.y + tt.h * 0.42 - outR * Math.tan(droopA) * 0.55;
          var q = new T_.Quaternion();
          var qy = new T_.Quaternion().setFromAxisAngle(new T_.Vector3(0, 1, 0), -ba + Math.PI / 2);
          var qz = new T_.Quaternion().setFromAxisAngle(new T_.Vector3(0, 0, 1), -droopA);
          var qx = new T_.Quaternion().setFromAxisAngle(new T_.Vector3(1, 0, 0), cross ? Math.PI / 2.6 : 0);
          q.copy(qy).multiply(qz).multiply(qx);
          m.compose(new T_.Vector3(cx, cy, cz), q, new T_.Vector3(1, 1, 1));
          cards.add(pg, m);
        }
      }
      // top tip cards
    }
    var cardMat = new T_.MeshLambertMaterial({ map: needleTexture(), alphaTest: 0.38, side: T_.DoubleSide, emissive: 0x1d4f24, emissiveIntensity: 0.5 });
    var cardMesh = new T_.Mesh(cards.build(false), cardMat);
    spin.add(cardMesh);

    // decorations merged: baubles (red/gold glossy), tinsel helix, golden star topper
    var deco = new Merger();
    var baubles = [];
    for (var t3 = 0; t3 < TIERS.length - 1; t3++) {
      var tb = TIERS[t3];
      var nb = Math.max(4, Math.round(tb.r * 6));
      for (var k = 0; k < nb; k++) {
        var a2 = (k / nb) * Math.PI * 2 + t3 * 0.9 + 0.3;
        var rr2 = tb.r * 0.9;
        var bx = Math.sin(a2) * rr2, bz = Math.cos(a2) * rr2, by = tb.y + 0.12;
        var gold = (k + t3) % 2 === 0;
        var rad = 0.11 + rnd() * 0.03;
        deco.add(new T_.SphereGeometry(rad, 12, 9), mat4(bx, by, bz), gold ? 0xe0b23a : 0xb5121b);
        deco.add(new T_.CylinderGeometry(0.018, 0.022, 0.04, 6), mat4(bx, by + rad + 0.015, bz), 0xd9c27a);
        baubles.push([bx, by, bz, gold]);
      }
    }
    // tinsel garland spiralling up the tree
    var turns = 5.5, segs = 260, prev = null;
    for (var s2 = 0; s2 <= segs; s2++) {
      var fr = s2 / segs;
      var yy = 0.7 + fr * 2.75;
      var rad2 = radiusAt(yy) * 0.97 + 0.03;
      var aa = fr * turns * Math.PI * 2;
      var pt = [Math.sin(aa) * rad2, yy + Math.sin(fr * 60) * 0.025, Math.cos(aa) * rad2];
      if (prev) {
        var dx = pt[0] - prev[0], dy = pt[1] - prev[1], dz = pt[2] - prev[2];
        var L = Math.hypot(dx, dy, dz);
        var bg = new T_.BoxGeometry(0.055, 0.055, L * 1.05);
        var q2 = new T_.Quaternion().setFromUnitVectors(new T_.Vector3(0, 0, 1), new T_.Vector3(dx / L, dy / L, dz / L));
        var m2 = new T_.Matrix4().compose(new T_.Vector3((pt[0] + prev[0]) / 2, (pt[1] + prev[1]) / 2, (pt[2] + prev[2]) / 2), q2, new T_.Vector3(1, 1, 1));
        deco.add(bg, m2, (s2 % 2) ? 0xffe08a : 0xf4f7ff);
      }
      prev = pt;
    }
    // golden star topper (two crossed 5-point stars, extruded look via double sided shape)
    var starShape = new T_.Shape();
    for (var sp2 = 0; sp2 < 10; sp2++) {
      var sr = sp2 % 2 ? 0.16 : 0.40, sa = Math.PI / 2 + sp2 * Math.PI / 5;
      if (sp2 === 0) starShape.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr); else starShape.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr);
    }
    starShape.closePath();
    var starGeo = new T_.ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 });
    starGeo.translate(0, 0, -0.025);
    deco.add(starGeo, mat4(0, 3.92, 0), 0xffd24a);
    deco.add(starGeo, mat4(0, 3.92, 0, 0, Math.PI / 2, 0), 0xffc83a);
    var decoMat = new T_.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.75, emissive: 0x3a2a08, emissiveIntensity: 0.35, side: T_.DoubleSide });
    var decoMesh = new T_.Mesh(deco.build(true), decoMat);
    spin.add(decoMesh);
    U.baubles = baubles;

    // fairy lights: star-shaped glowing sprites scattered on the tiers (single Points draw)
    var lp = [], lc = [], lphase = [];
    var palette = [0xffd27a, 0xfff4d0, 0xffd27a, 0xff3b3b, 0x3b7bff, 0x3bff6a, 0xfff4d0];
    for (var t4 = 0; t4 < TIERS.length; t4++) {
      var tl = TIERS[t4];
      var nl = Math.max(5, Math.round(tl.r * 9));
      for (var j = 0; j < nl; j++) {
        var la = (j / nl) * Math.PI * 2 + t4 * 0.63 + rnd() * 0.3;
        var lr = tl.r * (0.72 + rnd() * 0.25);
        var ly = tl.y + tl.h * (0.2 + rnd() * 0.45);
        lp.push(Math.sin(la) * lr, ly, Math.cos(la) * lr);
        var pc = new T_.Color(palette[(j + t4) % palette.length]);
        lc.push(pc.r, pc.g, pc.b);
        lphase.push(rnd() * 6.28);
      }
    }
    var lg = new T_.BufferGeometry();
    lg.setAttribute('position', new T_.Float32BufferAttribute(lp, 3));
    lg.setAttribute('color', new T_.Float32BufferAttribute(lc, 3));
    var lm = new T_.PointsMaterial({ size: 0.13, map: starTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: T_.AdditiveBlending, sizeAttenuation: true });
    var lights = new T_.Points(lg, lm);
    lights.frustumCulled = false;
    spin.add(lights);
    U.lightCount = lphase.length;
    U._lights = lights; U._lightPhase = lphase; U._lightBaseColors = lc.slice();

    tree.traverse(function (o) { if (o.isMesh || o.isPoints) { o.castShadow = false; o.receiveShadow = false; } });
    U.drawables = 6;
  }
  function radiusAt(y) {
    for (var i = 0; i < TIERS.length; i++) {
      var t = TIERS[i];
      if (y >= t.y && y <= t.y + t.h) { var f = (y - t.y) / t.h; return t.r * 0.9 * (1 - f) + 0.05; }
      if (i < TIERS.length - 1 && y > t.y + t.h && y < TIERS[i + 1].y) return TIERS[i + 1].r * 0.9;
    }
    return 0.3;
  }

  /* ---------------- particles ---------------- */
  function ensureFx() {
    if (fx) return;
    var T_ = T3();
    var N = 220;
    var g = new T_.BufferGeometry();
    g.setAttribute('position', new T_.Float32BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('color', new T_.Float32BufferAttribute(new Float32Array(N * 3), 3));
    var m = new T_.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true });
    fx = new T_.Points(g, m);
    fx.frustumCulled = false;
    fx.visible = false;
    scene.add(fx);
    for (var i = 0; i < N; i++) fxParts.push({ life: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0 });
    var sg = new T_.SphereGeometry(1, 16, 12);
    sonicFlash = new T_.Mesh(new T_.TorusGeometry(1.15, 0.09, 8, 36), new T_.MeshBasicMaterial({ color: 0x19d4ff, transparent: true, opacity: 0, blending: T_.AdditiveBlending, depthWrite: false, depthTest: false }));
    sonicFlash.visible = false;
    sonicFlash.renderOrder = 20;
    scene.add(sonicFlash);
    sonicCore = new T_.Mesh(new T_.SphereGeometry(0.55, 12, 10), new T_.MeshBasicMaterial({ color: 0x3ad8ff, transparent: true, opacity: 0, blending: T_.AdditiveBlending, depthWrite: false, depthTest: false }));
    sonicCore.visible = false;
    sonicCore.renderOrder = 21;
    scene.add(sonicCore);
    ensureDebris();
  }
  var FXCOLS = { splinter: [0x6b4522, 0x8a5a2b, 0x4a2f18], spark: [0xffd24a, 0xfff1a8, 0xffb020], tinsel: [0xf0d060, 0xdfe4ee, 0xe9c85a], baubleR: [0xd01822], baubleG: [0xe6b83a], smoke: [0x555555, 0x777777, 0x3d3d3d], cyan: [0x66e0ff, 0xb8f4ff, 0x22b8ff] };
  function emit(kind, x, y, z, n, power) {
    ensureFx();
    var cols = FXCOLS[kind] || FXCOLS.spark;
    var T_ = T3();
    var placed = 0;
    for (var i = 0; i < fxParts.length && placed < n; i++) {
      var p = fxParts[i];
      if (p.life > 0) continue;
      var c = cols[Math.floor(Math.random() * cols.length)];
      var col = new T_.Color(c);
      p.x = x + (Math.random() - 0.5) * 0.8; p.y = y + Math.random() * 2.2; p.z = z + (Math.random() - 0.5) * 0.8;
      var a = Math.random() * Math.PI * 2, sp = (0.8 + Math.random() * 2.2) * (power || 1);
      p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp;
      p.vy = (kind === 'smoke' ? 0.8 + Math.random() * 1.2 : 1.5 + Math.random() * 3.0) * (power || 1);
      p.life = kind === 'smoke' ? 1.8 + Math.random() * 0.8 : 1.3 + Math.random() * 0.9;
      p.max = p.life;
      p.r = col.r; p.g = col.g; p.b = col.b;
      p.grav = kind === 'smoke' ? -0.2 : 7;
      placed++;
    }
    fx.visible = true;
  }
  function updateFx(dt) {
    if (!fx) return;
    var pos = fx.geometry.attributes.position, col = fx.geometry.attributes.color, alive = 0;
    for (var i = 0; i < fxParts.length; i++) {
      var p = fxParts[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.life <= 0) { p.y = -999; }
        else alive++;
      }
      pos.setXYZ(i, p.x, p.y, p.z);
      var f = p.life > 0 ? Math.min(1, p.life / (p.max || 1) * 1.5) : 0;
      col.setXYZ(i, p.r * f, p.g * f, p.b * f);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    fx.visible = alive > 0;
    if (sonicFlash && sonicFlashT > 0) {
      sonicFlashT -= dt;
      var k = Math.max(0, sonicFlashT / 0.7);
      sonicFlash.material.opacity = 0.95 * k;
      sonicFlash.scale.setScalar(0.7 + (1 - k) * 2.4);
      sonicFlash.visible = sonicFlashT > 0;
      if (sonicCore) {
        sonicCore.material.opacity = 0.55 * k;
        sonicCore.scale.setScalar(0.45 + (1 - k) * 0.9);
        sonicCore.visible = sonicFlashT > 0;
        try { if (typeof camera !== 'undefined' && camera) { sonicFlash.quaternion.copy(camera.quaternion); } } catch (_) {}
      }
    }
    updateDebris(dt);
  }

  var debrisGroups = null, debrisItems = [];
  function ensureDebris() {
    if (debrisGroups) return;
    var T_ = T3();
    debrisGroups = {};
    function mk(name, geo, color, n) {
      var mat = new T_.MeshBasicMaterial({ color: color, transparent: name === 'smoke', opacity: name === 'smoke' ? 0.72 : 1, depthWrite: name !== 'smoke' });
      var im = new T_.InstancedMesh(geo, mat, n);
      im.instanceMatrix.setUsage(T_.DynamicDrawUsage);
      im.frustumCulled = false;
      im.visible = false;
      im.count = n;
      scene.add(im);
      debrisGroups[name] = { mesh: im, n: n, items: [] };
      for (var i = 0; i < n; i++) debrisGroups[name].items.push({ life: 0 });
    }
    mk('smoke', new T_.SphereGeometry(0.42, 7, 5), 0x4a4a4a, 18);
    mk('baubleR', new T_.SphereGeometry(0.16, 8, 6), 0xe01828, 14);
    mk('baubleG', new T_.SphereGeometry(0.16, 8, 6), 0xf0c040, 12);
    mk('tinsel', new T_.BoxGeometry(0.05, 0.05, 0.55), 0xffe08a, 18);
    mk('spark', new T_.BoxGeometry(0.08, 0.08, 0.22), 0xfff2a0, 16);
    mk('splinter', new T_.BoxGeometry(0.07, 0.07, 0.38), 0x7a4e24, 12);
    mk('cyan', new T_.SphereGeometry(0.09, 6, 5), 0x2ad4ff, 16);
  }
  function burstDebris(kind, x, y, z, n, power) {
    ensureDebris();
    var g = debrisGroups[kind];
    if (!g) return;
    var placed = 0;
    for (var i = 0; i < g.items.length && placed < n; i++) {
      var p = g.items[i];
      if (p.life > 0) continue;
      p.x = x + (Math.random() - 0.5) * 1.1;
      p.y = y + 0.4 + Math.random() * 2.4;
      p.z = z + (Math.random() - 0.5) * 1.1;
      var a = Math.random() * Math.PI * 2, sp = (2.2 + Math.random() * 3.4) * (power || 1);
      p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp;
      p.vy = (kind === 'smoke' ? 1.1 + Math.random() * 1.4 : 2.4 + Math.random() * 3.6) * (power || 1);
      p.life = kind === 'smoke' ? 1.6 + Math.random() * 0.6 : 1.5 + Math.random() * 0.7;
      p.rx = Math.random() * 6; p.ry = Math.random() * 6; p.spin = (Math.random() - 0.5) * 10;
      p.sc = kind === 'smoke' ? 0.8 + Math.random() * 0.7 : 0.85 + Math.random() * 0.5;
      placed++;
    }
  }
  function updateDebris(dt) {
    if (!debrisGroups) return;
    var T_ = T3();
    var m = new T_.Matrix4(), q = new T_.Quaternion(), e = new T_.Euler(), sc = new T_.Vector3(), pos = new T_.Vector3();
    Object.keys(debrisGroups).forEach(function (name) {
      var g = debrisGroups[name], alive = 0;
      for (var i = 0; i < g.items.length; i++) {
        var p = g.items[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= (name === 'smoke' ? -0.3 : 8) * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
          if (p.life <= 0) { p.life = 0; }
          else alive++;
        }
        if (p.life > 0) {
          var grow = name === 'smoke' ? p.sc * (1.15 + (1 - p.life / 1.8) * 0.8) : p.sc;
          pos.set(p.x, p.y, p.z);
          e.set(p.rx, p.ry, 0); q.setFromEuler(e);
          sc.set(grow, grow, grow);
        } else {
          pos.set(0, -999, 0); q.identity(); sc.set(0.001, 0.001, 0.001);
        }
        m.compose(pos, q, sc);
        g.mesh.setMatrixAt(i, m);
      }
      g.mesh.instanceMatrix.needsUpdate = true;
      g.mesh.visible = alive > 0;
    });
  }
  function debrisAlive() {
    if (!debrisGroups) return 0;
    var n = 0;
    Object.keys(debrisGroups).forEach(function (name) {
      debrisGroups[name].items.forEach(function (p) { if (p.life > 0) n++; });
    });
    return n;
  }

  /* ---------------- audio ---------------- */
  function ensureAudio() {
    if (audio) return audio;
    try {
      audio = new Audio(AUDIO_SRC);
      audio.preload = 'auto';
      audio.loop = true;
      audio.volume = 0;
      audio.addEventListener('playing', function () { audioPlaying = true; });
      audio.addEventListener('pause', function () { audioPlaying = false; });
      audio.addEventListener('ended', function () { audioPlaying = false; });
      audio.addEventListener('error', function () { audioPlaying = false; });
    } catch (e) { err('audio', e); }
    return audio;
  }
  function unlock() {
    if (unlocked) return;
    unlocked = true;
    var a = ensureAudio();
    if (!a) return;
    if (state === 'windup' || state === 'attack' || state === 'return') { playAudio(false); return; }
    try {
      var wasMuted = a.muted;
      a.muted = true;
      var pr = a.play();
      if (pr && pr.then) pr.then(function () { if (state !== 'windup' && state !== 'attack' && state !== 'return') { a.pause(); try { a.currentTime = 0; } catch (_) {} } a.muted = wasMuted; }).catch(function () { a.muted = wasMuted; });
      else { a.pause(); a.muted = wasMuted; }
    } catch (_) {}
  }
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    try { W.addEventListener(ev, unlock, { passive: true, capture: true }); } catch (_) {}
  });
  function playAudio(restart) {
    var a = ensureAudio();
    if (!a) return;
    try {
      a.muted = false;
      if (restart) { try { a.currentTime = 0; } catch (_) {} }
      audioPlayInvoked = true;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { audioPlaying = false; });
    } catch (_) {}
  }
  function stopAudio(reset) {
    if (!audio) return;
    try { audio.pause(); if (reset) audio.currentTime = 0; } catch (_) {}
    audioPlaying = false;
  }
  function trackTime() {
    // Drive the state machine from the audio clock when the track is really playing; otherwise fall back to elapsed time.
    if (audio && audioStarted && !audio.paused && !audio.muted && audio.readyState >= 2 && !muted()) return audio.currentTime;
    return aggroClock;
  }
  function updateVolume() {
    if (!audio) return;
    if (muted()) { audio.volume = 0; return; }
    var d = tree ? Math.hypot(P.x - tree.position.x, P.z - tree.position.z) : 99;
    var v = 1 - Math.max(0, d - 3) / 30;
    v = Math.max(0.12, Math.min(1, v)) * 0.95 * masterVol();
    if (state === 'return') v *= 0.6;
    try { audio.volume = v; } catch (_) {}
  }

  /* ---------------- combat proxy ---------------- */
  function makeProxy() {
    var mats = [];
    spin.traverse(function (o) { if (o.material && o.material.emissive) mats.push(o.material); });
    proxy = {
      kind: 'killerxmastree', killerTree394: true, g: spin, hp: hp, flash: 0, hitY: 1.8, hitR: 1.45, hostile: true,
      tall: 3, mats: mats, legs: [], arms: [], kbx: 0, kbz: 0, vy: 0, onGround: true, burning: 0, fire: 0, speed: 0,
      biteCd: 0, timer: 99, flee: 0, angry: 0, moving: false, ang: 0, walk: 0, skipPhys: true
    };
    // spin group sits at tree origin; reachMob uses g.position, so mirror world position each frame
  }
  function syncProxy() {
    if (!proxy || !tree) return;
    proxy.g = spin;
    // reachMob reads a.g.position as world position; spin is a child at local 0, so give proxy its own holder
    proxy.g = proxyHolder;
    proxyHolder.position.copy(tree.position);
    proxy.hp = hp;
  }
  var proxyHolder = { position: null };

  function installHooks() {
    var T_ = T3();
    proxyHolder.position = new T_.Vector3();
    try {
      if (typeof reachMob === 'function' && !reachMob.__kxt394) {
        var origReach = reachMob;
        var wrapped = function (maxT) {
          var best = origReach.apply(this, arguments);
          try {
            if (proxy && tree && tree.visible && !dead404 && state !== 'off' && typeof lookDir === 'function') {
              syncProxy();
              var d = lookDir(), o = [P.x, P.y + (typeof EYE !== 'undefined' ? EYE : 1.6), P.z];
              var cx = tree.position.x, cy = tree.position.y + 1.8, cz = tree.position.z;
              var vx = cx - o[0], vy = cy - o[1], vz = cz - o[2];
              var t = vx * d[0] + vy * d[1] + vz * d[2];
              if (t >= 0 && t <= maxT) {
                var px = o[0] + d[0] * t - cx, py = o[1] + d[1] * t - cy, pz = o[2] + d[2] * t - cz;
                if (Math.hypot(px, py * 0.55, pz) < 1.45) {
                  var bt = best ? Math.hypot(best.g.position.x - o[0], best.g.position.y + (best.hitY || 0.8) - o[1], best.g.position.z - o[2]) : 1e9;
                  if (t < bt) return proxy;
                }
              }
            }
          } catch (e) { err('reach', e); }
          return best;
        };
        wrapped.__kxt394 = true;
        reachMob = wrapped;
      }
    } catch (e) { err('hookReach', e); }
    try {
      if (typeof hitMob === 'function' && !hitMob.__kxt394) {
        var origHit = hitMob;
        var wh = function (a) {
          if (a && a.killerTree394) { playerHit(); return; }
          return origHit.apply(this, arguments);
        };
        wh.__kxt394 = true;
        hitMob = wh;
      }
    } catch (e) { err('hookHit', e); }
    try {
      if (typeof damageMob === 'function' && !damageMob.__kxt394) {
        var origDmg = damageMob;
        var wd = function (a, dmg, byPlayer) {
          if (a && a.killerTree394) { hurtTree(dmg); return; }
          return origDmg.apply(this, arguments);
        };
        wd.__kxt394 = true;
        damageMob = wd;
      }
    } catch (e) { err('hookDmg', e); }
  }
  function playerHit() {
    if (dead404 || !tree) return;
    var dmg = 1;
    try { dmg = swordDamage() * (typeof comboMul !== 'undefined' && comboMul ? comboMul : 1); } catch (_) {}
    try { sfx('hit'); } catch (_) {}
    hurtTree(dmg);
    if (!dead404 && state === 'idle') beginAggro('hit');
    else if (!dead404 && state === 'return') beginAggro('hit');
  }
  function hurtTree(dmg) {
    if (dead404 || !tree) return;
    hp -= dmg;
    hitFlash = 0.22;
    var p = tree.position;
    emit('splinter', p.x, p.y, p.z, 6, 0.8);
    emit('spark', p.x, p.y + 0.4, p.z, 4, 0.8);
    if (hp <= 0) explode('weapon');
  }

  /* ---------------- state machine ---------------- */
  function beginAggro(why) {
    if (dead404 || !tree || mobsOff()) return;
    state = 'windup';
    aggroClock = 0;
    audioStarted = true;
    playAudio(true);
    U.lastAggro = why;
  }
  function calmDown() {
    state = 'idle';
    audioStarted = false;
    stopAudio(true);
    aggroClock = 0;
  }
  function explode(cause) {
    if (dead404 || !tree) return;
    dead404 = true;
    kills++;
    if (cause === 'sonic') sonicKills++;
    var p = tree.position;
    state = 'dead';
    spinSpeed = 0;
    stopAudio(true);
    audioStarted = false;
    emit('smoke', p.x, p.y + 0.2, p.z, 18, 1.2);
    emit('spark', p.x, p.y + 0.4, p.z, 16, 1.6);
    emit('baubleR', p.x, p.y, p.z, 8, 1.5);
    emit('baubleG', p.x, p.y, p.z, 8, 1.5);
    emit('tinsel', p.x, p.y + 0.3, p.z, 12, 1.4);
    emit('splinter', p.x, p.y, p.z, 10, 1.3);
    burstDebris('smoke', p.x, p.y + 0.2, p.z, 16, 1.1);
    burstDebris('spark', p.x, p.y + 0.5, p.z, 14, 1.3);
    burstDebris('baubleR', p.x, p.y, p.z, 12, 1.25);
    burstDebris('baubleG', p.x, p.y, p.z, 10, 1.25);
    burstDebris('tinsel', p.x, p.y + 0.4, p.z, 16, 1.2);
    burstDebris('splinter', p.x, p.y, p.z, 10, 1.15);
    if (cause === 'sonic') { emit('cyan', p.x, p.y + 0.5, p.z, 16, 1.4); burstDebris('cyan', p.x, p.y + 0.6, p.z, 14, 1.2); sonicBurst(p); }
    tree.visible = false;
    try {
      if (typeof dropItem === 'function') {
        var toss = function (id, n) { dropItem(id, n, p.x, p.y + 0.6, p.z, (Math.random() - 0.5) * 2.5, 3.5, (Math.random() - 0.5) * 2.5, 0.4); };
        if (typeof T !== 'undefined' && T.LOG) toss(T.LOG, 3);
        if (typeof IT !== 'undefined') { if (IT.STICK) toss(IT.STICK, 2); if (IT.GOLDINGOT) toss(IT.GOLDINGOT, 1 + Math.floor(Math.random() * 2)); }
      }
    } catch (e) { err('drop', e); }
    try { if (typeof toast === 'function') toast(cause === 'sonic' ? 'The Sonic Screwdriver blew the Killer Christmas Tree apart!' : 'The Killer Christmas Tree burst apart!'); } catch (_) {}
    respawnT = RESPAWN_S;
  }
  function sonicBurst(p) {
    ensureFx();
    sonicFlash.position.set(p.x, p.y + 1.8, p.z);
    sonicFlash.scale.setScalar(0.7);
    sonicFlash.visible = true;
    sonicFlashT = 0.7;
    if (sonicCore) {
      sonicCore.position.copy(sonicFlash.position);
      sonicCore.visible = true;
    }
    try { if (typeof camera !== 'undefined' && camera) sonicFlash.quaternion.copy(camera.quaternion); } catch (_) {}
  }
  function respawn() {
    dead404 = false;
    hp = MAX_HP;
    state = 'idle';
    spinSpeed = 0; spinAngle = 0;
    if (home) { tree.position.set(home.x, home.y, home.z); }
    spin.rotation.y = 0;
    tree.visible = !mobsOff();
  }

  function update(dt, now) {
    if (!tree) return;
    var off = mobsOff();
    if (off) {
      if (!hidden) { hidden = true; tree.visible = false; stopAudio(false); }
      updateFx(dt);
      return;
    } else if (hidden) { hidden = false; if (!dead404) tree.visible = true; state = dead404 ? 'dead' : 'idle'; }

    if (dead404) {
      respawnT -= dt;
      if (respawnT <= 0) respawn();
      updateFx(dt);
      return;
    }
    try { if (typeof dead !== 'undefined' && dead && (state === 'windup' || state === 'attack')) { calmDown(); } } catch (_) {}

    var dx = P.x - tree.position.x, dz = P.z - tree.position.z;
    var dist = Math.hypot(dx, dz);
    var distHome = Math.hypot(P.x - home.x, P.z - home.z);

    if (state === 'idle') {
      if (dist <= AGGRO_R && Math.abs(P.y - tree.position.y) < 6 && (typeof started === 'undefined' || started)) beginAggro('near');
    }
    if (state === 'windup' || state === 'attack' || state === 'return') {
      aggroClock += dt;
      if (audio && audioStarted && audio.paused && unlocked && !audio.ended) {
        // retry play if it was blocked before a gesture; harmless if still blocked
        if (!audio._retryT || now - audio._retryT > 1000) { audio._retryT = now; if (state !== 'return') playAudio(false); }
      }
    }
    var tt = trackTime();
    if (state === 'windup') {
      if (tt >= SPIN_START_SEC) state = 'attack';
      if (dist > LEASH_R + 4) calmDown();
    }
    if (state === 'attack') {
      if (tt < SPIN_START_SEC - 0.05) state = 'windup'; // track looped back into its lead-in: stay still again
      if (dist > LEASH_R || distHome > LEASH_R + 10) { state = 'return'; }
    }
    if (state === 'return') {
      var hx = home.x - tree.position.x, hz = home.z - tree.position.z;
      var hd = Math.hypot(hx, hz);
      if (dist <= AGGRO_R && tt >= SPIN_START_SEC) state = 'attack';
      else if (hd < 0.15) { tree.position.x = home.x; tree.position.z = home.z; if (spinSpeed < 0.3) calmDown(); }
    }

    // spin speed targets
    var target = 0;
    if (state === 'attack') target = SPIN_MAX;
    else if (state === 'return') target = 2.0;
    var rate = state === 'attack' ? 22 : 4;
    if (spinSpeed < target) spinSpeed = Math.min(target, spinSpeed + rate * dt);
    else spinSpeed = Math.max(target, spinSpeed - rate * dt);
    spinAngle += spinSpeed * dt;
    spin.rotation.y = spinAngle;

    // movement
    var moving = false, mx = 0, mz = 0;
    if (state === 'attack' && spinSpeed > 4 && dist > 1.25) {
      var sp = CHASE_SPEED * Math.min(1, spinSpeed / SPIN_MAX);
      mx = dx / dist * sp * dt; mz = dz / dist * sp * dt; moving = true;
    } else if (state === 'return') {
      var hx2 = home.x - tree.position.x, hz2 = home.z - tree.position.z, hd2 = Math.hypot(hx2, hz2);
      if (hd2 > 0.1) { var s2 = Math.min(hd2, 2.6 * dt); mx = hx2 / hd2 * s2; mz = hz2 / hd2 * s2; moving = true; }
    }
    if (moving) {
      var nx = tree.position.x + mx, nz = tree.position.z + mz;
      var g = groundAt(nx, nz, tree.position.y);
      if (!g.wet && Math.abs(g.y - tree.position.y) <= 1.6 && clearAbove(nx, nz, g.y, 3.6)) { tree.position.x = nx; tree.position.z = nz; }
      else {
        // slide along obstacle
        var g2 = groundAt(tree.position.x + mx, tree.position.z, tree.position.y);
        if (!g2.wet && Math.abs(g2.y - tree.position.y) <= 1.6) tree.position.x += mx;
        var g3 = groundAt(tree.position.x, tree.position.z + mz, tree.position.y);
        if (!g3.wet && Math.abs(g3.y - tree.position.y) <= 1.6) tree.position.z += mz;
      }
    }
    // hug terrain: flush when idle, hover a touch while spinning
    var gg = groundAt(tree.position.x, tree.position.z, tree.position.y + 0.5);
    if (!gg.wet) {
      var hover = (state === 'attack' || spinSpeed > 3) ? 0.18 : 0;
      var ty = gg.y + hover;
      tree.position.y += (ty - tree.position.y) * Math.min(1, dt * 8);
    }
    bob += dt;
    if (state === 'attack' && spinSpeed > 8) {
      spinFxT -= dt;
      if (spinFxT <= 0) {
        spinFxT = 0.35;
        emit('spark', tree.position.x, tree.position.y + 0.2, tree.position.z, 3, 1.1);
        emit('tinsel', tree.position.x, tree.position.y + 0.4, tree.position.z, 3, 1.0);
        emit('splinter', tree.position.x, tree.position.y, tree.position.z, 2, 0.9);
      }
    }

    // contact damage while buzzsawing
    biteCd -= dt; contactBurstT -= dt;
    if (state === 'attack' && spinSpeed > 8 && dist < 1.75 && Math.abs(P.y - tree.position.y) < 2.6) {
      if (contactBurstT <= 0) {
        contactBurstT = 0.25;
        emit('splinter', tree.position.x + dx * 0.5, tree.position.y + 0.2, tree.position.z + dz * 0.5, 4, 0.9);
        emit('spark', tree.position.x + dx * 0.5, tree.position.y + 0.4, tree.position.z + dz * 0.5, 5, 1);
        emit('tinsel', tree.position.x + dx * 0.5, tree.position.y + 0.4, tree.position.z + dz * 0.5, 4, 0.9);
      }
      if (biteCd <= 0) {
        biteCd = 1.1;
        try { hurt(4, 'The Killer Christmas Tree buzzsawed you.'); } catch (e) { err('hurt', e); }
        try { knockPlayer(dx / (dist || 1), dz / (dist || 1), 6, 3); } catch (_) {}
        try { shake(0.14, 0.02); } catch (_) {}
      }
    }

    // lights
    var t = now / 1000;
    var level;
    if (state === 'windup') level = 1.6 + 1.4 * (0.5 + 0.5 * Math.sin(t * 14));
    else if (state === 'attack') level = 2.2 + 0.9 * (0.5 + 0.5 * Math.sin(t * 22));
    else if (state === 'return') level = 1.0;
    else level = 0.55 + 0.2 * Math.sin(t * 2.2);
    lightsLevel += (level - lightsLevel) * Math.min(1, dt * 10);
    var L = U._lights;
    if (L) {
      var col = L.geometry.attributes.color, base = U._lightBaseColors, ph = U._lightPhase;
      for (var i = 0; i < ph.length; i++) {
        var tw = state === 'idle' ? 0.75 + 0.25 * Math.sin(t * 3 + ph[i]) : 1;
        var f = lightsLevel * tw * (hitFlash > 0 ? 0.3 : 1);
        col.setXYZ(i, Math.min(1, base[i * 3] * f + (f > 1.5 ? 0.25 : 0)), Math.min(1, base[i * 3 + 1] * f + (f > 1.5 ? 0.25 : 0)), Math.min(1, base[i * 3 + 2] * f + (f > 1.5 ? 0.25 : 0)));
      }
      col.needsUpdate = true;
      L.material.size = 0.13 + Math.max(0, lightsLevel - 0.6) * 0.035;
    }
    if (hitFlash > 0) {
      hitFlash -= dt;
      spin.traverse(function (o) { if (o.material && o.material.emissive && o.isMesh) { o.material.emissive.setHex(hitFlash > 0 ? 0xaa2222 : (o.material.__kxtEm === undefined ? 0x000000 : o.material.__kxtEm)); } });
    }
    if (proxy) { proxy.flash = hitFlash; syncProxy(); }

    if (audio && !audio.paused) updateVolume();
    if (audio && muted() && !audio.muted) audio.muted = true;
    if (audio && !muted() && audio.muted && unlocked) audio.muted = false;
    updateFx(dt);
  }

  /* ---------------- sonic screwdriver ---------------- */
  function lookToward(x, y, z) {
    try {
      var d = lookDir();
      var vx = x - P.x, vy = y - (P.y + 1.6), vz = z - P.z;
      var L = Math.hypot(vx, vy, vz) || 1;
      return (vx * d[0] + vy * d[1] + vz * d[2]) / L;
    } catch (_) { return 1; }
  }
  function onSonic(ev) {
    try {
      if (dead404 || !tree || !tree.visible || mobsOff()) return;
      var p = tree.position;
      var dist = Math.hypot(P.x - p.x, P.z - p.z);
      if (dist > SONIC_R) return;
      var d = ev && ev.detail;
      var aimed = lookToward(p.x, p.y + 1.8, p.z) > 0.72;
      var near = dist <= 6;
      var zapNear = false;
      if (d && d.pos && d.hit) zapNear = Math.hypot(d.pos[0] - p.x, d.pos[1] - (p.y + 1.8), d.pos[2] - p.z) < 3.5;
      if (aimed || near || zapNear) explode('sonic');
    } catch (e) { err('sonic', e); }
  }
  W.addEventListener('glx:sonic-zap', onSonic);
  W.addEventListener('glx:sonic-buzz', onSonic);

  /* ---------------- boot + loop ---------------- */
  function place() {
    buildTree();
    home = pickSpot();
    tree.position.set(home.x, home.y, home.z);
    scene.add(tree);
    makeProxy();
    installHooks();
    ensureAudio();
    state = 'idle';
    U.home = home;
  }
  function loop(now) {
    W.requestAnimationFrame(loop);
    try {
      if (!ready()) return;
      if (!tree) {
        if (U._readyAt === undefined) U._readyAt = now;
        if (now - U._readyAt < 1200) return;
        place();
        lastT = now;
        return;
      }
      var dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
      lastT = now;
      // world reload / teleport to a new spawn: re-home if anchor moved far
      var sp = spawnPos();
      if (spawnAnchor && Math.hypot(sp[0] - spawnAnchor[0], sp[2] - spawnAnchor[2]) > 200) {
        scene.remove(tree); tree = null; proxy = null; stopAudio(true); state = 'boot'; U._readyAt = now; dead404 = false; hp = MAX_HP;
        return;
      }
      update(dt, now);
    } catch (e) { err('loop', e); }
  }
  W.requestAnimationFrame(loop);

  U.stats = function () {
    var g = null, gy = null;
    if (tree) { g = groundAt(tree.position.x, tree.position.z, tree.position.y + 0.5); gy = g.y; }
    return {
      state: state, hp: hp, spinSpeed: +spinSpeed.toFixed(2), spinAngle: +spinAngle.toFixed(2), lightsLevel: +lightsLevel.toFixed(2),
      pos: tree ? [+tree.position.x.toFixed(2), +tree.position.y.toFixed(2), +tree.position.z.toFixed(2)] : null,
      groundY: gy, home: home, spawnAnchor: spawnAnchor,
      player: (typeof P !== 'undefined') ? [+P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2)] : null,
      dist: tree && typeof P !== 'undefined' ? +Math.hypot(P.x - tree.position.x, P.z - tree.position.z).toFixed(2) : null,
      visible: tree ? tree.visible : false,
      audio: audio ? { src: audio.src, currentTime: +audio.currentTime.toFixed(2), paused: audio.paused, loop: audio.loop, volume: +audio.volume.toFixed(2), playInvoked: audioPlayInvoked, playing: audioPlaying, duration: audio.duration } : null,
      trackTime: +trackTime().toFixed(2), aggroClock: +aggroClock.toFixed(2), spinStart: SPIN_START_SEC,
      kills: kills, sonicKills: sonicKills, fxAlive: fxParts.filter(function (p) { return p.life > 0; }).length, debrisAlive: debrisAlive(), err: U.err
    };
  };
  U.audioEl = function () { return audio; };
  U.forceAggro = function () { beginAggro('qa'); };
  U.damage = function (n) { hurtTree(n); };
  U.sonic = onSonic;
})(window);
