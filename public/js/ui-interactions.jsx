document.addEventListener('DOMContentLoaded', () => {
  
  // --- 1. LIGHTBOX (Zoom images) ---
  const lightbox = document.getElementById('rally-lightbox');
  const lightboxImg = document.getElementById('rally-lightbox-img');
  
  if (lightbox && lightboxImg) {
    function openLightbox(src) {
      if (!src) return;
      lightboxImg.src = src;
      lightbox.style.display = 'flex';
      setTimeout(() => { lightbox.style.opacity = '1'; lightboxImg.style.transform = 'scale(1)'; }, 10);
    }
    function closeLightbox() {
      lightbox.style.opacity = '0'; lightboxImg.style.transform = 'scale(0.9)';
      setTimeout(() => { lightbox.style.display = 'none'; }, 300);
    }
    lightbox.addEventListener('click', closeLightbox);
    
    document.querySelectorAll('.image-cell, .photo-cell, .chat-img').forEach(el => {
      el.style.cursor = 'zoom-in';
      el.addEventListener('click', function(e) {
        e.stopPropagation();
        const bg = this.style.backgroundImage;
        if (bg && bg !== 'none') openLightbox(bg.slice(5, -2).replace(/['"]/g, ''));
      });
    });
  }

  // --- 2. PROFIL MODAL ---
  const profileOverlay = document.getElementById('rally-profile-modal');
  if (profileOverlay) {
    const closeProfile = () => { profileOverlay.style.display = 'none'; };
    document.getElementById('closeProfileBtn').addEventListener('click', closeProfile);
    document.getElementById('closeProfileHandle').addEventListener('click', closeProfile);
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
        
        document.getElementById('pm-name').textContent = name || 'Membre Rally';
        document.getElementById('pm-handle').textContent = '@' + (name || 'membre').toLowerCase().replace(/\s/g, '') + ' · Rally';
        document.getElementById('pm-avatar').textContent = avatarText || 'R';
        document.getElementById('pm-avatar').style.background = color;
        profileOverlay.style.display = 'flex';
      });
    });
  }

  // --- 3. POST DETAIL MODAL ---
  const postOverlay = document.getElementById('rally-post-modal');
  if (postOverlay) {
    const closePost = () => { postOverlay.style.display = 'none'; };
    document.getElementById('closePostBtn').addEventListener('click', closePost);
    document.getElementById('closePostHandle').addEventListener('click', closePost);
    postOverlay.addEventListener('click', (e) => { if(e.target === postOverlay) closePost(); });

    document.querySelectorAll('.post').forEach(el => {
      el.addEventListener('click', function(e) {
        if (e.target.closest('button, .image-cell, .photo-cell, .post-avatar, .post-author, .video-thumb, .voice-play, .music-play')) return;
        
        const header = this.querySelector('.post-header').cloneNode(true);
        const body = this.querySelector('.post-content')?.innerHTML || '';
        const stats = this.querySelector('.post-actions')?.innerHTML || '';
        
        document.getElementById('post-modal-header').innerHTML = header.innerHTML;
        document.getElementById('post-modal-body').innerHTML = body;
        document.getElementById('post-modal-stats').innerHTML = stats;
        document.getElementById('post-modal-comments').innerHTML = `
          <div class="comment-item"><div class="comment-avatar">MD</div><div class="comment-body"><span class="comment-author">Marc D.</span> Super intéressant, merci du partage !</div></div>
          <div class="comment-item"><div class="comment-avatar">LM</div><div class="comment-body"><span class="comment-author">Léa M.</span> Je suis totalement d'accord avec ça.</div></div>
        `;
        postOverlay.style.display = 'flex';
      });
    });
  }
});
