/** Native, user-controlled portfolio previews. No external dependencies or storage. */
export function mountPortfolio(root = document.querySelector('[data-portfolio]')) {
  if (!root) return { destroy() {} };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = root.querySelector('[data-study-dialog]');
  const title = dialog?.querySelector('[data-study-title]');
  const description = dialog?.querySelector('[data-study-description]');
  const fullImage = dialog?.querySelector('[data-study-image]');
  const close = dialog?.querySelector('[data-study-close]');
  const cleanup = [];
  const studies = [];
  let active = null;
  let opener = null;
  let frame = 0;
  let previousTime = 0;
  let destroyed = false;
  const on = (target, type, handler, options) => {
    if (!target) return;
    target.addEventListener(type, handler, options);
    cleanup.push(() => target.removeEventListener(type, handler, options));
  };
  function refresh(study) {
    study.play.hidden = motion.matches;
    study.play.disabled = motion.matches || study.window.scrollHeight <= study.window.clientHeight + 1;
    study.play.textContent = active === study ? 'Vorschau pausieren' : study.finished ? 'Erneut ansehen' : 'Vorschau abspielen';
    study.play.setAttribute('aria-pressed', String(active === study));
  }
  function stop(study = active, finished = false) {
    if (!study) return;
    if (active === study) {
      cancelAnimationFrame(frame);
      frame = 0;
      active = null;
      previousTime = 0;
    }
    study.finished = finished;
    refresh(study);
  }
  function tick(now) {
    frame = 0;
    if (!active || destroyed) return;
    if (motion.matches || document.hidden) { stop(); return; }
    const study = active;
    const elapsed = previousTime ? Math.min(now - previousTime, 48) : 0;
    previousTime = now;
    const limit = Math.max(0, study.window.scrollHeight - study.window.clientHeight);
    const next = Math.min(limit, study.window.scrollTop + elapsed * .038);
    study.window.scrollTop = next;
    if (next >= limit - 1) stop(study, true);
    else frame = requestAnimationFrame(tick);
  }
  function start(study) {
    if (motion.matches || document.hidden || destroyed || dialog?.open) return;
    if (active === study) { stop(study); return; }
    stop();
    study.finished = false;
    study.window.scrollTop = 0;
    active = study;
    previousTime = 0;
    refresh(study);
    frame = requestAnimationFrame(tick);
  }
  function naturalDimensions() {
    if (fullImage?.naturalWidth) {
      fullImage.width = fullImage.naturalWidth;
      fullImage.height = fullImage.naturalHeight;
    }
  }
  function restoreFocus() {
    const trigger = opener;
    opener = null;
    if (!destroyed && trigger?.isConnected && document.activeElement !== trigger) trigger.focus({ preventScroll: true });
  }
  function open(study, trigger) {
    if (!dialog || !title || !description || !fullImage || dialog.open) return;
    stop();
    title.textContent = study.article.querySelector('h3')?.textContent.trim() || 'Website-Entwurf';
    description.textContent = study.article.querySelector('[data-study-summary]')?.textContent.trim() || '';
    fullImage.alt = study.image.alt || title.textContent;
    fullImage.width = study.image.naturalWidth || Number(study.image.getAttribute('width')) || 1;
    fullImage.height = study.image.naturalHeight || Number(study.image.getAttribute('height')) || 1;
    fullImage.src = study.image.currentSrc || study.image.src;
    naturalDimensions();
    opener = trigger;
    dialog.showModal();
    const media = dialog.querySelector('.ww-study-dialog-media');
    if (media) media.scrollTop = 0;
  }
  root.querySelectorAll('[data-study]').forEach(article => {
    const window = article.querySelector('[data-study-window]');
    const play = article.querySelector('[data-study-play]');
    const image = window?.querySelector('img');
    const openButton = article.querySelector('[data-study-open]');
    if (!window || !play || !image) return;
    const initial = { hidden: play.hidden, disabled: play.disabled, text: play.textContent, pressed: play.getAttribute('aria-pressed') };
    const study = { article, window, play, image, initial, finished: false };
    studies.push(study);
    on(play, 'click', () => start(study));
    if (openButton && typeof dialog?.showModal === 'function') {
      openButton.setAttribute('aria-haspopup', 'dialog');
      on(openButton, 'click', event => { event.preventDefault(); open(study, openButton); });
    }
    const manual = event => {
      if (!event.target.closest?.('[data-study-play]') && active === study) stop(study);
    };
    on(window, 'wheel', manual, { passive: true });
    on(window, 'pointerdown', manual, { passive: true });
    on(window, 'keydown', manual);
    on(image, 'load', () => refresh(study));
    refresh(study);
  });
  const visibility = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (!entry.isIntersecting && active?.window === entry.target) stop(); });
  });
  studies.forEach(study => visibility.observe(study.window));
  const sizes = new ResizeObserver(() => studies.forEach(refresh));
  studies.forEach(study => sizes.observe(study.window));
  on(document, 'visibilitychange', () => { if (document.hidden) stop(); });
  on(motion, 'change', () => { stop(); studies.forEach(refresh); });
  on(close, 'click', () => { if (dialog?.open) dialog.close(); });
  on(dialog, 'close', restoreFocus); // Escape keeps its native cancel/close behavior.
  on(fullImage, 'load', naturalDimensions);
  return {
    destroy() {
      if (destroyed) return;
      stop();
      if (opener && dialog?.open) dialog.close();
      restoreFocus();
      destroyed = true;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      sizes.disconnect();
      cleanup.forEach(remove => remove());
      studies.forEach(({ play, initial }) => {
        play.hidden = initial.hidden;
        play.disabled = initial.disabled;
        play.textContent = initial.text;
        if (initial.pressed === null) play.removeAttribute('aria-pressed');
        else play.setAttribute('aria-pressed', initial.pressed);
      });
    },
  };
}
