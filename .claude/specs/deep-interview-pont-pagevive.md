---
subject: Pont Cursus <-> Page vive (Cursus visualise, Page vive porte le contenu)
type: brownfield
rounds: 5
created: 2026-12-04
---

# Specification : pont Cursus <-> Page vive

## Objectif

Tout le contenu pedagogique (cours, exercices, quiz, examens, supports PDF)
vit **uniquement dans Page vive** (pagevive.fr, depot `rohanfosse/pagevive`).
Cursus n'heberge plus aucun contenu : il **visualise** Page vive en lecture
seule et **fait des liens** vers lui. Cursus garde ce que Page vive n'a pas :
comptes, promos, messagerie, devoirs, rendus, notes, agenda, rendez-vous.

Consequence : Lumen, Live et les cahiers collaboratifs sont retires de Cursus
(les cahiers le sont deja, v2.342.0).

## Decisions de Rohan (entretien du 04/12/2026)

| Sujet | Decision |
|---|---|
| Ce que Cursus affiche de Page vive | L'espace de la promo, le suivi de la promo, les quiz en direct. **Pas** les chapitres ni les exercices |
| Cours et exercices | Liens vers pagevive.fr, ou tout se fait (lecture, execution, correction) |
| Public | Etudiants et enseignants |
| Forme | Integre a Cursus (la vraie page Page vive dans un panneau), application **et** version web |
| Acces a l'espace | Automatique, par laissez-passer : aucune identite d'eleve transmise |
| Suivi enseignant | Tableaux **dessines par Cursus** a partir des donnees agregees : seances et reussite, point de la semaine |
| Ou est le suivi | Onglet "Page vive" du tableau de bord enseignant (a la place de l'onglet Live) |
| Quiz en direct | Banniere "Quiz en cours" dans Cursus, la partie se joue dans Cursus (`/jouer/<code>` integre) |
| Pseudo du quiz | Prerempli avec le prenom (modifiable) |
| Correspondance | 1 promo Cursus = 1 promo Page vive + 1 espace |
| Liaison | Cle de liaison **par enseignant**, creee dans Page vive, collee dans Cursus |
| Menu Cursus | Une entree "Page vive" qui remplace "Cours" et "Live" : l'espace integre, avec un bouton "Parcours sur pagevive.fr" |
| Liens vers les cours | Dans les devoirs, apercus riches dans les messages, et le bouton du menu |
| PDF de cours | Vont dans l'espace Page vive ; les Documents de Cursus gardent l'administratif (grilles, fiches, liens) |

## Ce que Page vive doit ajouter (a faire dans une session ouverte dans pagevive)

Ces changements touchent les principes de Page vive : chacun merite sa fiche
dans `docs/decisions/`, et le travail se fait dans une session pagevive (ses
conventions, son crochet, `/verifier`).

**Precise par `brief-pagevive-p1-p7.md`** (04/12/2026, apres lecture du code
de Page vive) : contrat d'API, lots, criteres d'acceptation. En cas d'ecart,
le brief fait foi. Changements principaux : P6 sans cookies tiers (jeton
d'espace en en-tete), P7 deja en place, prenom et passe dans l'ancre de
l'URL, acces Cursus dispense du delai de 24 h.

- **P1. Mode integre.** `/espace/**` et `/jouer/**` acceptent d'etre affiches
  par Cursus : `frame-ancestors` ouvert a `https://app.cursus.school` (et a
  l'origine de dev), plus de `X-Frame-Options: DENY` sur ces chemins ;
  `?integre=1` masque l'en-tete et le pied du site.
- **P2. Cle de liaison par enseignant.** Creee et revoquee dans `/settings`
  (modele type `CleDeLiaison` : hachage, enseignant, nom, dates), envoyee par
  Cursus en `Authorization: Bearer`. Elle ne donne acces qu'aux promos et
  espaces de son enseignant.
- **P3. API de lecture pour Cursus** (authentifiee par la cle) :
  - les promos et espaces de l'enseignant (pour le reglage de la correspondance) ;
  - les seances d'une promo, agregees comme le journal (date, quiz,
    participants, taux, XP, questions les plus ratees) ;
  - le dernier point de la semaine d'un espace (meteo, mots du nuage,
    question du jour) ;
  - la partie en cours d'une promo (code), pour la banniere.
- **P4. Laissez-passer d'espace.** Cursus (serveur, avec la cle) demande un
  passage a usage unique et de courte duree (2 min) pour un espace ; Page vive
  rend une URL qui pose le meme acces que le mot de passe (`jetonDAcces`) puis
  redirige vers l'espace. Rien ne dit qui est l'eleve. La regle "jeton de
  moins de 24 h, pas d'XP" ne s'applique pas aux acces par laissez-passer
  (decision de Rohan du 04/12/2026 : Cursus a verifie l'appartenance a la
  promo ; sinon un eleve passe par Cursus ne gagnerait jamais d'XP en solo).
  L'entree par mot de passe la garde.
- **P5. Pseudo prerempli.** `/jouer/<code>?pseudo=<prenom>` remplit le champ,
  modifiable, filtre comme aujourd'hui. Le prenom ne transite que pendant la
  partie : a ecrire dans la fiche, car c'est une donnee personnelle.
- **P6. Cookies en mode integre** (remplace par le brief : jeton d'espace
  en en-tete, pas de cookies tiers ; le joueur n'a pas de cookie). Dans un cadre, les cookies `SameSite=Lax`
  ne partent pas : passer les cookies d'espace et de joueur en
  `SameSite=None; Secure` sur ces chemins. **Risque** : Safari (iPhone) bloque
  les cookies tiers ; prevoir un jeton porte en en-tete pour le mode integre
  si la version web mobile doit marcher sur iOS.
- **P7. Apercus de liens** (deja en place, `metaPage` : a verifier seulement). Verifier que chapitres et exercices sortent des
  balises `og:title` / `og:description` dans le HTML serveur ; sinon les
  ajouter (aujourd'hui `openGraph` n'est declare que dans `layout.tsx`).

## Ce que Cursus doit faire

Ordre propose : C1-C2 sont independants de Page vive et peuvent avancer en
parallele de P1-P7 ; C3 et suivants attendent l'API de Page vive.

- **C1. Retirer Lumen** : vue, composants (sauf le lecteur PDF, deplace dans
  `components/ui/` pour l'apercu des Documents), store, composables, widgets,
  routes et services serveur, tables `lumen_*` (migration), colonne
  `promotions.github_org`, panneau GitHub des reglages, mode demo, seed.
- **C2. Retirer Live** (v1 et v2) : vues, composants, store, routes, socket,
  widgets et onglets de tableau de bord, tables `live_*` et `rex_*` (mortes),
  module `live`, export RGPD (partie v1), mode demo. Corrige au passage la
  faille 8 de l'audit (reponses envoyees aux eleves), les points v2 casses
  (cle etrangere vers v1) et le QR `cursus://` jamais enregistre.
- **C3. Liaison** : l'enseignant colle sa cle (stockee chiffree, comme les
  anciens jetons GitHub) ; la promo Cursus choisit sa promo et son espace
  Page vive dans la liste rendue par P3. Fait en v2.347.0 : tables
  `pagevive_cles` et `pagevive_liaisons` plutot que des colonnes sur
  `promotions`, pour qu'une liaison disparaisse avec la cle qui l'a faite.
- **C4. Entree "Page vive"** : route `/pagevive` ; le serveur verifie que
  l'utilisateur est de la promo, demande un laissez-passer (P4) et rend l'URL ;
  le panneau l'affiche (`<webview>` dans Electron, ou l'origine `file://` ne se
  declare pas dans `frame-ancestors` ; `<iframe>` dans la version web).
  Bouton "Parcours sur pagevive.fr" (navigateur externe). Fait en v2.348.0,
  contre le contrat du brief (route `POST /api/pagevive/laissez-passer`).
  Vue prof (v2.364.0, choix de Rohan du 10/12/2026) : dans l'application,
  l'equipe ouvre l'espace lui-meme (`GET /api/pagevive/espace`) et se
  connecte a Page vive dans le panneau ; la session reste dans la partition
  du `<webview>` et s'efface a la deconnexion de Cursus. La cle de liaison
  ne gagne aucun pouvoir. Sur le web (iframe, cookies SameSite=Lax), la
  version prof s'ouvre dans un nouvel onglet.
- **C5. Quiz en direct** : le serveur Cursus interroge P3 pour les promos
  reliees et pousse `pagevive:partie` dans la salle socket de la promo ; la
  banniere ouvre `/jouer/<code>?pseudo=<prenom>&integre=1` dans le panneau.
  Note : la partie doit avoir ete lancee pour la promo (pas "hors promo").
  Fait en v2.349.0, contre le contrat du brief : le prenom passe dans l'ancre
  (`#pseudo=`), la banniere est reservee aux etudiants.
- **C6. Onglet "Page vive" du tableau de bord enseignant** : seances et
  courbe de reussite, dernier point de la semaine (donnees de P3, dessinees
  par Cursus).
  Fait en v2.350.0, contre le contrat du brief : route
  `GET /api/pagevive/suivi/:promoId` pour l'equipe de la promo.
- **C7. Devoirs** : l'enseignant rattache des chapitres ou exercices (recherche
  publique de Page vive, appelee par le serveur Cursus) ; la carte de devoir de
  l'etudiant les affiche en liens. Rendre aussi cliquables les URL de la
  description.
  Fait en v2.351.0 : `GET /api/pagevive/recherche` (enseignants) relaie
  `GET /api/content/search` sans cle ; les liens sont des ressources de
  categorie `pagevive` (lien vers Page vive seulement, sans doublon par
  devoir), rendus dans `pagevive_liens` des devoirs de l'etudiant.
- **C8. Messages** : apercus riches des liens pagevive.fr (le depliage existe
  deja ; depend de P7).
  Fait en v2.352.0 : P7 verifie sur pagevive.fr (og:title, og:description,
  og:image, og:site_name) ; carte marquee Page vive, image dans ses
  proportions ; le proxy d'images accepte le jeton de fichier (?ft=).
- **C9. Nettoyage** : dependances devenues inutiles, CSP (Pyodide, jsdelivr ;
  ajout de `pagevive.fr` en `frame-src`), docs, landing.
  Fait en v2.363.2 et v2.363.3 : aucune dependance a retirer (CodeMirror sert
  au mode examen) ; script-src revient a 'self' ; restes de Live dans les
  notifications et les reglages ; README, permissions, charte et codemaps
  decrivent Page vive ; la landing presente les quiz et l'espace Page vive.

## Prerequis

- Les fuites "elevees" de l'audit securite du 04/12/2026 (DM, notes, messages
  entre promos) doivent etre corrigees avant C4 : le laissez-passer fait de
  Cursus une cle des espaces, et un etudiant capable de se faire passer pour
  un membre d'une autre promo ouvrirait son espace.

## Hors perimetre

- Lire les chapitres et exercices dans Cursus (liens seulement).
- Toute progression individuelle d'eleve remontee de Page vive vers Cursus :
  Page vive ne garde rien de personnel, seuls des agregats reviennent.
