document.addEventListener('DOMContentLoaded', async () => {
  
  // --- 1. RÉCUPÉRATION DES VRAIS CONTACTS ---
  let humanContacts = [];
  let totalUnread = 0;
  
  try {
    const users = await Api.get('/api/users');
    humanContacts = users.map(u => ({
      id: u.id,
      name: u.name || 'Utilisateur',
      initials: (u.name || 'U').substring(0, 2).toUpperCase(),
      preview: u.last ? u.last.body : 'Nouvelle conversation',
      time: u.last ? new Date(u.last.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
      unread: u.unread || 0,
      online: u.online,
      isAI: false
    }));
    
    totalUnread = humanContacts.reduce((sum, c) => sum + c.unread, 0);
  } catch (e) {
    console.error("Erreur chargement contacts", e);
  }

  // --- 2. AJOUT DES IA (Modèles) ---
  const favoriteAIs = ['chatgpt', 'gemini', 'claude'];
  const aiContacts = favoriteAIs.map(id => {
    const model = window.AI_MODELS ? window.AI_MODELS.find(m => m.id === id) : null;
    if (!model) return null;
    return {
      id: model.id, name: model.name, initials: model.name.substring(0, 2).toUpperCase(),
      preview: model.tagline, time: 'IA', unread: 0, online: true, isAI: true, model: model
    };
  }).filter(Boolean);

  const allContacts = [...humanContacts, ...aiContacts];

  // --- 3. MISE À JOUR DU BADGE "MESSAGES" (APRÈS CHARGEMENT) ---
  const navBadge = document.querySelector('.nav-item[data-target="messages"] .nav-badge');
  if (navBadge) {
    if (totalUnread > 0) {
      navBadge.textContent = totalUnread > 99 ? '99+' : totalUnread;
      navBadge.style.display = 'flex';
    } else {
      navBadge.style.display = 'none';
    }
  }

  // --- 4. FONCTION COULEUR PASTEL ---
  function getAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return `hsl(${Math.abs(hash) % 360}, 65%, 88%)`;
  }

  // --- 5. AFFICHAGE DE LA LISTE DES MESSAGES ---
  const msgList = document.getElementById('msgList');
  const msgOnlineList = document.getElementById('msgOnlineList');

  function renderOnlineNow() {
    if (!msgOnlineList) return;
    msgOnlineList.innerHTML = '';
    humanContacts.filter(c => c.online).forEach(contact => {
      const item = document.createElement('div');
      item.className = 'msg-online-item';
      item.innerHTML = `
        <div class="msg-online-avatar" style="background: ${getAvatarColor(contact.name)}; color: #111827; font-weight: 700;">
          ${contact.initials}
        </div>
        <span class="msg-online-status"></span>
      `;
      item.addEventListener('click', () => { window.location.href = 'chat.html?with=' + contact.id; });
      msgOnlineList.appendChild(item);
    });
  }

  function renderMsgList() {
    if (!msgList) return;
    msgList.innerHTML = '';
    allContacts.sort((a, b) => {
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return a.name.localeCompare(b.name);
    });

    allContacts.forEach(contact => {
      const item = document.createElement('div');
      item.className = 'msg-item' + (contact.unread > 0 ? ' unread' : '');
      
      let avatarHTML;
      if (contact.isAI) {
        avatarHTML = `
          <div class="msg-avatar-wrap">
            <div class="msg-avatar ai-avatar" style="background: ${contact.model.color}">
              <img src="images/ai-icons/${contact.model.icon}.jpg" alt="${contact.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.style.display='none';this.parentElement.innerText='${contact.initials}'">
            </div>
          </div>
        `;
      } else {
        avatarHTML = `
          <div class="msg-avatar-wrap">
            <div class="msg-avatar" style="background: ${getAvatarColor(contact.name)}; color: #111827; font-weight: 700; font-size: 13px;">
              ${contact.initials}
            </div>
          </div>
        `;
      }

      const unreadHTML = contact.unread > 0 ? `<span class="msg-unread-badge">${contact.unread}</span>` : '';

      item.innerHTML = `
        ${avatarHTML}
        <div class="msg-info">
          <div class="msg-row-top">
            <div class="msg-name">${contact.name}</div>
            <span class="msg-time">${contact.time}</span>
          </div>
          <div class="msg-row-bottom">
            <div class="msg-preview">${contact.preview}</div>
            ${unreadHTML}
          </div>
        </div>
      `;

      item.addEventListener('click', () => {
        if (contact.isAI) window.location.href = 'chat.html?ai=' + contact.id;
        else window.location.href = 'chat.html?with=' + contact.id;
      });
      
      msgList.appendChild(item);
    });
  }

  renderOnlineNow();
  renderMsgList();
});
