/** „So funktioniert's": Linie füllt sich beim Scrollen bis zur Bildschirmmitte, erreichte Punkte werden grün. */
export function mountTimeline(root = document.querySelector('[data-tl]')) {
  const track = root?.querySelector('[data-tl-list]');
  const fill = root?.querySelector('[data-tl-fill]');
  if (!track || !fill) return;
  root.classList.add('tl-js');
  const items = [...track.querySelectorAll('.tl-item')];
  const dots = items.map(item => item.querySelector('.tl-dot'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;
  function update() {
    queued = false;
    const line = fill.parentElement.getBoundingClientRect();
    const mark = innerHeight * (motion.matches ? 1 : .55);
    const h = Math.max(0, Math.min(line.height, mark - line.top));
    track.style.setProperty('--tl-h', h + 'px');
    items.forEach((item, i) => {
      const dot = dots[i].getBoundingClientRect();
      item.classList.toggle('is-on', dot.top + dot.height / 2 <= mark);
      if (dot.top < innerHeight * .9) item.classList.add('is-seen');
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  motion.addEventListener('change', queue);
  update();
}
