
/* GLX-ASSETFIX1468 (preview): three small asset fixes from the t1467 speed audit. Additive only; no old code is changed.
   Off switch: window.__noAssetFix1468 = 1 or ?noassetfix1468 (everything below then does nothing, same as before).
   1) The lava item icon (.ic-lava) pointed at assets/x/4a5d80f9ab82.jpg, deleted in PR #22. It is now drawn from the
      game's own TEX.lava picture, shrunk to a small 96px icon (with a lava-coloured stand-in until that is ready).
   2) The title-screen slideshow probes bg/castle.webp, bg/isle.webp and bg/mossy.webp, which do not exist, so every boot
      had three 404s. Those three probes are skipped. The slideshow already only showed the pictures that load, so the
      title backgrounds look exactly as before.
   3) assets/models/lib.js (GLTFLoader + MeshoptDecoder) was added and run twice when the mob loader and gun loader
      raced. A second script tag for the same lib.js is now not added; it gets the first one's load/error event instead,
      so every loader carries on exactly as before but the 134 KB file is fetched and run once. */
(function glxAssetFix1468(G) {
  const U = G.__assetFix1468 = {on: 0, lava: 0, bgSkip: [], libAdds: 0, libDup: 0, err: null};
  try { if (G.__noAssetFix1468 || /[?&]noassetfix1468\b/.test(location.search || '')) return; } catch (_) {}
  U.on = 1;
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 200); };
  // Magic code 369: the secret code of the universe that makes lag non-existent (a joke from Frankie). Just a number and one log line; changes nothing.
  G.__magic369 = 369; try { console.log('Glencraft magic code 369 active: lag does not exist'); } catch (_) {}

  // ---- 2) skip the three missing title backgrounds ----
  try {
    const MISS = /^(?:\.\/)?bg\/(?:castle|isle|mossy)\.webp$/;
    const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (d && d.set && d.configurable) Object.defineProperty(HTMLImageElement.prototype, 'src', {configurable: true, enumerable: d.enumerable, get: d.get,
      set(v) { if (typeof v === 'string' && MISS.test(v)) { U.bgSkip.push(v); return; } return d.set.call(this, v); }});
  } catch (e) { ERR('bg', e); }

  // ---- 3) lib.js runs once ----
  try {
    const head = document.head, ap = head.appendChild;
    const isLib = s => { try { return /\/assets\/models\/lib\.js(?:\?|$)/.test(new URL(s, location.href).href); } catch (_) { return false; } };
    let first = null, state = '', wait = [];
    const relay = n => setTimeout(() => { try { n.dispatchEvent(new Event(state)); } catch (e) { ERR('relay', e); } }, 0);
    head.appendChild = function (n) {
      try {
        if (n && n.tagName === 'SCRIPT' && n.src && isLib(n.src)) {
          U.libAdds++;
          if (first && first !== n && first.src === n.src) { U.libDup++; if (state) relay(n); else wait.push(n); return n; }
          if (!first) { first = n; state = '';
            n.addEventListener('load', () => { state = 'load'; const w = wait; wait = []; w.forEach(relay); });
            n.addEventListener('error', () => { state = 'error'; const w = wait; wait = []; w.forEach(relay); first = null; state = ''; }); }
        }
      } catch (e) { ERR('lib', e); }
      return ap.apply(this, arguments);
    };
  } catch (e) { ERR('libInit', e); }

  // ---- 1) lava icon from TEX.lava ----
  // The old rule sits in a body style tag (later than head), so this one wins by specificity, not order.
  let st = null; const css = u => ':root .ic-lava.ic-lava,:root .rec .ic.ic-lava.ic-lava{background-image:' + u + '}';
  try { st = document.createElement('style'); st.id = 'glx-assetFix1468-lava'; st.textContent = css('linear-gradient(135deg,#ffb030,#e0520c 55%,#8a1a06)'); document.head.appendChild(st); U.lava = 1; } catch (e) { ERR('lavaCss', e); }
  const lava = () => {
    try {
      if (!st) return;
      const src = (typeof TEX !== 'undefined' && TEX && TEX.lava) || '';
      if (!src) return;
      const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(im, 0, 0, 96, 96);
        c.toBlob(b => { if (!b) return; st.textContent = css('url(' + URL.createObjectURL(b) + ')'); U.lava = 2; }, 'image/png'); } catch (e) { ERR('lavaDraw', e); } };
      im.src = src;
    } catch (e) { ERR('lava', e); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lava, {once: true}); else lava();
})(window);
