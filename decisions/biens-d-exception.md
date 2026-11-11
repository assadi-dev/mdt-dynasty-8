# Biens d'exception (section « Nos Biens d'Exception » de l'accueil)

Serveur, lecture publique et page du back-office en place, comparaison à la trame à faire · 06/11/2026 ·
`features/featured-properties/`, `database/drizzle/schemas/featured-properties.ts`, `app/api/v1/(featured-properties)/`,
`app/(private)/dashboard/(entreprise)/manage-property-exceptions/`

## Décision

- **Une table à part**, `featured_properties` (migration `0029_featured_properties`) : `property_id` (clé primaire, vers
  `properties`, `cascade`) et `position`. La position 1 est la **grande carte**, 2-3 la colonne de gauche, 4-5 celle de droite.
- **La base garantit la limite de 5** : `position` est unique et comprise entre 1 et 5 (`check`), une sixième ligne est
  impossible. Zod la vérifie aussi, pour un message lisible (`FEATURED_PROPERTIES_MAX`).
- **Publication d'un bloc**, comme la galerie : le brouillon reste dans le navigateur ; `PATCH /api/v1/featured-properties`
  `{ propertyIds: [...] }` remplace toute la liste en une transaction, avec un verrou de table. Les positions suivent l'ordre
  du tableau : ni trou ni doublon possibles.
- **De 0 à 5 biens** : la mosaïque publique gère moins de cinq biens, et la section disparaît à 0.
- **Droits** : `manage-property-exceptions:read` et `:update`, la ressource déjà au catalogue RBAC et au menu (pas de ressource
  `featured-property`). Ses actions `create` et `delete` ne servent pas, comme pour `manage-catalog`.

### Règles décidées avec le propriétaire du produit (06/11/2026)

- **Le 1ᵉʳ passe hors ligne ou est supprimé : le 2ᵉ prend la grande carte.** C'est la lecture publique qui compacte, la base
  ne change pas : le bien retrouve sa place s'il revient. Dans le back-office, un bien hors ligne reste à sa place et est signalé ;
  un bien supprimé en douce n'est plus lu et sort de la liste à la publication suivante.
- **Un bien indisponible s'affiche** sur le site (vitrine). Le site n'a pas de badge sur ces cartes.
- **Un bien sans photo est grisé et non sélectionnable.** `options` le rend avec `coverUrl: null`, et `publish` refuse un
  nouveau venu sans photo.
- **Les listes de filtres ne montrent que les catégories et les types visibles** (`isVisible`). Un bien dont la catégorie ou le
  type sont masqués reste proposé, sous « Toutes catégories » et « Tous les types », comme un bien sans type.
- **Filtre par type**, en plus de la catégorie et de la recherche : filtrage dans le navigateur, sans pagination.
- **Le glisser-déposer se fait dans la liste « Ordre d'affichage »**, l'aperçu de la mosaïque est en lecture seule.
- **Pas de bouton « Réinitialiser »** : à retirer de la maquette `St06k`. Seul « Publier » reste ; recharger la page abandonne le
  brouillon.

### Choix qui en découlent

- **Seul un nouveau venu doit être en ligne et avoir une photo.** Un bien déjà placé qui les a perdus garde sa place à la
  publication : sinon il empêcherait de réordonner les autres et ne pourrait pas retrouver sa place en revenant.
- **Un bien placé qui a perdu toutes ses photos sort de la lecture publique**, comme un bien hors ligne : le suivant prend sa
  place. Le back-office devra le signaler.

## Pourquoi

- Une table plutôt qu'une colonne sur `properties` : l'ordre et la limite ne sont pas une propriété d'un bien, et la publication
  réécrit la liste sans toucher aux biens. Pas de `...timestamps`, pour la même raison que la galerie.
- `useSwapySort` se réutilise tel quel : dans une liste verticale, le mode `hover` décale les biens un à un (glisser le n° 5 sur
  le n° 1 donne 5, 1, 2, 3, 4), et toutes les lignes ont la même structure. Une mosaïque glissable aurait demandé un mode `drop`
  et une structure de carte unique (Swapy lève `offsetWidth` sinon).

## Routes

| Route | Droit | Rôle |
|---|---|---|
| `GET /api/v1/featured-properties` | public | les biens en ligne avec une photo, dans l'ordre |
| `GET /api/v1/featured-properties/manage` | `:read` | tous les biens placés, hors ligne et sans photo compris |
| `GET /api/v1/featured-properties/options` | `:read` | catégories et types visibles, biens en ligne de A à Z |
| `PATCH /api/v1/featured-properties` | `:update` | la liste entière, dans l'ordre |

## L'accueil

La section lit les vrais biens : `loadFeaturedProperties` (`services/featured-properties.server.ts`) appelle le service côté
serveur, `fetchFeaturedPropertiesApi` la route côté navigateur. **Le mock devient optionnel** :
`NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=true`. Tant que rien n'est publié, la section n'apparaît pas.
`FeaturedPropertySchema.address` accepte `null` : l'adresse d'un bien est facultative depuis la migration `0028`.

## La page du back-office

`app/(private)/dashboard/(entreprise)/manage-property-exceptions/`, branchée sur l'API réelle. Textes :
`constants/featured-property.ts`.

- **Colonne de gauche** (`FeaturedPropertiesPicker`) : filtres catégorie et type, recherche, nombre de biens, « Sélection 3/5 »,
  grille de cartes (image et nom). Cliquer ajoute à la suite ou retire. Une carte sans photo est grisée et désactivée ; une carte
  libre s'éteint à cinq biens.
