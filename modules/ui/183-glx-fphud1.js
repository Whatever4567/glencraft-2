
/* GLX-FPHUD1 (v1.2.336, Dezign): additive first-person HUD feel — crisp bare-hands vs tool hotbar selection, subtle hit/mining crosshair feedback, and clean phone spacing.
 * Off-switches: window.__noFpHud = 1, ?noFpHud=1, or localStorage.glen_fphud = 'off'. */
(function (W) {
  'use strict';
  if (W.__glxFpHudInit) return;
  W.__glxFpHudInit = 1;

  function isOff() {
    try {
      if (W.__noFpHud) return true;
      if (typeof location !== 'undefined' && /[?&]noFpHud=1(?:&|$)/i.test(location.search || '')) return true;
      if (typeof localStorage !== 'undefined' && localStorage.getItem('glen_fphud') === 'off') return true;
    } catch (_) {}
    return false;
  }

  var U = W.__glxFpHud = {
    on: isOff() ? 0 : 1,
    ver: '1.2.336-fphud2',
    mode: 'hands',
    mining: 0,
    hitPulse: 0,
    hooked: { hotbar: 0, hit: 0, swing: 0 },
    err: null
  };
  if (isOff()) return;

  var HAND_SVG = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f5efe0' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M18 11.5V6.5a1.25 1.25 0 0 0-2.5 0V11'/%3E%3Cpath d='M15.5 10.5V4.75a1.25 1.25 0 0 0-2.5 0V10.5'/%3E%3Cpath d='M13 10.5V5.5a1.25 1.25 0 0 0-2.5 0v6'/%3E%3Cpath d='M10.5 11.5V7.5a1.25 1.25 0 0 0-2.5 0v6.25'/%3E%3Cpath d='M8 13.75l-1.35-1.35a1.3 1.3 0 0 0-1.85 1.85l2.9 3.6A5 5 0 0 0 11.6 20h1.4a5 5 0 0 0 5-5v-3.5'/%3E%3C/svg%3E\")";

  var CSS = [
    /* Root class guard so off-switch restores 100% original HUD */
    'html.glx-fphud-on #hotbar{',
    '  background:rgba(10,14,18,.84)!important;',
    '  border:1px solid rgba(255,255,255,.16)!important;',
    '  border-radius:12px!important;',
    '  padding:4px 5px!important;',
    '  gap:4px!important;',
    '  box-shadow:0 6px 20px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.11)!important;',
    '}',
    'html.glx-fphud-on #hotbar .slot{',
    '  border:1.5px solid rgba(255,255,255,.16)!important;',
    '  border-radius:8px!important;',
    '  background-color:rgba(18,24,28,.86)!important;',
    '  box-shadow:inset 0 1px 0 rgba(255,255,255,.07)!important;',
    '  transition:transform .11s cubic-bezier(.2,.8,.2,1),border-color .11s,box-shadow .11s,background-color .11s!important;',
    '}',
    'html.glx-fphud-on #hotbar .slot b{',
    '  right:2px!important;bottom:2px!important;',
    '  font-size:10px!important;line-height:1.15!important;',
    '  padding:1px 3.5px!important;border-radius:4px!important;',
    '  background:rgba(6,9,12,.74)!important;color:#f6f9fc!important;',
    '  text-shadow:none!important;',
    '}',
    /* Dedicated bare-hands slot icon & clean label */
    'html.glx-fphud-on #hotbar .slot.slot-empty{',
    '  background-image:' + HAND_SVG + '!important;',
    '  background-repeat:no-repeat!important;',
    '  background-position:center 38%!important;',
    '  background-size:52% 52%!important;',
    '  opacity:.86;',
    '}',
    'html.glx-fphud-on #hotbar .slot.slot-empty::before{',
    '  content:"HANDS";position:absolute;left:0;right:0;bottom:2px;',
    '  text-align:center;font-size:7.5px;font-weight:800;letter-spacing:.06em;',
    '  color:rgba(245,239,224,.72);text-shadow:0 1px 2px rgba(0,0,0,.9);pointer-events:none;',
    '}',
    /* Bare hands selected: warm ivory-white frame, distinct from tools */
    'html.glx-fphud-on #hotbar .slot.slot-empty.sel{',
    '  opacity:1;',
    '  border-color:#f5efe0!important;',
    '  background-color:rgba(46,42,34,.92)!important;',
    '  box-shadow:0 0 0 1px rgba(245,239,224,.55),0 0 11px rgba(245,239,224,.38),inset 0 1px 0 rgba(255,255,255,.28)!important;',
    '  transform:translateY(-2px)!important;',
    '}',
    'html.glx-fphud-on #hotbar .slot.slot-empty.sel::before{color:#fff9ec;}',
    /* Tool selected: crisp emerald-mint ring + bottom indicator bar */
    'html.glx-fphud-on #hotbar .slot.glx-tool.sel{',
    '  border-color:#6ef28b!important;',
    '  background-color:rgba(20,38,28,.92)!important;',
    '  box-shadow:0 0 0 1px rgba(110,242,139,.65),0 0 12px rgba(94,226,122,.48),inset 0 1px 0 rgba(255,255,255,.26)!important;',
    '  transform:translateY(-3px)!important;',
    '}',
    /* Weapon/combat tool selected: warm Highland gold accent */
    'html.glx-fphud-on #hotbar .slot.glx-combat.sel{',
    '  border-color:#f6c844!important;',
    '  background-color:rgba(42,32,16,.92)!important;',
    '  box-shadow:0 0 0 1px rgba(246,200,68,.65),0 0 12px rgba(246,200,68,.46),inset 0 1px 0 rgba(255,255,255,.26)!important;',
    '  transform:translateY(-3px)!important;',
    '}',
    /* Block/material selected: crisp sky-ice accent */
    'html.glx-fphud-on #hotbar .slot.glx-block.sel{',
    '  border-color:#8ce0ff!important;',
    '  background-color:rgba(16,32,44,.92)!important;',
    '  box-shadow:0 0 0 1px rgba(140,224,255,.55),0 0 11px rgba(124,200,255,.42),inset 0 1px 0 rgba(255,255,255,.24)!important;',
    '  transform:translateY(-2.5px)!important;',
    '}',
    'html.glx-fphud-on #hotbar .slot.sel::after{',
    '  content:"";position:absolute;left:22%;right:22%;top:-3px;height:2px;border-radius:2px;',
    '  background:currentColor;opacity:.92;pointer-events:none;',
    '}',
    'html.glx-fphud-on #hotbar .slot.slot-empty.sel::after{background:#f5efe0;}',
    'html.glx-fphud-on #hotbar .slot.glx-tool.sel::after{background:#6ef28b;}',
    'html.glx-fphud-on #hotbar .slot.glx-combat.sel::after{background:#f6c844;}',
    'html.glx-fphud-on #hotbar .slot.glx-block.sel::after{background:#8ce0ff;}',

    /* Crisp item-name pill positioned cleanly above hotbar (clears center sightline on phone) */
    'html.glx-fphud-on #itemName{',
    '  bottom:calc(var(--slot) + 18px + var(--sab))!important;',
    '  top:auto!important;',
    '  padding:3px 10px!important;',
    '  border-radius:999px!important;',
    '  background:rgba(10,14,18,.74)!important;',
    '  border:1px solid rgba(255,255,255,.15)!important;',
    '  font-size:11.5px!important;font-weight:700!important;letter-spacing:.03em!important;',
    '  color:#f5f8f2!important;text-shadow:none!important;',
    '  box-shadow:0 3px 10px rgba(0,0,0,.35)!important;',
    '}',

    /* Refined split precision crosshair with subtle hit & mining feedback */
    'html.glx-fphud-on #cross{',
    '  width:18px!important;height:18px!important;margin:-9px 0 0 -9px!important;',
    '  transition:transform .09s ease-out,opacity .14s ease-out;',
    '  opacity:.92;',
    '}',
    'html.glx-fphud-on #cross::before,html.glx-fphud-on #cross::after{display:none!important;}',
    'html.glx-fphud-on #cross .glx-ch-t{',
    '  position:absolute;background:rgba(255,255,255,.94);',
    '  box-shadow:0 0 2px rgba(0,0,0,.9),0 0 1px rgba(0,0,0,.95);',
    '  border-radius:1px;transition:transform .09s ease-out,background-color .09s;',
    '}',
    'html.glx-fphud-on #cross .glx-ch-n{left:8px;top:0;width:2px;height:6px;}',
    'html.glx-fphud-on #cross .glx-ch-s{left:8px;bottom:0;width:2px;height:6px;}',
    'html.glx-fphud-on #cross .glx-ch-w{top:8px;left:0;height:2px;width:6px;}',
    'html.glx-fphud-on #cross .glx-ch-e{top:8px;right:0;height:2px;width:6px;}',
    'html.glx-fphud-on #cross .glx-ch-dot{',
    '  position:absolute;left:8px;top:8px;width:2px;height:2px;border-radius:50%;',
    '  background:rgba(255,255,255,.85);box-shadow:0 0 2px rgba(0,0,0,.95);',
    '}',
    /* Bare hands mode: softer, slightly tighter reticle */
    'html.glx-fphud-on[data-fp-mode="hands"] #cross{opacity:.76;transform:scale(.92);}',
    /* Subtle swing micro-kick */
    'html.glx-fphud-on #cross.glx-swing{transform:scale(1.09);}',
    /* Hit marker diagonal ticks */
    'html.glx-fphud-on #cross .glx-hit{',
    '  position:absolute;inset:-4px;opacity:0;transform:scale(.76);',
    '  transition:opacity .12s ease-out,transform .12s ease-out;pointer-events:none;',
    '}',
    'html.glx-fphud-on #cross.glx-hit-on .glx-hit{opacity:1;transform:scale(1.04);}',
    'html.glx-fphud-on #cross .glx-hit i{',
    '  position:absolute;width:5px;height:1.8px;border-radius:1px;',
    '  background:#ffe27a;box-shadow:0 0 3px rgba(0,0,0,.95);',
    '}',
    'html.glx-fphud-on #cross .glx-hit i:nth-child(1){left:2px;top:4px;transform:rotate(45deg);}',
    'html.glx-fphud-on #cross .glx-hit i:nth-child(2){right:2px;top:4px;transform:rotate(-45deg);}',
    'html.glx-fphud-on #cross .glx-hit i:nth-child(3){left:2px;bottom:4px;transform:rotate(-45deg);}',
    'html.glx-fphud-on #cross .glx-hit i:nth-child(4){right:2px;bottom:4px;transform:rotate(45deg);}',
    /* Subtle circular mining progress ring around crosshair */
    'html.glx-fphud-on #glx-mine-ring{',
    '  position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;',
    '  pointer-events:none;opacity:0;transition:opacity .1s ease-out;transform:rotate(-90deg);',
    '}',
    'html.glx-fphud-on #glx-mine-ring.on{opacity:.95;}',

    /* Clean phone spacing + eased-back corner touch controls so 1P sleeves and held tools stay clear on 844x390 */
    'html.glx-fphud-on body.touch{--slot:clamp(36px,min(9.5vw,11.2vh),44px);}',
    'html.glx-fphud-on body.touch #hotbar{bottom:calc(6px + var(--sab))!important;}',
    'html.glx-fphud-on body.touch #touch{',
    '  --u:clamp(36px,9.8vmin,44px)!important;',
    '  --d:calc(var(--u) * .72)!important;',
    '  --st:calc(var(--u) * 1.95)!important;',
    '  --sx:calc(6px + var(--sal))!important;',
    '  --ex:calc(6px + var(--sar))!important;',
    '  --by:calc(var(--slot) + 18px + var(--sab) + var(--statH,0px))!important;',
    '  --L0:calc(var(--sx) + var(--st) + 6px)!important;',
    '}',
    'html.glx-fphud-on body.touch #touch .xb{',
    '  opacity:.27!important;',
    '  background:rgba(6,9,14,.36)!important;',
    '  border-width:1.5px!important;',
    '}',
    'html.glx-fphud-on body.touch #touch .xb.prs,html.glx-fphud-on body.touch #touch .xb.on{',
    '  opacity:.90!important;',
    '  background:rgba(6,9,14,.80)!important;',
    '}',
    'html.glx-fphud-on body.touch #touch #stickBase{',
    '  opacity:.34!important;',
    '  background:rgba(6,9,14,.28)!important;',
    '  border-width:1.5px!important;',
    '}',
    'html.glx-fphud-on body.touch #touch .xb.sh{opacity:.30!important;}',
    'html.glx-fphud-on body.touch #touch .xb.sm{opacity:.34!important;}',
    'html.glx-fphud-on body.touch #lookPad,html.glx-fphud-on body.touch #rStick,html.glx-fphud-on body.touch #stickR{opacity:.24!important;}',
    'html.glx-fphud-on body.touch #vitals{',
    '  top:calc(6px + var(--sat))!important;left:calc(8px + var(--sal))!important;',
    '  padding:4px 7px!important;border-radius:9px!important;',
    '  border-width:1px!important;background:rgba(10,14,18,.72)!important;',
    '}',
    'html.glx-fphud-on body.touch #clockW{',
    '  top:calc(6px + var(--sat))!important;right:calc(8px + var(--sar))!important;',
    '  padding:4px 8px!important;border-radius:9px!important;',
    '  border-width:1px!important;background:rgba(10,14,18,.72)!important;',
    '  font-size:11px!important;gap:5px!important;',
    '}',
    'html.glx-fphud-on body.touch #goal{font-size:10px!important;margin-top:1px!important;}',
    'html.glx-fphud-on body.touch .ht{font-size:13px!important;width:12px!important;}',
    '@media (max-height:460px){',
    '  html.glx-fphud-on body.touch #touch .xb.sh{top:calc(46px + var(--sat))!important;}',
    '}'
  ].join('\n');

  var ringSvg = null, ringProg = null, crossEl = null;
  var swingTimer = 0, hitTimer = 0, lastMinePct = -1;
  var RING_C = 2 * Math.PI * 11;

  function classifySlot(el) {
    if (!el) return 'block';
    if (el.classList.contains('slot-empty') || el.getAttribute('data-testid') === 'hotbar-slot-empty-hand' || el.getAttribute('data-testid') === 'hotbar-slot-bare-hands') {
      return 'hands';
    }
    var txt = ((el.title || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('data-testid') || '')).toLowerCase();
    var hasCount = false;
    var b = el.querySelector('b');
    if (b && b.textContent && parseInt(b.textContent, 10) > 1) hasCount = true;
    if (/sword|blade|dagger|bow|club|bat|spear|mace|hammer/.test(txt)) return 'combat';
    if (/pick|axe|shovel|spade|hoe|rod|torch|lantern|flint|bucket|compass|shears|wrench|tool/.test(txt)) return 'tool';
    if (!hasCount && (!b || !b.textContent || b.textContent.trim() === '' || b.textContent.trim() === '1')) {
      return 'tool';
    }
    return 'block';
  }

  function tagHotbar() {
    var hb = document.getElementById('hotbar');
    if (!hb) return;
    var slots = hb.querySelectorAll('.slot');
    var activeMode = 'hands';
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      var kind = classifySlot(s);
      var hudDirtyOffTag = false;
      try { hudDirtyOffTag = !!(window.__noHudDirty || /[?&]noHudDirty=1(?:&|$)/.test(location.search || '')); } catch (_) {}
      if (hudDirtyOffTag || s.classList.contains('glx-tool') !== (kind === 'tool')) s.classList.toggle('glx-tool', kind === 'tool');
      if (hudDirtyOffTag || s.classList.contains('glx-combat') !== (kind === 'combat')) s.classList.toggle('glx-combat', kind === 'combat');
      if (hudDirtyOffTag || s.classList.contains('glx-block') !== (kind === 'block')) s.classList.toggle('glx-block', kind === 'block');
      if (s.classList.contains('sel')) activeMode = kind;
    }
    U.mode = activeMode;
    var hudDirtyOff = false;
    try { hudDirtyOff = !!(window.__noHudDirty || /[?&]noHudDirty=1(?:&|$)/.test(location.search || '')); } catch (_) {}
    if (hudDirtyOff || document.documentElement.getAttribute('data-fp-mode') !== activeMode) document.documentElement.setAttribute('data-fp-mode', activeMode);
  }

  function ensureCrosshairDom() {
    crossEl = document.getElementById('cross');
    if (crossEl && !crossEl.querySelector('.glx-ch-n')) {
      crossEl.innerHTML =
        '<span class="glx-ch-t glx-ch-n"></span>' +
        '<span class="glx-ch-t glx-ch-s"></span>' +
        '<span class="glx-ch-t glx-ch-w"></span>' +
        '<span class="glx-ch-t glx-ch-e"></span>' +
        '<span class="glx-ch-dot"></span>' +
        '<span class="glx-hit"><i></i><i></i><i></i><i></i></span>';
    }
    var hud = document.getElementById('hud');
    if (hud && !document.getElementById('glx-mine-ring')) {
      var ns = 'http://www.w3.org/2000/svg';
      ringSvg = document.createElementNS(ns, 'svg');
      ringSvg.id = 'glx-mine-ring';
      ringSvg.setAttribute('viewBox', '0 0 28 28');
      var bg = document.createElementNS(ns, 'circle');
      bg.setAttribute('cx', '14'); bg.setAttribute('cy', '14'); bg.setAttribute('r', '11');
      bg.setAttribute('fill', 'none'); bg.setAttribute('stroke', 'rgba(0,0,0,0.48)'); bg.setAttribute('stroke-width', '2.6');
      ringProg = document.createElementNS(ns, 'circle');
      ringProg.setAttribute('cx', '14'); ringProg.setAttribute('cy', '14'); ringProg.setAttribute('r', '11');
      ringProg.setAttribute('fill', 'none'); ringProg.setAttribute('stroke', '#f6c844'); ringProg.setAttribute('stroke-width', '2.2');
      ringProg.setAttribute('stroke-linecap', 'round');
      ringProg.setAttribute('stroke-dasharray', String(RING_C));
      ringProg.setAttribute('stroke-dashoffset', String(RING_C));
      ringSvg.appendChild(bg);
      ringSvg.appendChild(ringProg);
      hud.appendChild(ringSvg);
    } else if (!ringSvg) {
      ringSvg = document.getElementById('glx-mine-ring');
      if (ringSvg) ringProg = ringSvg.querySelectorAll('circle')[1] || null;
    }
  }

  function pulseSwing() {
    if (!crossEl) crossEl = document.getElementById('cross');
    if (!crossEl) return;
    crossEl.classList.add('glx-swing');
    clearTimeout(swingTimer);
    swingTimer = setTimeout(function () {
      if (crossEl) crossEl.classList.remove('glx-swing');
    }, 95);
  }

  function pulseHit(optMinePct) {
    if (!crossEl) crossEl = document.getElementById('cross');
    if (crossEl) {
      crossEl.classList.add('glx-hit-on');
      U.hitPulse++;
      clearTimeout(hitTimer);
      hitTimer = setTimeout(function () {
        if (crossEl) crossEl.classList.remove('glx-hit-on');
      }, 170);
    }
    if (typeof optMinePct === 'number') setMineRing(optMinePct);
  }
  U.triggerHit = pulseHit;

  function setMineRing(pct) {
    if (!ringSvg || !ringProg) ensureCrosshairDom();
    if (!ringSvg || !ringProg) return;
    var p = Math.max(0, Math.min(1, pct || 0));
    if (Math.abs(p - lastMinePct) < 0.005) return;
    lastMinePct = p;
    U.mining = p;
    if (p > 0.01) {
      ringSvg.classList.add('on');
      ringProg.setAttribute('stroke-dashoffset', String(RING_C * (1 - p)));
    } else {
      ringSvg.classList.remove('on');
      ringProg.setAttribute('stroke-dashoffset', String(RING_C));
    }
  }

  function tickMine() {
    try {
      var mineEl = document.getElementById('mine');
      if (mineEl && parseFloat(mineEl.style.opacity || '0') > 0.05 && mineEl.firstChild) {
        var w = parseFloat(mineEl.firstChild.style.width || '0');
        if (!isNaN(w) && w > 0) {
          setMineRing(w / 100);
          return;
        }
      }
      if (lastMinePct > 0) setMineRing(0);
    } catch (_) {}
  }

  function install() {
    try {
      if (isOff()) return;
      document.documentElement.classList.add('glx-fphud-on');
      if (!document.getElementById('glx-fphud1-css')) {
        var st = document.createElement('style');
        st.id = 'glx-fphud1-css';
        st.textContent = CSS;
        (document.head || document.documentElement).appendChild(st);
      }
      ensureCrosshairDom();
      tagHotbar();

      if (typeof W.renderHotbar === 'function' && !W.renderHotbar.__glxFpHud) {
        var origRH = W.renderHotbar;
        var wrapRH = function () {
          var r = origRH.apply(this, arguments);
          try { tagHotbar(); } catch (_) {}
          return r;
        };
        wrapRH.__glxFpHud = 1;
        W.renderHotbar = wrapRH;
        try { renderHotbar = wrapRH; } catch (_) {}
        U.hooked.hotbar = 1;
      }

      if (typeof W.hitMob === 'function' && !W.hitMob.__glxFpHud) {
        var origHM = W.hitMob;
        var wrapHM = function () {
          var r = origHM.apply(this, arguments);
          try { pulseHit(); } catch (_) {}
          return r;
        };
        wrapHM.__glxFpHud = 1;
        W.hitMob = wrapHM;
        try { hitMob = wrapHM; } catch (_) {}
        U.hooked.hit = 1;
      }

      if (typeof W.swing === 'function' && !W.swing.__glxFpHud) {
        var origSW = W.swing;
        var wrapSW = function () {
          var r = origSW.apply(this, arguments);
          try { pulseSwing(); } catch (_) {}
          return r;
        };
        wrapSW.__glxFpHud = 1;
        W.swing = wrapSW;
        try { swing = wrapSW; } catch (_) {}
        U.hooked.swing = 1;
      }

      var hb = document.getElementById('hotbar');
      if (hb && !hb.__glxFpHudObs) {
        hb.__glxFpHudObs = 1;
        hb.addEventListener('click', function () { setTimeout(tagHotbar, 16); }, true);
        if (typeof MutationObserver !== 'undefined') {
          new MutationObserver(tagHotbar).observe(hb, { childList: true, attributes: true, subtree: true, attributeFilter: ['class'] });
        }
      }
    } catch (e) {
      U.err = String((e && e.message) || e);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  var pollN = 0;
  var iv = setInterval(function () {
    install();
    if (++pollN > 60 || (U.hooked.hotbar && U.hooked.hit && U.hooked.swing)) clearInterval(iv);
  }, 400);

  /* Ultra-lightweight 10Hz mining-ring observer (zero per-frame overhead when idle) */
  setInterval(tickMine, 100);
})(typeof window !== 'undefined' ? window : this);

