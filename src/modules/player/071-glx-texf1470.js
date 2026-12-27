
/* ===================== GLX-TEXF1470 (v1.2.171, Visualz): texture filtering for the low tiers and crisper distance.
   (1) Phones and TVs: anisotropic filtering capped at 4x on block textures and the shared texture array (it was 8x on the
       Phone/Standard quality tiers), which saves texture bandwidth on low-end GPUs with no visible loss at phone size.
   (2) Other devices: a small negative mip bias (-0.35) on the shared block texture array so distant ground keeps its grain
       instead of going to mush. Not applied on phones/TVs (it would cost bandwidth there).
   The polished maps are also pre-sharpened offline (tools/tex-polish-source), which costs nothing at runtime.
   Off: window.__noTexFilter1470 = 1 before load (or localStorage glen_texfilter = 'off', or ?notexfilter). ===================== */
(function texFilter1470(WIN) {
  const U = WIN.__texFilter = {on: 0, err: null, capped: 0, taAniso: 0, bias: 0, low: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 200); };
  let off = false;
  try { off = !!(WIN.__noTexFilter1470 || (WIN.localStorage && WIN.localStorage.getItem('glen_texfilter') === 'off') || /[?&]notexfilter\b/.test(WIN.location.search || '')); } catch (_) {}
  if (off) { U.off = 1; return; }
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua));
  U.low = LOW ? 1 : 0;
  const ACAP = 4, BIAS = -0.35, DONE = new WeakSet();
  function capTex() {
    if (!LOW || typeof texCache === 'undefined') return;
    for (const k in texCache) {
      const t = texCache[k];
      if (!t || !(t.anisotropy > ACAP)) continue;
      t.anisotropy = ACAP;
      /* re-upload at most once per texture (other packs that raise it again also re-upload, so this cannot loop) */
      if (t.image && !DONE.has(t)) { DONE.add(t); t.needsUpdate = true; U.capped++; }
    }
  }
  function taAniso() {
    try {
      if (!LOW || !WIN.__TA || !__TA.mat || typeof renderer === 'undefined') return;
      const tex = __TA.mat.uniforms && __TA.mat.uniforms.uArr && __TA.mat.uniforms.uArr.value; if (!tex) return;
      const gt = renderer.properties.get(tex).__webglTexture; if (!gt || gt === U._gt) return;
      const gl = renderer.getContext();
      const ext = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
      if (!ext) { U._gt = gt; return; }
      const T2A = 35866;
      renderer.state.bindTexture(T2A, gt);
      gl.texParameterf(T2A, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(ACAP, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      renderer.state.bindTexture(T2A, null);
      U._gt = gt; U.taAniso = ACAP;
    } catch (e) { ERR('taAniso', e); }
  }
  function bias() {
    try {
      if (LOW || U.bias || !WIN.__TA || !__TA.mat) return;
      const m = __TA.mat; const fs = m.fragmentShader || '';
      if (fs.indexOf('texture(uArr, vUvL)') < 0) return;
      m.uniforms.uTexBias1470 = {value: BIAS};
      m.fragmentShader = fs.replace('uniform sampler2DArray uArr;', 'uniform sampler2DArray uArr;\nuniform float uTexBias1470;')
        .replace('texture(uArr, vUvL)', 'texture(uArr, vUvL, uTexBias1470)');
      m.needsUpdate = true; U.bias = BIAS;
    } catch (e) { ERR('bias', e); }
  }
  function tick() { try { capTex(); taAniso(); bias(); U.on = 1; } catch (e) { ERR('tick', e); } }
  /* the texture array re-allocates (new GL texture) when it grows, and other packs raise anisotropy on timers: re-check
     every 2 s for the first two minutes, then every 15 s (a loop over ~200 texture entries, no GPU work unless changed). */
  let n = 0;
  const iv = setInterval(function () { tick(); if (++n > 60) { clearInterval(iv); setInterval(tick, 15000); } }, 2000);
  U.tick = tick;
})(typeof window !== 'undefined' ? window : this);
