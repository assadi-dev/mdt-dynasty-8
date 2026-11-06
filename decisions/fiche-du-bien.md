# Fiche publique d'un bien (`/properties/[id]`)

En place · 06/11/2026 · `features/properties/` (`catalogDetail`, `findCatalogDetail`), `features/property-photos/`
(`uncheckedList`), `app/api/v1/(properties)/property/[id]/catalog/`, `app/(public)/(catalog)/properties/[id]/`

Plan et maquette : [maquette/decisions/fiche-bien-catalogue.md](../maquette/decisions/fiche-bien-catalogue.md) (frame `HJoQI`,
note `UxMBC`). Prolonge [catalogue-des-biens.md](catalogue-des-biens.md).

## Décision

- **Une lecture dédiée, pas une lecture générique** : `PropertiesServicesImpl.catalogDetail(id)`, **publique** (ni session ni
  permission, comme `catalogCollections`), et sa route `GET /api/v1/property/[id]/catalog` (sous-route de l'élément, sans
  conflit avec `GET /property/[id]`, la fiche du back-office sous `property:read`). Le handler ne valide rien
  (`handleApiError`).
- **Projection publique** `CatalogPropertyDetail` (`dto/schema.ts`, schéma réutilisé par le front) : `id`, `name`, `tagline`,
  `description` (`null` si vide), `status` (`available` / `unavailable`), `typeName` et `categoryName` (`null` quand le type ou
  la catégorie sont masqués ou supprimés), `photos` (`{ id, url }` dans l'ordre, la première est la couverture), `mapView`
  (`null` sans repère), `prices` (`{ rental, sale }`, un prix que le mode ne comprend pas est `null`, jamais le 0 de la base).
  **Ajoutés le 06/11/2026** pour coller à la maquette (en-tête et « Résumé du bien », relevés sur les captures de l'utilisateur,
  Pencil étant coupé) : `address` (`null` si vide, la page écrit alors « Adresse non renseignée ») et `storage`
  (`{ type, capacity }`, la capacité seulement avec un coffre), puis `isFurnished`. Ils remplacent la règle de départ, qui excluait
  l'adresse et le coffre.
- **Pastilles sous les prix** (`PropertyAttributes`) : une pastille n'existe que si son information existe (décision de
  l'utilisateur) — « Meublé » pour un bien meublé, le coffre avec sa capacité ou « sur demande ». Ni « Non meublé » ni la pastille
  « Pas de coffre » de la maquette, que le « Résumé du bien » indique déjà.
  **Jamais** : les autres caractéristiques (section exclue de la fiche), le mode de commercialisation, `isOnline`, les dates,
  le nom du fichier d'une photo, rien du back-office.
- **`tagline`, `typeName`, `categoryName`** ne sont plus affichés (absents de l'en-tête de la maquette). `tagline` sert encore à
  la description de l'onglet ; les deux autres restent dans la projection tant que le reste de la maquette n'est pas relu.
- **« Contacter l'agence »** : le bouton de la maquette n'est pas repris dans le « Résumé du bien » (décision de l'utilisateur,
  06/11/2026).
- **Règle d'accès = la règle « bien catalogué »** du catalogue, **la même condition SQL** (`catalogued` dans
  `repositories/read.ts`, qui reprend `hasActivePropertyPhoto` de `database/drizzle/utils/property-photos.ts`) : en ligne, non
  supprimé, avec au moins une photo active. Les photos se lisent ensuite **sans contrôle** (`PropertyPhotosServicesImpl.uncheckedList`,
  ajoutée pour cela, sur le modèle de `uncheckedCoverUrls`) : le bien vient d'être vérifié.
- **404 indiscernable** : un id qui n'est pas un UUID (`z.guid()`, refusé **sans lecture**), un id inconnu, un bien supprimé,
  hors ligne ou sans photo active donnent **la même** `NotFound` « Bien introuvable. » (pas de 400 pour un id mal formé :
  l'adresse d'une fiche inexistante est une page introuvable). Même réponse de la route (`{ message }`, 404), même page.
- **Sections décidées par les données, côté serveur** : Description si `description !== null`, Localisation si
  `mapView !== null` (carte `GtaMap` figée, légende tirée du repère par `findGtaAddress`, jamais de l'adresse libre), Biens
  similaires s'il y en a au moins un. Pas de section « Caractéristiques ».

## La page

- **`page.tsx`** lit la fiche par `loadCatalogProperty(id)` (`services/catalog-property.server.ts`), enveloppée dans **`cache`
  de React** : `generateMetadata` (titre = nom du bien, description = accroche) et la page partagent **une seule lecture par
  requête** (guide Next 16 « Metadata and OG images »). `null` (NotFound) → `notFound()` ; toute autre erreur remonte.
- **Préchargement** : la fiche est posée dans le cache (`setQueryData` sous `CATALOG_PROPERTY.detail(id)`, c'est la lecture
  déjà faite) et les biens similaires préchargés (`prefetchQuery` sous `SIMILAR_PROPERTIES.collection(id)`), puis
  `HydrationBoundary` → `PropertyPageClient`. Le HTML contient la fiche et, s'il y en a, la section des biens similaires.
- **Hooks** : `useFetchCatalogProperty(id)` (aucun nouvel essai sur `NotFound`), `useFetchSimilarProperties(id)`,
  `useGtaAddress([x, y])` (légende, `staleTime: Infinity`), `usePhotoViewer` (photo affichée, ouverture de la visionneuse).
- **Bien retiré pendant la visite** : la relecture répond 404, `PropertyPageClient` affiche alors `PropertyNotFound` (même
  contenu que `not-found.tsx`, détection par `instanceof NotFound`), pas « Réessayer ».
- **Galerie** : photo principale (bouton qui ouvre la visionneuse) + rail de 5 vignettes (vertical à droite dès `md`,
  horizontal dessous sur mobile, avec défilement aimanté) ; au-delà de 5 photos, la 5ᵉ vignette porte « +N » (N = total − 4) et
  ouvre la visionneuse ; un bien à une photo n'a pas de rail. Visionneuse : **`PhotoSlider` de `react-photo-view`** (variante
  contrôlée de la lib : `images`, `visible` / `onClose`, `index` / `onIndexChange`), plutôt que `PhotoProvider` / `PhotoView`,
  qui ne connaissent que les photos rendues dans la page (le rail n'en montre que 5). Chargée en `dynamic` à la première
  ouverture ; le focus revient à la photo principale à la fermeture (`afterClose`).
- **Mouvement** : rien d'ajouté ; attributs posés pour `animation-expert` (`data-catalog-header`, `-prices`, `-gallery`, `-photo`,
  `-thumb`, `-section`, `-heading`, `-card`, `-not-found`).

## « Introuvable » : statut 404 vérifié, HTML rendu par le navigateur

- Vérifié sur le build de prod (`curl -i`) : `/properties/<uuid inconnu>` et `/properties/pas-un-uuid` répondent **`404 Not
  Found`**, avec `<meta name="robots" content="noindex">` et le titre « Dynasty 8 - Fiche du bien ». La lecture a lieu avant tout
  flux (pas de `loading.tsx` ni de `Suspense` au-dessus) : le statut n'est pas figé à 200.
- `not-found.tsx` exporte son propre `generateMetadata` (le libellé générique du registre) : quand la page appelle `notFound()`,
  Next résout les métadonnées de la frontière, pas celles de la page.
- **Comportement de Next 16.4** : pour un `notFound()` de segment, le HTML du serveur est une coquille vide
  (`<html id="__next_error__">`) accompagnée du flux RSC de la page « introuvable », que le navigateur affiche (vérifié en e2e,
  bureau et mobile). Sans JavaScript, la page est vide (le statut et `noindex` restent justes). Une page 404 « en HTML » demanderait
  de vérifier l'id dans `proxy.ts` (une lecture en base à chaque requête) : non fait.

## Biens similaires : mockés

- `mocks/similar-properties.mock.ts` (forme `CatalogProperty`, celle de `PropertyGalleryCard`, photos de `public/mocks/properties/`),
  importé **uniquement** par `services/similar-properties.api.ts`. Il exclut le bien courant, en rend 4 au plus, lève `NotFound`
  pour un id vide, et rend une liste vide pour `MOCK_IDS_WITHOUT_SIMILAR` ou avec `NEXT_PUBLIC_SIMILAR_PROPERTIES_MOCK_EMPTY=true`.
- **Limite connue** : leurs ids sont fictifs, leurs cartes mènent à la page « introuvable ». Même chose pour les cartes de la Galerie
  mockée de l'accueil (`gallery-villa-aurore`…).
- **Bascule** (décrite en tête de `similar-properties.api.ts`) : `PropertiesServicesImpl.catalogSimilar(id)` publique — critère
  proposé, **à valider** : même catégorie, biens catalogués, bien courant exclu, 4 au plus — et sa route
  `GET /api/v1/property/[id]/catalog/similar` ; puis `fetch` dans `similar-properties.api.ts`, le service dans
  `similar-properties.server.ts`, et suppression du mock.

## Tests

- `features/properties/tests/services.test.ts` (`catalogDetail`) : publique, projection exacte sans champ sensible, prix selon le
  mode, sections `null`, la même `NotFound` pour inexistant / supprimé / hors ligne / sans photo, id mal formé sans lecture.
- `features/property-photos/tests/services.test.ts` (`uncheckedList`).
- `app/api/v1/(properties)/tests/properties-routes.test.ts` : `GET /property/[id]/catalog` (200, et 404 identique pour les cas
  introuvables).
- `app/(public)/(catalog)/properties/[id]/tests/property-page.test.tsx` : rendu préchargé sans réseau, prix, sections présentes
  ou absentes, biens similaires présents / absents, `notFound()` et titre générique, panne qui remonte, 404 à la relecture →
  « introuvable », galerie (rail, « +N », visionneuse).
- `property.e2e.ts` (build de prod, bureau et mobile) : fiche réelle, visionneuse, navbar, projection de la route, 404 + `noindex`
  + lien de retour pour un UUID inconnu et un id mal formé.
- Non couvert automatiquement : la règle SQL sur un bien réellement hors ligne / supprimé / sans photo (la condition est celle du
  catalogue, déjà jouée sur la base de dev) ; le partage de lecture par `cache` (sans effet hors d'un rendu serveur React).
