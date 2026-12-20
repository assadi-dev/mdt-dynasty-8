# BO Décorateurs V4 — tableau, panneau de détail, formulaire en étapes

Trames dans **Open Design** (quota pen.dev atteint le 31/10/2026), projet « Dynasty 8 — Back-office » :
`decorateurs.html` (liste) et `decorateurs-formulaire.html` (fenêtre d'ajout) ; cadre commun `bo.css`,
icônes `icons.svg`, tokens `tokens.css` (design system « Dynasty 8 Lux V4 »,
`maquette/open-design/dynasty-8-lux/`). Captures : `maquette/images/bo-decorateurs-v4.png` et
`maquette/images/bo-decorateurs-formulaire-v4.png`.

Page du back-office réservée aux comptes qui ont `decorator:read` (catalogue :
`decorator:read|create|update|delete|update-photo`). Menu : **Gestion de l'entreprise › Décorateurs**, entre
Employés et Marges et taxes (`NAV_SECTIONS`). Route : **`/dashboard/decorators`** (`APP_PAGES.manageDecorators`, tranché
le 31/10/2026). Une **page publique des décorateurs** viendra dans le catalogue : la collection
(`GET /api/v1/decorators`) est donc publique.

**Statut : validée le 31/10/2026** (liste, panneau de détail et formulaire en trois étapes, tels que dessinés,
y compris les choix de la section « Hypothèses »).

## Historique

- 31/10/2026, première trame : **cartes portrait** (comme le Trombinoscope), visibilité « En ligne / Masqué ».
- 31/10/2026, **remplacée** à la demande : la page suit **Employés** (tableau + panneau de détail), à partir de
  l'ancienne page V1 (tableau vert Nom / Email / Téléphone / Spécialité, fenêtre « Modifier un décorateur » à
  deux onglets Formulaire / Photo). Le formulaire passe **en étapes**, la **photo est facultative**. La
  visibilité « En ligne / Masqué » de la première trame est abandonnée (absente de la V1).

## Données d'un décorateur (reprises de la V1)

