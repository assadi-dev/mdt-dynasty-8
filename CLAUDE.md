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
- **Better Auth 1.7** (email + mot de passe, sans inscription publique) — voir la section
  « Authentification et RBAC » ; agent `auth-expert`. Serveur d'autorisation OAuth 2.1 des assistants IA :
  `@better-auth/mcp`, `@better-auth/cimd`, `@better-auth/oauth-provider`.
- **MCP** (`@modelcontextprotocol/server` v2) : le serveur qu'utilisent Claude et ChatGPT, `POST /api/mcp`
  (`features/mcp/`) — cf. `decisions/serveur-mcp.md`.
- **Drizzle ORM 0.45 + node-postgres** sur PostgreSQL 17 (image pgvector). Client `db`
  exporté par `@/db` (= `database/drizzle/index.ts`), schémas importables via
  `@/db/schemas` (= `database/drizzle/schemas/`).
- **TanStack Query v5** (`getQueryClient()` dans `lib/query-client.ts`, utilisable côté
  serveur pour prefetch + `HydrationBoundary`) et **TanStack Table v9** (API différente
  de la v8 : vérifier la doc).
- **nuqs** pour l'état d'URL. `NuqsAdapter`, `QueryClientProvider`, devtools, thème et
  `ModalProvider` (la fenêtre unique de l'app) sont regroupés dans `components/providers.tsx`,
  monté par `app/layout.tsx`.
- **Uppy 6** pour les uploads (`@uppy/core`, `@uppy/react`, `@uppy/dashboard`,
  `@uppy/aws-s3`, `@uppy/xhr-upload` pour l'envoi par le serveur (`POST /api/v1/upload`)), envoi direct
  vers S3 par URL pré-signée. Doc : https://uppy.io/docs/.
- **react-advanced-cropper 0.20** pour le recadrage d'**une** photo (décorateur en 3:4, employé et « Mon profil » en 1:1) :
  `usePhotoCropper` (`hooks/`), `PhotoCropperField` (`components/shared/PhotoCropper/`), `uploadPictureApi`
  (`lib/upload-picture.ts`) — cf. `decisions/recadrage-photo.md`.
- **TipTap 3** (`@tiptap/react`, `starter-kit`, `markdown`) pour le texte riche : `RichTextEditor` (valeur en **Markdown**, sélecteur de style : six titres, Normal, Petit ; bouton « Effacer le contenu »)
  et `RichTextContent` (rendu par `react-markdown`) dans `components/shared/RichText/` ; la description d'un bien est un document TipTap
  (`jsonb`) converti en Markdown par `lib/tiptap.ts`, sans limite de longueur — cf. `decisions/texte-riche.md`.
- **react-pdf 11** (PDF.js 6) pour lire un PDF dans l'app : `PdfViewer` (`clients/[id]/components/viewer/`), chargé par `next/dynamic` sans rendu
  serveur ; son worker vient de `pdfjs-dist`, **dépendance directe à la version exacte de celle de `react-pdf`** (6.3.289 ; sans elle, le build de production échoue) — cf. `decisions/documents-des-clients.md`.
- **Leaflet 1.9 + react-leaflet 5** pour la carte de Los Santos : composant unique
  `GtaMap` (`components/shared/Map/`), repères en coordonnées du jeu — cf. `decisions/carte.md`.
- **AWS SDK v3** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) côté serveur pour
  signer les uploads et gérer les objets. MinIO en local, compatible S3 en prod.
- **Zod 4** pour les DTO des features et la validation de l'environnement (`core/env.ts`).
- **React Hook Form 7** + `@hookform/resolvers/zod` pour les formulaires : le resolver
  reprend le **même schéma** que le DTO de la feature (`features/<x>/dto/schema.ts`),
  une seule source de vérité client/serveur.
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
pnpm db:seed             # rôles Admin/Patron/Employé, types de biens (features/property-types/data/property_types.json), types de transaction, catégories de biens (features/property-categories/data/property_categories.json), zones Nord et Sud (features/zones/data/zones.json) + premier Admin si SEED_ADMIN_EMAIL (idempotent)
pnpm db:export-v1        # export des biens de la V1 (dump + photos de dynasty-backup/) vers dynasty-backup/tools/biens/ ; n'écrit rien en base, cf. decisions/reprise-des-biens-v1.md
pnpm db:import-v1        # (remplacé par la section « Biens » de l'outil Tauri, qui met à jour au lieu de doubler) import de dynasty-backup/tools/biens/ en base + S3, biens en ligne ; relancé, il double les biens ; --dry-run vérifie sans écrire
pnpm auth:generate       # régénère schemas/auth.ts après un changement de config Better Auth
pnpm mcp:dev-client      # client OAuth de développement du serveur MCP (entrée `dynasty8` de `.mcp.json`) ; refusé hors base locale
pnpm -s mcp:dev-token <email> [minutes]   # jeton d'accès de développement au nom d'un compte (entrée `dynasty8-token`) ; refusé hors base locale
```

- Schémas Drizzle : `database/drizzle/schemas/` · migrations : `database/drizzle/migrations/`
  (cf. `drizzle.config.ts`). **Jamais de SQL de migration écrit à la main.** drizzle-kit ne lit que le
  barrel `schemas/index.ts` (sinon il verrait chaque vue deux fois) : **tout nouveau fichier de schéma doit y
  être exporté**. Vue `clients_with_counts` (clients + nombres de contrats et de documents) : lectures de `clients/`.
- Colonnes d'horodatage réutilisables : `...timestamps` (`database/drizzle/utils/timestamps.ts`,
  `createdAt` / `updatedAt` / `deletedAt`). `deletedAt` = suppression douce, filtrée par les
  repositories de lecture. Pas sur les tables Better Auth.
- `schemas/auth.ts` est généré puis complété à la main (FK `roleId`, index, types) : après
  `pnpm auth:generate`, reporter ces ajouts avant `pnpm db:generate`.
- Variables d'env : validées par Zod dans `core/env.ts` (import `ENV`, serveur uniquement) ;
  modèle dans `.env.example`. `DOCKER_*` ne servent qu'à `compose.yml`, `SEED_*` qu'au seed, `QA_*` qu'à l'agent `qa`.
- La base nommée dans `DATABASE_URL` doit exister : le conteneur ne crée que `postgres`
  (`docker compose exec postgres createdb -U <user> <base>`).

---

## Conventions — OBLIGATOIRES

Les règles détaillées vivent dans `.claude/rules/` et priment sur ce fichier :

- `convention-code.md` — structure d'une page `app/` (`hooks/`, `types/`, `services/`,
  `mocks/`, `components/{form,card|table,modal,selection-actions}/`, `tests/` — **sans préfixe
  `_`**, fichiers en kebab-case), `page.tsx` toujours Server Component qui rend `<NomPage>Client`,
  réutilisation des composants d'abord, composants réutilisables dans `components/shared/`,
  fenêtres ouvertes par `useModalController` (jamais de `Dialog` local à une page).
  Nom d'une personne toujours affiché « Prénom Nom », via `toFullName` / `toInitials` de
  `@/lib/full-name` (règle 20). Métadonnées via `generateTitleMetadata` et props des pages à paramètres via `PageProps`
  importé de `@/lib/page-metadata` (jamais le `PageProps` global de Next).
- `convention-requetes.md` — données d'une page de gestion : routes API + TanStack Query.
  `services/<ressources>.{api,queries,utils}.ts`, hooks `useFetch*` (lecture) et
  `use<Ressource>Mutation` (`create/update/remove/removeMany`), clés de requête, invalidation,
  toasts **toujours via `@/lib/toaster`** (jamais Sonner ni `components/ui/toast`) et textes
  dans `constants/`, listes paginées pilotées par l'URL (nuqs).
- `convention-code-metier.md` — structure d'une feature `features/` (`dto/`, `entities/`,
  `repositories/read|write.ts`, `mocks/`, `services.ts`). Seul `services.ts` est importé par
  l'app ; seuls les repositories touchent la base ; objets `const`, jamais de classes.
- `convention-api.md` — chaque route handler `app/api/v1/(ressources)/**/route.ts` : tout le
  corps dans un `try/catch`, et le `catch` fait uniquement `return handleApiError(error)`
  (`@/app/api/api-handlers`). Erreurs levées avec les classes de `core/http/http-errors.ts` (ou
  de `lib/errors.ts`, qui en héritent). Le handler ne valide rien : il lit le corps / la query
  (`readJsonBody`, `readSearchParams`) et appelle le service. Routes : collection au pluriel
  (`GET`, `DELETE {ids}` → `{ success, fail }`), élément et écritures au singulier (`POST`,
  `GET` / `PATCH` / `DELETE` `[id]`) ; pagination `page` / `pageSize` / `orderBy` /
  `orderDirection`. Exception : la route Better Auth.
- `convention-pages-routes.md` — toute page est déclarée dans `APP_PAGES`
  (`core/page-and-routes.ts`) à sa création : `label`, `path`, `description` (50 caractères
  max), `icon` facultative. Titre, description et route d'une page se lisent toujours dans
  ce registre, jamais en dur.
- `convention-settings.md` — permissions Claude : chemins machine dans
  `.claude/settings.local.json`, jamais dans `settings.json`.

### Organisation du code

| Dossier | Rôle |
|---|---|
| `app/` | routes et UI des pages (`convention-code.md`) ; routes API `app/api/v1/` (`convention-api.md`) ; les server actions existantes (« Mon profil ») restent, les nouvelles ressources passent par les routes API |
| `features/` | **toute la logique métier**, côté serveur (`convention-code-metier.md`) — l'app n'importe que `@/features/<feature>/services` |
| `components/` | `ui/` = shadcn · `shared/` = composants réutilisables dans plusieurs contextes (`Inputs/`, `Modals/`, `Icons/`…) ; tout spinner de chargement est `LoaderSpinner` (`shared/Icons/`), jamais `Loader2Icon` · providers |
| `lib/` | infrastructure technique transverse (`utils`, `query-client`, `auth`, `auth-client`, `errors`, `routes`, `query-string`, `http-error-message`, `toaster`) |
| `constants/` | textes de l'interface par entité (`CLIENT` : toasts `success` / `error`, libellés `button`), jamais en dur dans un composant ou un hook (`convention-requetes.md`) |
| `core/` | configuration transverse : `env.ts` (variables validées), `params.ts` (pagination, tri, `Paginated<T>`), `page-and-routes.ts` (registre `APP_PAGES` des pages), `http/` (classes d'erreurs et statuts HTTP, importables par les features) |
| `database/drizzle/` | client `@/db`, schémas `@/db/schemas`, utilitaires (`utils/`), migrations, seed |

Les features prévues (`accounts`, `roles`, `employees`, `properties`, `transactions`,
`clients`, `gallery`, `storage`, `audit`…) et leur lien avec les ressources RBAC sont
listés en section 6 de `convention-code-metier.md`. On crée une feature quand on en a
besoin, jamais de dossier vide.

### Découpage cible de `app/`

- `app/(public)/…` — pages publiques (catalogue, connexion) ; elles suivent le mode de
  l'appareil (Ivoire en clair, lux en sombre), comme tout le site.
- `app/(back-office)/…` — pages protégées par `proxy.ts` + vérification de permission côté
  serveur (le proxy seul ne suffit pas : chaque server action / route revérifie la session
  et la permission).

---

## Domaine métier

### Back-office — pages (sidebar de la maquette)

- **Tableau de bord** : Dashboard (KPIs, top 3, annonces), Trombinoscope.
- **Agence immobilière** : Biens, Biens d'exception (5 biens mis en avant, ordre fixe),
  Galerie (max 10 catégories × 10 biens ; un bien peut être dans plusieurs catégories),
  Locations - Ventes (tableau avec tri, colonnes masquables, filtres), Clients, Disponibilités.
- **Gestion de l'entreprise** : Employés, Marges, taxes et secteurs, Fournitures, Fourrière.
- **Administration** : Comptes, Rôles & permissions, Journal d'audit.
- **Mon profil** : infos, sécurité, activités, préférences (thème, déconnexion de tous les
  appareils, suppression de son compte).

### RBAC — règles décidées

- **Poste = Rôle** : un seul concept, un seul rôle par membre. Le « grade » d'un employé est
  son rôle.
- **Admin** est le seul rôle système, au-dessus de tout ; le dernier Admin ne peut être ni
  supprimé ni rétrogradé.
- **Patron** : rôle seedé par défaut avec le **contrôle total** (`resource:*`) de chaque ressource (sauf ce que le système se réserve : `transaction-stats:populate`, `import:run`, `audit-log:delete|purge|restore` ; et sauf les ressources à accorder depuis la page Rôles, `OPT_IN_RESOURCES` : `mcp`, que seul le rôle système a d'office), gérable comme les autres rôles de rang inférieur ; `seedDefaults` ne modifie jamais un Patron déjà créé, et `completeDefaultPermissions` (appelée par `pnpm db:seed`) se borne à lui **ajouter** le contrôle total des ressources sur lesquelles il n'a encore aucune ligne (une page ajoutée au catalogue depuis sa création), sans rien retirer ni redéfinir ; même règle pour le Manageur et l'Employé, jamais pour l'Admin ni les rôles `custom`.
  **Gérer les rôles (décidé le 24/11/2026)** : `role:create`, `role:update` et `role:delete` s'accordent comme toute autre action ; qui les possède crée, modifie et supprime les rôles de rang inférieur au sien, **rôles par défaut compris** (seul l'Admin, rôle système, n'est jamais modifié ni supprimé). Un rôle ne se supprime que s'il **n'a plus aucun membre** (409 sinon, pas de réaffectation : on attribue d'abord un autre rôle à ses membres depuis les Comptes). Le nom d'un rôle par défaut ne se change pas (le seed le retrouve par son nom).
- **Manageur** : rôle seedé par défaut (rang 2, entre le Patron et l'Employé), mêmes permissions de
  départ que l'Employé, gérable selon le rang comme tout rôle.
- **Employé** : rôle seedé par défaut (grade d'entrée, sous le Manageur, consultation seule),
  gérable selon le rang comme tout rôle (modifiable, supprimable sans membre), attribuable par les rangs
  supérieurs (`DEFAULT_ROLES`, `core/roles.ts`).
- **Rôles hiérarchisés (rang)** : on ne gère que les rôles/membres de rang inférieur et on
  ne donne que les droits qu'on possède. Le rang trie aussi le trombinoscope.
- **Permissions = `resource:action`** stockées en base (ex. `transaction:create`).
  Le **catalogue d'actions est défini dans le code** ; rien n'est créé depuis l'UI.
  Cocher une action coche automatiquement `:read`. **Contrôle total** : `resource:*` (ex. `link:*`)
  accorde toutes les actions de la ressource, celles ajoutées plus tard comprises ; il remplace « Tout
  cocher » dans l'éditeur de rôle, se range seul en base et se déplie à la lecture (`role:*` s'accorde comme les
  autres ; seul un contrôle total qui emporterait une action réservée au système est refusé, `audit-log:*`).
- **Pas de scope de propriété** : une action autorisée s'applique à toutes les données.
  Exception : les stats — chacun voit les siennes sauf `dashboard:read-team-stats`.
- Clés validées : `account:read|create|delete|suspend|unsuspend|reset-password|revoke-sessions|assign-role` (`account:ban` / `unban` au catalogue, sens à définir),
  `employee:read|create|update|update-photo|delete`. Les autres ressources (`property`,
  `featured-property`, `gallery`, `transaction`, `client`, `availability`, `accounting`,
  `supply`, `impound`, `role`…) sont des **propositions non validées**.

### Authentification et RBAC — implémentation

- **Better Auth** (`lib/auth.ts`) : email + mot de passe (8 car. min., aucune autre règle de composition ; `lib/password-policy.ts`), `disableSignUp`,
  cookies préfixés `dynasty8`, rate limit en base (connexion : 5/min), route
  `app/api/auth/[...all]`. Client navigateur : `lib/auth-client.ts`.
- Champs ajoutés à `user` : `roleId`, `archivedAt`. **Le blocage d'un compte n'est plus porté par
  `user`** (plus de `banned`, `banReason` ni `banExpires`, décidé le 22/10/2026) :
  il se lit dans la table `employee_suspensions` (suspension en cours = débutée, sans fin ou fin pas
  atteinte ; `database/drizzle/utils/suspensions.ts`). Un hook de création de session refuse un compte
  archivé (`ACCOUNT_ARCHIVED`) ou suspendu (`ACCOUNT_BLOCKED`) ; `AccountsServicesImpl` refuse aussi, à
  chaque requête, un compte suspendu ou archivé qui a déjà une session ouverte. **Pas de changement de mot de passe forcé**
  (règle supprimée) : un mot de passe temporaire reste valable tant que son titulaire ne le
  change pas.
- **RBAC maison** : tables `roles` (nom, rang `level` — 0 = le plus haut —, `kind`
  `system|default|custom`, suppression douce) et `role_permissions`. Catalogue typé dans
  `features/roles/entities/permissions.ts` ; le rôle `system` (Admin) reçoit tout le
  catalogue sans ligne en base ; seules les actions de `SYSTEM_ONLY_PERMISSIONS` lui sont réservées.
- **Assistants IA (MCP)** : `POST /api/mcp`, jeton OAuth vérifié par `requireMcpAuth` ; son `sub` passe dans
  `AccountsServicesImpl.runAsUser`, que `getCurrentUser` lit à la place du cookie (mêmes contrôles : compte archivé,
  suspendu, rôle). Les actions sensibles du compte exigent toujours le cookie. Page d'autorisation `/autorisation`. **Tout l'accès demande `mcp:read`** (le rôle
  système l'a d'office), vérifiée à chaque requête dans `McpServicesImpl.handle` (403 sinon, jetons déjà émis compris) ; `/autorisation` ne propose alors que de
  revenir à l'application. Qui l'a génère un jeton à son nom (de 1 h à 12 mois, ou « Jamais » = 10 ans) dans « Mon profil › MCP » (`POST /api/v1/mcp-token`,
  `account.mcp-token-created`) ; sans elle, l'onglet est masqué. **Écrire demande en plus `mcp:write`** (opt-in elle aussi) et la permission de la donnée :
  seuls `set_transaction_status` et `set_many_transactions_status` écrivent (statut des locations et ventes, `transaction:update`).
- **Vérification des droits** : uniquement dans les `services.ts`, via
  `AccountsServicesImpl.requireUser()` / `requirePermission("resource:action")`, qui lèvent
  `UnauthenticatedError` (401) ou `ForbiddenError` (403).
  Ces erreurs, et `ValidationError` (400), sont dans `lib/errors.ts` et héritent des
  classes HTTP de `core/http/http-errors.ts` : `handleApiError` en tire le statut et une
  `reason` stable (`ERROR_REASON`).
  Règles de rang : `RolesServicesImpl.canManage` / `canGrant` / `withImpliedRead`.
- **proxy.ts** : contrôle optimiste du cookie sur `/dashboard/*`, redirection vers
  `/connexion?callbackUrl=…` (`lib/routes.ts`).
- **Premier Admin** : `SEED_ADMIN_EMAIL=… SEED_ADMIN_GENDER=male|female pnpm db:seed` (nom,
  téléphone : `SEED_ADMIN_NAME`, `SEED_ADMIN_PHONE`) ; sans `SEED_ADMIN_PASSWORD`, un mot
  de passe généré est affiché une fois. Refusé si un Admin
  existe déjà. Alternative : la page `/creer-admin` (`app/(setup)/`, hors `(public)`) en
  **deux étapes** — 1. le compte (email, mot de passe), 2. la fiche employé (prénom, nom,
  genre, téléphone obligatoires ; date de naissance et IBAN facultatifs) —,
  accessible **uniquement tant qu'aucun compte de rôle `system` n'existe** (sinon retour à
  `/connexion`) ; en sens inverse, `(public)` renvoie vers elle tant qu'il n'y a pas d'Admin
  (`redirectIfNoAdminAccount` / `redirectIfAdminAccountExists`, `lib/redirection.ts`).
  L'email du premier Admin est libre (format email seulement, forcé en minuscules).

### Comptes et employés

- **Employé** = fiche RH (nom, prénom, genre — obligatoire —, secteurs, affectation (zones, facultative, plusieurs), IBAN, téléphone, photo 3:4).
  **Compte** = son login optionnel (0..1) ; un compte est toujours rattaché à un employé
  (`employees.userId`). Le grade n'est pas sur la fiche : c'est le rôle du compte lié. Login = email en minuscules ; convention des comptes employés : `prenom.nom@dynasty8.us`.
- **Bloquer** (action normale) : motif obligatoire, durée (une fin, ou indéterminée jusqu'à la levée), déblocage auto, coupe les sessions.
- **Supprimer** (par un administrateur) = archiver + anonymiser : identité/login/mdp effacés ; ventes, biens, clients
  et journal d'audit conservés et rattachés à « Compte supprimé #000X ».
  **Se supprimer soi-même** (Mon profil › Préférences, mot de passe redemandé) : le compte
  disparaît de la base, la fiche employé est archivée (`deletedAt`) ; le dernier Admin ne le peut pas.
- **Mot de passe** : l'admin ne le choisit jamais ; mot de passe temporaire généré, affiché
  une fois. Aucun changement forcé : le titulaire peut le changer, rien ne l'y oblige.
- Toute action sensible écrit dans le **journal d'audit**.

### Uploads S3

Photos d'employés (recadrage 3:4), images de biens, galerie. Tous les fichiers sont dans la
table unique `medias` (`id`, `originalName`, `size` en octets, `mimetype`, `extension`,
`key`), que les entités référencent par clé étrangère (ex. `employees.photoId`) : cf.
`decisions/medias.md`. Stocker en base la **clé d'objet** (`medias.key`), pas l'URL ; servir
via URL signée ou publique selon que le bien est publié.

---

## Design

- Maquette : `maquette/pencil-new.pen` — **fichier chiffré, uniquement via le MCP `pencil`**
  (jamais `Read`/`Grep`). En cas d'erreur « transport not connected », voir
  `maquette/decisions/pencil-reconnect.md`.
- Décisions par écran : `maquette/decisions/*.md` (IDs de frames + choix validés).
  Les lire avant d'implémenter la page correspondante.
- Design system **à trois thèmes**, **implémenté dans `app/globals.css`** (Tailwind v4) : **dynasty**, le
  thème **par défaut de tout le site** (`.dynasty` : ivoire, vert `#18713C`, jaune `#F2C335`, encre `#141412`,
  `maquette/palette-dynasty.md`, `decisions/theme-dynasty.md`), **Ivoire**, le clair (`:root`, fond `#F1EDE4`,
  `maquette/palette-ivoire.md`), et **lux**, le sombre (`.dark`, `maquette/design-tokens-v4.md`). Le thème se
  choisit par `next-themes` (« Mon profil › Apparence », `ThemeSelect` dans les barres du catalogue et du back-office, et l'entrée « Apparence » du
  menu du compte, qui ouvre une fenêtre avec la liste et « Appliquer » : `components/shared/ThemeSelect/`, Système / Clair / Sombre / Dynasty ; « Système » suit l'appareil, Clair ou Sombre,
  jamais Dynasty). `.dynasty` vient **après** `:root` et `.dark` dans `globals.css` : spécificité égale, le plus tardif
  gagne. Tokens et guide pour l'agent : `maquette/open-design/dynasty-8-lux/`. **État (23/11/2026)** : jetons,
  sélecteur, défaut et îlots verts (classe `isle` : barre latérale, navbar, pied de page) en place ; la recette
  du back-office, la relecture des bordures et quelques halos or restent à faire (`decisions/theme-dynasty.md`).
- **Couleurs : toujours les jetons sémantiques, qui prennent la valeur du mode.**
  `bg-background`, `text-foreground`, `bg-card`, `bg-secondary`, `text-muted-foreground`,
  `border-border` ; l'or **en fond** `bg-primary` (texte dessus : `text-primary-foreground`) ;
  et ceux du projet : `text-gold` (texte et icônes dorés : bronze en clair, l'or en sombre),
  `text-gold-display` (grand texte ≥ 24 px), `text-fg-2`, `text-meta`, `text-subtle`,
  `text-danger-text`, `bg-danger` / `text-danger-foreground`, `text-success`, `bg-surface-warm`,
  `bg-surface-sunk`. L'alpha prend l'échelle /8 /12 /16 /20 /25 /30 /40 /50 /65 /85 (une encre
  en alpha en clair, du crème en sombre : `border-foreground/12`, `bg-foreground/8`).
  **L'or `bg-primary` ne sert jamais de texte** (2,05:1 sur l'ivoire) : `text-gold`.
- **Teintes, contours, bords : jamais `primary/N`.** En dynasty `bg-primary` est le **jaune**, qui ne se lit pas
  sur l'ivoire (1,42:1) : ni texte, ni icône, ni bordure, seulement un fond avec `text-primary-foreground` dessus.
  Une **teinte décorative** : `bg-tint/16`, `border-tint/30` (un filet à 16-40 % ne passe jamais 3:1 : il ne porte
  **aucun état**) ; la bordure d'un **bouton contour** ou d'un élément **choisi, actif ou ouvert** : `border-line`
  (3,45:1 en dynasty) ou `border-tint` plein (5,19:1, sur une teinte `bg-tint/16`) ; la bordure d'un **fond `primary`**
  (case cochée, interrupteur) et d'elle seule : `border-primary-edge`. Dans Ivoire et lux ils valent l'or d'avant ; en
  dynasty le vert, le vert à 78 %, le vert plein et l'ambre. Le halo de focus (`--focus-halo`) est vert en dynasty.
- **Les primitives `lux-*`** (`--color-lux-*`) sont les valeurs **sombres fixes** ; elles ne
  servent plus qu'à définir `.dark` et les voiles sur photo (`bg-scrim-card|card-unavailable|hero-card|
  hero-vignette|hero-bottom`, `shadow-lux-nav|gold|alert-glow`, `backdrop-blur-lux-sm|lg`).
  Ne pas écrire `bg-lux-*` / `text-lux-*` dans un composant : il resterait sombre en clair.
- **Îlot encre** : tout ce qui est posé sur une photo (pastille, badge, bouton, texte sur voile),
  la navbar flottante et le pied de page du catalogue gardent leurs valeurs sombres dans les deux
  modes : on pose la classe **`dark`** sur l'élément (il reprend `.dark` pour tout son sous-arbre,
  `dark:` compris). Un logo blanc sur fond clair : `[filter:invert(1)_hue-rotate(180deg)] dark:filter-none`.
  Un menu ou popover ouvert dans un portail suit le mode de la page, sans classe de thème. **En dynasty**, la
  barre latérale, la navbar et le pied de page sont des **îlots verts** : on y pose la classe **`isle`** en plus
  (`.dynasty .isle` redéfinit les jetons de son sous-arbre ; hors dynasty elle ne fait rien) ; sur photo, un
  îlot `dark` prend l'encre `#141412` et le jaune à la place de l'or.
- Règles BO : un seul bouton or plein par page ; listes en cartes sauf besoin de tri /
  colonnes (alors tableau, cf. Locations - Ventes).

## Agents du projet

- `next-expert` — implémentation front + features, applique les conventions.
- `animation-expert` — mouvement web : Motion (`motion/react`) et GSAP, transitions de page, parallax,
  révélations au scroll, accessibilité (`prefers-reduced-motion`) ; skills `motion`, `accessible-animation`,
  `page-transition-animation` et `gsap-web` préchargés.
- `auth-expert` — Better Auth, sessions, proxy, blocage/mot de passe, RBAC côté serveur
  (skills `better-auth-best-practices` + `better-auth-security-best-practices` préchargés).
- `brainstormer` — challenge une décision (pas de code).
- `conseiller` — décision à enjeux via llm-council.
- `qa` — recette sur le site local : se connecte avec `QA_EMAIL` / `QA_PASSWORD` (`.env`), teste les
  parcours dans un navigateur (MCP Playwright de `.mcp.json`, sinon Chrome, sinon scripts Playwright ;
  bureau + mobile) et rend un rapport ; ne modifie pas le code.

---

## État du repo (16/10/2026)

- Socle auth + RBAC en place ; pages de connexion et de création du premier Admin faites.
  Page « Mon profil » faite (changement de mot de passe et d'email réels, fiche employé en
  base — cf. `decisions/employes.md` ; journal d'activité **réel** depuis le 22/11/2026, cf.
  `decisions/profil.md`). Le premier Admin se crée avec sa fiche employé, en deux étapes
  (cf. `decisions/premier-admin.md`). Page « Trombinoscope » faite : cartes portrait, route
  `GET /api/v1/employees/team` (session seule, aucune donnée RH), tri par date de création décroissante (les derniers arrivés d'abord ; `orderBy=rank` reste possible) ; un clic sur une carte ouvre la fiche du membre (la fiche entière demande `employee:read`) — cf. `decisions/trombinoscope.md`. Page « Comptes » (`/admin/accounts`) faite : liste `GET /api/v1/accounts` (`account:read`), « Créer un compte » (fenêtre d'ajout d'Employés), suspendre / lever (fenêtres d'Employés), attribuer un rôle, mot de passe généré (`POST /api/v1/employee/[id]/password`), déconnecter tous les appareils (`POST /api/v1/employee/[id]/revoke-sessions`), modifier (fenêtre d'Employés), supprimer (compte supprimé, fiche archivée), actions groupées (suspendre, lever, attribuer un rôle — `POST /api/v1/employees/role` —, déconnecter — `POST /api/v1/employees/revoke-sessions` —, supprimer) et « Tout déconnecter » (`POST /api/v1/employees/revoke-all-sessions`) ; pas encore de panneau de détail — cf. `decisions/comptes.md`. Feature `clients` en place :
  schéma, repositories, service CRUD + suppression multiple, routes API, hooks TanStack Query et
  page `/clients` en cartes (BO V4, trame `ntHuv`) et fiche `/clients/[id]` (vue bento, trame `G5XW7D`)
  branchées sur l'**API réelle** (ajout, modification, suppression en base ; contrats et documents
  encore fictifs ; mock via `NEXT_PUBLIC_USE_CLIENTS_MOCK=true`) — cf. `decisions/clients.md` et
  `maquette/decisions/bo-clients.md`. Features `property-types` (types de biens, seedés par
  `pnpm db:seed`) et `property-categories` en place : tables, services CRUD, routes API, et la page `/dashboard/property-types-and-categories`
  (onglets Types / Catégories, tableau, interrupteur de visibilité sur chaque onglet, actions groupées « Visible » et « Supprimer », ressource RBAC
  `manage-property-types-and-categories`) ; la table des types n'a plus de `position` (migration `0026`, l'ordre d'affichage est géré
  ailleurs : les listes trient par nom) — cf. `decisions/types-et-categories-de-biens.md` et `decisions/page-types-et-categories.md`. Même
  chose pour `transaction-types` (types de transaction, seedés ; valeurs à fournir) — cf.
  `decisions/types-de-transaction.md`. Feature `zones` (secteurs) en place (10/11/2026) : table, service, routes API `/api/v1/zone(s)` et onglet « Secteurs » de la page « Marges, taxes et secteurs » (tableau, recherche, tri par nom ou date d'ajout, ajout, modification, suppression, actions groupées ; Patron : contrôle total `zone:*`) — cf. `decisions/zones.md` et `decisions/page-charges.md`. Tables `properties` et `property_photos` (migration `0008`),
  features `properties` et `property-photos` (CRUD, liste filtrée, ordre — la première photo est la couverture —, restauration sous
  30 jours) et leurs routes API en place ; le formulaire d'ajout de bien (ses quatre étapes sont faites, la dernière, les photos, avec Uppy et Swapy : `decisions/photos-formulaire.md`) appelle l'**API réelle** (les mocks de `properties/mocks/` ne servent qu'aux tests, aucune variable d'environnement ne les active) ; il envoie ses photos au clic sur « Publier le bien » (fenêtre d'attente sans
  fermeture, une requête par photo, id du média rendu par la route), puis crée le bien en une requête ; la modification d'un bien pose de même sa liste entière de photos (`PATCH /property/[id]` avec `photos`, une transaction côté `property-photos`, adresses signées à la lecture) — cf.
  `decisions/photos-formulaire.md`, `decisions/table-properties.md` et `decisions/photos-des-biens.md`. La page `/properties` (liste des biens, vue tableau par défaut : `DataTable` branché sur `GET /api/v1/properties`) a sa barre d'outils, son panneau « Filtres » (cinq listes, brouillon puis « Appliquer »), ses cellules (vignette avec image de secours, interrupteurs Disponible / En ligne, menu « ⋮ ») et les actions groupées (disponible / indisponible, visible / masqué, suppression ; `POST /api/v1/properties/available` et `/online`), et sa **vue cartes** à défilement infini (`?vue=cartes`) — cf. `decisions/liste-des-biens.md` et `maquette/decisions/bo-biens.md`. La feature
  `transactions` (locations et ventes : table `transactions`, marge et taxes figées en JSON, total recalculé par le serveur, routes
  `/api/v1/transaction(s)`) est en place côté serveur, et la page `/sales-locations` affiche le tableau (recherche, filtres, suppression), avec la fenêtre d'**ajout en 3 étapes** (client / bien / taxes, transaction, récapitulatif au prix détaillé), reprise par la **modification** (préremplie, tout se corrige sauf le vendeur et la date ; marge et taxes non changées gardent leurs taux) — cf.
  `decisions/transactions.md`, `decisions/liste-des-locations-ventes.md`, `decisions/formulaire-locations-ventes.md` et la maquette de la fenêtre d'ajout (`maquette/decisions/bo-locations-ventes.md`). Le service
  S3 (`features/storage` : `put`, `putMany`, `remove`, `removeMany`, `exists`, `existsMany`, `presign`, `clear`, `delete` du bucket, testé sur MinIO) est en
  place, sans route propre — cf. `decisions/stockage-s3.md`. La feature `medias` (`create`, `getById`,
  `getByKey`, `getFileByKey`, `delete`, `deleteMany`, `deleteByKey`, `deleteManyByKeys`, `deleteWithFileByKey`,
  `deleteManyWithFilesByKeys`) est en place ; `GET /api/v1/media?key=…` rend le contenu d'un fichier **en flux et par morceaux** (`Range` → 206, vidéos comprises, `StorageServices.read`) ; **publique pour les photos des biens en ligne et celles des décorateurs** (le catalogue), session exigée pour tout autre fichier ; la route d'envoi l'appelle (`create` après `putMany`,
  pour les seuls fichiers écrits) — cf. `decisions/medias.md`. La route
  `POST /api/v1/upload/pictures?prefix=<dossier>` (multipart, un ou plusieurs fichiers ; `prefix` = une valeur de
  `S3_STORAGE_PREFIXES`, `core/storage.ts` : `photos/decorators`, `photos/properties`, `photos/employees`, `photos`…) envoie les photos
  directement sur S3 par `putMany` et rend `{ success, fail }` avec les clés `{dossier}/{timestamp}.{ext}`
  (`photos/decorators/1760875200000.jpg`) ; le circuit par le disque de la feature
  `uploads` (`chunk/`) n'est plus appelé par la route — cf. `decisions/reception-des-fichiers.md`. Feature
  `decorators` en place côté serveur (31/10/2026) : table `decorators` (migration `0021`), CRUD, photo facultative
  (`PATCH /decorator/[id]/photo`), suppression multiple, routes `/api/v1/decorator(s)` ; `GET /api/v1/decorators` (fiche entière, coordonnées comprises) se lit sans compte et sert le back-office ;
  la page publique **`/decorators`** (06/11/2026 : panneau de recherche (500 ms après la frappe) et de tri (4 choix, nom de A à Z par défaut), état dans l'URL, défilement infini, préchargée, trame à vérifier) lit `GET /api/v1/decorators/catalog`, publique, en projection `PublicDecorator` sans coordonnées, dont la recherche ne porte que sur le prénom, le nom et le type de décoration ; un clic sur une carte ouvre la fenêtre du décorateur, qui lit sa fiche à la demande par `GET /api/v1/decorator/[id]/catalog` (publique, **coordonnées comprises** depuis le 11/11/2026, absentes des listes) ; la page du back-office
  `/dashboard/decorators` (tableau `DataTable` + panneau de détail, **API réelle**, mock via
  `NEXT_PUBLIC_USE_DECORATORS_MOCK=true`) lit la liste et supprime (ligne, panneau, sélection) ; l'ajout et la
  modification (une seule fenêtre en trois étapes, recadrage de la photo avec aperçu) et « Changer la photo »
  (fenêtre dédiée) sont faits — trame validée :
  `maquette/decisions/bo-decorateurs.md`, cf. `decisions/decorateurs.md`.
- Feature `client-documents` en place (10/11/2026) : table `client_documents` (migrations `0030` et `0031`, titre et description nullable), la vue
  `clients_with_counts` compte `documentCount` ; routes `GET /api/v1/client/[id]/documents`, `POST …/document` (un fichier : PNG, JPG, WebP, AVIF,
  PDF, 5 Mo, sans recadrage) et `DELETE …/document/[documentId]` (`client:read` / `client:update-documents`). L'onglet Documents de la fiche `/dashboard/clients/[id]`
  (**API réelle**, trame `o4kbD`) liste les fichiers en bento (recherche, pagination), l'ajout est une fenêtre **multiple (10 fichiers au plus) en 2
  étapes** (fichiers, puis titre et description de chacun ; clic extérieur désactivé), un clic sur une carte ouvre l'aperçu (image dans la visionneuse
  `react-photo-view`, PDF dans un lecteur à pages continues avec zoom, responsive, par `react-pdf`, avec `pdfjs-dist` en dépendance directe) avec « Supprimer » — cf. `decisions/documents-des-clients.md` (fenêtres à dessiner dans la maquette).
- Feature `gallery` en place (05/11/2026) : tables `gallery_categories` et `property_galleries` (migration `0025`),
  catégories = `property_categories` (10 max, 10 biens chacune), publication d'un bloc (`PATCH /api/v1/gallery`), lecture du
  back-office (`GET /api/v1/gallery/manage`), choix de la page (`GET /api/v1/gallery/options`), lecture publique
  (`GET /api/v1/gallery`) ; la page `/dashboard/manage-catalog` (brouillon, glisser-déposer, fenêtres d'ajout, barre de publication,
  **API réelle**) est faite ; la section « La galerie » de l'accueil affiche la galerie publiée (lecture publique, mock optionnel par
  `NEXT_PUBLIC_USE_GALLERY_MOCK=true`) — cf. `decisions/galerie.md`.
- Feature `featured-properties` en place côté serveur (06/11/2026) : table `featured_properties` (migration `0029`, 5 positions
  garanties par la base, la 1ʳᵉ est la grande carte), publication d'un bloc (`PATCH /api/v1/featured-properties`), lecture du
  back-office (`…/manage`), choix de la page (`…/options`, catégories et types visibles) ; la section « Nos Biens d'Exception » de
  l'accueil lit les biens publiés (mock optionnel par `NEXT_PUBLIC_USE_FEATURED_PROPERTIES_MOCK=true`). La page
  `/dashboard/manage-property-exceptions` est faite (choix filtré par catégorie, type et nom, aperçu de la mosaïque, ordre par
  glisser-déposer, **API réelle**), à comparer à la trame `St06k` — cf. `decisions/biens-d-exception.md`.
- Catalogue public `/properties` fait (06/11/2026) : en-tête et compteur, barre de filtres (recherche + bouton « Filtres »
  qui ouvre un popover : listes de la Galerie de l'accueil + « Trier par », « Réinitialiser » / « Appliquer » ; état dans l'URL par nuqs, relu côté serveur par `createLoader`),
  grille de `PropertyGalleryCard` en **défilement infini** (première page préchargée côté serveur). Lecture **publique**
  `GET /api/v1/properties/catalog` (`PropertiesServicesImpl.catalogCollections`) : biens en ligne avec une photo, projection
  `{ id, name, status, coverUrl }` sans prix, tri `createdAt` / `name`, `availableTotal` — cf. `decisions/catalogue-des-biens.md`
  et `maquette/decisions/catalogue-biens.md` (libellés à revérifier, animations à faire).
- Fiche publique `/properties/[id]` faite (06/11/2026) : en-tête (nom, accroche, état, type, catégorie, prix isolés), galerie
  (photo principale + rail de 5 vignettes, « +N », visionneuse `react-photo-view` `PhotoSlider`), Description et Localisation
  (`GtaMap` interactive, centrée sur le repère) seulement si le bien en a, Biens similaires lus par `GET /api/v1/property/[id]/catalog/similar` (11/11/2026 : biens en ligne de la même catégorie ou du même type, jamais le bien lui-même ; 5 rendus, 4 montrés ; section masquée sans résultat) ; pas de
  section « Caractéristiques ». Lecture **publique** dédiée `GET /api/v1/property/[id]/catalog`
  (`PropertiesServicesImpl.catalogDetail`, même règle « bien catalogué ») ; lue une fois par requête (`cache` de React) pour
  `generateMetadata` et le préchargement ; **même 404** (`not-found.tsx`, `noindex`) pour un id inconnu ou mal formé, un bien
  supprimé, hors ligne ou sans photo — cf. `decisions/fiche-du-bien.md` et `maquette/decisions/fiche-bien-catalogue.md`
  (mise en page à vérifier sur `HJoQI`, animations à faire).
- Serveur MCP, premier essai (24/11/2026, branche `feat/serveur-mcp`) : route `POST /api/mcp` protégée par OAuth 2.1 (Better Auth 1.7.27),
  routes de découverte `app/.well-known/`, page `/autorisation`, six outils en lecture seule (`list_clients`, `get_client`, `list_transactions`, `get_transaction`, `list_client_transactions`,
  `get_filter_options`), migration `0038` ; **parcours complet et outils vérifiés en local** (navigateur, jeton, rôles Admin et Employé) ; **essayé avec Claude et
  ChatGPT : fonctionnel** (24/11/2026) ; carte « Jeton MCP » dans Mon profil › MCP — cf. `decisions/serveur-mcp.md`.
- Serveur MCP, employés et statuts (27/11/2026, branche `feat/mcp-employes-statuts`) : `list_employees` et `get_employee` (fiche complète, IBAN compris,
  sans adresse de photo), `grades` dans `get_filter_options`, et les deux premiers outils qui écrivent, `set_transaction_status` /
  `set_many_transactions_status` (`mcp:write` + `transaction:update`) ; vérifié sur une copie de la base locale, **pas encore avec un client réel** —
  cf. `decisions/serveur-mcp.md`.
- Feature `imports` en place (19/11/2026) : reprise des biens (`POST /api/v1/import/property` : retrouvés par leur nom, mis à jour ou créés) et des locations et ventes de la V1 par `POST /api/v1/import/transaction` (chaque transaction et chaque bien repris inscrit son ajout dans `audit_logs`, à sa date de création de la V1, créé ou mis à jour à la relance — 24/11/2026 : auteur = le vendeur pour une transaction, la session pour un bien ; les décorateurs et employés, créés par l'API ordinaire, datent leur ligne de la création imposée pour le rôle système ; permission `import:run`,
  **réservée au rôle système**), appelée par l'outil Tauri de `dynasty-backup/tools` ; idempotente, sans traçabilité des identifiants (les fiches se
  retrouvent par leur identité), vendeurs supprimés de la V1 repris en fiches archivées, clients « entreprise » — cf. `decisions/reprise-des-biens-v1.md`.
- `.env` a été versionné par le passé : ses secrets sont dans l'historique git et
  doivent être changés si le dépôt a été poussé.
- Pas encore implémentés : journal d'audit (depuis le 21/11/2026 la table `audit_logs`, le catalogue et le service d'écriture existent, les clients, les biens, les transactions et les comptes écrivent
  dans le journal (22/11/2026, les fiches des employés, les rôles, les secteurs, les marges, les taxes, les types et catégories de biens, les décorateurs, la galerie, les biens d'exception et les liens utiles compris : `employee.*`, `role.*`, `zone.*`, `transaction-type.*`, `tax.*`, `property-type.*`, `property-category.*`, `decorator.*`, `gallery.*`, `featured-property.*`, `link.*` : toute la couverture équipe et agence est faite ; les favoris personnels sont « privé », lus du seul rôle système) et « Mes activités » lit le journal (`audit-log:read`, composant partagé `AuditLogFeed`) ; la lecture du journal d'agence (`GET /api/v1/audit-logs`, `/audit-log/[id]`, permission `audit-log:read-all`) existe côté serveur, et la page `/admin/audit-logs` (tableau, filtres, fenêtre de détail, fil mobile) la lit depuis le 22/11/2026, sans restauration ni export : `decisions/historique-des-actions.md`), règle « dernier Admin » (à poser avec les
  actions supprimer / changer de rôle), création / blocage / reset de compte côté service.
- Points ouverts : comptes en attente de validation (`account:validate` ?), actions de
  Charges / Fournitures / Fourrière. (Ordre Nom/Prénom : tranché le 22/10/2026, voir
  `convention-code.md` règle 20.)
