(() => {
  const player = document.querySelector('[data-plan-player]');
  if (!player) return;
  const img = player.querySelector('[data-plan-image]');
  const toggle = player.querySelector('[data-plan-toggle]');
  const inspect = player.querySelector('[data-plan-inspect]');
  const stills = JSON.parse(img.dataset.planStills);
  const titles = ['Ground floor', 'Mezzanine', 'First floor', 'Second floor'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const holdMs = 2800, fadeMs = 800, cycleMs = holdMs + fadeMs;
  let playing = false, userPaused = false, visible = false, started = 0, selected = 0;

  function current() {
    const time = (performance.now() - started) % (cycleMs * stills.length);
    const floor = Math.floor(time / cycleMs);
    return (floor + (time % cycleMs >= holdMs + fadeMs / 2 ? 1 : 0)) % stills.length;
  }

  function still(index) {
    selected = index;
    playing = false;
    img.onload = null;
    img.src = stills[index];
    img.alt = 'RMIT North Precinct — ' + titles[index].toLowerCase() + ' rendered plan';
    toggle.textContent = 'Play plans';
    toggle.setAttribute('aria-pressed', 'false');
    player.dataset.planState = 'paused';
    player.dataset.planFloor = String(index);
    inspect.dataset.image = stills[index];
    inspect.dataset.caption = 'RMIT North Precinct — ' + titles[index].toLowerCase();
  }

  function play() {
    playing = true;
    started = performance.now();
    img.onload = () => { if (playing) started = performance.now(); };
    img.src = img.dataset.animation;
    img.alt = 'Four rendered floor plans fading from ground to mezzanine, first and second floor';
    toggle.textContent = 'Pause plans';
    toggle.setAttribute('aria-pressed', 'true');
    player.dataset.planState = 'playing';
  }

  toggle.addEventListener('click', () => {
    if (playing) { userPaused = true; still(current()); }
    else { userPaused = false; play(); }
  });
  inspect.addEventListener('click', () => {
    userPaused = true;
    still(playing ? current() : selected);
  }, true);
  new IntersectionObserver(entries => {
    for (const entry of entries) {
      visible = entry.isIntersecting;
      if (visible && !userPaused && !reduce.matches && !playing) play();
      else if (!visible && playing) still(current());
    }
  }, {threshold: .15}).observe(player);
  reduce.addEventListener('change', () => {
    if (reduce.matches && playing) still(current());
    else if (!reduce.matches && visible && !userPaused && !playing) play();
  });
})();
