
/* GLX-ANIGAIT (v1.2.184, Animations step 2): one stride clock for first and third person, a real run
   cycle, and feet that stay planted.
   Before: the third-person legs stepped on a timer (2.2 + 1.55 x speed rad/s, ~1.5 m a step) while the
   kilt-safe hip limit only allows ~0.8 m between the feet, so the planted foot skated ~0.7 m every step;
   the first-person head bob dipped every 1.2 m and the look-down legs swung on yet another rhythm.
   Now one distance-driven gait phase (advanced from the same `moved` distance the camera already uses)
   drives: the third-person legs, knees, arm swing, torso twist and pelvis bounce (walk below ~2 m/s with
   both feet down part of the time, a jog/run with a flight phase above it, so the stance stays inside
   the kilt limit), the first-person view bob (lowest point at mid-stance), the first-person hand bob (walkPhase; with a
   gun in hand the gun keeps its own bob, untouched) and the legs you see when you look down. During each stance the foot is pinned to the spot
   where it landed with a two-bone leg IK (thigh + shin, knee keeps its own bend direction, thigh stays
   inside the kilt limit, soft blend in and out). Footstep sounds are untouched (they keep their own 1.6 m
   timer). It writes the same legacy controls __tpa writes (so pose() still owns the bones) and only adds
   the leg IK after pose; jumps, landings, swimming, flying, riding and the gun/arm grips are left to the
   existing code. Allocation-free. window.__noAniGait = 1 (at any time) turns it off. Stats: window.__aniGait. */
