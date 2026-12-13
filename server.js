require('dotenv').config();
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const cookie = require('cookie');
const { WebSocketServer } = require('ws');
const db = require('./db');
const sim = require('./sim');
const media = require('./media');

// Sur Railway on est toujours "en production", même si NODE_ENV n'est pas défini
const ON_RAILWAY = !!(process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_ENVIRONMENT_NAME || process.env.RAILWAY_PUBLIC_DOMAIN);
const PROD = process.env.NODE_ENV === 'production' || ON_RAILWAY;
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const DAY = 86400000;

/* ---------- Utilitaires ---------- */
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rnd = (n) => crypto.randomBytes(n).toString('base64url');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const fail = (res, code, error) => res.status(code).json({ error });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const PERSONAS = {
  default: "Tu es l'assistant IA de l'application Rally. Réponds en français, de façon claire et concise.",
  muntu: "Tu es Muntu AI, l'assistant du réseau social Rally (communautés autour de passions communes : posts, photos, vocaux, événements). Réponds en français, de façon chaleureuse, claire et concise. N'invente jamais d'événements, de chiffres ou de fonctionnalités de Rally que tu ne connais pas ; dis-le simplement si tu ne sais pas."
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DUMMY_HASH = bcrypt.hashSync('mot-de-passe-factice', 12); // égalise le temps de réponse

function strongEnough(p) {
  if (typeof p !== 'string' || p.length < 8 || p.length > 72) return false;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  return kinds >= 3;
}

async function startSession(res, userId) {
  const token = rnd(32);
  const csrf = rnd(24);
  await db.query('INSERT INTO sessions(token_hash, csrf, expires_at, user_id) VALUES($1,$2,$3,$4)',
    [sha(token), csrf, Date.now() + 7 * DAY, userId]);
  res.append('Set-Cookie', cookie.serialize('rally_sid', token, {
    httpOnly: true, secure: PROD, sameSite: 'strict', path: '/', maxAge: 7 * 86400
  }));
  return csrf;
}

async function getSession(req) {
  const token = cookie.parse(req.headers.cookie || '').rally_sid;
  if (!token) return null;
  const row = await db.one(`SELECT s.csrf, s.expires_at, u.id, u.email, u.name
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1`, [sha(token)]);
  return row && row.expires_at > Date.now() ? row : null;
}

const auth = wrap(async (req, res, next) => {
  const s = await getSession(req);
  if (!s) return fail(res, 401, 'Non connecté.');
  if (!['GET', 'HEAD'].includes(req.method) && !safeEqual(req.headers['x-csrf-token'] || '', s.csrf)) {
    return fail(res, 403, 'Requête refusée (CSRF).');
  }
  req.user = s;
  next();
});

/* ---------- App + en-têtes de sécurité ---------- */
const app = express();
if (PROD) app.set('trust proxy', 1);
app.get('/healthz', (req, res) => res.type('text').send('ok')); // utilisé par Railway
app.use(helmet({
  // YouTube refuse de lire une vidéo intégrée si la page n'envoie aucun Referer (helmet met no-referrer par défaut)
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ['https://fonts.gstatic.com'],
      // toutes les images https : la banque de contenus peut venir de n'importe quel site (les utilisateurs, eux, ne peuvent pas injecter d'images)
      imgSrc: ["'self'", 'data:', 'https:'],
      // lecteurs intégrés : seulement YouTube (sans cookies) et Spotify
      frameSrc: ['https://www.youtube-nocookie.com', 'https://open.spotify.com'],
      // 'self' suffit sur les navigateurs récents ; on ajoute le ws(s):// du site pour les anciens Safari
      connectSrc: ["'self'", (req) => (/^[a-z0-9.:-]+$/i.test(req.headers.host || '') ? (PROD ? 'wss://' : 'ws://') + req.headers.host : "'self'")],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: PROD ? [] : null
    }
  }
}));
app.use(express.json({ limit: '10kb' }));

// Anti-CSRF : une requête qui modifie des données doit venir de notre propre site.
// Exception : le retour d'Apple (form_post) arrive depuis appleid.apple.com ; il est
// protégé par le paramètre `state` + le cookie rally_oauth (voir plus bas).
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.path === '/api/auth/apple/callback') return next();
  try {
    const o = req.headers.origin;
    if (o && new URL(o).host !== req.headers.host) return fail(res, 403, 'Origine refusée.');
  } catch { return fail(res, 403, 'Origine refusée.'); }
  next();
});

