
/* GLX-LOGO1376 (t1376, v1.2.131): the chunky gold Glencraft logo is in the
   page from the first paint, including the boot screen before the late
   scripts finish parsing. The older drawn wordmark stays in the file and
   is only hidden. window.__noLogo1376 = 1 brings the old wordmark back. */
(function logo1376(WIN) {
  const U = WIN.__logo1376 = {ok: 0, err: null, restored: 0};
  const ERR = (w, e) => { if (!U.err) U.err = w + ' ' + String(e && e.stack || e).slice(0, 300); };
  try {
    const root = WIN.document && WIN.document.documentElement;
    if (WIN.__noLogo1376) {
      if (root) root.classList.add('noLogo1376');
      U.restored = 1;
      U.ok = 1;
      return;
    }
    if (root) root.classList.add('logo1376');
    U.ok = 1;
  } catch (e) { ERR('init', e); }
})(typeof window !== 'undefined' ? window : this);
