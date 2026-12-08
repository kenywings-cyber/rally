/* =====================================================
   ===== BASE DE DONNÉES DES IA (Rally) =====
   ===================================================== */

window.AI_MODELS = [
  // === GÉNÉRALISTES ===
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    company: 'OpenAI',
    category: 'general',
    tagline: 'Le plus polyvalent',
    description: 'Raisonnement, redaction, analyse, code.',
    color: '#10A37F',
    icon: 'chatgpt',
    badge: 'Populaire',
    greeting: 'Bonjour ! Je suis ChatGPT. Comment puis-je vous aider aujourd hui ?',
    specialties: ['Redaction', 'Analyse', 'Code', 'Traduction']
  },
  {
    id: 'gemini',
    name: 'Gemini',
    company: 'Google',
    category: 'general',
    tagline: 'Multimodal par nature',
    description: 'Texte, image, video, audio. L IA de Google.',
    color: '#4285F4',
    icon: 'gemini',
    badge: 'Multimodal',
    greeting: 'Salut ! Je suis Gemini. Je peux analyser du texte, des images, des videos et de l audio. Que veux-tu explorer ?',
    specialties: ['Multimodal', 'Recherche', 'Images', 'Videos']
  },
  {
    id: 'claude',
    name: 'Claude',
    company: 'Anthropic',
    category: 'general',
    tagline: 'Reflexion profonde',
    description: 'Excellent pour l analyse, la redaction longue.',
    color: '#D97757',
    icon: 'claude',
    badge: 'Reflexion',
    greeting: 'Bonjour. Je suis Claude. Je suis particulierement doue pour l analyse nuancee et les textes longs. De quoi avez-vous besoin ?',
    specialties: ['Analyse', 'Redaction', 'Nuance', 'Recherche']
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    company: 'DeepSeek',
    category: 'general',
    tagline: 'Raisonnement open',
    description: 'Raisonnement avance, code, maths.',
    color: '#4D6BFE',
    icon: 'deepseek',
    badge: 'Raisonnement',
    greeting: 'Bonjour ! DeepSeek ici. Je brille en code, maths et raisonnement logique. Pose-moi une colle.',
    specialties: ['Code', 'Maths', 'Logique', 'Raisonnement']
  },
  {
    id: 'cursor',
    name: 'Cursor',
    company: 'Anysphere',
    category: 'code',
    tagline: 'L IA des developpeurs',
    description: 'Assistant de code ultra-puissant.',
    color: '#1A1A1A',
    icon: 'cursor',
    badge: 'Code',
    greeting: 'Salut, je suis Cursor. Je code, je debogue, je refactorise. Quel projet on attaque ?',
    specialties: ['Code', 'Debug', 'Refactoring', 'Architecture']
  },
  // === IMAGES ===
  {
    id: 'dalle',
    name: 'DALL·E',
    company: 'OpenAI',
    category: 'image',
    tagline: 'Images creatives',
    description: 'Genere des images a partir de texte.',
    color: '#FF6B35',
    icon: 'dalle',
    badge: 'Image',
    greeting: 'Bonjour ! Decris-moi une image et je la genere pour toi.',
    specialties: ['Images', 'Illustration', 'Art', 'Design']
  },
  {
    id: 'midjourney',
    name: 'Midjourney',
    company: 'Midjourney',
    category: 'image',
    tagline: 'Art haut de gamme',
    description: 'Images artistiques et stylisees.',
    color: '#5865F2',
    icon: 'midjourney',
    badge: 'Art',
    greeting: 'Bienvenue dans Midjourney. Decrivez votre vision, je la rends en image.',
    specialties: ['Art', 'Design', 'Concept', 'Photo']
  },
  {
    id: 'flux',
    name: 'FLUX',
    company: 'Black Forest',
    category: 'image',
    tagline: 'Precision extreme',
    description: 'Images photorealistes avec controle total.',
    color: '#8B5CF6',
    icon: 'flux',
    badge: 'Photo',
    greeting: 'FLUX a votre service. Decrivez une scene, je la genere en photorealisme.',
    specialties: ['Photorealisme', 'Portraits', 'Paysages', 'Produits']
  },
  {
    id: 'stable',
    name: 'Stable Diffusion',
    company: 'Stability AI',
    category: 'image',
    tagline: 'Open source libre',
    description: 'Generation d images open source.',
    color: '#A855F7',
    icon: 'stable',
    badge: 'Open',
    greeting: 'Stable Diffusion ici. Je genere tout ce que tu veux, sans limite.',
    specialties: ['Images', 'LoRA', 'Custom', 'Open']
  },
  // === VIDÉOS ===
  {
    id: 'sora',
    name: 'Sora',
    company: 'OpenAI',
    category: 'video',
    tagline: 'Videos cinematiques',
    description: 'Genere des videos realistes a partir de texte.',
    color: '#EF4444',
    icon: 'sora',
    badge: 'Cinema',
    greeting: 'Je suis Sora. Decris-moi une scene et je la filme.',
    specialties: ['Videos', 'Cinema', 'Animation', 'Realisme']
  },
  {
    id: 'runway',
    name: 'Runway',
    company: 'Runway',
    category: 'video',
    tagline: 'Creation video pro',
    description: 'Edition et generation video pro.',
    color: '#10B981',
    icon: 'runway',
    badge: 'Pro',
    greeting: 'Runway a l appareil. Pret a creer de la video de qualite pro.',
    specialties: ['Videos', 'Montage', 'Effets', 'Motion']
  },
  {
    id: 'veo',
    name: 'Veo',
    company: 'Google',
    category: 'video',
    tagline: 'Video haute fidelite',
    description: 'Generation video realiste HD.',
    color: '#F59E0B',
    icon: 'veo',
    badge: 'HD',
    greeting: 'Veo ici. Decris une scene, je la genere en haute fidelite.',
    specialties: ['Videos HD', 'Realisme', 'Cinema', 'Pub']
  },
  // === AUDIO ===
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    company: 'ElevenLabs',
    category: 'audio',
    tagline: 'Voix ultra-realistes',
    description: 'Synthese vocale et clonage de voix.',
    color: '#6366F1',
    icon: 'elevenlabs',
    badge: 'Voix',
    greeting: 'ElevenLabs ici. Je genere des voix naturelles a partir de texte.',
    specialties: ['Voix', 'Clonage', 'Doublage', 'Livres']
  },
  {
    id: 'suno',
    name: 'Suno',
    company: 'Suno',
    category: 'audio',
    tagline: 'Musique generative',
    description: 'Cree des chansons completes.',
    color: '#F97316',
    icon: 'suno',
    badge: 'Musique',
    greeting: 'Suno a l appareil. Decris un style et je compose ta chanson.',
    specialties: ['Musique', 'Chansons', 'Compo', 'Paroles']
  }
];