/* ---------- Limiteurs ---------- */
const tooMany = { error: 'Trop de tentatives. Réessayez plus tard.' };
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: tooMany });
const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, message: tooMany,
  keyGenerator: (req) => 'e:' + String(req.body?.email || '').toLowerCase().slice(0, 254)
});
const userLimiter = (limit) => rateLimit({
  windowMs: 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Doucement, trop de requêtes.' },
  keyGenerator: (req) => 'u:' + req.user.id
});

/* ---------- Auth (email + mot de passe) ---------- */
app.post('/api/signup', authLimiter, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const name = String(req.body.name || '').trim();
  const password = req.body.password;
  if (!EMAIL_RE.test(email) || email.length > 254) return fail(res, 400, 'Adresse email invalide.');
  if (name.length < 2 || name.length > 60) return fail(res, 400, 'Nom invalide (2 à 60 caractères).');
  if (!strongEnough(password)) return fail(res, 400, 'Mot de passe trop faible (8 à 72 caractères, 3 types parmi minuscules, majuscules, chiffres, symboles).');
  const hash = await bcrypt.hash(password, 12);
  let id;
  try {
    const r = await db.one('INSERT INTO users(email, name, pass_hash, created_at) VALUES($1,$2,$3,$4) RETURNING id',
      [email, name, hash, Date.now()]);
    id = r.id;
  } catch (e) {
    if (e.code === '23505') return fail(res, 409, 'Inscription impossible avec ces informations.'); // email déjà pris
    throw e; // vraie erreur (base inaccessible, etc.) : visible dans les logs, pas masquée
  }
  const csrf = await startSession(res, id);
  sim.welcome(id, name);
  res.status(201).json({ id, email, name, csrf });
}));

app.post('/api/login', authLimiter, emailLimiter, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '').slice(0, 200);
  const user = await db.one('SELECT * FROM users WHERE email = $1', [email]);
  const ok = await bcrypt.compare(password, (user && user.pass_hash) || DUMMY_HASH);
  if (!user || !user.pass_hash || !ok) return fail(res, 401, 'Email ou mot de passe incorrect.');
  const csrf = await startSession(res, user.id);
  res.json({ id: user.id, email: user.email, name: user.name, csrf });
}));

app.post('/api/logout', auth, wrap(async (req, res) => {
  const token = cookie.parse(req.headers.cookie || '').rally_sid;
  await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
  res.append('Set-Cookie', cookie.serialize('rally_sid', '', { httpOnly: true, secure: PROD, sameSite: 'strict', path: '/', maxAge: 0 }));
  res.json({ ok: true });
}));

app.get('/api/me', auth, (req, res) => {
  const { id, email, name, csrf } = req.user;
  res.json({ id, email, name, csrf });
});

async function sendResetMail(to, link) {
  if (!process.env.SMTP_HOST) {
    console.log('[DEV] Lien de réinitialisation pour ' + to + ' : ' + link);
    return;
  }
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM || 'Rally <no-reply@localhost>',
    to,
    subject: 'Réinitialisation de votre mot de passe Rally',
    text: 'Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 30 minutes) :\n' + link +
      "\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\nL'équipe Rally"
  });
}

// Réponse identique que le compte existe ou non ; le jeton est dans le fragment (#) du lien,
// donc jamais envoyé aux serveurs ni écrit dans les logs.
app.post('/api/forgot', authLimiter, emailLimiter, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = EMAIL_RE.test(email) ? await db.one('SELECT id, email FROM users WHERE email = $1', [email]) : null;
  if (user) {
    const token = rnd(32);
    await db.query('DELETE FROM resets WHERE user_id = $1', [user.id]);
    await db.query('INSERT INTO resets(token_hash, user_id, expires_at) VALUES($1,$2,$3)',
      [sha(token), user.id, Date.now() + 30 * 60 * 1000]);
    sendResetMail(user.email, appUrl() + '/reset.html#' + token).catch((e) => console.error('Mail :', e.message));
  }
  res.json({ ok: true });
}));

