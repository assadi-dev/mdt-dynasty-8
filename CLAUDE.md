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

Tout le contenu (UI, code métier, commits, docs) est en **français**.

---

## Stack

- **Next.js 16 (App Router)**, React 19, TypeScript strict, **pnpm**. `proxy.ts` à la
  racine remplace `middleware.ts`. Lire le guide concerné dans
  `node_modules/next/dist/docs/` avant d'écrire du code Next.
- **shadcn/ui v4 sur Base UI** (`@base-ui/react`, style `base-nova`, pas Radix) +
  **Tailwind v4** (config CSS dans `app/globals.css`, pas de `tailwind.config.ts`).
  `cn` vient du paquet `cn` (remplace clsx + tailwind-merge). Ajouter un composant :
  `pnpm dlx shadcn@latest add <composant>`.
- **Better Auth** pour l'authentification — *à installer* (agent `auth-expert`).
- **Drizzle ORM 0.45 + node-postgres** sur PostgreSQL 17 (image pgvector). Client `db`
  exporté par `@/db` (= `database/drizzle/index.ts`), schémas importables via
  `@/db/schemas` (= `database/drizzle/schemas/`).
- **TanStack Query v5** (`getQueryClient()` dans `lib/query-client.ts`, utilisable côté
  serveur pour prefetch + `HydrationBoundary`) et **TanStack Table v9** (API différente
  de la v8 : vérifier la doc).
- **nuqs** pour l'état d'URL. `NuqsAdapter`, `QueryClientProvider`, devtools et thème sont
  regroupés dans `components/providers.tsx`, monté par `app/layout.tsx`.
- **Uppy 6** pour les uploads (`@uppy/core`, `@uppy/react`, `@uppy/dashboard`,
  `@uppy/aws-s3`, `@uppy/image-editor` pour le recadrage 3:4 des photos), envoi direct
  vers S3 par URL pré-signée. Doc : https://uppy.io/docs/.
- **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) côté serveur pour
  signer les uploads et gérer les objets. MinIO en local, compatible S3 en prod.
- Zod — *à installer au besoin*.
- Tests : **Vitest** + Testing Library (jsdom) et **Playwright** (chromium + mobile).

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
docker compose up -d     # postgres (DOCKER_DB_PORT), minio (DOCKER_S3_STORAGE_PORT / DOCKER_S3_UI_PORT), pgadmin (:8336)
pnpm db:generate         # générer une migration Drizzle depuis les schémas
pnpm db:migrate          # appliquer les migrations
pnpm db:studio           # Drizzle Studio
```

- Schémas Drizzle : `database/drizzle/schemas/` · migrations : `database/drizzle/migrations/`
  (cf. `drizzle.config.ts`). **Jamais de SQL de migration écrit à la main.**
- Variables d'env : `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DOCKER_DB_*`,
  `DOCKER_S3_*`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`, `S3_ENDPOINT`, `S3_BUCKET`.

---

## Conventions — OBLIGATOIRES

Les règles détaillées vivent dans `.claude/rules/` et priment sur ce fichier :

- `convention-code.md` — structure d'une page `app/` (`hooks/`, `types/`, `services/`,
  `components/{form,table,modal}/`, `tests/`), réutilisation des composants d'abord.
- `convention-code-metier.md` — structure d'une feature `features/` (`dto/`, `entities/`,
  `repositories/read|write.ts`, `mocks/`, `services.ts`). Seul `services.ts` est importé par
  l'app ; seuls les repositories touchent la base ; objets `const`, jamais de classes.
- `convention-settings.md` — permissions Claude : chemins machine dans
  `.claude/settings.local.json`, jamais dans `settings.json`.

### Organisation du code

| Dossier | Rôle |
|---|---|
| `app/` | routes et UI des pages (`convention-code.md`) ; server actions qui appellent les features |
| `features/` | **toute la logique métier**, côté serveur (`convention-code-metier.md`) — l'app n'importe que `@/features/<feature>/services` |
| `components/` | composants UI partagés (`ui/` = shadcn) et providers |
| `lib/` | infrastructure technique transverse (`utils`, `query-client`, clients S3/auth) |
| `database/drizzle/` | client `@/db`, schémas `@/db/schemas`, migrations |

Les features prévues (`accounts`, `roles`, `employees`, `properties`, `sale-locations`,
`clients`, `gallery`, `storage`, `audit`…) et leur lien avec les ressources RBAC sont
listés en section 6 de `convention-code-metier.md`. On crée une feature quand on en a
besoin, jamais de dossier vide.

### Découpage cible de `app/`

- `app/(catalogue)/…` — pages publiques ; le layout pose `className="theme-lux"`.
- `app/(back-office)/…` — pages protégées par `proxy.ts` + vérification de permission côté
  serveur (le proxy seul ne suffit pas : chaque server action / route revérifie la session
  et la permission).

---

## Domaine métier

### Back-office — pages (sidebar de la maquette)

