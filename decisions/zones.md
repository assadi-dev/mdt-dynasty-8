# Zones

Table, service, routes API et onglet « Secteurs » en place · 09/11/2026, routes et onglet le 10/11/2026 · `features/zones/`, `database/drizzle/schemas/zones.ts`

## Décision

- **Table `zones`** : colonnes `id` (texte, UUID), `name` (**non null**), `description` (**nullable**), `...timestamps`
  (`createdAt`, `updatedAt`, `deletedAt`). Migration `0030_zones.sql`.
- **Nom unique** parmi les zones non supprimées, **casse ignorée** (index unique partiel `zones_name_active_idx` sur `lower(name)` où
  `deletedAt` est nul), comme `taxes` et `property_types` : le service lève `Conflict` (409, « Une zone porte déjà ce nom. »), l'index est le
  filet. Une zone supprimée (suppression douce) libère son nom.
- **Une feature** `zones/`, en miroir de `taxes/` sans `type` ni `value` : `getById`, `collections` (liste paginée), `create`,
  `update` (partielle, au moins un champ), `delete`, `deleteMany` (`{ success, fail }`, 1 à 100 ids), `seedDefaults`.
- **Seed** (09/11/2026) : `pnpm db:seed` crée les zones **« Nord » et « Sud »**, lues dans `features/zones/data/zones.json`
  (`[{ "name": "Nord" }, { "name": "Sud" }]`, `description` facultative, absente ici). Comme les types de biens : `seedDefaults` ne crée que
  les noms absents de la base (casse ignorée, **zones supprimées comprises** : une zone supprimée exprès n'est jamais ressuscitée), ne
  modifie jamais une zone existante, retire les doublons du fichier et tourne sans session ni permission. Idempotent (testé deux fois sur la base locale).
- **Limites** : nom 60 caractères au plus, description 255, rognés. Une description vide ou faite d'espaces est rangée en `null` par le
  service ; à la modification, `description: null` (ou vide) l'efface, l'omettre la laisse telle quelle.
- **Liste** : `search` (chaque mot dans le nom **ou** la description, `convention-code-metier.md` §7), tri `name | createdAt | updatedAt`,
  défaut `createdAt` décroissant.
- **Routes API et page** (10/11/2026) : `GET` / `DELETE /api/v1/zones` (liste paginée, suppression multiple `{ success, fail }`), `POST /api/v1/zone`,
  `GET` / `PATCH` / `DELETE /api/v1/zone/[id]` (`app/api/v1/(zones)/`, `convention-api.md`), testées sur la vraie base (409 sur un nom pris, casse ignorée ;
  400 sur nom vide, corps vide, `orderBy` inconnu ; 401 sans session). La page est un **onglet « Secteurs »** de `/dashboard/margin-and-taxes`
  (rebaptisée « Marges, taxes et secteurs », cf. `page-charges.md`) : le mot « secteur » est celui de l'interface, la donnée est la zone.
- **Patron** (10/11/2026) : contrôle total `zone:*` dès la création du rôle, et ajouté à un Patron déjà créé par `completeDefaultPermissions` au
  prochain `pnpm db:seed` (testé dans `features/roles/tests/services.test.ts` ; déjà en place sur la base locale). Le Manageur et l'Employé ne l'ont pas.
- **Ressource RBAC `zone`** (`read | create | update | delete`), ajoutée au catalogue et à la section « Agence immobilière » de
  `constants/permissions.ts`.

## Où dans le code

- Schéma : `database/drizzle/schemas/zones.ts` (types `ZonesSqlInfer` / `ZonesSqlInsert`).
- Feature : `features/zones/` (`dto/`, `entities/`, `repositories/`, `data/zones.json`, `services.ts`, `tests/`).
- Seed : `database/drizzle/seed.ts` (`ZONES_FILE`, `seedFromFile("Zones", …)`).
- Affectation : `database/drizzle/schemas/employees.ts` (`employeeZones`), `features/employees/` (`zoneIds`).
- Permissions : `features/roles/entities/permissions.ts` (clé `zone`), libellé de la page dans `constants/permissions.ts`.

## Points ouverts

- **Descriptions des zones seedées** : « Nord » et « Sud » n'ont pas de description (non fournie) ; à ajouter dans `zones.json` si besoin
  (le seed ne modifie pas une zone déjà en base : les corriger depuis l'app ou en base).
- **Affectation des employés** (09/11/2026) : un employé peut être affecté à plusieurs zones, une zone avoir plusieurs employés
  (table de jointure `employee_zones`, migration `0031`, détail dans `employes.md`). Les autres rattachements (biens…) ne sont pas
  décidés.
- **Règle « zone utilisée »** : supprimer une zone affectée à des employés est aujourd'hui **permis** (suppression douce : elle disparaît
  de l'affectation des employés sans retirer leurs lignes). À trancher : refuser, ou la retirer explicitement des fiches ;
  `deleteManyResultFactory` (`services.ts`) accueillerait la raison.
- **Libellé RBAC et section du menu** : l'éditeur de rôles range toujours `zone` sous « Zones » dans « Agence immobilière » (`constants/permissions.ts`),
  alors que la page vit dans « Gestion de l'entreprise » sous le nom « Secteurs » ; à aligner si on le souhaite (pas décidé).
- **Secteur ↔ types de transaction** (proposé le 10/11/2026, pas encore codé) : un type de transaction aurait au plus un secteur (`zoneId` nullable),
  un secteur plusieurs types ; la règle de suppression d'un secteur utilisé s'y tranche en même temps que celle des employés.
- **Clés RBAC `zone:*`** : proposition, comme les autres ressources non validées. L'Admin les a par construction ; le Patron les reçoit au
  prochain `pnpm db:seed` (`completeDefaultPermissions`) ; le Manageur et l'Employé ne les ont pas.
