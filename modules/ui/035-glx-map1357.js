
/* GLX-MAP1357 (t1357): a held map you can actually read.
   Research (Minecraft's held map grows and centres when you look down; Far Cry 2 / Firewatch hold a big, flat
   paper map in front of the camera; most games add a full-screen map on one button) led to three changes:
   1) The sheet is held big, flat and square-on to the camera (no tilt, no perspective skew), about 80% of the
      screen height, nearer than the hand so the hand grips its right edge instead of covering the art.
      FIX1293 still unstashes and seats it; this only supplies the seat numbers (FIX1293 calls __map1357.seat).
   2) The sheet uses a sharp 1200x1648 copy of the painted chart (assets/ui/uk-hand-map-hd.webp) with mipmaps and
      anisotropic filtering, and is only re-uploaded when the castle marks change (MAP1317 used to re-upload the
      chart every frame).
   3) A full-screen map view: LT / right-click / USE with the map in hand (when not aiming at a door, chest, table
      or similar), R3, M, or the "Map" button opens it. Pinch, +/- buttons, wheel, LB/RB or A zoom; drag, sticks,
      D-pad or mouse pan; "Me" re-centres; B, LT, Esc, M or the close button closes it.
   Hands, guns, __fpa, the torch/pick jitter fixes, controller menus and saved settings are not touched.
   Off switch: window.__noMap1357 = 1 (old seat and texture come straight back).
   t1367 (GLX-MAP1367): GPU-composited smooth zoom/pan for the full-screen map, the 3D world paused behind it, and
   engraved castle drawings at every castle's real position (window.__noMap1367 = 1 restores the 1.2.123 view). */
