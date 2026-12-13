# Gonfler la banque de contenus

Copie `content.example.json` en **`content.json`**, ajoute tes entrées, pousse sur GitHub : au prochain démarrage de Rally
elles sont importées automatiquement (les doublons sont ignorés).

- `category` : tech, voyage, food, sport, musique, business, lifestyle, humour, communaute (ou une nouvelle, elle sera utilisée par tous)
- `body` : le texte (280 caractères max). Variables possibles : `{ville}` `{n}` `{gros_n}` `{jour}`
- `image` (facultatif) : lien `https://` direct vers une image. Les liens morts (404) sont désactivés automatiquement.
- `media` (facultatif) : un lien **YouTube** (vidéo, short, YouTube Music) ou **Spotify** (titre, album, playlist, podcast). Rien n'est hébergé chez nous.
  - Un lien `youtube.com/shorts/...` est automatiquement affiché en **vertical (9:16)**.
  - `aspect` force le format du cadre : `16:9` (défaut), `9:16`, `1:1`, `4:5`, `4:3`, `21:9`.
  - Les vidéos supprimées, privées ou qui interdisent l'intégration sont désactivées automatiquement (contrôle quotidien).
  - Une entrée = soit une `image`, soit un `media`, pas les deux.
- `weight` (facultatif, 1 à 10) : plus c'est haut, plus le contenu revient souvent.

Même principe pour **`replies.json`** (réponses des faux comptes en messagerie) :

    [ { "kind": "default", "body": "Ah oui, raconte-moi ça !" },
      { "kind": "greet",   "body": "Salut {prénom} !" } ]

Familles : greet, howareyou, thanks, bye, laugh, rally, compliment, question, default, followup, welcome, comment.
Pour créer ta propre famille : ajoute `"kind": "sport", "keywords": ["foot","match"], "body": "..."` (et mets son nom dans l'ordre de priorité de `sim-data.js` si besoin).

Droits d'auteur : n'utilise que des images libres de droits (Unsplash, Pexels, Wikimedia…) ou à toi.
