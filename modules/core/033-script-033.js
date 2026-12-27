
/* ===================== GLX-G1356 (t1356, v1.2.122): true-white snow and heather-purple moors.
   Measured on seed 7 (2x, Fancy, clear noon): the packed-snow texture is a cool white (mean 227,234,243) but rendered cream
   (252,227,186), and the heather moor rendered salmon pink (222,179,167). Cause: the C215 "warm golden sun" grade multiplies
   every sunlit pixel by (1.1, 1.0, 0.84) after ACES, then lifts saturation x1.16 - fine on grass and stone, but it turns
   anything near white into cream, and it pushes the bright magenta heather flowers towards pink.
   Fix (standard colour-grading practice: warm the midtones, protect the highlights so whites stay white): the warm tint
   and the saturation lift fade out as the pixel's luminance rises from 0.60 to 0.88, so snow, cloud-white wool and quartz
   keep their own colour while grass, wood and stone get exactly the old grade.
   Heather: the moor block's texture is re-toned once (45% desaturated, purple-brown tint; the texture array
   picks up the new image), matching the dusky mauve of the painted map (mean 90,68,84 on the map's own dark palette).
   Off switches: window.__noG1356C (snow grade) and window.__noG1356H (heather colour). ===================== */
(function g1356c(WIN) {
  const U = WIN.__g1356c = {grade: 0, heather: 0, err: null};
  try {
    if (!WIN.__noG1356C) {
      const m = WIN.__TA && __TA.mat, A = '  c5 *= mix(vec3(1.0), vec3(1.1, 1.0, 0.84), clamp(vSun5, 0.0, 1.0) * u5Day * (1.0 - u5Over));\n  float l5 = dot(c5, vec3(0.299, 0.587, 0.114)); c5 = mix(vec3(l5), c5, 1.16 - 0.4 * u5Over);';
      if (m && m.fragmentShader.includes(A)) {
        m.fragmentShader = m.fragmentShader.replace(A, '  float h56 = smoothstep(0.6, 0.88, dot(c5, vec3(0.299, 0.587, 0.114)));\n' +
          '  c5 *= mix(vec3(1.0), mix(vec3(1.1, 1.0, 0.84), vec3(1.02, 1.0, 0.97), h56), clamp(vSun5, 0.0, 1.0) * u5Day * (1.0 - u5Over));\n' +
          '  float l5 = dot(c5, vec3(0.299, 0.587, 0.114)); c5 = mix(vec3(l5), c5, mix(1.16 - 0.4 * u5Over, 1.0, h56));');
        m.needsUpdate = true; U.grade = 1; } else U.grade = m ? -1 : 0;   // -1: Low shaders / grade not present (nothing to fix)
    }
    if (!WIN.__noG1356H && typeof BLOCK_MATS !== 'undefined' && T.HEATHER) {
      /* r1 showed a plain multiplier keeps the flowers neon magenta, so the texture itself is re-toned once: 45% towards its own
         grey, then a purple-brown tint (Calluna moor in bloom), same pattern and size. The material colour stays white. */
      const HM = WIN.__g1356hc || [0.74, 0.64, 0.92], DS = WIN.__g1356hd != null ? WIN.__g1356hd : 0.45;
      const tone = (mm) => { const im = mm.map && mm.map.image; if (!im || mm.map.g1356) return false; if (!(im.width || im.naturalWidth) || im.complete === false) return false;
        const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { const l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
          for (let k = 0; k < 3; k++) a[i + k] = Math.max(0, Math.min(255, (a[i + k] + (l - a[i + k]) * DS) * HM[k])); }
        g.putImageData(d, 0, 0); mm.map.image = c; mm.map.g1356 = 1; mm.map.needsUpdate = true; U.heather++; return true; };
      const all = () => { let left = 0; for (const mm of [].concat(BLOCK_MATS[T.HEATHER] || [])) if (mm && mm.map && !mm.map.g1356) { if (!tone(mm)) left++; } return left; };
      if (all()) { let n = 0; const iv = setInterval(() => { if (!all() || ++n > 60) clearInterval(iv); }, 500); }
    }
    /* t1356: a direct Scotland pass (tools, tests, a later re-run) grows the 2x world first too, same as C341 migrate */
    try { const A = WIN.__c341; if (A && A.scot && !A.scot.g1356) { const s0 = A.scot; A.scot = function () { try { if (WIN.__v1308 && __v1308.preScot) __v1308.preScot(); } catch (_) {} return s0.apply(this, arguments); }; A.scot.g1356 = 1; } } catch (_) {}
  } catch (e) { U.err = String(e).slice(0, 200); }
})(typeof window !== 'undefined' ? window : this);
