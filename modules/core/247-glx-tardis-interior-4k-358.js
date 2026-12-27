
/* ============================================================================
   GLX-TARDIS-INTERIOR-4K-358 (Glencraft v1.2.358 — Modelz)
   4K Sculpted Wood & Brushed-Brass TARDIS Control Console + Crystal Time Rotor
   - Strictly additive (<script> before </html>, zero deletions anywhere)
   - Pre-merged ultra-lean draw calls (<= 20 total, replacing 53 boxy primitives)
   - 1024x1024 procedural burled mahogany/dark-oak grain, brushed antique brass,
     inlaid medallion dais, and 6-panel crisp instrument/gauge atlas + 512x512 bump
   - 100% v1.2.356 mobile perf compliant:
     * ZERO render-loop re-wrapping
     * ZERO extra animation frame loops
     * ZERO per-frame full-scene traversals, ZERO per-frame allocations
     * ZERO new dynamic lights, ZERO external fetches
     * Static console & dais meshes frozen (matrixAutoUpdate = false)
     * Time Rotor core reuses live intParts.rotorCore motion + zero-alloc ring sync
   - Preserves walk collision (dais y=0.18/0.34, CONSOLE_R=1.95), pilot helm,
     cockpit pilot arms, steering brace, exit doors & audio 100%
   Off-switches:
     ?noTardisInt358=1 | window.__noTardisInt358 = true | localStorage.glen_notardisint358 = '1'
   QA API:
     window.__tardisInt358 -> { stats(), upgradeAll(), upgradeScene(sc), buildPreview(opts) }
   ============================================================================ */
