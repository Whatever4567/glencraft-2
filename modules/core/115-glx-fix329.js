
/* ===================== GLX-FIX329 (v1.2.329):
   1) TARDIS doorway pass-through + hide center vertical divider when doors open (?noTardisFix329=1)
   2) TARDIS interior lights culled when outside with doors shut (?noTardisFix329=1)
   3) Cave terrain + mob loading smoothness: earlier surface occlusion at P.y < -14 with solid roof (?noCaveFix329=1)
   4) Mob spawning reliability: deep-cave + 2-block-headroom findCaveSpot, unstuck/far-mob cap cleanup,
      and gentle deep-cave spawn assist (?noMobFix329=1)
   Old code untouched; nothing deleted. Castles untouched. ===================== */
(function fix329(WIN) {
  'use strict';
  const U = WIN.__glxFix329 = {
    on: 1, err: null, ver: '1.2.329',
    tardisOff: 0, caveOff: 0, mobOff: 0,
    divHidden: 0, walkIns: 0, walkOuts: 0,
    caveOccluded: 0, unstuck: 0, farCleared: 0, deepCaveSpawns: 0
  };
  const ERR = (w, e) => { if (!U.err) U.err = w + ': ' + String((e && (e.stack || e.message)) || e).slice(0, 240); };
  try {
    const q = (typeof location !== 'undefined' && location.search) || '';
    if (/[?&]noTardisFix329=1(?:&|$)/i.test(q)) WIN.__noTardisFix329 = 1;
    if (/[?&]noCaveFix329=1(?:&|$)/i.test(q)) WIN.__noCaveFix329 = 1;
    if (/[?&]noMobFix329=1(?:&|$)/i.test(q)) WIN.__noMobFix329 = 1;
    U.tardisOff = WIN.__noTardisFix329 ? 1 : 0;
    U.caveOff = WIN.__noCaveFix329 ? 1 : 0;
    U.mobOff = WIN.__noMobFix329 ? 1 : 0;

    function findDivider(T61) {
      if (!T61) return null;
      if (T61._div) return T61._div;
      const shell = T61._shell || (T61.leafL && T61.leafL.parent);
      if (!shell) return null;
      let found = null;
      shell.traverse(o => {
        if (found || !o.isMesh || !o.geometry) return;
        let p = o; while (p) { if (p === T61.leafL || p === T61.leafR) return; p = p.parent; }
        if (o.name === 'doorDivider1261' || (o.userData && o.userData.doorDivider1261)) { found = o; return; }
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        if (!bb) return;
        const w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
        if (w < 0.14 && h > 1.4 && Math.abs(o.position.x) < 0.08 && o.position.z > 0.35) found = o;
      });
      if (found) T61._div = found;
      return found;
    }

    function syncTardisVisuals() {
      if (WIN.__noTardisFix329) return;
      try {
        const T = WIN.__tbox, T60 = WIN.__tbox1260, T61 = WIN.__tbox1261;
        if (!T || !T.S || !T.S.on) return;
        const openAny = ((T60 && ((T60.left || 0) > 0.05 || (T60.right || 0) > 0.05)) || (T.door || 0) > 0.05);
        const div = findDivider(T61);
        if (div) {
          const wantVis = !openAny;
          if (div.visible !== wantVis) { div.visible = wantVis; if (!wantVis) U.divHidden++; }
        }
        if (T61 && Array.isArray(T61._roomLights)) {
          const lit = !!(T.inside || T.camIn || openAny);
          for (const l of T61._roomLights) if (l && l.visible !== lit) l.visible = lit;
        }
      } catch (e) { ERR('tvis', e); }
    }

    function installTardisWalk() {
      if (WIN.__noTardisFix329 || typeof updatePlayer !== 'function' || updatePlayer.__fix329) return;
      const up0 = updatePlayer;
      const wrapped = function (dt) {
        let pre = null;
        const T = WIN.__tbox, T60 = WIN.__tbox1260;
        if (!WIN.__noTardisFix329 && T && T.S && T.S.on && typeof P !== 'undefined' && !(typeof DIM !== 'undefined' && DIM.cur)) {
          const S = T.S, HW = T.HW || 0.85, DW = T.DW || 0.5, fz = S.z + HW;
          const openAny = (T60 && ((T60.left || 0) > 0.5 || (T60.right || 0) > 0.5)) || (T.door || 0) > 0.5;
          const F = WIN.__tbox3 || T.F;
          const pil = !!(F && F.pilot);
          if (openAny && !pil && Math.abs(P.x - S.x) < DW + 0.22 && Math.abs(P.y - S.y) < 1.1 && P.z > fz - 1.2 && P.z < fz + 1.35) {
            pre = { x: P.x, y: P.y, z: P.z, inside: !!T.inside, fz, S, DW };
          }
        }
        const r = up0.apply(this, arguments);
        try {
          syncTardisVisuals();
          if (pre && !WIN.__noTardisFix329) {
            const fz = pre.fz, S = pre.S, DW = pre.DW;
            const dx = P.x - S.x;
            if (!pre.inside) {
              const intentZ = pre.z;
              if (Math.abs(dx) < DW + 0.14 && intentZ < fz + 0.36 && P.z >= fz + 0.28) {
                P.z = intentZ;
              }
              if (Math.abs(P.x - S.x) < DW + 0.14 && P.z < fz - 0.01 && Math.abs(P.y - S.y) < 1.1) {
                T.inside = true;
                U.walkIns++;
              }
            } else {
              if (Math.abs(dx) < DW + 0.14 && P.z > fz + 0.10) {
                T.inside = false;
                U.walkOuts++;
              }
            }
          }
        } catch (e) { ERR('twalk', e); }
        return r;
      };
      wrapped.__fix329 = 1;
      updatePlayer = wrapped;
      try { WIN.updatePlayer = wrapped; } catch (_) {}
    }

    function installTardisSolid() {
      if (WIN.__noTardisFix329 || typeof solid !== 'function' || solid.__fix329) return;
      const so0 = solid;
      const wrapped = function (x, y, z) {
        if (!WIN.__noTardisFix329) {
          const T = WIN.__tbox, T60 = WIN.__tbox1260;
          if (T && T.S && T.S.on && !T.__raw) {
            const openAny = (T60 && ((T60.left || 0) > 0.5 || (T60.right || 0) > 0.5)) || (T.door || 0) > 0.5;
            if (openAny) {
              const S = T.S, HW = T.HW || 0.85, DW = T.DW || 0.5, fz = S.z + HW;
              const wx = x + 0.5, wz = z + 0.5;
              if (Math.abs(wx - S.x) < DW + 0.25 && wz > fz - 0.85 && wz < fz + 0.85) {
                const fy = Math.floor(S.y + 0.01);
                if (y >= fy && y < fy + 3) return false;
              }
            }
          }
        }
        return so0.apply(this, arguments);
      };
      wrapped.__fix329 = 1;
      solid = wrapped;
      try { WIN.solid = wrapped; } catch (_) {}
    }

    let savedBgVis = null;
    function hasRoofAbove(px, pz) {
      try {
        if (typeof world === 'undefined' || !world || typeof W !== 'number' || typeof H !== 'number' || typeof D !== 'number') return false;
        const x = Math.floor(px), z = Math.floor(pz);
        if (x < 0 || z < 0 || x >= W || z >= D) return false;
        let solidN = 0;
        const base = x * H * D + z;
        for (let y = 0; y < Math.min(H, 48); y++) {
          const b = world[base + y * D];
          if (b && b !== T.WATER && b !== T.LAVA) { if (++solidN >= 3) return true; }
        }
        return false;
      } catch (_) { return false; }
    }

    function tickCaveOcclusion() {
      if (WIN.__noCaveFix329) return;
      try {
        const active = (typeof started !== 'undefined' && started && !(typeof DIM !== 'undefined' && DIM.cur) && typeof P !== 'undefined');
        const inTardis = !!(WIN.__tbox && WIN.__tbox.inside);
        const deepCave = active && !inTardis && P.y < -14 && hasRoofAbove(P.x, P.z);
        if (deepCave) {
          if (typeof blockGroup !== 'undefined' && blockGroup && blockGroup.visible) {
            savedBgVis = true;
            blockGroup.visible = false;
          }
          U.caveOccluded = 1;
        } else if (savedBgVis !== null) {
          if (typeof blockGroup !== 'undefined' && blockGroup && P.y >= -52) {
            blockGroup.visible = savedBgVis;
          }
          savedBgVis = null;
          U.caveOccluded = 0;
        }
      } catch (e) { ERR('caveOcc', e); }
    }

    function installMobFixes() {
      if (WIN.__noMobFix329) return;
      try {
        if (typeof findCaveSpot === 'function' && !findCaveSpot.__fix329) {
          const fc0 = findCaveSpot;
          const wrapped = function () {
            if (WIN.__noMobFix329) return fc0.apply(this, arguments);
            try {
              if (typeof P === 'undefined' || typeof getB !== 'function' || typeof solid !== 'function') return fc0.apply(this, arguments);
              const minY = P.y < 2 ? Math.floor(P.y) - 6 : 2;
              const maxY = P.y < 2 ? Math.floor(P.y) + 6 : Math.min((typeof BASE === 'number' ? BASE : 32) + 6, Math.floor(P.y) + 6);
              for (let t = 0; t < 80; t++) {
                const a = Math.random() * 6.283, r = 8 + Math.random() * 16;
                const x = Math.floor(P.x + Math.sin(a) * r), z = Math.floor(P.z + Math.cos(a) * r);
                if (typeof W === 'number' && typeof D === 'number' && (x < 2 || z < 2 || x >= W - 2 || z >= D - 2)) continue;
                for (let y = maxY; y >= minY; y--) {
                  if (y < -58) break;
                  const b0 = getB(x, y, z), b1 = getB(x, y + 1, z);
                  if (b0 === T.AIR && b1 === T.AIR && solid(x, y - 1, z)) {
                    if (y < 0 || typeof skyOpen !== 'function' || !skyOpen(x, y, z)) {
                      return [x + 0.5, y, z + 0.5];
                    }
                  }
                }
              }
            } catch (e) { ERR('fcs', e); }
            return fc0.apply(this, arguments);
          };
          wrapped.__fix329 = 1;
          findCaveSpot = wrapped;
          try { WIN.findCaveSpot = wrapped; } catch (_) {}
        }
      } catch (e) { ERR('mobInit', e); }
    }

    function sweepMobs() {
      if (WIN.__noMobFix329) return;
      try {
        if (typeof started === 'undefined' || !started || typeof mobs === 'undefined' || !Array.isArray(mobs) || typeof P === 'undefined') return;
        if (typeof solid !== 'function' || typeof removeMob !== 'function') return;
        for (let i = mobs.length - 1; i >= 0; i--) {
          const a = mobs[i];
          if (!a || !a.g || !a.g.position || a.tamed || a.boss || a.egg || a.pet) continue;
          const p = a.g.position;
          const dx = p.x - P.x, dy = p.y - P.y, dz = p.z - P.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 72 || Math.abs(dy) > 36) {
            removeMob(a);
            U.farCleared++;
            continue;
          }
          const fx = Math.floor(p.x), fy = Math.floor(p.y + 0.25), fz = Math.floor(p.z);
          if (solid(fx, fy, fz)) {
            let rescued = false;
            for (let up = 1; up <= 3; up++) {
              if (!solid(fx, fy + up, fz) && !solid(fx, fy + up + 1, fz)) {
                p.y = fy + up; a.vy = 0; rescued = true; U.unstuck++; break;
              }
            }
            if (!rescued) { removeMob(a); U.unstuck++; }
          }
        }
        if (P.y < -2 && !(typeof DIM !== 'undefined' && DIM.cur) && performance.now() - (WIN.__lastChunkBuildMs || 0) > 250) {
          const nearCaveMobs = mobs.filter(a => a && a.g && a.g.position.y < 6 && Math.hypot(a.g.position.x - P.x, a.g.position.z - P.z) < 36).length;
          if (nearCaveMobs < 2 && typeof MOB_CAP !== 'undefined' && mobs.length < MOB_CAP.total && typeof spawnMob === 'function') {
            const sp = typeof findCaveSpot === 'function' ? findCaveSpot() : null;
            if (sp) {
              WIN.__eggSpot = [sp[0], sp[1], sp[2], Math.floor(sp[0]), Math.floor(sp[2])];
              const prevCS = WIN.__caveSpawn; WIN.__caveSpawn = sp;
              try {
                const kind = Math.random() < 0.4 ? 'spider' : (Math.random() < 0.5 ? 'zombie' : 'skeleton');
                const m = spawnMob(kind);
                if (m) { m.natural = true; m.covered = true; U.deepCaveSpawns++; }
              } finally { WIN.__eggSpot = null; WIN.__caveSpawn = prevCS; }
            }
          }
        }
      } catch (e) { ERR('sweep', e); }
    }

    function boot() {
      installTardisWalk();
      installTardisSolid();
      installMobFixes();
      syncTardisVisuals();
    }
    boot();
    setTimeout(boot, 1200);
    setTimeout(boot, 3500);
    setInterval(() => { syncTardisVisuals(); tickCaveOcclusion(); }, 180);
    setInterval(sweepMobs, 2500);
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
