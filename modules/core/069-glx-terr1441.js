
/* GLX-TERR1441 (v1.2.164): phone/TV Low view-distance default.
   Established voxel-engine approach (Minecraft Bedrock quality tiers, Sodium-style fog occlusion):
   shorten render distance and pull fog in so it fully hides a chunk before it is culled, avoiding pop-in.
   Stream radius already follows fog/view distance (c79: vf/CH+0.5). Hidden-face, cave and frustum culling stay as they are.
   Does not touch grass (GLX-GRASS1458), cave shape, the UK map, biomes, or world saves.
   Off switch: window.__noTerr1441 = 1 before load, or ?noterr1441. Old defaults are kept when the flag is on. */
(function terr1441(WIN) {
  const off = () => !!(WIN.__noTerr1441 || /[?&]noterr1441\b/.test((WIN.location && WIN.location.search) || ''));
  const ua = (WIN.navigator && WIN.navigator.userAgent) || '';
  const lowDev = (typeof touchMode !== 'undefined' && touchMode) ||
    /Android|iPhone|iPad|Mobile|SMART-TV|SmartTV|TV Safari|CrKey|AFT|BRAVIA|WebOS|webOS|Tizen|AppleTV|Cutt|Roku|HbbTV|PlayStation|Xbox/i.test(ua);
  const LOW_RD = 3; /* 48 blocks; the existing slider minimum */
  const U = WIN.__terr1441 = {on: off() ? 0 : 1, lowDev: !!lowDev, lowRd: LOW_RD, applied: 0, migrated: 0, err: null};
  if (off()) { U.on = 0; return; }

  /* One-time: if this is a phone or TV still on the stock render distance (4 on touch, 8 otherwise)
     and the player has not picked a graphics preset, drop to Low. A later slider change is kept. */
  try {
    if (lowDev && typeof SET !== 'undefined') {
      let marked = false, pickedQ = null, savedRd = null;
      try { marked = !!WIN.localStorage.getItem('glen_terr1441'); } catch (_) {}
      try { pickedQ = WIN.localStorage.getItem('glen_q'); } catch (_) {}
      try {
        const raw = JSON.parse(WIN.localStorage.getItem('glen_set') || '{}');
        if (raw && typeof raw.rdist === 'number') savedRd = raw.rdist;
      } catch (_) {}
      if (!marked && !pickedQ) {
        const cur = (typeof SET.rdist === 'number') ? SET.rdist : savedRd;
        if (cur == null || cur === 4 || cur === 8) {
          SET.rdist = LOW_RD;
          U.migrated = 1;
          U.applied = 1;
          try { WIN.localStorage.setItem('glen_terr1441', '1'); } catch (_) {}
          try { if (typeof saveSet === 'function') saveSet(); } catch (_) {}
        } else {
          try { WIN.localStorage.setItem('glen_terr1441', '1'); } catch (_) {}
        }
      }
    }
  } catch (e) { if (!U.err) U.err = 'rd ' + String(e && e.message || e); }

  /* Surface fog only: keep the c70 contract (fog hides a chunk before it is culled).
     Never override GLX-CV1417, which must keep a faint tint and no fog wall in caves. */
  try {
    if (typeof updateSky === 'function') {
      const prev = updateSky;
      updateSky = function () {
        const r = prev.apply(this, arguments);
        try {
          if (off()) return r;
          const cv = WIN.__cv1417;
          if (cv && typeof cv.owns === 'function' && cv.owns()) return r;
          if (typeof DIM !== 'undefined' && DIM.cur) return r;
          if (!(typeof W === 'number' && W > 80) || !scene || !scene.fog) return r;
          const n = (typeof SET !== 'undefined' && typeof SET.rdist === 'number') ? SET.rdist : LOW_RD;
          const vf = Math.max(3, Math.min(16, n)) * 16;
          const cap = vf - 4;
          if (scene.fog.far > cap) scene.fog.far = cap;
          if (scene.fog.near > scene.fog.far * 0.5) scene.fog.near = scene.fog.far * 0.5;
          if (scene.fog.near < scene.fog.far * 0.3) scene.fog.near = scene.fog.far * 0.3;
        } catch (e) { if (!U.err) U.err = 'fog ' + String(e && e.message || e); }
        return r;
      };
    }
  } catch (e) { if (!U.err) U.err = 'wrap ' + String(e && e.message || e); }
})(typeof window !== 'undefined' ? window : this);
