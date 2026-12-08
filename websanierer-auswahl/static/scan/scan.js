
(function () {
  "use strict";
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dockEl = document.querySelector(".dock");   // echte Dock-Höhe (Zoom, Umbruch) -> Abstände
  if (dockEl && window.ResizeObserver) new ResizeObserver(function () {
    document.documentElement.style.setProperty("--dock", Math.ceil(dockEl.offsetHeight + 8) + "px");
  }).observe(dockEl);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NAMEN = {}, BILD = {}, URLS = {}, THEMEN = {}, CALL = {};
  $$(".karte").forEach(function(k){var n=k.dataset.nr;NAMEN[n]=k.dataset.name;BILD[n]=k.dataset.long;URLS[n]=k.dataset.url;THEMEN[n]=k.dataset.theme;CALL[n]=[k.dataset.callBg,k.dataset.callInk];});
  /* Statusleiste der Handy-Vorschauen = Kopffarbe der jeweiligen Website, wie bei einem echten Handy.
     Gelesen aus der Vorschau selbst (gleicher Ursprung) – gilt für jedes Design ohne feste Farbtabelle. */
  function kopffarbe(frame) {
    try {
      var d = frame.contentDocument, w = frame.contentWindow;
      if (!d || !d.body) return null;
      for (var el = d.elementFromPoint(Math.min(195, w.innerWidth / 2), 2); el; el = el.parentElement) {
        var c = w.getComputedStyle(el).backgroundColor;
        if (c && c !== "transparent" && !/^rgba\([^)]*,\s*0\)$/.test(c)) return c;
      }
      return w.getComputedStyle(d.body).backgroundColor || null;
    } catch (e) { return null; }
  }
  function istHell(farbe) {
    var n = (farbe.match(/[\d.]+/g) || []).map(Number), f = /^color\(/.test(farbe) ? 255 : 1;
    return n.length < 3 || (0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2]) * f > 150;
  }
  function nachLaden(frame, fn) {
    var fertig = function () { fn(frame); };
    frame.addEventListener("load", fertig);
    try { if (frame.contentDocument && frame.contentDocument.readyState === "complete" && frame.contentDocument.body) fertig(); } catch (e) {}
  }
  $$(".gross .preview-frame").forEach(function (frame) {
    nachLaden(frame, function () { var c = kopffarbe(frame); if (c) frame.closest(".gross").style.setProperty("--preview-bg", c); });
  });

  function scalePreviews(){ $$(".preview-viewport").forEach(function(el){el.style.setProperty("--preview-scale", String(el.clientWidth / 390));}); }
  if(window.ResizeObserver){var sizes=new ResizeObserver(scalePreviews);$$(".preview-viewport").forEach(function(el){sizes.observe(el);});}
  addEventListener("resize",scalePreviews);scalePreviews();

  function stups(el, f) {
    if (still || !el || !el.animate) return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(" + f + ")" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
  }

  /* Bühne: Scroll-Fortschritt -> --q (Wisch heute -> neu) */
  var buehne = $("#buehne"), haft = $(".buehne-sticky"), notizen = $$(".notizen li");
  var eben = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var weich = function (x) { return x * x * (3 - 2 * x); };
  function setzeQ(q) {
    if(buehne.dataset.ohneAlt === "true") q=1;
    buehne.style.setProperty("--q", q.toFixed(4));
    var stufe = q <= 0.001 ? "heute" : q >= 0.999 ? "neu" : "wisch";
    if (buehne.dataset.stufe !== stufe) buehne.dataset.stufe = stufe;
    notizen.forEach(function (li, i) { li.classList.toggle("da", q >= 0.18 + i * 0.27); });
  }
  if (still) {
    $$(".umschalter button").forEach(function (b) {
      b.addEventListener("click", function () {
        var neu = b.dataset.ansicht === "neu";
        $$(".umschalter button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        setzeQ(neu ? 1 : 0);
      });
    });
  } else {
    var geplant = false;
    var messen = function () {
      geplant = false;
      var r = buehne.getBoundingClientRect(), weg = r.height - haft.offsetHeight;
      var p = weg > 0 ? eben(-r.top / weg) : 1;
      setzeQ(weich(eben((p - 0.05) / 0.8)));
    };
    var planen = function () { if (!geplant) { geplant = true; requestAnimationFrame(messen); } };
    addEventListener("scroll", planen, { passive: true });
    addEventListener("resize", planen);
    messen();
  }

  /* Varianten: gewählt ist, was nach dem Wischen in der Mitte steht; Ziffern und Karten wischen dorthin */
  var reihe = $("#reihe"), karten = $$(".karte", reihe), aktiv = Number(document.body.dataset.initial);
  function waehlen(nr, quelle) {
    nr = Number(nr);
    karten.forEach(function (k) { k.classList.toggle("aktiv", Number(k.dataset.nr) === nr); });
    $$(".ziffer[data-nr], [data-blatt-wechsel]").forEach(function (z) {
      var zNr = Number(z.dataset.nr || z.dataset.blattWechsel);
      z.setAttribute("aria-pressed", String(zNr === nr));
    });
    $$("[data-nr-text]").forEach(function (s) { s.textContent = nr; });
    $$("[data-name-text]").forEach(function (s) { s.textContent = NAMEN[nr] || ""; });
    if (nr !== aktiv) {
      var dz = $("#dock-zeile");
      if (dz) dz.dataset.nr = nr;
      if (quelle) { if (dz) stups(dz, 1.06); $("#ansage").textContent = "Variante " + nr + " gewählt"; }
    }
    aktiv = nr;
    // Gleiche Kodierung wie der Server (%20 statt »+«), damit WhatsApp den Text samt Code unverändert einfügt.
    $$("a[data-wa-base]").forEach(function (link) {
      var basis = link.dataset.waBase, i = basis.indexOf("?text=");
      if (i >= 0) link.href = basis.slice(0, i) + "?text=" + encodeURIComponent(decodeURIComponent(basis.slice(i + 6)) + " – Variante " + nr);
      else if (basis) link.href = basis + nr;
    });
  }
  function zeigen(nr, sanft) {
    var k = karten.find(function(k){return Number(k.dataset.nr)===nr;}), a = k.getBoundingClientRect(), b = reihe.getBoundingClientRect();
    var ziel = reihe.scrollLeft + (a.left + a.width / 2) - (b.left + b.width / 2);
    if (sanft && !still && reihe.scrollTo) reihe.scrollTo({ left: ziel, behavior: "smooth" }); else reihe.scrollLeft = ziel;
  }
  function mitte() {
    var b = reihe.getBoundingClientRect(), m = b.left + b.width / 2, beste = 1, d = Infinity;
    karten.forEach(function (k) { var r = k.getBoundingClientRect(), x = Math.abs(r.left + r.width / 2 - m); if (x < d) { d = x; beste = Number(k.dataset.nr); } });
    return beste;
  }
  var t = 0, ende = function () { clearTimeout(t); waehlen(mitte(), "wischen"); };
  if ("onscrollend" in window) reihe.addEventListener("scrollend", ende);
  else {
    var finger = false, frei = function () { finger = false; clearTimeout(t); t = setTimeout(ende, 120); };
    reihe.addEventListener("touchstart", function () { finger = true; clearTimeout(t); }, { passive: true });
    reihe.addEventListener("touchend", frei, { passive: true });
    reihe.addEventListener("touchcancel", frei, { passive: true });
    reihe.addEventListener("scroll", function () { clearTimeout(t); if (!finger) t = setTimeout(ende, 120); }, { passive: true });
  }
  $$(".ziffer[data-nr]").forEach(function (z) { z.addEventListener("click", function () { waehlen(z.dataset.nr, "tippen"); zeigen(Number(z.dataset.nr), true); }); });
  waehlen(aktiv);
  zeigen(aktiv,false);

  /* Vorschau-Blatt: kompletter Website-Entwurf von oben bis unten + Direktwechsel 1/2/3 */
  var blatt = $("#blatt"), letzter = null, blattObserver = null;
  function passeBlattHoeheAn(frame) {
    try {
      var d = frame.contentDocument;
      if (!d || !d.documentElement) return;
      var h = Math.max(d.documentElement.scrollHeight || 0, d.body ? d.body.scrollHeight : 0);
      if (h > 0) frame.style.height = h + "px";
    } catch (e) {}
  }
  function ladeBlatt(nr) {
    nr = Number(nr);
    waehlen(nr, "tippen");
    zeigen(nr, false);
    if (blattObserver) { blattObserver.disconnect(); blattObserver = null; }
    var surface = $("#blatt-seite");
    surface.replaceChildren();
    var content = document.createElement(BILD[nr] ? "img" : "iframe");
    if (BILD[nr]) {
      content.alt = "Kompletter Website-Entwurf " + nr + ": " + (NAMEN[nr] || "");
      content.id = "blatt-bild";
      surface.appendChild(content);
      content.src = BILD[nr];
    } else {
      content.className = "blatt-vollframe";
      content.id = "blatt-frame";
      content.title = "Variante " + nr + " – " + (NAMEN[nr] || "");
      content.setAttribute("sandbox", "allow-same-origin allow-scripts");
      content.addEventListener("load", function () {
        passeBlattHoeheAn(content);
        try {
          var d = content.contentDocument;
          if (d && d.documentElement && window.ResizeObserver) {
            blattObserver = new ResizeObserver(function () { passeBlattHoeheAn(content); });
            blattObserver.observe(d.documentElement);
          }
        } catch (e) {}
      });
      surface.appendChild(content);
      content.src = URLS[nr];
    }
    var phone = $("#preview-call");
    if (phone) {
      phone.dataset.previewTheme = THEMEN[nr];
      phone.style.setProperty("--call-bg", CALL[nr][0]);
      phone.style.setProperty("--call-ink", CALL[nr][1]);
      phone.hidden = false;
    }
    $("[data-blatt-nr]").textContent = nr;
    $("[data-blatt-name]").textContent = NAMEN[nr] || "";
    $("#blatt-inhalt").scrollTop = 0;
  }
  function oeffnen(nr, ausloeser) {
    letzter = ausloeser || null;
    blatt.hidden = false;
    ladeBlatt(nr);
    syncLayers();
    requestAnimationFrame(function () { requestAnimationFrame(function () { blatt.classList.add("offen"); }); });
    setTimeout(function () { $("#blatt-zu").focus(); }, 50);
  }
  function schliessen() {
    blatt.classList.remove("offen");
    blatt.hidden = true;
    syncLayers();
    if (letzter) letzter.focus();
  }
  karten.forEach(function (k) {
    $$("[data-oeffnen]", k).forEach(function (b) { b.addEventListener("click", function () {
      var nr = Number(k.dataset.nr);
      if (nr !== aktiv && b.classList.contains("karte-knopf")) { waehlen(nr, "tippen"); zeigen(nr, true); return; }
      oeffnen(nr, b);
    }); });
  });
  $$("[data-blatt-wechsel]").forEach(function (z) {
    z.addEventListener("click", function () { ladeBlatt(z.dataset.blattWechsel); });
  });
  $("#blatt-zu").addEventListener("click", schliessen);
  addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!$("#demo").hidden) return demoZu();
    if (!blatt.hidden) schliessen();
  });

  /* WhatsApp (Prototyp): zeigt die vorbereitete Nachricht statt WhatsApp zu öffnen */
  var demo = $("#demo"), demoVon = null;
  function syncLayers() {
    var layer = !demo.hidden ? demo : !blatt.hidden ? blatt : null;
    Array.from(document.body.children).forEach(function (el) { el.inert = Boolean(layer && el !== layer); });
    document.documentElement.style.overflow = layer ? "hidden" : "";
  }
  function demoZu() { demo.hidden = true; syncLayers(); if (demoVon) demoVon.focus(); }
  $$("[data-wa]").forEach(function (b) { b.addEventListener("click", function (e) { if(document.body.dataset.demo !== "true") return; e.preventDefault();demoVon = b; demo.hidden = false; syncLayers(); $("#demo-zu").focus(); }); });
  addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var layer = !demo.hidden ? demo : !blatt.hidden ? blatt : null;
    if (!layer) return;
    var items = $$("a[href], button:not([disabled]), input:not([disabled]), [tabindex='0']", layer).filter(function (el) { return el.getClientRects().length > 0; });
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $("#demo-zu").addEventListener("click", demoZu);
  demo.addEventListener("click", function (e) { if (e.target === demo) demoZu(); });

  /* Ablauf-Animation unter „So geht es weiter“: alte Website -> gewählte Variante -> WhatsApp -> ein Wunsch mit
     Vorschau und JA. Läuft nur im sichtbaren Bereich und wiederholt sich; bei reduzierter Bewegung nur auf Knopfdruck. */
  var film = $("#film");
  if (film) (function () {
    var buehne = $("#film-buehne"), schirm = $(".film-schirm", film), frame = $("#film-frame"), cap = $("#film-cap"),
        tipp = $("#film-tipp"), ring = $("#film-ring"), eingabe = $("#film-eingabe"), log = $("#wa-log"),
        knopf = $("#nochmal"), anruf = $(".film-seite .preview-call", film), tippt = $(".tippt", log), M = {},
        lauf = 0, sichtbar = false, laeuft = false, getauscht = null;
    $$(".m", log).forEach(function (m) { M[m.dataset.m] = m; });
    var mitAlt = film.dataset.alt === "kunde";
    function skalieren() { buehne.style.setProperty("--film-scale", String(schirm.clientWidth / 390)); }
    if (window.ResizeObserver) new ResizeObserver(skalieren).observe(schirm);
    skalieren();
    var TEMPO = 0.72;   // gesamter Ablauf etwas zügiger (Wunsch Alexander 01.11.)
    function warte(ms) { return new Promise(function (r) { setTimeout(r, ms * TEMPO); }); }
    function szene(n) { buehne.dataset.szene = n; }
    function okHaken() {
      var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), pfad = document.createElementNS(ns, "path");
      svg.setAttribute("viewBox", "0 0 20 20"); svg.setAttribute("width", "14"); svg.setAttribute("height", "14");
      svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
      pfad.setAttribute("d", "M4.5 10.5l3.5 3.5 7.5-8"); pfad.setAttribute("fill", "none"); pfad.setAttribute("stroke", "currentColor");
      pfad.setAttribute("stroke-width", "2.2"); pfad.setAttribute("stroke-linecap", "round"); pfad.setAttribute("stroke-linejoin", "round");
      svg.appendChild(pfad);
      return svg;
    }
    function hinweis(nr, text, lage) {
      cap.className = "film-cap" + (lage ? " " + lage : "");
      cap.replaceChildren();
      if (!text) return;
      if (nr) {
        var s = document.createElement("span");
        if (nr === "ok") s.appendChild(okHaken()); else s.textContent = nr;   // Haken als SVG, kein Unicode-Zeichen
        cap.appendChild(s);
      }
      cap.appendChild(document.createTextNode(text));
      void cap.offsetWidth; cap.classList.add("an");
    }
    function punkt(el) {   // Mittelpunkt eines Bühnen-Elements in 390x844-Koordinaten
      var b = buehne.getBoundingClientRect(), r = el.getBoundingClientRect(), s = b.width / 390;
      return [(r.left + r.width / 2 - b.left) / s, (r.top + r.height / 2 - b.top) / s];
    }
    function tippen(el) {
      var p = punkt(el);
      tipp.style.left = p[0] + "px"; tipp.style.top = p[1] + "px";
      tipp.classList.remove("an"); void tipp.offsetWidth; tipp.classList.add("an");
      setTimeout(function () { tipp.classList.remove("an"); }, 750);
    }
    function zeige(m) { tippt.classList.remove("da"); m.classList.add("da"); }
    function heroBild() {
      try { var d = frame.contentDocument; return d && (d.querySelector(".hero img") || d.querySelector("main img")); }
      catch (e) { return null; }
    }
    function fotoTauschen(an) {   // nur in der Vorschau dieser Animation, nie an der Kundenseite selbst
      if (!an) {
        if (getauscht) { var g = getauscht; g.img.setAttribute("src", g.src); if (g.srcset) g.img.setAttribute("srcset", g.srcset);
          g.quellen.forEach(function (q) { q[0].setAttribute("srcset", q[1]); }); }
        getauscht = null; return null;
      }
      var img = heroBild(); if (!img) return null;
      var bild = new URL(film.dataset.wunsch, location.href).href, pic = img.closest("picture");
      getauscht = { img: img, src: img.getAttribute("src"), srcset: img.getAttribute("srcset"),
        quellen: pic ? $$("source", pic).map(function (q) { return [q, q.getAttribute("srcset")]; }) : [] };
      getauscht.quellen.forEach(function (q) { q[0].setAttribute("srcset", bild); });
      img.removeAttribute("srcset"); img.setAttribute("src", bild);
      return img;
    }
    function laden(nr) {   // gewählte Variante in die Bühne laden (gleiche Vorschau wie bei den Karten)
      var url = URLS[nr] || frame.dataset.src;
      if (anruf && CALL[nr]) { anruf.dataset.previewTheme = THEMEN[nr]; anruf.style.setProperty("--call-bg", CALL[nr][0]); anruf.style.setProperty("--call-ink", CALL[nr][1]); }
      if (frame.dataset.geladen === url) return Promise.resolve();
      return new Promise(function (fertig) {
        var t = setTimeout(fertig, 5000);
        frame.addEventListener("load", function () {
          clearTimeout(t);
          var c = kopffarbe(frame);
          if (c) { buehne.style.setProperty("--film-kopf", c); buehne.style.setProperty("--film-kopf-ink", istHell(c) ? "var(--ink)" : "var(--surface)"); }
          fertig();
        }, { once: true });
        frame.dataset.geladen = url; frame.src = url;
      });
    }
    function zuruecksetzen() {
      buehne.classList.add("sofort", "laeuft"); buehne.classList.remove("kopf-farbig");
      szene("web"); buehne.dataset.wisch = "vor";
      $$(".m", log).forEach(function (m) { m.classList.remove("da"); });
      tippt.classList.remove("da"); eingabe.textContent = "Nachricht"; eingabe.classList.remove("voll");
      fotoTauschen(false); ring.classList.remove("an"); frame.style.transform = ""; hinweis();
      void buehne.offsetWidth; buehne.classList.remove("sofort");
    }
    async function abspielen() {
      var id = ++lauf, weiter = function () { return id === lauf; };
      laeuft = true; knopf.hidden = true;
      var nr = Number(film.dataset.nr) || aktiv;   // fest: zweite Variante (oben läuft die erste)
      await laden(nr); if (!weiter()) return;
      zuruecksetzen(); buehne.classList.remove("blende");
      hinweis("", mitAlt ? "Vorher: Ihre jetzige Website" : "Vorher: eine typische alte Website (Beispiel)", "unten");
      await warte(2000); if (!weiter()) return;
      hinweis(); buehne.dataset.wisch = "ja";
      await warte(1700); if (!weiter()) return;
      buehne.dataset.wisch = "fertig"; buehne.classList.add("kopf-farbig");
      hinweis("", "Neu: Variante " + nr + " · " + (NAMEN[nr] || ""), "unten");
      await warte(1300); if (!weiter()) return;
      frame.style.transform = "translateY(-240px)";
      await warte(1700); if (!weiter()) return;
      frame.style.transform = "";
      await warte(1300); if (!weiter()) return;
      var dock = $(".film-wa", film);   // fehlt, wenn WhatsApp gerade nicht erreichbar ist (Ausweichkanal)
      if (dock) {
        szene("dock"); hinweis("1", "„Weiter zu WhatsApp“ antippen", "oben");
        await warte(1300); if (!weiter()) return;
        tippen(dock);
        await warte(650); if (!weiter()) return;
      }
      var vorlage = M.start.cloneNode(true); $("small", vorlage).remove();
      eingabe.textContent = vorlage.textContent.trim(); eingabe.classList.add("voll");
      szene("chat"); hinweis("2", "Nachricht ist fertig – nur senden");
      await warte(1800); if (!weiter()) return;
      tippen($("#film-senden"));
      await warte(300); if (!weiter()) return;
      eingabe.textContent = "Nachricht"; eingabe.classList.remove("voll"); zeige(M.start);
      await warte(600); if (!weiter()) return;
      tippt.classList.add("da");
      await warte(1100); if (!weiter()) return;
      zeige(M.live); hinweis("3", "WebSanierer schickt Ihre Website");
      await warte(3400); if (!weiter()) return;
      hinweis("4", "Wunsch schicken – hier ein Foto");
      await warte(700); if (!weiter()) return;
      zeige(M.foto);
      await warte(1500); if (!weiter()) return;
      tippt.classList.add("da");
      await warte(1300); if (!weiter()) return;
      zeige(M.vorschau); hinweis("5", "Vorschau ansehen");
      await warte(1500); if (!weiter()) return;
      tippen($(".link", M.vorschau));
      await warte(500); if (!weiter()) return;
      var bild = fotoTauschen(true);
      szene("vorschau"); hinweis("", "Vorschau – noch nicht online", "unten");
      await warte(600); if (!weiter()) return;
      if (bild) {
        var r = bild.getBoundingClientRect();
        ring.style.left = (r.left - 5) + "px"; ring.style.top = (r.top - 5) + "px";
        ring.style.width = (r.width + 10) + "px"; ring.style.height = (Math.min(r.height, 700) + 10) + "px";
        ring.classList.add("an");
      }
      await warte(2600); if (!weiter()) return;
      ring.classList.remove("an");
      szene("chat"); hinweis("6", "Mit JA veröffentlichen");
      await warte(800); if (!weiter()) return;
      zeige(M.ja);
      await warte(700); if (!weiter()) return;
      tippt.classList.add("da");
      await warte(1000); if (!weiter()) return;
      zeige(M.live2);
      await warte(2000); if (!weiter()) return;
      szene("online"); hinweis("ok", "Fertig – das Foto ist online", "unten");
      await warte(3200); if (!weiter()) return;
      laeuft = false;
      if (!still && sichtbar && !document.hidden) { buehne.classList.add("blende"); await warte(500); if (weiter()) abspielen(); }
      else { knopf.textContent = "Noch einmal ansehen"; knopf.hidden = false; }
    }
    knopf.addEventListener("click", abspielen);
    if (still || !("IntersectionObserver" in window)) { knopf.hidden = false; return; }
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) laden(Number(film.dataset.nr) || aktiv); }, { rootMargin: "800px 0px" }).observe(film);
    new IntersectionObserver(function (e) {
      sichtbar = e[0].isIntersecting;
      if (sichtbar && !laeuft && !document.hidden) abspielen();
    }, { threshold: 0.4 }).observe(schirm);
    zuruecksetzen();
  })();

  /* Wer dahintersteht: Foto erscheint, Assistent „tippt“ und antwortet (wie auf der Hauptseite) */
  var team = $("#team");
  if (team && !still && "IntersectionObserver" in window) {
    team.classList.add("team-js");
    var teamIo = new IntersectionObserver(function (e) {
      if (!e.some(function (x) { return x.isIntersecting; })) return;
      teamIo.disconnect(); team.classList.add("gesehen");
      setTimeout(function () { team.classList.add("getippt"); }, 2400);
    }, { threshold: 0.3 });
    teamIo.observe(team);
  }

  /* Abschnitte heben sich beim Scrollen leicht an (nur, was beim Laden unterhalb des Bildschirms liegt) */
  if (!still && "IntersectionObserver" in window) {
    var steig = $$(".steig").filter(function (el) { return el.getBoundingClientRect().top > innerHeight; });
    steig.forEach(function (el) { el.classList.add("vor"); });
    var io2 = new IntersectionObserver(function (e) {
      e.forEach(function (x) { if (x.isIntersecting) { x.target.classList.remove("vor"); io2.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    steig.forEach(function (el) { io2.observe(el); });
  }

  $$(".wa, .ziffer, .ansehen, .zweit").forEach(function (k) { k.addEventListener("touchstart", function () {}, { passive: true }); });
})();
