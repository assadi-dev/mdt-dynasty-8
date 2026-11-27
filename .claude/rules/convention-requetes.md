# Convention des requêtes côté client (TanStack Query) — OBLIGATOIRE

**Chaque agent doit appliquer cette règle avant de créer un hook de données, un service d'appel
API ou une page de gestion.** Elle complète `convention-code.md` (structure d'une page) et
`convention-api.md` (les routes appelées).

Les pages de gestion (clients, employés, biens…) lisent et écrivent leurs données par les
**routes API** `app/api/v1/` et **TanStack Query**. Les server actions déjà en place (« Mon
profil ») ne sont pas migrées, mais on n'en crée pas de nouvelles pour lire ou écrire une
ressource.

```
composant ──► hook (hooks/) ──► service (services/*.api.ts) ──► route API ──► feature services.ts
```

- **D** : un composant dépend d'un hook, un hook d'un service. **Jamais de `fetch` dans un
  composant**, ni écrit en dur dans un `queryFn` / `mutationFn` : on passe la fonction importée
  de `services/<ressources>.api.ts`.
- Référence canonique : `app/(private)/(gestions)/(agence)/clients/` (`services/`, `hooks/`,
  `tests/`).

---

## 1. Services de la page (`services/`)

**Un fichier par rôle**, nommé `<ressources>.<rôle>.ts` :

| Fichier | Contient — et seulement cela |
|---|---|
| `clients.api.ts` | les fonctions d'appel API, nommées `<verbe><Ressource>Api` (`fetchClientCollectionApi`, `createClientApi`, `removeClientsApi`) |
| `clients.queries.ts` | les clés de requête TanStack Query (§3) |
| `clients.utils.ts` | les fonctions utilitaires de la page, si elle en a |

Une fonction d'appel :

- appelle la route avec `fetch` (URL relative `/api/v1/…`, en deux constantes : la collection au
  pluriel, l'élément au singulier — `convention-api.md` §4) ;
- sur une réponse non `ok`, **lève** `await readHttpError(response)` (`@/core/http/http-errors`) :
  une erreur typée (404 → `NotFound`…) avec le `message` et la `reason` de l'API. Jamais
  `api-handlers.ts` côté client : il importe `next/server` ;
- **valide la réponse avec le schéma Zod de la feature** (`ClientSchema`,
  `ClientCollectionSchema`, importés de `@/features/<feature>/dto/schema`) : une seule source
  de vérité, pas de copie du schéma dans la page. Les dates arrivent en texte ISO, le schéma les
  relit avec `z.coerce.date()` ;
- reçoit un `signal?: AbortSignal` pour une lecture (annulation par TanStack Query) ;
- une écriture envoie `Content-Type: application/json` et le corps en `JSON.stringify`.

L'id d'un élément part dans l'URL (`encodeURIComponent(id)`), jamais dans le corps.

Le query string d'une liste s'écrit avec `toQueryString` (`@/lib/query-string`), qui omet les
valeurs vides pour laisser l'API appliquer ses défauts.

## 2. Hooks de la page (`hooks/`)

Fichiers en kebab-case, hooks en camelCase.

- **Lecture** : un hook dédié par requête, préfixé `useFetch` — `use-fetch-client-collection.ts`
  (`useFetchClientCollection(query?)`), `use-fetch-client.ts` (`useFetchClient(id)`).
- **Écriture** : **un seul hook par ressource**, suffixé `Mutation` — `use-client-mutation.ts`
  (`useClientMutation()`), qui retourne `{ create, update, remove, removeMany }`.
- Les actions portent un **verbe seul** : `create`, `update`, `remove`, jamais `createClient`.
  `delete` est un mot réservé : l'action s'appelle `remove`, ses textes restent sous la clé
  `delete`. Une action propre à la ressource ajoute son verbe (`block`).
- **`remove` et `removeMany` appellent deux fonctions d'API différentes**, comme les deux routes :
  `remove<Ressource>Api(id)` renvoie `Promise<void>` et lève en cas d'échec ;
  `remove<Ressources>Api(ids)` renvoie `{ success, fail }` (`convention-api.md` §4.1) et ne lève
  que pour une demande refusée.
- Un hook de formulaire (`use-<ressource>-form.ts`) crée le `form` React Hook Form avec
  `zodResolver` sur **le schéma de la feature** (`createClientSchema`) et appelle la mutation ;
  il ferme la modale dans `mutate(…, { onSuccess })`, jamais sur un échec. La modale elle-même
  s'ouvre par `useModalController` (`convention-code.md`, « Fenêtres (modals) »).
- Un hook de liste (`use-<ressources>-list.ts`, ou `-table.ts`) : §6.
- Chaque fichier de hook client commence par `"use client"`.

```ts
export function useFetchClientCollection(query: ListClientsDto = {}) {
  return useQuery({
    queryKey: CLIENTS.collectionPage(query),
    queryFn: ({ signal }) => fetchClientCollectionApi(query, signal),
    // Pendant le chargement d'une autre page, la liste garde ses lignes (pas de squelette).
    placeholderData: keepPreviousData,
  })
}
```

`useFetch<Ressource>Collection(query?)` ne connaît ni l'URL ni le tableau : il reste utilisable
ailleurs (liste déroulante, widget). `query` est le **DTO de liste de la feature**
(`ListClientsDto`), pas une chaîne : le service le sérialise.

## 3. Clés de requête (`services/*.queries.ts`)

Jamais écrites en dur dans un hook.

- Un objet par ressource, en `UPPER_SNAKE_CASE` **au pluriel** : `CLIENTS`.
- Chaque propriété est une requête de **lecture**. Une clé qui dépend d'un paramètre est une
  fonction. Les mutations n'ont pas de clé.
- `collection` est le **préfixe de toutes les pages de la liste** ; chaque page a sa clé
  `collectionPage(query)`, rangée sous ce préfixe. Une fiche : `detail(id)`.
- Une clé de page porte le **DTO de liste** (objet), pas une chaîne : TanStack Query compare
  les objets en profondeur.
- Une autre page qui doit lire ou invalider ces clés les importe directement depuis le
  `services/` de la page propriétaire : pas de dossier partagé pour les clés.

```ts
const COLLECTION = ["clients", "collection"] as const

export const CLIENTS = {
  collection: COLLECTION,
  collectionPage: (query: ListClientsDto) => [...COLLECTION, "page", query] as const,
  detail: (id: string) => ["clients", "detail", id] as const,
} as const
```

## 4. Invalidation après une mutation

Chaque mutation réussie **invalide toutes les lectures dont elle change les données, et
seulement celles-là**. Avant d'écrire une mutation, lister les clés touchées :

| Mutation | Invalide | Oublie (`removeQueries`) |
|---|---|---|
| `create` | `collection` | — |
| `update` | `collection`, `detail(id)` | — |
| `remove` | `collection` | `detail(id)` |
| `removeMany` | `collection` (toujours, même en échec partiel) | `detail(id)` des seuls ids de `success` |

Une fiche supprimée est **oubliée**, pas invalidée : la recharger répondrait 404 pour rien.
Le total d'une liste ne se corrige pas à la main : on invalide, la liste se recharge.

## 5. Toasts et textes de l'interface

Toute action faillible (mutation, copie, téléchargement) affiche un toast : `toast.success` à la
réussite, `toast.error` à l'échec.

**Le toast vient toujours de `@/lib/toaster`** (`toast.success({ title, description })`,
`.error`, `.warning`, `.info`) : jamais Sonner, jamais `components/ui/toast` appelé
directement. `lib/toaster.ts` est le point d'entrée unique (cf. `decisions/toast.md`).

Le toast part **du hook** (`onSuccess` / `onError` de la mutation), pas du composant : un
formulaire soumis par une mutation en hérite.

- **Aucun texte en dur** dans un composant ou un hook. Chaque entité a son fichier
  `constants/<entité>.ts` (`constants/client.ts`) qui exporte un objet `UPPER_SNAKE_CASE` **au
  singulier** (`CLIENT`) : `success`, `error` et `button`, une clé par action (`create`,
  `update`, `delete`, `deleteMany`, plus les actions propres à l'entité), et `partial` pour le
  toast d'une action multiple dont une partie seulement a réussi.
  Ne pas confondre `CLIENT` (textes, singulier) et `CLIENTS` (clés de requête, pluriel).
- **Titre et description d'une page** : ils viennent de `APP_PAGES`
  (`convention-pages-routes.md`), pas de `constants/`.
- Un toast d'erreur a pour **titre** le texte générique de `error.<action>` et pour
  **description** `userFacingMessage(error)` (`@/lib/http-error-message`) : le message d'un refus
  (4xx : champ invalide, permission manquante), que les services écrivent pour l'utilisateur ;
  rien pour une panne serveur (5xx) ou une erreur réseau — aucun détail technique affiché.
- Les erreurs de validation d'un champ restent sous le champ ; le toast porte le résultat de la
  soumission.
- **Action multiple** (`{ success, fail }`) : tout réussi → `toast.success` ; rien de réussi →
  `toast.error` avec les raisons (sans doublon) en description ; entre les deux →
  `toast.warning` avec le texte `partial.<action>` de l'entité et les raisons en description.
- Les erreurs sans lien avec une entité (réseau, erreur inconnue) : `constants/errors.ts`,
  `ERROR_MESSAGES`.

## 6. Listes paginées côté serveur

Une liste venue de la base **ne charge jamais tout** : l'API pagine, trie, cherche et filtre
(contrat : `convention-api.md` §5, implémentation : `convention-code-metier.md` §7). L'état de la
liste vit dans l'**URL**, au format de l'API : un lien partagé, un rechargement ou le bouton
retour rouvrent la liste telle quelle.

```
URL  /clients?page=2&search=jean&isDead=false
   │ nuqs (NuqsAdapter déjà monté dans components/providers.tsx)
use-clients-list ──►  useFetchClientCollection(query)  ──►  clients.api.ts  ──►  GET /api/v1/clients?…
```

- **Un hook de liste par page**, `hooks/use-<ressources>-list.ts` (ou `-table.ts` pour un
  tableau) : il lit l'état d'URL avec nuqs, le convertit en DTO de liste, appelle
  `useFetch<Ressource>Collection(query)` et renvoie les éléments de la page, le total,
  `isPending`, `isError`, `isRefetching`, `refetch`, la page et ses setters, les filtres.
  `<NomPage>Client` l'appelle à la place des hooks de lecture.
- Les réglages du hook (taille de page, tri, parsers de filtres) sont des **constantes de
  module**, en haut du fichier. L'état d'URL porte les noms du DTO (`page`, `search`, `gender`,
  `isDead`) ; les valeurs par défaut n'y sont pas écrites.
- Changer la recherche ou un filtre **ramène en page 1** et **vide la sélection**. Changer de page la
  **garde dans un tableau** (§ Tableaux) **et dans la liste des clients** (`usePagedSelection`) ; les liens
  utiles la vident (`useSelection`). La frappe remplace l'entrée d'historique (`history: "replace"`) au lieu
  d'en empiler une par touche.
- La recherche part vers l'API après une pause de frappe (`useDebouncedValue`, 300 ms, dans
  `hooks/`) ; la page et les filtres partent tout de suite. L'URL, elle, suit la frappe.
- Une page au-delà de la dernière (le dernier élément d'une page vient d'être supprimé, un lien
  périmé) ramène à la dernière page qui existe.
- Pendant le chargement d'une autre page, les éléments affichés restent, atténués
  (`placeholderData: keepPreviousData`) ; des squelettes ne s'affichent qu'au premier chargement.
- **Total global** (« 12 clients enregistrés ») : `total` compte les résultats **filtrés**. Un
  total qui ne doit pas bouger avec la recherche est une requête à part (`pageSize=1`) avec sa
  clé `count` sous le préfixe `collection`.
- Une page statique qui lit l'URL (`useSearchParams`) s'enveloppe dans `<Suspense>` ; les pages
  du back-office sont dynamiques (session) et n'en ont pas besoin.

### Briques partagées

| Brique | Rôle |
|---|---|
| `components/shared/pagination/pagination.tsx` | pied de liste de la maquette : « Éléments par page » + choix à gauche, « Page 1 sur N » et quatre boutons (première, précédente, suivante, dernière) à droite ; contrôlé (`page` à partir de 1) |
| `components/shared/selection-action-bar/selection-action-bar.tsx` | la barre flottante des actions groupées (`ActionBar`), nombre sélectionné + croix |
| `hooks/use-selected-rows.ts` | les éléments cochés d'une liste paginée (tableau ou cartes), toutes pages confondues |
| `hooks/use-paged-selection.ts` | sélection d'une **liste en cartes** gardée d'une page à l'autre, effacée quand `scope` (recherche, filtres) change : `selected`, `isSelected`, `toggle`, `selectPage`, `unselectPage`, `clear` |
| `hooks/use-selection.ts` | sélection d'une liste en cartes limitée à la page affichée (liens utiles) : `selected`, `isSelected`, `toggle`, `clear` |
| `lib/send-in-batches.ts` | une action groupée au-delà du maximum de l'API, envoyée par lots : `sendInBatches(ids, max, send)` |
| `hooks/use-debounced-value.ts` | valeur temporisée, pour la recherche |
| `constants/list.ts` | textes communs : pagination, sélection, erreur de chargement |

### Liste en cartes (BO V4)

La règle du back-office : **listes en cartes, sauf besoin de tri ou de colonnes** (alors tableau).
**La maquette fait foi** : relever la trame avec le MCP `pencil` et la consigner dans
`maquette/decisions/` avant de coder (clients : `bo-clients.md`). Référence :
`app/(private)/(gestions)/(agence)/clients/`.

- `components/card/` : la carte (`client-card.tsx`), la grille et ses états (`client-card-grid.tsx`
  : squelettes, erreur avec « Réessayer », liste vide), les pastilles et médaillons.
- **Une carte mène à la fiche de l'élément** (un `Link` vers `APP_PAGES.<ressource>(id)`) ; modifier
  ou supprimer un seul élément se fait depuis sa fiche, pas depuis un menu de carte.
- **Mode sélection** : le bouton « Sélectionner » de la barre d'outils le bascule (et devient
  « Annuler »). Actif, les cartes se cochent au lieu d'ouvrir la fiche (`role="checkbox"`) et la
  barre d'actions apparaît dès qu'une carte est cochée. Le bouton principal de la barre d'outils
  (« Ajouter ») est alors remplacé par « Tout sélectionner » (`selectPage` de `usePagedSelection` : la page
  affichée seulement), qui devient « Tout désélectionner » quand toute la page est cochée et ne décoche qu'elle.
  Changer de page ou de taille de page garde la sélection ; la recherche et les filtres la vident ; la
  suppression réussie ferme le mode.
- **Apparition avec Motion** : la page entre en cascade (`Reveal` / `RevealItem` : barre d'outils,
  puis liste), chaque carte entre par un fondu et un léger glissement décalé selon son rang
  (`motion.li`, `EASE_OUT` de `lib/animation.ts`), le formulaire d'une fenêtre entre champ par
  champ. Sous `prefers-reduced-motion`, `MotionConfig` ne laisse que le fondu. Les tests coupent
  les animations (`MotionGlobalConfig.skipAnimations`).
- Pas de tri choisi par l'utilisateur : la liste est triée par un réglage du hook (par nom, de A à
  Z, pour un annuaire). La taille de page se choisit (`pageSize` dans l'URL).

### Sélection multiple et actions groupées

Cocher un élément ouvre l'`ActionBar` (`components/ui/action-bar.tsx`, cf.
`decisions/action-bar.md`) via `SelectionActionBar`. Chaque action groupée a son fichier dans
`components/selection-actions/`, nommé `<Verbe><Ressources>Action.tsx` (`RemoveClientsAction`) ;
elle reçoit les éléments cochés. Une action destructive **ne s'exécute pas elle-même** : elle
appelle `preventDefault()` dans `onSelect` (la barre et la sélection restent) et demande à la page
d'ouvrir **une seule** modale de confirmation, partagée avec l'action de ligne. Cette modale
(`DeleteClientsModal`, contenu de `ConfirmModalContent`) reçoit une **liste** (`clients: Client[]`)
plutôt que d'exister en deux versions, appelle `remove.mutateAsync` (un élément) ou
`removeMany.mutateAsync` (plusieurs), et vide la sélection à la réussite (`onDeleted`). La page
l'ouvre avec `role: "alertdialog"`. **Dans la barre, l'action de suppression vient en dernier**, comme dans le menu
de ligne (§ Tableaux, « Ordre des actions »).

