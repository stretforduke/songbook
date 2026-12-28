// On tablets and larger, pick the biggest text size at which the whole song fits the screen.
(function(){
  var flow=document.getElementById('flow'),root=document.body,
      big=window.matchMedia('(min-width:700px) and (min-height:500px)'),MIN=12,MAX=28,timer;
  function fits(px){
    flow.style.fontSize=px+'px';
    return flow.scrollWidth<=flow.clientWidth+1&&flow.scrollHeight<=flow.clientHeight+1;
  }
  function fit(){
    root.classList.toggle('fit',big.matches);
    flow.style.fontSize='';
    if(!big.matches)return;
    var lo=MIN,hi=MAX;
    if(!fits(MIN)){root.classList.remove('fit');flow.style.fontSize='';return;} // too long: scroll instead
    while(hi-lo>0.25){var mid=(lo+hi)/2;if(fits(mid))lo=mid;else hi=mid;}
    fits(lo);
    flow.dataset.size=lo.toFixed(1);
  }
  function later(){clearTimeout(timer);timer=setTimeout(fit,100);}
  fit();
  window.addEventListener('load',fit);
  window.addEventListener('resize',later);
  if(document.fonts)document.fonts.ready.then(fit);
})();
