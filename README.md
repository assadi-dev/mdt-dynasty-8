# Dynasty 8 — V2

Application de l'agence immobilière **Dynasty 8** pour le serveur GTA RP **Flashback WL**.
Cette V2 remplace l'application actuellement en production
([dynasty8.mdt-flashbackwl.fr](https://dynasty8.mdt-flashbackwl.fr)).

L'application a deux parties :

| Partie | Accès | Contenu |
|---|---|---|
| **Catalogue** | public | vitrine des biens : accueil, liste, fiche d'un bien, décorateurs |
| **Back-office** | employés connectés | biens, locations et ventes, clients, équipe, comptes, rôles et permissions |

Des assistants IA (Claude, ChatGPT…) peuvent aussi consulter les données de l'agence, au nom
d'un employé, par son [serveur MCP](#serveur-mcp).

> **État actuel :** le catalogue (accueil, liste et fiche des biens, décorateurs) et le
> back-office (biens, locations et ventes, clients, équipe, comptes, rôles, journal d'audit)
> sont en place. Les fournitures et la fourrière ne sont pas commencées. Le détail est dans
> [`docs/etat-du-repo.md`](docs/etat-du-repo.md).

---

## Stack

| Domaine | Outils |
|---|---|
| Framework | Next.js 16 (App Router, `proxy.ts`), React 19, TypeScript strict |
| UI | shadcn/ui v4 sur **Base UI**, Tailwind CSS v4, lucide-react |
| Données | PostgreSQL 17, Drizzle ORM 0.45 (node-postgres), Zod 4 |
| Auth | Better Auth 1.7 (email + mot de passe) + RBAC maison |
| Client | TanStack Query v5, TanStack Table v9, nuqs |
| Assistants IA | Serveur MCP (`@modelcontextprotocol/server` v2), OAuth 2.1 par Better Auth |
| Fichiers | Stockage S3 (MinIO en local), AWS SDK v3, Uppy 6 |
| Tests | Vitest + Testing Library, Playwright |
| Outillage | pnpm, ESLint, Prettier (tri des classes Tailwind) |

---

## Prérequis

- **Node.js 24 ou plus**
- **pnpm** (v11 utilisée pour le lockfile)
- **Docker** (Postgres, MinIO et pgAdmin via `compose.yml`)

---

## Installation

```bash
# 1. Dépendances
pnpm install

# 2. Variables d'environnement
cp .env.example .env
#    puis remplir .env (voir la section « Variables d'environnement »)

# 3. Services locaux : Postgres, MinIO, pgAdmin
docker compose up -d

# 4. Créer la base nommée dans DATABASE_URL
#    (le conteneur ne crée que la base « postgres »)
docker compose exec postgres createdb -U <DOCKER_DB_USER> <nom_de_la_base>

# 5. Schéma et données initiales
pnpm db:migrate
SEED_ADMIN_EMAIL=prenom.nom@dynasty8.us pnpm db:seed

# 6. Lancer l'application
pnpm dev
```

L'app répond sur <http://localhost:3000>. `GET /api/auth/ok` doit renvoyer `{"ok":true}`.

### Premier compte Admin

`pnpm db:seed` crée les rôles **Admin** et **Patron**. Si `SEED_ADMIN_EMAIL` est
défini, il crée aussi le premier compte Admin :

- sans `SEED_ADMIN_PASSWORD`, un mot de passe généré est **affiché une seule fois**
  dans le terminal ;
- le seed est idempotent et refuse de créer un Admin s'il en existe déjà un.

Sans seed, la page `/creer-admin` permet de créer le premier Admin depuis le navigateur ;
elle n'est accessible que tant qu'aucun Admin n'existe.

L'email du premier Admin est libre (format email seulement, toujours en minuscules). Pour
les comptes employés, la convention est `prenom.nom@dynasty8.us`.

---

## Variables d'environnement

Le modèle est `.env.example`. Les variables lues par l'application sont validées au
démarrage par Zod dans `core/env.ts` : une variable manquante ou invalide fait échouer
le lancement.

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | URL Postgres, ex. `postgres://user:pass@localhost:5432/dynasty_immo_db` |
| `BETTER_AUTH_SECRET` | secret de signature, 32 caractères min. (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | URL publique de l'app (`http://localhost:3000` en local) |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | stockage S3 (MinIO en local) |
| `NEXT_PUBLIC_API_URL` | URL de l'API exposée au navigateur (optionnelle) |
| `DOCKER_DB_*`, `DOCKER_S3_*` | ports et identifiants utilisés **uniquement** par `compose.yml` |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | premier Admin créé par `pnpm db:seed` |

Ne jamais versionner `.env` : il est ignoré par git.

### Services locaux

| Service | Adresse |
|---|---|
| Postgres | `localhost:${DOCKER_DB_PORT}` |
| MinIO (API S3) | `localhost:${DOCKER_S3_STORAGE_PORT}` |
| MinIO (console) | `localhost:${DOCKER_S3_UI_PORT}` |
| pgAdmin | <http://localhost:8336> |

---

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm dev` | serveur de développement |
| `pnpm build` / `pnpm start` | build de production / lancement du build |
| `pnpm typecheck` | vérification TypeScript |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier |
| `pnpm test` | tests unitaires Vitest (mode watch) |
| `pnpm test:e2e` | tests e2e Playwright (démarre `pnpm dev` tout seul) |
| `pnpm db:generate` | génère une migration depuis les schémas Drizzle |
| `pnpm db:migrate` | applique les migrations |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm db:seed` | rôles par défaut + premier Admin |
| `pnpm auth:generate` | régénère le schéma des tables Better Auth |
| `pnpm mcp:dev-client` | client OAuth de développement du serveur MCP (base locale uniquement) |
| `pnpm -s mcp:dev-token <email> [minutes]` | jeton MCP de développement (base locale uniquement) |

Les migrations sont **toujours générées** par `pnpm db:generate`, jamais écrites à la main.

Avant la première exécution de Playwright : `pnpm exec playwright install chromium`.

---

## Serveur MCP

L'application expose un serveur [MCP](https://modelcontextprotocol.io) à l'adresse
`${BETTER_AUTH_URL}/api/mcp` (transport **Streamable HTTP**). Un assistant IA y lit les données
de l'agence **au nom d'un employé**, avec les droits de son rôle. L'adresse exacte s'affiche
dans **Mon profil › MCP**.

### Outils

| Outil | Rôle |
|---|---|
| `list_clients`, `get_client` | clients |
| `list_transactions`, `get_transaction`, `list_client_transactions` | locations et ventes |
| `list_employees`, `get_employee` | employés (fiche complète, **IBAN et date de naissance compris**) |
| `get_filter_options` | identifiants à passer aux filtres (statuts, secteurs, marges, types…) |
| `set_transaction_status`, `set_many_transactions_status` | **écrivent** : statut des locations et ventes |

Les données lues par un assistant partent chez le fournisseur du modèle.

### Droits

- `mcp:read` commande tout l'accès au serveur. Aucun rôle par défaut ne la reçoit : seul Admin
  l'a d'office, les autres l'obtiennent depuis la page Rôles.
- Chaque outil exige en plus la permission de la donnée qu'il lit (`client:read`,
  `employee:read`…).
- Écrire demande `mcp:write` et `transaction:update`.

### Connecter un assistant

- **Claude, ChatGPT** : ajouter l'adresse du serveur comme connecteur, se connecter, puis
  autoriser l'application sur la page `/autorisation` (OAuth 2.1).
- **Client qui accepte un en-tête** (Claude Code, MCP Inspector…) : générer un jeton dans
  **Mon profil › MCP** et envoyer `Authorization: Bearer <jeton>`.

  ```bash
  claude mcp add --transport http dynasty8 http://localhost:3000/api/mcp \
    --header "Authorization: Bearer <jeton>"
  ```

En développement, [`.mcp.json`](.mcp.json) déclare déjà le serveur local `dynasty8`, avec le
jeton lu dans la variable `DYNASTY8_MCP_TOKEN`. Sans `pnpm dev`, il apparaît en échec de
connexion.

### Tester en local

Le serveur se teste avec
[MCP Inspector](https://github.com/modelcontextprotocol/inspector). Rien à installer :
`npx` le télécharge au premier lancement (Node 22.23.4, 24.22.1 ou 26.12.1 au minimum,
selon la version majeure).

Il faut que `pnpm dev` tourne, et un jeton pour un compte qui a la permission `mcp:read`
(le rôle Admin l'a d'office) :

```bash
# jeton valable 60 minutes, sur une base locale uniquement
pnpm -s mcp:dev-token prenom.nom@dynasty8.us 60
```

Un jeton se génère aussi dans **Mon profil › MCP**.

#### Interface web

```bash
npx @modelcontextprotocol/inspector
```

Dans la page qui s'ouvre :

1. ajouter un serveur : transport **Streamable HTTP**, URL
   `http://localhost:3000/api/mcp` ;
2. dans ses réglages, ajouter l'en-tête `Authorization` avec la valeur `Bearer <jeton>` ;
3. se connecter, puis ouvrir l'onglet des outils.

L'Inspector enregistre l'en-tête dans `~/.mcp-inspector/mcp.json` : préférer un jeton de
courte durée.

#### Ligne de commande

```bash
export TOKEN=$(pnpm -s mcp:dev-token prenom.nom@dynasty8.us 60)

npx @modelcontextprotocol/inspector --cli http://localhost:3000/api/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/list
```

Réponse `auth_required` : jeton absent, expiré ou mal copié. Réponse 403 : le compte
n'a pas `mcp:read`. Les outils qui écrivent modifient la base du serveur interrogé.

---

## Structure

```
app/                 routes et UI des pages (+ app/api/auth pour Better Auth)
features/            logique métier côté serveur, une feature par dossier
  accounts/            utilisateur courant, requireUser / requirePermission
  roles/               rôles, rangs, catalogue des permissions
components/          composants partagés (ui/ = shadcn) et providers
lib/                 infrastructure : auth, auth-client, query-client, errors, routes
core/                configuration : env.ts (variables validées), params.ts, http/ (erreurs HTTP)
database/drizzle/    client @/db, schémas, utils (timestamps), migrations, seed
maquette/            maquette Pencil, décisions de design, design tokens
proxy.ts             protection optimiste des routes du back-office
```

Une feature suit toujours la même structure (`dto/`, `entities/`, `repositories/`,
`services.ts`, `tests/`). Le reste de l'application n'importe que
`@/features/<feature>/services`.

---

## Authentification et permissions

- **Pas d'inscription publique.** Les comptes sont créés par un membre autorisé.
- **Compte bloqué :** la connexion est refusée jusqu'à la date de fin, puis le blocage
  est levé automatiquement. Un compte archivé ne peut plus se connecter.
- **Mot de passe temporaire :** il reste valable tant que son titulaire ne le change pas ;
  aucun changement n'est forcé.
- **Rôles hiérarchisés :** un rôle par compte. **Admin** est le seul rôle système et a
  toutes les permissions ; **Patron** est créé par défaut. Un membre ne gère que les
  rôles de rang inférieur au sien et ne peut donner que les droits qu'il possède.
- **Permissions `resource:action`** (ex. `account:block`), définies dans le code
  (`features/roles/entities/permissions.ts`) et attribuées aux rôles en base.
- **Où sont vérifiés les droits :** `proxy.ts` ne fait qu'un contrôle rapide du cookie
  de session. Les droits sont vérifiés dans les services métier, avec
  `AccountsServicesImpl.requirePermission("resource:action")`.

---

## Documentation du projet

| Fichier | Contenu |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | contexte essentiel, avec renvois vers `.claude/rules/`, `docs/` et `decisions/` |
| [`.claude/rules/convention-code.md`](.claude/rules/convention-code.md) | structure d'une page dans `app/` |
| [`.claude/rules/convention-code-metier.md`](.claude/rules/convention-code-metier.md) | structure d'une feature et carte des features |
| [`decisions/serveur-mcp.md`](decisions/serveur-mcp.md) | serveur MCP : choix, outils, droits, essais |
| [`maquette/decisions/`](maquette/decisions/) | décisions d'interface écran par écran |
| [`maquette/design-tokens-v4.md`](maquette/design-tokens-v4.md) | palette et tokens du catalogue |

La maquette `maquette/pencil-new.pen` est chiffrée et s'ouvre avec
[Pencil](https://pen.dev).
