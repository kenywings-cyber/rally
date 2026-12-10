document.addEventListener('DOMContentLoaded', () => {

// Génère une couleur pastel unique basée sur le nom de l'utilisateur
function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 65%, 88%)`;
}

  /* ============================================================
     ===== LOGOS IA (images JPG du dossier images/ai-icons/) =====
     ============================================================ */
  function getAIIconSVG(iconName) {
  const icons = {
    chatgpt:     'images/ai-icons/chatgpt.jpg',
    gemini:      'images/ai-icons/gemini.jpg',
    claude:      'images/ai-icons/claude.jpg',
    deepseek:    'images/ai-icons/deepseek.jpg',
    cursor:      'images/ai-icons/cursor.jpg',
    dalle:       'images/ai-icons/dalle.jpg',
    midjourney:  'images/ai-icons/midjourney.jpg',
    flux:        'images/ai-icons/flux.jpg',
    stable:      'images/ai-icons/stable.jpg',
    sora:        'images/ai-icons/sora.jpg',
    runway:      'images/ai-icons/runway.jpg',
    veo:         'images/ai-icons/veo.jpg',
    elevenlabs:  'images/ai-icons/elevenlabs.jpg',
    suno:        'images/ai-icons/suno.jpg'
  };
  const url = icons[iconName] || icons.chatgpt;

  // Log pour vérifier quel iconName est demandé
  console.log('[AI Icon]', iconName, '→', url);

  return '<img src="' + url + '" alt="' + iconName + '" loading="lazy" ' +
    'onerror="console.error(\'Image IA manquante: ' + url + '\');this.src=\'' + icons.chatgpt + '\';" ' +
    'style="width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;" />';
}
  /* ============================================================
     ===== DONNÉES CONTACTS (humains avec photos + IA) =====
     ============================================================ */
  let humanContacts = [];

  const aiPreviews = {
    chatgpt: 'Pret a vous aider sur tout sujet',
    gemini: 'Je peux analyser texte, image et video',
    claude: 'Reflexion profonde a votre service',
    deepseek: 'Code, maths et raisonnement avance',
    cursor: 'Je code avec vous, pas a votre place',
    dalle: 'Decrivez une image, je la genere',
    midjourney: 'Art haut de gamme, pret a creer',
    flux: 'Photorealisme et precision extreme',
    stable: 'Open source, libre et puissant',
    sora: 'Je filme vos idees en video',
    runway: 'Video pro, montage et effets',
    veo: 'Videos HD cinematiques',
    elevenlabs: 'Voix naturelles et clonage vocal',
    suno: 'Je compose vos chansons'
  };

  // ===== Favoris IA (localStorage) =====
  function getFavoriteAIs() {
    try {
      return JSON.parse(localStorage.getItem('rally_favorite_ais') || '[]');
    } catch (e) { return []; }
  }
  function saveFavoriteAIs(ids) {
    localStorage.setItem('rally_favorite_ais', JSON.stringify(ids));
  }

  let favorites = getFavoriteAIs();
  if (favorites.length === 0) {
    favorites = ['chatgpt', 'gemini', 'claude', 'deepseek'];
    saveFavoriteAIs(favorites);
  }

  // ===== Éléments DOM =====
  const msgList = document.getElementById('msgList');
  const msgOnlineList = document.getElementById('msgOnlineList');

  /* ============================================================
     ===== RENDU : section "En ligne maintenant" =====
     ============================================================ */
  function renderOnlineNow() {
    if (!msgOnlineList) return;
    msgOnlineList.innerHTML = '';

    // Humains en ligne (avec photos)
    humanContacts.filter(function (c) { return c.online; }).forEach(function (contact) {
      const item = document.createElement('div');
      item.className = 'msg-online-item';

      let innerAvatar;
      if (contact.photo) {
        innerAvatar = '<img src="' + contact.photo + '" alt="' + contact.name + '" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" />' +
          '<span class="msg-avatar-fallback" style="display:none;">' + contact.initials + '</span>';
      } else {
        innerAvatar = contact.initials;
      }

      item.innerHTML = '<div class="msg-online-avatar" style="background: linear-gradient(135deg, var(--fuchsia), var(--violet))">' +
        innerAvatar +
        '</div><span class="msg-online-status"></span>';

      item.addEventListener('click', function () {
        window.location.href = 'chat.html?with=' + contact.id;
      });
      msgOnlineList.appendChild(item);
    });

    // IA favorites en ligne (avec JPG)
    favorites.slice(0, 3).forEach(function (aiId) {
      const model = window.AI_MODELS ? window.AI_MODELS.find(function (m) { return m.id === aiId; }) : null;
      if (!model) return;
      const item = document.createElement('div');
      item.className = 'msg-online-item';
      item.innerHTML = '<div class="msg-online-avatar ai-avatar" style="background: ' + model.color + '">' +
        getAIIconSVG(model.icon) +
        '</div><span class="msg-online-status"></span>';
      item.title = model.name;
      item.addEventListener('click', function () {
        window.location.href = 'chat.html?ai=' + model.id;
      });
      msgOnlineList.appendChild(item);
    });
  }

  /* ============================================================
     ===== RENDU : liste unifiée des messages =====
     ============================================================ */
  function renderMsgList() {
    if (!msgList) return;
    msgList.innerHTML = '';

    // Construit la liste unifiée
    const allContacts = [];

    // Ajoute les humains
    humanContacts.forEach(function (c) {
      allContacts.push({
        type: 'human',
        id: c.id,
        name: c.name,
        initials: c.initials,
        avatarClass: c.avatarClass,
        preview: c.preview,
        time: c.time,
        unread: c.unread,
        online: c.online,
        verified: c.verified,
        typing: c.typing,
        isGroup: c.isGroup,
        photo: c.photo
      });
    });

    // Ajoute les IA favorites
    favorites.forEach(function (aiId) {
      const model = window.AI_MODELS ? window.AI_MODELS.find(function (m) { return m.id === aiId; }) : null;
      if (!model) return;
      allContacts.push({
        type: 'ai',
        id: model.id,
        name: model.name,
        model: model,
        preview: aiPreviews[model.id] || model.tagline,
        time: 'IA',
        unread: 0,
        online: true
      });
    });

    // Tri : non lus en premier
    allContacts.sort(function (a, b) {
      if (a.unread > 0 && b.unread === 0) return -1;
      if (a.unread === 0 && b.unread > 0) return 1;
      return 0;
    });

    // Rendu
    allContacts.forEach(function (contact) {
      const item = document.createElement('div');
      item.className = 'msg-item' + (contact.unread > 0 ? ' unread' : '');
      item.dataset.name = contact.name.toLowerCase();
      if (contact.type === 'ai') item.classList.add('ai-item');

      let avatarHTML;
      if (contact.type === 'ai') {
        // IA : logo JPG de images/ai-icons/
        avatarHTML = '<div class="msg-avatar-wrap">' +
          '<div class="msg-avatar ai-avatar">' +
            getAIIconSVG(contact.model.icon) +
          '</div>' +
          '<span class="msg-avatar-status online"></span>' +
          '</div>';
      } else {
        // Humain : photo si dispo, sinon initiales
        let innerAvatar;
        if (contact.photo) {
          innerAvatar =
            '<img src="' + contact.photo + '" alt="' + contact.name + '" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" />' +
            '<span class="msg-avatar-fallback" style="display:none;">' +
              (contact.isGroup
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:#fff"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>'
                : contact.initials) +
            '</span>';
        } else {
          innerAvatar = contact.isGroup
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;color:#fff"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/></svg>'
            : contact.initials;
        }

        avatarHTML = '<div class="msg-avatar-wrap">' +
          '<div class="msg-avatar" style="background:' + getAvatarColor(contact.name || contact.initials) + ';color:#111827;font-weight:700;font-size:13px;">' +
            innerAvatar +
          '</div>' +
          (contact.online ? '' : '') +
          '</div>';
      }

      const verifiedHTML = contact.verified
        ? '<span class="msg-verified"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><path d="m5 12 5 5L20 7"/></svg></span>'
        : '';

      const previewHTML = contact.typing
        ? '<span class="msg-typing">En train d\'ecrire…</span>'
        : contact.preview;

      const unreadHTML = contact.unread > 0
        ? '<span class="msg-unread-badge">' + contact.unread + '</span>'
        : '';

      item.innerHTML = avatarHTML +
        '<div class="msg-info">' +
          '<div class="msg-row-top">' +
            '<div class="msg-name">' + contact.name + ' ' + verifiedHTML + '</div>' +
            '<span class="msg-time">' + contact.time + '</span>' +
          '</div>' +
          '<div class="msg-row-bottom">' +
            '<div class="msg-preview">' + previewHTML + '</div>' +
            unreadHTML +
          '</div>' +
        '</div>';

      item.addEventListener('click', function () {
        if (contact.type === 'ai') {
          window.location.href = 'chat.html?ai=' + contact.id;
        } else {
          window.location.href = 'chat.html?with=' + contact.id;
        }
      });

      msgList.appendChild(item);
    });
  }

  // Rendu initial
  renderOnlineNow();
  renderMsgList();

  /* ============================================================
     ===== NAVIGATION BOTTOM BAR =====
     ============================================================ */
  const navItems = document.querySelectorAll('.nav-item');
  const panels = document.querySelectorAll('.panel');
  const searchInput = document.querySelector('.search-box input');

  const SEARCH_PLACEHOLDERS = {
    home: 'Explorer Rally…',
    messages: 'Rechercher une conversation…',
    explore: 'Rechercher des tags, lieux, createurs…',
    notifs: 'Rechercher dans les notifications…',
    account: 'Rechercher dans les parametres…'
  };

  navItems.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const target = btn.dataset.target;
      navItems.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      panels.forEach(function (p) {
        p.classList.toggle('active', p.dataset.panel === target);
      });
      if (searchInput) {
        searchInput.value = '';
        searchInput.placeholder = SEARCH_PLACEHOLDERS[target] || 'Explorer Rally…';
      }
      applySearch('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  });

  /* ============================================================
     ===== LIKES / COMMENT / SHARE =====
     ============================================================ */
  document.querySelectorAll('[data-action="like"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const counter = btn.querySelector('.like-count');
      if (!counter) return;
      const liked = btn.classList.toggle('liked');
      let n = parseInt(counter.textContent.replace(/[^\d]/g, ''), 10) || 0;
      const isK = counter.textContent.includes('k');
      if (liked) n++; else n--;
      counter.textContent = isK
        ? (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n)
        : n.toLocaleString('fr-FR');
      btn.style.transform = 'scale(1.15)';
      setTimeout(function () { btn.style.transform = ''; }, 150);
      if ('vibrate' in navigator) navigator.vibrate(15);
    });
  });

  ['comment', 'share'].forEach(function (action) {
    document.querySelectorAll('[data-action="' + action + '"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.style.transform = 'scale(0.95)';
        setTimeout(function () { btn.style.transform = ''; }, 120);
      });
    });
  });

  /* ============================================================
     ===== COMPOSER =====
     ============================================================ */
  const composerInput = document.getElementById('composerInput');
  const publishBtn = document.getElementById('publishBtn');

  if (composerInput && publishBtn) {
    composerInput.addEventListener('input', function () {
      publishBtn.disabled = composerInput.value.trim().length === 0;
    });
    composerInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && composerInput.value.trim()) {
        e.preventDefault();
        publishBtn.click();
      }
    });
    publishBtn.addEventListener('click', function () {
      const text = composerInput.value.trim();
      if (!text) return;
      const safeText = Security.escapeHTML(text);
      const post = document.createElement('article');
      post.className = 'post';
      post.innerHTML = '<div class="post-header">' +
        '<div class="post-avatar a1">' + document.getElementById('userAvatar').textContent + '</div>' +
        '<div class="post-info"><div class="post-author">Vous</div><div class="post-meta">@moi · a l\'instant</div></div>' +
        '</div>' +
        '<div class="post-content">' + safeText + '</div>' +
        '<div class="post-actions">' +
        '<button class="action-btn" data-action="like"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg><span class="like-count">0</span></button>' +
        '<button class="action-btn" data-action="comment"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>0</button>' +
        '<button class="action-btn" data-action="share"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>0</button>' +
        '</div>';
      const firstPost = document.querySelector('.post');
      if (firstPost) firstPost.before(post);
      else document.querySelector('[data-panel="home"]').appendChild(post);
      composerInput.value = '';
      publishBtn.disabled = true;
      post.querySelector('[data-action="like"]').addEventListener('click', function (e) {
        const b = e.currentTarget;
        b.classList.toggle('liked');
        const c = b.querySelector('.like-count');
        c.textContent = b.classList.contains('liked') ? 1 : 0;
      });
      post.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if ('vibrate' in navigator) navigator.vibrate(20);
    });
  }

  /* ============================================================
     ===== STORIES =====
     ============================================================ */
  document.querySelectorAll('.story:not(.create)').forEach(function (story) {
    story.addEventListener('click', function () {
      story.style.transform = 'scale(0.95)';
      setTimeout(function () { story.style.transform = ''; }, 150);
    });
  });

  /* ============================================================
     ===== RECHERCHE UNIFIÉE =====
     ============================================================ */
  function applySearch(q) {
    q = q.toLowerCase().trim();

    document.querySelectorAll('.post').forEach(function (el) {
      el.style.display = !q || el.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
    });

    let visibleMsgs = 0;
    document.querySelectorAll('.msg-item').forEach(function (el) {
      const name = (el.dataset.name || '') + ' ' + el.textContent.toLowerCase();
      const match = !q || name.indexOf(q) !== -1;
      el.style.display = match ? '' : 'none';
      if (match) visibleMsgs++;
    });
    const msgEmpty = document.getElementById('msgEmpty');
    if (msgEmpty) msgEmpty.style.display = visibleMsgs === 0 && q ? 'block' : 'none';

    ['.trend-item', '.creator-card', '.event-item', '.sound-item', '.video-card', '.place-card'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        el.style.display = !q || el.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
      });
    });

    let visibleNotifs = 0;
    document.querySelectorAll('.notif-card').forEach(function (el) {
      const match = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
      el.style.display = match ? '' : 'none';
      if (match) visibleNotifs++;
    });
    document.querySelectorAll('.notif-group').forEach(function (group) {
      const visible = Array.prototype.some.call(group.querySelectorAll('.notif-card'), function (c) {
        return c.style.display !== 'none';
      });
      group.style.display = visible ? '' : 'none';
    });
    const notifEmpty = document.getElementById('notifEmpty');
    if (notifEmpty) notifEmpty.style.display = visibleNotifs === 0 && q ? 'block' : 'none';

    document.querySelectorAll('.account-row').forEach(function (el) {
      el.style.display = !q || el.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', function (e) {
      applySearch(e.target.value);
    });
  }

  /* ============================================================
     ===== NOTIFICATIONS =====
     ============================================================ */
  const notifCards = document.querySelectorAll('.notif-card');
  const notifFilters = document.querySelectorAll('.notif-filter');
  const notifMarkAll = document.getElementById('notifMarkAll');

  notifCards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.target.closest('.notif-action')) return;
      card.classList.remove('unread');
      card.classList.add('read');
      if ('vibrate' in navigator) navigator.vibrate(6);
    });
  });

  notifFilters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      notifFilters.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      document.querySelectorAll('.notif-group').forEach(function (group) {
        let visibleCount = 0;
        group.querySelectorAll('.notif-card').forEach(function (card) {
          const matches = filter === 'all' || card.dataset.type === filter;
          card.style.display = matches ? '' : 'none';
          if (matches) visibleCount++;
        });
        group.style.display = visibleCount > 0 ? '' : 'none';
      });
      if ('vibrate' in navigator) navigator.vibrate(8);
    });
  });

  if (notifMarkAll) {
    notifMarkAll.addEventListener('click', function () {
      document.querySelectorAll('.notif-card.unread').forEach(function (card) {
        card.classList.remove('unread');
        card.classList.add('read');
      });
      if ('vibrate' in navigator) navigator.vibrate(15);
    });
  }

  document.querySelectorAll('.follow-back').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const following = btn.classList.toggle('following');
      btn.textContent = following ? '✓ Abonne' : 'Suivre en retour';
      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  });

  document.querySelectorAll('.view-event').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if ('vibrate' in navigator) navigator.vibrate(8);
    });
  });

  /* ============================================================
     ===== PULL-TO-REFRESH =====
     ============================================================ */
  const ptrIndicator = document.getElementById('ptrIndicator');
  const ptrText = document.getElementById('ptrText');
  const ptrThreshold = 70;
  let ptrStartY = 0;
  let ptrPulling = false;
  let ptrDistance = 0;
  let ptrRefreshing = false;

  function isAtTop() { return window.scrollY <= 0; }

  function updatePullIndicator(distance) {
    if (!ptrIndicator) return;
    if (distance > 8) {
      ptrIndicator.classList.add('visible');
    } else {
      ptrIndicator.classList.remove('visible', 'pulling');
      ptrIndicator.style.height = '';
      if (ptrText) ptrText.textContent = 'Tirer pour actualiser';
      return;
    }
    const rotate = Math.min(distance * 4, 360);
    ptrIndicator.style.setProperty('--ptr-rotate', rotate + 'deg');
    if (distance >= ptrThreshold) {
      ptrIndicator.classList.add('pulling');
      if (ptrText) ptrText.textContent = 'Relacher pour actualiser';
    } else {
      ptrIndicator.classList.remove('pulling');
      if (ptrText) ptrText.textContent = 'Tirer pour actualiser';
    }
  }

  function triggerRefresh() {
    if (ptrRefreshing) return;
    ptrRefreshing = true;
    if (ptrIndicator) ptrIndicator.classList.add('refreshing');
    if (ptrIndicator) ptrIndicator.classList.remove('pulling');
    if (ptrText) ptrText.textContent = 'Actualisation…';
    if ('vibrate' in navigator) navigator.vibrate([10, 30, 10]);
    setTimeout(function () {
      if (ptrIndicator) ptrIndicator.classList.remove('refreshing', 'visible');
      if (ptrIndicator) ptrIndicator.style.height = '';
      if (ptrText) ptrText.textContent = 'Tirer pour actualiser';
      ptrRefreshing = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if ('vibrate' in navigator) navigator.vibrate(12);
    }, 900);
  }

  document.addEventListener('touchstart', function (e) {
    if (!isAtTop() || ptrRefreshing) return;
    ptrStartY = e.touches[0].clientY;
    ptrPulling = true;
    ptrDistance = 0;
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (!ptrPulling || ptrRefreshing) return;
    if (!isAtTop()) {
      ptrPulling = false;
      if (ptrIndicator) ptrIndicator.classList.remove('visible', 'pulling');
      return;
    }
    const delta = e.touches[0].clientY - ptrStartY;
    if (delta > 0) {
      ptrDistance = delta * 0.5;
      updatePullIndicator(ptrDistance);
    } else {
      ptrDistance = 0;
      updatePullIndicator(0);
    }
  }, { passive: true });

  document.addEventListener('touchend', function () {
    if (!ptrPulling || ptrRefreshing) return;
    ptrPulling = false;
    if (ptrDistance >= ptrThreshold) triggerRefresh();
    else if (ptrIndicator) ptrIndicator.classList.remove('visible', 'pulling');
    ptrDistance = 0;
  }, { passive: true });

  document.addEventListener('wheel', function (e) {
    if (!isAtTop() || ptrRefreshing) return;
    if (e.deltaY < 0) {
      ptrDistance = Math.min(ptrDistance + Math.abs(e.deltaY) * 0.5, 120);
      updatePullIndicator(ptrDistance);
      clearTimeout(window._ptrWheelTimeout);
      window._ptrWheelTimeout = setTimeout(function () {
        if (ptrDistance >= ptrThreshold && !ptrRefreshing) triggerRefresh();
        else if (ptrIndicator) ptrIndicator.classList.remove('visible', 'pulling');
        ptrDistance = 0;
      }, 200);
    }
  }, { passive: true });

  if (ptrIndicator) {
    ptrIndicator.addEventListener('click', function () {
      if (!ptrRefreshing) triggerRefresh();
    });
  }

  /* ============================================================
     ===== SONDAGE / MUSIQUE / VOCAL =====
     ============================================================ */
  document.querySelectorAll('.post-poll').forEach(function (poll) {
    let voted = false;
    poll.querySelectorAll('.poll-option').forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (voted) return;
        voted = true;
        poll.querySelectorAll('.poll-option').forEach(function (o) { o.classList.add('voted'); });
        if ('vibrate' in navigator) navigator.vibrate(10);
      });
    });
  });

  document.querySelectorAll('.music-play').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const playing = btn.classList.toggle('playing');
      btn.innerHTML = playing
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
      document.querySelectorAll('.music-play.playing').forEach(function (other) {
        if (other === btn) return;
        other.classList.remove('playing');
        other.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
      });
      if ('vibrate' in navigator) navigator.vibrate(8);
    });
  });

  document.querySelectorAll('.post-voice .voice-play').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      const voice = btn.closest('.post-voice');
      const wave = voice.querySelector('.voice-waveform');
      const durationEl = voice.querySelector('.voice-duration');
      const spans = wave.querySelectorAll('span');

      document.querySelectorAll('.post-voice .voice-play.playing').forEach(function (other) {
        if (other === btn) return;
        clearInterval(other._interval);
        other.classList.remove('playing');
        other.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
        other.closest('.post-voice').querySelector('.voice-waveform').classList.remove('animating');
      });

      if (btn.classList.contains('playing')) {
        clearInterval(btn._interval);
        btn.classList.remove('playing');
        btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
        wave.classList.remove('animating');
        return;
      }

      btn.classList.add('playing');
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
      wave.classList.add('animating');

      const total = parseInt(wave.dataset.duration || '10', 10);
      const start = Date.now();
      const count = spans.length;
      spans.forEach(function (s) { s.classList.remove('played'); });

      btn._interval = setInterval(function () {
        const elapsed = (Date.now() - start) / 1000;
        const progress = Math.min(elapsed / total, 1);
        const played = Math.floor(progress * count);
        spans.forEach(function (s, i) { s.classList.toggle('played', i < played); });
        if (durationEl) durationEl.textContent = '0:' + String(Math.min(Math.floor(elapsed), total)).padStart(2, '0');
        if (progress >= 1) {
          clearInterval(btn._interval);
          btn.classList.remove('playing');
          btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
          wave.classList.remove('animating');
          spans.forEach(function (s) { s.classList.add('played'); });
        }
      }, 100);

      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  });

  /* ============================================================
     ===== PAGINATION INFINIE =====
     ============================================================ */
  const feedLoader = document.getElementById('feedLoader');
  const feedEnd = document.getElementById('feedEnd');
  const feedContainer = document.querySelector('[data-panel="home"]');
  let isLoadingMore = false;
  let pageCount = 0;
  const MAX_PAGES = 3;

  function loadMorePosts() {
    if (isLoadingMore || pageCount >= MAX_PAGES) return;
    isLoadingMore = true;
    setTimeout(function () {
      const existingPosts = feedContainer ? feedContainer.querySelectorAll('.post') : [];
      if (existingPosts.length > 0) {
        const source = existingPosts[pageCount % existingPosts.length];
        const clone = source.cloneNode(true);
        clone.querySelectorAll('[data-action="like"]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const counter = btn.querySelector('.like-count');
            if (!counter) return;
            const liked = btn.classList.toggle('liked');
            let n = parseInt(counter.textContent.replace(/[^\d]/g, ''), 10) || 0;
            const isK = counter.textContent.includes('k');
            if (liked) n++; else n--;
            counter.textContent = isK
              ? (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n)
              : n.toLocaleString('fr-FR');
          });
        });
        clone.querySelectorAll('[data-action="comment"], [data-action="share"]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            btn.style.transform = 'scale(0.95)';
            setTimeout(function () { btn.style.transform = ''; }, 120);
          });
        });
        if (feedLoader) feedLoader.before(clone);
      }
      pageCount++;
      isLoadingMore = false;
      if (pageCount >= MAX_PAGES) {
        if (feedLoader) feedLoader.style.display = 'none';
        if (feedEnd) feedEnd.style.display = 'block';
      }
      if ('vibrate' in navigator) navigator.vibrate(8);
    }, 1000);
  }

  if (feedLoader && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) loadMorePosts();
      });
    }, { rootMargin: '200px' });
    observer.observe(feedLoader);
  }

  /* ============================================================
     ===== MODE SOMBRE / THÈME =====
     ============================================================ */
  const darkToggle = document.getElementById('darkModeToggle');
  const autoToggle = document.getElementById('autoThemeToggle');
  const themeSubtitle = document.getElementById('themeSubtitle');
  const rootEl = document.documentElement;
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  let savedDark = localStorage.getItem('rally_dark_mode');
  let savedAuto = localStorage.getItem('rally_auto_theme') === 'true';

  function applyTheme(isDark) {
    rootEl.classList.toggle('dark', isDark);
    if (darkToggle) darkToggle.checked = isDark;
    if (themeSubtitle) {
      themeSubtitle.textContent = isDark ? 'Active · Theme sombre' : 'Desactive · Theme clair actif';
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0F0A1A' : '#FF007F');
  }

  function getSystemTheme() { return mediaQuery.matches; }
  function resolveTheme() {
    if (savedAuto) return getSystemTheme();
    if (savedDark === 'true') return true;
    if (savedDark === 'false') return false;
    return getSystemTheme();
  }

  applyTheme(resolveTheme());
  if (autoToggle) autoToggle.checked = savedAuto;

  if (darkToggle) {
    darkToggle.addEventListener('change', function () {
      savedDark = this.checked ? 'true' : 'false';
      localStorage.setItem('rally_dark_mode', savedDark);
      if (this.checked && savedAuto) {
        savedAuto = false;
        localStorage.setItem('rally_auto_theme', 'false');
        if (autoToggle) autoToggle.checked = false;
      }
      applyTheme(this.checked);
      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  }

  if (autoToggle) {
    autoToggle.addEventListener('change', function () {
      savedAuto = this.checked;
      localStorage.setItem('rally_auto_theme', savedAuto);
      applyTheme(resolveTheme());
      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  }

  mediaQuery.addEventListener('change', function () {
    if (savedAuto) applyTheme(getSystemTheme());
  });

  /* ============================================================
     ===== SÉLECTEUR D'IA (bouton +) =====
     ============================================================ */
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

    // Section 1 : Contacts humains (seulement si tab = 'all' ou 'human')
    if (category === 'all' || category === 'human') {
      const matchingHumans = humanContacts.filter(function (c) {
        return !searchVal || c.name.toLowerCase().indexOf(searchVal) !== -1;
      });

      if (matchingHumans.length > 0) {
        const label = document.createElement('div');
        label.className = 'ai-picker-section-label';
        label.textContent = 'Contacts';
        aiPickerGrid.appendChild(label);

        matchingHumans.forEach(function (contact) {
          const item = document.createElement('div');
          item.className = 'ai-picker-item';

          let avatarHTML;
          if (contact.photo) {
            avatarHTML = '<div class="ai-picker-avatar" style="background: linear-gradient(135deg, var(--fuchsia), var(--violet));">' +
              '<img src="' + contact.photo + '" alt="' + contact.name + '" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\';" />' +
              '<span class="msg-avatar-fallback" style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-weight:800;color:#fff;">' + contact.initials + '</span>' +
            '</div>';
          } else {
            avatarHTML = '<div class="ai-picker-avatar" style="background: linear-gradient(135deg, var(--fuchsia), var(--violet));">' +
              contact.initials +
            '</div>';
          }

          item.innerHTML = avatarHTML +
            '<div class="ai-picker-info">' +
              '<div class="ai-picker-name">' + contact.name + '</div>' +
              '<div class="ai-picker-desc">' + (contact.preview || 'Disponible') + '</div>' +
            '</div>' +
            '<svg class="ai-picker-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>';
          item.addEventListener('click', function () {
            closeAIPicker();
            window.location.href = 'chat.html?with=' + contact.id;
          });
          aiPickerGrid.appendChild(item);
        });
      }
    }

    // Section 2 : IA (filtrées par catégorie + recherche)
    const matchingAIs = window.AI_MODELS.filter(function (m) {
      const matchesCat = category === 'all' || category === 'human' || m.category === category;
      const matchesSearch = !searchVal ||
        m.name.toLowerCase().indexOf(searchVal) !== -1 ||
        m.company.toLowerCase().indexOf(searchVal) !== -1 ||
        m.tagline.toLowerCase().indexOf(searchVal) !== -1;
      return matchesCat && matchesSearch;
    });

    if (matchingAIs.length > 0) {
      const label = document.createElement('div');
      label.className = 'ai-picker-section-label';
      label.textContent = category === 'human' ? 'IA populaires' : 'Assistants IA';
      aiPickerGrid.appendChild(label);

      matchingAIs.forEach(function (model) {
        const isFav = favorites.indexOf(model.id) !== -1;
        const item = document.createElement('div');
        item.className = 'ai-picker-item';
        item.innerHTML =
          '<div class="ai-picker-avatar">' +
            getAIIconSVG(model.icon) +
          '</div>' +
          '<div class="ai-picker-info">' +
            '<div class="ai-picker-name">' + model.name +
              ' <span class="ai-picker-badge">' + model.badge + '</span>' +
            '</div>' +
            '<div class="ai-picker-desc">' + model.tagline + ' · ' + model.company + '</div>' +
          '</div>' +
          '<svg class="ai-picker-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>';

        item.addEventListener('click', function () {
          if (favorites.indexOf(model.id) === -1) {
            favorites.push(model.id);
            saveFavoriteAIs(favorites);
            renderMsgList();
            renderOnlineNow();
          }
          closeAIPicker();
          window.location.href = 'chat.html?ai=' + model.id;
        });
        aiPickerGrid.appendChild(item);
      });
    }

    // Aucun résultat
    if (aiPickerGrid.children.length === 0) {
      aiPickerGrid.innerHTML = '<div class="ai-picker-empty">Aucun résultat</div>';
    }
  }

  // Recherche dans le modal
  const aiPickerSearchInput = document.getElementById('aiPickerSearchInput');
  if (aiPickerSearchInput) {
    aiPickerSearchInput.addEventListener('input', function () {
      renderAIPicker(currentAICategory);
    });
  }

  /* ============================================================
     ===== OUVERTURE / FERMETURE DU MODAL =====
     ============================================================ */
  function openAIPicker() {
    if (!aiPickerOverlay) return;
    aiPickerOverlay.classList.add('show');
    const searchEl = document.getElementById('aiPickerSearchInput');
    if (searchEl) searchEl.value = '';
    renderAIPicker(currentAICategory);
    if ('vibrate' in navigator) navigator.vibrate(10);
  }

  function closeAIPicker() {
    if (!aiPickerOverlay) return;
    aiPickerOverlay.classList.remove('show');
    if ('vibrate' in navigator) navigator.vibrate(8);
  }

  if (msgNewBtn) msgNewBtn.addEventListener('click', openAIPicker);
  if (aiPickerClose) aiPickerClose.addEventListener('click', closeAIPicker);
  if (aiPickerOverlay) {
    aiPickerOverlay.addEventListener('click', function (e) {
      if (e.target === aiPickerOverlay) closeAIPicker();
    });
  }

  // Tab switching
  if (aiPickerTabs) {
    aiPickerTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        aiPickerTabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        currentAICategory = tab.dataset.cat;
        renderAIPicker(currentAICategory);
      });
    });
  }

  // Fermer avec Échap
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aiPickerOverlay && aiPickerOverlay.classList.contains('show')) {
      closeAIPicker();
    }
  });

  /* ============================================================
     ===== VÉRIFICATION CSRF =====
     ============================================================ */
  function fmtTs(ts) {
    const d = new Date(ts), now = new Date();
    return d.toDateString() === now.toDateString()
      ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  }

  async function loadContacts() {
    try {
      const users = await Api.get('/api/users');
      humanContacts = users.map(function (u) {
        return {
          id: u.id,
          name: Security.escapeHTML(u.name),
          initials: Security.escapeHTML(u.name.trim().slice(0, 2).toUpperCase()),
          avatarClass: 'a' + ((u.id % 4) + 1),
          preview: u.last ? Security.escapeHTML(u.last.body.slice(0, 60)) : 'Dites bonjour',
          time: u.last ? fmtTs(u.last.created_at) : '',
          unread: u.unread,
          online: u.online,
          verified: false,
          photo: null
        };
      });
    } catch (e) {}
    renderOnlineNow();
    renderMsgList();
  }
  loadContacts();
  setInterval(loadContacts, 15000);
});
