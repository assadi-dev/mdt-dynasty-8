# Types de transaction

Table, service, routes API et seed en place (pas encore de page ni de hooks) · 18/10/2026 · `features/transaction-types/`, `database/drizzle/schemas/transaction-types.ts`

## Décision

- **Table `transaction_types`** : le type d'une location ou d'une vente (« Location LS », « Ventes
  Blaine County »…), proposé quand on enregistrera une transaction (`sale-locations/`). Colonnes :
  `id` (texte, UUID), `name`, `value` (nombre), `...timestamps` (`createdAt`, `updatedAt`,
  `deletedAt`). Pas de `position` ni de `isVisible` : la table n'en demande pas.
- **`value`** : nombre **décimal, négatif permis** (`-0.80`), **obligatoire** à la création (il ne se
  devine pas), modifiable seul. Colonne `double precision` : un nombre JavaScript s'y écrit et s'y
  relit sans perte (vérifié sur la base : `-0.8`, `0.125`, `1234.5678`, `-0.30000000000000004`).
  `real` (simple précision) rendrait `0.8` en `0.800000011920929`, `numeric` obligerait à fixer une
  échelle et à convertir texte ↔ nombre. Le validator refuse `NaN`, l'infini, le texte (`"0.5"`) et
  `null`. Le sens métier de `value` n'est pas consigné.
- **Une feature** `transaction-types/`, une ressource RBAC `transaction-type`
  (`read | create | update | delete`, ajoutées au catalogue). Structure de
  `convention-code-metier.md`, en miroir de `property-types/`
  (cf. [types-et-categories-de-biens.md](types-et-categories-de-biens.md)).
- **Nom unique** parmi les types non supprimés, **casse ignorée** (index unique partiel sur
  `lower(name)` où `deletedAt` est nul) : le service lève `Conflict` (409, « Un type de transaction
  porte déjà ce nom. »), l'index est le filet. Un type supprimé (suppression douce) libère son nom ;
  les transactions qui le référenceront restent lisibles.
- **CRUD** : `getById`, `collections` (liste paginée), `create`, `update` (partielle, au moins un
  champ ; `value: 0` est une modification), `delete`, `deleteMany` (`{ success, fail }`, 1 à 100
  ids). Liste : `search` (chaque mot dans le nom), tri `name | value | createdAt | updatedAt`,
  défaut `createdAt` décroissant comme toutes les listes.
- **Routes API** : `GET` / `DELETE /api/v1/transaction-types`, `POST /api/v1/transaction-type`,
  `GET` / `PATCH` / `DELETE /api/v1/transaction-type/[id]`.
- **Seed** : `TransactionTypesServicesImpl.seedDefaults()`, appelé par `pnpm db:seed`, crée les six
  types de la V1 : Location LS, Ventes LS, Location Las Venturas, Ventes Las Venturas, Location
  Blaine County, Ventes Blaine County. Comme pour les types de biens, **premier remplissage
  seulement** : si la table contient déjà une ligne, suppression douce comprise, le seed ne fait
  rien.
  **Valeurs** (`DEFAULT_TRANSACTION_TYPES` dans `features/transaction-types/services.ts`) :
  **Location Blaine County et Ventes Blaine County valent `0.8`** ; les quatre autres (LS, Las
  Venturas) ne sont pas connues et restent à `0` en attendant. Le seed ne corrigeant jamais une
  table remplie, une valeur se corrige ensuite par `PATCH /api/v1/transaction-type/[id]` (ou en
  base), ou dans la liste avant le tout premier seed.

## Pourquoi

- **Pas de `position`, donc l'ordre de création est l'ordre d'affichage** : le seed insère les six
  types en **une requête** (tout ou rien) mais date chaque ligne d'une milliseconde de plus que la
  précédente, dans l'ordre de la liste. Sans cela, `now()` donnerait la même date aux six lignes et
  leur ordre serait celui, aléatoire, des UUID. Les listes qui veulent l'ordre de la V1 demandent
  `orderBy=createdAt&orderDirection=asc`. Un type ajouté ensuite arrive à la fin.
- Résolution sans colonne en plus : l'ajout de `position` n'a pas été demandé ; à reprendre si
  l'écran de gestion doit pouvoir réordonner (cf. points ouverts).

## Où dans le code

- Schéma : `database/drizzle/schemas/transaction-types.ts` ; migration
  `0007_transaction_types.sql`.
- Feature : `features/transaction-types/` (`dto/`, `entities/`, `repositories/`, `services.ts`,
  `tests/`).
- Routes : `app/api/v1/(transaction-types)/` (tests dans son `tests/`).
- Seed : `database/drizzle/seed.ts`. Permissions : `features/roles/entities/permissions.ts`.

## Points ouverts

- **Valeurs de LS et de Las Venturas** (quatre types, à `0` en attendant), et le sens de `value`
  (coefficient, pourcentage, montant…) : à fournir, puis à consigner ici.
- **Clés RBAC à valider** (`transaction-type:*`) : proposition, comme les autres ressources non
  validées de `CLAUDE.md`.
- **Réordonner** : sans `position`, impossible ; une colonne serait à ajouter si la maquette en
  demande un.
- **Règle « type utilisé par une transaction »** : à poser dans `delete` / `deleteMany` quand
  `sale-locations/` existera (`reason` dédiée dans `fail`).
- **Front** : pas encore de `services/*.api.ts`, de hooks ni de clés de requête ; ils vivront dans
  la page qui les consomme (formulaire de Locations - Ventes, écran de réglages).
