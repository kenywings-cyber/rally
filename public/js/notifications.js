document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('notifContainer');
  const emptyState = document.getElementById('notifEmpty');
  const filters = document.querySelectorAll('.notif-filter');
  const markAllBtn = document.getElementById('notifMarkAll');

  if (!container) return;

  // Fonction pour générer une couleur pastel (comme pour les avatars)
  function getColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return `hsl(${Math.abs(hash) % 360}, 65%, 88%)`;
  }

  // Icônes SVG
  const icons = {
    like: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    follow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>',
    mention: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"/></svg>'
  };

  // Rendu des notifications
  function renderNotifications(data) {
    container.innerHTML = '';
    if (!data || data.length === 0) {
      container.appendChild(emptyState);
      emptyState.style.display = 'block';
      return;
    }
    emptyState.style.display = 'none';

    data.forEach(n => {
      const el = document.createElement('div');
      el.className = 'notif-item ' + (n.read ? '' : 'unread');
      el.dataset.type = n.type;
      el.innerHTML = `
        <div class="notif-avatar-wrap">
          <div class="notif-avatar" style="background: ${getColor(n.from_name || 'Rally')}">
            ${(n.from_name || 'R').substring(0, 2).toUpperCase()}
          </div>
          <div class="notif-icon-badge" style="background: ${n.type === 'like' ? '#FF007F' : n.type === 'follow' ? '#16A34A' : '#8A2BE2'}">
            ${icons[n.type] || icons.like}
          </div>
        </div>
        <div class="notif-content">
          <div class="notif-text"><strong>${n.from_name || 'Quelqu\'un'}</strong> ${n.message}</div>
          <div class="notif-time">${new Date(n.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
          ${n.preview ? `<div class="notif-preview">${n.preview}</div>` : ''}
        </div>
      `;
      el.addEventListener('click', () => {
        // Marquer comme lu localement
        el.classList.remove('unread');
        // TODO: Appeler l'API pour marquer comme lu
      });
      container.appendChild(el);
    });
  }

  // Filtres
  filters.forEach(btn => {
    btn.addEventListener('click', () => {
      filters.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const type = btn.dataset.filter;
      document.querySelectorAll('.notif-item').forEach(item => {
        item.style.display = (type === 'all' || item.dataset.type === type) ? 'flex' : 'none';
      });
    });
  });

  // Tout marquer comme lu
  if (markAllBtn) {
    markAllBtn.addEventListener('click', () => {
      document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
      // TODO: Appeler l'API
    });
  }

  // Charger les vraies données (ou vides pour l'instant)
  // Si tu as une route /api/notifications, décommente les lignes suivantes :
  /*
  Api.get('/api/notifications').then(data => {
    renderNotifications(data);
  }).catch(() => {
    renderNotifications([]);
  });
  */
  
  // Pour l'instant, on affiche l'état vide
  renderNotifications([]);
});
