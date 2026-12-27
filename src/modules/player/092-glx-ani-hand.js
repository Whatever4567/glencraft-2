
/* GLX-ANIHAND (v1.2.187, Animations step 7): the empty first-person hand is a relaxed, living hand.
   Only when the hand is EMPTY (no item, no tool, no gun) in first person. Additive and temporary: just before
   the frame is drawn it poses the glove's finger, thumb and wrist bones and places the whole arm rig (from the
   scene's onBeforeRender, after __fpa has written the frame), and right after the frame it puts every value back exactly, so the first-person arm code,
   the grip tables, guns and the jitter fixes see nothing change. Modelz's glove mesh and skin are untouched.
   - Rest pose: the arm lowered to the lower right and turned about the wrist so the hand reaches forward; a relaxed open hand, palm turned a little up and in, fingers gently curled in a cascade
     (index least, pinky most) with natural spacing, thumb relaxed and slightly out, wrist bent slightly back.
   - Alive: slow breathing in the fingers and wrist plus a tiny idle sway; the walk bob follows the
     footstep phase (bobPhase, which the gait step drives), so hand and feet keep time.
   - Punch / reach: on a bare-hand swing the fingers close into a fist through the wind-up and strike and
     open again after, and the arm overshoots a touch at the end of the swing and springs back to rest.
   Allocation-free. window.__noAniHand = 1 turns it off. Stats: window.__aniHand. */
