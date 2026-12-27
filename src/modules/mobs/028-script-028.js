
/* GLX-SING1316 (v1.2.115): the pop star becomes a small dancing Singer item.
   - The giant pop star no longer spawns or roams (her code is kept, just held off:
     spawn / teleport calls are refused and the Teleport to Pop Star row is hidden).
   - New item "Singer". With it selected, LT / right-click / tap Place (the normal
     useItem path) puts a cup-sized singer (~0.3 blocks) on top of the block you aim at.
     She struts a small circle on that one block top doing her four-pose dance, with her
     song playing quietly from the nearest singer (spatial).
   - Hitting her (RT / left-click / hold) picks her up and drops the Singer item back.
   - Cheap: one hidden master rig is posed once per frame; each singer is a clone that
     shares every geometry and material and just copies the animated node transforms.
     Capped at 20, hidden past 36 blocks, no collider (she never blocks you).
   - Placed singers are saved with the world (prog.singers1316, keyed by world id). */
(function sing1316() {
  const U = window.__sing1316 = {err: null, id: 0, placed: 0, removed: 0, given: 0, giantBlocked: 0, list: [], CAP: 20, HEIGHT: 0.3, nodes: 0, animNodes: 0, meshes: 0, songOn: 0, poseMs: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const C = window.__popstarCore;
  if (!C) { ERR('core', 'missing __popstarCore'); return; }
  const say = t => { try { toast(t); } catch (_) {} };

  // ---------- 1. hold the giant off (hide, never delete) ----------
  function holdGiant() {
    const V = window.__v1251;
    if (!V || V._s1316) return !!V;
    V._s1316 = 1;
    ['spawnAt', 'maybeSpawn', 'forcePresent', 'teleportTo', 'flushPending'].forEach(name => {
      if (typeof V[name] !== 'function') return;
      const orig = V[name];
      V[name] = function () {
        if (window.__giantPopstarOK) return orig.apply(this, arguments);
        U.giantBlocked++;
        if (name === 'teleportTo') { say('The pop star is a Singer now. Place her on a block from your inventory!'); return false; }
        return null;
      };
    });
    try { V.pendingPresent = null; V.pendingTp = null; } catch (_) {}
    try { if (V.present && typeof V.despawn === 'function') V.despawn(); } catch (e) { ERR('desp', e); }
    try {
      const tpm = window.__tpm || window.__ui22;
      if (tpm && typeof tpm.list === 'function' && !tpm._s1316) {
        const ls = tpm.list;
        tpm.list = function () { const L = ls.apply(this, arguments) || []; return window.__giantPopstarOK ? L : L.filter(e => !e || e.id !== 'tpmPopstar'); };
        tpm._s1316 = 1;
      }
    } catch (e) { ERR('tpm', e); }
    return true;
  }
  try { const st = document.createElement('style'); st.textContent = '#tpmPopstar{display:none!important}'; document.head.appendChild(st); } catch (_) {}
  holdGiant();
  setInterval(() => { try { holdGiant(); const V = window.__v1251; if (V && V.present && !window.__giantPopstarOK) V.despawn(); } catch (e) { ERR('hold', e); } }, 2000);

  // ---------- 2. the item ----------
  try {
    let id = 1316; while ((NAMES[id] !== undefined && NAMES[id] !== 'Singer') || (ICONS[id] && NAMES[id] !== 'Singer')) id++;
    U.id = id; IT.SINGER = id; NAMES[id] = 'Singer';
    try { if (typeof DESC !== 'undefined' && DESC) DESC[id] = 'LT / right-click / tap Place: put a dancing singer on a block. Hit her to pick her up.'; } catch (_) {}
    ICONS[id] = drawIcon(g => {
      // long blonde hair behind
      g.fillStyle = '#e8c45a'; g.beginPath(); g.ellipse(0, -14, 10, 9, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-10, -14); g.quadraticCurveTo(-13, 0, -8, 4); g.lineTo(8, 4); g.quadraticCurveTo(13, 0, 10, -14); g.fill();
      // legs + gold boots
      g.fillStyle = '#f9d6b0'; g.fillRect(-5, 10, 4, 12); g.fillRect(1.5, 10, 4, 12);
      g.fillStyle = '#f2c21a'; g.fillRect(-6, 20, 5.5, 8); g.fillRect(1, 20, 5.5, 8);
      g.fillStyle = '#fff1a8'; g.fillRect(-5.5, 21, 1.5, 6); g.fillRect(1.5, 21, 1.5, 6);
      // arms: left on hip, right up with mic
      g.strokeStyle = '#f9d6b0'; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(-6, -6); g.lineTo(-11, 1); g.lineTo(-7, 6); g.stroke();
      g.beginPath(); g.moveTo(6, -6); g.lineTo(11, -12); g.lineTo(7, -18); g.stroke();
      g.fillStyle = '#222'; g.save(); g.translate(7.5, -20); g.rotate(-0.5); g.fillRect(-1.2, -1, 2.4, 7); g.restore();
      g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(6.4, -21.5, 2.2, 0, 7); g.fill();
      // gold sparkly mini-dress
      const gr = g.createLinearGradient(0, -8, 0, 12); gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#d99a00');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-6, -8); g.lineTo(6, -8); g.lineTo(5, 0); g.lineTo(9, 12); g.lineTo(-9, 12); g.lineTo(-5, 0); g.closePath(); g.fill();
      g.strokeStyle = '#8a5a00'; g.lineWidth = 0.8; g.stroke();
      g.fillStyle = '#fffbe0'; for (let j = 0; j < 12; j++) { g.beginPath(); g.arc(Math.sin(j * 2.3) * 6, Math.cos(j * 1.7) * 9 + 2, 0.75, 0, 7); g.fill(); }
      // star belt
      g.fillStyle = '#fff6c0'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 1.2 : 2.8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
      // head + face, side fringe
      g.fillStyle = '#f9d6b0'; g.beginPath(); g.arc(0, -15, 5.6, 0, 7); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(-1, -19.5, 6.4, 3, -0.2, Math.PI, 0); g.fill();
      g.fillStyle = '#2a4a8a'; g.fillRect(-2.8, -15.5, 1.4, 1.4); g.fillRect(1.4, -15.5, 1.4, 1.4);
      g.fillStyle = '#d0485a'; g.fillRect(-1.2, -12.4, 2.4, 1);
    });
    if (!ORDER.includes(id)) ORDER.push(id);
    try { if (typeof CREATIVE_ALL !== 'undefined' && !CREATIVE_ALL.includes(id)) CREATIVE_ALL.push(id); } catch (_) {}
  } catch (e) { ERR('item', e); }

  // ---------- 3. shared model: ONE skinned mesh per singer ----------
  // The full pop-star rig has ~270 meshes. At cup size that would be ~270 draw calls
  // per singer, so it is baked once into a single vertex-coloured SkinnedMesh: every
  // part is skinned (weight 1) to the node the dance moves it with. Each singer then
  // costs one draw call plus copying ~40 bone matrices from the one posed rig.
  let rig = null, bones = null, bindInv = null, geo = null, mat = null, S = 1;
  const rel = [];                        // per-frame bone matrices (root-local), shared by every singer
  function avgTex(t) {
    try {
      const im = t && t.image; if (!im || !(im.width > 0)) return null;
      const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
      g.drawImage(im, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data;
      let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 40) continue; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      if (!n) return null;
      const out = new THREE.Color(r / n / 255, gg / n / 255, b / n / 255);
      try { if (THREE.sRGBEncoding != null && t.encoding === THREE.sRGBEncoding) out.convertSRGBToLinear(); } catch (_) {}
      return out;
    } catch (_) { return null; }
  }
  function ensureMaster() {
    if (rig) return rig;
    const parts = C.make();
    if (parts.light) { try { parts.g.remove(parts.light); } catch (_) {} parts.light = null; }
    S = U.HEIGHT / (C.HEIGHT || 32);
    const nodes = []; parts.g.traverse(o => nodes.push(o));
    const snap = () => nodes.map(o => [o.position.x, o.position.y, o.position.z, o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z]);
    C.applyPose(parts, C.stepState(0.01)); const base = snap(); const moved = new Set([0]);
    for (const t of [1.7, 4.1, 7.3, 9.9, 13.6, 17.2, 21.5, 26.1, 29.3, 31.9]) {
      C.applyPose(parts, C.stepState(t)); const sn = snap();
      for (let i = 1; i < sn.length; i++) for (let k = 0; k < 10; k++) if (Math.abs(sn[i][k] - base[i][k]) > 1e-6) { moved.add(i); break; }
    }
    // bind pose = a mid-dance pose
    C.applyPose(parts, C.stepState(0.01));
    parts.g.position.set(0, 0, 0); parts.g.rotation.set(0, 0, 0); parts.g.scale.set(1, 1, 1);
    parts.g.updateMatrixWorld(true);
    bones = [...moved].sort((a, b) => a - b).map(i => nodes[i]);
    const boneIx = new Map(bones.map((o, i) => [o, i]));
    const rootInv = new THREE.Matrix4().copy(parts.g.matrixWorld).invert();
    bindInv = bones.map(o => new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld).invert());
    const P3 = [], N3 = [], C3 = [], SI = [], SW = [], IX = [];
    let vbase = 0, meshes = 0;
    const visibleChain = o => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; };
    const col = new THREE.Color(), em = new THREE.Color();
    parts.g.traverse(o => {
      if (!o.isMesh || !o.geometry || !visibleChain(o)) return;
      let bo = o; while (bo && !boneIx.has(bo)) bo = bo.parent;
      const bi = bo ? boneIx.get(bo) : 0;
      const g = o.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(rootInv, o.matrixWorld));
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      col.set(0xffffff); if (m && m.color) col.copy(m.color);
      if (m && m.map) { const a = avgTex(m.map); if (a) col.multiply(a); }
      const isDress = !!(m && parts.dressMat && m === parts.dressMat);
      if (m && m.emissive) { em.copy(m.emissive).multiplyScalar(Math.min(1, (m.emissiveIntensity || 1) * 0.35)); col.r = Math.min(1, col.r + em.r); col.g = Math.min(1, col.g + em.g); col.b = Math.min(1, col.b + em.b); }
      const pos = g.attributes.position, nor = g.attributes.normal; if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        P3.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        if (nor) N3.push(nor.getX(i), nor.getY(i), nor.getZ(i)); else N3.push(0, 1, 0);
        if (isDress) {   // gold sequins: per-vertex sparkle instead of the sequin texture
          const h = Math.sin(i * 12.9898 + vbase * 78.233) * 43758.5453, r = h - Math.floor(h);
          const k = r > 0.93 ? 1.6 : 0.78 + r * 0.42;
          C3.push(Math.min(1, col.r * k), Math.min(1, col.g * k), Math.min(1, col.b * k * (r > 0.93 ? 1.8 : 1)));
        } else C3.push(col.r, col.g, col.b);
        SI.push(bi, 0, 0, 0); SW.push(1, 0, 0, 0);
      }
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) IX.push(a[i] + vbase); }
      else for (let i = 0; i < pos.count; i++) IX.push(i + vbase);
      vbase += pos.count; meshes++;
      g.dispose();
    });
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    geo.setIndex(vbase > 65535 ? new THREE.Uint32BufferAttribute(IX, 1) : new THREE.Uint16BufferAttribute(IX, 1));
    geo.computeBoundingSphere();
    geo.boundingSphere.radius = Math.max(geo.boundingSphere.radius, 24);   // she sways; keep culling generous (model units)
    mat = new THREE.MeshPhongMaterial({vertexColors: true, skinning: true, side: THREE.DoubleSide, emissive: 0x2a2008, shininess: 40, specular: 0x5a4a2a});
    try { mat.toneMapped = false; } catch (_) {}
    rig = parts;
    U.nodes = nodes.length; U.animNodes = bones.length; U.meshes = 1; U.srcMeshes = meshes; U.verts = vbase; U.tris = IX.length / 3;
    for (let i = 0; i < bones.length; i++) rel.push(new THREE.Matrix4());
    poseRig(0.01);
    return rig;
  }
  // Pose the one rig and work out each bone's root-local matrix.
  const _inv = new THREE.Matrix4();
  function poseRig(t) {
    C.applyPose(rig, C.stepState(t), {l: 0, r: 0, h: 0});
    rig.g.updateMatrixWorld(true);
    _inv.copy(rig.g.matrixWorld).invert();
    for (let i = 0; i < bones.length; i++) rel[i].multiplyMatrices(_inv, bones[i].matrixWorld);
  }
  function makeClone() {
    ensureMaster();
    const g = new THREE.Group();
    const bs = bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
    const mesh = new THREE.SkinnedMesh(geo, mat);
    bs.forEach(b => mesh.add(b));
    mesh.bind(new THREE.Skeleton(bs, bindInv), new THREE.Matrix4());
    mesh.frustumCulled = true; mesh.castShadow = false; mesh.receiveShadow = false;
    g.add(mesh);
    g.scale.setScalar(S);
    g.name = 'tinySinger';
    for (let i = 0; i < bs.length; i++) bs[i].matrix.copy(rel[i]);
    return {g, mesh, anim: bs};
  }

  // ---------- 4. singers ----------
  const keyOf = (x, y, z) => x + ',' + y + ',' + z;
  const curDim = () => { try { return (typeof DIM !== 'undefined' && DIM && DIM.cur) ? String(DIM.cur) : ''; } catch (_) { return ''; } };
  const worldKey = () => { try { return (typeof current !== 'undefined' && current && current.id) ? String(current.id) : ''; } catch (_) { return ''; } };
  function save() {
    try { prog.singers1316 = {w: worldKey(), L: U.list.map(s => [s.x, s.y, s.z, +s.ph.toFixed(3), s.dim])}; } catch (e) { ERR('save', e); }
  }
  function add(x, y, z, ph, dim, quiet) {
    if (U.list.length >= U.CAP) return null;
    const c = makeClone();
    const s = {x, y, z, ph: ph == null ? Math.random() * Math.PI * 2 : ph, dim: dim || '', g: c.g, anim: c.anim};
    s.g.position.set(x + 0.5, y + 1, z + 0.5);
    try { scene.add(s.g); } catch (e) { ERR('add', e); }
    U.list.push(s);
    if (!quiet) save();
    return s;
  }
  function remove(s, drop) {
    const i = U.list.indexOf(s); if (i < 0) return;
    U.list.splice(i, 1);
    try { scene.remove(s.g); } catch (_) {}   // clones own no geometry/material, nothing to dispose
    if (drop && !MODE.infinite) {
      let landed = false;
      try { const last0 = drops[drops.length - 1]; dropItem(U.id, 1, s.x + 0.5, s.y + 1.2, s.z + 0.5, (Math.random() - .5) * 1.2, 2.4, (Math.random() - .5) * 1.2, 0.35); const d = drops[drops.length - 1]; landed = !!(d && d !== last0 && d.id === U.id); } catch (e) { ERR('drop', e); }
      if (!landed) { try { addItem(U.id, 1); renderHotbar(); } catch (e) { ERR('give2', e); } }   // drops can be paused while the world is still building
      U.lastDrop = landed ? 'drop' : 'inv';
    }
    U.removed++;
    save();
  }
  function clearAll() { for (const s of U.list.slice()) { try { scene.remove(s.g); } catch (_) {} } U.list.length = 0; }
  U.at = (x, y, z) => U.list.find(s => s.x === x && s.y === y && s.z === z) || null;
  U.add = add; U.remove = remove; U.clearAll = clearAll;

  // Restore saved singers when a world starts; never leak them between worlds.
  let loadedFor = null;
  setInterval(() => {
    try {
      if (typeof started === 'undefined' || !started) { if (loadedFor !== null && U.list.length) clearAll(); loadedFor = null; return; }
      const wk = worldKey();
      if (loadedFor === wk) return;
      loadedFor = wk; clearAll();
      const d = prog && prog.singers1316;
      if (d && d.w === wk && Array.isArray(d.L)) for (const r of d.L) add(r[0], r[1], r[2], r[3], r[4] || '', true);
      U.restored = U.list.length;
    } catch (e) { ERR('restore', e); }
  }, 700);

  // ---------- 5. given once ----------
  U.give = () => { try {
    if (typeof started === 'undefined' || !started || typeof prog === 'undefined' || !prog || prog.singer1316) return false;
    prog.singer1316 = 1; addItem(U.id, 1); U.given++;
    try { if (MODE && Array.isArray(MODE.hotbar) && !MODE.hotbar.includes(U.id)) { const j = MODE.hotbar.findIndex(v => !v); if (j >= 0) MODE.hotbar[j] = U.id; } } catch (_) {}
    try { renderHotbar(); } catch (_) {}
    return true; } catch (e) { ERR('give', e); return false; } };
  setInterval(U.give, 1500);

  // ---------- 6. place: LT / right-click / tap Place (normal useItem path) ----------
  U.place = function () {
    if (menuOpen || paused || dead || !started) return 'busy';
    if (!(MODE.infinite || cnt(U.id) > 0)) { say('No Singer left'); return 'none'; }
    const r = raycast(5);
    if (!r) { say('Aim at a block to put the Singer on'); return 'aim'; }
    let [x, y, z] = r.hit;
    let b = getB(x, y, z);
    try { if ((PLANT[b] === 1 || b === T.TALLGRASS) && solid(x, y - 1, z)) { y -= 1; b = getB(x, y, z); } } catch (_) {}
    if (!solid(x, y, z) || b === T.WATER || b === T.LAVA) { say('The Singer needs a solid block'); return 'nosolid'; }
    const above = getB(x, y + 1, z);
    if (solid(x, y + 1, z) && !(PLANT[above] === 1 || above === T.TALLGRASS)) { say('Clear the top of the block first'); return 'covered'; }
    if (U.at(x, y, z)) { say('A singer is already dancing there'); return 'taken'; }
    if (U.list.length >= U.CAP) { say('Up to ' + U.CAP + ' singers at once'); return 'cap'; }
    const s = add(x, y, z, null, curDim());
    if (!s) return 'fail';
    useUp(U.id);
    U.placed++;
    try { swing('place'); placeT = 0.2; } catch (_) {}
    try { sfx('pop', .5); } catch (_) {}
    try { renderHotbar(); } catch (_) {}
    U.last = [x, y, z];
    return 'ok';
  };
  try {
    const ui0 = useItem;
    useItem = function () { if (selId === U.id) { try { U.place(); } catch (e) { ERR('place', e); } return; } return ui0.apply(this, arguments); };
  } catch (e) { ERR('uiw', e); }

  // ---------- 7. hit her to pick her up ----------
  function aimed(maxT) {
    const d = lookDir(), ox = P.x, oy = P.y + EYE, oz = P.z;
    let best = null, bt = maxT;
    for (const s of U.list) {
      if (!s.g.visible) continue;
      const cx = s.g.position.x, cy = s.g.position.y + U.HEIGHT * 0.5, cz = s.g.position.z;
      const vx = cx - ox, vy = cy - oy, vz = cz - oz, t = vx * d[0] + vy * d[1] + vz * d[2];
      if (t < 0 || t > bt) continue;
      const px = ox + d[0] * t - cx, py = oy + d[1] * t - cy, pz = oz + d[2] * t - cz;
      if (Math.hypot(px, py * 0.7, pz) < 0.34) { best = s; bt = t; }   // 0.34 > strut radius 0.2: aiming at the middle of her block always catches her
    }
    return best;
  }
  U.aimed = aimed;
  let holdOff = false;
  U.hit = function (s) { if (!s) return false; remove(s, true); try { swing(); } catch (_) {} try { sfx('pop', .6); } catch (_) {} try { burst(s.x + .5, s.y + 1.15, s.z + .5, 0xf2c21a, 10, .6); } catch (_) {} return true; };
  try {
    const uI = updateInteraction;
    updateInteraction = function (dt) {
      try {
        const att = !!(attackMouse || attackPad || attackTouch);
        if (!att) holdOff = false;
        else if (holdOff) { try { if (attackCd > 0) attackCd -= dt; } catch (_) {} return; }   // do not mine the block under her in the same press
        else if (U.list.length && !menuOpen && !paused && !dead && started) {
          const s = aimed(4);
          if (s) { const rs = raycast(5); if (!rs || rs.t + 0.6 >= Math.hypot(s.g.position.x - P.x, s.g.position.y + 0.15 - P.y - EYE, s.g.position.z - P.z)) { U.hit(s); holdOff = true; return; } }
        }
      } catch (e) { ERR('hit', e); }
      return uI.apply(this, arguments);
    };
  } catch (e) { ERR('uiw2', e); }

  // ---------- 8. per-frame dance (one pose, many cheap copies) ----------
  const R = 0.2;                               // strut circle radius on the block top
  const OMEGA = (C.STRIDE / C.BEAT) * (U.HEIGHT / (C.HEIGHT || 32)) / R;
  let tLocal = 0, nextCheck = 0;
  const song = {src: null, gain: null, pan: null, t0: 0, want: 0, loading: 0};
  function acOk() { try { return typeof AC !== 'undefined' && AC && AC.createGain && AC.state !== 'closed'; } catch (_) { return false; } }
  function songV() { try { return Math.max(0, Math.min(1, Math.max(SET.music, SET.sfx * 0.55))); } catch (_) { return 0.6; } }
  function songStart() {
    if (song.src || !acOk()) return;
    const V = window.__v1251, buf = V && V.songBuf;
    if (!buf) { if (V && typeof V.loadSong === 'function' && !song.loading) { song.loading = 1; try { V.loadSong(); } catch (_) {} setTimeout(() => { song.loading = 0; }, 4000); } return; }
    try {
      const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = AC.createGain(); g.gain.value = 0.0001;
      let out = g;
      if (AC.createPanner) {
        const p = AC.createPanner();
        try { p.panningModel = 'equalpower'; p.distanceModel = 'linear'; p.refDistance = 1.5; p.maxDistance = 22; p.rolloffFactor = 1; } catch (_) {}
        g.connect(p); out = p; song.pan = p;
      }
      out.connect((typeof master !== 'undefined' && master) ? master : AC.destination);
      src.connect(g); src.start();
      song.src = src; song.gain = g; song.t0 = AC.currentTime; U.songOn = 1;
    } catch (e) { ERR('song', e); }
  }
  function songStop() {
    if (!song.src) return;
    try { song.src.stop(); } catch (_) {}
    try { song.src.disconnect(); song.gain.disconnect(); if (song.pan) song.pan.disconnect(); } catch (_) {}
    song.src = song.gain = song.pan = null; U.songOn = 0;
  }
  U.songStop = songStop;

  function tick(dt) {
    if (!U.list.length) { if (song.src) songStop(); return; }
    if (typeof started !== 'undefined' && !started) return;
    const t0 = performance.now();
    if (paused) { if (song.gain) try { song.gain.gain.setTargetAtTime(0.0001, AC.currentTime, 0.05); } catch (_) {} return; }
    tLocal += Math.min(0.1, dt || 0);
    const t = (song.src && acOk()) ? ((AC.currentTime - song.t0) % C.LOOP) : (tLocal % C.LOOP);
    const cam = (typeof camera !== 'undefined' && camera) ? camera.position : P;
    const dim = curDim();
    let anyVis = false, near = null, nd = 1e9;
    for (const s of U.list) {
      const dx = s.x + 0.5 - cam.x, dy = s.y + 1 - cam.y, dz = s.z + 0.5 - cam.z, d = Math.hypot(dx, dy, dz);
      const vis = s.dim === dim && d < 36;
      s.g.visible = vis;
      if (!vis) continue;
      anyVis = true;
      if (d < nd) { nd = d; near = s; }
    }
    // A singer whose block was dug out pops off as an item.
    const now = performance.now();
    if (now > nextCheck) {
      nextCheck = now + 250;
      for (const s of U.list.slice()) { if (s.dim !== dim) continue; try { if (!solid(s.x, s.y, s.z)) remove(s, true); } catch (_) {} }
    }
    if (anyVis) {
      ensureMaster();
      poseRig(t);
      const ang = OMEGA * t;
      for (const s of U.list) {
        if (!s.g.visible) continue;
        const a = s.ph + ang;
        s.g.position.set(s.x + 0.5 + Math.sin(a) * R, s.y + 1, s.z + 0.5 + Math.cos(a) * R);
        s.g.rotation.set(0, a + Math.PI / 2, 0);
        const A = s.anim;
        for (let i = 0; i < A.length; i++) A[i].matrix.copy(rel[i]);
      }
    }
    // Quiet spatial song from the nearest singer.
    if (near && nd < 22 && songV() > 0.01) {
      songStart();
      if (song.src) {
        try {
          const p = song.pan, x = near.g.position.x, y = near.g.position.y + 0.15, z = near.g.position.z;
          if (p) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
          song.gain.gain.setTargetAtTime(0.32 * songV(), AC.currentTime, 0.2);
        } catch (_) {}
      }
    } else if (song.src) {
      try { song.gain.gain.setTargetAtTime(0.0001, AC.currentTime, 0.3); } catch (_) {}
      if (!near || nd > 40) songStop();
    }
    U.poseMs = performance.now() - t0;
  }
  U.tick = tick;
  try {
    const um = updateMobs;
    updateMobs = function (dt) { const r = um.apply(this, arguments); try { tick(dt); } catch (e) { ERR('tick', e); } return r; };
  } catch (e) { ERR('umw', e); }

  // ---------- 9. held item: a wee static singer in your hand ----------
  try {
    const mi = makeItemMesh;
    makeItemMesh = function (id) {
      if (id === U.id) { try { const c = makeClone(); const g = new THREE.Group(); c.g.scale.setScalar(0.24 / (C.HEIGHT || 32)); c.g.position.y = -0.1; c.g.rotation.y = 0.6; c.mesh.frustumCulled = false; g.add(c.g); g.userData.__gs = null; return g; } catch (e) { ERR('mi', e); } }
      return mi.apply(this, arguments);
    };
  } catch (e) { ERR('miw', e); }
})();

