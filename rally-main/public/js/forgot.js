document.getElementById('forgotForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alertBox = document.getElementById('alert');
  const email = document.getElementById('email').value.trim();
  if (!Security.isValidEmail(email)) {
    alertBox.className = 'alert show error';
    alertBox.textContent = 'Adresse email invalide.';
    return;
  }
  try { await Api.post('/api/forgot', { email: email }); } catch (err) {
    alertBox.className = 'alert show error';
    alertBox.textContent = err.message;
    return;
  }
  alertBox.className = 'alert show success';
  alertBox.textContent = 'Si un compte existe, un lien de réinitialisation a été envoyé.';
});