(() => {
 const section = document.querySelector('.forest-survey');
 if (!section) return;
 const cards = [...section.querySelectorAll('.survey-card')];
 const range = section.querySelector('.survey-range');
 const caption = section.querySelector('.survey-caption');
 const count = section.querySelector('.survey-count');
 const stage = section.querySelector('.survey-stage');
 let current = 0, start = null, suppressClickUntil = 0;
 const select = index => {
  current = (index + cards.length) % cards.length;
  cards.forEach((card, i) => {
   card.classList.toggle('is-current', i === current);
   card.classList.toggle('is-prev', i === (current + cards.length - 1) % cards.length);
   card.classList.toggle('is-next', i === (current + 1) % cards.length);
   card.setAttribute('aria-hidden', String(i !== current));
   card.querySelector('button').tabIndex = i === current ? 0 : -1;
  });
  range.value = current;
  range.setAttribute('aria-valuetext', `${current + 1} of ${cards.length}: ${cards[current].dataset.title}`);
  range.style.setProperty('--survey-progress', `${100 * current / (cards.length - 1)}%`);
  caption.textContent = cards[current].dataset.title;
  count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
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
 select(0);
})();
