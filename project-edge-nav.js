(() => {
 const nav = document.querySelector('.project-edge-nav');
 const last = document.querySelector('[data-project-last-section]');
 if (!nav || !last) return;
 const items = [...nav.querySelectorAll('.project-edge')];
 const close = item => {
  item.querySelector('.project-edge-trigger').setAttribute('aria-expanded', 'false');
  const panel = item.querySelector('.project-edge-preview');
  panel.hidden = true;
  panel.tabIndex = -1;
 };
 const open = item => {
  items.filter(other => other !== item).forEach(close);
  item.querySelector('.project-edge-trigger').setAttribute('aria-expanded', 'true');
  const panel = item.querySelector('.project-edge-preview');
  panel.hidden = false;
  panel.tabIndex = 0;
 };
 items.forEach(item => {
  const trigger = item.querySelector('.project-edge-trigger');
  let touchPreview = false;
  item.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') open(item); });
  item.addEventListener('pointerleave', event => {
   if (event.pointerType !== 'touch' && !item.contains(document.activeElement)) close(item);
  });
  item.addEventListener('focusin', () => open(item));
  item.addEventListener('focusout', event => { if (!item.contains(event.relatedTarget)) close(item); });
  trigger.addEventListener('pointerdown', event => { touchPreview = event.pointerType === 'touch' && trigger.getAttribute('aria-expanded') !== 'true'; });
  trigger.addEventListener('click', event => {
   if (touchPreview) { event.preventDefault(); open(item); touchPreview = false; }
  });
 });
 document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) items.forEach(close); });
 document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const active = items.find(item => item.querySelector('.project-edge-trigger').getAttribute('aria-expanded') === 'true');
  if (active) {
   if (active.contains(document.activeElement)) active.querySelector('.project-edge-trigger').focus();
   items.forEach(close);
  }
 });
 let pending = false;
 const update = () => {
  pending = false;
  const reached = last.getBoundingClientRect().top <= innerHeight * .75;
  const localNav = document.querySelector('.project-nav');
  nav.style.setProperty('--edge-top', `${Math.max(0, localNav?.getBoundingClientRect().bottom || 0)}px`);
  if (!reached) items.forEach(close);
  nav.hidden = !reached;
 };
 const queue = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
 addEventListener('scroll', queue, {passive:true});
 addEventListener('resize', queue);
 addEventListener('load', queue);
 new ResizeObserver(queue).observe(document.querySelector('main'));
 update();
})();
