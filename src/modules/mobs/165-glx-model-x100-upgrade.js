
/* GLX-MODEL-X100 (Modelz): x100 held-item silhouette, palm/socket zero-clipping & mob/character polish.
   Purely additive, zero old code deleted, zero per-frame allocations, zero per-frame scene.traverse.
   Off-switch: ?noModelX100=1 or window.__noModelX100 = true. Stats: window.__modelX100. */
(function modelX100(W) {
  'use strict';
  const T = W.THREE;
  const U = W.__modelX100 = {
    ver: 'x100-1.4',
    on: 0,
    off: 0,
    err: null,
    socketN: 0,
    upgradedItems: 0,
    upgradedMobs: 0,
    polishedRigs: 0,
    lastKind: '',
    lastId: -1,
    hooked: { makeItem: 0, setHeld: 0, spawnMob: 0, pilotSync: 0 }
  };
  try {
    const qs = new URLSearchParams(location.search);
    if (qs.get('noModelX100') === '1' || qs.has('nomodelx100') || W.__noModelX100) {
      W.__noModelX100 = true;
      U.off = 1;
      return;
    }
  } catch (_) {}
  if (!T) return;

  const isOff = () => !!W.__noModelX100;
  const ERR = (tag, e) => {
    if (!U.err) U.err = tag + ': ' + String((e && e.stack) || e).slice(0, 260);
  };

  // Safe lexical-global resolvers (zero scope bugs)
  const getWM = () => { try { return typeof worldModel !== 'undefined' ? worldModel : W.worldModel; } catch (_) { return W.worldModel; } };
  const getHeld3p = () => { try { return typeof heldMesh3p !== 'undefined' ? heldMesh3p : W.heldMesh3p; } catch (_) { return W.heldMesh3p; } };
  const getSelId = () => { try { return typeof selId !== 'undefined' ? +selId : -1; } catch (_) { return -1; } };
  const getHeldId = () => {
    const s = getSelId(); if (s >= 0) return s;
    try { if (typeof heldId !== 'undefined') { const n = parseInt(heldId, 10); if (n >= 0) return n; } } catch (_) {}
    return -1;
  };
  const getCamMode = () => { try { return typeof camMode !== 'undefined' ? camMode : W.camMode; } catch (_) { return W.camMode; } };
  const getMobs = () => { try { return typeof mobs !== 'undefined' ? mobs : W.mobs; } catch (_) { return W.mobs; } };
  const getIT = () => { try { return typeof IT !== 'undefined' ? IT : (W.IT || {}); } catch (_) { return W.IT || {}; } };
  const getTOOL = () => { try { return typeof TOOL !== 'undefined' ? TOOL : (W.TOOL || {}); } catch (_) { return W.TOOL || {}; } };
  const getGUN = () => { try { return typeof GUN !== 'undefined' ? GUN : (W.GUN || {}); } catch (_) { return W.GUN || {}; } };

  const PI = Math.PI;
  const _cTmp = new T.Color();

  // Merge array of { geo, mat4?, color? } into ONE non-indexed BufferGeometry with vertex colors (lean draw calls!)
  function mergeParts(parts) {
    let totalVerts = 0;
    const prepped = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p || !p.geo) continue;
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      if (p.mat4) g.applyMatrix4(p.mat4);
      if (!g.attributes.normal) g.computeVertexNormals();
      const pos = g.attributes.position;
      if (!pos) continue;
      totalVerts += pos.count;
      prepped.push({ g, color: p.color != null ? p.color : 0xffffff });
    }
    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (let i = 0; i < prepped.length; i++) {
      const { g, color } = prepped[i];
      const pos = g.attributes.position;
      const nor = g.attributes.normal;
      const col = g.attributes.color;
      _cTmp.setHex(color);
      for (let v = 0; v < pos.count; v++) {
        const idx = (offset + v) * 3;
        positions[idx] = pos.getX(v);
        positions[idx + 1] = pos.getY(v);
        positions[idx + 2] = pos.getZ(v);
        normals[idx] = nor ? nor.getX(v) : 0;
        normals[idx + 1] = nor ? nor.getY(v) : 1;
        normals[idx + 2] = nor ? nor.getZ(v) : 0;
        if (col) {
          colors[idx] = col.getX(v) * _cTmp.r;
          colors[idx + 1] = col.getY(v) * _cTmp.g;
          colors[idx + 2] = col.getZ(v) * _cTmp.b;
        } else {
          colors[idx] = _cTmp.r;
          colors[idx + 1] = _cTmp.g;
          colors[idx + 2] = _cTmp.b;
        }
      }
      offset += pos.count;
      g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(positions, 3));
    out.setAttribute('normal', new T.BufferAttribute(normals, 3));
    out.setAttribute('color', new T.BufferAttribute(colors, 3));
    out.computeBoundingBox();
    out.computeBoundingSphere();
    return out;
  }

  function xf(px, py, pz, rx, ry, rz, sx, sy, sz) {
    const m = new T.Matrix4();
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'XYZ'));
    const p = new T.Vector3(px || 0, py || 0, pz || 0);
    const s = new T.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    return m.compose(p, q, s);
  }

  // Shared cached materials (created once, reused everywhere)
  const MATS = {};
  function getSharedMat(key) {
    if (MATS[key]) return MATS[key];
    let m;
    if (key === 'metal') {
      m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x6a7078 });
    } else if (key === 'wood') {
      m = new T.MeshLambertMaterial({ vertexColors: true });
    } else if (key === 'ember') {
      m = new T.MeshBasicMaterial({ vertexColors: true });
    } else if (key === 'water') {
      m = new T.MeshPhongMaterial({ color: 0x2f86d8, shininess: 90, specular: 0x88aabb, transparent: true, opacity: 0.88 });
    } else if (key === 'lava') {
      m = new T.MeshBasicMaterial({ color: 0xff6214 });
    } else if (key === 'mobAccent') {
      m = new T.MeshLambertMaterial({ vertexColors: true });
    } else {
      m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 });
    }
    m.userData.x100 = 1;
    MATS[key] = m;
    return m;
  }

  // Tier colour palettes for weapons & tools
  function tierPalette(id) {
    const it = getIT();
    const base = { edge: 0xf4f8ff, core: 0xd8e0ea, fuller: 0x9fadbd, guard: 0xe0b84c, grip: 0x6e3f22, wood: 0xa67042, collar: 0xd4a84f };
    if (id === it.DSWORD || id === it.DPICK || id === it.DAXE) return Object.assign({}, base, { core: 0x7fe6f0, fuller: 0x3fb6c8, edge: 0xd8ffff });
    if (id === it.GSWORD || id === it.GPICK || id === it.GAXE) return Object.assign({}, base, { core: 0xf2cc55, fuller: 0xc99a2a, edge: 0xfff2b0 });
    if (id === it.SSWORD || id === it.SPICK || id === it.SAXE) return Object.assign({}, base, { core: 0xbcc2c8, fuller: 0x8b929a, edge: 0xe6ebf0 });
    if (id === it.WSWORD || id === it.WPICK || id === it.WAXE) return Object.assign({}, base, { core: 0xb98a55, fuller: 0x8a6238, edge: 0xd8b080 });
    return base;
  }


  // Sculpted double-edged beveled blade with recessed fuller & sharp diamond tip
  function makeBladeGeo(L, halfW, halfT, pal, fullerEnd) {
    const rows = 20;
    const pos = [], col = [], idx = [];
    const cEdge = new T.Color(pal.edge);
    const cCore = new T.Color(pal.core);
    const cFull = new T.Color(pal.fuller);
    for (let i = 0; i <= rows; i++) {
      const v = i / rows;
      const y = v * L;
      const tipK = v > 0.80 ? Math.max(0.015, 1 - (v - 0.80) / 0.20) : 1;
      const w = halfW * (1 - 0.20 * v) * tipK;
      const t = halfT * (1 - 0.35 * v) * Math.max(0.12, tipK);
      const fd = v < fullerEnd ? 0.38 : Math.min(1.0, 0.38 + (v - fullerEnd) * 5.0);
      const fw = w * 0.38;
      const ring = [
        [-w, 0, cEdge], [-fw, t, cCore], [-fw * 0.45, t * fd, cFull], [fw * 0.45, t * fd, cFull], [fw, t, cCore],
        [w, 0, cEdge],
        [fw, -t, cCore], [fw * 0.45, -t * fd, cFull], [-fw * 0.45, -t * fd, cFull], [-fw, -t, cCore]
      ];
      for (let k = 0; k < ring.length; k++) {
        pos.push(ring[k][0], y, ring[k][1]);
        col.push(ring[k][2].r, ring[k][2].g, ring[k][2].b);
      }
    }
    const S = 10;
    for (let i = 0; i < rows; i++) {
      for (let k = 0; k < S; k++) {
        const a = i * S + k, b = i * S + (k + 1) % S, c = a + S, d = b + S;
        idx.push(a, b, d, a, d, c);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // ---- B1. Sword & Claymore (2 draw calls total, origin y=0 is palm grip center!) ----
  function buildX100Sword(id, isClaymore) {
    const pal = tierPalette(id);
    const bladeLen = isClaymore ? 0.78 : 0.60;
    const bladeW = isClaymore ? 0.044 : 0.040;
    const guardY = isClaymore ? 0.115 : 0.095;
    const gripLen = isClaymore ? 0.19 : 0.145;
    const pomY = -gripLen * 0.5 - 0.025;

    const metalParts = [];
    metalParts.push({ geo: makeBladeGeo(bladeLen, bladeW, 0.0095, pal, 0.68), mat4: xf(0, guardY + 0.01, 0), color: 0xffffff });
    metalParts.push({ geo: new T.BoxGeometry(0.050, 0.032, 0.030), mat4: xf(0, guardY, 0), color: pal.guard });
    if (isClaymore) {
      for (const sx of [-1, 1]) {
        metalParts.push({ geo: new T.BoxGeometry(0.125, 0.017, 0.022), mat4: xf(sx * 0.072, guardY + 0.024, 0, 0, 0, sx * 0.34), color: pal.guard });
        metalParts.push({ geo: new T.TorusGeometry(0.015, 0.005, 6, 10), mat4: xf(sx * 0.132, guardY + 0.048, 0), color: pal.edge });
      }
    } else {
      metalParts.push({ geo: new T.BoxGeometry(0.215, 0.020, 0.028), mat4: xf(0, guardY, 0), color: pal.guard });
      metalParts.push({ geo: new T.BoxGeometry(0.056, 0.034, 0.034), mat4: xf(0, guardY, 0), color: pal.guard });
      for (const sx of [-1, 1]) {
        metalParts.push({ geo: new T.OctahedronGeometry(0.018, 0), mat4: xf(sx * 0.102, guardY + 0.003, 0, 0, 0, sx * 0.25, 1.2, 0.9, 0.9), color: pal.edge });
      }
    }
    metalParts.push({ geo: new T.CylinderGeometry(0.018, 0.018, 0.010, 10), mat4: xf(0, guardY - 0.022, 0), color: pal.guard });
    metalParts.push({ geo: new T.CylinderGeometry(0.016, 0.016, 0.010, 10), mat4: xf(0, pomY + 0.022, 0), color: pal.guard });
    metalParts.push({ geo: new T.CylinderGeometry(0.027, 0.027, 0.020, 10), mat4: xf(0, pomY, 0, PI / 2, 0, 0), color: pal.guard });
    metalParts.push({ geo: new T.OctahedronGeometry(0.014, 0), mat4: xf(0, pomY - 0.016, 0), color: pal.edge });

    const gripParts = [];
    gripParts.push({ geo: new T.CylinderGeometry(0.016, 0.0175, gripLen, 10), mat4: xf(0, 0.01, 0), color: pal.grip });
    for (let r = -2; r <= 2; r++) {
      gripParts.push({ geo: new T.TorusGeometry(0.0168, 0.0034, 5, 10), mat4: xf(0, 0.01 + r * (gripLen * 0.16), 0, PI / 2, 0, 0), color: 0x4a2a16 });
    }

    const g = new T.Group();
    g.name = 'x100Model';
    g.add(new T.Mesh(mergeParts(metalParts), getSharedMat('metal')));
    g.add(new T.Mesh(mergeParts(gripParts), getSharedMat('wood')));
    g.userData.x100 = isClaymore ? 'claymore' : 'sword';
    return g;
  }

  // ---- B2. Pickaxe (2 draw calls total, origin y=0 is palm grip center!) ----
  function buildX100Pick(id) {
    const pal = tierPalette(id);
    const metalParts = [];
    metalParts.push({ geo: new T.BoxGeometry(0.056, 0.076, 0.064), mat4: xf(0, 0.41, 0), color: pal.core });
    metalParts.push({ geo: new T.CylinderGeometry(0.027, 0.027, 0.030, 10), mat4: xf(0, 0.365, 0), color: pal.collar });
    const segs = 6;
    for (const sz of [-1, 1]) {
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs, t1 = (i + 1) / segs, tm = (t0 + t1) * 0.5;
        const z0 = sz * (0.025 + t0 * 0.27), z1 = sz * (0.025 + t1 * 0.27);
        const y0 = 0.422 - t0 * t0 * 0.11, y1 = 0.422 - t1 * t1 * 0.11;
        const dz = z1 - z0, dy = y1 - y0;
        const len = Math.hypot(dz, dy) * 1.08;
        const ang = Math.atan2(dy, dz);
        const thick = 0.046 * (1 - 0.66 * tm);
        const wid = 0.040 * (1 - 0.60 * tm);
        const c = i >= segs - 2 ? pal.edge : (i === 0 ? pal.fuller : pal.core);
        metalParts.push({
          geo: new T.BoxGeometry(wid, thick, len),
          mat4: xf(0, (y0 + y1) * 0.5, (z0 + z1) * 0.5, -ang * sz, 0, 0),
          color: c
        });
      }
      metalParts.push({
        geo: new T.ConeGeometry(0.015, 0.058, 4),
        mat4: xf(0, 0.29, sz * 0.312, sz * 2.08, 0, 0),
        color: pal.edge
      });
    }
    metalParts.push({ geo: new T.CylinderGeometry(0.021, 0.019, 0.022, 8), mat4: xf(0, -0.145, 0), color: pal.guard });

    const woodParts = [];
    woodParts.push({ geo: new T.CylinderGeometry(0.0165, 0.019, 0.58, 10), mat4: xf(0, 0.15, 0), color: pal.wood });
    for (let r = -2; r <= 2; r++) {
      woodParts.push({ geo: new T.TorusGeometry(0.0195, 0.0034, 5, 10), mat4: xf(0, r * 0.026, 0, PI / 2, 0, 0), color: pal.grip });
    }

    const g = new T.Group();
    g.name = 'x100Model';
    g.add(new T.Mesh(mergeParts(metalParts), getSharedMat('metal')));
    g.add(new T.Mesh(mergeParts(woodParts), getSharedMat('wood')));
    g.userData.x100 = 'pick';
    return g;
  }

  // ---- B3. Axe (2 draw calls total, bearded Scottish blade!) ----
  function buildX100Axe(id) {
    const pal = tierPalette(id);
    const metalParts = [];
    metalParts.push({ geo: new T.BoxGeometry(0.050, 0.096, 0.064), mat4: xf(0, 0.39, 0), color: pal.core });
    metalParts.push({ geo: new T.BoxGeometry(0.042, 0.074, 0.044), mat4: xf(0, 0.395, -0.048), color: pal.core });
    metalParts.push({ geo: new T.CylinderGeometry(0.026, 0.026, 0.030, 10), mat4: xf(0, 0.335, 0), color: pal.collar });
    const sh = new T.Shape();
    sh.moveTo(0.01, 0.048);
    sh.lineTo(0.090, 0.072);
    sh.quadraticCurveTo(0.200, 0.125, 0.215, 0.010);
    sh.quadraticCurveTo(0.205, -0.125, 0.132, -0.175);
    sh.quadraticCurveTo(0.078, -0.090, 0.056, -0.044);
    sh.lineTo(0.01, -0.040);
    sh.closePath();
    const headGeo = new T.ExtrudeGeometry(sh, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 2 });
    headGeo.translate(0, 0, -0.010);
    metalParts.push({ geo: headGeo, mat4: xf(0, 0.39, 0.012, 0, -PI / 2, 0), color: pal.core });
    metalParts.push({ geo: new T.BoxGeometry(0.008, 0.255, 0.022), mat4: xf(0, 0.362, 0.213, 0.18, 0, 0), color: pal.edge });
    metalParts.push({ geo: new T.CylinderGeometry(0.022, 0.020, 0.022, 8), mat4: xf(0, -0.145, 0), color: pal.guard });

    const woodParts = [];
    woodParts.push({ geo: new T.CylinderGeometry(0.0165, 0.0195, 0.34, 10), mat4: xf(0, 0.27, 0), color: pal.wood });
    woodParts.push({ geo: new T.CylinderGeometry(0.019, 0.0215, 0.25, 10), mat4: xf(0, -0.02, -0.008, -0.06, 0, 0), color: pal.wood });
    for (let r = -2; r <= 2; r++) {
      woodParts.push({ geo: new T.TorusGeometry(0.0205, 0.0034, 5, 10), mat4: xf(0, r * 0.026, -0.006, PI / 2, 0, 0), color: pal.grip });
    }

    const g = new T.Group();
    g.name = 'x100Model';
    g.add(new T.Mesh(mergeParts(metalParts), getSharedMat('metal')));
    g.add(new T.Mesh(mergeParts(woodParts), getSharedMat('wood')));
    g.userData.x100 = 'axe';
    return g;
  }

  // ---- B4. Torch (3 draw calls total, wrought-iron sconce cage + ember core, NO PointLight!) ----
  function buildX100Torch() {
    const woodParts = [];
    woodParts.push({ geo: new T.CylinderGeometry(0.022, 0.017, 0.44, 8), mat4: xf(0, 0.14, 0), color: 0x5f3c1e });
    for (let r = -2; r <= 1; r++) {
      woodParts.push({ geo: new T.TorusGeometry(0.019, 0.0036, 5, 8), mat4: xf(0, r * 0.026, 0, PI / 2, 0, 0), color: 0x2e1a0e });
    }

    const ironParts = [];
    ironParts.push({ geo: new T.CylinderGeometry(0.046, 0.025, 0.056, 8), mat4: xf(0, 0.365, 0), color: 0x3b4046 });
    ironParts.push({ geo: new T.TorusGeometry(0.048, 0.006, 6, 10), mat4: xf(0, 0.435, 0, PI / 2, 0, 0), color: 0x4b5158 });
    for (let i = 0; i < 4; i++) {
      const a = i * (PI / 2);
      ironParts.push({ geo: new T.BoxGeometry(0.009, 0.088, 0.009), mat4: xf(Math.cos(a) * 0.045, 0.40, Math.sin(a) * 0.045), color: 0x34393f });
    }
    ironParts.push({ geo: new T.CylinderGeometry(0.020, 0.018, 0.022, 8), mat4: xf(0, -0.085, 0), color: 0x40454c });

    const emberParts = [];
    emberParts.push({ geo: new T.OctahedronGeometry(0.034, 1), mat4: xf(0, 0.405, 0, 0, 0, 0, 1.0, 1.15, 1.0), color: 0xff6a14 });
    emberParts.push({ geo: new T.ConeGeometry(0.032, 0.100, 7), mat4: xf(0, 0.470, 0), color: 0xffbe38 });
    emberParts.push({ geo: new T.ConeGeometry(0.018, 0.060, 6), mat4: xf(0, 0.450, 0), color: 0xfff6b8 });

    const g = new T.Group();
    g.name = 'x100Model';
    g.add(new T.Mesh(mergeParts(woodParts), getSharedMat('wood')));
    g.add(new T.Mesh(mergeParts(ironParts), getSharedMat('metal')));
    g.add(new T.Mesh(mergeParts(emberParts), getSharedMat('ember')));
    g.userData.x100 = 'torch';
    return g;
  }

  // ---- B5. Bucket (2-3 draw calls, bail handle top at y=0 so fingers grip the bail cleanly!) ----
  function buildX100Bucket(id) {
    const it = getIT();
    const isWater = id === it.WATERB || id === 48;
    const isLava = id === it.LAVAB;
    const woodParts = [];
    woodParts.push({ geo: new T.CylinderGeometry(0.098, 0.078, 0.185, 12, 1, false), mat4: xf(0, -0.195, 0), color: 0x7b532e });
    woodParts.push({ geo: new T.CylinderGeometry(0.086, 0.086, 0.012, 12), mat4: xf(0, -0.108, 0), color: 0x3b2412 });
    woodParts.push({ geo: new T.CylinderGeometry(0.012, 0.012, 0.072, 8), mat4: xf(0, 0.0, 0, 0, 0, PI / 2), color: 0x4f3018 });

    const ironParts = [];
    ironParts.push({ geo: new T.TorusGeometry(0.097, 0.007, 6, 14), mat4: xf(0, -0.125, 0, PI / 2, 0, 0), color: 0x484e56 });
    ironParts.push({ geo: new T.TorusGeometry(0.084, 0.007, 6, 14), mat4: xf(0, -0.245, 0, PI / 2, 0, 0), color: 0x484e56 });
    for (const sx of [-1, 1]) {
      ironParts.push({ geo: new T.BoxGeometry(0.017, 0.030, 0.017), mat4: xf(sx * 0.100, -0.102, 0), color: 0x5c646e });
    }
    ironParts.push({ geo: new T.TorusGeometry(0.104, 0.007, 6, 16, PI), mat4: xf(0, -0.102, 0, 0, 0, 0), color: 0x757e88 });

    const g = new T.Group();
    g.name = 'x100Model';
    g.add(new T.Mesh(mergeParts(woodParts), getSharedMat('wood')));
    g.add(new T.Mesh(mergeParts(ironParts), getSharedMat('metal')));
    if (isWater || isLava) {
      const liq = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.014, 12), getSharedMat(isLava ? 'lava' : 'water'));
      liq.position.y = -0.118;
      g.add(liq);
    }
    g.userData.x100 = 'bucket';
    return g;
  }

  function classifyItem(id) {
    const it = getIT(), tl = getTOOL();
    if (id === 185 || id === it.BOMB || id === 42 || id === it.WSWORD) return null;
    if (id === 67 || id === it.TORCH) return 'torch';
    const td = tl && tl[id];
    if (td) {
      if (td[0] === 'sword') return 'sword';
      if (td[0] === 'pick') return 'pick';
      if (td[0] === 'axe') return 'axe';
    }
    if (id === it.SSWORD || id === it.ISWORD || id === it.GSWORD || id === it.DSWORD || id === it.SILVERSWORD || id === 42 || id === 43 || id === 94 || id === 98 || id === 126) return 'sword';
    if (id === it.WPICK || id === it.SPICK || id === it.IPICK || id === it.GPICK || id === it.DPICK || id === 40 || id === 41 || id === 92 || id === 96 || id === 124) return 'pick';
    if (id === it.WAXE || id === it.SAXE || id === it.IAXE || id === it.GAXE || id === it.DAXE || id === 44 || id === 45 || id === 93 || id === 97 || id === 125) return 'axe';
    return null;
  }

  const itemCache = Object.create(null);
  function getUpgradedTemplate(id) {
    if (itemCache[id] !== undefined) return itemCache[id];
    const kind = classifyItem(id);
    if (!kind) { itemCache[id] = null; return null; }
    let g = null;
    if (kind === 'claymore') g = buildX100Sword(id, true);
    else if (kind === 'sword') g = buildX100Sword(id, false);
    else if (kind === 'pick') g = buildX100Pick(id);
    else if (kind === 'axe') g = buildX100Axe(id);
    else if (kind === 'torch') g = buildX100Torch();
    else if (kind === 'bucket') g = buildX100Bucket(id);
    itemCache[id] = g;
    return g;
  }

  // Non-destructively swap upgraded x100 mesh into an item group (old meshes are moved into a hidden x100Old, never deleted).
  // Exactly ONE direct x100Model child is kept; foreign children added later by other modules are tucked into x100Old.
  function directX100(root) {
    let keep = null, extra = 0;
    for (let i = 0; i < root.children.length; i++) { const c = root.children[i]; if (c.name === 'x100Model') { if (!keep) keep = c; else extra++; } }
    return { keep, extra };
  }
  function tuckForeign(root, oldGrp) {
    const kids = root.children; let moved = 0;
    for (let i = kids.length - 1; i >= 0; i--) {
      const ch = kids[i];
      if (ch === oldGrp || ch.name === 'x100Model' || ch.userData.x100Guard) continue;
      oldGrp.add(ch); moved++;
    }
    return moved;
  }
  function applyItemUpgrade(root, id) {
    if (isOff() || !root) return false;
    const tmpl = getUpgradedTemplate(id);
    if (!tmpl) return false;
    const d = directX100(root);
    if (root.userData.x100Applied === id && d.keep && !d.extra) {
      // fast path: only re-tuck if something new appeared beside our model
      let foreign = 0;
      for (let i = 0; i < root.children.length; i++) { const c = root.children[i]; if (c.name !== 'x100Old' && c.name !== 'x100Model' && !c.userData.x100Guard) foreign++; }
      if (!foreign) return false;
      const og = root.userData.x100OldGrp;
      if (og) tuckForeign(root, og);
      U.retucked = (U.retucked || 0) + 1;
      return false;
    }
    let oldGrp = null;
    for (let i = 0; i < root.children.length; i++) if (root.children[i].name === 'x100Old') { oldGrp = root.children[i]; break; }
    if (!oldGrp) { oldGrp = new T.Group(); oldGrp.name = 'x100Old'; oldGrp.visible = false; root.add(oldGrp); }
    root.userData.x100OldGrp = oldGrp;
    // drop every previous x100Model (direct children only)
    for (let i = root.children.length - 1; i >= 0; i--) if (root.children[i].name === 'x100Model') root.remove(root.children[i]);
    tuckForeign(root, oldGrp);
    const inst = tmpl.clone(true);
    inst.name = 'x100Model';
    root.add(inst);
    // keep fp1347 from re-swapping its own model in: a hidden marker child with its model name
    let guard = null;
    for (let i = 0; i < root.children.length; i++) if (root.children[i].userData.x100Guard) guard = root.children[i];
    if (!guard) { guard = new T.Group(); guard.name = 'fp1347Model'; guard.visible = false; guard.userData.x100Guard = 1; root.add(guard); }
    root.userData.x100Applied = id;
    root.userData.x100Kind = tmpl.userData.x100;
    U.upgradedItems++;
    return true;
  }
  // first person: the held item lives inside held (possibly wrapped by lean/turn groups)
  function fpRoot(id) {
    let h = null; try { h = typeof held !== 'undefined' ? held : null; } catch (_) {}
    if (!h) return null;
    if (h.userData && h.userData.x100Applied === id) return h;
    for (let i = 0; i < h.children.length; i++) { const c = h.children[i]; if (c.userData && c.userData.x100Applied === id) return c; }
    // find the group that carries the item model
    let found = null;
    h.traverse(o => { if (!found && o !== h && o.userData && (o.userData.fp1347 || o.userData.sword || o.userData.tool || o.userData.torch || o.userData.bucket)) found = o; });
    return found || h.children[0] || null;
  }
  function applyFP() {
    try {
      if (getCamMode()) return;
      const id = getSelId();
      if (!classifyItem(id)) return;
      const r = fpRoot(id);
      if (r) applyItemUpgrade(r, id);
    } catch (e) { ERR('fp', e); }
  }

  // ---- Pillar A: Clean Palm/Socket Seating & Zero Clipping (3P) ----
  const POSE = {
    pick:     { p: [0, 0.015, 0.020], r: [0.14, PI / 2, 0],    s: 0.80, out: 0.042, fing: 0.012, tool: 1 },
    axe:      { p: [0, 0.015, 0.020], r: [0.14, PI / 2, 0],    s: 0.82, out: 0.042, fing: 0.012, tool: 1 },
    sword:    { p: [0, 0.005, 0.025], r: [0.30, PI / 2, 0.04], s: 0.88, out: 0.064, fing: 0.016, tool: 1 },
    claymore: { p: [0, 0.005, 0.025], r: [0.20, PI / 2, 0.03], s: 0.94, out: 0.068, fing: 0.018, tool: 1 },
    torch:    { p: [0, 0.010, 0.025], r: [0.16, 0, 0],         s: 0.86, out: 0.056, fing: 0.014, tool: 0 },
    bucket:   { p: [0, 0.040, 0.050], r: [0.15, 0, 0],         s: 0.85, out: 0.030, fing: 0.000, tool: 0 },
    block:    { p: [0, 0.015, 0.050], r: [0.22, 0.5, 0],       s: 0.88, out: 0.088, fing: 0.020, tool: 0 },
    light:    { p: [0, 0.015, 0.045], r: [-0.25, 0, 0],        s: 0.88, out: 0.066, fing: 0.016, tool: 0 }
  };
  U.POSE = POSE;

  // Scratch objects (allocated once -> ZERO per-frame allocations!)
  const vP = new T.Vector3(), vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3(), vD = new T.Vector3(), vF = new T.Vector3();
  const UP = new T.Vector3(0, 1, 0);
  const qH = new T.Quaternion(), qS = new T.Quaternion(), qP = new T.Quaternion(), qD = new T.Quaternion(), qT = new T.Quaternion(), qCur = new T.Quaternion();
  const eS = new T.Euler();
  const AX = new T.Vector3(1, 0, 0);

  let rigRoot = null, handBone = null, sockNode = null, rigTries = 0, inSocket = false;
  const polishedSet = new WeakSet();

  function findRig(wm) {
    if (!wm || !wm.userData || !wm.userData.pilot || !wm.userData.pilot.near) return false;
    const root = wm.userData.pilot.near.root;
    if (!root) return false;
    if (root === rigRoot && handBone && sockNode) return true;
    if (root === rigRoot && rigTries > 0 && (rigTries % 30) !== 0) { rigTries++; return false; }
    rigRoot = root; handBone = null; sockNode = null; rigTries++;
    root.traverse(o => {
      const n = o.name;
      if (!handBone && (n === 'hand.R' || n === 'handR')) handBone = o;
      if (!sockNode && (n === 'weapon_grip_slot0' || n === 'hand_R_grip')) sockNode = o;
    });
    if (!polishedSet.has(root)) {
      polishedSet.add(root);
      try {
        root.traverse(o => {
          if (!o.isMesh || !o.material) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (!m || m.userData.x100Polished) continue;
            if (m.isMeshStandardMaterial) {
              if (m.metalness > 0.35) m.roughness = Math.min(m.roughness, 0.34);
              else m.roughness = Math.max(0.45, Math.min(0.85, m.roughness));
              m.userData.x100Polished = 1;
            }
          }
        });
        U.polishedRigs++;
      } catch (e) { ERR('rigPolish', e); }
    }
    return !!(handBone && sockNode);
  }

  function resolvePoseKind(hm, id) {
    const gun = getGUN();
    if (gun && gun[id]) return 'gun';
    if (hm.userData && hm.userData.gun) return 'gun';
    const xk = hm.userData && hm.userData.x100Kind;
    if (xk && POSE[xk]) return xk;
    const ck = classifyItem(id);
    if (ck && POSE[ck]) return ck;
    if (hm.userData && hm.userData.bucket) return 'bucket';
    if (id === 39 || id === 48) return 'bucket';
    if (hm.userData && hm.userData.block) return 'block';
    if (hm.userData && hm.userData.tool) return 'pick';
    return 'light';
  }

  function applySocket(modelArg) {
    if (isOff() || inSocket) return;
    inSocket = true;
    try {
      const cm = getCamMode();
      if (!cm) return;
      const wm = getWM();
      if (!wm || (modelArg && modelArg !== wm) || !findRig(wm)) return;
      const hm = getHeld3p();
      if (!hm || !hm.parent || !hm.visible) return;
      const id = getHeldId();

      if (classifyItem(id)) {
        applyItemUpgrade(hm, id);
      }

      const kind = resolvePoseKind(hm, id);
      U.lastKind = kind;
      U.lastId = id;
      if (kind === 'gun') { U.on = 1; return; }

      const C = POSE[kind] || POSE.light;
      wm.updateWorldMatrix(true, false);
      handBone.updateWorldMatrix(true, false);
      sockNode.updateWorldMatrix(false, false);
      handBone.getWorldQuaternion(qH);
      sockNode.getWorldQuaternion(qS);

      eS.set(C.r[0], C.r[1], C.r[2], 'YXZ');
      qD.setFromEuler(eS);
      const keepRot = kind === 'sword' || kind === 'claymore' || kind === 'bucket' || kind === 'pick' || kind === 'axe';
      if (keepRot) { sockNode.getWorldQuaternion(qS); hm.getWorldQuaternion(qCur); qD.copy(qS).invert().multiply(qCur); }

      if (C.tool && !keepRot) {
        hm.getWorldQuaternion(qCur);
        qP.copy(qS).invert();
        vA.set(0, 1, 0).applyQuaternion(qCur).applyQuaternion(qP);
        vB.set(0, 1, 0).applyQuaternion(qD);
        const a0 = Math.atan2(vB.z, vB.y), a1 = Math.atan2(vA.z, vA.y);
        let d = a1 - a0;
        if (d > PI) d -= 2 * PI;
        if (d < -PI) d += 2 * PI;
        if (d > 0.85) d = 0.85;
        if (d < -0.85) d = -0.85;
        qT.setFromAxisAngle(AX, -d);
        qD.premultiply(qT);
      }

      qP.copy(qS).invert().multiply(qH);
      vP.set(C.p[0], C.p[1], C.p[2]);
      vA.set(0, 0, 1).applyQuaternion(qP);
      vP.addScaledVector(vA, C.out || 0);
      vB.set(0, 1, 0).applyQuaternion(qP);
      vP.addScaledVector(vB, C.fing || 0);

      hm.position.copy(vP);
      hm.quaternion.copy(qD);
      // swords: heroic ready pose, blade forward and slightly up (worldModel +Z is the rig's back, so forward = -Z)
      if (kind === 'sword' || kind === 'claymore') {
        hm.updateWorldMatrix(true, false);
        hm.getWorldQuaternion(qCur);
        vC.set(0, 1, 0).applyQuaternion(qCur).normalize();
        wm.getWorldQuaternion(qP);
        vF.set(0, 0, -1).applyQuaternion(qP); vF.y = 0; vF.normalize();
        vD.copy(vF).multiplyScalar(0.80).addScaledVector(UP, 0.60).normalize();
        qT.setFromUnitVectors(vC, vD);
        qD.copy(qT).multiply(qCur);          // desired world rotation
        sockNode.getWorldQuaternion(qS);
        qD.premultiply(qS.invert());         // into socket-local space
        if (hm.parent && hm.parent !== sockNode) {
          hm.parent.getWorldQuaternion(qS);
          sockNode.getWorldQuaternion(qP);
          // parent may differ from socket: recompute local from desired world
          qD.copy(qT).multiply(qCur).premultiply(qS.invert());
        }
      }
      if (kind === 'sword' || kind === 'claymore') hm.quaternion.copy(qD);
      hm.scale.setScalar(C.s);
      hm.updateMatrixWorld(true);
      U.on = 1;
      U.socketN++;
    } catch (e) {
      ERR('socket', e);
    } finally {
      inSocket = false;
    }
  }

  // ---- Pillar C: Mob Silhouette & Proportion Polish (cached merged geometry, animation-safe) ----
  // Mob silhouette accents, authored in each mob root's own frame (measured at runtime): forward +Z, up +Y.
  // sheep: fleece centre ~(0,0.84,-0.02) x+-0.48 y 0.51..1.15 z -0.67..0.63, head group (0,0.98,0.46);
  // pig: head group (0,0.68,0.42), snout (0,0.61,0.78), tail (0,0.70,-0.57);
  // duck: head group (0,0.3,0.2), bill (0,0.41,0.33), body y 0.09..0.33, tail z~-0.38.
  const _mRel = new T.Matrix4();
  function relMatrix(root, obj, out) {
    root.updateWorldMatrix(true, false);
    obj.updateWorldMatrix(true, false);
    return out.copy(root.matrixWorld).invert().multiply(obj.matrixWorld);
  }
  function sheepAccents() {
    const wool = 0xf1ebdd, woolD = 0xe2dac8, face = 0x5a5550;
    const body = [];
    const tufts = [[0, 1.15, -0.05, 0.15], [-0.22, 1.11, 0.18, 0.12], [0.22, 1.11, 0.18, 0.12], [-0.24, 1.10, -0.28, 0.12], [0.24, 1.10, -0.28, 0.12],
      [0, 1.12, 0.36, 0.12], [0, 1.08, -0.50, 0.12], [-0.44, 0.92, -0.05, 0.11], [0.44, 0.92, -0.05, 0.11], [-0.42, 0.90, -0.36, 0.10], [0.42, 0.90, -0.36, 0.10],
      [-0.40, 0.94, 0.26, 0.10], [0.40, 0.94, 0.26, 0.10], [-0.18, 1.13, -0.08, 0.11], [0.18, 1.13, -0.08, 0.11]];
    for (let i = 0; i < tufts.length; i++) { const t = tufts[i]; body.push({ geo: new T.IcosahedronGeometry(t[3], 0), mat4: xf(t[0] * 1.10, t[1] + 0.07, t[2], 0, i * 0.7, 0, 1.45, 1.15, 1.4), color: woolD }); }
    body.push({ geo: new T.IcosahedronGeometry(0.075, 0), mat4: xf(0, 0.86, -0.70, 0, 0, 0, 0.9, 1.3, 0.9), color: wool });
    const head = [];
    head.push({ geo: new T.IcosahedronGeometry(0.13, 0), mat4: xf(0, 1.18, 0.44, 0, 0, 0, 1.25, 0.75, 1.0), color: wool });
    for (const sx of [-1, 1]) head.push({ geo: new T.ConeGeometry(0.030, 0.11, 5), mat4: xf(sx * 0.20, 1.15, 0.46, 0.2, 0, -sx * 1.25), color: face });
    return { body: mergeParts(body), head: mergeParts(head), bodyOn: 'fleece', headOn: 'head' };
  }
  function pigAccents() {
    const pink = 0xefb6aa, pinkD = 0xd9908a, snout = 0xe9a99b;
    const body = [];
    body.push({ geo: new T.TorusGeometry(0.045, 0.016, 5, 10, PI * 1.6), mat4: xf(0, 0.76, -0.60, 0, PI / 2, 0.6), color: pinkD });
    body.push({ geo: new T.IcosahedronGeometry(0.12, 0), mat4: xf(0, 0.93, 0.20, 0, 0, 0, 1.6, 0.45, 1.2), color: pink });
    body.push({ geo: new T.IcosahedronGeometry(0.12, 0), mat4: xf(0, 0.92, -0.36, 0, 0, 0, 1.5, 0.45, 1.1), color: pink });
    const head = [];
    for (const sx of [-1, 1]) head.push({ geo: new T.ConeGeometry(0.075, 0.17, 4), mat4: xf(sx * 0.17, 0.95, 0.44, -0.55, sx * 0.35, -sx * 0.45, 1.0, 1.0, 0.45), color: pinkD });
    head.push({ geo: new T.TorusGeometry(0.105, 0.018, 5, 12), mat4: xf(0, 0.61, 0.86, 0, 0, 0, 1.25, 0.95, 1.0), color: snout });
    return { body: mergeParts(body), head: mergeParts(head), bodyOn: 'g', headOn: 'head' };
  }
  function duckAccents() {
    const feather = 0x7a5d48, featherD = 0x5e4636, tail = 0x3a332c, bill = 0xe0922f;
    const body = [];
    for (const sx of [-1, 1]) {
      body.push({ geo: new T.IcosahedronGeometry(0.075, 0), mat4: xf(sx * 0.155, 0.25, -0.02, 0, 0, 0, 0.45, 0.75, 1.9), color: feather });
      body.push({ geo: new T.ConeGeometry(0.045, 0.16, 4), mat4: xf(sx * 0.15, 0.24, -0.20, -1.75, 0, 0, 1.0, 1.0, 0.5), color: featherD });
    }
    body.push({ geo: new T.ConeGeometry(0.055, 0.15, 5), mat4: xf(0, 0.33, -0.40, -1.05, 0, 0, 1.2, 1.0, 0.45), color: tail });
    const head = [];
    head.push({ geo: new T.BoxGeometry(0.030, 0.014, 0.11), mat4: xf(0, 0.425, 0.34), color: bill });
    head.push({ geo: new T.ConeGeometry(0.030, 0.085, 5), mat4: xf(0, 0.525, 0.15, -0.5, 0, 0), color: feather });
    return { body: mergeParts(body), head: mergeParts(head), bodyOn: 'rig', headOn: 'head' };
  }
  const mobAccCache = Object.create(null);
  function getMobAccent(kind) {
    if (mobAccCache[kind] !== undefined) return mobAccCache[kind];
    let acc = null;
    if (kind === 'sheep') acc = sheepAccents();
    else if (kind === 'pig') acc = pigAccents();
    else if (kind === 'duck') acc = duckAccents();
    mobAccCache[kind] = acc;
    return acc;
  }
  function attachAccent(a, geo, target, name) {
    if (!geo || !target) return;
    const m = new T.Mesh(geo, getSharedMat('mobAccent'));
    m.name = name;
    // geometry is authored in the mob root frame; express it in the target child's frame
    relMatrix(a.g, target, _mRel).invert();
    m.applyMatrix4(_mRel);
    target.add(m);
  }
  const mobDone = new WeakSet();
  function upgradeMob(a) {
    if (isOff() || !a || !a.g || mobDone.has(a)) return;
    mobDone.add(a);
    const acc = getMobAccent(a.kind);
    if (!acc) return;
    try {
      const bodyT = acc.bodyOn === 'fleece' ? (a.fleece || a.full || a.g) : acc.bodyOn === 'rig' ? (a.rig || a.g) : a.g;
      const headT = (a.head && a.head.isObject3D) ? a.head : a.g;
      attachAccent(a, acc.body, bodyT, 'x100MobBody');
      attachAccent(a, acc.head, headT, 'x100MobHead');
      U.upgradedMobs++;
    } catch (e) { ERR('mob', e); }
  }

  function scanMobs() {
    if (isOff()) return;
    const list = getMobs();
    if (!Array.isArray(list)) return;
    for (let i = 0; i < list.length; i++) upgradeMob(list[i]);
  }

  // ---- Hooks (safe, idempotent, zero scope bugs, ZERO scene.onBeforeRender recursion!) ----
  function installHooks() {
    if (isOff()) return;
    try {
      if (typeof makeItemMesh === 'function' && !makeItemMesh.__x100) {
        const origMake = makeItemMesh;
        makeItemMesh = function (id) {
          const g = origMake.apply(this, arguments);
          try { if (!isOff() && g) applyItemUpgrade(g, id); } catch (e) { ERR('makeItem', e); }
          return g;
        };
        makeItemMesh.__x100 = 1;
        U.hooked.makeItem = 1;
      }
    } catch (e) { ERR('hookMake', e); }

    try {
      if (typeof setHeld === 'function' && !setHeld.__x100) {
        const origSet = setHeld;
        setHeld = function (id) {
          const r = origSet.apply(this, arguments);
          try {
            if (!isOff()) {
              const hm = getHeld3p();
              if (hm) applyItemUpgrade(hm, id);
            }
          } catch (e) { ERR('setHeld', e); }
          return r;
        };
        setHeld.__x100 = 1;
        U.hooked.setHeld = 1;
      }
    } catch (e) { ERR('hookSetHeld', e); }

    try {
      if (typeof spawnMob === 'function' && !spawnMob.__x100) {
        const origSpawn = spawnMob;
        spawnMob = function () {
          const a = origSpawn.apply(this, arguments);
          try { if (!isOff() && a) upgradeMob(a); } catch (e) { ERR('spawnMob', e); }
          return a;
        };
        spawnMob.__x100 = 1;
        U.hooked.spawnMob = 1;
      }
    } catch (e) { ERR('hookSpawn', e); }

    // Wrap __pilot1235.sync AFTER glx-ani-hold3p so applySocket runs right after GLX-ANIHOLD3P.post() with ZERO recursion!
    try {
      const P1 = W.__pilot1235;
      if (P1 && typeof P1.sync === 'function' && P1.sync.__aniHold3p && !P1.sync.__x100) {
        const origSync = P1.sync;
        const wrapped = function (model) {
          const res = origSync.apply(this, arguments);
          try { applySocket(model); } catch (e) { ERR('sync', e); }
          try { applyFP(); } catch (e) { ERR('fp', e); }
          try { if ((U.mobTick = (U.mobTick || 0) + 1) % 30 === 0) scanMobs(); } catch (e) { ERR('mobs', e); }
          return res;
        };
        for (const k in origSync) if (!(k in wrapped)) try { wrapped[k] = origSync[k]; } catch (_) {}
        wrapped.__x100 = 1;
        P1.sync = wrapped;
        U.hooked.pilotSync = 1;
      }
    } catch (e) { ERR('hookPilot', e); }

    scanMobs();
  }

  installHooks();
  let pollN = 0;
  const iv = setInterval(() => {
    installHooks();
    if (++pollN > 100000) clearInterval(iv);
  }, 500);
})(typeof window !== 'undefined' ? window : this);
