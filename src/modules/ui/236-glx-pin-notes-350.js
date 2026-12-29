
(function(W){
  function pin350(){
    try{
      var A=W.PATCH_NOTES;
      if(!Array.isArray(A))return;
      var i=A.findIndex(function(n){return n&&n.v==='v1.2.400';});
      if(i>0){var it=A.splice(i,1)[0];A.unshift(it);}
    }catch(_){}
  }
  setTimeout(pin350, 2200);
})(typeof window!=='undefined'?window:this);
