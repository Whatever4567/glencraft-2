
/* GLX-ANIHLIDLE (Animations, draft for the v5.1 Highlander; no version bump): a relaxed, realistic standing idle.
   Third person only, added on top of the finished pose, wrapped on __pilot1235.sync after GLX-ANIIDLE (so it must sit after that script block).
   The pose (see idle_spec.json, generated into the tables below by build_js.py):
   - weight on the right leg: hips slide ~2 cm over it and the left hip drops ~3 deg, that leg stays near straight, the left knee is soft and a
     little forward, the left foot sits ~6 cm forward and turns out ~11 deg, the right foot turns out ~4 deg. Both feet stay exactly where they
     stand (two-bone leg IK, same maths as GLX-ANIIDLE), soles keep their orientation.
   - chest/shoulders counter-tilt (S-curve), shoulders dropped and rolled slightly forward, arms come in from the 21 deg A-pose to hang about
     8-10 deg from the body, elbows bent ~20 deg, head settled a touch forward and level.
   - breathing: chest + collarbones rise ~1 deg on a 4 s cycle; very slow sway on an 8 s loop (everything is a whole number of cycles per 8 s, so it
     loops without a seam).
   - head follows the eyes ~30% (same read-only rule as GLX-ANIIDLE, whose head/weight-shift layer this one stands in for while it is active).
   When it runs: third person, on the ground, no gun, not swimming/crouching/hurt/dead, not moving, not aiming, not mining/punching/switching.
   It fades in over ~0.3 s once you have stopped and drops to nothing instantly the moment any of that stops being true. An arm that holds an item
   (item grip target, or the right arm with a held 3rd-person item) is left alone.
   While it is active it sets window.__noAniIdle = 1 so GLX-ANIIDLE's own random weight shift does not fight it (it clears it again, only if it
   set it, as soon as the player moves). window.__hlIdleCfg = {takeOver: false} keeps both layers running instead.
   Allocation-free per frame: cached bone refs, preallocated vectors, no scene.traverse. Kill switch: ?noHlIdle=1 in the address, or
   window.__noHlIdle = true at any time (fully off, nothing left behind: the game resets every bone each frame). Stats: window.__hlIdle. */
