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
├── page.tsx                  # point d'entrée de la route : Server Component
├── hooks/                    # logique métier côté client : use-fetch-*, *-mutation, *-form, *-table
├── types/                    # types et interfaces TypeScript de la page
├── services/                 # un fichier par rôle : <ressources>.api.ts, .queries.ts, .utils.ts
├── mocks/                    # données fictives, tant que la page n'est pas branchée sur l'API
├── components/               # composants propres à la page
│   ├── ma-page-client.tsx    # <MaPage>Client : le composant client que page.tsx rend
│   ├── form/                 # si la page comporte un ou plusieurs formulaires
│   ├── card/                 # liste en cartes : la carte, la grille et ses états, le menu de carte
│   ├── table/                # liste en tableau : colonnes, cellules, actions de ligne
│   ├── detail/               # panneau de détail d'un élément, à côté de la liste (aside animé)
│   ├── modal/                # contenus des fenêtres de la page (<Nom>Modal), ouverts par useModalController
│   └── selection-actions/    # actions groupées de la barre de sélection multiple
└── tests/                    # tests unitaires (*.test.ts[x]) et e2e (*.e2e.ts)
```

**Pas de préfixe `_`** sur ces dossiers (`hooks/`, pas `_hooks/`) : les dossiers qui ne
contiennent pas de `page.tsx` / `route.ts` ne sont jamais routés, la colocation est sûre sans
préfixe. **Fichiers en kebab-case** (`use-client-mutation.ts`, `clients.api.ts`,
`clients-page-client.tsx`) ; les composants et les hooks exportés gardent PascalCase /
camelCase.

Règles :

1. **Réutilisation d'abord** : avant de créer une modal ou un tableau, TOUJOURS vérifier qu'il n'en existe pas déjà un réutilisable (dans `components/shared/` et `components/ui/` à la racine du projet, ou dans les autres pages). Si un composant sert à 2+ pages, le promouvoir dans `components/shared/` plutôt que le dupliquer (cf. section « Composants partagés »).
2. Ne créer les sous-dossiers que s'ils ont du contenu (pas de dossiers vides) — mais dès qu'un hook/type/service/formulaire existe, il va dans le bon dossier, jamais en vrac dans `page.tsx`.
3. **Tests unitaires** : vitest, fichiers `*.test.ts` / `*.test.tsx` dans `tests/`.
4. **Tests e2e** : Playwright (`@playwright/test`), fichiers `*.e2e.ts` dans `tests/`. Lancer avec `npm run test:e2e`. Si Playwright n'est pas installé dans le projet, l'installer avant d'écrire les tests.
5. Les dossiers `hooks/`, `types/`, `services/`, `components/`, `tests/` ne génèrent pas de routes : seul `page.tsx` (et les fichiers de convention Next) est routé — la colocation est sûre.
6. **`page.tsx` reste un Server Component**, sans `"use client"`. Dès que la page a besoin d'un
   hook client (TanStack Query, React Hook Form, `useState`, nuqs…), elle rend un **unique
   composant enfant** `<NomPage>Client`, qui porte `"use client"` et enveloppe tout ce qui en
   dépend (`components/clients-page-client.tsx`). Un composant affiche, un hook porte la logique
   métier, un service appelle l'API : jamais de `fetch` dans un composant.
7. **Données d'une ressource** (liste, fiche, création, modification, suppression) : routes API
   + TanStack Query, hooks dans `hooks/`, appels dans `services/`. Détail, nommage et
   invalidation : `convention-requetes.md` ; routes : `convention-api.md`.
   **Données fictives** : tant que la page n'est pas branchée, `mocks/<ressources>.mock.ts`
   porte des données typées et des fonctions async de même forme que l'API (mêmes schémas de
   validation, mêmes erreurs). Il n'est importé que par `services/<ressources>.api.ts`, jamais
   par un composant ou un hook ; un drapeau (`USE_<RESSOURCES>_MOCK`) choisit le mock ou le
   réseau. Passer à l'API réelle ne touche que ce dossier et `<ressources>.api.ts`.
8. **Sous-dossiers de `components/`** : `form/`, `card/` ou `table/` (selon que la liste est en
   cartes ou en tableau : « listes en cartes sauf besoin de tri / colonnes »), `modal/`,
   `detail/` (le panneau latéral d'un élément : état dans l'URL, entrée et sortie animées par Motion,
   cf. `decisions/employes.md`) et `selection-actions/`, créés seulement quand la page en a besoin (règle 2). Une modale qui contient un formulaire importe
   celui de `form/`, elle ne le redéclare pas. Les fenêtres s'ouvrent toutes par le
   `ModalProvider` de l'application : section « Fenêtres (modals) » ci-dessous.

## Métadonnées et props des pages

Les deux helpers viennent de `lib/page-metadata.ts`.

9. **Métadonnées** : toute page (et tout layout qui définit un titre) exporte une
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

10. **Props d'une page avec paramètres** (segment dynamique `[id]` et/ou `searchParams`) :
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

   **Titre affiché dans la page** (topbar) : il vient de la route (`NAV_SECTIONS`). Une page dont le
   titre dépend d'une donnée chargée (la fiche d'un client : son nom) appelle
   `usePageHeader({ title, subtitle, parentHref })`
   (`components/shared/DashboardLayout/hooks/use-page-header.ts`) ; `null` tant que la donnée charge.
   Ne pas confondre avec `generateMetadata`, qui nomme l'onglet du navigateur.

## Composants partagés (`components/` à la racine)

11. **Répartition de `components/`** :

   | Dossier | Contenu |
   |---|---|
   | `components/ui/` | primitives shadcn / Base UI (ajoutées via `shadcn add`), sans logique propre au projet |
   | `components/shared/` | **tout composant réutilisable dans plusieurs contextes** (plusieurs pages, ou une page et un layout / une modal) : champs de formulaire (`Inputs/`), modals génériques (`Modals/`), dropdowns (`Dropdown/`), galerie (`light-gallery/`), icônes maison (`Icons/`)… |
   | `components/` (fichiers à plat) | providers et briques globales de l'app (`providers.tsx`, `theme-provider.tsx`…) — un nouveau composant réutilisable n'y va pas, il va dans `shared/` |

12. **Quand un composant devient « shared »** : dès qu'il sert (ou servira à coup sûr) dans
   2+ contextes. Utilisé par une seule page, il reste dans `app/<page>/components/`. Au
   moment où une deuxième page en a besoin, on le **déplace** (`git mv`) dans
   `components/shared/` et on met à jour les imports — jamais de copie.
13. **Organisation** : un dossier par famille de composants (`components/shared/<Famille>/`),
    avec ses tests dans `components/shared/<Famille>/tests/` (vitest, cf. règle 3). Entre
    fichiers d'une même famille : imports relatifs. Depuis l'extérieur : l'alias complet,
    p. ex. `@/components/shared/Inputs/input-field`. Un composant `shared/` ne contient
    aucune règle métier, n'importe rien de `app/` ni de `features/`.

## Fenêtres (modals)

Une seule fenêtre pour toute l'application : `ModalProvider`
(`components/shared/Modals/modal-provider.tsx`, monté dans `components/providers.tsx`, sous
TanStack Query et nuqs) rend l'unique `Dialog`. Détail et raisons : `decisions/modales.md`.

14. **Une page n'importe jamais `Dialog` ni `AlertDialog`** (`components/ui/`) pour sa propre
    fenêtre, et ne garde pas d'état « ouverte / fermée » : elle l'ouvre avec
    `useModalController().open({ components: <MonContenu … /> })` (`hooks/use-modal-controller.ts`).
    Le contenu se ferme lui-même avec `close()`. Hors d'un `ModalProvider`, le hook lève.
15. **Le contenu d'une fenêtre** est un composant de `components/modal/` de la page, nommé
    `<Nom>Modal` (`ClientFormModal`, `DeleteClientsModal`), qui reçoit ses données en props
    (l'élément est créé à l'ouverture : il garde l'instantané) et se compose de briques de
    `components/shared/Modals/` :
    - **formulaire** : `FormModalContent` (titre, description, croix, `icon` facultative à
      gauche du titre : un composant `lucide-react`) enveloppe le formulaire de
      `form/`, qui garde ses boutons. La fenêtre se ferme à la réussite (`onSuccess` → `close`),
      jamais sur un échec : la saisie reste ;
    - **formulaire à en-tête libre** : `CustomFormModalContent` est identique, mais reçoit un
      `header` (n'importe quel élément qui contient un `DialogTitle`). Deux en-têtes prêts :
      `AvatarModalHeader` (avatar à gauche, puis titre et description ; `fullName` donne les
      initiales quand `src` manque ou ne charge pas, ou `initials` s'il est fourni) et `IconModalHeader` (icône dans un médaillon,
      `tone`). `FormModalContent` n'est que `CustomFormModalContent` avec `ModalHeader` ;
    - **confirmation** : `ConfirmModalContent` (titre, description, `children` pour la liste des
      éléments visés, boutons). `onConfirm` est une promesse : on y passe `mutateAsync`, qui lève en
      cas d'échec, et la fenêtre reste alors ouverte. Le toast part du hook de mutation, pas de la
      fenêtre.
16. **Réglages de `open()`** : `size` (`sm` par défaut, `md` pour une confirmation, `lg` pour un
    formulaire), `role: "alertdialog"` pour une confirmation qui interrompt (suppression : plus de
    fermeture par un clic à côté, comme `AlertDialog`), `disablePointerDismissal: true` pour un
    formulaire (un faux clic ne vide pas la saisie), `contentClassName` pour le reste.
17. **Pendant un envoi**, `useModalLock(isPending)` (`hooks/use-modal-lock.ts`) empêche Échap et le
    clic à côté de fermer la fenêtre : le résultat reste visible. Le formulaire et
    `ConfirmModalContent` l'appellent déjà.
18. **Textes** : ceux de l'entité dans `constants/<entité>.ts` ; fermer, annuler et le libellé
    d'attente par défaut dans `constants/modal.ts` (`MODAL`).

## Indicateur de chargement

19. **Tout spinner est `LoaderSpinner`** (`components/shared/Icons/LoaderSpinner.tsx`, export par
    défaut) : jamais `Loader2Icon` ni une autre icône de `lucide-react` avec `animate-spin`. Il
    porte déjà `h-4 w-4 animate-spin` — ne pas repasser `animate-spin`. Dans un bouton :
    `{isPending && <LoaderSpinner />}` avant le libellé. Sans texte à côté (chargement annoncé
    seul), utiliser `Spinner` (`components/ui/spinner.tsx`, avec `role="status"`), qui le délègue.
    Cf. `decisions/loader-spinner.md`.

## Nom d'une personne

20. **Le nom d'une personne (employé, client, compte) s'affiche toujours « Prénom Nom »**
    (« Dominic Weston »), jamais « Nom Prénom » : listes, cartes, titres, fenêtres, libellés
    d'accessibilité (`aria-label`, `getRowLabel`), toasts, initiales d'avatar. Aucun écran ni aucune
    page n'assemble `firstName` et `lastName` lui-même ni n'écrit son propre `toFullName` : on
    appelle `toFullName(personne)` et `toInitials(personne)` de **`@/lib/full-name`** (« Dominic
    Weston », « DW »), qui acceptent tout objet portant `firstName` et `lastName`. Le nom du compte
    de connexion (`user.name`) est écrit avec la même fonction. Une personne dont on n'a que le nom
    complet de la session : `showUserInitials` (`lib/user-session.ts`). Ne concerne pas l'ordre des
    champs d'un formulaire, ni les colonnes de tri (le tri par nom de famille reste `lastName`).
## Couleurs et thème

21. **Un composant n'écrit que des jetons sémantiques**, jamais une primitive `lux-*` ni une couleur en dur
    (hex, `emerald-400`…) : le site a trois thèmes (dynasty par défaut, Ivoire en clair, lux en sombre,
    `app/globals.css`) et seuls les jetons prennent la valeur du thème. `bg-background`, `text-foreground`, `bg-card`, `border-border`,
    `bg-primary` + `text-primary-foreground` (l'or **en fond**), `text-gold` (texte et icônes dorés),
    `text-meta`, `text-fg-2`, `text-danger-text`, `text-success`… ; la liste et les règles sont dans
    `CLAUDE.md`, section « Design ». Un état qui n'a pas de jeton (une teinte nouvelle) s'ajoute à
    `globals.css` avec ses valeurs **pour chaque thème** (`:root`, `.dark`, `.dynasty`), plutôt que d'écrire un hex
    dans le composant. **Une teinte, un filet ou un contour n'est jamais `primary/N`** (jaune en dynasty, invisible
    sur l'ivoire) : `bg-tint/16` et `border-tint/30` pour du décor (jamais seuls pour un état : moins de 3:1),
    `border-line` (bouton contour) ou `border-tint` plein (élément choisi, actif ou ouvert, sur une teinte),
    `border-primary-edge` (bord d'un fond `bg-primary` seulement : case cochée, interrupteur, rond d'un radio).
22. **Ce qui est posé sur une photo, la navbar flottante et le pied de page du catalogue** sont des îlots
    encre : la classe **`dark`** sur l'élément leur rend les valeurs sombres dans les deux modes. On ne la
    pose pas sur un conteneur qui mêle photo et papier (une carte avec sa légende) : seulement sur la zone
    de la photo et ses pastilles. En dynasty, la barre latérale, la navbar et le pied de page sont des îlots **verts** :
    classe **`isle`** en plus de `dark` (sans effet hors dynasty). Le critère de sortie est le contraste : texte ≥ 4,5:1
    (≥ 3:1 au-dessus de 24 px) dans **tous** les thèmes.

<!-- END:code-conventions -->
