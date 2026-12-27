
/* GLX-ANIPOOL (v1.2.180, Animations step 1): the third-person player pose stops making garbage.
   The approved pilot runtime (GLX-APPROVED-PILOT-1235) builds every temporary Vector3 / Quaternion /
   Euler with `new` (its V()/Q() helpers, addWorld, rotate, ik, sync), about 1,300 short-lived objects
   per rendered frame, which the phone has to garbage collect. While a pilot sync runs, this patch hands
   those `new` calls pre-made objects from a ring pool (reset every sync), then puts the real classes
   back in `finally`. clone() still makes real objects (it uses this.constructor), Three's own internals
   never look up THREE.Vector3, and the pool falls back to a real allocation if it ever runs dry.
   It also skips posing a player model nobody can see (a hidden model, or one not in any scene), e.g.
   the third-person body while you are in first person and not looking down. The pose maths, bones,
   joint names, rest pose, face, held items and guns are untouched; the old code stays as it was.
   window.__noAniPool = 1 (at any time) turns it off. Stats: window.__aniPool. */
(function aniPool(W) {
  'use strict';
  const U = W.__aniPool = {on: 0, err: null, ver: 'anipool-1', posed: 0, skipped: 0, took: 0, peak: 0, over: 0, poison: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T || !T.Vector3) return;
  const RV = T.Vector3, RQ = T.Quaternion, RE = T.Euler;
  const NV = 1024, NQ = 2048, NE = 256;
  const vp = new Array(NV), qp = new Array(NQ), ep = new Array(NE);
  for (let i = 0; i < NV; i++) vp[i] = new RV();
  for (let i = 0; i < NQ; i++) qp[i] = new RQ();
  for (let i = 0; i < NE; i++) ep[i] = new RE();
  let vi = 0, qi = 0, ei = 0, depth = 0;
  function PV(x, y, z) { if (vi < NV) { const v = vp[vi++]; v.x = x === undefined ? 0 : x; v.y = y === undefined ? 0 : y; v.z = z === undefined ? 0 : z; return v; } U.over++; return new RV(x, y, z); }
  function PQ(x, y, z, w) { if (qi < NQ) { const q = qp[qi++]; q._x = x === undefined ? 0 : x; q._y = y === undefined ? 0 : y; q._z = z === undefined ? 0 : z; q._w = w === undefined ? 1 : w; return q; } U.over++; return new RQ(x, y, z, w); }
  function PE(x, y, z, o) { if (ei < NE) { const e = ep[ei++]; e._x = x === undefined ? 0 : x; e._y = y === undefined ? 0 : y; e._z = z === undefined ? 0 : z; e._order = o === undefined ? RE.DefaultOrder : o; return e; } U.over++; return new RE(x, y, z, o); }
  // keep instanceof and the static helpers (Quaternion.slerpFlat, Euler.DefaultOrder, ...) working while swapped
  for (const [P, R] of [[PV, RV], [PQ, RQ], [PE, RE]]) {
    P.prototype = R.prototype;
    for (const k of Object.getOwnPropertyNames(R)) { if (k === 'prototype' || k === 'length' || k === 'name' || k === 'caller' || k === 'arguments') continue; try { Object.defineProperty(P, k, Object.getOwnPropertyDescriptor(R, k)); } catch (_) {} }
  }
  const NANP = () => { for (let i = 0; i < vi; i++) vp[i].set(NaN, NaN, NaN); for (let i = 0; i < qi; i++) { const q = qp[i]; q._x = q._y = q._z = q._w = NaN; } for (let i = 0; i < ei; i++) { const e = ep[i]; e._x = e._y = e._z = NaN; } };
  function shown(m) { for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; }
  function wrap(prior) {
    const w = function (model) {
      if (W.__noAniPool) { U.on = 0; return prior.apply(this, arguments); }
      U.on = 1;
      if (depth === 0 && model && !shown(model)) { U.skipped++; return; }
      if (depth === 0) { vi = qi = ei = 0; T.Vector3 = PV; T.Quaternion = PQ; T.Euler = PE; }
      depth++;
      try { return prior.apply(this, arguments); }
      finally {
        depth--;
        if (depth === 0) {
          T.Vector3 = RV; T.Quaternion = RQ; T.Euler = RE;
          U.took = vi + qi + ei; if (U.took > U.peak) U.peak = U.took; U.posed++;
          if (U.poison) NANP();   // lab check: anything that kept a pooled object turns NaN and shows up
        }
      }
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };   // a second copy of this layer lower in the chain (another module re-wrapped on top) just passes through
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}   // keep other modules' markers (mdlFace, mdlHair, ...)
    g.aniPool = true; g.aniFlags = Object.assign({}, prior.aniFlags, {pool: 1}); return g;
  }
  function install() {
    const P = W.__pilot1235;
    if (!P || typeof P.sync !== 'function') return false;
    if (P.sync.aniFlags && P.sync.aniFlags.pool) return true;
    // stay outermost: if a later patch (e.g. MDLFACE) wraps sync after us, re-wrap on top of it
    P.sync = wrap(P.sync); return true;
  }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P = W.__pilot1235; if (P && P.sync && !(P.sync.aniFlags && P.sync.aniFlags.pool)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
