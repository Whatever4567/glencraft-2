
/* GLX-ANISWIM (v1.2.184, Animations step 3): third-person swimming is a real breaststroke again.
   Before: three older third-person swim layers wrote the same arm/leg controls every frame (breaststroke,
   front crawl, then butterfly + dolphin kick, which won), and the third-person move code (__tpa) ran after
   them, saw "not on the ground" and pulled the body into its mid-air tuck and moved it back to standing
   height. Now, while you swim in deep water in third person, this layer runs right before the pose and
   drives a symmetric breaststroke from one smooth cycle: glide with arms forward, out-sweep, in-sweep with
   high elbows and a breath (head lifts), then the hands shoot forward while the legs do a frog kick (knees
   bend, kick out inside the kilt-safe hip limit, snap together into the glide). Treading water (no input)
   is a slow sculling version of the same. The plank body angle and "swim up when you look up" come from the
   existing swim code (kept), and the body is put back at the height that code chose. An arm that holds a
   gun keeps its grip, and held items stay in the hand. First person: the existing breaststroke arms get a
   short smoothing so the stroke no longer jerks at the start of the sweep and the recovery.
   Allocation-free. window.__noAniSwim = 1 (at any time) turns it off. Stats: window.__aniSwim. */
(function aniSwim(W) {
  'use strict';
  const gunHeld = () => { try { return typeof GUN !== 'undefined' && !!GUN[selId]; } catch (_) { return false; } };
  const U = W.__aniSwim = {on: 0, err: null, ver: 'aniswim-1', c: 0, k: 0, m: 0, frames: 0, fp: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const TAU = Math.PI * 2, off = () => !!W.__noAniSwim;
  const sm = t => t * t * t * (t * (t * 6 - 15) + 10);            // smootherstep (C2)
  // periodic key poses over the cycle c in [0,1): [c, armX, armZ(out), elbow, thighX, thighZ(out), knee, breath]
  const K = [
    [0.00, -2.95, 0.12, -0.05, 0.02, 0.02, 0.05, 0.0],   // glide: arms forward, legs together
    [0.18, -2.80, 0.30, -0.10, 0.00, 0.03, 0.08, 0.0],
    [0.40, -2.35, 1.05, -0.35, 0.00, 0.05, 0.10, 0.3],   // out-sweep end: arms wide
    [0.58, -1.25, 0.55, -1.65, -0.20, 0.12, 0.70, 1.0],  // in-sweep end: hands under the chest, high elbows, breath
    [0.72, -2.10, 0.20, -1.05, -0.48, 0.24, 1.55, 0.6],  // recovery: hands go forward, knees drawn up and out
    [0.86, -2.85, 0.12, -0.25, 0.08, 0.24, 0.35, 0.1],   // kick: legs extend and whip out
    [0.95, -2.95, 0.12, -0.08, 0.04, 0.04, 0.08, 0.0]    // legs snap together into the glide
  ];
  const out = new Float64Array(8);
  function sample(c) {
    let i = K.length - 1; for (let j = 0; j < K.length; j++) if (K[j][0] <= c) i = j;
    const a = K[i], b = K[(i + 1) % K.length], c1 = b[0] + (i + 1 >= K.length ? 1 : 0), t = sm((c - a[0]) / (c1 - a[0]));
    for (let n = 1; n < 8; n++) out[n] = a[n] + (b[n] - a[n]) * t; return out;
  }
  const S = {c: 0, k: 0, m: 0, last: 0, snap: false, px: 0, py: 0, pz: 0};
  function inWater() { try { return !!W.swimDeep && !(typeof dead !== 'undefined' && dead) && !!camMode; } catch (_) { return false; } }
  function moving() { try { return !!(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || (typeof touchMove !== 'undefined' && touchMove && (Math.abs(touchMove.x || 0) + Math.abs(touchMove.y || 0)) > 0.1) || (typeof tjx !== 'undefined' && Math.abs(tjx) + Math.abs(tjy) > 0.1)); } catch (_) { return false; } }
  // remember where the swim layers put the body (before __tpa moves it)
  function afterWorldModel() {
    if (off() || !inWater()) { S.snap = false; return; }
    try { const m = worldModel; if (!m) return; S.px = m.position.x; S.py = m.position.y; S.pz = m.position.z; S.snap = true; } catch (_) {}
  }
  function prePose(m) {
    const now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - (S.last || now))); S.last = now;
    const water = inWater(); S.k += ((water ? 1 : 0) - S.k) * Math.min(1, dt * 4); if (S.k < 0.01) { U.on = 0; return; }
    const mv = water && moving(); S.m += ((mv ? 1 : 0) - S.m) * Math.min(1, dt * 2.5);
    let fast = false; try { fast = !!W.__swimFast || !!sprinting; } catch (_) {}
    S.c = (S.c + dt * (S.m > 0.5 ? (fast ? 1.05 : 0.8) : 0.45)) % 1;
    U.on = 1; U.frames++; U.c = +S.c.toFixed(3); U.k = +S.k.toFixed(2); U.m = +S.m.toFixed(2);
    const u = m.userData, k = S.k, amp = 0.35 + 0.65 * S.m, p = sample(S.c);
    for (let i = 0; i < 2; i++) {
      const sg = i ? 1 : -1, a = u.arms[i], leg = u.legs[i];
      if (a && !a.userData.pilotTarget && !gunHeld()) {   // gun holds keep their own arms
        let held = false; try { held = i === 1 && typeof heldMesh3p !== 'undefined' && !!heldMesh3p; } catch (_) {}
        const tx = -1.6 + (p[1] + 1.6) * amp, tz = sg * (0.12 + (p[2] - 0.12) * amp) * (held ? 0.7 : 1);
        a.rotation.x += (tx - a.rotation.x) * k; a.rotation.y += (0 - a.rotation.y) * k; a.rotation.z += (tz - a.rotation.z) * k;
        const el = a.userData.el; if (el) { el.rotation.x += (p[3] * amp - el.rotation.x) * k; el.rotation.y *= 1 - k; el.rotation.z *= 1 - k; }
      }
      if (leg) { leg.rotation.x += (p[4] * amp - leg.rotation.x) * k; leg.rotation.z += (sg * p[5] * amp - leg.rotation.z) * k; const kn = leg.userData.kn; if (kn) kn.rotation.x += (p[6] * amp - kn.rotation.x) * k; }
    }
    if (u.torso) { u.torso.rotation.x *= 1 - k; u.torso.rotation.y *= 1 - k; }
    if (u.head) { const hx = -0.65 - 0.3 * p[7] * S.m; u.head.rotation.x += (hx - u.head.rotation.x) * k; }
    if (S.snap) { m.position.x += (S.px - m.position.x) * k; m.position.y += (S.py - m.position.y) * k; m.position.z += (S.pz - m.position.z) * k; }
  }
  // first person: smooth the old breaststroke arms (velocity kinks at 35% / 75% of their cycle)
  let fpG = null; const fpF = [];
  function fpSmooth(dt) {
    if (off()) return;
    try {
      if (!fpG) { for (const c of camera.children) if (c.isGroup && c.children.length === 2 && c.children.every(q => q.userData && (q.userData.s === 1 || q.userData.s === -1))) { fpG = c; break; } if (!fpG) return;
        for (const a of fpG.children) fpF.push({a, p: a.position.clone(), r: a.rotation.clone(), init: false}); }
      if (!fpG.visible) { for (const f of fpF) f.init = false; return; }
      const kk = 1 - Math.exp(-(dt > 0 ? Math.min(0.1, dt) : 0.016) / 0.07); U.fp++;
      for (const f of fpF) { const a = f.a; if (!f.init) { f.p.copy(a.position); f.r.copy(a.rotation); f.init = true; continue; }
        f.p.x += (a.position.x - f.p.x) * kk; f.p.y += (a.position.y - f.p.y) * kk; f.p.z += (a.position.z - f.p.z) * kk;
        f.r.x += (a.rotation.x - f.r.x) * kk; f.r.y += (a.rotation.y - f.r.y) * kk; f.r.z += (a.rotation.z - f.r.z) * kk;
        a.position.copy(f.p); a.rotation.set(f.r.x, f.r.y, f.r.z); }
    } catch (e) { ERR('fp', e); }
  }
  function isWorld(m) { try { return typeof worldModel !== 'undefined' && m === worldModel; } catch (_) { return false; } }
  function wrap(prior) {
    const w = function (model) {
      if (!off() && !gunHeld() && isWorld(model) && model.userData && model.userData.pilot) { try { prePose(model); } catch (e) { ERR('pre', e); } }
      return prior.apply(this, arguments);
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };   // a second copy of this layer lower in the chain (another module re-wrapped on top) just passes through
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}   // keep other modules' markers (mdlFace, mdlHair, ...)
    g.aniFlags = Object.assign({}, prior.aniFlags, {swim: 1}); return g;
  }
  let lastT = performance.now();
  function install() {
    const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return false;
    if (!(P1.sync.aniFlags && P1.sync.aniFlags.swim)) P1.sync = wrap(P1.sync);
    if (typeof updateWorldModel === 'function' && !updateWorldModel.aniSwim) { const uw = updateWorldModel; updateWorldModel = function () { const r = uw.apply(this, arguments); try { afterWorldModel(); } catch (e) { ERR('uwm', e); } return r; }; updateWorldModel.aniSwim = 1; }
    if (typeof updatePlayer === 'function' && !updatePlayer.aniSwim) { const up = updatePlayer; updatePlayer = function () { const r = up.apply(this, arguments); try { const n = performance.now(); fpSmooth((n - lastT) / 1000); lastT = n; } catch (e) { ERR('up', e); } return r; }; updatePlayer.aniSwim = 1; }
    return true;
  }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P1 = W.__pilot1235; if (P1 && P1.sync && !(P1.sync.aniFlags && P1.sync.aniFlags.swim)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
