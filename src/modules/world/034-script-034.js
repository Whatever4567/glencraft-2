
/* ===================== GLX-G1340H (t1340/t1347, v1.2.120): farmer hamlets. On new Minecraft-style UK worlds each farmers' croft
   becomes a cosy riverside hamlet once the land is final: the croft house is re-dressed as a dark-wood cabin (alder log frame,
   yew plank walls, stepped pitched rowan roof, a stone chimney and a fenced porch), one or two smaller cabins go on level ground
   close by, gravel footpaths join the doors, round oaks, mossy boulders and purple thistles go round them. Uses only existing blocks.
   Built once per new world after the terrain pass (flag saved with the world); loaded worlds are never changed. ===================== */
(function g1340h(WIN) {
  const U = WIN.__g1340h = {err: null, built: 0, cabins: 0, paths: 0, oaks: 0, rocks: 0, flowers: 0, ms: 0};
  try {
    if (WIN.__noG1340H) return;
    const B = n => (T && T[n]) || 0;
    const h = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    const soft = b => !b || LEAFY[b] || LOGGY[b] || PLANT[b] === 1;
    const top = (x, z) => { if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return {y: -1, wet: true}; for (let y = H - 2; y > 1; y--) { const b = world[idx(x, y, z)]; if (soft(b)) continue; return {y, wet: b === T.WATER, b}; } return {y: -1, wet: true}; };
    const set = (x, y, z, v) => { if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= H - 1) return; world[idx(x, y, z)] = v; try { markDirty(x, z); } catch (_) {} };
    const get = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= D || y < 0 || y >= H) ? 0 : world[idx(x, y, z)];
    function clearAbove(x0, z0, x1, z1, y0) { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y < H - 1; y++) { const b = get(x, y, z); if (b && soft(b)) set(x, y, z, 0); } }
    /* a cabin: footprint x0..x0+w-1, z0..z0+d-1 at floor gy, door on the +z side, ridge along x */
    function cabin(x0, z0, w, d, gy, keepWin) {
      const LOGB = B('LOG') || 8, WALL = 141, ROOF = 234,   /* oak-log corners, dark weathered alder plank walls, red-brown yew plank roof: the reference's dark-oak cabins (measured texture means 74/52/37, 43/32/29, 179/100/58) */ CH = B('COBBLE'), CH2 = B('STONEBRICK') || CH, FEN = B('FENCE') || 162, PL = B('PLANKS'), GL = B('GLASS');
      const wallH = 3, dx = x0 + (w >> 1);
      clearAbove(x0 - 2, z0 - 2, x0 + w + 1, z0 + d + 2, gy + 1);
      for (let x = x0 - 1; x <= x0 + w; x++) for (let z = z0 - 1; z <= z0 + d + 1; z++) { const inside = x >= x0 && x <= x0 + w - 1 && z >= z0 && z <= z0 + d - 1; for (let y = gy + 1; y < gy + 12; y++) { if (keepWin && inside && y <= gy + wallH) continue; const b = get(x, y, z); if (b && b !== T.WATER) set(x, y, z, 0); } }
      for (let x = x0; x <= x0 + w - 1; x++) for (let z = z0; z <= z0 + d - 1; z++) { set(x, gy, z, PL); set(x, gy - 1, z, CH); for (let y = gy - 2; y > gy - 6; y--) { const b = get(x, y, z); if (!b || b === T.WATER) set(x, y, z, T.DIRT); }
        const edge = x === x0 || x === x0 + w - 1 || z === z0 || z === z0 + d - 1, corner = (x === x0 || x === x0 + w - 1) && (z === z0 || z === z0 + d - 1);
        for (let y = gy + 1; y <= gy + wallH; y++) { const old = get(x, y, z); if (!edge) { if (!keepWin || !(old === T.BED || old === T.TABLE || old === T.TORCH)) { if (!keepWin) set(x, y, z, 0); } continue; }
          set(x, y, z, corner ? LOGB : (y === gy + 2 && keepWin && old === GL) ? GL : WALL); } }
      if (!keepWin) for (const [x, z] of [[x0 + 1, z0], [x0 + w - 2, z0], [x0, z0 + (d >> 1)], [x0 + w - 1, z0 + (d >> 1)]]) set(x, gy + 2, z, GL);
      set(dx, gy + 1, z0 + d - 1, 0); set(dx, gy + 2, z0 + d - 1, 0);   // doorway
      /* stepped pitched roof (eaves overhang one block), solid gable wedge */
      const half = Math.ceil((d + 2) / 2);
      for (let k = 0; k < half; k++) { const za = z0 - 1 + k, zb = z0 + d - k, y = gy + wallH + 1 + k; if (za > zb) break;
        for (let x = x0 - 1; x <= x0 + w; x++) for (let z = za; z <= zb; z++) set(x, y, z, (z === za || z === zb || x === x0 - 1 || x === x0 + w) ? ROOF : (k === 0 ? PL : WALL)); }
      /* chimney on the outer gable */
      const cx = x0 + w, cz = z0 + 1, ridge = gy + wallH + half + 1; for (let y = gy - 1; y <= ridge; y++) set(cx + 1, y, cz, y >= ridge - 1 ? CH2 : CH);
      /* porch: plank deck and two fence posts under the eaves */
      for (let x = dx - 2; x <= dx + 2; x++) { set(x, gy, z0 + d, PL); for (let y = gy - 1; y > gy - 5; y--) { const b = get(x, y, z0 + d); if (!b || b === T.WATER) set(x, y, z0 + d, CH); } }
      for (const x of [dx - 2, dx + 2]) for (let y = gy + 1; y <= gy + wallH; y++) set(x, y, z0 + d, FEN);
      U.cabins++; return [dx, z0 + d + 1];
    }
    function path(a, b, gyRef) { /* gravel footpath, one block wide plus a ragged edge, following the ground */
      const GV = B('GRAVEL') || 202; let [x, z] = a; const [tx, tz] = b; let n = 0;
      while ((x !== tx || z !== tz) && n++ < 80) { if (Math.abs(tx - x) > Math.abs(tz - z) || (Math.abs(tx - x) === Math.abs(tz - z) && h(x, z, 9) < 0.5)) x += Math.sign(tx - x); else z += Math.sign(tz - z);
        for (const [ox, oz, p] of [[0, 0, 1], [1, 0, 0.35], [0, 1, 0.35]]) { if (h(x + ox, z + oz, 4) > p) continue; const t = top(x + ox, z + oz); if (t.wet || t.y < 0 || Math.abs(t.y - gyRef) > 3) continue; const bb = t.b; if (bb === T.GRASS || bb === T.DIRT || bb === (T.HEATHER || -1) || bb === (T.PODZOL || -1) || bb === (T.MOSS || -1)) { set(x + ox, t.y, z + oz, GV); for (let y = t.y + 1; y < t.y + 3; y++) if (PLANT[get(x + ox, y, z + oz)] === 1) set(x + ox, y, z + oz, 0); U.paths++; } } } }
    function oak(x, z) { const t = top(x, z); if (t.wet || t.y < SEA || t.b !== T.GRASS) return false; const LOGB = B('LOG'), LF = B('LEAVES'), hh = 4 + (h(x, z, 3) * 2 | 0), r = 2.6 + h(x, z, 5) * 0.6;
      for (let y = 1; y <= hh; y++) set(x, t.y + y, z, LOGB); const cy = t.y + hh + 1;
      for (let ax = -3; ax <= 3; ax++) for (let ay = -2; ay <= 3; ay++) for (let az = -3; az <= 3; az++) { const dd = Math.sqrt(ax * ax + (ay * 1.15) * (ay * 1.15) + az * az); if (dd > r || (dd > r - 0.6 && h(x + ax, cy + ay, z + az) < 0.35)) continue; if (!get(x + ax, cy + ay, z + az)) set(x + ax, cy + ay, z + az, LF); }
      U.oaks++; return true; }
    function rock(x, z) { const t = top(x, z); if (t.wet || t.y < SEA) return; const M = B('MOSSYCOBBLE') || B('COBBLE'), MS = B('MOSS') || M, C = B('COBBLE');
      for (let ax = -1; ax <= 1; ax++) for (let az = -1; az <= 1; az++) { if (Math.abs(ax) + Math.abs(az) === 2 && h(x + ax, z + az, 7) < 0.6) continue; const tt = top(x + ax, z + az); if (tt.wet) continue; set(x + ax, tt.y + 1, z + az, h(x + ax, z + az, 8) < 0.5 ? M : C); }
      set(x, t.y + 2, z, MS); U.rocks++; }
    function flowers(cx, cz, r, n) { const F = B('THISTLE') || 16; for (let i = 0; i < n; i++) { const a = h(cx, cz, 20 + i) * 6.283, rr = 3 + h(cx, cz, 60 + i) * r, x = Math.round(cx + Math.cos(a) * rr), z = Math.round(cz + Math.sin(a) * rr), t = top(x, z);
      if (t.wet || t.b !== T.GRASS || get(x, t.y + 1, z)) continue; set(x, t.y + 1, z, F); U.flowers++; } }
    function hamlet(f) {
      const x0 = f.x0, z0 = f.z0, gy = f.gy; if (f.h1340) return; if (get(x0, gy, z0) !== T.PLANKS && get(x0 + 1, gy, z0 + 1) !== T.PLANKS) return;   // the croft must still be there (each croft is dressed once)
      f.h1340 = 1;
      const door0 = cabin(x0, z0, 7, 6, gy, true);
      /* one or two smaller cabins on level, dry ground 10-20 blocks away (not over the field) */
      const doors = [], used = [[x0 - 3, z0 - 3, x0 + 10, z0 + 14]];
      const free = (ax, az, bx, bz) => used.every(r => bx < r[0] || ax > r[2] || bz < r[1] || az > r[3]);
      for (let tries = 0; tries < 26 && doors.length < 2; tries++) { const a = h(x0, z0, 100 + tries) * 6.283, rr = 12 + h(x0, z0, 140 + tries) * 9, cx = Math.round(x0 + 3 + Math.cos(a) * rr) - 2, cz = Math.round(z0 + 6 + Math.sin(a) * rr) - 2;
        if (!free(cx - 3, cz - 3, cx + 8, cz + 8)) continue; let lo = 1e9, hi = -1e9, bad = false;
        for (let x = cx - 1; x <= cx + 5 && !bad; x++) for (let z = cz - 1; z <= cz + 6; z++) { const t = top(x, z); if (t.wet || t.y <= SEA) { bad = true; break; } lo = Math.min(lo, t.y); hi = Math.max(hi, t.y); }
        if (bad || hi - lo > 2) continue; used.push([cx - 3, cz - 3, cx + 8, cz + 8]); const g2 = Math.round((lo + hi) / 2);
        for (let x = cx - 1; x <= cx + 5; x++) for (let z = cz - 1; z <= cz + 6; z++) { const t = top(x, z); for (let y = t.y + 1; y <= g2; y++) set(x, y, z, y === g2 ? T.GRASS : T.DIRT); for (let y = g2 + 1; y <= t.y; y++) set(x, y, z, 0); if (t.y < g2 || t.y > g2) set(x, g2, z, T.GRASS); }
        doors.push(cabin(cx, cz, 5, 5, g2, false)); }
      for (const d of doors) path(d, [x0 - 1, z0 + 6], gy);
      let o = 0; for (let i = 0; i < 18 && o < 3; i++) { const a = h(x0, z0, 200 + i) * 6.283, rr = 11 + h(x0, z0, 240 + i) * 12, x = Math.round(x0 + 3 + Math.cos(a) * rr), z = Math.round(z0 + 6 + Math.sin(a) * rr); if (!free(x - 3, z - 3, x + 3, z + 3)) continue; if (oak(x, z)) { o++; used.push([x - 3, z - 3, x + 3, z + 3]); } }
      for (let i = 0; i < 3; i++) { const a = h(x0, z0, 300 + i) * 6.283, rr = 8 + h(x0, z0, 330 + i) * 9, x = Math.round(x0 + 3 + Math.cos(a) * rr), z = Math.round(z0 + 6 + Math.sin(a) * rr); if (free(x - 1, z - 1, x + 1, z + 1)) rock(x, z); }
      flowers(x0 + 3, z0 + 6, 16, 26); U.built++;
    }
    /* new crofts on the final ground when the old island-ring search found too few: gentle, dry, 8-40 blocks from a river or loch,
       away from castles; one is placed in view of spawn so the first look over the land has a hamlet in it */
    function findSites(have, want) {
      const M = WIN.__v1308 && __v1308.mc, sp = (WIN.__v1308 && __v1308.spawn) || [W >> 1, 0, D >> 1], cs = (typeof g9castles !== 'undefined' && g9castles) || [], out = [], all = [];
      for (let x0 = 40; x0 < W - 60; x0 += 12) for (let z0 = 40; z0 < D - 60; z0 += 12) {
        if (cs.some(c => Math.hypot(x0 - c[1], z0 - c[2]) < 140)) continue; const ds = Math.hypot(x0 + 3 - sp[0], z0 + 6 - sp[2]); if (ds < 45) continue;
        const dw = M && M.waterDist ? M.waterDist(x0 + 3, z0 + 6) : 20; if (dw < 8 || dw > 40) continue;
        let lo = 1e9, hi = -1e9, bad = false, ys = [];
        for (let x = x0 - 3; x <= x0 + 9 && !bad; x += 2) for (let z = z0 - 3; z <= z0 + 14; z += 2) { const t = top(x, z); if (t.wet || t.y <= SEA + 1 || t.y > SEA + 26) { bad = true; break; } lo = Math.min(lo, t.y); hi = Math.max(hi, t.y); ys.push(t.y); }
        if (bad || hi - lo > 3) continue; ys.sort((a, b) => a - b);
        all.push({x0, z0, gy: ys[ys.length >> 1], sc: (hi - lo) + Math.abs(dw - 18) / 10 + ds / 350}); }
      all.sort((a, b) => a.sc - b.sc);
      const near = all.filter(c => Math.hypot(c.x0 - sp[0], c.z0 - sp[2]) < 160).sort((a, b) => a.sc - b.sc)[0]; if (near) out.push(near);
      for (const c of all) { if (out.length + have >= want) break; if (have.length !== undefined) {} if (out.every(o => Math.hypot(o.x0 - c.x0, o.z0 - c.z0) > 160)) out.push(c); }
      U.sites = all.length; return out; }
    function run() { const t0 = performance.now(); let F = (WIN.__c113 && __c113.farmsList && __c113.farmsList()) || [];
      if (F.length < 4 && WIN.__c113 && __c113.croftAt && __c113.addFarm) { try { const S = findSites(F.length, 5).filter(c => F.every(f => Math.hypot(f.x0 - c.x0, f.z0 - c.z0) > 120));
        for (const c of S) { if (F.length >= 5) break; __c113.croftAt(c.x0, c.z0, c.gy); __c113.addFarm({x0: c.x0, z0: c.z0, gy: c.gy}); U.added = (U.added || 0) + 1; } } catch (e) { if (!U.err) U.err = 'sites ' + String(e).slice(0, 160); }
        F = __c113.farmsList() || F; } for (const f of F) { try { hamlet(f); } catch (e) { if (!U.err) U.err = 'h ' + String(e).slice(0, 160); } }
      U.ms = Math.round(performance.now() - t0); }
    U.run = run;
    const fresh = () => { try { return !!(current && current.mc1327 && WIN.__v1308 && __v1308.mc && __v1308.mc.elig() && __v1308.mc.g1340); } catch (_) { return false; } };
    const gen = generate; generate = function () { try { if (typeof current !== 'undefined' && current && !(DIM && DIM.cur)) current.g1340v = 0; } catch (_) {} return gen.apply(this, arguments); };
    const ser = serialize; serialize = function () { const d = ser.apply(this, arguments); try { if (d && !d.dim && current && current.g1340v) d.g1340v = 1; } catch (_) {} return d; };
    const ap = applySave; applySave = function (d) { try { if (d && !d.dim && typeof current !== 'undefined' && current) current.g1340v = 1; } catch (_) {} return ap.apply(this, arguments); };
    setInterval(() => { try { if (typeof current === 'undefined' || !current || current.g1340v !== 0 || (DIM && DIM.cur)) return; if (!fresh()) { if (current.mc1327 === false || (WIN.__c341 && __c341.done && WIN.__v1308 && !__v1308.isScaled())) current.g1340v = 1; return; }
      const A = WIN.__c341; if (!A || !A.done || A.busy || !(WIN.__v1308 && __v1308.surfMs >= 0) || !current.v1300sb) return; current.g1340v = 1; run(); } catch (e) { if (!U.err) U.err = 'poll ' + String(e).slice(0, 160); } }, 700);
  } catch (e) { U.err = String(e).slice(0, 200); }
})(typeof window !== 'undefined' ? window : this);
