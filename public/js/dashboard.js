document.addEventListener('DOMContentLoaded', async () => {
  let me;
  try {
    me = await Api.me();
  } catch (e) {
    sessionStorage.removeItem('rally_session');
    window.location.href = 'index.html';
    return;
  }

  // Cache d’affichage uniquement (la vraie session = cookie HttpOnly).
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

  initNotifications();

  function initNotifications() {
    const panel = document.querySelector('[data-panel="notifs"]');
    if (!panel) return;

    if (!document.querySelector('link[data-notifications-style]')) {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = 'css/notifications.css';
      stylesheet.dataset.notificationsStyle = 'true';
      document.head.appendChild(stylesheet);
    }

    const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10 21h4"/></svg>';
    const checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    const messageIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></svg>';
    const palettes = [
      'linear-gradient(135deg,#7954d8,#bb65cf)',
      'linear-gradient(135deg,#087e8b,#41b3a3)',
      'linear-gradient(135deg,#e07a36,#e4ae55)',
      'linear-gradient(135deg,#3b6fd8,#48a6cc)'
    ];
    let conversations = [];
    let busy = false;

    function setPanel(markup) {
      panel.innerHTML = markup;
    }

    function relativeTime(value) {
      const stamp = Number(value);
      if (!Number.isFinite(stamp) || stamp <= 0) return 'Récemment';
      const elapsed = Math.max(0, Date.now() - stamp);
      const minutes = Math.floor(elapsed / 60000);
      if (minutes < 1) return 'À l’instant';
      if (minutes < 60) return `Il y a ${minutes} min`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `Il y a ${hours} h`;
      const days = Math.floor(hours / 24);
      if (days === 1) return 'Hier';
      if (days < 7) return `Il y a ${days} jours`;
      return new Date(stamp).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }

    function groupLabel(value) {
      const date = new Date(Number(value));
      const now = new Date();
      const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startYesterday = startToday - 86400000;
      if (!Number.isFinite(date.getTime()) || date.getTime() >= startToday) return 'Aujourd’hui';
      if (date.getTime() >= startYesterday) return 'Hier';
      return 'Plus tôt';
    }

    function updateNavigationBadge(total) {
      const badge = document.querySelector('.nav-item[data-target="notifs"] .nav-badge');
      if (!badge) return;
      badge.textContent = total > 99 ? '99+' : String(total);
      badge.hidden = total < 1;
    }

    function renderLoading() {
      setPanel('<div class="activity-header"><div class="activity-heading"><h2 class="panel-title">Notifications</h2><p class="activity-subtitle">Vos messages non lus, réunis au même endroit.</p></div></div><div class="notif-loading" role="status"><div class="notif-loading-spinner"></div><p>Chargement de votre activité…</p></div>');
    }

    function renderError() {
      setPanel('<div class="activity-header"><div class="activity-heading"><h2 class="panel-title">Notifications</h2><p class="activity-subtitle">Impossible de récupérer votre activité pour le moment.</p></div></div><div class="notif-error" role="alert"><div class="notif-empty-icon">' + icon + '</div><h3>Connexion momentanément indisponible</h3><p>Vérifiez votre connexion, puis réessayez.</p><button class="notif-retry" type="button" data-notif-retry>Réessayer</button></div>');
    }

    function render() {
      const total = conversations.reduce((sum, user) => sum + Number(user.unread || 0), 0);
      updateNavigationBadge(total);
      const openConversations = conversations.filter(user => Number(user.unread) > 0 && user.last);
      const intro = `<div class="activity-header"><div class="activity-heading"><h2 class="panel-title">Notifications</h2><p class="activity-subtitle">Les nouveaux messages de votre communauté apparaissent ici.</p></div><button class="activity-mark-all" type="button" data-notif-mark-all ${openConversations.length ? '' : 'disabled'}>${checkIcon}<span>Tout marquer comme lu</span></button></div><div class="activity-summary"><span class="activity-summary-dot" aria-hidden="true"></span><strong>${total} message${total === 1 ? '' : 's'} non lu${total === 1 ? '' : 's'}</strong><span>dans ${openConversations.length} conversation${openConversations.length === 1 ? '' : 's'}</span></div>`;

      if (!openConversations.length) {
        setPanel(intro + '<div class="notif-empty"><div class="notif-empty-icon">' + icon + '</div><h3>Vous êtes à jour</h3><p>Les nouveaux messages non lus apparaîtront ici. Pour retrouver vos conversations, ouvrez Messages.</p></div>');
        return;
      }

      const groups = new Map();
      openConversations.forEach(user => {
        const key = groupLabel(user.last.created_at);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(user);
      });

      const content = document.createElement('div');
      ['Aujourd’hui', 'Hier', 'Plus tôt'].forEach(label => {
        const entries = groups.get(label);
        if (!entries || !entries.length) return;
        const group = document.createElement('section');
        group.className = 'activity-group';
        const title = document.createElement('h3');
        title.className = 'activity-group-title';
        title.textContent = label;
        group.appendChild(title);

        entries.sort((a, b) => Number(b.last.created_at) - Number(a.last.created_at));
        entries.forEach(user => {
          const card = document.createElement('article');
          card.className = 'notif-card unread';
          card.tabIndex = 0;
          card.setAttribute('role', 'link');
          card.setAttribute('aria-label', `${user.name}, ${user.unread} message${Number(user.unread) === 1 ? '' : 's'} non lu${Number(user.unread) === 1 ? '' : 's'}. Ouvrir la conversation.`);
          card.dataset.peerId = String(user.id);

          const avatarWrap = document.createElement('div');
          avatarWrap.className = 'notif-avatar-wrap';
          const avatar = document.createElement('div');
          avatar.className = 'notif-avatar';
          avatar.style.background = palettes[Math.abs(Number(user.id) || 0) % palettes.length];
          avatar.textContent = String(user.name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
          const badge = document.createElement('span');
          badge.className = 'notif-type-badge';
          badge.innerHTML = messageIcon;
          avatarWrap.append(avatar, badge);

          const body = document.createElement('div');
          body.className = 'notif-body';
          const text = document.createElement('div');
          text.className = 'notif-text';
          const author = document.createElement('strong');
          author.textContent = user.name || 'Membre Rally';
          text.append(author, document.createTextNode(' vous a envoyé un message'));
          const time = document.createElement('span');
          time.className = 'notif-time';
          time.textContent = relativeTime(user.last.created_at);
          const preview = document.createElement('div');
          preview.className = 'notif-preview';
          preview.textContent = user.last.body || 'Ouvrir la conversation pour répondre.';
          body.append(text, time, preview);

          const count = document.createElement('span');
          count.className = 'notif-unread-count';
          count.textContent = Number(user.unread) > 99 ? '99+' : String(user.unread);
          count.setAttribute('aria-label', `${user.unread} messages non lus`);
          const hint = document.createElement('span');
          hint.className = 'notif-open-hint';
          hint.textContent = 'Ouvrir';

          card.append(avatarWrap, body, count, hint);
          group.appendChild(card);
        });
        content.appendChild(group);
      });

      setPanel(intro);
      panel.appendChild(content);
    }

    async function refresh(showLoading) {
      if (busy) return;
      busy = true;
      if (showLoading) renderLoading();
      try {
        const users = await Api.get('/api/users');
        conversations = Array.isArray(users) ? users : [];
        render();
      } catch (error) {
        if (error.status === 401) {
          sessionStorage.removeItem('rally_session');
          window.location.href = 'index.html';
          return;
        }
        renderError();
      } finally {
        busy = false;
      }
    }

    async function openConversation(card) {
      const peer = Number(card.dataset.peerId);
      if (!Number.isSafeInteger(peer)) return;
      card.setAttribute('aria-busy', 'true');
      try {
        await Api.post('/api/read', { peer });
        window.location.href = 'chat.html?with=' + encodeURIComponent(peer);
      } catch (error) {
        card.removeAttribute('aria-busy');
        card.classList.add('notif-action-error');
      }
    }

    panel.addEventListener('click', async event => {
      if (event.target.closest('[data-notif-retry]')) {
        await refresh(true);
        return;
      }
      const card = event.target.closest('.notif-card[data-peer-id]');
      if (card) {
        await openConversation(card);
        return;
      }
      if (event.target.closest('[data-notif-mark-all]')) {
        const unread = conversations.filter(user => Number(user.unread) > 0);
        if (!unread.length) return;
        const button = panel.querySelector('[data-notif-mark-all]');
        if (button) { button.disabled = true; button.querySelector('span').textContent = 'Mise à jour…'; }
        const results = await Promise.allSettled(unread.map(user => Api.post('/api/read', { peer: Number(user.id) })));
        if (results.some(result => result.status === 'rejected')) {
          renderError();
          return;
        }
        await refresh(false);
      }
    });

    panel.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.notif-card[data-peer-id]')) {
        event.preventDefault();
        openConversation(event.target);
      }
    });

    document.querySelectorAll('.nav-item[data-target="notifs"]').forEach(button => {
      button.addEventListener('click', () => refresh(false));
    });

    renderLoading();
    refresh(false);
    window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh(false);
    }, 20000);
  }
});
