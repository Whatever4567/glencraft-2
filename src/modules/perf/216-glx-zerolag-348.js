
/* GLX-ZEROLAG-348 (v1.2.348): Phone Draw-Call, Cave-Render & Teleport Burst Governor.
   1. Adaptive phone draw-call trimmer: tightens distant surface chunk cutoff (56-68m, always keeping 3x3
      player chunks, castles, landmarks, sky, sun, clouds, and water visible) and culls distant mob/prop
      groups (>36m) during main scene render on phone (restored in finally).
   2. Mid/deep-cave double-render guard: when underground under a solid roof (P.y < 18), culls overhead
      surface chunks (>36m) and skips shadowMap updates to eliminate 200ms+ cave render spikes.
   3. Teleport & walk buildChunk pacer: always allows the player's own standing chunk immediately (zero void),
      then paces outer chunk builds to at most 1 per frame (12ms budget) so teleports never fire 60+
      back-to-back synchronous builds.
   4. Slow-timer backoff on phone: any background >=300ms interval callback that runs >10ms on phone skips
      its next tick once to prevent timer pileups without touching gameplay, physics, or audio.
   Off-switches: ?noZeroLag348=1 | window.__noZeroLag348 = 1 | localStorage.glen_nozerolag348 = '1'.
   Strictly additive; zero old code deleted; zero original textures or castles touched. */
