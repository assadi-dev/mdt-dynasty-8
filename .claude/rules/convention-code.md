<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:code-conventions -->
# Convention de structure des pages — OBLIGATOIRE

**Chaque agent doit consulter et appliquer cette convention avant d'agir.**

Dans Next.js (App Router), une page = un dossier dans `app/`. Toute page créée ou modifiée doit respecter cette arborescence :

```
app/ma-page/
├── page.tsx                  # point d'entrée de la route
├── hooks/                    # hooks React spécifiques à cette page
├── types/                    # types et interfaces TypeScript de la page
├── services/                 # fonctions utilitaires, appels API, accès données
├── components/               # composants propres à la page
│   ├── form/                 # si la page comporte un ou plusieurs formulaires
│   ├── table/                # tableaux de la page
│   └── modal/                # modals de la page
└── tests/                    # tests unitaires (*.test.ts[x]) et e2e (*.e2e.ts)
```

Règles :

1. **Réutilisation d'abord** : avant de créer une modal ou un tableau, TOUJOURS vérifier qu'il n'en existe pas déjà un réutilisable (dans `components/shared/` et `components/ui/` à la racine du projet, ou dans les autres pages). Si un composant sert à 2+ pages, le promouvoir dans `components/shared/` plutôt que le dupliquer (cf. section « Composants partagés »).
2. Ne créer les sous-dossiers que s'ils ont du contenu (pas de dossiers vides) — mais dès qu'un hook/type/service/formulaire existe, il va dans le bon dossier, jamais en vrac dans `page.tsx`.
3. **Tests unitaires** : vitest, fichiers `*.test.ts` / `*.test.tsx` dans `tests/`.
4. **Tests e2e** : Playwright (`@playwright/test`), fichiers `*.e2e.ts` dans `tests/`. Lancer avec `npm run test:e2e`. Si Playwright n'est pas installé dans le projet, l'installer avant d'écrire les tests.
5. Les dossiers `hooks/`, `types/`, `services/`, `components/`, `tests/` ne génèrent pas de routes : seul `page.tsx` (et les fichiers de convention Next) est routé — la colocation est sûre.

## Métadonnées et props des pages

Les deux helpers viennent de `lib/page-metadata.ts`.

6. **Métadonnées** : toute page (et tout layout qui définit un titre) exporte une
   fonction `generateMetadata(): Metadata` **synchrone** qui retourne
   `generateTitleMetadata({ title, description? })` — jamais d'objet
   `export const metadata`, pas d'`async`/`await` inutile. Le helper produit
   `"<APP_NAME> - <title>"` : ne jamais écrire le titre à la main ni utiliser
   `title.template` dans un layout (le nom de l'app serait doublé). Le titre et la
   description d'une page viennent du registre `APP_PAGES`
   (`convention-pages-routes.md`), pas d'un littéral.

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
   ```

   Seule exception : un titre qui dépend des paramètres ou d'une donnée chargée. La
   fonction devient alors `async` (pour `await params`) et retourne `Promise<Metadata>`,
   mais l'appel au helper reste identique.

   ```tsx
   export async function generateMetadata({ params }: PageProps<{ id: string }>): Promise<Metadata> {
       const { id } = await params
       const property = await PropertiesServicesImpl.getById(id)
       return generateTitleMetadata({
           title: property.name,
       })
   }
   ```

7. **Props d'une page avec paramètres** (segment dynamique `[id]` et/ou `searchParams`) :
   typer avec `PageProps<Params, SearchParams>` **importé** depuis `@/lib/page-metadata`.
   `params` et `searchParams` sont des `Promise` : toujours les `await`.

   ```tsx
   import { type PageProps } from "@/lib/page-metadata"

   export default async function Page({ params, searchParams }: PageProps<{ id: string }>) {
     const { id } = await params
     const { onglet } = await searchParams
     // …
   }
   ```

   Ne pas confondre avec le helper global `PageProps<"/route">` généré par Next : l'import
   explicite depuis `@/lib/page-metadata` est obligatoire. Une page sans paramètre n'a pas
   besoin de props.

## Composants partagés (`components/` à la racine)

8. **Répartition de `components/`** :

   | Dossier | Contenu |
   |---|---|
   | `components/ui/` | primitives shadcn / Base UI (ajoutées via `shadcn add`), sans logique propre au projet |
   | `components/shared/` | **tout composant réutilisable dans plusieurs contextes** (plusieurs pages, ou une page et un layout / une modal) : champs de formulaire (`Inputs/`), modals génériques (`Modals/`), dropdowns (`Dropdown/`), galerie (`light-gallery/`)… |
   | `components/` (fichiers à plat) | providers et briques globales de l'app (`providers.tsx`, `theme-provider.tsx`…) — un nouveau composant réutilisable n'y va pas, il va dans `shared/` |

9. **Quand un composant devient « shared »** : dès qu'il sert (ou servira à coup sûr) dans
   2+ contextes. Utilisé par une seule page, il reste dans `app/<page>/components/`. Au
   moment où une deuxième page en a besoin, on le **déplace** (`git mv`) dans
   `components/shared/` et on met à jour les imports — jamais de copie.
10. **Organisation** : un dossier par famille de composants (`components/shared/<Famille>/`),
    avec ses tests dans `components/shared/<Famille>/tests/` (vitest, cf. règle 3). Entre
    fichiers d'une même famille : imports relatifs. Depuis l'extérieur : l'alias complet,
    p. ex. `@/components/shared/Inputs/input-field`. Un composant `shared/` ne contient
    aucune règle métier, n'importe rien de `app/` ni de `features/`.
<!-- END:code-conventions -->