window.AI_RESPONSES = {
  chatgpt: [
    "Bonne question ! Voici ce que je peux te dire :\n\n**Les points cles :**\n1. Commence par definir ton objectif principal\n2. Identifie les ressources dont tu disposes\n3. Etablis un plan d action progressif\n\nVeux-tu que je developpe un point en particulier ?",
    "Je vois ce que tu veux dire. Voici une approche structuree :\n\n### Etape 1 : Analyse\nComprendre le contexte et les contraintes.\n\n### Etape 2 : Strategie\nDefinir les priorites et les actions cles.\n\n### Etape 3 : Execution\nMettre en place un suivi regulier.\n\nQu est-ce que tu en penses ?",
    "Excellente question. Pour te repondre precisement, j aurais besoin de quelques precisions :\n\n- Quel est ton contexte exact ?\n- Quel resultat souhaites-tu obtenir ?\n- Y a-t-il des contraintes particulieres ?\n\nAvec ces infos, je pourrai te donner une reponse sur mesure."
  ],
  gemini: [
    "J ai analyse ta demande. Voici ce que je peux te proposer :\n\n**Option A** - Approche rapide : solution simple et directe\n**Option B** - Approche complete : solution detaillee avec suivi\n\nLaquelle preferes-tu ?",
    "Interessant ! En combinant texte et analyse visuelle, voici ce que je vois :\n\n- Ton idee a du potentiel\n- Il faut la structurer davantage\n- Je peux t aider a creer un visuel pour illustrer\n\nVeux-tu que je genere une image ?",
    "D apres ma recherche, voici les informations pertinentes :\n\nPoint 1 : C est un sujet en pleine evolution\nPoint 2 : Les meilleures pratiques evoluent rapidement\nPoint 3 : L important est de rester flexible\n\nSouhaites-tu des sources ou des exemples concrets ?"
  ],
  claude: [
    "Je comprends ta question. Laisse-moi y reflechir posement.\n\nCe sujet presente plusieurs nuances importantes :\n\n1. **Le contexte** joue un role determinant\n2. **Les intentions** derriere la demande comptent autant que la demande elle-meme\n3. **Les consequences** a long terme meritent d etre pesees\n\nQuel est ton ressenti sur la question ?",
    "Bonne question, et elle merite une reponse nuancee.\n\nD un cote, il y a des arguments solides en faveur de cette approche. De l autre, certaines limites doivent etre prises en compte.\n\nMon conseil : commence par une experimentation a petite echelle, puis ajuste en fonction des resultats.\n\nQu en penses-tu ?",
    "Je vais te repondre avec honnetete : cette question est complexe et il n y a pas de reponse unique.\n\nCe que je peux te dire avec confiance :\n- Le sujet est important\n- Les avis divergent legitimement\n- La meilleure approche depend de ton contexte\n\nVeux-tu qu on explore ensemble les differentes perspectives ?"
  ],
  deepseek: [
    "Analyse logique de ta demande :\n\nEntree : [ta question]\nProcessus : decomposition -> analyse -> synthese\nSortie : solution optimisee\n\nVoici ma recommandation technique :\n\n1. Identifie les variables cles\n2. Modelise les relations\n3. Optimise selon tes contraintes\n\nBesoin d un exemple de code ?",
    "Question interessante. Decomposons-la :\n\n**Premisse 1** : ton besoin initial\n**Premisse 2** : les contraintes techniques\n**Conclusion** : la solution la plus efficace\n\nVoici un pseudo-code pour illustrer :\n\ndef solve(problem):\n  analyse\n  traitement\n  return solution\n\nTu veux que je developpe l algorithme ?",
    "Raisonnement etape par etape :\n\nEtape 1 - Comprendre le probleme\nEtape 2 - Identifier les patterns\nEtape 3 - Formuler une hypothese\nEtape 4 - Verifier la logique\n\nMa conclusion : la solution la plus robuste est celle qui minimise les hypotheses. Tu veux qu on creuse ?"
  ],
  cursor: [
    "Je vois ce que tu veux faire. Voici comment je structurerais le code :\n\n// Structure optimale\nconst solution = {\n  init: () => setup,\n  process: (data) => logique,\n  cleanup: () => reset\n};\n\nTu veux que je genere le fichier complet ?",
    "Pour ce type de probleme, voici l architecture recommandee :\n\nsrc/\n  components/\n    Feature.jsx\n  hooks/\n    useFeature.js\n  utils/\n    helpers.js\n  index.js\n\nJe peux te generer chaque fichier. On commence par lequel ?",
    "Ce bug est classique. Voici la cause probable :\n\nUne mauvaise gestion de l etat ou un effet de bord non controle.\n\nFix rapide :\nuseEffect(() => {\n  // cleanup\n  return () => { reset };\n}, [dependencies]);\n\nVeux-tu que je regarde ton code actuel ?"
  ],
  dalle: [
    "Image generee !\n\nVoici ce que j ai cree a partir de ta description :\n\n**Prompt utilise :** ta description\n**Style :** Cinematique, eclairage doux\n**Resolution :** 1024x1024\n\n[Grille de 2 images generees]\n\nTu veux que je modifie quelque chose ? (couleurs, style, composition...)",
    "Creation terminee !\n\nJ ai interprete ta demande comme suit :\n\n- **Sujet :** au centre, mise en valeur\n- **Ambiance :** chaleureuse et moderne\n- **Palette :** tons doux et contrastes\n\n[Grille de 3 images]\n\nDis-moi ce que tu ajusterais.",
    "4 variantes generees !\n\nChaque version explore un style different :\n\n1. **Realiste** - fidele a ta description\n2. **Artistique** - interpretation picturale\n3. **Minimaliste** - epure et moderne\n4. **Cinematique** - ambiance film\n\n[Grille de 4 images]\n\nLaquelle te parle le plus ?"
  ],
  sora: [
    "Video generee !\n\n**Duree :** 8 secondes\n**Resolution :** 1080p\n**Style :** Cinematique\n\n[Thumbnail video avec play]\n\nScene : ta description, rendue avec un eclairage naturel et un mouvement fluide.\n\nTu veux une version plus longue ou un autre angle ?",
    "Clip cree !\n\nJ ai genere une sequence de **5 secondes** a partir de ton prompt.\n\n**Caracteristiques :**\n- Mouvement de camera fluide\n- Eclairage coherent\n- Ambiance realiste\n\n[Thumbnail video]\n\nSouhaites-tu modifier le style ou la duree ?",
    "Sequence generee !\n\n**Prompt :** ta description\n**Format :** 16:9, 12 secondes\n**Ambiance :** ta demande, sublimee\n\n[Thumbnail video avec duree]\n\nJe peux te generer des variantes avec d autres angles ou ambiances."
  ],
  elevenlabs: [
    "Message vocal genere !\n\n**Voix :** Naturelle, chaleureuse\n**Duree :** 15 secondes\n**Langue :** Francais\n\n[Waveform audio avec play]\n\nTon texte, lu avec une intonation naturelle et expressive.\n\nTu veux une autre voix ou un autre ton ?",
    "Audio cree !\n\nJ ai synthetise ton texte avec une voix **feminine, posee et claire**.\n\n[Waveform audio]\n\n**Options disponibles :**\n- Voix masculine / feminine\n- Ton calme / energique\n- Vitesse ajustable\n\nDis-moi ce que tu preferes.",
    "Voix generee !\n\nTa phrase a ete transformee en audio naturel.\n\n[Waveform audio avec lecture]\n\nJe peux aussi cloner une voix existante ou doubler une video. Tu veux essayer ?"
  ],
  suno: [
    "Chanson generee !\n\n**Titre :** Rally Anthem\n**Style :** Electro-pop energique\n**Duree :** 2:34\n\n[Cover audio avec play]\n\n**Paroles :**\nOn se rassemble, on avance ensemble...\nLa communaute Rally, rien ne nous ressemble...\n\nTu veux modifier les paroles ou le style ?",
    "Morceau cree !\n\nJ ai compose une piste **instrumentale** dans le style que tu as decrit.\n\n[Cover audio]\n\n**Ambiance :** motivational, energique, moderne.\n\nJe peux ajouter des paroles ou changer le tempo. On ajuste ?",
    "Ta chanson est prete !\n\n**Genre :** Pop-rock inspirant\n**Mood :** Celebration, rassemblement\n\n[Cover audio avec play]\n\nTogether we rise, together we shine...\n\nTu veux que je genere une version avec d autres paroles ?"
  ]
};

window.AI_FALLBACK_RESPONSE = [
  "Bonne question ! Voici ce que je peux te dire : c est un sujet interessant qui merite qu on s y penche. Peux-tu me donner plus de contexte pour que je te reponde precisement ?",
  "J ai bien recu ta demande. Pour te donner la meilleure reponse possible, j aurais besoin de quelques precisions. Quel est ton objectif exact ?",
  "Interessant ! Je note ta question. Voici une piste de reflexion : commence par identifier les points cles, puis structure ta pensee. Tu veux qu on creuse ensemble ?"
];