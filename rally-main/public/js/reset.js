(function () {
  var token = location.hash.slice(1);
  history.replaceState(null, '', location.pathname); // retire le jeton de l'URL et de l'historique

  var alertBox = document.getElementById('alert');
  var btn = document.getElementById('submitBtn');
  function show(msg, type) { alertBox.className = 'alert show ' + type; alertBox.textContent = msg; }

  if (!token) show('Lien invalide. Refaites une demande depuis « Mot de passe oublié ».', 'error');

  document.getElementById('resetForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var pw = document.getElementById('password').value;
    if (!token) return show('Lien invalide. Refaites une demande.', 'error');
    if (pw.length < 8) return show('Mot de passe trop court (8 caractères min).', 'error');
    if (Security.passwordStrength(pw) < 3) return show('Mot de passe trop faible. Utilisez majuscules, chiffres et symboles.', 'error');
    if (pw !== document.getElementById('confirmPw').value) return show('Les mots de passe ne correspondent pas.', 'error');

    btn.disabled = true;
    try {
      await Api.post('/api/reset', { token: token, password: pw });
      show('Mot de passe modifié. Redirection vers la connexion…', 'success');
      setTimeout(function () { window.location.href = 'index.html'; }, 2000);
    } catch (err) {
      show(err.message, 'error');
      btn.disabled = false;
    }
  });
})();
