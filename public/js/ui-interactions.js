document.addEventListener('DOMContentLoaded', () => {
  
  // --- LIGHTBOX ---
  const lightbox = document.createElement('div');
  lightbox.id = 'rally-lightbox';
  lightbox.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.85);backdrop-filter:blur(5px);z-index:9999;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity 0.3s ease;';
  const lightboxImg = document.createElement('img');
  lightboxImg.style.cssText = 'max-width:90%;max-height:85%;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,0.5);transform:scale(0.9);transition:transform 0.3s cubic-bezier(0.175,0.885,0.32,1.275);object-fit:contain;';
  lightbox.appendChild(lightboxImg);
  document.body.appendChild(lightbox);
  function openLightbox(src) { if (!src) return; lightboxImg.src = src; lightbox.style.opacity = '1'; lightbox.style.pointerEvents = 'auto'; lightboxImg.style.transform = 'scale(1)'; }
  function closeLightbox() { lightbox.style.opacity = '0'; lightbox.style.pointerEvents = 'none'; lightboxImg.style.transform = 'scale(0.9)'; }
  lightbox.addEventListener('click', closeLightbox);
  document.querySelectorAll('.image-cell, .photo-cell, .chat-img').forEach(el => {
    el.style.cursor = 'zoom-in';
    el.addEventListener('click', function(e) {
      e.stopPropagation();
      const bg = this.style.backgroundImage;
      if (bg && bg !== 'none') openLightbox(bg.slice(5, -2).replace(/['"]/g, ''));
    });
  });

  // --- PROFIL MODAL ---
  const profileOverlay = document.createElement('div');
  profileOverlay.className = 'profile-modal-overlay';
  profileOverlay.innerHTML = `
    <div class="profile-modal">
      <div class="profile-modal-handle" id="closeProfileHandle"></div>
      <div class="profile-header">
        <div class="profile-avatar-large" id="pm-avatar">SK</div>
        <h2 class="profile-name" id="pm-name">Sarah K.</h2>
        <p class="profile-handle" id="pm-handle">@sarahk · Design</p>
        <p class="profile-bio" id="pm-bio">Passionnée de design et de communauté. Toujours partante pour un rassemblement ⚡</p>
        <div class="profile-actions">
          <button class="profile-btn profile-btn-secondary" id="pm-close">Fermer</button>
          <button class="profile-btn profile-btn-primary" id="pm-message">Message</button>
        </div>
      </div>
    </div>
  `;
  profileOverlay.style.display = "none"; document.body.appendChild(profileOverlay);
  function openProfile(name, avatarText, color) {
    document.getElementById('pm-name').textContent = name || 'Membre Rally';
    document.getElementById('pm-handle').textContent = '@' + (name || 'membre').toLowerCase().replace(/\s/g, '') + ' · Rally';
    document.getElementById('pm-avatar').textContent = avatarText || (name ? name.substring(0,2).toUpperCase() : 'R');
    if (color) document.getElementById('pm-avatar').style.background = color;
    profileOverlay.classList.add('active');
  }
  function closeProfile() { profileOverlay.classList.remove('active'); }
  document.getElementById('closeProfileHandle').addEventListener('click', closeProfile);
  document.getElementById('pm-close').addEventListener('click', closeProfile);
  profileOverlay.addEventListener('click', (e) => { if(e.target === profileOverlay) closeProfile(); });
  document.querySelectorAll('.post-avatar, .creator-avatar, .post-author').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function(e) {
      e.stopPropagation();
      let name = this.textContent.trim();
      let avatarEl = this;
      if (this.classList.contains('post-author')) {
        avatarEl = this.closest('.post-header')?.querySelector('.post-avatar');
        name = name.replace('✓', '').trim();
      }
      const avatarText = avatarEl ? avatarEl.textContent.trim() : name.substring(0,2);
      const color = avatarEl ? getComputedStyle(avatarEl).backgroundColor : '';
      openProfile(name, avatarText, color);
    });
  });

  // --- POST DETAIL MODAL ---
  const postOverlay = document.createElement('div');
  postOverlay.className = 'post-modal-overlay';
  postOverlay.innerHTML = `
    <div class="post-modal">
      <div class="post-modal-handle" id="closePostHandle"></div>
      <div class="post-modal-content">
        <div class="post-modal-header" id="post-modal-header"></div>
        <div class="post-modal-body" id="post-modal-body"></div>
        <div class="post-modal-stats" id="post-modal-stats"></div>
        <div class="comments-section">
          <h4 style="font-size:14px; margin:0 0 12px;">Commentaires</h4>
          <div id="post-modal-comments"></div>
          <div class="comment-input-wrap">
            <input type="text" class="comment-input" placeholder="Écrire un commentaire..." />
            <button class="comment-send">↑</button>
          </div>
        </div>
      </div>
    </div>
  `;
  postOverlay.style.display = "none"; postOverlay.style.display = "none"; document.body.appendChild(postOverlay);

  function openPostModal(postEl) {
    const header = postEl.querySelector('.post-header').cloneNode(true);
    const body = postEl.querySelector('.post-content')?.innerHTML || '';
    const stats = postEl.querySelector('.post-actions')?.innerHTML || '';
    
    // Injecter le contenu
    document.getElementById('post-modal-header').innerHTML = header.innerHTML;
    document.getElementById('post-modal-body').innerHTML = body;
    document.getElementById('post-modal-stats').innerHTML = stats;
    
    // Ajouter des faux commentaires
    document.getElementById('post-modal-comments').innerHTML = `
      <div class="comment-item">
        <div class="comment-avatar">MD</div>
        <div class="comment-body"><span class="comment-author">Marc D.</span> Super intéressant, merci du partage !</div>
      </div>
      <div class="comment-item">
        <div class="comment-avatar">LM</div>
        <div class="comment-body"><span class="comment-author">Léa M.</span> Je suis totalement d'accord avec ça.</div>
      </div>
    `;

    postOverlay.classList.add('active');
  }

  function closePostModal() { postOverlay.classList.remove('active'); }
  
  document.getElementById('closePostHandle').addEventListener('click', closePostModal);
  postOverlay.addEventListener('click', (e) => { if(e.target === postOverlay) closePostModal(); });

  document.querySelectorAll('.post').forEach(el => {
    el.addEventListener('click', function(e) {
      if (e.target.closest('button, .image-cell, .photo-cell, .post-avatar, .post-author, .video-thumb, .voice-play, .music-play')) return;
      openPostModal(this);
    });
  });

});
