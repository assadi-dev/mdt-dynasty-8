# Liste des biens (`/properties`)

Première étape en place : barre d'outils et filtres, sur un tableau aux cellules encore simples · 23/10/2026 · `app/(private)/(gestions)/(agence)/properties/`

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
(`rentalPrice`, triable), Prix de vente (`salePrice`, triable), Disponible, En ligne. Une liste de 10 par page (une ligne
fera 68 px), puis 25 et 50 ; tri par défaut : les derniers ajoutés d'abord (`createdAt`, aucune colonne ne le porte).

La liste ne rend que les **ids** du type et de la catégorie : la page les traduit avec les listes de choix déjà chargées
pour les filtres. Un prix à 0 s'écrit « — » (le mode ne le comprend pas).

Un premier clic sur « Loyer » ou « Prix de vente » trie **du plus haut au plus bas** (comportement de TanStack Table pour
une colonne de nombres) ; un second inverse.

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

- Page : `components/properties-page-client.tsx` ; hook d'état `hooks/use-properties-table.ts` ; lecture
  `hooks/use-fetch-property-collection.ts`, `services/properties.api.ts` (`fetchPropertyCollectionApi`),
  `services/properties.queries.ts` (`PROPERTIES.collectionPage`).
- `components/table/` : `properties-view-toggle.tsx`, `properties-filters.tsx`, `property-columns.tsx`,
  `properties-empty.tsx`. Type `PropertyFilters` dans `types/property.ts`. Textes : `constants/property.ts`.
- Mock (tests seulement) : `PropertiesMock.list` (mêmes filtres, recherche, tri et page que l'API).
- Partagé : `DataTable` accepte `search.className` ; le bouton « Colonnes » a son état ouvert.
- Tests : `tests/properties-page.test.tsx`.

## Reste à faire

- **Les cellules** : vignette de couverture (60 × 42, assombrie hors ligne), pastille de catégorie, interrupteurs
  Disponible / En ligne avec leurs infobulles (`PATCH /property/[id]`), menu « ⋮ » (Modifier, puis Supprimer), cases de
  sélection et suppression multiple. Aujourd'hui : du texte (« Oui » / « Non »).
- **Le menu « Colonnes » de la maquette** (`RVr89`) : « COLONNES AFFICHÉES 8 / 8 », cadenas sur « Bien », pied
  « Réinitialiser / Tout afficher ». Le menu partagé actuel est une simple liste de cases.
- **La vue cartes** (`dx49z`, défilement infini, `?vue=cartes`) et l'activation du sélecteur.
- **API** : une liste allégée (la couverture seule, pas toutes les photos signées) et les libellés du type et de la
  catégorie dans la réponse (voir `maquette/decisions/bo-biens.md`, « Points ouverts »).
- La maquette dessine la flèche de ses listes en « haut-bas » (`chevrons-up-down`) ; le `Select` du projet a un chevron
  « bas ».
