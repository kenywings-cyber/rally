// Onglet Messages : conversations avec les membres + assistants IA.
document.addEventListener('DOMContentLoaded', async () => {
  const msgList = document.getElementById('msgList');
  const msgOnlineList = document.getElementById('msgOnlineList');
  if (!msgList) return;
  const esc = Security.escapeHTML;

  let humanContacts = [];

  function getAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return 'hsl(' + (Math.abs(hash) % 360) + ', 65%, 88%)';
  }

  async function loadContacts() {
    try {
      const users = await Api.get('/api/users');
      humanContacts = users.map((u) => ({
        id: u.id, name: u.name || 'Utilisateur',
        initials: Fmt.initials(u.name || 'U'),
        preview: u.last ? u.last.body : 'Nouvelle conversation',
        time: u.last ? Fmt.short(u.last.created_at) : '',
        unread: u.unread || 0, online: !!u.online, isAI: false,
        lastMessageTime: u.last ? u.last.created_at : 0
      }));
    } catch (e) { console.error(e); }
    renderOnlineNow();
    renderMsgList();
  }

  function renderOnlineNow() {
    if (!msgOnlineList) return;
    msgOnlineList.innerHTML = '';
    humanContacts.filter((c) => c.online).forEach((contact) => {
      const item = document.createElement('div');
      item.className = 'msg-online-item';
      item.innerHTML = '<div class="msg-online-avatar" style="background:' + getAvatarColor(contact.name) + '; color:#111827; font-weight:700;">' +
        esc(contact.initials) + '</div><span class="msg-online-status"></span>';
      item.addEventListener('click', () => { window.location.href = 'chat.html?with=' + contact.id; });
      msgOnlineList.appendChild(item);
    });
  }

  // Avatar d'un assistant IA : image, ou initiales si l'image ne charge pas (sans handler inline : la CSP les bloque)
  function aiAvatar(contact) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-avatar-wrap';
    const av = document.createElement('div');
    av.className = 'msg-avatar ai-avatar';
    av.style.background = contact.model.color;
    const img = document.createElement('img');
    img.alt = contact.name;
    img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
    img.addEventListener('error', () => { img.remove(); av.textContent = contact.initials; });
    img.src = 'images/ai-icons/' + contact.model.icon + '.jpg';
    av.appendChild(img);
    wrap.appendChild(av);
    return wrap;
  }

  function renderMsgList() {
    msgList.innerHTML = '';
    humanContacts.sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));

    let aiRecent = [];
    if (window.RallyConversations && window.AI_MODELS) {
      aiRecent = RallyConversations.getRecent().map((r) => {
        const model = window.AI_MODELS.find((m) => m.id === r.id);
        if (!model) return null;
        return {
          id: model.id, name: model.name, initials: model.name.substring(0, 2).toUpperCase(),
          preview: r.lastMessage || 'Nouvelle conversation', time: Fmt.short(r.lastTime),
          unread: 0, online: true, isAI: true, model: model
        };
      }).filter(Boolean);
    }
    if (aiRecent.length === 0 && window.AI_MODELS) {
      aiRecent = ['chatgpt', 'gemini', 'claude'].map((id) => {
        const model = window.AI_MODELS.find((m) => m.id === id);
        if (!model) return null;
        return {
          id: model.id, name: model.name, initials: model.name.substring(0, 2).toUpperCase(),
          preview: model.tagline, time: 'IA', unread: 0, online: true, isAI: true, model: model
        };
      }).filter(Boolean);
    }

    [...aiRecent, ...humanContacts].forEach((contact) => {
      const item = document.createElement('div');
      item.className = 'msg-item' + (contact.unread > 0 ? ' unread' : '');

      let avatarEl;
      if (contact.isAI) {
        avatarEl = aiAvatar(contact);
      } else {
        avatarEl = document.createElement('div');
        avatarEl.className = 'msg-avatar-wrap';
        avatarEl.innerHTML = '<div class="msg-avatar" style="background:' + getAvatarColor(contact.name) +
          '; color:#111827; font-weight:700; font-size:13px;">' + esc(contact.initials) + '</div>';
      }
      item.appendChild(avatarEl);

      const info = document.createElement('div');
      info.className = 'msg-info';
      info.innerHTML =
        '<div class="msg-row-top"><div class="msg-name">' + esc(contact.name) + '</div><span class="msg-time">' + esc(contact.time) + '</span></div>' +
        '<div class="msg-row-bottom"><div class="msg-preview">' + esc(contact.preview) + '</div>' +
        (contact.unread > 0 ? '<span class="msg-unread-badge">' + contact.unread + '</span>' : '') + '</div>';
      item.appendChild(info);

      item.addEventListener('click', () => {
        window.location.href = contact.isAI ? 'chat.html?ai=' + contact.id : 'chat.html?with=' + contact.id;
      });
      msgList.appendChild(item);
    });
  }

  await loadContacts();

  // Temps réel : nouveau message, lecture, ou connexion/déconnexion d'un membre
  Realtime.on('message', loadContacts);
  Realtime.on('read', loadContacts);
  Realtime.on('open', loadContacts);
  Realtime.on('presence', (d) => {
    const c = humanContacts.find((x) => x.id === d.id);
    if (c) { c.online = d.online; renderOnlineNow(); }
  });
});
