
/* ===================== GLX-YP1410 (t1410, v1.2.148): caves, ravines and sinkholes are back on new worlds.
   The loader fix is in stop() above (a pending deferred-post yield is resolved instead of dropped), so the post chain that
   carves the Highlands caves (C274) runs to the end again, as it did up to 1.2.119. Once that chain finishes, a late post can
   put the spawn back on the x 666 projection; re-pin the 1.2.144 spawn (only if it is on that default, nothing is moved
   otherwise, no blocks change). Off switch: window.__noYP1410 = 1. ===================== */
(function yp1410(WIN) {
  const U = WIN.__yp1410 = {err: null, posts: 0, repin: 0};
  try {
    if (WIN.__noYP1410) return;
    const L = WIN.__glenLoad;
    if (!L || typeof L.runDeferredPosts !== 'function') { U.err = 'no loader'; return; }
    /* The deferred chain resumes through the outer generate on every slice, and the 1.2.120+ wrappers reset their
       "built once after the land is final" flags on every call (hamlets g1340v, pool rooms cave1366v). Before this fix the
       chain stalled early so they were built once; now that it runs to the end they would be rebuilt again and again as the
       land changes (pool room box poking out at spawn). Keep those flags across resumed slices so each is built once, as in 1.2.147. */
    const KEEP = ['g1340v', 'cave1366v'];
    const gen0 = generate;
    generate = function () {
      let saved = null;
      try { if (L._softHold && L.genDone && typeof current !== 'undefined' && current) { saved = {}; for (const k of KEEP) saved[k] = current[k]; } } catch (_) { saved = null; }
      try { return gen0.apply(this, arguments); }
      finally { if (saved) try { for (const k of KEEP) if (saved[k] !== undefined) current[k] = saved[k]; U.kept = (U.kept || 0) + 1; } catch (_) {} }
    };
    const rd = L.runDeferredPosts;
    L.runDeferredPosts = async function () {
      const r = await rd.apply(this, arguments);
      U.posts++;
      try {
        const Q = WIN.__qr1398, sp = (WIN.__v1308 && __v1308.spawn) || (typeof g9spawn !== 'undefined' && g9spawn);
        if (Q && Q.pinOfficialSpawn && Q.isDefault666 && sp && Q.isDefault666(sp[0], sp[2])) { if (Q.pinOfficialSpawn()) U.repin++; }
      } catch (e) { if (!U.err) U.err = 'pin ' + String(e).slice(0, 160); }
      return r;
    };
  } catch (e) { U.err = String(e).slice(0, 200); }
})(typeof window !== 'undefined' ? window : this);
