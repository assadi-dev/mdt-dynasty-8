# Convention des routes API (`app/api/**/route.ts`) — OBLIGATOIRE

**Chaque agent doit appliquer cette règle avant de créer ou modifier un route handler.**

Les pages de gestion lisent et écrivent leurs données par ces routes, via TanStack Query
(`convention-requetes.md`). Ici : la forme des handlers, l'organisation des fichiers et le
contrat des routes (corps, pagination, statuts).

## 1. Le handler

Chaque fonction exportée d'un `route.ts` (`GET`, `POST`, `PATCH`, `DELETE`…) est un
`export async function`. Son corps :

1. est enveloppé **en entier** dans un `try { … } catch (error) { … }` ;
2. dans le `catch`, fait **uniquement** `return handleApiError(error)`, importé depuis
   `@/app/api/api-handlers`.

```ts
import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { UpdateClientDto } from "@/features/clients/dto/schema"
import { ClientsServicesImpl } from "@/features/clients/services"

// PATCH /api/v1/client/[id]  { firstName?, lastName?, gender?, phone?, isDead? }
export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/v1/client/[id]">
) {
  try {
    const { id } = await ctx.params
    const client = await ClientsServicesImpl.update(
      id,
      await readJsonBody<UpdateClientDto>(request)
    )
    return NextResponse.json(client)
  } catch (error) {
    return handleApiError(error)
  }
}
```

- `RouteContext<"/api/v1/client/[id]">` est un type global généré par Next (`next dev`,
  `next build` ou `pnpm exec next typegen`). Le groupe de routes `(clients)` ne figure pas
  dans le chemin.
- Un commentaire au-dessus du handler donne la méthode, l'URL et la forme du corps.

## 2. Ce qui en découle

- **Une erreur se lève, elle ne se construit pas.** Pas de
  `return NextResponse.json({ … }, { status: 4xx })` pour signaler une erreur : on `throw` une
  classe de `core/http/http-errors.ts` (`BadRequest`, `NotFound`, `Conflict`…) et
  `handleApiError` produit la réponse (statut, `message`, `reason`).
- **Rien après le `catch`** et pas de logique dans le `catch` (pas de log, pas de réponse
  alternative) : `handleApiError` journalise déjà via `debugApiError`.
- **Pas de `try/catch` imbriqué qui avale l'erreur** : toute erreur remonte jusqu'au `catch`
  principal.
- **Le handler reste mince** : lire la requête, appeler `@/features/<feature>/services`,
  renvoyer la réponse. Aucune règle métier, aucun accès `@/db`, aucune vérification de
  permission, **aucune validation** (pas de schéma Zod dans la route) : le service s'en charge
  (`AccountsServicesImpl.requirePermission`, validators de la feature) et lève
  `ValidationError` (400), `ForbiddenError` (403), `NotFound` (404).
- **Lire la requête avec les helpers de `api-handlers.ts`** :
  - `readJsonBody<Dto>(request)` : le corps, un objet JSON (sinon `BadRequest` 400) ;
  - `readFormFiles(request)` : tous les fichiers d'un envoi multiple (`multipart/form-data`), dans l'ordre,
    quel que soit le nom de leur champ (`readFormData` ne garde que le dernier d'un champ répété) ;
  - `readFormData<Dto>(request)` : un envoi de fichier (`multipart/form-data`), en objet dont les
    champs fichier sont des `File` (sinon `BadRequest` 400) ; le service valide le fichier ;
  - `readSearchParams<Dto>(request)` : la query string, en objet dont les valeurs sont du
    **texte** (`{ page: "2", isDead: "false" }`).

  Le générique `Dto` est le type que le service attend : il type l'appel sans rien vérifier.
  Le service valide et convertit (nombres, booléens : `integerParam` / `booleanParam` de
  `core/params.ts`).

## 3. Organisation des fichiers

```
app/api/
├── api-handlers.ts              handleApiError, readJsonBody, readFormData, readFormFiles, readSearchParams
├── auth/[...all]/route.ts       exception : handlers Better Auth
└── v1/
    └── (clients)/               un groupe par ressource (absent de l'URL)
        ├── clients/route.ts         pluriel : GET (liste), DELETE (plusieurs)
        ├── client/route.ts          singulier : POST (création)
        ├── client/[id]/route.ts     singulier : GET (fiche), PATCH (modification), DELETE (un seul)
        └── tests/                   tests des handlers (vitest, `*.test.ts`)
```

- Toutes les routes de ressource sont sous `app/api/v1/`.
- **Un `route.ts` par chemin, une méthode HTTP par export.**
- Les noms de dossier suivent la ressource RBAC et la feature (`sale-locations` →
  `(sale-locations)/sale-locations/` et `sale-location/`).
- Pas de `schema.ts` ni d'`endpoints.ts` dans le groupe : le contrat des corps vit dans
  `features/<feature>/dto/schema.ts`, et le front connaît les URL par son `services/<page>.api.ts`.

## 4. Les routes d'une ressource

| Action | Route | Corps | Réponse |
|---|---|---|---|
| Lister (paginé) | `GET /api/v1/clients?…` | — (query string, §5) | `200` + `Paginated<T>` |
| Lire un élément | `GET /api/v1/client/[id]` | — | `200` + la ressource |
| Créer | `POST /api/v1/client` | l'objet à créer | `201` + la ressource |
| Modifier | `PATCH /api/v1/client/[id]` | **les champs modifiés**, sans l'id (il est dans l'URL) | `200` + la ressource |
| Supprimer un élément | `DELETE /api/v1/client/[id]` | — | `204`, sans corps ; `404` s'il n'existe pas |
| Supprimer plusieurs | `DELETE /api/v1/clients` | `{ "ids": ["…", "…"] }` | `200` + `{ success, fail }` (§4.1) |

