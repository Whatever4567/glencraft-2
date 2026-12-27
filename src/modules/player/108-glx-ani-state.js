
/* GLX-ANISTATE (v1.2.242, Animations): one window.__aniState object, mutated in
   place each frame after other animation layers run, with no per-frame allocation.
   Speed, stride, footfalls, jump and land, swim, crouch, held kind, aim, sprint
   fatigue, hits, and first-person. Also window.__glxAniHooks.on(name, fn) with
   pooled payloads for footstep, land, mineHit and blockBreak. Off:
   window.__noAniState = 1 (idles the snapshot; hooks still fire). Stats:
   window.__aniState and window.__glxAniHooks. */
(function aniState(W) {
  'use strict';
  const S = W.__aniState = {
    speed: 0, stridePhase: 0,
    footDownL: 0, footDownR: 0, footfallL: 0, footfallR: 0,
    airborne: 0, airTime: 0, landImpact: 0,
    swimming: 0, swimPhase: 0, crouch: 0,
    heldKind: 'empty', aiming: 0, sprintFatigue: 0,
    hurt: 0, dead: 0,
    switchPeak: 0, punchPeak: 0, mineHit: 0,
    fp: 0
  };
  const U = W.__aniStateMeta = {on: 0, err: null, ver: 'anistate-1', n: 0, hooks: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String((e && e.stack) || e).slice(0, 240); };

  const HK_GUN = 'gun', HK_TOOL = 'tool', HK_BLOCK = 'block', HK_ITEM = 'item', HK_EMPTY = 'empty';
  const TOOL_ID = Object.create(null), BLOCK_ID = Object.create(null);
  let mapsReady = 0;
  function fillMaps() {
    if (mapsReady) return;
    try {
      if (typeof IT === 'object' && IT) {
        for (const k in IT) {
          if (/PICK|AXE|SWORD|HOE|SHOVEL|SHEAR/.test(k)) TOOL_ID[IT[k]] = 1;
        }
        mapsReady = 1;
      }
    } catch (e) { ERR('it', e); }
    try {
      if (typeof T === 'object' && T) {
        for (const k in T) BLOCK_ID[T[k]] = 1;
        mapsReady = 1;
      }
    } catch (e) { ERR('tmap', e); }
  }

  const LS = {
    mineHit: [], blockBreak: [], blockPlace: [], footstep: [], land: []
  };
  const PAY = {
    mineHit: {blockId: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, stage: 0, tool: 0},
    blockBreak: {blockId: 0, x: 0, y: 0, z: 0},
    blockPlace: {blockId: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0},
    footstep: {blockId: 0, x: 0, y: 0, z: 0, foot: 0, speed: 0, wet: 0},
    land: {blockId: 0, x: 0, y: 0, z: 0, impact: 0}
  };
  const KPOS = {x: 0, y: 0, z: 0};
  function fire(name) {
    const a = LS[name];
    if (!a || !a.length) return;
    const p = PAY[name];
    for (let i = 0, n = a.length; i < n; i++) {
      try { a[i](p); } catch (e) { ERR('hook:' + name, e); }
    }
  }
  const Hooks = W.__glxAniHooks = {
    on: function (name, fn) {
      const a = LS[name];
      if (!a || typeof fn !== 'function') return fn;
      a.push(fn);
      U.hooks++;
      return fn;
    },
    off: function (name, fn) {
      const a = LS[name];
      if (!a) return;
      for (let i = a.length - 1; i >= 0; i--) if (a[i] === fn) a.splice(i, 1);
    },
    fire: function (name, src) {
      const p = PAY[name];
      if (p && src && src !== p) {
        if (src.blockId != null) p.blockId = src.blockId;
        if (src.x != null) p.x = src.x;
        if (src.y != null) p.y = src.y;
        if (src.z != null) p.z = src.z;
        if (src.nx != null) p.nx = src.nx;
        if (src.ny != null) p.ny = src.ny;
        if (src.nz != null) p.nz = src.nz;
        if (src.stage != null) p.stage = src.stage;
        if (src.tool != null) p.tool = src.tool;
        if (src.foot != null) p.foot = src.foot;
        if (src.speed != null) p.speed = src.speed;
        if (src.wet != null) p.wet = src.wet;
        if (src.impact != null) p.impact = src.impact;
      }
      fire(name);
    }
  };

  let lastT = 0, lastX = 0, lastZ = 0, lastVy = 0, havePos = 0;
  let prevUL = 0, prevUR = 0, lastHp = -1, lastSel = undefined, haveSel = 0;
  let lastPunchN = -1, lastPunchOn = 0, lastSwaps = -1;
  let lastMk = '', lastSt = -1, wrappedBreak = 0;
  let prevObr = null, hookedRd = 0, tOff = 0, tickInstalled = 0;

  function idle() {
    S.speed = 0; S.stridePhase = 0;
    S.footDownL = 0; S.footDownR = 0; S.footfallL = 0; S.footfallR = 0;
    S.airborne = 0; S.airTime = 0; S.landImpact = 0;
    S.swimming = 0; S.swimPhase = 0; S.crouch = 0;
    S.heldKind = HK_EMPTY; S.aiming = 0; S.sprintFatigue = 0;
    S.hurt = 0; S.dead = 0;
    S.switchPeak = 0; S.punchPeak = 0; S.mineHit = 0;
    S.fp = 0;
  }

  function heldKind() {
    try {
      if (typeof selId === 'undefined' || selId == null || selId === 0) return HK_EMPTY;
      if (typeof cnt === 'function' && !(cnt(selId) > 0)) return HK_EMPTY;
      if (typeof GUN !== 'undefined' && GUN[selId]) return HK_GUN;
      const H = W.__handsFp1285;
      const k = H && H.kind;
      if (k === 'pistol' || k === 'musket') return HK_GUN;
      if (k === 'empty' || k === 'fist' || k === 'bare') return HK_EMPTY;
      if (k === 'block' || k === 'cube' || k === 'tile') return HK_BLOCK;
      if (k && /pick|axe|shovel|hoe|sword|shear|spade|tool/.test(k)) return HK_TOOL;
      if (TOOL_ID[selId]) return HK_TOOL;
      if (BLOCK_ID[selId]) return HK_BLOCK;
      return HK_ITEM;
    } catch (e) { ERR('kind', e); return HK_EMPTY; }
  }

  function underfoot() {
    try {
      if (typeof P === 'undefined' || !P) return 0;
      KPOS.x = Math.floor(P.x);
      KPOS.y = Math.floor(P.y - 0.15);
      KPOS.z = Math.floor(P.z);
      if (typeof getB === 'function') return getB(KPOS.x, KPOS.y, KPOS.z) | 0;
    } catch (e) { ERR('under', e); }
    return 0;
  }

  function isWet(id) {
    try {
      if (typeof swimming !== 'undefined' && swimming) return 1;
      if (typeof T !== 'undefined' && T && (id === T.WATER || id === T.WATERB)) return 1;
    } catch (_) {}
    return 0;
  }

  function wrapBreak() {
    if (wrappedBreak) return;
    try {
      if (typeof breakAt !== 'function' || breakAt.__aniState) { if (typeof breakAt === 'function' && breakAt.__aniState) wrappedBreak = 1; return; }
      const orig = breakAt;
      const w = function (x, y, z) {
        let id = 0;
        try { if (typeof getB === 'function') id = getB(x, y, z) | 0; } catch (_) {}
        const r = orig.apply(this, arguments);
        try {
          S.mineHit = 1;
          const b = PAY.blockBreak;
          b.blockId = id; b.x = x; b.y = y; b.z = z;
          fire('blockBreak');
          const h = PAY.mineHit;
          h.blockId = id; h.x = x; h.y = y; h.z = z; h.nx = 0; h.ny = 1; h.nz = 0; h.stage = 7;
          h.tool = 0;
          try { if (typeof selId !== 'undefined') h.tool = selId; } catch (_) {}
          fire('mineHit');
        } catch (e) { ERR('brk', e); }
        return r;
      };
      w.__aniState = 1;
      try { for (const k in orig) w[k] = orig[k]; } catch (_) {}
      breakAt = w;
      try { W.breakAt = w; } catch (_) {}
      wrappedBreak = 1;
    } catch (e) { ERR('wrap', e); }
  }

  function step() {
    U.n++;
    wrapBreak();
    fillMaps();
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let dt = lastT ? (now - lastT) * 0.001 : 0.016;
    lastT = now;
    if (!(dt > 0) || dt > 0.25) dt = 0.016;

    if (W.__noAniState) {
      if (!tOff) { idle(); tOff = 1; }
      U.on = 0;
      return;
    }
    tOff = 0;
    U.on = 1;

    S.footfallL = 0;
    S.footfallR = 0;
    S.switchPeak = 0;
    S.punchPeak = 0;
    S.mineHit = 0;

    try {
      if (typeof P !== 'undefined' && P) {
        if (havePos && dt > 0) {
          const dx = P.x - lastX, dz = P.z - lastZ;
          S.speed = Math.sqrt(dx * dx + dz * dz) / dt;
        } else {
          S.speed = 0;
        }
        lastX = P.x; lastZ = P.z; havePos = 1;
      }
    } catch (e) { ERR('spd', e); }

    let onG = 1, swim = 0, fly = 0;
    try { if (typeof P !== 'undefined' && P && !P.onGround) onG = 0; } catch (_) {}
    try { if (typeof swimming !== 'undefined' && swimming) swim = 1; } catch (_) {}
    try { if (typeof flying !== 'undefined' && flying) fly = 1; } catch (_) {}
    S.swimming = swim;
    try {
      const sw = W.__aniSwim;
      S.swimPhase = (sw && typeof sw.c === 'number') ? sw.c : (swim ? S.swimPhase : 0);
    } catch (_) {}

    const air = (!onG && !swim && !fly) ? 1 : 0;
    const wasAir = S.airborne;
    S.airborne = air;
    if (air) S.airTime += dt;
    else S.airTime = 0;

    let impact = 0;
    if (wasAir && !air) {
      const v = lastVy < 0 ? -lastVy : 0;
      impact = v / 10;
      try {
        const sp = W.__aniSpring;
        if (sp && typeof sp.raw === 'number' && sp.raw > impact) impact = sp.raw;
        if (sp && typeof sp.land === 'number' && sp.land > impact) impact = sp.land;
      } catch (_) {}
      if (impact > 1) impact = 1;
      S.landImpact = impact;
      const bid = underfoot();
      const p = PAY.land;
      p.blockId = bid; p.x = KPOS.x; p.y = KPOS.y; p.z = KPOS.z; p.impact = S.landImpact;
      fire('land');
    } else {
      S.landImpact = S.landImpact > 0 ? (S.landImpact - dt / 0.4) : 0;
      if (S.landImpact < 0) S.landImpact = 0;
    }
    try { if (typeof P !== 'undefined' && P) lastVy = P.vy; } catch (_) {}

    try {
      if (typeof sneakHeld !== 'undefined' && sneakHeld) {
        S.crouch += (1 - S.crouch) * (dt * 8 > 1 ? 1 : dt * 8);
        if (S.crouch > 0.999) S.crouch = 1;
      } else {
        S.crouch -= S.crouch * (dt * 8 > 1 ? 1 : dt * 8);
        if (S.crouch < 0.001) S.crouch = 0;
      }
    } catch (_) {}

    let wlk = 0, ph = 0, beta = 0.6;
    try {
      const G = W.__aniGait;
      if (G) {
        if (typeof G.ph === 'number') ph = G.ph;
        if (typeof G.beta === 'number') beta = G.beta;
        if (G.w) wlk = 1;
      }
    } catch (e) { ERR('gait', e); }
    const TAU = 6.283185307179586;
    const uL = (((ph + 3.141592653589793) / TAU) % 1 + 1) % 1;
    const uR = ((ph / TAU) % 1 + 1) % 1;
    S.stridePhase = uL;
    if (onG && !swim && wlk) {
      S.footDownL = uL < beta ? 1 : 0;
      S.footDownR = uR < beta ? 1 : 0;
      if ((prevUL >= beta && uL < beta) || (prevUL > 0.8 && uL < 0.2 && uL < beta)) S.footfallL = 1;
      if ((prevUR >= beta && uR < beta) || (prevUR > 0.8 && uR < 0.2 && uR < beta)) S.footfallR = 1;
    } else if (onG && !swim) {
      S.footDownL = 1; S.footDownR = 1;
    } else {
      S.footDownL = 0; S.footDownR = 0;
    }
    prevUL = uL; prevUR = uR;
    if (S.footfallL || S.footfallR) {
      const bid = underfoot();
      const p = PAY.footstep;
      p.blockId = bid; p.x = KPOS.x; p.y = KPOS.y; p.z = KPOS.z;
      p.foot = S.footfallL ? 1 : 0;
      p.speed = S.speed;
      p.wet = isWet(bid);
      fire('footstep');
    }

    S.heldKind = heldKind();
    S.aiming = 0;
    try { if (typeof isAds === 'function' && isAds()) S.aiming = 1; } catch (_) {}
    try { if (!S.aiming && W.__vm && W.__vm.k > 0.05) S.aiming = 1; } catch (_) {}

    let sprint = 0;
    try { if (typeof sprinting !== 'undefined' && sprinting) sprint = 1; } catch (_) {}
    if (sprint) {
      S.sprintFatigue += dt / 3;
      if (S.sprintFatigue > 1) S.sprintFatigue = 1;
    } else {
      S.sprintFatigue -= dt / 6;
      if (S.sprintFatigue < 0) S.sprintFatigue = 0;
    }

    try {
      if (typeof hp === 'number') {
        if (lastHp >= 0 && hp < lastHp) S.hurt = 1;
        lastHp = hp;
      }
    } catch (_) {}
    try { if (W.__aniHurt && W.__aniHurt.on) S.hurt = S.hurt > 1 ? S.hurt : 1; } catch (_) {}
    S.hurt -= dt / 0.5;
    if (S.hurt < 0) S.hurt = 0;

    S.dead = 0;
    try { if (typeof dead !== 'undefined' && dead) S.dead = 1; else if (typeof hp === 'number' && hp <= 0) S.dead = 1; } catch (_) {}

    try {
      if (haveSel && typeof selId !== 'undefined' && selId !== lastSel) S.switchPeak = 1;
      if (typeof selId !== 'undefined') { lastSel = selId; haveSel = 1; }
      const sw = W.__aniSwitch;
      if (sw && typeof sw.swaps === 'number') {
        if (lastSwaps >= 0 && sw.swaps > lastSwaps) S.switchPeak = 1;
        lastSwaps = sw.swaps;
      }
    } catch (e) { ERR('sw', e); }

    try {
      const pu = W.__aniPunch;
      if (pu) {
        if (typeof pu.n === 'number') {
          if (lastPunchN >= 0 && pu.n > lastPunchN) S.punchPeak = 1;
          lastPunchN = pu.n;
        }
        if (pu.on && !lastPunchOn) S.punchPeak = 1;
        lastPunchOn = pu.on ? 1 : 0;
      }
    } catch (e) { ERR('pu', e); }

    try {
      let st = -1, mk = '';
      if (typeof mine !== 'undefined' && mine && mine.key) {
        mk = mine.key;
        if (typeof crackMat !== 'undefined' && crackMat && crackMat.map && typeof crackTex !== 'undefined' && crackTex) {
          for (let i = 0; i < 8; i++) if (crackTex[i] === crackMat.map) { st = i; break; }
        }
      }
      if (mk && mk === lastMk && st > lastSt && st >= 0) {
        S.mineHit = 1;
        const bid = underfoot();
        const h = PAY.mineHit;
        let x = KPOS.x, y = KPOS.y, z = KPOS.z, id = bid;
        try {
          if (typeof crackMesh !== 'undefined' && crackMesh && crackMesh.position) {
            x = Math.floor(crackMesh.position.x);
            y = Math.floor(crackMesh.position.y);
            z = Math.floor(crackMesh.position.z);
            if (typeof getB === 'function') id = getB(x, y, z) | 0;
          }
        } catch (_) {}
        h.blockId = id; h.x = x; h.y = y; h.z = z; h.nx = 0; h.ny = 1; h.nz = 0; h.stage = st;
        h.tool = 0;
        try { if (typeof selId !== 'undefined') h.tool = selId; } catch (_) {}
        fire('mineHit');
      }
      lastMk = mk; lastSt = st;
    } catch (e) { ERR('mine', e); }

    S.fp = 0;
    try { if (typeof camMode !== 'undefined' && camMode === 0) S.fp = 1; } catch (_) {}
  }

  function tick() {
    if (prevObr) { try { prevObr.apply(this, arguments); } catch (e) { ERR('prev', e); } }
    try { step(); } catch (e) { ERR('step', e); }
  }
  tick.__aniState = 1;

  function hookObr() {
    try {
      if (typeof scene === 'undefined' || !scene) return;
      const cur = scene.onBeforeRender;
      // Already our wrapper (or a tagged copy): do not wrap again.
      if (cur === tick || (cur && cur.__aniState)) return;
      // v1.2.251 (Modelz, off: window.__noObrFix1251): once tick is installed, a later
      // wrapper that chains to tick (e.g. GLX-RAIN1500) must not be re-captured as
      // prevObr: that dropped the original chain (pilot syncAll, so the player model
      // stopped posing and stayed on the far LOD) and made tick call itself until
      // the stack ran out.
      if (tickInstalled && !window.__noObrFix1251) return;
      // Idempotent even when that flag is set: never wrap a hook that already
      // contains us, and capture the original only once.
      if (tickInstalled) return;
      if (cur && cur !== tick) prevObr = cur;
      scene.onBeforeRender = tick;
      tickInstalled = 1;
    } catch (e) { ERR('hook', e); }
  }

  function hookRender() {
    if (hookedRd) { hookObr(); return; }
    try {
      if (typeof renderer === 'undefined' || !renderer || typeof renderer.render !== 'function') return;
      if (renderer.render.__aniState) { hookedRd = 1; hookObr(); return; }
      const orig = renderer.render;
      const wr = function () {
        hookObr();
        return orig.apply(this, arguments);
      };
      wr.__aniState = 1;
      try { for (const k in orig) wr[k] = orig[k]; } catch (_) {}
      renderer.render = wr;
      hookedRd = 1;
      hookObr();
    } catch (e) { ERR('rd', e); }
  }

  function boot() {
    hookRender();
    wrapBreak();
    fillMaps();
    try { requestAnimationFrame(boot); } catch (_) { try { setTimeout(boot, 16); } catch (e) { ERR('raf', e); } }
  }
  try { boot(); } catch (e) { ERR('boot', e); }
})(typeof window !== 'undefined' ? window : this);
