# Taxes

Table, service, routes API, droits et page (onglet « Taxes » de Marges et taxes) en place · 24/10/2026, `type` (fixe ou pourcentage) le 04/11/2026 · `features/taxes/`, `database/drizzle/schemas/taxes.ts`

## Décision

- **Table `taxes`** : une taxe de l'agence (« Taxe de vente », « Taxe foncière »…), gérée dans l'onglet « Taxes » de la page Marges et taxes
  (cf. `maquette/decisions/bo-comptabilite.md`). Colonnes : `id` (texte, UUID), `name`, `type` (enum `tax_type`), `value` (entier),
  `description` (**nullable**), `...timestamps` (`createdAt`, `updatedAt`, `deletedAt`). Migrations `0017_taxes.sql` (création) et
  `0024_tax_type.sql` (colonne `type`).
- **`type`** (enum Postgres `tax_type`, 04/11/2026) : **`fixed`** (fixe) ou **`percent`** (pourcentage), **obligatoire** à la création,
  modifiable seul, triable (`orderBy=type`). Il dit ce que `value` exprime : avec `fixed`, **un montant en dollars ajouté tel quel au prix**
  (une addition : `500` pour 500 $) ; avec `percent`, **un pourcentage entier du prix** (`7` pour 7 %, comme avant). Le défaut `percent`
  posé en base ne sert qu'à remplir les lignes qui existaient avant la colonne (toutes des pourcentages, migration `0024`) : l'API exige un
  choix explicite, comme `operator` et `commercialMode` des types de transaction. **Valeurs de l'enum en anglais, comme les autres** (`fixed`,
  pas `fixe`) ; les mots affichés sont « Fixe » et « Pourcentage » (`TAX.type`, `constants/tax.ts`).
- **Le formulaire d'ajout démarre sur « Fixe »** (décidé le 04/11/2026), à la différence du défaut de la base ; celui de modification repart
  du type de la taxe. Cela ne change rien pour l'API, qui n'a pas de défaut.
- **`value`** : un **entier**, **obligatoire** à la création, modifiable seul ; sa borne **dépend du type**. `percent` : de 0 à 100
  (`TAX_VALUE_MAX`, message « Le taux ne dépasse pas 100. »). `fixed` : de 0 à `TAX_FIXED_MAX` = **1 000 000 $** (plafond posé à la création du type,
  à confirmer). Le validator refuse dans tous les cas un décimal (`7.5`), un négatif, `NaN`, l'infini, le texte et `null`. Le contrôle croisé
  se fait au **DTO** quand `type` et `value` arrivent ensemble (création, ou modification qui envoie les deux) ; pour une modification qui n'en envoie
  **qu'un**, c'est le **service** qui relit la taxe et contrôle le couple (`isTaxValueValid`) : `BadRequest` (400), aucune écriture. Ainsi
  une taxe fixe de 500 $ ne peut pas devenir « 500 % » (`{ type: "percent" }` seul est refusé), ni une taxe en pourcentage recevoir `{ value: 500 }`.
- **`description`** : facultative, 255 caractères au plus, rognée. Un texte vide ou fait d'espaces est rangé en `null` par le service
  (la base ne garde que du texte ou `null`). À la modification : `description: null` (ou vide) **l'efface**, l'omettre la laisse telle quelle.
