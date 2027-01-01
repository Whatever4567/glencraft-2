
/* GLX-V1300: EVERY VOLCANO ERUPTS, FROM THE GROUND. The one eruptable volcano used an old saved spot (an earlier Highlands stamp) that no
   longer has a cone under it, so its fountain, ash and lava bombs hung in mid-air over the land. Now every lava crater on the UK map
   (all 38 C342 craters) is its own eruptable volcano, anchored to its real crater floor and rim read from the terrain, plus a bigger
   volcano, Ben Glencraft, back near spawn (south of the village, well clear of it). The old stamp is kept in the save as c229legacy.
   New eruption, a natural disaster instead of an explosion: low rumble and a subtle distance-scaled shake, the crater lava sinks,
   pauses, surges back up and gushes out of the top as a thick lava jet under a black mushroom ash cloud, then pours over the rim and
   floods far down the slopes in lava fronts for minutes, then cools to magma crust, basalt and obsidian. No flash, no blast, no bombs.
   Sound is WebAudio only: brown-noise rumble, a gushing roar, gurgling lava and soft low booms, all fading with distance.
   Budgeted: block work is capped per frame and time-sliced; one draw call each for the jet, spray and ash. Never touches your builds,
   never enters the spawn pad / village disc, never pours into water (it quenches to obsidian). The Element 115 blue eruption still
   works through the same machine. Research notes: qa t1282 research.md. */

/* GLX-V1302: wide in-game caverns that read like the r2–r5 refs, repaired
   401–412 textures, and a jagged northern snowy ridge. Official block IDs
   401–412 stay put. Volcano eruption code, Ben Glencraft and the old crater
   pool are not touched. New/reset Highlands (__g89) only. Saved edits,
   official UK geography and edge-isle keeps stay as they are. */
