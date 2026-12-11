document.addEventListener('DOMContentLoaded', async () => {
  const msgNewBtn = document.getElementById('msgNewBtn');
  const aiPickerOverlay = document.getElementById('aiPickerOverlay');
  const aiPickerClose = document.getElementById('aiPickerClose');
  const aiPickerGrid = document.getElementById('aiPickerGrid');
  const aiPickerTabs = document.querySelectorAll('.ai-picker-tab');
  const aiPickerSearchInput = document.getElementById('aiPickerSearchInput');

  if (!msgNewBtn || !aiPickerOverlay) return;

  // --- CHARGEMENT DES CONTACTS HUMAINS ---
  let humanContacts = [];
  try {
    const users = await Api.get('/api/users');
    humanContacts = users.map(u => ({
      id: u.id,
      name: u.name || 'Utilisateur',
      initials: (u.name || 'U').substring(0, 2).toUpperCase(),
      lastMessageTime: u.last ? u.last.created_at : 0,
      hasChatted: !!u.last
    }));
    // Trier : ceux avec qui on a discuté en premier (les plus récents en haut)
    humanContacts.sort((a, b) => b.lastMessageTime - a.lastMessageTime);
  } catch (e) {
    console.error("Erreur chargement contacts", e);
  }

  // --- FAVORIS IA (LocalStorage) ---
  function getFavorites() {
    try { return JSON.parse(localStorage.getItem('rally_favorite_ais') || '[]'); }
    catch (e) { return []; }
  }

  let favorites = getFavorites();
  if (favorites.length === 0) {
    favorites = ['chatgpt', 'gemini', 'claude'];
    localStorage.setItem('rally_favorite_ais', JSON.stringify(favorites));
  }

  // --- COULEUR PASTEL POUR LES AVATARS ---
  function getAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return `hsl(${Math.abs(hash) % 360}, 65%, 88%)`;
  }

  // --- RENDU DU SÉLECTEUR ---
  let currentCategory = 'all';

  function renderPicker() {
    if (!aiPickerGrid || !window.AI_MODELS) return;
    aiPickerGrid.innerHTML = '';
    
    const searchVal = (aiPickerSearchInput?.value || '').toLowerCase().trim();

    // --- SECTION 1 : CONTACTS RÉCENTS (Humains) ---
    if (currentCategory === 'all' || currentCategory === 'human') {
      const filteredContacts = humanContacts.filter(c => 
        !searchVal || c.name.toLowerCase().includes(searchVal)
      );

      if (filteredContacts.length > 0) {
        const label = document.createElement('div');
        label.className = 'ai-picker-section-label';
        label.textContent = 'Récents';
        aiPickerGrid.appendChild(label);

        filteredContacts.forEach(contact => {
          const item = document.createElement('div');
          item.className = 'ai-picker-item';
          item.innerHTML = `
            <div class="ai-picker-avatar" style="background: ${getAvatarColor(contact.name)}; color: #111827; font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 14px;">
              ${Security.escapeHTML(contact.initials)}
            </div>
            <div class="ai-picker-info">
              <div class="ai-picker-name">${Security.escapeHTML(contact.name)}</div>
              <div class="ai-picker-desc">${contact.hasChatted ? 'Discussion récente' : 'Nouveau contact'}</div>
            </div>
            <svg class="ai-picker-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>
          `;
          item.addEventListener('click', () => {
            closePicker();
            window.location.href = 'chat.html?with=' + contact.id;
          });
          aiPickerGrid.appendChild(item);
        });
      }
    }

    // --- SECTION 2 : ASSISTANTS IA ---
    const matchingAIs = window.AI_MODELS.filter(m => {
      const matchesCat = currentCategory === 'all' || currentCategory === 'human' || m.category === currentCategory;
      const matchesSearch = !searchVal || 
        m.name.toLowerCase().includes(searchVal) || 
        m.company.toLowerCase().includes(searchVal) ||
        m.tagline.toLowerCase().includes(searchVal);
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
        item.innerHTML = `
          <div class="ai-picker-avatar"></div>
          <div class="ai-picker-info">
            <div class="ai-picker-name">${Security.escapeHTML(model.name)} <span class="ai-picker-badge">${Security.escapeHTML(model.badge)}</span></div>
            <div class="ai-picker-desc">${Security.escapeHTML(model.tagline)} · ${Security.escapeHTML(model.company)}</div>
          </div>
          <svg class="ai-picker-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>
        `;
        // image avec repli sur les initiales (pas de onerror inline : la CSP les bloque)
        const avBox = item.querySelector('.ai-picker-avatar');
        const img = document.createElement('img');
        img.alt = model.name;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;';
        img.addEventListener('error', () => { img.remove(); avBox.textContent = model.name.substring(0, 2); });
        img.src = 'images/ai-icons/' + model.icon + '.jpg';
        avBox.appendChild(img);
        item.addEventListener('click', () => {
          if (!favorites.includes(model.id)) {
            favorites.push(model.id);
            localStorage.setItem('rally_favorite_ais', JSON.stringify(favorites));
          }
          closePicker();
          window.location.href = 'chat.html?ai=' + model.id;
        });
        aiPickerGrid.appendChild(item);
      });
    }

    // --- AUCUN RÉSULTAT ---
    if (aiPickerGrid.children.length === 0) {
      aiPickerGrid.innerHTML = '<div class="ai-picker-empty">Aucun résultat</div>';
    }
  }

  // --- OUVERTURE / FERMETURE ---
  function openPicker() {
    aiPickerOverlay.classList.add('show');
    if (aiPickerSearchInput) aiPickerSearchInput.value = '';
    renderPicker();
    if ('vibrate' in navigator) navigator.vibrate(10);
  }

  function closePicker() {
    aiPickerOverlay.classList.remove('show');
    if ('vibrate' in navigator) navigator.vibrate(8);
  }

  // --- ÉVÉNEMENTS ---
  msgNewBtn.addEventListener('click', openPicker);
  if (aiPickerClose) aiPickerClose.addEventListener('click', closePicker);
  aiPickerOverlay.addEventListener('click', (e) => {
    if (e.target === aiPickerOverlay) closePicker();
  });

  // --- TABS ---
  if (aiPickerTabs) {
    aiPickerTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        aiPickerTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentCategory = tab.dataset.cat;
        renderPicker();
      });
    });
  }

  // --- RECHERCHE ---
  if (aiPickerSearchInput) {
    aiPickerSearchInput.addEventListener('input', renderPicker);
  }

  // --- FERMER AVEC ÉCHAP ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aiPickerOverlay.classList.contains('show')) closePicker();
  });
});
