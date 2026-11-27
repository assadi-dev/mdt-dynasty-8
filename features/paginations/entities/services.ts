import type { AnyColumn, SQL } from "drizzle-orm"

// Ce que valide `createCollectionQuerySchema` : les champs que toutes les listes partagent. Les
// filtres propres à une feature s'y ajoutent (`gender`, `isDead`…), sous le nom de leur champ.
export type CollectionQuery = {
  page: number
  pageSize: number
  search: string
  orderBy: string
  orderDirection: "asc" | "desc"
}

// Une colonne de table, ou une expression SQL (nom complet, colonne calculée).
export type CollectionColumn = AnyColumn | SQL

// Ce où `search` se cherche : un texte (comparé par ILIKE), ou une fonction qui écrit elle-même la condition
// d'un mot à partir de son motif ILIKE (jokers déjà échappés) : `personNameSearch`, pour un prénom et un nom.
export type SearchableColumn = CollectionColumn | ((pattern: string) => SQL)

// Les champs de la query qui ne sont pas communs : les filtres de la feature.
type FilterField<TQuery extends CollectionQuery> = Exclude<
  keyof TQuery,
  keyof CollectionQuery
>

// Ce qu'un repository déclare une fois pour que sa table serve une `CollectionQuery`.
export type CollectionConfig<TQuery extends CollectionQuery> = {
  // Une colonne par champ de tri que la query accepte, ou plusieurs, triées dans l'ordre et dans le même sens (le nom de
  // famille, puis le prénom).
  sortable: Record<TQuery["orderBy"], CollectionColumn | CollectionColumn[]>
  // Une colonne unique, triée en dernier : sans elle, une ligne peut passer d'une page à l'autre.
  tieBreaker: AnyColumn
  // Où `search` est cherché (ILIKE). Pas des enums : Postgres n'a pas d'ILIKE dessus.
  searchable: SearchableColumn[]
  // La condition SQL de chaque filtre, appelée seulement quand la query le donne (`false` compte).
  filters: {
    [TField in FilterField<TQuery>]-?: (
      value: NonNullable<TQuery[TField]>
    ) => SQL
  }
}

// Les morceaux de la requête `select` d'un repository ; `where` sert aussi à son total.
export type CollectionClauses = {
  where: SQL | undefined
  orderBy: SQL[]
  limit: number
  offset: number
}

// Service **transverse**, comme `storage` : les repositories des listes l'appellent, jamais
// l'interface. Pur : il ne touche ni à la base, ni à la session, ni aux permissions.
export type PaginationsServices = {
  // Transforme une query validée en clauses. Recherche : chaque mot doit se retrouver dans l'une
  // des colonnes `searchable` (AND entre les mots, OR entre les colonnes), sans tenir compte de
  // la casse ni de l'ordre ; les jokers `%` `_` `\` saisis sont cherchés tels quels. Tri : la
  // ou les colonnes demandées, dans le sens demandé, puis `tieBreaker`.
  toClauses<TQuery extends CollectionQuery>(
    query: TQuery,
    config: CollectionConfig<TQuery>
  ): CollectionClauses
}
