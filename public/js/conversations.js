// Gestionnaire de conversations (IA et Muntu) stockées dans le localStorage
window.RallyConversations = {
  // Récupérer toutes les conversations
  getAll: function() {
    try {
      return JSON.parse(localStorage.getItem('rally_conversations') || '{}');
    } catch (e) { return {}; }
  },

  // Récupérer une conversation spécifique (par ID)
  get: function(id) {
    const all = this.getAll();
    return all[id] || { messages: [], lastMessage: null, lastTime: 0 };
  },

  // Ajouter un message à une conversation
  addMessage: function(id, role, content) {
    const all = this.getAll();
    if (!all[id]) {
      all[id] = { messages: [], lastMessage: null, lastTime: 0 };
    }
    const msg = { role: role, content: content, timestamp: Date.now() };
    all[id].messages.push(msg);
    all[id].lastMessage = content.substring(0, 50);
    all[id].lastTime = Date.now();
    localStorage.setItem('rally_conversations', JSON.stringify(all));
  },

  // Récupérer la liste des conversations récentes (pour le feed)
  getRecent: function() {
    const all = this.getAll();
    return Object.keys(all).map(id => ({
      id: id,
      lastMessage: all[id].lastMessage,
      lastTime: all[id].lastTime
    })).sort((a, b) => b.lastTime - a.lastTime);
  }
};
