
/* GLX-EMPTY-HOTBAR-SLOT (v1.2.331): additive native empty bare-hands slot in hotbar.
   Lets the player switch to bare hands cleanly without auto-snapping back to an item.
   Off-switch: ?noEmptySlot=1 or window.__noEmptySlot = true. */
(function glxEmptyHotbarSlot(W) {
  'use strict';
  var qs = ''; try { qs = String(location.search || ''); } catch (_) {}
  var isOff = function () { return !!W.__noEmptySlot || qs.indexOf('noEmptySlot=1') >= 0; };
  var U = W.__emptyHotbarSlot = { on: isOff() ? 0 : 1, ver: '1.2.331', emptySlotAdded: 0, hooked: 0, err: null };
  var styleAdded = false;
  function ensureStyle() {
    if (styleAdded || typeof document === 'undefined') return;
    styleAdded = true;
    var st = document.createElement('style');
    st.id = 'glx-empty-hotbar-slot-css';
    st.textContent = '#hotbar .slot-empty{background:rgba(18,22,28,0.48)!important;border-style:dashed!important;opacity:0.92;display:flex;align-items:center;justify-content:center;color:rgba(240,235,220,0.75);font-size:11px;font-weight:700;letter-spacing:0.02em;}#hotbar .slot-empty.sel{opacity:1;border-style:solid!important;color:#fff;}';
    document.head.appendChild(st);
  }
  function getSelId() {
    try { return typeof selId !== 'undefined' ? (selId | 0) : (W.selId | 0); } catch (_) { return 0; }
  }
  function install() {
    try {
      ensureStyle();
      if (typeof visibleItems === 'function' && !visibleItems.__glxEmptySlot) {
        var origVI = visibleItems;
        var wrapVI = function () {
          var list = origVI.apply(this, arguments);
          if (isOff() || !Array.isArray(list)) return list;
          if (!list.includes(0)) {
            var out = list.slice();
            out.push(0);
            U.emptySlotAdded = 1;
            return out;
          }
          return list;
        };
        wrapVI.__glxEmptySlot = 1;
        visibleItems = wrapVI;
        W.visibleItems = wrapVI;
      }
      if (typeof showItemName === 'function' && !showItemName.__glxEmptySlot) {
        var origSN = showItemName;
        var wrapSN = function () {
          if (!isOff() && getSelId() === 0) {
            try {
              var el = document.getElementById('itemName');
              if (el) {
                el.textContent = 'Empty Hand';
                el.classList.add('on');
                if (typeof nameT !== 'undefined') clearTimeout(nameT);
                nameT = setTimeout(function () { el.classList.remove('on'); }, 1400);
                return;
              }
            } catch (_) {}
          }
          return origSN.apply(this, arguments);
        };
        wrapSN.__glxEmptySlot = 1;
        showItemName = wrapSN;
        W.showItemName = wrapSN;
      }
      if (typeof renderHotbar === 'function' && !renderHotbar.__glxEmptySlot) {
        var origRH = renderHotbar;
        var wrapRH = function () {
          if (isOff()) return origRH.apply(this, arguments);
          try { if (typeof NAMES !== 'undefined' && !NAMES[0]) NAMES[0] = 'Empty Hand'; } catch (_) {}
          var r = origRH.apply(this, arguments);
          try {
            var hb = document.getElementById('hotbar');
            if (hb) {
              var el0 = hb.querySelector('[data-testid="hotbar-slot-empty-hand"]');
              if (el0) {
                if (!el0.classList.contains('slot-empty')) {
                  el0.classList.add('slot-empty');
                  el0.style.backgroundImage = 'none';
                  el0.setAttribute('aria-label', 'Empty Hand');
                  el0.title = 'Empty Hand';
                }
                var b = el0.querySelector('b');
                if (b && b.textContent !== '') b.textContent = '';
              }
            }
          } catch (_) {}
          return r;
        };
        wrapRH.__glxEmptySlot = 1;
        renderHotbar = wrapRH;
        W.renderHotbar = wrapRH;
        U.hooked = 1;
      }
    } catch (e) { U.err = String((e && e.message) || e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
  setTimeout(install, 600);
})(typeof window !== 'undefined' ? window : this);
