document.addEventListener('DOMContentLoaded', async () => {
  
  // --- BADGE MESSAGES ---
  try {
    const users = await Api.get('/api/users');
    const totalUnread = users.reduce((sum, u) => sum + (u.unread || 0), 0);
    
    if (totalUnread > 0) {
      const messagesNav = document.querySelector('.nav-item[data-target="messages"]');
      if (messagesNav) {
        let badge = messagesNav.querySelector('.nav-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'nav-badge';
          messagesNav.appendChild(badge);
        }
        badge.textContent = totalUnread > 99 ? '99+' : totalUnread;
      }
    }
  } catch (e) {
    console.log("Pas de messages non lus");
  }

  // --- BADGE NOTIFICATIONS ---
  // (Pour l'instant, on le laisse vide car on n'a pas encore d'API de notifications)
  // Quand tu auras une route /api/notifications, tu pourras décommenter ça :
  /*
  try {
    const notifs = await Api.get('/api/notifications');
    const unreadCount = notifs.filter(n => !n.read).length;
    if (unreadCount > 0) {
      const notifsNav = document.querySelector('.nav-item[data-target="notifs"]');
      if (notifsNav) {
        let badge = notifsNav.querySelector('.nav-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'nav-badge';
          notifsNav.appendChild(badge);
        }
        badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
      }
    }
  } catch (e) {}
  */
});
