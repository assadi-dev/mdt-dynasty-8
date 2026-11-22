import { z } from "zod"

export const PAGE_SIZE = 25
export const MAX_PAGE_SIZE = 100
export const DEFAULT_PAGE = 1
export const DEFAULT_ORDER_DIRECTION = "desc"
export const DEFAULT_ORDER_BY = "createdAt"

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api"

export const ORDER_DIRECTIONS = ["asc", "desc"] as const

// Une liste se demande par une query string (`?page=2&isDead=false`), donc en texte : les
// paramètres numériques et booléens acceptent la valeur typée (appelant TypeScript) comme son
// écriture en texte, et refusent le reste (`page=abc`).
export function integerParam(message: string) {
  return z
    .union([z.number(), z.string().trim().min(1).transform(Number)], message)
    .pipe(z.number(message).int(message))
}

export function booleanParam(message: string) {
  return z.union(
    [z.boolean(), z.stringbool({ truthy: ["true"], falsy: ["false"] })],
    message
  )
}

// Un filtre à plusieurs valeurs : un tableau (appelant TypeScript) ou son écriture en query string,
// séparée par des virgules (`roleIds=a,b`, ce qu'écrit `toQueryString`). Les éléments vides et les
// doublons sont retirés ; une liste vide est refusée (un filtre absent s'omet).
export function listParam(message: string) {
  return z
    .union(
      [z.array(z.string()), z.string().transform((value) => value.split(","))],
      message
    )
    .transform((values) => [
      ...new Set(values.map((value) => value.trim()).filter(Boolean)),
    ])
    .pipe(z.array(z.string()).min(1, message))
}

// Un jour `AAAA-MM-JJ` (une borne de période : `from`, `to`), lu à l'heure du serveur. Facultatif : une valeur vide
// (`?from=`) vaut « pas de borne ». Refuse un jour qui n'existe pas (« 2026-02-31 » se recalerait sur mars).
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

export function dayParam(message: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || DATE_PARAM.test(value), { message })
    .refine(
      (value) => {
        if (value === "") return true
        const [year, month, day] = value.split("-").map(Number)
        const date = new Date(year, month - 1, day)
        return date.getMonth() === month - 1 && date.getDate() === day
      },
      { message }
    )
    .transform((value) => (value === "" ? undefined : value))
    .optional()
}

// Pagination et sens de tri communs aux listes : chaque feature l'étend avec ses filtres et
// son champ de tri (`orderBy`, propre à ses colonnes). Les valeurs absentes prennent les
// défauts ci-dessus.
export const paginationSchema = z.object({
  page: integerParam("Page invalide.")
    .pipe(z.number().min(1, "Page invalide."))
    .default(DEFAULT_PAGE),
  pageSize: integerParam("Taille de page invalide.")
    .pipe(
      z
        .number()
        .min(1, "Taille de page invalide.")
        .max(MAX_PAGE_SIZE, `Pas plus de ${MAX_PAGE_SIZE} éléments par page.`)
    )
    .default(PAGE_SIZE),
  orderDirection: z.enum(ORDER_DIRECTIONS).default(DEFAULT_ORDER_DIRECTION),
})

// Réponse JSON d'une liste, telle que `Paginated<T>` : le front la valide avec ce schéma.
export function paginatedSchema<TItem extends z.ZodType>(item: TItem) {
  return z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    pageCount: z.number().int().nonnegative(),
  })
}

// Une page de résultats. `total` compte toutes les lignes qui correspondent aux filtres,
// pas seulement celles de la page.
export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

// Nombre de pages d'une liste : 0 sans résultat, la dernière page peut n'être qu'à moitié pleine.
// Une seule formule, pour `toPaginated` et pour le `totalPage` que rendent les `findPage`.
export function toPageCount(total: number, pageSize: number) {
  return Math.ceil(total / pageSize)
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
    pageCount: toPageCount(total, pageSize),
  }
}
