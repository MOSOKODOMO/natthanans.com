(() => {
 const image=document.getElementById('visitor-plan-image');
 if(!image)return;
 const opener=image.closest('button'),play=document.getElementById('visitor-plan-play');
 const levels=[...document.querySelectorAll('[data-plan]')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let playing=false,interacted=false;
 const mark=selected=>levels.forEach(b=>b.setAttribute('aria-pressed',String(b===selected)));
 const setPlaying=value=>{playing=value;play.textContent=value?'Pause sequence':'Play sequence';play.setAttribute('aria-pressed',String(value));};
 const still=button=>{setPlaying(false);image.src=button.dataset.plan;opener.dataset.image=button.dataset.plan;image.alt=button.dataset.title+' rendered plan';mark(button);};
 const start=()=>{mark(null);image.src=image.dataset.animation;opener.dataset.image=image.dataset.animation;image.alt='Rendered plans: Basement 2, Basement 1, Mezzanine, Ground and Roof';setPlaying(true);};
 const pause=()=>{
  if(image.complete&&image.naturalWidth){
   const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
   canvas.getContext('2d').drawImage(image,0,0);const frozen=canvas.toDataURL('image/png');
   image.src=frozen;opener.dataset.image=frozen;image.alt='Paused rendered plan sequence';setPlaying(false);
  }else still(levels[0]);
 };
 play.addEventListener('click',()=>{interacted=true;playing?pause():start();});
 levels.forEach(b=>b.addEventListener('click',()=>{interacted=true;still(b);}));
 reduce.addEventListener('change',()=>{if(reduce.matches)still(levels[0]);});
 new IntersectionObserver((entries,observer)=>{
  if(entries.some(e=>e.isIntersecting)){if(!reduce.matches&&!interacted)start();observer.disconnect();}
 },{rootMargin:'250px'}).observe(image);
})();
