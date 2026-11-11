# BO Ajouter un bien V4 — formulaire en 4 étapes

Relevé de la maquette `maquette/pencil-new.pen`, lu le 18/10/2026 via le MCP `pencil`. Spec de la
maquette : la note `StEIW` « Spec Ajout d'un bien — Formulaire 3 étapes (V1) » (V1, **non définitive**).
Remplace l'écran unique `/gestion-des-biens-immobiliers/ajouter` de la V1. L'écran « Modifier un
bien » n'est pas dessiné : « même structure attendue ».

## Les frames (1440 px de large)

| Frame | Nom | Hauteur |
|---|---|---|
| `hGZ7c` | Étape 1 — Le bien | 925 |
| `v1Nxv` | Étape 2 — Adresse et localisation | 785 |
| `orKZW` | Étape 2 · Modale Coordonnées GPS (modale `tYGBN`, 680 × 575) | 785 |
| `gnets` | Étape 3 — Commercialisation | 785 |
| `ldTRd` | Étape 4 — Photos | 817 |

Shell repris de BO Clients V4. Fil d'Ariane de la maquette « Biens immobiliers › Ajouter un bien » ;
titre « Ajouter un bien immobilier » ; sous-titre « Étape N sur 4 — <nom de l'étape> ». (L'app garde
le fil d'Ariane de son shell, « Gestion de l'entreprise › Biens › … ».)

## Structure commune (colonne principale de 1128 px, gap 20)

- **Stepper** (`Nh73n`, 54 px) : cadre `bo-card`, rayon 14, padding 14 / 22, gap 14. Quatre pastilles
  (26 px, rondes) reliées par un trait 1 px `bo-border`. **En cours** : fond `bo-accent`, numéro
  `lux-ink` 12,5 / 600, libellé `bo-text` 600. **Faite** : fond `bo-accent-soft`, contour et coche
  (14 px) `bo-accent`, libellé `bo-muted` 500. **À venir** : contour `bo-border`, numéro et libellé
  `bo-muted`. Pastilles **cliquables en arrière** seulement.
- **Ligne de contenu** (gap 20) : la carte du formulaire (732 px, `Form Card` : verticale, gap 18,
  padding 22, `bo-card`, rayon 14, bordure `bo-border`) et l'**aperçu** (376 px).
- **Aperçu de la fiche** (`Preview Panel`, padding 18, gap 14) : en-tête « APERÇU DE LA FICHE » (10,5 /
  600, majuscules) et « Catalogue » à droite (11) ; **carte** (fond `bo-bg`, rayon 12, padding 12, gap
  12) : emplacement photo 316 × 178 (« Photo de couverture — étape 4 », icône `image` 22 px), nom (15 /
  600), « Type · Secteur » (12, `bo-muted`), pastilles **Meublé** (fond `bo-accent-soft`, texte
  `bo-accent`) et **Disponible** (contour `bo-border`, texte `bo-muted`), 11 / 600. À l'étape 4 la
  première photo remplit l'emplacement avec la pastille or **Couverture** (étoile).
- **Avant publication** (sous un trait) : 4 lignes, une par étape (« Nom, type et accroche »,
  « Adresse et localisation », « Prix de commercialisation », « Au moins une photo »), 12,5 px. Faite :
  icône `circle-check` `bo-accent`, texte `bo-text` 500. À faire : `circle-dashed` `bo-muted`, texte
  `bo-muted`, et à droite « Étape N » (11). Plus de numéro quand tout est fait.
