(() => {
  const player = document.querySelector('[data-plan-player]');
  if (!player) return;
  const img = player.querySelector('[data-plan-image]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function update() {
    const source = reduce.matches ? img.dataset.static : img.dataset.animation;
    if (img.getAttribute('src') !== source) img.src = source;
    player.dataset.planState = reduce.matches ? 'static' : 'playing';
    img.alt = reduce.matches
      ? 'RMIT North Precinct — ground floor rendered plan'
      : 'Four rendered floor plans fading from ground to mezzanine, first and second floor';
  }
  reduce.addEventListener('change', update);
  update();
})();
