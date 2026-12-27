
/* GLX-TIME-VORTEX-362: TARDIS A = fly up, B = fly down (touch + gamepad) with an "A Up / B Down" hint,
   plus a real freeroam Time Vortex tunnel out in space. Flying with the tide = blue/cyan/gold + warp boost.
   Flying back against the tide = crimson/amber and slow. Zero extra rAF loops, zero dynamic lights.
   Off-switch: ?noTimeVortex362=1 | window.__noTimeVortex362 | localStorage.glen_notimevortex362 = '1' */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__timeVortex362) return;
  function isOff() {
    try { if (WIN.__noTimeVortex362) return true; } catch (_) {}
    try {
      var q = new URLSearchParams((WIN.location && WIN.location.search) || '');
      var v = q.get('noTimeVortex362'); if (v === null) v = q.get('notimevortex362');
      if (v !== null && v !== '0' && v !== 'false') return true;
    } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_notimevortex362') === '1') return true; } catch (_) {}
    return false;
  }
  var S = WIN.__timeVortex362 = {
    on: 0, off: 0, built: 0, frames: 0, err: null,
    touchA: 0, touchB: 0, abUp: 0, hintShown: 0,
    inside: 0, tide: 0, reverse: 0, boost: 1, speed: 0, fwdSpeed: 0,
    inVortexFrames: 0, redirected: 0, drawCalls: 0, distToMouth: null
  };
  if (isOff()) { S.off = 1; return; }
  function ERR(w, e) { if (!S.err) S.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 200); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function approach(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); }
  function DIM() { return WIN.__tardisDim347 || null; }
  function TB() { return WIN.__tbox || null; }

  /* ---------------- Touch A / B tracking (observe only, never swallows the press) ---------------- */
  function bindBtn(id, key) {
    var b = document.getElementById(id);
    if (!b || b.__tv362) return !!b;
    b.__tv362 = 1;
    var on = function () { S[key] = 1; };
    var off = function () { S[key] = 0; };
    b.addEventListener('pointerdown', on, true);
    ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, off, true); });
    return true;
  }
  function bindAll() { bindBtn('bJump', 'touchA'); bindBtn('bB', 'touchB'); }
  WIN.addEventListener('pointerup', function () { S.touchA = 0; S.touchB = 0; }, true);
  WIN.addEventListener('blur', function () { S.touchA = 0; S.touchB = 0; });
  document.addEventListener('visibilitychange', function () { S.touchA = 0; S.touchB = 0; });

  /* ---------------- HUD hint ---------------- */
  var hint = null, cue = null;
  function ensureHud() {
    if (hint || !document.body) return;
    var st = document.createElement('style');
    st.textContent = '#tv362Hint{position:fixed;left:50%;transform:translateX(-50%);top:calc(100px + env(safe-area-inset-top,0px));z-index:23;pointer-events:none;display:none;' +
      'font:700 12px/1.2 sans-serif;letter-spacing:.5px;color:#fff4cf;background:rgba(10,18,48,.72);border:1.5px solid #e0b34c;border-radius:12px;padding:4px 10px;white-space:nowrap}' +
      '#tv362Hint b{color:#7dff8a}#tv362Hint i{color:#ff7a70;font-style:normal}' +
      '#tv362Hint.warp{border-color:#6fe3ff;color:#dff8ff}#tv362Hint.rev{border-color:#ff4433;color:#ffd9c8;background:rgba(60,8,8,.75)}' +
      '#tv362Cue{position:fixed;z-index:22;pointer-events:none;display:none;font:700 11px/1 sans-serif;color:#bff4ff;text-shadow:0 0 6px #2aa8ff,0 1px 2px #000;white-space:nowrap}' +
      '#tv362Cue span{display:inline-block;margin-right:4px;color:#ffe08a}';
    document.head.appendChild(st);
    hint = document.createElement('div'); hint.id = 'tv362Hint';
    hint.innerHTML = '<b>A</b> Up&nbsp;&nbsp;/&nbsp;&nbsp;<i>B</i> Down';
    document.body.appendChild(hint);
    cue = document.createElement('div'); cue.id = 'tv362Cue';
    cue.innerHTML = '<span>&#10148;</span>Time Vortex';
    document.body.appendChild(cue);
  }

  /* ---------------- Vortex tunnel geometry ---------------- */
  var SPACE_FAR = 1100;
  function spaceView() {
    try {
      var U = DIM();
      if (U && (U.inVortex || U.active)) return false;
      var y = (typeof camera !== 'undefined' && camera) ? camera.position.y : 0;
      var T = TB();
      if (T && T.S && T.S.on && U && U.flying) y = Math.max(y, T.S.y);
      return y > 300;
    } catch (_) { return false; }
  }
  var THREE = null, group = null, tubeMat = null, glowMat = null, ringMat = null, mouthMat = null;
  var pts = [], tans = [], LEN = 0;
  var RADIUS = 24, SAMPLES = 96;
  var MOUTH = { x: 165, y: 522, z: 34 };
  var clock = 0, tideMix = 0, boostMix = 0;

  function buildCurvePoints() {
    // Long curving tunnel: starts at the mouth, sweeps right then left, gently rising and dipping.
    var ctrl = [
      [0, 0, 0], [70, 4, 24], [140, 12, 46], [215, 6, 52], [290, -6, 36], [360, -2, 12], [420, 4, -6]
    ];
    var v = ctrl.map(function (c) { return new THREE.Vector3(MOUTH.x + c[0], MOUTH.y + c[1], MOUTH.z + c[2]); });
    return new THREE.CatmullRomCurve3(v, false, 'centripetal', 0.5);
  }

  function glowTexture(inner) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(64, 64, inner ? 30 : 4, 64, 64, 64);
    if (inner) { grd.addColorStop(0, 'rgba(120,220,255,0)'); grd.addColorStop(0.7, 'rgba(120,220,255,0.55)'); grd.addColorStop(0.9, 'rgba(255,220,120,0.95)'); grd.addColorStop(1, 'rgba(255,200,90,0)'); }
    else { grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(150,230,255,0.85)'); grd.addColorStop(0.6, 'rgba(60,120,255,0.35)'); grd.addColorStop(1, 'rgba(20,40,160,0)'); }
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); return t;
  }

  var VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  var FRAG = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'uniform float uTime; uniform float uTide; uniform float uBoost;',
    'void main(){',
    '  float u = vUv.x; float t = vUv.y;',
    '  float flow = uTime * (0.35 + 0.9 * uBoost);',
    '  float s1 = sin((u * 6.2831 * 5.0) + t * 38.0 - flow * 6.0);',
    '  float s2 = sin((u * 6.2831 * 9.0) - t * 61.0 - flow * 9.0 + 1.7);',
    '  float s3 = sin((u * 6.2831 * 2.0) + t * 17.0 - flow * 3.0 + 0.6);',
    '  float rib1 = smoothstep(0.55, 0.98, s1);',
    '  float rib2 = smoothstep(0.62, 0.99, s2);',
    '  float rib3 = smoothstep(0.35, 0.95, s3);',
    '  float rings = pow(0.5 + 0.5 * sin(t * 6.2831 * 46.0 - flow * 14.0), 10.0);',
    '  float streak = pow(0.5 + 0.5 * sin(u * 6.2831 * 23.0 + t * 9.0 - flow * 20.0), 18.0) * uBoost;',
    '  vec3 deepB = vec3(0.03, 0.07, 0.32);',
    '  vec3 blue  = vec3(0.08, 0.32, 0.95);',
    '  vec3 cyan  = vec3(0.20, 0.90, 1.00);',
    '  vec3 viol  = vec3(0.55, 0.25, 1.00);',
    '  vec3 gold  = vec3(1.00, 0.78, 0.28);',
    '  vec3 colF = deepB + blue * (0.55 + 0.45 * rib3);',
    '  colF = mix(colF, viol, rib3 * 0.45);',
    '  colF = mix(colF, cyan, rib1);',
    '  colF = mix(colF, gold, rib2 * 0.85);',
    '  colF += cyan * rings * 0.9 + gold * rings * 0.35;',
    '  colF += vec3(0.8, 0.95, 1.0) * streak * 1.2;',
    '  vec3 deepR = vec3(0.22, 0.01, 0.03);',
    '  vec3 red   = vec3(0.80, 0.07, 0.13);',
    '  vec3 crim  = vec3(1.00, 0.13, 0.20);',
    '  vec3 amber = vec3(1.00, 0.33, 0.13);',
    '  vec3 colR = deepR + red * (0.6 + 0.4 * rib3);',
    '  colR = mix(colR, crim, rib1);',
    '  colR = mix(colR, amber, rib2 * 0.9);',
    '  colR += amber * rings * 1.0 + crim * rings * 0.4;',
    '  colR += vec3(1.0, 0.7, 0.4) * streak * 0.8;',
    '  vec3 col = mix(colF, colR, uTide);',
    '  float ends = smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.97, t);',
    '  col *= 0.85 + 0.35 * ends;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function build() {
    THREE = WIN.THREE;
    if (!THREE || typeof scene === 'undefined' || !scene) return false;
    if (group) return true;
    try {
      group = new THREE.Group(); group.name = 'glx_tardis_time_vortex_362';
      // Phone prop trim hides scene groups whose own position is >40m from the camera.
      // This tunnel is built in world space, so the group sits at the origin and was being hidden every frame.
      group.userData.__zl348Keep = true;
      group.userData.__dcR = 220;
      var curve = buildCurvePoints();
      LEN = curve.getLength();
      pts = []; tans = [];
      for (var i = 0; i <= SAMPLES; i++) {
        pts.push(curve.getPointAt(i / SAMPLES));
        tans.push(curve.getTangentAt(i / SAMPLES).normalize());
      }
      tubeMat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uTide: { value: 0 }, uBoost: { value: 0 } },
        fog: false, depthWrite: true
      });
      var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 180, RADIUS, 28, false), tubeMat);
      tube.name = 'tv362Tube'; tube.frustumCulled = false;
      group.add(tube);

      // Swirling energy rings merged into one mesh
      var ringGeos = [];
      var N = 26;
      for (var r = 0; r < N; r++) {
        var tt = (r + 0.5) / N;
        var p = curve.getPointAt(tt), tg = curve.getTangentAt(tt).normalize();
        var g = new THREE.TorusGeometry(RADIUS * 0.93, 0.55 + (r % 3) * 0.25, 6, 30);
        var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg);
        var mtx = new THREE.Matrix4();
        if (mtx.makeRotationFromQuaternion) mtx.makeRotationFromQuaternion(q); else mtx.makeRotationFromQuaternion = null;
        mtx.setPosition(p);
        if (g.applyMatrix4) g.applyMatrix4(mtx); else g.applyMatrix(mtx);
        ringGeos.push(g);
      }
      var merged = mergeGeos(ringGeos);
      ringMat = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      if (merged) { var rings = new THREE.Mesh(merged, ringMat); rings.name = 'tv362Rings'; rings.frustumCulled = false; group.add(rings); }

      // Glowing entrance mouth: bright core disc + swirl ring, facing back toward space spawn
      var m0 = pts[0], t0 = tans[0];
      var mouthQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t0.clone().negate());
      mouthMat = new THREE.MeshBasicMaterial({ map: glowTexture(false), color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      var mouth = new THREE.Mesh(new THREE.CircleGeometry(RADIUS * 1.05, 36), mouthMat);
      mouth.quaternion.copy(mouthQ); mouth.position.copy(m0).addScaledVector(t0, -1.5);
      mouth.name = 'tv362Mouth'; mouth.frustumCulled = false;
      var mouthGeo = mouth.geometry;
      glowMat = new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      var lip = new THREE.Mesh(new THREE.TorusGeometry(RADIUS * 1.08, 2.2, 8, 44), glowMat);
      lip.quaternion.copy(mouthQ); lip.position.copy(m0);
      lip.name = 'tv362Lip'; lip.frustumCulled = false;
      group.add(lip);
      // far end glow so the exit reads too
      var mE = pts[SAMPLES], tE = tans[SAMPLES];
      var endQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tE);
      var endM = new THREE.Mesh(new THREE.CircleGeometry(RADIUS * 1.0, 32), mouthMat);
      endM.quaternion.copy(endQ); endM.position.copy(mE).addScaledVector(tE, 1.5); endM.frustumCulled = false;
      mouth.updateMatrix(); endM.updateMatrix();
      var mg1 = mouthGeo.clone().applyMatrix4 ? mouthGeo.clone().applyMatrix4(mouth.matrix) : mouthGeo.clone().applyMatrix(mouth.matrix);
      var mg2 = endM.geometry.clone().applyMatrix4 ? endM.geometry.clone().applyMatrix4(endM.matrix) : endM.geometry.clone().applyMatrix(endM.matrix);
      var mouths = new THREE.Mesh(mergeGeos([mg1, mg2]), mouthMat);
      mouths.name = 'tv362Mouths'; mouths.frustumCulled = false;
      group.add(mouths);

      scene.add(group);
      S.built = 1; S.length = Math.round(LEN);
      S.drawCalls = group.children.length;
      return true;
    } catch (e) { ERR('build', e); return false; }
  }
  function mergeGeos(list) {
    try {
      if (THREE.BufferGeometryUtils && THREE.BufferGeometryUtils.mergeBufferGeometries) return THREE.BufferGeometryUtils.mergeBufferGeometries(list, false);
    } catch (_) {}
    // manual merge of non-indexed copies
    var pos = [], nor = [], uv = [];
    for (var i = 0; i < list.length; i++) {
      var g = list[i].index ? list[i].toNonIndexed() : list[i];
      pos.push.apply(pos, Array.prototype.slice.call(g.attributes.position.array));
      nor.push.apply(nor, Array.prototype.slice.call(g.attributes.normal.array));
      uv.push.apply(uv, Array.prototype.slice.call(g.attributes.uv.array));
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return out;
  }

  /* ---------------- Tunnel corridor test ---------------- */
  var near = { d: 1e9, i: 0, t: 0, px: 0, py: 0, pz: 0 };
  function closest(x, y, z) {
    var best = 1e18, bi = 0, bt = 0, bx = 0, by = 0, bz = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      var L2 = dx * dx + dy * dy + dz * dz;
      var u = L2 > 0 ? ((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / L2 : 0;
      u = clamp(u, 0, 1);
      var px = a.x + dx * u, py = a.y + dy * u, pz = a.z + dz * u;
      var d2 = (x - px) * (x - px) + (y - py) * (y - py) + (z - pz) * (z - pz);
      if (d2 < best) { best = d2; bi = i; bt = u; bx = px; by = py; bz = pz; }
    }
    near.d = Math.sqrt(best); near.i = bi; near.t = bt; near.px = bx; near.py = by; near.pz = bz;
    var ta = tans[bi], tb = tans[Math.min(bi + 1, tans.length - 1)];
    near.tx = ta.x + (tb.x - ta.x) * bt; near.ty = ta.y + (tb.y - ta.y) * bt; near.tz = ta.z + (tb.z - ta.z) * bt;
    var tl = Math.hypot(near.tx, near.ty, near.tz) || 1; near.tx /= tl; near.ty /= tl; near.tz /= tl;
    return near;
  }

  /* ---------------- Redirect old teleport-vortex entry to the real tunnel ---------------- */
  var redirectedFn = null;
  function mouthApproach() {
    var T = TB(), U = DIM();
    if (!T || !T.S || !pts.length) return false;
    var m = pts[0], t = tans[0];
    try { if (U && U.inVortex && typeof U.exitVortex === 'function') { U.inVortex = false; } } catch (_) {}
    try { if (U && U.active && typeof U.exit === 'function') U.exit(); } catch (_) {}
    T.place(m.x - t.x * 70, m.y - t.y * 70, m.z - t.z * 70);
    try { if (U) { U.flying = true; U.flyHeading = Math.atan2(-t.x, -t.z); } } catch (_) {}
    try { if (U && typeof U.startFly === 'function' && !U.flying) U.startFly('chase'); } catch (_) {}
    try { P.x = T.S.x; P.y = T.S.y + 1.4; P.z = T.S.z; } catch (_) {}
    S.redirected++;
    return true;
  }
  function installRedirects() {
    var U = DIM();
    if (U && U.enterVortex && !U.enterVortex.__tv362) {
      redirectedFn = function () { return mouthApproach(); };
      redirectedFn.__tv362 = 1;
      U.enterVortex = redirectedFn;
    }
    if (!WIN.__tv362Click) {
      WIN.__tv362Click = 1;
      document.addEventListener('click', function (e) {
        try {
          var b = e.target && e.target.closest && e.target.closest('button');
          if (!b) return;
          var txt = (b.textContent || '');
          if (b.id === 'tardisVortexBtn347' || (/time vortex/i.test(txt) && !/exit/i.test(txt) && b.closest('#tardisConsole347, #tardisFlyHud347, #tardisPrompt347'))) {
            e.preventDefault(); e.stopImmediatePropagation();
            mouthApproach();
          }
        } catch (er) { ERR('click', er); }
      }, true);
      WIN.addEventListener('keydown', function (e) {
        try {
          var U2 = DIM();
          if (e.code === 'KeyT' && U2 && (U2.flying || U2.active) && !U2.inVortex) { e.preventDefault(); e.stopImmediatePropagation(); mouthApproach(); }
        } catch (er) { ERR('key', er); }
      }, true);
    }
  }

  /* ---------------- Frame logic (runs inside the existing updatePlayer path) ---------------- */
  var lastMs = 0, prev = null, baseFov = null, revMix = 0, wasInside = 0;
  function flyingNow() { var U = DIM(); return !!(U && U.flying && !U.inVortex && !U.active); }
  function playerFlying() { try { return typeof flying !== 'undefined' && flying && typeof MODE !== 'undefined' && MODE.fly; } catch (_) { return false; } }

  function before() {
    prev = lastPos;
  }
  var lastPos = null;
  function remember() {
    var T = TB();
    lastPos = (T && T.S) ? { x: T.S.x, y: T.S.y, z: T.S.z } : null;
  }

  function after() {
    var now = performance.now();
    var dt = lastMs ? (now - lastMs) / 1000 : 0.016;
    lastMs = now;
    dt = clamp(dt, 0.001, 0.25);
    clock += dt;
    if (!group) build();
    installRedirects();
    ensureHud();
    bindAll();
    var T = TB(), U = DIM();
    var fly = flyingNow();

    // ---- A / B vertical control for TARDIS flight ----
    var ab = 0;
    if (fly && T && T.S) {
      ab = (S.touchA ? 1 : 0) - (S.touchB ? 1 : 0);
      if (ab) {
        var alt = T.S.y - 30;
        var spd = (alt > 350 ? 32 : 14);
        var ny = clamp(T.S.y + ab * spd * dt, 2, 900);
        try {
          if (ny < 420 && typeof groundTop === 'function') {
            var g = groundTop(Math.floor(T.S.x), Math.floor(T.S.z));
            if (isFinite(g) && ny < g + 1) ny = g + 1;
          }
        } catch (_) {}
        T.S.y = ny;
        try { if (T.parts && T.parts.all) T.parts.all.position.y = ny; } catch (_) {}
        try { P.y = ny + 1.4; } catch (_) {}
        S.abUp = ab;
      } else S.abUp = 0;
    }

    // ---- Vortex corridor ----
    var inside = false, dot = 0, sp = 0;
    if (fly && T && T.S && pts.length) {
      closest(T.S.x, T.S.y, T.S.z);
      inside = near.d < RADIUS - 1.5;
      var dx = 0, dy = 0, dz = 0;
      if (prev) { dx = T.S.x - prev.x; dy = T.S.y - prev.y; dz = T.S.z - prev.z; }
      sp = Math.hypot(dx, dy, dz) / dt;
      var h = U.flyHeading || 0;
      var fx = -Math.sin(h), fz = -Math.cos(h);
      if (sp > 1.5) dot = (dx * near.tx + dy * near.ty + dz * near.tz) / (sp * dt);
      else dot = fx * near.tx + fz * near.tz;
      S.speed = sp;
    }
    S.inside = inside ? 1 : 0;
    if (inside) S.inVortexFrames++;

    var reverse = inside && dot < -0.15;
    revMix = approach(revMix, reverse ? 1 : 0, 3.0, dt);
    S.reverse = revMix;
    S.tide = dot;

    if (inside && prev && T && T.S) {
      var ddx = T.S.x - prev.x, ddy = T.S.y - prev.y, ddz = T.S.z - prev.z;
      // A sudden jump (teleport / placement) is not flight motion: never boost or slow it, or it flings the TARDIS out of the tunnel.
      var jumped = Math.hypot(ddx, ddy, ddz) > 60;
      var along = ddx * near.tx + ddy * near.ty + ddz * near.tz;
      var scale = 1;
      if (along > 0) {
        // with the tide: surge to ~4x
        boostMix = approach(boostMix, 1, 2.2, dt);
        scale = 1 + 3.0 * boostMix;
      } else if (along < 0) {
        // against the tide: slow crawl backwards
        boostMix = approach(boostMix, 0, 4.0, dt);
        var revSpeed = -along / dt;
        var cap = 7;
        scale = 0.32;
        if (revSpeed * scale > cap) scale = cap / revSpeed;
      }
      if (jumped) { scale = 1; boostMix = 0; }
      if (scale !== 1) {
        var nx = prev.x + ddx * scale, nyy = prev.y + ddy * scale, nz = prev.z + ddz * scale;
        // keep inside the tunnel walls when boosted
        closest(nx, nyy, nz);
        var lim = RADIUS - 4;
        if (near.d > lim) {
          var k = lim / near.d;
          nx = near.px + (nx - near.px) * k; nyy = near.py + (nyy - near.py) * k; nz = near.pz + (nz - near.pz) * k;
        }
        try { nx = clamp(nx, 2, W - 2); nz = clamp(nz, 2, D - 2); } catch (_) {}
        nyy = clamp(nyy, 2, 900);
        T.place(nx, nyy, nz);
        try { P.x = nx; P.y = nyy + 1.4; P.z = nz; } catch (_) {}
        S.boost = scale;
        S.fwdSpeed = Math.hypot(nx - prev.x, nyy - prev.y, nz - prev.z) / dt;
      } else { S.boost = 1; S.fwdSpeed = sp; }
    } else {
      boostMix = approach(boostMix, 0, 3.0, dt);
      S.boost = 1;
      S.fwdSpeed = sp;
    }

    // FOV rush
    try {
      if (typeof camera !== 'undefined' && camera) {
        if (baseFov === null) baseFov = camera.fov;
        var want = baseFov + (inside && revMix < 0.5 ? 14 * boostMix : 0) - (inside ? 4 * revMix : 0);
        if (Math.abs(camera.fov - want) > 0.05) { camera.fov = approach(camera.fov, want, 3.5, dt); camera.updateProjectionMatrix(); }
      }
    } catch (_) {}

    // animate vortex (no extra loop)
    if (tubeMat) {
      tideMix = approach(tideMix, revMix, 2.5, dt);
      tubeMat.uniforms.uTime.value = clock;
      tubeMat.uniforms.uTide.value = tideMix;
      tubeMat.uniforms.uBoost.value = inside ? Math.max(boostMix, 0.35) : 0.25;
      S.tideUniform = tideMix;
      var pulse = 0.5 + 0.5 * Math.sin(clock * 2.2);
      if (ringMat) ringMat.color.setRGB(tideMix > 0.5 ? 1.0 : 0.62, tideMix > 0.5 ? 0.45 : 0.94, tideMix > 0.5 ? 0.25 : 1.0);
      if (glowMat) { glowMat.color.setRGB(tideMix > 0.5 ? 1.0 : 1.0, tideMix > 0.5 ? 0.35 : 0.83, tideMix > 0.5 ? 0.18 : 0.42); glowMat.opacity = 0.75 + 0.25 * pulse; }
      if (mouthMat) mouthMat.color.setRGB(tideMix > 0.5 ? 1.0 : 0.85, tideMix > 0.5 ? 0.45 : 0.95, tideMix > 0.5 ? 0.35 : 1.0);
      if (group) group.visible = true;
    }

    // HUD hint + vortex cue
    if (hint) {
      var show = fly;
      hint.style.display = show ? 'block' : 'none';
      S.hintShown = show ? 1 : 0;
      if (show) {
        var label;
        if (inside && revMix > 0.5) label = '<b>A</b> Up&nbsp;/&nbsp;<i>B</i> Down&nbsp;&nbsp;&middot;&nbsp;&nbsp;AGAINST THE TIDE';
        else if (inside) label = '<b>A</b> Up&nbsp;/&nbsp;<i>B</i> Down&nbsp;&nbsp;&middot;&nbsp;&nbsp;VORTEX WARP ' + (S.fwdSpeed || 0).toFixed(0);
        else label = '<b>A</b> Up&nbsp;&nbsp;/&nbsp;&nbsp;<i>B</i> Down';
        if (hint.__l !== label) { hint.innerHTML = label; hint.__l = label; }
        hint.classList.toggle('warp', inside && revMix <= 0.5);
        hint.classList.toggle('rev', inside && revMix > 0.5);
      }
    }
    if (cue) {
      var showCue = false;
      try {
        if (fly && T && T.S && pts.length && !inside && T.S.y > 300 && typeof camera !== 'undefined') {
          var m = pts[0];
          var dist = Math.hypot(m.x - T.S.x, m.y - T.S.y, m.z - T.S.z);
          S.distToMouth = Math.round(dist);
          var v = new THREE.Vector3(m.x, m.y, m.z).project(camera);
          var wpx = WIN.innerWidth, hpx = WIN.innerHeight;
          var sx = (v.x * 0.5 + 0.5) * wpx, sy = (-v.y * 0.5 + 0.5) * hpx;
          var behind = v.z > 1;
          if (behind) { sx = wpx - sx; sy = hpx - sy; }
          var onScreen = !behind && sx > 40 && sx < wpx - 40 && sy > 40 && sy < hpx - 40;
          if (!onScreen) {
            sx = clamp(sx, 60, wpx - 120); sy = clamp(sy, 60, hpx - 90);
            cue.style.left = Math.round(sx) + 'px'; cue.style.top = Math.round(sy) + 'px';
            var ct = 'Time Vortex ' + Math.round(dist) + 'm';
            if (cue.__t !== ct) { cue.lastChild.textContent = ct; cue.__t = ct; }
            showCue = true;
          }
        }
      } catch (_) {}
      cue.style.display = showCue ? 'block' : 'none';
    }
    wasInside = inside ? 1 : 0;
    remember();
    S.frames++;
  }

  var hooked = false;
  function hook() {
    if (hooked) return;
    if (typeof updatePlayer !== 'function' || !DIM() || !TB()) { setTimeout(hook, 200); return; }
    hooked = true; S.on = 1;
    // Drive from the existing render path (no extra rAF loop) so later updatePlayer swaps cannot skip us.
    var R = (typeof renderer !== 'undefined') ? renderer : null;
    if (!R || typeof R.render !== 'function') { hooked = false; setTimeout(hook, 300); return; }
    var prevRender = R.render;
    var busy = 0;
    R.render = function () {
      if (!busy) {
        busy = 1;
        try { before(); } catch (e) { ERR('before', e); }
        try { after(); } catch (e) { ERR('after', e); }
        busy = 0;
      }
      // Phone view distance clips at ~88 blocks; in space open the far plane so the long vortex reads from afar.
      var savedFar = null;
      try {
        var cam = arguments[1];
        if (cam && cam.isPerspectiveCamera && cam === camera && spaceView() && cam.far < SPACE_FAR) {
          savedFar = cam.far; cam.far = SPACE_FAR; cam.updateProjectionMatrix();
        }
      } catch (e) { ERR('far', e); }
      // Vortex warp is ~4x speed, so the smoothed chase camera falls 40-90m behind and the TARDIS shrinks to a dot.
      // While inside the tunnel, keep the chase camera right behind the TARDIS so it stays framed inside the swirl.
      try {
        var U3 = DIM(), T3 = TB();
        if (arguments[1] === camera && S.inside && U3 && U3.flying && U3.flyView === 'chase' && T3 && T3.S) {
          var hh = U3.flyHeading || 0, pp = U3.flyPitch || 0;
          camera.position.set(T3.S.x + Math.sin(hh) * 7.8, T3.S.y + 3.4 - pp * 2.2, T3.S.z + Math.cos(hh) * 7.8);
          camera.lookAt(T3.S.x, T3.S.y + 1.6, T3.S.z);
          camera.updateMatrixWorld();
        }
      } catch (e) { ERR('chase', e); }
      var rr = prevRender.apply(this, arguments);
      if (savedFar !== null) { try { arguments[1].far = savedFar; arguments[1].updateProjectionMatrix(); } catch (_) {} }
      return rr;
    };
  }
  setTimeout(hook, 300);

  S.stats = function () {
    var T = TB();
    return {
      on: S.on, built: S.built, frames: S.frames, err: S.err, drawCalls: S.drawCalls, length: S.length,
      inside: S.inside, reverse: +(+S.reverse).toFixed(3), tide: +(+S.tide).toFixed(3), tideUniform: S.tideUniform != null ? +S.tideUniform.toFixed(3) : null,
      boost: +(+S.boost).toFixed(3), speed: +(+S.speed).toFixed(2), fwdSpeed: +(+S.fwdSpeed).toFixed(2),
      touchA: S.touchA, touchB: S.touchB, hintShown: S.hintShown, redirected: S.redirected, distToMouth: S.distToMouth,
      pos: T && T.S ? { x: +T.S.x.toFixed(2), y: +T.S.y.toFixed(2), z: +T.S.z.toFixed(2) } : null,
      mouth: pts.length ? pts[0].toArray().map(function (n) { return +n.toFixed(1); }) : null,
      end: pts.length ? pts[SAMPLES].toArray().map(function (n) { return +n.toFixed(1); }) : null,
      fov: (typeof camera !== 'undefined' && camera) ? +camera.fov.toFixed(2) : null,
      flying: flyingNow(), playerFlying: playerFlying()
    };
  };
  S.pointAt = function (t) { if (!pts.length) return null; var i = clamp(Math.round(t * SAMPLES), 0, SAMPLES); return { p: pts[i].toArray(), tan: tans[i].toArray() }; };
  S.goToMouth = mouthApproach;
})(typeof window !== 'undefined' ? window : this);
