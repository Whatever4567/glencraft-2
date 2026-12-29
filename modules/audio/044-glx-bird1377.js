
/* GLX-BIRD1377 (t1377/t1378, v1.2.132): outdoor birds are real Scottish and UK
   recordings, picked by the 1.2.129 regional biome, with a dawn chorus and a
   tawny owl at night. Sparse 3D one-shots, quiet under the music, silent
   indoors and in caves. The soundtrack is not touched.
   window.__noBird1377 = 1 brings back the old synthesised birds. */
(function bird1377(WIN) {
  const U = WIN.__bird1377 = {on: 0, err: null, last: null, bio: 0, n: 0, dawn: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const OFF = !!(WIN.__noBird1377 || (typeof location !== 'undefined' && /[?&]nobird1377\b/.test(location.search)));
  if (OFF) { U.off = 1; return; }
  const SRC = 'assets/sfx/birds1377/';
  const FILES = ['robin','wren','blackbird','song_thrush','chaffinch','nuthatch','woodpecker','great_tit','blue_tit','skylark','curlew','cuckoo','snipe','yellowhammer','corn_bunting','reed_warbler','sedge_warbler','lapwing','raven','buzzard','corncrake','oystercatcher','gull','gull_bh','crossbill','golden_eagle','stonechat','whitethroat','owl'];
  const B = {HIGH:1, ISLE:2, SUPL:3, LAKE:4, MOOR:5, OAKN:6, WALES:7, YEW:8, FEN:9, SCRUB:10, IRE:11};
  const POOL = {
    1: ['crossbill','crossbill','crossbill','raven'],
    2: ['corncrake','oystercatcher','oystercatcher','gull','gull_bh'],
    3: ['skylark','skylark','curlew','crossbill'],
    4: ['raven','buzzard','buzzard','wren','robin'],
    5: ['curlew','curlew','skylark','skylark'],
    6: ['woodpecker','nuthatch','robin','robin','wren','wren','chaffinch','blackbird','song_thrush','great_tit','blue_tit'],
    7: ['raven','buzzard','buzzard','wren','robin'],
    8: ['skylark','skylark','yellowhammer','yellowhammer','corn_bunting'],
    9: ['reed_warbler','reed_warbler','sedge_warbler','lapwing','lapwing'],
    10:['stonechat','stonechat','whitethroat','whitethroat','wren'],
    11:['curlew','curlew','snipe','skylark','cuckoo']
  };
  const WOOD = ['robin','wren','blackbird','song_thrush','chaffinch','great_tit','blue_tit'];
  const COAST = ['oystercatcher','gull','gull','gull_bh'];
  const RARE = {1: 'golden_eagle'};
  const cache = {};
  let loading = {}, bus = null, lis = null;

  function acOk() { return typeof AC !== 'undefined' && AC; }
  function load(id) {
    if (cache[id] || loading[id] || FILES.indexOf(id) < 0) return cache[id];
    loading[id] = 1;
    const url = SRC + id + '.ogg';
    fetch(url).then(r => { if (!r.ok) throw new Error(id + ' ' + r.status); return r.arrayBuffer(); })
      .then(ab => AC.decodeAudioData(ab.slice ? ab.slice(0) : ab))
      .then(b => { cache[id] = b; loading[id] = 0; })
      .catch(e => { loading[id] = 0; ERR('load', e); });
    return null;
  }
  function ensure() {
    if (bus || !acOk()) return !!bus;
    try {
      bus = AC.createGain(); bus.gain.value = 1; U._bus = bus; U._load = load; U._cache = cache; U._files = FILES;
      if (AC.listener && AC.createPanner) {
        try { if (typeof AC.listener.positionX !== 'undefined') { AC.listener.positionX.value = 0; AC.listener.positionY.value = 0; AC.listener.positionZ.value = 0; } } catch (_) {}
      }
      bus.connect(AC.destination);
      const av2Off = !!(WIN.__noAudioV2 || /[?&]noaudiov2\b/i.test((typeof location !== 'undefined' && location.search) || '') || (function(){ try { return WIN.localStorage && WIN.localStorage.getItem('glen_noaudiov2') === '1'; } catch(_) { return false; } })());
      if (av2Off) { FILES.forEach(load); } else { U._lazy = 1; }
      U.on = 1; return true;
    } catch (e) { ERR('wire', e); return false; }
  }

  function biomeAt(x, z) {
    try {
      const G = WIN.__g1367;
      if (!G || !G.biome || WIN.__noG1367) return 6;
      const ll = (WIN.__c339 && __c339.fll) ? __c339.fll(x, z) : null;
      if (!ll) return 6;
      const g = (typeof groundTop === 'function') ? groundTop(x, z) : (typeof P !== 'undefined' ? P.y : 10);
      return G.biome(ll[0], ll[1], x, z, g) || 6;
    } catch (e) { ERR('bio', e); return 6; }
  }

  function mixPools() {
    const px = (typeof P !== 'undefined') ? P.x : 0, pz = (typeof P !== 'undefined') ? P.z : 0;
    const offs = [[0,0],[80,0],[-80,0],[0,80],[0,-80],[50,50],[-50,50]];
    const w = {};
    for (const [dx, dz] of offs) {
      const b = biomeAt(px + dx, pz + dz);
      w[b] = (w[b] || 0) + (dx === 0 && dz === 0 ? 3 : 1);
    }
    let pool = [];
    let main = 6, mw = 0;
    for (const k in w) { if (w[k] > mw) { mw = w[k]; main = +k; } }
    U.bio = main; U.blend = w;
    for (const k in w) {
      const p = POOL[+k] || POOL[6];
      for (let i = 0; i < w[k]; i++) pool = pool.concat(p);
    }
    try { if (WIN.__uks && __uks.coast) pool = pool.concat(COAST, COAST); } catch (_) {}
    return {pool: pool, main: main};
  }

  function isDawn() {
    try {
      if (typeof isNight !== 'undefined' && isNight) return 0;
      if (typeof daylight === 'number' && daylight > 0 && daylight < 0.42) return 1;
      if (typeof dayClock === 'number' && typeof CYCLE === 'number' && CYCLE) {
        const f = ((dayClock / CYCLE) % 1 + 1) % 1;
        if (f < 0.14) return 1;
      }
    } catch (_) {}
    return 0;
  }

  function playId(id, pan) { if (window.__glxZombies && window.__glxZombies.active) return 0;
    if (!ensure() || !acOk() || !cache[id]) { load(id); return 0; }
    const t = AC.currentTime + 0.05;
    const src = AC.createBufferSource(); src.buffer = cache[id];
    const g = AC.createGain();
    let sfx = 0.5, mus = 0.5;
    try { sfx = SET.sfx; mus = SET.music; } catch (_) {}
    const v = (0.07 + Math.random() * 0.07) * Math.max(0, Math.min(1, (sfx * 0.7 + mus * 0.3)));
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), t + 0.03);
    const dur = cache[id].duration || 4;
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.3, dur - 0.05));
    let panner;
    try {
      panner = AC.createPanner(); panner.panningModel = 'equalpower'; panner.distanceModel = 'inverse';
      panner.refDistance = 8; panner.maxDistance = 80; panner.rolloffFactor = 0.8;
      const ang = (pan != null ? pan : (Math.random() * 2 - 1)) * Math.PI;
      const dist = 14 + Math.random() * 28;
      const x = Math.sin(ang) * dist, z = -Math.cos(ang) * dist, y = 2 + Math.random() * 8;
      if (typeof panner.positionX !== 'undefined') { panner.positionX.setValueAtTime(x, t); panner.positionY.setValueAtTime(y, t); panner.positionZ.setValueAtTime(z, t); }
      else panner.setPosition(x, y, z);
    } catch (_) { panner = AC.createStereoPanner ? AC.createStereoPanner() : null; if (panner) panner.pan.value = pan || (Math.random() * 1.6 - 0.8); }
    src.connect(g); if (panner) { g.connect(panner); panner.connect(bus); } else g.connect(bus);
    src.start(t); src.stop(t + dur + 0.1);
    U.last = id; U.n++; return 1;
  }

  U.play = function (night, coast) { if (window.__glxZombies && window.__glxZombies.active) return 0;
    try {
      if (OFF || !ensure()) return 0;
      const hid = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (hid) return 0;
      const pan = Math.random() * 1.8 - 0.9;
      if (night) {
        if (Math.random() < 0.6 && cache.owl) { playId('owl', pan); try { if (WIN.__uks) __uks.owls++; } catch (_) {} }
        return 1;
      }
      const M = mixPools();
      let pool = M.pool.slice();
      if (isDawn()) { U.dawn = 1; pool = pool.concat(WOOD, WOOD, WOOD); }
      else U.dawn = 0;
      if (RARE[M.main] && Math.random() < 0.06) pool.push(RARE[M.main], RARE[M.main]);
      pool = pool.filter(id => cache[id] || FILES.indexOf(id) >= 0);
      if (!pool.length) return 0;
      const id = pool[Math.random() * pool.length | 0];
      if (!cache[id]) { load(id); return 0; }
      playId(id, pan);
      try { if (WIN.__uks) { __uks.birds++; __uks.last = id; } } catch (_) {}
      return 1;
    } catch (e) { ERR('play', e); return 0; }
  };
})(window);
