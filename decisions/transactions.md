# Locations et ventes (base de données)

Table, feature serveur, routes API, liste, ajout et correction en place · 26/10/2026, correction le 27/11/2026 · `database/drizzle/schemas/transactions.ts` (migration `0019`, renommée en `0023`), `features/transactions/`, `app/api/v1/(transactions)/`

## Renommage `sale_locations` → `transactions` (01/11/2026)

La table, la feature et la ressource RBAC s'appelaient « sale-locations » ; tout s'appelle maintenant **transactions**
(comme `transaction_types` et `transaction_stats`). Ce que le renommage a changé :

- **Base** (migration `0023`, un `RENAME` : aucune donnée perdue) : table `sale_locations` → `transactions`, enum
  `sale_location_status` → `transaction_status`, table `sale_location_stats` → `transaction_stats` (colonne
  `sale_location_id` → `transaction_id`) ; contraintes, index et clés étrangères recréés sous leurs nouveaux noms, vue
  `clients_with_counts` recréée. L'ancienne migration `0019` garde son nom : l'historique ne se réécrit pas.
- **Code** : `features/transactions/` (`TransactionsServicesImpl`), routes `/api/v1/transaction(s)` et
  `/api/v1/client/[id]/transactions`, `constants/transaction.ts` (`TRANSACTION`), clé `APP_PAGES.transactions`,
  fichiers de la page préfixés `transaction-`.
- **Ce qui ne change pas** : le libellé « Locations - Ventes » à l'écran, et l'**URL de la page
  (`/dashboard/sales-locations`)**, donc le dossier `app/(private)/dashboard/(agence)/sales-locations/`. Les anciens liens
  et favoris restent valables.
- **Ressource RBAC** : `sale-location:*` devient `transaction:*`. Une ressource `transaction` (« Locations-ventes »)
  existait déjà au catalogue, inutilisée depuis que la page demandait `sale-location:*` : les deux sont **fusionnées**, une
  seule ligne « Locations - Ventes » dans la page Rôles. Les rôles qui avaient coché l'ancienne `transaction:*` ont donc
  maintenant accès à la page.
- **Rattrapage des permissions** : `RolesServicesImpl.renameLegacyPermissions` (table `RENAMED_RESOURCES`, appelée par
  `pnpm db:seed`) convertit les lignes `role_permissions` restées en `sale-location:*`, sans doublon si le rôle a déjà
  la nouvelle clé. Idempotente. À lancer sur chaque environnement après la migration, puis à retirer.

## Décision

- **Table `transactions`** : une location ou une vente d'un bien à un client (page « Locations - Ventes », cf.
  `maquette/decisions/bo-locations-ventes.md`). Colonnes : `id` (texte, UUID), `clientId`, `propertyId`, `sellerId`,
  `transactionTypeId`, `commercialMode`, `status`, `keyCount`, `keyNumber`, `invoiceNumber` (nullable), `basePrice`, `margin`,
  `taxes`, `total`, `...timestamps` (`createdAt`, `updatedAt`, `deletedAt`).
- **Les liens** (`clientId` → `clients`, `propertyId` → `properties`, `transactionTypeId` → `transaction_types`, `sellerId` →
  `employees`) sont en `onDelete: restrict` : ces tables ne se suppriment qu'en douce, une suppression réelle qui laisserait une
  transaction orpheline est refusée par la base. Les règles « client / bien / type / taxe utilisé par une transaction » restent à
  poser dans les services de ces features.
- **Vendeur = la fiche employé**, pas le compte : la fiche survit à un compte supprimé (archivée), l'historique garde son vendeur.
  Le vendeur est toujours l'employé connecté (aucun champ dans le formulaire) ; le service le lit de la session.
