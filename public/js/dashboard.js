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
  const composerAvatar = document.getElementById('composerAvatar');
  if (composerAvatar) { composerAvatar.textContent = initial; composerAvatar.classList.remove('a1'); composerAvatar.classList.add(Fmt.colorClass(me.id)); }

  // Les autres scripts (posts, notifications…) récupèrent l'utilisateur ici
  window.RallyMe = me;
  document.dispatchEvent(new CustomEvent('rally:me', { detail: me }));

  // Clic sur son avatar (en haut) = onglet Compte
  const topAvatar = document.getElementById('userAvatar');
  if (topAvatar) topAvatar.addEventListener('click', () => {
    const t = document.querySelector('.nav-item[data-target="account"]'); if (t) t.click();
  });

  // Connexion temps réel (messages, posts, notifications)
  Realtime.start();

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

});
