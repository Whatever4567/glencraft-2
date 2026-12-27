
/* GLX-MDLFACE (v1.2.170, Modelz phase 1): a blink you can see, and livelier eyes, on the
   approved Scottish player (scottish-base-v2). Runs straight after __pilot1235.sync (which calls
   restore() and the v1.2.37 faceLife), so nothing here is wiped. It only rewrites the GLB face morph
   influences (blink, look_left/right/up/down) on the near head meshes. No bones, rest pose, __fpa,
   guns, jitter fixes or Animations layers are touched. Measured on the GLB: the eye opening is 6.25 mm,
   blink=1.0 already closes it (96% covered); the old curve held it shut for only ~35 ms, so phone
   frames (15-30 fps) mostly missed it. Now: random 2-6 s timer, 70 ms close, 90 ms hold, 150 ms open,
   peak 1.25 (7.5 mm lid travel, lid stays >= +0.09 mm off the eyeball), and every blink shows at least
   one fully shut frame. Eye darts and look moves x2 (capped at the morph's authored range).
   The far model (16 m+) has no face morphs and the eyes are under a pixel there, so it is left alone.
   window.__noMdlFace = true puts the old behaviour back. No per-frame allocations. */
(function mdlFace(W) {
  const U = W.__mdlFace = {err: null, on: 0, blinks: 0, frames: 0, log: new Float32Array(64), logN: 0, k: 0, clock: null,
    PEAK: 1.25, CLOSE: 0.07, HOLD: 0.09, OPEN: 0.15, MIN: 2, MAX: 6, DOUBLE: 1 / 7, GX: 2.0, GY: 2.2, CAP: 1.0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const now = () => U.clock ? U.clock() : performance.now() / 1000;
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // one record per player model, made once (never per frame)
  function rec(model, p) {
    let s = model.userData.mdlFace;
    if (s && s.near === p.near) return s;
    const t = now();
    s = model.userData.mdlFace = {near: p.near, next: t + 1 + Math.random() * 2, at: -99, last: -99, shut: true, meshes: [], ib: [], il: [], ir: [], iu: [], id: []};
    const head = p.near.regions && p.near.regions.visual_head_hair_eyes && p.near.regions.visual_head_hair_eyes.o;
    if (head) head.traverse(o => {
      const d = o.isMesh && o.morphTargetDictionary; if (!d || !o.morphTargetInfluences) return;
      const has = n => d[n] === undefined ? -1 : d[n];
      if (has('blink') < 0 && has('look_left') < 0) return;
      s.meshes.push(o.morphTargetInfluences); s.ib.push(has('blink')); s.il.push(has('look_left')); s.ir.push(has('look_right')); s.iu.push(has('look_up')); s.id.push(has('look_down'));
    });
    return s;
  }
  function blinkK(s, t) {
    if (t >= s.next && s.shut) {   // a new blink never cuts off one that has not been seen shut yet
      const st = t - s.next < 0.5 ? s.next : t;   // start on the timer, not on whichever frame noticed it
      if (s.last > 0) { U.log[U.logN % U.log.length] = st - s.last; U.logN++; }
      s.last = st; s.at = st; s.shut = false; U.blinks++;
      const dbl = Math.random() < U.DOUBLE;
      s.next = st + (dbl ? 0.34 : U.MIN + Math.random() * (U.MAX - U.MIN));
    }
    let e = t - s.at;
    if (e < 0) return 0;
    if (e < U.CLOSE) return smooth(e / U.CLOSE);
    if (e < U.CLOSE + U.HOLD) { s.shut = true; return 1; }
    if (!s.shut) { s.shut = true; s.at = t - U.CLOSE; return 1; }   // a slow frame skipped the hold: show it shut once
    e -= U.CLOSE + U.HOLD;
    return e < U.OPEN ? 1 - smooth(e / U.OPEN) : 0;
  }
  function apply(model) {
    if (W.__noMdlFace) { U.on = 0; return; }
    const p = model && model.userData && model.userData.pilot; if (!p || !p.near) return;
    const s = rec(model, p); if (!s.meshes.length) return;
    U.on = 1; U.frames++;
    const t = now(), k = blinkK(s, t), L = model.userData.pilotLife;
    let lx = L && L.look ? L.look[0] * U.GX : 0, ly = L && L.look ? L.look[1] * U.GY : 0;
    lx = lx > U.CAP ? U.CAP : lx < -U.CAP ? -U.CAP : lx; ly = ly > U.CAP ? U.CAP : ly < -U.CAP ? -U.CAP : ly;
    U.k = k;
    for (let i = 0; i < s.meshes.length; i++) {
      const m = s.meshes[i];
      if (s.ib[i] >= 0) m[s.ib[i]] = k * U.PEAK;
      if (s.il[i] >= 0) { m[s.il[i]] = lx > 0 ? lx : 0; m[s.ir[i]] = lx < 0 ? -lx : 0; m[s.iu[i]] = (ly > 0 ? ly : 0) * (1 - k); m[s.id[i]] = (ly < 0 ? -ly : 0) + k * 0.15; }
    }
  }
  U.apply = apply;
  function install() {
    const P = W.__pilot1235;
    if (!P || typeof P.sync !== 'function') return false;
    if (P.sync.mdlFace) return true;
    const prior = P.sync;
    const wrapped = function (model) { const r = prior.call(this, model); try { apply(model); } catch (e) { ERR('apply', e); } return r; };
    wrapped.mdlFace = true; P.sync = wrapped;   // syncAll calls state.sync(m), so it goes through here too
    return true;
  }
  try { if (!install()) { let n = 0; const iv = setInterval(() => { if (install() || ++n > 120) clearInterval(iv); }, 500); } } catch (e) { ERR('install', e); }
})(typeof window !== 'undefined' ? window : this);
