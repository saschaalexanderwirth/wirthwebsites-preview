// websanierer.de – Seitenlogik. Kein Tracking, keine Speicherung im Browser.
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Mobile Navigation ----------
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", function () {
      setOpen(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        menuBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (menuBtn.getAttribute("aria-expanded") === "true" && !e.target.closest(".site-head")) setOpen(false);
    });
  }

  // ---------- Vorher/Nachher-Regler ----------
  // Ein natives <input type="range"> steuert die Trennlinie: Tastatur und Screenreader funktionieren ohne Zusatzaufwand.
  document.querySelectorAll("[data-compare]").forEach(function (compare) {
    var range = compare.querySelector("input[type=range]");
    if (!range) return;
    // Pfeiltasten: 5 Prozent pro Druck, Bild auf/ab: 25 Prozent.
    range.addEventListener("keydown", function (e) {
      var delta = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -25, PageUp: 25 }[e.key];
      if (!delta) return;
      e.preventDefault();
      range.value = String(Math.max(0, Math.min(100, Number(range.value) + delta)));
      update();
    });
    var update = function () {
      compare.style.setProperty("--pos", range.value + "%");
      range.setAttribute("aria-valuetext", Math.round(range.value) + " Prozent alte Website sichtbar");
    };
    range.addEventListener("input", update);
    update();

    // Einmaliger Auftakt: der Regler fährt von „alt“ nach „neu“ und bleibt in der Mitte stehen.
    if (!compare.hasAttribute("data-intro") || reduceMotion) return;
    var keys = [[0, 96], [0.55, 6], [1, Number(range.value)]];
    var duration = 2600;
    var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var start = null;
    var stopped = false;
    var stop = function () { stopped = true; };
    range.addEventListener("pointerdown", stop, { once: true });
    range.addEventListener("keydown", stop, { once: true });
    var frame = function (now) {
      if (stopped) return;
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      var i = 0;
      while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
      var t0 = keys[i][0], v0 = keys[i][1], t1 = keys[i + 1][0], v1 = keys[i + 1][1];
      var v = v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
      // Die Linie gleitet stufenlos; der Regler selbst springt in ganzen Prozent (step="1").
      range.value = String(Math.round(v));
      update();
      compare.style.setProperty("--pos", v + "%");
      if (t < 1) requestAnimationFrame(frame);
    };
    setTimeout(function () { requestAnimationFrame(frame); }, 500);
  });

  // ---------- Sanierungs-Check ----------
  // 5 Fragen, Auswertung rein im Browser. Es werden keine Daten übertragen.
  var check = document.querySelector("[data-check]");
  if (check) {
    var questions = [
      "Sieht Ihre Website auf dem Handy gut aus?",
      "Können Sie selbst Texte und Bilder ändern?",
      "Lädt Ihre Seite in unter drei Sekunden?",
      "Wurde sie in den letzten zwei Jahren überarbeitet?",
      "Bekommen Sie regelmäßig Anfragen über Ihre Website?"
    ];
    // Index = Anzahl der Nein-Antworten
    var verdicts = [
      { age: 1, suffix: "Jahr jung", img: "new", text: "Respekt, Ihre Website ist fit! Wenn Sie mögen, holen wir im kostenlosen Check den letzten Feinschliff heraus." },
      { age: 4, suffix: "Jahre alt", img: "new", text: "Solide Basis mit ersten grauen Haaren. Der kostenlose Check zeigt, wo sich Auffrischen lohnt." },
      { age: 6, suffix: "Jahre alt", img: "old", text: "Ihre Website kommt ins Alter, und Ihre Besucher spüren das. Zeit für eine Auffrischung." },
      { age: 8, suffix: "Jahre alt", img: "old", text: "Eine echte Sanierungskandidatin: Hier geht Ihnen vermutlich Geschäft verloren." },
      { age: 10, suffix: "Jahre alt", img: "old", text: "Dringender Fall: Ihre Website arbeitet gerade eher gegen Sie als für Sie." },
      { age: 12, suffix: "Jahre alt", img: "old", text: "Ein Fall für uns. Die gute Nachricht: In vier Wochen ist alles neu, und Sie müssen sich um nichts kümmern." }
    ];
    var $ = function (sel) { return check.querySelector(sel); };
    var stage = $("[data-check-stage]");
    var top = $("[data-check-top]");
    var qEl = $("[data-check-q]");
    var counterEl = $("[data-check-counter]");
    var dots = check.querySelectorAll("[data-check-dots] i");
    var resultEl = $("[data-check-result]");
    var live = $("[data-check-live]");
    var index = 0;
    var neinCount = 0;
    var busy = false;

    var announce = function (text) {
      live.textContent = "";
      // kurze Verzögerung, damit Screenreader auch gleichlautende Texte erneut ansagen
      setTimeout(function () { live.textContent = text; }, 60);
    };

    var showResult = function () {
      var v = verdicts[neinCount];
      stage.hidden = true;
      top.hidden = true;
      $("[data-check-img]").src = "/brand/websanierer-mark-" + v.img + ".svg";
      $("[data-check-suffix]").textContent = v.suffix;
      $("[data-check-verdict]").textContent = v.text;
      // Screenreader lesen nur die endgültige Zahl; die hochzählende Zahl ist aria-hidden.
      $("[data-check-age-sr]").textContent = v.age;
      var ageEl = $("[data-check-age]");
      ageEl.textContent = reduceMotion ? v.age : "0";
      resultEl.hidden = false;
      requestAnimationFrame(function () { resultEl.classList.add("in"); });
      $("[data-check-heading]").focus({ preventScroll: true });
      // Die Überschrift wird beim Fokus vorgelesen; die Live-Region ergänzt nur die Einschätzung.
      announce(v.text);
      if (reduceMotion) {
        ageEl.textContent = v.age;
        busy = false;
        return;
      }
      // Zahl zählt hoch, kleine Dramaturgie
      var current = 0;
      ageEl.textContent = "0";
      var step = function () {
        current += 1;
        ageEl.textContent = current;
        if (current < v.age) setTimeout(step, 550 / v.age);
      };
      setTimeout(step, 250);
      busy = false;
    };

    stage.addEventListener("click", function (e) {
      var btn = e.target.closest(".check-btn");
      if (!btn || busy) return;
      busy = true;
      if (btn.dataset.answer === "nein") neinCount += 1;
      index += 1;
      if (index >= questions.length) {
        showResult();
        return;
      }
      var advance = function () {
        qEl.textContent = questions[index];
        counterEl.textContent = "Frage " + (index + 1) + " von " + questions.length;
        dots.forEach(function (d, i) { d.classList.toggle("on", i <= index); });
        stage.classList.remove("check-out");
        announce("Frage " + (index + 1) + " von " + questions.length + ": " + questions[index]);
        busy = false;
      };
      if (reduceMotion) {
        advance();
      } else {
        stage.classList.add("check-out");
        setTimeout(advance, 250);
      }
    });

    $("[data-check-restart]").addEventListener("click", function () {
      index = 0;
      neinCount = 0;
      busy = false;
      resultEl.classList.remove("in");
      resultEl.hidden = true;
      stage.hidden = false;
      top.hidden = false;
      qEl.textContent = questions[0];
      counterEl.textContent = "Frage 1 von " + questions.length;
      dots.forEach(function (d, i) { d.classList.toggle("on", i === 0); });
      qEl.focus();
      announce("Frage 1 von " + questions.length + ": " + questions[0]);
    });
  }

  // ---------- Jahr in der Fußzeile ----------
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

