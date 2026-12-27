
/* GLX-AIHIGHLANDER (v1.2.317, Modelz): extra player skin "AI Highlander", made from Frankie's T-pose pics with the TRELLIS
   photo-to-3D AI (assets/models/ai-highlander/ai-highlander.glb: 1 skinned mesh, 16,776 tris, 1024 JPEG, non-interleaved,
   no clips). It is skinned to the same Pilot_Humanoid joints 0-39 (same names, rest and inverse binds as the live rig), so
   the game's own bone animation drives it: the mesh is bound to the near pilot rig's bones of each player instance.
   - Never replaces the default player: OFF unless picked in Settings > Game > "Player skin" (SET.aiSkin = 1, saved),
     or ?aihl=1 (tests). Lazy: the GLB loads only when the skin is picked (or was picked last time).
   - While on (third person / armour viewer, no armour pieces on, not in the GTA lobby) the default body regions are hidden
     after the pilot's own visibility pass; first person is untouched (worldModel is hidden there, FP hands stay as they are).
     Wearing armour shows the normal model with the armour.
   - Per frame: one loop over a precomputed list of region objects (no allocations).
   - Off switches: ?noaihl=1 or window.__noAiHL = true (before load: block does nothing);
     window.__aiHLOff = true (live: back to the default model, used by the A/B perf gate). */
