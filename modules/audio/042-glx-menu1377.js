
/* GLX-MENU1377 (t1377, v1.2.132): a richer Glencraft theme on the main menu.
   Remixed only from in-repo tracks (the_glen_opens, glencraft_theme_extended,
   highland_mist, glen_dawn, heather_air, old_pine). Plays on the title screen
   only and fades out when the game starts, so it does not sit on top of the
   soundtrack. window.__noMenu1377 = 1 brings back the old menu ambience. */
(function menu1377(WIN) {
  const U = WIN.__menu1377 = {on: 0, err: null, src: null, loop: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const OFF = !!(WIN.__noMenu1377 || (typeof location !== 'undefined' && /[?&]nomenu1377\b/.test(location.search)));
  if (OFF) { U.off = 1; return; }
  const LOOP0 = 48, LOOP1 = 112;
  const SRC_OGG = 'music/menu_theme.ogg', SRC_MP3 = 'music/menu_theme.mp3';
  let buf = null, node = null, gain = null, loading = 0, want = 0, faded = 0;

  function acOk() { return typeof AC !== 'undefined' && AC; }

  function load() {
    if (buf || loading) return loading;
    if (!acOk()) return 0;
    loading = 1; U.src = SRC_OGG;
    const tryUrl = (url, next) => fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); })
      .then(ab => AC.decodeAudioData(ab.slice ? ab.slice(0) : ab))
      .then(b => { buf = b; loading = 2; U.src = url; if (want && !started) start(); })
      .catch(e => { if (next) return tryUrl(next, null); ERR('load', e); loading = 0; });
    tryUrl(SRC_OGG, SRC_MP3);
    return 1;
  }

  function vol() {
    try { return Math.max(0, Math.min(1, (typeof SET !== 'undefined' && SET && SET.music) || 0)) * 0.72; } catch (_) { return 0.5; }
  }

  function start() {
    try {
      if (OFF || (typeof started !== 'undefined' && started) || !acOk()) return;
      want = 1; faded = 0;
      if (AC.state === 'suspended') try { AC.resume(); } catch (_) {}
      if (!buf) { load(); return; }
      if (node) return;
      if (!gain) { gain = AC.createGain(); gain.gain.value = 0; gain.connect(AC.destination); }
      const s = AC.createBufferSource();
      s.buffer = buf; s.loop = true; s.loopStart = LOOP0; s.loopEnd = Math.min(LOOP1, buf.duration);
      s.connect(gain); s.start(0);
      node = s; U.loop = 1; U.on = 1;
      try { gain.gain.cancelScheduledValues(AC.currentTime); gain.gain.setValueAtTime(0.0001, AC.currentTime); gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol()), AC.currentTime + 1.2); } catch (_) { gain.gain.value = vol(); }
    } catch (e) { ERR('start', e); }
  }

  function fade() {
    try {
      want = 0;
      if (!gain || !node) { U.on = 0; return; }
      if (faded) return; faded = 1;
      const t = AC.currentTime;
      try { gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value || vol()), t); gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15); } catch (_) { gain.gain.value = 0; }
      const n = node; node = null; U.on = 0;
      setTimeout(() => { try { n.stop(); n.disconnect(); } catch (_) {} }, 1400);
    } catch (e) { ERR('fade', e); }
  }

  function hushC132() {
    try {
      const C = WIN.__c132; if (!C || C._m1377 || typeof C.tick !== 'function') return;
      const old = C.tick;
      C.tick = function () { try { if (!OFF && typeof started !== 'undefined' && !started) return; } catch (_) {} return old.apply(this, arguments); };
      C._m1377 = 1;
    } catch (e) { ERR('c132', e); }
  }
  function hushAlbum() {
    try {
      const A = WIN.__v126x; if (!A || A._m1377 || typeof A.tick !== 'function') return;
      const old = A.tick;
      A.tick = function () { try { if (!OFF && typeof started !== 'undefined' && !started) return; } catch (_) {} return old.apply(this, arguments); };
      A._m1377 = 1;
    } catch (e) { ERR('album', e); }
  }

  setInterval(() => {
    try {
      hushC132(); hushAlbum();
      if (typeof started === 'undefined') return;
      if (!started) start();
      else if (want || node || U.on) fade();
      if (gain && U.on && acOk()) {
        const v = vol();
        try { if (Math.abs((gain.gain.value || 0) - v) > 0.04) gain.gain.setTargetAtTime(Math.max(0.0001, v), AC.currentTime, 0.2); } catch (_) {}
      }
    } catch (e) { ERR('tick', e); }
  }, 250);
  U.start = start; U.fade = fade;
})(window);
