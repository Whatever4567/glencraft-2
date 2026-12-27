
/* GLX audio bird-mob gate + realistic acoustics.
   1) Bird sounds (recorded biome birds, synthesised birdsong, dawn chorus, owls, gulls,
      crows, robins, pigeons, eagles, zone birds) only sound when a living bird mob of a
      matching kind is within 36 blocks of the player.
   2) Area / biome ambience switches wait for a ~3.5 s dwell and then crossfade over ~8 s.
   3) Cave echo, cave reverb and cave ambience only engage in a genuine enclosed
      underground stone cave. Trees, logs, leaves and open overhangs never count.
   4) Indoors (roof + walls, above ground) the outdoor dynamic ambience keeps playing,
      gently low-passed and slightly quieter, easing in and out over ~2 s.
   Strictly additive. Zero animation-frame loops, zero network calls.
   Off: window.__noBirdMobGate, ?noBirdMobGate (bare, =1, =true; =0 keeps it on),
   localStorage.glen_noBirdMobGate === '1'. */
(function (WIN) {
  'use strict';
  if (!WIN || WIN.__birdMobGate) return;

  function queryOff() {
    try {
      var s = String((WIN.location && WIN.location.search) || '');
      if (s.charAt(0) === '?') s = s.slice(1);
      var parts = s.split('&');
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var eq = p.indexOf('=');
        var k = (eq < 0 ? p : p.slice(0, eq)).toLowerCase();
        if (k !== 'nobirdmobgate') continue;
        if (eq < 0) return true;
        var v = p.slice(eq + 1).toLowerCase();
        if (v === '0' || v === 'false') return false;
        return true;
      }
    } catch (_) {}
    return false;
  }
  function lsOff() {
    try { return !!(WIN.localStorage && WIN.localStorage.getItem('glen_noBirdMobGate') === '1'); } catch (_) { return false; }
  }
  function isOff() { return !!WIN.__noBirdMobGate || queryOff() || lsOff(); }

  var U = WIN.__birdMobGate = {
    on: 1, off: 0, err: null, space: 'open', cave: 0, indoor: 0,
    birds: [], blockedBirds: 0, allowedBirds: 0, radius: 36,
    dwellSec: 3.5, fadeSec: 8, indoorTau: 0.7
  };
  function ERR(w, e) { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 240); }

  function gv(name) {
    try { return (0, eval)(name); } catch (_) { return undefined; }
  }

  // ---------- block classes ----------
  function blockAt(x, y, z) {
    try {
      var getB = gv('getB');
      if (typeof getB === 'function') return getB(x, y, z) | 0;
    } catch (_) {}
    return 0;
  }
  function isTree(b) {
    try {
      var LEAFY = gv('LEAFY'), LOGGY = gv('LOGGY'), T = gv('T');
      if (LEAFY && LEAFY[b]) return true;
      if (LOGGY && LOGGY[b]) return true;
      if (T && (b === T.LEAVES || b === T.LOG || b === T.BLOSSOM)) return true;
    } catch (_) {}
    return b === 8 || b === 9 || b === 134;
  }
  function isPass(b) {
    if (!b) return true;
    try {
      var T = gv('T'), PLANT = gv('PLANT');
      if (T && (b === T.WATER || b === T.LAVA || b === T.TORCH || b === T.AIR)) return true;
      if (PLANT && PLANT[b]) return true;
    } catch (_) {}
    return b === 5 || b === 52 || b === 67;
  }
  function isRock(b) {
    if (isPass(b) || isTree(b)) return false;
    try {
      var T = gv('T');
      if (T) {
        if (b === T.STONE || b === T.DIRT || b === T.GRASS || b === T.COBBLE || b === T.DEEPSLATE) return true;
        if (b === T.SANDSTONE || b === T.PEAT || b === T.SAND || b === T.MOSSYBRICK) return true;
      }
    } catch (_) {}
    return b === 1 || b === 2 || b === 3 || b === 7 || b === 12 || b === 133 || b === 77 || b === 29;
  }

  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  function columnTopNonTree(x, z) {
    var H = gv('H');
    var top = typeof H === 'number' ? H - 1 : 120;
    for (var y = top; y > 0; y--) {
      var b = blockAt(x, y, z);
      if (isPass(b) || isTree(b)) continue;
      return y;
    }
    return 0;
  }

  function classify() {
    var P = gv('P');
    var out = { space: 'open', cave: 0, indoor: 0, roof: 0, walls: 0, rockWalls: 0, below: 0 };
    if (!P || typeof P.x !== 'number') return out;
    try {
      var DIM = gv('DIM');
      if (DIM && DIM.cur && /agartha|cave|deep/i.test(String(DIM.cur.name || DIM.cur.id || DIM.cur))) {
        out.space = 'cave'; out.cave = 1; return out;
      }
    } catch (_) {}
    var px = Math.floor(P.x), pz = Math.floor(P.z);
    var head = Math.floor(P.y + 1.6);
    var roofY = 0, roofB = 0, sawTree = 0;
    for (var y = head + 1; y <= head + 28; y++) {
      var b = blockAt(px, y, pz);
      if (isPass(b)) continue;
      if (isTree(b)) { sawTree = 1; continue; }
      roofY = y; roofB = b; break;
    }
    out.roof = roofY ? roofY - head : 0;
    out.tree = sawTree;

    var walls = 0, rockWalls = 0;
    for (var d = 0; d < DIRS.length; d++) {
      var dx = DIRS[d][0], dz = DIRS[d][1];
      var hit = 0, rock = 0;
      var reach = 7;
      for (var s = 1; s <= 16; s++) {
        var wb = blockAt(Math.floor(P.x + dx * s), head, Math.floor(P.z + dz * s));
        if (isPass(wb) || isTree(wb)) continue;
        hit = 1;
        if (isRock(wb)) rock = 1;
        break;
      }
      if (hit) walls++;
      if (rock) rockWalls++;
    }
    out.walls = walls; out.rockWalls = rockWalls;

    // horizontal roof span: a single block or narrow overhang is not a room
    var span = 0;
    if (roofY) {
      for (var ox = -3; ox <= 3; ox++) for (var oz = -3; oz <= 3; oz++) {
        var rb = blockAt(px + ox, roofY, pz + oz);
        if (!isPass(rb) && !isTree(rb)) span++;
      }
    }
    out.span = span;

    var samples = [];
    var offs = [[12, 0], [-12, 0], [0, 12], [0, -12], [16, 16], [-16, 16], [16, -16], [-16, -16]];
    for (var i = 0; i < offs.length; i++) samples.push(columnTopNonTree(px + offs[i][0], pz + offs[i][1]));
    samples.sort(function (a, b) { return a - b; });
    var surf = samples[Math.floor(samples.length / 2)] || 0;
    var below = surf - (P.y + 0.2);
    out.below = below;
    out.surf = surf;

    var enclosed = roofY > 0 && walls >= 5 && span >= 16;
    var rockCeiling = roofY > 0 && isRock(roofB);
    var confirmed = false;
    try {
      var NC = WIN.__naturalCaves372;
      if (NC && typeof NC.isUndergroundCavern === 'function' && NC.isUndergroundCavern(P.x, P.z)) confirmed = true;
    } catch (_) {}

    if (enclosed && rockCeiling && rockWalls >= 4 && (below >= 4 || confirmed && below >= 2)) {
      out.space = 'cave'; out.cave = 1;
    } else if (enclosed && below < 4) {
      out.space = 'indoor'; out.indoor = 1;
    } else if (roofY && (walls < 5 || span < 16)) {
      out.space = 'overhang';
    } else if (sawTree) {
      out.space = 'tree';
    } else {
      out.space = 'open';
    }
    return out;
  }
  U.classify = classify;

  // ---------- bird mobs ----------
  var BIRD_KIND = {
    duck: 'song', mallard: 'song', robin: 'song', pigeon: 'song', dove: 'song', rock_dove: 'song',
    skylark: 'song', chicken: 'song', hen: 'song', bird: 'song', ptarmigan: 'song',
    seagull: 'gull', gull: 'gull',
    golden_eagle: 'eagle', eagle: 'eagle', hawk: 'eagle',
    crow: 'corvid', raven: 'corvid',
    owl: 'owl'
  };
  function kindOf(m) {
    if (!m) return '';
    var k = m.kind || (m.group && m.group.userData && m.group.userData.kind) || '';
    return String(k || '').toLowerCase();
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
    if (g && g.visible === false) return false;
    return true;
  }
  function nearbyBirds() {
    var P = gv('P');
    var found = [];
    if (!P) return found;
    var R = U.radius;
    function consider(m) {
      var k = kindOf(m);
      var grp = BIRD_KIND[k];
      if (!grp || !alive(m)) return;
      var p = posOf(m);
      if (!p) return;
      var dist = Math.hypot((p.x || 0) - P.x, (p.y || 0) - P.y, (p.z || 0) - P.z);
      if (dist <= R) found.push({ kind: k, group: grp, dist: dist });
    }
    try {
      var mobs = gv('mobs');
      if (mobs && mobs.length) for (var i = 0; i < mobs.length; i++) consider(mobs[i]);
    } catch (_) {}
    try {
      var sw = WIN.__scottishWildlife335;
      var act = sw && sw.active;
      if (act && act.length) for (var j = 0; j < act.length; j++) consider(act[j]);
    } catch (_) {}
    U.birds = found;
    return found;
  }
  U.nearbyBirds = nearbyBirds;

  function soundGroup(stack, bufName) {
    var s = String(stack || '').replace(/\([^)]*\)/g, ' ').replace(/\S+:\d+:\d+/g, ' ') + ' ' + String(bufName || '');
    if (/playDuskOwl|\bowl\b/i.test(s)) return 'owl';
    if (/playEagleCry|playEagle|\beagle\b|buzzard|golden_eagle/i.test(s)) return 'eagle';
    if (/\bcrow\b|raven/i.test(s)) return 'corvid';
    if (/seagull|\bgull\b|oystercatcher/i.test(s)) return 'gull';
    if (/playDawnBird|playBirds|\brobin\b|pigeon|\broam\b|\bbird\b|blackbird|wren|skylark|curlew|chaffinch|song_thrush/i.test(s)) return 'song';
    return '';
  }
  function birdAllowed(group) {
    if (!group) return true;
    var list = nearbyBirds();
    if (!list.length) return false;
    if (group === 'song') {
      for (var i = 0; i < list.length; i++) if (list[i].group === 'song') return true;
      return false;
    }
    for (var j = 0; j < list.length; j++) if (list[j].group === group) return true;
    return false;
  }
  U.birdAllowed = birdAllowed;
  U.soundGroup = soundGroup;

  function birdBufferName(buf) {
    try {
      var B = WIN.__bird1377;
      var cache = B && B._cache;
      if (!cache || !buf) return '';
      for (var k in cache) if (cache[k] === buf) return k;
    } catch (_) {}
    return '';
  }

  // ---------- audio graph tagging ----------
  var tags = typeof WeakMap === 'function' ? new WeakMap() : null;
  var gates = typeof WeakMap === 'function' ? new WeakMap() : null;
  var space = { space: 'open', cave: 0, indoor: 0 };
  var indoorSmooth = 0;
  var caveSmooth = 0;
  var lastSpaceT = 0;

  function stackLine() {
    try {
      var st = String(new Error().stack || '');
      return st;
    } catch (_) { return ''; }
  }
  function lineNums(st) {
    var out = [];
    var re = /:(\d+):\d+/g, m;
    while ((m = re.exec(st))) out.push(+m[1]);
    return out;
  }
  function tagFromStack(st) {
    var lines = lineNums(st);
    for (var i = 0; i < lines.length; i++) {
      var n = lines[i];
      if (n === 40876) return 'wet';
      if (n === 40877) return 'echo';
      if (n === 40885) return 'caveBus';
      if (n === 40886) return 'outBus';
      if (n === 117889) return 'glen';
      if (n === 117908) return 'peak';
      if (n === 117935) return 'caveGain';
      if (n === 117962) return 'beach';
      if (n === 117884) return 'atmoAmb';
      if (n === 241700) return 'lane';
      if (n === 241682) return 'biomeMaster';
      if (n === 201590) return 'regionBed';
      if (n === 201271) return 'regionAmb';
    }
    return '';
  }

  var ACProto = WIN.AudioContext && WIN.AudioContext.prototype;
  var BaseCtx = WIN.BaseAudioContext && WIN.BaseAudioContext.prototype;
  var gainProtoHost = BaseCtx || ACProto;
  if (gainProtoHost && gainProtoHost.createGain && !gainProtoHost.createGain.__birdGate) {
    var cg0 = gainProtoHost.createGain;
    var cg = function () {
      var node = cg0.apply(this, arguments);
      try {
        if (!isOff() && tags) {
          var tag = tagFromStack(stackLine());
          if (tag) { tags.set(node, tag); tags.set(node.gain, tag); remember(node, tag); }
        }
      } catch (e) { ERR('tag', e); }
      return node;
    };
    cg.__birdGate = 1; cg.__orig = cg0;
    gainProtoHost.createGain = cg;
  }

  // route sources through a per-source gate so a blocked bird can be silenced
  var AP = WIN.AudioNode && WIN.AudioNode.prototype;
  function isSource(n) {
    try {
      return (WIN.OscillatorNode && n instanceof WIN.OscillatorNode) ||
        (WIN.AudioBufferSourceNode && n instanceof WIN.AudioBufferSourceNode);
    } catch (_) { return false; }
  }
  if (AP && AP.connect && !AP.connect.__birdGate) {
    var oc0 = AP.connect;
    var conn = function (dest) {
      try {
        if (!isOff() && dest && tags && tags.get(this)) {
          for (var ri = 0; ri < kept.length; ri++) if (kept[ri].node === this) {
            var rec = kept[ri];
            rec.outs = rec.outs || [];
            if (rec.outs.indexOf(dest) < 0) rec.outs.push(dest);
          }
        }
        if (!isOff() && dest && isSource(this) && gates) {
          var gte = gates.get(this);
          if (!gte) {
            gte = this.context.createGain();
            gte.gain.value = 1;
            gte.__birdGateNode = 1;
            gates.set(this, gte);
            oc0.call(this, gte);
          }
          if (dest !== gte) return oc0.call(gte, dest);
        }
      } catch (e) { ERR('conn', e); }
      return oc0.apply(this, arguments);
    };
    conn.__birdGate = 1; conn.__orig = oc0;
    AP.connect = conn;
  }

  function maybeGateBird(src) {
    if (isOff()) return;
    var name = '';
    try { if (src.buffer) name = birdBufferName(src.buffer); } catch (_) {}
    var st = stackLine();
    var group = soundGroup(st, name);
    if (!group && name) group = soundGroup('', name);
    if (!group) {
      try {
        if (caveShot(st) && !space.cave) {
          var gg = gates && gates.get(src);
          if (gg) gg.gain.value = 0;
          U.blockedCave = (U.blockedCave || 0) + 1;
        }
      } catch (_) {}
      return;
    }
    var ok = birdAllowed(group);
    var gte = gates && gates.get(src);
    if (!ok) {
      U.blockedBirds++;
      if (gte) { try { gte.gain.value = 0; } catch (_) {} }
    } else {
      U.allowedBirds++;
      if (gte) { try { gte.gain.value = 1; } catch (_) {} }
    }
  }

  function hookStart(proto) {
    if (!proto || !proto.start || proto.start.__birdGate) return;
    var s0 = proto.start;
    var st = function () {
      try { maybeGateBird(this); } catch (e) { ERR('start', e); }
      return s0.apply(this, arguments);
    };
    st.__birdGate = 1; st.__orig = s0;
    proto.start = st;
  }
  hookStart(WIN.OscillatorNode && WIN.OscillatorNode.prototype);
  hookStart(WIN.AudioBufferSourceNode && WIN.AudioBufferSourceNode.prototype);

  // cave one-shots under trees / indoors
  function caveShot(st) {
    return /triggerDrip|playCaveDrip|playCavernBreath|playMineCreak|playCavernTail|caveFx/.test(st);
  }

  // ---------- dwell + slow crossfade on area beds ----------
  var dwell = typeof WeakMap === 'function' ? new WeakMap() : null;
  function nowSec() { return (WIN.performance && performance.now ? performance.now() : Date.now()) / 1000; }

  function areaTag(param) {
    if (!tags || !param) return '';
    var t = tags.get(param);
    if (t === 'lane' || t === 'regionBed' || t === 'glen' || t === 'peak' || t === 'beach') return t;
    return '';
  }
  function suppressTag(param) {
    if (!tags || !param) return '';
    var t = tags.get(param);
    if (t === 'biomeMaster' || t === 'regionBed' || t === 'regionAmb' || t === 'atmoAmb' || t === 'outBus') return t;
    return '';
  }

  var areaHold = { biome: null, biomePend: null, biomeSince: 0, region: null, regionPend: null, regionSince: 0 };
  function readKey(obj, fields) {
    if (!obj) return null;
    for (var i = 0; i < fields.length; i++) {
      var v = obj[fields[i]];
      if (typeof v === 'string' && v) return v;
    }
    return null;
  }
  function updateAreaDwell() {
    var t = nowSec();
    var b = null, r = null;
    try { b = readKey(WIN.__glxAudioBiomes367, ['biome', 'autoBiome']); } catch (_) {}
    try { r = readKey(WIN.__audioBossesRealms365, ['region']); } catch (_) {}
    function step(cur, pend, since, key) {
      if (key == null) return { cur: cur, pend: pend, since: since, hold: false };
      if (cur == null) return { cur: key, pend: key, since: t, hold: false };
      if (key === cur) return { cur: cur, pend: key, since: t, hold: false };
      if (key !== pend) return { cur: cur, pend: key, since: t, hold: true };
      if (t - since >= U.dwellSec) return { cur: key, pend: key, since: t, hold: false };
      return { cur: cur, pend: pend, since: since, hold: true };
    }
    var sb = step(areaHold.biome, areaHold.biomePend, areaHold.biomeSince, b);
    areaHold.biome = sb.cur; areaHold.biomePend = sb.pend; areaHold.biomeSince = sb.since; areaHold.biomeHold = sb.hold;
    var sr = step(areaHold.region, areaHold.regionPend, areaHold.regionSince, r);
    areaHold.region = sr.cur; areaHold.regionPend = sr.pend; areaHold.regionSince = sr.since; areaHold.regionHold = sr.hold;
    U.biomeHold = sb.hold ? 1 : 0;
    U.regionHold = sr.hold ? 1 : 0;
  }
  function heldTarget(param, target) {
    var tag = areaTag(param);
    if (!tag) return target;
    updateAreaDwell();
    var hold = (tag === 'lane' && areaHold.biomeHold) || (tag === 'regionBed' && areaHold.regionHold);
    if (hold) {
      try { return param.value; } catch (_) { return target; }
    }
    return target;
  }
  U.areaHold = areaHold;
  U.updateAreaDwell = updateAreaDwell;

  var lastAudible = typeof WeakMap === 'function' ? new WeakMap() : null;
  function inPlay() {
    try {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return false;
      if (!gv('started')) return false;
      if (gv('paused') || gv('menuOpen') || gv('dead')) return false;
      if (WIN.__uw === true || WIN.__uw === 1) return false;
    } catch (_) {}
    return true;
  }
  function fixSuppression(param, target) {
    var tag = suppressTag(param);
    if (!tag) return target;
    if (space.cave) return target;
    var enclosedFalse = space.space === 'tree' || space.space === 'overhang' || space.space === 'indoor';
    if (target > 0.001) {
      if (lastAudible) lastAudible.set(param, target);
      return target;
    }
    if (!enclosedFalse || !inPlay()) return target;
    if (tag === 'regionBed') {
      updateAreaDwell();
      // only the bed that was audible and is still the committed region should be kept
      var prevB = lastAudible && lastAudible.get(param);
      if (prevB > 0.001 && !areaHold.regionHold) return space.space === 'indoor' ? prevB * 0.72 : prevB;
      return target;
    }
    var prev = lastAudible && lastAudible.get(param);
    if (prev > 0.001) return space.space === 'indoor' ? prev * 0.72 : prev;
    return target;
  }

  var PP = WIN.AudioParam && WIN.AudioParam.prototype;
  if (PP) {
    if (PP.setTargetAtTime && !PP.setTargetAtTime.__birdGate) {
      var stt0 = PP.setTargetAtTime;
      var stt = function (target, start, tc) {
        try {
          if (!isOff()) {
            var tag = tags && tags.get(this);
            if (tag === 'caveGain' && !space.cave) target = 0.0001;
            if ((tag === 'wet' || tag === 'echo' || tag === 'caveBus') && !space.cave) target = 0;
            target = fixSuppression(this, target);
            if (areaTag(this)) {
              target = heldTarget(this, target);
              tc = Math.max(tc || 0.1, U.fadeSec / 3);
            }
            if (tag === 'caveGain' || tag === 'wet' || tag === 'echo') tc = Math.max(tc || 0.1, 1.6);
          }
        } catch (e) { ERR('stt', e); }
        return stt0.call(this, target, start, tc);
      };
      stt.__birdGate = 1;
      PP.setTargetAtTime = stt;
    }
    if (PP.linearRampToValueAtTime && !PP.linearRampToValueAtTime.__birdGate) {
      var lr0 = PP.linearRampToValueAtTime;
      var lr = function (target, end) {
        try {
          if (!isOff() && areaTag(this)) {
            target = heldTarget(this, target);
            end = (end || 0) + Math.max(0, U.fadeSec - 1);
          }
        } catch (e) { ERR('lr', e); }
        return lr0.call(this, target, end);
      };
      lr.__birdGate = 1;
      PP.linearRampToValueAtTime = lr;
    }
  }

  // ---------- uks flags seen by other modules ----------
  function hookUks() {
    var K = WIN.__uks;
    if (!K || K.__birdGateHook) return;
    try {
      var rawCave = K.cave, rawEnc = K.enc, rawOut = K.out;
      Object.defineProperty(K, 'cave', {
        configurable: true,
        get: function () { if (isOff()) return rawCave; return space.cave ? rawCave || 1 : 0; },
        set: function (v) { rawCave = v; }
      });
      Object.defineProperty(K, 'enc', {
        configurable: true,
        get: function () {
          if (isOff()) return rawEnc;
          if (space.cave) return rawEnc;
          if (space.indoor) return 0;
          if (space.space === 'tree' || space.space === 'overhang') return 0;
          return rawEnc;
        },
        set: function (v) { rawEnc = v; }
      });
      Object.defineProperty(K, 'out', {
        configurable: true,
        get: function () {
          if (isOff()) return rawOut;
          if (!space.cave && (space.indoor || space.space === 'tree' || space.space === 'overhang' || rawOut < 0.99)) {
            if (space.space !== 'cave') return Math.max(rawOut, space.indoor ? 0.78 : 1);
          }
          return rawOut;
        },
        set: function (v) { rawOut = v; }
      });
      K.__birdGateHook = 1;
    } catch (e) { ERR('uks', e); }
  }

  var kept = [];
  function remember(node, tag) {
    if (tag === 'outBus' || tag === 'biomeMaster' || tag === 'regionAmb' || tag === 'atmoAmb') kept.push({ node: node, tag: tag, filt: null });
  }
  function applyIndoorMuffle() {
    for (var i = 0; i < kept.length; i++) {
      var k = kept[i];
      try {
        if (!k.node || !k.node.context) continue;
        if (!k.filt) {
          var outs = k.outs || [];
          if (!outs.length) continue;
          var f = k.node.context.createBiquadFilter();
          f.type = 'lowpass';
          f.frequency.value = 18000;
          f.Q.value = 0.6;
          for (var j = 0; j < outs.length; j++) {
            try { k.node.disconnect(outs[j]); } catch (_) {}
            try { f.connect(outs[j]); } catch (_) {}
          }
          k.node.connect(f);
          k.filt = f;
        }
        var hz = space.cave ? 18000 : 18000 * Math.pow(1050 / 18000, indoorSmooth);
        k.filt.frequency.setTargetAtTime(hz, k.node.context.currentTime || 0, 0.7);
      } catch (e) { ERR('muffle', e); }
    }
  }

  function tick() {
    try {
      if (isOff()) { U.on = 0; U.off = 1; return; }
      U.on = 1; U.off = 0;
      hookUks();
      var c = classify();
      space = c;
      U.space = c.space;
      U.cave = c.cave;
      U.indoor = c.indoor;
      U.detail = c;
      nearbyBirds();
      applyIndoorMuffle();
      var t = nowSec();
      var dt = lastSpaceT ? Math.min(0.5, t - lastSpaceT) : 0.25;
      lastSpaceT = t;
      var inT = c.indoor ? 1 : 0;
      indoorSmooth += (inT - indoorSmooth) * Math.min(1, dt / 0.7);
      var cvT = c.cave ? 1 : 0;
      caveSmooth += (cvT - caveSmooth) * Math.min(1, dt / 1.4);
      U.indoorSmooth = +indoorSmooth.toFixed(3);
      U.caveSmooth = +caveSmooth.toFixed(3);
    } catch (e) { ERR('tick', e); }
  }
  U.tick = tick;
  U.classifyNow = function () { tick(); return space; };
  try { WIN.setInterval(tick, 250); } catch (_) {}
  tick();
})(typeof window !== 'undefined' ? window : this);
