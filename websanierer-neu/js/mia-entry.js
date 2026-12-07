// Offizielle WebSanierer-WhatsApp-Nummer (der WebSanierer-Assistent), Ländervorwahl, nur Ziffern.
const whatsappNumber = '4915231996720';
const form = document.querySelector('#ww-mia-start');
const input = document.querySelector('#ww-website');
const error = document.querySelector('#ww-website-error');
const dialog = document.querySelector('#ww-mia-preview');
const messageOutput = document.querySelector('#ww-mia-message');

input?.addEventListener('input', () => {
  input.removeAttribute('aria-invalid');
  error.hidden = true;
});
form?.addEventListener('submit', event => {
  event.preventDefault();
  const entered = input.value.trim();
  let website = '';
  if (entered) {
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(entered) ? entered : `https://${entered}`);
      if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password || /\s/.test(entered)) throw new Error('Ungültige Website');
      website = url.href;
    } catch {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = 'Bitte geben Sie eine Website wie www.mein-betrieb.de ein – oder lassen Sie das Feld frei.';
      error.hidden = false;
      input.focus();
      return;
    }
  }
  // Beginnt mit „Hallo WebSanierer,“: daran erkennt der Bot Website-Besucher ohne Briefcode.
  const message = website
    ? `Hallo WebSanierer, ich möchte meine Website verbessern: ${website}`
    : 'Hallo WebSanierer, ich möchte eine neue Website.';
  if (whatsappNumber) {
    window.location.assign(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`);
    return;
  }
  messageOutput.textContent = message;
  dialog.showModal();
});
dialog?.querySelector('[data-mia-close]')?.addEventListener('click', () => dialog.close());
