
(function glxStations4k364(WIN) {
  'use strict';
  if (!WIN || WIN.__stations364Loaded) return;
  WIN.__stations364Loaded = 1;

  var S = {
    on: 1, err: null, tables: 0, chests: 0, furnaces: 0, held: 0, texCount: 0,
    chunkHooked: 0, syncHooked: 0, heldHooked: 0, tableCubeSkipped: 0, syncCalls: 0, chunkCalls: 0
  };
  function ERR(where, e) { if (!S.err) S.err = where + ': ' + String((e && e.message) || e).slice(0, 180); }
  function T3() { try { return (typeof THREE !== 'undefined' && THREE) || WIN.THREE || null; } catch (_) { return WIN.THREE || null; } }
  function G(name) { try { return eval('typeof ' + name + ' !== "undefined" ? ' + name + ' : undefined'); } catch (_) { return undefined; } }

  function isOff() {
    try { if (WIN.__noStations364) return true; } catch (_) {}
    try { var q = String((WIN.location && WIN.location.search) || ''); if (/[?&]noStations364(?:=1)?(?:&|$)/.test(q)) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nostations364') === '1') return true; } catch (_) {}
    return false;
  }

  /* ===================== PROCEDURAL TEXTURES (cached, shared) ===================== */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mkCanvas(w, h) { var c = WIN.document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function mkTex(T, canvas) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = T.RepeatWrapping; t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4; t.needsUpdate = true; S.texCount++;
    return t;
  }
  // Weathered oak: boards run horizontally, long wavy grain, pores, knots, cracks, plank seams.
  function oakField(g, x0, y0, w, h, R, base, dark, light, boards, bump) {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    var bh = h / boards;
    for (var b = 0; b < boards; b++) {
      var yb = y0 + b * bh, shade = 0.84 + R() * 0.3;
      if (bump) g.fillStyle = 'rgb(' + Math.round(140 * shade) + ',' + Math.round(140 * shade) + ',' + Math.round(140 * shade) + ')';
      else g.fillStyle = 'rgb(' + Math.round(128 * shade) + ',' + Math.round(88 * shade) + ',' + Math.round(50 * shade) + ')';
      g.fillRect(x0, yb, w, bh);
      // long grain lines
      for (var i = 0; i < 70; i++) {
        var gy = yb + R() * bh, amp = 1 + R() * 3.5, ph = R() * 6.28, fr = 0.004 + R() * 0.012;
        g.strokeStyle = R() < 0.62 ? dark : light;
        g.globalAlpha = 0.10 + R() * 0.28;
        g.lineWidth = 0.8 + R() * 2.2;
        g.beginPath();
        var sx = x0 + R() * w * 0.5, len = w * (0.3 + R() * 0.7);
        g.moveTo(sx, gy);
        for (var x = sx; x <= sx + len; x += 12) g.lineTo(x, gy + Math.sin(x * fr + ph) * amp);
        g.stroke();
      }
      g.globalAlpha = 1;
      // pores
      for (var p = 0; p < 900; p++) {
        g.fillStyle = R() < 0.6 ? dark : light;
        g.globalAlpha = 0.08 + R() * 0.2;
        g.fillRect(x0 + R() * w, yb + R() * bh, 1 + R() * 5, 1 + R() * 1.4);
      }
      g.globalAlpha = 1;
      // knots
      var kn = 1 + Math.floor(R() * 2);
      for (var k = 0; k < kn; k++) {
        var kx = x0 + R() * w, ky = yb + bh * (0.3 + R() * 0.4);
        for (var r = 16; r > 1; r -= 2.2) {
          g.strokeStyle = (r % 4 < 2) ? dark : light;
          g.globalAlpha = 0.35;
          g.lineWidth = 1.3;
          g.beginPath(); g.arc(kx, ky, r, 0, Math.PI * 2); g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = dark; g.beginPath(); g.arc(kx, ky, 2.5, 0, Math.PI * 2); g.fill();
      }
      // hairline cracks
      for (var c = 0; c < 3; c++) {
        var cx = x0 + R() * w, cy = yb + R() * bh;
        g.strokeStyle = dark; g.globalAlpha = 0.5; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(cx, cy);
        for (var s = 0; s < 5; s++) { cx += 10 + R() * 25; cy += (R() - 0.5) * 5; g.lineTo(cx, cy); }
        g.stroke(); g.globalAlpha = 1;
      }
      // plank seam with shadow + worn highlight lip
      g.fillStyle = dark; g.globalAlpha = 0.75; g.fillRect(x0, yb, w, Math.max(2, bh * 0.035));
      g.fillStyle = light; g.globalAlpha = 0.28; g.fillRect(x0, yb + Math.max(2, bh * 0.035), w, Math.max(1.5, bh * 0.02));
      g.globalAlpha = 1;
    }
  }
  function hammered(g, x0, y0, w, h, R, base, dark, light) {
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    for (var i = 0; i < 2600; i++) {
      var x = x0 + R() * w, y = y0 + R() * h, r = 4 + R() * 13;
      var grd = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      var lg = R() > 0.5;
      grd.addColorStop(0, lg ? light : dark);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = 0.10 + R() * 0.16;
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // pitting & scratches
    for (var p = 0; p < 3000; p++) {
      g.fillStyle = R() < 0.55 ? dark : light; g.globalAlpha = 0.08 + R() * 0.18;
      g.fillRect(x0 + R() * w, y0 + R() * h, 1 + R() * 2.5, 1 + R() * 2.5);
    }
    for (var s = 0; s < 120; s++) {
      var sx = x0 + R() * w, sy = y0 + R() * h, a = R() * 6.28, l = 8 + R() * 40;
      g.strokeStyle = R() < 0.5 ? light : dark; g.globalAlpha = 0.12 + R() * 0.15; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // Dressed + dry Scottish stone: irregular blocks, mortar joints, grain, moss patches.
  function stoneField(g, R, bump) {
    var N = 1024;
    g.fillStyle = bump ? '#3a3a3a' : '#2e2c28'; g.fillRect(0, 0, N, N);
    var y = 0, row = 0;
    while (y < N) {
      var rh = 96 + R() * 50, x = -R() * 80;
      while (x < N) {
        var bw = 120 + R() * 130;
        var m = 5;
        var sh = 0.78 + R() * 0.4;
        var base;
        if (bump) { var v = Math.round(150 * sh); base = 'rgb(' + v + ',' + v + ',' + v + ')'; }
        else {
          var warm = R();
          base = 'rgb(' + Math.round((112 + warm * 14) * sh) + ',' + Math.round((110 + warm * 8) * sh) + ',' + Math.round((100 + warm * 4) * sh) + ')';
        }
        g.fillStyle = base; g.fillRect(x + m, y + m, bw - m * 2, rh - m * 2);
        // chisel marks
        for (var c = 0; c < 46; c++) {
          var cx = x + m + R() * (bw - m * 2), cy = y + m + R() * (rh - m * 2), a = -0.6 + R() * 1.2;
          g.strokeStyle = R() < 0.5 ? (bump ? 'rgba(60,60,60,0.5)' : 'rgba(40,38,34,0.35)') : (bump ? 'rgba(230,230,230,0.45)' : 'rgba(200,196,184,0.22)');
          g.lineWidth = 1 + R() * 1.6;
          g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (6 + R() * 16), cy + Math.sin(a) * (6 + R() * 16)); g.stroke();
        }
        // speckled grain
        for (var p = 0; p < 380; p++) {
          g.fillStyle = R() < 0.5 ? 'rgba(30,28,26,0.22)' : 'rgba(220,216,204,0.16)';
          g.fillRect(x + m + R() * (bw - m * 2), y + m + R() * (rh - m * 2), 1 + R() * 3, 1 + R() * 3);
        }
        // edge wear highlight top-left, shadow bottom-right
        g.fillStyle = bump ? 'rgba(240,240,240,0.35)' : 'rgba(220,216,200,0.18)';
        g.fillRect(x + m, y + m, bw - m * 2, 3); g.fillRect(x + m, y + m, 3, rh - m * 2);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(x + m, y + rh - m - 3, bw - m * 2, 3); g.fillRect(x + bw - m - 3, y + m, 3, rh - m * 2);
        x += bw;
      }
      y += rh; row++;
    }
    if (!bump) {
      // moss in joints & lower patches
      for (var i = 0; i < 90; i++) {
        var mx = R() * N, my = R() * N, rr = 14 + R() * 50;
        for (var k = 0; k < 60; k++) {
          var a = R() * 6.28, d = R() * rr;
          g.fillStyle = R() < 0.5 ? 'rgba(62,84,36,' + (0.25 + R() * 0.35) + ')' : 'rgba(92,112,48,' + (0.2 + R() * 0.3) + ')';
          g.beginPath(); g.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.7, 2 + R() * 6, 0, Math.PI * 2); g.fill();
        }
      }
      // soot staining blotches
      for (var s = 0; s < 30; s++) {
        var sx = R() * N, sy = R() * N, sr = 30 + R() * 90;
        var grd = g.createRadialGradient(sx, sy, 2, sx, sy, sr);
        grd.addColorStop(0, 'rgba(10,8,6,0.28)'); grd.addColorStop(1, 'rgba(10,8,6,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      }
    }
  }
  function emberField(g) {
    var N = 512;
    g.fillStyle = '#1a0a04'; g.fillRect(0, 0, N, N);
    var R = mulberry32(3641);
    // charcoal lumps
    for (var i = 0; i < 260; i++) {
      var x = R() * N, y = R() * N, r = 10 + R() * 26;
      var hot = R();
      var grd = g.createRadialGradient(x, y, 1, x, y, r);
      if (hot < 0.35) { grd.addColorStop(0, '#fff1b0'); grd.addColorStop(0.35, '#ffb02a'); grd.addColorStop(0.75, '#c8320a'); grd.addColorStop(1, '#2a0c04'); }
      else if (hot < 0.75) { grd.addColorStop(0, '#ff9a22'); grd.addColorStop(0.5, '#a8280a'); grd.addColorStop(1, '#1c0804'); }
      else { grd.addColorStop(0, '#5a2412'); grd.addColorStop(0.7, '#241008'); grd.addColorStop(1, '#120604'); }
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // glowing cracks
    for (var c = 0; c < 70; c++) {
      var cx = R() * N, cy = R() * N;
      g.strokeStyle = R() < 0.5 ? 'rgba(255,210,90,0.8)' : 'rgba(255,120,30,0.7)'; g.lineWidth = 1 + R() * 2;
      g.beginPath(); g.moveTo(cx, cy);
      for (var s = 0; s < 4; s++) { cx += (R() - 0.5) * 30; cy += (R() - 0.5) * 30; g.lineTo(cx, cy); }
      g.stroke();
    }
  }

  function blitRaw(dctx, sd, sw, sh, dx, dy, dw, dh) {
    var dd = dctx.data, DW = dctx.w;
    for (var y = 0; y < dh; y++) {
      var sy = Math.min(sh - 1, Math.floor(y * sh / dh));
      for (var x = 0; x < dw; x++) {
        var sx = Math.min(sw - 1, Math.floor(x * sw / dw));
        var si = (sy * sw + sx) * 4, di = ((dy + y) * DW + dx + x) * 4;
        dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = 255;
      }
    }
  }
  // nearest-neighbour scaled pixel copy (works with plain 2d contexts)
  function blit(dst, srcCanvas, dx, dy, dw, dh) {
    var sw = srcCanvas.width, sh = srcCanvas.height;
    var sctx = srcCanvas.getContext('2d');
    var sd = sctx.getImageData ? sctx.getImageData(0, 0, sw, sh).data : sctx.data;
    var dctx = dst;
    if (!dctx.createImageData || !dctx.putImageData) { blitRaw(dctx, sd, sw, sh, dx, dy, dw, dh); return; }
    var img = dctx.createImageData(dw, dh), dd = img.data;
    for (var y = 0; y < dh; y++) {
      var sy = Math.min(sh - 1, Math.floor(y * sh / dh));
      for (var x = 0; x < dw; x++) {
        var sx = Math.min(sw - 1, Math.floor(x * sw / dw));
        var si = (sy * sw + sx) * 4, di = (y * dw + x) * 4;
        dd[di] = sd[si]; dd[di + 1] = sd[si + 1]; dd[di + 2] = sd[si + 2]; dd[di + 3] = 255;
      }
    }
    dctx.putImageData(img, dx, dy);
  }

  var TEX = null;
  function textures(T) {
    if (TEX) return TEX;
    TEX = {};
    var c = mkCanvas(1024, 1024);
    oakField(c.getContext('2d'), 0, 0, 1024, 1024, mulberry32(36401), '#7d5832', 'rgba(46,26,10,1)', 'rgba(196,156,100,1)', 6, false);
    TEX.oak = mkTex(T, c);
    var cb = mkCanvas(512, 512);
    oakField(cb.getContext('2d'), 0, 0, 512, 512, mulberry32(36402), '#8a8a8a', 'rgba(30,30,30,1)', 'rgba(225,225,225,1)', 6, true);
    TEX.oakBump = mkTex(T, cb);
    var cs = mkCanvas(1024, 1024);
    stoneField(cs.getContext('2d'), mulberry32(36403), false);
    TEX.stone = mkTex(T, cs);
    var csb = mkCanvas(512, 512);
    stoneField(csb.getContext('2d'), mulberry32(36404), true);
    TEX.stoneBump = mkTex(T, csb);
    // metal atlas 512: left hammered iron, right antique brass
    var cm = mkCanvas(512, 512), gm = cm.getContext('2d');
    hammered(gm, 0, 0, 256, 512, mulberry32(36405), '#55575b', 'rgba(16,16,18,1)', 'rgba(176,178,182,1)');
    hammered(gm, 256, 0, 256, 512, mulberry32(36406), '#a37c36', 'rgba(64,42,12,1)', 'rgba(240,208,124,1)');
    TEX.metal = mkTex(T, cm);
    var cmb = mkCanvas(512, 512), gmb = cmb.getContext('2d');
    hammered(gmb, 0, 0, 512, 512, mulberry32(36407), '#888888', 'rgba(30,30,30,1)', 'rgba(225,225,225,1)');
    TEX.metalBump = mkTex(T, cmb);
    // combined station atlases (1024): left half = organic (oak / stone), right half = hammered iron | antique brass
    function combined(kind, bump) {
      var cc = mkCanvas(1024, 1024), gg = cc.getContext('2d');
      gg.fillStyle = bump ? '#808080' : '#604020'; gg.fillRect(0, 0, 1024, 1024);
      // paint organic into left half by temporarily scaling the drawing via an offscreen canvas when available
      var off = mkCanvas(1024, 1024), og = off.getContext('2d');
      if (kind === 'oak') oakField(og, 0, 0, 1024, 1024, mulberry32(bump ? 36402 : 36401), bump ? '#8a8a8a' : '#7d5832', bump ? 'rgba(30,30,30,1)' : 'rgba(46,26,10,1)', bump ? 'rgba(225,225,225,1)' : 'rgba(196,156,100,1)', 6, bump);
      else stoneField(og, mulberry32(bump ? 36404 : 36403), bump);
      var met = mkCanvas(512, 512), mg = met.getContext('2d');
      if (bump) hammered(mg, 0, 0, 512, 512, mulberry32(36408), '#888888', 'rgba(30,30,30,1)', 'rgba(225,225,225,1)');
      else {
        hammered(mg, 0, 0, 256, 512, mulberry32(36405), '#55575b', 'rgba(16,16,18,1)', 'rgba(176,178,182,1)');
        hammered(mg, 256, 0, 256, 512, mulberry32(36406), '#a37c36', 'rgba(64,42,12,1)', 'rgba(240,208,124,1)');
      }
      blit(gg, off, 0, 0, 512, 1024);
      blit(gg, met, 512, 0, 512, 1024);
      return cc;
    }
    TEX.oakMetal = mkTex(T, combined('oak', false));
    TEX.oakMetalBump = mkTex(T, combined('oak', true));
    TEX.stoneMetal = mkTex(T, combined('stone', false));
    TEX.stoneMetalBump = mkTex(T, combined('stone', true));
    var ce = mkCanvas(512, 512);
    emberField(ce.getContext('2d'));
    TEX.ember = mkTex(T, ce);
    return TEX;
  }

  var MATS = null;
  function materials(T) {
    if (MATS) return MATS;
    var tx = textures(T);
    MATS = {
      bench: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.oakMetal, bumpMap: tx.oakMetalBump, bumpScale: 0.03, specular: 0x6a5a48, shininess: 26, vertexColors: true }),
      furnace: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.stoneMetal, bumpMap: tx.stoneMetalBump, bumpScale: 0.06, specular: 0x4a4844, shininess: 14, vertexColors: true }),
      chest: new T.MeshPhongMaterial({ color: 0xffffff, map: tx.oakMetal, bumpMap: tx.oakMetalBump, bumpScale: 0.03, specular: 0x8a7a60, shininess: 34, vertexColors: true }),
      ember: new T.MeshPhongMaterial({ color: 0x000000, emissive: 0xffb060, emissiveMap: tx.ember, emissiveIntensity: 1.0, specular: 0x000000, shininess: 1 })
    };
    MATS.bench.userData.__st364 = 1; MATS.furnace.userData.__st364 = 1; MATS.chest.userData.__st364 = 1;
    return MATS;
  }

  /* ===================== GEOMETRY HELPERS ===================== */
  // atlas: which map the station material uses; metal parts carry metal-atlas UVs + metal tint
  var SLOT = {
    oak:       { metal: 0, tint: [1, 1, 1] },
    oakDark:   { metal: 0, tint: [0.72, 0.68, 0.62] },
    oakLight:  { metal: 0, tint: [1.16, 1.1, 1.0] },
    oakEnd:    { metal: 0, tint: [0.86, 0.8, 0.72] },
    leather:   { metal: 0, tint: [0.62, 0.42, 0.28] },
    stone:     { metal: 0, tint: [1, 1, 1] },
    stoneDark: { metal: 0, tint: [0.74, 0.74, 0.72] },
    stoneMoss: { metal: 0, tint: [0.78, 0.9, 0.62] },
    stoneWarm: { metal: 0, tint: [1.06, 0.98, 0.88] },
    soot:      { metal: 0, tint: [0.34, 0.32, 0.3] },
    recess:    { metal: 0, tint: [0.16, 0.14, 0.13] },
    coal:      { metal: 0, tint: [0.2, 0.17, 0.15] },
    iron:      { metal: 1, u0: 0.02, u1: 0.48, tint: [1, 1, 1] },
    ironDark:  { metal: 1, u0: 0.02, u1: 0.48, tint: [0.62, 0.62, 0.64] },
    brass:     { metal: 1, u0: 0.52, u1: 0.98, tint: [1, 1, 1] },
    brassDim:  { metal: 1, u0: 0.52, u1: 0.98, tint: [0.78, 0.74, 0.66] },
    gold:      { metal: 1, u0: 0.52, u1: 0.98, tint: [1.25, 1.05, 0.55] },
    gemR:      { metal: 1, u0: 0.02, u1: 0.48, tint: [2.2, 0.25, 0.3] },
    gemG:      { metal: 1, u0: 0.02, u1: 0.48, tint: [0.3, 1.9, 0.6] },
    gemB:      { metal: 1, u0: 0.02, u1: 0.48, tint: [0.35, 0.6, 2.2] }
  };
  function Bags() { this.a = []; this.e = []; }
  var _m4, _q, _e, _p, _s;
  function xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    if (!_m4) { _m4 = new T.Matrix4(); _q = new T.Quaternion(); _e = new T.Euler(); _p = new T.Vector3(); _s = new T.Vector3(); }
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ');
    _q.setFromEuler(_e);
    _p.set(x || 0, y || 0, z || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    _m4.compose(_p, _q, _s);
    geo.applyMatrix4(_m4);
    return geo;
  }
  function put(T, bags, slot, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    geo = xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz);
    geo.__slot = slot;
    bags.a.push(geo);
    return geo;
  }
  function putE(T, bags, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    geo = xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz);
    bags.e.push(geo);
    return geo;
  }
  // chamfered box centred at origin
  function bevelBox(T, w, h, d, b) {
    b = Math.min(b == null ? 0.012 : b, w * 0.3, h * 0.3, d * 0.3);
    var hx = w / 2, hy = h / 2, hz = d / 2;
    var pos = [], uv = [];
    function face(pts, uvs) {
      for (var i = 1; i + 1 < pts.length; i++) {
        var tri = [0, i, i + 1];
        for (var k = 0; k < 3; k++) { var p = pts[tri[k]], q = uvs[tri[k]]; pos.push(p[0], p[1], p[2]); uv.push(q[0], q[1]); }
      }
    }
    function quad(a, c, d2, e2) { face([a, c, d2, e2], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    // main faces: +z -z +x -x +y -y ; octagon
    function oct(ax) {
      // ax: 'z+', 'z-', 'x+', 'x-', 'y+', 'y-'
      var pts = [];
      var A = [[hx - b, hy], [-(hx - b), hy], [-hx, hy - b], [-hx, -(hy - b)], [-(hx - b), -hy], [hx - b, -hy], [hx, -(hy - b)], [hx, hy - b]];
      var B = [[hz - b, hy], [-(hz - b), hy], [-hz, hy - b], [-hz, -(hy - b)], [-(hz - b), -hy], [hz - b, -hy], [hz, -(hy - b)], [hz, hy - b]];
      var C = [[hx - b, hz], [-(hx - b), hz], [-hx, hz - b], [-hx, -(hz - b)], [-(hx - b), -hz], [hx - b, -hz], [hx, -(hz - b)], [hx, hz - b]];
      var src = (ax[0] === 'z') ? A : (ax[0] === 'x') ? B : C;
      for (var i = 0; i < 8; i++) {
        var u = src[i][0], v = src[i][1], p;
        if (ax === 'z+') p = [u, v, hz];
        else if (ax === 'z-') p = [-u, v, -hz];
        else if (ax === 'x+') p = [hx, v, -u];
        else if (ax === 'x-') p = [-hx, v, u];
        else if (ax === 'y+') p = [u, hy, -v];
        else p = [u, -hy, v];
        pts.push(p);
      }
      // ensure outward winding: compute normal
      var nx = (pts[1][1] - pts[0][1]) * (pts[2][2] - pts[0][2]) - (pts[1][2] - pts[0][2]) * (pts[2][1] - pts[0][1]);
      var ny = (pts[1][2] - pts[0][2]) * (pts[2][0] - pts[0][0]) - (pts[1][0] - pts[0][0]) * (pts[2][2] - pts[0][2]);
      var nz = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
      var cx = 0, cy = 0, cz = 0;
      for (var j = 0; j < 8; j++) { cx += pts[j][0]; cy += pts[j][1]; cz += pts[j][2]; }
      if (nx * cx + ny * cy + nz * cz < 0) pts.reverse();
      var uvs = [];
      for (var k = 0; k < 8; k++) uvs.push([0.5 + pts[k][0] * 0.9, 0.5 + pts[k][1] * 0.9]);
      face(pts, uvs);
      return pts;
    }
    var F = {};
    ['z+', 'z-', 'x+', 'x-', 'y+', 'y-'].forEach(function (a) { F[a] = oct(a); });
    // edge chamfers & corners: connect faces by matching vertices that share two near-extreme coords
    function key(p) { return p.map(function (v) { return Math.round(v * 1e5); }).join(','); }
    var all = [];
    Object.keys(F).forEach(function (f) { F[f].forEach(function (p) { all.push(p); }); });
    // Build edges: an edge chamfer joins two faces; vertices of a face octagon edge that is a chamfer boundary.
    // Simpler robust approach: for each pair of adjacent main faces, find vertices on both that lie on the shared edge band.
    var facesList = [['z+', 'x+', 0, 2], ['z+', 'x-', 0, 2], ['z-', 'x+', 0, 2], ['z-', 'x-', 0, 2],
      ['z+', 'y+', 1, 2], ['z+', 'y-', 1, 2], ['z-', 'y+', 1, 2], ['z-', 'y-', 1, 2],
      ['x+', 'y+', 0, 1], ['x+', 'y-', 0, 1], ['x-', 'y+', 0, 1], ['x-', 'y-', 0, 1]];
    var ext = [hx, hy, hz];
    function onEdge(p, f) {
      var ax = f[0] === 'x' ? 0 : f[0] === 'y' ? 1 : 2;
      var sg = f[1] === '+' ? 1 : -1;
      return Math.abs(p[ax] - sg * ext[ax]) < 1e-6;
    }
    facesList.forEach(function (pr) {
      var f1 = pr[0], f2 = pr[1];
      var a = F[f1].filter(function (p) { return onEdge(p, f2); });
      var c = F[f2].filter(function (p) { return onEdge(p, f1); });
      if (a.length !== 2 || c.length !== 2) return;
      // order so quad doesn't cross: match nearest
      var d00 = dist(a[0], c[0]) + dist(a[1], c[1]), d01 = dist(a[0], c[1]) + dist(a[1], c[0]);
      var cc = d00 <= d01 ? [c[0], c[1]] : [c[1], c[0]];
      var pts = [a[0], a[1], cc[1], cc[0]];
      var nx = (pts[1][1] - pts[0][1]) * (pts[2][2] - pts[0][2]) - (pts[1][2] - pts[0][2]) * (pts[2][1] - pts[0][1]);
      var ny = (pts[1][2] - pts[0][2]) * (pts[2][0] - pts[0][0]) - (pts[1][0] - pts[0][0]) * (pts[2][2] - pts[0][2]);
      var nz = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
      var mx = 0, my = 0, mz = 0;
      pts.forEach(function (p) { mx += p[0]; my += p[1]; mz += p[2]; });
      if (nx * mx + ny * my + nz * mz < 0) pts.reverse();
      quad(pts[0], pts[1], pts[2], pts[3]);
    });
    // corners
    for (var sx = -1; sx <= 1; sx += 2) for (var sy = -1; sy <= 1; sy += 2) for (var sz = -1; sz <= 1; sz += 2) {
      var tri = [];
      all.forEach(function (p) {
        var ex = Math.abs(Math.abs(p[0]) - hx) < 1e-6, ey = Math.abs(Math.abs(p[1]) - hy) < 1e-6, ez = Math.abs(Math.abs(p[2]) - hz) < 1e-6;
        if (Math.sign(p[0]) !== sx || Math.sign(p[1]) !== sy || Math.sign(p[2]) !== sz) return;
        if ((ex ? 1 : 0) + (ey ? 1 : 0) + (ez ? 1 : 0) === 2) { var kk = key(p); if (!tri.some(function (q) { return key(q) === kk; })) tri.push(p); }
      });
      if (tri.length !== 3) continue;
      var nx = (tri[1][1] - tri[0][1]) * (tri[2][2] - tri[0][2]) - (tri[1][2] - tri[0][2]) * (tri[2][1] - tri[0][1]);
      var ny = (tri[1][2] - tri[0][2]) * (tri[2][0] - tri[0][0]) - (tri[1][0] - tri[0][0]) * (tri[2][2] - tri[0][2]);
      var nz = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[1][1] - tri[0][1]) * (tri[2][0] - tri[0][0]);
      if (nx * sx + ny * sy + nz * sz < 0) tri.reverse();
      face(tri, [[0, 0], [1, 0], [0.5, 1]]);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  function box(T, w, h, d, b) { return bevelBox(T, w, h, d, b); }

  function mergeGeos(T, list, metalAtlasAlways) {
    var clean = [], total = 0, i;
    for (i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g) continue;
      var ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes || !ng.attributes.position) continue;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      var cnt = ng.attributes.position.count;
      if (!ng.attributes.uv) ng.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(cnt * 2), 2));
      var sl = SLOT[g.__slot || ng.__slot] || SLOT.oak;
      var uv = ng.attributes.uv;
      for (var u = 0; u < cnt; u++) {
        var uu = uv.getX(u), vv = uv.getY(u);
        uu = uu - Math.floor(uu); vv = vv - Math.floor(vv);
        if (sl.metal) uv.setXY(u, 0.5 + sl.u0 * 0.5 + uu * (sl.u1 - sl.u0) * 0.5, vv);
        else uv.setXY(u, 0.005 + uu * 0.49, vv);
      }
      var col = new Float32Array(cnt * 3);
      for (var ci = 0; ci < cnt; ci++) { col[ci * 3] = sl.tint[0]; col[ci * 3 + 1] = sl.tint[1]; col[ci * 3 + 2] = sl.tint[2]; }
      ng.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      total += cnt;
      clean.push(ng);
    }
    if (!clean.length) return null;
    var pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uvs = new Float32Array(total * 2), cols = new Float32Array(total * 3), off = 0;
    for (i = 0; i < clean.length; i++) {
      var c = clean[i];
      pos.set(c.attributes.position.array, off * 3);
      nrm.set(c.attributes.normal.array, off * 3);
      uvs.set(c.attributes.uv.array, off * 2);
      cols.set(c.attributes.color.array, off * 3);
      off += c.attributes.position.count;
    }
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    out.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
  }
  function meshFrom(T, geo, mat, name) {
    if (!geo) return null;
    var m = new T.Mesh(geo, mat);
    m.name = name;
    m.userData.__st364 = 1;
    m.castShadow = false; m.receiveShadow = false;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
  function rivet(T, bags, x, y, z, r, axis, slot) {
    var g = new T.SphereGeometry(r, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    var rx = 0, ry = 0, rz = 0;
    if (axis === 'z+') rx = Math.PI / 2; else if (axis === 'z-') rx = -Math.PI / 2;
    else if (axis === 'x+') rz = -Math.PI / 2; else if (axis === 'x-') rz = Math.PI / 2;
    else if (axis === 'y-') rx = Math.PI;
    put(T, bags, slot || 'iron', g, x, y, z, rx, ry, rz);
  }

  /* ===================== 1. OAK CRAFTING BENCH ===================== */
  var BENCH = null;
  function benchGeo(T) {
    if (BENCH) return BENCH;
    var B = new Bags();
    var R = mulberry32(36411);
    // legs (mortise-and-tenon square oak posts) with chamfered feet
    var lx = 0.37, lz = 0.35;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      put(T, B, 'oak', box(T, 0.11, 0.83, 0.11, 0.012), s[0] * lx, 0.415, s[1] * lz);
      put(T, B, 'oakDark', box(T, 0.125, 0.05, 0.125, 0.01), s[0] * lx, 0.025, s[1] * lz);
      // exposed tenon pegs on outer faces
      put(T, B, 'oakEnd', new T.CylinderGeometry(0.014, 0.014, 0.012, 8), s[0] * (lx + 0.056), 0.66, s[1] * lz, 0, 0, Math.PI / 2);
      put(T, B, 'oakEnd', new T.CylinderGeometry(0.014, 0.014, 0.012, 8), s[0] * lx, 0.30, s[1] * (lz + 0.056), Math.PI / 2, 0, 0);
    });
    // lower stretchers
    put(T, B, 'oakDark', box(T, 0.07, 0.08, 0.70, 0.01), -lx, 0.25, 0);
    put(T, B, 'oakDark', box(T, 0.07, 0.08, 0.70, 0.01), lx, 0.25, 0);
    put(T, B, 'oakDark', box(T, 0.74, 0.08, 0.07, 0.01), 0, 0.25, -lz);
    put(T, B, 'oakDark', box(T, 0.74, 0.08, 0.07, 0.01), 0, 0.25, lz);
    // lower shelf boards
    for (var i = 0; i < 3; i++) put(T, B, i === 1 ? 'oakLight' : 'oak', box(T, 0.72, 0.03, 0.215, 0.006), 0, 0.305, -0.225 + i * 0.225);
    // aprons under the top
    put(T, B, 'oak', box(T, 0.80, 0.10, 0.035, 0.008), 0, 0.765, 0.365);
    put(T, B, 'oak', box(T, 0.80, 0.10, 0.035, 0.008), 0, 0.765, -0.365);
    put(T, B, 'oak', box(T, 0.035, 0.10, 0.72, 0.008), 0.385, 0.765, 0);
    put(T, B, 'oak', box(T, 0.035, 0.10, 0.72, 0.008), -0.385, 0.765, 0);
    // thick top slab of 4 planks with seams
    for (var p = 0; p < 4; p++) {
      var zz = -0.36 + p * 0.24;
      put(T, B, p % 2 ? 'oakLight' : 'oak', box(T, 0.98, 0.11, 0.236, 0.014), 0, 0.875, zz);
    }
    // carved measuring grid lines on the top (thin dark inlays)
    for (var gx = -3; gx <= 3; gx++) put(T, B, 'oakDark', new T.BoxGeometry(0.006, 0.004, 0.86), gx * 0.12, 0.9305, 0.0);
    for (var gz = -3; gz <= 3; gz++) put(T, B, 'oakDark', new T.BoxGeometry(0.86, 0.004, 0.006), 0, 0.9305, gz * 0.12);
    // iron corner brackets on top corners (L straps) + rivets
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      var cx = s[0] * 0.49, cz = s[1] * 0.48;
      put(T, B, 'iron', box(T, 0.20, 0.012, 0.05, 0.003), s[0] * 0.385, 0.933, s[1] * 0.452);
      put(T, B, 'iron', box(T, 0.05, 0.012, 0.20, 0.003), s[0] * 0.462, 0.933, s[1] * 0.375);
      // down the side faces
      put(T, B, 'iron', box(T, 0.20, 0.07, 0.012, 0.003), s[0] * 0.385, 0.895, s[1] * 0.4825);
      put(T, B, 'iron', box(T, 0.012, 0.07, 0.20, 0.003), s[0] * 0.4925, 0.895, s[1] * 0.375);
      rivet(T, B, s[0] * 0.33, 0.939, s[1] * 0.452, 0.012, 'y+');
      rivet(T, B, s[0] * 0.462, 0.939, s[1] * 0.32, 0.012, 'y+');
      rivet(T, B, s[0] * 0.44, 0.939, s[1] * 0.452, 0.013, 'y+', 'ironDark');
    });
    // ---- tools on top ----
    // forged iron hammer: ash handle + iron head
    put(T, B, 'oakLight', new T.CylinderGeometry(0.014, 0.017, 0.34, 8), -0.16, 0.948, 0.20, 0, 0.35, Math.PI / 2);
    put(T, B, 'iron', box(T, 0.05, 0.05, 0.15, 0.008), 0.005, 0.956, 0.135, 0, 0.35, 0);
    put(T, B, 'ironDark', box(T, 0.056, 0.056, 0.02, 0.004), -0.02, 0.956, 0.205, 0, 0.35, 0);
    // iron tongs (two crossed arms)
    put(T, B, 'iron', box(T, 0.018, 0.014, 0.30, 0.004), 0.25, 0.940, -0.10, 0, 0.25, 0);
    put(T, B, 'iron', box(T, 0.018, 0.014, 0.30, 0.004), 0.27, 0.940, -0.10, 0, -0.12, 0);
    put(T, B, 'ironDark', new T.CylinderGeometry(0.012, 0.012, 0.02, 8), 0.262, 0.948, -0.04);
    put(T, B, 'iron', box(T, 0.03, 0.014, 0.05, 0.004), 0.215, 0.940, 0.045, 0, 0.25, 0);
    put(T, B, 'iron', box(T, 0.03, 0.014, 0.05, 0.004), 0.30, 0.940, 0.04, 0, -0.12, 0);
    // chisel: wooden handle + iron blade
    put(T, B, 'oakEnd', new T.CylinderGeometry(0.016, 0.02, 0.11, 8), -0.30, 0.948, -0.22, Math.PI / 2, 0, 0.9);
    put(T, B, 'brass', new T.CylinderGeometry(0.019, 0.019, 0.014, 8), -0.262, 0.948, -0.25, Math.PI / 2, 0, 0.9);
    put(T, B, 'iron', box(T, 0.026, 0.008, 0.12, 0.002), -0.20, 0.938, -0.30, 0, 0.9, 0);
    // coiled leather strap
    put(T, B, 'leather', new T.TorusGeometry(0.055, 0.011, 6, 18), -0.12, 0.943, -0.26, Math.PI / 2, 0, 0);
    put(T, B, 'leather', new T.TorusGeometry(0.04, 0.010, 6, 16), -0.115, 0.958, -0.262, Math.PI / 2, 0, 0);
    put(T, B, 'leather', box(T, 0.022, 0.008, 0.10, 0.002), -0.05, 0.938, -0.31, 0, 0.5, 0);
    // small wooden mallet near back
    put(T, B, 'oakLight', new T.CylinderGeometry(0.011, 0.013, 0.22, 8), 0.12, 0.944, -0.36, 0, 1.2, Math.PI / 2);
    put(T, B, 'oakDark', new T.CylinderGeometry(0.035, 0.035, 0.09, 10), 0.20, 0.966, -0.33, 0, 1.2, Math.PI / 2);
    // ---- side rack on +x with hanging hand saw ----
    put(T, B, 'oakDark', box(T, 0.03, 0.035, 0.62, 0.006), 0.455, 0.70, 0);
    put(T, B, 'iron', new T.CylinderGeometry(0.007, 0.007, 0.05, 6), 0.478, 0.70, -0.18, 0, 0, Math.PI / 2);
    put(T, B, 'iron', new T.CylinderGeometry(0.007, 0.007, 0.05, 6), 0.478, 0.70, 0.18, 0, 0, Math.PI / 2);
    // saw blade hanging (flat in z-y plane), teeth along bottom
    put(T, B, 'iron', box(T, 0.006, 0.11, 0.46, 0.002), 0.482, 0.60, 0.0);
    for (var t = 0; t < 16; t++) put(T, B, 'ironDark', new T.ConeGeometry(0.008, 0.018, 3), 0.482, 0.538, -0.215 + t * 0.0287, Math.PI, 0, 0);
    put(T, B, 'oakEnd', box(T, 0.022, 0.10, 0.07, 0.008), 0.482, 0.62, 0.265);
    BENCH = mergeGeos(T, B.a);
    return BENCH;
  }
  function buildBench(T) {
    var g = new T.Group(); g.name = 'glx_stations364_bench';
    g.add(meshFrom(T, benchGeo(T), materials(T).bench, 'glx_stations364_bench_mesh'));
    g.userData.__st364 = 1;
    return g;
  }

  /* ===================== 2. DRY-STONE HIGHLAND FURNACE ===================== */
  var FURN = null, EMBER = null;
  function stoneBlock(T, B, slot, w, h, d, x, y, z, ry) { put(T, B, slot, box(T, w, h, d, Math.min(w, h, d) * 0.12), x, y, z, 0, ry || 0, 0); }
  function furnaceGeos(T) {
    if (FURN) return;
    var B = new Bags();
    var R = mulberry32(36421);
    function slotFor(mossy) { var r = R(); return mossy && r < 0.4 ? 'stoneMoss' : r < 0.3 ? 'stoneDark' : r < 0.6 ? 'stoneWarm' : 'stone'; }
    var hw = 0.47, fz = hw - 0.075; // front wall centre z
    // plinth
    put(T, B, 'stoneDark', box(T, 0.99, 0.07, 0.99, 0.015), 0, 0.035, 0);
    // inner dark core (recess behind masonry, hides gaps)
    put(T, B, 'recess', new T.BoxGeometry(0.80, 0.72, 0.80), 0, 0.43, 0);
    var rows = [[0.07, 0.25], [0.25, 0.43], [0.43, 0.61], [0.61, 0.79]];
    var openW = 0.20, spring = 0.40, archR = 0.20;
    rows.forEach(function (rw, ri) {
      var y0 = rw[0], y1 = rw[1], yc = (y0 + y1) / 2, h = y1 - y0;
      var ins = ri * 0.008, w2 = hw - ins;
      var stag = (ri % 2) ? 0.5 : 0;
      // back
      for (var i = 0; i < 4; i++) {
        var w = w2 * 2 / 4;
        stoneBlock(T, B, slotFor(ri === 0), w - 0.014, h - 0.014, 0.15, -w2 + w * (i + 0.5), yc, -w2 + 0.075);
      }
      // sides with staggered joints
      [-1, 1].forEach(function (s) {
        var zs = -w2 + 0.15, ze = w2 - 0.15, len = ze - zs;
        var cuts = stag ? [0, 0.22, 0.62, 1] : [0, 0.4, 0.78, 1];
        for (var j = 0; j + 1 < cuts.length; j++) {
          var a0 = zs + len * cuts[j], a1 = zs + len * cuts[j + 1];
          stoneBlock(T, B, slotFor(ri === 0), 0.15, h - 0.014, a1 - a0 - 0.014, s * (w2 - 0.075), yc, (a0 + a1) / 2);
        }
      });
      // front
      if (ri === 0 || ri === 1) {
        [-1, 1].forEach(function (s) {
          var span = w2 - openW;
          var cuts = (ri === 1) ? [0, 0.55, 1] : [0, 0.45, 1];
          for (var j = 0; j + 1 < cuts.length; j++) {
            var a0 = openW + span * cuts[j], a1 = openW + span * cuts[j + 1];
            stoneBlock(T, B, slotFor(ri === 0), a1 - a0 - 0.014, h - 0.014, 0.15, s * (a0 + a1) / 2, yc, w2 - 0.075);
          }
        });
      } else if (ri === 2) {
        // spandrels beside the arch
        [-1, 1].forEach(function (s) {
          stoneBlock(T, B, slotFor(false), w2 - archR - 0.13, h - 0.014, 0.15, s * (archR + 0.13 + (w2 - archR - 0.13) / 2), yc, w2 - 0.075);
        });
      } else {
        var n = 4, w = w2 * 2 / n;
        for (var k = 0; k < n; k++) stoneBlock(T, B, (k === 1 || k === 2) ? 'soot' : slotFor(false), w - 0.014, h - 0.014, 0.15, -w2 + w * (k + 0.5), yc, w2 - 0.075);
      }
    });
    // hearth sill
    stoneBlock(T, B, 'stoneDark', openW * 2 + 0.08, 0.06, 0.20, 0, 0.10, hw - 0.07);
    // arch voussoirs (front face), springing at y=spring
    var nv = 9;
    for (var v = 0; v < nv; v++) {
      var am = Math.PI * ((v + 0.5) / nv);
      var key = v === Math.floor(nv / 2);
      var rin = archR + 0.004, rout = archR + (key ? 0.15 : 0.125);
      var vw = Math.PI * (rin + rout) / 2 / nv - 0.008;
      var rc = (rin + rout) / 2;
      put(T, B, key ? 'stoneWarm' : (v % 2 ? 'stone' : 'stoneDark'), box(T, vw, rout - rin, 0.16, 0.01), Math.cos(am) * rc, spring + Math.sin(am) * rc, hw - 0.078, 0, 0, am - Math.PI / 2);
    }
    // firebox interior
    put(T, B, 'recess', new T.BoxGeometry(openW * 2, 0.46, 0.02), 0, 0.35, 0.02);
    put(T, B, 'soot', new T.BoxGeometry(0.02, 0.46, hw - 0.02), -openW - 0.005, 0.35, (hw + 0.02) / 2);
    put(T, B, 'soot', new T.BoxGeometry(0.02, 0.46, hw - 0.02), openW + 0.005, 0.35, (hw + 0.02) / 2);
    put(T, B, 'coal', new T.BoxGeometry(openW * 2, 0.025, hw - 0.02), 0, 0.135, (hw + 0.02) / 2);
    // wrought-iron grate bars across the firebox mouth
    for (var gb = 0; gb < 5; gb++) {
      var gx = -0.144 + gb * 0.072;
      var topY = spring + Math.sqrt(Math.max(0, archR * archR - gx * gx)) - 0.005;
      put(T, B, 'ironDark', box(T, 0.016, topY - 0.13, 0.016, 0.004), gx, (topY + 0.13) / 2, hw - 0.004);
    }
    put(T, B, 'iron', box(T, 0.40, 0.02, 0.022, 0.005), 0, 0.19, hw + 0.002);
    put(T, B, 'iron', box(T, 0.42, 0.02, 0.022, 0.005), 0, 0.35, hw + 0.002);
    // iron strap bands around body
    [0.30, 0.66].forEach(function (yy) {
      var e = hw - 0.004;
      put(T, B, 'iron', box(T, e * 2 + 0.03, 0.032, 0.012, 0.003), 0, yy, e + 0.004);
      put(T, B, 'iron', box(T, e * 2 + 0.03, 0.032, 0.012, 0.003), 0, yy, -e - 0.004);
      put(T, B, 'iron', box(T, 0.012, 0.032, e * 2 + 0.03, 0.003), e + 0.004, yy, 0);
      put(T, B, 'iron', box(T, 0.012, 0.032, e * 2 + 0.03, 0.003), -e - 0.004, yy, 0);
      rivet(T, B, -0.33, yy, e + 0.011, 0.010, 'z+');
      rivet(T, B, 0.33, yy, e + 0.011, 0.010, 'z+');
    });
    // top slab
    put(T, B, 'stoneDark', box(T, 0.92, 0.055, 0.92, 0.014), 0, 0.817, 0);
    // chimney flue stack (slightly back), built of dressed stones with a dark flue opening
    var cz = -0.07;
    [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13], [0, -0.13], [0, 0.13], [-0.13, 0], [0.13, 0]].forEach(function (q, i) {
      stoneBlock(T, B, i % 3 === 0 ? 'stoneDark' : slotFor(false), 0.125, 0.10, 0.125, q[0], 0.895, cz + q[1]);
    });
    put(T, B, 'recess', new T.BoxGeometry(0.13, 0.012, 0.13), 0, 0.946, cz);
    // heavy iron flue collar
    put(T, B, 'iron', box(T, 0.41, 0.03, 0.41, 0.006), 0, 0.862, cz);
    rivet(T, B, 0, 0.862, cz + 0.208, 0.010, 'z+');
    // stepped chimney cap
    put(T, B, 'stoneWarm', box(T, 0.47, 0.035, 0.47, 0.01), 0, 0.962, cz);
    put(T, B, 'stone', box(T, 0.40, 0.022, 0.40, 0.008), 0, 0.988, cz);
    FURN = mergeGeos(T, B.a);
    // emissive ember bed + coals (lit only)
    var E = new Bags();
    putE(T, E, new T.BoxGeometry(openW * 2 - 0.02, 0.012, 0.36), 0, 0.152, 0.24);
    var R2 = mulberry32(99);
    for (var e = 0; e < 16; e++) {
      var ex = (R2() - 0.5) * 0.32, ez = 0.08 + R2() * 0.32;
      putE(T, E, new T.DodecahedronGeometry(0.025 + R2() * 0.02, 0), ex, 0.172, ez, R2() * 3, R2() * 3, 0);
    }
    EMBER = mergeGeos(T, E.e);
  }
  function buildFurnaceModel(T, lit) {
    furnaceGeos(T);
    var g = new T.Group(); g.name = 'glx_stations364_furnace';
    g.add(meshFrom(T, FURN, materials(T).furnace, 'glx_stations364_furnace_mesh'));
    var em = meshFrom(T, EMBER, materials(T).ember, 'glx_stations364_embers');
    if (!lit) em.visible = false;
    g.add(em);
    g.userData.__st364 = 1;
    return g;
  }

  /* ===================== 3. IRON-BOUND OAK TREASURE CHEST ===================== */
  var CHEST_BODY = null, CHEST_LID = null;
  var LID_H = 0.62; // hinge height (matches original lid pivot y)
  function chestGeos(T) {
    if (CHEST_BODY) return;
    var B = new Bags(), L = new Bags();
    var hw = 0.44;
    // ---- body ----
    put(T, B, 'oakDark', box(T, 0.90, 0.05, 0.90, 0.012), 0, 0.025, 0);
    for (var p = 0; p < 3; p++) {
      var y0 = 0.05 + p * 0.185;
      var slot = p === 1 ? 'oakLight' : 'oak';
      put(T, B, slot, box(T, 0.875, 0.18, 0.03, 0.008), 0, y0 + 0.09, hw - 0.015);
      put(T, B, slot, box(T, 0.875, 0.18, 0.03, 0.008), 0, y0 + 0.09, -hw + 0.015);
      put(T, B, p === 1 ? 'oak' : 'oakLight', box(T, 0.03, 0.18, 0.82, 0.008), hw - 0.015, y0 + 0.09, 0);
      put(T, B, p === 1 ? 'oak' : 'oakLight', box(T, 0.03, 0.18, 0.82, 0.008), -hw + 0.015, y0 + 0.09, 0);
    }
    // interior lining
    put(T, B, 'oakEnd', new T.BoxGeometry(0.81, 0.02, 0.81), 0, 0.07, 0);
    // corner posts
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      put(T, B, 'oakDark', box(T, 0.07, 0.57, 0.07, 0.01), s[0] * (hw - 0.02), 0.31, s[1] * (hw - 0.02));
    });
    // treasure inside: coin piles + gems
    var R = mulberry32(36431);
    [[-0.18, -0.1, 5], [0.12, -0.16, 4], [0.2, 0.12, 6], [-0.1, 0.16, 4]].forEach(function (c) {
      for (var i = 0; i < c[2]; i++) put(T, B, 'gold', new T.CylinderGeometry(0.035, 0.035, 0.009, 10), c[0] + (R() - 0.5) * 0.02, 0.085 + i * 0.0095, c[1] + (R() - 0.5) * 0.02);
    });
    for (var q = 0; q < 10; q++) put(T, B, 'gold', new T.CylinderGeometry(0.032, 0.032, 0.008, 10), (R() - 0.5) * 0.6, 0.085, (R() - 0.5) * 0.6, (R() - 0.5) * 0.6, R() * 3, (R() - 0.5) * 0.6);
    put(T, B, 'gemR', new T.OctahedronGeometry(0.035, 0), -0.02, 0.11, 0.02, 0.3, 0.4, 0);
    put(T, B, 'gemG', new T.OctahedronGeometry(0.03, 0), 0.05, 0.105, -0.04, 0.2, 1.1, 0.2);
    put(T, B, 'gemB', new T.OctahedronGeometry(0.032, 0), -0.26, 0.11, 0.05, 0.5, 0.2, 0.3);
    // 3 iron bands wrapping body front/back/sides + corner straps
    [-0.27, 0.27].forEach(function (bx) {
      put(T, B, 'iron', box(T, 0.07, 0.57, 0.014, 0.003), bx, 0.31, hw + 0.006);
      put(T, B, 'iron', box(T, 0.07, 0.57, 0.014, 0.003), bx, 0.31, -hw - 0.006);
      rivet(T, B, bx, 0.10, hw + 0.014, 0.013, 'z+');
      rivet(T, B, bx, 0.52, hw + 0.014, 0.013, 'z+');
      rivet(T, B, bx, 0.10, -hw - 0.014, 0.013, 'z-');
      rivet(T, B, bx, 0.52, -hw - 0.014, 0.013, 'z-');
    });
    // side bands
    [-0.27, 0.27].forEach(function (bz) {
      put(T, B, 'iron', box(T, 0.014, 0.57, 0.07, 0.003), hw + 0.006, 0.31, bz);
      put(T, B, 'iron', box(T, 0.014, 0.57, 0.07, 0.003), -hw - 0.006, 0.31, bz);
      rivet(T, B, hw + 0.014, 0.3, bz, 0.013, 'x+');
      rivet(T, B, -hw - 0.014, 0.3, bz, 0.013, 'x-');
    });
    // horizontal iron band around middle
    put(T, B, 'ironDark', box(T, 0.89, 0.035, 0.012, 0.003), 0, 0.12, hw + 0.004);
    put(T, B, 'ironDark', box(T, 0.89, 0.035, 0.012, 0.003), 0, 0.12, -hw - 0.004);
    put(T, B, 'ironDark', box(T, 0.012, 0.035, 0.89, 0.003), hw + 0.004, 0.12, 0);
    put(T, B, 'ironDark', box(T, 0.012, 0.035, 0.89, 0.003), -hw - 0.004, 0.12, 0);
    // lower lock plate (brass) + keyhole
    put(T, B, 'brass', box(T, 0.13, 0.12, 0.014, 0.004), 0, 0.53, hw + 0.008);
    put(T, B, 'ironDark', new T.CylinderGeometry(0.014, 0.014, 0.006, 10), 0, 0.535, hw + 0.017, Math.PI / 2, 0, 0);
    put(T, B, 'ironDark', new T.BoxGeometry(0.01, 0.03, 0.006), 0, 0.515, hw + 0.017);
    rivet(T, B, -0.048, 0.575, hw + 0.016, 0.008, 'z+', 'brassDim');
    rivet(T, B, 0.048, 0.575, hw + 0.016, 0.008, 'z+', 'brassDim');
    // side carrying rings
    [-1, 1].forEach(function (s) {
      put(T, B, 'iron', new T.TorusGeometry(0.055, 0.011, 6, 16), s * (hw + 0.012), 0.40, 0, 0, Math.PI / 2, 0);
      put(T, B, 'ironDark', box(T, 0.016, 0.05, 0.08, 0.004), s * (hw + 0.008), 0.455, 0);
    });
    CHEST_BODY = mergeGeos(T, B.a);

    // ---- lid, built in lid-pivot local space: hinge at z=0 (back), lid extends to z=+0.875 ----
    var hz0 = hw; // 0.44 ; pivot is at world z=-0.4375, so local z = world z + 0.4375
    var zc = 0.4375;
    // lid skirt planks
    put(T, L, 'oak', box(T, 0.875, 0.10, 0.875, 0.01), 0, 0.05, zc);
    // domed top: 5 curved staves approximated by stepped/rotated planks across x
    var segs = 7;
    for (var sgi = 0; sgi < segs; sgi++) {
      var t0 = sgi / segs, t1 = (sgi + 1) / segs;
      var a0 = Math.PI * t0, a1 = Math.PI * t1, am = (a0 + a1) / 2;
      var rad = 0.4375, domeH = 0.17;
      // ellipse: z = zc + rad*cos(a)? use angle from back to front
      var zz = zc - Math.cos(am) * rad;
      var yy = 0.10 + Math.sin(am) * domeH;
      var seg = (Math.PI * rad) / segs * 1.02;
      put(T, L, sgi % 2 ? 'oakLight' : 'oak', box(T, 0.875, 0.035, seg, 0.008), 0, yy, zz, -(am - Math.PI / 2), 0, 0);
    }
    // lid end caps (sides) closing dome: half-ellipse plates
    [-1, 1].forEach(function (s) {
      var shape = new T.Shape();
      shape.moveTo(-0.4375, 0.10);
      for (var i = 0; i <= 12; i++) { var a = Math.PI * i / 12; shape.lineTo(-Math.cos(a) * 0.4375, 0.10 + Math.sin(a) * 0.17); }
      shape.lineTo(0.4375, 0.10);
      var eg = new T.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false });
      // shape is in XY (x=z local), extrude along z -> rotate so extrusion axis is x
      put(T, L, 'oakEnd', eg, s * (0.4375 - 0.0) - (s > 0 ? 0.03 : 0), 0, zc, 0, Math.PI / 2, 0);
    });
    // underside lining
    put(T, L, 'oakEnd', new T.BoxGeometry(0.80, 0.012, 0.80), 0, 0.006, zc);
    // iron bands over dome at x=+-0.27, following the dome
    [-0.27, 0.27].forEach(function (bx) {
      for (var sgi = 0; sgi < segs; sgi++) {
        var am = Math.PI * (sgi + 0.5) / segs;
        var zz = zc - Math.cos(am) * 0.452;
        var yy = 0.10 + Math.sin(am) * 0.185;
        var seg = (Math.PI * 0.45) / segs * 1.04;
        put(T, L, 'iron', box(T, 0.07, 0.014, seg, 0.003), bx, yy, zz, -(am - Math.PI / 2), 0, 0);
      }
      // band down the front skirt and back skirt
      put(T, L, 'iron', box(T, 0.07, 0.11, 0.014, 0.003), bx, 0.05, 0.875 + 0.006);
      put(T, L, 'iron', box(T, 0.07, 0.11, 0.014, 0.003), bx, 0.05, -0.006);
      rivet(T, L, bx, 0.05, 0.875 + 0.014, 0.012, 'z+');
      rivet(T, L, bx, 0.29, zc, 0.012, 'y+');
    });
    // hinge straps at back
    [-0.27, 0.27].forEach(function (bx) {
      put(T, L, 'ironDark', new T.CylinderGeometry(0.018, 0.018, 0.10, 8), bx, 0.0, 0.0, 0, 0, Math.PI / 2);
    });
    // hasp: iron strap hanging over front with brass tip
    put(T, L, 'iron', box(T, 0.09, 0.014, 0.16, 0.003), 0, 0.118, 0.80);
    put(T, L, 'iron', box(T, 0.09, 0.15, 0.014, 0.003), 0, 0.035, 0.875 + 0.008);
    put(T, L, 'brass', box(T, 0.05, 0.04, 0.012, 0.003), 0, -0.02, 0.875 + 0.012);
    rivet(T, L, 0, 0.126, 0.75, 0.011, 'y+');
    CHEST_LID = mergeGeos(T, L.a);
  }
  function buildChestModel(T, open) {
    chestGeos(T);
    var M = materials(T);
    var g = new T.Group(); g.name = 'glx_stations364_chest';
    g.add(meshFrom(T, CHEST_BODY, M.chest, 'glx_stations364_chest_body'));
    var lid = new T.Group(); lid.position.set(0, LID_H, -0.4375);
    lid.add(meshFrom(T, CHEST_LID, M.chest, 'glx_stations364_chest_lid'));
    if (open) lid.rotation.x = -0.42;
    g.add(lid);
    g.userData.__st364 = 1;
    return g;
  }

  /* ===================== LIVE HOOKS ===================== */
  var ID = { TABLE: 13, FURNACE: 14, CHEST: 64 };
  function ids() {
    try { var TT = G('T'); if (TT) { if (TT.TABLE != null) ID.TABLE = TT.TABLE; if (TT.FURNACE != null) ID.FURNACE = TT.FURNACE; if (TT.CHEST != null) ID.CHEST = TT.CHEST; } } catch (_) {}
  }
  var tableGroups = new Map();
  var hidden = []; // {o, prop, prev}
  function hideMesh(o) {
    if (!o || o.userData && o.userData.__st364) return;
    if (o.userData && o.userData.__st364Hidden) return;
    hidden.push({ o: o, prev: o.visible });
    o.userData.__st364Hidden = 1;
    o.visible = false;
  }
  function sceneOf() { try { return G('scene') || WIN.scene; } catch (_) { return WIN.scene; } }

  function syncTables() {
    var T = T3(), scene = sceneOf();
    var lists = G('chunkLists');
    if (!T || !scene || !lists || typeof lists.forEach !== 'function') return;
    var want = new Map();
    lists.forEach(function (L) {
      var a = L && L[ID.TABLE];
      if (!a) return;
      for (var i = 0; i < a.length; i += 3) want.set(a[i] + "," + a[i + 1] + "," + a[i + 2], 1);
    });
    tableGroups.forEach(function (g, k) { if (!want.has(k)) { if (g.parent) g.parent.remove(g); tableGroups.delete(k); } });
    want.forEach(function (_, k) {
      if (tableGroups.has(k)) { var gg = tableGroups.get(k); if (!gg.parent) scene.add(gg); return; }
      var p = k.split(',');
      var g = buildBench(T);
      g.position.set(+p[0] + 0.5, +p[1], +p[2] + 0.5);
      g.matrixAutoUpdate = false; g.updateMatrix();
      scene.add(g);
      tableGroups.set(k, g);
    });
    S.tables = tableGroups.size;
  }

  function upgradeChest(T, o) {
    var g = o.g;
    if (!g || g.userData.__st364) return;
    var M = materials(T);
    g.children.slice().forEach(function (c) { if (c !== o.lid) hideMesh(c); });
    if (o.lid) o.lid.children.slice().forEach(hideMesh);
    g.add(meshFrom(T, (chestGeos(T), CHEST_BODY), M.chest, 'glx_stations364_chest_body'));
    if (o.lid) o.lid.add(meshFrom(T, CHEST_LID, M.chest, 'glx_stations364_chest_lid'));
    g.userData.__st364 = 1;
    S.chests++;
  }
  function upgradeFurnace(T, o) {
    var g = o.g;
    if (!g || g.userData.__st364) return;
    furnaceGeos(T);
    g.children.slice().forEach(function (c) { if (c !== o.fire) hideMesh(c); });
    g.add(meshFrom(T, FURN, materials(T).furnace, 'glx_stations364_furnace_mesh'));
    if (o.fire) {
      // keep the original lit/unlit visibility logic: embers ride the fire plane, whose own draw is suppressed
      try { if (o.fire.material && !o.fire.userData.__st364Mat) { o.fire.userData.__st364Mat = 1; hidden.push({ o: o.fire.material, prop: 'visible', prev: o.fire.material.visible }); o.fire.material.visible = false; } } catch (_) {}
      o.fire.add(meshFrom(T, EMBER, materials(T).ember, 'glx_stations364_embers'));
    }
    g.userData.__st364 = 1;
    S.furnaces++;
  }
  function syncEnts() {
    var T = T3();
    var eo = G('entObjs');
    if (!T || !eo || typeof eo.forEach !== 'function') return;
    eo.forEach(function (o) {
      try {
        if (!o) return;
        if (o.type === ID.CHEST) upgradeChest(T, o);
        else if (o.type === ID.FURNACE) upgradeFurnace(T, o);
      } catch (e) { ERR('ent', e); }
    });
  }

  function hookChunks() {
    var bc = G('buildChunk');
    if (typeof bc !== 'function' || bc.__st364) return;
    var wrapped = function () {
      var EN = G('ENT'), st = G('chunkST');
      var flipped = false, prevE, prevS, hadS = false;
      try {
        if (!isOff() && EN) {
          prevE = EN[ID.TABLE]; EN[ID.TABLE] = 1; flipped = true;
          if (st) { prevS = st[ID.TABLE]; hadS = true; st[ID.TABLE] = 1; }
          S.tableCubeSkipped++;
        }
      } catch (e) { ERR('bcPre', e); }
      try { return bc.apply(this, arguments); }
      finally {
        try {
          if (flipped) {
            EN[ID.TABLE] = prevE;
            // keep chunkST table flag = 1 so neighbouring blocks still draw faces toward the open bench
          }
        } catch (e) { ERR('bcPost', e); }
        S.chunkCalls++;
      }
    };
    wrapped.__st364 = 1;
    for (var k in bc) { try { wrapped[k] = bc[k]; } catch (_) {} }
    try { buildChunk = wrapped; } catch (_) {}
    try { WIN.buildChunk = wrapped; } catch (_) {}
    S.chunkHooked = 1;
  }
  function hookSync() {
    var se = G('syncEntities');
    if (typeof se !== 'function' || se.__st364) return;
    var wrapped = function () {
      var r = se.apply(this, arguments);
      S.syncCalls++;
      if (!isOff()) { try { syncTables(); } catch (e) { ERR('tables', e); } try { syncEnts(); } catch (e) { ERR('ents', e); } }
      return r;
    };
    wrapped.__st364 = 1;
    for (var k in se) { try { wrapped[k] = se[k]; } catch (_) {} }
    try { syncEntities = wrapped; } catch (_) {}
    try { WIN.syncEntities = wrapped; } catch (_) {}
    S.syncHooked = 1;
  }
  function heldModel(T, id) {
    var g;
    if (id === ID.TABLE) g = buildBench(T);
    else if (id === ID.FURNACE) g = buildFurnaceModel(T, false);
    else g = buildChestModel(T, false);
    var wrap = new T.Group();
    var s = 0.2;
    g.scale.setScalar(s);
    g.position.set(0, -0.45 * s, 0);
    g.rotation.set(0.25, 0.75, 0);
    wrap.add(g);
    wrap.userData.block = true;
    wrap.userData.__st364Held = 1;
    S.held++;
    return wrap;
  }
  function hookHeld() {
    var mi = G('makeItemMesh');
    if (typeof mi !== 'function' || mi.__st364) return;
    var wrapped = function (id) {
      if (!isOff() && (id === ID.TABLE || id === ID.FURNACE || id === ID.CHEST)) {
        try { var T = T3(); if (T) return heldModel(T, id); } catch (e) { ERR('held', e); }
      }
      return mi.apply(this, arguments);
    };
    wrapped.__st364 = 1;
    for (var k in mi) { try { wrapped[k] = mi[k]; } catch (_) {} }
    try { makeItemMesh = wrapped; } catch (_) {}
    try { WIN.makeItemMesh = wrapped; } catch (_) {}
    S.heldHooked = 1;
  }

  var active = false;
  function restoreAll() {
    tableGroups.forEach(function (g) { if (g.parent) g.parent.remove(g); });
    tableGroups.clear();
    hidden.forEach(function (h) { try { if (h.prop) h.o[h.prop] = h.prev; else { h.o.visible = h.prev; delete h.o.userData.__st364Hidden; } } catch (_) {} });
    hidden.length = 0;
    try {
      var eo = G('entObjs');
      if (eo) eo.forEach(function (o) {
        if (!o || !o.g || !o.g.userData.__st364) return;
        var rm = [];
        o.g.traverse(function (c) { if (c.userData && c.userData.__st364 && c.isMesh) rm.push(c); });
        rm.forEach(function (c) { if (c.parent) c.parent.remove(c); });
        delete o.g.userData.__st364;
      });
    } catch (e) { ERR('restore', e); }
    S.tables = 0;
  }
  function upgradeAll() {
    ids();
    if (isOff()) {
      if (active) { restoreAll(); active = false; }
      S.on = 0;
      return stats();
    }
    S.on = 1;
    if (!active) {
      active = true;
      hookChunks(); hookSync(); hookHeld();
    }
    try { syncTables(); } catch (e) { ERR('tables', e); }
    try { syncEnts(); } catch (e) { ERR('ents', e); }
    return stats();
  }
  function stats() {
    var draws = { bench: 0, furnace: 0, chest: 0 };
    try {
      var T = T3();
      if (T) {
        buildBench(T).traverse(function (o) { if (o.isMesh) draws.bench++; });
        buildFurnaceModel(T, true).traverse(function (o) { if (o.isMesh) draws.furnace++; });
        buildChestModel(T, false).traverse(function (o) { if (o.isMesh) draws.chest++; });
      }
    } catch (e) { ERR('stats', e); }
    return {
      on: S.on, off: isOff(), err: S.err, tables: tableGroups.size, chests: S.chests, furnaces: S.furnaces, held: S.held,
      texCount: S.texCount, draws: draws, chunkHooked: S.chunkHooked, syncHooked: S.syncHooked, heldHooked: S.heldHooked,
      tableCubeSkipped: S.tableCubeSkipped, syncCalls: S.syncCalls, ids: { TABLE: ID.TABLE, FURNACE: ID.FURNACE, CHEST: ID.CHEST }
    };
  }
  function buildPreview(kind) {
    var T = T3();
    if (!T) return null;
    if (kind === 'furnace') return buildFurnaceModel(T, true);
    if (kind === 'chest' || kind === 'chestOpen') {
      var gg2 = new T.Group();
      var cl = buildChestModel(T, false); cl.position.set(-0.62, 0, 0.25); cl.rotation.y = 0.25;
      var op = buildChestModel(T, true); op.position.set(0.62, 0, -0.2); op.rotation.y = -0.2;
      gg2.add(cl); gg2.add(op);
      return gg2;
    }
    if (kind === 'chestClosed') return buildChestModel(T, false);
    if (kind === 'trio') {
      var g = new T.Group();
      var a = buildBench(T); a.position.x = -1.25;
      var b = buildFurnaceModel(T, true);
      var c = buildChestModel(T, false); c.position.x = 1.25;
      g.add(a); g.add(b); g.add(c);
      return g;
    }
    return buildBench(T);
  }

  WIN.__stations364 = { stats: stats, upgradeAll: upgradeAll, buildPreview: buildPreview, version: 364 };

  ids();
  if (isOff()) { S.on = 0; }
  else {
    try { upgradeAll(); } catch (e) { ERR('boot', e); }
    // hooks may be defined later only if scripts reorder; retry a few times via timeouts (no loops)
    try { WIN.setTimeout(function () { try { if (!isOff()) { hookChunks(); hookSync(); hookHeld(); upgradeAll(); } } catch (e) { ERR('late', e); } }, 1500); } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
