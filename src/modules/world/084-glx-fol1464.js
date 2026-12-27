
/* ===================== GLX-FOL1464 (v1.2.181): on a New or Reset UK-map world, grow
   breakable grass, two-block tall grass, wildflowers and regional trees AFTER the
   land surface is finished, without changing the terrain shape or grass-block textures.
   Off: window.__noFol1464 = 1.

   GLX-GRASSLOOK1466: optional 3D blade look on those breakable grass plants, off by
   default (the painted tuft and flower pictures are the one grass you see). Turn it
   on with window.__noGrassLook1466 = 0. The ground overlay (GLX-GRASS1435) also stays
   off by default; turn it back on with window.__noGrass1435 = 0.
   ===================== */
(function fol1464(WIN) {
  const U = WIN.__fol1464 = {err: null, on: 0, done: 0, treesDone: 0, plants: 0, flowers: 0, tall: 0, doubleTall: 0, trees: 0, treeTried: 0, ms: 0, look: 0, lookN: 0, sx: 0, sz: 0, why: null};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  const FOL = !WIN.__noFol1464;
  /* The 3D blade look sat on the plant blocks as a second dark carpet over the
     turf. Default it off so the breakable tuft and flower pictures are the one
     grass you see and can cut. Turn it on with window.__noGrassLook1466 = 0. */
  if (WIN.__noGrassLook1466 === undefined) WIN.__noGrassLook1466 = 1;
  const LOOK = !WIN.__noGrassLook1466;

  const hs = (x, y, z, seed) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const dimOK = () => { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur); } catch (_) { return true; } };
  const elig = () => {
    try {
      return FOL && typeof W === 'number' && W > 100 && typeof genVer !== 'undefined' && genVer >= (typeof GEN9 !== 'undefined' ? GEN9 : 9)
        && !(typeof cityGen !== 'undefined' && cityGen) && dimOK() && world;
    } catch (_) { return false; }
  };

  function topSolid(x, z) {
    if (x < 0 || z < 0 || x >= W || z >= D) return 0;
    let hh = (typeof SEA === 'number' ? SEA : 41);
    try { if (typeof g9cols !== 'undefined' && g9cols) { const v = g9cols[(x * D + z) * 2]; if (v) hh = v; } } catch (_) {}
    const yHi = Math.min(H - 2, hh + 24), yLo = Math.max(1, hh - 6);
    const base = x * H * D + z;
    for (let y = yHi; y >= yLo; y--) {
      const b = world[base + y * D];
      if (!b || b === T.WATER || b === T.LAVA) continue;
      if (typeof LEAFY !== 'undefined' && LEAFY[b]) continue;
      if (typeof LOGGY !== 'undefined' && LOGGY[b]) continue;
      if (typeof PLANT !== 'undefined' && PLANT[b] === 1) continue;
      if (b === T.TORCH) continue;
      return y;
    }
    return 0;
  }

  function nearCastle(x, z, R) {
    try {
      const cs = (typeof g9castles !== 'undefined' && g9castles) || [];
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i], rr = (c[0] === 'citadel' ? 34 : 26) + (R || 0);
        if (Math.hypot(x - c[1], z - c[2]) < rr) return true;
      }
    } catch (_) {}
    return false;
  }

  function hasTreeNear(x, z, R) {
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const ax = x + dx, az = z + dz;
      if (ax < 1 || az < 1 || ax >= W - 1 || az >= D - 1) continue;
      const g = topSolid(ax, az);
      if (!g) continue;
      const base = ax * H * D + az;
      for (let y = g; y <= Math.min(H - 2, g + 14); y++) {
        const b = world[base + y * D];
        if (typeof LOGGY !== 'undefined' && LOGGY[b]) return true;
      }
    }
    return false;
  }

  /* Skip the default 666,932 pad (isDefault666). Prefer the official east-shore
     spawn, then a retargeted g9/__v1308 spawn, then the player, so the 12–40
     tree ring centres on the exact walk-out point (680,948 on a 2x world). */
  const isDef666 = (x, z) => {
    try {
      const Q = WIN.__qr1398;
      if (Q && typeof Q.isDefault666 === 'function') return !!Q.isDefault666(x, z);
      if (typeof W === 'number' && W >= 1600) {
        const xx = +x, zz = +z;
        return xx >= 664 && xx < 669 && zz >= 900 && zz <= 980;
      }
    } catch (_) {}
    return false;
  };
  const asXZ = (s) => {
    if (!s) return null;
    if (s.length >= 3) return [s[0], s[2]];
    if (s.length >= 2) return [s[0], s[1]];
    return null;
  };
  const spawnXZ = () => {
    try {
      if (typeof P !== 'undefined' && P && isFinite(P.x) && typeof started !== 'undefined' && started && !isDef666(P.x, P.z))
        return [P.x, P.z];
    } catch (_) {}
    try {
      const s = WIN.__v1308 && __v1308.spawn;
      const xz = asXZ(s);
      if (xz && !isDef666(xz[0], xz[1]) && !((xz[0] | 0) === (W >> 1) && (xz[1] | 0) === (D >> 1))) return xz;
    } catch (_) {}
    try {
      if (typeof g9spawn !== 'undefined' && g9spawn) {
        const xz = asXZ(g9spawn);
        if (xz && !isDef666(xz[0], xz[1]) && !((xz[0] | 0) === (W >> 1) && (xz[1] | 0) === (D >> 1))) return xz;
      }
    } catch (_) {}
    try {
      const Q = WIN.__qr1398;
      if (Q && typeof Q.officialXZ === 'function') {
        const o = Q.officialXZ();
        if (o && o.length >= 2 && isFinite(o[0]) && !isDef666(o[0], o[1])) return [o[0], o[1]];
      }
    } catch (_) {}
    return [W >> 1, D >> 1];
  };
  const spawnIsRetargeted = () => {
    try {
      const [sx, sz] = spawnXZ();
      if (sx == null || sz == null) return false;
      if ((sx | 0) === (W >> 1) && (sz | 0) === (D >> 1)) return false;
      if (isDef666(sx, sz)) return false;
      return true;
    } catch (_) { return false; }
  };
  function growTree(x, z, sp) {
    const g = topSolid(x, z);
    if (!g || g <= (typeof SEA === 'number' ? SEA : 41) || g + 12 >= H) return false;
    const pine = (sp === 'pine' || sp === 'yew' || sp === 'juniper');
    const log = pine ? (T.PINELOG || 135) : (T.LOG || 8);
    const leaf = pine ? (T.PINELEAVES || T.NEEDLES || 146) : (T.LEAVES || 9);
    const th = 6;
    const put = (bx, by, bz, b) => {
      if (bx < 1 || bz < 1 || bx >= W - 1 || bz >= D - 1 || by < 1 || by >= H - 1) return;
      const i = (bx * H + by) * D + bz;
      if (world[i] === T.AIR) world[i] = b;
    };
    for (let y = 1; y <= th; y++) put(x, g + y, z, log);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + Math.abs(dy) < 5) put(x + dx, g + th + dy, z + dz, leaf);
    }
    return true;
  }

  function decorate(why) {
    if (!elig() || (U.done && U.treesDone)) return U;
    const t0 = performance.now();
    const seed = ((typeof gSeed === 'number' ? gSeed : 7) ^ 0x1464) >>> 0 || 7;
    const TG = T.TALLGRASS, TH = T.THISTLE, DA = T.DANDELION, DF = T.DAFFODIL, BL = T.BLUEBELL;
    const FE = T.FERN || 238, RE = T.REEDS || 239, GR = T.GRASS, HE = T.HEATHER, AIR = T.AIR;
    const [sx, sz] = spawnXZ();
    U.sx = sx | 0; U.sz = sz | 0;
    let bx = -1e9, bz = -1e9;
    try { if (WIN.__v1308 && __v1308.ben) { bx = __v1308.ben[0]; bz = __v1308.ben[1]; } } catch (_) {}

    let plants = U.plants || 0, flowers = U.flowers || 0, tall = U.tall || 0, dbl = U.doubleTall || 0;
    const put = (x, y, z, id) => {
      if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 1) return false;
      const i = (x * H + y) * D + z;
      if (world[i] !== AIR) return false;
      world[i] = id;
      return true;
    };

    if (!U.done) {
    for (let x = 2; x < W - 2; x++) {
      for (let z = 2; z < D - 2; z++) {
        if (nearCastle(x, z, 2)) continue;
        const g = topSolid(x, z);
        if (!g || g <= (typeof SEA === 'number' ? SEA : 41)) continue;
        const gi = (x * H + g) * D + z;
        const ground = world[gi];
        if (ground !== GR && ground !== HE) continue;
        if (world[gi + D] !== AIR) continue;
        const dSpawn = Math.hypot(x - sx, z - sz);
        const r = hs(x, 7, z, seed);
        let sp = 'oak';
        try { if (WIN.__bio && __bio.at) sp = __bio.at(x, z) || 'oak'; } catch (_) {}

        /* --- plants and flowers (skip the exact spawn pad) --- */
        if (dSpawn >= 2) {
          if (ground === HE) {
            if (r < 0.03 && put(x, g + 1, z, TH)) { plants++; flowers++; }
          } else {
            let placed = false;
            if (sp === 'birch' && r < 0.07) {
              const fl = r < 0.025 ? BL : r < 0.05 ? DF : DA;
              if (put(x, g + 1, z, fl)) { plants++; flowers++; placed = true; }
            } else if (sp === 'rowan' && r < 0.04) {
              if (put(x, g + 1, z, TH)) { plants++; flowers++; placed = true; }
            } else if (sp === 'pine' && r < 0.04 && FE) {
              if (put(x, g + 1, z, FE)) { plants++; placed = true; }
            } else if (sp === 'alder' && r < 0.03 && RE) {
              if (put(x, g + 1, z, RE)) { plants++; placed = true; }
            }
            if (!placed) {
              if (r < 0.03) { if (put(x, g + 1, z, TH)) { plants++; flowers++; } }
              else if (r < 0.05) { if (put(x, g + 1, z, DA)) { plants++; flowers++; } }
              else if (r < 0.065) { if (put(x, g + 1, z, DF)) { plants++; flowers++; } }
              else if (r < 0.08) { if (put(x, g + 1, z, BL)) { plants++; flowers++; } }
              else if (r < 0.28) {
                if (put(x, g + 1, z, TG)) {
                  plants++; tall++;
                  if (hs(x, 8, z, seed) < 0.22 && g + 2 < H - 1 && world[gi + 2 * D] === AIR) {
                    if (put(x, g + 2, z, TG)) { dbl++; plants++; tall++; }
                  }
                }
              }
            }
          }
        }

      }
    }

    } /* plant pass */
    if (!U.done) {
      U.plants = plants; U.flowers = flowers; U.tall = tall; U.doubleTall = dbl;
      U.done = 1; U.on = 1; U.why = why || 'ok';
      try { dirtyAll = true; } catch (_) {}
      U.lookDirty = 1;
    }

    /* Trees only after spawn has been retargeted (scot may return a promise
       and finishScaledSurface runs before retargetSpawn). */
    if (!U.treesDone && spawnIsRetargeted()) {
      let trees = U.trees || 0, tried = 0;
      const midR = [];
      for (let x = Math.max(2, (sx | 0) - 40); x <= Math.min(W - 3, (sx | 0) + 40); x++) {
        for (let z = Math.max(2, (sz | 0) - 40); z <= Math.min(D - 3, (sz | 0) + 40); z++) {
          if (nearCastle(x, z, 2)) continue;
          const dSpawn = Math.hypot(x - sx, z - sz);
          if (dSpawn < 12 || dSpawn >= 40) continue;
          if (Math.hypot(x - bx, z - bz) <= 50) continue;
          const g = topSolid(x, z);
          if (!g || g <= (typeof SEA === 'number' ? SEA : 41)) continue;
          const ground = world[(x * H + g) * D + z];
          if (ground !== GR) continue;
          let sp = 'oak';
          try { if (WIN.__bio && __bio.at) sp = __bio.at(x, z) || 'oak'; } catch (_) {}
          const pTree = (sp === 'oak' || sp === 'hawthorn' || sp === 'blackthorn') ? 0.010 : 0.014;
          if (hs(x, 13, z, seed) < pTree && !hasTreeNear(x, z, 6)) {
            tried++;
            let grew = false;
            try {
              if (WIN.__c80grow && typeof __c80grow === 'function') { __c80grow(sp, x, z); grew = true; }
              else grew = growTree(x, z, sp);
            } catch (e) { ERR('tree', e); }
            if (grew) trees++;
          }
        }
      }
      if (trees === 0) {
        const spots = [[18, 0], [-18, 0], [0, 18], [0, -18], [15, 12], [-15, 12], [15, -12], [-15, -12], [22, 8], [-22, 8]];
        for (let i = 0; i < spots.length && trees < 4; i++) {
          const x = (sx + spots[i][0]) | 0, z = (sz + spots[i][1]) | 0;
          if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) continue;
          if (nearCastle(x, z, 2) || Math.hypot(x - bx, z - bz) <= 50) continue;
          const g = topSolid(x, z);
          if (!g || world[(x * H + g) * D + z] !== GR) continue;
          if (hasTreeNear(x, z, 5)) continue;
          let sp = 'oak';
          try { if (WIN.__bio && __bio.at) sp = __bio.at(x, z) || 'oak'; } catch (_) {}
          tried++;
          try { if (growTree(x, z, sp)) trees++; } catch (e) { ERR('treeG', e); }
        }
      }
      U.trees = trees; U.treeTried = tried; U.treesDone = 1; U.whyTree = why || 'ok';
      try { dirtyAll = true; } catch (_) {}
    }

    U.ms = Math.round(performance.now() - t0) + (U.ms || 0);
    return U;
  }
  U.decorate = decorate;

  /* Breaking the top of a two-block tall grass also clears the stem (the bottom
     already knocks the plant above off through breakAt). */
  try {
    if (typeof breakAt === 'function' && !breakAt.__fol1464) {
      const br0 = breakAt;
      breakAt = function (x, y, z) {
        let partner = false;
        try {
          if (FOL && typeof T !== 'undefined' && getB(x, y, z) === T.TALLGRASS && getB(x, y - 1, z) === T.TALLGRASS)
            partner = true;
        } catch (_) {}
        const r = br0.apply(this, arguments);
        try { if (partner) setB(x, y - 1, z, T.AIR); } catch (_) {}
        try { U.lookDirty = 1; } catch (_) {}
        return r;
      };
      breakAt.__fol1464 = 1;
    }
  } catch (e) { ERR('break', e); }

  try {
    const Ahook = () => {
      const A = WIN.__c341;
      if (!A || typeof A.scot !== 'function' || A.scot.__fol1464) return !!(A && A.scot && A.scot.__fol1464);
      const s0 = A.scot;
      A.scot = function () {
        const r = s0.apply(this, arguments);
        const go = () => { try { decorate('scot'); } catch (e) { ERR('scot', e); } };
        if (r && typeof r.then === 'function') r.then(go, go);
        else go();
        return r;
      };
      A.scot.__fol1464 = 1;
      return true;
    };
    if (!Ahook()) { const t = setInterval(() => { if (Ahook()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  } catch (e) { ERR('hookScot', e); }

  try {
    const V = WIN.__v1308;
    if (V && typeof V.retargetSpawn === 'function' && !V.retargetSpawn.__fol1464) {
      const r0 = V.retargetSpawn;
      V.retargetSpawn = function () {
        const r = r0.apply(this, arguments);
        try { decorate('retarget'); } catch (e) { ERR('retarget', e); }
        return r;
      };
      V.retargetSpawn.__fol1464 = 1;
    }
    if (V && typeof V.finishScaledSurface === 'function' && !V.finishScaledSurface.__fol1464) {
      const f0 = V.finishScaledSurface;
      V.finishScaledSurface = function () {
        const r = f0.apply(this, arguments);
        /* decorate() runs from the scot wrapper after retargetSpawn, not here. */
        return r;
      };
      V.finishScaledSurface.__fol1464 = 1;
    }
  } catch (e) { ERR('hookSurf', e); }

  try {
    const ser = serialize;
    serialize = function () {
      const d = ser.apply(this, arguments);
      try { if (d && U.done) d.fol1464 = 1; } catch (_) {}
      return d;
    };
    const ap = applySave;
    applySave = function (d) {
      const r = ap.apply(this, arguments);
      try { if (d && d.fol1464) { U.done = 1; U.treesDone = 1; } } catch (_) {}
      return r;
    };
  } catch (e) { ERR('save', e); }

  /* If scot/surface already ran before this script hooked them (or a new world
     is still settling), decorate once the UK mark and surface pass are in. */
  try {
    let tries = 0;
    const poll = setInterval(() => {
      tries++;
      try {
        if ((U.done && U.treesDone) || !FOL) { clearInterval(poll); return; }
        const mk = () => { try { const m = (typeof T !== 'undefined' && T.OBSIDIAN) || 73; return world && world[(1 * H + 1) * D + 1] === m && world[(1 * H + 1) * D + 2] === m; } catch (_) { return false; } };
        const surf = WIN.__v1308 && __v1308.surfMs != null && __v1308.surfMs >= 0;
        if (elig() && mk() && (surf || tries > 40) && typeof started !== 'undefined' && started) {
          decorate('poll');
          if (U.done && U.treesDone) clearInterval(poll);
        }
        if (tries > 360) clearInterval(poll);
      } catch (e) { ERR('poll', e); clearInterval(poll); }
    }, 500);
  } catch (e) { ERR('poll0', e); }

  /* C81 tufts are a non-breakable visual grass layer (photo graphics only).
     Keep them hidden while the 1435 overlay is off, so they do not sit on the turf
     as a second carpet. Re-enable with the overlay (__noGrass1435 = 0). */
  try {
    const hideC81 = () => {
      try {
        if (WIN.__noGrass1435 === 0) return;
        const im = WIN.__c81tuft;
        if (im) { im.visible = false; try { im.layers.set(30); } catch (_) {} }
      } catch (_) {}
    };
    hideC81();
    const t = setInterval(hideC81, 1000);
    setTimeout(() => clearInterval(t), 60000);
  } catch (e) { ERR('c81', e); }

  /* ---------- 3D blade look on breakable tall-grass plants ---------- */
  if (LOOK && typeof THREE !== 'undefined') (function look() {
    const L = WIN.__grassLook1466 = {err: null, on: 0, n: 0, builds: 0, ms: 0};
    const touch = typeof touchMode !== 'undefined' && !!touchMode;
    const lowMem = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
    const TVUA = /\b(TV|AFT[A-Z]*|BRAVIA|SmartTV|SMART-TV|CrKey|Tizen|Web0S|WebOS|GoogleTV|AndroidTV)\b/i.test(navigator.userAgent || '');
    const LO = touch || lowMem || TVUA;
    const RAD = LO ? 20 : 28;
    const MAX = Math.ceil(Math.PI * (RAD + 2) * (RAD + 2));
    const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
    const _c = new THREE.Color();
    let mesh = null, pal = null, uTime = {value: 0}, uSun = {value: new THREE.Vector3(0.35, 0.8, 0.3)}, uCam = {value: new THREE.Vector3()}, hidden = 0;

    function samplePalette() {
      try {
        const im = (typeof texImg !== 'undefined' && texImg && texImg.grass_side) ||
          (typeof texCache !== 'undefined' && texCache.grass_side && texCache.grass_side.image);
        if (!im) return null;
        const c = document.createElement('canvas');
        const w = im.width || im.naturalWidth || 0, h = im.height || im.naturalHeight || 0;
        if (!w || !h) return null;
        c.width = w; c.height = h;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const data = g.getImageData(0, 0, w, Math.max(1, (h * 0.22) | 0)).data;
        let r = 0, gv = 0, b = 0, n = 0, r2 = 0, g2 = 0, b2 = 0, n2 = 0;
        for (let i = 0; i < data.length; i += 16) {
          const R = data[i], G = data[i + 1], B = data[i + 2];
          if (G > R + 6) { r += R; gv += G; b += B; n++; if (G > gv / Math.max(1, n) ) { r2 += R; g2 += G; b2 += B; n2++; } }
        }
        if (!n) return null;
        return {
          root: [(r / n) * 0.45 / 255, (gv / n) * 0.42 / 255, (b / n) * 0.40 / 255],
          mid:  [(r / n) / 255, (gv / n) / 255, (b / n) / 255],
          tip:  [Math.min(1, (n2 ? r2 / n2 : r / n) * 1.15 / 255), Math.min(1, (n2 ? g2 / n2 : gv / n) * 1.25 / 255), Math.min(1, (n2 ? b2 / n2 : b / n) * 0.85 / 255)]
        };
      } catch (_) { return null; }
    }

    function bladeGeom() {
      /* 5 tapered 2-segment blades baked into one clump (shared geometry). */
      const pos = [], nrm = [], col = [], idx = [];
      const pal0 = pal || {root: [0.14, 0.22, 0.07], mid: [0.28, 0.48, 0.14], tip: [0.45, 0.72, 0.18]};
      let vi = 0;
      const lerp = (a, b, t) => a + (b - a) * t;
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + k * 0.31;
        const ox = Math.cos(ang) * (0.08 + (k % 3) * 0.05);
        const oz = Math.sin(ang) * (0.08 + (k % 2) * 0.06);
        const ht = 0.72 + (k % 3) * 0.16;
        const lean = 0.08 + (k % 2) * 0.05;
        const lx = Math.cos(ang) * lean, lz = Math.sin(ang) * lean;
        const w0 = 0.045, w1 = 0.028, w2 = 0.006;
        const NX = -Math.sin(ang), NZ = Math.cos(ang);
        const segs = [[0, 0, w0, pal0.root], [0.45, 0.4, w1, pal0.mid], [1, 1, w2, pal0.tip]];
        const ring = [];
        for (const [t, up, w, pc] of segs) {
          const y = t * ht, x = ox + lx * up, z = oz + lz * up;
          const a = vi++, b = vi++;
          pos.push(x - NX * w, y, z - NZ * w, x + NX * w, y, z + NZ * w);
          nrm.push(NX, 0.15, NZ, NX, 0.15, NZ);
          col.push(pc[0], pc[1], pc[2], pc[0], pc[1], pc[2]);
          ring.push(a, b);
        }
        for (let s = 0; s < 2; s++) {
          const a = ring[s * 2], b = ring[s * 2 + 1], c = ring[s * 2 + 2], d = ring[s * 2 + 3];
          idx.push(a, c, b, b, c, d);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    }

    function makeMat() {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: uTime, uSun: uSun, uCam: uCam,
          fogColor: {value: new THREE.Color(0xc8dce8)}, fogNear: {value: 10}, fogFar: {value: 80}
        },
        vertexShader: [
          'uniform float uTime; uniform vec3 uCam;',
          'varying vec3 vCol; varying float vH; varying vec3 vW;',
          'void main(){',
          '  vec3 p = position;',
          '  vH = p.y;',
          '  float gust = sin(uTime * 0.7 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.29);',
          '  float flutter = sin(uTime * 3.1 + instanceMatrix[3].x * 1.7) * 0.15;',
          '  p.x += (gust * 0.10 + flutter * 0.04) * p.y;',
          '  p.z += (cos(uTime * 0.55 + instanceMatrix[3].z * 0.33) * 0.08) * p.y;',
          '  vec4 w = instanceMatrix * vec4(p, 1.0);',
          '  vW = w.xyz;',
          '  vCol = color * instanceColor;',
          '  gl_Position = projectionMatrix * viewMatrix * w;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uSun; uniform vec3 uCam; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;',
          'varying vec3 vCol; varying float vH; varying vec3 vW;',
          'void main(){',
          '  vec3 V = normalize(uCam - vW);',
          '  vec3 S = normalize(uSun);',
          '  float wrap = 0.55 + 0.45 * max(dot(vec3(0.0,1.0,0.0), S), 0.0);',
          '  float back = pow(max(dot(V, S), 0.0), 3.5) * (0.3 + 0.7 * clamp(vH, 0.0, 1.0));',
          '  vec3 col = vCol * wrap + vec3(0.20, 0.30, 0.04) * back;',
          '  float fd = length(uCam - vW);',
          '  float f = smoothstep(fogNear, fogFar, fd);',
          '  gl_FragColor = vec4(mix(col, fogColor, f), 1.0);',
          '}'
        ].join('\n'),
        vertexColors: true, side: THREE.DoubleSide, fog: false
      });
      mat.userData.g1466 = 1;
      return mat;
    }

    function hideOld(on) {
      return; /* v1.2.353: keep original Glencraft grass textures steady & visible */
      try {
        if (typeof PLANT_MATS === 'undefined' || typeof T === 'undefined') return;
        const L = [].concat(PLANT_MATS[T.TALLGRASS] || []);
        for (let i = 0; i < L.length; i++) {
          const m = L[i]; if (!m) continue;
          if (m.userData.fol1464vis === undefined) m.userData.fol1464vis = (m.visible !== false);
          m.visible = on ? false : m.userData.fol1464vis;
        }
        hidden = on ? 1 : 0;
      } catch (e) { ERR('hide', e); }
    }

    function ensure() {
      if (mesh) return mesh;
      pal = samplePalette();
      const geom = bladeGeom();
      const mat = makeMat();
      mesh = new THREE.InstancedMesh(geom, mat, MAX);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.name = 'g1466plants';
      mesh.userData.g1466 = 1;
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
      try { if (typeof scene !== 'undefined') scene.add(mesh); } catch (_) {}
      return mesh;
    }

    function rebuild() {
      if (typeof SET !== 'undefined' && SET && SET.noFoliage) {
        if (mesh) mesh.visible = false;
        hideOld(false);
        L.n = 0; return;
      }
      if (!world || typeof P === 'undefined' || !P) return;
      hideOld(true);
      const t0 = performance.now();
      pal = pal || samplePalette();
      const im = ensure();
      if (!im.parent && typeof scene !== 'undefined') try { scene.add(im); } catch (_) {}
      const px = Math.floor(P.x), pz = Math.floor(P.z), py = Math.floor(P.y);
      const TG = T.TALLGRASS;
      let n = 0;
      const x0 = Math.max(1, px - RAD), x1 = Math.min(W - 2, px + RAD);
      const z0 = Math.max(1, pz - RAD), z1 = Math.min(D - 2, pz + RAD);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const dx = x - px, dz = z - pz; if (dx * dx + dz * dz > RAD * RAD) continue;
        const yLo = Math.max(1, py - 24), yHi = Math.min(H - 2, py + 24);
        const base = x * H * D + z;
        for (let y = yLo; y <= yHi; y++) {
          if (world[base + y * D] !== TG) continue;
          const below = world[base + (y - 1) * D] === TG;
          if (below) continue; /* stem already drawn with the top */
          const above = world[base + (y + 1) * D] === TG;
          const hgt = above ? 1.85 : 1.0;
          const yaw = hs(x, 3, z, 1466) * Math.PI * 2;
          _p.set(x + 0.5, y, z + 0.5);
          _q.setFromAxisAngle(_s.set(0, 1, 0), yaw);
          const sc = 0.9 + hs(x, 4, z, 1466) * 0.25;
          _s.set(sc, hgt * sc, sc);
          _m4.compose(_p, _q, _s);
          im.setMatrixAt(n, _m4);
          const j = hs(x, 5, z, 1466);
          _c.setRGB(0.92 + j * 0.1, 0.95 + j * 0.08, 0.88 + j * 0.06);
          try { if (WIN.__bioTintC) __bioTintC(_c, x, z); } catch (_) {}
          im.setColorAt(n, _c);
          n++;
          if (n >= MAX) break;
        }
        if (n >= MAX) break;
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.visible = n > 0;
      L.n = n; L.builds++; L.ms = Math.round(performance.now() - t0); L.on = 1;
      U.look = 1; U.lookN = n;
    }

    let lastX = 1e9, lastZ = 1e9;
    const tick = () => {
      try {
        if (typeof SET !== 'undefined' && SET && SET.noFoliage) { if (mesh) mesh.visible = false; U.lookDirty = 1; return; }
        if (typeof started !== 'undefined' && started && typeof P !== 'undefined' && P) {
          uTime.value = (typeof performance !== 'undefined' ? performance.now() : 0) * 0.001;
          try {
            if (typeof camera !== 'undefined' && camera) uCam.value.copy(camera.position);
            else uCam.value.set(P.x, P.y + 1.6, P.z);
          } catch (_) {}
          try {
            if (typeof scene !== 'undefined' && scene && mesh && mesh.material && mesh.material.uniforms) {
              if (scene.fog) {
                mesh.material.uniforms.fogColor.value.copy(scene.fog.color);
                mesh.material.uniforms.fogNear.value = scene.fog.near;
                mesh.material.uniforms.fogFar.value = scene.fog.far;
              }
            }
            const sun = scene && scene.children && scene.children.find && null;
            /* keep a high sun vector; sky wrappers may expose a better one later */
          } catch (_) {}
          const moved = Math.abs(P.x - lastX) >= 2 || Math.abs(P.z - lastZ) >= 2;
          if (moved || U.lookDirty || !L.builds) { lastX = P.x; lastZ = P.z; U.lookDirty = 0; rebuild(); }
        }
      } catch (e) { if (!L.err) L.err = String(e && e.message || e).slice(0, 200); }
    };
    const iv = setInterval(tick, 200);
    U._lookTick = iv;
    try {
      if (typeof setB === 'function' && !setB.__fol1464) {
        const s0 = setB;
        setB = function (x, y, z, b) {
          const r = s0.apply(this, arguments);
          try { if (b === T.TALLGRASS || arguments[3] === T.AIR) U.lookDirty = 1; } catch (_) {}
          return r;
        };
        setB.__fol1464 = 1;
      }
    } catch (e) { ERR('setB', e); }
  })();
})(typeof window !== 'undefined' ? window : this);
