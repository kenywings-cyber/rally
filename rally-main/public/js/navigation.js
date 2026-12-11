document.addEventListener('DOMContentLoaded', () => {
  const navItems = document.querySelectorAll('.nav-item');
  const panels = document.querySelectorAll('.panel');

  navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      
      // 1. Mettre à jour les boutons
      navItems.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // 2. Afficher le bon panneau
      panels.forEach(p => {
        if (p.dataset.panel === target) {
          p.classList.add('active');
          p.style.display = 'block'; // Force l'affichage
        } else {
          p.classList.remove('active');
          p.style.display = 'none';
        }
      });
      
      // 3. Remonter en haut
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
      if ('vibrate' in navigator) navigator.vibrate(10);
    });
  });
});
