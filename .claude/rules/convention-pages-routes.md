# Convention des pages et des routes (`APP_PAGES`) — OBLIGATOIRE

**Chaque agent doit appliquer cette règle à chaque création d'une page, et chaque fois
qu'il faut désigner une page.** Elle complète `convention-code.md` (structure d'une page
`app/`).

Le registre est `APP_PAGES`, dans `core/page-and-routes.ts` (types dans
`core/interfaces/routes-path.ts`).

## Règle

1. **À la création d'une page, la déclarer dans `APP_PAGES`**, dans le même changement que
   le `page.tsx`. Chaque entrée porte :

   | Champ | Obligatoire | Contenu |
   |---|---|---|
   | `label` | oui | titre de la page (menu, fil d'Ariane, `<title>`) |
   | `path` | oui | route, commence par `/`, sans groupe de routes `(x)` |
   | `description` | oui | **50 caractères au plus** (`PAGE_DESCRIPTION_MAX_LENGTH`) |
   | `icon` | non | une icône `lucide-react` (le type `LucideIcon`) |
   | `seo` | pages publiques du catalogue | `{ title, description }` pour les moteurs de recherche et le partage : 120 à 160 caractères, à passer à `generateMetadata` avec `canonical` (cf. `decisions/referencement.md`) |

2. **Partout où l'on désigne une page, lire `APP_PAGES`** — jamais un titre, une
   description ou une URL écrits en dur : `generateMetadata` des pages, `href` d'un lien,
   `redirect()`, `router.push()`, entrées de menu, fil d'Ariane, `callbackUrl`.
3. **Page à segment dynamique** (`/clients/[id]`) : l'entrée est une fonction qui reçoit
   les segments et renvoie la page (`client: (id: string) => ({ … path: \`/clients/${id}\` })`).
   Une description qui dépend d'une donnée reste dans les 50 caractères pour des valeurs
   courantes.
4. **Nom de la clé** : camelCase, anglais, au pluriel pour une liste (`clients`), au
   singulier pour le détail (`client`), aligné sur la feature / la ressource RBAC.
5. Ne pas annoter le registre avec `AppPageRouteRecord` : il est écrit
   `{ … } satisfies AppPageRouteRecord`, sinon les clés se perdent
   (`APP_PAGES.clients.label` ne compilerait plus).
6. Hors périmètre : les routes d'API (`app/api/**`) ne sont pas des pages.

## Exemple

```tsx
import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.clients.label,
    description: APP_PAGES.clients.description,
  })
}

// ailleurs : <Link href={APP_PAGES.clients.path}>{APP_PAGES.clients.label}</Link>
// détail   : <Link href={APP_PAGES.client(id).path}>…</Link>
```

## Contrôle automatique

`core/tests/page-and-routes.test.ts` échoue si une entrée n'a pas de titre, de route ou de
description, si la description dépasse 50 caractères, si deux pages ont la même route, ou
si un `page.tsx` n'est pas déclaré dans `APP_PAGES`.

## `ROUTES` et le menu

`ROUTES` et `DASHBOARD_ROUTES` (`lib/routes.ts`) ne sont que des alias qui lisent
`APP_PAGES` (pour `proxy.ts` et l'auth) : on n'y écrit aucune URL en dur. Le menu du
back-office (`app/(private)/services/navigation.ts`) lit aussi `APP_PAGES`.
