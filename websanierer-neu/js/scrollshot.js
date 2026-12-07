/** Scrollgekoppelte Seitenvorschau: Beim Wischen läuft der lange Screenshot im Rahmen mit. Keine Eigenbewegung. */
export function mountScrollShots(root = document) {
  const shots = [...root.querySelectorAll('[data-scrollshot]')]
    .map(frame => ({ frame, image: frame.querySelector('img'), card: frame.closest('.ww-study-frame') }))
    .filter(shot => shot.image);
  if (!shots.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let queued = false;
  // Versatz in Bildpunkten: ruhig und etwas langsamer als der Finger, damit man mitlesen kann.
  function offset({ frame }) {
    return (innerHeight * .9 - frame.getBoundingClientRect().top) * .45;
  }
  function update() {
    queued = false;
    shots.forEach(shot => {
      const manual = motion.matches;
      shot.frame.classList.toggle('ww-scrollshot-manual', manual && shot.frame.dataset.scrollshot === 'card');
      const target = shot.image.closest('picture') || shot.image;
      if (shot.card) {
        const t = Math.min(1, Math.max(0, (innerHeight - shot.card.getBoundingClientRect().top) / (innerHeight * .55)));
        shot.card.style.transform = manual ? '' : `scale(${.9 + .1 * t})`;
      }
      if (manual) { target.style.transform = ''; return; }
      const range = target.offsetHeight - shot.frame.clientHeight;
      target.style.transform = range > 0 ? `translate3d(0, ${-Math.min(range, Math.max(0, offset(shot)))}px, 0)` : '';
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  motion.addEventListener('change', queue);
  shots.forEach(({ image }) => image.addEventListener('load', queue));
  queue();
}
