
/* GLX-MAIN-BIOMES-364 v2: MAIN UK & IRELAND BIOME LOOK UPGRADE, built on the circular disc world (GLX-DISC-MAP-364).
   Every main UK & Ireland region gets its own dense, natural look using Glencraft's EXISTING blocks only
   (no new blocks, no texture changes, no height changes, castles, villages, paths and huts untouched):
   - Oak Woods (spawn, Midlands & Southern England): dense mixed Oak + Silver Birch woodland, layered canopies, mossy podzol floors, ferns, wildflowers, clearings.
   - Scots Pine Woods (Highlands): dense tall Scots Pine groves, mossy boulders, heather + fern floor, granite/stone outcrops. No warm tones in Scotland.
   - Northern Highlands Alpine: snowline feathered through stone, gravel, slate and heather down to the pine treeline.
   - Birch Woods: dense Silver Birch groves, bright grass, ferns, moss.
   - Heather Moor & Peat: purple heather, peat patches, mossy stones, thistles, sparse windswept juniper.
   - Alder Fens: Alder stands, mossy banks, mud/peat edges, reeds.
   - Snowdonia: dark slate & stone peaks, heather slopes, snowy ridges, stunted pines.
   - Ancient Yew Woods: dense Yew groves, deep moss carpets, ferns.
   - Hawthorn & Blackthorn Scrub: dark russet deadwood, bare thickets, fallen logs, peat/mud/slate soil.
   - Ireland (rolling hills only): Juniper Moor, Emerald Glens, Killarney Woods.
   Exposed cliff sides (dirt / sandstone walls) are dressed with regional rock strata and moss.
   Region borders are feathered with domain-warped noise.
   Streamed land is restyled inside the block generator and getB, so nothing is written to saves.
   Stored square natural blocks are restyled near the player and put back before every save.
   Generation-time math only, zero per-frame loops. Off-switch: ?noMainBiomes364=1 or window.__noMainBiomes364 = 1. */
