window.RallyConversations = {
  getAll: function() {
    try { return JSON.parse(localStorage.getItem('rally_conversations') || '{}'); }
    catch (e) { return {}; }
  },
  get: function(id) {
    const all = this.getAll();
    return all[id] || { messages: [], lastMessage: null, lastTime: 0 };
  },
  addMessage: function(id, role, content) {
    const all = this.getAll();
    if (!all[id]) all[id] = { messages: [], lastMessage: null, lastTime: 0 };
    all[id].messages.push({ role: role, content: content, timestamp: Date.now() });
    all[id].lastMessage = content.substring(0, 60);
    all[id].lastTime = Date.now();
    localStorage.setItem('rally_conversations', JSON.stringify(all));
  },
  getRecent: function() {
    const all = this.getAll();
    return Object.keys(all).map(id => ({
      id: id,
      lastMessage: all[id].lastMessage,
      lastTime: all[id].lastTime
    })).sort((a, b) => b.lastTime - a.lastTime);
  }
};