- **Le singulier désigne un élément et toute écriture sur un élément** (`/client`, `/client/[id]`).
  **Seule la suppression de plusieurs éléments est au pluriel** (`/clients`) : elle reçoit
  toujours un tableau d'ids dans le corps, jamais dans l'URL.
- **Modification partielle en `PATCH`**, jamais `PUT` : seuls les champs envoyés changent.
- Une action propre à la ressource est une sous-route de l'élément ou de la collection :
  `POST /client/[id]/block`, `POST /clients/block` (plusieurs).

### 4.1 Action sur plusieurs éléments

Une action multiple traite les éléments **un par un** et rend compte de chacun, au lieu de tout
refuser parce qu'un seul échoue :

```ts
{ success: string[], fail: { id: string, reason: string }[] }
```

- `success` : les ids traités. `fail` : les autres, chacun avec sa `reason`, un message écrit
  pour l'utilisateur (« Client introuvable. »). Les deux listes gardent l'ordre de la demande.
- La réponse est **toujours `200`**, même si tout a échoué : le détail est dans `fail`. Seule
  une demande invalide ou refusée (corps vide, permission manquante) répond 4xx.
- L'action sur **un seul** élément reste l'inverse : elle ne renvoie rien (`204`) et **lève**
  (`404`, `403`…). Une sélection périmée (un collègue a déjà supprimé l'un des éléments) ne
  fait donc pas échouer l'action multiple, mais fait échouer l'action unique.

## 5. Pagination des listes

Contrat commun à toutes les listes. Défini dans `core/params.ts` (`paginationSchema`,
`Paginated<T>`), étendu par le DTO de liste de chaque feature.

| Paramètre | Règle |
|---|---|
| `page` | entier ≥ 1, défaut `1` |
| `pageSize` | entier de 1 à `MAX_PAGE_SIZE` (100), défaut `PAGE_SIZE` (25) |
| `search` | texte libre, facultatif |
| `orderBy` | une colonne de tri que la feature déclare (liste fermée), défaut `createdAt` |
| `orderDirection` | `asc` ou `desc`, défaut `desc` |
| filtres | un paramètre par filtre, **nommé comme le champ du DTO** (`gender`, `isDead`) |

Réponse : `{ items, total, page, pageSize, pageCount }`. `total` compte **toutes** les lignes
qui correspondent aux filtres, pas seulement celles de la page.

- Une valeur absente prend son défaut ; une valeur invalide (`page=abc`, `pageSize=1000`,
  `orderBy` inconnu) répond `400` avec le message du champ.
- Le handler relaie la query string telle quelle (`readSearchParams`) : ni renommage ni
  filtrage de paramètres.
- Une page au-delà de la dernière renvoie `items: []` (pas d'erreur).

## Exception

`app/api/auth/[...all]/route.ts` exporte les handlers générés par Better Auth
(`toNextJsHandler(auth)`), qui gèrent eux-mêmes leurs erreurs : ne pas l'envelopper.
