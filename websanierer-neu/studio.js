(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  fetch('/inhalte.json').then(response => response.ok ? response.json() : {}).then(content => {
    document.querySelectorAll('[data-content]').forEach(element => {
      const value = content[element.dataset.content];
      if (typeof value === 'string') element.textContent = value;
    });
    document.querySelectorAll('[data-image]').forEach(element => {
      const value = content[element.dataset.image];
      if (typeof value === 'string' && value.startsWith('/assets/') && !value.includes('..')) element.src = value;
    });
  }).catch(() => {});
  // A local manifest is published only after a real generated video is ready.
  const filmHero = document.querySelector('.film-hero');
  const film = document.querySelector('.hero-film');
  const poster = document.querySelector('.film-poster');
  let filmVisible = true, filmReady = false, filmLoading = false;
  function updateFilmPlayback() {
    if (!filmReady) return;
    if (reduced.matches || document.hidden || !filmVisible) {
      film.pause();
      if (reduced.matches) filmHero.classList.remove('has-video');
      return;
    }
    film.play().catch(() => {}); // The poster remains when autoplay is unavailable.
  }
  async function loadFilm() {
    if (filmLoading || filmReady || reduced.matches || navigator.connection?.saveData) return;
    filmLoading = true;
    try {
      const response = await fetch('/assets/video/hero.json');
      if (!response.ok) return;
      const manifest = await response.json();
      const localVideo = /^\/assets\/video\/[a-z0-9._-]+\.(mp4|webm)$/i;
      const useMobile = matchMedia('(max-width: 650px)').matches && localVideo.test(manifest.mobileSrc || '');
      const source = useMobile ? manifest.mobileSrc : manifest.src;
      if (!localVideo.test(source || '') || source.includes('..')) return;
      const filmPoster = useMobile ? manifest.mobilePoster || manifest.poster : manifest.poster;
      if (typeof filmPoster === 'string' && /^\/assets\/[a-z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(filmPoster)) {
        poster.src = filmPoster;
        film.poster = filmPoster;
      }
      film.muted = true;
      film.defaultMuted = true;
      film.loop = true;
      film.playsInline = true;
      film.src = source;
      filmReady = true;
      film.load();
      updateFilmPlayback();
    } catch { /* A missing film is represented by the existing still image. */ }
    finally { filmLoading = false; }
  }
  film.addEventListener('playing', () => filmHero.classList.add('has-video'));
  film.addEventListener('error', () => {
    filmReady = false;
    filmHero.classList.remove('has-video');
  });
  new IntersectionObserver(entries => {
    filmVisible = entries[0].isIntersecting;
    updateFilmPlayback();
  }, {threshold: .05}).observe(filmHero);
  document.addEventListener('visibilitychange', updateFilmPlayback);
  reduced.addEventListener('change', () => {
    if (!filmReady) loadFilm();
    updateFilmPlayback();
  });
  loadFilm();
  const heroCompare = document.querySelector('[data-hero-compare]');
  const heroRange = document.querySelector('#hero-compare');
  function updateHeroCompare() {
    heroCompare.style.setProperty('--split', heroRange.value + '%');
    heroRange.setAttribute('aria-valuetext', heroRange.value + ' Prozent alte Website sichtbar');
  }
  heroRange.addEventListener('input', updateHeroCompare);
  updateHeroCompare();
  // Shared reveal behavior for the remaining page sections.
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), {threshold:.12});
  document.querySelectorAll('[data-reveal]').forEach(el => observer.observe(el));
  const profile = document.querySelector('#christian-profile');
  const profileTrigger = document.querySelector('.director-profile');
  profileTrigger.addEventListener('click', () => {
    profile.showModal();
    document.body.classList.add('profile-open');
  });
  profile.addEventListener('close', () => {
    document.body.classList.remove('profile-open');
    profileTrigger.focus({preventScroll:true});
  });
  profile.addEventListener('click', event => {
    const bounds = profile.getBoundingClientRect();
    if (event.target === profile && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) profile.close();
  });
  const form = document.querySelector('#quick-check');
  const result = document.querySelector('#check-result');
  const status = document.querySelector('#check-status');
  const findings = document.querySelector('#check-findings');
  const next = document.querySelector('#check-next');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const url = form.elements.url.value.trim();
    const button = form.querySelector('button');
    button.disabled = true;
    result.hidden = false;
    result.classList.add('is-loading');
    result.setAttribute('aria-busy', 'true');
    status.textContent = 'Wir rufen Ihre Startseite ab …';
    result.focus({preventScroll: true});
    result.scrollIntoView({block: 'start', behavior: reduced.matches ? 'auto' : 'smooth'});
    findings.replaceChildren(); next.hidden = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const response = await fetch('/.netlify/functions/website-check', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url}), signal: controller.signal
      });
      let data;
      try { data = await response.json(); } catch { throw new Error('Der Sofortcheck ist gerade nicht erreichbar. Bitte versuchen Sie es später oder fragen Sie uns persönlich.'); }
      if (!response.ok) throw new Error(data.error || 'Diese Website konnte nicht geprüft werden.');
      status.textContent = data.host + ' – Ihr erster Überblick';
      data.checks.forEach(check => {
        const article = document.createElement('article'); article.className = 'finding';
        const title = document.createElement('strong'); title.textContent = check.label;
        const detail = document.createElement('p'); detail.textContent = check.detail;
        const outcome = document.createElement('span'); outcome.className = check.ok ? 'pass' : 'notice';
        outcome.textContent = check.ok ? '✓ Erkannt' : '↗ Gemeinsam ansehen';
        article.append(title, detail, outcome); findings.append(article);
      });
      document.querySelector('#f-website').value = data.url;
      next.hidden = false;
    } catch (error) {
      status.textContent = error.name === 'AbortError' ? 'Die Website antwortet zu langsam. Bitte versuchen Sie es erneut oder fragen Sie uns persönlich.' : error.message;
      const link = document.createElement('a'); link.href = '#kontakt'; link.className = 'pill'; link.textContent = 'Persönlich anfragen ↗'; findings.append(link);
    } finally {
      clearTimeout(timer); button.disabled = false; result.classList.remove('is-loading'); result.removeAttribute('aria-busy');
    }
  });
})();