Nom*, Prénom*, N° Téléphone, Email (facultatif ; adresse du jeu, ex. `@mail.fb`), Expérience, Temps de création
moyen (texte libre, ex. « Quelques heures / Jours »), Type de décoration (texte libre : styles, types de biens ou
d'événements), Photo 3:4 (facultative). Seuls le nom et le prénom sont obligatoires : la V1 a des fiches sans
téléphone ni email (Romy Lyons), et des emails remplis de « x » faute de champ facultatif.

**Expérience** : **texte libre**, comme dans la V1 (« Amateur ») — décidé le 31/10/2026, après la validation de la
page. La liste fermée Débutant / Amateur / Confirmé / Expert de la trame est abandonnée, et avec elle le filtre
« Expérience » de la barre d'outils, les pastilles de la colonne et les quatre choix de l'étape 2 (trames Open Design
mises à jour).

## Liste (`decorateurs.html`, 1440 px)

Même construction qu'Employés (`I06FEl`, `decisions/employes.md`) : colonne de 1128 px = liste 744 + écart 24 +
panneau 360 quand une fiche est ouverte.

- **Barre d'outils** (au-dessus du tableau) : recherche « Nom, téléphone, email… » à gauche ; à droite
  **Colonnes**, puis **« Ajouter un décorateur »** (le seul bouton or plein). Pas de filtre.
- **Tableau** (`DataTable`) : case · **DÉCORATEUR** (avatar 36 px — photo ou initiales or/16 —, « Prénom Nom »
  13 px / 600, dessous l'email avec une icône `mail`, ou « Sans email » en italique) · **TÉLÉPHONE** ·
  **EXPÉRIENCE** (texte, tronqué) ·
  **TYPE DE DÉCORATION** (texte tronqué, `--muted`) · **AJOUTÉ LE** (tri par défaut, décroissant) · menu « ⋮ ».
  Triables : DÉCORATEUR (par nom) et AJOUTÉ LE. Valeur absente : « — ». Ligne ouverte : fond or/16, contour
  or/50, nom en or doux.
- **Menu « ⋮ »** : Changer la photo, Modifier, puis Supprimer en dernier.
- **Pagination** partagée (« Éléments par page » 15, « Page 1 sur 1 »).

## Panneau de détail (360 px)

Ouvert par l'avatar ou le nom d'une ligne (`?decorator=<id>`), fermé par la croix ou Échap ; désactivé sous `sm`,
comme pour Employés.

- **Portrait** de 240 px : photo recadrée (ou grandes initiales), dégradé vers le bas, **« Changer la photo »**
  (pastille verre, en haut à gauche, `decorator:update-photo`), croix en haut à droite ; nom 19 px / 700 et
  pastilles verre : expérience (icône `award`) et « Depuis le 28-10-2026 ».
- **COORDONNÉES** : téléphone et email, chacun avec un bouton de copie.
- **DÉCORATION** : temps de création moyen, puis le type de décoration en texte complet.
- **Pied** : « Modifier la fiche » (contour or) et « Supprimer le décorateur » (rouge discret).

## Formulaire en étapes (`decorateurs-formulaire.html`)

**Ajout du 20/12/2026, hors maquette** : une **4ᵉ étape « Réalisations »** (dépôt et ordre des images) et une fenêtre à
hauteur fixe (640 px). Détail : `decisions/decorateurs.md`.

Fenêtre de 600 px, `disablePointerDismissal`, mêmes pastilles numérotées sans libellé que l'ajout d'un employé
(`FormStepper`, partagé avec Employés) ; pas d'« Annuler » (la croix ferme) ; « Suivant » valide l'étape, « Retour » revient
sans rien perdre. En-tête : médaillon `user-plus`, « Ajouter un décorateur », « Sa fiche apparaît dans la liste
des décorateurs dès sa création. »

1. **Identité et contact** : Nom* / Prénom* ; N° Téléphone (préfixe `555-` verrouillé, comme Employés) / Email
   (« facultatif »).
2. **Profil de décoration** : Expérience (champ texte, icône `award`, ex. « Amateur ») ; Temps de création moyen
   (icône `clock`) ;
   Type de décoration (zone de texte, aide « Styles, types de biens ou d'événements : ce qui aide à choisir le bon
   décorateur. »).
3. **Photo** (« facultative ») : bandeau de dépôt « Glissez une image ou collez-la (⌘V) » + « Parcourir ».
   - **Sans photo** : un cadre 3:4 avec les initiales et « Pas de photo pour l'instant : les initiales s'affichent
     à la place, la photo pourra être ajoutée plus tard depuis la fiche ». **« Ajouter le décorateur » reste
     actif** : on peut finir sans photo.
   - **Photo choisie** : canevas de recadrage noir (cadre **3:4**, tiers, poignées d'angle, reste assombri),
     outils à gauche (annuler, pivoter, zoom +/−, recentrer), pastille « Portrait 3:4 », nom du fichier,
     « Retirer la photo ». Réalisé avec `react-advanced-cropper` (brique partagée, cf. `decisions/recadrage-photo.md`) : « annuler » et « recentrer » ne font qu'une action, « Réinitialiser le recadrage », et un **aperçu** du portrait (3:4) est ajouté à droite du canevas (demandé le 31/10/2026).

**Ajout et modification se font toujours dans une fenêtre** (`useModalController`, contenu de `components/modal/`),
jamais sur une page à part comme l'éditeur de bien (demandé le 31/10/2026). **Modifier la fiche** : la même fenêtre
en trois étapes, préremplie, titre « Modifier la fiche » ; toutes les pastilles sont cliquables (on va directement à
une étape) et le dernier bouton devient « Enregistrer ». Elle s'ouvre depuis le menu « ⋮ » de la ligne et depuis le
panneau de détail. Non dessiné. À l'enregistrement : `PATCH /decorator/[id]` pour les champs modifiés, puis, si la
photo a changé, l'envoi du fichier et `PATCH /decorator/[id]/photo` (`decorator:update-photo` ; sans ce droit,
l'étape Photo est en lecture seule).

## Hypothèses (validées avec la page le 31/10/2026)

- ~~Liste fermée des niveaux d'expérience (et le filtre qui en découle).~~ Remplacée par un texte libre.
- Téléphone facultatif ; « Sans email » au lieu de « x ».
- Expériences de Siena, Hope et Dolly, dates d'ajout : inventées. Portraits : stand-ins IA du Trombinoscope.

## Non dessiné

Fenêtre « Modifier la fiche » et « Changer la photo » seule (depuis le panneau ou le menu) : réalisées sans trame
(la première est la fenêtre d'ajout préremplie, la seconde le recadrage seul, avec « Retirer la photo » et
« Enregistrer la photo »), confirmation de suppression (un ou plusieurs), barre d'actions groupées, états vide / chargement / erreur, mobile.

## Réalisations (validé le 20/12/2026)

Trame `decorateurs-realisations.html` (Open Design) ; captures `maquette/images/bo-decorateurs-realisations-*-v4.png` ;
plan d'implémentation : `docs/plan-realisations-decorateurs.md`. **En code et recetté** (20/12/2026). Écarts à la trame : la galerie
de gestion est le `PhotoUploader` de l'application (vignettes carrées, pastille « Affiche » en haut, pagination au-delà de
deux rangées) et la croix de la vue de gestion est une flèche « Revenir à la fiche ».

- **Colonne « Réalisations »**, 2ᵉ du tableau : bouton à icône avec le nombre d'images, en pastille ronde de 28 px ;
  un cercle avec l'icône d'ajout quand il n'y en a aucune. Bord plein, colonne centrée (demandé le 20/12/2026). L'action
  « Ajouter des réalisations » est aussi en tête du menu « ⋮ » de la ligne ; la zone de dépôt est en pointillés.
- **Fiche** (960 px, feuille en bas sur mobile) façon affiche de film : la première réalisation en fond fondu, portrait
  3:4, « Prénom Nom » en Cormorant, type de décoration en italique, pastilles expérience et temps de création ; puis les
  images en mosaïque (4 colonnes dès 768 px, 3 dès 480 px, 2 en dessous), ouvertes en grand au clic.
- **Un clic à côté ne ferme pas la fiche** (demandé le 20/12/2026) : croix ou Échap seulement.
- **La fiche suit le thème** : claire en Ivoire et dynasty, sombre en lux. Aucune variante sombre forcée.
- **Sans réalisation** : en haut, la couleur dominante de sa photo, fondue dans la carte (remplace le portrait flouté de
  la trame, demandé le 20/12/2026), un état vide et « Ajouter des réalisations ».
- **Gérer les images** (dans la même fenêtre) : dépôt, collage, réordonnancement, retrait ; la 1ʳᵉ est l'affiche ;
  30 images, 2 Mo chacune ; la fiche et la gestion gardent la même hauteur, avec ou sans image (20/12/2026).
- **Suppression d'un décorateur** : la confirmation annonce les réalisations effacées définitivement.

Frames liées : [[bo-employes]] (tableau, panneau, étapes), [[bo-trombinoscope]].
