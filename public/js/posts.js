// Fil d'actualité : publication, chargement infini, likes, commentaires, temps réel.
// Les posts de démonstration (statiques, dans dashboard.html) restent sous les vrais posts.
document.addEventListener('DOMContentLoaded', async () => {
  const live = document.getElementById('livePosts');
  if (!live) return;

  let me;
  try { me = await Api.me(); } catch (e) { return; } // dashboard.js redirige déjà vers la connexion

  const input = document.getElementById('composerInput');
  const publishBtn = document.getElementById('publishBtn');
  const loader = document.getElementById('feedLoader');
  const endBox = document.getElementById('feedEnd');
  const esc = Security.escapeHTML;

  /* ---------- Posts courts : texte sur fond dégradé ---------- */
  if (!document.getElementById('postCardsStyle')) {
    const st = document.createElement('style');
    st.id = 'postCardsStyle';
    st.textContent =
      '.post-content.post-card{display:flex;align-items:center;justify-content:center;text-align:center;min-height:190px;padding:26px 22px;margin:10px 0;border-radius:18px;color:#fff !important;font-size:21px;font-weight:700;line-height:1.3;letter-spacing:-.01em;text-wrap:balance;word-break:break-word;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}' +
      '.post-content.post-card.big{font-size:27px;min-height:220px}' +
      '.post-content.post-card .tag{color:#fff !important;text-decoration:underline;text-underline-offset:3px;opacity:.95}' +
      '.post-content.pg0{background:linear-gradient(135deg,#E11D74,#7C3AED) !important}' +
      '.post-content.pg1{background:linear-gradient(135deg,#EA580C,#BE185D) !important}' +
      '.post-content.pg2{background:linear-gradient(135deg,#1D4ED8,#0E7490) !important}' +
      '.post-content.pg3{background:linear-gradient(135deg,#047857,#0F766E) !important}' +
      '.post-content.pg4{background:linear-gradient(135deg,#4338CA,#86198F) !important}' +
      '.post-content.pg5{background:linear-gradient(135deg,#BE123C,#C2410C) !important}' +
      '.post-content.pg6{background:linear-gradient(135deg,#0F172A,#475569) !important}' +
      '.post-content.pg7{background:linear-gradient(135deg,#7E22CE,#DB2777) !important}' +
      /* vidéos : le cadre s'adapte au format (16:9, vertical 9:16, carré...) sans dépasser 70 % de la hauteur de l'écran */
      '.post-video{position:relative;--w:16;--h:9;width:min(100%,calc(70vh * var(--w) / var(--h)));aspect-ratio:var(--w) / var(--h);margin:0 auto;border-radius:14px;overflow:hidden;background:#111 center / cover no-repeat;cursor:pointer}' +
      '.post-video .play-btn{position:absolute;inset:0;margin:auto;width:64px;height:64px;border-radius:50%;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center}' +
      '.post-video .play-btn::before{content:"";border-style:solid;border-width:11px 0 11px 18px;border-color:transparent transparent transparent #fff;margin-left:4px}' +
      '.post-video .yt-badge{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.65);color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px}' +
      '.post-video.playing{background-image:none !important;cursor:default}' +
      '.post-video.playing .play-btn,.post-video.playing .yt-badge{display:none}' +
      '.post-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
      '.post-audio{display:flex;align-items:center;gap:14px;padding:16px;border-radius:16px;background:linear-gradient(135deg,#111827,#1F2937);color:#fff;cursor:pointer}' +
      '.post-audio .audio-ico{flex:none;width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#E11D74,#7C3AED);display:flex;align-items:center;justify-content:center;font-size:22px}' +
      '.post-audio .audio-txt{display:flex;flex-direction:column;gap:2px;min-width:0}' +
      '.post-audio .audio-txt small{opacity:.7;font-size:12px}' +
      '.post-audio.playing{padding:0;background:none;display:block;cursor:default}' +
      '.post-audio.playing .audio-ico,.post-audio.playing .audio-txt{display:none}' +
      '.post-audio iframe{display:block;width:100%;height:152px;border:0;border-radius:12px}';
    document.head.appendChild(st);
  }
  const RATIOS = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5], '4:3': [4, 3], '21:9': [21, 9] };

  // Vidéo YouTube / musique Spotify : on affiche d'abord une vignette légère, le lecteur ne se charge qu'au toucher
  function buildMedia(box, p) {
    const m = p.media;
    if (!m || typeof m.id !== 'string') return false;
    if (m.type === 'youtube' && /^[A-Za-z0-9_-]{11}$/.test(m.id)) {
      const r = RATIOS[m.aspect] || RATIOS['16:9'];
      const v = document.createElement('div');
      v.className = 'post-video';
      v.dataset.yt = m.id;
      v.setAttribute('role', 'button');
      v.setAttribute('aria-label', 'Lire la vidéo');
      v.tabIndex = 0;
      v.style.setProperty('--w', r[0]);
      v.style.setProperty('--h', r[1]);
      v.style.backgroundImage = 'url("https://i.ytimg.com/vi/' + m.id + '/hqdefault.jpg"), url("/images/demo/p' + ((Number(p.id) % 6) + 1) + '.svg")';
      v.innerHTML = '<span class="play-btn"></span><span class="yt-badge">YouTube</span>';
      box.appendChild(v);
      return true;
    }
    if (m.type === 'spotify' && /^(track|album|playlist|episode|show)\/[A-Za-z0-9]{22}$/.test(m.id)) {
      const a = document.createElement('div');
      a.className = 'post-audio';
      a.dataset.sp = m.id;
      a.setAttribute('role', 'button');
      a.setAttribute('aria-label', 'Écouter la musique');
      a.tabIndex = 0;
      a.innerHTML = '<span class="audio-ico">♫</span><span class="audio-txt"><strong>Écouter sur Spotify</strong><small>Touchez pour lancer le lecteur</small></span>';
      box.appendChild(a);
      return true;
    }
    return false;
  }

  let activePlayer = null; // un seul lecteur à la fois
  function stopActive() {
    if (!activePlayer) return;
    const f = activePlayer.querySelector('iframe');
    if (f) f.remove();
    activePlayer.classList.remove('playing');
    activePlayer = null;
  }
  function openPlayer(host, src, allow) {
    stopActive();
    const f = document.createElement('iframe');
    f.src = src;
    f.allow = allow;
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // exigé par YouTube
    f.title = 'Lecteur';
    host.classList.add('playing');
    host.appendChild(f);
    activePlayer = host;
  }
  function activate(e) {
    const v = e.target.closest('.post-video:not(.playing)');
    if (v && /^[A-Za-z0-9_-]{11}$/.test(v.dataset.yt || '')) {
      e.preventDefault();
      openPlayer(v, 'https://www.youtube-nocookie.com/embed/' + v.dataset.yt + '?autoplay=1&rel=0&playsinline=1', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      return;
    }
    const a = e.target.closest('.post-audio:not(.playing)');
    if (a && /^(track|album|playlist|episode|show)\/[A-Za-z0-9]{22}$/.test(a.dataset.sp || '')) {
      e.preventDefault();
      openPlayer(a, 'https://open.spotify.com/embed/' + a.dataset.sp + '?utm_source=generator', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
    }
  }
  document.addEventListener('click', activate);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') activate(e); });
  // changer d'onglet coupe le son
  document.addEventListener('click', (e) => { if (e.target.closest('.nav-item')) stopActive(); });
  window.RallyStopMedia = stopActive;

  const isShort = (t) => t.length <= 90 && t.indexOf('\n') === -1;
  function makeCard(contentEl, seed, len) {
    contentEl.classList.add('post-card', 'pg' + (Number(seed) % 8));
    if (len <= 40) contentEl.classList.add('big');
  }


  const HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>';

  // Texte -> HTML sûr, avec #hashtags colorés
  const bodyHTML = (t) => esc(t).replace(/(^|\s)#([\p{L}\d_]{1,40})/gu, '$1<span class="tag">#$2</span>').replace(/\n/g, '<br>');

  function renderPost(p) {
    const el = document.createElement('article');
    el.className = 'post';
    el.dataset.postId = p.id;
    el.dataset.ts = p.created_at;
    const handle = '@' + String(p.author.name).toLowerCase().replace(/[^a-z0-9]/g, '');
    el.innerHTML =
      '<div class="post-header">' +
        '<div class="post-avatar ' + Fmt.colorClass(p.author.id) + '">' + esc(Fmt.initials(p.author.name)) + '</div>' +
        '<div class="post-info">' +
          '<div class="post-author">' + esc(p.author.name) + '</div>' +
          '<div class="post-meta">' + esc(handle) + ' · <span class="post-ago">' + esc(Fmt.ago(p.created_at)) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="post-content">' + bodyHTML(p.body) + '</div>' +
      '<div class="post-media"></div>' +
      '<div class="post-actions">' +
        '<button class="action-btn' + (p.liked ? ' liked' : '') + '" data-action="like" aria-label="J\'aime">' + HEART + '<span class="like-count">' + p.likes + '</span></button>' +
        '<button class="action-btn" data-action="comment" aria-label="Commentaires">' + BUBBLE + '<span class="comment-count">' + p.comments + '</span></button>' +
        (p.author.id === me.id ? '<button class="action-btn" data-action="delete" aria-label="Supprimer">' + TRASH + '</button>' : '') +
      '</div>';
    if (!p.body) el.querySelector('.post-content').remove();            // post "lien seul" : pas de zone de texte vide
    else if (!p.image && !p.media && isShort(p.body)) makeCard(el.querySelector('.post-content'), p.id, p.body.length);

    // Image du post : posée via le DOM (jamais en texte brut) + image locale de secours si le lien est mort
    const url = typeof p.image === 'string' && /^https:\/\/[^\s'"()<>\\]+$/.test(p.image) ? p.image : null;
    const media = el.querySelector('.post-media');
    if (url) {
      const img = document.createElement('div');
      img.className = 'post-image';
      img.dataset.src = url;
      img.setAttribute('role', 'img');
      img.setAttribute('aria-label', 'Image de la publication');
      img.style.backgroundImage = 'url("' + url + '"), url("/images/demo/p' + ((Number(p.id) % 6) + 1) + '.svg")';
      media.appendChild(img);
    } else if (!buildMedia(media, p)) {
      media.remove();
    }
    return el;
  }

  /* ---------- Chargement (infini) ---------- */
  document.querySelectorAll('.post:not([data-post-id])').forEach((post, i) => {
    const c = post.querySelector('.post-content');
    if (!c) return;
    const onlyText = Array.prototype.every.call(post.children, (ch) => ch.matches('.post-header, .post-content, .post-actions'));
    const txt = c.textContent.trim();
    if (onlyText && txt && isShort(txt)) makeCard(c, i, txt.length);
  });

  let next = null, loading = false, done = false;
  const seen = new Set();

  async function loadMore() {
    if (loading || done) return;
    loading = true;
    try {
      const d = await Api.get('/api/posts?limit=20' + (next ? '&before=' + encodeURIComponent(next) : ''));
      d.posts.forEach((p) => { if (!seen.has(p.id)) { seen.add(p.id); live.appendChild(renderPost(p)); } });
      next = d.next;
      if (!next) finish();
    } catch (e) {
      if (loader) loader.querySelector('span').textContent = 'Impossible de charger les publications. Réessayez plus tard.';
    } finally { loading = false; }
  }
  function finish() {
    done = true;
    if (loader) loader.style.display = 'none';
    if (endBox) endBox.style.display = '';
  }
  if (loader && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { if (entries[0].isIntersecting) loadMore(); }, { rootMargin: '400px' }).observe(loader);
  }
  await loadMore();

  /* ---------- Publier ---------- */
  const refreshPublish = () => { publishBtn.disabled = !input.value.trim(); };
  input.addEventListener('input', refreshPublish);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !publishBtn.disabled) publishBtn.click(); });
  refreshPublish();

  publishBtn.addEventListener('click', async () => {
    const body = input.value.trim();
    if (!body) return;
    publishBtn.disabled = true;
    try {
      const p = await Api.post('/api/posts', { body });
      input.value = '';
      if (!seen.has(p.id)) { seen.add(p.id); live.prepend(renderPost(p)); }
    } catch (e) {
      alertToast(e.message || 'Publication impossible.');
    }
    refreshPublish();
  });

  function alertToast(msg) {
    let t = document.getElementById('rallyToast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'rallyToast';
      t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 16px;border-radius:99px;font-size:13px;z-index:20000;max-width:90vw;transition:opacity .2s';
      document.body.appendChild(t);
    }
    t.textContent = msg; t.style.opacity = '1';
    clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; }, 3000);
  }
  window.RallyToast = alertToast;

  /* ---------- Likes / suppression (délégation : marche aussi pour les posts ajoutés plus tard) ---------- */
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.post .action-btn[data-action]');
    if (!btn) return;
    const post = btn.closest('.post');
    if (!post || post.closest('#rally-post-modal')) return;
    const action = btn.dataset.action;

    if (action === 'like') {
      const count = btn.querySelector('.like-count');
      // Posts de démonstration : simple effet local
      if (!post.dataset.postId) {
        const was = btn.classList.toggle('liked');
        if (count) count.textContent = Math.max(0, (parseInt(count.textContent, 10) || 0) + (was ? 1 : -1));
        return;
      }
      if (btn.dataset.busy) return;
      btn.dataset.busy = '1';
      const wasLiked = btn.classList.contains('liked');
      btn.classList.toggle('liked', !wasLiked); // optimiste
      try {
        const r = await Api.post('/api/posts/' + post.dataset.postId + '/like');
        btn.classList.toggle('liked', r.liked);
        count.textContent = r.likes;
      } catch (err) {
        btn.classList.toggle('liked', wasLiked);
        alertToast(err.message);
      } finally { delete btn.dataset.busy; }
    }

    if (action === 'delete' && post.dataset.postId) {
      if (!window.confirm('Supprimer cette publication ?')) return;
      try {
        await Api.del('/api/posts/' + post.dataset.postId);
        post.remove();
      } catch (err) { alertToast(err.message); }
    }
  });

  /* ---------- Temps réel ---------- */
  Realtime.on('post', (d) => {
    const p = d.post;
    if (!p || seen.has(p.id)) return;
    seen.add(p.id);
    live.prepend(renderPost(p));
  });
  Realtime.on('post_deleted', (d) => {
    const el = live.querySelector('[data-post-id="' + d.id + '"]');
    if (el) el.remove();
  });
  // Après une coupure : on rattrape les posts manqués
  let wasClosed = false;
  Realtime.on('close', () => { wasClosed = true; });
  Realtime.on('open', async () => {
    if (!wasClosed) return;
    wasClosed = false;
    try {
      const d = await Api.get('/api/posts?limit=20');
      d.posts.slice().reverse().forEach((p) => { if (!seen.has(p.id)) { seen.add(p.id); live.prepend(renderPost(p)); } });
    } catch (e) {}
  });

  // "il y a 12 min" reste juste sans recharger
  setInterval(() => {
    live.querySelectorAll('.post').forEach((el) => {
      const a = el.querySelector('.post-ago'); if (a) a.textContent = Fmt.ago(Number(el.dataset.ts));
    });
  }, 60000);
});
