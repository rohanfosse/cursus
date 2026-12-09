---
sujet: Brief de la session Page vive, changements P1 à P7 du pont Cursus
pour: la session Claude Code ouverte dans C:\Users\rfosse\Bureau\pagevive, et Rohan
cree: 2026-12-04
spec: .claude/specs/deep-interview-pont-pagevive.md (dépôt Cursus)
---

# Brief Page vive : ce que Cursus attend (P1 à P7)

## À lire d'abord

Rohan a décidé le 04/12/2026 que tout le contenu pédagogique vit dans Page
vive. Cursus (comptes, promos, messagerie, devoirs, notes) affiche l'espace de
la promo dans un panneau, montre le suivi des séances aux enseignants et
signale les quiz en direct. Il ne garde aucun contenu. Les décisions de
l'entretien sont dans la spec, au chemin
`C:\Users\rfosse\OneDrive - Cesi\Code\Outils\slack-like-electron\.claude\specs\deep-interview-pont-pagevive.md`.

Ce brief a été écrit depuis la session Cursus, après une lecture du code de
Page vive (sans rien y changer). Il précise P1 à P7 et fixe le contrat d'API
que Cursus va consommer. La session Page vive lit le dépôt Cursus, elle ne le
modifie pas (`docs/guides/deux-postes.md:190`).

Les règles de Page vive s'appliquent comme d'habitude :
- `docs/conventions.md` avant d'écrire du code ; noms, identifiants et
  commentaires en français ; tests à côté du fichier ;
- `apps/front/AGENTS.md` : lire la doc de Next dans `node_modules/next/dist/docs/`
  avant tout code Next ;
- le crochet refuse les tirets longs et moyens, partout ;
- une fiche dans `docs/decisions/` pour chaque lot qui touche un principe
  (format habituel, index du README à jour) ;
- `/verifier` à la fin de chaque lot, commits en français préfixés, et
  « Je pousse ? » avant tout envoi.

Principe à tenir partout : aucune donnée personnelle d'élève ne va vers
Cursus, seuls des agrégats en reviennent. La seule donnée personnelle qui
entre dans Page vive est le prénom qui préremplit le pseudo d'une partie
(choix de Rohan), et elle ne doit être conservée nulle part.

## Ce qui change par rapport à la spec, après lecture du code

1. **P6 sans cookies tiers.** Dans la version web, Cursus (`app.cursus.school`)
   affiche Page vive dans une iframe : le contexte est tiers, les cookies
   `SameSite=Lax` n'y sont ni envoyés ni posés, et Safari refuse aussi les
   cookies `SameSite=None`. Plutôt que d'assouplir les cookies, le mode
   intégré porte le jeton d'accès à l'espace en en-tête, depuis le
   `sessionStorage` de la page intégrée. Cela marche partout, y compris sur
   iPhone, et ne change rien pour le site normal. Le joueur n'a pas de cookie
   (jeton en localStorage, `?jeton=` pour le flux) : `/jouer` n'a besoin que
   de P1 et P5.
2. **P7 est déjà fait.** Chapitres et exercices sont rendus côté serveur et
   `metaPage` (`apps/front/src/lib/seo.ts:131`) pose `og:title` et
   `og:description` par page. Il reste à le vérifier sur le HTML servi.
3. **P4 : un accès venu de Cursus compte pour l'XP** (décision de Rohan du
   04/12/2026). Cursus crée un laissez-passer à chaque ouverture : avec la
   règle actuelle (`HEURES_AVANT_DE_VERSER`, `apps/api/src/parc/seul.ts:27`),
   un élève passé par Cursus ne gagnerait jamais d'XP en solo. Cursus a
   vérifié qu'il est de la promo, ce qui vaut mieux qu'un mot de passe qui
   circule : les jetons issus d'un laissez-passer sont dispensés du délai de
   24 h. L'entrée par mot de passe garde la règle, et les autres garde-fous
   du solo restent.
4. **P5 : le prénom passe dans l'ancre** (`#pseudo=`), pas dans la requête :
   il n'atteint ni le serveur ni les journaux de nginx. Même chose pour le
   secret du laissez-passer (`#passe=`).
5. **L'espace n'est pas un modèle Prisma** (JSON dans le stockage objet,
   `apps/api/src/espaces/espaces.ts:87`). Le périmètre d'une clé se vérifie
   donc par `Promo.enseignantId` d'un côté et `espace.enseignantId` de
   l'autre.
