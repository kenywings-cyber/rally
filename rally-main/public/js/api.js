const Api = (function () {
  let csrf = null;
  let mePromise = null;

  async function raw(method, url, body) {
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

  // Le jeton CSRF vient de /api/me. On l'attend toujours avant une écriture :
  // plus de "Requête refusée (CSRF)" si un script poste avant la fin du chargement.
  async function ensureCsrf() {
    if (!csrf) await me();
  }

  function me(force) {
    if (!mePromise || force) {
      mePromise = raw('GET', '/api/me').then(function (m) { csrf = m.csrf; return m; })
        .catch(function (e) { mePromise = null; throw e; });
    }
    return mePromise;
  }

  async function write(method, u, b) {
    // login / signup / forgot / reset n'ont pas besoin de session : pas de /api/me avant
    if (!/^\/api\/(login|signup|forgot|reset)$/.test(u)) await ensureCsrf();
    try {
      return await raw(method, u, b === undefined ? {} : b);
    } catch (e) {
      // le jeton a pu changer (nouvelle session) : on le redemande une fois
      if (e.status === 403 && /CSRF/.test(e.message)) {
        await me(true);
        return raw(method, u, b === undefined ? {} : b);
      }
      throw e;
    }
  }

  return {
    get: function (u) { return raw('GET', u); },
    post: function (u, b) { return write('POST', u, b); },
    del: function (u) { return write('DELETE', u, {}); },
    me: me
  };
})();
window.Api = Api;
