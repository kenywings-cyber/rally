# Rally — Le mouvement

PWA de messagerie / réseau avec assistants IA. Node + Express + WebSocket + Postgres.

## Déployer sur Railway (5 min)

1. Pousse ce dépôt sur GitHub, puis Railway > **New Project > Deploy from GitHub repo**.
2. Dans le même projet : **+ New > Database > PostgreSQL**.
3. Service Rally > **Variables** > **New Variable** :
   `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
4. Service Rally > **Settings > Networking > Generate Domain**.
5. Ouvre le lien : crée un compte, c'est prêt. Les tables se créent toutes seules.

Variables facultatives (IA, email, Google, Apple) : voir `.env.example`.

## Connexion Google / Apple

Rien à toucher dans le code : colle les clés dans les variables Railway et les
boutons s'activent. Redirect URIs à déclarer chez eux :

- `https://TON-DOMAINE/api/auth/google/callback`
- `https://TON-DOMAINE/api/auth/apple/callback`

## En cas de problème

Railway > service Rally > **Deployments > View logs**. Les erreurs sont écrites en clair
(base injoignable, variable manquante…). `GET /healthz` doit répondre `ok`.

## API (toutes protégées par session + CSRF, sauf auth)

- Compte : `/api/signup`, `/api/login`, `/api/logout`, `/api/me`, `/api/forgot`, `/api/reset`, OAuth Google/Apple
- Messagerie : `/api/users`, `/api/messages/:id`, `POST /api/messages`, `/api/read`
- Fil : `GET /api/posts?before=`, `POST /api/posts`, `DELETE /api/posts/:id`, `POST /api/posts/:id/like`, `GET|POST /api/posts/:id/comments`
- Notifications : `GET /api/notifications`, `POST /api/notifications/read` (`{id}` ou `{all:true}`)
- Temps réel (`/ws`) : `message`, `typing`, `read`, `presence`, `post`, `post_deleted`, `notification`
- IA : `POST /api/ai` (la clé reste côté serveur)

## Simulation (faux comptes / fil infini)

`sim.js` + `sim-data.js` : 40 faux comptes (`users.is_fake`), une banque de contenus (`content_bank`) et de réponses (`reply_bank`).
Fil infini (les posts sont créés **et sauvegardés** quand on scrolle), nouveaux posts toutes les 2 à 15 min, likes/commentaires,
réactions aux vrais posts, réponses en messagerie, messages de bienvenue.
- Vidéos YouTube (formats 16:9, vertical 9:16, carré…) et musique Spotify : lecteur chargé seulement au toucher. Un utilisateur peut aussi coller un lien YouTube/Spotify dans son post.
- Gonfler la banque : voir `data/README.md` (fichier `data/content.json`, importé au démarrage).
- Tout couper : `SIM_ENABLED=false`. Tout supprimer : `node scripts/purge-fake.js`.

## Structure

- `server.js` : API, sessions, messagerie temps réel, IA, OAuth
- `db.js` : connexion Postgres + création des tables
- `public/` : le front de Rally. `js/realtime.js` (WebSocket), `js/posts.js` (fil), `js/notifications.js`, `js/format.js` (dates)
- `public/sw.js` : service worker (réseau d'abord pour HTML/JS/CSS : plus de vieux code après un déploiement)
