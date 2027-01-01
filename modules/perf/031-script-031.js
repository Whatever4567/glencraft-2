
/* GLX-MC1327 flag (t1327): worlds generated from now on use the Minecraft 1.18-style
   UK terrain (V1308 MC module). The flag is saved with the world so a world keeps the
   generator it was made with; older saves never change shape. */
(function mc1327flag(WIN) {
  const U = WIN.__mc1327 = {err: null, set: 0, loaded: 0};
  try { const gen = generate; generate = function () { try { if (typeof current !== 'undefined' && current && !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !WIN.__noMC1327) { current.mc1327 = true; U.set++; } } catch (e) { U.err = String(e); } return gen.apply(this, arguments); }; } catch (e) { U.err = 'gen ' + e; }
  try { const ser = serialize; serialize = function () { const d = ser.apply(this, arguments); try { if (d && !d.dim && current && current.mc1327) d.mc1327 = 1; } catch (_) {} return d; }; } catch (e) { U.err = 'ser ' + e; }
  try { const ap = applySave; applySave = function (d) { try { if (d && !d.dim && typeof current !== 'undefined' && current) { current.mc1327 = !!d.mc1327; U.loaded++; } } catch (_) {} return ap.apply(this, arguments); }; } catch (e) { U.err = 'ap ' + e; }
})(typeof window !== 'undefined' ? window : this);
/* GLX-GB6 (t1342-t1351): castles at their spots on the player's v2 map, built into the land, and an accurate held map.
   - Sites (v2 map pixels fitted to the real coast -> lat/lon -> blocks through __c339): skeleton castle in the NW snowy
     Highlands, clan castle in the central Highlands, the Black Skeleton castle in the English Midlands, clan castles in
     Ireland and East Anglia. On-grid castles pick the best dry, level plot near their spot (out of the spawn exclusion);
     the plot is pasted into the land (floor = median land height, eased back to the real land; no pit, no trench ring).
   - Castles past the Highlands base map are built like the GLX-LHSE lighthouse: worked out on the fly from the land
     under them, nothing stored except what you change. The UK ice wall scales with the world size (2x worlds reach
     the whole UK and Ireland).
   - Held map: the painted chart is the base; castle marks are drawn where each castle really stands, through the same
     projection as the red player arrow (black skull, white skull, clansman's head, each with a label).
   - The gold portal by the clan castle is kept through the rebuild. Older saves keep their castles (flag saved).
   Hands, guns, __fpa and the torch/pick jitter fixes are not touched. */
