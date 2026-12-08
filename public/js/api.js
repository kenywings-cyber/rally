const Api = (function () {
  let csrf = null;
  async function req(method, url, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (csrf && method !== 'GET') headers['X-CSRF-Token'] = csrf;
    const r = await fetch(url, {
      method, headers, credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await r.json(); } catch (e) {}
    if (!r.ok) {
      const err = new Error(data.error || 'Erreur réseau.');
      err.status = r.status;
      throw err;
    }
    return data;
  }
  return {
    get: function (u) { return req('GET', u); },
    post: function (u, b) { return req('POST', u, b || {}); },
    me: async function () { const m = await req('GET', '/api/me'); csrf = m.csrf; return m; }
  };
})();
window.Api = Api;
