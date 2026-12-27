
/* GLX-QR1398 / GLX-SPAWN1401 (t1398/t1401): Xbox-style Quick Resume and
   official 2x spawn no longer lands on x 666.
   window.__noQR1398 = 1 restores the previous load path.
   window.__noSpawn1401 = 1 keeps the x 666 Loch Ness projection. */
(function qr1398(WIN) {
  const U = WIN.__qr1398 = {err: null, on: 1, warm: 0, cold: 0, early: 0, disc: 0, moved666: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const qrOn = () => !WIN.__noQR1398;
  const spOn = () => !WIN.__noSpawn1401;
  const L = () => WIN.__glenLoad;
  /* idbGet/idbPut are const in an earlier script tag, so they are not visible here. */
  const SAVE_DB_QR = 'glencraft-saves';
  function qrIdb(store, mode, fn) {
    return new Promise(function (res, rej) {
      try {
        const r = indexedDB.open(SAVE_DB_QR, 1);
        r.onerror = function () { rej(r.error); };
        r.onsuccess = function () {
          try {
            const t = r.result.transaction(store, mode);
            const q = fn(t.objectStore(store));
            t.oncomplete = function () { res(q && ('result' in q ? q.result : undefined)); };
            t.onerror = function () { rej(t.error); };
            t.onabort = function () { rej(t.error); };
          } catch (e) { rej(e); }
        };
      } catch (e) { rej(e); }
    });
  }
  const qrIdbGet = (st, k) => qrIdb(st, 'readonly', o => o.get(k)).catch(function (e) { ERR('idbG', e); return undefined; });
  const qrIdbPut = (st, k, v) => qrIdb(st, 'readwrite', o => o.put(v, k));
  U.qrIdbGet = qrIdbGet; U.qrIdbPut = qrIdbPut;

  function officialXZ() {
    try {
      const c = WIN.__c339 || {};
      const scaled = !!(WIN.__v1308 && __v1308.isScaled && __v1308.isScaled());
      const K = scaled ? 600 : (c.K || 300);
      const LAT0 = c.LAT0 || 57.45, LON0 = c.LON0 || -3.75;
      const lat = 57.31, lon = -4.36;
      let x = Math.round((W >> 1) + (lon - LON0) * K * Math.cos(lat * Math.PI / 180));
      const z = Math.round((D >> 1) + (LAT0 - lat) * K);
      if (spOn() && x >= 664 && x <= 668) x = 680;
      return [x, z];
    } catch (e) { ERR('xz', e); return [W >> 1, D >> 1]; }
  }
  U.officialXZ = officialXZ;

  function pinOfficialSpawn() {
    if (!spOn()) return null;
    try {
      if (typeof W !== 'number' || W < 1600) return null;
      const [x, z] = officialXZ();
      let t = 0;
      try { t = (typeof g9top === 'function') ? g9top(x, z) : 0; } catch (_) {}
      if (!t) try { t = g9height(x, z).h; } catch (_) {}
      const sp = [x, t, z];
      try { g9spawn = sp.slice(); } catch (_) {}
      try { if (WIN.__v1308) __v1308.spawn = sp.slice(); } catch (_) {}
      try { if (WIN.__c101 && __c101.sp) { __c101.sp[0] = sp[0]; __c101.sp[1] = sp[1]; __c101.sp[2] = sp[2]; } } catch (_) {}
      return sp;
    } catch (e) { ERR('pin0', e); return null; }
  }
  U.pinOfficialSpawn = pinOfficialSpawn;

  function isDefault666(x, z) {
    try {
      if (typeof W !== 'number' || W < 1600) return false;
      const xx = +x, zz = +z;
      return xx >= 664 && xx < 669 && zz >= 900 && zz <= 980;
    } catch (_) { return false; }
  }
  U.isDefault666 = isDefault666;

  /* Fill a spawn-neighbourhood of GEN9 columns (same body as the official
     x/z loop, including caverns when tri is provided). */
  U.fillSpawnDisc = function (ctx) {
    try {
      if (!qrOn() || !ctx || !world) return 0;
      const hash = ctx.hash;
      if (typeof hash !== 'function') return 0;
      const [sx, sz] = officialXZ();
      /* Chebyshev, at least the visible ring plus a chunk of slack, so a
         short walk or a drop into a cave does not step into unfilled land. */
      const ch = (typeof CH === 'number' && CH) || 26;
      let sr = 4;
      try { if (typeof streamRadius === 'function') sr = Math.max(sr, streamRadius() | 0); } catch (_) {}
      const R = Math.max(88, (sr + 2) * ch);
      let tri = ctx.tri, cav = ctx.cav, tun = ctx.tun;
      if (typeof tri !== 'function' && typeof g9n3 === 'function') {
        const x0 = Math.max(0, sx - R - 4), x1 = Math.min(W - 1, sx + R + 4);
        const z0 = Math.max(0, sz - R - 4), z1 = Math.min(D - 1, sz + R + 4);
        const SX = Math.floor(x1 / 4) - Math.floor(x0 / 4) + 3, SY = Math.ceil(H / 4) + 1, SZ = Math.floor(z1 / 4) - Math.floor(z0 / 4) + 3;
        const i0 = Math.floor(x0 / 4), k0 = Math.floor(z0 / 4);
        cav = new Float32Array(SX * SY * SZ); tun = new Float32Array(SX * SY * SZ);
        for (let i = 0; i < SX; i++) for (let j = 0; j < SY; j++) for (let k = 0; k < SZ; k++) {
          const x = (i0 + i) * 4, y = j * 4, z = (k0 + k) * 4, o = (i * SY + j) * SZ + k;
          cav[o] = g9n3(x / 38, y / 16, z / 38) + 0.5 * g9n3(x / 17, y / 9, z / 17);
          tun[o] = Math.abs(g9n3(x / 26 + 100, y / 15, z / 26 - 50));
        }
        tri = function (A, x, y, z) {
          const fx = x / 4 - i0, fy = y / 4, fz = z / 4 - k0, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
          const u = fx - i, v = fy - j, w = fz - k;
          const at = (a, b, c) => {
            const ii = i + a, jj = j + b, kk = k + c;
            if (ii < 0 || jj < 0 || kk < 0 || ii >= SX || jj >= SY || kk >= SZ) return 0;
            return A[(ii * SY + jj) * SZ + kk];
          };
          const Lerp = (a, b, t) => a + (b - a) * t;
          return Lerp(Lerp(Lerp(at(0, 0, 0), at(1, 0, 0), u), Lerp(at(0, 1, 0), at(1, 1, 0), u), v), Lerp(Lerp(at(0, 0, 1), at(1, 0, 1), u), Lerp(at(0, 1, 1), at(1, 1, 1), u), v), w);
        };
      }
      let n = 0;
      for (let x = sx - R; x <= sx + R; x++) {
        if (x < 0 || x >= W) continue;
        for (let z = sz - R; z <= sz + R; z++) {
          if (z < 0 || z >= D) continue;
          if (Math.max(Math.abs(x - sx), Math.abs(z - sz)) > R) continue;
          const c = g9height(x, z), h = c.h;
          const heath = g9fbm(x / 40 + 7, z / 40 - 3, 2), bog = g9fbm(x / 33 - 21, z / 33 + 9, 2);
          let top = T.GRASS, sub = T.DIRT, kind = 0;
          const steep = Math.abs(g9height(x + 1, z).h - h) + Math.abs(g9height(x, z + 1).h - h) >= 4;
          if (h <= SEA) { top = hash(x, 1, z) < 0.5 ? T.SAND : T.DIRT; sub = T.SAND; kind = 5; }
          else if ((h <= SEA + 1 && c.glen > 0.4) || (c.sand && h <= SEA + 4)) { top = T.SAND; sub = T.SAND; kind = 4; }
          else if (h >= SEA + 30 || (steep && h >= SEA + 14)) { top = T.STONE; sub = T.STONE; kind = 3; }
          else if ((c.glen > 0.6 && bog > 0.18) || (c.mar && bog > -0.03)) { top = hash(x, 2, z) < 0.6 ? T.PEAT : T.MUD; kind = 2; }
          else if (heath > 0.08 && h > SEA + 5) { top = WIN.__trees2 ? T.GRASS : T.HEATHER; kind = 1; }
          if (g9cols) { g9cols[(x * D + z) * 2] = h; g9cols[(x * D + z) * 2 + 1] = kind; }
          const col = x * H * D + z;
          for (let y = 0; y < h; y++) {
            let b = y === h - 1 ? top : y >= h - 4 ? sub : (y < 14 ? T.DEEPSLATE : T.STONE);
            if (y === 0) b = T.DEEPSLATE;
            world[col + y * D] = b;
          }
          for (let y = h; y <= SEA; y++) world[col + y * D] = T.WATER;
          if (tri) {
            const roof = h - (h <= SEA + 1 ? 9 : 6);
            for (let y = 3; y < roof; y++) {
              const depthK = y < 20 ? 0.0 : (y - 20) / 60;
              const d = tri(ctx.cav, x, y, z), t = tri(ctx.tun, x, y, z);
              if (!WIN.__g12 && (d > 0.36 + depthK * 0.35 || (t < 0.045 && y > 8))) world[col + y * D] = y <= 6 ? T.LAVA : T.AIR;
            }
          }
          try { if (typeof markDirty === 'function') markDirty(x, z); } catch (_) {}
          n++;
        }
      }
      U.disc = n;
      const GL = L();
      if (GL) { GL._qrDisc = 1; GL.qrSpawnReady = 1; }
      try { pinOfficialSpawn(); } catch (e) { ERR('pin', e); }
      try { if (typeof spawnPlayer === 'function') spawnPlayer(); } catch (e) { ERR('sp', e); }
      try { pinOfficialSpawn(); relocateIf666(); } catch (e) { ERR('pin2', e); }
      try { if (typeof W === 'number' && W >= 1600) NEW_W = W; } catch (_) {}
      try { dirtyAll = true; } catch (_) {}
      U.early = 1;
      if (GL && GL._qrEnterResolve) { try { GL._qrEnterResolve(); } catch (_) {} }
      return n;
    } catch (e) { ERR('disc', e); return 0; }
  };

  /* ---------- spawn 666 nudge (keep east shore of Loch Ness) ---------- */
  try {
    const V = WIN.__v1308;
    if (V && typeof V.retargetSpawn === 'function' && !V.retargetSpawn.__spawn1401) {
      const rs = V.retargetSpawn;
      V.retargetSpawn = function () {
        const r = rs.apply(this, arguments);
        if (!spOn()) return r;
        try {
          const sp = (typeof g9spawn !== 'undefined' && g9spawn) || V.spawn;
          if (sp && isDefault666(sp[0], sp[2])) {
            const [x0, z0] = officialXZ();
            const okB = b => b === T.GRASS || b === T.HEATHER || b === T.DIRT || b === T.SAND || b === (T.GRAVEL || -1);
            const ok = (x, z) => {
              if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6) return false;
              if (x >= 664 && x <= 668) return false;
              const t = (typeof g9top === 'function') ? g9top(x, z) : 0;
              if (!t || t <= SEA) return false;
              const b = getB(x, t, z);
              return okB(b) && getB(x, t + 1, z) === T.AIR && getB(x, t + 2, z) === T.AIR;
            };
            let found = null;
            for (let r2 = 0; r2 < 48 && !found; r2 += 2) for (let a = 0; a < 16; a++) {
              const x = Math.round(x0 + Math.cos(a / 16 * 6.283) * r2), z = Math.round(z0 + Math.sin(a / 16 * 6.283) * r2);
              if (ok(x, z)) { found = [x, z]; break; }
            }
            if (found) {
              const t = g9top(found[0], found[1]);
              const sp2 = [found[0], t, found[1]];
              try { g9spawn = sp2.slice(); } catch (_) {}
              try { if (WIN.__c101 && __c101.sp) { __c101.sp[0] = sp2[0]; __c101.sp[1] = sp2[1]; __c101.sp[2] = sp2[2]; } } catch (_) {}
              V.spawn = sp2.slice();
              return sp2;
            }
          }
        } catch (e) { ERR('nudge', e); }
        return r;
      };
      V.retargetSpawn.__spawn1401 = 1;
    }
  } catch (e) { ERR('rs', e); }

  function relocateIf666() {
    if (!spOn()) return false;
    try {
      if (!isDefault666(P.x, P.z)) return false;
      if (typeof spawnPt !== 'undefined' && spawnPt && getB(spawnPt[0], spawnPt[1], spawnPt[2]) === T.BED) return false;
      let sp = null;
      try { if (WIN.__v1308 && typeof __v1308.retargetSpawn === 'function') sp = __v1308.retargetSpawn(); } catch (_) {}
      if (!sp) try { if (typeof g9findSpawn === 'function') sp = g9findSpawn(); } catch (_) {}
      if (!sp || isDefault666(sp[0], sp[2])) return false;
      P.x = sp[0] + 0.5; P.z = sp[2] + 0.5;
      P.y = (typeof g9top === 'function' ? g9top(sp[0], sp[2]) : sp[1]) + 1;
      P.vy = 0;
      U.moved666++;
      return true;
    } catch (e) { ERR('relocate', e); return false; }
  }
  U.relocateIf666 = relocateIf666;

  try {
    if (typeof spawnPlayer === 'function' && !spawnPlayer.__spawn1401) {
      const sp0 = spawnPlayer;
      spawnPlayer = function () {
        try { if (spOn() && typeof g9spawn !== 'undefined' && g9spawn && isDefault666(g9spawn[0], g9spawn[2])) g9spawn = null; } catch (_) {}
        try { if (spOn()) pinOfficialSpawn(); } catch (_) {}
        const r = sp0.apply(this, arguments);
        try { pinOfficialSpawn(); relocateIf666(); } catch (_) {}
        return r;
      };
      spawnPlayer.__spawn1401 = 1;
    }
  } catch (e) { ERR('sph', e); }

  try {
    if (typeof applySave === 'function' && !applySave.__spawn1401) {
      const ap = applySave;
      applySave = function (d) {
        const r = ap.apply(this, arguments);
        try { relocateIf666(); } catch (_) {}
        return r;
      };
      applySave.__spawn1401 = 1;
    }
  } catch (e) { ERR('ap666', e); }

  /* After the player is in control, background generate must not eat 300–400 ms
     frames. While held, loading still uses the official 300–400 ms clamp. */
  try {
    const GLs = L();
    if (GLs && typeof GLs.sliceMs === 'function' && !GLs.sliceMs.__qr1398) {
      const sl0 = GLs.sliceMs.bind(GLs);
      GLs.sliceMs = function () {
        if (!window.__noQR1398 && GLs._softHold && !GLs.held) {
          try { if (typeof started !== 'undefined' && started && inRangeUnmeshed() > 0) return 2; } catch (_) {}
          return 8;
        }
        return sl0();
      };
      GLs.sliceMs.__qr1398 = 1;
    }
  } catch (e) { ERR('sl', e); }

  /* ---------- generate: return after the spawn disc, stream the rest ---------- */
  try {
    const GL = L();
    if (GL && typeof GL.generate === 'function' && !GL.generate.__qr1398) {
      const gen0 = GL.generate;
      GL.generate = async function () {
        if (!qrOn()) return gen0.apply(this, arguments);
        let want = false;
        try { want = !!(WIN.__v1308 && __v1308.want) || (typeof W === 'number' && W >= 1600); } catch (_) {}
        if (!want) return gen0.apply(this, arguments);
        GL._qrEarly = GL._qrAwaitEarly ? 1 : 0;
        GL.qrSpawnReady = 0;
        let resolved = false;
        const early = new Promise(function (res) {
          GL._qrEnterResolve = function () { if (!resolved) { resolved = true; res('early'); } };
        });
        const done = gen0.apply(this, arguments).then(function (r) { return {kind: 'done', r: r}; }, function (e) { return {kind: 'err', e: e}; });
        const first = await Promise.race([done, early.then(function () { return {kind: 'early'}; })]);
        if (first.kind === 'early') {
          /* Only the enterWorld / create path asks to hand control now.
             Direct awaiters (tools, a full generate()) wait until the land is
             finished, same as before, so they do not walk a half-built glen. */
          if (GL._qrAwaitEarly) {
            GL.held = 0;
            GL._softHold = 1;
            GL.gateHold = 0;
            try { if (WIN.__tgate && __tgate.flush) __tgate.flush(); } catch (_) {}
            try { if (typeof spawnPlayer === 'function') spawnPlayer(); } catch (_) {}
            try { if (typeof W === 'number' && W >= 1600) NEW_W = W; } catch (_) {}
            try { dirtyAll = true; } catch (_) {}
            U.early = 1;
            done.then(function () {
              /* t1415 (GLX-PY1415): generate() returns before its deferred post chain ends; that chain keeps the
                 soft phase (small slices, frame-paced yields) until it finishes and clears it itself. */
              if (window.__noPY1415 || !GL._inPosts1415) GL._softHold = 0;
              GL._qrEnterResolve = null;
            }, function () {
              if (window.__noPY1415 || !GL._inPosts1415) GL._softHold = 0;
              GL._qrEnterResolve = null;
            });
            return;
          }
          const rest = await done;
          GL._qrEnterResolve = null;
          if (rest.kind === 'err') throw rest.e;
          return rest.r;
        }
        GL._qrEnterResolve = null;
        if (first.kind === 'err') throw first.e;
        return first.r;
      };
      GL.generate.__qr1398 = 1;
    }
  } catch (e) { ERR('gen', e); }

  /* ---------- warm Quick Resume (world still in memory after toTitle) ---------- */
  function isHot(save) {
    try {
      if (!qrOn() || !save || !world || !current) return false;
      if (save.id && current.id && save.id !== current.id) return false;
      if (typeof DIM !== 'undefined' && DIM && DIM.cur) return false;
      const sw = save.W || 0;
      if (!sw || W !== sw) return false;
      if (world.length !== W * H * D) return false;
      if (typeof started !== 'undefined' && started) return false;
      /* Boot worlds are 320; a real 2x (or official 864) save still in RAM is hot. */
      if (sw < 800) return false;
      let solid = 0;
      const x = (save.P && save.P.x) | 0, z = (save.P && save.P.z) | 0;
      for (let i = 0; i < 8; i++) {
        const y = 8 + i * 4;
        try { if (getB(x, y, z)) solid++; } catch (_) {}
      }
      return solid > 0;
    } catch (e) { ERR('hot', e); return false; }
  }
  U.isHot = isHot;

  function finishEnter(kind) {
    try {
      const GL = L();
      if (GL && GL.finish) GL.finish();
      if (WIN.__v1312) { __v1312.spawnReady = 1; __v1312.pendingNone = 0; __v1312.hold = 0; }
      try { if (typeof showScreen === 'function') showScreen('none'); } catch (_) {}
      try { started = true; paused = false; lastAutosave = performance.now(); } catch (_) {}
      try { STREAM_R = (typeof streamRadius === 'function') ? streamRadius() : STREAM_R; } catch (_) {}
      try { if (enterWorld._fauna) setTimeout(enterWorld._fauna, 80); } catch (_) {}
      U.last = kind;
    } catch (e) { ERR('enter', e); }
  }

  function meshRing(budget) {
    try {
      if (typeof rebuild === 'function' && ((typeof dirtyAll !== 'undefined' && dirtyAll) || (typeof dirtyCh !== 'undefined' && dirtyCh.size))) rebuild(budget || 150);
      if (typeof chunksReady === 'function') return !!chunksReady();
      if (WIN.chunksReady) return !!WIN.chunksReady();
    } catch (e) { ERR('mesh', e); }
    return false;
  }

  function warmEnter(save) {
    U.warm++;
    const GL = L();
    try { if (typeof showScreen === 'function') showScreen('loading'); } catch (_) {}
    try { if (GL && GL.start) GL.start('Welcome back…'); } catch (_) {}
    try {
      if (save && save.P) Object.assign(P, save.P);
      P.vy = 0;
    } catch (_) {}
    try { relocateIf666(); } catch (_) {}
    try { dirtyAll = true; } catch (_) {}
    const t0 = performance.now();
    const tick = function () {
      const ok = meshRing(150);
      if (ok || performance.now() - t0 > 60000) { /* v1.2.282 GLX-LOADFULL: safety timeout 60 s (was 2.5 s) */
        finishEnter('warm');
        return;
      }
      const raf = requestAnimationFrame(tick);
      try { if (typeof raf === 'number') {} } catch (_) {}
    };
    try { tick(); } catch (e) { ERR('warm', e); finishEnter('warm'); }
    return;
  }

  /* ---------- cold snapshot in IndexedDB (meta/qr:<id>) ---------- */
  const SNAP_R = 80;
  function packSnap() {
    try {
      if (!current || !world || typeof W !== 'number' || W < 800) return null;
      const cx = Math.floor(P.x), cz = Math.floor(P.z), R = SNAP_R;
      const n = 2 * R + 1, buf = new Uint16Array(n * n * H);
      let i = 0;
      for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) {
        const xx = x < 0 ? 0 : (x >= W ? W - 1 : x);
        const zz = z < 0 ? 0 : (z >= D ? D - 1 : z);
        const col = xx * H * D + zz;
        for (let y = 0; y < H; y++) buf[i++] = world[col + y * D];
      }
      const invCopy = {};
      try { Object.assign(invCopy, inv); } catch (_) {}
      return {
        v: 1, id: current.id, updated: Date.now(), W: W, H: H, D: D,
        P: {x: P.x, y: P.y, z: P.z, yaw: P.yaw, pitch: P.pitch},
        cx: cx, cz: cz, R: R, voxels: buf,
        inv: invCopy, hp: (typeof hp === 'number' ? hp : 20),
        g9spawn: (typeof g9spawn !== 'undefined' && g9spawn) ? g9spawn.slice() : null
      };
    } catch (e) { ERR('pack', e); return null; }
  }
  function writeSnap() {
    if (!qrOn()) return Promise.resolve();
    try {
      const s = packSnap();
      if (!s || !s.id) return Promise.resolve();
      U.snapBytes = s.voxels && s.voxels.byteLength;
      const p = qrIdbPut('meta', 'qr:' + s.id, s).then(function () { U.snapOk = 1; return 1; }).catch(function (e) { ERR('put', e); U.snapOk = 0; });
      U.lastPut = p;
      return p;
    } catch (e) { ERR('write', e); return Promise.resolve(); }
  }
  U.writeSnap = writeSnap;
  U.packSnap = packSnap;

  function blitSnap(s) {
    const cx = s.cx, cz = s.cz, R = s.R, buf = s.voxels, n = 2 * R + 1;
    if (!buf || !world) return false;
    let i = 0;
    for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) {
      if (x >= 0 && z >= 0 && x < W && z < D) {
        const col = x * H * D + z;
        for (let y = 0; y < s.H && y < H; y++) world[col + y * D] = buf[i + y];
      }
      i += s.H;
    }
    return true;
  }

  function applySnap(s) {
    setWorldSize(s.W);
    try { if (s.H && s.H !== H) { H = s.H; world = new Uint16Array(W * H * D); } } catch (_) {}
    try { if (world.length !== W * H * D) world = new Uint16Array(W * H * D); } catch (_) {}
    world.fill(0);
    blitSnap(s);
    try { if (s.P) Object.assign(P, s.P); P.vy = 0; } catch (_) {}
    try { if (s.inv) { for (const k in inv) delete inv[k]; Object.assign(inv, s.inv); } } catch (_) {}
    try { if (typeof s.hp === 'number') hp = s.hp; } catch (_) {}
    try { if (s.g9spawn) g9spawn = s.g9spawn.slice(); } catch (_) {}
    try { dirtyAll = true; } catch (_) {}
    return true;
  }

  function snapFits(s, save) {
    if (!s || !save || s.v !== 1) return false;
    if (s.id && save.id && s.id !== save.id) return false;
    if (s.W !== (save.W || s.W)) return false;
    /* Allow a few seconds of clock skew between snapshot and the full save. */
    if (save.updated && s.updated && s.updated + 15000 < save.updated) return false;
    if (!s.voxels) return false;
    return true;
  }

  async function coldEnter(save, snap) {
    U.cold++;
    try { if (typeof showScreen === 'function') showScreen('loading'); } catch (_) {}
    try { const GL = L(); if (GL && GL.start) GL.start('Welcome back…'); } catch (_) {}
    try { applySnap(snap); } catch (e) { ERR('asnap', e); return enterOrig(save); }
    try { relocateIf666(); } catch (_) {}
    const t0 = performance.now();
    const tick = function () {
      const ok = meshRing(150);
      if (ok || performance.now() - t0 > 60000) { /* v1.2.282 GLX-LOADFULL: safety timeout 60 s (was 2.5 s) */
        finishEnter('cold');
        /* Full save in the background so distant land streams in. */
        setTimeout(function () {
          try {
            if (!qrOn()) return;
            const px = P.x, py = P.y, pz = P.z, pyaw = P.yaw, pp = P.pitch;
            applySave(save);
            /* Keep the player where they just spawned if the save agrees. */
            try {
              if (save.P && Math.hypot((save.P.x || 0) - px, (save.P.z || 0) - pz) < 4) {
                P.x = px; P.y = py; P.z = pz; P.yaw = pyaw; P.pitch = pp;
              }
            } catch (_) {}
            try { relocateIf666(); } catch (_) {}
          } catch (e) { ERR('bgSave', e); }
        }, 400);
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  }

  let enterOrig = typeof enterWorld === 'function' ? enterWorld : null;
  try {
    if (enterOrig && !enterOrig.__qr1398) {
      enterWorld = function (save) {
        try { if (qrOn()) { const g = L(); if (g) g._qrAwaitEarly = 1; } } catch (_) {}
        if (qrOn() && save && isHot(save)) { warmEnter(save); return; }
        if (qrOn() && save && save.id && !enterWorld._qrSnapBusy) {
          enterWorld._qrSnapBusy = 1;
          try { if (typeof showScreen === 'function') showScreen('loading'); } catch (_) {}
          const self = this, args = arguments;
          qrIdbGet('meta', 'qr:' + save.id).then(function (snap) {
            enterWorld._qrSnapBusy = 0;
            U.snapHit = !!(snap && snap.v);
            U.snapFit = snapFits(snap, save);
            if (snapFits(snap, save)) { coldEnter(save, snap); return; }
            return enterOrig.apply(self, args);
          }).catch(function (e) {
            enterWorld._qrSnapBusy = 0;
            ERR('ewsnap', e);
            try { enterOrig.apply(self, args); } catch (e2) { ERR('ewfb', e2); }
          });
          return;
        }
        return enterOrig.apply(this, arguments);
      };
      enterWorld.__qr1398 = 1;
      try { WIN.enterWorld = enterWorld; } catch (_) {}
    }
  } catch (e) { ERR('ew', e); }

  try {
    if (typeof playWorld === 'function' && !playWorld.__qr1398) {
      const pw = playWorld;
      playWorld = async function (w) {
        if (!qrOn() || !w) return pw.apply(this, arguments);
        try {
          let d = null, l = null, snap = null;
          try { d = await qrIdbGet('worlds', w.id); } catch (_) {}
          try { l = JSON.parse(localStorage.getItem('glen_w_' + w.id) || 'null'); } catch (_) {}
          if (l && (!d || (l.updated || 0) > (d.updated || 0))) d = l;
          try { snap = await qrIdbGet('meta', 'qr:' + w.id); } catch (_) {}
          if (!d || !d.world) return pw.apply(this, arguments);
          current = {id: w.id, name: w.name, mode: d.mode || w.mode, created: w.created};
          if (isHot(d)) { warmEnter(d); return; }
          if (snapFits(snap, d)) { await coldEnter(d, snap); return; }
          return enterWorld(d);
        } catch (e) { ERR('pw', e); return pw.apply(this, arguments); }
      };
      playWorld.__qr1398 = 1;
    }
  } catch (e) { ERR('pw0', e); }

  try {
    if (typeof serialize === 'function' && !serialize.__qr1398) {
      const ser = serialize;
      serialize = function () {
        try { if (spOn()) pinOfficialSpawn(); } catch (_) {}
        return ser.apply(this, arguments);
      };
      serialize.__qr1398 = 1;
    }
  } catch (e) { ERR('ser', e); }

  try {
    if (typeof saveWorld === 'function' && !saveWorld.__qr1398) {
      const sw = saveWorld;
      saveWorld = function () {
        const r = sw.apply(this, arguments);
        try { if (r !== false) writeSnap(); } catch (e) { ERR('sws', e); }
        return r;
      };
      saveWorld.__qr1398 = 1;
    }
  } catch (e) { ERR('sw', e); }

  try {
    document.addEventListener('visibilitychange', function () {
      try { if (document.hidden && typeof started !== 'undefined' && started) writeSnap(); } catch (_) {}
    });
    window.addEventListener('pagehide', function () {
      try { if (typeof started !== 'undefined' && started) writeSnap(); } catch (_) {}
    });
  } catch (_) {}

  /* Skip the fixed 900ms/600ms sit on Save & Quit when we can go to the title now. */
  try {
    if (typeof saveAndQuit === 'function' && !saveAndQuit.__qr1398) {
      const sq = saveAndQuit;
      saveAndQuit = function () {
        if (!qrOn()) return sq.apply(this, arguments);
        try {
          if (saveWorld()) {
            try { writeSnap(); } catch (_) {}
            if (WIN.__ui1222 && typeof __ui1222.toTitle === 'function' && __ui1222.toTitle()) return true;
          }
        } catch (e) { ERR('sq', e); }
        return sq.apply(this, arguments);
      };
      saveAndQuit.__qr1398 = 1;
    }
  } catch (e) { ERR('sq0', e); }

  /* Once the spawn ring (or a snapshot) is meshed, do not wait for the
     30–60s bar curve or v1312's 15s hold. */
  try {
    const pump = function () {
      if (!qrOn()) return;
      try {
        if (typeof started !== 'undefined' && started) return;
        const GL = L();
        if (!GL) return;
        const loadingEl = document.getElementById('scr-loading');
        const loading = (GL.uiScreen === 'loading') || (loadingEl && loadingEl.classList.contains('on'));
        if (!loading) return;
        if (!(GL.qrSpawnReady || U.last === 'warm' || U.last === 'cold' || U.early)) return;
        const ok = meshRing(80);
        if (ok) {
          if (WIN.__v1312) { __v1312.spawnReady = 1; __v1312.pendingNone = 0; }
          if (GL.finish) GL.finish();
          if (GL.shown < 99.5) { try { GL.shown = 100; } catch (_) {} }
          try { if (typeof showScreen === 'function') showScreen('none'); } catch (_) {}
          try { started = true; paused = false; } catch (_) {}
        }
      } catch (e) { ERR('pump', e); }
    };
    pump.__tgFree = 1;
    setInterval(pump, 50);
    const pin = function () {
      if (!spOn()) return;
      try {
        if (typeof g9spawn !== 'undefined' && g9spawn && isDefault666(g9spawn[0], g9spawn[2])) pinOfficialSpawn();
      } catch (_) {}
    };
    pin.__tgFree = 1;
    setInterval(pin, 200);
  } catch (e) { ERR('pump0', e); }

  function chunkColCounts(cx, cz) {
    const out = {n: 0, hit: 0};
    try {
      if (typeof g9cols === 'undefined' || !g9cols || typeof W !== 'number') return {n: 0, hit: 1};
      const ch = (typeof CH === 'number' && CH) || 26;
      const x0 = cx * ch, z0 = cz * ch, x1 = Math.min(W, x0 + ch), z1 = Math.min(D, z0 + ch);
      for (let x = x0; x < x1; x++) {
        const row = x * D;
        for (let z = z0; z < z1; z++) {
          out.n++;
          if (g9cols[(row + z) * 2]) out.hit++;
        }
      }
    } catch (e) { ERR('colCnt', e); }
    return out;
  }
  /* Mesh as soon as any column has been written (spawn-disc edges are a
     circle inside a square view). Re-dirty until the chunk is complete. */
  function chunkColsReady(cx, cz) {
    try {
      if (!qrOn()) return true;
      const GL = L();
      if (GL && GL.genDone) return true;
      if (typeof g9cols === 'undefined' || !g9cols) return true;
      return chunkColCounts(cx, cz).hit > 0;
    } catch (e) { ERR('colReady', e); return true; }
  }
  function chunkColsComplete(cx, cz) {
    try {
      const GL = L();
      if (GL && GL.genDone) return true;
      const c = chunkColCounts(cx, cz);
      return !c.n || c.hit >= c.n;
    } catch (e) { return true; }
  }
  U.chunkColsReady = chunkColsReady;
  U.chunkColsComplete = chunkColsComplete;

  function inRangeUnmeshed() {
    try {
      if (typeof started === 'undefined' || !started) return 0;
      if (typeof chunkObjs === 'undefined' || !chunkObjs) return 0;
      const ch = (typeof CH === 'number' && CH) || 26;
      const sr = (typeof streamRadius === 'function') ? streamRadius() : ((typeof STREAM_R === 'number' && STREAM_R) || 4);
      const R = Math.max(2, sr | 0, sr);
      const ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
      const pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
      let n = 0;
      const x0 = Math.max(0, Math.floor(pcx - R)), x1 = Math.min(ncx - 1, Math.ceil(pcx + R));
      const z0 = Math.max(0, Math.floor(pcz - R)), z1 = Math.min(ncz - 1, Math.ceil(pcz + R));
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > R) continue;
        if (!chunkColsReady(cx, cz)) continue;
        if (!chunkObjs.get(cx * 64 + cz)) n++;
      }
      return n;
    } catch (e) { ERR('unmesh', e); return 0; }
  }
  U.inRangeUnmeshed = inRangeUnmeshed;

  function afterWorldGrow() {
    try { if (typeof streamRadius === 'function') STREAM_R = streamRadius(); } catch (_) {}
    try { dirtyAll = true; } catch (_) {}
    U._meshPri = performance.now() + 8000;
    try {
      if (typeof rebuild === 'function') {
        /* Height expand invalidates every mesh (the world array is re-laid).
           Mesh the visible ring to completion now, or the glen goes empty
           for seconds while 6ms frames fight background generate. */
        const t0 = performance.now();
        let guard = 0;
        do {
          rebuild(220);
          guard++;
        } while (inRangeUnmeshed() > 0 && performance.now() - t0 < 3000 && guard < 40);
      }
    } catch (e) { ERR('growMesh', e); }
  }
  U.afterWorldGrow = afterWorldGrow;

  try {
    if (typeof rebuild === 'function' && !rebuild.__qr1398) {
      const rb0 = rebuild;
      rebuild = function (budget) {
        if (qrOn() && typeof started !== 'undefined' && started && (U.early || (L() && L()._qrAwaitEarly))) {
          try {
            if (inRangeUnmeshed() === 0) U._meshPri = 0;
            else if (U._meshPri && performance.now() < U._meshPri) budget = Math.max(budget || 0, 80);
            else if (inRangeUnmeshed() > 0) budget = Math.max(budget || 0, 80);
          } catch (_) {}
        }
        /* Consume dirtyAll first (height expand invalidates every mesh),
           then park still-unfilled columns so we do not mesh air and drop
           them from the queue. Doing the park before dirtyAll let the
           official rebuild re-queue and mesh empty land. */
        try {
          if (qrOn() && typeof dirtyAll !== 'undefined' && dirtyAll) {
            const ch = (typeof CH === 'number' && CH) || 26;
            const ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
            if (typeof chunkObjs !== 'undefined' && chunkObjs) {
              for (const g of Array.from(chunkObjs.values())) {
                try {
                  if (typeof blockGroup !== 'undefined' && blockGroup) blockGroup.remove(g);
                  if (g && g.children) g.children.forEach(function (c) {
                    if (c.isInstancedMesh) c.dispose();
                    else if (c.geometry) c.geometry.dispose();
                  });
                } catch (_) {}
              }
              chunkObjs.clear();
              try { if (typeof chunkLists !== 'undefined' && chunkLists && chunkLists.clear) chunkLists.clear(); } catch (_) {}
            }
            if (typeof dirtyCh !== 'undefined' && dirtyCh) {
              for (let cx = 0; cx < ncx; cx++) for (let cz = 0; cz < ncz; cz++) dirtyCh.add(cx * 64 + cz);
            }
            dirtyAll = false;
            try { rebuild._sg = null; rebuild._unloaded = true; } catch (_) {}
          }
        } catch (e) { ERR('dirtyAll', e); }
        const parked = [];
        try {
          if (qrOn() && typeof dirtyCh !== 'undefined' && dirtyCh && typeof g9cols !== 'undefined' && g9cols) {
            const GL = L();
            if (GL && GL._qrEarly && !GL.genDone) {
              for (const id of Array.from(dirtyCh)) {
                const cx = Math.floor(id / 64), cz = id % 64;
                if (!chunkColsReady(cx, cz)) { dirtyCh.delete(id); parked.push(id); }
              }
            }
          }
        } catch (e) { ERR('park', e); }
        try { return rb0.call(this, budget); }
        finally {
          try { for (let i = 0; i < parked.length; i++) dirtyCh.add(parked[i]); } catch (_) {}
          try {
            const GL = L();
            if (qrOn() && GL && GL._qrEarly && !GL.genDone && typeof dirtyCh !== 'undefined' && dirtyCh && typeof P !== 'undefined' && P) {
              const ch = (typeof CH === 'number' && CH) || 26;
              const sr = (typeof streamRadius === 'function') ? streamRadius() : 4;
              const R = Math.max(2, sr);
              const ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
              const pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
              const x0 = Math.max(0, Math.floor(pcx - R)), x1 = Math.min(ncx - 1, Math.ceil(pcx + R));
              const z0 = Math.max(0, Math.floor(pcz - R)), z1 = Math.min(ncz - 1, Math.ceil(pcz + R));
              for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
                if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > R) continue;
                if (!chunkColsComplete(cx, cz)) dirtyCh.add(cx * 64 + cz);
              }
            }
          } catch (e) { ERR('redirty', e); }
        }
      };
      rebuild.__qr1398 = 1;
      try { WIN.rebuild = rebuild; } catch (_) {}
    }
  } catch (e) { ERR('rb', e); }

  try {
    const V = WIN.__v1308;
    if (V && typeof V.expandWorldH === 'function' && !V.expandWorldH.__qr1398) {
      const ex = V.expandWorldH.bind(V);
      V.expandWorldH = function () {
        const r = ex.apply(this, arguments);
        try { if (qrOn() && typeof started !== 'undefined' && started && (U.early || (L() && L()._qrAwaitEarly))) afterWorldGrow(); } catch (e) { ERR('expW', e); }
        return r;
      };
      V.expandWorldH.__qr1398 = 1;
    }
  } catch (e) { ERR('ex', e); }

  /* The v1308 finally-path calls its local expandWorldH, not U.expandWorldH,
     so also watch H and remesh the visible ring when the world is grown. */
  try {
    let lastH = 0;
    const growWatch = function () {
      if (!qrOn()) return;
      try {
        if (typeof started === 'undefined' || !started) return;
        if (!(U.early || (L() && L()._qrAwaitEarly))) return;
        if (typeof H !== 'number') return;
        if (lastH && H !== lastH) afterWorldGrow();
        lastH = H;
      } catch (e) { ERR('hWatch', e); }
    };
    growWatch.__tgFree = 1;
    setInterval(growWatch, 50);
  } catch (e) { ERR('hW', e); }

  U.ok = 1;
})(typeof window !== 'undefined' ? window : this);









