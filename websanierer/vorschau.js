// Nur in der Vorschau: das Kontaktformular versendet nichts.
(() => {
  const form = document.querySelector('.form');
  if (!form) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    let note = form.querySelector('.form-preview-msg');
    if (!note) {
      note = document.createElement('p');
      note.className = 'form-preview-msg';
      note.setAttribute('role', 'status');
      form.append(note);
    }
    note.textContent = 'In dieser Vorschau wird nichts versendet. Auf websanierer.de geht die Anfrage an Christian.';
  });
})();
