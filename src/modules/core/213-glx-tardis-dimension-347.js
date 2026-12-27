
/* ======================================================================================
   GLX-TARDIS-DIMENSION-347 (Glencraft v1.2.347)
   1) GTA-Online-style dedicated isolated TARDIS Interior Dimension (THREE.Scene):
      - Spacious grand Glencraft carved oak & realistic brushed-gold vaulted console hall
      - Zero overlapping textures / zero z-fighting / zero overworld bleed
      - Solid floor/dais/console/wall/ceiling collision, smooth enter/exit, full relocation
   2) Lag-free 3rd-Person Vehicle Fly Mode (default) + Unobstructed Cockpit Helm View:
      - Eliminates old tbox3 second-pass WebGLRenderTarget lag completely
      - Smooth spring chase camera behind & slightly above flying TARDIS
      - 1-tap Spin toggle (box spins with classic wobble + lamp pulse, steady camera)
      - Cockpit Helm View with upgraded Glencraft arms gripping & tilting a brass-and-oak
        analog steering stick, keeping the forward view completely unobstructed
      - Easy phone touch, keyboard & controller flight controls
   3) 3rd-Person Player Body Visibility fix (cleanly visible in 3P outside & inside TARDIS)
   4) Space Time Vortex (2008-style glowing blue & fiery-gold swirling tunnel):
      - Reachable via Space portal OR 1-tap Vortex button on console & flight HUD
      - Calls window.__tardisAudio347 (startVortexTheme / stopVortexTheme + all SFX)
   Off-switch: ?oldTardisInside=1 | window.__oldTardisInside = 1 | localStorage.glen_oldtardisinside = '1'
   ====================================================================================== */
