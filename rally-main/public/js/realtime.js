// Connexion WebSocket unique, avec reconnexion automatique.
// Usage : Realtime.on('message', fn) ; Realtime.send({type:'typing', to:3}) ; Realtime.start()
window.Realtime = (function () {
  const handlers = {};
  let ws = null, tries = 0, timer = null, started = false;

  function emit(type, data) {
    (handlers[type] || []).forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } });
  }
  function on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); }

  function connect() {
    clearTimeout(timer);
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(proto + '//' + location.host + '/ws');
    ws.onopen = function () { tries = 0; emit('open', {}); };
    ws.onmessage = function (e) {
      try { const d = JSON.parse(e.data); if (d && d.type) emit(d.type, d); } catch (err) {}
    };
    ws.onclose = function () {
      ws = null;
      emit('close', {});
      if (!started) return;
      timer = setTimeout(connect, Math.min(15000, 1000 * Math.pow(2, tries++)));
    };
    ws.onerror = function () { try { ws.close(); } catch (e) {} };
  }

  function start() {
    if (started) return;
    started = true;
    connect();
    // au retour sur l'appli (mobile), on se reconnecte tout de suite
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { tries = 0; connect(); }
    });
    window.addEventListener('online', function () { tries = 0; connect(); });
  }

  function send(obj) {
    if (ws && ws.readyState === 1) { ws.send(JSON.stringify(obj)); return true; }
    return false;
  }
  return { on: on, start: start, send: send };
})();
