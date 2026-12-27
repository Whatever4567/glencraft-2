
/* ===================== GLX-CAVE1427 (t1427): caves and the current Highlands
   map are there when you start walking a new or reset world, not minutes later.
   Quick Resume still lets you in early, but the visible ring around spawn is
   carved first. The rest of the glen gets the same caves as soon as the land is
   finished. Reset world uses the current 2x map. Older worlds that never got
   caves get one carve into untouched natural ground only (anything you placed
   is left alone). Off: window.__noCave1427 = 1. ===================== */
(function cave1427(WIN) {
  const U = WIN.__cave1427 = {err: null, local: 0, full: 0, resume: 0, want: 0, kick: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  if (WIN.__noCave1427) { U.err = 'flag'; return; }
  const qa = () => { try { return /(?:\?|&)qa=/.test(location.search || ''); } catch (_) { return false; } };
  const onH = () => { try { return !!(WIN.__g89 && __g89()); } catch (_) { return false; } };

  /* New / reset survival: always request the current 2x sculpted Highlands.
     (createGo already does this; Reset world and other enterWorld(null) paths did not.) */
  try {
    const ew = enterWorld;
    enterWorld = function (save) {
      try {
        if (!qa() && !save && typeof current !== 'undefined' && current && current.mode !== 'creative') {
          if (WIN.__v1308) { WIN.__v1308.want = 1; U.want++; }
        }
      } catch (e) { ERR('ew', e); }
      return ew.apply(this, arguments);
    };
  } catch (e) { ERR('ew0', e); }

  /* Carve the spawn ring after the disc is filled, still on the loading
     screen, before control is handed over. */
  function carveLocal() {
    try {
      const C = WIN.__c274;
      if (!C || typeof C.carveAround !== 'function') return 0;
      if (!onH()) return 0;
      if (C.localMs) return C.localMs;
      let sx, sz, R = 120;
      try {
        const Q = WIN.__qr1398;
        const sp = (Q && Q.officialXZ && Q.officialXZ()) || (WIN.__v1308 && __v1308.spawn) || (typeof g9spawn !== 'undefined' && g9spawn);
        if (sp) { sx = (sp[0] != null ? sp[0] : sp.x) | 0; sz = (sp[2] != null ? sp[2] : (sp[1] != null ? sp[1] : sp.z)) | 0; }
        const ch = (typeof CH === 'number' && CH) || 26;
        let sr = 4; try { if (typeof streamRadius === 'function') sr = Math.max(sr, streamRadius() | 0); } catch (_) {}
        R = Math.max(88, (sr + 2) * ch);
      } catch (_) {}
      if (sx == null || sz == null) return 0;
      try {
        const Q = WIN.__qr1398 || (WIN.__qr1398 = {});
        Q.discSX = sx; Q.discSZ = sz; Q.discR = R;
        Q.inDisc = function (x, z) { return Math.max(Math.abs((x | 0) - sx), Math.abs((z | 0) - sz)) <= R; };
      } catch (_) {}
      const n = C.carveAround(sx, sz, R);
      U.local++; U.localN = n; U.localAt = [sx, sz, R];
      return n;
    } catch (e) { ERR('local', e); return 0; }
  }

  try {
    const hook = () => {
      const Q = WIN.__qr1398;
      if (!Q || typeof Q.fillSpawnDisc !== 'function' || Q.fillSpawnDisc.__cave1427) return !!Q;
      const fd = Q.fillSpawnDisc;
      Q.fillSpawnDisc = function (ctx) {
        const GL = WIN.__glenLoad;
        const res = GL && GL._qrEnterResolve;
        if (typeof res === 'function' && !res.__cave1427) {
          const wrap = function () {
            try { carveLocal(); } catch (e) { ERR('pre', e); }
            try { if (GL._qrEnterResolve === wrap) GL._qrEnterResolve = res; } catch (_) {}
            return res.apply(this, arguments);
          };
          wrap.__cave1427 = 1;
          GL._qrEnterResolve = wrap;
        }
        /* Lay the current sculpted Highlands (V1308 / t1327–t1356 hT) in the
           spawn disc, after growing to H=128, so a new world does not open
           on the older g9height hills. Flag: __noCave1427. */
        let gh = null;
        try {
          try { if (WIN.__v1308 && typeof __v1308.preScot === 'function') __v1308.preScot(); } catch (e) { ERR('preScot', e); }
          const A = WIN.__c341, V = WIN.__v1308;
          if (A && (typeof A.hT0 === 'function' || typeof A.hT === 'function') && V && V.isScaled && V.isScaled()) {
            gh = g9height;
            g9height = function (x, z) {
              try {
                const ht = (!window.__noMap1430 && typeof A.hT0 === 'function') ? A.hT0 : A.hT;
                const h = ht(x, z), g = h[0] | 0;
                const sea = (typeof SEA === 'number' ? SEA : 31);
                const capH = (typeof H === 'number' ? H : 90) - 2;
                const top = Math.max(2, Math.min(capH, sea + g - 1));
                const r = gh(x, z);
                r.h = top;
                r.loch = g <= 0;
                if (g <= 2 && h[2] != null && h[2] < 0.62) r.sand = 1;
                return r;
              } catch (_) { return gh(x, z); }
            };
            U.map = (U.map || 0) + 1;
          }
          try {
            const sp = (Q.officialXZ && Q.officialXZ()) || (V && V.spawn) || (typeof g9spawn !== 'undefined' && g9spawn);
            if (sp) {
              const sx = (sp[0] != null ? sp[0] : sp.x) | 0;
              const sz = (sp[2] != null ? sp[2] : (sp[1] != null ? sp[1] : sp.z)) | 0;
              const ch = (typeof CH === 'number' && CH) || 26;
              let sr = 4; try { if (typeof streamRadius === 'function') sr = Math.max(sr, streamRadius() | 0); } catch (_) {}
              const R = Math.max(88, (sr + 2) * ch);
              Q.discSX = sx; Q.discSZ = sz; Q.discR = R;
              Q.inDisc = function (x, z) { return Math.max(Math.abs((x | 0) - sx), Math.abs((z | 0) - sz)) <= R; };
            }
          } catch (_) {}
        } catch (e) { ERR('map', e); }
        try { return fd.apply(this, arguments); }
        finally { if (gh) try { g9height = gh; } catch (_) {} }
      };
      Q.fillSpawnDisc.__cave1427 = 1;
      return true;
    };
    if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  } catch (e) { ERR('qr', e); }

  /* Remember that this world has the current caves, so a mid-load save
     can still resume a missing carve on the next open. */
  try {
    const se = serialize;
    serialize = function () {
      const d = se.apply(this, arguments);
      try {
        const C = WIN.__c274;
        if (d && !d.dim && C && (C.ms > 0 || C.localMs > 0)) d.c274 = {v: C.ms > 0 ? 1 : 0, ms: C.ms || 0, local: C.localMs || 0, worms: C.worms || 0, halls: C.halls || 0, ravines: C.ravines || 0, holes: C.holes || 0};
      } catch (e) { ERR('ser', e); }
      return d;
    };
  } catch (e) { ERR('ser0', e); }

  try {
    const ap = applySave;
    applySave = function (d) {
      const r = ap.apply(this, arguments);
      try {
        if (d && !d.dim) U.need = !(d.c274 && d.c274.v === 1);
      } catch (_) {}
      return r;
    };
  } catch (e) { ERR('ap', e); }

  /* Existing Highlands world with no cave marker: one carve, natural blocks only. */
  setInterval(() => {
    try {
      if (U.need !== true) return;
      if (typeof started === 'undefined' || !started) return;
      if (typeof DIM !== 'undefined' && (DIM.cur || DIM.busy)) return;
      const L = WIN.__glenLoad;
      if (L && (L.held || L._softHold || L._inPosts1415 || L._deferPosts || !L.genDone)) return;
      const C = WIN.__c274;
      if (!C || typeof C.run !== 'function' || !onH()) { U.need = false; return; }
      if (C.ms > 0) { U.need = false; return; }
      U.need = false;
      U.resume++;
      try { C.run({noYield: 1, reset: 1}); } catch (e) { ERR('resume', e); }
    } catch (e) { ERR('tick', e); }
  }, 1200);

  /* Start the Scotland reshape as soon as GEN9 has filled the land, not after
     the cave post chain. Full C274 waits so it carves the sculpted ground. */
  const kickScot = () => {
    const A = WIN.__c341, L = WIN.__glenLoad;
    if (!A || A.done || A.busy || typeof A.migrate !== 'function') return 0;
    if (typeof started === 'undefined' || !started) return 0;
    if (typeof DIM !== 'undefined' && DIM && (DIM.cur || DIM.busy)) return 0;
    if (L && (!L.genDone || L._g9)) return 0;
    U.kick++;
    A.migrate();
    return 1;
  };
  try {
    const L = WIN.__glenLoad;
    if (L && typeof L.runDeferredPosts === 'function' && !L.runDeferredPosts.__cave1427) {
      const rd = L.runDeferredPosts;
      L.runDeferredPosts = async function () {
        try { kickScot(); } catch (e) { ERR('kick0', e); }
        const r = await rd.apply(this, arguments);
        try { kickScot(); } catch (e) { ERR('kick', e); }
        return r;
      };
      L.runDeferredPosts.__cave1427 = 1;
    }
  } catch (e) { ERR('rd', e); }
  try {
    const hookRun = () => {
      const C = WIN.__c274;
      if (!C || typeof C.run !== 'function' || C.run.__cave1427s) return !!(C && C.run);
      const r0 = C.run;
      C.run = function (opts) {
        try {
          if (!WIN.__noCave1427 && !(opts && (opts.box || C.box))) {
            const A = WIN.__c341, V = WIN.__v1308;
            if (A && !A.done && V && V.isScaled && V.isScaled()) {
              U.waitScot = (U.waitScot || 0) + 1;
              const L = WIN.__glenLoad;
              if (L && L.YIELD && !(opts && opts.noYield)) throw L.YIELD;
              return 0;
            }
          }
        } catch (e) {
          if (WIN.__glenLoad && __glenLoad.isYield && __glenLoad.isYield(e)) throw e;
          ERR('wait', e);
        }
        return r0.apply(this, arguments);
      };
      C.run.__cave1427s = 1;
      return true;
    };
    if (!hookRun()) { const t = setInterval(() => { if (hookRun()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  } catch (e) { ERR('runw', e); }
  setInterval(() => {
    try {
      kickScot();
      const C = WIN.__c274, A = WIN.__c341, L = WIN.__glenLoad;
      if (!C || typeof C.run !== 'function' || C.ms > 0) return;
      if (A && !A.done) return;
      if (L && (L.held || !L.genDone)) return;
      if (!U.waitScot) return;
      U.waitScot = 0;
      C.run({reset: 1});
    } catch (e) { ERR('tick2', e); }
  }, 400);
})(typeof window !== 'undefined' ? window : this);
