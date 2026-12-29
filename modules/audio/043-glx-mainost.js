
/* GLX-MAINOST (v1.2.161): the Glencraft main soundtrack, Minecraft-style.
   Eleven original songs, each over 10 minutes (music/main/NN_*.ogg, Opus ~96 kbps), shuffled with no immediate
   repeat and a 3-4 minute silence between songs. Song 1 is the extended, re-arranged version of the title-screen
   launch theme (menu_theme, GLX-MENU1377), so the music starts at launch and carries on into the world without
   restarting. It fades out and waits in caves and Agartha (own cave pieces), the Nether (own piece) and the sand
   island / Egypt (GLX-C258 desert tune), then comes back where it left off.
   Streamed with plain <audio> elements (never decoded into memory), one file loaded at a time, nothing preloaded.
   Each song is rebuilt from its own original audio and remastered toward the original Glencraft theme (v1.2.203,
   files in music/main-warm/). Off: window.__noMainOstWarm = 1 (or ?nomainostwarm) uses the previous files in music/main/.
   Turn off the soundtrack: window.__noMainOst = 1 before load (or ?nomainost). The old modes (Calm, Classic, Hardcore, Album)
   and the menu theme are untouched when it is off. Launch handover: window.__noMainOstLaunch = 1 keeps the old
   menu theme on the title screen and starts the main soundtrack when the world loads instead. */
