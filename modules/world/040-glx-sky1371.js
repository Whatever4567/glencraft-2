
/* GLX-SKY1371 (t1371, v1.2.130): the sunset sky stays behind the land.
   The painted sunset plate was drawn without a depth test, so at dusk it
   painted over walls and blocked the view. It is now written at the far
   plane and tested against the depth buffer, the usual way a sky is done
   in Three.js. window.__noSky1371 = 1 brings back the old plate. */
(function sky1371(WIN) {
  const U = WIN.__sky1371 = {on: 0, err: null, n: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const OLD = 'gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);';
  const FAR = 'vec4 p1371 = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p1371.xyww;';
  function apply(mesh) {
    if (WIN.__noSky1371) return restore(mesh);
    if (!mesh || !mesh.material) return;
    const mat = mesh.material, vs = mat.vertexShader || '';
    if (mat.userData && mat.userData.sky1371 && /xyww/.test(vs) && mat.depthTest === true) return;
    try {
      if (!mat.userData) mat.userData = {};
      if (!mat.userData._vs1371) mat.userData._vs1371 = vs;
      if (!/xyww/.test(vs) && vs.indexOf(OLD) >= 0) { mat.vertexShader = vs.replace(OLD, FAR); mat.needsUpdate = true; }
      mat.depthTest = true;
      mat.depthWrite = false;
      mat.userData.sky1371 = 1;
      U.on = 1; U.n++;
    } catch (e) { ERR('apply', e); }
  }
  function restore(mesh) {
    if (!mesh || !mesh.material) return;
    const mat = mesh.material;
    try {
      if (mat.userData && mat.userData._vs1371) { mat.vertexShader = mat.userData._vs1371; mat.needsUpdate = true; }
      mat.depthTest = false;
      mat.depthWrite = false;
      if (mat.userData) mat.userData.sky1371 = 0;
      U.on = 0;
    } catch (e) { ERR('rest', e); }
  }
  function tick() {
    try { const S = WIN.__sky1312; if (S && S.plateMesh) apply(S.plateMesh); } catch (e) { ERR('tick', e); }
  }
  U.apply = apply; U.tick = tick; U.restore = restore;
  try {
    if (typeof updateSky === 'function') {
      const us = updateSky;
      updateSky = function () { const r = us.apply(this, arguments); tick(); return r; };
    }
    setInterval(tick, 400);
    tick();
  } catch (e) { ERR('hook', e); }
})(typeof window !== 'undefined' ? window : this);
