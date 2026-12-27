
/* ===================== GLX-MAP1430 (t1430): NEW AND RESET WORLDS USE THE t1290 UK MAP, WITH DEEP CAVES. Column fill uses the C341.hT0
   heights from the 1.2.99–1.2.107 UK (the REAL TERRAIN on the t1290 sheet), not later MC1327 hills and not the old g9height land past
   the spawn disc. The four open deep layers under the UK (GLX-V1217, down to y -237) are armed as soon as the world is a big UK map,
   so you can go deep before background generate finishes. 1.2.152 local caves, spawn disc skip, and later full C274 are unchanged.
   Off: window.__noMap1430 = 1. ===================== */
(function map1430(WIN) {
  const U = WIN.__map1430 = {err: null, ht: 0, deep: 0, mcOff: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  if (WIN.__noMap1430) { U.err = 'flag'; return; }
  const dimOK = () => { try { return !(typeof DIM !== 'undefined' && DIM && DIM.cur); } catch (_) { return true; } };
  const htFn = () => {
    const A = WIN.__c341;
    if (!A) return null;
    if (typeof A.hT0 === 'function') return A.hT0;
    if (typeof A.hT === 'function') return A.hT;
    return null;
  };
  const applyH = (gh, x, z) => {
    const ht = htFn();
    if (!ht) return gh(x, z);
    const h = ht(x, z), g = h[0] | 0;
    const sea = (typeof SEA === 'number' ? SEA : 31);
    const capH = (typeof H === 'number' ? H : 90) - 2;
    const top = Math.max(2, Math.min(capH, sea + g - 1));
    const r = gh(x, z);
    r.h = top;
    r.loch = g <= 0;
    if (g <= 2 && h[2] != null && h[2] < 0.62) r.sand = 1;
    return r;
  };
  const hookHeight = () => {
    try {
      if (typeof g9height !== 'function' || g9height.__map1430) return !!(typeof g9height === 'function' && g9height.__map1430);
      const gh = g9height;
      const wrap = function (x, z) {
        try { return applyH(gh, x, z); } catch (_) { return gh(x, z); }
      };
      wrap.__map1430 = 1;
      wrap.__map1430base = gh;
      g9height = wrap;
      U.ht++;
      return true;
    } catch (e) { ERR('ht', e); return false; }
  };

  /* Keep later Minecraft-style heights from replacing the t1290 UK shape. Original MC.elig is unchanged behind the flag. */
  try {
    const armMC = () => {
      const M = WIN.__v1308 && __v1308.mc;
      if (!M || typeof M.elig !== 'function' || M.elig.__map1430) return !!(M && M.elig && M.elig.__map1430);
      const e0 = M.elig;
      const wrap = function () { if (!WIN.__noMap1430) return false; return e0.apply(this, arguments); };
      wrap.__map1430 = 1;
      M.elig = wrap;
      U.mcOff++;
      return true;
    };
    if (!armMC()) { const t = setInterval(() => { if (armMC()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  } catch (e) { ERR('mc', e); }

  /* Deep layers (V1217) must be on while you walk in, not only after generate() finishes. */
  const armDeep = () => {
    try {
      const V = WIN.__v1217;
      if (!V) return 0;
      if (typeof W !== 'number' || W < 600) return 0;
      if (typeof cityGen !== 'undefined' && cityGen) return 0;
      if (!dimOK()) return 0;
      if (!V.dl) { V.dl = true; U.deep++; }
      return 1;
    } catch (e) { ERR('deep', e); return 0; }
  };

  try {
    const gen = generate;
    generate = function () {
      try {
        if (!WIN.__noMap1430 && dimOK()) {
          try { if (WIN.__v1308 && typeof __v1308.preScot === 'function') __v1308.preScot(); } catch (e) { ERR('preScot', e); }
          hookHeight();
          armDeep();
        }
      } catch (e) { ERR('gen', e); }
      return gen.apply(this, arguments);
    };
  } catch (e) { ERR('gen0', e); }

  try {
    const ew = enterWorld;
    enterWorld = function (save) {
      const r = ew.apply(this, arguments);
      try { if (!save) armDeep(); } catch (e) { ERR('ew', e); }
      return r;
    };
  } catch (e) { ERR('ew0', e); }

  setInterval(() => { try { armDeep(); hookHeight(); } catch (_) {} }, 800);
})(typeof window !== 'undefined' ? window : this);
