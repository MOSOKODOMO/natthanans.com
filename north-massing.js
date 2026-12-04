(() => {
 document.querySelectorAll('[data-massing-player]').forEach(player => {
  const image=player.querySelector('[data-massing-image]'),button=player.querySelector('[data-massing-toggle]');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing=false,manual=false;
  function show(play){playing=play;image.src=play?image.dataset.animation:image.dataset.poster;button.textContent=play?'View final stage':'Play development';button.setAttribute('aria-pressed',String(play));}
  button.addEventListener('click',()=>{manual=true;show(!playing);});
  if('IntersectionObserver' in window){new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting&&!manual&&!reduce.matches)show(true);else if(!entry.isIntersecting&&playing)show(false);}},{threshold:.15}).observe(player);}
  reduce.addEventListener('change',()=>{if(reduce.matches)show(false);});
 });
})();
