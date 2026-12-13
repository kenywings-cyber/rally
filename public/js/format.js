// Formats de date partagés (fr-FR)
window.Fmt = (function () {
  const two = (n) => String(n).padStart(2, '0');
  function clock(ts) {
    const d = new Date(ts);
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }
  // "14:32" aujourd'hui, "Hier", sinon "03/12"
  function short(ts) {
    if (!ts) return '';
    const d = new Date(ts), now = new Date();
    const sameDay = (a, b) => a.toDateString() === b.toDateString();
    if (sameDay(d, now)) return clock(ts);
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return 'Hier';
    return two(d.getDate()) + '/' + two(d.getMonth() + 1);
  }
  // "à l'instant", "il y a 12 min", "il y a 3 h", "il y a 2 j", puis la date
  function ago(ts) {
    const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (s < 45) return "à l'instant";
    if (s < 3600) return 'il y a ' + Math.max(1, Math.round(s / 60)) + ' min';
    if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
    if (s < 7 * 86400) return 'il y a ' + Math.round(s / 86400) + ' j';
    return 'le ' + short(ts);
  }
  const initials = (name) => String(name || '?').trim().slice(0, 2).toUpperCase() || '?';
  const colorClass = (id) => 'a' + ((Number(id) % 4) + 1);
  return { clock, short, ago, initials, colorClass };
})();
