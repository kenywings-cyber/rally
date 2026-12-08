document.addEventListener('DOMContentLoaded', async () => {
  let me;
  try {
    me = await Api.me();
  } catch (e) {
    sessionStorage.removeItem('rally_session');
    window.location.href = 'index.html';
    return;
  }

  // Cache d'affichage uniquement (la vraie session = cookie HttpOnly)
  sessionStorage.setItem('rally_session', JSON.stringify({
    email: me.email, name: me.name, exp: Date.now() + 3600000
  }));

  const initial = (me.name || me.email)[0].toUpperCase();
  const userAvatar = document.getElementById('userAvatar');
  const bigAvatar = document.getElementById('bigAvatar');
  const accountEmail = document.getElementById('accountEmail');
  if (userAvatar) userAvatar.textContent = initial;
  if (bigAvatar) bigAvatar.textContent = initial;
  if (accountEmail) accountEmail.textContent = me.email;

  document.querySelector('.logo')?.addEventListener('click', () => location.reload());

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    try { await Api.post('/api/logout'); } catch (e) {}
    sessionStorage.removeItem('rally_session');
    window.location.href = 'index.html';
  });
});