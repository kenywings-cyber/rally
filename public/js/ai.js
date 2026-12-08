document.addEventListener('DOMContentLoaded', () => {
  const session = sessionStorage.getItem('rally_session');
  if (!session) return;
  if (document.getElementById('muntuFab')) return;

  /* ===== PALETTE ===== */
  const C = {
    fuchsia: '#FF007F',
    orange: '#FF8C00',
    violet: '#8A2BE2',
    yellow: '#FFD700',
    cyan: '#00C9FF',
    green: '#16A34A',
    dark: '#1A1A1A'
  };

  let gradCounter = 0;
  function grad(c1, c2, angle) {
    if (angle === undefined) angle = 135;
    gradCounter++;
    const id = 'mrg' + gradCounter;
    const rad = ((angle - 90) * Math.PI) / 180;
    const x2 = (50 + 50 * Math.cos(rad)).toFixed(2);
    const y2 = (50 + 50 * Math.sin(rad)).toFixed(2);
    return {
      id: id,
      def: '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '%" y2="' + y2 + '%">' +
        '<stop offset="0%" stop-color="' + c1 + '"/>' +
        '<stop offset="100%" stop-color="' + c2 + '"/>' +
        '</linearGradient></defs>'
    };
  }

  /* ===== IMAGES ===== */
  const PHOTO_SETS = {
    rally: [
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1511578314322-379afb476865?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1531058020387-3be344556be6?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&h=500&fit=crop&q=80'
    ],
    travel: [
      'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=500&h=500&fit=crop&q=80'
    ],
    food: [
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=500&h=500&fit=crop&q=80',
      'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=500&h=500&fit=crop&q=80'
    ],
    video: [
      'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&h=450&fit=crop&q=80',
      'https://images.unsplash.com/photo-1536240478700-b869070f9279?w=800&h=450&fit=crop&q=80',
      'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&h=450&fit=crop&q=80'
    ]
  };

  /* ===== EMOJIS ===== */
  const RALLY_EMOJIS = {
    faces: [
      { id: 'f-joy', label: 'Rally Joyeux', svg: function () {
        const g = grad(C.fuchsia, C.orange);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M14 22 Q18 16 22 22" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M26 22 Q30 16 34 22" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
          '<path d="M14 28 Q24 38 34 28" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
      }},
      { id: 'f-love', label: 'Rally Love', svg: function () {
        const g = grad(C.fuchsia, C.violet);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 32 C 15 24, 12 19, 15 15 C 17 12, 21 12, 24 16 C 27 12, 31 12, 33 15 C 36 19, 33 24, 24 32 Z" fill="#fff"/></svg>';
      }},
      { id: 'f-cool', label: 'Rally Cool', svg: function () {
        const g = grad(C.violet, C.cyan);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<rect x="11" y="19" width="10" height="6" rx="2" fill="' + C.dark + '"/>' +
          '<rect x="27" y="19" width="10" height="6" rx="2" fill="' + C.dark + '"/>' +
          '<line x1="21" y1="22" x2="27" y2="22" stroke="' + C.dark + '" stroke-width="2"/>' +
          '<path d="M16 31 Q24 37 32 31" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>';
      }},
      { id: 'f-fire', label: 'Rally Fire', svg: function () {
        const g = grad(C.orange, C.fuchsia);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 9 C 27 15, 33 17, 33 25 C 33 31, 29 35, 24 35 C 19 35, 15 31, 15 25 C 15 21, 18 19, 20 16 C 21 20, 24 20, 24 24 C 24 20, 22 15, 24 9 Z" fill="' + C.yellow + '"/></svg>';
      }}
    ],
    hands: [
      { id: 'h-heart', label: 'Rally Coeur', svg: function () {
        const g = grad(C.fuchsia, C.violet);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 32 C 15 24, 12 19, 15 15 C 17 12, 21 12, 24 16 C 27 12, 31 12, 33 15 C 36 19, 33 24, 24 32 Z" fill="#fff"/></svg>';
      }},
      { id: 'h-clap', label: 'Rally Clap', svg: function () {
        const g = grad(C.fuchsia, C.orange);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M15 28 Q15 22 19 22 Q23 22 23 28 L23 32 Q23 36 19 36 Q15 36 15 32 Z" fill="#fff"/>' +
          '<path d="M25 28 Q25 22 29 22 Q33 22 33 28 L33 32 Q33 36 29 36 Q25 36 25 32 Z" fill="#fff"/></svg>';
      }},
      { id: 'h-rocket', label: 'Rally Rocket', svg: function () {
        const g = grad(C.orange, C.fuchsia);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 10 L29 20 L26 20 L26 28 L22 28 L22 20 L19 20 Z" fill="#fff"/>' +
          '<circle cx="24" cy="17" r="2" fill="' + C.cyan + '"/>' +
          '<path d="M20 30 L24 38 L28 30 Z" fill="' + C.yellow + '"/></svg>';
      }},
      { id: 'h-thumbs', label: 'Rally Bravo', svg: function () {
        const g = grad(C.fuchsia, C.orange);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M18 22 L18 34 Q18 36 20 36 L28 36 Q32 36 33 33 L35 24 Q35 22 33 22 L25 22 L25 16 Q25 12 22 12 Q20 12 20 15 L20 20 Q18 21 18 22 Z" fill="#fff"/></svg>';
      }}
    ],
    energy: [
      { id: 'e-bolt', label: 'Rally Bolt', svg: function () {
        const g = grad(C.yellow, C.orange);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M27 10 L15 26 L23 26 L21 38 L33 22 L25 22 Z" fill="#fff" stroke="' + C.fuchsia + '" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      }},
      { id: 'e-spark', label: 'Rally Spark', svg: function () {
        const g = grad(C.violet, C.cyan);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 8 L26.5 21.5 L40 24 L26.5 26.5 L24 40 L21.5 26.5 L8 24 L21.5 21.5 Z" fill="' + C.yellow + '" stroke="#fff" stroke-width="1"/></svg>';
      }},
      { id: 'e-party', label: 'Rally Party', svg: function () {
        const g = grad(C.fuchsia, C.violet);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M14 34 L20 18 L30 18 L36 34 Z" fill="' + C.yellow + '"/>' +
          '<circle cx="18" cy="14" r="2" fill="' + C.orange + '"/>' +
          '<circle cx="30" cy="14" r="2" fill="' + C.cyan + '"/></svg>';
      }},
      { id: 'e-trophy', label: 'Rally Trophy', svg: function () {
        const g = grad(C.yellow, C.orange);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M16 12 L32 12 L32 22 Q32 30 24 30 Q16 30 16 22 Z" fill="' + C.fuchsia + '"/>' +
          '<polygon points="24,16 25.5,20 30,20 26.5,22.5 28,27 24,24 20,27 21.5,22.5 18,20 22.5,20" fill="#fff"/></svg>';
      }}
    ],
    rally: [
      { id: 'r-spiral', label: 'Spirale Rally', svg: function () {
        const g = grad(C.fuchsia, C.orange, 90);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 24 Q24 18 30 18 Q36 18 36 24 Q36 32 28 32 Q18 32 18 22 Q18 12 30 12" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
          '<circle cx="24" cy="24" r="3" fill="#fff"/></svg>';
      }},
      { id: 'r-heart', label: 'Rally Coeur', svg: function () {
        const g = grad(C.fuchsia, C.violet);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M24 36 C 10 26, 8 18, 14 14 C 18 11, 22 13, 24 17 C 26 13, 30 11, 34 14 C 40 18, 38 26, 24 36 Z" fill="#fff"/></svg>';
      }},
      { id: 'r-star', label: 'Rally Star', svg: function () {
        const g = grad(C.orange, C.yellow);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<polygon points="24,10 28,20 39,20 30,27 33,38 24,32 15,38 18,27 9,20 20,20" fill="#fff"/></svg>';
      }},
      { id: 'r-check', label: 'Rally Valide', svg: function () {
        const g = grad(C.green, C.cyan);
        return '<svg viewBox="0 0 48 48">' + g.def +
          '<circle cx="24" cy="24" r="21" fill="url(#' + g.id + ')"/>' +
          '<path d="M14 24 L21 31 L34 17" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      }}
    ]
  };

  /* ===== MARKDOWN ===== */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function parseMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, function (m, lang, code) {
      return '<pre><code>' + code.trim() + '</code></pre>';
    });
    html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/\*\*([^\*\n]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(?<!\*)\*([^\*\n]+)\*(?!\*)/g, '<em>$1</em>');
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    html = html.replace(/\n\n/g, '</p><p>');
    html = html.replace(/\n/g, '<br>');
    html = '<p>' + html + '</p>';
    html = html.replace(/<p>\s*(<h[1-3]|<pre|<ul|<ol|<blockquote)/g, '$1');
    html = html.replace(/(<\/h[1-3]>|<\/pre>|<\/ul>|<\/ol>|<\/blockquote>)\s*<\/p>/g, '$1');
    html = html.replace(/<p><\/p>/g, '');
    return html;
  }

  /* ===== FAB ===== */
  const fab = document.createElement('button');
  fab.className = 'muntu-fab';
  fab.id = 'muntuFab';
  fab.setAttribute('aria-label', 'Ouvrir Muntu AI');
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor" opacity="0.9"/>' +
    '<circle cx="12" cy="11" r="2.5" fill="#fff"/></svg>';
  document.body.appendChild(fab);

  /* ===== PANEL ===== */
  const panel = document.createElement('div');
  panel.className = 'muntu-panel';
  panel.id = 'muntuPanel';
  panel.setAttribute('role', 'dialog');

  const panelHTML = [
    '<aside class="muntu-sidebar" id="muntuSidebar">',
    '  <div class="muntu-sidebar-header">',
    '    <div class="muntu-sidebar-logo">',
    '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">',
    '        <path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>',
    '      </svg>',
    '    </div>',
    '    <div class="muntu-sidebar-title">Muntu</div>',
    '  </div>',
    '  <button class="muntu-new-chat" id="muntuNewChat">',
    '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    '    Nouvelle conversation',
    '  </button>',
    '  <div class="muntu-history" id="muntuHistory"></div>',
    '  <div class="muntu-sidebar-footer">',
    '    <div class="muntu-user-avatar" id="muntuUserAvatar">R</div>',
    '    <div class="muntu-user-info">',
    '      <div class="muntu-user-name" id="muntuUserName">Membre</div>',
    '      <div class="muntu-user-role">Rally Premium</div>',
    '    </div>',
    '  </div>',
    '</aside>',
    '<div class="muntu-main">',
    '  <header class="muntu-header">',
    '    <button class="muntu-sidebar-toggle" id="muntuSidebarToggle" aria-label="Historique">',
    '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    '    </button>',
    '    <div class="muntu-header-avatar">',
    '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">',
    '        <path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>',
    '      </svg>',
    '    </div>',
    '    <div class="muntu-header-info">',
    '      <div class="muntu-header-name">Muntu</div>',
    '      <div class="muntu-header-status">En ligne · Reponse instantanee</div>',
    '    </div>',
    '    <div class="muntu-header-actions">',
    '      <button class="muntu-header-btn" id="muntuClear" aria-label="Nouvelle conversation">',
    '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
    '          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>',
    '          <path d="M21 3v5h-5"/>',
    '          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>',
    '          <path d="M8 16H3v5"/>',
    '        </svg>',
    '      </button>',
    '      <button class="muntu-header-btn" id="muntuClose" aria-label="Fermer">',
    '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    '      </button>',
    '    </div>',
    '  </header>',
    '  <div class="muntu-body" id="muntuBody">',
    '    <div class="muntu-body-inner" id="muntuBodyInner"></div>',
    '  </div>',
    '  <div class="muntu-input-wrap">',
    '    <form class="muntu-input-bar" id="muntuForm" autocomplete="off">',
    '      <button type="button" class="muntu-emoji-btn" id="muntuEmojiBtn" aria-label="Emoji">',
    '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">',
    '          <circle cx="12" cy="12" r="10"/>',
    '          <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    '        </svg>',
    '      </button>',
    '      <div class="muntu-input-editable" id="muntuInput" contenteditable="true" role="textbox" aria-multiline="false" data-placeholder="Demandez a Muntu AI..." spellcheck="false"></div>',
    '      <button type="submit" class="muntu-send" id="muntuSend" disabled aria-label="Envoyer">',
    '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
    '          <path d="m22 2-7 20-4-9-9-4Z"/>',
    '          <path d="M22 2 11 13"/>',
    '        </svg>',
    '      </button>',
    '      <div class="muntu-emoji-picker" id="muntuEmojiPicker">',
    '        <div class="emoji-tabs">',
    '          <button class="emoji-tab active" data-cat="faces" type="button">🙂</button>',
    '          <button class="emoji-tab" data-cat="hands" type="button">🤝</button>',
    '          <button class="emoji-tab" data-cat="energy" type="button">⚡</button>',
    '          <button class="emoji-tab" data-cat="rally" type="button">🌀</button>',
    '        </div>',
    '        <div class="emoji-grid" id="muntuEmojiGrid"></div>',
    '      </div>',
    '    </form>',
    '    <div class="muntu-disclaimer">Muntu AI peut faire des erreurs. Verifiez les informations importantes.</div>',
    '  </div>',
    '</div>'
  ].join('\n');

  panel.innerHTML = panelHTML;
  document.body.appendChild(panel);

  /* ===== REFS ===== */
  const bodyInner = document.getElementById('muntuBodyInner');
  const bodyScroll = document.getElementById('muntuBody');
  const form = document.getElementById('muntuForm');
  const input = document.getElementById('muntuInput');
  const sendBtn = document.getElementById('muntuSend');
  const closeBtn = document.getElementById('muntuClose');
  const clearBtn = document.getElementById('muntuClear');
  const newChatBtn = document.getElementById('muntuNewChat');
  const sidebar = document.getElementById('muntuSidebar');
  const sidebarToggle = document.getElementById('muntuSidebarToggle');
  const historyEl = document.getElementById('muntuHistory');
  const emojiBtn = document.getElementById('muntuEmojiBtn');
  const emojiPicker = document.getElementById('muntuEmojiPicker');
  const emojiGrid = document.getElementById('muntuEmojiGrid');
  const userAvatarEl = document.getElementById('muntuUserAvatar');
  const userNameEl = document.getElementById('muntuUserName');

  try {
    const sess = JSON.parse(sessionStorage.getItem('rally_session') || '{}');
    if (sess.email) {
      const email = Security.escapeHTML(sess.email);
      if (userAvatarEl) userAvatarEl.textContent = email[0].toUpperCase();
      if (userNameEl) userNameEl.textContent = email.split('@')[0];
    }
  } catch (e) {}

  /* ===== STATE ===== */
  const conversations = [];
  let currentConversationId = null;
  let isStreaming = false;

  function generateId() {
    return 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createConversation() {
    const conv = { id: generateId(), title: 'Nouvelle conversation', messages: [] };
    conversations.unshift(conv);
    currentConversationId = conv.id;
    renderHistory();
    return conv;
  }

  function getCurrentConversation() {
    return conversations.find(function (c) { return c.id === currentConversationId; });
  }

  function renderHistory() {
    historyEl.innerHTML = '';
    if (conversations.length === 0) {
      historyEl.innerHTML = '<div class="muntu-history-label">Aucune conversation</div>';
      return;
    }
    const label = document.createElement('div');
    label.className = 'muntu-history-label';
    label.textContent = 'Recent';
    historyEl.appendChild(label);

    conversations.forEach(function (conv) {
      const item = document.createElement('div');
      item.className = 'muntu-history-item' + (conv.id === currentConversationId ? ' active' : '');
      item.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
        '<span>' + Security.escapeHTML(conv.title) + '</span>';
      item.addEventListener('click', function () {
        currentConversationId = conv.id;
        renderHistory();
        renderMessages();
        if (window.innerWidth < 900) sidebar.classList.add('closed');
      });
      historyEl.appendChild(item);
    });
  }

  function renderMessages() {
    const conv = getCurrentConversation();
    bodyInner.innerHTML = '';
    if (!conv || conv.messages.length === 0) {
      renderWelcome();
      return;
    }
    conv.messages.forEach(function (msg) {
      if (msg.role === 'user') addUserBubble(msg.content, false);
      else addAIBubbleFromData(msg, false);
    });
    scrollBody();
  }

  function renderWelcome() {
    bodyInner.innerHTML = [
      '<div class="muntu-welcome">',
      '  <div class="muntu-welcome-icon">',
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">',
      '      <path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>',
      '    </svg>',
      '  </div>',
      '  <h2>Bonjour, je suis Muntu AI</h2>',
      '  <p>Votre assistant intelligent pour tout ce qui touche a Rally et au-dela.</p>',
      '  <div class="muntu-suggestions">',
      '    <button class="muntu-suggestion" data-q="Genere une grille de 4 photos sur le theme Rally">',
      '      <div class="muntu-suggestion-icon" style="background: linear-gradient(135deg, #FF007F, #FF8C00)">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
      '      </div>',
      '      Generer des photos',
      '    </button>',
      '    <button class="muntu-suggestion" data-q="Envoie-moi un message vocal de motivation">',
      '      <div class="muntu-suggestion-icon" style="background: linear-gradient(135deg, #8A2BE2, #00C9FF)">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/></svg>',
      '      </div>',
      '      Message vocal',
      '    </button>',
      '    <button class="muntu-suggestion" data-q="Montre-moi une video sur l IA et le networking">',
      '      <div class="muntu-suggestion-icon" style="background: linear-gradient(135deg, #FF8C00, #FFD700)">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 8-6 4 6 4V8z"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>',
      '      </div>',
      '      Generer une video',
      '    </button>',
      '    <button class="muntu-suggestion" data-q="Aide-moi a rediger un post pour annoncer un evenement">',
      '      <div class="muntu-suggestion-icon" style="background: linear-gradient(135deg, #16A34A, #00C9FF)">',
      '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
      '      </div>',
      '      Rediger un post',
      '    </button>',
      '  </div>',
      '</div>'
    ].join('\n');

    bodyInner.querySelectorAll('.muntu-suggestion').forEach(function (btn) {
      btn.addEventListener('click', function () {
        input.textContent = btn.dataset.q;
        updateSendState();
        form.requestSubmit();
      });
    });
  }

  /* ===== AJOUT MESSAGES ===== */
  function addUserBubble(text, save) {
    const msgEl = document.createElement('div');
    msgEl.className = 'muntu-msg user';
    msgEl.innerHTML = '<div class="muntu-msg-body"><div class="muntu-msg-bubble"></div></div>';
    msgEl.querySelector('.muntu-msg-bubble').textContent = text;
    bodyInner.appendChild(msgEl);
    scrollBody();
    if (save) {
      const conv = getCurrentConversation();
      if (conv) {
        conv.messages.push({ role: 'user', content: text });
        if (conv.messages.length === 1) {
          conv.title = text.slice(0, 40) + (text.length > 40 ? '...' : '');
          renderHistory();
        }
      }
    }
  }

  function addAIBubbleFromData(data, save) {
    const msgEl = document.createElement('div');
    msgEl.className = 'muntu-msg ai';
    msgEl.innerHTML = '<div class="muntu-msg-avatar">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>' +
      '</svg></div>' +
      '<div class="muntu-msg-body">' +
      '<div class="muntu-msg-bubble"></div>' +
      '<div class="muntu-msg-actions"></div>' +
      '</div>';
    const bubble = msgEl.querySelector('.muntu-msg-bubble');
    bubble.innerHTML = data.content || '';
    const actionsEl = msgEl.querySelector('.muntu-msg-actions');
    bodyInner.appendChild(msgEl);

    if (data.media) attachMedia(bubble, data.media);

    renderActions(actionsEl, bubble, data);
    scrollBody();

    if (save) {
      const conv = getCurrentConversation();
      if (conv) conv.messages.push(data);
    }
  }

  /* ===== MEDIAS ===== */
  function attachMedia(bubble, media) {
    if (media.type === 'photos') {
      const grid = document.createElement('div');
      grid.className = 'muntu-media-grid muntu-media-grid-' + media.images.length;
      media.images.forEach(function (url) {
        const cell = document.createElement('div');
        cell.className = 'muntu-media-photo';
        cell.style.backgroundImage = "url('" + url + "')";
        grid.appendChild(cell);
      });
      bubble.appendChild(grid);
    }

    if (media.type === 'video') {
      const wrap = document.createElement('div');
      wrap.className = 'muntu-media-video';
      wrap.innerHTML = '<div class="muntu-video-thumb" style="background-image: url(\'' + media.thumb + '\')">' +
        '<div class="muntu-video-play">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
        '</div>' +
        '<div class="muntu-video-duration">' + media.duration + '</div>' +
        '<div class="muntu-video-bar"></div>' +
        '</div>' +
        '<div class="muntu-video-meta">' +
        '<span>' + media.views + ' vues</span>' +
        '<span>' + (media.quality || '4K · HDR') + '</span>' +
        '</div>';
      bubble.appendChild(wrap);

      const thumb = wrap.querySelector('.muntu-video-thumb');
      const bar = wrap.querySelector('.muntu-video-bar');
      const playBtn = wrap.querySelector('.muntu-video-play');
      let playing = false;

      thumb.addEventListener('click', function () {
        if (playing) return;
        playing = true;
        playBtn.style.opacity = '0';
        bar.style.width = '0%';
        let w = 0;
        const timer = setInterval(function () {
          w += 1;
          bar.style.width = w + '%';
          if (w >= 100) {
            clearInterval(timer);
            playing = false;
            playBtn.style.opacity = '1';
          }
        }, 80);
        if ('vibrate' in navigator) navigator.vibrate(10);
      });
    }

    if (media.type === 'voice') {
      const wrap = document.createElement('div');
      wrap.className = 'muntu-media-voice';
      const bars = [];
      const total = Math.max(18, Math.min(40, media.duration * 2));
      for (let i = 0; i < total; i++) {
        const h = 25 + Math.random() * 65;
        bars.push('<span style="height:' + h.toFixed(0) + '%"></span>');
      }
      wrap.innerHTML = '<button class="muntu-voice-play" aria-label="Lire">' +
        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
        '</button>' +
        '<div class="muntu-voice-body">' +
        '<div class="muntu-voice-wave" data-duration="' + media.duration + '">' + bars.join('') + '</div>' +
        '<div class="muntu-voice-info">' +
        '<span class="muntu-voice-time">0:' + String(media.duration).padStart(2, '0') + '</span>' +
        '<span>Message vocal · Muntu</span>' +
        '</div>' +
        '</div>';
      bubble.appendChild(wrap);

      const playBtn = wrap.querySelector('.muntu-voice-play');
      const wave = wrap.querySelector('.muntu-voice-wave');
      const timeEl = wrap.querySelector('.muntu-voice-time');
      const spans = wave.querySelectorAll('span');

      playBtn.addEventListener('click', function () {
        document.querySelectorAll('.muntu-voice-play.playing').forEach(function (other) {
          if (other === playBtn) return;
          clearInterval(other._interval);
          other.classList.remove('playing');
          other.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
          other.closest('.muntu-media-voice').querySelector('.muntu-voice-wave').classList.remove('animating');
        });

        if (playBtn.classList.contains('playing')) {
          clearInterval(playBtn._interval);
          playBtn.classList.remove('playing');
          playBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
          wave.classList.remove('animating');
          return;
        }

        playBtn.classList.add('playing');
        playBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
        wave.classList.add('animating');

        const duration = media.duration;
        const start = Date.now();
        spans.forEach(function (s) { s.classList.remove('played'); });

        playBtn._interval = setInterval(function () {
          const elapsed = (Date.now() - start) / 1000;
          const progress = Math.min(elapsed / duration, 1);
          const played = Math.floor(progress * spans.length);
          spans.forEach(function (s, i) { s.classList.toggle('played', i < played); });
          timeEl.textContent = '0:' + String(Math.min(Math.floor(elapsed), duration)).padStart(2, '0');
          if (progress >= 1) {
            clearInterval(playBtn._interval);
            playBtn.classList.remove('playing');
            playBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
            wave.classList.remove('animating');
            spans.forEach(function (s) { s.classList.add('played'); });
          }
        }, 100);

        if ('vibrate' in navigator) navigator.vibrate(10);
      });
    }
  }

  /* ===== ACTIONS ===== */
  function renderActions(actionsEl, bubble, data) {
    actionsEl.innerHTML = '<button class="muntu-action" data-action="copy">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
      'Copier</button>' +
      '<button class="muntu-action" data-action="regen">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>' +
      'Regenerer</button>' +
      '<button class="muntu-action" data-action="like">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 22V11l5-9h1a4 4 0 0 1 4 4v4h4a2 2 0 0 1 2 2l-1 9H7z"/></svg>' +
      '</button>' +
      '<button class="muntu-action" data-action="dislike">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 2v11l-5 9h-1a4 4 0 0 1-4-4v-4H3a2 2 0 0 1-2-2l1-9h15z"/></svg>' +
      '</button>';

    const copyBtn = actionsEl.querySelector('[data-action="copy"]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(bubble.textContent).then(function () {
            const orig = copyBtn.innerHTML;
            copyBtn.innerHTML = 'Copie';
            copyBtn.classList.add('active');
            setTimeout(function () {
              copyBtn.innerHTML = orig;
              copyBtn.classList.remove('active');
            }, 1500);
          });
        }
      });
    }

    const regenBtn = actionsEl.querySelector('[data-action="regen"]');
    if (regenBtn) {
      regenBtn.addEventListener('click', function () {
        const conv = getCurrentConversation();
        if (!conv) return;
        const userMsgs = conv.messages.filter(function (m) { return m.role === 'user'; });
        const lastUser = userMsgs[userMsgs.length - 1];
        if (!lastUser) return;
        bubble.closest('.muntu-msg').remove();
        conv.messages.pop();
        streamAIResponse(lastUser.content);
      });
    }

    const likeBtn = actionsEl.querySelector('[data-action="like"]');
    const dislikeBtn = actionsEl.querySelector('[data-action="dislike"]');
    if (likeBtn) {
      likeBtn.addEventListener('click', function () {
        likeBtn.classList.toggle('active');
        if (dislikeBtn) dislikeBtn.classList.remove('active');
      });
    }
    if (dislikeBtn) {
      dislikeBtn.addEventListener('click', function () {
        dislikeBtn.classList.toggle('active');
        if (likeBtn) likeBtn.classList.remove('active');
      });
    }
  }

  /* ===== STREAMING ===== */
  function streamAIResponse(prompt) {
    if (isStreaming) return;
    isStreaming = true;

    const typingEl = document.createElement('div');
    typingEl.className = 'muntu-typing';
    typingEl.innerHTML = '<div class="muntu-msg-avatar">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>' +
      '</svg></div>' +
      '<div class="muntu-typing-bubble">' +
      '<span class="muntu-typing-dot"></span>' +
      '<span class="muntu-typing-dot"></span>' +
      '<span class="muntu-typing-dot"></span>' +
      '</div>';
    bodyInner.appendChild(typingEl);
    scrollBody();

    // Démos médias (photos / vocal / vidéo) : conservées en local. Tout le reste = vraie IA serveur.
    const local = generateReply(prompt);
    if (local.media) {
      deliver(local, 900 + Math.random() * 500);
      return;
    }

    const conv0 = getCurrentConversation();
    const toPlain = function (html) {
      return new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '';
    };
    const hist = (conv0 ? conv0.messages : [])
      .filter(function (m) { return m.content; })
      .slice(-20)
      .map(function (m) {
        return {
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.role === 'assistant' ? (m.raw || toPlain(m.content)) : m.content
        };
      });
    if (!hist.length || hist[hist.length - 1].role !== 'user') hist.push({ role: 'user', content: prompt });

    Api.post('/api/ai', { persona: 'muntu', messages: hist })
      .then(function (r) { deliver({ text: r.text || '…', media: null }, 0); })
      .catch(function (err) {
        deliver({
          text: err.status === 503
            ? "Muntu AI n'est pas encore configuré sur le serveur."
            : 'Désolé, une erreur est survenue. Réessayez dans un instant.',
          media: null
        }, 0);
      });

    function deliver(response, delay) {
    const renderedHTML = parseMarkdown(response.text);

    setTimeout(function () {
      typingEl.remove();

      if (response.media) {
        addAIBubbleFromData({
          role: 'assistant',
          content: renderedHTML,
          media: response.media
        }, true);
        isStreaming = false;
        return;
      }

      const msgEl = document.createElement('div');
      msgEl.className = 'muntu-msg ai';
      msgEl.innerHTML = '<div class="muntu-msg-avatar">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        '<path d="M12 2 L14.5 8.5 L21 11 L14.5 13.5 L12 20 L9.5 13.5 L3 11 L9.5 8.5 Z" fill="currentColor"/>' +
        '</svg></div>' +
        '<div class="muntu-msg-body">' +
        '<div class="muntu-msg-bubble"></div>' +
        '<div class="muntu-msg-actions"></div>' +
        '</div>';
      const bubble = msgEl.querySelector('.muntu-msg-bubble');
      const actionsEl = msgEl.querySelector('.muntu-msg-actions');
      bodyInner.appendChild(msgEl);

      let index = 0;
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = renderedHTML;
      const textContent = tempDiv.textContent;
      const totalChars = textContent.length;
      const cursor = '<span class="muntu-cursor"></span>';

      const interval = setInterval(function () {
        index += Math.max(2, Math.floor(totalChars / 60));
        if (index >= totalChars) {
          clearInterval(interval);
          bubble.innerHTML = renderedHTML;
          renderActions(actionsEl, bubble);
          isStreaming = false;
          scrollBody();
          const conv = getCurrentConversation();
          if (conv) conv.messages.push({ role: 'assistant', content: renderedHTML, raw: response.text, media: null });
        } else {
          const partial = textContent.slice(0, index);
          bubble.innerHTML = '<p>' + escapeHtml(partial) + cursor + '</p>';
          scrollBody();
        }
      }, 30);

    }, delay);
    }
  }

  /* ===== GENERATEUR DE REPONSES ===== */
  function generateReply(userText) {
    const q = userText.toLowerCase();

    if (q.indexOf('photo') !== -1 || q.indexOf('grille') !== -1 || q.indexOf('image') !== -1) {
      const count = q.indexOf('3') !== -1 ? 3 : (q.indexOf('2') !== -1 ? 2 : 4);
      return {
        text: 'Voici ' + count + ' photos de la communaute Rally',
        media: { type: 'photos', images: PHOTO_SETS.rally.slice(0, count) }
      };
    }

    if (q.indexOf('voyage') !== -1 || q.indexOf('lisbonne') !== -1 || q.indexOf('paris') !== -1) {
      return {
        text: 'Les meilleures destinations de la communaute',
        media: { type: 'photos', images: PHOTO_SETS.travel }
      };
    }

    if (q.indexOf('nourriture') !== -1 || q.indexOf('manger') !== -1 || q.indexOf('food') !== -1 || q.indexOf('recette') !== -1) {
      return {
        text: 'Idees gourmandes de la communaute',
        media: { type: 'photos', images: PHOTO_SETS.food }
      };
    }

    if (q.indexOf('vocal') !== -1 || q.indexOf('voix') !== -1 || q.indexOf('audio') !== -1 || q.indexOf('motivation') !== -1) {
      return {
        text: 'Voici un message vocal motivant de ma part',
        media: { type: 'voice', duration: 8 + Math.floor(Math.random() * 12) }
      };
    }

    if (q.indexOf('video') !== -1 || q.indexOf('youtube') !== -1 || q.indexOf('clip') !== -1) {
      const thumb = PHOTO_SETS.video[Math.floor(Math.random() * PHOTO_SETS.video.length)];
      return {
        text: 'Voici une video sur l IA et le networking',
        media: {
          type: 'video',
          thumb: thumb,
          duration: (10 + Math.floor(Math.random() * 5)) + ':' + String(Math.floor(Math.random() * 60)).padStart(2, '0'),
          views: (20 + Math.floor(Math.random() * 100)) + 'K',
          quality: '4K · HDR'
        }
      };
    }

    if (q.indexOf('rediger') !== -1 || q.indexOf('post') !== -1 || q.indexOf('annonce') !== -1) {
      return {
        text: 'Voici une suggestion de post pour Rally :\n\n' +
          '## Grande annonce\n\n' +
          '**Rassemblement Rally — Samedi 18h**\n\n' +
          'Nous organisons un meetup communautaire pour celebrer le mouvement Rally. Au programme :\n\n' +
          '- Echanges et networking\n' +
          '- Presentation des nouveautes\n' +
          '- Musique live et surprises\n\n' +
          '> Places limitees — inscrivez-vous des maintenant !\n\n' +
          '**#RallyTogether** **#Community**',
        media: null
      };
    }

    if (q.indexOf('evenement') !== -1 || q.indexOf('pres de') !== -1 || q.indexOf('proche') !== -1) {
      return {
        text: '## 3 evenements cette semaine\n\n' +
          '### 1. Meetup Rally Paris\n' +
          '**Samedi 18h** · Le Comptoir General · 200 participants\n\n' +
          '### 2. Atelier IA et Tech\n' +
          '**Dimanche 14h** · Station F · Workshop anime par la team Rally\n\n' +
          '### 3. Rassemblement communautaire\n' +
          '**Lundi 19h** · Bordeaux Centre · Echanges et debats\n\n' +
          'Voulez-vous plus de details sur l un d eux ?',
        media: null
      };
    }

    if (q.indexOf('traduit') !== -1 || q.indexOf('traduction') !== -1 || q.indexOf('anglais') !== -1) {
      const match = userText.match(/[:：]\s*(.+)$/);
      const toTranslate = match ? match[1].trim() : null;
      if (toTranslate) {
        return {
          text: '## Traduction\n\n**Original** : _' + toTranslate + '_\n\n**English** : _Welcome to Rally!_',
          media: null
        };
      }
      return {
        text: 'Je peux vous aider a traduire ! Envoyez-moi :\n\n> Traduis en anglais : [votre texte]',
        media: null
      };
    }

    if (q.indexOf('comment') !== -1 || q.indexOf('fonctionne') !== -1) {
      return {
        text: '## Comment fonctionne Rally\n\n' +
          'Rally est un reseau social qui rassemble les communautes autour de passions communes.\n\n' +
          '### Les essentiels\n\n' +
          '- **Creez votre profil** et rejoignez des groupes thematiques\n' +
          '- **Partagez posts, photos, videos et vocaux**\n' +
          '- **Decouvrez des evenements** pres de vous\n' +
          '- **Discutez** en prive ou avec Muntu AI (moi !)\n\n' +
          'Une question precise ?',
        media: null
      };
    }

    if (q.indexOf('bonjour') !== -1 || q.indexOf('salut') !== -1 || q.indexOf('hey') !== -1) {
      return { text: 'Bonjour ! Comment puis-je vous aider aujourd hui ?', media: null };
    }

    if (q.indexOf('merci') !== -1 || q.indexOf('thanks') !== -1) {
      return { text: 'Avec plaisir ! N hesitez pas si vous avez d autres questions.', media: null };
    }

    return {
      text: '## Bonne question\n\n' +
        'Concernant **« ' + Security.escapeHTML(userText) + ' »**, voici ce que je peux vous proposer :\n\n' +
        '1. Explorer la section **Explorer** du dashboard\n' +
        '2. Publier un post pour avoir l avis de la communaute\n' +
        '3. Me demander **une grille de photos**, **un vocal** ou **une video** pour illustrer\n\n' +
        '**Puis-je vous aider sur autre chose ?**',
      media: null
    };
  }

  /* ===== ENVOI ===== */
  function updateSendState() {
    const hasText = input.textContent.trim().length > 0 || input.querySelector('.rally-emoji-inline');
    sendBtn.disabled = !hasText;
  }

  input.addEventListener('input', updateSendState);

  input.addEventListener('paste', function (e) {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.textContent.trim() || input.querySelector('.rally-emoji-inline')) form.requestSubmit();
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (isStreaming) return;
    const rawText = input.textContent.trim();
    if (!rawText && !input.querySelector('.rally-emoji-inline')) return;

    let conv = getCurrentConversation();
    if (!conv) {
      conv = createConversation();
      bodyInner.innerHTML = '';
    }

    addUserBubble(rawText, true);
    input.innerHTML = '';
    updateSendState();

    streamAIResponse(rawText);
    if ('vibrate' in navigator) navigator.vibrate(10);
  });

  /* ===== OUVERTURE / FERMETURE ===== */
  function openPanel() {
    panel.classList.add('open');
    fab.classList.add('seen');
    document.body.style.overflow = 'hidden';

    if (conversations.length === 0) {
      createConversation();
      renderWelcome();
    } else {
      renderHistory();
      renderMessages();
    }

    if (window.innerWidth < 900) sidebar.classList.add('closed');
    setTimeout(function () { input.focus(); }, 350);
    if ('vibrate' in navigator) navigator.vibrate(10);
  }

  function closePanel() {
    panel.classList.remove('open');
    document.body.style.overflow = '';
    if (emojiPicker.classList.contains('show')) toggleEmojiPicker(false);
    if ('vibrate' in navigator) navigator.vibrate(8);
  }

  fab.addEventListener('click', function () {
    if (panel.classList.contains('open')) closePanel();
    else openPanel();
  });
  closeBtn.addEventListener('click', closePanel);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) closePanel();
  });

  function startNewChat() {
    createConversation();
    bodyInner.innerHTML = '';
    renderWelcome();
    input.innerHTML = '';
    updateSendState();
    input.focus();
    if (window.innerWidth < 900) sidebar.classList.add('closed');
    if ('vibrate' in navigator) navigator.vibrate(10);
  }

  clearBtn.addEventListener('click', startNewChat);
  newChatBtn.addEventListener('click', startNewChat);

  sidebarToggle.addEventListener('click', function () {
    sidebar.classList.toggle('closed');
  });

  /* ===== EMOJI PICKER ===== */
  let currentEmojiCat = 'faces';

  function renderEmojis(cat) {
    const list = RALLY_EMOJIS[cat] || [];
    emojiGrid.innerHTML = '';
    list.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emoji-item';
      btn.setAttribute('aria-label', item.label);
      btn.dataset.emojiSvg = item.svg();
      btn.innerHTML = btn.dataset.emojiSvg;
      btn.addEventListener('click', function () {
        insertEmoji(item, btn.dataset.emojiSvg);
      });
      emojiGrid.appendChild(btn);
    });
  }

  function cloneSvgFresh(svgStr) {
    const wrap = document.createElement('div');
    wrap.innerHTML = svgStr.trim();
    const svg = wrap.firstElementChild;
    if (!svg) return null;
    const oldG = svg.querySelector('linearGradient');
    if (oldG && oldG.id) {
      const oldId = oldG.id;
      gradCounter++;
      const newId = 'mei' + gradCounter;
      oldG.id = newId;
      svg.querySelectorAll('*').forEach(function (el) {
        ['fill', 'stroke'].forEach(function (a) {
          const v = el.getAttribute(a);
          if (v && v.indexOf('url(#' + oldId + ')') !== -1) {
            el.setAttribute(a, v.split('url(#' + oldId + ')').join('url(#' + newId + ')'));
          }
        });
      });
    }
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('rally-emoji-inline');
    svg.style.cssText = 'display:block; width:100%; height:100%;';
    return svg;
  }

  function insertEmoji(item, svgString) {
    const svgNode = cloneSvgFresh(svgString);
    if (!svgNode) return;
    const wrapper = document.createElement('span');
    wrapper.className = 'rally-emoji-inline';
    wrapper.setAttribute('aria-label', item.label);
    wrapper.appendChild(svgNode);
    input.focus();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && input.contains(sel.anchorNode)) {
      const r = sel.getRangeAt(0);
      r.deleteContents();
      r.insertNode(wrapper);
      r.setStartAfter(wrapper);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    } else {
      input.appendChild(wrapper);
    }
    const space = document.createTextNode('\u00A0');
    if (wrapper.nextSibling) wrapper.parentNode.insertBefore(space, wrapper.nextSibling);
    else wrapper.parentNode.appendChild(space);
    updateSendState();
    toggleEmojiPicker(false);
    if ('vibrate' in navigator) navigator.vibrate(8);
  }

  function toggleEmojiPicker(force) {
    const show = force !== undefined ? force : !emojiPicker.classList.contains('show');
    emojiPicker.classList.toggle('show', show);
    if (show) renderEmojis(currentEmojiCat);
  }

  emojiBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    toggleEmojiPicker();
  });

  emojiPicker.addEventListener('click', function (e) {
    const tab = e.target.closest('.emoji-tab');
    if (!tab) return;
    emojiPicker.querySelectorAll('.emoji-tab').forEach(function (t) { t.classList.remove('active'); });
    tab.classList.add('active');
    currentEmojiCat = tab.dataset.cat;
    renderEmojis(currentEmojiCat);
  });

  document.addEventListener('click', function (e) {
    if (!emojiPicker.classList.contains('show')) return;
    if (emojiPicker.contains(e.target) || emojiBtn.contains(e.target)) return;
    toggleEmojiPicker(false);
  });

  function scrollBody() {
    requestAnimationFrame(function () {
      bodyScroll.scrollTo({ top: bodyScroll.scrollHeight, behavior: 'smooth' });
    });
  }
});