- **Barre d'action** (36 px) : à gauche l'icône `info` (14) et le rappel de règle ; à droite
  « Précédent » (contour `bo-border`, icône `arrow-left`, **opacité 0,45 à l'étape 1**) et
  « Continuer » (or plein `bo-accent`, texte `lux-ink` 13,5 / 600, icône `arrow-right`), qui devient
  **« Publier le bien »** (icône `check`) à l'étape 4. Pied de page « © 2026 Dynasty 8 — Tous droits
  réservés ».
- **Rappels** : étapes 1 et 3 « Les champs marqués d'un astérisque sont nécessaires pour publier. » ;
  étape 2 « Les coordonnées se saisissent depuis la carte. » ; étape 4 « Au moins une photo est
  nécessaire pour publier. »
- Champs : fond `bo-bg`, rayon 10, bordure `bo-border`, 40 px ; libellé 12 / 500 `bo-muted`, **`*` en
  `bo-accent`** pour un champ obligatoire ; titres de section 10,5 / 600 en majuscules.

## Étape 1 — Le bien (`hGZ7c`)

- **IDENTITÉ** : `Nom du bien *` et `Type de propriété *` (liste, chevron) côte à côte ; `Accroche *`
  (pleine largeur, compteur « 39 / 50 » aligné à droite du libellé, aide « Phrase courte qui résume le
  bien · 50 caractères maximum »).
- **CARACTÉRISTIQUES** : ligne à interrupteur **« Bien meublé »** (« Le mobilier est inclus dans le
  bien », interrupteur or 44 × 26) ; **« Coffre de stockage »** : trois cartes-choix (radio) **Pas de
  coffre** (« Aucun stockage »), **Sur demande** (« Selon la négociation »), **Avec coffre**
  (« Capacité définie ») ; choisie : fond `bo-accent-soft`, contour `bo-accent`. « Avec coffre » fait
  apparaître une **bande or** « Capacité du coffre » (icône `package`) avec un champ numérique `kg`
  (110 px, contour `bo-accent`) ; sans cela, rien n'est réservé.
- **DESCRIPTION** : « Texte de présentation » (« Affiché sur la fiche publique du catalogue. Rédaction
  en ligne, sans quitter l'étape. ») et le bouton **« Rédiger »** (contour, icône `pen-line`). Seul
  l'état fermé est dessiné ; ce que fait le bouton est décidé hors maquette (voir plus bas).

## Étape 2 — Adresse et localisation (`v1Nxv`, `orKZW`)

- **Modifié le 18/10/2026 (demande)** : `Adresse *` (icône `map-pin`, « 4 Vespucci Boulevard, Del
  Perro ») occupe **toute la largeur** ; dessous, **deux champs `Coordonnée X` / `Coordonnée Y`** côte à
  côte (40 px, lettre de l'axe `X` / `Y` 13 / 600 `bo-muted` à gauche, valeur 13 / 500, flèches haut /
  bas), ceux de la fenêtre GPS. Ils remplacent le champ en lecture seule « Coordonnées GPS » (« X -1265.42
  · Y -812.77 »). L'astérisque de l'adresse, oublié, avait été ajouté (l'adresse était obligatoire) ; **l'adresse est facultative depuis le 05/11/2026**, sans astérisque (cf. `decisions/biens.md`). Rappel de la
  barre d'action : « Saisissez les coordonnées, ou placez le repère depuis la carte. » Appliqué dans
  `v1Nxv` et dans le formulaire derrière la fenêtre (`orKZW`).
- Dessous, l'**aperçu de carte** (688 × 260, rayon 12, contour `bo-border`) avec le repère rouge.
  **Modifié le 18/10/2026 (demande)** : on y pose le repère au clic, on la fait glisser et on zoome ;
  « Ouvrir la carte » devient un **bouton icône seule** (34 px, en haut à droite à 12 px, icône
  `maximize-2` or, le libellé en infobulle) ; en bas à droite, les boutons `+`, `−` et **« Centrer sur
  le repère »** (`locate-fixed`, grisé sans repère), même habillage (fond `lux-ink` 85 %, contour
  `lux-cream` 18 %, rayon 9), libellés en infobulle. Appliqué dans `v1Nxv` et `orKZW`.
  En bas à gauche, l'étiquette **« Ctrl + molette pour zoomer »** (icône `mouse`, 11,5 / 500, même
  habillage) : la molette seule fait défiler la page. Son texte suit l'appareil (« ⌘ + molette » sur
  Mac, « Pincez pour zoomer » sur tablette tactile) ; masquée sur smartphone (sous `md`).
- **Modale « Coordonnées GPS »** (680 px, rayon 16) : titre (17 / 700) et « Placez le repère à
  l'emplacement exact du bien » (12,5), croix 32 px ; carte 636 × 300 avec repère, zoom `+` / `−` (34 px,
  en haut à droite, même habillage que « Ouvrir la carte ») ; deux champs **Coordonnée X** /
  **Coordonnée Y** (42 px, préfixe `X` / `Y`, flèches haut / bas, valeur 14 / 500) ; « Cliquez sur la carte pour déplacer le
  repère, ou saisissez les valeurs à la main. » ; **Annuler** et **Valider la position** (or, `check`).
  Ajouté le 18/10/2026 : « Centrer sur le repère » sous `+` / `−`.
