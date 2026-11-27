import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { clientsWithCounts } from "@/db/schemas"
import { personNameSearch } from "@/db/utils/person-name"

import type { ListClientsQuery } from "../dto/schema"
import type { IClientsReadRepository } from "../entities/repository"

// Les lectures passent par la vue `clients_with_counts` (le client et ses compteurs de contrats et de
// documents), qui n'a pas les clients supprimés en douce : plus de filtre `deletedAt` ici.
const SORT_COLUMNS = {
  lastName: clientsWithCounts.lastName,
  firstName: clientsWithCounts.firstName,
  createdAt: clientsWithCounts.createdAt,
  updatedAt: clientsWithCounts.updatedAt,
} satisfies Record<ListClientsQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le nom du client ou son téléphone, dans n'importe quel
// ordre : « dupont jean » et « jean dupont » trouvent le même client. Le nom se compare sans accents
// ni différence d'apostrophe (`personNameSearch`).
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  const matchesName = personNameSearch(clientsWithCounts)
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(matchesName(pattern), ilike(clientsWithCounts.phone, pattern))
    })
  )
}

export const ClientsReadRepositoriesImpl: IClientsReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(clientsWithCounts)
      .where(eq(clientsWithCounts.id, id))
      .limit(1)
    return row ?? null
  },

  async findByIds(ids) {
    if (ids.length === 0) return []
    return db
      .select()
      .from(clientsWithCounts)
      .where(inArray(clientsWithCounts.id, ids))
  },

  async findPage(query) {
    const where = and(
      searchFilter(query.search),
      query.gender ? eq(clientsWithCounts.gender, query.gender) : undefined,
      query.isDead === undefined
        ? undefined
        : eq(clientsWithCounts.isDead, query.isDead)
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(clientsWithCounts)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(
          direction(SORT_COLUMNS[query.orderBy]),
          asc(clientsWithCounts.id)
        )
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(clientsWithCounts).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
