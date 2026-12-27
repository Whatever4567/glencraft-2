
/* GLX-FP-PROPS-SCULPT v2 (Skulpter): additive first-person close-up held props + wrist bracer trim
   for the v1.2.333/v1.2.334 camera-locked viewmodel rig (glx_fp_viewmodel_333).
   - Sculpted held torch (tapered haft, spiral twine wrap, iron butt cap, forged basket cage,
     charred crown with glowing embers, layered live-flickering flame)
   - Sculpted held quartz lantern (wrought-iron cage with diagonal lattice guards, brass hinge & clasp,
     bevelled roof + handle ring, faceted quartz crystal glow core, inner candle + flickering flame)
   - Sculpted shields: Highland Targe (concentric Celtic brass rings, spike umbo, rim lacing, arm strap),
     Wooden Shield (bevelled oak planks, forged corner brackets, Scottish saltire relief, iron boss),
     Iron Shield (fluted steel ribs, forged rim rivets, embossed diamond crest)
   - Stitched leather forearm bracer with Celtic brass trim, cross-laced thongs, and buckle seated
     cleanly behind v1.2.334's woven stitched linen cuff on both arms
   Purely additive: zero old code changed. Replaced crude held meshes are only hidden (visible=false) while
   active and restored when off.
   Off-switch: ?noFpProps=1, window.__noFpProps = 1, or localStorage.noFpProps === '1'. */
