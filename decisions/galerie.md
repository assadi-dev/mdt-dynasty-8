# Galerie (section « Explorer par Catégorie » de l'accueil)

Serveur et page du back-office en place, branchement de l'accueil à faire · 05/11/2026 · `features/gallery/`,
`database/drizzle/schemas/gallery-categories.ts`, `property-galleries.ts`, `app/api/v1/(gallery)/`,
`app/(private)/dashboard/(entreprise)/manage-catalog/`

## Décision

- **Les catégories de la galerie sont les catégories de biens** (`property_categories`) : pas de seconde notion de
  « catégorie » (remplace la note de `types-et-categories-de-biens.md`, qui lui donnait ses propres catégories).
- **Deux tables** (migration `0025_gallery`) :
  - `gallery_categories` : `category_id` (clé primaire, vers `property_categories`, `cascade`), `position`, `is_visible`
    (`true` par défaut). Elle porte ce qu'une table de liens ne peut pas : l'ordre des catégories, l'œil, une catégorie
    encore sans bien.
  - `property_galleries` : `category_id` (vers `gallery_categories`, `cascade`), `property_id` (vers `properties`,
    `cascade`), `position`. Clé primaire `(category_id, property_id)` : un bien peut être dans plusieurs catégories, une
    fois par catégorie, **sans lien avec `properties.category_id`**. Unique `(category_id, position)`.
- **Limites** : 10 catégories (5 jusqu'au 19/11/2026), 10 biens par catégorie, vérifiées par Zod à la publication (SQL ne sait pas compter les
  lignes). Comme chaque publication remplace tout, elles tiennent toujours.
- **Publication d'un bloc** : le brouillon reste dans le navigateur ; `PATCH /api/v1/gallery`
  `{ categories: [{ categoryId, isVisible?, propertyIds }] }` remplace toute la galerie en une transaction. Les rangs
  suivent l'ordre des listes, il n'y a pas de route de réordonnancement. Un verrou de table fait passer deux publications
  simultanées l'une après l'autre (la dernière gagne), sans bloquer les lectures.
- **Lecture publique** (`GET /api/v1/gallery`, `collections`, sans session) : les catégories visibles qui ont au moins un
  bien en ligne, chacune avec ses 4 premiers biens **en ligne** (`GALLERY_PROPERTIES_SHOWN`).
- **Lecture du back-office** (`GET /api/v1/gallery/manage`, `manage`) : tout, catégories masquées et biens hors ligne
  compris, pour que la page les signale. Un bien hors ligne garde sa place ; un bien ou une catégorie supprimés en douce
  sont écartés et disparaissent à la publication suivante.
- **Choix de la page** (`GET /api/v1/gallery/options`, `options`) : toutes les catégories de biens et les biens **en ligne**,
  de A à Z, avec leur catégorie et leur couverture, sous `manage-catalog:read` seul (la page n'a pas à exiger
  `property:read` ni `property-category:read`). Sans pagination, comme la liste de choix des locations / ventes.
- **Droits** : `manage-catalog:read` et `manage-catalog:update`, la ressource déjà au catalogue RBAC (pas de ressource
  `gallery`).
- **`availableCount`** (« 24 biens disponibles ») : les biens en ligne et disponibles dont c'est la catégorie
  (`properties.category_id`) **et** ceux placés dans sa rangée, chacun compté une fois. Sans la seconde partie, une
  rangée pourrait afficher « 0 bien disponible » au-dessus de cartes disponibles.
- **`status`** : **deux états seulement**, `available` ou `unavailable` (« Disponible » / « Indisponible »), déduit de
  `isAvailable` (décision du 05/11/2026). Le catalogue ne distingue ni « réservé » ni « loué » ; ces valeurs sont retirées du
  schéma, des textes et du mock.
- **Couvertures** : `PropertyPhotosServicesImpl.uncheckedCoverUrls`, sans contrôle de droits (`coverUrls` exige
  `property:read`, qu'un visiteur ou un gestionnaire du catalogue n'a pas). Aucune route ne l'expose.

## Pourquoi

- Remplacement d'un bloc : c'est ce que dessine la maquette (« 2 modifications non publiées », « Publier la galerie »,
  « Annuler les modifications ») ; pas d'état intermédiaire visible sur le site, et aucune route de détail à maintenir.
- Pas de `...timestamps` : ces lignes sont un réglage réécrit à chaque publication, une suppression douce n'y aurait
  aucun sens.

## La page « Catalogue » du back-office (partie Galerie)

Maquette `Y69r3` (page) et `R28ZY` (fenêtre « Ajouter des biens »), cf. `maquette/decisions/bo-galerie.md`.

