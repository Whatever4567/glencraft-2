
/* ===================== GLX-CAVE1366 (t1366, v1.2.127): the pool rooms under spawn, from the player's video.
   A wide arched tunnel of pastel pearl tiles goes down from beside the spawn point, with brass globe lamps along both walls,
   a teal spout pouring water down the steps, and opens into a big tiled pool hall: turquoise water, ring fountains with
   curtains of falling water, foam jets, a wall waterfall, tiled pillars, arched alcoves, round pink porthole tunnels,
   potted palms and round ceiling lights. Built from new tile blocks (861-868) plus a few cheap decor meshes (one group,
   shown only near or inside the cave; water sheets are scrolling textures, no particles).
   New worlds: built once after the land is final. Saved worlds without it: built only if the whole space is untouched
   natural ground with nothing of yours in it; otherwise left alone. Flag: window.__noCave1366 = 1 turns it all off. */
(function cave1366(WIN) {
  const U = WIN.__cave1366 = {err: null, ver: 'cave1366-1', at: null, built: 0, ms: 0, why: '', cand: 0, decor: 0, olds: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  if (WIN.__noCave1366) { U.why = 'flag'; return; }
  try {
    /* ---------- 1) blocks: stable ids 861-868 ---------- */
    const S = 128;
    const rng = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    function reg(id, key, name, paint, opt) {
      opt = opt || {};
      const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); paint(g, rng(id * 7919));
      TEX[key] = c.toDataURL('image/png');
      NAMES[id] = name; FACES[id] = key; ICON_KEY[id] = key; HARD[id] = opt.hard || 1.5; try { MC_HARD[id] = HARD[id]; } catch (_) {}
      REQ[id] = 1; try { NEEDS_PICK.add(id); } catch (_) {} PLACEABLE.add(id); if (!ORDER.includes(id)) ORDER.push(id);
      if (typeof CREATIVE_ALL !== 'undefined' && !CREATIVE_ALL.includes(id)) CREATIVE_ALL.push(id);
      BLOCK_MATS[id] = mat(key);
      if (opt.light && WIN.__LSRC) WIN.__LSRC[id] = opt.light;
      try { delete ICONS[id]; } catch (_) {}
      return id; }
    const hsl = (h, s, l, a) => `hsla(${h},${s}%,${l}%,${a == null ? 1 : a})`;
    /* tiles: n x n squares, grout g, each square a soft diagonal sheen */
    function tiles(g, r, n, grout, col) { g.fillStyle = grout; g.fillRect(0, 0, S, S); const w = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = col(i, j, r); const x = i * w + 1.5, y = j * w + 1.5, s = w - 3;
        const gr = g.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, c[0]); gr.addColorStop(0.55, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.fillRect(x, y, s, s);
        g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 1, y + 1, s * 0.5, Math.max(1, s * 0.08)); } }
    const IRI = [[272, 70, 80], [158, 62, 74], [184, 66, 72], [330, 70, 88], [292, 55, 84], [168, 60, 82], [20, 70, 88]];   /* lilac, mint, aqua, pearl pink, violet, sea green, peach: bright so they hold up under the warm lamp light */
    T.CAVEIRI = reg(861, 'cave_iri', 'Pearl mosaic tile', (g, r) => tiles(g, r, 4, '#efe8f4', (i, j) => { const k = IRI[(i + j * 2 + ((r() * 2) | 0)) % IRI.length]; return [hsl(k[0] - 14, k[1], k[2] + 10), hsl(k[0], k[1], k[2]), hsl(k[0] + 24, k[1] - 8, k[2] + 6)]; }));
    T.CAVEPEARL = reg(862, 'cave_pearl', 'Pearl tile', (g, r) => tiles(g, r, 8, '#d9d2da', () => { const h = 300 + r() * 60; return [hsl(h, 40, 97), hsl(h + 20, 30, 90), hsl(h - 40, 35, 94)]; }));
    T.CAVECREAM = reg(863, 'cave_cream', 'Cream tile', (g, r) => tiles(g, r, 4, '#c9b48f', () => { const l = 82 + r() * 6; return [hsl(42, 55, l + 4), hsl(38, 48, l), hsl(34, 45, l - 3)]; }));
    T.CAVEPOOL = reg(864, 'cave_pool', 'Pool tile', (g, r) => { tiles(g, r, 8, '#a9e8de', () => { const l = 52 + r() * 10; return [hsl(176, 55, l + 8), hsl(178, 58, l), hsl(184, 60, l - 4)]; });
      g.strokeStyle = 'rgba(230,255,250,0.55)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } });
    T.CAVELAMP = reg(865, 'cave_lamp', 'Brass globe lamp', (g) => { g.fillStyle = '#7a5a22'; g.fillRect(0, 0, S, S); g.fillStyle = '#c89a44'; g.fillRect(6, 6, S - 12, S - 12); g.fillStyle = '#8a6628'; g.fillRect(14, 14, S - 28, S - 28);
      const gr = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.4); gr.addColorStop(0, '#fffdf2'); gr.addColorStop(0.5, '#ffe7b0'); gr.addColorStop(1, '#f0b860'); g.fillStyle = gr; g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, 7); g.fill(); }, {light: 15, hard: 1});
    T.CAVELIGHT = reg(866, 'cave_light', 'Round ceiling light', (g, r) => { tiles(g, r, 4, '#cdbb98', () => [hsl(42, 50, 88), hsl(40, 45, 85), hsl(36, 40, 83)]);
      const gr = g.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, S * 0.46); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#fff4d8'); gr.addColorStop(0.8, 'rgba(255,236,190,0.9)'); gr.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = gr; g.beginPath(); g.arc(S / 2, S / 2, S * 0.46, 0, 7); g.fill(); }, {light: 15, hard: 1});
    T.CAVEROSE = reg(867, 'cave_rose', 'Rose tile', (g, r) => tiles(g, r, 4, '#f2c6cc', () => { const l = 58 + r() * 8; return [hsl(352, 62, l + 10), hsl(348, 58, l), hsl(340, 55, l - 6)]; }));
    /* pearl mosaic stairs (the tunnel steps): drawn unlit at lamp brightness, the tunnel is lamp-lit end to end */
    const SID = 868; STAIRS[SID] = [861, 'Pearl mosaic stairs']; IS_STAIR[SID] = 1; NAMES[SID] = 'Pearl mosaic stairs'; FACES[SID] = 'cave_iri'; HARD[SID] = 1.5; try { MC_HARD[SID] = 1.5; } catch (_) {} REQ[SID] = 1; try { NEEDS_PICK.add(SID); } catch (_) {}
    PLACEABLE.add(SID); if (!ORDER.includes(SID)) ORDER.push(SID); ENT[SID] = 1; if (typeof chunkST !== 'undefined' && chunkST) chunkST[SID] = 1; if (typeof CREATIVE_ALL !== 'undefined' && !CREATIVE_ALL.includes(SID)) CREATIVE_ALL.push(SID);
    BLOCK_MATS[SID] = new THREE.MeshBasicMaterial({map: mat('cave_iri').map, color: 0xeadfe6});
    T.CAVESTAIR = SID;
    U.ids = [861, 862, 863, 864, 865, 866, 867, 868];

    /* ---------- 2) the plan, in local coords: u across (right +), v along the tunnel (down +), y up ---------- */
    const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    // natural ground: C37's list plus the rock the Highlands generators lay down (whinstone, slate, granite ... at 1x and 2x)
    const NAT2 = new Uint8Array(4096); ['WSTONE', 'SLATE', 'ANDESITE', 'GRANITE', 'DIORITE', 'TUFF', 'MOSS', 'PACKSNOW', 'SANDSTONE', 'RSAND', 'CALCITE', 'FLOWSTONE', 'GLOWCAP', 'ECHOSLATE',
      'BLACKSTONE', 'HBEDROCK', 'GOLDORE', 'EMERALDORE', 'LAPISORE', 'QUARTZ', 'BASALT', 'DRIPSTONE', 'POWDERSNOW', 'SNOWBLOCK', 'LAVA'].forEach(n => { if (typeof T[n] === 'number') NAT2[T[n]] = 1; });
    const NATB = b => !b || b === T.WATER || (WIN.__NAT && WIN.__NAT[b]) || NAT2[b] || PLANT[b] === 1 || LEAFY[b] || LOGGY[b];
    const gtop = (() => { const C = new Map(); const f = (x, z) => { const k = x * 4096 + z; let v = C.get(k); if (v !== undefined) return v; v = {y: 0, wet: false}; if (x >= 1 && z >= 1 && x < W - 1 && z < D - 1) { let wet = false; for (let y = H - 2; y > 1; y--) { const b = world[idx(x, y, z)]; if (!b || PLANT[b] || LEAFY[b] || LOGGY[b]) continue; if (b === T.WATER) { wet = true; continue; } v = {y, wet}; break; } } C.set(k, v); return v; }; f.clear = () => C.clear(); return f; })();
    function plan(E, d, N) {
      const F = DIRS[d], R = [-F[1], F[0]], L = 2 * N, Y0 = E.Y0, Yb = Y0 - N, HV = L + 3;   // HV = hall near wall row
      const W2 = (u, v) => [E.x + R[0] * u + F[0] * v, E.z + R[1] * u + F[1] * v];
      return {E, d, N, F, R, L, Y0, Yb, HV, W2, hu0: -15, hu1: 14, hv0: HV + 1, hv1: HV + 30, roof: Yb + 10}; }
    function score(p) {
      let bad = 0, wet = 0; const {W2, roof} = p;
      for (let u = p.hu0 - 3; u <= p.hu1 + 3; u += 1) for (let v = p.HV - 1; v <= p.hv1 + 6; v += 1) { const [x, z] = W2(u, v); if (x < 3 || z < 3 || x >= W - 3 || z >= D - 3) return 1e9; const t = gtop(x, z); if (t.y < roof + 3) bad++; if (t.wet && t.y < roof + 6) wet++; }
      for (let v = 14; v < p.HV; v++) for (let u = -4; u <= 4; u++) { const [x, z] = W2(u, v); const t = gtop(x, z); const ct = p.Y0 - Math.ceil(v / 2) + 7; if (t.y < ct + 1) bad++; if (t.wet) wet++; }
      for (let v = -6; v <= 4; v++) for (let u = -3; u <= 3; u++) { const [x, z] = W2(u, v); if (gtop(x, z).wet) wet += 3; }
      return bad + wet * 4; }
    function choose(sp) {
      let best = null; U.cand = 0; const list = [];
      for (const N of [16, 18, 20, 22]) for (let d = 0; d < 4; d++) for (const s of [6, 9, 12, 16, 20]) for (const o of [0, -4, 4, -8, 8]) {
        const F = DIRS[d], R = [-F[1], F[0]], ex = sp[0] + F[0] * s + R[0] * o, ez = sp[2] + F[1] * s + R[1] * o; const t = gtop(ex, ez); if (t.wet || t.y <= SEA) continue;
        const Y0 = t.y + 1; if (Y0 - N - 4 < (typeof DEEP !== 'undefined' ? DEEP : 10) + 3) continue; if (Math.abs(Y0 - 1 - sp[1]) > 6) continue;
        const p = plan({x: ex, z: ez, Y0}, d, N); U.cand++; const sc = score(p) * 10 + s + Math.abs(o) + (N - 16) * 4;
        list.push({sc, p}); if (!best || sc < best.sc) best = {sc, p}; }
      list.sort((a, b) => a.sc - b.sc); U.list = list; return best; }

    /* ---------- 3) stamp ---------- */
    function build(p, dry) {
      const {W2, Y0, Yb, L, HV, F, R} = p;
      const air = new Map(), put = new Map(), meta = [];   // air: idx -> region tag; put: idx -> block
      const I = (u, y, v) => { const [x, z] = W2(u, v); return idx(x, y, z); };
      const A = v => v <= 0 ? Y0 : v >= L ? Yb : (v % 2 ? Y0 - (v - 1) / 2 : Y0 - v / 2);   // lowest air cell (odd v: the stair's own cell is floor)
      const ceilT = (v, u) => { const base = v <= 0 ? Y0 : v >= L ? Yb : Y0 - Math.ceil(v / 2); const a = Math.abs(u); return base + (a <= 1 ? 5 : 4); };   // top air cell: 6 high in the middle, 5 at the sides
      // tunnel + forecourt + landing (through the hall wall)
      for (let v = -3; v <= HV; v++) for (let u = -2; u <= 2; u++) { for (let y = A(v); y <= ceilT(v, u); y++) air.set(I(u, y, v), 't'); }
      // hall: 30 x 30 x 10, pool 2 deep with a 2-block deck, alcoves in the side walls, two round porthole tunnels in the far wall
      for (let u = p.hu0; u <= p.hu1; u++) for (let v = p.hv0; v <= p.hv1; v++) { for (let y = Yb; y <= Yb + 9; y++) air.set(I(u, y, v), 'h');
        const deck = u < p.hu0 + 2 || u > p.hu1 - 2 || v < p.hv0 + 2 || v > p.hv1 - 2; const fall = u > p.hu1 - 2 && v >= p.hv0 + 12 && v <= p.hv0 + 17;
        if (!deck || fall) { air.set(I(u, Yb - 1, v), 'w'); air.set(I(u, Yb - 2, v), 'w'); } }
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const v0 = p.hv0 + 3 + k * 7, uu = side < 0 ? p.hu0 - 1 : p.hu1 + 1; if (side > 0 && k === 2) continue;   // the waterfall bay
        for (let v = v0; v <= v0 + 2; v++) for (let y = Yb; y <= Yb + (v === v0 + 1 ? 4 : 3); y++) air.set(I(uu, y, v), 'a'); }
      const ports = [-7, 7].map(uc => ({uc, yc: Yb + 2.5}));
      for (const P0 of ports) for (let dv = 1; dv <= 5; dv++) for (let u = P0.uc - 3; u <= P0.uc + 3; u++) for (let y = Yb; y <= Yb + 5; y++) { if (Math.hypot(u - P0.uc, y + 0.5 - P0.yc) <= 2.6) air.set(I(u, y, p.hv1 + dv), 'p'); }
      // shell: every non-air neighbour of air (18-neighbourhood) becomes tile
      const xyz = i => { const x = Math.floor(i / (H * D)), y = Math.floor(i / D) % H, z = i % D; return [x, y, z]; };
      const NB = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const n = Math.abs(dx) + Math.abs(dy) + Math.abs(dz); if (n && n < 3) NB.push([dx, dy, dz]); }
      // local of a world cell
      const loc = (x, z) => { const dx = x - p.E.x, dz = z - p.E.z; return [dx * R[0] + dz * R[1], dx * F[0] + dz * F[1]]; };
      for (const [i, tag] of air) { const [x, y, z] = xyz(i); for (const [dx, dy, dz] of NB) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 1 || Z < 1 || X >= W - 1 || Z >= D - 1 || Y < 2 || Y >= H - 1) continue; const j = idx(X, Y, Z); if (air.has(j) || put.has(j)) continue;
          const [u, v] = loc(X, Z); let b;
          if (tag === 't') b = (((v % 4) + 4) % 4 === 0 && v > 0) || v === -3 ? T.CAVEPEARL : T.CAVEIRI;
          else if (tag === 'w') b = T.CAVEPOOL;
          else if (tag === 'p') b = T.CAVEROSE;
          else if (tag === 'a') b = T.CAVEPEARL;
          else b = Y < Yb ? (Y === Yb - 1 ? T.CAVEPEARL : T.CAVEPOOL) : Y >= Yb + 9 ? T.CAVECREAM : (Y === Yb || Y === Yb + 4 ? T.CAVEPOOL : T.CAVECREAM);
          put.set(j, b); } }
      // tunnel floor: stairs on odd rows, mosaic on even rows, the forecourt in pearl
      const face = (() => { for (let f = 0; f < 4; f++) { const l = toLocal(0.5 - F[0] * 0.3, 0.5 - F[1] * 0.3, 0, 0, f); if (l[1] < -0.1) return f; } return 0; })();
      for (let v = -6; v <= L; v++) for (let u = -2; u <= 2; u++) { if (v > 0 && v % 2) { const y = A(v) - 1; put.set(I(u, y, v), SID); meta.push([u, y, v]); air.delete(I(u, y, v)); }
        else if (v < -3) { put.set(I(u, Y0 - 1, v), Math.abs(u) === 2 || v === -6 ? T.CAVEROSE : T.CAVEIRI); for (let y = Y0 - 2; y >= Y0 - 4; y--) { const j = I(u, y, v); if (!world[j] || world[j] === T.WATER) put.set(j, T.DIRT || T.CAVEPOOL); } for (let y = Y0; y <= Y0 + 3; y++) { air.set(I(u, y, v), 'f'); put.delete(I(u, y, v)); } } }
      // approach: where the ground in front falls away, a few tiled steps (one block each) lead down to it, on earth, so the doorway is never a ledge
      for (let u = -2; u <= 2; u++) for (let k = 1; k <= 4; k++) { const v = -6 - k, [x, z] = W2(u, v), g = gtop(x, z); if (g.wet || g.y >= Y0 - 1 - k) break;
        put.set(I(u, Y0 - 1 - k, v), Math.abs(u) === 2 ? T.CAVEROSE : T.CAVEIRI); for (let y = Y0 - 2 - k; y > g.y; y--) put.set(I(u, y, v), T.DIRT || T.CAVEPOOL); }
      // lamps: brass globes on both tunnel walls every 4 rows, ceiling lights in the hall every 5, lamps in the pool floor and on the pillars
      const lamps = [];
      for (let v = 0; v <= L + 2; v += 4) for (const u of [-3, 3]) { const y = (v >= L ? Yb : Y0 - Math.ceil(v / 2)) + 3; put.set(I(u, y, v), T.CAVELAMP); lamps.push([u + (u < 0 ? 0.62 : -0.62), y + 0.5, v + 0.5]); }
      for (const u of [-4, 4]) { put.set(I(u, Y0 + 2, -3), T.CAVELAMP); }
      for (let u = p.hu0 + 2; u <= p.hu1; u += 5) for (let v = p.hv0 + 2; v <= p.hv1; v += 5) put.set(I(u, Yb + 10, v), T.CAVELIGHT);
      for (let u = p.hu0 + 4; u <= p.hu1 - 3; u += 6) for (let v = p.hv0 + 5; v <= p.hv1 - 3; v += 6) put.set(I(u, Yb - 3, v), T.CAVELIGHT);
      // pillars (2 x 2, cream with pool-tile bands, a brass lamp each side at head height)
      const pillars = [[-9, 7], [8, 7], [-9, 22], [8, 22]];
      for (const [pu, pv] of pillars) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const u = pu + a, v = p.hv0 + pv + b; for (let y = Yb - 2; y <= Yb + 9; y++) { const i = I(u, y, v); air.delete(i); put.set(i, (y === Yb + 4 || y === Yb + 8) ? T.CAVEPOOL : (y === Yb + 3 && ((a === 0 && b === 0) || (a === 1 && b === 1))) ? T.CAVELAMP : T.CAVECREAM); } }
      // fountain pedestals (pearl column up to the water line)
      const founts = [[0, 10], [-6, 20], [6, 20]];
      for (const [fu, fv] of founts) for (let y = Yb - 2; y <= Yb - 1; y++) { const i = I(fu, y, p.hv0 + fv); air.delete(i); put.set(i, T.CAVEPEARL); }
      // porthole backs: a lamp at the end of each round tunnel
      for (const P0 of ports) put.set(I(P0.uc, Yb + 2, p.hv1 + 6), T.CAVELAMP);
      // water: the pool (still sources)
      const wcells = []; for (const [i, tag] of air) if (tag === 'w') wcells.push(i);
      // bounding box (world) for checks
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; const all = [...air.keys(), ...put.keys()];
      for (const i of all) { const [x, y, z] = xyz(i); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const box = {x0, x1, y0, y1, z0, z1};
      if (dry) return {air, put, box, wcells};
      // write: air (only the tunnel/hall/forecourt cells), tiles, water, stair faces
      const cols = new Set();
      for (const [i] of air) { world[i] = 0; const [x, , z] = xyz(i); cols.add(x * 4096 + z); try { if (typeof FLV !== 'undefined') FLV.delete(i); } catch (_) {} }
      for (const [i, b] of put) { world[i] = b; const [x, , z] = xyz(i); cols.add(x * 4096 + z); }
      for (const i of wcells) world[i] = T.WATER;
      for (const [u, y, v] of meta) { const [x, z] = W2(u, v); entMeta.set(keyOf(x, y, z), {face}); }
      try { for (const k of cols) markDirty(Math.floor(k / 4096), k % 4096); } catch (_) {}
      return {box, n: air.size + put.size, lamps}; }

    function clean(box, old) {   // only untouched natural ground in the box (and nothing of yours: chests, doors, beds, crops, you, your spawn)
      for (let x = box.x0 - 1; x <= box.x1 + 1; x++) for (let z = box.z0 - 1; z <= box.z1 + 1; z++) for (let y = box.y0 - 1; y <= box.y1 + 1; y++) { if (x < 0 || z < 0 || x >= W || z >= D || y < 0 || y >= H) continue; const b = world[idx(x, y, z)]; if (!NATB(b)) return 'block ' + b + ' at ' + [x, y, z]; }
      if (!old) return '';
      const inB = (x, y, z) => x >= box.x0 - 2 && x <= box.x1 + 2 && z >= box.z0 - 2 && z <= box.z1 + 2 && y >= box.y0 - 2 && y <= box.y1 + 3;
      if (inB(P.x, P.y, P.z)) return 'player';
      if (typeof spawnPt !== 'undefined' && spawnPt && inB(spawnPt[0], spawnPt[1], spawnPt[2])) return 'bed';
      for (const M of [chests, doorState, furnaces, crops, entMeta]) for (const [k] of M) { const q = String(k).split(',').map(Number); if (q.length === 3 && inB(q[0], q[1], q[2])) return 'things'; }
      return ''; }

    function mine() { try { const a = U.at; if (!a) return false; const p = plan({x: a.x, z: a.z, Y0: a.Y0}, a.d, a.N); const [x, z] = p.W2(0, 1); return world[idx(x, p.Y0 - 1, z)] === SID; } catch (_) { return false; } }
    function run(old) {
      const t0 = performance.now(); gtop.clear();
      if (mine()) { U.kept2 = (U.kept2 || 0) + 1; decorFor(); return true; }   // generate ran again over a world that already has it
      if (U.at) { dropDecor(); U.at = null; U.box = null; }
      const sp = (WIN.__v1308 && __v1308.spawn) || (typeof g9spawn !== 'undefined' && g9spawn) || null; if (!sp) { U.why = 'no spawn'; return false; }
      if (!choose(sp)) { U.why = 'no site'; return false; }
      // the best-scoring site whose whole space is untouched natural ground (a hamlet, ruin or path nearby moves it along)
      let best = null, why = 'no site', tries = 0; const list = U.list; U.list = null;
      const xyz = i => [Math.floor(i / (H * D)), Math.floor(i / D) % H, i % D];
      const HARDB = new Set([T.TABLE, T.CRAFTING, T.CRAFTTABLE, T.WORKBENCH, T.BED, T.CHEST, T.FURNACE, T.DOOR, T.OAKDOOR].filter(v => typeof v === 'number'));
      // a new world: the cells it actually carves must miss anything built by the generator that matters (houses: doors, chests, benches, beds);
      // among those, the fewest made blocks wins (a stray mine-tunnel torch can go), and a clean one is taken at once
      const cost = dry => { let n = 0; for (const M of [dry.air, dry.put]) for (const [i] of M) { const b = world[i]; if (NATB(b)) continue; if (HARDB.has(b)) return 1e9; const [x, y, z] = xyz(i), k = keyOf(x, y, z);
          for (const Q of [chests, doorState, furnaces, crops]) if (Q && Q.has && Q.has(k)) return 1e9; n++; } return n; };
      let bestN = 1e9;
      for (const c of list) { if (c.sc >= 1e8 || tries >= (old ? 1 : 120) || performance.now() - t0 > 3000) break; tries++; const dry = build(c.p, true), w = clean(dry.box, old); if (!w) { best = c; bestN = 0; break; }
        if (why === 'no site') why = w; if (old) { if (w === 'player' || w === 'bed' || w === 'things') why = w; break; }
        const n = cost(dry); if (n < bestN && n <= 60) { bestN = n; best = c; if (!n) break; } }
      U.cost = best ? bestN : -1;
      U.tries = tries; if (!best) { U.why = (old ? 'kept: ' : 'site: ') + why; return false; }
      const r = build(best.p, false); const p = best.p;
      U.at = {x: p.E.x, z: p.E.z, Y0: p.Y0, d: p.d, N: p.N}; U.built++; U.n = r.n; U.box = r.box; U.sc = best.sc; U.ms = Math.round(performance.now() - t0);
      try { if (typeof dirtyAll !== 'undefined') {} } catch (_) {}
      decorFor(); return true; }
    U.run = run; U.plan = plan; U.choose = choose;

    /* ---------- 4) decor meshes: water sheets, spout, fountains, foam, globes, spheres, palms (built on demand, one group) ---------- */
    let G = null, GT = null, GH = null, TX = [], foamI = null, foamBase = [], t = 0; const TU = {value: 0}; const HVp = p => p.HV;
    function streakTex(w, h, foam, s) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const r = rng(s);
      g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(150,220,230,0.35)'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < w / 2; i++) { const x = r() * w, len = h * (0.2 + r() * 0.5), y = r() * h, a = 0.25 + r() * 0.5; const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 2.5, len); g.fillRect(x, y - h, 1 + r() * 2.5, len); }
      if (foam) for (let i = 0; i < foam; i++) { const x = r() * w, y = r() * h, rr = 2 + r() * 6; g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
      const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; TX.push(tx); return tx; }
    function sheetMat(tx, op) { return new THREE.MeshBasicMaterial({map: tx, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide}); }
    function decorFor() {
      if (!U.at || G) return; const a = U.at, p = plan({x: a.x, z: a.z, Y0: a.Y0}, a.d, a.N);
      const {Y0, Yb, L, F, R} = p; const wp = (u, y, v) => new THREE.Vector3(a.x + 0.5 + R[0] * u + F[0] * v, y, a.z + 0.5 + R[1] * u + F[1] * v);
      G = new THREE.Group(); G.name = 'cave1366'; GT = new THREE.Group(); GH = new THREE.Group(); G.add(GT); G.add(GH);
      // stair cascade: a sheet that follows the steps (risers included), foam-streaked, scrolling down
      { const prof = []; const top = v => v <= 0 ? Y0 : v >= L ? Yb : (v % 2 ? Y0 - (v - 1) / 2 : Y0 - v / 2);
        for (let v = 0; v <= L + 2; v++) { const y = top(v); if (v > 0 && v % 2 && v < L) { prof.push([v - 0.5, y], [v, y], [v, y - 0.5], [v + 0.5, y - 0.5]); } else { prof.push([v - 0.5, y], [v + 0.5, y]); } }
        const pos = [], uv = [], ind = []; let len = 0;
        for (let k = 0; k < prof.length; k++) { if (k) len += Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]); for (const u of [-2.5, 2.5]) { const q = wp(u, prof[k][1] + 0.04, prof[k][0]); pos.push(q.x, q.y, q.z); uv.push((u + 2.5) / 2.5, len / 3); } if (k) { const b = (k - 1) * 2; ind.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind);
        const tx = streakTex(64, 128, 22, 11); tx.userData = {sp: -0.55}; const m = new THREE.Mesh(g, sheetMat(tx, 0.62)); m.renderOrder = 3; GT.add(m); }
      // teal spout pipe from the left wall at the top, with its pour
      { const c = new THREE.CatmullRomCurve3([wp(-3.6, Y0 + 4.6, -1.5), wp(-2.6, Y0 + 4.8, 0.2), wp(-1.6, Y0 + 4.2, 1.2), wp(-1.3, Y0 + 3.1, 1.7)]);
        const tm = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.42, 10, false), new THREE.MeshBasicMaterial({color: 0x4fb3a8})); GT.add(tm);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 14), new THREE.MeshBasicMaterial({color: 0x9fe0d6})); rim.position.copy(wp(-1.3, Y0 + 3.1, 1.7)); rim.rotation.x = Math.PI / 2; GT.add(rim);
        const tx = streakTex(32, 128, 6, 12); tx.userData = {sp: 1.3}; const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 3.1, 10, 1, true), sheetMat(tx, 0.8)); pour.position.copy(wp(-1.3, Y0 + 1.55, 1.75)); pour.renderOrder = 3; GT.add(pour); }
      // hall: ring fountains (canopy, lit underside, curtain), foam rings
      const founts = [[0, 10], [-6, 20], [6, 20]];
      const cTx = streakTex(128, 128, 0, 13); cTx.userData = {sp: 1.1}; cTx.repeat.set(3, 1);
      const canM = new THREE.MeshBasicMaterial({color: 0xf3ece4}), litM = new THREE.MeshBasicMaterial({color: 0xfff4d6}), curM = sheetMat(cTx, 0.72);
      const fTx = streakTex(64, 64, 40, 14); fTx.userData = {sp: 0.12}; const ringM = sheetMat(fTx, 0.85);
      for (const [fu, fv] of founts) { const o = wp(fu, Yb, p.hv0 + fv);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 4.2, 8), canM); stem.position.set(o.x, Yb + 2.1, o.z); GH.add(stem);
        const can = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.05, 0.4, 28), canM); can.position.set(o.x, Yb + 4.4, o.z); GH.add(can);
        const lit = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28), litM); lit.rotation.x = Math.PI / 2; lit.position.set(o.x, Yb + 4.19, o.z); GH.add(lit);
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 0.3, 20), canM); tier.position.set(o.x, Yb + 4.75, o.z); GH.add(tier);
        const cur = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 4.25, 28, 1, true), curM); cur.position.set(o.x, Yb + 2.1, o.z); cur.renderOrder = 3; GH.add(cur);
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.9, 28), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(o.x, Yb - 0.06, o.z); ring.renderOrder = 4; GH.add(ring); }
      // wall waterfall in the bay on the right wall
      { const tx = streakTex(128, 128, 0, 15); tx.userData = {sp: 0.9}; tx.repeat.set(2, 1); const o = wp(p.hu1 + 0.45, Yb + 4.4, p.hv0 + 15); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 10.2), sheetMat(tx, 0.75));
        m.position.copy(o); m.lookAt(wp(0, Yb + 4.4, p.hv0 + 15)); m.renderOrder = 3; GH.add(m);
        const fz = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.4), ringM); fz.rotation.x = -Math.PI / 2; const q = wp(p.hu1 - 1.0, Yb - 0.05, p.hv0 + 15); fz.position.copy(q); fz.rotation.z = Math.atan2(F[0], F[1]); fz.renderOrder = 4; GH.add(fz); }
      // spill from the landing into the pool
      { const tx = streakTex(64, 64, 10, 16); tx.userData = {sp: 1.0}; const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.1), sheetMat(tx, 0.7)); m.position.copy(wp(0, Yb - 0.45, p.hv0 + 1.98)); m.lookAt(wp(0, Yb - 0.45, p.hv0 + 9)); GH.add(m); }
      // instanced spheres: foam jets (white, bobbing), pink spheres in the alcoves, warm lamp globes in the tunnel
      { const sg = new THREE.SphereGeometry(1, 12, 8), list = [];
        const jets = [[-9, 14], [7, 13], [-3, 26], [10, 27], [-11, 26], [2, 4]];
        for (const [ju, jv] of jets) { const o = wp(ju, Yb - 0.15, p.hv0 + jv); list.push([o.x, o.y, o.z, 1.1, 0.45, 1.1, 0xf6fbfd, 1]); list.push([o.x + 0.7, o.y + 0.15, o.z + 0.4, 0.7, 0.4, 0.7, 0xffffff, 1]); list.push([o.x - 0.6, o.y + 0.1, o.z - 0.5, 0.6, 0.3, 0.6, 0xeef7fa, 1]); }
        for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { if (side > 0 && k === 2) continue; if (k % 2) continue; const uu = side < 0 ? p.hu0 - 1 : p.hu1 + 1, o = wp(uu, Yb + 0.75, p.hv0 + 3 + k * 7 + 1); list.push([o.x, o.y, o.z, 0.72, 0.72, 0.72, 0xe68aa8, 0]); }
        for (const uc of [-7, 7]) { const o = wp(uc, Yb + 0.6, p.hv1 + 3); list.push([o.x, o.y, o.z, 0.6, 0.6, 0.6, 0xd85a78, 0]); }
        for (let v = 0; v <= L + 2; v += 4) for (const u of [-3, 3]) { const y = (v >= L ? Yb : Y0 - Math.ceil(v / 2)) + 3; const o = wp(u + (u < 0 ? 0.75 : -0.75), y + 0.55, v); list.push([o.x, o.y, o.z, 0.26, 0.26, 0.26, 0xffe6b0, 2]); }
        for (let u = p.hu0 + 2; u <= p.hu1; u += 5) for (let v = p.hv0 + 2; v <= p.hv1; v += 5) { const o = wp(u, Yb + 9.98, v); list.push([o.x, o.y, o.z, 0.62, 0.06, 0.62, 0xfff8e6, 3]); }
        const im = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({color: 0xffffff}), list.length); const m4 = new THREE.Matrix4(), col = new THREE.Color();
        list.forEach((q, i) => { m4.makeScale(q[3], q[4], q[5]); m4.setPosition(q[0], q[1], q[2]); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(q[6])); if (q[7] === 1) foamBase.push([i, q.slice(0, 6)]); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; foamI = im; G.add(im); }
      // potted palms in the four deck corners (one merged mesh, vertex colours)
      { const pos = [], colA = [], add = (geo, c, mx) => { geo = geo.toNonIndexed(); geo.applyMatrix4(mx); const pa = geo.attributes.position.array; const cc = new THREE.Color(c); for (let i = 0; i < pa.length; i += 3) { pos.push(pa[i], pa[i + 1], pa[i + 2]); const sh = 0.85 + 0.15 * Math.sin(i); colA.push(cc.r * sh, cc.g * sh, cc.b * sh); } };
        const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sx = new THREE.Vector3(1, 1, 1);
        for (const [cu, cv] of [[p.hu0 + 0.5, p.hv0 + 0.5], [p.hu1 - 0.5, p.hv0 + 0.5], [p.hu0 + 0.5, p.hv1 - 0.5], [p.hu1 - 0.5, p.hv1 - 0.5]]) { const o = wp(cu, Yb, cv);
          add(new THREE.CylinderGeometry(0.42, 0.3, 0.8, 10), 0xc07650, M.makeTranslation(o.x, Yb + 0.4, o.z));
          add(new THREE.CylinderGeometry(0.09, 0.13, 2.4, 6), 0x8a6a48, M.makeTranslation(o.x, Yb + 2.0, o.z));
          for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2 + 0.3; const leaf = new THREE.PlaneGeometry(0.42, 1.7, 1, 3); const lp = leaf.attributes.position; for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) + 0.85; lp.setZ(i, -0.28 * y * y); lp.setX(i, lp.getX(i) * (1 - y / 2)); lp.setY(i, y); }
            Q.setFromEuler(new THREE.Euler(-1.05, ang, 0, 'YXZ')); M.compose(new THREE.Vector3(o.x, Yb + 3.15, o.z), Q, Sx); add(leaf, k % 2 ? 0x3f8a3a : 0x4f9e44, M); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
        GH.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide}))); }
      // pearl sheen on the tunnel walls and vault: one additive strip, hue shifts with view angle and place (thin-film look)
      { const pos = [], nor = [], ind = []; const quad = (a0, a1, b0, b1, n) => { const k = pos.length / 3; for (const q of [a0, a1, b1, b0]) pos.push(q.x, q.y, q.z); for (let i = 0; i < 4; i++) nor.push(n.x, n.y, n.z); ind.push(k, k + 1, k + 2, k, k + 2, k + 3); };
        const Af = v => v <= 0 ? Y0 : v >= L ? Yb : (v % 2 ? Y0 - (v - 1) / 2 - 0.5 : Y0 - v / 2), Bc = v => v <= 0 ? Y0 : v >= L ? Yb : Y0 - Math.ceil(v / 2);
        const nR = new THREE.Vector3(R[0], 0, R[1]), nL = nR.clone().negate(), nD = new THREE.Vector3(0, -1, 0);
        for (let v = -3; v <= HVp(p); v++) { const f = Af(v), c = Bc(v), e = 0.03, v0 = v - 0.5, v1 = v + 0.5;
          const segs = [[[-2.5 + e, f], [-2.5 + e, c + 5 - e], nR], [[-2.5 + e, c + 5 - e], [-1.5 + e, c + 5 - e], nD], [[-1.5 + e, c + 5 - e], [-1.5 + e, c + 6 - e], nR], [[-1.5 + e, c + 6 - e], [1.5 - e, c + 6 - e], nD], [[1.5 - e, c + 6 - e], [1.5 - e, c + 5 - e], nL], [[1.5 - e, c + 5 - e], [2.5 - e, c + 5 - e], nD], [[2.5 - e, c + 5 - e], [2.5 - e, f], nL]];
          for (const [q0, q1, n] of segs) quad(wp(q0[0], q0[1], v0), wp(q1[0], q1[1], v0), wp(q0[0], q0[1], v1), wp(q1[0], q1[1], v1), n); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ind);
        const m = new THREE.ShaderMaterial({uniforms: {uT: TU}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec3 vW; varying vec3 vN; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: 'uniform float uT; varying vec3 vW; varying vec3 vN; void main() { vec3 V = normalize(cameraPosition - vW); float fr = 1.0 - abs(dot(normalize(vN), V)); float k = fr * 1.4 + dot(vW, vec3(0.05, 0.11, 0.07)) + uT * 0.03;'
            + ' vec3 c = 0.5 + 0.5 * cos(6.2832 * (k + vec3(0.62, 0.38, 0.10))); c = mix(vec3(0.66, 0.50, 1.0), c, 0.55); float d = clamp(1.0 - length(cameraPosition - vW) / 40.0, 0.0, 1.0); gl_FragColor = vec4(c * (0.17 + 0.28 * fr) * d, 1.0); }'});
        const mm = new THREE.Mesh(g, m); mm.renderOrder = 2; GT.add(mm); }
      // pool surface: turquoise with moving caustic light, laid just over the water so the pool reads right at any time of day
      { const u0 = p.hu0 + 2, u1 = p.hu1 - 1, v0 = p.hv0 + 2, v1 = p.hv1 - 1, y = Yb - 0.09; const c = [wp(u0 - 0.5, y, v0 - 0.5), wp(u1 + 0.5, y, v0 - 0.5), wp(u1 + 0.5, y, v1 + 0.5), wp(u0 - 0.5, y, v1 + 0.5)];
        const by = [wp(u1 + 0.5, y, p.hv0 + 11.5), wp(p.hu1 + 0.5, y, p.hv0 + 11.5), wp(p.hu1 + 0.5, y, p.hv0 + 17.5), wp(u1 + 0.5, y, p.hv0 + 17.5)];
        const pos = [], ind = []; for (const Q of [c, by]) { const k = pos.length / 3; for (const q of Q) pos.push(q.x, q.y, q.z); ind.push(k, k + 1, k + 2, k, k + 2, k + 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind);
        const m = new THREE.ShaderMaterial({uniforms: {uT: TU}, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
          fragmentShader: 'uniform float uT; varying vec3 vW; void main() { vec2 p = vW.xz * 1.7; float a = sin(p.x * 1.3 + uT * 0.9) + sin(p.y * 1.1 - uT * 0.7) + sin((p.x + p.y) * 0.8 + uT * 0.6) + sin((p.x - p.y) * 1.7 - uT * 1.1);'
            + ' float cs = pow(1.0 - abs(sin(a * 1.6)), 9.0) * 0.8; vec3 col = mix(vec3(0.16, 0.62, 0.62), vec3(0.42, 0.86, 0.80), 0.5 + 0.12 * a) + vec3(0.55, 0.62, 0.55) * cs * 0.55; gl_FragColor = vec4(col, 0.6 + 0.2 * cs); }'});
        const mm = new THREE.Mesh(g, m); mm.renderOrder = 5; GH.add(mm); }
      G.userData.p = p; scene.add(G); U.decor = G.children.length + GT.children.length + GH.children.length; }
    U.decorFor = decorFor;
    function dropDecor() { if (!G) return; try { scene.remove(G); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); TX.forEach(x => x.dispose()); } catch (_) {} G = null; TX = []; foamBase = []; foamI = null; }
    let m4 = null;
    function frame(dt) {
      if (!G) return; const p = G.userData.p; const on = !(typeof DIM !== 'undefined' && DIM && DIM.cur);
      const dx = P.x - (p.E.x + p.F[0] * p.HV), dz = P.z - (p.E.z + p.F[1] * p.HV), far = Math.hypot(dx, dz);
      const b = U.box, inHall = !!b && P.x > b.x0 - 1 && P.x < b.x1 + 2 && P.z > b.z0 - 1 && P.z < b.z1 + 2 && P.y < p.Yb + 12 && P.y > p.Yb - 4;
      const dT = Math.hypot(P.x - p.E.x, P.z - p.E.z);
      GT.visible = on && (dT < 56 || inHall); GH.visible = on && inHall; if (foamI) foamI.visible = GT.visible || GH.visible; G.visible = GT.visible || GH.visible; if (!G.visible) return;
      t += dt; TU.value = t % 1000;
      { const lx = P.x - p.E.x - 0.5, lz = P.z - p.E.z - 0.5, lu = lx * p.R[0] + lz * p.R[1], lv = lx * p.F[0] + lz * p.F[1]; U.inside = (inHall || (lv > 3 && lv < p.HV + 1 && Math.abs(lu) < 3 && P.y < p.Y0 + 6)) ? 1 : 0;
        if (U.inside) { try { const S2 = WIN.__sky1312; if (S2 && S2.plateMesh) S2.plateMesh.visible = false; } catch (_) {} try { if (WIN.__nsky && __nsky.dome) __nsky.dome.visible = false; } catch (_) {} } }
      for (const x of TX) { const s = x.userData && x.userData.sp; if (s) x.offset.y = (x.offset.y + s * dt) % 1; }
      if (GH.visible && foamI && foamBase.length) { m4 = m4 || new THREE.Matrix4(); for (const [i, q] of foamBase) { const k = 1 + 0.18 * Math.sin(t * 3.1 + i * 1.7); m4.makeScale(q[3] * k, q[4] * (2 - k), q[5] * k); m4.setPosition(q[0], q[1], q[2]); foamI.setMatrixAt(i, m4); } foamI.instanceMatrix.needsUpdate = true; } }
    try { const us = updateSky; updateSky = function (dt) { const r = us.apply(this, arguments); try { frame(Math.min(0.1, +dt || 0.016)); } catch (e) { ERR('fr', e); } return r; }; } catch (e) { ERR('sky', e); }

    /* the cave is lit end to end: nothing spawns inside it (as with any lit room) */
    try { const smb = spawnMob; spawnMob = function (kind) { const a = smb.apply(this, arguments); try { const b = U.box; if (a && a.g && b && !WIN.__egg && !(DIM && DIM.cur)) { const q = a.g.position; if (q.x >= b.x0 && q.x <= b.x1 + 1 && q.z >= b.z0 && q.z <= b.z1 + 1 && q.y >= b.y0 && q.y <= b.y1 + 1 && world[idx(Math.floor(q.x), Math.max(0, Math.floor(q.y) - 1), Math.floor(q.z))] >= 861 && world[idx(Math.floor(q.x), Math.max(0, Math.floor(q.y) - 1), Math.floor(q.z))] <= 868) { removeMob(a); U.noMob = (U.noMob || 0) + 1; return null; } } } catch (_) {} return a; }; } catch (e) { ERR('mob', e); }
    /* ---------- 5) world flag + saves ---------- */
    const gen = generate; generate = function () { try { if (typeof current !== 'undefined' && current && !(DIM && DIM.cur)) { current.cave1366v = 0; U.gens = (U.gens || 0) + 1; } } catch (_) {} return gen.apply(this, arguments); };
    U.onSave = d => { if (d && !d.dim && current && current.cave1366v === 1) d.cave1366 = {v: 1, at: U.at, box: U.box || null}; return d; };
    U.onLoad = d => { if (d && !d.dim && typeof current !== 'undefined' && current) { dropDecor(); U.at = null; U.box = null;
        if (d.cave1366 && d.cave1366.v === 1) { current.cave1366v = 1; U.at = d.cave1366.at || null; U.box = d.cave1366.box || null; if (U.at) decorFor(); }
        else { current.cave1366v = 2; U.olds++; } } };   // a save from before 1.2.127: checked once the world is up, built only if the space is untouched ground
    U.clean = clean; U.build = build; U.hasDecor = () => !!G;
    const ser = serialize; serialize = function () { const d = ser.apply(this, arguments); try { U.onSave(d); } catch (_) {} return d; };
    const ap = applySave; applySave = function (d) { const r = ap.apply(this, arguments); try { U.onLoad(d); } catch (e) { ERR('ap', e); } return r; };
    const elig = () => { try { return (W === 864 || W === 1728) && D === W && genVer === GEN9 && !cityGen && !(DIM && DIM.cur); } catch (_) { return false; } };
    setInterval(() => { try { if (typeof current === 'undefined' || !current || (DIM && DIM.cur) || (DIM && DIM.busy)) return; const st = current.cave1366v; if (st !== 0 && st !== 2) return;
        if (!elig()) { current.cave1366v = 1; U.why = 'not a Highlands world'; return; }
        if (st === 0) { const A2 = WIN.__c341; if (!A2 || !A2.done || A2.busy || (WIN.__v1308 && __v1308.isScaled && __v1308.isScaled() && !(__v1308.surfMs >= 0)) || !current.v1300sb || current.g1340v === 0) return; current.cave1366v = 1; run(false); }
        else { if (!started) return; current.cave1366v = 1; run(true); } } catch (e) { ERR('poll', e); } }, 700);
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