- Carte : le composant **Atlas Map** (`s3L8K`, 1600 × 919, image `maquette/images/map-atlas.png`, une
  capture de la vraie carte du serveur) — « toujours en atlas, pas de satellite ». Le même composant
  sert la section Localisation de la fiche bien du catalogue.

## Étape 3 — Commercialisation (`gnets`)

- **MODE DE COMMERCIALISATION** (en tête ; retirée puis **rétablie le 18/10/2026 à la demande**, à
  l'identique de l'original) : trois cartes-choix (221 × 66, gap 12, icône 16 px + titre 13 / 600, texte
  11,5) **Location** (`key`, « Loyer uniquement »), **Vente** (`tag`, « Prix de vente uniquement ») et
  **Location et vente** (`arrow-left-right`, « Les deux prix sont saisis »). **Choisie** : fond
  `bo-accent-soft`, contour, icône et titre `bo-accent`, coche `circle-check` (15 px) à droite du titre ;
  **par défaut, « Location et vente »** (c'est l'état dessiné). Un séparateur la sépare de « Prix ».
  La carte du formulaire passe à 491 px (le cadre de la frame à 786).
- **Comportement** (non dessiné, voir la fiche `decisions/biens.md`) : le mode décide des champs de
  prix. **Vente** grise « Prix de location », **Location** grise « Prix de vente », **Location et
  vente** déverrouille les deux. Un champ grisé : opacité 0,45 (comme « Précédent » à l'étape 1) y
  compris libellé et aide, **valeur 0**, plus d'astérisque, non modifiable ; **0 est ce qui part en
  base** pour le prix non concerné.
- **PRIX** : `Prix de location *` et `Prix de vente *` (44 px, préfixe `$`, valeur 15 / 600 avec
  séparateur de milliers « 30 000 », flèches haut / bas, aide « Entrer la valeur en nombre »), tous deux
  obligatoires **quand le mode les demande**.
- **MISE EN LIGNE** (après le prix) : **deux comportements distincts, chacun avec son interrupteur or**
  (44 × 26), deux lignes `bo-bg` de 58 px (rayon 12, padding 12 / 14, gap 12 entre elles), tous deux
  activés dans la maquette :
  - **Mise en ligne** : « Le bien est visible dans le catalogue public dès sa publication » ;
  - **Bien disponible** : « Désactivé : le bien reste visible dans le catalogue, mais on ne peut ni
    l'acheter ni le louer ».

  Trois états en résultent : en ligne et disponible ; en ligne mais indisponible (visible, ni achat ni
  location) ; hors ligne. **Hypothèse à confirmer** : « Bien disponible » n'a de sens que si le bien est
  en ligne, donc l'interrupteur serait grisé quand « Mise en ligne » est désactivé (non dessiné).
  Dans l'app, la pastille « Disponible » de l'aperçu suit « Bien disponible » et disparaît quand il est
  coupé (ni « Indisponible » ni « Hors ligne » : non dessinés, à décider).
  *(Une première version de cette section, le 18/10/2026, avait deux cartes-choix « Visible et
  disponible » / « Visible, non disponible » ; remplacée par les deux interrupteurs à la demande.)*

## Étape 4 — Photos (`ldTRd`)

- **Zone de dépôt** (688 × 168, contour `bo-accent`) : « Cliquez ou glissez vos photos ici », « Vous
  pouvez aussi coller vos photos dans la zone », « JPG · PNG · 500 Ko maximum par photo » (**devenu « JPG · PNG · WebP · 800 Ko maximum par photo » le 11/11/2026**, cf. decisions/photos-formulaire.md).
- **PHOTOS DU BIEN** : « 6 photos · glissez pour réordonner » ; galerie en **3 colonnes** (221 × 124,
  16:9 environ, rayon 10) ; chaque photo a une **croix de retrait** (26 px) ; la première porte la
  pastille **Couverture** et le contour `bo-accent`.

## Correspondance avec les tokens du projet

Celle de `bo-clients.md` : `bo-card` = `lux-surface-1` · `bo-border` = `lux-cream/12` · `bo-text` =
`lux-cream` · `bo-muted` = `lux-muted` · `bo-accent` = `lux-gold` · `bo-accent-soft` = `lux-gold/16` ·
`bo-danger` = `lux-alert`. Et `bo-bg` = `lux-ink` (le fond des champs, plus sombre que la carte).

## Données (spec)

Accroche = colonne `resume` de la V1, règle durcie de 250 à 50 caractères. Les coordonnées X / Y vivent dans
la colonne `mapView` (`jsonb`), avec le centre et le zoom de la carte, sans arrondi (`decisions/biens.md`). Les **variantes disparaissent** : les photos s'attachent au bien
(`medias`, `decisions/medias.md`). `isAvailable` passe à l'étape 3 (décision commerciale, plus une
caractéristique), avec un second booléen pour la **mise en ligne** (visible dans le catalogue ; nom de
colonne à choisir). Le **mode de commercialisation** (`rental | sale | both`) est dans le
modèle ; `rentalPrice` et `salePrice` sont **toujours des nombres**, **0 pour le prix que le mode
ne concerne pas** (le mode se déduit des 0 : à décider si la future table le stocke aussi).

