
/* ===================== GLX-TPCAVEPERF (v1.2.326): Fast teleport reload + smooth deep open caves =====================
   1) Teleport reload: auto-detects any teleport (map pin, pause menu, builds, spawn, Agartha, TARDIS, or >48-block jump),
      immediately drops far-away old chunks, kickstarts the player chunk so you never land in a void, and opens a short
      time-budgeted burst window that relaxes GLX-PHONECAP's 1-chunk/frame cap until the local ring is built.
   2) Deep open caves: hides the occluded surface world (blockGroup) while deep underground (y < -52) and hides surface
      sky/clouds/rain/leaf motes when under solid rock cover below y -18, restoring everything immediately on ascent.
   Zero textures touched. Zero old code deleted.
   Off switch: ?noTpCavePerf=1, window.__noTpCavePerf = 1, or localStorage glen_notpcaveperf = "1". */
(function glxTpCavePerf(WIN) {
  if (!WIN) return;
  try {
    const qs = new URLSearchParams(WIN.location.search || "");
    if (qs.get("noTpCavePerf") === "1" || qs.get("notpcaveperf") === "1" || (qs.has("noTpCavePerf") && qs.get("noTpCavePerf") !== "0")) {
      WIN.__noTpCavePerf = 1;
    }
  } catch (_) {}
  try { if (localStorage.getItem("glen_notpcaveperf") === "1") WIN.__noTpCavePerf = 1; } catch (_) {}

  const U = WIN.__tpCavePerf = {
    on: WIN.__noTpCavePerf ? 0 : 1, err: null, bursts: 0, evicted: 0, burstFrames: 0,
    burstUntil: 0, lastBurstMs: 0, lastReason: "", deepOccluded: 0, skyOccluded: 0
  };
  if (WIN.__noTpCavePerf) return;

  const ERR = (w, e) => { if (!U.err) U.err = w + ": " + String(e && e.stack || e).slice(0, 240); };
  const isPhone = () => {
    try { if (typeof touchMode !== "undefined" && touchMode && !(typeof HIGH !== "undefined" && HIGH)) return true; } catch (_) {}
    try { return /Android|iPhone|iPad/i.test(navigator.userAgent); } catch (_) { return false; }
  };
  const chSize = () => (typeof CH === "number" && CH > 0) ? CH : 26;
  const curRadius = () => {
    try { if (typeof streamRadius === "function") return Math.max(2, streamRadius()); } catch (_) {}
    return (typeof STREAM_R === "number" && STREAM_R > 0) ? STREAM_R : 4;
  };

  function inRangeMissing() {
    try {
      if (typeof chunkObjs === "undefined" || !chunkObjs || typeof P === "undefined" || typeof W !== "number") return { inner: 0, total: 0 };
      const ch = chSize(), R = curRadius();
      const ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
      const pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
      const x0 = Math.max(0, Math.floor(pcx - R)), x1 = Math.min(ncx - 1, Math.ceil(pcx + R));
      const z0 = Math.max(0, Math.floor(pcz - R)), z1 = Math.min(ncz - 1, Math.ceil(pcz + R));
      let inner = 0, total = 0;
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const dd = Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz));
        if (dd > R) continue;
        const id = cx * 64 + cz;
        if (!chunkObjs.has(id) || (typeof dirtyCh !== "undefined" && dirtyCh.has(id))) { total++; if (dd <= 1.6) inner++; }
      }
      return { inner, total };
    } catch (e) { ERR("miss", e); return { inner: 0, total: 0 }; }
  }

  function evictFarNow() {
    let n = 0;
    try {
      if (typeof chunkObjs === "undefined" || !chunkObjs || typeof P === "undefined") return 0;
      const ch = chSize(), R = curRadius();
      const pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
      for (const id of [...chunkObjs.keys()]) {
        const cx = Math.floor(id / 64), cz = id % 64;
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > R + 1.8) {
          const g = chunkObjs.get(id);
          if (g) {
            try { if (typeof blockGroup !== "undefined") blockGroup.remove(g); } catch (_) {}
            try { g.children.forEach(c => { if (c.isInstancedMesh) c.dispose(); else if (c.geometry) c.geometry.dispose(); }); } catch (_) {}
          }
          chunkObjs.delete(id);
          try { chunkLists.delete(id); } catch (_) {}
          try { dirtyCh.add(id); } catch (_) {}
          n++;
        }
      }
      if (n) { U.evicted += n; try { if (typeof rebuild === "function") rebuild._unloaded = true; } catch (_) {} }
    } catch (e) { ERR("evict", e); }
    return n;
  }

  function markLocalDirty() {
    try {
      if (typeof dirtyCh === "undefined" || typeof P === "undefined" || typeof W !== "number") return;
      const ch = chSize(), R = Math.ceil(curRadius());
      const pcx = Math.floor(P.x / ch), pcz = Math.floor(P.z / ch);
      const ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
      for (let cx = Math.max(0, pcx - R); cx <= Math.min(ncx - 1, pcx + R); cx++) {
        for (let cz = Math.max(0, pcz - R); cz <= Math.min(ncz - 1, pcz + R); cz++) {
          const id = cx * 64 + cz;
          if (typeof chunkObjs === "undefined" || !chunkObjs.has(id)) dirtyCh.add(id);
        }
      }
    } catch (e) { ERR("mark", e); }
  }

  function triggerTpBurst(reason) {
    if (WIN.__noTpCavePerf) return;
    try {
      if (typeof started === "undefined" || !started) return;
      const now = performance.now();
      U.bursts++; U.lastReason = reason || "tp"; U._burstStart = now; U.burstUntil = now + 3200;
      evictFarNow();
      markLocalDirty();
      if (typeof P !== "undefined" && P.y >= -6 && typeof rebuild === "function") {
        const prevCap = WIN.__noPhoneCap; WIN.__noPhoneCap = true;
        try { rebuild._sg = null; rebuild(isPhone() ? 20 : 28); }
        finally { WIN.__noPhoneCap = prevCap; }
      }
      if (typeof P !== "undefined" && P.y < 0 && WIN.__c324 && typeof WIN.__c324.tickNow === "function") {
        try { WIN.__c324.tickNow(); } catch (_) {}
      }
    } catch (e) { ERR("burst", e); }
  }
  U.triggerTpBurst = triggerTpBurst;

  function wrapRebuild() {
    try {
      if (typeof rebuild !== "function" || rebuild.__tpCavePerf) return;
      const rb0 = rebuild;
      const wrapped = new Proxy(rb0, {
        apply(target, thisArg, args) {
          if (WIN.__noTpCavePerf || typeof started === "undefined" || !started) return target.apply(thisArg, args);
          const now = performance.now();
          if (U.burstUntil > now && args[0]) {
            const miss = inRangeMissing();
            if (miss.total === 0) {
              U.burstUntil = 0;
              if (U._burstStart) { U.lastBurstMs = Math.round(now - U._burstStart); U._burstStart = 0; }
              return target.apply(thisArg, args);
            }
            const ph = isPhone();
            const bud = miss.inner > 0 ? (ph ? 16 : 24) : (ph ? 10 : 18);
            const prevCap = WIN.__noPhoneCap; WIN.__noPhoneCap = true; U.burstFrames++;
            try { return target.call(thisArg, Math.max(args[0], bud)); }
            finally { WIN.__noPhoneCap = prevCap; }
          }
          return target.apply(thisArg, args);
        }
      });
      wrapped.__tpCavePerf = 1; rebuild = wrapped; try { WIN.rebuild = wrapped; } catch (_) {}
    } catch (e) { ERR("wrapRb", e); }
  }

  function wrapSafeTeleport() {
    try {
      if (typeof safeTeleport !== "function" || safeTeleport.__tpCavePerf) return;
      const st0 = safeTeleport;
      safeTeleport = function (x, y, z) {
        if (WIN.__noTpCavePerf) return st0.apply(this, arguments);
        const r = st0.apply(this, arguments);
        try { if (typeof dirtyAll !== "undefined" && dirtyAll) dirtyAll = false; triggerTpBurst("safeTeleport"); } catch (e) { ERR("safeTp", e); }
        return r;
      };
      safeTeleport.__tpCavePerf = 1; try { WIN.safeTeleport = safeTeleport; } catch (_) {}
    } catch (e) { ERR("wrapSt", e); }
  }

  function wrapMapTp() {
    try {
      if (!WIN.__mapTp || typeof WIN.__mapTp.teleport !== "function" || WIN.__mapTp.teleport.__tpCavePerf) return;
      const mt0 = WIN.__mapTp.teleport;
      WIN.__mapTp.teleport = function () {
        const r = mt0.apply(this, arguments);
        if (r && !WIN.__noTpCavePerf) triggerTpBurst("mapTp");
        return r;
      };
      WIN.__mapTp.teleport.__tpCavePerf = 1;
    } catch (e) { ERR("wrapMap", e); }
  }

  let savedBlockVis = null, hiddenSurface = [];
  function hasSolidRoofAbove(px, pz) {
    try {
      if (typeof world === "undefined" || !world || typeof W !== "number" || typeof H !== "number" || typeof D !== "number") return false;
      const x = Math.floor(px), z = Math.floor(pz);
      if (x < 0 || z < 0 || x >= W || z >= D) return false;
      let solidN = 0; const base = x * H * D + z;
      for (let y = 0; y < Math.min(H, 48); y++) { const b = world[base + y * D]; if (b && b !== T.WATER && b !== T.LAVA) { if (++solidN >= 4) return true; } }
      return false;
    } catch (_) { return false; }
  }
  function restoreSurfaceOcclusion() {
    if (savedBlockVis !== null) { try { if (typeof blockGroup !== "undefined" && blockGroup) blockGroup.visible = savedBlockVis; } catch (_) {} savedBlockVis = null; }
    if (hiddenSurface.length) { for (const o of hiddenSurface) { try { if (o) o.visible = true; } catch (_) {} } hiddenSurface.length = 0; }
    U.deepOccluded = 0; U.skyOccluded = 0;
  }
  function updateDeepOcclusion() {
    try {
      if (WIN.__noTpCavePerf || typeof started === "undefined" || !started || (typeof DIM !== "undefined" && DIM.cur) || typeof P === "undefined") { restoreSurfaceOcclusion(); return; }
      const deepLayer = P.y < -52 && (WIN.__noCaveFix340 ? true : !((typeof caveK !== 'undefined' && caveK < 0.85)));
      if (deepLayer) {
        if (typeof blockGroup !== "undefined" && blockGroup && blockGroup.visible) { savedBlockVis = true; blockGroup.visible = false; }
        U.deepOccluded = 1;
      } else if (savedBlockVis !== null) {
        try { if (typeof blockGroup !== "undefined" && blockGroup) blockGroup.visible = savedBlockVis; } catch (_) {}
        savedBlockVis = null; U.deepOccluded = 0;
      }
      const hideSky = deepLayer || (P.y < -18 && hasSolidRoofAbove(P.x, P.z));
      if (hideSky) {
        if (!U.skyOccluded) {
          const cands = [], push = o => { if (o && o.isObject3D && o.visible && cands.indexOf(o) < 0) cands.push(o); };
          try { push(typeof skyDome !== "undefined" && skyDome); } catch (_) {}
          try { push(typeof stars !== "undefined" && stars); } catch (_) {}
          try { push(typeof sunDisc !== "undefined" && sunDisc); } catch (_) {}
          try { push(typeof moonDisc !== "undefined" && moonDisc); } catch (_) {}
          try { push(typeof moonHalo !== "undefined" && moonHalo); } catch (_) {}
          try { push(typeof scenery !== "undefined" && scenery); } catch (_) {}
          try { if (WIN.__sky1312 && WIN.__sky1312.plateMesh) push(WIN.__sky1312.plateMesh); } catch (_) {}
          try { if (WIN.__nsky && WIN.__nsky.dome) push(WIN.__nsky.dome); } catch (_) {}
          try { if (typeof clouds !== "undefined" && clouds) { if (Array.isArray(clouds)) clouds.forEach(push); else push(clouds); } } catch (_) {}
          try { if (WIN.__rain1500 && WIN.__rain1500.group) push(WIN.__rain1500.group); } catch (_) {}
          try { if (WIN.__leaf1462 && WIN.__leaf1462.group) push(WIN.__leaf1462.group); } catch (_) {}
          for (const o of cands) { o.visible = false; hiddenSurface.push(o); }
          U.skyOccluded = hiddenSurface.length || 1;
        }
      } else if (U.skyOccluded) {
        for (const o of hiddenSurface) { try { if (o) o.visible = true; } catch (_) {} }
        hiddenSurface.length = 0; U.skyOccluded = 0;
      }
    } catch (e) { ERR("occ", e); }
  }

  let lx = null, ly = null, lz = null;
  function tick() {
    try {
      if (WIN.__noTpCavePerf) { restoreSurfaceOcclusion(); U.on = 0; return; }
      wrapRebuild(); wrapSafeTeleport(); wrapMapTp();
      if (typeof started === "undefined" || !started || typeof P === "undefined") { lx = ly = lz = null; return; }
      if (lx !== null) {
        const dx = P.x - lx, dy = P.y - ly, dz = P.z - lz;
        if (Math.hypot(dx, dz) > 48 || Math.abs(dy) > 36) triggerTpBurst("jump");
      }
      lx = P.x; ly = P.y; lz = P.z;
      if (U.burstUntil > performance.now() && typeof rebuild === "function" && typeof dirtyCh !== "undefined" && dirtyCh.size) {
        rebuild(isPhone() ? 16 : 22);
      }
      updateDeepOcclusion();
    } catch (e) { ERR("tick", e); }
  }
  wrapRebuild(); wrapSafeTeleport(); wrapMapTp();
  setInterval(tick, 120);
})(typeof window !== "undefined" ? window : this);
