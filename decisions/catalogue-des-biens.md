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
- **Filtres** (popover, 11/11/2026) : la barre du catalogue (`CatalogFiltersPanel`) ne garde que **la recherche** d'une adresse
  et le bouton **« Filtres »** ; les quatre listes — type de bien, catégorie, disponibilité, « Trier par » — sont dans un
  **popover** (`CatalogFiltersPopover`, même mécanique que le menu « Filtres » de la Galerie) avec **« Réinitialiser »** et
  **« Appliquer »** (le seul bouton or, ex-« Valider »). Les filtres s'appliquent à « Appliquer » **ou à Entrée dans la
  recherche**, jamais à la frappe ; l'URL change d'un coup (`history: "replace"`). « Réinitialiser » remet les quatre listes à
  leur défaut **dans le brouillon seulement** (la recherche reste) : il faut ensuite « Appliquer » ; il est éteint quand rien
  n'est à remettre. **Refermer sans appliquer** (Échap, clic à côté, le bouton) abandonne les choix des listes : le popover
  rouvre sur ce qui est appliqué (`onDismiss`), la recherche saisie reste. Le bouton affiche, sur une pastille or, le nombre de
  listes **appliquées** qui ne sont pas à leur défaut (`countCatalogSelectorFilters`, nom accessible « Filtres, 2 actifs ») :
  les filtres sont cachés, il faut voir qu'il y en a. Les boutons du popover sont de simples `button` (le popover est dans un
  portail, hors du formulaire de la barre). La Galerie de l'accueil ne change pas. `isAvailable` est lu en littéral
  `"true"` / `"false"` (`parseAsBoolean` lirait toute autre valeur comme `false`). Le brouillon du panneau se remet à l'URL
  quand elle change (`syncKey`, état réglé pendant le rendu), sans remonter le formulaire.
