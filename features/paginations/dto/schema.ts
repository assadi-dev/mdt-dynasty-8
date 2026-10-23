import { z } from "zod"

import { paginationSchema } from "@/core/params"

export const SEARCH_MAX_LENGTH = 100

// Le DTO de liste d'une feature : la pagination commune (`page`, `pageSize`, `orderDirection`,
// de `core/params.ts`), la recherche, la colonne de tri, puis les filtres de la feature. Le
// contrat HTTP reste celui de `convention-api.md` §5.
//
// `sortFields` est la liste fermée des colonnes triables, `defaultOrderBy` l'une d'elles. Les
// `filters` sont des champs Zod facultatifs (`booleanParam(…).optional()`) : une valeur absente
// veut dire « pas de filtre ».
export function createCollectionQuerySchema<
  const TSortFields extends readonly [string, ...string[]],
  TFilters extends z.ZodRawShape = Record<never, never>,
>({
  sortFields,
  defaultOrderBy,
  filters,
}: {
  sortFields: TSortFields
  defaultOrderBy: TSortFields[number]
  filters?: TFilters
}) {
  const filterShape = filters ?? ({} as TFilters)
  return paginationSchema.extend({
    search: z
      .string()
      .trim()
      .max(
        SEARCH_MAX_LENGTH,
        `Recherche trop longue (${SEARCH_MAX_LENGTH} caractères au plus).`
      )
      .default(""),
    orderBy: z.enum(sortFields, "Tri invalide.").default(defaultOrderBy),
    ...filterShape,
  })
}
