
/* GLX-TARDIS-4K-357 (Glencraft v1.2.357 — Modelz):
   4K Close-Up Architectural Sculpt for the TARDIS Police Box Exterior (tardis1261).
   - Weathered Prussian-blue painted timber grain (1024x1024 + 512x512 wood bump),
     mitered beveled recessed panels, fluted corner pillars with Doric capitals,
     3D 6-pane frosted pebbled-glass windows with warm interior glow,
     backlit POLICE PUBLIC CALL BOX signboxes on all 4 sides,
     authentic PULL TO OPEN notice plate & St John Ambulance Maltese-cross crest,
     sculpted aged-brass handle, Yale lock, barrel hinges,
     true 2-tier sloped pyramidal roof with diagonal hip ribs,
     and Fresnel-lens wrought-iron crown lantern.
   - Pre-merged static BufferGeometries per rigid part (~17 draw calls total).
   - Zero render re-wraps, zero extra frame loops, zero per-frame traversals,
     zero new dynamic lights, zero external fetches.
   - 100% preserves leafL1261, leafR1261, lamp1261, doorDivider1261,
     door raycast/opening, glx-perf-350, and glx-perf-356 matrix freezing.
   - Off-switches: ?noTardis357=1 | window.__noTardis357 = true | localStorage.glen_notardis357 = '1'
   - QA API: window.__tardis357 -> { stats(), upgradeAll(), buildPreview(opts) } */