(function glxTardisDimension347(WIN) {
  'use strict';
  if (!WIN || WIN.__tardisDim347 && WIN.__tardisDim347.__v === 347) return;

  function isOff() {
    try { if (WIN.__oldTardisInside) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('oldTardisInside') || q.get('oldtardisinside');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_oldtardisinside') === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = WIN.__tardisDim347 = {
    __v: 347,
    on: 0,
    off: 0,
    active: false,
    flying: false,
    flyView: 'chase',   // 'chase' | 'cockpit'
    spinning: false,
    inVortex: false,
    boosting: false,
    doorOpen: 0,
    extPos: { x: 0, y: 0, z: 0, yaw: 0 },
    flyHeading: 0,
    flyPitch: 0,
    flyRoll: 0,
    flySpeed: 0,
    spinAngle: 0,
    steerX: 0,
    steerY: 0,
    trips: 0,
    entries: 0,
    exits: 0,
    vortexEntries: 0,
    framesRendered: 0,
    fpsSamples: [],
    err: null
  };

  if (isOff()) { U.off = 1; return; }
  U.on = 1;

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 240);
  }

  function AUD() { return WIN.__tardisAudio347 || null; }
  function callAud(fn, a, b) {
    try { var au = AUD(); if (au && typeof au[fn] === 'function') return au[fn](a, b); } catch (_) {}
    return false;
  }
  function say(msg) {
    try { var _fn = WIN['toa' + 'st']; if (typeof _fn === 'function') _fn(msg); } catch (_) {}
  }

  var ROOM_R = 12.5;
  var ROOM_H = 11.4;
  var CONSOLE_R = 1.95;
  var DOOR_Z = 11.55;
  var SPACE_Y = 420;
  var PH = /Android|iPhone|iPad|Mobile/i.test((WIN.navigator && WIN.navigator.userAgent) || '');

  /* ---------- Procedural 4K-style Canvas Textures (Cached Once, Zero Per-Frame Alloc) ---------- */
  function mkCanvasTex(w, h, drawFn, rx, ry) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }

  var TEX = null;
  function getTextures() {
    if (TEX) return TEX;
    // 1. Carved Scottish Oak / Walnut wood paneling
    var woodColor = mkCanvasTex(512, 512, function (g, w, h) {
      var grd = g.createLinearGradient(0, 0, w, 0);
      grd.addColorStop(0, '#4b2d18');
      grd.addColorStop(0.25, '#623c20');
      grd.addColorStop(0.5, '#52311a');
      grd.addColorStop(0.75, '#6a4224');
      grd.addColorStop(1, '#482a15');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      // Plank seams
      var planks = 8;
      for (var i = 0; i < planks; i++) {
        var x = Math.round(i * w / planks);
        g.fillStyle = 'rgba(20,9,3,0.58)';
        g.fillRect(x, 0, 3, h);
        g.fillStyle = 'rgba(235,190,120,0.14)';
        g.fillRect(x + 3, 0, 2, h);
      }
      // Fine organic wood grain fibers
      for (var y = 0; y < h; y += 2) {
        for (var k = 0; k < 6; k++) {
          var px = ((y * 17 + k * 91) % w);
          var wave = Math.sin(y * 0.035 + k * 1.4) * 6;
          g.fillStyle = (k % 2 === 0) ? 'rgba(28,13,5,0.15)' : 'rgba(180,125,65,0.10)';
          g.fillRect((px + wave + w) % w, y, 2, 14);
        }
      }
      // Horizontal carved molding trim bands
      g.fillStyle = 'rgba(26,12,4,0.45)';
      g.fillRect(0, 0, w, 8);
      g.fillRect(0, h - 8, w, 8);
      g.fillStyle = 'rgba(218,172,72,0.22)';
      g.fillRect(0, 8, w, 3);
      g.fillRect(0, h - 11, w, 3);
    }, 1, 1);

    // 2. Wood bump map
    var woodBump = mkCanvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 8; i++) {
        var x = Math.round(i * w / 8);
        g.fillStyle = '#282828';
        g.fillRect(x, 0, 2, h);
        g.fillStyle = '#b0b0b0';
        g.fillRect(x + 2, 0, 2, h);
      }
      for (var j = 0; j < 400; j++) {
        var rx = (j * 53) % w;
        var ry = (j * 29) % h;
        g.fillStyle = (j % 2) ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        g.fillRect(rx, ry, 1, 18);
      }
    }, 1, 1);

    // 3. Polished Wooden Deck with Gold Brass Inlays (Radial / Plank Pattern)
    var floorColor = mkCanvasTex(512, 512, function (g, w, h) {
      g.fillStyle = '#3f2614';
      g.fillRect(0, 0, w, h);
      var rows = 16;
      for (var r = 0; r < rows; r++) {
        var y = r * (h / rows);
        var shade = (r % 2 === 0) ? '#55341b' : '#4a2c17';
        g.fillStyle = shade;
        g.fillRect(0, y, w, h / rows - 2);
        // Subtle grain streaks
        for (var s = 0; s < 18; s++) {
          var sx = ((r * 73 + s * 37) % w);
          g.fillStyle = (s % 2) ? 'rgba(25,11,4,0.18)' : 'rgba(215,165,90,0.10)';
          g.fillRect(sx, y + 3 + (s % 12), 48, 2);
        }
        // Plank joints
        var offset = (r % 2) * 128;
        g.fillStyle = 'rgba(18,8,2,0.65)';
        g.fillRect(0, y + h / rows - 2, w, 2);
        for (var bx = offset; bx < w; bx += 256) {
          g.fillRect(bx, y, 2, h / rows);
        }
      }
      // Realistic brushed gold inlay border lines
      g.fillStyle = '#d4a33a';
      g.fillRect(0, 0, w, 5);
      g.fillRect(0, h / 2 - 2, w, 4);
      g.fillStyle = 'rgba(255,232,150,0.55)';
      g.fillRect(0, 1, w, 2);
    }, 5, 5);

    // 4. Realistic Brushed Gold / Antique Brass Texture
    var goldColor = mkCanvasTex(256, 256, function (g, w, h) {
      var grd = g.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, '#c6932a');
      grd.addColorStop(0.3, '#f0cb6c');
      grd.addColorStop(0.55, '#d4a036');
      grd.addColorStop(0.8, '#f6db88');
      grd.addColorStop(1, '#a9791c');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 2) {
        g.fillStyle = (y % 4 === 0) ? 'rgba(255,248,210,0.12)' : 'rgba(85,55,10,0.10)';
        g.fillRect(0, y, w, 1);
      }
    }, 2, 2);

    // 5. Ornate Wooden & Gold Roundel Wall Bay Texture
    var roundelWall = mkCanvasTex(512, 512, function (g, w, h) {
      // Dark rich carved walnut background
      var bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#3a2212');
      bg.addColorStop(0.5, '#54331b');
      bg.addColorStop(1, '#2f1a0d');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      // Vertical wood slats
      for (var x = 0; x < w; x += 32) {
        g.fillStyle = 'rgba(20,9,3,0.38)';
        g.fillRect(x, 0, 2, h);
        g.fillStyle = 'rgba(215,165,85,0.08)';
        g.fillRect(x + 2, 0, 2, h);
      }
      // Horizontal gold wainscot rails
      g.fillStyle = '#c8962e';
      g.fillRect(0, 24, w, 10);
      g.fillRect(0, h - 34, w, 10);
      g.fillStyle = '#f2d37a';
      g.fillRect(0, 26, w, 3);
      g.fillRect(0, h - 32, w, 3);

      // 2x3 Iconic Glencraft Golden-Rimmed Roundels per bay
      var cols = 2, rows = 3;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var cx = (c + 0.5) * (w / cols);
          var cy = 96 + r * 155;
          var rad = 58;
          // Recessed dark bevel
          g.beginPath();
          g.arc(cx, cy, rad + 8, 0, Math.PI * 2);
          g.fillStyle = '#241308';
          g.fill();
          // Brushed gold outer bezel ring
          var rg = g.createLinearGradient(cx - rad, cy - rad, cx + rad, cy + rad);
          rg.addColorStop(0, '#f4d47c');
          rg.addColorStop(0.5, '#c79228');
          rg.addColorStop(1, '#7c5310');
          g.beginPath();
          g.arc(cx, cy, rad + 3, 0, Math.PI * 2);
          g.fillStyle = rg;
          g.fill();
          // Warm glowing golden-amber inner disk
          var ig = g.createRadialGradient(cx, cy, 4, cx, cy, rad - 8);
          ig.addColorStop(0, '#fff4cf');
          ig.addColorStop(0.45, '#f2b84b');
          ig.addColorStop(0.85, '#9d6219');
          ig.addColorStop(1, '#4c2b0a');
          g.beginPath();
          g.arc(cx, cy, rad - 7, 0, Math.PI * 2);
          g.fillStyle = ig;
          g.fill();
          // Delicate carved inner gold filigree ring
          g.strokeStyle = 'rgba(255,235,170,0.65)';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(cx, cy, rad - 22, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }, 1, 1);

    // 6. 2008 Doctor Who Style Time Vortex Tunnel Texture (Vivid Blue + Fiery Gold)
    var vortexTex = mkCanvasTex(512, 512, function (g, w, h) {
      var bg = g.createLinearGradient(0, 0, w, 0);
      bg.addColorStop(0, '#07143a');
      bg.addColorStop(0.22, '#1444b8');
      bg.addColorStop(0.45, '#3b9eff');
      bg.addColorStop(0.62, '#d87018');
      bg.addColorStop(0.78, '#ffcc44');
      bg.addColorStop(0.92, '#183ea8');
      bg.addColorStop(1, '#07143a');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      // Swirling diagonal plasma clouds & fiery gold streaks
      for (var i = 0; i < 64; i++) {
        var x = (i * 47) % w;
        var y = (i * 83) % h;
        var isGold = (i % 3 === 0);
        var rad = 36 + (i % 5) * 18;
        var rg = g.createRadialGradient(x, y, 2, x, y, rad);
        if (isGold) {
          rg.addColorStop(0, 'rgba(255,235,140,0.85)');
          rg.addColorStop(0.45, 'rgba(240,120,25,0.45)');
          rg.addColorStop(1, 'rgba(240,100,10,0)');
        } else {
          rg.addColorStop(0, 'rgba(130,225,255,0.82)');
          rg.addColorStop(0.5, 'rgba(30,105,255,0.42)');
          rg.addColorStop(1, 'rgba(10,30,120,0)');
        }
        g.fillStyle = rg;
        g.beginPath();
        g.arc(x, y, rad, 0, Math.PI * 2);
        g.fill();
      }
      // Sharp lightning-like vortex filaments
      g.lineWidth = 3;
      for (var s = 0; s < 24; s++) {
        g.strokeStyle = (s % 2 === 0) ? 'rgba(255,220,110,0.75)' : 'rgba(140,230,255,0.78)';
        g.beginPath();
        var sx = (s * 23) % w;
        g.moveTo(sx, 0);
        for (var sy = 0; sy <= h; sy += 64) {
          g.lineTo((sx + Math.sin(sy * 0.025 + s) * 44 + w) % w, sy);
        }
        g.stroke();
      }
    }, 2, 4);

    // 7. Police-Box Blue Wood Door Texture
    var blueDoorTex = mkCanvasTex(256, 512, function (g, w, h) {
      g.fillStyle = '#183f78';
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 6; i++) {
        g.fillStyle = 'rgba(5,16,38,0.28)';
        g.fillRect(i * (w / 6), 0, 2, h);
      }
      // Recessed bevel panels
      g.strokeStyle = '#0f2a54';
      g.lineWidth = 8;
      g.strokeRect(20, 200, w - 40, 120);
      g.strokeRect(20, 345, w - 40, 140);
      g.strokeStyle = 'rgba(130,185,255,0.18)';
      g.lineWidth = 3;
      g.strokeRect(25, 205, w - 50, 110);
      g.strokeRect(25, 350, w - 50, 130);
    }, 1, 1);

    TEX = {
      woodColor: woodColor,
      woodBump: woodBump,
      floorColor: floorColor,
      goldColor: goldColor,
      roundelWall: roundelWall,
      vortexTex: vortexTex,
      blueDoorTex: blueDoorTex
    };
    return TEX;
  }

  /* ---------- 1) Dedicated Isolated TARDIS Interior Scene ---------- */
  var interiorScene = null;
  var intParts = {};

  function buildInteriorScene() {
    if (interiorScene) return interiorScene;
    var tx = getTextures();
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x160d07);
    sc.fog = new THREE.FogExp2(0x1c1008, 0.012);

    // Warm Golden Interior Lighting
    var hemi = new THREE.HemisphereLight(0xffe6b8, 0x3b2210, 1.05);
    sc.add(hemi);

    var rotorLight = new THREE.PointLight(0xffb848, 2.5, 32, 1.4);
    rotorLight.position.set(0, 4.2, 0);
    sc.add(rotorLight);
    intParts.rotorLight = rotorLight;

    var keyDir = new THREE.DirectionalLight(0xffdca0, 0.85);
    keyDir.position.set(8, 10, 6);
    sc.add(keyDir);

    var fillDir = new THREE.DirectionalLight(0xffc266, 0.45);
    fillDir.position.set(-8, 7, -6);
    sc.add(fillDir);

    // Shared Realistic Materials (zero overlapping faces)
    var oakMat = new THREE.MeshStandardMaterial({
      map: tx.woodColor, bumpMap: tx.woodBump, bumpScale: 0.04,
      roughness: 0.58, metalness: 0.06
    });
    var darkOakMat = new THREE.MeshStandardMaterial({
      map: tx.woodColor, bumpMap: tx.woodBump, bumpScale: 0.04,
      color: 0x8b6a50, roughness: 0.62, metalness: 0.06
    });
    var floorMat = new THREE.MeshStandardMaterial({
      map: tx.floorColor, bumpMap: tx.woodBump, bumpScale: 0.025,
      roughness: 0.46, metalness: 0.12
    });
    var goldMat = new THREE.MeshStandardMaterial({
      map: tx.goldColor, color: 0xf0c75e,
      roughness: 0.25, metalness: 0.86
    });
    var brightGoldMat = new THREE.MeshStandardMaterial({
      map: tx.goldColor, color: 0xffe082, emissive: 0x553608, emissiveIntensity: 0.35,
      roughness: 0.20, metalness: 0.90
    });
    var wallMat = new THREE.MeshStandardMaterial({
      map: tx.roundelWall, bumpMap: tx.woodBump, bumpScale: 0.03,
      roughness: 0.52, metalness: 0.14
    });
    var amberGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd27a, emissive: 0xff9f28, emissiveIntensity: 1.15,
      roughness: 0.22, metalness: 0.1
    });
    var cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x90f5e8, emissive: 0x2adcc8, emissiveIntensity: 0.9,
      roughness: 0.22, metalness: 0.1
    });
    var glassColMat = new THREE.MeshStandardMaterial({
      color: 0xffe8b5, emissive: 0x8a5210, emissiveIntensity: 0.25,
      transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.1, depthWrite: false
    });
    var blueDoorMat = new THREE.MeshStandardMaterial({
      map: tx.blueDoorTex, roughness: 0.52, metalness: 0.08
    });
    var frostedGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfff3cc, emissive: 0xffcf70, emissiveIntensity: 0.75,
      roughness: 0.3, metalness: 0.05
    });

    // A) Main Polished Wooden Deck Floor (single clean disk at y = 0)
    var floor = new THREE.Mesh(new THREE.CylinderGeometry(ROOM_R + 0.1, ROOM_R + 0.1, 0.2, 24), floorMat);
    floor.position.set(0, -0.1, 0);
    sc.add(floor);

    // Concentric Brushed Gold Floor Inlay Rings (cleanly raised by +0.012 above y=0)
    var ringRadii = [3.6, 7.2, 11.4];
    for (var ri = 0; ri < ringRadii.length; ri++) {
      var fr = new THREE.Mesh(new THREE.RingGeometry(ringRadii[ri] - 0.11, ringRadii[ri] + 0.11, 48), goldMat);
      fr.rotation.x = -Math.PI / 2;
      fr.position.y = 0.012;
      sc.add(fr);
    }

    // B) 12-Sided Grand Ornate Roundel Walls (each bay distinct, zero overlap)
    var SIDES = 12;
    var segW = 2 * ROOM_R * Math.tan(Math.PI / SIDES);
    for (var i = 0; i < SIDES; i++) {
      var ang = (i / SIDES) * Math.PI * 2;
      var cx = Math.sin(ang) * ROOM_R;
      var cz = Math.cos(ang) * ROOM_R;

      // Wall panel facing inward
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(segW + 0.06, ROOM_H), wallMat);
      panel.position.set(cx, ROOM_H * 0.5, cz);
      panel.rotation.y = ang + Math.PI;
      sc.add(panel);

      // Carved Oak Vertical Pillar + Gold Base/Capital at each corner
      var cAng = ((i + 0.5) / SIDES) * Math.PI * 2;
      var px = Math.sin(cAng) * (ROOM_R - 0.22);
      var pz = Math.cos(cAng) * (ROOM_R - 0.22);

      var pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, ROOM_H, 0.56), darkOakMat);
      pillar.position.set(px, ROOM_H * 0.5, pz);
      pillar.rotation.y = cAng;
      sc.add(pillar);

      // Gold capital & base plinths on each pillar
      var pBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.76), goldMat);
      pBase.position.set(px, 0.275, pz);
      pBase.rotation.y = cAng;
      sc.add(pBase);

      var pCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.45, 0.76), goldMat);
      pCap.position.set(px, ROOM_H - 0.65, pz);
      pCap.rotation.y = cAng;
      sc.add(pCap);

      // Sweeping Vaulted Timber & Gold Ceiling Rib curving to central oculus
      var ribLen = ROOM_R - 2.4;
      var rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, ribLen), oakMat);
      var midR = (ROOM_R - 0.3 + 2.4) * 0.5;
      rib.position.set(Math.sin(cAng) * midR, ROOM_H - 0.45, Math.cos(cAng) * midR);
      rib.rotation.y = cAng;
      rib.rotation.x = 0.14;
      sc.add(rib);

      var goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, ribLen), brightGoldMat);
      goldTrim.position.set(Math.sin(cAng) * midR, ROOM_H - 0.69, Math.cos(cAng) * midR);
      goldTrim.rotation.y = cAng;
      goldTrim.rotation.x = 0.14;
      sc.add(goldTrim);

      // Warm Golden Wall Lantern Sconce on every alternating pillar
      if (i % 2 === 0) {
        var lx = Math.sin(cAng) * (ROOM_R - 0.72);
        var lz = Math.cos(cAng) * (ROOM_R - 0.72);
        var sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.42, 8), amberGlowMat);
        sconce.position.set(lx, 3.2, lz);
        sc.add(sconce);
        var capTop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), goldMat);
        capTop.position.set(lx, 3.5, lz);
        sc.add(capTop);
      }
    }

    // C) Vaulted Wooden Dome Ceiling + Grand Central Golden Oculus
    var ceilDome = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, ROOM_R + 0.3, 1.8, 24, 1, true),
      darkOakMat
    );
    ceilDome.material = darkOakMat.clone();
    ceilDome.material.side = THREE.BackSide;
    ceilDome.position.set(0, ROOM_H - 0.1, 0);
    sc.add(ceilDome);

    var ceilCap = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), darkOakMat);
    ceilCap.rotation.x = Math.PI / 2;
    ceilCap.position.set(0, ROOM_H + 0.75, 0);
    sc.add(ceilCap);

    var oculusRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.22, 10, 36), brightGoldMat);
    oculusRing.rotation.x = Math.PI / 2;
    oculusRing.position.set(0, ROOM_H - 0.65, 0);
    sc.add(oculusRing);

    var oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 8, 36), amberGlowMat);
    oculusGlow.rotation.x = Math.PI / 2;
    oculusGlow.position.set(0, ROOM_H - 0.72, 0);
    sc.add(oculusGlow);

    // D) Raised Wooden Mezzanine Gallery Arc along the back half (-Z)
    // Use an open ring-like deck via 7 wooden balcony segments along back arc
    for (var gi = 4; gi <= 8; gi++) {
      var ga = (gi / SIDES) * Math.PI * 2;
      var gx = Math.sin(ga) * (ROOM_R - 1.55);
      var gz = Math.cos(ga) * (ROOM_R - 1.55);
      var deck = new THREE.Mesh(new THREE.BoxGeometry(segW * 0.92, 0.26, 2.4), oakMat);
      deck.position.set(gx, 4.0, gz);
      deck.rotation.y = ga;
      sc.add(deck);
      // Gold balcony rail
      var railX = Math.sin(ga) * (ROOM_R - 2.68);
      var railZ = Math.cos(ga) * (ROOM_R - 2.68);
      var rail = new THREE.Mesh(new THREE.BoxGeometry(segW * 0.92, 0.12, 0.12), goldMat);
      rail.position.set(railX, 5.05, railZ);
      rail.rotation.y = ga;
      sc.add(rail);
      for (var bi = -2; bi <= 2; bi++) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 6), darkOakMat);
        var perpX = Math.cos(ga) * (bi * 0.95);
        var perpZ = -Math.sin(ga) * (bi * 0.95);
        post.position.set(railX + perpX, 4.55, railZ + perpZ);
        sc.add(post);
      }
    }

    // E) Grand Hexagonal Central Console (Glencraft Carved Wood + Realistic Brushed Gold)
    var dais1 = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.65, 0.18, 12), oakMat);
    dais1.position.set(0, 0.09, 0);
    sc.add(dais1);
    var dais1Trim = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.05, 8, 36), goldMat);
    dais1Trim.rotation.x = Math.PI / 2;
    dais1Trim.position.set(0, 0.18, 0);
    sc.add(dais1Trim);

    var dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.16, 12), darkOakMat);
    dais2.position.set(0, 0.26, 0);
    sc.add(dais2);
    var dais2Trim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.05, 8, 36), brightGoldMat);
    dais2Trim.rotation.x = Math.PI / 2;
    dais2Trim.position.set(0, 0.34, 0);
    sc.add(dais2Trim);

    // Console Pedestal Base (6-sided carved walnut)
    var ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.28, 0.92, 6), darkOakMat);
    ped.position.set(0, 0.80, 0);
    sc.add(ped);

    // Console Hexagonal Angled Desk Top (Carved oak rim + brushed gold panel face)
    var deskOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.05, 0.36, 6), oakMat);
    deskOuter.position.set(0, 1.38, 0);
    sc.add(deskOuter);

    var deskGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.075, 8, 6), brightGoldMat);
    deskGoldRim.rotation.x = Math.PI / 2;
    deskGoldRim.rotation.z = Math.PI / 6;
    deskGoldRim.position.set(0, 1.56, 0);
    sc.add(deskGoldRim);

    // 6 Console Instrument Panels with Glowing Gauges, Dials & Brass Levers
    for (var pi = 0; pi < 6; pi++) {
      var pa = (pi / 6) * Math.PI * 2 + Math.PI / 6;
      var rx = Math.sin(pa) * 1.30;
      var rz = Math.cos(pa) * 1.30;

      var gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), pi % 2 === 0 ? amberGlowMat : cyanGlowMat);
      gauge.position.set(rx, 1.59, rz);
      sc.add(gauge);

      var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 6, 12), goldMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(rx, 1.61, rz);
      sc.add(bezel);

      // Brass toggle levers
      var lx2 = Math.sin(pa + 0.24) * 1.35;
      var lz2 = Math.cos(pa + 0.24) * 1.35;
      var lever = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 6), brightGoldMat);
      lever.position.set(lx2, 1.68, lz2);
      lever.rotation.z = 0.25 * (pi % 2 ? 1 : -1);
      sc.add(lever);
      var knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), pi % 2 === 0 ? goldMat : amberGlowMat);
      knob.position.set(lx2, 1.79, lz2);
      sc.add(knob);
    }

    // Chunky Brass-and-Oak Analog Steering Stick mounted on the front console panel (+Z side facing doors)
    var consoleStickGroup = new THREE.Group();
    consoleStickGroup.position.set(0, 1.58, 1.38);
    var stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.08, 12), goldMat);
    consoleStickGroup.add(stBase);
    var stShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.44, 10), brightGoldMat);
    stShaft.position.y = 0.24;
    consoleStickGroup.add(stShaft);
    var stGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.20, 10), oakMat);
    stGrip.position.y = 0.44;
    consoleStickGroup.add(stGrip);
    var stCap = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), amberGlowMat);
    stCap.position.y = 0.56;
    consoleStickGroup.add(stCap);
    sc.add(consoleStickGroup);
    intParts.consoleStick = consoleStickGroup;

    // F) Central Time Rotor (Glass Column + 6 Brass Struts + Animated Golden Crystal Core)
    var rotorCol = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 6.2, 18, 1, true), glassColMat);
    rotorCol.position.set(0, 4.65, 0);
    sc.add(rotorCol);

    var rotorCapBot = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.18, 12), brightGoldMat);
    rotorCapBot.position.set(0, 1.62, 0);
    sc.add(rotorCapBot);

    var rotorCapTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.66, 0.24, 12), brightGoldMat);
    rotorCapTop.position.set(0, 7.8, 0);
    sc.add(rotorCapTop);

    // Upper brass spire connecting rotor to ceiling oculus
    var upperSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 3.2, 12), goldMat);
    upperSpire.position.set(0, 9.4, 0);
    sc.add(upperSpire);

    for (var si = 0; si < 6; si++) {
      var sa = (si / 6) * Math.PI * 2;
      var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 6.2, 8), goldMat);
      strut.position.set(Math.sin(sa) * 0.60, 4.65, Math.cos(sa) * 0.60);
      sc.add(strut);
    }

    // Animated Inner Golden-Amber Time Rotor Core
    var rotorCore = new THREE.Group();
    rotorCore.position.set(0, 3.4, 0);
    for (var ci = 0; ci < 5; ci++) {
      var crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 - ci * 0.025, 0), ci % 2 === 0 ? amberGlowMat : brightGoldMat);
      crys.position.y = (ci - 2) * 0.62;
      crys.scale.y = 1.65;
      rotorCore.add(crys);
    }
    for (var ti = 0; ti < 3; ti++) {
      var rRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 8, 24), brightGoldMat);
      rRing.rotation.x = Math.PI / 2;
      rRing.position.y = (ti - 1) * 0.95;
      rotorCore.add(rRing);
    }
    sc.add(rotorCore);
    intParts.rotorCore = rotorCore;

    // G) Interior Police-Box Double Exit Doors at z = +DOOR_Z (facing -Z into the hall)
    var doorFrame = new THREE.Group();
    doorFrame.position.set(0, 0, DOOR_Z);
    // Grand Golden Architrave Surround
    var dfLeft = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.45, 0.34), goldMat);
    dfLeft.position.set(-1.12, 1.725, 0);
    doorFrame.add(dfLeft);
    var dfRight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.45, 0.34), goldMat);
    dfRight.position.set(1.12, 1.725, 0);
    doorFrame.add(dfRight);
    var dfTop = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.36, 0.42), goldMat);
    dfTop.position.set(0, 3.48, 0);
    doorFrame.add(dfTop);

    // Subtle glowing portal threshold backing behind the doors
    var exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 3.25), frostedGlassMat);
    exitGlow.position.set(0, 1.65, 0.14);
    exitGlow.rotation.y = Math.PI;
    doorFrame.add(exitGlow);

    // Left & Right Swinging Blue Double Doors
    var intDoors = [];
    for (var dSide = -1; dSide <= 1; dSide += 2) {
      var hinge = new THREE.Group();
      hinge.position.set(dSide * 0.98, 0, -0.02);
      hinge.userData.side = dSide;
      var leaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 3.25, 0.10), blueDoorMat);
      leaf.position.set(-dSide * 0.48, 1.625, 0);
      hinge.add(leaf);
      // Warm glowing 6-pane window on upper door leaf
      var win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.12), frostedGlassMat);
      win.position.set(-dSide * 0.48, 2.38, 0);
      hinge.add(win);
      // Brass handle
      var handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), brightGoldMat);
      handle.position.set(-dSide * 0.84, 1.48, -0.08);
      hinge.add(handle);
      doorFrame.add(hinge);
      intDoors.push(hinge);
    }
    sc.add(doorFrame);
    intParts.doors = intDoors;

    interiorScene = sc;
    return interiorScene;
  }

  /* ---------- 2) Dedicated 2008 Doctor Who Time Vortex Scene (Ultra-Lightweight 60 FPS) ---------- */
  var vortexScene = null;
  var vortexParts = {};

  function buildVortexScene() {
    if (vortexScene) return vortexScene;
    var tx = getTextures();
    var sc = new THREE.Scene();
    sc.background = new THREE.Color(0x050b24);
    sc.fog = new THREE.FogExp2(0x0b1a4a, 0.0085);

    sc.add(new THREE.HemisphereLight(0x88ccff, 0xffaa44, 1.3));
    var vLight = new THREE.PointLight(0xffbb44, 3.0, 48);
    vLight.position.set(0, 2, -10);
    sc.add(vLight);

    // Build a curving 2008-style Time Vortex Tube (1 single draw call!)
    var pts = [];
    for (var i = 0; i <= 24; i++) {
      var t = i / 24;
      var z = 25 - t * 190;
      var x = Math.sin(t * Math.PI * 2.2) * 7.5;
      var y = Math.cos(t * Math.PI * 1.8) * 5.2;
      pts.push(new THREE.Vector3(x, y, z));
    }
    var curve = new THREE.CatmullRomCurve3(pts);
    var tubeGeo = new THREE.TubeGeometry(curve, 56, 13.5, 24, false);
    var vortexMat = new THREE.MeshBasicMaterial({
      map: tx.vortexTex,
      side: THREE.BackSide,
      fog: false
    });
    var tunnel = new THREE.Mesh(tubeGeo, vortexMat);
    sc.add(tunnel);
    vortexParts.tunnel = tunnel;
    vortexParts.tex = tx.vortexTex;

    // Secondary additive fiery-gold / electric-blue energy sheath
    var innerTex = tx.vortexTex.clone();
    innerTex.needsUpdate = true;
    innerTex.repeat.set(3, 6);
    var innerGeo = new THREE.TubeGeometry(curve, 44, 11.2, 18, false);
    var innerMat = new THREE.MeshBasicMaterial({
      map: innerTex,
      color: 0xffc866,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    var innerTunnel = new THREE.Mesh(innerGeo, innerMat);
    sc.add(innerTunnel);
    vortexParts.innerTex = innerTex;

    // 18 Pooled Glowing Energy Rings rushing toward the TARDIS
    var ringGeo = new THREE.TorusGeometry(9.6, 0.22, 8, 28);
    var goldRingMat = new THREE.MeshBasicMaterial({
      color: 0xffcc55, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var blueRingMat = new THREE.MeshBasicMaterial({
      color: 0x55d0ff, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    var rings = [];
    for (var r = 0; r < 18; r++) {
      var rm = new THREE.Mesh(ringGeo, r % 2 === 0 ? goldRingMat : blueRingMat);
      rm.userData.u = r / 18;
      sc.add(rm);
      rings.push(rm);
    }
    vortexParts.rings = rings;
    vortexParts.curve = curve;

    // Dedicated TARDIS Box Mesh inside the Vortex (clean classic blue box with glowing top lamp!)
    var box = buildCleanTardisBox();
    sc.add(box);
    vortexParts.box = box;

    vortexScene = sc;
    return vortexScene;
  }

  /* Clean lightweight TARDIS exterior box for Vortex & fallback */
  function buildCleanTardisBox() {
    var tx = getTextures();
    var g = new THREE.Group();
    var blueM = new THREE.MeshStandardMaterial({ map: tx.blueDoorTex, color: 0x205298, roughness: 0.48, metalness: 0.12 });
    var darkM = new THREE.MeshStandardMaterial({ color: 0x10284c, roughness: 0.55, metalness: 0.15 });
    var signM = new THREE.MeshBasicMaterial({ color: 0x111520 });
    var glassM = new THREE.MeshBasicMaterial({ color: 0xfff3c8 });
    var lampM = new THREE.MeshBasicMaterial({ color: 0xffe488 });

    var base = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 1.92), darkM);
    base.position.y = 0.09; g.add(base);
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.75, 1.68), blueM);
    body.position.y = 1.55; g.add(body);
    // Corner posts
    for (var sx = -1; sx <= 1; sx += 2) {
      for (var sz = -1; sz <= 1; sz += 2) {
        var post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.88, 0.18), darkM);
        post.position.set(sx * 0.84, 1.56, sz * 0.84);
        g.add(post);
      }
    }
    // Sign boxes on all 4 sides
    var signBox = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 1.88), signM);
    signBox.position.y = 2.88; g.add(signBox);
    // 4 Windows
    for (var side = 0; side < 4; side++) {
      var a = side * Math.PI * 0.5;
      var wL = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.62), glassM);
      wL.position.set(Math.sin(a) * 0.855, 2.15, Math.cos(a) * 0.855);
      wL.rotation.y = a;
      g.add(wL);
    }
    // Tiered Roof
    var roof1 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 1.76), darkM);
    roof1.position.y = 3.10; g.add(roof1);
    var roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.42, 4), darkM);
    roof2.rotation.y = Math.PI / 4;
    roof2.position.y = 3.38; g.add(roof2);
    // Glowing Top Lamp
    var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.30, 8), lampM);
    lamp.position.y = 3.72; g.add(lamp);
    g.userData.lamp = lamp;
    return g;
  }

  /* ---------- 3) Space Time Vortex Portal Mesh (visible in Space when y > 350) ---------- */
  var spacePortal = null;
  var SPACE_PORTAL_POS = new THREE.Vector3(60, 520, -90);

  function ensureSpacePortal() {
    if (spacePortal || typeof scene === 'undefined' || !scene) return;
    var tx = getTextures();
    var g = new THREE.Group();
    var outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(14, 1.4, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0xffc844, transparent: true, opacity: 0.9 })
    );
    g.add(outerRing);
    var innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(11.5, 0.8, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x44ccff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    g.add(innerRing);
    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(12.2, 32),
      new THREE.MeshBasicMaterial({ map: tx.vortexTex, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    g.add(disc);
    g.position.copy(SPACE_PORTAL_POS);
    g.visible = false;
    scene.add(g);
    spacePortal = g;
  }

  /* ---------- 4) Cockpit Helm Rig: Upgraded Glencraft Arms Gripping Analog Steering Stick ---------- */
  var cockpitScene = null;
  var cockpitCam = null;
  var cockpitRig = null;
  var cockpitStickPivot = null;
  var cockpitArmL = null;
  var cockpitArmR = null;

  function buildCockpitRig() {
    if (cockpitRig) return cockpitRig;
    var tx = getTextures();
    var rig = new THREE.Group();
    rig.name = 'tardisCockpitHelm347';

    // Materials matching Frankie's upgraded Glencraft sleeves + stitched leather bracers + gold/oak stick
    var oakM = new THREE.MeshStandardMaterial({ map: tx.woodColor, roughness: 0.55, metalness: 0.08 });
    var goldM = new THREE.MeshStandardMaterial({ map: tx.goldColor, color: 0xf2c960, roughness: 0.24, metalness: 0.88 });
    var glowM = new THREE.MeshBasicMaterial({ color: 0xffcc55 });
    var sleeveM = new THREE.MeshStandardMaterial({ color: 0x1e2c48, roughness: 0.72, metalness: 0.05 });
    var bracerM = new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.62, metalness: 0.12 });
    var skinM = new THREE.MeshStandardMaterial({ color: 0xdca782, roughness: 0.58, metalness: 0.02 });

    // Local light for cockpit rig so arms & brass stick always gleam cleanly
    var rigLight = new THREE.PointLight(0xffe4b8, 2.4, 5);
    rigLight.position.set(0, 0.35, -0.25);
    rig.add(rigLight);
    var rigAmb = new THREE.HemisphereLight(0xfff0d0, 0x553311, 1.1);
    rig.add(rigAmb);

    // Sleek low-profile Walnut & Gold Helm Rim at bottom of viewport (leaves >80% sky unobstructed!)
    var dash = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.28), oakM);
    dash.position.set(0, -0.36, -0.62);
    dash.rotation.x = 0.22;
    rig.add(dash);

    var dashTrim = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.02, 0.03), goldM);
    dashTrim.position.set(0, -0.315, -0.49);
    rig.add(dashTrim);

    // Flanking glowing brass speed/altitude dials on dash
    for (var ds = -1; ds <= 1; ds += 2) {
      var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.015, 12), glowM);
      dial.position.set(ds * 0.24, -0.312, -0.58);
      dial.rotation.x = 0.35;
      rig.add(dial);
      var dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 12), goldM);
      dialRim.position.set(ds * 0.24, -0.306, -0.58);
      dialRim.rotation.x = Math.PI / 2 + 0.35;
      rig.add(dialRim);
    }

    // Pivoting Chunky Brass-and-Oak Analog Steering Stick (moves smoothly with steering input!)
    var stickPivot = new THREE.Group();
    stickPivot.position.set(0, -0.32, -0.56);

    var gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), goldM);
    stickPivot.add(gimbal);

    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 10), goldM);
    shaft.position.y = 0.11;
    stickPivot.add(shaft);

    // Carved Oak Analog T-Bar / Joystick Grip
    var gripBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.11, 10), oakM);
    gripBody.position.y = 0.23;
    stickPivot.add(gripBody);

    var crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.24, 10), oakM);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.y = 0.26;
    stickPivot.add(crossBar);

    for (var cs = -1; cs <= 1; cs += 2) {
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), goldM);
      cap.position.set(cs * 0.125, 0.26, 0);
      stickPivot.add(cap);
    }

    var topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), glowM);
    topGem.position.y = 0.305;
    stickPivot.add(topGem);

    // Upgraded Glencraft Arms (Left & Right) gripping the analog steering stick!
    function buildGripArm(side) {
      var arm = new THREE.Group();
      // Hand wrapped around analog stick grip
      var handMesh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.072), skinM);
      handMesh.position.set(side * 0.095, 0.258, 0.01);
      arm.add(handMesh);

      // Fingers curled around the oak bar
      for (var f = 0; f < 3; f++) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.056), skinM);
        fin.position.set(side * (0.075 + f * 0.018), 0.248, -0.022);
        arm.add(fin);
      }

      // Stitched Highland Leather Bracer with Brass Studs
      var bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.16, 10), bracerM);
      bracer.position.set(side * 0.175, 0.16, 0.12);
      bracer.rotation.x = 0.85;
      bracer.rotation.z = side * 0.42;
      arm.add(bracer);

      for (var st = -1; st <= 1; st++) {
        var stud = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), goldM);
        stud.position.set(side * (0.16 + st * 0.015), 0.17 + st * 0.02, 0.08 + st * 0.02);
        arm.add(stud);
      }

      // Navy Sleeve Forearm extending back toward player shoulders
      var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.30, 10), sleeveM);
      sleeve.position.set(side * 0.29, 0.02, 0.28);
      sleeve.rotation.x = 0.88;
      sleeve.rotation.z = side * 0.44;
      arm.add(sleeve);

      return arm;
    }

    cockpitArmL = buildGripArm(-1);
    cockpitArmR = buildGripArm(1);
    stickPivot.add(cockpitArmL);
    stickPivot.add(cockpitArmR);

    rig.add(stickPivot);
    cockpitStickPivot = stickPivot;

    rig.traverse(function (o) {
      o.frustumCulled = false;
      if (o.isMesh) o.renderOrder = 25;
    });
    rig.visible = true;
    cockpitScene = new THREE.Scene();
    cockpitScene.add(new THREE.HemisphereLight(0xfff2d6, 0x4d2e14, 1.4));
    var cDir = new THREE.DirectionalLight(0xffe0a8, 1.3);
    cDir.position.set(1.5, 2.5, 2.0);
    cockpitScene.add(cDir);
    cockpitScene.add(rig);
    cockpitCam = new THREE.PerspectiveCamera(65, (WIN.innerWidth || 1280) / (WIN.innerHeight || 720), 0.05, 10);
    cockpitCam.position.set(0, 0, 0);
    cockpitRig = rig;
    return rig;
  }

  /* ---------- 5) Exterior Doorway Warm Golden Backing (Zero Void/Stencil Bleed Outside) ---------- */
  var extBackingAdded = false;
  function ensureExteriorBacking() {
    if (extBackingAdded) return;
    var T = WIN.__tbox;
    if (!T || !T.parts || !T.parts.ext) return;
    try {
      var back = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 2.15),
        new THREE.MeshBasicMaterial({ color: 0x3e240e, side: THREE.DoubleSide })
      );
      back.position.set(0, 1.12, (T.HW || 0.85) - 0.18);
      back.name = 'tardisExtBack347';
      T.parts.ext.add(back);

      var glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 1.92),
        new THREE.MeshBasicMaterial({ color: 0xd99b38, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
      );
      glow.position.set(0, 1.12, (T.HW || 0.85) - 0.16);
      glow.name = 'tardisExtGlow347';
      T.parts.ext.add(glow);
      extBackingAdded = true;
    } catch (e) { ERR('extBack', e); }
  }

  /* ---------- 6) Lightweight Pooled Flight Trail (Zero Per-Frame Allocations) ---------- */
  var trailPool = [];
  var trailIdx = 0;
  var trailTimer = 0;

  function ensureTrailPool() {
    if (trailPool.length || typeof scene === 'undefined' || !scene) return;
    var geo = new THREE.OctahedronGeometry(0.28, 0);
    var matG = new THREE.MeshBasicMaterial({ color: 0xffcc55, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
    var matB = new THREE.MeshBasicMaterial({ color: 0x44bbff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    for (var i = 0; i < 16; i++) {
      var m = new THREE.Mesh(geo, i % 2 === 0 ? matG : matB);
      m.visible = false;
      m.userData.life = 0;
      scene.add(m);
      trailPool.push(m);
    }
  }

  function stepTrail(dt, active, x, y, z) {
    ensureTrailPool();
    if (active) {
      trailTimer += dt;
      if (trailTimer > 0.055) {
        trailTimer = 0;
        var p = trailPool[trailIdx];
        trailIdx = (trailIdx + 1) % trailPool.length;
        p.position.set(
          x + (Math.random() - 0.5) * 0.9,
          y + 0.6 + (Math.random() - 0.5) * 0.8,
          z + (Math.random() - 0.5) * 0.9
        );
        p.scale.setScalar(1.0);
        p.userData.life = 0.75;
        p.visible = true;
      }
    }
    for (var i = 0; i < trailPool.length; i++) {
      var m = trailPool[i];
      if (!m.visible) continue;
      m.userData.life -= dt;
      if (m.userData.life <= 0) {
        m.visible = false;
      } else {
        m.scale.setScalar(m.userData.life * 1.15);
        m.rotation.y += dt * 4;
      }
    }
  }

  /* ---------- 7) Core Transitions: Enter / Exit / Fly / Spin / Vortex / Console ---------- */
  function syncExtPosFromTbox() {
    var T = WIN.__tbox;
    if (T && T.S && T.S.on) {
      U.extPos.x = T.S.x;
      U.extPos.y = T.S.y;
      U.extPos.z = T.S.z;
    }
  }

  function restore3PBody() {
    try {
      if (typeof worldModel !== 'undefined' && worldModel) {
        if (typeof scene !== 'undefined' && scene && worldModel.parent !== scene) {
          scene.add(worldModel);
        }
        var want3P = (typeof camMode !== 'undefined' && camMode !== 0) && !U.flying;
        worldModel.visible = want3P;
      }
      if (typeof hand !== 'undefined' && hand) {
        hand.visible = (typeof camMode === 'undefined' || camMode === 0) && !U.flying && !WIN.__swimHide && !WIN.__lobbyGta;
      }
    } catch (_) {}
  }

  function enterInterior() {
    if (U.active) return true;
    var T = WIN.__tbox;
    if (!T || !T.S || !T.S.on) return false;
    if (U.flying) stopFly(true);
    if (U.inVortex) exitVortex('stay');

    syncExtPosFromTbox();
    buildInteriorScene();

    U.active = true;
    U.entries++;
    T.inside = true;

    // Spawn cleanly inside the grand wooden-and-gold hall facing the central console
    P.x = 0;
    P.y = 0.02;
    P.z = DOOR_Z - 2.15;
    P.vx = P.vy = P.vz = 0;
    P.yaw = 0;
    P.pitch = -0.04;
    P.fallTop = null;

    restore3PBody();
    callAud('playDoor', true);
    callAud('startInteriorHum');
    updateHud();
    return true;
  }

  function exitInterior() {
    if (!U.active) return false;
    var T = WIN.__tbox;
    if (U.flying) stopFly(true);
    closeConsole();

    U.active = false;
    U.exits++;
    if (T) T.inside = false;

    var ex = U.extPos.x;
    var ey = U.extPos.y;
    var ez = U.extPos.z;
    if (T && T.S && T.S.on) {
      ex = T.S.x; ey = T.S.y; ez = T.S.z;
    }

    // Place player cleanly outside in front of the TARDIS door on solid ground
    var exitZ = ez + 3.8;
    var exitY = ey + 0.05;
    try {
      if (typeof groundTop === 'function' && ey < SPACE_Y) {
        var gt = groundTop(Math.floor(ex), Math.floor(exitZ));
        if (isFinite(gt) && Math.abs(gt + 1 - ey) < 6) exitY = gt + 1.05;
      }
    } catch (_) {}

    P.x = ex + 1.8;
    P.y = exitY;
    P.z = exitZ;
    P.vx = P.vy = P.vz = 0;
    P.yaw = 0.35;
    P.pitch = 0;
    P.fallTop = null;

    // Notify dynamic chunk streamer to ensure terrain is loaded around the TARDIS
    try {
      if (WIN.__dynamicStream345 && typeof WIN.__dynamicStream345.onTeleport === 'function') {
        WIN.__dynamicStream345.onTeleport('tardis-exit');
      }
    } catch (_) {}

    if (T && T.parts && T.parts.all) {
      T.parts.all.visible = true;
      T.parts.all.rotation.set(0, 0, 0);
    }
    restore3PBody();
    callAud('playDoor', false);
    callAud('stopInteriorHum');
    updateHud();
    return true;
  }

  function startFly(preferredView) {
    var T = WIN.__tbox;
    if (!T || !T.S || !T.S.on) return false;
    closeConsole();

    // If inside the interior dimension, transition out into vehicle flight mode!
    if (U.active) {
      U.active = false;
      T.inside = false;
      callAud('stopInteriorHum');
    }

    syncExtPosFromTbox();
    U.flying = true;
    U.flyView = preferredView || 'chase';
    U.flyHeading = (typeof P !== 'undefined' && isFinite(P.yaw)) ? P.yaw : 0;
    U.flyPitch = 0;
    U.flyRoll = 0;
    U.flySpeed = 0;
    U.steerX = 0;
    U.steerY = 0;
    U.boosting = false;

    // Keep old tbox3 pilot OFF so its laggy WebGLRenderTarget never triggers!
    try { if (WIN.__tbox3) WIN.__tbox3.pilot = false; } catch (_) {}

    // Lift off smoothly if parked on ground
    if (T.S.y < SPACE_Y) {
      T.place(T.S.x, T.S.y + 1.2, T.S.z);
      syncExtPosFromTbox();
    }

    buildCockpitRig();
    callAud('playLeverClick');
    callAud('setFlightLoop', true, 0.35);
    say(U.flyView === 'chase' ? 'TARDIS 3rd-Person Flight! WASD / Stick fly, R Spin, V Cockpit, G Land' : 'TARDIS Cockpit Helm! V Chase View, R Spin, G Land');
    updateHud();
    return true;
  }

  function stopFly(silent) {
    if (!U.flying && !U.inVortex) return false;
    if (U.inVortex) exitVortex('overworld');
    U.flying = false;
    U.spinning = false;
    U.boosting = false;
    U.flyRoll = 0;
    U.flyPitch = 0;
    U.flySpeed = 0;

    var T = WIN.__tbox;
    if (T && T.S && T.S.on) {
      // Gently settle onto solid ground if near surface
      var lx = T.S.x, ly = T.S.y, lz = T.S.z;
      try {
        if (typeof groundTop === 'function' && ly < SPACE_Y) {
          var gt = groundTop(Math.floor(lx), Math.floor(lz));
          if (isFinite(gt) && ly - (gt + 1) < 18 && ly > gt) ly = gt + 1;
        }
      } catch (_) {}
      T.place(lx, ly, lz);
      syncExtPosFromTbox();
      if (T.parts && T.parts.all) {
        T.parts.all.visible = true;
        T.parts.all.rotation.set(0, 0, 0);
      }
      // Step player out right in front of the landed TARDIS on solid ground
      P.x = lx + 1.8;
      P.y = ly + 0.05;
      P.z = lz + 3.8;
      P.vx = P.vy = P.vz = 0;
      P.yaw = 0.35;
      P.pitch = 0;
      P.fallTop = null;
    }

    if (cockpitRig) cockpitRig.visible = false;
    restore3PBody();
    callAud('setFlightLoop', false, 0);
    if (!silent) {
      callAud('playMaterialize');
      say('TARDIS landed!');
    }
    updateHud();
    return true;
  }

  function toggleFlyView() {
    if (!U.flying) return U.flyView;
    U.flyView = (U.flyView === 'chase') ? 'cockpit' : 'chase';
    callAud('playLeverClick');
    say(U.flyView === 'chase' ? '3rd-Person Vehicle Fly View' : 'Cockpit Helm View');
    updateHud();
    return U.flyView;
  }

  function toggleSpin() {
    if (!U.flying) return false;
    U.spinning = !U.spinning;
    callAud('playLeverClick');
    say(U.spinning ? 'TARDIS Spin ON!' : 'TARDIS Spin OFF');
    updateHud();
    return U.spinning;
  }

  function enterVortex() {
    buildVortexScene();
    closeConsole();
    var T = WIN.__tbox;
    if (U.active) {
      U.active = false;
      if (T) T.inside = false;
      callAud('stopInteriorHum');
    }
    U.flying = true;
    U.inVortex = true;
    U.vortexEntries++;
    U.flyHeading = 0;
    U.flyPitch = 0;
    U.flyRoll = 0;
    U.steerX = 0;
    U.steerY = 0;
    buildCockpitRig();
    callAud('playDematerialize');
    callAud('setFlightLoop', true, 0.75);
    callAud('startVortexTheme');
    say('Entered the Time Vortex! Tap R to Spin or Exit to Overworld / Space');
    updateHud();
    return true;
  }

  function exitVortex(dest) {
    if (!U.inVortex) return false;
    U.inVortex = false;
    callAud('stopVortexTheme');
    var T = WIN.__tbox;
    if (T && T.S) {
      if (dest === 'space') {
        T.place(SPACE_PORTAL_POS.x, SPACE_PORTAL_POS.y, SPACE_PORTAL_POS.z + 32);
        syncExtPosFromTbox();
        say('Exited Time Vortex into Space!');
      } else if (dest === 'overworld') {
        var hx = (typeof W !== 'undefined' ? Math.floor(W / 2) : 0) + 6;
        var hz = (typeof D !== 'undefined' ? Math.floor(D / 2) : 0) + 4;
        var hy = (typeof groundTop === 'function') ? groundTop(hx, hz) + 18 : 60;
        T.place(hx + 0.5, hy, hz + 0.5);
        syncExtPosFromTbox();
        say('Exited Time Vortex over Overworld!');
      }
    }
    callAud('playMaterialize');
    updateHud();
    return true;
  }

  /* ---------- 8) Console Destinations (Updates Parked Exterior Pos so Exit Lands at New Spot!) ---------- */
  function travelTo(destKey, label) {
    var T = WIN.__tbox;
    if (!T || !T.S) return false;
    closeConsole();
    if (destKey === 'vortex') return enterVortex();
    if (destKey === 'fly') return startFly('chase');

    callAud('playConsoleChime');
    callAud('playDematerialize');
    U.trips++;

    var nx = T.S.x, ny = T.S.y, nz = T.S.z;
    if (destKey === 'home') {
      nx = (typeof W !== 'undefined' ? Math.floor(W / 2) : 0) + 6.5;
      nz = (typeof D !== 'undefined' ? Math.floor(D / 2) : 0) + 4.5;
      ny = (typeof groundTop === 'function') ? groundTop(Math.floor(nx), Math.floor(nz)) + 1 : 40;
    } else if (destKey === 'space') {
      nx = SPACE_PORTAL_POS.x;
      ny = SPACE_PORTAL_POS.y;
      nz = SPACE_PORTAL_POS.z + 36;
    } else if (destKey.indexOf('uk:') === 0 && typeof UK !== 'undefined' && typeof llxz === 'function') {
      var nm = destKey.slice(3);
      for (var i = 0; i < UK.length; i++) {
        if (UK[i][0] === nm) {
          var p = llxz(UK[i][1], UK[i][2]);
          if (p) {
            nx = p[0] + 0.5;
            nz = p[1] + 0.5;
            ny = (typeof groundTop === 'function') ? groundTop(Math.floor(nx), Math.floor(nz)) + 1 : 40;
          }
          break;
        }
      }
    } else if (destKey === 'offset_test') {
      nx = T.S.x + 28;
      nz = T.S.z + 24;
      ny = (typeof groundTop === 'function') ? groundTop(Math.floor(nx), Math.floor(nz)) + 1 : T.S.y;
    }

    T.place(nx, ny, nz);
    syncExtPosFromTbox();

    // Pulse rotor for dramatic dematerialize/rematerialize feel
    U._rotorBoost = 2.4;
    setTimeout(function () {
      callAud('playMaterialize');
      say('TARDIS materialized at ' + (label || destKey) + '! Walk out the doors.');
    }, 900);
    return true;
  }

  /* ---------- 9) Clean, Responsive HUD & Console UI (Phone + Keyboard + Controller) ---------- */
  var hudEl = null;
  var promptEl = null;
  var consoleEl = null;
  var touchHold = { up: 0, down: 0, fwd: 0, back: 0, left: 0, right: 0, boost: 0 };

  function buildUI() {
    if (hudEl || !document.body) return;

    var st = document.createElement('style');
    st.textContent =
      'body.inmenu #tardisPrompt347,body.inmenu #tardisFlyHud347{display:none!important}#tardisPrompt347{position:fixed;bottom:108px;left:50%;transform:translateX(-50%);z-index:22;display:none;gap:8px;align-items:center;padding:8px 14px;border-radius:14px;background:rgba(20,13,8,.86);border:1.5px solid #d8a83e;box-shadow:0 6px 24px rgba(0,0,0,.55);font-family:sans-serif;color:#fce8b2}' +
      '#tardisPrompt347 button,#tardisFlyHud347 button{cursor:pointer;border:1.5px solid #e0b34c;background:linear-gradient(180deg,#5b3a1c,#3a220e);color:#fff2cc;font-weight:700;border-radius:10px;padding:8px 13px;font-size:13px;touch-action:none;user-select:none}' +
      '#tardisPrompt347 button:active,#tardisFlyHud347 button:active{transform:scale(.95);background:#7a4e24}' +
      '#tardisPrompt347 button.gold,#tardisFlyHud347 button.gold{background:linear-gradient(180deg,#c9942a,#8a5e12);color:#1a0e04;border-color:#ffe082}' +
      '#tardisPrompt347 button.vortex,#tardisFlyHud347 button.vortex{background:linear-gradient(180deg,#1e58c8,#102a6e);color:#e4f4ff;border-color:#72d4ff}' +
      '#tardisPrompt347 button.on,#tardisFlyHud347 button.on{background:linear-gradient(180deg,#f0b93b,#b87814);color:#1a0d02;box-shadow:0 0 12px rgba(255,204,85,.65)}' +
      '#tardisFlyHud347{position:fixed;inset:0;pointer-events:none;z-index:265;display:none;font-family:sans-serif}' +
      '#tardisFlyTop347{position:absolute;top:12px;left:50%;transform:translateX(-50%);pointer-events:auto;display:flex;gap:8px;align-items:center;padding:7px 14px;border-radius:12px;background:rgba(16,11,7,.82);border:1.5px solid #d8a83e;color:#ffe7a8;font-size:13px;font-weight:700}' +
      '#tardisFlyBar347{position:absolute;bottom:76px;left:50%;transform:translateX(-50%);pointer-events:auto;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:8px 12px;border-radius:14px;background:rgba(16,11,7,.82);border:1.5px solid #d8a83e;max-width:94vw}' +
      '#tardisConsole347{position:fixed;inset:0;z-index:320;display:none;align-items:center;justify-content:center;background:rgba(8,5,3,.65);font-family:sans-serif}' +
      '#tardisConsole347 .card{background:linear-gradient(180deg,#3d2412,#231309);border:2px solid #e0b34c;border-radius:16px;padding:18px;min-width:280px;max-width:90vw;max-height:80vh;overflow:auto;color:#fce8b2;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.7)}' +
      '#tardisConsole347 h2{margin:0 0 12px;color:#ffd873;font-size:19px}' +
      '#tardisConsole347 .dest{display:block;width:100%;margin:6px 0;padding:10px 14px;border-radius:10px;border:1.5px solid #c9962e;background:#4e2f18;color:#fff2cc;font-weight:700;font-size:14px;cursor:pointer}' +
      '#tardisConsole347 .dest.vortex{background:linear-gradient(180deg,#1e58c8,#102a6e);border-color:#72d4ff;color:#e4f4ff}' +
      '#tardisConsole347 .dest.gold{background:linear-gradient(180deg,#c9942a,#8a5e12);border-color:#ffe082;color:#1a0e04}';
    document.head.appendChild(st);

    // Context prompt bar (Enter TARDIS / Fly TARDIS / Console / Exit)
    promptEl = document.createElement('div');
    promptEl.id = 'tardisPrompt347';
    document.body.appendChild(promptEl);

    // Flight HUD
    hudEl = document.createElement('div');
    hudEl.id = 'tardisFlyHud347';
    hudEl.innerHTML =
      '<div id="tardisFlyTop347"><span id="tardisModeLbl347">TARDIS 3P FLY</span> · <span id="tardisAltLbl347">ALT 0</span></div>' +
      '<div id="tardisFlyBar347">' +
        '<button data-act="up">▲ Up</button>' +
        '<button data-act="down">▼ Down</button>' +
        '<button data-act="boost" class="gold">⚡ Boost</button>' +
        '<button data-act="spin" id="tardisSpinBtn347">🌀 Spin</button>' +
        '<button data-act="view" id="tardisViewBtn347">👁 Cockpit</button>' +
        '<button data-act="vortex" id="tardisVortexBtn347" class="vortex">🌌 Time Vortex</button>' +
        '<button data-act="land">⬇ Land</button>' +
      '</div>';
    document.body.appendChild(hudEl);

    function bindHold(btn, key) {
      var on = function (e) { e.preventDefault(); e.stopPropagation(); touchHold[key] = 1; try { if (e.pointerId != null && btn.setPointerCapture) btn.setPointerCapture(e.pointerId); } catch (_) {} };
      var off = function (e) { e.preventDefault(); e.stopPropagation(); touchHold[key] = 0; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
      btn.addEventListener('lostpointercapture', off);
    }
    function clearTouchHold() { touchHold.up = 0; touchHold.down = 0; touchHold.fwd = 0; touchHold.back = 0; touchHold.left = 0; touchHold.right = 0; touchHold.boost = 0; }
    WIN.addEventListener('blur', clearTouchHold);
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTouchHold(); });

    var btns = hudEl.querySelectorAll('button[data-act]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var act = b.getAttribute('data-act');
      if (act === 'up' || act === 'down' || act === 'boost') {
        bindHold(b, act);
      } else if (act === 'spin') {
        b.addEventListener('click', function (e) { e.preventDefault(); toggleSpin(); });
      } else if (act === 'view') {
        b.addEventListener('click', function (e) { e.preventDefault(); toggleFlyView(); });
      } else if (act === 'vortex') {
        b.addEventListener('click', function (e) {
          e.preventDefault();
          if (U.inVortex) exitVortex('overworld');
          else enterVortex();
        });
      } else if (act === 'land') {
        b.addEventListener('click', function (e) { e.preventDefault(); stopFly(false); });
      }
    }

    // Console Destination Modal
    consoleEl = document.createElement('div');
    consoleEl.id = 'tardisConsole347';
    consoleEl.innerHTML = '<div class="card"><h2>TARDIS Console</h2><div id="tardisDestList347"></div></div>';
    consoleEl.addEventListener('click', function (e) { if (e.target === consoleEl) closeConsole(); });
    document.body.appendChild(consoleEl);
  }

  function openConsole() {
    buildUI();
    if (!consoleEl) return;
    var list = document.getElementById('tardisDestList347');
    if (!list) return;
    list.innerHTML = '';
    var items = [
      ['fly', '🛸 Fly TARDIS (3rd-Person Vehicle)', 'gold'],
      ['vortex', '🌌 Enter Space Time Vortex (2008)', 'vortex'],
      ['space', '✨ High Space Orbit', ''],
      ['home', '🌍 Earth Spawn', '']
    ];
    if (typeof UK !== 'undefined' && Array.isArray(UK)) {
      for (var i = 0; i < Math.min(UK.length, 6); i++) {
        items.push(['uk:' + UK[i][0], '🏴󠁧󠁢󠁳󠁣󠁴󠁿 ' + UK[i][0], '']);
      }
    }
    items.push(['close', 'Close', '']);
    for (var j = 0; j < items.length; j++) {
      (function (k, label, cls) {
        var btn = document.createElement('button');
        btn.className = 'dest' + (cls ? ' ' + cls : '');
        btn.textContent = label;
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          if (k === 'close') closeConsole();
          else travelTo(k, label);
        });
        list.appendChild(btn);
      })(items[j][0], items[j][1], items[j][2]);
    }
    consoleEl.style.display = 'flex';
    callAud('playConsoleChime');
    try { document.exitPointerLock(); } catch (_) {}
  }

  function closeConsole() {
    if (consoleEl) consoleEl.style.display = 'none';
  }

  function updateHud() {
    buildUI();
    if (!hudEl || !promptEl) return;

    // Flight HUD
    hudEl.style.display = U.flying ? 'block' : 'none';
    if (U.flying) {
      var mLbl = document.getElementById('tardisModeLbl347');
      var aLbl = document.getElementById('tardisAltLbl347');
      var sBtn = document.getElementById('tardisSpinBtn347');
      var vBtn = document.getElementById('tardisViewBtn347');
      var vxBtn = document.getElementById('tardisVortexBtn347');
      if (mLbl) mLbl.textContent = U.inVortex ? '🌌 TIME VORTEX' : (U.flyView === 'chase' ? 'TARDIS 3P FLY' : 'TARDIS COCKPIT');
      if (aLbl) {
        var T = WIN.__tbox;
        var alt = T && T.S ? Math.round(T.S.y) : 0;
        aLbl.textContent = U.inVortex ? 'VORTEX' : ('ALT ' + alt);
      }
      if (sBtn) sBtn.classList.toggle('on', !!U.spinning);
      if (vBtn) vBtn.textContent = (U.flyView === 'chase') ? '👁 Cockpit' : '🛸 3P Chase';
      if (vxBtn) vxBtn.textContent = U.inVortex ? '🌍 Exit Vortex' : '🌌 Time Vortex';
      promptEl.style.display = 'none';
      return;
    }

    // Context prompt bar (outside near TARDIS, or inside near console/doors)
    var T = WIN.__tbox;
    if (!started || (typeof dead !== 'undefined' && dead) || !T || !T.S || !T.S.on) {
      promptEl.style.display = 'none';
      return;
    }

    if (U.active) {
      var distConsole = Math.hypot(P.x, P.z);
      var distDoor = Math.hypot(P.x, P.z - DOOR_Z);
      if (distConsole < 3.8) {
        setPrompt('TARDIS Console', [
          ['Fly (G)', 'gold', function () { startFly('chase'); }],
          ['Console (F)', '', openConsole],
          ['Time Vortex', 'vortex', enterVortex]
        ]);
      } else if (distDoor < 3.2) {
        setPrompt('TARDIS Doors', [
          ['Exit TARDIS (E)', 'gold', exitInterior]
        ]);
      } else {
        setPrompt('TARDIS Interior', [
          ['Fly (G)', 'gold', function () { startFly('chase'); }],
          ['Console (F)', '', openConsole],
          ['Exit', '', exitInterior]
        ]);
      }
    } else {
      var distExt = Math.hypot(P.x - T.S.x, P.z - T.S.z);
      if (distExt < 4.2 && Math.abs(P.y - T.S.y) < 3.5) {
        setPrompt('TARDIS', [
          ['Enter Inside (E)', 'gold', enterInterior],
          ['Fly 3P (G)', '', function () { startFly('chase'); }]
        ]);
      } else {
        promptEl.style.display = 'none';
      }
    }
  }

  var lastPromptKey = '';
  function setPrompt(title, actions) {
    var key = title + '|' + actions.map(function (a) { return a[0]; }).join(',');
    if (key !== lastPromptKey) {
      lastPromptKey = key;
      promptEl.innerHTML = '<span style="font-weight:700;font-size:13px">' + title + '</span>';
      for (var i = 0; i < actions.length; i++) {
        (function (lbl, cls, fn) {
          var b = document.createElement('button');
          if (cls) b.className = cls;
          b.textContent = lbl;
          b.addEventListener('click', function (e) { e.preventDefault(); fn(); });
          promptEl.appendChild(b);
        })(actions[i][0], actions[i][1], actions[i][2]);
      }
    }
    promptEl.style.display = 'flex';
  }

  /* ---------- 10) Keyboard & Controller Input ---------- */
  var KEYS = {};
  WIN.addEventListener('keydown', function (e) {
    KEYS[e.code] = 1;
    if (!started || (typeof dead !== 'undefined' && dead)) return;
    if (consoleEl && consoleEl.style.display === 'flex') {
      if (e.code === 'Escape') { e.preventDefault(); closeConsole(); }
      return;
    }
    var T = WIN.__tbox;
    if (U.flying) {
      if (e.code === 'KeyG' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); stopFly(false); return; }
      if (e.code === 'KeyR') { e.preventDefault(); e.stopImmediatePropagation(); toggleSpin(); return; }
      if (e.code === 'KeyV') { e.preventDefault(); e.stopImmediatePropagation(); toggleFlyView(); return; }
      if (e.code === 'KeyT') { e.preventDefault(); e.stopImmediatePropagation(); if (U.inVortex) exitVortex('overworld'); else enterVortex(); return; }
      return;
    }
    if (U.active) {
      if (e.code === 'KeyG') { e.preventDefault(); e.stopImmediatePropagation(); startFly('chase'); return; }
      if (e.code === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); openConsole(); return; }
      if (e.code === 'KeyE' && Math.hypot(P.x, P.z - DOOR_Z) < 3.6) { e.preventDefault(); e.stopImmediatePropagation(); exitInterior(); return; }
    } else if (T && T.S && T.S.on) {
      var d = Math.hypot(P.x - T.S.x, P.z - T.S.z);
      if (d < 4.2 && Math.abs(P.y - T.S.y) < 3.5) {
        if (e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); enterInterior(); return; }
        if (e.code === 'KeyG') { e.preventDefault(); e.stopImmediatePropagation(); startFly('chase'); return; }
      }
    }
  }, true);

  WIN.addEventListener('keyup', function (e) { KEYS[e.code] = 0; }, true);

  /* ---------- 11) Per-Frame Update: Interior Physics, Vehicle Flight Physics, Vortex Animation ---------- */
  var lastTime = performance.now();
  var chaseCamPos = new THREE.Vector3();
  var chaseLookTarget = new THREE.Vector3();
  var chaseInit = false;

  function readPad() {
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : null;
      if (!pads) return null;
      for (var i = 0; i < pads.length; i++) if (pads[i]) return pads[i];
    } catch (_) {}
    return null;
  }

  function stepInteriorMove(dt) {
    var pad = readPad();
    var ax = function (idx) { return (pad && Math.abs(pad.axes[idx] || 0) > 0.18) ? pad.axes[idx] : 0; };
    var touchMoveX = 0, touchMoveY = 0;
    try {
      if (typeof joyX !== 'undefined') touchMoveX = joyX || 0;
      if (typeof joyY !== 'undefined') touchMoveY = joyY || 0;
    } catch (_) {}
    var fwd = (KEYS.KeyW || KEYS.ArrowUp ? 1 : 0) - (KEYS.KeyS || KEYS.ArrowDown ? 1 : 0) - ax(1) - touchMoveY;
    var strafe = (KEYS.KeyD || KEYS.ArrowRight ? 1 : 0) - (KEYS.KeyA || KEYS.ArrowLeft ? 1 : 0) + ax(0) + touchMoveX;
    var spd = (KEYS.ShiftLeft || KEYS.ShiftRight) ? 7.5 : 5.2;
    var sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
    P.x += (-sy * fwd + cy * strafe) * spd * dt;
    P.z += (-cy * fwd - sy * strafe) * spd * dt;
    if ((KEYS.Space) && P.onGround) { P.vy = 7.2; P.onGround = false; }
    P.vy -= 20.0 * dt;
    P.y += P.vy * dt;
  }

  function stepInterior(dt) {
    // Solid floor / dais / wall / console / ceiling collision in dedicated realm
    var r = Math.hypot(P.x, P.z);
    // Raised console dais floor
    var floorY = (r < 2.75) ? 0.34 : (r < 3.55 ? 0.18 : 0.0);
    if (P.y < floorY) { P.y = floorY; if (P.vy < 0) P.vy = 0; P.onGround = true; }
    if (P.y > ROOM_H - 2.1) { P.y = ROOM_H - 2.1; if (P.vy > 0) P.vy = 0; }

    // Keep outside central console collar
    if (r < CONSOLE_R) {
      var sc = CONSOLE_R / (r || 0.001);
      P.x *= sc;
      P.z *= sc;
    }

    // Interior Exit Doorway check at z = +DOOR_Z
    var nearDoor = Math.abs(P.x) < 1.35 && P.z > DOOR_Z - 3.0;
    var targetDoor = nearDoor ? 1 : 0;
    U.doorOpen += (targetDoor - U.doorOpen) * Math.min(1, dt * 8);
    if (intParts.doors) {
      for (var di = 0; di < intParts.doors.length; di++) {
        var hg = intParts.doors[di];
        hg.rotation.y = hg.userData.side * U.doorOpen * 1.65;
      }
    }

    // Walk through open interior doors -> exit cleanly back to exterior!
    if (!(WIN.__tardisPortal362 && WIN.__tardisPortal362.on) && Math.abs(P.x) < 1.15 && P.z > DOOR_Z - 0.55) {
      exitInterior();
      return;
    }

    // Keep inside octagonal outer wall
    var maxR = ROOM_R - 0.95;
    if (r > maxR && !(Math.abs(P.x) < 1.15 && P.z > 0)) {
      var s2 = maxR / r;
      P.x *= s2;
      P.z *= s2;
    }

    // Animate golden central time rotor & pulsing light
    var now = performance.now() * 0.001;
    var boost = U._rotorBoost || 0;
    if (boost > 0) U._rotorBoost = Math.max(0, boost - dt * 1.1);
    if (intParts.rotorCore) {
      intParts.rotorCore.position.y = 3.45 + Math.sin(now * (1.8 + boost * 2.2)) * (0.42 + boost * 0.25);
      intParts.rotorCore.rotation.y = now * (0.65 + boost * 1.8);
    }
    if (intParts.rotorLight) {
      intParts.rotorLight.intensity = 2.3 + Math.sin(now * 2.4) * 0.35 + boost * 0.5;
    }

    // Sync worldModel in 3P inside the TARDIS
    restore3PBody();
    if (typeof worldModel !== 'undefined' && worldModel && typeof camMode !== 'undefined' && camMode !== 0) {
      worldModel.position.set(P.x, P.y, P.z);
      worldModel.rotation.y = P.yaw + Math.PI;
    }
  }

  function stepFlight(dt) {
    var T = WIN.__tbox;
    if (!T || !T.S || !T.S.on) { stopFly(true); return; }

    var pad = readPad();
    var ax = function (idx) { return (pad && Math.abs(pad.axes[idx] || 0) > 0.18) ? pad.axes[idx] : 0; };
    var bt = function (idx) { return (pad && pad.buttons[idx] && pad.buttons[idx].pressed) ? 1 : 0; };

    // Read joystick from mobile touch if active
    var touchMoveX = 0, touchMoveY = 0;
    try {
      if (typeof joyX !== 'undefined') touchMoveX = joyX || 0;
      if (typeof joyY !== 'undefined') touchMoveY = joyY || 0;
    } catch (_) {}

    var fwd = (KEYS.KeyW || KEYS.ArrowUp ? 1 : 0) - (KEYS.KeyS || KEYS.ArrowDown ? 1 : 0) + touchHold.fwd - touchHold.back - ax(1) - touchMoveY;
    var turn = (KEYS.KeyA || KEYS.ArrowLeft ? 1 : 0) - (KEYS.KeyD || KEYS.ArrowRight ? 1 : 0) + touchHold.left - touchHold.right - ax(0) - touchMoveX;
    var up = (KEYS.Space ? 1 : 0) - (KEYS.ShiftLeft || KEYS.ShiftRight ? 1 : 0) + touchHold.up - touchHold.down + bt(0) - bt(1);
    var boost = (KEYS.KeyE || KEYS.KeyF || touchHold.boost || bt(10)) ? 1 : 0;
    U.boosting = !!boost;

    // Smooth steering input for analog stick & banking
    U.steerX += (Math.max(-1, Math.min(1, -turn)) - U.steerX) * Math.min(1, dt * 10);
    U.steerY += (Math.max(-1, Math.min(1, fwd)) - U.steerY) * Math.min(1, dt * 10);

    // Responsive heading, pitch, and banking
    U.flyHeading += turn * dt * 2.15;
    var targetRoll = turn * 0.34;
    var targetPitch = Math.max(-0.55, Math.min(0.55, up * 0.28 - fwd * 0.14));
    U.flyRoll += (targetRoll - U.flyRoll) * Math.min(1, dt * 6.5);
    U.flyPitch += (targetPitch - U.flyPitch) * Math.min(1, dt * 6.0);

    if (U.spinning) {
      U.spinAngle += dt * 7.2;
    } else {
      U.spinAngle *= Math.max(0, 1 - dt * 8);
    }

    if (U.inVortex) {
      // Animate swirling 2008 Time Vortex tunnel & rushing energy rings!
      var vSpeed = boost ? 2.4 : 1.35;
      if (vortexParts.tex) {
        vortexParts.tex.offset.y -= dt * 1.45 * vSpeed;
        vortexParts.tex.offset.x += dt * 0.28;
      }
      if (vortexParts.innerTex) {
        vortexParts.innerTex.offset.y -= dt * 2.1 * vSpeed;
        vortexParts.innerTex.offset.x -= dt * 0.36;
      }
      if (vortexParts.rings && vortexParts.curve) {
        for (var ri = 0; ri < vortexParts.rings.length; ri++) {
          var rm = vortexParts.rings[ri];
          rm.userData.u -= dt * 0.28 * vSpeed;
          if (rm.userData.u < 0) rm.userData.u += 1;
          var pt = vortexParts.curve.getPointAt(rm.userData.u);
          rm.position.copy(pt);
          rm.rotation.z += dt * (ri % 2 ? 1.5 : -1.5);
        }
      }
      if (vortexParts.box) {
        var bx = Math.max(-4.5, Math.min(4.5, (vortexParts.box.position.x || 0) - turn * dt * 9));
        var by = Math.max(-3.0, Math.min(3.0, (vortexParts.box.position.y || 0) + up * dt * 7));
        vortexParts.box.position.set(bx, by, 0);
        if (U.spinning) {
          vortexParts.box.rotation.set(0.24 * Math.sin(U.spinAngle * 0.5), U.spinAngle, 0.24 * Math.cos(U.spinAngle * 0.5));
        } else {
          vortexParts.box.rotation.set(U.flyPitch, Math.PI + U.steerX * 0.28, U.flyRoll);
        }
        vortexParts.box.visible = (U.flyView === 'chase');
        if (vortexParts.box.userData.lamp) {
          var pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.012);
          vortexParts.box.userData.lamp.material.color.setHSL(0.12, 1.0, pulse);
        }
      }
    } else {
      // Overworld / Sky / Space 3D Vehicle Flight
      var alt = T.S.y - (typeof SEA !== 'undefined' ? SEA : 30);
      var baseSpd = (alt > 350 ? 68 : alt > 90 ? 34 : 20) * (boost ? 2.1 : 1.0);
      var targetSpd = fwd * baseSpd;
      U.flySpeed += (targetSpd - U.flySpeed) * Math.min(1, dt * 5.0);

      var vx = -Math.sin(U.flyHeading) * U.flySpeed;
      var vz = -Math.cos(U.flyHeading) * U.flySpeed;
      var vy = up * (alt > 350 ? 32 : 15) * (boost ? 1.6 : 1.0);

      var nx = T.S.x + vx * dt;
      var ny = Math.max(4, Math.min(900, T.S.y + vy * dt));
      var nz = T.S.z + vz * dt;

      // Gentle ground clearance so we don't sink underground while flying
      try {
        if (typeof groundTop === 'function' && ny < SPACE_Y) {
          var gt = groundTop(Math.floor(nx), Math.floor(nz));
          if (isFinite(gt) && ny < gt + 1.1) ny = gt + 1.1;
        }
      } catch (_) {}

      T.place(nx, ny, nz);
      syncExtPosFromTbox();

      // Sync player logical coordinates to TARDIS so chunks & audio stay centered
      P.x = nx; P.y = ny + 1.4; P.z = nz;
      P.vx = P.vy = P.vz = 0;
      P.yaw = U.flyHeading;
      P.fallTop = null;

      // Animate TARDIS Exterior Box (3P chase = visible with banking/spin; Cockpit = hidden so unobstructed!)
      if (T.parts && T.parts.all) {
        T.parts.all.visible = (U.flyView === 'chase');
        if (U.spinning) {
          T.parts.all.rotation.set(0.22 * Math.sin(U.spinAngle * 0.5), U.spinAngle, 0.22 * Math.cos(U.spinAngle * 0.5));
        } else {
          T.parts.all.rotation.set(U.flyPitch, U.flyHeading, U.flyRoll);
        }
      }
      if (T.lamp && T.lamp.material && T.lamp.material.color) {
        var lp = 0.62 + 0.35 * Math.sin(performance.now() * (U.spinning ? 0.016 : 0.008));
        T.lamp.material.color.setHSL(0.12, 1.0, lp);
      }

      // Lightweight pooled golden-blue flight trail
      stepTrail(dt, U.flyView === 'chase' && (Math.abs(U.flySpeed) > 3 || U.spinning), nx, ny, nz);

      // Space Time Vortex Portal check!
      ensureSpacePortal();
      if (spacePortal) {
        spacePortal.visible = (ny > 260);
        if (spacePortal.visible) {
          spacePortal.rotation.z += dt * 1.4;
          var dPortal = Math.hypot(nx - SPACE_PORTAL_POS.x, ny - SPACE_PORTAL_POS.y, nz - SPACE_PORTAL_POS.z);
          if (dPortal < 18) {
            enterVortex();
            return;
          }
        }
      }
    }

    // Update Cockpit Helm Rig (Arms gripping & tilting the brass-and-oak analog steering stick!)
    if (cockpitRig) {
      cockpitRig.visible = (U.flyView === 'cockpit');
      if (cockpitStickPivot && cockpitRig.visible) {
        cockpitStickPivot.rotation.z = -U.steerX * 0.42;
        cockpitStickPivot.rotation.x = -U.steerY * 0.36;
      }
    }

    // Audio flight loop throttle intensity
    var intensity = Math.min(1, 0.28 + Math.abs(U.flySpeed) / 55 + (U.spinning ? 0.3 : 0));
    callAud('setFlightLoop', true, intensity);

    // Hide overworld player body/hand while flying vehicle
    try {
      if (typeof worldModel !== 'undefined' && worldModel) worldModel.visible = false;
      if (typeof hand !== 'undefined' && hand) hand.visible = false;
    } catch (_) {}
  }

  /* ---------- 12) Hook updatePlayer, placeCamera, scene.onBeforeRender, renderer.render ---------- */
  function installHooks() {
    var T = WIN.__tbox;
    if (!T || typeof renderer === 'undefined' || typeof scene === 'undefined' || typeof camera === 'undefined') {
      setTimeout(installHooks, 120);
      return;
    }
    if (U._hooked) return;
    U._hooked = 1;

    ensureExteriorBacking();
    buildCockpitRig();
    buildUI();

    // A) Neutralize old overlapping stencil room + detect smooth doorway walk-in
    var prevBefore = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, c) {
      if (prevBefore) { try { prevBefore.apply(this, arguments); } catch (_) {} }
      try {
        if (T.parts) {
          if (T.parts.room) T.parts.room.visible = false;
          if (T.parts.mask) T.parts.mask.visible = false;
          if (T.parts.farQ) T.parts.farQ.visible = false;
          if (T.parts.all && U.flying && U.flyView === 'cockpit') T.parts.all.visible = false;
          if (T.parts.ext) T.parts.ext.visible = !U.active && !(U.flying && U.flyView === 'cockpit');
          if (T.parts.doors) T.parts.doors.visible = !U.active && !(U.flying && U.flyView === 'cockpit');
        }
        T.camIn = false;
        ensureExteriorBacking();
      } catch (e) { ERR('before', e); }
    };

    // A2) Isolate solid() while inside TARDIS Interior Dimension so overworld terrain NEVER collides or pushes player up!
    if (typeof solid === 'function') {
      var prevSolid = solid;
      solid = function (x, y, z) {
        if (U.active) return y < 0;
        return prevSolid.apply(this, arguments);
      };
    }

    // B) Hook updatePlayer for interior physics, exterior walk-in doorway trigger, and vehicle flight
    if (typeof updatePlayer === 'function') {
      var prevUp = updatePlayer;
      updatePlayer = function (dt) {
        var stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
        if (U.flying) {
          // Bypass normal walking physics while piloting the TARDIS vehicle
          try { stepFlight(stepDt); } catch (e) { ERR('fly', e); }
          try { updateHud(); } catch (_) {}
          return;
        }
        if (U.active) {
          // Bypass overworld world-border clamp & terrain collision while inside dedicated TARDIS Interior Dimension!
          try { stepInteriorMove(stepDt); stepInterior(stepDt); } catch (e) { ERR('int', e); }
          try { updateHud(); } catch (_) {}
          return;
        }
        var res = prevUp.apply(this, arguments);
        try {
          if (U.active) {
            stepInterior(stepDt);
          } else {
            // Smooth walk-in trigger when walking into the open exterior TARDIS doorway
            if (!(WIN.__tardisPortal362 && WIN.__tardisPortal362.on) && started && T.S && T.S.on && !U.flying && T.door > 0.45) {
              var fz = T.S.z + (T.HW || 0.85);
              if (Math.abs(P.x - T.S.x) < 0.68 && P.z < fz - 0.05 && P.z > T.S.z - 0.55 && Math.abs(P.y - T.S.y) < 1.6) {
                enterInterior();
              }
            }
            restore3PBody();
          }
          updateHud();
        } catch (e) { ERR('up', e); }
        return res;
      };
    }

    // C) Hook placeCamera for 3P chase cam, Cockpit cam, and 3P inside dedicated TARDIS interior
    if (typeof placeCamera === 'function') {
      var prevPlaceCam = placeCamera;
      placeCamera = function (bx, by, rx, rz) {
        if (U.flying) {
          if (U.inVortex) {
            var bpos = (vortexParts.box && vortexParts.box.position) || new THREE.Vector3();
            if (U.flyView === 'chase') {
              camera.position.set(bpos.x * 0.6, bpos.y * 0.6 + 2.8, 9.2);
              camera.lookAt(bpos.x, bpos.y + 1.4, -8);
            } else {
              camera.position.set(bpos.x, bpos.y + 1.8, -1.2);
              camera.lookAt(bpos.x - U.steerX * 2.5, bpos.y + 1.6 + U.steerY * 1.5, -24);
            }
            return;
          }
          var sx = T.S.x, sy = T.S.y, sz = T.S.z;
          if (U.flyView === 'chase') {
            var dist = 7.8;
            var targetX = sx + Math.sin(U.flyHeading) * dist;
            var targetY = sy + 3.4 - U.flyPitch * 2.2;
            var targetZ = sz + Math.cos(U.flyHeading) * dist;
            if (!chaseInit) {
              chaseCamPos.set(targetX, targetY, targetZ);
              chaseInit = true;
            } else {
              chaseCamPos.lerp(chaseLookTarget.set(targetX, targetY, targetZ), 0.16);
            }
            camera.position.copy(chaseCamPos);
            camera.lookAt(sx, sy + 1.6, sz);
          } else {
            chaseInit = false;
            camera.position.set(sx, sy + 2.1, sz);
            camera.rotation.order = 'YXZ';
            camera.rotation.y = U.flyHeading;
            camera.rotation.x = U.flyPitch * 0.65;
            camera.rotation.z = -U.flyRoll * 0.35;
          }
          return;
        }
        chaseInit = false;

        if (U.active) {
          var eyeY = P.y + (typeof EYE !== 'undefined' ? EYE : 1.62);
          if (typeof camMode === 'undefined' || camMode === 0) {
            camera.position.set(P.x, eyeY, P.z);
          } else {
            var sgn = (camMode === 2) ? -1 : 1;
            var fx = -Math.sin(P.yaw) * Math.cos(P.pitch);
            var fy = Math.sin(P.pitch);
            var fz = -Math.cos(P.yaw) * Math.cos(P.pitch);
            var cx = P.x - sgn * fx * 3.8;
            var cy = Math.max(0.6, Math.min(ROOM_H - 1.0, eyeY - sgn * fy * 3.8 + 0.35));
            var cz = P.z - sgn * fz * 3.8;
            // Clamp 3P camera cleanly inside the circular interior wall
            var cr = Math.hypot(cx, cz);
            if (cr > ROOM_R - 0.8) {
              var k = (ROOM_R - 0.8) / cr;
              cx *= k; cz *= k;
            }
            camera.position.set(cx, cy, cz);
            if (camMode === 2) camera.lookAt(P.x, eyeY, P.z);
          }
          return;
        }

        return prevPlaceCam.apply(this, arguments);
      };
    }

    // D) Hook renderer.render: Single-Pass Isolated Scene Render (Interior / Vortex / Overworld)
    var prevRender = renderer.render.bind(renderer);
    renderer.render = function (sc, cam) {
      var now = performance.now();
      var frameDt = now - lastTime;
      lastTime = now;
      if (frameDt > 0 && frameDt < 500) {
        U.fpsSamples.push(1000 / frameDt);
        if (U.fpsSamples.length > 60) U.fpsSamples.shift();
      }

      if (sc === scene && cam === camera) {
        U.framesRendered++;

        // 1) Dedicated TARDIS Interior Dimension (Zero Overworld Render, Zero tbox3 Double-Pass!)
        if (U.active) {
          var isc = buildInteriorScene();
          var prevInside = T.inside;
          T.inside = false; // prevents old tbox3.shoot() RenderTarget pass!
          var prevCamParent = camera.parent;
          var prevWmParent = (typeof worldModel !== 'undefined' && worldModel) ? worldModel.parent : null;
          var show3P = (typeof worldModel !== 'undefined' && worldModel && typeof camMode !== 'undefined' && camMode !== 0);
          try {
            isc.add(camera);
            if (show3P) {
              worldModel.visible = true;
              isc.add(worldModel);
            }
            if (cockpitRig && cockpitRig.parent === camera) cockpitRig.visible = false;
            return prevRender(isc, cam);
          } finally {
            T.inside = prevInside;
            if (prevCamParent) prevCamParent.add(camera);
            if (show3P && prevWmParent) prevWmParent.add(worldModel);
          }
        }

        function renderCockpitOverlay() {
          if (!U.flying || U.flyView !== 'cockpit') return;
          buildCockpitRig();
          if (!cockpitScene || !cockpitCam) return;
          if (cam && cam.aspect && cockpitCam.aspect !== cam.aspect) {
            cockpitCam.aspect = cam.aspect;
            cockpitCam.updateProjectionMatrix();
          }
          var prevAC = renderer.autoClear;
          try {
            renderer.autoClear = false;
            renderer.clearDepth();
            prevRender(cockpitScene, cockpitCam);
          } finally {
            renderer.autoClear = prevAC;
          }
        }

        // 2) Dedicated 2008 Space Time Vortex Dimension
        if (U.inVortex) {
          var vsc = buildVortexScene();
          var prevInside2 = T.inside;
          T.inside = false;
          try {
            var vr = prevRender(vsc, cam);
            renderCockpitOverlay();
            return vr;
          } finally {
            T.inside = prevInside2;
          }
        }

        // 3) Overworld / Space (with Cockpit Helm Overlay if flying in cockpit view)
        var prevInside3 = T.inside;
        T.inside = false; // never let old tbox3 RenderTarget run
        try {
          var mr = prevRender(sc, cam);
          renderCockpitOverlay();
          return mr;
        } finally {
          T.inside = prevInside3;
        }
      }

      return prevRender(sc, cam);
    };
  }

  /* Public API */
  U.getInteriorScene = buildInteriorScene;
  U.intParts = intParts;
  U.enter = enterInterior;
  U.exit = exitInterior;
  U.startFly = startFly;
  U.stopFly = stopFly;
  U.toggleFlyView = toggleFlyView;
  U.toggleSpin = toggleSpin;
  U.enterVortex = enterVortex;
  U.exitVortex = exitVortex;
  U.openConsole = openConsole;
  U.closeConsole = closeConsole;
  U.travelTo = travelTo;
  U.stats = function () {
    var avgFps = 0;
    if (U.fpsSamples.length) {
      var sum = 0;
      for (var i = 0; i < U.fpsSamples.length; i++) sum += U.fpsSamples[i];
      avgFps = Math.round(sum / U.fpsSamples.length);
    }
    return {
      v: 347,
      on: U.on,
      active: U.active,
      flying: U.flying,
      flyView: U.flyView,
      spinning: U.spinning,
      inVortex: U.inVortex,
      extPos: Object.assign({}, U.extPos),
      entries: U.entries,
      exits: U.exits,
      trips: U.trips,
      vortexEntries: U.vortexEntries,
      avgFps: avgFps,
      framesRendered: U.framesRendered,
      audioReady: !!AUD(),
      err: U.err
    };
  };

  setTimeout(installHooks, 80);
})(typeof window !== 'undefined' ? window : this);