(function v1302() {
  const U = window.__v1302 = {err: null, arches: 0, peaks: 0, tex: 0, rooms: {}};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };

  /* ---------- 401–412 texture repair (same IDs, new maps) ---------- */
  function seedRnd(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function paintCanvas(paint) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    paint(g, c);
    return c;
  }
  function applyTex(id, key, canvas, opt) {
    opt = opt || {};
    try {
      TEX[key] = canvas.toDataURL('image/png');
      NAMES[id] = NAMES[id] || key;
      FACES[id] = key;
      if (typeof ICON_KEY !== 'undefined') ICON_KEY[id] = key;
      /* Always mint a new canvas map so a stale white/blank texCache entry
         cannot linger, and these IDs never stay in the plant/alpha path
         (buildChunk draws them as solid cubes). */
      /* PLANT and LEAFY are Uint8Array(1024): delete is a no-op and left
         402/412 marked as plants. buildChunk then draws them as cross
         InstancedMeshes with a deleted PLANT_MATS entry, which shows as a
         white/untextured placeholder even though the block is still minable. */
      try { if (typeof PLANT !== 'undefined') PLANT[id] = 0; } catch (_) {}
      try { if (typeof LEAFY !== 'undefined') LEAFY[id] = 0; } catch (_) {}
      try { if (typeof chunkST !== 'undefined' && chunkST) chunkST[id] = 0; } catch (_) {}
      try { if (typeof PLANT_H !== 'undefined') delete PLANT_H[id]; } catch (_) {}
      try { if (typeof PLANT_W !== 'undefined') delete PLANT_W[id]; } catch (_) {}
      const T3 = window.THREE || THREE;
      let t = new T3.CanvasTexture(canvas);
      t.wrapS = t.wrapT = T3.RepeatWrapping;
      t.magFilter = T3.NearestFilter;
      t.minFilter = T3.NearestFilter;
      t.needsUpdate = true;
      try { if (typeof TEXANISO !== 'undefined') t.anisotropy = TEXANISO; } catch (_) {}
      try { if (typeof texCache !== 'undefined') texCache[key] = t; } catch (_) {}
      if (typeof matCache !== 'undefined') delete matCache[key];
      let m = null;
      try { m = (typeof mat === 'function') ? mat(key) : null; } catch (_) {}
      if (m) {
        m.map = t;
        m.transparent = false;
        m.alphaTest = 0;
        m.side = T3.FrontSide;
        m.depthWrite = true;
        if (opt.emit && m.emissive) {
          m.emissive.setHex(opt.emit);
          m.emissiveMap = t;
          m.emissiveIntensity = opt.emi != null ? opt.emi : 0.7;
        }
        m.needsUpdate = true;
      }
      if (typeof BLOCK_MATS !== 'undefined') {
        BLOCK_MATS[id] = m || BLOCK_MATS[id];
        BLOCK_MATS[String(id)] = BLOCK_MATS[id];
      }
      try { if (typeof PLANT_MATS !== 'undefined') delete PLANT_MATS[id]; } catch (_) {}
      U.tex++;
    } catch (e) { ERR('tex ' + key, e); }
  }

  try {
    /* 401 moss block — mottled green, no huge blotches */
    applyTex(401, 'mossblk', paintCanvas((g) => {
      const rnd = seedRnd(401001);
      g.fillStyle = '#2a5a24'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) {
        const v = 50 + (rnd() * 90) | 0;
        g.fillStyle = 'rgb(' + ((v * 0.42) | 0) + ',' + v + ',' + ((v * 0.32) | 0) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 2 + (rnd() * 6) | 0, 2 + (rnd() * 5) | 0);
      }
      g.fillStyle = 'rgba(170,220,80,0.22)';
      for (let i = 0; i < 60; i++) g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 5, 4);
    }), {hard: 0.5});

    /* 402 hanging moss — opaque leafy texture. Do not use plant/alpha:
       buildChunk draws these as solid cubes, and a blank plant map was white. */
    applyTex(402, 'hmoss', paintCanvas((g) => {
      const rnd = seedRnd(402002);
      g.fillStyle = '#1a3a18'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 22; i++) {
        const x = 6 + i * 11;
        const w = 3 + (i % 3);
        g.fillStyle = i % 2 ? '#3c8a30' : '#1c5a22';
        g.fillRect(x, 0, w, 256);
        g.fillStyle = '#6cbc4a';
        g.fillRect(x, 16 + ((i * 9) % 70), 1, 80);
      }
      for (let i = 0; i < 200; i++) {
        const v = 40 + (rnd() * 70) | 0;
        g.fillStyle = 'rgb(' + ((v * 0.4) | 0) + ',' + v + ',' + ((v * 0.3) | 0) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 3, 5);
      }
    }));

    /* 403 cyan crystal vein — faceted crystals in dark stone, no scribble lines */
    applyTex(403, 'cynvein', paintCanvas((g) => {
      const rnd = seedRnd(403003);
      g.fillStyle = '#161820'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 500; i++) {
        const v = 18 + (rnd() * 22) | 0;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 8) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 3, 3);
      }
      const cols = ['#1ec8e8', '#3ef0ff', '#1498c0', '#a8f8ff'];
      for (let i = 0; i < 28; i++) {
        const x = 16 + rnd() * 224, y = 16 + rnd() * 224, s = 7 + rnd() * 18;
        g.fillStyle = cols[i % cols.length];
        g.beginPath();
        g.moveTo(x, y - s);
        g.lineTo(x + s * 0.45, y - s * 0.1);
        g.lineTo(x + s * 0.3, y + s * 0.7);
        g.lineTo(x, y + s * 0.15);
        g.lineTo(x - s * 0.35, y + s * 0.55);
        g.lineTo(x - s * 0.5, y - s * 0.15);
        g.closePath(); g.fill();
      }
    }), {emit: 0x2ad4ff, emi: 0.75});

    /* 404 glow dripstone — downward cyan points on dark stone */
    applyTex(404, 'gdrip', paintCanvas((g) => {
      const rnd = seedRnd(404004);
      g.fillStyle = '#121820'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 14; i++) {
        const x = 8 + i * 18 + (rnd() * 4 - 2);
        const w = 5 + (i % 3);
        g.fillStyle = i % 2 ? '#3ee8ff' : '#1aa8c8';
        g.beginPath();
        g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 0.5, 200 + (i * 11) % 50);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(200,255,255,0.45)';
        g.fillRect(x + w * 0.3, 0, 2, 80);
      }
    }), {emit: 0x3ee8ff, emi: 0.85});

    /* 405 dark stone — fine almost-black grain */
    applyTex(405, 'darkstone', paintCanvas((g) => {
      const rnd = seedRnd(405005);
      g.fillStyle = '#14161c'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const v = 20 + (rnd() * 28) | 0;
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 3 + (rnd() * 6) | 0, 2 + (rnd() * 5) | 0);
      }
    }));

    /* 406 basalt — columnar, but irregular edges so it is not a barcode */
    applyTex(406, 'basaltblk', paintCanvas((g) => {
      const rnd = seedRnd(406006);
      g.fillStyle = '#1a1a20'; g.fillRect(0, 0, 256, 256);
      let x = 0;
      while (x < 256) {
        const w = 18 + (rnd() * 16) | 0;
        const shade = 32 + (rnd() * 22) | 0;
        g.fillStyle = 'rgb(' + shade + ',' + shade + ',' + (shade + 8) + ')';
        g.fillRect(x, 0, w, 256);
        /* mottled grain so columns do not read as a barcode */
        for (let i = 0; i < 40; i++) {
          const v = shade + ((rnd() * 18) | 0) - 8;
          g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')';
          g.fillRect(x + (rnd() * w) | 0, (rnd() * 256) | 0, 3 + (rnd() * 5) | 0, 4 + (rnd() * 8) | 0);
        }
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(x + w - 1, 0, 1, 256);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        for (let y = 24 + ((x * 5) % 30); y < 256; y += 44 + (x % 12)) g.fillRect(x, y, w, 2);
        x += w;
      }
    }));

    /* 407 magma vein — dark rock with a few glowing cracks, not scribbles */
    applyTex(407, 'magvein', paintCanvas((g) => {
      const rnd = seedRnd(407007);
      g.fillStyle = '#16110f'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 400; i++) {
        const v = 16 + (rnd() * 18) | 0;
        g.fillStyle = 'rgb(' + (v + 8) + ',' + v + ',' + (v - 2) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 4, 3);
      }
      /* a few wide molten seams, not random line scribbles */
      for (let i = 0; i < 6; i++) {
        const x0 = 20 + rnd() * 200, y0 = 16 + rnd() * 200;
        const w = 10 + rnd() * 16, h = 40 + rnd() * 90;
        const ang = (rnd() - 0.5) * 0.8;
        g.save();
        g.translate(x0, y0); g.rotate(ang);
        const rg = g.createLinearGradient(0, 0, 0, h);
        rg.addColorStop(0, '#ffd080'); rg.addColorStop(0.35, '#ff6a18'); rg.addColorStop(1, '#5a1000');
        g.fillStyle = rg;
        g.beginPath();
        g.moveTo(-w * 0.2, 0);
        g.lineTo(w * 0.2, 0);
        g.lineTo(w * 0.55, h);
        g.lineTo(-w * 0.45, h * 0.85);
        g.closePath(); g.fill();
        g.restore();
      }
    }), {emit: 0xff4010, emi: 0.7});

    /* 408 purple crystal — faceted, not random diamonds only */
    applyTex(408, 'pcry', paintCanvas((g) => {
      const rnd = seedRnd(408008);
      g.fillStyle = '#1a0c24'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 200; i++) {
        const v = 16 + (rnd() * 16) | 0;
        g.fillStyle = 'rgb(' + (v + 8) + ',' + v + ',' + (v + 16) + ')';
        g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, 3, 3);
      }
      const cols = ['#c44cff', '#7a1aff', '#e8a0ff', '#5a10a0'];
      for (let i = 0; i < 24; i++) {
        const x = 16 + rnd() * 224, y = 16 + rnd() * 224, s = 8 + rnd() * 22;
        g.fillStyle = cols[i % cols.length];
        g.beginPath();
        g.moveTo(x, y - s);
        g.lineTo(x + s * 0.5, y);
        g.lineTo(x, y + s * 0.7);
        g.lineTo(x - s * 0.5, y);
        g.closePath(); g.fill();
      }
    }), {emit: 0xaa30ff, emi: 0.7});

    /* 409 purple spire texture — tall facets */
    applyTex(409, 'pspir', paintCanvas((g) => {
      const rnd = seedRnd(409009);
      g.fillStyle = '#120814'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 12; i++) {
        const x = 12 + i * 20;
        const tip = 16 + ((i * 19 + (rnd() * 20) | 0) % 80);
        g.fillStyle = i % 2 ? '#d060ff' : '#8a20d0';
        g.beginPath();
        g.moveTo(x, 256); g.lineTo(x + 7, tip); g.lineTo(x + 14, 256);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,220,255,0.4)';
        g.fillRect(x + 5, tip, 2, 256 - tip);
      }
    }), {emit: 0xcc44ff, emi: 0.8});

    /* 410 core glow — molten centre, softer rings */
    applyTex(410, 'coreglow', paintCanvas((g) => {
      const rg = g.createRadialGradient(128, 128, 8, 128, 128, 150);
      rg.addColorStop(0, '#fff2a0');
      rg.addColorStop(0.3, '#ff8a14');
      rg.addColorStop(0.65, '#c42800');
      rg.addColorStop(1, '#3a0800');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    }), {emit: 0xff8a14, emi: 1.0});

    /* 411 mineshaft planks — wood boards with grain */
    applyTex(411, 'mplank', paintCanvas((g) => {
      const rnd = seedRnd(411011);
      for (let y = 0; y < 256; y += 32) {
        const warm = 70 + ((y * 3) % 18);
        g.fillStyle = 'rgb(' + (warm + 20) + ',' + (warm - 8) + ',' + (warm - 28) + ')';
        g.fillRect(0, y, 256, 28);
        g.fillStyle = 'rgba(40,20,8,0.45)';
        for (let i = 0; i < 18; i++) g.fillRect((rnd() * 256) | 0, y + 2, 1, 24);
        g.fillStyle = '#2a1a0c';
        g.fillRect(0, y + 28, 256, 4);
      }
    }));

    /* 412 rope — opaque hemp on a dark board, safe as a solid cube */
    applyTex(412, 'ropeblk', paintCanvas((g) => {
      g.fillStyle = '#2a1c10'; g.fillRect(0, 0, 256, 256);
      g.lineCap = 'round';
      for (let col = 0; col < 8; col++) {
        const x0 = 16 + col * 32;
        g.strokeStyle = col % 2 ? '#c4a05a' : '#8a6a38';
        g.lineWidth = 7;
        g.beginPath();
        for (let y = 0; y <= 256; y += 8) {
          const x = x0 + Math.sin(y / 12 + col) * 5;
          if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
    }));

    U.texOk = 1;
  } catch (e) { ERR('texall', e); }

  /* ---------- world helpers (generate-time) ---------- */
  const on = () => !!(window.__g89 && __g89());
  const placed = i => !!(typeof placedSet !== 'undefined' && placedSet && placedSet.has(i));
  const inW = (x, y, z) => x > 2 && z > 2 && y >= 2 && x < W - 3 && z < D - 3 && y < H - 2;
  const KEEP0 = () => new Set([T.PLANKS, T.ROTPLANKS, T.MPLANK, T.LOG, T.PINELOG, T.BIRCHLOG, T.ALDERLOG, T.ROWANLOG, T.YEWLOG, T.ROTLOG, T.DOOR, T.DOORTOP, T.GLASS, T.CHEST, T.BED, T.TABLE, T.FURNACE, T.BOOKSHELF, T.ENCHTABLE, T.WOOL, T.WOOLBLUE, T.WOOLGREEN, T.WOOLRED, T.WOOLPURPLE, T.FENCE, T.RAILING, T.LAMP, T.QLANTERN, T.TORCH, T.BARRIER, T.BEDROCK, T.HBEDROCK, T.BRICK, T.STONEBRICK, T.SLATE, T.RTILE, T.PAVE, T.ASPHALT, T.PORTAL, T.EGYPTPORTAL].filter(v => v != null));
  let KEEP = null;
  const keep = b => !!(b && (KEEP || (KEEP = KEEP0())).has(b));
  const protKey = (x, z) => (x | 0) * 65536 + (z | 0);
  const isProt = (x, z) => !!(window.__v1299 && __v1299.protect && __v1299.protect.has(protKey(x, z)));
  const spawnXZ = () => {
    try { if (window.__v1299 && __v1299.spawn0) return __v1299.spawn0; } catch (_) {}
    return [W >> 1, D >> 1];
  };
  const inVillage = (x, z) => {
    const [sx, sz] = spawnXZ();
    return Math.hypot(x - sx, z - sz) < 56;
  };
  const plant = b => !!(b && ((typeof PLANT !== 'undefined' && PLANT[b]) || (typeof LEAFY !== 'undefined' && LEAFY[b])));
  const dirty = new Set();
  const mark = (x, z) => dirty.add(((x | 0) * 65536 + (z | 0)));
  const put = (x, y, z, b) => {
    x = x | 0; y = y | 0; z = z | 0;
    if (!inW(x, y, z)) return false;
    const i = idx(x, y, z);
    if (placed(i) || keep(world[i])) return false;
    world[i] = b;
    mark(x, z);
    return true;
  };
  const recan = () => {
    if (typeof g9cols === 'undefined' || !g9cols) return;
    for (const k of dirty) {
      const x = (k / 65536) | 0, z = k & 65535;
      let t = 0;
      for (let y = H - 2; y > 0; y--) { if (world[idx(x, y, z)]) { t = y; break; } }
      /* g9cols is packed [height, kind] per column; height is the first air y (top solid + 1). */
      try { g9cols[(x * D + z) * 2] = t ? (t + 1) : 0; } catch (_) {}
    }
    dirty.clear();
  };
  const topOf = (x, z) => {
    x = x | 0; z = z | 0;
    if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1) return 0;
    for (let y = H - 2; y > 0; y--) {
      const b = world[idx(x, y, z)];
      if (b && !plant(b)) return y;
    }
    return 0;
  };
  const h3 = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const ids = () => ({
    ST: T.STONE,
    DI: T.DIRT,
    GR: T.GRASS,
    CL: T.CLAY || T.STONE,
    MO: T.MOSSBLK || T.MOSS || T.GRASS,
    HM: T.HMOSS || T.LEAVES || T.MOSS || T.GRASS,
    LV: T.LEAVES || T.MOSS || T.GRASS,
    CC: T.CYNVEIN || T.CRYCYAN || T.GLASS || 63,
    GD: T.GDRIP || T.CYNVEIN || T.GLASS || 63,
    DS: T.DARKSTONE || T.DEEPSLATE || T.STONE,
    BA: T.BASALT || T.BASALTCOL || T.BLACKSTONE || T.STONE,
    MV: T.MAGVEIN || T.MAGMA || T.LAVA,
    MP: T.MPLANK || T.PLANKS,
    RP: T.ROPE || T.PLANKS,
    LG: T.LOG || T.PLANKS,
    WA: T.WATER,
    LA: T.LAVA,
    TO: T.TORCH || T.QLANTERN || T.LAMP,
    CG: T.COREGLOW || T.MAGVEIN || T.LAVA,
    SN: T.PACKSNOW || T.SNOW || T.STONE
  });

  /* ---------- Deep caverns players actually walk into (wrap v1217.gen) ---------- */
  function anchors() {
    const [sx, sz] = spawnXZ();
    const gx = sx + 72, gz = sz + 48;
    return {
      r3: {id: 'r3', x: gx, y: -30, z: gz, rx: 22, ry: 22, rz: 20, kind: 'lush'},
      r4: {id: 'r4', x: gx + 10, y: -90, z: gz + 4, rx: 26, ry: 24, rz: 24, kind: 'crystal'},
      r5: {id: 'r5', x: gx - 8, y: -148, z: gz + 8, rx: 30, ry: 26, rz: 28, kind: 'mines'}
    };
  }
  let SITES = null, SITE_GRID = null;
  function allSites() {
    if (SITES) return SITES;
    const list = [];
    const A = anchors();
    list.push(A.r3, A.r4, A.r5);
    if (typeof W === 'number' && W >= 600 && typeof D === 'number') {
      const [sx, sz] = spawnXZ();
      const kinds = [
        {kind: 'lush', y: -32, rx: 18, ry: 18, rz: 16},
        {kind: 'crystal', y: -90, rx: 22, ry: 20, rz: 20},
        {kind: 'mines', y: -148, rx: 26, ry: 22, rz: 24}
      ];
      const step = 160;
      for (let x = 90; x < W - 90; x += step) {
        for (let z = 90; z < D - 90; z += step) {
          const xx = x + Math.floor(h3(x, 1, z) * 50) - 25;
          const zz = z + Math.floor(h3(x, 2, z) * 50) - 25;
          if (inVillage(xx, zz) || isProt(xx, zz) || skipDeep(xx, zz)) continue;
          if (Math.hypot(xx - sx, zz - sz) < 80) continue;
          if (Math.hypot(xx - 480, zz - 611) < 96) continue;
          if (Math.hypot(xx - A.r3.x, zz - A.r3.z) < 64) continue;
          const K = kinds[Math.floor(h3(xx, 7, zz) * 3) % 3];
          list.push({id: 'g' + xx + '_' + zz, x: xx, y: K.y, z: zz, rx: K.rx, ry: K.ry, rz: K.rz, kind: K.kind});
        }
      }
    }
    SITES = list;
    U.nSites = list.length;
    return list;
  }
  function siteGrid() {
    if (SITE_GRID) return SITE_GRID;
    const G = 32, map = new Map();
    for (const R of allSites()) {
      const x0 = Math.floor((R.x - R.rx - 8) / G), x1 = Math.floor((R.x + R.rx + 8) / G);
      const z0 = Math.floor((R.z - R.rz - 8) / G), z1 = Math.floor((R.z + R.rz + 8) / G);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = cx + ',' + cz;
        const a = map.get(k); if (a) a.push(R); else map.set(k, [R]);
      }
    }
    SITE_GRID = map;
    return map;
  }
  const skipDeep = (x, z) => {
    try {
      if (window.__v1217 && __v1217.stairAt && typeof W !== 'undefined') {
        const G = 192;
        const cx = Math.floor(x / G), cz = Math.floor(z / G);
        for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
          const c = __v1217.stairAt(cx + i, cz + k);
          if (c && Math.hypot(x - c[0], z - c[1]) < 14) return true;
        }
      }
    } catch (_) {}
    try {
      const a = window.__agw;
      if (a && a.ok && Array.isArray(a.box)) {
        const b = a.box;
        if (x > b[0] - 28 && x < b[3] + 28 && z > b[2] - 28 && z < b[5] + 28) return true;
      }
    } catch (_) {}
    return false;
  };

  let BIDS = null;
  const CH_CACHE = new Map();
  function chamberAt(x, y, z) {
    if (y >= 0 || y <= -230) return null;
    if (typeof W === 'undefined' || W < 600) return null;
    const k = ((x | 0) * 73856093) ^ ((y | 0) * 19349663) ^ ((z | 0) * 83492791);
    if (CH_CACHE.has(k)) return CH_CACHE.get(k);
    const out = chamberAtRaw(x, y, z);
    if (CH_CACHE.size >= 180000) CH_CACHE.clear();
    CH_CACHE.set(k, out);
    return out;
  }
  function chamberAtRaw(x, y, z) {
    if (y >= 0 || y <= -230) return null;
    if (typeof W === 'undefined' || W < 600) return null;
    const G = 32;
    const bucket = siteGrid().get(Math.floor(x / G) + ',' + Math.floor(z / G));
    if (!bucket) return null;
    const B = BIDS || (BIDS = ids());
    for (const R of bucket) {
      if (skipDeep(R.x, R.z)) continue;
      const dx = x + 0.5 - R.x, dy = y + 0.5 - R.y, dz = z + 0.5 - R.z;
      /* short entrance tunnels so natural deep caves open into the halls */
      const mid = R.y;
      if (Math.abs(y - mid) <= 2) {
        const alongX = Math.abs(dz) <= 2.2 && Math.abs(dx) >= R.rx - 1 && Math.abs(dx) <= R.rx + 10;
        const alongZ = Math.abs(dx) <= 2.2 && Math.abs(dz) >= R.rz - 1 && Math.abs(dz) <= R.rz + 10;
        if (alongX || alongZ) return 0;
      }
      if (Math.abs(dx) > R.rx + 3 || Math.abs(dy) > R.ry + 3 || Math.abs(dz) > R.rz + 3) continue;
      const d2 = (dx * dx) / (R.rx * R.rx) + (dy * dy) / (R.ry * R.ry) + (dz * dz) / (R.rz * R.rz);
      if (d2 > 1.18) continue;
      if (d2 > 1.0) {
        if (R.kind === 'lush') return (y > R.y + R.ry - 4) ? B.ST : (h3(x, 3, z) < 0.3 ? B.MO : B.ST);
        if (R.kind === 'crystal') return h3(x, y, z) < 0.08 ? B.CC : B.DS;
        return h3(x, y, z) < 0.07 ? B.MV : B.BA;
      }
      if (R.kind === 'lush') return lushAt(x, y, z, R, B, dx, dy, dz, d2);
      if (R.kind === 'crystal') return cryAt(x, y, z, R, B, dx, dy, dz, d2);
      return mineAt(x, y, z, R, B, dx, dy, dz, d2);
    }
    return null;
  }

  function lushAt(x, y, z, R, B, dx, dy, dz, d2) {
    const floor = R.y - R.ry + 2;
    const ceil = R.y + R.ry - 1;
    /* stone bowl, not a dirt fill — moss carpets and cyan pools sit on it */
    if (y < floor) return B.ST;
    const pools = [[-6, -8, 7], [7, -3, 6], [0, 6, 6], [9, 8, 5]];
    for (const [px, pz, pr] of pools) {
      const d = Math.hypot(dx - px, dz - pz);
      if (d < pr + 1.6 && y <= floor + 2) {
        if (d < pr && y >= floor && y <= floor + 1) return B.WA;
        if (d >= pr && y <= floor + 1) return B.CC;
        if (d < pr + 0.8 && y === floor + 2 && h3(x, 9, z) < 0.5) return B.GD;
      }
    }
    if (y === floor) return h3(x, 11, z) < 0.45 ? B.MO : B.ST;
    /* sparse hanging-moss curtains (401 cubes only — never HMOSS/LEAVES).
       Leave a clear central volume so a mid-south camera sees pools and walls. */
    if (y < ceil && y > floor + 1) {
      const wallish = d2 > 0.42;
      const cell = ((x * 13 + z * 29) & 15);
      if (cell < (wallish ? 3 : 2) && (cell !== 1 || ((x + z) & 1) === 0)) {
        const len = (wallish ? 12 : 7) + ((x * 7 + z) & 7);
        if (ceil - y <= len) return B.MO;
      }
    }
    if (y >= ceil) return B.ST;
    if (y <= floor + 3 && h3(x >> 1, 11, z >> 1) < 0.05 && Math.hypot((x & 3) - 1.5, y - floor - 0.5, (z & 3) - 1.5) < 2) return B.MO;
    return 0;
  }

  function cryAt(x, y, z, R, B, dx, dy, dz, d2) {
    const floor = R.y - R.ry + 2;
    const ceil = R.y + R.ry - 1;
    if (y <= floor) return B.DS;
    if (y >= ceil) return h3(x, 4, z) < 0.15 ? B.CC : B.DS;
    /* long hanging cyan spikes from the ceiling, and shorter floor spikes */
    const gx = Math.round(x / 6) * 6, gz = Math.round(z / 6) * 6;
    if (Math.hypot(x - gx, z - gz) < 2.4 && h3(gx, 21, gz) < 0.82) {
      const hang = 14 + Math.floor(h3(gx, 22, gz) * 16);
      const rise = 6 + Math.floor(h3(gx, 23, gz) * 10);
      const rHang = 1.1 + h3(gx, 24, gz) * 0.8;
      const rRise = 0.9 + h3(gx, 25, gz) * 0.6;
      if (ceil - y <= hang) {
        const t = (ceil - y) / hang;
        if (Math.hypot(x - gx, z - gz) < rHang * (1 - t * 0.75)) return t < 0.2 ? B.CC : B.GD;
      }
      if (y - floor <= rise) {
        const t = (y - floor) / rise;
        if (Math.hypot(x - gx, z - gz) < rRise * (1 - t * 0.8)) return t < 0.25 ? B.CC : B.GD;
      }
    }
    return 0;
  }

  function mineAt(x, y, z, R, B, dx, dy, dz, d2) {
    const floor = R.y - R.ry + 2;
    const ceil = R.y + R.ry - 1;
    const mid = R.y;
    if (y >= ceil) return B.BA;
    /* lava rivers on the floor, winding along X and a branch along Z */
    const riverZ = Math.sin((x - R.x) * 0.18) * 5;
    const riverX = Math.cos((z - R.z) * 0.16) * 4;
    const inR1 = Math.abs(dz - riverZ) < 2.8 && Math.abs(dx) < R.rx - 3;
    const inR2 = Math.abs(dx - riverX) < 2.3 && Math.abs(dz) < R.rz - 4 && dx > 2;
    if (y <= floor + 1 && (inR1 || inR2)) {
      if (y === floor) return B.MV;
      if (y === floor + 1) return ((x + z) & 1) ? B.CG : B.MV;
    }
    if (y <= floor) return (h3(x, 6, z) < 0.12 ? B.MV : B.BA);
    /* plank walkway along X at mid height, slightly north of centre */
    const walkZ = 6;
    if (Math.abs(dz - walkZ) <= 1 && Math.abs(dx) < R.rx - 3 && y === mid) return B.MP;
    if (Math.abs(dz - walkZ) === 2 && Math.abs(dx) < R.rx - 3 && y === mid + 1) return B.RP;
    if (Math.abs(dz - walkZ) <= 1 && Math.abs(dx) < R.rx - 3 && y === mid - 1 && (x & 3) === 0) return B.LG;
    /* north–south plank/rope bridge at mid, crossing the lava */
    if (Math.abs(dx + 2) <= 1 && Math.abs(dz) < R.rz - 3 && y === mid + 2) return B.MP;
    if (Math.abs(dx + 2) === 2 && Math.abs(dz) < R.rz - 3 && y === mid + 3) return B.RP;
    /* vertical supports */
    if ((Math.abs(dx + 2) <= 1 && Math.abs(dz - walkZ) <= 1 || Math.abs(dx - 8) <= 0 && Math.abs(dz - walkZ) <= 0) && y > floor && y < mid && (x + z) % 5 === 0) return B.LG;
    /* lamps along the walkway */
    if (Math.abs(dz - walkZ) <= 1 && Math.abs(dx) < R.rx - 3 && y === mid + 1 && (x % 6) === 0) return B.TO;
    /* lava falls on the walls only (not a mid-air pillar forest) */
    if (d2 > 0.86 && d2 < 1.0 && h3(x, 17, z) < 0.07) {
      const fx = Math.round(x / 7) * 7, fz = Math.round(z / 7) * 7;
      if (Math.hypot(x - fx, z - fz) < 1.35 && y > floor && y < ceil) return (y & 1) ? B.CG : B.MV;
    }
    /* glowing banks so the lava rivers read in the dark */
    if (y === floor + 2 && (inR1 || inR2) && ((x + z) & 3) === 0) return B.CG;
    if (y === floor + 1 && (Math.abs(Math.abs(dz - riverZ) - 2.4) < 0.6 && Math.abs(dx) < R.rx - 3 ||
        Math.abs(Math.abs(dx - riverX) - 2.0) < 0.6 && Math.abs(dz) < R.rz - 4) && ((x + z) & 1)) return B.MV;
    /* a lower plank deck over the lava */
    if (Math.abs(dz + 4) <= 1 && Math.abs(dx) < R.rx - 5 && y === floor + 5) return B.MP;
    if (Math.abs(dz + 4) === 2 && Math.abs(dx) < R.rx - 5 && y === floor + 6 && (x & 1)) return B.RP;
    if (Math.abs(dz + 4) <= 1 && (x % 7) === 0 && y === floor + 6 && Math.abs(dx) < R.rx - 6) return B.TO;
    /* floor torches along the river banks */
    if (y === floor + 2 && (inR1 || inR2) && (x % 8) === 0 && (z & 1)) return B.TO;
    return 0;
  }

  function hookGen() {
    try {
      const v = window.__v1217;
      if (!v || !v.gen || v.gen.__v1302) return;
      const g0 = v.gen;
      const g = function (x, y, z) {
        if (g.inG) return g0.apply(this, arguments);
        try {
          g.inG = 1;
          const c = chamberAt(x, y, z);
          if (c != null) return c;
        } catch (e) { ERR('ch', e); }
        finally { g.inG = 0; }
        return g0.apply(this, arguments);
      };
      g.__v1302 = 1;
      try { if (g0.f1278) g.f1278 = g0.f1278; } catch (_) {}
      try { if (g0.__v1300) g.__v1300 = 1; } catch (_) {}
      v.gen = g;
      U.genHook = 1;
    } catch (e) { ERR('genhook', e); }
  }
  hookGen();

  /* ---------- Wide r2 multi-arch hall over a river ---------- */
  function gallery() {
    const sea = (typeof SEA === 'number' ? SEA : 40);
    const [sx, sz] = spawnXZ();
    const gx = sx + 72, gz = sz + 48;
    if (inVillage(gx, gz) || isProt(gx, gz)) return;
    const B = ids();
    const gy = Math.max(16, (window.__v1299 && __v1299.gy ? __v1299.gy : sea + 5) - 14);
    const bed = gy - 2;
    const HALFX = 36;   /* 73 long, ~14 arches */
    const HALFZ = 10;   /* 21 wide */
    const HALLH = 18;
    const LID = gy + HALLH + 1;
    /* 1. Solid stone mass + grass lid (leave a west mouth open later). */
    for (let dx = -HALFX - 2; dx <= HALFX + 2; dx++) {
      for (let dz = -HALFZ - 2; dz <= HALFZ + 2; dz++) {
        const xx = gx + dx, zz = gz + dz;
        if (!inW(xx, gy, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
        for (let y = Math.max(2, bed - 2); y <= LID; y++) {
          if (y === LID) put(xx, y, zz, B.GR);
          else if (y >= LID - 2) put(xx, y, zz, B.DI);
          else put(xx, y, zz, B.ST);
        }
        /* shave anything above the lid so the overworld is a clean field */
        const t0 = topOf(xx, zz);
        for (let y = LID + 1; y <= Math.max(t0, LID + 8); y++) {
          const b = world[idx(xx, y, zz)];
          if (keep(b) || placed(idx(xx, y, zz))) continue;
          put(xx, y, zz, 0);
        }
      }
    }
    /* 2. Carve the hall, including a west mouth so you can stand back and look east. */
    for (let dx = -HALFX - 8; dx <= HALFX; dx++) {
      for (let dz = -HALFZ; dz <= HALFZ; dz++) {
        const xx = gx + dx, zz = gz + dz;
        if (!inW(xx, gy, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
        const inHall = dx >= -HALFX && dx <= HALFX && dz >= -HALFZ && dz <= HALFZ;
        const inMouth = dx < -HALFX && dx >= -HALFX - 8 && Math.abs(dz) <= HALFZ - 1;
        if (!inHall && !inMouth) continue;
        const clearTo = inMouth ? Math.min(LID - 1, gy + HALLH) : (gy + HALLH);
        for (let y = bed + 1; y <= clearTo; y++) {
          const b = world[idx(xx, y, zz)];
          if (keep(b) || placed(idx(xx, y, zz))) continue;
          if (b === T.WATER) continue;
          put(xx, y, zz, 0);
        }
      }
    }
    /* 3. Clay-lined river down the middle, 5 wide, 2 deep, running east–west. */
    for (let dx = -HALFX + 1; dx <= HALFX - 1; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        const xx = gx + dx, zz = gz + dz;
        if (!inW(xx, bed, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
        const rr = Math.abs(dz);
        if (rr <= 3) put(xx, bed, zz, B.CL);
        if (rr <= 2) {
          put(xx, bed + 1, zz, T.WATER);
          put(xx, bed + 2, zz, T.WATER);
          try {
            if (typeof FLV !== 'undefined' && FLV) {
              FLV.delete(idx(xx, bed + 1, zz));
              FLV.delete(idx(xx, bed + 2, zz));
            }
          } catch (_) {}
          for (let y = bed + 3; y <= gy + HALLH; y++) {
            const b = world[idx(xx, y, zz)];
            if (!keep(b) && !placed(idx(xx, y, zz)) && b !== T.STONE && b !== T.WATER) put(xx, y, zz, 0);
          }
        } else if (rr === 3) {
          put(xx, bed + 1, zz, B.CL);
        }
      }
    }
    /* 4. Full two-legged stone arches every 5 blocks, spanning the river in Z. */
    for (let dx = -HALFX + 3; dx <= HALFX - 3; dx += 5) {
      const xx = gx + dx;
      if (!inW(xx, gy, gz) || isProt(xx, gz) || inVillage(xx, gz)) continue;
      const span = HALFZ - 1;
      for (let dz = -span; dz <= span; dz++) {
        const t = (dz + span) / (span * 2);
        const ay = bed + 3 + Math.round(Math.sin(t * Math.PI) * (HALLH - 3));
        put(xx, ay, gz + dz, B.ST);
        put(xx, ay + 1, gz + dz, B.ST);
        /* two-legged arches; the plaza is now a real open cutaway so a pulled-back
           camera can see the whole colonnade without a near-leg slot. */
        if (dz <= -3 || dz >= 3) {
          for (let y = bed + 1; y < ay; y++) put(xx, y, gz + dz, B.ST);
        }
      }
      U.arches++;
    }
    /* 5. Hanging moss from the ceiling and arch undersides. */
    for (let dx = -HALFX + 2; dx <= HALFX - 2; dx++) {
      if ((dx + HALFX + 2) % 5 === 0) continue;
      for (let dz = -HALFZ + 1; dz <= HALFZ - 1; dz++) {
        if (((dx * 13 + dz * 29) & 7) > 3) continue;
        if (Math.abs(dz) <= 2) continue;
        const len = 2 + ((dx * 7 + dz) & 3);
        for (let k = 0; k < len; k++) {
          const yy = gy + HALLH - k;
          if (world[idx(gx + dx, yy, gz + dz)]) break;
          put(gx + dx, yy, gz + dz, (k & 1) ? B.MO : B.LV);
        }
      }
    }
    for (let dx = -HALFX + 3; dx <= HALFX - 3; dx += 5) {
      for (let dz = -3; dz <= 3; dz++) {
        const t = (dz + (HALFZ - 1)) / ((HALFZ - 1) * 2);
        const ay = bed + 3 + Math.round(Math.sin(t * Math.PI) * (HALLH - 3));
        if (!world[idx(gx + dx, ay - 1, gz + dz)]) put(gx + dx, ay - 1, gz + dz, B.LV);
      }
    }
    /* bank posts + lamps, north and south, not in the river */
    const posts = [[-12, 5], [-6, 5], [0, 5], [6, 5], [12, 5], [-12, -5], [-4, -5], [4, -5], [12, -5]];
    for (const [px, pz] of posts) {
      const x = gx + px, z = gz + pz;
      if (inVillage(x, z) || isProt(x, z)) continue;
      put(x, bed + 1, z, B.CL);
      put(x, bed + 2, z, B.MP);
      put(x, bed + 3, z, B.LG);
      put(x, bed + 4, z, B.TO);
    }
    /* 6. Low-Z cutaway: take the whole hillside off south of the hall (sky to
       bed), not just a mid-band hollow. A leftover cap leaves official g9cols
       tall; later remesh/repair then packs the plaza back with stone and the
       camera sees a wall. A true cutaway, like the r2 ref, has to be open. */
    const yTop = (typeof H === 'number' ? H - 2 : 88);
    for (let dx = -HALFX - 16; dx <= HALFX + 16; dx++) {
      for (let dz = -HALFZ - 36; dz <= -3; dz++) {
        const xx = gx + dx, zz = gz + dz;
        /* Do not use inVillage() here: the west of this cut sits inside the
           56-block village disc, and skipping it left a solid hillside wall
           in the south shot. keep()/placed/isProt still protect houses. */
        if (!inW(xx, gy, zz) || isProt(xx, zz)) continue;
        for (let y = Math.max(2, bed - 1); y <= yTop; y++) {
          const b = world[idx(xx, y, zz)];
          if (placed(idx(xx, y, zz))) continue;
          /* clear trees and plants too — leftover logs pinned g9cols tall and a
             later remesh packed the hollow with stone. Keep only real structures. */
          if (keep(b) && !(b === T.LOG || b === T.PINELOG || b === T.BIRCHLOG || b === T.ALDERLOG || b === T.ROWANLOG || b === T.YEWLOG || b === T.ROTLOG)) continue;
          if (b === T.WATER) continue;
          world[idx(xx, y, zz)] = 0;
          mark(xx, zz);
        }
        /* flat floor so the camera is not buried in leftover hillside */
        if (dz < -HALFZ) put(xx, bed, zz, B.ST);
      }
    }
    /* reseal the grass lid so hanging moss cannot punch sky holes */
    for (let dx = -HALFX - 2; dx <= HALFX + 2; dx++) {
      for (let dz = -HALFZ - 2; dz <= HALFZ + 2; dz++) {
        const xx = gx + dx, zz = gz + dz;
        if (!inW(xx, gy, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
        put(xx, LID, zz, B.GR);
        put(xx, LID - 1, zz, B.DI);
        put(xx, LID - 2, zz, B.DI);
        const t0 = topOf(xx, zz);
        for (let y = LID + 1; y <= t0; y++) {
          const b = world[idx(xx, y, zz)];
          if (keep(b) || placed(idx(xx, y, zz))) continue;
          put(xx, y, zz, 0);
        }
      }
    }
    U.r2 = [gx, gy, gz, bed, HALFX, HALFZ, HALLH];
    U.cut = {
      gx, gz, bed, yTop, HALFX, HALFZ,
      x0: gx - HALFX - 16, x1: gx + HALFX + 16,
      z0: gz - HALFZ - 36, z1: gz - 3,
      zHall: gz - HALFZ,
      camY: bed + 9, camZ: gz - HALFZ - 36
    };
    /* south terrace, looking north at the long face of the hall */
    U.cams = U.cams || {};
    U.cams.r2 = {x: gx - 4, y: bed + 10, z: gz - HALFZ - 36, yaw: Math.PI - 0.22, pitch: 0.10, fov: 70};
    U.rooms.r2 = {x: gx, y: gy, z: gz, bed: bed};
    recarvePlaza.B = B;
    U.recarvePlaza = recarvePlaza;
  }

  function recarvePlaza() {
    const C = U.cut; if (!C) return 0;
    const B = recarvePlaza.B || ids();
    let n = 0;
    for (let x = C.x0; x <= C.x1; x++) {
      for (let z = C.z0; z <= C.z1; z++) {
        if (!inW(x, C.bed, z) || isProt(x, z)) continue;
        for (let y = C.bed + 1; y <= C.yTop; y++) {
          const i = idx(x, y, z);
          if (placed(i)) continue;
          const b = world[i];
          if (!b || b === T.WATER) continue;
          if (keep(b) && !(b === T.LOG || b === T.PINELOG || b === T.BIRCHLOG || b === T.ALDERLOG || b === T.ROWANLOG || b === T.YEWLOG || b === T.ROTLOG)) continue;
          world[i] = 0; mark(x, z); n++;
        }
        if (z < C.zHall && !world[idx(x, C.bed, z)]) { put(x, C.bed, z, B.ST); n++; }
      }
    }
    recan();
    return n;
  }

  function protectCutaway() {
    if (!U.cut || U.cut._hook) return;
    try {
      const C = U.cut;
      const inCut = (x, y, z) => x >= C.x0 && x <= C.x1 && z >= C.z0 && z <= C.z1 && y > C.bed && y <= C.yTop;
      const natural = b => b === T.STONE || b === T.DIRT || b === T.GRASS || b === T.DEEPSLATE || b === (T.PACKSNOW || 0) || b === (T.SNOW || 0) || b === (T.HEATHER || 0);
      const sb = setB;
      setB = function (x, y, z, v) {
        if (v && inCut(x | 0, y | 0, z | 0) && natural(v)) { U.cutBlock = (U.cutBlock || 0) + 1; return; }
        return sb.apply(this, arguments);
      };
      const rb = rebuild;
      const plazaDirty = function () {
        try {
          if (typeof dirtyAll !== 'undefined' && dirtyAll) return true;
          if (typeof dirtyCh === 'undefined' || !dirtyCh || !dirtyCh.size) return false;
          const Csz = (typeof CH === 'number' && CH) || 16;
          const cx0 = Math.floor(C.x0 / Csz), cx1 = Math.floor(C.x1 / Csz);
          const cz0 = Math.floor(C.z0 / Csz), cz1 = Math.floor(C.z1 / Csz);
          for (const id of dirtyCh) {
            const cx = Math.floor(id / 64), cz = id % 64;
            if (cx >= cx0 && cx <= cx1 && cz >= cz0 && cz <= cz1) return true;
          }
        } catch (_) {}
        return false;
      };
      rebuild = function () {
        try {
          const now = performance.now();
          const due = !U._recarved || (typeof dirtyAll !== 'undefined' && dirtyAll);
          if (due) {
            const n = recarvePlaza();
            U._recarved = 1;
            U._recarveAt = now;
            U._cutFixPend = n > 0 ? 1 : 0;
            U.recarveN = (U.recarveN || 0) + 1;
            if (n) {
              U.cutFix = (U.cutFix || 0) + 1;
              const Csz = (typeof CH === 'number' && CH) || 16;
              for (let cx = Math.floor(C.x0 / Csz); cx <= Math.floor(C.x1 / Csz); cx++)
                for (let cz = Math.floor(C.z0 / Csz); cz <= Math.floor(C.z1 / Csz); cz++)
                  try { dirtyCh.add(cx * 64 + cz); } catch (_) {}
            }
          }
        } catch (_) {}
        return rb.apply(this, arguments);
      };
      U.cut._hook = 1;
    } catch (e) { ERR('cut', e); }
  }

  /* ---------- Jagged snowy Highland ridge (below Ben) ---------- */
  function jaggedRidge() {
    const sea = (typeof SEA === 'number' ? SEA : 40);
    const B = ids();
    const _sk = W / 864, keeps = [[Math.round(761 * _sk), Math.round(406 * _sk)], [Math.round(103 * _sk), Math.round(464 * _sk)], [Math.round(432 * _sk), Math.round(95 * _sk)], spawnXZ(), [Math.round(480 * _sk), Math.round(611 * _sk)]];
    let benTop = (typeof H === 'number' ? H - 9 : 80);
    try {
      if (window.__v1300 && (__v1300.benTop || __v1300.pk)) benTop = (__v1300.benTop || __v1300.pk) - 2;
    } catch (_) {}
    /* scan the northern fifth for a high inland spine, skip Ben / keeps / coast */
    const cands = [];
    for (let z = 40; z < Math.floor(D * 0.24); z += 6) {
      for (let x = 100; x < W - 100; x += 8) {
        if (keeps.some(k => Math.hypot(x - k[0], z - k[1]) < (k[0] === 480 && k[1] === 611 ? 90 : 55))) continue;
        const t = topOf(x, z);
        if (t < sea + 16) continue;
        /* stay inland — need neighbours also above the sea */
        let n = 0;
        for (const [ax, az] of [[-12, 0], [12, 0], [0, -12], [0, 12]]) {
          if (topOf(x + ax, z + az) > sea + 8) n++;
        }
        if (n < 3) continue;
        const rid = Math.sin(x * 0.07) * Math.cos(z * 0.09) + 0.8 * Math.sin((x + z) * 0.13);
        cands.push({x, z, t, rid: rid + (t - sea) * 0.02});
      }
    }
    cands.sort((a, b) => b.rid - a.rid || b.t - a.t);
    if (!cands.length) return;
    const origin = cands[0];
    /* a SW–NE ridge about 90 long with 5 sharp spires */
    const ux = 0.85, uz = 0.53;
    const half = 44;
    const spireAt = [-36, -18, 0, 18, 34];
    U.peakSites = [];
    for (let s = -half; s <= half; s++) {
      const cx = Math.round(origin.x + ux * s);
      const cz = Math.round(origin.z + uz * s);
      /* ridge height profile: higher at spires, still under Ben */
      let prof = 10 + 7 * Math.cos(s * 0.07);
      let isSpire = 0, spR = 0;
      for (const p of spireAt) {
        const d = Math.abs(s - p);
        if (d < 7) {
          const k = 1 - d / 7;
          /* sharper, taller cones, still capped later at benTop */
          prof += Math.round(Math.pow(k, 1.25) * (28 + (p === 0 ? 12 : 4)));
          if (k > 0.3) { isSpire = 1; spR = Math.max(spR, 4 + (1 - d / 7) * 3); }
        }
      }
      const baseR = isSpire ? Math.max(8, spR + 3) : 7;
      for (let dx = -baseR - 2; dx <= baseR + 2; dx++) {
        for (let dz = -baseR - 2; dz <= baseR + 2; dz++) {
          const xx = cx + dx, zz = cz + dz;
          if (!inW(xx, 8, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
          if (keeps.some(k => Math.hypot(xx - k[0], zz - k[1]) < (k[0] === 480 && k[1] === 611 ? 80 : 40))) continue;
          const d = Math.hypot(dx, dz);
          /* jagged radius: notches and steep falloff (almost cliffs on the side) */
          const jag = 0.34 * Math.sin(xx * 0.71 + zz * 0.47) + 0.22 * Math.cos(zz * 1.03 - xx * 0.39) + 0.1 * Math.sin((xx + zz) * 1.3);
          const rad = baseR * Math.max(0.45, 1 + jag);
          if (d > rad) continue;
          const u = d / Math.max(1, rad);
          /* steeper sides, narrower tips */
          const fall = isSpire ? Math.pow(1 - u, 1.35) : Math.pow(1 - u, 1.7);
          const t0 = topOf(xx, zz);
          const top = Math.min(benTop, Math.max(t0, origin.t - 4) + Math.round(prof * fall));
          if (top <= t0) continue;
          for (let y = t0 + 1; y <= top; y++) {
            const snow = y > top - 4 || (y > top - 7 && u < 0.35);
            put(xx, y, zz, snow ? B.SN : B.ST);
          }
          /* stone cap under snow so dirt does not show */
          if (t0 > sea) put(xx, t0, zz, B.ST);
          U.peaks++;
        }
      }
      /* strip trees off the ridge */
      for (let dx = -baseR - 8; dx <= baseR + 8; dx++) {
        for (let dz = -baseR - 8; dz <= baseR + 8; dz++) {
          const xx = cx + dx, zz = cz + dz;
          if (!inW(xx, 8, zz) || inVillage(xx, zz) || isProt(xx, zz)) continue;
          const t0 = topOf(xx, zz);
          for (let y = t0; y > t0 - 10 && y > sea; y--) {
            const b = world[idx(xx, y, zz)];
            if (plant(b) || b === T.LOG || b === T.PINELOG || b === T.LEAVES || b === T.PINELEAVES) put(xx, y, zz, 0);
          }
        }
      }
      if (isSpire && (s === 0 || s === 18 || s === -18)) U.peakSites.push([cx, Math.min(benTop, origin.t + prof), cz]);
    }
    U.ridge = {x: origin.x, z: origin.z, t: origin.t, benTop};
    U.cams = U.cams || {};
    /* stand south-west of the massif, look north-east at the whole ridge */
    const mid = U.peakSites[0] || [origin.x, origin.t + 16, origin.z];
    /* camera sits at larger Z (south of the massif) and looks toward smaller Z */
    /* stand south of the massif, above local ground, looking slightly up at the spires */
    const camZ = origin.z + 120;
    /* clear trees in the sight-line so the camera is not under a canopy */
    for (let z = origin.z - 8; z <= camZ + 8; z++) {
      for (let x = origin.x - 36; x <= origin.x + 36; x++) {
        if (!inW(x, 8, z) || inVillage(x, z) || isProt(x, z)) continue;
        if (keeps.some(k => Math.hypot(x - k[0], z - k[1]) < 40)) continue;
        const t0 = topOf(x, z);
        for (let y = t0; y > t0 - 12 && y > sea; y--) {
          const b = world[idx(x, y, z)];
          if (plant(b) || b === T.LOG || b === T.PINELOG || b === T.LEAVES || b === T.PINELEAVES) put(x, y, z, 0);
        }
      }
    }
    U.cams.peaks = {
      x: origin.x - 8, y: Math.min(benTop - 2, origin.t + 22), z: camZ,
      yaw: 0.12, pitch: -0.26, fov: 66
    };
    U.ridgeBox = {x0: origin.x - 70, x1: origin.x + 70, z0: origin.z - 60, z1: camZ + 16};
  }

  /* Mesh a set of surface chunks directly so a peaks shot does not wait on
     a budgeted dirtyAll rebuild that never finishes a r=7 ring. */
  U.meshAround = function (x, z, r) {
    const out = {n: 0, err: null};
    r = r == null ? 5 : r;
    const Csz = (typeof CH === 'number' && CH) || 16;
    const pcx = Math.floor(x / Csz), pcz = Math.floor(z / Csz);
    try { dirtyAll = false; } catch (_) {}
    for (let a = -r; a <= r; a++) {
      for (let b = -r; b <= r; b++) {
        const cx = pcx + a, cz = pcz + b;
        if (cx < 0 || cz < 0) continue;
        try { buildChunk(cx, cz); out.n++; } catch (e) { if (!out.err) out.err = String(e).slice(0, 160); }
      }
    }
    return out;
  };

  function publishRooms() {
    const A = anchors();
    U.rooms.r3 = A.r3; U.rooms.r4 = A.r4; U.rooms.r5 = A.r5;
    U.cams = U.cams || {};
    /* stand in the west-south of each hall, look toward the centre, wide FOV */
    /* mid-south of each hall, looking north across the volume (not into a wall) */
    /* mid-south, looking north (+Z, yaw=π) across the volume — not into a wall */
    /* stay inside the ellipsoid; do not pad mesh bands past the room (that punched black floors) */
    U.cams.r3 = {x: A.r3.x, y: A.r3.y + 4, z: A.r3.z - (A.r3.rz - 8), yaw: Math.PI, pitch: -0.28, fov: 76};
    U.cams.r4 = {x: A.r4.x, y: A.r4.y + 2, z: A.r4.z - (A.r4.rz - 8), yaw: Math.PI, pitch: -0.08, fov: 74};
    U.cams.r5 = {x: A.r5.x - (A.r5.rx - 8), y: A.r5.y + 4, z: A.r5.z + 2, yaw: -Math.PI / 2, pitch: -0.28, fov: 74};
  }

  /* Mesh only the room's chunk columns and y-bands (r=2), once. A full r=3/5
     band was several minutes per room and would time out a bundled capture. */
  U.meshRoom = function (R, r) {
    const out = {ok: 0, n: 0, c324: 0, err: null, ms: 0};
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    try {
      if (!R) return out;
      r = r == null ? 2 : r;
      if (window.__v1301) {
        try { if (__v1301.armDeep) __v1301.armDeep(); } catch (_) {}
        try { if (__v1301.hookFearh) __v1301.hookFearh(); } catch (_) {}
      }
      const C = window.__c324, e = window.__c320;
      if (!C || !C.mesh || !e) { out.err = 'no c324'; return out; }
      try { if (C.cache && C.cache.clear) C.cache.clear(); } catch (_) {}
      const Csz = (typeof CH === 'number' && CH) || 16;
      const ax = (window.__c321 && __c321.ax != null) ? __c321.ax : 2;
      const piv = ax === 2 ? [0, 0, 0] : ((window.__c321 && __c321.piv) || [0, 0, 0]).slice();
      const x0 = R.x - (R.rx || 16) - 2, x1 = R.x + (R.rx || 16) + 2;
      const z0 = R.z - (R.rz || 16) - 2, z1 = R.z + (R.rz || 16) + 2;
      const y0 = R.y - (R.ry || 16) - 2, y1 = R.y + (R.ry || 16) + 2;
      const cx0 = Math.floor(x0 / Csz) - r, cx1 = Math.floor(x1 / Csz) + r;
      const cz0 = Math.floor(z0 / Csz) - r, cz1 = Math.floor(z1 / Csz) + r;
      /* clamp r so we only add one chunk of padding beyond the room */
      const pcx0 = Math.floor(x0 / Csz) - 1, pcx1 = Math.floor(x1 / Csz) + 1;
      const pcz0 = Math.floor(z0 / Csz) - 1, pcz1 = Math.floor(z1 / Csz) + 1;
      const before = C.meshed || 0;
      /* C324 keeps ONE 72-high slice per column (key is cx,cz). Looping 8-high
         bands just left the last (highest) slice, which cut off r5's floor.
         Mesh once from the room floor so the 72-tall window covers the hall. */
      const band0 = y0;
      for (let cx = pcx0; cx <= pcx1; cx++) {
        for (let cz = pcz0; cz <= pcz1; cz++) {
          try { C.mesh(ax, piv, cx, cz, band0); out.n++; } catch (er) { if (!out.err) out.err = String(er).slice(0, 160); }
        }
      }
      out.c324 = (C.meshed || 0) - before;
      try { scene.traverse(o => { if (o.name === 'earth324') o.visible = true; }); } catch (_) {}
      out.ok = out.c324 > 0 || out.n > 0 ? 1 : 0;
    } catch (e) { out.err = String(e && e.stack || e).slice(0, 220); }
    out.ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);
    U.lastMesh = out;
    return out;
  };

  function run() {
    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    hookGen();
    SITES = null; SITE_GRID = null;
    try { allSites(); } catch (e) { ERR('sites', e); }
    try { gallery(); } catch (e) { ERR('r2', e); }
    try { protectCutaway(); } catch (e) { ERR('cut', e); }
    try { jaggedRidge(); } catch (e) { ERR('peaks', e); }
    try { publishRooms(); } catch (e) { ERR('rooms', e); }
    recan();
    try { dirtyAll = true; } catch (_) {}
    U.ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);
  }

  try {
    const gen = generate;
    generate = function () {
      if (window.__glenLoad && __glenLoad.skipPost && __glenLoad.skipPost(58)) return gen.apply(this, arguments);
      const r = gen.apply(this, arguments);
      try { if (on()) run(); } catch (e) {
        if (window.__glenLoad && __glenLoad.isYield && __glenLoad.isYield(e)) throw e;
        ERR('gen', e);
      }
      { if (window.__glenLoad && __glenLoad.markPost) __glenLoad.markPost(58); return r; }
    };
  } catch (e) { ERR('hook', e); }
})();

/* GLX-V1304: perf. Merge HD torch Mesh parts (9 Phong meshes each) into
   one mesh per material via the v1222 merger. Flame sprites stay. Applied
   when a torch is built and once after the world starts. No poll: a 4s
   pass was a hitch source. Distance-cull world models only (lightSrc stays). */
(function v1304() {
  const U = window.__v1304 = {err: null, merged: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  /* Only groups actually built by makeTorchModel are torches. A shape guess also matched the
     camera (its first-person rig holds cylinders and a flame sprite) and baked that whole rig flat. */
  function looksTorch(g) {
    return !!(g && g.isGroup && g.userData && g.userData.torchModel1304 && !g.userData.merged1304);
  }
  function mergeOne(g, world) {
    if (!g || (g.userData && g.userData.merged1304)) return false;
    const sprites = [];
    g.traverse(o => { if (o.isSprite) sprites.push(o); });
    for (const s of sprites) { if (s.parent) s.parent.remove(s); }
    let ok = false;
    try { if (window.__mergeG) ok = !!window.__mergeG(g, 'torchHD1304'); } catch (e) { ERR('mg', e); }
    for (const s of sprites) g.add(s);
    try {
      g.userData.merged1304 = 1;
      if (world) { g.userData.__dcK = 1; if (g.userData.__dcR == null) g.userData.__dcR = 72; }
    } catch (_) {}
    if (ok) U.merged++;
    return ok;
  }
  function torchIn(root, depth) {
    if (!root || !root.isGroup) return null;
    if (root.userData && root.userData.torchModel1304) return root;
    if (depth <= 0) return null;
    for (let i = 0; i < root.children.length; i++) { const f = torchIn(root.children[i], depth - 1); if (f) return f; }
    return null;
  }
  function pass() {
    try {
      if (typeof scene === 'undefined' || !scene) return;
      for (const c of scene.children) {
        /* placed torch: entity group > pivot > torch model; held item: item group > torch model */
        if (!c.isGroup || c.children.length > 4) continue;
        const t = torchIn(c, 2);
        if (!t) continue;
        if (looksTorch(t) && mergeOne(t, false)) {
          c.userData.merged1304 = 1; c.userData.__dcK = 1; if (c.userData.__dcR == null) c.userData.__dcR = 72;
        }
      }
    } catch (e) { ERR('pass', e); }
  }
  U.pass = pass;
  try {
    if (typeof makeTorchModel === 'function') {
      const mt = makeTorchModel;
      makeTorchModel = function () {
        const r = mt.apply(this, arguments);
        try { if (r && r.g) r.g.userData.torchModel1304 = 1; if (r && r.g && !r.g.userData.merged1304) mergeOne(r.g, false); } catch (e) { ERR('mt', e); }
        return r;
      };
    }
  } catch (e) { ERR('wrap', e); }
  const boot = () => { try { if (typeof started !== 'undefined' && started) pass(); } catch (e) { ERR('boot', e); } };
  setTimeout(boot, 2500);
  setTimeout(boot, 8000);
})();


(function v1300(G) {
  const U = G.__v1300 = {err: null, on: 0, sites: 0, ph: 'idle', site: -1, lava: 0, fronts: 0, maxReach: 0, steps: 0, cooled: 0, quench: 0,
    blocked: 0, prot: 0, shakeMax: 0, ms: 0, msMax: 0, frames: 0, phases: [], built: 0, booms: 0, bombs: 0, speed: 1, legacy: 0, ver: 1};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const LOW = () => { try { return (typeof touchMode !== 'undefined' && !!touchMode) || (typeof PERF !== 'undefined' && !!PERF); } catch (_) { return false; } };
  const SPAWN_V = U.SPAWN_V = {x: 480, z: 611, r: 56, h: 46, rc: 9};   // the old spawn volcano stood south of spawn; now ~185 out
  const PROT_R = U.PROT_R = 112;                                         // spawn pad + village: lava never enters
  const DUR = U.DUR = {rumble: 4, sink: 6, pause: 3, surge: 3, gush: 26, pour: 22, flood: 150, cool: 200};
  const ORDER = ['rumble', 'sink', 'pause', 'surge', 'gush', 'pour', 'flood', 'cool'];
  const REST = 240, SHAKE_CAP = U.SHAKE_CAP = 0.05;
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  const flat = () => { try { return !!(G.__c320 && __c320.flat); } catch (_) { return false; } };
  const live = () => { try { return flat() && !DIM.cur && typeof current !== 'undefined' && !!current; } catch (_) { return false; } };
  Object.defineProperty(U, 'active', {get() { return live(); }});
  const inMap = (x, y, z) => x >= 0 && z >= 0 && x < W && z < D && y >= 0 && y < H;
  const gb = (x, y, z) => inMap(x, y, z) ? world[idx(x, y, z)] : getB(x, y, z);
  const soft = b => !b || b === T.FIRE || PLANT[b] === 1 || !!LEAFY[b] || !!LOGGY[b];
  const mine = (x, y, z) => { try { return inMap(x, y, z) && typeof placedSet !== 'undefined' && placedSet.has(idx(x, y, z)); } catch (_) { return false; } };
  function spawnXZ() { try { const s = (typeof g9spawn !== 'undefined' && g9spawn) || null; if (s && s.length) return [s[0], s[2]]; } catch (_) {}
    try { if (spawnPt) return [spawnPt.x !== undefined ? spawnPt.x : spawnPt[0], spawnPt.z !== undefined ? spawnPt.z : spawnPt[2]]; } catch (_) {} return [W >> 1, D >> 1]; }
  const protXZ = (x, z) => { const s = spawnXZ(); return Math.hypot(x - s[0], z - s[1]) < PROT_R; };
  U.protXZ = protXZ; U.spawnXZ = spawnXZ;
  // surface: highest ground, water or lava block (plants and trees are ignored)
  function surf(x, z, hint) { let y = hint == null ? H - 2 : Math.min(H - 2, hint + 10);
    if (hint != null) { let g = 0; while (y < H - 2 && !soft(gb(x, y, z)) && g++ < 20) y = Math.min(H - 2, y + 6); }
    for (; y > 1; y--) if (!soft(gb(x, y, z))) return y; return 0; }
  U.surf = surf;
  // ---------- sites: all 38 lava craters + Ben Glencraft ----------
  let SITES = null;
  const NAMES = {'56.42': 'Mull', '56.72': 'Ardnamurchan'};
  function sites() { if (SITES) return SITES; const C = G.__c342; if (!C || !C.craters) return [];
    const cr = C.craters(); if (!cr || !cr.length) return [];
    SITES = cr.map((v, i) => ({i, k: 'v', name: NAMES[String(v.la)] || 'old volcano', x: Math.round(v.x), z: Math.round(v.z), r: v.r, h: v.h, rc: Math.max(3, Math.round(v.r * 0.2)), br: Math.max(4, Math.round(v.r * 0.3)), a: null}));
    SITES.push({i: SITES.length, k: 'S', name: 'Ben Glencraft', x: SPAWN_V.x, z: SPAWN_V.z, r: SPAWN_V.r, h: SPAWN_V.h, rc: SPAWN_V.rc, br: SPAWN_V.rc, a: null});
    U.sites = SITES.length; return SITES; }
  U.list = () => sites().map(s => ({i: s.i, k: s.k, name: s.name, x: s.x, z: s.z, r: s.r, h: s.h, rc: s.rc}));
  // anchor read from the terrain: vent (crater lava/floor), rim (lowest point of the rim = spill side), base (ground round the foot)
  function anchor(s, fresh) { if (s.a && !fresh) return s.a;
    const vent = surf(s.x, s.z); let rimMin = 1e9, rimMax = 0, spill = []; const R1 = Math.max(s.rc + 1, Math.round(s.r * 0.36) + 1);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.2832; let m = 0, at = null; for (let rr = s.rc + 1; rr <= R1; rr++) { const x = Math.round(s.x + Math.sin(a) * rr), z = Math.round(s.z + Math.cos(a) * rr), t = surf(x, z, vent + 4); if (t > m) { m = t; at = [x, z]; } }
      if (m < rimMin) rimMin = m; if (m > rimMax) rimMax = m; spill.push({a, y: m, x: at ? at[0] : s.x, z: at ? at[1] : s.z}); }
    const bs = []; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; bs.push(surf(Math.round(s.x + Math.sin(a) * s.r * 1.05), Math.round(s.z + Math.cos(a) * s.r * 1.05))); } bs.sort((p, q) => p - q);
    spill.sort((p, q) => p.y - q.y);
    s.a = {x: s.x + 0.5, z: s.z + 0.5, vent, ventB: gb(s.x, vent, s.z), rim: Math.max(vent + 1, rimMin), rimMax, base: bs[6], spill: spill.slice(0, 6), arr: null};
    s.a.arr = [s.x + 0.5, vent + 1, s.z + 0.5, s.a.rim]; return s.a; }
  U.anchor = (i, fresh) => { const s = sites()[i]; return s ? anchor(s, fresh) : null; };
  function nearest(px, pz, maxD) { let b = null, bd = maxD || 1e9; for (const s of sites()) { const d = Math.hypot(px - s.x, pz - s.z) - s.r * 0.3; if (d < bd) { bd = d; b = s; } } return b; }
  U.nearest = (px, pz, m) => { const s = nearest(px, pz, m); return s ? s.i : -1; };
  // ---------- Ben Glencraft: the bigger volcano by spawn (built once per world, natural blocks only) ----------
  function marked() { try { return !!G.__noscot || (world[(1 * H + 1) * D + 1] === (T.OBSIDIAN || 73) && world[(1 * H + 1) * D + 2] === (T.OBSIDIAN || 73)); } catch (_) { return false; } }
  function buildSpawn() { const s = SPAWN_V, cx = s.x, cz = s.z, R = s.r, RC = s.rc; if (cx - R < 2 || cz - R < 2 || cx + R >= W - 2 || cz + R >= D - 2) return 0;
    const NAT = G.__NAT, nat = b => !b || b === T.WATER || (NAT && NAT[b]) || b === T.MAGMA || b === T.BASALT || b === T.BLACKSTONE || b === 156 || b === T.PACKSNOW || b === T.SNOW;
    const gt = (x, z) => { for (let y = H - 2; y > 1; y--) { const b = world[idx(x, y, z)]; if (b && b !== T.WATER && !PLANT[b] && !LEAFY[b] && !LOGGY[b]) return y; } return 0; };
    let g0 = 0, k = 0; for (let a = 0; a < 24; a++) { const t = gt(Math.round(cx + Math.sin(a / 24 * 6.2832) * R), Math.round(cz + Math.cos(a / 24 * 6.2832) * R)); if (t > SEA) { g0 += t; k++; } }
    g0 = k ? Math.round(g0 / k) : SEA + 20; const PK = Math.min(H - 8, Math.max(g0 + s.h, 118)), floor = PK - 10; let sd = 0x5eed1300 >>> 0; const rnd = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296;
    const flowA = [0.5, 1.9, 3.3, 4.6, 5.7]; const isFlow = (d, a) => d > RC + 3 && flowA.some(f => { const da = Math.abs(((a - f + 9.42) % 6.2832) - 3.1416); return da * d < 1.0 + Math.sin(d * 0.5 + f) * 0.5; });
    const hAt = (d, a) => { if (d > R) return -1; const n = Math.sin(a * 5 + 1.3) * 1.1 + Math.sin(a * 11 + 0.4) * 0.6 + Math.sin(a * 3 + d * 0.21) * 0.9;
      if (d < RC) return floor + Math.round((d / RC) * (d / RC) * 4); if (d < RC + 2.2) return PK + Math.round(n * 0.4);
      return Math.round(g0 + (PK - g0) * Math.pow(1 - (d - RC - 2.2) / (R - RC - 2.2), 1.55) + n * (d / R) * 1.6); };
    const BS = T.BLACKSTONE || T.DEEPSLATE || T.STONE, BA = T.BASALT || BS, DS = T.DEEPSLATE || T.STONE; let cols = 0;
    for (let x = cx - R; x <= cx + R; x++) for (let z = cz - R; z <= cz + R; z++) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), h = hAt(d, a); if (h < 0) continue;
      const base = gt(x, z); if (!base) continue; if (h <= base && d >= RC) continue; let ok = true;
      for (let y = Math.max(2, base - 3); y <= Math.min(H - 2, Math.max(h, base) + 8); y++) { const i = idx(x, y, z); if (placedSet && placedSet.has(i)) { ok = false; break; } if (!nat(world[i]) && !soft(world[i])) { ok = false; break; } } if (!ok) continue;
      const top = Math.max(h, d < RC ? h : base);
      for (let y = Math.min(base, h) - 2; y <= top; y++) { if (y < 2) continue; const r = rnd(); let v = r < 0.5 ? DS : r < 0.88 ? BS : r < 0.95 ? BA : T.STONE;
        if (d < RC) v = y >= h - 1 ? (T.OBSIDIAN || BS) : DS; else if (d < RC + 2.6 && y >= h - 1) v = r < 0.55 ? (T.MAGMA || BS) : (T.OBSIDIAN || BS);
        else if (y === h && isFlow(d, a)) v = T.MAGMA || BS; else if (y === h && d > R - 7 && r < 0.4) v = T.GRAVEL || BS; world[idx(x, y, z)] = v; }
      if (d < RC) for (let y = h + 1; y <= H - 2; y++) { const i = idx(x, y, z); if (y <= floor + 3) world[i] = T.LAVA; else if (world[i] && world[i] !== T.WATER) world[i] = 0; else if (y > PK + 2) break; }
      else for (let y = h + 1; y <= h + 10 && y < H - 1; y++) { const i = idx(x, y, z), b = world[i]; if (b && b !== T.WATER) world[i] = 0; }
      try { markDirty(x, z); } catch (_) {} cols++; }
    const sv = sites().find(q => q.k === 'S'); if (sv) sv.a = null; U.built = cols; U.peak = PK; U.g0 = g0; return cols; }
  U.buildSpawn = buildSpawn;
  // ---------- block work (all budgeted) ----------
  function put(x, y, z, v, how) { if (y < 2 || y >= H - 1) return false; if (protXZ(x, z)) { U.prot++; return false; } if (mine(x, y, z)) { U.blocked++; return false; }
    const old = gb(x, y, z); if (old === v) return false;
    if (how === 'cool') { if (old !== T.LAVA && old !== T.MAGMA) return false; }
    else if (how === 'rock') { if (soft(old) || old === T.WATER || old === T.LAVA) return false; if (G.__NAT && !__NAT[old] && old !== T.MAGMA && old !== T.BASALT && old !== T.BLACKSTONE) return false; }
    else if (how === 'air') { if (old !== T.LAVA) return false; }
    else { if (!(soft(old) || old === T.LAVA)) { U.blocked++; return false; } }
    try { setB(x, y, z, v); } catch (e) { ERR('setB', e); return false; }
    try { if (inMap(x, y, z) && typeof placedSet !== 'undefined') placedSet.delete(idx(x, y, z)); } catch (_) {}   // eruption rock is natural ground, not your build
    return true; }
  // ---------- state ----------
  let E = null; const REST_T = {};
  const S = () => (E ? sites()[E.si] : null);
  function setPh(ph) { if (!E) return; E.ph = ph; E.pt = 0; U.ph = ph; U.phases.push(ph); if (U.phases.length > 40) U.phases.shift();
    try { if (ph === 'rumble') toast(E.blue ? 'The 115 sinks into the crater... the ground glows blue' : 'The ground is rumbling... the volcano is waking up');
      else if (ph === 'gush') toast(E.blue ? 'The volcano erupts BLUE...' : 'The volcano is erupting! Lava is pouring out - get to high ground!');
      else if (ph === 'cool') toast('The eruption is dying down. The lava is cooling.'); } catch (_) {} }
  function erupt(which, blue) { try { if (!live()) return false; const L = sites(); if (!L.length) return false; let s = null;
      if (which === 'spawn') s = L.find(q => q.k === 'S'); else if (typeof which === 'number') s = L[which]; else if (which && which.i !== undefined) s = L[which.i];
      if (!s) { const c = current.c229; s = c && c.__v1300 !== undefined ? L[c.__v1300] : nearest(P.x, P.z, 90); } if (!s) return false;
      if (E && !(blue && E.ph === 'cool')) return false; if (!blue && (REST_T[s.i] || 0) > 0) { try { toast('This volcano is still resting'); } catch (_) {} return false; }
      const a = anchor(s, true), keep = E ? E.lava.concat(E.fill) : []; E = {si: s.i, ph: '', pt: 0, t: 0, blue: !!blue, fronts: [], lava: [], fill: [], sunk: [], Q: [], qi: 0, lvl: a.vent, feedT: 0, acc: 0, coolI: 0, boomT: 2, nf: 0};
      if (keep.length) E.lava = keep; current.c242ever = 1; U.site = s.i; U.phases = []; U.maxReach = 0; U.lava = 0; U.steps = 0; setPh('rumble'); return true; } catch (e) { ERR('erupt', e); return false; } }
  U.erupt = erupt; U.state = () => E ? {si: E.si, ph: E.ph, pt: +E.pt.toFixed(2), t: +E.t.toFixed(1), blue: E.blue, fronts: E.fronts.length, lava: E.lava.length / 3, fill: E.fill.length / 3, q: E.Q.length - E.qi} : null;
  U.rest = REST_T;
  function q(x, y, z, v, how, list) { E.Q.push([x, y, z, v, how, list]); }
  function crater(s, a) { const out = []; for (let dx = -s.rc; dx <= s.rc; dx++) for (let dz = -s.rc; dz <= s.rc; dz++) { if (dx * dx + dz * dz > s.rc * s.rc) continue; const x = s.x + dx, z = s.z + dz, t = surf(x, z, a.vent + 3); if (gb(x, t, z) === T.LAVA && Math.abs(t - a.vent) <= 2) out.push([x, t, z]); } return out; }
  function enter(ph) { const s = S(), a = anchor(s);
    if (ph === 'sink') { E.cr = crater(s, a); E.sunkLv = 0; }
    if (ph === 'surge') { for (const [x, y, z] of E.sunk) q(x, y, z, T.LAVA, 'lava'); E.sunk = [];
      const R1 = s.br; for (let y = a.vent + 1; y <= a.rim - 1; y++) for (let dx = -R1; dx <= R1; dx++) for (let dz = -R1; dz <= R1; dz++) { if (dx * dx + dz * dz > R1 * R1) continue; q(s.x + dx, y, s.z + dz, T.LAVA, 'fill', 'fill'); } }
    if (ph === 'pour') { for (const sp of a.spill.slice(0, LOW() ? 3 : 5)) newFront(s, a, sp); } }
  function newFront(s, a, sp) { if (!sp) { const k = (E.nf++ * 2.39996) % 6.2832; sp = {a: k, x: Math.round(s.x + Math.sin(k) * (s.rc + 2)), z: Math.round(s.z + Math.cos(k) * (s.rc + 2)), y: a.rim}; if (Math.random() < 0.6) sp = a.spill[E.nf % a.spill.length]; }
    const MAXF = LOW() ? 6 : 12; if (E.fronts.length >= MAXF) return; const dx = Math.sign(Math.round(Math.sin(sp.a) * 2)), dz = Math.sign(Math.round(Math.cos(sp.a) * 2));
    E.fronts.push({x: sp.x, z: sp.z, y: surf(sp.x, sp.z, sp.y), dx, dz, n: 0, stuck: 0, w: Math.random() < 0.6 ? 2 : 1}); }
  function lavaAt(x, y, z, list) { if (put(x, y, z, T.LAVA)) { (list || E.lava).push(x, y, z); if (!list) U.lava++; return true; } return false; }
  function stepFront(f) { const s = S(); let best = null, bh = 1e9;
    for (const [dx, dz] of N8) { const nx = f.x + dx, nz = f.z + dz; if (protXZ(nx, nz)) { U.prot++; continue; } const t = surf(nx, nz, f.y), b = gb(nx, t, nz);
      const h = t + (b === T.LAVA ? 1.6 : 0) + Math.random() * 0.8 + ((dx * f.dx + dz * f.dz) < 0 ? 2.2 : 0) + (dx && dz ? 0.25 : 0); if (h < bh) { bh = h; best = [nx, nz, t, b, dx, dz]; } }
    if (!best) return false; const [nx, nz, t, b, dx, dz] = best; U.steps++;
    if (t > f.y + 1) { f.stuck++; if (lavaAt(f.x, f.y + 1, f.z)) f.y++; return f.stuck < 9; }   // walled in: it pools and rises
    if (b === T.WATER) { if (put(nx, t, nz, T.OBSIDIAN || T.STONE, 'rock') || setWaterRock(nx, t, nz)) U.quench++; steam(nx + .5, t + 1, nz + .5); return false; }
    f.dx = dx; f.dz = dz; f.x = nx; f.z = nz; f.y = t; f.n++; if (b !== T.LAVA) lavaAt(nx, t + 1, nz);
    for (const sgn of [1, -1]) { if (Math.random() >= (f.w > 1 ? 0.62 : 0.28)) continue; const sx = nx - dz * sgn, sz = nz + dx * sgn; if (protXZ(sx, sz)) continue; const st = surf(sx, sz, t), sb = gb(sx, st, sz); if (st <= t && sb !== T.WATER && sb !== T.LAVA) lavaAt(sx, st + 1, sz); }
    if (Math.random() < 0.035 && E.fronts.length < (LOW() ? 6 : 12)) E.fronts.push({x: nx, z: nz, y: t, dx: -dz || dx, dz: dx || dz, n: f.n, stuck: 0, w: 2});
    if (Math.random() < 0.06) try { if (G.__c237 && __c237.ignite) __c237.ignite(nx + 1.5, t + 1.02, nz + .5); } catch (_) {}
    const rr = Math.hypot(nx - s.x, nz - s.z); if (rr > U.maxReach) U.maxReach = Math.round(rr);
    return f.n < 260 && E.lava.length / 3 < (LOW() ? 2600 : 5200); }
  function setWaterRock(x, y, z) { try { if (protXZ(x, z) || mine(x, y, z)) return false; if (gb(x, y, z) !== T.WATER) return false; setB(x, y, z, T.OBSIDIAN || T.STONE); if (inMap(x, y, z)) placedSet.delete(idx(x, y, z)); return true; } catch (_) { return false; } }
  function work(dt) { if (!E) return; const s = S(), a = anchor(s), t0 = performance.now(), SL = LOW() ? 0.45 : 0.65, OPS = LOW() ? 10 : 22; let ops = 0;
    const tl = () => performance.now() - t0 < SL;
    // queued crater work
    while (E.qi < E.Q.length && ops < OPS && tl()) { const [x, y, z, v, how, list] = E.Q[E.qi++]; ops++;
      if (how === 'fill') { if (soft(gb(x, y, z))) lavaAt(x, y, z, E.fill); } else if (how === 'lava') { put(x, y, z, T.LAVA); } else put(x, y, z, v, how); }
    if (E.qi >= E.Q.length && E.Q.length) { E.Q = []; E.qi = 0; }
    // sink: the crater lake drains down 3 blocks
    if (E.ph === 'sink' && E.cr) { const want = Math.min(3, Math.floor(E.pt / DUR.sink * 3.6)); while (E.sunkLv < want) { E.sunkLv++; const lv = E.sunkLv;
        for (const c of E.cr) { const y = c[1] - lv + 1; q(c[0], y, c[2], 0, 'air'); E.sunk.push([c[0], y, c[2]]); if (soft(gb(c[0], y - 1, c[2])) || gb(c[0], y - 1, c[2]) === T.LAVA) continue; q(c[0], y - 1, c[2], T.LAVA, 'rock'); } } }
    // vents keep feeding new fronts; fronts step in a round robin
    const feeding = E.ph === 'pour' || E.ph === 'flood' || (E.ph === 'gush' && E.pt > 6);
    if (feeding && (E.feedT -= dt) <= 0) { E.feedT = E.ph === 'flood' ? 4 + Math.random() * 3 : 1.4 + Math.random(); newFront(s, a); }
    const rate = E.ph === 'cool' ? 0 : E.ph === 'flood' ? (LOW() ? 14 : 26) : feeding ? (LOW() ? 22 : 42) : 0;
    E.acc = Math.min(E.acc + dt * rate, OPS); let fi = 0;
    while (E.acc >= 1 && E.fronts.length && ops < OPS * 2 && tl()) { E.acc -= 1; ops++; const k = (E.rr = ((E.rr || 0) + 1) % E.fronts.length); const f = E.fronts[k]; if (!stepFront(f)) E.fronts.splice(k, 1); if (++fi > 64) break; }
    if (E.ph === 'cool') { E.fronts.length = 0;
      // cooling: lava -> magma crust -> basalt (obsidian beside water); crater fill drains back
      const n = E.lava.length / 3, stage = E.pt < DUR.cool * 0.45 ? 1 : 2, per = LOW() ? 8 : 16; let c = 0; if (stage === 2 && !E.st2) { E.st2 = 1; E.coolI = 0; }
      while (c < per && E.coolI < n && tl()) { const j = E.coolI++ * 3, x = E.lava[j], y = E.lava[j + 1], z = E.lava[j + 2]; c++;
        const b = gb(x, y, z); let wet = false; for (let k = 0; k < 4; k++) if (gb(x + N8[k][0], y, z + N8[k][1]) === T.WATER) wet = true;
        if (stage === 1 && b === T.LAVA) { if (put(x, y, z, wet ? (T.OBSIDIAN || T.STONE) : (T.MAGMA || T.STONE), 'cool')) U.cooled++; }
        else if (stage === 2 && (b === T.MAGMA || b === T.LAVA)) { if (put(x, y, z, wet ? (T.OBSIDIAN || T.STONE) : (Math.random() < 0.82 ? (T.BASALT || T.STONE) : (T.BLACKSTONE || T.STONE)), 'cool')) U.cooled++; } }
      if (E.fill.length && E.pt > 8) { for (let k2 = 0; k2 < 6 && E.fill.length; k2++) { const z = E.fill.pop(), y = E.fill.pop(), x = E.fill.pop(); put(x, y, z, 0, 'air'); } } }
    U.fronts = E.fronts.length; }
  // ---------- sound: WebAudio only, all distance-attenuated ----------
  let AU = null;
  function mkAudio() { try { if (typeof AC === 'undefined' || !AC || AC.state !== 'running') return null; const out = (typeof master !== 'undefined' && master) ? master : AC.destination;
      const sr = AC.sampleRate, nb = AC.createBuffer(1, sr * 4 | 0, sr), wb = AC.createBuffer(1, sr * 2 | 0, sr), c1 = nb.getChannelData(0), c2 = wb.getChannelData(0); let l = 0;
      for (let i = 0; i < c1.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; c1[i] = l * 3.5; } for (let i = 0; i < c2.length; i++) c2[i] = Math.random() * 2 - 1;
      const src = (b) => { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; }, G0 = AC.createGain(); G0.gain.value = 0; G0.connect(out);
      const rum = src(nb), rlp = AC.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 70; rlp.Q.value = 0.9; const rg = AC.createGain(); rg.gain.value = 0; rum.connect(rlp); rlp.connect(rg); rg.connect(G0);
      const roar = src(wb), bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 240; bp.Q.value = 0.55; const olp = AC.createBiquadFilter(); olp.type = 'lowpass'; olp.frequency.value = 900; const og = AC.createGain(); og.gain.value = 0; roar.connect(bp); bp.connect(olp); olp.connect(og); og.connect(G0);
      const gur = src(nb), gbp = AC.createBiquadFilter(); gbp.type = 'bandpass'; gbp.frequency.value = 420; gbp.Q.value = 4; const gg = AC.createGain(); gg.gain.value = 0; gur.connect(gbp); gbp.connect(gg); gg.connect(G0);
      return {G0, rg, og, olp, gg, gbp, out, srcs: [rum, roar, gur]}; } catch (e) { ERR('au', e); return null; } }
  function boomAt(v) { try { if (!AU || v < 0.01) return; const t = AC.currentTime + 0.02, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(72, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.connect(g); g.connect(AU.out); o.start(t); o.stop(t + 2.3); U.booms++; } catch (e) { ERR('boom', e); } }
  const PHK = {rumble: [0.55, 0, 0.1], sink: [0.75, 0.05, 0.45], pause: [1, 0, 0.2], surge: [1, 0.7, 0.6], gush: [1, 1, 0.8], pour: [0.85, 0.75, 0.9], flood: [0.55, 0.35, 0.7], cool: [0.2, 0.05, 0.25]};
  function sound(dt, d) { const k = E && PHK[E.ph], att = Math.pow(Math.max(0, 1 - d / 560), 1.6);
    if (!k || att <= 0) { if (AU) AU.G0.gain.setTargetAtTime(0, AC.currentTime, 0.6); return; } if (!AU) AU = mkAudio(); if (!AU) return; const t = AC.currentTime, fade = E.ph === 'cool' ? Math.max(0, 1 - E.pt / DUR.cool) : 1;
    AU.G0.gain.setTargetAtTime(0.24 * att * fade, t, 0.5); AU.rg.gain.setTargetAtTime(k[0], t, 0.8); AU.og.gain.setTargetAtTime(k[1] * 0.55, t, 0.6); AU.olp.frequency.setTargetAtTime(300 + 800 * Math.max(0, 1 - d / 300), t, 0.5);
    AU.gg.gain.setTargetAtTime(k[2] * (0.25 + 0.75 * Math.random()), t, 0.08); AU.gbp.frequency.setTargetAtTime(300 + Math.random() * 380, t, 0.1);
    if ((E.ph === 'surge' || E.ph === 'gush' || E.ph === 'pour') && (E.boomT -= dt) <= 0) { E.boomT = 2.5 + Math.random() * 3.5; boomAt(0.2 * att); } }
  // ---------- visuals: crater lava surface, lava jet, spray, black mushroom ash cloud ----------
  let FX = null; const TMPC = new THREE.Color();
  function lavaTex(blue) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), im = g.createImageData(64, 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const n = 0.5 + 0.25 * Math.sin(x * 0.39 + Math.sin(y * 0.21) * 3) + 0.25 * Math.sin(y * 0.33 + Math.cos(x * 0.17) * 2.5), cr = Math.abs(Math.sin(x * 0.23 + y * 0.31) * Math.cos(x * 0.13 - y * 0.27));
      const hot = Math.min(1, Math.max(0, n * 1.2 - cr * 0.55)), o = (y * 64 + x) * 4;
      if (blue) { im.data[o] = 30 + 90 * hot; im.data[o + 1] = 120 + 120 * hot; im.data[o + 2] = 220 + 35 * hot; } else { im.data[o] = 150 + 105 * hot; im.data[o + 1] = 30 + 190 * hot * hot; im.data[o + 2] = 10 + 60 * hot * hot * hot; } im.data[o + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function puffTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = k ? 13 : 0, x = 32 + Math.sin(a) * r, y = 32 + Math.cos(a) * r, rr = k ? 15 : 22, q = g.createRadialGradient(x, y, 0, x, y, rr);
      q.addColorStop(0, 'rgba(255,255,255,0.55)'); q.addColorStop(0.6, 'rgba(235,235,235,0.3)'); q.addColorStop(1, 'rgba(220,220,220,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
    return new THREE.CanvasTexture(c); }
  function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,200,120,0.95)'); q.addColorStop(0.45, 'rgba(255,110,20,0.5)'); q.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function mkFx() { const g = new THREE.Group(); g.name = 'v1300Volcano'; g.userData.__dcR = 1e9; g.userData.__dcK = 1; scene.add(g); const lt = lavaTex(false), lb = lavaTex(true);
    const discM = new THREE.MeshBasicMaterial({map: lt, fog: true}), disc = new THREE.Mesh(new THREE.CircleGeometry(1, 28), discM); disc.rotation.x = -Math.PI / 2; disc.frustumCulled = false; g.add(disc);
    const jg = new THREE.CylinderGeometry(0.75, 1, 1, 16, 6, true); jg.translate(0, 0.5, 0); const jt = lt.clone(); jt.needsUpdate = true; jt.repeat.set(2, 3); const jM = new THREE.MeshBasicMaterial({map: jt, side: THREE.DoubleSide, fog: true}); const jet = new THREE.Mesh(jg, jM); jet.frustumCulled = false; g.add(jet);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); g.add(glow);
    const NS = LOW() ? 110 : 260, SP = new Float32Array(NS * 3), SV = new Float32Array(NS * 4), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(SP, 3)); for (let i = 0; i < NS; i++) SP[i * 3 + 1] = -999;
    const spray = new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffa040, size: LOW() ? 1.1 : 0.85, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); spray.frustumCulled = false; g.add(spray);
    const NA = LOW() ? 110 : 220, AP = new Float32Array(NA * 3), AV = new Float32Array(NA * 3), AS = new Float32Array(NA), AA = new Float32Array(NA), AG = new Float32Array(NA), AL = new Float32Array(NA * 3), ag = new THREE.BufferGeometry();
    for (let i = 0; i < NA; i++) AP[i * 3 + 1] = -999; ag.setAttribute('position', new THREE.BufferAttribute(AP, 3)); ag.setAttribute('aSize', new THREE.BufferAttribute(AS, 1)); ag.setAttribute('aAlpha', new THREE.BufferAttribute(AA, 1)); ag.setAttribute('aGlow', new THREE.BufferAttribute(AG, 1));
    const aM = new THREE.ShaderMaterial({uniforms: {map: {value: puffTex()}, uScale: {value: 400}, uCol: {value: new THREE.Color(0.075, 0.07, 0.068)}, uGlow: {value: new THREE.Color(0.85, 0.32, 0.08)}},
      vertexShader: 'attribute float aSize; attribute float aAlpha; attribute float aGlow; uniform float uScale; varying float vA; varying float vG; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 900.0); gl_Position = projectionMatrix * mv; vA = aAlpha; vG = aGlow; }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 uCol; uniform vec3 uGlow; varying float vA; varying float vG; void main(){ vec4 t = texture2D(map, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; vec3 c = mix(uCol * (0.7 + 0.8 * t.r), uGlow, vG); gl_FragColor = vec4(c, min(1.0, a * 1.6)); }',
      transparent: true, depthWrite: false});
    const ash = new THREE.Points(ag, aM); ash.frustumCulled = false; g.add(ash);
    return {g, disc, discM, jet, jM, jt, lt, lb, glow, spray, SP, SV, sg, NS, ash, AP, AV, AS, AA, AG, AL, ag, NA, aM, emitA: 0}; }
  function fxFrame(dt, s, a) { if (!FX) FX = mkFx(); const f = FX; f.g.visible = true; const ph = E.ph, pt = E.pt, blue = E.blue, vx = a.x, vz = a.z, vy = a.vent + 1, rim = a.rim + 1;
    f.discM.map = blue ? f.lb : f.lt; f.jM.map = blue ? f.lb : f.jt; f.lt.offset.x += dt * 0.03; f.jt.offset.y -= dt * 1.6; f.lb.offset.y -= dt * 1.2; f.aM.uniforms.uGlow.value.setRGB(blue ? 0.2 : 0.85, blue ? 0.65 : 0.32, blue ? 1 : 0.08);
    // crater surface: sinks, pauses (bubbling), surges up to the brim
    let dy = vy + 0.04, dr = s.rc + 0.6; if (ph === 'sink') dy = vy + 0.04 - 3 * Math.min(1, pt / DUR.sink); else if (ph === 'pause') dy = vy - 2.96 + Math.sin(pt * 9) * 0.12; else if (ph === 'surge') dy = vy - 2.96 + (rim - vy + 2.9) * Math.min(1, Math.pow(pt / DUR.surge, 0.7)); else if (ph === 'gush' || ph === 'pour') dy = rim - 0.1 + Math.sin(pt * 3) * 0.08; else if (ph === 'flood') dy = rim - 0.4; else if (ph === 'cool') dy = Math.max(vy + 0.04, rim - 0.4 - pt * 0.05);
    if (dy > vy + 0.5) dr = s.rc + 0.6 + (s.br - s.rc) * Math.min(1, (dy - vy) / Math.max(1, rim - vy));
    f.disc.visible = ph !== 'rumble'; f.disc.position.set(vx, dy, vz); f.disc.scale.set(dr, dr, 1);
    // the jet: thick upward gush of lava, strongest in gush, dropping in pour, a bubbling fountain in flood
    let jh = 0; const JMAX = (s.k === 'S' ? 40 : 26) * (LOW() ? 0.8 : 1);
    if (ph === 'surge') jh = JMAX * 0.35 * Math.pow(pt / DUR.surge, 2); else if (ph === 'gush') jh = JMAX * (0.55 + 0.45 * Math.min(1, pt / 3)) * (0.9 + 0.1 * Math.sin(pt * 7)); else if (ph === 'pour') jh = JMAX * (0.8 - 0.55 * pt / DUR.pour) * (0.9 + 0.1 * Math.sin(pt * 6)); else if (ph === 'flood') jh = 4 + 2 * Math.sin(pt * 2.3);
    const jr = Math.min(4.6, Math.max(2.2, s.br * 0.46)) * (ph === 'flood' ? 0.6 : 1); f.jet.visible = jh > 0.3; f.jet.position.set(vx, dy - 0.2, vz); f.jet.scale.set(jr, Math.max(0.3, jh), jr);
    f.glow.position.set(vx, dy + 2 + jh * 0.6, vz); const gs = 8 + jh * 0.6 + (ph === 'cool' ? -pt * 0.03 : 0); f.glow.scale.set(gs, gs * 1.2, 1); f.glow.material.opacity = ph === 'rumble' ? 0.3 * pt / DUR.rumble : ph === 'cool' ? Math.max(0, 0.6 - pt / DUR.cool) : 0.42 + 0.1 * Math.sin(pt * 5); f.glow.material.color.setHex(blue ? 0x70d0ff : 0xffb070);
    // spray falls back round the jet (no bombs)
    const {SP, SV} = f, sr = jh > 1 ? (ph === 'flood' ? 3 : 14) : 0; f.spray.material.color.setHex(blue ? 0x60d8ff : 0xffa040);
    for (let i = 0; i < f.NS; i++) { const b = i * 3, v = i * 4; if (SV[v + 3] > 0) { SV[v + 3] -= dt; SV[v + 1] -= 14 * dt; SP[b] += SV[v] * dt; SP[b + 1] += SV[v + 1] * dt; SP[b + 2] += SV[v + 2] * dt; if (SV[v + 3] <= 0 || SP[b + 1] < vy - 1) { SV[v + 3] = 0; SP[b + 1] = -999; } }
      else if (sr && Math.random() < dt * sr) { const a2 = Math.random() * 6.283, rr = Math.random() * jr * 0.8; SP[b] = vx + Math.sin(a2) * rr; SP[b + 1] = dy + jh * (0.75 + Math.random() * 0.25); SP[b + 2] = vz + Math.cos(a2) * rr; const out = 1 + Math.random() * 3.2; SV[v] = Math.sin(a2) * out; SV[v + 1] = 2 + Math.random() * 6; SV[v + 2] = Math.cos(a2) * out; SV[v + 3] = 1.2 + Math.random() * 1.6; } }
    f.sg.attributes.position.needsUpdate = true;
    // ash: a stem that rises from the vent and spreads into a black mushroom cap, lit orange from below
    const CH = s.k === 'S' ? 78 : 58, top = rim + CH; let rate = 0; if (ph === 'surge') rate = 5; else if (ph === 'gush') rate = 11; else if (ph === 'pour') rate = 8; else if (ph === 'flood') rate = 2.5; if (LOW()) rate *= 0.55;
    f.emitA += dt * rate; const {AP, AV, AS, AA, AG, AL} = f, w = 0.6 + ((typeof weather !== 'undefined' && weather.wind) || 0.3);
    for (let i = 0; i < f.NA; i++) { const b = i * 3; if (AL[b + 1] > 0) { AL[b] += dt; const age = AL[b], life = AL[b + 1], y = AP[b + 1], hk = Math.min(1, Math.max(0, (y - rim) / CH));
        if (y < top - 6 && AL[b + 2] < 0.5) { AV[b + 1] += (1.5 - AV[b + 1] * 0.08) * dt; const k1 = Math.exp(-2.4 * dt); AV[b] *= k1; AV[b + 2] *= k1; } else { AL[b + 2] = 1; AV[b + 1] *= Math.exp(-8 * dt); const dx = AP[b] - vx, dz = AP[b + 2] - vz, dl = Math.hypot(dx, dz) || 1; AV[b] += dx / dl * 4 * dt; AV[b + 2] += dz / dl * 4 * dt; const k2 = Math.exp(-0.6 * dt); AV[b] *= k2; AV[b + 2] *= k2; }
        AP[b] += (AV[b] + w * 0.8) * dt; AP[b + 1] += AV[b + 1] * dt; AP[b + 2] += (AV[b + 2] + w * 0.3) * dt;
        AS[i] = (7 + 8 * hk + (AL[b + 2] ? 6 + age * 0.7 : 0)) * (s.k === 'S' ? 1.25 : 1); AA[i] = Math.min(1, age * 2) * Math.min(1, (life - age) / 5) * 0.95; AG[i] = Math.max(0, 1 - (y - rim) / 16) * (ph === 'cool' ? 0.2 : 0.9);
        if (age >= life) { AL[b + 1] = 0; AP[b + 1] = -999; AA[i] = 0; } }
      else if (f.emitA >= 1) { f.emitA -= 1; const a2 = Math.random() * 6.283, rr = Math.random() * jr; AP[b] = vx + Math.sin(a2) * rr; AP[b + 1] = rim + 1 + Math.random() * 3; AP[b + 2] = vz + Math.cos(a2) * rr;
        AV[b] = Math.sin(a2) * 0.6; AV[b + 1] = (ph === 'flood' ? 5 : 11) + Math.random() * 6; AV[b + 2] = Math.cos(a2) * 0.6; AL[b] = 0; AL[b + 1] = (ph === 'flood' ? 12 : 18) + Math.random() * 7; AL[b + 2] = 0; } }
    if (f.emitA > 3) f.emitA = 3;
    f.ag.attributes.position.needsUpdate = true; f.ag.attributes.aSize.needsUpdate = true; f.ag.attributes.aAlpha.needsUpdate = true; f.ag.attributes.aGlow.needsUpdate = true;
    try { const hh = renderer.domElement.height || 720; f.aM.uniforms.uScale.value = hh / (2 * Math.tan((camera.fov || 70) * Math.PI / 360)); } catch (_) {} }
  function steam(x, y, z) { try { if (typeof burst === 'function') burst(x, y, z, 0xdddddd, LOW() ? 4 : 8, 0.8); } catch (_) {} }
  // ---------- the frame ----------
  function frame(dt, raw) { const t0 = performance.now(); if (!E || !live() || !started) { if (FX) FX.g.visible = false; if (AU) try { AU.G0.gain.setTargetAtTime(0, AC.currentTime, 0.4); } catch (_) {} return; }
    dt = Math.min(0.1, dt) * (raw ? 1 : (U.speed == null ? 1 : U.speed)); if (dt <= 0) return; const s = S(), a = anchor(s); E.pt += dt; E.t += dt;
    if (E.ph !== 'rest' && E.pt >= DUR[E.ph]) { const n = ORDER[ORDER.indexOf(E.ph) + 1]; if (n) { setPh(n); enter(n); } else { REST_T[s.i] = REST; E = null; U.ph = 'idle'; U.site = -1; if (FX) FX.g.visible = false; return; } }
    work(dt); const d = Math.hypot(P.x - a.x, P.z - a.z);
    // subtle shake: tiny, distance-scaled, never above SHAKE_CAP
    const sk = {rumble: 0.35, sink: 0.5, pause: 0.6, surge: 0.9, gush: 1, pour: 0.8, flood: 0.4, cool: 0.1}[E.ph] || 0, amp = Math.min(SHAKE_CAP, SHAKE_CAP * sk * Math.pow(Math.max(0, 1 - d / 260), 2));
    if (amp > 0.002) { try { if (shakeAmp <= SHAKE_CAP + 1e-6) { shakeAmp = amp; shakeT = Math.max(shakeT, 0.25); } else shake(0.25, amp); } catch (_) { try { shake(0.25, amp); } catch (__) {} } if (amp > U.shakeMax) U.shakeMax = amp; }
    try { sound(dt, d); } catch (e) { ERR('snd', e); } try { fxFrame(dt, s, a); } catch (e) { ERR('fx', e); }
    const ms = performance.now() - t0; U.ms = U.ms * 0.95 + ms * 0.05; if (ms > U.msMax) U.msMax = ms; U.frames++; }
  U.tick = dt => { try { frame(dt, true); } catch (e) { ERR('tick', e); } };
  try { const us = updateSky; updateSky = function (dt) { const r = us.apply(this, arguments); try { frame(Math.min(0.1, +dt || 0.016)); } catch (e) { ERR('fr', e); } return r; }; } catch (e) { ERR('sky', e); }
  // ---------- housekeeping: rest timers, current.c229 = the nearest real crater (C244 / C279 / C229 read it), Ben Glencraft once ----------
  let idleArr = null; U.idleAt = () => idleArr;
  setInterval(() => { try { for (const k in REST_T) { REST_T[k] -= 1; if (REST_T[k] <= 0) delete REST_T[k]; } if (!live() || !started) { U.on = 0; return; } U.on = 1; if (!sites().length) return;
      if (current.c229 && current.c229.__v1300 === undefined && !current.c229legacy && !sites().some(q => Math.hypot(q.x + .5 - current.c229[0], q.z + .5 - current.c229[2]) < 3)) { current.c229legacy = current.c229.slice ? current.c229.slice(0, 4) : current.c229; U.legacy = 1; }
      const s = E ? S() : nearest(P.x, P.z, 1e9); if (!s) return; const a = anchor(s);
      if (!current.c229 || current.c229.__v1300 !== s.i || current.c229[1] !== a.arr[1]) { const arr = a.arr.slice(); Object.defineProperty(arr, '__v1300', {value: s.i, enumerable: false}); current.c229 = arr; }
      const near = Math.hypot(P.x - s.x, P.z - s.z) < 230 ? s : null; if (!near) idleArr = null; else if (!idleArr || idleArr.__v1300 !== near.i || idleArr[1] !== a.vent + 1) { idleArr = [a.x, a.vent + 1, a.z, 0]; Object.defineProperty(idleArr, '__v1300', {value: near.i, enumerable: false}); }
      if (!current.v1300sb && (W === 864 || W === 1728) && D === W && marked() && !(G.__c341 && __c341.busy) && !(typeof DIM !== 'undefined' && DIM.busy)) { current.v1300sb = 1; buildSpawn(); } } catch (e) { ERR('iv', e); } }, 1000);
  // ---------- shooting any crater sets it off ----------
  function hits(o, d) { const L = sites().filter(s => Math.hypot(s.x - o.x, s.z - o.z) < 260); if (!L.length) return null;
    for (let t = 1; t < 220; t += 0.5) { const x = o.x + d[0] * t, y = o.y + d[1] * t, z = o.z + d[2] * t, bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z), b = gb(bx, by, bz); let inside = false;
      for (const s of L) { const a = anchor(s), hd = Math.hypot(x - a.x, z - a.z), tr = Math.max(14, s.rc * 2.6, s.r * 0.45); if (hd < tr && y < a.rimMax + 4 && y > a.base - 6) { inside = true; if ((b && !soft(b)) || hd < s.rc + 1) return s; } }
      if (!inside && b && !soft(b) && b !== T.WATER) return null; } return null; }
  U.hits = (o, d) => { const s = hits(o, d); return s ? s.i : -1; };
  try { const fg = fireGun; fireGun = function () { const r = fg.apply(this, arguments); try { if (live()) { const s = hits({x: P.x, y: P.y + 1.62, z: P.z}, lookDir()); if (s && erupt(s.i)) U.shot = (U.shot || 0) + 1; } } catch (e) { ERR('hit', e); } return r; }; } catch (e) { ERR('fg', e); }
  // ---------- saves ----------
  const pack = a => a.slice(0, 18000);
  try { const se = serialize; serialize = function () { const d = se.apply(this, arguments); try { if (d && !DIM.cur && current) { d.v1300 = {v: 1, sb: current.v1300sb ? 1 : 0, rest: Object.assign({}, REST_T), E: E ? {si: E.si, ph: E.ph, pt: E.pt, blue: E.blue, lava: pack(E.lava), fill: pack(E.fill)} : null};
          if (current.c229legacy) d.c229legacy = current.c229legacy; } } catch (e) { ERR('ser', e); } return d; }; } catch (e) { ERR('ser0', e); }
  try { const ap = applySave; applySave = function (d) { const r = ap.apply(this, arguments); try { if (d && !d.dim && current) { const v = d.v1300; current.v1300sb = v && v.sb ? 1 : 0; for (const k in REST_T) delete REST_T[k]; if (v && v.rest) Object.assign(REST_T, v.rest);
          if (d.c229legacy) current.c229legacy = d.c229legacy; E = null; if (v && v.E && sites()[v.E.si]) { E = {si: v.E.si, ph: 'cool', pt: v.E.ph === 'cool' ? v.E.pt : 0, t: 0, blue: !!v.E.blue, fronts: [], lava: v.E.lava || [], fill: v.E.fill || [], sunk: [], Q: [], qi: 0, acc: 0, coolI: 0, boomT: 9, nf: 0, feedT: 0}; U.ph = 'cool'; } } } catch (e) { ERR('ap', e); } return r; }; } catch (e) { ERR('ap0', e); }
  try { const ew = enterWorld; enterWorld = function (save) { try { E = null; U.ph = 'idle'; for (const k in REST_T) delete REST_T[k]; if (SITES) for (const s of SITES) s.a = null; idleArr = null; if (!save && current) { current.v1300sb = 0; current.c229legacy = null; } } catch (_) {} return ew.apply(this, arguments); }; } catch (e) { ERR('ew', e); }
})(typeof window !== 'undefined' ? window : this);

