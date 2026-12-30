(function(){
  var q=document.getElementById('q'),items=[].slice.call(document.querySelectorAll('#list li')),
      none=document.getElementById('none'),d='all',b='main',
      ask=document.getElementById('req-link'),page=ask.getAttribute('href'),
      list=document.getElementById('list'),order='title',ordered=items;   // the page arrives A to Z
  var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  // songs added in the last three months are marked as new; they lose the mark by themselves
  function day(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
  var since=new Date();
  since.setMonth(since.getMonth()-3);
  since=day(since);
  items.forEach(function(li){
    if(li.dataset.added<since||!li.dataset.added)return;
    var tag=document.createElement('span'),title=li.querySelector('strong');
    tag.className='tag-new';
    tag.textContent='New';
    title.parentNode.insertBefore(tag,title.nextSibling);
  });
  // "Newest" is listed under the date each batch was added
  function headings(){
    [].slice.call(list.querySelectorAll('.head')).forEach(function(h){list.removeChild(h);});
    if(order!=='newest')return;
    var last=null;
    ordered.forEach(function(li){
      var added=li.dataset.added;
      if(li.hidden||added===last)return;
      last=added;
      var h=document.createElement('li'),p=added.split('-');
      h.className='head';
      h.textContent=added?'Added '+Number(p[2])+' '+MONTHS[p[1]-1]+' '+p[0]:'Date not known';
      list.insertBefore(h,li);
    });
  }
  function arrange(){
    ordered=items.slice();
    if(order!=='title')ordered.sort(function(a,b){
      if(order==='newest'&&a.dataset.added!==b.dataset.added)return a.dataset.added<b.dataset.added?1:-1;
      if(order==='number')return a.dataset.n-b.dataset.n;
      return items.indexOf(a)-items.indexOf(b);      // otherwise A to Z, as before
    });
    ordered.forEach(function(li){list.appendChild(li);});
  }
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
    headings();
    ask.hidden=!t||isNumber(t);      // only a title or artist can be requested
    ask.href=page+'?title='+encodeURIComponent(q.value.trim());
  }
  function open(){
    var t=q.value.trim(),li=isNumber(t)?exact(t):ordered.filter(function(i){return !i.hidden;})[0];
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
  try{order=sessionStorage.getItem('sort')||order;}catch(e){}
  order=menu('sort',order,function(v){order=v;arrange();try{sessionStorage.setItem('sort',v);}catch(e){}});
  arrange();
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
