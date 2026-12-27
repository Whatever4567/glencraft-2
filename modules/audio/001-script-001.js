/* Lobby gate: decide the game before any menu DOM, audio or Glencraft boot. */
(function(){
  var s=(typeof location!=='undefined'&&location.search)||'';
  var gta=/[?&]gta=(1|true)\b/.test(s), glen=/[?&]glen=(1|true)\b/.test(s), nolobby=/[?&]nolobby\b/.test(s);
  if(!gta&&!glen&&!nolobby){location.replace('./'+s);return;}
  /* v1.2.244 GTA split: GlenTheftAuto moved to its own site. A direct ?gta=1 link goes there instead of booting GTA inside Glencraft. Off: ?nogtasplit1551 or window.__noGtaSplit1551 = 1. */
  if(gta&&!window.__noGtaSplit1551&&!/[?&]nogtasplit1551\b/.test(s)){location.replace('https://whatever4567.github.io/GlenTheftAuto/');return;}
  if(nolobby&&!gta&&!glen&&!window.__noGtaSplit1551&&!/[?&]nogtasplit1551\b/.test(s)){window.__noGTA1524=1;document.documentElement.classList.add('noGTA1524');}
  window.__lobbyGta=gta?1:0; window.__lobbyGlen=glen?1:0;
  window.__music=(function(){
    var id='', el=null;
    function stopEl(a){if(!a)return;try{a.pause();}catch(e){}try{a.volume=0;}catch(e){}try{if(a.currentTime)a.currentTime=0;}catch(e){}}
    function stopAll(){stopEl(el);id='';el=null;}
    function play(name,a,vol){if(!a)return;if(el&&el!==a)stopEl(el);id=name;el=a;try{a.volume=vol!=null?vol:1;}catch(e){}var p=a.play();if(p&&p.catch)p.catch(function(){});}
    return {play:play,stopAll:stopAll,current:function(){return id;}};
  })();
  if(gta){
    window.__noMainOst=1; window.__noMainOstLaunch=1; window.__noMenu1377=1;
    window.__mainOstOff=1; window.__mainOstWill=0;
    window.__noSandNightOst=1; window.__noPickOst=1;
    window.__glenOff=1;
    document.documentElement.classList.add('lobby-gta');
  }
  if(glen){
    window.__noGTA1524=1;
    document.documentElement.classList.add('lobby-glen','noGTA1524');
    var css2=document.createElement('style');
    css2.textContent='html.lobby-glen #scr-pick{display:none!important}';
    (document.head||document.documentElement).appendChild(css2);
  }
})();
