---
paths:
  - "database/**"
  - "drizzle.config.ts"
  - "compose.yml"
  - ".env.example"
  - "core/env.ts"
---

# Infra locale

```bash
docker compose up -d     # postgres (DOCKER_DB_PORT), minio (DOCKER_S3_STORAGE_PORT / DOCKER_S3_UI_PORT), pgadmin (:8336)
pnpm db:generate         # générer une migration Drizzle depuis les schémas
pnpm db:migrate          # appliquer les migrations
pnpm db:studio           # Drizzle Studio
pnpm db:seed             # rôles Admin/Patron/Employé, types de biens (features/property-types/data/property_types.json), types de transaction, catégories de biens (features/property-categories/data/property_categories.json), zones Nord et Sud (features/zones/data/zones.json) + premier Admin si SEED_ADMIN_EMAIL (idempotent)
pnpm db:seed-demo        # données de démo (employés avec compte, décorateurs avec réalisations, biens fictifs) posées avec les photos de maquette/images/, au nom du premier Admin, par les services ; idempotent ; base et S3 locaux seulement ; après db:seed
pnpm db:export-v1        # export des biens de la V1 (dump + photos de dynasty-backup/) vers dynasty-backup/tools/biens/ ; n'écrit rien en base, cf. decisions/reprise-des-biens-v1.md
pnpm db:import-v1        # (remplacé par la section « Biens » de l'outil Tauri, qui met à jour au lieu de doubler) import de dynasty-backup/tools/biens/ en base + S3, biens en ligne ; relancé, il double les biens ; --dry-run vérifie sans écrire
pnpm auth:generate       # régénère schemas/auth.ts après un changement de config Better Auth
pnpm mcp:dev-client      # client OAuth de développement, pour rejouer le parcours OAuth (cf. decisions/serveur-mcp.md) ; refusé hors base locale
pnpm -s mcp:dev-token <email> [minutes]   # jeton d'accès de développement au nom d'un compte (variable `DYNASTY8_MCP_TOKEN` de l'entrée `dynasty8` de `.mcp.json`) ; refusé hors base locale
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
