
/* ======================================================================================
   GLX-TARDIS-TRIP-348 (Glencraft v1.2.348 add-on, built on v1.2.347 eab939c)
   1) Auto-Fly "Trip" option in the TARDIS Console destination picker:
      every destination row gets a touch-friendly [Trip] button beside the normal
      [Teleport] tap, plus a Teleport / Auto-Fly Trip mode switch at the top.
      Trip = close picker, lift off into 3P TARDIS flight, climb to a safe cruise
      height, fly straight to the destination at an adaptive speed (short hops
      scenic, long trips ~8-18 s), descend and land on the ground there.
      Compact Trip pill: "Flying to <Place> - 142m" + [Stop / Land]; moving the
      stick / pressing flight keys hands control back to manual flight.
   2) Better manual TARDIS flight (Nothing Phone touch stick, keyboard, gamepad):
      - the phone touch stick (tjx/tjy) now actually steers the TARDIS in flight
      - smooth acceleration & braking, hover hold (no gravity fight) for altitude
      - forward banking / nose tilt, steering relative to the chase camera view
      - classic automatic TARDIS spin while flying forward: ONLY the 3D box mesh
        turns around its own vertical axis (+ slight tilt); heading, flight
        direction and camera stay completely steady. Gentle idle sway on hover.
      - the Spin button / R still works as a manual spin toggle
   Strictly additive: wraps updatePlayer after glx-tardis-dimension-347 and adds UI.
   Zero per-frame cost when not flying and no trip is running; no new draw calls.
   Off-switch: ?noTardisTrip=1 | window.__noTardisTrip = 1 | localStorage.glen_notardistrip = '1'
   ====================================================================================== */