(function aniGait(W) {
  'use strict';
  const U = W.__aniGait = {on: 0, err: null, ver: 'anigait-1', ph: 0, beta: 0.6, cad: 0, w: 0, pins: 0, clamped: 0, released: 0, ik: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const PI = Math.PI, TAU = PI * 2, LIM = 0.50;      // pose() clamps the thigh at 0.52 rad while the kilt is on
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // scratch (allocation-free per frame)
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), v6 = new T.Vector3(), v7 = new T.Vector3();
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), DOWN = new T.Vector3(0, -1, 0);
  const G = {ph: 0, sp: 0, f: 1, s: 0, beta: 0.6, run: 0, w: 0, frame: 0, lastT: 0, legs: null,
    feet: [{pin: false, wq: new T.Quaternion(), tgt: new T.Vector3(), k: 0, pend: false, u: 0}, {pin: false, wq: new T.Quaternion(), tgt: new T.Vector3(), k: 0, pend: false, u: 0}]};
  const off = () => !!W.__noAniGait;
  const grounded = () => { try { return !!(P.onGround && !swimming && !(typeof flying !== 'undefined' && flying && MODE && MODE.fly) && !(W.swimDeep) && !(typeof dead !== 'undefined' && dead)); } catch (_) { return false; } };
  // ---- the clock: once per game frame, from the same distance the camera bob uses ----
  function clock(dt, moved) {
    if (off()) { U.on = 0; return; }
    U.on = 1; dt = dt > 0 ? Math.min(0.1, dt) : 0; if (!dt) return;
    let hd = 0; try { if (G.px !== undefined) hd = Math.hypot(P.x - G.px, P.z - G.pz); G.px = P.x; G.pz = P.z; } catch (_) {}
    let sp = Math.max(moved || 0, hd) / dt; if (sp > 15) sp = 0;   // horizontal speed this frame (m/s); teleports ignored
    G.sp += (Math.min(sp, 12) - G.sp) * Math.min(1, dt * 10);
    const run = sst(1.6, 3.4, G.sp); G.run = run;
    // duty factor: walk 0.60 -> jog 0.30 -> sprint 0.25 ; cadence: natural curve, raised if the stance would overrun the kilt-safe reach
    const beta = 0.60 - 0.30 * run - 0.05 * sst(4.6, 5.8, G.sp); G.beta = beta;
    const DMAX = 0.74, cnat = 1.7 + 0.32 * G.sp, cad = Math.max(cnat, G.sp * beta * 2 / DMAX);   // steps per second
    U.cad = +cad.toFixed(2); U.beta = +beta.toFixed(3);
    const g = grounded() && G.sp > 0.15;
    if (g) G.ph += PI * cad * dt * Math.min(1, G.sp / 0.6);
    G.w += ((g ? sst(0.25, 0.9, G.sp) : 0) - G.w) * Math.min(1, dt * 8);
    U.ph = +G.ph.toFixed(3); U.w = +G.w.toFixed(2);
    // first-person bob and gun bob follow the same clock (lowest at mid-stance). bobAmp / bobMv / landDip keep their own easing.
    // Guns keep their own bob untouched: with a gun in hand the gait clock follows the camera bob instead of driving it.
    let gun = false; try { gun = typeof GUN !== 'undefined' && !!GUN[selId]; } catch (_) {} U.gun = gun ? 1 : 0;
    try { if (G.w > 0.01 && !gun) { bobPhase = G.ph - PI * beta; walkPhase = bobPhase; } else G.ph = bobPhase + PI * beta; } catch (_) {}
    // contacts: leg i's stride phase u in [0,1); stance is [0, beta)
    for (let i = 0; i < 2; i++) { const F = G.feet[i], u = (((G.ph + (i ? PI : 0)) / TAU) % 1 + 1) % 1; if (u < F.u && G.w > 0.2 && G.f > 0.3 && Math.abs(G.s) < 0.7) { F.pend = true; } F.u = u; if (u >= beta || G.w <= 0.2) { if (F.pin) U.released++; F.pin = false; F.pend = false; } }
    // direction in the model frame (for backpedal / strafe)
    try { const vx = P.x - (G.lx === undefined ? P.x : G.lx), vz = P.z - (G.lz === undefined ? P.z : G.lz); G.lx = P.x; G.lz = P.z; const d = Math.hypot(vx, vz);
      if (d > 1e-4) { const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); const f = (vx * fx + vz * fz) / d, s = (vx * -fz + vz * fx) / d; G.f += (f - G.f) * Math.min(1, dt * 8); G.s += (s - G.s) * Math.min(1, dt * 8); } } catch (_) {}
  }
  // leg i forwardness (rad, + = foot forward) and knee flex at stride phase u
  function legAt(u, beta, thc, run) {
    if (u < beta) { const a = u / beta; return [thc * (1 - 2 * a), 0.06 + (0.10 + 0.22 * run) * Math.sin(PI * a)]; }      // stance: sweep back at body speed, small cushioning flex
    const s = (u - beta) / (1 - beta), e = s * s * (3 - 2 * s);
    return [-thc + 2 * thc * e, (0.55 + 0.85 * run) * Math.sin(PI * Math.pow(s, 0.8))];                                // swing: knee folds, foot comes through
  }
  // ---- pure shared sampler for other rigs: same stride, knees, arms, twist and bounce; never touches player state ----
  U.sharedLeg = function (u, beta, thc, run, out, i) {
    if (u < beta) { const a = u / beta; out[i] = thc * (1 - 2 * a); out[i + 1] = 0.06 + (0.10 + 0.22 * run) * Math.sin(PI * a); }
    else { const s = (u - beta) / (1 - beta), e = s * s * (3 - 2 * s); out[i] = -thc + 2 * thc * e; out[i + 1] = (0.55 + 0.85 * run) * Math.sin(PI * Math.pow(s, 0.8)); }
    return out;
  };
  // phase is normalized [0,1). Output: 0 beta, 1 run, 2 cadence, 3/4 right leg+knee, 5/6 left leg+knee,
  // 7/8 right/left arm, 9 torso twist, 10 pelvis bounce, 11 torso lean, 12/13 arm signals.
  U.sharedCycle = function (sp, phase, L, travel, betaIn, out) {
    const run = sst(1.6, 3.4, sp), beta = betaIn > 0 ? betaIn : 0.60 - 0.30 * run - 0.05 * sst(4.6, 5.8, sp);
    const thc = Math.asin(clamp(travel / 2 / Math.max(0.05, L), 0, 0.95));
    out[0] = beta; out[1] = run; out[2] = 1.7 + 0.32 * sp;
    for (let i = 0; i < 2; i++) {
      let u = phase + i * 0.5; u -= Math.floor(u);
      U.sharedLeg(u, beta, thc, run, out, 3 + i * 2);
      out[3 + i * 2] = -out[3 + i * 2];
      const wq = u < beta ? 0.5 * u / beta : 0.5 + 0.5 * (u - beta) / (1 - beta), sig = Math.cos(TAU * wq);
      out[12 + i] = sig; out[7 + i] = -(0.30 + 0.35 * run) * sig - 0.05 * run;
    }
    out[9] = out[12] * 0.07;
    const st = (phase * 2) % 1;
    out[10] = -(0.035 * run - 0.018 * (1 - run)) * Math.cos(TAU * (st - beta));
    out[11] = 0.12 * run;
    return out;
  };
  // two-bone sagittal IK, same geometry as postPose: knee points forward
  U.sharedIK = function (z, down, L1, L2, out, i) {
    let D = Math.sqrt(z * z + down * down);
    const lo = Math.abs(L1 - L2) + 0.001, hi = (L1 + L2) * 0.9995;
    D = clamp(D, lo, hi);
    const a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const bend = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    out[i] = -(Math.atan2(z, down) + a);
    out[i + 1] = bend;
    return out;
  };
  function isWorld(m) { try { return typeof worldModel !== 'undefined' && m === worldModel; } catch (_) { return false; } }
  function shown(m) { for (let o = m; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; }
  // ---- pre-pose: rewrite the leg / arm / torso controls from the shared clock ----
  function prePose(m) {
    const u = m.userData; if (!u || !u.legs || G.w < 0.01) return;
    const w = G.w, fw = clamp(G.f, -1, 1), dir = fw < -0.3 ? -1 : 1, fwd = Math.abs(fw), beta = G.beta;
    const sStance = G.sp * beta * 2 / Math.max(0.5, U.cad) ;                    // stance travel (m)
    const L = G.legs ? G.legs.L : 0.79, thc = Math.min(LIM, Math.asin(clamp(sStance / 2 / L, 0, 0.99)));
    const SP = W.__aniSpring, landS = (SP && SP.on && !W.__noAniSpring) ? SP.land : (W.__tpa ? +W.__tpa.land || 0 : 0);   // landing squash (spring-smoothed when GLX-ANISPRING is on)
    let armSig = 0;
    for (let i = 0; i < 2; i++) {
      const uu = (((dir * G.ph + (i ? PI : 0)) / TAU) % 1 + 1) % 1, r = legAt(uu, beta, thc, G.run), leg = u.legs[i];
      const x = -r[0] * fwd - landS * 0.35, z = -G.s * Math.sin(TAU * uu) * 0.25 + (i ? 1 : -1) * 0.03;
      leg.rotation.x += (x - leg.rotation.x) * w; leg.rotation.z += (z - leg.rotation.z) * w;
      const kn = leg.userData.kn; if (kn) kn.rotation.x += (r[1] + landS * 0.7 - kn.rotation.x) * w;
      // arms swing with the same-side control leg (tpa pairing: arms[i] with legs[i]), smooth cosine over the stride
      const wq = uu < beta ? 0.5 * uu / beta : 0.5 + 0.5 * (uu - beta) / (1 - beta), sig = Math.cos(TAU * wq);
      if (i === 0) armSig = sig;
      const a = u.arms && u.arms[i]; let held = false; try { held = i === 1 && typeof heldMesh3p !== 'undefined' && !!heldMesh3p; } catch (_) {}
      if (a && !a.userData.pilotTarget && !held && !U.gun && camMode) { const amp = (0.30 + 0.35 * G.run) * fwd; const ax = -amp * sig - 0.05 * G.run; a.rotation.x += (ax - a.rotation.x) * w; }
    }
    if (camMode && !U.gun) {   // gun holds keep their own upper body (torso and height stay __tpa's)
      if (u.torso) u.torso.rotation.y += (armSig * 0.07 * fwd - u.torso.rotation.y) * w;
      // pelvis bounce: running is lowest at mid-stance and highest in flight; walking rises over the stance leg
      const s = ((G.ph / PI) % 1 + 1) % 1, A = 0.035 * G.run - 0.018 * (1 - G.run);
      const y = P.y - A * Math.cos(TAU * (s - beta)) - landS * 0.12;
      m.position.y += (y - m.position.y) * w;
    }
  }
  // ---- post-pose: pin the stance foot with a two-bone IK on thigh/shin ----
  function measure(r) {
    const th = r.bone('thigh.R'), sh = r.bone('shin.R'), ft = r.bone('foot.R'); if (!th || !sh || !ft) return null;
    th.getWorldPosition(v1); sh.getWorldPosition(v2); ft.getWorldPosition(v3);
    const L1 = v1.distanceTo(v2), L2 = v2.distanceTo(v3); return {L1, L2, L: L1 + L2, ankle: null};
  }
  function setWorldQ(b, wq) { b.parent.getWorldQuaternion(q3).invert(); b.quaternion.copy(q3.multiply(wq)); b.updateMatrixWorld(true); }
  function rotateToward(b, from, to) { // world delta that turns direction `from` onto `to`, applied on top of the bone's posed world rotation (keeps its twist)
    q1.setFromUnitVectors(from, to); b.getWorldQuaternion(q2); q1.multiply(q2); setWorldQ(b, q1);
  }
  function postPose(m) {
    const p = m.userData.pilot; if (!p || !p.near) return;
    const r = p.near; if (!G.legs) { G.legs = measure(r); if (!G.legs) return; }
    if (G.legs.ankle == null) { // hip height above the model origin (the ground) minus the leg length = ankle height; measured from the rest offsets
      const pel = r.rest && r.bone('pelvis') && r.rest[r.bone('pelvis').name], thr = r.rest && r.bone('thigh.R') && r.rest[r.bone('thigh.R').name];
      const sc = G.legs.L / 0.792;   // world units per GLB metre (thigh 0.401 + shin 0.391)
      G.legs.ankle = (pel && thr) ? Math.max(0.03, (pel.p.y + thr.p.y) * sc - G.legs.L) : 0.1; U.ankle = +G.legs.ankle.toFixed(3); }
    if (G.w < 0.05) return;
    const L1 = G.legs.L1, L2 = G.legs.L2, kilt = !(p.equipment && p.equipment[2]);
    m.getWorldQuaternion(q2); v7.set(0, 0, 1).applyQuaternion(q2);            // model forward (knee pole fallback)
    for (let slot = 0; slot < 2; slot++) {
      const side = slot ? 'L' : 'R', F = G.feet[slot];               // legs[slot] drives thigh.(slot?L:R)
      const th = r.bone('thigh.' + side), sh = r.bone('shin.' + side), ft = r.bone('foot.' + side); if (!th || !sh || !ft) continue;
      if (F.pend) { ft.getWorldPosition(F.tgt); F.tgt.y = P.y + G.legs.ankle; ft.getWorldQuaternion(F.wq); F.pin = true; F.pend = false; F.k = 0; U.pins++; }
      if (!F.pin) { F.k = 0; continue; }
      const beta = G.beta, uu = F.u, kin = sst(0, 0.12, uu / beta), kout = 1 - sst(0.80, 1.0, uu / beta);
      const k = Math.min(kin, kout) * G.w; F.k = k; if (k <= 0.001) continue;
      th.getWorldPosition(v1); sh.getWorldPosition(v2); ft.getWorldPosition(v3);
      v4.copy(v3).lerp(F.tgt, k);                                        // effective target
      const d = v5.subVectors(v4, v1), dist = d.length(), reach = (L1 + L2) * 0.995;
      if (dist > reach + 0.06) { F.pin = false; U.released++; continue; }   // out of reach (stepped off a ledge): let it go
      const D = clamp(dist, Math.abs(L1 - L2) + 0.01, reach); d.normalize();
      // knee pole: keep the FK knee bend direction
      v6.subVectors(v2, v1); v6.addScaledVector(d, -v6.dot(d)); if (v6.lengthSq() < 1e-8) v6.copy(v7); v6.normalize();
      const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const knee = v6.multiplyScalar(L1 * sa).addScaledVector(d, L1 * ca).add(v1);   // new knee (world)
      // kilt limit: thigh pitch from straight down, measured in the model's sagittal plane
      v5.subVectors(knee, v1).normalize(); v4.copy(DOWN).applyQuaternion(q2);
      const ang = Math.acos(clamp(v5.dot(v4) , -1, 1));
      if (kilt && ang > LIM + 0.08) { U.clamped++; continue; }
      v4.subVectors(v2, v1).normalize(); rotateToward(th, v4, v5);
      sh.getWorldPosition(v2); ft.getWorldPosition(v3);
      v4.subVectors(v3, v2).normalize(); v5.copy(F.tgt).lerp(v3, 1 - k).sub(v2).normalize(); rotateToward(sh, v4, v5);
      // planted sole keeps the orientation it landed with (blended)
      ft.getWorldQuaternion(q1); q1.slerp(F.wq, k); setWorldQ(ft, q1);
      U.ik++;
      // the far LOD shares the rest rig: copy the three local poses
      for (const n of ['thigh.' + side, 'shin.' + side, 'foot.' + side]) { const a = r.bone(n), b = p.far && p.far.bone ? p.far.bone(n) : null; if (a && b) { b.quaternion.copy(a.quaternion); } }
    }
  }
  function idleMeasure(m) { // standing still: learn the real ankle height above the ground from the posed foot
    const p = m.userData.pilot; if (!p || !p.near || !G.legs || !grounded()) return; const ft = p.near.bone('foot.R'), fl = p.near.bone('foot.L'); if (!ft || !fl) return;
    ft.getWorldPosition(v1); fl.getWorldPosition(v2); const h = Math.min(v1.y, v2.y) - P.y; if (h > 0.01 && h < 0.3) { G.legs.ankle += (h - G.legs.ankle) * 0.1; U.ankle = +G.legs.ankle.toFixed(3); }
  }
  function wrap(prior) {
    const w = function (model) {
      let mine = false;
      try { mine = !off() && !U.gun && isWorld(model) && model.userData && model.userData.pilot && shown(model); } catch (_) {}   // gun holds: the third-person body stays exactly as before
      if (mine) { try { prePose(model); } catch (e) { ERR('pre', e); } }
      const r = prior.apply(this, arguments);
      if (mine) { try { if (G.w < 0.05) { if (G.legs && G.legs.ankle != null) idleMeasure(model); else postPose(model); } else postPose(model); } catch (e) { ERR('post', e); } }
      return r;
    };
    const g = function () { if (U.nest) return prior.apply(this, arguments); U.nest = 1; try { return w.apply(this, arguments); } finally { U.nest = 0; } };   // a second copy of this layer lower in the chain (another module re-wrapped on top) just passes through
    for (const k in prior) if (!(k in g)) try { g[k] = prior[k]; } catch (_) {}   // keep other modules' markers (mdlFace, mdlHair, ...)
    g.aniFlags = Object.assign({}, prior.aniFlags, {gait: 1}); return g;
  }
  function install() {
    const P1 = W.__pilot1235; if (!P1 || typeof P1.sync !== 'function') return false;
    if (!(P1.sync.aniFlags && P1.sync.aniFlags.gait)) P1.sync = wrap(P1.sync);
    if (typeof updateCamFx === 'function' && !updateCamFx.aniGait) {
      const uc = updateCamFx; updateCamFx = function (dt, moved) { const r = uc.apply(this, arguments); try { clock(dt, moved); } catch (e) { ERR('clock', e); } return r; }; updateCamFx.aniGait = 1;
    }
    return true;
  }
  try { install(); let n = 0; const iv = setInterval(() => { try { const P1 = W.__pilot1235; if (P1 && P1.sync && !(P1.sync.aniFlags && P1.sync.aniFlags.gait)) install(); } catch (e) { ERR('install', e); } if (++n > 120) clearInterval(iv); }, 500); } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
