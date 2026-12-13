# LEVEL 31

Mini-site et mini-jeu rétro pour fêter mes 31 ans, mardi 15 décembre 2026, dans un bar à Paris.
Les invités ouvrent un lien sur mobile, voient le lieu et l'heure, jouent à un runner qui traverse ma vie en 6 niveaux, répondent à des questions bonus, puis entrent leur prénom dans un classement. Le meilleur score gagne un petit cadeau.

Ce fichier est la source de vérité du projet. Il décrit quoi construire, dans quel ordre, avec quelles règles et comment mettre en ligne.

---

## 1. Décisions déjà prises

| Sujet | Décision |
|---|---|
| Type de jeu | Hybride : runner en fausse 3D sur 3 voies (on court vers le fond de l'écran) + question bonus à la fin de chaque niveau |
| Niveaux | 6 |
| Plateforme | Mobile d'abord (portrait), fonctionne aussi sur ordinateur |
| Hébergement | Vercel (site + fonctions serveur) |
| Base de données | Supabase (table des scores) |
| Saisie | Prénom uniquement |
| Lot | Un petit cadeau pour le gagnant |
| Clôture | Mardi 15 décembre 2026 à 18h00 (heure de Paris) |
| Pages | Accueil sans scroll avec 2 boutons (Infos de la soirée, Mini game), une page Infos, une page Jeu |
| Direction artistique | Arcade rétro avec une touche de 3D (soleil rétro, sol quadrillé en perspective, logo en relief, boutons qui s'enfoncent) : fond `#0B0B2B`, rose `#FF2E88`, cyan `#2EF2FF`, jaune `#FFE600`, texte `#F4F4FF`, polices Press Start 2P et VT323 |

## 2. Informations de la soirée (à remplir)

Ces valeurs sont centralisées dans un seul fichier `config.js` pour ne rien chercher ailleurs.

```
DATE_TEXTE  = "Mardi 15 décembre 2026"
HEURE       = "[HEURE]"
BAR_NOM     = "[NOM DU BAR]"
BAR_ADRESSE = "[ADRESSE], Paris"
BAR_MAPS_URL= "[LIEN GOOGLE MAPS]"
WHATSAPP_URL= "[LIEN WHATSAPP]"
CLOTURE_ISO = "2026-12-15T18:00:00+01:00"
```

## 3. Structure du site

Trois pages, sans framework.

1. **Accueil** (`index.html`) : un seul écran, sans scroll. "LEVEL 31", date, décor rétro en perspective, et 2 gros boutons :
   - **Infos de la soirée** : ouvre la page Infos ;
   - **Mini game** : ouvre la page Jeu.
2. **Infos** (`infos.html`) : date, heure, lieu, bouton "Itinéraire", bouton "Ajouter au calendrier" (fichier `.ics` généré côté navigateur), réponse à l'invitation (prénom + "Je viens" / "Je ne viens pas", enregistrée en base, modifiable), liste des prénoms de ceux qui viennent et nombre de ceux qui ne viennent pas, lien vers le jeu. Lien WhatsApp facultatif, caché tant qu'il n'est pas renseigné dans `config.js`.
3. **Jeu** (`jeu.html`) : règles en 3 lignes et bouton `PRESS START`, le jeu en plein écran, une pop-up à chaque fin de partie (score détaillé, prénom prérempli avec le dernier utilisé, boutons "Enregistrer mon score", "Rejouer", puis "Voir le classement"), puis le classement (top 10, temps restant avant la clôture, description du lot).

Règle absolue : les infos pratiques ne sont jamais cachées derrière le jeu (elles sont à un tap depuis l'accueil).

## 4. Le jeu

### 4.1 Mécanique de base

- Runner en fausse 3D, vu de derrière : le personnage court seul vers le fond de l'écran, sur une route à 3 voies (gauche, milieu, droite).
- Commandes : glisser à gauche ou à droite pour changer de voie, toucher (ou glisser vers le haut) pour sauter. Au clavier : flèches gauche et droite (ou A et D), espace ou flèche haut pour sauter.
- Chaque obstacle s'évite en changeant de voie ou en sautant par-dessus. Les objets sont au sol (on les ramasse en passant dans leur voie) ou en l'air (il faut sauter dans leur voie).
- Rendu en `<canvas>` 2D avec une projection en perspective (pas de librairie 3D) : horizon, route à bandes, ombres au sol, objets qui grossissent en approchant, apparition en fondu au loin.
- Zone de jeu logique de 360 par 640 pixels, mise à l'échelle pour remplir l'écran en gardant les proportions.
- Vitesse de défilement constante par niveau, légèrement croissante d'un niveau à l'autre.
- Chaque niveau dure environ 25 secondes de jeu, calculées par la distance à parcourir (pas par un chrono qui continue pendant la question).
- 3 vies pour toute la partie. Toucher un obstacle retire une vie : le personnage est repoussé un peu en arrière (environ 0,35 s, commandes inactives, petit sursaut et légère secousse), l'obstacle s'efface, puis la course reprend avec 1,5 seconde d'invincibilité (personnage semi-transparent). À 0 vie, la partie s'arrête, le score est conservé.
- Les objets à ramasser donnent 10 points chacun.
- Les obstacles et les objets sont placés par des **motifs fixes** définis dans les données du niveau (pas d'aléatoire). Cela rend le score maximum calculable, utile pour la validation côté serveur.

### 4.2 Question bonus (fin des niveaux 1 à 5)

Le but est que le quiz ne coupe pas le rythme.

- À la fin du niveau, le personnage continue de courir lentement sur un décor calme, une question apparaît en bas de l'écran avec 3 réponses larges et faciles à toucher.
- Chrono de 10 secondes, affiché par une barre qui se vide. Pas de réponse = 0 point.
- Bonne réponse : +100 points, animation courte. Mauvaise réponse : 0 point (pas de pénalité), la bonne réponse s'affiche 1 seconde.
- Les niveaux 1 à 5 possèdent chacun un pool de 3 questions, dont 2 sont tirées au hasard au début de la partie. Le niveau 6 (plage) n'a pas de question : c'est un niveau bonus de détente. Les invités ne verront donc pas toujours les mêmes et ne pourront pas tout se souffler.
- Le quiz dure au maximum 25 secondes par niveau, puis on enchaîne avec une carte souvenir de 3 secondes. Il y a donc 10 questions par partie au maximum (5 niveaux, 2 questions).

### 4.3 Score

| Événement | Points |
|---|---|
| Objet ramassé | +10 |
| Niveau terminé | +100 |
| Bonne réponse au quiz | +100 |
| Bonus sans faute du niveau | +20, moins 5 par obstacle percuté dans le niveau |
| Vie restante à la fin de la partie | +200 par vie |
| Bague ramassée (niveau 5, bonus mariage) | +200 |
| Confettis ramassés dans le mini-niveau mariage | +10 chacun (10 au maximum) |

Le score maximum théorique est calculé dans `scoring.js` à partir des données des niveaux (nombre d'objets, 6 niveaux, 10 questions, bague et confettis du bonus mariage, bonus vitesse plafonné, 3 vies). Il est utilisé comme plafond de validation.

### 4.4 Fin de partie

- Victoire (6 niveaux terminés) : écran "LEVEL 31 COMPLETE" avec feux d'artifice en pixels, détail du score.
- Défaite (0 vie) : écran "GAME OVER", score partiel, possibilité d'enregistrer ou de rejouer.
- Dans les deux cas : saisie du prénom (12 caractères max, lettres, chiffres, espaces, tirets et accents autorisés), bouton enregistrer, bouton rejouer.
- Le nombre de parties n'est pas limité. Chaque partie enregistrée est une ligne du classement (un même prénom peut donc apparaître plusieurs fois dans le top 10). La pop-up indique le rang de la partie et si c'est un nouveau record pour ce prénom sur ce téléphone.

## 5. Les 6 niveaux

Les contenus viennent de ce que tu as raconté et de tes photos. Légende :
- `✓` = bonne réponse
- `[À CONFIRMER]` = je ne suis pas certain, ou tu ne m'as pas donné l'info
- `[PROPOSITION]` = idée de ma part, à valider ou remplacer

Aucun fait sur ta vie n'est inventé : tout ce qui n'est pas confirmé est marqué.

### 5.0 Chronologie et personnage

Un seul personnage en pixels, mais son look change à chaque niveau. Il porte des lunettes à partir du collège (visibles de face, et de dos par les branches). Le look est une **hypothèse** construite à partir de tes photos (à valider : voir section 11).

| Niveau | Période | Look du personnage (sprite) |
|---|---|---|
| 1 | 0 à 5 ans | Petit garçon, casquette noire, t-shirt vert fluo, pose biceps au saut |
| 2 | Collège | Ado, lunettes fines, cheveux bruns, t-shirt jaune et bleu marine |
| 3 | Classe prépa | Lunettes fines métalliques, cheveux en bataille, veste sombre |
| 4 | Centrale Lyon | Lunettes, teddy bleu marine à manches grises, t-shirt orange, cheveux en pointes |
| 5 | Aujourd'hui | Lunettes en écaille, barbe taillée, blazer gris, chemise blanche, micro-casque |
| 6 | Level 31 | Lunettes de soleil, chemise à motifs colorés, bouc |
| Bonus mariage | Niveau 5 | La mariée (blonde, robe blanche), puis le marié en costard vert devant la mairie |

Option très drôle : afficher une de tes vraies photos de la période sur la carte souvenir (en basse définition, effet pixel). Attention : le site est public pour quiconque a le lien, donc ne mets que des photos que tu es à l'aise de partager et compresse-les (moins de 100 Ko chacune). Décision à prendre en section 11.

### Niveau 1 : 0 à 5 ans, Val d'Oise
- **Décor** : chambre d'enfant et jardin de pavillon, tons chauds.
- **À ramasser** : bonbons (bonbons emballés, sucette).
- **Obstacles** : briques de construction au sol, ballon qui roule (on les saute ou on les esquive).
- **Bas-côtés** : arbres et tricycles.
- **Carte souvenir** : "Niveau 1 terminé : doudou récupéré, bonbons engloutis. Les dents s'en souviennent encore."
- **Questions (pool de 3)** :
  1. Comment s'écrit le nom de la ville où il a grandi ? (confirmé : Montsoult, avec un L et un T)
     - ✓ MONTSOULT / MONTSOU / MONSOULT
  2. Quel était son doudou ?
     - ✓ Un morceau de pyjama / Un torchon / Une écharpe
  3. Qu'est-ce qu'il mangeait en quantité industrielle ?
     - ✓ Des bonbons / Des brocolis / Des endives

### Niveau 2 : Collège (Marcel Pagnol), le gamer
- **Décor** : chambre sombre éclairée par un écran, posters pixelisés, console portable générique et manette générique (pas de logo officiel).
- **À ramasser** : pièces, manettes.
- **Obstacles** : parent qui crie d'éteindre la console (à esquiver), coupure de connexion (panneau, à sauter), sac de cours d'où dépassent les devoirs (à sauter).
- **Carte souvenir** : "Niveau 2 terminé : Game Boy dans le sac, Call of Duty dans la tête. Les devoirs attendront."
- **Questions (pool de 3)** :
  1. À quel jeu jouait-il le plus au collège ?
     - ✓ Call of Duty / FIFA / Animal Crossing
  2. Comment s'appelait son collège ?
     - ✓ Marcel Pagnol / Jean Moulin / Victor Hugo
  3. Quelle console portable a le plus voyagé dans son sac ?
     - ✓ Game Boy / PSP / Calculatrice graphique

### Niveau 3 : Classe prépa
- **Décor** : salle de classe, tableau noir, rangées de tables, piles de copies. Une petite scène de gare en transition.
- **À ramasser** : bonnes notes (20/20), lunettes.
- **Obstacles** : les profs (qui interrogent à l'oral, "colle", à esquiver), piles de polycopiés et réveils (à sauter).
- **Décor** : un train de banlieue (inspiré des rames de la ligne H, sans le nommer) passe derrière les fenêtres de la classe.
- **Carte souvenir** : "Niveau 3 terminé : logarithme et exponentielle, la liberté au bout du couloir."
- **Questions (pool de 3)** :
  1. Quelle est sa pire note à un DM de maths ?
     - ✓ 2 sur 20 / 1 sur 20 / 3 sur 20
  2. Quel a été son parcours en prépa ? (sans étoile dans les réponses)
     - ✓ MPSI puis PSI / MPSI puis MP / PCSI puis PSI
  3. Quelle ligne de train prenait-il pour rentrer de l'école ? (confirmé : la ligne H)
     - ✓ La ligne H / La ligne N / La ligne L

### Niveau 4 : Centrale Lyon
- **Décor** : campus et soirées étudiantes à Lyon, un lion en pixels (emblème de l'école, dessin original, pas de logo officiel).
- **À ramasser** : bouteilles de Kronenbourg génériques (sans logo ni nom de marque).
- **À ramasser aussi** : gobelets réutilisables génériques.
- **Obstacles** : flaques de vomi et cônes de chantier (à sauter), fêtards (à esquiver).
- **Décor** : scène de soirée (DJ, enceintes, faisceaux de lumière, public), lion doré sur un socle.
- **Personnage** : en teddy bleu marine à manches grises.
- **Carte souvenir** : "Niveau 4 terminé : un teddy, une Kronenbourg et les copains !"
- **Questions (pool de 3)** :
  1. Quel était son surnom à Centrale Lyon ?
     - ✓ NAYTO / NAITO / NETTO
  2. Quelle bière revient le plus dans ses souvenirs ?
     - ✓ Une Kronenbourg / Une tisane / Un jus d'orange tiède
  3. Comment s'appelait sa première coloc ?
     - ✓ La Taverne / L'Auberge / Le Donjon `[PROPOSITION pour la 3e réponse]`
- **À enrichir** : d'autres anecdotes de Centrale Lyon pour agrandir le pool (voir section 11).

### Niveau 5 : Aujourd'hui, facilitateur
- **Décor** : salle d'atelier avec grand mur, post-its de toutes les couleurs.
- **À ramasser** : post-its et feutres.
- **Obstacles** : participants qui bloquent, bras croisés (à esquiver), micro coupé (à sauter).
- **Carte de début** : affiche "BONUS : BAGUE".
- **Carte souvenir** : "Niveau 5 terminé : tous les blocages ont fini en post-it."
- **Questions (pool de 3)** :
  1. Quel est l'objet le plus précieux d'un facilitateur ?
     - ✓ Le post-it / Le fax / Le diapason
  2. Quel est le nom de la colle derrière le post-it ?
     - ✓ Super sticky / Méga sticky / Juste sticky
  3. `[À TROUVER]` Un autre fait vrai sur le métier (voir section 11).

#### Bonus du niveau 5 : la bague (mini-niveau mariage)
- **Déclencheur** : une bague est posée sur le sol du niveau 5, dans la voie du milieu, sans obstacle juste avant ni juste après dans sa voie, avec un halo doré qui la rend visible de loin. Si le joueur la ramasse, un portail (tuyau ou porte, façon Mario) s'ouvre. Il n'y a pas de question dans ce bonus.
- **Transformation** : en touchant la bague, le personnage se transforme en **la mariée** : une femme blonde en robe blanche (sprite à part). Elle remplace le personnage pour toute la durée du bonus.
- **Mini-niveau** : environ 8 secondes de course en Provence, fin de journée aux tons orangés. Décor : collines du Luberon, village ocre aux volets bleus, mairie provençale avec campanile, rangs de lavande, cyprès et oliviers. À ramasser : confettis et bouteilles de champagne (10 objets). Aucun obstacle, aucune vie perdue. Pétales de lavande qui tombent, cigales sur les oliviers ; à l'arrivée, le marié attend devant la mairie et la mariée lance le bouquet.
- **Arrivée** : la mariée arrive devant une mairie où attend un personnage en **costard vert** (le marié). Petite animation de 2 secondes (cœurs, confettis).
- **Retour** : la mariée disparaît, le personnage de [PRÉNOM] réapparaît, et le niveau 5 reprend à l'endroit exact où le joueur l'avait quitté.
- **Points** : +200 pour la bague, +10 par confetti (10 au maximum).
- **Mini-carte** : "Bonus débloqué : la bague. Mariage en Provence, costard vert, grand soleil."
- **Pour l'implémentation** : le mini-niveau est un niveau de plus dans `levels.js`, marqué `bonus: true`, avec un point d'entrée dans le niveau 5. Il utilise le sprite `mariee`, et la scène finale utilise les sprites `mairie` et `marie` (costard vert). Le moteur doit sauvegarder la position du niveau 5 à l'entrée du bonus et la restaurer à la sortie.
- **Limite connue** : la mariée est dessinée à partir de ta description (blonde, robe blanche). Aucune photo n'est utilisée.

### Niveau 6 : LEVEL 31, la plage (niveau bonus, sans question)
- **Décor** : plage, cocotiers, coucher de soleil, mer en pixels. Trois sections de décor, une par destination, avec une palette légèrement différente : Philippines, Guadeloupe, La Réunion.
- **À ramasser** : noix de coco, cocktails, ti-punch (section Guadeloupe).
- **Obstacles** : crabes et vagues (à sauter), parasols (à esquiver).
- **Décor par destination** : jeepney qui longe la plage (Philippines), voiliers (Guadeloupe), Piton de la Fournaise qui fume (La Réunion). Un bandeau annonce chaque changement de destination.
- **Personnage** : lunettes de soleil, chemise à motifs colorés.
- **Questions** : aucune.
- **Carte souvenir** : "Niveau 31 : maintenant, le vrai trophée, c'est le bar."
- **Fin** : panneau "LEVEL 31 COMPLETE", feux d'artifice.

### Niveau Godzilla (mode infini)
- **Accès** : un bouton à part, "Lancer Godzilla", sur la page du jeu, sous `PRESS START`. Ouvert à tous.
- **Principe** : course sans fin dans une ville attaquée. En fond, un grand kaïju debout (dessin original en pixel art, pas celui des films : sprites `kaiju_*` dans `sprites.js`) crache un laser par cycles de 6 secondes : ses pics s'allument, il tire en balayant les immeubles, explosion à l'impact, puis repos.
- **Piste** : construite au fur et à mesure en enchaînant des tronçons tirés au hasard (mêmes figures que les niveaux, voir `GODZILLA` dans `levels.js`). La vitesse part de 250 et monte en continu (+10 tous les 250 m), jusqu'à 350 (atteint à 2 500 m). Ensuite, sur les 3 000 m suivants, les obstacles et les attaques se resserrent progressivement. Les obstacles sont espacés de façon irrégulière, jamais en dessous de la distance qui permet d'atterrir et de ressauter.
- **Points** : +10 par objet, +100 tous les 200 m. 3 vies, même recul après un choc. Pas de quiz.
- **À ramasser** : sushis, canettes, médailles. **À sauter** : barrières de police, gravats, traces de laser, voitures de police.
- **Personnage** : le look "Level 31" (chemise à fleurs, lunettes de soleil).
- **Score** : classement Godzilla en ligne, séparé du concours (table `godzilla`, API `/api/godzilla`), top 10 affiché dans la carte Godzilla. Chaque partie est une ligne. Pas de plafond fixe : le score doit rester plausible pour la distance parcourue. Le record du téléphone est aussi affiché.

### Carte de début de niveau

Au début de chaque niveau, une carte s'affiche par-dessus le jeu jusqu'au premier toucher (8 secondes au maximum) : numéro et titre du niveau, portrait du personnage de face, ce qu'il faut ramasser, ce qu'il faut éviter (avec "SAUTE" ou "ESQUIVE" sous chaque obstacle). Les personnes et le parasol sont des obstacles "bloquants" : on ne peut pas les sauter, il faut changer de voie.

### Storyboard

`storyboard.html` dessine chaque niveau avec le vrai moteur : une scène en jeu, la carte de début et la planche des sprites. Les images exportées sont dans `docs/storyboard/`. L'habillage de chaque niveau (personnage, couleurs, décor, objets, obstacles) est dans `src/themes.js`.

### Format des données de niveau (`levels.js`)

```js
export const LEVELS = [
  {
    id: 1,
    nom: "0 à 5 ans",
    sousTitre: "Val d'Oise",
    personnage: "enfant",         // look du sprite : enfant, college, prepa, teddy, facilitateur, plage
    palette: { ciel: "#...", sol: "#...", accent: "#..." },
    vitesse: 150,                 // pixels par seconde
    longueur: 3750,               // pixels à parcourir
    tempsCible: 25,               // secondes, pour le bonus vitesse
    objet: { nom: "doudou", sprite: "doudou" },
    obstacle: { nom: "lego", sprite: "lego" },
    decorLateral: { sprite: "arbre", periode: 90, echelle: 3.2 }, // décor sur les bas-côtés
    motifs: [                     // positions fixes sur la piste, triées par x
      { x: 400,  type: "objet",    voie: 0,  y: 0 },   // voie : -1, 0, 1 ; y : 0 au sol, 1 en l'air
      { x: 650,  type: "obstacle", voie: -1 },
      { x: 900,  type: "objet",    voie: 1,  y: 1 }
    ],
    bonus: null,                  // niveau 5 : { declencheur: { x: 1800 }, niveauId: "mariage", points: 200 }
    carteSouvenir: "[à rédiger]",
    questions: [                  // pool de 3
      { q: "...", reponses: ["A", "B", "C"], bonne: 0 }
    ]
  }
];
```

Pour ajouter ou modifier du contenu, on touche uniquement `levels.js`. Le moteur de jeu ne change pas.

## 6. Architecture technique

### 6.1 Choix et raisons

- **Front** : HTML, CSS et JavaScript natif avec `<canvas>`. Pas de framework, pas d'étape de build. Plus simple à déboguer et à déployer sur Vercel.
- **API** : fonctions serverless Vercel (dossier `api/`, Node.js). Le navigateur n'écrit jamais directement dans Supabase.
- **Base** : Supabase (Postgres). Accès uniquement via l'API, avec la clé `service_role` stockée dans les variables d'environnement Vercel.
- **Pourquoi passer par une API** : une clé publique dans le navigateur permettrait à n'importe qui d'envoyer n'importe quel score. L'API peut vérifier la clôture, le format du prénom et un plafond de score. Cela réduit la triche sans l'empêcher totalement (voir section 9).
- **Pas de dépendance npm** : l'API appelle directement l'interface REST de Supabase avec `fetch`.

### 6.2 Arborescence

```
level31/
  README.md
  package.json
  vercel.json
  .env.example
  .gitignore
  config.js
  index.html           // accueil
  infos.html
  jeu.html
  style.css
  src/
    page-accueil.js    // accueil
    page-infos.js      // page Infos (itinéraire, calendrier, WhatsApp)
    page-jeu.js        // page Jeu : partie, fin, classement
    commun.js          // utilitaires partagés par les pages
    scene.js           // décor de fond (soleil, sol en perspective)
    engine.js          // boucle de jeu, projection 3D, physique, collisions
    levels.js          // données des 6 niveaux
    quiz.js            // affichage et logique des questions
    scoring.js         // calcul du score et du maximum théorique
    sprites.js         // sprites pixel dessinés en code
    audio.js           // bruitages optionnels (WebAudio, aucun fichier)
    leaderboard.js     // appels à l'API
    ics.js             // génération du fichier calendrier
  api/
    _commun.js         // outils partagés (Supabase, prénoms) ; "_" = pas une route
    scores.js          // GET top 10, POST score
    reponses.js        // GET liste des réponses, POST "je viens / je ne viens pas"
    godzilla.js        // GET top 10 Godzilla, POST une partie du mode infini
  supabase/
    schema.sql
  scripts/
    check.js           // tests sans navigateur : npm run check
```

### 6.3 Schéma Supabase (`supabase/schema.sql`)

```sql
create table if not exists public.scores (
  id          uuid primary key default gen_random_uuid(),
  player_id   uuid not null unique,
  name        text not null check (char_length(name) between 1 and 12),
  score       integer not null check (score >= 0),
  details     jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists scores_score_idx on public.scores (score desc);

-- Sécurité : aucune politique publique. Seule la clé service_role (API) peut lire et écrire.
alter table public.scores enable row level security;
```

`player_id` est un identifiant aléatoire généré une fois dans le navigateur (`localStorage`). Il sert à limiter la fréquence des envois et à dire "nouveau record" pour un prénom sur un téléphone (majuscules ignorées). Chaque partie est enregistrée.

### 6.4 API

**`GET /api/scores`**
- Retourne `{ scores: [{ name, score }], closed: boolean, closesAt: "..." }` avec les 10 meilleurs, triés par score décroissant.
- En-tête de cache court (quelques secondes) pour ne pas surcharger la base.

**`POST /api/scores`**
- Corps : `{ playerId, name, score, details }`.
- Validations côté serveur, dans cet ordre :
  1. Clôture : refuse si l'heure actuelle dépasse `2026-12-15T18:00:00+01:00` (réponse 403, message clair).
  2. `playerId` est un UUID valide.
  3. `name` : 1 à 12 caractères, nettoyé (suppression des caractères de contrôle, espaces superflus).
  4. `score` : entier entre 0 et le maximum théorique (valeur codée dans l'API, doit rester synchronisée avec `scoring.js`).
  5. `details` : objet de taille limitée (par exemple moins de 1 Ko).
  6. Limite de fréquence simple : 1 envoi par `playerId` toutes les 5 secondes.
- Action : insertion d'une ligne par partie.
- Réponse : `{ ok, rank, score, best, record }` : rang de cette partie, meilleur score du prénom sur ce téléphone, et `record` si cette partie le bat.


**`GET /api/reponses`** : `{ viennent: [prénoms], nbViennent, nbAbsents }`. Seuls les prénoms de ceux qui viennent sont publics.

**`POST /api/reponses`** : `{ playerId, name, vient }`. Une réponse par prénom et par téléphone (prénom de 1 à 20 caractères), la dernière compte. 1 envoi toutes les 3 secondes par téléphone. Table `reponses` dans `supabase/schema.sql`.

**Variables d'environnement Vercel** (jamais dans le code ni dans le dépôt) :
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### 6.5 Comportement hors ligne ou en cas d'erreur

- Si l'enregistrement échoue (réseau, serveur), le score est gardé dans `localStorage`, un message explique la situation et un bouton "Réessayer" est proposé.
- Le classement affiche "Classement indisponible" plutôt qu'une page cassée.

## 7. Plan de construction

Chaque étape a un critère de réussite. On ne passe à la suivante que si elle est validée sur un vrai téléphone.

### Étape 0 : préparation (15 min)
- [ ] Dépôt Git créé (GitHub), relié à Vercel.
- [ ] Projet Supabase créé, `schema.sql` exécuté dans l'éditeur SQL.
- [ ] Variables `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` ajoutées dans Vercel (Production et Preview).
- [ ] `.env.example` et `.gitignore` en place (le vrai `.env` n'est jamais commité).
- **Critère** : `GET /api/scores` retourne une liste vide sans erreur une fois l'API écrite.

### Étape 1 : squelette de la page (30 min)
- [ ] `index.html`, `style.css`, `config.js`, écrans titre, infos, fin, classement (vides).
- [ ] Polices Google Fonts chargées, direction artistique appliquée.
- [ ] Bouton itinéraire, bouton calendrier, bouton WhatsApp fonctionnels.
- **Critère** : la page est lisible et jolie sur un petit écran (320 px de large), les infos sont visibles sans scroller trop loin.

### Étape 2 : moteur de jeu minimal (1 à 2 h)
- [ ] Canvas à l'échelle, boucle à 60 images par seconde, saut au tap.
- [ ] Un niveau avec motifs fixes, objets, obstacles, collisions, 3 vies, score affiché.
- [ ] Sprites simples dessinés en code (personnage, 1 objet, 1 obstacle).
- **Critère** : le niveau est jouable de bout en bout, sans à-coups, sur 2 téléphones.

### Étape 3 : les 6 niveaux (1 à 2 h)
- [ ] `levels.js` rempli avec les 6 niveaux, palettes, vitesses, motifs.
- [ ] Transition entre niveaux, carte souvenir de 3 secondes.
- [ ] Mini-niveau bonus mariage (bague, portail, retour au niveau 5).
- [ ] Difficulté progressive, niveau 1 très facile, niveau 6 plus nerveux mais fair.
- **Critère** : une partie complète dure entre 4 et 6 minutes quiz compris.

### Étape 4 : quiz (1 h)
- [ ] `quiz.js` : tirage de 2 questions parmi 3 pour les niveaux 1 à 5 (pas de quiz au niveau 6), chrono de 10 secondes, +100 points.
- [ ] Le personnage continue de courir lentement pendant la question.
- **Critère** : on peut répondre d'un pouce sans zoom ni erreur de toucher.

### Étape 5 : score et fin de partie (45 min)
- [ ] `scoring.js` avec toutes les règles de la section 4.3 et le maximum théorique.
- [ ] Écrans victoire et game over avec le détail du score.
- **Critère** : un test automatisé simple (console) vérifie que le score maximum calculé correspond à une partie parfaite simulée.

### Étape 6 : API et classement (1 à 2 h)
- [ ] `api/scores.js` avec GET et POST, toutes les validations de la section 6.4.
- [ ] `leaderboard.js` : envoi, affichage du top 10, gestion des erreurs, compte à rebours de clôture.
- [ ] Test manuel : envoi d'un score valide, d'un score trop élevé (refusé), d'un prénom vide (refusé), d'un envoi après clôture (refusé, en changeant temporairement la date).
- **Critère** : deux téléphones différents voient le même classement après envoi.

### Étape 7 : finitions (1 h)
- [ ] Effet écran CRT léger, bruitages WebAudio activables (coupés par défaut), vibration courte au contact si supportée.
- [ ] Aperçu de partage soigné (balises Open Graph : titre, description, image carrée du canvas Design) pour que le lien dans WhatsApp soit joli.
- [ ] Pause automatique si l'onglet perd le focus.
- **Critère** : le lien collé dans WhatsApp affiche un aperçu propre.

### Étape 8 : tests réels (1 à 2 h)
- [ ] iPhone Safari, Android Chrome, petit écran, grand écran, ordinateur.
- [ ] Mode économie d'énergie, connexion 4G faible, rotation de l'écran.
- [ ] 3 amis testent sans explication et notent ce qui bloque.
- [ ] Correction des problèmes remontés.
- **Critère** : personne n'est bloqué avant la fin du niveau 1.

### Étape 9 : mise en ligne et envoi
- [ ] Déploiement en production sur Vercel, vérification du lien final.
- [ ] Remplacement des placeholders (heure, bar, adresse, liens).
- [ ] Envoi du lien et du visuel carré sur WhatsApp, au plus tard lundi 7 décembre.
- [ ] Mardi 15 décembre à 18h : le classement se ferme, tu relèves le gagnant et lui remets son cadeau.

## 8. Calendrier indicatif (aujourd'hui : samedi 28 novembre 2026)

| Dates | Objectif |
|---|---|
| 28 et 29 novembre | Étapes 0 à 2, questions et contenus de niveaux fournis |
| 30 novembre au 3 décembre | Étapes 3 à 6 |
| 4 au 6 décembre | Étapes 7 et 8 |
| Au plus tard le 7 décembre | Étape 9, envoi aux invités |
| 15 décembre à 18h | Clôture du classement |

## 9. Limites connues

- **Triche** : le classement ne peut pas être rendu infalsifiable. Un invité technique pourrait appeler l'API directement avec un score plausible. Le plafond de score, la limite de fréquence et la clôture limitent le risque. Pour un cadeau entre amis, c'est suffisant. Tu peux valider le gagnant en regardant le détail (`details`) de son score.
- **Même prénom** : deux invités avec le même prénom restent distincts grâce à `player_id`, mais s'affichent pareil. Un invité qui vide les données de son navigateur devient un nouveau joueur.
- **Offres gratuites** : l'usage prévu (quelques dizaines de joueurs sur une dizaine de jours) devrait rester largement dans les offres gratuites de Vercel et Supabase. Je ne suis pas certain des conditions exactes à ce jour, vérifie les pages de tarifs avant la mise en ligne. Supabase met parfois en pause les projets gratuits inactifs : lance quelques parties de test quelques jours avant l'envoi pour t'assurer que le projet est actif.
- **Données personnelles** : seuls un prénom, un score et un identifiant aléatoire sont stockés. Ajoute une phrase d'information sous le champ de saisie ("Ton prénom et ton score sont visibles dans le classement").
- **Compatibilité** : le jeu n'a pas encore été testé. Les performances sur d'anciens téléphones sont à vérifier à l'étape 8.
- **Droits d'image** : pas de logos officiels, de personnages sous licence ni de musiques existantes. Tous les sprites et sons sont créés en code.

## 10. Consignes de qualité

- Tout le texte visible est en français, sans tiret cadratin.
- Contraste élevé et tailles de texte lisibles (texte courant d'au moins 20 px en VT323).
- Zones tactiles d'au moins 44 px.
- Aucun effet clignotant rapide, bruitages coupés par défaut.
- Le code reste simple : fonctions courtes, commentaires utiles, données séparées du moteur.
- Aucune clé secrète dans le dépôt.

## 11. Reste à confirmer ou à fournir

### Infos pratiques
- Heure de début, nom et adresse du bar, prénom exact à afficher.

### Questions encore ouvertes
- Niveau 4 : d'autres anecdotes de Centrale Lyon pour agrandir le pool (BDE, WEI, soirées, lieux, phrases cultes).

### Cartes souvenir
- Carte du niveau 4 : garder la version avec "deux présidences (BDE et WEI)" ou revenir à "un teddy, une Kronenbourg, un surnom" ?

### Photos et personnage
- Les looks de la section 5.0 sont-ils les bons pour chaque période ?
- Photos (basse définition) sur les cartes souvenir, ou uniquement des sprites en pixels ? Par défaut : uniquement des sprites.

### Quiz
- Les mauvaises réponses te font-elles rire ? Dis-moi ce qu'il faut changer.

### Valeurs par défaut en attendant
Tant que ces points ne sont pas tranchés, le code utilise les placeholders de `config.js` et les textes marqués `[PROPOSITION]` de ce README. Chaque contenu se change dans `levels.js` sans toucher au moteur.