(function glxTardisTrip348(WIN) {
  'use strict';
  if (!WIN || WIN.__tardisTrip348) return;

  function isOff() {
    try { if (WIN.__noTardisTrip) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTardisTrip') || q.get('notardistrip');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notardistrip') === '1') return true; } catch (_) {}
    return false;
  }

  var S8 = WIN.__tardisTrip348 = {
    v: 348, on: 0, off: 0, mode: 'teleport',
    trip: null, tripsStarted: 0, tripsLanded: 0, tripsCancelled: 0, manualTakeovers: 0,
    frames: 0, manualFrames: 0, spinAngle: 0, spinRate: 0, err: null, log: []
  };
  if (isOff()) { S8.off = 1; return; }

  function ERR(where, e) { if (!S8.err) S8.err = where + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 240); }
  function DIM() { return WIN.__tardisDim347 || null; }
  function TB() { return WIN.__tbox || null; }
  function callAud(fn, a, b) { try { var au = WIN.__tardisAudio347; if (au && typeof au[fn] === 'function') return au[fn](a, b); } catch (_) {} return false; }
  function say(msg) { try { var f = WIN['toa' + 'st']; if (typeof f === 'function') f(msg); } catch (_) {} }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function approach(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  function gTop(x, z) {
    try { if (typeof groundTop === 'function') { var g = groundTop(Math.floor(x), Math.floor(z)); if (isFinite(g)) return g; } } catch (_) {}
    return null;
  }
  // Highest terrain along a short look-ahead so the cruise clears hills on the way
  function terrainAhead(x, z, dx, dz, dist) {
    var best = -1e9, n = 4;
    for (var i = 0; i <= n; i++) {
      var t = (i / n) * dist;
      var g = gTop(x + dx * t, z + dz * t);
      if (g !== null && g > best) best = g;
    }
    return best < -1e8 ? null : best;
  }

  var SPACE_Y = 420;
  var SPACE_POS = { x: 60, y: 520, z: -90 + 36 };
  var UK_LIST = [['Edinburgh', 55.95, -3.19], ['Glasgow', 55.86, -4.25], ['Inverness', 57.48, -4.22], ['Aberdeen', 57.15, -2.1], ['Ben Nevis', 56.8, -5.0], ['Loch Ness', 57.32, -4.43]];
  function llxz(lat, lon) {
    try {
      var g = WIN.__c339; if (!g || !g.K) return null;
      var z = Math.round((D_ >> 1) + (g.LAT0 - lat) * g.K);
      var x = Math.round((W >> 1) + (lon - g.LON0) * g.K * Math.cos(lat * Math.PI / 180));
      return (x > 8 && z > 8 && x < W - 8 && z < D_ - 8) ? [x, z] : null;
    } catch (_) { return null; }
  }
  var D_;
  function worldDims() { try { D_ = D; } catch (_) { D_ = 0; } }

  /* ---------- Destinations ---------- */
  function cleanLabel(s) { return String(s || '').replace(/^[^\w\s]+\s*/, '').trim(); }
  function resolveDest(label) {
    var T = TB(); if (!T || !T.S) return null;
    worldDims();
    var L = cleanLabel(label);
    var nx, nz, ny, space = false;
    if (/High Space Orbit/i.test(L)) {
      return { x: SPACE_POS.x, y: SPACE_POS.y, z: SPACE_POS.z, label: 'High Space Orbit', space: true };
    }
    if (/Earth Spawn/i.test(L)) {
      nx = (typeof W !== 'undefined' ? Math.floor(W / 2) : 0) + 6.5;
      nz = (typeof D !== 'undefined' ? Math.floor(D / 2) : 0) + 4.5;
    } else {
      var found = null;
      for (var i = 0; i < UK_LIST.length; i++) if (UK_LIST[i][0].toLowerCase() === L.toLowerCase()) { found = UK_LIST[i]; break; }
      if (!found) return null;
      var p = llxz(found[1], found[2]);
      if (!p) return null;
      nx = p[0] + 0.5; nz = p[1] + 0.5;
      L = found[0];
    }
    var g = gTop(nx, nz);
    ny = (g !== null ? g + 1 : T.S.y);
    return { x: nx, y: ny, z: nz, label: L, space: space };
  }

  /* ---------- UI: picker injection ---------- */
  var pill = null, pillTxt = null, pillBtn = null, styleDone = false;
  function ensureStyle() {
    if (styleDone || !document.head) return;
    styleDone = true;
    var st = document.createElement('style');
    st.id = 'tardisTripStyle348';
    st.textContent =
      '#tardisTripMode348{display:flex;gap:6px;margin:0 0 8px;padding:4px;border-radius:12px;background:rgba(0,0,0,.28);border:1px solid #8a6420}' +
      '#tardisTripMode348 button{flex:1;min-height:38px;border-radius:9px;border:1.5px solid #8a6420;background:#3a220e;color:#f3dca0;font-weight:700;font-size:13px;cursor:pointer;touch-action:manipulation}' +
      '#tardisTripMode348 button.on{background:linear-gradient(180deg,#c9942a,#8a5e12);color:#1a0e04;border-color:#ffe082}' +
      '#tardisDestList347 .tt348row{display:flex;gap:6px;align-items:stretch;margin:6px 0}' +
      '#tardisDestList347 .tt348row>button.dest{flex:1 1 auto;width:auto;margin:0;min-height:42px}' +
      '#tardisDestList347 button.tt348trip{flex:0 0 92px;min-height:42px;border-radius:10px;border:1.5px solid #72d4ff;background:linear-gradient(180deg,#1f5a9c,#12325e);color:#e8f6ff;font-weight:700;font-size:13px;cursor:pointer;touch-action:manipulation}' +
      '#tardisDestList347 button.tt348trip:active{transform:scale(.95)}' +
      '#tardisConsole347.tt348tripmode #tardisDestList347 .tt348row>button.dest{border-color:#72d4ff}' +
      '#tardisTripPill348{position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:270;display:none;align-items:center;gap:10px;padding:6px 8px 6px 14px;border-radius:999px;background:rgba(12,22,40,.88);border:1.5px solid #72d4ff;color:#e8f6ff;font:700 13px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.5);max-width:92vw;white-space:nowrap}' +
      '#tardisTripPill348 button{min-height:34px;padding:5px 12px;border-radius:999px;border:1.5px solid #ffe082;background:linear-gradient(180deg,#c9942a,#8a5e12);color:#1a0e04;font-weight:800;font-size:12px;cursor:pointer;touch-action:manipulation}' +
      '@media (max-height:430px){#tardisTripPill348{top:50px;font-size:12px}#tardisDestList347 button.tt348trip{flex-basis:84px}}';
    document.head.appendChild(st);
  }

  function buildPill() {
    if (pill || !document.body) return;
    ensureStyle();
    pill = document.createElement('div');
    pill.id = 'tardisTripPill348';
    pillTxt = document.createElement('span');
    pillBtn = document.createElement('button');
    pillBtn.type = 'button';
    pillBtn.textContent = 'Stop / Land';
    pillBtn.setAttribute('data-testid', 'tardis-trip-stop');
    pillBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); cancelTrip('land'); });
    pill.appendChild(pillTxt); pill.appendChild(pillBtn);
    document.body.appendChild(pill);
  }
  function showPill(txt) { buildPill(); if (!pill) return; pillTxt.textContent = txt; pill.style.display = 'flex'; }
  function hidePill() { if (pill) pill.style.display = 'none'; }

  function setMode(m) {
    S8.mode = (m === 'trip') ? 'trip' : 'teleport';
    var c = document.getElementById('tardisConsole347');
    if (c) c.classList.toggle('tt348tripmode', S8.mode === 'trip');
    var box = document.getElementById('tardisTripMode348');
    if (box) {
      var bs = box.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-mode') === S8.mode);
    }
  }

  function isTripDest(btn) {
    var t = btn.textContent || '';
    if (btn.classList.contains('tt348trip')) return false;
    if (/Fly TARDIS|Vortex|Close/i.test(t)) return false;
    return !!resolveDest(t);
  }

  var injecting = false;
  function decoratePicker() {
    if (injecting) return;
    var list = document.getElementById('tardisDestList347');
    if (!list || !list.children.length) return;
    if (list.querySelector('.tt348row')) return;
    injecting = true;
    try {
      ensureStyle();
      // Mode switch
      var mode = document.createElement('div');
      mode.id = 'tardisTripMode348';
      [['teleport', 'Teleport (instant)'], ['trip', 'Auto-Fly Trip']].forEach(function (m) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-mode', m[0]);
        b.textContent = m[1];
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setMode(m[0]); callAud('playLeverClick'); });
        mode.appendChild(b);
      });
      var oldMode = document.getElementById('tardisTripMode348');
      if (oldMode) oldMode.parentNode.removeChild(oldMode);
      list.parentNode.insertBefore(mode, list);

      var kids = Array.prototype.slice.call(list.children);
      for (var i = 0; i < kids.length; i++) {
        var btn = kids[i];
        if (btn.tagName !== 'BUTTON' || !isTripDest(btn)) continue;
        var row = document.createElement('div');
        row.className = 'tt348row';
        list.insertBefore(row, btn);
        row.appendChild(btn);
        var tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'tt348trip';
        tb.textContent = 'Trip';
        tb.setAttribute('data-testid', 'tardis-trip-' + cleanLabel(btn.textContent).replace(/\s+/g, '-').toLowerCase());
        (function (label) {
          tb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); startTripByLabel(label); });
        })(btn.textContent);
        row.appendChild(tb);
        // In Auto-Fly Trip mode, tapping the destination itself flies there too
        (function (label, orig) {
          orig.addEventListener('click', function (e) {
            if (S8.mode !== 'trip') return;
            e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
            startTripByLabel(label);
          }, true);
        })(btn.textContent, btn);
      }
      // The 347 picker only lists UK places when its UK table is visible; add them if missing
      var closeBtn = Array.prototype.find.call(list.children, function (c) { return c.tagName === 'BUTTON' && /^Close$/i.test(c.textContent.trim()); });
      var have = {};
      Array.prototype.forEach.call(list.querySelectorAll('button.dest'), function (b) { have[cleanLabel(b.textContent).toLowerCase()] = 1; });
      for (var u = 0; u < UK_LIST.length; u++) {
        var nm = UK_LIST[u][0];
        if (have[nm.toLowerCase()] || !resolveDest(nm)) continue;
        var ub = document.createElement('button');
        ub.className = 'dest tt348extra';
        ub.textContent = nm;
        (function (label, btn) {
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            if (S8.mode === 'trip') { startTripByLabel(label); return; }
            var dd = resolveDest(label);
            var Dm = DIM();
            if (dd && Dm) { Dm.closeConsole(); Dm.travelTo('offset_test', label); var T = TB(); if (T) { T.place(dd.x, dd.y, dd.z); Dm.extPos.x = dd.x; Dm.extPos.y = dd.y; Dm.extPos.z = dd.z; } }
          });
        })(nm, ub);
        if (closeBtn) list.insertBefore(ub, closeBtn); else list.appendChild(ub);
        var row2 = document.createElement('div');
        row2.className = 'tt348row';
        list.insertBefore(row2, ub);
        row2.appendChild(ub);
        var tb2 = document.createElement('button');
        tb2.type = 'button';
        tb2.className = 'tt348trip';
        tb2.textContent = 'Trip';
        tb2.setAttribute('data-testid', 'tardis-trip-' + nm.replace(/\s+/g, '-').toLowerCase());
        (function (label) { tb2.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); startTripByLabel(label); }); })(nm);
        row2.appendChild(tb2);
      }
      setMode(S8.mode);
    } catch (e) { ERR('decorate', e); }
    injecting = false;
  }

  function watchPicker() {
    var list = document.getElementById('tardisDestList347');
    if (!list) return false;
    if (list.__tt348) return true;
    list.__tt348 = 1;
    try {
      var mo = new MutationObserver(function () { decoratePicker(); });
      mo.observe(list, { childList: true });
    } catch (_) {}
    decoratePicker();
    return true;
  }

  /* ---------- Trip autopilot ---------- */
  function startTripByLabel(label) {
    var d = resolveDest(label);
    if (!d) { say('Could not find that place for a Trip'); return false; }
    return startTrip(d);
  }

  function startTrip(dest) {
    var U = DIM(), T = TB();
    if (!U || !U.on || !T || !T.S || !T.S.on) return false;
    try { if (typeof U.closeConsole === 'function') U.closeConsole(); } catch (_) {}
    if (U.inVortex) { try { U.exitVortex('overworld'); } catch (_) {} }
    if (!U.flying) { try { U.startFly('chase'); } catch (e) { ERR('startFly', e); } }
    if (!U.flying) return false;
    var sx = T.S.x, sy = T.S.y, sz = T.S.z;
    var dist = Math.hypot(dest.x - sx, dest.z - sz);
    // Adaptive cruise speed: nearby trips scenic, far trips ~8-18 s
    var want = clamp(6 + dist / 260, 8, 18);
    var cruise = clamp(dist / Math.max(3, want - 4.5), 14, 320);
    if (dist < 12) cruise = 10;
    var tr = S8.trip = {
      dest: dest, phase: 'takeoff', t: 0, total: 0,
      startX: sx, startY: sy, startZ: sz, dist0: dist,
      cruise: cruise, speed: 0, vy: 0, cruiseY: 0, want: want,
      lastUi: 0, streamT: 0, path: 0, maxSpin: 0
    };
    S8.tripsStarted++;
    S8.log.push({ ev: 'start', label: dest.label, dist: Math.round(dist), cruise: Math.round(cruise) });
    if (dist < 4 && Math.abs(dest.y - sy) < 4) { finishTrip(); return true; }
    callAud('playLeverClick');
    callAud('playDematerialize');
    callAud('setFlightLoop', true, 0.45);
    try { if (WIN.__dynamicStream345 && typeof WIN.__dynamicStream345.onTeleport === 'function') WIN.__dynamicStream345.onTeleport('tardis-trip'); } catch (_) {}
    say('Auto-Fly Trip to ' + dest.label + '!');
    showPill('Flying to ' + dest.label + ' - ' + Math.round(dist) + 'm');
    return true;
  }

  function endTrip(kind) {
    var tr = S8.trip;
    S8.trip = null;
    hidePill();
    return tr;
  }

  function cancelTrip(kind) {
    var U = DIM();
    if (!S8.trip) return false;
    var tr = endTrip();
    S8.tripsCancelled++;
    S8.log.push({ ev: 'cancel', kind: kind, label: tr.dest.label });
    if (kind === 'manual') {
      S8.manualTakeovers++;
      say('Manual flight - you have the helm!');
      return true;
    }
    try {
      var T = TB();
      if (T && T.S && T.S.on && !tr.dest.space) {
        var g = gTop(T.S.x, T.S.z);
        if (g !== null && T.S.y > g + 1) { T.place(T.S.x, g + 1, T.S.z); if (U) { U.extPos.x = T.S.x; U.extPos.y = g + 1; U.extPos.z = T.S.z; } }
      }
      if (U && U.flying) U.stopFly(false);
    } catch (e) { ERR('cancelStop', e); }
    return true;
  }

  function finishTrip() {
    var U = DIM(), T = TB();
    var tr = endTrip();
    if (!tr) return;
    var d = tr.dest;
    try {
      var g = d.space ? null : gTop(d.x, d.z);
      var ly = d.space ? d.y : (g !== null ? g + 1 : d.y);
      T.place(d.x, ly, d.z);
      U.extPos.x = d.x; U.extPos.y = ly; U.extPos.z = d.z;
    } catch (e) { ERR('finishPlace', e); }
    S8.tripsLanded++;
    U.trips = (U.trips || 0) + 1;
    S8.log.push({ ev: 'land', label: d.label, secs: Math.round(tr.total * 10) / 10, err: Math.round(Math.hypot(T.S.x - d.x, T.S.z - d.z) * 10) / 10 });
    try { U.flying = false; U.spinning = false; U.flySpeed = 0; U.flyRoll = 0; U.flyPitch = 0; } catch (_) {}
    try {
      if (T.parts && T.parts.all) { T.parts.all.visible = true; T.parts.all.rotation.set(0, 0, 0); }
      var hud = document.getElementById('tardisFlyHud347');
      // let 347 settle the landing properly (player steps out in front of the doors, audio, HUD)
      U.flying = true;
      U.stopFly(true);
      if (hud) hud.style.display = 'none';
    } catch (e) { ERR('finishStop', e); }
    callAud('playMaterialize');
    say('TARDIS landed at ' + d.label + '! Walk out the doors.');
    try { if (WIN.__dynamicStream345 && typeof WIN.__dynamicStream345.onTeleport === 'function') WIN.__dynamicStream345.onTeleport('tardis-trip-land'); } catch (_) {}
  }

  function manualTripInput() {
    if (K.fwd || K.back || K.left || K.right || K.up || K.down) return true;
    var tj = touchStick();
    if (Math.abs(tj[0]) > 0.35 || Math.abs(tj[1]) > 0.35) return true;
    for (var k in HOLD) if (HOLD[k]) return true;
    try {
      var pads = navigator.getGamepads ? navigator.getGamepads() : null;
      if (pads) for (var i = 0; i < pads.length; i++) { var p = pads[i]; if (p && (Math.abs(p.axes[0] || 0) > 0.4 || Math.abs(p.axes[1] || 0) > 0.4)) return true; }
    } catch (_) {}
    return false;
  }

  function placeBox(T, U, nx, ny, nz) {
    T.place(nx, ny, nz);
    U.extPos.x = nx; U.extPos.y = ny; U.extPos.z = nz;
    P.x = nx; P.y = ny + 1.4; P.z = nz;
    P.vx = P.vy = P.vz = 0;
    P.yaw = U.flyHeading;
    P.fallTop = null;
  }

  // Spin ONLY the box mesh around its own vertical axis, with a slight classic tilt.
  function applyBoxSpin(T, U, dt, fwdAmt, bankRoll, pitch) {
    var target;
    if (U.spinning) target = 6.4;                               // manual Spin toggle = faster spin
    else if (fwdAmt > 0.08) target = 1.1 + 3.4 * Math.min(1, fwdAmt); // automatic while flying forward
    else target = 0;                                            // hovering: settle, gentle sway
    S8.spinRate = approach(S8.spinRate, target, target > S8.spinRate ? 2.2 : 1.6, dt);
    S8.spinAngle = wrap(S8.spinAngle + S8.spinRate * dt);
    var sway = (S8.spinRate < 0.6) ? 1 : 0.35;
    var tnow = performance.now() * 0.001;
    var tx = (pitch || 0) * 0.6 + 0.05 * sway * Math.sin(tnow * 1.3) + 0.10 * Math.min(1, S8.spinRate / 3) * Math.sin(S8.spinAngle * 0.5);
    var tz = (bankRoll || 0) + 0.04 * sway * Math.cos(tnow * 1.1) + 0.10 * Math.min(1, S8.spinRate / 3) * Math.cos(S8.spinAngle * 0.5);
    if (T.parts && T.parts.all) {
      T.parts.all.visible = (U.flyView === 'chase');
      T.parts.all.rotation.set(tx, S8.spinAngle, tz);
    }
  }

  function stepTrip(dt) {
    var U = DIM(), T = TB(), tr = S8.trip;
    if (!U || !T || !T.S || !T.S.on) { endTrip(); return; }
    if (!U.flying) { endTrip(); return; }
    if (U.inVortex) { endTrip(); return; }
    tr.t += dt; tr.total += dt;
    if (tr.t > 0.6 && manualTripInput()) { cancelTrip('manual'); return; }

    var d = tr.dest;
    var x = T.S.x, y = T.S.y, z = T.S.z;
    var dx = d.x - x, dz = d.z - z;
    var dist = Math.hypot(dx, dz);
    var ux = dist > 0.001 ? dx / dist : 0, uz = dist > 0.001 ? dz / dist : 0;

    // Desired cruise height: clear terrain here, ahead, and at the destination
    var here = gTop(x, z), ahead = terrainAhead(x, z, ux, uz, Math.min(48, Math.max(12, tr.speed * 1.2))), there = d.space ? null : gTop(d.x, d.z);
    var top = Math.max(here === null ? -1e9 : here, ahead === null ? -1e9 : ahead, there === null ? -1e9 : there);
    if (top < -1e8) top = y - 1;
    var cruiseY = d.space ? d.y : Math.max(top + 1 + 26, Math.min(y, top + 60));
    if (d.space) cruiseY = Math.max(y, Math.min(d.y, y + 80));
    tr.cruiseY = cruiseY;

    var nx = x, ny = y, nz = z;
    if (tr.phase === 'takeoff') {
      var climbTarget = d.space ? Math.max(cruiseY, y + 20) : cruiseY;
      tr.vy = approach(tr.vy, 24, 3.5, dt);
      ny = y + tr.vy * dt;
      // drift slightly toward target while climbing
      if (dist > 2 && ny > y) { nx += ux * Math.min(6, tr.speed + 4) * dt * 0.5; nz += uz * Math.min(6, tr.speed + 4) * dt * 0.5; }
      if (ny >= climbTarget - 1.5 || tr.t > 4.5) { tr.phase = 'cruise'; tr.t = 0; }
      if (dist < 3 && !d.space) { tr.phase = 'descend'; tr.t = 0; }
    }
    if (tr.phase === 'cruise') {
      var slow = clamp(dist / 40, 0.25, 1);
      tr.speed = approach(tr.speed, tr.cruise * slow, 1.6, dt);
      var step = Math.min(dist, tr.speed * dt);
      nx = x + ux * step; nz = z + uz * step;
      ny = approach(y, cruiseY, 1.8, dt);
      // keep above terrain directly below
      var g = gTop(nx, nz);
      if (g !== null && ny < g + 1 + 8) ny = g + 1 + 8;
      U.flyHeading = approachAngle(U.flyHeading, Math.atan2(-ux, -uz), 3.0, dt);
      if (Math.hypot(d.x - nx, d.z - nz) < 2.5) { tr.phase = 'descend'; tr.t = 0; }
      if (tr.t > 60) { tr.phase = 'descend'; tr.t = 0; }
    } else if (tr.phase === 'descend') {
      // glide onto the exact spot
      nx = approach(x, d.x, 2.2, dt); nz = approach(z, d.z, 2.2, dt);
      var g2 = d.space ? null : gTop(d.x, d.z);
      var landY = d.space ? d.y : (g2 !== null ? g2 + 1 : d.y);
      var horiz = Math.hypot(d.x - nx, d.z - nz);
      var wantY = horiz > 3 ? Math.max(landY + 4, Math.min(y, landY + 4 + horiz)) : landY;
      ny = approach(y, wantY, horiz > 3 ? 1.6 : 2.0, dt);
      var gg = gTop(nx, nz);
      if (gg !== null && !d.space && ny < gg + 1) ny = gg + 1;
      tr.speed = approach(tr.speed, 0, 2, dt);
      if (horiz < 0.6 && Math.abs(ny - landY) < 0.35) { finishTrip(); return; }
      if (tr.t > 14) { finishTrip(); return; }
    }

    // keep inside world bounds
    try { nx = clamp(nx, 2, W - 2); nz = clamp(nz, 2, D - 2); } catch (_) {}
    ny = clamp(ny, 2, 900);
    placeBox(T, U, nx, ny, nz);

    // gentle forward tilt while cruising; spin only the mesh
    var fwdAmt = tr.phase === 'cruise' ? clamp(tr.speed / Math.max(1, tr.cruise), 0, 1) : 0.35;
    var pitch = tr.phase === 'cruise' ? -0.12 : (tr.phase === 'descend' ? 0.05 : 0.02);
    applyBoxSpin(T, U, dt, Math.max(fwdAmt, 0.3), 0, pitch);
    tr.maxSpin = Math.max(tr.maxSpin, S8.spinRate);

    // flight loop intensity follows speed
    if (tr.total - (tr._audT || 0) > 0.5) { tr._audT = tr.total; callAud('setFlightLoop', true, clamp(0.35 + tr.speed / 160, 0.35, 1)); }

    // HUD pill (throttled text updates)
    var now = performance.now();
    if (now - tr.lastUi > 150) {
      tr.lastUi = now;
      var left = Math.round(Math.hypot(d.x - nx, d.z - nz));
      var verb = tr.phase === 'takeoff' ? 'Lifting off to ' : (tr.phase === 'descend' ? 'Landing at ' : 'Flying to ');
      showPill(verb + d.label + ' - ' + left + 'm');
      var hud = document.getElementById('tardisFlyHud347');
      if (hud && hud.style.display !== 'block') hud.style.display = 'block';
      var aLbl = document.getElementById('tardisAltLbl347');
      if (aLbl) aLbl.textContent = 'ALT ' + Math.round(ny);
      var mLbl = document.getElementById('tardisModeLbl347');
      if (mLbl && mLbl.textContent !== 'TARDIS AUTO-FLY TRIP') mLbl.textContent = 'TARDIS AUTO-FLY TRIP';
    }
    S8.frames++;
  }
  function approachAngle(cur, target, rate, dt) { return cur + wrap(target - cur) * (1 - Math.exp(-rate * dt)); }

  /* ---------- Manual flight ---------- */
  var K = { fwd: 0, back: 0, left: 0, right: 0, up: 0, down: 0, boost: 0 };
  var HOLD = { up: 0, down: 0, boost: 0 };
  function clearTripHold() { HOLD.up = 0; HOLD.down = 0; HOLD.boost = 0; }
  WIN.addEventListener('blur', clearTripHold);
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearTripHold(); });
  WIN.addEventListener('keydown', function (e) {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') K.fwd = 1;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') K.back = 1;
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') K.left = 1;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') K.right = 1;
    else if (e.code === 'Space') K.up = 1;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') K.down = 1;
    else if (e.code === 'KeyE' || e.code === 'KeyF') K.boost = 1;
  }, true);
  WIN.addEventListener('keyup', function (e) {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') K.fwd = 0;
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') K.back = 0;
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') K.left = 0;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') K.right = 0;
    else if (e.code === 'Space') K.up = 0;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') K.down = 0;
    else if (e.code === 'KeyE' || e.code === 'KeyF') K.boost = 0;
  }, true);
  WIN.addEventListener('blur', function () { for (var k in K) K[k] = 0; });

  var lookDrag = 0;
  (function bindLook() {
    var lz = null, lid = null, lx = 0;
    function init() {
      lz = document.getElementById('lookZone');
      if (!lz) { setTimeout(init, 500); return; }
      lz.addEventListener('pointerdown', function (e) { lid = e.pointerId; lx = e.clientX; }, true);
      lz.addEventListener('pointermove', function (e) {
        if (lid === null || e.pointerId !== lid) return;
        var U = DIM();
        if (U && U.flying && !U.inVortex && U.flyView === 'chase') lookDrag -= (e.clientX - lx) * 0.0042;
        lx = e.clientX;
      }, true);
      var end = function (e) { if (e.pointerId === lid) lid = null; };
      lz.addEventListener('pointerup', end, true);
      lz.addEventListener('pointercancel', end, true);
    }
    init();
  })();

  function bindHudHolds() {
    var hud = document.getElementById('tardisFlyHud347');
    if (!hud || hud.__tt348) return !!hud;
    hud.__tt348 = 1;
    var bs = hud.querySelectorAll('button[data-act]');
    for (var i = 0; i < bs.length; i++) {
      (function (b) {
        var a = b.getAttribute('data-act');
        if (a !== 'up' && a !== 'down' && a !== 'boost') return;
        var on = function () { HOLD[a] = 1; };
        var off = function () { HOLD[a] = 0; };
        b.addEventListener('pointerdown', function (e) { on(); try { if (e && e.pointerId != null && b.setPointerCapture) b.setPointerCapture(e.pointerId); } catch (_) {} }, true);
        b.addEventListener('pointerup', off, true);
        b.addEventListener('pointercancel', off, true);
        b.addEventListener('pointerleave', off, true);
        b.addEventListener('lostpointercapture', off, true);
      })(bs[i]);
    }
    return true;
  }

  function touchStick() {
    var x = 0, y = 0;
    try { if (typeof tjx === 'number') { x = tjx; y = tjy; } } catch (_) {}
    if (Math.abs(x) < 0.08) x = 0;
    if (Math.abs(y) < 0.08) y = 0;
    return [clamp(x, -1, 1), clamp(y, -1, 1)];
  }

  var M = { vf: 0, vy: 0, vs: 0, turnSm: 0, yawSeen: null, wasFlying: false, extYaw0: 0 };

  // Chase camera direction (where the pilot is looking from behind the box)
  function camHeading(U) {
    try {
      var T = TB();
      var dx = T.S.x - camera.position.x, dz = T.S.z - camera.position.z;
      if (Math.hypot(dx, dz) > 0.5) return Math.atan2(-dx, -dz);
    } catch (_) {}
    return U.flyHeading;
  }

  function stepManual(dt) {
    var U = DIM(), T = TB();
    if (!U || !T || !T.S || !T.S.on) return false;
    var pad = null;
    try { var pads = navigator.getGamepads ? navigator.getGamepads() : null; if (pads) for (var i = 0; i < pads.length; i++) if (pads[i]) { pad = pads[i]; break; } } catch (_) {}
    var ax = function (n) { var v = pad ? (pad.axes[n] || 0) : 0; return Math.abs(v) > 0.16 ? v : 0; };
    var bt = function (n) { return (pad && pad.buttons[n] && pad.buttons[n].pressed) ? 1 : 0; };
    var tj = touchStick();

    var fwd = clamp((K.fwd - K.back) - tj[1] - ax(1), -1, 1);
    var turn = clamp((K.left - K.right) - tj[0] - ax(0), -1, 1); // + = turn left
    var up = clamp((K.up - K.down) + (HOLD.up - HOLD.down) + bt(0) - bt(1) + (bt(12) - bt(13)), -1, 1);
    var boost = (K.boost || HOLD.boost || bt(10) || bt(7) || bt(5)) ? 1 : 0;
    U.boosting = !!boost;

    // Camera-relative steering: if the pilot swipes the look view, ease heading toward where the camera looks
    if (U.flyView === 'chase') {
      var ch = camHeading(U);
      if (lookDrag) {
        U.flyHeading += lookDrag * Math.min(1, dt * 10);
        lookDrag *= Math.max(0, 1 - dt * 10);
        if (Math.abs(lookDrag) < 0.0005) lookDrag = 0;
      }
      var diff = wrap(ch - U.flyHeading); // camera trails heading; kept for reference only
      void diff;
    } else {
      // cockpit: looking around turns the nose
      try { var dy = wrap(P.yaw - U.flyHeading); if (Math.abs(dy) > 0.01 && Math.abs(dy) < 1.2) U.flyHeading += dy; } catch (_) {}
    }

    M.turnSm = approach(M.turnSm, turn, 9, dt);
    U.flyHeading += M.turnSm * dt * 1.9;

    // smooth speed: responsive but no snapping; gentle glide to stop on release
    var alt = T.S.y - (typeof SEA !== 'undefined' ? SEA : 30);
    var base = (alt > 350 ? 68 : alt > 90 ? 34 : 22) * (boost ? 2.0 : 1);
    var targetF = fwd * base * (fwd < 0 ? 0.55 : 1);
    var rate = (Math.abs(targetF) > Math.abs(M.vf) && Math.sign(targetF) === Math.sign(M.vf || targetF)) ? 2.6 : 3.4;
    M.vf = approach(M.vf, targetF, rate, dt);
    if (Math.abs(M.vf) < 0.05 && !fwd) M.vf = 0;
    // slight strafe with sideways stick for fine positioning
    var strafeT = 0;

    var targetV = up * (alt > 350 ? 32 : 14) * (boost ? 1.5 : 1);
    M.vy = approach(M.vy, targetV, up ? 4.5 : 6.0, dt); // hover holds altitude: no gravity fight
    if (!up && Math.abs(M.vy) < 0.05) M.vy = 0;

    var h = U.flyHeading;
    var vx = -Math.sin(h) * M.vf + Math.cos(h) * strafeT;
    var vz = -Math.cos(h) * M.vf - Math.sin(h) * strafeT;
    var nx = T.S.x + vx * dt, nz = T.S.z + vz * dt;
    var ny = clamp(T.S.y + M.vy * dt, 2, 900);
    try { nx = clamp(nx, 2, W - 2); nz = clamp(nz, 2, D - 2); } catch (_) {}
    try {
      if (ny < SPACE_Y) {
        var g = gTop(nx, nz);
        if (g !== null && ny < g + 1) { ny = g + 1; if (M.vy < 0) M.vy = 0; }
      }
    } catch (_) {}
    placeBox(T, U, nx, ny, nz);

    // banking into turns + nose tilt when flying forward
    var spdN = clamp(Math.abs(M.vf) / Math.max(1, base), 0, 1);
    var targetRoll = -M.turnSm * 0.32 * (0.4 + 0.6 * spdN);
    var targetPitch = clamp(-fwd * 0.16 * (0.3 + 0.7 * spdN) + up * 0.12, -0.4, 0.4);
    U.flyRoll = approach(U.flyRoll || 0, targetRoll, 5, dt);
    U.flyPitch = approach(U.flyPitch || 0, targetPitch, 4.5, dt);
    U.steerX = approach(U.steerX || 0, -M.turnSm, 8, dt);
    U.steerY = approach(U.steerY || 0, fwd, 8, dt);
    U.flySpeed = M.vf;

    var fwdAmt = M.vf > 0.6 ? clamp(M.vf / Math.max(1, base), 0.15, 1) * (boost ? 1.15 : 1) : 0;
    applyBoxSpin(T, U, dt, fwdAmt, U.flyRoll, U.flyPitch);

    if (T.lamp && T.lamp.material && T.lamp.material.color) {
      try { var lp = 0.62 + 0.35 * Math.sin(performance.now() * (S8.spinRate > 0.5 ? 0.016 : 0.008)); T.lamp.material.color.setHSL(0.12, 1.0, lp); } catch (_) {}
    }
    // Space portal entry kept working
    try {
      if (ny > 260 && U.enterVortex) {
        var dp = Math.hypot(nx - 60, ny - 520, nz - (-90));
        if (dp < 18) { U.enterVortex(); return true; }
      }
    } catch (_) {}
    callAud('setFlightLoop', true, Math.min(1, 0.28 + Math.abs(M.vf) / 55 + (S8.spinRate > 0.5 ? 0.3 : 0)));
    try {
      if (typeof worldModel !== 'undefined' && worldModel) worldModel.visible = false;
      if (typeof hand !== 'undefined' && hand) hand.visible = false;
    } catch (_) {}
    S8.manualFrames++;
    if ((S8.manualFrames & 7) === 0) {
      var hud = document.getElementById('tardisFlyHud347');
      if (hud && hud.style.display !== 'block') hud.style.display = 'block';
      var aLbl = document.getElementById('tardisAltLbl347');
      if (aLbl) aLbl.textContent = 'ALT ' + Math.round(ny);
    }
    return true;
  }

  /* ---------- Hook ---------- */
  var hooked = false;
  function hook() {
    var U = DIM();
    if (!U || !U.on || !U._hooked || typeof updatePlayer !== 'function' || !TB()) { setTimeout(hook, 150); return; }
    if (hooked) return;
    hooked = true;
    S8.on = 1;
    var prev = updatePlayer;
    updatePlayer = function (dt) {
      var stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      try {
        // Real elapsed time (capped) so flight keeps its pace even when frames run slow
        var nowMs = performance.now();
        var realDt = S8._lastMs ? (nowMs - S8._lastMs) / 1000 : stepDt;
        S8._lastMs = nowMs;
        var tripDt = Math.min(0.25, Math.max(stepDt, realDt));
        if (S8.trip) {
          if (U.flying && !U.inVortex) { stepTrip(tripDt); return; }
          endTrip();
        } else if (U.flying && !U.inVortex) {
          if (!M.wasFlying) { M.wasFlying = true; M.vf = 0; M.vy = 0; bindHudHolds(); }
          if (stepManual(tripDt)) return;
        } else if (M.wasFlying) {
          M.wasFlying = false;
          S8.spinRate = 0;
        }
      } catch (e) { ERR('frame', e); }
      return prev.apply(this, arguments);
    };
    var tries = 0;
    (function w() { if (watchPicker() || tries++ > 80) return; setTimeout(w, 250); })();
  }
  setTimeout(hook, 200);

  /* Public API (tests / other crew) */
  S8.startTrip = function (x, y, z, label) { return startTrip({ x: x, y: y, z: z, label: label || 'Destination', space: false }); };
  S8.startTripByLabel = startTripByLabel;
  S8.cancel = cancelTrip;
  S8.resolveDest = resolveDest;
  S8.setMode = setMode;
  S8.state = function () {
    var U = DIM(), T = TB(), tr = S8.trip;
    var box = T && T.parts && T.parts.all;
    return {
      on: S8.on, mode: S8.mode,
      trip: tr ? { label: tr.dest.label, phase: tr.phase, dest: { x: tr.dest.x, y: tr.dest.y, z: tr.dest.z }, total: tr.total, speed: tr.speed, cruise: tr.cruise } : null,
      flying: !!(U && U.flying), inside: !!(U && U.active),
      pos: T && T.S ? { x: T.S.x, y: T.S.y, z: T.S.z } : null,
      heading: U ? U.flyHeading : null,
      playerYaw: (typeof P !== 'undefined') ? P.yaw : null,
      boxRotY: box ? box.rotation.y : null, boxRotX: box ? box.rotation.x : null,
      spinRate: S8.spinRate, vf: M.vf, vy: M.vy,
      camPos: (typeof camera !== 'undefined') ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : null,
      counts: { started: S8.tripsStarted, landed: S8.tripsLanded, cancelled: S8.tripsCancelled, takeovers: S8.manualTakeovers },
      log: S8.log.slice(-12), err: S8.err, dimErr: U ? U.err : null
    };
  };
})(typeof window !== 'undefined' ? window : this);