/* GLX-MAP1317 (v1.2.117): the map in your hand is the player's hand-drawn UK chart.
   The old C112/C345 compose still runs; this paint hides it under the artwork.
   The red player arrow and heading stay live, georeferenced to the chart.
   The sheet uses the art's portrait aspect, with no stretch and no mirror.
   Hands, guns, __fpa, and the torch/pick jitter fixes are not touched. */
(function map1317() {
  const U = window.__map1317 = {
    err: null, on: 1, version: '1.2.117',
    src: 'assets/ui/uk-hand-map.webp',
    artW: 1200, artH: 1648,
    fx0: 65, fy0: 18, fx1: 1134, fy1: 1632,
    latN: 61.0, latS: 49.8, lonW: -11, lonE: 2.2,
    ready: 0, painted: 0, img: null, tw: 0, th: 0, hook: 0
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const T3 = () => (typeof THREE !== 'undefined' && THREE) || window.THREE || null;
  const MS = 0.34;
  const MAP_ID = () => { try { return (typeof IT !== 'undefined' && IT.MAP) || 410; } catch (_) { return 410; } };

  function sheet() {
    try {
      const P = window.__pickMap1293;
      if (P && typeof P !== 'undefined') {
        const C = window.__c112; if (!C) return null;
        const p = C.inset && C.inset.parent;
        if (p && p.isMesh && p.geometry && p.geometry.parameters && Math.abs(p.geometry.parameters.width - MS) < 0.001) return p;
        const s = C._sheet1274;
        if (s && s.isMesh && s.geometry && s.geometry.parameters && Math.abs(s.geometry.parameters.width - MS) < 0.001) return s;
      }
    } catch (_) {}
    try {
      const C = window.__c112; if (!C) return null;
      const p = C.inset && C.inset.parent;
      if (p && p.isMesh) return p;
      if (C._sheet1274 && C._sheet1274.isMesh) return C._sheet1274;
    } catch (_) {}
    return null;
  }

  function findMark(plane) {
    try {
      if (!plane) return null;
      for (const c of plane.children || []) {
        if (c === (window.__c112 && window.__c112.inset)) continue;
        if (c.isGroup && c.children && c.children.length >= 2) return c;
      }
    } catch (_) {}
    return null;
  }

  function paint() {
    try {
      const C = window.__c112;
      if (!C || !C.TX || !U.img || !U.ready) return;
      const TX = C.TX, w = U.tw, h = U.th;
      if (!w || !h) return;
      /* t1357: with GLX-MAP1357 on, the sheet wears its own sharp texture, so TX (third-person card, tests) is
         repainted only when the art changes or once a second instead of every frame (and never re-uploaded here). */
      const M7 = window.__map1357, own = !!(M7 && M7.on && !window.__noMap1357 && M7.bind);
      if (own) { const pl = sheet(); const nowT = performance.now();
        if (pl && M7.bind(pl) && TX.width === w && TX.height === h && U._paintGen === U._texGen && nowT - (U._paintT || 0) < 1000) return;
        U._paintGen = U._texGen; U._paintT = nowT;
        if (pl && M7.owns && M7.owns(pl)) { if (TX.width !== w || TX.height !== h) { TX.width = w; TX.height = h; } const tg0 = TX.getContext('2d'); tg0.setTransform(1, 0, 0, 1, 0, 0); tg0.clearRect(0, 0, w, h); tg0.drawImage(U.img, 0, 0, w, h); U.painted = 1; return; } }
      if (TX.width !== w || TX.height !== h) { TX.width = w; TX.height = h; U._texGen = (U._texGen || 0) + 1; }
      const tg = TX.getContext('2d');
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.imageSmoothingEnabled = true;
      try { tg.imageSmoothingQuality = 'high'; } catch (_) {}
      tg.clearRect(0, 0, w, h);
      tg.drawImage(U.img, 0, 0, w, h);
      U.painted = 1;
      const THREE = T3();
      const plane = sheet();
      const mat = plane && plane.material;
      const map = mat && mat.map;
      if (THREE && mat) {
        if (!map || map.image !== TX || (U._boundGen || 0) !== U._texGen) {
          const tex = new THREE.CanvasTexture(TX);
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.flipY = true;
          try { if (typeof renderer !== 'undefined' && renderer && renderer.outputEncoding === THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding; } catch (_) {}
          tex.needsUpdate = true;
          mat.map = tex;
          if (mat.color) mat.color.setHex(0xffffff);
          mat.needsUpdate = true;
          U._boundGen = U._texGen;
        } else {
          map.needsUpdate = true;
        }
      }
    } catch (e) { ERR('paint', e); }
  }

  function worldToCanvas(x, z) {
    /* v1.2.376: held map uses the Firmament disc coordinates, same as the full disc map. */
    try {
      const DM = window.__discMap364;
      if (DM && DM.on && DM.center && DM.radii && !(typeof DIM !== 'undefined' && DIM && DIM.cur)) {
        const c = DM.center(), rr = DM.radii(), R = (rr.edge || 3080) / 3080 * 3110;
        const u = (x - c[0] + R) / (2 * R), v = (z - c[1] + R) / (2 * R);
        const tw = U.tw || 1024, th = U.th || 1024;
        return [u * tw, v * th];
      }
    } catch (e) { ERR('discuv', e); }
    let lat, lon;
    try {
      const c = window.__c339;
      if (c && typeof c.fll === 'function') {
        const ll = c.fll(x, z);
        if (ll && !(ll[0] === 0 && ll[1] === -150)) { lat = ll[0]; lon = ll[1]; }
      }
    } catch (_) {}
    if (lat == null) {
      try {
        const c = window.__c339 || {};
        const K = c.K || 300, LAT0 = c.LAT0 || 57.45, LON0 = c.LON0 || -3.75;
        const WW = (typeof W !== 'undefined' ? W : 864), DD = (typeof D !== 'undefined' ? D : 864);
        lat = LAT0 - (z - (DD >> 1)) / K;
        lon = LON0 + (x - (WW >> 1)) / (K * Math.cos(lat * Math.PI / 180));
      } catch (e) { ERR('ll', e); return null; }
    }
    const u = (lon - U.lonW) / (U.lonE - U.lonW);
    const v = (U.latN - lat) / (U.latN - U.latS);
    if (u < -0.04 || u > 1.04 || v < -0.04 || v > 1.04) return null;
    /* t1352: the painted chart is not a true projection; a coastline-fitted thin-plate spline (GLX-MAPWARP in GB6)
       puts the arrow where it really is on the art. The linear box below stays as the fallback. */
    try { const MW = window.__mapWarp; if (MW && MW.on && MW.px) { const q = MW.px(lat, lon), sx = (U.tw || U.artW) / MW.W, sy = (U.th || U.artH) / MW.H;
        const fx0 = U.fx0 * (U.tw || U.artW) / U.artW, fy0 = U.fy0 * (U.th || U.artH) / U.artH, fx1 = U.fx1 * (U.tw || U.artW) / U.artW, fy1 = U.fy1 * (U.th || U.artH) / U.artH;
        if (q && isFinite(q[0]) && isFinite(q[1])) return [Math.max(fx0, Math.min(fx1, q[0] * sx)), Math.max(fy0, Math.min(fy1, q[1] * sy))]; } } catch (e) { ERR('warp', e); }
    const uc = Math.max(0, Math.min(1, u)), vc = Math.max(0, Math.min(1, v));
    const sx = (U.tw || U.artW) / U.artW, sy = (U.th || U.artH) / U.artH;
    const x0 = U.fx0 * sx, y0 = U.fy0 * sy, x1 = U.fx1 * sx, y1 = U.fy1 * sy;
    return [x0 + uc * (x1 - x0), y0 + vc * (y1 - y0)];
  }

  function placeMark() {
    try {
      const plane = sheet(); if (!plane) return;
      const mark = findMark(plane); if (!mark) return;
      const C = window.__c112; if (!C || !C.TX) return;
      const tw = C.TX.width || U.tw, th = C.TX.height || U.th;
      if (!tw || !th) return;
      const geom = plane.geometry && plane.geometry.parameters;
      const pw = (geom && geom.width) || MS;
      const ph = (geom && geom.height) || MS;
      if (typeof DIM !== 'undefined' && DIM.cur) { mark.visible = false; return; }
      if (typeof P === 'undefined' || !P) return;
      const q = worldToCanvas(P.x, P.z);
      if (!q) { mark.visible = false; U.markPx = null; return; }
      mark.visible = true;
      mark.position.set((q[0] / tw - 0.5) * pw, (0.5 - q[1] / th) * ph, 0.001);
      try { mark.rotation.z = P.yaw; } catch (_) {}
      U.markPx = [+q[0].toFixed(1), +q[1].toFixed(1)];
    } catch (e) { ERR('mark', e); }
  }

  function fitPlane() {
    try {
      const plane = sheet(); if (!plane || !U.tw || !U.th) return;
      const THREE = T3(); if (!THREE) return;
      const wantH = MS * (U.th / U.tw);
      const p = plane.geometry && plane.geometry.parameters;
      if (!p || Math.abs((p.height || 0) - wantH) > 0.002 || Math.abs((p.width || 0) - MS) > 0.002) {
        const old = plane.geometry;
        plane.geometry = new THREE.PlaneGeometry(MS, wantH);
        if (old && !U._oldGeom) U._oldGeom = old;
        U.planeH = wantH;
      }
    } catch (e) { ERR('geom', e); }
  }

  function fitSeat() {
    try {
      if (window.__map1357 && window.__map1357.on && !window.__noMap1357) return;   /* t1357: MAP1357 sizes the sheet */
      const plane = sheet(); if (!plane || !U.tw || !U.th) return;
      const asp = U.th / U.tw;
      const last = window.__pickMap1293 && window.__pickMap1293.lastSeat;
      if (!last) return;
      const s = plane.scale && plane.scale.x || 1;
      const halfX = 0.17 * s;
      const halfY = 0.17 * s * asp;
      const limitY = Math.max(halfX, (last.halfY || 0) * 0.90);
      const limitX = Math.max(halfX, (last.halfX || 0) * 0.90);
      let s2 = s;
      if (halfY > limitY && limitY > 0.05) s2 = Math.min(s2, s * (limitY / halfY));
      if (halfX > limitX && limitX > 0.05) s2 = Math.min(s2, s * (limitX / halfX));
      if (s2 > 0.2 && Math.abs(s2 - s) > 0.002) plane.scale.set(s2, s2, s2);
    } catch (e) { ERR('seat', e); }
  }

  function afterFrame() {
    if (!U.on) return;
    try { if (window.__c112 && window.__c112.inset) window.__c112.inset.visible = false; } catch (_) {}
    if (U.ready) {
      fitPlane();
      paint();
      placeMark();
      fitSeat();
    }
  }

  function restyleCard(g) {
    try {
      if (!g || !U.ready || !U.tw) return;
      const THREE = T3(); if (!THREE) return;
      const C = window.__c112;
      const asp = U.th / U.tw;
      const w = 0.24, h = 0.24 * asp;
      g.traverse(function (o) {
        if (!o.isMesh || !o.geometry) return;
        const typ = o.geometry.type;
        const p = o.geometry.parameters || {};
        if (typ === 'TorusGeometry' || typ === 'CircleGeometry') { o.visible = false; return; }
        if (p.width === 0.12 && p.depth === 0.12 && p.height === 0.008) { o.visible = false; return; }
        if (p.width === 0.34 && p.depth === 0.28) {
          if (!o.geometry.__map1317) {
            if (!U._hidGeo) U._hidGeo = [];
            U._hidGeo.push(o.geometry);
            o.geometry = new THREE.BoxGeometry(w + 0.02, 0.01, h + 0.02);
            o.geometry.__map1317 = 1;
          }
        }
        if (p.width === 0.32 && p.height === 0.26) {
          if (!o.geometry.__map1317) {
            if (!U._hidGeo) U._hidGeo = [];
            U._hidGeo.push(o.geometry);
            o.geometry = new THREE.PlaneGeometry(w, h);
            o.geometry.__map1317 = 1;
          }
          if (o.material && C && C.TX) {
            const tex = new THREE.CanvasTexture(C.TX);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = false;
            tex.flipY = true;
            tex.needsUpdate = true;
            o.material.map = tex;
            if (o.material.color) o.material.color.setHex(0xffffff);
            o.material.needsUpdate = true;
          }
        }
      });
    } catch (e) { ERR('tp', e); }
  }

  function hookCompose() {
    try {
      const C = window.__c112; if (!C || !C.frame || C.frame.__map1317) return;
      const prev = C.frame;
      C.frame = function () {
        const r = prev.apply(this, arguments);
        try { afterFrame(); } catch (e) { ERR('af', e); }
        return r;
      };
      C.frame.__map1317 = 1;
      U.hook++;
    } catch (e) { ERR('cf', e); }
  }

  function hookHeld() {
    try {
      const h = window.__held1240;
      if (h && typeof h.buildMapCard === 'function' && !h.buildMapCard.__map1317) {
        const prev = h.buildMapCard;
        h.buildMapCard = function (tex) {
          const g = prev.apply(this, arguments);
          try { restyleCard(g); } catch (e) { ERR('card', e); }
          return g;
        };
        h.buildMapCard.__map1317 = 1;
        U.hook++;
      }
    } catch (e) { ERR('held', e); }
  }

  function hookRender() {
    try {
      if (typeof renderer === 'undefined' || !renderer || !renderer.render || renderer.__map1317) return;
      const rd = renderer.render.bind(renderer);
      renderer.render = function (sc, cam) {
        try { hookCompose(); hookHeld(); afterFrame(); } catch (e) { ERR('pre', e); }
        return rd.apply(this, arguments);
      };
      renderer.__map1317 = 1;
      U.hook++;
    } catch (e) { ERR('rd', e); }
  }

  function install() {
    hookCompose();
    hookHeld();
    hookRender();
    try { afterFrame(); } catch (e) { ERR('boot', e); }
  }
  U.install = install;
  U.paint = paint;
  U.worldToCanvas = worldToCanvas;
  U.sheet = sheet;

  try {
    const img = new Image();
    img.onload = function () {
      try {
        U.img = img;
        U.tw = img.naturalWidth || img.width;
        U.th = img.naturalHeight || img.height;
        U.ready = 1;
        U._texGen = 1;
        install();
        paint();
      } catch (e) { ERR('on', e); }
    };
    img.onerror = function () { ERR('img', 'failed to load ' + U.src); };
    img.src = U.src;
  } catch (e) { ERR('new', e); }

  try { install(); } catch (e) { ERR('init', e); }
  [200, 800, 2000, 5000, 12000].forEach(function (t) { try { setTimeout(install, t); } catch (_) {} });
  try { setInterval(function () { try { install(); if (U.ready) { paint(); placeMark(); } } catch (e) { ERR('int', e); } }, 1000); } catch (_) {}
})();

