
/* GLX-LIVING-HIGHLANDS-360 (Earth Accuracy 3d): Living Scottish Highlands Upgrade.
   1) Cascading Highland waterfalls: mossy wet dark-granite lip + plunge boulders, layered falling water curtain
      (scrolling UV), rising plunge-pool mist plumes.  2) Ancient mossy dry-stane bothy / sheiling ruins with
      carved lintel, recessed window, flagstone floor, glowing peat-hearth embers (emissive only) + smoke wisps.
   3) Drifting loch & glen mist banks (1 InstancedMesh).  4) Golden-hour sun shafts (1 merged draw).
   5) Carved Scottish trail milepost stones beside the curved spawn->castle paths (share the granite draw).
   Strictly additive (single <script> right before </html>, 0 deletions). Castles (>= r + 18) and original block
   textures untouched. <= 6 draw calls, 0 dynamic lights, 0 extra animation loops (scene.onBeforeRender only).
   Off-switches: ?noLivingHighlands360=1, window.__noLivingHighlands360 = true, localStorage.glen_nolivinghighlands360 = '1'. */
(function glxLivingHighlands360(WIN) {
  'use strict';
  if (!WIN) return;

  var STATE = {
    ver: 'lh360-1', enabled: 1, built: 0, worldKey: '', lockedOrigin: null,
    drawCalls: 0, instanceCount: 0,
    counts: { waterfalls: 0, bothies: 0, mistBanks: 0, sunShafts: 0, mileposts: 0 },
    minSpawnDist: null, minCastleClearance: null, visible: false, mode: 'boot',
    landmarks: [], curtainOffset: 0, mistDrift: 0, shaftOpacity: 0, builds: 0, err: null
  };

  function ERR(where, e) { if (!STATE.err) STATE.err = where + ': ' + String((e && e.message) || e).slice(0, 180); }
  function gv(n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function isOff() {
    try { if (WIN.__noLivingHighlands360) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noLivingHighlands360'); if (v === null) v = q.get('nolivinghighlands360');
      if (v === '1' || v === 'true') return true;
    } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_nolivinghighlands360') === '1') return true; } catch (_) {}
    return false;
  }

  function getScene() { var s = gv('scene'); return s || WIN.scene || null; }
  function getPlayer() { var p = gv('P'); return p || WIN.P || null; }
  function getWorld() { var w = gv('world'); return w || null; }
  function dims() { return { w: gv('W') | 0, h: gv('H') | 0, d: gv('D') | 0 }; }
  function isStarted() { var s = gv('started'); return !!s; }
  function seaLevel() {
    try { if (typeof WIN.__seaNow === 'function') { var s = WIN.__seaNow(); if (isFinite(s) && s > 2) return s | 0; } } catch (_) {}
    var S = gv('SEA'); if (typeof S === 'number' && isFinite(S) && S > 2) return S | 0;
    return 41;
  }

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  /* ---------------- block reads (read-only) ---------------- */
  var WD = null, WW = 0, WH = 0, WDp = 0;
  function IDX(x, y, z) { return (x * WH + y) * WDp + z; }
  function getBlock(x, y, z) {
    x = x | 0; y = y | 0; z = z | 0;
    if (!WD || x < 0 || z < 0 || y < 0 || x >= WW || z >= WDp || y >= WH) return 0;
    return WD[IDX(x, y, z)] || 0;
  }
  var TID = { GRASS: 1, DIRT: 2, STONE: 3, HEATHER: 4, WATER: 5, SAND: 6, PEAT: 7, LOG: 8, LEAVES: 9, GRAVEL: 202 };
  var _lhT = null, _lhPL = null, _lhLF = null, _lhLG = null, _lhWater = 5, _lhLog = 8, _lhLeaves = 9;
  var _lhGrass = 1, _lhDirt = 2, _lhStone = 3, _lhHeather = 4, _lhSand = 6, _lhPeat = 7, _lhGravel = 202;
  function refreshRefs() {
    _lhT = gv('T') || null;
    _lhPL = gv('PLANT') || null;
    _lhLF = gv('LEAFY') || null;
    _lhLG = gv('LOGGY') || null;
    _lhWater = (_lhT && typeof _lhT.WATER === 'number') ? _lhT.WATER : 5;
    _lhLog = (_lhT && typeof _lhT.LOG === 'number') ? _lhT.LOG : 8;
    _lhLeaves = (_lhT && typeof _lhT.LEAVES === 'number') ? _lhT.LEAVES : 9;
    _lhGrass = (_lhT && typeof _lhT.GRASS === 'number') ? _lhT.GRASS : 1;
    _lhDirt = (_lhT && typeof _lhT.DIRT === 'number') ? _lhT.DIRT : 2;
    _lhStone = (_lhT && typeof _lhT.STONE === 'number') ? _lhT.STONE : 3;
    _lhHeather = (_lhT && typeof _lhT.HEATHER === 'number') ? _lhT.HEATHER : 4;
    _lhSand = (_lhT && typeof _lhT.SAND === 'number') ? _lhT.SAND : 6;
    _lhPeat = (_lhT && typeof _lhT.PEAT === 'number') ? _lhT.PEAT : 7;
    _lhGravel = (_lhT && typeof _lhT.GRAVEL === 'number') ? _lhT.GRAVEL : 202;
  }
  function tid(name, fb) { try { if (_lhT && typeof _lhT[name] === 'number') return _lhT[name]; } catch (_) {} return fb; }
  function isWater(b) { return b === _lhWater; }
  function isSoft(b) {
    if (!b) return true;
    if (_lhPL && _lhPL[b] === 1) return true;
    if (_lhLF && _lhLF[b]) return true;
    if (_lhLG && _lhLG[b]) return true;
    return b === _lhLog || b === _lhLeaves;
  }
  function isTree(b) {
    if (!b) return false;
    if (_lhLF && _lhLF[b]) return true;
    if (_lhLG && _lhLG[b]) return true;
    return b === _lhLog || b === _lhLeaves;
  }
  function isNaturalGround(b) {
    if (!b || b === _lhWater) return false;
    return b === _lhGrass || b === _lhDirt || b === _lhStone || b === _lhHeather ||
      b === _lhSand || b === _lhPeat || b === _lhGravel;
  }
  /* returns top solid block index; surface height = return + 1 */
  function groundTop(x, z) {
    x = x | 0; z = z | 0;
    if (!WD || x < 1 || z < 1 || x >= WW - 1 || z >= WDp - 1) return -1;
    for (var y = WH - 2; y > 1; y--) {
      var b = WD[IDX(x, y, z)];
      if (b && !isSoft(b)) return y;
    }
    return -1;
  }
  function surf(x, z) { var g = groundTop(x, z); return g < 0 ? -1 : g + 1; }
  function treeFree(cx, cz, rad) {
    for (var dx = -rad; dx <= rad; dx += 2) for (var dz = -rad; dz <= rad; dz += 2) {
      var g = groundTop(cx + dx, cz + dz); if (g < 1) continue;
      for (var dy = 1; dy <= 6; dy++) if (isTree(getBlock(cx + dx, g + dy, cz + dz))) return false;
    }
    return true;
  }

  /* ---------------- castles (read-only) ---------------- */
  function readCastles() {
    var out = [];
    try {
      var cs = gv('g9castles') || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c && c.length >= 3 && isFinite(+c[1]) && isFinite(+c[2])) {
          var k = String(c[0] || '');
          out.push({ k: k, x: +c[1], z: +c[2], r: k === 'citadel' ? 38 : 30 });
        }
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && typeof WIN.__gb6.blackC === 'function' ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && isFinite(+bc[1])) {
        var has = false; for (var j = 0; j < out.length; j++) if (out[j].k === 'black') has = true;
        if (!has) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 32 });
      }
    } catch (_) {}
    return out;
  }
  function castleClear(cs, x, z) {
    var best = Infinity;
    for (var i = 0; i < cs.length; i++) { var d = Math.hypot(x - cs[i].x, z - cs[i].z) - cs[i].r; if (d < best) best = d; }
    return best;
  }

  /* existing landmark positions (read-only) so new features never overlap them */
  function readLandmarkSpots() {
    var out = [];
    try {
      var api = WIN.__landmarks350 || WIN.__landmarks347;
      if (api && typeof api.stats === 'function') {
        var st = api.stats();
        if (st && st.landmarks) for (var i = 0; i < st.landmarks.length; i++) out.push([st.landmarks[i].x, st.landmarks[i].z]);
      }
    } catch (_) {}
    return out;
  }

  /* ---------------- visibility environment ---------------- */
  function hiddenReason() {
    try { var DM = gv('DIM'); if (DM && DM.cur) return 'dimension'; } catch (_) {}
    try { if (WIN.DIM && WIN.DIM.cur) return 'dimension'; } catch (_) {}
    try { if (WIN.__tbox && WIN.__tbox.inside) return 'tardis'; } catch (_) {}
    try { if (WIN.__tardisDim347 && WIN.__tardisDim347.active) return 'tardis'; } catch (_) {}
    try { if (WIN.__cityMode || WIN.__inCity || gv('cityGen')) return 'city'; } catch (_) {}
    try { if (WIN.__uw) return 'underwater'; } catch (_) {}
    try { if (WIN.__chunkUnload338 && WIN.__chunkUnload338.active) return 'chunk'; } catch (_) {}
    var pl = getPlayer();
    if (pl && isFinite(pl.y) && pl.y < -10) return 'underground';
    var ck = 0;
    try { var a = gv('caveK'); if (typeof a === 'number') ck = Math.max(ck, a); } catch (_) {}
    try { var b = gv('caveL'); if (typeof b === 'number') ck = Math.max(ck, b); } catch (_) {}
    if (ck > 0.68) return 'cave';
    return '';
  }

  /* ---------------- procedural textures (256x256 max, cached) ---------------- */
  var TEX = null;
  function mkCanvas(s) { var c = WIN.document.createElement('canvas'); c.width = s; c.height = s; return c; }
  function finishTex(c, color, repeat) {
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    t.anisotropy = 4;
    if (color && typeof THREE.sRGBEncoding !== 'undefined') t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }
  function buildGranite() {
    var S = 256, ca = mkCanvas(S), g = ca.getContext('2d'), cb = mkCanvas(S), b = cb.getContext('2d');
    g.fillStyle = '#4d514c'; g.fillRect(0, 0, S, S);
    b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
    for (var i = 0; i < 5200; i++) {
      var x = hsh(i, 1, 3601) * S, y = hsh(i, 2, 3602) * S, r = 0.6 + hsh(i, 3, 3603) * 2.2, k = hsh(i, 4, 3604);
      var col = k < 0.34 ? 'rgba(34,37,35,' : (k < 0.7 ? 'rgba(122,124,116,' : 'rgba(150,140,124,');
      g.fillStyle = col + (0.18 + k * 0.3).toFixed(2) + ')';
      g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
      b.fillStyle = k < 0.5 ? 'rgba(70,70,70,0.35)' : 'rgba(190,190,190,0.35)';
      b.beginPath(); b.arc(x, y, r, 0, 6.2832); b.fill();
    }
    /* bedding strata + cleavage fissures */
    for (var s = 0; s < 9; s++) {
      var yy = 14 + s * 27 + hsh(s, 5, 3605) * 10;
      g.strokeStyle = 'rgba(28,30,29,0.28)'; g.lineWidth = 1 + hsh(s, 6, 3606) * 1.4;
      b.strokeStyle = 'rgba(50,50,50,0.5)'; b.lineWidth = g.lineWidth;
      g.beginPath(); b.beginPath();
      for (var xx = 0; xx <= S; xx += 8) { var yv = yy + Math.sin(xx * 0.05 + s) * 3; if (xx === 0) { g.moveTo(xx, yv); b.moveTo(xx, yv); } else { g.lineTo(xx, yv); b.lineTo(xx, yv); } }
      g.stroke(); b.stroke();
    }
    for (var f = 0; f < 14; f++) {
      var fx = hsh(f, 7, 3607) * S, fy = hsh(f, 8, 3608) * S, fl = 18 + hsh(f, 9, 3609) * 40, fa = hsh(f, 10, 3610) * 3.14;
      g.strokeStyle = 'rgba(22,24,23,0.45)'; g.lineWidth = 1.2; b.strokeStyle = 'rgba(30,30,30,0.7)'; b.lineWidth = 1.6;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); g.stroke();
      b.beginPath(); b.moveTo(fx, fy); b.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); b.stroke();
    }
    /* damp moss creeping from the bottom (canvas bottom = v 0) */
    for (var m = 0; m < 900; m++) {
      var mx = hsh(m, 11, 3611) * S, t = hsh(m, 12, 3612); var my = S - Math.pow(t, 1.7) * S * 0.42;
      var mr = 1.5 + hsh(m, 13, 3613) * 4.5, mk = hsh(m, 14, 3614);
      g.fillStyle = mk < 0.5 ? 'rgba(58,78,40,0.42)' : 'rgba(84,104,52,0.36)';
      g.beginPath(); g.arc(mx, my, mr, 0, 6.2832); g.fill();
    }
    /* pale lichen rosettes on the upper stone */
    for (var l = 0; l < 70; l++) {
      var lx = hsh(l, 15, 3615) * S, ly = hsh(l, 16, 3616) * S * 0.6, lr = 2 + hsh(l, 17, 3617) * 5;
      g.fillStyle = hsh(l, 18, 3618) < 0.5 ? 'rgba(168,172,140,0.30)' : 'rgba(140,150,112,0.26)';
      g.beginPath(); g.arc(lx, ly, lr, 0, 6.2832); g.fill();
    }
    return { map: finishTex(ca, true, false), bump: finishTex(cb, false, false) };
  }
  function buildCurtainTex() {
    var S = 256, c = mkCanvas(S), g = c.getContext('2d');
    g.clearRect(0, 0, S, S);
    /* base teal-slate translucent sheet */
    var grd = g.createLinearGradient(0, 0, S, 0);
    grd.addColorStop(0, 'rgba(150,190,196,0.0)'); grd.addColorStop(0.08, 'rgba(120,168,176,0.62)');
    grd.addColorStop(0.5, 'rgba(96,146,158,0.55)'); grd.addColorStop(0.92, 'rgba(120,168,176,0.62)'); grd.addColorStop(1, 'rgba(150,190,196,0.0)');
    g.fillStyle = grd; g.fillRect(0, 0, S, S);
    /* vertical falling streaks */
    for (var i = 0; i < 120; i++) {
      var x = hsh(i, 1, 3701) * S, w = 1 + hsh(i, 2, 3702) * 4, y0 = hsh(i, 3, 3703) * S, len = 30 + hsh(i, 4, 3704) * 120;
      var white = hsh(i, 5, 3705) < 0.55;
      g.fillStyle = white ? 'rgba(240,248,250,' + (0.25 + hsh(i, 6, 3706) * 0.45).toFixed(2) + ')' : 'rgba(60,104,118,' + (0.2 + hsh(i, 7, 3707) * 0.3).toFixed(2) + ')';
      g.fillRect(x, y0, w, len);
      g.fillRect(x, y0 - S, w, len); /* wrap vertically for seamless scroll */
      g.fillRect(x, y0 + S, w, len);
    }
    /* foam flecks */
    for (var f = 0; f < 420; f++) {
      var fx = 8 + hsh(f, 8, 3708) * (S - 16), fy = hsh(f, 9, 3709) * S, fr = 0.8 + hsh(f, 10, 3710) * 2.4;
      g.fillStyle = 'rgba(255,255,255,' + (0.2 + hsh(f, 11, 3711) * 0.5).toFixed(2) + ')';
      g.beginPath(); g.ellipse(fx, fy, fr * 0.7, fr * 1.8, 0, 0, 6.2832); g.fill();
    }
    var t = finishTex(c, true, true);
    return t;
  }
  function buildSoftTex(kind) {
    var S = 128, c = mkCanvas(S), g = c.getContext('2d');
    g.clearRect(0, 0, S, S);
    if (kind === 'shaft') {
      /* vertical beam: bright at top, fading down, feathered sides */
      var img = g.createImageData(S, S);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var u = (x + 0.5) / S, v = (y + 0.5) / S; /* v=0 bottom in GL after flip? canvas top row = v 1 */
        var side = Math.sin(Math.PI * u); side = side * side;
        var along = Math.pow(1 - v, 0.8) * Math.min(1, v * 6 + 0.15);
        var a = side * along;
        var o = (y * S + x) * 4;
        img.data[o] = 255; img.data[o + 1] = 226; img.data[o + 2] = 176; img.data[o + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
    } else {
      var im2 = g.createImageData(S, S);
      for (var yy = 0; yy < S; yy++) for (var xx = 0; xx < S; xx++) {
        var uu = (xx + 0.5) / S * 2 - 1, vv = (yy + 0.5) / S * 2 - 1;
        var rr = Math.sqrt(uu * uu + vv * vv);
        var aa = clamp(1 - rr, 0, 1); aa = aa * aa * (3 - 2 * aa);
        var n = 0.78 + 0.22 * Math.sin(uu * 9.0 + vv * 4.0) * Math.cos(vv * 7.0 - uu * 3.0);
        var oo = (yy * S + xx) * 4;
        if (kind === 'smoke') { im2.data[oo] = 196; im2.data[oo + 1] = 198; im2.data[oo + 2] = 200; }
        else { im2.data[oo] = 226; im2.data[oo + 1] = 234; im2.data[oo + 2] = 236; }
        im2.data[oo + 3] = Math.round(aa * n * 255);
      }
      g.putImageData(im2, 0, 0);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    if (typeof THREE.sRGBEncoding !== 'undefined') t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }
  function ensureTex() {
    if (TEX) return TEX;
    TEX = { granite: buildGranite(), curtain: buildCurtainTex(), mist: buildSoftTex('mist'), smoke: buildSoftTex('smoke'), shaft: buildSoftTex('shaft') };
    return TEX;
  }

  /* ---------------- geometry builder (world-space merged) ---------------- */
  function MB() { this.p = []; this.u = []; this.c = []; this.n = []; }
  MB.prototype.tri = function (a, b, c, ua, ub, uc, col, nrm) {
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    for (var i = 0; i < 3; i++) { this.c.push(col[0], col[1], col[2]); if (nrm) this.n.push(nrm[0], nrm[1], nrm[2]); }
  };
  MB.prototype.quad = function (a, b, c, d, uvs, col, nrm) {
    this.tri(a, b, c, uvs[0], uvs[1], uvs[2], col, nrm);
    this.tri(a, c, d, uvs[0], uvs[2], uvs[3], col, nrm);
  };
  MB.prototype.geo = function (withNormals) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    if (withNormals && this.n.length === this.p.length) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    else g.computeVertexNormals();
    return g;
  };
  MB.prototype.count = function () { return this.p.length / 9; };

  /* oriented box: centre (cx,cy,cz), half sizes, yaw about Y, optional tilt, per-face shade, jitter */
  function addBox(mb, cx, cy, cz, hx, hy, hz, yaw, col, opt) {
    opt = opt || {};
    var cs = Math.cos(yaw), sn = Math.sin(yaw);
    var tilt = opt.tilt || 0, tax = opt.tiltAxis || 0;
    var seed = opt.seed || 1, jit = opt.jit || 0;
    function P(lx, ly, lz, vi) {
      if (jit) {
        lx += (hsh(vi, seed, 11) - 0.5) * jit; ly += (hsh(vi, seed, 12) - 0.5) * jit * 0.6; lz += (hsh(vi, seed, 13) - 0.5) * jit;
      }
      if (tilt) { var y2 = ly * Math.cos(tilt) - (tax ? lx : lz) * Math.sin(tilt); var o2 = ly * Math.sin(tilt) + (tax ? lx : lz) * Math.cos(tilt); ly = y2; if (tax) lx = o2; else lz = o2; }
      return [cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs];
    }
    var V = [
      P(-hx, -hy, -hz, 1), P(hx, -hy, -hz, 2), P(hx, -hy, hz, 3), P(-hx, -hy, hz, 4),
      P(-hx, hy, -hz, 5), P(hx, hy, -hz, 6), P(hx, hy, hz, 7), P(-hx, hy, hz, 8)
    ];
    var faces = [
      [4, 5, 6, 7, 1.12], [0, 3, 2, 1, 0.55], [3, 7, 6, 2, 0.92], [1, 0, 4, 5, 0.80], [2, 6, 7, 3, 0.86], [0, 1, 5, 4, 0.74]
    ];
    var uvS = 0.42;
    for (var f = 0; f < 6; f++) {
      var F = faces[f], sh = F[4] * (opt.shade || 1);
      var a = V[F[0]], b = V[F[1]], c = V[F[2]], d = V[F[3]];
      var w = Math.hypot(b[0] - a[0], b[2] - a[2]) * uvS, h = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) * uvS;
      var ou = hsh(f, seed, 21) * 0.5, ov = 0.3 + hsh(f, seed, 22) * 0.3;
      mb.quad(a, b, c, d, [[ou, ov], [ou + w, ov], [ou + w, ov + h], [ou, ov + h]], [col[0] * sh, col[1] * sh, col[2] * sh]);
    }
  }
  /* irregular boulder: subdivided icosahedron displaced, flattened */
  function addBoulder(mb, cx, cy, cz, rx, ry, rz, yaw, col, seed, mossy) {
    var g = new THREE.IcosahedronGeometry(1, 1);
    var pos = g.attributes.position;
    var cs = Math.cos(yaw), sn = Math.sin(yaw);
    var verts = [];
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      var key = Math.round(x * 50) * 7 + Math.round(y * 50) * 131 + Math.round(z * 50) * 977;
      var n = 0.82 + hsh(key, seed, 31) * 0.34;
      var lx = x * rx * n, ly = y * ry * n, lz = z * rz * n;
      if (ly < -ry * 0.55) ly = -ry * 0.55 - (ly + ry * 0.55) * 0.3;
      verts.push([cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs, y]);
    }
    for (var t = 0; t < verts.length; t += 3) {
      var a = verts[t], b = verts[t + 1], c = verts[t + 2];
      var up = (a[3] + b[3] + c[3]) / 3;
      var sh = 0.72 + 0.34 * clamp(up * 0.5 + 0.5, 0, 1);
      var moss = mossy ? clamp(up * 0.9 + 0.25, 0, 1) * 0.55 : 0;
      var cc = [col[0] * sh * (1 - moss) + 0.30 * moss, col[1] * sh * (1 - moss) + 0.40 * moss, col[2] * sh * (1 - moss) + 0.20 * moss];
      mb.tri(a, b, c, [a[0] * 0.4, a[1] * 0.4], [b[0] * 0.4, b[1] * 0.4], [c[0] * 0.4, c[1] * 0.4], cc);
    }
    g.dispose();
  }

  var GRAN = [0.92, 0.93, 0.90];
  var GRAN_WET = [0.62, 0.66, 0.66];
  var FLAG = [0.80, 0.80, 0.78];

  /* ---------------- world placement state ---------------- */
  var root = null, meshes = [], geos = [], mats = [];
  var curtainMesh = null, plumeMesh = null, mistMesh = null, shaftMesh = null, graniteMesh = null, emberMesh = null;
  var mistBase = [], plumeBase = [], smokeInfo = [];
  var placed = [], castles = [], lmSpots = [], SX = 0, SZ = 0, SEA = 41, WSEED = 0;
  var preview = null;

  function clearRoot() {
    var sc = getScene();
    for (var i = 0; i < meshes.length; i++) { if (root && meshes[i].parent === root) root.remove(meshes[i]); }
    for (var g = 0; g < geos.length; g++) { try { geos[g].dispose(); } catch (_) {} }
    for (var m = 0; m < mats.length; m++) { try { mats[m].dispose(); } catch (_) {} }
    meshes = []; geos = []; mats = [];
    if (root && sc && root.parent === sc) sc.remove(root);
    root = null; curtainMesh = plumeMesh = mistMesh = shaftMesh = graniteMesh = emberMesh = null;
    mistBase = []; plumeBase = []; smokeInfo = [];
    STATE.built = 0; STATE.drawCalls = 0; STATE.instanceCount = 0; STATE.landmarks = [];
    STATE.counts = { waterfalls: 0, bothies: 0, mistBanks: 0, sunShafts: 0, mileposts: 0 };
  }

  function spawnOrigin() {
    try { var gs = gv('g9spawn'); if (gs && gs.length >= 3 && isFinite(gs[0])) return [Math.floor(gs[0]), Math.floor(gs[2])]; } catch (_) {}
    var pl = getPlayer();
    if (pl && isFinite(pl.x)) return [Math.floor(pl.x), Math.floor(pl.z)];
    return [Math.floor(WW * 0.5), Math.floor(WDp * 0.5)];
  }

  function worldKey() {
    var seed = gv('gSeed'); if (typeof seed !== 'number') seed = 0;
    var s0 = getBlock(Math.floor(WW * 0.5), Math.min(WH - 2, 40), Math.floor(WDp * 0.5));
    var s1 = getBlock(Math.floor(WW * 0.25), Math.min(WH - 2, 35), Math.floor(WDp * 0.75));
    return WW + 'x' + WH + 'x' + WDp + ':' + seed + ':' + s0 + ':' + s1 + ':' + (getWorld() ? getWorld().length : 0);
  }

  var minSpawn = Infinity, minCastle = Infinity;
  function record(type, x, y, z, extra) {
    placed.push([x, z]);
    var e = { type: type, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) };
    if (extra) for (var k in extra) e[k] = extra[k];
    STATE.landmarks.push(e);
    var ds = Math.hypot(x - SX, z - SZ); if (ds < minSpawn) minSpawn = ds;
    var dc = castleClear(castles, x, z); if (dc < minCastle) minCastle = dc;
  }
  function farPlaced(x, z, dmin) { for (var i = 0; i < placed.length; i++) if (Math.hypot(x - placed[i][0], z - placed[i][1]) < dmin) return false; return true; }
  function farLandmarks(x, z, dmin) { for (var i = 0; i < lmSpots.length; i++) if (Math.hypot(x - lmSpots[i][0], z - lmSpots[i][1]) < dmin) return false; return true; }
  function inBounds(x, z, m) { return x >= m && z >= m && x < WW - m && z < WDp - m; }

  /* ---------------- paths (same deterministic curves as glx-terrain-paths-335) ---------------- */
  function curve(ax, az, bx, bz, ph) {
    var L = Math.hypot(bx - ax, bz - az); if (L < 1) return [];
    var N = Math.max(4, Math.ceil(L)), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, pts = [];
    var amp = Math.min(22, L * 0.1);
    for (var t = 0; t <= N; t++) { var f = t / N, tap = Math.sin(Math.PI * f), off = tap * (amp * Math.sin(f * 6.283 * 0.9 + ph) + amp * 0.4 * Math.sin(f * 6.283 * 2.3 + ph * 1.7)); pts.push([ax + ux * t + nx * off, az + uz * t + nz * off]); }
    for (var p = 0; p < 3; p++) for (var i = 1; i < pts.length - 1; i++) { pts[i][0] = (pts[i - 1][0] + pts[i][0] * 2 + pts[i + 1][0]) / 4; pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; }
    return pts;
  }
  var PATHS = [];
  function buildPathList() {
    PATHS = [];
    var sx = SX + 0.5, sz = SZ + 0.5, ph = 0.7;
    for (var i = 0; i < castles.length; i++) {
      var c = castles[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 14) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L;
      var pts = curve(sx + ux * 4, sz + uz * 4, c.x - ux * (c.r + 3), c.z - uz * (c.r + 3), ph += 1.3);
      if (pts.length > 1) PATHS.push(pts);
    }
    var spots = [[-16, 4], [13, -9], [17, 6], [11, 16]];
    for (var j = 0; j < spots.length; j++) {
      var tx = sx + spots[j][0], tz = sz + spots[j][1];
      if (!inBounds(tx, tz, 3) || castleClear(castles, tx, tz) < 2) continue;
      var p2 = curve(sx, sz, tx, tz, ph += 0.9);
      if (p2.length > 1) PATHS.push(p2);
    }
  }
  function distToPaths(x, z) {
    var best = Infinity;
    for (var p = 0; p < PATHS.length; p++) {
      var pts = PATHS[p];
      for (var i = 0; i < pts.length; i++) { var d = Math.hypot(x - pts[i][0], z - pts[i][1]); if (d < best) best = d; }
    }
    return best;
  }

  /* ---------------- Feature 1: waterfalls ---------------- */
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function findWaterfalls() {
    var cands = [];
    var step = 3;
    for (var x = 6; x < WW - 6; x += step) for (var z = 6; z < WDp - 6; z += step) {
      var ds = Math.hypot(x - SX, z - SZ);
      if (ds < 30) continue;
      if (castleClear(castles, x, z) < 22) continue;
      var hi = groundTop(x, z);
      if (hi < 0 || isWater(getBlock(x, hi, z))) continue;
      for (var di = 0; di < 4; di++) {
        var dx = DIRS[di][0], dz = DIRS[di][1];
        var bestDrop = 0, bestK = 0, lowY = 0;
        for (var k = 2; k <= 4; k++) {
          var lo = groundTop(x + dx * k, z + dz * k);
          if (lo < 0) continue;
          var drop = hi - lo;
          if (drop > bestDrop) { bestDrop = drop; bestK = k; lowY = lo; }
        }
        if (bestDrop < 4 || bestDrop > 14) continue;
        /* the lip must actually be an edge: first step ahead already lower */
        var s1 = groundTop(x + dx, z + dz);
        if (s1 > hi - 1) continue;
        /* downstream keeps low for a plunge pool */
        var s5 = groundTop(x + dx * (bestK + 2), z + dz * (bestK + 2));
        if (s5 < 0 || s5 > lowY + 1) continue;
        var nearWater = 0;
        for (var wx = -6; wx <= 6 && !nearWater; wx += 2) for (var wz = -6; wz <= 6; wz += 2) {
          var gx = x + dx * bestK + wx, gz = z + dz * bestK + wz, gg = groundTop(gx, gz);
          if (gg >= 0 && isWater(getBlock(gx, gg, gz))) { nearWater = 1; break; }
        }
        var score = bestDrop * 1.2 + nearWater * 4 + (lowY <= SEA ? 2 : 0) - Math.abs(ds - 70) * 0.02 + hsh(x, z, 3801) * 0.8;
        cands.push({ x: x, z: z, dx: dx, dz: dz, hi: hi, lo: lowY, k: bestK, drop: bestDrop, score: score });
      }
    }
    cands.sort(function (a, b) { return b.score - a.score; });
    var out = [];
    for (var c = 0; c < cands.length && out.length < 3; c++) {
      var cd = cands[c];
      var ok = true;
      for (var o = 0; o < out.length; o++) if (Math.hypot(cd.x - out[o].x, cd.z - out[o].z) < 40) ok = false;
      if (!ok || !farLandmarks(cd.x, cd.z, 12)) continue;
      if (Math.hypot(cd.x - SX, cd.z - SZ) < 28) continue;
      out.push(cd);
    }
    return out;
  }

  function buildWaterfall(gb, cb, pb, wf, idx) {
    var dx = wf.dx, dz = wf.dz;
    var px = -dz, pz = dx; /* perpendicular */
    var topY = wf.hi + 1, botY = wf.lo + 1;
    var lx = wf.x + 0.5, lz = wf.z + 0.5; /* lip cell centre */
    var yaw = Math.atan2(dx, dz); /* local +Z -> (dx, dz) */
    var W2 = 1.7; /* half width of the fall */
    var drop = topY - botY;
    /* lip shelf: wet dark slab jutting over the edge */
    addBox(gb, lx + dx * 0.55, topY - 0.18, lz + dz * 0.55, W2 + 0.5, 0.32, 0.95, yaw, GRAN_WET, { seed: 100 + idx, jit: 0.08 });
    /* side cheeks */
    for (var s = -1; s <= 1; s += 2) {
      var chx = lx + px * s * (W2 + 0.55) + dx * 0.3, chz = lz + pz * s * (W2 + 0.55) + dz * 0.3;
      var cg = surf(Math.floor(chx), Math.floor(chz)); if (cg < 0) cg = topY;
      var cheekTop = Math.max(cg, topY) + 0.55;
      addBoulder(gb, chx, (cheekTop + topY - 2.2) * 0.5, chz, 0.95, (cheekTop - (topY - 2.2)) * 0.5, 1.05, yaw + s * 0.3, GRAN, 110 + idx * 3 + s, true);
    }
    /* cliff face backing rocks down the drop (hides gaps, wet dark) */
    var steps = Math.max(2, Math.round(drop / 1.6));
    for (var r = 0; r < steps; r++) {
      var f = (r + 0.5) / steps;
      var ry = topY - 0.4 - f * (drop - 0.2);
      for (var q = -1; q <= 1; q++) {
        var bx = lx + dx * (0.15 + f * 0.35) + px * q * 1.25, bz = lz + dz * (0.15 + f * 0.35) + pz * q * 1.25;
        addBoulder(gb, bx, ry, bz, 0.95, 1.05, 0.7, yaw + hsh(r, q + 3, 120 + idx) * 0.6, GRAN_WET, 130 + r * 3 + q + idx, q !== 0);
      }
    }
    /* plunge pool centre */
    var poolX = lx + dx * (wf.k + 0.6), poolZ = lz + dz * (wf.k + 0.6);
    var poolG = surf(Math.floor(poolX), Math.floor(poolZ)); if (poolG < 0) poolG = botY;
    var poolWater = isWater(getBlock(Math.floor(poolX), groundTop(Math.floor(poolX), Math.floor(poolZ)), Math.floor(poolZ)));
    var poolTop = poolWater ? Math.max(poolG, SEA) : poolG;
    /* plunge boulders ringing the pool, sunk 1.5 deep */
    for (var b = 0; b < 7; b++) {
      var a = -1.25 + (b / 6) * 2.5 + Math.PI * 0; /* arc on downstream side */
      var ang = Math.atan2(dx, dz) + (-1.35 + (b / 6) * 2.7);
      var rr = 2.3 + hsh(b, idx, 140) * 0.7;
      var bx2 = poolX + Math.sin(ang) * rr, bz2 = poolZ + Math.cos(ang) * rr;
      var bg = surf(Math.floor(bx2), Math.floor(bz2)); if (bg < 0) bg = poolTop;
      var bs = 0.55 + hsh(b, idx, 141) * 0.55;
      addBoulder(gb, bx2, bg + bs * 0.35 - 0.25, bz2, bs * 1.2, bs * 0.85, bs, hsh(b, idx, 142) * 3, GRAN, 150 + b + idx * 9, true);
    }
    /* foundation skirt under lip: buried column so nothing floats */
    addBox(gb, lx - dx * 0.6, topY - 1.6, lz - dz * 0.6, W2 + 0.3, 1.3, 0.8, yaw, GRAN, { seed: 160 + idx, jit: 0.05 });

    /* water curtain: from lip front edge down to pool, slightly tilted outward */
    var cx0 = lx + dx * 1.45, cz0 = lz + dz * 1.45;
    var cx1 = poolX - dx * 0.2, cz1 = poolZ - dz * 0.2;
    var yTop = topY + 0.02, yBot = poolTop - 0.05;
    var hw = W2 * 0.92;
    function curtainLayer(off, tint, vScale, uOff) {
      var ax = cx0 + dx * off, az = cz0 + dz * off, bx = cx1 + dx * off, bz = cz1 + dz * off;
      var A = [ax - px * hw, yTop, az - pz * hw], B = [ax + px * hw, yTop, az + pz * hw];
      var C = [bx + px * hw * 1.12, yBot, bz + pz * hw * 1.12], Dd = [bx - px * hw * 1.12, yBot, bz - pz * hw * 1.12];
      var vl = (yTop - yBot) * vScale;
      cb.quad(Dd, C, B, A, [[uOff, 0], [uOff + 1, 0], [uOff + 1, vl], [uOff, vl]], tint, [dx, 0.25, dz]);
    }
    curtainLayer(0.0, [0.62, 0.80, 0.84], 0.16, 0.0);
    curtainLayer(0.09, [1.0, 1.0, 1.0], 0.22, 0.37);
    /* foam splash ring at the plunge pool */
    var fr = 1.9;
    var fy = poolTop + 0.06;
    cb.quad([poolX - fr, fy, poolZ - fr], [poolX + fr, fy, poolZ - fr], [poolX + fr, fy, poolZ + fr], [poolX - fr, fy, poolZ + fr],
      [[0.0, 0.0], [0.5, 0.0], [0.5, 0.12], [0.0, 0.12]], [0.95, 0.98, 1.0], [0, 1, 0]);

    /* plunge mist plumes: crossed soft vertical strips */
    for (var m = 0; m < 3; m++) {
      var ma = (m / 3) * Math.PI + idx;
      var mx = poolX + (hsh(m, idx, 170) - 0.5) * 1.2, mz = poolZ + (hsh(m, idx, 171) - 0.5) * 1.2;
      plumeBase.push({ x: mx, y: poolTop + 0.1, z: mz, a: ma, w: 2.6 + m * 0.5, h: 2.8 + m * 0.6, phase: hsh(m, idx, 172) * 6.28, kind: 'plume' });
    }
    record('waterfall', lx + dx * 1.5, topY - drop * 0.5, lz + dz * 1.5, { top: topY, bottom: poolTop, drop: drop, viewX: +(poolX + dx * 9).toFixed(1), viewZ: +(poolZ + dz * 9).toFixed(1) });
  }

  /* ---------------- Feature 2: bothy / sheiling ruins ---------------- */
  function findBothies() {
    var out = [];
    for (var i = 0; i < 420 && out.length < 2; i++) {
      var ang = hsh(WSEED + 5, i, 3901) * Math.PI * 2;
      var dist = 38 + hsh(WSEED + 5, i, 3902) * Math.min(90, Math.max(30, Math.min(WW, WDp) * 0.38));
      var x = Math.floor(SX + Math.cos(ang) * dist), z = Math.floor(SZ + Math.sin(ang) * dist);
      if (!inBounds(x, z, 10)) continue;
      if (Math.hypot(x - SX, z - SZ) < 36) continue;
      if (castleClear(castles, x, z) < 20) continue;
      if (!farPlaced(x, z, 22) || !farLandmarks(x, z, 14)) continue;
      if (distToPaths(x + 0.5, z + 0.5) < 5) continue;
      var mn = 999, mx = -999, bad = false;
      for (var ddx = -3; ddx <= 3 && !bad; ddx++) for (var ddz = -3; ddz <= 3; ddz++) {
        var g = groundTop(x + ddx, z + ddz);
        if (g < 0) { bad = true; break; }
        if (!isNaturalGround(getBlock(x + ddx, g, z + ddz))) { bad = true; break; }
        if (g < mn) mn = g; if (g > mx) mx = g;
      }
      if (bad || mn <= SEA || mx - mn > 2) continue;
      if (i < 320 && !treeFree(x, z, 4)) continue;
      out.push({ x: x, z: z, minG: mn, maxG: mx, yaw: hsh(i, 3, 3903) * Math.PI * 2 });
    }
    return out;
  }

  function buildBothy(gb, eb, bt, idx) {
    var yaw = bt.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw);
    var ox = bt.x + 0.5, oz = bt.z + 0.5;
    var floorY = bt.maxG + 1; /* floor sits on the highest ground of the footprint */
    var baseY = bt.minG + 1 - 1.5; /* foundation skirt 1.5 deep */
    function W_(lx, lz) { return [ox + lx * cs + lz * sn, oz - lx * sn + lz * cs]; }
    function box(lx, ly, lz, hx, hy, hz, col, seed, jit) { var p = W_(lx, lz); addBox(gb, p[0], ly, p[1], hx, hy, hz, yaw, col, { seed: seed, jit: jit || 0.03 }); }
    var HX = 3.0, HZ = 2.2, T = 0.32;
    var wallTop = floorY + 2.3;
    /* foundation + flagstone floor */
    box(0, (baseY + floorY - 0.08) * 0.5, 0, HX + 0.25, (floorY - 0.08 - baseY) * 0.5, HZ + 0.25, [0.7, 0.72, 0.68], 200 + idx, 0.02);
    for (var fx = -2; fx <= 2; fx++) for (var fz = -1; fz <= 1; fz++) {
      var fw = 0.56, fd = 0.66;
      box(fx * 1.14 + (fz & 1) * 0.1, floorY - 0.02, fz * 1.36, fw, 0.07, fd, [FLAG[0] * (0.9 + hsh(fx, fz, 210) * 0.18), FLAG[1] * (0.9 + hsh(fx, fz, 211) * 0.18), FLAG[2] * (0.9 + hsh(fx + 1, fz, 212) * 0.18)], 220 + fx * 5 + fz, 0.015);
    }
    /* dry-stane courses: stones laid in rows with staggered joints */
    var course = 0.46;
    function wallRun(axis, fixed, from, to, gaps) {
      var rows = Math.floor((wallTop - floorY) / course);
      for (var r = 0; r < rows; r++) {
        var y0 = floorY + r * course;
        var stag = (r & 1) ? 0.38 : 0;
        var s = from - stag;
        var k = 0;
        while (s < to - 0.05) {
          var len = 0.55 + hsh(r, k + idx * 17, 230 + (axis === 'x' ? 0 : 1)) * 0.45;
          var a0 = Math.max(from, s), a1 = Math.min(to, s + len - 0.04);
          s += len; k++;
          if (a1 - a0 < 0.18) continue;
          var mid = (a0 + a1) * 0.5;
          var skip = false;
          for (var gi = 0; gi < gaps.length; gi++) {
            var gp = gaps[gi];
            if (mid > gp.a && mid < gp.b && y0 + course * 0.5 < floorY + gp.h && y0 + course > floorY + gp.y0 - 0.01) skip = true;
          }
          /* broken / stepped roofline on the top course */
          if (r === rows - 1 && hsh(r, k, 240 + idx) < 0.35) skip = true;
          if (skip) continue;
          var hgt = course * 0.5 - 0.015;
          var shade = 0.86 + hsh(r, k, 250 + idx) * 0.22;
          var col = [GRAN[0] * shade, GRAN[1] * shade, GRAN[2] * shade];
          if (axis === 'x') box(mid, y0 + course * 0.5, fixed, (a1 - a0) * 0.5, hgt, T, col, 260 + r * 13 + k, 0.035);
          else box(fixed, y0 + course * 0.5, mid, T, hgt, (a1 - a0) * 0.5, col, 270 + r * 13 + k, 0.035);
        }
      }
    }
    /* long walls (along x) at z = +-HZ; front (+z) has doorway */
    wallRun('x', HZ, -HX, HX, [{ a: -0.62, b: 0.62, y0: 0, h: 1.95 }]);
    wallRun('x', -HZ, -HX, HX, []);
    /* gable ends (along z) at x = +-HX; +x has recessed window */
    wallRun('z', -HX, -HZ, HZ, []);
    wallRun('z', HX, -HZ, HZ, [{ a: -0.45, b: 0.45, y0: 0.95, h: 1.75 }]);
    /* gable triangles: stepped courses rising to the ridge */
    for (var e = -1; e <= 1; e += 2) {
      var steps = 4;
      for (var st = 0; st < steps; st++) {
        var half = HZ * (1 - (st + 0.5) / (steps + 0.6));
        var yy = wallTop + st * 0.42 + 0.2;
        var n = Math.max(1, Math.round(half / 0.45));
        for (var q = 0; q < n; q++) {
          if (st >= 2 && hsh(st, q + e, 280 + idx) < 0.3) continue; /* broken gable */
          var zz = -half + (q + 0.5) * (2 * half / n);
          box(e * HX, yy, zz, T, 0.2, half / n - 0.02, GRAN, 290 + st * 7 + q + e, 0.035);
        }
      }
    }
    /* carved doorway lintel + jamb stones */
    box(0, floorY + 2.06, HZ, 0.98, 0.17, T + 0.06, [0.98, 0.97, 0.92], 300 + idx, 0.01);
    box(-0.78, floorY + 0.98, HZ, 0.17, 0.98, T + 0.04, GRAN, 301 + idx, 0.02);
    box(0.78, floorY + 0.98, HZ, 0.17, 0.98, T + 0.04, GRAN, 302 + idx, 0.02);
    box(0, floorY + 0.04, HZ + 0.25, 0.95, 0.08, 0.32, FLAG, 303 + idx, 0.02); /* threshold slab */
    /* window sill + lintel */
    box(HX, floorY + 0.9, 0, T + 0.06, 0.08, 0.62, [0.95, 0.94, 0.9], 304 + idx, 0.01);
    box(HX, floorY + 1.84, 0, T + 0.05, 0.12, 0.64, [0.95, 0.94, 0.9], 305 + idx, 0.01);
    /* fallen stones outside */
    for (var rb = 0; rb < 5; rb++) {
      var ra = hsh(rb, idx, 310) * 6.28, rd = 3.6 + hsh(rb, idx, 311) * 1.4;
      var rp = W_(Math.cos(ra) * rd * 1.1, Math.sin(ra) * rd);
      var rg = surf(Math.floor(rp[0]), Math.floor(rp[1])); if (rg < 0) rg = floorY;
      addBoulder(gb, rp[0], rg + 0.12, rp[1], 0.38 + hsh(rb, idx, 312) * 0.25, 0.26, 0.34, ra, GRAN, 320 + rb, true);
    }
    /* peat-hearth: ring of stones + emissive embers */
    var hp = W_(-1.2, -0.9);
    for (var hs = 0; hs < 7; hs++) {
      var ha = (hs / 7) * 6.2832;
      addBoulder(gb, hp[0] + Math.cos(ha) * 0.52, floorY + 0.12, hp[1] + Math.sin(ha) * 0.52, 0.2, 0.15, 0.18, ha, GRAN, 330 + hs, false);
    }
    addBox(eb, hp[0], floorY + 0.1, hp[1], 0.36, 0.07, 0.36, yaw + 0.4, [1, 0.55, 0.2], { seed: 340 + idx });
    addBoulder(eb, hp[0] + 0.05, floorY + 0.2, hp[1] - 0.04, 0.2, 0.1, 0.18, 1.0, [1.0, 0.42, 0.12], 341 + idx, false);
    /* smoke wisps rising from the hearth through the open roof */
    for (var sw = 0; sw < 3; sw++) {
      smokeInfo.push({ x: hp[0], y: floorY + 0.5, z: hp[1], phase: sw / 3, idx: plumeBase.length });
      plumeBase.push({ x: hp[0], y: floorY + 0.5, z: hp[1], a: sw * 1.1, w: 0.9, h: 1.2, phase: sw / 3, kind: 'smoke' });
    }
    var vp = W_(0, 11);
    record('bothy_ruin', ox, floorY, oz, { yaw: +yaw.toFixed(2), viewX: +vp[0].toFixed(1), viewZ: +vp[1].toFixed(1) });
  }

  /* ---------------- Feature 5: mileposts (share granite draw) ---------------- */
  function buildMileposts(gb) {
    var built = 0;
    var targets = [];
    for (var p = 0; p < PATHS.length; p++) {
      var pts = PATHS[p];
      for (var f = 0; f < 3; f++) {
        var i = Math.floor(pts.length * (0.38 + f * 0.2));
        if (i < 1 || i >= pts.length - 1) continue;
        targets.push({ pts: pts, i: i, key: hsh(p, f, 4001) });
      }
    }
    targets.sort(function (a, b) { return a.key - b.key; });
    for (var t = 0; t < targets.length && built < 4; t++) {
      var tg = targets[t], P0 = tg.pts[tg.i], PA = tg.pts[tg.i - 1], PB = tg.pts[tg.i + 1];
      var tx = PB[0] - PA[0], tz = PB[1] - PA[1], tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      var side = hsh(t, 1, 4002) < 0.5 ? 1 : -1;
      var done = false;
      for (var attempt = 0; attempt < 2 && !done; attempt++) {
        var sd = attempt ? -side : side;
        var mx = P0[0] - tz * sd * 2.7, mz = P0[1] + tx * sd * 2.7;
        if (!inBounds(mx, mz, 4)) continue;
        if (Math.hypot(mx - SX, mz - SZ) < 24) continue;
        if (castleClear(castles, mx, mz) < 18) continue;
        if (!farPlaced(mx, mz, 9) || !farLandmarks(mx, mz, 8)) continue;
        if (distToPaths(mx, mz) < 2.2) continue;
        var g = groundTop(Math.floor(mx), Math.floor(mz));
        if (g < 0 || g + 1 <= SEA || !isNaturalGround(getBlock(Math.floor(mx), g, Math.floor(mz)))) continue;
        var gy = g + 1;
        var yaw = Math.atan2(-tz * sd, tx * sd); /* face toward the path */
        var cs = Math.cos(yaw), sn = Math.sin(yaw);
        /* buried footing */
        addBox(gb, mx, gy - 0.55, mz, 0.36, 0.6, 0.28, yaw, GRAN, { seed: 410 + t, jit: 0.03 });
        /* tapered shaft */
        addBox(gb, mx, gy + 0.62, mz, 0.27, 0.66, 0.19, yaw, GRAN, { seed: 420 + t, jit: 0.025 });
        /* rounded head */
        addBoulder(gb, mx, gy + 1.3, mz, 0.3, 0.2, 0.22, yaw, GRAN, 430 + t, true);
        /* chiseled directional bands on the path-facing side (+z local) */
        for (var bnd = 0; bnd < 2; bnd++) {
          var by = gy + 0.55 + bnd * 0.42;
          var off = 0.2;
          addBox(gb, mx + sn * off, by, mz + cs * off, 0.19, 0.045, 0.02, yaw, [0.42, 0.43, 0.41], { seed: 440 + bnd, jit: 0 });
        }
        /* small carved arrow notch */
        addBox(gb, mx + sn * 0.2, gy + 0.98, mz + cs * 0.2, 0.05, 0.05, 0.02, yaw, [0.40, 0.41, 0.39], { seed: 450, jit: 0 });
        record('milepost', mx, gy, mz, { viewX: +(P0[0]).toFixed(1), viewZ: +(P0[1]).toFixed(1) });
        built++; done = true;
      }
    }
    STATE.counts.mileposts = built;
  }

  /* ---------------- Feature 3: mist banks ---------------- */
  function findMistBanks() {
    var out = [];
    var sea = SEA;
    var step = 5;
    var cands = [];
    for (var x = 6; x < WW - 6; x += step) for (var z = 6; z < WDp - 6; z += step) {
      var g = groundTop(x, z); if (g < 0) continue;
      var water = isWater(getBlock(x, g, z));
      var ds = Math.hypot(x - SX, z - SZ);
      if (ds < 24) continue;
      if (castleClear(castles, x, z) < 14) continue;
      if (water && g >= sea - 2) { cands.push({ x: x + 0.5, z: z + 0.5, y: sea, w: 1, s: hsh(x, z, 4101) + 0.5 }); continue; }
      if (!water && g + 1 <= sea + 3 && g + 1 > sea) {
        /* low valley hollow: neighbours not much lower, some higher around */
        var higher = 0;
        for (var d = 0; d < 4; d++) { var ng = groundTop(x + DIRS[d][0] * 7, z + DIRS[d][1] * 7); if (ng >= g + 3) higher++; }
        if (higher >= 1 && isNaturalGround(getBlock(x, g, z))) cands.push({ x: x + 0.5, z: z + 0.5, y: g + 1, w: 0, s: hsh(x, z, 4102) });
      }
    }
    cands.sort(function (a, b) { return b.s - a.s; });
    for (var c = 0; c < cands.length && out.length < 24; c++) {
      var cd = cands[c], ok = true;
      for (var o = 0; o < out.length; o++) if (Math.hypot(cd.x - out[o].x, cd.z - out[o].z) < 11) ok = false;
      if (ok) out.push(cd);
    }
    return out;
  }

  /* ---------------- build ---------------- */
  function build() {
    var sc = getScene();
    if (!sc || typeof THREE === 'undefined') return;
    clearRoot();
    WD = getWorld(); var dm = dims(); WW = dm.w; WH = dm.h; WDp = dm.d;
    if (!WD || !WW) return;
    SEA = seaLevel();
    WSEED = (typeof gv('gSeed') === 'number') ? gv('gSeed') : 0;
    var wk = worldKey();
    if (!STATE.lockedOrigin || STATE.worldKey !== wk) STATE.lockedOrigin = spawnOrigin();
    SX = STATE.lockedOrigin[0]; SZ = STATE.lockedOrigin[1];
    castles = readCastles();
    lmSpots = readLandmarkSpots();
    placed = []; minSpawn = Infinity; minCastle = Infinity;
    STATE.landmarks = [];
    buildPathList();
    var tx = ensureTex();

    root = new THREE.Group(); root.name = 'glxLivingHighlands360';
    var gb = new MB();

    /* waterfalls */
    var cb = new MB(), pb = new MB();
    plumeBase = [];
    var wfs = findWaterfalls();
    for (var i = 0; i < wfs.length; i++) buildWaterfall(gb, cb, pb, wfs[i], i);
    STATE.counts.waterfalls = wfs.length;

    /* bothies */
    var eb = new MB();
    var bts = findBothies();
    for (var b = 0; b < bts.length; b++) buildBothy(gb, eb, bts[b], b);
    STATE.counts.bothies = bts.length;

    /* mileposts */
    buildMileposts(gb);

    if (gb.count() > 0) {
      var gGeo = gb.geo(false);
      var gMat = new THREE.MeshLambertMaterial({ map: tx.granite.map, vertexColors: true });
      graniteMesh = new THREE.Mesh(gGeo, gMat);
      graniteMesh.name = 'lh360_granite';
      graniteMesh.frustumCulled = false;
      root.add(graniteMesh); meshes.push(graniteMesh); geos.push(gGeo); mats.push(gMat);
    }
    if (eb.count() > 0) {
      var eGeo = eb.geo(false);
      var eMat = new THREE.MeshLambertMaterial({ color: 0xff7a2a, emissive: 0xff5a10, emissiveIntensity: 1.0, vertexColors: true });
      emberMesh = new THREE.Mesh(eGeo, eMat);
      emberMesh.name = 'lh360_hearth_embers';
      emberMesh.frustumCulled = false;
      root.add(emberMesh); meshes.push(emberMesh); geos.push(eGeo); mats.push(eMat);
    }
    if (cb.count() > 0) {
      var cGeo = cb.geo(true);
      var cMat = new THREE.MeshBasicMaterial({ map: tx.curtain, vertexColors: true, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, fog: true });
      curtainMesh = new THREE.Mesh(cGeo, cMat);
      curtainMesh.name = 'lh360_waterfall_curtain';
      curtainMesh.frustumCulled = false; curtainMesh.renderOrder = 3;
      root.add(curtainMesh); meshes.push(curtainMesh); geos.push(cGeo); mats.push(cMat);
    }

    /* plumes + smoke: one mesh, positions rewritten on throttled ticks (no allocations) */
    if (plumeBase.length) {
      var pGeo = new THREE.BufferGeometry();
      var n = plumeBase.length * 12; /* 2 crossed quads */
      pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      var uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
      var uq = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
      for (var v = 0; v < n; v++) {
        uv[v * 2] = uq[(v % 6) * 2]; uv[v * 2 + 1] = uq[(v % 6) * 2 + 1];
        var smoke = plumeBase[Math.floor(v / 12)].kind === 'smoke';
        col[v * 3] = smoke ? 0.55 : 1; col[v * 3 + 1] = smoke ? 0.56 : 1; col[v * 3 + 2] = smoke ? 0.58 : 1;
      }
      pGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      var pMat = new THREE.MeshBasicMaterial({ map: tx.mist, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, fog: true });
      plumeMesh = new THREE.Mesh(pGeo, pMat);
      plumeMesh.name = 'lh360_plunge_mist_smoke';
      plumeMesh.frustumCulled = false; plumeMesh.renderOrder = 4;
      root.add(plumeMesh); meshes.push(plumeMesh); geos.push(pGeo); mats.push(pMat);
    }

    /* mist banks */
    var banks = findMistBanks();
    if (banks.length) {
      var mGeo = new THREE.PlaneGeometry(1, 1);
      mGeo.rotateX(-Math.PI / 2);
      var mMat = new THREE.MeshBasicMaterial({ map: tx.mist, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: true });
      mistMesh = new THREE.InstancedMesh(mGeo, mMat, banks.length);
      mistMesh.name = 'lh360_mist_banks';
      mistMesh.frustumCulled = false; mistMesh.renderOrder = 2;
      mistBase = [];
      for (var k = 0; k < banks.length; k++) {
        var bk = banks[k];
        mistBase.push({ x: bk.x, y: bk.y + 0.6 + hsh(k, 1, 4201) * 1.9, z: bk.z, sx: 12 + hsh(k, 2, 4202) * 9, sz: 7 + hsh(k, 3, 4203) * 6, a: hsh(k, 4, 4204) * 3.14, ph: hsh(k, 5, 4205) * 6.28 });
      }
      root.add(mistMesh); meshes.push(mistMesh); geos.push(mGeo); mats.push(mMat);
      STATE.counts.mistBanks = banks.length;
      STATE.instanceCount += banks.length;
    }

    /* sun shafts: 5 angled quads in a fan, positioned relative to the player each tick */
    {
      var sGeo = new THREE.BufferGeometry();
      var NS = 5;
      sGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 6 * 3), 3));
      var suv = new Float32Array(NS * 6 * 2);
      var sq = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
      for (var sv = 0; sv < NS * 6; sv++) { suv[sv * 2] = sq[(sv % 6) * 2]; suv[sv * 2 + 1] = sq[(sv % 6) * 2 + 1]; }
      sGeo.setAttribute('uv', new THREE.BufferAttribute(suv, 2));
      var sMat = new THREE.MeshBasicMaterial({ map: tx.shaft, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      shaftMesh = new THREE.Mesh(sGeo, sMat);
      shaftMesh.name = 'lh360_sun_shafts';
      shaftMesh.frustumCulled = false; shaftMesh.renderOrder = 5;
      shaftMesh.visible = false;
      root.add(shaftMesh); meshes.push(shaftMesh); geos.push(sGeo); mats.push(sMat);
      STATE.counts.sunShafts = NS;
    }

    sc.add(root);
    STATE.built = 1; STATE.builds++; STATE.worldKey = wk;
    STATE.minSpawnDist = isFinite(minSpawn) ? +minSpawn.toFixed(1) : null;
    STATE.minCastleClearance = isFinite(minCastle) ? +minCastle.toFixed(1) : null;
    animTime = 0;
    updateAnim(0);
    updateEnvironment(true);
  }

  /* ---------------- animation (throttled, zero allocations) ---------------- */
  var animTime = 0, lastAnimMs = 0, DUMMY = null;
  function writeQuadPair(arr, o, cx, cy, cz, ax, az, w, h, bx, bz) {
    /* two crossed vertical quads; (ax,az) and (bx,bz) horizontal axes */
    var hw = w * 0.5;
    var quads = [[ax, az], [bx, bz]];
    for (var q = 0; q < 2; q++) {
      var ux = quads[q][0] * hw, uz = quads[q][1] * hw;
      var x0 = cx - ux, z0 = cz - uz, x1 = cx + ux, z1 = cz + uz;
      var y0 = cy, y1 = cy + h;
      var pts = [x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0];
      for (var i = 0; i < 18; i++) arr[o++] = pts[i];
    }
    return o;
  }
  function updateAnim(dt) {
    animTime += dt;
    var t = animTime;
    if (curtainMesh && TEX) {
      var off = -((t * 0.55) % 1);
      TEX.curtain.offset.y = off;
      STATE.curtainOffset = +off.toFixed(4);
    }
    if (plumeMesh) {
      var arr = plumeMesh.geometry.attributes.position.array, o = 0;
      for (var i = 0; i < plumeBase.length; i++) {
        var p = plumeBase[i];
        if (p.kind === 'smoke') {
          var cyc = ((t * 0.16) + p.phase) % 1;
          var rise = cyc * 4.2;
          var sway = Math.sin(t * 0.7 + p.phase * 6.28) * 0.35 + cyc * 0.9;
          var sc = 0.6 + cyc * 1.3;
          o = writeQuadPair(arr, o, p.x + sway, p.y + rise, p.z + sway * 0.4, Math.cos(p.a), Math.sin(p.a), p.w * sc, p.h * sc, -Math.sin(p.a), Math.cos(p.a));
        } else {
          var bob = Math.sin(t * 0.9 + p.phase) * 0.18;
          var pulse = 1 + Math.sin(t * 0.6 + p.phase) * 0.08;
          o = writeQuadPair(arr, o, p.x, p.y + bob, p.z, Math.cos(p.a), Math.sin(p.a), p.w * pulse, p.h * pulse, -Math.sin(p.a), Math.cos(p.a));
        }
      }
      plumeMesh.geometry.attributes.position.needsUpdate = true;
    }
    if (mistMesh) {
      if (!DUMMY) DUMMY = new THREE.Object3D();
      var drift = (t * 0.22);
      STATE.mistDrift = +drift.toFixed(3);
      for (var m = 0; m < mistBase.length; m++) {
        var mb = mistBase[m];
        var dxs = ((drift + mb.ph * 3) % 14) - 7;
        DUMMY.position.set(mb.x + dxs, mb.y + Math.sin(t * 0.25 + mb.ph) * 0.15, mb.z + Math.sin(t * 0.11 + mb.ph) * 1.6);
        DUMMY.rotation.set(0, mb.a + Math.sin(t * 0.05 + mb.ph) * 0.1, 0);
        DUMMY.scale.set(mb.sx, 1, mb.sz);
        DUMMY.updateMatrix();
        mistMesh.setMatrixAt(m, DUMMY.matrix);
      }
      mistMesh.instanceMatrix.needsUpdate = true;
    }
    if (shaftMesh) {
      var pl = getPlayer();
      if (pl) {
        var sa = shaftMesh.geometry.attributes.position.array, so = 0;
        var sun = sunDir();
        var hx = sun[0], hz = sun[2], hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
        var px = -hz, pz = hx;
        var elev = clamp(sun[1], 0.08, 0.9);
        var slope = 1 / Math.max(0.25, elev) * 0.55; /* horizontal run per unit height */
        for (var s = 0; s < 5; s++) {
          var lat = (s - 2) * 7.5;
          var fwd = 16 + ((s * 37) % 3) * 5;
          var topY = pl.y + 26, botY = pl.y - 3;
          var hh = topY - botY;
          var bx = pl.x + hx * fwd + px * lat, bz = pl.z + hz * fwd + pz * lat;
          var txp = bx + hx * hh * slope, tzp = bz + hz * hh * slope;
          var wBot = 2.2 + (s % 2) * 0.8, wTop = wBot * 1.6;
          /* quad in plane spanned by (px,pz) and the slanted vertical */
          var ax0 = bx - px * wBot, az0 = bz - pz * wBot, ax1 = bx + px * wBot, az1 = bz + pz * wBot;
          var cx0 = txp + px * wTop, cz0 = tzp + pz * wTop, cx1 = txp - px * wTop, cz1 = tzp - pz * wTop;
          var pts = [ax0, botY, az0, ax1, botY, az1, cx0, topY, cz0, ax0, botY, az0, cx0, topY, cz0, cx1, topY, cz1];
          for (var q = 0; q < 18; q++) sa[so++] = pts[q];
        }
        shaftMesh.geometry.attributes.position.needsUpdate = true;
      }
    }
  }

  function sunDir() {
    var sx = 0.7, sy = 0.5, sz = 0.3;
    try {
      var su = gv('skyUniforms') || WIN.skyUniforms;
      if (su && su.sunDir && su.sunDir.value) {
        var v = su.sunDir.value, L = Math.hypot(v.x, v.y, v.z);
        if (L > 1e-4) { sx = v.x / L; sy = v.y / L; sz = v.z / L; }
      }
    } catch (_) {}
    if (preview === 'golden' || preview === 'dawn' || preview === 'sunset') { sx = 0.94; sy = 0.08; sz = 0.32; }
    else if (preview === 'morning') { sx = 0.75; sy = 0.42; sz = 0.3; }
    else if (preview === 'day') { sx = 0.3; sy = 0.9; sz = 0.2; }
    else if (preview === 'night') { sx = -0.7; sy = -0.5; sz = 0.3; }
    return [sx, sy, sz];
  }
  function daylightNow() {
    var dl = 1;
    try { var d = gv('daylight'); if (typeof d === 'number' && isFinite(d)) dl = d; } catch (_) {}
    if (preview === 'night') dl = 0.03;
    else if (preview === 'golden' || preview === 'dawn' || preview === 'sunset') dl = 0.45;
    else if (preview === 'morning' || preview === 'day') dl = 1;
    return dl;
  }
  function weatherDark() {
    var wd = 0, rain = false;
    try { var w = gv('weather'); if (w) { if (isFinite(w.dark)) wd = w.dark; if (w.type === 'rain' || w.type === 'storm' || w.type === 'snow') rain = true; } } catch (_) {}
    return { wd: clamp(wd, 0, 1), rain: rain };
  }

  var lastEnvMs = 0;
  function updateEnvironment(force) {
    if (!root) return;
    if (isOff()) { STATE.enabled = 0; root.visible = false; STATE.visible = false; STATE.drawCalls = 0; STATE.mode = 'off'; return; }
    STATE.enabled = 1;
    var why = hiddenReason();
    var show = !why;
    root.visible = show;
    STATE.visible = show;
    var sun = sunDir(), dl = daylightNow(), wx = weatherDark();
    var sy = sun[1];
    /* sun shafts: sunrise, golden hour, bright morning — sun above horizon but not high overhead */
    var shaftK = 0;
    if (show && sy > 0.02 && dl > 0.3) {
      shaftK = clamp(1 - Math.abs(sy - 0.22) / 0.36, 0, 1) * (1 - wx.wd * 0.8);
    }
    if (shaftMesh) {
      shaftMesh.visible = shaftK > 0.02;
      shaftMesh.material.opacity = 0.34 * shaftK;
      STATE.shaftOpacity = +(0.34 * shaftK).toFixed(3);
    }
    /* mist: stronger at dawn/dusk/rain, light at midday, faint at night */
    if (mistMesh) {
      var low = clamp(1 - Math.abs(sy - 0.05) / 0.35, 0, 1);
      var night = clamp((0.3 - dl) / 0.3, 0, 1);
      var op = 0.16 + low * 0.34 + (wx.rain ? 0.18 : 0) + night * 0.06;
      mistMesh.material.opacity = clamp(op, 0.1, 0.62);
      mistMesh.visible = true;
    }
    if (emberMesh) {
      var flick = 0.85 + 0.15 * Math.sin(animTime * 7.3) * Math.sin(animTime * 3.1);
      emberMesh.material.emissiveIntensity = flick * (1 + (1 - dl) * 0.6);
    }
    var dc = 0;
    for (var i = 0; i < meshes.length; i++) if (meshes[i].visible) dc++;
    STATE.drawCalls = show ? dc : 0;
    STATE.mode = !show ? ('hidden:' + why) : (shaftK > 0.02 ? 'golden' : (dl < 0.3 ? 'night' : 'day'));
  }

  /* ---------------- hooks & lifecycle ---------------- */
  var hookedScene = null;
  function attachHook() {
    var sc = getScene();
    if (!sc || hookedScene === sc) return;
    var prev = sc.onBeforeRender;
    sc.onBeforeRender = function () {
      if (typeof prev === 'function') prev.apply(this, arguments);
      try {
        if (!root) return;
        var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (now - lastAnimMs >= 50) {
          var dt = lastAnimMs ? Math.min(0.25, (now - lastAnimMs) / 1000) : 0.05;
          lastAnimMs = now;
          if (root.visible) updateAnim(dt);
        }
        if (now - lastEnvMs >= 250) { lastEnvMs = now; updateEnvironment(false); }
      } catch (e) { ERR('onBeforeRender', e); }
    };
    hookedScene = sc;
  }

  function ready() {
    try { return isStarted() && !!getWorld() && !!getScene() && typeof THREE !== 'undefined' && !!THREE && dims().w > 0; } catch (_) { return false; }
  }

  function checkWorld() {
    try {
      if (isOff()) {
        STATE.enabled = 0;
        if (root) { root.visible = false; STATE.visible = false; STATE.drawCalls = 0; STATE.mode = 'off'; }
        return;
      }
      if (!ready()) return;
      WD = getWorld(); var dm = dims(); WW = dm.w; WH = dm.h; WDp = dm.d;
      var DM = gv('DIM');
      if (DM && DM.cur) { if (root) { root.visible = false; STATE.visible = false; } return; }
      var pl = getPlayer();
      if (pl && (pl.x < -32 || pl.z < -32 || pl.x > WW + 32 || pl.z > WDp + 32)) {
        if (root) { root.visible = false; STATE.visible = false; }
        return;
      }
      refreshRefs();
      var wk = worldKey();
      var sc = getScene();
      if (!STATE.built || STATE.worldKey !== wk || (root && root.parent !== sc)) {
        if (STATE.worldKey !== wk) STATE.lockedOrigin = null;
        build();
      }
      attachHook();
      updateEnvironment(true);
    } catch (e) { ERR('checkWorld', e); }
  }

  var bootTimer = setInterval(checkWorld, 1000);

  WIN.__livingHighlands360 = {
    stats: function () {
      return {
        ver: STATE.ver, enabled: STATE.enabled, built: STATE.built, worldKey: STATE.worldKey,
        lockedOrigin: STATE.lockedOrigin ? STATE.lockedOrigin.slice() : null,
        drawCalls: STATE.drawCalls, instanceCount: STATE.instanceCount,
        counts: { waterfalls: STATE.counts.waterfalls, bothies: STATE.counts.bothies, mistBanks: STATE.counts.mistBanks, sunShafts: STATE.counts.sunShafts, mileposts: STATE.counts.mileposts },
        minSpawnDist: STATE.minSpawnDist, minCastleClearance: STATE.minCastleClearance,
        visible: STATE.visible, mode: STATE.mode, landmarks: STATE.landmarks.slice(),
        curtainOffset: STATE.curtainOffset, mistDrift: STATE.mistDrift, shaftOpacity: STATE.shaftOpacity,
        builds: STATE.builds, err: STATE.err
      };
    },
    teleportTo: function (index) {
      try {
        var L = STATE.landmarks; if (!L.length) return null;
        var pl = getPlayer(); if (!pl) return null;
        var i = ((index | 0) % L.length + L.length) % L.length, lm = L[i];
        var vx = isFinite(lm.viewX) ? lm.viewX : lm.x + 8, vz = isFinite(lm.viewZ) ? lm.viewZ : lm.z + 8;
        var vg = surf(Math.floor(vx), Math.floor(vz));
        var vy = (vg > 0 ? vg : lm.y) + 0.1;
        if (vg > 0 && isWater(getBlock(Math.floor(vx), vg - 1, Math.floor(vz)))) vy = Math.max(vy, SEA + 0.2);
        pl.x = vx; pl.y = vy; pl.z = vz;
        if (isFinite(pl.vy)) pl.vy = 0;
        var dx = lm.x - vx, dz = lm.z - vz, dy = (lm.y + 1.0) - (vy + 1.6);
        pl.yaw = Math.atan2(-dx, -dz);
        pl.pitch = Math.atan2(dy, Math.hypot(dx, dz));
        return { index: i, landmark: lm, viewer: { x: vx, y: vy, z: vz, yaw: pl.yaw, pitch: pl.pitch } };
      } catch (e) { ERR('teleportTo', e); return null; }
    },
    setTimePreview: function (t) {
      preview = t ? String(t).toLowerCase() : null;
      updateEnvironment(true);
      return WIN.__livingHighlands360.stats();
    },
    rebuild: function () { STATE.built = 0; STATE.worldKey = ''; checkWorld(); return WIN.__livingHighlands360.stats(); },
    tick: function () { checkWorld(); if (root) { updateAnim(0.1); updateEnvironment(true); } return WIN.__livingHighlands360.stats(); },
    dispose: function () { clearInterval(bootTimer); clearRoot(); }
  };

  try { checkWorld(); } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
