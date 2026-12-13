// Filets de sécurité : si format.js ou realtime.js n'a pas chargé (cache périmé, fichier absent), le chat marche quand même.
if (!window.Fmt) {
  const two = (n) => String(n).padStart(2, '0');
  window.Fmt = {
    clock: (ts) => { const d = new Date(ts); return two(d.getHours()) + ':' + two(d.getMinutes()); },
    short: (ts) => (ts ? new Date(ts).toLocaleDateString('fr-FR') : ''),
    ago: (ts) => new Date(ts).toLocaleString('fr-FR'),
    initials: (n) => String(n || '?').trim().slice(0, 2).toUpperCase() || '?',
    colorClass: (id) => 'a' + ((Number(id) % 4) + 1)
  };
}
if (!window.Realtime) window.Realtime = { on() {}, send() { return false; }, start() {} };

function showFatal(err) {
  console.error(err);
  const box = document.getElementById('chatMessages');
  if (!box) return;
  const d = document.createElement('div');
  d.style.cssText = 'margin:16px;padding:12px 14px;border-radius:12px;background:#FEF3F2;color:#B42318;font-size:13px;line-height:1.4';
  d.textContent = 'Le chat n’a pas pu s’ouvrir : ' + (err && err.message ? err.message : err) + '. Rechargez la page.';
  box.appendChild(d);
}
document.addEventListener('DOMContentLoaded', () => { chatInit().catch(showFatal); });

async function chatInit() {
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
  if (typingRow) typingRow.style.display = 'none';

  const fmtTime = (ts) => Fmt.clock(ts);
  const scrollBottom = () => messagesEl.scrollTo({ top: messagesEl.scrollHeight, behavior: 'smooth' });
  const mdSafe = (t) => Security.escapeHTML(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');

  // Retourne la ligne ajoutée (pour pouvoir marquer un envoi en échec)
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
    return row;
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
  let lastTypingSent = 0, typingHide = null;

  input.addEventListener('input', () => {
    updateSend();
    // "en train d'écrire…" vers l'autre personne (max 1 signal / 2 s)
    if (!isAI && Date.now() - lastTypingSent > 2000 && input.textContent.trim()) {
      lastTypingSent = Date.now();
      Realtime.send({ type: 'typing', to: peerId });
    }
  });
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
    return sendToHuman(text);
  });

  /* ===== Chat humain : envoi réel + temps réel ===== */
  async function sendToHuman(text) {
    const row = addMessage(true, text, Date.now());
    const tick = row.querySelector('.read-tick');
    if (tick) tick.textContent = '…'; // en cours d'envoi
    try {
      const m = await Api.post('/api/messages', { to: peerId, body: text });
      if (tick) { tick.textContent = '✓'; row.dataset.mid = m.id; }
    } catch (err) {
      row.classList.add('failed');
      if (tick) tick.textContent = '⚠ non envoyé';
      row.querySelector('.bubble').style.opacity = '.6';
      if (err.status === 401) window.location.href = 'index.html';
    }
  }

  function showTyping() {
    if (!typingRow) return;
    typingRow.style.display = 'flex';
    scrollBottom();
    clearTimeout(typingHide);
    typingHide = setTimeout(() => { typingRow.style.display = 'none'; }, 3500);
  }

  function markReadSoon() {
    Api.post('/api/read', { peer: peerId }).catch(() => {});
  }

  /* ===== Chat IA (avec sauvegarde) ===== */
  const history = [];
  async function sendToAI(text) {
    addMessage(true, text, Date.now());
    history.push({ role: 'user', content: text });
    if (window.RallyConversations) RallyConversations.addMessage(aiModel.id, 'user', text);

    typingRow.style.display = 'flex';
    scrollBottom();
    try {
      const r = await Api.post('/api/ai', { messages: history.slice(-20) });
      history.push({ role: 'assistant', content: r.text });
      addMessage(false, r.text, Date.now(), true);
      if (window.RallyConversations) RallyConversations.addMessage(aiModel.id, 'assistant', r.text);
    } catch (err) {
      history.pop();
      // Message d'erreur affiché mais NON sauvegardé : il ne doit pas polluer l'historique envoyé à l'IA
      const errMsg = err.status === 503
        ? "L'assistant IA n'est pas encore configuré sur le serveur."
        : err.status === 429
          ? 'Doucement : trop de messages à la suite. Réessayez dans une minute.'
          : "Désolé, je ne peux pas répondre pour l'instant. Réessayez dans un instant.";
      addMessage(false, errMsg, Date.now());
    } finally {
      typingRow.style.display = 'none';
    }
  }

  /* ===== Initialisation ===== */
  if (isAI) {
    setHeader(aiModel.name, aiModel.tagline + ' · ' + aiModel.company, 'ai-avatar',
      aiModel.name.slice(0, 2).toUpperCase(), 'images/ai-icons/' + aiModel.icon + '.jpg');

    const conv = window.RallyConversations ? RallyConversations.get(aiModel.id) : { messages: [] };
    if (conv.messages.length === 0) {
      addMessage(false, aiModel.greeting, Date.now());
    } else {
      conv.messages.forEach((m) => {
        addMessage(m.role === 'user', m.content, m.timestamp, m.role === 'assistant');
        history.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content });
      });
    }
  } else {
    let data;
    try { data = await Api.get('/api/messages/' + peerId); }
    catch (e) { window.location.href = 'dashboard.html'; return; }
    const p = data.peer;
    setHeader(p.name, p.online ? 'En ligne' : 'Hors ligne', Fmt.colorClass(p.id),
      Fmt.initials(p.name), null);
    data.messages.forEach((m) => addMessage(m.from_id === me.id, m.body, m.created_at));

    Realtime.on('message', (d) => {
      const m = d.message;
      if (!m || m.from_id !== peerId) return;
      if (typingRow) typingRow.style.display = 'none';
      addMessage(false, m.body, m.created_at);
      markReadSoon();
    });
    Realtime.on('typing', (d) => { if (d.from === peerId) showTyping(); });
    Realtime.on('presence', (d) => {
      if (d.id === peerId) $('peerStatus').textContent = d.online ? 'En ligne' : 'Hors ligne';
    });
    // Après une coupure réseau : on récupère les messages manqués
    let wasClosed = false;
    Realtime.on('close', () => { wasClosed = true; });
    Realtime.on('open', async () => {
      if (!wasClosed) return;
      wasClosed = false;
      try {
        const fresh = await Api.get('/api/messages/' + peerId);
        messagesEl.querySelectorAll('.msg-row').forEach((r) => { if (r !== typingRow) r.remove(); });
        fresh.messages.forEach((m) => addMessage(m.from_id === me.id, m.body, m.created_at));
        $('peerStatus').textContent = fresh.peer.online ? 'En ligne' : 'Hors ligne';
      } catch (e) { /* on réessaiera à la prochaine reconnexion */ }
    });
    Realtime.start();
  }
  updateSend();
}