(function (W) {
  'use strict';
  if (!W) return;

  function isOff() {
    try {
      if (W.__noTardis357) return true;
      var q = (W.location && W.location.search) || '';
      if (/[?&]noTardis357=1(?:&|$)/.test(q)) return true;
      if (W.localStorage && W.localStorage.getItem('glen_notardis357') === '1') return true;
    } catch (_) {}
    return false;
  }

  var API = W.__tardis357 = {
    ver: '1.2.357',
    on: 0,
    off: 0,
    upgraded: 0,
    drawCalls: 0,
    err: null
  };

  if (isOff()) {
    API.off = 1;
    API.stats = function () {
      return { ver: API.ver, on: 0, off: 1, upgraded: 0, drawCalls: 0, err: null };
    };
    API.upgradeAll = function () { return 0; };
    API.buildPreview = function () { return null; };
    return;
  }
  API.on = 1;

  var TEX_CACHE = null;
  var MAT_CACHE = null;

  /* ---------- Deterministic PRNG for procedural wood & frosted glass ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    var doc = W.document;
    if (!doc || !doc.createElement) return null;
    var c = doc.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function makeTex(THREE, w, h, drawFn, repeatX, repeatY) {
    var c = makeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext && c.getContext('2d');
    if (ctx) drawFn(ctx, w, h);
    var tex = new THREE.CanvasTexture(c);
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    try { if (typeof renderer !== 'undefined' && renderer && renderer.outputEncoding === THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding; } catch (_) {} /* match world renderer colour space */
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function makeLinearTex(THREE, w, h, drawFn, repeatX, repeatY) {
    var c = makeCanvas(w, h);
    if (!c) return null;
    var ctx = c.getContext && c.getContext('2d');
    if (ctx) drawFn(ctx, w, h);
    var tex = new THREE.CanvasTexture(c);
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.anisotropy = 2;
    tex.needsUpdate = true;
    return tex;
  }

  /* ---------- Procedural 4K-feel CanvasTextures (Created Once & Cached) ---------- */
  function getTextures(THREE) {
    if (TEX_CACHE) return TEX_CACHE;

    /* 1. 1024x1024 Weathered Prussian Police Box Painted Timber Grain */
    var woodColor = makeTex(THREE, 1024, 1024, function (g, w, h) {
      var rnd = mulberry32(35701);
      var bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#102c58');
      bg.addColorStop(0.5, '#15376c');
      bg.addColorStop(1, '#0d2347');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      /* Plank vertical subtle bands */
      var planks = 8;
      var pw = w / planks;
      for (var p = 0; p < planks; p++) {
        var shade = (rnd() - 0.5) * 14;
        var r = Math.max(8, Math.min(48, Math.round(20 + shade * 0.5)));
        var gr = Math.max(24, Math.min(84, Math.round(52 + shade * 0.8)));
        var b = Math.max(54, Math.min(138, Math.round(104 + shade * 1.2)));
        g.fillStyle = 'rgba(' + r + ',' + gr + ',' + b + ',0.32)';
        g.fillRect(p * pw, 0, pw, h);
        /* Plank seam shadow & slight highlight */
        g.fillStyle = 'rgba(4,10,24,0.34)';
        g.fillRect(p * pw, 0, 3, h);
        g.fillStyle = 'rgba(72,126,204,0.12)';
        g.fillRect(p * pw + 3, 0, 2, h);
      }

      /* Fine painted timber grain streaks */
      for (var i = 0; i < 640; i++) {
        var gx = rnd() * w;
        var gy = rnd() * h;
        var gw = 1.5 + rnd() * 4.5;
        var gh = 90 + rnd() * 340;
        var bright = rnd() > 0.45;
        g.fillStyle = bright
          ? ('rgba(66,118,194,' + (0.04 + rnd() * 0.09).toFixed(3) + ')')
          : ('rgba(5,13,30,' + (0.06 + rnd() * 0.14).toFixed(3) + ')');
        g.fillRect(gx, gy, gw, gh);
      }

      /* Subtle horizontal brushwork & weathered paint sheen */
      for (var j = 0; j < 140; j++) {
        var bx = rnd() * w;
        var by = rnd() * h;
        g.fillStyle = 'rgba(110,162,232,' + (0.018 + rnd() * 0.03).toFixed(3) + ')';
        g.fillRect(bx, by, 40 + rnd() * 140, 2 + rnd() * 3);
      }

      /* Subtle distressed edge patina along top & bottom */
      var topWear = g.createLinearGradient(0, 0, 0, 72);
      topWear.addColorStop(0, 'rgba(6,14,32,0.42)');
      topWear.addColorStop(1, 'rgba(6,14,32,0)');
      g.fillStyle = topWear;
      g.fillRect(0, 0, w, 72);

      var botWear = g.createLinearGradient(0, h - 84, 0, h);
      botWear.addColorStop(0, 'rgba(6,14,32,0)');
      botWear.addColorStop(1, 'rgba(4,10,22,0.48)');
      g.fillStyle = botWear;
      g.fillRect(0, h - 84, w, 84);
    }, 1, 1);

    /* 2. 512x512 Wood Grain Bump Map */
    var woodBump = makeLinearTex(THREE, 512, 512, function (g, w, h) {
      var rnd = mulberry32(35702);
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 420; i++) {
        var x = rnd() * w;
        var y = rnd() * h;
        var bw = 1 + rnd() * 3;
        var bh = 40 + rnd() * 200;
        var v = Math.round(92 + rnd() * 76);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.fillRect(x, y, bw, bh);
      }
      for (var p = 0; p < 8; p++) {
        g.fillStyle = '#383838';
        g.fillRect(p * (w / 8), 0, 2, h);
      }
    }, 1, 1);

    /* 3. 1024x256 Backlit Frosted Glass "POLICE PUBLIC CALL BOX" Signbox */
    var signTex = makeTex(THREE, 1024, 256, function (g, w, h) {
      /* Deep charcoal-navy backlit glass plate */
      var bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070a10');
      bg.addColorStop(0.5, '#0e1420');
      bg.addColorStop(1, '#06080d');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      /* Soft internal backlit glow pool */
      var glow = g.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.48);
      glow.addColorStop(0, 'rgba(220,238,255,0.22)');
      glow.addColorStop(0.65, 'rgba(180,210,250,0.08)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);

      /* Crisp recessed silver-white border pinstripe */
      g.strokeStyle = 'rgba(215,232,255,0.45)';
      g.lineWidth = 4;
      g.strokeRect(14, 14, w - 28, h - 28);

      /* Iconic Gill Sans-inspired lettering: POLICE  [PUBLIC/CALL]  BOX */
      g.fillStyle = '#f6fbff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold 88px Arial, Helvetica, sans-serif';
      g.fillText('POLICE', 238, h * 0.53);
      g.fillText('BOX', 842, h * 0.53);

      g.font = 'bold 36px Arial, Helvetica, sans-serif';
      g.fillText('PUBLIC', 572, h * 0.34);
      g.fillText('CALL', 572, h * 0.70);
    });

    /* 4. 512x512 Frosted Pebbled-Glass Window Pane Texture */
    var glassTex = makeTex(THREE, 512, 512, function (g, w, h) {
      var rnd = mulberry32(35704);
      var rad = g.createRadialGradient(w * 0.5, h * 0.46, 24, w * 0.5, h * 0.5, w * 0.65);
      rad.addColorStop(0, '#fffbe6');
      rad.addColorStop(0.45, '#ffeaa8');
      rad.addColorStop(0.82, '#e6bd64');
      rad.addColorStop(1, '#a87d34');
      g.fillStyle = rad;
      g.fillRect(0, 0, w, h);

      /* Subtle frosted cathedral-glass pebbles */
      for (var i = 0; i < 480; i++) {
        var px = rnd() * w;
        var py = rnd() * h;
        var pr = 6 + rnd() * 14;
        g.beginPath();
        g.arc(px, py, pr, 0, Math.PI * 2);
        g.fillStyle = rnd() > 0.5
          ? 'rgba(255,255,245,0.14)'
          : 'rgba(170,124,48,0.10)';
        g.fill();
      }

      /* Subtle interior reflection diagonal sheen */
      var sheen = g.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(0.55, 'rgba(255,255,255,0.16)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sheen;
      g.fillRect(0, 0, w, h);

      /* Dark edge vignette inside window frame */
      g.strokeStyle = 'rgba(70,48,18,0.45)';
      g.lineWidth = 18;
      g.strokeRect(9, 9, w - 18, h - 18);
    });

    /* 5. 512x512 Enameled "PULL TO OPEN" Police Telephone Notice Plate */
    var noticeTex = makeTex(THREE, 512, 512, function (g, w, h) {
      var bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#eef1f4');
      bg.addColorStop(0.5, '#e2e6ea');
      bg.addColorStop(1, '#cfd5dc');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      /* Outer & inner dark enamel borders */
      g.strokeStyle = '#121820';
      g.lineWidth = 16;
      g.strokeRect(18, 18, w - 36, h - 36);
      g.lineWidth = 4;
      g.strokeRect(36, 36, w - 72, h - 72);

      g.fillStyle = '#10151c';
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = 'bold 31px Arial, Helvetica, sans-serif';
      g.fillText('POLICE TELEPHONE', w * 0.5, 86);

      g.fillRect(58, 114, w - 116, 4);

      g.font = 'bold 54px Arial, Helvetica, sans-serif';
      g.fillText('FREE', w * 0.5, 160);

      g.font = 'bold 28px Arial, Helvetica, sans-serif';
      g.fillText('FOR USE OF PUBLIC', w * 0.5, 208);

      g.font = 'bold 22px Arial, Helvetica, sans-serif';
      g.fillText('ADVICE & ASSISTANCE', w * 0.5, 252);
      g.fillText('OBTAINABLE IMMEDIATELY', w * 0.5, 282);
      g.fillText('OFFICERS & CARS', w * 0.5, 322);
      g.fillText('RESPOND TO ALL CALLS', w * 0.5, 352);

      g.fillRect(58, 384, w - 116, 5);

      g.font = 'bold 36px Arial, Helvetica, sans-serif';
      g.fillText('PULL TO OPEN', w * 0.5, 434);
    });

    /* 6. 512x512 St John Ambulance Circular Crest Badge */
    var crestTex = makeTex(THREE, 512, 512, function (g, w, h) {
      var cx = w * 0.5, cy = h * 0.5, r = w * 0.46;
      /* Dark navy background outside circle */
      g.fillStyle = '#0d2244';
      g.fillRect(0, 0, w, h);

      /* Outer gold brass ring */
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = '#c99c3e';
      g.fill();

      /* Black enamel inner field */
      g.beginPath();
      g.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
      g.fillStyle = '#0c0f14';
      g.fill();

      /* Inner white ring */
      g.beginPath();
      g.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      g.strokeStyle = '#e8eef5';
      g.lineWidth = 8;
      g.stroke();

      /* Iconic 8-pointed white Maltese cross */
      g.fillStyle = '#f5f8fc';
      for (var k = 0; k < 4; k++) {
        var ang = k * Math.PI * 0.5;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var px = -sa, py = ca;
        var tipR = r * 0.64;
        var notchR = r * 0.46;
        var spread = r * 0.24;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + ca * tipR + px * spread, cy + sa * tipR + py * spread);
        g.lineTo(cx + ca * notchR, cy + sa * notchR);
        g.lineTo(cx + ca * tipR - px * spread, cy + sa * tipR - py * spread);
        g.closePath();
        g.fill();
      }

      /* 4 Gold heraldic corner studs between cross arms */
      g.fillStyle = '#e4bc5c';
      for (var m = 0; m < 4; m++) {
        var ma = m * Math.PI * 0.5 + Math.PI * 0.25;
        g.beginPath();
        g.arc(cx + Math.cos(ma) * r * 0.40, cy + Math.sin(ma) * r * 0.40, 16, 0, Math.PI * 2);
        g.fill();
      }

      /* Center gold emblem boss */
      g.beginPath();
      g.arc(cx, cy, 22, 0, Math.PI * 2);
      g.fillStyle = '#0c0f14';
      g.fill();
      g.beginPath();
      g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fillStyle = '#e8c264';
      g.fill();
    });

    /* 7. 512x512 Brushed Aged Brass Hardware Texture */
    var brassTex = makeTex(THREE, 512, 512, function (g, w, h) {
      var rnd = mulberry32(35707);
      var bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#e5c16a');
      bg.addColorStop(0.5, '#c49638');
      bg.addColorStop(1, '#8c651c');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) {
        g.fillStyle = rnd() > 0.5
          ? 'rgba(255,242,198,0.12)'
          : 'rgba(68,44,8,0.14)';
        g.fillRect(0, rnd() * h, w, 1 + rnd() * 2);
      }
    });

    /* 8. 512x512 Fresnel Lantern Glass Texture */
    var lampTex = makeTex(THREE, 512, 512, function (g, w, h) {
      var bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#c8f8ff');
      bg.addColorStop(0.5, '#ffffff');
      bg.addColorStop(1, '#9beeff');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      /* Horizontal Fresnel prism rings */
      for (var y = 0; y < h; y += 36) {
        g.fillStyle = 'rgba(70,185,220,0.38)';
        g.fillRect(0, y, w, 8);
        g.fillStyle = 'rgba(255,255,255,0.65)';
        g.fillRect(0, y + 8, w, 5);
      }
    });

    TEX_CACHE = {
      woodColor: woodColor,
      woodBump: woodBump,
      signTex: signTex,
      glassTex: glassTex,
      noticeTex: noticeTex,
      crestTex: crestTex,
      brassTex: brassTex,
      lampTex: lampTex
    };
    return TEX_CACHE;
  }

  function getMaterials(THREE) {
    if (MAT_CACHE) return MAT_CACHE;
    var tx = getTextures(THREE);

    var blueMain = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      map: tx.woodColor,
      bumpMap: tx.woodBump,
      bumpScale: 0.014,
      roughness: 0.62,
      metalness: 0.08
    });

    var blueTrim = new THREE.MeshPhongMaterial({
      color: 0xd8e8ff,
      map: tx.woodColor,
      bumpMap: tx.woodBump,
      bumpScale: 0.010,
      roughness: 0.54,
      metalness: 0.12
    });

    var blueDeep = new THREE.MeshPhongMaterial({
      color: 0x6c88b4,
      map: tx.woodColor,
      roughness: 0.78,
      metalness: 0.05
    });

    var sashWhite = new THREE.MeshPhongMaterial({
      color: 0xebeef2,
      roughness: 0.50,
      metalness: 0.04
    });

    var ironDark = new THREE.MeshPhongMaterial({
      color: 0x151c26,
      roughness: 0.42,
      metalness: 0.68
    });

    var brassMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      map: tx.brassTex,
      roughness: 0.30,
      metalness: 0.84
    });

    var signMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: tx.signTex
    });

    var glassMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: tx.glassTex
    });

    var noticeMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      map: tx.noticeTex,
      roughness: 0.42,
      metalness: 0.12
    });

    var crestMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      map: tx.crestTex,
      roughness: 0.36,
      metalness: 0.24
    });

    var lampGlassMat = new THREE.MeshBasicMaterial({
      color: 0xe6fcff,
      map: tx.lampTex
    });

    MAT_CACHE = {
      blueMain: blueMain,
      blueTrim: blueTrim,
      blueDeep: blueDeep,
      sashWhite: sashWhite,
      ironDark: ironDark,
      brass: brassMat,
      sign: signMat,
      glass: glassMat,
      notice: noticeMat,
      crest: crestMat,
      lampGlass: lampGlassMat
    };
    return MAT_CACHE;
  }

  /* ---------- Geometry Builder & Static Merge Engine ---------- */
  function createCollector(THREE) {
    var buckets = Object.create(null);
    function pushGeo(matKey, geo) {
      if (!buckets[matKey]) buckets[matKey] = [];
      buckets[matKey].push(geo);
    }

    var _m4 = new THREE.Matrix4();
    var _q = new THREE.Quaternion();
    var _e = new THREE.Euler();
    var _p = new THREE.Vector3();
    var _s = new THREE.Vector3(1, 1, 1);

    function xform(geo, x, y, z, rx, ry, rz, sx, sy, sz) {
      _p.set(x || 0, y || 0, z || 0);
      _e.set(rx || 0, ry || 0, rz || 0, 'YXZ');
      _q.setFromEuler(_e);
      _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
      _m4.compose(_p, _q, _s);
      geo.applyMatrix4(_m4);
      return geo;
    }

    function addBox(matKey, w, h, d, x, y, z, rx, ry, rz) {
      var g = new THREE.BoxGeometry(w, h, d);
      xform(g, x, y, z, rx, ry, rz);
      pushGeo(matKey, g);
    }

    function addPlane(matKey, w, h, x, y, z, rx, ry, rz) {
      var g = new THREE.PlaneGeometry(w, h);
      xform(g, x, y, z, rx, ry, rz);
      pushGeo(matKey, g);
    }

    function addCircle(matKey, r, segs, x, y, z, rx, ry, rz) {
      var g = new THREE.CircleGeometry(r, segs || 24);
      xform(g, x, y, z, rx, ry, rz);
      pushGeo(matKey, g);
    }

    function addCyl(matKey, rt, rb, h, segs, x, y, z, rx, ry, rz) {
      var g = new THREE.CylinderGeometry(rt, rb, h, segs || 12);
      xform(g, x, y, z, rx, ry, rz);
      pushGeo(matKey, g);
    }

    function addSphere(matKey, r, ws, hs, x, y, z, sx, sy, sz) {
      var g = new THREE.SphereGeometry(r, ws || 12, hs || 10);
      xform(g, x, y, z, 0, 0, 0, sx, sy, sz);
      pushGeo(matKey, g);
    }

    function addTorus(matKey, r, tube, rs, ts, x, y, z, rx, ry, rz) {
      var g = new THREE.TorusGeometry(r, tube, rs || 8, ts || 18);
      xform(g, x, y, z, rx, ry, rz);
      pushGeo(matKey, g);
    }

    /* True 4-sided sloped trapezoidal frustum (for chamfered plinths, sloped roofs, mitered moldings) */
    function addFrustum(matKey, wTop, dTop, wBot, dBot, h, x, y, z, ry) {
      var ht = h * 0.5;
      var xt = wTop * 0.5, zt = dTop * 0.5;
      var xb = wBot * 0.5, zb = dBot * 0.5;
      var v = [
        [-xb, -ht,  zb], [ xb, -ht,  zb], [ xb, -ht, -zb], [-xb, -ht, -zb],
        [-xt,  ht,  zt], [ xt,  ht,  zt], [ xt,  ht, -zt], [-xt,  ht, -zt]
      ];
      var faces = [
        [0, 1, 5, 4], /* front +Z */
        [1, 2, 6, 5], /* right +X */
        [2, 3, 7, 6], /* back  -Z */
        [3, 0, 4, 7], /* left  -X */
        [4, 5, 6, 7], /* top   +Y */
        [3, 2, 1, 0]  /* bot   -Y */
      ];
      var pos = [];
      var uvs = [];
      for (var fi = 0; fi < faces.length; fi++) {
        var f = faces[fi];
        var a = v[f[0]], b = v[f[1]], c = v[f[2]], d = v[f[3]];
        pos.push(
          a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
          a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
        );
        uvs.push(
          0, 0, 1, 0, 1, 1,
          0, 0, 1, 1, 0, 1
        );
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      xform(g, x, y, z, 0, ry || 0, 0);
      pushGeo(matKey, g);
    }

    function mergeList(list) {
      var nonIdx = [];
      var totalVerts = 0;
      for (var i = 0; i < list.length; i++) {
        var src = list[i];
        var g = src.index ? src.toNonIndexed() : src;
        if (!g.attributes.normal) g.computeVertexNormals();
        var p = g.attributes.position;
        if (!p || p.count === 0) continue;
        nonIdx.push(g);
        totalVerts += p.count;
      }
      if (totalVerts === 0) return null;
      var pos = new Float32Array(totalVerts * 3);
      var nrm = new Float32Array(totalVerts * 3);
      var uv = new Float32Array(totalVerts * 2);
      var off = 0;
      for (var j = 0; j < nonIdx.length; j++) {
        var gg = nonIdx[j];
        var pa = gg.attributes.position;
        var na = gg.attributes.normal;
        var ua = gg.attributes.uv;
        var cnt = pa.count;
        pos.set(pa.array, off * 3);
        if (na) nrm.set(na.array, off * 3);
        if (ua) uv.set(ua.array, off * 2);
        off += cnt;
      }
      var out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      out.computeBoundingBox();
      out.computeBoundingSphere();
      return out;
    }

    function commitTo(parent, mats, tagPrefix) {
      var count = 0;
      var keys = Object.keys(buckets);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var merged = mergeList(buckets[k]);
        if (!merged) continue;
        var mesh = new THREE.Mesh(merged, mats[k]);
        mesh.name = tagPrefix + '_' + k;
        mesh.userData.glxTardis357 = 1;
        parent.add(mesh);
        count++;
      }
      return count;
    }

    return {
      addBox: addBox,
      addPlane: addPlane,
      addCircle: addCircle,
      addCyl: addCyl,
      addSphere: addSphere,
      addTorus: addTorus,
      addFrustum: addFrustum,
      commitTo: commitTo
    };
  }

  /* ---------- Build One Sculpted Door / Side Elevation Leaf ---------- */
  function buildDoorLeafGeometry(C, PLAN, leafW, doorH, opts) {
    /* Leaf local coordinates:
       x in [-leafW/2, +leafW/2] shifted by opts.xOff
       y in [0, doorH]
       z = 0 is the leaf center plane, front faces +Z (rotated by opts.yaw around opts.pivotX/Z) */
    var xOff = opts.xOff || 0;
    var yOff = opts.yOff || 0;
    var zOff = opts.zOff || 0;
    var yaw = opts.yaw || 0;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);

    function tx(lx, lz) { return xOff + lx * cy + lz * sy; }
    function tz(lx, lz) { return zOff - lx * sy + lz * cy; }

    function boxL(mk, w, h, d, lx, ly, lz, rx, ry, rz) {
      C.addBox(mk, w, h, d, tx(lx, lz), yOff + ly, tz(lx, lz), rx || 0, yaw + (ry || 0), rz || 0);
    }
    function planeL(mk, w, h, lx, ly, lz) {
      C.addPlane(mk, w, h, tx(lx, lz), yOff + ly, tz(lx, lz), 0, yaw, 0);
    }
    function circleL(mk, r, segs, lx, ly, lz) {
      C.addCircle(mk, r, segs, tx(lx, lz), yOff + ly, tz(lx, lz), 0, yaw, 0);
    }
    function torusL(mk, r, tube, lx, ly, lz) {
      C.addTorus(mk, r, tube, 8, 22, tx(lx, lz), yOff + ly, tz(lx, lz), 0, yaw, 0);
    }
    function cylL(mk, rt, rb, h, segs, lx, ly, lz, rx, ry, rz) {
      C.addCyl(mk, rt, rb, h, segs, tx(lx, lz), yOff + ly, tz(lx, lz), rx || 0, yaw + (ry || 0), rz || 0);
    }
    function sphL(mk, r, lx, ly, lz, sx, sy2, sz) {
      C.addSphere(mk, r, 10, 8, tx(lx, lz), yOff + ly, tz(lx, lz), sx, sy2, sz);
    }

    var t = 0.044;
    var stile = PLAN.postW * 0.36;

    /* Solid timber door core slab */
    boxL('blueMain', leafW, doorH, t, 0, doorH * 0.5, 0);

    /* Proud outer stiles & horizontal top/bottom rails */
    boxL('blueTrim', stile, doorH, t * 1.38, -leafW * 0.5 + stile * 0.5, doorH * 0.5, t * 0.16);
    boxL('blueTrim', stile, doorH, t * 1.38,  leafW * 0.5 - stile * 0.5, doorH * 0.5, t * 0.16);
    boxL('blueTrim', leafW, stile * 1.15, t * 1.42, 0, stile * 0.58, t * 0.18);
    boxL('blueTrim', leafW, stile * 0.95, t * 1.42, 0, doorH - stile * 0.48, t * 0.18);

    /* --- 6-Pane Sculpted 3D Sash Window (upper leaf) --- */
    var winW = Math.min(PLAN.winW, leafW - stile * 1.75);
    var winH = PLAN.winH;
    var lintel = 1.6 * PLAN.INCH;
    var winCY = doorH - lintel - winH * 0.5;
    var frameT = 0.028;

    /* Molded outer blue window casing + deep sill */
    boxL('blueTrim', winW + 0.036, 0.028, 0.040, 0, winCY + winH * 0.5 + 0.006, t * 0.42);
    boxL('blueTrim', winW + 0.044, 0.034, 0.056, 0, winCY - winH * 0.5 - 0.008, t * 0.56);
    boxL('blueTrim', 0.026, winH + 0.024, 0.038, -winW * 0.5 - 0.006, winCY, t * 0.40);
    boxL('blueTrim', 0.026, winH + 0.024, 0.038,  winW * 0.5 + 0.006, winCY, t * 0.40);

    /* Recessed shadow reveal inside window casing */
    boxL('blueDeep', winW, winH, 0.014, 0, winCY, t * 0.48);

    /* Crisp white painted inner sash border */
    var sashB = 0.019;
    boxL('sashWhite', winW - 0.008, sashB, frameT, 0, winCY + winH * 0.5 - sashB * 0.5, t * 0.62);
    boxL('sashWhite', winW - 0.008, sashB, frameT, 0, winCY - winH * 0.5 + sashB * 0.5, t * 0.62);
    boxL('sashWhite', sashB, winH - 0.008, frameT, -winW * 0.5 + sashB * 0.5, winCY, t * 0.62);
    boxL('sashWhite', sashB, winH - 0.008, frameT,  winW * 0.5 - sashB * 0.5, winCY, t * 0.62);

    /* Frosted pebbled glowing glass backing */
    planeL('glass', winW - sashB * 1.8, winH - sashB * 1.8, 0, winCY, t * 0.72);

    /* Proud 3D white wooden muntin bars dividing 3x2 panes */
    var innerW = winW - sashB * 2;
    var innerH = winH - sashB * 2;
    var muntin = 0.015;
    boxL('sashWhite', muntin, innerH + 0.004, 0.020, -innerW / 6, winCY, t * 0.80);
    boxL('sashWhite', muntin, innerH + 0.004, 0.020,  innerW / 6, winCY, t * 0.80);
    boxL('sashWhite', innerW + 0.004, muntin, 0.020, 0, winCY, t * 0.80);

    /* --- 3 Stacked Deeply Beveled Recessed Panels Below Window --- */
    var gap = 0.85 * PLAN.INCH;
    var below = winCY - winH * 0.5 - 0.028 - gap;
    var panelH = (below - gap * 4 - stile * 0.7) / 3;
    var panelW = Math.min(PLAN.panelW, leafW - stile * 2.05);
    var pBaseY = stile * 0.85;

    for (var i = 0; i < 3; i++) {
      var py = pBaseY + gap + panelH * (i + 0.5) + gap * i;
      var bv = 0.022;
      /* Deep sunken shadow recess */
      boxL('blueDeep', panelW, panelH, 0.014, 0, py, t * 0.34);
      /* 4-sided raised beveled frame molding around each panel */
      boxL('blueTrim', panelW + bv * 1.2, bv, 0.028, 0, py + panelH * 0.5 + bv * 0.3, t * 0.48);
      boxL('blueTrim', panelW + bv * 1.2, bv, 0.028, 0, py - panelH * 0.5 - bv * 0.3, t * 0.48);
      boxL('blueTrim', bv, panelH + bv * 1.2, 0.028, -panelW * 0.5 - bv * 0.3, py, t * 0.48);
      boxL('blueTrim', bv, panelH + bv * 1.2, 0.028,  panelW * 0.5 + bv * 0.3, py, t * 0.48);
      /* Raised inner bevel tablet so light catches each sunken panel */
      boxL('blueMain', panelW - bv * 1.5, panelH - bv * 1.5, 0.016, 0, py, t * 0.42);
    }

    var topPanelY = pBaseY + gap + panelH * 2.5 + gap * 2;
    var midPanelY = pBaseY + gap + panelH * 1.5 + gap * 1;

    /* --- Front Left Door: Phone Cupboard Notice Plate + Brass Frame + Pull Knob --- */
    if (opts.phone) {
      var nw = Math.min(PLAN.phoneW, panelW - 0.01);
      var nh = Math.min(PLAN.phoneH, panelH - 0.01);
      /* Brass outer casing + dark recessed molding */
      boxL('brass', nw + 0.030, nh + 0.030, 0.024, 0, topPanelY, t * 0.58);
      boxL('blueDeep', nw + 0.012, nh + 0.012, 0.016, 0, topPanelY, t * 0.72);
      /* Crisp enameled PULL TO OPEN notice face proudly in front of backing */
      planeL('notice', nw, nh, 0, topPanelY, t * 0.96);
      /* Small brass cupboard pull knob on right edge of phone door */
      cylL('brass', 0.010, 0.012, 0.024, 10, nw * 0.43, topPanelY, t * 1.18, Math.PI * 0.5, 0, 0);
      sphL('brass', 0.015, nw * 0.43, topPanelY, t * 1.50);
      /* 2 mini brass cupboard hinges on left edge */
      cylL('brass', 0.008, 0.008, 0.042, 8, -nw * 0.5 - 0.012, topPanelY + nh * 0.30, t * 0.92);
      cylL('brass', 0.008, 0.008, 0.042, 8, -nw * 0.5 - 0.012, topPanelY - nh * 0.30, t * 0.92);
    }

    /* --- Front Right Door: St John Ambulance Crest + Brass Yale Lock + Sculpted Door Handle --- */
    if (opts.rightFront) {
      /* St John Ambulance 100% circular medallion with 3D brass bezel ring */
      var badgeR = Math.min(panelW, panelH) * 0.31;
      cylL('brass', badgeR + 0.006, badgeR + 0.009, 0.016, 24, 0, topPanelY, t * 0.62, Math.PI * 0.5, 0, 0);
      circleL('crest', badgeR, 24, 0, topPanelY, t * 0.86);
      torusL('brass', badgeR + 0.003, 0.008, 0, topPanelY, t * 0.86);

      /* Sculpted Brass Yale Cylinder Lock on inner stile (left edge of right leaf) */
      var lockX = -leafW * 0.5 + stile * 0.58;
      var lockY = midPanelY + panelH * 0.52;
      cylL('brass', 0.024, 0.026, 0.014, 14, lockX, lockY, t * 0.92, Math.PI * 0.5, 0, 0);
      cylL('ironDark', 0.012, 0.012, 0.018, 12, lockX, lockY, t * 0.98, Math.PI * 0.5, 0, 0);

      /* Sculpted Curved Brass Door Handle on Backplate */
      var hndX = lockX;
      var hndY = midPanelY + panelH * 0.04;
      boxL('brass', 0.036, 0.165, 0.012, hndX, hndY, t * 0.88);
      /* Top & bottom handle standoffs + rounded vertical grip bar */
      cylL('brass', 0.009, 0.011, 0.038, 10, hndX, hndY + 0.056, t * 1.24, Math.PI * 0.5, 0, 0);
      cylL('brass', 0.009, 0.011, 0.038, 10, hndX, hndY - 0.056, t * 1.24, Math.PI * 0.5, 0, 0);
      cylL('brass', 0.011, 0.011, 0.128, 10, hndX, hndY, t * 1.66);
      sphL('brass', 0.012, hndX, hndY + 0.062, t * 1.66);
      sphL('brass', 0.012, hndX, hndY - 0.062, t * 1.66);
    }

    /* --- 3 Heavy Aged-Brass Barrel Hinges on Outer Edge of Front Doors --- */
    if (opts.hingeSide) {
      var hx = opts.hingeSide * (leafW * 0.5 - 0.008);
      var hyList = [doorH * 0.14, doorH * 0.50, doorH * 0.86];
      for (var hi = 0; hi < hyList.length; hi++) {
        cylL('brass', 0.014, 0.014, 0.095, 10, hx, hyList[hi], t * 0.72);
        sphL('brass', 0.015, hx, hyList[hi] + 0.050, t * 0.72);
        sphL('brass', 0.015, hx, hyList[hi] - 0.050, t * 0.72);
      }
    }
  }

  /* ---------- Build Static Shell Body, Plinth, Pillars, Signboxes & Sloped Roof ---------- */
  function buildShellBody(THREE, shell, PLAN, mats) {
    var C = createCollector(THREE);
    var INCH = PLAN.INCH;
    var hw = PLAN.bodyW * 0.5;
    var pw = PLAN.postW;
    var ph = PLAN.postH;
    var doorH = PLAN.doorH;
    var doorY0 = PLAN.baseH;
    var leafW = (PLAN.bodyW - 2 * pw - PLAN.divW) * 0.5;

    /* 1. 3-Tier Chamfered Grounded Plinth (exact minY = 0.0000) */
    var p1H = PLAN.baseH * 0.44;
    var p2H = PLAN.baseH * 0.38;
    var p3H = PLAN.baseH * 0.18;
    C.addBox('blueDeep', PLAN.baseW + 0.05, p1H, PLAN.baseW + 0.05, 0, p1H * 0.5, 0);
    C.addFrustum('blueMain', PLAN.baseW - 0.02, PLAN.baseW - 0.02, PLAN.baseW + 0.04, PLAN.baseW + 0.04, p2H, 0, p1H + p2H * 0.5, 0);
    C.addFrustum('blueTrim', PLAN.bodyW + 0.06, PLAN.bodyW + 0.06, PLAN.baseW - 0.01, PLAN.baseW - 0.01, p3H, 0, p1H + p2H + p3H * 0.5, 0);

    /* 2. Hollow Walk-In Core (3 solid walls + front transom above door, open doorway!) */
    var coreH = PLAN.bodyH;
    var coreY = PLAN.baseH + coreH * 0.5;
    var bw = PLAN.bodyW;
    var wallT = 0.065;
    C.addBox('blueDeep', bw - 0.04, coreH, wallT, 0, coreY, -hw + wallT * 0.5);
    C.addBox('blueDeep', wallT, coreH, bw - 0.04, -hw + wallT * 0.5, coreY, 0);
    C.addBox('blueDeep', wallT, coreH, bw - 0.04,  hw - wallT * 0.5, coreY, 0);
    var aboveH = PLAN.bodyH - doorH;
    if (aboveH > 0.02) {
      C.addBox('blueDeep', bw - 2 * pw, aboveH, wallT, 0, PLAN.baseH + doorH + aboveH * 0.5, hw - wallT * 0.5);
    }

    /* Sculpted front doorway rabbet frame (keeps doorway 100% open) */
    C.addBox('blueDeep', leafW * 2 + PLAN.divW + 0.04, 0.04, 0.06, 0, doorY0 + doorH + 0.01, hw - 0.01);

    /* 3. Four Fluted & Chamfered Corner Pillars with Base Plinths & Doric Capitals */
    var pOff = hw - pw * 0.5 + 0.012;
    var postY = PLAN.baseH + ph * 0.5;
    var corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (var ci = 0; ci < corners.length; ci++) {
      var sx = corners[ci][0], sz = corners[ci][1];
      var px = sx * pOff, pz = sz * pOff;
      /* Main corner post */
      C.addBox('blueMain', pw * 1.06, ph, pw * 1.06, px, postY, pz);
      /* Subtle raised outer corner bevel ribs for fluted architectural silhouette */
      C.addBox('blueTrim', pw * 0.34, ph - 0.14, pw * 1.14, px + sx * pw * 0.24, postY, pz);
      C.addBox('blueTrim', pw * 1.14, ph - 0.14, pw * 0.34, px, postY, pz + sz * pw * 0.24);
      /* Base collar block */
      C.addFrustum('blueTrim', pw * 1.14, pw * 1.14, pw * 1.28, pw * 1.28, 0.12, px, PLAN.baseH + 0.06, pz);
      /* Stepped Doric capital molding under cornice */
      C.addFrustum('blueTrim', pw * 1.32, pw * 1.32, pw * 1.12, pw * 1.12, 0.075, px, PLAN.baseH + ph - 0.02, pz);
      C.addBox('blueTrim', pw * 1.36, 0.045, pw * 1.36, px, PLAN.baseH + ph + 0.038, pz);
    }

    /* 4. All 4 Signboxes (Backlit "POLICE PUBLIC CALL BOX") + 3 Sealed Side/Back Elevations */
    var signY = PLAN.baseH + PLAN.bodyH - PLAN.signH * 0.5 + 0.01;
    var sides = [
      { yaw: 0,             x: 0,   z: hw,  front: true },
      { yaw: Math.PI,       x: 0,   z: -hw, front: false },
      { yaw: Math.PI * 0.5, x: hw,  z: 0,   front: false },
      { yaw: -Math.PI * 0.5,x: -hw, z: 0,   front: false }
    ];

    for (var si = 0; si < sides.length; si++) {
      var s = sides[si];
      var cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
      /* Signbox housing proud of the wall */
      var sbZ = 0.045;
      var sbX = s.x + sbZ * sy;
      var sbPz = s.z + sbZ * cy;
      C.addBox('blueTrim', PLAN.signW + 0.08, PLAN.signH + 0.07, 0.095, sbX, signY, sbPz, 0, s.yaw, 0);
      C.addBox('ironDark', PLAN.signW + 0.02, PLAN.signH + 0.01, 0.075, s.x + 0.062 * sy, signY, s.z + 0.062 * cy, 0, s.yaw, 0);
      /* Backlit glowing sign plate */
      C.addPlane('sign', PLAN.signW, PLAN.signH - 0.008, s.x + 0.104 * sy, signY, s.z + 0.104 * cy, 0, s.yaw, 0);
      /* Projecting top signbox drip-cap hood */
      C.addBox('blueTrim', PLAN.signW + 0.14, 0.042, 0.135, s.x + 0.060 * sy, signY + PLAN.signH * 0.5 + 0.045, s.z + 0.060 * cy, 0, s.yaw, 0);

      /* Sealed side/back elevations: twin sculpted door-style bays + central mullion */
      if (!s.front) {
        var mid = PLAN.divW;
        C.addBox('blueTrim', mid * 1.15, doorH, 0.055, s.x + 0.018 * sy, doorY0 + doorH * 0.5, s.z + 0.018 * cy, 0, s.yaw, 0);
        var halfShift = mid * 0.5 + leafW * 0.5;
        buildDoorLeafGeometry(C, PLAN, leafW, doorH, {
          xOff: s.x - halfShift * cy + 0.010 * sy,
          yOff: doorY0,
          zOff: s.z + halfShift * sy + 0.010 * cy,
          yaw: s.yaw,
          phone: false,
          rightFront: false,
          hingeSide: 0
        });
        buildDoorLeafGeometry(C, PLAN, leafW, doorH, {
          xOff: s.x + halfShift * cy + 0.010 * sy,
          yOff: doorY0,
          zOff: s.z - halfShift * sy + 0.010 * cy,
          yaw: s.yaw,
          phone: false,
          rightFront: false,
          hingeSide: 0
        });
      }
    }

    /* 5. Ornate Stepped Cornice & True 2-Tier Sloped Pyramidal Roof with Hip Ribs */
    var roofY0 = PLAN.baseH + PLAN.bodyH + 0.045;
    /* Lower overhanging cornice slab */
    C.addFrustum('blueTrim', PLAN.bodyW + 0.14, PLAN.bodyW + 0.14, PLAN.bodyW + 0.06, PLAN.bodyW + 0.06, 0.065, 0, roofY0 + 0.032, 0);
    /* Stepped upper roof tier 1 */
    var r1 = PLAN.roof1 + 0.04;
    var r1H = 0.075;
    C.addFrustum('blueMain', r1 - 0.06, r1 - 0.06, r1, r1, r1H, 0, roofY0 + 0.065 + r1H * 0.5, 0);

    /* Sloped lower pyramidal roof skirt */
    var r2 = r1 - 2 * PLAN.inset;
    var pH1 = PLAN.pitchH * 0.62;
    var pY1 = roofY0 + 0.065 + r1H;
    C.addFrustum('blueMain', r2 * 0.72, r2 * 0.72, r2 + 0.04, r2 + 0.04, pH1, 0, pY1 + pH1 * 0.5, 0);

    /* Molded mid-roof step collar */
    var midY = pY1 + pH1;
    C.addBox('blueTrim', r2 * 0.76, 0.030, r2 * 0.76, 0, midY + 0.015, 0);

    /* Upper sloped pyramidal crown */
    var pH2 = PLAN.pitchH * 0.68;
    var pY2 = midY + 0.030;
    var plat = 8.4 * INCH;
    C.addFrustum('blueMain', plat + 0.05, plat + 0.05, r2 * 0.72, r2 * 0.72, pH2, 0, pY2 + pH2 * 0.5, 0);

    /* 4 Flush Diagonal Raised Roof Hip Ribs along the 4 pyramidal roof ridges */
    var rOuterDiag = (r2 + 0.04) * 0.5 * Math.SQRT2;
    var rInnerDiag = (plat + 0.05) * 0.5 * Math.SQRT2;
    var horizRun = rOuterDiag - rInnerDiag;
    var vertRise = (pY2 + pH2) - pY1;
    var ribLen = Math.hypot(horizRun, vertRise);
    var ribPitch = Math.atan2(vertRise, horizRun);
    var rm = (rOuterDiag + rInnerDiag) * 0.5;
    var midRibY = pY1 + vertRise * 0.5 + 0.008;
    for (var ri = 0; ri < 4; ri++) {
      var ra = ri * Math.PI * 0.5 + Math.PI * 0.25;
      C.addBox('blueTrim', 0.040, 0.032, ribLen,
        Math.sin(ra) * rm, midRibY, Math.cos(ra) * rm,
        ribPitch, ra, 0);
    }

    /* Square Iron-Trimmed Lantern Pedestal Base (flush with roof crown) */
    var capTop = pY2 + pH2;
    C.addFrustum('ironDark', plat - 0.02, plat - 0.02, plat + 0.06, plat + 0.06, 0.046, 0, capTop + 0.023, 0);

    var n = C.commitTo(shell, mats, 'glxTardis357_shell');
    return { drawCalls: n, lampY0: capTop + 0.046 };
  }

  /* ---------- Build Openable Front Door Leaves (Exact Pivot Preserved!) ---------- */
  function buildFrontLeaf(THREE, leafGroup, PLAN, mats, isLeft) {
    var C = createCollector(THREE);
    var pw = PLAN.postW;
    var leafW = (PLAN.bodyW - 2 * pw - PLAN.divW) * 0.5;
    var doorH = PLAN.doorH;
    /* Hinge is at x = 0 of leafGroup:
       left leaf extends +X from 0 to +leafW (center at +leafW/2)
       right leaf extends -X from 0 to -leafW (center at -leafW/2) */
    buildDoorLeafGeometry(C, PLAN, leafW, doorH, {
      xOff: isLeft ? (leafW * 0.5) : (-leafW * 0.5),
      yOff: 0,
      zOff: 0.012,
      yaw: 0,
      phone: isLeft,
      rightFront: !isLeft,
      hingeSide: isLeft ? -1 : 1
    });
    return C.commitTo(leafGroup, mats, isLeft ? 'glxTardis357_leafL' : 'glxTardis357_leafR');
  }

  /* ---------- Build Sculpted Fresnel-Lens Wrought-Iron Roof Lantern ---------- */
  function buildHeroLamp(THREE, lampGroup, PLAN, mats) {
    var C = createCollector(THREE);
    var INCH = PLAN.INCH;
    var lampH = 9.0 * INCH;
    var lampW = 5.6 * INCH;
    var rGlass = lampW * 0.44;
    var gh = lampH * 0.68;
    var glassY = 0.042 + gh * 0.5;

    /* Molded iron & brass base collar */
    C.addCyl('ironDark', lampW * 0.58, lampW * 0.64, 0.036, 8, 0, 0.018, 0);
    C.addTorus('brass', lampW * 0.52, 0.010, 8, 20, 0, 0.038, 0, Math.PI * 0.5, 0, 0);

    /* Fresnel-ribbed glowing glass cylinder + horizontal prism rings */
    C.addCyl('lampGlass', rGlass, rGlass, gh, 16, 0, glassY, 0);
    for (var fi = -1; fi <= 1; fi++) {
      C.addTorus('lampGlass', rGlass + 0.008, 0.009, 8, 20, 0, glassY + fi * (gh * 0.27), 0, Math.PI * 0.5, 0, 0);
    }

    /* 4 Slender Wrought-Iron Cage Stanchions + Upper Brass Rim */
    var stR = lampW * 0.52;
    for (var si = 0; si < 4; si++) {
      var sa = si * Math.PI * 0.5 + Math.PI * 0.25;
      C.addCyl('ironDark', 0.010, 0.012, gh + 0.025, 8, Math.sin(sa) * stR, glassY, Math.cos(sa) * stR);
    }
    var capY0 = 0.042 + gh;
    C.addTorus('brass', lampW * 0.54, 0.010, 8, 20, 0, capY0 + 0.006, 0, Math.PI * 0.5, 0, 0);

    /* Tiered Pagoda/Conical Wrought-Iron Lantern Roof Cap + Finial Spire */
    C.addFrustum('ironDark', lampW * 0.92, lampW * 0.92, lampW * 1.18, lampW * 1.18, 0.034, 0, capY0 + 0.025, 0);
    C.addCyl('ironDark', lampW * 0.14, lampW * 0.54, lampH * 0.24, 8, 0, capY0 + 0.042 + lampH * 0.12, 0);
    var finY = capY0 + 0.042 + lampH * 0.24;
    C.addCyl('brass', 0.012, 0.026, 0.035, 10, 0, finY + 0.016, 0);
    C.addSphere('brass', 0.022, 10, 8, 0, finY + 0.046, 0);
    C.addCyl('ironDark', 0.003, 0.012, 0.055, 8, 0, finY + 0.085, 0);

    return C.commitTo(lampGroup, mats, 'glxTardis357_lamp');
  }

  /* ---------- Upgrade Live tardis1261 In-Place (Zero Destruction, Full Hook Preservation) ---------- */
  function hideOldChildren(group, keepSet) {
    for (var i = 0; i < group.children.length; i++) {
      var ch = group.children[i];
      if (!ch) continue;
      if (ch.userData && ch.userData.glxTardis357) continue;
      if (ch.isLight) continue;
      if (keepSet && keepSet[ch.name]) continue;
      ch.visible = false;
    }
  }

  function defaultPlan() {
    var HW = 0.85;
    var INCH = (2 * HW) / 55;
    return {
      INCH: INCH,
      baseW: 60.5 * INCH, bodyW: 55 * INCH, bodyH: 92 * INCH,
      postW: 5 * INCH, postH: 84 * INCH, doorH: 82.125 * INCH, divW: 1.75 * INCH,
      winW: 15.0 * INCH, winH: 17.75 * INCH, paneGap: 0.9 * INCH,
      panelW: 15.0 * INCH, panelH: 16.75 * INCH,
      phoneW: 11.25 * INCH, phoneH: 13.375 * INCH,
      signH: 6.75 * INCH, signW: 43.5 * INCH,
      roof1: 45.75 * INCH, inset: 3.375 * INCH, pitchH: 4.375 * INCH,
      baseH: 8.0 * INCH
    };
  }

  function upgradeShell(THREE, shell, PLAN) {
    if (!THREE || !shell || shell.userData.__glxTardis357Done) return 0;
    var mats = getMaterials(THREE);
    var plan = PLAN || defaultPlan();

    var leafL = shell.getObjectByName('leafL1261');
    var leafR = shell.getObjectByName('leafR1261');
    var lamp  = shell.getObjectByName('lamp1261');
    var div   = shell.getObjectByName('doorDivider1261');

    /* Hide legacy flat boxes & any glxPerf350Tardis merge of the old flat boxes */
    hideOldChildren(shell, { leafL1261: 1, leafR1261: 1, lamp1261: 1, doorDivider1261: 1 });
    if (div && div.material) {
      div.material = mats.blueTrim;
    }

    var dc = 0;
    var res = buildShellBody(THREE, shell, plan, mats);
    dc += res.drawCalls;

    if (leafL) {
      hideOldChildren(leafL, null);
      dc += buildFrontLeaf(THREE, leafL, plan, mats, true);
    }
    if (leafR) {
      hideOldChildren(leafR, null);
      dc += buildFrontLeaf(THREE, leafR, plan, mats, false);
    }
    if (lamp) {
      hideOldChildren(lamp, null);
      lamp.position.y = res.lampY0;
      dc += buildHeroLamp(THREE, lamp, plan, mats);
    }

    /* Mark done for both our script and glx-perf-350 so it never re-merges our PBR meshes */
    shell.userData.__glxTardis357Done = 1;
    shell.userData.__p350Done = 1;

    /* Freeze matrixAutoUpdate on our new static shell meshes for v1.2.356 CPU savings
       (leaving leafL1261, leafR1261, lamp1261 dynamic so doors & lamp animate freely!) */
    try {
      shell.updateMatrixWorld(true);
      for (var i = 0; i < shell.children.length; i++) {
        var c = shell.children[i];
        if (c && c.userData && c.userData.glxTardis357) {
          c.matrixAutoUpdate = false;
        }
      }
    } catch (_) {}

    API.upgraded++;
    API.drawCalls = dc;
    return dc;
  }

  function upgradeAll() {
    if (isOff()) return 0;
    var THREE = W.THREE;
    if (!THREE) return 0;
    var count = 0;
    try {
      var U61 = W.__tbox1261;
      if (U61 && U61._shell && !U61._shell.userData.__glxTardis357Done) {
        if (upgradeShell(THREE, U61._shell, U61.PLAN) > 0) count++;
      } else if (W.scene && typeof W.scene.getObjectByName === 'function') {
        var sh = W.scene.getObjectByName('tardis1261');
        if (sh && !sh.userData.__glxTardis357Done) {
          if (upgradeShell(THREE, sh, U61 && U61.PLAN) > 0) count++;
        }
      }
    } catch (e) {
      API.err = String(e);
    }
    return count;
  }

  /* ---------- Standalone Preview Builder for QA & Visual Inspection ---------- */
  function buildPreview(opts) {
    var THREE = W.THREE;
    if (!THREE) return null;
    opts = opts || {};
    var PLAN = defaultPlan();
    var mats = getMaterials(THREE);

    var root = new THREE.Group();
    root.name = 'tardis1261';
    var res = buildShellBody(THREE, root, PLAN, mats);

    var pw = PLAN.postW;
    var leafW = (PLAN.bodyW - 2 * pw - PLAN.divW) * 0.5;
    var doorY0 = PLAN.baseH;
    var frontZ = PLAN.bodyW * 0.5;

    var div = new THREE.Mesh(new THREE.BoxGeometry(PLAN.divW, PLAN.doorH, 0.052), mats.blueTrim);
    div.name = 'doorDivider1261';
    div.position.set(0, doorY0 + PLAN.doorH * 0.5, frontZ + 0.012);
    root.add(div);

    var leafL = new THREE.Group();
    leafL.name = 'leafL1261';
    leafL.position.set(-(PLAN.divW * 0.5 + leafW), doorY0, frontZ);
    if (opts.openLeft) leafL.rotation.y = -opts.openLeft;
    root.add(leafL);
    var dcL = buildFrontLeaf(THREE, leafL, PLAN, mats, true);

    var leafR = new THREE.Group();
    leafR.name = 'leafR1261';
    leafR.position.set(PLAN.divW * 0.5 + leafW, doorY0, frontZ);
    if (opts.openRight) leafR.rotation.y = opts.openRight;
    root.add(leafR);
    var dcR = buildFrontLeaf(THREE, leafR, PLAN, mats, false);

    var lamp = new THREE.Group();
    lamp.name = 'lamp1261';
    lamp.position.set(0, res.lampY0, 0);
    root.add(lamp);
    var dcLamp = buildHeroLamp(THREE, lamp, PLAN, mats);

    root.userData.drawCalls = res.drawCalls + dcL + dcR + dcLamp + 1;
    return root;
  }

  API.upgradeAll = upgradeAll;
  API.buildPreview = buildPreview;
  API.stats = function () {
    return {
      ver: API.ver,
      on: API.on,
      off: API.off,
      upgraded: API.upgraded,
      drawCalls: API.drawCalls,
      err: API.err
    };
  };

  /* Bounded lightweight boot poll (cleared immediately on upgrade, ZERO rAF, ZERO render wrap) */
  if (typeof W.setInterval === 'function') {
    var ticks = 0;
    var timer = W.setInterval(function () {
      ticks++;
      if (isOff() || upgradeAll() > 0 || ticks >= 40) {
        W.clearInterval(timer);
      }
    }, 350);
  }
})(typeof window !== 'undefined' ? window : globalThis);
