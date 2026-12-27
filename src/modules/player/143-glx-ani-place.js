
/* GLX-ANIPLACE (v1.2.256, Animations): placing a block fires window.__glxAniHooks
   'blockPlace', plays a first- and third-person place motion with anticipation
   and follow-through (the third-person arm no longer uses the strike wind-up, so
   it does not jump), and drives existing burst/mist chips through __part1461
   (acquire/release only; no spawn()) with __glxBlockFX.tint / dustFor when
   fx && fx.on, else blockColor. Mining swings get a short hit-stop on mineHit
   (a few ms at contact) with anticipation and follow-through, never for guns
   or the place swing. Allocation-free per frame. Off: window.__noAniPlace = 1
   (window.__noAniHitStop = 1 turns off only the mining stop). Stats:
   window.__aniPlace. */
(function aniPlace(W) {
  'use strict';
  const U = W.__aniPlace = {on: 0, err: null, ver: 'aniplace-2', n: 0, fp: 0, tp: 0,
    places: 0, bursts: 0, dusts: 0, hits: 0, phase: 0,
    cfg: {
      tpA: 0.48, fy: 0.08, fz: -0.07, frx: -0.35,
      ant: 0.05, stop: 0.016, follow: 0.10, back: 0.024, through: 0.030, rx: 0.24
    }};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };
  const T = W.THREE;
  const RGB = {r: 0, g: 0, b: 0};
  const PAY = {blockId: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0};
  const D = [0, 0, 0, 0, 0, 0]; // fp place or hitstop: dy, dz, rx
  let ctx = 0, pos = null, rot = null;
  let hsMode = 0, hsT = 0; // 0 off, 1 ant, 2 stop, 3 follow
  const ANT = 1, STOP = 2, FOL = 3;
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const ss = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const bump = t => { const s = Math.sin(Math.PI * (t < 0 ? 0 : t > 1 ? 1 : t)); return s * s; };

  function isGun() {
    try {
      if (typeof GUN !== 'undefined' && typeof selId !== 'undefined' && GUN[selId]) return true;
      const c = held && held.children && held.children[0];
      if (c && c.userData && (c.userData.gun || c.userData.fp1347 === 'musket' || c.userData.fp1347 === 'pistol')) return true;
    } catch (_) {}
    return false;
  }
  function placing() {
    try {
      if (W.__noAniPlace || typeof swingT === 'undefined' || !(swingT > 0) || swingKind !== 'place') return false;
      if (isGun()) return false;
      if (typeof swimming !== 'undefined' && swimming) return false;
      return true;
    } catch (_) { return false; }
  }
  function hsOk() {
    try {
      if (W.__noAniPlace || W.__noAniHitStop || typeof camMode === 'undefined' || camMode !== 0) return false;
      if (typeof hand === 'undefined' || !hand) return false;
      if (isGun()) return false;
      if (typeof swimming !== 'undefined' && swimming) return false;
      return true;
    } catch (_) { return false; }
  }

  // ---------- debris via burst() + BlockFX when present ----------
  function colOf(id, fallback) {
    try {
      const fx = W.__glxBlockFX;
      if (fx && fx.on && typeof fx.tint === 'function') {
        fx.tint(id, RGB);
        let r = RGB.r, g = RGB.g, b = RGB.b;
        if (r <= 1 && g <= 1 && b <= 1) { r *= 255; g *= 255; b *= 255; }
        r = r < 0 ? 0 : r > 255 ? 255 : r;
        g = g < 0 ? 0 : g > 255 ? 255 : g;
        b = b < 0 ? 0 : b > 255 ? 255 : b;
        return (r << 16) | (g << 8) | (b | 0);
      }
    } catch (e) { ERR('tint', e); }
    try { if (typeof blockColor === 'function') return blockColor(id); } catch (_) {}
    return fallback || 0x777777;
  }
  function emit(kind, p) {
    if (W.__noAniPlace) return;
    try {
      if (typeof burst !== 'function') return;
      const id = p && p.blockId;
      const x = (p && p.x) + 0.5 || 0, y = (p && p.y) + 0.5 || 0, z = (p && p.z) + 0.5 || 0;
      const col = colOf(id, 0x888888);
      if (kind === 'footstep' || kind === 'land') {
        let n = kind === 'land' ? 6 : 3, spread = 0.6;
        try {
          const fx = W.__glxBlockFX;
          if (fx && fx.on && typeof fx.dustFor === 'function') {
            const d = fx.dustFor(id, !!(p && p.wet));
            if (d) {
              if (d.count != null) n = d.count;
              if (d.size > 1.2) spread = 0.9;
            }
          }
        } catch (e) { ERR('dust', e); }
        burst(x, y, z, col, n, spread);
        U.dusts++;
      } else {
        const n = kind === 'blockBreak' ? 10 : kind === 'blockPlace' ? 6 : 4;
        burst(x, y, z, col, n, kind === 'blockBreak' ? 1.1 : 0.8);
        U.bursts++;
      }
      U.on = 1; U.n++;
    } catch (e) { ERR('emit', e); }
  }

  function ensureFire() {
    const H = W.__glxAniHooks;
    if (!H || typeof H.on !== 'function') return false;
    if (typeof H.fire === 'function') return true;
    // Fallback only if the live snapshot has not yet exported fire (1.2.242
    // kept it private). Listeners already on() before this wrap are in the
    // private list; blockPlace had no subscribers then. New on() calls are
    // recorded here as well as in the snapshot.
    const lists = Object.create(null);
    const on0 = H.on, off0 = H.off;
    H.on = function (name, fn) {
      if (typeof fn === 'function') {
        if (!lists[name]) lists[name] = [];
        lists[name].push(fn);
      }
      return on0.apply(this, arguments);
    };
    if (typeof off0 === 'function') {
      H.off = function (name, fn) {
        const a = lists[name];
        if (a) { for (let i = a.length - 1; i >= 0; i--) if (a[i] === fn) a.splice(i, 1); }
        return off0.apply(this, arguments);
      };
    }
    H.fire = function (name, src) {
      const a = lists[name];
      if (!a || !a.length) return;
      for (let i = 0, n = a.length; i < n; i++) {
        try { a[i](src); } catch (e) { ERR('hfire', e); }
      }
    };
    H.__aniPlaceFire = 1;
    return true;
  }
  function firePlace() {
    try {
      const H = W.__glxAniHooks;
      if (H && typeof H.fire === 'function') H.fire('blockPlace', PAY);
    } catch (e) { ERR('fire', e); }
  }

  // ---------- hook useItem / setB to emit blockPlace ----------
  function hookPlace() {
    try {
      if (typeof useItem !== 'function' || useItem.__aniPlace) return !!useItem.__aniPlace;
      const orig = useItem;
      const set0 = (typeof setB === 'function') ? setB : null;
      const w = function () {
        if (W.__noAniPlace) return orig.apply(this, arguments);
        let recX = 0, recY = 0, recZ = 0, recId = 0, hit = 0;
        if (set0) {
          const s = function (x, y, z, id) {
            recX = x; recY = y; recZ = z; recId = id; hit = 1;
            return set0.apply(this, arguments);
          };
          s.__aniPlace = 1;
          try { setB = s; } catch (_) {}
        }
        try { return orig.apply(this, arguments); }
        finally {
          try { if (set0) setB = set0; } catch (_) {}
          if (hit) {
            PAY.blockId = recId; PAY.x = recX; PAY.y = recY; PAY.z = recZ;
            PAY.nx = 0; PAY.ny = 1; PAY.nz = 0;
            try { firePlace(); } catch (e) { ERR('bp', e); }
            U.places++;
          }
        }
      };
      w.__aniPlace = 1;
      try { for (const k in orig) w[k] = orig[k]; } catch (_) {}
      useItem = w;
      try { W.useItem = w; } catch (_) {}
      return true;
    } catch (e) { ERR('wrap', e); return false; }
  }

  function sub() {
    try {
      if (!ensureFire()) return false;
      const H = W.__glxAniHooks;
      if (U.sub) return true;
      H.on('blockPlace', function (p) { emit('blockPlace', p); });
      H.on('blockBreak', function (p) { emit('blockBreak', p); });
      H.on('mineHit', function (p) { emit('mineHit', p); if (!W.__noAniHitStop) contact(); });
      H.on('footstep', function (p) { emit('footstep', p); });
      H.on('land', function (p) { emit('land', p); });
      U.sub = 1;
      return true;
    } catch (e) { ERR('sub', e); return false; }
  }

  // ---------- mining hit-stop ----------
  function kick(kind) {
    if (!hsOk()) return;
    if (kind === 'place') return;
    if (hsMode === STOP) return;
    hsMode = ANT; hsT = 0; U.hits++;
  }
  function contact() {
    if (!hsOk()) return;
    hsMode = STOP; hsT = 0;
  }
  function hsStep(dt) {
    const c = U.cfg;
    if (!hsMode) { D[0] = D[1] = D[2] = 0; U.phase = 0; return; }
    hsT += dt || 0;
    if (hsMode === ANT) {
      const k = ss(hsT / c.ant);
      D[0] = -c.back * 0.25 * k; D[1] = c.back * k; D[2] = -c.rx * 0.4 * k;
      if (hsT >= c.ant) { hsMode = STOP; hsT = 0; }
    } else if (hsMode === STOP) {
      D[0] = -c.back * 0.25; D[1] = c.back; D[2] = -c.rx * 0.4;
      if (hsT >= c.stop) { hsMode = FOL; hsT = 0; }
    } else if (hsMode === FOL) {
      const k = clamp01(hsT / c.follow), e = ss(k), go = Math.sin(Math.PI * k);
      D[0] = c.through * 0.5 * go * (1 - e);
      D[1] = -c.through * go * (1 - e);
      D[2] = c.rx * 0.7 * go * (1 - e);
      if (hsT >= c.follow) { hsMode = 0; hsT = 0; D[0] = D[1] = D[2] = 0; }
    }
    U.phase = hsMode; U.on = hsMode ? 1 : 0;
  }

  // ---------- place motion: anticip, reach, follow ----------
  function placeOffsets(t) {
    const c = U.cfg;
    // 0-0.20 anticip (pull back), 0.20-0.55 reach, 0.55-1 follow-through and settle
    if (t < 0.20) {
      const k = ss(t / 0.20);
      D[0] = -0.012 * k; D[1] = 0.028 * k; D[2] = 0.10 * k;
    } else if (t < 0.55) {
      const k = ss((t - 0.20) / 0.35);
      D[0] = -0.012 + (c.fy + 0.012) * k;
      D[1] = 0.028 + (c.fz - 0.028) * k;
      D[2] = 0.10 + (c.frx - 0.10) * k;
    } else {
      const k = ss((t - 0.55) / 0.45), go = Math.sin(Math.PI * k), e = k;
      D[0] = c.fy * (1 - e) + 0.016 * go;
      D[1] = c.fz * (1 - e) - 0.024 * go;
      D[2] = c.frx * (1 - e) - 0.08 * go;
    }
  }

  const VS = T && T.Vector3 && T.Vector3.prototype.set;
  const ES = T && T.Euler && T.Euler.prototype.set;
  function pSet(x, y, z) { try { delete this.set; } catch (_) {} return VS.call(this, x, y + D[0], z + D[1]); }
  function rSet(x, y, z, o) { try { delete this.set; } catch (_) {} return ES.call(this, x + D[2], y, z, o); }
  function unshadow() {
    try { if (pos && Object.prototype.hasOwnProperty.call(pos, 'set')) delete pos.set; } catch (_) {}
    try { if (rot && Object.prototype.hasOwnProperty.call(rot, 'set')) delete rot.set; } catch (_) {}
    pos = rot = null;
  }

  function install() {
    if (!T || typeof updateHand !== 'function') return false;
    if (updateHand.__aniPlace) return true;

    if (typeof strikeCurve === 'function' && typeof updateWorldModel === 'function' && !updateWorldModel.__aniPlace) {
      const sc = strikeCurve;
      const sc2 = function (t, wind) {
        if (ctx === 2) {
          // smooth reach with a small anticip, not the strike wind-up (that jumped ~85 deg)
          if (t < 0.18) return -0.08 * (1 - (1 - t / 0.18) * (1 - t / 0.18));
          return U.cfg.tpA * bump((t - 0.18) / 0.82);
        }
        return sc.apply(this, arguments);
      };
      sc2.__aniPlace = 1;
      try { strikeCurve = sc2; } catch (e) { ERR('sc', e); }
      const uw = updateWorldModel;
      const ww = function () {
        if (typeof camMode === 'undefined' || camMode === 0 || !placing()) return uw.apply(this, arguments);
        ctx = 2; U.on = 1; U.tp++;
        try { return uw.apply(this, arguments); } finally { ctx = 0; U.n++; }
      };
      ww.__aniPlace = 1;
      Object.keys(uw).forEach(k => { if (!(k in ww)) try { ww[k] = uw[k]; } catch (_) {} });
      try { updateWorldModel = ww; } catch (e) { ERR('uw', e); }
    }

    const uh = updateHand;
    const wh = function (dt) {
      const fp = typeof camMode !== 'undefined' && camMode === 0 && typeof hand !== 'undefined' && hand;
      if (fp && placing()) {
        try {
          const dur = (typeof swingDur === 'number' && swingDur > 0) ? swingDur : 0.22;
          const t = 1 - Math.max(0, swingT) / dur;
          placeOffsets(t);
          pos = hand.position; rot = hand.rotation; pos.set = pSet; rot.set = rSet;
          U.on = 1; U.fp++;
        } catch (e) { ERR('fp', e); unshadow(); return uh.apply(this, arguments); }
        try { return uh.apply(this, arguments); } finally { unshadow(); U.n++; }
      }
      if (fp && (hsMode || hsOk())) {
        if (!hsOk()) { hsMode = 0; D[0] = D[1] = D[2] = 0; U.phase = 0; return uh.apply(this, arguments); }
        try { hsStep(dt); } catch (e) { ERR('hs', e); return uh.apply(this, arguments); }
        if (!hsMode) { U.on = 0; return uh.apply(this, arguments); }
        try { pos = hand.position; rot = hand.rotation; pos.set = pSet; rot.set = rSet; U.on = 1; }
        catch (e) { ERR('hspre', e); unshadow(); return uh.apply(this, arguments); }
        try { return uh.apply(this, arguments); } finally { unshadow(); U.n++; }
      }
      return uh.apply(this, arguments);
    };
    wh.__aniPlace = 1;
    Object.keys(uh).forEach(k => { if (!(k in wh)) try { wh[k] = uh[k]; } catch (_) {} });
    try { updateHand = wh; } catch (e) { ERR('uh', e); }

    try {
      if (typeof swing === 'function' && !swing.__aniPlace) {
        const sw = swing;
        const ws = function (kind) {
          const r = sw.apply(this, arguments);
          try { if (kind !== 'place') kick(kind); } catch (e) { ERR('sw', e); }
          return r;
        };
        ws.__aniPlace = 1;
        try { for (const k in sw) ws[k] = sw[k]; } catch (_) {}
        swing = ws;
        try { W.swing = ws; } catch (_) {}
      }
    } catch (e) { ERR('swing', e); }
    return true;
  }

  function boot() {
    const hooked = hookPlace();
    const subscribed = sub();
    if (!U.inst) U.inst = install() ? 1 : 0;
    if (hooked && subscribed && U.inst) return;
    try { requestAnimationFrame(boot); } catch (_) { try { setTimeout(boot, 50); } catch (e) { ERR('raf', e); } }
  }
  boot();
})(typeof window !== 'undefined' ? window : this);