(function map1357(WIN) {
  const U = WIN.__map1357 = {err: null, on: 1, version: 't1357', open: 0, opens: 0, seats: 0, binds: 0, uploads: 0, hdReady: 0, zoom: 1,
    F_LAND: 0.70, F_PORT: 0.58, TOP: 0.80, GRIP: -0.10, TILT: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 260); };
  const T3 = () => (typeof THREE !== 'undefined' && THREE) || WIN.THREE || null;
  const live = () => U.on && !WIN.__noMap1357;
  const MAP_ID = () => { try { return (typeof IT !== 'undefined' && IT.MAP) || 410; } catch (_) { return 410; } };
  const mapHeld = () => { try { return started && !dead && (selId === MAP_ID() || selId === 410) && cnt(selId) > 0 && !(typeof camMode !== 'undefined' && camMode); } catch (_) { return false; } };

  /* ---------- 1) seat ----------
     FIX1279 seats the sheet every frame inside the rig's updateMatrixWorld (the seat you actually see: thumb tip on the
     bottom-left corner, s 0.8, turned to the eye); FIX1293 re-seats afterwards (its numbers only reach measure()).
     Both now ask here. place() keeps FIX1279's pinch (thumb in front, fingers behind) but holds the sheet big and
     square-on, with the thumb on the left frame edge instead of over Wales and Ireland. */
  let PV = null;
  U.place = function (R, plane, cam, thumb) {
    try {
      if (!live() || !R || !plane || !cam || !thumb) return false;
      const THREE = T3(); if (!THREE) return false;
      if (!PV) PV = {O: new THREE.Object3D(), A: new THREE.Matrix4(), B: new THREE.Matrix4()};
      const M = WIN.__map1317; const art = (M && M.tw) ? M.th / M.tw : 1648 / 1200;
      const tf = Math.tan(((cam.fov || 75) * Math.PI) / 360);
      let asp = cam.aspect || 1; try { const el = renderer.domElement; if (el && el.clientHeight) asp = el.clientWidth / el.clientHeight; } catch (_) {}
      const z = Math.min(-0.3, thumb.z - 0.03);            // just behind the thumb tip: thumb in front, fingers behind
      const hY = tf * Math.abs(z), hX = hY * asp, land = asp >= 1;
      let H = (land ? U.F_LAND : U.F_PORT) * 2 * hY, Wd = H / art;
      const maxW = (land ? 0.62 : 0.94) * 2 * hX; if (Wd > maxW) { Wd = maxW; H = Wd * art; }
      const k = Math.abs(z) / Math.abs(thumb.z || z);
      let cx = thumb.x * k + Wd / 2 - U.GRIP * Wd;            // the left frame edge sits under the hand's right side, so the fingers cover frame and sea, not land
      let cy = U.TOP * hY - H / 2;
      const lx = 0.97 * hX - Wd / 2; if (cx > lx) cx = lx; if (cx < -lx) cx = -lx;
      if (cy - H / 2 < -0.97 * hY) cy = -0.97 * hY + H / 2;
      const s = Wd / 0.34;
      const O = PV.O; O.position.set(cx, cy, z); O.quaternion.identity(); O.rotation.set(U.TILT, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix();
      R.updateWorldMatrix(false, false);
      PV.A.copy(cam.matrixWorld).multiply(O.matrix);
      PV.B.copy(R.matrixWorld).invert().multiply(PV.A).decompose(plane.position, plane.quaternion, plane.scale);
      plane.scale.set(s, s, s);
      U.cam = {cx, cy, z, s, t: performance.now()};
      U.places = (U.places || 0) + 1;
      U.last = {asp: +asp.toFixed(3), s: +s.toFixed(3), cx: +cx.toFixed(3), cy: +cy.toFixed(3), z: +z.toFixed(3), hY: +hY.toFixed(3), fracH: +(H / (2 * hY)).toFixed(3), fracW: +(Wd / (2 * hX)).toFixed(3), thumb: [+thumb.x.toFixed(3), +thumb.y.toFixed(3), +thumb.z.toFixed(3)]};
      return true;
    } catch (e) { ERR('place', e); return false; }
  };
  U.seat = function (a) {
    try {
      if (!live()) return null;
      if (U.cam && performance.now() - U.cam.t < 500) { U.seats++; return {cx: U.cam.cx, cy: U.cam.cy, z: U.cam.z, s: U.cam.s, tilt: U.TILT, flat: 1}; }
      const M = WIN.__map1317; const art = (M && M.tw) ? M.th / M.tw : 1648 / 1200;
      const cam = a.cam, tf = Math.tan(((cam && cam.fov) || 75) * Math.PI / 360), asp = a.asp || 1;
      const pz = (a.palm && a.palm.z < -0.28) ? a.palm.z : -0.48;
      const z = pz + 0.13;                        // nearer than the hand: the sheet hides the fingers instead of the other way round
      const hY = tf * Math.abs(z), hX = hY * asp;
      const land = asp >= 1;
      let H = (land ? U.F_LAND : U.F_PORT) * 2 * hY;   // sheet height on screen
      let Wd = H / art;
      const maxW = (land ? 0.62 : 0.94) * 2 * hX;
      if (Wd > maxW) { Wd = maxW; H = Wd * art; }
      const s = Wd / 0.34;
      // the palm, projected to the sheet's depth
      const k = Math.abs(z) / Math.abs(a.palm && a.palm.z || pz);
      const px = (a.palm ? a.palm.x : 0) * k;
      let cx = land ? px - Wd / 2 + U.GRIP * k : 0;   // right edge just past the palm: the hand grips that edge
      let cy = U.TOP * hY - H / 2;
      const lim = 0.96 * hX - Wd / 2; if (cx < -lim) cx = -lim; if (cx > lim) cx = lim;
      if (cy - H / 2 < -0.96 * hY) cy = -0.96 * hY + H / 2;
      U.seats++;
      U.last = {asp: +asp.toFixed(3), s: +s.toFixed(3), cx: +cx.toFixed(3), cy: +cy.toFixed(3), z: +z.toFixed(3), hY: +hY.toFixed(3), fracH: +(H / (2 * hY)).toFixed(3), fracW: +(Wd / (2 * hX)).toFixed(3)};
      return {cx, cy, z, s, tilt: U.TILT, flat: 1};
    } catch (e) { ERR('seat', e); return null; }
  };

  /* ---------- 2) sharp texture ---------- */
  const HD = {img: null, cv: null, key: '', tex: null, want: 0};
  function loadHD() {
    if (HD.img) return;
    HD.img = new Image();
    HD.img.onload = function () { U.hdReady = 1; HD.key = ''; };
    HD.img.onerror = function () { ERR('hd', 'failed to load hd chart'); };
    HD.img.src = 'assets/ui/uk-hand-map-hd.webp';
  }
  function marksPts() { try { const G = WIN.__gb6; return (G && G.marks && G.marks.pts) || []; } catch (_) { return []; } }
  function marksImg() { try { const G = WIN.__gb6; const I = G && G.marks && G.marks.img; return I && I.complete && I.naturalWidth ? I : null; } catch (_) { return null; } }
  const ICON = {black: 0, mossy: 1, human: 2, clanIre: 2, clanEA: 2};
  /* ---------- GLX-MAP1367 castles: engraved castle illustrations at the castles' real block positions ----------
     Positions: GB6 castles() (g9castles + the off-grid castles once placed) through the same world -> chart projection
     as the red arrow. Each faction has its own drawing in the chart's ink-and-gold style: the black castle on its lava
     ring, the snow-capped skeleton ruin, the clansmen's sandstone castle with a tartan banner, the tower house. */
  const CK = {
    black: {name: 'Black Castle', sub: 'Lava ring', art: 'black'},
    mossy: {name: 'Skeleton Castle', sub: 'Highlands', art: 'skel'},
    human: {name: 'Clansmen Castle', sub: 'Highlands', art: 'clan'},
    clanIre: {name: 'Clansmen Castle', sub: 'Ireland', art: 'clan'},
    clanEA: {name: 'Clansmen Castle', sub: 'East Anglia', art: 'clan'},
    peak: {name: 'Tower House', sub: 'Peak hollow', art: 'tower'}
  };
  const INK = '#2b1a0b';
  const SVG = {
    black: '<defs><radialGradient id="lv" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#ff7a1a" stop-opacity="0"/><stop offset=".78" stop-color="#ff5a10" stop-opacity=".95"/><stop offset="1" stop-color="#7a1505" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="60" cy="96" rx="52" ry="16" fill="url(#lv)"/><ellipse cx="60" cy="96" rx="40" ry="10" fill="#3a2c22" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M26 92V58h10v-8h6v8h6V44l6-16 6 16v14h6v-8h6v8h10v34z" fill="#1d1b1f" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M22 58l9-18 9 18zM80 58l9-18 9 18zM50 44l10-26 10 26z" fill="#141216" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M54 92V80a6 6 0 0 1 12 0v12z" fill="#ff6a14"/><rect x="32" y="64" width="4" height="7" fill="#ff8a2a"/><rect x="84" y="64" width="4" height="7" fill="#ff8a2a"/><rect x="58" y="52" width="4" height="7" fill="#ff8a2a"/>' +
      '<path d="M60 18v-8l9 3-9 3" fill="#c01818" stroke="' + INK + '" stroke-width="1.5"/>',
    skel: '<ellipse cx="60" cy="98" rx="44" ry="9" fill="#e9eef3" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M22 96V62h6v-6h6v6h6v-6h6v6h4V40h6v-5h5v5h6v-5h5v5h6v22h4v-6h6v6h6v-6h6v6l-4 34z" fill="#8f938d" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M82 62l6-9 4 6 4-4v9z" fill="#8f938d" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M22 62h24v4H22zM56 40h28v4H56z" fill="#f4f7fa"/><path d="M28 70l6 4M70 72l8-4M40 84l6-2M64 54l6 3" stroke="#5c6b4a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="80" r="9" fill="#f2efe6" stroke="' + INK + '" stroke-width="2"/><circle cx="56.5" cy="79" r="2.4" fill="' + INK + '"/><circle cx="63.5" cy="79" r="2.4" fill="' + INK + '"/><path d="M56 87h8v4h-8z" fill="#f2efe6" stroke="' + INK + '" stroke-width="1.5"/>',
    clan: '<ellipse cx="60" cy="98" rx="44" ry="8" fill="#5f7d3a" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M20 96V56h5v-5h5v5h5v-5h5v5h4V36h5v-5h5v5h6v-5h5v5h6v-5h5v20h4v-5h5v5h5v-5h5v5h5v40z" fill="#c9a46a" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M44 56h32M20 72h80" stroke="#8a6a3a" stroke-width="1.6"/><path d="M53 96V82a7 7 0 0 1 14 0v14z" fill="#4a2c14" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="29" y="62" width="4" height="7" fill="' + INK + '"/><rect x="87" y="62" width="4" height="7" fill="' + INK + '"/><rect x="58" y="44" width="4" height="7" fill="' + INK + '"/>' +
      '<path d="M60 31V12" stroke="' + INK + '" stroke-width="2"/><path d="M60 12h20v12H60z" fill="#1f4f8f" stroke="' + INK + '" stroke-width="1.5"/><path d="M66 12v12M73 12v12M60 16h20M60 21h20" stroke="#2f7d3a" stroke-width="2"/><path d="M60 18h20" stroke="#c22a22" stroke-width="1.2"/>',
    tower: '<ellipse cx="60" cy="98" rx="34" ry="8" fill="#6f7c58" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M40 96V34h-4v-8h8v4h6v-4h8v4h6v-4h8v4h6v-4h8v8h-4v62z" fill="#a89e8c" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M53 96V84a7 7 0 0 1 14 0v12z" fill="#4a2c14" stroke="' + INK + '" stroke-width="2"/><rect x="57" y="48" width="6" height="10" fill="' + INK + '"/><rect x="47" y="64" width="5" height="8" fill="' + INK + '"/><rect x="68" y="64" width="5" height="8" fill="' + INK + '"/>'
  };
  function svgOf(art, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="' + size + '" height="' + size + '">' +
      '<circle cx="60" cy="64" r="56" fill="#f1e2b8" fill-opacity=".86" stroke="#b08a3a" stroke-width="3"/><circle cx="60" cy="64" r="50" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="3 3"/>' +
      (SVG[art] || SVG.tower) + '</svg>';
  }
  const CIMG = {};
  function castleImg(art) { let im = CIMG[art]; if (!im) { im = CIMG[art] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(art, 240)); } return im.complete && im.naturalWidth ? im : null; }
  let cPts = null, cT = 0;
  /* [kind, x, y] in the 746-wide chart space, refreshed at most once a second */
  function castlePts() {
    const now = performance.now(); if (cPts && now - cT < 1000) return cPts;
    cT = now; const out = [];
    try { const G = WIN.__gb6, M = WIN.__map1317; const cs = (G && G.castles && G.castles()) || [];
      const sx = 746 / ((M && M.tw) || 746);
      for (const c of cs) { if (!CK[c[0]]) continue; const q = M.worldToCanvas(c[1] + 0.5, c[2] + 0.5); if (q) out.push([c[0], q[0] * sx, q[1] * sx]); } } catch (e) { ERR('cpts', e); }
    cPts = out; U.castles = out.map(p => [p[0], +p[1].toFixed(1), +p[2].toFixed(1)]); return out;
  }
  /* draw illustrations + scroll labels onto a chart canvas g of width w (746-space positions scaled by w/746) */
  function drawCastles(g, w, pts) {
    const s = w / 746, R = 34 * s;   // illustration radius in canvas px (about 9% of the chart width across)
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [k, x0, y0] of pts) {
      const info = CK[k], im = castleImg(info.art); if (!im) continue; const x = x0 * s, y = y0 * s;
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 6 * s; g.shadowOffsetY = 2 * s; g.drawImage(im, x - R, y - R * 1.07, 2 * R, 2 * R); g.restore();
      let below = true; for (const o of pts) { const dx = o[1] * s - x, dy = o[2] * s - y; if ((dx || dy) && Math.abs(dx) < 2.6 * R && dy > 0 && dy < 2.4 * R) below = false; }
      const lx = x, ly = below ? y + R * 1.05 : y - R * 1.3;
      g.font = '700 ' + Math.round(12.5 * s) + 'px Georgia,"Times New Roman",serif'; const tw = g.measureText(info.name.toUpperCase()).width;
      const bw = tw + 18 * s, bh = 27 * s;
      g.fillStyle = 'rgba(243,226,182,.95)'; g.strokeStyle = '#7a5a22'; g.lineWidth = 1.6 * s;
      g.beginPath(); g.moveTo(lx - bw / 2 - 6 * s, ly); g.lineTo(lx - bw / 2, ly - bh / 2); g.lineTo(lx + bw / 2, ly - bh / 2); g.lineTo(lx + bw / 2 + 6 * s, ly); g.lineTo(lx + bw / 2, ly + bh / 2); g.lineTo(lx - bw / 2, ly + bh / 2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = INK; g.fillText(info.name.toUpperCase(), lx, ly - 5 * s);
      g.font = 'italic ' + Math.round(9.5 * s) + 'px Georgia,"Times New Roman",serif'; g.fillStyle = '#5a3a14'; g.fillText(info.sub, lx, ly + 7 * s);
    }
    g.restore();
  }
  /* the chart plus castle marks at full resolution (same sprite layout as GB6 marks, positions from its 746-wide art) */
  var DISCIMG = null, discImgOk = 0;
  function discMapOn() {
    try { const DM = WIN.__discMap364; return !!(DM && DM.on && DM.center && !WIN.__noDiscMapUi366); } catch (_) { return false; }
  }
  function loadDiscImg() {
    if (DISCIMG) return;
    DISCIMG = new Image();
    DISCIMG.onload = function () { discImgOk = 1; HD.key = ''; try { const M = WIN.__map1317; if (M) { M.tw = DISCIMG.naturalWidth || 1024; M.th = DISCIMG.naturalHeight || 1024; M._texGen = (M._texGen || 0) + 1; } } catch (_) {} };
    DISCIMG.src = 'assets/ui/glencraft-circular-world.webp';
  }
  function compose() {
    if (discMapOn()) {
      loadDiscImg();
      if (!discImgOk) return null;
      const w = DISCIMG.naturalWidth || 1024, h = DISCIMG.naturalHeight || 1024;
      const key = 'disc376:' + w + 'x' + h;
      if (HD.cv && key === HD.key) return HD.cv;
      const cv = HD.cv || (HD.cv = document.createElement('canvas'));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const g = cv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(DISCIMG, 0, 0, w, h);
      try { const M = WIN.__map1317; if (M) { M.tw = w; M.th = h; } } catch (_) {}
      HD.key = key; HD.gen = (HD.gen || 0) + 1;
      U.heldDisc = 1;
      return cv;
    }
    if (!U.hdReady) return null;
    const new67 = !WIN.__noMap1367, pts = new67 ? castlePts() : marksPts(), I = new67 ? null : marksImg();
    const ready67 = new67 ? pts.every(p => castleImg(CK[p[0]].art)) : true;
    const key = (new67 ? 'c' + (ready67 ? 1 : 0) : I ? 'm' : '-') + pts.map(p => p[0] + '@' + p[1].toFixed(1) + ',' + p[2].toFixed(1)).join('|');
    if (HD.cv && key === HD.key) return HD.cv;
    const w = HD.img.naturalWidth, h = HD.img.naturalHeight;
    const cv = HD.cv || (HD.cv = document.createElement('canvas')); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (_) {}
    g.drawImage(HD.img, 0, 0, w, h);
    if (new67) drawCastles(g, w, pts);   /* t1367: engraved castle drawings (GLX-MAP1367) */
    if (I) {
      const s = w / 746, R = 2;
      for (const [k, x0, y0] of pts) { const i = ICON[k]; if (i === undefined) continue; const x = x0 * s, y = y0 * s;
        g.drawImage(I, i * 72 * R, 0, 72 * R, 72 * R, x - 36 * s, y - 36 * s, 72 * s, 72 * s);
        const lx = (x > w * 0.62 || x < w * 0.33) ? x - (28 + 92) * s : x + 26 * s;
        g.drawImage(I, i * 92 * R, 72 * R, 92 * R, 30 * R, lx, y - 17 * s, 92 * s, 30 * s); }
    }
    HD.key = key; HD.gen = (HD.gen || 0) + 1;
    return cv;
  }
  /* MAP1317 paint() and FIX1293 refreshMapTex() ask this first; true = the sheet already wears the sharp texture */
  U.bind = function (plane) {
    try {
      if (!live() || !plane || !plane.material) return false;
      loadHD();
      const cv = compose(); if (!cv) return false;
      const THREE = T3(); if (!THREE) return false;
      if (!HD.tex || HD.tex.image !== cv) {
        const tex = new THREE.CanvasTexture(cv);
        let gl2 = false; try { gl2 = !!(renderer.capabilities && renderer.capabilities.isWebGL2); } catch (_) {}
        tex.generateMipmaps = gl2;   // WebGL1 cannot mip a non-power-of-two texture
        tex.minFilter = gl2 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        try { tex.anisotropy = Math.min(WIN.__m1357aniso || 8, renderer.capabilities.getMaxAnisotropy()); } catch (_) { tex.anisotropy = 4; }
        try { if (renderer.outputEncoding === THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding; } catch (_) {}
        tex.flipY = true; tex.needsUpdate = true; HD.tex = tex; HD.upGen = HD.gen; U.uploads++;
      } else if (HD.upGen !== HD.gen) { HD.tex.needsUpdate = true; HD.upGen = HD.gen; U.uploads++; }
      const mat = plane.material;
      if (mat.map !== HD.tex) { mat.map = HD.tex; if (mat.color) mat.color.setHex(0xffffff); mat.needsUpdate = true; U.binds++; }
      return true;
    } catch (e) { ERR('bind', e); return false; }
  };
  U.owns = function (plane) { try { return live() && !!HD.tex && plane && plane.material && plane.material.map === HD.tex; } catch (_) { return false; } };

  /* ---------- 3) full-screen map ---------- */
  let ov = null, cvs = null, hint = null, pill = null, setMenu = false, view = {z: 1, cx: 0.5, cy: 0.5}, drawT = 0, raf = 0;
  const css = '#map1357{position:fixed;inset:0;z-index:2147482000;display:none;background:radial-gradient(ellipse at center,rgba(40,30,18,.94),rgba(8,8,10,.97));touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#map1357.on{display:block}#map1357 canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#map1357 .mb{position:absolute;min-width:46px;height:46px;padding:0 12px;border-radius:23px;border:2px solid #d9b45a;background:rgba(30,22,10,.82);color:#f3dfa6;font:700 20px/42px system-ui,sans-serif;text-align:center;box-sizing:border-box;cursor:pointer}' +
    '#map1357 .mb:active{background:rgba(90,66,24,.9)}' +
    '#map1357 .hint{position:absolute;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:4px 12px;border-radius:12px;background:rgba(0,0,0,.55);color:#e9dcb8;font:600 13px/1.35 system-ui,sans-serif;white-space:nowrap;pointer-events:none}' +
    '#map1357pill{position:fixed;z-index:60;display:none;padding:0 12px;height:34px;border-radius:17px;border:2px solid #d9b45a;background:rgba(30,22,10,.78);color:#f3dfa6;font:700 15px/30px system-ui,sans-serif;box-sizing:border-box;pointer-events:auto;cursor:pointer;touch-action:manipulation}' +
    '#map1357pill.on{display:block}';
  function el(tag, attrs, parent, html) { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function padNow() { try { return !!(typeof padConnected !== 'undefined' && padConnected && pickPad()); } catch (_) { return false; } }
  function touchy() { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in WIN; } catch (_) { return false; } }
  let cssDone = 0; function ensureCss() { if (!cssDone) { el('style', {}, document.head, css); cssDone = 1; } }
  function mount() {
    if (ov) return ov;
    ensureCss();
    ov = el('div', {id: 'map1357', role: 'dialog', 'aria-label': 'Map', 'data-testid': 'full-map'}, document.body);
    cvs = el('canvas', {'data-testid': 'full-map-canvas'}, ov);
    const btn = (txt, st, fn, tid) => { const b = el('button', {class: 'mb', style: st, 'data-testid': tid}, ov, txt); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); return b; };
    btn('&#10005;', 'top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right))', () => close(), 'full-map-close');
    btn('+', 'top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left))', () => zoomBy(1.5), 'full-map-zoom-in');
    btn('&minus;', 'top:max(64px,calc(env(safe-area-inset-top) + 54px));left:max(10px,env(safe-area-inset-left))', () => zoomBy(1 / 1.5), 'full-map-zoom-out');
    btn('Me', 'top:max(118px,calc(env(safe-area-inset-top) + 108px));left:max(10px,env(safe-area-inset-left));font-size:16px', () => goMe(), 'full-map-me');
    hint = el('div', {class: 'hint'}, ov);
    // touch / mouse: drag to pan, pinch or wheel to zoom, double-tap to zoom in
    const pts = new Map(); let pinch = null, lastTap = 0;
    cvs.addEventListener('pointerdown', e => { e.preventDefault(); try { cvs.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: view.z}; }
      const now = performance.now(); if (pts.size === 1 && now - lastTap < 300) { zoomBy(2, e.clientX, e.clientY); lastTap = 0; } else lastTap = now; });
    cvs.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size >= 2 && pinch) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); setZoom(pinch.z * d / Math.max(20, pinch.d)); }
      else if (pts.size === 1) panPx(dx, dy); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
    cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
    ov.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); zoomBy(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY); }, {passive: false});
    WIN.addEventListener('resize', () => { if (U.open) draw(1); });
    return ov;
  }
  function geom() {
    const vw = WIN.innerWidth || 800, vh = WIN.innerHeight || 450, img = HD.cv || compose() || (WIN.__map1317 && __map1317.img);
    const iw = img ? (img.naturalWidth || img.width) : 1200, ih = img ? (img.naturalHeight || img.height) : 1648;
    const fit = Math.min((vw - 16) / iw, (vh - 16) / ih);          // zoom 1 = the whole chart fits the screen
    return {vw, vh, iw, ih, sc: fit * view.z, img};
  }
  function clampView() { const g = geom(); const hw = g.vw / (2 * g.sc * g.iw), hh = g.vh / (2 * g.sc * g.ih);
    view.cx = hw >= 0.5 ? 0.5 : Math.max(hw, Math.min(1 - hw, view.cx)); view.cy = hh >= 0.5 ? 0.5 : Math.max(hh, Math.min(1 - hh, view.cy)); }
  function setZoom(z, fx, fy) { if (fast()) return fzoom(z / FV.tgt.z, fx, fy, 1); const g0 = geom(); const z1 = Math.max(1, Math.min(5, z));
    if (fx != null) { const u = view.cx + (fx - g0.vw / 2) / (g0.sc * g0.iw), v = view.cy + (fy - g0.vh / 2) / (g0.sc * g0.ih); view.z = z1; const g1 = geom();
      view.cx = u - (fx - g1.vw / 2) / (g1.sc * g1.iw); view.cy = v - (fy - g1.vh / 2) / (g1.sc * g1.ih); }
    else view.z = z1;
    U.zoom = +view.z.toFixed(2); clampView(); draw(1); }
  function zoomBy(f, fx, fy) { if (fast()) return fzoom(f, fx, fy, 1); if (fx == null && view.z * f > 1.01 && view.z <= 1.01) { const q = me(); if (q) { view.cx = q[0]; view.cy = q[1]; } } setZoom(view.z * f, fx, fy); }
  function panPx(dx, dy, now) { if (fast()) return fpan(dx, dy, !now); const g = geom(); view.follow = 0; view.cx -= dx / (g.sc * g.iw); view.cy -= dy / (g.sc * g.ih); clampView(); draw(1); }
  function me() { try { const M = WIN.__map1317; if (!M || typeof P === 'undefined') return null; const q = M.worldToCanvas(P.x, P.z); if (!q) return null; return [q[0] / (M.tw || 746), q[1] / (M.th || 1024)]; } catch (_) { return null; } }
  function hintText() {
    if (padNow()) return '<b>B</b> close &middot; <b>LB</b>/<b>RB</b> or <b>A</b> zoom &middot; sticks or D-pad move &middot; <b>Y</b> centre on you';
    if (touchy()) return 'Pinch, double-tap or <b>+</b>/<b>&minus;</b> to zoom &middot; drag to move &middot; <b>&#10005;</b> to close';
    return '<b>M</b> or <b>Esc</b> close &middot; wheel or <b>+</b>/<b>&minus;</b> zoom &middot; arrows or mouse move';
  }
  function draw(force) {
    if (!U.open || !cvs) return;
    const now = performance.now(); if (!force && now - drawT < 66) return; drawT = now;
    const g = geom(), dpr = Math.min(2.5, WIN.devicePixelRatio || 1);
    const W2 = Math.round(g.vw * dpr), H2 = Math.round(g.vh * dpr);
    if (cvs.width !== W2 || cvs.height !== H2) { cvs.width = W2; cvs.height = H2; }
    if (view.follow && view.z > 1.01) { const q = me(); if (q) { view.cx = q[0]; view.cy = q[1]; clampView(); } }
    const c = cvs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W2, H2);
    const sc = g.sc * dpr, ox = W2 / 2 - view.cx * g.iw * sc, oy = H2 / 2 - view.cy * g.ih * sc;
    c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (_) {}
    if (g.img) { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 18 * dpr; c.drawImage(g.img, ox, oy, g.iw * sc, g.ih * sc); c.restore(); }
    // you: red arrow with a white rim and a soft ring so it is easy to find
    const q = me();
    if (q && !(typeof DIM !== 'undefined' && DIM.cur)) {
      const x = ox + q[0] * g.iw * sc, y = oy + q[1] * g.ih * sc, r = Math.max(11, Math.min(20, 9 + view.z * 2)) * dpr;
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      c.beginPath(); c.arc(x, y, r * (1.5 + 0.35 * pulse), 0, 7); c.fillStyle = 'rgba(255,240,200,' + (0.18 + 0.12 * pulse).toFixed(3) + ')'; c.fill();
      c.save(); c.translate(x, y); c.rotate(-((typeof P !== 'undefined' && P.yaw) || 0));
      c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.68, r * 0.8); c.lineTo(0, r * 0.38); c.lineTo(-r * 0.68, r * 0.8); c.closePath();
      c.lineJoin = 'round'; c.lineWidth = 3.2 * dpr; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#d01818'; c.fill(); c.restore();
      U.mePx = [Math.round(x / dpr), Math.round(y / dpr)];
    } else U.mePx = null;
    U.drawn = (U.drawn || 0) + 1;
  }
  function loop() { raf = 0; if (!U.open) return; draw(0); raf = requestAnimationFrame(loop); }
  /* ---------- GLX-MAP1367 fast full-screen view (window.__noMap1367 = 1 brings back the 1.2.123 canvas redraw) ----------
     Profiling (qa/t1367) showed the old view repainting a full-screen 2D canvas from the 1200x1648 chart on every
     pointer move, while the 3D world kept rendering underneath the opaque overlay. Established smooth-zoom recipe:
     the chart is one pre-composed canvas element moved only by a GPU-composited CSS transform (translate3d + scale),
     input is coalesced into one update per animation frame, buttons / wheel / pad glide to their target with a short
     exponential ease, pinch and drag follow the fingers 1:1, the castle drawings and the arrow are small vector
     elements positioned on top (crisp at any zoom), and the 3D world is not drawn while the map covers it. */
  const FV = {on: () => !WIN.__noMap1367, layer: null, base: null, marks: [], arrow: null, cur: {z: 1, cx: .5, cy: .5}, tgt: {z: 1, cx: .5, cy: .5},
    pts: new Map(), prev: null, raf: 0, t: 0, ax: 0, ay: 0, applied: '', frames: 0, skipped: 0};
  U.fast = FV;
  function baseCanvas() {   // the clean chart (no burnt-in castles: the vector drawings sit on top)
    if (!U.hdReady) return null;
    if (FV.base) return FV.base;
    const w = HD.img.naturalWidth, h = HD.img.naturalHeight, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(HD.img, 0, 0, w, h);
    FV.base = cv; return cv;
  }
  function fmount() {
    if (FV.layer) return;
    const cv = baseCanvas(); if (!cv) return;
    FV.layer = el('div', {'data-testid': 'full-map-layer', style: 'position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;box-shadow:0 0 22px 6px rgba(0,0,0,.6)'}, null);
    FV.layer.style.width = cv.width + 'px'; FV.layer.style.height = cv.height + 'px';
    cv.style.cssText = 'display:block;width:' + cv.width + 'px;height:' + cv.height + 'px';
    FV.layer.appendChild(cv);
    ov.insertBefore(FV.layer, cvs);
    FV.mk = el('div', {style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden'}, null); ov.insertBefore(FV.mk, cvs);
    FV.arrow = el('div', {'data-testid': 'full-map-me-arrow', style: 'position:absolute;left:0;top:0;width:0;height:0;will-change:transform'}, FV.mk,
      '<div style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;background:rgba(255,240,200,.28);animation:m1367p 1.6s ease-in-out infinite"></div>' +
      '<svg width="44" height="44" viewBox="-22 -22 44 44" style="position:absolute;left:-22px;top:-22px;overflow:visible"><path d="M0-17L12 14 0 7-12 14z" fill="#d01818" stroke="#fff" stroke-width="3.4" stroke-linejoin="round"/></svg>');
    el('style', {}, document.head, '@keyframes m1367p{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.25);opacity:1}}' +
      '.m1367c{position:absolute;left:0;top:0;will-change:transform}.m1367c img{position:absolute;display:block;max-width:none;max-height:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.55))}' +
      '.m1367c b{position:absolute;left:0;white-space:nowrap;padding:2px 10px 3px;background:rgba(243,226,182,.96);border:1.5px solid #7a5a22;border-radius:3px;color:#2b1a0b;font:700 12px/1.15 Georgia,"Times New Roman",serif;letter-spacing:.04em;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.4)}' +
      '.m1367c b i{display:block;font:italic 400 10.5px/1.1 Georgia,serif;color:#5a3a14;letter-spacing:0}');
    FV.cvsBg = cvs.style.background; cvs.style.background = 'transparent';
    // input: record pointers; the gesture is resolved once per frame in ftick()
    const P2 = FV.pts; let lastTap = 0;
    cvs.addEventListener('pointerdown', e => { if (!FV.on()) return; e.stopImmediatePropagation(); e.preventDefault(); try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
      P2.set(e.pointerId, [e.clientX, e.clientY]); FV.prev = null; FV.follow = 0;
      const now = performance.now(); if (P2.size === 1 && now - lastTap < 300) { fzoom(2, e.clientX, e.clientY, 1); lastTap = 0; } else lastTap = now; kick(); }, true);
    cvs.addEventListener('pointermove', e => { if (!FV.on()) return; e.stopImmediatePropagation(); if (!P2.has(e.pointerId)) return; P2.set(e.pointerId, [e.clientX, e.clientY]); kick(); }, true);
    const up = e => { if (!FV.on()) return; e.stopImmediatePropagation(); P2.delete(e.pointerId); FV.prev = null; kick(); };
    cvs.addEventListener('pointerup', up, true); cvs.addEventListener('pointercancel', up, true);
  }
  function fgeom(v) { const vw = WIN.innerWidth || 800, vh = WIN.innerHeight || 450, iw = 1200, ih = 1648;
    const W0 = FV.base ? FV.base.width : iw, H0 = FV.base ? FV.base.height : ih;
    const fit = Math.min((vw - 16) / W0, (vh - 16) / H0); return {vw, vh, iw: W0, ih: H0, sc: fit * v.z}; }
  function fclamp(v) { v.z = Math.max(1, Math.min(6, v.z)); const g = fgeom(v), hw = g.vw / (2 * g.sc * g.iw), hh = g.vh / (2 * g.sc * g.ih);
    v.cx = hw >= 0.5 ? 0.5 : Math.max(hw, Math.min(1 - hw, v.cx)); v.cy = hh >= 0.5 ? 0.5 : Math.max(hh, Math.min(1 - hh, v.cy)); }
  /* zoom by f about screen point (fx, fy); glide = ease to it, else jump (fingers) */
  function fzoom(f, fx, fy, glide) {
    const v = glide ? FV.tgt : FV.cur, g0 = fgeom(v);
    if (fx == null) { if (v.z <= 1.01 && f > 1) { const q = me(); if (q) { v.cx = q[0]; v.cy = q[1]; } } fx = g0.vw / 2; fy = g0.vh / 2; }
    const u = v.cx + (fx - g0.vw / 2) / (g0.sc * g0.iw), w = v.cy + (fy - g0.vh / 2) / (g0.sc * g0.ih);
    v.z = Math.max(1, Math.min(6, v.z * f)); const g1 = fgeom(v);
    v.cx = u - (fx - g1.vw / 2) / (g1.sc * g1.iw); v.cy = w - (fy - g1.vh / 2) / (g1.sc * g1.ih); fclamp(v);
    if (!glide) { Object.assign(FV.tgt, FV.cur); } kick();
  }
  function fpan(dx, dy, glide) { const v = glide ? FV.tgt : FV.cur, g = fgeom(v); v.cx -= dx / (g.sc * g.iw); v.cy -= dy / (g.sc * g.ih); fclamp(v); if (!glide) Object.assign(FV.tgt, FV.cur); kick(); }
  function kick() { if (!FV.raf && U.open) FV.raf = requestAnimationFrame(ftick); }
  FV.kick = kick; FV.zoom = (f, x, y) => fzoom(f, x, y, 1);
  function ftick(t) {
    FV.raf = 0; if (!U.open || !FV.on()) return;
    const dt = Math.min(0.05, FV.t ? (t - FV.t) / 1000 : 0.016); FV.t = t;
    // fingers: 1 = drag, 2 = pinch about the midpoint (+ two-finger drag); applied once per frame
    const ps = [...FV.pts.values()];
    if (ps.length) {
      const mx = ps.reduce((a, p) => a + p[0], 0) / ps.length, my = ps.reduce((a, p) => a + p[1], 0) / ps.length;
      const d = ps.length >= 2 ? Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) : 0;
      if (FV.prev && FV.prev.n === ps.length) {
        if (ps.length >= 2 && FV.prev.d > 10) fzoom(d / FV.prev.d, mx, my, 0);
        fpan(mx - FV.prev.x, my - FV.prev.y, 0);
      }
      FV.prev = {n: ps.length, x: mx, y: my, d};
    }
    // controller sticks / D-pad: smooth pan at a fixed screen speed
    if (FV.ax || FV.ay) fpan(-FV.ax * 900 * dt, -FV.ay * 900 * dt, 0);
    if (FV.follow) { const q = me(); if (q) { FV.tgt.cx = q[0]; FV.tgt.cy = q[1]; fclamp(FV.tgt); } }
    // ease toward the target (about 90 ms to settle)
    const c = FV.cur, g = FV.tgt, k = 1 - Math.exp(-dt / 0.045);
    let moving = false;
    if (Math.abs(g.z - c.z) > 1e-4 || Math.abs(g.cx - c.cx) > 1e-5 || Math.abs(g.cy - c.cy) > 1e-5) {
      const lz = Math.log(c.z) + (Math.log(g.z) - Math.log(c.z)) * k; c.z = Math.exp(lz); c.cx += (g.cx - c.cx) * k; c.cy += (g.cy - c.cy) * k; moving = true;
      if (Math.abs(g.z - c.z) < 2e-3 && Math.abs(g.cx - c.cx) < 2e-5 && Math.abs(g.cy - c.cy) < 2e-5) { Object.assign(c, g); }
    }
    fapply();
    U.zoom = +c.z.toFixed(2);
    if (moving || FV.pts.size || FV.ax || FV.ay || FV.follow) kick();
    else FV.idleRaf = setTimeout(kick, 120);   // the arrow still turns with you, a few times a second
  }
  function fapply() {
    const c = FV.cur, gm = fgeom(c), ox = gm.vw / 2 - c.cx * gm.iw * gm.sc, oy = gm.vh / 2 - c.cy * gm.ih * gm.sc;
    const key = ox.toFixed(2) + ',' + oy.toFixed(2) + ',' + gm.sc.toFixed(5);
    if (key !== FV.applied) { FV.layer.style.transform = 'translate3d(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px,0) scale(' + gm.sc.toFixed(5) + ')'; FV.applied = key; FV.frames++; }
    // castle drawings: vector, at their chart spots, growing a little as you zoom in
    const pts = castlePts(), sz = Math.round(Math.max(50, Math.min(112, 38 + c.z * 13)));
    const s746 = gm.iw / 746;
    if (FV.marks.length !== pts.length || FV.mkey !== pts.map(p => p[0]).join()) {
      for (const m of FV.marks) m.remove(); FV.marks = [];
      for (const [k] of pts) { const info = CK[k]; const m = el('div', {class: 'm1367c', 'data-testid': 'full-map-castle', 'data-kind': k}, FV.mk,
          '<img alt="" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(info.art, 240)) + '"><b>' + info.name + '<i>' + info.sub + '</i></b>'); FV.marks.push(m); }
      FV.mkey = pts.map(p => p[0]).join(); FV.msz = 0;
      FV.mk.insertBefore(FV.arrow, null);
    }
    if (FV.msz !== sz) { for (const m of FV.marks) { const im = m.firstChild, lb = m.lastChild; im.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;left:' + (-sz / 2) + 'px;top:' + (-sz * 0.53) + 'px'; } FV.msz = sz; FV.lkey = null; }
    const xy = pts.map(p => [ox + p[1] * s746 * gm.sc, oy + p[2] * s746 * gm.sc]);
    for (let i = 0; i < pts.length; i++) { const [x, y] = xy[i]; FV.marks[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    }
    // labels: greedy placement (below, above, right, left) clear of every drawing and earlier label; relayout only when the scale changes
    const lk = gm.sc.toFixed(4) + '|' + sz + '|' + FV.mkey;
    if (FV.lkey !== lk) { FV.lkey = lk; const boxes = xy.map(([x, y]) => [x - sz * 0.46, y - sz * 0.53, x + sz * 0.46, y + sz * 0.42]);
      const hit = (r) => boxes.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
      for (let i = 0; i < pts.length; i++) { const lb = FV.marks[i].lastChild, w = lb._w || (lb._w = lb.offsetWidth || 120), h = lb._h || (lb._h = lb.offsetHeight || 34), [x, y] = xy[i];
        const C = [[-w / 2, sz * 0.44], [-w / 2, -sz * 0.55 - h], [sz * 0.48, -h / 2], [-sz * 0.48 - w, -h / 2]];
        let pick = C[0]; for (const c of C) { if (!hit([x + c[0], y + c[1], x + c[0] + w, y + c[1] + h])) { pick = c; break; } }
        lb.style.left = pick[0].toFixed(1) + 'px'; lb.style.top = pick[1].toFixed(1) + 'px'; boxes.push([x + pick[0], y + pick[1], x + pick[0] + w, y + pick[1] + h]); } }
    const q = me();
    if (q && !(typeof DIM !== 'undefined' && DIM.cur)) { const x = ox + q[0] * gm.iw * gm.sc, y = oy + q[1] * gm.ih * gm.sc; const yaw = (typeof P !== 'undefined' && P.yaw) || 0;
      FV.arrow.style.display = ''; FV.arrow.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (-yaw).toFixed(3) + 'rad)'; U.mePx = [Math.round(x), Math.round(y)]; }
    else { FV.arrow.style.display = 'none'; U.mePx = null; }
    U.drawn = (U.drawn || 0) + 1;
  }
  function fopen() {
    fmount(); if (!FV.layer) return false;
    FV.layer.style.display = FV.mk.style.display = ''; cvs.style.background = 'transparent'; cvs.style.display = 'block'; cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height);
    FV.cur = {z: 1, cx: .5, cy: .5}; FV.tgt = {z: 1, cx: .5, cy: .5}; FV.follow = 0; FV.pts.clear(); FV.prev = null; FV.applied = ''; FV.ax = FV.ay = 0; FV.t = 0;
    ov.style.background = 'radial-gradient(ellipse at center,#2a1e12,#0a0a0c)';   // opaque: the 3D world is not drawn underneath
    fapply(); kick(); return true;
  }
  function fclose() { if (FV.raf) cancelAnimationFrame(FV.raf); FV.raf = 0; clearTimeout(FV.idleRaf); FV.pts.clear(); }
  /* while the full map is up, skip drawing the 3D world (the overlay is opaque); the game itself keeps running */
  function hookRender1367() {
    try {
      if (typeof renderer === 'undefined' || !renderer || renderer.__map1367) return;
      const rd = renderer.render;
      renderer.render = function (sc, cam) {
        if (U.open && FV.on() && FV.layer) {   // on-screen passes only: off-screen targets (icons, shadows) still render
          let tgt = null; try { tgt = renderer.getRenderTarget(); } catch (_) {}
          let onScreen = !tgt && (sc === (typeof scene !== 'undefined' ? scene : null) || cam === (typeof camera !== 'undefined' ? camera : null));
          if (!onScreen && !tgt) { try { const R = WIN.__fpa && __fpa.rig && __fpa.rig(); if (R && cam === R.parent) onScreen = true; } catch (_) {} }
          if (onScreen) { FV.skipped++; return; }
        }
        return rd.apply(this, arguments);
      };
      renderer.__map1367 = 1;
    } catch (e) { ERR('r1367', e); }
  }
  const fast = () => FV.on() && !!FV.layer;
  function goMe() { if (fast()) { FV.follow = 1; kick(); } else { view.follow = 1; draw(1); } }
  function open() {
    if (!live() || U.open) return false;
    try { loadHD(); mount(); compose(); } catch (e) { ERR('mount', e); return false; }
    U.open = 1; U.opens++; view = {z: 1, cx: 0.5, cy: 0.5, follow: 0}; U.zoom = 1;
    try { for (const k in keys) keys[k] = false; } catch (_) {}
    try { if (typeof menuOpen !== 'undefined' && !menuOpen) { menuOpen = true; setMenu = true; } } catch (_) {}
    try { syncPad(); } catch (_) {}
    hint.innerHTML = hintText(); ov.classList.add('on');
    if (!(FV.on() && fopen())) { if (FV.layer) { FV.layer.style.display = FV.mk.style.display = 'none'; cvs.style.background = FV.cvsBg || ''; } ov.style.background = ''; cvs.style.display = ''; draw(1); if (!raf) raf = requestAnimationFrame(loop); }   /* t1367 fast view */
    return true;
  }
  function close() {
    if (!U.open) return;
    U.open = 0; if (ov) ov.classList.remove('on'); fclose();
    try { if (setMenu) menuOpen = false; } catch (_) {} setMenu = false;
    try { for (const k in keys) keys[k] = false; } catch (_) {}
    try { syncGame(); } catch (_) {}
  }
  U.openMap = open; U.closeMap = close; U.toggle = () => (U.open ? close() : open());
  U.debug = () => ({open: U.open, zoom: U.zoom, last: U.last || null, places: U.places || 0, seats: U.seats, binds: U.binds, uploads: U.uploads, hdReady: U.hdReady, owns: (function () { try { return U.owns(WIN.__map1317.sheet()); } catch (_) { return false; } })(), err: U.err, mePx: U.mePx || null});

  /* controller: while the map is open it reads the pad itself; the game sees no buttons */
  const pPrev = {};
  function syncPad() { const gp = pickPad && pickPad(); if (!gp) return; for (let i = 0; i < 17; i++) { const b = gp.buttons[i]; pPrev[i] = !!(b && (b.pressed || b.value > 0.4)); } }
  function syncGame() { try { const gp = pickPad && pickPad(); if (!gp || typeof gpPrev === 'undefined') return; for (let i = 0; i < 17; i++) { const b = gp.buttons[i]; gpPrev[i] = !!(b && (b.pressed || b.value > 0.4)); } } catch (_) {} }
  function padMap() {
    const gp = pickPad && pickPad(); if (!gp) return;
    const pr = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4));
    const E = []; for (let i = 0; i < 17; i++) { const n = pr(i); E[i] = n && !pPrev[i]; pPrev[i] = n; }
    if (E[1] || E[6] || E[11] || E[9]) { close(); return; }
    if (E[5] || E[0]) zoomBy(E[0] && (fast() ? FV.tgt.z >= 5.9 : view.z >= 4.9) ? 0.15 : 1.5); if (E[4] || E[2]) zoomBy(1 / 1.5);
    if (E[3]) goMe();
    const dz = v => (Math.abs(v) < 0.18 ? 0 : v);
    let ax = dz(gp.axes[0] || 0) + dz(gp.axes[2] || 0), ay = dz(gp.axes[1] || 0) + dz(gp.axes[3] || 0);
    if (pr(14)) ax -= 1; if (pr(15)) ax += 1; if (pr(12)) ay -= 1; if (pr(13)) ay += 1;
    if (fast()) { FV.ax = ax; FV.ay = ay; if (ax || ay) kick(); } else if (ax || ay) panPx(-ax * 14, -ay * 14);
  }
  function hookPad() {
    try {
      if (typeof readPad !== 'function' || readPad.__map1357) return;
      const orig = readPad;
      const wrapped = function () {
        if (U.open) { try { padMap(); } catch (e) { ERR('pad', e); } return {lx: 0, ly: 0, rx: 0, ry: 0}; }
        const r = orig.apply(this, arguments);
        try { if (live() && mapHeld() && !menuOpen && !paused && typeof gpPrev !== 'undefined' && gpPrev[11] && !U._r3) { U._r3 = 1; open(); } if (!gpPrev[11]) U._r3 = 0; } catch (_) {}
        return r;
      };
      wrapped.__map1357 = 1; readPad = wrapped; try { WIN.readPad = wrapped; } catch (_) {}
    } catch (e) { ERR('hookPad', e); }
  }
  /* LT / right-click / USE with the map: open the full map unless aiming at something you use (door, chest, table...) */
  const USE_RX = /DOOR|CHEST|CRAFT|TABLE|BED|FURN|TV|GATE|TRAP|LEVER|BUTTON|ANVIL|BARREL|PORTAL|JUKE|SIGN|BELL|LOOM|OVEN|ALTAR|SHRINE|CAULD|LECTERN|SAFE|MAILBOX/;
  let useSet = null;
  function usable(id) { try { if (!useSet) { useSet = new Set(); for (const k in T) if (USE_RX.test(k)) useSet.add(T[k]); } return useSet.has(id); } catch (_) { return false; } }
  function hookUse() {
    try {
      if (typeof useItem !== 'function' || useItem.__map1357) return;
      const orig = useItem;
      const wrapped = function () {
        try {
          if (live() && mapHeld() && !menuOpen && !paused && !U.open) {
            let tb = 0; try { const r = raycast(5); tb = r ? getB(...r.hit) : 0; } catch (_) {}
            if (!usable(tb)) { open(); return; }
          }
        } catch (e) { ERR('use', e); }
        return orig.apply(this, arguments);
      };
      wrapped.__map1357 = 1; useItem = wrapped; try { WIN.useItem = wrapped; } catch (_) {}
    } catch (e) { ERR('hookUse', e); }
  }
  /* keyboard: M toggles; while open, keys go to the map only */
  WIN.addEventListener('keydown', e => {
    try {
      if (U.open) {
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
        const c = e.code;
        if (c === 'Escape' || c === 'KeyM' || c === 'KeyB') close();
        else if (c === 'Equal' || c === 'NumpadAdd' || c === 'KeyE') zoomBy(1.5);
        else if (c === 'Minus' || c === 'NumpadSubtract' || c === 'KeyQ') zoomBy(1 / 1.5);
        else if (c === 'ArrowLeft' || c === 'KeyA') panPx(60, 0); else if (c === 'ArrowRight' || c === 'KeyD') panPx(-60, 0);
        else if (c === 'ArrowUp' || c === 'KeyW') panPx(0, 60); else if (c === 'ArrowDown' || c === 'KeyS') panPx(0, -60);
        else if (c === 'KeyC' || c === 'Space') goMe();
        return;
      }
      if (e.code === 'KeyM' && live() && mapHeld() && !menuOpen && !paused && !e.repeat) { e.preventDefault(); open(); }
    } catch (err) { ERR('key', err); }
  }, true);
  WIN.addEventListener('keyup', e => { if (U.open) { e.stopImmediatePropagation(); } }, true);
  document.addEventListener('mousemove', e => { try { if (U.open && document.pointerLockElement && (fast() ? FV.cur.z : view.z) > 1.01) panPx(-e.movementX, -e.movementY, 1); } catch (_) {} }, true);
  WIN.addEventListener('wheel', e => { if (U.open) { e.stopImmediatePropagation(); e.stopPropagation(); } }, {capture: true, passive: true});

  /* "Map" pill next to the held sheet (tap to open); shows LT / R3 when a controller is in use */
  const pv = {v: null};
  function placePill() {
    try {
      if (!pill) { ensureCss(); pill = el('button', {id: 'map1357pill', 'data-testid': 'held-map-open'}, document.body, 'Map');
        pill.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); open(); }); }
      const show = live() && mapHeld() && !U.open && !menuOpen && !paused && !(typeof DIM !== 'undefined' && DIM.cur);
      const M = WIN.__map1317, plane = show && M && M.sheet && M.sheet(), THREE = T3();
      if (!show || !plane || !plane.visible || !THREE || typeof camera === 'undefined') { pill.classList.remove('on'); return; }
      let vc = camera; try { const R = WIN.__fpa && __fpa.rig && __fpa.rig(); if (R && R.parent && R.parent.isCamera) vc = R.parent; } catch (_) {}   // the hands' camera draws the sheet
      const p = plane.geometry.parameters; plane.updateWorldMatrix(true, false);
      const v = pv.v || (pv.v = new THREE.Vector3());
      v.set(-p.width / 2, p.height / 2, 0).applyMatrix4(plane.matrixWorld).project(vc);   // top-left corner: the pill sits just left of it
      const vw = WIN.innerWidth, vh = WIN.innerHeight; let x = (v.x * 0.5 + 0.5) * vw - (pill.offsetWidth || 90) - 8, y = (-v.y * 0.5 + 0.5) * vh + 40;
      pill.innerHTML = padNow() ? '&#128269; Map <small>LT</small>' : '&#128269; Map';
      x = Math.min(vw - 110, Math.max(8, x)); y = Math.min(vh - 50, Math.max(8, y));
      pill.style.left = x.toFixed(0) + 'px'; pill.style.top = y.toFixed(0) + 'px'; pill.classList.add('on');
      U.pillXY = [Math.round(x), Math.round(y)];
    } catch (e) { ERR('pill', e); }
  }
  function install() { hookPad(); hookUse(); hookRender1367(); }
  install();
  [500, 2000, 6000, 15000].forEach(t => setTimeout(install, t));
  setInterval(function () { try { install(); if (live() && mapHeld()) loadHD(); placePill(); if (U.open && (!live() || dead)) close(); } catch (e) { ERR('int', e); } }, 250);
})(typeof window !== 'undefined' ? window : this);
