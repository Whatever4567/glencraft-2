
/* GLX-POPGIANT v2 (v1.2.281): fixes "pop star doesn't grow". Two causes in v1.2.280:
   1) GLX-POPGIANT hooked window.__v1251.tick, but the game never calls that; her per-frame update is a local
      tickPopstar() called from the updateMobs wrapper. So the growth never ran.
   2) GLX-SING1316 holds the giant off, so the pop star you actually see is the placed Singer. The Singer was never touched.
   v2 runs from its own frame loop (no hook needed) and grows every placed Singer, plus the giant if she is ever allowed back.
   Each one starts at about 2 blocks tall and grows steadily (straight line, easy to see) to about 12 blocks over 36 s.
   The clock only runs while she is on screen and near you (within 48 blocks), so you never miss the start.
   Grows from her feet (group origin sits on the block top / ground). Giant hit box (hitR, hitY, tall) grows with her.
   The Singer in your hand is not touched. Old code is not deleted. Castles untouched.
   Off: ?noPopGiant=1 or window.__noPopGiant = 1. */
(function popGiant2(W) {
  var off = false;
  try { off = !!W.__noPopGiant || /[?&]noPopGiant=1\b/.test(location.search); } catch (_) {}
  var MODEL_H = 32, START_H = 2, END_H = 12, DUR = 36, NEAR = 48;
  var G = W.__popGiant2 = {on: !off, startH: START_H, endH: END_H, dur: DUR, singers: 0, giant: 0, frames: 0, list: []};
  if (off) return;
  try { var C = W.__popstarCore; if (C && C.HEIGHT) MODEL_H = C.HEIGHT; } catch (_) {}
  var last = 0;
  function camPos() { try { if (typeof camera !== 'undefined' && camera) return camera.position; } catch (_) {} try { return (typeof P !== 'undefined') ? P : null; } catch (_) { return null; } }
  function grow(g, st, dt, key) {
    if (!g || !g.scale) return null;
    var cp = camPos(), near = true;
    if (cp) { var dx = g.position.x - cp.x, dy = g.position.y - cp.y, dz = g.position.z - cp.z; near = Math.hypot(dx, dy, dz) < NEAR; }
    var vis = g.visible !== false && !!g.parent;
    if (vis && near) st.t = (st.t || 0) + dt;
    var u = Math.max(0, Math.min(1, (st.t || 0) / DUR));
    var h = START_H + (END_H - START_H) * u;
    var s = h / MODEL_H;
    if (Math.abs(g.scale.x - s) > 1e-6) g.scale.setScalar(s);
    st.h = h; st.s = s; st.key = key;
    return st;
  }
  function frame(now) {
    try {
      if (!off) {
        var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
        var startedOk = true; try { startedOk = (typeof started === 'undefined') || !!started; } catch (_) {}
        var pausedOk = true; try { pausedOk = (typeof paused === 'undefined') || !paused; } catch (_) {}
        if (startedOk && pausedOk) {
          G.frames++;
          // placed Singers
          var S = W.__sing1316, n = 0;
          if (S && Array.isArray(S.list)) for (var i = 0; i < S.list.length; i++) {
            var s = S.list[i]; if (!s || !s.g) continue;
            var st = s.__pg2 || (s.__pg2 = {t: 0});
            grow(s.g, st, dt, 'singer'); n++;
          }
          G.singers = n;
          // the giant, if she is ever allowed back
          var V = W.__v1251, a = null;
          try { a = V && typeof V.alive === 'function' ? V.alive() : null; } catch (_) {}
          if (a && a.g && a.g.parent) {
            var gs = a.__pg2 || (a.__pg2 = {t: 0, b: {hitR: a.hitR, hitY: a.hitY, tall: a.tall}});
            grow(a.g, gs, dt, 'giant');
            var k = gs.s; // fraction of the 32-block model
            if (typeof gs.b.hitR === 'number') a.hitR = gs.b.hitR * k;
            if (typeof gs.b.hitY === 'number') a.hitY = gs.b.hitY * k;
            if (typeof gs.b.tall === 'number') a.tall = gs.b.tall * k;
            a.giantScale = k; G.giant = gs.h;
          } else G.giant = 0;
        }
      }
    } catch (e) { G.err = String(e); }
    try { setTimeout(frame, (G.singers || G.giant) ? 60 : 500); } catch (_) {}
  }
  try { setTimeout(frame, 500); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