(function aiHighlander(W) {
  const U = W.__aiHL = {err: null, skipped: 0, state: 'idle', attached: 0, ui: 0, hooked: 0};
  try {
    if (W.__noAiHL === true || /[?&]noaihl=1/i.test(location.search)) { U.skipped = 1; return; }
    const SRC = 'assets/models/ai-highlander/ai-highlander.glb?v=1.2.317';
    const HIDE = ['visual_head_hair_eyes', 'visual_arm_slot0_hand', 'visual_arm_slot1_hand', 'visual_torso_outfit', 'visual_leg_slot0', 'visual_leg_slot1', 'visual_kilt_clothing', 'visual_sporran_clothing'];
    const force = /[?&]aihl=1/i.test(location.search);
    const picked = () => { try { return SET.aiSkin === 1; } catch (_) { return false; } };
    const active = () => W.__aiHLOff !== true && (force || picked());
    let tpl = null, loading = null;
    function prep(g) {
      let sm = null; g.scene.traverse(o => { if (!sm && o.isSkinnedMesh) sm = o; });
      if (!sm) throw Error('no skinned mesh');
      const geo = sm.geometry;
      for (const nm in geo.attributes) if (geo.attributes[nm].isInterleavedBufferAttribute) throw Error('interleaved ' + nm);
      const map = sm.material.map; if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; map.needsUpdate = true; }
      const mat = new THREE.MeshStandardMaterial({map, roughness: 0.85, metalness: 0, skinning: true});
      mat.name = 'AI_Highlander_mat';
      // same output transfer the pilot materials get (renderer outputs LinearEncoding legacy colours)
      mat.onBeforeCompile = function (shader, renderer) {
        const t = renderer.getRenderTarget ? renderer.getRenderTarget() : null, enc = t && t.texture ? t.texture.encoding : renderer.outputEncoding;
        const seam = '#include <encodings_fragment>';
        if (enc === THREE.LinearEncoding && shader.fragmentShader.includes(seam)) shader.fragmentShader = shader.fragmentShader.replace(seam, seam + '\n gl_FragColor = LinearTosRGB( gl_FragColor ); // AIHL_TRANSFER');
      };
      mat.customProgramCacheKey = () => 'aihl1317';
      return {geo, mat, names: sm.skeleton.bones.map(b => b.name), inv: sm.skeleton.boneInverses, bind: sm.bindMatrix.clone()};
    }
    function load() {
      if (tpl) return Promise.resolve(tpl); if (loading) return loading;
      U.state = 'loading';
      const P = W.__pilot1235;
      loading = (P && P.ready ? P.ready().catch(() => {}) : Promise.resolve()).then(() => new Promise((res, rej) => {
        if (!THREE.GLTFLoader) { rej(Error('no GLTFLoader')); return; }
        new THREE.GLTFLoader().load(SRC, g => { try { tpl = prep(g); U.state = 'ready'; res(tpl); } catch (e) { rej(e); } }, undefined, rej);
      })).catch(e => { U.state = 'fail'; U.err = 'load ' + String(e && e.message || e).slice(0, 160); loading = null; throw e; });
      return loading;
    }
    U.load = load;
    function attach(p) {
      const near = p.near, bones = [];
      for (const n of tpl.names) { const b = near.bones[n] || near.bones[THREE.PropertyBinding.sanitizeNodeName(n)]; if (!b) throw Error('bone missing ' + n); bones.push(b); }
      const mesh = new THREE.SkinnedMesh(tpl.geo, tpl.mat); mesh.name = 'aiHighlanderBody';
      mesh.bind(new THREE.Skeleton(bones, tpl.inv.map(m => m.clone())), tpl.bind);
      mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false;
      p.container.add(mesh);
      const regs = [];
      for (const r of [p.near, p.far]) for (const n of HIDE) { const g = r.regions[n]; if (g && g.o) regs.push(g.o); }
      p.aiHL = {mesh, regs}; U.attached++;
      return p.aiHL;
    }
    function hook() {
      const S = W.__pilot1235; if (!S || typeof S.sync !== 'function') return false;
      if (S.sync.aiHL1317) return true;
      const orig = S.sync;
      const wrapped = function (model) {
        const r = orig.apply(this, arguments);
        try {
          const p = model && model.userData && model.userData.pilot; if (!p) return r;
          const A = p.aiHL;
          if (!tpl || !active()) { if (A && A.mesh.visible) A.mesh.visible = false; return r; }
          const B = A || attach(p), e = p.equipment, show = !(e[0] || e[1] || e[2] || e[3]) && !W.__lobbyGta;
          B.mesh.visible = show;
          if (show) for (let i = 0; i < B.regs.length; i++) B.regs[i].visible = false;
        } catch (err) { if (!U.err) U.err = 'sync ' + String(err && err.message || err).slice(0, 160); }
        return r;
      };
      wrapped.aiHL1317 = true; S.sync = wrapped; U.hooked = 1; return true;
    }
    function row() {
      if (document.getElementById('aiSkinSeg')) return true;
      const C = W.__c163, pane = C && C.panes && C.panes.world;
      const d = document.createElement('div'); d.className = 'set inline'; d.dataset.k = 'aiskin';
      d.innerHTML = '<span>Player skin</span><div class="seg" id="aiSkinSeg"><button data-v="0" data-testid="settings-aiskin-0">Default</button><button data-v="1" data-testid="settings-aiskin-1">AI Highlander</button></div>';
      if (pane) pane.prepend(d); else { const a = document.getElementById('hdSeg') || document.getElementById('perfSeg'), r0 = a && a.closest('.set'); if (!r0) return false; r0.after(d); }
      d.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        try { SET.aiSkin = Number(b.dataset.v); saveSet(); } catch (_) {}
        if (SET.aiSkin === 1) load().then(() => { try { toast('AI Highlander skin on (third person: V or D-pad up)'); } catch (_) {} }).catch(() => { try { toast('AI Highlander skin failed to load'); } catch (_) {} });
        syncSettingsUI();
      }));
      const bs = syncSettingsUI; syncSettingsUI = function () { const r = bs.apply(this, arguments); try { document.querySelectorAll('#aiSkinSeg button').forEach(b => b.classList.toggle('on', Number(b.dataset.v) === (SET.aiSkin === 1 ? 1 : 0))); } catch (_) {} return r; };
      syncSettingsUI(); U.ui = 1; return true;
    }
    let tries = 0;
    (function boot() {
      let ok = true;
      try { if (!U.hooked) ok = hook() && ok; } catch (e) { U.err = 'hook ' + e; }
      try { if (!U.ui) ok = row() && ok; } catch (e) { U.err = 'ui ' + e; }
      if (U.hooked && (force || picked()) && U.state === 'idle') load().catch(() => {});
      if (!ok && ++tries < 240) setTimeout(boot, 500);
    })();
  } catch (e) { U.err = String(e && e.stack || e).slice(0, 240); }
})(typeof window !== 'undefined' ? window : this);
