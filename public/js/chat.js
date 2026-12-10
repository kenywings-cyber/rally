document.addEventListener('DOMContentLoaded', async () => {
  let me;
  try { me = await Api.me(); } catch (e) { window.location.href = 'index.html'; return; }

  const params = new URLSearchParams(location.search);
  const aiId = params.get('ai');
  const peerId = parseInt(params.get('with'), 10);
  const aiModel = (aiId && window.AI_MODELS) ? window.AI_MODELS.find((m) => m.id === aiId) : null;
  const isAI = !!aiModel;
  if (!isAI && !Number.isInteger(peerId)) { window.location.href = 'dashboard.html'; return; }

  const $ = (id) => document.getElementById(id);
  const form = $('chatForm'), input = $('chatInput'), sendBtn = $('sendBtn');
  const messagesEl = $('chatMessages'), typingRow = $('typingRow');
  const peerAvatar = $('peerAvatar'), peerAvatarImg = $('peerAvatarImg'), peerAvatarText = $('peerAvatarText');

  $('backBtn').addEventListener('click', () => { window.location.href = 'dashboard.html'; });

  messagesEl.querySelectorAll('.msg-row').forEach((r) => { if (r !== typingRow) r.remove(); });
  typingRow.style.display = 'none';

  const fmtTime = (ts) => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const scrollBottom = () => messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  const mdSafe = (t) => Security.escapeHTML(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');

  function addMessage(mine, text, ts, rich) {
    const row = document.createElement('div');
    row.className = 'msg-row ' + (mine ? 'sent' : 'received');
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (rich) bubble.innerHTML = mdSafe(text); else bubble.textContent = text;
    const meta = document.createElement('div');
    meta.className = 'bubble-meta';
    meta.appendChild(document.createTextNode(fmtTime(ts) + ' '));
    if (mine) {
      const tick = document.createElement('span');
      tick.className = 'read-tick';
      tick.textContent = '✓';
      meta.appendChild(tick);
    }
    bubble.appendChild(meta);
    row.appendChild(bubble);
    messagesEl.insertBefore(row, typingRow);
    scrollBottom();
  }

  function setHeader(name, status, avatarClass, initials, imgSrc) {
    $('peerName').textContent = name;
    $('peerStatus').textContent = status;
    document.title = name + ' — Rally';
    peerAvatar.className = 'post-avatar ' + avatarClass;
    peerAvatarText.style.display = 'flex';
    peerAvatarText.textContent = initials;
    peerAvatarImg.style.display = 'none';
    if (imgSrc) {
      peerAvatarImg.onload = () => { peerAvatarImg.style.display = 'block'; peerAvatarText.style.display = 'none'; };
      peerAvatarImg.onerror = () => { peerAvatarImg.style.display = 'none'; peerAvatarText.style.display = 'flex'; };
      peerAvatarImg.alt = name;
      peerAvatarImg.src = imgSrc;
    }
  }

  const updateSend = () => { sendBtn.disabled = input.textContent.trim().length === 0; };
  let lastTypingSent = 0, ws = null;

  input.addEventListener('input', updateSend);
  input.addEventListener('paste', (e) => {
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.textContent.trim()) form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.textContent.trim();
    if (!text) return;
    input.textContent = '';
    sendBtn.disabled = true;
    if (isAI) return sendToAI(text);
    // ... (chat humain inchangé)
  });

  /* ===== Chat IA (avec sauvegarde) ===== */
  const history = [];
  async function sendToAI(text) {
    addMessage(true, text, Date.now());
    history.push({ role: 'user', content: text });
    
    if (window.RallyConversations) {
      RallyConversations.addMessage(aiModel.id, 'user', text);
    }

    typingRow.style.display = 'flex';
    scrollBottom();
    try {
      const r = await Api.post('/api/ai', { messages: history.slice(-20) });
      history.push({ role: 'assistant', content: r.text });
      addMessage(false, r.text, Date.now(), true);
      if (window.RallyConversations) {
        RallyConversations.addMessage(aiModel.id, 'assistant', r.text);
      }
    } catch (err) {
      history.pop();
      const errMsg = "Désolé, je ne peux pas répondre pour l'instant (clé API non configurée sur le serveur).";
      addMessage(false, errMsg, Date.now());
      if (window.RallyConversations) {
        RallyConversations.addMessage(aiModel.id, 'assistant', errMsg);
      }
    } finally {
      typingRow.style.display = 'none';
    }
  }

  /* ===== Initialisation ===== */
  if (isAI) {
    setHeader(aiModel.name, aiModel.tagline + ' · ' + aiModel.company, 'ai-avatar',
      aiModel.name.slice(0, 2).toUpperCase(), 'images/ai-icons/' + aiModel.icon + '.jpg');
    
    if (window.RallyConversations) {
      const conv = RallyConversations.get(aiModel.id);
      conv.messages.forEach(m => {
        addMessage(m.role === 'user', m.content, m.timestamp, m.role === 'assistant');
      });
    }
    
    addMessage(false, aiModel.greeting, Date.now());
  } else {
    let data;
    try { data = await Api.get('/api/messages/' + peerId); }
    catch (e) { window.location.href = 'dashboard.html'; return; }
    const p = data.peer;
    setHeader(p.name, p.online ? 'En ligne' : 'Hors ligne', 'a' + ((p.id % 4) + 1),
      p.name.trim().slice(0, 2).toUpperCase(), null);
    data.messages.forEach((m) => addMessage(m.from_id === me.id, m.body, m.created_at));
  }
  updateSend();
});
