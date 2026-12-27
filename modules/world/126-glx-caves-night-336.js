
/* GLX-CAVES-NIGHT-336 (Earth Accuracy 3d): Scottish Highland Caves & Starry Northern Lights Night Sky.
   Strictly additive: one script, no old code edited or deleted.
   a) Highland cave details: tapered stone stalactites hanging from natural cave ceilings with matching floor
      stalagmites, soft bioluminescent teal-emerald cave moss tufts on damp cavern floors/walls, and faceted
      pale-cyan / amethyst quartz crystal clusters in deep cave rock (y < 24). Purely visual InstancedMesh
      overlays (3 draw calls), rescanned only when the player moves more than 5 blocks. No block changes.
   b) Crisp Highland starfield (1 draw call, per-star twinkle) plus one curved aurora ribbon on the northern
      (+Z) horizon with animated emerald-to-violet curtains (1 draw call). Fades in only at night, hidden by
      day, underground, underwater and in other dimensions.
   c) Off-switches: ?noCavesNight=1, window.__noCavesNight = true, localStorage.glen_nocavesnight === '1'.
      QA: window.__cavesNight336.stats().
   Castles are only read (g9castles / __gb6), never drawn on or changed. Zero per-frame allocations. */
(function glxCavesNight336(WIN) {
  'use strict';
  var U = WIN.__cavesNight336 = {ver: 'cn336-1', on: 0, off: 0, scans: 0, stalactites: 0, stalagmites: 0, moss: 0,
    crystals: 0, spikes: 0, caveVis: 0, skyK: 0, stars: 0, aurora: 0, draws: 0, frames: 0, err: null};
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 180); }
  function lsOff() { try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_nocavesnight') === '1'); } catch (_) { return false; } }
  function isOff() { var q = ''; try { q = String(WIN.location.search || ''); } catch (_) {} return q.indexOf('noCavesNight=1') >= 0 || !!WIN.__noCavesNight || lsOff(); }
  function gv(n) { try { switch (n) {
    case 'scene': return typeof scene !== 'undefined' ? scene : null;
    case 'camera': return typeof camera !== 'undefined' ? camera : null;
    case 'renderer': return typeof renderer !== 'undefined' ? renderer : null;
    case 'world': return typeof world !== 'undefined' ? world : null;
    case 'P': return typeof P !== 'undefined' ? P : null;
  } } catch (_) {} return null; }
  function num(f, d) { try { var v = f(); return typeof v === 'number' && isFinite(v) ? v : d; } catch (_) { return d; } }
  function ready() { try { return typeof started !== 'undefined' && !!started && !!gv('world') && !!gv('scene') && !!gv('camera') && typeof THREE !== 'undefined'; } catch (_) { return false; } }
  function overworld() { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(typeof cityGen !== 'undefined' && cityGen); } catch (_) { return true; } }
  function mobile() { try { return /Mobile|Android|iPhone/i.test(String(navigator.userAgent || '')); } catch (_) { return false; } }
  function hsh(x, y, z, s) { var h = ((x * 374761393) ^ (y * 2246822519) ^ (z * 668265263) ^ (s * 3266489917)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* ---------------- block helpers (read-only) ---------------- */
  function blk(x, y, z) {
    if (x < 0 || z < 0 || x >= W || z >= D || y < 0 || y >= H) return -1;
    return world[(x * H + y) * D + z];
  }
  function rock(b) {
    if (b === T.STONE || b === 133) return true;                       /* stone, deepslate */
    return b === 49 || b === 50 || b === 51 || b === 68 || b === 69 || b === 91;   /* natural ores */
  }
  function open(b) { if (b === T.AIR) return true; try { return PLANT[b] === 1; } catch (_) { return false; } }
  function softB(b) { try { return !b || PLANT[b] === 1 || LEAFY[b] || LOGGY[b]; } catch (_) { return !b; } }
  function skyTopAt(x, z) { for (var y = H - 1; y >= 0; y--) { var b = blk(x, y, z); if (b > 0 && !softB(b) && b !== T.WATER) return y + 1; } return 0; }
  var castleCache = [], castleKey = '';
  function castles() {
    var out = [];
    try { var cs = (typeof g9castles !== 'undefined' && g9castles) || []; for (var i = 0; i < cs.length; i++) { var c = cs[i]; if (c && c.length >= 3) out.push([+c[1], +c[2], String(c[0]) === 'citadel' ? 36 : 28]); } } catch (_) {}
    try { var bc = WIN.__gb6 && __gb6.blackC ? __gb6.blackC() : null; if (bc && bc.length >= 3) out.push([+bc[1], +bc[2], 28]); } catch (_) {}
    var key = out.join('|'); if (key !== castleKey) { castleKey = key; castleCache = out; scanKey = ''; }
    return castleCache;
  }
  function nearCastle(x, z) { var cs = castles(); for (var i = 0; i < cs.length; i++) { var dx = x + 0.5 - cs[i][0], dz = z + 0.5 - cs[i][1], r = cs[i][2] + 4; if (dx * dx + dz * dz < r * r) return true; } return false; }

  /* ---------------- a) cave detail pools ---------------- */
  var root = null, spikeM = null, mossM = null, crysM = null, starP = null, aurM = null;
  var MOB = false, CAP_S = 120, CAP_G = 90, CAP_C = 40;
  var M4 = null, V3 = null, Q4 = null, E3 = null, S3 = null, COL = null, C_ROCK = null, C_MOSS = null, C_CYAN = null, C_AMY = null;
  var zeroM = null;
  function tmpInit() {
    if (M4) return;
    M4 = new THREE.Matrix4(); V3 = new THREE.Vector3(); Q4 = new THREE.Quaternion(); E3 = new THREE.Euler(); S3 = new THREE.Vector3();
    COL = new THREE.Color(); C_ROCK = new THREE.Color(0x8d8a86); C_MOSS = new THREE.Color(0x2fe0b0); C_CYAN = new THREE.Color(0x9ff0ff); C_AMY = new THREE.Color(0xc39bff);
    zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  function spikeGeo() {
    /* tapered 5-sided stone spike, base at y = 0, tip at y = 1 */
    var g = new THREE.ConeGeometry(0.2, 1, 5, 2, false); g.translate(0, 0.5, 0);
    var p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { var t = p.getY(i), k = 0.72 + 0.28 * (1 - t) + 0.08 * hsh(i, 3, 7, 11); c[i * 3] = k; c[i * 3 + 1] = k * 0.99; c[i * 3 + 2] = k * 0.96; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  function tuftGeo() {
    /* small clump of 3 blades used for moss tufts */
    var parts = [], a;
    for (var i = 0; i < 3; i++) { a = new THREE.ConeGeometry(0.09, 0.34 + 0.1 * i, 4, 1, false); a.translate(0, (0.34 + 0.1 * i) / 2, 0); a.rotateZ((i - 1) * 0.45); a.translate((i - 1) * 0.09, 0, (i === 1 ? 0.06 : -0.03)); parts.push(a); }
    return mergeSimple(parts);
  }
  function crystalGeo() {
    /* faceted cluster: one tall central prism + 3 leaning shards, base at y = 0 */
    var parts = [], a = new THREE.ConeGeometry(0.11, 0.62, 6, 1, false); a.translate(0, 0.31, 0); parts.push(a);
    for (var i = 0; i < 3; i++) {
      var an = i * 2.094 + 0.4, b = new THREE.ConeGeometry(0.07, 0.36, 5, 1, false); b.translate(0, 0.18, 0); b.rotateZ(0.5);
      b.rotateY(an); b.translate(Math.cos(an) * 0.12, 0, Math.sin(an) * 0.12); parts.push(b);
    }
    var g = mergeSimple(parts), p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
    for (var k = 0; k < n; k++) { var t = Math.min(1, p.getY(k) / 0.62), f = 0.55 + 0.45 * t; c[k * 3] = f; c[k * 3 + 1] = f; c[k * 3 + 2] = Math.min(1, f + 0.08); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  }
  function mergeSimple(parts) {
    var geos = [], total = 0, i;
    for (i = 0; i < parts.length; i++) { var q = parts[i].index ? parts[i].toNonIndexed() : parts[i]; geos.push(q); total += q.attributes.position.count; }
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), o = 0;
    for (i = 0; i < geos.length; i++) { var q2 = geos[i]; if (!q2.attributes.normal) q2.computeVertexNormals(); pos.set(q2.attributes.position.array.subarray(0, q2.attributes.position.count * 3), o * 3); nor.set(q2.attributes.normal.array.subarray(0, q2.attributes.position.count * 3), o * 3); o += q2.attributes.position.count; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    return g;
  }
  function mkInst(geo, mat, cap, order) {
    var m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
    m.renderOrder = order || 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (var i = 0; i < cap; i++) m.setMatrixAt(i, zeroM);
    root.add(m); return m;
  }
  function buildCave() {
    if (spikeM) return;
    tmpInit();
    var spikeMat = new THREE.MeshLambertMaterial({vertexColors: true, color: 0xffffff});
    var mossMat = new THREE.MeshBasicMaterial({color: 0xffffff, vertexColors: false});
    var crysMat = new THREE.MeshLambertMaterial({vertexColors: true, color: 0xffffff, emissive: 0x3a6a80, emissiveIntensity: 0.9});
    spikeM = mkInst(spikeGeo(), spikeMat, CAP_S, 0);
    mossM = mkInst(tuftGeo(), mossMat, CAP_G, 0);
    crysM = mkInst(crystalGeo(), crysMat, CAP_C, 0);
    U.draws = 3;
  }
  function put(mesh, i, x, y, z, rx, ry, rz, sx, sy, sz) {
    E3.set(rx, ry, rz); Q4.setFromEuler(E3); V3.set(x, y, z); S3.set(sx, sy, sz); M4.compose(V3, Q4, S3); mesh.setMatrixAt(i, M4);
  }
  var scanKey = '', lastX = 1e9, lastY = 1e9, lastZ = 1e9, lastWorld = null;
  function scanCaves() {
    var Pl = gv('P'); if (!Pl || !spikeM) return;
    if (!W.__noPerf340 && Pl.y > 18 && !underRoof()) return;
    var px = Math.floor(Pl.x), py = Math.floor(Pl.y), pz = Math.floor(Pl.z);
    var dx = Pl.x - lastX, dy = Pl.y - lastY, dz = Pl.z - lastZ;
    var moveThresh = W.__noPerf340 ? 25 : 144;
    if (lastWorld === world && dx * dx + dy * dy + dz * dz < moveThresh) return;
    lastX = Pl.x; lastY = Pl.y; lastZ = Pl.z; lastWorld = world; U.scans++;
    castles();
    var R = MOB ? (W.__noPerf340 ? 12 : 9) : 14, ns = 0, nm = 0, nc = 0, nstal = 0, nstag = 0;
    var y0 = Math.max(2, py - 10), y1 = Math.min(H - 3, py + 12);
    var scanT0 = performance.now();
    for (var x = px - R; x <= px + R && (ns < CAP_S || nm < CAP_G || nc < CAP_C); x++) {
      if (!W.__noPerf340 && performance.now() - scanT0 > 2.5) break;
      if (x < 1 || x >= W - 1) continue;
      for (var z = pz - R; z <= pz + R; z++) {
        if (z < 1 || z >= D - 1) continue;
        if (nearCastle(x, z)) continue;
        var st = -1;
        for (var y = y0; y <= y1; y++) {
          if (!open(blk(x, y, z))) continue;
          var up = blk(x, y + 1, z), dn = blk(x, y - 1, z);
          var ceil = rock(up), floor = rock(dn);
          if (!ceil && !floor) continue;
          if (st < 0) st = skyTopAt(x, z);
          /* strictly under a solid stone roof: surface top well above the air cell */
          if (st < y + 4) continue;
          var r1 = hsh(x, y, z, 1), r2 = hsh(x, y, z, 2);
          if (ceil) {
            /* ceiling must be stone with more rock above it */
            if (!rock(blk(x, y + 2, z))) ceil = false;
          }
          if (ceil && ns < CAP_S && r1 < 0.16) {
            var L = 0.45 + r2 * 0.95, w = 0.8 + r1 * 2.2;
            put(spikeM, ns++, x + 0.5 + (r2 - 0.5) * 0.3, y + 1.0, z + 0.5 + (r1 - 0.5) * 1.5, Math.PI, r2 * 6.28, 0, w, L, w); nstal++;
          }
          if (floor && ns < CAP_S && r1 >= 0.16 && r1 < 0.27) {
            var L2 = 0.35 + r2 * 0.7, w2 = 0.9 + r2 * 1.6;
            put(spikeM, ns++, x + 0.5 + (r1 - 0.5) * 1.2, y, z + 0.5 + (r2 - 0.5) * 0.8, 0, r1 * 20, 0, w2, L2, w2); nstag++;
          }
          if (floor && nm < CAP_G && r2 < 0.22) {
            var s = 0.7 + r1 * 0.7;
            put(mossM, nm++, x + 0.5 + (r2 - 0.5) * 1.6, y + 0.01, z + 0.5 + (r1 - 0.5) * 1.6, 0, r1 * 6.28, 0, s, s, s);
            COL.copy(C_MOSS).offsetHSL((r1 - 0.5) * 0.06, 0, (r2 - 0.1) * 0.25); mossM.setColorAt(nm - 1, COL);
          }
          if (floor && y < 24 && nc < CAP_C && r1 > 0.8) {
            var cs = 0.7 + r2 * 0.8;
            put(crysM, nc++, x + 0.5 + (r1 - 0.9) * 3, y + 0.01, z + 0.5 + (r2 - 0.5) * 0.6, (r2 - 0.5) * 0.2, r1 * 30, 0, cs, cs * (1 + r1 * 0.3), cs);
            COL.copy(r2 < 0.55 ? C_CYAN : C_AMY); crysM.setColorAt(nc - 1, COL);
          }
        }
      }
    }
    spikeM.count = ns; mossM.count = nm; crysM.count = nc;
    spikeM.instanceMatrix.needsUpdate = true; mossM.instanceMatrix.needsUpdate = true; crysM.instanceMatrix.needsUpdate = true;
    if (mossM.instanceColor) mossM.instanceColor.needsUpdate = true;
    if (crysM.instanceColor) crysM.instanceColor.needsUpdate = true;
    U.spikes = ns; U.stalactites = nstal; U.stalagmites = nstag; U.moss = nm; U.crystals = nc;
  }
  function clearCaves() {
    if (!spikeM) return;
    spikeM.count = mossM.count = crysM.count = 0; U.spikes = U.moss = U.crystals = U.stalactites = U.stalagmites = 0; lastWorld = null;
  }

  /* ---------------- b) starfield + aurora ---------------- */
  var SU = {uT: {value: 0}, uK: {value: 0}, uPix: {value: 1}};
  var AU = {uT: {value: 0}, uK: {value: 0}};
  function buildSky() {
    if (starP) return;
    tmpInit();
    var n = MOB ? 520 : 900, pos = new Float32Array(n * 3), siz = new Float32Array(n), ph = new Float32Array(n), col = new Float32Array(n * 3), R = 108;
    for (var i = 0; i < n; i++) {
      var u = hsh(i, 1, 5, 21), a = hsh(i, 2, 6, 22) * 6.2832, yy = 0.04 + Math.pow(u, 0.8) * 0.96, rr = Math.sqrt(Math.max(0, 1 - yy * yy));
      pos[i * 3] = Math.cos(a) * rr * R; pos[i * 3 + 1] = yy * R; pos[i * 3 + 2] = Math.sin(a) * rr * R;
      var b = hsh(i, 3, 7, 23); siz[i] = b > 0.94 ? 3.2 : 1.2 + b * 1.3; ph[i] = hsh(i, 4, 8, 24) * 6.2832;
      var t = hsh(i, 5, 9, 25);
      if (t < 0.15) { col[i * 3] = 0.78; col[i * 3 + 1] = 0.86; col[i * 3 + 2] = 1.0; }
      else if (t > 0.9) { col[i * 3] = 1.0; col[i * 3 + 1] = 0.9; col[i * 3 + 2] = 0.76; }
      else { col[i * 3] = 0.95; col[i * 3 + 1] = 0.97; col[i * 3 + 2] = 1.0; }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(siz, 1));
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    var sm = new THREE.ShaderMaterial({uniforms: SU, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aSize; attribute float aPh; attribute vec3 aCol; uniform float uT, uPix; varying float vTw; varying vec3 vC;' +
        'void main(){ vC = aCol; float s = sin(uT * (0.8 + fract(aPh) * 1.6) + aPh); vTw = 0.62 + 0.38 * s * s;' +
        'vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPix * (0.85 + 0.3 * vTw); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uK; varying float vTw; varying vec3 vC;' +
        'void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard;' +
        'float a = (1.0 - r); a *= a; gl_FragColor = vec4(vC * vTw, a * uK); }'});
    starP = new THREE.Points(g, sm); starP.frustumCulled = false; starP.renderOrder = -9; starP.visible = false; root.add(starP);
    try { SU.uPix.value = Math.min(2, WIN.devicePixelRatio || 1); } catch (_) {}
    U.stars = n;

    /* aurora: curved ribbon arc on the northern (+Z) horizon */
    var seg = MOB ? 36 : 56, rows = 6, vp = [], uv = [], ix = [];
    var AR = 104, span = 1.9;
    for (var j = 0; j <= rows; j++) for (var k = 0; k <= seg; k++) {
      var fx = k / seg, fy = j / rows, ang = Math.PI / 2 + (fx - 0.5) * span;
      var rad = AR - Math.sin(fx * Math.PI) * 6;
      vp.push(Math.cos(ang) * rad, 14 + fy * 46, Math.sin(ang) * rad); uv.push(fx, fy);
    }
    for (j = 0; j < rows; j++) for (k = 0; k < seg; k++) { var i0 = j * (seg + 1) + k, i1 = i0 + 1, i2 = i0 + seg + 1, i3 = i2 + 1; ix.push(i0, i2, i1, i1, i2, i3); }
    var ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3)); ag.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ag.setIndex(ix);
    var am = new THREE.ShaderMaterial({uniforms: AU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uK; varying vec2 vUv;' +
        'float band(float x, float o, float w){ float d = (x - o) / w; return exp(-d * d); }' +
        'void main(){ float x = vUv.x, y = vUv.y, t = uT;' +
        'float c1 = 0.30 + 0.10 * sin(t * 0.11 + x * 3.0) + 0.04 * sin(t * 0.23 + x * 9.0);' +
        'float c2 = 0.62 + 0.12 * sin(t * 0.09 - x * 4.0 + 1.7) + 0.05 * sin(t * 0.19 + x * 7.0);' +
        'float ray = 0.55 + 0.45 * sin(x * 140.0 + sin(x * 23.0 + t * 0.3) * 3.0 + t * 0.6) * sin(x * 61.0 - t * 0.21);' +
        'float ray2 = 0.6 + 0.4 * sin(x * 110.0 - t * 0.4 + sin(x * 17.0) * 2.0);' +
        'float vfade = smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.45, 1.0, y));' +
        'float hfade = smoothstep(0.0, 0.18, x) * (1.0 - smoothstep(0.82, 1.0, x));' +
        'float a1 = band(x, c1, 0.13) * ray, a2 = band(x, c2, 0.15) * ray2;' +
        'vec3 low = vec3(0.18, 1.0, 0.55), high = vec3(0.55, 0.28, 0.95), mid = vec3(0.25, 0.85, 0.75);' +
        'vec3 col = mix(low, mid, smoothstep(0.1, 0.45, y)); col = mix(col, high, smoothstep(0.4, 0.95, y));' +
        'float a = (a1 + a2 * 0.85) * vfade * hfade;' +
        'gl_FragColor = vec4(col, a * 0.55 * uK); }'});
    aurM = new THREE.Mesh(ag, am); aurM.frustumCulled = false; aurM.renderOrder = -8; aurM.visible = false; root.add(aurM);
    U.aurora = 1;
  }

  /* ---------------- frame ---------------- */
  var root0 = null;
  function ensureRoot() {
    if (root) { if (root.parent !== scene) scene.add(root); return; }
    root = new THREE.Group(); root.name = 'glxCavesNight336'; scene.add(root); root0 = root;
  }
  var lastT = 0, skyK = 0, caveShow = 0;
  function underRoof() {
    try { var Pl = gv('P'); var ex = Math.floor(Pl.x), ez = Math.floor(Pl.z), ey = Pl.y + 1.6; return skyTopAt(ex, ez) > ey + 3; } catch (_) { return false; }
  }
  function frame() {
    if (!active || !root) return;
    U.frames++;
    var now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
    var dt = lastT ? Math.min(0.1, now - lastT) : 0.016; lastT = now;
    var ow = overworld();
    var ck = Math.max(num(function () { return caveK; }, 0), num(function () { return caveL; }, 0));
    /* cave details: visible in the overworld, fade in as the player goes underground / under a roof */
    if (spikeM) {
      var want = ow && (ck > 0.2 || underRoof()) ? 1 : 0;   /* only near/inside caves: keeps the night sky + caves within 4 draws */
      caveShow += (want - caveShow) * Math.min(1, dt * 3);
      var cv = caveShow > 0.02 && (spikeM.count + mossM.count + crysM.count) > 0;
      spikeM.visible = mossM.visible = crysM.visible = cv;
      U.caveVis = cv ? 1 : 0;
    }
    /* night sky */
    if (starP) {
      var dl = num(function () { return daylight; }, 1), wd = num(function () { return weather.dark; }, 0);
      var nightK = Math.max(0, Math.min(1, (0.45 - dl) / 0.35));
      var target = ow && !WIN.__uw && ck < 0.35 && !underRoof() ? nightK * (1 - wd) * (1 - Math.min(1, ck / 0.35)) : 0;
      skyK += (target - skyK) * Math.min(1, dt * 1.5);
      if (Math.abs(target - skyK) < 0.004) skyK = target;
      var vis = skyK > 0.01;
      starP.visible = aurM.visible = vis;
      SU.uK.value = skyK; AU.uK.value = skyK; SU.uT.value = now % 3600; AU.uT.value = now % 3600;
      var cam = gv('camera');
      if (cam) { starP.position.copy(cam.position); aurM.position.set(cam.position.x, cam.position.y - 4, cam.position.z); }
      U.skyK = Math.round(skyK * 1000) / 1000;
    }
    U.draws = (spikeM && spikeM.visible ? (spikeM.count ? 1 : 0) + (mossM.count ? 1 : 0) + (crysM.count ? 1 : 0) : 0) + (starP && starP.visible ? 2 : 0);
  }
  var renderHooked = false;
  function hookRender() {
    if (renderHooked || !gv('renderer')) return;
    var rr = renderer.render;
    renderer.render = function (sc, cam) { if (sc === scene) { try { frame(); } catch (e) { ERR('frame', e); } } return rr.apply(this, arguments); };
    renderHooked = true;
  }

  /* ---------------- lifecycle ---------------- */
  var active = false;
  function setVis(v) { if (root) root.visible = v; }
  function teardown() { active = false; U.on = 0; setVis(false); clearCaves(); skyK = 0; U.skyK = 0; U.draws = 0; }
  function tick() {
    try {
      if (isOff()) { U.off = 1; if (active) teardown(); return; }
      U.off = 0;
      if (!ready()) return;
      if (!active) { active = true; U.on = 1; MOB = mobile(); if (MOB) { CAP_S = 80; CAP_G = 60; CAP_C = 28; } hookRender(); }
      ensureRoot(); setVis(true);
      if (overworld()) {
        try { buildCave(); scanCaves(); } catch (e) { ERR('caves', e); }
        try { buildSky(); } catch (e) { ERR('sky', e); }
      } else clearCaves();
    } catch (e) { ERR('tick', e); }
  }
  if (isOff()) U.off = 1;
  setInterval(tick, 700);
  U.stats = function () { return JSON.parse(JSON.stringify(U, function (k, v) { return typeof v === 'function' ? undefined : v; })); };
  U.rescan = function () { lastWorld = null; };
})(typeof window !== 'undefined' ? window : this);