app.post('/api/reset', authLimiter, wrap(async (req, res) => {
  const token = String(req.body.token || '');
  if (!strongEnough(req.body.password)) {
    return fail(res, 400, 'Mot de passe trop faible (8 à 72 caractères, 3 types parmi minuscules, majuscules, chiffres, symboles).');
  }
  const row = await db.one('SELECT user_id, expires_at FROM resets WHERE token_hash = $1', [sha(token)]);
  if (!row || row.expires_at < Date.now()) return fail(res, 400, 'Lien invalide ou expiré. Refaites une demande.');
  const hash = await bcrypt.hash(req.body.password, 12);
  await db.tx(async (c) => {
    await c.query('UPDATE users SET pass_hash = $1 WHERE id = $2', [hash, row.user_id]);
    await c.query('DELETE FROM resets WHERE user_id = $1', [row.user_id]);
    await c.query('DELETE FROM sessions WHERE user_id = $1', [row.user_id]); // déconnecte tous les appareils
  });
  res.json({ ok: true });
}));

/* ======================================================================
   Connexion Google / Apple (OAuth 2.0 / OpenID Connect)
   Rien ne s'active tant que les clés ne sont pas dans les variables
   d'environnement (voir .env.example). Redirect URIs à déclarer chez
   Google / Apple :
     {APP_URL}/api/auth/google/callback
     {APP_URL}/api/auth/apple/callback
   Côté front il suffit d'un lien : <a href="/api/auth/google"> et
   <a href="/api/auth/apple">. GET /api/auth/providers dit lesquels sont actifs.
   ====================================================================== */
const OAUTH_SUCCESS = '/dashboard.html';   // où aller après connexion réussie
const OAUTH_FAIL = '/index.html';          // où aller en cas d'échec (+ ?oauth_error=...)
const appUrl = () => (process.env.APP_URL
  || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : 'http://localhost:' + PORT)
).replace(/\/+$/, '');

function decodeJwtPayload(jwt) {
  const parts = String(jwt || '').split('.');
  if (parts.length !== 3) throw new Error('id_token invalide');
  return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
}

// Le id_token est reçu directement du endpoint /token du fournisseur, en HTTPS :
// la spec OpenID Connect (Core 3.1.3.7) autorise alors à ne pas revérifier la signature.
// On contrôle en revanche l'émetteur, l'audience, l'expiration et le nonce.
function checkIdToken(idToken, { issuers, aud, nonce }) {
  const c = decodeJwtPayload(idToken);
  if (!issuers.includes(c.iss)) throw new Error('iss invalide');
  if (![].concat(c.aud).includes(aud)) throw new Error('aud invalide');
  if (!c.exp || c.exp * 1000 < Date.now()) throw new Error('id_token expiré');
  if (!c.nonce || !safeEqual(c.nonce, nonce)) throw new Error('nonce invalide');
  if (!c.sub) throw new Error('sub manquant');
  return c;
}

async function postForm(url, params) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(15000)
  });
  if (!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return r.json();
}

// Apple n'utilise pas de secret fixe : le "client secret" est un JWT signé (ES256) avec ta clé .p8
function appleClientSecret() {
  const key = (process.env.APPLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b64({ alg: 'ES256', kid: process.env.APPLE_KEY_ID });
  const body = b64({ iss: process.env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: process.env.APPLE_CLIENT_ID });
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key, dsaEncoding: 'ieee-p1363' });
  return head + '.' + body + '.' + sig.toString('base64url');
}

const PROVIDERS = {
  google: {
    label: 'Google',
    enabled: () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    authUrl: ({ state, nonce, verifier }) => 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: appUrl() + '/api/auth/google/callback',
      response_type: 'code',
      scope: 'openid email profile',
      state, nonce,
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      prompt: 'select_account'
    }),
    exchange: async (code, row) => {
      const d = await postForm('https://oauth2.googleapis.com/token', {
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: appUrl() + '/api/auth/google/callback',
        grant_type: 'authorization_code',
        code_verifier: row.verifier
      });
      return checkIdToken(d.id_token, {
        issuers: ['https://accounts.google.com', 'accounts.google.com'],
        aud: process.env.GOOGLE_CLIENT_ID, nonce: row.nonce
      });
    }
  },
  apple: {
    label: 'Apple',
    enabled: () => !!(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY),
    authUrl: ({ state, nonce }) => 'https://appleid.apple.com/auth/authorize?' + new URLSearchParams({
      client_id: process.env.APPLE_CLIENT_ID,
      redirect_uri: appUrl() + '/api/auth/apple/callback',
      response_type: 'code',
      response_mode: 'form_post',
      scope: 'name email',
      state, nonce
    }),
    exchange: async (code, row) => {
      const d = await postForm('https://appleid.apple.com/auth/token', {
        code,
        client_id: process.env.APPLE_CLIENT_ID,
        client_secret: appleClientSecret(),
        redirect_uri: appUrl() + '/api/auth/apple/callback',
        grant_type: 'authorization_code'
      });
      return checkIdToken(d.id_token, {
        issuers: ['https://appleid.apple.com'],
        aud: process.env.APPLE_CLIENT_ID, nonce: row.nonce
      });
    }
  }
};

