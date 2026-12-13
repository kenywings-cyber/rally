const { Pool, types } = require('pg');

// BIGINT / COUNT(*) reviennent en texte par défaut avec pg : on les convertit en nombres.
types.setTypeParser(20, (v) => Number(v));

// Railway fournit DATABASE_URL (réseau interne). On accepte aussi les autres noms usuels.
const RAW_URL = process.env.DATABASE_URL || process.env.DATABASE_PRIVATE_URL || process.env.DATABASE_PUBLIC_URL || '';

function poolConfig() {
  if (!RAW_URL) return {};
  const u = new URL(RAW_URL);
  const host = u.hostname;
  // Réseau interne Railway ou local : pas de SSL. Adresse publique / base externe : SSL.
  const local = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.railway.internal');
  u.searchParams.delete('sslmode'); // sinon pg ignore notre réglage SSL
  const force = process.env.DATABASE_SSL;
  const ssl = force === 'false' ? false : (force === 'true' || !local) ? { rejectUnauthorized: false } : false;
  return { connectionString: u.toString(), ssl, max: 10, connectionTimeoutMillis: 10000 };
}

const pool = new Pool(poolConfig());
pool.on('error', (e) => console.error('Postgres :', e.message));

const query = (text, params) => pool.query(text, params);
const one = async (text, params) => (await pool.query(text, params)).rows[0];
const many = async (text, params) => (await pool.query(text, params)).rows;

// Transaction : fn reçoit un client dédié (c.query(...)).
async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    try { await c.query('ROLLBACK'); } catch { /* ignore */ }
    throw e;
  } finally {
    c.release();
  }
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users(
  id BIGSERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  pass_hash TEXT,                       -- NULL = compte créé via Google/Apple
  created_at BIGINT NOT NULL);

CREATE TABLE IF NOT EXISTS sessions(
  token_hash TEXT PRIMARY KEY,
  csrf TEXT NOT NULL,
  expires_at BIGINT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE);

CREATE TABLE IF NOT EXISTS messages(
  id BIGSERIAL PRIMARY KEY,
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  read_at BIGINT,
  from_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE);
CREATE INDEX IF NOT EXISTS idx_msg_pair ON messages(from_id, to_id, id);

CREATE TABLE IF NOT EXISTS resets(
  token_hash TEXT PRIMARY KEY,
  expires_at BIGINT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE);

-- Connexion Google / Apple : un compte Rally peut avoir plusieurs identités externes
CREATE TABLE IF NOT EXISTS oauth_identities(
  provider TEXT NOT NULL,
  subject TEXT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY(provider, subject));

-- État temporaire d'une connexion OAuth en cours (10 min)
CREATE TABLE IF NOT EXISTS oauth_states(
  state_hash TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  nonce TEXT NOT NULL,
  verifier TEXT NOT NULL,
  expires_at BIGINT NOT NULL);

-- Publications du fil
CREATE TABLE IF NOT EXISTS posts(
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id, id);

CREATE TABLE IF NOT EXISTS post_likes(
  post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at BIGINT NOT NULL,
  PRIMARY KEY(post_id, user_id));

CREATE TABLE IF NOT EXISTS post_comments(
  id BIGSERIAL PRIMARY KEY,
  post_id BIGINT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_comments_post ON post_comments(post_id, id);

-- Notifications (like, commentaire) : user_id = celui qui reçoit, actor_id = celui qui agit
CREATE TABLE IF NOT EXISTS notifications(
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  post_id BIGINT REFERENCES posts(id) ON DELETE CASCADE,
  preview TEXT,
  created_at BIGINT NOT NULL,
  read_at BIGINT);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, id);

-- ===== Simulation (faux comptes, faux posts) : tout est marqué is_fake pour pouvoir le retirer d'un coup =====
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_fake BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS persona TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS image_url TEXT;
CREATE INDEX IF NOT EXISTS idx_posts_time ON posts(created_at, id);

-- Banque de contenus : on peut la gonfler à tout moment (data/content.json ou scripts/import-content.js)
CREATE TABLE IF NOT EXISTS content_bank(
  id BIGSERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  body TEXT NOT NULL,
  image_url TEXT,
  weight INTEGER NOT NULL DEFAULT 1,
  uses INTEGER NOT NULL DEFAULT 0,
  last_used_at BIGINT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  checked_at BIGINT,
  created_at BIGINT NOT NULL);

ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_id TEXT;
ALTER TABLE posts ADD COLUMN IF NOT EXISTS media_aspect TEXT;
ALTER TABLE content_bank ADD COLUMN IF NOT EXISTS media_type TEXT;
ALTER TABLE content_bank ADD COLUMN IF NOT EXISTS media_id TEXT;
ALTER TABLE content_bank ADD COLUMN IF NOT EXISTS media_aspect TEXT;

-- Banque de réponses (messages privés avec les faux comptes, commentaires)
CREATE TABLE IF NOT EXISTS reply_bank(
  id BIGSERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  kind TEXT NOT NULL,
  keywords TEXT,
  body TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE);
`;

async function init() {
  if (!RAW_URL) {
    throw new Error("DATABASE_URL manquante : dans Railway, ajoute un service Postgres puis, dans le service Rally > Variables, crée DATABASE_URL = ${{Postgres.DATABASE_URL}}.");
  }
  let lastErr;
  for (let i = 1; i <= 10; i++) {
    try {
      await pool.query(SCHEMA);
      console.log('Base de données prête.');
      return;
    } catch (e) {
      lastErr = e;
      console.error(`Base indisponible (essai ${i}/10) : ${e.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw lastErr;
}

module.exports = { pool, query, one, many, tx, init };
