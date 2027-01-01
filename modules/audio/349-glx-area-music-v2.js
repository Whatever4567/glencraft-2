
/* GLX-AREA-MUSIC-V2: hype area music variety for the Firmament disc world.
   Five original seamless loops (music/area-v2/), streamed with plain <audio> elements:
     highlands  Scots Pine, Snowdonia, birch woods, Irish glens / moors, open coast   -> area_highlands_hype.ogg
     yew        Yew Woods, Heather Moor / Pink Woods sanctuary, alder fens             -> area_yew_mystic_groove.ogg
     volcanic   Hawthorn scrub and the Black Skeleton Castle                          -> area_volcanic_overdrive.ogg
     cosmic     Ice Wall, outer continents, outer realms, the space edge              -> area_ice_outer_cosmic.ogg
     night      Oak Woods spawn village at dusk and night, and the Clydebank world    -> area_clydebank_night_cruise.ogg
   Daytime Oak Woods spawn (home) keeps Glencraft Theme v13 and the main soundtrack untouched.
   Area changes wait for a 3.5 s border dwell, then crossfade over 8 s with equal-power gains.
   While an area track plays, the main soundtrack is eased down through its own <audio> element's volume
   (the soundtrack is not rerouted through Web Audio), and restored when you return home.
   Indoors the area music is low-passed warmly (to about 1.05 kHz) and slightly quieter, like sheltered rain.
   Silent in Zombies mode, on menus, while paused, in hidden tabs, in caves / Agartha / Nether / sand,
   underwater and inside the TARDIS. Streamed, never decoded; at most 2 area voices.
   Zero animation-frame loops: one 250 ms timer.
   Off: ?noAreaMusicV2=1, window.__noAreaMusicV2, localStorage.glen_noAreaMusicV2 === '1'.
   API: window.__areaMusicV2 = { status(), tick(), setArea(name|null), keepTheme(bool) }. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__areaMusicV2) return;
  var DOC = WIN.document;
  var U = WIN.__areaMusicV2 = { on: 0, off: 0, err: null, area: null, raw: null, region: null, voices: 0,
    dwellSec: 3.5, fadeSec: 8, indoor: 0, ducked: 0, ver: 'area-music-v2' };
  function ERR(w, e) { if (!U.err) U.err = w + ': ' + String(e && e.stack || e).slice(0, 200); }

  function queryOff() {
    try {
      var q = String(WIN.location && WIN.location.search || '');
      var m = /[?&]noareamusicv2(?:=([^&]*))?(?:&|$)/i.exec(q);
      if (!m) return false;
      var v = (m[1] == null ? '1' : m[1]).toLowerCase();
      return !(v === '0' || v === 'false');
    } catch (_) { return false; }
  }
  function lsOff() { try { return WIN.localStorage.getItem('glen_noAreaMusicV2') === '1'; } catch (_) { return false; } }
  function isOff() { return !!WIN.__noAreaMusicV2 || queryOff() || lsOff(); }

  var GET = {};
  function g(k) {
    try {
      var f = GET[k] || (GET[k] = Function('return typeof ' + k + " !== 'undefined' ? " + k + ' : undefined;'));
      var v = f();
      if (v !== undefined) return v;
    } catch (_) {}
    try { return WIN[k]; } catch (_) { return undefined; }
  }
  function now() { try { return WIN.performance.now(); } catch (_) { return Date.now(); } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var BASE = 'music/area-v2/';
  var FILES = {
    highlands: 'area_highlands_hype.ogg',
    yew: 'area_yew_mystic_groove.ogg',
    volcanic: 'area_volcanic_overdrive.ogg',
    cosmic: 'area_ice_outer_cosmic.ogg',
    night: 'area_clydebank_night_cruise.ogg'
  };
  var LEVEL = { highlands: 0.62, yew: 0.58, volcanic: 0.62, cosmic: 0.60, night: 0.58 };
  U.files = FILES;

  // ---------------- area detection (read-only) ----------------
  function blackCastleNear(P) {
    var bc = null;
    try {
      var L = g('g9castles');
      if (L && L.length) for (var i = 0; i < L.length; i++) if (L[i] && L[i][0] === 'black') bc = [L[i][1], L[i][2]];
    } catch (_) {}
    if (!bc) {
      try { var G = WIN.__gb6; var b = G && typeof G.blackC === 'function' && G.blackC(); if (b) bc = [b.x != null ? b.x : b[1], b.z != null ? b.z : b[2]]; } catch (_) {}
    }
    return !!(bc && typeof bc[0] === 'number' && Math.hypot(bc[0] - P.x, bc[1] - P.z) < 100);
  }
  function isDuskOrNight() {
    try {
      var dl = g('daylight');
      if (typeof dl === 'number') return dl < 0.42;
      if (g('isNight') === true) return true;
    } catch (_) {}
    return false;
  }
  function detect() {
    try {
      if (U.forceArea !== undefined) return U.forceArea;
      var gv = g('genVer');
      if (gv === 10 || g('cityGen') === true) { U.region = 'clydebank'; return 'night'; }
      var P = g('P');
      if (!P || typeof P.x !== 'number') return null;
      var reg = null;
      try {
        var DM = WIN.__discMap364;
        if (DM && typeof DM.regionAt === 'function' && DM.built !== false) reg = DM.regionAt(P.x, P.z);
      } catch (_) {}
      var zone = null;
      try { var VF = WIN.__visFirmament; if (VF && !VF.off && typeof VF.zone === 'string') zone = VF.zone; } catch (_) {}
      U.region = reg || zone || null;
      if (blackCastleNear(P) || zone === 'blackcastle' || reg === 'black_castle') return 'volcanic';
      if (reg === 'hawthorn_scrub' || reg === 'hawthorn_volcanic') return 'volcanic';
      if (reg === 'ice_wall' || reg === 'outer_realms' || reg === 'outer_continent' || reg === 'space' ||
          zone === 'icewall' || zone === 'deepspace') return 'cosmic';
      if (reg === 'yew_woods' || reg === 'heather_moor' || reg === 'alder_fens' || reg === 'pink_woods') return 'yew';
      if (reg === 'scots_pine' || reg === 'snowdonia' || reg === 'birch_woods' || reg === 'juniper_moor' ||
          reg === 'emerald_glens' || reg === 'killarney_woods' || reg === 'northern_ice' || reg === 'highlands') return 'highlands';
      if (reg === 'oak_woods' || reg === 'ocean' || reg === 'river' || reg == null) {
        // spawn home: Theme v13 by day; the night cruise after dusk around the Oak Woods village
        if (reg === 'oak_woods' || reg == null) return isDuskOrNight() ? 'night' : 'home';
        return 'highlands';
      }
      return 'highlands';
    } catch (e) { ERR('detect', e); return null; }
  }

  // ---------------- guards ----------------
  function zombiesOn() { try { return !!(WIN.__glxZombies && WIN.__glxZombies.active); } catch (_) { return false; } }
  function hidden() { try { return !!DOC && (DOC.hidden || DOC.visibilityState === 'hidden'); } catch (_) { return false; } }
  function inHushZone() {
    try {
      var D = g('DIM');
      if (D && D.cur) return true;
      var m = WIN.__v1248 && WIN.__v1248.detectMood ? WIN.__v1248.detectMood() : '';
      if (m === 'cave1' || m === 'blue' || m === 'purple' || m === 'hell' || m === 'agartha') return true;
      var z = WIN.__mainOst && WIN.__mainOst.zone;
      if (z === 'cave' || z === 'nether' || z === 'sand' || z === 'menu') return true;
      var c258 = WIN.__c258;
      if (c258 && (c258.want || (+c258.mix || 0) > 0.05)) return true;
      if (WIN.__uw === true || WIN.__uw === 1) return true;
      if (WIN.__tardisDim347 && WIN.__tardisDim347.active) return true;
      if (WIN.__tardisInside === true) return true;
    } catch (_) {}
    return false;
  }
  function playable() {
    if (g('started') === false) return false;
    if (g('paused') || g('menuOpen') || g('dead') === true) return false;
    if (hidden() || zombiesOn() || inHushZone()) return false;
    var SET = g('SET');
    if (SET && (SET.muted === true || SET.muted === 1)) return false;
    if (musicVol() <= 0.001) return false;
    return true;
  }
  function musicVol() {
    var SET = g('SET');
    var v = SET && SET.music != null ? Number(SET.music) : 0.7;
    if (!isFinite(v)) v = 0.7;
    return clamp(v, 0, 1);
  }

  // ---------------- voices: two streaming <audio> decks ----------------
  var ctx = null, master = null, lp = null;
  function audioCtx() {
    if (ctx && ctx.state !== 'closed') return ctx;
    var ac = g('AC');
    if (ac && typeof ac.createGain === 'function' && ac.state !== 'closed') ctx = ac;
    return ctx;
  }
  function ensureBus() {
    var ac = audioCtx();
    if (!ac) return null;
    if (!master) {
      master = ac.createGain(); master.gain.value = 1;
      lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.6;
      master.connect(lp);
      var dest = g('master');
      lp.connect(dest && typeof dest.connect === 'function' ? dest : ac.destination);
    }
    return ac;
  }
  function Deck() { this.a = null; this.src = null; this.gain = null; this.area = null; this.lvl = 0; this.from = 0; this.to = 0; this.t0 = 0; this.failed = 0; }
  Deck.prototype.ensure = function () {
    var ac = ensureBus();
    if (!ac) return false;
    if (!this.a) {
      var a = DOC.createElement('audio');
      a.preload = 'auto'; a.loop = true; a.crossOrigin = 'anonymous';
      try { a.setAttribute('playsinline', ''); } catch (_) {}
      this.a = a;
      try {
        this.src = ac.createMediaElementSource(a);
        this.gain = ac.createGain(); this.gain.gain.value = 0;
        this.src.connect(this.gain); this.gain.connect(master);
      } catch (e) { ERR('deck', e); return false; }
    }
    return true;
  };
  Deck.prototype.load = function (area) {
    if (!this.ensure()) return;
    if (this.area === area) return;
    this.area = area;
    try { this.a.src = BASE + FILES[area] + '?v=1.2.415'; this.a.load(); } catch (e) { ERR('load', e); }
  };
  Deck.prototype.play = function () {
    try {
      if (!this.a || !this.area) return;
      // Never connect or reroute the existing soundtrack; only resume the context used by the new area decks.
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (_) {} }
      if (this.a.paused) { var p = this.a.play(); if (p && p.catch) p.catch(function () {}); }
    } catch (_) {}
  };
  Deck.prototype.pause = function () { try { if (this.a && !this.a.paused) this.a.pause(); } catch (_) {} };
  Deck.prototype.release = function () {
    try { if (this.a) { this.a.pause(); this.a.removeAttribute('src'); this.a.load(); } } catch (_) {}
    this.area = null; this.lvl = 0; this.to = 0; this.from = 0;
  };
  Deck.prototype.fadeTo = function (to, t, secs) {
    if (Math.abs(this.to - to) < 1e-4) return;
    this.from = this.lvl; this.to = to; this.t0 = t; this.dur = Math.max(0.05, secs) * 1000;
  };
  Deck.prototype.step = function (t) {
    var k = clamp((t - this.t0) / (this.dur || 0.05), 0, 1);
    // equal-power curve
    var e = Math.sin(k * Math.PI / 2);
    if (this.to < this.from) e = 1 - Math.cos(k * Math.PI / 2);
    this.lvl = this.from + (this.to - this.from) * e;
    if (this.gain) { try { this.gain.gain.setTargetAtTime(this.lvl * (LEVEL[this.area] || 0.6) * indoorGain() * (musicVol() / 0.7), ctx.currentTime, 0.05); } catch (_) {} }
    return this.lvl;
  };
  var A = new Deck(), B = new Deck();
  var active = A, idle = B;

  // ---------------- main soundtrack duck (direct element volume; no Web Audio rerouting) ----------------
  var tap = null;
  var duck = 1, duckTarget = 1;
  var keepTheme = false;
  function soundtrackEl() {
    try {
      var M = WIN.__mainOst && WIN.__mainOst.players && WIN.__mainOst.players.M;
      return M && M.a ? M.a : null;
    } catch (_) { return null; }
  }
  // Capture every volume write by the game, including user volume changes, and scale it immediately.
  // This avoids brief bursts of full volume between the soundtrack timer and this timer.
  function attachTap(el) {
    var owner = el, desc = null;
    while (owner && !desc) { desc = Object.getOwnPropertyDescriptor(owner, 'volume'); if (!desc) owner = Object.getPrototypeOf(owner); }
    if (!desc) throw new Error('soundtrack volume unavailable');
    var own = owner === el;
    if (own && !desc.configurable) throw new Error('soundtrack volume cannot be scaled');
    var raw = el.volume;
    var t = { el: el, base: raw, own: own, desc: desc, factor: 1 };
    function write(v) {
      v = clamp(Number(v) || 0, 0, 1);
      if (desc.set) desc.set.call(el, v);
      else raw = v;
    }
    function read() { return desc.get ? desc.get.call(el) : raw; }
    t.write = write;
    t.getter = function () { return read(); };
    t.setter = function (v) {
      var n = Number(v);
      if (!isFinite(n) || n < 0 || n > 1) {
        // Preserve native validation of invalid media-element volumes.
        if (desc.set) desc.set.call(el, v);
        throw new RangeError('invalid media volume');
      }
      t.base = n;
      write(n * t.factor);
    };
    Object.defineProperty(el, 'volume', { configurable: true, enumerable: desc.enumerable, get: t.getter, set: t.setter });
    tap = t;
    return t;
  }
  function releaseTap() {
    var t = tap;
    tap = null;
    if (!t) return;
    try {
      var el = t.el;
      var current = Object.getOwnPropertyDescriptor(el, 'volume');
      if (current && current.set === t.setter) {
        t.write(t.base);
        if (t.own) {
          if (!t.desc.get && !t.desc.set) {
            var restored = Object.assign({}, t.desc, { value: t.base });
            Object.defineProperty(el, 'volume', restored);
          } else Object.defineProperty(el, 'volume', t.desc);
        } else {
          if (!delete el.volume) throw new Error('could not restore soundtrack volume');
        }
      } else {
        el.volume = t.base;
      }
    } catch (e) { ERR('restore', e); }
  }
  function restoreSoundtrack() {
    releaseTap();
    duck = 1; duckTarget = 1;
    U.ducked = 0;
  }
  function applyDuck(dt, want) {
    try {
      duckTarget = want && !keepTheme ? 0 : 1;
      var el = soundtrackEl();
      if (tap && tap.el !== el) releaseTap();
      var secs = duckTarget < duck ? 8 : 6;
      var step = dt / secs;
      if (duck < duckTarget) duck = Math.min(duckTarget, duck + step);
      else duck = Math.max(duckTarget, duck - step);
      if (duck >= 0.999 && duckTarget === 1) { restoreSoundtrack(); return; }
      if (!el) { U.ducked = 0; return; }
      if (!tap) attachTap(el);
      tap.factor = duck <= 0 ? 0 : Math.max(0, Math.cos((1 - duck) * Math.PI / 2));
      tap.write(tap.base * tap.factor);
      U.ducked = +(1 - duck).toFixed(3);
    } catch (e) {
      ERR('duck', e);
      restoreSoundtrack();
    }
  }

  // ---------------- indoor muffle ----------------
  var indoorSm = 0;
  function indoorNow() {
    try {
      var bg = WIN.__birdMobGate;
      if (bg && !bg.off) {
        if (typeof bg.indoorSmooth === 'number') return clamp(bg.indoorSmooth, 0, 1);
        if (bg.indoor) return 1;
      }
    } catch (_) {}
    return 0;
  }
  function indoorGain() { return 1 - 0.22 * indoorSm; }
  function applyIndoor(dt) {
    var target = indoorNow();
    indoorSm += (target - indoorSm) * Math.min(1, dt / 0.7);
    U.indoor = +indoorSm.toFixed(3);
    if (lp && ctx) {
      var hz = 18000 * Math.pow(1050 / 18000, indoorSm);
      try { lp.frequency.setTargetAtTime(hz, ctx.currentTime, 0.3); } catch (_) {}
    }
  }

  // ---------------- dwell ----------------
  var cur = 'home', pend = null, pendSince = 0, manual = undefined;
  function dwell(raw, t) {
    if (raw == null) return cur;
    if (raw === cur) { pend = null; return cur; }
    if (pend !== raw) { pend = raw; pendSince = t; return cur; }
    if (t - pendSince >= U.dwellSec * 1000) { cur = raw; pend = null; }
    return cur;
  }

  var last = now(), timer = null, gesture = 0;
  function bindGesture() {
    if (gesture || !DOC) return; gesture = 1;
    var go = function () {
      try {
        if (ctx && ctx.state === 'suspended') ctx.resume();
        if (active.to > 0) active.play();
      } catch (_) {}
    };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) { DOC.addEventListener(ev, go, { passive: true, capture: true }); });
  }

  function voiceCount() {
    var n = 0;
    if (A.a && !A.a.paused) n++;
    if (B.a && !B.a.paused) n++;
    return n;
  }

  function tick() {
    try {
      var t = now(); var dt = Math.min(1, (t - last) / 1000); last = t;
      if (isOff()) {
        if (U.on) { A.release(); B.release(); }
        if (tap || duck !== 1) restoreSoundtrack();
        U.on = 0; U.off = 1; U.voices = 0;
        return;
      }
      U.on = 1; U.off = 0;
      bindGesture();
      applyIndoor(dt);
      var ok = playable();
      var raw = ok ? (manual !== undefined ? manual : detect()) : null;
      U.raw = raw;
      var area = ok ? dwell(raw, t) : cur;
      if (!ok) { pend = null; }
      U.area = area;
      var want = ok && area && area !== 'home' && FILES[area];

      if (want) {
        if (active.area !== area) {
          if (idle.area === area && idle.lvl > 0.001) {
            var tmp = active; active = idle; idle = tmp;
          } else {
            // move current active to idle (fading out) and start the new area on the other deck
            if (active.area && active.lvl > 0.001) {
              if (idle.lvl > 0.001) idle.lvl = 0;
              idle.release();
              idle = active; active = (active === A) ? B : A;
              idle.fadeTo(0, t, U.fadeSec);
            }
            active.load(area);
            active.lvl = 0; active.from = 0; active.to = 0;
            active.fadeTo(1, t, U.fadeSec);
          }
          if (idle !== active && idle.area && idle.to !== 0) idle.fadeTo(0, t, U.fadeSec);
        } else if (active.to !== 1) {
          active.fadeTo(1, t, U.fadeSec);
        }
        active.play();
      } else {
        if (active.area && active.to !== 0) active.fadeTo(0, t, ok ? U.fadeSec : 1.5);
        if (idle.area && idle.to !== 0) idle.fadeTo(0, t, ok ? U.fadeSec : 1.5);
      }
      var la = active.step(t), li = idle.step(t);
      if (idle.a && idle.to === 0 && li <= 0.001) idle.pause();
      if (active.a && active.to === 0 && la <= 0.001) active.pause();
      if (!ok) { if (hidden() || zombiesOn()) { active.pause(); idle.pause(); } }

      function deckAudible(d) {
        var a = d.a;
        return !!(a && !a.paused && !a.ended && !a.error && d.lvl > 0.02 &&
          (typeof a.readyState !== 'number' || a.readyState >= 2));
      }
      var canHear = !!ctx && ctx.state === 'running';
      var areaAudible = canHear && (deckAudible(active) || deckAudible(idle));
      if (!canHear) restoreSoundtrack();
      else applyDuck(dt, !!want && areaAudible);
      U.voices = voiceCount();
      U.decks = [A.area, B.area];
      U.levels = [+A.lvl.toFixed(3), +B.lvl.toFixed(3)];
    } catch (e) { ERR('tick', e); restoreSoundtrack(); }
  }

  U.tick = tick;
  U.setArea = function (name) { manual = name === null ? undefined : name; return manual; };
  U.keepTheme = function (b) { keepTheme = !!b; return keepTheme; };
  U.status = function () {
    return { on: U.on, off: U.off, area: U.area, raw: U.raw, region: U.region, pending: pend, voices: voiceCount(),
      indoor: U.indoor, ducked: U.ducked, decks: [A.area, B.area], levels: [+A.lvl.toFixed(3), +B.lvl.toFixed(3)],
      paused: [A.a ? A.a.paused : null, B.a ? B.a.paused : null], err: U.err, dwellSec: U.dwellSec, fadeSec: U.fadeSec };
  };
  U.detect = detect;
  try { timer = WIN.setInterval(tick, 250); } catch (e) { ERR('init', e); }
  try { if (DOC) DOC.addEventListener('visibilitychange', function () { tick(); }, { passive: true }); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