(function mainOst(WIN) {
  const U = WIN.__mainOst = {on: 0, off: 0, err: null, zone: 'menu', mood: '', song: null, cave: null, state: 'idle',
    plays: 0, gaps: 0, errors: 0, blocked: 0, bag: [], hist: [], gapLeft: 0, vol: 0, caveVol: 0, fades: 0, launch: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); };
  if (WIN.__mainOstOff) {
    U.off = 1;
    try { const b = document.querySelector('#ostSeg [data-ost="main"]'); if (b) b.remove(); } catch (_) {}
    return;
  }
  U.on = 1;
  // v1.2.203 default: warmer, one-song remasters in music/main-warm/.
  // window.__noMainOstWarm = 1 (or ?nomainostwarm) uses the previous files in music/main/.
  // Clean Edition: music/main/ removed. ?nomainostwarm / __noMainOstWarm also use music/main-warm/.
  const WARM = true;
  const BASE = 'music/main-warm/';
  /* GLX-MENUTHEME8: the title-screen (launch) song is the menu theme re-orchestrated (same melody and chords as menu_theme) with sampled piano, strings, horn, harp and glockenspiel.
     It loops seamlessly while you stay on the menu and carries on into the world like song 1 did. The shuffle, the
     other songs and GLX-MENU1377 are unchanged. Off: window.__noMenuTheme8 = 1, ?nomenutheme8, or
     localStorage glen_nomenutheme8 = '1' (song 1 from music/main-warm/ plays at launch again). */
  const M8_SRC = 'music/menu_theme8c.ogg';
  /* v1.2.306 GLX-THEMEV2: GLX-MENUTHEME8 is opt-in now (window.__menuTheme8On = 1, ?menutheme8, or localStorage glen_menutheme8 = '1'); the old off switches still win.
     old: const M8 = !(WIN.__noMenuTheme8 || (typeof location !== 'undefined' && /[?&]nomenutheme8\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nomenutheme8') === '1'; } catch (_) { return false; } })()); */
  const M8 = !!(WIN.__menuTheme8On || (typeof location !== 'undefined' && /[?&]menutheme8\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_menutheme8') === '1'; } catch (_) { return false; } })()) && !(WIN.__noMenuTheme8 || (typeof location !== 'undefined' && /[?&]nomenutheme8\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nomenutheme8') === '1'; } catch (_) { return false; } })());
  U.menu8 = M8 ? 1 : 0;
  /* GLX-THEMEUP (v1.2.283): song 1 (Glencraft Theme) plays from a mix-upgraded master of the same recording:
     same audio, arrangement, tempo, melody and length, with a fuller low end from its own bass, clearer low mids,
     a little more presence, air, width and depth, mastered to about -14 LUFS. The original file stays in place.
     Off: window.__noThemeUp = 1, ?nothemeup, or localStorage glen_nothemeup = '1' (plays 01_glencraft_theme.ogg again). */
  const TU_FILE = '01_glencraft_theme_up.ogg';
  /* v1.2.306 GLX-THEMEV2: GLX-THEMEUP is opt-in now (window.__themeUpOn = 1, ?themeup, or localStorage glen_themeup = '1'), and only when GLX-THEMEV2 is off.
     old: const TU = !(WIN.__noThemeUp || (typeof location !== 'undefined' && /[?&]nothemeup\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nothemeup') === '1'; } catch (_) { return false; } })()); */
  const TU = !!(WIN.__themeUpOn || (typeof location !== 'undefined' && /[?&]themeup\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_themeup') === '1'; } catch (_) { return false; } })()) && !(WIN.__noThemeUp || (typeof location !== 'undefined' && /[?&]nothemeup\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nothemeup') === '1'; } catch (_) { return false; } })());
  U.themeUp = TU ? 1 : 0;
  /* GLX-THEMEV2 (v1.2.306): song 1, at launch and in the world shuffle, plays a new master of Frankie's own
     01_glencraft_theme.ogg, worked straight on the original stereo recording (no stem splitting, nothing re-played):
     the harsh upper-mid peaks are calmed only in the moments they flare, a gentle warm low-end lift where the bass is
     light, soft tape-style warmth, a quiet band-limited hall, mono-safe low end, about -14 LUFS / -1 dBTP.
     Off: window.__noThemeV2 = 1, ?nothemev2, or localStorage glen_nothemev2 = '1' (plays the untouched 01_glencraft_theme.ogg). */
  const V2_FILE = '01_glencraft_theme_v2.ogg';
  const V2 = !(WIN.__noThemeV2 || (typeof location !== 'undefined' && /[?&]nothemev2\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nothemev2') === '1'; } catch (_) { return false; } })());
  U.themeV2 = V2 ? 1 : 0;
  /* GLX-THEMEV3 (v1.2.315): song 1 plays the deeper-lead master of Frankie's own recording: the high whistle-like lead melody is brought down an octave,
     rounded and softened with more warm body under it, then mastered the same way as GLX-THEMEV2 (about -14 LUFS, true peak under -1.3 dBTP).
     Off: window.__noThemeV3 = 1, ?nothemev3, or localStorage glen_nothemev3 = '1' (plays 01_glencraft_theme_v2.ogg again). GLX-THEMEV2's own off switch still plays the untouched original. */
  const V3_FILE = '01_glencraft_theme_v3.ogg';
  const V3 = V2 && !(WIN.__noThemeV3 || (typeof location !== 'undefined' && /[?&]nothemev3\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nothemev3') === '1'; } catch (_) { return false; } })());
  U.themeV3 = V3 ? 1 : 0;
  /* GLX-THEMEV4 (v1.2.318): song 1 plays the refined deeper-lead master of Frankie's own recording, built on GLX-THEMEV3: a little more lead clarity for phones and TVs,
     a wider, more cinematic reverb blend around the lead, a touch more deep bass weight and gentle section lifts into the big parts (about -14 LUFS, true peak -1.6 dBTP).
     Off: window.__noThemeV4 = 1, ?nothemev4, or localStorage glen_nothemev4 = '1' (plays 01_glencraft_theme_v3.ogg again). ?nothemev3 still falls back to v2, ?nothemev2 to the untouched original. */
  const V4_FILE = '01_glencraft_theme_v4.ogg';
  const V4 = V3 && !(WIN.__noThemeV4 || (typeof location !== 'undefined' && /[?&]nothemev4\b/.test(location.search)) || (function () { try { return localStorage.getItem('glen_nothemev4') === '1'; } catch (_) { return false; } })());
  U.themeV4 = V4 ? 1 : 0;
  const MAIN = /*MAIN_LIST*/[{"id":"glencraft_theme","file":"01_glencraft_theme.ogg","title":"Glencraft Theme","dur":776},{"id":"highland_mist","file":"02_highland_mist.ogg","title":"Highland Mist","dur":752},{"id":"glen_dawn","file":"03_glen_dawn.ogg","title":"Glen Dawn","dur":729},{"id":"loch_night","file":"04_loch_night.ogg","title":"Loch Night","dur":752},{"id":"heather_air","file":"05_heather_air.ogg","title":"Heather Air","dur":706},{"id":"under_the_glen","file":"06_under_the_glen.ogg","title":"Under the Glen","dur":729},{"id":"old_pine","file":"07_old_pine.ogg","title":"Old Pine","dur":706},{"id":"skye_embers","file":"08_skye_embers.ogg","title":"Skye Embers","dur":729},{"id":"stone_and_peat","file":"09_stone_and_peat.ogg","title":"Stone and Peat","dur":711},{"id":"cairn","file":"10_cairn.ogg","title":"Cairn","dur":729},{"id":"ember_sea","file":"11_ember_sea.ogg","title":"Ember Sea","dur":755}]/*END*/;
  const CAVES = /*CAVE_LIST*/{"cave1": "cave_deep.ogg", "blue": "cave_blue.ogg", "purple": "cave_purple.ogg", "agartha": "cave_agartha.ogg", "hell": "cave_hell.ogg"}/*END*/;
  const GAP_MIN = 180, GAP_MAX = 240;          // silence between songs, seconds
  const CAVE_GAP_MIN = 75, CAVE_GAP_MAX = 150; // silence between cave pieces
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();
  const launchFirst = MAIN[0] && MAIN[0].id;

  function userVol() { try { return clamp(typeof SET !== 'undefined' && SET && SET.music != null ? SET.music : 0.7, 0, 1) * 0.72; } catch (_) { return 0.5; } }
  function hiddenTab() { try { return typeof document !== 'undefined' && document.visibilityState === 'hidden'; } catch (_) { return false; } }
  function modeOn() { try { return !!(WIN.__v1248 && WIN.__v1248.soundtrack && WIN.__v1248.soundtrack() === 'main'); } catch (_) { return false; } }

  // one streaming player per role: 'main' keeps its place while paused, 'cave' serves caves/Agartha/Nether
  function mk(role) {
    const P = {role, a: null, item: null, vol: 0, tgt: 0, playing: 0, seek: 0, gapAt: 0, wantPlay: 0, firstDone: 0};
    P.attach = (item) => {
      if (!P.a) {
        const a = new Audio();
        a.preload = 'none'; a.loop = false; a.volume = 0;
        a.addEventListener('ended', () => onEnded(P));
        a.addEventListener('error', () => onError(P));
        a.addEventListener('loadedmetadata', () => { try { if (P.seek > 0 && isFinite(a.duration) && P.seek < a.duration - 5) a.currentTime = P.seek; } catch (_) {} P.seek = 0; });
        P.a = a;
      }
      P.item = item;
      /* old: P.a.src = item.src || (BASE + ((TU && item.file === '01_glencraft_theme.ogg') ? TU_FILE : item.file));   (GLX-MENUTHEME8 launch item may carry its own src; GLX-THEMEUP) */
      /* old (v1.2.312): P.a.src = item.src || (BASE + (item.file === '01_glencraft_theme.ogg' ? (V2 ? V2_FILE : (TU ? TU_FILE : item.file)) : item.file));   (GLX-THEMEV2) */
      /* old (v1.2.315): item.src || (BASE + (item.file === '01_glencraft_theme.ogg' ? (V2 ? (V3 ? V3_FILE : V2_FILE) : (TU ? TU_FILE : item.file)) : item.file));   (GLX-THEMEV3, then GLX-THEMEV2 / GLX-MENUTHEME8 / GLX-THEMEUP) */
      P.a.src = item.src || (BASE + (item.file === '01_glencraft_theme.ogg' ? (V2 ? (V3 ? (V4 ? V4_FILE : V3_FILE) : V2_FILE) : (TU ? TU_FILE : item.file)) : item.file));   /* GLX-THEMEV4 (then GLX-THEMEV3 / GLX-THEMEV2 / GLX-MENUTHEME8 / GLX-THEMEUP) */
      try { P.a.load(); } catch (_) {}
    };
    P.release = () => {
      try { if (P.a) { P.a.pause(); P.a.removeAttribute('src'); P.a.load(); } } catch (_) {}
      P.item = null; P.playing = 0; P.vol = 0; P.tgt = 0;
    };
    return P;
  }
  const M = mk('main'), C = mk('cave');
  U.players = {M, C};

  function pickNext() {
    if (!U.bag.length) {
      const last = U.hist.length ? U.hist[U.hist.length - 1] : null;
      let ids;
      ids = MAIN.map(s => s.id);
      for (let i = ids.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
      if (ids.length > 1 && ids[0] === last) { const t = ids[0]; ids[0] = ids[ids.length - 1]; ids[ids.length - 1] = t; }
      U.bag = ids;
    }
    return U.bag.shift();
  }
  function startMain(forceId) {
    let id = forceId;
    if (!id) {
      if (!U.hist.length && launchFirst) { id = launchFirst; U.launch = 1; U.bag = MAIN.map(s => s.id).filter(i => i !== launchFirst); for (let i = U.bag.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = U.bag[i]; U.bag[i] = U.bag[j]; U.bag[j] = t; } }
      else id = pickNext();
    } else { const k = U.bag.indexOf(id); if (k >= 0) U.bag.splice(k, 1); }
    let item = MAIN.find(s => s.id === id) || MAIN[0];
    if (M8 && U.launch === 1 && U.plays === 0 && item.id === launchFirst) item = Object.assign({}, item, {src: M8_SRC, m8: 1});   /* GLX-MENUTHEME8 */
    U.hist.push(item.id); if (U.hist.length > 40) U.hist.shift();
    U.song = item.id; U.plays++;
    M.attach(item); M.vol = 1; M.tgt = 1; M.playing = 1; M.seek = 0; M.wantPlay = 1; M.gapAt = 0;
    U.state = 'playing';
    tryPlay(M);
  }
  function tryPlay(P) { if (window.__glxZombies && window.__glxZombies.active) return;
    if (!P.a || !P.item) return;
    try {
      const p = P.a.play();
      if (p && p.catch) p.catch(e => { U.blocked++; P.blockedAt = now(); if (e && e.name !== 'NotAllowedError' && e.name !== 'AbortError') onError(P); });
    } catch (e) { ERR('play', e); }
  }
  function onEnded(P) {
    if (P === M) {
      M.playing = 0; M.item = null; U.song = null; U.state = 'gap'; U.gaps++; M.vol = 0; M.tgt = 0;
      M.gapAt = now() + (U.gapOverride != null ? U.gapOverride : rnd(GAP_MIN, GAP_MAX)) * 1000;
      try { M.a.removeAttribute('src'); M.a.load(); } catch (_) {}
    } else {
      C.playing = 0; C.item = null; U.cave = null; C.vol = 0; C.tgt = 0;
      C.gapAt = now() + (U.caveGapOverride != null ? U.caveGapOverride : rnd(CAVE_GAP_MIN, CAVE_GAP_MAX)) * 1000;
      try { C.a.removeAttribute('src'); C.a.load(); } catch (_) {}
    }
  }
  function onError(P) {
    U.errors++;
    const back = Math.min(300, 20 * U.errors);
    if (P === M) { M.playing = 0; M.item = null; U.song = null; U.state = 'gap'; M.vol = 0; M.tgt = 0; M.gapAt = now() + back * 1000; }
    else { C.playing = 0; C.item = null; U.cave = null; C.vol = 0; C.tgt = 0; C.gapAt = now() + back * 1000; }
  }

  // ---- zones: where are we? ----
  let zoneRaw = 'menu', zoneSince = 0, zoneCur = 'menu', moodNow = 'day';
  function readZone() {
    try {
      if (U.forceZone) return U.forceZone;
      if (typeof started !== 'undefined' && !started) return 'menu';
      const D = typeof DIM !== 'undefined' && DIM ? DIM.cur : null;
      if (D === 'hell') return 'nether';
      if (D === 'agartha') { moodNow = 'agartha'; return 'cave'; }
      if (D === 'egypt') return 'sand';
      const c258 = WIN.__c258;
      if (c258 && (c258.want || (+c258.mix || 0) > 0.05)) return 'sand';
      const m = WIN.__v1248 && WIN.__v1248.detectMood ? WIN.__v1248.detectMood() : 'day';
      moodNow = m;
      if (m === 'cave1' || m === 'blue' || m === 'purple' || m === 'hell') return 'cave';
      return 'world';
    } catch (e) { ERR('zone', e); return 'world'; }
  }
  function duckNow() {
    try {
      if (WIN.__v1251 && WIN.__v1251.songOn) return 1;      // the pop star's own song
      if (WIN.__c259 && WIN.__c259.on) return 1;            // Egyptian dance loop
      if (WIN.__vac && WIN.__vac()) return 1;               // vacuum
      // GLX-GTALOADOST: duck the Glencraft soundtrack while GlenTheftAuto is chosen.
      if (WIN.__gtaLoadOst && typeof WIN.__gtaLoadOst.shouldDuck === 'function' && WIN.__gtaLoadOst.shouldDuck()) return 1;
    } catch (_) {}
    return 0;
  }
  function caveKeyFor(zone) {
    if (zone === 'nether') return 'hell';
    return CAVES[moodNow] ? moodNow : 'cave1';
  }

  let last = now(), gestureBound = 0, caveMemo = null, caveEnterAt = 0, tickN = 0;
  function bindGesture() {
    if (gestureBound || typeof document === 'undefined') return; gestureBound = 1;
    const go = () => { try { if (M.wantPlay && M.a && M.a.paused && M.item) tryPlay(M); if (C.wantPlay && C.a && C.a.paused && C.item) tryPlay(C); } catch (_) {} };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(ev => document.addEventListener(ev, go, {passive: true, capture: true}));
  }

  function slew(P, dt) {
    const fade = P.tgt > P.vol ? (P.fadeIn || 4) : (P.fadeOut || 3);
    const step = dt / Math.max(0.2, fade);
    if (P.vol < P.tgt) P.vol = Math.min(P.tgt, P.vol + step); else if (P.vol > P.tgt) P.vol = Math.max(P.tgt, P.vol - step);
    if (P.a) { try { P.a.volume = clamp(P.vol * P.vol * userVol(), 0, 1); } catch (_) {} }  // squared: a smoother, more natural fade
  }

  function tick() { if (window.__glxZombies && window.__glxZombies.active) return;
    try {
      const t = now(); const dt = Math.min(1, (t - last) / 1000); last = t; tickN++;
      if (!modeOn()) { stopAll(); return; }
      bindGesture();
      const raw = readZone();
      if (raw !== zoneRaw) { zoneRaw = raw; zoneSince = t; }
      // enter hush-zones quickly, return to the open world only after a few settled seconds
      const hushRaw = raw === 'cave' || raw === 'nether' || raw === 'sand';
      const hushCur = zoneCur === 'cave' || zoneCur === 'nether' || zoneCur === 'sand';
      if (raw !== zoneCur) {
        const settle = hushRaw ? 1400 : (hushCur ? 6000 : 0);
        if (t - zoneSince >= settle) { zoneCur = raw; if (raw === 'cave' || raw === 'nether') caveEnterAt = t; }
      }
      U.zone = zoneCur; U.mood = moodNow;
      try { if (M.a && M.item && M.item.m8) { const lp = zoneCur === 'menu'; if (M.a.loop !== lp) M.a.loop = lp; } } catch (_) {}   /* GLX-MENUTHEME8: seamless loop on the title screen only */
      const off = duckNow() || hiddenTab() || userVol() < 0.01;
      const inMain = (zoneCur === 'menu' || zoneCur === 'world');
      const inCave = (zoneCur === 'cave' || zoneCur === 'nether');

      // ---- main soundtrack ----
      const mainAllowed = inMain && !off;
      if (M.playing && M.item) {
        if (mainAllowed) {
          M.tgt = 1; M.fadeIn = 4; M.fadeOut = 3;
          if (M.a && M.a.paused && !M.a.ended) { M.wantPlay = 1; if (!M.blockedAt || t - M.blockedAt > 1500) tryPlay(M); }
        } else {
          M.tgt = 0; M.fadeOut = off && !(zoneCur === 'cave' || zoneCur === 'nether' || zoneCur === 'sand') ? 1.5 : 3;
          if (M.vol <= 0.002 && M.a && !M.a.paused) { try { M.seek = 0; M.a.pause(); } catch (_) {} U.fades++; }
        }
        U.state = M.a && !M.a.paused ? 'playing' : (mainAllowed ? 'starting' : 'paused');
      } else if (mainAllowed && M.vol <= 0.002) {
        U.state = 'gap';
        if (!M.gapAt && !U.hist.length) { startMain(); }                 // launch: song 1 right away
        else if (M.gapAt && t >= M.gapAt) { M.gapAt = 0; startMain(); }
        else if (!M.gapAt) { startMain(); }
      }
      U.gapLeft = M.gapAt ? Math.max(0, Math.round((M.gapAt - t) / 1000)) : 0;

      // ---- cave / Agartha / Nether pieces ----
      if (inCave && !off) {
        const key = caveKeyFor(zoneCur);
        if (C.playing && C.item) {
          if (C.item.key !== key && t - (C.startedAt || 0) > 45000 && t - zoneSince > 10000 && !C.switchTo) { C.switchTo = key; }
          if (C.switchTo) {
            C.tgt = 0; C.fadeOut = 3.5;
            if (C.vol <= 0.002) { const k = C.switchTo; C.switchTo = null; startCave(k, 0); }
          } else { C.tgt = 1; C.fadeIn = 5; if (C.a && C.a.paused && !C.a.ended && (!C.blockedAt || t - C.blockedAt > 1500)) tryPlay(C); }
        } else if (!C.playing) {
          if (!C.gapAt) C.gapAt = t + (caveEnterAt && t - caveEnterAt < 4000 ? rnd(5000, 14000) : 0);
          if (t >= C.gapAt) {
            C.gapAt = 0;
            let seek = 0;
            if (caveMemo && caveMemo.key === key && t - caveMemo.at < 180000) seek = caveMemo.time;
            startCave(key, seek);
          }
        }
      } else if (C.playing && C.item) {
        C.tgt = 0; C.fadeOut = 3.5;
        if (C.vol <= 0.002) {
          try { if (C.a && C.item) caveMemo = {key: C.item.key, time: C.a.currentTime || 0, at: t}; } catch (_) {}
          C.release(); U.cave = null; C.gapAt = 0; C.switchTo = null;
        }
      } else if (!inCave) { C.gapAt = 0; }
      if (!inCave && !C.playing && C.a && C.a.src) { try { C.release(); } catch (_) {} }

      slew(M, dt); slew(C, dt);
      U.vol = +M.vol.toFixed(3); U.caveVol = +C.vol.toFixed(3);
      if (!M.playing && M.a && M.vol <= 0.002 && !M.a.paused) { try { M.a.pause(); } catch (_) {} }
    } catch (e) { ERR('tick', e); }
  }
  function startCave(key, seek) {
    const file = CAVES[key] || CAVES.cave1;
    const item = {id: file.replace(/\.ogg$/, ''), file, key};
    U.cave = item.id;
    C.attach(item); C.vol = 0; C.tgt = 1; C.fadeIn = 5; C.playing = 1; C.seek = seek || 0; C.wantPlay = 1; C.startedAt = now();
    tryPlay(C);
  }
  function stopAll() {
    try {
      if (M.playing || M.a && M.a.src) { M.release(); U.song = null; M.wantPlay = 0; }
      if (C.playing || C.a && C.a.src) { C.release(); U.cave = null; C.wantPlay = 0; }
      U.state = 'off';
    } catch (_) {}
  }

  // ---- hooks for tests / the apply script ----
  U.tick = tick;
  U.skipTo = id => { M.release(); startMain(id); };
  U.status = () => ({state: U.state, zone: U.zone, song: U.song, cave: U.cave, vol: U.vol, caveVol: U.caveVol, gapLeft: U.gapLeft,
    t: M.a ? +(M.a.currentTime || 0).toFixed(1) : 0, paused: M.a ? M.a.paused : null, bag: U.bag.length, hist: U.hist.slice(-12), errors: U.errors, blocked: U.blocked});
  U.songs = MAIN.map(s => s.id);
  // one-time default: players still on the old default (Calm, or nothing chosen) move to the main soundtrack.
  // Anyone who picks another mode afterwards keeps it.
  try {
    if (!localStorage.getItem('glen_mainost_mig')) {
      localStorage.setItem('glen_mainost_mig', '1');
      const V = WIN.__v1248, cur = V && V.soundtrack && V.soundtrack();
      if (V && V.setSoundtrack && (!cur || cur === 'calm')) V.setSoundtrack('main');
    }
  } catch (e) { ERR('migrate', e); }
  try { setInterval(tick, 200); } catch (e) { ERR('init', e); }
})(window);