(function glxMainBiomes364v2(WIN) {
  'use strict';
  const _qsOff364 = /[?&]noMainBiomes364=1\b/.test(location.search || ''); 
  /* mirrored off-switch: reading an unset property off window on every block read was costly */
  let _offRaw = WIN.__noMainBiomes364, _offOn = !!_offRaw, _offMirror = false;
  try {
    Object.defineProperty(WIN, '__noMainBiomes364', { configurable: true, enumerable: false, get() { return _offRaw; }, set(v) { _offRaw = v; _offOn = !!v; } });
    _offMirror = true;
  } catch (_) {}
  const OFF = _offMirror ? () => _offOn || _qsOff364 : () => !!(WIN.__noMainBiomes364 || _qsOff364);
  const U = WIN.__mainBiomes364 = { v: 2, on: 0, off: 0, err: null, hooked: 0, genCalls: 0, genChanged: 0, storedChanged: 0, storedCols: 0, restored: 0, trees: 0, cliff: 0, region: '', counts: {} };
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 220); };
  if (OFF()) { U.off = 1; return; }
  U.on = 1;

  const hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + 41.9) * 43758.5453; return s - Math.floor(s); };
  const vcI = new Float64Array(16384).fill(NaN), vcJ = new Float64Array(16384), vcV = new Float64Array(16384 * 4);
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
    const s = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 16383, o = s << 2;
    if (vcI[s] !== i || vcJ[s] !== j) { vcI[s] = i; vcJ[s] = j; vcV[o] = lh(i, j); vcV[o + 1] = lh(i + 1, j); vcV[o + 2] = lh(i, j + 1); vcV[o + 3] = lh(i + 1, j + 1); }
    return (vcV[o] * (1 - u) + vcV[o + 1] * u) * (1 - w) + (vcV[o + 2] * (1 - u) + vcV[o + 3] * u) * w; };
  const lhI = new Float64Array(32768).fill(NaN), lhJ = new Float64Array(32768), lhV = new Float64Array(32768);
  function lh(i, j) {
    const s = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 32767;
    if (lhI[s] === i && lhJ[s] === j) return lhV[s];
    const v = hs(i, j); lhI[s] = i; lhJ[s] = j; lhV[s] = v; return v;
  }
  const fbm = (x, z) => vn(x, z) * 0.55 + vn(x * 2.1 + 5.2, z * 2.1 - 3.1) * 0.3 + vn(x * 4.3 - 7.7, z * 4.3 + 1.9) * 0.15;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const ss = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };

  const inHome = () => !OFF() && !(DIM && DIM.cur) && W >= 600 && started;
  const inSq = (x, z) => x >= 0 && x < W && z >= 0 && z < D;
  const disc = () => { const d = WIN.__discMap364; return d && typeof d.sample === 'function' && d.on !== 0 ? d : null; };

  /* ---------- block ids (existing blocks only) ---------- */
  let ID = null;
  function ids() {
    if (ID) return ID;
    const n = (k, d) => (typeof T !== 'undefined' && typeof T[k] === 'number') ? T[k] : d;
    ID = {
      GRASS: 1, DIRT: 2, STONE: 3, HEATHER: 4, WATER: 5, SAND: 6, PEAT: 7, LOG: 8, LEAVES: 9, COBBLE: 12, MUD: 79, SANDSTONE: 77, DEEPSLATE: n('DEEPSLATE', 133),
      TALLGRASS: 15, THISTLE: 16, DANDELION: 60, DAFFODIL: 61, BLUEBELL: 62, BLOSSOM: 134,
      PINELOG: n('PINELOG', 135), BIRCHLOG: n('BIRCHLOG', 136), ROWANLOG: n('ROWANLOG', 137), ROTLOG: n('ROTLOG', 138), ALDERLOG: n('ALDERLOG', 139), YEWLOG: n('YEWLOG', 143),
      PINELEAVES: n('PINELEAVES', 146), BIRCHLEAVES: n('BIRCHLEAVES', 147), ROWANLEAVES: n('ROWANLEAVES', 148), ROTLEAVES: n('ROTLEAVES', 149), ALDERLEAVES: n('ALDERLEAVES', 215),
      YEWLEAVES: n('YEWLEAVES', 240), JUNIPERLEAVES: n('JUNIPERLEAVES', 250), HAWTHORNLEAVES: n('HAWTHORNLEAVES', 252), BLACKTHORNLEAVES: n('BLACKTHORNLEAVES', 253),
      PODZOL: n('PODZOL', 142), MOSS: n('MOSS', 144), MOSSBLK: n('MOSSBLK', n('MOSS', 144)), FERN: n('FERN', 238), REEDS: n('REEDS', 239),
      GRAVEL: n('GRAVEL', 202), SLATE: n('SLATE', 152), SNOW: n('PACKSNOW', 255), SNOWBLOCK: n('SNOWBLOCK', n('PACKSNOW', 255)), GRANITE: n('GRANITE', 3), ANDESITE: n('ANDESITE', 3),
      WSTONE: n('WSTONE', 156), PLANKS: 10
    };
    return ID;
  }
  let LOGS = null, LEAVS = null, PLANTS = null, GROUND = null, BUILT = null;
  function sets() {
    if (LOGS) return;
    const I = ids();
    LOGS = new Set([I.LOG, I.PINELOG, I.BIRCHLOG, I.ROWANLOG, I.ROTLOG, I.ALDERLOG, I.YEWLOG]);
    LEAVS = new Set([I.LEAVES, I.PINELEAVES, I.BIRCHLEAVES, I.ROWANLEAVES, I.ROTLEAVES, I.ALDERLEAVES, I.YEWLEAVES, I.JUNIPERLEAVES, I.HAWTHORNLEAVES, I.BLACKTHORNLEAVES, I.BLOSSOM]);
    PLANTS = new Set([I.TALLGRASS, I.THISTLE, I.DANDELION, I.DAFFODIL, I.BLUEBELL, I.FERN, I.REEDS]);
    GROUND = new Set([I.GRASS, I.DIRT, I.STONE, I.HEATHER, I.SAND, I.PEAT, I.MUD, I.COBBLE, I.PODZOL, I.MOSS, I.MOSSBLK, I.GRAVEL, I.SLATE, I.SNOW, I.SNOWBLOCK, I.SANDSTONE, I.WSTONE, I.DEEPSLATE, I.GRANITE, I.ANDESITE]);
    BUILT = new Set([I.PLANKS, 13, 14, 19, 28, 29, 63, 64, 65, 66, 67]);
  }
  const clsLUT = new Uint8Array(1024);
  sets();
  for (const v of LOGS) if (v >= 0 && v < 1024) clsLUT[v] |= 1;
  for (const v of LEAVS) if (v >= 0 && v < 1024) clsLUT[v] |= 2;
  for (const v of PLANTS) if (v >= 0 && v < 1024) clsLUT[v] |= 4;
  for (const v of GROUND) if (v >= 0 && v < 1024) clsLUT[v] |= 8;
  const lutOK = b => (b & 1023) === b;
  const isLog = b => lutOK(b) ? ((clsLUT[b] & 1) !== 0 || !!LOGGY[b]) : (LOGS.has(b) || !!LOGGY[b]);
  const isLeaf = b => lutOK(b) ? ((clsLUT[b] & 2) !== 0 || !!LEAFY[b]) : (LEAVS.has(b) || !!LEAFY[b]);
  const isPlant = b => lutOK(b) ? ((clsLUT[b] & 4) !== 0 || (PLANT[b] === 1 && b !== 178)) : (PLANTS.has(b) || (PLANT[b] === 1 && b !== 178));
  const isGround = b => lutOK(b) ? (clsLUT[b] & 8) !== 0 : GROUND.has(b);

  /* ---------- regions on the disc (local coords: lx east, lz south, disc units) ---------- */
  const SPOTS = [
    ['scots_pine', 10, -700], ['birch_woods', 20, -380], ['heather_moor', 30, -80], ['oak_woods', 200, 180],
    ['alder_fens', 430, 340], ['snowdonia', -250, 400], ['yew_woods', 50, 700], ['hawthorn_scrub', -340, 800]
  ];
  let _lcC = null, _lcW = -1, _lcD = -1, _lcDm = null;
  function localOf(x, z) {
    const dm = disc(); if (!dm || !dm.center) return null;
    if (_lcDm !== dm || _lcW !== W || _lcD !== D) { _lcC = dm.center(); _lcDm = dm; _lcW = W; _lcD = D; }
    const c = _lcC, s = W / 864;
    return [(x - c[0]) / s, (z - c[1]) / s];
  }
  // returns {reg, w: {region: weight}} with feathered, domain-warped borders
  const _ds = new Float64Array(SPOTS.length);
  function regionMix(x, z, sm) {
    const L = localOf(x, z); if (!L) return null;
    const lx = L[0], lz = L[1];
    const base = sm.region;
    if (base !== 'ocean' && base !== 'scots_pine' && base !== 'birch_woods' && base !== 'heather_moor' && base !== 'oak_woods' && base !== 'alder_fens' && base !== 'snowdonia' && base !== 'yew_woods' && base !== 'hawthorn_scrub' && base !== 'juniper_moor' && base !== 'emerald_glens' && base !== 'killarney_woods') return null;
    const wx = lx + (fbm(lx / 85 + 2.3, lz / 85 - 1.1) - 0.5) * 90 + (vn(lx / 28, lz / 28) - 0.5) * 22;
    const wz = lz + (fbm(lx / 85 - 4.7, lz / 85 + 6.1) - 0.5) * 90 + (vn(lx / 28 + 9, lz / 28 - 3) - 0.5) * 22;
    const w = {};
    const isIre = base === 'juniper_moor' || base === 'emerald_glens' || base === 'killarney_woods';
    if (isIre) {
      const a = ss((wz + 70) / 70 + 0.5), b = ss((wz - 150) / 70 + 0.5);   // juniper north, emerald middle, killarney south
      w.juniper_moor = 1 - a; w.emerald_glens = a * (1 - b); w.killarney_woods = b;
    } else {
      let sum = 0, dmin = Infinity; const ds = _ds;
      for (let i = 0; i < SPOTS.length; i++) { const d = Math.hypot(wx - SPOTS[i][1], wz - SPOTS[i][2]); ds[i] = d; dmin = Math.min(dmin, d); }
      for (let i = 0; i < SPOTS.length; i++) { const v = Math.exp(-(ds[i] - dmin) / 34); w[SPOTS[i][0]] = v; sum += v; }
      for (const k in w) w[k] /= sum;
      // far north Highlands: alpine snow zone feathered in
      const alp = ss((-wz - 790) / 110) * (w.scots_pine || 0);
      if (alp > 0) { w.alpine = alp; w.scots_pine -= alp; }
    }
    let reg = base, bw = -1;
    for (const k in w) if (w[k] > bw) { bw = w[k]; reg = k; }
    return { reg, w, lx, lz };
  }

  /* ---------- castles / built things stay untouched ---------- */
  const NONE = [];
  function nearCastle(x, z) {
    try { const cs = (typeof g9castles !== 'undefined' && g9castles) || NONE; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c) { const dx = x - c[1], dz = z - c[2]; if (dx * dx + dz * dz < 3600.01 && Math.hypot(dx, dz) < 60) return true; } } } catch (_) {}
    try { const g6 = WIN.__gb6; const bc = g6 && g6.blackC && g6.blackC(); if (bc) { const dx = x - bc[1], dz = z - bc[2]; if (dx * dx + dz * dz < 3600.01 && Math.hypot(dx, dz) < 60) return true; } } catch (_) {}
    return false;
  }

  /* ---------- column sampling through the disc ---------- */
  const topCache = new Map();
  function topOf(x, z) {
    const k = x * 131072 + z; let v = topCache.get(k); if (v !== undefined) return v;
    const dm = disc(); const sm = dm.sample(x, z);
    v = (!sm || sm.void) ? -9999 : Math.round(SEA + sm.h);
    topCache.set(k, v); if (topCache.size > 80000) topCache.clear();
    return v;
  }

  /* ---------- pick by blended weights ---------- */
  function pickW(w, table, r) {
    // table: region -> value ; r in [0,1)
    let acc = 0, last = null;
    for (const k in w) { if (w[k] <= 0.001) continue; acc += w[k]; last = table[k] !== undefined ? table[k] : last; if (r < acc) return table[k] !== undefined ? table[k] : null; }
    return last;
  }
  /* pickW with an identity table (region -> region) */
  function pickR(w, r) {
    let acc = 0, last = null;
    for (const k in w) { if (w[k] <= 0.001) continue; acc += w[k]; last = k; if (r < acc) return k; }
    return last;
  }

  /* ---------- trees ---------- */
  const TREE = {
    oak_woods:      { dens: 0.62, cell: 5, kinds: [['oak', 0.66], ['birch', 0.9], ['oak', 1]], h: [6, 9], shape: 'round' },
    scots_pine:     { dens: 0.66, cell: 5, kinds: [['pine', 0.86], ['birch', 1]], h: [9, 13], shape: 'pine' },
    alpine:         { dens: 0.22, cell: 6, kinds: [['pine', 1]], h: [6, 9], shape: 'pine' },
    birch_woods:    { dens: 0.64, cell: 5, kinds: [['birch', 0.84], ['oak', 0.93], ['alder', 1]], h: [7, 11], shape: 'birch' },
    heather_moor:   { dens: 0.07, cell: 7, kinds: [['juniper', 0.6], ['rowan', 1]], h: [3, 4], shape: 'scrub' },
    alder_fens:     { dens: 0.42, cell: 5, kinds: [['alder', 0.85], ['birch', 1]], h: [5, 8], shape: 'round' },
    snowdonia:      { dens: 0.2, cell: 6, kinds: [['pine', 0.6], ['oak', 0.8], ['rowan', 1]], h: [5, 7], shape: 'pine' },
    yew_woods:      { dens: 0.7, cell: 5, kinds: [['yew', 0.78], ['oak', 1]], h: [7, 10], shape: 'yew' },
    hawthorn_scrub: { dens: 0.4, cell: 5, kinds: [['dead', 0.45], ['blackthorn', 0.78], ['hawthorn', 1]], h: [4, 6], shape: 'scrub' },
    juniper_moor:   { dens: 0.1, cell: 7, kinds: [['juniper', 0.7], ['hawthorn', 1]], h: [3, 4], shape: 'scrub' },
    emerald_glens:  { dens: 0.34, cell: 6, kinds: [['oak', 0.6], ['birch', 0.82], ['alder', 1]], h: [6, 8], shape: 'round' },
    killarney_woods:{ dens: 0.66, cell: 5, kinds: [['oak', 0.45], ['yew', 0.75], ['alder', 0.9], ['birch', 1]], h: [7, 10], shape: 'round' }
  };
  const TREE_ID = Object.fromEntries(Object.keys(TREE).map(k => [k, k]));
  const WOOD = new Map();
  function woodIds(kind) { let w = WOOD.get(kind); if (w === undefined) { w = woodIds0(kind); WOOD.set(kind, w); } return w; }
  function woodIds0(kind) {
    const I = ids();
    switch (kind) {
      case 'oak': return [I.LOG, I.LEAVES];
      case 'birch': return [I.BIRCHLOG, I.BIRCHLEAVES];
      case 'pine': return [I.PINELOG, I.PINELEAVES];
      case 'alder': return [I.ALDERLOG, I.ALDERLEAVES];
      case 'yew': return [I.YEWLOG, I.YEWLEAVES];
      case 'rowan': return [I.ROWANLOG, I.ROWANLEAVES];
      case 'juniper': return [I.ROWANLOG, I.JUNIPERLEAVES];
      case 'dead': return [I.ROTLOG, 0];
      case 'blackthorn': return [I.ROTLOG, I.BLACKTHORNLEAVES];
      case 'hawthorn': return [I.ALDERLOG, I.HAWTHORNLEAVES];
    }
    return [I.LOG, I.LEAVES];
  }
  // tree candidate for a grid cell; returns null or {tx, tz, top, th, kind, shape, reg}
  const treeCache = new Map();
  function treeAt(cx, cz, cell) {
    const key = (cx + 4096) * 8192 * 16 + (cz + 4096) * 16 + cell;
    let t = treeCache.get(key); if (t !== undefined) return t;
    t = treeCalc(cx, cz, cell);
    treeCache.set(key, t); if (treeCache.size > 60000) treeCache.clear();
    return t;
  }
  /* upper bound on tree density for each grid size: treeCalc scales P0.dens by at most 1.45 */
  const DMAX = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const k in TREE) { const P0 = TREE[k]; DMAX[P0.cell] = Math.max(DMAX[P0.cell], P0.dens * 1.45 + 1e-9); }
  function treeCalc(cx, cz, cell) {
    const dh = hs(cx * 9.7 + 4.4, cz * 6.1 - 3.3);
    if (dh > DMAX[cell]) return null;
    const tx = cx * cell + 1 + Math.floor(hs(cx * 1.7 + cell, cz * 2.3 - cell) * (cell - 2));
    const tz = cz * cell + 1 + Math.floor(hs(cx * 2.9 - cell, cz * 1.3 + cell) * (cell - 2));
    const dm = disc(); if (!dm) return null;
    const sm = dm.sample(tx, tz);
    if (!sm || sm.void || !sm.land || sm.h < 2.3 || sm.path || sm.river) return null;
    if (sm.top === T.SAND || sm.top === T.WATER || sm.top === (T.GRAVEL || -1) && sm.path) return null;
    const mix = regionMix(tx, tz, sm); if (!mix) return null;
    const reg = pickW(mix.w, TREE_ID, hs(cx * 5.3 + 1.1, cz * 4.1 + 2.2)) || mix.reg;
    const P0 = TREE[reg]; if (!P0) return null;
    if (P0.cell !== cell) return null;
    // woodland clumps and natural clearings
    const clump = fbm(tx / 34 + 3.3, tz / 34 - 7.1);
    let dens = P0.dens * (0.55 + 0.9 * ss((clump - 0.3) / 0.4));
    if (reg === 'oak_woods' || reg === 'birch_woods' || reg === 'emerald_glens' || reg === 'yew_woods') { const clearing = fbm(tx / 21 - 8.8, tz / 21 + 2.6); if (clearing > 0.7) dens *= 0.12; }
    if (reg === 'alpine') { const h = sm.h; dens *= 1 - ss((h - 22) / 10); }
    if (reg === 'snowdonia') dens *= 1 - ss((sm.h - 20) / 8);
    if (reg === 'scots_pine') dens *= 1 - ss((sm.h - 24) / 8) * 0.8;
    if (dh > dens) return null;
    // keep spawn clearing and village lanes open
    if (Math.hypot(mix.lx - 200, mix.lz - 180) < 26) return null;
    if (reg === 'yew_woods' && Math.hypot(mix.lx - 50, mix.lz - 700) < 14) return null;
    if (nearCastle(tx, tz)) return null;
    const top = Math.round(SEA + sm.h);
    // slope check: no trees on sheer drops
    const nb = [topOf(tx + 2, tz), topOf(tx - 2, tz), topOf(tx, tz + 2), topOf(tx, tz - 2)];
    for (const q of nb) if (Math.abs(q - top) > 3) return null;
    let kr = hs(cx * 4.7 + 8.1, cz * 8.3 - 5.5), kind = P0.kinds[P0.kinds.length - 1][0];
    for (const [k, lim] of P0.kinds) if (kr < lim) { kind = k; break; }
    const hv = hs(cx * 6.9 - 2.2, cz * 3.7 + 7.7);
    let th = Math.round(P0.h[0] + hv * (P0.h[1] - P0.h[0]));
    let shape = P0.shape;
    if (kind === 'pine') shape = 'pine';
    if (kind === 'birch') shape = 'birch';
    if (kind === 'dead' || kind === 'blackthorn' || kind === 'hawthorn' || kind === 'juniper') shape = 'scrub';
    if (kind === 'yew') shape = 'yew';
    return { tx, tz, top, th, kind, shape, reg };
  }
  // block contributed by added trees at (x,y,z); 0 if none
  function addedTree(x, y, z) {
    let leafHit = 0;
    for (let ci = 0; ci < 2; ci++) {
      const cell = ci === 0 ? 5 : (ci === 1 ? 6 : 7);
      const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const t = treeAt(gx + dx, gz + dz, cell); if (!t) continue;
        const b = treeShape(t, x, y, z); if (!b) continue;
        if (isLog(b)) return b;
        leafHit = b;
      }
    }
    for (const cell of [7]) {
      const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const t = treeAt(gx + dx, gz + dz, cell); if (!t) continue;
        const b = treeShape(t, x, y, z); if (!b) continue;
        if (isLog(b)) return b;
        leafHit = b;
      }
    }
    return leafHit;
  }
  function treeShape(t, x, y, z) {
    const dx = x - t.tx, dz = z - t.tz, dy = y - t.top;
    if (dy < 1 || dy > t.th + 2) return 0;
    const ax = Math.abs(dx), az = Math.abs(dz), md = ax > az ? ax : az, man = ax + az;
    if (md > 3) return 0;
    const wd = t.wd || (t.wd = woodIds(t.kind)), log = wd[0], leaf = wd[1];
    if (dx === 0 && dz === 0 && dy <= t.th) return log;
    const th = t.th;
    if (t.shape === 'pine') {
      if (dy < Math.max(3, Math.floor(th * 0.28))) {
        if (dy >= 3 && md === 1 && man === 1 && hs(t.tx + dy * 3.1, t.tz - dy) < 0.3) return leaf;
        return 0;
      }
      const k = th + 1 - dy;
      if (dy >= th + 1) return (dx === 0 && dz === 0 && dy === th + 1) ? leaf : 0;
      let rad = k <= 1 ? 1 : 2;
      if (k >= 5) rad = (k % 2 === 0) ? 3 : 2;
      if (md > rad) return 0;
      if (rad === 3 && man > 4) return 0;
      if (rad === 3 && md === 3 && hs(x * 1.9 + dy * 0.7, z * 2.7 - dy * 0.3) < 0.25) return 0;
      return leaf;
    }
    if (t.kind === 'dead') {
      if (dy >= th - 2 && dy <= th && md === 1 && man === 1 && hs(t.tx + dy, t.tz + dx * 3 + dz) < 0.6) return log;
      if (dy === th - 1 && md === 2 && (dx === 0 || dz === 0) && hs(t.tx * 1.3 + dx, t.tz * 1.7 + dz) < 0.45) return log;
      if (dy === th + 1 && md === 1 && (dx === 0 || dz === 0) && hs(t.tx + dx, t.tz + dz) < 0.5) return log;
      return 0;
    }
    if (!leaf) return 0;
    if (t.shape === 'birch') {
      if (dy < th - 5) return 0;
      if (dy === th + 2) return 0;
      if (dy === th + 1) return md <= 1 && man <= 1 ? leaf : 0;
      let rad = 2;
      if (dy === th - 5) rad = 1;
      if (md > rad) return 0;
      if (md === 2 && ax === 2 && az === 2 && hs(x * 1.9 + dy * 0.7, z * 2.7 - dy * 0.3) < 0.4) return 0;
      return leaf;
    }
    if (t.shape === 'scrub') {
      if (dy < 2) return 0;
      if (dy > th + 1) return 0;
      let rad = dy >= th + 1 ? 1 : 2;
      if (dy === 2) rad = 1;
      if (md > rad) return 0;
      if (rad === 2 && ax === 2 && az === 2 && hs(x * 1.9 + dy * 0.7, z * 2.7 - dy * 0.3) < 0.45) return 0;
      if (hs(x * 1.9 + dy * 0.7, z * 2.7 - dy * 0.3) < 0.08) return 0;
      return leaf;
    }
    const bottom = t.shape === 'yew' ? 3 : Math.max(3, th - 4);
    if (dy < bottom) return 0;
    if (dy === th + 2) return md === 0 ? leaf : 0;
    if (dy === th + 1) return md <= 1 && man <= 1 ? leaf : 0;
    let rad = 3;
    if (dy === bottom) rad = 2;
    if (dy >= th) rad = 2;
    if (md > rad) return 0;
    if (rad === 3 && man > 4) return 0;
    if (rad === 3 && md === 3 && hs(x * 1.9 + dy * 0.7, z * 2.7 - dy * 0.3) < 0.2) return 0;
    return leaf;
  }

  /* fuller crowns around the disc world's own trees */
  function baseAt(x, y, z) {
    if (inSq(x, z)) return world[(x * H + y) * D + z];
    const dm = disc();
    return dm && dm.blockAt ? dm.blockAt(x, y, z) : 0;
  }
  /* ---- Biome column cache ----
     look() is called for every voxel of the streamed land (getB and the mesh generator).
     Its column-wide parts (sample, region pick, neighbour heights, reachable tree candidates,
     neighbouring trunks) are computed once per 16x16 tile and reused. Anything that reads the
     live stored square is never cached. Dropped with the disc generator's cache and on world change. */
  const bTiles = new Map();
  let bLast = null, bDm = null, bGen = -1, bWorld = null, bW = -1, bD = -1, bH = -1, bS = -1;
  function bSync(dm) {
    const gen = dm.cacheGen ? dm.cacheGen() : 0;
    if (dm !== bDm || gen !== bGen || world !== bWorld || W !== bW || D !== bD || H !== bH || SEA !== bS) {
      bDm = dm; bGen = gen; bWorld = world; bW = W; bD = D; bH = H; bS = SEA;
      bTiles.clear(); bLast = null;
      topCache.clear(); treeCache.clear(); crownCache.clear();
    }
  }
  function bTile(x, z) {
    const tx = x >> 4, tz = z >> 4;
    let t = bLast;
    if (t !== null && t.tx === tx && t.tz === tz) return t;
    const k = (tx + 32768) * 65536 + (tz + 32768);
    t = bTiles.get(k);
    if (t === undefined) {
      if (bTiles.size >= 300) { let n = 60; const it = bTiles.keys(); while (n-- > 0) bTiles.delete(it.next().value); }
      t = { tx, tz, c: new Array(256).fill(null) };
      bTiles.set(k, t);
    }
    bLast = t;
    return t;
  }
  function colOf(dm, x, z) {
    const t = bTile(x, z), i = ((x & 15) << 4) | (z & 15);
    let c = t.c[i];
    if (c !== null) return c;
    const sm = dm.sample(x, z);
    const valley = !!(dm.valleyHas377 && dm.valleyHas377(x, z));
    c = {
      x, z, sm, valley,
      top: (!sm || sm.void) ? -9999 : Math.round(SEA + sm.h),
      base: null,     // generated voxels top+1 .. top+18
      logs: -1,       // bit k set when baseAt(x, top+1+k, z) is a log
      det: null,      // look() details
      trees: null, ty0: 0, ty1: 0,    // added-tree candidates reaching this column
      trunks: null,   // neighbouring columns holding logs, in crownCalc order
      air: null,      // cached air results for top+2 .. top+17
      memo: null,     // per-voxel result memo (top-14 .. top+17): input in low bits, output in high bits
      mn: 0,
      idle: valley || !sm || !!sm.void || !sm.land || sm.h < 1.2 || !!sm.path
    };
    t.c[i] = c;
    return c;
  }
  function colLogs(dm, c) {
    if (c.logs >= 0) return c.logs;
    if (dm.airKind) {
      const ak = dm.airKind(c.x, c.z, c.top);
      if ((ak === 1 || (ak === 2 && !isLog(dm.airLeaf(c.x, c.z, c.top)))) && !isLog(0)) {
        if (isLog(dm.blockAt(c.x, c.top + 1, c.z))) return (c.logs = 1);
        return (c.logs = 0);
      }
    }
    colFill(dm, c);
    return c.logs;
  }
  function colFill(dm, c) {
    const arr = new Int32Array(18);
    let m = 0;
    for (let k = 0; k < 18; k++) {
      const v = dm.blockAt ? dm.blockAt(c.x, c.top + 1 + k, c.z) : 0;
      arr[k] = v;
      if (isLog(v)) m |= 1 << k;
    }
    c.base = arr; c.logs = m;
    return m;
  }
  function colBase(dm, x, y, z) {
    const c = colOf(dm, x, z);
    const k = y - c.top - 1;
    if (k >= 0 && k < 18 && c.base !== null) return c.base[k];
    return dm.blockAt ? dm.blockAt(x, y, z) : 0;
  }
  function colAirTile(c) {   /* the whole crown neighbourhood is generated land */
    const x = c.x, z = c.z;
    return x + 4 < 0 || x - 4 >= W || z + 4 < 0 || z - 4 >= D;
  }
  const crownCache = new Map();
  function crownAt(x, y, z, reg) {
    const key = ((x + 4096) * 8192 + (z + 4096)) * 256 + y;
    let v = crownCache.get(key); if (v !== undefined) return v;
    v = crownCalc(x, y, z, reg);
    crownCache.set(key, v); if (crownCache.size > 80000) crownCache.clear();
    return v;
  }
  const CNEI = [];
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    if (!dx && !dz) continue;
    const md = Math.max(Math.abs(dx), Math.abs(dz)), man = Math.abs(dx) + Math.abs(dz);
    if (md === 3 && man > 4) continue;
    CNEI.push([dx, dz, md, man]);
  }
  function crownFast(dm, c, x, y, z, reg) {
    const myTop = c.top;
    if (y <= myTop + 1 || y > myTop + 18) return 0;
    let L = c.trunks;
    if (L === null) {
      L = NONE;
      for (let i = 0; i < CNEI.length; i++) {
        const q = CNEI[i];
        const n = colOf(dm, x + q[0], z + q[1]);
        const m = n.logs >= 0 ? n.logs : colLogs(dm, n);
        if (m & ~3) {   // a trunk top must sit at least 3 above the ground
          if (L === NONE) L = [];
          let lo = 0; while (!(m & (1 << lo))) lo++;
          const hi = 31 - Math.clz32(m);
          L.push({ n, m, md: q[2], man: q[3], y0: n.top + 1 + lo - 4, y1: n.top + 1 + hi + 3 });
        }
      }
      c.trunks = L;
    }
    for (let li = 0; li < L.length; li++) {
      const e = L[li];
      if (y < e.y0 || y > e.y1) continue;
      const gtop = e.n.top;
      if (y <= gtop || y > gtop + 16) continue;
      const yLo = Math.max(gtop + 1, y - 3), yHi = Math.min(gtop + 16, y + 4);
      const lo = yLo - gtop - 1, hi = yHi - gtop - 1;
      if (!(e.m & (((1 << (hi + 1)) - 1) & ~((1 << lo) - 1)))) continue;
      const tHi = Math.min(gtop + 18, y + 8), tLo = Math.max(gtop + 1, y - 6);
      const tm = e.m & (((1 << (tHi - gtop)) - 1) & ~((1 << (tLo - gtop - 1)) - 1));
      if (!tm) continue;
      const tt = gtop + 1 + (31 - Math.clz32(tm));
      const hgt = tt - gtop;
      if (hgt < 3) continue;
      const below = tt - y, md = e.md, man = e.man, tx = e.n.x, tz = e.n.z;
      const pine = reg === 'scots_pine' || reg === 'alpine' || reg === 'snowdonia';
      /* shape test first; it does not depend on the leaf id */
      if (pine) {
        if (below < -1 || below > Math.max(4, hgt - 3)) continue;
        const k = below + 1;
        let rad = k <= 1 ? 1 : 2;
        if (k >= 5) rad = k % 2 === 0 ? 3 : 2;
        if (md > rad) continue;
        if (rad === 3 && man > 4) continue;
      } else {
        if (below < -1 || below > 4) continue;
        let rad = below >= 3 ? 2 : 3;
        if (below === -1) rad = 1;
        if (below <= 0) rad = 2;
        if (md > rad) continue;
        if (rad === 3 && man > 4) continue;
        if (md >= 2 && hs(x * 1.7 + y, z * 2.3 - y) < 0.1) continue;
      }
      let leaf = 0, q;
      q = colBase(dm, tx + 1, tt, tz);
      if (isLeaf(q)) leaf = q;
      else if (isLeaf(q = colBase(dm, tx - 1, tt, tz))) leaf = q;
      else if (isLeaf(q = colBase(dm, tx, tt, tz + 1))) leaf = q;
      else if (isLeaf(q = colBase(dm, tx, tt, tz - 1))) leaf = q;
      if (!leaf) { const k = woodFor(reg, tx, tz, 0); leaf = k ? woodIds(k)[1] : 0; }
      if (!leaf) continue;
      return leaf;
    }
    return 0;
  }
  function crownCalc(x, y, z, reg) {
    const myTop = topOf(x, z);
    if (y <= myTop + 1 || y > myTop + 18) return 0;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      if (!dx && !dz) continue;
      const md = Math.max(Math.abs(dx), Math.abs(dz)), man = Math.abs(dx) + Math.abs(dz);
      if (md === 3 && man > 4) continue;
      const tx = x + dx, tz = z + dz;
      const gtop = topOf(tx, tz);
      if (y <= gtop || y > gtop + 16) continue;
      const yLo = Math.max(gtop + 1, y - 3), yHi = Math.min(gtop + 16, y + 4);
      let isTrunk = false;
      for (let yy = yLo; yy <= yHi; yy++) { if (isLog(baseAt(tx, yy, tz))) { isTrunk = true; break; } }
      if (!isTrunk) continue;
      let tt = -1;
      const tHi = Math.min(gtop + 18, y + 8), tLo = Math.max(gtop + 1, y - 6);
      for (let yy = tHi; yy >= tLo; yy--) { if (isLog(baseAt(tx, yy, tz))) { tt = yy; break; } }
      if (tt < 0) continue;
      const hgt = tt - gtop;
      if (hgt < 3) continue;
      const below = tt - y;
      const pine = reg === 'scots_pine' || reg === 'alpine' || reg === 'snowdonia';
      let leaf = 0;
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = baseAt(tx + ox, tt, tz + oz); if (isLeaf(b)) { leaf = b; break; } }
      if (!leaf) { const k = woodFor(reg, tx, tz, 0); leaf = k ? woodIds(k)[1] : 0; }
      if (!leaf) continue;
      if (pine) {
        if (below < -1 || below > Math.max(4, hgt - 3)) continue;
        const k = below + 1;
        let rad = k <= 1 ? 1 : 2;
        if (k >= 5) rad = k % 2 === 0 ? 3 : 2;
        if (md > rad) continue;
        if (rad === 3 && man > 4) continue;
        return leaf;
      }
      if (below < -1 || below > 4) continue;
      let rad = below >= 3 ? 2 : 3;
      if (below === -1) rad = 1;
      if (below <= 0) rad = 2;
      if (md > rad) continue;
      if (rad === 3 && man > 4) continue;
      if (md >= 2 && hs(x * 1.7 + y, z * 2.3 - y) < 0.1) continue;
      return leaf;
    }
    return 0;
  }

  /* ---------- surface look ---------- */
  function surfaceFor(reg, x, z, h, near, slope, b) {
    const I = ids();
    const n1 = fbm(x / 9 + 1.7, z / 9 - 3.3), n2 = fbm(x / 23 - 4.1, z / 23 + 6.2), n3 = vn(x / 4.5 + 0.3, z / 4.5 - 0.8);
    switch (reg) {
      case 'alpine': {
        const line = 15 + (n2 - 0.5) * 7;
        if (h >= line + 7) return n3 > 0.78 ? I.STONE : (n1 > 0.7 ? I.SNOWBLOCK : I.SNOW);
        if (h >= line + 2) return n1 > 0.62 ? I.SNOW : n1 > 0.4 ? I.STONE : n3 > 0.5 ? I.GRAVEL : I.SLATE;
        if (h >= line - 3) return n1 > 0.7 ? I.SNOW : n2 > 0.55 ? I.HEATHER : n3 > 0.6 ? I.STONE : I.PODZOL;
        return n2 > 0.6 ? I.MOSS : n1 > 0.7 ? I.HEATHER : I.PODZOL;
      }
      case 'scots_pine':
        if (h >= 27) return n1 > 0.55 ? I.STONE : n3 > 0.5 ? I.GRANITE : I.HEATHER;
        if (h >= 21) return n1 > 0.55 ? I.STONE : n2 > 0.5 ? I.HEATHER : I.PODZOL;
        if (slope >= 3) return n1 > 0.5 ? I.STONE : I.MOSS;
        return n2 > 0.66 ? I.MOSS : n2 < 0.3 ? I.PEAT : n1 > 0.74 ? I.HEATHER : n3 > 0.85 ? I.MOSSBLK : I.PODZOL;
      case 'birch_woods':
        if (slope >= 3) return I.MOSS;
        if (near && n1 > 0.45) return I.MOSS;
        return n2 > 0.72 ? I.MOSS : n1 < 0.18 ? I.PODZOL : I.GRASS;
      case 'heather_moor':
        return n2 < 0.32 ? I.PEAT : n1 > 0.82 ? I.MOSS : n3 > 0.9 ? I.STONE : I.HEATHER;
      case 'oak_woods':
        if (slope >= 3) return n1 > 0.5 ? I.MOSS : I.STONE;
        return n2 > 0.62 ? I.PODZOL : n1 > 0.8 ? I.MOSS : n2 < 0.2 ? I.MOSSBLK : I.GRASS;
      case 'snowdonia':
        if (h >= 30) return n1 > 0.42 ? I.SNOW : I.SLATE;
        if (h >= 20) return n1 > 0.55 ? I.SLATE : n3 > 0.55 ? I.STONE : I.GRAVEL;
        if (h >= 12) return n2 > 0.5 ? I.HEATHER : n1 > 0.6 ? I.SLATE : I.GRASS;
        return n1 > 0.78 ? I.MOSS : I.GRASS;
      case 'yew_woods':
        return n2 > 0.36 ? I.MOSSBLK : n1 < 0.3 ? I.MOSS : n1 > 0.86 ? I.PODZOL : I.GRASS;
      case 'hawthorn_scrub':
        return n2 < 0.38 ? I.PEAT : n1 > 0.76 ? I.SLATE : n1 < 0.2 ? I.MUD : n2 > 0.82 ? I.GRAVEL : n3 > 0.7 ? I.PODZOL : I.HEATHER;
      case 'alder_fens':
        return near ? (n1 > 0.5 ? I.MUD : I.MOSS) : n1 > 0.55 ? I.MOSS : n2 < 0.4 ? I.PEAT : I.GRASS;
      case 'juniper_moor':
        return n2 < 0.34 ? I.PEAT : n1 > 0.84 ? I.MOSS : n3 > 0.9 ? I.STONE : I.HEATHER;
      case 'emerald_glens':
        if (near) return n1 > 0.4 ? I.MOSS : I.GRASS;
        return n2 > 0.74 ? I.MOSS : I.GRASS;
      case 'killarney_woods':
        return n2 > 0.45 ? I.MOSSBLK : n1 < 0.25 ? I.MOSS : I.GRASS;
    }
    return b;
  }
  function cliffFor(reg, x, y, z, depth, b) {
    const I = ids();
    const band = vn(x / 6 + y * 0.35, z / 6 - y * 0.3), fine = hs(x * 0.71 + y * 1.7, z * 0.53 - y * 1.3);
    switch (reg) {
      case 'snowdonia': return band > 0.62 ? I.STONE : band < 0.3 ? I.DEEPSLATE : I.SLATE;
      case 'scots_pine': case 'alpine': return fine < 0.12 && depth < 3 ? I.MOSS : band > 0.66 ? I.GRANITE : band < 0.28 ? I.SLATE : I.STONE;
      case 'hawthorn_scrub': return band > 0.6 ? I.SLATE : band < 0.3 ? I.STONE : depth < 2 ? I.MOSS : I.SLATE;
      case 'yew_woods': case 'killarney_woods': return depth < 3 && fine < 0.55 ? I.MOSSBLK : band > 0.6 ? I.STONE : I.MOSS;
      case 'heather_moor': case 'juniper_moor': return depth < 2 && fine < 0.5 ? I.MOSS : band > 0.55 ? I.STONE : I.PEAT;
      default: return depth < 2 && fine < 0.45 ? I.MOSS : band > 0.7 ? I.ANDESITE : band < 0.22 ? I.SLATE : I.STONE;
    }
  }

  /* ---------- recolor existing trees to the regional wood ---------- */
  function woodFor(reg, x, z, near) {
    const r = hs(Math.floor(x / 3) * 1.31 + 0.7, Math.floor(z / 3) * 2.17 - 0.3);
    switch (reg) {
      case 'alpine': case 'scots_pine': return r < 0.88 ? 'pine' : 'birch';
      case 'birch_woods': return near && r < 0.3 ? 'alder' : r < 0.86 ? 'birch' : 'oak';
      case 'heather_moor': return r < 0.6 ? 'juniper' : 'rowan';
      case 'oak_woods': return near && r < 0.35 ? 'alder' : r < 0.74 ? 'oak' : 'birch';
      case 'snowdonia': return r < 0.6 ? 'pine' : r < 0.85 ? 'oak' : 'rowan';
      case 'yew_woods': return r < 0.8 ? 'yew' : 'oak';
      case 'hawthorn_scrub': return r < 0.45 ? 'dead' : r < 0.78 ? 'blackthorn' : 'hawthorn';
      case 'alder_fens': return 'alder';
      case 'juniper_moor': return r < 0.7 ? 'juniper' : 'hawthorn';
      case 'emerald_glens': return near && r < 0.4 ? 'alder' : r < 0.62 ? 'oak' : r < 0.84 ? 'birch' : 'alder';
      case 'killarney_woods': return r < 0.45 ? 'oak' : r < 0.75 ? 'yew' : r < 0.9 ? 'alder' : 'birch';
    }
    return null;
  }

  function plantFor(reg, x, z, near, b) {
    const I = ids();
    const p = hs(x * 1.37 + 5.1, z * 0.71 - 2.9), q = hs(x * 0.377 + 9.7, z * 0.913 + 4.3);
    const cover = fbm(x / 7 + 4.4, z / 7 - 1.9);
    if (b !== 0) {
      // existing plant: recolor to regional undergrowth
      switch (reg) {
        case 'scots_pine': case 'alpine': return p < 0.6 ? I.FERN : I.TALLGRASS;
        case 'birch_woods': return p < 0.4 ? I.FERN : p < 0.65 ? I.BLUEBELL : I.TALLGRASS;
        case 'heather_moor': case 'juniper_moor': return p < 0.55 ? I.THISTLE : I.TALLGRASS;
        case 'oak_woods': return p < 0.3 ? I.BLUEBELL : p < 0.5 ? I.FERN : p < 0.68 ? I.DAFFODIL : p < 0.86 ? I.TALLGRASS : I.DANDELION;
        case 'yew_woods': case 'killarney_woods': return p < 0.65 ? I.FERN : I.BLUEBELL;
        case 'hawthorn_scrub': return p < 0.5 ? I.THISTLE : 0;
        case 'alder_fens': return p < 0.6 ? I.REEDS : I.TALLGRASS;
        case 'emerald_glens': return p < 0.45 ? I.TALLGRASS : p < 0.7 ? I.DAFFODIL : I.FERN;
      }
      return b;
    }
    // air above ground: add undergrowth and small details
    if (q < 0.012) {
      if (reg === 'heather_moor' || reg === 'juniper_moor' || reg === 'scots_pine') return q < 0.006 ? I.MOSSBLK : I.STONE;
      if (reg === 'hawthorn_scrub') return I.ROTLOG;
      if (reg === 'snowdonia') return I.SLATE;
      if (reg === 'oak_woods' || reg === 'birch_woods' || reg === 'yew_woods' || reg === 'killarney_woods') return I.ROTLOG;   // fallen logs
    }
    if (reg === 'juniper_moor' && q > 0.988) return I.JUNIPERLEAVES;
    if (q < 0.012) return 0;
    const dens = cover > 0.45 ? 0.62 : 0.34;
    if (q > dens) return 0;
    switch (reg) {
      case 'scots_pine': return p < 0.5 ? I.FERN : p < 0.75 ? I.TALLGRASS : I.FERN;
      case 'alpine': return p < 0.5 ? I.FERN : 0;
      case 'birch_woods': return p < 0.35 ? I.TALLGRASS : p < 0.6 ? I.FERN : p < 0.82 ? I.BLUEBELL : I.DAFFODIL;
      case 'heather_moor': case 'juniper_moor': return p < 0.4 ? I.THISTLE : p < 0.7 ? I.TALLGRASS : 0;
      case 'oak_woods': return p < 0.28 ? I.TALLGRASS : p < 0.46 ? I.FERN : p < 0.62 ? I.BLUEBELL : p < 0.76 ? I.DANDELION : p < 0.9 ? I.DAFFODIL : I.BLOSSOM;
      case 'snowdonia': return p < 0.5 ? I.FERN : p < 0.8 ? I.TALLGRASS : 0;
      case 'yew_woods': case 'killarney_woods': return p < 0.62 ? I.FERN : p < 0.82 ? I.BLUEBELL : I.TALLGRASS;
      case 'hawthorn_scrub': return p < 0.35 ? I.THISTLE : p < 0.6 ? I.TALLGRASS : 0;
      case 'alder_fens': return near ? (p < 0.7 ? I.REEDS : I.TALLGRASS) : (p < 0.5 ? I.TALLGRASS : I.REEDS);
      case 'emerald_glens': return p < 0.45 ? I.TALLGRASS : p < 0.65 ? I.DAFFODIL : p < 0.82 ? I.BLUEBELL : I.FERN;
    }
    return 0;
  }

  /* ---------- the look of one generated block ---------- */
  let TOPOVR = null;
  /* Near-castle test using the live castle list; per column it is reused only while every castle
     is exactly where it was when it was last tested. */
  let casSig = 1;
  const casPrev = [];
  function castleNear(c, DT) {
    let cs = NONE, bc = null;
    cs = (typeof g9castles !== 'undefined' && g9castles) || NONE;
    try { const g6 = WIN.__gb6; if (g6 && g6.blackC) bc = g6.blackC(); } catch (_) {}
    let j = 0, ch = false;
    for (let i = 0; i < cs.length; i++) {
      const q = cs[i]; if (!q) continue;
      if (casPrev[j] !== q[1] || casPrev[j + 1] !== q[2]) { casPrev[j] = q[1]; casPrev[j + 1] = q[2]; ch = true; }
      j += 2;
    }
    const bx = bc ? bc[1] : -1e300, bz = bc ? bc[2] : -1e300;
    if (casPrev[j] !== bx || casPrev[j + 1] !== bz) { casPrev[j] = bx; casPrev[j + 1] = bz; ch = true; }
    j += 2;
    if (casPrev.length !== j) { casPrev.length = j; ch = true; }
    if (ch) casSig++;
    if (DT.cs !== casSig) {
      DT.cs = casSig; DT.cas = false;
      for (let i = 0; i < j; i += 2) {
        const dx = c.x - casPrev[i], dz = c.z - casPrev[i + 1];
        if (dx * dx + dz * dz < 3600.01 && Math.hypot(dx, dz) < 60) { DT.cas = true; break; }
      }
    }
    return DT.cas;
  }
  function colDet(dm, c) {
    const x = c.x, z = c.z;
    const mix = regionMix(x, z, c.sm);
    if (!mix) return (c.det = false);
    const tN = colOf(dm, x + 1, z).top, tS = colOf(dm, x - 1, z).top, tE = colOf(dm, x, z + 1).top, tW = colOf(dm, x, z - 1).top;
    const reg = pickR(mix.w, fbm(x / 6.5 + 11.3, z / 6.5 - 5.9)) || mix.reg;
    return (c.det = { low: Math.min(tN, tS, tE, tW), reg, near: c.sm.h <= 3.2 ? 1 : 0, gen: colAirTile(c), cs: -1, cas: false, wk: 0, wd: null });
  }
  /* added-tree candidates that can touch this column, in addedTree's visiting order */
  function colTrees(c) {
    if (c.trees !== null) return c.trees;
    const x = c.x, z = c.z, L = [];
    for (let ci = 0; ci < 3; ci++) {
      const cell = 5 + ci, gx = Math.floor(x / cell), gz = Math.floor(z / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const t = treeAt(gx + dx, gz + dz, cell); if (!t) continue;
        if (Math.abs(x - t.tx) > 3 || Math.abs(z - t.tz) > 3) continue;
        L.push(t);
      }
    }
    let y0 = 1e9, y1 = -1e9;
    for (const t of L) { if (t.top + 1 < y0) y0 = t.top + 1; if (t.top + t.th + 2 > y1) y1 = t.top + t.th + 2; }
    c.ty0 = y0; c.ty1 = y1;
    return (c.trees = L.length ? L : NONE);
  }
  function colTree(c, x, y, z) {
    const L = c.trees !== null ? c.trees : colTrees(c);
    if (!L.length || y < c.ty0 || y > c.ty1) return 0;
    let leafHit = 0;
    for (let i = 0; i < L.length; i++) {
      const v = treeShape(L[i], x, y, z); if (!v) continue;
      if (isLog(v)) return v;
      leafHit = v;
    }
    return leafHit;
  }
  let _lkC = null;
  function look(b, x, y, z) {
    const dm = WIN.__discMap364;
    if (!dm || dm.on === 0 || (dm !== bDm && typeof dm.sample !== 'function')) return b;
    let C = _lkC;
    if (C !== null && C.x === x && C.z === z && dm === bDm && world === bWorld && W === bW && D === bD && H === bH && SEA === bS && (!dm.cacheGen || dm.cacheGen() === bGen)) {
      if (C.idle && TOPOVR === null) return b;
      if (TOPOVR === null && (y < C.top - 14 || y > C.top + 17)) return b;
    } else {
    bSync(dm);
    C = _lkC = colOf(dm, x, z);
    }
    return lookC(dm, C, b, x, y, z);
  }
  function lookC(dm, C, b, x, y, z) {
    const sm = C.sm;
    if (C.valley) return b;
    if (!sm || sm.void) return b;
    if (TOPOVR === null && (!sm.land || sm.h < 1.2)) return b;
    if (TOPOVR !== null && sm.region === 'ocean') return b;
    const top = TOPOVR !== null ? TOPOVR : C.top;
    if (y < top - 14 || y > top + 17) return b;
    if (sm.path) return b;
    const DT = C.det !== null ? C.det : colDet(dm, C); if (!DT) return b;
    if (y < top - 1 && y <= DT.low && b !== ID.SANDSTONE) return b;
    if (castleNear(C, DT)) return b;
    /* Column scans read the same voxels again and again; on generated land the answer is fixed for a given input. */
    if (DT.gen && TOPOVR === null && (b & 0x3fff) === b) {
      const mi = y - top + 14;
      let Mm = C.memo;
      if (Mm !== null) {
        const e = Mm[mi];
        if (e !== 0 && (e & 0xffff) === b) {
          const o = (e >>> 16) - 1;
          U.genCalls++;
          if (o !== b) { U.genChanged++; U.counts[DT.reg] = (U.counts[DT.reg] || 0) + 1; }
          return o;
        }
      } else if (++C.mn > 1) { Mm = C.memo = new Int32Array(32); }
      const nb = lookV(dm, C, DT, b, x, y, z, top);
      if (Mm !== null && (nb & 0x3fff) === nb) Mm[mi] = b | ((nb + 1) << 16);
      return nb;
    }
    return lookV(dm, C, DT, b, x, y, z, top);
  }
  function lookV(dm, C, DT, b, x, y, z, top) {
    const sm = C.sm;
    const I = ids();
    const low = DT.low;
    const slope = top - low;
    const near = DT.near;
    const reg = DT.reg;
    U.genCalls++;
    let nb = b;

    if (y === top) {
      if (isGround(b) && b !== I.SAND && b !== I.GRAVEL) {
        if (slope >= 2 || b === I.SANDSTONE) {
          nb = cliffFor(reg, x, y, z, 0, b);
          if (slope === 2 && b !== I.SANDSTONE && reg !== 'snowdonia' && reg !== 'alpine' && reg !== 'scots_pine') nb = I.MOSSBLK;
          if (slope === 2 && reg === 'scots_pine') nb = I.MOSS;
        } else nb = surfaceFor(reg, x, z, sm.h, near, slope, b);
      } else if (b === I.SANDSTONE) nb = cliffFor(reg, x, y, z, 0, b);
    } else if (y < top) {
      // exposed side of a slope: any neighbour column lower than this block
      if (y > low && (b === I.DIRT || b === I.SANDSTONE || b === I.GRASS || b === I.PODZOL || b === I.PEAT || b === I.HEATHER)) {
        nb = cliffFor(reg, x, y, z, top - y, b);
        if (nb !== b) U.cliff++;
      } else if (b === I.SANDSTONE) { nb = cliffFor(reg, x, y, z, top - y, b); }
      else if (y === top - 1 && b === I.DIRT) {
        if (reg === 'scots_pine' || reg === 'alpine') nb = I.PODZOL;
        else if (reg === 'heather_moor' || reg === 'juniper_moor' || reg === 'hawthorn_scrub') nb = I.PEAT;
      }
    } else {
      // above ground
      if (isLog(b) || isLeaf(b)) {
        let kind = DT.wk;
        if (kind === 0) kind = DT.wk = woodFor(reg, x, z, near);
        if (kind) {
          const wd = DT.wd || (DT.wd = woodIds(kind)), lg = wd[0], lf = wd[1];
          if (isLog(b)) nb = lg;
          else if (kind === 'dead') nb = hs(x * 2.3 + y, z * 1.7 - y) < 0.35 ? I.BLACKTHORNLEAVES : 0;
          else nb = lf || b;
        }
      } else if (b === 0 || isPlant(b)) {
        const dy = y - top;
        if (dy === 1) {
          // don't plant where a trunk stands
          const t = colTree(C, x, y, z);
          if (t && isLog(t)) nb = t;
          else {
            const p = plantFor(reg, x, z, near, isPlant(b) ? b : 0);
            if (t && !isLog(t) && p === 0) nb = t; else nb = p;
            if (t && isLog(t)) nb = t;
          }
        } else {
          if (b === 0) {
            if (DT.gen && TOPOVR === null) {
              let A = C.air;
              if (A === null) A = C.air = new Int32Array(18).fill(-1);
              nb = A[dy];
              if (nb < 0) nb = A[dy] = colTree(C, x, y, z) || crownFast(dm, C, x, y, z, reg) || 0;
            } else nb = colTree(C, x, y, z) || crownAt(x, y, z, reg) || 0;
          }
        }
      }
    }
    if (nb !== b) { U.genChanged++; U.counts[reg] = (U.counts[reg] || 0) + 1; }
    return nb;
  }

  /* ---------- hooks: streamed generator (mesh) and getB ---------- */
  function copyFlags(f, f0) { for (const k in f0) f[k] = f0[k]; if (f0.top) f.top = f0.top; }
  function wrapEarth() {
    const e = WIN.__c320; if (!e || !disc()) return;
    for (const prop of ['earth', 'fearth']) {
      const f0 = e[prop];
      if (typeof f0 !== 'function' || f0._mb364v2) continue;
      const f = function (x, y, z) {
        const b = f0.apply(this, arguments);
        try {
          if (!inHome()) return b;
          x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
          if (inSq(x, z)) return b;
          return look(b, x, y, z);
        } catch (er) { ERR('gen', er); return b; }
      };
      copyFlags(f, f0);
      f._mb364v2 = 1;
      e[prop] = f;
      U.hooked++;
    }
    if (U.hooked && !U.flushed) { U.flushed = 1; try { if (WIN.__c324 && __c324.cache) __c324.cache.clear(); e.dirty = 1; } catch (_) {} }
  }
  function wrapGetB() {
    if (typeof getB !== 'function' || getB._mb364v2) return;
    const g0 = getB;
    const g = function (x, y, z) {
      const b = g0.call(this, x, y, z);
      if (x >= 0 && x < W && z >= 0 && z < D) return b;
      if ((x | 0) === x && (y | 0) === y && (z | 0) === z && started) {
        try { return inHome() ? look(b, x, y, z) : b; } catch (er) { ERR('getb', er); return b; }
      }
      try {
        if (!inHome()) return b;
        const xi = Math.floor(x), zi = Math.floor(z);
        if (inSq(xi, zi)) return b;
        return look(b, xi, Math.floor(y), zi);
      } catch (er) { ERR('getb', er); return b; }
    };
    for (const k in g0) g[k] = g0[k];
    g._mb364v2 = 1;
    getB = g;
  }

  /* ---------- stored square: restyle natural blocks near the player, restored before saves ---------- */
  const ORIG = new Map();
  const DONE = new Set();
  let savedHook = 0;
  let lastRew = -1;
  let builtSeen = 0;
  function rawStored(x, y, z) { return world[(x * H + y) * D + z]; }
  function storedTop(x, z) {
    sets();
    for (let y = Math.min(H - 2, SEA + 90); y > 0; y--) {
      const b = rawStored(x, y, z);
      if (b === T.WATER) return -9999;
      if (!b || isPlant(b) || isLeaf(b) || isLog(b) || b === 178) continue;
      if (!isGround(b)) return -9999;
      return y;
    }
    return -9999;
  }
  function restyleStoredColumn(x, z) {
    const key = x * 8192 + z; if (DONE.has(key)) return 0;
    DONE.add(key); if (DONE.size > 300000) DONE.clear();
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return 0;
    if (nearCastle(x, z)) return 0;
    const top = storedTop(x, z); if (top < SEA + 1) return 0;
    TOPOVR = top;
    sets();
    // skip columns holding built blocks or player edits
    for (let y = top; y <= Math.min(H - 1, top + 16); y++) {
      const k = (x * H + y) * D + z;
      const b = world[k];
      if (b && !isLog(b) && !isLeaf(b) && !isPlant(b) && !GROUND.has(b) && b !== T.WATER) return 0;
      try { if (typeof placedSet !== 'undefined' && placedSet && placedSet.has(k)) return 0; } catch (_) {}
    }
    let n = 0;
    for (let y = Math.max(1, top - 6); y <= Math.min(H - 1, top + 17); y++) {
      const k = (x * H + y) * D + z;
      const b = ORIG.has(k) ? ORIG.get(k) : world[k];
      if (b === T.WATER) continue;
      if (y > top && b !== 0 && !isLog(b) && !isLeaf(b) && !isPlant(b) && !GROUND.has(b)) continue;
      const nb = look(b, x, y, z);
      if (nb !== b) { if (!ORIG.has(k)) ORIG.set(k, b); world[k] = nb; n++; }
    }
    TOPOVR = null;
    if (n) { U.storedChanged += n; try { markDirty(x, z); } catch (_) {} }
    U.storedCols++;
    return n;
  }
  function restyleStoredNear() {
    if (!inHome() || typeof world === 'undefined' || !world) return;
    const dm = disc(); if (!dm) return;
    if (dm.built && !builtSeen) { builtSeen = 1; ORIG.clear(); DONE.clear(); }
    if (!dm.built && dm.rewritten !== lastRew) { lastRew = dm.rewritten; }
    const px = Math.floor(P.x), pz = Math.floor(P.z);
    if (!(px >= -60 && px < W + 60 && pz >= -60 && pz < D + 60)) return;
    const R = 80; let budget = 220;
    for (let r = 0; r <= R && budget > 0; r++) {
      for (let dx = -r; dx <= r && budget > 0; dx++) for (let dz = -r; dz <= r && budget > 0; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = px + dx, z = pz + dz;
        if (!inSq(x, z) || DONE.has(x * 8192 + z)) continue;
        restyleStoredColumn(x, z); budget--;
      }
    }
  }
  function restoreAll() {
    if (!ORIG.size || typeof world === 'undefined' || !world) return;
    for (const [k, v] of ORIG) world[k] = v;
    U.restored += ORIG.size;
  }
  function reapplyAll() {
    if (!ORIG.size || typeof world === 'undefined' || !world) return;
    const cols = new Set();
    for (const k of ORIG.keys()) { const z = k % D, t = (k - z) / D, y = t % H, x = (t - y) / H; cols.add(x * 8192 + z); }
    for (const [k, v] of ORIG) world[k] = v;
    ORIG.clear();
    for (const c of cols) { DONE.delete(c); restyleStoredColumn(Math.floor(c / 8192), c % 8192); }
  }
  function hookSaves() {
    if (savedHook) return;
    savedHook = 1;
    try { const s0 = serialize; serialize = function () { if (!ORIG.size) return s0.apply(this, arguments); restoreAll(); try { return s0.apply(this, arguments); } finally { reapplyAll(); } }; } catch (e) { ERR('ser', e); }
  }

  U.regionAt = (x, z) => { try { const dm = disc(); const sm = dm.sample(x, z); const m = regionMix(x, z, sm); return m ? m.reg : sm.region; } catch (_) { return ''; } };
  U.mixAt = (x, z) => { const dm = disc(); const sm = dm.sample(x, z); return regionMix(x, z, sm); };
  U.restoreAll = restoreAll;

  const iv = setInterval(() => {
    try {
      if (OFF()) { restoreAll(); clearInterval(iv); return; }
      if (!disc()) return;
      wrapEarth();
      wrapGetB();
      hookSaves();
      if (typeof started !== 'undefined' && started) restyleStoredNear();
      try { U.region = U.regionAt(Math.floor(P.x), Math.floor(P.z)); } catch (_) {}
    } catch (e) { ERR('tick', e); }
  }, 400);
})(window);
