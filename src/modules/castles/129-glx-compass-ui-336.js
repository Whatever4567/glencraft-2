
/* GLX-COMPASS-UI-336 (v1.2.336, Dezign): additive minimal top compass pointing to nearby castles & landmarks + phone-polished crafting/inventory framing & touch tooltips.
 * Zero castle edits, zero arm-rig edits, zero deletions, zero extra WebGL draw calls.
 * Off-switches: window.__noCompassUi336 = 1, ?noCompassUi336=1, or localStorage.glen_compassui336 = 'off'. */
(function (W) {
  'use strict';
  if (W.__glxCompassUi336Init) return;
  W.__glxCompassUi336Init = 1;

  function isOff() {
    try {
      if (W.__noCompassUi336) return true;
      if (typeof location !== 'undefined' && /[?&]noCompassUi336=1(?:&|$)/i.test(location.search || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_compassui336') === 'off') return true;
      /* v1.2.340: compass bar is opt-in only (?compass336=1 or window.__compass336 = true) */
      if (W.__compass336) return false;
      if (typeof location !== 'undefined' && /[?&]compass336=(1|true)(?:&|$)/i.test(location.search || '')) return false;
      return true;
    } catch (_) {}
    return true;
  }

  var U = W.__glxCompassUi336 = {
    on: isOff() ? 0 : 1,
    ver: '1.2.336-compassui1',
    pois: 0,
    nearest: null,
    err: null
  };
  if (isOff()) return;

  var CASTLE_META = {
    black: { name: 'Black Keep', col: '#f8cf71' },
    stone: { name: 'Stone Keep', col: '#e8dcc0' },
    moss:  { name: 'Moss Keep',  col: '#7ce896' },
    isle:  { name: 'Loch Isle',  col: '#87bdf7' },
    peak:  { name: 'Summit Keep', col: '#d8e8ff' },
    ruin:  { name: 'Old Ruin',   col: '#c9b79c' }
  };

  var CSS = [
    /* Minimal top compass strip */
    'html.glx-c336-on #glx-top-compass{',
    '  position:absolute;left:50%;top:calc(8px + var(--sat));transform:translateX(-50%);',
    '  width:min(236px,46vw);height:22px;border-radius:999px;overflow:hidden;',
    '  background:rgba(10,14,18,.72);border:1px solid rgba(168,178,198,.26);',
    '  box-shadow:0 4px 14px rgba(0,0,0,.36),inset 0 1px 0 rgba(255,255,255,.09);',
    '  pointer-events:none;z-index:7;',
    '  -webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 14%,#000 86%,transparent 100%);',
    '  mask-image:linear-gradient(90deg,transparent 0%,#000 14%,#000 86%,transparent 100%);',
    '}',
    'html.glx-c336-on body.touch #glx-top-compass{top:calc(74px + var(--sat));width:min(212px,44vw);height:20px;}',
    '@media (max-height:500px),(pointer:coarse){html.glx-c336-on body.touch #glx-top-compass{top:calc(74px + var(--sat));}}',
    'html.glx-c336-on body.inmenu #glx-top-compass,html.glx-c336-on body.inmenu #glx-poi-tag{display:none!important;}',
    'html.glx-c336-on #glx-top-compass .glx-c-center{',
    '  position:absolute;left:50%;top:0;bottom:0;width:1.5px;margin-left:-.75px;',
    '  background:rgba(246,200,68,.75);pointer-events:none;',
    '}',
    'html.glx-c336-on #glx-top-compass .glx-c-tick{',
    '  position:absolute;top:50%;transform:translate(-50%,-50%);',
    '  font-size:9.5px;font-weight:800;letter-spacing:.04em;color:rgba(235,242,248,.72);',
    '  white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.9);',
    '}',
    'html.glx-c336-on #glx-top-compass .glx-c-tick.card{color:#fff7e2;font-size:10.5px;}',
    'html.glx-c336-on #glx-top-compass .glx-c-poi{',
    '  position:absolute;top:50%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;',
    '  transform:rotate(45deg);border-radius:1.5px;',
    '  border:1px solid rgba(0,0,0,.78);box-shadow:0 0 6px rgba(0,0,0,.6);',
    '}',
    'html.glx-c336-on #glx-poi-tag{',
    '  position:absolute;left:50%;top:calc(33px + var(--sat));transform:translateX(-50%);',
    '  padding:1.5px 8px;border-radius:999px;pointer-events:none;z-index:7;',
    '  background:rgba(10,14,18,.72);border:1px solid rgba(246,200,68,.28);',
    '  font-size:10px;font-weight:700;letter-spacing:.03em;color:#f7eccd;',
    '  white-space:nowrap;opacity:0;transition:opacity .16s ease-out;',
    '  text-shadow:0 1px 2px rgba(0,0,0,.85);',
    '}',
    'html.glx-c336-on body.touch #glx-poi-tag{top:calc(96px + var(--sat));font-size:9.5px;}',
    'html.glx-c336-on #glx-poi-tag.on{opacity:1;}',

    /* Phone-polished Crafting & Inventory framing + touch tooltip bar */
    'html.glx-c336-on #craft{padding:calc(8px + var(--sat)) calc(10px + var(--sar)) calc(8px + var(--sab)) calc(10px + var(--sal))!important;}',
    'html.glx-c336-on #craft .panel{',
    '  max-height:calc(100vh - 16px - var(--sat) - var(--sab))!important;',
    '  max-width:min(760px,calc(100vw - 20px - var(--sal) - var(--sar)))!important;',
    '  display:flex!important;flex-direction:column!important;overflow:hidden!important;',
    '  box-sizing:border-box!important;',
    '  box-shadow:0 14px 40px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.18)!important;',
    '}',
    'html.glx-c336-on body.touch #craft .panel{padding:8px 10px!important;gap:6px!important;}',
    'html.glx-c336-on body.touch #craft .tabs{gap:6px!important;margin-bottom:4px!important;}',
    'html.glx-c336-on body.touch #craft .tabs button{padding:4px 9px!important;font-size:11.5px!important;min-height:30px!important;}',
    'html.glx-c336-on #invPane,html.glx-c336-on #recipes{',
    '  overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;',
    '}',
    'html.glx-c336-on body.touch #invHot,html.glx-c336-on body.touch #invGrid{gap:5px!important;}',
    'html.glx-c336-on #craft .gslot:focus,html.glx-c336-on #craft .gslot.glx-tip-active{',
    '  outline:2px solid #f8cf71!important;outline-offset:1px!important;',
    '  box-shadow:0 0 10px rgba(246,200,68,.45)!important;',
    '}',
    'html.glx-c336-on #glx-craft-tip{',
    '  display:flex;align-items:center;justify-content:space-between;gap:8px;',
    '  margin-top:4px;padding:5px 9px;border-radius:8px;',
    '  background:rgba(14,18,22,.82);border:1px solid rgba(246,200,68,.32);',
    '  color:#f5f2e6;font-size:11.5px;line-height:1.25;min-height:24px;',
    '  box-sizing:border-box;text-shadow:none;',
    '}',
    'html.glx-c336-on #glx-craft-tip b{color:#ffe27a;font-weight:800;}',
    'html.glx-c336-on #glx-craft-tip span{color:#b7c9d9;font-size:10.5px;white-space:nowrap;}'
  ].join('\n');

  var CARDINALS = [
    { deg: 0, label: 'N', card: 1 }, { deg: 45, label: 'NE', card: 0 },
    { deg: 90, label: 'E', card: 1 }, { deg: 135, label: 'SE', card: 0 },
    { deg: 180, label: 'S', card: 1 }, { deg: 225, label: 'SW', card: 0 },
    { deg: 270, label: 'W', card: 1 }, { deg: 315, label: 'NW', card: 0 }
  ];

  var compEl = null, tagEl = null, tipEl = null;
  var tickNodes = [], poiNodes = [];
  var cachedPois = [], poiCacheAt = 0;

  function collectPois() {
    var now = performance.now();
    if (cachedPois.length && now - poiCacheAt < 2500) return cachedPois;
    poiCacheAt = now;
    var out = [];
    try {
      var list = null;
      if (W.__gb6 && typeof W.__gb6.castles === 'function') list = W.__gb6.castles();
      if ((!list || !list.length) && typeof g9castles !== 'undefined' && Array.isArray(g9castles)) list = g9castles;
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var c = list[i];
          if (!c || c.length < 3) continue;
          var k = String(c[0] || 'stone');
          var meta = CASTLE_META[k] || { name: 'Highland Keep', col: '#f8cf71' };
          out.push({ name: meta.name, x: +c[1] + 0.5, z: +c[2] + 0.5, col: meta.col });
        }
      }
      /* Add spawn / home landmark if available */
      if (typeof spawnX === 'number' && typeof spawnZ === 'number') {
        out.push({ name: 'Camp', x: spawnX, z: spawnZ, col: '#6ef28b' });
      }
    } catch (_) {}
    cachedPois = out;
    U.pois = out.length;
    return out;
  }

  function ensureDom() {
    document.documentElement.classList.add('glx-c336-on');
    if (!document.getElementById('glx-c336-css')) {
      var st = document.createElement('style');
      st.id = 'glx-c336-css';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var hud = document.getElementById('hud');
    if (hud && !compEl) {
      compEl = document.getElementById('glx-top-compass');
      if (!compEl) {
        compEl = document.createElement('div');
        compEl.id = 'glx-top-compass';
        var ctr = document.createElement('i');
        ctr.className = 'glx-c-center';
        compEl.appendChild(ctr);
        tickNodes = CARDINALS.map(function (c) {
          var s = document.createElement('span');
          s.className = 'glx-c-tick' + (c.card ? ' card' : '');
          s.textContent = c.label;
          compEl.appendChild(s);
          return s;
        });
        hud.appendChild(compEl);
      }
    }
    if (hud && !tagEl) {
      tagEl = document.getElementById('glx-poi-tag');
      if (!tagEl) {
        tagEl = document.createElement('div');
        tagEl.id = 'glx-poi-tag';
        hud.appendChild(tagEl);
      }
    }
    /* Touch-friendly tooltip bar inside #craft .panel */
    var craftPanel = document.querySelector('#craft .panel');
    if (craftPanel && !tipEl) {
      tipEl = document.getElementById('glx-craft-tip');
      if (!tipEl) {
        tipEl = document.createElement('div');
        tipEl.id = 'glx-craft-tip';
        tipEl.innerHTML = '<b>Tap an item or recipe</b><span>Touch tooltip ready</span>';
        var closeRow = craftPanel.lastElementChild;
        if (closeRow) craftPanel.insertBefore(tipEl, closeRow);
        else craftPanel.appendChild(tipEl);
      }
      if (!craftPanel.__glxTipBound) {
        craftPanel.__glxTipBound = 1;
        var showTip = function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('.gslot, #recipes button, .rec, .rcard') : null;
          if (!btn || !tipEl) return;
          var prev = craftPanel.querySelector('.glx-tip-active');
          if (prev && prev !== btn) prev.classList.remove('glx-tip-active');
          btn.classList.add('glx-tip-active');
          var title = btn.title || btn.getAttribute('aria-label') || (btn.querySelector('b') && btn.querySelector('b').textContent) || btn.textContent || '';
          title = title.trim().replace(/\s+/g, ' ').slice(0, 44);
          if (!title) return;
          var cntEl = btn.querySelector('b, .cnt');
          var isBag = !!btn.closest('#invPane');
          var hint = isBag ? 'Tap hotbar slot to equip' : 'Tap to craft';
          if (cntEl && isBag && /^\d+$/.test(cntEl.textContent.trim())) {
            hint = 'Owned: ' + cntEl.textContent.trim() + ' · ' + hint;
          }
          tipEl.innerHTML = '<b>' + title.replace(/</g, '&lt;') + '</b><span>' + hint + '</span>';
        };
        craftPanel.addEventListener('pointerdown', showTip, true);
        craftPanel.addEventListener('mouseover', showTip, true);
        craftPanel.addEventListener('focusin', showTip, true);
      }
    }
  }

  function normAngle(deg) {
    var d = ((deg % 360) + 540) % 360 - 180;
    return d;
  }

  var _lastKey = '';
  function tickCompass() {
    if (document.hidden) return;
    var cr = document.getElementById('craft');
    if (cr && cr.classList.contains('open')) return;
    try {
      if (isOff()) return;
      ensureDom();
      if (!compEl || typeof started === 'undefined' || !started) return;
      if (typeof camera === 'undefined' || !camera || !camera.position) return;

      var yaw = (typeof P !== 'undefined' && P && typeof P.yaw === 'number') ? P.yaw : camera.rotation.y;
      var heading = ((-yaw * 180 / Math.PI) % 360 + 360) % 360;
      var fovHalf = 72; /* degrees visible on each half of compass strip */

      for (var i = 0; i < CARDINALS.length; i++) {
        var rel = normAngle(CARDINALS[i].deg - heading);
        var node = tickNodes[i];
        if (!node) continue;
        if (Math.abs(rel) <= fovHalf + 12) {
          node.style.display = '';
          node.style.left = (50 + (rel / fovHalf) * 50).toFixed(1) + '%';
        } else {
          node.style.display = 'none';
        }
      }

      var pois = collectPois();
      while (poiNodes.length < pois.length) {
        var d = document.createElement('span');
        d.className = 'glx-c-poi';
        compEl.appendChild(d);
        poiNodes.push(d);
      }

      var px = camera.position.x, pz = camera.position.z;
      var bestPoi = null, bestAbs = 22;
      for (var j = 0; j < poiNodes.length; j++) {
        var pn = poiNodes[j];
        if (j >= pois.length) { pn.style.display = 'none'; continue; }
        var poi = pois[j];
        var dx = poi.x - px, dz = poi.z - pz;
        var dist = Math.round(Math.hypot(dx, dz));
        /* World bearing: -Z is North (0 deg), +X is East (90 deg) */
        var bearing = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
        var relP = normAngle(bearing - heading);
        if (Math.abs(relP) <= fovHalf + 6) {
          pn.style.display = '';
          pn.style.left = (50 + (relP / fovHalf) * 50).toFixed(1) + '%';
          pn.style.background = poi.col;
        } else {
          pn.style.display = 'none';
        }
        if (Math.abs(relP) < bestAbs) {
          bestAbs = Math.abs(relP);
          bestPoi = { name: poi.name, dist: dist, col: poi.col };
        }
      }

      U.nearest = bestPoi;
      if (tagEl) {
        if (bestPoi) {
          tagEl.textContent = bestPoi.name + ' · ' + bestPoi.dist + 'm';
          tagEl.style.borderColor = bestPoi.col;
          tagEl.classList.add('on');
        } else {
          tagEl.classList.remove('on');
        }
      }
    } catch (e) {
      U.err = String((e && e.message) || e);
    }
  }

  function init() {
    ensureDom();
    /* Smooth 15Hz compass update — negligible CPU, zero WebGL cost */
    setInterval(tickCompass, 66);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : this);