- **Tableau de bord** : Dashboard (KPIs, top 3, annonces), Trombinoscope.
- **Agence immobilière** : Biens, Biens d'exception (5 biens mis en avant, ordre fixe),
  Galerie (max 5 catégories × 10 biens ; un bien peut être dans plusieurs catégories),
  Locations - Ventes (tableau avec tri, colonnes masquables, filtres), Clients, Disponibilités.
- **Gestion de l'entreprise** : Employés, Comptabilité, Fournitures, Fourrière.
- **Administration** : Comptes, Rôles & permissions, Journal d'audit.
- **Mon profil** : infos, sécurité, activités.

### RBAC — règles décidées

- **Poste = Rôle** : un seul concept, un seul rôle par membre. Le « grade » d'un employé est
  son rôle.
- **Admin** est le seul rôle système, au-dessus de tout ; le dernier Admin ne peut être ni
  supprimé ni rétrogradé.
- **Patron** : rôle seedé par défaut, éditable/supprimable uniquement par l'Admin.
  Le Patron crée et modifie des rôles custom mais n'en supprime jamais.
- **Rôles hiérarchisés (rang)** : on ne gère que les rôles/membres de rang inférieur et on
  ne donne que les droits qu'on possède. Le rang trie aussi le trombinoscope.
- **Permissions = `resource:action`** stockées en base (ex. `sale-location:create`).
  Le **catalogue d'actions est défini dans le code** ; rien n'est créé depuis l'UI.
  Cocher une action coche automatiquement `:read`.
- **Pas de scope de propriété** : une action autorisée s'applique à toutes les données.
  Exception : les stats — chacun voit les siennes sauf `dashboard:read-team-stats`.
- Clés validées : `account:read|create|delete|block|reset-password|assign-role`,
  `employee:read|create|update|update-photo|delete`. Les autres ressources (`property`,
  `featured-property`, `gallery`, `sale-location`, `client`, `availability`, `accounting`,
  `supply`, `impound`, `role`…) sont des **propositions non validées**.

### Comptes et employés

- **Employé** = fiche RH (nom, prénom, secteurs, IBAN, téléphone, genre, photo 3:4).
  **Compte** = son login optionnel (0..1). Login au format `prenom.nom@dynasty8.us`.
- **Bloquer** (action normale) : motif + durée obligatoires, déblocage auto, coupe les sessions.
- **Supprimer** = archiver + anonymiser : identité/login/mdp effacés ; ventes, biens, clients
  et journal d'audit conservés et rattachés à « Compte supprimé #000X ».
- **Mot de passe** : l'admin ne le choisit jamais ; mot de passe temporaire généré, affiché
  une fois, changement forcé à la prochaine connexion.
- Toute action sensible écrit dans le **journal d'audit**.

### Uploads S3

Photos d'employés (recadrage 3:4), images de biens, galerie. Stocker en base la **clé
d'objet**, pas l'URL ; servir via URL signée ou publique selon que le bien est publié.

---

## Design

- Maquette : `maquette/pencil-new.pen` — **fichier chiffré, uniquement via le MCP `pencil`**
  (jamais `Read`/`Grep`). En cas d'erreur « transport not connected », voir
  `maquette/decisions/pencil-reconnect.md`.
- Décisions par écran : `maquette/decisions/*.md` (IDs de frames + choix validés).
  Les lire avant d'implémenter la page correspondante.
- Tokens du catalogue : `maquette/design-tokens-v4.md` — palette `lux-*` scopée sous
  `.theme-lux` ; le BO garde son propre thème (`:root` / `.dark`). Le doc est écrit pour
  Tailwind 3.4 (`tailwind.config.ts`) : si le projet part sur Tailwind 4, transposer dans
  `@theme`.
- Règles BO : un seul bouton or plein par page ; listes en cartes sauf besoin de tri /
  colonnes (alors tableau, cf. Locations - Ventes).

## Agents du projet

- `next-expert` — implémentation front + features, applique les conventions.
- `auth-expert` — Better Auth, sessions, proxy, blocage/mot de passe, RBAC côté serveur
  (skills `better-auth-best-practices` + `better-auth-security-best-practices` préchargés).
- `brainstormer` — challenge une décision (pas de code).
- `conseiller` — décision à enjeux via llm-council.

---

## État du repo (16/10/2026)

- `proxy.ts` est un **placeholder** qui laisse tout passer : la protection du back-office
  arrive avec Better Auth.
- `.env.example` est encore celui d'un autre projet (`APP_NAME="Beeker's Auto"`, clés
  S3 obsolètes) : l'aligner sur les variables listées plus haut.
- `.env` a été versionné par le passé : ses secrets sont dans l'historique git et
  doivent être changés si le dépôt a été poussé.
- Points ouverts : comptes en attente de validation (`account:validate` ?), actions de
  Comptabilité / Fournitures / Fourrière, ordre Nom/Prénom à unifier entre Comptes et Employés.
