// Onglet Notifications : vraies notifications du serveur (likes, commentaires).
document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('notifContainer');
  if (!container) return;
  const emptyState = document.getElementById('notifEmpty');
  const filters = document.querySelectorAll('.notif-filter');
  const markAllBtn = document.getElementById('notifMarkAll');
  const esc = Security.escapeHTML;

  let items = [];
  let filter = 'all';

  const ICONS = {
    like: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  };
  const TEXT = { like: 'a aimé votre publication', comment: 'a commenté votre publication' };

  async function load() {
    try {
      const d = await Api.get('/api/notifications');
      items = d.items;
      render();
      if (window.RallyBadges) window.RallyBadges.setNotifs(d.unread);
    } catch (e) {
      container.innerHTML = '<div class="notif-error"><h3>Notifications indisponibles</h3><p>Vérifiez votre connexion puis réessayez.</p><button class="notif-retry" id="notifRetry">Réessayer</button></div>';
      document.getElementById('notifRetry').addEventListener('click', load);
    }
  }

  function render() {
    const shown = items.filter((n) => filter === 'all' || n.type === filter);
    if (!shown.length) {
      container.innerHTML = '';
      if (emptyState) { emptyState.style.display = 'block'; container.appendChild(emptyState); }
      return;
    }
    if (emptyState) emptyState.style.display = 'none';
    const fresh = shown.filter((n) => !n.read), old = shown.filter((n) => n.read);
    const group = (title, list) => !list.length ? '' :
      '<div class="activity-group"><div class="activity-group-title">' + title + '</div>' +
      list.map(card).join('') + '</div>';
    container.innerHTML = group('Nouveau', fresh) + group('Plus tôt', old);
  }

  function card(n) {
    return '<div class="notif-card' + (n.read ? '' : ' unread') + '" data-id="' + n.id + '" tabindex="0" role="button">' +
      '<div class="notif-avatar-wrap">' +
        '<div class="notif-avatar ' + Fmt.colorClass(n.actor.id) + '" style="background:var(--accent,#E5287A)">' + esc(Fmt.initials(n.actor.name)) + '</div>' +
        '<span class="notif-type-badge">' + (ICONS[n.type] || '') + '</span>' +
      '</div>' +
      '<div class="notif-body">' +
        '<div class="notif-text"><strong>' + esc(n.actor.name) + '</strong> ' + (TEXT[n.type] || 'a interagi avec vous') + '</div>' +
        (n.preview ? '<div class="notif-preview">' + esc(n.preview) + '</div>' : '') +
        '<span class="notif-time">' + esc(Fmt.ago(n.created_at)) + '</span>' +
      '</div>' +
    '</div>';
  }

  async function open(id) {
    const n = items.find((x) => x.id === id);
    if (!n) return;
    if (!n.read) {
      n.read = true;
      render();
      updateBadge();
      Api.post('/api/notifications/read', { id }).catch(() => {});
    }
    const home = document.querySelector('.nav-item[data-target="home"]');
    if (home) home.click();
  }

  container.addEventListener('click', (e) => {
    const c = e.target.closest('.notif-card'); if (c) open(Number(c.dataset.id));
  });
  container.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const c = e.target.closest('.notif-card'); if (c) open(Number(c.dataset.id));
  });

  filters.forEach((btn) => btn.addEventListener('click', () => {
    filters.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.filter || 'all';
    render();
  }));

  if (markAllBtn) markAllBtn.addEventListener('click', async () => {
    if (!items.some((n) => !n.read)) return;
    items.forEach((n) => { n.read = true; });
    render(); updateBadge();
    try { await Api.post('/api/notifications/read', { all: true }); } catch (e) { load(); }
  });

  function updateBadge() {
    if (window.RallyBadges) window.RallyBadges.setNotifs(items.filter((n) => !n.read).length);
  }

  // Cloche du haut = onglet Notifs
  const bell = document.getElementById('bellBtn');
  if (bell) bell.addEventListener('click', () => {
    const t = document.querySelector('.nav-item[data-target="notifs"]'); if (t) t.click();
  });

  // Temps réel : une nouvelle notification arrive -> on recharge la liste
  Realtime.on('notification', load);
  Realtime.on('open', load);

  await load();
});
