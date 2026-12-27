
/* GLX-HIGHLAND-ATMO-335 (Earth Accuracy 3d): Scottish Highland Atmosphere, Loch Water & Trail Landmarks for 1.2.336.
   Strictly additive: one script, no old code edited or deleted.
   a) Richer Scottish loch water: deeper teal-slate tone, cleaner translucency and a subtle animated ripple shimmer
      chained onto the existing water shader (underwater view and swimming untouched).
   b) Highland sky: soft day/night-matched mist tint on the distance fog (golden at dawn/dusk, blue-silver by day,
      deep indigo at night) plus one merged layer of high drifting Scottish clouds that follows the player.
   c) 3-4 weathered-oak Highland fingerpost signposts beside the curved trails outside spawn, pointing toward the
      castles (read-only; nothing placed inside castle grounds), plus one THREE.Points pool of soft sunlit motes.
   d) Off-switches: ?noHighlandAtmo=1, window.__noHighlandAtmo = true, localStorage.glen_nohighlandatmo === '1'.
   Castles are only read (g9castles / __gb6), never drawn on or changed. Zero per-frame allocations. */
(function glxHighlandAtmo335(WIN) {
  'use strict';
  var U = WIN.__highlandAtmo335 = {ver: 'ha335-1', on: 0, off: 0, water: 0, waterShader: 0, waterTint: 0, clouds: 0,
    cloudPuffs: 0, posts: 0, boards: 0, motes: 0, mist: 0, frames: 0, builds: 0, skipped: [], err: null};
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 180); }
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nohighlandatmo') === '1'); } catch (_) { return false; } }
  function isOff() { var q = ''; try { q = String(WIN.location.search || ''); } catch (_) {} return q.indexOf('noHighlandAtmo=1') >= 0 || !!WIN.__noHighlandAtmo || lsOff(); }
  function has(n) { try { return ({scene: typeof scene !== 'undefined', camera: typeof camera !== 'undefined', renderer: typeof renderer !== 'undefined',
    THREE: typeof THREE !== 'undefined', world: typeof world !== 'undefined', P: typeof P !== 'undefined'})[n]; } catch (_) { return false; } }
  function ready() { try { return typeof started !== 'undefined' && !!started && typeof world !== 'undefined' && !!world && has('scene') && has('camera') && has('THREE'); } catch (_) { return false; } }
  function overworld() { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen); } catch (_) { return true; } }
  function hsh(x, z, s) { var h = ((x * 374761393) ^ (z * 668265263) ^ (s * 2246822519)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function softB(b) { try { return !b || PLANT[b] === 1 || LEAFY[b] || LOGGY[b]; } catch (_) { return !b; } }
  var IDX = function (x, y, z) { return (x * H + y) * D + z; };
  function groundTop(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return -1;
    for (var y = H - 2; y > 0; y--) { var b = world[IDX(x, y, z)]; if (b && !softB(b)) return y; }
    return 0;
  }

  /* ---------------- castles (read-only) ---------------- */
  var castleCache = [], castleKey = '';
  function castles() {
    var out = [];
    try { var cs = (typeof g9castles !== 'undefined' && g9castles) || []; for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push({k: String(c[0]), x: +c[1], z: +c[2], r: String(c[0]) === 'citadel' ? 36 : 28}); } } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC ? __gb6.blackC() : null; if (bc && bc.length >= 3 && !out.some(function (o) { return o.k === 'black'; })) out.push({k: 'black', x: +bc[1], z: +bc[2], r: 28}); } catch (_) {}
    var key = out.map(function (o) { return o.k + o.x + ',' + o.z; }).join('|');
    if (key !== castleKey) { castleKey = key; castleCache = out; builtKey = ''; }
    return castleCache;
  }
  function nearCastle(x, z, pad) { var cs = castles(); for (var i = 0; i < cs.length; i++) { var dx = x - cs[i].x, dz = z - cs[i].z, r = cs[i].r + (pad || 0); if (dx * dx + dz * dz < r * r) return true; } return false; }
  function spawnXZ() {
    try { if (typeof g9spawn !== 'undefined' && g9spawn && g9spawn.length) return [g9spawn[0], g9spawn[2]]; } catch (_) {}
    try { if (P) return [Math.floor(P.x), Math.floor(P.z)]; } catch (_) {}
    return [W >> 1, D >> 1];
  }
  var LABEL = {citadel: 'Citadel', turrets: 'Turret Keep', towerhouse: 'Tower House', lochisle: 'Loch Isle Keep', black: 'Black Keep', skeleton: 'Old Keep'};
  function labelFor(k) { return LABEL[k] || 'Highland Keep'; }

  /* ---------------- a) loch water ---------------- */
  var WU = {uHa335T: {value: 0}, uHa335On: {value: 1}};
  var waterSaved = null, waterHooked = false;
  var LOCH = null;
  function patchWater() {
    if (typeof waterMat === 'undefined' || !waterMat) return;
    if (!waterSaved) waterSaved = {hex: waterMat.color.getHex(), spec: waterMat.specular ? waterMat.specular.getHex() : 0, shin: waterMat.shininess, op: waterMat.opacity};
    if (!LOCH) LOCH = new THREE.Color(0x2c7f86);
    /* deeper loch teal-slate: blend the current blue toward teal (re-applied if a later boot step resets the blue) */
    if (waterMat.color.getHex() !== U._lochHex) { waterMat.color.lerp(LOCH, 0.55); U._lochHex = waterMat.color.getHex(); U.waterTint++; }
    waterMat.opacity = Math.min(waterMat.opacity, 0.84);
    if (waterMat.specular) waterMat.specular.setHex(0x2f6f78);
    waterMat.shininess = 40;
    if (!waterHooked) {
      var ob = waterMat.onBeforeCompile, ck = waterMat.customProgramCacheKey;
      waterMat.onBeforeCompile = function (sh, r) {
        if (typeof ob === 'function') ob.call(this, sh, r);
        try {
          if (WU.uHa335On.value < 0.5 || sh.fragmentShader.indexOf('uHa335T') >= 0) return;
          var f = sh.fragmentShader;
          if (f.indexOf('#include <tonemapping_fragment>') < 0) return;
          var decl = 'uniform float uHa335T;\nuniform float uHa335On;\n', wp = '';
          if (f.indexOf('varying vec3 vNgWP;') >= 0) wp = 'vNgWP';
          else if (f.indexOf('varying vec3 vWp;') >= 0) wp = 'vWp';
          if (!wp) return;
          var body = [
            '{',
            '  if (uHa335On > 0.5) {',
            '    vec2 hp = ' + wp + '.xz;',
            '    float r1 = sin(hp.x * 2.9 + hp.y * 1.7 + uHa335T * 1.3) * sin(hp.y * 3.3 - hp.x * 1.1 - uHa335T * 1.1);',
            '    float r2 = sin((hp.x + hp.y) * 5.1 - uHa335T * 1.9) * sin((hp.x - hp.y) * 4.3 + uHa335T * 1.6);',
            '    float shim = smoothstep(0.35, 1.0, r1 * 0.6 + r2 * 0.4);',
            '    float face = gl_FrontFacing ? 1.0 : 0.0;',
            '    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.80, 0.97, 0.99) + vec3(0.0, 0.018, 0.022), 0.35 * face);',
            '    gl_FragColor.rgb += vec3(0.16, 0.21, 0.22) * shim * 0.22 * face;',
            '    gl_FragColor.a = mix(gl_FragColor.a, gl_FragColor.a * 0.96 + 0.02, face);',
            '  }',
            '}',
            '#include <tonemapping_fragment>'].join('\n');
          sh.fragmentShader = decl + f.replace('#include <tonemapping_fragment>', function () { return body; });
          sh.uniforms.uHa335T = WU.uHa335T; sh.uniforms.uHa335On = WU.uHa335On;
          U.waterShader++;
        } catch (e) { ERR('waterSh', e); }
      };
      waterMat.customProgramCacheKey = function () { var k = ''; try { k = ck ? String(ck.call(this)) : ''; } catch (_) {} return k + '|ha335'; };
      waterMat.userData.__ha335PrevOb = ob; waterMat.userData.__ha335PrevCk = ck;
      waterHooked = true;
    }
    if (!U.water || WU.uHa335On.value < 0.5) { WU.uHa335On.value = 1; waterMat.needsUpdate = true; }
    U.water = 1;
  }
  function restoreWater() {
    try {
      if (typeof waterMat === 'undefined' || !waterMat || !waterSaved) return;
      WU.uHa335On.value = 0;
      /* shader chain stays in place (later wrappers may sit on top); uHa335On = 0 makes our shimmer a no-op */
      waterMat.color.setHex(waterSaved.hex); if (waterMat.specular) waterMat.specular.setHex(waterSaved.spec);
      waterMat.shininess = waterSaved.shin; waterMat.opacity = waterSaved.op; waterMat.needsUpdate = true; U._lochHex = -1;
      U.water = 0;
    } catch (e) { ERR('restoreWater', e); }
  }

  /* ---------------- b) mist tint + high clouds ---------------- */
  var MIST_DAY = null, MIST_GOLD = null, MIST_NIGHT = null, skyHooked = false, prevSky = null;
  function tintMist() {
    try {
      if (!active || !scene.fog) return;
      if (WIN.__uw) return;                                   /* eyes underwater: leave the underwater filter alone */
      var ck = typeof caveK === 'number' ? caveK : 0; if (ck > 0.6) return;
      if (!overworld()) return;
      var dl = typeof daylight === 'number' ? daylight : 1;
      var dusk = Math.max(0, 1 - Math.abs(dl - 0.42) * 3.2) * (dl > 0.02 ? 1 : 0);
      var night = 1 - Math.min(1, dl / 0.35);
      var tgt = MIST_DAY, amt = 0.16;
      if (night > 0.5) { tgt = MIST_NIGHT; amt = 0.2; } else if (dusk > 0.25) { tgt = MIST_GOLD; amt = 0.22 * dusk + 0.06; }
      amt *= (1 - ck) * (1 - (typeof weather !== 'undefined' && weather ? weather.dark * 0.5 : 0));
      scene.fog.color.lerp(tgt, amt); scene.background.lerp(tgt, amt * 0.8);
      U.mist++;
    } catch (e) { ERR('mist', e); }
  }
  function hookSky() {
    if (skyHooked || typeof updateSky !== 'function') return;
    prevSky = updateSky;
    updateSky = function () { var r = prevSky.apply(this, arguments); tintMist(); return r; };
    skyHooked = true;
  }

  var root = null, cloudMesh = null, cloudTex = null, postMesh = null, motePts = null;
  function ensureRoot() { if (!root) { root = new THREE.Group(); root.name = 'glxHighlandAtmo335'; } if (!root.parent && has('scene')) scene.add(root); }

  function softCanvas(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function buildClouds() {
    if (cloudMesh) return;
    cloudTex = softCanvas(256, 256, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      var rnd = 12345; function rr() { rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0; return rnd / 4294967296; }
      for (var k = 0; k < 11; k++) {
        var cx = rr() * w, cy = rr() * h, n = 7 + Math.floor(rr() * 6);
        for (var j = 0; j < n; j++) {
          var ox = (rr() - 0.5) * 70, oy = (rr() - 0.5) * 26, rad = 14 + rr() * 22;
          for (var tx = -1; tx <= 1; tx++) for (var ty = -1; ty <= 1; ty++) {   /* tile copies so the texture wraps seamlessly */
            var px = cx + ox + tx * w, py = cy + oy + ty * h;
            var grd = g.createRadialGradient(px, py - rad * 0.15, 0, px, py, rad);
            grd.addColorStop(0, 'rgba(255,255,255,0.34)'); grd.addColorStop(0.55, 'rgba(236,242,248,0.16)'); grd.addColorStop(1, 'rgba(220,230,240,0)');
            g.fillStyle = grd; g.beginPath(); g.arc(px, py, rad, 0, 6.2832); g.fill();
          }
        }
      }
    });
    cloudTex.repeat.set(2.2, 2.2);
    var mat = new THREE.MeshBasicMaterial({map: cloudTex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, opacity: 0.85});
    cloudMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), mat);
    cloudMesh.rotation.x = -Math.PI / 2; cloudMesh.name = 'ha335Clouds'; cloudMesh.renderOrder = -2; cloudMesh.frustumCulled = false;
    root.add(cloudMesh); U.clouds = 1; U.cloudPuffs = 11;
  }

  /* ---------------- c) fingerpost signposts ---------------- */
  var boxCache = {};
  function addBox(mb, cx, cy, cz, sx, sy, sz, yaw, col, k, uvRect) {
    var geo = boxCache.g || (boxCache.g = new THREE.BoxGeometry(1, 1, 1));
    var p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, ix = geo.index;
    var c = Math.cos(yaw), s = Math.sin(yaw), base = mb.p.length / 3;
    for (var i = 0; i < p.count; i++) {
      var lx = p.getX(i) * sx, ly = p.getY(i) * sy, lz = p.getZ(i) * sz;
      mb.p.push(cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c);
      var nx = n.getX(i), nz = n.getZ(i); mb.n.push(nx * c + nz * s, n.getY(i), -nx * s + nz * c);
      var shade = n.getY(i) > 0.5 ? 1.08 : (Math.abs(n.getY(i)) > 0.5 ? 0.7 : 0.92);
      mb.c.push(col[0] * k * shade, col[1] * k * shade, col[2] * k * shade);
      var u = uv.getX(i), v = uv.getY(i);
      if (uvRect) mb.t.push(uvRect[0] + u * uvRect[2], uvRect[1] + v * uvRect[3]); else mb.t.push(u, v);
    }
    for (var q = 0; q < ix.count; q++) mb.i.push(base + ix.getX(q));
  }
  function signTexture(labels) {
    var rows = Math.max(1, labels.length);
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64 * rows; var g = cv.getContext('2d');
    /* atlas: left half = weathered oak grain for posts, right half rows = painted boards */
    g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, 128, cv.height);
    for (var y = 0; y < cv.height; y += 3) { var v = 0.82 + hsh(y, 3, 5) * 0.3; g.fillStyle = 'rgba(' + Math.round(92 * v) + ',' + Math.round(62 * v) + ',' + Math.round(36 * v) + ',0.55)'; g.fillRect(0, y, 128, 1 + Math.round(hsh(y, 7, 9) * 2)); }
    for (var r = 0; r < rows; r++) {
      var y0 = r * 64;
      g.fillStyle = '#8a6840'; g.fillRect(128, y0, 128, 64);
      for (var yy = 4; yy < 64; yy += 5) { g.fillStyle = 'rgba(70,48,26,' + (0.18 + hsh(yy, r, 11) * 0.2).toFixed(2) + ')'; g.fillRect(128, y0 + yy, 128, 1); }
      g.fillStyle = 'rgba(40,30,20,0.35)'; for (var d = 0; d < 5; d++) { g.beginPath(); g.arc(136 + hsh(d, r, 13) * 112, y0 + 6 + hsh(d, r, 17) * 52, 1.4, 0, 6.283); g.fill(); }
      g.strokeStyle = '#3e2a18'; g.lineWidth = 3; g.strokeRect(130, y0 + 2, 124, 60);
      g.fillStyle = '#f1e6c8'; g.font = 'bold 17px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var txt = labels[r]; if (g.measureText(txt).width > 104) { g.font = 'bold 14px Georgia, serif'; }
      g.fillText(txt, 196, y0 + 33);
      /* arrow head painted at the pointed end */
      g.fillStyle = '#f1e6c8'; g.beginPath(); g.moveTo(246, y0 + 33); g.lineTo(236, y0 + 24); g.lineTo(236, y0 + 42); g.closePath(); g.fill();
    }
    var t = new THREE.CanvasTexture(cv); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    return {tex: t, rows: rows};
  }
  var OAK = [0.42, 0.29, 0.17], OAKD = [0.33, 0.22, 0.13], MOSS = [0.36, 0.42, 0.24];
  function buildPosts() {
    if (postMesh) { root.remove(postMesh); postMesh.geometry.dispose(); if (postMesh.material.map) postMesh.material.map.dispose(); postMesh.material.dispose(); postMesh = null; }
    U.posts = 0; U.boards = 0; U.skipped = [];
    var sp = spawnXZ(), sx = sp[0] + 0.5, sz = sp[1] + 0.5, cs = castles().slice();
    cs.sort(function (a, b) { return Math.hypot(a.x - sx, a.z - sz) - Math.hypot(b.x - sx, b.z - sz); });
    var picks = [], labels = [];
    for (var i = 0; i < cs.length && picks.length < 4; i++) {
      var c = cs[i], L = Math.hypot(c.x - sx, c.z - sz); if (L < c.r + 16) continue;
      var ux = (c.x - sx) / L, uz = (c.z - sz) / L, nx = -uz, nz = ux, spot = null;
      /* beside the trail, 11-15 blocks out from spawn; try both sides and a couple of distances */
      var tries = [[13, 2.6], [13, -2.6], [11, 2.6], [15, -2.6], [16, 2.8], [11, -2.8]];
      for (var t = 0; t < tries.length && !spot; t++) {
        var X = Math.floor(sx + ux * tries[t][0] + nx * tries[t][1]), Z = Math.floor(sz + uz * tries[t][0] + nz * tries[t][1]);
        if (X < 2 || Z < 2 || X >= W - 2 || Z >= D - 2 || nearCastle(X, Z, 6)) continue;
        var g = groundTop(X, Z); if (g <= SEA) continue;
        var gb = world[IDX(X, g, Z)]; if (gb === T.WATER) continue;
        var ok = true; for (var q = 0; q < picks.length; q++) if (Math.hypot(picks[q].x - X, picks[q].z - Z) < 5) ok = false;
        if (!ok) continue;
        var flat = true; for (var dx = -1; dx <= 1 && flat; dx++) for (var dz = -1; dz <= 1; dz++) { var gg = groundTop(X + dx, Z + dz); if (gg < 0 || Math.abs(gg - g) > 1) { flat = false; break; } }
        if (!flat) continue;
        spot = {x: X, z: Z, g: g, ang: Math.atan2(-uz, ux), c: c};
      }
      if (spot) { picks.push(spot); labels.push(labelFor(c.k)); } else U.skipped.push(c.k);
    }
    if (!picks.length) return;
    var st = signTexture(labels), mb = {p: [], n: [], c: [], t: [], i: []};
    var grain = [0.0, 0.0, 0.5, 1.0];
    for (var s = 0; s < picks.length; s++) {
      var p0 = picks[s], px = p0.x + 0.5, pz = p0.z + 0.5, base = p0.g + 1, k = 0.9 + hsh(p0.x, p0.z, 31) * 0.18;
      addBox(mb, px, base - 0.15, pz, 0.34, 0.3, 0.34, 0, MOSS, k, grain);                 /* mossy stone footing */
      addBox(mb, px, base + 1.25, pz, 0.16, 2.6, 0.16, hsh(p0.x, p0.z, 37) * 0.3, OAK, k, grain);  /* weathered post */
      addBox(mb, px, base + 2.6, pz, 0.22, 0.1, 0.22, 0.78, OAKD, k, grain);               /* small cap */
      var row = s, v0 = 1 - (row + 1) / st.rows, vh = 1 / st.rows;
      var board = [0.5, v0, 0.5, vh];
      var tilt = (hsh(p0.x, p0.z, 41) - 0.5) * 0.08;
      addBox(mb, px + Math.cos(p0.ang + tilt) * 0.62, base + 2.18, pz - Math.sin(p0.ang + tilt) * 0.62, 1.25, 0.3, 0.06, p0.ang + tilt, [1, 1, 1], 1, board);
      U.boards++;
      if (s % 2 === 1) {   /* small weathered cross-batten lower down, pure dressing */
        addBox(mb, px, base + 1.55, pz, 0.5, 0.12, 0.2, p0.ang + 1.5708, OAKD, 1.0, grain);
      }
      U.posts++;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mb.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mb.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(mb.c, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(mb.t, 2));
    geo.setIndex(mb.i);
    postMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({map: st.tex, vertexColors: true}));
    postMesh.name = 'ha335Signposts'; root.add(postMesh);
    U.postList = picks.map(function (p, j) { return [p.x, p.z, labels[j]]; });
  }

  /* ---------------- c2) sunlit motes ---------------- */
  var MN = 0, mSeed = null, mPos = null;
  function buildMotes() {
    if (motePts) return;
    var mobile = false; try { mobile = !!touchMode; } catch (_) {}
    MN = mobile ? 56 : 96;
    mPos = new Float32Array(MN * 3); mSeed = new Float32Array(MN * 4);
    for (var i = 0; i < MN; i++) { mSeed[i * 4] = Math.random(); mSeed[i * 4 + 1] = Math.random(); mSeed[i * 4 + 2] = Math.random(); mSeed[i * 4 + 3] = 0.5 + Math.random(); mPos[i * 3 + 1] = -9999; }
    var dot = softCanvas(32, 32, function (g) { var r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,236,180,1)'); r.addColorStop(0.4, 'rgba(255,220,150,0.45)'); r.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
    dot.wrapS = dot.wrapT = THREE.ClampToEdgeWrapping;
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    var mat = new THREE.PointsMaterial({map: dot, size: 0.16, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: true});
    motePts = new THREE.Points(geo, mat); motePts.name = 'ha335Motes'; motePts.frustumCulled = false; motePts.renderOrder = 3;
    root.add(motePts); U.motes = MN;
  }
  var mTime = 0, lastT = 0;
  function updateMotes(dt) {
    if (!motePts) return;
    mTime += dt;
    var dl = typeof daylight === 'number' ? daylight : 1, ck = typeof caveK === 'number' ? caveK : 0;
    var vis = overworld() && !WIN.__uw ? Math.max(0, dl - 0.15) * (1 - ck) : 0;
    try { if (typeof weather !== 'undefined' && weather) vis *= (1 - weather.dark * 0.8); } catch (_) {}
    motePts.material.opacity += (Math.min(0.75, vis) - motePts.material.opacity) * Math.min(1, dt * 1.5);
    motePts.visible = motePts.material.opacity > 0.01;
    if (!motePts.visible) return;
    var cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, R = 11;
    for (var i = 0; i < MN; i++) {
      var a = mSeed[i * 4], b = mSeed[i * 4 + 1], c = mSeed[i * 4 + 2], sp = mSeed[i * 4 + 3], o = i * 3;
      var x = cx + (a - 0.5) * 2 * R + Math.sin(mTime * 0.35 * sp + a * 6.28) * 1.2 + mTime * 0.18;
      var z = cz + (c - 0.5) * 2 * R + Math.cos(mTime * 0.27 * sp + c * 6.28) * 1.1;
      var y = cy - 1.5 + b * 5 + Math.sin(mTime * 0.6 * sp + b * 6.28) * 0.35;
      /* wrap into the box around the camera without allocations */
      x = cx + ((((x - cx + R) % (2 * R)) + 2 * R) % (2 * R)) - R;
      z = cz + ((((z - cz + R) % (2 * R)) + 2 * R) % (2 * R)) - R;
      mPos[o] = x; mPos[o + 1] = y; mPos[o + 2] = z;
    }
    motePts.geometry.attributes.position.needsUpdate = true;
  }

  /* ---------------- per-frame (hooked onto renderer.render, zero allocations) ---------------- */
  var renderHooked = false;
  function frame() {
    if (!active || !root) return;
    var now = performance.now(), dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0.016; lastT = now;
    U.frames++;
    try { if (typeof waterUniforms !== 'undefined' && waterUniforms) WU.uHa335T.value = waterUniforms.uTime.value; else WU.uHa335T.value += dt; } catch (_) {}
    var ow = overworld();
    if (cloudMesh) {
      var ck = typeof caveK === 'number' ? caveK : 0, dl = typeof daylight === 'number' ? daylight : 1;
      cloudMesh.visible = ow && ck < 0.7;
      cloudMesh.position.set(camera.position.x, Math.max(camera.position.y + 34, (typeof BASE !== 'undefined' ? BASE : 35) + 50), camera.position.z);
      cloudTex.offset.x += dt * 0.0035; cloudTex.offset.y += dt * 0.0012;
      var b = 0.22 + 0.78 * dl; cloudMesh.material.color.setRGB(b, b * (0.98 + 0.0), b * 1.02);
      cloudMesh.material.opacity = 0.9 * (1 - ck);
    }
    if (postMesh) postMesh.visible = ow;
    updateMotes(dt);
  }
  function hookRender() {
    if (renderHooked || !has('renderer')) return;
    var rr = renderer.render;
    renderer.render = function (sc, cam) { if (sc === scene) { try { frame(); } catch (e) { ERR('frame', e); } } return rr.apply(this, arguments); };
    renderHooked = true;
  }

  /* ---------------- lifecycle ---------------- */
  var active = false, builtKey = '';
  function worldKey() { var s = spawnXZ(); return W + 'x' + D + ':' + s[0] + ',' + s[1] + ':' + castleKey + ':' + (typeof gSeed !== 'undefined' ? gSeed : 0); }
  function setVisible(v) { if (root) root.visible = v; }
  function teardown() {
    active = false; U.on = 0; setVisible(false); restoreWater();
  }
  function tick() {
    try {
      if (isOff()) { U.off = 1; if (active) teardown(); return; }
      U.off = 0;
      if (!ready()) return;
      if (!MIST_DAY) { MIST_DAY = new THREE.Color(0xb9c9d6); MIST_GOLD = new THREE.Color(0xe2b27a); MIST_NIGHT = new THREE.Color(0x1c2248); }
      if (!active) {
        active = true; U.on = 1;
        hookSky();
        hookRender();
      }
      ensureRoot(); setVisible(true);
      try { buildClouds(); } catch (e) { ERR('clouds', e); }
      try { buildMotes(); } catch (e) { ERR('motes', e); }
      try { patchWater(); } catch (e) { ERR('water', e); }
      if (overworld()) { castles(); var k = worldKey(); if (k !== builtKey) { builtKey = k; U.builds++; try { buildPosts(); } catch (e) { ERR('posts', e); } } }
    } catch (e) { ERR('tick', e); }
  }
  if (isOff()) { U.off = 1; }
  setInterval(tick, 900);
  U.stats = function () { var o = JSON.parse(JSON.stringify(U, function (kk, v) { return typeof v === 'function' ? undefined : v; })); try { o.waterColor = (typeof waterMat !== 'undefined' && waterMat) ? waterMat.color.getHexString() : null; o.fog = scene.fog ? scene.fog.color.getHexString() : null; } catch (_) {} return o; };
})(typeof window !== 'undefined' ? window : this);
