(function(){
  var q=document.getElementById('q'),items=[].slice.call(document.querySelectorAll('#list li')),
      chips=[].slice.call(document.querySelectorAll('.chips button')),none=document.getElementById('none'),d='all';
  function isNumber(t){return /^\d+$/.test(t);}
  function exact(t){return items.filter(function(li){return li.dataset.n===String(Number(t));})[0];}
  function run(){
    var t=q.value.trim().toLowerCase(),shown=0;
    items.forEach(function(li){
      // a number finds that song only, whatever the difficulty filter says
      var ok=isNumber(t)?li===exact(t):li.dataset.text.indexOf(t)>-1&&(d==='all'||li.dataset.d===d);
      li.hidden=!ok; if(ok)shown++;
    });
    none.hidden=shown>0;
  }
  function open(){
    var t=q.value.trim(),li=isNumber(t)?exact(t):items.filter(function(i){return !i.hidden;})[0];
    if(t&&li)location.assign(li.querySelector('a').href);
  }
  q.addEventListener('input',run);
  q.addEventListener('keydown',function(e){if(e.key==='Enter'||e.keyCode===13){e.preventDefault();open();}});
  chips.forEach(function(b){b.addEventListener('click',function(){
    chips.forEach(function(c){c.classList.remove('on')});b.classList.add('on');d=b.dataset.d;run();});});
  // song pages send their "go to number" box here as ?q=
  var from=/[?&]q=([^&]*)/.exec(location.search);
  from=from&&decodeURIComponent(from[1].replace(/\+/g,' '));
  if(from){q.value=from;run();if(isNumber(from.trim())&&exact(from.trim())){
    history.replaceState(null,'',location.pathname);open();}}
})();
