# Catalogue des biens (page publique `/properties`)

En place · 06/11/2026 · `features/properties/` (`catalogCollections`, `findCatalogPage`),
`database/drizzle/utils/property-photos.ts`, `app/api/v1/(properties)/properties/catalog/`,
`app/(public)/(catalog)/properties/`, `app/(public)/catalog/components/property-filters-fields.tsx`

Plan et maquette : [maquette/decisions/catalogue-biens.md](../maquette/decisions/catalogue-biens.md) (frame `cD4Ck`).

## Décision

- **Bien « catalogué »** (tranché le 06/11/2026) : **en ligne** (`isOnline`), **non supprimé**, **avec au moins une photo
  active** (sa couverture : photo non retirée, média non supprimé). C'est la règle des biens d'exception et de la Galerie,
  posée ici **en SQL** (`exists` sur `property_photos`) pour que la pagination et les totaux la respectent. La définition
  de « photo active » est **une seule condition partagée**, `activePropertyPhoto` / `hasActivePropertyPhoto`
  (`database/drizzle/utils/property-photos.ts`, sur le modèle de `utils/suspensions.ts`), reprise par le repository de
  `property-photos`. Aucune appartenance à la Galerie n'est exigée : le catalogue montre tous les biens en ligne.
- **Lecture publique** : `PropertiesServicesImpl.catalogCollections(query)`, **sans session ni permission** (comme
  `GalleryServicesImpl.collections`). Couvertures par `PropertyPhotosServicesImpl.uncheckedCoverUrls` ; ces photos sont déjà
  servies sans compte par `GET /api/v1/media` (`isPublished` : photo active d'un bien en ligne).
- **Route** : `GET /api/v1/properties/catalog` (sous-route de la collection, sans conflit avec `properties/available` et
  `properties/online`, qui sont des `POST`). Le handler relaie la query string (`readSearchParams`), le service valide.
- **Projection publique** `CatalogProperty` = `{ id, name, status, coverUrl }` : la forme de `GalleryProperty`, donc
  `PropertyGalleryCard` la reçoit telle quelle. **Aucun prix, aucune adresse, aucune coordonnée, aucun état interne.**
  `status` : `available` / `unavailable` (de `isAvailable`), comme la Galerie.
- **Pagination** (`convention-api.md` §5) : `page`, `pageSize`, `orderDirection`, `search` (nom, accroche, adresse, mot par
  mot), filtres `typeId`, `categoryId`, `isAvailable` (les noms de `listPropertiesSchema`, ceux que la Galerie de l'accueil
  pose déjà dans l'URL). `orderBy` en liste fermée **`createdAt` | `name`** (`CATALOG_PROPERTY_SORT_FIELDS`) : **jamais un
  prix**, un tri par prix les laisserait deviner. `id` départage le tri. `isOnline` et `commercialMode` sont retirés par le
  schéma : un visiteur ne peut pas demander les biens hors ligne.
- **Réponse** : `Paginated<CatalogProperty>` + **`availableTotal`** (les disponibles parmi les `total` qui correspondent
  aux filtres), comptés **dans la même requête** que `total` (`count(*) filter (where is_available)`), avec le même `where`
  que la page. L'en-tête affiche les deux ; ils suivent les filtres (pas de total global à part).
- **Pas de migration** : aucune colonne ni index ajouté. Si le catalogue grossit, un index sur
  `properties (is_online, deleted_at)` et la recherche en trigramme seront à envisager (non fait, à décider).

## La page

- **`page.tsx`** (Server Component) lit l'URL avec **`createLoader` de nuqs** (`loadCatalogSearchParams`), en tire la requête
  (`toCatalogQuery`) et **précharge la première page** (`prefetchInfiniteQuery`) ainsi que les types et catégories visibles
  (`prefetchQuery`), puis `HydrationBoundary` → `PropertiesPageClient`. Le HTML contient déjà les cartes (référencement,
  pas de squelette). Les parseurs (`CATALOG_SEARCH_PARAMS`) sont **les mêmes** côté serveur et navigateur, importés de
  `nuqs/server` (l'entrée `nuqs` porte `"use client"`) : la clé de cache calculée des deux côtés est identique.
- **Défilement infini** : `useInfiniteQuery` (`useFetchCatalogPropertyInfiniteCollection`, `keepPreviousData`) +
  `useInfiniteSentinel` (`hooks/`, réutilisé tel quel) posé sur le pied de liste. Pages de **12** (`CATALOG_PAGE_SIZE`) : 12 se
  divise par 1, 2, 3 et 4 colonnes, chaque page remplit donc des rangées entières.
- **Filtres** : appliqués à **« Valider »** (ou Entrée), jamais à la frappe ; l'URL change d'un coup (`history: "replace"`).
  `isAvailable` est lu en littéral `"true"` / `"false"` (`parseAsBoolean` lirait toute autre valeur comme `false`). Le
  brouillon du panneau se remet à l'URL quand elle change (`syncKey`, état réglé pendant le rendu), sans remonter le
  formulaire (le focus reste sur « Valider »).
- **Tri** : `CATALOG_SORTS` (Strategy : une entrée = un couple `orderBy` / `orderDirection`) : Plus récents (défaut, absent
  de l'URL), Plus anciens, Nom A→Z, Nom Z→A.
- **Champs partagés avec la Galerie** : `PropertyFiltersFields` + `PropertyFiltersSubmit`
  (`app/(public)/catalog/components/property-filters-fields.tsx`) et le brouillon `PropertyFiltersDraft`
  (`app/(public)/catalog/lib/property-filters.ts`). `GalleryFiltersBar` les utilise dans son menu, le panneau du catalogue
  les affiche avec leurs intitulés et ajoute « Trier par ». Textes communs : `CATALOG.filters`.
- **États** : squelettes aux dimensions des cartes (`PropertyGalleryCardSkeleton`, partagé avec la Galerie) au premier
  chargement et pendant la page suivante ; vide (catalogue vide, ou filtres sans résultat + « Effacer les filtres ») ; erreur
  (« Réessayer ») ; échec de la page suivante (les cartes restent, « Réessayer » dans le pied de liste).
- **Mouvement** : rien d'ajouté au-delà du parallax des cartes ; laissé à `animation-expert` (cf. le plan, §11).

## Tests

- `features/properties/tests/services.test.ts` (`catalogCollections`) : publique, projection sans champ sensible, filtres et
  tri convertis, `isOnline` ignoré, tri par prix refusé.
- `app/api/v1/(properties)/tests/properties-routes.test.ts` : `GET /properties/catalog`.
- `app/(public)/(catalog)/properties/tests/` : `properties-page.test.tsx` (rendu, URL lue à l'ouverture, « Valider »,
  infini, vide, erreur, préchargement serveur sans appel réseau), `catalog-properties-utils.test.ts` (URL de la Galerie, tri),
  `properties.e2e.ts`.
- La requête SQL a été jouée sur la base de dev (4 biens catalogués, totaux, tri, filtre) ; pas de test d'intégration
  automatique du repository.
