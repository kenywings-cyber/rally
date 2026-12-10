// ==========================================
// INTERACTIONS UI - Rally
// Rend les éléments cliquables sans casser le HTML
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

  // 1. CLIC SUR UNE IMAGE DE POST (Ouvre en grand)
  document.querySelectorAll('.image-cell, .photo-cell, .chat-img').forEach(el => {
    el.style.cursor = 'pointer'; // Change le curseur pour montrer que c'est cliquable
    el.addEventListener('click', function() {
      // Création d'un overlay (fond noir)
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);z-index:9999;display:flex;align-items:center;justify-content:center;cursor:zoom-out;';
      
      // Création de l'image en grand
      const img = document.createElement('img');
      img.src = this.style.backgroundImage.slice(5, -2); // Extrait l'URL de l'image
      img.style.cssText = 'max-width:90%;max-height:90%;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,0.5);';
      
      overlay.appendChild(img);
      document.body.appendChild(overlay);
      
      // Fermer l'overlay au clic
      overlay.addEventListener('click', () => overlay.remove());
    });
  });

  // 2. CLIC SUR UN AVATAR (Ouvre le profil)
  document.querySelectorAll('.post-avatar, .creator-avatar, .msg-avatar').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function(e) {
      e.stopPropagation(); // Évite de déclencher le clic du post
      const name = this.textContent.trim() || 'cet utilisateur';
      // Pour l'instant on affiche une alerte, plus tard on ouvrira un vrai modal
      alert(`Le profil de ${name} s'ouvrira ici.`);
    });
  });

  // 3. CLIC SUR UN POST ENTIER (Ouvre les commentaires)
  document.querySelectorAll('.post').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', function(e) {
      // Si on clique sur un bouton (like, partage), on ne fait rien
      if (e.target.closest('button')) return; 
      
      // Sinon, on simule l'ouverture des commentaires
      const content = this.querySelector('.post-content')?.textContent || '';
      alert(`Vue détaillée du post :\n"${content.substring(0, 50)}..."`);
    });
  });

});