6. **La recherche existe déjà.** Pour rattacher des chapitres aux devoirs
   (C7), Cursus appellera `GET /api/content/search?q=` tel quel. Rien à
   ajouter, sauf si la limite de 300 requêtes par minute et par IP gêne (tout
   Cursus sort d'une seule IP) : on ajoutera alors une recherche derrière la
   clé.

## Le contrat d'API

C'est la partie que Cursus code en face : toute modification se reporte ici
et dans le code Cursus.

**Base** : `https://pagevive.fr/api/cursus/v1` (Fastify voit `/cursus/v1`,
nginx retire `/api`). Appels de serveur à serveur : pas d'en-tête Origin,
donc rien à changer au CORS.

**Authentification** : `Authorization: Bearer pv_<clé>` (P2). Chaque réponse
ne couvre que les promos et espaces de l'enseignant de la clé.

**Réponses** : JSON, `Cache-Control: no-store` (ajouter `/cursus` à la liste
de `apps/api/src/server.ts:111`). Dates en ISO 8601 UTC. Erreurs sous la
forme `{ "erreur": "<code>" }` :
- 401 `cle-invalide` : clé absente, inconnue, révoquée, ou compte qui n'est
  plus enseignant ;
- 404 `introuvable` : promo ou espace inexistant **ou** d'un autre enseignant
  (pas de 403, pour ne rien laisser deviner) ;
- 429 `trop-de-requetes` : au delà de 120 requêtes par minute et par clé.

### GET /promos

Pour le réglage de la correspondance dans Cursus (C3).

```json
{
  "promos": [
    {
      "id": "clx0promo",
      "nom": "CPI A2 2026",
      "archivee": false,
      "espaces": [ { "nom": "cpi-a2", "titre": "CPI A2" } ]
    }
  ]
}
```

`espaces` : les espaces de l'enseignant dont `promoId` est cette promo.

### GET /promos/:id/seances?limite=20

Pour l'onglet Page vive du tableau de bord enseignant (C6). Lit le journal
(`historiquePrisma.journal`, `apps/api/src/live/historique.ts:167`), plus
récentes d'abord, `limite` entre 1 et 100 (20 par défaut).

```json
{
  "seances": [
    {
      "date": "2026-12-01T09:12:00.000Z",
      "titre": "Récursivité",
      "quizId": "recursivite-1",
      "participants": 18,
      "taux": 0.72,
      "xp": 340,
      "aRevoir": [
        { "enonce": "Que renvoie f(0) ?", "taux": 0.33, "fausseFrequente": "None" }
      ]
    }
  ]
}
```

- `taux` peut être `null` (colonne `Float?`).
- `aRevoir` : au plus 3 questions, taux croissant, sous le seuil du rappel du
  journal (0,8). Ce calcul n'existe aujourd'hui que côté front
  (`apps/front/src/lib/quiz-classe/journal.ts:118`) et, avec un autre seuil,
  à l'écran de fin (`Partie.aRevoir`, `partie.ts:767`) : une seule fonction,
  partagée, évite que Cursus et Page vive divergent.
- Jamais de pseudo, de résultat individuel ni de texte libre d'élève : si
  `avis` contient des mots d'élèves, il reste dans Page vive.

### GET /espaces/:nom/point

Le dernier point de la semaine rangé dans l'espace (`rangerLeResume`,
`espaces.ts:1068`), pour le même onglet.

```json
{
  "point": {
    "titre": "Point de la semaine 48",
    "closLe": "2026-11-28T16:40:00.000Z",
    "telephones": 17,
    "meteo": { "crans": ["Très bien", "Bien", "Bof", "Difficile"], "totaux": [5, 8, 3, 1] },
    "nuage": [ { "mot": "récursivité", "nombre": 6 } ],
    "duJour": [ { "question": "Qu'est-ce qui t'a le plus servi ?", "nuage": [ { "mot": "exemples", "nombre": 4 } ] } ]
  }
}
```

`{ "point": null }` s'il n'y en a pas. Les questions du jour sont rendues
sous leur forme résumée par `clore()` (totaux ou nuage), jamais sous forme de
réponses individuelles.

### GET /parties

Les parties en cours des promos de la clé, pour la bannière « Quiz en cours »
(C5). Cursus interroge toutes les 15 secondes, une requête par clé : la
réponse se lit en mémoire (`Parties`, `apps/api/src/live/parties.ts:57`).

```json
{ "parties": [ { "promoId": "clx0promo", "code": "482913", "titre": "Récursivité", "depuis": "2026-12-04T09:02:00.000Z" } ] }
```

Seulement les parties liées à une promo (`DefinitionPartie.promoId` non
nul) et ouvertes aux joueurs. Une partie hors promo n'apparaît pas : la
bannière ne s'affiche que pour une partie lancée pour la promo.

### POST /espaces/:nom/laissez-passer

Cursus l'appelle quand un membre de la promo ouvre l'entrée « Page vive »
(C4), après avoir vérifié lui-même son appartenance à la promo. Corps vide.

```json
{ "url": "https://pagevive.fr/espace/cpi-a2/entree?integre=1#passe=Qm9u...", "expireLe": "2026-12-04T09:04:00.000Z" }
```

