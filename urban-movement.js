(() => {
  const section = document.getElementById('movement');
  if (!section) return;
  const svg = section.querySelector('.movement-animation');
  const original = section.querySelector('.movement-original');
  const runners = [...section.querySelectorAll('.movement-runner')];
  const shadows = section.querySelector('.movement-shadows');
  const trace = section.querySelector('.movement-trace');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cellWidth = Number(svg.dataset.cellWidth);
  const cellHeight = Number(svg.dataset.cellHeight);
  let ready = false;
  let visible = false;
  let pending = 0;
  let previousStep = -1;
  function render() {
    pending = 0;
    if (!ready || reduced.matches || !visible) return;
    const bounds = section.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight - bounds.top) / (innerHeight + bounds.height)));
    const step = Math.floor(progress * 48);
    if (step !== previousStep) {
      runners.forEach(runner => {
        const frame = (step + Number(runner.dataset.phase)) % 12;
        runner.setAttribute('viewBox', `${frame % 4 * cellWidth} ${Math.floor(frame / 4) * cellHeight} ${cellWidth} ${cellHeight * .94}`);
      });
      previousStep = step;
    }
    shadows.setAttribute('transform', `translate(${((progress - .5) * 85).toFixed(2)} 0)`);
    trace.style.strokeDashoffset = String(1 - Math.max(0, Math.min(1, (progress - .15) / .7)));
    svg.dataset.step = String(step);
  }
  function requestRender() {
    if (!pending && visible && ready && !reduced.matches) pending = requestAnimationFrame(render);
  }
  function applyPreference() {
    const enabled = ready && !reduced.matches;
    svg.toggleAttribute('hidden', !enabled);
    original.hidden = enabled;
    section.classList.toggle('has-motion', enabled);
    requestRender();
  }
  const assets = [...new Set([...svg.querySelectorAll('image')].map(image => image.getAttribute('href')))];
  Promise.all(assets.map(src => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = reject;
    image.src = src;
  }))).then(() => { ready = true; applyPreference(); }).catch(() => {});
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    requestRender();
  }, { rootMargin: '100px' });
  observer.observe(section);
  addEventListener('scroll', requestRender, { passive: true });
  addEventListener('resize', requestRender, { passive: true });
  reduced.addEventListener('change', applyPreference);
})();
