
/* v1.2.282 GLX-LOADFULL: the world-loading screen only lifts once every chunk inside the view distance
   around the player is generated and meshed, shaders are compiled and a frame is drawn behind it.
   Covers every path that hides the loading screen (normal load, Quick Resume warm/cold, v1312 gate).
   Safety timeout: 60 s without progress. Progress = chunks ready / chunks needed. Glencraft only. */
(function loadFull282(WIN) {
  var U = WIN.__loadFull = {holds: 0, released: 0, why: '', need: 0, got: 0, compiled: 0, t0: 0, active: 0, shown: 0};
  var MAX_MS = 60000, warmBase = -1, compiling = 0;
  function $(id) { return document.getElementById(id); }
  function gtaMode() { try { return !!WIN.__lobbyGta; } catch (_) { return false; } }
  function loadingShown() {
    var l = $('scr-loading'), m = $('menu');
    return !!(l && l.classList.contains('on') && !(m && m.classList.contains('hidden')));
  }
  function inWorldLoad() {
    // a world load has begun: enterWorld / QR set the loading screen after boot
    try { if (typeof current !== 'undefined' && current && U.sawLoading) return true; } catch (_) {}
    return false;
  }
  function colsDone(cx, cz) {
    try { var Q = WIN.__qr1398; if (Q && typeof Q.chunkColsComplete === 'function') return !!Q.chunkColsComplete(cx, cz); } catch (_) {}
    return true;
  }
  function stats() {
    var out = {need: 0, got: 0};
    try {
      if (typeof chunkObjs === 'undefined' || !chunkObjs || typeof P === 'undefined' || !P) return out;
      if (typeof world === 'undefined' || !world) return out;
      var ch = (typeof CH === 'number' && CH) || 26;
      var R = 3; try { if (typeof streamRadius === 'function') R = streamRadius(); } catch (_) {} if (!WIN.__noLoadFix330) R = Math.min(R, 1);
      var ncx = Math.ceil(W / ch), ncz = Math.ceil(D / ch);
      var pcx = P.x / ch - 0.5, pcz = P.z / ch - 0.5;
      var x0 = Math.max(0, Math.floor(pcx - R)), x1 = Math.min(ncx - 1, Math.ceil(pcx + R));
      var z0 = Math.max(0, Math.floor(pcz - R)), z1 = Math.min(ncz - 1, Math.ceil(pcz + R));
      for (var cx = x0; cx <= x1; cx++) for (var cz = z0; cz <= z1; cz++) {
        if (Math.max(Math.abs(cx - pcx), Math.abs(cz - pcz)) > R) continue;
        out.need++;
        var id = cx * 64 + cz;
        if (chunkObjs.has(id) && !(typeof dirtyCh !== 'undefined' && dirtyCh && dirtyCh.has(id)) && colsDone(cx, cz)) out.got++;
      }
      if (typeof dirtyAll !== 'undefined' && dirtyAll) out.got = 0;
      /* v1.2.385: disc spawn sits outside the stored chunk grid, so the stored-chunk count is 0.
         Treat the far-earth meshes around the player as the land ring, otherwise the cover stays at 100%. */
      if (!out.need && typeof P !== 'undefined' && P) {
        var chO = (typeof CH === 'number' && CH) || 26;
        var ncxO = Math.ceil(W / chO), nczO = Math.ceil(D / chO);
        var pcxO = P.x / chO - 0.5, pczO = P.z / chO - 0.5;
        var outsideStored = pcxO < -0.5 || pczO < -0.5 || pcxO > ncxO - 0.5 || pczO > nczO - 0.5;
        if (outsideStored) {
          var farRoot = null;
          try { farRoot = (typeof scene !== 'undefined' && scene && scene.getObjectByName) ? scene.getObjectByName('earth324') : null; } catch (_) {}
          var farN = farRoot && farRoot.children ? farRoot.children.length : 0;
          if (farN > 0) U.farSeen385 = 1;
          var liveN = 0;
          try { liveN = (WIN.__glenLoad && WIN.__glenLoad.liveFrames) || 0; } catch (_) {}
          var waited = U.t0 ? (performance.now() - U.t0) : 0;
          var genDone = false;
          try { genDone = !!(WIN.__glenLoad && WIN.__glenLoad.genDone); } catch (_) {}
          out.need = 1;
          out.got = (farN > 0 || U.farSeen385 || (genDone && liveN >= 8 && waited > 6000)) ? 1 : 0;
        }
      }
    } catch (_) {}
    try { out.px = Math.round(P.x); out.pz = Math.round(P.z); } catch (_) {}
    return out;
  }
  // Safety: give up when 60 s pass with no progress (chunks getting built), or 180 s after the world load began.
  function timedOut() {
    var now = performance.now(), GLt = WIN.__glenLoad;
    // v1.2.290: terrain generation (held) is itself progress and must not eat the 60 s safety timer (on a slow phone it
    // alone took longer than that, so the cover lifted before the land was built and you froze while it built in front of you)
    if (GLt && GLt.held) { U.lastProg = now; U.heldEnd = now; }
    if (U.got !== U.lastGot || U.need !== U.lastNeed) { U.lastGot = U.got; U.lastNeed = U.need; U.lastProg = now; }
    if (!U.lastProg) U.lastProg = now;
    if (now - U.lastProg > MAX_MS) { U.why = 'timeout'; return true; }

    var t0h = U.heldEnd || U.clickT;
    if (t0h && now - t0h > 3 * MAX_MS) { U.why = 'timeout-hard'; return true; }
    return false;
  }
  /* v1.2.290: the cover only lifts after 2 real game frames were drawn behind it (counted by the render wrapper in
     GLX-LOAD1285 while the cover is up over the started world), so shaders and buffers are warm. */
  function warmGpu() {
    if (!compiling) {
      compiling = 1;
      try { if (typeof renderer !== 'undefined' && renderer && renderer.compile) renderer.compile(scene, camera); U.compiled = 1; } catch (_) {}
    }
    var GLw = WIN.__glenLoad, n = GLw ? (GLw.liveFrames || 0) : 0;
    if (warmBase < 0) warmBase = n;
    U.frames = n - warmBase;
    return U.frames >= 2;
  }
  // Background post-generation (Scotland surface pass, spawn retarget) re-dirties every chunk after the
  // player is in. Wait for it: generation done, post chain finished, and the surface pass applied.
  // The background Scotland passes (surface, trees, spawn retarget) re-dirty every chunk a few times after
  // the player is in. Wait for generation + the first pass, then for a quiet spell with no wipe.
  function settled() {
    try {
      var GL = WIN.__glenLoad;
      if (GL && ((GL._g9 && !GL.genDone) || GL.held || GL._softHold || GL._inPosts1415 || GL._deferPosts)) { U.sw = 'gl'; return false; }   /* v1.2.290: a saved world never runs the generator, so genDone alone must not block (it held every saved-world load until the 60 s timeout) */
      var A = WIN.__c341, big = false;
      try { big = W >= 600; } catch (_) {}
      if (big && A && !A.done && !(WIN.__discMap364 && !WIN.__discMap364.off) && GL && GL.genDone) { U.sawPass = 1; U.sw = 'c341'; return false; }   /* v1.2.290: only when this load really generated (a saved world never runs that pass) */
      var quiet = U.sawPass ? (WIN.__noLoadFix330 ? 9000 : 1200) : 0;
      if (performance.now() - (U.lastWipe || 0) < quiet) { U.sw = 'quiet'; return false; }
    } catch (_) {}
    U.sw = 'ok';
    return true;
  }
  function ready() {
    var st = stats(); U.need = st.need; U.got = st.got;
    try { if (((U.prevGot || 0) - st.got >= 8 || (typeof dirtyAll !== 'undefined' && dirtyAll)) && (U.wipes = (U.wipes || 0) + 1) <= 2) U.lastWipe = performance.now(); } catch (_) {}   /* v1.2.303: only the first 2 wipes count */
    /* v1.2.303: hard ceiling. A ready count that bounces (25 -> 18 -> 25) kept resetting lastProg and the 9 s quiet wait, so the cover sat at 99%
       for ever on slow phones. The clock starts when the land ring is first complete AFTER terrain generation (not while it is held); 25 s later it
       lifts if at least 70% of the ring is built (the quiet/warm waits are skipped, never the ring itself). */
    try { var GLr = WIN.__glenLoad; if (st.need && st.got >= st.need && !U.ringT && GLr && !GLr.held && !GLr._g9 && (GLr.genDone || (U.clickT && performance.now() - U.clickT > 20000))) U.ringT = performance.now(); } catch (_) {}
    if (U.ringT && st.need && st.got >= 0.7 * st.need && performance.now() - U.ringT > (WIN.__noLoadFix330 ? 25000 : 8000)) { U.why = 'ring-ceiling'; return true; }
    U.prevGot = st.got;
    if (timedOut()) { U.why = 'timeout'; return true; }
    if (!st.need || st.got < st.need) { warmBase = -1; U.stableSince = 0; return false; }
    // player must be placed at the final spawn (it can jump from 9,9 to ~433) and the ring must stay complete for 1 s
    var key = st.px + ',' + st.pz;
    if (U.posKey !== key) { U.posKey = key; U.stableSince = performance.now(); warmBase = -1; return false; }
    if (!U.stableSince) { U.stableSince = performance.now(); return false; }
    if (performance.now() - U.stableSince < (WIN.__noLoadFix330 ? 1000 : 250)) return false;
    if (!settled()) return false;
    // v1.2.290: the land is built; step into the world behind the cover (screen 'none', started) so the 2 warm frames are real game frames
    try {
      if (typeof started !== 'undefined' && !started) {
        if (!U.entering) { U.entering = 1; try { showScreen('none'); } catch (_) {} try { started = true; } catch (_) {} }
        return false;
      }
    } catch (_) {}
    return warmGpu();
  }
  function showLoading() {
    if (U.locked) { U.blocked = (U.blocked || 0) + 1; return; }
    try {
      var m = $('menu'); if (m) m.classList.remove('hidden');
      document.querySelectorAll('#menu .scr').forEach(function (s) { s.classList.toggle('on', s.id === 'scr-loading'); });
      document.body.classList.add('inmenu');
    } catch (_) {}
  }
  var hooked = 0;
  function hookMeter() {
    if (hooked) return;
    var GL = WIN.__glenLoad;
    if (!GL) return;
    hooked = 1;
    // v1.2.282: the loading meter follows real work (chunks ready / needed), not the time curve.
    ['applyDisplay', 'paint', 'resyncFillAnim', 'startFillAnim'].forEach(function (k) {
      var f = GL[k];
      if (typeof f !== 'function') return;
      GL[k] = function () {
        if (U.active && !U.done && U.need) return;
        return f.apply(this, arguments);
      };
    });
  }
  function paintProgress() {
    try {
      hookMeter();
      var pct = $('loadPct'), tip = $('loadTip'), bar = $('loadW');
      if (!U.need) return;
      var p = Math.min(99, Math.floor(100 * U.got / U.need));
      if (pct) { pct.textContent = p + '%'; }
      if (tip) tip.textContent = U.got < U.need ? 'Building the land around you… ' + U.got + '/' + U.need : 'Drawing the view…';
      var fill = bar && bar.querySelector('.load-fill');
      if (fill) {
        try { fill.getAnimations().forEach(function (a) { a.cancel(); }); } catch (_) {}
        fill.style.transformOrigin = 'left center';
        fill.style.transform = 'scaleX(' + (p / 100).toFixed(4) + ')';
      }
    } catch (_) {}
  }
  function hideLoading() {
    try {
      var m = $('menu'); if (m) m.classList.add('hidden');
      document.body.classList.remove('inmenu');
      try { started = true; } catch (_) {}
      U.locked = 1; U.liftT = performance.now();
      try { var GLh = WIN.__glenLoad; if (GLh && GLh.uiScreen === 'loading') GLh.uiScreen = 'none'; } catch (_) {}
      setMute(false);
      try { var l0 = $('scr-loading'); if (l0 && l0.classList.contains('on')) l0.classList.remove('on'); } catch (_) {}
    } catch (_) {}
  }
  var holding = 0, muted = 0;
  /* v1.2.290: gameplay audio (everything routed through the SFX master gain: sfx, ambience, weather, mobs) is muted
     while the cover is up and the user's own level (SET.sfx) is put back the moment it lifts. Music is left alone. */
  function setMute(on) {
    try {
      if (typeof master === 'undefined' || !master || !master.gain) return;
      if (on) { if (master.gain.value !== 0) master.gain.value = 0; if (!muted) { muted = 1; U.mutes = (U.mutes || 0) + 1; } }
      else if (muted) { muted = 0; master.gain.value = (typeof SET !== 'undefined' && typeof SET.sfx === 'number') ? SET.sfx : 0.8; U.unmutes = (U.unmutes || 0) + 1; }
      U.muted = muted;
    } catch (_) {}
  }
  var _muteIv = setInterval(function () {
    try { if (U.done || U.locked) { setMute(false); clearInterval(_muteIv); _muteIv = 0; return; } setMute(!gtaMode() && loadingShown() && (!U.t0 || performance.now() - U.t0 < 6 * MAX_MS)); } catch (_) {}
  }, 100);
  function tick() {
    try {
      if (gtaMode()) return;
      // GLX-LOADONCE: once the cover has lifted for this world load it never comes back.
      if (U.done || U.locked) { setMute(false); return; }
      if (!U.clickT) { try { if (typeof current !== 'undefined' && current) U.clickT = performance.now(); } catch (_) {} }
      var shown = loadingShown();
      if (shown && !U.sawLoading) {
        var hasWorld = false;
        try { hasWorld = typeof world !== 'undefined' && !!world && typeof current !== 'undefined' && !!current; } catch (_) {}
        if (hasWorld || (typeof screen !== 'undefined' && screen === 'loading')) { U.sawLoading = 1; U.t0 = performance.now(); U.active = 1; }
      }
      if (!U.active) return;
      if (!ready()) {
        // chunks around the player are not built, compiled and drawn yet: keep (or put back) the cover; the world keeps building behind it
        holding = 1; U.readyT = 0;
        if (!shown) { U.holds++; showLoading(); }
        paintProgress();
        try { if (typeof rebuild === 'function' && ((typeof dirtyAll !== 'undefined' && dirtyAll) || (typeof dirtyCh !== 'undefined' && dirtyCh.size))) rebuild(24); } catch (_) {}
      } else {
        holding = 0; U.readyWhileShown = shown ? 1 : (U.readyWhileShown || 0);
        if (!U.readyT) U.readyT = performance.now();
        var scrNone = false; try { scrNone = typeof screen !== 'undefined' && screen === 'none' && typeof started !== 'undefined' && started; } catch (_) {}
        if (shown && scrNone) { hideLoading(); }
        else if (shown && (U.farSeen385 || performance.now() - U.readyT > 1200)) { try { showScreen('none'); started = true; } catch (_) {} hideLoading(); }
        if (!loadingShown()) { U.done = 1; U.doneT = performance.now(); U.released++; U.doneAt = performance.now() - U.t0; setMute(false); }
      }
    } catch (e) {
      U.err = String(e && e.message || e); U.errs = (U.errs || 0) + 1;
      // an error while the gate runs never leaves the cover stuck: lift it.
      try { if (U.active && !U.locked && U.errs >= 3) { hideLoading(); U.done = 1; U.doneT = performance.now(); U.why = 'error'; } } catch (_) {}
    }
  }
  // the loader's own showScreen('none') lifts the cover before the land is ready: put it straight back, in the same call (no flash)
  try {
    if (typeof showScreen === 'function' && !showScreen.__loadLive) {
      var ssP = showScreen;
      showScreen = function (name) {
        var r = ssP.apply(this, arguments);
        try { if (name === 'none' && !gtaMode() && U.active && !U.done && !U.locked && !ready()) { U.holds++; showLoading(); paintProgress(); } } catch (_) {}
        return r;
      };
      showScreen.__loadLive = 1;
      try { WIN.showScreen = showScreen; } catch (_) {}
    }
  } catch (_) {}
  try {
    var ew0 = typeof enterWorld === 'function' ? enterWorld : null;
    if (ew0 && !ew0.__loadOnce) {
      var ewN = function () {
        try { U.locked = 0; U.done = 0; U.active = 0; U.sawLoading = 0; U.errs = 0; U.clickT = 0; U.holds = 0; holding = 0; U.entering = 0; U.ringT = 0; U.wipes = 0; U.lastWipe = 0; warmBase = -1; U.frames = 0; U.readyT = 0; } catch (_) {}
        return ew0.apply(this, arguments);
      };
      ewN.__loadOnce = 1;
      enterWorld = ewN; try { WIN.enterWorld = ewN; } catch (_) {}
    }
  } catch (_) {}
  var _loadMO = null;
  var _loadIv = setInterval(function () { tick(); if (U.done || U.locked) { clearInterval(_loadIv); _loadIv = 0; if (_loadMO) { try { _loadMO.disconnect(); } catch (_) {} _loadMO = null; } } }, 100);
  try { _loadMO = new MutationObserver(tick); _loadMO.observe(document.documentElement, {attributes: true, subtree: true, attributeFilter: ['class'] }); } catch (_) {}
})(window);