/* GLX-V1307 (v1.2.107): the held map is drawn from the real world, not the old
   C341/C345 height-only UK chart. C345.ukRows now samples world[] inside the
   864 official map (rivers, spawn village, nation blocks, volcanic highlands)
   and the live streamed ground functions past it, once per seed. No per-frame
   cost: the existing 6 ms / 60 ms bake is kept and the sheet is cached. */
(function v1307() {
  const U = window.__v1307 = {err: null, n: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  U.sample = function (x, z) {
    try {
      const e = window.__c320;
      if (window.__c345 && __c345.ukCol) return __c345.ukCol(e, x, z);
    } catch (er) { ERR('sample', er); }
    return null;
  };
  try {
    const g0 = generate;
    generate = function () {
      if (window.__glenLoad && __glenLoad.skipPost && __glenLoad.skipPost(59)) return g0.apply(this, arguments);
      const r = g0.apply(this, arguments);
      try {
        const uk = window.__c345 && __c345.uk;
        if (uk) { uk.done = 0; uk.row = 0; uk.k = ''; }
        U.n++;
      } catch (er) { ERR('gen', er); }
      { if (window.__glenLoad && __glenLoad.markPost) __glenLoad.markPost(59); return r; }
    };
  } catch (e) { ERR('hook', e); }
})();

/* GLX-V1308 (v1.2.108): new/reset Highlands worlds are 2x scale (W=1728, K=600)
   so walking Scotland takes twice as many blocks between real landmarks. Same
   geographic window (LAT0/LON0 unchanged). Official tests and old 864 saves
   keep K=300 and the old footprint. Terrain on the scaled map is shaped to
   the t1291/t1292 refs: Great Glen and sea lochs, jagged snowy highlands,
   steeper coastal cliffs, denser pine woods, spawn on Loch Ness, Ben Glencraft
   beside the glen. Held-map bake stays lazy and once per seed. */
(function v1308() {
  const U = window.__v1308 = {err: null, want: 0, s: 1, w: 864, k: 300};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  const BASE_W = 864, BASE_K = 300, SCALE = 2, NEW_W = BASE_W * SCALE, NEW_K = BASE_K * SCALE;
  const BASE_H = 80 + (typeof DEEP === 'number' ? DEEP : 10), NEW_H = 128;
  const isScaled = () => { try { return W === NEW_W && D === NEW_W; } catch (_) { return false; } };
  U.isScaled = isScaled;
  const hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
    return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - w) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * w; };
  const fbm = (x, z) => (vn(x, z) * 0.55 + vn(x * 2.1 + 5.2, z * 2.1 - 3.1) * 0.3 + vn(x * 4.3 - 7.7, z * 4.3 + 1.9) * 0.15);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const ss = t => t * t * (3 - 2 * t);
  /* Musgrave ridged multifractal, 4 octaves. vn is 0..1 value noise. */
  const ridgedMF = (x, z) => {
    let sum = 0, amp = 0.5, freq = 1, w = 1, tot = 0;
    for (let o = 0; o < 4; o++) {
      let r = 1 - Math.abs(2 * vn(x * freq, z * freq) - 1);
      r = r * r * w;
      sum += r * amp; tot += amp;
      w = r * 0.9 + 0.1;
      freq *= 2.07; amp *= 0.48;
    }
    return tot ? sum / tot : 0;
  };

  /* major water: Great Glen / Loch Ness, west-coast sea lochs, a few inland lochs.
     half-width in km, bed height above sea (negative = underwater). */
  const WAYS = [
    [56.70, -5.30, 56.82, -5.11, 1.4, -5], [56.82, -5.11, 56.97, -4.92, 1.0, -5],
    [56.97, -4.92, 57.07, -4.78, 0.9, -5], [57.07, -4.78, 57.15, -4.67, 0.6, -4],
    [57.15, -4.67, 57.25, -4.52, 1.25, -6], [57.25, -4.52, 57.35, -4.38, 1.3, -6],
    [57.35, -4.38, 57.42, -4.31, 1.15, -6], [57.42, -4.31, 57.48, -4.22, 0.4, -3],
    [57.29, -5.80, 57.54, -5.50, 1.5, -5], [57.42, -5.82, 57.55, -5.58, 1.1, -5],
    [57.55, -5.85, 57.72, -5.60, 1.3, -5], [57.15, -5.72, 57.28, -5.28, 1.2, -5],
    [56.85, -5.55, 57.05, -5.22, 1.3, -5], [56.62, -5.47, 56.85, -5.12, 1.6, -5],
    [56.78, -5.16, 56.82, -4.95, 0.7, -4], [56.48, -5.42, 56.65, -5.08, 1.4, -5],
    [56.20, -5.60, 56.15, -4.90, 2.0, -5], [56.95, -5.80, 56.82, -5.42, 1.0, -5],
    [56.95, -4.55, 56.88, -4.15, 0.8, -4], [56.85, -4.38, 56.72, -4.15, 0.8, -4],
    [57.63, -5.50, 57.70, -5.00, 1.1, -5], [58.05, -4.85, 58.12, -4.40, 1.0, -4]
  ];
  let WAYS_BOX = null;
  function waysBox() {
    if (WAYS_BOX) return WAYS_BOX;
    let a=1e9,b=-1e9,c=1e9,d=-1e9;
    for (let i = 0; i < WAYS.length; i++) {
      const w = WAYS[i], pad = (w[4] || 1.6) / 100 + 0.15;
      a = Math.min(a, w[0] - pad, w[2] - pad);
      b = Math.max(b, w[0] + pad, w[2] + pad);
      c = Math.min(c, w[1] - pad, w[3] - pad);
      d = Math.max(d, w[1] + pad, w[3] + pad);
    }
    return (WAYS_BOX = [a, b, c, d]);
  }
  function waterBed(lat, lon) {
    if (!lat) return 0;
    const box = waysBox();
    if (lat < box[0] || lat > box[1] || lon < box[2] || lon > box[3]) return 0;
    let best = 0;
    const mLat = 111.32, mLon = 111.32 * Math.cos(lat * Math.PI / 180);
    for (let i = 0; i < WAYS.length; i++) {
      const a = WAYS[i], lat1 = a[0], lon1 = a[1], lat2 = a[2], lon2 = a[3], hw = a[4], bed = a[5];
      const ax = (lon1 - lon) * mLon, az = (lat1 - lat) * mLat, bx = (lon2 - lon) * mLon, bz = (lat2 - lat) * mLat;
      const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1e-8;
      let t = (-ax * dx - az * dz) / len2; if (t < 0) t = 0; else if (t > 1) t = 1;
      const d = Math.hypot(ax + dx * t, az + dz * t);
      if (d < hw) {
        const k = ss(1 - d / hw), g = bed * k;
        if (g < best) best = g;
      }
    }
    return best;
  }

  function applyProj() {
    const c = window.__c339; if (!c) return;
    if (isScaled()) { c.K = NEW_K; U.s = SCALE; U.w = NEW_W; U.k = NEW_K; }
    else { c.K = BASE_K; U.s = 1; U.w = (typeof W === 'number' ? W : BASE_W); U.k = BASE_K; }
    try { if (window.__c342 && __c342.resetVX) __c342.resetVX(); } catch (_) {}
    try { if (c.fresh) c.fresh(); } catch (_) {}
    if (isScaled()) placeBen();
  }
  U.applyProj = applyProj;

  function xzLL(lat, lon) {
    const c = window.__c339, K = c.K;
    return [Math.round((W >> 1) + (lon - c.LON0) * K * Math.cos(lat * Math.PI / 180)), Math.round((D >> 1) + (c.LAT0 - lat) * K)];
  }

  function placeBen() {
    try {
      const s = window.__v1300 && __v1300.SPAWN_V; if (!s) return;
      if (!isScaled()) {
        s.x = 480; s.z = 611; s.r = 56; s.h = 46; s.rc = 9;
        U.ben = [480, 611];
        return;
      }
      /* SE of Loch Ness, >= 160 from the east-shore spawn so the official
         "120 from spawn" relationship still holds, with the crater near the glen. */
      const [x, z] = xzLL(57.08, -4.00);
      s.x = x; s.z = z; s.r = 80; s.h = 46; s.rc = 12;
      U.ben = [x, z];
    } catch (e) { ERR('ben', e); }
  }
  U.placeBen = placeBen;

  function retargetSpawn() {
    if (!isScaled()) return null;
    const [x0, z0] = xzLL(57.31, -4.36);
    const okB = b => b === T.GRASS || b === T.HEATHER || b === T.DIRT || b === T.SAND || b === (T.GRAVEL || -1);
    const ok = (x, z) => {
      if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6) return false;
      const t = (typeof g9top === 'function') ? g9top(x, z) : 0;
      if (!t || t <= SEA) return false;
      const b = getB(x, t, z);
      return okB(b) && getB(x, t + 1, z) === T.AIR && getB(x, t + 2, z) === T.AIR;
    };
    let found = null;
    /* Stay on the east shore of Loch Ness; do not wander onto a peak face. */
    for (let dx = 0; dx < 36 && !found; dx += 2) for (let dz = -16; dz <= 16; dz += 2) {
      const x = x0 + dx, z = z0 + dz; if (ok(x, z)) { found = [x, z]; break; }
    }
    if (!found) for (let r = 2; r < 40 && !found; r += 2) for (let a = 0; a < 16; a++) {
      const x = Math.round(x0 + Math.cos(a / 16 * 6.283) * r), z = Math.round(z0 + Math.sin(a / 16 * 6.283) * r);
      if (ok(x, z)) { found = [x, z]; break; }
    }
    if (!found) return null;
    const t = g9top(found[0], found[1]);
    const sp = [found[0], t, found[1]];
    try { g9spawn = sp.slice(); } catch (_) {}
    try { if (window.__c101 && __c101.sp) { __c101.sp[0] = sp[0]; __c101.sp[1] = sp[1]; __c101.sp[2] = sp[2]; } } catch (_) {}
    U.spawn = sp.slice();
    return sp;
  }
  U.retargetSpawn = retargetSpawn;

  function resurfaceSnow() {
    /* Official scot snow is hi>0.5 && g>40. The scaled height boost pushes mid
       ridges over that line, so the held/top-down map reads as white snow blobs
       instead of green glens with snow only on high peaks (t1291/t1292 refs).
       Keep snow on the tallest peaks only; restore heather/grass below. */
    if (!isScaled() || !world) return 0;
    const SN = T.PACKSNOW || T.SNOW, HE = T.HEATHER || T.GRASS, GR = T.GRASS, DT = T.DIRT;
    const WH = (typeof H === 'number' ? H : 90);
    let n = 0;
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) {
      const base = x * WH * D + z;
      let y = WH - 2, b = 0;
      for (; y > SEA; y--) { b = world[base + y * D]; if (b) break; }
      if (b !== SN && b !== T.SNOW) continue;
      const g = y - SEA + 1;
      if (g > 52) continue;
      world[base + y * D] = g > 16 ? HE : GR;
      if (y > 1) {
        const u = world[base + (y - 1) * D];
        if (u === T.STONE || u === SN || u === T.SNOW) world[base + (y - 1) * D] = DT;
      }
      n++;
    }
    U.resnow = n; return n;
  }
  U.resurfaceSnow = resurfaceSnow;

  function morePines() {
    if (!isScaled() || !world) return 0;
    const LOG = T.PINELOG || T.LOG, LEAF = T.PINELEAVES || T.LEAVES;
    const HE = T.HEATHER || T.GRASS;
    const [sx, sz] = U.spawn ? [U.spawn[0], U.spawn[2]] : (g9spawn ? [g9spawn[0], g9spawn[2]] : [W >> 1, D >> 1]);
    const bx = U.ben ? U.ben[0] : -1e9, bz = U.ben ? U.ben[1] : -1e9;
    const tP = performance.now();
    let n = 0;
    const hasTop = typeof g9top === 'function';
    for (let x = 6; x < W - 6; x++) for (let z = 6; z < D - 6; z++) {
      const p = hs(x * 0.37 + 4.1, z * 0.91 - 2.2);
      if (p > 0.055) continue;
      if (Math.hypot(x - sx, z - sz) < 70 || Math.hypot(x - bx, z - bz) < 80) continue;
      let top = 0, b = 0;
      const base = x * H * D + z;
      if (hasTop) { top = g9top(x, z); b = top ? world[base + top * D] : 0; }
      else { for (let y = H - 2; y > SEA; y--) { b = world[base + y * D]; if (b) { top = y; break; } } }
      if (!top) continue;
      const g = top - SEA + 1;
      if (g < 3 || g > 28) continue;
      if (b !== T.GRASS && b !== HE) continue;
      if (top + 8 >= H - 1) continue;
      const pine = g < 22;
      const L = pine ? LOG : (T.BIRCHLOG || T.LOG), F = pine ? LEAF : (T.BIRCHLEAVES || T.LEAVES);
      const hgt = 4 + (hs(x, z) * 3 | 0);
      if (top + 1 + hgt + 2 >= H - 1) continue;
      for (let k = 0; k < hgt; k++) world[base + (top + 1 + k) * D] = L;
      for (let dy = hgt - 2; dy <= hgt + 1; dy++) {
        const r = pine ? Math.max(0, 2 - ((dy - hgt + 2) >> 1)) : (dy > hgt ? 1 : 2);
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) + Math.abs(dz) > r + 1 || (!dx && !dz && dy < hgt)) continue;
          const i = ((x + dx) * H + top + 1 + dy) * D + z + dz;
          if (!world[i]) world[i] = F;
        }
      }
      n++;
    }
    U.pines = n; U.pineMs = Math.round(performance.now() - tP); return n;
  }
  U.morePines = morePines;

  /* Memo for scaled hT (scot + finish each walk every column). */
  const HT_EMPTY = -32768;
  let htCache = null, htHi = null, htL = null, htKind = null, htJ = null, htCacheW = 0, htCacheH = 0;
  let htCacheK = 0;
  function htCacheReset() {
    htCache = null; htHi = null; htL = null; htKind = null; htCacheW = 0; htCacheH = 0;
    stReset();
  }
  /* solidTop scans from H-2; at H=128 a loch-shore column walks ~60 extra
     empty cells per call. Official updateMobs/herd hit this every frame and
     it showed up as ~40ms js95 spikes. Cache per column on 2× only. */
  let stC = null, stW = 0, stD = 0;
  function stReset() { stC = null; stW = 0; stD = 0; }
  function stAlloc() {
    if (!isScaled() || typeof W !== 'number') return;
    if (stC && stW === W && stD === D && stC.length === W * D) return;
    stC = new Int16Array(W * D).fill(-1); stW = W; stD = D;
  }
  function stInv(x, z) {
    if (!stC || x < 0 || z < 0 || x >= stW || z >= stD) return;
    stC[x * stD + z] = -1;
  }
  function htCacheAlloc() {
    if (!isScaled()) return;
    /* t1338: the cache is only valid for one projection; a call made before applyProj switched K
       (e.g. 300 -> 600 on 2x) used to poison it and halve the land (the 765,900 spawn variant) */
    const KK = (window.__c339 && __c339.K) || 0;
    if (htCache && htCacheW === W && htCacheH === H && htCache.length === W * D && htCacheK === KK) return;
    htCacheK = KK;
    const N = W * D;
    htCache = new Int16Array(N).fill(HT_EMPTY);
    htHi = new Int16Array(N);
    htL = new Int16Array(N);
    htKind = new Array(N);
    htJ = new Uint8Array(N);
    htCacheW = W; htCacheH = H;
  }
  /* Official generate already stops at column h, but the cave lattice is
     SY=H/4+1 and world.fill scales with H. New 2x creates generate at
     official BASE_H, then expand so scot can paint the tall peaks. */
  function expandWorldH(newH) {
    if (typeof H !== 'number' || newH === H || !world) return 0;
    const t0 = performance.now(), oldH = H, old = world;
    try { htCache = null; htHi = null; htL = null; htKind = null; htCacheW = 0; htCacheH = 0; } catch (_) {}
    const srcRow = oldH * D, dstRow = newH * D;
    let next;
    /* t1313: in-place grow. setWorldSize reserved a buffer big enough for
       newH, so move each x-slab up from the last one down (memmove) and zero
       the new top rows. Peak stays one 764 MB buffer instead of 537+764 MB. */
    if (old.byteOffset === 0 && old.buffer && old.buffer.byteLength >= W * newH * D * 2 && newH > oldH) {
      next = new Uint16Array(old.buffer, 0, W * newH * D);
      for (let x = W - 1; x >= 0; x--) { next.copyWithin(x * dstRow, x * srcRow, x * srcRow + srcRow); next.fill(0, x * dstRow + srcRow, x * dstRow + dstRow); }
      U.expandInPlace = 1;
    } else {
      try { next = new Uint16Array(W * newH * D); }
      catch (e) { ERR('expAlloc', e); U.expandFail = 1; U.hGen = oldH; U.hNow = oldH; return 0; }
      for (let x = 0; x < W; x++) next.set(old.subarray(x * srcRow, x * srcRow + srcRow), x * dstRow);
    }
    world = next; H = newH; htCacheReset();
    U.expandMs = Math.round(performance.now() - t0);
    U.hGen = oldH; U.hNow = newH;
    return U.expandMs;
  }
  U.expandWorldH = expandWorldH;
  function shrinkWorldH(newH) {
    if (typeof H !== 'number' || newH === H || !world) return 0;
    /* t1313: reuse the existing buffer (a zeroed view) instead of a second
       big array, so expandWorldH can later grow back in place. */
    const n = W * newH * D;
    if (newH < H && world.byteOffset === 0 && world.buffer && world.buffer.byteLength >= n * 2) { world = new Uint16Array(world.buffer, 0, n); world.fill(0); U.shrinkInPlace = 1; }
    else world = new Uint16Array(n);
    H = newH; htCacheReset();
    return newH;
  }

  /* ===== GLX-MC1327 (t1327): Minecraft 1.18+-style terrain for new twice-scale UK worlds =====
     Same method as the 1.18 noise router: three low-frequency 2D fields
       continentalness (how far inland; from the real UK land map, blurred, plus noise),
       erosion (low = rugged, high = flat; Highlands biased rugged),
       weirdness folded into peaks-and-valleys PV = 1-|3|w|-2|,
     feed Catmull-Rom offset splines (coast -> beach -> inland rise), erosion-scaled
     rolling hills, ridged mountains where erosion is low and PV high, PV valleys that
     carry rivers down to sea level, a soft (exponential) ceiling instead of a clamp,
     and a "jaggedness" amplitude used by scot for a 3D density band
     (density = (top - y)/J + noise3) so cliffs get ledges and overhangs.
     Only for worlds generated with this build (current.mc1327, saved with the world);
     older worlds keep their exact shape. */
  const MC = U.mc = {on: 0, ms: 0, cols: 0, carved: 0, g1340: !window.__noG1340T, g1356: !window.__noG1356T};
  /* t1356 (GLX-G1356T): new Minecraft-style 2x worlds get their full 128-block height back. The world is generated at the official
     90 rows and was meant to grow to 128 before the Scotland pass paints the tall peaks (865e4d9), but since GLX-LOAD1289 resumes
     the inner generator directly, the V1308 generate wrapper's grow step never runs, so every 2x world stayed 90 tall and the
     mountains were squashed under a 41-block cap. The buffer for 128 rows is already reserved (t1313), so growing in place costs
     no extra memory. Grow right before the Scotland pass (migrate or a direct scot call); loaded worlds and old saves keep their height. */
  U.preScot = function () { try {
      if (!MC.g1356 || U._expanded || !isScaled() || typeof H !== 'number' || H !== BASE_H || !world) return 0;
      if ((typeof DIM !== 'undefined' && DIM && DIM.cur) || !(typeof current !== 'undefined' && current && current.mc1327)) return 0;
      if (!(world.buffer && world.byteOffset === 0 && world.buffer.byteLength >= W * NEW_H * D * 2)) return 0;   // only the in-place grow (no second big array)
      const ms = expandWorldH(NEW_H); U._expanded = 1; U.g1356x = ms; try { dirtyAll = true; } catch (_) {} return 1;
    } catch (e) { ERR('preScot', e); return 0; } };
  MC.elig = () => { try { return isScaled() && typeof current !== 'undefined' && current && !!current.mc1327 && !(typeof DIM !== 'undefined' && DIM && DIM.cur); } catch (_) { return false; } };
  let mcPerm = null, mcSeed = null;
  const mcInit = () => { const sd = (typeof gSeed === 'number' && gSeed) || 7; if (mcPerm && mcSeed === sd) return; mcSeed = sd;
    const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i; let r = (Math.imul(sd, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
    for (let i = 255; i > 0; i--) { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; const j = r % (i + 1); const t = p[i]; p[i] = p[j]; p[j] = t; }
    mcPerm = new Uint8Array(512); for (let i = 0; i < 512; i++) mcPerm[i] = p[i & 255]; MC.grid = null; };
  const fd = t => t * t * t * (t * (t * 6 - 15) + 10), lp = (a, b, t) => a + (b - a) * t;
  const g2 = (h, x, z) => { switch (h & 7) { case 0: return x + z; case 1: return x - z; case 2: return -x + z; case 3: return -x - z; case 4: return x; case 5: return -x; case 6: return z; default: return -z; } };
  const n2 = (x, z) => { const P = mcPerm, X = Math.floor(x), Z = Math.floor(z), xf = x - X, zf = z - Z, xi = X & 255, zi = Z & 255, u = fd(xf), v = fd(zf);
    const a = P[xi] + zi, b = P[xi + 1] + zi;
    return lp(lp(g2(P[a], xf, zf), g2(P[b], xf - 1, zf), u), lp(g2(P[a + 1], xf, zf - 1), g2(P[b + 1], xf - 1, zf - 1), u), v) * 0.7; };
  const g3 = (h, x, y, z) => { const k = h & 15, u = k < 8 ? x : y, v = k < 4 ? y : (k === 12 || k === 14 ? x : z); return ((k & 1) ? -u : u) + ((k & 2) ? -v : v); };
  const n3 = (x, y, z) => { const P = mcPerm, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), xf = x - X, yf = y - Y, zf = z - Z, xi = X & 255, yi = Y & 255, zi = Z & 255, u = fd(xf), v = fd(yf), w = fd(zf);
    const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
    return lp(lp(lp(g3(P[AA], xf, yf, zf), g3(P[BA], xf - 1, yf, zf), u), lp(g3(P[AB], xf, yf - 1, zf), g3(P[BB], xf - 1, yf - 1, zf), u), v),
      lp(lp(g3(P[AA + 1], xf, yf, zf - 1), g3(P[BA + 1], xf - 1, yf, zf - 1), u), lp(g3(P[AB + 1], xf, yf - 1, zf - 1), g3(P[BB + 1], xf - 1, yf - 1, zf - 1), u), v), w); };
  const f2 = (x, z, o) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x + i * 17.3, z - i * 9.1); n += a; a *= 0.5; x *= 2.03; z *= 2.03; } return s / n * 1.6; };
  const rdg = (x, z) => { let s = 0, a = 1, w = 1, n = 0; for (let i = 0; i < 4; i++) { let v = 1 - Math.abs(n2(x, z) * 1.4); v = v < 0 ? 0 : v; v *= v; v *= w; w = Math.min(1, v * 1.6); s += v * a; n += a; a *= 0.5; x = x * 2.05 + 3.1; z = z * 2.05 - 1.7; } return s / n; };
  /* Catmull-Rom through spline points (smooth slopes, no flat steps at the knots) */
  const cr = (pts, t) => { const n = pts.length; if (t <= pts[0][0]) return pts[0][1]; if (t >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (t > pts[i + 1][0]) i++; const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], u = (t - p1[0]) / (p2[0] - p1[0]);
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * (p2[0] - p1[0]), m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * (p2[0] - p1[0]), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2; };
  const CONT = [[-0.05, 0], [0.04, 1.6], [0.14, 3.0], [0.35, 5.5], [0.65, 8], [1, 10]];
  /* coarse grid (every 4 blocks) for the three big fields, bilinear between */
  const GS = 4;
  function mcGrid() {
    mcInit(); const KK = (window.__c339 && __c339.K) || 0; if (MC.grid && MC.grid.W === W && MC.grid.seed === mcSeed && MC.grid.K === KK) return MC.grid;
    const t0 = performance.now(), gw = Math.ceil(W / GS) + 2, gd = Math.ceil(D / GS) + 2, C = new Float32Array(gw * gd), E = new Float32Array(gw * gd), Wd = new Float32Array(gw * gd), Mk = MC.g1340 ? new Float32Array(gw * gd) : null;
    const land = (window.__c341 && __c341.land) || (() => 1), R1 = 0.05, R2 = 0.14;
    for (let i = 0; i < gw; i++) for (let j = 0; j < gd; j++) { const x = i * GS, z = j * GS, ll = __c339.fll(x, z), la = ll[0], lo = ll[1], k = i * gd + j;
      let lb = 0; if (la) { const cs = 1 / Math.cos(la * Math.PI / 180); lb = land(la, lo) * 0.2;
        for (let a = 0; a < 8; a++) { const s = Math.sin(a * 0.785), c = Math.cos(a * 0.785); lb += land(la + s * R1, lo + c * R1 * cs) * 0.06 + land(la + s * R2, lo + c * R2 * cs) * 0.04; } }
      const fl = 56.0 + (lo + 4.7) * 0.38, hi = ss(cl((la - fl) * 2.2 + 0.5, 0, 1));
      C[k] = (lb - 0.5) * 2 + 0.1 * n2(x / 700 + 3, z / 700 - 8);
      E[k] = f2(x / 950 + 11, z / 950 - 3, 3) * 0.9 - 0.6 * hi + 0.2;
      Wd[k] = f2(x / 430 - 7, z / 430 + 5, 3) * 1.25; if (Mk) Mk[k] = la ? MC.mapAt(la, lo)[0] : 0; }
    /* t1340 (GLX-G1340): distance from every grid point to the nearest water (sea, official lochs/rivers with the same meander,
       PV river channels), chamfer transform in blocks. mcHeight eases the ground down to the water along this so valleys have
       Minecraft-style sloping, terraced sides instead of 30-block walls where a loch or the coast cuts a mountain. */
    let Vd = null;
    if (MC.g1340) { try { Vd = new Float32Array(gw * gd); const BIG = 1e6, Kk = KK || 600;
      for (let i = 0; i < gw; i++) for (let j = 0; j < gd; j++) { const x = i * GS, z = j * GS, k = i * gd + j, ll = __c339.fll(x, z), la = ll[0], lo = ll[1];
        let wet = !la || !land(la, lo);
        if (!wet) { const wx = 26 * n2(x / 110 + 1.7, z / 110 - 3.1) + 7 * n2(x / 31, z / 31 + 9), wz = 26 * n2(x / 110 - 5.2, z / 110 + 2.4) + 7 * n2(x / 31 - 4, z / 31);
          if (waterBed(la - wz / Kk, lo + wx / (Kk * Math.cos(la * Math.PI / 180))) < -0.5) wet = true;
          else { const pv = 1 - Math.abs(3 * Math.abs(Wd[k]) - 2); if (pv < -0.86 && C[k] > 0.05) wet = true; } }
        Vd[k] = wet ? 0 : BIG; }
      const A = GS, B = GS * 1.4142;
      for (let i = 0; i < gw; i++) for (let j = 0; j < gd; j++) { const k = i * gd + j; let v = Vd[k]; if (!v) continue;
        if (i > 0) { v = Math.min(v, Vd[k - gd] + A); if (j > 0) v = Math.min(v, Vd[k - gd - 1] + B); if (j < gd - 1) v = Math.min(v, Vd[k - gd + 1] + B); }
        if (j > 0) v = Math.min(v, Vd[k - 1] + A); Vd[k] = v; }
      for (let i = gw - 1; i >= 0; i--) for (let j = gd - 1; j >= 0; j--) { const k = i * gd + j; let v = Vd[k]; if (!v) continue;
        if (i < gw - 1) { v = Math.min(v, Vd[k + gd] + A); if (j > 0) v = Math.min(v, Vd[k + gd - 1] + B); if (j < gd - 1) v = Math.min(v, Vd[k + gd + 1] + B); }
        if (j < gd - 1) v = Math.min(v, Vd[k + 1] + A); Vd[k] = v; }
    } catch (e) { Vd = null; MC.vdErr = String(e).slice(0, 160); } }
    MC.grid = {W, seed: mcSeed, K: KK, gw, gd, C, E, Wd, Vd, Mk}; MC.gridMs = Math.round(performance.now() - t0); return MC.grid; }
  const gbl = (A, G, x, z) => { const fx = x / GS, fz = z / GS, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = i * G.gd + j;
    return (A[k] * (1 - a) + A[k + G.gd] * a) * (1 - b) + (A[k + 1] * (1 - a) + A[k + G.gd + 1] * a) * b; };
  /* returns [g (top above sea), jaggedness] for a land column */
  function mcHeight(x, z, hi, cap) {
    const capT = cap; if (MC.g1356 && cap > 41) cap = 41;   /* t1356: lowlands, hills and glens keep the shape tuned at 41; capT is the real ceiling */
    const G = mcGrid(), cont = gbl(G.C, G, x, z), e = gbl(G.E, G, x, z), w = gbl(G.Wd, G, x, z);
    const pv = 1 - Math.abs(3 * Math.abs(w) - 2), e01 = cl((e + 1) * 0.5, 0, 1), inl = ss(cl(cont / 0.3, 0, 1));
    let g = cr(CONT, cont);
    const hillAmp = (3 + cap * 0.36 * Math.pow(1 - e01, 1.5)) * (0.35 + 0.65 * inl);
    g += hillAmp * (0.5 * f2(x / 170 + 40, z / 170 - 20, 4) + 0.25);
    g += pv * cap * 0.12 * (1 - e01) * inl;
    const mM = ss(cl((0.4 - e) / 0.9, 0, 1)) * ss(cl((pv + 0.35) / 1.05, 0, 1)) * inl;
    let J = 1.2 * (1 - e01);
    if (mM > 0.01) { const qx = n2(x / 120 + 5, z / 120), qz = n2(x / 120 - 9, z / 120 + 4), r = rdg((x + 26 * qx) / 310 + 1.3, (z + 26 * qz) / 310 - 2.1);
      g += mM * r * cap * (0.5 + 0.45 * hi); J += mM * (2 + 7 * r); }
    /* t1338: Highland massifs - ranges of tall, jagged ridged peaks (snow above the snow line, grey stone faces), glens between */
    const mR = ss(cl((f2(x / 640 - 13, z / 640 + 21, 2) + 0.5) / 0.6, 0, 1));
    let mH = Math.pow(cl(hi, 0, 1), 1.1) * inl * mR;
    if (MC.g1340 && G.Mk) { const mk = ss(cl((gbl(G.Mk, G, x, z) - 0.12) / 0.5, 0, 1)); mH = inl * Math.max(mH * 0.4, mk * (0.75 + 0.25 * mR)); }   /* t1340: ranges where the painted map has mountains */
    if (mH > 0.02) { const qx = n2(x / 90 + 15, z / 90 - 2), qz = n2(x / 90 - 3, z / 90 + 11), r2 = rdg((x + 30 * qx) / 190 - 4.4, (z + 30 * qz) / 190 + 0.7);
      if (MC.g1340) g += mH * (cap * 1.05 * Math.pow(r2, 1.7) + cap * 0.16);   /* t1340: taller, sharper Highland peaks rising from the glens */
      if (MC.g1356 && capT > cap) g += mH * (capT - cap) * 1.1 * Math.pow(r2, 2.0);   /* t1356: the extra rows go to the ridge crests only, so peaks and aretes rise and the glens stay low */
      else g += mH * (cap * 0.7 * Math.pow(r2, 1.5) + cap * 0.2); J += mH * (1.5 + 6 * r2); }
    /* layered detail at several scales so slopes are not uniform 1-block step bands */
    g += 2.2 * n2(x / 48 - 9, z / 48 + 3) + 1.4 * n2(x / 21 + 2, z / 21 - 6) + 0.8 * n2(x / 9, z / 9) + 0.35 * n2(x / 4.3 + 7, z / 4.3);
    if (MC.g1340) {
      /* t1340: erosion gullies down the mountain flanks (inverted ridged noise, domain-warped) - only where the ground is already high */
      const mt = cl((g - 14) / 18, 0, 1);
      if (mt > 0) { const qx = n2(x / 40 + 7, z / 40 - 3), qz = n2(x / 40 - 2, z / 40 + 6), gr = 1 - Math.abs(n2((x + 14 * qx) / 26 - 1.2, (z + 14 * qz) / 26 + 3.4) * 1.45);
        g -= mt * 6.5 * Math.pow(cl(gr, 0, 1), 5); }
      /* broad PV valley floors (1.18 peaks-and-valleys): the land sinks gradually toward the river line, not only in an 8-block slot */
      const vv = ss(cl((-0.35 - pv) / 0.55, 0, 1)) * inl; if (vv > 0) g = g * (1 - 0.7 * vv) + 2.5 * vv * 0.7;
      J *= 0.5; if (J > 6) J = 6;
    }
    const rv = ss(cl((-0.8 - pv) / 0.16, 0, 1)) * ss(cl((cont - 0.02) / 0.12, 0, 1));
    g = Math.max(g, 1 + 1.5 * inl);   // official land stays land (coastline unchanged); only river channels dip below sea
    if (rv > 0) { g = g * (1 - rv) - 2.2 * rv; J *= 1 - rv; }
    if (MC.g1340) { const top5 = capT + 5, k = top5 - 7; if (g > k) g = k + 7 * (1 - Math.exp(-(g - k) / 7)); }   /* t1340: peaks may use the 5 rows kept free for treetops (no trees grow up there) */
    else { const k = cap - 10; if (g > k) g = k + 10 * (1 - Math.exp(-(g - k) / 10)); }
    if (MC.g1340 && G.Vd) { /* t1340: banks - the ground may rise only ~0.55-1.05 blocks per block away from water (smooth min, no crease) */
      const dw = gbl(G.Vd, G, x, z), sl = 0.6 + 0.65 * cl(hi, 0, 1) + 0.12 * n2(x / 37 + 4, z / 37 - 8), lim = 1.2 + dw * sl;
      if (g > lim - 6) { const kk = 6, h = cl(0.5 + 0.5 * (lim - g) / kk, 0, 1); g = lim * (1 - h) + g * h - kk * h * (1 - h); }
      if (dw > 0) { const fl = Math.max(1, 1 + 1.5 * inl); if (g < fl && rv < 0.5) g = Math.max(g, Math.min(fl, 0.6 + dw * 0.25)); } }
    return [g, J]; }
  /* t1340/t1352 (GLX-G1340M): the user's painted UK map (assets/ui/uk-hand-map.webp) is used as the large-scale guide, "pasted" onto the
     world through the lat/lon projection: three blurred 125x171 masks made from its colours - R = painted snowy mountains
     (low-saturation, high-contrast rock), G = purple heather, B = dark forest - with the painted labels filled from their surroundings.
     A quadratic fit through 11 coast landmarks (Cape Wrath, Duncansby, Kintyre, Kinnaird, St Abb's, Land's End, Lowestoft, Snowdon,
     St David's, Holyhead, Isle of Man) maps lat/lon to the painting. Noise only adds detail on top. */
  const HMB = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAABAAABAAAAAAAAAAAAAAAAAAABAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAABAAAAAAAAAAAAAAAAAAABAAABAAABAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAGAAAJAAAGAAADAAAAAAABAAADAAAFAAAEAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAGAAAHAAAEAAABAAAAAAACAAAGAAAKAAAKAAAGAAADAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAAPAAAaAAAdAAAVAAAJAAACAAACAAAKAAARAAANAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAHAAARAAAUAAAMAAADAAABAAAGAAASAAEdAAEhAAAaAAANAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAEMAAEfAAEyAAE0AAAkAAAPAAADAAAEAAAOAAAZAAAUAAAHAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAKAAAXAAAeAAATAAAGAAACAAALAAEdAAEvAAE3AAAvAAAZAAAGAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAERAAEnAAE+AABCAAAtAAAUAAAGAAAJAAATAAAaAAAUAAAHAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAJAAAWAAAeAAAVAAAJAAAFAAARAAAmAAE3AAA8AAAyAAAbAAAHAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAESAAElAAE4AQA9AQAsAAAZAAARAAATAAAXAAAXAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAARAAAbAAAaAAASAAAPAAAZAAAqAAAzAAAvAAAjAAATAAAGAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAEPAAEdAAAnAQAqAQAiAAAdAAAhAAEfAAEbAAASAAAJAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAALAAAWAAAfAAAhAAAdAAAdAAAiAAAlAAAfAAAXAAAOAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAMAAAVAAAaAAAZAAAaAAAiAAAnAAEiAAEVAAAKAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAOAAAbAAAlAAAmAAAhAAAbAAAXAAAWAAAUAAANAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAKAAASAAAUAAAWAAAcAAAkAAAjAAAXAAALAAAEAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAAOAAAaAAAjAAAmAAAhAAAZAAATAAARAAALAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAKAAAPAAASAAEXAAEfAAAhAAAZAAAMAAAEAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAMAAAaAAAlAAAlAAAbAAARAAAMAAAHAAADAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAJAAANAAARAAAVAAAZAAAVAAANAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAAOAAAXAAAbAAAXAAAOAAEJAAEFAAACAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAFAAANAAAVAAAZAAASAAAKAAAEAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAKAAAPAAAVAAARAAAJAAADAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAPAAAdAQAfAQATAAAGAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAOAAAZAAAWAAALAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAANAQAcAgAfAgAWAQALAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAGAAARAAAZAAAVAAAKAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAHAQATAgAbAgAZAQAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAJAAESAAEVAAAPAAAGAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAARAQAbAQAbAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAJAAATAAAWAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAGAAASAAAcAAAWAAALAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAGAAARAAAWAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAGAAAPAAAVAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAKAAAPAAALAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAHAAANAAAOAAAJAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAEKAAAHAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAJAAANAAAMAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAALAAAMAAAGAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAALAAAPAAAMAAAEAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAQABAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAARAAAWAAAPAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAKAAAVAAAXAAAOAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAQAAAQAAAQAABAAACAACCgAEBwAEBAACAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAASAAAfAAAcAAANAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAUAAAnAAAnAAAUAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAABAAABQAABAAAAgAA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/wkG/wUL/wMa/wUk/wMh+QMjygA6kQBVWABeKgBQEABGBABNAQBYAgBXBQBOCgBOCgBcBQB2AQCYAACqAAChAACNAACGAACIAAB6AABeAABPAABYAABnAABrAABjAABWAABMAABPAABlAACCAACRAACOAQCEAQB5AQBsAABcAABWAABgAAB2AACJAACJAAByAABYAABGAAA1AQAfAQAMAgADAgAAAgAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAANAQAkAAArAAAXAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAfAAA9AAA8BAAdFAALLgASOAAdKgAeEgMUCBIKCC4GC0EJC0wMEGULG5QJKMwMM/8RM/8MJ/8FGOQEFIoMFUwXECUfDRwjGD0dK2ESK1gOHS0TDQsSBAEJAAACAAAAAAAAAAAAAQAABwAAEQABHQADKAAJNAASQAAfUwArgQMlxwcW/wcN/wUT/wMf/wMn/wMn8wEyvgBQgABxSAB4IQBoDQBbBABhAQBnAgBXAQBHAgBWAQB8AACaAACoAACiAACPAACCAACOAACdAACPAABuAABfAABoAAB0AAByAABmAABQAAA4AAAvAABGAABwAACMAACKAAB8AABuAABoAABoAAByAACKAACnAACyAACfAAB2AABQAAA7AQAoAgAWBwAJCgAECgACCAABBwAABAAAAgAAAQAAAAAAAAAAAAAAAAAAAAACAAANAQAjAAAqAAAXAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAfAAA+AAA9BQAeGAALMQASOwAfLQAjFQAXBQMKAgsFAhALAhQPBR8OCjQSEVYhHZIqItUeHdsLEZ0EEWMHFUENESUUCx8cFz8bK2MUM1YRJCsSEA0NBAEFAAABAAAAAAAAAAAABQABEQAEHQAJIQARHQAbGgAnGwAvKAAtSwEigAMWtgUX3gUf/QMk/wMj/wMo7QE/ugBjewCFPgCRFQB/BQBoAgBoAQBxAQBlAABTAABhAACQAAC4AAC/AACnAACHAAB5AACJAACfAACSAABxAABlAABvAAB2AABvAABgAABLAAAuAAAhAAA6AABtAACOAACMAAB2AABrAAByAACBAACTAAC1AADTAADRAACpAAB2AABOAAAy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AAACAAADAAADAAABAAADAQANAgAhAQAuAAAnAAAWAAAHAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAACAAACAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAEAAAKAAAMAAAHAAAEAAAHAAAWAAErAAEzAAEqAAAZAAAJAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAAAOAAAaAAAeAAAXAAALAAADAAABAAAFAAAKAAALAAAFAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAFAQAOAAAUAAAOAAAGAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAGAAAHAAADAAABAAACAAAJAAETAAEaAAEZAAASAAAHAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAFAAAJAAAJAAAGAAACAAAAAAAAAAACAAAEAAAEAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAAEAAACAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAADAAADAAABAAAAAAAAAAABAAAEAAAGAAAHAAAFAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAABAAABAAABAAAAAAAAAAAAAAAAAAABAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAABAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  let HMD = null; const HCX = [597.87131,119.84120,11.55510,1.49212,4.67689,-1.25887], HCY = [511.89919,17.16292,-85.68448,2.92186,1.15231,0.61938];
  MC.mapAt = (la, lo) => { try { if (!HMD) { const bin = atob(HMB); HMD = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) HMD[i] = bin.charCodeAt(i); }
      const X = lo * Math.cos(la * Math.PI / 180), Y = la - 55, f = [1, X, Y, X * X, X * Y, Y * Y]; let px = 0, py = 0; for (let i = 0; i < 6; i++) { px += HCX[i] * f[i]; py += HCY[i] * f[i]; }
      const u = px * 125 / 746 - 0.5, v = py * 171 / 1024 - 0.5; if (u < 0 || v < 0 || u > 123 || v > 169) return [0, 0, 0];
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = [0, 0, 0];
      for (let c = 0; c < 3; c++) { const q = (jj, ii) => HMD[(jj * 125 + ii) * 3 + c]; o[c] = ((q(j, i) * (1 - a) + q(j, i + 1) * a) * (1 - b) + (q(j + 1, i) * (1 - a) + q(j + 1, i + 1) * a) * b) / 255; }
      return o; } catch (_) { return [0, 0, 0]; } };
  MC.hmAt = (px, py) => { try { if (!HMD) { const bin = atob(HMB); HMD = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) HMD[i] = bin.charCodeAt(i); }   /* t1367: the same painted masks, at a 746x1024 art pixel */
      const u = px * 125 / 746 - 0.5, v = py * 171 / 1024 - 0.5; if (!HMD || u < 0 || v < 0 || u > 123 || v > 169) return [0, 0, 0];
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = [0, 0, 0];
      for (let c = 0; c < 3; c++) { const q = (jj, ii) => HMD[(jj * 125 + ii) * 3 + c]; o[c] = ((q(j, i) * (1 - a) + q(j, i + 1) * a) * (1 - b) + (q(j + 1, i) * (1 - a) + q(j + 1, i + 1) * a) * b) / 255; }
      return o; } catch (_) { return [0, 0, 0]; } };
  const CBG = {};
  function castleBlend(x, z) {
    let cs; try { cs = (typeof g9castles !== 'undefined' && g9castles) || []; } catch (_) { return null; }
    for (const c of cs) { const dx = x - c[1], dz = z - c[2], d2 = dx * dx + dz * dz; if (d2 > 110 * 110) continue;
      const key = c[0] + c[1] + ',' + c[2] + ':' + W; let gc = CBG[key];
      if (gc === undefined) { gc = 3; try { const cx = c[1] | 0, cz = c[2] | 0; for (let y = H - 2; y > SEA - 6; y--) { const b = world[(cx * H + y) * D + cz]; if (b && b !== T.WATER && !(LEAFY && LEAFY[b])) { gc = Math.max(2, Math.min(14, y - SEA + 1)); break; } } } catch (_) {} CBG[key] = gc; }
      /* t1338: noisy radius so the eased ground has an irregular natural outline (no concentric rings round island keeps) */
      mcInit(); const d = Math.sqrt(d2) + 15 * n2(x / 38 + 3.3, z / 38 - 1.1) + 6 * n2(x / 13 - 2, z / 13 + 5);
      return {gc, w: ss(cl((d - 34) / 66, 0, 1)), nd: 2.4 * n2(x / 17 + 9, z / 17 - 4) + 1.1 * n2(x / 7, z / 7 + 2)}; }
    return null; }
  MC.castleBlend = castleBlend;
  MC.waterDist = (x, z) => { try { const G = mcGrid(); return G.Vd ? gbl(G.Vd, G, Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(D - 1, z))) : -1; } catch (_) { return -1; } };   // t1340
  MC.height = mcHeight; MC.n3 = (x, y, z) => { mcInit(); return n3(x, y, z); };
  /* scot asks: is (x,y,z) solid inside the jagged band of a column with top `top` and jaggedness J */
  MC.dens = (x, y, z, top, J) => (top - y) / J + n3(x / 22, y / 15, z / 22) * 1.15 + n3(x / 9 + 50, y / 7, z / 9 - 50) * 0.35 > 0;
  /* scot reports the real highest solid after carving so finish paints the right cell */
  MC.setTop = (x, z, g) => { try { if (htCache && x >= 0 && z >= 0 && x < W && z < D) htCache[x * D + z] = g; } catch (_) {} };
  try {
    const A = window.__c341;
    if (A && A.hT) {
      const h0 = A.hT;
      A.hT = function (x, z) {
        const h = h0(x, z);
        if (!isScaled()) return h;
        htCacheAlloc();
        if (htCache && htCacheW === W && htCacheH === H && x >= 0 && z >= 0 && x < W && z < D) {
          const ci = x * D + z;
          if (htCache[ci] !== HT_EMPTY) return [htCache[ci], htHi[ci] / 1000, htL[ci] / 1000, htKind[ci] || 0, htJ ? htJ[ci] / 10 : 0];
        }
        const ll = window.__c339.fll(x, z), lat = ll[0], lon = ll[1];
        let g = h[0], hi = h[1], L = h[2], kind = h[3];
        const cap = H - SEA - 8, q = NEW_K / BASE_K;
        let bed;
        if (MC.elig()) { /* t1338: rivers and lochs meander (domain-warped lookup into the straight waterway segments) */
          mcInit(); const Kk = window.__c339.K, wx = 26 * n2(x / 110 + 1.7, z / 110 - 3.1) + 7 * n2(x / 31, z / 31 + 9), wz = 26 * n2(x / 110 - 5.2, z / 110 + 2.4) + 7 * n2(x / 31 - 4, z / 31);
          bed = !lat ? 0 : waterBed(lat - wz / Kk, lon + wx / (Kk * Math.cos(lat * Math.PI / 180))); }
        else bed = waterBed(lat, lon);
        if (MC.elig()) {
          /* t1327/t1329: castles adapt the land like Minecraft's beardifier: the ground eases from the
             castle's own floor level (kept core, castle + moat) out into the surrounding MC terrain
             over ~75 blocks, so no lagoon ring or circular cut. */
          const cb = castleBlend(x, z);
          if (cb) {
            let gm = g > 0 && !kind ? mcHeight(x, z, hi, cap)[0] : (g > 0 ? g : Math.min(g, 0));
            const gg = Math.round(cl(cb.gc * (1 - cb.w) + gm * cb.w + cb.nd * Math.min(1, 4 * cb.w * (1 - cb.w)), -9, cap)), out = [gg, hi, Math.max(L, gg > 0 ? 0.6 : L), cb.w > 0.6 ? kind : 0, 0, 1];
            if (htCache && htCacheW === W && htCacheH === H && x >= 0 && z >= 0 && x < W && z < D) { const ci = x * D + z; htCache[ci] = out[0]; htHi[ci] = Math.round((hi || 0) * 1000); htL[ci] = Math.round((out[2] || 0) * 1000); htKind[ci] = out[3] || 0; htJ && (htJ[ci] = 0); }
            return out;
          }
        }
        if (kind && kind !== 'w' && g > 0 && MC.elig() && window.__c341 && __c341.hT0) {
          /* t1327: volcanoes / crags / basalt columns rise out of the MC terrain: their relief over the
             official ground is added to the MC height, so cones and craters taper into the hills
             instead of standing as stamped cones with walls. */
          const b0 = Math.max(1, __c341.hT0(x, z)[0]), mh = mcHeight(x, z, hi, cap);
          const rel = g - b0; mcInit(); let kd = kind;
          /* t1338: dark volcanic ground only where the cone/crag actually rises (noisy edge), so the flanks wear the
             surrounding grass/heather/stone instead of a stamped black disc */
          if ((kind === 'b' || kind === 'r') && rel < 2.2 + 3.2 * (n2(x / 11 + 4, z / 11 - 7) + 0.5)) kd = 0;
          const gg = cl(Math.max(1, mh[0]) + rel, -9, cap), out = [Math.round(gg), hi, L, kd, 0];
          if (htCache && htCacheW === W && htCacheH === H && x >= 0 && z >= 0 && x < W && z < D) { const ci = x * D + z; htCache[ci] = out[0]; htHi[ci] = Math.round((hi || 0) * 1000); htL[ci] = Math.round((L || 0) * 1000); htKind[ci] = kd; htJ && (htJ[ci] = 0); }
          return out;
        }
        if (!kind && g > 0 && MC.elig()) {
          /* t1327: 1.18-style shaping replaces the multiply-then-clamp peaks */
          const mh = mcHeight(x, z, hi, cap); let gg = mh[0], J = mh[1];
          if (bed < 0) { gg = Math.min(gg, bed + (fbm(x / 18, z / 18) - 0.5) * 1.2); if (gg < 0) J = 0; }
          if (g <= 2 && gg > g) gg = Math.min(gg, g + (gg - g) * 0.5);   // keep the official beach band low
          gg = cl(gg, -9, MC.g1340 ? cap + 5 : cap);
          const out = [Math.round(gg), hi, L, kind, J];
          if (htCache && htCacheW === W && htCacheH === H && x >= 0 && z >= 0 && x < W && z < D) { const ci = x * D + z; htCache[ci] = out[0]; htHi[ci] = Math.round((hi || 0) * 1000); htL[ci] = Math.round((L || 0) * 1000); htKind[ci] = 0; htJ && (htJ[ci] = Math.round(J * 10)); }
          MC.on = 1; return out;
        }
        if (bed < 0) {
          const wr = (fbm(x / 18, z / 18) - 0.5) * 1.2;
          g = Math.min(g, bed + wr);
          if (g < 0) { hi = Math.max(0, hi * 0.4); }
        } else if (g > 0 && hi > 0.18) {
          /* 1.18-style peaks spline: official glens stay low; highland
             ridges get a large offset so 2x horizontal scale keeps steep relief. */
          /* Narrower 1.18-style peaks: only strong official ridges go to the
             cap, so mid slopes stay rock and we do not flatten highlands into
             snow plateaus. */
          const tPeak = ss(cl((g - 12) / 26, 0, 1)) * ss(cl((hi - 0.32) / 0.42, 0, 1));
          if (tPeak > 0) {
            g = g + tPeak * tPeak * (g * 0.95 + 20);
            const qx = fbm(x / (64 * q) + 2, z / (64 * q) - 1) - 0.5;
            const qz = fbm(x / (64 * q) - 5, z / (64 * q) + 8) - 0.5;
            const jag = ridgedMF((x / q + 20 * qx) / 28 + 3, (z / q + 20 * qz) / 28 - 2);
            g += tPeak * tPeak * (10 + 16 * hi) * jag;
          }
        }
        /* Rugged coastal cliffs (official L-band, highland only). */
        if (g > 0 && L > 0.5 && L < 0.68 && hi > 0.2) g += (14 + 10 * hi) * ss((0.68 - L) / 0.18);
        g = cl(g, -9, cap);
        const out = [Math.round(g), hi, L, kind];
        if (htCache && htCacheW === W && htCacheH === H && x >= 0 && z >= 0 && x < W && z < D) {
          const ci = x * D + z;
          htCache[ci] = out[0];
          htHi[ci] = Math.round((hi || 0) * 1000);
          htL[ci] = Math.round((L || 0) * 1000);
          htKind[ci] = kind || 0;
        }
        return out;
      };
    }
  } catch (e) { ERR('ht', e); }

  function finishScaledSurface() {
    /* One pass to cache g from hT, one pass to paint. Top = SEA+g-1, no y-scan.
       Replaces resurfaceSnow + morePines. */
    if (!isScaled() || !world) return 0;
    const t0 = performance.now();
    U.surfMs = -1;
    const SN = T.PACKSNOW || T.SNOW, HE = T.HEATHER || T.GRASS, GR = T.GRASS, DT = T.DIRT;
    const ST = T.STONE, SL = T.SLATE || ST;
    const LOG = T.PINELOG || T.LOG, LEAF = T.PINELEAVES || T.LEAVES;
    const WH = (typeof H === 'number' ? H : NEW_H);
    const A = window.__c341;
    const ht = (x, z) => { try { return A && A.hT ? A.hT(x, z) : [0, 0, 0, 0]; } catch (_) { return [0, 0, 0, 0]; } };
    const [sx, sz] = U.spawn ? [U.spawn[0], U.spawn[2]] : (g9spawn ? [g9spawn[0], g9spawn[2]] : [W >> 1, D >> 1]);
    const bx = U.ben ? U.ben[0] : -1e9, bz = U.ben ? U.ben[1] : -1e9;
    const N = W * D;
    const G = new Int16Array(N);
    const VK = new Array(N), HI = new Uint8Array(N);
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const h = ht(x, z); G[x * D + z] = h[0] | 0; VK[x * D + z] = h[3] || 0; HI[x * D + z] = Math.round((h[1] || 0) * 100);
    }
    /* Snow only on true summits (a real drop to a neighbour, not a flat cap)
       and north-facing crests. Then keep the best ~8% of land so a single
       cap-height bucket cannot paint a third of the map white. */
    let landHint = 0;
    const candC = [], candS = [];
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) {
      const c = x * D + z, g = G[c];
      if (g <= 0) continue;
      landHint++;
      const n0 = G[c - 1], n1 = G[c + 1], n2 = G[c - D], n3 = G[c + D];
      const slope = Math.max(Math.abs(g - n3), Math.abs(g - n1), Math.abs(g - n0), Math.abs(g - n2));
      const nFace = g - n0;
      const relief = g - Math.min(n0, n1, n2, n3);
      const localMax = g >= n0 && g >= n1 && g >= n2 && g >= n3;
      const truePeak = localMax && relief >= 2 && slope <= 2 && g >= 58;
      const northCrest = nFace >= 2 && slope <= 2 && g >= 62 && g >= Math.max(n1, n2, n3) - 1;
      /* slope===0 is a real cap/plateau, not a stair tread (slope>=1) that
         would paint the visible wall white. */
      const highFlat = g >= 66 && slope === 0;
      if (truePeak || northCrest || highFlat) {
        candC.push(c);
        candS.push((truePeak ? 400 : 0) + (northCrest ? 200 : 0) + g * 8 + relief * 6 + Math.max(0, nFace) * 2);
      }
    }
    const snowTarget = Math.max(1, Math.round(landHint * 0.07));
    const keepSnowAt = new Uint8Array(N);
    if (candC.length && candC.length > snowTarget) {
      const order = candC.map((_, i) => i);
      order.sort((a, b) => candS[b] - candS[a]);
      for (let i = 0; i < snowTarget; i++) keepSnowAt[candC[order[i]]] = 1;
    } else {
      for (let i = 0; i < candC.length; i++) keepSnowAt[candC[i]] = 1;
    }
    U.snowMinG = 0; U.snowTarget = snowTarget; U.snowCand = candC.length;
    const DS = T.DEEPSLATE || ST, BL = T.BLACKSTONE || DS, BA = T.BASALT || T.BASALTCOL || BL;
    /* t1326 (v1.2.116): Highland rock reads as layered grey crag with rusty
       orange/brown bands (Torridon red sandstone in the NW), like the refs,
       instead of a per-column salt-and-pepper of four dark rocks and slate
       roof tiles. Bands follow height (contour layering), tilt slowly across
       the map and a few columns carry vertical rust streaks. Volcanic ground
       (Ben Glencraft) keeps its dark rock. New 2x worlds only. */
    const RS = T.RSAND || ST, GV = T.GRAVEL || ST, S16 = U.strata !== 0;
    const nwX = (() => { try { return xzLL(57.3, -5.0)[0]; } catch (_) { return -1e9; } })();
    const strataAt = (x, y, z) => {
      const off = (fbm(x / 300 + 11, z / 300 - 7) - 0.5) * 9 + (fbm(x / 46 - 3, z / 46 + 5) - 0.5) * 4.5;
      const band = Math.floor((y + off) / 3);
      const hb = hs(band * 7.13 + 0.37, 1.91 + band * 0.11);
      const nw = x < nwX ? 1 : 0, pR = nw ? 0.24 : 0.12;
      if (hb < pR) return RS;
      if (hs(x * 0.93 + 0.5, z * 0.71 - 1.3) < (nw ? 0.08 : 0.045) && hs(band * 1.7, 3.3) < 0.7) return RS;
      /* T.STONE reads pale tan in daylight, so the crag body is the darker
         grey stone with lighter gravel layers between. */
      return hb < pR + 0.26 ? GV : DS;
    };
    U.strataAt = strataAt;
    const rockAt = (x, z, g, slope, vk) => {
      const u = hs(x * 0.51 + 1.7, z * 0.37 - 4.2);
      if (vk === 'b' || vk === 'l') return u < 0.6 ? BL : BA;
      if (vk === 'r') return u < 0.45 ? BA : (u < 0.75 ? SL : ST);
      /* Steep faces and high slopes: dark rock, not pale stone that reads as snow. */
      if (slope >= 3 || g > 40) {
        if (u < 0.34) return DS;
        if (u < 0.58) return BA;
        if (u < 0.78) return SL;
        return BL;
      }
      return u < 0.5 ? SL : ST;
    };
    /* the black castle keeps its dark rock (no strata bands round it) */
    const BKC = (() => { try { const k = ((typeof g9castles !== 'undefined' && g9castles) || []).find(c => c[0] === 'black'); return k ? [k[1], k[2], (170 * W / 864) ** 2] : null; } catch (_) { return null; } })();
    const nearBlack = (x, z) => !!BKC && (x - BKC[0]) ** 2 + (z - BKC[1]) ** 2 < BKC[2];
    if (MC.elig()) {
      /* t1327: Minecraft-style surface and trees for MC worlds (the old pass below is kept for older worlds).
         Grass on gentle ground at every height, rock (strata) only on steep faces, snow on high peaks,
         purple heather moor, beaches/stony shores from scot, and forests in patches with big
         species-specific trees so each region reads as a landmark. */
      const r = mcPaint(G, VK, HI);
      U.surfMs = Math.round(performance.now() - t0);
      try { const A2 = window.__c341; U.finAfter = A2 ? (A2.ms || 0) : 0; U.finRuns = A2 ? (A2.runs || 0) : 0; } catch (_) {}
      return r;
    }
    function mcPaint(G, VK, HI) {
      const cap = WH - SEA - 8, occ = new Uint8Array(N);
      const PL = T.PINELOG || T.LOG, PF = T.PINELEAVES || T.LEAVES, BLg = T.BIRCHLOG || T.LOG, BF = T.BIRCHLEAVES || T.LEAVES, OL = T.LOG, OF = T.LEAVES,
        AL = T.ALDERLOG || T.LOG, AF = T.ALDERLEAVES || T.LEAVES, RL = T.ROWANLOG || BLg, RF = T.ROWANLEAVES || BF, JF = T.JUNIPERLEAVES || PF, YL = T.YEWLOG || T.LOG, YF = T.YEWLEAVES || T.LEAVES;
      const NAT = new Set([GR, HE, DT, ST, SN, T.SNOW, T.SAND, GV, DS, SL].filter(v => v));
      const set = (x, y, z, b, force) => { if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= WH - 1) return; const i = (x * WH + y) * D + z; if (force || !world[i]) world[i] = b; };
      const blob = (cx, cy, cz, r, F) => { const r2 = r * r + 0.6; for (let dx = -Math.ceil(r); dx <= r; dx++) for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dz = -Math.ceil(r); dz <= r; dz++) { const d2 = dx * dx + dy * dy * 1.3 + dz * dz; if (d2 <= r2 && !(d2 > r2 - 1.2 && hs(cx + dx * 3.1 + dy, cz + dz * 2.7 - dy) < 0.35)) set(cx + dx, cy + dy, cz + dz, F); } };
      const trunk = (x, y, z, h, Lg, w2) => { for (let k = 0; k < h; k++) { set(x, y + k, z, Lg, true); if (w2) { set(x + 1, y + k, z, Lg, true); set(x, y + k, z + 1, Lg, true); set(x + 1, y + k, z + 1, Lg, true); } } };
      /* tall Scots pine: bare trunk, conical layers that end in a broad flat crown; mega variant has a 2x2 trunk */
      const pine = (x, y, z, u) => { const mega = u < 0.15, h = mega ? 22 + (u * 60 | 0) % 7 : 15 + (u * 97 | 0) % 7, w2 = mega ? 1 : 0; trunk(x, y, z, h, PL, w2);
        const c0 = Math.round(h * (mega ? 0.45 : 0.55)), R = mega ? 5.6 : 4.0, flat = hs(x * 1.3, z * 0.7) < 0.35;
        for (let k = c0; k <= h + 1; k++) { const t = (k - c0) / (h + 1 - c0); let r = flat ? (t < 0.6 ? R * (0.45 + 0.4 * t) : R * (1.1 - t * 0.9)) : R * (1 - t) + 0.6; if (!flat && (k - c0) % 2 === 1) r -= 0.9; r = Math.max(0.6, r);
          const ri = Math.ceil(r); for (let dx = -ri; dx <= ri + w2; dx++) for (let dz = -ri; dz <= ri + w2; dz++) { const ex = dx > 0 && w2 ? dx - 1 : dx, ez = dz > 0 && w2 ? dz - 1 : dz; if (ex * ex + ez * ez <= r * r + 0.3) set(x + dx, y + k, z + dz, PF); } } };
      const birch = (x, y, z, u) => { const h = 11 + (u * 89 | 0) % 5; trunk(x, y, z, h, BLg); for (let k = h - 4; k <= h + 1; k++) { const r = k > h - 1 ? 1.6 : 2.8; const ri = Math.ceil(r); for (let dx = -ri; dx <= ri; dx++) for (let dz = -ri; dz <= ri; dz++) if (dx * dx + dz * dz <= r * r + 0.5 && hs(x + dx * 5.3, z + dz * 4.1 + k) > 0.12) set(x + dx, y + k, z + dz, BF); } };
      /* big oak: thick trunk with 3-4 branches, each ending in a leaf cluster, plus a crown */
      const oak = (x, y, z, u, Lg, F) => { const big = u < 0.85, h = big ? 8 + (u * 31 | 0) % 4 : 6 + (u * 13 | 0) % 2; trunk(x, y, z, h, Lg);
        if (!big) { blob(x, y + h, z, 3.4, F); return; }
        const nb = 4 + (u * 7 | 0) % 2; for (let b = 0; b < nb; b++) { const a = b / nb * 6.283 + u * 9, L = 4 + (hs(x + b, z - b) * 2 | 0), by = y + h - 2 - (b % 2);
          for (let k = 1; k <= L; k++) set(Math.round(x + Math.cos(a) * k), by + (k >> 1), Math.round(z + Math.sin(a) * k), Lg, true);
          blob(Math.round(x + Math.cos(a) * L), by + (L >> 1) + 1, Math.round(z + Math.sin(a) * L), 3.0, F); }
        blob(x, y + h + 1, z, 4.2, F); };
      const juniper = (x, y, z, u) => { set(x, y, z, PL, true); blob(x, y + 1, z, 1.4 + u, JF); };
      const yew = (x, y, z, u) => { trunk(x, y, z, 6, YL); blob(x, y + 5, z, 4.8 + u * 0.8, YF); blob(x, y + 9, z, 3.2, YF); };
      const [scX, scZ] = [sx, sz];
      const biomeAt = (x, z, hi) => { if (nearBlack(x, z)) return 'alder'; if (Math.hypot(x - scX, z - scZ) < 120) return 'oak';
        const ll = __c339.fll(x, z), la = ll[0], lo = ll[1], fl = 56.0 + (lo + 4.7) * 0.38, m = fbm(x / 160 + 7, z / 160 - 3);
        if (MC.g1340 && la) { /* t1340: the painted map picks heather moor and dense pine/yew forest; blended edges via noise */
          const pm = MC.mapAt(la, lo), e = (fbm(x / 37 - 2, z / 37 + 9) - 0.5) * 0.3;
          if (pm[1] + e > 0.42) return 'moor';
          if (pm[2] + e > 0.55) return la > fl ? 'pine' : 'yew';
          if (pm[0] + e > 0.5 && la > fl) return m > 0.5 ? 'moor' : 'scrub'; }
        if (la > fl + 0.05) return m > 0.56 ? 'moor' : (m < 0.3 && hi < 0.7 ? 'rowan' : 'pine');
        if (lo < -4.9) return m > 0.55 ? 'moor' : 'scrub';
        if (la >= 55.75) { if (lo > -3.6) return m < 0.3 ? 'moor' : 'yew'; return m > 0.62 ? 'oak' : (m < 0.46 ? 'moor' : (m > 0.54 ? 'oak' : 'birch')); }
        if (la < 55.6 && lo > -3.3) return 'alder'; return m > 0.55 ? 'yew' : 'moor'; };
      const mcRock = (x, y, z) => { const off = (fbm(x / 300 + 11, z / 300 - 7) - 0.5) * 9 + (fbm(x / 46 - 3, z / 46 + 5) - 0.5) * 4.5, band = Math.floor((y + off) / 3), hb = hs(band * 7.13 + 0.37, 1.91 + band * 0.11);
        return hb < 0.17 ? GV : ST; };
      const DEN = {pine: 0.024, rowan: 0.016, birch: 0.02, oak: 0.016, alder: 0.022, yew: 0.05, moor: 0.0015, scrub: 0.03};
      let nSnow = 0, nStone = 0, nTree = 0, nHe = 0, nLand = 0;
      for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) {
        const c = x * D + z, g = G[c]; if (g <= 0) continue; const vk = VK[c]; if (vk === 'b' || vk === 'l' || vk === 'r') continue;
        const top = SEA + g - 1, base = x * WH * D + z; if (top < 1 || top >= WH - 1) continue; let b = world[base + top * D]; if (!NAT.has(b)) continue; nLand++;
        const n0 = G[c - 1], n1 = G[c + 1], n2 = G[c - D], n3 = G[c + D], slope = Math.max(Math.abs(g - n0), Math.abs(g - n1), Math.abs(g - n2), Math.abs(g - n3)), hi = HI[c] / 100;
        const tall = MC.g1356 && cap > 41;   /* t1356: full-height world - snow and rock follow the real peaks, not the 128-row ceiling */
        const snowLine = (tall ? 52 : Math.max(31, cap - 10)) + 6 * (fbm(x / 70 + 1, z / 70 - 4) - 0.5) - (x < nwX ? 2 : 0);
        /* t1338: white caps on the peaks, steep ones too (only sheer faces stay stone); patchy snow just below the line */
        const peaky = g >= snowLine - 4 && (() => { let mn = g; for (let a = 0; a < 8; a++) { const xx = Math.round(x + 6 * Math.cos(a * 0.785)), zz = Math.round(z + 6 * Math.sin(a * 0.785)); if (xx > 0 && zz > 0 && xx < W && zz < D) mn = Math.min(mn, G[xx * D + zz]); } return g - mn >= 3; })();
        if (hi > 0.25 && peaky && (g >= snowLine && slope <= 5 || g >= snowLine - 4 && slope <= 2 && fbm(x / 13 - 6, z / 13 + 2) > 0.55)) { world[base + top * D] = SN; if (top > 1 && world[base + (top - 1) * D] === DT) world[base + (top - 1) * D] = ST; nSnow++; continue; }
        if ((slope >= 3 || (slope >= 2 && g >= (tall ? 40 : 22))) && b !== T.SAND) {
          const lay = !nearBlack(x, z); world[base + top * D] = lay ? mcRock(x, top, z) : rockAt(x, z, g, slope, vk); nStone++;
          const y0 = Math.max(SEA + 1, SEA + Math.min(n0, n1, n2, n3)); for (let y = y0; y < top; y++) { const cur = world[base + y * D]; if (cur === ST || cur === DT || cur === GR || cur === DS) world[base + y * D] = lay ? mcRock(x, y, z) : rockAt(x, z, g, slope, vk); }
          continue; }
        if (b === SN || b === T.SNOW || b === ST || b === GV || b === DS || b === SL) { if (g > 3) { world[base + top * D] = GR; if (top > 1 && world[base + (top - 1) * D] === ST) world[base + (top - 1) * D] = DT; b = GR; } }
        if (b !== GR && b !== HE) continue;
        const bio = biomeAt(x, z, hi);
        if (bio === 'moor' || (bio === 'pine' && g > 22 && fbm(x / 40 + 3, z / 40) > 0.58)) { if (fbm(x / 11 + 5, z / 11 - 1) > 0.3) { world[base + top * D] = HE; b = HE; nHe++; } }
        else if (bio === 'scrub' && T.PEAT && fbm(x / 9 - 3, z / 9 + 8) > 0.5) { world[base + top * D] = T.PEAT; b = T.PEAT; }
        else if (b === HE) { world[base + top * D] = GR; b = GR; }
        if (slope > 2 || g < 3 || g >= snowLine - 3 || x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || Math.hypot(x - sx, z - sz) < 14 || Math.hypot(x - bx, z - bz) < 80) continue;
        const fm = fbm(x / 150 + 20, z / 150 - 9), dens = bio === 'yew' ? DEN.yew : DEN[bio] * (fm > 0.47 ? Math.min(1, (fm - 0.47) / 0.12) : 0.06);
        const p = hs(x * 0.37 + 4.1, z * 0.91 - 2.2); if (p >= dens) continue;
        let busy = false; const RR = bio === 'yew' ? 5 : 8; for (let dx = -RR; dx <= RR && !busy; dx++) for (let dz = -RR; dz <= RR; dz++) if (occ[c + dx * D + dz]) { busy = true; break; } if (busy) continue;
        occ[c] = 1; const u = hs(x * 1.7 - 3, z * 2.3 + 1), y = top + 1;
        if (bio === 'pine') pine(x, y, z, u); else if (bio === 'birch') birch(x, y, z, u); else if (bio === 'rowan') birch(x, y, z, u * 0.5), set(x, y + 9, z, RF);
        else if (bio === 'oak') oak(x, y, z, u, OL, OF); else if (bio === 'alder') oak(x, y, z, u + 0.4, AL, AF); else if (bio === 'yew') yew(x, y, z, u); else juniper(x, y, z, u);
        nTree++; }
      U.resnow = nSnow; U.rstone = nStone; U.pines = nTree; U.heath = nHe; U.landN = nLand; MC.trees = nTree; MC.paint = 1;
      return nTree; }
    let nSnow = 0, nStone = 0, nPine = 0, nKeep = 0, nLand = 0, nShore = 0;
    const [shX, shZ] = (() => { try { return xzLL(57.31, -4.36); } catch (_) { return [-1e9, -1e9]; } })();
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) {
      const c = x * D + z, g = G[c];
      if (g <= 0) continue;
      let top = SEA + g - 1;
      const base = x * WH * D + z;
      if (top >= WH - 2) top = WH - 3;
      let b = (top > SEA) ? world[base + top * D] : 0;
      if (!b && top > SEA) {
        const y0 = Math.min(WH - 2, top + 10), y1 = Math.max(SEA + 1, top - 10);
        for (let y = y0; y >= y1; y--) { const bb = world[base + y * D]; if (bb) { top = y; b = bb; break; } }
      }
      if (!b || top <= SEA) continue;
      nLand++;
      const slope = Math.max(Math.abs(g - G[c + D]), Math.abs(g - G[c + 1]), Math.abs(g - G[c - 1]), Math.abs(g - G[c - D]));
      const steep = slope >= 4;
      /* z decreases to the north (LAT0-lat)*K, so a north face goes downhill toward -z. */
      const nFace = g - G[c - 1];
      const localMax = g >= G[c - 1] && g >= G[c + 1] && g >= G[c - D] && g >= G[c + D];
      const eligSnow = !!keepSnowAt[c];
      const isSnow = (b === SN || b === T.SNOW);
      if (eligSnow) {
        if (!isSnow) world[base + top * D] = SN;
        b = SN; nKeep++;
      } else if (S16 && slope <= 1 && VK[c] !== 'b' && VK[c] !== 'l' && VK[c] !== 'r' && (isSnow || ((g > 36) && (b === GR || b === HE)))) {
        /* t1326: gentle high ground stays green (stepped grass terraces up to
           the crags, as in the refs); only true summits keep snow. */
        if (isSnow) { world[base + top * D] = GR; if (top > 1 && world[base + (top - 1) * D] === ST) world[base + (top - 1) * D] = DT; b = GR; nSnow++; }
      } else if (isSnow || (g > 14 && steep && (b === GR || b === HE)) || (g > 36 && (b === GR || b === HE))) {
        const vkc = VK[c], lay = S16 && vkc !== 'b' && vkc !== 'l' && vkc !== 'r' && !nearBlack(x, z);
        /* flat high tops: grey scree in soft patches (bare rock tops read as sand in sunlight) */
        const rk = lay ? strataAt(x, top, z) : rockAt(x, z, g, slope, vkc);
        world[base + top * D] = rk;
        if (top > 1) {
          const u = world[base + (top - 1) * D];
          if (u === ST || u === SN || u === T.SNOW || u === DT || u === GR || u === HE || u === SL) world[base + (top - 1) * D] = lay ? strataAt(x, top - 1, z) : rk;
        }
        b = rk;
        if (isSnow) nSnow++; else nStone++;
        /* Official scot leaves pale T.STONE on the column under the top;
           on steep faces those sides are what you see from spawn. */
        if (steep || (lay && slope >= 2)) {
          const nMax = lay ? Math.min(G[c - 1], G[c + 1], G[c - D], G[c + D]) : Math.max(G[c - 1], G[c + 1], G[c - D], G[c + D]);
          const y0 = Math.max(SEA + 1, SEA + nMax);
          for (let y = y0; y < top; y++) {
            const cur = world[base + y * D];
            if (cur === ST || cur === SN || cur === T.SNOW || cur === SL || cur === DS || cur === BA || cur === BL || (lay && cur === DT)) world[base + y * D] = lay ? strataAt(x, y, z) : rk;
          }
        }
      }
      /* t1326: Highland lochs and sea lochs get stony shores (grey stone and
         gravel in soft patches), not sand or grass to the water's edge. */
      if (S16 && g <= 3 && HI[c] >= 30 && (b === GR || b === HE || b === T.SAND) && (G[c - 1] <= 0 || G[c + 1] <= 0 || G[c - D] <= 0 || G[c + D] <= 0)
        && Math.hypot(x - sx, z - sz) > 40 && Math.hypot(x - shX, z - shZ) > 40) {
        const sb = fbm(x / 9 + 4, z / 9 - 2) > 0.52 ? ST : GV;
        world[base + top * D] = sb; if (top > 1 && world[base + (top - 1) * D] === DT) world[base + (top - 1) * D] = GV;
        b = sb; nShore++;
      }
      if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6) continue;
      if (b !== GR && b !== HE) continue;
      if (steep || g < 5 || g > 48) continue;
      if (Math.hypot(x - sx, z - sz) < 36 || Math.hypot(x - bx, z - bz) < 80) continue;
      const p = hs(x * 0.37 + 4.1, z * 0.91 - 2.2);
      const band = g < 28 ? 0.11 : 0.06;
      if (p > band) continue;
      const hgt = 8 + (hs(x, z) * 7 | 0);
      if (top + 1 + hgt + 2 >= WH - 1) continue;
      for (let k = 0; k < hgt; k++) world[base + (top + 1 + k) * D] = LOG;
      for (let dy = hgt - 5; dy <= hgt + 1; dy++) {
        const r = Math.max(0, Math.ceil((hgt + 1 - dy) * 0.5));
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz > r * r + 1 || (!dx && !dz && dy < hgt)) continue;
          const i = ((x + dx) * WH + top + 1 + dy) * D + z + dz;
          if (i >= 0 && i < world.length && !world[i]) world[i] = LEAF;
        }
      }
      nPine++;
    }
    U.resnow = nSnow; U.rstone = nStone; U.pines = nPine; U.shore = nShore;
    U.snowKeep = nKeep; U.landN = nLand;
    U.snowFrac = nLand ? +(nKeep / nLand).toFixed(4) : 0;
    U.surfMs = Math.round(performance.now() - t0);
    try { const A2 = window.__c341; U.finAfter = A2 ? (A2.ms || 0) : 0; U.finRuns = A2 ? (A2.runs || 0) : 0; } catch (_) {}
    return nPine;
  }
  /* t1415 (GLX-PY1415, v1.2.149): the same surface paint as finishScaledSurface() above, as a generator that pauses every few ms
     so a world finishing in the background does not freeze the game. The original is unchanged (window.__noPY1415 = 1 uses it). */
  function* finishScaledSurfaceG1415() {
    let __t1415 = performance.now(); const __due1415 = function () { return performance.now() - __t1415 > ((window.__glenLoad && __glenLoad.sliceMs1415) || 8); };
    /* One pass to cache g from hT, one pass to paint. Top = SEA+g-1, no y-scan.
       Replaces resurfaceSnow + morePines. */
    if (!isScaled() || !world) return 0;
    const t0 = performance.now();
    U.surfMs = -1;
    const SN = T.PACKSNOW || T.SNOW, HE = T.HEATHER || T.GRASS, GR = T.GRASS, DT = T.DIRT;
    const ST = T.STONE, SL = T.SLATE || ST;
    const LOG = T.PINELOG || T.LOG, LEAF = T.PINELEAVES || T.LEAVES;
    const WH = (typeof H === 'number' ? H : NEW_H);
    const A = window.__c341;
    const ht = (x, z) => { try { return A && A.hT ? A.hT(x, z) : [0, 0, 0, 0]; } catch (_) { return [0, 0, 0, 0]; } };
    const [sx, sz] = U.spawn ? [U.spawn[0], U.spawn[2]] : (g9spawn ? [g9spawn[0], g9spawn[2]] : [W >> 1, D >> 1]);
    const bx = U.ben ? U.ben[0] : -1e9, bz = U.ben ? U.ben[1] : -1e9;
    const N = W * D;
    const G = new Int16Array(N);
    const VK = new Array(N), HI = new Uint8Array(N);
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { if (z === 0) if (__due1415()) { yield 0; __t1415 = performance.now(); }
      const h = ht(x, z); G[x * D + z] = h[0] | 0; VK[x * D + z] = h[3] || 0; HI[x * D + z] = Math.round((h[1] || 0) * 100);
    }
    /* Snow only on true summits (a real drop to a neighbour, not a flat cap)
       and north-facing crests. Then keep the best ~8% of land so a single
       cap-height bucket cannot paint a third of the map white. */
    let landHint = 0;
    const candC = [], candS = [];
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) { if (z === 1) if (__due1415()) { yield 0; __t1415 = performance.now(); }
      const c = x * D + z, g = G[c];
      if (g <= 0) continue;
      landHint++;
      const n0 = G[c - 1], n1 = G[c + 1], n2 = G[c - D], n3 = G[c + D];
      const slope = Math.max(Math.abs(g - n3), Math.abs(g - n1), Math.abs(g - n0), Math.abs(g - n2));
      const nFace = g - n0;
      const relief = g - Math.min(n0, n1, n2, n3);
      const localMax = g >= n0 && g >= n1 && g >= n2 && g >= n3;
      const truePeak = localMax && relief >= 2 && slope <= 2 && g >= 58;
      const northCrest = nFace >= 2 && slope <= 2 && g >= 62 && g >= Math.max(n1, n2, n3) - 1;
      /* slope===0 is a real cap/plateau, not a stair tread (slope>=1) that
         would paint the visible wall white. */
      const highFlat = g >= 66 && slope === 0;
      if (truePeak || northCrest || highFlat) {
        candC.push(c);
        candS.push((truePeak ? 400 : 0) + (northCrest ? 200 : 0) + g * 8 + relief * 6 + Math.max(0, nFace) * 2);
      }
    }
    const snowTarget = Math.max(1, Math.round(landHint * 0.07));
    const keepSnowAt = new Uint8Array(N);
    if (candC.length && candC.length > snowTarget) {
      const order = candC.map((_, i) => i);
      order.sort((a, b) => candS[b] - candS[a]);
      for (let i = 0; i < snowTarget; i++) keepSnowAt[candC[order[i]]] = 1;
    } else {
      for (let i = 0; i < candC.length; i++) keepSnowAt[candC[i]] = 1;
    }
    U.snowMinG = 0; U.snowTarget = snowTarget; U.snowCand = candC.length;
    const DS = T.DEEPSLATE || ST, BL = T.BLACKSTONE || DS, BA = T.BASALT || T.BASALTCOL || BL;
    /* t1326 (v1.2.116): Highland rock reads as layered grey crag with rusty
       orange/brown bands (Torridon red sandstone in the NW), like the refs,
       instead of a per-column salt-and-pepper of four dark rocks and slate
       roof tiles. Bands follow height (contour layering), tilt slowly across
       the map and a few columns carry vertical rust streaks. Volcanic ground
       (Ben Glencraft) keeps its dark rock. New 2x worlds only. */
    const RS = T.RSAND || ST, GV = T.GRAVEL || ST, S16 = U.strata !== 0;
    const nwX = (() => { try { return xzLL(57.3, -5.0)[0]; } catch (_) { return -1e9; } })();
    const strataAt = (x, y, z) => {
      const off = (fbm(x / 300 + 11, z / 300 - 7) - 0.5) * 9 + (fbm(x / 46 - 3, z / 46 + 5) - 0.5) * 4.5;
      const band = Math.floor((y + off) / 3);
      const hb = hs(band * 7.13 + 0.37, 1.91 + band * 0.11);
      const nw = x < nwX ? 1 : 0, pR = nw ? 0.24 : 0.12;
      if (hb < pR) return RS;
      if (hs(x * 0.93 + 0.5, z * 0.71 - 1.3) < (nw ? 0.08 : 0.045) && hs(band * 1.7, 3.3) < 0.7) return RS;
      /* T.STONE reads pale tan in daylight, so the crag body is the darker
         grey stone with lighter gravel layers between. */
      return hb < pR + 0.26 ? GV : DS;
    };
    U.strataAt = strataAt;
    const rockAt = (x, z, g, slope, vk) => {
      const u = hs(x * 0.51 + 1.7, z * 0.37 - 4.2);
      if (vk === 'b' || vk === 'l') return u < 0.6 ? BL : BA;
      if (vk === 'r') return u < 0.45 ? BA : (u < 0.75 ? SL : ST);
      /* Steep faces and high slopes: dark rock, not pale stone that reads as snow. */
      if (slope >= 3 || g > 40) {
        if (u < 0.34) return DS;
        if (u < 0.58) return BA;
        if (u < 0.78) return SL;
        return BL;
      }
      return u < 0.5 ? SL : ST;
    };
    /* the black castle keeps its dark rock (no strata bands round it) */
    const BKC = (() => { try { const k = ((typeof g9castles !== 'undefined' && g9castles) || []).find(c => c[0] === 'black'); return k ? [k[1], k[2], (170 * W / 864) ** 2] : null; } catch (_) { return null; } })();
    const nearBlack = (x, z) => !!BKC && (x - BKC[0]) ** 2 + (z - BKC[1]) ** 2 < BKC[2];
    if (MC.elig()) {
      /* t1327: Minecraft-style surface and trees for MC worlds (the old pass below is kept for older worlds).
         Grass on gentle ground at every height, rock (strata) only on steep faces, snow on high peaks,
         purple heather moor, beaches/stony shores from scot, and forests in patches with big
         species-specific trees so each region reads as a landmark. */
      const r = yield* mcPaint(G, VK, HI);
      U.surfMs = Math.round(performance.now() - t0);
      try { const A2 = window.__c341; U.finAfter = A2 ? (A2.ms || 0) : 0; U.finRuns = A2 ? (A2.runs || 0) : 0; } catch (_) {}
      return r;
    }
    function* mcPaint(G, VK, HI) {
      const cap = WH - SEA - 8, occ = new Uint8Array(N);
      const PL = T.PINELOG || T.LOG, PF = T.PINELEAVES || T.LEAVES, BLg = T.BIRCHLOG || T.LOG, BF = T.BIRCHLEAVES || T.LEAVES, OL = T.LOG, OF = T.LEAVES,
        AL = T.ALDERLOG || T.LOG, AF = T.ALDERLEAVES || T.LEAVES, RL = T.ROWANLOG || BLg, RF = T.ROWANLEAVES || BF, JF = T.JUNIPERLEAVES || PF, YL = T.YEWLOG || T.LOG, YF = T.YEWLEAVES || T.LEAVES;
      const NAT = new Set([GR, HE, DT, ST, SN, T.SNOW, T.SAND, GV, DS, SL].filter(v => v));
      const set = (x, y, z, b, force) => { if (x < 1 || z < 1 || x >= W - 1 || z >= D - 1 || y < 1 || y >= WH - 1) return; const i = (x * WH + y) * D + z; if (force || !world[i]) world[i] = b; };
      const blob = (cx, cy, cz, r, F) => { const r2 = r * r + 0.6; for (let dx = -Math.ceil(r); dx <= r; dx++) for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dz = -Math.ceil(r); dz <= r; dz++) { const d2 = dx * dx + dy * dy * 1.3 + dz * dz; if (d2 <= r2 && !(d2 > r2 - 1.2 && hs(cx + dx * 3.1 + dy, cz + dz * 2.7 - dy) < 0.35)) set(cx + dx, cy + dy, cz + dz, F); } };
      const trunk = (x, y, z, h, Lg, w2) => { for (let k = 0; k < h; k++) { set(x, y + k, z, Lg, true); if (w2) { set(x + 1, y + k, z, Lg, true); set(x, y + k, z + 1, Lg, true); set(x + 1, y + k, z + 1, Lg, true); } } };
      /* tall Scots pine: bare trunk, conical layers that end in a broad flat crown; mega variant has a 2x2 trunk */
      const pine = (x, y, z, u) => { const mega = u < 0.15, h = mega ? 22 + (u * 60 | 0) % 7 : 15 + (u * 97 | 0) % 7, w2 = mega ? 1 : 0; trunk(x, y, z, h, PL, w2);
        const c0 = Math.round(h * (mega ? 0.45 : 0.55)), R = mega ? 5.6 : 4.0, flat = hs(x * 1.3, z * 0.7) < 0.35;
        for (let k = c0; k <= h + 1; k++) { const t = (k - c0) / (h + 1 - c0); let r = flat ? (t < 0.6 ? R * (0.45 + 0.4 * t) : R * (1.1 - t * 0.9)) : R * (1 - t) + 0.6; if (!flat && (k - c0) % 2 === 1) r -= 0.9; r = Math.max(0.6, r);
          const ri = Math.ceil(r); for (let dx = -ri; dx <= ri + w2; dx++) for (let dz = -ri; dz <= ri + w2; dz++) { const ex = dx > 0 && w2 ? dx - 1 : dx, ez = dz > 0 && w2 ? dz - 1 : dz; if (ex * ex + ez * ez <= r * r + 0.3) set(x + dx, y + k, z + dz, PF); } } };
      const birch = (x, y, z, u) => { const h = 11 + (u * 89 | 0) % 5; trunk(x, y, z, h, BLg); for (let k = h - 4; k <= h + 1; k++) { const r = k > h - 1 ? 1.6 : 2.8; const ri = Math.ceil(r); for (let dx = -ri; dx <= ri; dx++) for (let dz = -ri; dz <= ri; dz++) if (dx * dx + dz * dz <= r * r + 0.5 && hs(x + dx * 5.3, z + dz * 4.1 + k) > 0.12) set(x + dx, y + k, z + dz, BF); } };
      /* big oak: thick trunk with 3-4 branches, each ending in a leaf cluster, plus a crown */
      const oak = (x, y, z, u, Lg, F) => { const big = u < 0.85, h = big ? 8 + (u * 31 | 0) % 4 : 6 + (u * 13 | 0) % 2; trunk(x, y, z, h, Lg);
        if (!big) { blob(x, y + h, z, 3.4, F); return; }
        const nb = 4 + (u * 7 | 0) % 2; for (let b = 0; b < nb; b++) { const a = b / nb * 6.283 + u * 9, L = 4 + (hs(x + b, z - b) * 2 | 0), by = y + h - 2 - (b % 2);
          for (let k = 1; k <= L; k++) set(Math.round(x + Math.cos(a) * k), by + (k >> 1), Math.round(z + Math.sin(a) * k), Lg, true);
          blob(Math.round(x + Math.cos(a) * L), by + (L >> 1) + 1, Math.round(z + Math.sin(a) * L), 3.0, F); }
        blob(x, y + h + 1, z, 4.2, F); };
      const juniper = (x, y, z, u) => { set(x, y, z, PL, true); blob(x, y + 1, z, 1.4 + u, JF); };
      const yew = (x, y, z, u) => { trunk(x, y, z, 6, YL); blob(x, y + 5, z, 4.8 + u * 0.8, YF); blob(x, y + 9, z, 3.2, YF); };
      const [scX, scZ] = [sx, sz];
      const biomeAt = (x, z, hi) => { if (nearBlack(x, z)) return 'alder'; if (Math.hypot(x - scX, z - scZ) < 120) return 'oak';
        const ll = __c339.fll(x, z), la = ll[0], lo = ll[1], fl = 56.0 + (lo + 4.7) * 0.38, m = fbm(x / 160 + 7, z / 160 - 3);
        if (MC.g1340 && la) { /* t1340: the painted map picks heather moor and dense pine/yew forest; blended edges via noise */
          const pm = MC.mapAt(la, lo), e = (fbm(x / 37 - 2, z / 37 + 9) - 0.5) * 0.3;
          if (pm[1] + e > 0.42) return 'moor';
          if (pm[2] + e > 0.55) return la > fl ? 'pine' : 'yew';
          if (pm[0] + e > 0.5 && la > fl) return m > 0.5 ? 'moor' : 'scrub'; }
        if (la > fl + 0.05) return m > 0.56 ? 'moor' : (m < 0.3 && hi < 0.7 ? 'rowan' : 'pine');
        if (lo < -4.9) return m > 0.55 ? 'moor' : 'scrub';
        if (la >= 55.75) { if (lo > -3.6) return m < 0.3 ? 'moor' : 'yew'; return m > 0.62 ? 'oak' : (m < 0.46 ? 'moor' : (m > 0.54 ? 'oak' : 'birch')); }
        if (la < 55.6 && lo > -3.3) return 'alder'; return m > 0.55 ? 'yew' : 'moor'; };
      const mcRock = (x, y, z) => { const off = (fbm(x / 300 + 11, z / 300 - 7) - 0.5) * 9 + (fbm(x / 46 - 3, z / 46 + 5) - 0.5) * 4.5, band = Math.floor((y + off) / 3), hb = hs(band * 7.13 + 0.37, 1.91 + band * 0.11);
        return hb < 0.17 ? GV : ST; };
      const DEN = {pine: 0.024, rowan: 0.016, birch: 0.02, oak: 0.016, alder: 0.022, yew: 0.05, moor: 0.0015, scrub: 0.03};
      let nSnow = 0, nStone = 0, nTree = 0, nHe = 0, nLand = 0;
      for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) { if (z === 1) if (__due1415()) { yield 0; __t1415 = performance.now(); }
        const c = x * D + z, g = G[c]; if (g <= 0) continue; const vk = VK[c]; if (vk === 'b' || vk === 'l' || vk === 'r') continue;
        const top = SEA + g - 1, base = x * WH * D + z; if (top < 1 || top >= WH - 1) continue; let b = world[base + top * D]; if (!NAT.has(b)) continue; nLand++;
        const n0 = G[c - 1], n1 = G[c + 1], n2 = G[c - D], n3 = G[c + D], slope = Math.max(Math.abs(g - n0), Math.abs(g - n1), Math.abs(g - n2), Math.abs(g - n3)), hi = HI[c] / 100;
        const tall = MC.g1356 && cap > 41;   /* t1356: full-height world - snow and rock follow the real peaks, not the 128-row ceiling */
        const snowLine = (tall ? 52 : Math.max(31, cap - 10)) + 6 * (fbm(x / 70 + 1, z / 70 - 4) - 0.5) - (x < nwX ? 2 : 0);
        /* t1338: white caps on the peaks, steep ones too (only sheer faces stay stone); patchy snow just below the line */
        const peaky = g >= snowLine - 4 && (() => { let mn = g; for (let a = 0; a < 8; a++) { const xx = Math.round(x + 6 * Math.cos(a * 0.785)), zz = Math.round(z + 6 * Math.sin(a * 0.785)); if (xx > 0 && zz > 0 && xx < W && zz < D) mn = Math.min(mn, G[xx * D + zz]); } return g - mn >= 3; })();
        if (hi > 0.25 && peaky && (g >= snowLine && slope <= 5 || g >= snowLine - 4 && slope <= 2 && fbm(x / 13 - 6, z / 13 + 2) > 0.55)) { world[base + top * D] = SN; if (top > 1 && world[base + (top - 1) * D] === DT) world[base + (top - 1) * D] = ST; nSnow++; continue; }
        if ((slope >= 3 || (slope >= 2 && g >= (tall ? 40 : 22))) && b !== T.SAND) {
          const lay = !nearBlack(x, z); world[base + top * D] = lay ? mcRock(x, top, z) : rockAt(x, z, g, slope, vk); nStone++;
          const y0 = Math.max(SEA + 1, SEA + Math.min(n0, n1, n2, n3)); for (let y = y0; y < top; y++) { const cur = world[base + y * D]; if (cur === ST || cur === DT || cur === GR || cur === DS) world[base + y * D] = lay ? mcRock(x, y, z) : rockAt(x, z, g, slope, vk); }
          continue; }
        if (b === SN || b === T.SNOW || b === ST || b === GV || b === DS || b === SL) { if (g > 3) { world[base + top * D] = GR; if (top > 1 && world[base + (top - 1) * D] === ST) world[base + (top - 1) * D] = DT; b = GR; } }
        if (b !== GR && b !== HE) continue;
        const bio = biomeAt(x, z, hi);
        if (bio === 'moor' || (bio === 'pine' && g > 22 && fbm(x / 40 + 3, z / 40) > 0.58)) { if (fbm(x / 11 + 5, z / 11 - 1) > 0.3) { world[base + top * D] = HE; b = HE; nHe++; } }
        else if (bio === 'scrub' && T.PEAT && fbm(x / 9 - 3, z / 9 + 8) > 0.5) { world[base + top * D] = T.PEAT; b = T.PEAT; }
        else if (b === HE) { world[base + top * D] = GR; b = GR; }
        if (slope > 2 || g < 3 || g >= snowLine - 3 || x < 6 || z < 6 || x >= W - 6 || z >= D - 6 || Math.hypot(x - sx, z - sz) < 14 || Math.hypot(x - bx, z - bz) < 80) continue;
        const fm = fbm(x / 150 + 20, z / 150 - 9), dens = bio === 'yew' ? DEN.yew : DEN[bio] * (fm > 0.47 ? Math.min(1, (fm - 0.47) / 0.12) : 0.06);
        const p = hs(x * 0.37 + 4.1, z * 0.91 - 2.2); if (p >= dens) continue;
        let busy = false; const RR = bio === 'yew' ? 5 : 8; for (let dx = -RR; dx <= RR && !busy; dx++) for (let dz = -RR; dz <= RR; dz++) if (occ[c + dx * D + dz]) { busy = true; break; } if (busy) continue;
        occ[c] = 1; const u = hs(x * 1.7 - 3, z * 2.3 + 1), y = top + 1;
        if (bio === 'pine') pine(x, y, z, u); else if (bio === 'birch') birch(x, y, z, u); else if (bio === 'rowan') birch(x, y, z, u * 0.5), set(x, y + 9, z, RF);
        else if (bio === 'oak') oak(x, y, z, u, OL, OF); else if (bio === 'alder') oak(x, y, z, u + 0.4, AL, AF); else if (bio === 'yew') yew(x, y, z, u); else juniper(x, y, z, u);
        nTree++; }
      U.resnow = nSnow; U.rstone = nStone; U.pines = nTree; U.heath = nHe; U.landN = nLand; MC.trees = nTree; MC.paint = 1;
      return nTree; }
    let nSnow = 0, nStone = 0, nPine = 0, nKeep = 0, nLand = 0, nShore = 0;
    const [shX, shZ] = (() => { try { return xzLL(57.31, -4.36); } catch (_) { return [-1e9, -1e9]; } })();
    for (let x = 1; x < W - 1; x++) for (let z = 1; z < D - 1; z++) { if (z === 1) if (__due1415()) { yield 0; __t1415 = performance.now(); }
      const c = x * D + z, g = G[c];
      if (g <= 0) continue;
      let top = SEA + g - 1;
      const base = x * WH * D + z;
      if (top >= WH - 2) top = WH - 3;
      let b = (top > SEA) ? world[base + top * D] : 0;
      if (!b && top > SEA) {
        const y0 = Math.min(WH - 2, top + 10), y1 = Math.max(SEA + 1, top - 10);
        for (let y = y0; y >= y1; y--) { const bb = world[base + y * D]; if (bb) { top = y; b = bb; break; } }
      }
      if (!b || top <= SEA) continue;
      nLand++;
      const slope = Math.max(Math.abs(g - G[c + D]), Math.abs(g - G[c + 1]), Math.abs(g - G[c - 1]), Math.abs(g - G[c - D]));
      const steep = slope >= 4;
      /* z decreases to the north (LAT0-lat)*K, so a north face goes downhill toward -z. */
      const nFace = g - G[c - 1];
      const localMax = g >= G[c - 1] && g >= G[c + 1] && g >= G[c - D] && g >= G[c + D];
      const eligSnow = !!keepSnowAt[c];
      const isSnow = (b === SN || b === T.SNOW);
      if (eligSnow) {
        if (!isSnow) world[base + top * D] = SN;
        b = SN; nKeep++;
      } else if (S16 && slope <= 1 && VK[c] !== 'b' && VK[c] !== 'l' && VK[c] !== 'r' && (isSnow || ((g > 36) && (b === GR || b === HE)))) {
        /* t1326: gentle high ground stays green (stepped grass terraces up to
           the crags, as in the refs); only true summits keep snow. */
        if (isSnow) { world[base + top * D] = GR; if (top > 1 && world[base + (top - 1) * D] === ST) world[base + (top - 1) * D] = DT; b = GR; nSnow++; }
      } else if (isSnow || (g > 14 && steep && (b === GR || b === HE)) || (g > 36 && (b === GR || b === HE))) {
        const vkc = VK[c], lay = S16 && vkc !== 'b' && vkc !== 'l' && vkc !== 'r' && !nearBlack(x, z);
        /* flat high tops: grey scree in soft patches (bare rock tops read as sand in sunlight) */
        const rk = lay ? strataAt(x, top, z) : rockAt(x, z, g, slope, vkc);
        world[base + top * D] = rk;
        if (top > 1) {
          const u = world[base + (top - 1) * D];
          if (u === ST || u === SN || u === T.SNOW || u === DT || u === GR || u === HE || u === SL) world[base + (top - 1) * D] = lay ? strataAt(x, top - 1, z) : rk;
        }
        b = rk;
        if (isSnow) nSnow++; else nStone++;
        /* Official scot leaves pale T.STONE on the column under the top;
           on steep faces those sides are what you see from spawn. */
        if (steep || (lay && slope >= 2)) {
          const nMax = lay ? Math.min(G[c - 1], G[c + 1], G[c - D], G[c + D]) : Math.max(G[c - 1], G[c + 1], G[c - D], G[c + D]);
          const y0 = Math.max(SEA + 1, SEA + nMax);
          for (let y = y0; y < top; y++) {
            const cur = world[base + y * D];
            if (cur === ST || cur === SN || cur === T.SNOW || cur === SL || cur === DS || cur === BA || cur === BL || (lay && cur === DT)) world[base + y * D] = lay ? strataAt(x, y, z) : rk;
          }
        }
      }
      /* t1326: Highland lochs and sea lochs get stony shores (grey stone and
         gravel in soft patches), not sand or grass to the water's edge. */
      if (S16 && g <= 3 && HI[c] >= 30 && (b === GR || b === HE || b === T.SAND) && (G[c - 1] <= 0 || G[c + 1] <= 0 || G[c - D] <= 0 || G[c + D] <= 0)
        && Math.hypot(x - sx, z - sz) > 40 && Math.hypot(x - shX, z - shZ) > 40) {
        const sb = fbm(x / 9 + 4, z / 9 - 2) > 0.52 ? ST : GV;
        world[base + top * D] = sb; if (top > 1 && world[base + (top - 1) * D] === DT) world[base + (top - 1) * D] = GV;
        b = sb; nShore++;
      }
      if (x < 6 || z < 6 || x >= W - 6 || z >= D - 6) continue;
      if (b !== GR && b !== HE) continue;
      if (steep || g < 5 || g > 48) continue;
      if (Math.hypot(x - sx, z - sz) < 36 || Math.hypot(x - bx, z - bz) < 80) continue;
      const p = hs(x * 0.37 + 4.1, z * 0.91 - 2.2);
      const band = g < 28 ? 0.11 : 0.06;
      if (p > band) continue;
      const hgt = 8 + (hs(x, z) * 7 | 0);
      if (top + 1 + hgt + 2 >= WH - 1) continue;
      for (let k = 0; k < hgt; k++) world[base + (top + 1 + k) * D] = LOG;
      for (let dy = hgt - 5; dy <= hgt + 1; dy++) {
        const r = Math.max(0, Math.ceil((hgt + 1 - dy) * 0.5));
        for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz > r * r + 1 || (!dx && !dz && dy < hgt)) continue;
          const i = ((x + dx) * WH + top + 1 + dy) * D + z + dz;
          if (i >= 0 && i < world.length && !world[i]) world[i] = LEAF;
        }
      }
      nPine++;
    }
    U.resnow = nSnow; U.rstone = nStone; U.pines = nPine; U.shore = nShore;
    U.snowKeep = nKeep; U.landN = nLand;
    U.snowFrac = nLand ? +(nKeep / nLand).toFixed(4) : 0;
    U.surfMs = Math.round(performance.now() - t0);
    try { const A2 = window.__c341; U.finAfter = A2 ? (A2.ms || 0) : 0; U.finRuns = A2 ? (A2.runs || 0) : 0; } catch (_) {}
    return nPine;
  }
  U.finishScaledSurface = finishScaledSurface;

  try {
    const A = window.__c341;
    if (A && A.scot) {
      const s0 = A.scot;
      A.scot = function () {
        const r = s0.apply(this, arguments);
        try {
          if (isScaled()) { finishScaledSurface(); retargetSpawn(); placeBen(); }
        } catch (er) { ERR('after', er); }
        return r;
      };
    }
  } catch (e) { ERR('scot', e); }

  /* t1313: on a 2x world the loading tick still runs placeDecor (W !== the
     official NEW_W), and its groundTop calls go through the whole solid()
     wrapper chain from the sky down for all 3M columns: ~600 s on this box,
     so new worlds sat on "Ready! 100%". Same rule, raw array scan. */
  try {
    const pd0 = placeDecor;
    placeDecor = function () {
      if (!isScaled() || typeof groundTop !== 'function') return pd0.apply(this, arguments);
      const gt0 = groundTop, t0 = performance.now();
      const WA = T.WATER, LA = T.LAVA, TO = T.TORCH;
      groundTop = function (x, z) {
        if (x < 0 || z < 0 || x >= W || z >= D) return gt0.apply(this, arguments);
        const base = x * H * D + z;
        for (let y = H - 1; y >= 0; y--) { const b = world[base + y * D]; if (b && b !== WA && b !== LA && b !== TO && PLANT[b] !== 1) return y; }
        return 0;
      };
      try { return pd0.apply(this, arguments); }
      finally { groundTop = gt0; U.decorMs = Math.round(performance.now() - t0); }
    };
  } catch (e) { ERR('decor', e); }

  try {
    const gf = g9findSpawn;
    g9findSpawn = function () {
      if (isScaled()) { const s = retargetSpawn(); if (s) return s; }
      return gf.apply(this, arguments);
    };
  } catch (e) { ERR('sp', e); }

  try {
    const sws = setWorldSize;
    setWorldSize = function (n) {
      try {
        if (U.want && n === BASE_W) n = NEW_W;
        /* t1293b: do not set H=NEW_H before official allocate — that made
           the first 2x world array 764 MB, then shrink+expand peaked at 1.21 GiB. */
      } catch (_) {}
      let r;
      /* t1313: a new 2x world reserves one buffer sized for NEW_H up front and
         generates in a BASE_H view of it, so expandWorldH can grow in place. */
      if (U.want && n === NEW_W && typeof H === 'number' && H < NEW_H && !(typeof DIM !== 'undefined' && DIM && DIM.cur) && !(n === W && world && world.length === W * H * D)) {
        W = n; D = n; world = null;
        try { world = new Uint16Array(new ArrayBuffer(W * NEW_H * D * 2), 0, W * H * D); U.reserved = 1; }
        catch (e) { ERR('reserve', e); world = new Uint16Array(W * H * D); }
      } else r = sws.call(this, n);
      try { applyProj(); } catch (e) { ERR('sws', e); }
      return r;
    };
  } catch (e) { ERR('size', e); }

  try {
    const gen0 = generate;
    generate = function () {
      const want = !!(U.want && (W === NEW_W || (typeof W === 'number' && W >= 1600)));
      const t0 = performance.now();
      let yielded = false;
      try {
        /* Never shrink a world that already finished official generate
           (would wipe voxels). glenLoad slices resume at BASE_H. */
        const done = !!(U._expanded || (window.__glenLoad && __glenLoad.genDone));
        if (want && H === NEW_H && !done) { shrinkWorldH(BASE_H); U._shrunk = 1; }
        return gen0.apply(this, arguments);
      } catch (e) {
        const L = window.__glenLoad;
        if (L && e === L.YIELD) { yielded = true; throw e; }
        throw e;
      } finally {
        const L = window.__glenLoad;
        const mid = !!(L && L._g9 && !L.genDone);
        if (want && H === BASE_H && !yielded && !mid) {
          try { expandWorldH(NEW_H); U._expanded = 1; } catch (e) { ERR('exp', e); }
        }
        U._genAcc = (U._genAcc || 0) + (performance.now() - t0);
        if (!yielded && !mid) U.genMs = Math.round(U._genAcc);
      }
    };
  } catch (e) { ERR('gen', e); }

  try {
    const ew = enterWorld;
    enterWorld = function (save) {
      try {
        const qa = /(?:\?|&)qa=/.test(location.search || '');
        if (qa || save) U.want = 0;
      } catch (_) {}
      return ew.apply(this, arguments);
    };
  } catch (e) { ERR('ew', e); }

  try {
    const se = serialize;
    serialize = function () {
      const d = se.apply(this, arguments);
      try { if (d && !DIM.cur && isScaled()) d.v1308 = {s: SCALE, h: (typeof H === 'number' ? H : NEW_H)}; } catch (_) {}
      return d;
    };
  } catch (e) { ERR('ser', e); }

  try {
    const ap = applySave;
    applySave = function (d) {
      try {
        if (d && !d.dim && d.W >= 1600 && d.H) H = d.H;
      } catch (_) {}
      const r = ap.apply(this, arguments);
      try { applyProj(); } catch (e) { ERR('ap', e); }
      return r;
    };
  } catch (e) { ERR('ap0', e); }

  try {
    const qa = () => { try { return /(?:\?|&)qa=/.test(location.search || ''); } catch (_) { return false; } };
    const btn = document.getElementById('createGo');
    if (btn) btn.addEventListener('click', () => { try { if (!qa() && !window.__isIOS && !(window.innerWidth <= 960 || (navigator.maxTouchPoints || 0) > 0)) U.want = 1; } catch (_) {} }, true);
  } catch (e) { ERR('btn', e); }
  try { applyProj(); } catch (e) { ERR('boot', e); }
  try {
    const st0 = solidTop;
    solidTop = function (x, z) {
      if (!isScaled()) return st0.apply(this, arguments);
      stAlloc();
      x = x | 0; z = z | 0;
      if (stC && x >= 0 && z >= 0 && x < stW && z < stD) {
        const i = x * stD + z, hit = stC[i];
        if (hit >= 0) return hit;
        const y = st0.apply(this, arguments);
        stC[i] = y;
        return y;
      }
      return st0.apply(this, arguments);
    };
  } catch (e) { ERR('st', e); }
  try {
    const sb0 = setB;
    setB = function (x, y, z, b) {
      const r = sb0.apply(this, arguments);
      try { if (isScaled()) stInv(x | 0, z | 0); } catch (_) {}
      return r;
    };
  } catch (e) { ERR('stb', e); }

  setInterval(() => { try { if (isScaled() && window.__c339 && __c339.K !== NEW_K) applyProj(); } catch (_) {} }, 2000);
  /* C341 migrate calls its local scot(), not the wrapped A.scot. Re-run
     finish whenever official scot has completed (including a later pass). */
  setInterval(() => {
    try {
      if (!isScaled() || !world) return;
      const A = window.__c341;
      if (!(A && A.done)) return;
      const ms = A.ms || 0, runs = A.runs || 0;
      if (U.surfMs != null && U.finAfter === ms && U.finRuns === runs) return;
      /* t1415 (GLX-PY1415): in play, paint the surface in small slices (one frame between them) instead of one long freeze. */
      if (!window.__noPY1415 && typeof started !== 'undefined' && started && window.__glenLoad && __glenLoad.playYield1415) {
        if (U.fin1415) return;
        U.fin1415 = 1; U.finSlices1415 = 0;
        (async function () {
          try { const g = finishScaledSurfaceG1415(); while (!g.next().done) { U.finSlices1415++; await __glenLoad.playYield1415(); } retargetSpawn(); placeBen(); try { dirtyAll = true; } catch (_) {} }
          catch (e) { ERR('fin1415', e); } finally { U.fin1415 = 0; }
        })();
        return;
      }
      finishScaledSurface(); retargetSpawn(); placeBen();
    } catch (e) { ERR('fin', e); }
  }, 400);

  /* 2x only: keep fog.far (stream radius / 121-chunk ring) but start the
     haze later and tint it blue-grey so far peaks read as rock silhouettes
     instead of a milky white sheet. */
  try {
    const us = updateSky;
    updateSky = function () {
      const r = us.apply(this, arguments);
      try {
        if (!isScaled() || !scene || !scene.fog || scene.fog.isFogExp2) return r;
        if (typeof DIM !== 'undefined' && DIM.cur) return r;
        if (typeof P !== 'undefined' && P && P.y < SEA - 8) return r;
        const f = scene.fog, far = f.far;
        if (far > 40 && f.near < far * 0.58) f.near = far * 0.58;
        const c = f.color, lum = (c.r + c.g + c.b) / 3;
        if (lum > 0.58) {
          c.r = c.r * 0.62 + 0.42 * 0.38;
          c.g = c.g * 0.62 + 0.50 * 0.38;
          c.b = c.b * 0.62 + 0.62 * 0.38;
          if (scene.background && scene.background.isColor) {
            const b = scene.background, bl = (b.r + b.g + b.b) / 3;
            if (bl > 0.7) { b.r = c.r; b.g = c.g; b.b = c.b; }
          }
        }
      } catch (e) { ERR('fog', e); }
      return r;
    };
  } catch (e) { ERR('fog0', e); }
})();


