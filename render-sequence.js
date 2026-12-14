/* Project galleries use one screen in normal page flow. Image navigation never consumes vertical scrolling. */
(() => {
 const sections = [...document.querySelectorAll('.render-sequence')];
 if (!sections.length) return;
 const header = document.querySelector('.site-header');
 const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
 const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
 const ease = t => t * t * (3 - 2 * t);
 const lerp = (a, b, t) => a + (b - a) * t;
 const SMOOTH_MS = 110; // time constant of the glide

 sections.forEach(section => {
  const stage = section.querySelector('.rs-stage');
  const frames = [...section.querySelectorAll('.rs-frame')];
  const n = frames.length;
  if (!n) return;
  const wrap = value => ((value % n) + n) % n;
  const selectedIndex = () => wrap(Math.round(cur));
  const nearestPosition = index => target + ((index - wrap(target) + n * 1.5) % n - n / 2);
  section.classList.add('is-active');
  if (n === 1) section.classList.add('is-single');

  // Glows and captions live on the stage, not inside the moving frames.
  const glowLayer = document.createElement('div');
  glowLayer.className = 'rs-glows';
  glowLayer.setAttribute('aria-hidden', 'true');
  const capLayer = document.createElement('div');
  capLayer.className = 'rs-captions';
  stage.prepend(glowLayer);
  stage.append(capLayer);
  const glows = frames.map(f => { const g = f.querySelector('.rs-glow'); if (g) glowLayer.append(g); return g; });
  const caps = frames.map(f => { const c = f.querySelector('figcaption'); if (c) capLayer.append(c); return c; });

  const count = section.querySelector('.rs-current');
  const bar = section.querySelector('.rs-progress span');
  const skip = section.querySelector('.rs-skip');
  let geo, cur = 0, target = 0, last = 0, raf = 0;
  let touchStart = null, suppressImageClickUntil = 0;

  const openSelected = () => {
   const index = selectedIndex();
   const image = frames[index].querySelector('.rs-image');
   cancelAnimationFrame(raf);
   raf = last = 0;
   target = cur = index;
   render(cur);
   document.dispatchEvent(new CustomEvent('portfolio:open-image', { detail: {
    src: image.currentSrc || image.src,
    alt: image.alt,
    opener: frames[index],
    fullscreen: true,
    onClose: resize
   }}));
  };

  const measure = () => {
   const headerHeight = header?.getBoundingClientRect().height || 0;
   document.documentElement.style.setProperty('--header-height', headerHeight + 'px');
   const W = stage.clientWidth, H = stage.clientHeight, mobile = W <= 700;
   geo = mobile ? {
    H, mobile, headerHeight,
    heroW: W * 0.94, heroH: H * 0.34,
    heroX: W / 2, heroY: H * 0.28,
    reelGap: H * 0.3
   } : {
    H, mobile, headerHeight,
    heroW: Math.min(W * 0.62, H * 1.25), heroH: H * 0.7,
    heroX: W / 2, heroY: H * 0.45,
    cx: W / 2, cy: H * 0.55,
    rx: W * 0.37, ry: H * 0.33,
    side: 0.42,  // renders either side of the main one
    thumb: 0.24 // renders at the bottom of the wheel
   };
   frames.forEach(f => { f.style.width = geo.heroW + 'px'; f.style.height = geo.heroH + 'px'; });
  };

  const render = p => {
   const slot = (Math.PI * 2) / Math.max(n, 2);
   frames.forEach((f, i) => {
    let near, x, y, s, o, depth;
    if (geo.mobile) {
     // Vertical reel: renders stacked down the screen, the top one is main.
     const d = wrap(i - p + 1) - 1;
     near = ease(clamp(1 - Math.abs(d), 0, 1));
     x = geo.heroX;
     y = geo.heroY + d * geo.reelGap;
     s = d >= 0 ? lerp(0.82, 1, near) : lerp(0.75, 1, near);
     o = d >= 0 ? lerp(0.7, 1, near) : clamp(1 + d * 1.4, 0, 1);
     o *= clamp((geo.H * 0.82 - y) / (geo.H * 0.14), 0, 1); // clear of the caption
     depth = Math.abs(d) * 3;
    } else {
     // Ring: angle from the main position, wrapped to [-PI, PI].
     let a = (i - p) * slot;
     a = Math.atan2(Math.sin(a), Math.cos(a));
     near = ease(clamp(1 - Math.abs(a) / slot, 0, 1)); // 1 = main view
     const back = n > 2 ? clamp((Math.abs(a) - slot) / (Math.PI - slot), 0, 1) : 0;
     x = lerp(geo.cx + geo.rx * Math.sin(a), geo.heroX, near);
     y = lerp(geo.cy - geo.ry * Math.cos(a), geo.heroY, near);
     s = lerp(lerp(geo.side, geo.thumb, back), 1, near);
     o = lerp(lerp(0.9, 0.6, back), 1, near);
     // Keep the lower thumbnails clear of the caption.
     y = Math.min(y, geo.H - Math.min(68, geo.H * 0.15) - geo.heroH * s / 2);
     depth = Math.abs(a) * 4;
    }
    f.style.transform = `translate3d(${(x - geo.heroW / 2).toFixed(2)}px, ${(y - geo.heroH / 2).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    f.style.zIndex = String(20 + Math.round(near * 40) - Math.round(depth));
    f.style.opacity = o.toFixed(3);
    f.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    f.classList.toggle('is-main', near > 0.5);
    f.tabIndex = near > 0.5 ? 0 : -1;
    f.setAttribute('aria-hidden', near > 0.5 ? 'false' : 'true');
    if (glows[i]) { glows[i].style.opacity = near.toFixed(3); glows[i].style.visibility = near < 0.01 ? 'hidden' : 'visible'; }
    if (caps[i]) caps[i].style.opacity = clamp(near * 2 - 1, 0, 1).toFixed(3);
   });
   const index = wrap(Math.round(p));
   if (count) count.textContent = String(index + 1).padStart(2, '0');
   if (bar) bar.style.transform = `scaleX(${n > 1 ? index / (n - 1) : 1})`;
  };

  const tick = now => {
   const dt = Math.min(64, now - (last || now));
   last = now;
   const k = reduce.matches ? 1 : 1 - Math.exp(-dt / SMOOTH_MS);
   cur += (target - cur) * k;
   if (Math.abs(target - cur) < 0.0008) cur = target;
   render(cur);
   if (cur !== target) raf = requestAnimationFrame(tick);
   else {
    // Keep the phase bounded without changing the ring's visible position.
    target = cur = wrap(target);
    raf = last = 0;
   }
  };
  const goTo = position => {
   target = position;
   if (!raf) raf = requestAnimationFrame(tick);
  };
  const step = direction => goTo(target + direction);

  if (n > 1) {
   const controls = document.createElement('div');
   controls.className = 'rs-controls';
   const addArrow = (direction, label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.textContent = direction < 0 ? '←' : '→';
    button.addEventListener('click', () => step(direction));
    controls.append(button);
   };
   addArrow(-1, 'Previous image');
   addArrow(1, 'Next image');
   stage.insertBefore(controls, stage.firstChild);
   stage.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else return;
    e.preventDefault();
   });
   stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && e.isPrimary) touchStart = { x: e.clientX, y: e.clientY };
   }, { passive: true });
   stage.addEventListener('pointercancel', () => { touchStart = null; });
   stage.addEventListener('pointerup', e => {
    if (!touchStart || !e.isPrimary) return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
     suppressImageClickUntil = Date.now() + 400;
     step(dx < 0 ? 1 : -1);
    }
   }, { passive: true });
  }

  // Side images turn the wheel; the centre image opens the viewer.
  frames.forEach((f, i) => {
   f.setAttribute('role', 'button');
   f.setAttribute('aria-label', (f.querySelector('.rs-image')?.alt || 'Project image') + ' — view fullscreen');
   f.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
     e.preventDefault(); openSelected();
    }
   });
   f.addEventListener('click', e => {
    if (Date.now() < suppressImageClickUntil) return;
    if (f.classList.contains('is-main')) {
     if (e.target === f.querySelector('.rs-image')) openSelected();
     return;
    }
    goTo(nearestPosition(i));
   });
  });

  if (skip) skip.addEventListener('click', e => {
   const t = document.querySelector(skip.getAttribute('href'));
   if (!t) return;
   e.preventDefault();
   window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - geo.headerHeight, behavior: 'instant' });
   if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
   t.focus({ preventScroll: true });
  });

  const resize = () => { measure(); render(cur); };
  resize();
  window.addEventListener('resize', resize);
  if (header) new ResizeObserver(resize).observe(header);
 });
})();
