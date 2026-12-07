(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // Einmalige Eingänge
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    revealObserver.unobserve(entry.target);
  }), {threshold: .18, rootMargin: '0px 0px -8% 0px'});
  document.querySelectorAll('[data-ns-reveal], .ns-contact, .ns-foot').forEach(element => revealObserver.observe(element));

  // Idee: Satz in Wörter zerlegen; der Scroll lässt sie nacheinander aufleuchten.
  const idea = document.querySelector('[data-ns-idea]');
  const ideaText = idea?.querySelector('.ns-idea-text');
  let words = [];
  if (ideaText) {
    const nodes = [...ideaText.childNodes];
    ideaText.replaceChildren();
    nodes.forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { ideaText.append(part); return; }
          const word = document.createElement('span');
          word.className = 'ns-w';
          word.textContent = part;
          ideaText.append(word);
        });
      } else {
        node.classList?.add('ns-w');
        ideaText.append(node);
      }
    });
    words = [...ideaText.querySelectorAll('.ns-w')];
  }
  function updateIdea() {
    if (!idea) return;
    if (reduced.matches) { words.forEach(word => word.classList.add('is-lit')); return; }
    const bounds = ideaText.getBoundingClientRect();
    const progress = clamp((innerHeight * .82 - bounds.top) / (innerHeight * .5), 0, 1);
    const lit = Math.round(progress * words.length);
    words.forEach((word, index) => word.classList.toggle('is-lit', index < lit));
  }

  // Schwebende Leiste: erscheint nach dem Film, verschwindet am Kontakt.
  const float = document.querySelector('[data-ns-float]');
  const hero = document.querySelector('#start');
  const contact = document.querySelector('#kontakt');
  let pastHero = false, atContact = false;
  const setFloat = () => float?.classList.toggle('is-on', pastHero && !atContact);
  if (float && hero) {
    new IntersectionObserver(([entry]) => { pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0; setFloat(); }).observe(hero);
    if (contact) new IntersectionObserver(([entry]) => { atContact = entry.isIntersecting; setFloat(); }, {threshold: .25}).observe(contact);
    const links = [...float.querySelectorAll('a[href^="#"]:not(.ns-float-mark):not(.ns-float-cta)')];
    const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.classList.toggle('is-current', link.getAttribute('href') === '#' + entry.target.id));
    }), {rootMargin: '-45% 0px -50% 0px'});
    links.forEach(link => { const target = document.querySelector(link.getAttribute('href')); if (target) sectionObserver.observe(target); });
  }

  // Vergleich: Der Regler zeigt einmal von selbst, dass er beweglich ist.
  const range = document.querySelector('#hero-compare');
  if (range && !reduced.matches) {
    let cancelled = false;
    const stop = () => { cancelled = true; };
    ['pointerdown', 'keydown', 'touchstart'].forEach(type => range.addEventListener(type, stop, {once: true, passive: true}));
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const stops = [50, 82, 18, 42];
    const sweep = () => {
      const segment = 900, start = performance.now();
      const tick = now => {
        if (cancelled) return;
        const elapsed = now - start, index = Math.min(stops.length - 2, Math.floor(elapsed / segment));
        const local = clamp((elapsed - index * segment) / segment, 0, 1);
        range.value = String(Math.round(stops[index] + (stops[index + 1] - stops[index]) * ease(local)));
        range.dispatchEvent(new Event('input', {bubbles: true}));
        if (elapsed < segment * (stops.length - 1)) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const compareObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      compareObserver.disconnect();
      setTimeout(sweep, 500);
    }, {threshold: .6});
    compareObserver.observe(range.closest('.hero-scene') || range);
  }

  let frame = 0;
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; updateIdea(); }); };
  addEventListener('scroll', onScroll, {passive: true});
  addEventListener('resize', onScroll);
  updateIdea();
})();
