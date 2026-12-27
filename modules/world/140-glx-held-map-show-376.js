
/* v1.2.376: the held Firmament map sheet sits on the first-person hand rig.
   Later view-model code leaves that rig hidden while the map is selected, so the sheet never draws.
   Keep the hand rig visible only while the map is held in first person. */
(function(){
  function mapHeld(){
    try {
      var id = (typeof IT !== 'undefined' && IT.MAP) || 410;
      return typeof selId !== 'undefined' && (selId === id || selId === 410);
    } catch (_) { return false; }
  }
  function showHeldMap(){
    try {
      if (window.__glxHeldMap383 && window.__glxHeldMap383.active) return;
      if (!mapHeld()) return;
      if (typeof started !== 'undefined' && !started) return;
      if (typeof camMode !== 'undefined' && camMode !== 0) return;
      if (window.__map1357 && window.__map1357.open) return;
      if (typeof hand !== 'undefined' && hand) hand.visible = true;
      var rig = window.__fpa && typeof __fpa.rig === 'function' ? __fpa.rig() : null;
      if (rig) rig.visible = true;
      var C = window.__c112;
      var sheet = C && C._sheet1274;
      if (sheet) {
        sheet.visible = true;
        var n = sheet.parent, guard = 0;
        while (n && guard++ < 6) {
          if (n === rig || n === hand) n.visible = true;
          n = n.parent;
        }
      }
    } catch (_) {}
  }
  function hook(){
    try {
      if (typeof renderer === 'undefined' || !renderer || !renderer.render || renderer.render.__heldMap376) return;
      var rd = renderer.render;
      var wrapped = function(sc, cam){
        showHeldMap();
        return rd.apply(this, arguments);
      };
      wrapped.__heldMap376 = 1;
      renderer.render = wrapped;
    } catch (_) {}
  }
  hook();
  setTimeout(hook, 1500);
  setTimeout(hook, 4000);
})();
