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
  il ferme la modale dans `mutate(…, { onSuccess })`, jamais sur un échec.
- Un hook de tableau (`use-<ressources>-table.ts`) : §6.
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
(contrat : `convention-api.md` §5, implémentation : `convention-code-metier.md` §7). L'état du
tableau vit dans l'**URL**, au format de l'API : un lien partagé, un rechargement ou le bouton
retour rouvrent le tableau tel quel.

```
URL  /clients?page=2&orderBy=lastName&search=jean&isDead=false
   │ nuqs (NuqsAdapter déjà monté dans components/providers.tsx)
use-clients-table ─┬─ état d'URL  →  server (état contrôlé + rowCount)  →  useDataTable({ server })
                   └─ useFetchClientCollection(query)  →  clients.api.ts  →  GET /api/v1/clients?…
```

- **Un hook de tableau par page**, `hooks/use-<ressources>-table.ts` : il lit l'état d'URL avec
  nuqs, le convertit en `ListClientsDto`, appelle `useFetch<Ressource>Collection(query)` et
  renvoie les lignes de la page, l'état contrôlé du tableau avec `rowCount: total`,
  `isPending`, `isError` et `refetch`. Le composant `<NomPage>Client` l'appelle à la place des
  hooks de lecture.
- Les options du hook (taille de page, tri par défaut, parsers de filtres) sont des
  **constantes de module**, déclarées en haut du fichier. Le tri par défaut reprend celui de
  l'API (`createdAt` décroissant).
- **Un id de colonne triable est un champ que l'API sait trier** (`CLIENT_SORT_FIELDS`). Une
  colonne que l'API ne trie pas prend `enableSorting: false` ; une colonne d'actions n'est
  jamais triable.
- **Un filtre porte le nom du champ du DTO** (`gender`, `isDead`) et se déclare par un parser
  nuqs.
- Changer le tri, la recherche ou un filtre **ramène en page 1**. En mode serveur, changer de
  page, de tri ou de filtre vide la sélection.
- La recherche part vers l'API après une pause de frappe (`useDebouncedValue`, 300 ms) ; la
  page, le tri et les filtres partent tout de suite.
- **Total global** (« 12 clients enregistrés ») : `total` compte les résultats **filtrés**. Un
  total qui ne doit pas bouger avec la recherche est une requête à part (`pageSize=1`) avec sa
  clé `count` sous le préfixe `collection`.
- Une page statique qui lit l'URL (`useSearchParams`) s'enveloppe dans `<Suspense>` ; les
  pages du back-office sont dynamiques (session) et n'en ont pas besoin.

### Tableaux (TanStack Table v9)

TanStack Table **v9** : l'API diffère de la v8 (vérifier la doc avec `ctx7`). Pas encore de
tableau dans le projet : les briques partagées se créent avec la première page à tableau, dans
`hooks/use-data-table.ts` (état, tri, pagination, sélection) et `components/shared/data-table/`
(rendu), pour qu'aucune page ne déclare ses propres fonctionnalités de table.

- **Mode serveur** pour toute liste de la base : `data` n'est que la page courante, le tri, la
  pagination et le filtre sont manuels, `rowCount` vient de `total`. Le mode client (tri et
  recherche en mémoire) est réservé aux petites listes déjà chargées.
- Chaque page ne définit que ses colonnes, dans `components/table/<entité>-columns.tsx` : pas de
  texte en dur dans les en-têtes (`constants/`).
- **Sélection multiple** : cocher une ligne ouvre l'`ActionBar` (`components/ui/action-bar.tsx`,
  cf. `decisions/action-bar.md`). Chaque action groupée a son fichier dans
  `components/selection-actions/`, nommé `<Verbe><Ressources>Action.tsx`
  (`RemoveClientsAction`) ; elle reçoit les lignes cochées. Une action qui demande une
  confirmation garde la barre ouverte pendant la confirmation et vide la sélection après la
  réussite. Une confirmation qui sert à une ligne et à une sélection reçoit une **liste**
  (`clients: Client[]`) plutôt que d'exister en deux versions.
