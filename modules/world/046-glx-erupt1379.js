
/* GLX-ERUPT1379 (t1379 / t1388): upgrade the existing V1300 eruption in place.
   The old jet was a thin central cylinder whose height was sine-waved, so
   after the crater rose, only the middle popped up and bobbed. The same
   eruption machine is kept (rumble, sink, surge, gush, pour, flood, cool,
   downhill lava fronts, mushroom ash, WebAudio). This pass fills the whole
   crater mouth with a fountain, a molten shader, lava bombs, overflow
   streams, a shockwave, and a few cheap live-event touches.
   t1388: overflow is a thick, terrain-hugging, advancing flow (not a flat
   constant-width ribbon). window.__noErupt1379 = 1 brings back the old jet
   and the old thin ribbons. */
(function erupt1379(WIN) {
  const U = WIN.__erupt1379 = {on: 0, err: null, bombs: 0, ignite: 0, flee: 0, vibr: 0, waves: 0, why: '', ver: 2, tier: 1};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  const LOW = () => { try { return !!(WIN.touchMode || (typeof PERF !== 'undefined' && PERF) || (typeof touchMode !== 'undefined' && touchMode)); } catch (_) { return false; } };
  const HI = () => { try { return (typeof HIGH !== 'undefined' && HIGH) && !LOW(); } catch (_) { return false; } };
  const TIER = () => LOW() ? 0 : HI() ? 2 : 1;
  const SOS = 343;
  let hooked = 0, FX = null, lastPh = '', lastSi = -1, waveT = -1, boomQ = [], fov0 = 0, sky0 = null, hapT = 0, ashAcc = 0;
  const DUMMY = new THREE.Object3D();

  function lavaMat(blue) {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uTime: {value: 0}, uCool: {value: 0}, uBlue: {value: blue ? 1 : 0},
        uFlow: {value: 0.16}, fogColor: {value: new THREE.Color(0, 0, 0)}, fogNear: {value: 1}, fogFar: {value: 200}
      },
      vertexShader: [
        'varying vec2 vUv; varying float vY; varying vec3 vW;',
        'void main(){ vUv = uv; vec4 wp = vec4(position,1.0);',
        '#ifdef USE_INSTANCING',
        'wp = instanceMatrix * wp;',
        '#endif',
        'vec4 w = modelMatrix * wp; vW = w.xyz; vY = wp.y;',
        'gl_Position = projectionMatrix * modelViewMatrix * wp; }'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime,uCool,uBlue,uFlow,fogNear,fogFar; uniform vec3 fogColor;',
        'varying vec2 vUv; varying float vY; varying vec3 vW;',
        'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453); }',
        'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);',
        'return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
        'float fbm(vec2 p){ float a=0.0,b=0.5; for(int i=0;i<5;i++){ a+=b*n(p); p=p*2.07+vec2(1.7,9.2); b*=0.5; } return a; }',
        'void main(){',
        'vec2 uv = vUv * vec2(2.4, 3.2);',
        'uv.y -= uTime * uFlow; uv.x += 0.08 * sin(uv.y * 3.1 + uTime * 0.7);',
        'vec2 q = uv + 0.22 * vec2(fbm(uv + uTime * 0.05), fbm(uv + 4.1 - uTime * 0.04));',
        'float t = fbm(q); float t2 = fbm(q * 2.3 + 2.7);',
        'float temp = clamp(t * 0.7 + t2 * 0.3 + 0.12 - uCool * 0.45, 0.0, 1.0);',
        'vec3 crust = vec3(0.06, 0.04, 0.035);',
        'vec3 red = mix(vec3(0.45, 0.04, 0.01), vec3(0.15, 0.45, 0.85), uBlue);',
        'vec3 org = mix(vec3(1.0, 0.32, 0.03), vec3(0.25, 0.75, 1.0), uBlue);',
        'vec3 yel = mix(vec3(1.0, 0.82, 0.28), vec3(0.75, 0.95, 1.0), uBlue);',
        'vec3 core = mix(vec3(1.0, 0.97, 0.78), vec3(0.95, 1.0, 1.0), uBlue);',
        'vec3 col = crust;',
        'col = mix(col, red, smoothstep(0.22, 0.40, temp));',
        'col = mix(col, org, smoothstep(0.40, 0.62, temp));',
        'col = mix(col, yel, smoothstep(0.62, 0.82, temp));',
        'col = mix(col, core, smoothstep(0.82, 0.96, temp));',
        'float cr = abs(fract(t * 4.0) - 0.5);',
        'float crack = 1.0 - smoothstep(0.0, 0.035 + 0.02 * uCool, cr);',
        'col = mix(col, mix(org, yel, 0.5) * 1.15, crack * (0.35 + 0.5 * uCool));',
        'float glow = pow(max(0.0, temp - 0.3), 1.4) * (1.2 - 0.6 * uCool);',
        'col += col * glow;',
        'float depth = gl_FragCoord.z / gl_FragCoord.w;',
        'float fogF = 0.0; if (fogFar > fogNear) fogF = smoothstep(fogNear, fogFar, depth);',
        'gl_FragColor = vec4(mix(col, fogColor, fogF * 0.65), 1.0); }'
      ].join('\n'),
      side: THREE.DoubleSide, fog: false
    });
    m.userData.__e1379 = 1;
    return m;
  }

  function findGroup() {
    try { return (typeof scene !== 'undefined' && scene) ? scene.getObjectByName('v1300Volcano') : null; } catch (_) { return null; }
  }
  function parts(g) {
    const out = {jet: null, disc: null, glow: null, spray: null, ash: null};
    if (!g) return out;
    g.children.forEach(o => {
      if (o.userData && o.userData.__e1379x) return;
      if (o.isSprite && !out.glow) out.glow = o;
      else if (o.isPoints) {
        if (o.material && o.material.isShaderMaterial) out.ash = o;
        else out.spray = o;
      } else if (o.isMesh) {
        const t = o.geometry && o.geometry.type;
        if (t === 'CylinderGeometry' && !out.jet) out.jet = o;
        else if (t === 'CircleGeometry' && !out.disc) out.disc = o;
      }
    });
    return out;
  }

  function mk(g, blue) {
    const tier = TIER(), low = tier === 0;
    const NJ = low ? 5 : tier === 2 ? 11 : 8;
    const NE = low ? 80 : tier === 2 ? 180 : 130;
    const NB = low ? 14 : tier === 2 ? 28 : 20;
    const NA = low ? 50 : tier === 2 ? 110 : 80;
    const mat = lavaMat(blue), mat2 = lavaMat(blue);
    const jg = new THREE.CylinderGeometry(0.55, 1.05, 1, low ? 8 : 12, 4, true);
    jg.translate(0, 0.5, 0);
    const jets = new THREE.InstancedMesh(jg, mat, NJ);
    jets.frustumCulled = false; jets.userData.__e1379x = 1; jets.count = NJ; g.add(jets);
    const throatG = new THREE.CylinderGeometry(1, 1, 1, low ? 12 : 18, 3, true);
    throatG.translate(0, 0.5, 0);
    const throat = new THREE.Mesh(throatG, mat2);
    throat.frustumCulled = false; throat.userData.__e1379x = 1; g.add(throat);

    const ep = new Float32Array(NE * 3), ev = new Float32Array(NE * 4);
    for (let i = 0; i < NE; i++) ep[i * 3 + 1] = -999;
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    const embers = new THREE.Points(eg, new THREE.PointsMaterial({color: 0xffc060, size: low ? 1.15 : 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
    embers.frustumCulled = false; embers.userData.__e1379x = 1; g.add(embers);

    const bp = new Float32Array(NB * 3), bq = [];
    for (let i = 0; i < NB; i++) {
      bp[i * 3 + 1] = -999;
      bq.push({on: 0, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, r: 0.45});
    }
    const bg = new THREE.SphereGeometry(1, low ? 6 : 8, low ? 5 : 6);
    const bombs = new THREE.InstancedMesh(bg, mat, NB);
    bombs.frustumCulled = false; bombs.userData.__e1379x = 1; bombs.count = NB; g.add(bombs);

    const smoke = [];
    const smN = low ? 8 : 14;
    const smTex = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      q.addColorStop(0, 'rgba(40,36,34,0.7)'); q.addColorStop(0.55, 'rgba(30,28,26,0.35)'); q.addColorStop(1, 'rgba(20,20,20,0)');
      x.fillStyle = q; x.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })();
    for (let i = 0; i < smN; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: smTex, transparent: true, depthWrite: false, opacity: 0}));
      s.visible = false; s.userData.__e1379x = 1; s.userData.life = 0; g.add(s); smoke.push(s);
    }

    const glows = [];
    const nG = low ? 2 : 4;
    const gTex = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      q.addColorStop(0, 'rgba(255,230,140,0.95)'); q.addColorStop(0.35, 'rgba(255,120,20,0.45)'); q.addColorStop(1, 'rgba(255,40,0,0)');
      x.fillStyle = q; x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })();
    for (let i = 0; i < nG; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: gTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0}));
      s.userData.__e1379x = 1; g.add(s); glows.push(s);
    }

    const wave = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 48), new THREE.MeshBasicMaterial({color: 0xffd080, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
    wave.rotation.x = -Math.PI / 2; wave.visible = false; wave.userData.__e1379x = 1; g.add(wave);

    const ap = new Float32Array(NA * 3), av = new Float32Array(NA * 4);
    for (let i = 0; i < NA; i++) ap[i * 3 + 1] = -999;
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3));
    const ashFall = new THREE.Points(ag, new THREE.PointsMaterial({color: 0x3a3836, size: low ? 1.3 : 1.05, transparent: true, opacity: 0.7, depthWrite: false, fog: true}));
    ashFall.frustumCulled = false; ashFall.userData.__e1379x = 1; g.add(ashFall);

    const lights = [];
    const nL = low ? 1 : (tier === 2 ? 2 : 1);
    for (let i = 0; i < nL; i++) {
      const l = new THREE.PointLight(blue ? 0x66ccff : 0xff6a18, 0, low ? 36 : 64, 1.6);
      l.userData.__e1379x = 1; g.add(l); lights.push(l);
    }

    const hazes = [];
    if (tier >= 1) {
      const nH = tier === 2 ? 3 : 1;
      const hMat = new THREE.ShaderMaterial({
        uniforms: {uTime: {value: 0}, uAmt: {value: 0}},
        vertexShader: 'varying vec2 vUv; uniform float uTime,uAmt; void main(){ vUv=uv; vec3 p=position; p.x+=uAmt*0.18*sin(uTime*4.0+position.y*2.0); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uAmt; void main(){ float a=uAmt*0.18*(1.0-abs(vUv.y-0.5)*2.0)*smoothstep(0.0,0.2,vUv.x)*smoothstep(1.0,0.8,vUv.x); if(a<0.01)discard; gl_FragColor=vec4(1.0,0.7,0.35,a); }',
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false
      });
      for (let i = 0; i < nH; i++) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), hMat);
        pl.userData.__e1379x = 1; pl.visible = false; g.add(pl); hazes.push(pl);
      }
    }

    const nR = low ? 3 : (tier === 2 ? 6 : 4), ribbons = [], rPath = [];
    for (let i = 0; i < nR; i++) {
      const gg = new THREE.PlaneGeometry(1, 1, 1, 1);
      const mat = lavaMat(blue);
      mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
      const r = new THREE.Mesh(gg, mat);
      r.userData.__e1379x = 1; r.visible = false; r.frustumCulled = false; g.add(r);
      ribbons.push(r); rPath.push(null);
    }

    return {g, jets, NJ, throat, mat, mat2, embers, ep, ev, NE, bombs, bq, NB, smoke, glows, wave, ashFall, ap, av, NA, lights, hazes, ribbons, rPath, blue: !!blue, jet0: null, jetVis: true, discMat: null};
  }

  function haptic(ms, strong, weak) {
    const now = performance.now();
    if (now - hapT < 70) return;
    hapT = now;
    try { if (navigator.vibrate) { navigator.vibrate(ms); U.vibr++; } } catch (_) {}
    try {
      const pads = navigator.getGamepads && navigator.getGamepads();
      if (!pads) return;
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i]; if (!p) continue;
        const act = p.vibrationActuator || (p.hapticActuators && p.hapticActuators[0]);
        if (act && act.playEffect) act.playEffect('dual-rumble', {startDelay: 0, duration: ms, strongMagnitude: Math.max(0, Math.min(1, strong)), weakMagnitude: Math.max(0, Math.min(1, weak == null ? strong * 0.6 : weak))});
      }
    } catch (_) {}
  }

  function boom(delay, vol) {
    boomQ.push({t: delay, v: vol || 1});
  }

  function playBoom(v) {
    try { if (typeof sfx === 'function') sfx('boom', Math.max(0.08, Math.min(1, v))); } catch (_) {}
  }

  function surfY(x, z, hint) {
    try { if (window.__v1300 && __v1300.surf) return __v1300.surf(Math.round(x), Math.round(z), hint); } catch (_) {}
    try {
      if (typeof getB === 'function' && typeof H !== 'undefined') {
        let y = Math.min(H - 2, (hint == null ? H - 2 : hint + 8));
        for (; y > 1; y--) { if (getB(Math.floor(x), y, Math.floor(z))) return y; }
      }
    } catch (_) {}
    return 0;
  }

  function prot(x, z) {
    try {
      const V = window.__v1300, sp = V && V.spawnXZ && V.spawnXZ();
      if (sp && V.PROT_R && Math.hypot(x - sp[0], z - sp[1]) < V.PROT_R) return true;
    } catch (_) {}
    try { if (typeof placedSet !== 'undefined' && typeof idx === 'function' && typeof H !== 'undefined' && typeof D !== 'undefined') { const y = Math.max(2, surfY(x, z)); if (placedSet.has(idx(Math.floor(x), y, Math.floor(z)))) return true; } } catch (_) {}
    return false;
  }

  function punch(x, y, z) {
    if (prot(x, z)) return;
    const R = 1;
    try {
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        if (dx * dx + dz * dz > R * R) continue;
        const xx = Math.floor(x) + dx, zz = Math.floor(z) + dz, t = surfY(xx, zz, y);
        if (prot(xx, zz)) continue;
        const b = typeof getB === 'function' ? getB(xx, t, zz) : 0;
        if (!b) continue;
        if (typeof T !== 'undefined' && (b === T.WATER)) {
          try { if (typeof setB === 'function') setB(xx, t, zz, T.OBSIDIAN || T.STONE); } catch (_) {}
          continue;
        }
        if (typeof setB === 'function' && Math.random() < 0.7) {
          try { setB(xx, t, zz, (typeof T !== 'undefined' && T.MAGMA) || b); if (typeof markDirty === 'function') markDirty(xx, zz); } catch (_) {}
        }
      }
    } catch (_) {}
    try { if (typeof burst === 'function') burst(x, y + 0.6, z, 0x443830, LOW() ? 4 : 8, 0.7); } catch (_) {}
  }

  function puffSmoke(f, x, y, z) {
    const s = f.smoke.find(q => !q.visible || q.userData.life <= 0);
    if (!s) return;
    s.position.set(x, y + 0.4, z);
    s.scale.set(2.2, 2.2, 1);
    s.material.opacity = 0.7;
    s.visible = true;
    s.userData.life = 2.2 + Math.random() * 1.4;
    s.userData.vy = 0.8 + Math.random() * 0.6;
  }

  function buildPath(vx, vz, rim, ang, steps, startR) {
    const out = [];
    const R0 = startR == null ? 8 : startR;
    let x = vx + Math.sin(ang) * R0, z = vz + Math.cos(ang) * R0, y = surfY(x, z, rim);
    out.push(x, y, z);
    const step = 1;
    for (let i = 0; i < steps; i++) {
      let best = null, bh = 1e9;
      for (let k = 0; k < 8; k++) {
        const a = ang + (k - 3.5) * 0.4, nx = x + Math.sin(a) * step, nz = z + Math.cos(a) * step, t = surfY(nx, nz, y);
        const outward = Math.sin(a) * Math.sin(ang) + Math.cos(a) * Math.cos(ang);
        const h = t + (outward < 0 ? 4 : 0) + (t > y + 1.6 ? 3 : 0);
        if (h < bh) { bh = h; best = [nx, t, nz]; }
      }
      if (!best) break;
      x = best[0]; y = best[1]; z = best[2];
      out.push(x, y, z);
      if (i > 8 && y >= rim - 0.5) break;
    }
    return out;
  }

  function flowWidth(v, nearTip, low) {
    // v is 0 at the rim lip and 1 at the current leading front
    let w = 1.2 + 2.8 * Math.sin(Math.PI * Math.min(1, Math.max(0, v) * 0.94));
    if (v > 0.78) w *= 1.04 + 0.32 * Math.sin(((v - 0.78) / 0.22) * Math.PI);
    if (nearTip) w *= 0.84;
    return w * (low ? 0.85 : 1);
  }

  function flowFrac(ph, pt, DUR) {
    if (ph === 'gush') return Math.min(0.28, 0.07 + Math.max(0, pt - 2) * 0.05);
    if (ph === 'pour') return Math.min(0.62, 0.24 + pt / Math.max(8, DUR.pour || 22) * 0.5);
    if (ph === 'flood') return Math.min(1, 0.55 + pt / Math.max(40, (DUR.flood || 150) * 0.45) * 0.5);
    if (ph === 'cool') return 1;
    return 0;
  }

  function setRibbon(mesh, path, opt) {
    if (!path || path.length < 9) { mesh.visible = false; return; }
    const nAll = path.length / 3;
    const frac = Math.max(0.1, Math.min(1, opt && opt.frac != null ? opt.frac : 1));
    const n = Math.max(3, Math.min(nAll, Math.floor(nAll * frac)));
    if (n < 3) { mesh.visible = false; return; }
    const low = !!(opt && opt.low);
    const thick = (opt && opt.thick) || (low ? 0.45 : 0.62);
    const lift = 0.34;
    const col = 5, pos = [], uv = [];
    for (let i = 0; i < n; i++) {
      const x = path[i * 3], y0 = path[i * 3 + 1], z = path[i * 3 + 2];
      let tx, tz;
      if (i < n - 1) { tx = path[(i + 1) * 3] - x; tz = path[(i + 1) * 3 + 2] - z; }
      else { tx = x - path[(i - 1) * 3]; tz = z - path[(i - 1) * 3 + 2]; }
      const L = Math.hypot(tx, tz) || 1, px = -tz / L, pz = tx / L;
      const v = n > 1 ? i / (n - 1) : 0;
      const w = flowWidth(v, i >= n - 2, low);
      const xL = x - px * w, zL = z - pz * w, xR = x + px * w, zR = z + pz * w;
      const clampY = (t, y) => (t == null || t <= 1 || t < y - 6 || t > y + 5) ? y : t;
      const yL = clampY(surfY(xL, zL, y0), y0), yR = clampY(surfY(xR, zR, y0), y0);
      const yLB = yL + lift * 0.4, yRB = yR + lift * 0.4;
      const yLT = yL + lift + thick * 0.45, yRT = yR + lift + thick * 0.45;
      const yCT = Math.max(y0, (yL + yR) * 0.5) + lift + thick;
      pos.push(xL, yLB, zL, xL, yLT, zL, x, yCT, z, xR, yRT, zR, xR, yRB, zR);
      const uV = v * 5;
      uv.push(0, uV, 0.12, uV, 0.5, uV, 0.88, uV, 1, uV);
    }
    const idx = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * col, b = (i + 1) * col;
      for (let k = 0; k < col - 1; k++) {
        idx.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
      }
      idx.push(a, b, a + col - 1, b, b + col - 1, a + col - 1);
    }
    const t = (n - 1) * col;
    idx.push(t, t + 1, t + 2, t, t + 2, t + 3, t, t + 3, t + 4);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const old = mesh.geometry; mesh.geometry = geo; if (old && old !== geo) old.dispose();
    mesh.visible = true;
  }

  function restore() {
    if (!FX) return;
    const p = parts(FX.g);
    // leave jet.visible to V1300's fxFrame (already run this frame); only restore its material
    if (p.jet && FX.jet0) p.jet.material = FX.jet0;
    if (p.disc && FX.discMat) p.disc.material = FX.discMat;
    FX.g.children.forEach(o => { if (o.userData && o.userData.__e1379x) o.visible = false; });
    if (FX.lights) FX.lights.forEach(l => { l.intensity = 0; l.visible = false; });
    restoreSky(1);
    restoreFov();
    const el = document.getElementById('erupt1379-mark'); if (el) el.style.display = 'none';
    U.on = 0;
  }

  function restoreFov() {
    try { if (fov0 && typeof camera !== 'undefined' && camera && Math.abs(camera.fov - fov0) > 0.01) { camera.fov = fov0; camera.updateProjectionMatrix(); } } catch (_) {}
  }

  function saveSky() {
    if (sky0) return;
    sky0 = {};
    try { if (typeof sunL !== 'undefined' && sunL) sky0.sun = sunL.intensity; } catch (_) {}
    try { if (typeof hemi !== 'undefined' && hemi) sky0.hemi = hemi.intensity; } catch (_) {}
    try { if (typeof scene !== 'undefined' && scene && scene.fog && scene.fog.color) sky0.fog = scene.fog.color.clone(); } catch (_) {}
  }
  function restoreSky(force) {
    if (!sky0) return;
    if (!force && U.on) return;
    try { if (sky0.sun != null && typeof sunL !== 'undefined') sunL.intensity = sky0.sun; } catch (_) {}
    try { if (sky0.hemi != null && typeof hemi !== 'undefined') hemi.intensity = sky0.hemi; } catch (_) {}
    try { if (sky0.fog && scene && scene.fog) scene.fog.color.copy(sky0.fog); } catch (_) {}
  }

  function pulseMap(vx, vz, on) {
    let el = document.getElementById('erupt1379-mark');
    const M = WIN.__map1317, M7 = WIN.__map1357, open = !!(M7 && M7.open);
    if (!on || !open || !M || !M.worldToCanvas) { if (el) el.style.display = 'none'; return; }
    const q = M.worldToCanvas(vx, vz); if (!q) return;
    const ov = document.getElementById('map1357'); if (!ov) return;
    if (!el) {
      el = document.createElement('div'); el.id = 'erupt1379-mark';
      el.style.cssText = 'position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;pointer-events:none;z-index:12;background:radial-gradient(circle,#fff3a0 0%,#ff6a00 45%,rgba(255,40,0,0) 70%);box-shadow:0 0 14px 4px rgba(255,90,0,.8);';
      ov.appendChild(el);
    }
    const tw = M.tw || 746, th = M.th || 1024;
    const host = ov.querySelector('[style*="transform"]') || ov.querySelector('canvas') || ov.querySelector('img');
    const or = ov.getBoundingClientRect();
    if (host) {
      const r = host.getBoundingClientRect();
      el.style.left = (r.left - or.left + (q[0] / tw) * r.width) + 'px';
      el.style.top = (r.top - or.top + (q[1] / th) * r.height) + 'px';
    } else {
      el.style.left = (q[0] / tw * 100) + '%';
      el.style.top = (q[1] / th * 100) + '%';
    }
    const p = 0.5 + 0.5 * Math.sin(performance.now() / 200);
    el.style.display = 'block';
    el.style.transform = 'scale(' + (0.8 + 0.55 * p).toFixed(3) + ')';
    el.style.opacity = (0.7 + 0.3 * p).toFixed(3);
    U.map = [q[0], q[1]];
  }

  function envH(ph, pt, DUR) {
    if (ph === 'surge') return 0.38 * Math.pow(Math.min(1, pt / Math.max(0.2, DUR.surge || 3)), 2);
    if (ph === 'gush') {
      const up = Math.min(1, pt / 1.15);
      const peak = pt < 2.2 ? 1 + 0.28 * Math.sin(Math.min(1, pt / 0.7) * 1.57) : 1;
      return (0.58 + 0.42 * up) * peak;
    }
    if (ph === 'pour') return Math.max(0.22, 0.86 - 0.5 * pt / Math.max(0.2, DUR.pour || 22));
    if (ph === 'flood') return 0.2;
    if (ph === 'cool') return Math.max(0, 0.1 - pt * 0.002);
    return 0;
  }

  function enhance(dt) {
    if (WIN.__noErupt1379) { if (U.on) restore(); U.why = 'flag'; return; }
    const V = WIN.__v1300;
    if (!V || V.ph === 'idle' || !V.state) { if (U.on) restore(); return; }
    const st = V.state(); if (!st) { if (U.on) restore(); return; }
    const g = findGroup(); if (!g || g.visible === false) { if (U.on) restore(); return; }
    const s = V.list && V.list()[st.si], a = V.anchor && V.anchor(st.si);
    if (!s || !a) return;
    const blue = !!st.blue, ph = st.ph, pt = st.pt, DUR = V.DUR || {};
    if (!FX || FX.g !== g || FX.blue !== blue || st.si !== lastSi) {
      if (FX && FX.g && FX.g !== g) restore();
      FX = mk(g, blue);
      lastSi = st.si; lastPh = ''; waveT = -1; boomQ.length = 0;
      const p0 = parts(g);
      if (p0.jet) { FX.jet0 = p0.jet.material; FX.jetVis = p0.jet.visible; }
      if (p0.disc) FX.discMat = p0.disc.material;
    }
    const f = FX, p = parts(g), vx = a.x, vz = a.z, vy = a.vent + 1, rim = a.rim + 1;
    const cr = Math.max(s.rc || 6, (p.disc && p.disc.scale.x) || s.rc || 6);
    U.on = 1; U.tier = TIER(); U.ph = ph; U.cr = cr;
    const cool = ph === 'cool' ? Math.min(1, pt / Math.max(1, (DUR.cool || 200) * 0.6)) : (ph === 'flood' ? 0.15 : 0);
    const tNow = (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
    [f.mat, f.mat2].concat(f.ribbons.map(r => r.material)).forEach(m => {
      if (!m || !m.uniforms) return;
      m.uniforms.uTime.value = tNow;
      m.uniforms.uCool.value = cool;
      m.uniforms.uBlue.value = blue ? 1 : 0;
      m.uniforms.uFlow.value = ph === 'cool' ? 0.04 : 0.15;
      try { if (typeof scene !== 'undefined' && scene.fog) { m.uniforms.fogColor.value.copy(scene.fog.color); m.uniforms.fogNear.value = scene.fog.near || 1; m.uniforms.fogFar.value = scene.fog.far || 200; } } catch (_) {}
    });
    if (p.disc) p.disc.material = blue ? f.mat2 : f.mat;
    if (p.jet) p.jet.visible = false;

    const JMAX = (s.k === 'S' ? 54 : 36) * (LOW() ? 0.78 : 1);
    const eh = envH(ph, pt, DUR);
    const jh = JMAX * eh;
    U.jh = +jh.toFixed(2);
    const throatH = eh > 0 ? Math.max(2.2, Math.min(cr * 0.55, 5 + eh * 4)) : 0.1;
    f.throat.visible = eh > 0.02;
    f.throat.position.set(vx, (p.disc ? p.disc.position.y : vy) - 0.15, vz);
    f.throat.scale.set(cr * 0.92, throatH, cr * 0.92);

    for (let i = 0; i < f.NJ; i++) {
      const ang = i * 2.39996 + (s.i || 0), rr = Math.sqrt((i + 0.5) / f.NJ) * cr * 0.78;
      const ht = jh * (0.72 + 0.28 * Math.abs(Math.sin(tNow * (1.7 + i * 0.31) + i * 1.3)));
      DUMMY.position.set(vx + Math.sin(ang) * rr, (p.disc ? p.disc.position.y : vy) - 0.15, vz + Math.cos(ang) * rr);
      const rad = Math.max(1.1, cr * 0.18) * (0.85 + 0.2 * ((i * 3) % 5) / 5);
      DUMMY.scale.set(rad, Math.max(0.4, ht), rad);
      DUMMY.rotation.set(0, ang, 0);
      DUMMY.updateMatrix();
      f.jets.setMatrixAt(i, DUMMY.matrix);
    }
    f.jets.instanceMatrix.needsUpdate = true;
    f.jets.visible = eh > 0.04;

    const dP = (typeof P !== 'undefined') ? Math.hypot(P.x - vx, P.z - vz) : 80;
    const near = Math.max(0, 1 - dP / 220);

    if (f.glows) {
      f.glows.forEach((s, i) => {
        const on = eh > 0 || ph === 'rumble' || ph === 'pause' || ph === 'sink';
        s.visible = on;
        const gy = (p.disc ? p.disc.position.y : vy) + (i === 0 ? 2 : 4 + jh * (0.35 + 0.25 * i));
        s.position.set(vx, gy, vz);
        const gs = (10 + jh * 0.45 + i * 3) * (ph === 'cool' ? Math.max(0.2, 1 - pt * 0.01) : 1);
        s.scale.set(gs, gs * 1.15, 1);
        s.material.opacity = (ph === 'rumble' ? 0.25 * pt / Math.max(0.2, DUR.rumble || 4) : ph === 'cool' ? Math.max(0, 0.45 - pt * 0.004) : 0.4 + 0.12 * Math.sin(tNow * 5 + i)) * (blue ? 0.9 : 1);
        s.material.color.setHex(blue ? 0x80e0ff : 0xffb060);
      });
    }

    const wantBomb = (ph === 'gush' || ph === 'pour' || (ph === 'surge' && pt > (DUR.surge || 3) * 0.5)) ? (LOW() ? 3.2 : 6.5) * (ph === 'gush' && pt < 3 ? 1.8 : 1) : 0;
    f.bombAcc = (f.bombAcc || 0) + dt * wantBomb;
    for (let i = 0; i < f.NB; i++) {
      const b = f.bq[i];
      if (b.on) {
        b.vy -= 22 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
        const ground = surfY(b.x, b.z, b.y) + 0.4;
        if (b.y <= ground || b.life <= 0) {
          const land = b.y <= ground + 0.6;
          const lx = b.x, ly = ground, lz = b.z;
          b.on = 0; b.y = -999;
          if (land) {
            puffSmoke(f, lx, ly, lz);
            punch(lx, ly, lz);
            if (U.ignite < (LOW() ? 10 : 20) && window.__c237 && __c237.ignite && Math.random() < 0.55) {
              try { if (__c237.ignite(lx, ly + 0.6, lz)) U.ignite++; } catch (_) {}
            }
            try { const wet = typeof getB === 'function' && typeof T !== 'undefined' && getB(Math.floor(lx), Math.floor(ly), Math.floor(lz)) === T.WATER; if (wet && typeof burst === 'function') burst(lx, ly + 1, lz, 0xdddddd, LOW() ? 5 : 9, 0.9); } catch (_) {}
          }
        }
      } else if (f.bombAcc >= 1) {
        f.bombAcc -= 1;
        const ang = Math.random() * 6.283, sp = 7 + Math.random() * 11, up = 16 + Math.random() * 14 + eh * 8;
        b.on = 1; b.x = vx + Math.sin(ang) * Math.random() * cr * 0.7;
        b.y = (p.disc ? p.disc.position.y : vy) + jh * (0.55 + Math.random() * 0.4);
        b.z = vz + Math.cos(ang) * Math.random() * cr * 0.7;
        b.vx = Math.sin(ang) * sp; b.vz = Math.cos(ang) * sp; b.vy = up; b.life = 4.5; b.r = 0.35 + Math.random() * 0.4;
        U.bombs++;
      }
      if (b.on) {
        DUMMY.position.set(b.x, b.y, b.z); DUMMY.scale.set(b.r, b.r, b.r); DUMMY.rotation.set(0, 0, 0); DUMMY.updateMatrix();
        f.bombs.setMatrixAt(i, DUMMY.matrix);
      } else {
        DUMMY.position.set(0, -999, 0); DUMMY.scale.set(0.01, 0.01, 0.01); DUMMY.updateMatrix();
        f.bombs.setMatrixAt(i, DUMMY.matrix);
      }
    }
    f.bombs.instanceMatrix.needsUpdate = true;

    const er = (ph === 'gush' ? 28 : ph === 'pour' ? 16 : ph === 'surge' ? 10 : ph === 'flood' ? 6 : 0) * (LOW() ? 0.6 : 1);
    for (let i = 0; i < f.NE; i++) {
      const o = i * 3, v = i * 4;
      if (f.ev[v + 3] > 0) {
        f.ev[v + 3] -= dt; f.ev[v + 1] -= 16 * dt;
        f.ep[o] += f.ev[v] * dt; f.ep[o + 1] += f.ev[v + 1] * dt; f.ep[o + 2] += f.ev[v + 2] * dt;
        if (f.ev[v + 3] <= 0 || f.ep[o + 1] < vy - 2) { f.ev[v + 3] = 0; f.ep[o + 1] = -999; }
      } else if (er && Math.random() < dt * er / 8) {
        const ang = Math.random() * 6.283, rr = Math.random() * cr * 0.95;
        f.ep[o] = vx + Math.sin(ang) * rr;
        f.ep[o + 1] = (p.disc ? p.disc.position.y : vy) + jh * (0.3 + Math.random() * 0.7);
        f.ep[o + 2] = vz + Math.cos(ang) * rr;
        const out = 2 + Math.random() * 7;
        f.ev[v] = Math.sin(ang) * out; f.ev[v + 1] = 8 + Math.random() * 16; f.ev[v + 2] = Math.cos(ang) * out;
        f.ev[v + 3] = 0.9 + Math.random() * 1.5;
      }
    }
    f.embers.material.color.setHex(blue ? 0x70e0ff : 0xffc060);
    f.embers.geometry.attributes.position.needsUpdate = true;

    f.smoke.forEach(s => {
      if (!s.visible) return;
      s.userData.life -= dt;
      s.position.y += (s.userData.vy || 0.8) * dt;
      s.scale.x += dt * 1.1; s.scale.y += dt * 1.1;
      s.material.opacity = Math.max(0, s.userData.life / 2.2) * 0.65;
      if (s.userData.life <= 0) s.visible = false;
    });

    if (ph !== lastPh) {
      if (ph === 'gush') {
        waveT = 0; U.waves++;
        boom(dP / SOS, Math.max(0.25, 0.95 * near + 0.2));
        haptic(40, 0.25 * near, 0.2);
      }
      if (ph === 'rumble') haptic(30, 0.12 * near, 0.15);
      lastPh = ph;
    }
    if (waveT >= 0 && (ph === 'gush' || ph === 'pour' || ph === 'flood')) {
      waveT += dt;
      const rad = Math.max(2, SOS * waveT);
      f.wave.visible = true;
      f.wave.position.set(vx, rim + 0.4, vz);
      f.wave.scale.set(rad, rad, 1);
      f.wave.material.opacity = Math.max(0, 0.55 - waveT * 0.45) * (blue ? 0.7 : 1);
      f.wave.material.color.setHex(blue ? 0x90e8ff : 0xffe0a0);
      if (!f.hit && dP <= rad + 2) {
        f.hit = 1;
        try { if (typeof shake === 'function') shake(0.45, 0.07 + 0.12 * near); } catch (_) {}
        haptic(Math.round(80 + 140 * near), 0.35 + 0.55 * near, 0.25 + 0.4 * near);
      }
      if (waveT > 1.6) { f.wave.visible = false; }
    } else if (ph !== 'gush' && ph !== 'pour') { f.wave.visible = false; }

    for (let i = boomQ.length - 1; i >= 0; i--) {
      boomQ[i].t -= dt;
      if (boomQ[i].t <= 0) { playBoom(boomQ[i].v); boomQ.splice(i, 1); }
    }
    if ((ph === 'rumble' || ph === 'gush' || ph === 'surge') && near > 0.15) {
      if (Math.random() < dt * (ph === 'gush' ? 3 : 1.4)) haptic(ph === 'gush' ? 25 : 18, 0.1 + 0.25 * near * (ph === 'gush' ? 1 : 0.5), 0.2);
    }
    if (ph === 'gush' && near > 0.2) {
      try { if (typeof shake === 'function') shake(0.2, 0.05 + 0.1 * near); } catch (_) {}
    }

    const ashOn = (ph === 'gush' || ph === 'pour' || ph === 'flood' || ph === 'cool') && dP < 240;
    const aRate = ashOn ? (ph === 'gush' ? 22 : ph === 'pour' ? 16 : ph === 'flood' ? 10 : 5) * (LOW() ? 0.6 : 1) * (0.4 + 0.6 * near) : 0;
    ashAcc += dt * aRate;
    try {
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      for (let i = 0; i < f.NA; i++) {
        const o = i * 3;
        if (f.av[o + 3] > 0) {
          f.av[o + 3] -= dt;
          f.ap[o] += f.av[o] * dt; f.ap[o + 1] += f.av[o + 1] * dt; f.ap[o + 2] += f.av[o + 2] * dt;
          if (f.av[o + 3] <= 0 || f.ap[o + 1] < cy - 8) { f.av[o + 3] = 0; f.ap[o + 1] = -999; }
        } else if (ashAcc >= 1) {
          ashAcc -= 1;
          f.ap[o] = cx + (Math.random() - 0.5) * 36;
          f.ap[o + 1] = cy + 8 + Math.random() * 14;
          f.ap[o + 2] = cz + (Math.random() - 0.5) * 36;
          f.av[o] = (typeof weather !== 'undefined' && weather.wind || 0.3) * 1.6 + (Math.random() - 0.5);
          f.av[o + 1] = -(1.6 + Math.random() * 2.2);
          f.av[o + 2] = (Math.random() - 0.5) * 0.8;
          f.av[o + 3] = 4 + Math.random() * 5;
        }
      }
      if (ashAcc > 4) ashAcc = 4;
      f.ashFall.geometry.attributes.position.needsUpdate = true;
      f.ashFall.visible = ashOn;
    } catch (_) {}

    if (f.lights) {
      const onL = eh > 0 || ph === 'rumble' || ph === 'pause' || ph === 'sink';
      f.lights.forEach((l, i) => {
        l.visible = onL;
        l.color.setHex(blue ? 0x66ccff : 0xff6a18);
        const flick = 0.85 + 0.15 * Math.sin(tNow * 11 + i * 2) + 0.08 * Math.sin(tNow * 27);
        l.intensity = onL ? (ph === 'cool' ? Math.max(0, 1.6 - pt * 0.02) : (2.2 + eh * 3.4) * flick * (0.45 + 0.55 * near)) : 0;
        l.position.set(i ? vx + 6 : vx, (p.disc ? p.disc.position.y : vy) + 3 + jh * 0.2, i ? vz - 5 : vz);
      });
    }

    if (f.hazes && f.hazes.length) {
      const amt = eh * near * (LOW() ? 0.4 : 1);
      f.hazes.forEach((h, i) => {
        h.visible = amt > 0.05 && TIER() >= 1;
        if (!h.visible) return;
        h.position.set(vx, rim + 6 + i * 7, vz);
        h.lookAt(camera.position);
        if (h.material.uniforms) { h.material.uniforms.uTime.value = tNow; h.material.uniforms.uAmt.value = amt; }
        h.scale.set(1.4 + i * 0.3, 1.2, 1);
      });
    }
    try {
      if (!fov0 && typeof camera !== 'undefined') fov0 = camera.fov;
      if (fov0 && camera) {
        const haze = eh * near * near * 3.2;
        const fov = fov0 + haze;
        if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
    } catch (_) {}

    if (ph === 'pour' || ph === 'flood' || ph === 'gush' || ph === 'cool') {
      const wantFlow = ph === 'pour' || ph === 'flood' || ph === 'cool' || (ph === 'gush' && pt > 2);
      if (wantFlow) {
        if (!f.pathsReady) {
          f.pathsReady = 1; f.flowN = -1;
          const steps = LOW() ? 28 : 42, startR = (s.rc || 8) + 1.2;
          const spills = (a.spill && a.spill.length) ? a.spill : null;
          for (let i = 0; i < f.ribbons.length; i++) {
            let ang = i * 2.39996 + 0.4;
            if (spills) {
              const sp = spills[i % spills.length];
              if (sp && sp.a != null) ang = sp.a + (i >= spills.length ? 0.41 : 0);
            }
            f.rPath[i] = buildPath(vx, vz, rim, ang, steps, startR);
          }
        }
        const frac = flowFrac(ph, pt, DUR);
        const key = ph === 'cool' ? 1000 : Math.floor(frac * 80);
        if (key !== f.flowN) {
          f.flowN = key;
          f.ribbons.forEach((r, i) => setRibbon(r, f.rPath[i], {frac: frac, low: LOW()}));
        }
        f.ribbons.forEach((r, i) => { r.visible = !!f.rPath[i] && f.rPath[i].length > 9 && ph !== 'surge'; });
      } else {
        f.ribbons.forEach(r => { r.visible = false; });
      }
    } else {
      f.ribbons.forEach(r => { r.visible = false; });
    }

    saveSky();
    const tint = ph === 'gush' ? Math.min(1, 0.35 + 0.55 * Math.min(1, pt / 2) * (0.3 + 0.7 * Math.max(near, 0.25)))
      : ph === 'pour' ? 0.45 * (0.3 + 0.7 * Math.max(near, 0.2))
      : ph === 'flood' ? 0.22 * Math.max(near, 0.15)
      : ph === 'cool' ? Math.max(0, 0.18 - pt * 0.002) * Math.max(near, 0.1)
      : ph === 'rumble' || ph === 'surge' ? 0.08 * near : 0;
    try { if (tint > 0 && typeof sunL !== 'undefined' && sky0 && sky0.sun != null) sunL.intensity = sky0.sun * (1 - 0.55 * tint); } catch (_) {}
    try { if (tint > 0 && typeof hemi !== 'undefined' && sky0 && sky0.hemi != null) hemi.intensity = sky0.hemi * (1 - 0.3 * tint); } catch (_) {}
    try {
      if (tint > 0 && scene && scene.fog && sky0 && sky0.fog) {
        scene.fog.color.copy(sky0.fog);
        scene.fog.color.lerp(new THREE.Color(0x6a220c), tint * 0.7);
      } else restoreSky(1);
    } catch (_) {}

    if ((ph === 'gush' || ph === 'surge') && f.fleeT !== st.si + ph) {
      f.fleeT = st.si + ph;
      try {
        if (typeof mobs !== 'undefined' && mobs && mobs.length) {
          for (let i = 0; i < mobs.length; i++) {
            const m = mobs[i], gp = m.g && m.g.position; if (!gp) continue;
            if (Math.hypot(gp.x - vx, gp.z - vz) < 150) { m.flee = Math.max(m.flee || 0, 6 + Math.random() * 4); U.flee++; }
          }
        }
      } catch (_) {}
    }
    if ((ph === 'gush' || ph === 'pour') && U.ignite < (LOW() ? 10 : 20) && window.__c237 && __c237.ignite && Math.random() < dt * 1.8) {
      const ang = Math.random() * 6.283, rr = cr + 4 + Math.random() * 16;
      const x = vx + Math.sin(ang) * rr, z = vz + Math.cos(ang) * rr, y = surfY(x, z, rim) + 1;
      if (!prot(x, z)) { try { if (__c237.ignite(x, y, z)) U.ignite++; } catch (_) {} }
    }

    pulseMap(vx, vz, ph !== 'idle');
  }

  function hook() {
    if (hooked) return;
    try {
      if (typeof updateSky !== 'function') return;
      const us = updateSky;
      updateSky = function (dt) {
        const r = us.apply(this, arguments);
        try { enhance(Math.min(0.1, +dt || 0.016)); } catch (e) { ERR('fx', e); }
        return r;
      };
      hooked = 1; U.hook = 1;
    } catch (e) { ERR('hook', e); }
    try {
      const ew = typeof enterWorld === 'function' ? enterWorld : null;
      if (ew && !ew.__e1379) {
        enterWorld = function () { try { lastPh = ''; lastSi = -1; waveT = -1; boomQ.length = 0; if (FX) restore(); restoreSky(1); restoreFov(); } catch (_) {} return ew.apply(this, arguments); };
        enterWorld.__e1379 = 1;
      }
    } catch (e) { ERR('ew', e); }
  }
  hook();
  const t = setInterval(() => { try { hook(); if (hooked) clearInterval(t); } catch (_) {} }, 500);
  setTimeout(() => { try { clearInterval(t); } catch (_) {} }, 20000);
})(typeof window !== 'undefined' ? window : this);