(function aniHlIdle(W) {
  'use strict';
  const U = W.__hlIdle = {on: 0, err: null, ver: 'hlidle-1', w: 0, t: 0, ik: 0, why: '', frames: 0, ms: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  try { if (typeof location !== 'undefined' && /[?&]noHlIdle=(1|true|yes)?(&|#|$)/.test(location.search || '')) W.__noHlIdle = true; } catch (_) {}
  const off = () => !!W.__noHlIdle;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // ---- generated from idle_spec.json by build_js.py (do not hand-edit) ----
  const LOOP = 8, FADE_IN = 0.3;
  const CH_BASE = [0,-0.022,-0.005,-3.2,-2.5,2,1.2,2.4,1.6,0.8,-1.5,1.5,-2,2,-2,-1,-3,-2,-10,-8,-1,-4,0,0,0,0,1.6,0.01,0.06,11,0,0,-4];   // zero pel_x pel_y pel_roll pel_yaw sp1_roll sp1_yaw sp2_roll sp2_yaw sp2_pitch clL_roll clR_roll clL_yaw clR_yaw uaL_roll uaR_roll uaL_pitch uaR_pitch faL_pitch faR_pitch faL_roll faR_roll neck_pitch neck_roll head_roll head_yaw head_pitch fL_dx fL_dz fL_yaw fR_dx fR_dz fR_yaw
  const TM_CH = [1,2,3,4,5,7,8,9,10,11,14,15,16,16,17,17,18,19,25,26], TM_K = [1,2,1,1,1,1,1,2,2,2,1,1,1,2,1,2,1,1,1,1], TM_AMP = [0.003,0.0008,0.35,0.4,0.2,0.25,0.5,-0.5,0.8,-0.8,0.4,0.4,0.4,0.2,0.4,0.2,0.8,0.8,1.4,0.7], TM_PH = [0,0.25,0.1,0.3,0.1,0.15,0.4,0,0,0,0.2,0.45,0,0.1,0.5,0.1,0.1,0.6,0.55,0.1];
  const OP_KIND = [1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], OP_AX = [0,1,2,1,2,1,2,1,0,0,2,2,1,0,2,1,2,1,2,0,2,0,0,2,0,2], OP_CH = [1,2,3,4,5,6,7,8,9,22,23,24,25,26,10,12,11,13,14,16,15,17,18,20,19,21], OP_GRP = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,2,2,1,1,2,2];
  const OP_BONE = ['pelvis','pelvis','pelvis','pelvis','spine.001','spine.001','spine.002','spine.002','spine.002','neck','neck','head','head','head','clavicle.L','clavicle.L','clavicle.R','clavicle.R','upper_arm.L','upper_arm.L','upper_arm.R','upper_arm.R','forearm.L','forearm.L','forearm.R','forearm.R'];
  const IK_DX = [27,30], IK_DZ = [28,31], IK_YAW = [29,32], IK_HX = [0.2,-0.1], IK_HZ = [1,1];   // [left foot, right foot]
  const NCH = CH_BASE.length, NOP = OP_KIND.length, TAU = 6.283185307179586;
  const CV = new Float64Array(NCH);                                         // channel values for this frame
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), v6 = new T.Vector3(), v7 = new T.Vector3();
  const AX = new T.Vector3(), AY = new T.Vector3(), AZ = new T.Vector3(), AXES = [AX, AY, AZ];
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), qm = new T.Quaternion();
  const FT = [new T.Vector3(), new T.Vector3()], FQ = [new T.Quaternion(), new T.Quaternion()];   // [0] = left foot, [1] = right foot
  const S = {last: 0, lastF: -1, w: 0, clock: 0, hx: 0, hy: 0, own: 0, scale: 0};
  function setWorldQ(b, wq) { b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(wq)); }
  function rotWorld(b, axis, ang) { q1.setFromAxisAngle(axis, ang); b.getWorldQuaternion(q2); q1.multiply(q2); setWorldQ(b, q1); }
  function rotateToward(b, from, to) { q1.setFromUnitVectors(from, to); b.getWorldQuaternion(q2); q1.multiply(q2); setWorldQ(b, q1); }
  function legIK(th, sh, ft, tgt, fq, hx, hz) {   // two-bone: thigh + shin reach the target ankle, knee bends toward the hint, sole keeps fq
    th.getWorldPosition(v1); sh.getWorldPosition(v2); ft.getWorldPosition(v3);
    const L1 = v1.distanceTo(v2), L2 = v2.distanceTo(v3), d = v4.subVectors(tgt, v1), dist = d.length();
    const D = clamp(dist, Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.998); d.normalize();
    v5.set(0, 0, 0).addScaledVector(AX, hx).addScaledVector(AZ, hz); v5.addScaledVector(d, -v5.dot(d)).normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
    v6.copy(v5).multiplyScalar(L1 * sa).addScaledVector(d, L1 * ca).add(v1);     // new knee
    v5.subVectors(v2, v1).normalize(); v6.sub(v1).normalize(); rotateToward(th, v5, v6);
    sh.getWorldPosition(v2); ft.getWorldPosition(v3); v5.subVectors(v3, v2).normalize(); v6.subVectors(tgt, v2).normalize(); rotateToward(sh, v5, v6);
    setWorldQ(ft, fq); U.ik++;
  }
  function cache(r) {   // once per rig: bone refs
    const c = r.hlIdle = {ok: 0, bone: [], th: [null, null], sh: [null, null], ft: [null, null], pel: null, head: null, touch: []};
    for (let i = 0; i < NOP; i++) { const b = r.bone(OP_BONE[i]); if (!b) return c; c.bone.push(b); }
    const g = n => r.bone(n);
    c.th[0] = g('thigh.L'); c.th[1] = g('thigh.R'); c.sh[0] = g('shin.L'); c.sh[1] = g('shin.R'); c.ft[0] = g('foot.L'); c.ft[1] = g('foot.R');
    c.pel = g('pelvis'); c.head = g('head');
    for (let i = 0; i < c.th.length; i++) if (!c.th[i] || !c.sh[i] || !c.ft[i]) return c;
    if (!c.pel || !c.head) return c;
    const seen = {}; const add = n => { if (!seen[n]) { seen[n] = 1; c.touch.push(n); } };
    for (let i = 0; i < NOP; i++) add(OP_BONE[i]); add('thigh.L'); add('thigh.R'); add('shin.L'); add('shin.R'); add('foot.L'); add('foot.R');
    c.ok = 1; return c;
  }
  function standing(u, p) {   // why-not string ('' = standing still, nothing in the way)
    try { if (typeof GUN !== 'undefined' && GUN[selId]) return 'gun'; } catch (_) {}
    try { if (!camMode) return 'fp'; } catch (_) { return 'fp'; }
    try { if (!P.onGround || swimming || W.swimDeep) return 'air'; } catch (_) { return 'air'; }
    const g = W.__aniGait && !W.__noAniGait ? +W.__aniGait.w || 0 : sst(0.15, 0.7, W.__tpa ? +W.__tpa.sp || 0 : 0);
    if (g > 0.02) return 'move';
    const A = W.__aniState;
    if (A) {
      if (A.speed > 0.3) return 'move';
      if (A.airborne || A.swimming || A.crouch > 0.05) return 'air';
      if (A.dead || A.hurt > 0.02) return 'hurt';
      if (A.aiming > 0.01) return 'aim';
      if (A.mineHit > 0.01 || A.punchPeak > 0.01 || A.switchPeak > 0.01) return 'use';
    }
    return '';
  }
  function post(m) {
    const t0 = performance.now(); let f = -2; try { f = renderer.info.render.frame; } catch (_) {}
    const p = m.userData.pilot, r = p && p.near; if (!r) return;
    const c = r.hlIdle || cache(r); if (!c.ok) return;
    const u = m.userData, L = u.pilotLife, now = t0 / 1000, dt = f === S.lastF ? 0 : Math.min(0.1, Math.max(0, now - (S.last || now))); if (f !== S.lastF) S.last = now; S.lastF = f;
    const why = standing(u, p); U.why = why;
    if (why) {    // instant drop to nothing; release GLX-ANIIDLE if this layer was holding it off
      S.w = 0; S.clock = 0; U.w = 0; U.on = 0; if (S.own) { W.__noAniIdle = 0; S.own = 0; } return;
    }
    S.w = Math.min(1, S.w + dt / FADE_IN); const w = sst(0, 1, S.w); U.w = +w.toFixed(2); U.on = 1;
    if (dt > 0) S.clock += dt; if (S.clock >= LOOP) S.clock -= LOOP * Math.floor(S.clock / LOOP); U.t = +S.clock.toFixed(2);
    if (!(W.__hlIdleCfg && W.__hlIdleCfg.takeOver === false) && !S.own && !W.__noAniIdle) { W.__noAniIdle = 1; S.own = 1; }
    m.updateMatrixWorld(true);
    if (!S.scale) { c.sh[0].getWorldPosition(v1); c.th[0].getWorldPosition(v2); const l = c.sh[0].position.length(); S.scale = l > 1e-6 ? v1.distanceTo(v2) / l : 1; }
    const k = S.scale;
    // channel values at this point of the loop, scaled by the fade weight
    for (let i = 0; i < NCH; i++) CV[i] = CH_BASE[i];
    for (let i = 0; i < TM_CH.length; i++) CV[TM_CH[i]] += TM_AMP[i] * Math.sin(TAU * (TM_K[i] * S.clock / LOOP + TM_PH[i]));
    m.getWorldQuaternion(qm); AX.set(1, 0, 0).applyQuaternion(qm); AY.set(0, 1, 0).applyQuaternion(qm); AZ.set(0, 0, 1).applyQuaternion(qm);
    // both feet stay where they stand
    c.ft[0].getWorldPosition(FT[0]); c.ft[1].getWorldPosition(FT[1]); c.ft[0].getWorldQuaternion(FQ[0]); c.ft[1].getWorldQuaternion(FQ[1]);
    // arms: leave an arm alone when it is gripping or holding something
    let skipL = false, skipR = false; try { skipL = !!(u.arms[0].userData.pilotTarget); skipR = !!(u.arms[1].userData.pilotTarget) || (typeof heldMesh3p !== 'undefined' && !!heldMesh3p); } catch (_) {}
    for (let i = 0; i < NOP; i++) {
      const grp = OP_GRP[i]; if ((grp === 1 && skipL) || (grp === 2 && skipR)) continue;
      const v = CV[OP_CH[i]] * w, b = c.bone[i];
      if (OP_KIND[i] === 0) rotWorld(b, AXES[OP_AX[i]], v * 0.017453292519943295);
      else { b.getWorldPosition(v1); v1.addScaledVector(AXES[OP_AX[i]], v * k); b.parent.worldToLocal(v1); b.position.copy(v1); }
    }
    // head follows the eyes, ~30% of the way (read only)
    const lx = L && L.look ? L.look[0] : 0, ly = L && L.look ? L.look[1] : 0, kh = Math.min(1, dt * 2.5);
    S.hx += (lx * 0.18 - S.hx) * kh; S.hy += (ly * 0.15 - S.hy) * kh;
    if (S.hx * S.hx + S.hy * S.hy > 1e-8) { rotWorld(c.head, AY, S.hx * w); rotWorld(c.head, AX, -S.hy * w); }
    // feet: plant them, plus the small stance offsets (left foot forward and out, both toes turned out a touch)
    for (let s = 0; s < 2; s++) {
      v7.copy(FT[s]).addScaledVector(AX, CV[IK_DX[s]] * w * k).addScaledVector(AZ, CV[IK_DZ[s]] * w * k);
      q1.setFromAxisAngle(AY, CV[IK_YAW[s]] * w * 0.017453292519943295); FQ[s].premultiply(q1);
      legIK(c.th[s], c.sh[s], c.ft[s], v7, FQ[s], IK_HX[s], IK_HZ[s]);
    }
    m.updateMatrixWorld(true);
    // far LOD shares the rest rig: copy what we touched
    if (p.far && p.far.bone) for (let i = 0; i < c.touch.length; i++) { const a = r.bone(c.touch[i]), b = p.far.bone(c.touch[i]); if (a && b) { b.quaternion.copy(a.quaternion); b.position.copy(a.position); } }
    U.frames++; U.ms += (performance.now() - t0 - U.ms) * 0.02;
  }
  function isWorld(m) { try { return typeof worldModel !== 'undefined' && m === worldModel; } catch (_) { return false; } }
  function shown(m) { for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; }
  function wrap(prior) {
    const w = function (model) {
      const r = prior.apply(this, arguments);
      if (!off()) { try { if (isWorld(model) && model.userData && model.userData.pilot && shown(model)) post(model); } catch (e) { ERR('post', e); S.w = 0; U.on = 0; } }
      else { U.on = 0; S.w = 0; S.clock = 0; if (S.own) { W.__noAniIdle = 0; S.own = 0; } }
      return r;
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}
    g.aniFlags = Object.assign({}, prior.aniFlags, {hlidle: 1}); return g;
  }
  function install() { const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return false; if (!(P1.sync.aniFlags && P1.sync.aniFlags.hlidle)) P1.sync = wrap(P1.sync); return true; }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P1 = W.__pilot1235; if (P1 && P1.sync && !(P1.sync.aniFlags && P1.sync.aniFlags.hlidle)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
