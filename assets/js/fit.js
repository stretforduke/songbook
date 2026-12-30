// On tablets and larger, pick the biggest text size at which the whole song fits the screen.
// Old-style JavaScript, and sizes set in pixels, so that it works on old iPads.
(function(){
  var root=document.body,big=window.matchMedia('(min-width:700px) and (min-height:500px)'),
      MIN=12,MAX=28,timer;
  function inside(el,box){
    if(!el||!el.offsetHeight)return true;
    var r=el.getBoundingClientRect();
    return r.right<=box.right+1&&r.bottom<=box.bottom+1;
  }
  // One column upright and two sideways, unless the button has been used on this device
  function way(){return window.innerWidth>window.innerHeight?'wide':'tall';}
  function columns(){
    var kept;
    try{kept=localStorage.getItem('columns-'+way());}catch(e){}
    return +(kept||chosen[way()]||(way()==='wide'?2:1));
  }
  var chosen={};                 // used if the browser will not store anything
  window.toggleColumns=function(){
    var next=columns()===2?1:2;
    chosen[way()]=next;
    try{localStorage.setItem('columns-'+way(),next);}catch(e){}
    fit();
  };
  function show(){
    var two=columns()===2,buttons=document.querySelectorAll('.columns'),i;
    for(i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-pressed',two?'true':'false');
    if(window.onfit)window.onfit(two);
  }
  function fit(){
    var flow=document.getElementById('flow');
    root.classList.remove('fit');
    root.classList.remove('one');
    root.classList.remove('two');
    root.style.height='';
    if(!flow)return;
    var main=flow.parentNode,song=flow.querySelector('.song');
    flow.style.fontSize=flow.style.height=main.style.height='';
    show();
    if(!big.matches)return;
    root.classList.add('fit');
    root.style.height=window.innerHeight+'px';
    var height=window.innerHeight-main.getBoundingClientRect().top,
        style=window.getComputedStyle(main);
    main.style.height=height+'px';
    flow.style.height=(height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom))+'px';
    function fits(px){
      flow.style.fontSize=px+'px';
      var box=flow.getBoundingClientRect();
      return flow.scrollWidth<=flow.clientWidth+1&&flow.scrollHeight<=flow.clientHeight+1
        &&inside(song.lastElementChild,box)&&inside(flow.querySelector('.chords-end'),box);
    }
    root.classList.add(columns()===2?'two':'one');
    if(!fits(MIN)){ // too long: scroll instead
      root.classList.remove('fit');
      root.style.height=flow.style.fontSize=flow.style.height=main.style.height='';
      return;
    }
    var lo=MIN,hi=MAX;
    while(hi-lo>0.25){var mid=(lo+hi)/2;if(fits(mid))lo=mid;else hi=mid;}
    fits(lo);
    flow.setAttribute('data-size',lo.toFixed(1));
  }
  function later(){clearTimeout(timer);timer=setTimeout(fit,100);}
  window.fitSong=fit;
  document.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('button.columns'))window.toggleColumns();
  });
  fit();
  window.addEventListener('load',fit);
  window.addEventListener('resize',later);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
})();