// Cookie qui lie la connexion en cours au navigateur qui l'a démarrée.
// Apple revient par un POST venu d'un autre site : il faut SameSite=None (HTTPS obligatoire).
const oauthCookie = (provider, value, maxAge) => cookie.serialize('rally_oauth', value, {
  httpOnly: true, secure: PROD, path: '/api/auth', maxAge,
  sameSite: provider === 'apple' && PROD ? 'none' : 'lax'
});

async function oauthBegin(req, res, provider) {
  const cfg = PROVIDERS[provider];
  if (!cfg.enabled()) return res.redirect(OAUTH_FAIL + '?oauth_error=config');
  const state = rnd(24), nonce = rnd(24), verifier = rnd(32);
  await db.query('DELETE FROM oauth_states WHERE expires_at < $1', [Date.now()]);
  await db.query('INSERT INTO oauth_states(state_hash, provider, nonce, verifier, expires_at) VALUES($1,$2,$3,$4,$5)',
    [sha(state), provider, nonce, verifier, Date.now() + 10 * 60 * 1000]);
  res.append('Set-Cookie', oauthCookie(provider, state, 600));
  res.redirect(cfg.authUrl({ state, nonce, verifier }));
}

async function oauthCallback(req, res, provider, p) {
  const cfg = PROVIDERS[provider];
  const bad = (why) => res.redirect(OAUTH_FAIL + '?oauth_error=' + why);
  if (!cfg.enabled()) return bad('config');
  const state = String(p.state || ''), code = String(p.code || '');
  if (p.error || !code || !state) return bad('denied'); // l'utilisateur a annulé, ou erreur du fournisseur

  const cookieState = cookie.parse(req.headers.cookie || '').rally_oauth || '';
  res.append('Set-Cookie', oauthCookie(provider, '', 0));
  if (!safeEqual(cookieState, state)) return bad('state');
  const row = await db.one('DELETE FROM oauth_states WHERE state_hash = $1 RETURNING provider, nonce, verifier, expires_at', [sha(state)]);
  if (!row || row.provider !== provider || row.expires_at < Date.now()) return bad('state');

  let claims;
  try { claims = await cfg.exchange(code, row); }
  catch (e) { console.error('OAuth ' + provider + ' :', e.message); return bad('exchange'); }

  const sub = String(claims.sub);
  let userId;
  const ident = await db.one('SELECT user_id FROM oauth_identities WHERE provider = $1 AND subject = $2', [provider, sub]);
  if (ident) {
    userId = ident.user_id;
  } else {
    // Première connexion avec ce fournisseur : on exige un email vérifié (sinon on pourrait
    // prendre le compte de quelqu'un d'autre en déclarant son adresse).
    const email = String(claims.email || '').trim().toLowerCase();
    const verified = claims.email_verified === true || claims.email_verified === 'true';
    if (!EMAIL_RE.test(email) || email.length > 254 || !verified) return bad('email');
    const shown = String(p.displayName || claims.name || email.split('@')[0]).trim().slice(0, 60);
    const name = shown.length >= 2 ? shown : 'Membre Rally';
    try {
      userId = await db.tx(async (c) => {
        let u = (await c.query('SELECT id FROM users WHERE email = $1', [email])).rows[0]; // même email = même compte
        if (!u) u = (await c.query('INSERT INTO users(email, name, pass_hash, created_at) VALUES($1,$2,NULL,$3) RETURNING id',
          [email, name, Date.now()])).rows[0];
        await c.query('INSERT INTO oauth_identities(provider, subject, user_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',
          [provider, sub, u.id]);
        return u.id;
      });
    } catch (e) { console.error('OAuth ' + provider + ' (compte) :', e.message); return bad('account'); }
  }
  await startSession(res, userId);
  res.redirect(OAUTH_SUCCESS);
}

app.get('/api/auth/providers', (req, res) => {
  res.json({ google: PROVIDERS.google.enabled(), apple: PROVIDERS.apple.enabled() });
});

