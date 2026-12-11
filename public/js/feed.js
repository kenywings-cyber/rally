document.addEventListener('DOMContentLoaded', () => {

  // ===== UTILITAIRES =====
  function getAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    return `hsl(${hue}, 65%, 88%)`;
  }

  function getAIIconSVG(iconName) {
    const icons = {
      chatgpt: 'images/ai-icons/chatgpt.jpg', gemini: 'images/ai-icons/gemini.jpg',
      claude: 'images/ai-icons/claude.jpg', deepseek: 'images/ai-icons/deepseek.jpg',
      cursor: 'images/ai-icons/cursor.jpg', dalle: 'images/ai-icons/dalle.jpg',
      midjourney: 'images/ai-icons/midjourney.jpg', flux: 'images/ai-icons/flux.jpg',
      stable: 'images/ai-icons/stable.jpg', sora: 'images/ai-icons/sora.jpg',
      runway: 'images/ai-icons/runway.jpg', veo: 'images/ai-icons/veo.jpg',
      elevenlabs: 'images/ai-icons/elevenlabs.jpg', suno: 'images/ai-icons/suno.jpg'
    };
    const url = icons[iconName] || icons.chatgpt;
    return '<img src="' + url + '" alt="' + iconName + '" loading="lazy" ' +
      'onerror="this.src=\'' + icons.chatgpt + '\'" ' +
      'style="width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;" />';
  }

  const aiPreviews = {
    chatgpt: 'Pret a vous aider sur tout sujet', gemini: 'Analyse texte, image et video',
    claude: 'Reflexion profonde a votre service', deepseek: 'Code, maths et raisonnement',
    cursor: 'Je code avec vous', dalle: 'Decrivez une image, je la genere',
    midjourney: 'Art haut de gamme', flux: 'Photorealisme et precision',
    stable: 'Open source, libre et puissant', sora: 'Je filme vos idees en video',
    runway: 'Video pro, montage et effets', veo: 'Videos HD cinematiques',
    elevenlabs: 'Voix naturelles et clonage vocal', suno: 'Je compose vos chansons'
  };

  // ===== FAVORIS IA =====
  function getFavoriteAIs() {
    try { return JSON.parse(localStorage.getItem('rally_favorite_ais') || '[]'); }
    catch (e) { return []; }
  }
  function saveFavoriteAIs(ids) {
    localStorage.setItem('rally_favorite_ais', JSON.stringify(ids));
  }

  let favorites = getFavoriteAIs();
  if (favorites.length === 0) {
    favorites = ['chatgpt', 'gemini', 'claude', 'deepseek'];
    saveFavoriteAIs(favorites);
  }

  // ===== DONNÉES =====
  let humanContacts = [];

  // ===== ÉLÉMENTS DOM =====
  const msgList = document.getElementById('msgList');
  const msgOnlineList = document.getElementById('msgOnlineList');

  // ===== RENDU : EN LIGNE =====
  function renderOnlineNow() {
    if (!msgOnlineList) return;
    msgOnlineList.innerHTML = '';

    humanContacts.filter(c => c.online).forEach(contact => {
      const item = document.createElement('div');
      item.className = 'msg-online-item';
      item.innerHTML = '<div class="msg-online-avatar" style="background:' + getAvatarColor(contact.name) + ';color:#111827;font-weight:700;">' +
        contact.initials + '</div><span class="msg-online-status"></span>';
      item.addEventListener('click', () => { window.location.href = 'chat.html?with=' + contact.id; });
      msgOnlineList.appendChild(item);
    });

    favorites.slice(0, 3).forEach(aiId => {
      const model = window.AI_MODELS ? window.AI_MODELS.find(m => m.id === aiId) : null;
      if (!model) return;
      const item = document.createElement('div');
      item.className = 'msg-online-item';
      item.innerHTML = '<div class="msg-online-avatar ai-avatar" style="background:' + model.color + '">' +
        getAIIconSVG(model.icon) + '</div><span class="msg-online-status"></span>';
      item.addEventListener('click', () => { window.location.href = 'chat.html?ai=' + model.id; });
      msgOnlineList.appendChild(item);
    });
  }

  // ===== RENDU : LISTE DES MESSAGES =====
  function renderMsgList() {
    if (!msgList) return;
    msgList.innerHTML = '';

    const allContacts = [];

    // Ajout des humains
    humanContacts.forEach(c => {
      allContacts.push({
        type: 'human', id: c.id, name: c.name, initials: c.initials,
        preview: c.preview, time: c.time, unread: c.unread, online: c.online,
        photo: c.photo, isGroup: c.isGroup, verified: c.verified
      });
    });

    // Ajout des IA favorites
    favorites.forEach(aiId => {
      const model = window.AI_MODELS ? window.AI_MODELS.find(m => m.id === aiId) : null;
      if (!model) return;
      allContacts.push({
        type: 'ai', id: model.id, name: model.name, model: model,
        preview: aiPreviews[model.id] || model.tagline, time: 'IA',
        unread: 0, online: true
      });
    });

    // Tri : non lus en premier
    allContacts.sort((a, b) => {
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return 0;
    });

    allContacts.forEach(contact => {
      const item = document.createElement('div');
      item.className = 'msg-item' + (contact.unread > 0 ? ' unread' : '');
      item.dataset.name = contact.name.toLowerCase();
      if (contact.type === 'ai') item.classList.add('ai-item');

      let avatarHTML;
      if (contact.type === 'ai') {
        avatarHTML = '<div class="msg-avatar-wrap"><div class="msg-avatar ai-avatar">' +
          getAIIconSVG(contact.model.icon) + '</div><span class="msg-avatar-status online"></span></div>';
      } else {
        const color = getAvatarColor(contact.name || 'U');
        avatarHTML = '<div class="msg-avatar-wrap"><div class="msg-avatar" style="background:' + color + ';color:#111827;font-weight:700;font-size:13px;">' +
          (contact.isGroup ? '👥' : contact.initials) + '</div></div>';
      }

      const verifiedHTML = contact.verified ? '<span class="msg-verified"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><path d="m5 12 5 5L20 7"/></svg></span>' : '';
      const unreadHTML = contact.unread > 0 ? '<span class="msg-unread-badge">' + contact.unread + '</span>' : '';

      item.innerHTML = avatarHTML +
        '<div class="msg-info">' +
          '<div class="msg-row-top"><div class="msg-name">' + contact.name + ' ' + verifiedHTML + '</div><span class="msg-time">' + contact.time + '</span></div>' +
          '<div class="msg-row-bottom"><div class="msg-preview">' + contact.preview + '</div>' + unreadHTML + '</div>' +
        '</div>';

      item.addEventListener('click', () => {
        if (contact.type === 'ai') window.location.href = 'chat.html?ai=' + contact.id;
        else window.location.href = 'chat.html?with=' + contact.id;
      });

      msgList.appendChild(item);
    });
  }

  // ===== CHARGEMENT DES CONTACTS =====
  async function loadContacts() {
    try {
      const users = await Api.get('/api/users');
      humanContacts = users.map(u => ({
        id: u.id,
        name: Security.escapeHTML(u.name),
        initials: Security.escapeHTML(u.name.trim().slice(0, 2).toUpperCase()),
        preview: u.last ? Security.escapeHTML(u.last.body.slice(0, 60)) : 'Dites bonjour',
        time: u.last ? new Date(u.last.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
        unread: u.unread,
        online: u.online,
        verified: false,
        photo: null
      }));
    } catch (e) {
      console.error("Erreur chargement contacts :", e);
    }
    renderOnlineNow();
    renderMsgList();
  }

  // ===== LIKES / COMMENT / SHARE =====
  document.querySelectorAll('[data-action="like"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const counter = btn.querySelector('.like-count');
      if (!counter) return;
      const liked = btn.classList.toggle('liked');
      let n = parseInt(counter.textContent.replace(/[^\d]/g, ''), 10) || 0;
      const isK = counter.textContent.includes('k');
      if (liked) n++; else n--;
      counter.textContent = isK ? (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n) : n.toLocaleString('fr-FR');
      btn.style.transform = 'scale(1.15)';
      setTimeout(() => { btn.style.transform = ''; }, 150);
      if ('vibrate' in navigator) navigator.vibrate(15);
    });
  });

  // ===== COMPOSER =====
  const composerInput = document.getElementById('composerInput');
  const publishBtn = document.getElementById('publishBtn');

  if (composerInput && publishBtn) {
    composerInput.addEventListener('input', () => {
      publishBtn.disabled = composerInput.value.trim().length === 0;
    });
    publishBtn.addEventListener('click', () => {
      const text = composerInput.value.trim();
      if (!text) return;
      const post = document.createElement('article');
      post.className = 'post';
      post.innerHTML = '<div class="post-header"><div class="post-avatar a1">' + document.getElementById('userAvatar').textContent + '</div>' +
        '<div class="post-info"><div class="post-author">Vous</div><div class="post-meta">@moi · à l\'instant</div></div></div>' +
        '<div class="post-content">' + Security.escapeHTML(text) + '</div>' +
        '<div class="post-actions"><button class="action-btn" data-action="like"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg><span class="like-count">0</span></button></div>';
      const firstPost = document.querySelector('.post');
      if (firstPost) firstPost.before(post);
      composerInput.value = '';
      publishBtn.disabled = true;
    });
  }

  // ===== SÉLECTEUR D'IA =====
  const msgNewBtn = document.getElementById('msgNewBtn');
  const aiPickerOverlay = document.getElementById('aiPickerOverlay');
  const aiPickerClose = document.getElementById('aiPickerClose');
  const aiPickerGrid = document.getElementById('aiPickerGrid');
  const aiPickerTabs = document.querySelectorAll('.ai-picker-tab');

  let currentAICategory = 'all';

  function renderAIPicker(category) {
    if (!aiPickerGrid || !window.AI_MODELS) return;
    aiPickerGrid.innerHTML = '';
    const searchVal = (document.getElementById('aiPickerSearchInput')?.value || '').toLowerCase().trim();

    if (category === 'all' || category === 'human') {
      const matchingHumans = humanContacts.filter(c => !searchVal || c.name.toLowerCase().includes(searchVal));
      if (matchingHumans.length > 0) {
        const label = document.createElement('div');
        label.className = 'ai-picker-section-label';
        label.textContent = 'Contacts';
        aiPickerGrid.appendChild(label);
        matchingHumans.forEach(contact => {
          const item = document.createElement('div');
          item.className = 'ai-picker-item';
          item.innerHTML = '<div class="ai-picker-avatar" style="background:' + getAvatarColor(contact.name) + ';color:#111827;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px;">' + contact.initials + '</div>' +
            '<div class="ai-picker-info"><div class="ai-picker-name">' + contact.name + '</div><div class="ai-picker-desc">' + contact.preview + '</div></div>';
          item.addEventListener('click', () => { closeAIPicker(); window.location.href = 'chat.html?with=' + contact.id; });
          aiPickerGrid.appendChild(item);
        });
      }
    }

    const matchingAIs = window.AI_MODELS.filter(m => {
      const matchesCat = category === 'all' || category === 'human' || m.category === category;
      const matchesSearch = !searchVal || m.name.toLowerCase().includes(searchVal) || m.company.toLowerCase().includes(searchVal) || m.tagline.toLowerCase().includes(searchVal);
      return matchesCat && matchesSearch;
    });

    if (matchingAIs.length > 0) {
      const label = document.createElement('div');
      label.className = 'ai-picker-section-label';
      label.textContent = 'Assistants IA';
      aiPickerGrid.appendChild(label);
      matchingAIs.forEach(model => {
        const item = document.createElement('div');
        item.className = 'ai-picker-item';
        item.innerHTML = '<div class="ai-picker-avatar">' + getAIIconSVG(model.icon) + '</div>' +
          '<div class="ai-picker-info"><div class="ai-picker-name">' + model.name + ' <span class="ai-picker-badge">' + model.badge + '</span></div><div class="ai-picker-desc">' + model.tagline + '</div></div>';
        item.addEventListener('click', () => { closeAIPicker(); window.location.href = 'chat.html?ai=' + model.id; });
        aiPickerGrid.appendChild(item);
      });
    }
  }

  function openAIPicker() {
    if (!aiPickerOverlay) return;
    aiPickerOverlay.classList.add('show');
    renderAIPicker(currentAICategory);
  }
  function closeAIPicker() {
    if (!aiPickerOverlay) return;
    aiPickerOverlay.classList.remove('show');
  }

  if (msgNewBtn) msgNewBtn.addEventListener('click', openAIPicker);
  if (aiPickerClose) aiPickerClose.addEventListener('click', closeAIPicker);
  if (aiPickerOverlay) aiPickerOverlay.addEventListener('click', e => { if (e.target === aiPickerOverlay) closeAIPicker(); });
  if (aiPickerTabs) aiPickerTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      aiPickerTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentAICategory = tab.dataset.cat;
      renderAIPicker(currentAICategory);
    });
  });

  // ===== NAVIGATION =====
  const navItems = document.querySelectorAll('.nav-item');
  const panels = document.querySelectorAll('.panel');

  navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      navItems.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      panels.forEach(p => { p.classList.toggle('active', p.dataset.panel === target); });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // ===== THÈME =====
  const darkToggle = document.getElementById('darkModeToggle');
  if (darkToggle) {
    const isDark = localStorage.getItem('rally_dark_mode') === 'true';
    darkToggle.checked = isDark;
    document.documentElement.classList.toggle('dark', isDark);
    darkToggle.addEventListener('change', () => {
      document.documentElement.classList.toggle('dark', darkToggle.checked);
      localStorage.setItem('rally_dark_mode', darkToggle.checked);
    });
  }

  // ===== LANCEMENT =====
  loadContacts();
  setInterval(loadContacts, 15000);

});
