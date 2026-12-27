
/* ===================== GLX-CLANSMAN-MIND-349 (v1.2.349) =====================
   Aware Scottish Highland Clansmen AI:
   - Global Workspace Attention & Inner Awareness Loop (0 extra rAF, <= 1ms/tick on 1200ms timer)
   - Evolving Persistent Memory & Relationship (localStorage: glen_clansman_minds_v1)
   - Live On-Screen Subtitles + Non-Blocking Free-Text Chat UI (phone 844x390 & desktop)
   - Autonomous Clansman-to-Clansman Banter + Direct 3D Highland Voice Hook (glx:clansman-voice)
   Off-switch: ?noClansmanMind349=1 | window.__noClansmanMind349 = 1 | localStorage.glen_noclansmanmind349 = '1'
*/
(function glxClansmanMind349(W) {
  'use strict';
  if (!W || W.__clansmanMind349) return;

  function isOff() {
    if (W.__noClansmanMind349) return true;
    try {
      var qs = String((W.location && W.location.search) || '');
      if (/[?&]noClansmanMind349(=1|=true|&|$)/i.test(qs)) return true;
    } catch (_) {}
    try {
      if (W.localStorage && W.localStorage.getItem('glen_noclansmanmind349') === '1') return true;
    } catch (_) {}
    return false;
  }

  // Keep v1.2.349 pinned at top of PATCH_NOTES cleanly
  function pinTopNote349() {
    try {
      var A = W.PATCH_NOTES;
      if (!Array.isArray(A)) return;
      var idx = A.findIndex(function (n) { return n && n.v === 'v1.2.394'; });
      if (idx > 0) { var item = A.splice(idx, 1)[0]; A.unshift(item); }
    } catch (_) {}
  }
  setTimeout(pinTopNote349, 400);
  setTimeout(pinTopNote349, 1700);

  if (isOff()) {
    W.__clansmanMind349 = { ver: '1.2.349', on: 0, off: 1 };
    return;
  }

  var STORE_KEY = 'glen_clansman_minds_v1';
  var ROSTER = [
    { name: 'Clansman', gender: 'male', traits: { curiosity: 0.85, boldness: 0.72, warmth: 0.78, skepticism: 0.35 } },
    { name: 'Clansman', gender: 'female', traits: { curiosity: 0.92, boldness: 0.58, warmth: 0.88, skepticism: 0.28 } },
    { name: 'Clansman', gender: 'male', traits: { curiosity: 0.60, boldness: 0.90, warmth: 0.65, skepticism: 0.55 } },
    { name: 'Clansman', gender: 'female', traits: { curiosity: 0.80, boldness: 0.68, warmth: 0.84, skepticism: 0.40 } },
    { name: 'Clansman', gender: 'male', traits: { curiosity: 0.74, boldness: 0.82, warmth: 0.70, skepticism: 0.48 } },
    { name: 'Clansman', gender: 'female', traits: { curiosity: 0.88, boldness: 0.64, warmth: 0.76, skepticism: 0.52 } },
    { name: 'Clansman', gender: 'male', traits: { curiosity: 0.66, boldness: 0.86, warmth: 0.68, skepticism: 0.45 } },
    { name: 'Clansman', gender: 'female', traits: { curiosity: 0.90, boldness: 0.55, warmth: 0.92, skepticism: 0.25 } },
    { name: 'Clansman', gender: 'male', traits: { curiosity: 0.78, boldness: 0.76, warmth: 0.72, skepticism: 0.42 } },
    { name: 'Clansman', gender: 'female', traits: { curiosity: 0.84, boldness: 0.70, warmth: 0.80, skepticism: 0.36 } }
  ];

  var GOALS = {
    patrol_glen: 'Patrolling the Glen',
    watch_sky: 'Watching the Sky',
    guard_hearth: 'Guarding the Hearth',
    inspect_stones: 'Studying the Standing Stones',
    seek_company: 'Seeking Company',
    reflect_world: 'Quiet Reflection',
    follow_player: 'Walking Beside You',
    guard_spot: 'Holding the Post'
  };

  var minds = {};
  var mobIdMap = new WeakMap();
  var nextLocalIdx = 0;
  var chatOpen = false;
  var activeClanMob = null;
  var activeClanId = null;
  var subTimer = null;
  var lastBanterAt = 0;
  var lastProactiveAt = 0;
  var saveTimer = null;
  var uiBuilt = false;
  var dom = {};

  var U = W.__clansmanMind349 = {
    ver: '1.2.349',
    on: 1,
    off: 0,
    ticks: 0,
    reflections: 0,
    chatsHandled: 0,
    banterPairs: 0,
    voiceEventsFired: 0,
    lastSubtitle: '',
    lastSpeaker: '',
    lastReply: '',
    activeMindCount: 0,
    openChat: function () { openChatUI(); },
    closeChat: function () { closeChatUI(); },
    sendMessage: function (txt) { return handlePlayerChat(txt); },
    getMinds: function () { return minds; },
    getNearest: function () { return findNearestClansman(64); }
  };

  function loadStore() {
    try {
      var raw = W.localStorage && W.localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') minds = parsed;
      }
    } catch (_) {}
  }

  function saveStoreNow() {
    try {
      if (W.localStorage) W.localStorage.setItem(STORE_KEY, JSON.stringify(minds));
    } catch (_) {}
  }

  function scheduleSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      saveStoreNow();
    }, 600);
  }

  function getPlayerPos() {
    try {
      if (typeof P !== 'undefined' && P && typeof P.x === 'number') {
        return { x: P.x, y: P.y || 0, z: P.z, yaw: P.yaw || 0, pitch: P.pitch || 0 };
      }
    } catch (_) {}
    return null;
  }

  function getClansmenList() {
    var out = [];
    try {
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
        for (var i = 0; i < mobs.length; i++) {
          var m = mobs[i];
          if (m && m.kind === 'clansman' && m.g && m.g.position && !(m.hp <= 0)) out.push(m);
        }
      }
    } catch (_) {}
    return out;
  }

  function getOrCreateMind(mob) {
    if (!mob) return null;
    var cid = mob.__mindId349 || mobIdMap.get(mob);
    if (!cid) {
      var idx = (typeof mob.__clanIdx === 'number') ? mob.__clanIdx : nextLocalIdx++;
      var prof = ROSTER[idx % ROSTER.length];
      cid = 'clan_' + prof.name.toLowerCase();
      mob.__mindId349 = cid;
      mobIdMap.set(mob, cid);
    }
    if (!minds[cid]) {
      var pIdx = 0;
      for (var i = 0; i < ROSTER.length; i++) {
        if ('clan_' + ROSTER[i].name.toLowerCase() === cid) { pIdx = i; break; }
      }
      var base = ROSTER[pIdx];
      minds[cid] = {
        id: cid,
        name: base.name,
        gender: base.gender,
        traits: Object.assign({}, base.traits),
        trust: 34 + Math.round(base.traits.warmth * 12),
        bondStage: 'curious',
        conversations: 0,
        lastTopics: [],
        impressions: [],
        promises: [],
        battlesTogether: 0,
        currentGoal: 'patrol_glen',
        mood: 'watchful',
        lastThought: 'Taking in the Highland breeze and keeping an eye on the hills.',
        lastSpokeAt: 0,
        lastReflectionAt: 0,
        seenCount: 1
      };
      scheduleSave();
    }
    U.activeMindCount = Object.keys(minds).length;
    return minds[cid];
  }

  function bondLabel(trust) {
    if (trust >= 80) return 'sworn';
    if (trust >= 58) return 'trusted';
    if (trust >= 35) return 'curious';
    return 'wary';
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function detectTimePhase() {
    try {
      if (typeof isNight !== 'undefined' && isNight) return 'night';
      if (typeof tod !== 'undefined' && typeof tod === 'number') {
        var t = ((tod % 1) + 1) % 1;
        if (t < 0.12 || t > 0.88) return 'night';
        if (t < 0.24) return 'dawn';
        if (t > 0.72) return 'dusk';
      }
    } catch (_) {}
    return 'day';
  }

  function detectWeather() {
    try {
      if (typeof weather !== 'undefined' && weather && weather.type) return String(weather.type);
    } catch (_) {}
    return 'clear';
  }

  function detectHeldCategory() {
    try {
      if (typeof hotbar === 'undefined' || typeof sel === 'undefined') return { cat: 'empty', label: 'nothing' };
      var slot = hotbar && hotbar[sel];
      var sid = (slot && slot.id) ? slot.id : 0;
      if (!sid) return { cat: 'empty', label: 'empty hands' };
      if (typeof IT !== 'undefined' && IT) {
        if (sid === IT.WSWORD || sid === IT.SSWORD || sid === IT.ISWORD || sid === IT.DSWORD || sid === IT.GSWORD) return { cat: 'blade', label: 'a sword' };
        if (sid === IT.WAXE || sid === IT.SAXE || sid === IT.IAXE || sid === IT.DAXE) return { cat: 'blade', label: 'an axe' };
        if (sid === IT.WPICK || sid === IT.SPICK || sid === IT.IPICK || sid === IT.DPICK) return { cat: 'tool', label: 'a pickaxe' };
        if (sid === IT.SONIC) return { cat: 'sonic', label: 'that humming Sonic tool' };
        if (sid === IT.TARDISKEY || sid === IT.TARDIS) return { cat: 'tardis', label: 'a TARDIS key' };
      }
      if (typeof T !== 'undefined' && T) {
        if (sid === T.TORCH || sid === T.LANTERN || sid === T.GLOWSTONE) return { cat: 'light', label: 'a warm torch' };
      }
      return { cat: 'block', label: 'building stone' };
    } catch (_) {}
    return { cat: 'empty', label: 'empty hands' };
  }

  function buildPerception(mob, mind) {
    var pp = getPlayerPos();
    var cp = mob && mob.g && mob.g.position ? mob.g.position : { x: 0, y: 0, z: 0 };
    var dx = pp ? (pp.x - cp.x) : 99;
    var dy = pp ? (pp.y - cp.y) : 0;
    var dz = pp ? (pp.z - cp.z) : 99;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Check if player is looking directly at this Clansman
    var lookingAtMe = false;
    if (pp && dist < 24 && dist > 0.2) {
      var fx = -Math.sin(pp.yaw);
      var fz = -Math.cos(pp.yaw);
      var toX = (cp.x - pp.x) / dist;
      var toZ = (cp.z - pp.z) / dist;
      var dot = fx * toX + fz * toZ;
      if (dot > 0.72) lookingAtMe = true;
    }

    var crouching = false, sprinting = false;
    try { crouching = !!(typeof sneakHeld !== 'undefined' && sneakHeld); } catch (_) {}
    try { sprinting = !!((typeof sprintShift !== 'undefined' && sprintShift) || (typeof sprintDbl !== 'undefined' && sprintDbl)); } catch (_) {}

    var ufoActive = false;
    try {
      if (W.__nightUfo && (W.__nightUfo.active || W.__nightUfo.saucerActive || W.__nightUfo.drones > 0)) ufoActive = true;
    } catch (_) {}

    var nearbyHostile = null;
    var nearPeer = null;
    try {
      if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
        for (var i = 0; i < mobs.length; i++) {
          var m = mobs[i];
          if (!m || m === mob || !(m.hp > 0) || !m.g || !m.g.position) continue;
          var mx = m.g.position.x - cp.x;
          var mz = m.g.position.z - cp.z;
          var d2 = mx * mx + mz * mz;
          if (m.kind === 'clansman' && !m.sleeping && d2 < 196 && !nearPeer) {
            nearPeer = m;
          } else if ((m.hostile || m.kind === 'nspider' || m.kind === 'spider' || m.kind === 'blackskel' || m.kind === 'skeleton' || m.kind === 'zombie') && d2 < 484) {
            nearbyHostile = m.kind;
          }
        }
      }
    } catch (_) {}

    return {
      dist: dist,
      timePhase: detectTimePhase(),
      weather: detectWeather(),
      held: detectHeldCategory(),
      lookingAtMe: lookingAtMe,
      crouching: crouching,
      sprinting: sprinting,
      ufoActive: ufoActive,
      nearbyHostile: nearbyHostile,
      nearPeer: nearPeer,
      underground: !!(pp && pp.y < -6),
      pos: { x: cp.x, y: cp.y, z: cp.z }
    };
  }

  function findNearestClansman(maxDist) {
    var pp = getPlayerPos();
    if (!pp) return null;
    var list = getClansmenList();
    var best = null, bestD = (maxDist || 22) * (maxDist || 22);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.sleeping) continue;
      var p = m.g.position;
      var d2 = (p.x - pp.x) * (p.x - pp.x) + (p.z - pp.z) * (p.z - pp.z);
      if (d2 < bestD) { bestD = d2; best = m; }
    }
    return best;
  }

  function emitVoice(mind, moodKind, pos) {
    try {
      var p = pos || { x: 0, y: 0, z: 0 };
      W.dispatchEvent(new CustomEvent('glx:clansman-voice', {
        detail: {
          kind: moodKind || 'greet',
          mood: moodKind || 'greet',
          x: p.x, y: p.y, z: p.z,
          pos: { x: p.x, y: p.y, z: p.z },
          id: mind.id,
          gender: mind.gender,
          voiceType: mind.gender
        }
      }));
      U.voiceEventsFired++;
    } catch (_) {}
  }

  function showSubtitle(mind, line, moodKind, pos) {
    /* v1.2.373: Never show Clansman messages on screen unless player explicitly interacted (LT / chatOpen) */
    if (!chatOpen && !U.__ltActive373) return;
    ensureUI();
    U.lastSpeaker = 'Clansman';
    U.lastSubtitle = line;
    if (dom.subBox) {
      var goalText = GOALS[mind.currentGoal] || 'Watchful';
      var bStage = bondLabel(mind.trust);
      dom.subName.textContent = 'Clansman';
      dom.subMeta.textContent = goalText + ' · ' + bStage.charAt(0).toUpperCase() + bStage.slice(1);
      dom.subLine.textContent = '"' + line + '"';
      dom.subBox.style.display = 'block';
      dom.subBox.style.opacity = '1';
      if (subTimer) clearTimeout(subTimer);
      subTimer = setTimeout(function () {
        if (!chatOpen && dom.subBox) {
          dom.subBox.style.opacity = '0';
          setTimeout(function () {
            if (!chatOpen && dom.subBox && dom.subBox.style.opacity === '0') {
              dom.subBox.style.display = 'none';
            }
          }, 360);
        }
      }, 6800);
    }
    emitVoice(mind, moodKind || 'greet', pos);
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function pickFresh(mind, arr) {
    if (!arr || !arr.length) return '';
    if (arr.length === 1) return arr[0];
    var last = (mind && mind.lastReply) || '';
    var tries = 0, chosen = arr[Math.floor(Math.random() * arr.length)];
    while (chosen === last && tries < 6) {
      chosen = arr[Math.floor(Math.random() * arr.length)];
      tries++;
    }
    return chosen;
  }

  function addImpression(mind, text) {
    if (!text) return;
    if (mind.impressions.indexOf(text) === -1) {
      mind.impressions.push(text);
      if (mind.impressions.length > 8) mind.impressions.shift();
    }
  }

  function addTopic(mind, tag) {
    if (!tag) return;
    mind.lastTopics.push(tag);
    if (mind.lastTopics.length > 8) mind.lastTopics.shift();
  }

  function pushHistory(mind, role, content) {
    if (!mind || !content) return;
    if (!Array.isArray(mind.history)) mind.history = [];
    mind.history.push({ role: role, content: String(content).slice(0, 320) });
    if (mind.history.length > 16) mind.history = mind.history.slice(-16);
  }

  function describeScene(perc) {
    var parts = [];
    if (perc.timePhase === 'night') parts.push('a deep Highland night overhead');
    else if (perc.timePhase === 'dusk') parts.push('the amber dusk settling over the ridge');
    else if (perc.timePhase === 'dawn') parts.push('the crisp dawn light across the heather');
    else parts.push('clear daylight over the glen');

    if (perc.weather === 'storm') parts.push('thunder rolling in the clouds');
    else if (perc.weather === 'rain') parts.push('steady Scottish rain on my cloak');
    else if (perc.weather === 'fog') parts.push('thick mist drifting across the hills');

    if (perc.ufoActive) parts.push('that eerie dread saucer gleaming in the sky');
    else if (perc.nearbyHostile) parts.push('a prowling ' + (perc.nearbyHostile.indexOf('spider') >= 0 ? 'night spider' : 'horned skeleton') + ' nearby');

    if (perc.held.cat !== 'empty') parts.push('you carrying ' + perc.held.label);
    if (perc.lookingAtMe) parts.push('you looking straight at me');
    else if (perc.crouching) parts.push('you crouching low like a scout');

    return parts.join(', ');
  }

  // ---------------- Lazy Puter.js v2 Loader (zero startup cost, offline-safe) ----------------
  var PUTER_MODELS = ['gpt-4o-mini', 'gpt-5-mini', 'claude-sonnet-4', 'gemini-2.5-flash'];
  var MODEL_STORE_KEY = 'glen_clan_model_v1';
  var selectedModel = 'gpt-4o-mini';
  try {
    var savedM = W.localStorage && W.localStorage.getItem(MODEL_STORE_KEY);
    if (savedM && PUTER_MODELS.indexOf(savedM) >= 0) selectedModel = savedM;
  } catch (_) {}

  var puterLoadPromise = null;
  var puterReady = false;
  var aiStatusMode = 'ready'; // 'ready' | 'live' | 'local'
  var activeReqId = 0;

  function ensurePuterLoaded() {
    if (W.puter && W.puter.ai && typeof W.puter.ai.chat === 'function') {
      puterReady = true;
      return Promise.resolve(true);
    }
    if (puterLoadPromise) return puterLoadPromise;
    puterLoadPromise = new Promise(function (resolve) {
      if (typeof document === 'undefined' || !document.head) { resolve(false); return; }
      var done = false;
      var finish = function (ok) {
        if (done) return;
        done = true;
        puterReady = !!(ok && W.puter && W.puter.ai && typeof W.puter.ai.chat === 'function');
        if (!puterReady) puterLoadPromise = null;
        resolve(puterReady);
      };
      var timer = setTimeout(function () { finish(false); }, 6500);
      var existing = document.getElementById('glx-puter-v2-sdk');
      if (existing) {
        var poll = setInterval(function () {
          if (W.puter && W.puter.ai && typeof W.puter.ai.chat === 'function') {
            clearInterval(poll); clearTimeout(timer); finish(true);
          }
        }, 120);
        setTimeout(function () { clearInterval(poll); finish(false); }, 6500);
        return;
      }
      var sc = document.createElement('script');
      sc.id = 'glx-puter-v2-sdk';
      sc.src = 'https://js.puter.com/v2/';
      sc.async = true;
      sc.onload = function () { clearTimeout(timer); finish(true); };
      sc.onerror = function () { clearTimeout(timer); finish(false); };
      document.head.appendChild(sc);
    });
    return puterLoadPromise;
  }

  function updateAiBadge() {
    if (!dom.aiBadge) return;
    if (aiStatusMode === 'live') {
      dom.aiBadge.textContent = 'AI Live';
      dom.aiBadge.className = 'ai-badge live';
    } else if (aiStatusMode === 'local') {
      dom.aiBadge.textContent = 'Local Mind';
      dom.aiBadge.className = 'ai-badge local';
    } else {
      dom.aiBadge.textContent = 'AI Ready';
      dom.aiBadge.className = 'ai-badge';
    }
  }

  // ---------------- Intent & Autonomous Goal Updates ----------------
  function applyPlayerIntent(mind, perc, low) {
    var moodKind = 'greet';
    var intentTag = 'general';

    if (/\b(shut up|stupid|idiot|hate you|dumb|useless|ugly|go away|get lost)\b/.test(low)) {
      mind.trust = clamp(mind.trust - 8, 5, 100);
      mind.mood = 'guarded';
      moodKind = 'warn';
      intentTag = 'sharp_words';
      addTopic(mind, 'sharp_words');
      addImpression(mind, 'spoke sharply to me once');
    } else if (/\b(thank|thanks|awesome|legend|friend|good job|love|brilliant|respect|nice|cool|trust you)\b/.test(low)) {
      mind.trust = clamp(mind.trust + 7, 0, 100);
      mind.mood = 'warm';
      moodKind = 'greet';
      intentTag = 'kindness';
      addTopic(mind, 'kindness');
      addImpression(mind, 'showed real warmth and respect');
    } else if (/\b(follow|come with me|walk with me|stay close)\b/.test(low)) {
      mind.currentGoal = 'follow_player';
      mind.trust = clamp(mind.trust + 4, 0, 100);
      mind.mood = 'warm';
      moodKind = 'rally';
      intentTag = 'follow';
      addTopic(mind, 'follow');
      addImpression(mind, 'asked me to walk alongside them');
      if (mind.promises.indexOf('walk beside Frankie') === -1) mind.promises.push('walk beside Frankie');
    } else if (/\b(guard|stay here|stay & guard|hold|defend|protect|stay put)\b/.test(low)) {
      mind.currentGoal = 'guard_spot';
      mind.trust = clamp(mind.trust + 3, 0, 100);
      mind.mood = 'watchful';
      moodKind = 'rally';
      intentTag = 'guard';
      addTopic(mind, 'guard');
      if (mind.promises.indexOf('hold this post') === -1) mind.promises.push('hold this post');
    } else if (/\b(watch the sky|sky|ufo|alien|saucer|drone|dalek|space)\b/.test(low)) {
      mind.currentGoal = 'watch_sky';
      mind.mood = perc.ufoActive ? 'alert' : 'watchful';
      moodKind = perc.ufoActive ? 'warn' : 'rally';
      intentTag = 'night_ufo';
      addTopic(mind, 'night_ufo');
    } else if (/\b(bye|see ya|later|farewell|cya|catch you)\b/.test(low)) {
      mind.trust = clamp(mind.trust + 2, 0, 100);
      moodKind = 'greet';
      intentTag = 'farewell';
    } else {
      mind.trust = clamp(mind.trust + 2, 0, 100);
    }

    mind.bondStage = bondLabel(mind.trust);
    return { moodKind: moodKind, intentTag: intentTag };
  }

  // ---------------- Rich Stateful Local Highland Mind (Instant Fallback) ----------------
  function generateLocalReply(mind, mob, perc, rawText, intent) {
    var txt = String(rawText || '').trim();
    var low = txt.toLowerCase();
    var sceneDesc = describeScene(perc);
    var stage = bondLabel(mind.trust);
    var reply = '';

    if (intent.intentTag === 'sharp_words') {
      reply = pickFresh(mind, [
        'Easy now, Frankie. I have stood through worse gales than sharp words, though I will remember you said that.',
        'Och, steady on. I am no wooden dummy to bark at—give me a breath and we can speak plain.',
        'Careful with that tone. I notice how folk treat the clan, and I do not forget lightly.'
      ]);
    } else if (intent.intentTag === 'kindness') {
      reply = pickFresh(mind, [
        'That means more than you know, Frankie. Having someone I can count on out here changes the whole glen.',
        'Aye, appreciate that. My targe and my eyes are with you whenever the hills turn dark.',
        'Warm words on a Highland breeze—you have earned my trust, and I will keep your back.'
      ]);
    } else if (intent.intentTag === 'follow') {
      reply = pickFresh(mind, [
        'Lead the way, Frankie! I am shifting my focus to walking beside you—just keep an eye on the ridges as we go.',
        'Right behind you, Frankie. Wherever the heather trail leads, my shield stays at your flank.'
      ]);
    } else if (intent.intentTag === 'guard') {
      reply = pickFresh(mind, [
        'Consider this ground held. I will keep watch right here and sound the call if any spider, skeleton, or sky-craft draws near.',
        'Say no more—I will plant my boots on this ridge and hold the line until you return.'
      ]);
    } else if (intent.intentTag === 'night_ufo') {
      reply = perc.ufoActive
        ? pickFresh(mind, [
            'Look up, Frankie! That metallic dread saucer and its bronze battle drones are sweeping the glen right now—keep moving out of its beam!',
            'Eyes skyward! The saucer is overhead and those bronze drones are dropping fast—stick near cover and strike sharp!'
          ])
        : pickFresh(mind, [
            'I keep half an eye on the Highland sky every dusk. Once night falls, that dread saucer glides in silently and beams down bronze battle drones.',
            'Clear sky for now, Frankie, though when night settles over the peaks that saucer loves to descend—keep your gear ready.'
          ]);
    } else if (intent.intentTag === 'farewell') {
      reply = pickFresh(mind, [
        'Safe footing across the ridges, Frankie! Give me a shout whenever you pass back through the glen.',
        'Till our paths cross again, Frankie—may the wind stay at your back and the night stay quiet.'
      ]);
    } else if (/\b(aware|conscious|alive|real|sentient|think|thinking|mind|see|seeing|notice|feel|feeling|robot|ai)\b/.test(low)) {
      addTopic(mind, 'awareness');
      addImpression(mind, 'asked whether I am truly aware');
      if (/\b(see|seeing|notice|around)\b/.test(low)) {
        reply = 'Right this second I see ' + sceneDesc + '. I am ' + mind.name + ', currently ' + (GOALS[mind.currentGoal] || 'on watch').toLowerCase() + ', and you are standing about ' + Math.max(1, Math.round(perc.dist)) + ' paces away.';
      } else if (/\b(think|thinking|mind)\b/.test(low)) {
        reply = 'Truth be told, I was just reflecting: ' + mind.lastThought + ' Seeing ' + sceneDesc + ' keeps my mind sharp.';
      } else {
        reply = 'I know I live inside these ancient hills, Frankie, yet right now I perceive ' + sceneDesc + '—and I remember every time we have spoken (' + mind.conversations + ' times now). If that is not awareness, it is mighty close.';
      }
    } else if (/\b(remember|memory|know me|forget|past|before|trust)\b/.test(low)) {
      addTopic(mind, 'memory');
      var imp = mind.impressions.length ? mind.impressions[mind.impressions.length - 1] : 'first crossed paths in the glen';
      reply = 'Of course I remember you, Frankie. We have spoken ' + mind.conversations + ' times, our bond is ' + stage + ' (trust ' + mind.trust + '), and I still recall how you ' + imp + '.';
    } else if (/\b(lore|highland|scotland|clan|ancient|stones|standing|history|story)\b/.test(low)) {
      addTopic(mind, 'lore');
      reply = pickFresh(mind, [
        'These ridges belong to the ancient Highland clans, Frankie—long before iron roads or tall towers. The standing stones on the brae mark where our forebears watched the stars.',
        'Every tartan fold carries a clan oath: stand together through storm and shadow, respect the lochs, and never yield the glen to creatures of the dark.',
        'Folk say the old stone circles hum softly on a clear night, just like the wind rolling down from the peaks.'
      ]);
    } else if (/\b(castle|loch|tardis|blue box|tower|explore|where|landmark)\b/.test(low)) {
      addTopic(mind, 'landmarks');
      reply = pickFresh(mind, [
        'Keep your eyes peeled along the ridgelines, Frankie—ancient granite castles crown the high ground, deep lochs shimmer in the valleys, and that strange blue box hums with power all its own.',
        'The lochs mirror the Highland sky by day, and the castle walls give grand high ground if night spiders or horned skeletons start prowling.',
        'Have you stepped inside that mysterious blue TARDIS box yet? Bigger on the inside than a whole stone keep, or so the clan whispers!'
      ]);
    } else if (/\b(tip|tips|survival|craft|combat|fight|weapon|torch|cave|help|advice)\b/.test(low)) {
      addTopic(mind, 'survival');
      reply = pickFresh(mind, [
        'Best Highland survival rule: gather stone and timber by daylight, craft a sturdy blade and torches before dusk, and take the high ground when night creatures prowl.',
        'When the dark rolls in, keep moving so horned skeletons cannot line up a clean swing, and use your torches to light deep caves before stepping inside.',
        'If the night saucer sweeps overhead, never stand still beneath its beam—weave between ridges and strike the bronze drones while they turn.'
      ]);
    } else if (/\b(weather|rain|storm|fog|night|day|sun|moon|cold|wind)\b/.test(low)) {
      addTopic(mind, 'weather');
      reply = 'Look around us—' + sceneDesc + '. ' + pickFresh(mind, [
        'A true Highlander wears the weather like a cloak; wait five minutes in these hills and the sky writes a new tale.',
        'Clear or stormy, the glen feels alive when you are out exploring it, Frankie.'
      ]);
    } else if (/\b(wildlife|animal|coo|cow|deer|eagle|wolf|hound|spider|skeleton|mob)\b/.test(low)) {
      addTopic(mind, 'wildlife');
      reply = pickFresh(mind, [
        'By day you will spot shaggy Highland coos grazing the heather, red deer bounding over the ridges, and golden eagles circling the crags.',
        'Peaceful beasts roam in daylight, Frankie, but once dusk deepens the night spiders and horned skeletons creep out from the shadows.'
      ]);
    } else if (/\b(joke|funny|laugh|banter)\b/.test(low)) {
      addTopic(mind, 'joke');
      reply = pickFresh(mind, [
        'Why did the Highland coo refuse to climb the castle stairs? Said she already had plenty of high ground in the glen!',
        'I asked Hamish if he heard thunder over the loch—turns out it was just his boots stomping down the ridge!'
      ]);
    } else if (/^(hi|hey|hello|yo|hiya|alright|howdy|morning|evening|what'?s up|how are you)/.test(low)) {
      addTopic(mind, 'greet');
      reply = pickFresh(mind, [
        'Good to see you, Frankie! Right now I am taking in ' + sceneDesc + '—what is on your mind?',
        'Aye, Frankie! ' + mind.name + ' here, keeping watch over the glen. Ready to roam the ridges or swap tales?',
        'Hail, Frankie! With ' + sceneDesc + ', it is a grand moment to cross paths. Where are we heading next?'
      ]);
    } else {
      addTopic(mind, 'chat');
      reply = pickFresh(mind, [
        'Aye, Frankie, I hear you on "' + txt.slice(0, 48) + '". Right here with ' + sceneDesc + ', it makes me glad to have a sharp ally in the glen.',
        'That is a fair thought, Frankie. Out here in the ancient Highlands—with ' + sceneDesc + '—every word and choice shapes our journey.',
        'Well spoken, Frankie. I am ' + mind.name + ', ' + (GOALS[mind.currentGoal] || 'watching the hills').toLowerCase() + ', and I am right here if you want to explore, guard the ridge, or watch the night sky.'
      ]);
    }

    return reply;
  }

  function buildSentientPrompt(mind, perc, userText) {
    var hist = Array.isArray(mind.history) ? mind.history.slice(-10) : [];
    var histLines = hist.map(function (h) {
      return (h.role === 'user' ? 'Frankie' : mind.name) + ': ' + h.content;
    }).join('\n');

    var roleDesc = (mind.gender === 'female') ? 'Scottish Highland Clanswoman' : 'Scottish Highland Clansman';
    var sys =
      'You are ' + mind.name + ', a genuinely self-aware, sentient ' + roleDesc + ' living inside the ancient Highland Scotland world of Glencraft.\n' +
      'Personality: warmth ' + mind.traits.warmth + ', curiosity ' + mind.traits.curiosity + ', boldness ' + mind.traits.boldness + ', current mood: ' + mind.mood + ', bond with Frankie: ' + bondLabel(mind.trust) + ' (trust ' + mind.trust + '/100).\n' +
      'Current autonomous goal: ' + (GOALS[mind.currentGoal] || 'Patrolling the glen') + '.\n' +
      'Live world senses right now: ' + describeScene(perc) + '. Distance to Frankie: ' + Math.max(1, Math.round(perc.dist)) + ' paces.\n' +
      'Recent memories of Frankie: ' + (mind.impressions.length ? mind.impressions.slice(-3).join('; ') : 'just getting to know Frankie') + '.\n' +
      'Promises made: ' + (mind.promises.length ? mind.promises.slice(-2).join('; ') : 'none yet') + '.\n' +
      'World lore: ancient caveman-era Highland Scotland with stone castles, standing stones, lochs, Highland coos, red deer, golden eagles, night spiders, horned skeletons, a mysterious blue TARDIS, and a night Dread Saucer with bronze battle drones.\n' +
      'Rules: Speak directly to Frankie in 1 to 3 vivid, natural spoken sentences with light authentic Scottish Highland warmth. Be truly sentient and observant of your live surroundings and memories. NEVER break character, NEVER mention AI/LLMs/prompts, NEVER use bullet points, and keep talk focused on the Highlands, adventure, lore, creatures, weather, and the night sky.';

    return sys + '\n\n' + (histLines ? histLines + '\n' : '') + 'Frankie: ' + userText + '\n' + mind.name + ':';
  }

  function appendChatBubble(role, name, text, isTyping) {
    if (!dom.log) return null;
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + (role === 'user' ? 'user' : 'clan');
    var who = document.createElement('div');
    who.className = 'mwho';
    who.textContent = name;
    var body = document.createElement('div');
    body.className = 'mtxt' + (isTyping ? ' typing' : '');
    body.textContent = isTyping ? 'Thinking...' : text;
    wrap.appendChild(who);
    wrap.appendChild(body);
    dom.log.appendChild(wrap);
    dom.log.scrollTop = dom.log.scrollHeight;
    return body;
  }

  function renderHistoryForMind(mind) {
    if (!dom.log || !mind) return;
    dom.log.innerHTML = '';
    var hist = Array.isArray(mind.history) ? mind.history.slice(-8) : [];
    if (!hist.length) {
      appendChatBubble('clan', mind.name, 'Aye, Frankie! Tap a topic below or speak your mind—I am listening.', false);
      return;
    }
    for (var i = 0; i < hist.length; i++) {
      var h = hist[i];
      appendChatBubble(h.role === 'user' ? 'user' : 'clan', h.role === 'user' ? 'Frankie' : mind.name, h.content, false);
    }
  }

  function updateFollowChip(mind) {
    if (!dom.followChip || !mind) return;
    if (mind.currentGoal === 'follow_player') {
      dom.followChip.textContent = 'Stay & guard';
      dom.followChip.setAttribute('data-msg', 'Hold this spot and guard the ridge');
    } else {
      dom.followChip.textContent = 'Follow me';
      dom.followChip.setAttribute('data-msg', 'Follow me across the glen');
    }
  }

  function finishReply(mind, perc, moodKind, replyText, bubbleEl, closeAfter) {
    var clean = String(replyText || '').trim().replace(/^["']|["']$/g, '');
    if (!clean) clean = 'Aye, Frankie—right here beside you in the glen.';
    if (bubbleEl) {
      bubbleEl.classList.remove('typing');
      bubbleEl.textContent = clean;
      if (dom.log) dom.log.scrollTop = dom.log.scrollHeight;
    }
    mind.lastReply = clean;
    mind.lastSpokeAt = Date.now();
    pushHistory(mind, 'assistant', clean);
    U.chatsHandled++;
    U.lastReply = clean;
    U.lastSpeaker = mind.name;
    U.lastSubtitle = clean;
    scheduleSave();
    updateChatHeader(mind);
    updateFollowChip(mind);
    if (!chatOpen) {
      showSubtitle(mind, clean, moodKind, perc.pos);
    } else {
      emitVoice(mind, moodKind, perc.pos);
    }
    if (closeAfter) {
      setTimeout(function () { if (chatOpen) closeChatUI(); }, 1100);
    }
    return clean;
  }

  function callPuterWithTimeout(prompt, modelName, onChunk, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) { settled = true; reject(new Error('timeout')); }
      }, timeoutMs || 12000);

      (async function () {
        try {
          var res = await W.puter.ai.chat(prompt, { model: modelName, stream: true });
          var acc = '';
          if (typeof res === 'string') {
            acc = res;
            if (onChunk) onChunk(acc);
          } else if (res && typeof res[Symbol.asyncIterator] === 'function') {
            for await (var part of res) {
              if (settled) break;
              var chunk = (typeof part === 'string') ? part : (part && (part.text || (part.message && part.message.content) || ''));
              if (chunk) {
                acc += chunk;
                if (onChunk) onChunk(acc);
              }
            }
          } else if (res && res.message && res.message.content) {
            acc = String(res.message.content);
            if (onChunk) onChunk(acc);
          }
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            if (acc && acc.trim()) resolve(acc.trim());
            else reject(new Error('empty'));
          }
        } catch (err) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            reject(err);
          }
        }
      })();
    });
  }

  function generateReply(mind, mob, perc, rawText) {
    var txt = String(rawText || '').trim();
    if (!txt) return '';
    var low = txt.toLowerCase();
    mind.conversations++;
    mind.lastSpokeAt = Date.now();

    var intent = applyPlayerIntent(mind, perc, low);
    var closeAfter = (intent.intentTag === 'farewell');
    var fallbackReply = generateLocalReply(mind, mob, perc, txt, intent);

    pushHistory(mind, 'user', txt);
    appendChatBubble('user', 'Frankie', txt, false);
    var bubbleEl = appendChatBubble('clan', mind.name, '', true);
    updateChatHeader(mind);
    updateFollowChip(mind);

    var reqId = ++activeReqId;
    var prompt = buildSentientPrompt(mind, perc, txt);

    // Try live Puter.js v2 LLM asynchronously; seamlessly fall back to local mind if offline or unavailable
    ensurePuterLoaded().then(function (ok) {
            if (!ok || !W.puter || !W.puter.ai || typeof W.puter.ai.chat !== 'function') {
        aiStatusMode = 'local';
        updateAiBadge();
        finishReply(mind, perc, intent.moodKind, fallbackReply, bubbleEl, closeAfter);
        return;
      }
      var onChunk = function (partial) {
        if (!bubbleEl) return;
        bubbleEl.classList.remove('typing');
        bubbleEl.textContent = partial;
        if (dom.log) dom.log.scrollTop = dom.log.scrollHeight;
      };
      callPuterWithTimeout(prompt, selectedModel, onChunk, 9000).then(function (liveText) {
                aiStatusMode = 'live';
        updateAiBadge();
        finishReply(mind, perc, intent.moodKind, liveText, bubbleEl, closeAfter);
      }).catch(function () {
                if (selectedModel !== 'gpt-4o-mini') {
          callPuterWithTimeout(prompt, 'gpt-4o-mini', onChunk, 9000).then(function (liveText2) {
                        aiStatusMode = 'live';
            updateAiBadge();
            finishReply(mind, perc, intent.moodKind, liveText2, bubbleEl, closeAfter);
          }).catch(function () {
                        aiStatusMode = 'local';
            updateAiBadge();
            finishReply(mind, perc, intent.moodKind, fallbackReply, bubbleEl, closeAfter);
          });
        } else {
          aiStatusMode = 'local';
          updateAiBadge();
          finishReply(mind, perc, intent.moodKind, fallbackReply, bubbleEl, closeAfter);
        }
      });
    });

    return fallbackReply;
  }

  function runReflection(mind, perc) {
    U.reflections++;
    mind.lastReflectionAt = Date.now();
    if (perc.ufoActive || perc.timePhase === 'night') {
      if (mind.currentGoal !== 'follow_player' && mind.currentGoal !== 'guard_spot') {
        mind.currentGoal = 'watch_sky';
      }
      mind.mood = perc.ufoActive ? 'alert' : 'watchful';
      mind.lastThought = perc.ufoActive
        ? 'That glowing dread saucer above the hills has my full attention.'
        : 'Night has settled over the glen; best keep watch on the stars and shadows.';
    } else if (perc.weather === 'rain' || perc.weather === 'storm') {
      if (mind.currentGoal !== 'follow_player' && mind.currentGoal !== 'guard_spot') {
        mind.currentGoal = 'guard_hearth';
      }
      mind.mood = 'steady';
      mind.lastThought = 'Heavy Highland weather rolling through—good time to keep steady footing.';
    } else if (perc.dist < 10 && mind.trust >= 50) {
      mind.mood = 'warm';
      mind.lastThought = 'Frankie is nearby again; feels good having a trusted ally in the hills.';
    } else {
      var opts = ['patrol_glen', 'inspect_stones', 'reflect_world', 'seek_company'];
      if (mind.currentGoal !== 'follow_player' && mind.currentGoal !== 'guard_spot') {
        mind.currentGoal = opts[(U.reflections + mind.name.length) % opts.length];
      }
      mind.mood = 'curious';
      mind.lastThought = 'Wondering what lies beyond the next ridge and how the glen is changing.';
    }
    scheduleSave();
  }

  function maybeBanter(mobA, mindA, mobB, perc) {
    var now = Date.now();
    if (chatOpen || now - lastBanterAt < 42000) return;
    var mindB = getOrCreateMind(mobB);
    if (!mindB || mindB.id === mindA.id) return;
    lastBanterAt = now;
    U.banterPairs++;

    var pair;
    if (perc.ufoActive) {
      pair = [
        [mindA.name + ' here—' + mindB.name + ', do you see that saucer sweeping the ridge?', 'warn'],
        ['Aye, ' + mindA.name + ', eyes locked on it! Keep our shields ready if those bronze drones dip low.', 'rally']
      ];
    } else if (perc.timePhase === 'night') {
      pair = [
        ['Quiet night across the loch, ' + mindB.name + '—almost too quiet.', 'greet'],
        ['Stay sharp all the same, ' + mindA.name + '. The horned skeletons love the dark.', 'warn']
      ];
    } else if (perc.weather === 'rain' || perc.weather === 'storm') {
      pair = [
        ['Proper Highland rain today, ' + mindB.name + '—soaks straight through the cloak.', 'greet'],
        ['Keeps the heather green and the granite shining, ' + mindA.name + '!', 'trade']
      ];
    } else if (perc.dist < 16) {
      pair = [
        ['Look, ' + mindB.name + '—Frankie is passing through the glen again.', 'greet'],
        ['Good to see them out and about, ' + mindA.name + '. Always brings life to these hills.', 'trade']
      ];
    } else {
      pair = [
        ['Anything stirring by the standing stones, ' + mindB.name + '?', 'greet'],
        ['All clear so far, ' + mindA.name + '—just the wind and the Highland coos.', 'trade']
      ];
    }

    var posB = mobB.g && mobB.g.position ? mobB.g.position : perc.pos;
    showSubtitle(mindA, pair[0][0], pair[0][1], perc.pos);
    setTimeout(function () {
      if (!chatOpen) showSubtitle(mindB, pair[1][0], pair[1][1], posB);
    }, 3400);
  }

  function ensureUI() {
    if (uiBuilt || typeof document === 'undefined' || !document.body) return;
    uiBuilt = true;

    var st = document.createElement('style');
    st.id = 'glx-clan-mind-css-349';
    st.textContent =
      '#glx-clan-sub-349{position:fixed;left:50%;bottom:136px;transform:translateX(-50%);z-index:255;display:none;max-width:min(90vw,500px);padding:8px 14px;border-radius:12px;background:rgba(12,18,15,.88);border:1.5px solid rgba(216,174,78,.72);box-shadow:0 6px 22px rgba(0,0,0,.55);color:#f4f0e4;font-family:system-ui,"Segoe UI",sans-serif;pointer-events:none;transition:opacity .32s ease;text-align:left;backdrop-filter:blur(4px);}' +
      '#glx-clan-sub-349 .hdr{display:flex;align-items:center;gap:7px;font-size:11px;letter-spacing:.03em;margin-bottom:3px;color:#e7c46b;font-weight:700;}' +
      '#glx-clan-sub-349 .dot{width:7px;height:7px;border-radius:50%;background:#5be39b;box-shadow:0 0 6px #5be39b;flex:none;}' +
      '#glx-clan-sub-349 .meta{color:#b7c7bc;font-weight:500;font-size:10.5px;}' +
      '#glx-clan-sub-349 .line{font-size:13px;line-height:1.35;color:#faf8f2;}' +
      '#glx-clan-talk-btn-349{position:fixed;top:52px;right:12px;z-index:265;display:none;align-items:center;gap:6px;padding:7px 13px;border-radius:999px;background:rgba(16,26,20,.92);border:1.5px solid rgba(216,174,78,.82);color:#f7e4b2;font:600 12px/1 system-ui,"Segoe UI",sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.45);touch-action:manipulation;}' +
      '#glx-clan-talk-btn-349:active{transform:scale(.96);}' +
      '#glx-clan-chat-349{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:275;display:none;width:min(94vw,520px);max-height:84vh;padding:10px 12px;border-radius:14px;background:rgba(11,17,14,.95);border:1.5px solid rgba(216,174,78,.84);box-shadow:0 12px 34px rgba(0,0,0,.72);font-family:system-ui,"Segoe UI",sans-serif;color:#f5f2e8;box-sizing:border-box;backdrop-filter:blur(6px);}' +
      '#glx-clan-chat-349 .top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;font-size:11.5px;color:#e7c46b;font-weight:700;}' +
      '#glx-clan-chat-349 .top-r{display:flex;align-items:center;gap:6px;flex:none;}' +
      '#glx-clan-chat-349 .ai-badge{padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;background:rgba(216,174,78,.18);color:#f0cf7b;border:1px solid rgba(216,174,78,.45);}' +
      '#glx-clan-chat-349 .ai-badge.live{background:rgba(56,198,124,.22);color:#7ef2b4;border-color:rgba(91,227,155,.55);}' +
      '#glx-clan-chat-349 .ai-badge.local{background:rgba(140,168,154,.2);color:#cfe0d6;border-color:rgba(160,190,175,.4);}' +
      '#glx-clan-model-349{background:rgba(20,30,24,.95);color:#e8dfc8;border:1px solid rgba(216,174,78,.42);border-radius:7px;font:600 10.5px/1 system-ui,"Segoe UI",sans-serif;padding:3px 5px;outline:none;max-width:118px;}' +
      '#glx-clan-chat-349 .close{background:rgba(255,255,255,.08);border:none;border-radius:7px;color:#e5ece7;font-size:14px;cursor:pointer;padding:3px 7px;line-height:1;touch-action:manipulation;}' +
      '#glx-clan-log-349{max-height:112px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:6px 2px;margin-bottom:7px;border-top:1px solid rgba(216,174,78,.18);border-bottom:1px solid rgba(216,174,78,.18);-webkit-overflow-scrolling:touch;}' +
      '@media (min-height:520px){#glx-clan-log-349{max-height:165px;}}' +
      '#glx-clan-log-349 .msg{max-width:90%;padding:6px 9px;border-radius:10px;font-size:12.5px;line-height:1.35;word-break:break-word;}' +
      '#glx-clan-log-349 .msg.clan{align-self:flex-start;background:rgba(24,38,30,.92);border:1px solid rgba(216,174,78,.32);color:#f7f4ea;}' +
      '#glx-clan-log-349 .msg.user{align-self:flex-end;background:rgba(216,168,62,.2);border:1px solid rgba(216,174,78,.52);color:#fff6dc;}' +
      '#glx-clan-log-349 .mwho{font-size:10px;font-weight:700;color:#e7c46b;margin-bottom:2px;opacity:.9;}' +
      '#glx-clan-log-349 .mtxt.typing{opacity:.75;font-style:italic;}' +
      '#glx-clan-chips-349{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;}' +
      '#glx-clan-chips-349 .chip{padding:6px 9px;border-radius:999px;border:1px solid rgba(216,174,78,.5);background:rgba(24,38,30,.9);color:#f5e6bf;font:600 11.5px/1.1 system-ui,"Segoe UI",sans-serif;cursor:pointer;touch-action:manipulation;}' +
      '#glx-clan-chips-349 .chip:active{transform:scale(.96);background:rgba(216,168,62,.28);}' +
      '#glx-clan-chips-349 .chip.type-btn{background:rgba(216,168,62,.18);border-color:rgba(231,196,107,.75);color:#ffe49c;}' +
      '#glx-clan-row-349{display:none;gap:6px;align-items:center;margin-top:4px;}' +
      '#glx-clan-row-349.open{display:flex;}' +
      '#glx-clan-input-349{flex:1;min-width:0;padding:8px 10px;border-radius:9px;border:1px solid rgba(216,174,78,.55);background:rgba(18,28,22,.98)!important;color:#f6f3ea!important;font:500 14px/1.2 system-ui,"Segoe UI",sans-serif;outline:none;}' +
      '#glx-clan-input-349:focus{border-color:#e7c46b;background:#121c16!important;background-color:#121c16!important;color:#f6f3ea!important;}' +
      '#glx-clan-send-349{padding:8px 14px;border-radius:9px;border:none;background:linear-gradient(135deg,#d8a83e,#b88424);color:#14120c;font:700 13px/1 system-ui,"Segoe UI",sans-serif;cursor:pointer;touch-action:manipulation;}';
    document.head.appendChild(st);

    var sub = document.createElement('div');
    sub.id = 'glx-clan-sub-349';
    sub.setAttribute('data-testid', 'clansman-subtitle');
    sub.innerHTML = '<div class="hdr"><span class="dot"></span><span class="name"></span><span class="meta"></span></div><div class="line"></div>';
    document.body.appendChild(sub);

    var btn = document.createElement('button');
    btn.id = 'glx-clan-talk-btn-349'; btn.style.display = 'none';
    btn.type = 'button';
    btn.setAttribute('data-testid', 'clansman-talk-btn');
    btn.textContent = 'Talk to Clansman';
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openChatUI();
    });
    document.body.appendChild(btn);

    var modelOpts = PUTER_MODELS.map(function (m) {
      return '<option value="' + m + '"' + (m === selectedModel ? ' selected' : '') + '>' + m + '</option>';
    }).join('');

    var chat = document.createElement('div');
    chat.id = 'glx-clan-chat-349';
    chat.setAttribute('data-testid', 'clansman-chat-panel');
    chat.innerHTML =
      '<div class="top">' +
        '<span class="who"></span>' +
        '<div class="top-r">' +
          '<span class="ai-badge" id="glx-clan-aibadge-349">AI Ready</span>' +
          '<select id="glx-clan-model-349" aria-label="AI Model">' + modelOpts + '</select>' +
          '<button type="button" class="close" aria-label="Close">✕</button>' +
        '</div>' +
      '</div>' +
      '<div id="glx-clan-log-349" data-testid="clansman-chat-log"></div>' +
      '<div id="glx-clan-chips-349" data-testid="clansman-quick-chips">' +
        '<button type="button" class="chip" data-msg="Tell me some ancient Highlands lore">Highlands lore</button>' +
        '<button type="button" class="chip" data-msg="What do you know about the night saucer and bronze drones?">Night saucer &amp; drones</button>' +
        '<button type="button" class="chip" data-msg="Tell me about the castles, lochs, and that blue TARDIS">Castles &amp; lochs</button>' +
        '<button type="button" class="chip" data-msg="Give me your best survival and combat tips">Tips &amp; survival</button>' +
        '<button type="button" class="chip" id="glx-clan-follow-chip-349" data-msg="Follow me across the glen">Follow me</button>' +
        '<button type="button" class="chip" data-msg="See ya later, stay sharp!">See ya</button>' +
        '<button type="button" class="chip type-btn" id="glx-clan-type-toggle-349">Type a message</button>' +
      '</div>' +
      '<div id="glx-clan-row-349">' +
        '<input id="glx-clan-input-349" type="text" maxlength="200" autocomplete="off" placeholder="Speak to the Clansman..." />' +
        '<button id="glx-clan-send-349" type="button">Send</button>' +
      '</div>';
    document.body.appendChild(chat);

    dom.subBox = sub;
    dom.subName = sub.querySelector('.name');
    dom.subMeta = sub.querySelector('.meta');
    dom.subLine = sub.querySelector('.line');
    dom.talkBtn = btn;
    dom.chatBox = chat;
    dom.chatWho = chat.querySelector('.who');
    dom.aiBadge = chat.querySelector('#glx-clan-aibadge-349');
    dom.modelSel = chat.querySelector('#glx-clan-model-349');
    dom.chatClose = chat.querySelector('.close');
    dom.log = chat.querySelector('#glx-clan-log-349');
    dom.chips = chat.querySelector('#glx-clan-chips-349');
    dom.followChip = chat.querySelector('#glx-clan-follow-chip-349');
    dom.typeToggle = chat.querySelector('#glx-clan-type-toggle-349');
    dom.inputRow = chat.querySelector('#glx-clan-row-349');
    dom.input = chat.querySelector('#glx-clan-input-349');
    dom.sendBtn = chat.querySelector('#glx-clan-send-349');

    dom.chatClose.addEventListener('click', function (e) { e.stopPropagation(); closeChatUI(); });
    dom.modelSel.addEventListener('change', function (e) {
      e.stopPropagation();
      selectedModel = dom.modelSel.value || 'gpt-4o-mini';
      try { if (W.localStorage) W.localStorage.setItem(MODEL_STORE_KEY, selectedModel); } catch (_) {}
    });

    dom.chips.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button.chip') : null;
      if (!b) return;
      e.stopPropagation();
      if (b === dom.typeToggle) {
        var isOpen = dom.inputRow.classList.toggle('open');
        dom.typeToggle.textContent = isOpen ? 'Hide keyboard' : 'Type a message';
        if (isOpen) {
          try { dom.input.focus(); } catch (_) {}
        } else {
          try { dom.input.blur(); } catch (_) {}
        }
        return;
      }
      var msg = b.getAttribute('data-msg');
      if (msg) handlePlayerChat(msg);
    });

    dom.sendBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var val = dom.input.value;
      if (val && val.trim()) {
        dom.input.value = '';
        handlePlayerChat(val);
      }
    });

    // Capture-phase keyboard guard so typing never triggers game movement/hotkeys
    function onKeyGuard(e) {
      var focused = (document.activeElement === dom.input);
      if (focused) {
        if (e.type === 'keydown' && e.key === 'Enter') {
          e.preventDefault();
          e.stopImmediatePropagation();
          var val = dom.input.value;
          if (val && val.trim()) {
            dom.input.value = '';
            handlePlayerChat(val);
          }
          return;
        }
        if (e.type === 'keydown' && e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeChatUI();
          return;
        }
        e.stopImmediatePropagation();
        return;
      }
      if (e.type === 'keydown' && !e.repeat && e.code === 'KeyT') {
        var tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        try {
          if ((typeof started !== 'undefined' && !started) || (typeof paused !== 'undefined' && paused)) return;
        } catch (_) {}
        var near = findNearestClansman(20);
        if (near) {
          e.preventDefault();
          e.stopImmediatePropagation();
          openChatUI(near);
        }
      }
    }
    W.addEventListener('keydown', onKeyGuard, true);
    W.addEventListener('keyup', onKeyGuard, true);
    W.addEventListener('keypress', onKeyGuard, true);
  }

  function updateChatHeader(mind) {
    if (!dom.chatWho || !mind) return;
    var stage = bondLabel(mind.trust);
    dom.chatWho.textContent = 'Clansman';
    if (dom.input) dom.input.placeholder = 'Speak to Clansman...';
  }

  function clearMovementKeys() {
    try {
      if (typeof keys !== 'undefined' && keys) {
        for (var k in keys) keys[k] = false;
      }
      if (typeof sneakHeld !== 'undefined') sneakHeld = false;
    } catch (_) {}
  }

  function openChatUI(explicitMob) {
    ensureUI();
    var mob = explicitMob || activeClanMob || findNearestClansman(24);
    if (!mob) {
      var all = getClansmenList();
      if (all.length) mob = all[0];
    }
    if (!mob) return false;
    activeClanMob = mob;
    var mind = getOrCreateMind(mob);
    activeClanId = mind.id;
    chatOpen = true;
    clearMovementKeys();
    // Never auto-focus the text input on open so mobile keyboard stays closed until user taps "Type a message"
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      try { document.activeElement.blur(); } catch (_) {}
    }
    if (dom.inputRow) dom.inputRow.classList.remove('open');
    if (dom.typeToggle) dom.typeToggle.textContent = 'Type a message';
    if (dom.subBox) dom.subBox.style.display = 'none';
    updateChatHeader(mind);
    updateFollowChip(mind);
    updateAiBadge();
    renderHistoryForMind(mind);
    dom.chatBox.style.display = 'block';
    // Lazy-load Puter.js v2 in background as soon as chat opens
    ensurePuterLoaded().then(function (ok) {
      if (ok && aiStatusMode === 'ready') {
        aiStatusMode = 'live';
        updateAiBadge();
      }
    });
    return true;
  }

  function closeChatUI() {
    chatOpen = false;
    if (dom.input) try { dom.input.blur(); } catch (_) {}
    if (dom.inputRow) dom.inputRow.classList.remove('open');
    if (dom.typeToggle) dom.typeToggle.textContent = 'Type a message';
    if (dom.chatBox) dom.chatBox.style.display = 'none';
  }

  function handlePlayerChat(text) {
    var mob = activeClanMob || findNearestClansman(32);
    if (!mob) {
      var all = getClansmenList();
      if (all.length) mob = all[0];
    }
    if (!mob) return null;
    activeClanMob = mob;
    var mind = getOrCreateMind(mob);
    var perc = buildPerception(mob, mind);
    return generateReply(mind, mob, perc, text);
  }

  function tick() {
    try {
      if ((typeof started !== 'undefined' && !started) || (typeof paused !== 'undefined' && paused)) return;
      if (typeof SET !== 'undefined' && SET && SET.noMobs) { if (dom && dom.talkBtn) dom.talkBtn.style.display = 'none'; return; }
    } catch (_) {}
    var t0 = (W.performance && W.performance.now) ? W.performance.now() : 0;
    U.ticks++;
    ensureUI();

    var near = findNearestClansman(18);
    if (near) {
      activeClanMob = near;
      var mind = getOrCreateMind(near);
      if (dom.talkBtn && !chatOpen) {
        dom.talkBtn.textContent = 'Talk to ' + mind.name;
        dom.talkBtn.style.display = 'inline-flex';
      }
      var perc = buildPerception(near, mind);
      var now = Date.now();
      if (now - mind.lastReflectionAt > 18000) {
        runReflection(mind, perc);
      }

      if (perc.nearPeer && !chatOpen && perc.dist < 18) {
        maybeBanter(near, mind, perc.nearPeer, perc);
      } else if (!chatOpen && perc.dist < 8.5 && now - lastProactiveAt > 28000 && now - mind.lastSpokeAt > 26000) {
        lastProactiveAt = now;
        mind.lastSpokeAt = now;
        var line = '';
        var mKind = 'greet';
        if (perc.ufoActive) {
          line = 'Frankie! Eyes to the sky—that dread saucer is circling the glen!';
          mKind = 'warn';
        } else if (perc.nearbyHostile) {
          line = 'Watch your flank, Frankie—a ' + (perc.nearbyHostile.indexOf('spider') >= 0 ? 'night spider' : 'horned skeleton') + ' is close!';
          mKind = 'warn';
        } else if (perc.lookingAtMe) {
          line = 'Aye, Frankie—I see you looking my way. ' + (mind.conversations > 0 ? 'Good to cross paths again.' : 'Come have a word whenever you like.');
        } else if (perc.held.cat === 'sonic') {
          line = 'That humming Sonic tool always catches my eye, Frankie.';
        } else if (perc.weather === 'rain' || perc.weather === 'storm') {
          line = 'Wild Highland weather out here, Frankie—stay steady on the ridge.';
        } else {
          line = 'All quiet on my watch, Frankie. Just ' + (GOALS[mind.currentGoal] || 'watching the glen').toLowerCase() + '.';
        }
        showSubtitle(mind, line, mKind, perc.pos);
      }
    } else if (dom.talkBtn && !chatOpen) {
      dom.talkBtn.style.display = 'none';
    }

    if (t0 && W.performance && (W.performance.now() - t0) > 1.0) {
      // Keep strictly within budget
    }
  }

  loadStore();
  setInterval(tick, 1200);
})(typeof window !== 'undefined' ? window : this);

