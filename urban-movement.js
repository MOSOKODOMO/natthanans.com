(() => {
  const section = document.getElementById('movement');
  if (!section) return;
  const svg = section.querySelector('.movement-animation');
  const original = section.querySelector('.movement-original');
  const runners = [...section.querySelectorAll('.movement-runner')];
  const trace = section.querySelector('#urban-shoulder-contour');
  const footContour = section.querySelector('#urban-foot-contour');
  const reveal = section.querySelector('#urban-people-fade');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cellWidth = Number(svg.dataset.cellWidth);
  const cellHeight = Number(svg.dataset.cellHeight);
  let ready = false;
  let visible = false;
  let pending = 0;
  let revealedProgress = 0;
  // Shoulder and foot landmarks in each native 362px sprite cell.
  // A consistent virtual baseline preserves the airborne stride phases.
  const landmarks = [
    [214,100,294,331], [211,100,242,331], [215,100,196,331], [208,99,175,331],
    [204,101,136,334], [209,98,310,334], [215,100,289,334], [208,101,278,334],
    [208,103,236,335], [208,102,192,335], [212,104,147,335], [210,104,115,335]
  ];
  function atX(path, x) {
    let low = 0, high = path.getTotalLength();
    for (let i = 0; i < 18; i++) {
      const middle = (low + high) / 2;
      if (path.getPointAtLength(middle).x < x) low = middle;
      else high = middle;
    }
    return path.getPointAtLength((low + high) / 2);
  }
  function alignPoses() {
    runners.forEach(runner => {
      const frame = Number(runner.dataset.phase);
      const [shoulderX, shoulderY, footX, baseline] = landmarks[frame];
      const shoulder = atX(trace, Number(runner.dataset.shoulderPosition));
      let scale = .5;
      for (let i = 0; i < 10; i++) {
        const foot = atX(footContour, shoulder.x + (footX - shoulderX) * scale);
        scale = (foot.y - shoulder.y) / (baseline - shoulderY);
      }
      runner.setAttribute('viewBox', `${frame % 4 * cellWidth} ${Math.floor(frame / 4) * cellHeight} ${cellWidth} ${cellHeight * .94}`);
      runner.setAttribute('x', String(shoulder.x - shoulderX * scale));
      runner.setAttribute('y', String(shoulder.y - shoulderY * scale));
      runner.setAttribute('width', String(cellWidth * scale));
      runner.setAttribute('height', String(cellHeight * .94 * scale));
      runner.dataset.shoulderY = String(shoulder.y);
      runner.dataset.footY = String(shoulder.y + (baseline - shoulderY) * scale);
    });
  }
  function render() {
    pending = 0;
    if (!ready || reduced.matches || !visible) return;
    const bounds = section.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight * .8 - bounds.top) / (innerHeight * .6)));
    revealedProgress = Math.max(revealedProgress, progress);
    // Only the mask moves. The clean background and the entire foreground
    // remain aligned; a soft edge fades the people in from left to right.
    const edge = 80 + revealedProgress * 1700;
    reveal.setAttribute('x1', String(edge - 95));
    reveal.setAttribute('x2', String(edge));
    svg.dataset.revealProgress = revealedProgress.toFixed(4);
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
  }))).then(() => { alignPoses(); ready = true; applyPreference(); }).catch(() => {});
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    requestRender();
  }, { rootMargin: '100px' });
  observer.observe(section);
  addEventListener('scroll', requestRender, { passive: true });
  addEventListener('resize', requestRender, { passive: true });
  reduced.addEventListener('change', applyPreference);
})();
