# Fiche publique d'un bien (`/properties/[id]`)

En place · 06/11/2026 (biens similaires branchés le 11/11/2026) · `features/properties/` (`catalogDetail`, `findCatalogDetail`), `features/property-photos/`
(`uncheckedList`), `app/api/v1/(properties)/property/[id]/catalog/` (et `…/similar/`), `app/(public)/(catalog)/properties/[id]/`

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
  `mapView !== null` (carte `GtaMap` interactive centrée sur le repère, légende tirée du repère par `findGtaAddress`, jamais de l'adresse libre), Biens
  similaires s'il y en a au moins un (sinon la section est **masquée**). Pas de section « Caractéristiques ».

## La page

- **`page.tsx`** lit la fiche par `loadCatalogProperty(id)` (`services/catalog-property.server.ts`), enveloppée dans **`cache`
  de React** : `generateMetadata` (titre = nom du bien, description = accroche) et la page partagent **une seule lecture par
  requête** (guide Next 16 « Metadata and OG images »). `null` (NotFound) → `notFound()` ; toute autre erreur remonte.
- **Préchargement** : la fiche est posée dans le cache (`setQueryData` sous `CATALOG_PROPERTY.detail(id)`, c'est la lecture
  déjà faite) et les biens similaires préchargés (`prefetchQuery` sous `SIMILAR_PROPERTIES.collection(id)`, lus par `PropertiesServicesImpl.catalogSimilar`), puis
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
- **Localisation** (11/11/2026) : la carte `GtaMap` est **centrée sur le repère** (`positions={[[x, y]]}` et `zoom`, **jamais
  `mapView.center`** : le centre enregistré est la vue de l'agent quand il a placé le repère, qui pouvait le laisser au bord
  du cadre, voire hors cadre) et **interactive** : glisser, boutons `+` / `−` / « Centrer sur le repère », pincement sur écran
  tactile, flèches du clavier. `wheelZoom="modifier"` : la molette ne zoome qu'avec Ctrl ou ⌘ (étiquette dès la largeur
  tablette), seule elle fait défiler la page. Elle est une zone nommée (`region`), plus une image. Vérifié dans le navigateur
  sur la base de dev : le bout du repère tombe à 0 px du centre, zoom par les boutons (3 ↔ 4), molette sans Ctrl sans effet,
  avec Ctrl zoom, glissement à la souris, « Centrer » ramène à 0 px. **Limite** : sur un écran tactile, un doigt posé sur la
  carte la déplace au lieu de faire défiler la page ; le reste de la page (au-dessus, au-dessous) défile normalement.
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

## Biens similaires (11/11/2026, branchés sur l'API réelle)

- **Lecture publique dédiée** : `PropertiesServicesImpl.catalogSimilar(id)` et sa route `GET /api/v1/property/[id]/catalog/similar`
  (ni session ni permission). Elle rend une **liste** (pas une page) de `CatalogProperty` — id, nom, état, couverture, **aucun
  prix** —, schéma `CatalogSimilarPropertiesSchema`.
- **Critère décidé par l'utilisateur** : les biens **en ligne** (même condition SQL « bien catalogué » : en ligne, non supprimé,
  avec une photo active) qui ont **la même catégorie ou le même type** que le bien, et **aucun autre critère** (ni prix, ni
  mode, ni secteur). Les biens **indisponibles** restent dans la liste (leur carte dit « Indisponible »). Un bien **sans type**
  ne cherche que par catégorie (`type_id = NULL` n'est jamais vrai : la condition n'est pas posée).
- **Jamais le bien lui-même, jamais de doublon** : `id <> bien courant` dans la requête, une seule requête sur une seule table
  (une ligne par bien) ; le front les écarte une seconde fois (`pickSimilarProperties`,
  `services/similar-properties.utils.ts`).
- **La route en rend 5, la fiche en montre 4** (`CATALOG_SIMILAR_LIMIT` / `SIMILAR_PROPERTIES_DISPLAYED`) : le cinquième est une
  réserve, il prend la place d'un bien que le front écarterait. **Section masquée** quand il ne reste aucun bien après ce
  filtre (pas de squelette ni d'erreur : une panne de lecture masque la section, la fiche s'affiche).
