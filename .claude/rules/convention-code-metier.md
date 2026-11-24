# Convention de structure du code métier (`features/`) — OBLIGATOIRE

**Chaque agent doit consulter et appliquer cette convention avant de créer ou modifier une
feature dans `features/`.** Elle complète `convention-code.md` (structure des pages `app/`) :
celle-ci couvre le côté page/UI, celle-ci couvre le côté logique métier/backend.

Référence canonique : `features/roles/` et `features/accounts/` (premières features de
Dynasty 8, avec tests). Les noms d'exemple (`Prospect`, `Search`, `LeadFinder`…) viennent
du projet d'origine de cette convention et ne sont là que pour illustrer le nommage.
Le préfixe des objets reprend le nom du dossier : `features/roles/` →
`RolesServicesImpl`, `IRolesReadRepository`, `rolesValidator`.

---

## 0. Emplacement et périmètre de `features/`

`features/` est à la **racine du repo** (à côté de `app/`, `components/`, `lib/`,
`database/`) et contient **toute la logique métier** du projet, côté serveur uniquement.

| Dossier | Contient | Ne contient pas |
|---|---|---|
| `features/<feature>/` | règles métier, validation Zod, contrats, accès aux données (Drizzle, S3) | JSX, hooks React, état UI |
| `app/<page>/` | UI de la page (`convention-code.md`), server actions qui appellent `services.ts` | règle métier, accès `@/db` |
| `components/` | composants UI partagés (`ui/` shadcn, `shared/` réutilisables, providers) | logique métier |
| `lib/` | infrastructure technique transverse (`utils`, `query-client`, `auth`, `errors`, `routes`, futur client S3) | règle métier |
| `core/` | configuration transverse : `env.ts` (`ENV` validé par Zod), `params.ts`, `http/` (erreurs HTTP) | logique métier |
| `database/drizzle/` | client `db` (`@/db`), schémas (`@/db/schemas`), `utils/timestamps`, migrations, seed | logique métier |

**Seule exception à « `@/db` uniquement dans les repositories »** : `lib/auth.ts`, dont
l'adapter Better Auth a besoin du client `db`. Les features n'appellent jamais `auth.api`
ni `auth.$context` ailleurs que dans leurs repositories.