- **Un brouillon dans le navigateur** (`useGalleryDraft`) : la galerie enregistrée, copiée à la première modification,
  jusqu'à « Publier la galerie » (`PATCH /api/v1/gallery`, la galerie entière) ou « Annuler les modifications ». Les
  modifications se **comptent par rapport à la dernière galerie lue** (`describeChanges`, une ligne par sujet : ordre des
  catégories, catégorie ajoutée / retirée / masquée / affichée, biens d'une catégorie) ; revenir à l'état enregistré les
  efface. Une galerie rechargée pendant qu'on modifie ne remplace pas le brouillon. Toutes les règles du brouillon sont des
  fonctions pures (`galleryDraftReducer`, `services/gallery.utils.ts`), testées seules.
- **Étape 1, les catégories** : monter / descendre (flèches), glisser par la poignée, œil (masque sur le site sans retirer),
  « Ajouter une catégorie · N restantes » (éteint à 10). **Étape 2, la catégorie choisie** : ses 10 cases, ‹ › et croix sur
  chaque bien, glisser par la pastille de position, prochaine case libre = « Ajouter un bien ».
- **Fenêtre « Ajouter des biens »** : filtre par catégorie de bien, recherche par nom (sans casse ni accents), « Masquer
  les biens placés ailleurs », quatre états de carte (déjà ici, choisi « Position 7 », « Aussi en 02 » qui n'empêche rien,
  libre). Les biens choisis s'ajoutent **à la suite, dans l'ordre du choix**, dans la limite des places restantes.
  **La fenêtre ne propose que les biens en ligne de la catégorie elle-même** (décidé le 05/11/2026) : ceux dont la catégorie
  de bien (`properties.category_id`) est celle de la rangée (`Suite` → les biens classés `Suite`). **Le filtre « Toutes
  catégories » est masqué** : pas de choix de catégorie dans cette fenêtre (« juste dans cette modal » : les autres écrans ne
  changent pas). Sous le compteur, « 3 biens dans « Suite » » ; la recherche par nom, « Masquer les biens placés ailleurs » et
  les quatre états de carte restent. **Une catégorie sans bien en ligne affiche l'état vide** (`ListEmpty`, « Aucun bien dans
  « Suite » », avec la consigne d'en classer un) : jamais un repli sur tous les biens, et le bouton « Ajouter » reste éteint.
  Une recherche sans résultat garde son propre état vide (« Aucun bien à afficher »).
  **Conséquence** : un bien sans catégorie (`category_id` nul) ne peut être ajouté à aucune rangée, et un bien ne se place que
  dans la rangée de sa propre catégorie ; « Aussi en 02 » ne concerne plus que des biens placés avant ce changement ou dont la
  catégorie a changé. Le code du filtre reste en place, derrière `CATEGORY_FILTER` (`add-properties-modal.tsx`, à `false`) :
  le passer à `true` le rallume, avec son ouverture sur les biens de la catégorie et, pour une catégorie sans bien en ligne,
  le repli sur tous les biens et le message « Aucun bien en ligne dans « Suite » : tous les biens en ligne sont proposés. ». La
  prop `categoryFilter` de la fenêtre fait la même chose pour un seul appel (les tests des deux états sont dans
  `tests/add-properties-modal.test.tsx`).
- **Fenêtre « Ajouter une catégorie »** : chaque catégorie de bien affiche, à droite, **son nombre de biens en ligne**
  (« 3 biens en ligne », « 0 bien en ligne »), compté côté navigateur dans les choix de la page (`properties.category_id`, aucune
  requête de plus). Il décrit le choix (`aria-describedby`), dont le nom reste celui de la catégorie. Un bien sans catégorie
  n'est compté nulle part.
- **Glisser-déposer par Swapy**, comme les photos d'un bien (`useSwapySort` de `components/shared/PhotoUploader/`, réutilisé
  tel quel). Swapy **échange** deux éléments (il n'insère pas) ; les flèches ‹ › / ↑ ↓ restent le chemin au clavier. **Licence de
  Swapy** (GPL ou commerciale) : toujours à trancher avant la mise en ligne (cf. `photos-formulaire.md`).
  Le hook se relit à la fin de chaque glissement : sans cela, **seul le premier glissement marchait** (cf. `photos-formulaire.md`).
  **L'élément qu'on glisse garde toute son opacité** (demandé le 05/11/2026) : seule une ombre portée le distingue pendant le
  geste (`group-data-[swapy-dragging]/item:shadow-lg`), pas de translucidité. Les **fonds des lignes de catégories** sont des
  voiles semi-transparents sur la carte (`bg-lux-cream/8`, `bg-lux-gold/24` si choisie) : glissée, la ligne laissait voir celles
  qu'elle survole. Pendant le glissement elle prend le même voile **mélangé d'avance au fond de la carte** (`color-mix` avec
  `lux-surface-1`), donc opaque, sans changer de couleur. Les cases de biens ont un fond opaque. Les vignettes de photos des
  formulaires (`PhotoTile`) gardent leur opacité.
- **La page tient dans la hauteur de l'écran** (demandé le 05/11/2026), dès `lg` : sa hauteur est `100svh − 8 rem` (la topbar de
  6 rem et les marges du shell, plancher de 30 rem), les deux cartes s'étirent sur toute la hauteur et la barre de publication
  est au bas de l'écran. **Ce qui dépasse défile dans la carte qui le contient**, jamais sur la page : la grille des cases dans
  l'éditeur, la liste des catégories dans le panneau de gauche ; les en-têtes des cartes restent en place. Sous `lg`, les cartes
  s'empilent et la page défile (barre collée en bas). Les états vides s'étirent aussi (`ListEmpty` reçoit un `className`).