- **Tri** : `CATALOG_SORTS` (Strategy : une entrée = un couple `orderBy` / `orderDirection`) : Plus récents (défaut, absent
  de l'URL), Plus anciens, Nom A→Z, Nom Z→A.
- **Champs partagés avec la Galerie** : `PropertyFiltersFields` (= `PropertySearchFilter` + `PropertySelectFilters`) et
  `PropertyFiltersSubmit` (`app/(public)/catalog/components/property-filters-fields.tsx`, qui prend `label`, `type` et
  `onClick` pour le « Appliquer » du popover) et le brouillon `PropertyFiltersDraft`
  (`app/(public)/catalog/lib/property-filters.ts`). `GalleryFiltersBar` les utilise tous dans son menu ; le catalogue pose
  `PropertySearchFilter` dans sa barre et `PropertySelectFilters` (avec leurs intitulés) dans son popover, et ajoute
  « Trier par ». Textes communs : `CATALOG.filters` ; ceux du popover : `CATALOG.properties.filters`.
- **Grille** (11/11/2026) : **deux colonnes sous `sm`** (écart 12 px, 20 px dès `sm`), **trois de `sm` à `xl`**, **quatre dès `xl`**
  (313 px à 1440). **La Galerie de l'accueil a la même grille** : `CARD_GRID`, `CARD_FRAME` et `CARD_SIZES` sont dans
  `app/(public)/catalog/lib/property-card-grid.ts`, un seul endroit pour les deux. Une carte de ~173 px à 390 de large : le
  nom, déjà en `truncate`, se coupe par des points de suspension (« BB C3 Noir et Bla… »). La rangée de squelettes suit
  (`CELLS` : deux cases sous `sm`, trois dès `sm`, quatre dès `xl`) et la photo déclare sa largeur réelle à `next/image`
  (`sizes` de `PropertyGalleryCard`, réglé par `CARD_SIZES`), sinon le navigateur chargerait des images pour une carte pleine
  largeur. **Sous `xl`**, la carte et son squelette gardent **le rapport du grand écran** (313 × 400, `CARD_FRAME` :
  `aspect-313/400`, ~173 × 221 px à 390, ~182 × 232 à 640, ~382 × 488 à 1279) au lieu de la hauteur fixe de 400 px, qui les
  étirait en colonne étroite ; **dès `xl`, la hauteur fixe de 400 px reprend** (la règle grand écran, inchangée). La grille des
  « Biens similaires » de la fiche ne change pas (une colonne sur mobile).
- **États** : squelettes aux dimensions des cartes (`PropertyGalleryCardSkeleton`, partagé avec la Galerie) au premier
  chargement et pendant la page suivante ; vide (catalogue vide, ou filtres sans résultat + « Effacer les filtres ») ; erreur
  (« Réessayer ») ; échec de la page suivante (les cartes restent, « Réessayer » dans le pied de liste).
- **Mouvement** : voir la section suivante.

## Mouvement

En place · 06/11/2026 · partagé avec `/decorators` depuis le même jour, dans `app/(public)/catalog/` :
`components/catalog-motion.module.css` (amplitudes, durées, réduction de mouvement), `lib/catalog-entrance.ts` (calendrier,
décalages), `components/catalog-entrance-grid.tsx` et `catalog-entrance-item.tsx` (ex-`card/catalog-property-card.tsx`),
`hooks/use-entrance-observer.ts`, `hooks/use-change-version.ts`. Testé par `properties/tests/catalog-motion.test.tsx`.
`/decorators` suit le même calendrier (son panneau de recherche et de tri à `panel`, ses cartes à `cards`, 0,48 s) ; cf.
`decorateurs.md`, « Mouvement ». Le cadre du panneau (`CatalogPanel`) et les classes de champ (`filter-field.tsx`) sont
partagés avec lui. Le module CSS n'a pas changé.

**Outil : des animations CSS, pas Motion.** L'en-tête, le panneau et la première page de cartes sont dans le HTML du
serveur (préchargement). Une entrée Motion (`Reveal` / `RevealItem`, comme l'accueil) y écrit `opacity: 0` en ligne et
ne le lève qu'après l'hydratation : la page resterait vide le temps du JavaScript (`VISIBLE_WITHOUT_JS` ne couvre que le
cas « sans JavaScript du tout »). Une `@keyframes` démarre au premier affichage, avec ou sans JavaScript, et l'hydratation
ne la touche pas : aucun « visible → caché → visible ». Le HTML servi ne contient aucun `opacity: 0`. Une seule mécanique
sert aussi aux cartes ajoutées ensuite, et rien ne tourne en JavaScript image par image. Seuls `opacity` et `transform`
bougent, avec un remplissage `backwards` : une fois l'entrée finie, l'élément revient à ses propres styles et rien ne
reste sur la couche (pas de `will-change`).

Partagé avec l'accueil : la courbe (`EASE_OUT`, expo out, `cubic-bezier(0.22, 1, 0.36, 1)`), le principe de la cascade dans
l'ordre de lecture et l'amplitude des en-têtes (`SectionHeader` : 10 / 20 px), celle des cartes (Galerie : 24 px + recul).
Le parallax des photos (`ParallaxPhoto`) n'est pas touché : l'entrée anime le `li`, le parallax un calque plus bas.

| Zone | Ce qui bouge | Valeurs |
|---|---|---|
| En-tête | cascade : eyebrow (0 s), « Tous nos » (0,1), « Biens » (0,2), compteur (0,3) ; fondu + montée | 10 / 20 / 20 / 14 px, 0,8 s |
| Panneau de filtres | à la suite (0,38 s) | 14 px, 0,8 s |
| Cartes du premier affichage | à la suite (0,48 s + rang × 0,06 s, **borné à 0,24 s**) ; fondu, montée, léger recul | 24 px, échelle 0,96 → 1, 0,7 s |
| Cartes ajoutées (page suivante, nouveaux résultats) | attendent d'être à l'écran (haut sous 92 % de la hauteur), puis entrent par lots : rang dans le lot × 0,06 s, borné à 0,24 s, chaque lot repart de zéro | idem |
| Changement de filtres / tri | pendant le chargement, la grille passe à 45 % d'opacité en 0,3 s, **après 0,15 s** (une réponse rapide ne clignote pas) ; à l'arrivée des résultats, la grille est remontée et ses cartes entrent comme des cartes ajoutées | — |
| Compteur | quand les totaux changent, le nombre monte en fondu, « dont N disponibles » fond 0,08 s après | 8 px, 0,45 s / 0,35 s |
| Pied de liste | chaque nouveau texte entre en fondu (pas le premier) | 0,35 s |
| Rangée de squelettes | entre en fondu ; elle part d'un coup, remplacée par des cartes de la même taille qui entrent | 0,35 s |
| Vide / erreur | fondu + montée | 8 px, 0,5 s |

- **Une carte n'entre qu'une fois** : son mode (`page` ou `view`) est fixé à son montage, sa clé est l'id de l'élément. Ni un
  re-rendu, ni une relecture, ni une page ajoutée ne la rejoue. Une rangée de quatre est en place à l'œil en ~0,5 s.
- **Un seul `IntersectionObserver`** pour toute la grille (`useEntranceObserver`), créé à la première inscription, coupé
  au démontage. Il ne fait aucune lecture de mise en page, et une carte s'en retire dès son entrée. Une carte hors écran
  reste en attente : rien ne s'anime hors de la vue (sauf les cartes de la première page à l'ouverture, au plus 12
  `opacity` / `transform` composités : une animation CSS ne peut pas savoir avant le JavaScript ce qui est à l'écran).
- **Nouveaux résultats** : la grille n'est remontée (`key`) que lorsque les données des **nouveaux** filtres sont là
  (`resultsKey` changé et `isRefetching` faux) : pendant le chargement, ce sont les cartes d'avant, atténuées.
- **Volontairement immobile** : pas de recul (`scale`) de la grille pendant le chargement (des dizaines de cartes au
  panneau flouté à redessiner à chaque image) ; pas de chiffres qui défilent au compteur ; pas de sortie animée des
  cartes ni des squelettes (`AnimatePresence` sur des dizaines de nœuds) ; aucune animation au survol de plus que
  l'existant.
- **Tactile ou petit écran** (`pointer: coarse` ou moins de 640 px) : moitié moins de course, pas de recul, durées
  0,5–0,6 s.
- **Mouvement réduit** : plus de glissement, d'échelle ni de cascade. Il reste un fondu de 0,2 s, sans délai. Les cartes
  ajoutées attendent toujours l'écran (fondu à l'arrivée), et l'atténuation de la grille reste (raccourcie à 0,15 s).
- **Accessibilité** : le texte est dans le DOM dès le premier instant (seule l'opacité bouge). Une carte en attente
  atteinte au clavier redevient opaque tout de suite (`:focus-within`). Le compteur n'a toujours pas de région vivante et
  le pied de liste garde son `status` : le nouveau texte est annoncé une fois, comme avant.
- **Mesuré** (build de production, 06/11/2026) : CLS 0 au chargement (1440 et 390), une seule frame longue (59 ms,
  l'hydratation), aucune erreur d'hydratation. Les décalages relevés pendant le défilement infini (≈ 0,02 par page) viennent
  du pied de liste, poussé par la rangée de squelettes quand il est à l'écran. C'est la mise en page du défilement infini,
  pas le mouvement.

**Nom trop long** (11/11/2026) : le nom d'une carte de bien défile au lieu d'être coupé net (`OverflowText`, en boucle sur
écran tactile, au survol ou au focus de la carte avec une souris, jamais en mouvement réduit) — cf. `texte-defilant.md`.

## Tests

- `features/properties/tests/services.test.ts` (`catalogCollections`) : publique, projection sans champ sensible, filtres et
  tri convertis, `isOnline` ignoré, tri par prix refusé.
- `app/api/v1/(properties)/tests/properties-routes.test.ts` : `GET /properties/catalog`.
- `app/(public)/(catalog)/properties/tests/` : `properties-page.test.tsx` (rendu, URL lue à l'ouverture, « Appliquer », « Réinitialiser », fermeture sans appliquer,
  infini, vide, erreur, préchargement serveur sans appel réseau), `catalog-properties-utils.test.ts` (URL de la Galerie, tri),
  `catalog-motion.test.tsx` (décalage borné, un seul observateur, une carte n'entre qu'une fois, seules les nouvelles attendent),
  `properties.e2e.ts`.
- La requête SQL a été jouée sur la base de dev (4 biens catalogués, totaux, tri, filtre) ; pas de test d'intégration
  automatique du repository.