**La sélection n'a pas de limite** ; l'API, elle, en a une (`*_MANY_*_MAX`, 100). Toute fonction d'API d'une action
groupée passe donc par `sendInBatches(ids, <MAX de la feature>, send)` (`@/lib/send-in-batches`) : lots envoyés l'un
après l'autre, un seul `{ success, fail }`. Le premier lot refusé lève comme une requête seule ; un lot suivant en
échec range ses ids dans `fail`.

### Fiche d'un élément (`[id]/`)

La page de détail d'une ressource (`clients/[id]/`) a sa propre arborescence (`convention-code.md`) et
réutilise les hooks, services et fenêtres de la page de la liste : `useFetch<Ressource>(id)`,
`use<Ressource>Mutation`, `<Nom>Modal`. Règles :

- **Droits** : `page.tsx` (Server Component) les calcule avec `get<Ressource>Abilities()`
  (`services/<ressources>.abilities.ts`, serveur seulement) et les passe en props ; l'API refuse
  vraiment.
- **États** : squelette au chargement, « introuvable » si l'erreur est un `NotFound` (message et lien
  vers la liste), `ListError` (« Réessayer ») pour une autre erreur.
- **Titre** : le nom de la ressource devient le titre de la topbar par `usePageHeader` (`null` tant que la
  donnée charge). L'onglet du navigateur garde le libellé de `APP_PAGES.<ressource>(id)`.
