
/* ===================== GLX-TERRAIN-PATHS-FIX-338 (Earth Accuracy 3d): lock the spawn/world origin once per world load =====================
   Audit finding: glx-terrain-paths-335, glx-highland-landmarks-335, glx-village-props-336 and glx-highland-atmo-335 each have a
   spawnXZ() that falls back to [Math.floor(P.x), Math.floor(P.z)] when g9spawn is null. Their worldKey() includes that value, so every
   block the player walks changes the key: glx-terrain-paths-335 then sets dirtyAll = true (full re-mesh of every loaded chunk) on its
   700 ms tick, and the landmarks / village props scripts rebuild all of their merged meshes on their 950 ms ticks.
   Fix (strictly additive, no existing line edited): while a world is being played and g9spawn is null, g9spawn holds a private
   "origin anchor" [x, y, z] pinned once for that world session (the official spawn from __qr1398 / __v1308 when known, otherwise the
   player position when the world became active). The four scripts then read a stable origin and never follow the player.
   The anchor is invisible to the rest of the game: every function that saves, snapshots, restores or respawns (serialize, packSnap,
   c38GenCells, spawnPlayer, applySave) sees g9spawn as null exactly as before, and the anchor is removed as soon as the game sets a
   real g9spawn, leaves the world, or enters a dimension / city. A new world session (started false -> true, world id / seed / size
   change, world array replaced) re-pins a fresh anchor, so real reloads still get their one initial build.
   Off-switches: ?noTpFix338=1, window.__noTpFix338 = true, localStorage.glen_notpfix338 = '1'.
   QA: window.__tpFix338.stats(). No block textures, no castles, no world writes, no per-frame work, no scene.traverse. */