(function gb6(WIN) {
  const U = WIN.__gb6 = {err: null, set: 0, loaded: 0, LL: [55.24, -3.92], hooks: 0, ran: {}, wlog: [], built: null, ms: 0, version: 'gb6-1'};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const BS = () => (typeof T !== 'undefined' && T.BLACKSTONE) || 248;
  const ss = t => t * t * (3 - 2 * t), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const h3 = (x, y, z) => { let k = Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(z | 0, 83492791) ^ 0x6b6; k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };

  /* ---------- 1) the world flag (new worlds only; saved with the world) ---------- */
  try { const gen = generate; generate = function () { try { if (typeof current !== 'undefined' && current && !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !WIN.__noGB6) { current.gb6 = true; U.set++; U.built = null; } } catch (e) { ERR('gen', e); } return gen.apply(this, arguments); }; } catch (e) { ERR('gen0', e); }
  try { const ser = serialize; serialize = function () { const d = ser.apply(this, arguments); try { if (d && !d.dim && current && current.gb6) d.gb6 = 1; } catch (_) {} return d; }; } catch (e) { ERR('ser', e); }
  try { const ap = applySave; applySave = function (d) { try { if (d && !d.dim && typeof current !== 'undefined' && current) { current.gb6 = !!d.gb6; U.loaded++; U.built = null; } } catch (_) {} return ap.apply(this, arguments); }; } catch (e) { ERR('ap', e); }
  const on = U.on = () => { try { return !!(current && current.gb6 && genVer === GEN9 && !cityGen && !(DIM && DIM.cur) && W >= 600); } catch (_) { return false; } };
  U.skipBlack = () => on();

  /* ---------- 2) where each castle is: the player's v2 map (pixels fitted to the real coast, t1351) -> lat/lon -> blocks ---------- */
  // kind: [lat, lon, map px on the player's v2 map]. human / mossy are on the Highlands grid; the rest stand out on the UK land.
  U.SITES = {mossy: [58.314, -5.881, [285, 205]], human: [57.456, -4.688, [352, 280]], black: [53.129, -1.958, [482, 628]], clanIre: [52.888, -7.444, [148, 625]], clanEA: [52.467, 0.36, [632, 690]]};
  U.OFF = ['black', 'clanIre', 'clanEA'];
  U.LL = U.SITES.black;
  const KofW = () => 300 * W / 864;
  const xzLL = (lat, lon) => { const c = WIN.__c339, K = KofW(); return [Math.round((W >> 1) + (lon - c.LON0) * K * Math.cos(lat * Math.PI / 180)), Math.round((D >> 1) + (c.LAT0 - lat) * K)]; };
  const DISC_SITES = { clanIre: [-700, 20], clanEA: [340, 280] };
  U.xz = (k) => {
    try {
      const dm = WIN.__discMap364;
      if (dm && dm.on && DISC_SITES[k] && typeof dm.center === 'function') {
        const c = dm.center(), sc = ((typeof W === 'number' && W > 0) ? W / 864 : 1) * 2.2;
        return [Math.round(c[0] + DISC_SITES[k][0] * sc), Math.round(c[1] + DISC_SITES[k][1] * sc)];
      }
      const s = U.SITES[k]; return s && WIN.__c339 ? xzLL(s[0], s[1]) : null;
    } catch (_) { return null; }
  };
  U.site = (k) => { const q = U.xz(k || 'black'); return q ? {x: q[0], z: q[1], K: KofW()} : null; };
  const offGrid = (x, z) => x < 0 || z < 0 || x >= W || z >= D;
  // C53 asks where to put an on-grid castle: the map spot, nudged out of the spawn exclusion and onto dry land
  U.target = (k, nearSpawn, exclR) => { try { if (!on() || !U.SITES[k] || U.OFF.includes(k)) return null; let [x, z] = U.xz(k); const t0 = [x, z];
      const sp = (typeof g9findSpawn === 'function' && g9findSpawn()) || (typeof g9spawn !== 'undefined' && g9spawn) || [W >> 1, 0, D >> 1];
      // best plot near the map spot: dry all round (no coast, loch or moat ring), fairly level, close to the spot;
      // the skeleton castle also likes height (the snowy NW Highlands)
      const top = (x, z) => { for (let y = H - 2; y > 0; y--) { const b = world[idx(x, y, z)]; if (b && b !== T.WATER && !(LEAFY && LEAFY[b]) && !(LOGGY && LOGGY[b]) && !(PLANT && PLANT[b] === 1)) return [y, world[idx(x, y + 1, z)] === T.WATER]; } return [0, true]; };
      const dry = (x, z) => { if (x < 40 || z < 40 || x >= W - 40 || z >= D - 40) return false; const t = top(x, z); return t[0] > SEA + 1 && !t[1]; };
      const plot = (X, Z) => { if (!dry(X, Z) || (nearSpawn && (nearSpawn(X, Z) || nearSpawn(X + 30, Z) || nearSpawn(X - 30, Z) || nearSpawn(X, Z + 30) || nearSpawn(X, Z - 30)))) return null;
        let lo = 1e9, hi = -1e9; for (let a = 0; a < 16; a++) for (const r of [14, 30]) { const qx = Math.round(X + Math.cos(a * 0.3927) * r), qz = Math.round(Z + Math.sin(a * 0.3927) * r); if (!dry(qx, qz)) return null; const t = top(qx, qz)[0]; if (t < lo) lo = t; if (t > hi) hi = t; }
        return {lo, hi, c: top(X, Z)[0]}; };
      let best = null, bs = -1e18;
      for (let dx = -230; dx <= 230; dx += 6) for (let dz = -230; dz <= 230; dz += 6) { const d = Math.hypot(dx, dz); if (d > 230) continue; const X = t0[0] + dx, Z = t0[1] + dz; const q = plot(X, Z); if (!q) continue;
        const sc = k === 'mossy' ? -d * 0.6 - (q.hi - q.lo) * 4 + Math.min(q.c - SEA, 50) * 4 : -d - (q.hi - q.lo) * 5; if (sc > bs) { bs = sc; best = [X, Z]; } }
      if (best) { x = best[0]; z = best[1]; } else if (nearSpawn && nearSpawn(x, z)) { const dx = x - sp[0], dz = z - sp[2], L = Math.hypot(dx, dz) || 1, R = (exclR || 90) + 28; x = Math.round(sp[0] + dx / L * R); z = Math.round(sp[2] + dz / L * R); }
      (U.placed = U.placed || {})[k] = {map: t0, at: [x, z]}; return [x, z]; } catch (e) { ERR('target', e); return null; } };
  let _bcQ = null, _bcW = -1, _bcD = -1, _bcLa = NaN, _bcLo = NaN, _bcS = null, _bcLat = NaN, _bcLon = NaN;
  U.blackC = () => {
    if (!on()) return null;
    const c3 = WIN.__c339, s = U.SITES.black;
    if (c3 && s && _bcQ && _bcW === W && _bcD === D && _bcLa === c3.LAT0 && _bcLo === c3.LON0 && _bcS === s && s[0] === _bcLat && s[1] === _bcLon && !DISC_SITES.black) {
      if (!offGrid(_bcQ[0], _bcQ[1])) return null;
      return ['black', OS.black ? OS.black.X : _bcQ[0], OS.black ? OS.black.Z : _bcQ[1]];
    }
    const q = U.xz('black');
    if (q && c3) { _bcQ = q; _bcW = W; _bcD = D; _bcLa = c3.LAT0; _bcLo = c3.LON0; _bcS = s; if (s) { _bcLat = s[0]; _bcLon = s[1]; } }
    return q && offGrid(q[0], q[1]) ? ['black', OS.black ? OS.black.X : q[0], OS.black ? OS.black.Z : q[1]] : null;
  };
  U.castles = () => { const out = []; try { for (const c of (typeof g9castles !== 'undefined' && g9castles) || []) out.push([c[0], c[1], c[2]]); } catch (_) {} if (!on()) return out;
    for (const k of U.OFF) { if (out.some(c => c[0] === k)) continue; const q = U.xz(k); if (q && offGrid(q[0], q[1])) out.push([k, OS[k] ? OS[k].X : q[0], OS[k] ? OS[k].Z : q[1]]); } return out; };
  const OS = {};   // off-grid sites once built: {X, Z, gy, ...}
  U.OS = OS;

  /* ---------- 3) shared pieces of the designs (builder-kit style: local coords, gate toward local +z) ---------- */
  function deadTree(K, x, z, y0, n, wood) { const s = K.h(x, 77, z); let dx = 0, dz = 0;
    for (let y = 0; y < n; y++) { K.B(x + dx, y0 + y, z + dz, wood); if (y === 2 || y === n - 2) { if (s < 0.5) dx += (s < 0.25 ? 1 : -1); else dz += (s < 0.75 ? 1 : -1); K.B(x + dx, y0 + y, z + dz, wood); } }
    const top = y0 + n - 1; for (const [a, b, l] of [[1, 0, 2 + (s * 3 | 0) % 2], [-1, 1, 2], [0, -1, 1 + (s * 7 | 0) % 2]]) for (let k = 1; k <= l; k++) K.B(x + dx + a * k, top + (k > 1 ? 1 : 0), z + dz + b * k, wood); }
  function skullPike(K, x, z, y0, post) { const p = post || BS(); K.B(x, y0, z, p); K.B(x, y0 + 1, z, p); K.B(x, y0 + 2, z, T.WOOL || 32); }   // a skull on a solid stone post
  /* the ruined silhouette shared by the black and the skeleton castle: curtain wall with merlons, four crenellated
     corner towers, two gate towers, a tall central keep with corner turrets */
  function ruin(K, P) { const {B} = K;
    const decay = (x, y, z) => P.ruin && y > 4 && h3(K.cx + x * 3, y, K.cz + z * 5) < P.ruin * (y / 12);
    // courtyard paving
    for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) B(x, 0, z, P.floor(x, 0, z));
    // curtain wall, 2 thick, merlons on the outer ring
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const d = Math.max(Math.abs(x), Math.abs(z)); if (d < 10) continue;
      for (let y = 0; y <= 7; y++) B(x, y, z, decay(x, y, z) ? 0 : P.wall(x, y, z));
      if (d === 11 && ((x + z) & 1) === 0 && !decay(x, 8, z)) B(x, 8, z, P.wall(x, 8, z)); }
    // gate (local +z): arch + portcullis half up
    for (let x = -1; x <= 1; x++) { for (let y = 1; y <= 4; y++) for (const z of [10, 11]) B(x, y, z, 0); B(x, 4, 11, T.RAILING || 163); B(x, 0, 10, P.floor(x, 0, 10)); B(x, 0, 11, P.floor(x, 0, 11)); }
    // corner towers 5x5 to y 13, crenellated, slit windows; two gate towers 3x3 to y 11
    const tower = (tx, tz, r, top) => { for (let x = tx - r; x <= tx + r; x++) for (let z = tz - r; z <= tz + r; z++) { const edge = Math.abs(x - tx) === r || Math.abs(z - tz) === r;
        for (let y = 0; y <= top; y++) { if (!edge) { B(x, y, z, y === 0 || y % 6 === 0 ? P.floor(x, y, z) : 0); continue; } const win = (y === 5 || y === 10) && (x === tx || z === tz); B(x, y, z, win ? P.win(x, y, z) : decay(x, y, z) ? 0 : P.wall(x, y, z)); }
        if (edge && ((x + z) & 1) === 0 && !decay(x, top + 1, z)) B(x, top + 1, z, P.wall(x, top + 1, z)); } };
    for (const [tx, tz] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) tower(tx, tz, 2, 13);
    for (const tx of [-3, 3]) tower(tx, 11, 1, 10);
    for (let x = -1; x <= 1; x++) for (let y = 1; y <= 4; y++) for (const z of [10, 11, 12]) B(x, y, z, 0);   // keep the gate passage open
    for (let x = -1; x <= 1; x++) B(x, 4, 12, T.RAILING || 163);
    // the central keep 9x9 to y 20, parapet, 4 corner turrets to y 24, floors every 7 with a ladder
    const KT = 20;
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const edge = Math.abs(x) === 4 || Math.abs(z) === 4;
      for (let y = 0; y <= KT; y++) { if (!edge) { B(x, y, z, y % 7 === 0 ? P.floor(x, y, z) : 0); continue; }
        const win = (y % 7 === 4 || y % 7 === 5) && (x === 0 || z === 0); B(x, y, z, win ? P.win(x, y, z) : (P.ruin && y > 14 && decay(x, y, z)) ? 0 : P.wall(x, y, z)); }
      if (edge && ((x + z) & 1) === 0) B(x, KT + 1, z, P.wall(x, KT + 1, z)); }
    for (let y = 1; y <= KT; y++) { B(-3, y, -3, T.ROPE || 412); }   // ladder up through the floors
    for (let y = 1; y <= 2; y++) B(0, y, 4, 0);                       // keep door
    for (const [tx, tz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) for (let x = tx - 1; x <= tx + 1; x++) for (let z = tz - 1; z <= tz + 1; z++) { for (let y = KT - 2; y <= KT + 3; y++) B(x, y, z, (x === tx && z === tz && y > KT) ? 0 : P.wall(x, y, z)); if (((x + z) & 1) === 0) B(x, KT + 4, z, P.wall(x, KT + 4, z)); }
    // stone path out of the gate
    for (let z = 12; z <= 21; z++) for (let x = -1; x <= 1; x++) B(x, -1, z, P.path(x, z));
  }

  /* ---------- 4) the three designs ---------- */
   const DB = () => T.DSBRICK || 228, DC = () => T.DSCOBBLE || 249, OB = () => T.OBSIDIAN || 189, MG = () => T.MAGMA || 208, LV = () => T.LAVA || 52;
  // BLACK: dark blackstone castle, tall keep with a spire, crenellated side towers, glowing lava running down the walls, skulls
  function designBlack(K, H0) { const {B} = K;
    const wall = (x, y, z) => { const v = h3(K.cx + x, y, K.cz + z); return v < 0.55 ? BS() : v < 0.8 ? DB() : v < 0.93 ? DC() : OB(); };
    ruin(K, {wall, floor: (x, y, z) => h3(x, y, z) < 0.6 ? (T.DSTILE || 229) : DC(), win: () => MG(), path: (x, z) => ((z & 3) === 0 ? OB() : DB()), ruin: 0});
    // spire on the keep
    const top = Math.min(30, H0);
    for (let y = 21, r = 3; y <= top && r >= 0; y++, r = Math.max(0, Math.round(3 - (y - 21) * 3 / Math.max(1, top - 22)))) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) B(x, y, z, y === top ? OB() : BS());
    // lava running down the keep and tower faces
    for (const [x, z] of [[-2, 5], [2, 5], [5, -2], [-5, 2], [5, 2], [-5, -2]]) for (let y = 1; y <= 18; y++) { const wx = Math.sign(x) * Math.min(4, Math.abs(x)), wz = Math.sign(z) * Math.min(4, Math.abs(z)); B(Math.abs(x) === 5 ? wx : x, y, Math.abs(z) === 5 ? wz : z, LV()); }
    for (const [x, z] of [[-11, 13], [11, 13], [-13, -11], [13, -11]]) for (let y = 1; y <= 11; y++) B(x === 13 || x === -13 ? Math.sign(x) * 13 : x, y, z === 13 ? 13 : z, y === 11 ? MG() : LV());
    // skulls on pikes either side of the path, dead trees in the bailey
    for (const z of [14, 17, 20]) for (const x of [-3, 3]) skullPike(K, x, z, 0, BS());
    for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) if (Math.max(Math.abs(x), Math.abs(z)) === 11 && ((x * 7 + z * 3) & 7) === 0 && K.G(x, 8, z)) K.B(x, 9, z, T.WOOL || 32);   // skulls on the battlements
    for (const [x, z] of [[-7, 6], [7, -7], [-7, -7]]) deadTree(K, x, z, 1, 5, T.ROTLOG || 138);
    // the unfinished portal (two obsidian missing) and its chest, as before
    for (let x = 5; x <= 8; x++) for (let y = 1; y <= 5; y++) { const edge = x === 5 || x === 8 || y === 1 || y === 5; if (!edge) continue; const miss = (x === 8 && y === 5) || (x === 5 && y === 3); B(x, y, 6, miss ? 0 : OB()); }
    return {top};
  }
  // SKELETON (mossy): the same ruined silhouette in grey stone with moss and vines, cobwebs, ladders, dead trees; no lava
  function designMossy(K) { const {B} = K; U.ran.mossy = (U.ran.mossy || 0) + 1;
    const wall = (x, y, z) => { const v = h3(K.cx + x, y, K.cz + z); return v < 0.42 ? (T.MOSSYBRICK || 29) : v < 0.78 ? (T.STONEBRICK || 28) : v < 0.93 ? (T.COBBLE || 12) : (T.HMOSS || T.MOSSYBRICK || 29); };
    ruin(K, {wall, floor: (x, y, z) => { const v = h3(K.cx + x, y + 9, K.cz + z); return v < 0.35 ? (T.COBBLE || 12) : v < 0.7 ? (T.MOSSYBRICK || 29) : (T.GRAVEL || 202); }, win: () => 0, path: (x, z) => h3(x, 5, z) < 0.5 ? (T.COBBLE || 12) : (T.GRAVEL || 202), ruin: 0.22});
    // vines (hanging moss) down the outer walls, cobwebs in corners, rope ladders up the walls
    for (let x = -12; x <= 12; x++) for (const z of [-12, 12]) for (const zz of [z]) { if (Math.abs(x) < 2 && zz > 0) continue; if (h3(K.cx + x, 3, K.cz + zz) < 0.3) { const n = 2 + (h3(x, 4, zz) * 4 | 0); for (let y = 7; y > 7 - n; y--) B(x, y, zz, T.HMOSS || 402); } }
    for (let z = -12; z <= 12; z++) for (const x of [-12, 12]) { if (h3(K.cx + x, 3, K.cz + z) < 0.3) { const n = 2 + (h3(x, 4, z) * 4 | 0); for (let y = 7; y > 7 - n; y--) B(x, y, z, T.HMOSS || 402); } }
    for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9], [-3, -3], [3, 3]]) B(x, 6, z, T.COBWEB || 90);
    for (const [x, z] of [[-6, -10], [6, -10]]) for (let y = 1; y <= 7; y++) B(x, y, z + 1, T.ROPE || 412);   // ladders to the wall-walk
    for (const [x, z] of [[-7, 6], [7, -6], [7, 6], [-6, -7]]) deadTree(K, x, z, 1, 4 + (h3(x, 1, z) * 3 | 0), T.ROTLOG || 138);
    for (const z of [15, 19]) for (const x of [-3, 3]) skullPike(K, x, z, 0, T.COBBLE || 12);
    // in snow: snow caps on the battlements and tower tops, snow on the ground round it
    const SN = T.PACKSNOW || 255;
    for (let x = -21; x <= 21; x++) for (let z = -21; z <= 21; z++) { if (Math.hypot(x, z) > 21.5) continue; let topY = -99;
      for (let y = 30; y >= 0; y--) { const b = K.G(x, y, z); if (b && b !== (T.ROPE || 412) && b !== (T.COBWEB || 90) && b !== (T.ROTLOG || 138)) { topY = y; break; } }
      if (topY > 4 && K.G(x, topY + 1, z) === 0) K.B(x, topY + 1, z, SN);
      else if (topY === -99 && Math.max(Math.abs(x), Math.abs(z)) > 12 && K.G(x, -1, z) && h3(K.cx + x, 31, K.cz + z) < 0.7) K.B(x, -1, z, SN); }
    return {};
  }
  // CLAN: grey stone Scottish castle, conical slate turrets, crenellated curtain wall, red tartan banners, portcullis,
  // stone path, heather all round, pines and a wee loch beside it
  function designClan(K) { U.ran.clan = (U.ran.clan || 0) + 1; const {B} = K, SL = T.SLATE || 152, GP = T.GPANE || 227;
    const st = (x, y, z) => { const v = h3(K.cx + x, y, K.cz + z); return v < 0.08 ? (T.MOSSYBRICK || 29) : v < 0.2 ? (T.COBBLE || 12) : (T.STONEBRICK || 28); };
    const round = (tx, tz, R, y1, roofN) => { K.tower(tx, tz, R, 0, y1, st, 0); K.disc(tx, tz, R - 1, 0, T.PLANKS || 10); K.disc(tx, tz, R - 1, Math.round(y1 / 2), T.PLANKS || 10);
      for (const [a, b] of [[R | 0, 0], [-(R | 0), 0], [0, R | 0], [0, -(R | 0)]]) B(tx + a, y1 - 3, tz + b, GP);
      K.cone(tx, tz, R + 0.6, y1 + 1, roofN, SL); };
    // curtain wall 2 thick with wall-walk and merlons
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const d = Math.max(Math.abs(x), Math.abs(z)); if (d < 11) continue;
      for (let y = 0; y <= 6; y++) B(x, y, z, st(x, y, z)); if (d === 12 && ((x + z) & 1) === 0) B(x, 7, z, st(x, 7, z)); }
    // round corner turrets with conical slate roofs
    for (const [tx, tz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) round(tx, tz, 3.2, 10, 6);
    // gatehouse: two round towers, the arch and a half-raised portcullis
    for (const tx of [-4, 4]) round(tx, 12, 2.4, 9, 5);
    for (let x = -1; x <= 1; x++) { for (let y = 0; y <= 4; y++) for (let z = 9; z <= 15; z++) B(x, y, z, 0); B(x, 4, 12, T.RAILING || 163); B(x, 5, 12, st(x, 5, 12)); }
    for (let x = -2; x <= 2; x++) B(x, 5, 11, st(x, 5, 11));
    // tower house keep: 13 x 8, parapet, corner bartizans with cones, slate roof with stepped gables
    for (let x = -6; x <= 6; x++) for (let z = -9; z <= -2; z++) { const edge = Math.abs(x) === 6 || z === -9 || z === -2;
      for (let y = 0; y <= 14; y++) { if (!edge) { B(x, y, z, y === 0 || y === 5 || y === 10 ? (T.PLANKS || 10) : 0); continue; } const win = (y === 3 || y === 7 || y === 12) && (x % 3 === 0) && !(Math.abs(x) === 6); B(x, y, z, win ? GP : st(x, y, z)); }
      if (edge && ((x + z) & 1) === 0) B(x, 15, z, st(x, 15, z)); }
    for (let L = 0; L <= 3; L++) for (let x = -5; x <= 5; x++) for (let z = -8 + L; z <= -3 - L; z++) B(x, 15 + L, z, (z === -8 + L || z === -3 - L) ? SL : (Math.abs(x) === 5 ? st(x, 15 + L, z) : 0));
    for (const [tx, tz] of [[-6, -9], [6, -9], [-6, -2], [6, -2]]) { K.tower(tx, tz, 1.6, 11, 15, st, 0); K.cone(tx, tz, 2.1, 16, 4, SL); }
    for (let y = 1; y <= 2; y++) B(0, y, -2, 0); K.door(0, 1, -2, 2);
    for (let y = 1; y <= 14; y++) if (y !== 5 && y !== 10) B(-5, y, -8, T.ROPE || 412); else B(-5, y, -8, T.ROPE || 412);
    // red tartan banners on the gate front and the keep
    for (const x of [-7, 7]) for (let y = 2; y <= 5; y++) B(x, y, 13, T.TAPESTRY || 222);
    for (const x of [-3, 3]) for (let y = 7; y <= 10; y++) B(x, y, -1, T.TAPESTRY || 222);
    // stone path gate -> keep and out past the gate
    for (let z = -1; z <= 21; z++) for (let x = -1; x <= 1; x++) B(x, z <= 12 ? 0 : -1, z, h3(x, 3, z) < 0.25 ? (T.GRAVEL || 202) : (T.COBBLE || 12));
    for (const [x, z] of [[-2, 0], [2, 0], [-2, 9], [2, 9]]) K.lamp(x, 1, z, -1, {});
    try { K.chest(-4, 1, -7, 2, [[IT.IRONINGOT, 6], [IT.BREAD, 6], [IT.DIAMOND, 3]]); } catch (_) {}
    try { K.bed(3, 6, -6, 1); K.bed(-2, 6, -6, 1); } catch (_) {}
    // the wee loch, the pines and the heather (sides chosen so they never sit where the gold portal goes, world +z)
    const wz = (x, z) => K.wp(x, 0, z)[2] - K.cz;
    const sides = [[17, -2], [-17, -2], [0, -17]].sort((a, b) => wz(a[0], a[1]) - wz(b[0], b[1]));
    const [lx, lz] = sides[0], [px, pz] = sides[1];
    const ax = lx === 0 ? 7 : 3.5, az = lx === 0 ? 3.5 : 7;
    for (let x = -21; x <= 21; x++) for (let z = -21; z <= 21; z++) { const q = ((x - lx) / ax) ** 2 + ((z - lz) / az) ** 2; if (Math.hypot(x, z) > 21.5) continue;
      if (q <= 1) { B(x, -1, z, T.WATER || 5); B(x, -2, z, T.WATER || 5); B(x, -3, z, q > 0.6 ? (T.SAND || 6) : (T.DIRT || 2)); }
      else if (q <= 1.35) B(x, -1, z, h3(x, 2, z) < 0.5 ? (T.GRAVEL || 202) : (T.SAND || 6)); }
    for (let i = 0; i < 5; i++) { const x = px + Math.round((h3(i, 1, 2) - 0.5) * 8), z = pz + Math.round((h3(i, 3, 4) - 0.5) * 8); if (Math.hypot(x, z) > 19 || Math.max(Math.abs(x), Math.abs(z)) < 15) continue; if (wz(x, z) > 13 && Math.abs(K.wp(x, 0, z)[0] - K.cx) < 7) continue;
      const n = 7 + (h3(i, 5, 6) * 3 | 0); for (let y = 0; y < n; y++) B(x, y, z, T.PINELOG || 135);
      for (let y = 3; y <= n + 1; y++) { const r = Math.max(0, Math.round((n + 1 - y) * 0.45)); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if ((a || b || y > n - 1) && Math.abs(a) + Math.abs(b) <= r + 0.5 && K.G(x + a, y, z + b) === 0) B(x + a, y, z + b, T.PINELEAVES || 146); } }
    for (let x = -21; x <= 21; x++) for (let z = -21; z <= 21; z++) { const d = Math.hypot(x, z); if (d > 21.5 || Math.max(Math.abs(x), Math.abs(z)) <= 13) continue; if (Math.abs(x) <= 1 && z > 12) continue;
      if (K.G(x, -1, z) === (T.GRASS || 1) && h3(K.cx + x, 9, K.cz + z) < 0.55) B(x, -1, z, T.HEATHER || 4); }
    return {};
  }
  U.designs = {black: designBlack, mossy: designMossy, clan: designClan};

  /* ---------- 5) clan + skeleton castles: bypass the old C151 builders on GB6 worlds (old builders kept) ---------- */
  try { const C = WIN.__c151; if (C && C.B) { const h0 = C.B.human, m0 = C.B.mossy;
      // C53 marks each castle plot in placedSet (so later terrain passes leave it alone) and the kit will not write over
      // placedSet cells, so on 2x worlds the new builds never landed. Clear + build with a clean set, then put the old set back.
      // Paste the plot into the land: the castle floor is the median height of the land round it; inside r 20 the
      // ground is that floor, from r 20 to 36 it eases back to the real land (no pit, no trench ring, no moat of
      // sea), then the castle is built on that floor. Only terrain and old-castle blocks are touched (the gold portal stays).
      const RB = 36, RF = 20;
      const soft = new Set([0, T.WATER, T.STONE, T.DIRT, T.GRASS, T.HEATHER, T.SAND, T.PODZOL, T.PACKSNOW, T.GRAVEL, T.COBBLE, T.STONEBRICK, T.MOSSYBRICK,
        T.PLANKS, T.GLASS, T.FENCE, T.DOOR, T.DOORTOP, T.TORCH, T.BED, T.TALLGRASS, T.SNOW, T.COALORE, T.IRONORE, T.COPPERORE, T.SILVERORE, 167].filter(v => v !== undefined));
      const isSoft = b => soft.has(b) || !!(LEAFY && LEAFY[b]) || !!(LOGGY && LOGGY[b]) || !!(PLANT && PLANT[b]);
      const natTop = (x, z) => { for (let y = H - 3; y > 1; y--) { const b = world[idx(x, y, z)]; if (b && b !== T.WATER && !(LEAFY && LEAFY[b]) && !(LOGGY && LOGGY[b]) && !(PLANT && PLANT[b])) return y; } return SEA; };
      // the lit gold portal (EG1269) by the clan castle: its columns are left alone and its blocks put back after the build
      const keepPortal = (cx, cz) => { const P = T.EGYPTPORTAL || 773, G = T.GOLDBLOCK || 75, blocks = [], cols = new Set();
        for (let x = cx - 40; x <= cx + 40; x++) for (let z = cz - 40; z <= cz + 40; z++) { if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) continue;
          for (let y = 2; y < H - 2; y++) { const i = idx(x, y, z), b = world[i]; if (b === P || b === G) { blocks.push([i, b]); for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) cols.add((x + a) * 4096 + z + q); } } }
        return blocks.some(e => e[1] === P) ? {blocks, cols} : {blocks: [], cols: new Set()}; };
      function seat(K, keep) { const cx = K.cx, cz = K.cz, NA = 48, ring = [];
        for (let a = 0; a < NA; a++) { const an = a / NA * 6.2832; ring.push(Math.max(SEA, natTop(Math.round(cx + Math.cos(an) * (RB + 2)), Math.round(cz + Math.sin(an) * (RB + 2))))); }
        const srt = ring.slice().sort((p, q) => p - q); const gy = Math.max(SEA + 2, srt[NA >> 1]); const snowy = K.kind === 'mossy';
        for (let dx = -RB; dx <= RB; dx++) for (let dz = -RB; dz <= RB; dz++) { const r = Math.hypot(dx, dz); if (r > RB) continue; const x = cx + dx, z = cz + dz; if (x < 2 || z < 2 || x >= W - 2 || z >= D - 2) continue; if (keep && keep.cols.has(x * 4096 + z)) continue;
          let an = Math.atan2(dz, dx); if (an < 0) an += 6.2832; const f = an / 6.2832 * NA, i0 = Math.floor(f) % NA, i1 = (i0 + 1) % NA, w = f - Math.floor(f);
          const rim = Math.max(SEA + 1, ring[i0] * (1 - w) + ring[i1] * w), t = r <= RF ? 0 : ss((r - RF) / (RB - RF));
          const h = Math.round(gy + (rim - gy) * t + (r > RF ? (h3(x, 6, z) - 0.5) * 0.8 : 0));
          for (let y = 2; y < H - 2; y++) { const i = idx(x, y, z), b = world[i]; if (!isSoft(b)) { if (y > h) break; continue; }
            if (y < h - 3) { if (!b || b === T.WATER) world[i] = T.STONE; }
            else if (y < h) { if (!b || b === T.WATER || y >= h - 1 || r <= RF) world[i] = T.DIRT; }
            else if (y === h) world[i] = (snowy && h3(x >> 2, 9, z >> 2) * 0.65 + h3(x, 9, z) * 0.35 < 0.78) ? (T.PACKSNOW || 255) : T.GRASS;
            else if (y <= h + 48) world[i] = 0; }
          try { if (typeof g9cols !== 'undefined' && g9cols) { const t = natTop(x, z), ci = (x * D + z) * 2, bt = world[idx(x, t, z)]; g9cols[ci] = t + 1; g9cols[ci + 1] = t + 1 <= SEA ? 5 : bt === T.SAND ? 4 : bt === T.STONE ? 3 : 0; } } catch (_) {} }
        try { if (typeof markDirty === 'function') for (let x = cx - RB; x <= cx + RB; x += 8) for (let z = cz - RB; z <= cz + RB; z += 8) markDirty(x, z); } catch (_) {}
        return gy; }
      const fresh = (K, fn) => { const ps = (typeof placedSet !== 'undefined') ? placedSet : null; if (ps) placedSet = new Set();
        try { const kp = keepPortal(K.cx, K.cz); const gy = seat(K, kp); U.seat = U.seat || {}; U.seat[K.kind] = {cx: K.cx, cz: K.cz, gy, was: K.gy};
          const K2 = C.ctx ? C.ctx([K.kind, K.cx, K.cz], K.ci, gy + 1, K.rot) : K; const r = fn(K2); for (const [i, b] of kp.blocks) world[i] = b; if (kp.blocks.length) U.portalKept = kp.blocks.length; if (K.kind === 'human') try { fixPortal(null); } catch (e) { ERR('portal2', e); } K.lights = K2.lights; K.chestsN = K2.chestsN; return r; }
        finally { if (ps) { for (const i of placedSet) ps.add(i); placedSet = ps; } } };
      // C151 work clears the plot (r 23) before any builder runs, which cut the gold portal in half: keep it across the whole work call
      const w0 = C.work; if (w0) C.work = function () { if (!on()) return w0.apply(this, arguments); let kp = null;
        try { const h = (typeof g9castles !== 'undefined' && g9castles || []).find(c => c[0] === 'human'); if (h) kp = keepPortal(h[1], h[2]); } catch (_) {}
        try { return w0.apply(this, arguments); } finally { try { fixPortal(kp); } catch (e) { ERR('portal', e); } } };
      function fixPortal(kp) { if (kp) for (const [i, b] of kp.blocks) world[i] = b;
        const E = WIN.__egypt1269, P = T.EGYPTPORTAL || 773, h = (typeof g9castles !== 'undefined' && g9castles || []).find(c => c[0] === 'human'); if (!E || !E.returnAt || !h) return;
        const [rx, ry, rz] = E.returnAt, X = Math.floor(rx), Y = Math.round(ry) - 1, Z = Math.floor(rz); if (Math.hypot(X - h[1], Z - h[2]) > 40) return;
        let n = 0; for (let x = X - 1; x <= X + 2; x++) for (let y = Y; y <= Y + 4; y++) if (world[idx(x, y, Z)] === P) n++;
        if (n < 6) { for (let x = X - 1; x <= X + 2; x++) for (let z = Z - 1; z <= Z + 1; z++) for (let y = Y + 1; y <= Y + 5; y++) world[idx(x, y, z)] = 0; E.placeReturn(X, Y, Z, 0); U.portalFixed = (U.portalFixed || 0) + 1; }
        try { if (typeof markDirty === 'function') { markDirty(X, Z); markDirty(X + 1, Z); } } catch (_) {} }
      U.fixPortal = fixPortal;
      C.B.human = function (K) { if (on()) { try { return fresh(K, (U.designs && U.designs.clan) || designClan); }   /* GLX-SKCASTLE can swap in the rebuilt clan design */ catch (e) { ERR('clan', e); } } return h0 ? h0.apply(this, arguments) : {}; };
      C.B.mossy = function (K) { if (on()) { try { return fresh(K, designMossy); } catch (e) { ERR('mossy', e); } } return m0 ? m0.apply(this, arguments) : {}; };
      U.hooks++;
    } } catch (e) { ERR('c151', e); }

  /* ---------- 6) castles out on the UK land past the Highlands grid (black, Ireland clan, East Anglia keep) ----------
     Built like the GLX-LHSE lighthouse: the mound and the castle are worked out on the fly from the land under them; only
     the blocks you change are stored. Each site: a mound (a steep black volcano mound for the black castle, a low grassy
     plinth for the clan keeps) that eases into the land round it, and the castle on top. */
  const RMAX = 56, N = 2 * RMAX + 1;
  const SPEC = {black: {RM: 56, CR: 21, MH: [8, 14], design: 'black', lavaN: 5}, clanIre: {RM: 40, CR: 22, MH: [2, 4], design: 'clan'}, clanEA: {RM: 40, CR: 22, MH: [2, 4], design: 'clan'}};
  function mapK(S, X, Z, gy) { const key = (x, y, z) => ((x - X + RMAX) * N + (z - Z + RMAX)) * 256 + y, M = S.M;
    const inb = (x, y, z) => Math.abs(x - X) <= RMAX && Math.abs(z - Z) <= RMAX && y > 0 && y < H - 1;
    const K = {cx: X, cz: Z, gy, rot: 0, ci: -1, kind: S.k, lights: 0, chestsN: 0, end: [0, 30]};
    K.wp = (dx, y, dz) => [X + dx, gy + y, Z + dz];
    K.h = (dx, y, dz) => h3(X + dx * 3, gy + y, Z + dz * 7);
    K.B = (dx, y, dz, v) => { const x = X + dx, Y = gy + y, z = Z + dz; if (inb(x, Y, z)) M.set(key(x, Y, z), v | 0); };
    K.G = (dx, y, dz) => { const x = X + dx, Y = gy + y, z = Z + dz, v = M.get(key(x, Y, z)); if (v !== undefined) return v; const q = ground(S, x, Y, z); return q === undefined ? 0 : q; };
    K.box = (x0, y0, z0, x1, y1, z1, v) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) K.B(x, y, z, typeof v === 'function' ? v(x, y, z) : v); };
    K.disc = (tx, tz, R, y, b) => { for (let a = -Math.ceil(R); a <= Math.ceil(R); a++) for (let q = -Math.ceil(R); q <= Math.ceil(R); q++) if (a * a + q * q <= R * R) K.B(tx + a, y, tz + q, typeof b === 'function' ? b(tx + a, y, tz + q) : b); };
    K.cone = (tx, tz, R, y0, n, b) => { for (let L = 0; L < n; L++) { const rr = R - L * (R - 0.4) / (n - 1); K.disc(tx, tz, Math.max(0.5, rr), y0 + L, b); } return y0 + n; };
    K.tower = (tx, tz, R, y0, y1, wall, inner) => { const r2 = R * R, i2 = (R - 1.2) * (R - 1.2); for (let a = -Math.ceil(R); a <= Math.ceil(R); a++) for (let q = -Math.ceil(R); q <= Math.ceil(R); q++) { const d2 = a * a + q * q; if (d2 > r2) continue;
        for (let y = y0; y <= y1; y++) K.B(tx + a, y, tz + q, d2 > i2 ? (typeof wall === 'function' ? wall(tx + a, y, tz + q) : wall) : (inner === undefined ? 0 : inner)); } };
    K.meta = (dx, y, dz, m) => { try { const [x, Y, z] = K.wp(dx, y, dz); entMeta.set(keyOf(x, Y, z), m); } catch (_) {} };
    K.lamp = (dx, y, dz) => K.B(dx, y, dz, T.LAMP || T.GLOWROCK || 209);
    K.prop = () => null; K.door = () => {}; K.bed = () => {}; K.stair = (dx, y, dz) => K.B(dx, y, dz, T.STONEBRICK || 28);
    K.chest = (dx, y, dz, f, loot) => { const [x, Y, z] = K.wp(dx, y, dz); K.B(dx, y, dz, T.CHEST); try { const k = keyOf(x, Y, z); if (!chests.has(k)) { const slots = new Array(27).fill(null); loot.forEach(([id, n], j) => { if (id) slots[[4, 10, 13, 16][j]] = [id, n]; }); chests.set(k, {slots, castle: S.k}); } } catch (_) {} return [x, Y, z]; };
    return K; }
  function build(k, f0) { const t0 = performance.now(), sp = Object.assign({}, SPEC[k], (U.specFor && U.specFor(k)) || {}), q = U.xz(k);   /* GLX-SKCASTLE grand: a design can ask for a wider mound */ if (!q) return null; let X = q[0], Z = q[1]; const RM = sp.RM, CR = sp.CR;
    const gcol = (x, z) => { let y0 = SEA + 50; try { if (f0.top) { const t = f0.top(x, z); if (t > -50 && t < 60) y0 = SEA + t + 2; } } catch (_) {} for (let y = Math.min(H - 2, y0); y > SEA - 12; y--) { const b = f0(x, y, z); if (b && b !== T.WATER) return y; } return SEA - 12; };
    // on the sea or a beach? move to the nearest dry ground with room for the castle
    const roomy = (x, z) => { for (const [a, b] of [[0, 0], [CR, 0], [-CR, 0], [0, CR], [0, -CR], [CR * 0.7, CR * 0.7], [-CR * 0.7, -CR * 0.7]]) if (gcol(Math.round(x + a), Math.round(z + b)) <= SEA + 1) return false; return true; };
    if (!roomy(X, Z)) { let f = null; for (let r = 6; r <= 240 && !f; r += 6) for (let a = 0; a < 6.283 && !f; a += 6 / r) { const x = Math.round(X + Math.cos(a) * r), z = Math.round(Z + Math.sin(a) * r); if (roomy(x, z)) f = [x, z]; } if (f) { X = f[0]; Z = f[1]; } }
    const g0 = new Int16Array(N * N), top = new Int16Array(N * N);
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const dx = a - RMAX, dz = b - RMAX; g0[a * N + b] = Math.hypot(dx, dz) <= RM + 1 ? gcol(X + dx, Z + dz) : SEA; }
    let sum = 0, n = 0; for (let a = -CR; a <= CR; a += 3) for (let b = -CR; b <= CR; b += 3) { if (a * a + b * b > CR * CR) continue; sum += Math.max(SEA, g0[(a + RMAX) * N + b + RMAX]); n++; }
    const base = Math.round(sum / Math.max(1, n)), headroom = sp.design === 'black' ? 31 : 24, MH = cl(H - 2 - headroom - base - 1, sp.MH[0], sp.MH[1]), BY = base + MH, gy = BY + 1;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const dx = a - RMAX, dz = b - RMAX, i = a * N + b, th = Math.atan2(dz, dx);
      const r = Math.hypot(dx, dz) * (1 + 0.1 * Math.sin(3 * th + 1.3) + 0.05 * Math.sin(7 * th + 0.4)), g = Math.max(g0[i], SEA - 1);
      let t; if (r <= CR) t = BY; else if (r >= RM - 2) t = g0[i]; else { const u = (r - CR) / (RM - 2 - CR); t = Math.round(BY + (g - BY) * Math.pow(ss(u), sp.design === 'black' ? 0.7 : 1)); }
      top[i] = Math.max(g0[i], t); }
    const S = {k, X, Z, gy, BY, base, MH, RM, CR, g0, top, M: new Map(), lava: sp.lavaN ? [-1.57, -0.5, 0.45, 2.6, 3.55] : [], design: sp.design};
    const K = mapK(S, X, Z, gy);
    OS[k] = S;   // ground() is ready for the design's K.G
    const res = (sp.design === 'black' ? designBlack(K, H - 2 - gy) : ((U.designs && U.designs.clan) || designClan)(K)) || {};   /* GLX-SKCASTLE: map clan castles go through the design table too */
    const TK = {B: (dx, y, dz, v) => { const x = X + dx, z = Z + dz; if (Math.abs(dx) <= RMAX && Math.abs(dz) <= RMAX && y > 0 && y < H - 1) S.M.set(((x - X + RMAX) * N + (z - Z + RMAX)) * 256 + y, v | 0); }, h: (dx, y, dz) => h3(X + dx, y, Z + dz)};
    const surf = (dx, dz) => top[(dx + RMAX) * N + dz + RMAX];
    if (sp.design === 'black') {   // dead twisted trees and skulls on posts, rooted on the mound
      for (let i = 0; i < 14; i++) { const a = h3(i, 11, 5) * 6.283, r = CR + 4 + h3(i, 12, 6) * (RM - CR - 14); const dx = Math.round(Math.cos(a) * r), dz = Math.round(Math.sin(a) * r);
        if (Math.abs(dx) <= 3 && dz > 0) continue; if (S.lava.some(l => Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l))) * r < 4)) continue;
        deadTree(TK, dx, dz, surf(dx, dz) + 1, 4 + (h3(i, 3, 3) * 4 | 0), T.ROTLOG || 138); }
      for (let i = 0; i < 10; i++) { const a = h3(i, 21, 5) * 6.283, r = CR + 2 + h3(i, 22, 6) * 16; const dx = Math.round(Math.cos(a) * r), dz = Math.round(Math.sin(a) * r); if (Math.abs(dx) <= 2 && dz > 0) continue; if (S.lava.some(l => Math.abs(Math.atan2(Math.sin(a - l), Math.cos(a - l))) * r < 3)) continue; skullPike(TK, dx, dz, surf(dx, dz) + 1, BS()); } }
    S.top8 = gy + (res.top || 26) + 2; S.ms = Math.round(performance.now() - t0); S.key = kOf();
    (U.built = U.built || {})[k] = {X, Z, gy, BY, base, MH, blocks: S.M.size, ms: S.ms, moved: X !== q[0] || Z !== q[1] ? [q[0], q[1]] : null}; return S; }
  const kOf = () => { try { return (current && current.id) + ':' + W + ':' + (WIN.__c339 && __c339.LAT0); } catch (_) { return '?'; } };
  function inLava(S, dx, dz) { if (!S.lava.length) return 0; const r = Math.hypot(dx, dz);
    /* the red lava ring round the foot of the mound (v2 map), broken by the road */ if (!(Math.abs(dx) <= 2 && dz > 0)) { const q = Math.abs(r - (S.RM - 12) - 0.6 * Math.sin(Math.atan2(dz, dx) * 3)); if (q < 0.8) return 2; if (q < 1.7) return 1; } if (r < S.CR - 0.5 || r > S.RM - 5) return 0; const a = Math.atan2(dz, dx) + 0.18 * Math.sin(r / 5);
    for (const l of S.lava) { const d = Math.atan2(Math.sin(a - l), Math.cos(a - l)) * r; if (Math.abs(d) < 0.75) return 2; if (Math.abs(d) < 1.6) return 1; } return 0; }
  // the mound's own blocks (undefined = the land as it was)
  function ground(S, x, y, z) { const dx = x - S.X, dz = z - S.Z; if (dx < -S.RM || dx > S.RM || dz < -S.RM || dz > S.RM) return undefined;
    const i = (dx + RMAX) * N + dz + RMAX, t = S.top[i], g = S.g0[i]; if (t <= g) return undefined;
    if (y > t) return y <= SEA ? T.WATER : 0;
    if (y <= g) return undefined;
    const r = Math.hypot(dx, dz), v = h3(x, y, z);
    if (S.design === 'black') { const lv = inLava(S, dx, dz);
      if (y === t) { if (lv === 2) return T.LAVA || 52; if (lv === 1) return MG(); if (Math.abs(dx) <= 1 && dz > S.CR - 1) return v < 0.5 ? DB() : DC(); return v < 0.82 ? BS() : DC(); }
      if (lv === 2 && y === t - 1) return MG(); return v < 0.75 ? BS() : (T.BASALT || T.STONE || 3); }
    if (y === t) { if (Math.abs(dx) <= 1 && dz > S.CR - 1) return v < 0.3 ? (T.GRAVEL || 202) : (T.COBBLE || 12); return r > 13 && h3(x, 9, z) < 0.5 ? (T.HEATHER || 4) : (T.GRASS || 1); }
    return y > t - 3 ? (T.DIRT || 2) : (T.STONE || 3); }
  function blk(S, x, y, z) { const dx = x - S.X, dz = z - S.Z; if (dx < -S.RM || dx > S.RM || dz < -S.RM || dz > S.RM) return undefined;
    const m = S.M.get(((dx + RMAX) * N + (dz + RMAX)) * 256 + y); if (m !== undefined) return m; return ground(S, x, y, z); }
  let _mbX = NaN, _mbZ = NaN, _mbV = true, _mbA = null, _mbB = null, _mbC = null;
  /* false only when no off-grid site can cover this column */
  U.mayBlk = (x, z) => {
    const L = U.OFF;
    if (L.length !== 3 || L[0] !== 'black' || L[1] !== 'clanIre' || L[2] !== 'clanEA') return true;
    const A = OS.black, B = OS.clanIre, C = OS.clanEA;
    if (x === _mbX && z === _mbZ && A === _mbA && B === _mbB && C === _mbC) return _mbV;
    _mbX = x; _mbZ = z; _mbA = A; _mbB = B; _mbC = C;
    _mbV = (A !== undefined && A !== null && inS(A, x, z)) || (B != null && inS(B, x, z)) || (C != null && inS(C, x, z));
    return _mbV;
  };
  const inS = (S, x, z) => { const dx = x - S.X, dz = z - S.Z; return !(dx < -S.RM || dx > S.RM || dz < -S.RM || dz > S.RM); };
  U.blk = (x, y, z) => { if (!U.mayBlk(x, z)) return undefined; const L = U.OFF; for (let i = 0; i < L.length; i++) { const S = OS[L[i]]; if (S) { const q = blk(S, x, y, z); if (q !== undefined) return q; } } return undefined; };
  U.outside = (x, z) => { try { if (!on() || !offGrid(x, z)) return false; for (const k of U.OFF) { const S = OS[k]; if (S && Math.abs(x - S.X) <= S.RM + 4 && Math.abs(z - S.Z) <= S.RM + 4) return true; } return false; } catch (_) { return false; } };
  U.groundAt = (x, z) => { x = Math.floor(x); z = Math.floor(z); for (let y = H - 2; y > 1; y--) { let b = 0; try { b = getB(x, y, z); } catch (_) {} if (b && b !== T.WATER && b !== T.LAVA && !(typeof PLANT !== 'undefined' && PLANT[b] === 1) && !(LEAFY && LEAFY[b])) return y + 1; } return SEA + 1; };
  function buildAll(f0) { for (const k of U.OFF) { const q = U.xz(k); if (q && offGrid(q[0], q[1])) build(k, f0); else delete OS[k]; } }
  function hook() { if (!on() || WIN.__gb6pause) return; const e = WIN.__c320; if (!e || !e.flat || !e.fearth) return; try { if (WIN.__ukb && __ukb.fit) __ukb.fit(); } catch (_) {}
    const fresh = () => U.OFF.every(k => !OS[k] || OS[k].key === kOf()) && U.OFF.some(k => OS[k]);
    if (e.fearth.gb6) { if (!fresh() && U._f0) { buildAll(U._f0); dirty(); } return; }   // already in the chain (maybe under later wrappers)
    const f0 = e.fearth; U._f0 = f0; buildAll(f0);
    const f = function (x, y, z) { if (on()) { const q = U.blk(x, y, z); if (q !== undefined) return q; } return f0.apply(this, arguments); };
    for (const k in f0) f[k] = f0[k]; f.gb6 = 1;
    if (f0.top) { const t0 = f0.top; f.top = function (x, z) { const v = t0.apply(this, arguments); if (!on()) return v; for (const k of U.OFF) { const S = OS[k]; if (S && Math.abs(x - S.X) <= S.RM && Math.abs(z - S.Z) <= S.RM) return Math.max(v, S.top8 - SEA + 2); } return v; }; f.top.ukb = t0.ukb; }
    e.fearth = f; U.hooks++; dirty(); }
  function dirty() { const e = WIN.__c320; if (!e) return;
    try { const c = WIN.__c324; if (c && c.cache) c.cache.clear(); e.dirty = 1; if (c && c.dirty) for (const k of U.OFF) { const S = OS[k]; if (!S) continue; for (let a = -S.RM - 16; a <= S.RM + 16; a += 16) for (let b = -S.RM - 16; b <= S.RM + 16; b += 16) c.dirty.add(Math.floor((S.X + a) / 16) + ',' + Math.floor((S.Z + b) / 16)); } } catch (_) {} }
  U.rebuildDisc = function (f0) {
    try {
      if (!on() || !f0) return;
      U._f0 = f0;
      buildAll(f0);
      dirty();
      U.discBuilt = (U.discBuilt || 0) + 1;
    } catch (e) { ERR('disc', e); }
  };
  U.hook = hook;

  /* ---------- 7) held map: castle marks painted where each castle really stands (any world size) ----------
     The painted chart (GLX-MAP1317) is the base. Each second the castles' block positions go through the same
     world -> chart projection the red player arrow uses, and the marks are drawn on top: black castle + black skull,
     grey ruin + white skull for the skeleton castle, a clansman's head for each clan castle, each with its label. */
  const MK = {img: null, key: '', base: null, cv: null, pts: null};
  const ICON = {black: 0, mossy: 1, human: 2, clanIre: 2, clanEA: 2};
  function marks() { const M = WIN.__map1317; if (!M || !M.ready || !M.img || typeof M.worldToCanvas !== 'function') return;
    if (!MK.img) { MK.img = new Image(); MK.img.src = 'assets/ui/castle-marks.webp'; return; }
    if (!MK.img.complete || !MK.img.naturalWidth) return;
    if (M.img !== MK.cv) { MK.base = M.img; MK.key = ''; }
    const pts = []; let cs = []; try { cs = U.castles(); } catch (_) {}
    try { if (!cs.some(c => c[0] === 'black') && typeof g9castles !== 'undefined') { /* old worlds keep the black castle on the grid */ } } catch (_) {}
    for (const c of cs) { if (ICON[c[0]] === undefined) continue; const q = M.worldToCanvas(c[1] + 0.5, c[2] + 0.5); if (q) pts.push([c[0], q[0], q[1]]); }
    const w = M.tw || MK.base.width, h = M.th || MK.base.height;
    const key = w + 'x' + h + ':' + pts.map(p => p[0] + '@' + p[1].toFixed(1) + ',' + p[2].toFixed(1)).join('|');
    if (key === MK.key) return; MK.key = key; MK.pts = pts;
    const cv = MK.cv || (MK.cv = document.createElement('canvas')); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (_) {}
    g.drawImage(MK.base, 0, 0, w, h);
    const s = w / 746, R = 2, I = MK.img;   // sprite sheet: 3 icons 72x72, then 3 labels 92x30 (asset px, drawn 2x)
    for (const [k, x, y] of pts) { const i = ICON[k];
      g.drawImage(I, i * 72 * R, 0, 72 * R, 72 * R, x - 36 * s, y - 36 * s, 72 * s, 72 * s);
      const lx = (x > w * 0.62 || x < w * 0.33) ? x - (28 + 92) * s : x + 26 * s;
      g.drawImage(I, i * 92 * R, 72 * R, 92 * R, 30 * R, lx, y - 17 * s, 92 * s, 30 * s); }
    M.img = cv; M._texGen = (M._texGen || 0) + 1; try { if (M.paint) M.paint(); } catch (_) {} }
  /* GLX-MAPWARP */
  /* ---------- 8) held map projection: thin-plate spline from lat/lon to the painted chart (t1352) ----------
     The painted art is not a true projection (Ireland sits much further north, Wales further west), so the old linear
     lat/lon box put Ireland over Wales. 25 coastline control points picked on this art (qa/t1342/cp/fit_tps.py,
     LOO rms 24 px, the linear box was 99.5 px rms) drive a TPS used by the red arrow (GLX-MAP1317 worldToCanvas)
     and the castle marks alike. Output is in the 746x1024 art. */
  const MW = WIN.__mapWarp = {on: 1, W: 746, H: 1024, c54: Math.cos(54 * Math.PI / 180),
    src: [[-2.938926, 58.625], [-1.77805, 58.645], [-1.178509, 57.698], [-1.04038, 57.47], [-3.679536, 58.515], [-3.410918, 55.31], [-2.854873, 54.635], [-2.110149, 54.492], [-2.566858, 54.416], [-2.804323, 54.055], [-2.68324, 53.405], [-2.797858, 52.8], [-3.12114, 51.9], [-3.359781, 50.066], [-3.057659, 49.959], [0.805854, 51.14], [1.033326, 52.481], [-0.047023, 54.116], [-4.333741, 55.381], [-3.614879, 55.222], [-3.379765, 54.68], [-3.644269, 53.35], [-3.738314, 52.17], [-5.772051, 51.45], [-5.877853, 54.3]], wx: [-4.895001, -3.496392, 28.358885, -24.209559, 4.722402, -42.801088, -21.353022, 10.944783, -12.021868, 32.94393, -36.552784, 17.47867, -33.719658, -20.487947, 16.648939, 6.401927, -6.334486, 8.261818, -17.461078, 62.017537, -0.935858, 5.08392, 28.137373, 3.603665, -0.335108, 369.700435, 95.73464, 1.421176], wy: [-1.526445, 2.96206, 2.16681, -4.59965, 0.593383, -54.055684, -42.397128, -24.19638, 54.703554, 3.74253, -11.669042, 4.200423, 0.389188, 1.333942, 0.839634, 0.704321, -5.794227, 10.454403, -12.513021, 69.284257, 13.523549, -12.811021, 6.013982, -3.966686, 2.617248, 5122.146854, 5.873084, -83.545833]};
  MW.px = (lat, lon) => { const fx = lon * MW.c54, fy = lat, S = MW.src, n = S.length; let x = MW.wx[n] + MW.wx[n + 1] * fx + MW.wx[n + 2] * fy, y = MW.wy[n] + MW.wy[n + 1] * fx + MW.wy[n + 2] * fy;
    for (let i = 0; i < n; i++) { const dx = fx - S[i][0], dy = fy - S[i][1], d2 = dx * dx + dy * dy; if (d2 > 1e-18) { const u = 0.5 * d2 * Math.log(d2); x += u * MW.wx[i]; y += u * MW.wy[i]; } } return [x, y]; };
  U.marks = MK; U.markNow = () => { MK.key = ''; marks(); return MK.pts; };
  try { setInterval(() => { try { marks(); } catch (e) { ERR('marks', e); } }, 1000); } catch (_) {}
  /* clansmen at the clan keeps out on the land (the on-grid clan castle keeps its own spawner) */
  /* clan keeps out on the land: fill to the cap as soon as you arrive (the on-grid clan castle keeps its own spawner) */
  const CL_MAX = 6; let clT = 0;
  const isClan = a => a && (a.kind === 'clansman' || a.type === 'clansman');
  function clans(dt) { clT -= dt; if (clT > 0 || !on() || typeof P === 'undefined') return; clT = 1;
    for (const k of ['clanIre', 'clanEA']) { const S = OS[k]; if (!S) continue; const dP = Math.hypot(P.x - S.X, P.z - S.Z);
      if (dP > 80) continue;
      let here = mobs.filter(a => isClan(a) && a.home && a.home[0] === S.X && a.home[1] === S.Z && a.hp > 0).length;
      for (let tries = 0; here < CL_MAX && tries < 60; tries++) { const an = h3(here, tries, 7) * 6.2832, r = 4 + h3(tries, here, 9) * 16;
        const x = Math.round(S.X + Math.cos(an) * r), z = Math.round(S.Z + Math.sin(an) * r), y = U.groundAt(x, z);
        if (!(y > 0) || y > S.gy + 3 || Math.hypot(P.x - x, P.z - z) < 5) continue; let m = null;
        try { WIN.__egg = true; WIN.__eggSpot = [x + .5, y, z + .5, x, z]; m = spawnMob('clansman'); } catch (e) { ERR('clan', e); } finally { WIN.__egg = false; WIN.__eggSpot = null; }
        if (!m) { U.clanFail = (U.clanFail || 0) + 1; break; } try { m.g.position.set(x + .5, y, z + .5); } catch (_) {} m.home = [S.X, S.Z]; m.kind = 'clansman'; m.shaded = true; U.clansmen = (U.clansmen || 0) + 1; here++; } }
    garrison(); }
  /* the black castle (and skeleton castle) garrison is there on every visit: when you come within 90 blocks, dead slots
     under the cap come straight back and any slot that drifted off (or fell) is put back on the castle ground */
  const GIN = {};
  function garrison() { const C = WIN.__castle1268; if (!C || !C.ROSTER || typeof P === 'undefined') return;
    for (const k of ['black', 'mossy']) { const R = C.ROSTER[k]; if (!R || !R.c) continue; const cx = R.c.x, cz = R.c.z, inside = Math.hypot(P.x - cx, P.z - cz) < 90;
      if (inside && !GIN[k]) { const cm = C.cap ? C.cap(k) : R.slots.length; let alive = R.slots.filter(s => s.alive).length; let n = 0;
        R.slots.forEach((sl, i) => { if (!sl.alive && alive < cm) { sl.alive = 1; sl.respawnT = 0; alive++; n++; }
          if (sl.alive && !sl.live && (!isFinite(sl.y) || Math.hypot(sl.x - cx, sl.z - cz) > 30 || sl.y < U.groundAt(sl.x, sl.z) - 1)) {
            const an = h3(i, 3, k.length) * 6.2832, r = Math.sqrt(h3(i, 5, 11)) * 24; sl.x = cx + Math.cos(an) * r; sl.z = cz + Math.sin(an) * r; sl.y = U.groundAt(sl.x, sl.z); n++; } });
        U.topUp = U.topUp || {}; U.topUp[k] = {n, alive, cap: cm, at: Math.round(performance.now())}; }
      GIN[k] = inside; } }
  try { const um = updateMobs; updateMobs = function (dt) { const r = um.apply(this, arguments); try { clans(+dt || 0.016); } catch (e) { ERR('clans', e); } return r; }; } catch (e) { ERR('um', e); }
  setInterval(() => { try { if (typeof started === 'undefined' || !started) return; hook(); } catch (e) { ERR('tick', e); } }, 500);
  U.go = (k) => { const S = OS[k || 'black']; if (!S) return false; P.x = S.X + 0.5; P.z = S.Z + 30.5; P.y = U.groundAt(P.x, P.z) + 0.1; P.vy = 0; return true; };
})(typeof window !== 'undefined' ? window : this);