app.get('/api/auth/google', authLimiter, wrap((req, res) => oauthBegin(req, res, 'google')));
app.get('/api/auth/google/callback', authLimiter, wrap((req, res) => oauthCallback(req, res, 'google', req.query)));

app.get('/api/auth/apple', authLimiter, wrap((req, res) => oauthBegin(req, res, 'apple')));
// Apple renvoie en POST (form_post) ; le nom n'est fourni que lors de la toute première autorisation.
app.post('/api/auth/apple/callback', authLimiter, express.urlencoded({ extended: false, limit: '10kb' }), wrap((req, res) => {
  let displayName = '';
  try {
    const u = JSON.parse(req.body.user || '{}');
    displayName = [u.name && u.name.firstName, u.name && u.name.lastName].filter(Boolean).join(' ');
  } catch { /* pas de nom fourni */ }
  return oauthCallback(req, res, 'apple', { ...req.body, displayName });
}));

/* ---------- Messagerie ---------- */
const clients = new Map(); // userId -> Set<ws>
const push = (uid, obj) => {
  const set = clients.get(uid);
  if (set) for (const ws of set) if (ws.readyState === 1) ws.send(JSON.stringify(obj));
};

app.get('/api/users', auth, wrap(async (req, res) => {
  const me = req.user.id;
  const users = await db.many(`SELECT u.id, u.name, u.is_fake,
      (SELECT json_build_object('body', m.body, 'created_at', m.created_at) FROM messages m
        WHERE (m.from_id = $1 AND m.to_id = u.id) OR (m.from_id = u.id AND m.to_id = $1)
        ORDER BY m.id DESC LIMIT 1) AS last,
      (SELECT COUNT(*) FROM messages m WHERE m.from_id = u.id AND m.to_id = $1 AND m.read_at IS NULL) AS unread
    FROM users u WHERE u.id <> $1 ORDER BY u.name`, [me]);
  res.json(users.map((u) => ({
    id: u.id, name: u.name, online: clients.has(u.id) || (!!u.is_fake && sim.isFakeOnline(u.id)),
    last: u.last || null,
    unread: u.unread
  })));
}));

app.get('/api/messages/:peer', auth, wrap(async (req, res) => {
  const me = req.user.id, peerId = parseInt(req.params.peer, 10);
  const peer = Number.isSafeInteger(peerId) && peerId !== me
    ? await db.one('SELECT id, name, is_fake FROM users WHERE id = $1', [peerId]) : null;
  if (!peer) return fail(res, 404, 'Conversation introuvable.');
  const messages = await db.many(`SELECT * FROM (
      SELECT id, from_id, to_id, body, created_at FROM messages
      WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1) ORDER BY id DESC LIMIT 100
    ) t ORDER BY id ASC`, [me, peerId]);
  await db.query('UPDATE messages SET read_at = $1 WHERE from_id = $2 AND to_id = $3 AND read_at IS NULL', [Date.now(), peerId, me]);
  push(peerId, { type: 'read', by: me });
  res.json({ peer: { id: peer.id, name: peer.name, online: clients.has(peer.id) || (!!peer.is_fake && sim.isFakeOnline(peer.id)) }, messages });
}));

app.post('/api/messages', auth, userLimiter(60), wrap(async (req, res) => {
  const me = req.user.id, to = req.body.to;
  const body = String(req.body.body || '').trim();
  if (!Number.isSafeInteger(to) || to === me) return fail(res, 400, 'Destinataire invalide.');
  if (!body || body.length > 2000) return fail(res, 400, 'Message vide ou trop long (2000 max).');
  if (!(await db.one('SELECT 1 FROM users WHERE id = $1', [to]))) return fail(res, 404, 'Destinataire introuvable.');
  const created_at = Date.now();
  const { id } = await db.one('INSERT INTO messages(from_id, to_id, body, created_at) VALUES($1,$2,$3,$4) RETURNING id',
    [me, to, body, created_at]);
  const message = { id, from_id: me, to_id: to, body, created_at };
  push(to, { type: 'message', message });
  sim.onMessage(me, to, body); // si le destinataire est un faux compte, il répond
  res.status(201).json(message);
}));

