
/* ===================== GLX-BLOCKFX (v1.2.266, Visualz): the LOOK layer for mining, footstep and landing effects.
   Animations owns motion and timing (hit pause, squash, how bits fly, the pooled particle system __part1461).
   This file only answers "what does it look like":
     window.__glxBlockFX.tint(blockId, out)   colour (r,g,b 0..1) of a block, sampled from its LIVE texture canvas
     window.__glxBlockFX.dustFor(blockId, wet) cached debris descriptor for the block's material family
     window.__glxBlockFX.crackTex(stage)       THREE texture for the break crack overlay, stage 0..9
   tint() and dustFor() never allocate. tint is sampled once per texture and cached; it is sampled again when the
   texture's image is swapped or its needsUpdate is set (texture packs), at most 4 times a second.
   crackTex: 10 natural-fracture stages drawn once in code (256 px, 128 px on phones and TVs), no downloads.
   The original 8-stage pixel crack overlay (crackTex[], crackMat) stays in the file; the one line in updateInteraction
   that picks the map uses this when crackActive() is true, otherwise the original line's value.
   It spawns NOTHING itself. If window.__glxAniHooks is missing nothing happens (no errors, no fallback particles).
   Off (all): window.__noBlockFX = 1, localStorage glen_blockfx = 'off', or ?noblockfx.
   Per part: window.__noBlockFXCrack (crack overlay back to the original), window.__noBlockFXTint (tint uses the game's old
   average colour, blockColor()). Both can be flipped at runtime. ===================== */
