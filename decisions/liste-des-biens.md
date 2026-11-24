# Liste des biens (`/properties`)

Vue tableau (barre d'outils, filtres, cellules, actions groupées, menu « Colonnes ») et vue cartes en place (23/10/2026) ; liste allégée à faire · `app/(private)/(gestions)/(agence)/properties/`

Maquette : `maquette/decisions/bo-biens.md` (frames `ohrcM` tableau, `R5PJu` filtres, `RVr89` colonnes, `dx49z` cartes).

## Décision

La page est le **`DataTable` partagé** (mode serveur, état dans l'URL, `convention-requetes.md` §6), branché sur
`GET /api/v1/properties`. La barre d'outils suit la maquette, de gauche à droite :

| Contrôle               | Où                                                                      | Remarque                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Recherche (400 px)     | `search` de `DataTable` (nouvelle option `className`)                   | nom, accroche, adresse ; temporisée 300 ms                                                                      |
| Sélecteur de vue       | `filters` de `DataTable`, `components/table/properties-view-toggle.tsx` | tableau actif ; **le bouton cartes est désactivé** (« bientôt disponible ») tant que la vue cartes n'existe pas |
| « Filtres »            | `filters`, `components/table/properties-filters.tsx`                    | panneau de 320 px (Popover) à cinq listes                                                                       |
| « Colonnes »           | menu partagé de `DataTable`                                             | « Adresse » masquée au premier affichage, « Bien » verrouillée                                                  |
| « Ajouter » (or plein) | `toolbar`, un **lien** vers l'éditeur                                   | texte « Ajouter » (maquette), nom accessible « Ajouter un bien »                                                |

### Le panneau « Filtres »

Cinq listes, une par filtre de `listPropertiesSchema`, dans l'URL sous les noms du DTO :
`typeId`, `categoryId`, `commercialMode`, `isAvailable`, `isOnline`. « Type » et « Catégorie » lisent l'API
(`usePropertyOptions`, déjà utilisé par le formulaire), pas une liste écrite dans la page.

- **Les listes éditent un brouillon.** « Appliquer » l'envoie dans l'URL (retour en page 1, vide la sélection) et ferme
  le panneau ; fermer par la croix, Échap ou un clic à côté **abandonne** le brouillon. Le panneau se remonte à chaque
  ouverture : il repart toujours des filtres de l'URL.
- **« Réinitialiser » vide le brouillon, sans l'appliquer** (le panneau reste ouvert, les cinq listes repassent à
  « Tous… »). Il faut ensuite « Appliquer ». _Choix à confirmer_ : la maquette ne dit pas si « Réinitialiser » applique.
- Une valeur choisie s'affiche en or (`R5PJu`, « Hors ligne »).
- Le bouton ouvert (Filtres, Colonnes) prend fond et contour or : `data-popup-open:` dans le gabarit partagé de
  « Colonnes » (`data-table-columns-menu.tsx`), donc aussi sur la page Employés.
- **Pastille de filtres actifs** (ajoutée le 23/10/2026 à la demande, **non dessinée dans Biens** : reprise du bouton
  « Filtres » de Locations - Ventes, `hpXHz` / `r6Cie3`). Quand au moins une liste n'est pas sur « Tous… » (la
  recherche ne compte pas), le bouton prend le fond or léger, le texte or et une pastille de 18 px portant le nombre ;
  ouvert, il garde le texte crème de `R5PJu`. Les technologies d'assistance lisent « Filtres, 2 filtres actifs » (la
  pastille est `aria-hidden`). Un brouillon n'est pas un filtre : la pastille attend « Appliquer ». Pas de rangée de
  puces « Filtres actifs » (Locations - Ventes en a une) : une liste vide sous filtre dit « Aucun bien ne correspond »
  avec « Effacer la recherche et les filtres ».

### Le tableau

Colonnes de la maquette, dans son ordre : Bien (`name`, triable, verrouillée), Adresse (masquée), Type, Catégorie, Loyer
(`rentalPrice`, triable), Prix de vente (`salePrice`, triable), Disponible, En ligne, puis le menu « ⋮ ». Lignes de 68 px
(`rowClassName` de `DataTable`), 10 par page puis 25 et 50 ; tri par défaut : les derniers ajoutés d'abord (`createdAt`,
aucune colonne ne le porte).

- **Bien** : la vignette de couverture (60 × 42, la première photo, atténuée à 45 % hors ligne) et le nom.
- **Catégorie** : une pastille (obligatoire depuis le 05/11/2026) ; **Type** : « — » sans type (facultatif). Type et catégorie sont des **ids** dans la réponse de la liste : la
  page les traduit avec les listes de choix déjà chargées pour les filtres (`usePropertyOptions`, dont les listes sont
  maintenant des références stables : sinon les colonnes seraient reconstruites à chaque rendu et les cellules
  interactives perdraient leur focus).
