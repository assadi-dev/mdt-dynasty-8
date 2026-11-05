# Galerie (section « Explorer par Catégorie » de l'accueil)

Serveur en place, page du back-office et branchement de l'accueil à faire · 05/11/2026 · `features/gallery/`,
`database/drizzle/schemas/gallery-categories.ts`, `property-galleries.ts`, `app/api/v1/(gallery)/`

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
- **Limites** : 5 catégories, 10 biens par catégorie, vérifiées par Zod à la publication (SQL ne sait pas compter les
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

## Où dans le code

- Schémas : `database/drizzle/schemas/gallery-categories.ts`, `property-galleries.ts`.
- Feature : `features/gallery/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`).
- Routes : `app/api/v1/(gallery)/gallery/route.ts`, `gallery/manage/route.ts` (tests dans `tests/`).
- Maquette : `maquette/decisions/bo-galerie.md` (`Y69r3`, `R28ZY`), `maquette/decisions/accueil-catalogue.md` §14.

## Points ouverts

- **10 ou 4 biens** : le back-office en accepte 10 mais l'accueil n'en montre que 4, les positions 5 à 10 ne s'affichent
  donc pas. Recommandation : un défilement par flèches sur l'accueil ; sinon, limiter le back-office à 4.
- **« Tout voir »** : à faire pointer vers `/properties?categoryId=…` quand cette page lira ses filtres. Un bien placé
  dans une catégorie qui n'est pas la sienne n'y apparaîtra pas.
- **Accueil** : encore sur le mock (`USE_GALLERY_MOCK`). Pour le brancher : `GallerySection` appelle
  `GalleryServicesImpl.collections()`, `fetchGalleryApi` la route, et le drapeau disparaît.
- **Page du back-office** (`/dashboard/manage-catalog`) : encore vide.
- **Journal d'audit** : la publication n'y écrit rien (feature `audit` pas encore en base).
