
/* GLX-V1312 pre: rewrite menu/bg wallpaper URLs before c122/c253 request them.
   1920x1080 by default; 3840x2160 when width*devicePixelRatio >= 2560.
   m7 / castle / isle / mossy are retired and must not 404. */
(function v1312pre(){
  try {
    const pick4k = function () {
      try { return (innerWidth * (devicePixelRatio || 1)) >= 2560; } catch (_) { return false; }
    };
    const rewritePath = function (u) {
      u = String(u || '');
      const path = u.split('?')[0].split('#')[0];
      const four = pick4k();
      if (/bg\/(?:castle|isle|mossy|sunset(?:-4k)?)\.webp$/i.test(path))
        return four ? 'bg/sunset-4k.webp' : 'bg/sunset.webp';
      const m = path.match(/assets\/menu\/m(\d)(?:-4k)?\.webp$/i);
      if (m) {
        const n = +m[1];
        if (n < 1 || n > 6) return '';
        return four ? ('assets/menu/m' + n + '-4k.webp') : ('assets/menu/m' + n + '.webp');
      }
      return u;
    };
    const rewriteCss = function (v) {
      return String(v == null ? '' : v).replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g, function (_, q, u) {
        const n = rewritePath(u);
        if (!n) return 'none';
        return 'url(' + q + n + q + ')';
      });
    };
    window.__v1312pre = {ok: 1, pick4k: pick4k, rewritePath: rewritePath};
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (desc && desc.set && desc.get) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        configurable: true,
        enumerable: !!desc.enumerable,
        get: function () { return desc.get.call(this); },
        set: function (v) {
          const s = String(v || '');
          if (/assets\/menu\/m7(?:-4k)?\.webp/i.test(s)) return;
          const n = rewritePath(s);
          if (!n) return;
          desc.set.call(this, n);
        }
      });
    }
    try {
      const proto = CSSStyleDeclaration.prototype;
      const origSet = proto.setProperty;
      proto.setProperty = function (name, value, prio) {
        const k = String(name || '').toLowerCase();
        if (k === 'background-image' || k === 'background') value = rewriteCss(value);
        return origSet.call(this, name, value, prio);
      };
      const bgd = Object.getOwnPropertyDescriptor(proto, 'backgroundImage');
      if (bgd && bgd.set && bgd.get) {
        Object.defineProperty(proto, 'backgroundImage', {
          configurable: true,
          enumerable: !!bgd.enumerable,
          get: function () { return bgd.get.call(this); },
          set: function (v) { bgd.set.call(this, rewriteCss(v)); }
        });
      }
    } catch (_) {}
    const _si = window.setInterval;
    window.setInterval = function (fn, t) {
      if (t === 13000 && typeof fn === 'function') {
        const wrapped = function () {
          try {
            if (typeof screen !== 'undefined' && screen !== 'title' && screen !== 'boot') return;
            const ss = document.getElementById('m65ss');
            if (!ss) return;
            const els = [];
            const kids = ss.children;
            for (let i = 0; i < kids.length; i++) if (kids[i].dataset && kids[i].dataset.ok) els.push(kids[i]);
            if (els.length < 2) return;
            let cur = 0;
            for (let i = 0; i < els.length; i++) if (els[i].classList.contains('on')) { cur = i; break; }
            const nx = (cur + 1) % els.length;
            els[cur].classList.remove('on');
            els[nx].classList.remove('on');
            void els[nx].offsetWidth;
            els[nx].classList.add('on');
          } catch (_) {}
        };
        return _si.call(this, wrapped, t);
      }
      return _si.apply(this, arguments);
    };
  } catch (e) {
    try { window.__v1312pre = {ok: 0, err: String(e && e.message || e)}; } catch (_) {}
  }
})();
