
(function glxTardisRoom4k361(WIN) {
  'use strict';
  if (!WIN || (WIN.__tardisRoom361 && WIN.__tardisRoom361.__v === 361)) return;

  function isOff() {
    try { if (WIN.__noTardisRoom361) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTardisRoom361') || q.get('notardisroom361');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_notardisroom361') === '1') return true;
    } catch (_) {}
    return false;
  }

  var STATE = {
    v: 361, on: 0, off: 0, upgraded: 0, hiddenOld: 0, drawCalls: 0,
    frozenMeshes: 0, hookInstalled: 0, doorLeaves: 0, err: null
  };

  var API = WIN.__tardisRoom361 = {
    __v: 361,
    stats: function () {
      return {
        v: STATE.v, on: STATE.on, off: STATE.off, upgraded: STATE.upgraded,
        hiddenOld: STATE.hiddenOld, drawCalls: STATE.drawCalls,
        frozenMeshes: STATE.frozenMeshes, hookInstalled: STATE.hookInstalled,
        doorLeaves: STATE.doorLeaves, err: STATE.err
      };
    },
    upgradeAll: function () { return 0; },
    upgradeScene: function () { return false; },
    buildPreview: function () { return null; }
  };

  if (isOff()) { STATE.off = 1; return; }
  STATE.on = 1;

  function ERR(where, e) {
    if (!STATE.err) STATE.err = where + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220);
  }
  function T3() { return WIN.THREE || (typeof THREE !== 'undefined' ? THREE : null); }

  var ROOM_R = 12.5;
  var ROOM_H = 11.4;
  var DOOR_Z = 11.55;
  var SIDES = 12;

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mergeGeos(THREE, list) {
    var clean = [];
    var totalVerts = 0;
    for (var i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g) continue;
      var ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes || !ng.attributes.position) continue;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      var count = ng.attributes.position.count;
      if (!ng.attributes.uv) {
        ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      totalVerts += count;
      clean.push(ng);
    }
    if (!clean.length) return null;
    var pos = new Float32Array(totalVerts * 3);
    var nrm = new Float32Array(totalVerts * 3);
    var uv = new Float32Array(totalVerts * 2);
    var off = 0;
    for (var j = 0; j < clean.length; j++) {
      var c = clean[j];
      pos.set(c.attributes.position.array, off * 3);
      nrm.set(c.attributes.normal.array, off * 3);
      uv.set(c.attributes.uv.array, off * 2);
      off += c.attributes.position.count;
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }

  function mkCanvas(w, h) {
    var c = WIN.document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  var _mats = null;
  function getMaterials(THREE) {
    if (_mats) return _mats;
    var rand = mulberry32(36101);

    var wc = mkCanvas(1024, 1024);
    var wg = wc.getContext('2d');
    var bg = wg.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#3c2112');
    bg.addColorStop(0.45, '#5a3218');
    bg.addColorStop(1, '#341b0e');
    wg.fillStyle = bg;
    wg.fillRect(0, 0, 1024, 1024);
    for (var i = 0; i < 520; i++) {
      var x = rand() * 1024;
      wg.fillStyle = rand() > 0.4 ? 'rgba(22,9,4,' + (0.12 + rand() * 0.26).toFixed(3) + ')' : 'rgba(168,104,48,' + (0.06 + rand() * 0.14).toFixed(3) + ')';
      wg.fillRect(x, 0, 1.2 + rand() * 6, 1024);
    }
    for (var s = 0; s < 160; s++) {
      var sx = rand() * 1024;
      var amp = 4 + rand() * 16;
      var freq = 0.006 + rand() * 0.01;
      var ph = rand() * 6.28;
      wg.strokeStyle = rand() > 0.35 ? 'rgba(18,7,3,0.28)' : 'rgba(186,122,58,0.16)';
      wg.lineWidth = 1 + rand() * 2;
      wg.beginPath();
      for (var y = 0; y <= 1024; y += 28) {
        var px = sx + Math.sin(y * freq + ph) * amp;
        if (y === 0) wg.moveTo(px, y); else wg.lineTo(px, y);
      }
      wg.stroke();
    }
    for (var p = 0; p < 8; p++) {
      wg.fillStyle = 'rgba(16,7,3,0.55)';
      wg.fillRect(0, p * 128, 1024, 3);
    }
    var woodTex = new THREE.CanvasTexture(wc);
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.anisotropy = 4;

    var bc = mkCanvas(512, 512);
    var bctx = bc.getContext('2d');
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    var br = mulberry32(36102);
    for (var bi = 0; bi < 360; bi++) {
      var bx = br() * 512;
      var v = Math.floor(70 + br() * 110);
      bctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      bctx.fillRect(bx, 0, 1 + br() * 4, 512);
    }
    var bump = new THREE.CanvasTexture(bc);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

    var gc = mkCanvas(512, 512);
    var gg = gc.getContext('2d');
    var ggrad = gg.createLinearGradient(0, 0, 512, 512);
    ggrad.addColorStop(0, '#b88934');
    ggrad.addColorStop(0.4, '#f0d078');
    ggrad.addColorStop(0.7, '#a87422');
    ggrad.addColorStop(1, '#e2bc62');
    gg.fillStyle = ggrad;
    gg.fillRect(0, 0, 512, 512);
    var gr = mulberry32(36103);
    for (var gi = 0; gi < 640; gi++) {
      var gy = gr() * 512;
      gg.fillStyle = gr() > 0.5 ? 'rgba(255,240,180,0.10)' : 'rgba(70,42,8,0.12)';
      gg.fillRect(0, gy, 512, 1 + gr() * 1.4);
    }
    var brassTex = new THREE.CanvasTexture(gc);
    brassTex.wrapS = brassTex.wrapT = THREE.RepeatWrapping;
    brassTex.anisotropy = 4;

    var fc = mkCanvas(1024, 1024);
    var fg = fc.getContext('2d');
    fg.fillStyle = '#4a2a16';
    fg.fillRect(0, 0, 1024, 1024);
    var fr = mulberry32(36104);
    var plank = 64;
    for (var row = 0; row < 16; row++) {
      var shift = (row % 2) * 96;
      for (var col = -1; col < 8; col++) {
        var x0 = col * 192 + shift;
        var tone = 58 + Math.floor(fr() * 36);
        fg.fillStyle = 'rgb(' + (tone + 28) + ',' + (tone - 4) + ',' + Math.floor(tone * 0.48) + ')';
        fg.fillRect(x0 + 2, row * plank + 2, 188, plank - 4);
        for (var k = 0; k < 10; k++) {
          fg.fillStyle = fr() > 0.5 ? 'rgba(30,12,5,0.18)' : 'rgba(190,130,70,0.10)';
          fg.fillRect(x0 + 6, row * plank + 6 + fr() * (plank - 12), 170, 1.4);
        }
      }
      fg.fillStyle = 'rgba(18,8,3,0.7)';
      fg.fillRect(0, row * plank, 1024, 2);
    }
    var floorTex = new THREE.CanvasTexture(fc);
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    floorTex.anisotropy = 4;

    var dc = mkCanvas(512, 512);
    var dg = dc.getContext('2d');
    dg.fillStyle = '#16345f';
    dg.fillRect(0, 0, 512, 512);
    var dr = mulberry32(36105);
    for (var di = 0; di < 220; di++) {
      dg.fillStyle = dr() > 0.5 ? 'rgba(8,18,40,0.22)' : 'rgba(70,120,180,0.10)';
      dg.fillRect(dr() * 512, 0, 1 + dr() * 3, 512);
    }
    dg.strokeStyle = '#0c2244';
    dg.lineWidth = 10;
    dg.strokeRect(28, 28, 456, 456);
    dg.strokeStyle = '#c9a24a';
    dg.lineWidth = 4;
    dg.strokeRect(46, 46, 420, 420);
    dg.strokeStyle = '#0a1c38';
    dg.lineWidth = 8;
    dg.strokeRect(70, 250, 372, 200);
    var doorTex = new THREE.CanvasTexture(dc);
    doorTex.anisotropy = 4;

    var wood = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: bump, bumpScale: 0.035, color: 0xc48a52, roughness: 0.55, metalness: 0.06 });
    var dark = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: bump, bumpScale: 0.03, color: 0x6a3e22, roughness: 0.62, metalness: 0.05 });
    var brass = new THREE.MeshStandardMaterial({ map: brassTex, color: 0xf0c86a, roughness: 0.28, metalness: 0.86 });
    var glow = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffa033, emissiveIntensity: 1.05, roughness: 0.32, metalness: 0.08 });
    var glowSoft = new THREE.MeshStandardMaterial({ color: 0xffe7b0, emissive: 0xffc56a, emissiveIntensity: 0.72, roughness: 0.4, metalness: 0.04 });
    var floor = new THREE.MeshStandardMaterial({ map: floorTex, bumpMap: bump, bumpScale: 0.02, color: 0xd2a06a, roughness: 0.48, metalness: 0.08 });
    var door = new THREE.MeshStandardMaterial({ map: doorTex, color: 0xffffff, roughness: 0.5, metalness: 0.08 });
    var glass = new THREE.MeshStandardMaterial({ color: 0xfff1c4, emissive: 0xffc86a, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.04, transparent: true, opacity: 0.92 });

    _mats = { wood: wood, dark: dark, brass: brass, glow: glow, glowSoft: glowSoft, floor: floor, door: door, glass: glass };
    return _mats;
  }

  function Bags() {
    this.wood = [];
    this.dark = [];
    this.brass = [];
    this.glow = [];
    this.glowSoft = [];
    this.floor = [];
    this.door = [];
    this.glass = [];
  }

  function pushGeo(THREE, bags, key, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    var m = new THREE.Matrix4();
    var q = new THREE.Quaternion();
    q.setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'XYZ'));
    m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), q, new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
    geo.applyMatrix4(m);
    bags[key].push(geo);
  }

  function pushRadialDisc(THREE, bags, key, geo, ang, radius, y, spin, torus) {
    var q = new THREE.Quaternion();
    if (torus) q.setFromEuler(new THREE.Euler(0, ang, 0, 'XYZ'));
    else q.setFromEuler(new THREE.Euler(Math.PI / 2, ang + (spin || 0), 0, 'YXZ'));
    var m = new THREE.Matrix4();
    m.compose(new THREE.Vector3(Math.sin(ang) * radius, y, Math.cos(ang) * radius), q, new THREE.Vector3(1, 1, 1));
    geo.applyMatrix4(m);
    bags[key].push(geo);
  }

  function addRoundel(THREE, bags, ang, radius, y, scale) {
    var s = scale || 1;
    pushRadialDisc(THREE, bags, 'dark', new THREE.CylinderGeometry(0.78 * s, 0.82 * s, 0.10, 28), ang, radius + 0.02, y);
    pushRadialDisc(THREE, bags, 'brass', new THREE.CylinderGeometry(0.70 * s, 0.70 * s, 0.08, 28), ang, radius - 0.04, y);
    pushRadialDisc(THREE, bags, 'glow', new THREE.CylinderGeometry(0.56 * s, 0.56 * s, 0.06, 28), ang, radius - 0.09, y);
    pushRadialDisc(THREE, bags, 'brass', new THREE.TorusGeometry(0.57 * s, 0.038 * s, 6, 28), ang, radius - 0.12, y, 0, true);
    pushRadialDisc(THREE, bags, 'glowSoft', new THREE.CylinderGeometry(0.22 * s, 0.22 * s, 0.05, 20), ang, radius - 0.13, y);
    pushRadialDisc(THREE, bags, 'brass', new THREE.CylinderGeometry(0.07 * s, 0.07 * s, 0.06, 12), ang, radius - 0.16, y);
    for (var k = 0; k < 8; k++) {
      var a = (k / 8) * Math.PI * 2;
      var ox = Math.cos(a) * 0.40 * s;
      var oy = Math.sin(a) * 0.40 * s;
      var stud = new THREE.SphereGeometry(0.035 * s, 8, 6);
      var q = new THREE.Quaternion();
      q.setFromEuler(new THREE.Euler(Math.PI / 2, ang, 0, 'YXZ'));
      var local = new THREE.Vector3(ox, 0, oy).applyQuaternion(q);
      var m = new THREE.Matrix4();
      m.compose(new THREE.Vector3(Math.sin(ang) * (radius - 0.14) + local.x, y + local.y, Math.cos(ang) * (radius - 0.14) + local.z), q, new THREE.Vector3(1, 1, 1));
      stud.applyMatrix4(m);
      bags.brass.push(stud);
    }
  }

  function buildRoom(THREE) {
    var bags = new Bags();
    var segW = 2 * ROOM_R * Math.tan(Math.PI / SIDES);

    // Floor deck, top at y = 0
    pushGeo(THREE, bags, 'floor', new THREE.PlaneGeometry((ROOM_R + 1.6) * 2, (ROOM_R + 1.6) * 2, 18, 18), 0, 0.0, 0, -Math.PI / 2, 0, 0);
    var rings = [4.15, 6.4, 8.7, 11.15];
    for (var ri = 0; ri < rings.length; ri++) {
      pushGeo(THREE, bags, 'brass', new THREE.TorusGeometry(rings[ri], 0.045, 6, 64), 0, 0.012, 0, Math.PI / 2, 0, 0);
    }
    pushGeo(THREE, bags, 'brass', new THREE.TorusGeometry(11.55, 0.07, 6, 64), 0, 0.02, 0, Math.PI / 2, 0, 0);

    for (var i = 0; i < SIDES; i++) {
      var ang = (i / SIDES) * Math.PI * 2;
      var wallR = ROOM_R - 0.16;
      // Deep carved wall bay
      pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(segW + 0.04, ROOM_H, 0.32), Math.sin(ang) * wallR, ROOM_H * 0.5, Math.cos(ang) * wallR, 0, ang, 0);
      // Recessed panel inset
      var innerR = ROOM_R - 0.34;
      pushGeo(THREE, bags, 'dark', new THREE.BoxGeometry(segW - 0.55, ROOM_H - 1.7, 0.06), Math.sin(ang) * innerR, ROOM_H * 0.52, Math.cos(ang) * innerR, 0, ang, 0);

      // Horizontal brass rails
      var rails = [0.42, 1.15, 9.85, 10.85];
      for (var rr = 0; rr < rails.length; rr++) {
        pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW - 0.18, 0.07, 0.08), Math.sin(ang) * (innerR - 0.04), rails[rr], Math.cos(ang) * (innerR - 0.04), 0, ang, 0);
      }
      // Base plinth
      pushGeo(THREE, bags, 'dark', new THREE.BoxGeometry(segW + 0.02, 0.38, 0.42), Math.sin(ang) * (ROOM_R - 0.22), 0.19, Math.cos(ang) * (ROOM_R - 0.22), 0, ang, 0);
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW - 0.1, 0.06, 0.46), Math.sin(ang) * (ROOM_R - 0.24), 0.40, Math.cos(ang) * (ROOM_R - 0.24), 0, ang, 0);
      // Cornice
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW + 0.02, 0.16, 0.40), Math.sin(ang) * (ROOM_R - 0.28), ROOM_H - 0.18, Math.cos(ang) * (ROOM_R - 0.28), 0, ang, 0);

      var doorBay = (i === 0);
      var rows = doorBay ? [5.35, 7.45, 9.35] : [2.55, 4.85, 7.15, 9.25];
      var cols = doorBay ? [0] : [-1.15, 1.15];
      for (var ryi = 0; ryi < rows.length; ryi++) {
        for (var cxi = 0; cxi < cols.length; cxi++) {
          var lateral = cols[cxi];
          var rrnd = innerR - 0.08;
          var px = Math.sin(ang) * rrnd + Math.cos(ang) * lateral;
          var pz = Math.cos(ang) * rrnd - Math.sin(ang) * lateral;
          var fakeAng = Math.atan2(px, pz);
          var fakeR = Math.hypot(px, pz);
          addRoundel(THREE, bags, fakeAng, fakeR, rows[ryi], doorBay ? 0.92 : 0.78);
        }
      }

      // Fluted column at each corner
      var cAng = ((i + 0.5) / SIDES) * Math.PI * 2;
      var colR = 11.92;
      var cx = Math.sin(cAng) * colR;
      var cz = Math.cos(cAng) * colR;
      pushGeo(THREE, bags, 'wood', new THREE.CylinderGeometry(0.28, 0.32, ROOM_H - 1.15, 16), cx, (ROOM_H - 1.15) * 0.5 + 0.55, cz);
      for (var f = 0; f < 10; f++) {
        var fa = cAng + (f / 10) * Math.PI * 2;
        var fx = cx + Math.sin(fa) * 0.29;
        var fz = cz + Math.cos(fa) * 0.29;
        pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.055, ROOM_H - 1.85, 0.055), fx, (ROOM_H - 1.15) * 0.5 + 0.55, fz, 0, fa, 0);
      }
      // Base and capital
      pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.46, 0.50, 0.22, 16), cx, 0.11, cz);
      pushGeo(THREE, bags, 'dark', new THREE.CylinderGeometry(0.40, 0.44, 0.42, 16), cx, 0.42, cz);
      pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.42, 0.38, 0.12, 16), cx, 0.68, cz);
      pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.40, 0.34, 0.16, 16), cx, ROOM_H - 0.95, cz);
      pushGeo(THREE, bags, 'wood', new THREE.CylinderGeometry(0.48, 0.40, 0.28, 12), cx, ROOM_H - 0.72, cz);
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.92, 0.16, 0.92), cx, ROOM_H - 0.50, cz, 0, cAng, 0);

      // Ceiling rib, gently vaulted in 4 segments
      var segs = 5;
      for (var sg = 0; sg < segs; sg++) {
        var t0 = sg / segs;
        var t1 = (sg + 1) / segs;
        var r0 = 11.6 - t0 * 8.7;
        var r1 = 11.6 - t1 * 8.7;
        var y0 = ROOM_H - 0.35 + Math.sin(t0 * Math.PI * 0.5) * 1.15;
        var y1 = ROOM_H - 0.35 + Math.sin(t1 * Math.PI * 0.5) * 1.15;
        var rm = (r0 + r1) * 0.5;
        var ym = (y0 + y1) * 0.5;
        var len = Math.hypot(r1 - r0, y1 - y0) + 0.04;
        var pitch = Math.atan2(y1 - y0, r0 - r1);
        pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(0.28, 0.22, len), Math.sin(cAng) * rm, ym, Math.cos(cAng) * rm, pitch, cAng, 0);
        pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.10, 0.06, len), Math.sin(cAng) * rm, ym - 0.13, Math.cos(cAng) * rm, pitch, cAng, 0);
      }

      // Wall sconce on alternate columns
      if (i % 2 === 0) {
        var sr = 11.48;
        var sx = Math.sin(cAng) * sr;
        var sz = Math.cos(cAng) * sr;
        pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8), sx, 3.35, sz, Math.PI / 2, cAng, 0);
        pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.16, 0.11, 0.10, 12), sx, 3.18, sz);
        pushGeo(THREE, bags, 'glow', new THREE.CylinderGeometry(0.13, 0.16, 0.38, 12), sx, 3.42, sz);
        pushGeo(THREE, bags, 'brass', new THREE.ConeGeometry(0.20, 0.16, 12), sx, 3.68, sz);
      }
    }

    // Ceiling dome shell
    var dome = new THREE.CylinderGeometry(2.35, ROOM_R - 0.15, 1.7, 36, 1, true);
    pushGeo(THREE, bags, 'wood', dome, 0, ROOM_H + 0.15, 0);
    // inner dome faces inward: cylinder open is fine if double sided material later
    pushGeo(THREE, bags, 'wood', new THREE.CircleGeometry(2.45, 36), 0, ROOM_H + 1.02, 0, Math.PI / 2, 0, 0);

    // Glowing oculus
    pushGeo(THREE, bags, 'brass', new THREE.TorusGeometry(2.55, 0.16, 8, 40), 0, ROOM_H - 0.42, 0, Math.PI / 2, 0, 0);
    pushGeo(THREE, bags, 'brass', new THREE.TorusGeometry(2.15, 0.08, 8, 40), 0, ROOM_H - 0.38, 0, Math.PI / 2, 0, 0);
    pushGeo(THREE, bags, 'glow', new THREE.CircleGeometry(2.05, 36), 0, ROOM_H - 0.34, 0, Math.PI / 2, 0, 0);
    pushGeo(THREE, bags, 'brass', new THREE.TorusGeometry(1.15, 0.05, 6, 32), 0, ROOM_H - 0.30, 0, Math.PI / 2, 0, 0);
    for (var sp = 0; sp < 12; sp++) {
      var sa = (sp / 12) * Math.PI * 2;
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.06, 0.04, 1.9), Math.sin(sa) * 1.55, ROOM_H - 0.30, Math.cos(sa) * 1.55, 0, sa, 0);
    }

    // Back mezzanine catwalk
    for (var gi = 4; gi <= 8; gi++) {
      var ga = (gi / SIDES) * Math.PI * 2;
      var deckR = ROOM_R - 1.7;
      pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(segW * 0.90, 0.18, 2.15), Math.sin(ga) * deckR, 4.05, Math.cos(ga) * deckR, 0, ga, 0);
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW * 0.90, 0.05, 0.08), Math.sin(ga) * (deckR - 1.05), 4.16, Math.cos(ga) * (deckR - 1.05), 0, ga, 0);
      var railR = deckR - 1.02;
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW * 0.88, 0.07, 0.07), Math.sin(ga) * railR, 5.12, Math.cos(ga) * railR, 0, ga, 0);
      pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(segW * 0.88, 0.045, 0.045), Math.sin(ga) * railR, 4.62, Math.cos(ga) * railR, 0, ga, 0);
      for (var bi = -2; bi <= 2; bi++) {
        var lx = Math.cos(ga) * (bi * 0.85);
        var lz = -Math.sin(ga) * (bi * 0.85);
        var bx = Math.sin(ga) * railR + lx;
        var bz = Math.cos(ga) * railR + lz;
        pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.035, 0.045, 0.98, 8), bx, 4.60, bz);
        pushGeo(THREE, bags, 'brass', new THREE.SphereGeometry(0.06, 8, 6), bx, 5.16, bz);
      }
      // brackets under deck
      pushGeo(THREE, bags, 'dark', new THREE.BoxGeometry(0.12, 0.7, 0.7), Math.sin(ga) * (deckR + 0.7), 3.62, Math.cos(ga) * (deckR + 0.7), 0, ga, 0);
    }

    // Grand interior door surround (static)
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.28, 3.7, 0.36), -1.28, 1.85, DOOR_Z - 0.02);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.28, 3.7, 0.36), 1.28, 1.85, DOOR_Z - 0.02);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(2.9, 0.32, 0.42), 0, 3.78, DOOR_Z - 0.02);
    pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(3.3, 0.22, 0.28), 0, 4.05, DOOR_Z + 0.02);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(1.15, 0.18, 0.24), 0, 4.02, DOOR_Z - 0.08);
    pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), 0, 4.16, DOOR_Z - 0.10, Math.PI / 2, 0, 0);
    pushGeo(THREE, bags, 'glowSoft', new THREE.PlaneGeometry(2.05, 3.35), 0, 1.68, DOOR_Z + 0.16, 0, Math.PI, 0);
    // carved side pilasters
    pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(0.34, 4.15, 0.28), -1.62, 2.07, DOOR_Z + 0.04);
    pushGeo(THREE, bags, 'wood', new THREE.BoxGeometry(0.34, 4.15, 0.28), 1.62, 2.07, DOOR_Z + 0.04);

    return bags;
  }

  function freezeMesh(mesh) {
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.raycast = function () {};
    mesh.frustumCulled = true;
  }

  function bagsToGroup(THREE, bags, mats, name) {
    var grp = new THREE.Group();
    grp.name = name;
    var keys = ['floor', 'wood', 'dark', 'brass', 'glow', 'glowSoft'];
    var draws = 0;
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var merged = mergeGeos(THREE, bags[key]);
      if (!merged) continue;
      var mat = mats[key];
      if (key === 'dark') {
        mat = mats.dark.clone();
        mat.side = THREE.DoubleSide;
      }
      var mesh = new THREE.Mesh(merged, mat);
      mesh.name = name + '_' + key;
      freezeMesh(mesh);
      grp.add(mesh);
      draws++;
      STATE.frozenMeshes++;
    }
    grp.userData.draws = draws;
    return grp;
  }

  function buildDoorLeaf(THREE, mats, side) {
    var bags = new Bags();
    // local hinge space: leaf extends toward center, local -side * x
    var cx = -side * 0.48;
    pushGeo(THREE, bags, 'door', new THREE.BoxGeometry(0.94, 3.28, 0.10), cx, 1.64, 0);
    // raised panels
    pushGeo(THREE, bags, 'door', new THREE.BoxGeometry(0.70, 1.15, 0.04), cx, 0.95, -0.06);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.76, 0.05, 0.03), cx, 1.56, -0.07);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.76, 0.05, 0.03), cx, 0.34, -0.07);
    // window frame
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.66, 0.82, 0.05), cx, 2.42, -0.05);
    pushGeo(THREE, bags, 'glass', new THREE.BoxGeometry(0.54, 0.68, 0.04), cx, 2.42, -0.08);
    // muntins
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.025, 0.68, 0.03), cx, 2.42, -0.11);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.54, 0.025, 0.03), cx, 2.42, -0.11);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.025, 0.68, 0.03), cx - 0.18, 2.42, -0.11);
    pushGeo(THREE, bags, 'brass', new THREE.BoxGeometry(0.025, 0.68, 0.03), cx + 0.18, 2.42, -0.11);
    // handle
    pushGeo(THREE, bags, 'brass', new THREE.SphereGeometry(0.055, 10, 8), -side * 0.84, 1.48, -0.10);
    pushGeo(THREE, bags, 'brass', new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), -side * 0.84, 1.48, -0.06, Math.PI / 2, 0, 0);

    var grp = new THREE.Group();
    grp.name = 'glx_tardis_room_door_361';
    var keys = ['door', 'brass', 'glass'];
    var draws = 0;
    for (var i = 0; i < keys.length; i++) {
      var merged = mergeGeos(THREE, bags[keys[i]]);
      if (!merged) continue;
      var mesh = new THREE.Mesh(merged, mats[keys[i]]);
      mesh.raycast = function () {};
      grp.add(mesh);
      draws++;
    }
    grp.userData.draws = draws;
    return grp;
  }

  function hideOldArchitecture(sc) {
    var hidden = 0;
    var doorGroup = null;
    var ch = sc.children;
    for (var i = 0; i < ch.length; i++) {
      var o = ch[i];
      if (!o) continue;
      if (o.isLight) continue;
      if (o.name && String(o.name).indexOf('glx_tardis') === 0) continue;
      if (o.isGroup) {
        var p = o.position;
        if (Math.abs(p.x) < 0.08 && Math.abs(p.z - DOOR_Z) < 0.2 && Math.abs(p.y) < 0.2) {
          doorGroup = o;
        }
        continue;
      }
      if (!o.isMesh) continue;
      var mp = o.position;
      var r = Math.hypot(mp.x, mp.z);
      var hide = false;
      if (r > 3.78) hide = true;
      else if (mp.y < -0.02 && r < 0.4) hide = true;
      else if (mp.y > 10.62 && r < 4.2) hide = true;
      else if (Math.abs(mp.y - 0.012) < 0.008 && r > 3.3 && r < 3.9) hide = true;
      if (hide && o.visible) {
        o.visible = false;
        hidden++;
      }
    }
    if (doorGroup) {
      for (var d = 0; d < doorGroup.children.length; d++) {
        var c = doorGroup.children[d];
        if (!c) continue;
        if (c.isMesh && c.visible) { c.visible = false; hidden++; }
        if (c.isGroup && c.children) {
          for (var k = 0; k < c.children.length; k++) {
            var leaf = c.children[k];
            if (leaf && leaf.isMesh && leaf.visible && !(leaf.name && String(leaf.name).indexOf('glx_tardis_room') === 0)) {
              leaf.visible = false;
              hidden++;
            }
          }
        }
      }
    }
    return { hidden: hidden, doorGroup: doorGroup };
  }

  function upgradeInteriorScene(sc) {
    var THREE = T3();
    if (!THREE || !sc || !sc.children) return false;
    if (sc.userData && sc.userData.__tardisRoom361Done) return false;
    if (!sc.background || typeof sc.background.getHex !== 'function' || sc.background.getHex() !== 0x160d07) return false;
    try {
      var mats = getMaterials(THREE);
      var info = hideOldArchitecture(sc);
      var bags = buildRoom(THREE);
      var room = bagsToGroup(THREE, bags, mats, 'glx_tardis_room_4k_361');
      sc.add(room);
      var draws = room.userData.draws || 0;
      var leaves = 0;
      if (info.doorGroup) {
        for (var i = 0; i < info.doorGroup.children.length; i++) {
          var hg = info.doorGroup.children[i];
          if (hg && hg.isGroup && hg.userData && (hg.userData.side === 1 || hg.userData.side === -1)) {
            var leaf = buildDoorLeaf(THREE, mats, hg.userData.side);
            hg.add(leaf);
            draws += leaf.userData.draws || 0;
            leaves++;
          }
        }
      }
      if (!sc.userData) sc.userData = {};
      sc.userData.__tardisRoom361Done = 1;
      STATE.upgraded++;
      STATE.hiddenOld += info.hidden;
      STATE.drawCalls = draws;
      STATE.doorLeaves = leaves;
      return true;
    } catch (e) {
      ERR('upgradeScene', e);
      return false;
    }
  }

  function buildPreview(opts) {
    var THREE = T3();
    if (!THREE) return null;
    opts = opts || {};
    var mats = getMaterials(THREE);
    var root = new THREE.Group();
    root.name = 'glx_tardis_room_preview_361';
    var bags = buildRoom(THREE);
    root.add(bagsToGroup(THREE, bags, mats, 'glx_tardis_room_4k_361'));
    var open = opts.doorOpen || 0;
    for (var side = -1; side <= 1; side += 2) {
      var hinge = new THREE.Group();
      hinge.position.set(side * 0.98, 0, DOOR_Z - 0.02);
      hinge.rotation.y = side * open * 1.65;
      hinge.add(buildDoorLeaf(THREE, mats, side));
      root.add(hinge);
    }
    return root;
  }

  var _prevAdd = null;
  function installSceneHook() {
    var THREE = T3();
    if (!THREE || !THREE.Scene || !THREE.Scene.prototype) return false;
    if (STATE.hookInstalled) return true;
    _prevAdd = THREE.Scene.prototype.add;
    STATE.hookInstalled = 1;
    THREE.Scene.prototype.add = function glxTardisRoom361SceneAdd() {
      var res = _prevAdd.apply(this, arguments);
      try {
        if (!STATE.upgraded && this && this.isScene && this.background &&
            typeof this.background.getHex === 'function' && this.background.getHex() === 0x160d07 &&
            !(this.userData && this.userData.__tardisRoom361Done)) {
          var targetSc = this;
          if (!targetSc.__tardisRoom361Queued) {
            targetSc.__tardisRoom361Queued = 1;
            WIN.setTimeout(function () {
              if (!STATE.upgraded) upgradeInteriorScene(targetSc);
            }, 0);
          }
        }
      } catch (e) { ERR('sceneAdd', e); }
      return res;
    };
    return true;
  }

  API.upgradeScene = upgradeInteriorScene;
  API.upgradeAll = function () { return STATE.upgraded; };
  API.buildPreview = buildPreview;
  installSceneHook();
})(typeof window !== 'undefined' ? window : globalThis);