- **Prix** : « $4 500 » ; un prix à 0 (le mode ne le comprend pas) s'écrit « — ».
- **Disponible / En ligne** : des interrupteurs de 34 × 20 (`PropertyToggle`, `components/property-toggle.tsx`). Un clic
  envoie `PATCH /property/[id]` avec ce seul champ (mutation `toggle`). Pendant la requête l'interrupteur montre la valeur
  demandée ; le bien rendu remplace celui des pages en cache avant leur rechargement (pas de rebascule) ; si l'API refuse
  (409 : mettre en ligne un bien sans photo), l'interrupteur revient à la valeur du bien et le toast donne la raison. Une
  bulle, au survol et au focus clavier, dit l'état puis l'action (`PROPERTY.toggle`) ; sans `property:update`
  l'interrupteur est grisé et la bulle ne garde que l'état. Un interrupteur qui sort le bien du filtre en cours le fait
  quitter la liste au rechargement.
- **Menu « ⋮ »** : « Modifier » (ouvre l'éditeur `/properties/editor/[id]`), puis « Supprimer » **toujours en dernier**, qui
  ouvre la confirmation ; une action refusée est omise, sans aucun droit la colonne n'existe pas.
- **Sélection** (`property:update` ou `property:delete`) : cases et barre flottante « N sélectionnés ». Les actions, dans
  l'ordre, chacune **seulement si elle change quelque chose** parmi les biens cochés : « Rendre disponible » (s'il y en a un
  d'indisponible), « Rendre indisponible », « Rendre visible » (mise en ligne, s'il y en a un hors ligne), « Masquer »
  (retrait du catalogue), puis « Supprimer » **toujours en dernier**. Demandées le 23/10/2026 ; « Masquer » complète
  « Rendre visible » (sans lui, une mise en ligne de masse ne se défait pas en masse).
  - Les quatre actions d'état **s'exécutent tout de suite** (rien de destructif, pas de confirmation) et n'envoient que les
    biens qu'elles changent ; la barre reste et ses boutons sont désactivés pendant la requête. La sélection se vide quand
    **tout** est passé ; sur un échec, même partiel, elle reste pour un nouvel essai.
  - Routes : `POST /api/v1/properties/available { ids, isAvailable }` et `POST /api/v1/properties/online { ids, isOnline }`
    (permission `property:update`, `features/properties` : `setAvailableMany`, `setOnlineMany`). Même contrat que la
    suppression multiple : **200** et `{ success, fail }`, jamais d'erreur pour un échec sur un élément. « Rendre
    disponible » est une seule requête SQL. « Rendre visible » lit les photos de toute la sélection en une fois : un bien
    **hors ligne et sans photo** est refusé avec la même raison que `PATCH` (« Ajoutez au moins une photo avant de mettre
    le bien en ligne. »), les autres passent ; un bien déjà en ligne reste un succès, photo ou non. Tout réussi : toast de
    réussite ; rien de réussi : erreur avec les raisons ; entre les deux : avertissement avec les raisons.
  - **Une seule fenêtre de suppression** (`DeletePropertiesModal`, une liste de biens) sert la ligne, la sélection et
    l'éditeur ; un bien passe par `DELETE /property/[id]`, plusieurs par `DELETE /properties` (`removeMany`).

Un premier clic sur « Loyer » ou « Prix de vente » trie **du plus haut au plus bas** (comportement de TanStack Table pour
une colonne de nombres) ; un second inverse.

### La vue cartes (`?vue=cartes`)

