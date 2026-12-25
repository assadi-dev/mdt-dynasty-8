@AGENTS.md

# Dynasty 8 — V2

Application de l'agence immobilière **Dynasty 8** pour un serveur GTA RP (Flashback WL).
C'est la **V2** d'une app déjà utilisée en production (V1 : `dynasty8.mdt-flashbackwl.fr`).
La V1 sert de **référence de données et de fonctionnalités**, pas de référence visuelle :
les écrans sont entièrement repensés dans la maquette V4.

L'app a deux parties :

| Partie | Accès | Rôle |
|---|---|---|
| **Catalogue** | public, sans compte | vitrine des biens (accueil, liste, fiche bien, décorateurs) |
| **Back-office (BO)** | employés authentifiés | gestion de l'agence : biens, locations/ventes, clients, équipe, comptes, RBAC |

L'app est aussi un **serveur MCP** (`POST /api/mcp`, `features/mcp/`) : des assistants IA lisent clients, employés et
locations/ventes au nom d'un employé (OAuth ou jeton personnel, permission `mcp:read`), et changent le statut des
locations/ventes (`mcp:write`). Les outils n'appellent que les `services.ts` des features, sans règle métier propre. Lire
`decisions/serveur-mcp.md` avant d'y toucher.

Tout le contenu (UI, code métier, commits, docs) est en **français**.

---

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, **pnpm** ; PostgreSQL 17 + Drizzle ; Better Auth ; shadcn/ui +
Tailwind v4 ; TanStack Query v5 et Table v9 ; nuqs ; Zod 4 + React Hook Form ; Vitest et Playwright. Détail par
bibliothèque (uploads, recadrage, texte riche, PDF, carte, S3, MCP) : `docs/stack.md`, à lire avant de toucher à l'une d'elles.

- `proxy.ts` à la racine remplace `middleware.ts`. Lire le guide concerné dans `node_modules/next/dist/docs/` avant
  d'écrire du code Next.
- shadcn/ui v4 sur **Base UI** (`@base-ui/react`, style `base-nova`, pas Radix) ; Tailwind v4 sans `tailwind.config.ts`
  (config dans `app/globals.css`) ; `cn` vient du paquet `cn`. Ajouter un composant : `pnpm dlx shadcn@latest add <composant>`.
- TanStack Table **v9** : API différente de la v8, vérifier la doc.
- Client `db` : `@/db` ; schémas : `@/db/schemas`.
- Un formulaire reprend le **même schéma Zod** que le DTO de sa feature.
- `pdfjs-dist` reste à la version exacte de celle de `react-pdf` (sinon le build de production échoue).

## Commandes

```bash
pnpm dev                 # serveur de dev
pnpm build               # build de prod (inclut le typecheck)
pnpm typecheck && pnpm lint
pnpm test                # vitest (watch) — fichiers **/tests/**/*.test.ts[x]
pnpm test:e2e            # playwright — fichiers **/tests/**/*.e2e.ts, lance `pnpm dev`
pnpm format              # prettier (+ tri des classes Tailwind)
```

Toujours vérifier la doc à jour via `ctx7` avant d'utiliser l'API d'une lib.

## Infra locale

```bash
docker compose up -d     # postgres, minio, pgadmin (:8336)
pnpm db:generate         # générer une migration Drizzle depuis les schémas
pnpm db:migrate          # appliquer les migrations
pnpm db:seed             # données de départ (idempotent)
```

- **Jamais de SQL de migration écrit à la main.** Tout nouveau fichier de schéma est exporté par
  `database/drizzle/schemas/index.ts`.
- `deletedAt` = suppression douce, filtrée par les repositories de lecture.
- `pnpm db:import-v1` est remplacé par l'outil Tauri : relancé, il double les biens.
- Autres commandes (reprise V1, auth, jetons MCP), variables d'env et base : `.claude/rules/infra-locale.md`.

---

## Code

Les règles `.claude/rules/convention-*.md` priment sur ce fichier : pages, features, routes API, requêtes, registre
`APP_PAGES`, permissions Claude. Dossiers : `app/` (UI et routes), `features/` (toute la logique métier), `components/`,
`lib/`, `constants/` (textes), `core/`, `database/drizzle/`.

`app/(public)/` : pages publiques. `app/(private)/` : back-office, protégé par `proxy.ts` **et** par la vérification des
droits dans les `services.ts` (le proxy seul ne suffit pas). `app/(setup)/` : création du premier Admin.

## Domaine : droits et comptes

- Poste = rôle, un seul par membre. **Admin** est le seul rôle système ; le dernier Admin ne se supprime ni ne se rétrograde.
- Rôles hiérarchisés : on ne gère que les rangs inférieurs et on ne donne que les droits qu'on possède.
- Permissions `resource:action`, catalogue défini dans le code ; vérifiées **uniquement dans les `services.ts`**
  (`AccountsServicesImpl.requirePermission`).
- Pas de scope de propriété, sauf les statistiques (`dashboard:read-team-stats`).
- Un compte est toujours rattaché à un employé ; l'admin ne choisit jamais un mot de passe.
- Toute action sensible écrit dans le journal d'audit.
- Détail (rôles par défaut, Better Auth, MCP, premier Admin, blocage et suppression) : `.claude/rules/auth-rbac.md`.

### Uploads S3

Photos d'employés (recadrage 3:4), images de biens, galerie. Tous les fichiers sont dans la
table unique `medias` (`id`, `originalName`, `size` en octets, `mimetype`, `extension`,
`key`), que les entités référencent par clé étrangère (ex. `employees.photoId`) : cf.
`decisions/medias.md`. Stocker en base la **clé d'objet** (`medias.key`), pas l'URL ; servir
via URL signée ou publique selon que le bien est publié.

## Design

- Maquette `maquette/pencil-new.pen` : **chiffrée, uniquement via le MCP `pencil`**. Lire `maquette/decisions/<écran>.md`
  avant d'implémenter une page.
- Trois thèmes (dynasty par défaut, Ivoire, lux) : **jetons sémantiques seulement**, jamais `lux-*`, une couleur en dur ni
  `primary/N`.
- Un seul bouton or plein par page ; listes en cartes sauf besoin de tri ou de colonnes.
- Liste des jetons, teintes, îlots `dark` / `isle` : `.claude/rules/design.md`.

## État du projet

- Ce qui est fait, page par page, et ce qui reste : `docs/etat-du-repo.md`. Choix et raisons : `decisions/README.md`.
- `.env` a été versionné par le passé : ses secrets sont dans l'historique git et doivent être changés si le dépôt a été
  poussé.
- Points ouverts : comptes en attente de validation (`account:validate` ?), actions de Charges / Fournitures / Fourrière.
- Démo : `pnpm db:seed-demo` (données fictives, local seulement) et vidéo de présentation (`public/videos/presentation.mp4`,
  projet `../dynasty-8-video`), en pause : `decisions/demo-et-video-de-presentation.md`.
