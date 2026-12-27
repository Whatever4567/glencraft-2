
/* v1.2.376: covers the raw early menu while the big page is still downloading and parsing,
   so Play can never be pressed before the latest menu is fully ready. */
(function(){
  var el=document.getElementById('glxBoot374'); if(!el) return;
  var domReady=document.readyState!=='loading', gone=false, t0=Date.now();
  function menuReady(){
    try{
      if(!domReady) return false;
      if(typeof screen==='undefined') return false;
      if(screen==='boot') return false;
      return true;
    }catch(e){ return false; }
  }
  function hide(){
    if(gone) return; gone=true;
    try{ if(el && el.parentNode) el.parentNode.removeChild(el); }catch(e){}
    try{ window.__bootCover374={removed:1, ms:Date.now()-t0}; }catch(e){}
  }
  function check(){
    if(gone) return;
    if(menuReady()){ requestAnimationFrame(function(){ requestAnimationFrame(hide); }); return; }
    if(Date.now()-t0>45000){ hide(); return; }
    setTimeout(check, 60);
  }
  document.addEventListener('DOMContentLoaded', function(){ domReady=true; check(); });
  window.addEventListener('load', function(){ domReady=true; setTimeout(check, 0); });
  setTimeout(function(){ if(!gone) hide(); }, 45000);
  check();
})();