- Le passe : 32 octets aléatoires, à usage unique, valable 2 minutes, gardé
  haché en mémoire (un redémarrage les perd, sans conséquence à 2 minutes).
- Rien dans la demande ni dans l'URL ne dit qui est l'élève.

### Côté navigateur (pas derrière la clé)

- `POST /api/espaces/:nom/passe`, corps `{ "passe": "..." }` : consomme le
  passe et rend `{ "jeton": "...", "expireLe": "..." }`. Erreur 410
  `passe-expire` si le passe est inconnu, déjà servi ou expiré.
- Adresses que Cursus ouvre dans son panneau :
  - `https://pagevive.fr/espace/<nom>/entree?integre=1#passe=<passe>` (rendue
    par le laissez-passer) ;
  - `https://pagevive.fr/jouer/<code>?integre=1#pseudo=<prénom>` (bannière ;
    prénom encodé, coupé à 20 caractères par Cursus).
- Le panneau est une `<iframe>` dans la version web et un `<webview>` dans
  l'application Electron (page de premier niveau : `frame-ancestors` ne s'y
  applique pas).

## Les lots, dans l'ordre

Chaque lot : tests à côté des fichiers, `/verifier`, un commit, et la fiche
de décision quand elle est indiquée.

### Lot 1 : clé de liaison (P2)

- Modèle Prisma `CleDeLiaison` : `id`, `enseignantId` (relation `User`),
  `nom`, `hachage` (SHA-256, unique), `debut` (premiers caractères, pour
  l'affichage), `creeeLe`, `utiliseeLe?`, `revoqueeLe?`. Migration.
- Format `pv_` suivi de 32 octets en base64url, montré une seule fois à la
  création. SHA-256 suffit (secret aléatoire long, recherche directe par
  hachage) ; pas de bcrypt.
- Réglages, onglet `enseignement` : panneau « Cursus » (créer avec un nom,
  liste avec nom, début, création, dernier usage, révoquer). Routes
  `GET` et `POST /compte/cles-de-liaison`, `DELETE /compte/cles-de-liaison/:id`,
  réservées à TEACHER et ADMIN.
- Garde `authentifierCle` pour `/cursus/v1` : en-tête Bearer, clé non
  révoquée, compte encore TEACHER ou ADMIN ; `utiliseeLe` mis à jour au plus
  une fois par heure (Cursus interroge toutes les 15 secondes). Limite de
  120 requêtes par minute et par clé.
- Fiche : « Cursus lit Page vive avec une clé par enseignant ».
- Fait quand : une clé créée ouvre `/cursus/v1/promos` et ne montre que les
  promos de son enseignant ; révoquée, elle reçoit 401 ; un jeton de session
  ou un cookie ne l'ouvrent pas.

### Lot 2 : API de lecture (P3)

- `GET /promos`, `GET /promos/:id/seances`, `GET /espaces/:nom/point`,
  `GET /parties`, aux formes du contrat.
- La fonction partagée des questions à revoir (voir plus haut).
- Fait quand : chaque route a ses tests (périmètre de l'enseignant, 404 pour
  la promo d'un autre, aucun pseudo ni texte libre dans les réponses).

### Lot 3 : mode intégré (P1, P6)

- En-têtes (`apps/front/next.config.ts`) : `/espace/:path*` et
  `/jouer/:path*` reçoivent `pageCsp` avec `frame-ancestors` égal aux
  origines Cursus, sans `X-Frame-Options`. **Les retirer aussi du motif
  général** (l.88, comme `integrer/`) : sinon les deux CSP s'appliquent et
  `frame-ancestors 'none'` l'emporte.
- Origines dans une variable d'environnement (par exemple `CURSUS_ORIGINES`) :
  `https://app.cursus.school` en production, `http://localhost:5174` en
  développement. À demander à Rohan : `https://cursus.devrohan.cloud` sert-il
  encore ?
- `ChromeGate` masque l'en-tête et le pied quand le mode intégré est actif.
  Le mode s'active par `?integre=1` et se garde dans le `sessionStorage` :
  les liens internes ne portent pas le paramètre.
- En mode intégré, les liens qui sortent de l'espace ou de la partie
  (chapitres, exercices, parcours) s'ouvrent dans un nouvel onglet : les
  cours se suivent sur pagevive.fr (décision de Rohan), et Cursus ouvre ces
  liens dans le navigateur.
- Jeton d'espace en en-tête : une fonction unique lit le cookie
  `espace_<nom>` **ou** un en-tête (par exemple `X-Jeton-Espace`) et remplace
  les lectures directes de `request.cookies[nomDuCookie(...)]`
  (`apps/api/src/espaces/routes.ts`, l.168, 637, 696, 760, 794, 818). Le
  front ajoute l'en-tête quand un jeton est dans le `sessionStorage`. Un flux
  `EventSource` éventuel ne porte pas d'en-tête : même parade que le joueur
  (`?jeton=`).
- Fiche : « Page vive s'affiche dans Cursus » (origines permises, jeton en
  en-tête plutôt que cookies tiers, liens de cours en nouvel onglet).
- Fait quand : une page de test servie depuis `http://localhost:5174` affiche
  `/espace/<nom>?integre=1` et `/jouer/<code>?integre=1` dans une iframe, sans
  en-tête ni pied, y compris après un clic interne ; toute autre origine est
  refusée ; le site normal ne change pas.

### Lot 4 : laissez-passer (P4)

- `POST /cursus/v1/espaces/:nom/laissez-passer` et
  `POST /api/espaces/:nom/passe`, aux formes du contrat.
- Le jeton rendu a le format de `jetonDAcces` (`espaces.ts:880`) avec une
  origine en plus (par exemple `o: "cursus"`) et une durée courte (une
  journée de cours, 12 h) ; il reste invalidé par un changement de mot de
  passe (`versionMotDePasse`).
- Page `/espace/<nom>/entree` : lit `#passe=`, efface l'ancre
  (`history.replaceState`), échange le passe, range le jeton dans le
  `sessionStorage`, active le mode intégré, puis va à `/espace/<nom>`.
  Passe refusé : un message « Rouvre Page vive depuis Cursus ».
- `decisionSeul` (`seul.ts:167`) ne répond pas `jeton-recent` pour un jeton
  d'origine Cursus.
- Fiche : « Cursus ouvre l'espace par laissez-passer » (aucune identité,
  passe unique de 2 minutes, dispense du délai de 24 h et sa raison).
