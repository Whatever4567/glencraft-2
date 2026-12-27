
/* GLX-HIGHLAND-SKY-WATER-351 (Earth Accuracy 3d):
 * Scottish Highland Mountain Horizon Ring (2 layered 360-deg rings),
 * Golden-Hour Glen Horizon Glow Band, and Loch Shoreline Ripple/Foam Edge.
 * Strictly additive, <= 4 draw calls, 0 dynamic lights, 0 extra rAF loops,
 * 0 graph walks, 0 per-frame allocations, castles & original block tiles untouched.
 * Off-switches: ?noSkyWater351=1 | window.__noSkyWater351 = true | localStorage.glen_noskywater351 = '1'
 */
(function glxHighlandSkyWater351() {
  'use strict';
  var WIN = typeof window !== 'undefined' ? window : globalThis;
  if (!WIN || WIN.__glxSkyWater351Init) return;
  WIN.__glxSkyWater351Init = true;

  var STATE = {
    ver: 'sw351-1',
    enabled: 1,
    built: 0,
    visible: false,
    mode: 'hidden',
    drawCalls: 0,
    shoreStripCount: 0,
    outerRadius: 0,
    innerRadius: 0,
    sunElev: 0.5,
    goldK: 0,
    previewMode: null,
    worldKey: '',
    err: null
  };

  function ERR(where, e) {
    if (!STATE.err) STATE.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  }

  function isOff() {
    try { if (WIN.__noSkyWater351) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noSkyWater351') || q.get('noskywater351');
      if (v === '1' || v === 'true') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_noskywater351') === '1') return true;
    } catch (_) {}
    return false;
  }

  function getScene() {
    try { if (typeof scene !== 'undefined' && scene) return scene; } catch (_) {}
    return WIN.scene || null;
  }
  function getCamera() {
    try { if (typeof camera !== 'undefined' && camera) return camera; } catch (_) {}
    return WIN.camera || null;
  }
  function getPlayer() {
    try { if (typeof P !== 'undefined' && P) return P; } catch (_) {}
    return WIN.P || null;
  }
  function getSea() {
    try { if (typeof SEA === 'number' && isFinite(SEA)) return SEA; } catch (_) {}
    if (typeof WIN.SEA === 'number' && isFinite(WIN.SEA)) return WIN.SEA;
    return 41;
  }
  function getDims() {
    var w = 0, h = 0, d = 0;
    try { w = typeof W === 'number' ? W : (WIN.W || 0); } catch (_) {}
    try { h = typeof H === 'number' ? H : (WIN.H || 0); } catch (_) {}
    try { d = typeof D === 'number' ? D : (WIN.D || 0); } catch (_) {}
    return { w: w, h: h, d: d };
  }
  function getWorldArr() {
    try { if (typeof world !== 'undefined' && world) return world; } catch (_) {}
    return WIN.world || null;
  }
  function isStarted() {
    try { if (typeof started !== 'undefined') return !!started; } catch (_) {}
    if (typeof WIN.started !== 'undefined') return !!WIN.started;
    return !!(getScene() && getCamera());
  }

  function isOverworldVisible() {
    var pl = getPlayer();
    var cam = getCamera();
    if (!cam) return false;
    try {
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return false;
      if (WIN.DIM && WIN.DIM.cur) return false;
    } catch (_) {}
    try {
      if (WIN.__tbox && WIN.__tbox.inside) return false;
      if (WIN.__tardisDim347 && WIN.__tardisDim347.active) return false;
      if (WIN.__cityMode || WIN.__inCity) return false;
      if (WIN.__uw) return false;
    } catch (_) {}
    var py = pl && isFinite(pl.y) ? pl.y : (cam.position ? cam.position.y : getSea());
    if (py < -10) return false;
    var ck = 0;
    try { if (typeof caveK === 'number') ck = Math.max(ck, caveK); } catch (_) {}
    try { if (typeof caveL === 'number') ck = Math.max(ck, caveL); } catch (_) {}
    try { if (typeof WIN.caveK === 'number') ck = Math.max(ck, WIN.caveK); } catch (_) {}
    if (ck > 0.68) return false;
    return true;
  }

  /* Deterministic hash for mountain silhouettes & shoreline scan */
  function hsh(a, b, s) {
    var n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul((s || 0) | 0, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* Read castles (read-only) so shoreline foam never intrudes inside castle moats/keeps */
  function readCastles() {
    var out = [];
    try {
      var cs = (typeof g9castles !== 'undefined' && g9castles) || WIN.g9castles || [];
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c && c.length >= 3 && isFinite(+c[1]) && isFinite(+c[2])) {
          var kind = String(c[0] || '');
          out.push({ x: +c[1], z: +c[2], r: kind === 'citadel' ? 42 : 34 });
        }
      }
    } catch (_) {}
    try {
      var bc = WIN.__gb6 && typeof WIN.__gb6.blackC === 'function' ? WIN.__gb6.blackC() : null;
      if (bc && bc.length >= 3 && isFinite(+bc[1]) && isFinite(+bc[2])) {
        out.push({ x: +bc[1], z: +bc[2], r: 34 });
      }
    } catch (_) {}
    return out;
  }

  function nearCastle(cs, x, z) {
    for (var i = 0; i < cs.length; i++) {
      var dx = x - cs[i].x, dz = z - cs[i].z, r = cs[i].r;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  function getWaterId() {
    try { if (typeof T !== 'undefined' && T && typeof T.WATER === 'number') return T.WATER; } catch (_) {}
    if (WIN.T && typeof WIN.T.WATER === 'number') return WIN.T.WATER;
    return 5;
  }

  function isNaturalBank(b, waterId) {
    if (!b || b === waterId) return false;
    try {
      if (typeof LEAFY !== 'undefined' && LEAFY && LEAFY[b]) return false;
      if (typeof LOGGY !== 'undefined' && LOGGY && LOGGY[b]) return false;
      if (typeof PLANT !== 'undefined' && PLANT && PLANT[b]) return false;
    } catch (_) {}
    return b === 1 || b === 2 || b === 3 || b === 4 || b === 6 || b === 7 || b === 12 || b === 142 || b === 144 || b === 202;
  }

  /* ---------------- Procedural 256x256 Loch Shoreline Foam & Ripple Texture ---------------- */
  function buildShoreTexture() {
    var doc = WIN.document;
    if (!doc || !doc.createElement) return null;
    var S = 256;
    var c = doc.createElement('canvas');
    c.width = S; c.height = S;
    var g = c.getContext && c.getContext('2d');
    if (!g) return null;

    g.clearRect(0, 0, S, S);

    /* Soft shoreline foam band near top edge (v ~ 0.15..0.55) with full feathering to 0 alpha on all 4 sides */
    var grad = g.createLinearGradient(0, 0, 0, S);
    grad.addColorStop(0.00, 'rgba(235, 246, 255, 0.0)');
    grad.addColorStop(0.14, 'rgba(242, 250, 255, 0.72)');
    grad.addColorStop(0.30, 'rgba(225, 242, 252, 0.42)');
    grad.addColorStop(0.55, 'rgba(195, 226, 244, 0.18)');
    grad.addColorStop(0.82, 'rgba(180, 218, 240, 0.05)');
    grad.addColorStop(1.00, 'rgba(180, 218, 240, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);

    /* Organic shoreline foam lace & secondary water ripple arcs */
    for (var i = 0; i < 42; i++) {
      var x = hsh(i, 1, 911) * S;
      var y = 16 + hsh(i, 2, 911) * 86;
      var rw = 10 + hsh(i, 3, 911) * 28;
      var rh = 2.5 + hsh(i, 4, 911) * 6.5;
      var al = 0.18 + hsh(i, 5, 911) * 0.36;
      g.fillStyle = 'rgba(248, 253, 255, ' + al.toFixed(3) + ')';
      g.beginPath();
      g.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
      g.fill();
    }

    /* Fine water-sheen ripple streaks further out from bank */
    g.lineWidth = 2.2;
    for (var r = 0; r < 14; r++) {
      var ry = 105 + r * 9.5 + hsh(r, 1, 919) * 4;
      var x0 = hsh(r, 2, 919) * S * 0.5;
      var len = 36 + hsh(r, 3, 919) * 85;
      var ra = Math.max(0.04, 0.24 - r * 0.014);
      g.strokeStyle = 'rgba(232, 246, 255, ' + ra.toFixed(3) + ')';
      g.beginPath();
      g.moveTo(x0, ry);
      g.quadraticCurveTo(x0 + len * 0.5, ry - 3.5, x0 + len, ry);
      g.stroke();
    }

    /* Gentle horizontal end-feather mask so individual shoreline strips blend cleanly */
    g.globalCompositeOperation = 'destination-in';
    var hMask = g.createLinearGradient(0, 0, S, 0);
    hMask.addColorStop(0.00, 'rgba(255,255,255,0.0)');
    hMask.addColorStop(0.10, 'rgba(255,255,255,1.0)');
    hMask.addColorStop(0.90, 'rgba(255,255,255,1.0)');
    hMask.addColorStop(1.00, 'rgba(255,255,255,0.0)');
    g.fillStyle = hMask;
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'source-over';

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------------- Mountain Horizon Ring Geometry Builder ----------------
   * Unit-radius (r = 1.0) closed 360-deg Scottish Munro / Foothill silhouette mesh.
   * Scaled dynamically in XZ to sit inside camera.far & skyDome.
   * 4 vertical rows: deep skirt -> valley base -> mid ridge -> sculpted Munro crest.
   */
  function buildMountainRingGeo(opts) {
    var segs = opts.segs;
    var rows = 4; /* 0: deep skirt, 1: lower slope, 2: upper slope, 3: ridge crest */
    var pos = [];
    var col = [];
    var uv = [];
    var idx = [];

    function ridgeProfile(ang) {
      var a = ang + opts.phase;
      /* Layered broad Highland Bens, corrie saddles, and craggy crests */
      var h = 0.50;
      h += 0.24 * Math.sin(a * 3.0 + 0.4);
      h += 0.16 * Math.sin(a * 7.0 - 1.1);
      h += 0.11 * Math.cos(a * 11.0 + 2.3);
      h += 0.08 * Math.sin(a * 17.0 + 0.7);
      h += 0.05 * Math.cos(a * 29.0 - 0.8);
      /* Subtle ridgeline sharpening (authentic Scottish Munro shoulders) */
      var ridge = 1.0 - Math.abs(Math.sin(a * 5.0 + opts.phase * 1.7));
      h = h * 0.78 + ridge * ridge * 0.28;
      /* Keep northern sector slightly lower so Northern Lights aurora shines cleanly above */
      var northK = Math.max(0, Math.sin(ang));
      h *= (1.0 - northK * opts.northDip);
      return clamp(h, 0.12, 1.0);
    }

    var heights = new Float32Array(segs + 1);
    for (var i = 0; i <= segs; i++) {
      heights[i] = ridgeProfile((i / segs) * Math.PI * 2);
    }

    var cSkirt = opts.cSkirt;
    var cBase = opts.cBase;
    var cMid = opts.cMid;
    var cPeak = opts.cPeak;
    var cSnow = opts.cSnow;

    for (var r = 0; r < rows; r++) {
      for (var s = 0; s <= segs; s++) {
        var frac = s / segs;
        var ang = frac * Math.PI * 2;
        var h01 = heights[s];
        var hPrev = heights[s > 0 ? s - 1 : segs - 1];
        var hNext = heights[s < segs ? s + 1 : 1];
        var slope = clamp((hNext - hPrev) * 10.0, -1.0, 1.0);
        var peakH = opts.minH + h01 * (opts.maxH - opts.minH);

        var y, rad, cr, cg, cb, vFrac;
        if (r === 0) {
          y = opts.skirtY;
          rad = 1.00;
          cr = cSkirt[0]; cg = cSkirt[1]; cb = cSkirt[2];
          vFrac = 0.0;
        } else if (r === 1) {
          y = peakH * 0.26;
          rad = 0.992;
          cr = cBase[0]; cg = cBase[1]; cb = cBase[2];
          vFrac = 0.32;
        } else if (r === 2) {
          y = peakH * 0.68;
          rad = 0.996;
          cr = cMid[0]; cg = cMid[1]; cb = cMid[2];
          vFrac = 0.72;
        } else {
          y = peakH;
          rad = 1.00;
          var snowK = opts.snow ? clamp((h01 - 0.74) * 3.2, 0.0, 0.55) : 0.0;
          cr = cPeak[0] + (cSnow[0] - cPeak[0]) * snowK;
          cg = cPeak[1] + (cSnow[1] - cPeak[1]) * snowK;
          cb = cPeak[2] + (cSnow[2] - cPeak[2]) * snowK;
          vFrac = 1.0;
        }

        /* Subtle slope facet shading for 3D ridge volume without dynamic lights */
        var facet = 1.0 + slope * 0.14 * vFrac;
        /* Faint heather/moss patch modulation on lower/mid slopes */
        var heather = Math.sin(ang * 13.0 + opts.phase) * 0.5 + 0.5;
        if (r === 1) {
          cr += heather * 0.035;
          cb += heather * 0.03;
        }

        pos.push(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        col.push(clamp(cr * facet, 0, 1), clamp(cg * facet, 0, 1), clamp(cb * facet, 0, 1));
        uv.push(frac, vFrac);
      }
    }

    var stride = segs + 1;
    for (var rr = 0; rr < rows - 1; rr++) {
      for (var ss = 0; ss < segs; ss++) {
        var a = rr * stride + ss;
        var b = a + 1;
        var c = (rr + 1) * stride + ss;
        var d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }

  function buildMountainShader(uniforms) {
    return new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexColors: true,
      fog: false,
      side: THREE.DoubleSide,
      depthWrite: true,
      transparent: false,
      vertexShader: [
        'varying vec3 vCol;',
        'varying vec2 vUv;',
        'varying vec3 vDir;',
        'void main() {',
        '  vCol = color;',
        '  vUv = uv;',
        '  vDir = normalize(vec3(position.x, 0.0, position.z));',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTint;',
        'uniform vec3 uFogCol;',
        'uniform vec3 uGoldCol;',
        'uniform vec3 uSunDir;',
        'uniform float uHazeBase;',
        'uniform float uHazeTop;',
        'uniform float uGoldK;',
        'varying vec3 vCol;',
        'varying vec2 vUv;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 base = vCol * uTint;',
        '  float sunDot = max(0.0, dot(normalize(vDir), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))));',
        '  float rim = pow(sunDot, 3.0) * smoothstep(0.45, 1.0, vUv.y) * uGoldK;',
        '  base += uGoldCol * rim * 0.42;',
        '  float hz = mix(uHazeBase, uHazeTop, smoothstep(0.08, 0.96, vUv.y));',
        '  vec3 outCol = mix(base, uFogCol, clamp(hz, 0.0, 0.95));',
        '  gl_FragColor = vec4(outCol, 1.0);',
        '}'
      ].join('\n')
    });
  }

  /* ---------------- Golden-Hour Glen Horizon Glow Band ---------------- */
  function buildGlowBandGeo(segs) {
    var pos = [];
    var uv = [];
    var idx = [];
    var yBot = -10.0;
    var yTop = 44.0;
    for (var r = 0; r < 2; r++) {
      var y = r === 0 ? yBot : yTop;
      for (var s = 0; s <= segs; s++) {
        var frac = s / segs;
        var ang = frac * Math.PI * 2;
        pos.push(Math.cos(ang), y, Math.sin(ang));
        uv.push(frac, r);
      }
    }
    var stride = segs + 1;
    for (var ss = 0; ss < segs; ss++) {
      var a = ss, b = ss + 1, c = stride + ss, d = stride + ss + 1;
      idx.push(a, c, b, b, c, d);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }

  function buildGlowBandMat(uniforms) {
    return new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vDir;',
        'void main() {',
        '  vUv = uv;',
        '  vDir = normalize(vec3(position.x, 0.0, position.z));',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uSunDir;',
        'uniform vec3 uWarmCol;',
        'uniform vec3 uRoseCol;',
        'uniform float uGoldK;',
        'varying vec2 vUv;',
        'varying vec3 vDir;',
        'void main() {',
        '  float d = max(0.0, dot(normalize(vDir), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))));',
        '  float az = pow(d, 2.2) * 0.85 + pow(d, 8.0) * 0.65 + 0.10;',
        '  float v = vUv.y;',
        '  float vBand = smoothstep(0.0, 0.24, v) * (1.0 - smoothstep(0.30, 0.96, v));',
        '  vec3 col = mix(uWarmCol, uRoseCol, smoothstep(0.18, 0.78, v));',
        '  float alpha = az * vBand * uGoldK * 0.56;',
        '  gl_FragColor = vec4(col, alpha);',
        '}'
      ].join('\n')
    });
  }

  /* ---------------- Scene Objects & Reusable Scratch Variables (0 per-frame alloc) ---------------- */
  var root = null;
  var horizonGroup = null;
  var outerMesh = null, innerMesh = null, glowMesh = null, shoreMesh = null;
  var outerU = null, innerU = null, glowU = null;
  var shoreMat = null, shoreTex = null;
  var hooked = false;
  var lastTickMs = 0;

  var C_TINT_DAY_OUT = null, C_TINT_GOLD_OUT = null, C_TINT_NIGHT_OUT = null;
  var C_TINT_DAY_IN = null, C_TINT_GOLD_IN = null, C_TINT_NIGHT_IN = null;
  var C_SHORE_DAY = null, C_SHORE_GOLD = null, C_SHORE_NIGHT = null;
  var C_TMP_FOG = null, C_TMP_SUN = null;

  function initColors() {
    if (C_TINT_DAY_OUT) return;
    C_TINT_DAY_OUT = new THREE.Color(0x8ea8c6);
    C_TINT_GOLD_OUT = new THREE.Color(0x8a5b62);
    C_TINT_NIGHT_OUT = new THREE.Color(0x182238);

    C_TINT_DAY_IN = new THREE.Color(0x7c9698);
    C_TINT_GOLD_IN = new THREE.Color(0x6e4a52);
    C_TINT_NIGHT_IN = new THREE.Color(0x121b2c);

    C_SHORE_DAY = new THREE.Color(0xeef8ff);
    C_SHORE_GOLD = new THREE.Color(0xffe0b8);
    C_SHORE_NIGHT = new THREE.Color(0x7d9cc0);

    C_TMP_FOG = new THREE.Color(0xb9c6c9);
    C_TMP_SUN = new THREE.Vector3(0.8, 0.4, 0.4);
  }

  /* ---------------- Loch Shoreline Scan & InstancedMesh Population ---------------- */
  var MAX_SHORE = 120;

  function populateShoreStrips() {
    if (!shoreMesh) return;
    var wArr = getWorldArr();
    var dims = getDims();
    if (!wArr || dims.w < 16 || dims.d < 16 || dims.h < 16) {
      shoreMesh.count = 0;
      shoreMesh.visible = false;
      STATE.shoreStripCount = 0;
      return;
    }

    var sea = getSea();
    var waterId = getWaterId();
    var cs = readCastles();
    var W0 = dims.w, H0 = dims.h, D0 = dims.d;
    var idxAt = function (x, y, z) { return (x * H0 + y) * D0 + z; };

    /* Collect candidate natural shoreline edge tiles across the world (step 2 for clean spacing) */
    var dirs = [
      [1, 0, Math.PI * 0.5],
      [-1, 0, -Math.PI * 0.5],
      [0, 1, 0],
      [0, -1, Math.PI]
    ];

    var cands = [];
    var margin = 4;
    for (var x = margin; x < W0 - margin; x += 2) {
      for (var z = margin; z < D0 - margin; z += 2) {
        if (sea < 2 || sea >= H0 - 1) continue;
        if (wArr[idxAt(x, sea - 1, z)] !== waterId) continue;
        if (wArr[idxAt(x, sea, z)] !== 0) continue;
        if (nearCastle(cs, x + 0.5, z + 0.5)) continue;

        for (var k = 0; k < 4; k++) {
          var nx = x + dirs[k][0], nz = z + dirs[k][1];
          var nb = wArr[idxAt(nx, sea - 1, nz)];
          if (isNaturalBank(nb, waterId)) {
            cands.push({
              x: x + 0.5 + dirs[k][0] * 0.30,
              z: z + 0.5 + dirs[k][1] * 0.30,
              ry: dirs[k][2],
              h: hsh(x, z, 351)
            });
            break;
          }
        }
      }
    }

    /* Prioritize strips nearest world center / player spawn while spreading evenly across lochs */
    var pl = getPlayer();
    var refX = (pl && isFinite(pl.x)) ? pl.x : W0 * 0.5;
    var refZ = (pl && isFinite(pl.z)) ? pl.z : D0 * 0.5;
    cands.sort(function (a, b) {
      var da = (a.x - refX) * (a.x - refX) + (a.z - refZ) * (a.z - refZ);
      var db = (b.x - refX) * (b.x - refX) + (b.z - refZ) * (b.z - refZ);
      return da - db;
    });

    var count = Math.min(MAX_SHORE, cands.length);
    var m4 = new THREE.Matrix4();
    var q4 = new THREE.Quaternion();
    var e3 = new THREE.Euler(0, 0, 0, 'YXZ');
    var v3 = new THREE.Vector3();
    var s3 = new THREE.Vector3();
    var yPos = sea - 0.06;

    for (var i = 0; i < count; i++) {
      var c = cands[i];
      v3.set(c.x, yPos, c.z);
      e3.set(-Math.PI * 0.5, c.ry, 0);
      q4.setFromEuler(e3);
      var sw = 1.15 + c.h * 0.75;
      var sd = 0.78 + hsh(i, 7, 351) * 0.42;
      s3.set(sw, sd, 1.0);
      m4.compose(v3, q4, s3);
      shoreMesh.setMatrixAt(i, m4);
    }

    shoreMesh.count = count;
    shoreMesh.instanceMatrix.needsUpdate = true;
    shoreMesh.visible = count > 0;
    STATE.shoreStripCount = count;
  }

  /* ---------------- Build Scene Graph (<= 4 draw calls total) ---------------- */
  function buildAll() {
    var sc = getScene();
    if (!sc || typeof THREE === 'undefined' || !THREE) return false;
    if (root) {
      if (root.parent !== sc) sc.add(root);
      return true;
    }

    try {
      initColors();
      root = new THREE.Group();
      root.name = 'glxHighlandSkyWater351';

      horizonGroup = new THREE.Group();
      horizonGroup.name = 'glxHorizonRings351';
      root.add(horizonGroup);

      /* 1) Outer Scottish Munro / Ben Horizon Ring (1 draw call) */
      outerU = {
        uTint: { value: C_TINT_DAY_OUT.clone() },
        uFogCol: { value: new THREE.Color(0xb9c6c9) },
        uGoldCol: { value: new THREE.Color(0xff9b4a) },
        uSunDir: { value: new THREE.Vector3(0.8, 0.3, 0.4) },
        uHazeBase: { value: 0.84 },
        uHazeTop: { value: 0.30 },
        uGoldK: { value: 0.0 }
      };
      var outerGeo = buildMountainRingGeo({
        segs: 144,
        phase: 0.35,
        minH: 13.0,
        maxH: 31.0,
        skirtY: -28.0,
        northDip: 0.24,
        snow: true,
        cSkirt: [0.24, 0.28, 0.32],
        cBase: [0.25, 0.31, 0.26],
        cMid: [0.33, 0.39, 0.47],
        cPeak: [0.43, 0.48, 0.56],
        cSnow: [0.76, 0.80, 0.85]
      });
      outerMesh = new THREE.Mesh(outerGeo, buildMountainShader(outerU));
      outerMesh.name = 'glxOuterMunros351';
      outerMesh.frustumCulled = false;
      outerMesh.renderOrder = -7;
      horizonGroup.add(outerMesh);

      /* 2) Inner Nearer Foothills & Glens Ring (1 draw call) */
      innerU = {
        uTint: { value: C_TINT_DAY_IN.clone() },
        uFogCol: { value: new THREE.Color(0xb9c6c9) },
        uGoldCol: { value: new THREE.Color(0xf58a42) },
        uSunDir: { value: new THREE.Vector3(0.8, 0.3, 0.4) },
        uHazeBase: { value: 0.78 },
        uHazeTop: { value: 0.16 },
        uGoldK: { value: 0.0 }
      };
      var innerGeo = buildMountainRingGeo({
        segs: 120,
        phase: 2.15,
        minH: 5.5,
        maxH: 16.5,
        skirtY: -24.0,
        northDip: 0.18,
        snow: false,
        cSkirt: [0.19, 0.24, 0.20],
        cBase: [0.20, 0.27, 0.21],
        cMid: [0.28, 0.31, 0.33],
        cPeak: [0.34, 0.36, 0.40],
        cSnow: [0.40, 0.42, 0.46]
      });
      innerMesh = new THREE.Mesh(innerGeo, buildMountainShader(innerU));
      innerMesh.name = 'glxInnerFoothills351';
      innerMesh.frustumCulled = false;
      innerMesh.renderOrder = -6;
      horizonGroup.add(innerMesh);

      /* 3) Golden-Hour Glen Horizon Glow Band (1 draw call) */
      glowU = {
        uSunDir: { value: new THREE.Vector3(0.8, 0.2, 0.4) },
        uWarmCol: { value: new THREE.Color(0xff9c42) },
        uRoseCol: { value: new THREE.Color(0xd96b7c) },
        uGoldK: { value: 0.0 }
      };
      var glowGeo = buildGlowBandGeo(72);
      glowMesh = new THREE.Mesh(glowGeo, buildGlowBandMat(glowU));
      glowMesh.name = 'glxGoldenGlow351';
      glowMesh.frustumCulled = false;
      glowMesh.renderOrder = -8;
      glowMesh.visible = false;
      horizonGroup.add(glowMesh);

      /* 4) Loch Shoreline Ripple/Foam Edge (1 InstancedMesh draw call) */
      shoreTex = buildShoreTexture();
      var shoreGeo = new THREE.PlaneGeometry(1.0, 0.46);
      shoreMat = new THREE.MeshBasicMaterial({
        color: 0xeef8ff,
        map: shoreTex || null,
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        fog: true
      });
      shoreMesh = new THREE.InstancedMesh(shoreGeo, shoreMat, MAX_SHORE);
      shoreMesh.name = 'glxShoreFoam351';
      shoreMesh.count = 0;
      shoreMesh.frustumCulled = false;
      shoreMesh.castShadow = false;
      shoreMesh.receiveShadow = false;
      shoreMesh.renderOrder = 2;
      shoreMesh.visible = false;
      root.add(shoreMesh);

      sc.add(root);
      STATE.built = 1;
      populateShoreStrips();
      updateEnvironment(true);
      return true;
    } catch (e) {
      ERR('buildAll', e);
      return false;
    }
  }

  /* ---------------- Read Live Time-of-Day & Sun Direction (0 allocations) ---------------- */
  function readSunAndDay() {
    var dl = 1.0, sy = 0.55, sx = 0.72, sz = 0.32, wd = 0.0;
    try { if (typeof daylight === 'number' && isFinite(daylight)) dl = daylight; } catch (_) {}
    try { if (typeof WIN.daylight === 'number' && isFinite(WIN.daylight)) dl = WIN.daylight; } catch (_) {}
    try { if (typeof weather !== 'undefined' && weather && isFinite(weather.dark)) wd = weather.dark; } catch (_) {}
    try {
      var su = (typeof skyUniforms !== 'undefined' && skyUniforms) || WIN.skyUniforms;
      if (su && su.sunDir && su.sunDir.value) {
        var v = su.sunDir.value;
        var len = Math.hypot(v.x, v.y, v.z);
        if (len > 1e-4) {
          sx = v.x / len; sy = v.y / len; sz = v.z / len;
        }
      }
    } catch (_) {}

    if (STATE.previewMode === 'day') {
      dl = 1.0; sy = 0.62; sx = 0.68; sz = 0.36; wd = 0.0;
    } else if (STATE.previewMode === 'golden' || STATE.previewMode === 'sunset' || STATE.previewMode === 'dawn') {
      dl = 0.42; sy = 0.06; sx = 0.94; sz = 0.32; wd = 0.0;
    } else if (STATE.previewMode === 'night') {
      dl = 0.02; sy = -0.45; sx = -0.75; sz = 0.32; wd = 0.0;
    }

    C_TMP_SUN.set(sx, sy, sz);
    var gold = clamp(1.0 - Math.abs(sy - 0.06) / 0.24, 0.0, 1.0) * (1.0 - clamp(wd * 0.85, 0.0, 0.85));
    var night = clamp((0.36 - dl) / 0.34, 0.0, 1.0);
    return { dl: clamp(dl, 0, 1), sy: sy, gold: gold, night: night, wd: clamp(wd, 0, 1) };
  }

  /* ---------------- Fast Position Follow + Throttled Atmosphere Update ---------------- */
  function updatePositionOnly() {
    if (!horizonGroup) return;
    var pl = getPlayer();
    var cam = getCamera();
    var px = (pl && isFinite(pl.x)) ? pl.x : (cam && cam.position ? cam.position.x : 0);
    var pz = (pl && isFinite(pl.z)) ? pl.z : (cam && cam.position ? cam.position.z : 0);
    horizonGroup.position.set(px, getSea() - 6.0, pz);
  }

  function updateEnvironment(force) {
    if (!root) return;
    if (isOff()) {
      STATE.enabled = 0;
      STATE.visible = false;
      STATE.mode = 'hidden';
      STATE.drawCalls = 0;
      root.visible = false;
      return;
    }
    STATE.enabled = 1;

    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (!force && (now - lastTickMs) < 220) return;
    lastTickMs = now;

    var show = isOverworldVisible();
    root.visible = show;
    STATE.visible = show;

    if (!show) {
      STATE.mode = 'hidden';
      STATE.drawCalls = 0;
      return;
    }

    updatePositionOnly();

    /* Dynamically fit horizon rings cleanly inside camera.far and skyDome (radius <= min(130, far*0.8)) */
    var cam = getCamera();
    var camFar = (cam && isFinite(cam.far) && cam.far > 40) ? cam.far : 130;
    var outerR = Math.max(46, Math.min(camFar * 0.76, 120));
    var innerR = outerR * 0.84;
    var glowR = Math.min(outerR * 1.03, camFar * 0.79, 124);
    var yScale = clamp(outerR / 96.0, 0.74, 1.18);

    outerMesh.scale.set(outerR, yScale, outerR);
    innerMesh.scale.set(innerR, yScale, innerR);
    glowMesh.scale.set(glowR, yScale, glowR);
    STATE.outerRadius = Math.round(outerR * 10) / 10;
    STATE.innerRadius = Math.round(innerR * 10) / 10;

    /* Sync fog color */
    var sc = getScene();
    if (sc && sc.fog && sc.fog.color) {
      C_TMP_FOG.copy(sc.fog.color);
    } else {
      C_TMP_FOG.setHex(0xb9c6c9);
    }

    var env = readSunAndDay();
    STATE.sunElev = Math.round(env.sy * 1000) / 1000;
    STATE.goldK = Math.round(env.gold * 1000) / 1000;

    if (STATE.previewMode === 'golden' || STATE.previewMode === 'sunset' || STATE.previewMode === 'dawn') {
      C_TMP_FOG.setHex(0xc98b6b);
    } else if (STATE.previewMode === 'night') {
      C_TMP_FOG.setHex(0x101829);
    }

    /* Blend day -> golden -> night tints without allocating new Color objects */
    outerU.uTint.value.copy(C_TINT_DAY_OUT).lerp(C_TINT_NIGHT_OUT, env.night).lerp(C_TINT_GOLD_OUT, env.gold * 0.72);
    innerU.uTint.value.copy(C_TINT_DAY_IN).lerp(C_TINT_NIGHT_IN, env.night).lerp(C_TINT_GOLD_IN, env.gold * 0.65);

    outerU.uFogCol.value.copy(C_TMP_FOG);
    innerU.uFogCol.value.copy(C_TMP_FOG);
    outerU.uSunDir.value.copy(C_TMP_SUN);
    innerU.uSunDir.value.copy(C_TMP_SUN);
    outerU.uGoldK.value = env.gold;
    innerU.uGoldK.value = env.gold * 0.75;

    var rainHaze = env.wd * 0.14;
    outerU.uHazeBase.value = clamp(0.84 + rainHaze - env.night * 0.12, 0.55, 0.94);
    outerU.uHazeTop.value = clamp(0.28 + rainHaze - env.night * 0.14, 0.10, 0.60);
    innerU.uHazeBase.value = clamp(0.76 + rainHaze - env.night * 0.14, 0.48, 0.90);
    innerU.uHazeTop.value = clamp(0.15 + rainHaze - env.night * 0.08, 0.06, 0.45);

    /* Golden-hour horizon glow band */
    glowU.uSunDir.value.copy(C_TMP_SUN);
    glowU.uGoldK.value = env.gold;
    var showGlow = env.gold > 0.02;
    glowMesh.visible = showGlow;

    /* Shoreline foam shimmer & time-of-day tint */
    var showShore = false;
    if (shoreMesh && shoreMesh.count > 0 && shoreMat) {
      showShore = true;
      shoreMesh.visible = true;
      shoreMat.color.copy(C_SHORE_DAY).lerp(C_SHORE_NIGHT, env.night).lerp(C_SHORE_GOLD, env.gold * 0.65);
      var wave = 0.5 + 0.5 * Math.sin(now * 0.0022);
      shoreMat.opacity = (0.42 + 0.18 * wave) * (1.0 - env.night * 0.35);
      if (shoreTex) {
        shoreTex.offset.x = (now * 0.00004) % 1.0;
      }
    }

    if (env.night > 0.55) STATE.mode = 'night';
    else if (env.gold > 0.25) STATE.mode = 'golden';
    else STATE.mode = 'day';

    STATE.drawCalls = 2 + (showGlow ? 1 : 0) + (showShore ? 1 : 0);
  }

  /* ---------------- Hook scene.onBeforeRender (0 extra rAF loops) ---------------- */
  function attachHook() {
    if (hooked) return;
    var sc = getScene();
    if (!sc) return;
    var prev = sc.onBeforeRender;
    sc.onBeforeRender = function () {
      if (typeof prev === 'function') prev.apply(this, arguments);
      try {
        if (root && root.visible) updatePositionOnly();
        updateEnvironment(false);
      } catch (e) {
        ERR('onBeforeRender', e);
      }
    };
    hooked = true;
  }

  function checkWorldAndBoot() {
    if (isOff()) {
      STATE.enabled = 0;
      if (root) root.visible = false;
      STATE.visible = false;
      STATE.mode = 'hidden';
      STATE.drawCalls = 0;
      return;
    }
    if (!isStarted()) return;
    if (!root) {
      if (!buildAll()) return;
    }
    attachHook();
    /* Re-scan shoreline if world dimensions or seed changed */
    var dims = getDims();
    var wArr = getWorldArr();
    var wk = dims.w + 'x' + dims.h + 'x' + dims.d + ':' + (wArr ? wArr.length : 0);
    if (wk !== STATE.worldKey) {
      STATE.worldKey = wk;
      populateShoreStrips();
      updateEnvironment(true);
    }
  }

  /* Lightweight 1s poller only for startup/world-change detection (0 rAF) */
  var bootTimer = setInterval(function () {
    try { checkWorldAndBoot(); } catch (e) { ERR('boot', e); }
  }, 1000);

  /* QA Instrumentation API */
  WIN.__skyWater351 = {
    stats: function () {
      return {
        ver: STATE.ver,
        enabled: STATE.enabled,
        built: STATE.built,
        drawCalls: STATE.drawCalls,
        visible: STATE.visible,
        mode: STATE.mode,
        shoreStripCount: STATE.shoreStripCount,
        outerRadius: STATE.outerRadius,
        innerRadius: STATE.innerRadius,
        sunElev: STATE.sunElev,
        goldK: STATE.goldK,
        err: STATE.err
      };
    },
    setTimePreview: function (t) {
      STATE.previewMode = t ? String(t).toLowerCase() : null;
      if (!root) checkWorldAndBoot();
      updateEnvironment(true);
      return WIN.__skyWater351.stats();
    },
    tick: function (force) {
      if (!root) checkWorldAndBoot();
      updateEnvironment(force !== false);
      return WIN.__skyWater351.stats();
    },
    rescanShore: function () {
      populateShoreStrips();
      updateEnvironment(true);
      return WIN.__skyWater351.stats();
    },
    dispose: function () {
      clearInterval(bootTimer);
      if (root && root.parent) root.parent.remove(root);
    }
  };

  /* Attempt immediate boot if scene is already live */
  try { checkWorldAndBoot(); } catch (e) { ERR('init', e); }
})();
