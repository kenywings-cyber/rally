// Lightbox, fiche profil et fenêtre de détail d'un post.
// Tout passe par la délégation d'événements : ça marche aussi pour les posts ajoutés après le chargement.
// Image externe qui ne charge pas -> avatar local neutre
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.tagName === 'IMG' && !t.dataset.fb && /^https?:\/\//.test(t.getAttribute('src') || '')) {
    t.dataset.fb = '1';
    t.src = '/images/demo/avatar.svg';
  }
}, true);

document.addEventListener('DOMContentLoaded', () => {
  const esc = (s) => Security.escapeHTML(s);

  /* ----- Lightbox photo ----- */
  const lightbox = document.getElementById('rally-lightbox');
  const lightboxImg = document.getElementById('rally-lightbox-img');
  if (lightbox && lightboxImg) {
    const openLightbox = (src) => {
      if (!src) return;
      lightboxImg.src = src;
      lightbox.style.display = 'flex';
      setTimeout(() => { lightbox.style.opacity = '1'; lightboxImg.style.transform = 'scale(1)'; }, 10);
    };
    const closeLightbox = () => {
      lightbox.style.opacity = '0'; lightboxImg.style.transform = 'scale(0.9)';
      setTimeout(() => { lightbox.style.display = 'none'; }, 300);
    };
    lightbox.addEventListener('click', closeLightbox);
    document.addEventListener('click', (e) => {
      const el = e.target.closest('.image-cell, .photo-cell, .chat-img, .post-image');
      if (!el) return;
      e.stopPropagation();
      if (el.dataset.src) return openLightbox(el.dataset.src);
      const bg = el.style.backgroundImage;
      if (bg && bg !== 'none') openLightbox(bg.slice(5, -2).replace(/['"]/g, ''));
    });
  }

  /* ----- Fiche profil ----- */
  const profileOverlay = document.getElementById('rally-profile-modal');
  if (profileOverlay) {
    const closeProfile = () => { profileOverlay.style.display = 'none'; };
    document.getElementById('closeProfileBtn').addEventListener('click', closeProfile);
    document.getElementById('closeProfileHandle').addEventListener('click', closeProfile);
    profileOverlay.addEventListener('click', (e) => { if (e.target === profileOverlay) closeProfile(); });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('.post-avatar, .creator-avatar, .post-author');
      if (!el || el.closest('#rally-post-modal') || el.closest('.composer')) return;
      e.stopPropagation();
      let name = el.textContent.trim();
      let avatarEl = el;
      if (el.classList.contains('post-author')) {
        avatarEl = el.closest('.post-header')?.querySelector('.post-avatar');
        name = name.replace('✓', '').trim();
      }
      const avatarText = avatarEl ? avatarEl.textContent.trim() : name.substring(0, 2);
      const color = avatarEl ? getComputedStyle(avatarEl).backgroundColor : '';
      document.getElementById('pm-name').textContent = name || 'Membre Rally';
      document.getElementById('pm-handle').textContent = '@' + (name || 'membre').toLowerCase().replace(/[^a-z0-9]/g, '') + ' · Rally';
      document.getElementById('pm-avatar').textContent = avatarText || 'R';
      document.getElementById('pm-avatar').style.background = color;
      profileOverlay.style.display = 'flex';
    });
  }

  /* ----- Détail d'un post + commentaires ----- */
  const postOverlay = document.getElementById('rally-post-modal');
  if (postOverlay) {
    const commentsEl = document.getElementById('post-modal-comments');
    const cInput = document.getElementById('postCommentInput');
    const cSend = document.getElementById('postCommentSend');
    let currentPostEl = null;

    const closePost = () => { if (window.RallyStopMedia) window.RallyStopMedia(); postOverlay.style.display = 'none'; currentPostEl = null; };
    document.getElementById('closePostBtn').addEventListener('click', closePost);
    document.getElementById('closePostHandle').addEventListener('click', closePost);
    postOverlay.addEventListener('click', (e) => { if (e.target === postOverlay) closePost(); });

    const commentHTML = (name, body) =>
      '<div class="comment-item"><div class="comment-avatar">' + esc(Fmt.initials(name)) + '</div>' +
      '<div class="comment-body"><span class="comment-author">' + esc(name) + '</span> ' + esc(body) + '</div></div>';

    async function openPost(postEl, focusComment) {
      currentPostEl = postEl;
      const header = postEl.querySelector('.post-header').cloneNode(true);
      document.getElementById('post-modal-header').innerHTML = header.innerHTML;
      const modalBody = document.getElementById('post-modal-body');
      modalBody.innerHTML = postEl.querySelector('.post-content')?.innerHTML || '';
      const pic = postEl.querySelector('.post-image, .post-video, .post-audio');
      if (pic) { const c = pic.cloneNode(true); c.classList.remove('playing'); const f = c.querySelector('iframe'); if (f) f.remove(); modalBody.appendChild(c); }
      document.getElementById('post-modal-stats').innerHTML = postEl.querySelector('.post-actions')?.innerHTML || '';
      const id = postEl.dataset.postId;
      if (id) {
        commentsEl.innerHTML = '<div style="color:#6B7280;font-size:13px">Chargement…</div>';
        postOverlay.style.display = 'flex';
        try {
          const list = await Api.get('/api/posts/' + id + '/comments');
          if (currentPostEl !== postEl) return;
          commentsEl.innerHTML = list.length
            ? list.map((c) => commentHTML(c.author.name, c.body)).join('')
            : '<div style="color:#6B7280;font-size:13px">Aucun commentaire. Soyez le premier.</div>';
        } catch (e) {
          commentsEl.innerHTML = '<div style="color:#B42318;font-size:13px">Impossible de charger les commentaires.</div>';
        }
      } else {
        // post de démonstration
        commentsEl.innerHTML =
          commentHTML('Marc D.', 'Super intéressant, merci du partage !') +
          commentHTML('Léa M.', "Je suis totalement d'accord avec ça.");
        postOverlay.style.display = 'flex';
      }
      if (focusComment && cInput) cInput.focus();
    }

    // Clic sur un post (hors boutons/médias) ou sur le bouton commentaire
    document.addEventListener('click', (e) => {
      const post = e.target.closest('.post');
      if (!post || post.closest('#rally-post-modal')) return;
      const commentBtn = e.target.closest('[data-action="comment"]');
      if (!commentBtn && e.target.closest('button, iframe, .post-video, .post-audio, .image-cell, .photo-cell, .post-image, .post-avatar, .post-author, .video-thumb, .voice-play, .music-play')) return;
      openPost(post, !!commentBtn);
    });

    async function sendComment() {
      const text = cInput.value.trim();
      if (!text || !currentPostEl) return;
      const id = currentPostEl.dataset.postId;
      const me = window.RallyMe || { name: 'Moi' };
      cSend.disabled = true;
      try {
        if (id) {
          const c = await Api.post('/api/posts/' + id + '/comments', { body: text });
          if (!commentsEl.querySelector('.comment-item')) commentsEl.innerHTML = '';
          commentsEl.insertAdjacentHTML('beforeend', commentHTML(c.author.name, c.body));
          const cc = currentPostEl.querySelector('.comment-count');
          if (cc) cc.textContent = (parseInt(cc.textContent, 10) || 0) + 1;
        } else {
          commentsEl.insertAdjacentHTML('beforeend', commentHTML(me.name, text));
        }
        cInput.value = '';
      } catch (err) {
        if (window.RallyToast) window.RallyToast(err.message || 'Commentaire impossible.');
      } finally { cSend.disabled = false; }
    }
    if (cSend) cSend.addEventListener('click', sendComment);
    if (cInput) cInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendComment(); } });
  }
});
