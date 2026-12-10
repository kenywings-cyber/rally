// ==========================================
// INTERACTIONS UI - Rally (Version Fluide)
// ==========================================

document.addEventListener('DOMContentLoaded', () => {

  const lightbox = document.createElement('div');
  lightbox.id = 'rally-lightbox';
  lightbox.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.85);backdrop-filter:blur(5px);z-index:9999;display:flex;align-items:center;justify-content:center;opacity:0;pointer-events:none;transition:opacity 0.3s ease;';
  
  const lightboxImg = document.createElement('img');
  lightboxImg.style.cssText = 'max-width:90%;max-height:85%;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,0.5);transform:scale(0.9);transition:transform 0.3s cubic-bezier(0.175,0.885,0.32,1.275);object-fit:contain;';
  
  lightbox.appendChild(lightboxImg);
  document.body.appendChild(lightbox);

  function openLightbox(src) {
    if (!src) return;
    lightboxImg.src = src;
    lightbox.style.opacity = '1';
    lightbox.style.pointerEvents = 'auto';
    lightboxImg.style.transform = 'scale(1)';
  }

  function closeLightbox() {
    lightbox.style.opacity = '0';
    lightbox.style.pointerEvents = 'none';
    lightboxImg.style.transform = 'scale(0.9)';
  }

  lightbox.addEventListener('click', closeLightbox);

  document.querySelectorAll('.image-cell, .photo-cell, .chat-img').forEach(el => {
    el.style.cursor = 'zoom-in';
    el.addEventListener('click', function(e) {
      e.stopPropagation();
      const bg = this.style.backgroundImage;
      if (bg && bg !== 'none') {
        const url = bg.slice(5, -2).replace(/['"]/g, '');
        openLightbox(url);
      }
    });
  });

  document.querySelectorAll('.post-avatar, .creator-avatar, .msg-avatar, .story-img').forEach(el => {
    el.style.cursor = 'zoom-in';
    el.addEventListener('click', function(e) {
      e.stopPropagation();
      const imgInside = this.querySelector('img');
      if (imgInside && imgInside.src) {
        openLightbox(imgInside.src);
      } else {
        const bg = this.style.backgroundImage;
        if (bg && bg !== 'none') {
          const url = bg.slice(5, -2).replace(/['"]/g, '');
          openLightbox(url);
        } else {
          const color = getComputedStyle(this).backgroundColor;
          const text = this.textContent.trim();
          const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><rect width="150" height="150" fill="' + color + '"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="50" fill="white" font-family="sans-serif" font-weight="bold">' + text + '</text></svg>';
          openLightbox('data:image/svg+xml;utf8,' + encodeURIComponent(svg));
        }
      }
    });
  });

});
