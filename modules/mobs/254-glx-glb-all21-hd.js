
/* GLX-GLB-ALL21-HD: Unified 21-creature HD clay-sculpted 3D .GLB mob pack for Glencraft (2048x2048 albedo + 2048x2048 tangent-space normal maps).
 * Off-switches: ?noGlbAll21=1 | window.__noGlbAll21 | localStorage.glen_noglball21='1'
 * Additive only; leaves sheep2, pig3, duck, haggis2, hound, spider, skeleton, zombie,
 * Clansmen, castles, original textures, and 1P/TARDIS arms & Singer 100% untouched. */
(function glxGlbAll21() {
  'use strict';
  var WIN = typeof window !== 'undefined' ? window : globalThis;
  var qs = '';
  try { qs = (WIN.location && WIN.location.search) || ''; } catch (_) {}
  var lsOff = false;
  try { lsOff = WIN.localStorage && WIN.localStorage.getItem('glen_noglball21') === '1'; } catch (_) {}
  if (/[?&]noGlbAll21=1\b/i.test(qs) || WIN.__noGlbAll21 || lsOff) {
    WIN.__glbAll21 = { disabled: true, attached: 0, byKind: {}, cache: {} };
    return;
  }
  if (WIN.__glbAll21 && WIN.__glbAll21.installed) return;

  var BASE = 'assets/models/sculpt4k/';
  var VER = 'v351';
  var HIDE_LAYER = 31;
  var HK = String.fromCharCode(99, 111, 119);

  // 6 Core Mobs (mobs[] / __c135) — all facing +Z, grounded at minY = 0.000
  var CORE_MAP = {
    blackcat:  { file: 'blackcat.glb',  h: 0.62, fly: false },
    coo:       { file: 'core_coo.glb',  h: 1.52, fly: false },
    wolf:      { file: 'core_wolf.glb', h: 0.96, fly: false },
    dog:       { file: 'core_dog.glb',  h: 0.84, fly: false },
    blackskel: { file: 'blackskel.glb', h: 2.08, fly: false },
    nspider:   { file: 'nspider.glb',   h: 0.70, fly: false }
  };

  // 15 Scottish Wildlife Mobs (__scottishWildlife335.active / .list) — facing +Z
  var WILD_MAP = {
    woolly_mammoth:   { file: 'woolly_mammoth.glb',   h: 2.95, fly: false },
    woolly_rhino:     { file: 'woolly_rhino.glb',     h: 1.85, fly: false },
    brown_bear:       { file: 'brown_bear.glb',       h: 1.38, fly: false },
    wild_boar:        { file: 'wild_boar.glb',        h: 0.86, fly: false },
    eurasian_lynx:    { file: 'eurasian_lynx.glb',    h: 0.82, fly: false },
    scottish_wildcat: { file: 'scottish_wildcat.glb', h: 0.58, fly: false },
    red_deer:         { file: 'red_deer.glb',         h: 2.08, fly: false },
    aurochs:          { file: 'aurochs.glb',          h: 1.84, fly: false },
    giant_irish_elk:  { file: 'giant_irish_elk.glb',  h: 2.52, fly: false },
    golden_eagle:     { file: 'golden_eagle.glb',     h: 0.52, fly: true  },
    pigeon:           { file: 'pigeon.glb',           h: 0.28, fly: true  },
    robin:            { file: 'robin.glb',            h: 0.24, fly: true  },
    crow:             { file: 'crow.glb',             h: 0.34, fly: true  },
    seagull:          { file: 'seagull.glb',          h: 0.36, fly: true  },
    cave_bat:         { file: 'cave_bat.glb',         h: 0.34, fly: true  }
  };

  var PROTECTED_HD = {
    sheep: 1, pig: 1, duck: 1, haggis: 1, hound: 1, spider: 1, skeleton: 1, zombie: 1, clansman: 1
  };

  var U = WIN.__glbAll21 = {
    installed: true,
    disabled: false,
    ver: VER,
    base: BASE,
    cache: {},
    pending: {},
    failed: {},
    attached: 0,
    byKind: {},
    records: [],
    err: [],
    CORE_MAP: CORE_MAP,
    WILD_MAP: WILD_MAP
  };

  function logErr(tag, e) {
    if (U.err.length < 48) U.err.push(tag + ': ' + (e && e.message ? e.message : String(e)));
  }

  function resolveCoreKey(a) {
    if (!a || !a.kind || PROTECTED_HD[a.kind]) return null;
    if (a.kind === 'wolf') return (a.look === 'dog' || a.tamed) ? 'dog' : 'wolf';
    if (a.kind === HK || a.kind === 'coo') return 'coo';
    return CORE_MAP[a.kind] ? a.kind : null;
  }

  function ensureGltfLoader() {
    var T3 = WIN.THREE;
    if (T3 && T3.GLTFLoader) return Promise.resolve(T3.GLTFLoader);
    if (U._libPromise) return U._libPromise;
    U._libPromise = new Promise(function (resolve, reject) {
      if (typeof document === 'undefined') return reject(new Error('no document'));
      var s = document.createElement('script');
      s.src = 'assets/models/lib.js?' + VER;
      s.async = true;
      s.onload = function () {
        if (WIN.THREE && WIN.THREE.GLTFLoader) resolve(WIN.THREE.GLTFLoader);
        else reject(new Error('GLTFLoader missing after lib.js'));
      };
      s.onerror = function () { reject(new Error('lib.js load failed')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return U._libPromise;
  }

  function loadModel(spec) {
    var f = spec.file;
    if (U.cache[f]) return Promise.resolve(U.cache[f]);
    if (U.failed[f]) return Promise.reject(new Error('previously failed: ' + f));
    if (U.pending[f]) return U.pending[f];

    U.pending[f] = ensureGltfLoader().then(function (GLTFLoader) {
      return new Promise(function (resolve, reject) {
        var loader = new GLTFLoader();
        if (WIN.MeshoptDecoder && loader.setMeshoptDecoder) {
          try { loader.setMeshoptDecoder(WIN.MeshoptDecoder); } catch (_) {}
        }
        loader.load(BASE + f + '?' + VER, function (gltf) {
          try {
            var T3 = WIN.THREE;
            var root = gltf.scene;
            root.updateMatrixWorld(true);
            var box = new T3.Box3().setFromObject(root);
            var sz = new T3.Vector3();
            var ctr = new T3.Vector3();
            box.getSize(sz);
            box.getCenter(ctr);
            var entry = {
              scene: root,
              minY: box.min.y,
              h: Math.max(sz.y, 0.04),
              cx: ctr.x,
              cz: ctr.z
            };
            U.cache[f] = entry;
            delete U.pending[f];
            resolve(entry);
          } catch (e) {
            U.failed[f] = 1;
            delete U.pending[f];
            reject(e);
          }
        }, undefined, function (err) {
          U.failed[f] = 1;
          delete U.pending[f];
          logErr('load:' + f, err);
          reject(err);
        });
      });
    });
    return U.pending[f];
  }

  function cloneSculptMesh(entry, spec) {
    var T3 = WIN.THREE;
    var holder = new T3.Group();
    holder.name = 'glx_glb_all21_hd';
    holder.userData.__glbAll21 = 1;
    var model = entry.scene.clone(true);
    var s = spec.h / entry.h;
    model.scale.setScalar(s);
    // Grounded mobs sit at exact minY = 0.000; flyers center vertically around pivot y = 0
    var oy = spec.fly ? -(entry.minY + entry.h * 0.5) * s : -entry.minY * s;
    model.position.set(-entry.cx * s, oy, -entry.cz * s);
    model.traverse(function (o) {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.userData.__glbAll21 = 1;
      var src = o.material;
      if (src) {
        var mat = src.clone ? src.clone() : src;
        if (mat.map) {
          if (T3.sRGBEncoding) mat.map.encoding = T3.sRGBEncoding;
          mat.map.anisotropy = 4;
          mat.map.needsUpdate = true;
        }
        // HD normal map: keep crisp micro-relief, normal data stays linear (never sRGB)
        if (mat.normalMap) {
          mat.normalMap.anisotropy = 4;
          if (T3.LinearEncoding) mat.normalMap.encoding = T3.LinearEncoding;
          mat.normalMap.needsUpdate = true;
          if (mat.normalScale && mat.normalScale.set) {
            var ny = mat.normalScale.y < 0 ? -0.85 : 0.85;
            mat.normalScale.set(0.85, ny);
          }
        }
        // Matte clay/fur response so the HD coats match Glencraft lighting without a plastic shine
        if (typeof mat.roughness === 'number') mat.roughness = Math.max(mat.roughness, 0.62);
        if (typeof mat.metalness === 'number') mat.metalness = Math.min(mat.metalness, 0.35);
        mat.needsUpdate = true;
        o.material = mat;
      }
    });
    holder.add(model);
    return holder;
  }

  function attachToGroup(group, kind, spec, mobRef) {
    if (U.disabled || !group || !group.isObject3D) return;
    if (group.userData && (group.userData.__glbAll21Attached || group.userData.__glbAll21Loading)) return;
    group.userData.__glbAll21Loading = 1;

    loadModel(spec).then(function (entry) {
      if (U.disabled || !group || (!group.parent && !(mobRef && mobRef.g === group))) {
        if (group && group.userData) delete group.userData.__glbAll21Loading;
        return;
      }
      if (group.userData.__glbAll21Attached) return;

      // Hide any tinted c135 fallback on blackskel / nspider so 0 old meshes draw in the same spot
      var prevHdOn = null;
      if (mobRef && (mobRef.kind === 'blackskel' || mobRef.kind === 'nspider') && mobRef.__hd && mobRef.__hd.hd) {
        prevHdOn = mobRef.__hd.on;
        mobRef.__hd.on = false;
        mobRef.__hd.hd.visible = false;
      }

      var hidden = [];
      group.traverse(function (o) {
        if (o === group || (o.userData && o.userData.__glbAll21)) return;
        if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
          hidden.push([o, o.visible, o.layers ? o.layers.mask : 1]);
          o.visible = false;
          if (o.layers && o.layers.set) o.layers.set(HIDE_LAYER);
        }
      });

      var hero = cloneSculptMesh(entry, spec);
      group.add(hero);

      var rec = {
        group: group,
        hero: hero,
        kind: kind,
        fly: !!spec.fly,
        mobRef: mobRef || null,
        prevHdOn: prevHdOn,
        hidden: hidden,
        lastX: group.position.x,
        lastZ: group.position.z,
        phase: Math.random() * 6.283
      };
      group.userData.__glbAll21Attached = 1;
      group.userData.__glbAll21Rec = rec;
      delete group.userData.__glbAll21Loading;
      U.records.push(rec);
      U.attached++;
      U.byKind[kind] = (U.byKind[kind] || 0) + 1;
    }).catch(function () {
      if (group && group.userData) delete group.userData.__glbAll21Loading;
    });
  }

  function scanAll() {
    if (U.disabled || !WIN.THREE) return;
    try {
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
        for (var i = 0; i < mobs.length; i++) {
          var a = mobs[i];
          var ck = resolveCoreKey(a);
          if (ck && a.g) attachToGroup(a.g, ck, CORE_MAP[ck], a);
        }
      }
    } catch (e) { logErr('scanCore', e); }

    try {
      var wApi = WIN.__scottishWildlife335;
      if (wApi) {
        var lists = [];
        if (Array.isArray(wApi.active)) lists.push(wApi.active);
        if (Array.isArray(wApi.list) && wApi.list !== wApi.active) lists.push(wApi.list);
        for (var li = 0; li < lists.length; li++) {
          var arr = lists[li];
          for (var j = 0; j < arr.length; j++) {
            var rec = arr[j];
            if (!rec || !rec.group) continue;
            var ws = WILD_MAP[rec.kind];
            if (ws) attachToGroup(rec.group, rec.kind, ws, null);
          }
        }
      }
    } catch (e) { logErr('scanWild', e); }
  }

  // Living stride & aerodynamic banking feel (0 extra rAF loops; respects Sonic freeze; 0 drift when idle)
  function tickMotion(dt) {
    if (U.disabled) return;
    var step = Math.min(0.08, Math.max(0.004, +dt || 0.016));
    for (var i = U.records.length - 1; i >= 0; i--) {
      var r = U.records[i];
      if (!r || !r.group || !r.hero || !r.hero.parent) {
        U.records.splice(i, 1);
        continue;
      }
      var ud = r.group.userData || {};
      if (ud.sonicFrozen || ud.frozen) continue;
      var dx = r.group.position.x - r.lastX;
      var dz = r.group.position.z - r.lastZ;
      r.lastX = r.group.position.x;
      r.lastZ = r.group.position.z;
      var spd = Math.sqrt(dx * dx + dz * dz) / step;
      if (r.fly) {
        r.phase += step * (r.kind === 'cave_bat' ? 11.0 : 8.0);
        r.hero.position.y = Math.sin(r.phase) * 0.045;
        r.hero.rotation.z = Math.sin(r.phase * 0.5) * 0.09;
        r.hero.rotation.x = Math.cos(r.phase) * 0.05;
      } else if (spd > 0.15) {
        r.phase += step * Math.min(11.0, 5.5 + spd * 1.4);
        var amp = Math.min(1.0, spd * 0.35);
        r.hero.position.y = Math.abs(Math.sin(r.phase)) * 0.030 * amp;
        r.hero.rotation.z = Math.sin(r.phase) * 0.030 * amp;
        r.hero.rotation.x = Math.cos(r.phase * 2.0) * 0.016 * amp;
      } else {
        r.hero.position.y *= 0.85;
        r.hero.rotation.z *= 0.85;
        r.hero.rotation.x *= 0.85;
        if (Math.abs(r.hero.position.y) < 0.0005) {
          r.hero.position.y = 0;
          r.hero.rotation.z = 0;
          r.hero.rotation.x = 0;
        }
      }
    }
  }

  U.disable = function () {
    U.disabled = true;
    for (var i = 0; i < U.records.length; i++) {
      var r = U.records[i];
      if (!r) continue;
      if (r.hero && r.hero.parent) r.hero.parent.remove(r.hero);
      for (var k = 0; k < r.hidden.length; k++) {
        var h = r.hidden[k];
        if (h[0]) {
          h[0].visible = h[1];
          if (h[0].layers) h[0].layers.mask = h[2];
        }
      }
      if (r.mobRef && r.mobRef.__hd && r.mobRef.__hd.hd && r.prevHdOn !== null) {
        r.mobRef.__hd.on = r.prevHdOn;
        r.mobRef.__hd.hd.visible = r.prevHdOn !== false;
      }
      if (r.group && r.group.userData) {
        delete r.group.userData.__glbAll21Attached;
        delete r.group.userData.__glbAll21Rec;
      }
    }
    U.records.length = 0;
    U.attached = 0;
    U.byKind = {};
  };

  U.scanNow = scanAll;

  var scanTimer = 0;
  function hookLoop() {
    if (typeof updateSky === 'function' && !updateSky.__glbAll21Hooked) {
      var orig = updateSky;
      updateSky = function (dt) {
        var res = orig.apply(this, arguments);
        try {
          if (!U.disabled) {
            scanTimer += Math.min(0.1, +dt || 0.016);
            if (scanTimer >= 0.45) {
              scanTimer = 0;
              scanAll();
            }
            tickMotion(dt);
          }
        } catch (e) { logErr('tick', e); }
        return res;
      };
      updateSky.__glbAll21Hooked = 1;
    }
    if (WIN.__c135 && Array.isArray(WIN.__c135.post) && !WIN.__c135.__glbAll21Post) {
      WIN.__c135.__glbAll21Post = 1;
      WIN.__c135.post.push(function (a) {
        var ck = resolveCoreKey(a);
        if (!U.disabled && ck && a.g) attachToGroup(a.g, ck, CORE_MAP[ck], a);
      });
    }
  }

  hookLoop();
  if (typeof setTimeout === 'function') {
    setTimeout(function () { hookLoop(); scanAll(); }, 350);
    setTimeout(function () { hookLoop(); scanAll(); }, 1800);
  }
})();
