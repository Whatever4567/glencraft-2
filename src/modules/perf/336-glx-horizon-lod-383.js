
/* ===================== GLX-HORIZON-LOD-383 (v1.2.383):
   1) 30 FPS floor anti-stall frame-budget guard (keeps 120 FPS unlocked at the top!) + rAF-synced chunk streaming.
   2) Endless 360-degree Distant Terrain Horizon LOD (3 concentric vertex-colored rings stretching 4,400+ blocks)
      with pushed-out camera.far (5600) and gentle far atmospheric horizon haze (replacing the 60-block fog wall).
   3) Compact, crisp, non-flickering right-hand Held Map mounted cleanly inside glx-fp-viewmodel-333 (vm333_gripR).
===================== */
(function glxHorizonLod383(WIN) {
  'use strict';
  if (!WIN || WIN.__glxHorizonLod383) return;
  var U = WIN.__glxHorizonLod383 = {
    ver: '1.2.383', active: 1, rings: 0, ringTris: 0, ringBuilds: 0,
    fogNear: 0, fogFar: 0, camFar: 0,
    emaMs: 16.6, lastMs: 16.6, maxFrameMs: 0, slowFrames: 0, c324Ticks: 0,
    mapDraws: 0, err: null
  };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 220); }
  function T3() { return (typeof THREE !== 'undefined' && THREE) || WIN.THREE || null; }

  /* ---- 1. Default phone render distance bump (4 -> 6) so full-detail ring is comfortable while LOD handles endless horizon ---- */
  try {
    if (typeof SET !== 'undefined' && SET && typeof SET.rdist === 'number' && SET.rdist <= 4 && !WIN.localStorage.getItem('glen_rd383_set')) {
      SET.rdist = 6;
      try { if (typeof saveSet === 'function') saveSet(); } catch (_) {}
      try { WIN.localStorage.setItem('glen_rd383_set', '1'); } catch (_) {}
    }
  } catch (_) {}

  /* ---- 2. 30 FPS Floor Anti-Stall Frame-Budget Guard (120 FPS unlocked!) ---- */
  var lastFrameT = 0;
  var PG = WIN.__glxPerfGuard383 = {
    active: 1,
    emaMs: 16.6,
    lastMs: 16.6,
    slow: function () { return PG.emaMs >= 28 || PG.lastMs >= 32; },
    budget: function (baseMs, urgent) {
      if (PG.lastMs >= 65 && !urgent) return 2.0;
      if (PG.emaMs >= 28 || PG.lastMs >= 32) return urgent ? 4.5 : 2.5;
      if (PG.emaMs >= 22) return Math.min(baseMs, urgent ? 5.5 : 3.8);
      return baseMs;
    },
    lodBudget: function (isInit) {
      if (isInit) return 6.0;
      if (PG.emaMs >= 28 || PG.lastMs >= 34) return 0.6;
      if (PG.emaMs >= 20) return 1.2;
      return 2.4;
    }
  };

  /* ---- 3. 360-Degree Endless Distant Terrain Horizon LOD ---- */
  var lodRoot = null;
  var RINGS_CFG = [
    { name: 'lodRing1', step: 20,  halfN: 26, innerPad: 0,    outerR: 520  },
    { name: 'lodRing2', step: 60,  halfN: 26, innerPad: 480,  outerR: 1560 },
    { name: 'lodRing3', step: 150, halfN: 26, innerPad: 1480, outerR: 3900 }
  ];
  var rings = [];

  function biomeColor(sm, sea, outRGB) {
    var r = 0.28, g = 0.50, b = 0.22;
    var h = sm.h || 0;
    var reg = sm.region || '';
    if (sm.lava) { r = 0.92; g = 0.30; b = 0.06; }
    else if (sm.river) { r = 0.14; g = 0.38; b = 0.54; }
    else if (h < 0) {
      var dep = Math.min(1, -h / 18);
      r = 0.13 - dep * 0.07; g = 0.34 - dep * 0.15; b = 0.49 - dep * 0.16;
    } else if (reg === 'ice_wall') {
      r = 0.84; g = 0.92; b = 0.97;
    } else if (reg === 'hawthorn_scrub') {
      if (h > 14) { r = 0.20; g = 0.18; b = 0.20; }
      else { r = 0.15; g = 0.14; b = 0.16; }
    } else if (reg === 'snowdonia') {
      if (h > 25) { r = 0.91; g = 0.94; b = 0.97; }
      else if (h > 14) { r = 0.28; g = 0.31; b = 0.35; }
      else { r = 0.24; g = 0.36; b = 0.22; }
    } else if (reg === 'heather_moor') {
      if (h > 24) { r = 0.88; g = 0.92; b = 0.95; }
      else if (h > 10) { r = 0.48; g = 0.34; b = 0.44; }
      else { r = 0.64; g = 0.42; b = 0.54; }
    } else if (reg === 'scots_pine' || reg === 'outer_realms') {
      if (h > 27) { r = 0.92; g = 0.95; b = 0.98; }
      else if (h > 18) { r = 0.44; g = 0.46; b = 0.48; }
      else { r = 0.19; g = 0.37; b = 0.21; }
    } else if (reg === 'yew_woods') {
      r = 0.17; g = 0.33; b = 0.18;
    } else if (reg === 'alder_fens') {
      r = 0.24; g = 0.40; b = 0.24;
    } else if (reg === 'birch_woods') {
      r = 0.34; g = 0.54; b = 0.24;
    } else if (reg === 'ocean') {
      r = 0.78; g = 0.72; b = 0.54;
    } else {
      if (h > 26) { r = 0.90; g = 0.94; b = 0.97; }
      else if (h > 17) { r = 0.45; g = 0.47; b = 0.49; }
      else { r = 0.27; g = 0.50; b = 0.23; }
    }
    var shade = 0.90 + Math.min(0.18, Math.max(-0.08, h * 0.005));
    outRGB[0] = Math.min(1, r * shade);
    outRGB[1] = Math.min(1, g * shade);
    outRGB[2] = Math.min(1, b * shade);
  }

  function fullDetailRadius() {
    /* v1.2.388: Keep coarse Horizon LOD strictly outside loaded full-detail chunks so it NEVER clips or ghosts through close grass, cottages, or hills! */
    var rd = (typeof SET !== 'undefined' && SET && typeof SET.rdist === 'number') ? SET.rdist : 6;
    return Math.max(120, Math.min(240, rd * 26 - 8));
  }

  function initRings() {
    if (lodRoot) return true;
    var T = T3();
    if (!T || typeof scene === 'undefined' || !scene) return false;
    lodRoot = new T.Group();
    lodRoot.name = 'glx_horizon_lod_383';
    lodRoot.frustumCulled = false;
    scene.add(lodRoot);

    var mat = new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
      fog: true,
      side: T.FrontSide
    });
    if (mat.userData) mat.userData.__mcSkip = 1;

    for (var ri = 0; ri < RINGS_CFG.length; ri++) {
      var cfg = RINGS_CFG[ri];
      var G = cfg.halfN * 2 + 1;
      var vCount = G * G;
      var maxIdx = (G - 1) * (G - 1) * 6;
      var pos = new Float32Array(vCount * 3);
      var col = new Float32Array(vCount * 3);
      var idx = new Uint32Array(maxIdx);
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      geo.setIndex(new T.BufferAttribute(idx, 1));
      geo.setDrawRange(0, 0);
      var mesh = new T.Mesh(geo, mat);
      mesh.name = cfg.name;
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.renderOrder = -1;
      lodRoot.add(mesh);

      rings.push({
        cfg: cfg, G: G, geo: geo, mesh: mesh,
        pos: pos, col: col, idx: idx,
        voidMask: new Uint8Array(vCount),
        cx: 1e9, cz: 1e9,
        building: false, row: 0, targetCx: 0, targetCz: 0,
        innerR: 0, triCount: 0
      });
    }
    U.rings = rings.length;
    return true;
  }

  var _rgb = [0, 0, 0];
  function stepRingBuild(rg, dm, sea, t0, budMs) {
    var G = rg.G, halfN = rg.cfg.halfN, step = rg.cfg.step;
    var pos = rg.pos, col = rg.col, vm = rg.voidMask;
    var tcx = rg.targetCx, tcz = rg.targetCz;
    var innerR = rg.innerR, outerR = rg.cfg.outerR;

    while (rg.row < G) {
      var gz = rg.row;
      var wz = tcz + (gz - halfN) * step;
      var dz = wz - tcz;
      for (var gx = 0; gx < G; gx++) {
        var wx = tcx + (gx - halfN) * step;
        var vi = gz * G + gx;
        var dx = wx - tcx;
        var dist = Math.hypot(dx, dz);
        var sm = dm.sample(wx, wz);
        if (sm.void || dist > outerR + step * 1.4) {
          vm[vi] = 1;
          pos[vi * 3] = wx; pos[vi * 3 + 1] = sea - 40; pos[vi * 3 + 2] = wz;
          col[vi * 3] = 0.05; col[vi * 3 + 1] = 0.06; col[vi * 3 + 2] = 0.10;
          continue;
        }
        vm[vi] = 0;
        var wy = sm.h < 0 ? (sea - 0.15) : (sea + sm.h);
        /* v1.2.388: Smoothly recess Ring 1 inner skirt so distant LOD transitions cleanly behind loaded voxel chunks with zero ghosting */
        if (rg.cfg.innerPad === 0 && dist < innerR + 75) {
          var tRec = Math.max(0, Math.min(1, (dist - innerR) / 75));
          wy -= 2.4 * (1 - tRec);
        } else if (rg.cfg.innerPad > 0 && dist < rg.cfg.innerPad + step * 1.2) wy -= 0.45;
        pos[vi * 3] = wx;
        pos[vi * 3 + 1] = wy;
        pos[vi * 3 + 2] = wz;
        biomeColor(sm, sea, _rgb);
        col[vi * 3] = _rgb[0];
        col[vi * 3 + 1] = _rgb[1];
        col[vi * 3 + 2] = _rgb[2];
      }
      rg.row++;
      if (performance.now() - t0 >= budMs) return false;
    }

    /* Finalize index buffer skipping inner full-detail hole & outer void */
    var idx = rg.idx, ptr = 0;
    var inCut = Math.max(0, innerR - step * 0.45);
    var outCut = outerR + step * 0.6;
    for (var z = 0; z < G - 1; z++) {
      var czm = (z + 0.5 - halfN) * step;
      for (var x = 0; x < G - 1; x++) {
        var cxm = (x + 0.5 - halfN) * step;
        var cd = Math.hypot(cxm, czm);
        if (cd < inCut || cd > outCut) continue;
        var i00 = z * G + x, i10 = i00 + 1, i01 = i00 + G, i11 = i01 + 1;
        if (vm[i00] || vm[i10] || vm[i01] || vm[i11]) continue;
        idx[ptr++] = i00; idx[ptr++] = i01; idx[ptr++] = i10;
        idx[ptr++] = i10; idx[ptr++] = i01; idx[ptr++] = i11;
      }
    }
    rg.geo.attributes.position.needsUpdate = true;
    rg.geo.attributes.color.needsUpdate = true;
    rg.geo.index.needsUpdate = true;
    rg.geo.setDrawRange(0, ptr);
    rg.geo.computeVertexNormals();
    rg.triCount = (ptr / 3) | 0;
    rg.cx = tcx; rg.cz = tcz;
    rg.building = false;
    U.ringBuilds++;
    return true;
  }

  function updateHorizonLod() {
    var dm = WIN.__discMap364;
    if (!dm || typeof dm.sample !== 'function') return;
    if (typeof started !== 'undefined' && !started) return;
    var hide = false;
    try {
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) hide = true;
      if (WIN.__cv1417 && typeof WIN.__cv1417.owns === 'function' && WIN.__cv1417.owns()) hide = true;
      if (WIN.__c309 && WIN.__c309.on) hide = true;
      if (typeof P !== 'undefined' && P && P.y < ((typeof SEA === 'number' ? SEA : 31) - 24)) hide = true;
    } catch (_) {}
    if (!initRings()) return;
    lodRoot.visible = !hide;
    if (hide) return;

    var anyUnbuilt = rings.some(function (r) { return r.cx > 1e8; });
    var bud = PG.lodBudget(anyUnbuilt);
    if (bud <= 0) return;
    try { if (typeof scenery !== 'undefined' && scenery) scenery.visible = false; } catch (_) {}
    var t0 = performance.now();
    var sea = (typeof SEA === 'number') ? SEA : 31;
    var px = (typeof P !== 'undefined' && P) ? P.x : 0;
    var pz = (typeof P !== 'undefined' && P) ? P.z : 0;
    var fdr = fullDetailRadius();
    var totalTris = 0;

    for (var i = 0; i < rings.length; i++) {
      var rg = rings[i];
      totalTris += rg.triCount;
      var step = rg.cfg.step;
      var snapX = Math.round(px / step) * step;
      var snapZ = Math.round(pz / step) * step;
      var wantInner = i === 0 ? fdr : rg.cfg.innerPad;
      if (!rg.building) {
        var moved = Math.hypot(snapX - rg.cx, snapZ - rg.cz);
        var innerChanged = Math.abs(wantInner - rg.innerR) > 18;
        if (rg.cx > 1e8 || moved >= step * 1.9 || innerChanged) {
          rg.building = true;
          rg.row = 0;
          rg.targetCx = snapX;
          rg.targetCz = snapZ;
          rg.innerR = wantInner;
        }
      }
      if (rg.building) {
        var rem = bud - (performance.now() - t0);
        if (rem <= 0.15) break;
        stepRingBuild(rg, dm, sea, t0, bud);
      }
    }
    U.ringTris = totalTris;
  }

  /* ---- 4. Endless Atmospheric Horizon Fog & Pushed-Out camera.far ---- */
  function hookSky() {
    try {
      if (typeof updateSky !== 'function' || updateSky.__glxHorizon383) return;
      var prev = updateSky;
      var wrapped = function () {
        var r = prev.apply(this, arguments);
        try {
          if (typeof DIM !== 'undefined' && DIM && DIM.cur) return r;
          if (WIN.__cv1417 && typeof WIN.__cv1417.owns === 'function' && WIN.__cv1417.owns()) return r;
          if (typeof scene === 'undefined' || !scene || !scene.fog) return r;
          /* Preserve underwater / lava / space fog */
          if (scene.fog.far <= 24) return r;
          var wd = (typeof weather !== 'undefined' && weather && typeof weather.dark === 'number') ? weather.dark : 0;
          var dl = (typeof daylight === 'number') ? daylight : 1;
          var farBase = 3200 * (0.78 + 0.22 * dl) * (1 - wd * 0.40);
          var nearBase = farBase * 0.20;
          scene.fog.near = Math.max(340, nearBase);
          scene.fog.far = Math.max(1500, farBase);
          U.fogNear = Math.round(scene.fog.near);
          U.fogFar = Math.round(scene.fog.far);
          if (typeof camera !== 'undefined' && camera) {
            var wantFar = 5600;
            if (Math.abs(camera.far - wantFar) > 20) {
              camera.far = wantFar;
              camera.updateProjectionMatrix();
            }
            U.camFar = Math.round(camera.far);
          }
        } catch (e) { ERR('sky', e); }
        return r;
      };
      wrapped.__glxHorizon383 = 1;
      updateSky = wrapped;
    } catch (e) { ERR('hookSky', e); }
  }

  /* ---- 5. Compact, Crisp, Bug-Free Right-Hand Held Map (glx-fp-viewmodel-333) ---- */
  var HM = WIN.__glxHeldMap383 = { active: 1, attached: 0, draws: 0 };
  var mapCard = null, mapTex = null, mapCv = null, mapCtx = null;
  var mapVmScene = null, mapGripR = null, mapLastX = 1e9, mapLastZ = 1e9, mapLastYaw = 1e9, mapLastT = 0;
  var mapHiddenHeld = null, mapPrevVis = true;

  function isMapSelected() {
    try {
      var id = (typeof IT !== 'undefined' && IT.MAP) || 410;
      return typeof selId !== 'undefined' && (selId === id || selId === 410);
    } catch (_) { return false; }
  }

  function ensureMapCard(sc) {
    if (sc === mapVmScene && mapCard && mapGripR) return true;
    var T = T3();
    if (!T || !sc || !sc.isScene) return false;
    var rig = null;
    for (var i = 0; i < sc.children.length; i++) {
      if (sc.children[i] && sc.children[i].name === 'glx_fp_viewmodel_333') { rig = sc.children[i]; break; }
    }
    if (!rig) return false;
    var gR = rig.getObjectByName('vm333_gripR');
    if (!gR) return false;

    mapCv = document.createElement('canvas');
    mapCv.width = 256; mapCv.height = 256;
    mapCtx = mapCv.getContext('2d');
    mapTex = new T.CanvasTexture(mapCv);
    mapTex.minFilter = T.LinearFilter;
    mapTex.magFilter = T.LinearFilter;

    mapCard = new T.Group();
    mapCard.name = 'glx_held_map_card_383';
    mapCard.frustumCulled = false;

    /* Thin warm parchment backing + dark wood scroll rods top & bottom (compact 0.21 x 0.21) */
    var backMat = new T.MeshLambertMaterial({ color: 0xcab386 });
    var woodMat = new T.MeshLambertMaterial({ color: 0x5c3c22 });
    var faceMat = new T.MeshBasicMaterial({ map: mapTex, toneMapped: false });
    if (backMat.userData) backMat.userData.__mcSkip = 1;
    if (woodMat.userData) woodMat.userData.__mcSkip = 1;
    if (faceMat.userData) faceMat.userData.__mcSkip = 1;

    var back = new T.Mesh(new T.BoxGeometry(0.215, 0.215, 0.006), backMat);
    back.frustumCulled = false;
    mapCard.add(back);

    var face = new T.Mesh(new T.PlaneGeometry(0.195, 0.195), faceMat);
    face.position.set(0, 0, 0.0038);
    face.frustumCulled = false;
    mapCard.add(face);

    var rodGeo = new T.CylinderGeometry(0.007, 0.007, 0.232, 8);
    rodGeo.rotateZ(Math.PI / 2);
    var rodTop = new T.Mesh(rodGeo, woodMat); rodTop.position.set(0, 0.109, 0); rodTop.frustumCulled = false;
    var rodBot = new T.Mesh(rodGeo, woodMat); rodBot.position.set(0, -0.109, 0); rodBot.frustumCulled = false;
    mapCard.add(rodTop); mapCard.add(rodBot);

    /* Seated cleanly in the right hand, compact & facing the player without blocking center view */
    mapCard.position.set(-0.015, 0.11, 0.025);
    mapCard.rotation.set(-0.15, -0.35, -0.18);
    mapCard.visible = false;

    gR.add(mapCard);
    mapVmScene = sc;
    mapGripR = gR;
    HM.attached = 1;
    return true;
  }

  var hmImg = new Image();
  var hmImgOk = 0;
  hmImg.onload = function () { hmImgOk = 1; try { redrawMapCanvas(true); } catch (_) {} };
  hmImg.src = 'assets/ui/glencraft-circular-world.webp';

  function redrawMapCanvas(force) {
    if (!mapCtx || !mapTex) return;
    var now = performance.now();
    var px = (typeof P !== 'undefined' && P) ? P.x : 0;
    var pz = (typeof P !== 'undefined' && P) ? P.z : 0;
    var yaw = (typeof P !== 'undefined' && P) ? (P.yaw || 0) : 0;
    if (!force && now - mapLastT < 220) return;
    if (!force && Math.hypot(px - mapLastX, pz - mapLastZ) < 2.5 && Math.abs(yaw - mapLastYaw) < 0.08) return;
    mapLastT = now; mapLastX = px; mapLastZ = pz; mapLastYaw = yaw;

    var ctx = mapCtx, Wc = mapCv.width || 256, Hc = mapCv.height || 256;
    var pad = 10, innerW = Wc - pad * 2, innerH = Hc - pad * 2;
    ctx.fillStyle = '#d8c59d';
    ctx.fillRect(0, 0, Wc, Hc);

    var dm = WIN.__discMap364;
    var u = 0.532, v = 0.529;
    if (dm && typeof dm.center === 'function') {
      var c0 = dm.center();
      var rad = typeof dm.radii === 'function' ? dm.radii() : null;
      var s0 = rad ? rad.edge / 3080 : (typeof dm.scale === 'function' ? dm.scale() : 1);
      var Rmap = 3110 * s0;
      u = (px - c0[0] + Rmap) / (2 * Rmap);
      v = (pz - c0[1] + Rmap) / (2 * Rmap);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, innerW, innerH);
    ctx.clip();

    if (hmImgOk && hmImg.naturalWidth > 0) {
      var iw = hmImg.naturalWidth, ih = hmImg.naturalHeight;
      /* Zoomed crisp window (34% of disc) centered on player so coastlines, islands & mountains read clearly in hand */
      var span = 0.34;
      var su = Math.max(0, Math.min(1 - span, u - span * 0.5));
      var sv = Math.max(0, Math.min(1 - span, v - span * 0.5));
      ctx.fillStyle = '#071422';
      ctx.fillRect(pad, pad, innerW, innerH);
      ctx.drawImage(hmImg, su * iw, sv * ih, span * iw, span * ih, pad, pad, innerW, innerH);

      /* Player marker at exact UV inside the zoomed window */
      var mx = pad + ((u - su) / span) * innerW;
      var my = pad + ((v - sv) / span) * innerH;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-yaw);
      ctx.fillStyle = '#ff2d2d';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 8);
      ctx.lineTo(0, 4);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#122940';
      ctx.fillRect(pad, pad, innerW, innerH);
    }
    ctx.restore();

    /* Crisp parchment border + N compass */
    ctx.strokeStyle = '#70512c';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad - 1, pad - 1, innerW + 2, innerH + 2);
    ctx.fillStyle = 'rgba(20, 14, 8, 0.72)';
    ctx.beginPath();
    ctx.arc(Wc * 0.5, pad + 13, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8cf71';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', Wc * 0.5, pad + 13.5);

    mapTex.needsUpdate = true;
    HM.draws++;
    U.mapDraws = HM.draws;
  }

  /* Direct hook called from glx-fp-viewmodel-333 every 1P frame for compact right-hand Map & forward-facing Axe */
  WIN.__glxVm383Hook = function (armR, id, kind, h, setPose) {
    try {
      if (!armR || !armR.gripSocket) return;
      var T = T3();
      if (!T) return;
      var gR = armR.gripSocket;
      if (!mapCard || mapCard.parent !== gR) {
        if (!mapCv) {
          mapCv = document.createElement('canvas');
          mapCv.width = 192; mapCv.height = 192;
          mapCtx = mapCv.getContext('2d');
          mapTex = new T.CanvasTexture(mapCv);
          mapTex.minFilter = T.LinearFilter;
          mapTex.magFilter = T.LinearFilter;
          mapCard = new T.Group();
          mapCard.name = 'glx_held_map_card_383';
          mapCard.frustumCulled = false;
          var backMat = new T.MeshLambertMaterial({ color: 0xcab386 });
          var woodMat = new T.MeshLambertMaterial({ color: 0x5c3c22 });
          var faceMat = new T.MeshBasicMaterial({ map: mapTex, toneMapped: false });
          if (backMat.userData) backMat.userData.__mcSkip = 1;
          if (woodMat.userData) woodMat.userData.__mcSkip = 1;
          if (faceMat.userData) faceMat.userData.__mcSkip = 1;
          var back = new T.Mesh(new T.BoxGeometry(0.195, 0.195, 0.006), backMat);
          back.frustumCulled = false; mapCard.add(back);
          var face = new T.Mesh(new T.PlaneGeometry(0.178, 0.178), faceMat);
          face.position.set(0, 0, 0.0038); face.frustumCulled = false; mapCard.add(face);
          var rodGeo = new T.CylinderGeometry(0.0065, 0.0065, 0.212, 8);
          rodGeo.rotateZ(Math.PI / 2);
          var rodTop = new T.Mesh(rodGeo, woodMat); rodTop.position.set(0, 0.099, 0); rodTop.frustumCulled = false;
          var rodBot = new T.Mesh(rodGeo, woodMat); rodBot.position.set(0, -0.099, 0); rodBot.frustumCulled = false;
          mapCard.add(rodTop); mapCard.add(rodBot);
          mapCard.position.set(-0.025, 0.105, 0.03);
          mapCard.rotation.set(-0.18, -0.45, -0.15);
          mapCard.visible = false;
        }
        gR.add(mapCard);
        mapGripR = gR;
        HM.attached = 1;
      }

      var isMap = (id === 410 || (typeof IT !== 'undefined' && IT && id === IT.MAP));
      var showMap = isMap && !(WIN.__map1357 && WIN.__map1357.open);
      mapCard.visible = showMap;
      if (showMap) {
        redrawMapCanvas(HM.draws === 0);
        if (h) h.visible = false;
        if (typeof setPose === 'function') setPose(armR, 'cup');
      } else if (kind === 'axe' && h && h.visible) {
        /* Turn held axe +90 deg around Y so the bearded cutting blade points straight forward (-Z) away from player */
        h.rotation.y = Math.PI / 2;
      }
    } catch (e) { ERR('vm383', e); }
  };

  /* ---- 6. Single Render Hook: Frame-Time Guard + rAF Chunk Tick + Horizon LOD + Held Map ---- */
  function installRenderHook() {
    if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
    if (renderer.render.__glxHorizon383) return;
    var orig = renderer.render.bind(renderer);
    var wrapped = function (sc, cam) {
      var isMain = (typeof scene !== 'undefined' && sc === scene);
      var isVm = (sc && sc.isScene && !isMain && sc.children && sc.children.some(function (c) { return c && c.name === 'glx_fp_viewmodel_333'; }));
      var mapHid = false;

      if (isMain && (typeof camera === 'undefined' || cam === camera)) {
        var now = performance.now();
        var isNewFrame = (lastFrameT === 0 || (now - lastFrameT) >= 8);
        if (isNewFrame) {
          if (lastFrameT > 0) {
            var dt = now - lastFrameT;
            if (dt > 0 && dt < 2000) {
              PG.lastMs = dt;
              PG.emaMs = PG.emaMs * 0.85 + dt * 0.15;
              U.lastMs = +dt.toFixed(1);
              U.emaMs = +PG.emaMs.toFixed(1);
              if (dt > U.maxFrameMs) U.maxFrameMs = +dt.toFixed(1);
              if (dt >= 33) U.slowFrames++;
            }
          }
          lastFrameT = now;

          /* Drive off-grid Firmament chunk streaming smoothly once per main frame inside rAF budget */
          try {
            if (WIN.__c324 && typeof WIN.__c324.tickNow === 'function') {
              WIN.__c324.tickNow();
              U.c324Ticks++;
            }
          } catch (e) { ERR('c324', e); }

          /* Time-sliced 360-degree Horizon LOD update (defer if __c324 already used frame budget or is urgently meshing ground) */
          try {
            var _c3 = WIN.__c324;
            if (!(_c3 && (_c3.hold || (_c3.tk || 0) >= 3))) updateHorizonLod();
          } catch (e) { ERR('lod', e); }
        }

        /* Hide legacy hand/map sheet when holding map in 1P */
        try {
          if (isMapSelected() && typeof camMode !== 'undefined' && camMode === 0) {
            if (typeof hand !== 'undefined' && hand) hand.visible = false;
            var rigL = WIN.__fpa && typeof WIN.__fpa.rig === 'function' ? WIN.__fpa.rig() : null;
            if (rigL) rigL.visible = false;
            var c112 = WIN.__c112;
            if (c112 && c112._sheet1274) c112._sheet1274.visible = false;
          }
        } catch (_) {}
      } else if (isVm) {
        try {
          if (ensureMapCard(sc)) {
            var show = isMapSelected() && !(WIN.__map1357 && WIN.__map1357.open);
            mapCard.visible = show;
            if (show) {
              redrawMapCanvas(HM.draws === 0);
              var h = (typeof held !== 'undefined') ? held : WIN.held;
              if (h && h.parent === mapGripR && h.visible) {
                mapPrevVis = h.visible;
                mapHiddenHeld = h;
                h.visible = false;
                mapHid = true;
              }
            }
          }
        } catch (e) { ERR('map', e); }
      }

      try {
        return orig.apply(this, arguments);
      } finally {
        if (mapHid && mapHiddenHeld) {
          mapHiddenHeld.visible = mapPrevVis;
          mapHiddenHeld = null;
        }
      }
    };
    wrapped.__glxHorizon383 = 1;
    renderer.render = wrapped;
  }

  hookSky();
  installRenderHook();
  setTimeout(hookSky, 1200);
  setTimeout(hookSky, 3500);
  setTimeout(installRenderHook, 1500);
})(typeof window !== 'undefined' ? window : globalThis);
