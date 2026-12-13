'use strict';
/*
 * Moteur de simulation de Rally.
 *
 * Les faux comptes sont de VRAIES lignes de la table users (is_fake = TRUE) et leurs posts de vrais posts :
 * likes, commentaires, notifications et messages marchent donc sans aucun code spécial côté front.
 *
 *  - Fil infini      : quand on scrolle au-delà du plus ancien post, backfill() en fabrique de plus anciens (sauvegardés => stables).
 *  - Fil vivant      : un nouveau post tombe toutes les 2 à 15 min tant que quelqu'un est connecté (+ rattrapage à l'ouverture).
 *  - Engagement      : likes / commentaires qui arrivent progressivement, réactions aux vrais posts (avec notifications).
 *  - Messages privés : les faux comptes lisent, "écrivent…" puis répondent ; accueil des nouveaux inscrits.
 *
 * Tout se coupe avec SIM_ENABLED=false. Pour tout retirer : node scripts/purge-fake.js
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('./db');
const DATA = require('./sim-data');
const media = require('./media');

const ENABLED = process.env.SIM_ENABLED !== 'false';
const MAX_POSTS = parseInt(process.env.SIM_MAX_POSTS, 10) || 3000;
const CHECK_IMAGES = process.env.SIM_CHECK_IMAGES !== 'false';
const SCALE = parseFloat(process.env.SIM_TIME_SCALE) || 1; // 1 = temps réel (les tests l'accélèrent)

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;

let ctx = null;        // { push, broadcast, notify, clients, postById }
let ready = false;
let fakes = [];        // { id, name, interests, activity, popularity }
let fakeIds = new Set();
let bank = [];         // contenus actifs
let replies = {};      // famille -> [{ body }]
let matchers = {};     // famille -> RegExp
let recent = [];       // anti-répétition : derniers contenus utilisés
let fakePostCount = 0;
let lastCatchUp = 0;
let chain = Promise.resolve(); // une seule fabrication de posts à la fois

/* ---------- Petits outils ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => crypto.createHash('sha1').update(s).digest('hex');
const clip = (t, n = 80) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
const log = (...a) => console.error('Simulation :', ...a);
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const later = (fn, ms) => { const t = setTimeout(() => { Promise.resolve().then(fn).catch((e) => log(e.message)); }, ms * SCALE); if (t.unref) t.unref(); return t; };

function weighted(list, weightOf) {
  let total = 0;
  const w = list.map((x) => { const v = Math.max(0.0001, weightOf(x)); total += v; return v; });
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}

const fill = (tpl) => tpl.replace(/\{(\w+)\}/g, (m, k) => (DATA.TOKENS[k] ? DATA.TOKENS[k]() : m));
const fillName = (tpl, first) => fill(tpl.replace(/\{prénom\}/g, first || '').replace(/\s+([!?,.])/g, '$1').trim());
const decorate = (t) => (t.length < 230 && !/\p{Extended_Pictographic}/u.test(t) && Math.random() < 0.12 ? t + ' ' + pick(['😊', '🙌', '✨', '🔥']) : t);

// En ligne ou non : déterministe, change toutes les 20 minutes (~35 % des faux comptes sont "en ligne")
function isFakeOnline(id) {
  const slot = Math.floor(Date.now() / (20 * MIN));
  const h = (Math.imul(id, 2654435761) ^ Math.imul(slot, 40503)) >>> 0;
  return h % 100 < 35;
}
const isFake = (id) => fakeIds.has(id);

/* ---------- Données ---------- */
async function seedUsers() {
  for (const p of DATA.PERSONAS) {
    await db.query(
      'INSERT INTO users(email, name, pass_hash, created_at, is_fake, persona) VALUES($1,$2,NULL,$3,TRUE,$4) ON CONFLICT (email) DO NOTHING',
      [p.email, p.name, Date.now() - rint(20, 400) * 24 * HOUR, JSON.stringify({ interests: p.interests, activity: p.activity, popularity: p.popularity })]
    );
  }
}

