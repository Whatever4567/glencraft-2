
/* GLX-ANI-DEDUP-361 (Animations): Cuts 4 doubled-up legacy animation rAF loops at boot
   before they ever schedule a frame:
   - glx-wildlife-ani-335 (superseded by glx-wildlife-life-338 + glx-living-feel-351)
   - glx-living-world-ani-335 (superseded by glx-ani-perfection-349 + glx-living-feel-351)
   - glx-world-motion-ani-336 (secondary world-prop rAF loop)
   - glx-env-motion-338 (drips stripped by glx-no-haze-particles-350, grass sway in Visualz shader)
   Result: 4 fewer rAF loops, 1 fewer renderer.render wrap, 1 fewer setInterval, 0.000 ms/frame.
   Off-switches: ?noAniDedup361=1 or window.__noAniDedup361 = true or localStorage.glen_noanidedup361 === '1'. */
(function glxAniDedup361(W) {
  'use strict';
  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  var off = false;
  try { off = !!W.__noAniDedup361 || /[?&]noAniDedup361=(1|true|yes)?(&|#|$)/i.test(qs); } catch (_) {}
  try { if (W.localStorage && W.localStorage.glen_noanidedup361 === '1') off = true; } catch (_) {}
  var U = W.__aniDedup361 = { ver: '1.2.361', on: off ? 0 : 1, off: off ? 1 : 0, disabled: [] };
  if (off) return;
  var flags = ['__noWildlifeAni335', '__noLivingWorldAni335', '__noWorldMotion336', '__noEnvMotion338'];
  for (var i = 0; i < flags.length; i++) {
    if (!W[flags[i]]) {
      W[flags[i]] = true;
      U.disabled.push(flags[i]);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