app.post('/api/read', auth, wrap(async (req, res) => {
  const peer = req.body.peer;
  if (!Number.isSafeInteger(peer)) return fail(res, 400, 'Requête invalide.');
  await db.query('UPDATE messages SET read_at = $1 WHERE from_id = $2 AND to_id = $3 AND read_at IS NULL', [Date.now(), peer, req.user.id]);
  push(peer, { type: 'read', by: req.user.id });
  res.json({ ok: true });
}));


/* ---------- Publications (fil d'actualité) ---------- */
const broadcast = (obj) => { for (const set of clients.values()) for (const ws of set) if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
const idParam = (v) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const clip = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

// Une publication telle que le front l'attend (auteur + compteurs + "ai-je liké ?")
const POST_SELECT = `SELECT p.id, p.body, p.image_url, p.media_type, p.media_id, p.media_aspect, p.created_at, u.id AS author_id, u.name AS author_name,
    (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes,
    (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = p.id) AS comments,
    EXISTS(SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = $1) AS liked
  FROM posts p JOIN users u ON u.id = p.user_id`;
const shapePost = (r) => ({
  id: r.id, body: r.body, image: r.image_url || null,
  media: r.media_type && r.media_id ? { type: r.media_type, id: r.media_id, aspect: r.media_aspect || '16:9' } : null,
  created_at: r.created_at,
  author: { id: r.author_id, name: r.author_name },
  likes: r.likes, comments: r.comments, liked: r.liked
});

async function notify(userId, actorId, type, postId, preview) {
  if (userId === actorId || sim.isFake(userId)) return; // ni pour ses propres actions, ni pour un faux compte
  const n = await db.one('INSERT INTO notifications(user_id, actor_id, type, post_id, preview, created_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
    [userId, actorId, type, postId, preview || null, Date.now()]);
  push(userId, { type: 'notification', id: n.id });
}

// Curseur = "dateDuDernierPost_idDuDernierPost" : stable même quand le moteur de simulation insère des posts plus anciens
const parseCursor = (v) => {
  const m = /^(\d{1,16})_(\d{1,16})$/.exec(String(v || ''));
  return m ? { ts: Number(m[1]), id: Number(m[2]) } : null;
};

app.get('/api/posts', auth, wrap(async (req, res) => {
  const me = req.user.id;
  const cur = parseCursor(req.query.before);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  if (!cur) await sim.catchUp().catch(() => {}); // première page : quelques posts récents si le fil est resté calme

  const read = () => (cur
    ? db.many(POST_SELECT + ' WHERE (p.created_at < $2 OR (p.created_at = $2 AND p.id < $3)) ORDER BY p.created_at DESC, p.id DESC LIMIT $4', [me, cur.ts, cur.id, limit])
    : db.many(POST_SELECT + ' ORDER BY p.created_at DESC, p.id DESC LIMIT $2', [me, limit]));

  let rows = await read();
  if (rows.length < limit && sim.enabled()) { // fin de la base : le moteur fabrique la suite (sauvegardée, donc stable)
    await sim.backfill(limit - rows.length);
    rows = await read();
  }
  const last = rows[rows.length - 1];
  res.json({ posts: rows.map(shapePost), next: rows.length === limit && last ? last.created_at + '_' + last.id : null });
}));

app.post('/api/posts', auth, userLimiter(12), wrap(async (req, res) => {
  let body = String(req.body.body || '').trim();
  // Vidéo / musique : lien YouTube ou Spotify dans le champ media_url, ou collé directement dans le texte
  let m = req.body.media_url ? media.parseMedia(String(req.body.media_url)) : null;
  if (!m) { const ex = media.extractFromText(body); if (ex.media) { m = ex.media; body = ex.text; } }
  if ((!body && !m) || body.length > 280) return fail(res, 400, 'Publication vide ou trop longue (280 max).');
  const { id } = await db.one(
    'INSERT INTO posts(user_id, body, media_type, media_id, media_aspect, created_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
    [req.user.id, body, m ? m.type : null, m ? m.id : null, m ? m.aspect : null, Date.now()]);
  const post = shapePost(await db.one(POST_SELECT + ' WHERE p.id = $2', [req.user.id, id]));
  broadcast({ type: 'post', post: { ...post, liked: false } });
  sim.onRealPost({ id, authorId: req.user.id, body: body || 'une vidéo' });
  res.status(201).json(post);
}));

app.delete('/api/posts/:id', auth, wrap(async (req, res) => {
  const id = idParam(req.params.id);
  if (!id) return fail(res, 404, 'Publication introuvable.');
  const r = await db.query('DELETE FROM posts WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  if (!r.rowCount) return fail(res, 404, 'Publication introuvable.');
  broadcast({ type: 'post_deleted', id });
  res.json({ ok: true });
}));

// Like / unlike (bascule)
app.post('/api/posts/:id/like', auth, userLimiter(60), wrap(async (req, res) => {
  const me = req.user.id, id = idParam(req.params.id);
  const post = id ? await db.one('SELECT id, user_id, body FROM posts WHERE id = $1', [id]) : null;
  if (!post) return fail(res, 404, 'Publication introuvable.');
  const del = await db.query('DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2', [id, me]);
  let liked = false;
  if (!del.rowCount) {
    await db.query('INSERT INTO post_likes(post_id, user_id, created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [id, me, Date.now()]);
    liked = true;
    await db.query("DELETE FROM notifications WHERE type = 'like' AND post_id = $1 AND actor_id = $2", [id, me]);
    await notify(post.user_id, me, 'like', id, clip(post.body, 80));
  } else {
    await db.query("DELETE FROM notifications WHERE type = 'like' AND post_id = $1 AND actor_id = $2", [id, me]);
  }
  const { n } = await db.one('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = $1', [id]);
  res.json({ liked, likes: n });
}));

app.get('/api/posts/:id/comments', auth, wrap(async (req, res) => {
  const id = idParam(req.params.id);
  if (!id) return fail(res, 404, 'Publication introuvable.');
  const rows = await db.many(`SELECT * FROM (
      SELECT c.id, c.body, c.created_at, u.id AS author_id, u.name AS author_name
      FROM post_comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = $1 ORDER BY c.id DESC LIMIT 100
    ) t ORDER BY id ASC`, [id]);
  res.json(rows.map((r) => ({ id: r.id, body: r.body, created_at: r.created_at, author: { id: r.author_id, name: r.author_name } })));
}));

app.post('/api/posts/:id/comments', auth, userLimiter(30), wrap(async (req, res) => {
  const me = req.user.id, id = idParam(req.params.id);
  const body = String(req.body.body || '').trim();
  if (!body || body.length > 500) return fail(res, 400, 'Commentaire vide ou trop long (500 max).');
  const post = id ? await db.one('SELECT id, user_id, body FROM posts WHERE id = $1', [id]) : null;
  if (!post) return fail(res, 404, 'Publication introuvable.');
  const c = await db.one('INSERT INTO post_comments(post_id, user_id, body, created_at) VALUES($1,$2,$3,$4) RETURNING id, created_at', [id, me, body, Date.now()]);
  await notify(post.user_id, me, 'comment', id, clip(body, 80));
  res.status(201).json({ id: c.id, body, created_at: c.created_at, author: { id: me, name: req.user.name } });
}));

/* ---------- Notifications ---------- */
app.get('/api/notifications', auth, wrap(async (req, res) => {
  const me = req.user.id;
  const rows = await db.many(`SELECT n.id, n.type, n.post_id, n.preview, n.created_at, n.read_at, u.id AS actor_id, u.name AS actor_name
    FROM notifications n JOIN users u ON u.id = n.actor_id
    WHERE n.user_id = $1 ORDER BY n.id DESC LIMIT 60`, [me]);
  const { n } = await db.one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL', [me]);
  res.json({
    unread: n,
    items: rows.map((r) => ({
      id: r.id, type: r.type, post_id: r.post_id, preview: r.preview, created_at: r.created_at,
      read: r.read_at !== null, actor: { id: r.actor_id, name: r.actor_name }
    }))
  });
}));

// { id } pour une notification, ou { all: true } pour tout marquer comme lu
app.post('/api/notifications/read', auth, wrap(async (req, res) => {
  const me = req.user.id;
  if (req.body.all === true) {
    await db.query('UPDATE notifications SET read_at = $1 WHERE user_id = $2 AND read_at IS NULL', [Date.now(), me]);
  } else if (idParam(req.body.id)) {
    await db.query('UPDATE notifications SET read_at = $1 WHERE id = $2 AND user_id = $3 AND read_at IS NULL', [Date.now(), req.body.id, me]);
  } else return fail(res, 400, 'Requête invalide.');
  res.json({ ok: true });
}));

/* ---------- IA (la clé reste côté serveur) ---------- */
app.post('/api/ai', auth, userLimiter(20), wrap(async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return fail(res, 503, 'IA non configurée sur le serveur.');
  const msgs = req.body.messages;
  if (!Array.isArray(msgs) || !msgs.length || msgs.length > 20) return fail(res, 400, 'Requête invalide.');
  const clean = msgs.map((m) => ({
    role: m && m.role === 'assistant' ? 'assistant' : 'user',
    content: String((m && m.content) || '').slice(0, 4000)
  }));
  if (clean[clean.length - 1].role !== 'user') return fail(res, 400, 'Requête invalide.');
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-sonnet-5-5',
        max_tokens: 1024,
        system: PERSONAS[req.body.persona] || PERSONAS.default,
        messages: clean
      }),
      signal: AbortSignal.timeout(30000)
    });
    if (!r.ok) return fail(res, 502, 'Erreur du service IA.');
    const d = await r.json();
    res.json({ text: (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n') });
  } catch {
    fail(res, 502, 'Service IA indisponible.');
  }
}));