- **Cases en grille** (demandé le 05/11/2026 : « trop compressées ») : deux colonnes sur mobile, puis des colonnes de **175 px au
  moins, cinq au plus** (les deux rangées de cinq de la maquette) ; la hauteur d'une case **suit sa largeur** (carrée sur
  mobile, 5 : 4 dès `sm`) au lieu de s'étirer avec l'écran. 4 colonnes à 1440 px, 5 au-delà ; un écran large élargit les cartes
  plutôt que d'en multiplier les colonnes.
- **Sans `manage-catalog:update`** la page se lit : ni flèches, ni poignées, ni ajout, ni barre de publication ; l'œil reste
  visible mais éteint, et les choix de la page ne sont pas demandés.
- **Ajouts à la maquette** (elle ne les dessine pas, à valider) : la fenêtre « Ajouter une catégorie » (liste des catégories de
  biens pas encore dans la galerie), la corbeille « Retirer de la galerie » de l'en-tête de l'éditeur (avec confirmation ;
  sans elle, une catégorie ajoutée ne pourrait plus se retirer), la pastille « Hors ligne » d'un bien passé hors ligne depuis
  son placement. « Voir sur le site » ouvre l'accueil (`/#galerie`) **dans un autre onglet** pour ne pas perdre le brouillon.
- **Non fait** : le crayon « Renommer » à côté du nom de la catégorie. Renommer la catégorie de la galerie, c'est renommer la
  catégorie de biens partout (`property-category:update`) : décision à prendre avant.
- **Titre de la page** : la topbar garde « Catalogue » (`APP_PAGES.manageCatalog`, dont la description est devenue « Galerie de
  l'accueil : catégories et biens ») ; la maquette dessine « Galerie ». La page Catalogue est la maison de la Galerie et, plus
  tard, d'autres sections.

## Où dans le code

- Schémas : `database/drizzle/schemas/gallery-categories.ts`, `property-galleries.ts`.
- Feature : `features/gallery/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`).
- Routes : `app/api/v1/(gallery)/gallery/route.ts`, `gallery/manage/route.ts`, `gallery/options/route.ts` (tests dans `tests/`).
- Page : `app/(private)/dashboard/(entreprise)/manage-catalog/` (`components/`, `components/modal/`, `hooks/`, `services/`, `types/`,
  `tests/`) ; textes : `constants/gallery.ts` (`GALLERY`).
- Maquette : `maquette/decisions/bo-galerie.md` (`Y69r3`, `R28ZY`), `maquette/decisions/accueil-catalogue.md` §14.

## Points ouverts

- **10 ou 4 biens** : le back-office en accepte 10 mais l'accueil n'en montre que 4, les positions 5 à 10 ne s'affichent
  donc pas. Recommandation : un défilement par flèches sur l'accueil ; sinon, limiter le back-office à 4.
- **« Tout voir »** : à faire pointer vers `/properties?categoryId=…` quand cette page lira ses filtres. Un bien placé
  dans une catégorie qui n'est pas la sienne n'y apparaîtra pas.
- **Accueil : la section « La galerie » affiche la vraie galerie** (demandé le 05/11/2026). Côté serveur, `GallerySection`
  précharge `loadGallery()` (`services/gallery.server.ts`), qui appelle `GalleryServicesImpl.collections()` (une URL relative
  ne se résout pas côté serveur) : le HTML reçu contient déjà les catégories et les biens publiés. Côté navigateur,
  `fetchGalleryApi` appelle `GET /api/v1/gallery` et valide la réponse (`GallerySchema` : 10 catégories au plus, 4 biens au plus
  par catégorie, `available | unavailable`). Même montage que « Les signatures » (`decorators.server.ts`). **Le mock devient
  optionnel** : `NEXT_PUBLIC_USE_GALLERY_MOCK=true` rend les trois catégories de quatre biens de `mocks/gallery.mock.ts`, pour juger
  la mise en page quand la base de dev n'a que quelques biens (le drapeau vit dans `gallery.api.ts`). Ce qu'on voit : les
  catégories **visibles** (l'œil du back-office) qui ont **au moins un bien en ligne**, dans l'ordre de la page Catalogue, avec leur
  nombre de biens disponibles et leurs quatre premiers biens en ligne ; une galerie sans catégorie affiche « La galerie se
  prépare ». Les tests : `gallery-section.test.tsx` (mise en page, sur le mock), `gallery-section-database.test.tsx` (le chemin
  réel) et les e2e de `page.e2e.ts`, qui comparent la page à la route au lieu d'écrire des noms en dur.
- **« Tout voir »** mène encore à `/properties` sans filtre : le lien par catégorie (`?categoryId=…`) attend que cette page lise
  ses filtres.
- **Journal d'audit** : la publication n'y écrit rien (feature `audit` pas encore en base).
