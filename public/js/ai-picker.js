document.addEventListener('DOMContentLoaded', () => {
  const msgNewBtn = document.getElementById('msgNewBtn');
  const aiPickerOverlay = document.getElementById('aiPickerOverlay');
  const aiPickerClose = document.getElementById('aiPickerClose');
  const aiPickerGrid = document.getElementById('aiPickerGrid');
  const aiPickerTabs = document.querySelectorAll('.ai-picker-tab');
  const aiPickerSearchInput = document.getElementById('aiPickerSearchInput');

  if (!msgNewBtn || !aiPickerOverlay) return;

  // --- FAVORIS (LocalStorage) ---
  function getFavorites() {
    try { return JSON.parse(localStorage.getItem('rally_favorite_ais') || '[]'); }
    catch (e) { return []; }
  }

  let favorites = getFavorites();
  if (favorites.length === 0) {
    favorites = ['chatgpt', 'gemini', 'claude'];
    localStorage.setItem('rally_favorite_ais', JSON.stringify(favorites));
  }

  // --- RENDU DU SÉLECTEUR ---
  let currentCategory = 'all';

  function renderPicker() {
    if (!aiPickerGrid || !window.AI_MODELS) return;
    aiPickerGrid.innerHTML = '';
    
    const searchVal = (aiPickerSearchInput?.value || '').toLowerCase().trim();

    // Section 1 : Contacts humains (si catégorie "all" ou "human")
    if (currentCategory === 'all' || currentCategory === 'human') {
      // Note : on n'a pas les vrais contacts ici, on affiche les IA favorites
      // Pour les contacts humains, ils sont dans la liste des messages
    }

    // Section 2 : IA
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
          <div class="ai-picker-avatar">
            <img src="images/ai-icons/${model.icon}.jpg" alt="${model.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" onerror="this.style.display='none';this.parentElement.innerText='${model.name.substring(0,2)}'">
          </div>
          <div class="ai-picker-info">
            <div class="ai-picker-name">${model.name} <span class="ai-picker-badge">${model.badge}</span></div>
            <div class="ai-picker-desc">${model.tagline} · ${model.company}</div>
          </div>
          <svg class="ai-picker-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 18 6-6-6-6"/></svg>
        `;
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