/* GLX-CAVE1403 (t1403 / t1408 / t1409): cave chunks appear sooner, including
   along the way you are moving and looking, tunnels stay visible further,
   and the Agartha entrance tunnel lets you see the city, its sky and its
   lights in the distance — without ever opening a view into the void, and
   without changing any blocks or cave shapes. Flag: window.__noCave1403 = 1
   restores the old remesh budget, cave-cull ring, underground fog cap,
   Agartha zone gating and non-predictive streaming. */
(function cave1403(WIN) {
  const U = WIN.__cave1403 = {
    on: 1, err: null, under: 0, budget: 0, pump: 0, dirtied: 0, recull: 0,
    fogF: 0, edge: 0, hole: 0, fullR: 0, why: '', keep: 0, pref: 0, ag: 0, c324: 0
  };
  if (WIN.__noCave1403) { U.on = 0; U.why = 'flag'; return; }
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };

  const enabled = () => U.on && !WIN.__noCave1403;
  const chSize = () => (typeof CH === 'number' && CH > 0) ? CH : 26;
  const keep = new Set();
  /* Narrow C324 corridor keys ("cx,cz") past the underground RN=5 cap.
     C324's drop/want hooks read this set (flag-gated). */
  const c324Keep = new Set();
  U.c324Keep = c324Keep;

  function isUnder() {
    try {
      if (typeof DIM !== 'undefined' && DIM.cur && DIM.cur !== 'agartha') return false;
      if (typeof started !== 'undefined' && !started) return false;
      if (inAgWorks()) return true;
      if (typeof DIM !== 'undefined' && DIM.cur) return false;
      if (WIN.__c220 && __c220.out === 0 && (__c220.roof >= 4 || (__c220.raw || 0) > 0)) return true;
      if (WIN.__c131 && __c131.uk > 0.45) return true;
      if (typeof caveK === 'number' && caveK > 0.45) return true;
      if (typeof caveDepth === 'function') {
        const d = caveDepth();
        if (d >= 4) return true;
      }
    } catch (e) { ERR('under', e); }
    return false;
  }

  function streamR() {
    try { if (typeof streamRadius === 'function') return streamRadius(); } catch (_) {}
    try { if (typeof STREAM_R === 'number') return STREAM_R; } catch (_) {}
    return 4;
  }

  /* 1.2.145 parks columns with no land yet and remeshes them once they fill.
     Prefetch must use the same test and must not drop those ids from dirtyCh. */
  function colsReady(cx, cz) {
    try {
      const Q = WIN.__qr1398;
      if (Q && typeof Q.chunkColsReady === 'function') return !!Q.chunkColsReady(cx, cz);
    } catch (_) {}
    return true;
  }
  function colsComplete(cx, cz) {
    try {
      const Q = WIN.__qr1398;
      if (Q && typeof Q.chunkColsComplete === 'function') return !!Q.chunkColsComplete(cx, cz);
    } catch (_) {}
    return true;
  }

  function vfBlocks() {
    let n = 8;
    try {
      if (typeof SET !== 'undefined' && typeof SET.rdist === 'number') n = SET.rdist;
    } catch (_) {}
    n = Math.max(3, Math.min(16, n));
    return n * 16;
  }

  function distToChunk(cx, cz) {
    const ch = chSize();
    const x0 = cx * ch, z0 = cz * ch, x1 = x0 + ch, z1 = z0 + ch;
    const px = P.x, pz = P.z;
    const dx = Math.max(0, x0 - px, px - x1);
    const dz = Math.max(0, z0 - pz, pz - z1);
    return Math.hypot(dx, dz);
  }

  function worldEdge() {
    try {
      return Math.min(P.x, P.z, (typeof W === 'number' ? W : 0) - P.x, (typeof D === 'number' ? D : 0) - P.z);
    } catch (_) { return 999; }
  }

  /* Distance to the world edge ahead of the camera (and a little off-axis
     for the field of view). The nearest edge in any direction, including
     behind you, must not close the fog — the Agartha tube starts at z≈0. */
  function edgeAhead() {
    try {
      const [lx, lz] = lookXZ();
      const Wd = (typeof W === 'number' ? W : 0), Dd = (typeof D === 'number' ? D : 0);
      const hit = (dir, pos, lo, hi) => {
        if (dir > 0.04) return (hi - pos) / dir;
        if (dir < -0.04) return (pos - lo) / -dir;
        return 999;
      };
      let t = Math.min(hit(lx, P.x, 0, Wd), hit(lz, P.z, 0, Dd));
      const rx = -lz * 0.4, rz = lx * 0.4;
      t = Math.min(t, hit(lx + rx, P.x, 0, Wd), hit(lz + rz, P.z, 0, Dd));
      t = Math.min(t, hit(lx - rx, P.x, 0, Wd), hit(lz - rz, P.z, 0, Dd));
      return t;
    } catch (_) { return worldEdge(); }
  }

  function agL() {
    try { return (WIN.__c294 && __c294.L) || (WIN.__agw && __agw.L) || null; } catch (_) { return null; }
  }

  function inAgWorks() {
    try {
      if (typeof started !== 'undefined' && !started) return false;
      if (typeof DIM !== 'undefined' && DIM.cur && DIM.cur !== 'agartha') return false;
      const L = agL(); if (!L || !L.city) return false;
      const [X, Z, R] = L.city;
      const box = WIN.__agw && __agw.box;
      if (box && P.x >= box[0] - 12 && P.x <= box[3] + 12 && P.y >= box[1] - 12 && P.y <= box[4] + 12 && P.z >= -48 && P.z <= box[5] + 12) return true;
      if (Math.abs(P.x - 540) < 28 && P.z > -56 && P.z < 48 && P.y < 96) return true;
      if (Math.hypot(P.x - X, P.z - Z) < (R || 80) + 80 && P.y < (L.TOP || 40) + 16) return true;
    } catch (e) { ERR('agw', e); }
    return false;
  }

  function lookXZ() {
    try {
      if (typeof lookDir === 'function') {
        const d = lookDir();
        const h = Math.hypot(d[0], d[2]) || 1;
        return [d[0] / h, d[2] / h, d[1]];
      }
    } catch (_) {}
    try {
      if (typeof camera !== 'undefined' && camera && camera.getWorldDirection) {
        const v = camera.getWorldDirection(U._ld || (U._ld = new THREE.Vector3()));
        const h = Math.hypot(v.x, v.z) || 1;
        return [v.x / h, v.z / h, v.y];
      }
    } catch (_) {}
    const cp = Math.cos(P.pitch || 0);
    return [-Math.sin(P.yaw) * cp, -Math.cos(P.yaw) * cp, Math.sin(P.pitch || 0)];
  }

  function lookingAtCity(L) {
    if (!L || !L.city) return false;
    const [X, Z] = L.city;
    const dx = X - P.x, dz = Z - P.z, h = Math.hypot(dx, dz) || 1;
    const [lx, lz] = lookXZ();
    return (lx * dx + lz * dz) / h > 0.2;
  }

  /* Distance to the nearest unloaded (or off-map) chunk in the stream disc. */
  function unloadedHorizon() {
    try {
      if (typeof chunkObjs === 'undefined' || !chunkObjs || typeof P === 'undefined') return 999;
      const ch = chSize(), R = Math.ceil(streamR() + 1.2);
      const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      let hole = 999;
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        if (dx === 0 && dz === 0) continue;
        const cx = pcx + dx, cz = pcz + dz;
        const off = (cx < 0 || cz < 0 || cx * ch >= W || cz * ch >= D);
        const miss = off || !chunkObjs.has(cx * 64 + cz);
        if (!miss) continue;
        if (keep.has(cx * 64 + cz)) continue;
        try {
          const [lx, lz] = lookXZ();
          const mx = cx * ch + ch / 2 - P.x, mz = cz * ch + ch / 2 - P.z;
          if (lx * mx + lz * mz < 0) continue;
        } catch (_) {}
        const d = distToChunk(cx, cz);
        if (d < hole) hole = d;
      }
      U.hole = hole;
      return hole;
    } catch (e) { ERR('hole', e); return 999; }
  }

  function collectAhead() {
    keep.clear();
    U._holeAg = 999;
    try {
      if (typeof P === 'undefined' || typeof W !== 'number') { U.keep = 0; return; }
      const ch = chSize();
      const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      const R = Math.max(streamR(), 3);
      const ncx = Math.ceil(W / ch), ncz = Math.ceil((typeof D === 'number' ? D : 0) / ch);
      const add = (cx, cz, beyond) => {
        if (cx < 0 || cz < 0 || cx >= ncx || cz >= ncz) return;
        const dd = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
        if (!beyond && dd > R + 1.2) return;
        if (!colsReady(cx, cz)) return;
        keep.add(cx * 64 + cz);
      };
      const [lx, lz] = lookXZ();
      let vx = 0, vz = 0;
      if (U._px != null) {
        const dt = Math.max(0.02, (performance.now() - (U._pt || 0)) / 1000);
        vx = (P.x - U._px) / dt; vz = (P.z - U._pz) / dt;
      }
      U._px = P.x; U._pz = P.z; U._pt = performance.now();
      const sp = Math.hypot(vx, vz);
      let ax = lx, az = lz;
      if (sp > 1.2) {
        const inv = 1 / sp;
        ax = lx * 0.45 + vx * inv * 0.55;
        az = lz * 0.45 + vz * inv * 0.55;
        const n = Math.hypot(ax, az) || 1; ax /= n; az /= n;
      }
      const lookDist = (R + 1.2) * ch;
      const dist = Math.max(lookDist, Math.min(lookDist, sp * 1.4 + ch));
      for (let i = 1; i <= 8; i++) {
        const t = (i / 8) * dist;
        const cx = Math.floor((P.x + ax * t) / ch), cz = Math.floor((P.z + az * t) / ch);
        for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
          if (Math.abs(ox) + Math.abs(oz) > 1 && i < 7) continue;
          add(cx + ox, cz + oz, false);
        }
      }
      const L = agL();
      const agHooked = !!(WIN.__agw && WIN.__agw.ok && WIN.__c320 && __c320.fearth && __c320.fearth.agw);
      c324Keep.clear();
      if (L && L.city && inAgWorks() && agHooked) {
        const [X, Z, Rc] = L.city;
        const hx = X - P.x, hz = Z - P.z, Hlen = Math.hypot(hx, hz) || 1;
        const ux = hx / Hlen, uz = hz / Hlen;
        const end = Math.max(0, Hlen - Math.max(8, (Rc || 80) * 0.15));
        for (let t = 0; t <= end; t += ch * 0.5) {
          const cx = Math.floor((P.x + ux * t) / ch), cz = Math.floor((P.z + uz * t) / ch);
          for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
            add(cx + ox, cz + oz, true);
            const sx = cx + ox, sz = cz + oz;
            if (sx >= 0 && sz >= 0 && sx < ncx && sz < ncz) c324Keep.add(sx + ',' + sz);
          }
        }
        U._holeAg = c324Horizon();
        U.ag = 1;
        U.c324 = c324Keep.size;
      } else { U.ag = 0; U.c324 = 0; }
    } catch (e) { ERR('ahead', e); }
    U.keep = keep.size;
  }

  function meshAhead(budgetMs) {
    try {
      /* Official buildChunk only walks y=0..H. Agartha / deep land is C324's
         earth324 group. Calling buildChunk on the corridor fights the 1.2.145
         dirty queue, evicts the stream ring, and starves C324 of its budget. */
      if (inAgWorks()) return 0;
      if (typeof buildChunk !== 'function' || typeof dirtyCh === 'undefined') return 0;
      const ch = chSize();
      const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      const ids = [...keep];
      ids.sort((a, b) => Math.hypot(Math.floor(a / 64) - pcx, a % 64 - pcz) - Math.hypot(Math.floor(b / 64) - pcx, b % 64 - pcz));
      const t0 = performance.now();
      let n = 0;
      for (const id of ids) {
        if (performance.now() - t0 > budgetMs) break;
        const g = (typeof chunkObjs !== 'undefined' && chunkObjs) ? chunkObjs.get(id) : null;
        const culled = !!(g && g.userData && g.userData.cav);
        if (!colsReady(Math.floor(id / 64), id % 64)) continue;
        try {
          if (WIN.__agw && WIN.__agw.box && (!WIN.__agw.ok || !WIN.__c320 || !__c320.fearth || !__c320.fearth.agw)) {
            const b = WIN.__agw.box, cx = Math.floor(id / 64), cz = id % 64, chs = chSize();
            if (cx * chs + chs >= b[0] && cx * chs <= b[3] && cz * chs + chs >= b[2] && cz * chs <= b[5]) continue;
          }
        } catch (_) {}
        if (g && !culled && !dirtyCh.has(id)) continue;
        try {
          buildChunk(Math.floor(id / 64), id % 64);
          /* Incomplete columns stay dirty so 1.2.145 can remesh them when the land arrives. */
          if (colsComplete(Math.floor(id / 64), id % 64)) dirtyCh.delete(id);
          n++; U.pref++;
        } catch (e) { ERR('pref', e); }
      }
      return performance.now() - t0;
    } catch (e) { ERR('meshA', e); return 0; }
  }

  /* Which earth324 columns are currently drawn (C324 parents them at
     cx*CH - CH - piv). Used for the corridor horizon and to skip remesh. */
  function c324Have() {
    const have = new Set();
    try {
      const r = typeof scene !== 'undefined' && scene && scene.getObjectByName && scene.getObjectByName('earth324');
      if (!r) return have;
      const ch = chSize();
      let pivx = 0, pivz = 0;
      try {
        const f = WIN.__c321;
        if (f && f.ax !== 2 && f.piv) { pivx = f.piv[0] || 0; pivz = f.piv[2] || 0; }
      } catch (_) {}
      for (const g of r.children) {
        if (!g) continue;
        const cx = Math.round((g.position.x + ch + pivx) / ch);
        const cz = Math.round((g.position.z + ch + pivz) / ch);
        have.add(cx + ',' + cz);
      }
    } catch (e) { ERR('c324h', e); }
    return have;
  }

  /* Distance along the city corridor to the first 3-wide C324 gap, so fog
     never opens past unmeshed deep walls. */
  function c324Horizon() {
    try {
      const L = agL();
      if (!L || !L.city || typeof P === 'undefined') return 0;
      const ch = chSize();
      const [X, Z] = L.city;
      const hx = X - P.x, hz = Z - P.z, Hlen = Math.hypot(hx, hz) || 1;
      const ux = hx / Hlen, uz = hz / Hlen;
      const have = c324Have();
      if (!have.size) return 0;
      let last = 0;
      const end = Math.max(0, Hlen - 8);
      for (let t = 0; t <= end; t += ch * 0.5) {
        const cx = Math.floor((P.x + ux * t) / ch), cz = Math.floor((P.z + uz * t) / ch);
        let ok = true;
        for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {
          if (!have.has((cx + ox) + ',' + (cz + oz))) { ok = false; break; }
        }
        if (!ok) break;
        last = t + ch;
      }
      return last;
    } catch (e) { ERR('c324z', e); return 0; }
  }

  /* Time-sliced call of C324's own mesh() (slab cache + __bcBase). Only the
     keep-set corridor, nearest first. Safe: C324's interval is not on the
     stack, and drop/want hooks will retain these keys. */
  function meshC324Ahead(budgetMs) {
    try {
      const C = WIN.__c324;
      if (!C || typeof C.mesh !== 'function') return 0;
      if (!(WIN.__agw && WIN.__agw.ok && WIN.__c320 && __c320.fearth && __c320.fearth.agw)) return 0;
      if (C.band == null || C.band === undefined) return 0;
      const f = WIN.__c321;
      if (!f) return 0;
      const ax = f.ax, piv = (ax === 2 || !f.piv) ? [0, 0, 0] : f.piv.slice();
      const have = c324Have();
      const ch = chSize();
      const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      const ids = [];
      for (const k of c324Keep) {
        if (have.has(k)) continue;
        const p = k.split(','), cx = +p[0], cz = +p[1];
        ids.push([Math.hypot(cx - pcx, cz - pcz), cx, cz, k]);
      }
      ids.sort((a, b) => a[0] - b[0]);
      const t0 = performance.now();
      let n = 0;
      for (const q of ids) {
        if (performance.now() - t0 > budgetMs) break;
        try { C.mesh(ax, piv, q[1], q[2], C.band); n++; } catch (e) { ERR('c324m', e); break; }
      }
      if (n) { U._holeAg = c324Horizon(); U.pref += n; }
      return performance.now() - t0;
    } catch (e) { ERR('c324a', e); return 0; }
  }
  U.meshC324 = meshC324Ahead;

  function showAgVista() {
    try {
      if (!enabled() || !isUnder()) return;
      const L = agL();
      const show = !!(L && inAgWorks() && lookingAtCity(L));
      if (!show || typeof scene === 'undefined' || !scene) return;
      scene.traverse(o => {
        if (!o || (o.name !== 'agsky' && o.name !== 'agsun')) return;
        o.visible = true;
        try { if (o.material) o.material.fog = false; } catch (_) {}
        try { if (o.parent && o.parent !== scene) o.parent.visible = true; } catch (_) {}
      });
    } catch (e) { ERR('vista', e); }
  }

  /* ---- 1) slightly larger remesh budget underground, same function object ---- */
  try {
    if (typeof rebuild === 'function' && !rebuild.__cave1403) {
      const rb = rebuild;
      const wrapped = new Proxy(rb, {
        apply(target, thisArg, args) {
          if (enabled() && isUnder()) {
            const b = args[0];
            if (b == null || b < 16) args = [16];
            U.budget = args[0];
          }
          return target.apply(thisArg, args);
        }
      });
      wrapped.__cave1403 = 1;
      rebuild = wrapped;
      try { WIN.rebuild = wrapped; } catch (_) {}
    }
  } catch (e) { ERR('rb', e); }

  /* ---- 2) cave interiors in the stream ring (and the predicted / Agartha
       corridor keep-set) are fully meshed while you are under ---- */
  try {
    if (typeof WIN.__caveCull === 'function' && !WIN.__caveCull.__cave1403) {
      const cc = WIN.__caveCull;
      WIN.__caveCull = function (cx, cz) {
        if (enabled() && isUnder()) {
          try {
            const ch = chSize();
            const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
            const R = Math.max(streamR(), 3);
            U.fullR = R;
            if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) <= R + 0.01) return null;
            if (keep.has(cx * 64 + cz)) return null;
          } catch (e) { ERR('cull', e); }
        }
        return cc.apply(this, arguments);
      };
      WIN.__caveCull.__cave1403 = 1;
    }
  } catch (e) { ERR('cc', e); }

  let wasUnder = false;
  function dirtyCulledInRing() {
    try {
      if (typeof chunkObjs === 'undefined' || !chunkObjs || typeof dirtyCh === 'undefined') return 0;
      const ch = chSize(), pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      const R = Math.max(streamR(), 3);
      let n = 0;
      for (const [id, g] of chunkObjs) {
        if (!g || !g.userData || !g.userData.cav) continue;
        const cx = Math.floor(id / 64), cz = id % 64;
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) <= R || keep.has(id)) { dirtyCh.add(id); n++; }
      }
      U.dirtied += n;
      return n;
    } catch (e) { ERR('dirty', e); return 0; }
  }
  function recullBeyond() {
    try {
      if (typeof chunkObjs === 'undefined' || !chunkObjs || typeof dirtyCh === 'undefined') return 0;
      const ch = chSize(), pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      let n = 0;
      for (const [id, g] of chunkObjs) {
        if (!g) continue;
        const cx = Math.floor(id / 64), cz = id % 64;
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > 3.05) { dirtyCh.add(id); n++; }
      }
      U.recull += n;
      return n;
    } catch (e) { ERR('recull', e); return 0; }
  }

  /* Keep predicted / Agartha-corridor meshes out of the 1.5 s cap evict. */
  try {
    const P126 = WIN.__perf1261;
    if (P126 && typeof P126.evict === 'function' && !P126.evict.__cave1403) {
      const ev = P126.evict.bind(P126);
      P126.evict = function () {
        if (!enabled() || !keep.size || typeof chunkObjs === 'undefined' || !chunkObjs) return ev();
        const parked = [];
        for (const id of keep) {
          const g = chunkObjs.get(id);
          if (!g) continue;
          let lst;
          try { lst = chunkLists.get(id); } catch (_) {}
          chunkObjs.delete(id);
          try { chunkLists.delete(id); } catch (_) {}
          parked.push([id, g, lst]);
        }
        try { return ev(); }
        finally {
          for (const [id, g, lst] of parked) {
            chunkObjs.set(id, g);
            if (lst !== undefined) try { chunkLists.set(id, lst); } catch (_) {}
          }
        }
      };
      P126.evict.__cave1403 = 1;
    }
  } catch (e) { ERR('ev', e); }

  /* ---- 3) pump remesh while walking a tunnel; recull on the way out;
       prefetch along velocity and look so the next chunks are already meshed. ---- */
  let lastPump = 0, _surfSkip1403 = 0;
  try {
    setInterval(() => {
      if (!enabled()) return;
      try {
        if (typeof started !== 'undefined' && !started) return;
        if (!wasUnder && typeof P !== 'undefined' && P && P.y > 16 && (++_surfSkip1403 % 3)) return;
        const now = performance.now();
        const under = isUnder();
        U.under = under ? 1 : 0;
        if (under && !wasUnder) { dirtyCulledInRing(); U._dirtyAt = now; }
        if (!under && wasUnder) recullBeyond();
        wasUnder = under;
        if (!under) { keep.clear(); c324Keep.clear(); U.keep = 0; U.ag = 0; U.c324 = 0; return; }
        if (!WIN.__noTpCavePerf && typeof P !== "undefined" && P.y < -4 && !inAgWorks()) { keep.clear(); c324Keep.clear(); U.keep = 0; U.ag = 0; U.c324 = 0; return; } /* GLX-TPCAVEPERF */
        collectAhead();
        if (now - (U._dirtyAt || 0) > 400) { dirtyCulledInRing(); U._dirtyAt = now; }
        /* Stop the 1.2.43 streamer unloading keep-set meshes just past the ring. */
        try {
          const ch = chSize(), R = Math.max(streamR(), 3);
          const pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
          for (const id of keep) {
            if (Math.max(Math.abs(Math.floor(id / 64) - pcx), Math.abs(id % 64 - pcz)) > R + 1.5) {
              streamT = now;
              break;
            }
          }
        } catch (_) {}
        const gap = U.ag ? 40 : 80;
        if (now - lastPump < gap) return;
        lastPump = now;
        let spent = 0;
        if (U.ag) {
          spent = meshC324Ahead(10);
          try {
            const er = typeof scene !== 'undefined' && scene && scene.getObjectByName && scene.getObjectByName('earth324');
            if (er) er.visible = true;
          } catch (_) {}
          U.pump++;
        } else if (!WIN.__noTpCavePerf && WIN.__cv1417 && typeof WIN.__cv1417.owns === 'function' && WIN.__cv1417.owns()) {
          /* GLX-TPCAVEPERF: CV1417 owns cave meshing here */
        } else {
          spent = meshAhead(6);
          const left = Math.max(6, 12 - spent);
          if (typeof rebuild === 'function' && (typeof dirtyCh === 'undefined' || dirtyCh.size)) {
            rebuild(left); U.pump++;
          }
        }
      } catch (e) { ERR('pump', e); }
    }, 50);
  } catch (e) { ERR('iv', e); }

  /* ---- 4) LAST fog / far-plane wrap: long view underground, hard clip at
       the unloaded frontier and the world edge ahead of the camera so the
       void never shows. In the Agartha entrance tunnel, the far plane
       follows the meshed corridor to the city so the view is not a locked
       black wall. Applied again onBeforeRender so later wraps (AGU's 150
       cap, C295 sky) cannot close it. ---- */
  /* Cache overworld sky/cloud plates and hide them in the Agartha works so
     the far end of the tube shows the city sky, not the glen clouds. */
  let skyHide = null, skyHideAt = 0;
  function hideOverworldSky(ag) {
    try {
      const skip = {agsky: 1, agsun: 1, earth324: 1};
      const named = {nsky: 1, planets: 1, skyDome: 1, stars: 1, sunDisc: 1, moonDisc: 1, moonHalo: 1, scenery: 1, clouds: 1};
      const now = performance.now();
      if (!skyHide || now - skyHideAt > 2000) {
        const list = [];
        const add = m => { if (m && m.isObject3D && !skip[m.name] && list.indexOf(m) < 0) list.push(m); };
        try { const S = WIN.__sky1312; if (S && S.plateMesh) add(S.plateMesh); } catch (_) {}
        try { if (WIN.__nsky && __nsky.dome) add(__nsky.dome); } catch (_) {}
        try { add(typeof skyDome !== 'undefined' && skyDome); } catch (_) {}
        try { add(typeof stars !== 'undefined' && stars); } catch (_) {}
        try { add(typeof sunDisc !== 'undefined' && sunDisc); } catch (_) {}
        try { add(typeof moonDisc !== 'undefined' && moonDisc); } catch (_) {}
        try { add(typeof moonHalo !== 'undefined' && moonHalo); } catch (_) {}
        try { add(typeof scenery !== 'undefined' && scenery); } catch (_) {}
        try {
          if (typeof clouds !== 'undefined' && clouds) {
            if (Array.isArray(clouds)) for (const c of clouds) add(c); else add(clouds);
          }
        } catch (_) {}
        if (ag && typeof scene !== 'undefined' && scene) {
          scene.traverse(o => {
            if (!o || !o.isObject3D || skip[o.name]) return;
            const n = o.name || '';
            if (named[n] || n.indexOf('cl1316') === 0 || n.indexOf('sky1312') === 0) add(o);
          });
        }
        skyHide = list; skyHideAt = now;
      }
      if (!ag) return;
      for (const m of skyHide) { try { if (m && m.name !== 'agsky' && m.name !== 'agsun') m.visible = false; } catch (_) {} }
    } catch (e) { ERR('hide', e); }
  }

  function applyFogVista() {
    try {
      if (!enabled()) return;
      /* t1417: GLX-CV1417 owns the far view in Highlands caves (no fog clip); flag __noCV1417 restores this path. */
      try { if (WIN.__cv1417 && typeof WIN.__cv1417.owns === 'function' && WIN.__cv1417.owns()) return; } catch (_) {}
      if (typeof DIM !== 'undefined' && DIM.cur && DIM.cur !== 'agartha') return;
      if (!scene || !scene.fog || scene.fog.isFogExp2) return;
      if (!isUnder()) return;
      const vf = vfBlocks();
      if (!keep.size) collectAhead();
      const L = agL();
      const vista = !!(L && inAgWorks() && lookingAtCity(L));
      const edge = edgeAhead();
      const holeIso = unloadedHorizon();
      if (vista) U._holeAg = c324Horizon();
      const hole = (vista && U._holeAg > 12 && U._holeAg < 900) ? U._holeAg : holeIso;
      U.edge = +edge.toFixed(2);
      hideOverworldSky(vista || inAgWorks());
      try { const er = scene.getObjectByName && scene.getObjectByName('earth324'); if (er) er.visible = true; } catch (_) {}
      /* Fill the deep corridor during the frame when the 50 ms pump is
         throttled (headless shot waits). Tight 6 ms slice, Agartha only. */
      if (vista || inAgWorks()) {
        if (!c324Keep.size) collectAhead();
        meshC324Ahead(6);
      }
      showAgVista();
      try {
        const hex = vista ? 0x0b0a0e : 0x0e1116;
        const col = U._dark || (U._dark = new THREE.Color(hex));
        if (col.getHex() !== hex) col.setHex(hex);
        scene.fog.color.copy(col);
        if (scene.background && scene.background.isColor) scene.background.copy(col);
      } catch (_) {}
      let far;
      if (vista) {
        /* Fog follows the meshed C324 corridor, not the underground RN=5 cap,
           so the city can appear at the far end once those slabs are drawn. */
        const hz = (U._holeAg > 12 && U._holeAg < 900) ? U._holeAg : hole;
        far = Math.min(edge - 6, hz - 8);
        if (!(far > 0) || far < 12) far = Math.max(8, Math.min(edge - 4, hz - 5, 24));
      } else {
        far = Math.min(vf - 4, edge - 6, hole - 8);
        if (!(far > 0) || far < 8) far = Math.max(6, Math.min(vf - 4, edge - 4, hole - 5, 12));
      }
      if (edge < 14) far = Math.max(6, Math.min(far, edge - 4));
      if (!vista && hole < 16) far = Math.max(6, Math.min(far, hole - 5));
      scene.fog.far = far;
      scene.fog.near = Math.max(4, far * (vista ? 0.16 : 0.28));
      U.fogF = far;
      if (typeof camera !== 'undefined' && camera && camera.isPerspectiveCamera) {
        const camFar = vista
          ? Math.max(far + 8, Math.min(far + 48, edge - 2, (U._holeAg || far) + 16))
          : Math.max(far + 6, Math.min(far + 12, edge - 2, hole - 2, vf + 8));
        if (Math.abs(camera.far - camFar) > 1) {
          camera.far = Math.max(far + 4, camFar);
          camera.updateProjectionMatrix();
        }
      }
    } catch (e) { ERR('sky', e); }
  }
  try {
    if (typeof updateSky === 'function' && !updateSky.__cave1403) {
      const us = updateSky;
      updateSky = function () {
        const r = us.apply(this, arguments);
        applyFogVista();
        return r;
      };
      updateSky.__cave1403 = 1;
      try { WIN.updateSky = updateSky; } catch (_) {}
    }
  } catch (e) { ERR('us', e); }

  /* Last draw hook: run after earlier render wraps (AGU sets fog.far = 150
     and hides agsun while deep) so the tunnel vista actually reaches the
     city, and so C298 cannot hide the city sky. */
  try {
    if (typeof renderer !== 'undefined' && renderer && renderer.render && !renderer.__cave1403ag) {
      const rr = renderer.render.bind(renderer);
      renderer.render = function (sc, cam) {
        try { if (enabled()) { showAgVista(); applyFogVista(); } } catch (e) { ERR('agv', e); }
        return rr.apply(this, arguments);
      };
      renderer.__cave1403ag = 1;
    }
  } catch (e) { ERR('rr', e); }
  try {
    if (typeof scene !== 'undefined' && scene && !scene.__cave1403obr) {
      const prev = scene.onBeforeRender;
      scene.onBeforeRender = function () {
        try { if (typeof prev === 'function') prev.apply(this, arguments); } catch (_) {}
        try { if (enabled() && isUnder()) { showAgVista(); applyFogVista(); } } catch (e) { ERR('obr', e); }
      };
      scene.__cave1403obr = 1;
    }
  } catch (e) { ERR('obr0', e); }

  /* t1417: shared with GLX-CV1417 (read-only helpers). */
  U.isUnder = isUnder; U.inAgWorks = inAgWorks; U.colsReady = colsReady; U.colsComplete = colsComplete; U.lookXZ = lookXZ;
  U.state = function () {
    return {
      on: U.on, under: U.under, budget: U.budget, pump: U.pump, dirtied: U.dirtied,
      recull: U.recull, fogF: U.fogF, edge: U.edge, hole: U.hole, fullR: U.fullR,
      err: U.err, why: U.why, vf: vfBlocks(), sr: streamR(),
      keep: U.keep, pref: U.pref, ag: U.ag, holeAg: U._holeAg || 0, c324: U.c324 || 0
    };
  };
})(typeof window !== 'undefined' ? window : this);









