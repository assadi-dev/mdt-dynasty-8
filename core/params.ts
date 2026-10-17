import { z } from "zod"

export const PAGE_SIZE = 25
export const MAX_PAGE_SIZE = 100
export const DEFAULT_PAGE = 1
export const DEFAULT_ORDER_DIRECTION = "desc"
export const DEFAULT_ORDER_BY = "createdAt"

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api"

export const ORDER_DIRECTIONS = ["asc", "desc"] as const

// Pagination et sens de tri communs aux listes : chaque feature l'étend avec ses filtres et
// son champ de tri (`orderBy`, propre à ses colonnes). Les valeurs absentes prennent les
// défauts ci-dessus.
export const paginationSchema = z.object({
  page: z.number().int().min(1, "Page invalide.").default(DEFAULT_PAGE),
  pageSize: z
    .number()
    .int()
    .min(1, "Taille de page invalide.")
    .max(MAX_PAGE_SIZE, `Pas plus de ${MAX_PAGE_SIZE} éléments par page.`)
    .default(PAGE_SIZE),
  orderDirection: z.enum(ORDER_DIRECTIONS).default(DEFAULT_ORDER_DIRECTION),
})

// Une page de résultats. `total` compte toutes les lignes qui correspondent aux filtres,
// pas seulement celles de la page.
export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

export function toPaginated<T>(
  items: T[],
  total: number,
  { page, pageSize }: { page: number; pageSize: number }
): Paginated<T> {
  return {
    items,
    total,
    page,
    pageSize,
    pageCount: Math.ceil(total / pageSize),
  }
}
