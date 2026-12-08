/** Main-site behaviour. Presentation lives in tokens.css/components.css. */
import { mountHero } from './hero.js?v=websanierer-4';
import { mountTimeline } from './timeline.js';
import { mountPortfolio } from './portfolio.js';
import { mountScrollShots } from './scrollshot.js';

mountPortfolio();
mountScrollShots();
mountHero();
mountTimeline();

const hero = document.querySelector('.hv');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduced && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('ww-visible'); reveal.unobserve(entry.target); }
  }), { threshold: .08 });
  document.querySelectorAll('[data-ww-reveal]').forEach(element => {
    if (element.getBoundingClientRect().top > window.innerHeight) {
      element.classList.add('ww-waiting'); reveal.observe(element);
    }
  });
}
document.querySelectorAll('.ww-menu a').forEach(link => link.addEventListener('click', () => {
  link.closest('details').open = false;
}));
const team = document.querySelector('[data-tm]');
if (team && 'IntersectionObserver' in window) {
  team.classList.add('tm-js');
  const seen = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) { team.classList.add('is-seen'); seen.disconnect(); setTimeout(() => team.classList.add('is-typed'), 2600); }
  }, { threshold: .3 });
  seen.observe(team);
}
const form = document.getElementById('ww-anfrage');
form?.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = new FormData(form);
  const name = String(values.get('Name') || '').trim();
  const body = [...values].map(([key, value]) => key + ': ' + String(value).trim()).join('\n\n');
  location.href = 'mailto:info@wirthwebsites.de?subject=' + encodeURIComponent('Website-Anfrage – ' + name) + '&body=' + encodeURIComponent(body);
  const status = document.getElementById('ww-form-status');
  status.hidden = false;
  status.textContent = 'Der E-Mail-Entwurf ist vorbereitet. Prüfen und versenden Sie ihn in Ihrem E-Mail-Programm. Falls sich keines öffnet, schreiben Sie an info@wirthwebsites.de. Es wurde noch nichts gesendet.';
});