- **Copies figées, pas des liens** : modifier ou supprimer une marge ou une taxe dans Marges et taxes ne change jamais une transaction passée
  (seule la **correction** de la transaction réécrit ses copies, cf. « Modification »).
  - `margin` (JSON, objet, **toujours présent**) : `{ name, value, operator }` — le nom du type de transaction, son pourcentage
    entier (20 pour 20 %) et son sens `increase` | `decrease`. Un pourcentage à 0 ne change pas le prix.
  - `taxes` (JSON, tableau, `[]` par défaut) : `[{ name, type, value }]` — les taxes cochées, dans l'ordre de la liste. Une taxe s'ajoute toujours
    au prix. **`type`** (`percent` | `fixed`, `taxes.md`, 04/11/2026) dit ce que `value` exprime : un pourcentage entier (7 pour 7 %) ou un
    **montant en dollars ajouté tel quel** (500 pour 500 $). **Les lignes enregistrées avant les types de taxe n'ont pas de `type`** : c'étaient
    des pourcentages, la lecture le complète (`transactionFactory`, `TransactionTaxSchema` avec `default("percent")`, `taxAmount` sans type) ;
    aucune migration de données, le JSON n'est pas réécrit.
  - `commercialMode` : copie du mode du type (`rental` | `sale`) — le loyer ou le prix de vente du bien est la base.
  - Les types TypeScript du JSON (`TransactionMarginJson`, `TransactionTaxJson`) sont définis dans le schéma, comme
    `PropertyMapViewJson` ; le schéma Zod de la feature les validera.
  - **Taux et montants figés** : l'employé ne saisit jamais un pourcentage ni un montant fixe ; il choisit un type et des taxes, et négocie le prix de base.
