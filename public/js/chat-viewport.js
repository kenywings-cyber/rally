// Cale la page de chat sur la hauteur réellement visible (barre d'adresse,
// clavier) : la barre de saisie reste toujours à l'écran.
(function () {
  var body = document.body;
  var vv = window.visualViewport;
  function fit() {
    var h = vv ? vv.height : window.innerHeight;
    body.style.setProperty('--app-h', Math.round(h) + 'px');
    body.style.top = vv ? Math.round(vv.offsetTop) + 'px' : '0';
    body.classList.add('vv');
    var m = document.getElementById('chatMessages');
    if (m && m.scrollHeight - m.scrollTop - m.clientHeight < 160) m.scrollTop = m.scrollHeight;
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
})();
