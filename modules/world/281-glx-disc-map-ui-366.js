
/* GLX-DISC-MAP-UI-366: full circular Firmament map in the full-screen map view.
   The painted circular world (assets/ui/glencraft-circular-world.webp) is drawn 1:1 with glx-disc-map-364 coordinates,
   the player pin sits on the real spot, and tapping anywhere on the disc drops a marker with a Teleport button that
   lands on solid ground anywhere on the disc (Britain, Ireland, outer continents, Ice Wall, Outer Realms).
   Off-switch: ?noDiscMapUi366=1, window.__noDiscMapUi366. */
(function discMapUi366(WIN) {
  'use strict';
  if (!WIN || WIN.__discMapUi366) return;
  var U = WIN.__discMapUi366 = { on: 0, marker: null, tps: 0, last: null, err: null };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String((e && e.message) || e).slice(0, 200); }
  function isOff() { var q = ''; try { q = String(location.search || ''); } catch (_) {} return /[?&]noDiscMapUi366=1/.test(q) || !!WIN.__noDiscMapUi366; }
  if (isOff()) return;

  var R_MAP = 3110; /* (R_EDGE 3080 + 30) matches the far-disc texture span */
  var img = new Image(); var imgOk = 0;
  img.onload = function () { imgOk = 1; };
  img.src = 'assets/ui/glencraft-circular-world.webp';

  var cv = null, bar = null, goBtn = null, clrBtn = null, built = 0;
  var view = { z: 1, cx: 0.5, cy: 0.5 };

  function disc() { return WIN.__discMap364; }
  function active() { var d = disc(); return !!(d && d.sample && d.center); }
  function mapOpen() { var m = WIN.__map1357; return !!(m && m.open); }
  function sScale() { var d = disc(); var c0 = d.center(); /* scale from radii */ var r = d.radii ? d.radii() : null; return r ? r.edge / 3080 : 1; }

  function worldToUV(x, z) {
    var d = disc(), c = d.center(), s = sScale(), R = R_MAP * s;
    return [(x - c[0] + R) / (2 * R), (z - c[1] + R) / (2 * R)];
  }
  function uvToWorld(u, v) {
    var d = disc(), c = d.center(), s = sScale(), R = R_MAP * s;
    return [c[0] - R + u * 2 * R, c[1] - R + v * 2 * R];
  }
  U.worldToUV = worldToUV; U.uvToWorld = uvToWorld;

  function layout() {
    var vw = WIN.innerWidth, vh = WIN.innerHeight;
    var side = Math.min(vw, vh) - 12;
    var size = side * view.z;
    var left = vw / 2 - view.cx * size, top = vh / 2 - view.cy * size;
    return { left: left, top: top, size: size, vw: vw, vh: vh };
  }
  function screenToUV(sx, sy) { var L = layout(); return [(sx - L.left) / L.size, (sy - L.top) / L.size]; }
  function uvToScreen(u, v) { var L = layout(); return [L.left + u * L.size, L.top + v * L.size]; }

  function build() {
    var ov = document.getElementById('map1357');
    if (built && cv && ov && cv.parentNode === ov) return;
    if (built && cv && ov && cv.parentNode !== ov) { ov.appendChild(cv); if (bar && bar.parentNode !== ov) ov.appendChild(bar); return; }
    if (built) return;
    if (!ov) return;
    built = 1;
    var st = document.createElement('style');
    st.textContent = '#discMap366{position:absolute;inset:0;width:100%;height:100%;z-index:10!important;display:none;touch-action:none;pointer-events:auto!important;cursor:crosshair;background:radial-gradient(ellipse at center,#070b14,#010204)}' +
      '#discMapBar366{position:absolute;left:50%;bottom:max(34px,calc(env(safe-area-inset-bottom) + 30px));transform:translateX(-50%);display:none;gap:10px;z-index:20!important;pointer-events:auto!important}' +
      '#discMapBar366 button{min-width:110px;height:46px;border-radius:23px;border:2px solid #d9b45a;font:800 17px system-ui,sans-serif;cursor:pointer;touch-action:manipulation}' +
      '#discMapGo366{background:#d9b45a;color:#1c1408}#discMapClr366{background:rgba(30,22,10,.86);color:#f3dfa6}' +
      '#map1357 .mb{z-index:22!important}' +
      '#map1357.on.disc374 canvas:not(#discMap366){visibility:hidden!important}' +
      '#map1357.on.disc374 [data-testid="full-map-layer"],#map1357.on.disc374 [data-testid="full-map-me-arrow"]{visibility:hidden!important}' +
      '#map1357.on.disc374 #discMap366{display:block!important;visibility:visible!important}';
    document.head.appendChild(st);
    cv = document.createElement('canvas'); cv.id = 'discMap366'; cv.setAttribute('data-testid', 'disc-map-canvas');
    ov.appendChild(cv);
    bar = document.createElement('div'); bar.id = 'discMapBar366';
    bar.innerHTML = '<button id="discMapGo366" type="button" data-testid="disc-map-tp-go">Teleport</button><button id="discMapClr366" type="button" data-testid="disc-map-tp-clear">Clear</button>';
    ov.appendChild(bar);
    goBtn = bar.querySelector('#discMapGo366'); clrBtn = bar.querySelector('#discMapClr366');
    var lastGoT = 0;
    function onGo(e) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var now = performance.now(); if (now - lastGoT < 300) return; lastGoT = now;
      teleport();
    }
    function onClr(e) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      U.marker = null; draw();
    }
    goBtn.addEventListener('pointerdown', onGo, true);
    goBtn.addEventListener('click', onGo, true);
    clrBtn.addEventListener('pointerdown', onClr, true);
    clrBtn.addEventListener('click', onClr, true);

    var pts = new Map(), moved = 0, pinch = null, downT = 0, lastMarkT = 0;
    function placeFromScreen(sx, sy) {
      var uv = screenToUV(sx, sy);
      if (uv[0] < 0 || uv[0] > 1 || uv[1] < 0 || uv[1] > 1) return false;
      var w = uvToWorld(uv[0], uv[1]);
      var d = disc(), c = d.center(), s = sScale();
      if (Math.hypot(w[0] - c[0], w[1] - c[1]) > 3110 * s) return false;
      U.marker = { x: w[0], z: w[1], u: uv[0], v: uv[1] };
      lastMarkT = performance.now();
      draw();
      return true;
    }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { moved = 0; downT = performance.now(); }
      if (pts.size === 2) { var a = Array.from(pts.values()); pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), z: view.z }; moved = 99; }
    }, true);
    cv.addEventListener('pointermove', function (e) {
      var p = pts.get(e.pointerId); if (!p) return;
      e.stopPropagation();
      var dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size >= 2 && pinch) {
        var a = Array.from(pts.values()); var dd = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]);
        view.z = Math.max(1, Math.min(6, pinch.z * dd / Math.max(20, pinch.d)));
        moved = 99;
      } else if (pts.size === 1) {
        var step = Math.abs(dx) + Math.abs(dy);
        if (step > 0) {
          moved += step;
          if (moved > 8) {
            var L = layout();
            view.cx -= dx / L.size; view.cy -= dy / L.size;
          }
        }
      }
      scheduleDraw();
    }, true);
    function up(e) {
      e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var was = pts.get(e.pointerId);
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (!was || pts.size) return;
      if (moved > 14 || performance.now() - downT > 6000) return;
      placeFromScreen(e.clientX, e.clientY);
    }
    cv.addEventListener('pointerup', up, true);
    cv.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (moved > 14) return;
      if (performance.now() - lastMarkT < 150) return;
      placeFromScreen(e.clientX, e.clientY);
    }, true);
    cv.addEventListener('pointercancel', function (e) { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; }, true);
    cv.addEventListener('lostpointercapture', function (e) { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; }, true);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); e.stopPropagation(); view.z = Math.max(1, Math.min(6, view.z * (e.deltaY < 0 ? 1.2 : 0.83))); scheduleDraw(); }, { passive: false });
    U.tapScreen = function (sx, sy) { placeFromScreen(sx, sy); return U.marker; };
    U.tapWorld = function (x, z) { var uv = worldToUV(x, z); U.marker = { x: x, z: z, u: uv[0], v: uv[1] }; draw(); return U.marker; };
    U.screenOfWorld = function (x, z) { var uv = worldToUV(x, z); return uvToScreen(uv[0], uv[1]); };
  }

  function landSpot(x, z) {
    var d = disc();
    var bx = Math.round(x), bz = Math.round(z);
    function good(px, pz) {
      var sm = d.sample(px, pz);
      if (!sm || sm.void || !sm.land || sm.river) return false;
      if (!(sm.h > 0.6)) return false;
      return true;
    }
    if (!good(bx, bz)) {
      var found = null;
      for (var r = 2; r <= 260 && !found; r += 2) {
        for (var a = 0; a < 24; a++) {
          var px = Math.round(bx + Math.cos(a * Math.PI / 12) * r), pz = Math.round(bz + Math.sin(a * Math.PI / 12) * r);
          if (good(px, pz)) { found = [px, pz]; break; }
        }
      }
      if (found) { bx = found[0]; bz = found[1]; }
    }
    var sm = d.sample(bx, bz);
    var SEA0 = typeof SEA === 'number' ? SEA : 31;
    var top = Math.round(SEA0 + sm.h);
    var y = top + 1;
    try {
      for (var yy = Math.min((typeof H === 'number' ? H : 128) - 2, top + 40); yy >= top - 2; yy--) {
        var b = getB(bx, yy, bz);
        if (b && b !== T.WATER && !(typeof LEAFY !== 'undefined' && LEAFY[b]) && !(typeof LOGGY !== 'undefined' && LOGGY[b])) { y = yy + 1; break; }
      }
    } catch (_) {}
    return [bx + 0.5, y, bz + 0.5, sm];
  }
  U.landSpot = landSpot;

  var burstIv = 0;
  function streamBurst() {
    try {
      var c = WIN.__c324;
      if (c) { if (c.cache) c.cache.clear(); c.wv = null; }
      if (WIN.__c320) WIN.__c320.dirty = 1;
      try { dirtyAll = true; } catch (_) {}
    } catch (_) {}
    if (burstIv) { clearInterval(burstIv); burstIv = 0; }
    var n = 0;
    burstIv = setInterval(function () {
      n++;
      try { if (WIN.__c324 && typeof WIN.__c324.tickNow === 'function') WIN.__c324.tickNow(); } catch (_) {}
      if (n >= 30) { clearInterval(burstIv); burstIv = 0; }
    }, 60);
  }

  function teleport() {
    try {
      var mk = U.marker; if (!mk) return false;
      if (typeof DIM !== 'undefined' && DIM.cur) { try { toast('Leave this realm first'); } catch (_) {} return false; }
      var s = landSpot(mk.x, mk.z);
      try {
        var DM376 = WIN.__discMap364;
        if (DM376 && typeof DM376.buildLandingZone376 === 'function') DM376.buildLandingZone376(s[0], s[2], 64);
      } catch (e) { ERR('land376', e); }
      s = landSpot(s[0], s[2]);
      P.x = s[0]; P.y = s[1] + 0.05; P.z = s[2]; P.vy = 0; P.fallTop = null; P.kbx = P.kbz = 0; P.onGround = false;
      try {
        var DM376b = WIN.__discMap364;
        if (DM376b && typeof DM376b.standLanding376 === 'function') {
          var st376 = DM376b.standLanding376(P.x, P.z);
          if (st376) { P.x = st376[0]; P.y = st376[1]; P.z = st376[2]; P.vy = 0; P.onGround = true; }
        }
      } catch (e) { ERR('stand376', e); }
      try { WIN.localStorage && WIN.localStorage.setItem('glen_disc_spawn_366', '1'); } catch (_) {}
      streamBurst();
      try { if (WIN.__discTrees366 && typeof WIN.__discTrees366.rebuild === 'function') setTimeout(function () { try { WIN.__discTrees366.rebuild(); } catch (_) {} }, 350); } catch (_) {}
      U.tps++;
      U.last = { marker: [Math.round(mk.x), Math.round(mk.z)], landed: [+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1)], region: s[3].region, h: +s[3].h.toFixed(2) };
      U.marker = null;
      try { if (WIN.__map1357 && WIN.__map1357.closeMap) WIN.__map1357.closeMap(); else if (WIN.__map1357 && WIN.__map1357.close) WIN.__map1357.close(); } catch (_) {}
      try { var ov = document.getElementById('map1357'); if (ov && ov.classList.contains('on')) { var cb = ov.querySelector('[data-testid="full-map-close"]'); if (cb) cb.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } } catch (_) {}
      return true;
    } catch (e) { ERR('tp', e); return false; }
  }
  U.teleport = teleport;
  U.teleportTo = function (x, z) { U.tapWorld(x, z); return teleport(); };

  function pin(g, x, y, col, label) {
    g.save();
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); g.stroke();
    if (label) { g.font = '700 12px system-ui,sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(label, x, y - 12); }
    g.restore();
  }

  var drawQueued = 0;
  function scheduleDraw() {
    if (drawQueued) return;
    drawQueued = 1;
    requestAnimationFrame(function () { drawQueued = 0; draw(); });
  }
  U.scheduleDraw = scheduleDraw;

  var baseCv = null;
  function baseMap() {
    if (!imgOk) return null;
    if (baseCv) return baseCv;
    var c = document.createElement('canvas');
    c.width = img.naturalWidth || 1024;
    c.height = img.naturalHeight || 1024;
    var bg = c.getContext('2d');
    bg.drawImage(img, 0, 0);
    baseCv = c;
    U.baseCached = 1;
    return c;
  }

  function markDiscClass() {
    try {
      var ovd = document.getElementById('map1357');
      if (ovd && active() && !ovd.classList.contains('disc374')) ovd.classList.add('disc374');
    } catch (_) {}
  }

  function draw() {
    try {
      build();
      if (!cv) return;
      var show = mapOpen() && active();
      markDiscClass();
      var want = show ? 'block' : 'none';
      if (cv.style.display !== want) cv.style.display = want;
      if (!show) { if (bar && bar.style.display !== 'none') bar.style.display = 'none'; return; }
      try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (_) {}
      U.on = 1;
      var dpr = 1;
      var vw = WIN.innerWidth, vh = WIN.innerHeight;
      if (cv.width !== Math.round(vw * dpr) || cv.height !== Math.round(vh * dpr)) { cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); }
      var g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#02040a'; g.fillRect(0, 0, vw, vh);
      var L = layout();
      var base = baseMap();
      if (base) g.drawImage(base, L.left, L.top, L.size, L.size);
      else if (imgOk) g.drawImage(img, L.left, L.top, L.size, L.size);
      if (typeof P !== 'undefined') {
        var uv = worldToUV(P.x, P.z), p = uvToScreen(uv[0], uv[1]);
        pin(g, p[0], p[1], '#ff3b3b', '');
        U.playerPx = [+p[0].toFixed(1), +p[1].toFixed(1)];
        U.playerUV = [+uv[0].toFixed(4), +uv[1].toFixed(4)];
      }
      if (U.marker) {
        var q = uvToScreen(U.marker.u, U.marker.v);
        pin(g, q[0], q[1], '#1f8fff', 'X ' + Math.round(U.marker.x) + '  Z ' + Math.round(U.marker.z));
      }
      bar.style.display = U.marker ? 'flex' : 'none';
      /* hide all old UK chart teleport bars/pins while the disc map is shown */
      var hideIds = ['mapTpBar', 'mapTpPin', 'glx-tp-bar-338', 'glx-tp-pin-338'];
      for (var hi = 0; hi < hideIds.length; hi++) {
        var he = document.getElementById(hideIds[hi]);
        if (he && he.style.display !== 'none') he.style.display = 'none';
      }
    } catch (e) { ERR('draw', e); }
  }
  img.addEventListener('load', function () { imgOk = 1; baseCv = null; scheduleDraw(); });
  try {
    var ov0 = document.getElementById('map1357');
    if (ov0 && window.MutationObserver) {
      new MutationObserver(function () { markDiscClass(); scheduleDraw(); }).observe(ov0, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (_) {}
  markDiscClass();
  setInterval(function () { markDiscClass(); if (mapOpen()) draw(); else if (cv && cv.style.display !== 'none') draw(); }, 250);
})(typeof window !== 'undefined' ? window : this);
