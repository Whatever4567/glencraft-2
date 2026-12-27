
/* ===================== GLX-G1340 (t1340, v1.2.120): Graphics edition - the default look gets clear-day lighting.
   Research basis: Minecraft-style directional face shading (strong key sun, weaker sky fill), aerial perspective
   (distance fades to the horizon sky colour, which is blue on a clear day, not grey), and a mild saturation lift after
   ACES filmic tone mapping (ACES desaturates bright greens). All per-frame, no extra render passes, so it costs nothing
   measurable on the phone or TV. Fancy / Realistic / Photo-real get it; Fast and Performance mode keep the old look.
   Turn off with ?nog1340 (or window.__noG1340L) for comparison. Night, rain, caves and other dimensions are untouched
   (the effect fades with daylight, storm darkness and cave depth). ===================== */
(function g1340(WIN) {
  const U = WIN.__g1340 = {on: 0, err: null, sat: 0, frames: 0};
  try {
    if (WIN.__noG1340L || /[?&]nog1340\b/.test(location.search)) return;
    if (typeof GFX === 'undefined' || GFX === 'fast' || (typeof PERF !== 'undefined' && PERF)) return;
    U.on = 1;
    /* saturation lift after ACES (patched into the chunk before any program is compiled) */
    try { const k = 'tonemapping_pars_fragment', c = THREE.ShaderChunk[k], a = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
      const i = c.indexOf('vec3 ACESFilmicToneMapping( vec3 color ) {');
      if (i >= 0) { THREE.ShaderChunk[k] = c.replace('vec3 ACESFilmicToneMapping( vec3 color ) {', 'vec3 ACESFilmicToneMapping0( vec3 color ) {')
          .replace(a, a + '\nvec3 ACESFilmicToneMapping( vec3 color ) { vec3 c = ACESFilmicToneMapping0( color ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); float k = 1.0 + 0.16 * ( 1.0 - smoothstep( 0.55, 0.9, l ) ); return clamp( mix( vec3( l ), c, k ), 0.0, 1.0 ); }');
        U.sat = THREE.ShaderChunk[k].indexOf('ACESFilmicToneMapping0') > 0 ? 1 : 0; } } catch (e) { U.err = 'sat ' + e; }
    const SKYB = new THREE.Color(0x9fc2e8), HZN = new THREE.Color(0xc2d9ef), TOP = new THREE.Color(0x3d76cf), FILL = new THREE.Color(0xa9c9ff), BOUNCE = new THREE.Color(0x5b5236), SUNW = new THREE.Color(0xfffaf3);
    const us = updateSky; updateSky = function (dt) { const r = us.apply(this, arguments);
      try {
        if (typeof DIM !== 'undefined' && DIM && DIM.cur) return r;
        const day = Math.max(0, Math.min(1, (typeof daylight === 'number' ? daylight : 1))), wd = (typeof weather !== 'undefined' && weather) ? (weather.dark || 0) : 0;
        const cave = Math.max(typeof caveK === 'number' ? caveK : 0, (WIN.__c131 && __c131.uk) || 0, (typeof caveL === 'number' ? caveL : 0));
        const k = day * day * Math.max(0, 1 - wd * 1.4) * Math.max(0, 1 - cave * 1.5); U.k = +k.toFixed(3);
        if (k <= 0.01) return r; U.frames++;
        /* key/fill balance: stronger warm sun, cooler weaker sky fill, warm ground bounce */
        sunL.intensity *= 1 + 0.7 * k; sunL.color.lerp(SUNW, 0.8 * k);
        hemi.intensity *= 1 - 0.2 * k; hemi.color.lerp(FILL, 0.45 * k); if (hemi.groundColor) hemi.groundColor.lerp(BOUNCE, 0.5 * k);
        /* aerial perspective: distance fades into a clear blue horizon instead of grey-white */
        if (scene.fog) { scene.fog.color.lerp(SKYB, 0.62 * k); if (scene.background && scene.background.isColor) scene.background.copy(scene.fog.color); }
        if (typeof skyUniforms !== 'undefined') { skyUniforms.hor.value.lerp(HZN, 0.6 * k); skyUniforms.top.value.lerp(TOP, 0.55 * k); }
      } catch (e) { if (!U.err) U.err = String(e).slice(0, 200); }
      return r; };
  } catch (e) { U.err = String(e).slice(0, 200); }
})(typeof window !== 'undefined' ? window : this);
