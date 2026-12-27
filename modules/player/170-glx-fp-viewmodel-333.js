
/* GLX-FP-VIEWMODEL-333 (v1.2.333): Clean, self-contained, camera-locked First-Person Viewmodel Rig.
   Dedicated depth-cleared viewmodel pass (zero wall/water clipping, zero legacy script conflict).
   Off-switch: ?oldFpRig=1 or window.__oldFpRig = true. Zero per-frame allocations / zero scene.traverse. */
(function glxFpViewmodel333(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('oldFpRig=1') >= 0;
  if (offQ) W.__oldFpRig = true;
  var isOff = function () { return offQ || !!W.__oldFpRig; };

  if (!isOff()) {
    W.__noFpArms = true;
    W.__noFpArms332 = true;
    W.__noFpSwimAni = true;
    W.__noCubeItems = true;
    W.__noArm1373 = 1;
  }

  var U = W.__fpVm333 = {
    ver: '1.2.333',
    on: isOff() ? 0 : 1,
    off: isOff() ? 1 : 0,
    frames1p: 0,
    frames3p: 0,
    swimFrames: 0,
    bareFrames: 0,
    tpSeats: 0,
    itemFits: 0,
    hooked: { render: 0, sync: 0 },
    lastKind: '',
    lastId: 0,
    lastBox: null,
    err: null
  };
  var ERR = function (where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 180);
  };

  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getCamMode() { try { return typeof camMode !== 'undefined' ? (camMode | 0) : (W.camMode | 0); } catch (_) { return 0; } }
  function isStarted() { try { return typeof started !== 'undefined' ? !!started : !!W.started; } catch (_) { return false; } }
  function isDead() { try { return typeof dead !== 'undefined' ? !!dead : !!W.dead; } catch (_) { return false; } }
  function getHand() { try { return typeof hand !== 'undefined' ? hand : (W.hand || null); } catch (_) { return null; } }
  function getHeld() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function getCamera() { try { return typeof camera !== 'undefined' ? camera : (W.camera || null); } catch (_) { return null; } }
  function getRenderer() { try { return typeof renderer !== 'undefined' ? renderer : (W.renderer || null); } catch (_) { return null; } }
  function getWM() { try { return typeof worldModel !== 'undefined' ? worldModel : (W.worldModel || null); } catch (_) { return null; } }
  function getHeld3p() { try { return typeof heldMesh3p !== 'undefined' ? heldMesh3p : null; } catch (_) { return null; } }

  function isAds() {
    try {
      if (W.__c340 && +W.__c340.k > 0.45) return true;
      if (W.__c288 && W.__c288.aiming) return true;
      if (W.__c145 && (W.__c145.force || W.__c145.hold)) return true;
      if (W.__vm && +W.__vm.k > 0.75) return true;
    } catch (_) {}
    return false;
  }

  function isSwimmingNow() {
    try {
      if (typeof swimming !== 'undefined' && swimming) return true;
      if (W.swimDeep) return true;
      if (typeof inWater !== 'undefined' && inWater && typeof P !== 'undefined' && P && !P.onGround) return true;
    } catch (_) {}
    return false;
  }

  function classifyId(id) {
    id = +id || 0;
    if (!id) return 'empty';
    var it = (typeof IT !== 'undefined' && IT) || W.IT || {};
    var tl = (typeof TOOL !== 'undefined' && TOOL) || W.TOOL || {};
    var gn = (typeof GUN !== 'undefined' && GUN) || W.GUN || {};
    if (id === 212 || id === it.PISTOL) return 'pistol';
    if (id === 213 || id === it.MUSKET) return 'musket';
    if (gn && gn[id]) return id === 212 ? 'pistol' : 'musket';
    if (id === 67 || id === 257 || id === it.TORCH) return 'torch';
    if (id === 39 || id === 48 || id === 201 || id === it.BUCKET || id === it.WATERB || id === it.LAVAB) return 'bucket';
    var td = tl && tl[id];
    if (td && td[0]) return td[0];
    if (id === 40 || id === 41 || id === 92 || id === 96 || id === 124 || id === 264 || id === it.WPICK || id === it.SPICK || id === it.IPICK || id === it.GPICK || id === it.DPICK) return 'pick';
    if (id === 44 || id === 45 || id === 93 || id === 97 || id === 125 || id === it.WAXE || id === it.SAXE || id === it.IAXE || id === it.GAXE || id === it.DAXE) return 'axe';
    if (id === 42 || id === 43 || id === 94 || id === 98 || id === 126 || id === 217 || id === it.WSWORD || id === it.SSWORD || id === it.ISWORD || id === it.GSWORD || id === it.DSWORD) return 'sword';
    if (id === 46 || id === 47 || id === 95 || id === 99 || id === 127 || id === it.WSHOVEL || id === it.SSHOVEL || id === it.ISHOVEL || id === it.GSHOVEL || id === it.DSHOVEL) return 'shovel';
    if (id === 58 || id === 59 || id === 100 || id === 128 || id === it.WHOE || id === it.SHOE || id === it.IHOE || id === it.GHOE || id === it.DHOE) return 'hoe';
    try {
      var nm = (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) ? String(NAMES[id]).toLowerCase() : '';
      if (nm) {
        if (nm.indexOf('sword') >= 0 || nm.indexOf('claymore') >= 0 || nm.indexOf('blade') >= 0) return 'sword';
        if (nm.indexOf('pick') >= 0) return 'pick';
        if (nm.indexOf('axe') >= 0) return 'axe';
        if (nm.indexOf('shovel') >= 0 || nm.indexOf('spade') >= 0) return 'shovel';
        if (nm.indexOf('hoe') >= 0) return 'hoe';
        if (nm.indexOf('torch') >= 0 || nm.indexOf('lantern') >= 0) return 'torch';
      }
    } catch (_) {}
    var h = getHeld();
    var c0 = h && h.children && h.children[0];
    if (c0 && c0.userData) {
      if (c0.userData.block) return 'block';
      if (c0.userData.tool) return 'pick';
    }
    try {
      if (typeof PLACEABLE !== 'undefined' && PLACEABLE && PLACEABLE.has && PLACEABLE.has(id)) return 'block';
    } catch (_) {}
    return 'other';
  }

  // Scratch math objects (allocated once, zero per-frame allocs)
  var boxTmp = null, vSize = null, vCen = null, vHp = null, vPn = null, vPw = null, qHq = null, m3Inv = null;
  function ensureScratch() {
    if (boxTmp) return true;
    var T = T3();
    if (!T) return false;
    boxTmp = new T.Box3();
    vSize = new T.Vector3();
    vCen = new T.Vector3();
    vHp = new T.Vector3();
    vPn = new T.Vector3();
    vPw = new T.Vector3();
    qHq = new T.Quaternion();
    m3Inv = new T.Matrix3();
    return true;
  }

  function skipMat(mat) {
    if (!mat) return mat;
    if (!mat.userData) mat.userData = {};
    mat.userData.__mcSkip = 1;
    return mat;
  }

  function prepMesh(mesh) {
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.__mcSkip = 1;
    return mesh;
  }


  // GLX-FP-TEX-334: cached procedural PBR maps (albedo + bump + roughness), generated ONCE at init.
  var TEX334 = null;
  function mkCanvas334(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rnd334(seed) { var x = seed | 0; return function () { x = (x * 1664525 + 1013904223) | 0; return ((x >>> 8) & 0xffffff) / 0x1000000; }; }
  function tex334(T, canvas, srgb, rx, ry) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.anisotropy = 4;
    if (srgb) { try { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; } catch (_) {} }
    t.needsUpdate = true;
    return t;
  }
  function buildTex334(T) {
    if (TEX334) return TEX334;
    var R = rnd334(334);
    var S = 512;
    // ---- skin albedo: warm natural tone, mottling, fine grain/pores, faint crease lines ----
    var sa = mkCanvas334(S, S), a = sa.getContext('2d');
    a.fillStyle = '#e2ad89'; a.fillRect(0, 0, S, S);
    for (var i = 0; i < 40; i++) {
      var x = R() * S, y = R() * S, r = 40 + R() * 120;
      var g = a.createRadialGradient(x, y, 0, x, y, r);
      var warm = R() < 0.5;
      g.addColorStop(0, warm ? 'rgba(196,110,84,' + (0.06 + R() * 0.08).toFixed(3) + ')' : 'rgba(250,222,190,' + (0.06 + R() * 0.08).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      a.fillStyle = g; a.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // fine skin grain
    var id = a.getImageData(0, 0, S, S), d = id.data;
    for (var k = 0; k < d.length; k += 4) {
      var n = (R() - 0.5) * 14;
      d[k] += n; d[k + 1] += n * 0.9; d[k + 2] += n * 0.8;
    }
    a.putImageData(id, 0, 0);
    // pores
    for (i = 0; i < 2600; i++) {
      a.fillStyle = 'rgba(120,66,44,' + (0.06 + R() * 0.10).toFixed(3) + ')';
      a.fillRect(R() * S, R() * S, 1 + (R() < 0.3 ? 1 : 0), 1);
    }
    // faint crease lines (knuckle / joint creases)
    a.lineCap = 'round';
    for (i = 0; i < 26; i++) {
      var cx = R() * S, cy = R() * S, L = 30 + R() * 60;
      a.strokeStyle = 'rgba(150,84,60,' + (0.10 + R() * 0.08).toFixed(3) + ')';
      a.lineWidth = 1.2 + R();
      a.beginPath(); a.moveTo(cx, cy); a.quadraticCurveTo(cx + L * 0.5, cy + (R() - 0.5) * 8, cx + L, cy + (R() - 0.5) * 6); a.stroke();
    }
    // ---- skin bump: pore pits + shallow crease valleys ----
    var sb = mkCanvas334(S, S), b = sb.getContext('2d');
    b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
    var bid = b.getImageData(0, 0, S, S), bd = bid.data;
    for (k = 0; k < bd.length; k += 4) { var v = 128 + (R() - 0.5) * 26; bd[k] = bd[k + 1] = bd[k + 2] = v; }
    b.putImageData(bid, 0, 0);
    for (i = 0; i < 2600; i++) {
      var pv = 70 + R() * 30 | 0;
      b.fillStyle = 'rgb(' + pv + ',' + pv + ',' + pv + ')';
      b.fillRect(R() * S, R() * S, 1, 1);
    }
    b.lineCap = 'round';
    for (i = 0; i < 26; i++) {
      cx = R() * S; cy = R() * S; L = 30 + R() * 60;
      var cv = 80 + R() * 20 | 0;
      b.strokeStyle = 'rgb(' + cv + ',' + cv + ',' + cv + ')'; b.lineWidth = 1.5 + R();
      b.beginPath(); b.moveTo(cx, cy); b.quadraticCurveTo(cx + L * 0.5, cy + (R() - 0.5) * 8, cx + L, cy + (R() - 0.5) * 6); b.stroke();
    }
    // ---- skin roughness: matte-warm ~0.6 with slight variation ----
    var sr = mkCanvas334(256, 256), rr = sr.getContext('2d');
    rr.fillStyle = 'rgb(153,153,153)'; rr.fillRect(0, 0, 256, 256);
    for (i = 0; i < 900; i++) {
      var rv = 135 + R() * 40 | 0;
      rr.fillStyle = 'rgba(' + rv + ',' + rv + ',' + rv + ',0.5)';
      rr.fillRect(R() * 256, R() * 256, 1 + R() * 3, 1 + R() * 2);
    }
    // ---- linen albedo: fine plain weave + loose fibres + soft fold shading ----
    var la = mkCanvas334(S, S), l = la.getContext('2d');
    l.fillStyle = '#e6dcc6'; l.fillRect(0, 0, S, S);
    var step = 4;
    for (var yy = 0; yy < S; yy += step) {
      for (var xx = 0; xx < S; xx += step) {
        var over = ((xx / step + yy / step) & 1) === 0;
        var jit = (R() - 0.5) * 10;
        if (over) { l.fillStyle = 'rgba(' + (246 + jit | 0) + ',' + (240 + jit | 0) + ',' + (222 + jit | 0) + ',0.55)'; l.fillRect(xx, yy + 1, step, step - 2); }
        else { l.fillStyle = 'rgba(' + (196 + jit | 0) + ',' + (184 + jit | 0) + ',' + (158 + jit | 0) + ',0.55)'; l.fillRect(xx + 1, yy, step - 2, step); }
        l.fillStyle = 'rgba(120,104,80,0.16)';
        l.fillRect(xx, yy, step, 1); l.fillRect(xx, yy, 1, step);
      }
    }
    for (i = 0; i < 220; i++) {
      l.strokeStyle = 'rgba(255,250,235,' + (0.10 + R() * 0.12).toFixed(3) + ')';
      l.lineWidth = 1;
      x = R() * S; y = R() * S;
      l.beginPath(); l.moveTo(x, y); l.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 30); l.stroke();
    }
    for (i = 0; i < 7; i++) {
      x = R() * S;
      var fg = l.createLinearGradient(x - 30, 0, x + 30, 0);
      fg.addColorStop(0, 'rgba(90,72,52,0)');
      fg.addColorStop(0.5, 'rgba(90,72,52,' + (0.10 + R() * 0.08).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(90,72,52,0)');
      l.save(); l.translate(x, 0); l.rotate((R() - 0.5) * 0.25); l.fillStyle = fg; l.fillRect(-30, -S, 60, S * 3); l.restore();
    }
    // ---- linen bump: weave relief ----
    var lb = mkCanvas334(S, S), m = lb.getContext('2d');
    m.fillStyle = '#808080'; m.fillRect(0, 0, S, S);
    for (yy = 0; yy < S; yy += step) {
      for (xx = 0; xx < S; xx += step) {
        over = ((xx / step + yy / step) & 1) === 0;
        m.fillStyle = over ? '#b4b4b4' : '#9a9a9a';
        if (over) m.fillRect(xx, yy + 1, step, step - 2); else m.fillRect(xx + 1, yy, step - 2, step);
        m.fillStyle = '#5a5a5a';
        m.fillRect(xx, yy, step, 1); m.fillRect(xx, yy, 1, step);
      }
    }
    // ---- linen roughness: matte cloth ----
    var lr = mkCanvas334(128, 128), q = lr.getContext('2d');
    q.fillStyle = 'rgb(225,225,225)'; q.fillRect(0, 0, 128, 128);
    for (yy = 0; yy < 128; yy += 2) { for (xx = 0; xx < 128; xx += 2) { if ((xx + yy) & 2) { q.fillStyle = 'rgba(200,200,200,0.5)'; q.fillRect(xx, yy, 2, 2); } } }

    TEX334 = {
      skinMap: tex334(T, sa, true, 2, 2),
      skinBump: tex334(T, sb, false, 2, 2),
      skinRough: tex334(T, sr, false, 2, 2),
      linenMap: tex334(T, la, true, 3, 3),
      linenBump: tex334(T, lb, false, 3, 3),
      linenRough: tex334(T, lr, false, 3, 3)
    };
    U.tex334 = 1;
    return TEX334;
  }

  // Build one clean sleeved arm + sculpted natural hand (wrist at local 0,0,0; forearm along +Z; hand along -Z)
  function buildArm(T, side, mats) {
    var root = new T.Group();
    root.name = side > 0 ? 'vm333_armR' : 'vm333_armL';
    root.frustumCulled = false;

    // Tapered Scottish linen forearm sleeve extending smoothly out bottom corner (+Z)
    var sleeveGeo = new T.CylinderGeometry(0.043, 0.064, 0.48, 16);
    sleeveGeo.rotateX(Math.PI / 2);
    var sleeve = prepMesh(new T.Mesh(sleeveGeo, mats.linen));
    sleeve.position.set(0, -0.006, 0.255);
    root.add(sleeve);

    // Rolled woven cuff band near wrist
    var cuffGeo = new T.CylinderGeometry(0.047, 0.046, 0.042, 16);
    cuffGeo.rotateX(Math.PI / 2);
    var cuff = prepMesh(new T.Mesh(cuffGeo, mats.cuff));
    cuff.position.set(0, -0.003, 0.036);
    root.add(cuff);

    // 334: tailored stitched cuff hem (two fine stitch rows around the cuff band)
    for (var st = 0; st < 2; st++) {
      var stGeo = new T.TorusGeometry(0.0468, 0.0016, 4, 24);
      var stMesh = prepMesh(new T.Mesh(stGeo, mats.stitch));
      stMesh.position.set(0, -0.003, st === 0 ? 0.024 : 0.048);
      root.add(stMesh);
    }

    // Rich brown leather wrist trim ring
    var trimGeo = new T.CylinderGeometry(0.045, 0.045, 0.014, 16);
    trimGeo.rotateX(Math.PI / 2);
    var trim = prepMesh(new T.Mesh(trimGeo, mats.trim));
    trim.position.set(0, -0.003, 0.015);
    root.add(trim);

    // Smooth skin wrist bridge (zero gap between cuff and palm)
    var wristGeo = new T.CylinderGeometry(0.031, 0.037, 0.056, 14);
    wristGeo.rotateX(Math.PI / 2);
    var wrist = prepMesh(new T.Mesh(wristGeo, mats.skin));
    wrist.position.set(0, -0.002, -0.005);
    root.add(wrist);

    // 334: rounded wrist joint cap (smooth sleeve-to-wrist transition, no hard seam)
    var wristCap = prepMesh(new T.Mesh(new T.SphereGeometry(0.0335, 14, 10), mats.skin));
    wristCap.scale.set(1.0, 0.86, 1.0);
    wristCap.position.set(0, -0.002, -0.022);
    root.add(wristCap);

    // Hand group pivoted at wrist
    var handG = new T.Group();
    handG.name = side > 0 ? 'vm333_handR' : 'vm333_handL';
    handG.position.set(0, 0, -0.022);
    root.add(handG);

    // Smooth rounded palm
    var palmCore = prepMesh(new T.Mesh(new T.BoxGeometry(0.068, 0.026, 0.082), mats.skin));
    palmCore.position.set(0, 0, -0.042);
    handG.add(palmCore);

    // 334: rounded palm side edges
    for (var pe = -1; pe <= 1; pe += 2) {
      var edgeGeo = new T.CylinderGeometry(0.0125, 0.0125, 0.076, 10);
      edgeGeo.rotateX(Math.PI / 2);
      var edge = prepMesh(new T.Mesh(edgeGeo, mats.skin));
      edge.position.set(pe * 0.0335, 0, -0.044);
      handG.add(edge);
    }

    var palmInner = prepMesh(new T.Mesh(new T.SphereGeometry(0.019, 12, 10), mats.skinDark));
    palmInner.scale.set(1.6, 0.65, 1.8);
    palmInner.position.set(-side * 0.008, -0.005, -0.036);
    handG.add(palmInner);

    var knuckleBarGeo = new T.CylinderGeometry(0.013, 0.013, 0.068, 12);
    knuckleBarGeo.rotateZ(Math.PI / 2);
    var knuckleBar = prepMesh(new T.Mesh(knuckleBarGeo, mats.skin));
    knuckleBar.position.set(0, 0.001, -0.082);
    handG.add(knuckleBar);

    // 4 clean 2-segment jointed fingers
    var fingerSpecs = [
      { x: -side * 0.024, len1: 0.034, len2: 0.028, r: 0.0086 },
      { x: -side * 0.008, len1: 0.038, len2: 0.030, r: 0.0088 },
      { x:  side * 0.009, len1: 0.035, len2: 0.028, r: 0.0084 },
      { x:  side * 0.025, len1: 0.028, len2: 0.023, r: 0.0076 }
    ];
    var fingers = [];
    for (var i = 0; i < fingerSpecs.length; i++) {
      var fs = fingerSpecs[i];
      var prox = new T.Group();
      prox.position.set(fs.x, 0.001, -0.083);
      handG.add(prox);

      var pGeo = new T.CylinderGeometry(fs.r * 0.92, fs.r, fs.len1, 10);
      pGeo.rotateX(Math.PI / 2);
      var pMesh = prepMesh(new T.Mesh(pGeo, mats.skin));
      pMesh.position.set(0, 0, -fs.len1 * 0.5);
      prox.add(pMesh);

      var midJoint = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.92, 8, 8), mats.skin));
      midJoint.position.set(0, 0, -fs.len1);
      prox.add(midJoint);

      var dist = new T.Group();
      dist.position.set(0, 0, -fs.len1);
      prox.add(dist);

      var dGeo = new T.CylinderGeometry(fs.r * 0.78, fs.r * 0.90, fs.len2, 10);
      dGeo.rotateX(Math.PI / 2);
      var dMesh = prepMesh(new T.Mesh(dGeo, mats.skinDark));
      dMesh.position.set(0, 0, -fs.len2 * 0.5);
      dist.add(dMesh);

      var tip = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.78, 8, 8), mats.skinDark));
      tip.position.set(0, 0, -fs.len2);
      dist.add(tip);

      // 334: natural rounded fingernail on the dorsal fingertip
      var nail = prepMesh(new T.Mesh(new T.SphereGeometry(fs.r * 0.70, 8, 6), mats.nail));
      nail.scale.set(0.95, 0.40, 1.30);
      nail.position.set(0, fs.r * 0.66, -fs.len2 + fs.r * 0.10);
      dist.add(nail);

      fingers.push({ prox: prox, dist: dist });
    }

    // Thumb on the inner side (-side)
    var thumbBase = new T.Group();
    thumbBase.position.set(-side * 0.034, -0.002, -0.032);
    handG.add(thumbBase);

    var t1Geo = new T.CylinderGeometry(0.0095, 0.0115, 0.034, 10);
    t1Geo.rotateX(Math.PI / 2);
    var t1Mesh = prepMesh(new T.Mesh(t1Geo, mats.skin));
    t1Mesh.position.set(0, 0, -0.017);
    thumbBase.add(t1Mesh);

    // 334: rounded thumb-base joint cap
    var thBaseCap = prepMesh(new T.Mesh(new T.SphereGeometry(0.0125, 10, 8), mats.skin));
    thBaseCap.position.set(0, 0, 0);
    thumbBase.add(thBaseCap);

    var thumbTip = new T.Group();
    thumbTip.position.set(0, 0, -0.034);
    thumbBase.add(thumbTip);

    var t2Geo = new T.CylinderGeometry(0.0080, 0.0095, 0.026, 10);
    t2Geo.rotateX(Math.PI / 2);
    var t2Mesh = prepMesh(new T.Mesh(t2Geo, mats.skinDark));
    t2Mesh.position.set(0, 0, -0.013);
    thumbTip.add(t2Mesh);

    var tTipCap = prepMesh(new T.Mesh(new T.SphereGeometry(0.0080, 8, 8), mats.skinDark));
    tTipCap.position.set(0, 0, -0.026);
    thumbTip.add(tTipCap);

    // 334: thumb nail
    var tNail = prepMesh(new T.Mesh(new T.SphereGeometry(0.0056, 8, 6), mats.nail));
    tNail.scale.set(1.0, 0.30, 1.25);
    tNail.position.set(0, 0.0062, -0.0255);
    thumbTip.add(tNail);

    // Grip socket inside palm
    var gripSocket = new T.Group();
    gripSocket.name = side > 0 ? 'vm333_gripR' : 'vm333_gripL';
    gripSocket.position.set(0, -0.010, -0.072);
    handG.add(gripSocket);

    return {
      root: root,
      hand: handG,
      fingers: fingers,
      thumbBase: thumbBase,
      thumbTip: thumbTip,
      gripSocket: gripSocket,
      side: side,
      pose: ''
    };
  }

  function setHandPose(arm, poseName) {
    if (!arm || arm.pose === poseName) return;
    arm.pose = poseName;
    var s = arm.side;
    var f = arm.fingers;
    if (poseName === 'grip') {
      for (var i = 0; i < f.length; i++) {
        f[i].prox.rotation.set(-1.18 - i * 0.06, 0, 0);
        f[i].dist.rotation.set(-1.05 - i * 0.04, 0, 0);
      }
      arm.thumbBase.rotation.set(-0.42, s * 0.52, -s * 0.24);
      arm.thumbTip.rotation.set(-0.60, 0, 0);
    } else if (poseName === 'cup') {
      for (var j = 0; j < f.length; j++) {
        f[j].prox.rotation.set(-0.28 - j * 0.04, 0, 0);
        f[j].dist.rotation.set(-0.24 - j * 0.03, 0, 0);
      }
      arm.thumbBase.rotation.set(-0.10, s * 0.45, 0);
      arm.thumbTip.rotation.set(-0.22, 0, 0);
    } else {
      for (var k = 0; k < f.length; k++) {
        f[k].prox.rotation.set(-0.36 - k * 0.07, 0, 0);
        f[k].dist.rotation.set(-0.34 - k * 0.05, 0, 0);
      }
      arm.thumbBase.rotation.set(-0.16, s * 0.40, 0);
      arm.thumbTip.rotation.set(-0.22, 0, 0);
    }
  }

  // Dedicated depth-cleared viewmodel scene & camera (zero wall/water clipping, zero legacy conflict)
  var vmScene = null, vmCamera = null, vmRig = null, vmArmR = null, vmArmL = null;
  function ensureViewScene(mainCam) {
    var T = T3();
    if (!T || !mainCam) return false;
    if (!vmScene) {
      vmScene = new T.Scene();
      vmCamera = new T.PerspectiveCamera(mainCam.fov || 70, mainCam.aspect || 1, 0.02, 10);
      vmCamera.position.set(0, 0, 0);
      vmCamera.rotation.set(0, 0, 0);
      vmScene.add(vmCamera);

      // Warm, balanced Scottish daylight lighting for the viewmodel
      var hemi = new T.HemisphereLight(0xfff6e8, 0x5c6850, 0.92);
      vmScene.add(hemi);
      var key = new T.DirectionalLight(0xfff0d8, 0.78);
      key.position.set(1.5, 2.5, 2.0);
      vmScene.add(key);
      var fill = new T.DirectionalLight(0xd0e0f0, 0.25);
      fill.position.set(-1.5, 0.5, 1.5);
      vmScene.add(fill);

      var TX = null;
      try { TX = buildTex334(T); } catch (eT) { ERR('tex334', eT); }
      var useStd = !!(TX && T.MeshStandardMaterial);
      var mats;
      if (useStd) {
        mats = {
          linen: skipMat(new T.MeshStandardMaterial({ color: 0xffffff, map: TX.linenMap, bumpMap: TX.linenBump, bumpScale: 0.012, roughnessMap: TX.linenRough, roughness: 0.95, metalness: 0.0, emissive: 0x1a1610 })),
          cuff:  skipMat(new T.MeshStandardMaterial({ color: 0xd9cdb4, map: TX.linenMap, bumpMap: TX.linenBump, bumpScale: 0.014, roughnessMap: TX.linenRough, roughness: 0.95, metalness: 0.0, emissive: 0x141008 })),
          trim:  skipMat(new T.MeshLambertMaterial({ color: 0x5c3a20, emissive: 0x080503 })),
          skin:  skipMat(new T.MeshStandardMaterial({ color: 0xffffff, map: TX.skinMap, bumpMap: TX.skinBump, bumpScale: 0.006, roughnessMap: TX.skinRough, roughness: 0.62, metalness: 0.0, emissive: 0x1c0e07 })),
          skinDark: skipMat(new T.MeshStandardMaterial({ color: 0xe6c3a8, map: TX.skinMap, bumpMap: TX.skinBump, bumpScale: 0.006, roughnessMap: TX.skinRough, roughness: 0.60, metalness: 0.0, emissive: 0x180b05 })),
          nail:  skipMat(new T.MeshStandardMaterial({ color: 0xf3c3b0, roughness: 0.32, metalness: 0.0, emissive: 0x1a0e0a })),
          stitch: skipMat(new T.MeshLambertMaterial({ color: 0x8a7556, emissive: 0x060503 }))
        };
      } else {
        mats = {
          linen: skipMat(new T.MeshLambertMaterial({ color: 0xd8ccb4, emissive: 0x0e0b08 })),
          cuff:  skipMat(new T.MeshLambertMaterial({ color: 0xc2b294, emissive: 0x0a0806 })),
          trim:  skipMat(new T.MeshLambertMaterial({ color: 0x5c3a20, emissive: 0x080503 })),
          skin:  skipMat(new T.MeshLambertMaterial({ color: 0xd89c72, emissive: 0x100804 })),
          skinDark: skipMat(new T.MeshLambertMaterial({ color: 0xc4865c, emissive: 0x0c0603 }))
        };
      }
      mats.nail = mats.nail || mats.skinDark;
      mats.stitch = mats.stitch || mats.cuff;
      vmRig = new T.Group();
      vmRig.name = 'glx_fp_viewmodel_333';
      vmRig.frustumCulled = false;
      vmRig.userData.__glxFpVm333 = 1;
      vmArmR = buildArm(T, +1, mats);
      vmArmL = buildArm(T, -1, mats);
      vmRig.add(vmArmR.root);
      vmRig.add(vmArmL.root);
      setHandPose(vmArmR, 'relaxed');
      setHandPose(vmArmL, 'relaxed');
      vmScene.add(vmRig);
    }

    if (Math.abs(vmCamera.fov - mainCam.fov) > 0.01 || Math.abs(vmCamera.aspect - mainCam.aspect) > 0.001) {
      vmCamera.fov = mainCam.fov;
      vmCamera.aspect = mainCam.aspect;
      vmCamera.updateProjectionMatrix();
    }
    return true;
  }

  // Fit held item mesh into rightGripSocket cleanly (only runs on item change -> zero per-frame allocs)
  var lastFitMesh = null, lastFitKind = '', lastFitSig = '';
  var noGripFix338 = /[?&]noGripFix338=(1|true|yes)?(&|#|$)/i.test(qs) || !!W.__noGripFix338;
  var gripFixOn = function () { return !noGripFix338 && !W.__noGripFix338; };
  var savedOrig = null;
  var fitPos = { x: 0, y: 0, z: 0 };
  var fitRot = { x: 0, y: 0, z: 0 };
  var fitScale = 1;

  function restoreHeldToHand() {
    var h = getHeld();
    var ha = getHand();
    if (h && lastFitMesh && savedOrig && h.children && h.children[0] === lastFitMesh) {
      lastFitMesh.position.set(savedOrig.px, savedOrig.py, savedOrig.pz);
      lastFitMesh.rotation.set(savedOrig.rx, savedOrig.ry, savedOrig.rz);
      lastFitMesh.scale.set(savedOrig.sx, savedOrig.sy, savedOrig.sz);
    }
    lastFitMesh = null;
    lastFitKind = '';
    savedOrig = null;
    if (h && ha && h.parent !== ha) {
      ha.add(h);
      h.position.set(0, 0, 0);
      h.rotation.set(0, 0, 0);
      h.scale.set(1, 1, 1);
    }
  }

  function fitHeldItem(h, kind) {
    if (!h || !vmArmR || !ensureScratch()) return;
    if (h.parent !== vmArmR.gripSocket) {
      vmArmR.gripSocket.add(h);
    }
    // Always lock held group transform to gripSocket origin (prevents legacy heldFrame1251 from shifting it!)
    h.position.set(0, 0, 0);
    h.rotation.set(0, 0, 0);
    h.scale.set(1, 1, 1);
    h.visible = true;
    var c0 = h.children && h.children[0];
    if (!c0) {
      lastFitMesh = null;
      lastFitKind = '';
      return;
    }
    c0.visible = true;

    var curSig = '';
    if (gripFixOn()) {
      var visCnt = 0, firstId = 0, lastId = 0;
      c0.traverse(function (o) {
        if (!o.visible) return;
        var p = o.parent;
        while (p && p !== c0) { if (!p.visible) return; p = p.parent; }
        if (o.isMesh && o.geometry) {
          var gid = (o.id * 131 + (o.geometry.id || 0)) | 0;
          if (!visCnt) firstId = gid;
          lastId = gid;
          visCnt++;
        }
      });
      curSig = visCnt + ':' + firstId + ':' + lastId;
    }

    if (c0 === lastFitMesh && kind === lastFitKind && (!gripFixOn() || curSig === lastFitSig)) {
      // Re-assert cached transform every frame (zero allocs) & guard layers.mask on occasional frames
      c0.position.set(fitPos.x, fitPos.y, fitPos.z);
      c0.rotation.set(fitRot.x, fitRot.y, fitRot.z);
      c0.scale.setScalar(fitScale);
      if ((U.frames1p % 20) === 0) {
        c0.traverse(function (o) {
          var nm = o.name ? String(o.name).toLowerCase() : '';
          if (nm === 'cubeitem' || (o.userData && o.userData.cubeItem) ||
              nm.indexOf('fist') >= 0 || nm.indexOf('glove') >= 0 || nm.indexOf('1285') >= 0 || nm.indexOf('hand') >= 0) {
            o.visible = false; return;
          }
          if (o.isMesh && o.layers && o.layers.mask === 0) o.layers.set(0);
        });
      }
      return;
    }

    savedOrig = {
      px: c0.position.x, py: c0.position.y, pz: c0.position.z,
      rx: c0.rotation.x, ry: c0.rotation.y, rz: c0.rotation.z,
      sx: c0.scale.x, sy: c0.scale.y, sz: c0.scale.z
    };

    c0.visible = true;
    c0.traverse(function (o) {
      var nm = o.name ? String(o.name).toLowerCase() : '';
      if (nm === 'cubeitem' || (o.userData && o.userData.cubeItem) ||
          nm.indexOf('fist') >= 0 || nm.indexOf('glove') >= 0 || nm.indexOf('1285') >= 0 || nm.indexOf('hand') >= 0) {
        o.visible = false;
        return;
      }
      o.frustumCulled = false;
      if (o.isMesh && o.layers && o.layers.mask === 0) o.layers.set(0);
    });

    c0.position.set(0, 0, 0);
    c0.rotation.set(0, 0, 0);
    c0.scale.set(1, 1, 1);

    var prevParent = c0.parent;
    if (prevParent) prevParent.remove(c0);
    c0.updateMatrixWorld(true);
    boxTmp.makeEmpty();
    c0.traverse(function (o) {
      if (!o.visible) return;
      var p = o.parent;
      while (p) { if (!p.visible) return; p = p.parent; }
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.geometry.boundingBox) {
          var gb = o.geometry.boundingBox;
          if (gripFixOn()) {
            for (var cx = 0; cx < 2; cx++) {
              for (var cy = 0; cy < 2; cy++) {
                for (var cz = 0; cz < 2; cz++) {
                  vHp.set(cx ? gb.max.x : gb.min.x, cy ? gb.max.y : gb.min.y, cz ? gb.max.z : gb.min.z).applyMatrix4(o.matrixWorld);
                  boxTmp.expandByPoint(vHp);
                }
              }
            }
          } else {
            vHp.copy(gb.min).applyMatrix4(o.matrixWorld);
            boxTmp.expandByPoint(vHp);
            vHp.copy(gb.max).applyMatrix4(o.matrixWorld);
            boxTmp.expandByPoint(vHp);
          }
        }
      }
    });
    if (boxTmp.isEmpty()) boxTmp.setFromObject(c0);

    var handleCenX = 0, handleCenZ = 0, hasHandleCen = false;
    if (gripFixOn() && !boxTmp.isEmpty() && (kind === 'pick' || kind === 'axe' || kind === 'shovel' || kind === 'hoe' || kind === 'sword' || kind === 'torch')) {
      boxTmp.getSize(vSize);
      var hCutY = boxTmp.min.y + vSize.y * 0.35;
      var hMinX = 1e9, hMaxX = -1e9, hMinZ = 1e9, hMaxZ = -1e9, hPts = 0;
      c0.traverse(function (o) {
        if (!o.visible) return;
        var p = o.parent;
        while (p) { if (!p.visible) return; p = p.parent; }
        if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) {
          var posA = o.geometry.attributes.position;
          var step = Math.max(1, Math.floor(posA.count / 1200));
          for (var vi = 0; vi < posA.count; vi += step) {
            vHp.set(posA.getX(vi), posA.getY(vi), posA.getZ(vi)).applyMatrix4(o.matrixWorld);
            if (vHp.y <= hCutY) {
              if (vHp.x < hMinX) hMinX = vHp.x;
              if (vHp.x > hMaxX) hMaxX = vHp.x;
              if (vHp.z < hMinZ) hMinZ = vHp.z;
              if (vHp.z > hMaxZ) hMaxZ = vHp.z;
              hPts++;
            }
          }
        }
      });
      if (hPts > 0 && hMaxX >= hMinX && hMaxZ >= hMinZ) {
        handleCenX = (hMinX + hMaxX) * 0.5;
        handleCenZ = (hMinZ + hMaxZ) * 0.5;
        hasHandleCen = true;
      }
    }

    if (prevParent) prevParent.add(c0);

    fitPos.x = 0; fitPos.y = 0; fitPos.z = 0;
    fitRot.x = 0; fitRot.y = 0; fitRot.z = 0;
    fitScale = 1;

    if (!boxTmp.isEmpty()) {
      boxTmp.getSize(vSize);
      boxTmp.getCenter(vCen);
      var maxDim = Math.max(vSize.x, vSize.y, vSize.z, 0.01);
      U.lastBox = { sx: +vSize.x.toFixed(3), sy: +vSize.y.toFixed(3), sz: +vSize.z.toFixed(3) };
      var cxUse = hasHandleCen ? handleCenX : vCen.x;
      var czUse = hasHandleCen ? handleCenZ : vCen.z;

      if (kind === 'block') {
        fitScale = 0.155 / maxDim;
        fitRot.x = 0.14; fitRot.y = 0.62; fitRot.z = 0.04;
        fitPos.x = -vCen.x * fitScale;
        fitPos.y = -vCen.y * fitScale;
        fitPos.z = -vCen.z * fitScale;
      } else if (kind === 'sword') {
        fitScale = 0.52 / maxDim;
        var sGripY = boxTmp.min.y + vSize.y * 0.14;
        fitPos.x = -cxUse * fitScale;
        fitPos.y = -sGripY * fitScale;
        fitPos.z = -czUse * fitScale;
      } else if (kind === 'pick' || kind === 'axe' || kind === 'shovel' || kind === 'hoe') {
        fitScale = 0.46 / maxDim;
        var tGripY = boxTmp.min.y + vSize.y * (gripFixOn() ? 0.22 : 0.18);
        if (kind === 'axe') {
          /* v1.2.383: turn bearded axe +90 deg around Y so blade points straight forward (-Z) away from player */
          fitRot.y = Math.PI / 2;
          fitPos.x = -czUse * fitScale;
          fitPos.y = -tGripY * fitScale;
          fitPos.z = cxUse * fitScale;
        } else {
          fitPos.x = -cxUse * fitScale;
          fitPos.y = -tGripY * fitScale;
          fitPos.z = -czUse * fitScale;
        }
      } else if (kind === 'torch') {
        fitScale = 0.34 / maxDim;
        var lGripY = boxTmp.min.y + vSize.y * 0.22;
        fitPos.x = -cxUse * fitScale;
        fitPos.y = -lGripY * fitScale;
        fitPos.z = -czUse * fitScale;
      } else {
        fitScale = 0.22 / maxDim;
        fitPos.x = -vCen.x * fitScale;
        fitPos.y = -vCen.y * fitScale + 0.02;
        fitPos.z = -vCen.z * fitScale;
      }
    }

    c0.position.set(fitPos.x, fitPos.y, fitPos.z);
    c0.rotation.set(fitRot.x, fitRot.y, fitRot.z);
    c0.scale.setScalar(fitScale);

    lastFitMesh = c0;
    lastFitKind = kind;
    lastFitSig = curSig;
    U.itemFits++;
  }

  // Hide legacy 1P arm/hand/swim groups on camera without deleting them
  var c51Cached = null, c51Scan = 0;
  function hideLegacy1p(cam) {
    var ha = getHand();
    if (ha && ha.visible) ha.visible = false;
    try {
      var rig = W.__fpa && typeof W.__fpa.rig === 'function' ? W.__fpa.rig() : null;
      if (rig && rig.visible) rig.visible = false;
    } catch (_) {}
    if (W.__swimHide) W.__swimHide = false;
    if (!c51Cached || c51Cached.parent !== cam) {
      if ((c51Scan++ % 30) === 0 && cam && cam.children) {
        c51Cached = null;
        for (var i = 0; i < cam.children.length; i++) {
          var ch = cam.children[i];
          if (!ch || ch === ha || ch.isLight) continue;
          if (ch.children && ch.children.length === 2 && ch.children[0] && ch.children[0].isGroup && ch.children[0].children && ch.children[0].children.length >= 2) {
            c51Cached = ch;
            break;
          }
        }
      }
    }
    if (c51Cached && c51Cached.visible) c51Cached.visible = false;
  }

  function poseRightHeld(kind, dx, dy, swK, plK) {
    if (kind === 'block') {
      setHandPose(vmArmR, 'cup');
      vmArmR.root.position.set(
        0.31 + dx - swK * 0.08,
        -0.19 + dy - swK * 0.04 + plK * 0.03,
        -0.44 - swK * 0.08 - plK * 0.05
      );
      vmArmR.root.rotation.set(
        0.22 - swK * 0.55,
        0.28 + swK * 0.25,
        -0.12
      );
      vmArmR.hand.rotation.set(0.02, 0.0, 0.0);
      vmArmR.gripSocket.position.set(0.0, 0.050, -0.034); // 334: seated squarely on palm
      vmArmR.gripSocket.rotation.set(-0.18, 0.0, 0.10);
    } else if (kind === 'sword') {
      setHandPose(vmArmR, 'grip');
      vmArmR.root.position.set(
        0.33 + dx - swK * 0.12,
        -0.19 + dy - swK * 0.05,
        -0.46 - swK * 0.11
      );
      vmArmR.root.rotation.set(
        0.22 - swK * 0.85,
        0.22 + swK * 0.38,
        -0.14 + swK * 0.18
      );
      vmArmR.hand.rotation.set(0.06, 0.0, -0.82);
      if (gripFixOn()) vmArmR.gripSocket.position.set(0.000, -0.034, -0.075);
      else vmArmR.gripSocket.position.set(0.006, -0.018, -0.095);
      vmArmR.gripSocket.rotation.set(-0.28, -0.10, 0.92);
    } else if (kind === 'pick' || kind === 'axe' || kind === 'shovel' || kind === 'hoe') {
      setHandPose(vmArmR, 'grip');
      vmArmR.root.position.set(
        0.33 + dx - swK * 0.12,
        -0.19 + dy - swK * 0.06,
        -0.47 - swK * 0.10
      );
      vmArmR.root.rotation.set(
        0.22 - swK * 0.92,
        0.24 + swK * 0.32,
        -0.12 + swK * 0.14
      );
      vmArmR.hand.rotation.set(0.06, 0.0, -0.85);
      if (gripFixOn()) vmArmR.gripSocket.position.set(0.000, -0.034, -0.075);
      else vmArmR.gripSocket.position.set(0.006, -0.018, -0.095);
      vmArmR.gripSocket.rotation.set(-0.30, -0.40, 0.95);
    } else if (kind === 'torch') {
      setHandPose(vmArmR, 'grip');
      vmArmR.root.position.set(
        0.32 + dx - swK * 0.07,
        -0.19 + dy - swK * 0.03,
        -0.45 - swK * 0.06
      );
      vmArmR.root.rotation.set(0.24 - swK * 0.45, 0.22, -0.14);
      vmArmR.hand.rotation.set(0.05, 0.0, -0.80);
      if (gripFixOn()) vmArmR.gripSocket.position.set(0.000, -0.034, -0.075);
      else vmArmR.gripSocket.position.set(-0.008, -0.010, -0.070);
      vmArmR.gripSocket.rotation.set(-0.18, 0.0, 0.85);
    } else {
      setHandPose(vmArmR, 'cup');
      vmArmR.root.position.set(
        0.32 + dx - swK * 0.08,
        -0.19 + dy - swK * 0.04,
        -0.45 - swK * 0.07
      );
      vmArmR.root.rotation.set(0.24 - swK * 0.55, 0.24, -0.14);
      vmArmR.hand.rotation.set(0.08, 0.0, -0.25);
      vmArmR.gripSocket.position.set(0.0, 0.010, -0.062);
      vmArmR.gripSocket.rotation.set(-0.18, 0.0, 0.25);
    }
  }

  var vmActiveThisFrame = false;

  function prepare1pViewmodel() {
    vmActiveThisFrame = false;
    var cam = getCamera();
    if (!cam) return;

    var off = isOff();
    var cm = getCamMode();
    var id = getSelId();
    var kind = classifyId(id);
    var gun = (kind === 'pistol' || kind === 'musket');
    var isMap = (!W.__noMapFix340 && (id === 410 || (typeof IT !== 'undefined' && id === IT.MAP)));
    var active = !off && cm === 0 && isStarted() && !isDead() && !gun && !isAds() && !isMap;

    if (!active) {
      if (vmRig) vmRig.visible = false;
      restoreHeldToHand();
      if (cm === 0 && (gun || isAds() || isMap || off)) {
        var ha = getHand();
        if (ha) ha.visible = true;
        if (isMap) { try { var rig = W.__fpa && typeof W.__fpa.rig === 'function' ? W.__fpa.rig() : null; if (rig) rig.visible = true; } catch (_) {} }
      }
      return;
    }

    if (!ensureViewScene(cam)) return;

    hideLegacy1p(cam);
    vmRig.visible = true;
    vmActiveThisFrame = true;
    U.frames1p++;
    U.lastKind = kind;
    U.lastId = id;

    var wp = 0, ba = 0, swK = 0, plK = 0;
    try { wp = typeof walkPhase !== 'undefined' ? (+walkPhase || 0) : 0; } catch (_) {}
    try { ba = typeof bobAmt !== 'undefined' ? (+bobAmt || 0) : 0; } catch (_) {}
    try {
      var st = typeof swingT !== 'undefined' ? (+swingT || 0) : 0;
      var sd = typeof swingD !== 'undefined' ? (+swingD || 0.3) : 0.3;
      if (st > 0 && sd > 0) swK = Math.sin((1 - Math.max(0, st) / sd) * Math.PI);
    } catch (_) {}
    try {
      var pt = typeof placeT !== 'undefined' ? (+placeT || 0) : 0;
      if (pt > 0) plK = Math.sin((pt / 0.2) * Math.PI);
    } catch (_) {}

    var bobX = Math.cos(wp) * 0.016 * ba;
    var bobY = -(0.5 - 0.5 * Math.cos(2 * wp)) * 0.020 * ba;
    var idleT = performance.now() * 0.0022;
    var idleY = Math.sin(idleT) * 0.005;

    var swim = isSwimmingNow();
    var h = getHeld();
    var hasItem = (id > 0) && h && h.children && h.children.length > 0;
    var bare = !id || kind === 'empty' || !hasItem;

    if (bare) {
      U.bareFrames++;
      if (h) h.visible = false;
    } else {
      fitHeldItem(h, kind);
    }
    try { if (W.__glxVm383Hook) W.__glxVm383Hook(vmArmR, id, kind, h, setHandPose); } catch (_) {}

    if (swim) {
      U.swimFrames++;
      var stw = performance.now() * 0.0044;
      var swp = Math.sin(stw);
      var rch = Math.cos(stw);

      // Left arm clearly visible above hotbar sweeping forward/outward
      vmArmL.root.visible = true;
      setHandPose(vmArmL, 'relaxed');
      vmArmL.root.position.set(
        -0.30 - swp * 0.09,
        -0.12 + rch * 0.04,
        -0.44 - rch * 0.07
      );
      vmArmL.root.rotation.set(
        0.22 + rch * 0.14,
        -0.28 - swp * 0.22,
        0.22 + swp * 0.08
      );
      vmArmL.hand.rotation.set(0.06, 0, 0.22);

      if (bare) {
        vmArmR.root.visible = true;
        setHandPose(vmArmR, 'relaxed');
        vmArmR.root.position.set(
          0.30 + swp * 0.09,
          -0.12 + rch * 0.04,
          -0.44 - rch * 0.07
        );
        vmArmR.root.rotation.set(
          0.22 + rch * 0.14,
          0.28 + swp * 0.22,
          -0.22 - swp * 0.08
        );
        vmArmR.hand.rotation.set(0.06, 0, -0.22);
      } else {
        vmArmR.root.visible = true;
        poseRightHeld(kind, swp * 0.022, 0.05 + rch * 0.022, swK, plK);
      }
      return;
    }

    if (bare) {
      vmArmL.root.visible = true;
      vmArmR.root.visible = true;
      setHandPose(vmArmL, 'relaxed');
      setHandPose(vmArmR, 'relaxed');

      vmArmR.root.position.set(
        0.33 + bobX - swK * 0.11,
        -0.18 + bobY + idleY - swK * 0.04,
        -0.42 - swK * 0.12
      );
      vmArmR.root.rotation.set(
        0.26 - swK * 0.65,
        0.26 + swK * 0.30,
        -0.22
      );
      vmArmR.hand.rotation.set(0.06, 0, -0.35);

      vmArmL.root.position.set(
        -0.33 - bobX * 0.7,
        -0.18 + bobY - idleY * 0.7,
        -0.42
      );
      vmArmL.root.rotation.set(
        0.26,
        -0.26,
        0.22
      );
      vmArmL.hand.rotation.set(0.06, 0, 0.35);
      return;
    }

    vmArmL.root.visible = false;
    vmArmR.root.visible = true;
    poseRightHeld(kind, bobX, bobY + idleY, swK, plK);
  }

  // 3P extended arm hold & palm-side grip parity
  var TP_PALM = { pick: 0.036, axe: 0.036, sword: 0.032, torch: 0.030, bucket: 0.040, block: 0.048, shovel: 0.034, hoe: 0.034 };
  var handR3Cache = null, wmCache = null;
  function findHandR3(wm) {
    if (wmCache === wm && handR3Cache) return handR3Cache;
    wmCache = wm; handR3Cache = null;
    var near = wm.userData && wm.userData.pilot && wm.userData.pilot.near;
    var root = near && near.root;
    if (root) root.traverse(function (o) { if (!handR3Cache && (o.name === 'hand.R' || o.name === 'handR')) handR3Cache = o; });
    if (!handR3Cache) wm.traverse(function (o) { if (!handR3Cache && (o.name === 'hand.R' || o.name === 'handR')) handR3Cache = o; });
    return handR3Cache;
  }

  function apply3pParity(modelArg) {
    if (isOff() || !getCamMode() || !ensureScratch()) return;
    var wm = getWM();
    if (!wm || (modelArg && modelArg !== wm)) return;
    U.frames3p++;

    var ah = W.__aniHold3p;
    if (ah && ah.cfg) {
      if (ah.cfg.tool) { ah.cfg.tool.arm = -1.16; ah.cfg.tool.el = -0.38; ah.cfg.tool.bob = 0.0; }
      if (ah.cfg.block) { ah.cfg.block.arm = -1.20; ah.cfg.block.el = -0.42; ah.cfg.block.bob = 0.0; }
      if (ah.cfg.light) { ah.cfg.light.arm = -1.26; ah.cfg.light.el = -0.34; ah.cfg.light.bob = 0.0; }
    }

    var id = getSelId();
    var kind = classifyId(id);
    if (!id || kind === 'pistol' || kind === 'musket') return;

    var hm = getHeld3p();
    if (!hm || !hm.parent || !hm.visible) return;
    if ((U.frames3p % 20) === 1) {
      hm.traverse(function (o) {
        if (o.isMesh && o.layers && o.layers.mask === 0) o.layers.set(0);
      });
    }
    var hr = findHandR3(wm);
    if (!hr) return;

    hr.updateWorldMatrix(true, false);
    hm.updateWorldMatrix(true, true);
    hr.getWorldPosition(vHp);
    hr.getWorldQuaternion(qHq);
    vPn.set(0, 0, 1).applyQuaternion(qHq).normalize();
    var _lc = hm.__fpVm333LocCen;
    if (!_lc || hm.__fpVm333LocCnt !== hm.children.length) {
      boxTmp.setFromObject(hm);
      if (boxTmp.isEmpty()) return;
      boxTmp.getCenter(vCen);
      _lc = vCen.clone();
      hm.worldToLocal(_lc);
      hm.__fpVm333LocCen = _lc;
      hm.__fpVm333LocCnt = hm.children.length;
    } else {
      vCen.copy(_lc).applyMatrix4(hm.matrixWorld);
    }
    var distPalm = vCen.sub(vHp).dot(vPn);
    var want = TP_PALM[kind] != null ? TP_PALM[kind] : 0.034;
    if (distPalm < want - 0.004) {
      var push = Math.min(0.10, want - distPalm);
      vPw.copy(vPn).multiplyScalar(push);
      var pp = hm.parent;
      pp.updateWorldMatrix(true, false);
      m3Inv.setFromMatrix4(pp.matrixWorld).invert();
      vPw.applyMatrix3(m3Inv);
      hm.position.add(vPw);
      hm.updateMatrixWorld(true);
      U.tpSeats++;
    }
  }

  function install() {
    if (isOff()) return;
    W.__noFpArms = true;
    W.__noFpArms332 = true;
    W.__noFpSwimAni = true;
    W.__noCubeItems = true;
    W.__noArm1373 = 1;

    try {
      var P1 = W.__pilotV1;
      if (P1 && typeof P1.sync === 'function' && !P1.sync.__fpVm333) {
        var origSync = P1.sync;
        var wrapSync = function (m) {
          var r = origSync.apply(this, arguments);
          try { apply3pParity(m); } catch (e) { ERR('3p', e); }
          return r;
        };
        for (var k in origSync) if (!(k in wrapSync)) try { wrapSync[k] = origSync[k]; } catch (_) {}
        wrapSync.__fpVm333 = true;
        P1.sync = wrapSync;
        U.hooked.sync = 1;
      }
    } catch (e) { ERR('hookSync', e); }

    try {
      var rd = getRenderer();
      if (!U.hooked.render && rd && typeof rd.render === 'function' && !rd.render.__fpVm333) {
        var origRender = rd.render;
        var rawProtoRender = (W.THREE && W.THREE.WebGLRenderer && W.THREE.WebGLRenderer.prototype && typeof W.THREE.WebGLRenderer.prototype.render === 'function') ? W.THREE.WebGLRenderer.prototype.render : origRender;
        var wrapRender = function (sc, ca) {
          // Only run viewmodel pass on the main scene render (not shadow/sub renders)
          var mainCam = getCamera();
          var isMain = (ca === mainCam);
          if (isMain) {
            try { prepare1pViewmodel(); } catch (e) { ERR('1p', e); }
          }
          var ret = origRender.apply(this, arguments);
          if (isMain && vmActiveThisFrame && vmScene && vmCamera) {
            var ac0 = this.autoClear;
            try {
              this.autoClear = false;
              this.clearDepth();
              rawProtoRender.call(this, vmScene, vmCamera);
            } catch (e) {
              ERR('vmPass', e);
            } finally {
              this.autoClear = ac0;
            }
          }
          return ret;
        };
        wrapRender.__fpVm333 = true;
        rd.render = wrapRender;
        U.hooked.render = 1;
      }
    } catch (e) { ERR('hookRender', e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  var pollN = 0;
  var iv = setInterval(function () {
    install();
    if (++pollN > 120 || (U.hooked.render && U.hooked.sync)) clearInterval(iv);
  }, 400);
})(typeof window !== 'undefined' ? window : this);
