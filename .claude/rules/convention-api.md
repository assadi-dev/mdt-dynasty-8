# Convention des routes API (`app/api/**/route.ts`) — OBLIGATOIRE

**Chaque agent doit appliquer cette règle avant de créer ou modifier un route handler.**

## Règle

Chaque fonction exportée d'un `route.ts` (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`…) :

1. enveloppe **tout** son corps dans un `try { … } catch (error) { … }` ;
2. dans le `catch`, fait **uniquement** `return handleApiError(error)`, importé depuis
   `@/app/api/api-handlers`.

```ts
import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { BadRequest } from "@/core/http/http-errors"
import { EmployeesServicesImpl } from "@/features/employees/services"

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/employees/[id]">
) {
  try {
    const { id } = await ctx.params
    if (!id) throw new BadRequest("Identifiant manquant.")
    const employee = await EmployeesServicesImpl.getById(id)
    return NextResponse.json(employee)
  } catch (error) {
    return handleApiError(error)
  }
}
```

## Ce qui en découle

- **Une erreur se lève, elle ne se construit pas.** Pas de
  `return NextResponse.json({ … }, { status: 4xx })` pour signaler une erreur : on
  `throw` une classe de `core/http/http-errors.ts` (`BadRequest`, `NotFound`,
  `Conflict`…) et `handleApiError` produit la réponse (statut, `message`, `reason`).
- **Rien après le `catch`** et pas de logique dans le `catch` (pas de log, pas de
  réponse alternative) : `handleApiError` journalise déjà via `debugApiError`.
- **Pas de `try/catch` imbriqué qui avale l'erreur** dans le handler : toute erreur doit
  remonter jusqu'au `catch` principal.
- **Le handler reste mince** : lire la requête (params, query, body), appeler
  `@/features/<feature>/services`, renvoyer la réponse. Aucune règle métier, aucun accès
  `@/db`, aucune vérification de permission ici — elle est faite dans le service
  (`AccountsServicesImpl.requirePermission`, cf. `convention-code-metier.md`).

## Exception

`app/api/auth/[...all]/route.ts` exporte les handlers générés par Better Auth
(`toNextJsHandler(auth)`), qui gèrent eux-mêmes leurs erreurs : ne pas l'envelopper.