/* ---------- Front statique + erreurs ---------- */
app.use('/api', (req, res) => fail(res, 404, 'Introuvable.'));
app.use(express.static(PUBLIC, {
  dotfiles: 'ignore',
  extensions: ['html'],
  setHeaders: (res, file) => {
    // html/js/css/sw/manifest : toujours revalidés (réponse 304 si rien n'a changé)
    if (/\.(html|js|css|json)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
    else res.setHeader('Cache-Control', 'public, max-age=86400');
  }
}));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.status === 400) return fail(res, 400, 'Requête invalide.');
  console.error(err);
  fail(res, 500, 'Erreur serveur.');
});

/* ---------- WebSocket (temps réel) ---------- */
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });

function sameOrigin(req) {
  try { return !!req.headers.origin && new URL(req.headers.origin).host === req.headers.host; }
  catch { return false; }
}

server.on('upgrade', async (req, socket, head) => {
  let s = null;
  try { s = req.url === '/ws' && sameOrigin(req) ? await getSession(req) : null; }
  catch (e) { console.error('WS :', e.message); }
  if (!s) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); return socket.destroy(); }
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.uid = s.id; ws.isAlive = true; ws.lastTyping = 0;
    const first = !clients.has(s.id);
    if (first) clients.set(s.id, new Set());
    clients.get(s.id).add(ws);
    if (first) broadcast({ type: 'presence', id: s.id, online: true });
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('message', (raw) => {
      let d; try { d = JSON.parse(raw); } catch { return; }
      if (d && d.type === 'typing' && Number.isSafeInteger(d.to) && d.to !== ws.uid && Date.now() - ws.lastTyping > 1500) {
        ws.lastTyping = Date.now();
        push(d.to, { type: 'typing', from: ws.uid });
      }
    });
    ws.on('close', () => {
      const set = clients.get(ws.uid);
      if (set) {
        set.delete(ws);
        if (!set.size) { clients.delete(ws.uid); broadcast({ type: 'presence', id: ws.uid, online: false }); }
      }
    });
  });
});