/* GLX-V1312 (t1293b): create-world load — keep the loading screen up until
   generate has finished and the spawn ring is meshed (official 20s/45s clocks
   start when the loading screen opens, so an ~86s 2x generate already expired
   them). Also tidy c122 to a single adaptive sunset wallpaper. */
(function v1312() {
  const U = window.__v1312 = {err: null, ok: 0, pendingNone: 0, spawnReady: 0, hold: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  try {
    const pick4k = (window.__v1312pre && __v1312pre.pick4k) || function () {
      try { return (innerWidth * (devicePixelRatio || 1)) >= 2560; } catch (_) { return false; }
    };
    const sunsetUrl = function () { return pick4k() ? 'bg/sunset-4k.webp' : 'bg/sunset.webp'; };
    document.querySelectorAll('.c122bg').forEach(function (box) {
      const kids = [...box.querySelectorAll('i')];
      let keep = null;
      kids.forEach(function (im, i) {
        const bg = (im.style && im.style.backgroundImage) || '';
        if (!keep && (/sunset/i.test(bg) || i === 0)) keep = im;
        else im.remove();
      });
      if (keep) {
        keep.style.backgroundImage = 'url(' + sunsetUrl() + ')';
        keep.dataset.ok = 1;
        keep.classList.add('on');
      }
    });
    const scaled = function () {
      try { return !!(window.__v1308 && __v1308.isScaled && __v1308.isScaled()); } catch (_) { return false; }
    };
    const want2x = function () {
      try { return !!(window.__v1308 && __v1308.want); } catch (_) { return false; }
    };
    const genBusy = function () {
      try {
        const L = window.__glenLoad;
        return !!(L && (L.held || (L._g9 && !L.genDone)));
      } catch (_) { return false; }
    };
    function meshSpawn(budget) {
      try {
        /* t1313: never set dirtyAll here. It threw away every meshed chunk and
           re-queued all 4489 2x chunks every 120 ms, so the spawn ring never
           finished and the loading screen sat on Ready 100% forever. */
        if (typeof rebuild === 'function' && ((typeof dirtyAll !== 'undefined' && dirtyAll) || (typeof dirtyCh !== 'undefined' && dirtyCh.size))) rebuild(budget || 150);
        if (typeof chunksReady === 'function') return !!chunksReady();
        if (window.chunksReady) return !!window.chunksReady();
      } catch (e) { ERR('mesh', e); }
      return false;
    }
    const ss0 = (typeof showScreen === 'function') ? showScreen : null;
    if (ss0 && !ss0.__v1312) {
      showScreen = function (name) {
        try {
          if (name === 'none' && (want2x() || scaled()) && !U.spawnReady) {
            if (genBusy() || !U.spawnReady) {
              U.pendingNone = 1;
              U.hold = 1;
              return;
            }
          }
        } catch (e) { ERR('ss', e); }
        return ss0.apply(this, arguments);
      };
      showScreen.__v1312 = 1;
    }
    function flush() {
      try {
        if (genBusy()) return;
        if (!(want2x() || scaled())) {
          if (U.pendingNone && ss0) { U.pendingNone = 0; U.spawnReady = 1; ss0('none'); }
          return;
        }
        if (U.spawnReady) {
          if (U.pendingNone && ss0) { U.pendingNone = 0; ss0('none'); }
          return;
        }
        const ok = meshSpawn(150);
        U.meshTries = (U.meshTries || 0) + 1;
        if (!U.meshT0) U.meshT0 = performance.now();
        if (ok || performance.now() - U.meshT0 > 60000) { /* v1.2.282 GLX-LOADFULL: safety timeout 60 s (was 40 tries / 15 s) */
          U.readyMs = Math.round(performance.now() - U.meshT0);
          U.spawnReady = 1;
          if (U.pendingNone && ss0) { U.pendingNone = 0; ss0('none'); }
        }
      } catch (e) { ERR('flush', e); }
    }
    setInterval(flush, 120);
    U.ok = 1;
  } catch (e) { ERR('bg', e); }
})();

