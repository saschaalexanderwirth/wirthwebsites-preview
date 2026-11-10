// Läuft vor dem ersten Bild: merkt, dass Skripte da sind, und zeigt das Intro nur einmal pro Sitzung.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  try {
    if (sessionStorage.getItem('ws-intro') || /[?&]ruhig\b/.test(location.search)) root.classList.add('seen');
  } catch (error) { /* ohne Speicher läuft das Intro einfach wieder */ }
  // Kommt das Hauptskript nie in Gang, nach 5 s alle Startzustände freigeben: ohne .js ist alles sichtbar.
  setTimeout(function () {
    var c = root.classList;
    if (!c.contains('is-ready') && !c.contains('intro-run')) { c.remove('js'); c.add('seen'); }
  }, 5000);
})();