- **Mobile (jusqu'à `sm`) : un carousel de 3 cartes, swipable** (11/11/2026). La rangée est une liste `overflow-x-auto` aimantée
  en CSS (`snap-x snap-mandatory`, comme le rail de vignettes de la galerie ; pas Embla : un seul jeu de cartes dans le HTML,
  rien à hydrater, la 4ᵉ carte se masque par `max-sm:hidden`), qui sort des marges de la page jusqu'aux bords de l'écran
  (`-mx-4 px-4 scroll-px-4`). **Les cartes ont les dimensions de celles du catalogue `/properties`** (décision du 11/11/2026 :
  elles faisaient 85 % de la largeur sur une hauteur fixe de 400 px) : la moitié de la largeur moins la moitié de l'écart de
  12 px (`w-[calc((100%-0.75rem)/2)]`, `gap-3`), soit **173 × 221 px à 390 px d'écran**, et le **rapport 313:400**
  (`CARD_FRAME`, le gabarit commun du catalogue et de la Galerie de l'accueil, `app/(public)/catalog/lib/property-card-grid.ts`)
  au lieu de la hauteur fixe `h-100`, qui ne reprend que dès `xl`. Deux cartes tiennent dans la largeur, la 3ᵉ attend à droite.
  Dès `sm`, la grille de 4 cartes (2 colonnes, 3 dès `lg`, 4 dès `xl`), rien ne défile, avec le même gabarit.
  `SIMILAR_PROPERTIES_ON_MOBILE = 3`, `SIMILAR_PROPERTIES_VISIBLE_ON_MOBILE = 2`.
- **Deux flèches, des icônes seules** (`ArrowButton`, `ArrowLeft` / `ArrowRight`, noms accessibles « Bien précédent » /
  « Bien suivant » dans `CATALOG.property.similar`), à droite du titre, **mobile seulement** (`sm:hidden` : la grille ne
  défile pas) et **seulement avec les 3 cartes** : deux cartes remplissent la largeur, il n'y a rien à faire défiler. Elles font
  défiler d'**une carte** (`useScrollRail`, `hooks/use-scroll-rail.ts` : positions d'aimantation des cartes visibles ; la
  dernière position est le bout de la rangée, même si la carte n'a pas la place de s'y aligner : à 390 px, le bout est à
  185 px, la 3ᵉ carte étant à 370), s'éteignent au début et à la fin, suivent aussi le défilement au doigt, et défilent sans
  animation sous `prefers-reduced-motion`.
- **Ordre** : les plus proches d'abord (catégorie **et** type communs, avant un seul des deux), puis les plus récents, `id`
  départage ; la liste est stable d'une lecture à l'autre. Une catégorie ou un type peu fourni donne moins de 4 biens : la
  section les montre tous (pas de complément avec des biens sans rapport).
- **404** : le bien lui-même doit être catalogué (`findCatalogReference`), sinon la même `NotFound` « Bien introuvable. » que sa
  fiche (id mal formé sans lecture, inconnu, supprimé, hors ligne ou sans photo). Une liste vide est un `200 []`.
- **Repository** : `findCatalogReference(id)` (id, type, catégorie du bien catalogué) puis `findCatalogSimilar(reference, limit)`
  (une requête, `ne(id)`, `or(même catégorie, même type)`, tri par proximité) ; couvertures lues sans contrôle de droits
  (`uncheckedCoverUrls`), comme le catalogue.
- **Le mock a disparu** (`mocks/similar-properties.mock.ts`, `NEXT_PUBLIC_SIMILAR_PROPERTIES_MOCK_EMPTY`) : la page lit le
  service (`similar-properties.server.ts`) et la route (`similar-properties.api.ts`).
- **Vérifié sur la base de dev** (lecture seule, 4 biens catalogués) : ni le bien lui-même, ni doublon, toujours la catégorie ou
  le type en commun, que des biens en ligne, proximité décroissante. La limite de 5 n'y est pas atteinte (4 biens) : elle est
  couverte par les tests, pas par ce contrôle.

## Tests

- `features/properties/tests/services.test.ts` (`catalogDetail`) : publique, projection exacte sans champ sensible, prix selon le
  mode, sections `null`, la même `NotFound` pour inexistant / supprimé / hors ligne / sans photo, id mal formé sans lecture.
- `features/properties/tests/services.test.ts` (`catalogSimilar`) : publique, 5 au plus, la catégorie et le type du bien passés
  au repository, projection sans prix (indisponible gardé), liste vide sans lire de couverture, la même `NotFound` (bien non
  lisible, id mal formé sans lecture).
- `features/property-photos/tests/services.test.ts` (`uncheckedList`).
- `app/api/v1/(properties)/tests/properties-routes.test.ts` : `GET /property/[id]/catalog` (200, et 404 identique pour les cas
  introuvables) et `GET /property/[id]/catalog/similar` (200, `[]`, 404 identique).
- `app/(public)/(catalog)/properties/[id]/tests/similar-properties.utils.test.ts` : 4 sur 5, le bien courant et les doublons
  écartés, liste vide, 3 cartes sur mobile.
- `app/(public)/(catalog)/properties/[id]/tests/similar-properties.test.tsx` : les flèches (icônes seules, mobile seulement,
  absentes avec deux cartes ou moins), leur état au début et à la fin, le défilement d'une carte à la fois jusqu'au bout de la
  rangée (cartes du catalogue, puis de grandes cartes), la 4ᵉ carte masquée qui n'est pas une étape, le défilement au doigt,
  `prefers-reduced-motion` (la mise en page est simulée : jsdom ne la calcule pas). `property-page.test.tsx` : les classes du
  carousel (mobile), de la grille (dès `sm`) et le gabarit `CARD_FRAME` des cartes.
- `app/(public)/(catalog)/properties/[id]/tests/property-page.test.tsx` : rendu préchargé sans réseau, prix, sections présentes
  ou absentes, biens similaires (5 rendus, 4 montrés ; moins de 4 ; bien courant et doublon écartés ; aucun : section masquée ;
  lecture en échec : fiche seule), `notFound()` et titre générique, panne qui remonte, 404 à la relecture →
  « introuvable », galerie (rail, « +N », visionneuse).
- `property.e2e.ts` (build de prod, bureau et mobile) : fiche réelle, visionneuse, navbar, projection de la route, 404 + `noindex`
  + lien de retour pour un UUID inconnu et un id mal formé.
- Non couvert automatiquement : la requête SQL de `findCatalogSimilar` (contrôlée à la main sur la base de dev, cf. plus haut) et la règle SQL sur un bien réellement hors ligne / supprimé / sans photo (la condition est celle du
  catalogue, déjà jouée sur la base de dev) ; le partage de lecture par `cache` (sans effet hors d'un rendu serveur React).
