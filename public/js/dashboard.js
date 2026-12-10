document.addEventListener('DOMContentLoaded', async () => {
  let me;
  try {
    me = await Api.me();
  } catch (e) {
    sessionStorage.removeItem('rally_session');
    window.location.href = 'index.html';
    return;
  }

  // --- ANTI-FOUC : On affiche la page seulement si on est connecté ---
  document.body.style.visibility = 'visible';

  // Cache d’affichage uniquement (la vraie session = cookie HttpOnly).
  document.body.style.visibility = 'visible';
  sessionStorage.setItem('rally_session', JSON.stringify({ email: me.email, name: me.name, exp: Date.now() + 3600000 }));
