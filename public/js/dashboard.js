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
  sessionStorage.setItem('rally_session', JSON.stringify({ email: me.email, name: me.name, exp: Date.now() + 3600000 }));

  // --- Remplissage du profil ---
  const fullName = String(me.name || me.email || 'Membre Rally').trim();
  const initial = fullName.charAt(0).toUpperCase();

  // On met à jour les éléments de la page Compte
  const accountName = document.getElementById('accountName');
  const accountEmail = document.getElementById('accountEmail');
  const bigAvatar = document.getElementById('bigAvatar');
  const userAvatar = document.getElementById('userAvatar');

  if (accountName) accountName.textContent = fullName;
  if (accountEmail) accountEmail.textContent = me.email;
  if (bigAvatar) bigAvatar.textContent = initial;
  if (userAvatar) userAvatar.textContent = initial;

  // --- Gestion du thème sombre ---
  const darkModeToggle = document.getElementById('darkModeToggle');
  const themeSubtitle = document.getElementById('themeSubtitle');
  if (darkModeToggle) {
    const isDark = localStorage.getItem('rally_dark_mode') === 'true';
    darkModeToggle.checked = isDark;
    if (themeSubtitle) themeSubtitle.textContent = isDark ? 'Activé' : 'Désactivé · Thème clair actif';
    darkModeToggle.addEventListener('change', () => {
      const dark = darkModeToggle.checked;
      localStorage.setItem('rally_dark_mode', dark);
      document.documentElement.classList.toggle('dark', dark);
      if (themeSubtitle) themeSubtitle.textContent = dark ? 'Activé' : 'Désactivé · Thème clair actif';
    });
  }

  // --- Déconnexion ---
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try { await Api.post('/api/logout'); } catch (e) {}
      sessionStorage.removeItem('rally_session');
      window.location.href = 'index.html';
    });
  }

  // --- Initialisation des notifications (si le fichier existe) ---
  if (typeof initNotifications === 'function') {
    initNotifications();
  }
});