**Seconde exception (décidée le 21/10/2026)** : `features/employees/services.ts` appelle
`auth.$context` lui-même (créer, supprimer, renommer, changer le rôle et le mot de passe du compte
d'un employé), car c'est le service qui orchestre la fiche et son compte. Les repositories
d'`employees` n'écrivent que la fiche. N'étendre cette exception à une autre feature qu'avec la même
décision explicite (cf. `decisions/employes.md`).

**Troisième exception (décidée le 01/11/2026)** : les repositories d'écriture de `features/transactions/`
écrivent aussi la table `transaction_stats` (suivi des revenus), dans la **même transaction SQL** que la
transaction elle-même (créée, changée de statut, ou supprimée : sa ligne est alors retirée) : les deux réussissent ou échouent ensemble, ce qu'un appel à l'autre feature ne peut pas
garantir. La **règle** (quelle ligne de suivi, quelle fin de contrat) reste dans `transaction-stats/` :
`TransactionStatsServicesImpl.trackingRow` est une fonction pure que le service `transactions` passe au
repository (`TrackingRow`), qui ne fait que l'appliquer. N'étendre cette exception à une autre feature qu'avec la
même décision explicite (cf. `decisions/statistiques-revenus.md`).

**Quatrième exception (décidée le 10/11/2026)** : les repositories d'écriture de `features/zones/` retirent aussi les
lignes de `employee_zones` (l'affectation des employés, gérée par `employees/`) de la zone qu'ils suppriment, dans la
**même transaction SQL** que la suppression douce : un employé ne garde jamais une affectation à une zone supprimée, et
les deux écritures réussissent ou échouent ensemble. La suppression porte aussi une garde SQL (`not exists` sur
`transaction_types`) : une zone qu'une marge utilise n'est jamais supprimée, même si une marge est créée entre la
vérification du service et l'écriture. La **règle** (refus, message, comptage des marges) reste dans `zones/services.ts` ;
le repository ne fait que l'appliquer. N'étendre cette exception à une autre feature qu'avec la même décision explicite
(cf. `decisions/zones.md`).

**Cinquième exception (décidée le 19/11/2026)** : les repositories de `features/imports/` (la reprise des données de la V1) lisent les tables
`clients`, `employees`, `properties`, `property_categories`, `property_types`, `property_photos`, `medias`, `transaction_types` et `transactions`, et écrivent `clients`, `employees` (fiche archivée d'un vendeur
supprimé de la V1), `properties` (la reprise des biens, étendue le 19/11/2026 : les photos se posent par `PropertyPhotosServicesImpl`), `transactions`, `transaction_stats` et `audit_logs` (étendue le 24/11/2026 : la ligne
`transaction.created` de chaque transaction reprise, de son vendeur, et `property.created` de chaque bien repris, de la session, à leur date de création de la V1 ; **réécrite** quand elle existe déjà — le seul endroit où le journal se modifie, sans quoi une relance
la doublerait), dans la **même transaction SQL** : la fiche créée, la transaction, sa ligne de
suivi et sa ligne du journal réussissent ou échouent ensemble, et la reprise ne passe par aucune règle d'écriture ordinaire (vendeur = employé connecté, total recalculé,
dates de création). La ligne du journal se fait par `AuditServicesImpl.row` (pure : le service la prépare, le repository l'écrit). Chaque fiche se retrouve par son identité (noms et date de création de la V1), jamais par un identifiant. La **règle** (statuts,
prix figés, clés, entreprises, idempotence) reste dans `imports/services.ts`, réservé au rôle système (`import:run`) ; le repository ne fait
que lire et écrire. N'étendre cette exception à une autre feature qu'avec la même décision explicite (cf. `decisions/reprise-des-biens-v1.md`).

**Sixième exception (décidée le 24/11/2026)** : les repositories de `features/database/` (vider la base de données) écrivent **toutes les tables du schéma**, dans **une seule transaction
SQL** : un `TRUNCATE` (sans `CASCADE`) des tables de données, la suppression des comptes qui ne sont pas système (`user`, `employees`, `medias`), les réglages restant. Le plan de chaque table vit
dans `repositories/truncate-plan.ts` et un test lit le schéma pour qu'aucune table ne soit oubliée. La **règle** (permission `database:truncate`, confirmation par le nom de la base, journal)
reste dans `database/services.ts` ; le repository ne fait que l'appliquer. N'étendre cette exception à une autre feature qu'avec la même décision explicite (cf. `decisions/vidage-de-la-base.md`).

- Import depuis l'app : **uniquement** `@/features/<feature>/services` (et les types/DTO
  exportés par `dto/schema.ts` si l'UI en a besoin pour typer un formulaire).
- Un fichier de `features/` n'importe jamais `react`, `next/navigation` ni un composant.
- Nom de dossier : **kebab-case, anglais, pluriel**, aligné sur la clé de ressource RBAC
  (`transaction:*` → `features/transactions/`).

---

## 1. Arborescence obligatoire

Une feature métier = un dossier dans `features/`. Toute feature créée ou modifiée doit
respecter cette arborescence :

```
features/ma-feature/
├── dto/
│   ├── schema.ts          # schémas Zod (entité + DTOs d'entrée) et leurs types inférés
│   └── validator.ts       # objet regroupant les fonctions de validation (safeParse)
├── entities/
│   ├── type.ts             # types bruts externes (réponse API tierce, payload source)
│   ├── repository.ts       # contrats des repositories (interfaces read/write)
│   └── services.ts         # contrat du service (type de l'objet exposé par services.ts)
├── repositories/
│   ├── read.ts             # implémentation concrète du contrat de lecture (Drizzle)
│   └── write.ts            # implémentation concrète du contrat d'écriture (Drizzle)
├── data/                   # données de départ du seed (JSON), lues par database/drizzle/seed.ts
├── mocks/                  # données/fonctions de simulation pour sources pas encore branchées
└── services.ts             # point d'entrée métier : orchestration, règles, appels repositories
```

Ne créer un sous-dossier que s'il a du contenu (pas de dossier vide). Dès qu'un schéma, un
contrat, une implémentation ou un mock existe, il va dans le bon fichier — jamais en vrac
dans `services.ts`.

---

## 2. Rôle de chaque couche

### `dto/schema.ts`
Schémas Zod uniquement. Deux familles à distinguer dans le même fichier :
- **Schéma d'entité** (`ProspectSchema`) : forme de l'objet métier tel qu'il circule dans
  l'app. Type exporté avec le même nom que le schéma, sans suffixe (`Prospect`).
- **DTOs d'entrée** (`createSearchProspectsSchema`, `criterialSchema`) : forme des données
  reçues en entrée d'une opération de service. Type exporté en suffixant `Dto`
  (`CreateSearchProspectsDto`).

Toujours exporter le type via `z.infer<typeof leSchema>`, jamais retapé à la main.

### `dto/validator.ts`
Un seul objet exporté, nommé `<feature>Validator`, qui regroupe une fonction par schéma
(`validate`, `validateCriterial`, …). Chaque fonction se contente d'appeler
`leSchema.safeParse(data)` et de retourner le résultat brut — **ne jamais throw ici**. C'est
à l'appelant (`services.ts`) de décider quoi faire d'un échec de validation.

### `entities/type.ts`
Types TypeScript bruts qui ne nous appartiennent pas : forme d'une réponse d'API tierce, d'un
payload source non normalisé (`LeadFinderApiResponse`). Pas de Zod ici — ce ne sont pas des
données qu'on valide, mais des contrats externes qu'on subit.

### `entities/repository.ts`
Contrats des repositories, en interfaces séparées lecture/écriture :
`I<Feature>ReadRepository` et `I<Feature>WriteRepository`. Les méthodes se typent contre les
types Drizzle inférés dans `@/db/schemas` — jamais un type retapé à la main :
- lecture / update : `<Table>SqlInfer` (= `typeof table.$inferSelect`)
- création : `<Table>SqlInsert` (= `typeof table.$inferInsert`)

Ces deux types (`SqlInfer` / `SqlInsert`) doivent déjà exister dans le fichier de schéma
Drizzle correspondant (`database/drizzle/schemas/<table>.ts`, importé via `@/db/schemas`) —
les y ajouter s'ils manquent, ne pas les redéfinir dans la feature.

### `entities/services.ts`
Contrat du service : un type `<Feature>Services` qui déclare la forme publique que
`services.ts` doit implémenter (`create`, `collections`, `update`, `delete`,
`deleteMany`, `clear`, …). Ce fichier fixe l'interface avant l'implémentation — même
si les types internes restent `any` en attendant que la feature soit stabilisée.

Nommage à respecter : `deleteMultiple` est remplacé par `deleteMany` partout (service et
repository). `truncate` en revanche ne change qu'au niveau du service, où il devient `clear`
(le nom exposé à l'appelant) ; la méthode de repository sous-jacente garde `truncate`, qui
décrit l'opération SQL réelle.

### `repositories/read.ts` et `repositories/write.ts`
Implémentations concrètes des interfaces d'`entities/repository.ts`, nommées
`<Feature>ReadRepositoriesImpl` et `<Feature>WriteRepositoriesImpl`, typées explicitement
contre le contrat (`: I<Feature>ReadRepository`). **C'est la seule couche autorisée à
importer `@/db`** — et, de la même façon, la seule à appeler une source externe (SDK S3,
API tierce). **Aucune vérification de session ni de permission ici** : un repository fait
confiance à son appelant, c'est `services.ts` qui contrôle les droits avant de l'appeler.
Une méthode pas encore branchée doit throw
`new Error("Method not implemented.")` plutôt que d'être omise : l'interface reste la seule
source de vérité de ce que le repository supportera à terme.

### `mocks/`
Données ou fonctions de simulation pour tout ce qui n'est pas encore branché à une vraie
source (API tierce, seed de dev). Une fonction de mock qui simule un appel réseau doit
respecter la forme async de la vraie fonction qu'elle remplacera (voir `LeadFinderMock`,
qui retourne une `Promise` avec un délai simulé) : le jour où le mock est remplacé par
l'appel réel, `services.ts` ne doit pas changer de forme.

### `services.ts` (racine de la feature)
Couche d'orchestration et de règles métier. **C'est la seule couche que le reste de
l'app (routes, server actions, pages) est autorisé à importer.** Responsabilités :
1. Valider les entrées via `dto/validator.ts`, et si `success` est `false`,
   `throw new ValidationError(result.error)` (`lib/errors.ts`, réponse 400). Toute autre
   erreur métier se lève avec une classe HTTP de `core/http/http-errors.ts` (`NotFound`,
   `Conflict`…) ou de `lib/errors.ts` — jamais un `Error` générique, qui deviendrait un 500.
2. Résoudre le contexte utilisateur **et vérifier la permission** (`resource:action`) via le
   service dédié — `AccountsServicesImpl.requirePermission("resource:action")` (ou
   `requireUser()` / `getCurrentUser()`) —, jamais en accédant directement à la session ou à
   une autre feature en dur.
   **C'est la seule couche où les permissions sont validées** — ni dans les repositories,
   ni uniquement dans l'UI ou `proxy.ts` (qui ne font qu'un contrôle d'affichage/optimiste).
3. Appeler les repositories `read`/`write` — jamais Drizzle (`db`) directement depuis
   `services.ts`.
4. Appliquer les règles métier et le mapping de données via des fonctions "factory" privées,
   non exportées (ex. `criteriaEmployeeRangeFactory`, `leadsApiToProspectFactory`).

Objet exporté nommé `<Feature>ServicesImpl`, typé contre le contrat d'`entities/services.ts`.

---

## 3. Conventions de nommage

| Élément | Convention | Exemple |
|---|---|---|
| Schéma d'entité | `<Nom>Schema` / type `<Nom>` | `ProspectSchema` / `Prospect` |
| Schéma DTO d'entrée | `<action><Nom>Schema` / type `<Action><Nom>Dto` | `createSearchProspectsSchema` / `CreateSearchProspectsDto` |
| Validator | `<feature>Validator` | `searchProspectsValidator` |
| Interface repository lecture | `I<Feature>ReadRepository` | `ISearchReadRepository` |
| Interface repository écriture | `I<Feature>WriteRepository` | `ISearchWriteRepository` |
| Implémentation repository | `<Feature>ReadRepositoriesImpl` / `<Feature>WriteRepositoriesImpl` | `SearchWriteRepositoriesImpl` |
| Contrat de service | `<Feature>Services` | `SearchServices` |
| Implémentation de service | `<Feature>ServicesImpl` | `SearchProspectsServicesImpl` |
| Type Drizzle (lecture) | `<Table>SqlInfer` | `SearchesSqlInfer` |
| Type Drizzle (écriture) | `<Table>SqlInsert` | `SearchesSqlInsert` |

Toujours des **objets plats exportés en `const`**, jamais de classe : repositories et
services s'écrivent comme des littéraux d'objet typés contre une interface, pas comme des
instances.

---

## 4. Règles transverses

1. **Réutilisation d'abord** : avant d'ajouter une méthode de repository ou un DTO, vérifier
   qu'un équivalent générique n'existe pas déjà dans une autre feature ou dans `lib/`.
2. **Une feature ne touche pas au repository d'une autre feature.** Si `transactions` a
   besoin de données `clients`, il passe par `ClientsServicesImpl`, jamais par
   `ClientsReadRepositoriesImpl` en direct.
3. **Aucun accès direct à `@/db` en dehors de `repositories/read.ts` et
   `repositories/write.ts`.**
4. **Aucun `fetch` ni appel externe dans `services.ts`** tant que la source réelle n'est pas
   branchée : passer par `mocks/`, remplacé ensuite sans changer la signature.
5. Migrations Drizzle générées (`pnpm db:generate`) puis appliquées (`pnpm db:migrate`),
   jamais de SQL écrit à la main — règle déjà actée dans `CLAUDE.md`, rappelée ici car c'est
   la couche `@/db/schemas` que `entities/repository.ts` consomme directement.

---

## 5. Tests

Mêmes règles que pour les pages (`convention-code.md`) : vitest pour les tests unitaires
(`*.test.ts`), dans un dossier `tests/` à la racine de la feature — à créer dès qu'un premier
test existe. Prioriser les tests sur `dto/validator.ts` (cas valides/invalides) et sur les
fonctions "factory" privées de `services.ts` (via leur effet observable, pas en les import
directement si elles ne sont pas exportées).

---

## 6. Carte des features de Dynasty 8 (19/10/2026)

Implémentées : `roles/` et `accounts/` (socle auth + RBAC), `employees/` (fiche : « Mon
profil », et la gestion côté service : créer avec son compte, modifier, supprimer, mot de passe,
photo, grade, suspension (table `employee_suspensions`), liste ; routes et page Employés partielles), `paginations/`
(brique transverse des listes, cf. `decisions/pagination.md`), `clients/` (CRUD complet et suppression
multiple côté service, pas encore de page), `property-types/` et `property-categories/` (CRUD
complet, routes API, seed des types ; pas encore de page), `transaction-types/` (idem, avec
seed), `taxes/` (idem, sans seed ; pas encore de page), `zones/` (idem, seedées depuis `data/zones.json`, routes API et onglet « Secteurs » de la page Marges, taxes et secteurs), `properties/` (CRUD, liste paginée filtrée, suppression multiple, routes API ; le formulaire
reste sur le mock) et `property-photos/` (photos d'un bien : ordre (la première est la couverture), retrait, restauration
sous 30 jours ; routes API) et `storage/` (service S3 transverse : écrire, retirer, signer, vider, supprimer le bucket ; pas de route, pas de ressource RBAC) et `uploads/` (réception des fichiers d'Uppy : `POST /api/v1/upload` les écrit sur le disque, dans `chunk/`, et rend leur clé ; pas encore sur S3). `medias/` (métadonnées des fichiers de la table `medias` : `create`, `getById`, `getByKey`, `delete`, `deleteMany`, `deleteByKey`, `deleteManyByKeys` ; transverse, pas de route). `transactions/` (locations et ventes : marge et taxes figées en JSON, total recalculé par le serveur, CRUD,
liste paginée, suppression multiple, routes API ; pas encore de page — cf. `decisions/transactions.md`). `decorators/` (CRUD, photo,
suppression multiple, routes API, lectures publiques ; la page du back-office `/dashboard/decorators` lit, ajoute, modifie (fenêtre en trois étapes avec recadrage de la photo) et supprime ; la page publique `/decorators` lit `catalogCollections` — cf. `decisions/decorateurs.md`). `audit/` a sa table `audit_logs`, son catalogue (`entities/audit-catalog.ts`) et son service d'écriture (`record`,
`recordMany`) ; la lecture et « Mes activités » appellent encore le mock (`decisions/historique-des-actions.md`). Liste cible, alignée sur les
pages du back-office et sur les ressources RBAC — à créer au fil des besoins, pas en avance
(pas de dossier vide). Chaque nouvelle feature ajoute ses actions au catalogue
`features/roles/entities/permissions.ts` :

