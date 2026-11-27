# Tableau partagé (`DataTable`)

En place, utilisé par la page Employés · 21/10/2026 · `components/shared/DataTable/`

## Décision

**Un seul composant de tableau pour toute l'app**, `DataTable` (TanStack Table v9), piloté par un
hook, `useDataTable`, et **entièrement côté serveur** : le tableau ne trie, ne cherche et ne pagine
rien lui-même. Chaque action (tri, recherche, page, taille de page) est écrite dans l'URL par le hook,
qui en tire les paramètres de l'API (`page`, `pageSize`, `search`, `orderBy`, `orderDirection`,
`convention-api.md` §5).

```
URL ──nuqs──► useDataTable ──query──► useFetch<Ressource>Collection ──► GET /api/v1/<ressources>
                    │ controls
                    ▼
               <DataTable columns data controls total pageCount isLoading … />
```

Ce que le composant fait :

- **En-tête collé** (`sticky top-0`) en haut de la zone qui défile ; cette zone a une hauteur maximale
  (`max-h-[calc(100dvh-16rem)]`, réglable par `scrollAreaClassName`), sans quoi l'en-tête ne colle à rien.
- **Colonnes triables** : l'id d'une colonne triable est un champ de tri de l'API
  (`EMPLOYEE_SORT_FIELDS`) ; les autres déclarent `enableSorting: false`. Un seul tri à la fois ; le
  troisième clic revient au tri par défaut. Le tri affiché est celui que l'API applique, défaut compris
  (`aria-sort`, flèche).
- **Colonnes masquables** : menu « Colonnes » (maquette `RVr89`, 23/10/2026), `initialColumnVisibility` masque des
  colonnes au premier affichage. Un panneau de 248 px : « COLONNES AFFICHÉES » et le compteur « 7 / 8 » (affichées sur
  total, colonnes verrouillées comprises), une ligne par colonne sous son `meta.label` (case or à gauche), puis
  « Réinitialiser » (revient à `initialColumnVisibility`, `controls.onColumnVisibilityReset`) et « Tout afficher ». Le
  menu reste ouvert pendant qu'on coche. Une colonne **verrouillée** (`meta.locked: true`, avec `enableHiding: false`)
  figure au menu cochée, grisée et marquée d'un cadenas (annoncée « verrouillée ») : la colonne « Bien » des biens ; la case
  de sélection et la colonne d'actions n'y figurent jamais. Les lignes gardent le rôle `menuitemcheckbox` (le menu
  est un `DropdownMenu`) ; leurs couleurs sont imposées (`!`) parce que le composant de base recolore les descendants
  d'une ligne surlignée. Le même menu sert la page Employés.
- **Recherche** (`search={{ label, placeholder }}`), temporisée de 300 ms avant la requête, ramène en page 1.
- **Filtres** : `useDataTable({ filters })` reçoit des parsers nuqs nommés comme les champs du DTO
  (`{ roleIds: parseAsArrayOf(parseAsString, ",") }`) ; leurs valeurs entrent dans l'URL et dans
  `query` (un filtre vide n'est pas envoyé), et `setFilters` ramène en page 1 et vide la sélection.
  `isFiltered` / `resetFilters` couvrent recherche et filtres. Le contrôle partagé est
  `DataTableMultiSelectFilter` (choix multiple : bouton « Tous les grades » / « Patron +1 » et son
  nombre, fenêtre avec recherche, coches, « Effacer »), bâti sur la `Combobox` Base UI du projet
  (`multiple`, champ dans la fenêtre). Il se place par la prop `filters` de `DataTable`, **en fin de
  barre, juste à gauche de « Colonnes »**. Une liste part vers l'API séparée par des virgules
  (`roleIds=a,b`), relue par `listParam` (`core/params.ts`).
- **Pagination** : le pied partagé `Pagination` ; une page au-delà de la dernière ramène à la dernière.
- **Sélection** (`selectable`) : une colonne de cases, « tout cocher » pour la page affichée. La sélection couvre
  toutes les pages (voir « Sélection sur plusieurs pages ») ; `useDataTable` rend `selectedIds`, `clearSelection` et
  `deselect`.
- **Ligne cliquable** (`onRowClick`, facultatif) : clic et Entrée ; un clic sur un élément interactif d'une
  cellule (case, bouton, lien, élément de menu) n'ouvre pas la ligne.
- **`isLoading`** : 5 lignes de squelette (`SKELETON_ROWS`), une barre par colonne affichée.
  `isRefetching` atténue les lignes pendant le chargement d'une autre page (`keepPreviousData`).
  `isError` → `ListError` (« Réessayer ») ; aucune ligne → `empty`.
- **Colonne d'actions** : un composant unique, `DataTableRowActions` (bouton « ⋮ » et son menu), qui reçoit
  un **tableau d'actions**. Chaque action est un composant de la page (`<DeleteEmployeeAction />`,
  `<EditEmployeeAction />`, `<ViewEmployeeAction />`) qui rend `DataTableAction` (icône, texte, `onClick`,
  `destructive`) et porte son propre hook. `createActionsColumn({ getActions, getLabel })` en fait la
  dernière colonne (ni triable ni masquable). Une action absente (`canDelete && …` faux) est ignorée ;
  sans action, la cellule est vide.

## Pourquoi

- Les listes du back-office (employés, comptes, locations-ventes…) partagent le même comportement :
  le répéter page par page aurait donné des tableaux qui divergent.
