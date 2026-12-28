(function () {
  // Menu mobile
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('menu');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target) && !btn.contains(e.target)) { setMenu(false); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); }
  });

  // Formulaire de contact
  var form = document.getElementById('contact-form');
  if (!form) { return; }
  var status = document.getElementById('form-status');
  var send = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    send.disabled = true;
    status.textContent = 'Envoi en cours…';
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) { throw new Error('HTTP ' + r.status); }
      form.reset();
      status.textContent = 'Merci, votre message est envoyé. Je vous réponds rapidement.';
    }).catch(function () {
      status.textContent = "L'envoi a échoué. Réessayez, ou appelez-moi au +33 6 38 39 78 86.";
    }).then(function () { send.disabled = false; });
  });
})();
