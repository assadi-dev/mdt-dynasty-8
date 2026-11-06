# Biens d'exception (section « Nos Biens d'Exception » de l'accueil)

Serveur et lecture publique en place, page du back-office à faire · 06/11/2026 · `features/featured-properties/`,
`database/drizzle/schemas/featured-properties.ts`, `app/api/v1/(featured-properties)/`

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

## La couche d'API de la page du back-office

En place dans `app/(private)/dashboard/(entreprise)/manage-property-exceptions/`, sans interface pour l'instant :
`services/featured-properties.api.ts` (appels validés par les schémas de la feature), `.queries.ts` (`MANAGED_FEATURED_PROPERTIES`),
`.abilities.ts` (`canUpdate`), `hooks/` (`useFetchManagedFeaturedProperties`, `useFetchFeaturedPropertyOptions`,
`useFeaturedPropertiesMutation`). Textes : `constants/featured-property.ts`. Publier remplace la lecture par la liste rendue par
l'API, sans seconde requête.

## À reprendre de la page Catalogue pour la page du back-office

`decisions/galerie.md` et `decisions/photos-formulaire.md` : `update()` de Swapy après chaque glissement (déjà dans
`useSwapySort`), élément glissé opaque avec une ombre (`color-mix` sur les voiles), `-m-1 p-1` pour que le halo ne soit pas rogné,
même structure DOM pour toutes les lignes, deux éléments si Motion et Swapy écrivent chacun un `transform`, flèches comme chemin
au clavier, page à la hauteur de l'écran et défilement dans les cartes.

## Points ouverts

- **Page `/dashboard/manage-property-exceptions`** : à faire, après relecture de la trame `St06k` (Pencil injoignable le 06/11/2026).
- **Licence de Swapy** : toujours à trancher avant la mise en ligne (cf. `photos-formulaire.md`).
- **Journal d'audit** : la publication n'y écrit rien (feature `audit` pas encore en base).
