
/* GLX-LANDMARKS-TERRAIN-350 (v3 Perfection Pass — Scottish Highland Landmarks, Loch Shorelines, Stone Packhorse Bridges & Rocky Crags):
   Strictly additive (<script> right before </html>, -0 deletions, original block textures & castles 100% untouched).
   Draw-call budget: <= 8 InstancedMeshes total (256x256 cached procedural albedo+bump maps, 0 dynamic lights, 0.0 ms/frame JS).
   Spawn (< 24 blocks) kept clean; castles respected (>= r + 16); deep buried foundations prevent floating on slopes & water.
   Cleanly supersedes earlier v1 glx-landmarks-terrain-347 without deleting a single line.
   Off-switches: ?noLandmarks347=1, ?noLandmarks350=1, window.__noLandmarks347 = true, window.__noLandmarks350 = true,
                 localStorage.glen_nolandmarks347 === '1', localStorage.glen_nolandmarks350 === '1'. */
(function glxLandmarksTerrain350(WIN) {
  'use strict';
  if (!WIN) return;

  var SUPERSEDED_TOKEN = '__superseded_by_350__';
  var userOffAtLoad = false;
  try {
    if (WIN.__noLandmarks347 && WIN.__noLandmarks347 !== SUPERSEDED_TOKEN) userOffAtLoad = true;
    if (WIN.__noLandmarks350) userOffAtLoad = true;
  } catch (_) {}

  /* Silence v1 script (if bundled earlier in game.html) before its 750ms init fires */
  if (!userOffAtLoad) {
    try { WIN.__noLandmarks347 = SUPERSEDED_TOKEN; } catch (_) {}
  }

  var STATE = {
    ver: 'lt350-3',
    enabled: 1,
    built: 0,
    worldKey: '',
    lockedOrigin: null,
    landmarkCount: 0,
    instanceCount: 0,
    drawCalls: 0,
    minCastleClearance: Infinity,
    minSpawnDist: Infinity,
    counts: { circles: 0, cairns: 0, bridges: 0, jetties: 0, shoreClusters: 0, crags: 0 },
    landmarks: [],
    err: null
  };

  function ERR(where, e) {
    if (!STATE.err) STATE.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  function isOff() {
    if (userOffAtLoad) return true;
    try {
      if (WIN.__noLandmarks350) return true;
      if (WIN.__noLandmarks347 && WIN.__noLandmarks347 !== SUPERSEDED_TOKEN) return true;
    } catch (_) {}
    try {
      var q = new URLSearchParams(WIN.location.search || '');
      var keys = ['noLandmarks347', 'nolandmarks347', 'noLandmarks350', 'nolandmarks350'];
      for (var i = 0; i < keys.length; i++) {
        var v = q.get(keys[i]);
        if (v === '1' || v === 'true') return true;
      }
    } catch (_) {}
    try {
      if (WIN.localStorage) {
        if (WIN.localStorage.getItem('glen_nolandmarks347') === '1') return true;
        if (WIN.localStorage.getItem('glen_nolandmarks350') === '1') return true;
      }
    } catch (_) {}
    return false;
  }

  function ready() {
    try {
      return typeof started !== 'undefined' && !!started &&
        typeof world !== 'undefined' && !!world &&
        typeof scene !== 'undefined' && !!scene &&
        typeof THREE !== 'undefined' && !!THREE &&
        typeof W === 'number' && typeof H === 'number' && typeof D === 'number';
    } catch (_) {
      return false;
    }
  }

  function isOverworld() {
    try {
      return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen);
    } catch (_) {
      return true;
    }
  }

  function hsh(x, z, s) {
    var h = (((x | 0) * 374761393) ^ ((z | 0) * 668265263) ^ ((s | 0) * 2246822519)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function IDX(x, y, z) {
    return (x * H + y) * D + z;
  }

  function getBlock(x, y, z) {
    x = x | 0; y = y | 0; z = z | 0;
    if (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H) return 0;
    return world[IDX(x, y, z)] || 0;
  }

  function isSoft(b) {
    if (!b) return true;
    try {
      if (typeof PLANT !== 'undefined' && PLANT && PLANT[b] === 1) return true;
      if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return true;
      if (typeof LOGGY !== 'undefined' && LOGGY && LOGGY[b]) return true;
    } catch (_) {}
    return false;
  }

  function isTreeBlock(b) {
    if (!b) return false;
    try {
      if (typeof LOGGY !== 'undefined' && LOGGY && LOGGY[b]) return true;
      if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return true;
    } catch (_) {}
    return b === 8 || b === 9;
  }

  function isWater(b) {
    try { return typeof T !== 'undefined' && T ? b === T.WATER : b === 5; } catch (_) { return b === 5; }
  }

  function isNaturalGround(b) {
    if (!b || isWater(b)) return false;
    try {
      if (typeof T !== 'undefined' && T) {
        return b === T.GRASS || b === T.DIRT || b === T.STONE || b === T.HEATHER || b === T.SAND || b === T.PEAT || b === T.GRAVEL;
      }
    } catch (_) {}
    return b === 1 || b === 2 || b === 3 || b === 4 || b === 6 || b === 7 || b === 202;
  }

  function groundTop(x, z) {
    x = x | 0; z = z | 0;
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return -1;
    for (var y = H - 2; y > 1; y--) {
      var b = world[IDX(x, y, z)];
      if (b && !isSoft(b)) return y;
    }
    return -1;
  }

  function treeFree(cx, cz, rad) {
    var r = Math.max(1, rad | 0);
    for (var dx = -r; dx <= r; dx += 2) {
      for (var dz = -r; dz <= r; dz += 2) {
        var g = groundTop(cx + dx, cz + dz);
        if (g < 1) continue;
        for (var dy = 1; dy <= 5; dy++) {
          if (isTreeBlock(getBlock(cx + dx, g + dy, cz + dz))) return false;
        }
      }
    }
    return true;
  }

  function footprintMinGround(cx, cz, rad) {
    var minY = 9999, maxY = -9999;
    var r = Math.max(0, rad | 0);
    var step = Math.max(1, Math.min(2, r));
    for (var dx = -r; dx <= r; dx += step) {
      for (var dz = -r; dz <= r; dz += step) {
        var g = groundTop(cx + dx, cz + dz);
        if (g < 0) return null;
        if (g < minY) minY = g;
        if (g > maxY) maxY = g;
      }
    }
    var g0 = groundTop(cx, cz);
    if (g0 < 0) return null;
    if (g0 < minY) minY = g0;
    if (g0 > maxY) maxY = g0;
    return { minY: minY, maxY: maxY, centerY: g0 };
  }

  /* ---------------- Existing Surface Landmarks Exclusion (zero overlap!) ---------------- */
  function readExistingSurfaceSpots() {
    var spots = [];
    try {
      var m = scene && scene.getObjectByName ? scene.getObjectByName('skulpterLandmarksSurface') : null;
      if (m && m.geometry && m.geometry.attributes && m.geometry.attributes.position) {
        var pos = m.geometry.attributes.position;
        var seen = {};
        var step = Math.max(1, Math.floor(pos.count / 900));
        for (var i = 0; i < pos.count; i += step) {
          var gx = Math.floor(pos.getX(i) / 8);
          var gz = Math.floor(pos.getZ(i) / 8);
          var k = gx + ',' + gz;
          if (!seen[k]) {
            seen[k] = 1;
            spots.push([gx * 8 + 4, gz * 8 + 4]);
          }
        }
      }
    } catch (_) {}
    return spots;
  }

  /* ---------------- Castles (read-only, >= r + 16 exclusion) ---------------- */
  function readCastles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c && c.length >= 3 && isFinite(+c[1]) && isFinite(+c[2])) {
          var kind = String(c[0] || '');
          out.push({ k: kind, x: +c[1], z: +c[2], r: kind === 'citadel' ? 38 : 30 });
        }
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && typeof WIN.__gb6.blackC === 'function' ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && isFinite(+bc[1]) && isFinite(+bc[2])) {
        var hasBlack = false;
        for (var j = 0; j < out.length; j++) if (out[j].k === 'black') { hasBlack = true; break; }
        if (!hasBlack) out.push({ k: 'black', x: +bc[1], z: +bc[2], r: 32 });
      }
    } catch (_) {}
    return out;
  }

  function castleClearance(cs, x, z) {
    var best = Infinity;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var d = Math.hypot(x - c.x, z - c.z) - c.r;
      if (d < best) best = d;
    }
    return best;
  }

  /* ---------------- Cached 256x256 Procedural Scottish Highland Textures ---------------- */
  var texPack = null;

  function makeCanvas(sz) {
    var c = WIN.document.createElement('canvas');
    c.width = sz; c.height = sz;
    return c;
  }

  function finishTex(canvas, isColor, clampV) {
    var t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = clampV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (isColor && typeof THREE.sRGBEncoding !== 'undefined') t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  /* 1. Dark-Weathered Scottish Highland Granite + Natural Mossy Base & Lichen Flecks */
  function buildGranitePair() {
    var S = 256;
    var ca = makeCanvas(S), ga = ca.getContext('2d');
    var cb = makeCanvas(S), gb = cb.getContext('2d');

    var baseGrad = ga.createLinearGradient(0, 0, 0, S);
    baseGrad.addColorStop(0.00, '#5f635c');
    baseGrad.addColorStop(0.42, '#535751');
    baseGrad.addColorStop(0.76, '#444943');
    baseGrad.addColorStop(1.00, '#323a2c');
    ga.fillStyle = baseGrad; ga.fillRect(0, 0, S, S);
    gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);

    /* Weathered horizontal/diagonal rock bedding strata */
    for (var st = 0; st < 26; st++) {
      var sy = hsh(st, 1, 701) * S;
      var sh = 3 + hsh(st, 2, 701) * 10;
      var dark = hsh(st, 3, 701) < 0.55;
      ga.fillStyle = dark ? 'rgba(38,42,38,0.22)' : 'rgba(116,120,111,0.16)';
      ga.fillRect(0, sy, S, sh);
      gb.fillStyle = dark ? 'rgba(90,90,90,0.34)' : 'rgba(164,164,164,0.26)';
      gb.fillRect(0, sy, S, sh);
    }

    /* Fine granite mineral speckle (dark biotite, quartz-feldspar flecks) */
    for (var i = 0; i < 2600; i++) {
      var x = hsh(i, 1, 703) * S;
      var y = hsh(i, 2, 703) * S;
      var r = 0.8 + hsh(i, 3, 703) * 2.5;
      var p = hsh(i, 4, 703);
      if (p < 0.28) {
        ga.fillStyle = 'rgba(36,40,36,0.44)';
        gb.fillStyle = 'rgba(78,78,78,0.45)';
      } else if (p < 0.62) {
        ga.fillStyle = 'rgba(84,88,80,0.34)';
        gb.fillStyle = 'rgba(148,148,148,0.35)';
      } else if (p < 0.88) {
        ga.fillStyle = 'rgba(128,131,121,0.34)';
        gb.fillStyle = 'rgba(180,180,180,0.36)';
      } else {
        ga.fillStyle = 'rgba(142,134,116,0.26)';
        gb.fillStyle = 'rgba(166,166,166,0.30)';
      }
      ga.fillRect(x, y, r, r * 0.9);
      gb.fillRect(x, y, r, r * 0.9);
    }

    /* Subtle natural granite cleavage fissures (dark shadow + pale bevel lip) */
    for (var c = 0; c < 18; c++) {
      var cx = hsh(c, 1, 709) * S;
      var cy = hsh(c, 2, 709) * (S * 0.88);
      var len = 18 + hsh(c, 3, 709) * 34;
      var ang = (hsh(c, 4, 709) - 0.5) * 0.55 + Math.PI * 0.5;
      var mx = cx + Math.cos(ang) * len * 0.5 + (hsh(c, 5, 709) - 0.5) * 6;
      var my = cy + Math.sin(ang) * len * 0.5;
      var ex = cx + Math.cos(ang) * len;
      var ey = cy + Math.sin(ang) * len;
      ga.strokeStyle = 'rgba(30,34,30,0.42)'; ga.lineWidth = 1.4;
      ga.beginPath(); ga.moveTo(cx, cy); ga.quadraticCurveTo(mx, my, ex, ey); ga.stroke();
      ga.strokeStyle = 'rgba(136,140,130,0.24)'; ga.lineWidth = 0.9;
      ga.beginPath(); ga.moveTo(cx + 1.2, cy + 0.6); ga.quadraticCurveTo(mx + 1.2, my + 0.6, ex + 1.2, ey + 0.6); ga.stroke();
      gb.strokeStyle = 'rgba(42,42,42,0.58)'; gb.lineWidth = 1.9;
      gb.beginPath(); gb.moveTo(cx, cy); gb.quadraticCurveTo(mx, my, ex, ey); gb.stroke();
    }

    /* Organic damp Highland moss creeping up the bottom ~30% */
    for (var m = 0; m < 190; m++) {
      var mx0 = hsh(m, 1, 711) * S;
      var rise = Math.pow(hsh(m, 2, 711), 1.65) * (S * 0.34);
      var my0 = S - rise;
      var mr = 3 + hsh(m, 3, 711) * 11;
      var mp = hsh(m, 4, 711);
      ga.fillStyle = mp < 0.44 ? 'rgba(46,68,31,0.50)' : (mp < 0.80 ? 'rgba(66,89,41,0.44)' : 'rgba(90,108,52,0.34)');
      ga.beginPath(); ga.ellipse(mx0, my0, mr, mr * 0.68, hsh(m, 5, 711) * 3.1, 0, Math.PI * 2); ga.fill();
      gb.fillStyle = 'rgba(154,154,154,0.28)';
      gb.beginPath(); gb.ellipse(mx0, my0, mr * 0.85, mr * 0.58, 0, 0, Math.PI * 2); gb.fill();
    }

    /* Subtle upper pale-sage crustose lichen patches */
    for (var l = 0; l < 24; l++) {
      var lx = hsh(l, 1, 713) * S;
      var ly = hsh(l, 2, 713) * (S * 0.65);
      var lr = 3.5 + hsh(l, 3, 713) * 8;
      ga.fillStyle = hsh(l, 4, 713) < 0.55 ? 'rgba(116,128,96,0.26)' : 'rgba(134,132,102,0.20)';
      ga.beginPath(); ga.ellipse(lx, ly, lr, lr * 0.72, hsh(l, 5, 713) * 3.1, 0, Math.PI * 2); ga.fill();
    }

    return { map: finishTex(ca, true, true), bumpMap: finishTex(cb, false, true) };
  }

  /* 2. Deeply Chiseled Weathered Pictish Relief on Dark Highland Granite */
  function buildPictishPair() {
    var base = buildGranitePair();
    var S = 256;
    var ca = makeCanvas(S), ga = ca.getContext('2d');
    var cb = makeCanvas(S), gb = cb.getContext('2d');
    ga.drawImage(base.map.image, 0, 0);
    gb.drawImage(base.bumpMap.image, 0, 0);
    base.map.dispose();
    base.bumpMap.dispose();

    function drawPictishPaths(ctx, ox, oy) {
      /* Upper & lower Pictish chevron frieze bands */
      ctx.beginPath();
      ctx.moveTo(22 + ox, 32 + oy); ctx.lineTo(234 + ox, 32 + oy);
      ctx.moveTo(22 + ox, 52 + oy); ctx.lineTo(234 + ox, 52 + oy);
      for (var k = 26; k <= 214; k += 18) {
        ctx.moveTo(k + ox, 50 + oy); ctx.lineTo(k + 9 + ox, 34 + oy); ctx.lineTo(k + 18 + ox, 50 + oy);
      }
      ctx.moveTo(28 + ox, 210 + oy); ctx.lineTo(228 + ox, 210 + oy);
      ctx.moveTo(28 + ox, 224 + oy); ctx.lineTo(228 + ox, 224 + oy);
      ctx.stroke();

      /* Pictish double-disc & twin carved spirals */
      var centers = [104, 166];
      for (var ci = 0; ci < centers.length; ci++) {
        var cy = centers[ci];
        ctx.beginPath(); ctx.arc(128 + ox, cy + oy, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(128 + ox, cy + oy, 17, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        for (var a = 0; a < Math.PI * 3.4; a += 0.22) {
          var rr = 2.2 + a * 1.15;
          var sx = 128 + ox + Math.cos(a + ci * 1.4) * rr;
          var sy = cy + oy + Math.sin(a + ci * 1.4) * rr;
          if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      /* Connecting Z-rod across the double-disc */
      ctx.beginPath();
      ctx.moveTo(82 + ox, 86 + oy); ctx.lineTo(174 + ox, 134 + oy);
      ctx.lineTo(84 + ox, 184 + oy); ctx.lineTo(172 + ox, 198 + oy);
      ctx.stroke();
    }

    ga.lineCap = 'round'; ga.lineJoin = 'round';
    gb.lineCap = 'round'; gb.lineJoin = 'round';

    /* Pale weathered stone bevel highlight edge */
    ga.strokeStyle = 'rgba(166,170,158,0.68)'; ga.lineWidth = 4.0;
    drawPictishPaths(ga, 2.0, 2.0);
    gb.strokeStyle = 'rgba(228,228,228,0.85)'; gb.lineWidth = 4.2;
    drawPictishPaths(gb, 1.8, 1.8);

    /* Deep chiseled shadow groove */
    ga.strokeStyle = 'rgba(34,38,34,0.86)'; ga.lineWidth = 3.5;
    drawPictishPaths(ga, 0, 0);
    gb.strokeStyle = 'rgba(24,24,24,0.95)'; gb.lineWidth = 4.2;
    drawPictishPaths(gb, 0, 0);

    /* Light rock-grain weathering pass so grooves feel centuries old */
    for (var w = 0; w < 140; w++) {
      var wx = hsh(w, 1, 727) * S;
      var wy = hsh(w, 2, 727) * S;
      ga.fillStyle = 'rgba(92,96,88,0.20)';
      ga.fillRect(wx, wy, 2.5, 2.5);
    }

    return { map: finishTex(ca, true, true), bumpMap: finishTex(cb, false, true) };
  }

  /* 3. Hammered Dark Forged-Iron Lantern Texture (128x128) */
  function buildIronPair() {
    var S = 128;
    var ca = makeCanvas(S), ga = ca.getContext('2d');
    var cb = makeCanvas(S), gb = cb.getContext('2d');
    ga.fillStyle = '#2a2d30'; ga.fillRect(0, 0, S, S);
    gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
    for (var i = 0; i < 420; i++) {
      var x = hsh(i, 1, 731) * S, y = hsh(i, 2, 731) * S, r = 1 + hsh(i, 3, 731) * 3.0;
      var p = hsh(i, 4, 731);
      ga.fillStyle = p < 0.5 ? 'rgba(24,26,28,0.45)' : (p < 0.86 ? 'rgba(66,70,75,0.34)' : 'rgba(98,74,52,0.24)');
      ga.fillRect(x, y, r, r);
      gb.fillStyle = p < 0.5 ? 'rgba(96,96,96,0.40)' : 'rgba(164,164,164,0.38)';
      gb.fillRect(x, y, r, r);
    }
    return { map: finishTex(ca, true, false), bumpMap: finishTex(cb, false, false) };
  }

  /* 4. Weathered Scottish Oak Timber (planks, bevel seams, knots, iron nails, wet mossy waterline) */
  function buildOakPair() {
    var S = 256;
    var ca = makeCanvas(S), ga = ca.getContext('2d');
    var cb = makeCanvas(S), gb = cb.getContext('2d');

    var oakGrad = ga.createLinearGradient(0, 0, 0, S);
    oakGrad.addColorStop(0.00, '#6a533b');
    oakGrad.addColorStop(0.56, '#5c4631');
    oakGrad.addColorStop(0.84, '#443525');
    oakGrad.addColorStop(1.00, '#2c2f1f');
    ga.fillStyle = oakGrad; ga.fillRect(0, 0, S, S);
    gb.fillStyle = '#828282'; gb.fillRect(0, 0, S, S);

    /* Horizontal plank seams + pale bevel edge lip */
    for (var pl = 0; pl < 4; pl++) {
      var py = pl * 64;
      ga.fillStyle = 'rgba(24,18,12,0.68)'; ga.fillRect(0, py, S, 3);
      ga.fillStyle = 'rgba(136,112,84,0.28)'; ga.fillRect(0, py + 3, S, 2);
      gb.fillStyle = 'rgba(26,26,26,0.88)'; gb.fillRect(0, py, S, 3);
      gb.fillStyle = 'rgba(176,176,176,0.45)'; gb.fillRect(0, py + 3, S, 2);
      /* Forged-iron nail heads */
      for (var ni = 0; ni < 2; ni++) {
        var nx = ni === 0 ? 18 : S - 22;
        ga.fillStyle = 'rgba(32,32,34,0.72)';
        ga.beginPath(); ga.arc(nx, py + 16, 2.4, 0, Math.PI * 2); ga.fill();
        ga.beginPath(); ga.arc(nx, py + 48, 2.4, 0, Math.PI * 2); ga.fill();
      }
    }

    /* Fine woodgrain streaks */
    for (var y = 0; y < S; y += 2) {
      var n = (hsh(y, 3, 739) - 0.5) * 28;
      var r = Math.max(24, Math.min(148, 96 + n));
      var g = Math.max(20, Math.min(118, 74 + n * 0.8));
      var b = Math.max(14, Math.min(86, 52 + n * 0.6));
      ga.fillStyle = 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',0.34)';
      ga.fillRect(0, y, S, 2);
      var bv = Math.max(46, Math.min(208, 128 + n * 2.1));
      gb.fillStyle = 'rgba(' + (bv | 0) + ',' + (bv | 0) + ',' + (bv | 0) + ',0.42)';
      gb.fillRect(0, y, S, 2);
    }

    /* Subtle woodgrain knots */
    for (var kn = 0; kn < 7; kn++) {
      var kx = 32 + hsh(kn, 1, 743) * (S - 64);
      var ky = 20 + hsh(kn, 2, 743) * (S - 40);
      ga.strokeStyle = 'rgba(42,30,19,0.44)'; ga.lineWidth = 1.6;
      ga.beginPath(); ga.ellipse(kx, ky, 9, 4.5, 0, 0, Math.PI * 2); ga.stroke();
      ga.fillStyle = 'rgba(34,24,15,0.52)';
      ga.beginPath(); ga.ellipse(kx, ky, 3.6, 2.0, 0, 0, Math.PI * 2); ga.fill();
    }

    /* Damp mossy waterline tint at bottom of submerged pilings */
    for (var wm = 0; wm < 55; wm++) {
      var wmx = hsh(wm, 1, 745) * S;
      var wmy = S - hsh(wm, 2, 745) * 44;
      ga.fillStyle = 'rgba(44,64,30,0.34)';
      ga.beginPath(); ga.ellipse(wmx, wmy, 7, 4, 0, 0, Math.PI * 2); ga.fill();
    }

    return { map: finishTex(ca, true, true), bumpMap: finishTex(cb, false, true) };
  }

  /* 5. Organic Multi-Tone Scottish Heather & Gorse Foliage Texture (v=0 woody base -> v=1 flower tips) */
  function buildHighlandFoliagePair(isHeather, seedTag) {
    var S = 256;
    var ca = makeCanvas(S), ga = ca.getContext('2d');
    var cb = makeCanvas(S), gb = cb.getContext('2d');

    var grad = ga.createLinearGradient(0, 0, 0, S);
    if (isHeather) {
      grad.addColorStop(0.00, '#6a3c66');
      grad.addColorStop(0.30, '#4d3647');
      grad.addColorStop(0.56, '#2a3d22');
      grad.addColorStop(0.84, '#242b1c');
      grad.addColorStop(1.00, '#2a2219');
    } else {
      grad.addColorStop(0.00, '#bd8f1b');
      grad.addColorStop(0.32, '#5a631f');
      grad.addColorStop(0.58, '#283d1d');
      grad.addColorStop(0.85, '#232c19');
      grad.addColorStop(1.00, '#2b241a');
    }
    ga.fillStyle = grad; ga.fillRect(0, 0, S, S);
    gb.fillStyle = '#787878'; gb.fillRect(0, 0, S, S);

    /* Woody stems & fine needle leaves rising from bottom */
    for (var s = 0; s < 560; s++) {
      var sx = hsh(s, 1, seedTag) * S;
      var sy = S * (0.20 + hsh(s, 2, seedTag) * 0.80);
      var len = 10 + hsh(s, 3, seedTag) * 26;
      var lean = (hsh(s, 4, seedTag) - 0.5) * 14;
      var p = hsh(s, 5, seedTag);
      ga.strokeStyle = p < 0.32 ? 'rgba(54,43,31,0.72)' : (p < 0.72 ? 'rgba(40,62,29,0.76)' : 'rgba(56,80,37,0.68)');
      ga.lineWidth = 1.2 + hsh(s, 6, seedTag) * 1.4;
      ga.beginPath(); ga.moveTo(sx, sy); ga.lineTo(sx + lean, sy - len); ga.stroke();
      gb.strokeStyle = p < 0.5 ? 'rgba(92,92,92,0.55)' : 'rgba(154,154,154,0.55)';
      gb.lineWidth = 1.4;
      gb.beginPath(); gb.moveTo(sx, sy); gb.lineTo(sx + lean, sy - len); gb.stroke();
    }

    /* Dense natural Highland blossom spikes concentrated in upper 54% (v = 0.46..1.0) */
    var bloomCount = isHeather ? 1200 : 1020;
    for (var fl = 0; fl < bloomCount; fl++) {
      var fx = hsh(fl, 21, seedTag) * S;
      var fyNorm = Math.pow(hsh(fl, 22, seedTag), 1.32);
      var fy = fyNorm * (S * 0.54);
      var fp = hsh(fl, 23, seedTag);
      var col;
      if (isHeather) {
        col = fp < 0.28 ? '#552b50' : (fp < 0.64 ? '#6e3b69' : (fp < 0.89 ? '#8b4e83' : '#9f6898'));
      } else {
        col = fp < 0.28 ? '#a47412' : (fp < 0.66 ? '#c8951a' : (fp < 0.91 ? '#dfb32c' : '#e8c64e'));
      }
      var rx = 1.5 + hsh(fl, 24, seedTag) * 2.8;
      var ry = 2.0 + hsh(fl, 25, seedTag) * 4.2;
      var rot = (hsh(fl, 26, seedTag) - 0.5) * 0.9;
      ga.fillStyle = col;
      ga.beginPath(); ga.ellipse(fx, fy, rx, ry, rot, 0, Math.PI * 2); ga.fill();
      var fbv = Math.floor(156 + fp * 88);
      gb.fillStyle = 'rgba(' + fbv + ',' + fbv + ',' + fbv + ',0.62)';
      gb.beginPath(); gb.ellipse(fx, fy, rx * 0.9, ry * 0.9, rot, 0, Math.PI * 2); gb.fill();
    }

    return { map: finishTex(ca, true, true), bumpMap: finishTex(cb, false, true) };
  }

  function ensureTextures() {
    if (texPack) return texPack;
    texPack = {
      granite: buildGranitePair(),
      pictish: buildPictishPair(),
      iron: buildIronPair(),
      oak: buildOakPair(),
      heather: buildHighlandFoliagePair(true, 751),
      gorse: buildHighlandFoliagePair(false, 757)
    };
    return texPack;
  }

  /* ---------------- Sculpted Geometries (zero floating, lean polycount) ---------------- */
  function mergeParts(parts, hasColors) {
    var totalVerts = 0;
    for (var i = 0; i < parts.length; i++) totalVerts += parts[i].attributes.position.count;
    var positions = new Float32Array(totalVerts * 3);
    var uvs = new Float32Array(totalVerts * 2);
    var colors = hasColors ? new Float32Array(totalVerts * 3) : null;
    var off = 0;
    for (var pi = 0; pi < parts.length; pi++) {
      var p = parts[pi].attributes.position;
      var u = parts[pi].attributes.uv;
      var c = hasColors ? parts[pi].attributes.color : null;
      for (var k = 0; k < p.count; k++) {
        positions[(off + k) * 3] = p.getX(k);
        positions[(off + k) * 3 + 1] = p.getY(k);
        positions[(off + k) * 3 + 2] = p.getZ(k);
        uvs[(off + k) * 2] = u ? u.getX(k) : 0.5;
        uvs[(off + k) * 2 + 1] = u ? u.getY(k) : 0.5;
        if (colors) {
          colors[(off + k) * 3] = c ? c.getX(k) : 1;
          colors[(off + k) * 3 + 1] = c ? c.getY(k) : 1;
          colors[(off + k) * 3 + 2] = c ? c.getZ(k) : 1;
        }
      }
      off += p.count;
      parts[pi].dispose();
    }
    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    merged.computeVertexNormals();
    return merged;
  }

  function makeRoughStoneGeo() {
    var g = new THREE.CylinderGeometry(0.40, 0.56, 1.46, 8, 4, false);
    g.translate(0, 0.27, 0); /* range y: -0.46 to +1.00 (deep skirt prevents slope floating) */
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var ang = Math.atan2(vz, vx);
      var n = (hsh(Math.round(ang * 10), Math.round(vy * 10), 811) - 0.5) * 0.14;
      var topPinch = vy > 0.72 ? (1 - (vy - 0.72) * 0.42) : 1;
      pos.setXYZ(i, vx * (1 + n) * topPinch, vy, vz * (1 - n * 0.7) * topPinch);
    }
    g.computeVertexNormals();
    return g;
  }

  function makePictishSlabGeo() {
    var g = new THREE.BoxGeometry(0.96, 1.40, 0.44, 3, 4, 2);
    g.translate(0, 0.30, 0); /* range y: -0.40 to +1.00 */
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var taper = vy > 0 ? (1 - vy * 0.14) : 1.06;
      var arch = (vy > 0.90 && Math.abs(vx) > 0.22) ? -0.10 : 0;
      var ch = (hsh(Math.round(vx * 20), Math.round(vy * 20), 817) - 0.5) * 0.04;
      pos.setXYZ(i, vx * taper + ch, vy + arch, vz * (0.92 + (1 - Math.abs(vy)) * 0.12) + ch * 0.5);
    }
    g.computeVertexNormals();
    return g;
  }

  /* Arched Scottish Stone Packhorse Bridge (canonical span 6.0 along X, width 2.5 along Z, y=0 at bank top):
     Deeply anchored stone abutments (-2.1 into banks/bed), true 7-segment curved stone arch, humped cobbled deck,
     and low battered mossy granite parapet walls with sloped coping stones. 1 single InstancedMesh draw call! */
  function makePackhorseBridgeGeo() {
    var parts = [];
    function addBox(w, h, d, tx, ty, tz, rz, shade) {
      var g = new THREE.BoxGeometry(w, h, d);
      if (rz) g.rotateZ(rz);
      g.translate(tx, ty, tz);
      var ni = g.index ? g.toNonIndexed() : g;
      if (ni !== g) g.dispose();
      var p = ni.attributes.position;
      var u = ni.attributes.uv;
      var col = new Float32Array(p.count * 3);
      for (var i = 0; i < p.count; i++) {
        var vy = p.getY(i);
        /* Map world Y (-2.1..+1.8) into V (0..1) so mossy base gradient sits naturally at the waterline/banks */
        var v = Math.max(0.02, Math.min(0.98, (vy + 1.4) / 3.2));
        if (u) u.setY(i, v);
        var ao = shade * (vy < -0.2 ? 0.78 : (vy < 0.25 ? 0.88 : 1.0));
        col[i * 3] = ao; col[i * 3 + 1] = ao; col[i * 3 + 2] = ao;
      }
      ni.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(ni);
    }

    /* 1. Deeply buried stone abutments & flared wing-wall piers at both banks (x = -2.65 and +2.65, y down to -2.1) */
    addBox(1.55, 2.35, 2.65, -2.65, -0.92, 0, 0, 0.90);
    addBox(1.55, 2.35, 2.65,  2.65, -0.92, 0, 0, 0.90);
    /* Approach ramps anchored solidly into bank terrain */
    addBox(1.30, 0.90, 2.50, -3.55, -0.26, 0, 0.14, 0.94);
    addBox(1.30, 0.90, 2.50,  3.55, -0.26, 0, -0.14, 0.94);

    /* 2. Curved 7-segment packhorse stone arch vault + humped roadway deck (span x: -2.1 to +2.1) */
    var segs = 7;
    for (var s = 0; s < segs; s++) {
      var t = (s + 0.5) / segs; /* 0..1 */
      var u0 = (t - 0.5) * 2;   /* -1..+1 */
      var x = u0 * 2.15;
      var rise = (1 - u0 * u0) * 0.76; /* parabolic hump crest = +0.76 */
      var slope = Math.atan(-2 * u0 * 0.76 / 2.15);
      /* Arch voussoir stone rib (deeper near haunches, sleek at crown) */
      var thick = 0.44 + (u0 * u0) * 0.34;
      addBox(0.76, thick, 2.48, x, rise - thick * 0.5 + 0.18, 0, slope, 0.96);
      /* Side spandrel masonry filling down toward abutments on outer segments */
      if (Math.abs(u0) > 0.32) {
        var spH = 0.55 + Math.abs(u0) * 0.70;
        addBox(0.74, spH, 2.56, x, rise - thick - spH * 0.36 + 0.16, 0, 0, 0.84);
      }
      /* Low battered mossy granite parapet walls along both sides (z = +/- 1.12) */
      for (var side = -1; side <= 1; side += 2) {
        addBox(0.76, 0.64, 0.32, x, rise + 0.48, side * 1.12, slope, 1.0);
        /* Slightly overhanging coping cap stone */
        addBox(0.78, 0.12, 0.38, x, rise + 0.82, side * 1.12, slope, 1.04);
      }
    }

    /* 3. End parapet newel piers flanking both bridge entrances */
    for (var end = -1; end <= 1; end += 2) {
      for (var sd = -1; sd <= 1; sd += 2) {
        addBox(0.56, 0.98, 0.46, end * 2.85, 0.46, sd * 1.16, 0, 0.98);
        addBox(0.62, 0.14, 0.52, end * 2.85, 0.98, sd * 1.16, 0, 1.04);
      }
    }

    return mergeParts(parts, true);
  }

  /* Forged-iron 4-post lantern frame + plinth + eaves collar + pitched hood + finial */
  function makeIronLanternFrameGeo() {
    var parts = [];
    function addBox(w, h, d, tx, ty, tz) {
      var g = new THREE.BoxGeometry(w, h, d);
      g.translate(tx, ty, tz);
      var ni = g.index ? g.toNonIndexed() : g;
      if (ni !== g) g.dispose();
      parts.push(ni);
    }
    addBox(0.58, 0.09, 0.58, 0, 0.045, 0);
    var postOff = 0.21;
    addBox(0.058, 0.56, 0.058, -postOff, 0.34, -postOff);
    addBox(0.058, 0.56, 0.058,  postOff, 0.34, -postOff);
    addBox(0.058, 0.56, 0.058, -postOff, 0.34,  postOff);
    addBox(0.058, 0.56, 0.058,  postOff, 0.34,  postOff);
    /* Mid cross-band collar for authentic Scottish wrought-iron lantern cage */
    addBox(0.46, 0.035, 0.035, 0, 0.34, -postOff);
    addBox(0.46, 0.035, 0.035, 0, 0.34,  postOff);
    addBox(0.035, 0.035, 0.46, -postOff, 0.34, 0);
    addBox(0.035, 0.035, 0.46,  postOff, 0.34, 0);
    addBox(0.62, 0.06, 0.62, 0, 0.62, 0);
    var hood = new THREE.ConeGeometry(0.46, 0.28, 4);
    hood.rotateY(Math.PI * 0.25);
    hood.translate(0, 0.79, 0);
    var hoodNi = hood.index ? hood.toNonIndexed() : hood;
    if (hoodNi !== hood) hood.dispose();
    parts.push(hoodNi);
    addBox(0.08, 0.11, 0.08, 0, 0.96, 0);
    return mergeParts(parts, false);
  }

  function makeLanternCoreGeo() {
    var g = new THREE.CylinderGeometry(0.145, 0.125, 0.46, 6);
    g.translate(0, 0.31, 0);
    return g;
  }

  function makeOakBeamGeo() {
    return new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
  }

  /* Natural multi-stem layered Highland heather & gorse bush cluster:
     compact dark woody root base + 22 angled overlapping 3D foliage sprigs across 3 natural tiers */
  function makeHighlandBushGeo(seedTag) {
    var parts = [];
    function pushPainted(geo, baseShade, tipShade) {
      var ni = geo.index ? geo.toNonIndexed() : geo;
      if (ni !== geo) geo.dispose();
      var p = ni.attributes.position;
      var u = ni.attributes.uv;
      var col = new Float32Array(p.count * 3);
      for (var i = 0; i < p.count; i++) {
        var v = u ? u.getY(i) : 0.5;
        var s = baseShade + (tipShade - baseShade) * Math.max(0, Math.min(1, v));
        col[i * 3] = s; col[i * 3 + 1] = s; col[i * 3 + 2] = s;
      }
      ni.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts.push(ni);
    }

    /* Compact dark woody root base (buried -0.22 into ground, zero floating) */
    var base = new THREE.CylinderGeometry(0.32, 0.38, 0.34, 7, 1, false);
    base.translate(0, -0.05, 0);
    var bu = base.attributes.uv;
    for (var bi = 0; bi < bu.count; bi++) bu.setY(bi, bu.getY(bi) * 0.22);
    pushPainted(base, 0.48, 0.64);

    /* 3 natural tiers: 10 low spreading + 7 mid + 5 upper crown = 22 sprigs */
    var tierCounts = [10, 7, 5];
    for (var tier = 0; tier < 3; tier++) {
      var count = tierCounts[tier];
      for (var idx = 0; idx < count; idx++) {
        var yaw = (idx / count) * Math.PI * 2 + tier * 0.42 + (hsh(idx, tier + 1, seedTag) - 0.5) * 0.50;
        var tilt = tier === 0
          ? (0.76 + hsh(idx, tier + 2, seedTag) * 0.40)
          : (tier === 1 ? (0.40 + hsh(idx, tier + 2, seedTag) * 0.32) : (0.14 + hsh(idx, tier + 2, seedTag) * 0.24));
        var len = tier === 0
          ? (0.60 + hsh(idx, tier + 3, seedTag) * 0.30)
          : (tier === 1 ? (0.54 + hsh(idx, tier + 3, seedTag) * 0.24) : (0.44 + hsh(idx, tier + 3, seedTag) * 0.20));
        var wid = 0.24 + hsh(idx, tier + 4, seedTag) * 0.14;
        var radOff = tier === 0 ? (0.09 + hsh(idx, tier + 5, seedTag) * 0.12) : (tier === 1 ? 0.05 : 0.02);
        var yOff = tier === 0 ? 0.01 : (tier === 1 ? 0.06 : 0.10);

        var sg = new THREE.CylinderGeometry(0.16, 0.09, len, 4, 3, false);
        sg.translate(0, len * 0.5, 0);
        var sp = sg.attributes.position;
        var su = sg.attributes.uv;
        for (var vi = 0; vi < sp.count; vi++) {
          var vx = sp.getX(vi), vy = sp.getY(vi), vz = sp.getZ(vi);
          var t = Math.max(0, Math.min(1, vy / len));
          var profile = 0.42 + Math.sin(t * Math.PI * 0.86) * 1.18;
          var droop = t * t * 0.12;
          sp.setXYZ(vi, vx * profile * (wid / 0.22), vy - droop * 0.25, vz * profile * 0.66 * (wid / 0.22) + droop);
          if (su) su.setY(vi, t);
        }
        sg.rotateX(tilt);
        sg.rotateY(yaw);
        sg.translate(Math.sin(yaw) * radOff, yOff, Math.cos(yaw) * radOff);
        pushPainted(sg, tier === 0 ? 0.54 : (tier === 1 ? 0.64 : 0.74), 1.0);
      }
    }
    return mergeParts(parts, true);
  }

  /* ---------------- Root Group & Cleanup ---------------- */
  var root = null;
  var meshes = [];
  var geos = [];
  var mats = [];

  function removeLegacyV1Root() {
    try {
      if (typeof scene === 'undefined' || !scene || !scene.getObjectByName) return;
      var old = scene.getObjectByName('glxLandmarksTerrain347');
      if (old && old !== root) {
        scene.remove(old);
      }
    } catch (_) {}
  }

  function clearRoot() {
    for (var i = 0; i < meshes.length; i++) {
      if (root && meshes[i].parent === root) root.remove(meshes[i]);
    }
    for (var g = 0; g < geos.length; g++) { try { geos[g].dispose(); } catch (_) {} }
    for (var m = 0; m < mats.length; m++) { try { mats[m].dispose(); } catch (_) {} }
    meshes = []; geos = []; mats = [];
    if (root && typeof scene !== 'undefined' && scene && root.parent === scene) {
      scene.remove(root);
    }
    root = null;
    STATE.built = 0;
    STATE.landmarkCount = 0;
    STATE.instanceCount = 0;
    STATE.drawCalls = 0;
    STATE.landmarks = [];
    STATE.counts = { circles: 0, cairns: 0, bridges: 0, jetties: 0, shoreClusters: 0, crags: 0 };
  }

  function ensureRoot() {
    removeLegacyV1Root();
    if (!root) {
      root = new THREE.Group();
      root.name = 'glxLandmarksTerrain350';
      scene.add(root);
    }
    return root;
  }

  function pushMat(list, x, y, z, rx, ry, rz, sx, sy, sz) {
    list.push({ x: x, y: y, z: z, rx: rx || 0, ry: ry || 0, rz: rz || 0, sx: sx, sy: sy, sz: sz });
  }

  function computeWorldId() {
    var seed = (typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 0;
    var s0 = getBlock(Math.floor(W * 0.5), Math.min(H - 2, 40), Math.floor(D * 0.5));
    var s1 = getBlock(Math.floor(W * 0.25), Math.min(H - 2, 35), Math.floor(D * 0.75));
    return W + 'x' + H + 'x' + D + ':' + seed + ':' + s0 + ':' + s1;
  }

  function getSeaLevel() {
    try {
      if (WIN.__seaNow && typeof WIN.__seaNow === 'function') {
        var sn = WIN.__seaNow();
        if (isFinite(sn) && sn > 5 && sn < H - 5) return sn | 0;
      }
    } catch (_) {}
    try { if (typeof SEA === 'number' && SEA > 5 && SEA < H - 5) return SEA | 0; } catch (_) {}
    return 41;
  }

  /* ---------------- Main World Placement (deterministic, spawn-safe, castle-safe) ---------------- */
  function buildWorldLandmarks(worldId) {
    clearRoot();
    removeLegacyV1Root();
    if (isOff() || !ready() || !isOverworld()) return;

    var castles = readCastles();
    var existingSpots = readExistingSurfaceSpots();
    var sx = (typeof P !== 'undefined' && P && isFinite(P.x)) ? P.x : W * 0.5;
    var sz = (typeof P !== 'undefined' && P && isFinite(P.z)) ? P.z : D * 0.5;
    if (!STATE.lockedOrigin || STATE.worldKey !== worldId) {
      STATE.lockedOrigin = [Math.floor(sx), Math.floor(sz)];
    }
    sx = STATE.lockedOrigin[0];
    sz = STATE.lockedOrigin[1];

    var sea = getSeaLevel();
    var wseed = (typeof WSEED !== 'undefined' && isFinite(+WSEED)) ? (+WSEED) : 1347;

    var graniteList = [];
    var pictishList = [];
    var bridgeList = [];
    var ironList = [];
    var lanternList = [];
    var oakList = [];
    var heatherList = [];
    var gorseList = [];
    var placed = [];
    var minCastle = Infinity;
    var minSpawn = Infinity;

    function validSpot(x, z, margin) {
      if (x < margin || z < margin || x >= W - margin || z >= D - margin) return false;
      var ds = Math.hypot(x - sx, z - sz);
      if (ds < 24) return false;
      var dc = castleClearance(castles, x, z);
      if (dc < 16) return false;
      return true;
    }

    function farFromPlaced(x, z, minD) {
      for (var i = 0; i < placed.length; i++) {
        if (Math.hypot(x - placed[i][0], z - placed[i][1]) < minD) return false;
      }
      return true;
    }

    function farFromExisting(x, z, minD) {
      for (var i = 0; i < existingSpots.length; i++) {
        if (Math.hypot(x - existingSpots[i][0], z - existingSpots[i][1]) < minD) return false;
      }
      return true;
    }

    function recordLandmark(type, x, y, z) {
      placed.push([x, z]);
      STATE.landmarks.push({ type: type, x: +x.toFixed(1), y: +y.toFixed(1), z: +z.toFixed(1) });
      var ds = Math.hypot(x - sx, z - sz);
      if (ds < minSpawn) minSpawn = ds;
      var dc = castleClearance(castles, x, z);
      if (dc < minCastle) minCastle = dc;
    }

    function placeBush(x, z, yaw, sc, isGorse) {
      var bg = groundTop(Math.floor(x), Math.floor(z));
      if (bg <= sea - 1 || !isNaturalGround(getBlock(Math.floor(x), bg, Math.floor(z)))) return;
      if (isGorse) pushMat(gorseList, x, bg + 0.96, z, 0, yaw, 0, sc, sc * 0.94, sc);
      else pushMat(heatherList, x, bg + 0.96, z, 0, yaw, 0, sc, sc * 0.92, sc);
    }

    /* 1. PICTISH STANDING STONE CIRCLES (up to 2, open Highland clearings, tree-free!) */
    var circlesBuilt = 0;
    for (var ci = 0; ci < 160 && circlesBuilt < 2; ci++) {
      var ang = hsh(wseed + 17, ci, 901) * Math.PI * 2;
      var dist = 30 + hsh(wseed + 17, ci, 902) * Math.min(72, Math.max(26, Math.min(W, D) * 0.36));
      var cx = Math.floor(sx + Math.cos(ang) * dist);
      var cz = Math.floor(sz + Math.sin(ang) * dist);
      if (!validSpot(cx, cz, 12) || !farFromPlaced(cx, cz, 28) || !farFromExisting(cx, cz, 18)) continue;
      var fp = footprintMinGround(cx, cz, 5);
      if (!fp || fp.minY <= sea + 1 || (fp.maxY - fp.minY) > 2) continue;
      if (!isNaturalGround(getBlock(cx, fp.centerY, cz))) continue;
      if (ci < 110 && !treeFree(cx, cz, 5)) continue;

      var rad = 4.6;
      for (var si = 0; si < 8; si++) {
        var sa = (si / 8) * Math.PI * 2 + hsh(ci, si, 907) * 0.14;
        var mx = cx + 0.5 + Math.cos(sa) * rad;
        var mz = cz + 0.5 + Math.sin(sa) * rad;
        var sg = groundTop(Math.floor(mx), Math.floor(mz));
        if (sg <= sea) continue;
        var tiltX = (hsh(ci, si, 911) - 0.5) * 0.14;
        var tiltZ = (hsh(ci, si, 912) - 0.5) * 0.14;
        if (si === 0 || si === 4) {
          var ph = 3.8 + hsh(ci, si, 913) * 0.9;
          pushMat(pictishList, mx, sg + 0.85, mz, tiltX * 0.4, -sa + Math.PI * 0.5, tiltZ * 0.4, 1.38, ph, 1.25);
        } else {
          var mh = 3.1 + hsh(ci, si, 914) * 1.3;
          pushMat(graniteList, mx, sg + 0.82, mz, tiltX, sa, tiltZ, 1.16 + hsh(ci, si, 915) * 0.34, mh, 0.96 + hsh(ci, si, 916) * 0.28);
        }
      }
      /* Low central mossy altar stone */
      pushMat(graniteList, cx + 0.5, fp.minY + 0.72, cz + 0.5, 0.03, hsh(ci, 9, 919) * 3.1, -0.02, 1.85, 1.02, 1.35);

      /* Framing 3D heather & gorse bush clusters */
      for (var fi = 0; fi < 7; fi++) {
        var fa = (fi / 7) * Math.PI * 2 + 0.35;
        var fx = cx + 0.5 + Math.cos(fa) * (rad + 1.15);
        var fz = cz + 0.5 + Math.sin(fa) * (rad + 1.15);
        placeBush(fx, fz, fa, 0.94 + hsh(ci, fi, 921) * 0.38, fi % 3 === 0);
      }

      recordLandmark('standing_stone_circle', cx + 0.5, fp.centerY + 1, cz + 0.5);
      circlesBuilt++;
    }
    STATE.counts.circles = circlesBuilt;

    /* 2. STEPPED DRY-STANE TRAIL WAYPOINT CAIRNS, FORGED-IRON 4-POST LANTERNS & LOW DYKES (up to 3) */
    var cairnsBuilt = 0;
    for (var ti = 0; ti < 130 && cairnsBuilt < 3; ti++) {
      var tang = hsh(wseed + 41, ti, 931) * Math.PI * 2;
      var tdist = 27 + hsh(wseed + 41, ti, 932) * Math.min(64, Math.max(22, Math.min(W, D) * 0.34));
      var tx = Math.floor(sx + Math.cos(tang) * tdist);
      var tz = Math.floor(sz + Math.sin(tang) * tdist);
      if (!validSpot(tx, tz, 10) || !farFromPlaced(tx, tz, 22) || !farFromExisting(tx, tz, 15)) continue;
      var tfp = footprintMinGround(tx, tz, 2);
      if (!tfp || tfp.minY <= sea + 1 || (tfp.maxY - tfp.minY) > 2) continue;
      if (!isNaturalGround(getBlock(tx, tfp.centerY, tz))) continue;
      if (ti < 90 && !treeFree(tx, tz, 3)) continue;

      var baseY = tfp.minY + 0.88;
      var cx0 = tx + 0.5, cz0 = tz + 0.5;

      /* Tier 1: wide rugged base ring (core + 6 staggered dry-stane boulders) */
      pushMat(graniteList, cx0, baseY, cz0, 0, tang, 0, 1.30, 0.72, 1.26);
      for (var b1 = 0; b1 < 6; b1++) {
        var a1 = tang + (b1 / 6) * Math.PI * 2;
        pushMat(graniteList, cx0 + Math.cos(a1) * 0.56, baseY - 0.02, cz0 + Math.sin(a1) * 0.56, 0.04, a1 + 0.4, -0.04, 0.68, 0.62 + hsh(ti, b1, 933) * 0.14, 0.56);
      }
      /* Tier 2: mid-lower masonry ring (core + 5 offset stones) */
      pushMat(graniteList, cx0, baseY + 0.58, cz0, 0, tang + 0.5, 0, 0.96, 0.62, 0.94);
      for (var b2 = 0; b2 < 5; b2++) {
        var a2 = tang + 0.36 + (b2 / 5) * Math.PI * 2;
        pushMat(graniteList, cx0 + Math.cos(a2) * 0.40, baseY + 0.56, cz0 + Math.sin(a2) * 0.40, -0.03, a2, 0.03, 0.56, 0.54 + hsh(ti, b2, 934) * 0.12, 0.48);
      }
      /* Tier 3: upper shoulder ring (core + 4 stones) */
      pushMat(graniteList, cx0, baseY + 1.10, cz0, 0, tang + 1.1, 0, 0.66, 0.50, 0.64);
      for (var b3 = 0; b3 < 4; b3++) {
        var a3 = tang + 0.78 + (b3 / 4) * Math.PI * 2;
        pushMat(graniteList, cx0 + Math.cos(a3) * 0.26, baseY + 1.08, cz0 + Math.sin(a3) * 0.26, 0.02, a3, -0.02, 0.44, 0.44 + hsh(ti, b3, 935) * 0.10, 0.38);
      }
      /* Rugged mossy granite capstone + flush-seated forged-iron 4-post amber lantern */
      var capY = baseY + 1.54;
      pushMat(graniteList, cx0, capY, cz0, 0.01, tang + 0.2, -0.01, 1.24, 0.34, 1.20);
      var capTopY = capY + 0.34;
      pushMat(ironList, cx0, capTopY - 0.04, cz0, 0, tang, 0, 1.0, 1.0, 1.0);
      pushMat(lanternList, cx0, capTopY - 0.02, cz0, 0, tang, 0, 1.0, 1.0, 1.0);

      /* Terrain-hugging low dry-stane dyke segments */
      var dirA = tang + Math.PI * 0.5;
      for (var di = 1; di <= 3; di++) {
        var dx = cx0 + Math.cos(dirA) * (di * 1.55 + 0.65);
        var dz = cz0 + Math.sin(dirA) * (di * 1.55 + 0.65);
        var dg = groundTop(Math.floor(dx), Math.floor(dz));
        if (dg <= sea || Math.abs(dg - tfp.centerY) > 2) continue;
        pushMat(graniteList, dx, dg + 0.78, dz, 0, -dirA, 0, 1.55, 0.98 + hsh(ti, di, 937) * 0.18, 0.72);
      }

      /* Companion heather & gorse bush clusters */
      placeBush(cx0 - Math.cos(dirA) * 1.65, cz0 - Math.sin(dirA) * 1.65, tang, 1.10, false);
      placeBush(cx0 + Math.cos(tang) * 1.75, cz0 + Math.sin(tang) * 1.75, tang + 1.1, 1.04, true);

      recordLandmark('trail_cairn_dyke', cx0, tfp.centerY + 1, cz0);
      cairnsBuilt++;
    }
    STATE.counts.cairns = cairnsBuilt;

    /* 3. ARCHED SCOTTISH STONE PACKHORSE BRIDGES (up to 2 verified water inlets / burns / terrain dips) */
    var bridgesBuilt = 0;
    var scanMinX = Math.max(12, Math.floor(sx - 92));
    var scanMaxX = Math.min(W - 13, Math.floor(sx + 92));
    var scanMinZ = Math.max(12, Math.floor(sz - 92));
    var scanMaxZ = Math.min(D - 13, Math.floor(sz + 92));
    var bridgeCandidates = [];
    var axes = [[1, 0, 0], [0, 1, Math.PI * 0.5]];

    for (var bx = scanMinX; bx <= scanMaxX; bx += 3) {
      for (var bz = scanMinZ; bz <= scanMaxZ; bz += 3) {
        if (!validSpot(bx, bz, 10)) continue;
        for (var ai = 0; ai < 2; ai++) {
          var adx = axes[ai][0], adz = axes[ai][1], aYaw = axes[ai][2];
          /* Check span from -halfSpan to +halfSpan (halfSpan = 3 -> 6-block crossing) */
          var gL = groundTop(bx - adx * 3, bz - adz * 3);
          var gR = groundTop(bx + adx * 3, bz + adz * 3);
          if (gL < sea - 1 || gR < sea - 1 || Math.abs(gL - gR) > 1) continue;
          if (!isNaturalGround(getBlock(bx - adx * 3, gL, bz - adz * 3))) continue;
          if (!isNaturalGround(getBlock(bx + adx * 3, gR, bz + adz * 3))) continue;
          var bankY = Math.min(gL, gR);
          var waterHits = 0, dipHits = 0, blocked = false;
          for (var sp = -2; sp <= 2; sp++) {
            var mx = bx + adx * sp, mz = bz + adz * sp;
            var mg = groundTop(mx, mz);
            if (mg > bankY) { blocked = true; break; }
            var wb = getBlock(mx, sea - 1, mz);
            var ab = getBlock(mx, sea, mz);
            if (isWater(wb) && ab === 0) waterHits++;
            else if (mg <= bankY - 1) dipHits++;
          }
          if (blocked) continue;
          if (waterHits >= 2 || dipHits >= 3) {
            var score = waterHits * 4 + dipHits * 2 - Math.abs(Math.hypot(bx - sx, bz - sz) - 48) * 0.05;
            bridgeCandidates.push({ x: bx, z: bz, bankY: bankY, yaw: aYaw, adx: adx, adz: adz, score: score, water: waterHits >= 2 });
          }
        }
      }
    }
    bridgeCandidates.sort(function (a, b) { return b.score - a.score; });

    for (var bci = 0; bci < bridgeCandidates.length && bridgesBuilt < 2; bci++) {
      var bc = bridgeCandidates[bci];
      if (!farFromPlaced(bc.x, bc.z, 26) || !farFromExisting(bc.x, bc.z, 16)) continue;
      if (!treeFree(bc.x, bc.z, 3)) continue;
      /* Seat bridge deck flush with bank top (bankY + 1.0); abutments reach down to bankY - 1.1 */
      var bridgeY = bc.bankY + 1.02;
      pushMat(bridgeList, bc.x + 0.5, bridgeY, bc.z + 0.5, 0, bc.yaw, 0, 1.05, 1.0, 1.0);
      /* Flanking mossy bank boulders & heather/gorse tufts anchoring both approaches */
      var px0 = -bc.adz, pz0 = bc.adx;
      for (var end = -1; end <= 1; end += 2) {
        var ax = bc.x + 0.5 + bc.adx * end * 3.6;
        var az = bc.z + 0.5 + bc.adz * end * 3.6;
        for (var sd = -1; sd <= 1; sd += 2) {
          var sx0 = ax + px0 * sd * 1.75, sz0 = az + pz0 * sd * 1.75;
          var sg0 = groundTop(Math.floor(sx0), Math.floor(sz0));
          if (sg0 >= sea - 1) {
            pushMat(graniteList, sx0, sg0 + 0.72, sz0, 0.05, end + sd, -0.04, 0.92, 0.62, 0.80);
          }
        }
        placeBush(ax + px0 * 2.2 * end, az + pz0 * 2.2 * end, bc.yaw + end, 1.02, end > 0);
      }
      recordLandmark('stone_packhorse_bridge', bc.x + 0.5, bridgeY + 0.6, bc.z + 0.5);
      bridgesBuilt++;
    }
    STATE.counts.bridges = bridgesBuilt;

    /* 4. LOCH SHORELINES: WEATHERED OAK JETTY + MOORING POSTS & SUNKEN MOSSY SHORELINE BOULDERS */
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    var jettyCandidates = [];
    var shoreCandidates = [];

    for (var lx = scanMinX; lx <= scanMaxX; lx += 2) {
      for (var lz = scanMinZ; lz <= scanMaxZ; lz += 2) {
        if (!validSpot(lx, lz, 10)) continue;
        var lg = groundTop(lx, lz);
        if (lg < sea - 1 || lg > sea + 1) continue;
        if (!isNaturalGround(getBlock(lx, lg, lz))) continue;

        for (var dIdx = 0; dIdx < 4; dIdx++) {
          var ddx = dirs[dIdx][0], ddz = dirs[dIdx][1];
          var w1 = getBlock(lx + ddx, sea - 1, lz + ddz);
          var a1 = getBlock(lx + ddx, sea, lz + ddz);
          if (!isWater(w1) || a1 !== 0) continue;

          /* Real shoreline edge found! Check how far open water extends */
          var openLen = 1;
          for (var step = 2; step <= 6; step++) {
            var wb = getBlock(lx + ddx * step, sea - 1, lz + ddz * step);
            var ab = getBlock(lx + ddx * step, sea, lz + ddz * step);
            if (isWater(wb) && ab === 0) openLen = step; else break;
          }
          var distSp = Math.hypot(lx - sx, lz - sz);
          if (openLen >= 4) {
            jettyCandidates.push({ x: lx, z: lz, g: lg, ddx: ddx, ddz: ddz, openLen: openLen, score: openLen * 3 - Math.abs(distSp - 44) * 0.08 });
          }
          shoreCandidates.push({ x: lx, z: lz, g: lg, ddx: ddx, ddz: ddz, score: hsh(lx, lz, 947) - Math.abs(distSp - 46) * 0.005 });
          break;
        }
      }
    }

    jettyCandidates.sort(function (a, b) { return b.score - a.score; });
    var jettiesBuilt = 0;
    for (var jci = 0; jci < jettyCandidates.length && jettiesBuilt < 2; jci++) {
      var jc = jettyCandidates[jci];
      if (!farFromPlaced(jc.x, jc.z, 24) || !farFromExisting(jc.x, jc.z, 14)) continue;
      if (!treeFree(jc.x, jc.z, 2)) continue;

      var ddx0 = jc.ddx, ddz0 = jc.ddz;
      var yaw = Math.atan2(ddx0, ddz0);
      var px = -ddz0, pz = ddx0;
      var deckY = sea + 0.34;

      /* Shore sill timber buried firmly into the bank */
      pushMat(oakList, jc.x + 0.5 - ddx0 * 0.15, deckY - 0.14, jc.z + 0.5 - ddz0 * 0.15, 0, yaw, 0, 2.35, 0.28, 0.42);
      /* 5 weathered oak deck planks extending cleanly out over the loch */
      for (var pl = 0; pl < 5; pl++) {
        var plx = jc.x + 0.5 + ddx0 * (pl * 0.96 + 0.38);
        var plz = jc.z + 0.5 + ddz0 * (pl * 0.96 + 0.38);
        pushMat(oakList, plx, deckY, plz, 0, yaw, 0, 2.24, 0.15, 0.84);
      }
      /* 2 longitudinal side stringer beams under the planks */
      for (var stSide = -1; stSide <= 1; stSide += 2) {
        pushMat(oakList, jc.x + 0.5 + ddx0 * 2.25 + px * stSide * 0.88, deckY - 0.16, jc.z + 0.5 + ddz0 * 2.25 + pz * stSide * 0.88, 0, yaw, 0, 0.20, 0.22, 4.6);
      }
      /* 6 deep timber pilings anchored down into the loch bed (y = deckY - 2.4 to deckY) */
      for (var side = -1; side <= 1; side += 2) {
        for (var row = 0; row < 3; row++) {
          var postX = jc.x + 0.5 + ddx0 * (0.45 + row * 1.90) + px * side * 0.94;
          var postZ = jc.z + 0.5 + ddz0 * (0.45 + row * 1.90) + pz * side * 0.94;
          pushMat(oakList, postX, deckY - 1.15, postZ, 0, yaw, 0, 0.24, 2.85, 0.24);
        }
      }
      /* 2 stout oak mooring bollards at the jetty head */
      for (var bs = -1; bs <= 1; bs += 2) {
        var bx0 = jc.x + 0.5 + ddx0 * 4.25 + px * bs * 0.90;
        var bz0 = jc.z + 0.5 + ddz0 * 4.25 + pz * bs * 0.90;
        pushMat(oakList, bx0, deckY + 0.36, bz0, 0, yaw, 0, 0.30, 0.64, 0.30);
      }
      /* Sunken mossy granite shoreline boulders anchoring the bank approach */
      for (var sh = -1; sh <= 1; sh += 2) {
        var shx = jc.x + 0.5 - ddx0 * 0.35 + px * sh * 1.45;
        var shz = jc.z + 0.5 - ddz0 * 0.35 + pz * sh * 1.45;
        var shg = groundTop(Math.floor(shx), Math.floor(shz));
        if (shg >= sea - 2) {
          pushMat(graniteList, shx, shg + 0.72, shz, 0.08, sh * 1.2, -0.06, 1.05, 0.68, 0.88);
        }
      }
      placeBush(jc.x + 0.5 - ddx0 * 1.4 + px * 1.5, jc.z + 0.5 - ddz0 * 1.4 + pz * 1.5, yaw, 1.02, false);

      recordLandmark('lochside_oak_jetty', jc.x + 0.5 + ddx0 * 2.2, deckY + 0.5, jc.z + 0.5 + ddz0 * 2.2);
      jettiesBuilt++;
    }
    STATE.counts.jetties = jettiesBuilt;

    /* Sunken mossy shoreline boulders & weathered mooring posts along real loch water edges (up to 10 clusters) */
    shoreCandidates.sort(function (a, b) { return b.score - a.score; });
    var shoreBuilt = 0;
    for (var sci = 0; sci < shoreCandidates.length && shoreBuilt < 10; sci++) {
      var sc = shoreCandidates[sci];
      if (!farFromPlaced(sc.x, sc.z, 12) || !farFromExisting(sc.x, sc.z, 10)) continue;
      var sYaw = Math.atan2(sc.ddx, sc.ddz);
      var spx = -sc.ddz, spz = sc.ddx;
      /* Primary half-submerged mossy shoreline boulder */
      pushMat(graniteList, sc.x + 0.5 + sc.ddx * 0.55, sea - 0.18, sc.z + 0.5 + sc.ddz * 0.55, 0.09, sYaw + 0.4, -0.07, 1.28, 0.82, 1.06);
      /* Secondary flanking shoreline stone */
      pushMat(graniteList, sc.x + 0.5 + spx * 1.05 + sc.ddx * 0.25, sea - 0.28, sc.z + 0.5 + spz * 1.05 + sc.ddz * 0.25, -0.06, sYaw + 1.9, 0.08, 0.92, 0.62, 0.82);
      /* Every 3rd shoreline cluster gets a weathered oak mooring post rising from the shallows */
      if (shoreBuilt % 3 === 0) {
        pushMat(oakList, sc.x + 0.5 + sc.ddx * 1.15 - spx * 0.75, sea - 0.20, sc.z + 0.5 + sc.ddz * 1.15 - spz * 0.75, 0.05, sYaw, -0.04, 0.24, 2.25, 0.24);
      }
      /* Highland heather/gorse tuft tucked on the bank behind the boulders */
      placeBush(sc.x + 0.5 - sc.ddx * 0.9 - spx * 0.6, sc.z + 0.5 - sc.ddz * 0.9 - spz * 0.6, sYaw, 0.96, shoreBuilt % 3 === 1);
      placed.push([sc.x + 0.5, sc.z + 0.5]);
      shoreBuilt++;
    }
    STATE.counts.shoreClusters = shoreBuilt;

    /* 5. HIGHLAND ROCKY CRAGS (up to 4 tiered dark-weathered Scottish granite crag outcrops with 3D heather/gorse) */
    var cragCandidates = [];
    for (var rx = scanMinX; rx <= scanMaxX; rx += 4) {
      for (var rz = scanMinZ; rz <= scanMaxZ; rz += 4) {
        if (!validSpot(rx, rz, 10)) continue;
        var rfp = footprintMinGround(rx, rz, 3);
        if (!rfp || rfp.minY <= sea + 2) continue;
        if (!isNaturalGround(getBlock(rx, rfp.centerY, rz))) continue;
        var relief = rfp.maxY - rfp.minY;
        var elev = rfp.centerY - sea;
        if (relief >= 1 || elev >= 4) {
          var rScore = relief * 3.5 + elev * 1.2 + hsh(rx, rz, 971) * 2.0 - Math.abs(Math.hypot(rx - sx, rz - sz) - 52) * 0.04;
          cragCandidates.push({ x: rx, z: rz, fp: rfp, score: rScore });
        }
      }
    }
    cragCandidates.sort(function (a, b) { return b.score - a.score; });

    var cragsBuilt = 0;
    for (var rci = 0; rci < cragCandidates.length && cragsBuilt < 4; rci++) {
      var rc = cragCandidates[rci];
      if (!farFromPlaced(rc.x, rc.z, 22) || !farFromExisting(rc.x, rc.z, 14)) continue;
      if (!treeFree(rc.x, rc.z, 3)) continue;

      var rYaw = hsh(rc.x, rc.z, 977) * Math.PI * 2;
      var rx0 = rc.x + 0.5, rz0 = rc.z + 0.5;
      var ryBase = rc.fp.minY + 0.72;

      /* Tier 1: Tall angled upper Highland granite crag spine (deeply rooted into slope) */
      pushMat(graniteList, rx0, ryBase + 0.40, rz0, 0.14, rYaw, -0.10, 1.95, 2.55, 1.45);
      /* Tier 2: 2 flanking jutting mid-tier granite ledges */
      for (var mid = -1; mid <= 1; mid += 2) {
        var ma = rYaw + mid * 1.35;
        var mx1 = rx0 + Math.cos(ma) * 1.35, mz1 = rz0 + Math.sin(ma) * 1.35;
        var mg1 = groundTop(Math.floor(mx1), Math.floor(mz1));
        if (mg1 > sea) {
          pushMat(graniteList, mx1, mg1 + 0.65, mz1, 0.10 * mid, ma + 0.5, -0.08, 1.55, 1.65 + (mid > 0 ? 0.35 : 0), 1.25);
        }
      }
      /* Tier 3: 3 lower scree / talus granite boulders stepping down the slope */
      for (var lo = 0; lo < 3; lo++) {
        var la = rYaw + 0.6 + (lo / 3) * Math.PI * 2;
        var lx1 = rx0 + Math.cos(la) * 2.25, lz1 = rz0 + Math.sin(la) * 2.25;
        var lg1 = groundTop(Math.floor(lx1), Math.floor(lz1));
        if (lg1 > sea) {
          pushMat(graniteList, lx1, lg1 + 0.62, lz1, 0.08, la, -0.09, 1.20 + hsh(rci, lo, 983) * 0.45, 0.92 + hsh(rci, lo, 984) * 0.42, 1.02);
        }
      }
      /* 4 lush 3D heather & gorse tufts clinging to the crag ledges & base */
      for (var cf = 0; cf < 4; cf++) {
        var cfa = rYaw + 0.25 + (cf / 4) * Math.PI * 2;
        var cfx = rx0 + Math.cos(cfa) * (1.85 + (cf % 2) * 0.75);
        var cfz = rz0 + Math.sin(cfa) * (1.85 + (cf % 2) * 0.75);
        placeBush(cfx, cfz, cfa, 0.95 + hsh(rci, cf, 989) * 0.35, cf % 2 === 1);
      }

      recordLandmark('highland_rocky_crag', rx0, rc.fp.centerY + 1.2, rz0);
      cragsBuilt++;
    }
    STATE.counts.crags = cragsBuilt;

    /* ---------------- Commit up to 8 InstancedMeshes (0 dynamic lights, 0 rAF) ---------------- */
    var tp = ensureTextures();
    ensureRoot();

    var dummy = new THREE.Object3D();
    function addInstanced(list, geo, mat, name) {
      if (!list.length) { geo.dispose(); mat.dispose(); return; }
      var im = new THREE.InstancedMesh(geo, mat, list.length);
      im.name = name;
      im.frustumCulled = false;
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(it.rx, it.ry, it.rz);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      root.add(im);
      meshes.push(im);
      geos.push(geo);
      mats.push(mat);
      STATE.drawCalls++;
      STATE.instanceCount += list.length;
    }

    addInstanced(
      graniteList,
      makeRoughStoneGeo(),
      new THREE.MeshStandardMaterial({ map: tp.granite.map, bumpMap: tp.granite.bumpMap, bumpScale: 0.11, roughness: 0.94, metalness: 0.02 }),
      'lt350_granite'
    );
    addInstanced(
      pictishList,
      makePictishSlabGeo(),
      new THREE.MeshStandardMaterial({ map: tp.pictish.map, bumpMap: tp.pictish.bumpMap, bumpScale: 0.18, roughness: 0.89, metalness: 0.04 }),
      'lt350_pictish'
    );
    addInstanced(
      bridgeList,
      makePackhorseBridgeGeo(),
      new THREE.MeshStandardMaterial({ map: tp.granite.map, bumpMap: tp.granite.bumpMap, bumpScale: 0.12, roughness: 0.93, metalness: 0.02, vertexColors: true }),
      'lt350_bridge'
    );
    addInstanced(
      ironList,
      makeIronLanternFrameGeo(),
      new THREE.MeshStandardMaterial({ map: tp.iron.map, bumpMap: tp.iron.bumpMap, bumpScale: 0.05, roughness: 0.56, metalness: 0.74 }),
      'lt350_iron'
    );
    addInstanced(
      lanternList,
      makeLanternCoreGeo(),
      new THREE.MeshLambertMaterial({ color: 0xffc864, emissive: 0xe68a1e, emissiveIntensity: 0.94 }),
      'lt350_lanterns'
    );
    addInstanced(
      oakList,
      makeOakBeamGeo(),
      new THREE.MeshStandardMaterial({ map: tp.oak.map, bumpMap: tp.oak.bumpMap, bumpScale: 0.09, roughness: 0.88, metalness: 0.02 }),
      'lt350_oak'
    );
    addInstanced(
      heatherList,
      makeHighlandBushGeo(841),
      new THREE.MeshStandardMaterial({ map: tp.heather.map, bumpMap: tp.heather.bumpMap, bumpScale: 0.08, roughness: 0.92, metalness: 0.0, vertexColors: true }),
      'lt350_heather'
    );
    addInstanced(
      gorseList,
      makeHighlandBushGeo(853),
      new THREE.MeshStandardMaterial({ map: tp.gorse.map, bumpMap: tp.gorse.bumpMap, bumpScale: 0.08, roughness: 0.91, metalness: 0.0, vertexColors: true }),
      'lt350_gorse'
    );

    STATE.built = 1;
    STATE.worldKey = worldId;
    STATE.landmarkCount = STATE.landmarks.length;
    STATE.minCastleClearance = isFinite(minCastle) ? +minCastle.toFixed(1) : Infinity;
    STATE.minSpawnDist = isFinite(minSpawn) ? +minSpawn.toFixed(1) : Infinity;
    syncUndergroundVisibility();
  }

  function syncUndergroundVisibility() {
    if (!root) return;
    try {
      var underground = (typeof P !== 'undefined' && P && P.y < -12) ||
        !!(WIN.__chunkUnload338 && WIN.__chunkUnload338.active);
      root.visible = !underground && isOverworld();
    } catch (_) {}
  }

  function tick() {
    try {
      removeLegacyV1Root();
      if (isOff()) {
        STATE.enabled = 0;
        if (STATE.built) clearRoot();
        return;
      }
      STATE.enabled = 1;
      if (!ready()) return;
      if (!isOverworld()) {
        if (root) root.visible = false;
        return;
      }
      var wid = computeWorldId();
      if (!STATE.built || STATE.worldKey !== wid) {
        buildWorldLandmarks(wid);
      } else {
        syncUndergroundVisibility();
      }
    } catch (e) {
      ERR('tick', e);
    }
  }

  function teleportTo(index) {
    try {
      if (!STATE.landmarks.length || typeof P === 'undefined' || !P) return null;
      var i = ((index | 0) % STATE.landmarks.length + STATE.landmarks.length) % STATE.landmarks.length;
      var lm = STATE.landmarks[i];
      var dist = lm.type === 'standing_stone_circle' ? 9.2
        : (lm.type === 'stone_packhorse_bridge' ? 8.2
        : (lm.type === 'highland_rocky_crag' ? 7.8
        : (lm.type === 'lochside_oak_jetty' ? 7.2 : 5.4)));
      var bestVx = lm.x - dist * 0.72, bestVz = lm.z + dist * 0.72, bestVy = lm.y + 1.2;
      for (var aIdx = 0; aIdx < 8; aIdx++) {
        var a = aIdx * (Math.PI * 0.25) + 0.65;
        var vx = lm.x + Math.cos(a) * dist;
        var vz = lm.z + Math.sin(a) * dist;
        var vg = groundTop(Math.floor(vx), Math.floor(vz));
        if (vg <= 0) continue;
        var bEye = getBlock(Math.floor(vx), vg + 2, Math.floor(vz));
        var bBody = getBlock(Math.floor(vx), vg + 1, Math.floor(vz));
        if (bEye === 0 && bBody === 0) {
          bestVx = vx; bestVz = vz; bestVy = vg + 1.1;
          break;
        }
      }
      P.x = bestVx; P.y = bestVy; P.z = bestVz;
      if (isFinite(P.vx)) P.vx = 0;
      if (isFinite(P.vy)) P.vy = 0;
      if (isFinite(P.vz)) P.vz = 0;
      var dx = lm.x - bestVx, dy = (lm.y + 1.2) - (bestVy + 1.55), dz = lm.z - bestVz;
      P.yaw = Math.atan2(-dx, -dz);
      P.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      return { index: i, landmark: lm, viewer: { x: bestVx, y: bestVy, z: bestVz, yaw: P.yaw, pitch: P.pitch } };
    } catch (e) {
      ERR('teleportTo', e);
      return null;
    }
  }

  var api = {
    stats: function () {
      return {
        ver: STATE.ver,
        enabled: STATE.enabled,
        built: STATE.built,
        worldKey: STATE.worldKey,
        lockedOrigin: STATE.lockedOrigin ? STATE.lockedOrigin.slice() : null,
        landmarkCount: STATE.landmarkCount,
        instanceCount: STATE.instanceCount,
        drawCalls: STATE.drawCalls,
        counts: Object.assign({}, STATE.counts),
        minCastleClearance: isFinite(STATE.minCastleClearance) ? STATE.minCastleClearance : null,
        minSpawnDist: isFinite(STATE.minSpawnDist) ? STATE.minSpawnDist : null,
        visible: root ? !!root.visible : false,
        landmarks: STATE.landmarks.slice(),
        err: STATE.err
      };
    },
    teleportTo: teleportTo,
    rebuild: function () {
      STATE.built = 0; STATE.worldKey = '';
      tick();
      return api.stats();
    }
  };

  WIN.__landmarks347 = api;
  WIN.__landmarks350 = api;

  setTimeout(tick, 680);
  setInterval(tick, 1200);
})(typeof window !== 'undefined' ? window : this);