(function glxFpPropsSculpt(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var offQ = qs.indexOf('noFpProps=1') >= 0;
  try { if (W.localStorage && W.localStorage.getItem('noFpProps') === '1') offQ = true; } catch (_) {}
  if (offQ) W.__noFpProps = 1;

  var S = W.__fpProps = {
    ver: 'fp-props-2', on: 0, active: 0, rigFound: 0, cuffs: 0, frames: 0,
    torchShown: 0, lanternShown: 0, shieldShown: 0, hiddenOld: 0, restored: 0, draws: 0, kind: '', id: 0, err: null
  };
  function ERR(where, e) { if (!S.err) S.err = where + ': ' + String((e && e.message) || e).slice(0, 180); }
  function isOff() {
    if (offQ || W.__noFpProps) return true;
    try { if (W.localStorage && W.localStorage.getItem('noFpProps') === '1') return true; } catch (_) {}
    return false;
  }
  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getHeld() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }

  // ---------- capture the viewmodel rig when the 333/334 module adds it to its private scene ----------
  var rig = null;
  function hookAdd() {
    var T = T3();
    if (!T || !T.Object3D || T.Object3D.prototype.add.__fpProps) return;
    var orig = T.Object3D.prototype.add;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try {
        for (var i = 0; i < arguments.length; i++) {
          var o = arguments[i];
          if (o && o.name === 'glx_fp_viewmodel_333') { rig = o; S.rigFound = 1; }
        }
      } catch (_) {}
      return r;
    };
    for (var k in orig) if (!(k in wrapped)) try { wrapped[k] = orig[k]; } catch (_) {}
    wrapped.__fpProps = 1;
    T.Object3D.prototype.add = wrapped;
  }
  hookAdd();

  // ---------- geometry helpers: merge small parts per material -> one draw call per material ----------
  function Builder(T) { this.T = T; this.bins = {}; this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.p = new T.Vector3(); this.s = new T.Vector3(); }
  Builder.prototype.add = function (matKey, geo, px, py, pz, rx, ry, rz, sx, sy, sz) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    this.e.set(rx || 0, ry || 0, rz || 0, 'XYZ');
    this.q.setFromEuler(this.e);
    this.p.set(px || 0, py || 0, pz || 0);
    this.s.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    this.m.compose(this.p, this.q, this.s);
    g.applyMatrix4(this.m);
    (this.bins[matKey] || (this.bins[matKey] = [])).push(g);
    return this;
  };
  Builder.prototype.build = function (T, mats, name) {
    var grp = new T.Group();
    grp.name = name;
    grp.frustumCulled = false;
    grp.userData.__fpProps = 1;
    for (var key in this.bins) {
      var list = this.bins[key], n = 0, i, j;
      for (i = 0; i < list.length; i++) n += list[i].attributes.position.count;
      var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), o = 0;
      for (i = 0; i < list.length; i++) {
        var a = list[i].attributes.position.array, b = list[i].attributes.normal.array;
        for (j = 0; j < a.length; j++) { pos[o + j] = a[j]; nor[o + j] = b[j]; }
        o += a.length;
        list[i].dispose();
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
      var mesh = new T.Mesh(geo, mats[key]);
      mesh.name = name + '_' + key;
      mesh.frustumCulled = false;
      mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.userData.__fpProps = 1;
      mesh.userData.__mcSkip = 1;
      grp.add(mesh);
    }
    return grp;
  };
  function lam(T, color, emissive, extra) {
    var o = { color: color, emissive: emissive || 0x000000 };
    if (extra) for (var k in extra) o[k] = extra[k];
    var m = new T.MeshLambertMaterial(o);
    m.userData.__mcSkip = 1;
    return m;
  }

  var MATS = null;
  function mats(T) {
    if (MATS) return MATS;
    MATS = {
      wood: lam(T, 0x7a5230, 0x0a0603),
      woodDark: lam(T, 0x4e331c, 0x060402),
      char: lam(T, 0x1d1714, 0x050302),
      coalGlow: lam(T, 0xd8440a, 0xa82a04),
      iron: lam(T, 0x474a50, 0x060607),
      ironLight: lam(T, 0x7a7f86, 0x0a0a0c),
      wrap: lam(T, 0x8e7652, 0x080604),
      wrapDark: lam(T, 0x695437, 0x060402),
      flameOut: lam(T, 0xff7a1a, 0xd84c06),
      flameMid: lam(T, 0xffb430, 0xe88012),
      flameCore: lam(T, 0xfff3ba, 0xffd878),
      ember: lam(T, 0xff9a30, 0xff6a10),
      glass: lam(T, 0xffe29a, 0x9e6e22, { transparent: true, opacity: 0.36, depthWrite: false }),
      quartz: lam(T, 0xfff0c8, 0xc8963c, { transparent: true, opacity: 0.62, depthWrite: false }),
      candle: lam(T, 0xf1e6c8, 0x1c1509),
      wick: lam(T, 0x201812, 0x000000),
      leather: lam(T, 0x5c3921, 0x080503),
      leatherEdge: lam(T, 0x3b2212, 0x050302),
      stitch: lam(T, 0xdcc89e, 0x0a0806),
      brass: lam(T, 0xba9240, 0x181005),
      brassBright: lam(T, 0xd8b056, 0x221808),
      cuffRoll: lam(T, 0xcfc1a1, 0x0c0a07),
      cuffShade: lam(T, 0xb3a281, 0x0a0806),
      plank: lam(T, 0x8c6036, 0x0a0603),
      plankAlt: lam(T, 0x6e4926, 0x080502),
      hide: lam(T, 0x6e4125, 0x080402),
      hideDark: lam(T, 0x482815, 0x050302),
      steel: lam(T, 0x9ea5ae, 0x0c0d10),
      steelBright: lam(T, 0xc0c7d0, 0x101216),
      paint: lam(T, 0x2a4d7d, 0x040812),
      paintW: lam(T, 0xeae6da, 0x121212)
    };
    return MATS;
  }

  // ---------- held torch: built along +Y, grip (origin) ~22% up from the butt ----------
  var torchFlameG = null;
  function buildTorch(T) {
    var B = new Builder(T);
    var PI = Math.PI;
    // tapered wooden haft with faceted bevelled pommel & iron butt cap
    B.add('wood', new T.CylinderGeometry(0.0142, 0.0098, 0.268, 10), 0, 0.066, 0);
    B.add('woodDark', new T.CylinderGeometry(0.0105, 0.0095, 0.048, 10), 0, -0.044, 0);
    B.add('iron', new T.CylinderGeometry(0.0106, 0.0085, 0.016, 10), 0, -0.072, 0);
    B.add('ironLight', new T.SphereGeometry(0.0086, 8, 6), 0, -0.080, 0, 0, 0, 0, 1, 0.55, 1);
    // layered spiral twine wrap around the grip
    B.add('wrap', new T.CylinderGeometry(0.0136, 0.0126, 0.052, 10), 0, 0.004, 0);
    for (var w = 0; w < 5; w++) {
      B.add('wrapDark', new T.TorusGeometry(0.0134 + w * 0.0002, 0.0014, 5, 12), 0, -0.016 + w * 0.010, 0, PI / 2 + 0.14, 0, 0);
    }
    // forged iron grip bands with tiny side rivets
    B.add('iron', new T.CylinderGeometry(0.0150, 0.0150, 0.009, 12), 0, -0.022, 0);
    B.add('iron', new T.CylinderGeometry(0.0154, 0.0154, 0.009, 12), 0, 0.032, 0);
    B.add('ironLight', new T.SphereGeometry(0.0022, 5, 4), 0.0152, -0.022, 0);
    B.add('ironLight', new T.SphereGeometry(0.0022, 5, 4), -0.0152, 0.032, 0);
    // forged iron cup collar + ornate 6-prong brazier basket cradling the crown
    B.add('iron', new T.CylinderGeometry(0.0210, 0.0150, 0.026, 12), 0, 0.178, 0);
    B.add('ironLight', new T.TorusGeometry(0.0214, 0.0026, 6, 14), 0, 0.191, 0, PI / 2, 0, 0);
    B.add('ironLight', new T.TorusGeometry(0.0242, 0.0022, 6, 14), 0, 0.224, 0, PI / 2, 0, 0);
    for (var i = 0; i < 6; i++) {
      var a = i * PI / 3 + PI / 6;
      B.add('iron', new T.BoxGeometry(0.0038, 0.040, 0.0038), Math.cos(a) * 0.0218, 0.210, Math.sin(a) * 0.0218, Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14);
    }
    // charred pitch-soaked crown + glowing ember coals peeking between the cage bars
    B.add('char', new T.CylinderGeometry(0.0205, 0.0165, 0.040, 10), 0, 0.210, 0);
    B.add('char', new T.SphereGeometry(0.0205, 10, 6), 0, 0.228, 0, 0, 0, 0, 1, 0.52, 1);
    for (var e = 0; e < 5; e++) {
      var ea = e * PI * 2 / 5 + 0.3;
      B.add('coalGlow', new T.DodecahedronGeometry(0.0068, 0), Math.cos(ea) * 0.014, 0.226 + (e % 2) * 0.006, Math.sin(ea) * 0.014);
    }
    var g = B.build(T, mats(T), 'fpProps_torch');

    // separate flame sub-group so we can gently flicker scale/sway without allocating
    var F = new Builder(T);
    F.add('flameOut', new T.ConeGeometry(0.025, 0.090, 9), 0, 0.042, 0, 0, PI / 8, 0.05);
    F.add('flameOut', new T.SphereGeometry(0.021, 9, 6), 0, 0.010, 0, 0, 0, 0, 1, 0.85, 1);
    F.add('flameMid', new T.ConeGeometry(0.0165, 0.066, 8), 0.002, 0.034, 0, 0, 0, -0.06);
    F.add('flameCore', new T.ConeGeometry(0.0092, 0.038, 7), 0, 0.020, 0);
    F.add('ember', new T.TetrahedronGeometry(0.0032), 0.021, 0.078, 0.006);
    F.add('ember', new T.TetrahedronGeometry(0.0026), -0.015, 0.096, -0.008);
    F.add('ember', new T.TetrahedronGeometry(0.0023), 0.007, 0.110, 0.012);
    torchFlameG = F.build(T, mats(T), 'fpProps_torch_flame');
    torchFlameG.position.set(0, 0.236, 0);
    g.add(torchFlameG);
    return g;
  }

  // ---------- held quartz lantern: built along +Y, centred on the grip origin ----------
  var lanternFlameG = null;
  function buildLantern(T) {
    var B = new Builder(T);
    var PI = Math.PI;
    var hw = 0.040;
    // stepped bevelled base plate with corner feet
    B.add('iron', new T.BoxGeometry(0.094, 0.010, 0.094), 0, -0.070, 0);
    B.add('ironLight', new T.BoxGeometry(0.100, 0.0045, 0.100), 0, -0.076, 0);
    for (var i = 0; i < 4; i++) {
      var sx = (i & 1) ? 1 : -1, sz = (i & 2) ? 1 : -1;
      B.add('iron', new T.BoxGeometry(0.0075, 0.106, 0.0075), sx * hw, -0.014, sz * hw);
      B.add('brass', new T.SphereGeometry(0.0026, 5, 4), sx * (hw + 0.002), 0.036, sz * (hw + 0.002));
      B.add('brass', new T.SphereGeometry(0.0026, 5, 4), sx * (hw + 0.002), -0.064, sz * (hw + 0.002));
      B.add('iron', new T.BoxGeometry(0.012, 0.006, 0.012), sx * 0.040, -0.080, sz * 0.040);
    }
    // mid horizontal bands + diagonal wrought-iron lattice guards on each face
    B.add('ironLight', new T.BoxGeometry(0.086, 0.004, 0.004), 0, -0.014, hw);
    B.add('ironLight', new T.BoxGeometry(0.086, 0.004, 0.004), 0, -0.014, -hw);
    B.add('ironLight', new T.BoxGeometry(0.004, 0.004, 0.086), hw, -0.014, 0);
    B.add('ironLight', new T.BoxGeometry(0.004, 0.004, 0.086), -hw, -0.014, 0);
    // diagonal lattice bars on front & back
    B.add('iron', new T.BoxGeometry(0.0028, 0.118, 0.0028), 0, -0.014, hw + 0.001, 0, 0, 0.64);
    B.add('iron', new T.BoxGeometry(0.0028, 0.118, 0.0028), 0, -0.014, hw + 0.001, 0, 0, -0.64);
    B.add('iron', new T.BoxGeometry(0.0028, 0.118, 0.0028), 0, -0.014, -hw - 0.001, 0, 0, 0.64);
    B.add('iron', new T.BoxGeometry(0.0028, 0.118, 0.0028), 0, -0.014, -hw - 0.001, 0, 0, -0.64);
    // brass door hinge (left) and clasp latch (right) on front frame
    B.add('brass', new T.CylinderGeometry(0.0024, 0.0024, 0.018, 6), -hw - 0.003, 0.008, hw + 0.002);
    B.add('brass', new T.CylinderGeometry(0.0024, 0.0024, 0.018, 6), -hw - 0.003, -0.036, hw + 0.002);
    B.add('brassBright', new T.BoxGeometry(0.005, 0.014, 0.006), hw + 0.003, -0.014, hw + 0.002);
    // glass panes (slightly inset)
    var gp = hw - 0.003;
    B.add('glass', new T.BoxGeometry(0.074, 0.098, 0.003), 0, -0.014, gp);
    B.add('glass', new T.BoxGeometry(0.074, 0.098, 0.003), 0, -0.014, -gp);
    B.add('glass', new T.BoxGeometry(0.003, 0.098, 0.074), gp, -0.014, 0);
    B.add('glass', new T.BoxGeometry(0.003, 0.098, 0.074), -gp, -0.014, 0);
    // faceted quartz crystal prisms cradling the inner candle
    B.add('quartz', new T.OctahedronGeometry(0.022, 0), 0, -0.024, 0, 0, PI / 4, 0, 0.85, 1.45, 0.85);
    B.add('candle', new T.CylinderGeometry(0.012, 0.0135, 0.044, 10), 0, -0.042, 0);
    B.add('wick', new T.CylinderGeometry(0.0016, 0.0016, 0.010, 5), 0, -0.015, 0);
    // stepped pyramidal roof + chimney vent + top handle ring
    B.add('iron', new T.BoxGeometry(0.098, 0.008, 0.098), 0, 0.042, 0);
    B.add('iron', new T.CylinderGeometry(0.032, 0.066, 0.024, 4), 0, 0.056, 0, 0, PI / 4, 0);
    B.add('ironLight', new T.CylinderGeometry(0.016, 0.022, 0.010, 6), 0, 0.071, 0);
    B.add('brass', new T.TorusGeometry(0.0175, 0.0032, 6, 16), 0, 0.092, 0);
    B.add('iron', new T.CylinderGeometry(0.0038, 0.0038, 0.012, 6), 0, 0.078, 0);
    var g = B.build(T, mats(T), 'fpProps_lantern');
    g.traverse(function (o) {
      if (o.isMesh && (o.material === MATS.glass || o.material === MATS.quartz)) o.renderOrder = 5;
    });
    // live inner flame sub-group
    var F = new Builder(T);
    F.add('flameMid', new T.ConeGeometry(0.0085, 0.026, 7), 0, 0.010, 0);
    F.add('flameCore', new T.ConeGeometry(0.0044, 0.014, 6), 0, 0.006, 0);
    lanternFlameG = F.build(T, mats(T), 'fpProps_lantern_flame');
    lanternFlameG.position.set(0, -0.008, 0);
    g.add(lanternFlameG);
    return g;
  }

  // ---------- held shields: built in the XY plane, centred on the grip origin ----------
  function heaterShape(T, w, top, bot, inset) {
    var sh = new T.Shape();
    var hw = w * 0.5 - inset;
    sh.moveTo(-hw, top - inset);
    sh.lineTo(hw, top - inset);
    sh.lineTo(hw, top - (top - bot) * 0.42);
    sh.quadraticCurveTo(hw * 0.92, bot + (top - bot) * 0.16 + inset, 0, bot + inset);
    sh.quadraticCurveTo(-hw * 0.92, bot + (top - bot) * 0.16 + inset, -hw, top - (top - bot) * 0.42);
    sh.closePath();
    return sh;
  }
  function buildShield(T, variant) {
    var B = new Builder(T);
    var PI = Math.PI;
    if (variant === 'targe') {
      // round Highland targe: hide-covered boards, concentric embossed brass knot rings, central spike umbo,
      // double stud rings, stitched leather rim, buckled forearm strap on back
      B.add('hideDark', new T.CylinderGeometry(0.114, 0.114, 0.014, 28), 0, 0, 0, PI / 2, 0, 0);
      B.add('hide', new T.CylinderGeometry(0.105, 0.105, 0.016, 28), 0, 0, 0.001, PI / 2, 0, 0);
      B.add('leatherEdge', new T.TorusGeometry(0.108, 0.0060, 7, 28), 0, 0, 0.004);
      // rim leather lacing stitches
      for (var st = 0; st < 20; st++) {
        var sa = st / 20 * PI * 2;
        B.add('stitch', new T.BoxGeometry(0.0025, 0.0065, 0.003), Math.cos(sa) * 0.108, Math.sin(sa) * 0.108, 0.009, 0, 0, sa + PI / 2);
      }
      // central brass boss + forged steel spike umbo
      B.add('brass', new T.SphereGeometry(0.032, 14, 8), 0, 0, 0.010, 0, 0, 0, 1, 1, 0.55);
      B.add('brassBright', new T.TorusGeometry(0.032, 0.0038, 6, 18), 0, 0, 0.010);
      B.add('steelBright', new T.ConeGeometry(0.0095, 0.034, 8), 0, 0, 0.034, PI / 2, 0, 0);
      // concentric Celtic embossed rings + radial spokes
      B.add('brass', new T.TorusGeometry(0.064, 0.0026, 5, 28), 0, 0, 0.010);
      B.add('hideDark', new T.TorusGeometry(0.088, 0.0024, 5, 28), 0, 0, 0.0095);
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * PI * 2;
        B.add('brassBright', new T.SphereGeometry(0.0064, 6, 5), Math.cos(a) * 0.078, Math.sin(a) * 0.078, 0.0105, 0, 0, 0, 1, 1, 0.6);
      }
      for (var j = 0; j < 8; j++) {
        var b = j / 8 * PI * 2 + PI / 8;
        B.add('brass', new T.SphereGeometry(0.0050, 6, 5), Math.cos(b) * 0.050, Math.sin(b) * 0.050, 0.0105, 0, 0, 0, 1, 1, 0.6);
        B.add('brass', new T.BoxGeometry(0.0028, 0.022, 0.002), Math.cos(b) * 0.050, Math.sin(b) * 0.050, 0.010, 0, 0, b + PI / 2);
      }
      // back: wooden boards + leather arm strap with brass buckle and grip handle
      B.add('woodDark', new T.BoxGeometry(0.016, 0.115, 0.010), 0.032, 0, -0.012);
      B.add('leather', new T.BoxGeometry(0.086, 0.020, 0.010), -0.012, 0, -0.013);
      B.add('brass', new T.BoxGeometry(0.014, 0.024, 0.012), -0.034, 0, -0.014);
      return B.build(T, mats(T), 'fpProps_shield_targe');
    }
    var iron = variant === 'iron';
    var top = 0.106, bot = -0.128;
    var rimGeo = new T.ExtrudeGeometry(heaterShape(T, 0.194, top, bot, 0), { depth: 0.013, bevelEnabled: true, bevelThickness: 0.0032, bevelSize: 0.0032, bevelSegments: 1, curveSegments: 6 });
    B.add(iron ? 'ironLight' : 'leatherEdge', rimGeo, 0, 0, -0.008);
    var faceGeo = new T.ExtrudeGeometry(heaterShape(T, 0.194, top, bot, 0.011), { depth: 0.006, bevelEnabled: false, curveSegments: 6 });
    B.add(iron ? 'steel' : 'plank', faceGeo, 0, 0, 0.004);
    if (!iron) {
      // oak plank seams + Scottish blue/white saltire relief + forged iron corner brackets & lower band
      for (var k = -1; k <= 1; k++) B.add('plankAlt', new T.BoxGeometry(0.003, 0.196, 0.0022), k * 0.042, -0.012, 0.0105);
      B.add('paint', new T.BoxGeometry(0.154, 0.098, 0.0018), 0, 0.022, 0.0108);
      B.add('paintW', new T.BoxGeometry(0.165, 0.015, 0.0022), 0, 0.022, 0.0114, 0, 0, 0.54);
      B.add('paintW', new T.BoxGeometry(0.165, 0.015, 0.0022), 0, 0.022, 0.0114, 0, 0, -0.54);
      B.add('iron', new T.BoxGeometry(0.164, 0.011, 0.0035), 0, -0.046, 0.0116);
      // forged iron top corner brackets
      B.add('iron', new T.BoxGeometry(0.032, 0.010, 0.004), -0.072, 0.092, 0.0115);
      B.add('iron', new T.BoxGeometry(0.032, 0.010, 0.004),  0.072, 0.092, 0.0115);
    } else {
      // fluted steel cross ribs + radiating diagonal ribs + embossed Highland diamond crest
      B.add('steelBright', new T.BoxGeometry(0.013, 0.205, 0.0045), 0, -0.006, 0.0115);
      B.add('steelBright', new T.BoxGeometry(0.158, 0.013, 0.0045), 0, 0.028, 0.0115);
      B.add('ironLight', new T.BoxGeometry(0.125, 0.007, 0.0035), 0, 0.008, 0.011, 0, 0, 0.62);
      B.add('ironLight', new T.BoxGeometry(0.125, 0.007, 0.0035), 0, 0.008, 0.011, 0, 0, -0.62);
      B.add('brass', new T.OctahedronGeometry(0.030, 0), 0, 0.006, 0.011, 0, 0, 0, 0.9, 1.1, 0.22);
    }
    B.add(iron ? 'steelBright' : 'ironLight', new T.SphereGeometry(0.025, 12, 8), 0, 0.006, 0.0125, 0, 0, 0, 1, 1, 0.62);
    var rv = [[-0.074, 0.092], [0.074, 0.092], [-0.082, 0.030], [0.082, 0.030], [-0.068, -0.035], [0.068, -0.035], [0, -0.110]];
    for (var q = 0; q < rv.length; q++) B.add('brassBright', new T.SphereGeometry(0.0048, 6, 4), rv[q][0], rv[q][1], 0.011, 0, 0, 0, 1, 1, 0.6);
    B.add('woodDark', new T.BoxGeometry(0.015, 0.096, 0.011), 0, 0.0, -0.016);
    return B.build(T, mats(T), 'fpProps_shield_' + variant);
  }

  // ---------- wrist cuff + embossed leather bracer (fits cleanly behind v1.2.334's stitched linen cuff) ----------
  function buildCuff(T, side) {
    var B = new Builder(T);
    var PI = Math.PI;
    var H = PI / 2;
    // soft rolled sleeve folds stacked behind v1.2.334's z=0.024..0.048 stitched cuff
    B.add('cuffRoll', new T.TorusGeometry(0.0478, 0.0080, 7, 20), 0, -0.004, 0.062, 0, 0, 0, 1, 0.92, 1);
    B.add('cuffShade', new T.TorusGeometry(0.0502, 0.0058, 6, 20), 0, -0.0045, 0.077, 0, 0, 0, 1, 0.92, 1);
    // stitched leather wrist bracer wrapped around the forearm
    B.add('leather', new T.CylinderGeometry(0.0568, 0.0608, 0.072, 20, 1, true), 0, -0.005, 0.120, H);
    // rolled leather borders + Celtic brass edge trim rings
    B.add('leatherEdge', new T.TorusGeometry(0.0572, 0.0034, 5, 20), 0, -0.005, 0.085, 0, 0, 0, 1, 0.92, 1);
    B.add('leatherEdge', new T.TorusGeometry(0.0612, 0.0034, 5, 20), 0, -0.005, 0.155, 0, 0, 0, 1, 0.92, 1);
    B.add('brass', new T.TorusGeometry(0.0580, 0.0016, 4, 20), 0, -0.005, 0.089, 0, 0, 0, 1, 0.92, 1);
    B.add('brass', new T.TorusGeometry(0.0618, 0.0016, 4, 20), 0, -0.005, 0.151, 0, 0, 0, 1, 0.92, 1);
    // saddle-stitch rows near both edges
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * PI * 2;
      var c = Math.cos(a), s = Math.sin(a);
      B.add('stitch', new T.BoxGeometry(0.0022, 0.0022, 0.0058), c * 0.0582, -0.005 + s * 0.0532, 0.094, 0, 0, a);
      B.add('stitch', new T.BoxGeometry(0.0022, 0.0022, 0.0058), c * 0.0620, -0.005 + s * 0.0568, 0.146, 0, 0, a);
    }
    // two buckled leather straps crossing the bracer
    B.add('leatherEdge', new T.CylinderGeometry(0.0590, 0.0602, 0.010, 20, 1, true), 0, -0.005, 0.108, H);
    B.add('leatherEdge', new T.CylinderGeometry(0.0602, 0.0614, 0.010, 20, 1, true), 0, -0.005, 0.134, H);
    // sculpted brass buckle on top (+Y) of wrist
    var by = -0.005 + 0.0605;
    B.add('brassBright', new T.BoxGeometry(0.022, 0.0046, 0.017), 0, by, 0.121);
    B.add('leather', new T.BoxGeometry(0.014, 0.0050, 0.0095), 0, by + 0.0004, 0.121);
    B.add('brassBright', new T.BoxGeometry(0.0024, 0.0032, 0.015), 0, by + 0.0024, 0.121);
    // four brass corner studs flanking the straps
    B.add('brassBright', new T.SphereGeometry(0.0030, 6, 5),  side * 0.031, by - 0.009, 0.108);
    B.add('brassBright', new T.SphereGeometry(0.0030, 6, 5), -side * 0.031, by - 0.009, 0.108);
    B.add('brassBright', new T.SphereGeometry(0.0030, 6, 5),  side * 0.031, by - 0.009, 0.134);
    B.add('brassBright', new T.SphereGeometry(0.0030, 6, 5), -side * 0.031, by - 0.009, 0.134);
    var g = B.build(T, mats(T), side > 0 ? 'fpProps_cuffR' : 'fpProps_cuffL');
    g.scale.set(1.13, 1.13, 1.0);
    g.traverse(function (o) { if (o.isMesh && (o.material === MATS.leather || o.material === MATS.leatherEdge)) o.material.side = T.DoubleSide; });
    return g;
  }

  // ---------- runtime ----------
  var cuffR = null, cuffL = null, torchM = null, lanternM = null;
  var shieldM = {};
  function hideProps() {
    if (torchM) torchM.visible = false;
    if (lanternM) lanternM.visible = false;
    for (var k in shieldM) shieldM[k].visible = false;
  }
  var hidden = [];
  var hiddenFor = null;

  function armByName(nm) {
    if (!rig) return null;
    for (var i = 0; i < rig.children.length; i++) if (rig.children[i].name === nm) return rig.children[i];
    return null;
  }
  function ensureCuffs(T) {
    if (cuffR && cuffL) return;
    var aR = armByName('vm333_armR'), aL = armByName('vm333_armL');
    if (aR && !cuffR) { cuffR = buildCuff(T, +1); aR.add(cuffR); S.cuffs++; }
    if (aL && !cuffL) { cuffL = buildCuff(T, -1); aL.add(cuffL); S.cuffs++; }
  }

  function restoreOld() {
    for (var i = 0; i < hidden.length; i++) {
      var h = hidden[i];
      if (h.o && h.o.userData && h.o.userData.__fpPropsHidden) { h.o.visible = h.v; delete h.o.userData.__fpPropsHidden; S.restored++; }
    }
    hidden.length = 0;
    hiddenFor = null;
  }
  function isLegacyHidden(o) {
    var nm = o.name ? String(o.name).toLowerCase() : '';
    return nm === 'cubeitem' || (o.userData && o.userData.cubeItem) ||
      nm.indexOf('fist') >= 0 || nm.indexOf('glove') >= 0 || nm.indexOf('1285') >= 0 || nm.indexOf('hand') >= 0;
  }
  function hideOld(c0) {
    if (hiddenFor === c0) {
      for (var k = 0; k < hidden.length; k++) if (hidden[k].o.visible) hidden[k].o.visible = false;
      return;
    }
    restoreOld();
    hiddenFor = c0;
    c0.traverse(function (o) {
      if (!o.isMesh || (o.userData && o.userData.__fpProps)) return;
      if (!o.visible || isLegacyHidden(o)) return;
      hidden.push({ o: o, v: o.visible });
      o.visible = false;
      if (!c0.userData) c0.userData = {};
      o.userData.__fpPropsHidden = 1;
      S.hiddenOld++;
    });
    if (c0.isMesh && c0.visible && !(c0.userData && c0.userData.__fpProps)) {
      hidden.push({ o: c0, v: c0.visible }); c0.visible = false;
      if (!c0.userData) c0.userData = {};
      c0.userData.__fpPropsHidden = 1; S.hiddenOld++;
    }
  }

  function propKind(id) {
    if (id === 67 || id === 257) return 'torch';
    if (id === 216) return 'lantern';
    if (id === 224) return 'shield_wood';
    if (id === 225) return 'shield_iron';
    if (id === 186) return 'shield_targe';
    return '';
  }

  var _cachedArmR = null, _cachedGripR = null;
  function gripSocket() {
    var aR = armByName('vm333_armR');
    if (!aR) { _cachedArmR = null; _cachedGripR = null; return null; }
    if (aR === _cachedArmR && _cachedGripR && _cachedGripR.parent) return _cachedGripR;
    var found = null;
    aR.traverse(function (o) { if (!found && o.name === 'vm333_gripR') found = o; });
    _cachedArmR = aR; _cachedGripR = found;
    return found;
  }

  function tick() {
    try {
      var off = isOff();
      S.on = off ? 0 : 1;
      S.frames++;
      if (off) {
        if (cuffR) cuffR.visible = false;
        if (cuffL) cuffL.visible = false;
        hideProps();
        restoreOld();
        S.active = 0; S.kind = ''; S.id = 0;
        return;
      }
      var T = T3();
      if (!T || !rig) return;
      ensureCuffs(T);
      if (cuffR) cuffR.visible = true;
      if (cuffL) cuffL.visible = true;
      var id = getSelId();
      var kind = propKind(id);
      S.id = id; S.kind = kind;
      if (!kind) {
        hideProps();
        restoreOld();
        S.active = 0;
        return;
      }
      var sock = gripSocket();
      if (!sock) return;
      var h = getHeld();
      var c0 = (h && h.children && h.children[0]) || null;
      if (!c0) { hideProps(); restoreOld(); S.active = 0; return; }
      S.active = 1;
      var now = performance.now() * 0.001;
      if (kind === 'torch') {
        if (!torchM) { torchM = buildTorch(T); }
        if (torchM.parent !== sock) sock.add(torchM);
        hideProps();
        torchM.position.set(0, 0, 0);
        torchM.rotation.set(0, 0, 0);
        torchM.scale.set(1, 1, 1);
        torchM.visible = true;
        if (torchFlameG) {
          var fl = 1.0 + Math.sin(now * 13.7) * 0.07 + Math.sin(now * 23.1) * 0.04;
          torchFlameG.scale.set(1.0 + Math.sin(now * 11.3) * 0.05, fl, 1.0 + Math.cos(now * 12.1) * 0.05);
          torchFlameG.rotation.z = Math.sin(now * 8.9) * 0.08;
        }
        hideOld(c0);
        S.torchShown++;
      } else if (kind === 'lantern') {
        if (!lanternM) { lanternM = buildLantern(T); }
        if (lanternM.parent !== sock) sock.add(lanternM);
        hideProps();
        lanternM.position.set(0, 0.012, 0);
        lanternM.rotation.set(0.05, 0.55, Math.sin(now * 2.4) * 0.03);
        lanternM.scale.set(1, 1, 1);
        lanternM.visible = true;
        if (lanternFlameG) {
          var lf = 1.0 + Math.sin(now * 15.2) * 0.09;
          lanternFlameG.scale.set(1, lf, 1);
        }
        hideOld(c0);
        S.lanternShown++;
      } else if (kind.indexOf('shield_') === 0) {
        var v = kind.slice(7);
        if (!shieldM[v]) shieldM[v] = buildShield(T, v);
        var sm = shieldM[v];
        if (sm.parent !== sock) sock.add(sm);
        hideProps();
        sm.position.set(0, 0.035, -0.035);
        sm.rotation.set(-0.10, 0.35, 0.0);
        sm.scale.set(1, 1, 1);
        sm.visible = true;
        hideOld(c0);
        S.shieldShown++;
      }
    } catch (e) { ERR('tick', e); }
  }

  function loop() {
    if (typeof started === 'undefined' || !started || (typeof paused !== 'undefined' && paused)) return;
    tick();
  }
  function start() {
    hookAdd();
    if (!W.__fpPropsLoop) { W.__fpPropsLoop = 1; setInterval(loop, 150); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  var n = 0, iv = setInterval(function () { hookAdd(); if (++n > 60) clearInterval(iv); }, 250);
})(typeof window !== 'undefined' ? window : this);