- **Une feature** `taxes/`, une ressource RBAC `tax` (`read | create | update | delete`, ajoutées au catalogue ; page « Taxes » dans la
  section « Gestion de l'entreprise » de `constants/permissions.ts`). Structure de `convention-code-metier.md`, en miroir de
  `transaction-types/` **sans seed** : pas de valeurs par défaut à fournir, donc ni `seedDefaults`, ni `hasAny`, ni `createMany`.
- **Nom unique** parmi les taxes non supprimées, **casse ignorée** (index unique partiel sur `lower(name)` où `deletedAt` est nul) :
  le service lève `Conflict` (409, « Une taxe porte déjà ce nom. »), l'index est le filet. Une taxe supprimée (suppression douce)
  libère son nom.
- **CRUD** : `getById`, `collections` (liste paginée), `create`, `update` (partielle, au moins un champ ; `value: 0` et
  `description: null` sont des modifications), `delete`, `deleteMany` (`{ success, fail }`, 1 à 100 ids). Liste : `search` (chaque mot
  dans le nom **ou** la description, comme `convention-code-metier.md` §7), filtre **`type`** (`fixed` | `percent`, absent : toutes ; 04/11/2026,
  `GET /api/v1/taxes?type=fixed`, valeur inconnue : 400), tri `name | type | value | createdAt | updatedAt`, défaut
  `createdAt` décroissant.
- **Routes API** : `GET` / `DELETE /api/v1/taxes`, `POST /api/v1/tax`, `GET` / `PATCH` / `DELETE /api/v1/tax/[id]`.

## Où dans le code

- Schéma : `database/drizzle/schemas/taxes.ts` (types `TaxesSqlInfer` / `TaxesSqlInsert`, enum `taxType`).
- Feature : `features/taxes/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`). Tests du type : `tests/validator.test.ts` (type
  obligatoire et fermé, 100 % refusé pour un pourcentage et accepté pour un montant fixe, plafond, messages, contrôle croisé d'une modification)
  et `tests/services.test.ts` (taxe fixe, couple type/valeur d'une modification relu en base, 400 sans écriture).
- Calcul : `lib/price-adjustment.ts` (`taxAmount`, `toFixedFormula`), testé dans `lib/tests/price-adjustment.test.ts`.
- Routes : `app/api/v1/(taxes)/` (tests dans son `tests/`).
- Permissions : `features/roles/entities/permissions.ts` (clé `tax`), libellé de la page dans `constants/permissions.ts`.

## Points ouverts

- **Taux décimaux** (7,5 %) : impossibles avec une colonne `integer`. À changer (et la migration avec) si le jeu en demande.
- **Clés RBAC à valider** (`tax:*`) : proposition, comme les autres ressources non validées de `CLAUDE.md`. Le seed ne
  touche jamais un rôle existant : l'Admin a `tax:*` par construction, mais **un Patron déjà créé ne l'a pas** (à lui accorder depuis
  la page Rôles ; une base neuve le lui donne). Le Manageur et l'Employé n'ont pas `tax:read` (à ajouter si la page Marges et taxes doit leur
  être ouverte).
- **Ce que fait une taxe** (04/11/2026) : en pourcentage, `base + round((base × taux) ÷ 100)` ; fixe, `base + montant` (`taxAmount`,
  `lib/price-adjustment.ts`). Le simulateur et les aperçus de la page Marges et taxes **et le calcul d'une transaction** (`priceBreakdown`,
  `features/transactions/`) l'appliquent : la copie figée d'une transaction garde `{ name, type, value }`, un pourcentage se calcule sur le prix
  **après marge** (jamais sur une autre taxe, ni sur un montant fixe), un montant fixe s'ajoute tel quel, cf. `transactions.md`. Les lignes
  enregistrées avant les types de taxe n'ont pas de `type` : lues comme des pourcentages. Le résultat est le même qu'une taxe fixe vienne avant
  ou après la marge dans la liste : c'est une addition.
- **Données de dev à vérifier** : des transactions de la base de dev ont un `total` stocké qui ne suit pas cette règle (calculé avant les types de taxe) ;
  le total d'une transaction est figé à l'enregistrement et n'est jamais recalculé, elles sont laissées telles quelles.
- **Règle « taxe utilisée par une transaction »** : à poser dans `delete` / `deleteMany` quand `transactions/` existera
  (`reason` dédiée dans `fail`).
- **Front** : la page Marges et taxes (`/dashboard/margin-and-taxes`) a ses services, hooks et clés de requête (cf. `page-charges.md`).
  La maquette n'a ni champ « description » ni « Type » : à dessiner.
