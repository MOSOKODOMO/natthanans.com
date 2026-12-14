(() => {
 const bindWheel = (stage, previous, next, length) => {
  if (!stage || !previous || !next || length < 2) return;
  let accumulated = 0, lastEvent = 0, lastStep = -Infinity, direction = 0;
  stage.addEventListener('wheel', event => {
   // Only explicit horizontal gestures turn a strip. Vertical motion always scrolls the page.
   if (event.ctrlKey || event.defaultPrevented || !event.target.closest('img')) return;
   if (!event.shiftKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX)) return;
   const raw = event.deltaX || event.deltaY;
   if (!Number.isFinite(raw) || raw === 0) return;
   const delta = raw * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
   const now = performance.now(), sign = Math.sign(delta);
   const reversed = sign !== direction;
   if (now - lastEvent > 180 || reversed) accumulated = 0;
   direction = sign;
   lastEvent = now;
   event.preventDefault();
   // Small trackpad deltas accumulate; momentum cannot race through the strip.
   if (!reversed && now - lastStep < 550) return;
   accumulated += delta;
   if (Math.abs(accumulated) < 40) return;
   (sign > 0 ? next : previous).click();
   accumulated = 0;
   lastStep = now;
  }, {passive:false});
  stage.addEventListener('pointerleave', () => {
   accumulated = 0;
   lastEvent = 0;
   lastStep = -Infinity;
   direction = 0;
  });
 };
 document.querySelectorAll('[data-filmstrip]').forEach(section => bindWheel(
  section.querySelector('.survey-stage'),
  section.querySelector('.survey-prev'),
  section.querySelector('.survey-next'),
  section.querySelectorAll('.survey-card').length
 ));
 bindWheel(document.querySelector('.carousel'), document.getElementById('prev-slide'),
  document.getElementById('next-slide'), document.querySelectorAll('.carousel-slide').length);
})();
