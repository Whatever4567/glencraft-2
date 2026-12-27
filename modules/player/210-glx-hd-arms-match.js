
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var qs = '';
  try { qs = String((W.location && W.location.search) || ''); } catch (_) {}
  function isOff() {
    if (W.__noHdArmsMatch) return true;
    if (/[?&]noHdArmsMatch=(1|true|yes)?(&|#|$)/i.test(qs)) return true;
    try { if (W.localStorage && W.localStorage.getItem('glen_nohdarmsmatch') === '1') return true; } catch (_) {}
    return false;
  }

  var U = W.__hdArmsMatch = {
    version: '1.2.346',
    active: false,
    bypassed: false,
    armsUpgraded: 0,
    meshesSwapped: 0,
    playerModelSynced: false,
    playerTones: null,
    mapHandEnabled: false,
    jetpackFixActive: false,
    jetpackSwaps: 0,
    errors: []
  };
  function ERR(tag, e) {
    if (U.errors.length < 12) U.errors.push(tag + ':' + (e && e.message ? e.message : String(e)));
  }

  if (isOff()) {
    U.bypassed = true;
    return;
  }
  U.active = true;

  // Fix 1: Re-enable the new 1P hand (glx-fp-viewmodel-333) when holding the Map (IT.MAP / 410)
  try {
    if (typeof W.__noMapFix340 === 'undefined') {
      W.__noMapFix340 = true;
      U.mapHandEnabled = true;
    } else if (W.__noMapFix340) {
      U.mapHandEnabled = true;
    }
  } catch (e) { ERR('mapFlag', e); }

  function T3() { return (typeof THREE !== 'undefined' && THREE) || W.THREE || null; }
  function getSelId() { try { return typeof selId !== 'undefined' ? (+selId || 0) : (+W.selId || 0); } catch (_) { return 0; } }
  function getHeld() { try { return typeof held !== 'undefined' ? held : (W.held || null); } catch (_) { return null; } }
  function getIT() { try { return (typeof IT !== 'undefined' && IT) || W.IT || {}; } catch (_) { return {}; } }
  function getWorldModel() { try { return (typeof worldModel !== 'undefined' && worldModel) || W.worldModel || null; } catch (_) { return null; } }
  function getCharModel() { try { return (typeof charModel !== 'undefined' && charModel) || W.charModel || null; } catch (_) { return null; } }

  function isJetpackId(id) {
    id = +id || 0;
    if (!id) return false;
    var it = getIT();
    return id === 291 || (it.JETPACK && id === it.JETPACK) || (it.GJET && id === it.GJET) || (it.GOLDJET && id === it.GOLDJET);
  }
  function isGoldJetpackId(id) {
    id = +id || 0;
    var it = getIT();
    return !!((it.GJET && id === it.GJET) || (it.GOLDJET && id === it.GOLDJET));
  }

  function skipMat(m) {
    if (!m) return m;
    if (!m.userData) m.userData = {};
    m.userData.__mcSkip = 1;
    m.userData.__hdArmsMatch = 1;
    return m;
  }

  function prng(seed) {
    var x = seed | 0;
    return function () {
      x = (x * 1664525 + 1013904223) | 0;
      return ((x >>> 8) & 0xffffff) / 0x1000000;
    };
  }

  function clamp255(v) { return v < 0 ? 0 : (v > 255 ? 255 : (v | 0)); }
  function rgbCss(r, g, b, a) {
    if (a !== undefined) return 'rgba(' + clamp255(r) + ',' + clamp255(g) + ',' + clamp255(b) + ',' + a.toFixed(3) + ')';
    return 'rgb(' + clamp255(r) + ',' + clamp255(g) + ',' + clamp255(b) + ')';
  }

  // Exact baseline tones measured from scottish-buff-with-jetpack.glb:
  //   Scottish_Linen_v4 (linen_bc), FP_ArmSkin_v4 (skin_bc), Pack_HarnessLeather (leather_basecolor)
  var TONES = {
    linen:   { r: 194, g: 179, b: 148 },
    skin:    { r: 168, g: 116, b: 83  },
    leather: { r: 74,  g: 46,  b: 27  }
  };

  // Sample non-black interior UV island pixels from a loaded 3P player model texture
  function sampleTexMean(tex) {
    try {
      if (!tex || !tex.image) return null;
      var img = tex.image;
      var w = img.naturalWidth || img.width || 0;
      var h = img.naturalHeight || img.height || 0;
      if (w < 8 || h < 8) return null;
      var c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      var ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 64, 64);
      var data = ctx.getImageData(0, 0, 64, 64).data;
      var sr = 0, sg = 0, sb = 0, n = 0;
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        // Ignore black UV atlas gutter pixels and transparent pixels
        if (a < 180 || (r + g + b) < 55) continue;
        sr += r; sg += g; sb += b; n++;
      }
      if (n < 32) return null;
      return { r: Math.round(sr / n), g: Math.round(sg / n), b: Math.round(sb / n) };
    } catch (_) {
      return null;
    }
  }

  function harvestPlayerTones() {
    var models = [getWorldModel(), getCharModel()];
    var foundLinen = null, foundSkin = null, foundLeather = null;
    for (var mi = 0; mi < models.length; mi++) {
      var root = models[mi];
      if (!root || typeof root.traverse !== 'function') continue;
      root.traverse(function (o) {
        if (!o || !o.isMesh || !o.material) return;
        var list = Array.isArray(o.material) ? o.material : [o.material];
        for (var k = 0; k < list.length; k++) {
          var mat = list[k];
          if (!mat || !mat.name) continue;
          var nm = String(mat.name);
          if (!foundLinen && /Scottish_Linen/i.test(nm) && mat.map) {
            foundLinen = sampleTexMean(mat.map);
          } else if (!foundSkin && (/FP_ArmSkin/i.test(nm) || /HeadSkin/i.test(nm)) && mat.map) {
            var s = sampleTexMean(mat.map);
            if (s && s.r > s.b + 15) foundSkin = s;
          } else if (!foundLeather && (/HarnessLeather|BrownLeather|BracerLeather/i.test(nm)) && mat.map) {
            foundLeather = sampleTexMean(mat.map);
          }
        }
      });
      if (foundLinen && foundSkin) break;
    }
    if (!foundLinen && !foundSkin) return false;
    // Blend 70% live sampled tone + 30% baseline for balanced daylight viewmodel lighting
    if (foundLinen) {
      TONES.linen = {
        r: Math.round(foundLinen.r * 0.72 + TONES.linen.r * 0.28),
        g: Math.round(foundLinen.g * 0.72 + TONES.linen.g * 0.28),
        b: Math.round(foundLinen.b * 0.72 + TONES.linen.b * 0.28)
      };
    }
    if (foundSkin) {
      TONES.skin = {
        r: Math.round(foundSkin.r * 0.72 + TONES.skin.r * 0.28),
        g: Math.round(foundSkin.g * 0.72 + TONES.skin.g * 0.28),
        b: Math.round(foundSkin.b * 0.72 + TONES.skin.b * 0.28)
      };
    }
    if (foundLeather) {
      TONES.leather = {
        r: Math.round(foundLeather.r * 0.7 + TONES.leather.r * 0.3),
        g: Math.round(foundLeather.g * 0.7 + TONES.leather.g * 0.3),
        b: Math.round(foundLeather.b * 0.7 + TONES.leather.b * 0.3)
      };
    }
    U.playerModelSynced = true;
    U.playerTones = {
      linen: rgbCss(TONES.linen.r, TONES.linen.g, TONES.linen.b),
      skin: rgbCss(TONES.skin.r, TONES.skin.g, TONES.skin.b),
      leather: rgbCss(TONES.leather.r, TONES.leather.g, TONES.leather.b)
    };
    return true;
  }

  function mkTex(T, canvas, srgb, rx, ry) {
    var t = new T.CanvasTexture(canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.anisotropy = 4;
    if (srgb) { try { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; } catch (_) {} }
    t.needsUpdate = true;
    return t;
  }

  var PACK = null;
  function buildArmMaterials(T) {
    var R = prng(34601);
    var S = 512;

    // 1. WEATHERED HIGHLAND LINEN ALBEDO (matches Scottish_Linen_v4: organic cloth mottling + natural slub weave + soft drape folds)
    var la = document.createElement('canvas'); la.width = S; la.height = S;
    var lc = la.getContext('2d');
    var lr0 = TONES.linen.r, lg0 = TONES.linen.g, lb0 = TONES.linen.b;
    lc.fillStyle = rgbCss(lr0, lg0, lb0);
    lc.fillRect(0, 0, S, S);

    // Organic weathered cloth mottling (tiled across edges for seamless wrapping)
    for (var i = 0; i < 65; i++) {
      var mx = R() * S, my = R() * S, mr = 38 + R() * 110;
      var dk = R() < 0.56;
      var alpha = 0.06 + R() * 0.11;
      var col = dk ? rgbCss(lr0 * 0.72, lg0 * 0.70, lb0 * 0.66, alpha) : rgbCss(lr0 * 1.12, lg0 * 1.11, lb0 * 1.09, alpha);
      for (var ox = -1; ox <= 1; ox++) {
        for (var oy = -1; oy <= 1; oy++) {
          var cx = mx + ox * S, cy = my + oy * S;
          if (cx + mr < 0 || cx - mr > S || cy + mr < 0 || cy - mr > S) continue;
          var grd = lc.createRadialGradient(cx, cy, 0, cx, cy, mr);
          grd.addColorStop(0, col);
          grd.addColorStop(1, 'rgba(0,0,0,0)');
          lc.fillStyle = grd;
          lc.fillRect(cx - mr, cy - mr, mr * 2, mr * 2);
        }
      }
    }

    // Natural hand-loomed linen warp & weft slub threads (organic spacing, NOT synthetic checkerboard)
    for (var ty = 0; ty < S; ty += 2) {
      var wVar = (R() - 0.5) * 26;
      lc.fillStyle = rgbCss(lr0 + wVar, lg0 + wVar * 0.96, lb0 + wVar * 0.88, 0.24 + R() * 0.18);
      lc.fillRect(0, ty, S, 1);
      if (R() < 0.28) {
        var sx = R() * S, slen = 18 + R() * 75;
        lc.fillStyle = rgbCss(lr0 - 34, lg0 - 36, lb0 - 38, 0.22);
        lc.fillRect(sx, ty, slen, 1);
      }
    }
    for (var tx = 0; tx < S; tx += 2) {
      var hVar = (R() - 0.5) * 24;
      lc.fillStyle = rgbCss(lr0 + hVar, lg0 + hVar * 0.96, lb0 + hVar * 0.88, 0.22 + R() * 0.16);
      lc.fillRect(tx, 0, 1, S);
    }

    // Soft draped cloth fold shadows (matching the organic folds visible in player_linen_bc.jpg)
    for (var f = 0; f < 9; f++) {
      var fx = R() * S, fw = 26 + R() * 44;
      var fg = lc.createLinearGradient(fx - fw, 0, fx + fw, 0);
      fg.addColorStop(0, 'rgba(65,52,36,0)');
      fg.addColorStop(0.45, rgbCss(lr0 * 0.52, lg0 * 0.48, lb0 * 0.42, 0.14 + R() * 0.10));
      fg.addColorStop(0.55, rgbCss(lr0 * 1.14, lg0 * 1.12, lb0 * 1.08, 0.08));
      fg.addColorStop(1, 'rgba(65,52,36,0)');
      lc.fillStyle = fg;
      lc.fillRect(fx - fw, 0, fw * 2, S);
    }

    // Fine natural flax grain & raw linen flecks
    var lid = lc.getImageData(0, 0, S, S), ld = lid.data;
    for (var p = 0; p < ld.length; p += 4) {
      var gn = (R() - 0.5) * 18;
      ld[p] = clamp255(ld[p] + gn);
      ld[p + 1] = clamp255(ld[p + 1] + gn * 0.95);
      ld[p + 2] = clamp255(ld[p + 2] + gn * 0.88);
    }
    lc.putImageData(lid, 0, 0);

    // Linen bump map (fine woven slub relief)
    var lb = document.createElement('canvas'); lb.width = S; lb.height = S;
    var lbc = lb.getContext('2d');
    lbc.fillStyle = '#808080'; lbc.fillRect(0, 0, S, S);
    for (var by = 0; by < S; by += 2) {
      var bv = 112 + ((R() * 34) | 0);
      lbc.fillStyle = rgbCss(bv, bv, bv, 0.7);
      lbc.fillRect(0, by, S, 1);
    }
    for (var bx = 0; bx < S; bx += 2) {
      var bv2 = 104 + ((R() * 44) | 0);
      lbc.fillStyle = rgbCss(bv2, bv2, bv2, 0.55);
      lbc.fillRect(bx, 0, 1, S);
    }

    // Rolled cuff albedo (slightly richer weathered linen with subtle hem fold shadow)
    var ca = document.createElement('canvas'); ca.width = S; ca.height = S;
    var cc = ca.getContext('2d');
    cc.drawImage(la, 0, 0);
    cc.fillStyle = 'rgba(70,56,38,0.14)';
    cc.fillRect(0, 0, S, S);
    var edgeTop = cc.createLinearGradient(0, 0, 0, 48);
    edgeTop.addColorStop(0, 'rgba(42,32,20,0.34)');
    edgeTop.addColorStop(1, 'rgba(42,32,20,0)');
    cc.fillStyle = edgeTop; cc.fillRect(0, 0, S, 48);
    var edgeBot = cc.createLinearGradient(0, S - 48, 0, S);
    edgeBot.addColorStop(0, 'rgba(42,32,20,0)');
    edgeBot.addColorStop(1, 'rgba(42,32,20,0.34)');
    cc.fillStyle = edgeBot; cc.fillRect(0, S - 48, S, 48);

    // 2. SUN-WEATHERED SCOTTISH ARM SKIN ALBEDO (matches FP_ArmSkin_v4: warm natural skin tone, organic mottling, pores & knuckle creases)
    var sa = document.createElement('canvas'); sa.width = S; sa.height = S;
    var sc = sa.getContext('2d');
    var sr0 = TONES.skin.r, sg0 = TONES.skin.g, sb0 = TONES.skin.b;
    sc.fillStyle = rgbCss(sr0, sg0, sb0);
    sc.fillRect(0, 0, S, S);

    // Organic dermal tonal variation (warm undertones + subtle tanned highlights + natural shadow depth)
    for (var si = 0; si < 75; si++) {
      var sx2 = R() * S, sy2 = R() * S, sr2 = 34 + R() * 105;
      var pick = R();
      var scol = pick < 0.38
        ? rgbCss(sr0 * 0.78, sg0 * 0.72, sb0 * 0.68, 0.08 + R() * 0.10)
        : (pick < 0.72
          ? rgbCss(sr0 * 1.14, sg0 * 1.10, sb0 * 1.06, 0.07 + R() * 0.09)
          : rgbCss(sr0 * 1.06, sg0 * 0.84, sb0 * 0.76, 0.06 + R() * 0.08));
      for (var ox2 = -1; ox2 <= 1; ox2++) {
        for (var oy2 = -1; oy2 <= 1; oy2++) {
          var cx2 = sx2 + ox2 * S, cy2 = sy2 + oy2 * S;
          if (cx2 + sr2 < 0 || cx2 - sr2 > S || cy2 + sr2 < 0 || cy2 - sr2 > S) continue;
          var sgrd = sc.createRadialGradient(cx2, cy2, 0, cx2, cy2, sr2);
          sgrd.addColorStop(0, scol);
          sgrd.addColorStop(1, 'rgba(0,0,0,0)');
          sc.fillStyle = sgrd;
          sc.fillRect(cx2 - sr2, cy2 - sr2, sr2 * 2, sr2 * 2);
        }
      }
    }

    // Natural skin micro-grain
    var sid = sc.getImageData(0, 0, S, S), sd = sid.data;
    for (var sp = 0; sp < sd.length; sp += 4) {
      var sn = (R() - 0.5) * 16;
      sd[sp] = clamp255(sd[sp] + sn);
      sd[sp + 1] = clamp255(sd[sp + 1] + sn * 0.85);
      sd[sp + 2] = clamp255(sd[sp + 2] + sn * 0.75);
    }
    sc.putImageData(sid, 0, 0);

    // Fine organic pores & subtle sun freckles (matches FP_ArmSkin_v4 fine texture)
    for (var po = 0; po < 3200; po++) {
      var px = R() * S, py = R() * S;
      sc.fillStyle = rgbCss(sr0 * 0.62, sg0 * 0.54, sb0 * 0.48, 0.08 + R() * 0.12);
      sc.fillRect(px, py, 1 + (R() < 0.25 ? 1 : 0), 1);
    }
    for (var fr = 0; fr < 180; fr++) {
      var frx = R() * S, fry = R() * S, frr = 1 + R() * 1.8;
      sc.fillStyle = rgbCss(sr0 * 0.70, sg0 * 0.58, sb0 * 0.46, 0.12 + R() * 0.12);
      sc.beginPath(); sc.arc(frx, fry, frr, 0, Math.PI * 2); sc.fill();
    }

    // Subtle soft skin crease lines (knuckle / wrist / palm creases)
    sc.lineCap = 'round';
    for (var cr = 0; cr < 32; cr++) {
      var crx = R() * S, cry = R() * S, crL = 26 + R() * 54;
      sc.strokeStyle = rgbCss(sr0 * 0.58, sg0 * 0.48, sb0 * 0.42, 0.10 + R() * 0.09);
      sc.lineWidth = 1.1 + R() * 1.0;
      sc.beginPath();
      sc.moveTo(crx, cry);
      sc.quadraticCurveTo(crx + crL * 0.5, cry + (R() - 0.5) * 7, crx + crL, cry + (R() - 0.5) * 5);
      sc.stroke();
    }

    // Skin bump map (natural micro-pores + gentle crease relief)
    var sb = document.createElement('canvas'); sb.width = S; sb.height = S;
    var sbc = sb.getContext('2d');
    sbc.fillStyle = '#808080'; sbc.fillRect(0, 0, S, S);
    var sbid = sbc.getImageData(0, 0, S, S), sbd = sbid.data;
    for (var bp = 0; bp < sbd.length; bp += 4) {
      var bv3 = clamp255(128 + (R() - 0.5) * 28);
      sbd[bp] = sbd[bp + 1] = sbd[bp + 2] = bv3;
    }
    sbc.putImageData(sbid, 0, 0);
    for (var po2 = 0; po2 < 2400; po2++) {
      var pv = 84 + ((R() * 28) | 0);
      sbc.fillStyle = rgbCss(pv, pv, pv);
      sbc.fillRect(R() * S, R() * S, 1, 1);
    }

    // 3. PEBBLED HIGHLAND SADDLE LEATHER (matches Pack_HarnessLeather / Scottish_BrownLeather_4a2e1b)
    var lea = document.createElement('canvas'); lea.width = 256; lea.height = 256;
    var lec = lea.getContext('2d');
    var er0 = TONES.leather.r, eg0 = TONES.leather.g, eb0 = TONES.leather.b;
    lec.fillStyle = rgbCss(er0, eg0, eb0);
    lec.fillRect(0, 0, 256, 256);
    var leb = document.createElement('canvas'); leb.width = 256; leb.height = 256;
    var lebc = leb.getContext('2d');
    lebc.fillStyle = '#707070'; lebc.fillRect(0, 0, 256, 256);
    for (var pg = 0; pg < 1400; pg++) {
      var lx = R() * 256, ly = R() * 256, lr2 = 1.5 + R() * 2.8;
      var hi = R() < 0.55;
      lec.fillStyle = hi ? rgbCss(er0 * 1.28, eg0 * 1.24, eb0 * 1.18, 0.35) : rgbCss(er0 * 0.62, eg0 * 0.58, eb0 * 0.55, 0.38);
      lec.beginPath(); lec.arc(lx, ly, lr2, 0, Math.PI * 2); lec.fill();
      var lv = hi ? 158 : 88;
      lebc.fillStyle = rgbCss(lv, lv, lv, 0.55);
      lebc.beginPath(); lebc.arc(lx, ly, lr2, 0, Math.PI * 2); lebc.fill();
    }

    var linenMap = mkTex(T, la, true, 2, 2);
    var cuffMap  = mkTex(T, ca, true, 2, 1);
    var linenBump = mkTex(T, lb, false, 3, 3);
    var skinMap  = mkTex(T, sa, true, 2, 2);
    var skinBump = mkTex(T, sb, false, 2, 2);
    var leatherMap = mkTex(T, lea, true, 2, 1);
    var leatherBump = mkTex(T, leb, false, 2, 1);

    var mats = {
      linen: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: linenMap,
        bumpMap: linenBump,
        bumpScale: 0.010,
        roughness: 0.90,
        metalness: 0.0
      })),
      cuff: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: cuffMap,
        bumpMap: linenBump,
        bumpScale: 0.012,
        roughness: 0.91,
        metalness: 0.0
      })),
      leather: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: leatherMap,
        bumpMap: leatherBump,
        bumpScale: 0.011,
        roughness: 0.62,
        metalness: 0.05
      })),
      stitch: skipMat(new T.MeshStandardMaterial({
        color: 0x746148,
        roughness: 0.86,
        metalness: 0.0
      })),
      skin: skipMat(new T.MeshStandardMaterial({
        color: 0xffffff,
        map: skinMap,
        bumpMap: skinBump,
        bumpScale: 0.0055,
        roughness: 0.80,
        metalness: 0.0
      })),
      skinDark: skipMat(new T.MeshStandardMaterial({
        color: 0xdcc4b4,
        map: skinMap,
        bumpMap: skinBump,
        bumpScale: 0.0055,
        roughness: 0.82,
        metalness: 0.0
      })),
      nail: skipMat(new T.MeshStandardMaterial({
        color: 0xc8997e,
        roughness: 0.42,
        metalness: 0.0
      }))
    };

    return {
      mats: mats,
      textures: [linenMap, cuffMap, linenBump, skinMap, skinBump, leatherMap, leatherBump]
    };
  }

  // Classify each existing arm/hand sub-mesh purely by role (ZERO transform or geometry changes!)
  function upgradeArmGroup(armRoot, mats) {
    if (!armRoot || !armRoot.children) return 0;
    var swapped = 0;

    // Direct children of vm333_armR / vm333_armL: sleeve, cuff, 2 stitch tori, leather trim, wrist, wristCap, handG
    for (var i = 0; i < armRoot.children.length; i++) {
      var ch = armRoot.children[i];
      if (!ch) continue;
      if (ch.name === 'vm333_handR' || ch.name === 'vm333_handL') {
        // Walk ONLY the hand anatomy sub-meshes (skip vm333_gripR / vm333_gripL sockets completely!)
        var stack = ch.children ? ch.children.slice() : [];
        while (stack.length) {
          var node = stack.pop();
          if (!node) continue;
          if (node.name === 'vm333_gripR' || node.name === 'vm333_gripL') continue;
          if (node.isMesh && node.material && !node.userData.__hdArmSkip) {
            var m = node.material;
            var gtype = (node.geometry && node.geometry.type) || '';
            // Fingernail: small BoxGeometry with smooth roughness (< 0.42) & no texture map
            if (gtype === 'BoxGeometry' && !m.map && typeof m.roughness === 'number' && m.roughness < 0.45) {
              node.material = mats.nail;
            } else if (gtype === 'SphereGeometry' && m.color && m.color.r < 0.94 && m.color.g < 0.84) {
              // Inner palm crease pad (originally color 0xe6c3a8)
              node.material = mats.skinDark;
            } else {
              node.material = mats.skin;
            }
            swapped++;
          }
          if (node.children && node.children.length) {
            for (var ci = 0; ci < node.children.length; ci++) stack.push(node.children[ci]);
          }
        }
        continue;
      }

      if (!ch.isMesh) continue;
      var gt = (ch.geometry && ch.geometry.type) || '';
      var pz = ch.position ? ch.position.z : 0;
      if (gt === 'TorusGeometry') {
        ch.material = mats.stitch;
        swapped++;
      } else if (gt === 'SphereGeometry') {
        ch.material = mats.skin;
        swapped++;
      } else if (gt === 'CylinderGeometry') {
        if (pz > 0.12) {
          ch.material = mats.linen;
        } else if (pz > 0.025) {
          ch.material = mats.cuff;
        } else if (pz > 0.005) {
          ch.material = mats.leather;
        } else {
          ch.material = mats.skin;
        }
        swapped++;
      }
    }
    return swapped;
  }

  // Fix 2: Sculpted 3D Jetpack held model (styled after scottish-buff-with-jetpack.glb)
  var jetpackCache = { std: null, gold: null };
  function buildJetpackHeld(T, gold) {
    var key = gold ? 'gold' : 'std';
    if (jetpackCache[key]) return jetpackCache[key];

    var g = new T.Group();
    g.name = gold ? 'glx_hd_jetpack_gold' : 'glx_hd_jetpack_std';
    g.frustumCulled = false;

    var gunmetal = skipMat(new T.MeshStandardMaterial({
      color: gold ? 0xd9a838 : 0x56606a,
      roughness: gold ? 0.28 : 0.34,
      metalness: gold ? 0.90 : 0.85
    }));
    var brass = skipMat(new T.MeshStandardMaterial({
      color: gold ? 0xf2cf66 : 0x9e6629,
      roughness: 0.28,
      metalness: 0.92
    }));
    var leather = skipMat(new T.MeshStandardMaterial({
      color: 0x4a2e1b,
      roughness: 0.65,
      metalness: 0.05
    }));
    var coreGlow = skipMat(new T.MeshStandardMaterial({
      color: gold ? 0xffa830 : 0x1b6bff,
      emissive: gold ? 0xd96810 : 0x1458e8,
      emissiveIntensity: 0.9,
      roughness: 0.32,
      metalness: 0.1
    }));
    var nozzleDark = skipMat(new T.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.45,
      metalness: 0.82
    }));

    function addM(geo, mat, px, py, pz, rx, ry, rz) {
      var m = new T.Mesh(geo, mat);
      m.position.set(px || 0, py || 0, pz || 0);
      if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
      m.frustumCulled = false;
      m.castShadow = false;
      m.receiveShadow = false;
      g.add(m);
      return m;
    }

    // Twin vertical thruster cylinders
    for (var sx = -1; sx <= 1; sx += 2) {
      var x = sx * 0.044;
      addM(new T.CylinderGeometry(0.029, 0.031, 0.145, 16), gunmetal, x, 0.015, 0);
      // Rounded dome cap on top of each tank
      addM(new T.SphereGeometry(0.029, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), brass, x, 0.087, 0);
      // Brass compression rings around tank
      addM(new T.TorusGeometry(0.0305, 0.0035, 6, 18), brass, x, 0.055, 0, Math.PI / 2, 0, 0);
      addM(new T.TorusGeometry(0.0315, 0.0035, 6, 18), brass, x, -0.028, 0, Math.PI / 2, 0, 0);
      // Tapered exhaust nozzle cone at bottom
      addM(new T.CylinderGeometry(0.017, 0.026, 0.038, 14), nozzleDark, x, -0.074, 0);
      // Subtle thruster inner glow ring
      addM(new T.CylinderGeometry(0.014, 0.019, 0.008, 12), coreGlow, x, -0.091, 0);
    }

    // Central manifold bridge & power core cell
    addM(new T.BoxGeometry(0.056, 0.095, 0.040), gunmetal, 0, 0.020, -0.004);
    addM(new T.CylinderGeometry(0.018, 0.018, 0.056, 14), coreGlow, 0, 0.026, 0.016);
    addM(new T.TorusGeometry(0.020, 0.0032, 6, 16), brass, 0, 0.026, 0.018, 0, 0, 0);

    // Top arched brass fuel pipe connecting twin tanks
    addM(new T.CylinderGeometry(0.006, 0.006, 0.088, 10), brass, 0, 0.078, 0, 0, 0, Math.PI / 2);

    // Stitched Highland leather carry grip & harness straps
    addM(new T.BoxGeometry(0.086, 0.018, 0.046), leather, 0, -0.010, -0.002);
    addM(new T.BoxGeometry(0.016, 0.088, 0.012), leather, -0.024, 0.018, -0.024);
    addM(new T.BoxGeometry(0.016, 0.088, 0.012), leather, 0.024, 0.018, -0.024);

    // Seated cleanly inside vm333_gripR closed palm without shifting gripR itself
    g.position.set(0.0, 0.025, -0.010);
    g.rotation.set(0.18, 0.35, -0.08);
    g.scale.setScalar(1.0);
    g.visible = false;

    jetpackCache[key] = g;
    return g;
  }

  // Runtime hooks on vmScene (zero rAF, zero per-frame allocations, zero full-scene traversal!)
  var hookedVmScene = null;
  var armRRef = null, armLRef = null, gripRRef = null;
  var lastToneCheckMs = 0;
  var hiddenToolsHolder = null, prevToolsVis = true;
  var hiddenHeldObj = null, prevHeldVis = true;
  var activeJetMesh = null;

  function applyArmTextures(T) {
    if (!armRRef && !armLRef) return;
    if (!PACK) PACK = buildArmMaterials(T);
    var n = 0;
    if (armRRef) n += upgradeArmGroup(armRRef, PACK.mats);
    if (armLRef) n += upgradeArmGroup(armLRef, PACK.mats);
    U.meshesSwapped = n;
    U.armsUpgraded = (armRRef ? 1 : 0) + (armLRef ? 1 : 0);
  }

  function refreshTonesFromPlayerModel(T) {
    if (U.playerModelSynced) return;
    var now = Date.now();
    if (now - lastToneCheckMs < 900) return;
    lastToneCheckMs = now;
    if (harvestPlayerTones()) {
      // Rebuild arm textures once using Frankie's live 3P player model colors
      var oldPack = PACK;
      PACK = buildArmMaterials(T);
      applyArmTextures(T);
      if (oldPack && oldPack.textures) {
        for (var i = 0; i < oldPack.textures.length; i++) {
          try { oldPack.textures[i].dispose(); } catch (_) {}
        }
      }
    }
  }

  function onBeforeVmRender() {
    if (isOff()) return;
    var T = T3();
    if (!T) return;

    // Lazy sync once 3P player model GLB finishes loading
    refreshTonesFromPlayerModel(T);

    // Fix 2: Jetpack held item (hide wrong obsidian sword from glx-fp-tools-335 & show sculpted 3D Jetpack!)
    var id = getSelId();
    if (isJetpackId(id) && gripRRef) {
      U.jetpackFixActive = true;
      // Hide glx-fp-tools-335 sword holder
      var toolsHolder = gripRRef.getObjectByName('glx_fp_tools_335_holder');
      if (toolsHolder && toolsHolder.visible) {
        hiddenToolsHolder = toolsHolder;
        prevToolsVis = toolsHolder.visible;
        toolsHolder.visible = false;
      }
      // Hide raw held sprite/mesh during vmScene pass
      var h = getHeld();
      if (h && h.parent === gripRRef && h.visible) {
        hiddenHeldObj = h;
        prevHeldVis = h.visible;
        h.visible = false;
      }
      // Show sculpted 3D Jetpack model in closed palm
      var jMesh = buildJetpackHeld(T, isGoldJetpackId(id));
      if (jMesh.parent !== gripRRef) gripRRef.add(jMesh);
      if (activeJetMesh && activeJetMesh !== jMesh) activeJetMesh.visible = false;
      jMesh.visible = true;
      activeJetMesh = jMesh;
      U.jetpackSwaps++;
    } else if (activeJetMesh) {
      activeJetMesh.visible = false;
      activeJetMesh = null;
      U.jetpackFixActive = false;
    }
  }

  function onAfterVmRender() {
    if (hiddenToolsHolder) {
      hiddenToolsHolder.visible = prevToolsVis;
      hiddenToolsHolder = null;
    }
    if (hiddenHeldObj) {
      hiddenHeldObj.visible = prevHeldVis;
      hiddenHeldObj = null;
    }
  }

  function attachToVmScene(sc) {
    if (!sc || !sc.isScene || sc === hookedVmScene) return;
    if (sc.userData && sc.userData.__hdArmsChecked) return;

    var rig = null;
    for (var i = 0; i < sc.children.length; i++) {
      if (sc.children[i] && sc.children[i].name === 'glx_fp_viewmodel_333') {
        rig = sc.children[i];
        break;
      }
    }
    if (!rig) {
      if (!sc.userData) sc.userData = {};
      sc.userData.__hdArmsChecked = 1;
      return;
    }

    var T = T3();
    if (!T) return;

    hookedVmScene = sc;
    armRRef = rig.getObjectByName('vm333_armR');
    armLRef = rig.getObjectByName('vm333_armL');
    gripRRef = rig.getObjectByName('vm333_gripR');

    // Attempt immediate 3P player model tone harvest, then apply upgraded arm textures
    try { harvestPlayerTones(); } catch (e) { ERR('tones', e); }
    try { applyArmTextures(T); } catch (e) { ERR('apply', e); }

    // Chain vmScene.onBeforeRender / onAfterRender so we run AFTER all proto.render wrappers!
    var prevBefore = sc.onBeforeRender;
    sc.onBeforeRender = function () {
      if (typeof prevBefore === 'function') prevBefore.apply(this, arguments);
      try { onBeforeVmRender(); } catch (e) { ERR('before', e); }
    };
    var prevAfter = sc.onAfterRender;
    sc.onAfterRender = function () {
      try { onAfterVmRender(); } catch (e) { ERR('after', e); }
      if (typeof prevAfter === 'function') prevAfter.apply(this, arguments);
    };
  }

  // Install lightweight WebGLRenderer.prototype.render discovery hook (self-bypasses once vmScene is hooked!)
  function install() {
    if (isOff()) return;
    var T = T3();
    if (!T || !T.WebGLRenderer || !T.WebGLRenderer.prototype) return;
    var proto = T.WebGLRenderer.prototype;
    if (!W.__hdArmsMatchHooked && proto.render && !proto.render.__hdArmsMatch) { W.__hdArmsMatchHooked = 1;
      var orig = proto.render;
      var wrapped = function (sc, cam) {
        if (!hookedVmScene && sc && sc.isScene) {
          try { attachToVmScene(sc); } catch (e) { ERR('attach', e); }
        }
        return orig.apply(this, arguments);
      };
      wrapped.__hdArmsMatch = true;
      proto.render = wrapped;
    }
  }

  install();
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', install, { once: true });
    W.addEventListener('load', install, { once: true });
  }
})();