Maquette `dx49z`. Le sélecteur de vue écrit `?vue=cartes` (nuqs, `useQueryState`) ; **le tableau est la vue par défaut et
n'écrit rien**. `PropertiesPageClient` n'est plus que ce choix : `PropertiesTableView` ou `PropertiesCardView`, chacune
lit ses données et dessine sa barre d'outils. **Recherche et filtres vivent dans l'URL sous les mêmes noms** : changer de
vue les garde (la page, la taille de page et le tri du tableau restent dans l'URL sans effet sur les cartes).

- **Barre d'outils** : recherche (400 px), sélecteur de vue, « Filtres », « Ajouter ». **Pas de « Colonnes »**, pas de
  cases ni de barre de sélection, pas de menu de tri : aucun n'est dessiné (les cartes se trient par les derniers ajoutés).
- **La carte** (`components/card/property-card.tsx`, ≈ 270 × 309 px, quatre par ligne dès `xl`, 3, 2 puis 1) : la photo de
  couverture de 160 px (l'image de secours sans photo), la pastille d'état en haut à gauche, le « ⋮ » rond en haut à droite
  (le même menu que le tableau : Modifier, puis Supprimer en dernier, `DataTableRowActions` avec `triggerClassName`) ; le
  nom, « Type · Catégorie · Quartier » (`toSector(address)` ; le type et le quartier, facultatifs, manquent de la ligne quand le bien n'en a pas) ; LOYER et PRIX DE VENTE (« — »
  quand le mode ne les comprend pas) ; sous un filet, « Disponible » et « En ligne » avec **les mêmes interrupteurs que
  le tableau** (`PropertyToggle` : bulle, bascule optimiste, refus 409 avec sa raison).
- **La pastille d'état** (`property-status-badge.tsx`) : **un seul état, par priorité** : « Hors ligne » (point `lux-muted`,
  et la photo est assombrie d'un voile `lux-ink/65`), puis « Indisponible » (point `lux-alert`), puis « En ligne » (point or).
- **Défilement infini, sans pagination** : `useInfiniteQuery` sur la même route `GET /api/v1/properties` (`PROPERTIES.
collectionInfinite`, sous le préfixe `collection` : une mutation la recharge comme le tableau), **12 cartes par page**
  (trois rangées). Un repère sous la grille (`useInfiniteSentinel`, `IntersectionObserver`, marge de 400 px : la page suivante
  part avant d'être vue) charge la suivante pendant qu'une rangée de quatre cartes squelettes s'affiche. Dessous
  « 12 sur 41 biens chargés » avec l'indicateur tant qu'il reste des pages, puis « 41 biens » quand tout est là.
  `fetchNextPage({ cancelRefetch: false })` : une page déjà demandée n'est pas redemandée si le repère se redéclenche. Un
  échec de la page suivante **garde les cartes** et propose « Réessayer » sous la grille ; un échec du premier chargement
  montre l'erreur de liste avec « Réessayer ». Pendant un rechargement (recherche, filtre, modification) les cartes restent,
  atténuées. Au premier chargement : deux rangées de squelettes.
- Basculer un interrupteur remplace le bien dans les pages en cache (`replaceCachedProperty` gère `{ items }` et
  `{ pages: [{ items }] }`) avant le rechargement.
- Jsdom n'a pas `IntersectionObserver` : `vitest.setup.ts` en pose un qui ne voit rien, et `properties-cards.test.tsx`
  le remplace par un observateur qu'il déclenche (`reachBottom`).

### Image de secours

Un bien sans photo, ou dont la photo ne se charge pas (session expirée, fichier retiré), montre
`public/images/property-fallback.webp` (`PROPERTY_FALLBACK_IMAGE`, `constants/property.ts`) à la place : une villa en
traits d'or sur fond quasi noir, aux couleurs de l'app (`lux-gold` sur `lux-ink`), centrée avec de la marge pour supporter
le recadrage en vignette (60 × 42) comme en couverture de carte (160 px). `PropertyCover` retient l'**adresse** qui a
échoué (pas un simple « échec ») : une nouvelle adresse, après rechargement de la liste, est de nouveau essayée ; si le
secours manque lui aussi, rien ne boucle. **Non dessinée dans la maquette** (ajout à la demande, 23/10/2026).

Générée avec OpenArt (GPT Image 2, `text2image`, 3:2, 1k, 40 crédits), puis réduite à 720 × 480 et convertie en WebP
(6,5 Ko). Prompt : « Minimalist luxury placeholder illustration for a real-estate management app: one modern villa drawn
as fine, elegant gold line art (warm gold #C9A24B) with a soft subtle glow, centered on a deep warm near-black background
(#0B0908) with a very subtle dark-brown vignette. Flat, clean, symmetrical composition with generous empty space around
the house […] No text, no letters, no people, no photorealism, no clutter, no watermark. » Pour la refaire, repartir de ce
prompt (et du `historyId` `GR8TMIBhTBn5yp49ts0U` côté OpenArt).

## Liste de choix des biens (`GET /api/v1/property-options`)

Route dédiée aux formulaires qui choisissent un bien (la fenêtre « Ajouter » de Locations - Ventes) : les biens **en ligne**, groupés par
type de propriété (dans l'ordre d'affichage des types), sans pagination, avec le mode, les deux prix, la disponibilité et l'adresse de la
couverture (`/api/v1/media?key=`). Elle n'est pas la liste de cette page : `property:read`, pas de filtre ni de tri choisi, biens par ordre de création. Détail : `decisions/formulaire-locations-ventes.md`.

## Pourquoi

- Le `DataTable` porte déjà recherche, tri, colonnes, pagination et état d'URL : seul ce que la maquette a de propre
  (sélecteur de vue, panneau de filtres) est écrit pour la page. Le panneau est un seul bouton à cinq listes (et non les
  filtres à plat d'Employés) parce que c'est ce que la maquette dessine ; il vit dans la page, pas dans `shared/`, tant
  qu'aucune autre liste n'en veut un.
- Brouillon puis « Appliquer » : c'est le sens du pied « Réinitialiser / Appliquer » de la maquette, et cela évite une
  requête à chaque liste changée.
- Bouton cartes désactivé plutôt que branché sur une vue vide : pas de bouton qui ne mène nulle part, et le sélecteur a
  déjà sa place dans la barre.

## Où dans le code

- Page : `components/properties-page-client.tsx` (le choix de vue) ; vues `components/table/properties-table-view.tsx` et `components/card/properties-card-view.tsx` ; hooks d'état `hooks/use-properties-table.ts` et `hooks/use-properties-cards.ts` ; lecture
  `hooks/use-fetch-property-collection.ts` et `use-fetch-property-infinite-collection.ts`, `hooks/use-infinite-sentinel.ts` (à la racine), `services/properties.api.ts` (`fetchPropertyCollectionApi`),
  `services/properties.queries.ts` (`PROPERTIES.collectionPage`).
- `components/` (partagés entre les deux vues) : `properties-view-toggle.tsx`, `properties-filters.tsx`, `properties-empty.tsx`,
  `property-add-link.tsx` ; `components/table/` : `property-columns.tsx`, `edit-property-action.tsx`, `delete-property-action.tsx` ;
  `components/card/` : `property-card.tsx`, `property-card-grid.tsx`, `property-status-badge.tsx` ; `components/` : `property-cover.tsx`,
  `property-toggle.tsx` (partagés avec la future vue cartes) ; `components/selection-actions/remove-properties-action.tsx` ;
  `components/modal/delete-properties-modal.tsx`. Hooks : `use-property-row-actions.ts`,
  `use-properties-selection-actions.ts`, `use-delete-properties-modal.tsx`, mutations `toggle`, `removeMany`,
  `setAvailableMany` et `setOnlineMany` dans `use-property-mutation.ts` ; actions `set-available-properties-action.tsx`
  et `set-online-properties-action.tsx` (une par paire, `isAvailable` / `isOnline` dit laquelle). Type `PropertyFilters` / `TogglePropertyInput` dans `types/property.ts`. Textes :
  `constants/property.ts`.
- Mock (tests seulement) : `PropertiesMock.list` (mêmes filtres, recherche, tri et page que l'API), `removeMany`,
  `setAvailableMany`, `setOnlineMany`, `clearPhotos` ; `update` applique la règle « pas de photo, pas de mise en ligne » comme le service.
- Partagé : `DataTable` accepte `search.className` et `rowClassName` ; le bouton « Colonnes » a son état ouvert.
- Tests : `tests/properties-page.test.tsx` (barre d'outils, filtres), `properties-table-cells.test.tsx` (cellules, interrupteurs, menu, sélection), `properties-cards.test.tsx` (vue cartes, défilement infini), `property-cover.test.tsx`, `properties-cache.test.ts`.

## Droits (24/11/2026)

- **Le lien « Biens » du menu « Gestion de l'entreprise » demande `manage-property:read`** : une ressource RBAC d'accès à la page,
  comme `manage-property-types-and-categories` (rangée dans « Gestion de l'entreprise » de l'éditeur de rôles, libellé « Biens »).
  Avant, l'entrée n'avait aucune permission et tout compte la voyait. Ce que l'on fait sur la page reste gouverné par `property:*`,
  vérifié par l'API ; la page elle-même n'est pas encore verrouillée par URL (pas d'« Accès restreint », contrairement à
  `/dashboard/property-types-and-categories`).
- Le Patron l'obtient au prochain `pnpm db:seed` (`completeDefaultPermissions` : contrôle total d'une ressource sans aucune ligne). Le
  Manageur et l'Employé ne la reçoivent pas (`ENTRY_GRADE_PERMISSIONS` ne la contient pas) : leur menu perd « Biens » tant que l'Admin
  ne la leur accorde pas.

## Reste à faire

- **API** : une liste allégée (la couverture seule, pas toutes les photos signées) et les libellés du type et de la
  catégorie dans la réponse (voir `maquette/decisions/bo-biens.md`, « Points ouverts »).
- La maquette dessine la flèche de ses listes en « haut-bas » (`chevrons-up-down`) ; le `Select` du projet a un chevron
  « bas ».
