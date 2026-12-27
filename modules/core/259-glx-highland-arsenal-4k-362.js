
(function glxHighlandArsenal4k362(WIN) {
  'use strict';
  if (!WIN || (WIN.__arsenal362 && WIN.__arsenal362.__v === 362)) return;

  function isOff() {
    try { if (WIN.__noArsenal362) return true; } catch (_) {}
    try {
      var s = (WIN.location && WIN.location.search) || '';
      if (/[?&]noArsenal362(=1)?(&|$)/i.test(s)) return true;
    } catch (_) {}
    try {
      if (WIN.localStorage && WIN.localStorage.getItem('glen_noarsenal362') === '1') return true;
    } catch (_) {}
    return false;
  }

  var S = {
    v: 362, on: 0, off: 0, active: 0, activeKind: '', activeTier: '', activeId: 0,
    built: 0, swaps: 0, hiddenOld: 0, restored: 0, drawCallsMax: 0, texCount: 0,
    gripFound: 0, sceneHooked: 0, addHooked: 0, ticks: 0, err: null
  };

  var API = WIN.__arsenal362 = {
    __v: 362,
    stats: function () {
      return {
        v: S.v, on: S.on, off: isOff() ? 1 : 0, active: S.active, activeKind: S.activeKind,
        activeTier: S.activeTier, activeId: S.activeId, built: S.built, swaps: S.swaps,
        hiddenOld: S.hiddenOld, restored: S.restored, drawCallsMax: S.drawCallsMax,
        texCount: S.texCount, gripFound: S.gripFound, sceneHooked: S.sceneHooked,
        addHooked: S.addHooked, err: S.err
      };
    },
    upgradeAll: function () { try { return sync(); } catch (e) { ERR('upgradeAll', e); return 0; } },
    buildPreview: function (kind, tier) { try { return buildPreview(kind, tier); } catch (e) { ERR('preview', e); return null; } },
    classify: function (id) { return classify(id); }
  };

  function ERR(where, e) {
    if (!S.err) S.err = where + ': ' + String((e && (e.message || e)) || e).slice(0, 200);
  }
  function T3() { return WIN.THREE || (typeof THREE !== 'undefined' ? THREE : null); }

  /* ===================== ITEM CLASSIFICATION (exact v1.2.360 IDs) ===================== */
  var KIND_BY_ID = {
    40: 'pick', 41: 'pick', 92: 'pick', 96: 'pick', 124: 'pick', 264: 'pick', 760: 'pick', 761: 'pick',
    44: 'axe', 45: 'axe', 93: 'axe', 97: 'axe', 125: 'axe', 265: 'axe',
    42: 'sword', 43: 'sword', 94: 'sword', 98: 'sword', 126: 'sword', 266: 'sword', 217: 'sword',
    185: 'claymore',
    100: 'shovel', 101: 'shovel', 102: 'shovel', 103: 'shovel', 127: 'shovel', 267: 'shovel',
    67: 'torch', 257: 'torch', 216: 'lantern'
  };
  var TIER_BY_ID = {
    40: 'wood', 44: 'wood', 42: 'wood', 100: 'wood',
    41: 'stone', 45: 'stone', 43: 'stone', 101: 'stone',
    96: 'gold', 97: 'gold', 98: 'gold', 103: 'gold',
    124: 'diamond', 125: 'diamond', 126: 'diamond', 127: 'diamond',
    264: 'cobalt', 265: 'cobalt', 266: 'cobalt', 267: 'cobalt',
    760: 'crystalblue', 761: 'crystalpurple',
    217: 'silver', 185: 'steel'
  };

  function getName(id) {
    try {
      if (typeof NAMES !== 'undefined' && NAMES && NAMES[id]) return String(NAMES[id]);
      if (WIN.NAMES && WIN.NAMES[id]) return String(WIN.NAMES[id]);
    } catch (_) {}
    return '';
  }

  function classify(id) {
    id = +id || 0;
    if (!id) return null;
    var nm = getName(id).toLowerCase();
    if (nm.indexOf('bat') >= 0) return null;
    var kind = KIND_BY_ID[id] || '';
    if (!kind && nm) {
      if (nm.indexOf('crossbow') >= 0) kind = '';
      else if (/\b(long|short|recurve|hunting|yew)?\s?bow\b/.test(nm) && nm.indexOf('bo' + 'wl') < 0 && nm.indexOf('elbow') < 0 && nm.indexOf('rainbow') < 0) kind = 'bow';
      else if (nm.indexOf('pickaxe') >= 0 || nm.indexOf('pick axe') >= 0) kind = 'pick';
      else if (/\baxe\b|hatchet/.test(nm)) kind = 'axe';
      else if (nm.indexOf('claymore') >= 0) kind = 'claymore';
      else if (nm.indexOf('sword') >= 0) kind = 'sword';
      else if (nm.indexOf('shovel') >= 0 || nm.indexOf('spade') >= 0) kind = 'shovel';
      else if (nm.indexOf('lantern') >= 0 && nm.indexOf('held') >= 0) kind = 'lantern';
      else if (nm.indexOf('torch') >= 0) kind = 'torch';
    }
    if (!kind) return null;
    var tier = TIER_BY_ID[id] || '';
    if (!tier) {
      if (nm.indexOf('wood') >= 0) tier = 'wood';
      else if (nm.indexOf('stone') >= 0 || nm.indexOf('flint') >= 0) tier = 'stone';
      else if (nm.indexOf('gold') >= 0) tier = 'gold';
      else if (nm.indexOf('diamond') >= 0) tier = 'diamond';
      else if (nm.indexOf('cobalt') >= 0 || nm.indexOf('lazurite') >= 0) tier = 'cobalt';
      else if (nm.indexOf('silver') >= 0) tier = 'silver';
      else tier = (kind === 'bow') ? 'yew' : (kind === 'torch' || kind === 'lantern') ? 'iron' : 'iron';
    }
    if (kind === 'claymore') tier = 'steel';
    return { kind: kind, tier: tier, id: id };
  }

  function getSelId() {
    try { if (typeof selId !== 'undefined') return +selId || 0; } catch (_) {}
    try { return +WIN.selId || 0; } catch (_) {}
    return 0;
  }
  function getHeld() {
    try { if (typeof held !== 'undefined' && held) return held; } catch (_) {}
    try { return (WIN.__fpLegacy && WIN.__fpLegacy.held) || WIN.held || null; } catch (_) {}
    return null;
  }

  /* ===================== PROCEDURAL TEXTURES (cached, shared) ===================== */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mkCanvas(w, h) {
    var c = WIN.document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function mkTex(T, canvas, rx, ry) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = T.RepeatWrapping; t.wrapT = T.RepeatWrapping;
    if (rx || ry) t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 4;
    t.needsUpdate = true;
    S.texCount++;
    return t;
  }
  function noiseFill(g, W, H, R, n, alpha, light, dark) {
    for (var i = 0; i < n; i++) {
      var v = R();
      g.fillStyle = v > 0.5 ? light : dark;
      g.globalAlpha = alpha * (0.4 + R() * 0.6);
      var s = 1 + R() * 2.2;
      g.fillRect(R() * W, R() * H, s, s);
    }
    g.globalAlpha = 1;
  }

  var TEX = null;
  function textures(T) {
    if (TEX) return TEX;
    TEX = {};
    var R, c, g, i, x, y;

    // 1024 forged steel: hammer planishing marks + flowing Damascus bands
    c = mkCanvas(1024, 1024); g = c.getContext('2d'); R = mulberry32(36201);
    g.fillStyle = '#b9bec4'; g.fillRect(0, 0, 1024, 1024);
    for (i = 0; i < 46; i++) {
      y = i * 22.5 + R() * 6;
      g.beginPath();
      g.strokeStyle = (i % 2) ? 'rgba(92,98,106,0.34)' : 'rgba(232,236,240,0.30)';
      g.lineWidth = 3 + R() * 6;
      g.moveTo(0, y);
      for (x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.012 + i * 0.7) * 9 + Math.sin(x * 0.031 + i) * 3);
      g.stroke();
    }
    for (i = 0; i < 520; i++) {
      x = R() * 1024; y = R() * 1024;
      var rr = 9 + R() * 20;
      var grd = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, rr * 0.1, x, y, rr);
      grd.addColorStop(0, 'rgba(255,255,255,0.20)');
      grd.addColorStop(0.7, 'rgba(150,155,162,0.05)');
      grd.addColorStop(1, 'rgba(70,74,80,0.22)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill();
    }
    noiseFill(g, 1024, 1024, R, 9000, 0.10, '#ffffff', '#3a3e44');
    TEX.steelMap = mkTex(T, c, 1, 1);

    c = mkCanvas(1024, 1024); g = c.getContext('2d'); R = mulberry32(36202);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 1024);
    for (i = 0; i < 520; i++) {
      x = R() * 1024; y = R() * 1024;
      var rb = 9 + R() * 20;
      var gb = g.createRadialGradient(x, y, rb * 0.1, x, y, rb);
      gb.addColorStop(0, 'rgba(215,215,215,0.85)');
      gb.addColorStop(1, 'rgba(70,70,70,0.55)');
      g.fillStyle = gb;
      g.beginPath(); g.arc(x, y, rb, 0, Math.PI * 2); g.fill();
    }
    for (i = 0; i < 46; i++) {
      y = i * 22.5;
      g.strokeStyle = (i % 2) ? 'rgba(40,40,40,0.35)' : 'rgba(220,220,220,0.30)';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, y);
      for (x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.012 + i * 0.7) * 9);
      g.stroke();
    }
    noiseFill(g, 1024, 1024, R, 7000, 0.12, '#ffffff', '#000000');
    TEX.steelBump = mkTex(T, c, 1, 1);

    // 512 ash / yew wood grain
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36203);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 70; i++) {
      x = R() * 512;
      g.strokeStyle = R() > 0.45 ? 'rgba(120,110,95,0.30)' : 'rgba(70,60,50,0.26)';
      g.lineWidth = 0.8 + R() * 2.6;
      g.beginPath(); g.moveTo(x, 0);
      for (y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 4 + Math.sin(y * 0.071 + i * 2) * 1.5, y);
      g.stroke();
    }
    for (i = 0; i < 5; i++) {
      x = 40 + R() * 430; y = R() * 512;
      for (var k = 1; k < 7; k++) {
        g.strokeStyle = 'rgba(60,50,40,' + (0.28 - k * 0.03) + ')';
        g.lineWidth = 1.4;
        for (var e2 = 0; e2 < 20; e2++) { var ea = e2 / 20 * Math.PI * 2, eb = (e2 + 1) / 20 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(ea) * k * 3.2, y + Math.sin(ea) * k * 9); g.lineTo(x + Math.cos(eb) * k * 3.2, y + Math.sin(eb) * k * 9); g.stroke(); }
      }
    }
    noiseFill(g, 512, 512, R, 2500, 0.08, '#ffffff', '#555555');
    TEX.woodMap = mkTex(T, c, 1, 2);
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36204);
    g.fillStyle = '#909090'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 70; i++) {
      x = R() * 512;
      g.strokeStyle = R() > 0.5 ? 'rgba(40,40,40,0.55)' : 'rgba(230,230,230,0.35)';
      g.lineWidth = 0.8 + R() * 2.4;
      g.beginPath(); g.moveTo(x, 0);
      for (y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 4, y);
      g.stroke();
    }
    TEX.woodBump = mkTex(T, c, 1, 2);

    // 512 stitched dark leather
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36205);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 900; i++) {
      x = R() * 512; y = R() * 512;
      g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.16)';
      g.lineWidth = 0.8;
      g.beginPath(); g.arc(x, y, 1.5 + R() * 3.5, R() * 6, R() * 6 + 2); g.stroke();
    }
    // diagonal wrap seams with saddle stitching
    for (i = -4; i < 12; i++) {
      var off = i * 64;
      g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(off, 0); g.lineTo(off + 512, 512); g.stroke();
      g.strokeStyle = 'rgba(235,215,170,0.75)'; g.lineWidth = 2.0;
      for (var d = 0; d < 512; d += 14) {
        g.beginPath(); g.moveTo(off + d + 4, d - 3); g.lineTo(off + d + 11, d + 4); g.stroke();
      }
    }
    TEX.leatherMap = mkTex(T, c, 2, 1);
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36206);
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 900; i++) {
      x = R() * 512; y = R() * 512;
      g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.35)';
      g.lineWidth = 0.9;
      g.beginPath(); g.arc(x, y, 1.5 + R() * 3.5, 0, 4); g.stroke();
    }
    for (i = -4; i < 12; i++) {
      var off2 = i * 64;
      g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(off2, 0); g.lineTo(off2 + 512, 512); g.stroke();
    }
    TEX.leatherBump = mkTex(T, c, 2, 1);

    // 512 antique brass / dark iron fittings: brushed lines + patina
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36207);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 260; i++) {
      y = R() * 512;
      g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(60,50,30,0.18)';
      g.lineWidth = 0.6 + R() * 1.2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (R() - 0.5) * 3); g.stroke();
    }
    for (i = 0; i < 40; i++) {
      x = R() * 512; y = R() * 512;
      var rp = 6 + R() * 22;
      var gp = g.createRadialGradient(x, y, 1, x, y, rp);
      gp.addColorStop(0, 'rgba(70,80,60,0.22)');
      gp.addColorStop(1, 'rgba(70,80,60,0)');
      g.fillStyle = gp; g.beginPath(); g.arc(x, y, rp, 0, 6.3); g.fill();
    }
    noiseFill(g, 512, 512, R, 3000, 0.08, '#ffffff', '#333333');
    TEX.metalMap = mkTex(T, c, 1, 1);
    c = mkCanvas(512, 512); g = c.getContext('2d'); R = mulberry32(36208);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
    for (i = 0; i < 260; i++) {
      y = R() * 512;
      g.strokeStyle = R() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)';
      g.lineWidth = 0.6 + R() * 1.2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (R() - 0.5) * 3); g.stroke();
    }
    TEX.metalBump = mkTex(T, c, 1, 1);
    return TEX;
  }

  /* ===================== MATERIALS ===================== */
  var MATS = null;
  var TIER_HEAD = {
    wood:         { col: 0xb08a55, spec: 0x2a2014, shin: 18, bump: 0.05 },
    stone:        { col: 0x8d8a80, spec: 0x222222, shin: 10, bump: 0.09 },
    iron:         { col: 0xa9aeb4, spec: 0x888888, shin: 62, bump: 0.035 },
    steel:        { col: 0xc9ced4, spec: 0xaaaaaa, shin: 90, bump: 0.03 },
    silver:       { col: 0xe2e6ea, spec: 0xcccccc, shin: 100, bump: 0.02 },
    gold:         { col: 0xe0b24a, spec: 0xffe0a0, shin: 80, bump: 0.03 },
    diamond:      { col: 0x9fe3ee, spec: 0xdfffff, shin: 110, bump: 0.025 },
    cobalt:       { col: 0x4f6fc4, spec: 0x99aaff, shin: 80, bump: 0.03 },
    crystalblue:  { col: 0x5fb8ff, spec: 0xccf0ff, shin: 120, bump: 0.02 },
    crystalpurple:{ col: 0xa878e6, spec: 0xe8d0ff, shin: 120, bump: 0.02 }
  };
  var TIER_TRIM = {
    wood: 0x6b5a40, stone: 0x5d5648, iron: 0x3e4044, steel: 0xb08a3e, silver: 0xb9bec6,
    gold: 0xc99a3a, diamond: 0xc8d4d8, cobalt: 0x8f7840, crystalblue: 0xb08a3e, crystalpurple: 0xb08a3e
  };

  function phong(T, o) {
    var m = new T.MeshPhongMaterial(o);
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__arsenal362 = 1;
    return m;
  }

  function materials(T) {
    if (MATS) return MATS;
    var tx = textures(T);
    MATS = { head: {}, trim: {} };
    MATS.wood = phong(T, { color: 0xa47a48, map: tx.woodMap, bumpMap: tx.woodBump, bumpScale: 0.035, specular: 0x2a2018, shininess: 14 });
    MATS.yew = phong(T, { color: 0xb5763c, map: tx.woodMap, bumpMap: tx.woodBump, bumpScale: 0.03, specular: 0x3a2a18, shininess: 22 });
    MATS.char = phong(T, { color: 0x3a2a20, map: tx.woodMap, bumpMap: tx.woodBump, bumpScale: 0.06, specular: 0x111111, shininess: 6 });
    MATS.leather = phong(T, { color: 0x4a2c1c, map: tx.leatherMap, bumpMap: tx.leatherBump, bumpScale: 0.05, specular: 0x2a1a10, shininess: 16 });
    MATS.leatherLight = phong(T, { color: 0x6e4528, map: tx.leatherMap, bumpMap: tx.leatherBump, bumpScale: 0.05, specular: 0x2a1a10, shininess: 16 });
    MATS.horn = phong(T, { color: 0x2a221c, map: tx.leatherMap, bumpMap: tx.leatherBump, bumpScale: 0.02, specular: 0x555045, shininess: 50 });
    MATS.brass = phong(T, { color: 0xc49a45, map: tx.metalMap, bumpMap: tx.metalBump, bumpScale: 0.02, specular: 0xffe2a0, shininess: 80 });
    MATS.iron = phong(T, { color: 0x4a4c50, map: tx.metalMap, bumpMap: tx.metalBump, bumpScale: 0.04, specular: 0x666666, shininess: 40 });
    MATS.linen = phong(T, { color: 0xe6dcc0, specular: 0x222222, shininess: 6 });
    MATS.fletchA = phong(T, { color: 0xd8d2c4, specular: 0x111111, shininess: 4, side: T.DoubleSide });
    MATS.fletchB = phong(T, { color: 0x7a2a22, specular: 0x111111, shininess: 4, side: T.DoubleSide });
    MATS.ember = phong(T, { color: 0xff7a22, emissive: 0xff5a10, emissiveIntensity: 0.9, specular: 0x000000, shininess: 2 });
    MATS.flameOuter = phong(T, { color: 0xff6a12, emissive: 0xff4e08, emissiveIntensity: 1.0, transparent: true, opacity: 0.82, depthWrite: false, specular: 0x000000, shininess: 1 });
    MATS.flameInner = phong(T, { color: 0xffc24a, emissive: 0xffa828, emissiveIntensity: 1.0, transparent: true, opacity: 0.92, depthWrite: false, specular: 0x000000, shininess: 1 });
    MATS.glowPane = phong(T, { color: 0xffc46a, emissive: 0xffa63a, emissiveIntensity: 0.85, transparent: true, opacity: 0.7, specular: 0x222222, shininess: 30 });
    return MATS;
  }

  function headMat(T, tier) {
    var M = materials(T), tx = textures(T);
    if (M.head[tier]) return M.head[tier];
    var p = TIER_HEAD[tier] || TIER_HEAD.iron;
    var wooden = tier === 'wood' || tier === 'stone';
    M.head[tier] = phong(T, {
      color: p.col,
      map: wooden ? tx.woodMap : tx.steelMap,
      bumpMap: wooden ? tx.woodBump : tx.steelBump,
      bumpScale: p.bump, specular: p.spec, shininess: p.shin
    });
    return M.head[tier];
  }
  function trimMat(T, tier) {
    var M = materials(T), tx = textures(T);
    if (M.trim[tier]) return M.trim[tier];
    var c = TIER_TRIM[tier] || 0x3e4044;
    M.trim[tier] = phong(T, { color: c, map: tx.metalMap, bumpMap: tx.metalBump, bumpScale: 0.03, specular: 0x999080, shininess: 60 });
    return M.trim[tier];
  }

  /* ===================== GEOMETRY HELPERS ===================== */
  function Bags() { this.order = []; this.map = {}; }
  Bags.prototype.push = function (mat, geo) {
    var idx = this.order.indexOf(mat);
    if (idx < 0) { idx = this.order.length; this.order.push(mat); this.map[idx] = []; }
    this.map[idx].push(geo);
  };

  var _m4, _q, _e, _p, _s;
  function xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    if (!_m4) { _m4 = new T.Matrix4(); _q = new T.Quaternion(); _e = new T.Euler(); _p = new T.Vector3(); _s = new T.Vector3(); }
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ');
    _q.setFromEuler(_e);
    _p.set(x || 0, y || 0, z || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    _m4.compose(_p, _q, _s);
    geo.applyMatrix4(_m4);
    return geo;
  }
  function put(T, bags, mat, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    bags.push(mat, xform(T, geo, x, y, z, rx, ry, rz, sx, sy, sz));
  }

  function mergeGeos(T, list) {
    var clean = [], total = 0, i;
    for (i = 0; i < list.length; i++) {
      var g = list[i];
      if (!g) continue;
      var ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes || !ng.attributes.position) continue;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      var cnt = ng.attributes.position.count;
      if (!ng.attributes.uv) ng.setAttribute('uv', new T.BufferAttribute(new Float32Array(cnt * 2), 2));
      var tint = g.__tint || ng.__tint || [1, 1, 1];
      var colArr = new Float32Array(cnt * 3);
      for (var ci = 0; ci < cnt; ci++) { colArr[ci * 3] = tint[0]; colArr[ci * 3 + 1] = tint[1]; colArr[ci * 3 + 2] = tint[2]; }
      ng.setAttribute('color', new T.BufferAttribute(colArr, 3));
      total += cnt;
      clean.push(ng);
    }
    if (!clean.length) return null;
    var pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2), col = new Float32Array(total * 3), off = 0;
    for (i = 0; i < clean.length; i++) {
      var c = clean[i];
      pos.set(c.attributes.position.array, off * 3);
      nrm.set(c.attributes.normal.array, off * 3);
      uv.set(c.attributes.uv.array, off * 2);
      col.set(c.attributes.color.array, off * 3);
      off += c.attributes.position.count;
    }
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(nrm, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2));
    out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  }

  // Loft closed cross-sections. rings: array of arrays of [x,y,z]; all same length.
  function loft(T, rings, capStart, capEnd) {
    var n = rings[0].length, R = rings.length;
    var pos = [], uv = [], i, j;
    function tri(a, b, c, ua, ub, uc) {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
    for (i = 0; i < R - 1; i++) {
      for (j = 0; j < n; j++) {
        var j2 = (j + 1) % n;
        var a = rings[i][j], b = rings[i][j2], c = rings[i + 1][j2], d = rings[i + 1][j];
        var u0 = j / n, u1 = (j + 1) / n, v0 = i / (R - 1), v1 = (i + 1) / (R - 1);
        tri(a, d, c, [u0, v0], [u0, v1], [u1, v1]);
        tri(a, c, b, [u0, v0], [u1, v1], [u1, v0]);
      }
    }
    function cap(ring, flip) {
      var cx = 0, cy = 0, cz = 0;
      for (var k = 0; k < n; k++) { cx += ring[k][0]; cy += ring[k][1]; cz += ring[k][2]; }
      var ctr = [cx / n, cy / n, cz / n];
      for (var q = 0; q < n; q++) {
        var q2 = (q + 1) % n;
        if (flip) tri(ctr, ring[q2], ring[q], [0.5, 0.5], [0, 0], [1, 0]);
        else tri(ctr, ring[q], ring[q2], [0.5, 0.5], [0, 0], [1, 0]);
      }
    }
    if (capStart) cap(rings[0], true);
    if (capEnd) cap(rings[R - 1], false);
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.computeVertexNormals();
    return g;
  }

  // Diamond-section blade along +Y with central fuller grooves on both faces.
  // st: [{y, w (half width along Z), t (half thickness along X)}]
  function bladeGeo(T, st, fuller) {
    var rings = [];
    for (var i = 0; i < st.length; i++) {
      var s = st[i], w = s.w, t = s.t, y = s.y;
      var f = fuller == null ? 1 : fuller;
      rings.push([
        [0, y, w],
        [t * 0.62, y, w * 0.50],
        [t * 0.50, y, w * 0.30],
        [t * 0.34 * f, y, w * 0.12],
        [t * 0.34 * f, y, -w * 0.12],
        [t * 0.50, y, -w * 0.30],
        [t * 0.62, y, -w * 0.50],
        [0, y, -w],
        [-t * 0.62, y, -w * 0.50],
        [-t * 0.50, y, -w * 0.30],
        [-t * 0.34 * f, y, -w * 0.12],
        [-t * 0.34 * f, y, w * 0.12],
        [-t * 0.50, y, w * 0.30],
        [-t * 0.62, y, w * 0.50]
      ]);
    }
    return loft(T, rings, true, true);
  }

  // Sweep an elliptical/rounded-rect section along a polyline in the YZ plane (x = lateral).
  function sweepYZ(T, path, sides, flat) {
    var rings = [];
    for (var i = 0; i < path.length; i++) {
      var p = path[i];
      var p0 = path[Math.max(0, i - 1)], p1 = path[Math.min(path.length - 1, i + 1)];
      var ty = p1[0] - p0[0], tz = p1[1] - p0[1];
      var L = Math.hypot(ty, tz) || 1; ty /= L; tz /= L;
      // normal in YZ perpendicular to tangent
      var ny = -tz, nz = ty;
      var ring = [];
      for (var k = 0; k < sides; k++) {
        var a = (k / sides) * Math.PI * 2;
        var lx = Math.cos(a) * p[2];
        var ln = Math.sin(a) * p[3];
        if (flat) { lx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55) * p[2]; }
        ring.push([(p[4] || 0) + lx, p[0] + ny * ln, p[1] + nz * ln]);
      }
      rings.push(ring);
    }
    return loft(T, rings, true, true);
  }

  function tube(T, r0, r1, h, seg) { return new T.CylinderGeometry(r0, r1, h, seg || 16); }

  function bucketOf(T, mat) {
    var M = materials(T);
    if (mat === M.flameOuter || mat === M.flameInner || mat === M.glowPane) return 'flame';
    if (mat === M.ember) return 'ember';
    if (mat === M.wood || mat === M.yew || mat === M.char || mat === M.leather || mat === M.leatherLight ||
        mat === M.horn || mat === M.linen || mat === M.fletchA || mat === M.fletchB) return 'organic';
    // wood / stone tier heads read better on the wood grain map
    if (mat === M.head.wood || mat === M.head.stone) return 'organic';
    return 'metal';
  }

  function bagsToGroup(T, bags, name) {
    var M = materials(T), tx = textures(T);
    var grp = new T.Group();
    grp.name = name;
    var buckets = { organic: [], metal: [], ember: [], flame: [] };
    for (var i = 0; i < bags.order.length; i++) {
      var mat = bags.order[i];
      var b = bucketOf(T, mat);
      var list = bags.map[i];
      var c = mat.color;
      // flame keeps its own colour; other buckets tint a white base material per part
      var tint = (b === 'flame' || b === 'ember') ? [1, 1, 1] : [c.r, c.g, c.b];
      // lift dark leathers/irons slightly so vertex tint x texture stays readable
      for (var j = 0; j < list.length; j++) {
        list[j].__tint = tint;
        buckets[b].push(list[j]);
      }
    }
    if (!M.vcOrganic) {
      M.vcOrganic = phong(T, { color: 0xffffff, vertexColors: true, map: tx.woodMap, bumpMap: tx.woodBump, bumpScale: 0.04, specular: 0x333333, shininess: 18 });
      M.vcMetal = phong(T, { color: 0xffffff, vertexColors: true, map: tx.steelMap, bumpMap: tx.steelBump, bumpScale: 0.03, specular: 0xbbbbbb, shininess: 80 });
    }
    var order = [['organic', M.vcOrganic], ['metal', M.vcMetal], ['ember', M.ember], ['flame', M.flameOuter]];
    var draws = 0;
    for (var k = 0; k < order.length; k++) {
      var merged = mergeGeos(T, buckets[order[k][0]]);
      if (!merged) continue;
      var mesh = new T.Mesh(merged, order[k][1]);
      mesh.name = name + '_' + order[k][0];
      mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.userData.__arsenal362 = 1;
      grp.add(mesh);
      draws++;
    }
    grp.userData.draws = draws;
    grp.userData.__arsenal362 = 1;
    if (draws > S.drawCallsMax) S.drawCallsMax = draws;
    return grp;
  }

  /* ===================== SHARED PARTS ===================== */
  function leatherWrap(T, bags, M, y0, y1, r, turns, mat) {
    put(T, bags, mat || M.leather, tube(T, r, r * 1.02, y1 - y0, 16), 0, (y0 + y1) / 2, 0);
    var n = turns || 7;
    for (var i = 0; i < n; i++) {
      var y = y0 + (i + 0.5) * (y1 - y0) / n;
      var tor = new T.TorusGeometry(r * 1.0, r * 0.13, 6, 18);
      tor.rotateX(Math.PI / 2);
      put(T, bags, mat || M.leather, tor, 0, y, 0, 0.10, 0, 0.0);
    }
  }

  function rivet(T, bags, mat, x, y, z, r) {
    put(T, bags, mat, new T.SphereGeometry(r || 0.0042, 8, 6), x, y, z, 0, 0, 0, 1, 1, 0.6);
  }

  /* ===================== 1. CLAYMORE / SWORDS ===================== */
  function buildSword(T, tier, claymore) {
    var M = materials(T), bags = new Bags();
    var HM = headMat(T, tier), TM = trimMat(T, tier);
    var guardMat = (tier === 'wood') ? M.leatherLight : (tier === 'stone') ? TM : (claymore || tier === 'steel' || tier === 'silver' || tier === 'iron') ? M.brass : TM;
    var L = claymore ? 1.0 : 0.86; // blade length scale
    var gripTop = claymore ? 0.105 : 0.078;
    var gripBot = claymore ? -0.125 : -0.072;

    // Grip core + stitched leather wrap
    leatherWrap(T, bags, M, gripBot, gripTop, claymore ? 0.0148 : 0.0142, claymore ? 11 : 7);
    // rain guard / collar under guard
    put(T, bags, M.leather, tube(T, 0.0165, 0.0155, 0.010, 14), 0, gripTop + 0.004, 0);

    // Guard: central block
    var gy = gripTop + 0.018;
    put(T, bags, guardMat, new T.BoxGeometry(0.026, 0.022, 0.040), 0, gy, 0);
    put(T, bags, guardMat, new T.SphereGeometry(0.0125, 12, 8), 0, gy, 0, 0, 0, 0, 1.0, 0.85, 1.0);

    // Sloped V arms sweeping up toward the blade along +/-Z, quatrefoil terminals
    var armLen = claymore ? 0.118 : 0.092;
    var slope = claymore ? 0.62 : 0.50;
    for (var sd = -1; sd <= 1; sd += 2) {
      var path = [];
      for (var i = 0; i <= 6; i++) {
        var u = i / 6;
        var zz = sd * (0.014 + u * armLen);
        var yy = gy + Math.pow(u, 1.35) * armLen * slope;
        var rad = 0.0092 * (1 - u * 0.35) + (u > 0.85 ? 0.001 : 0);
        path.push([yy, zz, rad * 0.92, rad]);
      }
      bags.push(guardMat, sweepYZ(T, path, 10, false));
      var tip = path[6];
      // quatrefoil: 4 lobes + centre boss in the XY? plane facing X (the flat of guard faces X)
      var lr = claymore ? 0.0072 : 0.0060;
      for (var q = 0; q < 4; q++) {
        var qa = q * Math.PI / 2 + Math.PI / 4;
        put(T, bags, guardMat, new T.SphereGeometry(lr, 10, 8), 0, tip[0] + Math.sin(qa) * lr * 1.05, tip[1] + sd * lr * 0.55 + Math.cos(qa) * lr * 1.05, 0, 0, 0, 0.62, 1, 1);
      }
      put(T, bags, guardMat, new T.SphereGeometry(lr * 0.8, 10, 8), 0, tip[0], tip[1] + sd * lr * 0.55, 0, 0, 0, 0.75, 1, 1);
      // pierced centre dot of quatrefoil (dark)
      put(T, bags, M.iron, new T.SphereGeometry(lr * 0.32, 8, 6), lr * 0.5, tip[0], tip[1] + sd * lr * 0.55, 0, 0, 0, 0.5, 1, 1);
      put(T, bags, M.iron, new T.SphereGeometry(lr * 0.32, 8, 6), -lr * 0.5, tip[0], tip[1] + sd * lr * 0.55, 0, 0, 0, 0.5, 1, 1);
    }

    // Ricasso
    var by0 = gy + 0.012;
    put(T, bags, HM, new T.BoxGeometry(0.0135, 0.030, 0.040), 0, by0 + 0.012, 0);

    // Blade with fuller
    var b0 = by0 + 0.024;
    var bl = (claymore ? 0.50 : 0.40) * (L / (claymore ? 1.0 : 0.86)) ;
    bl = claymore ? 0.52 : 0.40;
    var w0 = claymore ? 0.056 : 0.046;
    var t0 = claymore ? 0.0076 : 0.0070;
    var st = [];
    var N = 10;
    for (var j = 0; j <= N; j++) {
      var v = j / N;
      var taper = 1 - Math.pow(v, 2.2) * 0.42;
      st.push({ y: b0 + v * bl * 0.86, w: w0 * taper, t: t0 * (1 - v * 0.35) });
    }
    // tip
    st.push({ y: b0 + bl * 0.93, w: w0 * 0.40, t: t0 * 0.45 });
    st.push({ y: b0 + bl, w: 0.0012, t: 0.0008 });
    bags.push(HM, bladeGeo(T, st, 0.55));
    // darker recessed fuller groove strips on both faces
    var fullerMat = M.fuller || (M.fuller = phong(T, { color: 0x5d636b, specular: 0x666666, shininess: 50 }));
    var fy0 = b0 + bl * 0.06, fy1 = b0 + bl * 0.62;
    for (var fs = -1; fs <= 1; fs += 2) {
      var strip = new T.BoxGeometry(0.0016, fy1 - fy0, w0 * 0.26);
      put(T, bags, fullerMat, strip, fs * (t0 * 0.30), (fy0 + fy1) / 2, 0);
    }

    // Pommel: fluted antique brass wheel pommel
    var py = gripBot - 0.016;
    var pm = (tier === 'wood') ? M.leatherLight : guardMat;
    put(T, bags, pm, tube(T, 0.0125, 0.0150, 0.012, 14), 0, gripBot - 0.004, 0);
    var wheel = new T.CylinderGeometry(claymore ? 0.030 : 0.026, claymore ? 0.030 : 0.026, 0.015, 24);
    wheel.rotateZ(Math.PI / 2);
    put(T, bags, pm, wheel, 0, py - 0.006, 0, 0, 0, 0, 1, 1, 1.0);
    // flutes around the wheel rim
    for (var f = 0; f < 8; f++) {
      var fa = f * Math.PI / 4;
      put(T, bags, pm, new T.SphereGeometry(0.0062, 8, 6), 0, py - 0.006 + Math.sin(fa) * (claymore ? 0.028 : 0.024), Math.cos(fa) * (claymore ? 0.028 : 0.024), 0, 0, 0, 1.25, 0.8, 0.8);
    }
    // centre bosses on both faces
    put(T, bags, pm, new T.SphereGeometry(0.0085, 10, 8), 0.0095, py - 0.006, 0, 0, 0, 0, 0.55, 1, 1);
    put(T, bags, pm, new T.SphereGeometry(0.0085, 10, 8), -0.0095, py - 0.006, 0, 0, 0, 0, 0.55, 1, 1);
    if (tier === 'diamond' || tier === 'cobalt' || tier === 'crystalblue' || tier === 'crystalpurple') {
      put(T, bags, HM, new T.OctahedronGeometry(0.006, 0), 0.012, py - 0.006, 0);
      put(T, bags, HM, new T.OctahedronGeometry(0.006, 0), -0.012, py - 0.006, 0);
    }
    var g = bagsToGroup(T, bags, 'arsenal362_' + (claymore ? 'claymore' : 'sword') + '_' + tier);
    g.position.set(-0.004, -0.004, 0.012);
    g.rotation.set(0.10, 0.06, -0.04);
    return g;
  }

  /* ===================== 2. BEARDED AXE ===================== */
  function beardedHeadShape(T) {
    // Shape in (z, y): z negative = forward cutting side. Drawn in XY of shape, mapped later.
    var s = new T.Shape();
    // start at top of eye, go forward over the top horn
    s.moveTo(0.030, 0.036);
    s.quadraticCurveTo(-0.030, 0.050, -0.092, 0.060);   // top edge rising to upper horn
    s.quadraticCurveTo(-0.118, 0.062, -0.124, 0.044);   // upper horn tip
    s.quadraticCurveTo(-0.150, -0.010, -0.140, -0.070); // convex cutting edge
    s.quadraticCurveTo(-0.132, -0.112, -0.104, -0.126); // lower beard tip
    s.quadraticCurveTo(-0.070, -0.112, -0.050, -0.070); // beard inner curve back to haft
    s.quadraticCurveTo(-0.036, -0.040, -0.026, -0.034);
    s.lineTo(0.026, -0.036);
    s.lineTo(0.030, 0.036);
    return s;
  }

  function buildAxe(T, tier) {
    var M = materials(T), bags = new Bags();
    var HM = headMat(T, tier);
    // haft
    put(T, bags, M.wood, tube(T, 0.0125, 0.0160, 0.45, 16), 0, 0.135, 0, 0, 0, 0, 0.82, 1, 1.08);
    leatherWrap(T, bags, M, -0.070, 0.072, 0.0172, 7);
    // brass butt cap
    put(T, bags, M.brass, tube(T, 0.0150, 0.0185, 0.024, 16), 0, -0.080, 0);
    put(T, bags, M.brass, new T.SphereGeometry(0.0152, 12, 8), 0, -0.092, 0, 0, 0, 0, 1, 0.45, 1);
    // leather lashing under head
    leatherWrap(T, bags, M, 0.236, 0.282, 0.0158, 3, M.leatherLight);

    // head: extrude shape (shape coords: x -> -z? we'll map), thickness along X with bevel
    var shape = beardedHeadShape(T);
    var eg = new T.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.0045, bevelSize: 0.0040, bevelSegments: 3, curveSegments: 14 });
    // shape x is forward axis: map shape-x to -Z (forward), shape-y to Y, extrusion to X
    eg.rotateY(Math.PI / 2); // extrusion (z) -> x ; shape x -> -z
    eg.translate(0.0125, 0.330, 0);
    // center thickness: after rotateY(PI/2) extrusion z in [ -bevel, depth+bevel ] -> x
    eg.translate(-0.0125, 0, 0);
    bags.push(HM, eg);

    // riveted iron socket collar around eye
    put(T, bags, M.iron, new T.BoxGeometry(0.040, 0.078, 0.058), 0, 0.330, 0.004);
    put(T, bags, M.iron, tube(T, 0.0205, 0.0225, 0.016, 14), 0, 0.374, 0.0, 0, 0, 0, 0.9, 1, 1.05);
    // langets down the haft
    put(T, bags, M.iron, new T.BoxGeometry(0.030, 0.050, 0.006), 0, 0.262, -0.0165);
    put(T, bags, M.iron, new T.BoxGeometry(0.030, 0.050, 0.006), 0, 0.262, 0.0175);
    rivet(T, bags, M.brass, 0.0205, 0.344, 0.004, 0.0048);
    rivet(T, bags, M.brass, -0.0205, 0.344, 0.004, 0.0048);
    rivet(T, bags, M.brass, 0.0155, 0.250, -0.0195, 0.0036);
    rivet(T, bags, M.brass, -0.0155, 0.250, -0.0195, 0.0036);
    // hammer poll at back
    put(T, bags, HM, new T.BoxGeometry(0.034, 0.046, 0.030), 0, 0.332, 0.046);
    put(T, bags, HM, new T.BoxGeometry(0.036, 0.050, 0.006), 0, 0.332, 0.063);

    // Celtic knotwork etching: raised thin interlaced bands on both cheeks
    for (var sd = -1; sd <= 1; sd += 2) {
      var xx = sd * 0.0245;
      for (var k = 0; k < 3; k++) {
        var tor = new T.TorusGeometry(0.0150, 0.0024, 5, 18);
        tor.rotateY(Math.PI / 2);
        put(T, bags, M.brass, tor, xx, 0.336 + (k - 1) * 0.004, 0.062 - (k - 1) * 0.020, 0, 0, 0, 1, 1.0, 1.25);
      }
      var knot = new T.TorusGeometry(0.0075, 0.0015, 5, 14);
      knot.rotateY(Math.PI / 2);
      put(T, bags, M.brass, knot, xx, 0.336, 0.062, Math.PI / 2, 0, 0, 1, 1, 1.6);
    }
    var g = bagsToGroup(T, bags, 'arsenal362_axe_' + tier);
    g.position.set(-0.004, -0.006, 0.014);
    g.rotation.set(0.14, 0.16, -0.06);
    return g;
  }

  /* ===================== 3. PICKAXE ===================== */
  function buildPick(T, tier) {
    var M = materials(T), bags = new Bags();
    var HM = headMat(T, tier);
    put(T, bags, M.wood, tube(T, 0.0122, 0.0152, 0.45, 16), 0, 0.140, 0, 0, 0, 0, 0.85, 1, 1.1);
    leatherWrap(T, bags, M, -0.070, 0.072, 0.0172, 7);
    put(T, bags, M.brass, tube(T, 0.0150, 0.0182, 0.022, 16), 0, -0.080, 0);

    // head: curved double-ended, swept along Z with droop
    var pathF = [];
    for (var i = 0; i <= 8; i++) {
      var u = i / 8;
      var z = -0.010 - u * 0.175;
      var y = 0.352 - Math.pow(u, 1.8) * 0.060;
      var r = 0.0175 * (1 - u * 0.62);
      pathF.push([y, z, r * 0.9, r]);
    }
    bags.push(HM, sweepYZ(T, pathF, 4, false));
    // pointed spike tip
    var sp = new T.ConeGeometry(0.0072, 0.040, 4);
    sp.rotateY(Math.PI / 4);
    sp.rotateX(-Math.PI / 2 - 0.62);
    put(T, bags, HM, sp, 0, 0.352 - 0.060 - 0.016, -0.185 - 0.012);

    var pathB = [];
    for (var j = 0; j <= 7; j++) {
      var v = j / 7;
      pathB.push([0.352 - Math.pow(v, 1.8) * 0.046, 0.010 + v * 0.150, 0.0160 * (1 - v * 0.25), 0.0165 * (1 - v * 0.55)]);
    }
    bags.push(HM, sweepYZ(T, pathB, 4, false));
    // square chisel tip (flattened)
    var chisel = bladeGeo(T, [
      { y: 0.000, w: 0.0090, t: 0.0060 },
      { y: 0.030, w: 0.0150, t: 0.0022 },
      { y: 0.040, w: 0.0155, t: 0.0008 }
    ], 1);
    // bladeGeo runs along +Y with width on Z; lay it along the rear arm (+Z), sloping down
    chisel.rotateX(Math.PI / 2 + 0.42);
    chisel.translate(0, 0.352 - 0.046 - 0.004, 0.156);
    bags.push(HM, chisel);

    // heavy iron eye-collar with rivets
    put(T, bags, M.iron, new T.BoxGeometry(0.044, 0.064, 0.058), 0, 0.346, 0);
    put(T, bags, M.iron, new T.BoxGeometry(0.034, 0.046, 0.008), 0, 0.296, -0.0175);
    put(T, bags, M.iron, new T.BoxGeometry(0.034, 0.046, 0.008), 0, 0.296, 0.0175);
    put(T, bags, HM, new T.BoxGeometry(0.034, 0.020, 0.046), 0, 0.384, 0);
    rivet(T, bags, M.brass, 0.0225, 0.350, 0, 0.0052);
    rivet(T, bags, M.brass, -0.0225, 0.350, 0, 0.0052);
    rivet(T, bags, M.brass, 0.0175, 0.290, -0.0215, 0.0036);
    rivet(T, bags, M.brass, -0.0175, 0.290, -0.0215, 0.0036);
    var g = bagsToGroup(T, bags, 'arsenal362_pick_' + tier);
    g.position.set(-0.004, 0.004, 0.030);
    g.rotation.set(0.14, 0.38, -0.08);
    return g;
  }

  /* ===================== 4. SHOVEL / SPADE ===================== */
  function spadeShape(T) {
    var s = new T.Shape();
    s.moveTo(-0.056, 0.0);
    s.lineTo(0.056, 0.0);
    s.quadraticCurveTo(0.062, 0.070, 0.050, 0.118);
    s.quadraticCurveTo(0.030, 0.160, 0.0, 0.184);
    s.quadraticCurveTo(-0.030, 0.160, -0.050, 0.118);
    s.quadraticCurveTo(-0.062, 0.070, -0.056, 0.0);
    return s;
  }
  function buildShovel(T, tier) {
    var M = materials(T), bags = new Bags();
    var HM = headMat(T, tier);
    put(T, bags, M.wood, tube(T, 0.0125, 0.0145, 0.40, 16), 0, 0.110, 0);
    leatherWrap(T, bags, M, -0.040, 0.070, 0.0166, 5);
    // T-handle grip at the bottom
    put(T, bags, M.wood, tube(T, 0.0125, 0.0125, 0.090, 14), 0, -0.092, 0, Math.PI / 2, 0, Math.PI / 2);
    put(T, bags, M.wood, new T.SphereGeometry(0.0130, 10, 8), 0.045, -0.092, 0);
    put(T, bags, M.wood, new T.SphereGeometry(0.0130, 10, 8), -0.045, -0.092, 0);
    put(T, bags, M.wood, tube(T, 0.0165, 0.0140, 0.030, 14), 0, -0.070, 0);
    leatherWrap(T, bags, M, -0.098, -0.086, 0.0132, 0, M.leatherLight);

    // riveted socket ferrule
    put(T, bags, M.iron, tube(T, 0.0155, 0.0195, 0.080, 16), 0, 0.300, 0);
    put(T, bags, M.iron, new T.BoxGeometry(0.020, 0.070, 0.006), 0, 0.262, -0.0148);
    rivet(T, bags, M.brass, 0, 0.286, -0.0195, 0.0044);
    rivet(T, bags, M.brass, 0, 0.318, -0.0185, 0.0044);

    // dished blade: spade outline extruded thin, plus dish by bending? Use curved grid.
    var blade = dishedBlade(T, 0.074, 0.190, 0.016);
    blade.rotateX(-0.14);
    blade.translate(0, 0.330, -0.004);
    bags.push(HM, blade);
    // central strengthening ridge
    var ridge = sweepYZ(T, [[0.345, -0.012, 0.004, 0.006], [0.400, -0.020, 0.0075, 0.009], [0.455, -0.028, 0.005, 0.006], [0.490, -0.033, 0.002, 0.002]], 8, false);
    bags.push(HM, ridge);
    // folded tread shoulders
    put(T, bags, M.iron, new T.BoxGeometry(0.116, 0.010, 0.022), 0, 0.334, 0.004, -0.14, 0, 0);
    var g = bagsToGroup(T, bags, 'arsenal362_shovel_' + tier);
    g.position.set(-0.004, -0.006, 0.014);
    g.rotation.set(0.14, 0.14, -0.05);
    return g;
  }

  function dishedBlade(T, hw, len, dish) {
    // grid blade in XY plane, thin along Z, dished (edges curl toward -Z)
    var nx = 12, ny = 14;
    var front = [], back = [];
    function outlineW(v) {
      // width factor along length v
      if (v < 0.55) return 1 - 0.02 * v;
      var t = (v - 0.55) / 0.45;
      return Math.cos(t * Math.PI / 2) * 0.98 + 0.02;
    }
    for (var j = 0; j <= ny; j++) {
      var v = j / ny;
      var rf = [], rb = [];
      for (var i = 0; i <= nx; i++) {
        var u = (i / nx) * 2 - 1;
        var x = u * hw * outlineW(v);
        var y = v * len * (1 - 0.0) ;
        // pointed tip: pull center forward slightly
        if (v > 0.55) y += (1 - Math.abs(u)) * 0.0;
        var edge = Math.pow(Math.abs(u), 2.2);
        var z = -dish * edge - dish * 0.35 * Math.pow(v, 3);
        var th = 0.0032 * (1 - edge * 0.7) * (v > 0.9 ? 0.5 : 1);
        rf.push([x, y, z - th]);
        rb.push([x, y, z + th]);
      }
      front.push(rf); back.push(rb);
    }
    var pos = [], uv = [];
    function tri(a, b, c) { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); uv.push(0, 0, 1, 0, 0, 1); }
    for (var jj = 0; jj < ny; jj++) {
      for (var ii = 0; ii < nx; ii++) {
        var a = front[jj][ii], b = front[jj][ii + 1], c = front[jj + 1][ii + 1], d = front[jj + 1][ii];
        tri(a, b, c); tri(a, c, d);
        var a2 = back[jj][ii], b2 = back[jj][ii + 1], c2 = back[jj + 1][ii + 1], d2 = back[jj + 1][ii];
        tri(a2, c2, b2); tri(a2, d2, c2);
      }
    }
    // rim
    function rim(p0, p1, q1, q0) { tri(p0, p1, q1); tri(p0, q1, q0); }
    for (var k = 0; k < ny; k++) {
      rim(front[k][0], back[k][0], back[k + 1][0], front[k + 1][0]);
      rim(back[k][nx], front[k][nx], front[k + 1][nx], back[k + 1][nx]);
    }
    for (var k2 = 0; k2 < nx; k2++) {
      rim(back[0][k2], back[0][k2 + 1], front[0][k2 + 1], front[0][k2]);
      rim(front[ny][k2], front[ny][k2 + 1], back[ny][k2 + 1], back[ny][k2]);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.computeVertexNormals();
    return g;
  }

  /* ===================== 5. YEW RECURVE BOW ===================== */
  function buildBow(T) {
    var M = materials(T), bags = new Bags();
    leatherWrap(T, bags, M, -0.056, 0.056, 0.0185, 6);
    put(T, bags, M.brass, new T.TorusGeometry(0.0192, 0.0028, 6, 16).rotateX(Math.PI / 2), 0, 0.058, 0);
    put(T, bags, M.brass, new T.TorusGeometry(0.0192, 0.0028, 6, 16).rotateX(Math.PI / 2), 0, -0.058, 0);
    var up = [
      [0.050, 0.000, 0.0165, 0.0125],
      [0.110, -0.012, 0.0160, 0.0115],
      [0.175, -0.030, 0.0150, 0.0100],
      [0.235, -0.036, 0.0135, 0.0088],
      [0.290, -0.024, 0.0115, 0.0074],
      [0.335, 0.004, 0.0092, 0.0060],
      [0.362, 0.034, 0.0070, 0.0048]
    ];
    var dn = up.map(function (p) { return [-p[0], p[1], p[2], p[3]]; });
    bags.push(M.yew, sweepYZ(T, up, 12, true));
    bags.push(M.yew, sweepYZ(T, dn, 12, true));
    // dark horn nocks
    var nockU = [[0.356, 0.028, 0.0072, 0.0056], [0.372, 0.046, 0.0062, 0.0048], [0.384, 0.060, 0.0044, 0.0036]];
    var nockD = nockU.map(function (p) { return [-p[0], p[1], p[2], p[3]]; });
    bags.push(M.horn, sweepYZ(T, nockU, 10, false));
    bags.push(M.horn, sweepYZ(T, nockD, 10, false));
    // linen string from nock to nock, slightly pulled at arrow nock
    put(T, bags, M.linen, tube(T, 0.0018, 0.0018, 0.384 * 2, 6), 0, 0, 0.060);
    // arrow along -Z, resting on the left of grip
    var ax = -0.022, ay = 0.020;
    put(T, bags, M.wood, new T.CylinderGeometry(0.0042, 0.0042, 0.52, 10).rotateX(Math.PI / 2), ax, ay, -0.200);
    var bh = new T.ConeGeometry(0.0160, 0.062, 4);
    bh.rotateY(Math.PI / 4); bh.rotateX(-Math.PI / 2);
    put(T, bags, headMat(T, 'iron'), bh, ax, ay, -0.484, 0, 0, 0, 1.2, 1, 0.28);
    put(T, bags, M.linen, tube(T, 0.0050, 0.0050, 0.012, 8).rotateX(Math.PI / 2), ax, ay, -0.456);
    // nock at string
    put(T, bags, M.horn, new T.CylinderGeometry(0.0048, 0.0044, 0.016, 8).rotateX(Math.PI / 2), ax, ay, 0.058);
    // three fletching vanes: thin shaped feathers radiating from the shaft
    for (var f = 0; f < 3; f++) {
      var fa = f * Math.PI * 2 / 3 + Math.PI / 2;
      var vane = new T.Shape();
      vane.moveTo(0.0, 0.0035);
      vane.lineTo(0.062, 0.0035);
      vane.quadraticCurveTo(0.052, 0.022, 0.034, 0.023);
      vane.lineTo(0.004, 0.009);
      vane.lineTo(0.0, 0.0035);
      var vg = new T.ExtrudeGeometry(vane, { depth: 0.0016, bevelEnabled: false, curveSegments: 5 });
      vg.translate(0, 0, -0.0008);
      vg.rotateY(-Math.PI / 2); // shape x -> +Z along shaft
      vg.rotateZ(fa);
      put(T, bags, f === 0 ? M.fletchB : M.fletchA, vg, ax, ay, -0.004);
    }
    var g = bagsToGroup(T, bags, 'arsenal362_bow_yew');
    g.position.set(-0.010, 0.015, -0.015);
    g.rotation.set(0.04, 0.08, -0.06);
    return g;
  }

  /* ===================== 6. TORCH & LANTERN ===================== */
  function flameTongue(T, h, r, bend) {
    var pts = [];
    var N = 8;
    for (var i = 0; i <= N; i++) {
      var v = i / N;
      var rr = r * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.12)) * (1 - v * 0.55);
      if (i === N) rr = 0.0006;
      pts.push([v * h, bend * v * v, Math.max(rr * 0.8, 0.0006), Math.max(rr, 0.0006)]);
    }
    return sweepYZ(T, pts, 8, false);
  }

  function buildTorch(T, unlit) {
    var M = materials(T), bags = new Bags();
    // charred oak shaft
    put(T, bags, M.char, tube(T, 0.0135, 0.0165, 0.40, 14), 0, 0.110, 0);
    leatherWrap(T, bags, M, -0.066, 0.070, 0.0175, 6);
    put(T, bags, M.iron, tube(T, 0.0160, 0.0180, 0.018, 14), 0, -0.086, 0);
    // iron bands
    put(T, bags, M.iron, tube(T, 0.0162, 0.0162, 0.012, 14), 0, 0.150, 0);
    put(T, bags, M.iron, tube(T, 0.0158, 0.0158, 0.012, 14), 0, 0.236, 0);
    rivet(T, bags, M.iron, 0, 0.150, -0.0168, 0.0034);
    rivet(T, bags, M.iron, 0, 0.236, -0.0164, 0.0034);
    // brazier cage: cup + vertical bars + rings
    put(T, bags, M.iron, tube(T, 0.034, 0.017, 0.034, 16), 0, 0.318, 0);
    put(T, bags, M.iron, new T.TorusGeometry(0.0355, 0.0032, 6, 20).rotateX(Math.PI / 2), 0, 0.336, 0);
    put(T, bags, M.iron, new T.TorusGeometry(0.0390, 0.0030, 6, 20).rotateX(Math.PI / 2), 0, 0.382, 0);
    for (var b = 0; b < 8; b++) {
      var a = b * Math.PI / 4;
      var bar = [[0.330, 0, 0.0030, 0.0030], [0.360, 0, 0.0028, 0.0028], [0.392, 0, 0.0026, 0.0026]];
      var bg = sweepYZ(T, bar, 6, false);
      bg.translate(0, 0, -0.037);
      bg.rotateY(a);
      bags.push(M.iron, bg);
      // curled tips
      put(T, bags, M.iron, new T.SphereGeometry(0.0038, 6, 5), Math.sin(a) * 0.0375, 0.394, -Math.cos(a) * 0.0375);
    }
    // ember coals
    var R = mulberry32(3620);
    for (var c = 0; c < 9; c++) {
      var ca = R() * Math.PI * 2, cr = R() * 0.022;
      put(T, bags, unlit ? M.char : M.ember, new T.DodecahedronGeometry(0.0075 + R() * 0.004, 0), Math.cos(ca) * cr, 0.338 + R() * 0.008, Math.sin(ca) * cr, R(), R(), R());
    }
    if (!unlit) {
      // layered sculpted flame tongues
      var fl = [[0.0, 0.0, 0.026, 0.125, 0.010], [0.014, 0.006, 0.014, 0.085, -0.012], [-0.013, -0.004, 0.013, 0.078, 0.014], [0.002, -0.014, 0.012, 0.070, -0.006]];
      for (var f = 0; f < fl.length; f++) {
        var fg = flameTongue(T, fl[f][3], fl[f][2], fl[f][4]);
        fg.translate(fl[f][0], 0.344, fl[f][1]);
        bags.push(M.flameOuter, fg);
      }
      var inner = flameTongue(T, 0.080, 0.014, 0.004);
      inner.translate(0, 0.346, 0);
      bags.push(M.flameInner, inner);
    }
    var g = bagsToGroup(T, bags, 'arsenal362_torch' + (unlit ? '_unlit' : ''));
    g.position.set(0, 0.0, 0.0);
    return g;
  }

  function buildLantern(T) {
    var M = materials(T), bags = new Bags();
    // wrought iron base + cap
    put(T, bags, M.iron, new T.CylinderGeometry(0.040, 0.044, 0.014, 8), 0, -0.010, 0);
    put(T, bags, M.iron, new T.CylinderGeometry(0.030, 0.046, 0.026, 8), 0, 0.150, 0);
    put(T, bags, M.iron, new T.SphereGeometry(0.008, 8, 6), 0, 0.168, 0);
    // corner posts
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2 + Math.PI / 4;
      put(T, bags, M.iron, new T.BoxGeometry(0.006, 0.140, 0.006), Math.cos(a) * 0.036, 0.066, Math.sin(a) * 0.036, 0, -a, 0);
      // diagonal lattice guards
      put(T, bags, M.iron, new T.BoxGeometry(0.003, 0.150, 0.003), Math.cos(a + Math.PI / 4) * 0.037, 0.066, Math.sin(a + Math.PI / 4) * 0.037, 0, 0, 0.55);
      put(T, bags, M.iron, new T.BoxGeometry(0.003, 0.150, 0.003), Math.cos(a + Math.PI / 4) * 0.037, 0.066, Math.sin(a + Math.PI / 4) * 0.037, 0, 0, -0.55);
    }
    put(T, bags, M.iron, new T.TorusGeometry(0.040, 0.0028, 6, 20).rotateX(Math.PI / 2), 0, 0.066, 0);
    // glowing horn/glass panes
    put(T, bags, M.glowPane, new T.CylinderGeometry(0.033, 0.033, 0.130, 8), 0, 0.066, 0, 0, Math.PI / 8, 0);
    // candle + flame
    put(T, bags, M.linen, tube(T, 0.009, 0.010, 0.040, 10), 0, 0.020, 0);
    bags.push(M.flameOuter, (function () { var f = flameTongue(T, 0.046, 0.011, 0.004); f.translate(0, 0.040, 0); return f; })());
    // handle ring + bail
    put(T, bags, M.iron, new T.TorusGeometry(0.020, 0.0030, 6, 18), 0, 0.196, 0);
    var g = bagsToGroup(T, bags, 'arsenal362_lantern');
    g.position.set(0, 0.012, 0);
    g.rotation.set(0.05, 0.55, 0);
    return g;
  }

  /* ===================== CACHE ===================== */
  var cache = {};
  function getOrBuild(T, info) {
    var key = info.kind + ':' + info.tier + (info.id === 257 ? ':u' : '');
    if (cache[key]) return cache[key];
    var m = null;
    switch (info.kind) {
      case 'claymore': m = buildSword(T, 'steel', true); break;
      case 'sword': m = buildSword(T, info.tier, false); break;
      case 'axe': m = buildAxe(T, info.tier); break;
      case 'pick': m = buildPick(T, info.tier); break;
      case 'shovel': m = buildShovel(T, info.tier); break;
      case 'bow': m = buildBow(T); break;
      case 'torch': m = buildTorch(T, info.id === 257); break;
      case 'lantern': m = buildLantern(T); break;
    }
    if (m) { m.visible = false; cache[key] = m; S.built++; }
    return m;
  }

  function buildPreview(kind, tier) {
    var T = T3();
    if (!T) return null;
    kind = String(kind || 'claymore');
    var id = 0;
    if (kind.indexOf(':') > 0) { var pp = kind.split(':'); kind = pp[0]; tier = tier || pp[1]; }
    var alias = { claymore: 185, sword: 94, axe: 93, pick: 92, pickaxe: 92, shovel: 102, bow: 0, torch: 67, lantern: 216 };
    if (kind === 'pickaxe') kind = 'pick';
    id = alias[kind] || 0;
    var info = { kind: kind, tier: tier || (kind === 'claymore' ? 'steel' : kind === 'bow' ? 'yew' : 'iron'), id: id };
    if (tier === 'unlit') info.id = 257;
    var m = null;
    switch (kind) {
      case 'claymore': m = buildSword(T, 'steel', true); break;
      case 'sword': m = buildSword(T, info.tier, false); break;
      case 'axe': m = buildAxe(T, info.tier); break;
      case 'pick': m = buildPick(T, info.tier); break;
      case 'shovel': m = buildShovel(T, info.tier); break;
      case 'bow': m = buildBow(T); break;
      case 'torch': m = buildTorch(T, info.id === 257); break;
      case 'lantern': m = buildLantern(T); break;
    }
    if (m) { m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); }
    return m;
  }

  /* ===================== LIVE HOOK (scene onBeforeRender, no render wrap, no rAF) ===================== */
  var gripR = null, vmScene = null, holder = null, activeMesh = null;
  var hidden = [];   // {o, v}
  var hiddenN = 0;

  var OLD_NAMES = {
    'glx_fp_tools_335_holder': 1,
    'glx_fp_gear_336_holder': 1,
    'fpProps_torch': 1,
    'fpProps_lantern': 1
  };

  function hideObj(o) {
    if (!o) return;
    for (var i = 0; i < hiddenN; i++) if (hidden[i].o === o) { if (o.visible) { o.visible = false; } return; }
    if (!o.visible) return;
    var slot = hidden[hiddenN];
    if (!slot) { slot = { o: null, v: true }; hidden.push(slot); }
    slot.o = o; slot.v = o.visible;
    hiddenN++;
    o.visible = false;
    S.hiddenOld++;
  }
  function restoreHidden() {
    for (var i = 0; i < hiddenN; i++) {
      var h = hidden[i];
      if (h.o) { h.o.visible = h.v; S.restored++; }
      h.o = null;
    }
    hiddenN = 0;
  }

  function hookScene(sc) {
    if (!sc || sc.__arsenal362Hooked) return;
    var prevB = sc.onBeforeRender;
    sc.onBeforeRender = function () {
      if (typeof prevB === 'function') { try { prevB.apply(this, arguments); } catch (_) {} }
      try { beforeDraw(); } catch (e) { ERR('before', e); }
    };
    sc.__arsenal362Hooked = 1;
    S.sceneHooked = 1;
  }

  function findGripFromRig(rig) {
    if (!rig) return;
    var g = rig.getObjectByName ? rig.getObjectByName('vm333_gripR') : null;
    if (!g) return;
    gripR = g;
    S.gripFound = 1;
    if (rig.parent && rig.parent.isScene) { vmScene = rig.parent; hookScene(vmScene); }
  }

  function installAddHook() {
    var T = T3();
    if (!T || !T.Object3D || !T.Object3D.prototype) return false;
    var P = T.Object3D.prototype;
    if (P.add && P.add.__arsenal362) { S.addHooked = 1; return true; }
    var orig = P.add;
    var wrapped = function (o) {
      var res = orig.apply(this, arguments);
      try {
        if (o && o.name === 'glx_fp_viewmodel_333') findGripFromRig(o);
        else if (this && this.name === 'vm333_gripR' && !gripR) { gripR = this; S.gripFound = 1; var rig = this.parent; while (rig && rig.name !== 'glx_fp_viewmodel_333' && rig.parent) rig = rig.parent; if (rig && rig.parent && rig.parent.isScene) { vmScene = rig.parent; hookScene(vmScene); } }
      } catch (e) { ERR('add', e); }
      return res;
    };
    wrapped.__arsenal362 = 1;
    P.add = wrapped;
    S.addHooked = 1;
    return true;
  }

  function ensureHolder(T) {
    if (holder && holder.parent === gripR) return true;
    if (!gripR) return false;
    if (!holder) {
      holder = new T.Group();
      holder.name = 'glx_highland_arsenal_4k_362_holder';
      holder.frustumCulled = false;
    }
    if (holder.parent !== gripR) gripR.add(holder);
    return true;
  }

  function sync() {
    var T = T3();
    if (!T) return 0;
    if (!gripR) {
      var h = getHeld();
      if (h && h.parent && h.parent.name === 'vm333_gripR') {
        gripR = h.parent; S.gripFound = 1;
        var rig = gripR.parent;
        while (rig && rig.name !== 'glx_fp_viewmodel_333' && rig.parent) rig = rig.parent;
        if (rig && rig.parent && rig.parent.isScene) { vmScene = rig.parent; hookScene(vmScene); }
      }
    }
    if (!gripR) return 0;
    if (isOff()) {
      if (activeMesh) activeMesh.visible = false;
      if (holder) holder.visible = false;
      restoreHidden();
      S.active = 0; S.activeKind = ''; S.on = 0;
      return 0;
    }
    S.on = 1;
    var id = getSelId();
    var info = classify(id);
    if (!info) {
      if (activeMesh) { activeMesh.visible = false; activeMesh = null; }
      restoreHidden();
      S.active = 0; S.activeKind = ''; S.activeTier = ''; S.activeId = id;
      return 0;
    }
    if (!ensureHolder(T)) return 0;
    holder.visible = true;
    var mesh = getOrBuild(T, info);
    if (!mesh) return 0;
    if (mesh.parent !== holder) holder.add(mesh);
    if (activeMesh !== mesh) {
      if (activeMesh) activeMesh.visible = false;
      activeMesh = mesh;
      S.swaps++;
    }
    mesh.visible = true;
    /* v1.2.383: turn 4K Highland Arsenal axe +90 deg around Y so the cutting blade faces forward (-Z) away from player */
    holder.rotation.y = (info.kind === 'axe') ? (Math.PI / 2) : 0;
    S.active = 1; S.activeKind = info.kind; S.activeTier = info.tier; S.activeId = id;
    suppressOld(info);
    return 1;
  }

  function suppressOld(info) {
    var ch = gripR.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c || c === holder) continue;
      var nm = c.name || '';
      if (nm === 'glx_fp_tools_335_holder') { if (info.kind !== 'bow') hideObj(c); continue; }
      if (nm === 'glx_fp_gear_336_holder') { if (info.kind === 'bow') hideObj(c); continue; }
      if (nm === 'fpProps_torch') { if (info.kind === 'torch') hideObj(c); continue; }
      if (nm === 'fpProps_lantern') { if (info.kind === 'lantern') hideObj(c); continue; }
    }
    var heldG = getHeld();
    if (heldG && heldG.parent === gripR) hideObj(heldG);
  }

  function beforeDraw() {
    S.ticks++;
    sync();
  }

  // Low-frequency discovery/off-switch poll (no rAF, no per-frame work)
  var poll = null;
  function startPoll() {
    if (poll) return;
    poll = WIN.setInterval(function () {
      try {
        if (!S.addHooked) installAddHook();
        if (!gripR || isOff() || (S.active && hiddenN === 0)) sync();
        else if (gripR && !vmScene) sync();
      } catch (e) { ERR('poll', e); }
    }, 400);
  }

  installAddHook();
  startPoll();
})(typeof window !== 'undefined' ? window : globalThis);