// Scrollytelling: alte Website wird beim Scrollen Schritt für Schritt modernisiert
const tfTrack = document.getElementById('transformation');
const tfStage = document.getElementById('tf-stage');
const TF_STEPS = 5;
let tfTicking = false;

function tfUpdate() {
  tfTicking = false;
  const rect = tfTrack.getBoundingClientRect();
  const total = tfTrack.offsetHeight - window.innerHeight;
  const progress = Math.min(1, Math.max(0, -rect.top / total));
  const step = Math.min(TF_STEPS - 1, Math.floor(progress * TF_STEPS));

  tfStage.style.setProperty('--tf-progress', progress.toFixed(4));
  // Das Fenster wandert beim Scrollen kontinuierlich von oben nach unten (in vh, einheitenlos)
  tfStage.style.setProperty('--tf-drift', (-8 + progress * 20).toFixed(3));
  for (let i = 1; i < TF_STEPS; i++) {
    tfStage.classList.toggle('tf-ge-' + i, step >= i);
  }
  tfStage.querySelectorAll('.tf-caption').forEach((c, i) => {
    c.classList.toggle('is-active', i === step);
  });
  document.getElementById('tf-counter').textContent = '0' + (step + 1) + ' / 0' + TF_STEPS;
}

function tfOnScroll() {
  if (!tfTicking) {
    tfTicking = true;
    requestAnimationFrame(tfUpdate);
  }
}

if (tfTrack && tfStage) {
  window.addEventListener('scroll', tfOnScroll, { passive: true });
  window.addEventListener('resize', tfOnScroll);
  tfUpdate();
}

