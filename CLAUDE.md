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

- **Next.js 16+ (App Router)** — `proxy.ts` à la racine remplace `middleware.ts`.
  Lire le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code Next.
- **Better Auth** pour l'authentification (skills `better-auth-best-practices` et
  `better-auth-security-best-practices` disponibles).
- **Drizzle ORM + PostgreSQL 17** (image pgvector).
- **Stockage S3** — MinIO en local, compatible S3 en prod.
- **shadcn/ui + Tailwind**, TanStack Table / Query, Zod, nuqs.
- Tests : **vitest** (unitaires) et **Playwright** (e2e, `npm run test:e2e`).

Toujours vérifier la doc à jour via `ctx7` avant d'utiliser l'API d'une lib.

## Infra locale

```bash
docker compose up -d     # postgres (DOCKER_DB_PORT), minio (DOCKER_S3_STORAGE_PORT / DOCKER_S3_UI_PORT), pgadmin (:8336)
pnpm db:generate         # générer une migration Drizzle depuis les schémas
pnpm db:migrate          # appliquer les migrations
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

Les exemples cités dans `convention-code-metier.md` (`features/search/`, `prospects/`,
`users/`, `@/db/schemas`) viennent d'un autre projet et n'existent pas encore ici : appliquer
le **modèle**, et adapter les chemins (`database/drizzle/schemas/`).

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
- `brainstormer` — challenge une décision (pas de code).
- `conseiller` — décision à enjeux via llm-council.

---

## État du repo (16/10/2026) — à corriger avant de coder

- Pas encore de `package.json` : l'app Next n'est pas initialisée.
- `proxy.ts` et `.env.example` sont **copiés d'un autre projet** (routes `/fourriere`,
  `/customisation`…, `APP_NAME="Beeker's Auto"`, imports `./middlewares`, `./lib/auth`,
  `./core/routers/proxy` inexistants). À réécrire pour Dynasty 8.
- **Pas de `.gitignore`** et `.env` est versionné : ajouter un `.gitignore`
  (`.env`, `node_modules/`, `.next/`, `docker/data/`, `.claude/settings.local.json`) et
  sortir `.env` de l'index.
- Points ouverts : comptes en attente de validation (`account:validate` ?), actions de
  Comptabilité / Fournitures / Fourrière, ordre Nom/Prénom à unifier entre Comptes et Employés.