setInterval(() => {
  for (const set of clients.values()) for (const ws of set) {
    if (!ws.isAlive) { ws.terminate(); continue; }
    ws.isAlive = false; ws.ping();
  }
}, 30000);
setInterval(() => {
  const now = Date.now();
  Promise.all([
    db.query('DELETE FROM sessions WHERE expires_at < $1', [now]),
    db.query('DELETE FROM resets WHERE expires_at < $1', [now]),
    db.query('DELETE FROM oauth_states WHERE expires_at < $1', [now])
  ]).catch((e) => console.error('Nettoyage :', e.message));
}, 3600000);

process.on('unhandledRejection', (e) => console.error('Promesse rejetée :', e));
process.on('SIGTERM', () => {
  console.log('Arrêt demandé, fermeture propre…');
  server.close(() => db.pool.end().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 8000).unref();
});

db.init()
  .then(() => server.listen(PORT, () => {
    console.log(`Rally prêt sur le port ${PORT}${PROD ? ' (production)' : ''}`);
    // Le moteur de simulation démarre après l'ouverture du port : il ne bloque jamais le healthcheck
    sim.init({
      push, broadcast, notify, clients,
      postById: async (id) => shapePost(await db.one(POST_SELECT + ' WHERE p.id = $2', [0, id]))
    });
  }))
  .catch((e) => { console.error('Démarrage impossible :', e.message); process.exit(1); });
