/* Render wheel: on laptops the project's renders sit on a ring around a large
   main view; on phones they form a vertical reel. Scrolling turns the wheel:
   down brings the next render (right / below) into the main view, up goes back.
   The motion eases towards the scroll position, so mouse-wheel steps glide
   instead of jumping. Each main view casts its ambient glow.
   The first visit uses native scrolling. Once passed, the gallery contracts
   to one static screen. Deliberate centre-image exploration can turn it again
   without reinstating the long scroll. This state lasts only for this visit. */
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
  const selectedIndex = () => wrap(Math.round(cur ?? target));
  const nearestPosition = index => target + ((index - wrap(target) + n * 1.5) % n - n / 2);
  section.style.setProperty('--frames', n);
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
  let geo = null, cur = null, target = 0, running = false, last = 0, raf = 0;
  let completed = false, entered = false, exploring = null, hoverTimer = 0;
  let pointerDistance = 0, point = null, touchStart = null, suppressImageClickUntil = 0;
  const explore = document.createElement('button');
  explore.type = 'button';
  explore.className = 'rs-explore';
  explore.textContent = 'Explore images';
  explore.hidden = true;
  explore.setAttribute('aria-pressed', 'false');
  explore.title = 'Scroll over the centre image or use arrow keys to explore. Escape returns to page scrolling.';
  stage.append(explore);
  let viewing = false;
  const openSelected = () => {
   const index = selectedIndex();
   const image = frames[index].querySelector('.rs-image');
   const returnOffset = geo.headerHeight - section.getBoundingClientRect().top;
   stopExploring();
   cancelAnimationFrame(raf);
   running = false; last = 0;
   target = cur = index;
   render(cur);
   viewing = true;
   document.dispatchEvent(new CustomEvent('portfolio:open-image', { detail: {
    src: image.currentSrc || image.src,
    alt: image.alt,
    opener: frames[index],
    fullscreen: true,
    onClose: () => {
     measure();
     target = cur = index;
     const top = section.getBoundingClientRect().top + window.scrollY - geo.headerHeight;
     window.scrollTo({ top: top + (completed ? returnOffset : index * geo.step), behavior: 'instant' });
     render(cur);
     viewing = false;
    }
   }}));
  };

  const measure = () => {
   // Keep the stage, jump links and scroll distances aligned below the sticky header.
   const headerHeight = header?.getBoundingClientRect().height || 0;
   document.documentElement.style.setProperty('--header-height', headerHeight + 'px');
   const W = stage.clientWidth, H = stage.clientHeight, mobile = W <= 700;
   const step = (stage.getBoundingClientRect().height + headerHeight) * Number(getComputedStyle(section).getPropertyValue('--frame-step'));
   geo = mobile ? {
    W, H, mobile, headerHeight, step,
    heroW: W * 0.94, heroH: H * 0.34,
    heroX: W / 2, heroY: H * 0.28,
    reelGap: H * 0.3
   } : {
    W, H, mobile, headerHeight, step,
    heroW: Math.min(W * 0.62, H * 1.25), heroH: H * 0.7,
    heroX: W / 2, heroY: H * 0.45,
    cx: W / 2, cy: H * 0.55,
    rx: W * 0.37, ry: H * 0.33,
    side: 0.42,  // renders either side of the main one
    thumb: 0.24 // renders at the bottom of the wheel
   };
   frames.forEach(f => { f.style.width = geo.heroW + 'px'; f.style.height = geo.heroH + 'px'; });
  };

  // Scroll position -> wheel position (0 = first render in the main view).
  const readTarget = () => {
   const travelled = geo.headerHeight - section.getBoundingClientRect().top;
   section.classList.toggle('is-scrolled', travelled > 20);
   if (n < 2) return 0;
   const raw = clamp(travelled / geo.step, 0, n - 1);
   const k = Math.min(Math.floor(raw), n - 2);
   // Rest on each render, then turn to the next one.
   return k + ease(clamp((raw - k - 0.15) / 0.7, 0, 1));
  };

  const render = p => {
   const slot = (Math.PI * 2) / Math.max(n, 2);
   frames.forEach((f, i) => {
    let near, x, y, s, o, depth;
    if (geo.mobile) {
     // Vertical reel: renders stacked down the screen, the top one is main.
     const d = completed ? wrap(i - p + 1) - 1 : i - p;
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
   if (bar) bar.style.transform = `scaleX(${n > 1 ? (completed ? index : p) / (n - 1) : 1})`;
  };

  const tick = now => {
   const dt = Math.min(64, now - (last || now));
   last = now;
   const k = reduce.matches ? 1 : 1 - Math.exp(-dt / SMOOTH_MS);
   cur = cur === null ? target : cur + (target - cur) * k;
   if (Math.abs(target - cur) < 0.0008) cur = target;
   render(cur);
   if (cur !== target) raf = requestAnimationFrame(tick);
   else {
    // Keep the phase bounded without changing the ring's visible position.
    if (completed) target = cur = wrap(target);
    running = false; last = 0;
   }
  };
  const animate = () => {
   if (!running) { running = true; raf = requestAnimationFrame(tick); }
  };
  const stopExploring = () => {
   clearTimeout(hoverTimer);
   hoverTimer = 0;
   pointerDistance = 0;
   exploring = null;
   section.classList.remove('is-exploring');
   explore.setAttribute('aria-pressed', 'false');
   explore.textContent = 'Explore images';
  };
  const startExploring = source => {
   if (!completed || n < 2) return;
   exploring = source;
   section.classList.add('is-exploring');
   explore.setAttribute('aria-pressed', 'true');
   explore.textContent = geo.mobile ? 'Swipe to explore' : 'Scroll or ← → to explore';
  };

  // Change the height only off screen, compensating for the removed space.
  // Disabling browser anchoring briefly prevents a second scroll adjustment.
  const changeHeight = (compact, preserveBelow) => {
   const y = window.scrollY, oldHeight = section.offsetHeight;
   const root = document.documentElement, anchoring = root.style.overflowAnchor;
   root.style.overflowAnchor = 'none';
   section.classList.toggle('is-complete', compact);
   if (preserveBelow) window.scrollTo({ top: y + section.offsetHeight - oldHeight, behavior: 'instant' });
   requestAnimationFrame(() => { root.style.overflowAnchor = anchoring; });
  };
  const finish = () => {
   if (completed || n < 2) return;
   completed = true;
   stopExploring();
   cancelAnimationFrame(raf);
   running = false; last = 0;
   target = cur = n - 1;
   render(cur);
   changeHeight(true, true);
   explore.hidden = false;
  };
  const wake = () => {
   if (viewing || document.getElementById('image-dialog')?.open) return;
   if (completed) { stopExploring(); return; }
   const rect = section.getBoundingClientRect();
   if (entered && rect.bottom <= geo.headerHeight) { finish(); return; }
   if (rect.top < window.innerHeight && rect.bottom > geo.headerHeight) entered = true;
   target = readTarget();
   animate();
  };
  window.addEventListener('scroll', wake, { passive: true });
  const resize = () => { measure(); render(cur ?? 0); wake(); };
  window.addEventListener('resize', resize);
  if (header) new ResizeObserver(resize).observe(header);

  // A parked mouse must not reactivate a gallery scrolling underneath it.
  // Require actual pointer movement, a short dwell and the visible main image.
  const inCentre = (x, y, imageOnly = false) => {
   const r = imageOnly ? frames[selectedIndex()].querySelector('.rs-image').getBoundingClientRect() : stage.getBoundingClientRect();
   const left = imageOnly ? r.left + r.width * .05 : r.left + geo.heroX - geo.heroW / 2;
   const right = imageOnly ? r.right - r.width * .05 : left + geo.heroW;
   const top = imageOnly ? r.top + r.height * .05 : r.top + geo.heroY - geo.heroH / 2;
   const bottom = imageOnly ? r.bottom - r.height * .05 : top + geo.heroH;
   return x > left && x < right && y > Math.max(0, top) && y < Math.min(window.innerHeight, bottom);
  };
  stage.addEventListener('pointermove', e => {
   if (!completed || e.pointerType !== 'mouse') return;
   const moved = point ? Math.hypot(e.clientX - point.x, e.clientY - point.y) : Math.hypot(e.movementX, e.movementY);
   point = { x: e.clientX, y: e.clientY };
   if (!inCentre(point.x, point.y)) {
    if (exploring !== 'control') stopExploring();
    return;
   }
   if (moved < 1 || exploring) return;
   pointerDistance += moved;
   if (pointerDistance < 8 || hoverTimer) return;
   hoverTimer = setTimeout(() => {
    hoverTimer = 0;
    if (point && inCentre(point.x, point.y)) startExploring('pointer');
   }, 220);
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { point = null; stopExploring(); });
  stage.addEventListener('wheel', e => {
   if (!completed || !exploring || e.ctrlKey || !inCentre(e.clientX, e.clientY)) return;
   const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? geo.H : 1;
   const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
   if (!delta) return;
   e.preventDefault();
   // Continuous phase crosses last/first in either direction without reversing
   // through the whole gallery. Leaving the centre still releases page scroll.
   target += delta * unit / geo.step;
   animate();
  }, { passive: false });
  explore.addEventListener('click', () => exploring ? stopExploring() : startExploring('control'));
  explore.addEventListener('keydown', e => {
   let next;
   if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.round(target) - 1;
   else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.round(target) + 1;
   else if (e.key === 'Home') next = nearestPosition(0);
   else if (e.key === 'End') next = nearestPosition(n - 1);
   else return;
   e.preventDefault(); startExploring('control'); target = next; animate();
  });
  explore.addEventListener('blur', stopExploring);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') stopExploring(); });
  stage.addEventListener('pointerdown', e => {
   if (completed && e.pointerType === 'touch' && inCentre(e.clientX, e.clientY)) touchStart = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  stage.addEventListener('pointercancel', () => { touchStart = null; });
  stage.addEventListener('pointerup', e => {
   if (!touchStart) return;
   const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
   touchStart = null;
   if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    suppressImageClickUntil = Date.now() + 400;
    startExploring('control'); target = Math.round(target) + (dx < 0 ? 1 : -1); animate();
   }
  }, { passive: true });

  // Side images turn the wheel; the centre image opens the viewer.
  frames.forEach((f, i) => {
   f.setAttribute('role', 'button');
   f.setAttribute('aria-label', (f.querySelector('.rs-image')?.alt || 'Project image') + ' — view fullscreen');
   f.addEventListener('keydown', e => {
    if (f.classList.contains('is-main') && (e.key === 'Enter' || e.key === ' ')) {
     e.preventDefault(); openSelected();
    }
   });
   f.addEventListener('click', e => {
    if (Date.now() < suppressImageClickUntil) return;
    if (f.classList.contains('is-main')) {
     if (e.target === f.querySelector('.rs-image')) openSelected();
     return;
    }
    if (completed) { startExploring('control'); target = nearestPosition(i); animate(); return; }
    if (!geo) return;
    const top = section.getBoundingClientRect().top + window.scrollY - geo.headerHeight;
    window.scrollTo({ top: top + i * geo.step, behavior: reduce.matches ? 'instant' : 'smooth' });
   });
  });

  if (skip) skip.addEventListener('click', e => {
   const t = document.querySelector(skip.getAttribute('href'));
   if (!t) return;
   e.preventDefault();
   // Jump straight past the wheel instead of turning through every render.
   window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - geo.headerHeight, behavior: 'instant' });
   finish();
   if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
   t.focus({ preventScroll: true });
  });

  measure();
  target = readTarget();
  cur = target;
  render(cur);
  wake();

  // A browser Back/Forward restoration is a new project visit too.
  window.addEventListener('pageshow', e => {
   if (!e.persisted) return;
   const below = section.getBoundingClientRect().bottom <= geo.headerHeight;
   completed = false; entered = false;
   stopExploring(); explore.hidden = true;
   changeHeight(false, below);
   measure(); target = cur = readTarget(); render(cur);
  });
 });
})();