- **Prix** (entiers, en dollars) : `basePrice` = le prix de départ (celui du bien selon le mode, ou le prix négocié saisi à l'étape 2) ;
  `total` = `basePrice` + marge (`adjustPrice`) + chaque taxe (`taxAmount`) : **un pourcentage se calcule sur le prix après marge** (jamais sur
  le total ni sur une autre taxe), **un montant fixe s'ajoute tel quel**, quel que soit le prix ; arrondi au dollar (`lib/price-adjustment.ts`).
  L'ordre des taxes change l'ordre des lignes, pas le total (60 $ + 10 % = 66 $ ; taxe de 7 % : + 5 $ ; frais fixes de 500 $ : + 500 $ ; total 571 $). **Le serveur recalcule le total** et ne croit jamais celui du navigateur. Les montants de la marge et des
  taxes ne sont pas stockés (ils se recalculent), mais `total` l'est : l'historique ne bouge pas si la règle d'arrondi change, et la
  liste se trie dessus.
- **Statut** (enum `transaction_status`) : `ongoing` (« En cours », défaut), `terminated` (« Résilié »), `investigation` (« Perquisition » ; renommé depuis `search` le 19/11/2026, comme le statut de la V1),
  `missing` (« Disparition »), `deceased` (« Décès »). Libellés et couleurs dans `constants/` (cf. la fiche de maquette).
  **Renommage du 19/11/2026** : `search` devient `investigation` (le mot de la V1, que la reprise envoie tel quel) ; seule la clé change, le
  libellé reste « Perquisition ». Migration `0035` générée par drizzle-kit : elle passe la colonne en texte, recrée l'enum et la
  recaste (`USING`). **Elle échoue sur une base qui contient encore des transactions `search`** (le cast refuse la valeur disparue) :
  la base locale n'en avait aucune ; ailleurs, passer ces lignes à autre chose avant (pas de SQL de migration écrit à la main).
- **Remise des clés** : `keyCount` entier ≥ 1 et `keyNumber` en **texte** (un numéro n'est pas une quantité), sans unicité.
  `invoiceNumber` facultatif, sans unicité non plus.
- **Contraintes en base** : `keyCount >= 1` ; `basePrice >= 0` et `total >= 0` ; `margin` est un objet JSON et `taxes` un tableau
  JSON. Index : client, bien, vendeur, type, statut, date de création (tri par défaut, décroissant).
- **Date de la transaction** = `createdAt` : pas de colonne à part (la liste affiche la date et l'heure de création).

## La feature `transactions/` (service, routes)

- **Ressource RBAC `transaction`** (`read | create | update | delete`), ajoutée au catalogue (`features/roles/entities/permissions.ts`) et
  à la section « Agence immobilière » de `constants/permissions.ts` (libellé « Locations - Ventes »). Le contrôle total
  `transaction:*` se déduit du catalogue (`WILDCARD_PERMISSIONS`). L'ancienne clé `sale-location` est convertie (voir « Renommage »).
- **Création** (`create`, `transaction:create`) : le corps ne porte que les **choix** de l'employé — `clientId`, `propertyId`,
  `transactionTypeId`, `keyCount`, `keyNumber`, et facultativement `taxIds` (aucune par défaut), `basePrice` (prix négocié, entier ≥ 1),
  `status` (« En cours » par défaut), `invoiceNumber`. **Le vendeur est `currentUser.employeeId`** (NotFound sans fiche employé). Le service
  relit le client, le bien, le type et chaque taxe par **leurs services**, puis **recopie** le nom et le pourcentage de la marge (celle du type)
  et le nom, le type et la valeur de chaque taxe, et **recalcule le total** avec `priceBreakdown` (`lib/price-adjustment.ts` : marge sur le prix
  de base, puis chaque taxe — pourcentage sur le prix après marge, montant fixe tel quel —, arrondi au dollar montant par montant). Un total, une marge, un taux ou un vendeur envoyés dans le
  corps sont ignorés.
- **Refus (400, `BadRequest`)** : client, bien, type ou taxe introuvable (c'est une erreur de saisie, pas un 404) ; **bien indisponible**
  (`isAvailable` faux : il ne peut être ni acheté ni loué) ; **bien qui ne se commercialise pas ainsi** (`offersCommercialMode` : un bien en
  location seule avec un type de vente, ou l'inverse), avec « Ce bien n'est pas proposé à la location. » ou « Ce bien n'est pas à vendre. ».
  Un bien en `both` accepte les deux. Le prix de base est le loyer ou le prix de vente du bien selon le mode du type (`basePriceFor`).
- **Permissions de lecture exigées en plus** : passer par les services des autres features demande aussi `client:read`, `property:read`,
  `transaction-type:read` et, si des taxes sont cochées, `tax:read` (comme `properties/` pour ses types, cf. son commentaire). Sans l'une
  d'elles, la création répond 403 en nommant la permission. **Les rôles seedés Employé et Manageur n'ont que `client:read` et
  `property:read`** (`ENTRY_GRADE_PERMISSIONS`) : tant que l'Admin ne leur accorde pas `transaction:create`, `transaction-type:read` et `tax:read`,
  ils ne peuvent pas enregistrer de transaction. **Le seed ne touche jamais un rôle existant** (hors conversion des clés renommées) : un Patron déjà créé n'a pas forcément `transaction:*`
  (une base neuve le lui donne, avec le contrôle total de toutes les ressources depuis le 27/10/2026 ; l'Admin l'a par construction).
- **Modification** (`update`, `transaction:update`), **tout se corrige depuis le 27/11/2026** (avant : statut, clés et facture seuls, un prix faux
  imposait de supprimer et refaire) : `status`, `keyCount`, `keyNumber`, `invoiceNumber` (`null` ou vide l'efface), et `clientId`, `propertyId`,
  `transactionTypeId`, `basePrice` (≥ 1), `taxIds`, `keptTaxes`. **Jamais le vendeur ni la date** ; le total, la marge et les taux ne se saisissent
  pas (ignorés ; s'il ne reste rien d'autre : « Aucune modification à enregistrer. »). Seuls les champs envoyés changent (`correctionFactory`) :
  - **Ce qui ne change pas garde sa copie ; ce qui est nouveau prend les valeurs d'aujourd'hui.** Le même type garde sa marge enregistrée ; un
    autre type copie la sienne (et son mode). Une valeur renvoyée à l'identique ne relit rien et n'écrit rien.
  - **Taxes** : `keptTaxes` reprend celles déjà sur la transaction (contenu `{ name, type, value }`, chacune une fois ; deux taxes identiques se
    gardent une par une ; une taxe absente de la transaction : 400 « Taxe introuvable. »), `taxIds` celles qu'on ajoute, au taux du jour. Envoyer l'un
    des deux remplace la liste (l'autre absent : vide), aucun : elle ne bouge pas. Résultat : les gardées dans leur ordre, puis les ajoutées.
    Le contenu, et non le rang, désigne une taxe gardée : une modification concurrente ne fait pas garder la mauvaise (2 transactions de la base
    locale portent deux taxes du même nom, d'autres des taxes disparues de Marges et taxes).
  - **Bien** : relu seulement s'il change, ou si la transaction passe de la location à la vente (ou l'inverse). Un **nouveau** bien doit être
    disponible et se commercialiser ainsi (mêmes refus qu'à la création) ; le bien de la transaction, lui, peut être indisponible (loué par elle).
  - **Prix** : `basePrice` s'il est envoyé ; sinon, pour un autre bien ou un autre mode, celui du bien ; sinon l'ancien.
  - **Total** : recalculé **seulement** si le prix de base, la marge (valeur ou sens) ou les taxes changent ; sinon l'ancien total reste (celui d'une
    transaction reprise de la V1 compris).
  - **Permissions de lecture** des seules références changées (`client:read`, `property:read`, `transaction-type:read`, `tax:read`). **Qui a
    `transaction:update` peut donc corriger un prix**, y compris les rôles qui ne l'avaient reçue que pour les statuts.
  - **Journal** : la ligne `transaction.updated` écrit l'ancien et le nouveau de chaque champ changé (`historique-des-actions.md`).
  - Vérifié sur une copie jetable de la base locale (27/11/2026) : transaction à 0 $ avec un autre client, location résiliée corrigée en vente
    (fin de contrat gardée), location en cours au prix corrigé ; suivi identique à la transaction et journal écrit.
- **Lecture** : `getById` et la liste rendent la transaction avec des **résumés lisibles** (client : prénom, nom, téléphone ; bien : nom,
  catégorie et **type** (`property_types`, 28/10/2026) ; vendeur : prénom, nom), lus par jointure **même si la fiche liée est supprimée en douce** (l'historique reste lisible). Liste
  paginée par la brique `paginations` : recherche (bien, client, téléphone, vendeur, n° de clé, facture), tri `createdAt` (défaut,
  décroissant), `total`, `status`, `keyNumber`, `invoiceNumber`, `property`, `client`, `seller`, filtres `statuses` et `transactionTypeIds` (**plusieurs** : `statuses=ongoing,terminated`, l'un ou l'autre — renommés le 10/11/2026 depuis `status` et
  `transactionTypeId`, qui n'acceptaient qu'une valeur : la page Locations - Ventes les veut à choix multiple), `commercialMode`,
  `categoryId` (la catégorie du **bien**), `propertyTypeId` (le **type** du bien : Appartement, Prestige Sud…, ajouté le
  28/10/2026 pour la fiche client), `clientId`, `propertyId`, `sellerId`, et **`zoneIds`** (10/11/2026, un ou plusieurs : `zoneIds=a,b`, l'un ou l'autre ; `none` parmi eux garde aussi les transactions dont la marge **n'a pas de secteur**, comme `GET /transaction-types`) : **le secteur** — celui de la **marge** (`transaction_types.zone_id`) de la
  transaction, puisque les marges sont définies par secteur (`types-de-transaction.md`). Une sous-requête sur `transaction_types` (ni jointure de plus, ni
  changement du total) ; elle compte aussi les marges supprimées, dont l'historique reste celui du secteur. Le secteur n'est **pas figé** dans la transaction
  (contrairement à la marge) : déplacer une marge d'un secteur à un autre déplace aussi ses transactions passées. À figer le jour où des statistiques par secteur
  exigeront un historique stable. Vérifié sur la base locale (deux marges au secteur d'essai : 3 transactions sur 5).
  **La transaction rendue porte aussi son secteur** (10/11/2026) : `zone: { id, name } | null`, lu par deux jointures gauches (transaction → marge →
  zone, **sans filtre de suppression douce** : le nom reste lisible si la marge ou le secteur sont supprimés ; la sous-requête du filtre `zoneIds` n'est pas touchée).
  Toujours **non figé**. La page Locations - Ventes l'écrit sous le prix (colonne « Prix · Secteur », `liste-des-locations-ventes.md`).
- **Transactions d'un client** (`collectionsByClient(clientId, query?)`, `transaction:read`, 27/10/2026) : pour l'onglet Contrats de la
  fiche client. **Pas de table de liaison ni de vue** : `transactions.client_id` (clé étrangère indexée, une transaction a un seul client)
  porte déjà le lien, les contrats d'un client sont les lignes où il vaut son id. Même recherche, mêmes filtres, même tri et même
  pagination que `collections` ; `clientId` est le **premier argument**, pas un paramètre de la query (il l'emporte sur un `?clientId=`
  glissé dans la requête). `total` = le nombre de contrats du client **qui correspondent** à la recherche et aux filtres ; pour son nombre de
  contrats sans filtre, une page de taille 1 suffit (`convention-requetes.md` §6, clé `count`). Un client inconnu, supprimé en douce ou sans
  contrat rend une page vide (pas de 404 : on ne lit pas la fiche, donc `client:read` n'est **pas** exigé en plus ; la fiche se lit par
  `clients/`, et l'historique d'un client supprimé reste lisible).
- **Suppression** : douce, `delete` (404 si inconnue) et `deleteMany` (`{ success, fail }`).
- **Changement de statut groupé** (`setStatusMany({ ids, status })`, `transaction:update`, 27/11/2026) : 1 à 100 identifiants, résultat
  `{ success, fail }`. Seules les transactions qui **n'ont pas déjà** ce statut sont écrites (ni `updatedAt` ni suivi touchés pour les autres, comptées
  en réussite) ; un identifiant inconnu ou supprimé est en `fail`. Le statut et le suivi s'écrivent dans **une seule transaction SQL**
  (`TransactionsWriteRepositoriesImpl.setStatusMany`, même exception que `create` / `update`) ; le journal reçoit une ligne `transaction.updated` par
  transaction réellement changée.
- **Suivi des statistiques** (01/11/2026) : `create`, et `update` quand il change le statut ou corrige la transaction, écrivent la ligne de `transaction_stats`
  (début, fin du contrat, jours, cumul) ; `delete` et `deleteMany` la **suppriment** (une transaction supprimée est traitée comme si elle
  n'avait jamais existé) — toujours dans la même transaction SQL, cf. `statistiques-revenus.md`.
- **Routes API** : `GET` / `DELETE /api/v1/transactions`, `POST /api/v1/transactions/status`, `POST /api/v1/transaction`, `GET` / `PATCH` / `DELETE /api/v1/transaction/[id]`,
  et `GET /api/v1/client/[id]/transactions` (les contrats d'un client, sous-route de l'élément client : `app/api/v1/(clients)/client/[id]/transactions/`).

## Où dans le code

- Schéma : `database/drizzle/schemas/transactions.ts` (types `TransactionsSqlInfer` / `TransactionsSqlInsert`), exporté par
  `@/db/schemas`. Migration : `database/drizzle/migrations/0019_sale_locations.sql`.
- Feature : `features/transactions/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`). Calcul du prix : `lib/price-adjustment.ts`
  (`priceBreakdown`, `taxAmount`, `basePriceFor`, `offersCommercialMode`), le même que le récapitulatif du formulaire. Tests des taxes fixes :
  `lib/tests/price-adjustment.test.ts` (montant tel quel, indépendant du prix et de la marge, pourcentage sur le sous-total seulement, ordre sans effet
  sur le total, taxe sans type = pourcentage), `features/transactions/tests/services.test.ts` (copie figée avec le type, total recalculé, lecture d'une ligne
  d'avant les types de taxe) et `tests/validator.test.ts` (`TransactionTaxSchema`).
- Routes : `app/api/v1/(transactions)/` (tests dans son `tests/`).
- Le mode du type vient de `transaction_types.commercial_mode` (migration `0018`, cf. `types-de-transaction.md`).

## Points ouverts

- **Page** : tableau, recherche, filtres, suppression (`liste-des-locations-ventes.md`), ajout et modification
  (`formulaire-locations-ventes.md`) en place. Clés RBAC `transaction:*` : proposition, non validée.
- **Droits des rôles seedés** : voir plus haut — l'Employé et le Manageur ne peuvent pas créer de transaction avec les droits de départ.
  À décider : leur accorder `transaction:create` + `transaction-type:read` + `tax:read` au seed (le plus simple), ou ajouter aux features
  voisines une lecture qui ne demande que la session (comme `medias/`) pour ne pas multiplier les droits à cocher.
- **Ressource `transaction`** du catalogue : inutilisée, doublon de `transaction` ; à retirer.
- **Taxe ou type supprimé d'une transaction existante** : sans effet, la marge et les taxes sont des copies. Une taxe supprimée en douce ne
  se coche plus pour une nouvelle transaction (`TaxesServicesImpl.getById` répond 404, donc 400 « Taxe introuvable. »).
- **Règles « utilisé par une transaction »** à poser dans `delete` / `deleteMany` de `clients/`, `properties/`, `transaction-types/` et
  `taxes/` (cette dernière : par le nom, la transaction n'a pas de lien vers la taxe).
- **Changement de statut** : pas d'historique (qui l'a changé, quand) ; à brancher sur le journal d'audit quand il existera.
- **Unicité du numéro de clé** non imposée (une même clé peut figurer sur deux transactions) ; à reprendre si la V1 l'interdit.
- **Une transaction par bien en cours** non imposée : rien n'empêche deux locations en cours du même bien. À décider avec la règle de
  disponibilité (le bien ne change pas de disponibilité à l'enregistrement, cf. la fiche de maquette).
- **Montants figés dans le JSON** (`amount`) : non stockés ; à ajouter si l'affichage du détail doit survivre à un changement de formule.
