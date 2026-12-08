// js/pwa.js
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('✅ Service Worker enregistré.', reg))
            .catch(err => console.error('❌ Erreur Service Worker:', err));
    });
}

// Gestion de l'invite d'installation (optionnel)
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // Tu peux afficher un bouton "Installer l'app" ici si tu veux
    console.log('📱 Prêt à installer la PWA');
});