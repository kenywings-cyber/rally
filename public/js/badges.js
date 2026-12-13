// Pastilles de la barre du bas (Messages, Notifs) et de la cloche.
(function () {
  function navBadge(target) {
    const nav = document.querySelector('.nav-item[data-target="' + target + '"]');
    if (!nav) return null;
    let b = nav.querySelector('.nav-badge');
    if (!b) { b = document.createElement('span'); b.className = 'nav-badge'; nav.appendChild(b); }
    return b;
  }
  function paint(el, n) {
    if (!el) return;
    if (n > 0) { el.textContent = n > 99 ? '99+' : String(n); el.style.display = 'flex'; }
    else { el.style.display = 'none'; }
  }
  window.RallyBadges = {
    setMessages: (n) => paint(navBadge('messages'), n),
    setNotifs: (n) => { paint(navBadge('notifs'), n); paint(document.getElementById('bellBadge'), n); }
  };

  document.addEventListener('DOMContentLoaded', () => {
    async function refreshMessages() {
      try {
        const users = await Api.get('/api/users');
        window.RallyBadges.setMessages(users.reduce((sum, u) => sum + (u.unread || 0), 0));
      } catch (e) { /* silencieux : on réessaiera au prochain événement */ }
    }
    refreshMessages();
    Realtime.on('message', refreshMessages);
    Realtime.on('read', refreshMessages);
    Realtime.on('open', refreshMessages);
  });
})();
