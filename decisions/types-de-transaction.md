# Types de transaction

Table, service, routes API et seed en place (page Marges, taxes et secteurs, onglet « Marges ») · 18/10/2026, `value` entier et `operator` le 24/10/2026, `commercialMode` le 26/10/2026, `zoneId` le 10/11/2026 · `features/transaction-types/`, `database/drizzle/schemas/transaction-types.ts`

## Décision

- **Table `transaction_types`** : le type d'une location ou d'une vente (« Location LS », « Ventes
  Blaine County »…), proposé quand on enregistrera une transaction (`transactions/`). Colonnes :
  `id` (texte, UUID), `name`, `value` (pourcentage entier), `operator` (`increase` | `decrease`), `...timestamps` (`createdAt`, `updatedAt`,
  `deletedAt`). Pas de `position` ni de `isVisible` : la table n'en demande pas.
- **`value`** : **pourcentage entier**, de 0 à 100 (`20` pour 20 %), **obligatoire** à la création (il ne se devine pas), modifiable
  seul. Colonne `integer`. Le validator refuse un décimal (`0.8`), un négatif, plus de 100, `NaN`, l'infini, le texte et `null`.
  Avant le 24/10/2026, `value` était un décimal (`double precision`, négatif permis) qui valait coefficient : `0.8` voulait dire
  « 80 % du prix », soit une réduction de 20 %, d'où `20` + `decrease` aujourd'hui.
- **`operator`** (enum Postgres `transaction_operator`) : **`increase`** (augmentation) ou **`decrease`** (réduction), **obligatoire**
  à la création, modifiable seul. Il dit dans quel sens le pourcentage s'applique au prix (formule ci-dessous). Le défaut `increase`
  posé en base ne sert qu'à remplir les lignes qui existaient avant la colonne : l'API exige un choix explicite.
- **`commercialMode`** (enum Postgres `transaction_commercial_mode`, 26/10/2026) : **`rental`** (location) ou **`sale`** (vente),
  **obligatoire** à la création, modifiable seul, filtrable dans la liste (`?commercialMode=`). Il dit **quel prix du bien sert de
  base** : le loyer (`rentalPrice`) pour une location, le prix de vente (`salePrice`) pour une vente. Mêmes valeurs que le mode de
  commercialisation d'un bien (`property_commercial_mode`), sans `both` : un type est l'un ou l'autre. Avant, seul le nom le disait
  (« Location LS », « Ventes LS »). Le défaut `rental` posé en base ne sert qu'à remplir les lignes existantes (migration `0018`) : l'API
  exige un choix explicite, et les « Ventes … » sont à passer en `sale` (fait sur la base de dev le 26/10/2026).
- **Secteur d'une marge** (`zoneId`, 10/11/2026, migration `0032_zones`) : colonne **nullable** vers `zones`, clé étrangère `restrict`, index. Une marge a **au
  plus un secteur**, un secteur **plusieurs marges** : les marges sont définies par secteur, et c'est par ce lien qu'on **retrouve les transactions
  d'un secteur** (celui de la marge de la transaction, `transactions.md`). Les marges existantes n'ont pas de secteur (aucun rattachement automatique :
  « LS » et « Blaine County » ne sont pas « Nord » et « Sud »).
  - **API** : `POST` / `PATCH /transaction-type` acceptent `zoneId` (un identifiant, `null` ou un texte vide pour détacher ; absent, rien ne change) ;
    le service vérifie la zone par `ZonesServicesImpl.getById` (404 « Zone introuvable. », et le droit `zone:read` en plus, comme l'affectation d'un
    employé). Les lectures rendent `zone: { id, name } | null` (jointure gauche sur les zones non supprimées) ; la liste se filtre par **un ou plusieurs
    secteurs** (`?zoneIds=a,b` : l'un ou l'autre, comme le filtre `zoneIds` des employés) ; `none` parmi eux garde aussi les marges **sans secteur**
    (`?zoneIds=a,none`).
  - **Affecter plusieurs marges à un secteur** (10/11/2026) : `POST /api/v1/transaction-types/zone { ids, zoneId }` (`TransactionTypesServicesImpl.setZoneMany`,
    `transaction-type:update`, et `zone:read` pour désigner un secteur) met le même secteur à toutes les marges, **ou les en détache** (`zoneId: null`, ou un
    texte vide). Le secteur est **obligatoire dans la demande, même `null`** : ne rien envoyer répond 400, ce n'est pas « détacher ». Réponse `200` `{ success, fail }`
    comme `DELETE /transaction-types` (une marge inconnue ou supprimée est en `fail` « Type de transaction introuvable. », sans empêcher les autres) ; un secteur
    inconnu refuse toute la demande (404). Une seule requête SQL (`updateManyZone`, ids réellement modifiés renvoyés). Pour **une seule** marge, la route existante
    `PATCH /transaction-type/[id]` avec `{ zoneId }` suffit.
  - **Suppression d'un secteur** : refusée tant qu'une marge **non supprimée** l'utilise (`zones.md`) ; une marge supprimée ne retient pas son secteur,
    et garde son `zone_id` pour que l'historique de ses transactions reste celui du secteur.
