(() => {
 document.querySelectorAll('[data-massing-player]').forEach(player => {
  const image=player.querySelector('[data-massing-image]');
  if(!image)return;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing=false,visible=false;
  function show(play){if(play===playing)return;playing=play;image.src=play?image.dataset.animation:image.dataset.poster;}
  if('IntersectionObserver' in window){new IntersectionObserver(entries=>{for(const entry of entries){visible=entry.isIntersecting;show(visible&&!reduce.matches);}},{threshold:.15}).observe(player);}
  else{visible=true;show(!reduce.matches);}
  reduce.addEventListener('change',()=>show(visible&&!reduce.matches));
 });
})();
