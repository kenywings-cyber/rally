document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('notifContainer');
  const emptyState = document.getElementById('notifEmpty');
  const filters = document.querySelectorAll('.notif-filter');
  const markAllBtn = document.getElementById('notifMarkAll');
  const navBadge = document.querySelector('.nav-item[data-target="notifs"] .nav-badge');

  if (!container) return;

  // --- MISE À JOUR DU BADGE (Dynamique) ---
  function updateNavBadge(count) {
    if (!navBadge) return;
    if (count > 0) {
      navBadge.textContent = count > 99 ? '99+' : count;
      navBadge.style.display = 'flex';
    } else {
      navBadge.style.display = 'none'; // On le cache s'il n'y a rien
    }
  }

  // --- AFFICHAGE DE L'ÉTAT VIDE ---
  // Puisqu'on n'a pas de vraie API, on affiche l'état vide
  function showEmptyState() {
    container.innerHTML = ''; // On nettoie
    emptyState.style.display = 'block'; // On montre le message
    container.appendChild(emptyState);
    updateNavBadge(0); // On cache le badge
  }

  // --- GESTION DES FILTRES ---
  filters.forEach(btn => {
    btn.addEventListener('click', () => {
      filters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      // Comme il n'y a pas de notifs, on ne fait rien de plus pour l'instant
    });
  });

  // --- TOUT MARQUER COMME LU ---
  if (markAllBtn) {
    markAllBtn.addEventListener('click', () => {
      document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
      updateNavBadge(0);
    });
  }

  // On lance l'affichage vide
  showEmptyState();
});
