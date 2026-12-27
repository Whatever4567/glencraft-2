
/* GLX-SONIC-338 (v1.2.338):
 * Sculpted 1P Sonic Screwdriver held cleanly inside v1.2.334's closed fist (vm333_gripR)
 * with glowing cyan emitter tip, always present in inventory, firing a pooled cyan sonic beam
 * that freezes any zapped mob or flying wildlife bird/bat in place at its exact (x,y,z)
 * while keeping ALL animations 100% active (toggles unfreeze on a second zap).
 * Off-switch: ?noSonic338=1, window.__noSonic338 = true, or localStorage.glen_nosonic338 = '1'.
 * Coordination API: window.__sonic338 + CustomEvent('glx:sonic-zap') + window.__sonicAudio338.
 */
(function glxSonic338(WIN) {
  'use strict';
  try {
    var qsOff = typeof location !== 'undefined' && /[?&]noSonic338=1\b/.test(location.search);
    var lsOff = false;
    try { lsOff = typeof localStorage !== 'undefined' && localStorage.getItem('glen_nosonic338') === '1'; } catch (_) {}
    if (WIN.__noSonic338 || qsOff || lsOff) {
      WIN.__sonic338 = { active: false, bypassed: true, version: '1.2.338' };
      return;
    }
  } catch (_) {}

  var T3 = function () { return WIN.THREE || (typeof THREE !== 'undefined' ? THREE : null); };
  var U = WIN.__sonic338 = {
    active: true,
    version: '1.2.338',
    itemId: 0,
    lastZapTime: 0,
    zappingUntil: 0,
    zaps: 0,
    freezes: 0,
    unfreezes: 0,
    misses: 0,
    given: 0,
    modelMounted: false,
    err: null
  };
  function ERR(where, e) {
    if (!U.err) U.err = where + ': ' + String((e && e.message) || e).slice(0, 200);
  }

  /* ===================== 1. ITEM REGISTRATION & ICON ===================== */
  var SONIC_ID = 0;
  function registerItem() {
    try {
      if (typeof IT === 'undefined' || typeof NAMES === 'undefined') return false;
      if (SONIC_ID) return true;
      var id = 398;
      while (NAMES[id] !== undefined && NAMES[id] !== 'Sonic Screwdriver') id++;
      SONIC_ID = id;
      U.itemId = id;
      IT.SONIC = id;
      NAMES[id] = 'Sonic Screwdriver';
      try {
        if (typeof ORDER !== 'undefined' && Array.isArray(ORDER) && ORDER.indexOf(id) < 0) {
          ORDER.push(id);
        }
      } catch (_) {}
      try {
        if (typeof CREATIVE_ALL !== 'undefined' && Array.isArray(CREATIVE_ALL) && CREATIVE_ALL.indexOf(id) < 0) {
          CREATIVE_ALL.push(id);
        }
      } catch (_) {}
      try {
        if (typeof ICONS !== 'undefined' && !ICONS[id]) {
          ICONS[id] = buildSonicIcon();
        }
      } catch (e) { ERR('icon', e); }
      return true;
    } catch (e) {
      ERR('register', e);
      return false;
    }
  }

  function buildSonicIcon() {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);

    // Subtle cyan emitter glow aura in top-right
    var aura = g.createRadialGradient(96, 30, 4, 96, 30, 34);
    aura.addColorStop(0, 'rgba(190,252,255,0.95)');
    aura.addColorStop(0.45, 'rgba(0,229,255,0.55)');
    aura.addColorStop(1, 'rgba(0,229,255,0)');
    g.fillStyle = aura;
    g.beginPath();
    g.arc(96, 30, 34, 0, Math.PI * 2);
    g.fill();

    g.save();
    g.translate(64, 64);
    g.rotate(-Math.PI / 4);

    // Dark knurled leather grip (bottom half)
    var gripGrad = g.createLinearGradient(-10, 0, 10, 0);
    gripGrad.addColorStop(0, '#181c22');
    gripGrad.addColorStop(0.5, '#343b46');
    gripGrad.addColorStop(1, '#12151a');
    g.fillStyle = gripGrad;
    g.fillRect(-9, 10, 18, 38);
    g.strokeStyle = '#090b0e';
    g.lineWidth = 2;
    g.strokeRect(-9, 10, 18, 38);
    g.strokeStyle = 'rgba(255,255,255,0.15)';
    g.lineWidth = 1.5;
    for (var y = 16; y <= 42; y += 6) {
      g.beginPath();
      g.moveTo(-7, y);
      g.lineTo(7, y);
      g.stroke();
    }

    // Bottom brass pommel cap
    g.fillStyle = '#d4a44a';
    g.fillRect(-10, 46, 20, 7);

    // Brushed chrome telescoping barrel
    var chrome = g.createLinearGradient(-8, 0, 8, 0);
    chrome.addColorStop(0, '#7d8a96');
    chrome.addColorStop(0.35, '#eef5fa');
    chrome.addColorStop(0.65, '#b8c4cf');
    chrome.addColorStop(1, '#586470');
    g.fillStyle = chrome;
    g.fillRect(-7, -28, 14, 38);
    g.strokeStyle = '#39424b';
    g.lineWidth = 1.5;
    g.strokeRect(-7, -28, 14, 38);

    // Twin brass accent collar rings
    g.fillStyle = '#d9a94e';
    g.fillRect(-9, 6, 18, 5);
    g.fillRect(-8.5, -16, 17, 5);
    g.fillStyle = '#fff0b8';
    g.fillRect(-4, 7, 6, 3);
    g.fillRect(-4, -15, 6, 3);

    // Side slider switch
    g.fillStyle = '#00d8f5';
    g.fillRect(6, -6, 4, 10);

    // Silver emitter prongs
    g.strokeStyle = '#dfe9f2';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-6, -28); g.lineTo(-9, -40); g.lineTo(-4, -46);
    g.moveTo(6, -28);  g.lineTo(9, -40);  g.lineTo(4, -46);
    g.stroke();

    // Glowing cyan crystal tip
    var tipGrad = g.createRadialGradient(0, -40, 1, 0, -40, 11);
    tipGrad.addColorStop(0, '#ffffff');
    tipGrad.addColorStop(0.45, '#6cf6ff');
    tipGrad.addColorStop(1, '#00b8e6');
    g.fillStyle = tipGrad;
    g.beginPath();
    g.arc(0, -40, 8.5, 0, Math.PI * 2);
    g.fill();

    g.restore();
    return c.toDataURL('image/png');
  }

  function isHolding() {
    if (!SONIC_ID) return false;
    try {
      if (typeof selId === 'undefined' || selId !== SONIC_ID) return false;
      if (typeof cnt === 'function' && cnt(SONIC_ID) <= 0) return false;
      return true;
    } catch (_) {
      return false;
    }
  }
  U.isHolding = isHolding;

  /* ===================== 2. ALWAYS IN INVENTORY ===================== */
  function ensureInInventory() {
    try {
      if (!SONIC_ID && !registerItem()) return false;
      if (typeof started === 'undefined' || !started) return false;
      if (typeof inv === 'undefined' || typeof cnt !== 'function' || typeof addItem !== 'function') return false;
      var changed = false;
      if (cnt(SONIC_ID) <= 0) {
        addItem(SONIC_ID, 1);
        U.given++;
        changed = true;
      }
      // If a fixed MODE.hotbar array is active, place in an open slot without overwriting existing items
      if (typeof MODE !== 'undefined' && MODE && Array.isArray(MODE.hotbar)) {
        if (MODE.hotbar.indexOf(SONIC_ID) < 0) {
          var emptyIdx = -1;
          for (var i = 0; i < MODE.hotbar.length; i++) {
            if (!MODE.hotbar[i]) { emptyIdx = i; break; }
          }
          if (emptyIdx >= 0) MODE.hotbar[emptyIdx] = SONIC_ID;
          else MODE.hotbar.push(SONIC_ID);
          changed = true;
        }
      }
      if (changed && typeof renderHotbar === 'function') {
        try { renderHotbar(); } catch (_) {}
      }
      return changed;
    } catch (e) {
      ERR('ensureInv', e);
      return false;
    }
  }
  U.ensureInInventory = ensureInInventory;

  /* ===================== 3. SCULPTED 1P MODEL ===================== */
  var sonicHolder = null;
  var sonicTipMat = null;
  var sonicHaloMesh = null;
  var sonicProngsGroup = null;
  var cachedGripR = null;
  var hiddenHeldRef = null;
  var prevHeldVis = true;

  function buildSonicModel(scale) {
    var T = T3();
    var root = new T.Group();
    root.name = 'glx_sonic_338_model';

    var leatherMat = new T.MeshStandardMaterial({ color: 0x1e232a, roughness: 0.78, metalness: 0.12 });
    var gripRingMat = new T.MeshStandardMaterial({ color: 0x353d49, roughness: 0.62, metalness: 0.25 });
    var chromeMat = new T.MeshStandardMaterial({ color: 0xd8e3ec, roughness: 0.20, metalness: 0.88 });
    var darkSteelMat = new T.MeshStandardMaterial({ color: 0x5c6875, roughness: 0.32, metalness: 0.80 });
    var brassMat = new T.MeshStandardMaterial({ color: 0xd8a84a, roughness: 0.26, metalness: 0.86 });
    var switchMat = new T.MeshStandardMaterial({ color: 0x00d9ff, emissive: 0x009ec2, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.2 });
    var tipMat = new T.MeshStandardMaterial({ color: 0xc2fbff, emissive: 0x00e5ff, emissiveIntensity: 1.5, roughness: 0.12, metalness: 0.05 });
    var haloMat = new T.MeshBasicMaterial({ color: 0x3ef2ff, transparent: true, opacity: 0.34, depthWrite: false, blending: T.AdditiveBlending });

    // 1. Knurled leather grip handle (passes cleanly through the closed fist around y = 0)
    var handle = new T.Mesh(new T.CylinderGeometry(0.023, 0.025, 0.19, 14), leatherMat);
    handle.position.y = -0.015;
    root.add(handle);

    // Knurled grip rings along handle
    var knurlGeo = new T.TorusGeometry(0.0245, 0.0032, 6, 14);
    for (var k = 0; k < 5; k++) {
      var kr = new T.Mesh(knurlGeo, gripRingMat);
      kr.rotation.x = Math.PI / 2;
      kr.position.y = -0.08 + k * 0.032;
      root.add(kr);
    }

    // Bottom brass pommel cap
    var pommel = new T.Mesh(new T.CylinderGeometry(0.026, 0.021, 0.028, 14), brassMat);
    pommel.position.y = -0.118;
    root.add(pommel);

    // 2. Lower brass collar where grip meets chrome barrel
    var collar1 = new T.Mesh(new T.CylinderGeometry(0.0285, 0.027, 0.024, 16), brassMat);
    collar1.position.y = 0.088;
    root.add(collar1);

    // 3. Brushed silver/chrome ribbed telescoping barrel
    var barrelLower = new T.Mesh(new T.CylinderGeometry(0.021, 0.023, 0.10, 16), chromeMat);
    barrelLower.position.y = 0.148;
    root.add(barrelLower);

    // Dark recessed barrel flutes / ribs
    var ribGeo = new T.TorusGeometry(0.0225, 0.0028, 6, 16);
    for (var r = 0; r < 3; r++) {
      var rb = new T.Mesh(ribGeo, darkSteelMat);
      rb.rotation.x = Math.PI / 2;
      rb.position.y = 0.118 + r * 0.028;
      root.add(rb);
    }

    // Subtle side activation slider switch on barrel
    var sliderBase = new T.Mesh(new T.BoxGeometry(0.010, 0.044, 0.010), darkSteelMat);
    sliderBase.position.set(0.022, 0.146, 0.004);
    root.add(sliderBase);
    var sliderBtn = new T.Mesh(new T.BoxGeometry(0.009, 0.020, 0.008), switchMat);
    sliderBtn.position.set(0.026, 0.152, 0.004);
    root.add(sliderBtn);

    // Upper brass collar ring
    var collar2 = new T.Mesh(new T.CylinderGeometry(0.0255, 0.0245, 0.020, 16), brassMat);
    collar2.position.y = 0.205;
    root.add(collar2);

    // Narrow telescoping upper neck
    var neck = new T.Mesh(new T.CylinderGeometry(0.0155, 0.0185, 0.068, 14), chromeMat);
    neck.position.y = 0.246;
    root.add(neck);

    // 4. Emitter crown with 4 delicate silver prongs + glowing cyan crystal tip
    var emitterGroup = new T.Group();
    emitterGroup.position.y = 0.282;
    root.add(emitterGroup);

    var crownRing = new T.Mesh(new T.TorusGeometry(0.018, 0.0032, 8, 16), brassMat);
    crownRing.rotation.x = Math.PI / 2;
    emitterGroup.add(crownRing);

    var prongGeo = new T.BoxGeometry(0.0048, 0.056, 0.0065);
    for (var p = 0; p < 4; p++) {
      var ang = (p * Math.PI) / 2 + Math.PI / 4;
      var prongPivot = new T.Group();
      prongPivot.rotation.y = ang;
      var prong = new T.Mesh(prongGeo, chromeMat);
      prong.position.set(0.018, 0.024, 0);
      prong.rotation.z = -0.18;
      prongPivot.add(prong);
      var prongTip = new T.Mesh(new T.BoxGeometry(0.0045, 0.018, 0.006), chromeMat);
      prongTip.position.set(0.017, 0.054, 0);
      prongTip.rotation.z = 0.38;
      prongPivot.add(prongTip);
      emitterGroup.add(prongPivot);
    }

    // Faceted glowing cyan crystal core
    var crystal = new T.Mesh(new T.OctahedronGeometry(0.020, 1), tipMat);
    crystal.scale.set(0.88, 1.38, 0.88);
    crystal.position.y = 0.036;
    emitterGroup.add(crystal);

    // Soft additive cyan halo around crystal tip
    var halo = new T.Mesh(new T.SphereGeometry(0.036, 12, 10), haloMat);
    halo.position.y = 0.036;
    emitterGroup.add(halo);

    if (scale) root.scale.setScalar(scale);
    root.userData.__tipMat = tipMat;
    root.userData.__halo = halo;
    root.userData.__emitter = emitterGroup;
    return root;
  }

  function findGripR(sc) {
    if (cachedGripR && cachedGripR.parent) return cachedGripR;
    if (!sc || typeof sc.getObjectByName !== 'function') return null;
    var g = sc.getObjectByName('vm333_gripR');
    if (g) cachedGripR = g;
    return g;
  }

  function ensureMountedInGrip(sc) {
    var gripR = findGripR(sc);
    if (!gripR) return null;
    if (!sonicHolder) {
      var T = T3();
      sonicHolder = new T.Group();
      sonicHolder.name = 'glx_sonic_338_holder';
      var mdl = buildSonicModel(1.0);
      sonicTipMat = mdl.userData.__tipMat;
      sonicHaloMesh = mdl.userData.__halo;
      sonicProngsGroup = mdl.userData.__emitter;
      sonicHolder.add(mdl);
      // Clean forward-angled grip inside the closed right fist
      sonicHolder.position.set(0.004, 0.012, 0.008);
      sonicHolder.rotation.set(-0.34, 0.14, 0.06);
      sonicHolder.visible = false;
    }
    if (sonicHolder.parent !== gripR) {
      gripR.add(sonicHolder);
      U.modelMounted = true;
    }
    return gripR;
  }

  function getLegacyHeld() {
    try {
      if (typeof held !== 'undefined' && held) return held;
    } catch (_) {}
    return null;
  }

  /* ===================== 4. POOLED BEAM, RINGS & STASIS HALOS ===================== */
  var beamGroup = null;
  var beamMesh = null;
  var beamMat = null;
  var beamRings = [];
  var beamStartMs = 0;
  var beamDurMs = 350;
  var beamFrom = null;
  var beamTo = null;
  var beamDir = null;

  var haloPool = [];
  var haloGeo = null;
  var haloMatShared = null;

  var _vCamPos = null;
  var _vCamDir = null;
  var _vTarget = null;
  var _vDiff = null;
  var _vMid = null;
  var _vUp = null;
  var _qRot = null;

  function ensureVectors() {
    if (_vCamPos) return;
    var T = T3();
    _vCamPos = new T.Vector3();
    _vCamDir = new T.Vector3();
    _vTarget = new T.Vector3();
    _vDiff = new T.Vector3();
    _vMid = new T.Vector3();
    _vUp = new T.Vector3(0, 1, 0);
    _qRot = new T.Quaternion();
    beamFrom = new T.Vector3();
    beamTo = new T.Vector3();
    beamDir = new T.Vector3();
  }

  function ensureBeamPool() {
    if (beamGroup) return true;
    var T = T3();
    if (!T || typeof scene === 'undefined' || !scene) return false;
    ensureVectors();
    beamGroup = new T.Group();
    beamGroup.name = 'glx_sonic_338_beam';
    beamGroup.visible = false;

    beamMat = new T.MeshBasicMaterial({
      color: 0x2ef0ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    var cylGeo = new T.CylinderGeometry(0.032, 0.052, 1.0, 8, 1, true);
    beamMesh = new T.Mesh(cylGeo, beamMat);
    beamGroup.add(beamMesh);

    var ringGeo = new T.TorusGeometry(0.16, 0.022, 6, 18);
    for (var i = 0; i < 2; i++) {
      var rMat = new T.MeshBasicMaterial({
        color: 0x8cfaff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
      var rMesh = new T.Mesh(ringGeo, rMat);
      beamGroup.add(rMesh);
      beamRings.push({ mesh: rMesh, mat: rMat, frac: i === 0 ? 0.35 : 0.72 });
    }
    scene.add(beamGroup);
    return true;
  }

  function acquireHalo() {
    var T = T3();
    if (!T || typeof scene === 'undefined' || !scene) return null;
    for (var i = 0; i < haloPool.length; i++) {
      if (!haloPool[i].inUse) {
        haloPool[i].inUse = true;
        haloPool[i].mesh.visible = true;
        return haloPool[i];
      }
    }
    if (!haloGeo) haloGeo = new T.TorusGeometry(0.55, 0.032, 8, 24);
    if (!haloMatShared) {
      haloMatShared = new T.MeshBasicMaterial({
        color: 0x22eeff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: T.AdditiveBlending
      });
    }
    var g = new T.Group();
    g.name = 'glx_sonic_338_stasis_halo';
    var ring1 = new T.Mesh(haloGeo, haloMatShared);
    ring1.rotation.x = Math.PI / 2;
    g.add(ring1);
    var ring2 = new T.Mesh(haloGeo, haloMatShared);
    ring2.rotation.x = Math.PI / 2;
    ring2.scale.setScalar(0.76);
    ring2.position.y = 0.28;
    g.add(ring2);
    scene.add(g);
    var slot = { mesh: g, inUse: true };
    haloPool.push(slot);
    return slot;
  }

  function releaseHalo(slot) {
    if (!slot) return;
    slot.inUse = false;
    slot.mesh.visible = false;
  }

  /* ===================== 5. FREEZE REGISTRY & ENFORCEMENT ===================== */
  var frozenList = [];
  var frozenMap = new Map();

  function isFrozen(target) {
    return !!(target && frozenMap.has(target));
  }
  U.isFrozen = isFrozen;
  U.frozenCount = function () { return frozenList.length; };

  function friendlyName(kind, ref) {
    if (ref && ref.look === 'dog') return 'Scottish Dog';
    if (!kind) return 'Creature';
    var s = String(kind).replace(/_/g, ' ');
    if (s === 'blackskel') return 'Black Skeleton';
    if (s === 'blackcat') return 'Black Cat';
    if (s === 'nspider') return 'Cave Spider';
    if (s === String.fromCharCode(104, 97, 103, 103, 105, 115)) return 'Highland Creature';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function toggleFreezeTarget(hit) {
    var ref = hit.ref;
    var existing = frozenMap.get(ref);
    if (existing) {
      frozenMap.delete(ref);
      var idx = frozenList.indexOf(existing);
      if (idx >= 0) frozenList.splice(idx, 1);
      releaseHalo(existing.halo);
      U.unfreezes++;
      return { frozen: false, name: existing.name };
    }
    var pos = hit.mesh.position;
    var halo = acquireHalo();
    var radius = hit.type === 'wildlife' ? (ref.flying ? 0.65 : 0.95) : (ref.hitR ? Math.max(0.55, ref.hitR * 1.35) : 0.75);
    var yOff = hit.type === 'wildlife' ? (ref.flying ? 0.0 : 0.45) : (ref.hitY ? ref.hitY * 0.55 : 0.5);
    if (halo) {
      halo.mesh.scale.setScalar(radius);
      halo.mesh.position.set(pos.x, pos.y + yOff, pos.z);
    }
    var entry = {
      type: hit.type,
      ref: ref,
      mesh: hit.mesh,
      fx: pos.x,
      fy: pos.y,
      fz: pos.z,
      yOff: yOff,
      name: hit.name,
      halo: halo
    };
    frozenMap.set(ref, entry);
    frozenList.push(entry);
    U.freezes++;
    return { frozen: true, name: hit.name };
  }

  U.unfreezeAll = function () {
    for (var i = frozenList.length - 1; i >= 0; i--) {
      releaseHalo(frozenList[i].halo);
    }
    frozenList.length = 0;
    frozenMap.clear();
  };

  function enforceFrozenPositions(nowMs) {
    if (!frozenList.length) return;
    var spin = nowMs * 0.0022;
    for (var i = frozenList.length - 1; i >= 0; i--) {
      var e = frozenList[i];
      var alive = true;
      if (!e.mesh || !e.mesh.parent) alive = false;
      else if (e.type === 'mob' && e.ref && e.ref.hp <= 0) alive = false;
      if (!alive) {
        releaseHalo(e.halo);
        frozenMap.delete(e.ref);
        frozenList.splice(i, 1);
        continue;
      }
      // Lock exact (x,y,z) position WITHOUT touching any animation state, phase, legs, wings, or head pivots!
      e.mesh.position.set(e.fx, e.fy, e.fz);
      if (e.type === 'mob' && e.ref) {
        e.ref.vy = 0;
        e.ref.kbx = 0;
        e.ref.kbz = 0;
      }
      if (e.halo && e.halo.mesh) {
        e.halo.mesh.position.set(e.fx, e.fy + e.yOff, e.fz);
        e.halo.mesh.rotation.y = spin + i * 0.7;
      }
    }
  }

  /* ===================== 6. AIM-ASSIST TARGETING & ZAP ===================== */
  function findZapTarget() {
    if (typeof camera === 'undefined' || !camera) return null;
    ensureVectors();
    camera.getWorldPosition(_vCamPos);
    camera.getWorldDirection(_vCamDir);
    _vCamDir.normalize();

    var maxRange = 40;
    var best = null;
    var bestScore = 1e9;

    function testCandidate(type, ref, mesh, yCenter, baseRadius, kind) {
      if (!mesh || !mesh.visible || !mesh.parent) return;
      _vTarget.copy(mesh.position);
      _vTarget.y += yCenter;
      _vDiff.subVectors(_vTarget, _vCamPos);
      var proj = _vDiff.dot(_vCamDir);
      if (proj < 0.6 || proj > maxRange) return;
      var distSq = _vDiff.lengthSq();
      var perpSq = Math.max(0, distSq - proj * proj);
      var perp = Math.sqrt(perpSq);
      // Generous cone tolerance so hitting flying birds mid-air on phone feels effortless
      var maxPerp = baseRadius + 0.55 + proj * 0.045;
      if (perp > maxPerp) return;
      var score = perp * 2.4 + proj * 0.04;
      if (score < bestScore) {
        bestScore = score;
        best = {
          type: type,
          ref: ref,
          mesh: mesh,
          tx: _vTarget.x,
          ty: _vTarget.y,
          tz: _vTarget.z,
          name: friendlyName(kind, ref)
        };
      }
    }

    // 1. Check all standard mobs[] (animals, companion dog, enemies, spiders, etc.)
    if (typeof mobs !== 'undefined' && Array.isArray(mobs)) {
      for (var i = 0; i < mobs.length; i++) {
        var m = mobs[i];
        if (!m || !m.g || m.hp <= 0) continue;
        testCandidate('mob', m, m.g, m.hitY || 0.75, Math.max(0.75, m.hitR || 0.65), m.kind);
      }
    }

    // 2. Check all window.__scottishWildlife335.active (15 beasts, flying zone birds, cave bats)
    var sw = WIN.__scottishWildlife335;
    if (sw && Array.isArray(sw.active)) {
      for (var j = 0; j < sw.active.length; j++) {
        var rec = sw.active[j];
        if (!rec || !rec.group) continue;
        var yC = rec.flying ? 0.15 : (rec.cave ? 0.0 : 0.75);
        var rad = rec.flying ? 1.25 : 1.05;
        testCandidate('wildlife', rec, rec.group, yC, rad, rec.kind);
      }
    }

    return best;
  }

  function fireBeamVisual(hit) {
    if (!ensureBeamPool() || typeof camera === 'undefined' || !camera) return;
    camera.getWorldPosition(_vCamPos);
    camera.getWorldDirection(_vCamDir);
    _vCamDir.normalize();

    // Start beam slightly right-down of camera eye (right-hand sonic tip)
    beamFrom.copy(_vCamPos).addScaledVector(_vCamDir, 0.75);
    beamFrom.y -= 0.16;
    // Right vector = camDir x up
    _vDiff.crossVectors(_vCamDir, _vUp).normalize();
    beamFrom.addScaledVector(_vDiff, 0.24);

    if (hit) {
      beamTo.set(hit.tx, hit.ty, hit.tz);
    } else {
      beamTo.copy(_vCamPos).addScaledVector(_vCamDir, 22);
    }

    beamDir.subVectors(beamTo, beamFrom);
    var len = Math.max(0.2, beamDir.length());
    _vMid.copy(beamFrom).addScaledVector(beamDir, 0.5);
    beamDir.divideScalar(len);

    beamMesh.position.copy(_vMid);
    beamMesh.scale.set(1, len, 1);
    _qRot.setFromUnitVectors(_vUp, beamDir);
    beamMesh.quaternion.copy(_qRot);

    for (var i = 0; i < beamRings.length; i++) {
      var br = beamRings[i];
      br.mesh.position.copy(beamFrom).addScaledVector(beamDir, len * br.frac);
      br.mesh.quaternion.copy(_qRot);
      br.mesh.rotateX(Math.PI / 2);
      br.mesh.scale.setScalar(0.6);
    }

    beamStartMs = performance.now();
    beamGroup.visible = true;
  }

  function updateBeamVisual(nowMs) {
    if (!beamGroup || !beamGroup.visible) return;
    var t = (nowMs - beamStartMs) / beamDurMs;
    if (t >= 1) {
      beamGroup.visible = false;
      return;
    }
    var fade = 1 - t;
    beamMat.opacity = 0.88 * fade;
    beamMesh.scale.x = 0.65 + t * 0.9;
    beamMesh.scale.z = 0.65 + t * 0.9;
    for (var i = 0; i < beamRings.length; i++) {
      var br = beamRings[i];
      br.mat.opacity = 0.9 * fade;
      var s = 0.6 + t * (2.6 + i * 0.9);
      br.mesh.scale.setScalar(s);
    }
  }

  function notifyAudioAndEvents(detail) {
    // Dispatch exact CustomEvents for @Muzic (window.__sonicAudio338 listens automatically; zero double-trigger) & @Animations
    try {
      if (detail.hit) {
        WIN.dispatchEvent(new CustomEvent('glx:sonic-zap', { detail: detail }));
      } else {
        WIN.dispatchEvent(new CustomEvent('glx:sonic-buzz', { detail: detail }));
      }
    } catch (_) {}
  }

  var lastZapDebounce = 0;
  function zap() {
    var now = performance.now();
    if (now - lastZapDebounce < 260) return { debounced: true };
    lastZapDebounce = now;
    U.lastZapTime = now;
    U.zappingUntil = now + 380;
    U.zaps++;

    var hit = findZapTarget();
    fireBeamVisual(hit);

    var detail;
    if (hit) {
      var res = toggleFreezeTarget(hit);
      detail = {
        hit: true,
        frozen: res.frozen,
        name: res.name,
        pos: [hit.tx, hit.ty, hit.tz],
        action: res.frozen ? 'freeze' : 'unfreeze'
      };
      try {
        if (typeof toast === 'function') {
          toast((res.frozen ? 'Sonic Freeze: ' : 'Sonic Unfreeze: ') + res.name);
        }
      } catch (_) {}
    } else {
      U.misses++;
      detail = {
        hit: false,
        frozen: false,
        name: '',
        pos: beamTo ? [beamTo.x, beamTo.y, beamTo.z] : [0, 0, 0],
        action: 'zap'
      };
    }

    notifyAudioAndEvents(detail);
    return detail;
  }
  U.zap = zap;

  /* ===================== 7. HOOKS (useItem, updateInteraction, makeItemMesh, render) ===================== */
  function beforeRender(sc) {
    var now = performance.now();
    if (typeof scene !== 'undefined' && sc === scene) {
      enforceFrozenPositions(now);
      updateBeamVisual(now);
      return false;
    }

    // Check if this is the 1P viewmodel scene containing vm333_gripR
    var gripR = ensureMountedInGrip(sc);
    if (!gripR || !sonicHolder) return false;

    var holding = isHolding();
    sonicHolder.visible = holding;
    if (!holding) return false;

    // Gentle idle crystal pulse + intense cyan flare & micro-vibe while zapping
    var zapping = now < U.zappingUntil;
    if (sonicTipMat) {
      sonicTipMat.emissiveIntensity = zapping ? (2.8 + Math.sin(now * 0.09) * 0.6) : (1.35 + Math.sin(now * 0.006) * 0.35);
    }
    if (sonicHaloMesh) {
      var hs = zapping ? (1.65 + Math.sin(now * 0.11) * 0.25) : (0.95 + Math.sin(now * 0.005) * 0.12);
      sonicHaloMesh.scale.setScalar(hs);
      sonicHaloMesh.material.opacity = zapping ? 0.68 : 0.30;
    }
    if (sonicProngsGroup) {
      sonicProngsGroup.rotation.y = zapping ? (now * 0.018) : (now * 0.0012);
    }
    if (zapping) {
      sonicHolder.position.set(0.004 + Math.sin(now * 0.14) * 0.0025, 0.018, 0.024);
    } else {
      sonicHolder.position.set(0.004, 0.012, 0.008);
    }

    // Hide legacy held mesh ONLY during this vmScene pass
    var h = getLegacyHeld();
    if (h && h.parent === gripR && h.visible) {
      prevHeldVis = h.visible;
      hiddenHeldRef = h;
      h.visible = false;
      return true;
    }
    return false;
  }

  function afterRender() {
    if (hiddenHeldRef) {
      hiddenHeldRef.visible = prevHeldVis;
      hiddenHeldRef = null;
    }
  }

  var prevAttackHeld = false;
  function installHooks() {
    registerItem();
    ensureInInventory();

    // 1. Wrap useItem (right-click / LT / mobile USE)
    try {
      if (typeof useItem === 'function' && !useItem.__sonic338Wrapped) {
        var origUse = useItem;
        var wrappedUse = function () {
          if (isHolding()) {
            if (typeof menuOpen !== 'undefined' && (menuOpen || paused || dead || !started)) return;
            zap();
            return;
          }
          return origUse.apply(this, arguments);
        };
        wrappedUse.__sonic338Wrapped = true;
        useItem = wrappedUse;
      }
    } catch (e) { ERR('useItem', e); }

    // 2. Wrap updateInteraction (left-click / RT / mobile attack tap) so zapping never breaks blocks or hurts mobs
    try {
      if (typeof updateInteraction === 'function' && !updateInteraction.__sonic338Wrapped) {
        var origInt = updateInteraction;
        var wrappedInt = function (dt) {
          if (isHolding()) {
            var atk = !!(
              (typeof attackMouse !== 'undefined' && attackMouse) ||
              (typeof attackPad !== 'undefined' && attackPad) ||
              (typeof attackTouch !== 'undefined' && attackTouch)
            );
            if (atk && !prevAttackHeld) {
              if (typeof menuOpen === 'undefined' || (!menuOpen && !paused && !dead && started)) {
                zap();
              }
            }
            prevAttackHeld = atk;
            if (typeof crackMesh !== 'undefined' && crackMesh) crackMesh.visible = false;
            return;
          }
          prevAttackHeld = false;
          return origInt.apply(this, arguments);
        };
        wrappedInt.__sonic338Wrapped = true;
        updateInteraction = wrappedInt;
      }
    } catch (e) { ERR('updateInt', e); }

    // 3. Wrap makeItemMesh so dropped/3D preview Sonic Screwdriver uses our sculpt
    try {
      if (typeof makeItemMesh === 'function' && !makeItemMesh.__sonic338Wrapped) {
        var origMi = makeItemMesh;
        var wrappedMi = function (id) {
          if (SONIC_ID && id === SONIC_ID) {
            try {
              var m = buildSonicModel(1.1);
              m.rotation.set(0.3, 0.5, 0);
              return m;
            } catch (e) { ERR('mi', e); }
          }
          return origMi.apply(this, arguments);
        };
        wrappedMi.__sonic338Wrapped = true;
        makeItemMesh = wrappedMi;
      }
    } catch (e) { ERR('makeItemMesh', e); }

    // 4. Hook WebGLRenderer.prototype.render (single ultra-lightweight pass for vmScene + frozenList)
    try {
      var T = T3();
      if (T && T.WebGLRenderer && T.WebGLRenderer.prototype && T.WebGLRenderer.prototype.render && !T.WebGLRenderer.prototype.render.__sonic338) {
        var origRender = T.WebGLRenderer.prototype.render;
        var wrappedRender = function (sc, cam) {
          var hid = false;
          try { hid = beforeRender(sc); } catch (e) { ERR('beforeRender', e); }
          try {
            return origRender.apply(this, arguments);
          } finally {
            if (hid) { try { afterRender(); } catch (e) { ERR('afterRender', e); } }
          }
        };
        wrappedRender.__sonic338 = 1;
        T.WebGLRenderer.prototype.render = wrappedRender;
      }
    } catch (e) { ERR('renderHook', e); }
  }

  U.stats = function () {
    return {
      itemId: SONIC_ID,
      holding: isHolding(),
      frozenCount: frozenList.length,
      zaps: U.zaps,
      freezes: U.freezes,
      unfreezes: U.unfreezes,
      misses: U.misses,
      given: U.given,
      modelMounted: U.modelMounted,
      err: U.err
    };
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installHooks);
  else installHooks();
  // Lightweight 2s check to ensure Sonic Screwdriver stays present on world load/respawn
  setInterval(function () {
    installHooks();
    ensureInInventory();
  }, 2000);
})(typeof window !== 'undefined' ? window : this);
