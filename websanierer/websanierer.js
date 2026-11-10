(() => {
  'use strict';
  const root = document.documentElement;
  // Hat die Absicherung im Kopfskript schon freigegeben, bleibt alles sichtbar und das Intro entfällt.
  if (!root.classList.contains('seen')) root.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const clamp01 = value => clamp(value, 0, 1);
  const span = (p, from, to) => clamp01((p - from) / (to - from));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const plain = new URLSearchParams(location.search).has('ruhig'); // ?ruhig schaltet Intro und weiches Scrollen ab (zum Prüfen)
  const onChange = (query, handler) => query.addEventListener ? query.addEventListener('change', handler) : query.addListener(handler);
  const SVG = 'http://www.w3.org/2000/svg';
  const LOOP = 'M30 55C20 20 140 6 215 8C300 10 385 22 380 52C376 84 280 94 190 92C100 90 22 82 26 50C28 30 70 16 120 12';

  /* ---------- Überschriften in Wörter zerlegen (Maske + Auffahren) ---------- */
  function split(element) {
    const label = [...element.childNodes].map(node => node.nodeName === 'BR' ? ' ' : node.textContent).join('').replace(/\s+/g, ' ').trim();
    let index = 0;
    const wrap = node => {
      const outer = document.createElement('span'); outer.className = 'w';
      const inner = document.createElement('span'); inner.className = 'wi';
      inner.style.setProperty('--i', String(index++));
      inner.append(node); outer.append(inner);
      return outer;
    };
    const out = [];
    [...element.childNodes].forEach(node => {
      if (node.nodeType === Node.TEXT_NODE) {
        node.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) out.push(part.includes('\n') ? document.createElement('br') : document.createTextNode(' '));
          else out.push(wrap(document.createTextNode(part)));
        });
      } else if (node.nodeName === 'BR') {
        out.push(node);
      } else {
        // z. B. der rote Punkt: hängt am vorherigen Wort
        const last = out[out.length - 1];
        if (last && last.classList?.contains('w')) last.firstChild.append(node); else out.push(wrap(node));
      }
    });
    element.replaceChildren(...out);
    element.setAttribute('aria-label', label);
  }

  /* ---------- Inhalte aus inhalte.json ---------- */
  const content = fetch('inhalte.json').then(response => response.ok ? response.json() : {}).then(data => {
    document.querySelectorAll('[data-content]').forEach(element => {
      const value = data[element.dataset.content];
      if (typeof value !== 'string') return;
      const wasSplit = element.hasAttribute('aria-label');
      if (value === (wasSplit ? element.getAttribute('aria-label') : element.textContent)) return;
      element.textContent = value;
      if (wasSplit) split(element); // kam die Datei erst nach dem Zerlegen an, neu zerlegen
    });
    document.querySelectorAll('[data-image]').forEach(element => {
      const value = data[element.dataset.image];
      if (typeof value === 'string' && value.startsWith('/assets/') && !value.includes('..')) element.src = value.slice(1);
    });
  }).catch(() => {});

  /* ---------- Einmalige Eingänge ---------- */
  const riseObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    riseObserver.unobserve(entry.target);
  }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});

  /* ---------- Intro: alte Seite, Zähler, Wischer. Die Überschrift steht schon da, in Times, und wird vom Strich „saniert“. ---------- */
  function runIntro() {
    const intro = document.querySelector('.intro');
    const h1 = document.querySelector('.hero h1');
    const finish = () => {
      root.classList.add('intro-done', 'is-ready');
      h1?.classList.add('is-in');
      try { sessionStorage.setItem('ws-intro', '1'); } catch { /* ohne Speicher läuft das Intro einfach wieder */ }
    };
    if (!intro || plain || reduced.matches || root.classList.contains('seen') || getComputedStyle(intro).visibility === 'hidden') {
      root.classList.add('intro-done', 'is-ready');
      h1?.classList.add('is-in');
      return;
    }
    root.classList.add('intro-run');
    const counter = intro.querySelector('[data-intro-count]');
    const ghostBox = intro.querySelector('.intro-h1');
    const placeGhost = () => {
      if (!ghostBox || !h1) return false;
      ghostBox.replaceChildren();
      const top = h1.getBoundingClientRect().top;
      const oldBottom = intro.querySelector('.intro-old').getBoundingClientRect().bottom;
      if (scrollY > 4 || oldBottom > top - 12) return false;
      const size = parseFloat(getComputedStyle(h1).fontSize) * .9;
      h1.querySelectorAll('.wi').forEach(word => {
        const rect = word.getBoundingClientRect();
        const ghost = document.createElement('b');
        ghost.textContent = word.textContent;
        ghost.style.left = rect.left + 'px';
        ghost.style.top = rect.top + 'px';
        ghost.style.fontSize = size + 'px';
        ghostBox.append(ghost);
      });
      return true;
    };
    const fontsReady = document.fonts?.ready || Promise.resolve();
    Promise.race([fontsReady, new Promise(resolve => setTimeout(resolve, 350))]).then(() => {
      let ghost = placeGhost();
      if (ghost) { ghostBox.classList.add('is-set'); h1.classList.add('is-in'); }
      const onResize = () => { if (!root.classList.contains('intro-done')) ghost = placeGhost(); };
      addEventListener('resize', onResize);
      const start = performance.now(), countTime = 1000, wipeTime = 1400;
      let readyFired = false;
      const tick = now => {
        if (root.classList.contains('intro-done')) return;
        const t = now - start;
        if (counter) counter.textContent = String(Math.round(clamp01(t / countTime) * 100)).padStart(3, '0');
        if (t > countTime) {
          const w = ease(clamp01((t - countTime) / wipeTime));
          intro.style.setProperty('--iw', (w * 100).toFixed(2) + '%');
          intro.style.setProperty('--is', w > 0 && w < 1 ? '1' : '0');
          if (!readyFired && w > (ghost ? .6 : .35)) { readyFired = true; root.classList.add('is-ready'); h1?.classList.add('is-in'); }
        }
        if (t < countTime + wipeTime) requestAnimationFrame(tick);
        else { removeEventListener('resize', onResize); finish(); }
      };
      requestAnimationFrame(tick);
      // Lädt der Tab im Hintergrund, werden keine Bilder gezeichnet: nicht hängen bleiben.
      setTimeout(() => { if (!root.classList.contains('intro-done')) { removeEventListener('resize', onResize); finish(); } }, 4500);
    });
  }

  // Die Darstellung wartet höchstens 1,2 s auf inhalte.json; kommt die Datei später, wird nur der Text getauscht.
  Promise.race([content, new Promise(resolve => setTimeout(resolve, 1200))]).finally(() => {
    document.querySelectorAll('[data-split]').forEach(element => { if (!element.hasAttribute('aria-label')) split(element); });
    document.querySelectorAll('[data-rise], [data-split], .index-list li, .crew').forEach(element => {
      if (!element.matches('.hero h1')) riseObserver.observe(element);
    });
    runIntro();
  });

  /* ---------- Film ---------- */
  const hero = document.querySelector('.hero');
  const film = hero?.querySelector('video');
  const poster = hero?.querySelector('.hero-media img');
  let filmVisible = true, filmReady = false, filmLoading = false;
  const syncFilm = () => {
    if (!filmReady) return;
    if (reduced.matches || document.hidden || !filmVisible) {
      film.pause();
      if (reduced.matches) hero.classList.remove('has-video');
      return;
    }
    film.play().catch(() => {});
  };
  async function loadFilm() {
    if (!film || filmLoading || filmReady || reduced.matches || navigator.connection?.saveData) return;
    filmLoading = true;
    try {
      const response = await fetch('assets/video/hero.json');
      if (!response.ok) return;
      const manifest = await response.json();
      const local = /^\/assets\/video\/[a-z0-9._-]+\.(mp4|webm)$/i;
      const mobile = matchMedia('(max-width: 650px)').matches && local.test(manifest.mobileSrc || '');
      const source = mobile ? manifest.mobileSrc : manifest.src;
      if (!local.test(source || '') || source.includes('..')) return;
      const still = mobile ? manifest.mobilePoster || manifest.poster : manifest.poster;
      if (typeof still === 'string' && /^\/assets\/[a-z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(still)) {
        if (poster) poster.src = still.slice(1);
        film.poster = still.slice(1);
      }
      film.muted = true; film.defaultMuted = true; film.loop = true; film.playsInline = true;
      film.src = source.slice(1);
      filmReady = true;
      film.load();
      syncFilm();
    } catch { /* Ohne Film bleibt das Standbild. */ }
    finally { filmLoading = false; }
  }
  if (film) {
    film.addEventListener('playing', () => hero.classList.add('has-video'));
    film.addEventListener('error', () => { filmReady = false; hero.classList.remove('has-video'); });
    document.addEventListener('visibilitychange', syncFilm);
    onChange(reduced, () => { if (!filmReady) loadFilm(); syncFilm(); });
    loadFilm();
  }

  /* ---------- Weiches Scrollen (nur Maus/Trackpad, nicht bei reduzierter Bewegung) ---------- */
  let smooth = fine.matches && !reduced.matches && !plain;
  let targetY = scrollY, currentY = scrollY, gliding = false, lastSet = scrollY, glideTime = 0;
  const maxY = () => root.scrollHeight - innerHeight;
  const introOpen = () => root.classList.contains('intro-run') && !root.classList.contains('intro-done');
  const stopGlide = () => { gliding = false; glideTime = 0; currentY = targetY = scrollY; };
  function glide(now) {
    if (!gliding) return;
    // Hat etwas anderes gescrollt (Tastatur, Scrollbalken, Fokus), gilt dessen Position.
    if (Math.abs(scrollY - lastSet) > 2) { stopGlide(); return; }
    const dt = glideTime ? Math.min(50, now - glideTime) : 16.67;
    glideTime = now;
    currentY += (targetY - currentY) * (1 - Math.pow(.87, dt / 16.67));
    if (Math.abs(targetY - currentY) < .4) { currentY = targetY; gliding = false; glideTime = 0; }
    scrollTo(0, currentY);
    lastSet = scrollY;
    if (gliding) requestAnimationFrame(glide);
  }
  const startGlide = () => {
    if (gliding) return;
    gliding = true; glideTime = 0; currentY = scrollY; lastSet = scrollY;
    requestAnimationFrame(glide);
  };
  function scrollToY(y) {
    y = clamp(y, 0, maxY());
    if (!smooth) { scrollTo({top: y, behavior: reduced.matches ? 'auto' : 'smooth'}); return; }
    startGlide();
    targetY = y;
  }
  addEventListener('wheel', event => {
    if (introOpen()) { event.preventDefault(); return; }
    if (!smooth || event.ctrlKey || event.defaultPrevented) return;
    if (event.target.closest?.('textarea, dialog, [data-native-scroll]')) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const delta = event.deltaMode === 1 ? event.deltaY * 34 : event.deltaMode === 2 ? event.deltaY * innerHeight : event.deltaY;
    if (!gliding) targetY = scrollY;
    startGlide();
    targetY = clamp(targetY + delta, 0, maxY());
  }, {passive: false});
  addEventListener('keydown', event => {
    if (gliding && /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End| |Tab)$/.test(event.key)) stopGlide();
  });
  addEventListener('pointerdown', () => { if (gliding) stopGlide(); });
  const syncSmooth = () => { smooth = fine.matches && !reduced.matches && !plain; if (!smooth) stopGlide(); };
  onChange(fine, syncSmooth);
  onChange(reduced, syncSmooth);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    const target = href.length > 1 ? document.querySelector(href) : null;
    if (!target) return;
    event.preventDefault();
    // #start ist der klebende Film: sein Maß stimmt nicht, also gezielt ganz nach oben.
    scrollToY(href === '#start' ? 0 : target.getBoundingClientRect().top + scrollY - (innerWidth < 720 ? 16 : 80));
    try { history.replaceState(null, '', href); } catch { /* in der Vorschau nicht nötig */ }
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({preventScroll: true});
  });

  /* ---------- Sofortcheck ---------- */
  const form = document.querySelector('#quick-check');
  const result = document.querySelector('#check-result');
  if (form && result) {
    const status = result.querySelector('#check-status');
    const findings = result.querySelector('#check-findings');
    const next = result.querySelector('#check-next');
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
      scrollToY(result.getBoundingClientRect().top + scrollY - 20);
      findings.replaceChildren(); next.hidden = true;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 22000);
      try {
        throw new Error('In dieser Vorschau ist der Sofortcheck abgeschaltet. Auf websanierer.de läuft er.');
        const response = await fetch('', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({url}), signal: controller.signal
        });
        let data;
        try { data = await response.json(); } catch { throw new Error('Der Sofortcheck ist gerade nicht erreichbar. Bitte versuchen Sie es später oder fragen Sie uns persönlich.'); }
        if (!response.ok) throw new Error(data.error || 'Diese Website konnte nicht geprüft werden.');
        const open = data.checks.filter(check => !check.ok).length, total = data.checks.length;
        const host = document.createElement('span'); host.className = 'host'; host.textContent = data.host;
        status.replaceChildren(host, document.createTextNode(' ' + (
          open === 0 ? 'Diese ' + total + ' Punkte sind in Ordnung. Gestaltung und Bedienung sehen wir uns gern persönlich an.'
            : open === 1 ? 'Einen von ' + total + ' Punkten sollten wir uns gemeinsam ansehen.'
              : open + ' von ' + total + ' Punkten sollten wir uns gemeinsam ansehen.')));
        data.checks.forEach((check, index) => {
          const article = document.createElement('article'); article.className = 'finding';
          article.style.setProperty('--i', String(index));
          const title = document.createElement('strong'); title.textContent = check.label;
          const detail = document.createElement('p'); detail.textContent = check.detail;
          const outcome = document.createElement('span'); outcome.className = check.ok ? 'pass' : 'notice';
          outcome.textContent = check.ok ? 'In Ordnung' : 'Gemeinsam ansehen';
          article.append(title, detail, outcome); findings.append(article);
        });
        const website = document.querySelector('#f-website');
        if (website) website.value = data.url;
        next.hidden = false;
      } catch (error) {
        status.textContent = error.name === 'AbortError' ? 'Die Website antwortet zu langsam. Bitte versuchen Sie es erneut oder fragen Sie uns persönlich.' : error.message;
        const link = document.createElement('a'); link.href = '#kontakt'; link.className = 'btn btn-ink'; link.textContent = 'Persönlich anfragen'; findings.append(link);
      } finally {
        clearTimeout(timer); button.disabled = false; result.classList.remove('is-loading'); result.removeAttribute('aria-busy');
      }
    });
  }

  /* ---------- Aussage: Wörter leuchten nacheinander auf, zum Schluss kringelt der Rotstift „von gestern“ ein ---------- */
  const claim = document.querySelector('[data-claim] p');
  let words = [], litCount = -1;
  if (claim) {
    const parts = claim.textContent.trim().split(/(\s+)/);
    claim.replaceChildren();
    parts.forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { claim.append(' '); return; }
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = part;
      claim.append(word);
    });
    words = [...claim.querySelectorAll('.word')];
    if (words.length > 2) {
      const circle = document.createElement('span'); circle.className = 'pen-circle';
      const first = words[words.length - 2], last = words[words.length - 1];
      first.before(circle);
      circle.append(first, ' ', last);
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 400 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(SVG, 'path'); path.setAttribute('d', LOOP);
      svg.append(path); circle.append(svg);
    }
  }
  function updateClaim() {
    if (!claim) return;
    const bounds = claim.getBoundingClientRect();
    const progress = reduced.matches ? 1 : clamp01((innerHeight * .9 - bounds.top) / (innerHeight * .55));
    const lit = Math.round(progress * words.length);
    if (lit === litCount) return;
    litCount = lit;
    words.forEach((word, index) => word.classList.toggle('is-lit', index < lit));
    claim.classList.toggle('is-marked', lit === words.length);
  }

  /* ---------- Sanierung ---------- */
  const scene = document.querySelector('[data-scene]');
  const sceneTrack = scene?.querySelector('.scene-track');
  const sceneState = scene?.querySelector('[data-scene-state]');
  const device = scene?.querySelector('.device');
  const SCENE_PROPS = ['--sa', '--sg', '--sw', '--sm', '--sc', '--sp', '--ss'];
  let sceneKey = '';
  function measureCarry() {
    // Wo das kleine Foto in der alten Seite sitzt: von dort wächst es zum großen Bild.
    const thumb = scene?.querySelector('.old-row img'), screen = scene?.querySelector('.screen');
    if (!thumb || !screen || !screen.clientWidth || !thumb.offsetWidth) return;
    const unit = value => (value / screen.clientWidth * 100).toFixed(3) + 'cqw';
    scene.style.setProperty('--cl', unit(thumb.offsetLeft));
    scene.style.setProperty('--ct', unit(thumb.offsetTop));
    scene.style.setProperty('--cw', unit(thumb.offsetWidth));
    scene.style.setProperty('--ch', unit(thumb.offsetHeight));
  }
  function setSceneMode() {
    if (!scene) return;
    const live = !reduced.matches;
    scene.classList.toggle('is-live', live);
    sceneKey = '';
    if (!live) {
      SCENE_PROPS.forEach(name => scene.style.removeProperty(name));
      delete scene.dataset.stage;
      if (sceneState) sceneState.textContent = 'Nachher';
    }
  }
  function updateScene() {
    if (!scene || !scene.classList.contains('is-live')) return;
    const bounds = sceneTrack.getBoundingClientRect();
    const p = clamp01(-bounds.top / Math.max(1, bounds.height - innerHeight));
    const notes = span(p, .02, .22), grow = ease(span(p, .25, .38)), wipe = span(p, .36, .54), morph = ease(span(p, .60, .78)), care = span(p, .85, .95);
    const stage = p < .27 ? 0 : p < .57 ? 1 : p < .815 ? 2 : 3;
    const key = [notes.toFixed(3), grow.toFixed(4), wipe.toFixed(4), morph.toFixed(4), care.toFixed(3), p.toFixed(3)].join();
    if (key === sceneKey) return;
    sceneKey = key;
    scene.style.setProperty('--sa', notes.toFixed(3));
    scene.style.setProperty('--sg', grow.toFixed(4));
    scene.style.setProperty('--sw', wipe.toFixed(4));
    scene.style.setProperty('--sm', morph.toFixed(4));
    scene.style.setProperty('--sc', care.toFixed(3));
    scene.style.setProperty('--sp', p.toFixed(3));
    scene.style.setProperty('--ss', wipe > .002 && wipe < .998 ? '1' : '0');
    scene.dataset.stage = String(stage);
    if (sceneState) sceneState.textContent = wipe > .5 ? 'Nachher' : 'Vorher';
  }
  setSceneMode();
  measureCarry();

  /* ---------- Ablauf: waagerechte Strecke, die Karte in der Mitte tritt hervor ---------- */
  const flow = document.querySelector('[data-flow]');
  const flowTrack = flow?.querySelector('.flow-track');
  const flowRail = flow?.querySelector('.flow-rail');
  let flowDist = 0, flowSteps = [];
  function setFlowMode() {
    if (!flow) return;
    const live = !reduced.matches && innerWidth >= 900;
    flow.classList.toggle('is-live', live);
    if (!live) {
      flow.style.removeProperty('--fd'); flow.style.removeProperty('--fx'); flowDist = 0;
      flowSteps.forEach(step => { step.el.style.removeProperty('--t'); step.el.style.removeProperty('--a'); });
      flowSteps = [];
      return;
    }
    flowDist = Math.max(0, flowRail.scrollWidth - innerWidth);
    flow.style.setProperty('--fd', flowDist + 'px');
    flowSteps = [...flow.querySelectorAll('.flow-step')].map(el => {
      const box = el.getBoundingClientRect(), rail = flowRail.getBoundingClientRect();
      return {el, x: box.left - rail.left + box.width / 2, key: ''};
    });
  }
  function updateFlow() {
    if (!flowDist) return;
    const bounds = flowTrack.getBoundingClientRect();
    const p = clamp01(-bounds.top / Math.max(1, bounds.height - innerHeight));
    const fx = p * flowDist;
    flow.style.setProperty('--fx', fx.toFixed(1));
    flowSteps.forEach(step => {
      const d = clamp((step.x - fx - innerWidth / 2) / innerWidth, -.7, .7);
      const key = d.toFixed(3);
      if (key === step.key) return;
      step.key = key;
      step.el.style.setProperty('--t', d <= 0 ? '1' : clamp01(1 - d * 2.2).toFixed(3)); // einmal passiert, bleibt der Haken stehen
      step.el.style.setProperty('--a', clamp01(1 - Math.abs(d) * 2.2).toFixed(3));
    });
  }
  setFlowMode();

  /* ---------- Laufband: die letzte Laufschrift. Was durchläuft, wird gestrichen. ---------- */
  const band = document.querySelector('[data-band]');
  let bandX = 0, bandHalf = 0, bandDir = -1, bandVisible = false, bandItems = [];
  if (band) {
    const measure = () => {
      bandHalf = band.scrollWidth / 2;
      bandItems = [...band.children].map(el => ({el, x: el.offsetLeft, w: el.offsetWidth, k: -1}));
    };
    measure();
    addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    new IntersectionObserver(([entry]) => { bandVisible = entry.isIntersecting; }, {rootMargin: '20% 0px'}).observe(band);
  }

  /* ---------- Zeiger-Begleiter und Geräteneigung ---------- */
  const cursor = document.querySelector('.cursor');
  let pointerX = -200, pointerY = -200, cursorX = -200, cursorY = -200, tiltX = 0, tiltY = 0, tiltTX = 0, tiltTY = 0, tiltKey = '', cursorKey = '', pointerIn = false;
  const setZone = element => {
    const zone = element?.closest?.('[data-cursor]');
    if (zone) cursor.textContent = zone.dataset.cursor;
    cursor.style.setProperty('--cs', zone ? '1' : '0');
  };
  if (cursor) {
    addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      pointerX = event.clientX; pointerY = event.clientY; pointerIn = true;
      setZone(event.target);
      tiltTX = pointerX / innerWidth - .5; tiltTY = pointerY / innerHeight - .5;
    }, {passive: true});
    document.addEventListener('pointerleave', () => { pointerIn = false; cursor.style.setProperty('--cs', '0'); });
  }

  /* ---------- Glut-Shader hinter dem Kontakt ---------- */
  const ember = document.querySelector('.ember');
  let gl = null, emberVisible = false, uTime = null, uRes = null;
  function initEmber() {
    if (!ember || reduced.matches) return;
    try {
      gl = ember.getContext('webgl', {antialias: false, alpha: false, powerPreference: 'low-power'});
      if (!gl) return;
      const compile = (type, source) => { const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); return shader; };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.+vec2(3.1,1.7);a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*vec2(r.x/r.y,1.)*1.5;
vec2 q=vec2(fbm(p+t*.05),fbm(p+vec2(5.2,1.3)-t*.04));
float f=fbm(p+2.4*q+t*.03);
vec3 base=vec3(.043,.051,.055);
float glow=smoothstep(.42,.95,f)*smoothstep(1.25,.05,distance(uv,vec2(.9,.95)));
vec3 c=base+vec3(1.,.29,.12)*glow*.85+vec3(.05,.06,.065)*f;
gl_FragColor=vec4(c,1.);}`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return; }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const location = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
      uTime = gl.getUniformLocation(program, 't'); uRes = gl.getUniformLocation(program, 'r');
      const size = () => {
        const scale = .5; // halbe Auflösung reicht für weiche Flächen und schont den Akku
        ember.width = Math.max(2, Math.round(ember.clientWidth * scale));
        ember.height = Math.max(2, Math.round(ember.clientHeight * scale));
        gl.viewport(0, 0, ember.width, ember.height);
        gl.uniform2f(uRes, ember.width, ember.height);
      };
      size();
      addEventListener('resize', size);
      new IntersectionObserver(([entry]) => { emberVisible = entry.isIntersecting; }, {rootMargin: '10% 0px'}).observe(ember);
      ember.classList.add('is-on');
    } catch { gl = null; }
  }
  initEmber();

  /* ---------- Schwebende Leiste ---------- */
  const dock = document.querySelector('[data-dock]');
  const contact = document.querySelector('#kontakt');
  let atContact = false;
  if (dock) {
    if (contact) new IntersectionObserver(([entry]) => { atContact = entry.isIntersecting; }, {threshold: .15}).observe(contact);
    const links = [...dock.querySelectorAll('a[href^="#"]:not(.dock-mark):not(.dock-cta)')];
    const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.classList.toggle('is-current', link.getAttribute('href') === '#' + entry.target.id));
    }), {rootMargin: '-45% 0px -50% 0px'});
    links.forEach(link => { const target = document.querySelector(link.getAttribute('href')); if (target) sectionObserver.observe(target); });
  }

  /* ---------- Entwürfe ---------- */
  const pick = document.querySelector('[data-pick]');
  if (pick) {
    const group = pick.querySelector('.drafts');
    const drafts = [...group.querySelectorAll('.draft')];
    const approve = pick.querySelector('.approve');
    const status = pick.querySelector('.pick-status');
    let chosen = null, done = false;
    const render = () => {
      drafts.forEach((draft, index) => {
        const on = draft === chosen;
        draft.setAttribute('aria-checked', String(on));
        draft.tabIndex = on || (!chosen && index === 0) ? 0 : -1;
      });
      group.classList.toggle('has-pick', Boolean(chosen));
      pick.classList.toggle('is-done', done);
      approve.disabled = !chosen;
      approve.setAttribute('aria-disabled', String(done));
      approve.textContent = done ? 'Freigegeben' : chosen ? 'Entwurf ' + chosen.dataset.draft + ' freigeben' : 'Erst Favorit wählen';
      status.textContent = done ? 'Ab hier übernehmen wir.' : '';
    };
    const choose = draft => { chosen = draft; done = false; render(); };
    drafts.forEach((draft, index) => {
      draft.addEventListener('click', () => choose(draft));
      draft.addEventListener('keydown', event => {
        const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
        if (!step) return;
        event.preventDefault();
        const next = drafts[(index + step + drafts.length) % drafts.length];
        choose(next);
        next.focus();
      });
    });
    approve.addEventListener('click', () => { if (chosen && !done) { done = true; render(); } });
    render();
  }

  /* ---------- Ein Takt für alles ---------- */
  let heroP = -1, lastY = scrollY, velocity = 0, lastTime = performance.now(), dockOn = null;
  function onScrollFrame() {
    const y = scrollY;
    if (hero) {
      const p = reduced.matches ? 0 : clamp01(y / innerHeight);
      if (Math.abs(p - heroP) > .002) { heroP = p; hero.style.setProperty('--hp', p.toFixed(3)); }
      const visible = y < innerHeight * 1.1;
      if (visible !== filmVisible) { filmVisible = visible; syncFilm(); }
    }
    if (dock) {
      const on = y > innerHeight * .85 && !atContact;
      if (on !== dockOn) { dockOn = on; dock.classList.toggle('is-on', on); }
    }
    updateClaim(); updateScene(); updateFlow();
  }
  function frame(now) {
    const dt = Math.min(50, now - lastTime); lastTime = now;
    const k = factor => 1 - Math.pow(1 - factor, dt / 16.67); // gleiche Trägheit bei 60 und 120 Hz
    const y = scrollY;
    const moved = y !== lastY;
    const v = (y - lastY) / Math.max(1, dt); lastY = y;
    velocity += (v - velocity) * k(.12);
    onScrollFrame();
    if (band && bandVisible && !reduced.matches && bandHalf) {
      if (Math.abs(velocity) > .02) bandDir = velocity > 0 ? -1 : 1;
      bandX += bandDir * (.06 + Math.min(2.4, Math.abs(velocity) * 1.6)) * dt;
      if (bandX <= -bandHalf) bandX += bandHalf;
      if (bandX > 0) bandX -= bandHalf;
      band.style.setProperty('--bx', bandX.toFixed(1) + 'px');
      bandItems.forEach(item => {
        const center = item.x + bandX + item.w / 2;
        if (center < -item.w || center > innerWidth + item.w) return;
        const struck = Math.round(clamp01((innerWidth * .62 - center) / (innerWidth * .24)) * 25) / 25;
        if (struck !== item.k) { item.k = struck; item.el.style.setProperty('--x', String(struck)); }
      });
    }
    if (cursor && fine.matches && !reduced.matches) {
      if (moved && pointerIn) setZone(document.elementFromPoint(pointerX, pointerY));
      cursorX += (pointerX - cursorX) * k(.2); cursorY += (pointerY - cursorY) * k(.2);
      const position = cursorX.toFixed(1) + 'px ' + cursorY.toFixed(1) + 'px';
      if (position !== cursorKey) { cursorKey = position; cursor.style.setProperty('--cx', cursorX.toFixed(1) + 'px'); cursor.style.setProperty('--cy', cursorY.toFixed(1) + 'px'); }
      tiltX += (tiltTX - tiltX) * k(.06); tiltY += (tiltTY - tiltY) * k(.06);
      const tilt = tiltX.toFixed(3) + ',' + tiltY.toFixed(3);
      if (device && tilt !== tiltKey) { tiltKey = tilt; device.style.setProperty('--tx', tiltX.toFixed(3)); device.style.setProperty('--ty', tiltY.toFixed(3)); }
    }
    if (gl && emberVisible && !reduced.matches) { gl.uniform1f(uTime, now / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const relayout = () => { setFlowMode(); measureCarry(); onScrollFrame(); };
  addEventListener('scroll', () => { if (!gliding) currentY = targetY = scrollY; }, {passive: true});
  addEventListener('resize', relayout);
  addEventListener('load', relayout);
  document.fonts?.ready.then(relayout);
  onChange(reduced, () => { setSceneMode(); relayout(); });
  onScrollFrame();
})();
