
/* GLX-BOOT220 (v1.2.220): dense-world lag fixes for Glencraft.
   No pager. Off: window.__noBoot220 = 1, or ?noboot220. */
(function (WIN) {
  if (!WIN) return;
  const qp = function (k) {
    try { return new URLSearchParams(WIN.location.search).has(k); } catch (_) { return false; }
  };
  if (WIN.__noBoot220 || qp('noboot220')) { WIN.__boot220 = {off: 1}; return; }
  const U = WIN.__boot220 = {on: 1, quiet: 0, given: 0, err: null, htW: 0, htD: 0, ht: null, heavy: []};
  const ERR = function (k, e) { try { U.err = U.err || (k + ': ' + (e && e.message || e)); } catch (_) {} };
  function inGta() {
    try { const G = WIN.__gta1524; return !!(G && (G.choice === 'gta' || G.active)); } catch (_) { return false; }
  }
  function noteHeavy(n, dt) {
    try { if (U.heavy.length < 32) U.heavy.push([n, Math.round(dt)]); } catch (_) {}
  }

  /* Silence automatic grant / arrival toasts (keep real pickups and warnings). */
  const GRANT = [
    /^You start with a Purple crystal pickaxe/,
    /^A Bag of Everything is in your inventory/,
    /^You have a Golden Jetpack/,
    /^Starter chests by the spawn/,
    /: you have \d+$/,
    /^Welcome to your new world!/,
    /^Find a tree and hold MINE/,
    /^Welcome back to /,
    /^New world ready!/,
    /^Brand new world!/
  ];
  try {
    const t0 = (typeof toast === 'function') ? toast : null;
    if (t0 && !t0.__boot220) {
      const w = function (m) {
        if (typeof m === 'string' && GRANT.some(function (r) { return r.test(m); })) { U.quiet++; return; }
        return t0.apply(this, arguments);
      };
      w.__boot220 = 1;
      try { for (const k in t0) w[k] = t0[k]; } catch (_) {}
      toast = w;
      try { WIN.toast = w; } catch (_) {}
    }
  } catch (e) { ERR('toast', e); }

  /* Tools / hotbar immediately (do not wait for started). */
  function grantTools() {
    if (U.given || inGta()) return !!U.given;
    try {
      if (typeof addItem !== 'function') return false;
      const PICK = 761, JET = 291;
      try { if (typeof NAMES !== 'undefined' && NAMES[PICK] && !(typeof cnt === 'function' && cnt(PICK))) addItem(PICK, 1); } catch (_) {}
      try { if (typeof NAMES !== 'undefined' && NAMES[JET] && !(typeof cnt === 'function' && cnt(JET))) addItem(JET, 1); } catch (_) {}
      try { if (typeof prog !== 'undefined') prog.load1222 = 1; } catch (_) {}
      try { if (WIN.__inv1222) WIN.__inv1222.given = (WIN.__inv1222.given || 0) + 1; } catch (_) {}
      try { if (typeof renderHotbar === 'function') renderHotbar(); } catch (_) {}
      try { if (typeof ensureHotbar === 'function') ensureHotbar(); } catch (_) {}
      U.given = 1;
      return true;
    } catch (e) { ERR('give', e); return false; }
  }
  U.grantTools = grantTools;

  /* Force large saveWorld / rleEncode onto C59 sliced autosaveAsync.
     enterWorld's 5 s saveWorld() used the unsliced encoder because world
     is Uint16, not Uint8. */
  try {
    if (typeof rleEncode === 'function' && !rleEncode.__boot220) {
      const re0 = rleEncode;
      rleEncode = function (a) {
        const t0 = performance.now();
        try {
          if (WIN.__dimPark && a === world) return '__parked__';
          if (a && a.length > 10000000 && typeof autosaveAsync === 'function' && !WIN.__autoSave) {
            noteHeavy('rleEncode(defer)', 0);
            try { autosaveAsync(); } catch (_) {}
            return '';
          }
          return re0.apply(this, arguments);
        } finally {
          const dt = performance.now() - t0;
          if (dt > 8) noteHeavy('rleEncode', dt);
        }
      };
      rleEncode.__boot220 = 1;
    }
  } catch (e) { ERR('rle', e); }
  try {
    if (typeof saveWorld === 'function' && !saveWorld.__boot220) {
      const sw0 = saveWorld;
      saveWorld = function (quiet) {
        try {
          if (typeof world !== 'undefined' && world && world.length > 10000000 && !WIN.__autoSave && typeof autosaveAsync === 'function') {
            noteHeavy('saveWorld(async)', 0);
            try { autosaveAsync(); } catch (e) { ERR('asa', e); }
            return true;
          }
        } catch (_) {}
        const t0 = performance.now();
        const r = sw0.apply(this, arguments);
        const dt = performance.now() - t0;
        if (dt > 8) noteHeavy('saveWorld', dt);
        return r;
      };
      saveWorld.__boot220 = 1;
    }
  } catch (e) { ERR('sw', e); }

  /* scanLights: do not walk W*H*D (382M). Scan around the player within
     view distance; the 500ms enterWorld interval refreshes as you move.
     Does not change blocks. */
  try {
    if (typeof scanLights === 'function' && !scanLights.__boot220) {
      const sl0 = scanLights;
      scanLights = function () {
        try {
          if (typeof W === 'number' && W >= 1600 && typeof world !== 'undefined' && world && world.length > 10000000 && typeof lightSrc !== 'undefined' && lightSrc) {
            const t0 = performance.now();
            lightSrc.clear();
            let keep = 8;
            try { if (typeof SET !== 'undefined' && SET.rdist) keep = (SET.rdist | 0) + 2; } catch (_) {}
            if (keep < 4) keep = 4;
            const ch = (typeof CH === 'number' && CH) || 16;
            let px = 0, pz = 0;
            try { if (typeof P !== 'undefined' && P) { px = P.x | 0; pz = P.z | 0; } } catch (_) {}
            const R = keep * ch;
            const x0 = Math.max(0, px - R), x1 = Math.min(W, px + R + 1);
            const z0 = Math.max(0, pz - R), z1 = Math.min(D, pz + R + 1);
            for (let x = x0; x < x1; x++) for (let y = 0; y < H; y++) {
              const b0 = (x * H + y) * D;
              for (let z = z0; z < z1; z++) {
                const b = world[b0 + z];
                if (b === T.TORCH || b === 161 || b === 216) lightSrc.set((x * 4096 + z) * 256 + y, [x + .5, y + (b === T.TORCH ? .7 : .5), z + .5, b]);
              }
            }
            try { if (typeof farGlow !== 'undefined' && farGlow) farGlow.userData.dirty = true; } catch (_) {}
            noteHeavy('scanLights(near)', performance.now() - t0);
            return;
          }
        } catch (e) { ERR('sl', e); }
        return sl0.apply(this, arguments);
      };
      scanLights.__boot220 = 1;
      try { WIN.scanLights = scanLights; } catch (_) {}
    }
  } catch (e) { ERR('scanLights', e); }

  /* Kick grantTools as soon as inventory exists, and on enterWorld. */
  try {
    if (typeof enterWorld === 'function' && !enterWorld.__boot220) {
      const ew0 = enterWorld;
      enterWorld = function () {
        try { grantTools(); } catch (_) {}
        const r = ew0.apply(this, arguments);
        try { grantTools(); } catch (_) {}
        return r;
      };
      enterWorld.__boot220 = 1;
      try { WIN.enterWorld = enterWorld; } catch (_) {}
    }
  } catch (e) { ERR('ew', e); }

  let _gN = 0;
  const tickGive = function () {
    if (U.given || inGta() || _gN++ > 240) return;
    try { if (grantTools()) return; } catch (_) {}
    try { WIN.setTimeout(tickGive, 250); } catch (_) { setTimeout(tickGive, 250); }
  };
  try { tickGive(); } catch (_) {}
})(typeof window !== 'undefined' ? window : this);
