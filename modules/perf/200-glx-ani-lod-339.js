
/* GLX-ANI-LOD-339 (Animations): 60fps Animation Distance & Frustum LOD Guard.
   - Zero-allocation camera-forward + player-speed tracker, updated once per frame.
   - Phone: mobs / wildlife farther than 22 blocks, or behind the camera, get lightweight scalar
     LOD flags (__aniLodSkip = half-rate, alternating odd/even frames; __aniLodPauseMicro = pause
     ear flicks / antler perks / tail thumps while sprinting or behind the camera). Desktop keeps a
     safe 28-block guard. Micro-detail offsets are faded smoothly (never snapped) so there is zero
     visual pop when the camera turns back.
   - Sonic-frozen mobs in front and close stay 100% live.
   - Polish-ani-338 micro-motion render hooks are wrapped (non-destructive, previous hooks kept)
     so half-rate / paused mobs reuse their last micro offsets instead of recomputing them.
   - 1P hand / tool / torch / sonic animations are never touched and always run full rate.
   Off-switches: ?noAniLod339=1 or window.__noAniLod339 = true.  Telemetry & API: window.__aniLod339.
   Zero new THREE objects, zero per-frame allocations, zero eval, zero scene.traverse. */
(function glxAniLod339(W) {
  'use strict';
  if (W.__aniLod339Init) return;
  W.__aniLod339Init = 1;

  var qs = '';
  try { qs = String(W.location && W.location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noAniLod339=1') >= 0;
  if (offQ) W.__noAniLod339 = true;
  function isOff() { return offQ || W.__noAniLod339 === true; }

  var U = W.__aniLod339 = {
    ver: '1.2.339', on: isOff() ? 0 : 1, off: isOff() ? 1 : 0,
    frames: 0, phone: 0, fast: 0, speed: 0, fx: 0, fz: -1, px: 0, pz: 0,
    tracked: 0, halfRate: 0, skipped: 0, microPaused: 0, frozenLive: 0,
    wrapped: 0, microFull: 0, microReused: 0, microFaded: 0,
    frameMs: 0, budgetHalf: 0, budgetTrips: 0, farLimit: 22, err: null
  };
  function ERR(where, e) { if (!U.err) U.err = where + ': ' + String((e && e.message) || e).substring(0, 160); }
  function halted() {
    return (typeof paused !== 'undefined' && paused) || (typeof started !== 'undefined' && !started);
  }
  function nowMs() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }

  /* ---------- phone detection ---------- */
  var phoneForced = -1, _cachedPhone = -1;
  function _recomputePhone() {
    try {
      var w = W.innerWidth || 1280, h = W.innerHeight || 720;
      _cachedPhone = (Math.min(w, h) <= 480 || w <= 900 || ('ontouchstart' in W)) ? 1 : 0;
    } catch (_) { _cachedPhone = 0; }
  }
  try { W.addEventListener('resize', _recomputePhone, { passive: true }); } catch (_) {}
  function detectPhone() {
    if (phoneForced >= 0) return phoneForced;
    if (_cachedPhone < 0) _recomputePhone();
    return _cachedPhone;
  }

  /* ---------- per-frame scalar tracker (no allocations) ---------- */
  var frame = 0, fx = 0, fz = -1, px = 0, pz = 0, speedSq = 0, fast = 0, phone = 0;
  var farSq = 484, lastPX = 0, lastPZ = 0, haveLast = 0, lastMs = 0, smoothSq = 0;
  var frameMs = 0, overN = 0, underN = 0, budgetHalf = 0;

  function hasP() { try { return typeof P !== 'undefined' && P && typeof P.x === 'number'; } catch (_) { return false; } }

  function track(now) {
    var dt = lastMs ? (now - lastMs) * 0.001 : 0.0167;
    if (dt <= 0) dt = 0.0167;
    /* frame-time estimate (smoothed) for the adaptive secondary-motion budget */
    var fm = dt * 1000;
    if (fm > 250) fm = 250;
    frameMs += (fm - frameMs) * 0.1;
    lastMs = now;

    var yaw = 0;
    try {
      if (typeof camera !== 'undefined' && camera && camera.rotation && typeof camera.rotation.y === 'number') yaw = camera.rotation.y;
      else if (hasP() && typeof P.yaw === 'number') yaw = P.yaw;
    } catch (_) { if (hasP() && typeof P.yaw === 'number') yaw = P.yaw; }
    /* three.js cameras look down -Z; with rotation order YXZ the flat forward is (-sin yaw, -cos yaw) */
    fx = -Math.sin(yaw);
    fz = -Math.cos(yaw);

    if (hasP()) {
      px = P.x; pz = P.z;
      var vx = 0, vz = 0;
      if (haveLast) { vx = (px - lastPX) / dt; vz = (pz - lastPZ) / dt; }
      var sq = vx * vx + vz * vz;
      if (typeof P.vx === 'number' && typeof P.vz === 'number') {
        var vs = P.vx * P.vx + P.vz * P.vz;
        if (vs > sq) sq = vs;
      }
      lastPX = px; lastPZ = pz; haveLast = 1;
      if (sq > 2500) sq = 2500; /* ignore teleports */
      smoothSq += (sq - smoothSq) * Math.min(1, dt * 10);
    }
    speedSq = smoothSq;
    fast = speedSq > 30.25 ? 1 : 0; /* 5.5 blocks/s */
    phone = detectPhone();
    farSq = phone ? 484 : 784;

    /* adaptive hysteresis for secondary world micro-motion on phone: trip > 20 ms, release < 17.5 ms */
    if (phone) {
      if (!budgetHalf) {
        if (frameMs > 20) { overN++; if (overN >= 30) { budgetHalf = 1; overN = 0; U.budgetTrips++; } } else overN = 0;
      } else {
        if (frameMs < 17.5) { underN++; if (underN >= 90) { budgetHalf = 0; underN = 0; } } else underN = 0;
      }
    } else { budgetHalf = 0; overN = 0; underN = 0; }

    U.fx = fx; U.fz = fz; U.px = px; U.pz = pz; U.phone = phone; U.fast = fast;
    U.speed = Math.sqrt(speedSq); U.frameMs = frameMs; U.budgetHalf = budgetHalf; U.farLimit = phone ? 22 : 28;
  }

  /* ---------- zero-allocation helpers ---------- */
  function distSq(x, z) { var dx = x - px, dz = z - pz; return dx * dx + dz * dz; }
  /* behind-camera test without sqrt: cos < -0.15  <=>  dot < 0 and dot*dot > 0.0225*dSq */
  function behindDot(dot, dSq) {
    return dSq > 25 && dot < 0 && dot * dot > 0.0225 * dSq;
  }
  function inFront(x, z) {
    var dSq = distSq(x, z);
    return !behindDot((x - px) * fx + (z - pz) * fz, dSq);
  }
  function isFastMoving() { return fast === 1; }
  /* 0 = skip this frame, 1 = full rate, 2 = half rate (tick now) */
  function shouldTick(x, z, id, isMicro) {
    if (isOff()) return 1;
    var dSq = distSq(x, z);
    var behind = behindDot((x - px) * fx + (z - pz) * fz, dSq);
    if (isMicro && (behind || fast)) return 0;
    var half = dSq > farSq || behind || (isMicro && budgetHalf);
    if (!half) return 1;
    var par = (frame + ((id | 0) & 1)) & 1;
    return par === 0 ? 2 : 0;
  }

  function isFrozen(m) {
    try {
      if (W.__sonic338 && typeof W.__sonic338.isFrozen === 'function' && W.__sonic338.isFrozen(m)) return true;
    } catch (_) {}
    if (m.__sonicFrozen || m.sonicFrozen || m.frozen) return true;
    return false;
  }

  /* ---------- per-entity LOD flags + smooth micro fade ---------- */
  function rootOf(m) { return m.g || m.group || m.mesh || m.root || null; }

  function markEntity(m, id, dt) {
    var g = rootOf(m);
    if (!g || !g.position) return;
    var x = g.position.x, z = g.position.z;
    var dSq = distSq(x, z);
    var behind = behindDot((x - px) * fx + (z - pz) * fz, dSq);
    var far = dSq > farSq;
    var frozen = isFrozen(m);
    var half = (far || behind) ? 1 : 0;
    var pauseMicro = (behind || fast === 1) ? 1 : 0;
    if (frozen && !behind && !far) { half = 0; pauseMicro = 0; U.frozenLive++; }
    var skip = 0;
    if (half && ((frame + (id & 1)) & 1) === 1) skip = 1;
    m.__aniLodHalf = half;
    m.__aniLodSkip = skip;
    m.__aniLodPauseMicro = pauseMicro;
    m.__aniLodBehind = behind ? 1 : 0;
    /* micro-detail fade factor: 1 = full micro detail, 0 = micro detail eased out */
    var k = m.__aniLodMicroK;
    if (k === undefined) k = 1;
    var target = pauseMicro ? 0 : 1;
    if (k !== target) {
      var rate = Math.min(1, dt * 6);
      k += (target - k) * rate;
      if (Math.abs(target - k) < 0.004) k = target;
    }
    m.__aniLodMicroK = k;
    U.tracked++;
    if (half) U.halfRate++;
    if (skip) U.skipped++;
    if (pauseMicro) U.microPaused++;
  }

  var lodDt = 0.0167;
  function markAll() {
    var i, L;
    U.tracked = 0; U.halfRate = 0; U.skipped = 0; U.microPaused = 0; U.frozenLive = 0;
    try {
      if (typeof mobs !== 'undefined' && mobs && mobs.length) {
        L = mobs; for (i = 0; i < L.length; i++) if (L[i]) markEntity(L[i], i, lodDt);
      }
    } catch (e) { ERR('mobs', e); }
    try {
      if (typeof animals !== 'undefined' && animals && animals.length && animals !== (typeof mobs !== 'undefined' ? mobs : null)) {
        L = animals; for (i = 0; i < L.length; i++) if (L[i]) markEntity(L[i], i + 100, lodDt);
      }
    } catch (e) { ERR('animals', e); }
    try {
      var sw = W.__scottishWildlife335;
      if (sw && sw.active && sw.active.length) {
        L = sw.active; for (i = 0; i < L.length; i++) if (L[i]) markEntity(L[i], i + 300, lodDt);
      }
    } catch (e) { ERR('wildlife', e); }
  }

  function clearAll() {
    var i, L, m;
    try {
      if (typeof mobs !== 'undefined' && mobs) { L = mobs; for (i = 0; i < L.length; i++) { m = L[i]; if (m) { m.__aniLodSkip = 0; m.__aniLodHalf = 0; m.__aniLodPauseMicro = 0; m.__aniLodMicroK = 1; } } }
      var sw = W.__scottishWildlife335;
      if (sw && sw.active) { L = sw.active; for (i = 0; i < L.length; i++) { m = L[i]; if (m) { m.__aniLodSkip = 0; m.__aniLodHalf = 0; m.__aniLodPauseMicro = 0; m.__aniLodMicroK = 1; } } }
    } catch (_) {}
  }

  /* ---------- polish-ani-338 micro-motion gating (render hooks, non-destructive) ---------- */
  /* Fixed scratch slots for base rotations captured before the wrapped hook runs. */
  var BS = [], BS_N = 24;
  for (var bi = 0; bi < BS_N; bi++) BS.push({ o: null, x: 0, y: 0, z: 0 });
  var RS = [];
  for (var ri = 0; ri < BS_N; ri++) RS.push({ o: null, x: 0, y: 0, z: 0 });

  function putPart(o, arr, n) {
    if (o && o.rotation && n < BS_N) { arr[n].o = o; return n + 1; }
    return n;
  }
  function partsOf(m, arr) {
    var n = 0, p = m.parts || null, i;
    if (p) {
      n = putPart(p.head, arr, n); n = putPart(p.antlerL, arr, n); n = putPart(p.antlerR, arr, n);
      n = putPart(p.tail, arr, n); n = putPart(p.wingL, arr, n); n = putPart(p.wingR, arr, n);
      n = putPart(p.trunk, arr, n); n = putPart(p.trunkMid, arr, n);
      if (p.ears && p.ears.length) for (i = 0; i < p.ears.length && i < 2; i++) n = putPart(p.ears[i], arr, n);
    }
    if (m.head && (!p || m.head !== p.head)) n = putPart(m.head, arr, n);
    if (m.tail && (!p || m.tail !== p.tail)) n = putPart(m.tail, arr, n);
    var ears = m.ears;
    if (ears && ears.length && (!p || ears !== p.ears)) for (i = 0; i < ears.length && i < 2; i++) n = putPart(ears[i], arr, n);
    return n;
  }

  function wrapGroup(m) {
    var g = rootOf(m);
    if (!g) return;
    if (g.__aniLod339Wrap && g.__aniLod339Wrap === g.onBeforeRender) return;
    if (!g.__polishAni338Wrapped) return; /* only gate the polish micro-motion hooks */
    var prevB = g.onBeforeRender, prevA = g.onAfterRender;
    var mode = 0; /* 0 none, 1 full (prevA restores), 2 reused (we restore) */
    var nR = 0;
    /* cache the micro-detail part list once per wrap (no per-frame list building) */
    var PL = m.__aniLodParts;
    if (!PL) { PL = m.__aniLodParts = []; }
    PL.length = 0;
    var pn = partsOf(m, BS);
    for (var pi = 0; pi < pn; pi++) PL.push(BS[pi].o);
    var before = function () {
      if (isOff() || halted()) { mode = 0; if (typeof prevB === 'function') return prevB.apply(this, arguments); return; }
      var k = m.__aniLodMicroK; if (k === undefined) k = 1;
      var half = m.__aniLodHalf === 1 || budgetHalf === 1;
      /* fast path: full-rate, unfaded mob -> exactly the original hook, nothing else */
      if (!half && m.__aniLodPauseMicro !== 1 && k === 1) {
        m.__aniLodMicroCached = 0;
        mode = 0;
        if (typeof prevB === 'function') return prevB.apply(this, arguments);
        return;
      }
      var skipNow = m.__aniLodSkip === 1 || (budgetHalf === 1 && (frame & 1) === 1);
      var i, o;
      if (m.__aniLodMicroCached === 1 && ((half && skipNow) || m.__aniLodPauseMicro === 1)) {
        /* reuse last micro offsets (scaled by the smooth fade k): no micro recompute this frame */
        nR = PL.length;
        for (i = 0; i < nR; i++) {
          o = PL[i];
          RS[i].x = o.rotation.x; RS[i].y = o.rotation.y; RS[i].z = o.rotation.z;
          if (o.__aniLod339dx) o.rotation.x += o.__aniLod339dx * k;
          if (o.__aniLod339dy) o.rotation.y += o.__aniLod339dy * k;
          if (o.__aniLod339dz) o.rotation.z += o.__aniLod339dz * k;
        }
        mode = 2;
        if (half && skipNow) U.microReused++;
        if (k < 0.999) U.microFaded++;
        return;
      }
      /* full rate: capture bases, let the wrapped hook add its micro offsets, remember them */
      var n = PL.length;
      for (i = 0; i < n; i++) { o = PL[i]; BS[i].x = o.rotation.x; BS[i].y = o.rotation.y; BS[i].z = o.rotation.z; }
      if (typeof prevB === 'function') prevB.apply(this, arguments);
      for (i = 0; i < n; i++) {
        o = PL[i];
        o.__aniLod339dx = o.rotation.x - BS[i].x;
        o.__aniLod339dy = o.rotation.y - BS[i].y;
        o.__aniLod339dz = o.rotation.z - BS[i].z;
      }
      if (k < 0.999) {
        /* fading back in: blend live micro offsets by k so nothing snaps */
        for (i = 0; i < n; i++) {
          o = PL[i];
          o.rotation.x = BS[i].x + o.__aniLod339dx * k;
          o.rotation.y = BS[i].y + o.__aniLod339dy * k;
          o.rotation.z = BS[i].z + o.__aniLod339dz * k;
        }
        U.microFaded++;
      }
      m.__aniLodMicroCached = 1;
      mode = 1;
      U.microFull++;
    };
    var after = function () {
      if (mode === 2) {
        for (var i = nR - 1; i >= 0; i--) { var s = RS[i], o = PL[i]; o.rotation.x = s.x; o.rotation.y = s.y; o.rotation.z = s.z; }
        nR = 0;
      }
      mode = 0;
      if (typeof prevA === 'function') return prevA.apply(this, arguments);
    };
    g.onBeforeRender = before;
    g.onAfterRender = after;
    g.__aniLod339Wrap = before;
    U.wrapped++;
  }

  function wrapAll() {
    var i, L;
    try {
      if (typeof mobs !== 'undefined' && mobs && mobs.length) { L = mobs; for (i = 0; i < L.length; i++) if (L[i]) wrapGroup(L[i]); }
      if (typeof animals !== 'undefined' && animals && animals.length) { L = animals; for (i = 0; i < L.length; i++) if (L[i]) wrapGroup(L[i]); }
      var sw = W.__scottishWildlife335;
      if (sw && sw.active && sw.active.length) { L = sw.active; for (i = 0; i < L.length; i++) if (L[i]) wrapGroup(L[i]); }
    } catch (e) { ERR('wrap', e); }
  }

  /* ---------- main loop ---------- */
  var wasOff = false, hookTick = 0;
  function tick(t) {
    W.requestAnimationFrame(tick);
    try {
      if (isOff()) {
        U.on = 0; U.off = 1;
        if (!wasOff) { clearAll(); wasOff = true; }
        return;
      }
      wasOff = false;
      U.on = 1; U.off = 0;
      if (halted()) { lastMs = 0; haveLast = 0; return; }
      var now = typeof t === 'number' ? t : nowMs();
      var dt = lastMs ? (now - lastMs) * 0.001 : 0.0167;
      if (dt > 0.1) dt = 0.1; if (dt < 0.001) dt = 0.001;
      lodDt = dt;
      frame++;
      U.frames++;
      if (typeof SET !== 'undefined' && SET && SET.noMobs) return;
      track(now);
      if ((frame & 3) === 0) markAll();
      if ((hookTick++ & 63) === 0) wrapAll();
    } catch (e) { ERR('tick', e); }
  }

  U.shouldTick = shouldTick;
  U.inFront = inFront;
  U.distSq = distSq;
  U.isFastMoving = isFastMoving;
  U.setPhoneMode = function (b) { phoneForced = (b === null || b === undefined) ? -1 : (b ? 1 : 0); phone = detectPhone(); farSq = phone ? 484 : 784; U.phone = phone; return phone; };
  U.stats = function () {
    return { ver: U.ver, on: U.on, off: U.off, frames: U.frames, phone: U.phone, fast: U.fast, speed: U.speed,
      fx: U.fx, fz: U.fz, tracked: U.tracked, halfRate: U.halfRate, skipped: U.skipped, microPaused: U.microPaused,
      frozenLive: U.frozenLive, wrapped: U.wrapped, frameMs: U.frameMs, budgetHalf: U.budgetHalf,
      budgetTrips: U.budgetTrips, farLimit: U.farLimit, err: U.err };
  };

  if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(tick);
})(typeof window !== 'undefined' ? window : this);