## À trancher (V2 de la maquette)

1. ~~Location / Vente / Les deux~~ — **tranché le 18/10/2026** : vrai choix métier, « Location et vente »
   par défaut ; le prix non concerné est grisé et enregistré à 0.
2. `factoryPrice` (requis côté DTO de la V1, envoyé à 0) et `isPrestige` : à exposer ou non.
3. Brouillon : pas de statut en base ; si retenu, un bouton « Enregistrer en brouillon ».
4. Migration des variantes existantes.
5. Source de la carte (fond de carte du serveur ou image statique). Composant prêt : `GtaMap`,
   tuiles atlas calées sur les coordonnées du jeu (`decisions/carte.md`) ; reste à héberger les tuiles.
6. Progression d'upload des photos (la création boucle sur les envois sans retour visuel).

## État de l'implémentation (18/10/2026)

Socle des étapes (stepper, aperçu, « Avant publication », barre d'action, transitions), **étape 1**,
**étape 2** (avec la fenêtre GPS), **étape 3** (les deux prix, deux interrupteurs) et **étape 4** (photos,
faite le 19/10/2026 : zone 168 px au contour or, galerie en 3 colonnes de 124 px, glisser pour réordonner)
faites ; détail dans `decisions/photos-formulaire.md`. Détail et choix dans
`decisions/biens.md`. Demandés en cours de route et **pas reportés dans la maquette** (règles de mise en
page) : carte du formulaire de l'étape 2 sur toute la hauteur de la fenêtre à partir de `md`, aperçu de
carte carré sur mobile, carte de la fenêtre GPS presque carrée, pastilles seules et aperçu de la fiche
masqué sous `md`.

## Ajouts à la maquette (demandés le 19/10/2026, étape 4)

Pas encore dessinés dans `ldTRd` :

- **Pagination de la galerie** : deux rangées par page, soit **4 photos sous `sm`** (deux colonnes) et **6 à partir de `sm`** (trois colonnes, la maquette) ; deux boutons « précédent » / « suivant » à **droite** de l'en-tête, **toujours visibles dès la première photo et grisés** quand ils ne servent pas, et le décompte « N photos · glissez pour réordonner » à **gauche**, à la place du titre « PHOTOS DU BIEN ».
- **Animations** : une photo qui arrive grandit de 0 à 1 (échelonnée pour un lot) ; une photo retirée rétrécit à 0.
- **Erreur « Ajoutez au moins une photo. »** : un bloc « Empty » (icône dans un médaillon + message) sous la zone de dépôt, contour pointillé rouge.
- **Glisser** : la photo échange sa place avec chaque photo qu'elle survole.

## Ajouts à la maquette (demandés le 18/10/2026)

- **Catégorie de bien** (étape 1, Identité) : un champ absent de la maquette, **facultatif** (demandé
  obligatoire le 18/10/2026, rendu facultatif le 20/10/2026 : un bien peut n'avoir aucune catégorie, une croix
  efface le choix), sous « Nom du bien ». Ce que la maquette appelle « Type de propriété » est le **type** (`property_types`), la
  catégorie est un second axe (`property_categories`).
- **Type de propriété et catégorie sont des combobox** (champ de saisie qui filtre la liste), pas des
  listes déroulantes simples comme le dessine la maquette (chevron seul). Le champ reste de la même
  taille (40 px, fond `bo-bg`).
- **« Rédiger » ouvre une fenêtre** avec une zone de texte de 5 lignes, sans redimensionnement. C'est
  provisoire : un éditeur de texte riche (markdown) la remplacera.
