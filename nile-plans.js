(() => {
 const image=document.getElementById('nile-plan-image');
 if(!image)return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const update=()=>{image.src=reduce.matches?image.dataset.static:image.dataset.animation;image.alt=reduce.matches?'Nile Zero — ground floor rendered plan':'Nile Zero rendered plans fading from ground to fifth floor and roof';};
 reduce.addEventListener('change',update);update();
})();
