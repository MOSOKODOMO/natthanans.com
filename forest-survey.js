(() => {
 const section = document.querySelector('.forest-survey');
 if (!section) return;
 const cards = [...section.querySelectorAll('.survey-card')];
 const range = section.querySelector('.survey-range');
 const caption = section.querySelector('.survey-caption');
 const count = section.querySelector('.survey-count');
 const stage = section.querySelector('.survey-stage');
 let current = 0, start = null, suppressClickUntil = 0;
 const layout = () => {
  const height = stage.clientHeight, viewport = stage.clientWidth;
  const gap = Math.max(14, Math.min(28, innerWidth * .018));
  const widths = cards.map(card => {
   const img = card.querySelector('img');
   return height * Number(img.getAttribute('width')) / Number(img.getAttribute('height'));
  });
  let total = 0;
  const centres = widths.map(width => { const centre = total + width / 2; total += width + gap; return centre; });
  cards.forEach((card, i) => {
   let distance = centres[i] - centres[current];
   if (distance > total / 2) distance -= total;
   if (distance < -total / 2) distance += total;
   const left = viewport / 2 + distance - widths[i] / 2;
   const previous = Number(card.dataset.position);
   card.style.transition = Number.isFinite(previous) && Math.abs(previous - left) > total / 2 ? 'none' : '';
   card.style.width = `${widths[i]}px`;
   card.style.transform = `translate3d(${left}px,0,0)`;
   card.dataset.position = left;
   const visible = left + widths[i] > 0 && left < viewport;
   card.setAttribute('aria-hidden', String(!visible));
   card.querySelector('button').tabIndex = visible ? 0 : -1;
  });
 };
 const select = index => {
  current = (index + cards.length) % cards.length;
  cards.forEach((card, i) => {
   card.classList.toggle('is-current', i === current);
  });
  range.value = current;
  range.setAttribute('aria-valuetext', `${current + 1} of ${cards.length}: ${cards[current].dataset.title}`);
  range.style.setProperty('--survey-progress', `${100 * current / (cards.length - 1)}%`);
  caption.textContent = cards[current].dataset.title;
  count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
  layout();
 };
 section.querySelector('.survey-prev').addEventListener('click', () => select(current - 1));
 section.querySelector('.survey-next').addEventListener('click', () => select(current + 1));
 range.addEventListener('input', () => select(Number(range.value)));
 cards.forEach((card, i) => card.addEventListener('click', event => {
  if (Date.now() < suppressClickUntil || i !== current) {
   event.preventDefault();
   event.stopImmediatePropagation();
   if (Date.now() >= suppressClickUntil) select(i);
  }
 }, true));
 stage.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  start = {x:event.clientX,y:event.clientY,id:event.pointerId};
 });
 stage.addEventListener('pointerup', event => {
  if (!start || start.id !== event.pointerId) return;
  const dx = event.clientX - start.x, dy = event.clientY - start.y;
  start = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
   suppressClickUntil = Date.now() + 350;
   select(current + (dx < 0 ? 1 : -1));
  }
 });
 stage.addEventListener('pointercancel', () => { start = null; });
 stage.addEventListener('dragstart', event => event.preventDefault());
 new ResizeObserver(layout).observe(stage);
 select(0);
})();