- **Modifier** : la fenêtre du formulaire ; la fiche se met à jour par l'invalidation de `detail(id)`.
  **Supprimer** : la fenêtre de confirmation, puis retour à la liste (`router.push`) ; la page passe en
  squelette en attendant (la fiche supprimée est oubliée du cache, la recharger afficherait un 404).
- **Onglets** dans l'URL (`?view=`, nuqs) ; changer d'onglet repart d'une liste neuve.
- Les listes d'une autre ressource affichées sur la fiche (contrats d'un client) ont leurs propres
  clés (racine à part : `CLIENT_CONTRACTS`), pour qu'une modification du client ne les recharge pas.

### Tableaux (TanStack Table v9)

**Tout tableau est `DataTable`** (`components/shared/DataTable/`, TanStack Table **v9** : `useTable`,
`tableFeatures`, `FlexRender`, API différente de la v8), jamais un `<table>` écrit dans une page. Détail
et raisons : `decisions/data-table.md`. Référence : `app/(private)/(entreprise)/employes/`.

- **Mode serveur** : le tableau ne trie, ne cherche et ne pagine rien. Le hook de la page
  (`use-<ressources>-table.ts`) appelle `useDataTable(OPTIONS)` (tri, recherche, page et taille de page
  dans l'URL, sélection, colonnes affichées), passe son `query` à `useFetch<Ressource>Collection`, et
  rend ses `controls` à `DataTable` avec `total`, `pageCount`, `isPending` (→ `isLoading` : 5 lignes de
  squelette) et `isRefetching`. `OPTIONS` (`sortFields`, `defaultSort`, `pageSizes`, `defaultPageSize`,
  `initialColumnVisibility`) est une constante de module.
- **Colonnes** : `createDataTableColumnHelper<T>()`, dans `components/table/`, en constante de module,
  chacune avec `meta.label` (texte de `constants/`). Un id de colonne triable est un champ que l'API sait
  trier (`EMPLOYEE_SORT_FIELDS`) ; une colonne que l'API ne trie pas prend `enableSorting: false`.
- **Actions de ligne** : une seule colonne, `createActionsColumn({ getActions, getLabel })`, qui rend
  `DataTableRowActions` (menu « ⋮ ») avec le **tableau** de composants d'action de la page. Chaque action
  est un composant de `components/table/` (`<Verbe><Ressource>Action`, p. ex. `DeleteEmployeeAction`)
  qui rend `DataTableAction` et porte son hook ; une action refusée est omise (`can && <Action />`).
- **Ordre des actions : la suppression est toujours la dernière.** Dans le menu « ⋮ » d'une ligne, les
  actions propres à la ressource passent d'abord (celles de l'état du compte, p. ex. « Suspendre » ou « Lever
  la suspension », qui s'excluent l'une l'autre), puis « Modifier », puis « Supprimer » tout en bas :
  `getActions: () => [...actionsMétier, edit, delete]`. Une action refusée est omise, la suppression reste
  la dernière de celles qui restent. La même règle vaut pour la barre d'actions groupées de la sélection
  (`SelectionActionBar`) et pour le pied du panneau de détail. Référence : `employee-columns.tsx`, testée par
  `employees-page.test.tsx` (« la suppression est toujours la dernière »).
- **Filtres** : des parsers nuqs passés en `filters` à `useDataTable` (nommés comme le champ du DTO ;
  une liste : `parseAsArrayOf(parseAsString, ",")`, relue côté API par `listParam`), changés par
  `setFilters` (retour en page 1). Le contrôle est `DataTableMultiSelectFilter`, posé par la prop
  `filters` de `DataTable` (en fin de barre, à gauche de « Colonnes ») ; ses choix viennent d'une route.
- `selectable` ajoute les cases (« tout cocher » : la page affichée seulement) ; `onRowClick` rend la ligne cliquable.
- **La sélection couvre toutes les pages** : page, taille de page et tri la gardent ; la recherche et les filtres la
  vident ; elle vit dans l'état du tableau (ni URL ni `localStorage`), donc quitter l'écran la perd. Le hook de la page
  rend `selected` par `useSelectedRows(table.selectedIds, <lignes de la page>)` (jamais un filtre des lignes affichées) ;
  la barre en donne le total, et la suppression d'une ligne depuis son menu l'en retire
  (`use<Ressource>RowActions({ onRemoved: list.deselect })`).
