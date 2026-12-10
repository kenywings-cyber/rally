document.addEventListener('DOMContentLoaded', async () => {
  let me;
// Génère une couleur pastel unique basée sur le nom de l'utilisateur
function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 65%, 88%)`; // Couleur pastel douce
}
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

  const fullName = String(me.name || me.email || 'Membre Rally').trim();
  const initial = fullName.charAt(0).toUpperCase();
  const userAvatar = document.getElementById('userAvatar');
  const bigAvatar = document.getElementById('bigAvatar');
  const accountEmail = document.getElementById('accountEmail');
  const accountName = document.getElementById('accountName');
  if (userAvatar) userAvatar.textContent = initial;
  if (bigAvatar) bigAvatar.textContent = initial;
  if (accountName) accountName.textContent = fullName;
  if (accountEmail) accountEmail.textContent = me.email;

  document.querySelector('.logo')?.addEventListener('click', () => location.reload());

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    try { await Api.post('/api/logout'); } catch (e) {}
    sessionStorage.removeItem('rally_session');
    window.location.href = 'index.html';
  });

  initNotifications();
  initAccount(me);

  function initAccount(user) {
    const panel = document.querySelector('[data-panel="account"]');
    if (!panel) return;

    if (!document.querySelector('link[data-account-style]')) {
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = 'css/account.css';
      stylesheet.dataset.accountStyle = 'true';
      document.head.appendChild(stylesheet);
    }

    const name = String(user.name || 'Membre Rally').trim();
    const email = String(user.email || '');
    const initials = name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase();
    const accountId = Number.isSafeInteger(Number(user.id)) ? String(user.id) : '';
    const icon = {
      profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>',
      email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
      security: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg>',
      appearance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9c0-1.1-.9-2-2-2h-1a2 2 0 0 1-2-2c0-1.1-.9-2-2-2h-1a2 2 0 0 1-2-2Z"/><circle cx="7.5" cy="12.5" r=".8"/><circle cx="10" cy="7.5" r=".8"/></svg>'
    };

    panel.innerHTML = `
      <header class="account-page-header">
        <h2 class="panel-title">Compte</h2>
        <p class="account-page-subtitle">Gérez votre identité et les préférences de votre compte Rally.</p>
      </header>
      <div class="account-overview">
        <section class="account-identity-card" aria-label="Profil Rally">
          <div class="account-avatar" aria-hidden="true">${escapeHTML(initials || 'R')}</div>
          <div class="account-identity">
            <h3 class="account-name">${escapeHTML(name)}</h3>
            <p class="account-handle">${escapeHTML(email)}</p>
          </div>
        </section>
        <section class="account-status-card" aria-label="État du compte">
          <span class="account-card-label">Sécurité de session</span>
          <span class="account-session-status"><span class="account-session-dot" aria-hidden="true"></span>Session authentifiée</span>
          <span class="account-id">${accountId ? 'Identifiant membre · ' + escapeHTML(accountId) : 'Compte Rally actif'}</span>
        </section>
      </div>
      <section class="account-settings-card" aria-labelledby="account-settings-title">
        <div class="account-settings-heading">
          <h3 id="account-settings-title">Préférences et accès</h3>
          <p>Les informations ci-dessous proviennent de votre session actuelle.</p>
        </div>
        <div class="account-row">
          <span class="account-row-icon">${icon.profile}</span>
          <div class="account-row-content"><div class="account-row-title">Nom du compte</div><div class="account-row-sub">${escapeHTML(name)}</div></div>
          <span class="account-row-action" aria-label="Nom du compte">Profil</span>
        </div>
        <div class="account-row">
          <span class="account-row-icon">${icon.email}</span>
          <div class="account-row-content"><div class="account-row-title">Adresse e-mail</div><div class="account-row-sub">${escapeHTML(email)}</div></div>
          <span class="account-row-action" aria-label="Adresse e-mail">Connectée</span>
        </div>
        <div class="account-row">
          <span class="account-row-icon">${icon.security}</span>
          <div class="account-row-content"><div class="account-row-title">Connexion</div><div class="account-row-sub">Votre session est protégée par Rally.</div></div>
          <button class="account-row-action account-row-action-danger" id="accountLogoutBtn" type="button">Se déconnecter</button>
        </div>
        <div class="account-row">
          <span class="account-row-icon">${icon.appearance}</span>
          <div class="account-row-content"><div class="account-row-title">Mode sombre</div><div class="account-row-sub" id="accountThemeDescription">Choisissez une apparence pour Rally sur cet appareil.</div></div>
          <label class="account-theme-control"><input type="checkbox" id="accountDarkMode"/><span>Sombre</span></label>
        </div>
        <p class="account-feedback" id="accountFeedback" role="status" aria-live="polite"></p>
      </section>
      <p class="account-privacy-note">Rally n’affiche ici que les informations disponibles sur votre compte. Les statistiques et options non prises en charge ne sont pas simulées.</p>
    `;

    const themeToggle = panel.querySelector('#accountDarkMode');
    const themeDescription = panel.querySelector('#accountThemeDescription');
    const feedback = panel.querySelector('#accountFeedback');
    const autoTheme = localStorage.getItem('rally_auto_theme') === 'true';
    const storedTheme = localStorage.getItem('rally_dark_mode');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    themeToggle.checked = storedTheme === 'true' || (storedTheme !== 'false' && autoTheme && systemDark) || (storedTheme === null && !autoTheme && systemDark);
    themeDescription.textContent = autoTheme ? 'Le thème suit les préférences de votre appareil.' : 'Le choix est enregistré sur cet appareil.';

    themeToggle.addEventListener('change', () => {
      localStorage.setItem('rally_dark_mode', String(themeToggle.checked));
      localStorage.setItem('rally_auto_theme', 'false');
      document.documentElement.classList.toggle('dark', themeToggle.checked);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.content = themeToggle.checked ? '#080C11' : '#F6F7F9';
      themeDescription.textContent = 'Le choix est enregistré sur cet appareil.';
      feedback.textContent = 'Préférence d’apparence enregistrée.';
    });

    panel.querySelector('#accountLogoutBtn').addEventListener('click', async () => {
      const button = panel.querySelector('#accountLogoutBtn');
      button.disabled = true;
      button.textContent = 'Déconnexion…';
      try {
        await Api.post('/api/logout');
      } catch (error) {
        // La session peut avoir expiré côté serveur; dans tous les cas on efface son cache local.
      }
      sessionStorage.removeItem('rally_session');
      window.location.href = 'index.html';
    });
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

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
    const palettes = ['linear-gradient(135deg,#7954d8,#bb65cf)', 'linear-gradient(135deg,#087e8b,#41b3a3)', 'linear-gradient(135deg,#e07a36,#e4ae55)', 'linear-gradient(135deg,#3b6fd8,#48a6cc)'];
    let conversations = [];
    let busy = false;

    function setPanel(markup) { panel.innerHTML = markup; }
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
avatar.style.background = getAvatarColor(user.name || 'Rally');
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
      } finally { busy = false; }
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
      if (event.target.closest('[data-notif-retry]')) { await refresh(true); return; }
      const card = event.target.closest('.notif-card[data-peer-id]');
      if (card) { await openConversation(card); return; }
      if (event.target.closest('[data-notif-mark-all]')) {
        const unread = conversations.filter(user => Number(user.unread) > 0);
        if (!unread.length) return;
        const button = panel.querySelector('[data-notif-mark-all]');
        if (button) { button.disabled = true; button.querySelector('span').textContent = 'Mise à jour…'; }
        const results = await Promise.allSettled(unread.map(user => Api.post('/api/read', { peer: Number(user.id) })));
        if (results.some(result => result.status === 'rejected')) { renderError(); return; }
        await refresh(false);
      }
    });
    panel.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.notif-card[data-peer-id]')) {
        event.preventDefault();
        openConversation(event.target);
      }
    });
    document.querySelectorAll('.nav-item[data-target="notifs"]').forEach(button => button.addEventListener('click', () => refresh(false)));
    renderLoading();
    refresh(false);
    window.setInterval(() => { if (document.visibilityState === 'visible') refresh(false); }, 20000);
  }
});
