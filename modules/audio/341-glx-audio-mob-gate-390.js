
/* GLX audio mob gate 390: ambient animal calls only sound when a matching living mob is nearby.
   Phantom sources gated:
     glx-zone-wildlife-audio: mammoth trumpet, elk / red-deer bugle, brown bear grunt,
       cave bat chirps, cave spider chitter.
     glx-audio-wildlife-underwater-363: distant red-deer stag bellow.
   Calls that already come from a real mob (sheep, pig, duck, wolf, cat, unicorn, bees,
   boss roars, night tension) are left alone. Wind, rain, water, music and footsteps are untouched.
   Strictly additive. No animation-frame loops, no network calls.
   Off: window.__noMobAudioGate, ?noMobAudioGate (bare, =1, =true; =0 keeps it on),
   localStorage.glen_noMobAudioGate === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__mobAudioGate) return;

  function queryOff() {
    try {
      var s = String((WIN.location && WIN.location.search) || '');
      if (s.charAt(0) === '?') s = s.slice(1);
      var parts = s.split('&');
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var eq = p.indexOf('=');
        var k = (eq < 0 ? p : p.slice(0, eq)).toLowerCase();
        if (k !== 'nomobaudiogate') continue;
        if (eq < 0) return true;
        var v = p.slice(eq + 1).toLowerCase();
        if (v === '0' || v === 'false') return false;
        return true;
      }
    } catch (_) {}
    return false;
  }
  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noMobAudioGate') === '1'); } catch (_) { return false; }
  }
  function isOff() { return !!WIN.__noMobAudioGate || queryOff() || lsOff(); }

  var U = WIN.__mobAudioGate = { on: 1, off: 0, err: null, blocked: 0, allowed: 0, last: null, nearby: [] };
  function ERR(w, e) { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 200); }
  function gv(name) { try { return (0, eval)(name); } catch (_) { return undefined; } }

  // call group -> mob kinds that can make it, and audible distance
  var MAP = {
    mammoth: { kinds: { woolly_mammoth: 1, mammoth: 1 }, dist: 56 },
    stag: { kinds: { red_deer: 1, deer: 1, stag: 1, red_deer_stag: 1 }, dist: 48 },
    elk: { kinds: { giant_irish_elk: 1, elk: 1, red_deer: 1, deer: 1 }, dist: 48 },
    bear: { kinds: { brown_bear: 1, bear: 1 }, dist: 40 },
    bat: { kinds: { cave_bat: 1, bat: 1 }, dist: 36 },
    spider: { kinds: { spider: 1, nspider: 1, cave_spider: 1, huntsman: 1, giant_cave_huntsman: 1 }, dist: 36 }
  };
  U.map = MAP;

  function kindOf(m) {
    if (!m) return '';
    var k = m.kind || (m.group && m.group.userData && m.group.userData.kind) || '';
    k = String(k || '').toLowerCase();
    if (!k && m.group && m.group.name) k = String(m.group.name).toLowerCase().replace(/^wildlife_/, '');
    return k;
  }
  function posOf(m) {
    if (!m) return null;
    if (m.g && m.g.position) return m.g.position;
    if (m.group && m.group.position) return m.group.position;
    if (typeof m.x === 'number') return m;
    return null;
  }
  function alive(m) {
    if (!m) return false;
    if (m.dead || m.removed || m.dying) return false;
    if (typeof m.hp === 'number' && m.hp <= 0) return false;
    var g = m.g || m.group;
    // Wildlife farther than the phone draw distance is hidden but still alive, so visibility is not a death test.
    if (g && 'parent' in g && g.parent === null && m.group) return false;
    return true;
  }
  function eachMob(fn) {
    try {
      var mobs = gv('mobs');
      if (mobs && mobs.length) for (var i = 0; i < mobs.length; i++) fn(mobs[i]);
    } catch (_) {}
    try {
      var sw = WIN.__scottishWildlife335;
      var act = sw && sw.active;
      if (act && act.length) for (var j = 0; j < act.length; j++) fn(act[j]);
    } catch (_) {}
  }
  function callAllowed(group) {
    var spec = MAP[group];
    if (!spec) return true;
    var P = gv('P');
    if (!P) return false;
    var ok = false;
    eachMob(function (m) {
      if (ok) return;
      var k = kindOf(m);
      if (!spec.kinds[k] || !alive(m)) return;
      var p = posOf(m);
      if (!p) return;
      var d = Math.hypot((p.x || 0) - P.x, (p.y || 0) - P.y, (p.z || 0) - P.z);
      if (d <= spec.dist) ok = true;
    });
    return ok;
  }
  U.callAllowed = callAllowed;

  function cleanStack(st) {
    return String(st || '').replace(/\([^)]*\)/g, ' ').replace(/\S+:\d+:\d+/g, ' ');
  }
  function soundGroup(stack) {
    var s = cleanStack(stack);
    if (/\bplayStagCall\b/.test(s)) return 'stag';
    if (/\bmammoth\b/.test(s)) return 'mammoth';
    if (/\belk\b/.test(s)) return 'elk';
    if (/\bbear\b/.test(s)) return 'bear';
    if (/\bbat\b/.test(s)) return 'bat';
    if (/\bspider\b/.test(s)) return 'spider';
    return '';
  }
  U.soundGroup = soundGroup;

  var gates = typeof WeakMap === 'function' ? new WeakMap() : null;
  var AP = WIN.AudioNode && WIN.AudioNode.prototype;
  function isSource(n) {
    try {
      return (WIN.OscillatorNode && n instanceof WIN.OscillatorNode) ||
        (WIN.AudioBufferSourceNode && n instanceof WIN.AudioBufferSourceNode);
    } catch (_) { return false; }
  }
  if (AP && AP.connect && !AP.connect.__mobGate) {
    var oc0 = AP.connect;
    var conn = function (dest) {
      try {
        if (!isOff() && dest && isSource(this) && gates) {
          var gte = gates.get(this);
          if (!gte) {
            gte = this.context.createGain();
            gte.gain.value = 1;
            gte.__mobGateNode = 1;
            gates.set(this, gte);
            oc0.call(this, gte);
          }
          if (dest !== gte) return oc0.call(gte, dest);
        }
      } catch (e) { ERR('conn', e); }
      return oc0.apply(this, arguments);
    };
    conn.__mobGate = 1;
    AP.connect = conn;
  }

  function maybeGate(src) {
    if (isOff()) return;
    var st = '';
    try { st = String(new Error().stack || ''); } catch (_) {}
    var group = soundGroup(st);
    if (!group) return;
    var gte = gates && gates.get(src);
    if (callAllowed(group)) {
      U.allowed++;
      if (gte) { try { gte.gain.value = 1; } catch (_) {} }
    } else {
      U.blocked++;
      U.last = group;
      if (gte) { try { gte.gain.value = 0; } catch (_) {} }
    }
  }
  function hookStart(proto) {
    if (!proto || !proto.start || proto.start.__mobGate) return;
    var s0 = proto.start;
    var st = function () {
      try { maybeGate(this); } catch (e) { ERR('start', e); }
      return s0.apply(this, arguments);
    };
    st.__mobGate = 1;
    proto.start = st;
  }
  hookStart(WIN.OscillatorNode && WIN.OscillatorNode.prototype);
  hookStart(WIN.AudioBufferSourceNode && WIN.AudioBufferSourceNode.prototype);

  function tick() {
    if (isOff()) { U.on = 0; U.off = 1; } else { U.on = 1; U.off = 0; }
  }
  U.tick = tick;
  try { WIN.setInterval(tick, 1000); } catch (_) {}
  tick();
})(typeof window !== 'undefined' ? window : this);
