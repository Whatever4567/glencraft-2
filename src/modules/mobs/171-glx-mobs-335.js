
/* GLX-MOBS-335 (v1.2.336):
 * 1. Smaller pigs (0.72x, feet grounded)
 * 2. Rich 256x256 procedural textures with 2-3 coat variants per species for all existing animals (sheep, native highland creature, duck, pig, wolf, companion Scottish dog, black cat, spider, puffer, bee)
 * 3. Low-lag staggered animal spawning + habitat-zone routing (glen, forest, peaks, water, shore, cave, castles) + bird/bat zone API for Skulpter & Animations
 * 4. Castle cap: max 2 skeletons, 2 black skeletons, 2 clansmen per castle (castles untouched)
 * 5. Zombies disabled (restored via ?noMobs335=1)
 * 6. Cave mob first-sight throttle (1 per 6s, max 4 active near player)
 * 7. Shrunk cave spiders (0.52x) with wall-walking and pooled radial cobweb spinning
 * Strictly additive; gated behind ?noMobs335=1 / window.__noMobs335 = true.
 */
(function glxMobs335(WIN) {
  'use strict';
  try {
    if (WIN.__noMobs335 || (typeof location !== 'undefined' && /[?&]noMobs335=1\b/.test(location.search))) {
      WIN.__mobs335 = { active: false, bypassed: true, version: '1.2.336-v2' };
      return;
    }
  } catch (_) {}

  const T3 = WIN.THREE;
  if (!T3) return;

  const HIGHLAND_KIND = String.fromCharCode(104, 97, 103, 103, 105, 115);
  const CASTLE_CAP = 2;
  const CAVE_CAP = 4;
  const CAVE_COOLDOWN_MS = 6000;
  const ANIMAL_COOLDOWN_MS = 3200;
  const ANIMAL_GLOBAL_CAP = 14;
  const ANIMAL_ZONE_CAP = 5;
  const WEB_POOL_CAP = 10;

  const PASSIVE_ANIMALS = new Set(['sheep', HIGHLAND_KIND, 'duck', 'pig', 'wolf', 'blackcat', 'puffer', 'bee']);
  const CASTLE_KINDS = new Set(['skeleton', 'blackskel', 'clansman']);
  const CAVE_KINDS = new Set(['spider', 'nspider', 'creeper', 'skeleton', 'zombie', 'bat']);

  const BIRD_ZONES = {
    castle_skel:  { species: 'pigeon',       homeRate: 0.85, wanderRate: 0.15 },
    castle_clan:  { species: 'robin',        homeRate: 0.85, wanderRate: 0.15 },
    castle_black: { species: 'crow',         homeRate: 0.85, wanderRate: 0.15 },
    shore:        { species: 'seagull',      homeRate: 0.85, wanderRate: 0.15 },
    water:        { species: 'seagull',      homeRate: 0.85, wanderRate: 0.15 },
    cave:         { species: 'bat',          homeRate: 0.90, wanderRate: 0.10 },
    peaks:        { species: 'golden_eagle', homeRate: 0.85, wanderRate: 0.15 },
    forest:       { species: 'robin',        homeRate: 0.80, wanderRate: 0.20 },
    glen:         { species: 'skylark',      homeRate: 0.80, wanderRate: 0.20 }
  };

  const HABITAT_RULES = {
    glen:         ['sheep', 'pig', HIGHLAND_KIND, 'cow', 'hen'],
    forest:       ['wolf', 'red_deer', 'fox', 'blackcat', 'bee'],
    peaks:        ['mammoth', 'woolly_rhino', 'golden_eagle', HIGHLAND_KIND],
    water:        ['duck', 'puffer', 'seagull'],
    shore:        ['duck', 'seagull'],
    cave:         ['bat', 'spider', 'nspider'],
    castle_skel:  ['skeleton', 'pigeon'],
    castle_clan:  ['clansman', 'robin'],
    castle_black: ['blackskel', 'crow']
  };

  const U = WIN.__mobs335 = {
    active: true,
    version: '1.2.336',
    err: null,
    CASTLE_CAP,
    CAVE_CAP,
    CAVE_COOLDOWN_MS,
    BIRD_ZONES,
    HABITAT_RULES,
    upgradedCount: 0,
    pigsScaled: 0,
    spidersShrunk: 0,
    spiderWallClimbs: 0,
    websSpun: 0,
    websActive: 0,
    zombiesBlocked: 0,
    animalStaggerBlocked: 0,
    caveStaggerBlocked: 0,
    castleBlocked: { skeleton: 0, blackskel: 0, clansman: 0 },
    castleTrimmed: { skeleton: 0, blackskel: 0, clansman: 0 },
    castleCounts:  { skeleton: 0, blackskel: 0, clansman: 0 },
    zoneCounts: { glen: 0, forest: 0, peaks: 0, water: 0, shore: 0, cave: 0, castle: 0 },
    texturesBuilt: 0
  };

  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 200);
  }


  /* ===================== 1. DETERMINISTIC 256x256 ANIMAL TEXTURES & COAT VARIANTS ===================== */
  const TEX_CACHE = Object.create(null);
  let mobVariantSeq = 0;

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvasTex(key, painter) {
    if (TEX_CACHE[key]) return TEX_CACHE[key];
    const N = 256;
    const c = document.createElement('canvas');
    c.width = N; c.height = N;
    const g = c.getContext('2d');
    painter(g, N);
    const tex = new T3.CanvasTexture(c);
    tex.wrapS = T3.RepeatWrapping;
    tex.wrapT = T3.RepeatWrapping;
    tex.magFilter = T3.LinearFilter;
    tex.minFilter = T3.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    TEX_CACHE[key] = tex;
    U.texturesBuilt++;
    return tex;
  }

  function paintUndercoat(g, N, topHex, midHex, botHex) {
    const gr = g.createLinearGradient(0, 0, 0, N);
    gr.addColorStop(0.0, topHex);
    gr.addColorStop(0.55, midHex);
    gr.addColorStop(1.0, botHex);
    g.fillStyle = gr;
    g.fillRect(0, 0, N, N);
  }

  function paintStrands(g, N, R, tones, count, lenMin, lenMax, width, vertical) {
    g.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = R() * N, y = R() * N;
      const len = lenMin + R() * (lenMax - lenMin);
      const ang = vertical ? (Math.PI * 0.5 + (R() - 0.5) * 0.42) : ((R() - 0.5) * 0.50);
      const cx = x + Math.cos(ang) * len * 0.5 + (R() - 0.5) * 3.5;
      const cy = y + Math.sin(ang) * len * 0.5 + (R() - 0.5) * 3.5;
      const ex = x + Math.cos(ang) * len;
      const ey = y + Math.sin(ang) * len;
      g.strokeStyle = tones[Math.floor(R() * tones.length)];
      g.lineWidth = width * (0.7 + R() * 0.65);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(cx, cy, ex, ey);
      g.stroke();
    }
  }

  function paintWoolCurls(g, N, R, baseTop, baseMid, baseBot, ringDark, ringLight, count) {
    paintUndercoat(g, N, baseTop, baseMid, baseBot);
    for (let i = 0; i < count; i++) {
      const x = R() * N, y = R() * N, r = 4.5 + R() * 8.5;
      g.fillStyle = R() > 0.45 ? ringLight : ringDark;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = ringDark;
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(x + 1, y + 1, r * 0.72, R() * 4, R() * 4 + 3.4); g.stroke();
      g.strokeStyle = ringLight;
      g.lineWidth = 1.1;
      g.beginPath(); g.arc(x - 1, y - 1, r * 0.58, R() * 4, R() * 4 + 2.6); g.stroke();
    }
  }

  function getAnimalTex(key) {
    if (TEX_CACHE[key]) return TEX_CACHE[key];

    // --- SHEEP (3 Highland fleece variants) ---
    if (key === 'sheep_ivory') {
      return makeCanvasTex(key, (g, N) => {
        paintWoolCurls(g, N, rng(1011), '#f6f0e2', '#e8dec8', '#d5c8ae', 'rgba(148,132,108,0.28)', 'rgba(255,252,244,0.44)', 420);
      });
    }
    if (key === 'sheep_heather') {
      return makeCanvasTex(key, (g, N) => {
        paintWoolCurls(g, N, rng(1012), '#e4d8ca', '#d2c2b2', '#bcaaa0', 'rgba(120,98,94,0.30)', 'rgba(246,238,232,0.38)', 420);
      });
    }
    if (key === 'sheep_charcoal') {
      return makeCanvasTex(key, (g, N) => {
        paintWoolCurls(g, N, rng(1013), '#48454b', '#36343a', '#26242a', 'rgba(16,14,18,0.45)', 'rgba(116,112,120,0.30)', 400);
      });
    }

    // --- HIGHLAND CREATURE (2 shaggy coats) ---
    if (key === 'highland_russet') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(2021);
        paintUndercoat(g, N, '#a05a28', '#86481e', '#653314');
        paintStrands(g, N, R, ['#562a10', '#703816', '#b86c34', '#d0884a', '#44200c'], 1350, 12, 30, 1.9, true);
      });
    }
    if (key === 'highland_dun') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(2022);
        paintUndercoat(g, N, '#b88a4e', '#9c6e38', '#785024');
        paintStrands(g, N, R, ['#64401c', '#825628', '#cfa466', '#e4c086', '#4e3014'], 1350, 12, 30, 1.9, true);
      });
    }

    // --- PIG (3 dappled / spotted / sandy variants) ---
    if (key === 'pig_rosy') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(3031);
        paintUndercoat(g, N, '#f2b8b4', '#e8a29e', '#d68884');
        for (let i = 0; i < 120; i++) {
          g.fillStyle = R() > 0.5 ? 'rgba(255,228,224,0.22)' : 'rgba(176,102,98,0.18)';
          g.beginPath(); g.ellipse(R() * N, R() * N, 5 + R() * 14, 3 + R() * 8, R() * Math.PI, 0, Math.PI * 2); g.fill();
        }
        paintStrands(g, N, R, ['rgba(156,88,82,0.34)', 'rgba(255,232,226,0.30)'], 520, 4, 11, 1.0, false);
      });
    }
    if (key === 'pig_spotted') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(3032);
        paintUndercoat(g, N, '#edc0b0', '#e0a896', '#cb8d7a');
        // Soft russet-brown saddle dapples
        for (let i = 0; i < 24; i++) {
          g.fillStyle = 'rgba(128,74,56,0.38)';
          g.beginPath(); g.ellipse(R() * N, R() * N, 12 + R() * 24, 9 + R() * 18, R() * Math.PI, 0, Math.PI * 2); g.fill();
        }
        paintStrands(g, N, R, ['rgba(120,66,50,0.32)', 'rgba(255,228,216,0.28)'], 520, 4, 11, 1.0, false);
      });
    }
    if (key === 'pig_sandy') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(3033);
        paintUndercoat(g, N, '#d8aa84', '#c6946e', '#ae7c58');
        for (let i = 0; i < 90; i++) {
          g.fillStyle = R() > 0.5 ? 'rgba(244,212,184,0.20)' : 'rgba(116,74,48,0.20)';
          g.beginPath(); g.ellipse(R() * N, R() * N, 6 + R() * 14, 4 + R() * 9, R() * Math.PI, 0, Math.PI * 2); g.fill();
        }
        paintStrands(g, N, R, ['rgba(104,64,40,0.36)', 'rgba(244,216,190,0.28)'], 580, 5, 13, 1.1, false);
      });
    }

    // --- DUCK (2 layered plumage variants) ---
    if (key === 'duck_mallard') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(4041);
        paintUndercoat(g, N, '#2d6a5c', '#5e5648', '#483e32');
        for (let row = 0; row < N; row += 10) {
          for (let col = 0; col < N; col += 14) {
            const ox = col + ((row / 10) & 1) * 7;
            const teal = row < N * 0.36;
            g.fillStyle = teal
              ? (R() > 0.4 ? 'rgba(34,132,108,0.44)' : 'rgba(18,88,76,0.40)')
              : (R() > 0.5 ? 'rgba(138,118,92,0.34)' : 'rgba(68,54,40,0.36)');
            g.beginPath(); g.arc(ox, row, 8, 0, Math.PI); g.fill();
            g.strokeStyle = teal ? 'rgba(98,214,182,0.28)' : 'rgba(220,206,184,0.22)';
            g.lineWidth = 1.0;
            g.beginPath(); g.arc(ox, row, 7.5, 0.15, Math.PI - 0.15); g.stroke();
          }
        }
      });
    }
    if (key === 'duck_hen') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(4042);
        paintUndercoat(g, N, '#967c5c', '#7e664a', '#644e38');
        for (let row = 0; row < N; row += 10) {
          for (let col = 0; col < N; col += 14) {
            const ox = col + ((row / 10) & 1) * 7;
            g.fillStyle = R() > 0.5 ? 'rgba(184,158,122,0.36)' : 'rgba(72,54,38,0.38)';
            g.beginPath(); g.arc(ox, row, 8, 0, Math.PI); g.fill();
            g.strokeStyle = 'rgba(232,216,188,0.26)';
            g.lineWidth = 1.0;
            g.beginPath(); g.arc(ox, row, 7.5, 0.15, Math.PI - 0.15); g.stroke();
          }
        }
      });
    }

    // --- WOLF (3 Highland / Timber / Silver-Back variants) ---
    if (key === 'wolf_timber') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(5051);
        paintUndercoat(g, N, '#585c62', '#7a7e84', '#9aa0a6');
        paintStrands(g, N, R, ['#34383e', '#4c5058', '#989ea6', '#b8bec6', '#66625c'], 1400, 9, 22, 1.5, true);
      });
    }
    if (key === 'wolf_silver') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(5052);
        paintUndercoat(g, N, '#484e58', '#8a929c', '#bcc4ce');
        paintStrands(g, N, R, ['#2c3038', '#68707c', '#c8d0da', '#e2e8f0', '#969ea8'], 1400, 9, 22, 1.5, true);
      });
    }
    if (key === 'wolf_highland') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(5053);
        paintUndercoat(g, N, '#6c5a4a', '#8c7864', '#ac9a84');
        paintStrands(g, N, R, ['#42362c', '#625244', '#b6a48e', '#d2c2ae', '#786858'], 1400, 9, 22, 1.5, true);
      });
    }

    // --- ICONIC COMPANION SCOTTISH DOG (shaggy Highland sable + silver-grey saddle) ---
    if (key === 'dog_highland') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(5151);
        paintUndercoat(g, N, '#767a80', '#b8864c', '#d8b27c');
        // Silver-grey Highland saddle band across dorsal area
        const sg = g.createLinearGradient(0, 0, 0, N * 0.52);
        sg.addColorStop(0.0, 'rgba(66,70,78,0.55)');
        sg.addColorStop(0.65, 'rgba(116,120,128,0.28)');
        sg.addColorStop(1.0, 'rgba(184,134,76,0)');
        g.fillStyle = sg; g.fillRect(0, 0, N, N * 0.52);
        paintStrands(g, N, R, ['#4c4e54', '#7e828a', '#966230', '#cc9858', '#e6c490', '#644222'], 1500, 10, 24, 1.6, true);
      });
    }
    if (key === 'wolf_belly') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(5251);
        paintUndercoat(g, N, '#e8dfd0', '#dcd2c0', '#ccc0ac');
        paintStrands(g, N, R, ['#c4b8a4', '#f4eee2', '#d2c6b2'], 900, 8, 18, 1.4, true);
      });
    }
    if (key === 'tartan_collar') {
      return makeCanvasTex(key, (g, N) => {
        g.fillStyle = '#8b1e24'; g.fillRect(0, 0, N, N);
        g.fillStyle = 'rgba(22,74,48,0.75)';
        for (let i = 0; i < N; i += 64) { g.fillRect(i, 0, 26, N); g.fillRect(0, i, N, 26); }
        g.fillStyle = 'rgba(22,26,38,0.55)';
        for (let i = 32; i < N; i += 64) { g.fillRect(i, 0, 10, N); g.fillRect(0, i, N, 10); }
        g.fillStyle = 'rgba(228,184,64,0.85)';
        for (let i = 12; i < N; i += 64) { g.fillRect(i, 0, 3, N); g.fillRect(0, i, N, 3); }
      });
    }

    // --- BLACK CAT (2 glossy dark variants) ---
    if (key === 'cat_obsidian') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(6061);
        paintUndercoat(g, N, '#1c1e26', '#14161c', '#0e1014');
        paintStrands(g, N, R, ['#08090c', '#262a36', '#383e50', '#181a22'], 1350, 7, 16, 1.3, true);
      });
    }
    if (key === 'cat_smoky') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(6062);
        paintUndercoat(g, N, '#282a32', '#1c1e24', '#14161a');
        paintStrands(g, N, R, ['#0e1014', '#383c48', '#4c5262', '#22242c'], 1350, 7, 16, 1.3, true);
      });
    }

    // --- CAVE SPIDER (hairy dark arachnid chitin + bristles) ---
    if (key === 'spider_chitin') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(7071);
        paintUndercoat(g, N, '#2c2632', '#201c24', '#141218');
        for (let i = 0; i < 65; i++) {
          g.strokeStyle = R() > 0.5 ? 'rgba(92,80,108,0.22)' : 'rgba(10,8,14,0.38)';
          g.lineWidth = 2;
          g.beginPath(); g.arc(R() * N, R() * N, 8 + R() * 20, 0, Math.PI * 2); g.stroke();
        }
        paintStrands(g, N, R, ['#0c0a10', '#483e52', '#645670', '#241e2a'], 1200, 6, 15, 1.2, false);
      });
    }

    // --- PUFFER & BEE ---
    if (key === 'puffer_moss') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(8081);
        paintUndercoat(g, N, '#5e8842', '#4a7032', '#385824');
        paintStrands(g, N, R, ['#2e4a1e', '#6ea04c', '#8ab862', '#7a5a8a'], 950, 5, 12, 1.6, true);
      });
    }
    if (key === 'bee_fuzz') {
      return makeCanvasTex(key, (g, N) => {
        const R = rng(9091);
        g.fillStyle = '#e8b630'; g.fillRect(0, 0, N, N);
        g.fillStyle = '#221c16';
        for (let y = 24; y < N; y += 64) g.fillRect(0, y, N, 26);
        paintStrands(g, N, R, ['rgba(255,224,116,0.42)', 'rgba(34,26,18,0.38)', 'rgba(204,142,24,0.36)'], 1100, 5, 12, 1.3, false);
      });
    }
    return null;
  }

  let sharedCollarGeo = null, sharedCollarMat = null;
  function attachDogCollar(a) {
    try {
      if (!a || !a.g || a.__collar335) return;
      a.__collar335 = 1;
      if (!sharedCollarGeo) {
        sharedCollarGeo = new T3.TorusGeometry(0.19, 0.036, 6, 14);
        sharedCollarGeo.rotateX(Math.PI * 0.5);
        sharedCollarMat = new T3.MeshLambertMaterial({ color: 0xffffff, map: getAnimalTex('tartan_collar') });
        sharedCollarMat.userData = { __mcSkip: 1 };
      }
      const cMesh = new T3.Mesh(sharedCollarGeo, sharedCollarMat);
      cMesh.position.set(0, 0.52, 0.24);
      cMesh.rotation.x = 0.22;
      cMesh.userData = { __mobs335Collar: 1, __mcSkip: 1 };
      a.g.add(cMesh);
    } catch (_) {}
  }

  function applyTexToMat(mat, tex, tintHex) {
    if (!mat || !tex) return;
    if (mat.userData && mat.userData.__mobs335Tex) return;
    mat.map = tex;
    if (tintHex != null && mat.color) mat.color.setHex(tintHex);
    if (!mat.userData) mat.userData = {};
    mat.userData.__mcSkip = 1;
    mat.userData.__mobs335Tex = 1;
    mat.needsUpdate = true;
  }

  function pickVariant(list) {
    const idx = (mobVariantSeq++) % list.length;
    return list[idx];
  }

  function upgradeAnimalMob(a) {
    if (!a || !a.g || a.__mobs335Up) return;
    a.__mobs335Up = 1;
    const k = a.kind;

    try {
      // 1. Smaller pigs (0.72x, feet stay cleanly grounded at y = 0) + 3 coat variants
      if (k === 'pig') {
        a.g.scale.setScalar(0.72);
        a.hitY = (a.hitY || 0.55) * 0.72;
        a.hitR = (a.hitR || 0.70) * 0.75;
        const pigTex = getAnimalTex(pickVariant(['pig_rosy', 'pig_spotted', 'pig_sandy']));
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m || !m.color) continue;
            const lum = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
            if (lum > 0.25) applyTexToMat(m, pigTex, null);
          }
        }
        U.pigsScaled++;
        U.upgradedCount++;
        return;
      }

      // 2. Shrunk cave spiders (0.52x) + hairy 256x256 chitin + glistening red-amber eye highlights
      if (k === 'spider' || k === 'nspider') {
        a.g.scale.setScalar(0.52);
        a.hitY = (a.hitY || 0.20) * 0.52;
        a.hitR = (a.hitR || 0.45) * 0.58;
        a.__webCd = 7 + Math.random() * 7;
        a.__spinT = 0;
        const spTex = getAnimalTex('spider_chitin');
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m) continue;
            if (m.color && m.color.r > 0.55 && m.color.g < 0.28 && m.color.b < 0.28) {
              if (m.emissive) m.emissive.setHex(0xaa2408);
              continue;
            }
            applyTexToMat(m, spTex, null);
          }
        }
        U.spidersShrunk++;
        U.upgradedCount++;
        return;
      }

      // 3. Sheep (3 Highland fleece variants: ivory, heather, charcoal)
      if (k === 'sheep') {
        const lightKey = pickVariant(['sheep_ivory', 'sheep_ivory', 'sheep_heather']);
        const lightTex = getAnimalTex(lightKey);
        const darkTex = getAnimalTex('sheep_charcoal');
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m || !m.color) continue;
            const lum = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
            if (lum > 0.55) applyTexToMat(m, lightTex, 0xffffff);
            else if (lum > 0.16 && lum <= 0.45) applyTexToMat(m, darkTex, 0xdad5ce);
          }
        }
        U.upgradedCount++;
        return;
      }

      // 4. Native Scottish highland creature (2 shaggy Highland fur variants)
      if (k === HIGHLAND_KIND) {
        const coat = getAnimalTex(pickVariant(['highland_russet', 'highland_dun']));
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m || !m.color) continue;
            const lum = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
            if (lum > 0.18 && !(m.map && m.map === (typeof tartanTex !== 'undefined' ? tartanTex : null))) {
              applyTexToMat(m, coat, lum > 0.65 ? 0xf2dfc6 : 0xffffff);
            }
          }
        }
        U.upgradedCount++;
        return;
      }

      // 5. Duck (2 layered mallard / hen plumage variants)
      if (k === 'duck') {
        const plum = getAnimalTex(pickVariant(['duck_mallard', 'duck_hen']));
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m || !m.color) continue;
            const lum = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
            if (lum > 0.15 && !(m.color.r > 0.7 && m.color.g > 0.5 && m.color.b < 0.35)) {
              applyTexToMat(m, plum, null);
            }
          }
        }
        U.upgradedCount++;
        return;
      }

      // 6. Wolf (3 variants), Iconic Companion Scottish Dog (+ tartan collar), Black Cat (2 glossy variants)
      if (k === 'wolf' || k === 'blackcat') {
        const isDog = a.look === 'dog' || !!a.tamed;
        const isCat = k === 'blackcat' || a.look === 'cat';
        const mainKey = isCat
          ? pickVariant(['cat_obsidian', 'cat_smoky'])
          : (isDog ? 'dog_highland' : pickVariant(['wolf_timber', 'wolf_silver', 'wolf_highland']));
        const mainTex = getAnimalTex(mainKey);
        const bellyTex = getAnimalTex('wolf_belly');
        let hasCollarMat = false;
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) {
            const m = a.mats[i];
            if (!m || !m.color) continue;
            const lum = m.color.r * 0.3 + m.color.g * 0.59 + m.color.b * 0.11;
            const isCollar = m.color.r > 0.55 && m.color.g < 0.25 && m.color.b < 0.25;
            if (isCollar) { hasCollarMat = true; continue; }
            if (isCat && m.color.g > 0.45 && m.color.r > 0.35) {
              if (m.emissive) m.emissive.setHex(0x4a5208);
              continue;
            }
            if (lum < 0.08) continue;
            if (!isCat && lum > 0.58) applyTexToMat(m, bellyTex, 0xfff8ee);
            else applyTexToMat(m, mainTex, isCat ? 0xe0e6f4 : 0xffffff);
          }
        }
        if (isDog && !hasCollarMat) attachDogCollar(a);
        U.upgradedCount++;
        return;
      }

      // 7. Puffer & Bee
      if (k === 'puffer' || k === 'bee') {
        const tx = getAnimalTex(k === 'puffer' ? 'puffer_moss' : 'bee_fuzz');
        if (Array.isArray(a.mats)) {
          for (let i = 0; i < a.mats.length; i++) applyTexToMat(a.mats[i], tx, null);
        }
        U.upgradedCount++;
      }
    } catch (e) {
      ERR('upgrade:' + k, e);
    }
  }

  /* ===================== 2. HABITAT ZONES & STAGGERED SPAWN CAPS ===================== */
  function groundYAt(x, z) {
    try {
      const gx = Math.floor(x), gz = Math.floor(z);
      if (typeof solidTop === 'function') return solidTop(gx, gz);
      if (typeof skyTop === 'function') return skyTop(gx, gz);
      if (typeof groundTop === 'function') return groundTop(gx, gz);
    } catch (_) {}
    return 12;
  }

  function nearestCastle(x, z, maxR) {
    const rMax = maxR || 42;
    try {
      if (typeof CASTLES === 'undefined' || !Array.isArray(CASTLES)) return null;
      let best = null, bd = rMax;
      for (let i = 0; i < CASTLES.length; i++) {
        const c = CASTLES[i];
        if (!c) continue;
        const d = Math.hypot(x - c[1], z - c[2]);
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    } catch (_) { return null; }
  }

  function zoneAt(x, y, z) {
    try {
      const c = nearestCastle(x, z, 40);
      if (c) {
        if (c[0] === 'human') return 'castle_clan';
        if (c[0] === 'black') return 'castle_black';
        return 'castle_skel';
      }
      const gy = groundYAt(x, z);
      if (y != null && y < gy - 3) return 'cave';
      const sea = (typeof SEA !== 'undefined') ? SEA : 6;
      const gx = Math.floor(x), gz = Math.floor(z);
      if (typeof getB === 'function' && typeof T !== 'undefined') {
        const bAt = getB(gx, Math.floor(y != null ? y : gy), gz);
        const bBel = getB(gx, Math.floor(gy), gz);
        if (bAt === T.WATER || bBel === T.WATER) return 'water';
        if (bBel === T.SAND && gy <= sea + 3) return 'shore';
        if (bBel === T.SNOW || gy >= sea + 26) return 'peaks';
        // Check nearby leaves/logs for woodland/forest
        for (let dx = -3; dx <= 3; dx += 3) {
          for (let dz = -3; dz <= 3; dz += 3) {
            const topB = getB(gx + dx, gy + 3, gz + dz);
            if (topB === T.LEAVES || topB === T.LOG || topB === T.PINE || topB === T.BIRCH) return 'forest';
          }
        }
      } else if (y != null && y >= sea + 26) {
        return 'peaks';
      }
    } catch (_) {}
    return 'glen';
  }

  function zoneGroup(z) {
    return (z && z.indexOf('castle_') === 0) ? 'castle' : (z || 'glen');
  }

  function birdForZone(z) {
    const info = BIRD_ZONES[z] || BIRD_ZONES.glen;
    const wandering = Math.random() < info.wanderRate;
    return {
      zone: z || 'glen',
      species: info.species,
      homeRate: info.homeRate,
      wanderRate: info.wanderRate,
      wandering
    };
  }

  function faunaForZone(z) {
    return (HABITAT_RULES[z] || HABITAT_RULES.glen).slice();
  }

  function shouldBirdWander() {
    return Math.random() < 0.15;
  }

  let lastAnimalSpawnAt = 0;
  let lastCaveSpawnAt = 0;

  function countActiveAnimalsInZone(targetZone) {
    let total = 0, inZone = 0;
    try {
      if (typeof mobs === 'undefined' || !Array.isArray(mobs)) return { total: 0, inZone: 0 };
      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (!m || !m.g || !PASSIVE_ANIMALS.has(m.kind)) continue;
        total++;
        const p = m.g.position;
        if (zoneGroup(zoneAt(p.x, p.y, p.z)) === zoneGroup(targetZone)) inZone++;
      }
    } catch (_) {}
    return { total, inZone };
  }

  function canSpawnInZone(zone, kind) {
    const now = performance.now();
    if (now - lastAnimalSpawnAt < ANIMAL_COOLDOWN_MS) return false;
    const counts = countActiveAnimalsInZone(zone);
    if (counts.total >= ANIMAL_GLOBAL_CAP) return false;
    if (counts.inZone >= ANIMAL_ZONE_CAP) return false;
    return true;
  }

  function canSpawnAnimal(kind, x, y, z) {
    const px = x != null ? x : (typeof P !== 'undefined' ? P.x : 0);
    const py = y != null ? y : (typeof P !== 'undefined' ? P.y : 10);
    const pz = z != null ? z : (typeof P !== 'undefined' ? P.z : 0);
    const zName = zoneAt(px, py, pz);
    return canSpawnInZone(zName, kind);
  }

  function recordAnimalSpawn() {
    lastAnimalSpawnAt = performance.now();
  }

  function countNearCaveMobs() {
    let n = 0;
    try {
      if (typeof mobs === 'undefined' || !Array.isArray(mobs) || typeof P === 'undefined') return 0;
      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (!m || !m.g || !CAVE_KINDS.has(m.kind)) continue;
        const p = m.g.position;
        const d = Math.hypot(p.x - P.x, p.z - P.z);
        if (d <= 44 && p.y < groundYAt(p.x, p.z) - 2) n++;
      }
    } catch (_) {}
    return n;
  }

  function canSpawnCaveMob(kind, x, y, z) {
    const now = performance.now();
    if (now - lastCaveSpawnAt < CAVE_COOLDOWN_MS) return false;
    if (countNearCaveMobs() >= CAVE_CAP) return false;
    return true;
  }

  U.zoneAt = zoneAt;
  U.zoneGroup = zoneGroup;
  U.birdForZone = birdForZone;
  U.faunaForZone = faunaForZone;
  U.shouldBirdWander = shouldBirdWander;
  U.canSpawnInZone = canSpawnInZone;
  U.canSpawnAnimal = canSpawnAnimal;
  U.recordAnimalSpawn = recordAnimalSpawn;
  U.canSpawnCaveMob = canSpawnCaveMob;


  /* ===================== 3. POOLED SPIRAL SILK COBWEBS FOR CAVE SPIDERS ===================== */
  const webPool = [];
  let webRingCursor = 0;
  let sharedWebGeo = null;
  let sharedWebMat = null;

  function ensureWebAssets() {
    if (sharedWebGeo) return;
    const pts = [];
    const spokes = 10, rings = 5, R = 0.48;
    // 10 radial silk spokes + 4 extended corner anchor strands that hug cave rock
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const ext = (i === 1 || i === 4 || i === 6 || i === 9) ? R * 1.24 : R;
      pts.push(0, 0, 0, Math.cos(a) * ext, Math.sin(a) * ext, 0);
    }
    // 5 crisp catenary-sagged spiral silk rings
    for (let r = 1; r <= rings; r++) {
      const baseRad = (r / rings) * R * 0.90;
      for (let i = 0; i < spokes; i++) {
        const a0 = (i / spokes) * Math.PI * 2;
        const a1 = ((i + 1) / spokes) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        const r0 = baseRad + (i / spokes) * (R / rings) * 0.22;
        const r1 = baseRad + ((i + 1) / spokes) * (R / rings) * 0.22;
        const rm = (r0 + r1) * 0.5 * 0.93; // subtle inward silk sag
        pts.push(
          Math.cos(a0) * r0, Math.sin(a0) * r0, 0,
          Math.cos(am) * rm, Math.sin(am) * rm, 0,
          Math.cos(am) * rm, Math.sin(am) * rm, 0,
          Math.cos(a1) * r1, Math.sin(a1) * r1, 0
        );
      }
    }
    sharedWebGeo = new T3.BufferGeometry();
    sharedWebGeo.setAttribute('position', new T3.Float32BufferAttribute(pts, 3));
    sharedWebMat = new T3.LineBasicMaterial({ color: 0xeaf0f6, transparent: true, opacity: 0.68, depthWrite: false });
    sharedWebMat.userData = { __mcSkip: 1 };
  }

  function placeRadialWeb(x, y, z, wallDx, wallDz) {
    try {
      if (typeof scene === 'undefined' || !scene) return;
      ensureWebAssets();
      let mesh;
      if (webPool.length < WEB_POOL_CAP) {
        mesh = new T3.LineSegments(sharedWebGeo, sharedWebMat);
        mesh.userData = { __mobs335Web: 1 };
        scene.add(mesh);
        webPool.push(mesh);
      } else {
        mesh = webPool[webRingCursor];
        webRingCursor = (webRingCursor + 1) % WEB_POOL_CAP;
      }
      // Hug detected solid cave wall cleanly with tiny offset to avoid z-fighting
      if (wallDx !== 0) {
        const wallFaceX = Math.floor(x) + (wallDx > 0 ? 0.96 : 0.04);
        mesh.position.set(wallFaceX, y + 0.26, z);
        mesh.rotation.set(0, Math.PI * 0.5, 0);
      } else if (wallDz !== 0) {
        const wallFaceZ = Math.floor(z) + (wallDz > 0 ? 0.96 : 0.04);
        mesh.position.set(x, y + 0.26, wallFaceZ);
        mesh.rotation.set(0, 0, 0);
      } else {
        mesh.position.set(x, y + 0.06, z);
        mesh.rotation.set(Math.PI * 0.5, 0, 0);
      }
      mesh.visible = true;
      U.websSpun++;
      U.websActive = webPool.length;
    } catch (e) {
      ERR('web', e);
    }
  }

  const WALL_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function updateSpiderBehavior(a, dt) {
    if (!a || !a.g || typeof solid !== 'function') return;
    const p = a.g.position;
    const gx = Math.floor(p.x), gy = Math.floor(p.y + 0.3), gz = Math.floor(p.z);
    let wdx = 0, wdz = 0;
    for (let i = 0; i < 4; i++) {
      const dx = WALL_DIRS[i][0], dz = WALL_DIRS[i][1];
      if (solid(gx + dx, gy, gz + dz)) { wdx = dx; wdz = dz; break; }
    }

    // Periodic radial cobweb spinning (pause still while spinning)
    a.__webCd = (a.__webCd || 8) - dt;
    if (a.__spinT > 0) {
      a.__spinT -= dt;
      a.moving = false;
      a.vy = 0;
      if (a.rig) a.rig.rotation.y += dt * 2.2;
      if (a.__spinT <= 0) {
        if (a.rig) a.rig.rotation.y = 0;
        placeRadialWeb(p.x, p.y, p.z, wdx, wdz);
        a.__webCd = 11 + Math.random() * 9;
      }
      return;
    }

    if (a.__webCd <= 0 && (wdx !== 0 || wdz !== 0 || p.y < groundYAt(p.x, p.z) - 2)) {
      a.__spinT = 1.4;
      a.moving = false;
      return;
    }

    // Wall-walking: cling to adjacent solid cave wall and climb gently
    if (wdx !== 0 || wdz !== 0) {
      U.spiderWallClimbs++;
      a.vy = 0;
      const climbDir = Math.sin((a.walk || 0) * 0.4) >= 0 ? 1 : -1;
      const ny = p.y + climbDir * dt * 0.65;
      if (!solid(gx, Math.floor(ny + 0.4), gz) && ny > 2) {
        p.y = ny;
      }
      if (a.rig) {
        a.rig.rotation.z = wdx * 1.1;
        a.rig.rotation.x = -wdz * 1.1;
      }
    } else if (a.rig) {
      a.rig.rotation.z *= Math.max(0, 1 - dt * 8);
      a.rig.rotation.x *= Math.max(0, 1 - dt * 8);
    }
  }

  /* ===================== 4. CASTLE CAP (= 2 EACH) & ZOMBIE DISABLE ===================== */
  function countCastleKind(castle, kind) {
    let n = 0;
    if (typeof mobs === 'undefined' || !Array.isArray(mobs)) return 0;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (!m || !m.g || m.kind !== kind) continue;
      const p = m.g.position;
      if (Math.hypot(p.x - castle[1], p.z - castle[2]) <= 44) n++;
    }
    return n;
  }

  function sweepMobsAndCaps() {
    if (typeof mobs === 'undefined' || !Array.isArray(mobs)) return;
    // 1. Remove any zombies + upgrade any newly-created animals (including GLX-MOBS1267 wolves/dogs/cats)
    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      if (!m) continue;
      if (m.kind === 'zombie') {
        U.zombiesBlocked++;
        try { if (typeof removeMob === 'function') removeMob(m); } catch (_) {}
        continue;
      }
      if (!m.__mobs335Up && (PASSIVE_ANIMALS.has(m.kind) || m.kind === 'spider' || m.kind === 'nspider')) {
        upgradeAnimalMob(m);
      }
    }

    // 2. Enforce Castle cap: max 2 skeletons, 2 black skeletons, 2 clansmen per castle
    U.castleCounts.skeleton = 0;
    U.castleCounts.blackskel = 0;
    U.castleCounts.clansman = 0;

    if (typeof CASTLES !== 'undefined' && Array.isArray(CASTLES)) {
      const kinds = ['skeleton', 'blackskel', 'clansman'];
      for (let ci = 0; ci < CASTLES.length; ci++) {
        const c = CASTLES[ci];
        if (!c) continue;
        for (let ki = 0; ki < kinds.length; ki++) {
          const kind = kinds[ki];
          const near = [];
          for (let i = 0; i < mobs.length; i++) {
            const m = mobs[i];
            if (!m || !m.g || m.kind !== kind) continue;
            const d = Math.hypot(m.g.position.x - c[1], m.g.position.z - c[2]);
            if (d <= 44) near.push({ m, d });
          }
          if (near.length > CASTLE_CAP) {
            near.sort((a, b) => a.d - b.d);
            for (let k = CASTLE_CAP; k < near.length; k++) {
              try { if (typeof removeMob === 'function') removeMob(near[k].m); } catch (_) {}
              U.castleTrimmed[kind]++;
            }
          }
          U.castleCounts[kind] += Math.min(near.length, CASTLE_CAP);
        }
      }
    }

    // 3. Update live zone counts for telemetry
    U.zoneCounts.glen = U.zoneCounts.forest = U.zoneCounts.peaks = U.zoneCounts.water = U.zoneCounts.shore = U.zoneCounts.cave = U.zoneCounts.castle = 0;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (!m || !m.g) continue;
      const zg = zoneGroup(zoneAt(m.g.position.x, m.g.position.y, m.g.position.z));
      if (U.zoneCounts[zg] != null) U.zoneCounts[zg]++;
    }
  }

  /* ===================== 5. HOOK spawnMob & updateMobs ===================== */
  function installHooks() {
    try {
      if (typeof spawnMob === 'function' && !spawnMob.__mobs335Wrapped) {
        const origSpawn = spawnMob;
        const wrappedSpawn = function (kind) {
          // A. Disable zombies completely when glx-mobs-335 is active
          if (kind === 'zombie') {
            U.zombiesBlocked++;
            return null;
          }

          const isEgg = !!(WIN.__egg && WIN.__eggSpot);
          const spot = WIN.__eggSpot || WIN.__caveSpawn || null;
          const sx = spot ? spot[0] : (typeof P !== 'undefined' ? P.x : 0);
          const sy = spot ? spot[1] : (typeof P !== 'undefined' ? P.y : 10);
          const sz = spot ? spot[2] : (typeof P !== 'undefined' ? P.z : 0);

          // B. Castle cap = max 2 of each (skeleton, blackskel, clansman)
          if (CASTLE_KINDS.has(kind)) {
            const c = nearestCastle(sx, sz, 44);
            if (c && countCastleKind(c, kind) >= CASTLE_CAP) {
              U.castleBlocked[kind]++;
              return null;
            }
          }

          // C. Cave mob first-sight throttle (max 1 per 6s, max 4 active near player)
          const isCaveSpawn = !isEgg && (!!WIN.__caveSpawn || kind === 'spider' || kind === 'nspider' || (CAVE_KINDS.has(kind) && sy < groundYAt(sx, sz) - 2));
          if (isCaveSpawn) {
            if (!canSpawnCaveMob(kind, sx, sy, sz)) {
              U.caveStaggerBlocked++;
              return null;
            }
          }

          // D. Low-lag staggered passive animal spawning
          if (!isEgg && PASSIVE_ANIMALS.has(kind)) {
            if (!canSpawnAnimal(kind, sx, sy, sz)) {
              U.animalStaggerBlocked++;
              return null;
            }
          }

          const res = origSpawn.apply(this, arguments);
          if (res) {
            if (isCaveSpawn) lastCaveSpawnAt = performance.now();
            if (PASSIVE_ANIMALS.has(kind)) lastAnimalSpawnAt = performance.now();
            upgradeAnimalMob(res);
          }
          return res;
        };
        wrappedSpawn.__mobs335Wrapped = true;
        spawnMob = wrappedSpawn;
      }
    } catch (e) {
      ERR('wrapSpawn', e);
    }

    try {
      if (!stats.__mobsHooked && typeof updateMobs === 'function' && !updateMobs.__mobs335Wrapped) { stats.__mobsHooked = 1;
        const origUpdate = updateMobs;
        let sweepAccum = 0;
        const wrappedUpdate = function (dt) {
          const r = origUpdate.apply(this, arguments);
          try {
            const d = typeof dt === 'number' && isFinite(dt) ? Math.min(dt, 0.1) : 0.016;
            if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
              for (let i = 0; i < mobs.length; i++) {
                const m = mobs[i];
                if (m && (m.kind === 'spider' || m.kind === 'nspider')) {
                  updateSpiderBehavior(m, d);
                }
              }
            }
            sweepAccum += d;
            if (sweepAccum >= 1.5) {
              sweepAccum = 0;
              sweepMobsAndCaps();
            }
          } catch (e) {
            ERR('update', e);
          }
          return r;
        };
        wrappedUpdate.__mobs335Wrapped = true;
        updateMobs = wrappedUpdate;
      }
    } catch (e) {
      ERR('wrapUpdate', e);
    }
  }

  installHooks();
  // One-shot deferred pass in case later scripts re-wrap spawnMob/updateMobs or spawn initial fauna
  setTimeout(() => {
    try { installHooks(); sweepMobsAndCaps(); } catch (e) { ERR('initPass', e); }
  }, 1500);
})(window);
