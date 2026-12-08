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

## Structure

- `server.js` : API, sessions, messagerie temps réel, IA, OAuth
- `db.js` : connexion Postgres + création des tables
- `public/` : le front de Rally (inchangé)