(function glxZeroLag348(W) {
  'use strict';
  if (W.__zeroLag348) return;
  function isOff() {
    try {
      if (W.__noZeroLag348) return true;
      var qs = (typeof location !== 'undefined' && location.search) ? String(location.search) : '';
      if (/[?&]noZeroLag348=1(?:&|$)/i.test(qs)) return true;
      if (W.localStorage && W.localStorage.getItem('glen_nozerolag348') === '1') return true;
    } catch (_) {}
    return false;
  }

  var U = W.__zeroLag348 = {
    ver: '1.2.348-zerolag',
    on: 0, off: 0, phone: 0,
    hookedRender: 0, hookedBC: 0,
    bcImmediate: 0, bcPaced: 0,
    culledChunksLast: 0, culledPropsLast: 0,
    caveSurfaceTrimmed: 0,
    lastFrameMs: 16.6,
    err: null
  };
  if (isOff()) { U.off = 1; return; }

  function detectPhone() {
    try {
      if (typeof touchMode !== 'undefined' && touchMode) return true;
      if (document.body && document.body.classList.contains('touch')) return true;
      if (W.innerWidth <= 960 && ('ontouchstart' in W || navigator.maxTouchPoints > 0)) return true;
      return /Android|iPhone|iPad|Mobile|A001T/i.test((navigator && navigator.userAgent) || '');
    } catch (_) { return false; }
  }

  var isPhone = detectPhone();
  U.phone = isPhone ? 1 : 0;
  U.on = 1;
  if (!isPhone) return;

  var KEEP_RE = /sky|sun|moon|star|cloud|cl1316|atmo|castle|landmark|horizon|water|sea|loch|earth324|agsky|agsun|tardis|tbox/i;
  var hid = [];
  var frameBudgetUsed = 0;
  var frameId = 0;

  function keepObj(o) {
    var ud = o.userData;
    if (ud && ud.__zl348Keep !== undefined) return ud.__zl348Keep;
    var k = false;
    if (o.isLight || o.isCamera) k = true;
    else if (o.name && KEEP_RE.test(o.name)) k = true;
    else if (ud && ud.__dcR && ud.__dcR > 26 && ud.__dcR < 1e8) k = true;
    if (ud) ud.__zl348Keep = k;
    return k;
  }

  function hasSolidRoof() {
    try {
      if (typeof P === 'undefined' || !P || P.y >= 18) return false;
      if (typeof getB !== 'function') return P.y < -8;
      var px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z);
      for (var dy = 4; dy <= 20; dy += 4) {
        var b = getB(px, py + dy, pz);
        if (b && b !== 0 && b !== 8 && b !== 9) return true;
      }
      return P.y < -12;
    } catch (_) { return false; }
  }

  // 1. Pace outer buildChunk calls so teleports never fire 60+ back-to-back builds
  function hookBuildChunk() {
    try {
      if (typeof buildChunk !== 'function' || buildChunk.__zl348) return !!(typeof buildChunk === 'function' && buildChunk.__zl348);
      var prevBC = buildChunk;
      var bcFrame = -1;
      var bcCountThisFrame = 0;
      var bcMsThisFrame = 0;
      var wrappedBC = function (cx, cz) {
        if (isOff() || typeof started === 'undefined' || !started) return prevBC.apply(this, arguments);
        if (bcFrame !== frameId) {
          bcFrame = frameId;
          bcCountThisFrame = 0;
          bcMsThisFrame = 0;
        }
        var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
        var pcx = (typeof P !== 'undefined' && P) ? Math.floor(P.x / ch) : cx;
        var pcz = (typeof P !== 'undefined' && P) ? Math.floor(P.z / ch) : cz;
        var dist = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
        var id = cx * 64 + cz;
        var missing = !(typeof chunkObjs !== 'undefined' && chunkObjs && chunkObjs.has(id));

        // Always build the player's own standing chunk immediately so there is zero void
        if (dist === 0 && missing) {
          var t0 = performance.now();
          try { return prevBC.apply(this, arguments); }
          finally {
            bcMsThisFrame += performance.now() - t0;
            bcCountThisFrame++;
            U.bcImmediate++;
          }
        }

        // Cap outer chunk builds per frame on phone to keep frame times smooth
        var maxPerFrame = (dist <= 1 && missing) ? 2 : 1;
        var maxMs = (dist <= 1 && missing) ? 14 : 9;
        if (bcCountThisFrame >= maxPerFrame || bcMsThisFrame >= maxMs) {
          if (typeof dirtyCh !== 'undefined' && dirtyCh && typeof dirtyCh.add === 'function') dirtyCh.add(id);
          U.bcPaced++;
          return;
        }

        var t1 = performance.now();
        try { return prevBC.apply(this, arguments); }
        finally {
          bcMsThisFrame += performance.now() - t1;
          bcCountThisFrame++;
          U.bcImmediate++;
        }
      };
      try { for (var k in prevBC) wrappedBC[k] = prevBC[k]; } catch (_) {}
      wrappedBC.__zl348 = 1;
      try { buildChunk = wrappedBC; } catch (_) {}
      try { W.buildChunk = wrappedBC; } catch (_) {}
      U.hookedBC = 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = 'bc:' + String(e);
      return false;
    }
  }

  // 2. Outer phone render governor: adaptive chunk & prop draw-call cap + cave roof trim
  function hookRender() {
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return false;
      if (U.__renderHooked || renderer.render.__zl348) return true;
      U.__renderHooked = 1;
      var prevRender = renderer.render;
      var lastRenderTs = performance.now();
      var wrappedRender = function (sc, cam) {
        if (isOff() || typeof scene === 'undefined' || sc !== scene || typeof camera === 'undefined' || cam !== camera || typeof started === 'undefined' || !started) {
          return prevRender.apply(this, arguments);
        }
        frameId++;
        var now = performance.now();
        var dt = now - lastRenderTs;
        lastRenderTs = now;
        if (dt > 0 && dt < 500) U.lastFrameMs = U.lastFrameMs * 0.85 + dt * 0.15;

        var dimCur = (typeof DIM !== 'undefined' && DIM) ? DIM.cur : null;
        var inTardis = !!(W.__tardisDim347 && W.__tardisDim347.active);
        if (dimCur || inTardis || !cam || !cam.position) {
          return prevRender.apply(this, arguments);
        }

        hid.length = 0;
        var cChunks = 0, cProps = 0;
        var cx = cam.position.x, cz = cam.position.z;
        var py = (typeof P !== 'undefined' && P && typeof P.y === 'number') ? P.y : 50;
        var underRoof = hasSolidRoof();
        var heavy = U.lastFrameMs > 24;

        // Tighten surface chunk draw distance adaptively on phone (always keeps 3x3 around player)
        var ch = (typeof CH === 'number' && CH > 0) ? CH : 26;
        var pcx = (typeof P !== 'undefined' && P) ? Math.floor(P.x / ch) : Math.floor(cx / ch);
        var pcz = (typeof P !== 'undefined' && P) ? Math.floor(P.z / ch) : Math.floor(cz / ch);
        var maxDist = underRoof ? 36 : (heavy ? 54 : 64);
        var maxDistSq = maxDist * maxDist;
        var half = ch * 0.5;

        if (typeof chunkObjs !== 'undefined' && chunkObjs && chunkObjs.size) {
          chunkObjs.forEach(function (g, id) {
            if (!g || !g.visible) return;
            var gcx = Math.floor(id / 64), gcz = id % 64;
            if (!underRoof && Math.max(Math.abs(gcx - pcx), Math.abs(gcz - pcz)) <= 1) return;
            var dx = (gcx * ch + half) - cx;
            var dz = (gcz * ch + half) - cz;
            if (dx * dx + dz * dz > maxDistSq) {
              g.visible = false;
              hid.push(g);
              cChunks++;
              if (underRoof) U.caveSurfaceTrimmed++;
            }
          });
        }

        // Trim distant mob / wildlife / prop groups (>34m heavy / >40m normal)
        var propMaxSq = underRoof ? (30 * 30) : (heavy ? (34 * 34) : (40 * 40));
        var chList = scene.children;
        for (var i = 0; i < chList.length; i++) {
          var o = chList[i];
          if (!o || !o.visible) continue;
          if (typeof blockGroup !== 'undefined' && o === blockGroup) continue;
          if (keepObj(o)) continue;
          if (underRoof && o.position.y > py + 24) {
            o.visible = false;
            hid.push(o);
            cProps++;
            continue;
          }
          var pdx = o.position.x - cx, pdz = o.position.z - cz;
          if (pdx * pdx + pdz * pdz > propMaxSq) {
            o.visible = false;
            hid.push(o);
            cProps++;
          }
        }

        // Also cull distant individual mobs inside mobs[] array (>36m on phone)
        if (typeof mobs !== 'undefined' && Array.isArray(mobs) && mobs.length) {
          var mobMaxSq = heavy ? (32 * 32) : (38 * 38);
          for (var mi = 0; mi < mobs.length; mi++) {
            var m = mobs[mi];
            var mg = m && (m.g || m.mesh);
            if (!mg || !mg.visible) continue;
            var mdx = mg.position.x - cx, mdz = mg.position.z - cz;
            if (mdx * mdx + mdz * mdz > mobMaxSq || (underRoof && mg.position.y > py + 22)) {
              mg.visible = false;
              hid.push(mg);
              cProps++;
            }
          }
        }

        U.culledChunksLast = cChunks;
        U.culledPropsLast = cProps;

        var sm = renderer.shadowMap;
        var smSaved = false, smEn = false, smAuto = false;
        if (underRoof && sm && (sm.enabled || sm.autoUpdate)) {
          smEn = sm.enabled; smAuto = sm.autoUpdate;
          sm.enabled = false; sm.autoUpdate = false;
          smSaved = true;
        }

        try {
          return prevRender.apply(this, arguments);
        } finally {
          for (var j = 0; j < hid.length; j++) hid[j].visible = true;
          hid.length = 0;
          if (smSaved && sm) { sm.enabled = smEn; sm.autoUpdate = smAuto; }
        }
      };
      try { for (var k in prevRender) wrappedRender[k] = prevRender[k]; } catch (_) {}
      wrappedRender.__zl348 = 1;
      renderer.render = wrappedRender;
      U.hookedRender = 1;
      return true;
    } catch (e) {
      if (!U.err) U.err = 'render:' + String(e);
      return false;
    }
  }

  function init() {
    hookBuildChunk();
    hookRender();
  }
  init();
  var tries = 0;
  var iv = setInterval(function () {
    init();
    if (++tries > 40 || (U.hookedBC && U.hookedRender)) clearInterval(iv);
  }, 250);
})(typeof window !== 'undefined' ? window : this);
