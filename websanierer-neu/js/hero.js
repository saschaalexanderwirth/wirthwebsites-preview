/** Einstieg: Ablauf-Animation im Handy, derselbe Ablauf wie auf der Entwurfsseite (alte Website -> Entwurf ->
 *  „Weiter zu WhatsApp“ -> Chat -> Foto-Wunsch -> Vorschau -> JA). Läuft nur im sichtbaren Bereich und wiederholt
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
    szene('web'); buehne.dataset.wisch = 'vor';
    log.querySelectorAll('.m').forEach(m => m.classList.remove('da'));
    tippt.classList.remove('da'); eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll');
    ring.classList.remove('an'); hinweis();
    void buehne.offsetWidth; buehne.classList.remove('sofort');
  }
  async function abspielen() {
    const id = ++lauf, weiter = () => id === lauf;
    laeuft = true; knopf.hidden = true;
    zuruecksetzen(); buehne.classList.remove('blende');
    hinweis('', 'Vorher: eine typische alte Website', 'unten');
    await warte(2000); if (!weiter()) return;
    hinweis(); buehne.dataset.wisch = 'ja';
    await warte(1700); if (!weiter()) return;
    buehne.dataset.wisch = 'fertig'; buehne.classList.add('kopf-farbig');
    hinweis('', 'Neu: Ihr Entwurf, schon fertig', 'unten');
    await warte(1300); if (!weiter()) return;
    buehne.classList.add('gerollt');
    await warte(1700); if (!weiter()) return;
    buehne.classList.remove('gerollt');
    await warte(1300); if (!weiter()) return;
    const dock = $('.film-wa');
    szene('dock'); hinweis('1', '„Weiter zu WhatsApp“ antippen', 'oben');
    await warte(1300); if (!weiter()) return;
    tippen(dock);
    await warte(650); if (!weiter()) return;
    const vorlage = M.start.cloneNode(true); vorlage.querySelector('small').remove();
    eingabe.textContent = vorlage.textContent.trim(); eingabe.classList.add('voll');
    szene('chat'); hinweis('2', 'Nachricht ist fertig – nur senden');
    await warte(1800); if (!weiter()) return;
    tippen($('#film-senden'));
    await warte(300); if (!weiter()) return;
    eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll'); zeige(M.start);
    await warte(600); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1100); if (!weiter()) return;
    zeige(M.live); hinweis('3', 'WebSanierer schickt Ihre Website');
    await warte(3400); if (!weiter()) return;
    hinweis('4', 'Wunsch schicken – hier ein Foto');
    await warte(700); if (!weiter()) return;
    zeige(M.foto);
    await warte(1500); if (!weiter()) return;
    tippt.classList.add('da');
    await warte(1300); if (!weiter()) return;
    zeige(M.vorschau); hinweis('5', 'Vorschau ansehen');
    await warte(1500); if (!weiter()) return;
    tippen(M.vorschau.querySelector('.link'));
    await warte(500); if (!weiter()) return;
    buehne.classList.add('sofort', 'getauscht', 'gerollt'); void buehne.offsetWidth; buehne.classList.remove('sofort');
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
    await warte(2000); if (!weiter()) return;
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