| Feature | Ressource RBAC | Périmètre |
|---|---|---|
| `accounts/` | `account` | comptes de connexion, blocage, mot de passe temporaire, utilisateur courant |
| `roles/` | `role` | rôles hiérarchisés (rang), catalogue `resource:action` défini dans le code, vérification de permission |
| `employees/` | `employee` | fiche RH (identité, secteurs, affectation à des zones — lue par `zones`, écrite par `zoneIds`, table `employee_zones`, zones vérifiées par `ZonesServicesImpl`, filtre de liste `zoneIds`, `setZonesMany` : les mêmes zones pour plusieurs fiches d'un coup, `POST /api/v1/employees/zones` —, IBAN, photo) et son compte de connexion, créé et supprimé avec elle (Better Auth appelé par le service) ; `team` rend le trombinoscope (session seule, projection sans IBAN ni donnée RH, tri par date de création décroissante par défaut, ou par rang) |
| `paginations/` | — | recherche, tri, filtres et page d'une liste : `createCollectionQuerySchema` (DTO de liste), `toClauses` (clauses SQL) ; pur, sans permission ni accès à la base ; appelé par les repositories de lecture |
| `properties/` | `property` | biens immobiliers (catalogue public + gestion BO) ; `options` : la liste de choix des biens en ligne, groupés par type de propriété (`GET /property-options`), pour les formulaires qui choisissent un bien ; **`catalogCollections` publique** (`GET /api/v1/properties/catalog`, le catalogue `/properties`) : les biens catalogués — en ligne, non supprimés, avec une photo active (`hasActivePropertyPhoto`, `database/drizzle/utils/property-photos.ts`) —, projection `{ id, name, status, coverUrl }` sans prix, tri `createdAt` / `name`, `availableTotal` — cf. `decisions/catalogue-des-biens.md` ; **`catalogDetail` publique** (`GET /api/v1/property/[id]/catalog`, la fiche `/properties/[id]`) : un bien catalogué (même règle SQL) en projection `CatalogPropertyDetail` (nom, accroche, description, état, noms du type et de la catégorie visibles, photos ordonnées lues par `PropertyPhotosServicesImpl.uncheckedList`, `mapView`, prix du mode ; ni adresse, ni caractéristiques, ni état interne), **la même `NotFound`** pour un id mal formé (pas un UUID, sans lecture), inconnu, supprimé, hors ligne ou sans photo — cf. `decisions/fiche-du-bien.md` ; **`catalogSimilar` publique** (`GET /api/v1/property/[id]/catalog/similar`, la section « Biens similaires » de la fiche) : jusqu'à 5 `CatalogProperty` (sans prix) des biens catalogués — en ligne, disponibles ou non — de **la même catégorie ou du même type** que le bien, jamais le bien lui-même, les plus proches (catégorie et type communs) puis les plus récents d'abord ; `[]` sans résultat, la même `NotFound` que `catalogDetail` quand le bien n'est pas lisible |
| `property-photos/` | `property` (pas de ressource propre) | photos d'un bien : liaison ordonnée vers `medias` (la première est la couverture), retrait doux restaurable 30 jours ; `coverUrls` : l'adresse signée de la couverture de plusieurs biens ; appelée par `properties/` |
| `property-types/` | `property-type` | types de biens (nom, visibilité), seedés depuis `data/property_types.json` (`seedDefaults` : ne crée que les noms absents, supprimés compris) ; `setVisibilityMany` rend plusieurs types visibles ou masqués en une requête (`POST /api/v1/property-types/visibility`) ; `visible` est **publique** (id et nom des types visibles, `GET /api/v1/property-types/visible`) : le filtre « Type de bien » de la Galerie du catalogue |
| `property-categories/` | `property-category` | catégories de biens (nom, visibilité), seedées depuis `data/property_categories.json` (`seedDefaults` : ne crée que les noms absents, supprimées comprises) ; `visible` est **publique** (id et nom des catégories visibles, `GET /api/v1/property-categories/visible`) : le filtre « Catégorie » de la Galerie du catalogue ; `setVisibilityMany` rend plusieurs catégories visibles ou masquées en une requête (`POST /api/v1/property-categories/visibility`) |
| `transaction-types/` | `transaction-type` | types de transaction (nom, valeur décimale), seedés depuis la V1 ; secteur facultatif (`zoneId`), affecté à plusieurs marges d'un coup par `setZoneMany` (`POST /api/v1/transaction-types/zone`) — cf. `decisions/types-de-transaction.md` |
| `taxes/` | `tax` | taxes de l'agence (nom, type fixe ou pourcentage, valeur entière, description facultative), page « Marges et taxes » |
| `zones/` | `zone` | zones (nom unique, description facultative) : CRUD, liste paginée (recherche nom + description), suppression multiple, seedées depuis `data/zones.json` (« Nord », « Sud » : `seedDefaults` ne crée que les noms absents, supprimées comprises) ; affectée à des employés (`employee_zones`, gérée par `employees/`) ; affectée à des employés (`employee_zones`, retirée des fiches à la suppression de la zone : 4ᵉ exception du §0) ; **secteur facultatif d'une marge** (`transaction_types.zone_id`) : une zone utilisée par une marge ne se supprime pas ; `collections` rend le nombre de marges de chaque zone (`transactionTypeCount`) ; routes `/api/v1/zone(s)` et onglet « Secteurs » en place — cf. `decisions/zones.md` |
| `transaction-stats/` | `transaction-stats` | suivi des revenus d'une transaction (table `transaction_stats`, une ligne par transaction) : `populate` crée la ligne de celles qui n'en ont pas (les supprimées n'en ont jamais ; lancée par le seed, sans permission) ; `purgeDeleted` retire celles des transactions supprimées ; `populateInBackground(schedule)` en fait une demande asynchrone (`POST /api/v1/transaction-stats/populate`, 202) qui exige `transaction-stats:populate`, **réservée au rôle système** ; `trackingRow` (pure) donne la ligne de suivi d'une transaction qui vient d'être écrite, pour `transactions/` — cf. `decisions/statistiques-revenus.md` |
| `featured-properties/` | `manage-property-exceptions` | les 5 biens d'exception et leur ordre (table `featured_properties`, position 1 = la grande carte) ; `publish` remplace toute la liste en une transaction (`PATCH /api/v1/featured-properties`) ; `manage` lit tout, hors ligne compris (`GET …/manage`) ; `options` donne les catégories et les types visibles et les biens en ligne (`GET …/options`) ; **`collections` publique** (`GET /api/v1/featured-properties`, biens en ligne avec une photo : un bien écarté laisse sa place au suivant) — cf. `decisions/biens-d-exception.md` |
| `gallery/` | `manage-catalog` | section Galerie de l'accueil : catégories de biens retenues (max 10) × biens ordonnés (max 10), tables `gallery_categories` et `property_galleries` ; `publish` remplace toute la galerie en une transaction (`PATCH /api/v1/gallery`) ; `manage` lit tout (`GET /api/v1/gallery/manage`) ; `options` donne les catégories de biens et les biens en ligne à choisir (`GET /api/v1/gallery/options`) ; **`collections` publique** (`GET /api/v1/gallery`, catégories visibles et biens en ligne) — cf. `decisions/galerie.md` |
| `transactions/` | `transaction` | locations et ventes ; chaque création et changement de statut met à jour la ligne de `transaction_stats`, chaque suppression la retire (une transaction supprimée est traitée comme si elle n'avait jamais existé), dans la même transaction SQL (3ᵉ exception du §0) |
| `clients/` | `client` | clients de l'agence |
| `client-documents/` | `client` (`client:read`, `client:update-documents`) | documents d'un client : un titre et une description (facultative) posés sur un fichier de `medias` (images et PDF, 5 Mo, sans recadrage) ; `collections` (paginée, recherche titre / description / nom du fichier), `create` (un fichier : S3, `medias`, puis le document, nettoyé si l'un échoue) et `delete` (le fichier d'abord, puis le document en douce) ; clé `documents/clients/{uuid}.{ext}` ; appelle `ClientsServicesImpl`, `StorageServicesImpl` et `MediasServicesImpl` — cf. `decisions/documents-des-clients.md` |
| `decorators/` | `decorator` | décorateurs d'intérieur : CRUD, photo 3:4 facultative (`updatePhoto`), suppression multiple ; `collections` sans compte, lue par le back-office (fiche entière, coordonnées comprises) ; **`catalogCollections` publique** (projection `PublicDecorator` sans coordonnées, paginée ; recherche limitée au prénom, au nom et au type de décoration — `findCatalogPage`, jamais les coordonnées ni l'expérience — ; tri `lastName` (défaut, A → Z, départage par le prénom) ou `createdAt` : la page `/decorators`, `GET /api/v1/decorators/catalog`) ; **`catalogDetail` publique** (`GET /api/v1/decorator/[id]/catalog`, la fenêtre d'un décorateur de `/decorators`, lue au clic : projection `PublicDecoratorDetail`, **coordonnées comprises** — téléphone, email, expérience, temps de création moyen —, décision du 11/11/2026 ; un id qui n'a pas la forme d'un UUID, inconnu ou supprimé répond la même `NotFound`, sans lire la base pour le premier ; les listes restent sans coordonnées) ; **`latest` publique** (les 8 derniers inscrits, même projection : la section « Les signatures » de l'accueil, `GET /api/v1/decorators/latest`), photo lisible sans compte (`isPublicPhoto`, appelée par `medias/`) — cf. `decisions/decorateurs.md` |
| `availability/` | `availability` | disponibilités |
| `dashboard/` | `dashboard` | KPIs et stats : `revenueByZone` (`GET /api/v1/dashboard/revenue-by-zone`, même session, même périmètre et même période que `kpis` ; le CA de chaque secteur = celui des contrats dont la **marge** a ce secteur, calculé avec `revenueBetween` comme le revenu total ; `zoneIds` facultatif ; cf. `decisions/kpis-du-dashboard.md`) ; `kpis` (`GET /api/v1/dashboard/kpis`, **session seulement**, période facultative `from` / `to` sur `startedAt` ; résumé, CA par type, activité par jour de la semaine, top 10 des vendeurs, 10 dernières opérations) ; le droit `dashboard:read-team-stats` ne gouverne que le périmètre (l'agence, ou les ventes de l'employé), pas l'accès — cf. `decisions/kpis-du-dashboard.md` |
| `imports/` | `import` (`import:run`, **réservée au rôle système**) | reprise des données de la V1, appelée par l'outil d'import (`dynasty-backup/tools`) : `property` reprend **un** bien de l'export (`POST /api/v1/import/property`) — retrouvé par son nom, mis à jour (champs de contenu et photos qui diffèrent, jamais `isOnline` ni `isAvailable`) ou créé, description TipTap telle quelle ; `transaction` reprend **une** location ou vente (`POST /api/v1/import/transaction`, vocabulaire V1) — retrouve client, bien, vendeur et type par leur identité, crée au besoin une entreprise et la fiche archivée d'un vendeur supprimé, écrit la transaction avec ses dates, son prix et ses taxes figés et son suivi (5ᵉ exception du §0), idempotente, `dryRun` — cf. `decisions/reprise-des-biens-v1.md` |
| `database/` | `database` (`database:read`, `database:truncate`, **sur option** : le rôle système les a, un autre rôle seulement si on les lui accorde ; jamais le Patron par défaut) | **vider la base de données, sans retour** : `clear({ confirm })` supprime toutes les données **sauf les comptes des employés système** (compte, fiche, photo) et les **réglages** (rôles, marges, taxes, secteurs, types et catégories de biens) ; `clearKeepingCatalog` fait de même **en gardant le catalogue** (biens, leurs photos, galerie, biens d'exception) ; `confirm` = le nom de la base connectée (la réponse refusée dit laquelle) ; une transaction SQL, `TRUNCATE` sans `CASCADE`, plan par table testé sur le schéma (6ᵉ exception du §0) ; sa première ligne de journal est `database.truncated` ; `describe` donne la base et les comptes conservés / supprimés ; `POST /api/v1/database/truncate`, `POST /api/v1/database/truncate-keeping-catalog`, `GET /api/v1/database` — cf. `decisions/vidage-de-la-base.md` |
| `audit/` | `audit-log` | journal d'audit des actions (table `audit_logs`, catalogue défini dans le code, écriture best-effort par les autres features ; `accounts/` l'appelle, donc `audit/services.ts` charge `AccountsServicesImpl` **à l'appel** (`import()`), jamais en import statique : cycle de modules) |
| `storage/` | — | stockage S3 : `put`, `putMany` (un tableau de fichiers, résultat `{ success, fail }`), `remove`, `removeMany` (un tableau de clés, résultat `{ success, fail }`), `exists` / `existsMany` (l'objet existe-t-il ? résultat `{ found, missing }`), `read` (lire un objet **en flux**, en entier ou par plage d'octets, pour les vidéos), `presign`, `clear` (vider le bucket), `delete` (le bucket) ; lignes de la table `medias` à venir ; utilisé par les autres features via `StorageServices`, qui ne vérifie aucune permission (c'est l'appelant qui contrôle les droits) |
| `medias/` | — | métadonnées des fichiers (table `medias`) : `create` (le fichier est déjà sur S3 ; `key` unique à vie, `Conflict` sinon), `getById`, `getByKey`, `getFileByKey` (le fichier **en flux**, par plage d'octets : `GET /api/v1/media?key=`), `delete`, `deleteMany` et leurs variantes par clé `deleteByKey` / `deleteManyByKeys` (suppression douce de la ligne seulement : le fichier S3 est retiré par l'appelant, via `storage/`) ; `deleteWithFileByKey` / `deleteManyWithFilesByKeys` vérifient que le fichier existe dans le stockage, le retirent, puis suppriment la ligne ; transverse comme `storage/` : exige une session (`requireUser`), aucune permission (c'est la feature appelante qui contrôle les droits) — **sauf `getFileByKey`**, qui sert **sans compte** les médias publics (une photo active d'un bien en ligne, `PropertyPhotosServicesImpl.isPublic`) et rend 401 pour tout autre fichier comme pour une clé inconnue ; ne porte pas l'adresse du fichier, qui se demande à `storage/` |
| `uploads/` | — | réception des fichiers envoyés par le navigateur : écrit `{timestamp}/{timestamp}.{ext}` dans le dossier d'attente (`UPLOAD_CHUNK_DIR`, `chunk/`) et rend la clé de stockage `{prefix}/{timestamp}.{ext}` (`prefix` : une valeur de `S3_STORAGE_PREFIXES`, `core/storage.ts`, donnée en paramètre) ; exige une session, pas de permission (c'est le rattachement du fichier à une entité qui contrôle les droits) ; l'envoi sur S3 par `StorageServices.put` et la ligne `medias` viendront ensuite |
| `accounting/`, `supplies/`, `impound/` | à confirmer | périmètre et actions encore à définir |

- `audit/`, `storage/` et `medias/` sont transverses : les autres features les appellent via leurs
  services, jamais via leurs repositories.
- Une feature volumineuse (ex. `dashboard/`) peut se découper en sous-domaines qui
  répètent la structure à leur niveau, **uniquement** si chaque sous-domaine a son propre
  contrat read/write.

---

## 7. Listes paginées

Une feature dont l'UI affiche une liste expose `collections(query?)`, qui renvoie
`Paginated<T>` (`core/params.ts`). Le contrat côté HTTP est dans `convention-api.md` §5.

- **DTO de liste** (`dto/schema.ts`) : `paginationSchema.extend({ search, <filtres>, orderBy })`.
  `orderBy` est un `z.enum` d'une liste de colonnes déclarée dans la feature
  (`CLIENT_SORT_FIELDS`) : jamais un nom de colonne libre. Les paramètres numériques et
  booléens utilisent `integerParam` / `booleanParam` (valeur typée **ou** texte de query string).
  Le type d'entrée `<Feature>ListDto` (`z.input`) est ce que l'appelant fournit ; le type validé
  (`ListClientsQuery`) est ce que les repositories reçoivent.
- **Repository de lecture** : `findPage(query)` renvoie `{ rows, total }`. Le `total` se calcule
  avec le **même `where`** que la page ; la requête de page et celle du total partent en
  parallèle. Les colonnes de tri viennent d'un `Record` indexé par la liste de colonnes
  (`satisfies Record<…, AnyColumn>`), et le tri ajoute **toujours `id` en départage** : sans lui,
  une ligne peut passer d'une page à l'autre.
- **Recherche** : chaque mot de `search` doit se retrouver dans l'un des champs cherchés (AND
  entre les mots, OR entre les champs), sans tenir compte de la casse ni de l'ordre. Les jokers
  `%` `_` `\` saisis sont échappés.
- **Service** : valide, vérifie la permission `resource:read`, appelle `findPage`, puis
  `toPaginated(items, total, query)`.
- **Réponse validée côté front** : la feature exporte `<Feature>CollectionSchema =
  paginatedSchema(<Entité>Schema)`, que `services/<ressources>.api.ts` de la page réutilise.

---

## 8. Actions sur plusieurs éléments

Une action multiple (`deleteMany`, `blockMany`…) valide une liste d'ids (1 à N, doublons
retirés par le schéma), vérifie la permission **une fois**, puis rend compte élément par
élément (`convention-api.md` §4.1) :

```ts
type ManyResult = { success: string[]; fail: { id: string; reason: string }[] }
```

- Le repository fait **une seule requête** et renvoie les ids réellement traités
  (`returning`) ; le service en déduit `fail` : tout id demandé qui n'y figure pas. Les deux
  listes gardent l'ordre de la demande (fonction « factory » privée du service).
- `reason` est un message pour l'utilisateur. Un id absent des ids traités n'existe pas ou l'est
  déjà (« Client introuvable. ») ; une règle métier qui refuse un élément (« client lié à une
  vente ») ajoute sa propre raison au même endroit, sans changer la forme de la réponse.
- Ne lève que pour une demande invalide (`ValidationError`) ou refusée (`ForbiddenError`) : un
  échec sur un élément n'annule pas les autres.
- **Exception : une action qui n'est pas une seule requête SQL** (`employees/` : supprimer appelle
  Better Auth, applique la règle de rang et celle du « dernier Admin »). Le service garde la même
  forme de réponse mais traite les ids **un par un, dans l'ordre**, avec la logique de l'action
  unique (`deleteEmployee`, partagée avec `delete`) : une erreur de règle (`NotFound`, `Conflict`,
  `Forbidden`) devient la `reason` de l'id, une panne une raison générique (l'erreur est
  journalisée, rien de technique n'est montré).
- L'action sur **un seul** élément reste séparée (`delete(id)` : `Promise<void>`, lève
  `NotFound`).

