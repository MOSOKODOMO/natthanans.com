(() => {
 const slides=[...document.querySelectorAll('.carousel-slide')];let current=0;
 const setSlide=(idx)=>{current=(idx+slides.length)%slides.length;slides.forEach((s,i)=>{s.classList.remove('is-current','is-next','is-prev');if(i===current)s.classList.add('is-current');if(i===(current+1)%slides.length)s.classList.add('is-next');if(i===(current-1+slides.length)%slides.length)s.classList.add('is-prev');s.setAttribute('aria-hidden',i===current?'false':'true');s.querySelector('a').tabIndex=i===current?0:-1});const d=window.PORTFOLIO_SLIDES[current];const title=document.getElementById('slide-title');title.textContent=d.title;title.href=d.href;document.getElementById('slide-meta').textContent=d.meta;document.getElementById('slide-note').textContent=d.note;document.getElementById('slide-count').textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0')};
 if(slides.length){document.getElementById('prev-slide').addEventListener('click',()=>setSlide(current-1));document.getElementById('next-slide').addEventListener('click',()=>setSlide(current+1));slides.forEach((s,i)=>s.addEventListener('click',e=>{if(i!==current){e.preventDefault();setSlide(i)}}));let startX=0;const stage=document.querySelector('.carousel');stage.addEventListener('touchstart',e=>startX=e.changedTouches[0].clientX,{passive:true});stage.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>60)setSlide(current+(dx<0?1:-1))},{passive:true})}
 const filters = [...document.querySelectorAll('[data-filter]')];
 filters.forEach(button => button.addEventListener('click', () => {
   filters.forEach(other => {
     other.classList.toggle('is-active', other === button);
     other.setAttribute('aria-pressed', String(other === button));
   });
   const filter = button.dataset.filter;
   let count = 0;
   document.querySelectorAll('.project-card').forEach(card => {
     const categories = card.dataset.category.split(/\s+/);
     card.hidden = filter !== 'All' && !categories.includes(filter);
     if (!card.hidden) count++;
   });
   document.getElementById('filter-count').textContent = count + (count === 1 ? ' project' : ' projects');
 }));
 const tabs=[...document.querySelectorAll('[role=tab]')];const activate=(tab)=>{tabs.forEach(t=>{const selected=t===tab;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!selected})};tabs.forEach((t,i)=>{t.addEventListener('click',()=>activate(t));t.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;else if(e.key==='ArrowLeft')next=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();activate(tabs[next]);tabs[next].focus()})});
 // One image-only viewer shared by every page.
 const dialog=document.getElementById('image-dialog');
 if(dialog){
  const image=document.getElementById('viewer-image');
  const stage=dialog.querySelector('.viewer-stage');
  const content=dialog.querySelector('.viewer-content');
  const close=document.getElementById('close-viewer');
  const ambient=dialog.querySelector('.viewer-ambient');
  let trigger=null,previousOverflow='',returnToGallery=null,ownsFullscreen=false,closing=false;
  const fitImage=()=>{
   if(!dialog.open||!image.complete||!image.naturalWidth)return;
   const rotate=window.matchMedia('(max-width:700px) and (orientation:portrait)').matches&&image.naturalWidth>image.naturalHeight;
   const displayWidth=rotate?image.naturalHeight:image.naturalWidth;
   const displayHeight=rotate?image.naturalWidth:image.naturalHeight;
   const scale=Math.min(stage.clientWidth/displayWidth,stage.clientHeight/displayHeight);
   content.style.width=displayWidth*scale+'px';
   content.style.height=displayHeight*scale+'px';
   image.style.width=image.naturalWidth*scale+'px';
   image.style.height=image.naturalHeight*scale+'px';
   image.style.transform='translate(-50%, -50%)'+(rotate?' rotate(90deg)':'');
   image.dataset.rotation=rotate?'90':'0';
   image.style.visibility='visible';
  };
  image.addEventListener('load',fitImage);
  new ResizeObserver(fitImage).observe(stage);
  const openImage=({src,alt,opener,fullscreen=false,onClose=null})=>{
   if(dialog.open||closing||!src)return;
   trigger=opener;
   returnToGallery=onClose;
   previousOverflow=document.body.style.overflow;
   image.style.visibility='hidden';
   image.alt=alt||'Project image';
   image.src=src;
   dialog.classList.toggle('is-gallery-view',fullscreen);
   ambient.style.backgroundImage=fullscreen?'url('+JSON.stringify(src)+')':'';
   dialog.showModal();
   document.body.style.overflow='hidden';
   fitImage();
   if(fullscreen&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
    ownsFullscreen=true;
    document.documentElement.requestFullscreen().then(()=>{
     if(!dialog.open&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    }).catch(()=>{ownsFullscreen=false;});
   }
  };
  document.querySelectorAll('[data-image]').forEach(button=>button.addEventListener('click',()=>openImage({
   src:button.dataset.image,
   alt:button.querySelector('img')?.alt||button.dataset.caption,
   opener:button
  })));
  document.addEventListener('portfolio:open-image',event=>openImage(event.detail));
  document.addEventListener('fullscreenchange',()=>{
   if(ownsFullscreen&&!document.fullscreenElement&&dialog.open)dialog.close();
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
   if(event.target===dialog||event.target===stage)dialog.close();
  });
  dialog.addEventListener('close',async()=>{
   closing=true;
   if(ownsFullscreen&&document.fullscreenElement){
    try{await document.exitFullscreen();}catch{}
   }
   ownsFullscreen=false;
   image.removeAttribute('src');
   image.alt='';
   ambient.style.backgroundImage='';
   requestAnimationFrame(()=>{
    document.body.style.overflow=previousOverflow;
    returnToGallery?.();
    returnToGallery=null;
    trigger?.focus({preventScroll:true});
    closing=false;
   });
  });
 }
})();
