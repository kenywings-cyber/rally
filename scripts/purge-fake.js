// Usage : node scripts/purge-fake.js
// Supprime TOUS les faux comptes et ce qui leur est lié (posts, likes, commentaires, notifications, messages).
// Les vrais utilisateurs et leurs publications ne sont pas touchés.
// IMPORTANT : mets SIM_ENABLED=false dans Railway, sinon le moteur les recrée au prochain démarrage.
require('dotenv').config?.();
const db = require('../db');

(async () => {
  await db.init();
  const r = await db.query('DELETE FROM users WHERE is_fake = TRUE');
  console.log(`${r.rowCount} faux compte(s) supprimé(s), avec tout ce qui leur est lié.`);
  console.log('Pense à définir SIM_ENABLED=false sur Railway pour qu\'ils ne reviennent pas.');
  await db.pool.end();
})().catch((e) => { console.error('Échec :', e.message); process.exit(1); });
