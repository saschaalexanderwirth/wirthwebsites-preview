/* Startzustand der Scan-Seite: immer oben mit dem Intro (alte Website) beginnen.
   Läuft synchron im <head>, bevor der Browser eine frühere Scroll-Position wiederherstellt oder zu einem Anker springt.
   Sonst stünde der scroll-getriebene Wisch schon auf „neu“ und die neue Seite blitzte vor dem Intro auf. */
(function () {
  "use strict";
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
  if (location.hash) {
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
  }
  window.scrollTo(0, 0);
})();