(function glxTardisInterior4k358(WIN) {
  'use strict';
  if (!WIN || (WIN.__tardisInt358 && WIN.__tardisInt358.__v === 358)) return;

  function isOff() {
    try { if (WIN.__noTardisInt358) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTardisInt358') || q.get('notardisint358');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_notardisint358') === '1') return true;
    } catch (_) {}
    return false;
  }

  var STATE = {
    v: 358,
    on: 0,
    off: 0,
    upgraded: 0,
    hiddenOld: 0,
    drawCalls: 0,
    frozenMeshes: 0,
    hookInstalled: 0,
    hookReleased: 0,
    err: null
  };

  var API = WIN.__tardisInt358 = {
    __v: 358,
    stats: function () {
      return {
        v: STATE.v,
        on: STATE.on,
        off: STATE.off,
        upgraded: STATE.upgraded,
        hiddenOld: STATE.hiddenOld,
        drawCalls: STATE.drawCalls,
        frozenMeshes: STATE.frozenMeshes,
        hookInstalled: STATE.hookInstalled,
        hookReleased: STATE.hookReleased,
        err: STATE.err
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

  /* ---------- Deterministic PRNG for Rich Procedural Grain ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- Geometry Merging Helper (Single Draw Call per Material) ---------- */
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
        var uvs = new Float32Array(count * 2);
        ng.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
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
      var p = c.attributes.position.array;
      var n = c.attributes.normal.array;
      var u = c.attributes.uv.array;
      var cnt = c.attributes.position.count;
      pos.set(p, off * 3);
      nrm.set(n, off * 3);
      uv.set(u, off * 2);
      off += cnt;
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }

  function xfGeo(geo, mat4) {
    if (mat4) geo.applyMatrix4(mat4);
    return geo;
  }

  /* ---------- Cached 4K Procedural Textures & Materials ---------- */
  var _cache = null;

  function mkCanvas(w, h) {
    var c = WIN.document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function makeWoodTextures(THREE) {
    // 1024x1024 Deep Burled Mahogany / Dark Oak Wood Grain Color
    var c = mkCanvas(1024, 1024);
    var ctx = c.getContext('2d');
    var rand = mulberry32(35801);

    var bg = ctx.createLinearGradient(0, 0, 1024, 1024);
    bg.addColorStop(0.0, '#3a1d0f');
    bg.addColorStop(0.35, '#4e2814');
    bg.addColorStop(0.7, '#32170b');
    bg.addColorStop(1.0, '#442210');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    // Rich vertical & cathedral burlwood grain streaks
    for (var i = 0; i < 480; i++) {
      var x = rand() * 1024;
      var w = 1.5 + rand() * 7.5;
      var dark = rand() > 0.38;
      ctx.fillStyle = dark
        ? 'rgba(18, 7, 3, ' + (0.14 + rand() * 0.28).toFixed(3) + ')'
        : 'rgba(132, 74, 34, ' + (0.07 + rand() * 0.16).toFixed(3) + ')';
      ctx.fillRect(x, 0, w, 1024);
    }

    // Fine wavy grain fibers
    for (var s = 0; s < 180; s++) {
      var sx = rand() * 1024;
      var amp = 3 + rand() * 15;
      var freq = 0.005 + rand() * 0.012;
      var ph = rand() * 6.28;
      ctx.strokeStyle = rand() > 0.32
        ? 'rgba(16, 6, 2, ' + (0.18 + rand() * 0.22).toFixed(3) + ')'
        : 'rgba(156, 92, 42, ' + (0.08 + rand() * 0.14).toFixed(3) + ')';
      ctx.lineWidth = 0.8 + rand() * 2.2;
      ctx.beginPath();
      for (var y = 0; y <= 1024; y += 32) {
        var px = sx + Math.sin(y * freq + ph) * amp;
        if (y === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }

    // Subtle lacquer vignette sheen
    var sheen = ctx.createRadialGradient(512, 512, 80, 512, 512, 680);
    sheen.addColorStop(0, 'rgba(190, 120, 58, 0.12)');
    sheen.addColorStop(1, 'rgba(12, 5, 2, 0.28)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 1024);

    var woodColor = new THREE.CanvasTexture(c);
    woodColor.wrapS = woodColor.wrapT = THREE.RepeatWrapping;
    woodColor.anisotropy = 4;

    // 512x512 Wood Grain Bump Map
    var bc = mkCanvas(512, 512);
    var bctx = bc.getContext('2d');
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    var brand = mulberry32(35802);
    for (var bi = 0; bi < 320; bi++) {
      var bx = brand() * 512;
      var bw = 1 + brand() * 4;
      var v = Math.floor(80 + brand() * 96);
      bctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      bctx.fillRect(bx, 0, bw, 512);
    }
    var woodBump = new THREE.CanvasTexture(bc);
    woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping;

    return { woodColor: woodColor, woodBump: woodBump };
  }

  function makeBrassTextures(THREE) {
    // 512x512 Rich Anisotropic Brushed Antique Brass
    var c = mkCanvas(512, 512);
    var ctx = c.getContext('2d');
    var rand = mulberry32(35803);

    var g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0.0, '#a87d2e');
    g.addColorStop(0.35, '#d4a94c');
    g.addColorStop(0.68, '#966b22');
    g.addColorStop(1.0, '#c6983c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Fine horizontal brushed metal grain
    for (var i = 0; i < 520; i++) {
      var y = rand() * 512;
      ctx.fillStyle = rand() > 0.5
        ? 'rgba(255, 232, 162, ' + (0.06 + rand() * 0.14).toFixed(3) + ')'
        : 'rgba(64, 40, 10, ' + (0.07 + rand() * 0.16).toFixed(3) + ')';
      ctx.fillRect(0, y, 512, 1 + rand() * 1.6);
    }

    var brassTex = new THREE.CanvasTexture(c);
    brassTex.wrapS = brassTex.wrapT = THREE.RepeatWrapping;
    brassTex.anisotropy = 4;
    return brassTex;
  }

  function makeDaisMedallionTexture(THREE) {
    // 1024x1024 Inlaid Dark Oak & Brushed-Brass Geometric Compass Medallion Grate
    var c = mkCanvas(1024, 1024);
    var ctx = c.getContext('2d');
    var cx = 512, cy = 512;

    var bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
    bg.addColorStop(0.0, '#221208');
    bg.addColorStop(0.45, '#321b0d');
    bg.addColorStop(0.82, '#3d2211');
    bg.addColorStop(1.0, '#241208');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    // Radial deck plank joints
    for (var r = 0; r < 24; r++) {
      var ang = (r / 24) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(14, 6, 2, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90);
      ctx.lineTo(cx + Math.cos(ang) * 510, cy + Math.sin(ang) * 510);
      ctx.stroke();
    }

    // Concentric brushed-brass astrolabe inlay rings
    var rings = [
      { r: 486, w: 14, col: '#cfa244' },
      { r: 462, w: 4,  col: '#88601c' },
      { r: 405, w: 10, col: '#dfb658' },
      { r: 390, w: 3,  col: '#745016' },
      { r: 315, w: 12, col: '#cfa244' },
      { r: 245, w: 6,  col: '#b88a32' },
      { r: 192, w: 8,  col: '#dfb658' }
    ];
    for (var i = 0; i < rings.length; i++) {
      ctx.strokeStyle = rings[i].col;
      ctx.lineWidth = rings[i].w;
      ctx.beginPath();
      ctx.arc(cx, cy, rings[i].r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 12 Major Brass Radial Spokes + Medallions
    for (var k = 0; k < 12; k++) {
      var a = (k / 12) * Math.PI * 2;
      ctx.strokeStyle = '#d4a84c';
      ctx.lineWidth = (k % 2 === 0) ? 9 : 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 192, cy + Math.sin(a) * 192);
      ctx.lineTo(cx + Math.cos(a) * 486, cy + Math.sin(a) * 486);
      ctx.stroke();

      var mx = cx + Math.cos(a) * 356;
      var my = cy + Math.sin(a) * 356;
      ctx.fillStyle = '#1c0e06';
      ctx.beginPath();
      ctx.arc(mx, my, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e5be64';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Fine compass degree ticks along outer brass band
    for (var t = 0; t < 72; t++) {
      var ta = (t / 72) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(232, 198, 112, 0.72)';
      ctx.lineWidth = (t % 6 === 0) ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ta) * 418, cy + Math.sin(ta) * 418);
      ctx.lineTo(cx + Math.cos(ta) * 454, cy + Math.sin(ta) * 454);
      ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeInstrumentAtlasTexture(THREE) {
    // 1024x1024 Ultra-Crisp 6-Panel Control Surface & Instrument Gauge Atlas
    // Layout: 3 columns x 2 rows (each cell 341 x 512 px)
    // Because each panel quad is subdivided into a 6x6 trapezoidal UV grid,
    // (uFrac in [-1..1], vFrac in [0..1]) maps 1:1 with ZERO diagonal shear to:
    //   px = x0 + (0.5 + uFrac * 0.44) * cw
    //   py = y0 + vFrac * ch
    var c = mkCanvas(1024, 1024);
    var ctx = c.getContext('2d');
    var cw = 341, ch = 512;

    function pXY(x0, y0, uFrac, vFrac) {
      return [x0 + (0.5 + uFrac * 0.44) * cw, y0 + vFrac * ch];
    }

    function drawPanelBg(col, row, title) {
      var x0 = col * cw, y0 = row * ch;
      var g = ctx.createLinearGradient(x0, y0, x0, y0 + ch);
      g.addColorStop(0, '#1f140c');
      g.addColorStop(0.5, '#2b1b10');
      g.addColorStop(1, '#191009');
      ctx.fillStyle = g;
      ctx.fillRect(x0, y0, cw, ch);

      // Outer beveled brass frame
      ctx.strokeStyle = '#d4aa4e';
      ctx.lineWidth = 8;
      ctx.strokeRect(x0 + 8, y0 + 8, cw - 16, ch - 16);
      ctx.strokeStyle = '#7e5a1a';
      ctx.lineWidth = 3;
      ctx.strokeRect(x0 + 20, y0 + 20, cw - 40, ch - 40);

      // Engraved brass nameplate cleanly at very bottom (v = 0.90..0.96)
      ctx.fillStyle = '#c4963c';
      ctx.fillRect(x0 + 58, y0 + ch - 48, cw - 116, 26);
      ctx.strokeStyle = '#4e320a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 58, y0 + ch - 48, cw - 116, 26);
      ctx.fillStyle = '#180d04';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, x0 + cw * 0.5, y0 + ch - 35);

      return { x0: x0, y0: y0 };
    }

    function drawDial(cx, cy, r, accentCol, needleAngle, ticks) {
      ctx.fillStyle = '#101416';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dfb85c';
      ctx.lineWidth = 5;
      ctx.stroke();

      var fg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      fg.addColorStop(0, '#f8eed0');
      fg.addColorStop(0.75, '#dfca90');
      fg.addColorStop(1, '#ae9256');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      var n = ticks || 24;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2;
        var major = (i % 3 === 0);
        ctx.strokeStyle = major ? '#221408' : '#523e20';
        ctx.lineWidth = major ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r * (major ? 0.66 : 0.78)), cy + Math.sin(a) * (r * (major ? 0.66 : 0.78)));
        ctx.lineTo(cx + Math.cos(a) * (r * 0.94), cy + Math.sin(a) * (r * 0.94));
        ctx.stroke();
      }

      ctx.strokeStyle = accentCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#a41a12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(needleAngle) * (r * 0.2), cy - Math.sin(needleAngle) * (r * 0.2));
      ctx.lineTo(cx + Math.cos(needleAngle) * (r * 0.80), cy + Math.sin(needleAngle) * (r * 0.80));
      ctx.stroke();

      ctx.fillStyle = '#cfa042';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // PANEL 0 (col 0, row 0): HELM & DEMATERIALISATION
    var p0 = drawPanelBg(0, 0, 'HELM CONTROL');
    var c0 = pXY(p0.x0, p0.y0, 0, 0.26);
    drawDial(c0[0], c0[1], 68, '#1ca898', -0.75, 24);
    // Throttle quadrant slotted scales centered exactly at u = -0.62 and +0.62, v = 0.58
    for (var side = -1; side <= 1; side += 2) {
      var qpt = pXY(p0.x0, p0.y0, side * 0.62, 0.58);
      var sx = qpt[0] - 28, sy = qpt[1] - 74;
      ctx.fillStyle = '#120a05';
      ctx.fillRect(sx, sy, 56, 148);
      ctx.strokeStyle = '#d4a84c';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, sy, 56, 148);
      for (var tk = 0; tk < 8; tk++) {
        var ty = sy + 14 + tk * 17;
        ctx.fillStyle = tk < 3 ? '#ffaa34' : '#5ae6d4';
        ctx.fillRect(sx + 6, ty, 12, 4);
        ctx.fillRect(sx + 38, ty, 12, 4);
      }
    }
    // Center helm gimbal ring graphic at (u=0, v=0.64)
    var hpt = pXY(p0.x0, p0.y0, 0, 0.64);
    ctx.strokeStyle = '#d8ae52';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hpt[0], hpt[1], 44, 0, Math.PI * 2);
    ctx.stroke();

    // PANEL 1 (col 1, row 0): VORTEX NAVIGATION (Gallifreyan Star-Chart)
    var p1 = drawPanelBg(1, 0, 'VORTEX NAV');
    var scPt = pXY(p1.x0, p1.y0, 0, 0.34);
    var scx = scPt[0], scy = scPt[1];
    var sg = ctx.createRadialGradient(scx, scy, 8, scx, scy, 98);
    sg.addColorStop(0, '#3cf0de');
    sg.addColorStop(0.48, '#106268');
    sg.addColorStop(1, '#061a22');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(scx, scy, 98, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dfb85c';
    ctx.lineWidth = 6;
    ctx.stroke();
    var orbs = [
      [0, 0, 80], [0, 0, 54], [0, 0, 28],
      [30, -18, 22], [-32, 16, 18], [16, 36, 16], [-18, -38, 13]
    ];
    for (var oi = 0; oi < orbs.length; oi++) {
      ctx.strokeStyle = oi < 3 ? 'rgba(170, 255, 245, 0.85)' : 'rgba(255, 210, 108, 0.85)';
      ctx.lineWidth = oi < 3 ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(scx + orbs[oi][0], scy + orbs[oi][1], orbs[oi][2], 0, Math.PI * 2);
      ctx.stroke();
    }
    // Vernier dial wells at exact u = -0.56, 0, +0.56, v = 0.70
    for (var vd = -1; vd <= 1; vd++) {
      var vpt = pXY(p1.x0, p1.y0, vd * 0.56, 0.70);
      ctx.strokeStyle = '#dfb65c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(vpt[0], vpt[1], 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // PANEL 2 (col 2, row 0): TIME & SPACE CHRONOMETERS
    var p2 = drawPanelBg(2, 0, 'CHRONOMETERS');
    var g0 = pXY(p2.x0, p2.y0, 0.0, 0.26);
    var g1 = pXY(p2.x0, p2.y0, -0.46, 0.58);
    var g2 = pXY(p2.x0, p2.y0,  0.46, 0.58);
    drawDial(g0[0], g0[1], 66, '#d4841c', -1.2, 24);
    drawDial(g1[0], g1[1], 52, '#24b4a4',  0.55, 18);
    drawDial(g2[0], g2[1], 52, '#d4841c', -2.35, 18);
    // Telemetry strip at v = 0.79
    ctx.fillStyle = '#140c06';
    ctx.fillRect(p2.x0 + 48, p2.y0 + 388, 245, 34);
    ctx.strokeStyle = '#cfa244';
    ctx.lineWidth = 3;
    ctx.strokeRect(p2.x0 + 48, p2.y0 + 388, 245, 34);

    // PANEL 3 (col 0, row 1): SCANNER & TELEMETRY MONITOR
    var p3 = drawPanelBg(0, 1, 'SCANNER GRID');
    var gx = p3.x0 + 38, gy = p3.y0 + 44, gw = cw - 76, gh = 220;
    var cg = ctx.createLinearGradient(gx, gy, gx, gy + gh);
    cg.addColorStop(0, '#062024');
    cg.addColorStop(0.5, '#0b3c42');
    cg.addColorStop(1, '#05181c');
    ctx.fillStyle = cg;
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#dfb85c';
    ctx.lineWidth = 6;
    ctx.strokeRect(gx, gy, gw, gh);
    ctx.strokeStyle = 'rgba(64, 236, 220, 0.36)';
    ctx.lineWidth = 2;
    for (var gi = 1; gi < 8; gi++) {
      ctx.beginPath();
      ctx.moveTo(gx + (gw * gi) / 8, gy);
      ctx.lineTo(gx + (gw * gi) / 8, gy + gh);
      ctx.stroke();
    }
    for (var gj = 1; gj < 6; gj++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (gh * gj) / 6);
      ctx.lineTo(gx + gw, gy + (gh * gj) / 6);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffce58';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (var wx = 0; wx <= gw; wx += 8) {
      var wy = gy + gh * 0.56 - Math.sin(wx * 0.045) * 32 - Math.cos(wx * 0.11) * 16;
      if (wx === 0) ctx.moveTo(gx + wx, wy); else ctx.lineTo(gx + wx, wy);
    }
    ctx.stroke();
    ctx.strokeStyle = '#68fff0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx + gw * 0.5, gy + gh * 0.48, 36, 0, Math.PI * 2);
    ctx.stroke();
    for (var ti = -1; ti <= 1; ti++) {
      var tpt = pXY(p3.x0, p3.y0, ti * 0.46, 0.74);
      drawDial(tpt[0], tpt[1], 28, '#24c0b0', -0.5 + (ti + 1) * 0.9, 12);
    }

    // PANEL 4 (col 1, row 1): POWER & AUXILIARY COILS
    var p4 = drawPanelBg(1, 1, 'POWER COILS');
    for (var ci = -1; ci <= 1; ci++) {
      var cpt = pXY(p4.x0, p4.y0, ci * 0.48, 0.34);
      ctx.fillStyle = '#140a04';
      ctx.fillRect(cpt[0] - 32, cpt[1] - 82, 64, 164);
      ctx.strokeStyle = '#cc7a40';
      ctx.lineWidth = 4;
      ctx.strokeRect(cpt[0] - 32, cpt[1] - 82, 64, 164);
    }
    for (var bi = 0; bi < 10; bi++) {
      ctx.fillStyle = bi < 6 ? '#34e0c8' : (bi < 8 ? '#ffb838' : '#ff6028');
      ctx.fillRect(p4.x0 + 48 + bi * 25, p4.y0 + 278, 18, 30);
    }
    ctx.fillStyle = '#1e1008';
    ctx.fillRect(p4.x0 + 44, p4.y0 + 328, 252, 92);
    ctx.strokeStyle = '#d4aa4e';
    ctx.lineWidth = 3;
    ctx.strokeRect(p4.x0 + 44, p4.y0 + 328, 252, 92);

    // PANEL 5 (col 2, row 1): COMMUNICATIONS & TRIM
    var p5 = drawPanelBg(2, 1, 'COMMS & TRIM');
    var spt = pXY(p5.x0, p5.y0, 0, 0.28);
    ctx.fillStyle = '#120a04';
    ctx.beginPath();
    ctx.arc(spt[0], spt[1], 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dfb85c';
    ctx.lineWidth = 6;
    ctx.stroke();
    for (var sl = -56; sl <= 56; sl += 14) {
      var half = Math.sqrt(Math.max(0, 66 * 66 - sl * sl));
      ctx.strokeStyle = '#c0943c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(spt[0] - half, spt[1] + sl);
      ctx.lineTo(spt[0] + half, spt[1] + sl);
      ctx.stroke();
    }
    // Handwheel emblem at (u = 0.44, v = 0.70)
    var hwPt = pXY(p5.x0, p5.y0, 0.44, 0.70);
    ctx.strokeStyle = '#d8ae52';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(hwPt[0], hwPt[1], 46, 0, Math.PI * 2);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function getMaterials(THREE) {
    if (_cache) return _cache;
    var wood = makeWoodTextures(THREE);
    var brassTex = makeBrassTextures(THREE);
    var daisTex = makeDaisMedallionTexture(THREE);
    var atlasTex = makeInstrumentAtlasTexture(THREE);

    _cache = {
      mahogany: new THREE.MeshStandardMaterial({
        map: wood.woodColor, bumpMap: wood.woodBump, bumpScale: 0.036,
        color: 0xba9474, roughness: 0.46, metalness: 0.08
      }),
      darkOak: new THREE.MeshStandardMaterial({
        map: wood.woodColor, bumpMap: wood.woodBump, bumpScale: 0.040,
        color: 0x6c4830, roughness: 0.56, metalness: 0.06
      }),
      brass: new THREE.MeshStandardMaterial({
        map: brassTex, bumpMap: wood.woodBump, bumpScale: 0.008,
        color: 0xd8ae52, roughness: 0.26, metalness: 0.88
      }),
      gold: new THREE.MeshStandardMaterial({
        map: brassTex, color: 0xf4cc68,
        emissive: 0x482c06, emissiveIntensity: 0.22,
        roughness: 0.18, metalness: 0.92
      }),
      copper: new THREE.MeshStandardMaterial({
        map: brassTex, color: 0xd27038,
        emissive: 0x341204, emissiveIntensity: 0.16,
        roughness: 0.26, metalness: 0.86
      }),
      bakelite: new THREE.MeshStandardMaterial({
        color: 0x1a1412, roughness: 0.26, metalness: 0.16
      }),
      panelAtlas: new THREE.MeshStandardMaterial({
        map: atlasTex, color: 0xffffff,
        emissive: 0x24180a, emissiveIntensity: 0.28,
        roughness: 0.36, metalness: 0.22
      }),
      daisMedallion: new THREE.MeshStandardMaterial({
        map: daisTex, bumpMap: wood.woodBump, bumpScale: 0.015,
        color: 0xead8bc, roughness: 0.40, metalness: 0.30
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xffc654, emissive: 0xe88618, emissiveIntensity: 0.92,
        roughness: 0.18, metalness: 0.14
      }),
      cyanGlow: new THREE.MeshStandardMaterial({
        color: 0x7ef2e6, emissive: 0x18ccb8, emissiveIntensity: 0.95,
        roughness: 0.18, metalness: 0.12
      }),
      glassCol: new THREE.MeshStandardMaterial({
        color: 0xe4f4ff, emissive: 0x4a9490, emissiveIntensity: 0.18,
        transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.18,
        depthWrite: false, side: THREE.DoubleSide
      })
    };
    return _cache;
  }

  /* ---------- Exact Hexagonal Panel Frame & Sloped Coordinate Transform ---------- */
  var Z_IN = 0.68, Y_IN = 1.63;
  var Z_OUT = 1.56, Y_OUT = 1.36;
  var PANEL_DZ = Z_OUT - Z_IN;
  var PANEL_DY = Y_OUT - Y_IN;
  var PANEL_TILT = Math.atan2(-PANEL_DY, PANEL_DZ); // ~0.274 rad downward slope
  var TAN30 = Math.tan(Math.PI / 6);

  function makePanelBasis(THREE, panelIdx, uFrac, vFrac, lift) {
    var zLoc = Z_IN + PANEL_DZ * vFrac;
    var yLoc = Y_IN + PANEL_DY * vFrac;
    var halfW = zLoc * TAN30 * 0.88;
    var xLoc = uFrac * halfW;

    var mRotY = new THREE.Matrix4().makeRotationY(panelIdx * (Math.PI / 3));
    var mPos = new THREE.Matrix4().makeTranslation(xLoc, yLoc, zLoc);
    var mTilt = new THREE.Matrix4().makeRotationX(PANEL_TILT);
    var mLift = new THREE.Matrix4().makeTranslation(0, lift || 0, 0);

    return mRotY.multiply(mPos).multiply(mTilt).multiply(mLift);
  }

  function makeTrapezoidPanelGeo(THREE, panelIdx) {
    // 6x6 subdivided trapezoid so UVs map 1:1 with ZERO diagonal perspective shear!
    var col = panelIdx % 3;
    var row = Math.floor(panelIdx / 3);
    var uMin = col / 3 + 0.003;
    var uMax = (col + 1) / 3 - 0.003;
    var vTop = 1 - row * 0.5 - 0.003;
    var vBot = 1 - (row + 1) * 0.5 + 0.003;

    var segU = 6, segV = 6;
    var posArr = [];
    var uvArr = [];

    function vert(su, sv) {
      var fv = sv / segV;
      var fu = su / segU; // 0..1
      var z = Z_IN + PANEL_DZ * fv;
      var y = Y_IN + PANEL_DY * fv;
      var halfW = z * TAN30 * 0.90;
      var x = (fu * 2 - 1) * halfW;
      var u = uMin + fu * (uMax - uMin);
      var v = vTop + fv * (vBot - vTop);
      return [x, y, z, u, v];
    }

    for (var j = 0; j < segV; j++) {
      for (var i = 0; i < segU; i++) {
        var a = vert(i, j);
        var b = vert(i, j + 1);
        var c = vert(i + 1, j + 1);
        var d = vert(i + 1, j);
        posArr.push(
          a[0], a[1], a[2],  b[0], b[1], b[2],  c[0], c[1], c[2],
          a[0], a[1], a[2],  c[0], c[1], c[2],  d[0], d[1], d[2]
        );
        uvArr.push(
          a[3], a[4],  b[3], b[4],  c[3], c[4],
          a[3], a[4],  c[3], c[4],  d[3], d[4]
        );
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvArr), 2));
    geo.computeVertexNormals();
    geo.applyMatrix4(new THREE.Matrix4().makeRotationY(panelIdx * (Math.PI / 3)));
    return geo;
  }

  /* ---------- Build Static 4K Console + Dais + Crystal Column Shell ---------- */
  function buildStaticConsoleGroup(THREE, mats) {
    var buckets = {
      mahogany: [], darkOak: [], brass: [], gold: [], copper: [],
      bakelite: [], panelAtlas: [], daisMedallion: [],
      amberGlow: [], cyanGlow: [], glassCol: []
    };

    function push(key, geo, mat4) {
      if (mat4) geo.applyMatrix4(mat4);
      buckets[key].push(geo);
    }

    function mTRS(x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Matrix4();
      var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
      m.compose(
        new THREE.Vector3(x || 0, y || 0, z || 0),
        q,
        new THREE.Vector3(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1)
      );
      return m;
    }

    function mRadial(angY, r, y, tiltX) {
      return new THREE.Matrix4()
        .makeRotationY(angY)
        .multiply(new THREE.Matrix4().makeTranslation(0, y, r))
        .multiply(new THREE.Matrix4().makeRotationX(tiltX || 0));
    }

    /* 1) TWO-TIER INLAID BURLWOOD & BRUSHED-BRASS MEDALLION DAIS (exact walk collision heights!) */
    push('darkOak', new THREE.CylinderGeometry(3.46, 3.64, 0.175, 12), mTRS(0, 0.0875, 0));
    push('daisMedallion', new THREE.CircleGeometry(3.45, 36), mTRS(0, 0.181, 0, -Math.PI / 2, 0, 0));
    push('brass', new THREE.TorusGeometry(3.48, 0.042, 8, 36), mTRS(0, 0.175, 0, Math.PI / 2, 0, 0));
    push('gold', new THREE.TorusGeometry(3.62, 0.026, 8, 36), mTRS(0, 0.026, 0, Math.PI / 2, 0, 0));

    push('mahogany', new THREE.CylinderGeometry(2.66, 2.84, 0.16, 12), mTRS(0, 0.26, 0));
    push('daisMedallion', new THREE.CircleGeometry(2.65, 36), mTRS(0, 0.342, 0, -Math.PI / 2, 0, 0));
    push('gold', new THREE.TorusGeometry(2.68, 0.044, 8, 36), mTRS(0, 0.336, 0, Math.PI / 2, 0, 0));

    for (var ds = 0; ds < 12; ds++) {
      var da = (ds / 12) * Math.PI * 2;
      push('brass', new THREE.CylinderGeometry(0.055, 0.068, 0.032, 8),
        mTRS(Math.sin(da) * 2.52, 0.352, Math.cos(da) * 2.52));
    }

    /* 2) CARVED HEXAGONAL PEDESTAL BASE (y = 0.34..1.20) */
    push('darkOak', new THREE.CylinderGeometry(1.22, 1.38, 0.16, 6), mTRS(0, 0.42, 0, 0, Math.PI / 6, 0));
    push('gold', new THREE.TorusGeometry(1.30, 0.042, 8, 6), mTRS(0, 0.50, 0, Math.PI / 2, 0, 0));

    push('mahogany', new THREE.CylinderGeometry(0.92, 1.16, 0.72, 6), mTRS(0, 0.86, 0, 0, Math.PI / 6, 0));
    push('brass', new THREE.TorusGeometry(1.06, 0.032, 8, 6), mTRS(0, 0.68, 0, Math.PI / 2, 0, 0));
    push('brass', new THREE.TorusGeometry(0.96, 0.035, 8, 6), mTRS(0, 1.14, 0, Math.PI / 2, 0, 0));

    // 6 Recessed Pedestal Louver Frames & Cleanly Seated Brass Corbel Struts
    for (var pb = 0; pb < 6; pb++) {
      var pa = pb * (Math.PI / 3);
      var ca = pa + Math.PI / 6;
      push('darkOak', new THREE.BoxGeometry(0.62, 0.50, 0.06), mRadial(pa, 0.90, 0.84, 0));
      push('brass', new THREE.BoxGeometry(0.68, 0.04, 0.08), mRadial(pa, 0.91, 1.09, 0));
      push('brass', new THREE.BoxGeometry(0.68, 0.04, 0.08), mRadial(pa, 0.95, 0.58, 0));

      // Sweeping brass corbel strut strictly underneath the overhanging console rim (y = 0.62..1.24)
      push('brass', new THREE.BoxGeometry(0.085, 0.64, 0.12), mRadial(ca, 1.24, 0.94, 0.58));
      push('gold', new THREE.SphereGeometry(0.056, 8, 6), mRadial(ca, 1.54, 1.24, 0));
    }

    /* 3) HEXAGONAL ANGLED CONSOLE DESK CHASSIS (y = 1.18..1.64, max r = 1.80 < CONSOLE_R) */
    push('mahogany', new THREE.CylinderGeometry(1.68, 1.00, 0.28, 6), mTRS(0, 1.24, 0, 0, Math.PI / 6, 0));
    push('darkOak', new THREE.CylinderGeometry(0.76, 1.64, 0.28, 6), mTRS(0, 1.48, 0, 0, Math.PI / 6, 0));

    var rInCorner = Z_IN / Math.cos(Math.PI / 6);
    var rOutCorner = Z_OUT / Math.cos(Math.PI / 6);
    var ribMidR = (rInCorner + rOutCorner) * 0.5;
    var ribMidY = (Y_IN + Y_OUT) * 0.5 + 0.020;
    var ribLen = Math.hypot(rOutCorner - rInCorner, Y_OUT - Y_IN) - 0.04;
    var ribTilt = Math.atan2(-(Y_OUT - Y_IN), rOutCorner - rInCorner);

    for (var rh = 0; rh < 6; rh++) {
      var ra = rh * (Math.PI / 3);
      var midZ = 1.58;
      var edgeLen = 2 * midZ * TAN30 + 0.04;
      push('mahogany', new THREE.BoxGeometry(edgeLen, 0.11, 0.15), mRadial(ra, midZ, 1.34, 0));
      push('gold', new THREE.BoxGeometry(edgeLen + 0.04, 0.036, 0.175), mRadial(ra, midZ, 1.40, 0));
      push('brass', new THREE.BoxGeometry(edgeLen + 0.02, 0.026, 0.165), mRadial(ra, midZ, 1.28, 0));

      // Flush sculpted brushed-brass corner rib bevels (ZERO overhang past outer corner!)
      var va = ra + Math.PI / 6;
      push('brass', new THREE.BoxGeometry(0.082, 0.056, ribLen), mRadial(va, ribMidR, ribMidY, ribTilt));
      push('gold', new THREE.BoxGeometry(0.030, 0.068, ribLen - 0.02), mRadial(va, ribMidR, ribMidY + 0.008, ribTilt));
      // Decorative corner brass finial cap sealing the outer rib junction
      push('gold', new THREE.CylinderGeometry(0.062, 0.070, 0.12, 8), mRadial(va, rOutCorner + 0.01, 1.36, 0));
    }

    /* 4) ALL 6 HIGH-DETAIL INSTRUMENT PANELS (6x6 Subdivided Atlas + Flush 3D Controls) */
    for (var p = 0; p < 6; p++) {
      push('panelAtlas', makeTrapezoidPanelGeo(THREE, p));
    }

    // --- PANEL 0 (+Z): HELM & DEMATERIALISATION ---
    // Exact alignment with printed compass at (u=0, v=0.26)
    push('brass', new THREE.TorusGeometry(0.140, 0.020, 8, 22),
      makePanelBasis(THREE, 0, 0, 0.26, 0.016).multiply(mTRS(0, 0, 0, Math.PI / 2, 0, 0)));
    push('cyanGlow', new THREE.TorusGeometry(0.120, 0.007, 6, 22),
      makePanelBasis(THREE, 0, 0, 0.26, 0.010).multiply(mTRS(0, 0, 0, Math.PI / 2, 0, 0)));

    // Twin 3D brass throttle levers aligned with printed slots at (u=±0.62, v=0.58)
    for (var ts = -1; ts <= 1; ts += 2) {
      var tb = makePanelBasis(THREE, 0, ts * 0.62, 0.58, 0.018);
      push('brass', new THREE.BoxGeometry(0.11, 0.042, 0.28), tb.clone());
      push('bakelite', new THREE.BoxGeometry(0.028, 0.048, 0.22), tb.clone());
      var tiltL = ts < 0 ? -0.34 : 0.24;
      var leverM = tb.clone().multiply(mTRS(0, 0.02, 0, tiltL, 0, 0));
      push('gold', new THREE.CylinderGeometry(0.014, 0.016, 0.21, 8), leverM.clone().multiply(mTRS(0, 0.105, 0)));
      push('mahogany', new THREE.CylinderGeometry(0.025, 0.025, 0.11, 10),
        leverM.clone().multiply(mTRS(0, 0.21, 0, 0, 0, Math.PI / 2)));
      push('gold', new THREE.SphereGeometry(0.026, 8, 6), leverM.clone().multiply(mTRS(-0.056, 0.21, 0)));
      push('gold', new THREE.SphereGeometry(0.026, 8, 6), leverM.clone().multiply(mTRS(0.056, 0.21, 0)));
    }
    // Row of 5 glowing status indicator jewels cleanly ABOVE nameplate (v=0.81)
    for (var jw = -2; jw <= 2; jw++) {
      var jb = makePanelBasis(THREE, 0, jw * 0.34, 0.81, 0.012);
      push('brass', new THREE.CylinderGeometry(0.026, 0.032, 0.022, 10), jb.clone());
      push(jw % 2 === 0 ? 'amberGlow' : 'cyanGlow', new THREE.SphereGeometry(0.020, 8, 6),
        jb.clone().multiply(mTRS(0, 0.014, 0)));
    }

    // --- PANEL 1 (+60°): VORTEX NAVIGATION (Star-Chart + Vernier Dials + Toggle Bank) ---
    var navB = makePanelBasis(THREE, 1, 0, 0.34, 0.018);
    push('brass', new THREE.TorusGeometry(0.205, 0.022, 10, 24), navB.clone().multiply(mTRS(0, 0, 0, Math.PI / 2, 0, 0)));
    push('cyanGlow', new THREE.TorusGeometry(0.184, 0.008, 6, 24), navB.clone().multiply(mTRS(0, 0.005, 0, Math.PI / 2, 0, 0)));
    for (var vd = -1; vd <= 1; vd++) {
      var db = makePanelBasis(THREE, 1, vd * 0.56, 0.70, 0.014);
      push('brass', new THREE.CylinderGeometry(0.064, 0.078, 0.034, 14), db.clone());
      push('bakelite', new THREE.CylinderGeometry(0.048, 0.054, 0.042, 12), db.clone().multiply(mTRS(0, 0.032, 0)));
      push('gold', new THREE.BoxGeometry(0.014, 0.016, 0.060), db.clone().multiply(mTRS(0, 0.056, 0.010, 0, vd * 0.7, 0)));
    }
    for (var tg = 0; tg < 6; tg++) {
      var tu = -0.65 + tg * 0.26;
      var tgb = makePanelBasis(THREE, 1, tu, 0.84, 0.010);
      push('bakelite', new THREE.BoxGeometry(0.040, 0.020, 0.048), tgb.clone());
      push('gold', new THREE.CylinderGeometry(0.007, 0.009, 0.062, 6),
        tgb.clone().multiply(mTRS(0, 0.034, 0, (tg % 2 === 0 ? 0.38 : -0.38), 0, 0)));
    }

    // --- PANEL 2 (+120°): TIME & SPACE CHRONOMETER GAUGES ---
    var gauges = [
      { u: 0.0,   v: 0.26, r: 0.138, g: 'amberGlow' },
      { u: -0.46, v: 0.58, r: 0.118, g: 'cyanGlow'  },
      { u:  0.46, v: 0.58, r: 0.118, g: 'amberGlow' }
    ];
    for (var gi = 0; gi < gauges.length; gi++) {
      var gInfo = gauges[gi];
      var gb = makePanelBasis(THREE, 2, gInfo.u, gInfo.v, 0.020);
      push('brass', new THREE.CylinderGeometry(gInfo.r, gInfo.r + 0.016, 0.040, 18, 1, true), gb.clone());
      push('gold', new THREE.TorusGeometry(gInfo.r, 0.016, 8, 22),
        gb.clone().multiply(mTRS(0, 0.020, 0, Math.PI / 2, 0, 0)));
      push(gInfo.g, new THREE.SphereGeometry(0.018, 8, 6),
        gb.clone().multiply(mTRS(0, 0.018, gInfo.r + 0.032)));
    }
    for (var gr = -1; gr <= 1; gr += 2) {
      var grb = makePanelBasis(THREE, 2, gr * 0.68, 0.78, 0.034);
      push('brass', new THREE.CylinderGeometry(0.013, 0.013, 0.22, 8), grb.clone().multiply(mTRS(0, 0, 0, 0, 0, Math.PI / 2)));
      push('gold', new THREE.CylinderGeometry(0.015, 0.018, 0.052, 8), grb.clone().multiply(mTRS(-0.09, -0.020, 0)));
      push('gold', new THREE.CylinderGeometry(0.015, 0.018, 0.052, 8), grb.clone().multiply(mTRS(0.09, -0.020, 0)));
    }

    // --- PANEL 3 (+180°): ANGLED ANTIQUE-BRASS CRT SCANNER MONITOR ---
    var crtBase = makePanelBasis(THREE, 3, 0, 0.34, 0.018);
    push('brass', new THREE.CylinderGeometry(0.088, 0.125, 0.10, 10), crtBase.clone().multiply(mTRS(0, 0.04, 0)));
    var crtHead = crtBase.clone().multiply(mTRS(0, 0.24, -0.02, -0.44, 0, 0));
    push('brass', new THREE.BoxGeometry(0.56, 0.38, 0.16), crtHead.clone());
    push('gold', new THREE.BoxGeometry(0.59, 0.032, 0.18), crtHead.clone().multiply(mTRS(0, 0.19, 0.01)));
    push('gold', new THREE.BoxGeometry(0.59, 0.032, 0.18), crtHead.clone().multiply(mTRS(0, -0.19, 0.01)));
    push('bakelite', new THREE.BoxGeometry(0.49, 0.31, 0.03), crtHead.clone().multiply(mTRS(0, 0, 0.075)));
    var scrGeo = new THREE.PlaneGeometry(0.45, 0.27);
    var sUv = scrGeo.attributes.uv;
    sUv.setXY(0, 0.038, 0.456);
    sUv.setXY(1, 0.294, 0.456);
    sUv.setXY(2, 0.038, 0.242);
    sUv.setXY(3, 0.294, 0.242);
    push('panelAtlas', scrGeo, crtHead.clone().multiply(mTRS(0, 0, 0.094)));
    push('cyanGlow', new THREE.BoxGeometry(0.42, 0.014, 0.016), crtHead.clone().multiply(mTRS(0, -0.155, 0.088)));
    for (var tk2 = -1; tk2 <= 1; tk2++) {
      var tkb = makePanelBasis(THREE, 3, tk2 * 0.46, 0.74, 0.016);
      push('brass', new THREE.CylinderGeometry(0.042, 0.050, 0.038, 12), tkb.clone());
      push('bakelite', new THREE.CylinderGeometry(0.030, 0.034, 0.030, 10), tkb.clone().multiply(mTRS(0, 0.026, 0)));
    }

    // --- PANEL 4 (+240°): POWER & AUXILIARY COPPER COILS + KNIFE SWITCHES ---
    for (var ci = -1; ci <= 1; ci++) {
      var cb = makePanelBasis(THREE, 4, ci * 0.48, 0.34, 0.018);
      push('brass', new THREE.BoxGeometry(0.13, 0.085, 0.030), cb.clone().multiply(mTRS(0, 0.042, -0.145)));
      push('brass', new THREE.BoxGeometry(0.13, 0.085, 0.030), cb.clone().multiply(mTRS(0, 0.042,  0.145)));
      push('copper', new THREE.CylinderGeometry(0.050, 0.050, 0.27, 12),
        cb.clone().multiply(mTRS(0, 0.052, 0, Math.PI / 2, 0, 0)));
      for (var rk = -2; rk <= 2; rk++) {
        push('copper', new THREE.TorusGeometry(0.054, 0.012, 6, 12),
          cb.clone().multiply(mTRS(0, 0.052, rk * 0.048)));
      }
      if (ci < 1) {
        var tb2 = makePanelBasis(THREE, 4, (ci + 0.5) * 0.48, 0.34, 0.018);
        push('brass', new THREE.CylinderGeometry(0.032, 0.038, 0.030, 10), tb2.clone());
        push('amberGlow', new THREE.CylinderGeometry(0.024, 0.024, 0.13, 10),
          tb2.clone().multiply(mTRS(0, 0.075, 0)));
        push('gold', new THREE.SphereGeometry(0.024, 8, 6), tb2.clone().multiply(mTRS(0, 0.14, 0)));
      }
    }
    for (var ks = -1; ks <= 1; ks += 2) {
      var kb = makePanelBasis(THREE, 4, ks * 0.42, 0.74, 0.014);
      push('bakelite', new THREE.BoxGeometry(0.17, 0.030, 0.17), kb.clone());
      push('brass', new THREE.BoxGeometry(0.022, 0.056, 0.036), kb.clone().multiply(mTRS(-0.042, 0.034, -0.048)));
      push('brass', new THREE.BoxGeometry(0.022, 0.056, 0.036), kb.clone().multiply(mTRS( 0.042, 0.034, -0.048)));
      var swTilt = ks < 0 ? 0.55 : -0.18;
      var swM = kb.clone().multiply(mTRS(0, 0.048, -0.048, swTilt, 0, 0));
      push('gold', new THREE.BoxGeometry(0.015, 0.016, 0.13), swM.clone().multiply(mTRS(-0.042, 0, 0.065)));
      push('gold', new THREE.BoxGeometry(0.015, 0.016, 0.13), swM.clone().multiply(mTRS( 0.042, 0, 0.065)));
      push('mahogany', new THREE.CylinderGeometry(0.019, 0.019, 0.14, 8),
        swM.clone().multiply(mTRS(0, 0.008, 0.14, 0, 0, Math.PI / 2)));
    }

    // --- PANEL 5 (+300°): COMMUNICATIONS SPEAKER GRILLE + CURVED BRASS TRIM HANDWHEEL ---
    var spkB = makePanelBasis(THREE, 5, 0, 0.28, 0.018);
    push('brass', new THREE.TorusGeometry(0.155, 0.022, 8, 22), spkB.clone().multiply(mTRS(0, 0, 0, Math.PI / 2, 0, 0)));
    push('gold', new THREE.CylinderGeometry(0.030, 0.036, 0.026, 10), spkB.clone());
    for (var kpy = 0; kpy < 3; kpy++) {
      for (var kpx = 0; kpx < 3; kpx++) {
        var kpb = makePanelBasis(THREE, 5, -0.60 + kpx * 0.17, 0.62 + kpy * 0.10, 0.016);
        push((kpx + kpy) % 2 === 0 ? 'amberGlow' : 'cyanGlow', new THREE.BoxGeometry(0.040, 0.018, 0.040), kpb);
      }
    }
    var hwBase = makePanelBasis(THREE, 5, 0.44, 0.70, 0.018);
    push('brass', new THREE.CylinderGeometry(0.044, 0.064, 0.088, 10), hwBase.clone().multiply(mTRS(0, 0.044, 0)));
    var hwTop = hwBase.clone().multiply(mTRS(0, 0.10, 0));
    push('mahogany', new THREE.TorusGeometry(0.148, 0.021, 8, 22), hwTop.clone().multiply(mTRS(0, 0, 0, Math.PI / 2, 0, 0)));
    push('gold', new THREE.TorusGeometry(0.138, 0.010, 6, 22), hwTop.clone().multiply(mTRS(0, 0.011, 0, Math.PI / 2, 0, 0)));
    push('brass', new THREE.CylinderGeometry(0.036, 0.040, 0.034, 10), hwTop.clone());
    for (var sp = 0; sp < 6; sp++) {
      var sa = (sp / 6) * Math.PI * 2;
      push('brass', new THREE.CylinderGeometry(0.010, 0.012, 0.135, 6),
        hwTop.clone().multiply(mTRS(Math.sin(sa) * 0.070, 0, Math.cos(sa) * 0.070, Math.PI / 2, 0, -sa)));
    }

    /* 5) SCULPTED CRYSTAL TIME ROTOR CONTAINMENT COLUMN & ORNATE BRASS CROWNS (y = 1.60..11.0) */
    push('brass', new THREE.CylinderGeometry(0.68, 0.80, 0.18, 12), mTRS(0, 1.67, 0, 0, Math.PI / 12, 0));
    push('gold', new THREE.TorusGeometry(0.75, 0.042, 8, 24), mTRS(0, 1.61, 0, Math.PI / 2, 0, 0));
    push('gold', new THREE.TorusGeometry(0.65, 0.034, 8, 24), mTRS(0, 1.78, 0, Math.PI / 2, 0, 0));
    push('brass', new THREE.CylinderGeometry(0.60, 0.68, 0.14, 12), mTRS(0, 1.84, 0, 0, Math.PI / 12, 0));
    push('cyanGlow', new THREE.TorusGeometry(0.55, 0.022, 8, 24), mTRS(0, 1.91, 0, Math.PI / 2, 0, 0));
    for (var bf = 0; bf < 12; bf++) {
      var bfa = (bf / 12) * Math.PI * 2;
      push('gold', new THREE.SphereGeometry(0.034, 8, 6),
        mTRS(Math.sin(bfa) * 0.72, 1.79, Math.cos(bfa) * 0.72));
    }

    push('glassCol', new THREE.CylinderGeometry(0.56, 0.56, 5.80, 18, 1, true), mTRS(0, 4.80, 0));
    push('brass', new THREE.TorusGeometry(0.585, 0.020, 8, 24), mTRS(0, 3.80, 0, Math.PI / 2, 0, 0));
    push('brass', new THREE.TorusGeometry(0.585, 0.020, 8, 24), mTRS(0, 5.80, 0, Math.PI / 2, 0, 0));

    for (var st = 0; st < 6; st++) {
      var sta = (st / 6) * Math.PI * 2 + Math.PI / 6;
      var sx = Math.sin(sta) * 0.625, sz = Math.cos(sta) * 0.625;
      push('brass', new THREE.CylinderGeometry(0.034, 0.038, 5.88, 8), mTRS(sx, 4.80, sz));
      push('gold', new THREE.CylinderGeometry(0.056, 0.056, 0.10, 8), mTRS(sx, 2.02, sz));
      push('gold', new THREE.CylinderGeometry(0.052, 0.052, 0.09, 8), mTRS(sx, 3.80, sz));
      push('gold', new THREE.CylinderGeometry(0.052, 0.052, 0.09, 8), mTRS(sx, 5.80, sz));
      push('gold', new THREE.CylinderGeometry(0.056, 0.056, 0.10, 8), mTRS(sx, 7.58, sz));
    }

    push('cyanGlow', new THREE.TorusGeometry(0.55, 0.022, 8, 24), mTRS(0, 7.69, 0, Math.PI / 2, 0, 0));
    push('brass', new THREE.CylinderGeometry(0.76, 0.62, 0.22, 12), mTRS(0, 7.80, 0, 0, Math.PI / 12, 0));
    push('gold', new THREE.TorusGeometry(0.68, 0.038, 8, 24), mTRS(0, 7.72, 0, Math.PI / 2, 0, 0));
    push('gold', new THREE.TorusGeometry(0.80, 0.048, 8, 24), mTRS(0, 7.94, 0, Math.PI / 2, 0, 0));
    push('darkOak', new THREE.CylinderGeometry(0.64, 0.78, 0.22, 12), mTRS(0, 8.05, 0, 0, Math.PI / 12, 0));

    push('darkOak', new THREE.CylinderGeometry(0.42, 0.56, 2.80, 12), mTRS(0, 9.55, 0));
    for (var sp2 = 0; sp2 < 6; sp2++) {
      var spa = (sp2 / 6) * Math.PI * 2 + Math.PI / 6;
      push('brass', new THREE.CylinderGeometry(0.028, 0.036, 2.75, 6),
        mTRS(Math.sin(spa) * 0.50, 9.55, Math.cos(spa) * 0.50));
    }

    var staticGrp = new THREE.Group();
    staticGrp.name = 'glx_tardis_console_4k_358';

    var order = [
      'mahogany', 'darkOak', 'brass', 'gold', 'copper', 'bakelite',
      'panelAtlas', 'daisMedallion', 'amberGlow', 'cyanGlow', 'glassCol'
    ];
    for (var oi = 0; oi < order.length; oi++) {
      var key = order[oi];
      if (!buckets[key].length) continue;
      var merged = mergeGeos(THREE, buckets[key]);
      if (!merged) continue;
      var mesh = new THREE.Mesh(merged, mats[key]);
      mesh.name = 'glx_t358_' + key;
      if (key === 'glassCol') mesh.renderOrder = 4;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      staticGrp.add(mesh);
      STATE.frozenMeshes++;
    }
    staticGrp.updateMatrix();
    staticGrp.matrixAutoUpdate = false;
    return staticGrp;
  }

  /* ---------- Build Sculpted 4K Dematerialisation Flight Stick (in consoleStickGroup) ---------- */
  function buildFlightStickParts(THREE, mats) {
    var grp = new THREE.Group();
    grp.name = 'glx_tardis_stick_4k_358';

    var brassList = [], woodList = [], glowList = [];
    function mY(y, rx, ry, rz) {
      var m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(0, y, 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
        new THREE.Vector3(1, 1, 1)
      );
      return m;
    }

    // Deeply grounded brass turret plinth extending down (-0.16) so it seats 100% flush into the sloped panel!
    brassList.push(xfGeo(new THREE.CylinderGeometry(0.115, 0.155, 0.20, 14), mY(-0.08)));
    brassList.push(xfGeo(new THREE.TorusGeometry(0.125, 0.018, 8, 18), mY(0.02, Math.PI / 2)));
    brassList.push(xfGeo(new THREE.SphereGeometry(0.068, 10, 8), mY(0.05)));
    brassList.push(xfGeo(new THREE.CylinderGeometry(0.026, 0.036, 0.34, 10), mY(0.22)));
    brassList.push(xfGeo(new THREE.TorusGeometry(0.044, 0.010, 6, 14), mY(0.32, Math.PI / 2)));
    brassList.push(xfGeo(new THREE.TorusGeometry(0.048, 0.010, 6, 14), mY(0.48, Math.PI / 2)));

    woodList.push(xfGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.17, 12), mY(0.40)));
    glowList.push(xfGeo(new THREE.OctahedronGeometry(0.054, 1), mY(0.53)));

    var mB = new THREE.Mesh(mergeGeos(THREE, brassList), mats.gold);
    var mW = new THREE.Mesh(mergeGeos(THREE, woodList), mats.mahogany);
    var mG = new THREE.Mesh(mergeGeos(THREE, glowList), mats.amberGlow);
    mB.matrixAutoUpdate = mW.matrixAutoUpdate = mG.matrixAutoUpdate = false;
    mB.updateMatrix(); mW.updateMatrix(); mG.updateMatrix();
    grp.add(mB, mW, mG);
    return grp;
  }

  /* ---------- Build Animated 4K Multi-Tiered Golden-Cyan Time Rotor Core ---------- */
  function buildRotorCoreParts(THREE, mats, parentRotor) {
    var grp = new THREE.Group();
    grp.name = 'glx_tardis_rotor_core_4k_358';

    var goldList = [], amberList = [], cyanList = [];
    function mTRS(x, y, z, rx, ry, rz, sx, sy, sz) {
      var m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(x || 0, y || 0, z || 0),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
        new THREE.Vector3(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1)
      );
      return m;
    }

    for (var i = 0; i < 5; i++) {
      var yy = (i - 2) * 0.64;
      var rad = 0.23 - Math.abs(i - 2) * 0.030;
      amberList.push(xfGeo(new THREE.OctahedronGeometry(rad, 0), mTRS(0, yy, 0, 0, i * 0.4, 0, 1, 1.75, 1)));
    }
    amberList.push(xfGeo(new THREE.CylinderGeometry(0.052, 0.052, 3.35, 10), mTRS(0, 0, 0)));

    for (var t = -1; t <= 1; t++) {
      var ty = t * 0.96;
      cyanList.push(xfGeo(new THREE.TorusGeometry(0.36, 0.024, 8, 22), mTRS(0, ty, 0, Math.PI / 2, 0, 0)));
      for (var k = 0; k < 4; k++) {
        var ka = (k / 4) * Math.PI * 2 + t * 0.35;
        cyanList.push(xfGeo(new THREE.OctahedronGeometry(0.066, 0),
          mTRS(Math.sin(ka) * 0.36, ty, Math.cos(ka) * 0.36, 0, ka, 0, 0.7, 1.8, 0.7)));
      }
    }

    for (var ti = -1; ti <= 1; ti++) {
      var rY = ti * 0.96;
      goldList.push(xfGeo(new THREE.TorusGeometry(0.455, 0.030, 8, 24), mTRS(0, rY, 0, Math.PI / 2, 0, 0)));
      for (var v = 0; v < 6; v++) {
        var va = (v / 6) * Math.PI * 2;
        goldList.push(xfGeo(new THREE.BoxGeometry(0.024, 0.024, 0.12),
          mTRS(Math.sin(va) * 0.40, rY, Math.cos(va) * 0.40, 0, va, 0)));
      }
    }
    for (var vn = 0; vn < 3; vn++) {
      var vna = (vn / 3) * Math.PI * 2;
      goldList.push(xfGeo(new THREE.CylinderGeometry(0.018, 0.018, 2.90, 6),
        mTRS(Math.sin(vna) * 0.44, 0, Math.cos(vna) * 0.44)));
    }
    goldList.push(xfGeo(new THREE.ConeGeometry(0.24, 0.42, 8), mTRS(0, 1.86, 0)));
    goldList.push(xfGeo(new THREE.ConeGeometry(0.24, 0.42, 8), mTRS(0, -1.86, 0, Math.PI, 0, 0)));

    var mGold = new THREE.Mesh(mergeGeos(THREE, goldList), mats.gold);
    var mAmber = new THREE.Mesh(mergeGeos(THREE, amberList), mats.amberGlow);
    var mCyan = new THREE.Mesh(mergeGeos(THREE, cyanList), mats.cyanGlow);
    mGold.matrixAutoUpdate = mAmber.matrixAutoUpdate = mCyan.matrixAutoUpdate = false;
    mGold.updateMatrix(); mAmber.updateMatrix(); mCyan.updateMatrix();
    grp.add(mGold, mAmber, mCyan);

    var gimList = [];
    gimList.push(xfGeo(new THREE.TorusGeometry(0.41, 0.022, 8, 24), mTRS(0, 0, 0, 0.45, 0, 0)));
    gimList.push(xfGeo(new THREE.TorusGeometry(0.32, 0.018, 8, 24), mTRS(0, 0, 0, -0.55, 0.6, 0)));
    var mGimbal = new THREE.Mesh(mergeGeos(THREE, gimList), mats.brass);
    mGimbal.name = 'glx_tardis_rotor_gimbal_358';
    mGimbal.onBeforeRender = function () {
      var ry = parentRotor ? parentRotor.rotation.y : 0;
      mGimbal.rotation.y = -ry * 1.65;
      mGimbal.rotation.x = Math.sin(ry * 0.85) * 0.24;
    };
    grp.add(mGimbal);

    return grp;
  }

  /* ---------- Upgrade Live TARDIS Interior Scene (Zero Traversals, Non-Destructive) ---------- */
  function upgradeInteriorScene(sc) {
    var THREE = T3();
    if (!THREE || !sc || !sc.children) return false;
    if (sc.userData && sc.userData.__tardisInt358Done) return false;

    try {
      var mats = getMaterials(THREE);
      var ch = sc.children;
      var rotorCore = null;
      var consoleStick = null;
      var hidden = 0;

      for (var i = 0; i < ch.length; i++) {
        var o = ch[i];
        if (!o || o.name === 'glx_tardis_console_4k_358') continue;

        if (o.isGroup) {
          var p = o.position;
          if (!rotorCore && Math.abs(p.x) < 0.06 && Math.abs(p.z) < 0.06 &&
              p.y > 2.2 && p.y < 5.0 && o.children && o.children.length >= 6) {
            rotorCore = o;
            continue;
          }
          if (!consoleStick && Math.abs(p.x) < 0.06 &&
              Math.abs(p.z - 1.38) < 0.14 && Math.abs(p.y - 1.58) < 0.14) {
            consoleStick = o;
            continue;
          }
          continue;
        }

        if (o.isMesh) {
          var mp = o.position;
          var r = Math.hypot(mp.x, mp.z);
          if (r < 1.85 && mp.y > 0.03 && mp.y < 10.60) {
            o.visible = false;
            hidden++;
          }
        }
      }

      if (!sc.userData) sc.userData = {};
      sc.userData.__tardisInt358Done = 1;
      var staticConsole = buildStaticConsoleGroup(THREE, mats);
      sc.add(staticConsole);

      var drawCalls = staticConsole.children.length;

      if (consoleStick) {
        for (var si = 0; si < consoleStick.children.length; si++) {
          consoleStick.children[si].visible = false;
          hidden++;
        }
        var stickParts = buildFlightStickParts(THREE, mats);
        consoleStick.add(stickParts);
        drawCalls += stickParts.children.length;
      }

      if (rotorCore) {
        for (var ri = 0; ri < rotorCore.children.length; ri++) {
          rotorCore.children[ri].visible = false;
          hidden++;
        }
        var coreParts = buildRotorCoreParts(THREE, mats, rotorCore);
        rotorCore.add(coreParts);
        drawCalls += coreParts.children.length;
      }

      if (!sc.userData) sc.userData = {};
      sc.userData.__tardisInt358Done = 1;

      STATE.upgraded++;
      STATE.hiddenOld += hidden;
      STATE.drawCalls = drawCalls;
      return true;
    } catch (e) {
      ERR('upgradeScene', e);
      return false;
    }
  }

  /* ---------- Standalone Preview Builder for Offline 4K Render Sheet & QA ---------- */
  function buildPreview(opts) {
    var THREE = T3();
    if (!THREE) return null;
    opts = opts || {};
    var mats = getMaterials(THREE);
    var root = new THREE.Group();
    root.name = 'glx_tardis_interior_preview_358';

    var staticConsole = buildStaticConsoleGroup(THREE, mats);
    root.add(staticConsole);

    var stickPivot = new THREE.Group();
    stickPivot.position.set(0, 1.54, 1.30);
    stickPivot.rotation.x = opts.stickPitch || 0.14;
    stickPivot.add(buildFlightStickParts(THREE, mats));
    root.add(stickPivot);

    var rotorPivot = new THREE.Group();
    rotorPivot.position.set(0, opts.rotorY !== undefined ? opts.rotorY : 4.55, 0);
    rotorPivot.rotation.y = opts.rotorYaw !== undefined ? opts.rotorYaw : 0.42;
    var core = buildRotorCoreParts(THREE, mats, rotorPivot);
    rotorPivot.add(core);
    for (var i = 0; i < core.children.length; i++) {
      if (typeof core.children[i].onBeforeRender === 'function') {
        core.children[i].onBeforeRender();
      }
    }
    root.add(rotorPivot);

    return root;
  }

  /* ---------- Zero-Overhead One-Shot Scene Hook (One-shot scene hook, zero extra loops) ---------- */
  var _hookActive = false;
  var _hadOwnSceneAdd = false;
  var _origSceneAdd = null;
  var _wrappedSceneAdd = null;
  var _pendingScene = null;

  function releaseSceneHook() {
    var THREE = T3();
    if (!_hookActive || !THREE || !THREE.Scene || !THREE.Scene.prototype) return;
    try {
      if (THREE.Scene.prototype.add === _wrappedSceneAdd) {
        if (_hadOwnSceneAdd) {
          THREE.Scene.prototype.add = _origSceneAdd;
        } else {
          delete THREE.Scene.prototype.add;
        }
      }
      _hookActive = false;
      STATE.hookReleased = 1;
    } catch (_) {}
  }

  function installSceneHook() {
    if (isOff() || _hookActive || STATE.upgraded > 0) return false;
    var THREE = T3();
    if (!THREE || !THREE.Scene || !THREE.Scene.prototype) return false;

    _hadOwnSceneAdd = Object.prototype.hasOwnProperty.call(THREE.Scene.prototype, 'add');
    _origSceneAdd = THREE.Scene.prototype.add;
    _hookActive = true;
    STATE.hookInstalled = 1;

    THREE.Scene.prototype.add = _wrappedSceneAdd = function glxTardisInt358SceneAdd() {
      var res = _origSceneAdd.apply(this, arguments);
      try {
        if (!STATE.upgraded && this && this.isScene && this.background &&
            typeof this.background.getHex === 'function' &&
            this.background.getHex() === 0x160d07 &&
            !(this.userData && this.userData.__tardisInt358Done)) {
          if (this.children && this.children.length >= 135) {
            if (upgradeInteriorScene(this)) releaseSceneHook();
          } else if (_pendingScene !== this) {
            _pendingScene = this;
            var targetSc = this;
            WIN.setTimeout(function () {
              if (!STATE.upgraded && targetSc && !(targetSc.userData && targetSc.userData.__tardisInt358Done)) {
                if (upgradeInteriorScene(targetSc)) releaseSceneHook();
              }
            }, 0);
          }
        }
      } catch (e) { ERR('sceneAdd', e); }
      return res;
    };
    return true;
  }

  API.upgradeScene = upgradeInteriorScene;
  API.upgradeAll = function () {
    if (_pendingScene && !(_pendingScene.userData && _pendingScene.userData.__tardisInt358Done)) {
      if (upgradeInteriorScene(_pendingScene)) {
        releaseSceneHook();
        return 1;
      }
    }
    return STATE.upgraded;
  };
  API.buildPreview = buildPreview;

  installSceneHook();
})(typeof window !== 'undefined' ? window : globalThis);
