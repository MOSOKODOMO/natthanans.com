(() => {
 const player=document.querySelector('[data-plan-player]');if(!player)return;
 const img=player.querySelector('[data-plan-image]'),toggle=player.querySelector('[data-plan-toggle]'),steps=[...player.querySelectorAll('[data-plan-step]')],inspect=player.querySelector('[data-plan-inspect]');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=false,userPaused=false,started=0,selected=0;
 function current(){const t=(performance.now()-started)%10200;return Math.min(3,Math.floor(t/2400));}
 function still(index){
  selected=index;playing=false;img.onload=null;img.src=steps[index].dataset.src;
  toggle.textContent='Play plans';toggle.setAttribute('aria-pressed','false');
  steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  inspect.dataset.image=img.src;inspect.dataset.caption='RMIT North Precinct — '+steps[index].textContent.toLowerCase()+' floor plan';
 }
 function play(){
  playing=true;started=performance.now();img.onload=()=>{started=performance.now();};img.src=img.dataset.animation;
  toggle.textContent='Pause plans';toggle.setAttribute('aria-pressed','true');steps.forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 toggle.addEventListener('click',()=>{if(playing){userPaused=true;still(current());}else{userPaused=false;play();}});
 steps.forEach((b,i)=>b.addEventListener('click',()=>{userPaused=true;still(i);}));
 inspect.addEventListener('click',()=>{userPaused=true;still(playing?current():selected);},true);
 new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting&&!userPaused&&!reduce.matches&&!playing)play();else if(!e.isIntersecting&&playing)still(current());}},{threshold:.15}).observe(player);
 reduce.addEventListener('change',()=>{if(reduce.matches&&playing)still(current());});
})();
