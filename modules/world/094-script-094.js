
/* ===================== GLX-SPAWN1489 (v1.2.190): on a New or Reset 2x UK-map
   world, bring the spawn glen back to life after the land is finished: a giant
   half-buried robot head (the skull of a lost ancient metal species) near the
   official spawn, big trees and distinct woods around it, lit gravel paths from
   spawn to the castle gates (straight torch-lit tunnels through any mountain
   that blocks a path; castle blocks are never written), and Minecraft-style
   surface ravines and cave mouths that open into the existing caves without
   changing cave generation. Off: window.__noSpawn1489 = 1.
   Optional: window.__noHead1489, window.__noBiome1489, window.__noPath1489,
   window.__noRavine1489.
   ===================== */
(function spawn1489(WIN) {
  const U = WIN.__spawn1489 = {
    err: null, on: 0, done: 0, want: 0, loaded: 0, ms: 0,
    head: null, headN: 0, trees: 0, biome: 0,
    paths: 0, pathBlocks: 0, tunnels: 0, lamps: 0,
    ravines: 0, mouths: 0, holes: 0,
    feat: {ravines: [], mouths: [], holes: [], paths: [], tunnels: []},
    sx: 0, sz: 0, why: null
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  if (WIN.__noSpawn1489) { U.err = 'flag'; return; }

  const hs = (x, y, z, seed) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const dimOK = () => { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur); } catch (_) { return true; } };
  const elig = () => {
    try {
      if (WIN.__noSpawn1489) return false;
      if (typeof W !== 'number' || W < 1600) return false;
      if (typeof genVer !== 'undefined' && genVer < (typeof GEN9 !== 'undefined' ? GEN9 : 9)) return false;
      if (typeof cityGen !== 'undefined' && cityGen) return false;
      if (!dimOK() || !world) return false;
      if (current && current.mode === 'creative') return false;
      return true;
    } catch (_) { return false; }
  };
  const wantRun = () => {
    try {
      if (U.done) return false;
      if (!elig()) return false;
      if (U.loaded && !U.want) return false;
      if (U.want) return true;
      /* QA / generate-only path: no save was applied. */
      return !U.loaded;
    } catch (_) { return false; }
  };

  const plantish = (b) => !!(b && ((typeof PLANT !== 'undefined' && PLANT[b]) || (typeof LEAFY !== 'undefined' && LEAFY[b]) || (typeof LOGGY !== 'undefined' && LOGGY[b])));
  const inW = (x, y, z) => x > 1 && z > 1 && y > 0 && x < W - 2 && z < D - 2 && y < H - 2;
  const placed = (i) => !!(typeof placedSet !== 'undefined' && placedSet && placedSet.has(i));
  const KEEP0 = () => new Set([
    T.PLANKS, T.DOOR, T.DOORTOP, T.GLASS, T.CHEST, T.BED, T.TABLE, T.FURNACE, T.BOOKSHELF,
    T.WOOL, T.WOOLBLUE, T.WOOLGREEN, T.WOOLRED, T.WOOLPURPLE, T.BARRIER, T.BEDROCK,
    T.BRICK, T.STONEBRICK, T.PORTAL, T.EGYPTPORTAL, T.BLACKSTONE, T.SLATE, T.IRONBLOCK,
    T.COPPERBLOCK, T.GOLDBLOCK
  ].filter(v => v != null));
  let KEEP = null;
  const keep = (b) => { if (!KEEP) KEEP = KEEP0(); return !!(b && KEEP.has(b)); };
  const isCastleBlk = (b) => {
    if (!b) return false;
    if (b === T.STONEBRICK || b === T.MOSSYBRICK || b === T.BLACKSTONE || b === (T.SLATE || 152) || b === (T.RTILE || 153)) return true;
    if (b === (T.HELLBRICK || 210) || b === (T.EGYPTPORTAL || 773)) return true;
    return false;
  };

  const dirty = new Set();
  const prot = new Set();
  const protKey = (x, z) => ((x | 0) * 65536 + (z | 0));
  const protect = (x, z) => { prot.add(protKey(x, z)); };
  const isProt = (x, z) => prot.has(protKey(x, z));

  const topOf = (x, z) => {
    x = x | 0; z = z | 0;
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return 0;
    let hh = (typeof SEA === 'number' ? SEA : 41);
    try { if (typeof g9cols !== 'undefined' && g9cols) { const v = g9cols[(x * D + z) * 2]; if (v) hh = v; } } catch (_) {}
    const yHi = Math.min(H - 2, hh + 28), yLo = Math.max(1, hh - 8);
    const base = x * H * D + z;
    for (let y = yHi; y >= yLo; y--) {
      const b = world[base + y * D];
      if (!b || b === T.WATER || b === T.LAVA) continue;
      if (plantish(b) || b === T.TORCH || b === (T.QLANTERN || 216) || b === (T.LAMP || 161)) continue;
      return y;
    }
    for (let y = H - 2; y > 1; y--) {
      const b = world[base + y * D];
      if (b && b !== T.WATER && b !== T.LAVA && !plantish(b) && b !== T.TORCH) return y;
    }
    return 0;
  };

  const put = (x, y, z, v) => {
    x = x | 0; y = y | 0; z = z | 0;
    if (!inW(x, y, z)) return false;
    const i = idx(x, y, z);
    if (placed(i)) return false;
    const o = world[i];
    if (keep(o) && o !== v) return false;
    if (isCastleBlk(o) && o !== v) return false;
    world[i] = v;
    dirty.add(x * D + z);
    return true;
  };
  const air = (x, y, z) => {
    x = x | 0; y = y | 0; z = z | 0;
    if (!inW(x, y, z)) return false;
    const i = idx(x, y, z);
    if (placed(i)) return false;
    const b = world[i];
    if (b === T.WATER || b === T.LAVA) return false;
    if (keep(b) || isCastleBlk(b)) return false;
    world[i] = 0;
    dirty.add(x * D + z);
    return true;
  };
  const clearAbove = (x, t, z, n) => {
    for (let y = t + 1; y <= t + (n || 8) && y < H - 2; y++) {
      const b = world[idx(x, y, z)];
      if (!b || plantish(b) || b === T.TORCH) air(x, y, z);
    }
  };
  const recan = () => {
    try {
      if (typeof g9cols === 'undefined' || !g9cols) return;
      for (const i of dirty) g9cols[i * 2] = topOf((i / D) | 0, i % D) + 1;
    } catch (_) {}
    try { dirtyAll = true; } catch (_) {}
    try {
      if (typeof markDirty === 'function') {
        for (const i of dirty) markDirty((i / D) | 0, i % D);
      }
    } catch (_) {}
  };

  const spawnXZ = () => {
    let sx = W >> 1, sz = D >> 1;
    try {
      const Q = WIN.__qr1398;
      if (Q && typeof Q.officialXZ === 'function') {
        const o = Q.officialXZ();
        if (o && !(Q.isDefault666 && Q.isDefault666(o[0], o[1]))) { sx = o[0] | 0; sz = o[1] | 0; }
      }
    } catch (_) {}
    try {
      const sp = (WIN.__v1308 && __v1308.spawn) || (typeof g9spawn !== 'undefined' && g9spawn);
      if (sp) {
        const x = (sp[0] != null ? sp[0] : sp.x) | 0;
        const z = (sp[2] != null ? sp[2] : (sp[1] != null ? sp[1] : sp.z)) | 0;
        const Q = WIN.__qr1398;
        if (!(Q && Q.isDefault666 && Q.isDefault666(x, z))) { sx = x; sz = z; }
      }
    } catch (_) {}
    return [sx, sz];
  };

  const inMap = (x, z) => x > 16 && z > 16 && x < W - 16 && z < D - 16;
  const xzLL = (lat, lon) => {
    try {
      if (WIN.__gb6 && typeof __gb6.xz === 'function') {
        const q = __gb6.xz && null;
      }
    } catch (_) {}
    try {
      const c = WIN.__c339 || {};
      const scaled = !!(WIN.__v1308 && __v1308.isScaled && __v1308.isScaled());
      const K = scaled ? 600 : (c.K || 300);
      const LAT0 = c.LAT0 || 57.45, LON0 = c.LON0 || -3.75;
      const x = Math.round((W >> 1) + (lon - LON0) * K * Math.cos(lat * Math.PI / 180));
      const z = Math.round((D >> 1) + (LAT0 - lat) * K);
      return [x, z];
    } catch (_) { return null; }
  };
  const castleList = () => {
    const out = [];
    const add = (k, x, z) => {
      if (x == null || z == null) return;
      x = x | 0; z = z | 0;
      if (!inMap(x, z)) return;
      if (out.some(c => c[0] === k || Math.hypot(c[1] - x, c[2] - z) < 20)) return;
      out.push([k, x, z]);
    };
    try {
      if (WIN.__gb6 && typeof __gb6.castles === 'function')
        for (const c of __gb6.castles() || []) add(c[0], c[1], c[2]);
    } catch (_) {}
    try { if (typeof g9castles !== 'undefined' && g9castles) for (const c of g9castles) add(c[0], c[1], c[2]); } catch (_) {}
    /* On the 2x Highlands map only the Scottish keeps sit in-world. Resolve
       them from the official sites even if g9castles has not landed yet. */
    try {
      const G = WIN.__gb6, sites = (G && G.SITES) || {mossy:[58.314,-5.881], human:[57.456,-4.688]};
      for (const k of ['human', 'mossy']) {
        if (out.some(c => c[0] === k)) continue;
        let q = null;
        try { if (G && typeof G.xz === 'function') q = G.xz(k); } catch (_) {}
        if (!q && sites[k]) q = xzLL(sites[k][0], sites[k][1]);
        if (q) add(k, q[0], q[1]);
      }
    } catch (_) {}
    return out;
  };
  const castleR = (k) => (k === 'black' || k === 'citadel' ? 40 : 30);
  const nearCastle = (x, z, extra) => {
    const list = castleList();
    for (const c of list) if (Math.hypot(x - c[1], z - c[2]) < castleR(c[0]) + (extra || 0)) return c;
    return null;
  };

  const IRON = () => T.IRONBLOCK;
  const COPPER = () => T.COPPERBLOCK;
  const MOSS = () => T.MOSS || 144;
  const GRAVEL = () => T.GRAVEL || 202;
  const MAGMA = () => T.MAGMA || 208;
  const GLOW = () => T.GLOWROCK || T.MAGMA || 209;
  const QL = () => T.QLANTERN || 216;
  const FENCE = () => T.FENCE || 162;
  const DEEP = () => T.DEEPSLATE || 133;
  const POD = () => T.PODZOL || 142;
  const PINELOG = () => T.PINELOG || 135;
  const PINELEAF = () => T.PINELEAVES || 146;

  /* Restrained steel palette: smooth mid-grey body (STONE, not brick-patterned
     STONEBRICK), a paler flat iron faceplate, darker panel seams, rust only as
     a few planned drips, moss only as a crown cap. */
  const STEEL = () => T.STONE;
  const FACE = () => IRON();
  const SEAM = () => DEEP();
  const DARK = () => T.BLACKSTONE || 248;
  const TILT = 10 * Math.PI / 180;

  function inEllip(x, y, z, cx, cy, cz, rx, ry, rz) {
    if (rx <= 0 || ry <= 0 || rz <= 0) return false;
    const ex = (x - cx) / rx, ey = (y - cy) / ry, ez = (z - cz) / rz;
    return ex * ex + ey * ey + ez * ez <= 1;
  }
  function solidCore(lx, ly, lz) {
    if (inEllip(lx, ly, lz, 0, 11, -1.0, 10.2, 10.0, 9.2)) {
      if (lz > 6.2) return false;
      return true;
    }
    if (lz >= 6.3 && lz <= 7.0 && inEllip(lx, ly, 0, 0, 11, 0, 9.4, 9.6, 1)) return true;
    if (Math.abs(lx) <= 7 && ly >= 2.0 && ly <= 8.0 && lz >= 4.5 && lz <= 10.0) return true;
    if (lx === 0 && ly >= 9 && ly <= 13 && lz >= 7 && lz <= 9) return true;
    if (ly >= 15 && ly <= 16 && lz >= 7 && lz <= 8 && Math.abs(lx) <= 8 && inEllip(lx, ly, 0, 0, 11, 0, 9.4, 9.6, 1)) return true;
    if (ly <= 5 && ly >= -9 && (lx * lx + (lz + 2.6) * (lz + 2.6)) <= 4.8 * 4.8) return true;
    for (const side of [-1, 1]) {
      if (Math.abs(lx - side * 12) <= 1 && ly >= 6 && ly <= 16 && Math.abs(lz) <= 1) return true;
      if (side * lx >= 9 && side * lx <= 13 && ly >= 9 && ly <= 13 && Math.abs(lz) <= 1) return true;
      if (Math.abs(lx - side * 12) <= 1.5 && Math.abs(lz) <= 1.5 && (ly === 6 || ly === 7 || ly === 15 || ly === 16)) return true;
    }
    return false;
  }
  function inEye(lx, ly, lz) {
    for (const e of [[-5, 13, 7], [5, 13, 7]]) {
      const ex = e[0], ey = e[1], ez = e[2];
      if (((lx - ex) / 3.4) * ((lx - ex) / 3.4) + ((ly - ey) / 3.4) * ((ly - ey) / 3.4) + ((lz - ez) / 2.2) * ((lz - ez) / 2.2) <= 1)
        return e;
    }
    return null;
  }
  function inMouth(lx, ly, lz) {
    return Math.abs(lx) <= 2 && ly >= 3.5 && ly <= 7.2 && lz >= 5 && lz <= 11.5;
  }
  function grilleBar(lx, ly, lz) {
    return ly >= 3.5 && ly <= 7.2 && lz >= 8.0 && lz <= 10.0 && (Math.abs(lx) === 3 || Math.abs(lx) === 5 || Math.abs(lx) === 7);
  }
  function inNose(lx, ly, lz) {
    return lx === 0 && ly >= 10 && ly <= 13 && lz >= 7 && lz <= 9;
  }
  function isSurface(lx, ly, lz) {
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      if (!solidCore(lx + d[0], ly + d[1], lz + d[2])) return true;
    }
    return false;
  }
  function headMat(lx, ly, lz) {
    const ey = inEye(lx, ly, lz);
    if (ey) {
      const ex = ey[0], eyy = ey[1], ez = ey[2];
      const cr = ((lx - ex) / 1.5) * ((lx - ex) / 1.5) + ((ly - eyy) / 1.5) * ((ly - eyy) / 1.5) + ((lz - (ez - 1.6)) / 1.0) * ((lz - (ez - 1.6)) / 1.0);
      if (cr <= 1 && lz <= ez - 0.6) return GLOW();
      if (lz >= ez - 0.4) {
        const r = ((lx - ex) / 3.4) * ((lx - ex) / 3.4) + ((ly - eyy) / 3.4) * ((ly - eyy) / 3.4);
        if (r > 0.58) return DARK();
        return 0; /* open socket so the glow reads */
      }
      return DARK();
    }
    if (grilleBar(lx, ly, lz)) return DARK();
    if (inMouth(lx, ly, lz)) return (ly <= 3.8) ? STEEL() : 0;
    if (!solidCore(lx, ly, lz)) {
      if (lz <= -3 && ly >= 9 && ly <= 18 && (lx === 0 || Math.abs(lx) === 4) && (ly % 2 === 0)) {
        if (inEllip(lx, 19, lz, 0, 11, -1, 11, 11, 10)) return T.LEAVES;
      }
      return null;
    }
    if (inNose(lx, ly, lz)) return FACE();
    const surf = isSurface(lx, ly, lz);
    if (surf && ly >= 18 && Math.hypot(lx, lz + 1) <= 5.5) return MOSS();
    if (surf && lz >= 6 && ly >= 5 && ly <= 7 && (Math.abs(lx) === 4 || Math.abs(lx) === 6)) return COPPER();
    if (surf && lz <= 6) {
      const horiz = (ly === 8 || ly === 12 || ly === 16);
      const vert = (Math.abs(lx) === 5) && lz <= 4;
      if (horiz || vert) return SEAM();
    }
    if (surf && ly === 16 && lz >= 6.3 && lz <= 8 && Math.abs(lx) <= 8) return SEAM();
    if (surf && ly === 8 && lz >= 6.3 && lz <= 8 && Math.abs(lx) <= 8) return SEAM();
    if (lz >= 6.3 && ly >= 8) return FACE();
    return STEEL();
  }

  function pickHeadSite(sx, sz, sea) {
    let best = null, bestS = -1e9;
    for (let a = 0; a < 48; a++) {
      const ang = a * 0.1309 + 0.4, d = 38 + (a % 5) * 3;
      const x = Math.round(sx + Math.cos(ang) * d), z = Math.round(sz + Math.sin(ang) * d);
      if (x < 24 || z < 24 || x >= W - 24 || z >= D - 24) continue;
      if (nearCastle(x, z, 8)) continue;
      const t = topOf(x, z);
      if (t <= sea + 2) continue;
      const ts = topOf(sx, sz);
      const rel = t - ts;
      if (rel < -4 || rel > 14) continue;
      let water = 0, slope = 0;
      for (let dx = -6; dx <= 6; dx += 3) for (let dz = -6; dz <= 6; dz += 3) {
        const tt = topOf(x + dx, z + dz);
        if (tt <= sea) water++;
        slope += Math.abs(tt - t);
      }
      if (water > 2) continue;
      const face = Math.atan2(sx - x, sz - z);
      const sc = 8 - Math.abs(rel - 3) - slope * 0.08 + (t > ts ? 2 : 0);
      if (sc > bestS) { bestS = sc; best = {x, z, t, face}; }
    }
    if (best) return best;
    const x = sx + 32, z = sz + 28, t = topOf(x, z) || topOf(sx, sz);
    return {x, z, t, face: Math.atan2(sx - x, sz - z)};
  }

  function buildHead(sx, sz, sea) {
    if (WIN.__noHead1489) return;
    const site = pickHeadSite(sx, sz, sea);
    const cx = site.x, cz = site.z, gy = site.t, face = site.face;
    const cT = Math.cos(TILT), sT = Math.sin(TILT);
    const toW = (lx, ly, lz) => {
      const ly2 = ly * cT + lz * sT, lz2 = -ly * sT + lz * cT;
      return [
        Math.round(cx + lx * Math.cos(face) + lz2 * Math.sin(face)),
        Math.round(gy + ly2),
        Math.round(cz - lx * Math.sin(face) + lz2 * Math.cos(face))
      ];
    };
    let n = 0;
    for (let lx = -15; lx <= 15; lx++) for (let ly = -10; ly <= 22; ly++) for (let lz = -13; lz <= 12; lz++) {
      const m = headMat(lx, ly, lz);
      if (m == null) continue;
      const p = toW(lx, ly, lz);
      if (m === 0) { if (air(p[0], p[1], p[2])) n++; }
      else if (put(p[0], p[1], p[2], m)) n++;
    }
    /* lanterns just inside the walk-in mouth */
    for (const s of [-1, 1]) {
      const p = toW(s * 1, 5, 6);
      put(p[0], p[1], p[2], QL());
    }
    /* foundation under every column so the tilted neck never floats */
    const cols = new Map();
    for (let lx = -14; lx <= 14; lx++) for (let lz = -12; lz <= 11; lz++) {
      for (let ly = -10; ly <= 8; ly++) {
        if (headMat(lx, ly, lz) == null || headMat(lx, ly, lz) === 0) continue;
        const p = toW(lx, ly, lz);
        const k = p[0] * 4096 + p[2];
        const lo = cols.get(k);
        if (lo == null || p[1] < lo) cols.set(k, p[1]);
      }
    }
    for (const [k, lo] of cols) {
      const X = Math.floor(k / 4096), Z = k % 4096;
      const g = topOf(X, Z) || gy;
      for (let y = Math.min(g, lo) - 1; y >= Math.max(2, gy - 14); y--) {
        const b = world[idx(X, y, Z)];
        if (b && b !== T.WATER && !plantish(b)) break;
        put(X, y, Z, y > lo - 3 ? STEEL() : T.STONE);
        n++;
      }
    }
    /* a tight stone collar around the buried neck only — no checkerboard ring */
    for (let dx = -12; dx <= 12; dx++) for (let dz = -12; dz <= 12; dz++) {
      const d = Math.hypot(dx, dz);
      if (d < 8 || d > 11.5) continue;
      const x = cx + dx, z = cz + dz;
      if (Math.hypot(x - sx, z - sz) < 12 || nearCastle(x, z, 0)) continue;
      const t = topOf(x, z);
      if (t <= sea) continue;
      const r = hs(x, 2, z, 0x14895);
      if (r > 0.7) continue;
      put(x, t, z, r < 0.85 ? T.STONE : GRAVEL());
      clearAbove(x, t, z, 3);
    }
    for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) {
      if (dx * dx + dz * dz <= 256) protect(cx + dx, cz + dz);
    }
    U.head = {x: cx, z: cz, y: gy, face, n, tilt: TILT};
    U.headN = n;
  }

  function oak(x, z, h, seed) {
    const t = topOf(x, z);
    if (!t) return 0;
    const th = h || (14 + (hs(x, 1, z, seed) * 7) | 0);
    /* 2x2 trunk */
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      for (let y = t + 1; y <= t + th; y++) put(x + dx, y, z + dz, T.LOG);
      put(x + dx, t, z + dz, T.DIRT);
    }
    const cr = 5 + (th > 17 ? 1 : 0);
    const cy = t + th - 2;
    for (let dx = -cr; dx <= cr + 1; dx++) for (let dz = -cr; dz <= cr + 1; dz++) for (let dy = -4; dy <= 5; dy++) {
      const ex = (dx - 0.5) / (cr + 0.2), ez = (dz - 0.5) / (cr + 0.2), ey = dy / 5.2;
      if (ex * ex + ez * ez + ey * ey * 1.15 > 1) continue;
      if (hs(x + dx, cy + dy, z + dz, seed) < 0.08) continue;
      const b = world[idx(x + dx, cy + dy, z + dz)];
      if (!b) put(x + dx, cy + dy, z + dz, T.LEAVES);
    }
    U.trees++;
    return 1;
  }
  function pine(x, z, h, seed) {
    const t = topOf(x, z);
    if (!t) return 0;
    const th = h || (11 + (hs(x, 2, z, seed) * 6) | 0);
    for (let y = t + 1; y <= t + th; y++) put(x, y, z, PINELOG());
    put(x, t, z, T.DIRT);
    for (let k = 0; k < 5; k++) {
      const yy = t + th - k * 2, r = 3 - (k < 2 ? 0 : k - 1);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) > r + 1) continue;
        if (!dx && !dz) continue;
        if (!world[idx(x + dx, yy, z + dz)]) put(x + dx, yy, z + dz, PINELEAF());
      }
    }
    put(x, t + th + 1, z, PINELEAF());
    U.trees++;
    return 1;
  }

  function dressBiomes(sx, sz, sea, seed) {
    if (WIN.__noBiome1489) return;
    const hx = (U.head && U.head.x) || sx + 32, hz = (U.head && U.head.z) || sz + 28;
    for (let x = sx - 110; x <= sx + 110; x++) for (let z = sz - 110; z <= sz + 110; z++) {
      if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) continue;
      const ds = Math.hypot(x - sx, z - sz);
      if (ds < 8 || ds > 110) continue;
      if (isProt(x, z) || nearCastle(x, z, 2)) continue;
      const t = topOf(x, z);
      if (t <= sea) continue;
      const g = world[idx(x, t, z)];
      if (g !== T.GRASS && g !== T.DIRT && g !== T.HEATHER && g !== T.STONE && g !== (T.GRAVEL || 202) && g !== (T.PODZOL || 142) && g !== T.PEAT && g !== T.SAND && g !== T.COBBLE) continue;
      const ang = Math.atan2(z - sz, x - sx);
      const r = hs(x, 4, z, seed);
      /* N ancient oaks / richer dirt, E flower meadow, S heather moor, W pine / podzol */
      const quad = ((ang + Math.PI * 2.5) / (Math.PI / 2) | 0) % 4;
      if (quad === 3 && r < 0.18 && g === T.GRASS) { put(x, t, z, POD()); U.biome++; }
      else if (quad === 1 && r < 0.16 && (g === T.GRASS || g === T.DIRT)) { put(x, t, z, T.HEATHER); U.biome++; }
      else if (quad === 2 && r < 0.08 && g === T.GRASS && !world[idx(x, t + 1, z)]) {
        const fl = r < 0.03 ? T.BLUEBELL : r < 0.05 ? T.DAFFODIL : r < 0.07 ? T.DANDELION : T.THISTLE;
        put(x, t + 1, z, fl); U.biome++;
      }
    }
    /* big trees: oaks in the north-west, pines in the west, a few landmark oaks in view of spawn */
    let oaks = 0, pines = 0;
    for (let k = 0; k < 220 && oaks < 14; k++) {
      const a = -0.2 + hs(k, 8, 3, seed) * 1.8, d = 48 + hs(k, 9, 4, seed) * 50;
      const x = Math.round(sx + Math.cos(a) * d), z = Math.round(sz + Math.sin(a) * d);
      if (isProt(x, z) || nearCastle(x, z, 6)) continue;
      if (Math.hypot(x - hx, z - hz) < 20) continue;
      const t = topOf(x, z);
      if (t <= sea + 1) continue;
      if (hs(x, 1, z, seed) < 0.45) continue;
      /* keep trunks off each other */
      let near = false;
      for (let dx = -6; dx <= 6 && !near; dx++) for (let dz = -6; dz <= 6; dz++) {
        const b = world[idx(x + dx, t + 3, z + dz)];
        if (typeof LOGGY !== 'undefined' && LOGGY[b]) near = true;
      }
      if (near) continue;
      if (oak(x, z, 15 + (hs(x, 2, z, seed) * 7) | 0, seed)) oaks++;
      protect(x, z); protect(x + 1, z); protect(x, z + 1);
    }
    for (let k = 0; k < 180 && pines < 16; k++) {
      const a = 2.4 + hs(k, 11, 5, seed) * 1.5, d = 44 + hs(k, 12, 6, seed) * 54;
      const x = Math.round(sx + Math.cos(a) * d), z = Math.round(sz + Math.sin(a) * d);
      if (isProt(x, z) || nearCastle(x, z, 6)) continue;
      if (Math.hypot(x - hx, z - hz) < 18) continue;
      const t = topOf(x, z);
      if (t <= sea + 1) continue;
      let near = false;
      for (let dx = -4; dx <= 4 && !near; dx++) for (let dz = -4; dz <= 4; dz++) {
        const b = world[idx(x + dx, t + 3, z + dz)];
        if (typeof LOGGY !== 'undefined' && LOGGY[b]) near = true;
      }
      if (near) continue;
      if (pine(x, z, 12 + (hs(x, 3, z, seed) * 6) | 0, seed)) pines++;
    }
  }

  function layPathCell(X, Z, yWalk, sea, tunnel) {
    const t = topOf(X, Z);
    if (tunnel) {
      const y0 = yWalk, y1 = yWalk + 3;
      for (let y = y0; y <= y1; y++) air(X, y, Z);
      /* stone lining */
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const b = world[idx(X + dx, y0 + 1, Z + dz)];
        if (!b || b === T.WATER) put(X + dx, y0 + 1, Z + dz, T.STONEBRICK);
      }
      put(X, y0 - 1, Z, T.COBBLE);
      clearAbove(X, y1, Z, 2);
      return;
    }
    /* causeway over water or a surface road */
    const wet = t <= sea;
    const y = wet ? sea + 1 : Math.max(t, yWalk);
    if (wet) {
      for (let yy = t + 1; yy < y; yy++) put(X, yy, Z, T.COBBLE);
      put(X, y, Z, GRAVEL());
    } else {
      put(X, t, Z, GRAVEL());
      if (world[idx(X, t - 1, Z)] === T.STONE || !world[idx(X, t - 1, Z)]) put(X, t - 1, Z, T.DIRT);
      clearAbove(X, t, Z, 6);
      /* small grade cuts: shave a 1-block lip */
      if (t > yWalk + 1) {
        air(X, t, Z);
        put(X, yWalk, Z, GRAVEL());
        clearAbove(X, yWalk, Z, 5);
      }
    }
    protect(X, Z);
    U.pathBlocks++;
  }

  function carvePath(sx, sz, cx, cz, kind, sea, seed) {
    const stop = castleR(kind) + 2;
    const dist = Math.hypot(cx - sx, cz - sz) || 1;
    const steps = Math.min(2400, Math.ceil(dist));
    const dx = (cx - sx) / dist, dz = (cz - sz) / dist;
    /* start just off the spawn pad, and steer around the robot head */
    let x = sx + dx * 8, z = sz + dz * 8;
    let yWalk = (topOf(sx, sz) || sea + 4) + 1;
    let tunneling = false, tunY = 0, tunLen = 0, exitStreak = 0, startedTun = 0;
    let lamps = 0;
    const hx = (U.head && U.head.x) || -1e9, hz = (U.head && U.head.z) || -1e9;
    for (let s = 0; s < steps; s++) {
      x += dx; z += dz;
      let X = Math.round(x), Z = Math.round(z);
      if (X < 4 || Z < 4 || X >= W - 4 || Z >= D - 4) break;
      if (Math.hypot(X - cx, Z - cz) <= stop) break;
      /* walk around the head instead of through it */
      if (Math.hypot(X - hx, Z - hz) < 16) {
        const px = -(hz - sz) ? 0 : 1, /* nudge perpendicular */
          nx = -dz, nz = dx;
        x += nx * 1.4; z += nz * 1.4;
        X = Math.round(x); Z = Math.round(z);
        if (Math.hypot(X - hx, Z - hz) < 14) continue;
      }
      if (nearCastle(X, Z, 0) && Math.hypot(X - cx, Z - cz) < stop + 8) break;
      if (isProt(X, Z) && Math.hypot(X - sx, Z - sz) > 16 && Math.hypot(X - hx, Z - hz) < 16) continue;
      const t = topOf(X, Z);
      const ahead = topOf(Math.round(x + dx * 5), Math.round(z + dz * 5));
      if (!tunneling && startedTun < 4 && t > sea + 8 && yWalk > sea + 4 && (t >= yWalk + 8 || ahead >= yWalk + 9)) {
        tunneling = true; tunY = yWalk; tunLen = 0; exitStreak = 0; startedTun++;
      }
      if (tunneling) {
        /* 3-wide, 4-high, stone-lined, torches every 8 */
        for (const o of [-1, 0, 1]) {
          const px = Math.round(X - dz * o), pz = Math.round(Z + dx * o);
          layPathCell(px, pz, tunY, sea, true);
          /* walls */
          for (let y = tunY; y <= tunY + 3; y++) {
            const wx1 = Math.round(px - dz * 2), wz1 = Math.round(pz + dx * 2);
            const b = world[idx(wx1, y, wz1)];
            if (!b || b === T.WATER || plantish(b)) put(wx1, y, wz1, T.STONEBRICK);
          }
        }
        if ((tunLen % 8) === 0) {
          const wx = Math.round(X - dz * 2), wz = Math.round(Z + dx * 2);
          put(wx, tunY + 2, wz, T.TORCH);
          U.lamps++; lamps++;
        }
        tunLen++;
        if (t <= tunY + 2 && ahead <= tunY + 2) exitStreak++; else exitStreak = 0;
        if (exitStreak >= 3 || tunLen > 48) { tunneling = false; yWalk = tunY; if (tunLen >= 6) { U.tunnels++; U.feat.tunnels.push({x:X,z:Z,y:tunY,len:tunLen,kind}); } }
        continue;
      }
      /* surface road 3 wide: gravel bed, cobble edges, fence+lamp every 12 */
      const roadY = t > sea ? Math.max(sea + 1, Math.min(t, yWalk + (t > yWalk ? 1 : (t < yWalk ? -1 : 0)))) : sea + 1;
      yWalk = t > sea ? (t + 1) : (sea + 2);
      /* slow grade */
      if (t > sea) yWalk = t + 1;
      for (const o of [-1, 0, 1]) {
        const px = Math.round(X - dz * o), pz = Math.round(Z + dx * o);
        if (o === 0) layPathCell(px, pz, yWalk - 1, sea, false);
        else {
          const tt = topOf(px, pz);
          const yy = tt <= sea ? sea + 1 : tt;
          put(px, yy, pz, T.COBBLE);
          if (tt <= sea) for (let y = tt + 1; y < yy; y++) put(px, y, pz, T.COBBLE);
          clearAbove(px, yy, pz, 5);
          protect(px, pz);
          U.pathBlocks++;
        }
      }
      if ((s % 12) === 0) {
        const px = Math.round(X - dz * 2), pz = Math.round(Z + dx * 2);
        const tt = topOf(px, pz) || yWalk - 1;
        put(px, tt + 1, pz, FENCE());
        put(px, tt + 2, pz, QL());
        U.lamps++; lamps++;
      }
    }
    U.paths++;
    U.feat.paths.push({kind, x: cx, z: cz, lamps, tun: startedTun});
  }

  function isRolling(x, z, sea) {
    const t = topOf(x, z);
    if (t <= sea + 3) return false;
    const g = world[idx(x, t, z)];
    if (g !== T.GRASS && g !== T.DIRT && g !== T.HEATHER && g !== (T.PODZOL || 142) && g !== T.COBBLE && g !== (T.GRAVEL || 202)) return false;
    let lo = t, hi = t;
    for (let dx = -8; dx <= 8; dx += 4) for (let dz = -8; dz <= 8; dz += 4) {
      const tt = topOf(x + dx, z + dz);
      if (!tt) continue;
      if (tt > hi) hi = tt;
      if (tt < lo) lo = tt;
    }
    return (hi - lo) <= 7;
  }

  function carveRavine(x0, z0, ang, L, wMid, dMid, sx, sz, rnd, sea) {
    /* Minecraft-style slit: 3–7 wide, 30–60 long, 20–40 deep, at grass level. */
    L = Math.max(30, Math.min(60, L | 0));
    wMid = Math.max(5, Math.min(7, wMid));
    dMid = Math.max(20, Math.min(40, dMid));
    let x = x0, z = z0, a = ang, n = 0, midX = x0, midZ = z0, midY = 0, midAt = (L * 0.5) | 0, steps = 0;
    const ores = [T.COALORE, T.IRONORE, T.COPPERORE].filter(v => v);
    for (let s = 0; s < L; s++) {
      a += (rnd() - 0.5) * 0.05 + 0.02 * Math.sin(s * 0.13 + x0 * 0.01);
      x += Math.cos(a); z += Math.sin(a);
      const X = Math.round(x), Z = Math.round(z);
      if (X < 12 || Z < 12 || X >= W - 12 || Z >= D - 12) { a += 0.4; continue; }
      if (Math.hypot(X - sx, Z - sz) < 32 || isProt(X, Z) || nearCastle(X, Z, 8)) { a += 0.35; continue; }
      const tt = topOf(X, Z);
      if (tt <= sea + 2 || world[idx(X, Math.min(H - 2, tt + 1), Z)] === T.WATER) { a += 0.3; continue; }
      const e = Math.sin((s / L) * Math.PI);
      let w = 3 + (wMid - 3) * e + ((hs(X, s, Z, 0x1489a) - 0.5) * 1.2);
      if (w < 3) w = 3; if (w > 7) w = 7;
      const dep = 20 + (dMid - 20) * e + (hs(X, 3, Z, 0x1489b) * 3 - 1);
      const yb = Math.max(3, Math.round(tt - dep));
      const px = -Math.sin(a), pz = Math.cos(a);
      const half = w / 2;
      for (let o = -Math.ceil(half) - 1; o <= Math.ceil(half) + 1; o++) {
        const jag = 0.45 * Math.sin(s * 0.7 + o * 1.3);
        if (Math.abs(o) > half + jag) continue;
        const xx = Math.round(X + px * o), zz = Math.round(Z + pz * o);
        if (Math.hypot(xx - sx, zz - sz) < 26 || isProt(xx, zz) || nearCastle(xx, zz, 6)) continue;
        const t2 = topOf(xx, zz) || tt;
        if (t2 <= sea) continue;
        /* slight wall irregularity: edge columns start a block lower at the lip */
        const edge = Math.abs(o) >= half - 0.4;
        const yTop = t2 + 2;
        const yBot = edge ? yb + ((hs(xx, 1, zz, 0x1489c) * 3) | 0) : yb;
        for (let y = yBot; y <= yTop && y < H - 2; y++) if (air(xx, y, zz)) n++;
        clearAbove(xx, t2, zz, 6);
        /* expose a few ores in the stone walls, do not rewrite cave interiors */
        if (edge) {
          for (let y = yBot; y < t2; y++) {
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const wx = xx + dx, wz = zz + dz;
              if (!inW(wx, y, wz)) continue;
              const i = idx(wx, y, wz), b = world[i];
              if (b === T.STONE || b === (T.DEEPSLATE || 133)) {
                if (hs(wx, y, wz, 0x1489d) < 0.07 && ores.length) put(wx, y, wz, ores[(hs(wx, y + 1, wz, 0x1489e) * ores.length) | 0]);
              }
            }
          }
        }
      }
      if (s === midAt) { midX = X; midZ = Z; midY = tt; }
      steps++;
    }
    if (n < 80 || steps < 20) return 0;
    U.ravines++;
    const rec = {x: midX, z: midZ, y: midY, n, L: steps, ang: a};
    U.feat.ravines.push(rec);
    return rec;
  }

  function carveMouth(x, z, a, sx, sz, sea) {
    const tt0 = topOf(x, z);
    if (tt0 <= sea + 2) return 0;
    let n = 0;
    const dx = Math.cos(a), dz = Math.sin(a);
    for (let s = 0; s < 16; s++) {
      const X = Math.round(x + dx * s), Z = Math.round(z + dz * s);
      if (Math.hypot(X - sx, Z - sz) < 26 || isProt(X, Z) || nearCastle(X, Z, 6)) continue;
      const tt = topOf(X, Z);
      if (tt <= sea) break;
      const yb = Math.max(3, tt - 2 - s);
      for (let o = -1; o <= 1; o++) { /* 3-wide hillside mouth */
        const xx = Math.round(X - dz * o), zz = Math.round(Z + dx * o);
        for (let y = yb; y <= tt + 2; y++) if (air(xx, y, zz)) n++;
        clearAbove(xx, tt, zz, 5);
      }
      let cave = false;
      for (let y = yb - 1; y >= Math.max(3, yb - 8); y--) {
        if (!world[idx(X, y, Z)]) { cave = true; break; }
      }
      if (cave && s > 5) break;
    }
    if (n > 12) { U.mouths++; U.feat.mouths.push([x, topOf(x, z), z]); return n; }
    return 0;
  }

  function findHillMouth(sx, sz, sea, rnd) {
    for (let t = 0; t < 120; t++) {
      const a = rnd() * 6.283, d = 50 + rnd() * 70;
      const X = Math.round(sx + Math.cos(a) * d), Z = Math.round(sz + Math.sin(a) * d);
      if (X < 20 || Z < 20 || X >= W - 20 || Z >= D - 20) continue;
      if (isProt(X, Z) || nearCastle(X, Z, 10) || Math.hypot(X - sx, Z - sz) < 40) continue;
      const tt = topOf(X, Z);
      if (tt <= sea + 3) continue;
      /* a hillside: slope of 5–12 over 8 blocks */
      let best = 0, ba = 0;
      for (let i = 0; i < 8; i++) {
        const ang = i * 0.785, xx = Math.round(X + Math.cos(ang) * 8), zz = Math.round(Z + Math.sin(ang) * 8);
        const h = tt - topOf(xx, zz);
        if (h > ba) { ba = h; best = ang; }
      }
      if (ba < 5 || ba > 14) continue;
      return [X, Z, tt, best];
    }
    return null;
  }

  function placeRavines(sx, sz, sea, rnd) {
    if (WIN.__noRavine1489) return;
    /* one showcase slit in flat/rolling grass, a short walk from spawn */
    let shown = null;
    const tryShow = (needRoll) => {
      for (let t = 0; t < 90 && !shown; t++) {
        const a = rnd() * 6.283, d = 58 + rnd() * 52;
        const X = Math.round(sx + Math.cos(a) * d), Z = Math.round(sz + Math.sin(a) * d);
        if (X < 24 || Z < 24 || X >= W - 24 || Z >= D - 24) continue;
        if (isProt(X, Z) || nearCastle(X, Z, 12)) continue;
        if (needRoll && !isRolling(X, Z, sea)) continue;
        const rec = carveRavine(X, Z, a + 1.1, 44 + (rnd() * 16) | 0, 6, 30 + (rnd() * 8) | 0, sx, sz, rnd, sea);
        if (rec) { rec.show = 1; shown = rec; U.feat.ravShow = rec; }
      }
    };
    tryShow(true);
    if (!shown) tryShow(false);
    const bag = U.feat.ravines.map(r => [r.x, r.z]);
    for (let k = 0; k < 50 && U.ravines < 6; k++) {
      const X = (24 + rnd() * (W - 48)) | 0, Z = (24 + rnd() * (D - 48)) | 0;
      if (Math.hypot(X - sx, Z - sz) < 90) continue;
      if (isProt(X, Z) || nearCastle(X, Z, 14)) continue;
      if (bag.some(p => Math.hypot(p[0] - X, p[1] - Z) < 180)) continue;
      if (!isRolling(X, Z, sea)) continue;
      const rec = carveRavine(X, Z, rnd() * 6.283, 36 + (rnd() * 20) | 0, 5 + (rnd() * 2) | 0, 24 + (rnd() * 12) | 0, sx, sz, rnd, sea);
      if (rec) bag.push([rec.x, rec.z]);
    }
    /* one hillside cave mouth, close enough to find on a walk */
    const hm = findHillMouth(sx, sz, sea, rnd);
    if (hm) carveMouth(hm[0], hm[1], hm[3], sx, sz, sea);
  }

  function run(why) {
    if (!wantRun()) return U;
    const t0 = performance.now();
    const [sx, sz] = spawnXZ();
    const sea = (typeof SEA === 'number' ? SEA : 41);
    const seed = ((typeof gSeed === 'number' ? gSeed : 7) ^ 0x1489) >>> 0 || 7;
    let s = seed;
    const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    U.sx = sx; U.sz = sz; U.why = why; U.on = 1;
    KEEP = null;
    dirty.clear();
    try { buildHead(sx, sz, sea); } catch (e) { ERR('head', e); }
    try { dressBiomes(sx, sz, sea, seed); } catch (e) { ERR('biome', e); }
    try {
      if (!WIN.__noPath1489) {
        const list = castleList();
        for (const c of list) {
          try { carvePath(sx, sz, c[1], c[2], c[0], sea, seed); } catch (e) { ERR('path-' + c[0], e); }
        }
        if (!list.length) U.pathWait = 1;
      }
    } catch (e) { ERR('paths', e); }
    try { placeRavines(sx, sz, sea, rnd); } catch (e) { ERR('ravine', e); }
    recan();
    U.ms = Math.round(performance.now() - t0);
    U.done = 1;
    try { if (current) current.s1489 = 1; } catch (_) {}
    return U;
  }
  U.run = run;

  try {
    const ew = enterWorld;
    enterWorld = function (save) {
      try {
        if (save) {
          U.loaded = 1;
          U.want = 0;
          if (save.s1489) { U.done = 1; }
        } else if (current && current.mode !== 'creative') {
          U.loaded = 0;
          U.want = 1;
          U.done = 0;
        }
      } catch (e) { ERR('ew', e); }
      return ew.apply(this, arguments);
    };
  } catch (e) { ERR('ew0', e); }

  try {
    const ser = serialize;
    serialize = function () {
      const d = ser.apply(this, arguments);
      try { if (d && U.done) d.s1489 = 1; } catch (_) {}
      return d;
    };
    const ap = applySave;
    applySave = function (d) {
      const r = ap.apply(this, arguments);
      try {
        U.loaded = 1;
        if (d && d.s1489) { U.done = 1; U.want = 0; }
        else if (d && !d.s1489) { U.want = 0; }
      } catch (_) {}
      return r;
    };
  } catch (e) { ERR('save', e); }

  /* Run after the UK surface (and foliage, if it is on) has settled, so later
     column fills cannot bury the set-piece the way they buried V1299. */
  try {
    let tries = 0;
    const poll = setInterval(() => {
      tries++;
      try {
        if (U.done || WIN.__noSpawn1489) { clearInterval(poll); return; }
        if (!wantRun()) {
          if (tries > 360) clearInterval(poll);
          return;
        }
        const mk = () => { try { const m = (typeof T !== 'undefined' && T.OBSIDIAN) || 73; return world && world[(1 * H + 1) * D + 1] === m && world[(1 * H + 1) * D + 2] === m; } catch (_) { return false; } };
        const surf = WIN.__v1308 && __v1308.surfMs != null && __v1308.surfMs >= 0;
        const fol = !WIN.__fol1464 || WIN.__noFol1464 || __fol1464.done || tries > 80;
        const startedOk = typeof started !== 'undefined' && started;
        const cs = castleList();
        const haveCs = cs.length > 0 || tries > 50;
        if (elig() && mk() && (surf || tries > 50) && fol && startedOk && haveCs) {
          run('poll');
          if (U.done) clearInterval(poll);
        }
        if (tries > 360) clearInterval(poll);
      } catch (e) { ERR('poll', e); clearInterval(poll); }
    }, 500);
  } catch (e) { ERR('poll0', e); }
})(typeof window !== 'undefined' ? window : this);