async function loadFakes() {
  const rows = await db.many('SELECT id, name, persona FROM users WHERE is_fake = TRUE ORDER BY id');
  fakes = rows.map((r) => {
    let p = {};
    try { p = JSON.parse(r.persona || '{}'); } catch (e) { /* persona illisible : valeurs par défaut */ }
    return { id: r.id, name: r.name, interests: p.interests || [], activity: p.activity || 3, popularity: p.popularity || 1 };
  });
  fakeIds = new Set(fakes.map((f) => f.id));
}

// rows : [{ category, body, image?, media?, video?, spotify?, aspect?, weight? }]
// `media` accepte n'importe quel lien YouTube / Spotify / image ; `aspect` : 16:9, 9:16, 1:1, 4:5, 4:3, 21:9
async function importContent(rows) {
  let added = 0;
  for (const r of rows || []) {
    const body = String((r && r.body) || '').trim();
    const category = norm(String((r && r.category) || 'lifestyle')).replace(/[^a-z0-9_-]/g, '') || 'lifestyle';
    if (!body || body.length > 280) continue;
    let image = null, m = null;
    for (const cand of [r.media, r.video, r.spotify, r.music, r.image, r.image_url]) {
      if (!cand) continue;
      const parsed = media.parseMedia(cand, r.aspect);
      if (parsed && !m) m = parsed;
      else if (!parsed && !image && media.validImage(cand)) image = cand;
    }
    if (m && m.type === 'youtube' && r.aspect) m.aspect = media.ASPECTS.includes(r.aspect) ? r.aspect : m.aspect;
    const weight = Math.min(10, Math.max(1, parseInt(r.weight, 10) || 1));
    const res = await db.query(
      'INSERT INTO content_bank(key, category, body, image_url, media_type, media_id, media_aspect, weight, created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (key) DO NOTHING',
      [sha(category + '|' + body + '|' + (image || '') + (m ? '|' + m.type + ':' + m.id : '')), category, body, image,
        m ? m.type : null, m ? m.id : null, m ? m.aspect : null, weight, Date.now()]
    );
    added += res.rowCount || 0;
  }
  return added;
}

// rows : [{ kind, body, keywords? }]
async function importReplies(rows) {
  let added = 0;
  for (const r of rows || []) {
    const body = String((r && r.body) || '').trim();
    const kind = norm(String((r && r.kind) || 'default')).replace(/[^a-z0-9_-]/g, '');
    if (!body || body.length > 600 || !kind) continue;
    const kw = r.keywords ? (Array.isArray(r.keywords) ? r.keywords : String(r.keywords).split('|')).map(norm).join('|') : null;
    const res = await db.query('INSERT INTO reply_bank(key, kind, keywords, body) VALUES($1,$2,$3,$4) ON CONFLICT (key) DO NOTHING',
      [sha(kind + '|' + body), kind, kw, body]);
    added += res.rowCount || 0;
  }
  return added;
}

