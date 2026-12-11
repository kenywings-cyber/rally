document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     ===== HAPTIC =====
     ============================================================ */
  let hasUserInteracted = false;
  ['click', 'touchstart', 'keydown'].forEach(evt => {
    document.addEventListener(evt, () => { hasUserInteracted = true; }, { once: true, passive: true });
  });
  function haptic(pattern) {
    if (!hasUserInteracted) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try { navigator.vibrate(pattern); } catch (e) {}
  }

  /* ============================================================
     ===== RÉFÉRENCES DOM =====
     ============================================================ */
  const steps = {
    login:   document.getElementById('step-login'),
    success: document.getElementById('step-success')
  };

  const obProgress = document.getElementById('obProgress');
  const obProgressFill = document.getElementById('obProgressFill');

  const loginCard = document.getElementById('step-login');
  const authSubtitle = document.getElementById('authSubtitle');
  const authFooterLink = document.getElementById('authFooterLink');
  const loginSubmit = document.getElementById('submitBtn');
  const signupNameField = document.getElementById('signupNameField');
  const signupConfirmField = document.getElementById('signupConfirmField');
  const signupTerms = document.getElementById('signupTerms');
  const loginRowBetween = document.getElementById('loginRowBetween');
  const authDivider = document.getElementById('authDivider');
  const pwStrengthBar = document.getElementById('pwStrengthBar');
  const fullNameInput = document.getElementById('fullName');
  const confirmPwInput = document.getElementById('confirmPw');
  const acceptTermsInput = document.getElementById('acceptTerms');
  const passwordInput = document.getElementById('password');
  const emailInput = document.getElementById('email');
  const alertBox = document.getElementById('alert');

  let authMode = 'login'; // 'login' ou 'signup'

  /* ============================================================
     ===== AFFICHAGE DES ÉTAPES =====
     ============================================================ */
  function showStep(name) {
    Object.values(steps).forEach(el => { if (el) el.style.display = 'none'; });
    if (!steps[name]) return;
    steps[name].style.display = 'block';

    // Plus d'étapes factices : la barre de progression reste masquée
    if (obProgress) obProgress.style.display = 'none';
    if (obProgressFill) obProgressFill.style.width = '0%';

    window.scrollTo({ top: 0, behavior: 'smooth' });
    haptic(8);
  }

  function showAlert(msg, type) {
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.className = 'alert show ' + type;
  }

  function clearAlert() {
    if (!alertBox) return;
    alertBox.className = 'alert';
    alertBox.textContent = '';
  }

  /* ============================================================
     ===== DÉJÀ CONNECTÉ ? (session vérifiée par le serveur) =====
     ============================================================ */
  if (window.Api) {
    Api.me().then(() => { window.location.href = 'dashboard.html'; }).catch(() => {});
  }

  /* ============================================================
     ===== MODE LOGIN / SIGNUP =====
     ============================================================ */
  function setAuthMode(mode) {
    authMode = mode;

    if (mode === 'signup') {
      loginCard.classList.add('mode-signup');
      authSubtitle.textContent = 'Créez votre compte et rejoignez le mouvement.';
      loginSubmit.textContent = 'Créer mon compte';
      signupNameField.style.display = '';
      signupConfirmField.style.display = '';
      signupTerms.style.display = '';
      pwStrengthBar.style.display = '';
      loginRowBetween.style.display = 'none';
      authDivider.textContent = 'ou inscrivez-vous';
      authFooterLink.innerHTML = 'Déjà membre ? <a href="#" id="toggleAuthMode">Se connecter</a>';
      passwordInput.setAttribute('autocomplete', 'new-password');
      if (fullNameInput) fullNameInput.required = true;
      if (confirmPwInput) confirmPwInput.required = true;
    } else {
      loginCard.classList.remove('mode-signup');
      authSubtitle.textContent = 'Rejoignez le mouvement. Ensemble, plus fort.';
      loginSubmit.textContent = 'Se connecter';
      signupNameField.style.display = 'none';
      signupConfirmField.style.display = 'none';
      signupTerms.style.display = 'none';
      pwStrengthBar.style.display = 'none';
      const fill = document.getElementById('pwStrengthFill');
      const label = document.getElementById('pwStrengthLabel');
      if (fill) fill.style.width = '0%';
      if (label) label.textContent = '';
      loginRowBetween.style.display = '';
      authDivider.textContent = 'ou';
      authFooterLink.innerHTML = 'Pas encore de compte ? <a href="#" id="toggleAuthMode">Rejoindre Rally</a>';
      passwordInput.setAttribute('autocomplete', 'current-password');
      if (fullNameInput) fullNameInput.required = false;
      if (confirmPwInput) confirmPwInput.required = false;
    }

    // Rebind du nouveau lien de bascule
    document.getElementById('toggleAuthMode')?.addEventListener('click', (e) => {
      e.preventDefault();
      setAuthMode(authMode === 'login' ? 'signup' : 'login');
      haptic(10);
    });

    clearAlert();
  }

  // Afficher / masquer le mot de passe
  document.getElementById('togglePw')?.addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
  });

  // Avertissement Verr. Maj.
  passwordInput?.addEventListener('keyup', (e) => {
    document.getElementById('capsWarning')?.classList.toggle('show', e.getModifierState('CapsLock'));
  });

  // Indicateur de force du mot de passe (inscription uniquement)
  const strengthColors = ['#DC2626', '#F59E0B', '#EAB308', '#22C55E', '#16A34A'];
  const strengthTexts = ['Très faible', 'Faible', 'Moyen', 'Fort', 'Excellent'];
  passwordInput?.addEventListener('input', () => {
    if (authMode !== 'signup') return;
    const score = Security.passwordStrength(passwordInput.value);
    const fill = document.getElementById('pwStrengthFill');
    const label = document.getElementById('pwStrengthLabel');
    if (fill) {
      fill.style.width = ((score / 4) * 100) + '%';
      fill.style.background = strengthColors[score];
    }
    if (label) {
      label.textContent = passwordInput.value ? 'Force : ' + strengthTexts[score] : '';
      label.style.color = strengthColors[score];
    }
  });

  // Les liens "#" (conditions, confidentialité) ne doivent pas faire sauter la page
  document.querySelectorAll('a[href="#"]').forEach(a => {
    if (a.id === 'toggleAuthMode') return;
    a.addEventListener('click', (e) => e.preventDefault());
  });

  /* ============================================================
     ===== CONNEXION SOCIALE (Google / Apple) =====
     Le serveur dit quels fournisseurs sont configurés ; sinon on prévient poliment.
     ============================================================ */
  let socialProviders = null;
  fetch('/api/auth/providers', { credentials: 'same-origin' })
    .then(r => r.json()).then(p => { socialProviders = p; }).catch(() => {});

  document.querySelectorAll('[data-social]').forEach(btn => {
    btn.addEventListener('click', () => {
      const provider = btn.dataset.social;
      haptic(10);
      if (socialProviders && socialProviders[provider]) {
        window.location.href = '/api/auth/' + provider;
      } else {
        showAlert('La connexion avec ' + (provider === 'apple' ? 'Apple' : 'Google') + ' arrive bientôt. Utilisez votre email pour le moment.', 'error');
      }
    });
  });

  // Retour d'un échec OAuth : /index.html?oauth_error=...
  (function () {
    const code = new URLSearchParams(location.search).get('oauth_error');
    if (!code) return;
    const msgs = {
      denied: 'Connexion annulée.',
      email: "Ce compte n'a pas d'adresse email vérifiée. Utilisez votre email pour vous inscrire.",
      config: "Cette connexion n'est pas encore disponible.",
      state: 'La connexion a expiré. Réessayez.',
      exchange: 'La connexion a échoué. Réessayez dans un instant.',
      account: 'Impossible de créer le compte. Réessayez.'
    };
    showAlert(msgs[code] || 'La connexion a échoué.', 'error');
    history.replaceState(null, '', location.pathname);
  })();

  /* ============================================================
     ===== SOUMISSION LOGIN / SIGNUP (vrai serveur) =====
     ============================================================ */
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    // Validations rapides côté client (le serveur revérifie tout)
    if (!Security.isValidEmail(email)) {
      return showAlert('Adresse email invalide.', 'error');
    }
    if (password.length < 8) {
      return showAlert('Mot de passe trop court (8 caractères min).', 'error');
    }

    if (authMode === 'signup') {
      if (fullNameInput.value.trim().length < 2) {
        return showAlert('Entrez votre nom complet.', 'error');
      }
      if (Security.passwordStrength(password) < 3) {
        return showAlert('Mot de passe trop faible. Utilisez majuscules, chiffres et symboles.', 'error');
      }
      if (password !== confirmPwInput.value) {
        return showAlert('Les mots de passe ne correspondent pas.', 'error');
      }
      if (!acceptTermsInput.checked) {
        return showAlert('Vous devez accepter les conditions d\'utilisation.', 'error');
      }
    }

    const wasSignup = authMode === 'signup';
    loginSubmit.disabled = true;
    loginSubmit.classList.add('loading');
    loginSubmit.textContent = wasSignup ? 'Création...' : 'Connexion...';

    try {
      const body = wasSignup
        ? { email: email, password: password, name: fullNameInput.value.trim() }
        : { email: email, password: password };

      const me = await Api.post(wasSignup ? '/api/signup' : '/api/login', body);

      // Cache d'affichage uniquement : la vraie session est le cookie HttpOnly du serveur
      sessionStorage.setItem('rally_session', JSON.stringify({
        email: me.email,
        name: me.name,
        exp: Date.now() + 3600000
      }));

      // On vide le mot de passe de la mémoire du formulaire
      passwordInput.value = '';
      if (confirmPwInput) confirmPwInput.value = '';

      haptic([20, 40, 20]);

      if (wasSignup && steps.success) {
        showStep('success');
      } else {
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      showAlert(err.message || 'Une erreur est survenue.', 'error');
      haptic([20, 40, 20]);
    } finally {
      loginSubmit.disabled = false;
      loginSubmit.classList.remove('loading');
      loginSubmit.textContent = authMode === 'signup' ? 'Créer mon compte' : 'Se connecter';
    }
  });

  /* ============================================================
     ===== ÉTAPE FINALE : SUCCÈS =====
     ============================================================ */
  document.getElementById('goToDashboard')?.addEventListener('click', () => {
    haptic([20, 40, 20]);
    window.location.href = 'dashboard.html';
  });

  /* ============================================================
     ===== INITIALISATION =====
     ============================================================ */
  showStep('login');
  setAuthMode('login');
});