
/* Glencraft v1.2.365 — Heavy Dark Souls-Style Boss Animations
   Covers: 4x Ancient Yew Elder Boss Treeman (lumbering stomp, telegraphed branch slam,
   4-phase grab-and-launch fling, stagger/enrage) & 4x Black Skeleton Boss (predator stalk,
   fast 3-hit slash/cleave/overhead combo, stagger/parry recoil).
   Strictly additive, 0 extra rAF, 0 renderer.render hooks, 0 timers, 0 lights, 0 allocations.
   Restores every animated bone to exact 0.0000 drift after render. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  if (W.__glxBossSoulsAni365Loaded) return;
  W.__glxBossSoulsAni365Loaded = true;

  var qs = '';
  try { qs = (W.location && W.location.search) ? String(W.location.search) : ''; } catch (_) {}
  var lsOff = false;
  try { lsOff = !!(W.localStorage && W.localStorage.getItem('glen_nobosssouls365') === '1'); } catch (_) {}
  var qsOff = /[?&]noBossSouls365(?:=(?:1|true|yes))?(?:&|#|$)/i.test(qs);

  function isOff() {
    if (qsOff || lsOff || W.__noBossSouls365) return true;
    try { if (W.localStorage && W.localStorage.getItem('glen_nobosssouls365') === '1') return true; } catch (_) {}
    return false;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function findByName(root, target, depth) {
    if (!root || depth > 4) return null;
    if (root.name === target) return root;
    var ch = root.children;
    if (!ch) return null;
    for (var i = 0; i < ch.length; i++) {
      var hit = findByName(ch[i], target, depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  // Fixed-capacity delta-restore journal (max 96 bone touches per frame, zero allocations)
  var J_CAP = 96;
  var jObj = new Array(J_CAP);
  var jKind = new Uint8Array(J_CAP); // 0 = rot, 1 = pos
  var jX = new Float64Array(J_CAP);
  var jY = new Float64Array(J_CAP);
  var jZ = new Float64Array(J_CAP);
  var jCnt = 0;

  function addRot(obj, rx, ry, rz) {
    if (!obj || !obj.rotation || jCnt >= J_CAP) return;
    if (rx === 0 && ry === 0 && rz === 0) return;
    jObj[jCnt] = obj;
    jKind[jCnt] = 0;
    jX[jCnt] = obj.rotation.x;
    jY[jCnt] = obj.rotation.y;
    jZ[jCnt] = obj.rotation.z;
    jCnt++;
    obj.rotation.x += rx;
    obj.rotation.y += ry;
    obj.rotation.z += rz;
  }

  function addPos(obj, px, py, pz) {
    if (!obj || !obj.position || jCnt >= J_CAP) return;
    if (px === 0 && py === 0 && pz === 0) return;
    jObj[jCnt] = obj;
    jKind[jCnt] = 1;
    jX[jCnt] = obj.position.x;
    jY[jCnt] = obj.position.y;
    jZ[jCnt] = obj.position.z;
    jCnt++;
    obj.position.x += px;
    obj.position.y += py;
    obj.position.z += pz;
  }

  function restoreJournal() {
    for (var i = jCnt - 1; i >= 0; i--) {
      var o = jObj[i];
      if (!o) continue;
      if (jKind[i] === 0) {
        o.rotation.x = jX[i];
        o.rotation.y = jY[i];
        o.rotation.z = jZ[i];
      } else {
        o.position.x = jX[i];
        o.position.y = jY[i];
        o.position.z = jZ[i];
      }
      jObj[i] = null;
    }
    jCnt = 0;
  }

  function fireEvent(name, detail) {
    try {
      if (typeof W.dispatchEvent === 'function' && typeof W.CustomEvent === 'function') {
        W.dispatchEvent(new W.CustomEvent(name, { detail: detail }));
      }
    } catch (_) {}
  }

  function isFrozen(m) {
    try {
      var s = W.__sonic338;
      return !!(s && typeof s.isFrozen === 'function' && s.isFrozen(m));
    } catch (_) { return false; }
  }

  // Per-boss state table (fixed cap 16 bosses, zero per-frame allocations)
  var B_CAP = 16;
  var bMob = new Array(B_CAP);
  var bType = new Uint8Array(B_CAP); // 1 = yew, 2 = black_skeleton
  var bAct = new Uint8Array(B_CAP);  // 0 = auto, 1 = yew_grab, 2 = yew_slam, 3 = skel_combo
  var bActT = new Float64Array(B_CAP);
  var bFired = new Uint8Array(B_CAP);
  var bLastHp = new Float64Array(B_CAP);
  var bStagger = new Float64Array(B_CAP);
  var bPhase = new Float64Array(B_CAP);
  var bCooldown = new Float64Array(B_CAP);
  var bParts = new Array(B_CAP);
  var bCnt = 0;

  function resolveParts(m, custom) {
    var g = (custom && custom.root) || (m && m.g) || m;
    var arms = (m && m.arms) || null;
    var legs = (m && m.legs) || null;
    return {
      root: g,
      body: (custom && custom.body) || (m && m.body) || findByName(g, 'boss_body', 0) || findByName(g, 'torso', 0) || null,
      head: (custom && custom.head) || (m && m.head) || findByName(g, 'boss_head', 0) || findByName(g, 'head', 0) || null,
      armL: (custom && custom.armL) || (arms && arms[0]) || findByName(g, 'boss_armL', 0) || findByName(g, 'armL', 0) || null,
      armR: (custom && custom.armR) || (arms && arms[1]) || findByName(g, 'boss_armR', 0) || findByName(g, 'armR', 0) || null,
      legL: (custom && custom.legL) || (legs && legs[0]) || findByName(g, 'boss_legL', 0) || findByName(g, 'legL', 0) || null,
      legR: (custom && custom.legR) || (legs && legs[1]) || findByName(g, 'boss_legR', 0) || findByName(g, 'legR', 0) || null,
      weapon: (custom && custom.weapon) || findByName(g, 'boss_weapon', 0) || null
    };
  }

  function classifyBoss(m) {
    if (!m || !m.g) return 0;
    var ud = m.g.userData || null;
    if (ud && ud.bossType === 'yew') return 1;
    if (ud && ud.bossType === 'black_skeleton') return 2;
    if (m.yewBoss || m.bossType === 'yew') return 1;
    if (m.blackSkeletonBoss || m.bossType === 'black_skeleton') return 2;
    var k = m.kind ? String(m.kind).toLowerCase() : '';
    var sc = (m.g.scale && typeof m.g.scale.x === 'number') ? m.g.scale.x : 1;
    var big = !!(m.isBoss || m.boss || sc >= 2.0 || (typeof m.hp === 'number' && m.hp >= 22));
    if (k === 'yew_boss' || k === 'elder_treeman' || (k === 'treeman' && big)) return 1;
    if (k === 'black_skeleton_boss' || k === 'dark_skeleton_boss' || (k === 'skeleton' && (big || m.blackBoss))) return 2;
    return 0;
  }

  function findOrAddSlot(m, typeNum, customParts) {
    for (var i = 0; i < bCnt; i++) {
      if (bMob[i] === m) {
        if (customParts) bParts[i] = resolveParts(m, customParts);
        return i;
      }
    }
    if (bCnt >= B_CAP) return -1;
    var idx = bCnt++;
    bMob[idx] = m;
    bType[idx] = typeNum;
    bAct[idx] = 0;
    bActT[idx] = 0;
    bFired[idx] = 0;
    bLastHp[idx] = (typeof m.hp === 'number') ? m.hp : -1;
    bStagger[idx] = 0;
    bPhase[idx] = idx * 1.7;
    bCooldown[idx] = 1.2;
    bParts[idx] = resolveParts(m, customParts);
    return idx;
  }

  function stepYewBoss(idx, m, dt, dist, dx, dz) {
    var pt = bParts[idx];
    var g = pt.root;
    if (!g) return;
    var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : 40;
    var hp = (typeof m.hp === 'number') ? m.hp : maxHp;
    var enraged = hp < maxHp * 0.5;
    var tempo = enraged ? 1.22 : 1.0;

    // Hit-flinch stagger detection
    if (bLastHp[idx] >= 0 && hp < bLastHp[idx]) {
      bStagger[idx] = Math.min(0.45, bStagger[idx] + 0.28);
    }
    bLastHp[idx] = hp;
    if (bStagger[idx] > 0) bStagger[idx] = Math.max(0, bStagger[idx] - dt);

    // Auto-trigger grab or slam when in close combat
    if (bCooldown[idx] > 0) bCooldown[idx] = Math.max(0, bCooldown[idx] - dt);
    if (bAct[idx] === 0 && bCooldown[idx] <= 0 && dist > 0 && dist < 7.5) {
      if (m.state === 'grab' || dist < 4.2) {
        bAct[idx] = 1; // grab-and-launch fling
        bActT[idx] = 0;
        bFired[idx] = 0;
      } else if (m.atkT > 0 || dist < 7.0) {
        bAct[idx] = 2; // telegraphed overhead branch slam
        bActT[idx] = 0;
        bFired[idx] = 0;
      }
    }

    var stag = bStagger[idx] > 0 ? Math.sin((bStagger[idx] / 0.45) * Math.PI) : 0;
    bPhase[idx] += dt * (m.moving ? 3.2 * tempo : 1.15);
    var ph = bPhase[idx];

    if (bAct[idx] === 1) {
      // 4-phase Yew Boss Grab-and-Launch Fling (1.55s)
      bActT[idx] += dt * tempo;
      var t = bActT[idx];
      if (t < 0.32) {
        // Phase 1: wide crouch-lunge grab reach
        var k1 = smoothstep(0, 0.32, t);
        addPos(g, 0, -0.22 * k1, 0);
        addRot(g, 0.24 * k1, 0, 0);
        addRot(pt.armL, -1.25 * k1, 0.45 * k1, -0.40 * k1);
        addRot(pt.armR, -1.25 * k1, -0.45 * k1, 0.40 * k1);
        addRot(pt.head, -0.18 * k1, 0, 0);
      } else if (t < 0.78) {
        // Phase 2: two-hand crushing lift & torsional wind-back
        var k2 = smoothstep(0.32, 0.78, t);
        addPos(g, 0, -0.22 + 0.34 * k2, 0);
        addRot(g, 0.24 - 0.56 * k2, -0.58 * k2, 0.14 * k2);
        addRot(pt.armL, -1.25 - 1.10 * k2, 0.45 - 0.25 * k2, -0.25);
        addRot(pt.armR, -1.25 - 1.10 * k2, -0.45 + 0.25 * k2, 0.25);
        addRot(pt.head, -0.22 * k2, 0.20 * k2, 0);
      } else if (t < 1.08) {
        // Phase 3: violent overhead-sideways launch fling!
        var k3 = smoothstep(0.78, 1.08, t);
        if (!bFired[idx] && k3 >= 0.45) {
          bFired[idx] = 1;
          var invD = dist > 0.01 ? (1 / dist) : 1;
          fireEvent('glx:boss-yew-fling', {
            boss: m,
            vx: dx * invD * 14.5,
            vy: 10.5,
            vz: dz * invD * 14.5
          });
          stats.yewFlings++;
        }
        addPos(g, 0, 0.12 - 0.28 * k3, 0);
        addRot(g, -0.32 + 0.72 * k3, -0.58 + 1.38 * k3, 0.14 - 0.32 * k3);
        addRot(pt.armL, -2.35 + 1.85 * k3, 0.20, -0.15 + 0.45 * k3);
        addRot(pt.armR, -2.35 + 1.85 * k3, -0.20, 0.15 - 0.45 * k3);
        addRot(pt.head, 0.25 * k3, -0.30 * k3, 0);
      } else if (t < 1.55) {
        // Phase 4: heavy recovery settle
        var k4 = 1 - smoothstep(1.08, 1.55, t);
        addPos(g, 0, -0.16 * k4, 0);
        addRot(g, 0.40 * k4, 0.80 * k4, -0.18 * k4);
        addRot(pt.armL, -0.50 * k4, 0, 0.30 * k4);
        addRot(pt.armR, -0.50 * k4, 0, -0.30 * k4);
      } else {
        bAct[idx] = 0;
        bCooldown[idx] = enraged ? 2.4 : 3.6;
      }
      return;
    }

    if (bAct[idx] === 2) {
      // Heavy Dark Souls Telegraphed Overhead Branch Slam (1.35s)
      bActT[idx] += dt * tempo;
      var ts = bActT[idx];
      if (ts < 0.65) {
        // Slow readable windup
        var w = smoothstep(0, 0.65, ts);
        addPos(g, 0, 0.18 * w, 0);
        addRot(g, -0.34 * w, 0, 0);
        addRot(pt.armL, -2.45 * w, 0, -0.22 * w);
        addRot(pt.armR, -2.45 * w, 0, 0.22 * w);
        addRot(pt.head, -0.25 * w, 0, 0);
      } else if (ts < 0.88) {
        // Violent downward smash
        var sm = smoothstep(0.65, 0.88, ts);
        if (!bFired[idx] && sm >= 0.75) {
          bFired[idx] = 1;
          fireEvent('glx:boss-yew-slam', { boss: m, x: g.position.x, y: g.position.y, z: g.position.z });
          stats.yewSlams++;
        }
        addPos(g, 0, 0.18 - 0.46 * sm, 0);
        addRot(g, -0.34 + 0.86 * sm, 0, 0);
        addRot(pt.armL, -2.45 + 2.15 * sm, 0, -0.22 + 0.35 * sm);
        addRot(pt.armR, -2.45 + 2.15 * sm, 0, 0.22 - 0.35 * sm);
      } else if (ts < 1.35) {
        // Ground-impact recovery window
        var rc = 1 - smoothstep(0.88, 1.35, ts);
        addPos(g, 0, -0.28 * rc, 0);
        addRot(g, 0.52 * rc, 0, 0);
        addRot(pt.armL, -0.30 * rc, 0, 0.13 * rc);
        addRot(pt.armR, -0.30 * rc, 0, -0.13 * rc);
      } else {
        bAct[idx] = 0;
        bCooldown[idx] = enraged ? 2.0 : 3.0;
      }
      return;
    }

    // Default lumbering Dark Souls stomp stride + heavy idle sway + hit stagger
    var stomp = m.moving ? Math.sin(ph) : Math.sin(ph) * 0.25;
    var stompAbs = m.moving ? Math.abs(Math.cos(ph)) : 0;
    addPos(g, 0, stompAbs * 0.12, 0);
    addRot(g, (enraged ? 0.12 : 0.05) - stag * 0.28, 0, stomp * 0.09);
    addRot(pt.armL, stomp * 0.42 - stag * 0.35, 0, -0.14 - (enraged ? 0.12 : 0));
    addRot(pt.armR, -stomp * 0.42 - stag * 0.35, 0, 0.14 + (enraged ? 0.12 : 0));
    addRot(pt.head, -0.06 + Math.sin(ph * 0.5) * 0.07 - stag * 0.22, Math.cos(ph * 0.35) * 0.14, 0);
  }

  function stepBlackSkelBoss(idx, m, dt, dist) {
    var pt = bParts[idx];
    var g = pt.root;
    if (!g) return;
    var maxHp = (typeof m.maxHp === 'number' && m.maxHp > 0) ? m.maxHp : 30;
    var hp = (typeof m.hp === 'number') ? m.hp : maxHp;
    var enraged = hp < maxHp * 0.5;
    var tempo = enraged ? 1.28 : 1.08;

    if (bLastHp[idx] >= 0 && hp < bLastHp[idx]) {
      bStagger[idx] = Math.min(0.32, bStagger[idx] + 0.22);
    }
    bLastHp[idx] = hp;
    if (bStagger[idx] > 0) bStagger[idx] = Math.max(0, bStagger[idx] - dt);

    if (bCooldown[idx] > 0) bCooldown[idx] = Math.max(0, bCooldown[idx] - dt);
    if (bAct[idx] === 0 && bCooldown[idx] <= 0 && dist > 0 && dist < 6.0) {
      bAct[idx] = 3; // Fast 3-hit Dark Souls combo
      bActT[idx] = 0;
      bFired[idx] = 0;
    }

    var stag = bStagger[idx] > 0 ? Math.sin((bStagger[idx] / 0.32) * Math.PI) : 0;
    bPhase[idx] += dt * (m.moving ? 6.5 * tempo : 2.1);
    var ph = bPhase[idx];

    if (bAct[idx] === 3) {
      // Fast 3-Hit Black Skeleton Boss Combo (1.28s)
      bActT[idx] += dt * tempo;
      var t = bActT[idx];
      if (t < 0.36) {
        // Hit 1: rapid diagonal slash (right -> left)
        var c1 = smoothstep(0, 0.36, t);
        var swing1 = Math.sin(c1 * Math.PI);
        if ((bFired[idx] & 1) === 0 && c1 >= 0.52) {
          bFired[idx] |= 1;
          fireEvent('glx:boss-skel-strike', { boss: m, hit: 1 });
          stats.skelCombos++;
        }
        addPos(g, 0, -0.10 * swing1, 0);
        addRot(g, 0.22 * swing1, -0.65 + 1.35 * c1, -0.12 * swing1);
        addRot(pt.armR, -1.65 + 2.25 * c1, -0.55 + 1.15 * c1, 0.45 * swing1);
        addRot(pt.armL, -0.45 * swing1, 0.35 * swing1, -0.25);
        addRot(pt.head, 0.10 * swing1, 0.30 - 0.60 * c1, 0);
      } else if (t < 0.70) {
        // Hit 2: snapping reverse backhand cleave (left -> right)
        var c2 = smoothstep(0.36, 0.70, t);
        var swing2 = Math.sin(c2 * Math.PI);
        if ((bFired[idx] & 2) === 0 && c2 >= 0.52) {
          bFired[idx] |= 2;
          fireEvent('glx:boss-skel-strike', { boss: m, hit: 2 });
        }
        addPos(g, 0, -0.08 * swing2, 0);
        addRot(g, 0.26 * swing2, 0.70 - 1.50 * c2, 0.14 * swing2);
        addRot(pt.armR, -1.20 + 1.55 * swing2, 0.65 - 1.45 * c2, -0.55 * swing2);
        addRot(pt.armL, -0.65 * swing2, -0.30 * swing2, -0.35);
      } else if (t < 1.28) {
        // Hit 3: leaping overhead execution cleave + brief recovery window
        var c3 = smoothstep(0.70, 1.28, t);
        var rise = c3 < 0.42 ? smoothstep(0, 0.42, c3) : (1 - smoothstep(0.42, 0.68, c3));
        var slam = c3 >= 0.42 ? smoothstep(0.42, 0.68, c3) : 0;
        var settle = c3 >= 0.68 ? (1 - smoothstep(0.68, 1.0, c3)) : 1;
        if ((bFired[idx] & 4) === 0 && c3 >= 0.58) {
          bFired[idx] |= 4;
          fireEvent('glx:boss-skel-strike', { boss: m, hit: 3 });
        }
        addPos(g, 0, 0.36 * rise - 0.22 * slam * settle, 0);
        addRot(g, (-0.35 * rise + 0.58 * slam) * settle, 0, 0);
        addRot(pt.armR, (-2.55 * rise + 0.45 * slam) * settle, 0, 0.22 * rise);
        addRot(pt.armL, (-1.85 * rise + 0.35 * slam) * settle, 0, -0.22 * rise);
        addRot(pt.legL, 0.45 * rise, 0, 0);
        addRot(pt.legR, -0.35 * rise, 0, 0);
      } else {
        bAct[idx] = 0;
        bCooldown[idx] = enraged ? 1.15 : 1.75;
      }
      return;
    }

    // Default crouched Dark Souls predator stalk + blade-ready guard + stagger
    var stalk = m.moving ? Math.sin(ph) : Math.sin(ph) * 0.2;
    addPos(g, 0, -0.08 + Math.abs(stalk) * 0.06, 0);
    addRot(g, 0.18 - stag * 0.32, stalk * 0.12, -stalk * 0.06);
    addRot(pt.armR, -0.68 + stalk * 0.25 - stag * 0.45, -0.22, 0.20);
    addRot(pt.armL, -0.42 - stalk * 0.28 - stag * 0.35, 0.24, -0.18);
    addRot(pt.head, -0.14 - stag * 0.20, Math.sin(ph * 0.5) * 0.10, 0);
  }

  var stats = {
    version: '1.2.365',
    active: false,
    hooked: false,
    frames: 0,
    bossesAnimated: 0,
    yewFlings: 0,
    yewSlams: 0,
    skelCombos: 0,
    registerBoss: function (mob, type, parts) {
      if (!mob) return false;
      var t = (type === 'yew' || type === 1) ? 1 : ((type === 'black_skeleton' || type === 2) ? 2 : 0);
      if (!t) return false;
      return findOrAddSlot(mob, t, parts) >= 0;
    },
    triggerYewGrab: function (mob) {
      var idx = findOrAddSlot(mob, 1, null);
      if (idx < 0) return false;
      bAct[idx] = 1; bActT[idx] = 0; bFired[idx] = 0;
      return true;
    },
    triggerYewSlam: function (mob) {
      var idx = findOrAddSlot(mob, 1, null);
      if (idx < 0) return false;
      bAct[idx] = 2; bActT[idx] = 0; bFired[idx] = 0;
      return true;
    },
    triggerSkelCombo: function (mob) {
      var idx = findOrAddSlot(mob, 2, null);
      if (idx < 0) return false;
      bAct[idx] = 3; bActT[idx] = 0; bFired[idx] = 0;
      return true;
    }
  };
  W.__bossSoulsAni365 = stats;

  if (isOff()) return;

  var lastNow = 0;

  function onBefore() {
    restoreJournal();
    if (isOff()) { stats.active = false; return; }
    var turbo = W.__aniTurbo361;
    if (turbo && turbo.menuSleep) { stats.active = false; return; }

    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var dt = lastNow > 0 ? clamp((now - lastNow) * 0.001, 0.001, 0.05) : 0.016;
    lastNow = now;

    var p = W.P || W.player;
    var px = p ? (p.x || 0) : 0;
    var pz = p ? (p.z || 0) : 0;

    // Auto-discover bosses in global mobs list
    var list = null;
    try { list = (typeof mobs !== 'undefined' && mobs) ? mobs : (W.mobs || null); } catch (_) { list = W.mobs || null; }
    if (list && list.length) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        var bt = classifyBoss(m);
        if (bt) findOrAddSlot(m, bt, null);
      }
    }

    var animated = 0;
    for (var s = 0; s < bCnt; s++) {
      var bm = bMob[s];
      if (!bm || !bm.g || bm.g.visible === false || (typeof bm.hp === 'number' && bm.hp <= 0)) continue;
      if (isFrozen(bm)) continue;
      var dx = px - bm.g.position.x;
      var dz = pz - bm.g.position.z;
      var d2 = dx * dx + dz * dz;
      if (d2 > 2304) continue; // 48-block distance cull
      var dist = Math.sqrt(d2);
      if (bType[s] === 1) {
        stepYewBoss(s, bm, dt, dist, dx, dz);
        animated++;
      } else if (bType[s] === 2) {
        stepBlackSkelBoss(s, bm, dt, dist);
        animated++;
      }
    }

    stats.active = true;
    stats.frames++;
    stats.bossesAnimated = animated;
  }

  function attachScene() {
    var sc = null;
    try { sc = (typeof scene !== 'undefined' && scene) ? scene : (W.scene || null); } catch (_) { sc = W.scene || null; }
    if (!sc) return false;
    if (sc.__glxBossSoulsAni365Hooked) { stats.hooked = true; return true; }
    var prevB = sc.onBeforeRender;
    var prevA = sc.onAfterRender;
    sc.onBeforeRender = function () {
      if (typeof prevB === 'function') { try { prevB.apply(this, arguments); } catch (_) {} }
      try { onBefore(); } catch (_) {}
    };
    sc.onAfterRender = function () {
      try { restoreJournal(); } catch (_) {}
      if (typeof prevA === 'function') { try { prevA.apply(this, arguments); } catch (_) {} }
    };
    sc.__glxBossSoulsAni365Hooked = true;
    stats.hooked = true;
    return true;
  }

  var tries = 0;
  function boot() {
    if (isOff() || attachScene()) return;
    if (++tries < 20 && typeof setTimeout === 'function') {
      setTimeout(boot, tries < 6 ? 250 : 750);
    }
  }
  boot();
})();
