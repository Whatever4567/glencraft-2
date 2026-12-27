
/* GLX-MENU-CREDIT-344 (v1.2.344): "Created by Frankie with GrokBot" next to the "Controller supported" badge on the title menu. Additive only; the badge itself is untouched. */
(function () {
  if (window.__glxMenuCredit344) return; window.__glxMenuCredit344 = 1;
  var el = null;
  function ensure() {
    if (el && el.isConnected) return el;
    el = document.getElementById('glx344credit');
    if (!el) {
      el = document.createElement('div');
      el.id = 'glx344credit';
      el.setAttribute('data-testid', 'menu-credit-344');
      el.textContent = 'Created by Frankie with GrokBot';
      el.style.cssText = 'position:fixed;z-index:61;display:none;pointer-events:none;white-space:nowrap;color:rgb(242,193,78);font:600 11px/1 GlenBold,system-ui,"Segoe UI",Roboto,sans-serif;letter-spacing:.03em;text-shadow:0 1px 3px #000,0 0 6px rgba(0,0,0,.7);opacity:.95';
      document.body.appendChild(el);
    }
    return el;
  }
  function place() {
    try {
      if (!window.__noLagTrim348 && typeof started !== 'undefined' && started) { if (el && el.style.display !== 'none') el.style.display = 'none'; if (window.__lagTrim348) window.__lagTrim348.menuCreditSkips++; return; }
      var c = ensure();
      var badge = document.getElementById('c260pad');
      var label = badge && badge.querySelector('span');
      if (!badge || !label || getComputedStyle(badge).display === 'none') { c.style.display = 'none'; return; }
      var lr = label.getBoundingClientRect(), br = badge.getBoundingClientRect();
      if (!lr.width) { c.style.display = 'none'; return; }
      c.style.display = 'block';
      var gap = Math.max(10, Math.round(window.innerWidth * 0.014));
      c.style.right = Math.round(window.innerWidth - br.left + gap) + 'px';
      var h = c.getBoundingClientRect().height || 11;
      c.style.top = Math.round(lr.top + lr.height / 2 - h / 2) + 'px';
      c.style.bottom = 'auto';
    } catch (_) {}
  }
  setInterval(place, 400);
  addEventListener('resize', place);
  addEventListener('orientationchange', place);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
})();
