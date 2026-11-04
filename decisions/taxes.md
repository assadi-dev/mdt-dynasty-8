# Taxes

Table, service, routes API et droits en place (pas encore de page ni de hooks) · 24/10/2026 · `features/taxes/`, `database/drizzle/schemas/taxes.ts`

## Décision

- **Table `taxes`** : une taxe de l'agence (« Taxe de vente », « Taxe foncière »…), gérée dans l'onglet « Taxes » de la page Marges et taxes
  (cf. `maquette/decisions/bo-comptabilite.md`). Colonnes : `id` (texte, UUID), `name`, `value` (taux entier), `description`
  (**nullable**), `...timestamps` (`createdAt`, `updatedAt`, `deletedAt`). Migration `0017_taxes.sql`.
- **`value`** : **pourcentage entier**, de 0 à 100 (`7` pour 7 %), **obligatoire** à la création, modifiable seul. Même règle que
  `transaction_types.value` : le validator refuse un décimal (`7.5`), un négatif, plus de 100, `NaN`, l'infini, le texte et `null`.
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
  dans le nom **ou** la description, comme `convention-code-metier.md` §7), tri `name | value | createdAt | updatedAt`, défaut
  `createdAt` décroissant.
- **Routes API** : `GET` / `DELETE /api/v1/taxes`, `POST /api/v1/tax`, `GET` / `PATCH` / `DELETE /api/v1/tax/[id]`.

## Où dans le code

- Schéma : `database/drizzle/schemas/taxes.ts` (types `TaxesSqlInfer` / `TaxesSqlInsert`).
- Feature : `features/taxes/` (`dto/`, `entities/`, `repositories/`, `services.ts`, `tests/`).
- Routes : `app/api/v1/(taxes)/` (tests dans son `tests/`).
- Permissions : `features/roles/entities/permissions.ts` (clé `tax`), libellé de la page dans `constants/permissions.ts`.

## Points ouverts

- **Taux décimaux** (7,5 %) : impossibles avec une colonne `integer`. À changer (et la migration avec) si le jeu en demande.
- **Clés RBAC à valider** (`tax:*`) : proposition, comme les autres ressources non validées de `CLAUDE.md`. Le seed ne
  touche jamais un rôle existant : l'Admin a `tax:*` par construction, mais **un Patron déjà créé ne l'a pas** (à lui accorder depuis
  la page Rôles ; une base neuve le lui donne). Le Manageur et l'Employé n'ont pas `tax:read` (à ajouter si la page Marges et taxes doit leur
  être ouverte).
- **Ce que fait une taxe** : la maquette la montre ajoutée au prix de base (`base + (base × taux) ÷ 100`), sans dire à quelle
  transaction elle s'applique ni si elle s'ajoute avant ou après la marge. Aucune fonction de calcul n'existe encore.
- **Règle « taxe utilisée par une transaction »** : à poser dans `delete` / `deleteMany` quand `transactions/` existera
  (`reason` dédiée dans `fail`).
- **Front** : pas encore de `services/*.api.ts`, de hooks ni de clés de requête ; ils vivront dans la page Marges et taxes (`/dashboard/margin-and-taxes`).
  La maquette n'a pas de champ « description » : à dessiner.
