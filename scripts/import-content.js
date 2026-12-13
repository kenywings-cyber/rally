// Usage : node scripts/import-content.js mon-fichier.json [replies]
// Ajoute des contenus (ou des réponses avec l'option "replies") dans la base, sans doublons.
require('dotenv').config?.();
const fs = require('fs');
const db = require('../db');
const sim = require('../sim');

(async () => {
  const file = process.argv[2];
  const isReplies = process.argv[3] === 'replies';
  if (!file) { console.error('Usage : node scripts/import-content.js fichier.json [replies]'); process.exit(1); }
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(rows)) throw new Error('Le fichier doit contenir une liste [ ... ]');
  await db.init();
  const n = isReplies ? await sim.importReplies(rows) : await sim.importContent(rows);
  console.log(`${n} entrée(s) ajoutée(s) sur ${rows.length} (les doublons sont ignorés).`);
  await db.pool.end();
})().catch((e) => { console.error('Échec :', e.message); process.exit(1); });