- L'état dans l'URL (comme les listes en cartes, `convention-requetes.md` §6) : un lien partagé ou le
  bouton retour rouvrent le tableau tel quel.
- Les actions en composants plutôt qu'en objets `{ label, onClick }` : une action a besoin de hooks
  (mutation, `useModalController`) et de ses droits, qu'un objet de configuration ne porte pas.

## Règles

- `features` (`DATA_TABLE_FEATURES`), `columns` et le repli de `data` sont des **références stables**
  (constantes de module) : TanStack Table recalcule ses modèles à chaque nouvelle référence.
- Colonnes écrites avec `createDataTableColumnHelper<T>()`, dans `components/table/` de la page, textes
  dans `constants/<entité>.ts` ; `meta.label` est obligatoire (menu « Colonnes », annonce du tri).
- Les options de `useDataTable` (`sortFields`, `defaultSort`, `pageSizes`, `defaultPageSize`) sont des
  constantes de module du hook de la page (`use-<ressources>-table.ts`).
- Les choix d'un filtre viennent de l'API (une route de lecture et son hook `useFetch…`), pas d'une liste
  écrite dans la page : `GET /api/v1/employees/grades` pour les grades.
- Aucun registre de composants n'a fourni de filtre multiple prêt à l'emploi (le MCP 21st demande une
  authentification non faite, les registres shadcn configurés n'en ont pas) : le filtre réutilise la
  primitive `components/ui/combobox.tsx`.

## Où dans le code

- `components/shared/DataTable/data-table.tsx` (`DataTable`), `data-table-features.ts` (features, `meta`,
  helper de colonnes), `data-table-column-header.tsx`, `data-table-columns-menu.tsx`,
  `data-table-skeleton.tsx`, `data-table-row-actions.tsx` (`DataTableRowActions`, `DataTableAction`,
  `createActionsColumn`), `hooks/use-data-table.ts`, `tests/data-table.test.tsx`,
  `tests/data-table-selection.test.tsx`.
- `hooks/use-selected-rows.ts` (à la racine) : les lignes cochées de toutes les pages.
- `lib/send-in-batches.ts` : l'envoi par lots des actions groupées.
- `components/ui/table.tsx` (primitive shadcn) : ses `TableHeader`, `TableRow`, `TableHead`, `TableCell`.
- Textes communs : `constants/list.ts` (`LIST.table`).
- Premier usage : `app/(private)/(entreprise)/employes/` (`hooks/use-employees-table.ts`,
  `components/table/employee-columns.tsx`).

## Points ouverts

- **Visibilité des colonnes non retenue** d'une visite à l'autre (état React) : à mémoriser par tableau si
  le besoin se confirme.
- Pas de « sélectionner tous les résultats » : on coche page par page (l'API n'accepte que des ids).
- La copie d'une ligne cochée d'une autre page n'est rafraîchie qu'à son retour à l'écran : modifiée par un collègue,
  ou sortie de la liste filtrée après une action de ligne, elle garde son ancien état (l'API vérifie chaque élément et
  répond `fail`).
- Pas de sélection d'une plage à la touche Maj.

## Sélection sur plusieurs pages (27/11/2026)

Avant, la sélection était rattachée à la vue entière : on ne pouvait agir que sur les lignes d'une page.

- **Gardée** au changement de page, de taille de page et de tri. **Vidée** par la recherche et les filtres : la liste
  n'est plus la même, et des lignes cochées resteraient invisibles. Elle est effacée, pas masquée : revenir à la même
  recherche ne la rend pas.
- **Dans l'état du tableau**, pas dans le `localStorage` : les actions ont besoin des lignes entières (celle d'un employé
  porte l'IBAN, le téléphone et la date de naissance, qui n'ont pas à rester dans le navigateur) et une copie conservée
  d'une visite à l'autre serait périmée. Quitter l'écran, bouton retour du navigateur compris (les changements de page
  n'empilent pas d'historique), ou recharger la perd.
- **`useSelectedRows`** rend les lignes cochées : celle de la page affichée quand elle y est, sinon la copie gardée en
  mémoire. La barre donne le **total coché**, toutes pages confondues (« 12 sélectionnés »), sans détailler ce qui est
  sur d'autres pages (essayé puis retiré le 27/11/2026, à la demande de l'utilisateur).
- **Pas de limite** : au-delà de 100 ids, l'envoi part par lots (`lib/send-in-batches.ts`). Retirer le maximum de l'API
  a été écarté : certaines actions traitent les éléments un par un, une requête énorme expirerait.
- Une ligne **supprimée depuis son menu** sort de la sélection (`deselect`).
- La **liste des clients** (en cartes) suit la même règle (`hooks/use-paged-selection.ts`) ; les **liens utiles**
  gardent une sélection limitée à la page.

## Correctif du 10/11/2026 — la flèche de tri ne suivait pas l'URL

Dans le navigateur, un clic sur un en-tête triable changeait l'URL et la requête, mais ni la flèche ni `aria-sort` ne bougeaient (page Employés
comprise ; les tests, sans compilateur React, ne le voyaient pas). Cause : `reactCompiler: true` mémoïse `DataTableColumnHeader` sur sa seule prop
`header`, dont la référence ne change pas avec le tri, alors que `column.getIsSorted()` lit un état mutable de la table. Correctif : la directive
`"use no memo"` en tête du composant (`data-table-column-header.tsx`). Vérifié dans le navigateur sur les tableaux des employés, des marges et des secteurs.