- **Dans le formulaire d'une location / vente** (à venir) : le type choisi affiche le prix correspondant du bien choisi —
  `basePriceFor(property, type.commercialMode)` de `lib/price-adjustment.ts` — et seuls les types que le bien accepte sont proposés
  (`offersCommercialMode(property.commercialMode, type.commercialMode)` : un bien en `both` accepte les deux, un bien en location seule
  n'a pas de prix de vente). Les deux fonctions sont pures et testées.
- **Formule retenue (24/10/2026)** : l'ajustement est le pourcentage du prix de base (règle de trois), ajouté pour une augmentation,
  retiré pour une réduction. Un seul calcul pour les deux cas, par un signe :

  ```ts
  const sign = operator === "increase" ? 1 : -1
  const total = base + sign * ((base * value) / 100)
  ```

  Exemples, pour une location de base à 400 $ avec `value` = 20 : `increase` → 400 + 80 = **480** ; `decrease` → 400 − 80 = **320**. On
  **multiplie avant de diviser** (`(base * value) / 100`, pas `(value / 100) * base`) pour limiter les écarts des nombres à virgule
  flottante. Pas de prix négatif possible : `value` est borné à 0–100, donc une réduction de 100 % donne 0 au pire.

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
  Blaine County, Ventes Blaine County. **Premier remplissage
  seulement** : si la table contient déjà une ligne, suppression douce comprise, le seed ne fait
  rien (les types et catégories de biens, eux, complètent par nom depuis le 05/11/2026).
  **Valeurs** (`DEFAULT_TRANSACTION_TYPES` dans `features/transaction-types/services.ts`) : « Location … » en `rental`,
  « Ventes … » en `sale` ;
  **Location Blaine County et Ventes Blaine County : `20`, `decrease`** (une réduction de 20 %) ; les quatre autres
  (LS, Las Venturas) sont des **augmentations** (`increase`) dont le pourcentage n'est pas connu : `0` en attendant. Le seed ne corrigeant jamais une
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

- Schéma : `database/drizzle/schemas/transaction-types.ts` ; migrations
  `0007_transaction_types.sql` (création), `0016_loving_raider.sql` (`value` entier, colonne `operator`) et
  `0018_transaction_commercial_mode.sql` (colonne `commercialMode`).
- Feature : `features/transaction-types/` (`dto/`, `entities/`, `repositories/`, `services.ts`,
  `tests/`).
- Routes : `app/api/v1/(transaction-types)/` (tests dans son `tests/`).
- Seed : `database/drizzle/seed.ts`. Permissions : `features/roles/entities/permissions.ts`.

## Points ouverts

- **Arrondi du total** : les prix des biens sont des entiers en dollars (`rentalPrice` et `salePrice` sont des `integer`), donc le total
  devra l'être aussi. `Math.round` est proposé ; à confirmer quand la fonction de calcul sera écrite (elle n'existe pas encore : à
  ajouter dans `features/transaction-types/`, pure et testée, avant la page Locations - Ventes).
- **Valeurs de LS et de Las Venturas** (quatre types, à `0` en attendant) : à fournir, puis à consigner ici.
- **Base déjà remplie** : la migration `0016` convertit `value` en entier **en arrondissant** (`0.8` devient `1`) ; les lignes existantes
  reçoivent `increase`, ce qui est juste sauf pour les deux types de Blaine County, à passer à `20` + `decrease` (fait sur la base de dev le 24/10/2026).
- **Clés RBAC à valider** (`transaction-type:*`) : proposition, comme les autres ressources non
  validées de `CLAUDE.md`.
- **Réordonner** : sans `position`, impossible ; une colonne serait à ajouter si la maquette en
  demande un.
- **Règle « type utilisé par une transaction »** : à poser dans `delete` / `deleteMany` quand
  `transactions/` existera (`reason` dédiée dans `fail`).
- **Front** : la page Marges et taxes les gère (cf. `page-charges.md`) ; le formulaire de Locations - Ventes les lira filtrés par
  `commercialMode`.
- **Base déjà remplie, ailleurs que sur le poste de dev** : après la migration `0018`, toutes les lignes sont en `rental` ; passer les
  « Ventes … » en `sale` (page Marges et taxes, « Modifier », ou `PATCH /api/v1/transaction-type/[id]` avec `{ "commercialMode": "sale" }`).
