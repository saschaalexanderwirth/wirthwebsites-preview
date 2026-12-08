/** Einstieg: Ablauf-Animation im Handy, so wie ihn ein Besucher der Startseite erlebt, mit den echten Bot-Texten:
 *  WhatsApp-Nachricht -> Link zur alten Website -> Link zu drei Entwürfen -> Auswahlseite (Aufnahme der echten Seite)
 *  -> „Weiter zu WhatsApp“ -> Entwurf + Preis -> Foto-Wunsch -> Vorschau -> JA. Läuft nur im sichtbaren Bereich und wiederholt
 *  sich; bei reduzierter Bewegung nur auf Knopfdruck. Styles über CSSOM, daher CSP-tauglich (style-src 'self'). */
export function mountHero(film = document.getElementById('film')) {
  if (!film) return;
  const $ = (sel, root = film) => root.querySelector(sel);
  const buehne = $('#film-buehne'), schirm = $('.film-schirm'), cap = $('#film-cap'), tipp = $('#film-tipp'),
    ring = $('#film-ring'), eingabe = $('#film-eingabe'), log = $('#wa-log'), knopf = $('#film-nochmal'),
    tippt = $('.tippt', log), video = $('#film-video'), M = {};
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
    szene('chat'); video.pause(); if (video.readyState) video.currentTime = 0;
    log.querySelectorAll('.m, .film-spaeter').forEach(m => m.classList.remove('da'));
    tippt.classList.remove('da'); eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll');
    ring.classList.remove('an'); hinweis();
    void buehne.offsetWidth; buehne.classList.remove('sofort');
  }
  async function senden(m, nr, text) {
    eingabe.textContent = ab(m); eingabe.classList.add('voll'); hinweis(nr, text);
    await warte(1900); if (!lauft()) return false;
    tippen($('#film-senden'));
    await warte(300); if (!lauft()) return false;
    eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll'); zeige(m);
    return true;
  }
  async function antwort(m, ms = 1100) {
    await warte(500); if (!lauft()) return false;
    tippt.classList.add('da');
    await warte(ms); if (!lauft()) return false;
    zeige(m); return true;
  }
  const ab = m => { const k = m.cloneNode(true); k.querySelector('small').remove(); return k.textContent.trim(); };
  let lauft = () => false;
  async function abspielen() {
    const id = ++lauf, weiter = () => id === lauf;
    lauft = weiter; laeuft = true; knopf.hidden = true;
    zuruecksetzen(); buehne.classList.remove('blende');
    if (video.preload !== 'auto') { video.preload = 'auto'; video.load(); }
    // 1. Knopf auf der Startseite: WhatsApp öffnet sich mit fertiger Nachricht
    if (!await senden(M.start, '1', 'Nachricht ist fertig – nur senden')) return;
    if (!await antwort(M.frage)) return;
    hinweis('2', 'Link zur alten Website schicken');
    await warte(2200); if (!weiter()) return;
    const url = ab(M.link); eingabe.classList.add('voll');
    for (let i = 4; i <= url.length; i += 3) { eingabe.textContent = url.slice(0, i); await warte(70); if (!weiter()) return; }
    eingabe.textContent = url;
    await warte(400); if (!weiter()) return;
    tippen($('#film-senden'));
    await warte(300); if (!weiter()) return;
    eingabe.textContent = 'Nachricht'; eingabe.classList.remove('voll'); zeige(M.link);
    if (!await antwort(M.danke)) return;
    await warte(2600); if (!weiter()) return;
    $('.film-spaeter', log).classList.add('da');
    await warte(500); if (!weiter()) return;
    zeige(M.live); hinweis('3', 'Link zu Ihren drei Entwürfen');
    await warte(2000); if (!weiter()) return;
    tippen(M.live.querySelector('.link'));
    await warte(450); if (!weiter()) return;
    // 2. Auswahlseite: aus der alten Website wird der neue Entwurf (Aufnahme der echten Seite)
    hinweis(); szene('auswahl');
    video.currentTime = 0; const spielt = video.play(); if (spielt) spielt.catch(() => {});
    await warte(7100); if (!weiter()) return;  // Aufnahme dauert 5 s (TEMPO beachten)
    hinweis('4', '„Weiter zu WhatsApp“ antippen', 'oben');
    await warte(1500); if (!weiter()) return;
    tippen($('#film-ziel'));
    await warte(600); if (!weiter()) return;
    // 3. Gewählten Entwurf abstimmen
    szene('chat');
    await warte(400); if (!weiter()) return;
    if (!await senden(M.wahl, '5', 'Nachricht ist fertig – nur senden')) return;
    hinweis();
    if (!await antwort(M.gewaehlt)) return;
    await warte(1600); if (!weiter()) return;
    zeige(M.preis);
    await warte(2600); if (!weiter()) return;
    hinweis('6', 'Wunsch schicken – hier ein Foto');
    await warte(700); if (!weiter()) return;
    zeige(M.foto);
    if (!await antwort(M.vorschau, 1400)) return;
    await warte(1500); if (!weiter()) return;
    tippen(M.vorschau.querySelector('.link'));
    await warte(500); if (!weiter()) return;
    buehne.classList.add('sofort', 'getauscht', 'kopf-farbig'); void buehne.offsetWidth; buehne.classList.remove('sofort');
    szene('vorschau'); hinweis('', 'Vorschau – noch nicht online', 'unten');
    await warte(600); if (!weiter()) return;
    ring.classList.add('an');
    await warte(2600); if (!weiter()) return;
    ring.classList.remove('an');
    szene('chat'); hinweis('7', 'Mit JA übernehmen');
    await warte(800); if (!weiter()) return;
    zeige(M.ja);
    if (!await antwort(M.live2, 1000)) return;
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
