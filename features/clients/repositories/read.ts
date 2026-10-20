import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNull,
  or,
  type AnyColumn,
  type SQL,
} from "drizzle-orm"

import { toPageCount } from "@/core/params"
import { db } from "@/db"
import { clients } from "@/db/schemas"

import type { ListClientsQuery } from "../dto/schema"
import type { IClientsReadRepository } from "../entities/repository"

// Les clients supprimés (suppression douce) ne sont jamais renvoyés.
const notDeleted = isNull(clients.deletedAt)

const SORT_COLUMNS = {
  lastName: clients.lastName,
  firstName: clients.firstName,
  createdAt: clients.createdAt,
  updatedAt: clients.updatedAt,
} satisfies Record<ListClientsQuery["orderBy"], AnyColumn>

// Les jokers LIKE saisis par l'utilisateur (« 100% », « a_b ») se cherchent littéralement.
function escapeLike(term: string) {
  return term.replace(/[\\%_]/g, "\\$&")
}

// Chaque mot doit se retrouver dans le prénom, le nom ou le téléphone, dans n'importe quel
// ordre : « dupont jean » et « jean dupont » trouvent le même client.
function searchFilter(search: string): SQL | undefined {
  const terms = search.split(/\s+/).filter(Boolean)
  if (terms.length === 0) return undefined
  return and(
    ...terms.map((term) => {
      const pattern = `%${escapeLike(term)}%`
      return or(
        ilike(clients.firstName, pattern),
        ilike(clients.lastName, pattern),
        ilike(clients.phone, pattern)
      )
    })
  )
}

export const ClientsReadRepositoriesImpl: IClientsReadRepository = {
  async findById(id) {
    const [row] = await db
      .select()
      .from(clients)
      .where(and(eq(clients.id, id), notDeleted))
      .limit(1)
    return row ?? null
  },

  async findPage(query) {
    const where = and(
      notDeleted,
      searchFilter(query.search),
      query.gender ? eq(clients.gender, query.gender) : undefined,
      query.isDead === undefined ? undefined : eq(clients.isDead, query.isDead)
    )
    const direction = query.orderDirection === "asc" ? asc : desc
    const [rows, [{ total }]] = await Promise.all([
      db
        .select()
        .from(clients)
        .where(where)
        // `id` départage les ex æquo : sans lui, une ligne peut passer d'une page à l'autre.
        .orderBy(direction(SORT_COLUMNS[query.orderBy]), asc(clients.id))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      db.select({ total: count() }).from(clients).where(where),
    ])
    return { rows, total, totalPage: toPageCount(total, query.pageSize) }
  },
}
