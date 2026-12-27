
/* GLX HD menus 1.2.336 - adds body.glx-hd-menus-on unless off-switched; builds grain textures once at boot. Zero per-frame work. */
(function () {
  var W = window, U = W.__hdMenus335 = { on: false, off: false, err: null };
  function offNow() {
    try { if (W.__noHdMenus === true || W.__noHdMenus === 1) return true; } catch (e) {}
    try { if (/[?&]noHdMenus=1(?:&|$)/i.test(location.search)) return true; } catch (e) {}
    try { if (localStorage.getItem('glen_nohdmenus') === '1') return true; } catch (e) {}
    return false;
  }
  function grain(kind) {
    var c = document.createElement('canvas'); c.width = 96; c.height = 96;
    var g = c.getContext('2d'); if (!g) return null;
    var img = g.createImageData(96, 96), d = img.data, seed = kind === 'stone' ? 12345 : kind === 'oak' ? 777 : 4242;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var y = 0; y < 96; y++) {
      for (var x = 0; x < 96; x++) {
        var i = (y * 96 + x) * 4, n = rnd(), v;
        if (kind === 'stone') {
          var blot = Math.sin(x * 0.21 + Math.sin(y * 0.17) * 2.0) * Math.cos(y * 0.19) * 14;
          v = 128 + (n - 0.5) * 70 + blot;
          d[i] = v; d[i + 1] = v; d[i + 2] = v + 3;
          d[i + 3] = n > 0.965 ? 60 : 26;
        } else if (kind === 'oak') {
          var ring = Math.sin(x * 0.42 + Math.sin(y * 0.05 + x * 0.02) * 3.2);
          v = 128 + ring * 34 + (n - 0.5) * 26;
          d[i] = v + 10; d[i + 1] = v * 0.8; d[i + 2] = v * 0.5;
          d[i + 3] = 34;
        } else {
          v = 150 + (n - 0.5) * 40;
          d[i] = v + 20; d[i + 1] = v + 6; d[i + 2] = v - 30;
          d[i + 3] = 22;
        }
      }
    }
    g.putImageData(img, 0, 0);
    return 'url(' + c.toDataURL('image/png') + ')';
  }
  function apply() {
    var b = document.body; if (!b) return;
    if (offNow()) { U.off = true; if (b.classList.contains('glx-hd-menus-on')) b.classList.remove('glx-hd-menus-on'); U.on = false; return; }
    if (!U.built) {
      try {
        var s = document.documentElement.style;
        var st = grain('stone'), ok = grain('oak'), pa = grain('parch');
        if (st) s.setProperty('--glxHdStone', st);
        if (ok) s.setProperty('--glxHdOak', ok);
        if (pa) s.setProperty('--glxHdParch', pa);
      } catch (e) { U.err = String(e); }
      U.built = true;
    }
    b.classList.add('glx-hd-menus-on'); U.on = true;
  }
  U.apply = apply;
  U.disable = function () { W.__noHdMenus = true; apply(); };
  if (document.body) apply(); else document.addEventListener('DOMContentLoaded', apply);
})();
