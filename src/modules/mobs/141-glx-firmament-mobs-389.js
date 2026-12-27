
(function () {
  var WIN = window;
  function firm() { try { return !!(WIN.__discMap364 && WIN.__discMap364.on && !WIN.__noDiscMap364); } catch (_) { return false; } }
  function noMobs() { try { return typeof SET !== 'undefined' && SET && !!SET.noMobs; } catch (_) { return false; } }
  function offStored(x, z) { return x < 0 || x >= W || z < 0 || z >= D; }

  try {
    var solid0 = solid;
    solid = function (x, y, z) {
      x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      if (firm() && offStored(x, z)) {
        if (y < 0) return true;
        if (y >= H) return false;
        var b = getB(x, y, z);
        if (b === T.DOOR || b === T.DOORTOP) return true;
        return b !== T.AIR && b !== T.WATER && b !== T.LAVA && b !== T.TORCH && !(typeof PLANT !== 'undefined' && PLANT[b] === 1);
      }
      return solid0.apply(this, arguments);
    };
  } catch (_) {}

  try {
    var gt0 = groundTop;
    groundTop = function (x, z) {
      x = Math.floor(x); z = Math.floor(z);
      if (firm() && offStored(x, z)) {
        for (var y = H - 1; y >= 0; y--) {
          var b = getB(x, y, z);
          if (!b || b === T.WATER || b === T.LAVA) continue;
          if (typeof LEAFY !== 'undefined' && LEAFY[b]) continue;
          if (typeof LOGGY !== 'undefined' && LOGGY[b]) continue;
          if (typeof PLANT !== 'undefined' && PLANT[b] === 1) continue;
          return y;
        }
        return 0;
      }
      return gt0.apply(this, arguments);
    };
  } catch (_) {}

  try {
    var sky0 = skyOpen;
    skyOpen = function (x, y, z) {
      x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      if (firm() && offStored(x, z)) {
        for (var k = y + 1; k < H; k++) if (getB(x, k, z) !== T.AIR) return false;
        return true;
      }
      return sky0.apply(this, arguments);
    };
  } catch (_) {}

  function regionAt(x, z) {
    try { return String(WIN.__discMap364.regionAt(x, z) || ''); } catch (_) { return ''; }
  }
  function dryAt(x, z) {
    x = Math.floor(x); z = Math.floor(z);
    var t = groundTop(x, z);
    if (!(t > SEA)) return -1;
    var b = getB(x, t, z);
    if (b === T.WATER || b === T.LAVA) return -1;
    if (getB(x, t + 1, z) === T.WATER) return -1;
    return t;
  }
  function bossHome() {
    var dm = WIN.__discMap364;
    var c = dm.center(), s = dm.scale();
    return [Math.round(c[0] + 498.0859375 * s), Math.round(c[1] + 886.8359375 * s)];
  }
  function nearestDry(x, z, rad) {
    if (dryAt(x, z) > 0) return [x, z, dryAt(x, z)];
    for (var r = 1; r <= rad; r++) {
      for (var dx = -r; dx <= r; dx++) for (var dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        var t = dryAt(x + dx, z + dz);
        if (t > 0) return [x + dx, z + dz, t];
      }
    }
    return null;
  }

  function livingBoss() {
    if (typeof mobs === 'undefined') return null;
    for (var i = 0; i < mobs.length; i++) {
      var a = mobs[i];
      if (a && a.yewBoss && a.hp > 0 && a.g && a.g.parent) return a;
    }
    return null;
  }
  function treemenNear(x, z, rad) {
    var n = 0;
    if (typeof mobs === 'undefined') return 0;
    for (var i = 0; i < mobs.length; i++) {
      var a = mobs[i];
      if (!a || a.kind !== 'treeman' || a.yewBoss || a.hp <= 0 || !a.g) continue;
      if (Math.hypot(a.g.position.x - x, a.g.position.z - z) <= rad) n++;
    }
    return n;
  }
  function placeTreeman(x, z) {
    if (typeof makeTreeman !== 'function' || typeof mobs === 'undefined') return null;
    var spot = nearestDry(Math.round(x), Math.round(z), 6);
    if (!spot) return null;
    var a = makeTreeman();
    Object.assign(a, { kind: 'treeman', yewGuard: 1, state: 'stare', gaze: 0, twist: 0, atkT: 0, stT: 0, chaseT: 0, hits: 0, cool: 0, homeX: spot[0], homeZ: spot[1], flee: 0, angry: 0, moving: false, ang: 0, timer: 1, flash: 0, kbx: 0, kbz: 0, vy: 0, onGround: true });
    a.g.position.set(spot[0] + 0.5, spot[2] + 1, spot[1] + 0.5);
    scene.add(a.g);
    mobs.push(a);
    return a;
  }

  function snapBoss() {
    var home = bossHome();
    var spot = nearestDry(home[0], home[1], 18);
    if (!spot) return;
    var a = livingBoss();
    if (!a) return;
    var px = a.g.position.x, pz = a.g.position.z;
    var t = dryAt(px, pz);
    var far = Math.hypot(px - spot[0], pz - spot[1]) > 28;
    if (t < 0 || far) {
      a.g.position.set(spot[0] + 0.5, spot[2] + 1, spot[1] + 0.5);
      a.homeX = spot[0]; a.homeZ = spot[1];
    } else {
      a.homeX = Math.floor(px); a.homeZ = Math.floor(pz);
    }
    a.yewGuard = 0;
  }

  function ensureYew() {
    if (!firm() || noMobs()) return;
    if (typeof started !== 'undefined' && !started) return;
    snapBoss();
    var home = bossHome();
    var spot = nearestDry(home[0], home[1], 18) || [home[0], home[1], groundTop(home[0], home[1])];
    var have = treemenNear(spot[0], spot[1], 42);
    var want = 8;
    for (var i = 0; have < want && i < 12; i++) {
      var ang = (have + i) / 8 * Math.PI * 2;
      var rr = 14 + ((have + i) % 3) * 5;
      if (placeTreeman(spot[0] + Math.cos(ang) * rr, spot[1] + Math.sin(ang) * rr)) have++;
    }
    if (typeof P === 'undefined' || !P) return;
    var reg = regionAt(P.x, P.z);
    var woods = reg === 'yew_woods' || reg === 'killarney_woods' || reg === 'oak_woods';
    if (!woods) return;
    if (Math.hypot(P.x - spot[0], P.z - spot[1]) < 48) return;
    var near = treemenNear(P.x, P.z, 36);
    var target = reg === 'yew_woods' ? 6 : 4;
    for (var k = 0; near < target && k < 8; k++) {
      var a2 = k / 6 * Math.PI * 2;
      var r2 = 16 + (k % 3) * 4;
      if (placeTreeman(P.x + Math.cos(a2) * r2, P.z + Math.sin(a2) * r2)) near++;
    }
  }

  function underground() {
    try {
      var t = groundTop(Math.floor(P.x), Math.floor(P.z));
      return P.y < t - 5;
    } catch (_) { return false; }
  }
  function isFarm(kind) {
    return kind === 'sheep' || kind === 'haggis' || kind === 'pig' || kind === 'duck' || kind === 'red_deer' || kind === 'wild_boar';
  }
  function badMob(a) {
    if (!a || !a.g || a.yewBoss || a.boss) return false;
    var x = a.g.position.x, z = a.g.position.z;
    var reg = regionAt(x, z);
    var under = a.g.position.y < groundTop(Math.floor(x), Math.floor(z)) - 5;
    if (under && isFarm(a.kind)) return true;
    if ((reg === 'ocean' || reg === 'river') && a.kind !== 'duck' && a.kind !== 'puffer' && a.kind !== 'guardian') {
      var t = groundTop(Math.floor(x), Math.floor(z));
      if (t <= SEA) return true;
    }
    if (reg === 'hawthorn_scrub' && isFarm(a.kind)) return true;
    if ((reg === 'ice_wall' || reg === 'outer_realms') && (a.kind === 'sheep' || a.kind === 'pig' || a.kind === 'duck')) return true;
    return false;
  }
  try {
    var sm0 = spawnMob;
    spawnMob = function (kind) {
      if (noMobs()) return null;
      var a = sm0.apply(this, arguments);
      if (a && firm() && badMob(a)) { try { removeMob(a); } catch (_) {} return null; }
      return a;
    };
  } catch (_) {}

  function addNative(kind, x, y, z) {
    if (typeof mobs === 'undefined' || mobs.length >= 16) return null;
    var MK = { sheep: typeof makeSheep === 'function' ? makeSheep : null, haggis: typeof makeHaggis === 'function' ? makeHaggis : null, treeman: typeof makeTreeman === 'function' ? makeTreeman : null, spider: typeof makeSpider === 'function' ? makeSpider : null, duck: typeof makeDuck === 'function' ? makeDuck : null, creeper: typeof makeCreeper === 'function' ? makeCreeper : null, pig: typeof makePig === 'function' ? makePig : null };
    var a = MK[kind] ? MK[kind]() : (typeof makeHumanoid === 'function' ? makeHumanoid(kind) : null);
    if (!a || !a.g) return null;
    Object.assign(a, { kind: kind, flee: 0, angry: 0, shootCd: 1.5, moving: false, ang: Math.random() * Math.PI * 2, timer: Math.random() * 3, flash: 0, kbx: 0, kbz: 0, vy: 0, onGround: true, burning: 0, fire: 0, fireTick: 0, walk: Math.random() * 6, sndT: 2, tall: a.tall || 1 });
    a.g.position.set(x, y, z);
    scene.add(a.g);
    mobs.push(a);
    return a;
  }
  function addWild(kind, x, y, z) {
    try {
      var Wl = WIN.__scottishWildlife335;
      if (Wl && typeof Wl.spawn === 'function') return Wl.spawn(kind, x, y, z);
    } catch (_) {}
    return null;
  }
  function poolFor(reg, night, under) {
    if (under) return ['cave_bat', 'spider', 'skeleton', 'zombie'];
    if (reg === 'ocean' || reg === 'river') return ['duck'];
    if (reg === 'hawthorn_scrub') return night ? ['skeleton', 'spider', 'wolf', 'crow'] : ['wolf', 'crow', 'spider'];
    if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'outer_continent') return night ? ['wolf', 'skeleton', 'golden_eagle'] : ['wolf', 'golden_eagle'];
    if (reg === 'scots_pine' || reg === 'snowdonia') return night ? ['wolf', 'skeleton', 'zombie', 'golden_eagle'] : ['red_deer', 'wolf', 'golden_eagle', 'haggis'];
    if (reg === 'alder_fens' || reg === 'yew_woods') return night ? ['treeman', 'wolf', 'spider', 'crow', 'skeleton'] : ['wild_boar', 'wolf', 'crow', 'treeman'];
    if (reg === 'killarney_woods') return night ? ['treeman', 'wolf', 'spider', 'zombie'] : ['red_deer', 'wild_boar', 'wolf', 'treeman'];
    return night ? ['zombie', 'skeleton', 'spider', 'wolf'] : ['sheep', 'haggis', 'red_deer', 'wild_boar', 'robin'];
  }
  function countNear(rad) {
    var n = 0;
    if (typeof mobs !== 'undefined') for (var i = 0; i < mobs.length; i++) if (mobs[i] && mobs[i].g && Math.hypot(mobs[i].g.position.x - P.x, mobs[i].g.position.z - P.z) < rad) n++;
    try { var act = WIN.__scottishWildlife335 && WIN.__scottishWildlife335.active; if (act) n += act.length; } catch (_) {}
    return n;
  }
  function caveSpot() {
    for (var t = 0; t < 40; t++) {
      var ang = Math.random() * 6.28, r = 6 + Math.random() * 14;
      var x = Math.floor(P.x + Math.sin(ang) * r), z = Math.floor(P.z + Math.cos(ang) * r);
      var y0 = Math.floor(P.y);
      for (var y = y0 + 4; y > Math.max(2, y0 - 8); y--) {
        if (getB(x, y, z) === T.AIR && getB(x, y + 1, z) === T.AIR && solid(x, y - 1, z) && !skyOpen(x, y, z)) return [x + 0.5, y, z + 0.5];
      }
    }
    return null;
  }
  function surfaceSpot() {
    for (var t = 0; t < 30; t++) {
      var ang = Math.random() * 6.28, r = 12 + Math.random() * 22;
      var x = Math.floor(P.x + Math.sin(ang) * r), z = Math.floor(P.z + Math.cos(ang) * r);
      var top = dryAt(x, z);
      if (top < 0) continue;
      if (solid(x, top + 1, z) || solid(x, top + 2, z)) continue;
      return [x + 0.5, top + 1, z + 0.5];
    }
    return null;
  }
  function waterSpot() {
    for (var t = 0; t < 24; t++) {
      var ang = Math.random() * 6.28, r = 8 + Math.random() * 18;
      var x = Math.floor(P.x + Math.sin(ang) * r), z = Math.floor(P.z + Math.cos(ang) * r);
      if (getB(x, SEA, z) === T.WATER || getB(x, SEA - 1, z) === T.WATER) return [x + 0.5, SEA - 0.2, z + 0.5];
    }
    return null;
  }
  var wildKinds = { red_deer: 1, wild_boar: 1, golden_eagle: 1, crow: 1, robin: 1, cave_bat: 1, wolf: 0 };
  function biomeSpawn() {
    if (!firm() || noMobs()) return;
    if (typeof started !== 'undefined' && !started) return;
    if (typeof P === 'undefined' || !P) return;
    if (countNear(48) >= 14) return;
    var under = underground();
    var reg = regionAt(P.x, P.z);
    var night = false;
    try { night = typeof isNight !== 'undefined' && !!isNight; } catch (_) {}
    var pool = poolFor(reg, night, under);
    var kind = pool[(Math.random() * pool.length) | 0];
    var spot = under ? caveSpot() : ((reg === 'ocean' || reg === 'river') ? waterSpot() : surfaceSpot());
    if (!spot) return;
    if (kind === 'treeman') { placeTreeman(spot[0], spot[2]); return; }
    if (wildKinds[kind]) { addWild(kind, spot[0], spot[1] + (kind === 'golden_eagle' ? 10 : 0), spot[2]); return; }
    if (kind === 'wolf') {
      var w = addWild('scottish_wildcat', spot[0], spot[1], spot[2]);
      if (!w) addNative('wolf', spot[0], spot[1], spot[2]);
      return;
    }
    addNative(kind, spot[0], spot[1], spot[2]);
  }

  setInterval(function () {
    try { ensureYew(); } catch (e) { WIN.__mob389err = String(e && e.message || e); }
    try { biomeSpawn(); } catch (e) { WIN.__mob389err = String(e && e.message || e); }
  }, 900);

  WIN.__firmMobs389 = {
    debug: function () {
      var spot = null, top = null, dry = null;
      try { spot = surfaceSpot(); } catch (e) { spot = String(e); }
      try { top = groundTop(Math.floor(P.x), Math.floor(P.z)); } catch (e) { top = String(e); }
      try { dry = dryAt(Math.floor(P.x), Math.floor(P.z)); } catch (e) { dry = String(e); }
      var wild = 0;
      try { wild = (WIN.__scottishWildlife335 && WIN.__scottishWildlife335.active) ? WIN.__scottishWildlife335.active.length : 0; } catch (_) {}
      return { spot: spot, top: top, dry: dry, near: countNear(48), wild: wild, mobs: typeof mobs !== 'undefined' ? mobs.length : -1, noMobs: noMobs(), firm: firm(), W: W, D: D, reg: regionAt(P.x, P.z), err: WIN.__mob389err || null };
    },
    bossHome: bossHome,
    livingBoss: livingBoss,
    treemenNear: treemenNear,
    regionAt: regionAt,
    dryAt: dryAt
  };
})();
