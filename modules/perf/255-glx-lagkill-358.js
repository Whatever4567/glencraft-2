
/* GLX-LAGKILL-358 (Street View): world-prop clutter strip + static scene-graph freeze.
   1) Switches off the modern smooth street-detail props (glx-scottish-street-349: phone boxes, postboxes,
      street lanterns, fingerpost signposts, milestones) and the smooth village props (glx-village-props-336:
      carts, barrels, crates, benches, jetties, bridges, campfire props) through their own built-in off-switches,
      and hides the smooth fingerpost signposts of glx-highland-atmo-335 (its water, sky and clouds untouched).
   2) Occasional (not per-frame) pass, on a 2.5 s interval:
      freezes matrixAutoUpdate on verified static world roots (terrain block group, ancient landmarks,
      landmark terrain, terrain paths) and detaches the emptied prop roots left by the stripped spawners.
      Never touches 1P arms/viewmodel, boats, mobs/wildlife, Clansmen, UFO/drones, spawn saucer, TARDIS
      (incl. cockpit helm), Sonic Screwdriver, camera, sky, clouds, water, weather or projectiles.
   Zero new requestAnimationFrame loops; one 2.5 s interval only (no per-frame work).
   Off-switch: ?noLagKill358=1 or window.__noLagKill358 = 1 restores 100% original behaviour. */
(function glxLagKill358(W) {
  'use strict';
  var U = W.__lagKill358 = { ver: 'sv358-1', on: 0, off: 0, passes: 0, frozen: 0, detached: 0, signsHidden: 0,
    streetOff: 0, villageOff: 0, skippedAnim: 0, frozenNames: [], err: null };
  function isOff() {
    try {
      if (W.__noLagKill358) return true;
      if (/[?&]noLagKill358=1(?:&|$)/.test(String((W.location && W.location.search) || ''))) return true;
    } catch (_) {}
    return false;
  }
  if (isOff()) { U.off = 1; return; }
  U.on = 1;

  /* ---- 1) strip modern / smooth world-prop clutter via each spawner's own off-switch ---- */
  function stripProps() {
    try { W.__noStreetDetail349 = true; W.__noStreetDetail350 = true; U.streetOff = 1; } catch (_) {}
    try { W.__noVillageProps336 = true; U.villageOff = 1; } catch (_) {}
  }
  stripProps();

  /* ---- animated / protected objects: never frozen, never detached ---- */
  var ANIM_RE = /boat|mob|clan|wildlife|sheep|deer|cow|wolf|bird|animal|highlander|ufo|drone|saucer|sonic|helm|tardis|hand|(^|[_ -])arms?([_ -]|$|\d)|vm333|viewmodel|held|player|camera|sky|cloud|water|rain|weather|mote|aurora|star|bolt|projectile|arrow|particle|flame|flicker|singer|drop|item/i;
  var animRefs = [];
  function collectAnimRefs() {
    animRefs.length = 0;
    function push(o) { if (o && o.isObject3D) animRefs.push(o); }
    try { var v = W.__fpVm333; if (v) { push(v.scene); push(v.root); push(v.group); push(v.rig); } } catch (_) {}
    try { if (typeof boats !== 'undefined' && boats) for (var i = 0; i < boats.length; i++) push(boats[i] && boats[i].g); } catch (_) {}
    try { if (typeof mobs !== 'undefined' && mobs) for (var j = 0; j < mobs.length; j++) { var m = mobs[j]; if (m) { push(m.g); push(m.mesh); push(m.group); push(m.model); } } } catch (_) {}
    try { if (typeof camera !== 'undefined') push(camera); } catch (_) {}
    try { if (typeof hand !== 'undefined') push(hand); } catch (_) {}
    try { if (typeof worldModel !== 'undefined') push(worldModel); } catch (_) {}
    try { var s = W.__sonic338; if (s) { push(s.root); push(s.group); push(s.model); push(s.holder); } } catch (_) {}
    try { var n = W.__nightUfo; if (n) { push(n.root); push(n.group); push(n.ufo); } } catch (_) {}
    try { var ss = W.__spawnSaucer357; if (ss) push(ss.group); } catch (_) {}
  }
  function isAnimNode(o) {
    if (!o) return false;
    if (o.isBone || o.isSkinnedMesh) return true;
    if (o.name && ANIM_RE.test(o.name)) return true;
    if (o.userData && (o.userData.__en336 || o.userData.mob || o.userData.boat)) return true;
    for (var i = 0; i < animRefs.length; i++) if (animRefs[i] === o) return true;
    return false;
  }
  function treeHasAnim(root) {
    var found = false;
    root.traverse(function (o) { if (!found && isAnimNode(o)) found = true; });
    return found;
  }

  var STATIC_ROOTS = {
    skulpterHighlandLandmarks335: 1,
    glxLandmarksTerrain350: 1,
    glxTerrainPaths335: 1
  };
  var STRIPPED_ROOTS = { streetViewScottishLandmark350: 1, skulpterVillageProps336: 1 };

  function freezeTree(root) {
    if (!root) return;
    if (treeHasAnim(root)) { U.skippedAnim++; return; }
    var n = 0;
    root.updateMatrixWorld(true);
    root.traverse(function (o) {
      if (o.matrixAutoUpdate) { o.updateMatrix(); o.matrixAutoUpdate = false; n++; }
    });
    if (n) { U.frozen += n; if (U.frozenNames.indexOf(root.name) < 0) U.frozenNames.push(root.name || root.type); }
  }

  function hideSigns(root) {
    root.traverse(function (o) {
      if (o.name === 'ha335Signposts' && !o.userData.__lk358Hidden) {
        o.userData.__lk358Hidden = 1;
        try {
          Object.defineProperty(o, 'visible', { configurable: true, get: function () { return false; }, set: function () {} });
        } catch (_) { o.visible = false; }
        U.signsHidden++;
      }
    });
  }

  function pass() {
    U.passes++;
    stripProps();
    if (typeof scene === 'undefined' || !scene || typeof started === 'undefined' || !started) return;
    collectAnimRefs();
    try {
      if (typeof blockGroup !== 'undefined' && blockGroup && !isAnimNode(blockGroup)) {
        var bg = blockGroup.children;
        for (var b = 0; b < bg.length; b++) {
          var ch = bg[b];
          if (ch && ch.matrixAutoUpdate) freezeTree(ch);
        }
        if (blockGroup.matrixAutoUpdate) { blockGroup.updateMatrix(); blockGroup.matrixAutoUpdate = false; U.frozen++; }
      }
    } catch (e) { U.err = String(e).slice(0, 120); }
    try {
      var kids = scene.children.slice();
      for (var i = 0; i < kids.length; i++) {
        var o = kids[i];
        if (!o) continue;
        var nm = o.name || '';
        if (STRIPPED_ROOTS[nm]) {
          /* detach only once the spawner has cleared its meshes (empty root) */
          if (o.children.length === 0) { scene.remove(o); U.detached++; }
          else o.visible = false;
          continue;
        }
        if (nm === 'glxHighlandAtmo335') { hideSigns(o); continue; }
        if (STATIC_ROOTS[nm]) freezeTree(o);
      }
    } catch (e) { U.err = String(e).slice(0, 120); }
  }
  U.pass = pass;

  /* occasional pass: one lightweight sweep every 2.5 s (never per frame). No new requestAnimationFrame loop. */
  setInterval(function () { if (!isOff()) { try { pass(); } catch (e) { U.err = String(e).slice(0, 120); } } }, 2500);
})(typeof window !== 'undefined' ? window : this);
