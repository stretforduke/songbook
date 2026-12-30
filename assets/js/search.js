(function(){
  var q=document.getElementById('q'),items=[].slice.call(document.querySelectorAll('#list li')),
      none=document.getElementById('none'),d='all',b='main',
      ask=document.getElementById('req-link'),page=ask.getAttribute('href');
  try{b=sessionStorage.getItem('book')||b;}catch(e){}
  function isNumber(t){return /^\d+$/.test(t);}
  function exact(t){return items.filter(function(li){return li.dataset.n===String(Number(t));})[0];}
  function run(){
    var t=q.value.trim().toLowerCase(),shown=0;
    items.forEach(function(li){
      // a number finds that song only, whatever the filters say
      var ok=isNumber(t)?li===exact(t):li.dataset.text.indexOf(t)>-1&&(d==='all'||li.dataset.d===d)
        &&(b==='all'||(' '+li.dataset.b+' ').indexOf(' '+b+' ')>-1);
      li.hidden=!ok; if(ok)shown++;
    });
    none.hidden=shown>0;
    ask.hidden=!t||isNumber(t);      // only a title or artist can be requested
    ask.href=page+'?title='+encodeURIComponent(q.value.trim());
  }
  function open(){
    var t=q.value.trim(),li=isNumber(t)?exact(t):items.filter(function(i){return !i.hidden;})[0];
    if(t&&li)location.assign(li.querySelector('a').href);
  }
  q.addEventListener('input',run);
  q.addEventListener('keydown',function(e){if(e.key==='Enter'||e.keyCode===13){e.preventDefault();open();}});
  function menu(id,current,choose){
    var select=document.getElementById(id);
    select.value=current;
    if(select.selectedIndex<0)select.selectedIndex=0;   // a remembered book that no longer exists
    select.addEventListener('change',function(){choose(select.value);run();});
    return select.value;
  }
  b=menu('books',b,function(v){b=v;try{sessionStorage.setItem('book',v);}catch(e){}});
  d=menu('levels',d,function(v){d=v;});
  run();
  // song pages send their "go to number" box here as ?q=
  var from=/[?&]q=([^&]*)/.exec(location.search);
  from=from&&decodeURIComponent(from[1].replace(/\+/g,' '));
  if(from){q.value=from;run();if(isNumber(from.trim())&&exact(from.trim())){
    history.replaceState(null,'',location.pathname);open();}}
  // leaders who have signed in on this device get a link to the leader page
  function leading(){
    var link=document.getElementById('lead-link'),yes=false;
    try{yes=localStorage.getItem('leader')==='1';}catch(e){}
    link.hidden=!yes;
  }
  leading();
  window.addEventListener('pageshow',leading);   // coming back with the Back button
})();
