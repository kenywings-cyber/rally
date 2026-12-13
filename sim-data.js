'use strict';
// Données de départ de la simulation. Pour gonfler la banque SANS toucher au code :
// ajoute des entrées dans data/content.json (posts) et data/replies.json (réponses), puis redéploie.

const U = (id, w = 800, h = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=80`;

/* ---------- Faux comptes ---------- */
// [prénom + initiale, centres d'intérêt, activité 1-5, popularité 1-3]
const RAW_PERSONAS = [
  ['Sarah K.', ['communaute', 'business', 'tech'], 5, 3], ['Marc D.', ['tech', 'business', 'humour'], 4, 2],
  ['Léa M.', ['voyage', 'food', 'lifestyle'], 5, 3], ['Nina G.', ['musique', 'lifestyle', 'communaute'], 4, 2],
  ['Paul K.', ['sport', 'humour', 'food'], 3, 1], ['Camille R.', ['lifestyle', 'voyage', 'food'], 4, 2],
  ['Yanis B.', ['sport', 'musique', 'humour'], 4, 2], ['Inès T.', ['business', 'communaute', 'lifestyle'], 3, 2],
  ['Hugo L.', ['tech', 'humour', 'musique'], 3, 1], ['Chloé V.', ['food', 'voyage', 'lifestyle'], 4, 2],
  ['Mehdi A.', ['sport', 'business', 'communaute'], 3, 2], ['Jade P.', ['musique', 'humour', 'lifestyle'], 4, 3],
  ['Lucas F.', ['tech', 'sport', 'business'], 3, 1], ['Manon S.', ['voyage', 'lifestyle', 'communaute'], 4, 2],
  ['Karim H.', ['business', 'tech', 'communaute'], 3, 2], ['Emma C.', ['food', 'lifestyle', 'humour'], 5, 3],
  ['Thomas N.', ['sport', 'tech', 'humour'], 2, 1], ['Sofia B.', ['musique', 'voyage', 'communaute'], 4, 2],
  ['Antoine G.', ['business', 'voyage', 'food'], 3, 1], ['Zoé D.', ['lifestyle', 'humour', 'musique'], 4, 2],
  ['Nassim O.', ['tech', 'communaute', 'sport'], 3, 2], ['Clara M.', ['food', 'lifestyle', 'voyage'], 4, 2],
  ['Julien R.', ['sport', 'business', 'humour'], 2, 1], ['Aya D.', ['musique', 'communaute', 'lifestyle'], 5, 3],
  ['Maxime T.', ['tech', 'business', 'sport'], 3, 1], ['Louise P.', ['voyage', 'food', 'humour'], 4, 2],
  ['Adam K.', ['communaute', 'musique', 'sport'], 3, 2], ['Anaïs L.', ['lifestyle', 'food', 'communaute'], 4, 2],
  ['Bilal S.', ['humour', 'sport', 'tech'], 3, 1], ['Eva W.', ['voyage', 'musique', 'lifestyle'], 4, 3],
  ['Romain C.', ['business', 'tech', 'humour'], 2, 1], ['Lina F.', ['food', 'communaute', 'voyage'], 4, 2],
  ['Samuel E.', ['musique', 'business', 'sport'], 3, 1], ['Margaux H.', ['lifestyle', 'voyage', 'humour'], 4, 2],
  ['Ilyes M.', ['sport', 'communaute', 'tech'], 3, 2], ['Pauline J.', ['food', 'lifestyle', 'business'], 3, 1],
  ['Théo B.', ['tech', 'musique', 'humour'], 3, 1], ['Fatou N.', ['communaute', 'business', 'voyage'], 4, 3],
  ['Enzo V.', ['sport', 'humour', 'musique'], 3, 1], ['Mia A.', ['lifestyle', 'food', 'communaute'], 5, 2]
];

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
const PERSONAS = RAW_PERSONAS.map(([name, interests, activity, popularity], i) => ({
  name, interests, activity, popularity,
  // domaine .invalid : impossible à utiliser pour se connecter ou recevoir un email
  email: `${slug(name)}.${i + 1}@fake.rally.invalid`
}));

/* ---------- Variables dans les textes : {ville} {n} {gros_n} {jour} ---------- */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TOKENS = {
  ville: () => pick(['Paris', 'Lyon', 'Marseille', 'Lisbonne', 'Bruxelles', 'Montréal', 'Dakar', 'Casablanca', 'Bordeaux', 'Lille', 'Nantes', 'Genève', 'Barcelone', 'Abidjan']),
  n: () => String(2 + Math.floor(Math.random() * 8)),
  gros_n: () => String(200 * (1 + Math.floor(Math.random() * 15))),
  jour: () => pick(['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'])
};

/* ---------- Banque de posts ---------- */
const C = (category, body, image = null, weight = 1, media = null, aspect = null) => ({ category, body, image, weight, media, aspect });
// Vidéo YouTube : on ne stocke que l'identifiant. aspect : '16:9' (défaut), '9:16' (Shorts), '1:1', '4:5', '4:3', '21:9'
const Y = (id) => 'https://www.youtube.com/watch?v=' + id;
const V = (category, body, id, aspect = '16:9', weight = 1) => C(category, body, null, weight, Y(id), aspect);
const CONTENT = [
  // tech
  C('tech', "Petit retour d'expérience : j'ai passé la semaine à automatiser mes tâches répétitives avec quelques scripts. Résultat : 6 h gagnées. Ça vaut vraiment le coup de s'y mettre. #productivité"),
  C('tech', "L'IA ne remplace pas les équipes, elle change leur façon de travailler. Ceux qui apprennent à bien lui parler iront beaucoup plus vite. #IA"),
  C('tech', 'Question sincère : vous préférez un outil qui fait tout, ou dix petits outils qui font chacun une chose parfaitement ?'),
  C('tech', 'Mon conseil du jour : sauvegardez vos projets AVANT de tout casser, pas après. Je parle d’expérience 😅 #dev'),
  C('tech', 'On a mis une petite fonctionnalité en ligne hier soir. Zéro bug, zéro stress. Ça arrive une fois par an, je savoure.'),
  C('tech', 'Le meilleur raccourci clavier de ma vie : celui qui m’évite d’ouvrir un onglet de plus. #astuce'),
  C('tech', 'Je teste un nouvel éditeur de code depuis {n} jours. Je ne crois pas que je reviendrai en arrière.'),
  C('tech', 'Apprendre à coder à 30 ans, c’est possible. J’ai commencé sur mon téléphone, dans le train. #apprendre', null, 2),
  // voyage
  C('voyage', '{n} jours à {ville} avec la team. On revient avec des idées plein la tête et beaucoup trop de photos. #voyage', U('1511578314322-379afb476865', 600, 600), 2),
  C('voyage', 'Réveil à 5 h pour voir le lever du soleil sur {ville}. Zéro regret. #aventure'),
  C('voyage', 'Le meilleur endroit où manger à {ville} n’est jamais celui des guides. Demandez aux habitants.'),
  C('voyage', 'Valise bouclée, direction {ville} ce {jour}. Des adresses à ne surtout pas manquer ?'),
  C('voyage', 'Voyager seul m’a appris plus que dix ans de bureau. #solo'),
  C('voyage', 'Petit rappel : le meilleur souvenir de voyage, c’est souvent l’imprévu.'),
  C('voyage', 'Retour de {ville}. Le décalage horaire gagne toujours, mais les souvenirs aussi.', U('1531058020387-3be344556be6', 600, 600)),
  C('voyage', 'Train de nuit, café tiède, paysage qui défile. Je recommande. #slowtravel'),
  // food
  C('food', 'Test du dimanche : tarte aux pommes maison. La pâte a tenu, je suis fier de moi.'),
  C('food', 'Le secret d’un bon café le matin : la patience. Et un peu de lait mousseux, soyons honnêtes ☕'),
  C('food', 'Qui a déjà essayé de faire ses pâtes fraîches ? Je me lance ce {jour}, dites-moi que c’est faisable.'),
  C('food', 'Meal prep du {jour} terminé : {n} repas pour la semaine. Mon futur moi me remercie.'),
  C('food', 'Hot take : le petit-déjeuner est le meilleur repas de la journée. Débattez.', null, 2),
  C('food', 'Restaurant découvert hier à {ville} : produits locaux, service adorable. Je vous donne l’adresse en message 😉'),
  C('food', 'Mon plat réconfort par excellence : un bon gratin. Et vous ?'),
  C('food', 'J’ai enfin réussi mes crêpes sans en rater une seule. Journée parfaite. #cuisine'),
  // sport
  C('sport', 'Séance de {n} km ce matin sous la pluie. Le plus dur, c’était de sortir du lit. #running'),
  C('sport', 'Nouveau record perso en salle aujourd’hui. Merci à ceux qui me poussent à y retourner. 💪'),
  C('sport', 'Le secret des progrès : la régularité, pas l’intensité. Je me le répète chaque lundi.', null, 2),
  C('sport', 'Match de foot entre amis ce {jour}, il manque encore deux joueurs. Qui est partant ?'),
  C('sport', 'Premier cours de yoga. Mon dos me remercie, mes hanches me détestent.'),
  C('sport', 'Vélo au lever du soleil, rue vide, musique dans les oreilles. Le bonheur existe. #vélo'),
  C('sport', 'Objectif du mois : 10 000 pas par jour. On se motive ensemble ?'),
  C('sport', 'Le repos fait aussi partie de l’entraînement. Je me force à le croire.'),
  // musique
  C('musique', 'Concert hier soir à {ville}, des frissons du début à la fin. Rien ne remplace le live. 🎶', U('1511632765486-a01980e01a18', 800, 600), 2),
  C('musique', 'Playlist du {jour} : que du calme pour travailler. Je la partage si ça vous dit.'),
  C('musique', 'Quelle chanson vous met instantanément de bonne humeur ? Je commence : un vieux tube de road trip.'),
  C('musique', 'Je me remets à la guitare après {n} ans de pause. Les doigts souffrent, le cœur est content.'),
  C('musique', 'Découverte du jour : un petit groupe local qui mérite beaucoup plus d’écoutes. #musique'),
  C('musique', 'Rien de mieux qu’un vinyle un dimanche pluvieux.'),
  C('musique', 'Écrire une chanson, c’est tenir un journal intime que tout le monde peut lire.'),
  C('musique', 'Festival cet été : on cherche encore des partants pour s’organiser. #festival'),
  // business
  C('business', 'Le meilleur conseil que j’ai reçu cette année : construis une communauté, pas un produit.', null, 3),
  C('business', 'Un client m’a dit « merci d’avoir été honnête ». C’est le plus beau retour qu’on puisse recevoir.'),
  C('business', 'Premier mois en freelance : plus de liberté, plus de responsabilités, et un autre rapport au temps.'),
  C('business', 'Réunion de {n}0 minutes qui aurait pu être un message. Vous connaissez ? 😅'),
  C('business', 'Ce qui fait la différence dans une équipe : la confiance, bien avant les outils.'),
  C('business', 'Je recrute : si vous aimez construire des choses utiles, parlons-en. Écrivez-moi.'),
  C('business', 'Bilan de la semaine : 3 priorités, 2 réussies, 1 reportée. C’est ça aussi, avancer.'),
  C('business', 'Réseauter, ce n’est pas collectionner des contacts, c’est entretenir des relations. #réseau'),
  // lifestyle
  C('lifestyle', 'Matinée calme, balcon, soleil. Rien d’autre à ajouter. ☀️', U('1522071820081-009f0129c71c', 800, 600), 2),
  C('lifestyle', 'Je me suis offert une semaine sans réseaux le soir. Mon sommeil dit merci.'),
  C('lifestyle', 'Petit rituel du soir : un thé, un livre, zéro écran. Je recommande vivement.'),
  C('lifestyle', 'Rangement de printemps terminé : trois sacs donnés, un placard qui respire.'),
  C('lifestyle', 'Se lever tôt, ce n’est pas pour tout le monde, mais le silence du matin est précieux.', U('1499856871958-5b9627545d1a', 800, 600)),
  C('lifestyle', 'Marcher sans destination, c’est ma façon de réfléchir. #balade'),
  C('lifestyle', 'Une plante de plus sur le rebord de la fenêtre. Oui, c’est devenu un problème.'),
  C('lifestyle', 'Ce {jour}, je ne fais rien et je l’assume totalement.'),
  // humour
  C('humour', 'Moi : « je vais me coucher tôt ». Il est 2 h du matin et je regarde une vidéo sur la fabrication des crayons.', null, 2),
  C('humour', 'Mon téléphone : 1 % de batterie. Mon chargeur : à l’autre bout de la ville.'),
  C('humour', 'Être adulte, c’est être content quand un colis arrive.'),
  C('humour', 'Le wifi tombe en panne pile quand je dis « je télécharge juste un truc ».'),
  C('humour', 'Mon plan : être productif. Mon cerveau : et si on rangeait les câbles à la place ?'),
  C('humour', 'Quelqu’un a déjà réussi à plier un drap housse ? Je veux des preuves.'),
  C('humour', 'Le lundi, c’est comme les mises à jour : on sait que ça arrive et on fait semblant de ne pas voir.'),
  C('humour', 'J’ai dit « juste un épisode » il y a trois saisons.'),
  // communauté Rally
  C('communaute', 'Le rassemblement de la communauté Rally à Paris était incroyable. Merci aux {gros_n}+ membres présents. #RallyTogether', U('1540575467063-178a50c2df87', 800, 600), 3),
  C('communaute', 'Nouvelle vidéo : comment Rally réinvente le networking avec l’IA.', U('1611162617213-7d7a39e9b1d7', 800, 450), 2),
  C('communaute', 'Premier message envoyé sur Rally ce matin, premier échange avec quelqu’un à {ville}. J’aime ce truc.'),
  C('communaute', 'Idée pour Rally : un onglet pour retrouver facilement les conversations importantes. Vous en pensez quoi ?'),
  C('communaute', 'Petit rappel bienveillant : un message sympa envoyé aujourd’hui peut changer la journée de quelqu’un.', null, 2),
  C('communaute', 'Bienvenue aux nouveaux arrivés sur Rally ! N’hésitez pas à poser vos questions, on est là.'),
  C('communaute', 'Ce que j’aime ici : on discute vraiment, on ne fait pas que défiler.'),
  C('communaute', 'Qui est dispo pour un café virtuel ce {jour} ? On parle projets, passions, tout ce que vous voulez.'),

  // ----- vidéos YouTube (lecteur intégré, aucune vidéo hébergée chez nous) -----
  V('tech', 'La toute première vidéo publiée sur YouTube. Ça ne date pas d’hier et on la regarde encore. #histoire', 'jNQXAC9IVRw', '4:3'),
  V('humour', 'Pause animation du jour : un lapin géant, des rongeurs insolents, et un film libre de droits. #cinéma', 'aqz-KE-bpKQ', '16:9', 2),
  V('lifestyle', 'Un court-métrage open source qui m’a vraiment ému. Regardez jusqu’à la fin. #cinéma', 'eRsGyueVLvQ', '16:9', 2),
  V('humour', 'Ressortie du dimanche : Big Buck Bunny, parce qu’on a tous besoin d’un peu de douceur.', 'YE7VzlLtp-4'),
  V('communaute', 'Vidéo du jour à partager avec quelqu’un qui en a besoin. Dites-moi si vous aimez 💛', 'aqz-KE-bpKQ'),
  // ----- musique (YouTube) -----
  V('musique', 'Je vous préviens : cette chanson va rester dans votre tête toute la journée 🎶 #musique', 'dQw4w9WgXcQ', '16:9', 2),
  V('musique', 'Qui se souvient de l’été où tout le monde dansait comme ça ? #nostalgie', '9bZkp7q19f0'),
  V('musique', 'Playlist du jour : celle-ci, c’est un classique qui ne vieillit pas. #musique', 'fJ9rUzIMcZQ'),
  V('musique', 'Impossible de ne pas chanter le refrain. Vous aussi ? 🎤', 'JGwWNGJdvx8'),
  V('musique', 'Pour ceux qui ont besoin de faire une pause et de respirer un peu. #musique', 'RgKAFK5djSk'),
  V('musique', 'Une chanson que j’ai écoutée en boucle cette semaine. Je ne m’en lasse pas.', 'kJQP7kiw5Fk')
];

/* ---------- Réponses : mots-clés qui déclenchent chaque famille (sans accents) ---------- */
// Ordre = priorité. "question" est détectée par le point d'interrogation.
const KIND_ORDER = ['safety', 'thanks', 'bye', 'howareyou', 'greet', 'laugh', 'rally', 'compliment', 'question'];
const KIND_KEYWORDS = {
  safety: ['suicid', 'me tuer', 'en finir', 'mourir', 'plus envie de vivre', 'me faire du mal', 'automutil'],
  thanks: ['merci', 'thanks', 'thx'],
  bye: ['bye', 'a plus', 'a bientot', 'bonne nuit', 'bonne soiree', 'ciao', 'a demain', 'bonne journee'],
  howareyou: ['ca va', 'comment vas', 'comment tu vas', 'tu vas bien', 'la forme', 'quoi de neuf'],
  greet: ['salut', 'bonjour', 'bonsoir', 'coucou', 'hello', 'hey', 'slt', 'cc'],
  laugh: ['haha', 'mdr', 'lol', 'ptdr', 'xd'],
  rally: ['rally', 'appli', 'application'],
  compliment: ['bravo', 'super', 'genial', 'cool', 'top', 'bien joue', 'felicitations']
};

const REPLIES = {
  safety: [
    "Je suis vraiment désolé de lire ça, {prénom}. Ce que tu ressens compte, et tu n'as pas à le porter seul(e). Parles-en dès maintenant à un proche, ou à un service d'aide près de chez toi (en France, le 3114 répond jour et nuit). Je reste là pour discuter."
  ],
  greet: [
    'Salut {prénom} ! Ça fait plaisir de te lire 😊', 'Hello {prénom} ! Comment se passe ta journée ?', 'Coucou ! Content de te voir par ici.',
    'Hey {prénom} ! Quoi de beau aujourd’hui ?', 'Salut ! Ça faisait un moment, non ?', 'Bonjour {prénom} ! J’espère que ta journée commence bien.',
    'Hey ! Ravi qu’on échange enfin.', 'Salut {prénom}, bienvenue dans la conversation 🙂'
  ],
  howareyou: [
    'Ça va bien, merci ! Et toi, quoi de neuf ?', 'Plutôt bien, une journée bien remplie. Et de ton côté ?', 'Ça va super, merci de demander ! Toi ça roule ?',
    'La forme ! Un peu de fatigue mais ça va. Et toi ?', 'Très bien, j’ai pas mal avancé aujourd’hui. Et toi, comment tu vas ?',
    'Ça va, merci {prénom} ! Tu as prévu quoi de sympa cette semaine ?', 'Au top, il fait beau et je suis de bonne humeur 😄 Et toi ?', 'Tranquille, merci ! Raconte-moi ta journée.'
  ],
  thanks: [
    'Avec plaisir !', 'De rien, c’est normal 😊', 'Pas de souci, quand tu veux.', 'Je t’en prie {prénom} !', 'Avec grand plaisir, n’hésite pas si besoin.', 'C’est un plaisir, vraiment.'
  ],
  bye: [
    'À bientôt {prénom} !', 'Bonne continuation, on se reparle vite 👋', 'À plus tard ! Prends soin de toi.', 'Merci pour l’échange, à très vite.', 'Bonne suite de journée à toi !'
  ],
  laugh: [
    'Haha, j’avoue 😄', 'Ça m’a fait rire aussi !', 'Haha, tu m’as eu.', 'Mdr, trop bien 😂', 'Ah ça, c’est exactement ça !'
  ],
  rally: [
    'Rally, j’aime bien l’ambiance : ici on peut vraiment discuter. Et toi, tu l’utilises depuis longtemps ?', 'L’appli est encore jeune mais elle a un vrai potentiel, je trouve. Tu as une fonctionnalité préférée ?',
    'Ce que j’apprécie sur Rally, c’est que les échanges sont simples et directs. Tu en penses quoi ?', 'Je suis plutôt fan du concept. Qu’est-ce qui t’a donné envie de t’inscrire ?',
    'J’espère que tu t’y plais ! Dis-moi s’il y a un truc que tu aimerais voir arriver.'
  ],
  compliment: [
    'Merci, ça me touche 😊', 'C’est gentil, merci {prénom} !', 'Oh, merci beaucoup, ça fait plaisir.', 'Ça me fait super plaisir, merci !', 'Tu es adorable, merci 🙏'
  ],
  question: [
    'Bonne question ! Perso, je dirais que ça dépend du moment, mais j’ai tendance à tester d’abord. Et toi ?', 'Hmm, j’hésite. Je pencherais plutôt pour oui, mais je ne suis pas sûr. Tu en penses quoi ?',
    'Ça dépend vraiment des cas. Pour moi, le plus important, c’est de rester simple. Et de ton côté ?', 'Je n’ai pas de réponse toute faite, mais je dirais d’essayer et d’ajuster ensuite.',
    'Intéressant ! Je m’étais justement posé la question récemment.', 'Je dirais oui, mais avec des nuances. Qu’est-ce qui te fait poser la question ?',
    'Franchement, je suis partagé. J’aimerais bien avoir ton avis avant de trancher.', 'Pour être honnête, je ne sais pas trop. Je me renseigne et je te dis ça !',
    'Tout dépend de ce que tu cherches, en fait. Tu as une préférence ?', 'Excellente question, {prénom}. Laisse-moi y réfléchir et on en reparle.'
  ],
  default: [
    'Je vois ce que tu veux dire.', 'Intéressant ! Raconte-m’en un peu plus ?', 'Ah oui, je comprends tout à fait.', 'Ça me parle beaucoup, j’ai vécu un peu la même chose.',
    'Bonne idée, je note !', 'Je suis assez d’accord avec toi.', 'Ha, je ne l’avais pas vu comme ça. Merci de l’avoir dit.', 'C’est bien, ça. Et ensuite, il s’est passé quoi ?',
    'Ça se tient, vraiment.', 'Je te suis complètement.', 'Oh, super ! Tu m’en dis plus ?', 'Ça me donne envie d’essayer aussi.', 'Pas faux du tout 😊', 'Je vois, c’est une belle façon de le voir.'
  ],
  followup: [
    'Et toi, quoi de neuf de ton côté ?', 'Tu fais quoi de beau ce week-end ?', 'Tu travailles sur un projet en ce moment ?', 'Tu as découvert des choses sympas récemment ?',
    'Dis-moi, qu’est-ce qui t’a amené sur Rally ?', 'Tu es plutôt du matin ou du soir ?', 'Et sinon, une bonne série ou un bon livre à me conseiller ?', 'Tu es de quelle ville, déjà ?',
    'Qu’est-ce qui te passionne en ce moment ?', 'Tu as un petit rituel pour bien démarrer la journée ?'
  ],
  welcome: [
    'Bienvenue sur Rally {prénom} ! N’hésite pas si tu as des questions 😊', 'Hello {prénom}, bienvenue ! Tu viens d’arriver ? Dis-moi si je peux t’aider à t’y retrouver.',
    'Salut {prénom} ! Content de te voir rejoindre Rally. Qu’est-ce qui t’a donné envie de venir ?', 'Bienvenue {prénom} ! Fais le tour du fil, il y a de belles discussions.',
    'Hey {prénom} ! Ravi de t’accueillir. Tu t’intéresses à quoi en ce moment ?', 'Coucou {prénom}, bienvenue dans la communauté 🙌'
  ],
  comment: [
    'Trop bien !', 'Merci du partage 🙏', 'Je suis totalement d’accord avec toi.', 'Intéressant, tu peux en dire plus ?', 'Ça donne envie !', 'Bravo, continue comme ça 👏',
    'Pareil de mon côté 😄', 'Bonne idée, je note.', 'Haha je me reconnais complètement.', 'Belle énergie !', 'Excellent conseil, merci.', 'Je m’y mets aussi cette semaine.',
    'Félicitations !', 'Magnifique 😍', 'Tellement vrai.', 'On s’organise ça quand tu veux.', 'Merci, ça tombe au bon moment.', 'Je partage ton avis à 100 %.',
    'Dis-moi tout en message !', 'Quel beau projet.', 'Ça me parle énormément.', 'Mdr, trop vrai 😂', 'Super initiative !', 'Je valide complètement.', 'Merci pour l’inspiration ✨',
    'Je vais essayer, merci !', 'Là, tu touches un point important.', 'Très bien dit.', 'Allez, on y croit !', 'J’adore 🔥'
  ]
};

module.exports = { PERSONAS, CONTENT, REPLIES, KIND_ORDER, KIND_KEYWORDS, TOKENS };
