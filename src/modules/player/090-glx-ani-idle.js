
/* GLX-ANIIDLE (v1.2.186, Animations step 5): standing still looks alive, and the arms swing like arms.
   Third person only, added on top of the finished pose (after the pilot pose, the held-item seat and
   Modelz's face pass, which this never touches: no morphs are written).
   - Weight shift: every 5-8 s (randomised) the hips drift ~2 cm over one foot, the free hip drops a
     little and its knee unlocks, the chest and neck counter-tilt so the head stays level. Both feet are
     held where they stand with a two-bone leg IK (thigh + shin), so nothing slides.
   - Breathing: the shoulders lift and settle with the existing chest breathing (same rhythm), a little
     deeper for ~10 s after sprinting.
   - Head follows the eyes: the head turns ~30% of the way toward where the eyes look
     (model.userData.pilotLife.look, read only), slower than the eyes, so the head leads like a person's.
   - Arm swing follow-through: while walking the upper arms trail the swing by a damped spring (~70 ms
     lag, slight overshoot) and the elbows bend on the forward swing. Arms holding a tool grip and the arm
     holding an item are skipped; with a gun in hand the whole layer stays off.
   Allocation-free. window.__noAniIdle = 1 (at any time) turns it off. Stats: window.__aniIdle. */
(function aniIdle(W) {
  'use strict';
  const gunHeld = () => { try { return typeof GUN !== 'undefined' && !!GUN[selId]; } catch (_) { return false; } };   // gun holds keep their body exactly as before
  const U = W.__aniIdle = {on: 0, err: null, ver: 'aniidle-1', wi: 0, shift: 0, head: [0, 0], lag: [0, 0], ex: 0, ik: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const off = () => !!W.__noAniIdle, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), v6 = new T.Vector3();
  const AX = new T.Vector3(), AZ = new T.Vector3(), AY = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), qm = new T.Quaternion();
  const FT = [new T.Vector3(), new T.Vector3()], FQ = [new T.Quaternion(), new T.Quaternion()];
  const S = {last: 0, ph: Math.random() * 6.28, per: 6.5, wi: 0, hx: 0, hy: 0, ex: 0, arm: [{y: 0, v: 0, init: false}, {y: 0, v: 0, init: false}], lastF: -1};
  const TOUCH = ['pelvis', 'spine.002', 'neck', 'head', 'clavicle.L', 'clavicle.R', 'upper_arm.L', 'upper_arm.R', 'forearm.L', 'forearm.R', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R'];
  function setWorldQ(b, wq) { b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(wq)); b.updateMatrixWorld(true); }
  function rotWorld(b, axis, ang) { if (!b || !ang) return; q1.setFromAxisAngle(axis, ang); b.getWorldQuaternion(q2); q1.multiply(q2); setWorldQ(b, q1); }
  function rotateToward(b, from, to) { q1.setFromUnitVectors(from, to); b.getWorldQuaternion(q2); q1.multiply(q2); setWorldQ(b, q1); }
  function legIK(r, side, tgt, fq) { // two-bone: thigh + shin reach the stored ankle, knee keeps its bend plane, sole keeps its world rotation
    const th = r.bone('thigh.' + side), sh = r.bone('shin.' + side), ft = r.bone('foot.' + side); if (!th || !sh || !ft) return;
    th.getWorldPosition(v1); sh.getWorldPosition(v2); ft.getWorldPosition(v3);
    const L1 = v1.distanceTo(v2), L2 = v2.distanceTo(v3), d = v4.subVectors(tgt, v1), dist = d.length();
    const D = clamp(dist, Math.abs(L1 - L2) + 0.01, (L1 + L2) * 0.998); d.normalize();
    v5.subVectors(v2, v1); v5.addScaledVector(d, -v5.dot(d)); if (v5.lengthSq() < 1e-8) v5.copy(AZ); v5.normalize();
    const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
    v6.copy(v5).multiplyScalar(L1 * sa).addScaledVector(d, L1 * ca).add(v1);        // new knee
    v5.subVectors(v2, v1).normalize(); v6.sub(v1).normalize(); rotateToward(th, v5, v6);
    sh.getWorldPosition(v2); ft.getWorldPosition(v3); v5.subVectors(v3, v2).normalize(); v6.subVectors(tgt, v2).normalize(); rotateToward(sh, v5, v6);
    setWorldQ(ft, fq); U.ik++;
  }
  function grounded() { try { return !!(P.onGround && !swimming && !W.swimDeep); } catch (_) { return false; } }
  function post(m) {
    let f = -2; try { f = renderer.info.render.frame; } catch (_) {}
    const p = m.userData.pilot, r = p && p.near; if (!r) return;
    const now = performance.now() / 1000, dt = f === S.lastF ? 0 : Math.min(0.1, Math.max(0, now - (S.last || now))); if (f !== S.lastF) S.last = now; S.lastF = f;
    const u = m.userData, L = u.pilotLife; m.updateMatrixWorld(true);
    const g = W.__aniGait && !W.__noAniGait ? +W.__aniGait.w || 0 : sst(0.15, 0.7, W.__tpa ? +W.__tpa.sp || 0 : 0);
    const wiT = grounded() && camMode ? 1 - g : 0; S.wi += (wiT - S.wi) * Math.min(1, dt * 3); U.wi = +S.wi.toFixed(2);
    let spr = false; try { spr = !!sprinting && g > 0.5; } catch (_) {}
    S.ex = clamp(S.ex + (spr ? dt * 0.25 : -dt * 0.1), 0, 1); U.ex = +S.ex.toFixed(2);
    m.getWorldQuaternion(qm); AX.set(1, 0, 0).applyQuaternion(qm); AY.set(0, 1, 0).applyQuaternion(qm); AZ.set(0, 0, 1).applyQuaternion(qm);
    // ---- arm follow-through (walking) ----
    for (let i = 0; i < 2; i++) {
      const a = u.arms[i], A = S.arm[i]; let held = false; try { held = i === 1 && typeof heldMesh3p !== 'undefined' && !!heldMesh3p; } catch (_) {}
      const tgt = a.rotation.x; if (!A.init) { A.y = tgt; A.v = 0; A.init = true; }
      if (dt > 0) { const w0 = 2 * Math.PI * 2.2, z = 0.6, n = dt > 0.02 ? Math.ceil(dt / 0.016) : 1, h = dt / n; for (let k = 0; k < n; k++) { A.v += (-w0 * w0 * (A.y - tgt) - 2 * z * w0 * A.v) * h; A.y += A.v * h; } }
      if (a.userData.pilotTarget || held || !camMode) { A.y = tgt; A.v = 0; continue; }
      const lag = clamp(A.y - tgt, -0.35, 0.35) * g, fwd = Math.max(0, -A.y) * g;
      const side = i ? 'R' : 'L';                                          // arms[0] = left arm, arms[1] = right arm
      rotWorld(r.bone('upper_arm.' + side), AX, lag);
      rotWorld(r.bone('forearm.' + side), AX, -0.35 * fwd);
      U.lag[i] = +lag.toFixed(3);
    }
    // ---- breathing in the shoulders (same rhythm as the core chest breathing) ----
    const t = now + (L ? L.phase : 0), br = Math.sin(t * 1.55) * (1 + 1.2 * S.ex);
    rotWorld(r.bone('clavicle.L'), AZ, 0.018 * br); rotWorld(r.bone('clavicle.R'), AZ, -0.018 * br);
    // ---- head follows the eyes (read only) ----
    const lx = L && L.look ? L.look[0] : 0, ly = L && L.look ? L.look[1] : 0, kh = Math.min(1, dt * 2.5);
    S.hx += (lx * 0.30 * 0.6 - S.hx) * kh; S.hy += (ly * 0.30 * 0.5 - S.hy) * kh; U.head[0] = +S.hx.toFixed(3); U.head[1] = +S.hy.toFixed(3);
    const hw = 0.5 + 0.5 * S.wi; rotWorld(r.bone('head'), AY, S.hx * hw); rotWorld(r.bone('head'), AX, -S.hy * hw);
    // ---- weight shift (idle) with both feet held ----
    if (S.wi > 0.02) {
      if (dt > 0) { S.ph += dt * 6.2832 / S.per; if (S.ph > 6.2832) { S.ph -= 6.2832; S.per = 5 + Math.random() * 3; } }
      const s = Math.sin(S.ph), w = S.wi, pel = r.bone('pelvis'); U.shift = +s.toFixed(2);
      const fl = r.bone('foot.L'), fr = r.bone('foot.R'); if (!pel || !fl || !fr) return;
      fr.getWorldPosition(FT[0]); fl.getWorldPosition(FT[1]); fr.getWorldQuaternion(FQ[0]); fl.getWorldQuaternion(FQ[1]);
      // hips drift over the stance foot (model -X is the character's right after the yaw + PI) and drop a touch
      pel.getWorldPosition(v1); v1.addScaledVector(AX, -0.02 * s * w).addScaledVector(AY, -0.008 * w * Math.abs(s));
      pel.parent.worldToLocal(v1); pel.position.copy(v1); pel.updateMatrixWorld(true);
      rotWorld(pel, AZ, 0.035 * s * w);                                        // free hip drops
      rotWorld(r.bone('spine.002'), AZ, -0.045 * s * w);                       // chest counter-tilts
      rotWorld(r.bone('neck'), AZ, 0.012 * s * w);                             // head stays level
      legIK(r, 'R', FT[0], FQ[0]); legIK(r, 'L', FT[1], FQ[1]);
    }
    // far LOD shares the rest rig: copy what we touched
    if (p.far && p.far.bone) for (let i = 0; i < TOUCH.length; i++) { const a = r.bone(TOUCH[i]), b = p.far.bone(TOUCH[i]); if (a && b) { b.quaternion.copy(a.quaternion); b.position.copy(a.position); } }
  }
  function isWorld(m) { try { return typeof worldModel !== 'undefined' && m === worldModel; } catch (_) { return false; } }
  function shown(m) { for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; }
  function wrap(prior) {
    const w = function (model) {
      const r = prior.apply(this, arguments);
      if (!off()) { try { if (isWorld(model) && model.userData && model.userData.pilot && camMode && !gunHeld() && shown(model)) { U.on = 1; post(model); } } catch (e) { ERR('post', e); } } else U.on = 0;
      return r;
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };   // a second copy of this layer lower in the chain (another module re-wrapped on top) just passes through
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}   // keep other modules' markers (mdlFace, mdlHair, ...)
    g.aniFlags = Object.assign({}, prior.aniFlags, {idle: 1}); return g;
  }
  function install() { const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return false; if (!(P1.sync.aniFlags && P1.sync.aniFlags.idle)) P1.sync = wrap(P1.sync); return true; }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P1 = W.__pilot1235; if (P1 && P1.sync && !(P1.sync.aniFlags && P1.sync.aniFlags.idle)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
