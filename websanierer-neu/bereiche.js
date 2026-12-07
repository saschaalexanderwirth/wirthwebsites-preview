(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // 1 · Drei Bilder: erst "vorher" zeigen, dann verwandeln. Danach führt eine kurze Demo das Halten vor.
  const panels = [...document.querySelectorAll('.nb-panel')];
  const row = document.querySelector('[data-nb-panels]');
  let userTouched = false, demoStarted = false, settled = 0;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const rowVisible = () => { const r = row.getBoundingClientRect(); return r.top < innerHeight * .75 && r.bottom > innerHeight * .25; };

  function runDemo() {
    if (demoStarted || userTouched || reduced.matches) return;
    demoStarted = true;
    panels.forEach((panel, index) => {
      later(() => {
        if (userTouched || !rowVisible()) return;
        panel.classList.add('is-holding'); panel.classList.remove('is-after');
        // Die Demo gibt ihr Bild immer wieder frei, außer jemand hält es gerade selbst.
        later(() => { if (panel.dataset.userHold) return; panel.classList.remove('is-holding'); requestAnimationFrame(() => panel.classList.add('is-after')); }, 1400);
      }, index * 3300);
    });
  }
  // Die Verwandlungen laufen nacheinander, in der Reihenfolge, in der die Bilder sichtbar werden:
  // jedes Bild zeigt erst kurz sein "vorher", und das nächste startet erst, wenn das vorige fertig ist.
  const queue = [];
  let nextFree = 0, playing = false;
  function playNext() {
    if (playing || !queue.length) return;
    playing = true;
    const {panel, seenAt} = queue.shift();
    const wait = reduced.matches ? 0 : Math.max(seenAt + 1300, nextFree) - performance.now();
    later(() => {
      // Hat jemand das Bild schon selbst verwandelt oder hält es gerade, entfällt die Pause danach.
      if (!panel.classList.contains('is-after') && !panel.classList.contains('is-holding')) {
        panel.classList.add('is-after');
        nextFree = performance.now() + 2000;
      }
      playing = false;
      if (++settled === panels.length) later(runDemo, 2600);
      playNext();
    }, Math.max(0, wait));
  }
  const panelObserver = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => {
      panelObserver.unobserve(entry.target);
      queue.push({panel: entry.target, seenAt: performance.now()});
    });
    playNext();
  }, {threshold: .55});
  panels.forEach(panel => {
    panelObserver.observe(panel);
    const button = panel.querySelector('.nb-hold');
    const showBefore = () => {
      userTouched = true;
      panel.dataset.userHold = '1';
      panel.classList.add('is-holding');
      panel.classList.remove('is-after');
      button.setAttribute('aria-pressed', 'true');
    };
    const showAfter = () => {
      delete panel.dataset.userHold;
      if (!panel.classList.contains('is-holding')) return;
      panel.classList.remove('is-holding');
      // Ein Frame Abstand, damit die Verwandlung jedes Mal neu abläuft.
      requestAnimationFrame(() => panel.classList.add('is-after'));
      button.setAttribute('aria-pressed', 'false');
    };
    // Maus: einfach darüberfahren. Touch und Stift: gedrückt halten.
    button.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') showBefore(); });
    button.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') showBefore(); });
    button.addEventListener('pointerleave', showAfter);
    ['pointerup', 'pointercancel'].forEach(type => button.addEventListener(type, event => { if (event.pointerType !== 'mouse') showAfter(); }));
    button.addEventListener('blur', showAfter);
    button.addEventListener('keydown', event => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) { event.preventDefault(); showBefore(); }
    });
    button.addEventListener('keyup', event => { if (event.key === ' ' || event.key === 'Enter') showAfter(); });
    button.addEventListener('contextmenu', event => event.preventDefault());
  });

  // Einmalige Eingänge für „Alles aus einer Hand“ und die Übergabe.
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    revealObserver.unobserve(entry.target);
  }), {threshold: .35});
  document.querySelectorAll('[data-nb-handover], [data-reveal-once]').forEach(element => revealObserver.observe(element));

  // 2 · Ablauf: natürlicher Scroll steuert Zähler, Text und Bühne.
  const flow = document.querySelector('[data-nb-flow]');
  if (!flow) return;
  const track = flow.querySelector('.nb-flow-track');
  const stage = flow.querySelector('.nb-stage');
  const steps = [...flow.querySelectorAll('.nb-steps li')];
  const fills = [...flow.querySelectorAll('.nb-progress i')];
  let live = false, current = -1, frame = 0;

  function setScene(index) {
    if (index === current) return;
    current = index;
    stage.dataset.scene = String(index);
    flow.style.setProperty('--step', index);
    steps.forEach((step, position) => {
      step.classList.toggle('is-active', position === index);
      step.classList.toggle('is-past', position < index);
    });
  }
  function update() {
    frame = 0;
    if (!live) return;
    const bounds = track.getBoundingClientRect();
    const distance = Math.max(1, bounds.height - innerHeight);
    const progress = clamp(-bounds.top / distance, 0, 1) * steps.length;
    fills.forEach((fill, position) => fill.style.setProperty('--fill', clamp(progress - position, 0, 1).toFixed(3)));
    setScene(Math.min(steps.length - 1, Math.floor(progress)));
  }
  function evaluate() {
    const phone = innerWidth <= 650;
    live = !reduced.matches && (phone ? innerHeight >= 560 : innerHeight > 620);
    flow.classList.toggle('is-live', live);
    if (!live) {
      current = -1;
      steps.forEach(step => step.classList.remove('is-active', 'is-past'));
      stage.dataset.scene = '0';
    }
    update();
  }
  const requestUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
  addEventListener('scroll', requestUpdate, {passive: true});
  addEventListener('resize', evaluate);
  reduced.addEventListener('change', evaluate);
  evaluate();
})();
