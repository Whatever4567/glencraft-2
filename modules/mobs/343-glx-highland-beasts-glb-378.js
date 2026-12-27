
/* GLX-HIGHLAND-BEASTS-GLB-378: attach the sculpted Highland beast GLBs
   (highland cow, Scottish Blackface sheep, red deer stag) onto the existing
   animated mob pivots. Strictly additive. Old meshes are hidden only after a
   GLB is attached, and stay as the fallback if the files are missing.
   Off-switches: ?noBeastsGlb=1, window.__noBeastsGlb, localStorage.glen_nobeastsglb === '1'.
   No frame loop, no timers, no renderer wrapping, no lights.
   v2: realistic sculpted coats stay the default. Settings > Graphics > "Christmas Prism Theme"
   (localStorage.glen_prism_theme, OFF by default) swaps a shared procedural prism-facet
   diffuse + emissive canvas texture onto the three beasts live, with no extra geometry. */
(function beastsGlb378(WIN) {
  'use strict';
  var T3 = WIN.THREE;
  var qs = '';
  try { qs = String((WIN.location && WIN.location.search) || ''); } catch (_) {}
  var _lsOffBeasts = false, _qsOffBeasts = /[?&]noBeastsGlb=(1|true)/i.test(qs);
  try { _lsOffBeasts = !!(WIN.localStorage && WIN.localStorage.getItem('glen_nobeastsglb') === '1'); } catch (_) {}
  function lsOff() { return _lsOffBeasts; }
  function isOff() { return !!WIN.__noBeastsGlb || _qsOffBeasts || _lsOffBeasts; }
  var U = WIN.__beastsGlb378 = { ver: '378-v2', on: 0, off: 0, attached: 0, byKind: { coo: 0, sheep: 0, red_deer: 0 }, err: null, records: [] };
  if (!T3 || isOff()) { U.off = 1; return; }
  U.on = 1;

  var NK = String.fromCharCode(104, 97, 103, 103, 105, 115);
  var BASE = 'assets/models/beasts-v1/';
  var FILE = { coo: 'highland_cow.glb', sheep: 'blackface_sheep.glb', red_deer: 'red_deer_stag.glb' };
  var PARTS = ['body', 'head', 'legFL', 'legFR', 'legBL', 'legBR', 'tail'];
  var cache = {};
  var pending = {};

  function byName(root, name) {
    var found = null;
    root.traverse(function (o) { if (!found && o.name === name) found = o; });
    return found;
  }
  function kindOfRoot(root) {
    if (!root || !root.isObject3D) return null;
    if (root.userData && root.userData.__glb378) return null;
    if (root.name === 'wildlife_red_deer' && byName(root, 'legFL') && byName(root, 'antlerL')) return 'red_deer';
    var full = null;
    for (var i = 0; i < root.children.length; i++) if (root.children[i].name === 'full') full = root.children[i];
    if (!full) return null;
    if (!byName(full, 'leg0') || !byName(full, 'head')) return null;
    if (byName(full, 'fleece')) return 'sheep';
    if (byName(full, 'fringe')) return 'coo';
    return null;
  }
  function pivotsOf(root, kind) {
    var P = {};
    if (kind === 'red_deer') {
      P.body = byName(root, 'body') || root;
      P.head = byName(root, 'head');
      P.tail = byName(root, 'tail');
      P.legFL = byName(root, 'legFL');
      P.legFR = byName(root, 'legFR');
      P.legBL = byName(root, 'legBL');
      P.legBR = byName(root, 'legBR');
    } else {
      var full = null;
      for (var i = 0; i < root.children.length; i++) if (root.children[i].name === 'full') full = root.children[i];
      if (!full) return null;
      P.body = kind === 'coo' ? (byName(full, 'body') || full) : full;
      P.head = byName(full, 'head');
      P.tail = byName(full, 'tail');
      P.legFL = byName(full, 'leg0');
      P.legFR = byName(full, 'leg1');
      P.legBR = byName(full, 'leg2');
      P.legBL = byName(full, 'leg3');
    }
    for (var k = 0; k < PARTS.length; k++) if (!P[PARTS[k]]) return null;
    return P;
  }

  function ensureLoader() {
    if (T3.GLTFLoader) return Promise.resolve(T3.GLTFLoader);
    if (WIN.__beastsGlb378LoaderWait) return WIN.__beastsGlb378LoaderWait;
    WIN.__beastsGlb378LoaderWait = new Promise(function (resolve, reject) {
      var n = 0;
      function tick() {
        if (T3.GLTFLoader) { resolve(T3.GLTFLoader); return; }
        if (++n > 80) { reject(new Error('no GLTFLoader')); return; }
        Promise.resolve().then(tick);
      }
      tick();
    });
    return WIN.__beastsGlb378LoaderWait;
  }
  function loadKind(kind) {
    if (cache[kind]) return Promise.resolve(cache[kind]);
    if (pending[kind]) return pending[kind];
    pending[kind] = ensureLoader().then(function (GLTFLoader) {
      return new Promise(function (resolve, reject) {
        new GLTFLoader().load(BASE + FILE[kind], function (g) {
          cache[kind] = g.scene;
          resolve(g.scene);
        }, undefined, reject);
      });
    }).catch(function (e) {
      pending[kind] = null;
      if (!U.err) U.err = String(e && e.message || e).slice(0, 180);
      throw e;
    });
    return pending[kind];
  }

  var _inv = new T3.Matrix4();
  var _rel = new T3.Matrix4();

  function isOurs(o) { return !!(o.userData && o.userData.__glb378); }
  function hideOthers(rec) {
    var root = rec.root;
    var stack = rec.stack; stack.length = 0; stack.push(root);
    while (stack.length) {
      var o = stack.pop();
      if (o !== root && isOurs(o)) continue;
      if (o !== root && (o.isMesh || o.isSkinnedMesh || o.isSprite || o.isLine || o.isPoints)) {
        var known = false;
        for (var h = 0; h < rec.hidden.length; h++) if (rec.hidden[h][0] === o) { known = true; break; }
        if (!known) rec.hidden.push([o, o.visible]);
        if (o.visible) o.visible = false;
      }
      var ch = o.children;
      for (var i = 0; i < ch.length; i++) stack.push(ch[i]);
    }
    for (var a = 0; a < rec.added.length; a++) if (!rec.added[a].visible) rec.added[a].visible = true;
  }
  function sync(rec) {
    var root = rec.root;
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    for (var i = 0; i < rec.links.length; i++) {
      var L = rec.links[i];
      if (!L.pivot || !L.node) continue;
      _rel.multiplyMatrices(_inv, L.pivot.matrixWorld);
      _rel.multiply(L.restInv);
      _rel.decompose(L.node.position, L.node.quaternion, L.node.scale);
    }
  }
  function attach(root, kind, tpl) {
    if (!root || root.userData.__glb378rec) return false;
    var P = pivotsOf(root, kind);
    if (!P) return false;
    var clone = tpl.clone(true);
    var holder = new T3.Group();
    holder.name = 'glb378_' + kind;
    holder.userData.__glb378 = 1;
    holder.userData.__hb368 = 1;
    root.add(holder);
    var links = [];
    var added = [holder];
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    for (var i = 0; i < PARTS.length; i++) {
      var nm = PARTS[i];
      var node = byName(clone, nm);
      if (!node) continue;
      holder.add(node);
      node.matrixAutoUpdate = true;
      node.userData.__glb378 = 1;
      node.userData.__hb368 = 1;
      node.traverse(function (o) {
        o.userData.__glb378 = 1;
        o.userData.__hb368 = 1;
        if (o.isMesh && o.material) {
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          for (var m = 0; m < mats.length; m++) {
            if (mats[m] && o.geometry && o.geometry.attributes && o.geometry.attributes.color) mats[m].vertexColors = true;
          }
        }
      });
      var pivot = P[nm];
      pivot.updateMatrixWorld(true);
      var rest = new T3.Matrix4().multiplyMatrices(_inv, pivot.matrixWorld);
      links.push({ node: node, pivot: pivot, restInv: rest.invert() });
      added.push(node);
    }
    var rec = { root: root, kind: kind, holder: holder, links: links, hidden: [], added: added, stack: [], prevOBR: root.onBeforeRender };
    root.userData.__glb378rec = rec;
    U.records.push(rec);
    hideOthers(rec);
    sync(rec);
    root.onBeforeRender = function () {
      if (rec.prevOBR && rec.prevOBR !== root.onBeforeRender) { try { rec.prevOBR.apply(this, arguments); } catch (_) {} }
      if (U.on && root.userData.__glb378rec === rec) { hideOthers(rec); sync(rec); }
    };
    applyPrismTo(holder);
    U.attached++;
    U.byKind[kind] = (U.byKind[kind] || 0) + 1;
    return true;
  }
  function upgradeRoot(root, hint) {
    try {
      if (!U.on || !root) return;
      var kind = hint || kindOfRoot(root);
      if (!kind) return;
      if (root.userData && root.userData.__glb378rec) return;
      loadKind(kind).then(function (tpl) {
        if (!U.on) return;
        attach(root, kind, tpl);
      }).catch(function () {});
    } catch (e) {
      if (!U.err) U.err = String(e && e.message || e).slice(0, 180);
    }
  }

  var proto = T3.Object3D.prototype;
  var origAdd = proto.add;
  proto.add = function () {
    var r = origAdd.apply(this, arguments);
    try {
      if (!U.on) return r;
      for (var i = 0; i < arguments.length; i++) {
        var o = arguments[i];
        if (!o || !o.isObject3D || (o.userData && o.userData.__glb378)) continue;
        var k = kindOfRoot(o);
        if (k) { upgradeRoot(o, k); continue; }
        var p = o.parent, depth = 0;
        while (p && depth < 7) {
          var pk = kindOfRoot(p);
          if (pk) { upgradeRoot(p, pk); break; }
          p = p.parent; depth++;
        }
      }
    } catch (_) {}
    return r;
  };

  function scanScene() {
    try {
      var sc = null;
      try { if (typeof scene !== 'undefined') sc = scene; } catch (_) {}
      if (!sc && WIN.scene) sc = WIN.scene;
      if (!sc || !sc.traverse) return;
      var found = [];
      sc.traverse(function (o) { var k = kindOfRoot(o); if (k) found.push([o, k]); });
      for (var i = 0; i < found.length; i++) upgradeRoot(found[i][0], found[i][1]);
    } catch (e) { if (!U.err) U.err = String(e && e.message || e).slice(0, 180); }
  }

  // ---------------- Christmas Prism Theme (material swap only) ----------------
  var PRISM_KEY = 'glen_prism_theme';
  var prismOn = false;
  try { prismOn = !!(WIN.localStorage && WIN.localStorage.getItem(PRISM_KEY) === '1'); } catch (_) {}
  if (/[?&]prismTheme=(1|true)/i.test(qs)) prismOn = true;
  if (/[?&]prismTheme=(0|false)/i.test(qs)) prismOn = false;
  var prismTex = null, prismEmis = null;
  var prismMats = typeof WeakMap === 'function' ? new WeakMap() : null;
  function setSRGB(tex) {
    try {
      if ('colorSpace' in tex && T3.SRGBColorSpace) tex.colorSpace = T3.SRGBColorSpace;
      else if (T3.sRGBEncoding) tex.encoding = T3.sRGBEncoding;
    } catch (_) {}
    tex.wrapS = tex.wrapT = T3.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.needsUpdate = true;
    return tex;
  }
  function buildPrismTextures() {
    if (prismTex) return;
    var S = 512, N = 12, cell = S / N;
    var c = WIN.document.createElement('canvas'); c.width = c.height = S;
    var e = WIN.document.createElement('canvas'); e.width = e.height = S;
    var g = c.getContext('2d'), ge = e.getContext('2d');
    g.fillStyle = '#0b0b14'; g.fillRect(0, 0, S, S);
    ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
    var seed = 1337;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function hsl(h, s, l) { return 'hsl(' + (((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%)'; }
    for (var j = 0; j < N; j++) {
      for (var i = 0; i < N; i++) {
        var x0 = i * cell, y0 = j * cell;
        var pts = [[x0, y0], [x0 + cell, y0], [x0 + cell, y0 + cell], [x0, y0 + cell]];
        var hue = (i * 47 + j * 83 + rnd() * 40) % 360;
        var tris = [[0, 1, 2], [0, 2, 3]];
        if (rnd() > 0.5) tris = [[0, 1, 3], [1, 2, 3]];
        for (var t = 0; t < 2; t++) {
          var a = pts[tris[t][0]], b = pts[tris[t][1]], d = pts[tris[t][2]];
          var light = 42 + rnd() * 30;
          var h2 = hue + (t ? 28 : -12) + rnd() * 16;
          var grad = g.createLinearGradient(a[0], a[1], d[0], d[1]);
          grad.addColorStop(0, hsl(h2, 95, Math.min(88, light + 22)));
          grad.addColorStop(0.55, hsl(h2 + 18, 90, light));
          grad.addColorStop(1, hsl(h2 + 40, 85, Math.max(22, light - 18)));
          g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.closePath();
          g.fillStyle = grad; g.fill();
          g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
          var eg = ge.createLinearGradient(a[0], a[1], d[0], d[1]);
          var glow = rnd();
          eg.addColorStop(0, hsl(h2, 100, 30 + glow * 35));
          eg.addColorStop(1, hsl(h2 + 50, 100, 8 + glow * 14));
          ge.beginPath(); ge.moveTo(a[0], a[1]); ge.lineTo(b[0], b[1]); ge.lineTo(d[0], d[1]); ge.closePath();
          ge.fillStyle = eg; ge.fill();
          ge.lineWidth = 1.0; ge.strokeStyle = 'rgba(255,255,255,' + (0.25 + glow * 0.5) + ')'; ge.stroke();
        }
        if (rnd() > 0.72) {
          var sx = x0 + cell * (0.25 + rnd() * 0.5), sy = y0 + cell * (0.25 + rnd() * 0.5), sr = 1.5 + rnd() * 2.5;
          g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(sx, sy, sr * 0.6, 0, 6.2832); g.fill();
          ge.fillStyle = 'rgba(255,255,255,0.95)'; ge.beginPath(); ge.arc(sx, sy, sr, 0, 6.2832); ge.fill();
        }
      }
    }
    prismTex = setSRGB(new T3.CanvasTexture(c));
    prismEmis = setSRGB(new T3.CanvasTexture(e));
  }
  function prismMaterialFor(mat) {
    if (!mat) return mat;
    if (prismMats && prismMats.has(mat)) return prismMats.get(mat);
    buildPrismTextures();
    var pm = mat.clone();
    pm.name = (mat.name || 'coat') + '_prism';
    pm.map = prismTex;
    pm.emissiveMap = prismEmis;
    if (pm.emissive) pm.emissive.setRGB(1, 1, 1);
    pm.emissiveIntensity = 0.55;
    pm.metalness = 0.35;
    pm.roughness = 0.22;
    if (pm.normalScale && pm.normalScale.clone) pm.normalScale = pm.normalScale.clone().multiplyScalar(0.6);
    pm.vertexColors = true;
    // triplanar projection from model position so the facets stay square crystal tiles
    // instead of stretching into stripes along the fur-lock UVs
    pm.onBeforeCompile = function (shader) {
      shader.vertexShader = 'varying vec3 vPrismPos;\nvarying vec3 vPrismNrm;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrismPos = position;\nvPrismNrm = normal;');
      shader.fragmentShader = 'varying vec3 vPrismPos;\nvarying vec3 vPrismNrm;\n' +
        'vec4 prismSample(sampler2D t) {\n' +
        '  vec3 w = pow(abs(normalize(vPrismNrm)), vec3(4.0));\n' +
        '  w /= max(w.x + w.y + w.z, 1e-4);\n' +
        '  vec4 cx = texture2D(t, vPrismPos.zy * 1.3);\n' +
        '  vec4 cy = texture2D(t, vPrismPos.xz * 1.3);\n' +
        '  vec4 cz = texture2D(t, vPrismPos.xy * 1.3);\n' +
        '  return cx * w.x + cy * w.y + cz * w.z;\n' +
        '}\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
        '#ifdef USE_MAP\n  diffuseColor *= prismSample(map);\n#endif');
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#ifdef USE_EMISSIVEMAP\n  totalEmissiveRadiance *= prismSample(emissiveMap).rgb;\n#endif');
    };
    pm.customProgramCacheKey = function () { return 'prism378v2'; };
    pm.needsUpdate = true;
    pm.userData = pm.userData || {};
    pm.userData.__prism378 = 1;
    if (prismMats) prismMats.set(mat, pm);
    return pm;
  }
  function applyPrismTo(root) {
    if (!root || !root.traverse) return;
    root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      if (!o.userData) o.userData = {};
      if (!o.userData.__prismOrig) o.userData.__prismOrig = o.material;
      var orig = o.userData.__prismOrig;
      if (prismOn) o.material = Array.isArray(orig) ? orig.map(prismMaterialFor) : prismMaterialFor(orig);
      else o.material = orig;
    });
  }
  function applyPrismAll() {
    for (var i = 0; i < U.records.length; i++) applyPrismTo(U.records[i].holder);
  }
  function syncPrismUI() {
    try {
      var bs = WIN.document.querySelectorAll('#prismSeg button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', (bs[i].getAttribute('data-v') === '1') === !!prismOn);
    } catch (_) {}
  }
  function setPrism(on) {
    prismOn = !!on;
    try { if (WIN.localStorage) WIN.localStorage.setItem(PRISM_KEY, prismOn ? '1' : '0'); } catch (_) {}
    applyPrismAll();
    syncPrismUI();
    return prismOn;
  }
  function addPrismRow() {
    try {
      var doc = WIN.document;
      if (!doc) return false;
      if (doc.getElementById('prismSeg')) return true;
      var d = doc.createElement('div');
      d.className = 'set inline';
      d.id = 'prismRow';
      d.innerHTML = '<span>Christmas Prism Theme</span><div class="seg" id="prismSeg"><button type="button" data-v="1" data-testid="settings-prism-1">On</button><button type="button" data-v="0" data-testid="settings-prism-0">Off</button></div>';
      var anchor = doc.getElementById('hdSeg') || doc.getElementById('perfSeg');
      var row = anchor && anchor.closest ? anchor.closest('.set') : null;
      var pane = doc.querySelector('.c163pane[data-tab="video"]');
      if (row && row.parentNode) row.parentNode.insertBefore(d, row.nextSibling);
      else if (pane) pane.appendChild(d);
      else {
        var panel = doc.querySelector('#pause .panel');
        if (!panel) return false;
        panel.appendChild(d);
      }
      var btns = d.querySelectorAll('button');
      for (var k = 0; k < btns.length; k++) (function (b) {
        b.addEventListener('click', function () { setPrism(b.getAttribute('data-v') === '1'); });
      })(btns[k]);
      syncPrismUI();
      return true;
    } catch (e) { if (!U.err) U.err = String(e && e.message || e).slice(0, 180); return false; }
  }
  if (!addPrismRow() && WIN.document) {
    var prismTries = 0;
    var prismRetry = function () {
      if (addPrismRow() || ++prismTries > 3) {
        WIN.document.removeEventListener('DOMContentLoaded', prismRetry);
        WIN.removeEventListener('load', prismRetry);
      }
    };
    WIN.document.addEventListener('DOMContentLoaded', prismRetry);
    WIN.addEventListener('load', prismRetry);
    WIN.document.addEventListener('click', function prismOnce() { if (addPrismRow()) WIN.document.removeEventListener('click', prismOnce); });
  }
  U.prism = { get on() { return prismOn; }, set: setPrism, apply: applyPrismAll, addRow: addPrismRow };

  scanScene();
  applyPrismAll();
  U.upgradeRoot = upgradeRoot;
  U.kindOfRoot = kindOfRoot;
  U.restore = function () {
    U.on = 0;
    for (var i = 0; i < U.records.length; i++) {
      var rec = U.records[i];
      if (rec.holder && rec.holder.parent) rec.holder.parent.remove(rec.holder);
      for (var h = 0; h < rec.hidden.length; h++) rec.hidden[h][0].visible = rec.hidden[h][1];
      rec.root.onBeforeRender = rec.prevOBR || function () {};
      if (rec.root.userData) delete rec.root.userData.__glb378rec;
    }
  };
  U.stats = function () { return { on: U.on, attached: U.attached, byKind: U.byKind, err: U.err }; };
})(typeof window !== 'undefined' ? window : globalThis);
