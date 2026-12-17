(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const roleItems = Array.from(document.querySelectorAll('.role-text'));
  let active = 0;
  let timer = null;
  const pause = () => reduced.matches;
  function changeRole() {
    if (pause() || document.hidden) return;
    const before = roleItems[active];
    const after = roleItems[(active + 1) % roleItems.length];
    before.classList.remove('active');
    before.classList.add('exit');
    after.classList.remove('exit');
    after.classList.add('active');
    active = (active + 1) % roleItems.length;
    setTimeout(() => before.classList.remove('exit'), 700);
  }
  root.classList.add('motion-ready');
  if (roleItems.length > 1) timer = setInterval(changeRole, 2500);
  const reveal = [...document.querySelectorAll('section:not(.hero) > .eyebrow, section:not(.hero) > h2, #about>p, .career-date, .timeline>.card, #projects .project-panel, #skills .tech-marquee, #skills .card, #research .card, #education .card, #contact>p, #contact>.actions')];
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }, {threshold: .11, rootMargin:'0px 0px -12px 0px'});
    reveal.forEach((element, index) => {
      element.classList.add('reveal');
      if (element.matches('.project-panel')) element.style.setProperty('--reveal-delay', (index % 3) * 85 + 'ms');
      if (element.getBoundingClientRect().top < innerHeight) element.classList.add('in-view');
      else observer.observe(element);
    });
  } else reveal.forEach(element => element.classList.add('in-view'));
  const sections = Array.from(document.querySelectorAll('main>section'));
  const links = Array.from(document.querySelectorAll('nav a[href^="#"]'));
  const bar = document.querySelector('.reading-progress');
  let pending = false;
  function updateProgress() {
    pending = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const ratio = max > 0 ? scrollY / max : 0;
    bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0,ratio)) + ')';
    let current = sections[0];
    for (const section of sections) if (section.getBoundingClientRect().top <= innerHeight * .43) current = section;
    for (const link of links) {
      if (link.hash.slice(1) === current.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', () => {if (!pending) {pending = true;requestAnimationFrame(updateProgress)}}, {passive:true});
  addEventListener('resize', updateProgress, {passive:true});
  updateProgress();
  document.querySelectorAll('.project-panel').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (pause() || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.transform = 'perspective(900px) rotateX(' + (-y * 5) + 'deg) rotateY(' + (x * 6) + 'deg) translateY(-2px)';
    });
    card.addEventListener('pointerleave', () => card.style.removeProperty('transform'));
  });
})();

(() => {
  const zones = Array.from(document.querySelectorAll('.hero .magnetic-zone'));
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let current = null;
  let point = null;
  let frame = 0;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function reset(zone) {
    if (!zone) return;
    zone.classList.remove('is-attracted');
    zone.style.removeProperty('--mag-x');
    zone.style.removeProperty('--mag-y');
    zone.style.removeProperty('--mag-scale');
  }
  function clear() {
    point = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    reset(current);
    current = null;
  }
  function animate() {
    frame = 0;
    if (!point || !enabled.matches) return clear();
    // Use the stationary wrapper for hit-testing, rather than the moving link.
    let nearest = null;
    let best = 24;
    for (const zone of zones) {
      const rect = zone.getBoundingClientRect();
      const dx = Math.max(rect.left - point.x, 0, point.x - rect.right);
      const dy = Math.max(rect.top - point.y, 0, point.y - rect.bottom);
      const distance = Math.hypot(dx, dy);
      if (distance < best) { best = distance; nearest = {zone, rect}; }
    }
    if (!nearest) return clear();
    const {zone, rect} = nearest;
    if (current !== zone) { reset(current); current = zone; }
    const strength = 1 - best / 24;
    const x = clamp((point.x - rect.left - rect.width / 2) * .17, -12, 12) * strength;
    const y = clamp((point.y - rect.top - rect.height / 2) * .35, -9, 9) * strength;
    zone.style.setProperty('--mag-x', x.toFixed(2) + 'px');
    zone.style.setProperty('--mag-y', y.toFixed(2) + 'px');
    zone.style.setProperty('--mag-scale', (1 + .025 * strength).toFixed(3));
    zone.classList.add('is-attracted');
  }
  addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse') return clear();
    point = {x:event.clientX, y:event.clientY};
    if (!frame) frame = requestAnimationFrame(animate);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', clear);
  addEventListener('blur', clear);
  addEventListener('scroll', clear, {passive:true});
  addEventListener('resize', clear, {passive:true});
  enabled.addEventListener('change', clear);
})();
