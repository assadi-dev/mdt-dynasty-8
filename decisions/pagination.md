# Pagination des listes (`features/paginations`)

Brique en place, utilisée par `employees` ; `clients` et `properties` ne l'utilisent pas encore · 21/10/2026 · `features/paginations/`

## Décision

Recherche, tri, filtres et page d'une liste sont une **feature transverse** : un schéma générique pour
le DTO de liste, un service qui en tire les clauses SQL, et une config que chaque repository déclare
une fois. Inspirée de `features/paginations` d'open-mdm-stack (schéma de requête générique,
`toCollectionClauses`, config par repository).

- **Le contrat HTTP du projet ne change pas** (`convention-api.md` §5) : `page`, `pageSize`,
  `search`, `orderBy`, `orderDirection`, un paramètre par filtre nommé comme son champ, réponse
  `Paginated<T>` (`core/params.ts`). Le contrat de la référence (`limit`, `sort=-createdAt,name`,
  filtres en listes, `{ data, metadata }`) n'est **pas** repris : `clients`, `properties`, leurs
  hooks nuqs et le composant `Pagination` en dépendent.
- **Recherche** : chaque mot doit se retrouver dans l'une des colonnes cherchées (AND entre les
  mots, OR entre les colonnes), sans casse ni ordre, jokers `%` `_` `\` cherchés tels quels
  (`convention-code-metier.md` §7). La référence cherche la chaîne entière ; ici « dupont jean » et
  « jean dupont » trouvent la même ligne.
- **Un seul tri** (`orderBy` + `orderDirection`), pas de tri multiple. Le défaut (`defaultOrderBy`) est
  dans le **schéma**, pas dans la config du repository.

## Recherche d'une personne par son nom (27/11/2026)

Une liste qui cherche un prénom et un nom ne déclare pas deux colonnes mais **`personNameSearch(table)`**
(`database/drizzle/utils/person-name.ts`) dans `searchable`.

- Le prénom et le nom sont réunis en un texte (`concat_ws`), et **chaque mot saisi** s'y cherche : « Jean Dupont », « Dupont
  Jean » et « dup jea » trouvent la même personne, noms composés compris. Les deux ordres étaient déjà couverts par le
  découpage mot par mot : ajouter les combinaisons « prénom nom » et « nom prénom » à la clause n'aurait rien changé.
- Ce qui échouait vraiment (mesuré sur la base locale, 865 vendeurs et clients de transactions) : la saisie **sans accent**
  (« Mephisto » pour « Méphisto ») et **l'autre apostrophe** (« O’Quin », celle d'un téléphone, pour « O'Quin ») : 36 noms. Le
  nom et le mot sont désormais comparés sans casse ni accents, toutes les apostrophes réduites à `'`. Après correction : 0 échec.
- Appliqué aux locations et ventes (vendeur **et** client), aux employés, au trombinoscope, aux comptes, au journal d'audit
  (l'auteur ; le journal avait sa propre version de cette normalisation, remplacée par celle-ci) et aux **clients** (page
  Clients, liste de choix de la fenêtre d'une transaction, serveur MCP : `clients/repositories/read.ts`, qui garde son filtre
  écrit à la main et y appelle la fonction).
- Seuls les noms de personnes sont concernés : les autres colonnes (nom d'un bien, téléphone, n° de clé…) restent en `ILIKE`
  simple. `searchable` accepte pour cela une fonction `(motif) => SQL` à côté d'une colonne.
- Les décorateurs (back-office et page publique) gardent leur recherche d'avant : à brancher sur la même brique si on le
  souhaite.

## Pourquoi

`clients` et `properties` répètent la même mécanique à la main : `escapeLike`, filtre de recherche par
mot, `SORT_COLUMNS`, départage par `id`, requête du total. Chaque nouvelle liste (employés, ventes…)
la recopierait.

## Règles

Le **DTO de liste** de la feature :

```ts
export const listEmployeesSchema = createCollectionQuerySchema({
  sortFields: EMPLOYEE_SORT_FIELDS,   // liste fermée des colonnes triables
  defaultOrderBy: "createdAt",        // l'une d'elles
  filters: { hasAccount: booleanParam("…").optional(), roleId: z.string().optional() },
})
```

Le **repository de lecture** déclare sa config une fois, puis appelle le service :

```ts
const COLLECTION = {
  sortable: { lastName: employees.lastName, createdAt: employees.createdAt },
  tieBreaker: employees.id,                       // trié en dernier : une ligne ne change pas de page
  searchable: [personNameSearch(employees), employees.phone],
  filters: { hasAccount: (value) => (value ? isNotNull(employees.userId) : isNull(employees.userId)) },
} satisfies CollectionConfig<ListEmployeesQuery>

const { where, orderBy, limit, offset } = PaginationsServicesImpl.toClauses(query, COLLECTION)
const scope = and(notDeleted, where)
const [rows, [{ total }]] = await Promise.all([
  select().where(scope).orderBy(...orderBy).limit(limit).offset(offset),
  db.select({ total: count() }).from(table)/* mêmes jointures */.where(scope),
])
```

- Un champ de tri peut porter **plusieurs colonnes**, triées dans l'ordre et dans le même sens, avant `tieBreaker`
  (06/11/2026) : `lastName: [decorators.lastName, decorators.firstName]` trie par nom puis prénom (page publique
  `/decorators`, cf. `decorateurs.md`).
- Le **même `where`** sert à la page et au total ; le total passe par les mêmes jointures dès qu'un
  filtre ou une colonne cherchée lit une table jointe.
- Un filtre absent (`undefined`) ne s'applique pas ; `false` est une vraie valeur (`isDead=false`).
- `notDeleted` (suppression douce) reste au repository : la brique ne connaît aucune table.
- Une page au-delà de la dernière rend `items: []` ; Drizzle n'écrit pas `offset 0` sur la première page.
- Le service est **pur** : ni session, ni permission, ni base. La permission `resource:read` se vérifie
  dans le `services.ts` de la feature, avant d'appeler le repository.

## Où dans le code

- `features/paginations/dto/schema.ts` : `createCollectionQuerySchema`, `SEARCH_MAX_LENGTH` (100).
- `features/paginations/entities/services.ts` : `CollectionQuery`, `CollectionConfig`, `CollectionClauses`, `PaginationsServices`.
- `features/paginations/services.ts` : `PaginationsServicesImpl.toClauses`.
- `features/paginations/tests/` : schéma (défauts, texte et valeurs typées, rejets) et SQL généré (`drizzle.mock()`, aucune connexion).
- Premier usage : `features/employees/repositories/read.ts` (`EMPLOYEES_COLLECTION`, `findPage`) ;
  `features/employees/dto/schema.ts` (`listEmployeesSchema`). Vérifié sur une vraie base (pages sans
  doublon ni oubli, total constant, recherche, filtres, tri).

## Points ouverts

- **Migrer `clients` et `properties`** sur la brique, sans changer leur comportement (leurs tests de
  service et de validator servent de filet). Non fait : hors de la demande, deux features en
  production à ne pas toucher sans nécessité.
- **Tri multiple et filtres à plusieurs valeurs** (`status=A,B`) : non pris en charge. Le tri d'un
  tableau TanStack Table v9 en mode serveur n'en demande qu'un tant que l'URL ne porte qu'`orderBy`.
- **Casse des filtres** : égalité stricte (`sector=San Andreas` ne trouve pas `san andreas`). Les
  libellés libres normalisent à l'écriture (`trim`), pas la casse.
