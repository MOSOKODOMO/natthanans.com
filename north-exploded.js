(() => {
 'use strict';
 const section=document.getElementById('exploded');
 if(!section)return;
 const visual=section.querySelector('.north-explode-visual');
 const canvas=section.querySelector('.north-explode-canvas');
 const layers=[...section.querySelectorAll('[data-layer]')];
 const list=[...section.querySelectorAll('[data-level]')];
 const range=section.querySelector('input[type=range]');
 const output=section.querySelector('output');
 const nav=document.querySelector('.site-header');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // Each component is an independent alpha layer. The service base stays fixed.
 const closed=[1330,1390,1470,1550,1650,1814];
 const open=[0,400,824,1140,1450,1814];
 let current=0,target=0,raf=0,lastTime=0,navHeight=60,start=0,travel=1;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const ease=v=>v*v*(3-2*v);
 function render(p){
  let highest=closed[0];
  layers.forEach((layer,i)=>{
   const local=i===5?0:ease(clamp((p-i*.145)/.42));
   const y=closed[i]+(open[i]-closed[i])*local;
   layer.style.transform=`translate3d(0,${y.toFixed(2)}px,0)`;
   if(i===0)highest=y;
   list[i].classList.toggle('is-revealed',i===5?p>.96:local>.96);
   list[i].classList.toggle('is-lifting',i<5&&local>0&&local<.96);
  });
  const maxScale=Math.min(visual.clientWidth*.94/724,(visual.clientHeight-40)/842);
  const scale=Math.min(maxScale,(visual.clientHeight-40)/(2172-highest));
  canvas.style.transform=`scale(${scale.toFixed(5)})`;
  const percent=Math.round(p*100);
  range.value=percent;output.value=percent+'%';
  section.dataset.progress=String(percent);
 }
 function tick(time){
  const elapsed=lastTime?Math.min(time-lastTime,50):16;lastTime=time;
  current+=(target-current)*(1-Math.exp(-elapsed/80));
  if(Math.abs(target-current)<.00025)current=target;
  render(current);
  if(current!==target)raf=requestAnimationFrame(tick);else{raf=0;lastTime=0;}
 }
 function update(){
  if(reduce.matches)return;
  target=clamp((scrollY-start)/travel);
  if(!raf)raf=requestAnimationFrame(tick);
 }
 function measure(){
  navHeight=nav.getBoundingClientRect().height;
  section.style.setProperty('--north-nav-height',navHeight+'px');
  start=section.getBoundingClientRect().top+scrollY-navHeight;
  travel=Math.max(1,section.offsetHeight-(innerHeight-navHeight));
  if(!reduce.matches){target=clamp((scrollY-start)/travel);current=target;render(current);}
 }
 function mode(){
  section.classList.toggle('has-scroll-explode',!reduce.matches);
  if(reduce.matches){cancelAnimationFrame(raf);raf=0;lastTime=0;}
  measure();
 }
 range.addEventListener('input',()=>{
  current=target=Number(range.value)/100;
  scrollTo({top:start+travel*target,behavior:'instant'});render(current);
 });
 addEventListener('scroll',update,{passive:true});
 addEventListener('resize',measure,{passive:true});
 reduce.addEventListener('change',mode);
 const layout=new ResizeObserver(measure);
 layout.observe(nav);
 layout.observe(document.querySelector('main'));
 mode();
})();