(function aniHand(W) {
  'use strict';
  const U = W.__aniHand = {on: 0, err: null, ver: 'anihand-1', n: 0, fist: 0, os: 0,
    cfg: {curl: [0.30, 0.44, 0.56, 0.68], curl2: [0.36, 0.48, 0.58, 0.68], curl3: [0.22, 0.30, 0.36, 0.42], spread: [0.07, 0.015, -0.035, -0.09],
      th: [0.16, 0.14], thY: 0.20, thZ: 0.04, wrist: -0.22, sup: 0.16, breath: 0.035, sway: 0.0025, bob: 0.004,
      fist: [1.50, 1.62, 1.66, 1.56], fist2: [1.45, 1.55, 1.58, 1.50], fistTh: [0.70, 0.55], over: 0.022,
      dx: 0.03, dy: -0.13, dz: 0, rx: -0.75, ry: 0, rz: -0.15, wx: 0, wy: 0, wz: 0, ant: 0, antT: 0.16, push: 0, lift: 0}};   // ant/push/lift: off (the core swing owns the arm during a hit)   // rest placement: arm lowered to the lower right and turned about the wrist so the hand reaches forward, palm up and in
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE; if (!T) return;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, sst = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // saved state (restored after every draw)
  const SV = [], NB = 16; for (let i = 0; i < NB; i++) SV.push(new T.Quaternion());
  const B = new Array(NB).fill(null), REST3 = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
  const RP = new T.Vector3(), RQ = new T.Quaternion(), RQ2 = new T.Quaternion(), PV = new T.Vector3(), PW = new T.Vector3(), q1 = new T.Quaternion(), XA = new T.Vector3(1, 0, 0), YA = new T.Vector3(0, 1, 0), ZA = new T.Vector3(0, 0, 1);
  let applied = false, rigSaved = null, side = null, tips = null, punchT = -1, lastT = 0, osY = 0, osV = 0;
  function bend(b, axis, amt, rest) { // same convention as the 1285 curl: rest quaternion then a turn about the bone's flex axis
    if (!b) return; b.quaternion.copy(rest || b.userData.bindQ);
    if (amt) { if (axis) b.rotateOnAxis(axis, amt); else b.rotateX(-amt); }
  }
  function findTips(st) {
    const out = [null, null, null, null];
    for (let i = 0; i < 4; i++) { const d = st.dist[i]; if (!d) continue; for (let c = 0; c < d.children.length; c++) if (d.children[c].isBone) { out[i] = d.children[c]; REST3[i].copy(out[i].quaternion); break; } }
    return out;
  }
  function emptyHand() {
    try {
      if (W.__noAniHand || camMode !== 0 || W.__swimHide) return null;
      const H = W.__handsFp1285; if (!H || !H.on || !H.attached || H.kind !== 'empty' || !H.sides || !H.sides.R) return null;
      if (typeof selId !== 'undefined' && selId) return null;
      if (typeof hand !== 'undefined' && hand && !hand.visible) return null;
      const st = H.sides.R; if (!st.wrap || !st.prox || !st.prox[0] || !st.prox[0].userData.bindQ) return null;
      for (let o = st.wrap; o; o = o.parent) if (!o.visible) return null;
      return st;
    } catch (_) { return null; }
  }
  function apply() {
    const st = emptyHand(); if (!st) { U.on = 0; punchT = -1; return; }
    if (side !== st) { side = st; tips = findTips(st); }
    const c = U.cfg, now = performance.now() / 1000, dt = clamp(now - (lastT || now), 0, 0.1); lastT = now;
    // save
    let k = 0;
    for (let i = 0; i < 4; i++) { B[k] = st.prox[i]; B[k + 1] = st.dist[i]; B[k + 2] = tips[i]; k += 3; }
    B[12] = st.thumb[0]; B[13] = st.thumb[1]; B[14] = st.hand; B[15] = null;
    for (let i = 0; i < NB; i++) if (B[i]) SV[i].copy(B[i].quaternion);
    // punch phase (bare-hand swing): fist through wind-up + strike, open on the way back
    let fist = 0, sw = -1;
    try { if (swingT > 0 && swingDur > 0) sw = 1 - Math.max(0, swingT) / swingDur; } catch (_) {}
    if (sw >= 0) { fist = sw < 0.12 ? sst(sw / 0.12) : sw < 0.55 ? 1 : 1 - sst((sw - 0.55) / 0.35); punchT = sw; }
    else if (punchT >= 0) { osV -= c.over * 60; punchT = -1; }                       // swing just ended: kick the settle spring
    // overshoot + spring settle (forward-back along the view, damped ~5 Hz, zeta 0.35)
    if (dt > 0) { const w0 = 31.4, z = 0.35, n = Math.ceil(dt / 0.008), h = dt / n; for (let s = 0; s < n; s++) { osV += (-w0 * w0 * osY - 2 * z * w0 * osV) * h; osY += osV * h; } }
    if (Math.abs(osY) < 1e-5 && Math.abs(osV) < 1e-4) { osY = 0; osV = 0; }
    U.fist = +fist.toFixed(2); U.os = +osY.toFixed(4);
    const br = Math.sin(now * 1.6), br2 = Math.sin(now * 0.7 + 1.3);
    let bob = 0; try { bob = (typeof bobAmt !== 'undefined' ? bobAmt : 0) * Math.sin(2 * walkPhase); } catch (_) {}
    for (let i = 0; i < 4; i++) {
      const open = c.breath * br * (0.6 + 0.15 * i);                                   // fingers ease open on the in-breath, pinky most
      const lag = 0.02 * bob * (i - 1.5) / 1.5;                                         // a whisper of follow-through on the step
      const a1 = c.curl[i] - open + lag, a2 = c.curl2[i] - open * 0.8 + lag, a3 = c.curl3[i] - open * 0.5;
      const p = st.prox[i]; bend(p, p.userData.flex, a1 + (c.fist[i] - a1) * fist);
      if (c.spread[i] && fist < 1) p.rotateOnAxis(p.userData.along ? (p.userData.dorsal || ZA) : ZA, c.spread[i] * (1 - fist));
      const d = st.dist[i]; bend(d, d.userData.flex, a2 + (c.fist2[i] - a2) * fist);
      if (tips[i]) bend(tips[i], d.userData.flex, a3 + (1.2 - a3) * fist, REST3[i]);
    }
    const t0 = st.thumb[0], t1 = st.thumb[1];
    bend(t0, t0 && t0.userData.flex, c.th[0] + (c.fistTh[0] - c.th[0]) * fist - 0.02 * br);
    if (t0) { t0.rotateY(c.thY * (1 - 0.6 * fist)); t0.rotateZ(c.thZ); }
    bend(t1, t1 && t1.userData.flex, c.th[1] + (c.fistTh[1] - c.th[1]) * fist);
    // wrist: bent slightly back and turned palm-up/in, breathing with the chest; straightens for the strike
    const hb = st.hand;
    if (hb && hb.userData.flex) { hb.rotateOnAxis(hb.userData.flex, (c.wrist + 0.012 * br) * (1 - 0.7 * fist)); if (hb.userData.along) hb.rotateOnAxis(hb.userData.along, c.sup * (1 - 0.5 * fist)); }
    if (hb && (c.wx || c.wy || c.wz)) { const k = 1 - 0.6 * fist; if (c.wx) hb.rotateX(c.wx * k); if (c.wy) hb.rotateY(c.wy * k); if (c.wz) hb.rotateZ(c.wz * k); }
    // whole arm: applied from the scene's onBeforeRender, i.e. after __fpa has written this frame's arm pose
    // (its swing writes the rig inside render), and undone after the draw
    let rig = null; try { rig = W.__fpa && W.__fpa.rig ? W.__fpa.rig() : null; } catch (_) {}
    CUR.rig = rig; CUR.fist = fist; CUR.sw = sw; CUR.br2 = br2; CUR.now = now; CUR.bob = bob; CUR.hb = hb; CUR.pending = !!rig;
    if (rig) { let root = rig; while (root.parent) root = root.parent; if (root.onBeforeRender !== hook) { if (root.isScene) { prevHook = root.onBeforeRender; root.onBeforeRender = hook; } else { applied = true; rigPart(); } } }
    applied = true; U.on = 1; U.n++;
  }
  const CUR = { rig: null, fist: 0, sw: -1, br2: 0, now: 0, bob: 0, hb: null, pending: false };
  let prevHook = null;
  function hook() { try { if (prevHook) prevHook.apply(this, arguments); } catch (_) {} if (CUR.pending) { try { rigPart(); } catch (e) { ERR('rig', e); } } }
  function rigPart() {
    CUR.pending = false; const rig = CUR.rig, c = U.cfg, fist = CUR.fist, sw = CUR.sw, br2 = CUR.br2, now = CUR.now, bob = CUR.bob, hb = CUR.hb;
    if (!rig || !applied) return;
    RP.copy(rig.position); RQ.copy(rig.quaternion); rigSaved = rig;
    const kp = 1 - fist; rig.position.x += c.dx * kp; rig.position.y += c.dy * kp; rig.position.z += c.dz * kp;   // the strike itself follows the core swing path
    if (c.rx || c.ry || c.rz) {                                                        // turn the arm about the wrist (camera axes) so the hand stays put
      const k = 1 - fist;
      PV.set(0, 0, 0); for (let o = hb, g = 0; o && o !== rig && g < 12; o = o.parent, g++) { o.updateMatrix(); PV.applyMatrix4(o.matrix); } PV.multiply(rig.scale);   // wrist in rig space, no world update
      PW.copy(PV).applyQuaternion(rig.quaternion);
      RQ2.setFromAxisAngle(XA, c.rx * k); q1.setFromAxisAngle(YA, c.ry * k); RQ2.multiply(q1); q1.setFromAxisAngle(ZA, c.rz * k); RQ2.multiply(q1);
      rig.quaternion.premultiply(RQ2); PV.applyQuaternion(rig.quaternion); rig.position.add(PW).sub(PV);
    }
    // anticipation and strike: a short pull back with the knuckles lifting, then a fast extra push through the target
    if (sw >= 0) { const a = sw < c.antT ? c.ant * Math.sin(Math.PI * sw / c.antT) : sw < 0.5 ? -c.push * Math.sin(Math.PI * (sw - c.antT) / (0.5 - c.antT)) : 0;
      rig.position.z += a; U.ant = +a.toFixed(4); }
    rig.position.y += c.lift * fist;                                                   // a fist is shorter than an open hand: lift it into view
    rig.position.x += c.sway * br2; rig.position.y += c.sway * 0.8 * Math.sin(now * 0.9) + c.bob * bob * 0.5; rig.position.z += osY;
    q1.setFromAxisAngle(XA, osY * 2.2 + 0.004 * br2); rig.quaternion.multiply(q1);
    rig.updateMatrixWorld(true);                                                       // the scene graph was already updated this frame
  }
  function undo() {
    if (!applied) return; applied = false;
    for (let i = 0; i < NB; i++) if (B[i]) B[i].quaternion.copy(SV[i]);
    CUR.pending = false; if (rigSaved) { rigSaved.position.copy(RP); rigSaved.quaternion.copy(RQ); rigSaved = null; }
  }
  function install() {
    if (typeof render !== 'function' || render.__aniHand) return typeof render === 'function';
    const prev = render;
    const w = function () { try { apply(); } catch (e) { ERR('apply', e); undo(); } try { return prev.apply(this, arguments); } finally { try { undo(); } catch (e) { ERR('undo', e); } } };
    w.__aniHand = 1; Object.keys(prev).forEach(k => { if (!(k in w)) try { w[k] = prev[k]; } catch (_) {} });
    W.render = w; try { render = w; } catch (_) {} return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