function readJson(file) {
  try {
    const f = path.join(__dirname, 'data', file);
    if (!fs.existsSync(f)) return [];
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch (e) { log(`data/${file} illisible :`, e.message); return []; }
}

async function seedBanks() {
  await importContent(DATA.CONTENT);
  const rep = [];
  for (const [kind, list] of Object.entries(DATA.REPLIES)) for (const body of list) rep.push({ kind, body });
  await importReplies(rep);
  const a = await importContent(readJson('content.json'));
  const b = await importReplies(readJson('replies.json'));
  if (a || b) console.log(`Simulation : ${a} contenu(s) et ${b} réponse(s) ajouté(s) depuis data/.`);
}

async function reloadBank() {
  bank = (await db.many('SELECT id, category, body, image_url, media_type, media_id, media_aspect, weight, uses FROM content_bank WHERE active = TRUE'))
    .map((r) => ({
      id: r.id, category: r.category, body: r.body, image: r.image_url,
      media: r.media_type && r.media_id ? { type: r.media_type, id: r.media_id, aspect: r.media_aspect || '16:9' } : null,
      weight: r.weight, uses: r.uses
    }));
}

async function reloadReplies() {
  const rows = await db.many('SELECT kind, keywords, body FROM reply_bank WHERE active = TRUE');
  replies = {};
  const kws = {};
  for (const r of rows) {
    (replies[r.kind] = replies[r.kind] || []).push({ body: r.body });
    if (r.keywords) { kws[r.kind] = kws[r.kind] || new Set(); r.keywords.split('|').forEach((w) => kws[r.kind].add(w)); }
  }
  for (const [k, list] of Object.entries(DATA.KIND_KEYWORDS)) { kws[k] = kws[k] || new Set(); list.forEach((w) => kws[k].add(w)); }
  matchers = {};
  for (const [k, set] of Object.entries(kws)) {
    const words = [...set].filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (words.length) matchers[k] = new RegExp('(^|[^a-z0-9])(' + words.join('|') + ')($|[^a-z0-9])');
  }
}

/* ---------- Fabrication des posts ---------- */
// Types de contenu d'un post fabriqué : texte seul (carte colorée), image, vidéo YouTube, musique
const kindOfContent = (c) => (c.media ? (c.media.type === 'spotify' || c.category === 'musique' ? 'music' : 'video') : c.image ? 'image' : 'text');
const KIND_MIX = { text: 40, image: 28, video: 22, music: 10 };

function chooseContent(author) {
  const mine = bank.filter((c) => author.interests.includes(c.category));
  let base = mine.length ? mine : bank;
  if (!base.length) return null;
  // On tire d'abord le TYPE de contenu (pondéré), puis on choisit dedans : dans les intérêts de l'auteur si possible, sinon dans toute la banque
  // Le poids d'un type est réduit tant que la banque en contient peu (sinon les 5 mêmes vidéos reviendraient sans cesse)
  const count = { text: 0, image: 0, video: 0, music: 0 };
  for (const c of bank) count[kindOfContent(c)]++;
  const kinds = Object.keys(KIND_MIX).filter((k) => count[k] > 0);
  const want = weighted(kinds, (k) => KIND_MIX[k] * Math.min(1, count[k] / 15));
  const inMine = base.filter((c) => kindOfContent(c) === want);
  const inAll = bank.filter((c) => kindOfContent(c) === want);
  if (inMine.length) base = inMine; else if (inAll.length) base = inAll;
  const fresh = base.filter((c) => !recent.includes(c.id));
  const c = weighted(fresh.length ? fresh : base, (x) => x.weight / (1 + x.uses * 0.15));
  recent.push(c.id);
  while (recent.length > Math.min(40, Math.floor(bank.length / 2))) recent.shift();
  c.uses++;
  db.query('UPDATE content_bank SET uses = uses + 1, last_used_at = $1 WHERE id = $2', [Date.now(), c.id]).catch(() => {});
  return c;
}

async function insertLikes(postId, userIds, from, to) {
  if (!userIds.length) return;
  const params = [postId];
  const rows = userIds.map((uid) => { params.push(uid, Math.round(rnd(from, Math.max(from + 1, to)))); return `($1,$${params.length - 1},$${params.length})`; });
  await db.query('INSERT INTO post_likes(post_id, user_id, created_at) VALUES ' + rows.join(',') + ' ON CONFLICT DO NOTHING', params);
}

// Engagement "déjà accumulé" d'un post fabriqué : plus il est vieux, plus il a de likes (loi longue traîne)
async function seedEngagement(postId, author, ts) {
  const age = Math.max(0, Date.now() - ts);
  const growth = 1 - Math.exp(-age / (4 * HOUR));
  const target = Math.min(fakes.length - 1, Math.round(Math.exp(Math.random() * 2.6) * author.popularity * growth * 1.4));
  const likers = shuffle(fakes.filter((f) => f.id !== author.id)).slice(0, target).map((f) => f.id);
  await insertLikes(postId, likers, ts + MIN, ts + age);
  const comments = replies.comment || [];
  const nc = comments.length && Math.random() < 0.45 * growth ? rint(1, 3) : 0;
  for (let i = 0; i < nc; i++) {
    const who = pick(fakes.filter((f) => f.id !== author.id));
    await db.query('INSERT INTO post_comments(post_id, user_id, body, created_at) VALUES($1,$2,$3,$4)',
      [postId, who.id, pick(comments).body, Math.round(rnd(ts + 2 * MIN, ts + Math.max(3 * MIN, age)))]);
  }
}

async function createPost({ authorId, ts } = {}) {
  if (!ready || !fakes.length || !bank.length) return null;
  const author = authorId ? fakes.find((f) => f.id === authorId) : weighted(fakes, (f) => f.activity);
  const c = author && chooseContent(author);
  if (!c) return null;
  const body = decorate(fill(c.body));
  const at = Math.round(ts || Date.now());
  const r = await db.one('INSERT INTO posts(user_id, body, image_url, media_type, media_id, media_aspect, created_at) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id',
    [author.id, body, c.image || null, c.media ? c.media.type : null, c.media ? c.media.id : null, c.media ? c.media.aspect : null, at]);
  fakePostCount++;
  try { await seedEngagement(r.id, author, at); } catch (e) { log('engagement :', e.message); }
  return { id: r.id, authorId: author.id, ts: at };
}

const exclusive = (fn) => { const run = chain.then(fn); chain = run.catch(() => {}); return run; };

// Fabrique `count` posts PLUS ANCIENS que le plus ancien existant : le fil remonte le temps sans jamais s'arrêter
function backfill(count) {
  return exclusive(async () => {
    if (!ready || fakePostCount >= MAX_POSTS) return 0;
    let oldest = (await db.one('SELECT MIN(created_at) AS t FROM posts')).t || Date.now();
    let n = 0;
    for (let i = 0; i < count && fakePostCount < MAX_POSTS; i++) {
      oldest -= rnd(20 * MIN, 3 * HOUR);
      if (await createPost({ ts: oldest })) n++;
    }
    return n;
  });
}

// À l'ouverture du fil : si rien de nouveau depuis un moment, on "rattrape" avec quelques posts récents
function catchUp() {
  if (!ready) return Promise.resolve(0);
  const now = Date.now();
  if (now - lastCatchUp < MIN) return Promise.resolve(0);
  lastCatchUp = now;
  return exclusive(async () => {
    const newest = (await db.one('SELECT MAX(created_at) AS t FROM posts')).t || 0;
    const gap = now - newest;
    if (gap < 25 * MIN) return 0;
    const n = Math.min(4, 1 + Math.floor(gap / (45 * MIN)));
    for (let i = 0; i < n; i++) await createPost({ ts: now - rnd(1 * MIN, 25 * MIN) });
    return n;
  });
}

function scheduleDrip() {
  later(async () => {
    try {
      if (ctx.clients.size) {
        const p = await exclusive(() => createPost({ ts: Date.now() }));
        if (p) ctx.broadcast({ type: 'post', post: await ctx.postById(p.id) });
      }
    } finally { scheduleDrip(); }
  }, rnd(2 * MIN, 15 * MIN));
}

/* ---------- Engagement progressif ---------- */
async function react(postId, authorId, body, withComment) {
  const likes = await db.many('SELECT user_id FROM post_likes WHERE post_id = $1', [postId]);
  const done = new Set(likes.map((r) => r.user_id));
  const cands = fakes.filter((f) => !done.has(f.id) && f.id !== authorId);
  if (!cands.length) return;
  const f = weighted(cands, (x) => x.activity);
  await db.query('INSERT INTO post_likes(post_id, user_id, created_at) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [postId, f.id, Date.now()]);
  if (authorId && !fakeIds.has(authorId)) await ctx.notify(authorId, f.id, 'like', postId, clip(body));
  if (withComment && replies.comment && replies.comment.length) {
    const g = weighted(fakes.filter((x) => x.id !== authorId), (x) => x.activity);
    const text = pick(replies.comment).body;
    await db.query('INSERT INTO post_comments(post_id, user_id, body, created_at) VALUES($1,$2,$3,$4)', [postId, g.id, text, Date.now()]);
    if (authorId && !fakeIds.has(authorId)) await ctx.notify(authorId, g.id, 'comment', postId, clip(text));
  }
}

// Un vrai utilisateur publie : 2 à 5 faux comptes réagissent entre 8 s et 4 min plus tard
function onRealPost({ id, authorId, body }) {
  if (!ready) return;
  const n = rint(2, 5);
  for (let i = 0; i < n; i++) later(() => react(id, authorId, body, i === 1 || Math.random() < 0.3), rnd(8 * SEC, 4 * MIN));
}

async function engagementTick() {
  if (!ready || !ctx.clients.size) return;
  const posts = await db.many(
    'SELECT p.id, p.user_id, p.body, u.is_fake FROM posts p JOIN users u ON u.id = p.user_id WHERE p.created_at > $1 ORDER BY p.created_at DESC LIMIT 30',
    [Date.now() - 6 * HOUR]);
  for (const p of shuffle(posts).slice(0, 4)) {
    if (Math.random() < 0.6) await react(p.id, p.user_id, p.body, Math.random() < 0.12);
  }
}

/* ---------- Messages privés ---------- */
function classify(raw) {
  const n = norm(raw).replace(/(mort|morte|mourir) de (rire|faim|chaud|froid|honte|peur|fatigue)/g, '');
  for (const kind of DATA.KIND_ORDER) {
    if (kind === 'question') { if (/\?\s*$/.test(raw.trim())) return 'question'; continue; }
    if (matchers[kind] && matchers[kind].test(n)) return kind;
  }
  return 'default';
}

async function makeReply(botId, userId, text) {
  const kind = classify(text);
  const pool = (replies[kind] && replies[kind].length ? replies[kind] : replies.default) || [{ body: 'Je vois !' }];
  const [last, user] = await Promise.all([
    db.many('SELECT body FROM messages WHERE from_id = $1 AND to_id = $2 ORDER BY id DESC LIMIT 8', [botId, userId]),
    db.one('SELECT name FROM users WHERE id = $1', [userId])
  ]);
  const first = String((user && user.name) || '').split(/\s+/)[0];
  const used = new Set(last.map((r) => r.body));
  const options = pool.filter((r) => !used.has(fillName(r.body, first)));
  let out = fillName(pick(options.length ? options : pool).body, first);
  // relance : garde la conversation vivante
  if (kind !== 'safety' && !out.includes('?') && replies.followup && replies.followup.length && Math.random() < 0.4) {
    out += ' ' + fillName(pick(replies.followup).body, first);
  }
  return out;
}

async function sendFrom(botId, userId, body) {
  const created_at = Date.now();
  const { id } = await db.one('INSERT INTO messages(from_id, to_id, body, created_at) VALUES($1,$2,$3,$4) RETURNING id', [botId, userId, body, created_at]);
  ctx.push(userId, { type: 'message', message: { id, from_id: botId, to_id: userId, body, created_at } });
}

async function respond(botId, userId, bodies) {
  await db.query('UPDATE messages SET read_at = $1 WHERE from_id = $2 AND to_id = $3 AND read_at IS NULL', [Date.now(), userId, botId]);
  ctx.push(userId, { type: 'read', by: botId });
  const text = await makeReply(botId, userId, bodies.join(' '));
  const typing = Math.min(6 * SEC, Math.max(1200, text.length * 45));
  ctx.push(userId, { type: 'typing', from: botId });
  await sleep((typing / 2) * SCALE);
  ctx.push(userId, { type: 'typing', from: botId });
  await sleep((typing / 2) * SCALE);
  await sendFrom(botId, userId, text);
}

const pending = new Map();
// Appelé quand un utilisateur écrit à quelqu'un. Si c'est un faux compte : il répond.
function onMessage(fromId, toId, body) {
  if (!ready || !fakeIds.has(toId) || fakeIds.has(fromId)) return;
  const key = toId + ':' + fromId;
  const entry = pending.get(key) || { bodies: [] };
  entry.bodies.push(body);
  clearTimeout(entry.timer);
  // plusieurs messages d'affilée => une seule réponse, après le dernier
  entry.timer = later(async () => {
    pending.delete(key);
    await respond(toId, fromId, entry.bodies);
  }, rnd(1.5 * SEC, 4 * SEC));
  pending.set(key, entry);
}

// Un nouvel inscrit reçoit 2 messages de bienvenue de faux comptes (20-60 s puis 90-200 s)
function welcome(userId, name) {
  if (!ready || !replies.welcome || !replies.welcome.length) return;
  const first = String(name || '').split(/\s+/)[0];
  const senders = shuffle(fakes).slice(0, 2);
  const texts = shuffle(replies.welcome);
  senders.forEach((f, i) => later(() => sendFrom(f.id, userId, fillName(texts[i % texts.length].body, first)),
    i === 0 ? rnd(20 * SEC, 60 * SEC) : rnd(90 * SEC, 200 * SEC)));
}

/* ---------- Santé des médias ---------- */
async function probe(url, method) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  try { return (await fetch(url, { method, signal: ctl.signal })).status; } finally { clearTimeout(t); }
}

async function checkImages() {
  if (!ready || !CHECK_IMAGES || typeof fetch !== 'function') return;
  const rows = await db.many('SELECT id, image_url, media_type, media_id FROM content_bank WHERE (image_url IS NOT NULL OR media_type = \'youtube\') AND active = TRUE ORDER BY COALESCE(checked_at, 0) ASC LIMIT 20');
  for (const r of rows) {
    let dead = false;
    try {
      if (r.media_type === 'youtube') {
        // oEmbed : 404 = supprimée, 401/403 = privée ou intégration interdite => inutilisable dans Rally
        const st = await probe('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + r.media_id), 'GET');
        dead = st === 404 || st === 401 || st === 403;
      } else {
        const st = await probe(r.image_url, 'HEAD');
        dead = st === 404 || st === 410; // certains sites refusent HEAD : seuls ces codes = lien mort
      }
    } catch (e) { /* réseau : on ne désactive pas sur une simple erreur */ }
    await db.query('UPDATE content_bank SET checked_at = $1, active = $2 WHERE id = $3', [Date.now(), !dead, r.id]);
  }
  await reloadBank();
}

/* ---------- Démarrage ---------- */
async function init(context) {
  ctx = context;
  if (!ENABLED) { console.log('Simulation désactivée (SIM_ENABLED=false).'); return; }
  try {
    await seedUsers();
    await loadFakes();
    await seedBanks();
    await reloadBank();
    await reloadReplies();
    fakePostCount = (await db.one('SELECT COUNT(*) AS n FROM posts p JOIN users u ON u.id = p.user_id WHERE u.is_fake = TRUE')).n;
    ready = true;
    console.log(`Simulation prête : ${fakes.length} faux comptes, ${bank.length} contenus, ${fakePostCount} posts.`);
    if (fakePostCount < 60) backfill(80).then((n) => console.log(`Simulation : ${n} posts de départ créés.`)).catch((e) => log(e.message));
    scheduleDrip();
    const t = setInterval(() => engagementTick().catch((e) => log(e.message)), 90 * SEC * SCALE);
    if (t.unref) t.unref();
    if (CHECK_IMAGES) {
      later(checkImages, 60 * SEC);
      const c = setInterval(() => checkImages().catch((e) => log(e.message)), 6 * HOUR);
      if (c.unref) c.unref();
    }
  } catch (e) {
    ready = false;
    log('démarrage impossible, le reste de Rally continue :', e.message);
  }
}

module.exports = {
  init, backfill, catchUp, onRealPost, onMessage, welcome,
  isFake, isFakeOnline, importContent, importReplies,
  enabled: () => ready,
  _test: { classify, makeReply, createPost, engagementTick, react, reloadBank, reloadReplies, stats: () => ({ fakes: fakes.length, bank: bank.length, fakePostCount }) }
};