(function blockFX(WIN) {
  const U = WIN.__glxBlockFX = {v: 1, version: '1.2.266', on: 0, off: 0, err: null};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && (e.stack || e.message) || e).slice(0, 240); };
  function offAll() {
    try { if (WIN.__noBlockFX) return true; } catch (_) {}
    try { if (WIN.localStorage && WIN.localStorage.getItem('glen_blockfx') === 'off') return true; } catch (_) {}
    try { if (/[?&]noblockfx\b/.test(WIN.location.search || '')) return true; } catch (_) {}
    return false;
  }
  if (offAll()) { U.off = 1; return; }
  if (typeof THREE === 'undefined' || typeof BLOCK_MATS === 'undefined') { U.err = 'missing game parts'; return; }

  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const TV = /SMART-TV|SmartTV|SmartTv|AppleTV|BRAVIA|WebOS|webOS|Tizen|\bTV Safari\b|CrKey|AFT[A-Z0-9]|Android TV|AndroidTV|GoogleTV|HbbTV|Roku/i.test(ua);
  const LOW = !!((typeof touchMode !== 'undefined' && touchMode) || TV || /Android|iPhone|iPad|Mobile/i.test(ua) || (typeof PERF !== 'undefined' && PERF) || (typeof QUALITY !== 'undefined' && QUALITY === 'phone'));
  U.low = LOW ? 1 : 0; U.crackSize = LOW ? 128 : 256;
  const tintOn = () => !WIN.__noBlockFXTint;
  const crackActive = () => !WIN.__noBlockFX && !WIN.__noBlockFXCrack && U.on === 1;
  U.tintActive = tintOn; U.crackActive = crackActive;

  /* ---------------- material families ---------------- */
  const FAMS = {
    stone:  {kind: 'chip',   size: 0.09, count: 8,  gravity: 1.0,  drag: 0.08, life: 0.9, glow: 0},
    wood:   {kind: 'chip',   size: 0.08, count: 7,  gravity: 1.0,  drag: 0.12, life: 0.9, glow: 0},
    metal:  {kind: 'chip',   size: 0.07, count: 7,  gravity: 1.0,  drag: 0.06, life: 0.9, glow: 0},
    glass:  {kind: 'chip',   size: 0.06, count: 9,  gravity: 1.0,  drag: 0.05, life: 0.8, glow: 0},
    dirt:   {kind: 'fleck',  size: 0.06, count: 8,  gravity: 0.9,  drag: 0.30, life: 0.8, glow: 0},
    mud:    {kind: 'fleck',  size: 0.07, count: 8,  gravity: 1.0,  drag: 0.20, life: 0.8, glow: 0},
    leaf:   {kind: 'fleck',  size: 0.07, count: 7,  gravity: 0.45, drag: 1.10, life: 1.1, glow: 0},
    sand:   {kind: 'dust',   size: 0.06, count: 10, gravity: 0.35, drag: 1.60, life: 0.8, glow: 0},
    snow:   {kind: 'puff',   size: 0.15, count: 7,  gravity: 0.12, drag: 2.20, life: 1.0, glow: 0},
    fibre:  {kind: 'puff',   size: 0.12, count: 6,  gravity: 0.20, drag: 2.00, life: 0.9, glow: 0},
    water:  {kind: 'splash', size: 0.08, count: 10, gravity: 1.1,  drag: 0.15, life: 0.8, glow: 0},
    ember:  {kind: 'fleck',  size: 0.05, count: 6,  gravity: -0.20, drag: 1.00, life: 1.2, glow: 1}
  };
  U.families = Object.keys(FAMS);
  const reFam = [
    ['ember', /lava|magma|glowgrass|glow_grass|ember|molten/],
    ['water', /water|^ice$|_ice\b/],
    ['snow', /snow|frost|powder_snow/],
    ['stone', /brick|tile|slate|stone|cobble|basalt|rock|bedrock|concrete|kerb|curb|road|asphalt|tarmac|obsidian|marble|granite|ore\b|_ore|mortar|plaster|gta_|pave/],
    ['wood', /log|plank|wood|bark|table|chest|door|bookshelf|barrel|fence|crate|bed_/],
    ['mud', /\bmud|clay|bog/],
    ['dirt', /dirt|peat|podzol|farm|soil|loam|mulch|humus|heather|gravel_path/],
    ['sand', /sand|gravel|dune|ash\b|dust|soul/],
    ['leaf', /leaf|leaves|grass|moss|fern|reed|vine|hay|wheat|crop|thistle|flower|dandelion|daffodil|bluebell|blossom|neep|potato|foliage|sprig|needle|pine|heather/],
    ['fibre', /wool|carpet|cobweb|web|fur|feather|sheep/],
    ['glass', /glass|window/],
    ['metal', /iron|gold|copper|silver|diamond|steel|metal|\btin\b|lazurite|redstone/]
  ];
  function famOf(text, id) {
    const s = String(text || '').toLowerCase();
    for (let i = 0; i < reFam.length; i++) if (reFam[i][1].test(s)) return reFam[i][0];
    try { if (typeof LEAFY !== 'undefined' && LEAFY[id]) return 'leaf'; if (typeof LOGGY !== 'undefined' && LOGGY[id]) return 'wood'; } catch (_) {}
    return 'stone';
  }

  /* ---------------- tint: sample the live texture canvas ---------------- */
  const SN = 24, MID = 96;
  let sc = null, sg = null, mc = null, mg = null;
  function ensureSampler() {
    if (sc) return;
    sc = document.createElement('canvas'); sc.width = sc.height = SN; sg = sc.getContext('2d', {willReadFrequently: true});
    mc = document.createElement('canvas'); mc.width = mc.height = MID; mg = mc.getContext('2d', {willReadFrequently: true});
  }
  /* writes the mean colour of the opaque pixels of `img` into e; false if the image is not ready or unreadable */
  function sample(img, e) {
    const w = img && (img.width || img.naturalWidth), h = img && (img.height || img.naturalHeight);
    if (!(w > 0 && h > 0)) return false;
    ensureSampler();
    try {
      let src = img;
      if (Math.min(w, h) > 2 * MID) { mg.globalCompositeOperation = 'copy'; mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high'; mg.drawImage(img, 0, 0, MID, MID); src = mc; }
      sg.globalCompositeOperation = 'copy'; sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; sg.drawImage(src, 0, 0, SN, SN);
      const d = sg.getImageData(0, 0, SN, SN).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 24) continue; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (!n) return false;
      e.r = r / n / 255; e.g = g / n / 255; e.b = b / n / 255; U.samples++;
      return true;
    } catch (x) { ERR('sample', x); return false; }
  }
  U.samples = 0;
  const ENT = {}, NOW = () => (WIN.performance && WIN.performance.now ? WIN.performance.now() : Date.now());
  function mkEnt(id) {
    const e = ENT[id] = {id: id, r: 0.47, g: 0.47, b: 0.47, tex: null, img: null, ver: -1, t: -1e9, ok: 0, idx: 0, key: '', fam: 'stone', stamp: 0};
    try {
      const f = typeof FACES !== 'undefined' ? FACES[id] : null;
      if (Array.isArray(f)) { const gi = f.indexOf('grass_top'); e.idx = gi >= 0 ? gi : 0; e.key = String(f[e.idx] || f[0] || ''); }
      else if (typeof f === 'string') e.key = f;
      const nm = typeof NAMES !== 'undefined' && NAMES[id] ? NAMES[id] : '';
      e.fam = famOf(e.key || nm, id);
      if (!e.key && nm) e.fam = famOf(nm, id);
    } catch (x) { ERR('mkEnt', x); }
    try { if (typeof blockColor === 'function') { const c = blockColor(id) | 0; e.fb = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]; } } catch (_) {}
    if (e.fb) { e.r = e.fb[0]; e.g = e.fb[1]; e.b = e.fb[2]; }
    return e;
  }
  function texOf(e) {
    const bm = BLOCK_MATS[e.id]; if (!bm) return null;
    const m = Array.isArray(bm) ? (bm[e.idx] || bm[0]) : bm;
    return (m && m.map) || null;
  }
  /* brings e up to date; allocation-free unless the texture really changed (one 24x24 read-back) */
  function refresh(e) {
    if (!tintOn()) {
      /* old behaviour: the game's own average colour */
      const fb = typeof blockColor === 'function' ? (blockColor(e.id) | 0) : 0x777777;
      const r = ((fb >> 16) & 255) / 255, g = ((fb >> 8) & 255) / 255, b = (fb & 255) / 255;
      if (e.fr !== r || e.fg !== g || e.fbl !== b) { e.fr = r; e.fg = g; e.fbl = b; e.stamp++; }
      e.oldOn = 1; return 0;
    }
    if (e.oldOn) { e.oldOn = 0; e.tex = null; e.stamp++; }
    const t = texOf(e);
    if (!t) return 0;
    const img = t.image;
    if (t === e.tex && img === e.img && t.version === e.ver && e.ok) return 0;
    if (!e.ok && e.aImg === img && e.aVer === t.version) return 0;   /* last try found nothing readable and nothing has changed since */
    const now = NOW();
    if (e.ok && t === e.tex && now - e.t < 250) return 0;   /* animated textures set needsUpdate a lot: sample at most 4 times a second */
    e.t = now;
    if (sample(img, e)) { e.tex = t; e.img = img; e.ver = t.version; e.ok = 1; e.stamp++; }
    else if (!e.ok) { e.tex = t; e.aImg = img; e.aVer = t.version; }
    return 0;
  }
  function tint(blockId, out) {
    const e = ENT[blockId] || mkEnt(blockId);
    try { refresh(e); } catch (x) { ERR('tint', x); }
    const o = out || e.pub || (e.pub = {r: 0, g: 0, b: 0});
    if (e.oldOn) { o.r = e.fr; o.g = e.fg; o.b = e.fbl; }
    else { o.r = e.r; o.g = e.g; o.b = e.b; }
    return o;
  }
  U.tint = tint;
  U.family = function (blockId) { return (ENT[blockId] || mkEnt(blockId)).fam; };
  U.warm = function (blockId) { const e = ENT[blockId] || mkEnt(blockId); try { refresh(e); } catch (x) { ERR('warm', x); } if (!e.d) dustFor(blockId, 0); return e; };

  /* ---------------- dustFor: cached descriptor per block family ---------------- */
  const DESC = {}, DESCW = {};
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  function recolor(D, e) {
    let r = e.oldOn ? e.fr : e.r, g = e.oldOn ? e.fg : e.g, b = e.oldOn ? e.fbl : e.b; const f = D.family;
    if (D.wet && f !== 'water' && f !== 'ember') { r = r * 0.72 + 0.04; g = g * 0.74 + 0.05; b = b * 0.78 + 0.08; }
    else if (f === 'water') { r = r + (1 - r) * 0.35; g = g + (1 - g) * 0.35; b = b + (1 - b) * 0.35; }
    else if (f === 'sand') { r += (1 - r) * 0.10; g += (1 - g) * 0.10; b += (1 - b) * 0.10; }
    else if (f === 'snow') { r += (1 - r) * 0.30; g += (1 - g) * 0.30; b += (1 - b) * 0.30; }
    else if (f === 'leaf') { r *= 1.12; g *= 1.12; b *= 1.12; }
    else if (f === 'mud') { r *= 0.88; g *= 0.88; b *= 0.88; }
    else if (f === 'ember') {
      r = r * 0.45 + 0.55; g = g * 0.45 + 0.30; b = b * 0.45 + 0.05;
      const m = Math.max(r, g, b, 1e-3); r /= m; g /= m; b /= m;
    }
    D.r = clamp01(r); D.g = clamp01(g); D.b = clamp01(b);
  }
  function dustFor(blockId, wet) {
    const w = wet ? 1 : 0, e = ENT[blockId] || mkEnt(blockId);
    try { refresh(e); } catch (x) { ERR('dust', x); }
    const T = w ? DESCW : DESC;
    let D = T[blockId];
    if (!D) {
      let fam = e.fam;
      /* mud and wet ground splash; water always splashes */
      const splash = fam === 'water' || (w && fam !== 'ember' && fam !== 'snow' && fam !== 'fibre' && fam !== 'glass' && fam !== 'wood' && fam !== 'metal');
      const P = FAMS[splash ? 'water' : fam] || FAMS.stone, base = FAMS[fam] || FAMS.stone;
      D = T[blockId] = {r: 0.5, g: 0.5, b: 0.5, size: P.size, count: Math.max(3, Math.round(P.count * (LOW ? 0.6 : 1))), gravity: P.gravity, drag: P.drag, kind: P.kind,
        family: fam, wet: w, glow: base.glow, life: P.life, stamp: -1};
      if (splash && fam !== 'water') { D.size = base.size; }
      e.d = 1;
    }
    if (D.stamp !== e.stamp) { recolor(D, e); D.stamp = e.stamp; }
    return D;
  }
  U.dustFor = dustFor;

  /* ---------------- crackTex: natural fracture lines, 10 stages ---------------- */
  const NSTAGE = 10, CT = new Array(NSTAGE), CS = U.crackSize;
  let NET = null;
  function buildNet() {
    let seed = 20261207; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const segs = [], S = 256, cx0 = S * (0.5 + (rnd() - 0.5) * 0.10), cy0 = S * (0.5 + (rnd() - 0.5) * 0.10);
    let maxd = 1;
    function walk(x, y, ang, depth, d0, len, w0) {
      let d = d0, drift = (rnd() - 0.5) * 0.25;
      const steps = Math.max(3, Math.round(len / (S * 0.05)));
      for (let i = 0; i < steps; i++) {
        drift += (rnd() - 0.5) * 0.30; drift *= 0.82;
        ang += drift + (rnd() - 0.5) * 0.55;
        const sl = S * (0.035 + rnd() * 0.035), nx = x + Math.cos(ang) * sl, ny = y + Math.sin(ang) * sl;
        const f0 = 1 - i / steps, f1 = 1 - (i + 1) / steps;
        segs.push({x0: x, y0: y, x1: nx, y1: ny, w0: w0 * (0.35 + 0.65 * f0), w1: w0 * (0.35 + 0.65 * f1), d0: d, d1: d + sl, depth: depth});
        d += sl; x = nx; y = ny;
        if (d > maxd) maxd = d;
        if (depth < 2 && i > 0 && i < steps - 1 && rnd() < (depth ? 0.16 : 0.30)) walk(x, y, ang + (rnd() < 0.5 ? -1 : 1) * (0.55 + rnd() * 0.7), depth + 1, d + S * 0.02, len * (0.35 + rnd() * 0.25), w0 * 0.62);
        if (x < -10 || x > S + 10 || y < -10 || y > S + 10) break;
      }
    }
    const roots = 6 + ((rnd() * 2) | 0);
    for (let i = 0; i < roots; i++) walk(cx0 + (rnd() - 0.5) * 6, cy0 + (rnd() - 0.5) * 6, (i / roots) * Math.PI * 2 + (rnd() - 0.5) * 0.7, 0, 0, S * (0.42 + rnd() * 0.22), 3.0 + rnd());
    /* a few chips (spall) placed on crack nodes, they open late */
    const pits = [];
    for (let i = 0; i < 26; i++) { const sgm = segs[(rnd() * segs.length) | 0]; pits.push({x: sgm.x1 + (rnd() - 0.5) * 6, y: sgm.y1 + (rnd() - 0.5) * 6, r: 1.6 + rnd() * 3.4, a: rnd() * 6.28, at: 0.45 + 0.5 * (sgm.d1 / maxd) * rnd() + 0.1 * rnd()}); }
    NET = {segs: segs, maxd: maxd, pits: pits};
  }
  function drawCrack(s) {
    if (!NET) buildNet();
    const c = document.createElement('canvas'); c.width = c.height = CS;
    const g = c.getContext('2d'), k = CS / 256, t = (s + 1) / NSTAGE, grow = 0.58;   /* t: share of the network that has opened; stage 9 = all */
    const wScale = 0.55 + 0.95 * (s / (NSTAGE - 1)), lim = t * 1.02 * NET.maxd;
    g.lineCap = 'round'; g.lineJoin = 'round';
    /* faint overall darkening toward the centre once the block is badly broken */
    if (s >= 3) { const rg = g.createRadialGradient(CS / 2, CS / 2, CS * 0.05, CS / 2, CS / 2, CS * 0.62); rg.addColorStop(0, 'rgba(8,6,4,' + (0.020 * (s - 2)).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(8,6,4,0)'); g.fillStyle = rg; g.fillRect(0, 0, CS, CS); }
    const list = [];
    for (let i = 0; i < NET.segs.length; i++) {
      const q = NET.segs[i]; if (q.d0 >= lim) continue;
      const f = Math.min(1, (lim - q.d0) / Math.max(1, (q.d1 - q.d0) * 1.0));
      list.push(q, f);
    }
    const seg = (q, f, ox, oy, wmul) => {
      const x1 = q.x0 + (q.x1 - q.x0) * f, y1 = q.y0 + (q.y1 - q.y0) * f, w = (q.w0 + (q.w1 - q.w0) * f) * wScale * wmul * k;
      g.lineWidth = Math.max(0.5, w); g.beginPath(); g.moveTo((q.x0 + ox) * k, (q.y0 + oy) * k); g.lineTo((x1 + ox) * k, (y1 + oy) * k); g.stroke();
    };
    /* 1 soft dark halo, 3 widths */
    const halos = [[4.6, 0.05], [3.0, 0.08], [1.9, 0.12]];
    for (let h = 0; h < halos.length; h++) { g.strokeStyle = 'rgba(10,8,6,' + halos[h][1] + ')'; for (let i = 0; i < list.length; i += 2) seg(list[i], list[i + 1], 0, 0, halos[h][0]); }
    /* 2 light rim on the lit (lower-right) lip of every crack: offset sideways by about the core's half width so it shows beside the core */
    g.strokeStyle = 'rgba(255,246,228,' + (0.34 + 0.12 * (s / 9)).toFixed(2) + ')';
    for (let i = 0; i < list.length; i += 2) {
      const q = list[i], f = list[i + 1], dx = q.x1 - q.x0, dy = q.y1 - q.y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
      let nx = -dy / L, ny = dx / L; if (nx + ny < 0) { nx = -nx; ny = -ny; }
      const wc = (q.w0 + (q.w1 - q.w0) * f) * wScale, off = wc * 0.62 + 0.5;
      seg(q, f, nx * off, ny * off, 0.8);
    }
    /* 3 dark core, then a thinner near-black groove */
    g.strokeStyle = 'rgba(14,11,9,0.88)'; for (let i = 0; i < list.length; i += 2) seg(list[i], list[i + 1], 0, 0, 1.0);
    g.strokeStyle = 'rgba(2,2,2,0.9)'; for (let i = 0; i < list.length; i += 2) seg(list[i], list[i + 1], 0, 0, 0.45);
    /* 4 chips that have broken out of the surface, late stages only */
    for (let i = 0; i < NET.pits.length; i++) {
      const p = NET.pits[i]; if (p.at > t) continue;
      const rr = p.r * (0.55 + 0.6 * ((t - p.at) / 0.5 > 1 ? 1 : (t - p.at) / 0.5)) * k;
      g.save(); g.translate(p.x * k, p.y * k); g.rotate(p.a);
      g.fillStyle = 'rgba(255,246,228,0.30)'; g.beginPath(); g.moveTo(-rr + k, -rr * 0.6 + k); g.lineTo(rr + k, -rr * 0.2 + k); g.lineTo(rr * 0.5 + k, rr * 0.8 + k); g.lineTo(-rr * 0.7 + k, rr * 0.6 + k); g.closePath(); g.fill();
      g.fillStyle = 'rgba(10,8,6,0.78)'; g.beginPath(); g.moveTo(-rr, -rr * 0.6); g.lineTo(rr, -rr * 0.2); g.lineTo(rr * 0.5, rr * 0.8); g.lineTo(-rr * 0.7, rr * 0.6); g.closePath(); g.fill();
      g.restore();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.anisotropy = LOW ? 2 : 4;
    tx.userData = {glxCrack: s};
    return tx;
  }
  function crackTexFn(stage) {
    let s = stage | 0; if (!(s >= 0)) s = 0; if (s > NSTAGE - 1) s = NSTAGE - 1;
    if (!crackActive()) {
      /* flag off: hand back the original overlay (8 stages), nearest stage */
      try { if (typeof crackTex !== 'undefined' && crackTex && crackTex.length) return crackTex[Math.min(crackTex.length - 1, Math.round(s * 7 / 9))]; } catch (_) {}
      return null;
    }
    return CT[s] || (CT[s] = drawCrack(s));
  }
  U.crackTex = crackTexFn;
  U.stages = NSTAGE;
  U.crackCount = () => { let n = 0; for (let i = 0; i < NSTAGE; i++) if (CT[i]) n++; return n; };

  /* ---------------- Animations hooks (optional) ---------------- */
  U.hooked = 0;
  let tries = 0;
  const scratch = {r: 0, g: 0, b: 0};
  function hookUp() {
    const H = WIN.__glxAniHooks;
    if (U.hooked || !H || typeof H.on !== 'function') return false;
    try {
      /* only a warm-up, so the first sample of a block never lands in the frame its debris spawns */
      H.on('mineHit', function (p) { if (p) tint(p.blockId, scratch); });
      H.on('footstep', function (p) { if (p) tint(p.blockId, scratch); });
      U.hooked = 1;
    } catch (x) { ERR('hook', x); }
    return true;
  }
  if (!hookUp()) {
    const iv = setInterval(function () { try { if (hookUp() || ++tries > 120) clearInterval(iv); } catch (x) { ERR('hookPoll', x); clearInterval(iv); } }, 2000);
  }

  /* ---------------- start: build the cracks a few at a time, off the first frames ---------------- */
  U.on = 1;
  let ci = 0;
  (function step() { try { if (!offAll() && ci < NSTAGE) { if (!CT[ci]) CT[ci] = drawCrack(ci); ci++; setTimeout(step, 400); } } catch (x) { ERR('crack', x); } })();
  U.set = function (v) { U.on = v ? 1 : 0; };
})(typeof window !== 'undefined' ? window : this);