- **Format des cartes = celui de la maquette** (demandé le 06/11/2026, d'après une capture de `St06k`) : presque carré (139 × 138 px,
  `aspect-square`), photo sur 72 % de la hauteur, nom sur le reste, rond vide en haut à droite d'une carte libre. **Jamais une hauteur
  en pixels** : sur un grand écran, la hauteur fixe de 132 px aplatissait des cartes devenues larges de 450 px. La grille ajoute des
  colonnes au lieu d'élargir les cartes.
  **Deux tailles, validées le 06/11/2026** : **mobile** (sous `sm`, 640 px) = 2 colonnes, environ **150 px** par carte (taille jugée bonne,
  à ne pas modifier) ; **dès `sm`** = `repeat(auto-fill, minmax(180px, 1fr))`, soit environ 200 px (199 px à 1440 px, 206 px à
  2332 px). Les 140 px de minimum, essayés d'abord pour tous les écrans, paraissaient trop petits sur un grand écran. Pour régler la
  taille des grands écrans, la seule valeur à changer est le `180px` de `GRID` (`featured-properties-picker.tsx`).
- **Colonne de droite, 440 px** : l'aperçu de la mosaïque en lecture seule (`FeaturedPropertiesPreview`), qui applique la règle du
  site (`shownOnSite`), puis « Ordre d'affichage » (`FeaturedPropertiesOrder`) et « Publier », seul bouton or.
- **Une ligne dit sa place réelle** : « Grande carte », « Vignette » ou « Non affiché sur le site », avec les pastilles « Hors
  ligne », « Sans photo » et « Indisponible ». Si le n° 1 est hors ligne, la ligne n° 2 dit « Grande carte ».
- **Brouillon** (`useFeaturedPropertiesDraft`, règles pures dans `services/featured-properties.utils.ts`) : l'ordre compte comme une
  modification ; revenir à l'état enregistré éteint « Publier » ; un refus de l'API garde le brouillon.
- **Sans `manage-property-exceptions:update`** : seule la colonne de droite se lit, sans poignées ni boutons.

### Repris de la page Catalogue

`update()` de Swapy après chaque glissement (déjà dans `useSwapySort`), ligne glissée opaque avec une ombre (`color-mix`), `-m-1 p-1`
pour que le halo ne soit pas rogné, flèches comme chemin au clavier, page à la hauteur de l'écran dès `lg` et défilement dans les
cartes. **Toutes les lignes ont la même structure** : les pastilles restent dans le DOM, masquées (`hidden`), sinon Swapy lève
`offsetWidth`. `SegmentBar`, `SCROLL_AREA` (`components/shared/SegmentBar/`) et `normalizeText` (`lib/normalize-text.ts`), qui
servent désormais à deux pages, ont quitté `manage-catalog/`.

### Bug trouvé à la recette

**La liste doit rester dans la page, même vide.** `useSwapySort` crée Swapy une seule fois, au montage, sur son conteneur. Si la liste
n'est rendue qu'avec des biens et que le brouillon démarre vide, Swapy n'est jamais créé et aucun glissement ne marche jusqu'au
rechargement. La liste reste donc rendue (`hidden` quand elle est vide), et un test le verrouille. Seul un vrai navigateur l'a montré :
les tests unitaires remplacent Swapy.

## Accueil : masquée sur mobile (11/11/2026)

La section « Nos Biens d'Exception » de l'accueil (`SelectionContent`) est **masquée sous `sm` (640 px)** et visible dès `sm`
(`hidden sm:block`). Un masquage CSS : la page est la même pour tous, le HTML contient toujours la section et ses données
préchargées. Les photos de la mosaïque sont en chargement différé, elles ne se téléchargent donc pas tant que la section est
cachée. Rien ne mène à son ancre `#selection` (ni la navbar, ni le Hero : son bouton « Découvrir nos biens » défile de 90 % de
la hauteur d'écran, sans cible), et sur mobile le Hero enchaîne directement sur la Galerie. Si la section doit un jour ne pas
être rendue du tout sur mobile (pas de HTML, pas de lecture), il faudra décider côté serveur (user agent) : non fait.

**La mosaïque dès `sm`** (11/11/2026) : la section n'étant visible que dès `sm`, la mosaïque (la grande carte à gauche, deux
colonnes de vignettes décalées à droite, 620 px de haut) s'applique **dès `sm`** au lieu de `lg`, sans empilement intermédiaire
(`FeaturedMosaic` et `SelectionSkeleton`). À 640 px la grande carte fait ~296 px et les vignettes ~124 px de large : le nom d'une
vignette (Cormorant 18 sous `lg`, 21 dès `lg`, marge réduite) est tronqué s'il est trop long, comme celui des cartes du catalogue.
Dès `lg`, rien ne change (656 × 620 et vignettes de 304 px à 1440). Les `sizes` des photos suivent la mise en page (la moitié de
l'écran pour la grande carte, un quart pour une vignette, 656 / 316 px dès 1440).

## Points ouverts

- **Comparer la page à la trame `St06k`** : elle a été construite d'après `maquette/decisions/bo-biens-exception.md`, Pencil étant
  injoignable le 06/11/2026. **Retirer aussi « Réinitialiser » de la trame.**
- **Page Catalogue** : `GalleryCategoriesPanel` et `GalleryCategoryEditor` ne rendent-ils pas leur liste à vide ? Le panneau, oui :
  même schéma que le bug ci-dessus, à vérifier quand la galerie démarre sans catégorie.
- **Licence de Swapy** : toujours à trancher avant la mise en ligne (cf. `photos-formulaire.md`).
- **Journal d'audit** : la publication n'y écrit rien (feature `audit` pas encore en base).
