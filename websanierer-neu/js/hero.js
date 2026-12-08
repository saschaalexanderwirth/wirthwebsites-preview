/** Einstieg: Ablauf-Animation im Handy, so wie ihn ein Besucher der Startseite erlebt (WhatsApp-Nachricht ->
 *  Link zur alten Website -> drei Entwürfe -> alte Website wird zum Entwurf -> „Weiter zu WhatsApp“ -> Foto-Wunsch ->
 *  Vorschau -> JA). Läuft nur im sichtbaren Bereich und wiederholt
 *  sich; bei reduzierter Bewegung nur auf Knopfdruck. Styles über CSSOM, daher CSP-tauglich (style-src 'self'). */
export function mountHero(film = document.getElementById('film')) {
  if (!film) return;
  const $ = (sel, root = film) => root.querySelector(sel);
  const buehne = $('#film-buehne'), schirm = $('.film-schirm'), cap = $('#film-cap'), tipp = $('#film-tipp'),
    ring = $('#film-ring'), eingabe = $('#film-eingabe'), log = $('#wa-log'), knopf = $('#film-nochmal'),
    tippt = $('.tippt', log), M = {};
  log.querySelectorAll('.m').forEach(m => { M[m.dataset.m] = m; });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lauf = 0, sichtbar = false, laeuft = false;
  const skalieren = () => buehne.style.setProperty('--film-scale', String(schirm.clientWidth / 390));
  if (window.ResizeObserver) new ResizeObserver(skalieren).observe(schirm);
  skalieren();
  const TEMPO = 0.72;
  const warte = ms => new Promise(r => setTimeout(r, ms * TEMPO));
  const szene = n => { buehne.dataset.szene = n; };
  function okHaken() {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), pfad = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('width', '14'); svg.setAttribute('height', '14');
    pfad.setAttribute('d', 'M4.5 10.5l3.5 3.5 7.5-8'); pfad.setAttribute('fill', 'none'); pfad.setAttribute('stroke', 'currentColor');
    pfad.setAttribute('stroke-width', '2.2'); pfad.setAttribute('stroke-linecap', 'round'); pfad.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(pfad);
    return svg;
  }
  function hinweis(nr, text, lage) {
    cap.className = 'film-cap' + (lage ? ' ' + lage : '');
    cap.replaceChildren();
    if (!text) return;
    if (nr) { const s = document.createElement('span'); if (nr === 'ok') s.appendChild(okHaken()); else s.textContent = nr; cap.appendChild(s); }
    cap.appendChild(document.createTextNode(text));
    void cap.offsetWidth; cap.classList.add('an');
  }
  function punkt(el) {
    const b = buehne.getBoundingClientRect(), r = el.getBoundingClientRect(), s = b.width / 390;
    return [(r.left + r.width / 2 - b.left) / s, (r.top + r.height / 2 - b.top) / s];
  }
  function tippen(el) {
    const p = punkt(el);
    tipp.style.left = p[0] + 'px'; tipp.style.top = p[1] + 'px';
    tipp.classList.remove('an'); void tipp.offsetWidth; tipp.classList.add('an');
    setTimeout(() => tipp.classList.remove('an'), 750);
  }
  const zeige = m => { tippt.classList.remove('da'); m.classList.add('da'); };
  function zuruecksetzen() {
    buehne.classList.add('sofort', 'laeuft'); buehne.classList.remove('kopf-farbig', 'getauscht', 'gerollt');
    szene('chat'); buehne.dataset.wisch = 'vor';
    log.querySelectorAll('.m, .film-spaeter').forEach(m => m.classList.remove('da'));
    tippt.classList.remove('da'); eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll');
    ring.classList.remove('an'); hinweis();
    void buehne.offsetWidth; buehne.classList.remove('sofort');
  }
  async function abspielen() {
    const id = ++lauf, weiter = () => id === lauf;
    laeuft = true; knopf.hidden = true;
    zuruecksetzen(); buehne.classList.remove('blende');
    const ab = m => { const k = m.cloneNode(true); k.querySelector('small').remove(); return k.textContent.trim(); };
    // 1. Auf der Startseite einen Knopf antippen: WhatsApp öffnet sich mit fertiger Nachricht
    szene('chat'); eingabe.textContent = ab(M.start); eingabe.classList.add('voll');
    hinweis('1', 'Nachricht ist fertig – nur senden');
    await warte(1900); if (!weiter()) return;
    tippen($('#film-senden'));
    await warte(300); if (!weiter()) return;
    eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll'); zeige(M.start);
    await warte(500); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1100); if (!weiter()) return;
    zeige(M.frage); hinweis('2', 'Link zur alten Website schicken');
    await warte(1700); if (!weiter()) return;
    // Link eintippen
    const url = ab(M.link); eingabe.classList.add('voll');
    for (let i = 4; i <= url.length; i += 3) { eingabe.textContent = url.slice(0, i); await warte(70); if (!weiter()) return; }
    eingabe.textContent = url;
    await warte(400); if (!weiter()) return;
    tippen($('#film-senden'));
    await warte(300); if (!weiter()) return;
    eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll'); zeige(M.link);
    await warte(500); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1000); if (!weiter()) return;
    zeige(M.danke); hinweis('3', 'Drei kostenlose Entwürfe kommen');
    await warte(2400); if (!weiter()) return;
    $('.film-spaeter', log).classList.add('da');
    await warte(500); if (!weiter()) return;
    zeige(M.live);
    await warte(2200); if (!weiter()) return;
    tippen(M.live.querySelector('.link'));
    await warte(450); if (!weiter()) return;
    // 2. Die alte Website wird zum neuen Entwurf
    hinweis(); szene('web');
    await warte(500); if (!weiter()) return;
    hinweis('', 'Vorher: Ihre alte Website', 'unten');
    await warte(1700); if (!weiter()) return;
    hinweis(); buehne.dataset.wisch = 'ja';
    await warte(1600); if (!weiter()) return;
    buehne.dataset.wisch = 'fertig'; buehne.classList.add('kopf-farbig');
    hinweis('', 'Neu: Ihr Entwurf, schon fertig', 'unten');
    await warte(2600); if (!weiter()) return;
    // 3. Entwurf wählen und Wunsch schicken
    const dock = $('.film-wa');
    szene('dock'); hinweis('4', 'Entwurf wählen: „Weiter zu WhatsApp“', 'oben');
    await warte(1300); if (!weiter()) return;
    tippen(dock);
    await warte(600); if (!weiter()) return;
    szene('chat'); hinweis();
    await warte(400); if (!weiter()) return;
    zeige(M.wahl);
    await warte(900); if (!weiter()) return;
    hinweis('5', 'Wunsch schicken – hier ein Foto');
    await warte(600); if (!weiter()) return;
    zeige(M.foto);
    await warte(1400); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1200); if (!weiter()) return;
    zeige(M.vorschau);
    await warte(1400); if (!weiter()) return;
    tippen(M.vorschau.querySelector('.link'));
    await warte(500); if (!weiter()) return;
    buehne.classList.add('sofort', 'getauscht'); void buehne.offsetWidth; buehne.classList.remove('sofort');
    szene('vorschau'); hinweis('', 'Vorschau – noch nicht online', 'unten');
    await warte(600); if (!weiter()) return;
    ring.classList.add('an');
    await warte(2600); if (!weiter()) return;
    ring.classList.remove('an');
    szene('chat'); hinweis('6', 'Mit JA veröffentlichen');
    await warte(800); if (!weiter()) return;
    zeige(M.ja);
    await warte(700); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1000); if (!weiter()) return;
    zeige(M.live2);
    await warte(1800); if (!weiter()) return;
    szene('online'); hinweis('ok', 'Fertig – das Foto ist online', 'unten');
    await warte(3200); if (!weiter()) return;
    laeuft = false;
    if (!still && sichtbar && !document.hidden) { buehne.classList.add('blende'); await warte(500); if (weiter()) abspielen(); }
    else { knopf.textContent = 'Noch einmal ansehen'; knopf.hidden = false; }
  }
  knopf.addEventListener('click', abspielen);
  if (still || !('IntersectionObserver' in window)) { knopf.hidden = false; return; }
  new IntersectionObserver(e => {
    sichtbar = e[0].isIntersecting;
    if (sichtbar && !laeuft && !document.hidden) abspielen();
  }, { threshold: 0.4 }).observe(schirm);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && sichtbar && !laeuft) abspielen(); });
  zuruecksetzen();
}