- Fait quand : un passe ouvre l'espace une fois, pas deux ; expiré, il est
  refusé ; le jeton obtenu ne vaut que pour cet espace ; un quiz solo fait
  avec lui verse l'XP immédiatement, un accès par mot de passe attend
  toujours 24 h.

### Lot 5 : pseudo prérempli (P5)

- `JeuJoueur` (`apps/front/src/components/quiz-classe/JeuJoueur.tsx:60`) lit
  `#pseudo=` au montage, préremplit le champ (avant le profil du
  localStorage), efface l'ancre. Le champ reste modifiable et le serveur
  filtre comme aujourd'hui (`verifierPseudo`). Un prénom refusé (écriture non
  latine, mot interdit) se corrige à la main.
- Le prénom prérempli n'est pas écrit dans le profil du localStorage
  (`ets-quiz-profil`) : il ne sert que pendant la partie.
- Fiche : « Le prénom venu de Cursus ne fait que préremplir le pseudo »
  (donnée personnelle : ancre, pas de stockage).
- Fait quand : `/jouer/<code>#pseudo=Lina` affiche « Lina » modifiable,
  l'ancre disparaît de la barre d'adresse, et le profil local reste inchangé
  si l'élève ne touche à rien.

### Lot 6 : aperçus de liens (P7)

- Vérifier sur le HTML servi d'un chapitre et d'un exercice que
  `og:title` et `og:description` sont présents et justes. Normalement rien à
  changer.

## Ce que Cursus fera en face

Pour situer les appels, pas à faire dans cette session :
- C3 : l'enseignant colle sa clé dans Cursus (stockée chiffrée) et choisit,
  pour chaque promo Cursus, sa promo et son espace Page vive (`GET /promos`).
- C4 : entrée « Page vive » du menu ; le serveur Cursus vérifie la promo,
  demande le laissez-passer et ouvre l'URL dans le panneau. Bouton
  « Parcours sur pagevive.fr ».
- C5 : interrogation de `GET /parties`, bannière « Quiz en cours » dans la
  promo, partie jouée dans le panneau avec le prénom prérempli.
- C6 : onglet Page vive du tableau de bord enseignant (`seances`, `point`),
  dessiné par Cursus.
- C7, C8 : liens de chapitres dans les devoirs (recherche publique), aperçus
  dans les messages.

## Recette commune, quand C3 à C5 existeront

1. Créer une clé dans Page vive, la coller dans Cursus, relier une promo.
2. Un élève de la promo ouvre « Page vive » dans Cursus (web et Electron) :
   l'espace s'affiche sans en-tête ; un élève d'une autre promo n'a pas
   d'entrée.
3. L'enseignant lance un quiz pour la promo : la bannière apparaît dans
   Cursus en moins de 20 secondes, l'élève joue avec son prénom prérempli.
4. Après la partie, la séance apparaît dans l'onglet Page vive de
   l'enseignant, sans aucun pseudo.
5. Révoquer la clé : Cursus affiche que la liaison est coupée.