(function glxTerrainPathsFix338(WIN) {
  var U = WIN.__tpFix338 = {ver: 'tpf338-2', enabled: 1, off: 0, lockedOrigin: null, anchorSource: null, worldSessionId: 0,
    blockedDirtyAllCount: 0, allowedDirtyAllCount: 0, walkingStepTests: 0, anchorPinned: 0, anchorReleased: 0, anchorHidden: 0,
    sessions: 0, dirtyAllSeen: 0, dirtyAllWhileWalking: 0, guarded: [], err: null};
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 160); }
  function gv(n) { try { return (0, eval)('typeof ' + n + ' !== "undefined" ? ' + n + ' : undefined'); } catch (_) { return undefined; } }

  /* ---------------- off-switches ---------------- */
  function computeEnabled() {
    try { if (WIN.__noTpFix338) return false; } catch (_) {}
    try { if (String(WIN.location && WIN.location.search || '').indexOf('noTpFix338=1') >= 0) return false; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notpfix338') === '1') return false; } catch (_) {}
    return true;
  }

  /* ---------------- anchor ---------------- */
  var anchor = null, anchorOn = false;
  function isAnchor(s) { return !!(anchor && s === anchor); }
  function rawSpawn() { var s = gv('g9spawn'); return s; }
  function setSpawn(v) { try { g9spawn = v; } catch (e) { ERR('setSpawn', e); } }
  function officialXZ() {
    try { var Q = WIN.__qr1398; if (Q && typeof Q.officialXZ === 'function' && typeof W === 'number' && W >= 1600) { var o = Q.officialXZ(); if (o && isFinite(o[0]) && isFinite(o[1])) return [o[0] | 0, o[1] | 0, 'official']; } } catch (_) {}
    try { var V = WIN.__v1308; if (V && V.spawn && V.spawn.length >= 3 && isFinite(V.spawn[0])) return [V.spawn[0] | 0, V.spawn[2] | 0, 'v1308']; } catch (_) {}
    return null;
  }
  function makeAnchor() {
    var o = officialXZ(), x, z, y = 0;
    if (o) { x = o[0]; z = o[1]; U.anchorSource = o[2]; }
    else {
      var P = gv('P'); if (!P || !isFinite(P.x) || !isFinite(P.z)) return null;
      x = Math.floor(P.x); z = Math.floor(P.z); U.anchorSource = 'playerAtLoad';
    }
    var a = [x, y, z];
    try { Object.defineProperty(a, '__tpFix338Anchor', {value: 1}); } catch (_) {}
    return a;
  }
  function pin() {
    if (anchorOn) return;
    if (!anchor) { anchor = makeAnchor(); if (!anchor) return; }
    setSpawn(anchor); anchorOn = true; U.anchorPinned++;
    U.lockedOrigin = [anchor[0], anchor[2]];
  }
  function unpin(why) {
    if (anchorOn && isAnchor(rawSpawn())) setSpawn(null);
    if (anchorOn) U.anchorReleased++;
    anchorOn = false; U._unpinWhy = why;
  }
  function dropAnchor(why) { unpin(why); anchor = null; U.lockedOrigin = null; U.anchorSource = null; }

  /* hide the anchor while a guarded game function runs, then put it back */
  function hidden(fn, self, args) {
    var hid = false;
    try { if (anchorOn && isAnchor(rawSpawn())) { setSpawn(null); hid = true; U.anchorHidden++; } } catch (_) {}
    try { return fn.apply(self, args); }
    finally {
      try { if (hid && rawSpawn() == null && anchor && anchorOn && computeEnabled() && gv('started')) setSpawn(anchor); } catch (_) {}
    }
  }
  var guardPending = ['serialize', 'spawnPlayer', 'applySave'];
  function guardGlobals() {
    for (var i = guardPending.length - 1; i >= 0; i--) {
      var n = guardPending[i];
      try {
        var f = gv(n);
        if (typeof f !== 'function') continue;
        if (!f.__tpFix338Guard) {
          var w = (function (orig) { var g = function () { return hidden(orig, this, arguments); }; for (var k in orig) { try { g[k] = orig[k]; } catch (_) {} } g.__tpFix338Guard = 1; return g; })(f);
          if (n === 'serialize') serialize = w; else if (n === 'spawnPlayer') spawnPlayer = w; else applySave = w;
          try { if (WIN[n] === f) WIN[n] = w; } catch (_) {}
          U.guarded.push(n);
        }
        guardPending.splice(i, 1);
      } catch (e) { ERR('guard ' + n, e); }
    }
    try {
      var Q = WIN.__qr1398;
      if (Q && typeof Q.packSnap === 'function' && !Q.packSnap.__tpFix338Guard) { var p0 = Q.packSnap; var pw = function () { return hidden(p0, this, arguments); }; pw.__tpFix338Guard = 1; Q.packSnap = pw; U.guarded.push('packSnap'); }
    } catch (e) { ERR('guard packSnap', e); }
    try {
      var C = WIN.c38GenCells;
      if (typeof C === 'function' && !C.__tpFix338Guard) { var cw = function () { return hidden(C, this, arguments); }; for (var k2 in C) { try { cw[k2] = C[k2]; } catch (_) {} } cw.__tpFix338Guard = 1; WIN.c38GenCells = cw; U.guarded.push('c38GenCells'); }
    } catch (e) { ERR('guard c38', e); }
  }

  /* ---------------- session tracking + anchor upkeep (every 250 ms, tiny) ---------------- */
  var wasStarted = false, sessWorld = null, sessKey = '', lockPX = null, lockPZ = null, realSpawnSeen = false;
  function sessionKey() {
    var k = '';
    try { var c = gv('current'); k += (c && c.id != null) ? String(c.id) : ''; } catch (_) {}
    try { k += '|' + gv('gSeed') + '|' + gv('W') + 'x' + gv('D') + 'x' + gv('H'); } catch (_) {}
    return k;
  }
  function newSession() { U.worldSessionId++; U.sessions++; dropAnchor('session'); lockPX = lockPZ = null; }
  function inPlay() {
    if (!gv('started')) return false;
    try { var Dm = gv('DIM'); if (Dm && Dm.cur) return false; } catch (_) {}
    try { if (gv('cityGen')) return false; } catch (_) {}
    return true;
  }
  function walkCheck() {
    /* count block steps walked away from the locked origin (QA only) */
    if (!anchor || !anchorOn) return;
    var P = gv('P'); if (!P) return;
    var fx = Math.floor(P.x), fz = Math.floor(P.z);
    if (lockPX === null) { lockPX = fx; lockPZ = fz; return; }
    if (fx !== lockPX || fz !== lockPZ) { lockPX = fx; lockPZ = fz; if (fx !== anchor[0] || fz !== anchor[2]) { U.walkingStepTests++; U.blockedDirtyAllCount++; } }
  }
  function tick() {
    try {
      var en = computeEnabled(); U.enabled = en ? 1 : 0; U.off = en ? 0 : 1;
      guardGlobals(); wrapRebuild();
      var st = !!gv('started'), w = gv('world') || null, k = sessionKey();
      if (st && !wasStarted) { sessWorld = w; sessKey = k; newSession(); }
      else if (st) {
        if (w !== sessWorld) { sessWorld = w; sessKey = k; newSession(); }
        else if (k !== sessKey) { sessKey = k; newSession(); }
      }
      else if (!st && wasStarted) { dropAnchor('leave'); }
      wasStarted = st;
      var s = rawSpawn();
      if (anchorOn && !isAnchor(s)) { /* game replaced or cleared g9spawn itself: keep the session anchor for a later re-pin */ anchorOn = false; U.anchorReleased++; }
      if (!en || !inPlay()) { if (anchorOn) unpin('inactive'); return; }
      if (s == null) pin();
      walkCheck();
    } catch (e) { ERR('tick', e); }
  }

  /* ---------------- dirtyAll observation (read-only counters) ---------------- */
  var rbWrapped = null;
  function wrapRebuild() {
    try {
      if (typeof rebuild !== 'function' || rebuild === rbWrapped) return;
      var rb = rebuild;
      var w = function () {
        try {
          if (typeof dirtyAll !== 'undefined' && dirtyAll) {
            U.dirtyAllSeen++;
            if (computeEnabled()) U.allowedDirtyAllCount++;
            if (anchor) { var P = gv('P'); if (P && (Math.floor(P.x) !== anchor[0] || Math.floor(P.z) !== anchor[2])) U.dirtyAllWhileWalking++; }
          }
        } catch (_) {}
        return rb.apply(this, arguments);
      };
      for (var k in rb) { try { w[k] = rb[k]; } catch (_) {} }
      w.__tpFix338 = 1;
      rebuild = w; rbWrapped = w;
      try { if (WIN.rebuild === rb) WIN.rebuild = w; } catch (_) {}
    } catch (e) { ERR('wrapRb', e); }
  }

  U.stats = function () {
    var en = computeEnabled();
    return {enabled: en ? 1 : 0, off: en ? 0 : 1, lockedOrigin: U.lockedOrigin ? [U.lockedOrigin[0], U.lockedOrigin[1]] : null, anchorSource: U.anchorSource,
      anchorActive: anchorOn ? 1 : 0, worldSessionId: U.worldSessionId, blockedDirtyAllCount: U.blockedDirtyAllCount, allowedDirtyAllCount: U.allowedDirtyAllCount,
      walkingStepTests: U.walkingStepTests, anchorPinned: U.anchorPinned, anchorReleased: U.anchorReleased, anchorHidden: U.anchorHidden,
      dirtyAllSeen: U.dirtyAllSeen, dirtyAllWhileWalking: U.dirtyAllWhileWalking, guarded: U.guarded.slice(), err: U.err};
  };
  U._isAnchor = function (s) { return isAnchor(s); };

  tick();
  setInterval(tick, 250);
})(typeof window !== 'undefined' ? window : this);
