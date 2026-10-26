# Locations et ventes (base de données)

Table et migration en place, pas encore de feature ni de page · 26/10/2026 · `database/drizzle/schemas/sale-locations.ts`, migration `0019_sale_locations.sql`

## Décision

- **Table `sale_locations`** : une location ou une vente d'un bien à un client (page « Locations - Ventes », cf.
  `maquette/decisions/bo-locations-ventes.md`). Colonnes : `id` (texte, UUID), `clientId`, `propertyId`, `sellerId`,
  `transactionTypeId`, `commercialMode`, `status`, `keyCount`, `keyNumber`, `invoiceNumber` (nullable), `basePrice`, `margin`,
  `taxes`, `total`, `...timestamps` (`createdAt`, `updatedAt`, `deletedAt`).
- **Les liens** (`clientId` → `clients`, `propertyId` → `properties`, `transactionTypeId` → `transaction_types`, `sellerId` →
  `employees`) sont en `onDelete: restrict` : ces tables ne se suppriment qu'en douce, une suppression réelle qui laisserait une
  transaction orpheline est refusée par la base. Les règles « client / bien / type / taxe utilisé par une transaction » restent à
  poser dans les services de ces features.
- **Vendeur = la fiche employé**, pas le compte : la fiche survit à un compte supprimé (archivée), l'historique garde son vendeur.
  Le vendeur est toujours l'employé connecté (aucun champ dans le formulaire) ; le service le lit de la session.
- **Copies figées, pas des liens** : modifier ou supprimer une marge ou une taxe dans Charges ne change jamais une transaction passée.
  - `margin` (JSON, objet, **toujours présent**) : `{ name, value, operator }` — le nom du type de transaction, son pourcentage
    entier (20 pour 20 %) et son sens `increase` | `decrease`. Un pourcentage à 0 ne change pas le prix.
  - `taxes` (JSON, tableau, `[]` par défaut) : `[{ name, value }]` — les taxes cochées, dans l'ordre de la liste, taux entier
    (7 pour 7 %). Une taxe s'ajoute toujours au prix.
  - `commercialMode` : copie du mode du type (`rental` | `sale`) — le loyer ou le prix de vente du bien est la base.
  - Les types TypeScript du JSON (`SaleLocationMarginJson`, `SaleLocationTaxJson`) sont définis dans le schéma, comme
    `PropertyMapViewJson` ; le schéma Zod de la feature les validera.
  - **Taux figés** : l'employé ne change pas un pourcentage pour une transaction donnée ; seul le prix de base se négocie.
- **Prix** (entiers, en dollars) : `basePrice` = le prix de départ (celui du bien selon le mode, ou le prix négocié saisi à l'étape 2) ;
  `total` = `basePrice` + marge (`adjustPrice`) + chaque taxe sur le prix **après marge** (`adjustmentAmount`), arrondi au dollar
  (`lib/price-adjustment.ts`). **Le serveur recalcule le total** et ne croit jamais celui du navigateur. Les montants de la marge et des
  taxes ne sont pas stockés (ils se recalculent), mais `total` l'est : l'historique ne bouge pas si la règle d'arrondi change, et la
  liste se trie dessus.
- **Statut** (enum `sale_location_status`) : `ongoing` (« En cours », défaut), `terminated` (« Résilié »), `search` (« Perquisition »),
  `missing` (« Disparition »), `deceased` (« Décès »). Libellés et couleurs dans `constants/` (cf. la fiche de maquette).
- **Remise des clés** : `keyCount` entier ≥ 1 et `keyNumber` en **texte** (un numéro n'est pas une quantité), sans unicité.
  `invoiceNumber` facultatif, sans unicité non plus.
- **Contraintes en base** : `keyCount >= 1` ; `basePrice >= 0` et `total >= 0` ; `margin` est un objet JSON et `taxes` un tableau
  JSON. Index : client, bien, vendeur, type, statut, date de création (tri par défaut, décroissant).
- **Date de la transaction** = `createdAt` : pas de colonne à part (la liste affiche la date et l'heure de création).

## Où dans le code

- Schéma : `database/drizzle/schemas/sale-locations.ts` (types `SaleLocationsSqlInfer` / `SaleLocationsSqlInsert`), exporté par
  `@/db/schemas`. Migration : `database/drizzle/migrations/0019_sale_locations.sql`.
- Le mode du type vient de `transaction_types.commercial_mode` (migration `0018`, cf. `types-de-transaction.md`).

## Points ouverts

- **Pas de feature** `sale-locations/` ni de routes, hooks, page, ni ressource RBAC `sale-location` (clés proposées dans `CLAUDE.md`,
  non validées). À faire ensuite, dans l'ordre de `convention-code-metier.md`.
- **Règles « utilisé par une transaction »** à poser dans `delete` / `deleteMany` de `clients/`, `properties/`, `transaction-types/` et
  `taxes/` (cette dernière : par le nom, la transaction n'a pas de lien vers la taxe).
- **Changement de statut** : pas d'historique (qui l'a changé, quand) ; à brancher sur le journal d'audit quand il existera.
- **Unicité du numéro de clé** non imposée (une même clé peut figurer sur deux transactions) ; à reprendre si la V1 l'interdit.
- **Une transaction par bien en cours** non imposée : rien n'empêche deux locations en cours du même bien. À décider avec la règle de
  disponibilité (le bien ne change pas de disponibilité à l'enregistrement, cf. la fiche de maquette).
- **Montants figés dans le JSON** (`amount`) : non stockés ; à ajouter si l'affichage du détail doit survivre à un changement de formule.
