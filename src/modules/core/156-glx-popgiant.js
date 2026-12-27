
/* GLX-POPGIANT (v1.2.280): the pop star starts at normal size (about 2 blocks tall) when she appears and slowly grows
   into a giant, smoothly eased over 45 s, stopping at 12 blocks tall (not the old 32). Her group is scaled from the feet,
   which the pop star tick already keeps on the ground, so her feet stay grounded. Her hit box (hitR, hitY, tall) grows with her.
   Uses her own life clock (seconds since she appeared; resets if she reappears). Old code is not deleted. Castles untouched.
   Off: ?noPopGiant=1 or window.__noPopGiant = 1. */
(function popGiant(W) {
  var off = false;
  try { off = !!W.__noPopGiant || /[?&]noPopGiant=1\b/.test(location.search); } catch (_) {}
  var MODEL_H = 32, START_H = 2, END_H = 12, DUR = 45;
  var G = W.__popGiant = {on: !off, startH: START_H, endH: END_H, dur: DUR, h: null, s: null, hooked: 0};
  if (off) return;
  function find() {
    try { var M = (typeof mobs !== 'undefined') ? mobs : null; if (M) for (var i = 0; i < M.length; i++) { var a = M[i]; if (a && a.kind === 'popstar' && a.g) return a; } } catch (_) {}
    return null;
  }
  function apply(a) {
    if (!a || !a.g) return;
    if (a.__pgBase === undefined) {
      if (a.g.scale.x !== 1) return; // leave any other custom scale alone
      a.__pgBase = {hitR: a.hitR, hitY: a.hitY, tall: a.tall};
      try { var C = W.__popstarCore; if (C && C.HEIGHT) MODEL_H = C.HEIGHT; } catch (_) {}
    }
    var t = (typeof a.life === 'number' && isFinite(a.life)) ? a.life : 0;
    var u = Math.max(0, Math.min(1, t / DUR));
    var e = u * u * (3 - 2 * u); // smoothstep ease
    var h = START_H + (END_H - START_H) * e;
    var s = h / MODEL_H;
    a.g.scale.setScalar(s);
    var b = a.__pgBase;
    if (typeof b.hitR === 'number') a.hitR = b.hitR * s;
    if (typeof b.hitY === 'number') a.hitY = b.hitY * s;
    if (typeof b.tall === 'number') a.tall = b.tall * s;
    a.giantScale = s;
    G.h = h; G.s = s;
  }
  G.apply = apply;
  function hook() {
    var U = W.__v1251;
    if (!U || typeof U.tick !== 'function' || U.tick.__popGiant) return;
    var o = U.tick;
    var w = function () { var r = o.apply(this, arguments); try { apply(find()); } catch (e) { G.err = String(e); } return r; };
    w.__popGiant = 1; w.__orig = o; U.tick = w; G.hooked++;
  }
  var iv = setInterval(function () { hook(); if (G.hooked) clearInterval(iv); }, 500); hook();
  setTimeout(function () { clearInterval(iv); }, 120000);
})(typeof window !== 'undefined' ? window : this);
